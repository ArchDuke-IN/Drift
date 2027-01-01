import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import {
  Check,
  Copy,
  Download,
  FileUp,
  FolderArchive,
  MessageSquareCode,
  RefreshCw,
  Send,
  Share2,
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

type MediaMode = "files" | "snippets";

interface TransferStudioProps {
  roomCode: string;
  phase: ConnectionPhase;
  statusNote: string;
  sasEmojis: [string, string, string] | null;
  fingerprint: string | null;
  transfers: TransferItem[];
  snippets: SnippetMessage[];
  autoSave: boolean;
  setAutoSave: (val: boolean) => void;
  onJoinRoom: (code: string) => void;
  onRegenerateRoom: () => void;
  onSendFiles: (files: File[]) => void;
  onSendSnippet: (text: string) => void;
  onCancelTransfer: (id: string) => void;
  onRemoveTransfer: (id: string) => void;
  onClearCompleted: () => void;
}

export function TransferStudio({
  roomCode,
  phase,
  statusNote,
  sasEmojis,
  fingerprint,
  transfers,
  snippets,
  autoSave,
  setAutoSave,
  onJoinRoom,
  onRegenerateRoom,
  onSendFiles,
  onSendSnippet,
  onCancelTransfer,
  onRemoveTransfer,
  onClearCompleted,
}: TransferStudioProps) {
  const [mediaMode, setMediaMode] = useState<MediaMode>("files");
  const [joinInput, setJoinInput] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedSnippetId, setCopiedSnippetId] = useState<string | null>(null);
  const [snippetDraft, setSnippetDraft] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [refreshSpin, setRefreshSpin] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const roomUrl = buildRoomUrl(roomCode);
  const isConnected = phase === "connected";

  // Global Ctrl+V / Cmd+V paste support for screenshots, files, and text snippets
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (!isConnected) return;
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if (isTyping) return;

      const files = Array.from(e.clipboardData?.files ?? []);
      if (files.length > 0) {
        e.preventDefault();
        setMediaMode("files");
        onSendFiles(files);
        return;
      }

      const text = e.clipboardData?.getData("text/plain")?.trim();
      if (text) {
        e.preventDefault();
        setMediaMode("snippets");
        onSendSnippet(text);
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [isConnected, onSendFiles, onSendSnippet]);

  const handleCopyRoomLink = async () => {
    await navigator.clipboard.writeText(roomUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleShareRoomLink = async () => {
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
    await handleCopyRoomLink();
  };

  const handleCopySnippet = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedSnippetId(id);
    setTimeout(() => setCopiedSnippetId(null), 1500);
  };

  const handleFolderSelection = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const { zipSync } = await import("fflate");
    const files = Array.from(fileList);
    const entries: Record<string, Uint8Array> = {};
    for (const file of files) {
      const path = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
      entries[path] = new Uint8Array(await file.arrayBuffer());
    }
    const zipped = zipSync(entries, { level: 0 });
    const folderName =
      ((files[0] as File & { webkitRelativePath?: string }).webkitRelativePath?.split("/")[0] ||
        "folder") + ".zip";
    const zipBytes = new Uint8Array(zipped.byteLength);
    zipBytes.set(zipped);
    const zipFile = new File([zipBytes.buffer], folderName, { type: "application/zip" });
    onSendFiles([zipFile]);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (!isConnected) return;
    const dropped = Array.from(e.dataTransfer.files);
    if (dropped.length > 0) {
      setMediaMode("files");
      onSendFiles(dropped);
    }
  };

  return (
    <div
      id="studio"
      className="mx-auto w-full max-w-3xl rounded-[24px] border border-[#E6E3DC] bg-white p-4 shadow-[0_16px_48px_rgba(20,20,19,0.06)] sm:p-5"
    >
      {/* Compact Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE6] pb-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <AnimatePresence mode="wait">
            <motion.span
              key={statusNote}
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: EMIL_EASE }}
              className="text-sm font-medium text-[#141413]"
            >
              {statusNote}
            </motion.span>
          </AnimatePresence>

          {sasEmojis && (
            <span className="sr-only">
              Verified {fingerprint ?? ""}
            </span>
          )}
        </div>

        {/* Media Switch with Emil Kowalski layoutId sliding pill */}
        <div
          role="tablist"
          aria-label="Transfer mode"
          className="inline-flex self-start rounded-full bg-[#F5F3EE] p-1 sm:self-auto"
        >
          {(
            [
              { id: "files", label: "Files", icon: FileUp, count: transfers.length },
              { id: "snippets", label: "Snippets", icon: MessageSquareCode, count: snippets.length },
            ] as const
          ).map((tab) => {
            const active = mediaMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMediaMode(tab.id)}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active ? "text-[#141413]" : "text-[#66645E] hover:text-[#141413]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="studio-media-pill"
                    transition={EMIL_SPRING}
                    className="absolute inset-0 rounded-full bg-white shadow-xs"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <tab.icon className="h-3.5 w-3.5" />
                  {tab.label}
                  {tab.count > 0 && (
                    <span className="ml-0.5 rounded-full bg-[#141413] px-1.5 py-0.2 text-[10px] text-white">
                      {tab.count}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact 2-Zone Layout */}
      <div className="mt-4 grid gap-5 md:grid-cols-[1fr_230px]">
        {/* Left Zone: Animated Media Switch Content */}
        <div className="flex min-w-0 flex-col justify-between gap-3">
          <AnimatePresence mode="wait">
            {mediaMode === "files" ? (
              <motion.div
                key="files-pane"
                initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
                transition={{ duration: 0.2, ease: EMIL_EASE }}
                className="flex flex-1 flex-col gap-4"
              >
                <motion.div
                  role={isConnected ? "button" : undefined}
                  tabIndex={isConnected ? 0 : undefined}
                  aria-label={isConnected ? "Drop files here or browse" : undefined}
                  animate={{ scale: isDragging ? 1.01 : 1 }}
                  transition={EMIL_SPRING}
                  onClick={() => {
                    if (isConnected) fileInputRef.current?.click();
                  }}
                  onKeyDown={(e) => {
                    if (isConnected && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (isConnected) setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-7 text-center transition-colors ${
                    !isConnected
                      ? "border-[#E6E3DC] bg-[#FAF9F6]/70"
                      : isDragging
                      ? "cursor-pointer border-[#141413] bg-[#F3E7F1]/40"
                      : "cursor-pointer border-[#D4CFC4] bg-[#FAF9F6] hover:border-[#141413]"
                  }`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6E3DC] bg-white">
                    <FileUp className="h-4 w-4 text-[#141413]" strokeWidth={1.6} />
                  </span>

                  {isConnected ? (
                    <>
                      <p className="mt-3 text-sm font-medium tracking-tight text-[#141413]">
                        Drop files here or{" "}
                        <span className="underline decoration-[#141413]/40 underline-offset-4 hover:decoration-[#141413]">
                          browse
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-[#66645E]">
                        End-to-end encrypted ·{" "}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            folderInputRef.current?.click();
                          }}
                          className="inline-flex items-center gap-1 font-medium text-[#141413] underline decoration-[#141413]/30 underline-offset-3 hover:decoration-[#141413]"
                        >
                          <FolderArchive className="h-3 w-3" />
                          Send folder
                        </button>
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="mt-3 text-sm font-medium tracking-tight text-[#141413]">
                        Pair a second device to start
                      </p>
                      <p className="mt-0.5 text-xs text-[#66645E]">
                        End-to-end encrypted · No file size limit
                      </p>
                      <div className="mt-4 flex justify-center">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          transition={EMIL_SPRING}
                          onClick={handleShareRoomLink}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#141413] px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          {copiedLink ? "Link copied" : "Share link"}
                        </motion.button>
                      </div>
                    </>
                  )}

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
                  <input
                    ref={folderInputRef}
                    type="file"
                    webkitdirectory=""
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      void handleFolderSelection(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </motion.div>

                <AnimatePresence>
                  {transfers.length > 0 && (
                    <div className="flex flex-col gap-2.5">
                      {transfers.map((item) => (
                        <motion.div
                          key={item.id}
                          layout
                          initial={{ opacity: 0, y: 10, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.96 }}
                          transition={EMIL_SPRING}
                          className="rounded-[12px] border border-[#E6E3DC] bg-[#FCF9F4] p-3"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <FileTypeBadge mimeType={item.mimeType} name={item.name} />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-medium text-[#141413]">
                                  {item.name}
                                </p>
                                <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#66645E]">
                                  {item.status === "error"
                                    ? item.error ?? "Transfer failed"
                                    : `${item.direction === "send" ? "Sending" : "Receiving"} · ${formatBytes(item.bytesTransferred)} / ${formatBytes(item.size)}${
                                        item.status === "transferring"
                                          ? ` · ${formatSpeed(item.speedBps)} · ${formatEta(item.etaSeconds)}`
                                          : ""
                                      }`}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              {item.status === "completed" && item.downloadUrl && (
                                <motion.a
                                  whileTap={{ scale: 0.95 }}
                                  href={item.downloadUrl}
                                  download={item.name}
                                  className="inline-flex items-center gap-1 rounded-full bg-[#141413] px-3 py-1 text-[11px] font-medium text-white hover:opacity-90"
                                >
                                  <Download className="h-3 w-3" />
                                  Save
                                </motion.a>
                              )}
                              {item.status === "completed" && !item.downloadUrl && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D7A43]">
                                  <Check className="h-3 w-3" />
                                  Saved
                                </span>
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
                                className="rounded-full p-1 text-[#66645E] hover:bg-[#E6E3DC] hover:text-[#141413]"
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                              </motion.button>
                            </div>
                          </div>

                          <div
                            role="progressbar"
                            aria-label={`Transfer progress for ${item.name}`}
                            aria-valuenow={item.progress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-[#E6DFD3]"
                          >
                            <motion.div
                              className={`h-full rounded-full ${
                                item.status === "completed"
                                  ? "bg-[#2E9E5B]"
                                  : item.status === "cancelled" || item.status === "error"
                                  ? "bg-[#D92D20]"
                                  : "bg-[#141413]"
                              }`}
                              animate={{ width: `${item.progress}%` }}
                              transition={{ duration: 0.18, ease: EMIL_EASE }}
                            />
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </AnimatePresence>

                {transfers.length > 0 && isConnected && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="font-mono text-xs tabular-nums text-[#66645E]">
                      {transfers.length} {transfers.length === 1 ? "file" : "files"} ·{" "}
                      {formatBytes(transfers.reduce((sum, t) => sum + t.size, 0))}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAutoSave(!autoSave)}
                        className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                          autoSave
                            ? "border-[#141413] bg-[#141413] text-white"
                            : "border-[#E6E3DC] bg-white text-[#66645E] hover:text-[#141413]"
                        }`}
                      >
                        Auto-save {autoSave ? "On" : "Off"}
                      </button>
                      {transfers.some((t) => t.status !== "transferring") && (
                        <button
                          type="button"
                          onClick={onClearCompleted}
                          className="rounded-full border border-[#E6E3DC] bg-white px-3 py-1 text-[11px] font-medium text-[#66645E] transition-colors hover:bg-[#F5F3EE] hover:text-[#141413]"
                        >
                          Clear
                        </button>
                      )}
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        transition={EMIL_SPRING}
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-full border border-[#E6E3DC] bg-white px-3 py-1 text-[11px] font-medium text-[#141413] transition-colors hover:bg-[#F5F3EE]"
                      >
                        Add more
                      </motion.button>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key="snippets-pane"
                initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
                transition={{ duration: 0.2, ease: EMIL_EASE }}
                className="flex flex-1 flex-col justify-between gap-4"
              >
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!isConnected || !snippetDraft.trim()) return;
                    onSendSnippet(snippetDraft);
                    setSnippetDraft("");
                  }}
                  className="flex flex-col gap-2.5"
                >
                  <textarea
                    rows={4}
                    aria-label="Encrypted snippet message"
                    disabled={!isConnected}
                    value={snippetDraft}
                    onChange={(e) => setSnippetDraft(e.target.value)}
                    placeholder={
                      isConnected
                        ? "Paste a URL, .env key, or code snippet to beam directly..."
                        : "Pair two devices to send encrypted snippets..."
                    }
                    className="w-full resize-none rounded-2xl border border-[#E6E3DC] bg-[#FAF9F6] p-4 font-mono text-sm text-[#141413] placeholder:text-[#A3A098] transition-colors focus:border-[#141413] focus:bg-white focus:outline-none disabled:opacity-50"
                  />
                  <div className="flex justify-end">
                    <motion.button
                      type="submit"
                      whileTap={isConnected ? { scale: 0.96 } : undefined}
                      transition={EMIL_SPRING}
                      disabled={!isConnected || !snippetDraft.trim()}
                      className="inline-flex items-center gap-2 rounded-full bg-[#141413] px-5 py-2.5 text-sm font-medium text-white disabled:opacity-40"
                    >
                      <Send className="h-4 w-4" />
                      Send Snippet
                    </motion.button>
                  </div>
                </form>

                {snippets.length > 0 && (
                  <div className="flex max-h-56 flex-col gap-2 overflow-y-auto">
                    <AnimatePresence>
                      {snippets.map((s) => (
                        <motion.div
                          key={s.id}
                          layout
                          initial={{ opacity: 0, y: 8, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.96 }}
                          transition={EMIL_SPRING}
                          className="flex items-start justify-between gap-3 rounded-xl border border-[#E6E3DC] bg-[#FAF9F6] p-3.5"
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
                            onClick={() => handleCopySnippet(s.id, s.text)}
                            className="shrink-0 rounded-lg p-1.5 text-[#66645E] hover:bg-[#E6E3DC] hover:text-[#141413]"
                          >
                            <AnimatePresence mode="wait" initial={false}>
                              {copiedSnippetId === s.id ? (
                                <motion.span key="check" {...ICON_MORPH} className="inline-flex">
                                  <Check className="h-4 w-4 text-[#2E9E5B]" />
                                </motion.span>
                              ) : (
                                <motion.span key="copy" {...ICON_MORPH} className="inline-flex">
                                  <Copy className="h-4 w-4" />
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </motion.button>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Zone: Redesigned Compact QR Pairing Ticket */}
        <div className="flex flex-col justify-between gap-3 border-t border-[#EFECE6] pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-5">
          <div className="flex flex-col items-center rounded-2xl border border-[#E6E3DC] bg-[#FAF9F6] p-3.5">
            <div
              role="img"
              aria-label={`QR code to join room ${roomCode}`}
              className="rounded-xl bg-white p-2.5 shadow-[0_2px_10px_rgba(20,20,19,0.04)]"
            >
              <QRCodeSVG value={roomUrl} size={112} bgColor="#FFFFFF" fgColor="#141413" level="M" />
            </div>

            <div className="mt-2.5 flex w-full items-center justify-between gap-1 rounded-full border border-[#E6E3DC] bg-white px-2.5 py-1">
              <motion.button
                type="button"
                aria-label="Copy room link"
                whileTap={{ scale: 0.96 }}
                transition={EMIL_SPRING}
                onClick={handleCopyRoomLink}
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                title="Copy room link"
              >
                <AnimatePresence mode="wait" initial={false}>
                  {copiedLink ? (
                    <motion.span key="check" {...ICON_MORPH} className="inline-flex shrink-0">
                      <Check className="h-3 w-3 text-[#2E9E5B]" />
                    </motion.span>
                  ) : (
                    <motion.span key="copy" {...ICON_MORPH} className="inline-flex shrink-0">
                      <Copy className="h-3 w-3 text-[#66645E]" />
                    </motion.span>
                  )}
                </AnimatePresence>
                <code className="truncate font-mono text-[11px] font-medium text-[#141413]">
                  {copiedLink ? "Copied!" : roomCode}
                </code>
              </motion.button>

              <motion.button
                type="button"
                aria-label="Generate new room"
                whileTap={{ scale: 0.88 }}
                transition={EMIL_SPRING}
                onClick={() => {
                  setRefreshSpin((s) => s + 1);
                  onRegenerateRoom();
                }}
                className="shrink-0 rounded-full p-1 text-[#66645E] transition-colors hover:bg-[#F5F3EE] hover:text-[#141413]"
                title="Generate new room"
              >
                <motion.span
                  animate={{ rotate: refreshSpin * 180 }}
                  transition={EMIL_SPRING}
                  className="inline-flex"
                >
                  <RefreshCw className="h-3 w-3" />
                </motion.span>
              </motion.button>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (joinInput.trim()) {
                onJoinRoom(joinInput);
                setJoinInput("");
              }
            }}
            className="flex w-full items-center rounded-full border border-[#E6E3DC] bg-[#FAF9F6] p-1 focus-within:border-[#141413] focus-within:bg-white"
          >
            <input
              type="text"
              aria-label="Room code to join"
              value={joinInput}
              onChange={(e) => setJoinInput(e.target.value)}
              placeholder="Join room code..."
              className="w-full min-w-0 bg-transparent px-2.5 font-mono text-[11px] text-[#141413] placeholder:text-[#A3A098] focus:outline-none"
            />
            <motion.button
              type="submit"
              whileTap={{ scale: 0.95 }}
              transition={EMIL_SPRING}
              className="shrink-0 rounded-full bg-[#141413] px-3 py-1 text-[11px] font-medium text-white transition-opacity hover:opacity-90"
            >
              Join
            </motion.button>
          </form>
        </div>
      </div>
    </div>
  );
}
