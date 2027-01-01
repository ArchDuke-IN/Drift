import { useEffect, useState } from "react";

export type DevicePlatform = "ios" | "android" | "desktop";

export function detectPlatform(): DevicePlatform {
  if (typeof window === "undefined") return "desktop";

  const override = new URLSearchParams(window.location.search).get("os");
  if (override === "ios" || override === "android" || override === "desktop") {
    return override;
  }

  const ua = navigator.userAgent || "";
  if (/android/i.test(ua)) {
    return "android";
  }

  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  if (isIOS) {
    return "ios";
  }

  // Ensure narrow mobile viewports (including DevTools emulation) always get the mobile UI
  if (window.innerWidth < 768) {
    return "ios";
  }

  return "desktop";
}

export function useDevicePlatform(): DevicePlatform {
  const [platform, setPlatform] = useState<DevicePlatform>(() => detectPlatform());

  useEffect(() => {
    const onResize = () => setPlatform(detectPlatform());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return platform;
}
