import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { EMIL_EASE, EMIL_SPRING } from "../lib/motion";

export type LegalDoc = "privacy" | "terms" | "security" | "cookies" | null;

interface LegalModalProps {
  doc: LegalDoc;
  onClose: () => void;
  onAcceptCookies?: () => void;
  onResetCookies?: () => void;
}

const CONTENT: Record<
  Exclude<LegalDoc, null>,
  { title: string; updated: string; sections: { heading: string; body: string }[] }
> = {
  privacy: {
    title: "Privacy Policy",
    updated: "Effective January 1, 2027",
    sections: [
      {
        heading: "Zero-Upload Architecture",
        body: "Drift streams files, folders, and snippets directly between your devices over WebRTC DataChannels. Your files are never uploaded to, stored on, or inspected by any cloud server.",
      },
      {
        heading: "Ephemeral Signaling",
        body: "A lightweight WebSocket relay temporarily passes room codes and WebRTC connection handshakes (SDP/ICE). These messages exist only in memory while pairing and are discarded immediately when you close the tab.",
      },
      {
        heading: "No Accounts or Analytics",
        body: "Drift does not require sign-up, does not collect personal profiles, and does not run third-party advertising trackers.",
      },
    ],
  },
  terms: {
    title: "Terms of Use",
    updated: "Effective January 1, 2027",
    sections: [
      {
        heading: "Acceptable Use",
        body: "You are solely responsible for the files, folders, and snippets you transmit using Drift. Do not use the service to distribute unlawful, infringing, or malicious content.",
      },
      {
        heading: "Direct Peer-to-Peer Delivery",
        body: "Transfers occur directly between participating browsers. Drift provides no cloud backup or recovery if a tab is closed or a connection drops mid-transfer.",
      },
      {
        heading: "No Warranty",
        body: "Drift is provided 'as is' without warranties of any kind. Always keep backups of critical data.",
      },
    ],
  },
  security: {
    title: "Security & Compliance",
    updated: "Architecture Overview",
    sections: [
      {
        heading: "End-to-End Encryption",
        body: "Every session performs an ephemeral ECDH (P-256) key exchange over WebRTC DTLS to derive a unique AES-256-GCM key. Each 64 KB chunk is encrypted with a fresh 12-byte IV.",
      },
      {
        heading: "Data Minimization",
        body: "Because zero file bytes touch our infrastructure, Drift adheres to strict data-minimization principles compatible with GDPR and CCPA expectations.",
      },
    ],
  },
  cookies: {
    title: "Browser Cookies & Storage",
    updated: "Zero Tracking Cookies",
    sections: [
      {
        heading: "Strictly Essential Storage",
        body: "Drift sets a single first-party cookie (drift_consent) and localStorage entry solely to remember your cookie notice preference. No advertising, analytics, or cross-site cookies are ever used.",
      },
      {
        heading: "In-Memory Session State",
        body: "Room codes, encryption keys, and received file blobs live strictly in browser memory for the lifetime of your tab.",
      },
    ],
  },
};

export function LegalModal({
  doc,
  onClose,
  onAcceptCookies,
  onResetCookies,
}: LegalModalProps) {
  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doc, onClose]);

  const data = doc ? CONTENT[doc] : null;

  return (
    <AnimatePresence>
      {doc && data && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: EMIL_EASE }}
          onClick={onClose}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#141413]/30 px-4 backdrop-blur-xs"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="legal-modal-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={EMIL_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[24px] border border-[#E6E3DC] bg-white p-6 shadow-[0_24px_60px_rgba(20,20,19,0.16)]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#EFECE6] pb-4">
              <div>
                <h2
                  id="legal-modal-title"
                  className="text-lg font-semibold tracking-tight text-[#141413]"
                >
                  {data.title}
                </h2>
                <p className="mt-0.5 text-xs text-[#66645E]">{data.updated}</p>
              </div>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={onClose}
                className="rounded-full p-1.5 text-[#66645E] transition-colors hover:bg-[#F5F3EE] hover:text-[#141413]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-4">
              {data.sections.map((s) => (
                <div key={s.heading}>
                  <h3 className="text-xs font-semibold text-[#141413]">{s.heading}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#66645E]">{s.body}</p>
                </div>
              ))}
            </div>

            {doc === "cookies" && (
              <div className="mt-6 flex items-center justify-end gap-2 border-t border-[#EFECE6] pt-4">
                {onResetCookies && (
                  <button
                    type="button"
                    onClick={() => {
                      onResetCookies();
                      onClose();
                    }}
                    className="rounded-full border border-[#E6E3DC] px-3.5 py-1.5 text-xs font-medium text-[#66645E] hover:bg-[#F5F3EE] hover:text-[#141413]"
                  >
                    Clear preference
                  </button>
                )}
                {onAcceptCookies && (
                  <button
                    type="button"
                    onClick={() => {
                      onAcceptCookies();
                      onClose();
                    }}
                    className="rounded-full bg-[#141413] px-4 py-1.5 text-xs font-medium text-white hover:opacity-90"
                  >
                    Accept essential
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
