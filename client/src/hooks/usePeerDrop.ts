import { useCallback, useEffect, useRef, useState } from "react";
import {
  decryptChunk,
  deriveSessionKeyAndSAS,
  encryptChunk,
  generateEphemeralIdentity,
  type EphemeralIdentity,
} from "../lib/crypto";
import {
  CHUNK_SIZE,
  type SnippetMessage,
  type TransferItem,
} from "../lib/transfer";
import { playPairChime, playReceiveChime } from "../lib/sound";
import { generateRoomCode, getRoomFromUrl } from "../lib/words";

export type ConnectionPhase =
  | "idle"
  | "waiting"
  | "handshaking"
  | "connected"
  | "disconnected"
  | "error";

type ControlPacket =
  | { kind: "PUBKEY"; pubKey: string }
  | { kind: "SNIPPET"; id: string; cipherBase64: string; timestamp: number }
  | { kind: "FILE_META"; id: string; name: string; size: number; mimeType: string; totalChunks: number }
  | { kind: "FILE_DONE"; id: string }
  | { kind: "FILE_CANCEL"; id: string };

const SIGNALING_URL =
  import.meta.env.VITE_SIGNALING_URL ??
  (window.location.protocol === "https:"
    ? `wss://${window.location.hostname}:8787`
    : `ws://${window.location.hostname}:8787`);

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

function bufToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.byteLength; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToBuf(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

interface IncomingFileState {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  totalChunks: number;
  receivedBytes: number;
  startedAt: number;
  chunks: ArrayBuffer[];
  writable?: FileSystemWritableFileStream;
}

export function usePeerDrop() {
  const [roomCode, setRoomCode] = useState<string>(() => getRoomFromUrl() ?? generateRoomCode());
  const [phase, setPhase] = useState<ConnectionPhase>("idle");
  const [statusNote, setStatusNote] = useState<string>("Ready to pair");
  const [sasEmojis, setSasEmojis] = useState<[string, string, string] | null>(null);
  const [fingerprint, setFingerprint] = useState<string | null>(null);
  const [transfers, setTransfers] = useState<TransferItem[]>([]);
  const [snippets, setSnippets] = useState<SnippetMessage[]>([]);
  const [directToDisk, setDirectToDisk] = useState<boolean>(false);
  const [autoSave, setAutoSave] = useState<boolean>(false);
  const autoSaveRef = useRef<boolean>(false);
  autoSaveRef.current = autoSave;

  const peerIdRef = useRef<string>(crypto.randomUUID());
  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const identityRef = useRef<EphemeralIdentity | null>(null);
  const aesKeyRef = useRef<CryptoKey | null>(null);
  const incomingQueueRef = useRef<IncomingFileState | null>(null);
  const pendingSendCancelRef = useRef<Set<string>>(new Set());
  const diskHandlePromptRef = useRef<boolean>(false);
  diskHandlePromptRef.current = directToDisk;
  const retryTimerRef = useRef<number | null>(null);
  const unmountedRef = useRef<boolean>(false);

  const updateTransfer = useCallback((id: string, patch: Partial<TransferItem>) => {
    setTransfers((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const cleanupPeer = useCallback(() => {
    dcRef.current?.close();
    dcRef.current = null;
    pcRef.current?.close();
    pcRef.current = null;
    aesKeyRef.current = null;
    setSasEmojis(null);
    setFingerprint(null);
  }, []);

  const sendControl = useCallback((packet: ControlPacket) => {
    const dc = dcRef.current;
    if (dc && dc.readyState === "open") {
      dc.send(JSON.stringify(packet));
    }
  }, []);

  const handleDataMessage = useCallback(
    async (data: string | ArrayBuffer) => {
      if (typeof data === "string") {
        let pkt: ControlPacket;
        try {
          pkt = JSON.parse(data);
        } catch {
          return;
        }

        if (pkt.kind === "PUBKEY" && identityRef.current) {
          const derived = await deriveSessionKeyAndSAS(
            identityRef.current.keyPair.privateKey,
            identityRef.current.publicKeyBase64,
            pkt.pubKey
          );
          aesKeyRef.current = derived.aesKey;
          setSasEmojis(derived.sasEmojis);
          setFingerprint(derived.fingerprint);
          setPhase("connected");
          setStatusNote("Connected");
          playPairChime();
          return;
        }

        if (pkt.kind === "SNIPPET" && aesKeyRef.current) {
          const plainBuf = await decryptChunk(aesKeyRef.current, base64ToBuf(pkt.cipherBase64));
          const text = new TextDecoder().decode(plainBuf);
          setSnippets((prev) => [
            { id: pkt.id, text, sender: "remote", timestamp: pkt.timestamp },
            ...prev,
          ]);
          return;
        }

        if (pkt.kind === "FILE_META") {
          let writable: FileSystemWritableFileStream | undefined;
          if (diskHandlePromptRef.current && "showSaveFilePicker" in window) {
            try {
              const handle = await (
                window as unknown as {
                  showSaveFilePicker: (opts: { suggestedName: string }) => Promise<FileSystemFileHandle>;
                }
              ).showSaveFilePicker({ suggestedName: pkt.name });
              writable = await handle.createWritable();
            } catch {
              writable = undefined;
            }
          }

          incomingQueueRef.current = {
            id: pkt.id,
            name: pkt.name,
            size: pkt.size,
            mimeType: pkt.mimeType,
            totalChunks: pkt.totalChunks,
            receivedBytes: 0,
            startedAt: performance.now(),
            chunks: [],
            writable,
          };

          setTransfers((prev) => [
            {
              id: pkt.id,
              name: pkt.name,
              size: pkt.size,
              mimeType: pkt.mimeType,
              direction: "receive",
              status: "transferring",
              bytesTransferred: 0,
              progress: 0,
              speedBps: 0,
              etaSeconds: null,
              savedToDisk: Boolean(writable),
            },
            ...prev,
          ]);
          return;
        }

        if (pkt.kind === "FILE_DONE") {
          const cur = incomingQueueRef.current;
          if (!cur || cur.id !== pkt.id) return;

          if (cur.writable) {
            await cur.writable.close();
            updateTransfer(cur.id, {
              status: "completed",
              progress: 100,
              bytesTransferred: cur.size,
              etaSeconds: 0,
              savedToDisk: true,
            });
          } else {
            const blob = new Blob(cur.chunks, { type: cur.mimeType || "application/octet-stream" });
            const url = URL.createObjectURL(blob);
            updateTransfer(cur.id, {
              status: "completed",
              progress: 100,
              bytesTransferred: cur.size,
              etaSeconds: 0,
              downloadUrl: url,
            });
            if (autoSaveRef.current) {
              const a = document.createElement("a");
              a.href = url;
              a.download = cur.name;
              a.click();
            }
          }
          playReceiveChime();
          incomingQueueRef.current = null;
          return;
        }

        if (pkt.kind === "FILE_CANCEL") {
          const cur = incomingQueueRef.current;
          if (cur && cur.id === pkt.id) {
            await cur.writable?.abort();
            incomingQueueRef.current = null;
          }
          updateTransfer(pkt.id, { status: "cancelled" });
        }
        return;
      }

      // Binary chunk
      const cur = incomingQueueRef.current;
      if (!cur || !aesKeyRef.current) return;

      try {
        const plain = await decryptChunk(aesKeyRef.current, data);
        if (cur.writable) {
          await cur.writable.write(plain);
        } else {
          cur.chunks.push(plain);
        }

        cur.receivedBytes += plain.byteLength;
        const elapsed = Math.max((performance.now() - cur.startedAt) / 1000, 0.05);
        const speedBps = cur.receivedBytes / elapsed;
        const remaining = Math.max(cur.size - cur.receivedBytes, 0);
        const progress = cur.size > 0 ? Math.min(100, Math.round((cur.receivedBytes / cur.size) * 100)) : 100;

        updateTransfer(cur.id, {
          bytesTransferred: cur.receivedBytes,
          progress,
          speedBps,
          etaSeconds: speedBps > 0 ? remaining / speedBps : null,
        });
      } catch {
        updateTransfer(cur.id, {
          status: "error",
          error: "Decryption or write failed",
        });
        incomingQueueRef.current = null;
      }
    },
    [updateTransfer]
  );

  const attachDataChannel = useCallback(
    (dc: RTCDataChannel) => {
      dc.binaryType = "arraybuffer";
      dc.bufferedAmountLowThreshold = 256 * 1024;
      dcRef.current = dc;

      dc.onopen = async () => {
        setPhase("handshaking");
        setStatusNote("Deriving E2E session keys...");
        const identity = await generateEphemeralIdentity();
        identityRef.current = identity;
        sendControl({ kind: "PUBKEY", pubKey: identity.publicKeyBase64 });
      };

      dc.onmessage = (ev) => {
        void handleDataMessage(ev.data);
      };

      dc.onclose = () => {
        setPhase("disconnected");
        setStatusNote("Peer disconnected");
      };
    },
    [handleDataMessage, sendControl]
  );

  const createPeerConnection = useCallback(
    (ws: WebSocket) => {
      cleanupPeer();
      const pc = new RTCPeerConnection(ICE_SERVERS);
      pcRef.current = pc;

      pc.onicecandidate = (ev) => {
        if (ev.candidate && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "ice", data: ev.candidate }));
        }
      };

      pc.ondatachannel = (ev) => {
        attachDataChannel(ev.channel);
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed" || pc.connectionState === "closed") {
          setPhase("disconnected");
          setStatusNote("Connection closed");
        }
      };

      return pc;
    },
    [attachDataChannel, cleanupPeer]
  );

  const connectToRoom = useCallback(
    (targetRoom: string) => {
      const normalized = targetRoom.trim().toLowerCase();
      if (!normalized) return;

      wsRef.current?.close();
      cleanupPeer();
      setRoomCode(normalized);
      setPhase("waiting");
      setStatusNote(`Waiting in "${normalized}"...`);

      const ws = new WebSocket(SIGNALING_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: "join",
            room: normalized,
            peerId: peerIdRef.current,
          })
        );
      };

      ws.onmessage = async (ev) => {
        const msg = JSON.parse(ev.data);

        if (msg.type === "room-full") {
          setPhase("error");
          setStatusNote("Room already has 2 peers. Generate a new code.");
          return;
        }

        if (msg.type === "peer-joined") {
          // Existing peer initiates the WebRTC offer
          setPhase("handshaking");
          setStatusNote("Connecting to device...");
          const pc = createPeerConnection(ws);
          const dc = pc.createDataChannel("drift-p2p", { ordered: true });
          attachDataChannel(dc);
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          ws.send(JSON.stringify({ type: "offer", data: offer }));
          return;
        }

        if (msg.type === "offer") {
          setPhase("handshaking");
          setStatusNote("Incoming handshake...");
          const pc = createPeerConnection(ws);
          await pc.setRemoteDescription(new RTCSessionDescription(msg.data));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          ws.send(JSON.stringify({ type: "answer", data: answer }));
          return;
        }

        if (msg.type === "answer" && pcRef.current) {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(msg.data));
          return;
        }

        if (msg.type === "ice" && pcRef.current) {
          try {
            await pcRef.current.addIceCandidate(new RTCIceCandidate(msg.data));
          } catch {
            // Ignore late candidates
          }
          return;
        }

        if (msg.type === "peer-left") {
          cleanupPeer();
          setPhase("waiting");
          setStatusNote("Peer left — waiting for reconnect");
        }
      };

      ws.onerror = () => {
        setPhase("error");
        setStatusNote("Reconnecting to pairing service...");
      };

      ws.onclose = () => {
        if (unmountedRef.current) return;
        if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = window.setTimeout(() => {
          if (!unmountedRef.current && wsRef.current === ws) {
            connectToRoom(normalized);
          }
        }, 2500);
      };
    },
    [attachDataChannel, cleanupPeer, createPeerConnection]
  );

  // Auto-connect on mount
  useEffect(() => {
    unmountedRef.current = false;
    connectToRoom(roomCode);
    return () => {
      unmountedRef.current = true;
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
      wsRef.current?.close();
      cleanupPeer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendFiles = useCallback(
    async (files: File[]) => {
      const dc = dcRef.current;
      const aesKey = aesKeyRef.current;
      if (!dc || dc.readyState !== "open" || !aesKey) return;

      for (const file of files) {
        const id = crypto.randomUUID();
        const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));

        setTransfers((prev) => [
          {
            id,
            name: file.name,
            size: file.size,
            mimeType: file.type || "application/octet-stream",
            direction: "send",
            status: "transferring",
            bytesTransferred: 0,
            progress: 0,
            speedBps: 0,
            etaSeconds: null,
          },
          ...prev,
        ]);

        sendControl({
          kind: "FILE_META",
          id,
          name: file.name,
          size: file.size,
          mimeType: file.type || "application/octet-stream",
          totalChunks,
        });

        const startedAt = performance.now();
        let offset = 0;

        while (offset < file.size) {
          if (pendingSendCancelRef.current.has(id)) {
            pendingSendCancelRef.current.delete(id);
            sendControl({ kind: "FILE_CANCEL", id });
            updateTransfer(id, { status: "cancelled" });
            break;
          }

          // Backpressure guard so large files don't blow memory
          if (dc.bufferedAmount > 1024 * 1024) {
            await new Promise<void>((resolve) => {
              const onLow = () => {
                dc.removeEventListener("bufferedamountlow", onLow);
                resolve();
              };
              dc.addEventListener("bufferedamountlow", onLow);
            });
          }

          const slice = file.slice(offset, offset + CHUNK_SIZE);
          const plainBuf = await slice.arrayBuffer();
          const encrypted = await encryptChunk(aesKey, plainBuf);
          dc.send(encrypted);

          offset += plainBuf.byteLength;
          const elapsed = Math.max((performance.now() - startedAt) / 1000, 0.05);
          const speedBps = offset / elapsed;
          const remaining = Math.max(file.size - offset, 0);
          const progress = Math.min(100, Math.round((offset / file.size) * 100));

          updateTransfer(id, {
            bytesTransferred: offset,
            progress,
            speedBps,
            etaSeconds: speedBps > 0 ? remaining / speedBps : null,
          });
        }

        if (!pendingSendCancelRef.current.has(id)) {
          sendControl({ kind: "FILE_DONE", id });
          updateTransfer(id, {
            status: "completed",
            progress: 100,
            bytesTransferred: file.size,
            etaSeconds: 0,
          });
        }
      }
    },
    [sendControl, updateTransfer]
  );

  const sendSnippet = useCallback(
    async (text: string) => {
      if (!text.trim() || !aesKeyRef.current) return;
      const id = crypto.randomUUID();
      const timestamp = Date.now();
      const plain = new TextEncoder().encode(text).buffer;
      const cipher = await encryptChunk(aesKeyRef.current, plain);

      sendControl({
        kind: "SNIPPET",
        id,
        cipherBase64: bufToBase64(cipher),
        timestamp,
      });

      setSnippets((prev) => [{ id, text, sender: "local", timestamp }, ...prev]);
    },
    [sendControl]
  );

  const cancelTransfer = useCallback((id: string) => {
    pendingSendCancelRef.current.add(id);
  }, []);

  const removeTransfer = useCallback((id: string) => {
    setTransfers((prev) => {
      const target = prev.find((t) => t.id === id);
      if (target?.downloadUrl) URL.revokeObjectURL(target.downloadUrl);
      return prev.filter((t) => t.id !== id);
    });
  }, []);

  const clearCompleted = useCallback(() => {
    setTransfers((prev) => {
      prev.forEach((t) => {
        if (t.status !== "transferring" && t.downloadUrl) {
          URL.revokeObjectURL(t.downloadUrl);
        }
      });
      return prev.filter((t) => t.status === "transferring");
    });
  }, []);

  const regenerateRoom = useCallback(() => {
    const next = generateRoomCode();
    connectToRoom(next);
  }, [connectToRoom]);

  return {
    roomCode,
    phase,
    statusNote,
    sasEmojis,
    fingerprint,
    transfers,
    snippets,
    directToDisk,
    setDirectToDisk,
    autoSave,
    setAutoSave,
    connectToRoom,
    regenerateRoom,
    sendFiles,
    sendSnippet,
    cancelTransfer,
    removeTransfer,
    clearCompleted,
  };
}
