export const CHUNK_SIZE = 64 * 1024; // 64 KB chunks for universal WebRTC DataChannel reliability

export type TransferStatus =
  | "queued"
  | "transferring"
  | "completed"
  | "cancelled"
  | "error";

export interface TransferItem {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  direction: "send" | "receive";
  status: TransferStatus;
  bytesTransferred: number;
  progress: number;
  speedBps: number;
  etaSeconds: number | null;
  downloadUrl?: string;
  savedToDisk?: boolean;
  error?: string;
}

export interface SnippetMessage {
  id: string;
  text: string;
  sender: "local" | "remote";
  timestamp: number;
}

export interface TelemetryStats {
  rttMs: number | null;
  candidateType: string;
  protocol: string;
  bytesSent: number;
  bytesReceived: number;
  serverBytes: 0; // Always 0 — zero file bytes ever touch signaling
}

export function supportsFileSystemAccess(): boolean {
  return typeof window !== "undefined" && "showSaveFilePicker" in window;
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, i);
  return `${val >= 100 || i === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[i]}`;
}

export function formatSpeed(bps: number): string {
  if (!bps || bps <= 0) return "—";
  return `${formatBytes(bps)}/s`;
}

export function formatEta(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return "—";
  if (seconds < 1) return "< 1s";
  if (seconds < 60) return `${Math.ceil(seconds)}s`;
  const mins = Math.floor(seconds / 60);
  const secs = Math.ceil(seconds % 60);
  return `${mins}m ${secs}s`;
}
