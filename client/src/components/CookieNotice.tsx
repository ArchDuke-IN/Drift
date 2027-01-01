import { AnimatePresence, motion } from "framer-motion";
import { EMIL_SPRING } from "../lib/motion";

interface CookieNoticeProps {
  visible: boolean;
  onAccept: () => void;
  onManage: () => void;
}

export function CookieNotice({ visible, onAccept, onManage }: CookieNoticeProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          aria-label="Cookie notice"
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={EMIL_SPRING}
          className="fixed bottom-4 left-4 z-50 max-w-xs rounded-2xl border border-[#E6E3DC] bg-white/95 p-4 shadow-[0_12px_36px_rgba(20,20,19,0.1)] backdrop-blur-md"
        >
          <p className="text-xs leading-relaxed text-[#66645E]">
            Drift uses <strong className="font-medium text-[#141413]">zero tracking cookies</strong>
            —only essential browser storage for your preferences.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              transition={EMIL_SPRING}
              onClick={onAccept}
              className="rounded-full bg-[#141413] px-3.5 py-1.5 text-[11px] font-medium text-white hover:opacity-90"
            >
              Got it
            </motion.button>
            <button
              type="button"
              onClick={onManage}
              className="rounded-full border border-[#E6E3DC] px-3 py-1.5 text-[11px] font-medium text-[#66645E] transition-colors hover:bg-[#F5F3EE] hover:text-[#141413]"
            >
              Details
            </button>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
