import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  Copy,
  Download,
  FileUp,
  MessageSquareCode,
  Plus,
  QrCode,
  Send,
  Share,
  X,
} from "lucide-react";
import type { ConnectionPhase } from "../hooks/usePeerDrop";
import { EMIL_EASE, EMIL_SPRING, ICON_MORPH } from "../lib/motion";
import {
  formatBytes,
  formatEta,
  formatSpeed,
  type SnippetMessage,
  type TransferItem,
} from "../lib/transfer";
import { buildRoomUrl } from "../lib/words";
import { FileTypeBadge } from "./FileTypeBadge";

type MobileTab = "pair" | "files" | "snippets";

interface MobileShellProps {
  platform: "ios" | "android";
  roomCode: string;
  phase: ConnectionPhase;
  statusNote: string;
  sasEmojis: [string, string, string] | null;
  transfers: TransferItem[];
  snippets: SnippetMessage[];
  autoSave: boolean;
  setAutoSave: (val: boolean) => void;
  onJoinRoom: (code: string) => void;
  onSendFiles: (files: File[]) => void;
  onSendSnippet: (text: string) => void;
  onCancelTransfer: (id: string) => void;
  onRemoveTransfer: (id: string) => void;
  onClearCompleted: () => void;
}

export function MobileShell({
  platform,
  roomCode,
  phase,
  statusNote,
  sasEmojis,
  transfers,
  snippets,
  autoSave,
  setAutoSave,
  onJoinRoom,
  onSendFiles,
  onSendSnippet,
  onCancelTransfer,
  onRemoveTransfer,
  onClearCompleted,
}: MobileShellProps) {
  const [tab, setTab] = useState<MobileTab>("pair");
  const [joinInput, setJoinInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [copiedSnippetId, setCopiedSnippetId] = useState<string | null>(null);
  const [snippetDraft, setSnippetDraft] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isIOS = platform === "ios";
  const isConnected = phase === "connected";
  const roomUrl = buildRoomUrl(roomCode);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(roomUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Drift",
          text: `Join my Drift room: ${roomCode}`,
          url: roomUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopy();
  };

  return (
    <div className="flex flex-1 flex-col px-4 pt-5 pb-28">
      {/* Compact Status Banner */}
      <div
        role="status"
        aria-live="polite"
        className={`mb-4 flex items-center justify-between px-4 py-3 ${
          isIOS
            ? "rounded-2xl border border-[#E6E3DC] bg-white/85 backdrop-blur-md"
            : "rounded-3xl border border-[#E6E3DC] bg-white shadow-xs"
        }`}
      >
        <p className="truncate text-sm font-medium text-[#141413]">{statusNote}</p>
        {sasEmojis && <span className="sr-only">End-to-end encrypted</span>}
      </div>

      {/* Animated Tab Content */}
      <AnimatePresence mode="wait">
        {tab === "pair" && (
          <motion.div
            key="m-pair"
            initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
            transition={{ duration: 0.2, ease: EMIL_EASE }}
            className={`flex flex-col items-center border border-[#E6E3DC] bg-white p-6 ${
              isIOS ? "rounded-[24px]" : "rounded-[28px]"
            }`}
          >
            <div
              role="img"
              aria-label={`QR code to join room ${roomCode}`}
              className="rounded-2xl bg-[#FAF9F6] p-4"
            >
              <QRCodeSVG value={roomUrl} size={172} bgColor="#FAF9F6" fgColor="#141413" level="M" />
            </div>

            <code className="mt-4 rounded-xl bg-[#F5F3EE] px-4 py-2 font-mono text-sm font-medium text-[#141413]">
              {roomCode}
            </code>

            <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={EMIL_SPRING}
                onClick={handleCopy}
                className={`flex items-center justify-center gap-2 border border-[#E6E3DC] bg-white py-3 text-sm font-medium text-[#141413] ${
                  isIOS ? "rounded-xl" : "rounded-2xl"
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {copied ? (
                    <motion.span key="c" {...ICON_MORPH} className="inline-flex items-center gap-1.5">
                      <Check className="h-4 w-4 text-[#2E9E5B]" />
                      Copied
                    </motion.span>
                  ) : (
                    <motion.span key="k" {...ICON_MORPH} className="inline-flex items-center gap-1.5">
                      <Copy className="h-4 w-4" />
                      Copy link
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                transition={EMIL_SPRING}
                onClick={handleNativeShare}
                className={`flex items-center justify-center gap-2 bg-[#141413] py-3 text-sm font-medium text-white ${
                  isIOS ? "rounded-xl" : "rounded-2xl"
                }`}
              >
                <Share className="h-4 w-4" />
                Share
              </motion.button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (joinInput.trim()) {
                  onJoinRoom(joinInput);
                  setJoinInput("");
                }
              }}
              className="mt-4 flex w-full gap-2 border-t border-[#EFECE6] pt-4"
            >
              <input
                type="text"
                aria-label="Room code to join"
                value={joinInput}
                onChange={(e) => setJoinInput(e.target.value)}
                placeholder="Join room code..."
                className={`w-full border border-[#E6E3DC] bg-[#FAF9F6] px-3.5 py-2.5 font-mono text-sm text-[#141413] placeholder:text-[#A3A098] focus:border-[#141413] focus:ring-2 focus:ring-[#141413]/20 focus:outline-none ${
                  isIOS ? "rounded-xl" : "rounded-2xl"
                }`}
              />
              <motion.button
                type="submit"
                whileTap={{ scale: 0.95 }}
                transition={EMIL_SPRING}
                className={`shrink-0 bg-[#141413] px-4 py-2.5 text-sm font-medium text-white ${
                  isIOS ? "rounded-xl" : "rounded-2xl"
                }`}
              >
                Join
              </motion.button>
            </form>
          </motion.div>
        )}

        {tab === "files" && (
          <motion.div
            key="m-files"
            initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
            transition={{ duration: 0.2, ease: EMIL_EASE }}
            className="flex flex-col gap-3"
          >
            <div
              className={`flex flex-col items-center border border-[#E6E3DC] bg-white px-5 py-8 text-center ${
                isIOS ? "rounded-[24px]" : "rounded-[28px]"
              }`}
            >
              <FileUp className="h-7 w-7 text-[#141413]" />
              <p className="mt-3 text-base font-medium text-[#141413]">
                {isConnected ? "Ready to send files" : "Pair a device first"}
              </p>
              <p className="mt-1 text-sm text-[#66645E]">
                {isIOS
                  ? "Select photos, videos, or iCloud files"
                  : "Send any file directly, end-to-end encrypted"}
              </p>
              <motion.button
                type="button"
                whileTap={isConnected ? { scale: 0.97 } : undefined}
                transition={EMIL_SPRING}
                disabled={!isConnected}
                onClick={() => fileInputRef.current?.click()}
                className={`mt-5 w-full bg-[#141413] py-3.5 text-sm font-medium text-white disabled:opacity-40 ${
                  isIOS ? "rounded-xl" : "rounded-2xl"
                }`}
              >
                Choose Files
              </motion.button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) onSendFiles(Array.from(e.target.files));
                e.target.value = "";
              }}
            />

            <AnimatePresence>
              {transfers.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={EMIL_SPRING}
                  className={`border border-[#E6E3DC] bg-[#FCF9F4] p-3.5 ${
                    isIOS ? "rounded-2xl" : "rounded-3xl"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileTypeBadge mimeType={item.mimeType} name={item.name} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#141413]">{item.name}</p>
                        <p className="mt-0.5 font-mono text-xs tabular-nums text-[#66645E]">
                          {item.status === "error"
                            ? item.error ?? "Transfer failed"
                            : `${formatBytes(item.bytesTransferred)} / ${formatBytes(item.size)}${
                                item.status === "transferring"
                                  ? ` · ${formatSpeed(item.speedBps)} · ${formatEta(item.etaSeconds)}`
                                  : ""
                              }`}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {item.status === "completed" && item.downloadUrl && (
                        <motion.a
                          whileTap={{ scale: 0.95 }}
                          href={item.downloadUrl}
                          download={item.name}
                          className="inline-flex items-center gap-1 rounded-full bg-[#141413] px-3 py-1.5 text-xs font-medium text-white"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Save
                        </motion.a>
                      )}
                      <motion.button
                        type="button"
                        aria-label={
                          item.status === "transferring"
                            ? `Cancel transfer for ${item.name}`
                            : `Remove ${item.name}`
                        }
                        whileTap={{ scale: 0.9 }}
                        onClick={() =>
                          item.status === "transferring"
                            ? onCancelTransfer(item.id)
                            : onRemoveTransfer(item.id)
                        }
                        className="rounded-full p-1.5 text-[#66645E]"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </motion.button>
                    </div>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`Transfer progress for ${item.name}`}
                    aria-valuenow={item.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="mt-2.5 h-[3px] w-full overflow-hidden rounded-full bg-[#E6DFD3]"
                  >
                    <motion.div
                      className={`h-full rounded-full ${
                        item.status === "completed" ? "bg-[#2E9E5B]" : "bg-[#141413]"
                      }`}
                      animate={{ width: `${item.progress}%` }}
                      transition={{ duration: 0.18, ease: EMIL_EASE }}
                    />
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {transfers.length > 0 && (
              <div className="flex items-center justify-between px-1 pt-1">
                <button
                  type="button"
                  onClick={() => setAutoSave(!autoSave)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    autoSave
                      ? "border-[#141413] bg-[#141413] text-white"
                      : "border-[#E6E3DC] bg-white text-[#66645E]"
                  }`}
                >
                  Auto-save {autoSave ? "On" : "Off"}
                </button>
                {transfers.some((t) => t.status !== "transferring") && (
                  <button
                    type="button"
                    onClick={onClearCompleted}
                    className="rounded-full border border-[#E6E3DC] bg-white px-3 py-1 text-xs font-medium text-[#66645E]"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}

        {tab === "snippets" && (
          <motion.div
            key="m-snippets"
            initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
            transition={{ duration: 0.2, ease: EMIL_EASE }}
            className="flex flex-col gap-3"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!isConnected || !snippetDraft.trim()) return;
                onSendSnippet(snippetDraft);
                setSnippetDraft("");
              }}
              className={`border border-[#E6E3DC] bg-white p-4 ${
                isIOS ? "rounded-[24px]" : "rounded-[28px]"
              }`}
            >
              <textarea
                rows={3}
                aria-label="Encrypted snippet message"
                disabled={!isConnected}
                value={snippetDraft}
                onChange={(e) => setSnippetDraft(e.target.value)}
                placeholder={
                  isConnected ? "Paste link or code snippet..." : "Pair a device first..."
                }
                className="w-full resize-none rounded-xl bg-[#FAF9F6] p-3 font-mono text-sm text-[#141413] placeholder:text-[#A3A098] focus:ring-2 focus:ring-[#141413]/20 focus:outline-none"
              />
              <motion.button
                type="submit"
                whileTap={isConnected ? { scale: 0.97 } : undefined}
                transition={EMIL_SPRING}
                disabled={!isConnected || !snippetDraft.trim()}
                className={`mt-3 flex w-full items-center justify-center gap-2 bg-[#141413] py-3 text-sm font-medium text-white disabled:opacity-40 ${
                  isIOS ? "rounded-xl" : "rounded-2xl"
                }`}
              >
                <Send className="h-4 w-4" />
                Send Snippet
              </motion.button>
            </form>

            <AnimatePresence>
              {snippets.map((s) => (
                <motion.div
                  key={s.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={EMIL_SPRING}
                  className={`flex items-start justify-between gap-3 border border-[#E6E3DC] bg-white p-4 ${
                    isIOS ? "rounded-2xl" : "rounded-3xl"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <span className="text-xs font-medium text-[#66645E]">
                      {s.sender === "local" ? "You" : "Peer"}
                    </span>
                    <pre className="mt-1 whitespace-pre-wrap break-all font-mono text-xs text-[#141413]">
                      {s.text}
                    </pre>
                  </div>
                  <motion.button
                    type="button"
                    aria-label="Copy snippet"
                    whileTap={{ scale: 0.88 }}
                    onClick={async () => {
                      await navigator.clipboard.writeText(s.text);
                      setCopiedSnippetId(s.id);
                      setTimeout(() => setCopiedSnippetId(null), 1500);
                    }}
                    className="rounded-lg p-2 text-[#66645E]"
                  >
                    <AnimatePresence mode="wait" initial={false}>
                      {copiedSnippetId === s.id ? (
                        <motion.span key="c" {...ICON_MORPH} className="inline-flex">
                          <Check className="h-4 w-4 text-[#2E9E5B]" />
                        </motion.span>
                      ) : (
                        <motion.span key="k" {...ICON_MORPH} className="inline-flex">
                          <Copy className="h-4 w-4" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Android Material 3 FAB on Files tab */}
      <AnimatePresence>
        {!isIOS && tab === "files" && isConnected && (
          <motion.button
            type="button"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.7, opacity: 0 }}
            whileTap={{ scale: 0.92 }}
            transition={EMIL_SPRING}
            onClick={() => fileInputRef.current?.click()}
            className="fixed right-5 bottom-24 z-40 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#141413] text-white shadow-[0_8px_24px_rgba(20,20,19,0.25)]"
            aria-label="Send files"
          >
            <Plus className="h-6 w-6" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* Platform-Distinct Bottom Navigation with layoutId pills */}
      {isIOS ? (
        <nav aria-label="Primary navigation" className="fixed inset-x-4 bottom-4 z-40 pb-[env(safe-area-inset-bottom)]">
          <div
            role="tablist"
            aria-label="Transfer views"
            className="mx-auto grid max-w-sm grid-cols-3 rounded-full border border-[#E6E3DC] bg-white/85 p-1.5 shadow-[0_8px_32px_rgba(20,20,19,0.12)] backdrop-blur-xl"
          >
            {(
              [
                { id: "pair", label: "Pair", icon: QrCode },
                { id: "files", label: "Files", icon: FileUp },
                { id: "snippets", label: "Snippets", icon: MessageSquareCode },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[11px] font-medium transition-colors ${
                    active ? "text-white" : "text-[#66645E]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ios-tab-pill"
                      transition={EMIL_SPRING}
                      className="absolute inset-0 rounded-full bg-[#141413]"
                    />
                  )}
                  <span className="relative z-10 flex flex-col items-center gap-0.5">
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      ) : (
        <nav aria-label="Primary navigation" className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E6E3DC] bg-white px-2 pt-2 pb-3">
          <div role="tablist" aria-label="Transfer views" className="mx-auto grid max-w-md grid-cols-3">
            {(
              [
                { id: "pair", label: "Pair", icon: QrCode },
                { id: "files", label: "Files", icon: FileUp },
                { id: "snippets", label: "Snippets", icon: MessageSquareCode },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className="flex flex-col items-center gap-1 py-1"
                >
                  <span className="relative flex h-8 w-16 items-center justify-center rounded-full">
                    {active && (
                      <motion.span
                        layoutId="android-tab-pill"
                        transition={EMIL_SPRING}
                        className="absolute inset-0 rounded-full bg-[#F3E7F1]"
                      />
                    )}
                    <item.icon
                      className={`relative z-10 h-4 w-4 ${
                        active ? "text-[#141413]" : "text-[#66645E]"
                      }`}
                    />
                  </span>
                  <span
                    className={`text-xs ${
                      active ? "font-semibold text-[#141413]" : "font-medium text-[#66645E]"
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
