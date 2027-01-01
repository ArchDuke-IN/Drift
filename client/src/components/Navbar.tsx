import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { RefreshCw } from "lucide-react";
import type { ConnectionPhase } from "../hooks/usePeerDrop";
import { EMIL_SPRING } from "../lib/motion";
import type { DevicePlatform } from "../lib/platform";

interface NavbarProps {
  phase: ConnectionPhase;
  logoVisible: boolean;
  platform: DevicePlatform;
  onNewRoom: () => void;
}

export function Navbar({ phase, logoVisible, platform, onNewRoom }: NavbarProps) {
  const isConnected = phase === "connected";
  const [spinCount, setSpinCount] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const lastYRef = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (y > 80 && y > lastYRef.current + 4) {
        setHidden(true);
      } else if (y < lastYRef.current - 4 || y <= 40) {
        setHidden(false);
      }
      lastYRef.current = y;
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleNewRoom = () => {
    setSpinCount((c) => c + 1);
    onNewRoom();
  };

  if (platform === "android") {
    return (
      <header className="sticky top-0 z-50 border-b border-[#E6E3DC] bg-[#F5F3EE]/95 px-4 py-3 backdrop-blur-md">
        <nav className="mx-auto flex items-center justify-between">
          <a href="#" className="flex items-center gap-2.5">
            <img
              id="nav-logo"
              src="/logo.png"
              alt="Drift"
              className={`h-7 w-7 object-contain transition-opacity duration-300 ${
                logoVisible ? "opacity-100" : "opacity-0"
              }`}
            />
            <span className="text-lg font-semibold tracking-[-0.03em] text-[#141413]">
              Drift
            </span>
          </a>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                isConnected
                  ? "bg-[#E9F7EE] text-[#1D7A43]"
                  : phase === "error"
                  ? "bg-[#FDECEC] text-[#B42318]"
                  : "bg-[#EAE7DF] text-[#57554F]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isConnected
                    ? "bg-[#2E9E5B]"
                    : phase === "error"
                    ? "bg-[#D92D20]"
                    : "bg-[#C47D61]"
                }`}
              />
              {isConnected ? "Connected" : phase === "error" ? "Offline" : "Waiting"}
            </span>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              transition={EMIL_SPRING}
              onClick={handleNewRoom}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#E9CEE3]/70 px-3 py-1.5 text-xs font-semibold text-[#141413]"
            >
              <motion.span
                animate={{ rotate: spinCount * 180 }}
                transition={EMIL_SPRING}
                className="inline-flex"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </motion.span>
              New
            </motion.button>
          </div>
        </nav>
      </header>
    );
  }

  return (
    <motion.header
      animate={{
        y: hidden ? -72 : 0,
        opacity: hidden ? 0 : 1,
      }}
      transition={EMIL_SPRING}
      className={`sticky top-4 z-50 px-4 pt-[env(safe-area-inset-top)] ${
        hidden ? "pointer-events-none" : ""
      }`}
    >
      <nav
        className={`mx-auto flex w-full max-w-4xl items-center justify-between rounded-full border px-3.5 py-2 transition-all duration-300 ${
          scrolled
            ? "border-[#E6E3DC]/60 bg-[#F5F3EE]/75 shadow-none backdrop-blur-xl"
            : platform === "ios"
            ? "border-[#E6E3DC] bg-white/80 shadow-[0_4px_24px_rgba(20,20,19,0.05)] backdrop-blur-xl"
            : "border-[#E6E3DC] bg-white/90 shadow-[0_4px_24px_rgba(20,20,19,0.05)] backdrop-blur-md"
        }`}
      >
        <a href="#" className="flex items-center gap-2.5 pl-1.5">
          <img
            id="nav-logo"
            src="/logo.png"
            alt="Drift"
            className={`h-7 w-7 object-contain transition-opacity duration-300 ${
              logoVisible ? "opacity-100" : "opacity-0"
            }`}
          />
          <span className="text-base font-semibold tracking-[-0.03em] text-[#141413]">
            Drift
          </span>
        </a>

        <div className="flex items-center gap-2.5">
          <motion.span
            layout
            transition={EMIL_SPRING}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              isConnected
                ? "bg-[#E9F7EE] text-[#1D7A43]"
                : phase === "error"
                ? "bg-[#FDECEC] text-[#B42318]"
                : "bg-[#F5F3EE] text-[#66645E]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isConnected
                  ? "bg-[#2E9E5B] animate-pulse"
                  : phase === "error"
                  ? "bg-[#D92D20]"
                  : "bg-[#C47D61] animate-pulse"
              }`}
            />
            {isConnected ? "Connected" : phase === "error" ? "Offline" : "Waiting"}
          </motion.span>

          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            transition={EMIL_SPRING}
            onClick={handleNewRoom}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#141413] px-4 py-1.5 text-xs font-medium text-white"
          >
            <motion.span
              animate={{ rotate: spinCount * 180 }}
              transition={EMIL_SPRING}
              className="inline-flex"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </motion.span>
            New room
          </motion.button>
        </div>
      </nav>
    </motion.header>
  );
}
