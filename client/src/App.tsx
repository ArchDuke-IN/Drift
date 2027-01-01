import { useCallback, useEffect, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import gsap from "gsap";
import { CookieNotice } from "./components/CookieNotice";
import { Footer } from "./components/Footer";
import { LegalModal, type LegalDoc } from "./components/LegalModal";
import { MobileShell } from "./components/MobileShell";
import { Navbar } from "./components/Navbar";
import { Preloader } from "./components/Preloader";
import { TransferStudio } from "./components/TransferStudio";
import { usePeerDrop } from "./hooks/usePeerDrop";
import { useDevicePlatform } from "./lib/platform";

const HERO_LINE_1 = ["Drop", "files", "directly,"];
const HERO_LINE_2 = ["device", "to", "device."];

export function App() {
  const peer = usePeerDrop();
  const [ready, setReady] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDoc>(null);
  const [showCookieNotice, setShowCookieNotice] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const hasCookie = document.cookie.includes("drift_consent=accepted");
    const hasLocal = window.localStorage.getItem("drift_consent") === "accepted";
    return !hasCookie && !hasLocal;
  });
  const platform = useDevicePlatform();
  const mainRef = useRef<HTMLElement>(null);

  const acceptCookies = useCallback(() => {
    document.cookie = "drift_consent=accepted; max-age=31536000; path=/; SameSite=Lax";
    window.localStorage.setItem("drift_consent", "accepted");
    setShowCookieNotice(false);
  }, []);

  const resetCookies = useCallback(() => {
    document.cookie = "drift_consent=; max-age=0; path=/; SameSite=Lax";
    window.localStorage.removeItem("drift_consent");
    setShowCookieNotice(true);
  }, []);

  const handlePreloaderDone = useCallback(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || platform !== "desktop" || !mainRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".gsap-hero-word",
        { yPercent: 115, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 0.72,
          stagger: 0.055,
          ease: "power4.out",
        }
      );
      gsap.fromTo(
        ".gsap-hero-sub",
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, delay: 0.22, ease: "power3.out" }
      );
      gsap.fromTo(
        ".gsap-studio-card",
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.68, delay: 0.28, ease: "power3.out" }
      );
    }, mainRef);

    return () => ctx.revert();
  }, [ready, platform]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-[#F5F3EE] text-[#141413]">
        <Preloader onComplete={handlePreloaderDone} />

        <Navbar
          phase={peer.phase}
          logoVisible={ready}
          platform={platform}
          onNewRoom={peer.regenerateRoom}
        />

        {platform === "desktop" ? (
          <main ref={mainRef} className="flex-1 px-4 pt-7 pb-12 sm:pt-10">
            <section className="mx-auto max-w-4xl text-center">
              <h1 className="text-[clamp(2.4rem,5.5vw,4rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-[#141413]">
                <span className="block overflow-hidden">
                  {HERO_LINE_1.map((word) => (
                    <span
                      key={word}
                      className="gsap-hero-word mr-[0.22em] inline-block opacity-0"
                    >
                      {word}
                    </span>
                  ))}
                </span>
                <span className="block overflow-hidden">
                  {HERO_LINE_2.map((word) => (
                    <span
                      key={word}
                      className="gsap-hero-word mr-[0.22em] inline-block opacity-0"
                    >
                      {word}
                    </span>
                  ))}
                </span>
              </h1>

              <p className="gsap-hero-sub mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-[#66645E] opacity-0 sm:text-base">
                Scan the QR or share the code to send files, folders, and snippets straight between
                your devices.
              </p>
            </section>

            <section className="gsap-studio-card relative mt-7 opacity-0 sm:mt-9">
              <TransferStudio
                roomCode={peer.roomCode}
                phase={peer.phase}
                statusNote={peer.statusNote}
                sasEmojis={peer.sasEmojis}
                fingerprint={peer.fingerprint}
                transfers={peer.transfers}
                snippets={peer.snippets}
                autoSave={peer.autoSave}
                setAutoSave={peer.setAutoSave}
                onJoinRoom={peer.connectToRoom}
                onRegenerateRoom={peer.regenerateRoom}
                onSendFiles={peer.sendFiles}
                onSendSnippet={peer.sendSnippet}
                onCancelTransfer={peer.cancelTransfer}
                onRemoveTransfer={peer.removeTransfer}
                onClearCompleted={peer.clearCompleted}
              />
            </section>
          </main>
        ) : (
          <MobileShell
            platform={platform}
            roomCode={peer.roomCode}
            phase={peer.phase}
            statusNote={peer.statusNote}
            sasEmojis={peer.sasEmojis}
            transfers={peer.transfers}
            snippets={peer.snippets}
            autoSave={peer.autoSave}
            setAutoSave={peer.setAutoSave}
            onJoinRoom={peer.connectToRoom}
            onSendFiles={peer.sendFiles}
            onSendSnippet={peer.sendSnippet}
            onCancelTransfer={peer.cancelTransfer}
            onRemoveTransfer={peer.removeTransfer}
            onClearCompleted={peer.clearCompleted}
          />
        )}

        {platform === "desktop" && <Footer onOpenLegal={setLegalDoc} />}

        <CookieNotice
          visible={ready && platform === "desktop" && showCookieNotice}
          onAccept={acceptCookies}
          onManage={() => setLegalDoc("cookies")}
        />

        <LegalModal
          doc={legalDoc}
          onClose={() => setLegalDoc(null)}
          onAcceptCookies={acceptCookies}
          onResetCookies={resetCookies}
        />
      </div>
    </MotionConfig>
  );
}

export default App;
