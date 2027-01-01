import { WebSocketServer, WebSocket } from "ws";

const PORT = Number(process.env.PORT ?? 8787);

interface RoomPeer {
  ws: WebSocket;
  peerId: string;
}

/**
 * Ephemeral in-memory room registry.
 * Stores ONLY active WebSocket references for SDP/ICE signaling.
 * Zero file bytes, keys, or metadata are ever logged or persisted.
 */
const rooms = new Map<string, RoomPeer[]>();

const wss = new WebSocketServer({ port: PORT });

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

wss.on("connection", (ws) => {
  let joinedRoom: string | null = null;
  let myPeerId: string | null = null;

  ws.on("message", (raw) => {
    let msg: {
      type: string;
      room?: string;
      peerId?: string;
      targetPeerId?: string;
      data?: unknown;
    };

    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === "join" && msg.room && msg.peerId) {
      const roomCode = msg.room.trim().toLowerCase();
      joinedRoom = roomCode;
      myPeerId = msg.peerId;

      const peers = rooms.get(roomCode) ?? [];
      // Limit to 2 peers per 1-to-1 P2P room
      if (peers.length >= 2) {
        sendJson(ws, { type: "room-full", room: roomCode });
        return;
      }

      const existingPeers = peers.map((p) => p.peerId);
      peers.push({ ws, peerId: msg.peerId });
      rooms.set(roomCode, peers);

      // Tell joiner who is already in the room
      sendJson(ws, {
        type: "joined",
        room: roomCode,
        peers: existingPeers,
      });

      // Notify existing peer that someone joined
      for (const peer of peers) {
        if (peer.peerId !== msg.peerId) {
          sendJson(peer.ws, {
            type: "peer-joined",
            peerId: msg.peerId,
          });
        }
      }
      return;
    }

    // Relay SDP offer/answer and ICE candidates directly to the other peer
    if (
      (msg.type === "offer" || msg.type === "answer" || msg.type === "ice") &&
      joinedRoom &&
      myPeerId
    ) {
      const peers = rooms.get(joinedRoom) ?? [];
      for (const peer of peers) {
        if (peer.peerId !== myPeerId) {
          sendJson(peer.ws, {
            type: msg.type,
            from: myPeerId,
            data: msg.data,
          });
        }
      }
    }
  });

  ws.on("close", () => {
    if (!joinedRoom || !myPeerId) return;
    const peers = rooms.get(joinedRoom) ?? [];
    const remaining = peers.filter((p) => p.peerId !== myPeerId);
    if (remaining.length === 0) {
      rooms.delete(joinedRoom);
    } else {
      rooms.set(joinedRoom, remaining);
      for (const peer of remaining) {
        sendJson(peer.ws, { type: "peer-left", peerId: myPeerId });
      }
    }
  });
});

console.log(`[Drift Signaling] Ephemeral relay listening on ws://localhost:${PORT}`);
