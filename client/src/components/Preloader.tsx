import { useEffect, useRef, useState } from "react";
import { Logo3D } from "./Logo3D";

interface PreloaderProps {
  onComplete: () => void;
}

const LOGO_SIZE = 156;
// At fov=34deg, z=4.4, frustum height = 2 * 4.4 * tan(17deg) = 2.6902; logoContours span [-1, 1] (2.0 units)
// and logo.png has ~8% padding, so rendered mark ratio matches navLogo.png at ~0.785 of canvas size
const LOGO_FILL_RATIO = 0.785;

export function Preloader({ onComplete }: PreloaderProps) {
  const [leaving, setLeaving] = useState(false);
  const [done, setDone] = useState(false);
  const [flyTransform, setFlyTransform] = useState("translate3d(0px, 0px, 0) scale(1)");
  const logoBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t1 = window.setTimeout(() => {
      const navLogo = document.getElementById("nav-logo");
      const logoBox = logoBoxRef.current;
      if (navLogo && logoBox) {
        const fromRect = logoBox.getBoundingClientRect();
        const toRect = navLogo.getBoundingClientRect();

        const dx = toRect.left + toRect.width / 2 - (fromRect.left + fromRect.width / 2);
        const dy = toRect.top + toRect.height / 2 - (fromRect.top + fromRect.height / 2);
        const scale = toRect.width / (LOGO_SIZE * LOGO_FILL_RATIO);

        setFlyTransform(`translate3d(${dx}px, ${dy}px, 0) scale(${scale})`);
      }
      setLeaving(true);
    }, 950);

    const t2 = window.setTimeout(() => {
      setDone(true);
      onComplete();
    }, 1700);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onComplete]);

  if (done) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center"
    >
      <div
        className={`absolute inset-0 bg-[#F5F3EE] transition-opacity duration-500 ease-out ${
          leaving ? "opacity-0" : "opacity-100"
        }`}
      />

      <div
        ref={logoBoxRef}
        style={{
          transform: leaving ? flyTransform : "translate3d(0px, 0px, 0) scale(1)",
          transition: "transform 720ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="relative flex items-center justify-center"
      >
        <Logo3D size={LOGO_SIZE} spinningOut={leaving} />
        <span
          className={`absolute top-full -mt-1 text-2xl font-semibold tracking-[-0.04em] text-[#141413] transition-opacity duration-200 ${
            leaving ? "opacity-0" : "opacity-100"
          }`}
        >
          Drift
        </span>
      </div>
    </div>
  );
}
