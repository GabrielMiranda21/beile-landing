"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

const LOGO = "/beile-logo.svg";

function OrbitGeometry() {
  return (
    <svg className="orbit-geometry" viewBox="0 0 480 480" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="axis-fade">
          <stop stopColor="#576A94" stopOpacity="0" />
          <stop offset=".5" stopColor="#576A94" stopOpacity=".22" />
          <stop offset="1" stopColor="#576A94" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M12 240H468" stroke="url(#axis-fade)" strokeWidth=".75" />
      <path d="M12 240H468" stroke="url(#axis-fade)" strokeWidth=".75" transform="rotate(90 240 240)" />
      <circle cx="240" cy="240" r="144" stroke="#576A94" strokeOpacity=".08" strokeWidth=".75" />
      <g className="orbit orbit-outer">
        <circle cx="240" cy="240" r="204" stroke="#576A94" strokeOpacity=".19" strokeWidth=".75" strokeDasharray="2 9" />
        <circle cx="240" cy="36" r="3" fill="#576A94" fillOpacity=".5" />
        <circle cx="416.7" cy="342" r="2" fill="#543254" fillOpacity=".4" />
        <circle cx="63.3" cy="342" r="1.5" fill="#576A94" fillOpacity=".4" />
      </g>
      <g className="orbit orbit-inner">
        <ellipse cx="240" cy="240" rx="176" ry="110" transform="rotate(-32 240 240)" stroke="#543254" strokeOpacity=".16" strokeWidth=".75" strokeDasharray="28 8 2 8" />
        <circle cx="389.3" cy="146.7" r="2.5" fill="#543254" fillOpacity=".4" />
        <circle cx="90.7" cy="333.3" r="2" fill="#576A94" fillOpacity=".45" />
      </g>
      <g stroke="#576A94" strokeOpacity=".32" strokeWidth=".75">
        <path d="M87 105v10m-5-5h10M370 377v8m-4-4h8" />
      </g>
    </svg>
  );
}

export function LoadingScreen({ onComplete, minimumDuration = 4000, resourceReady = true }: { onComplete: () => void; minimumDuration?: number; resourceReady?: boolean }) {
  const [progress, setProgress] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const logoRef = useRef<HTMLImageElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const resourceReadyRef = useRef(resourceReady);

  useEffect(() => { resourceReadyRef.current = resourceReady; }, [resourceReady]);

  useEffect(() => {
    const image = logoRef.current;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const started = performance.now();
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    let disposed = false;
    let imageReady = false;
    let completedAt: number | null = null;
    let frame = 0;
    let exitTimer: ReturnType<typeof setTimeout>;

    document.body.style.overflow = "hidden";
    screenRef.current?.focus({ preventScroll: true });

    const ready = async () => {
      try {
        await image?.decode();
      } catch {
        if (!disposed) setImageFailed(true);
      }
      if (!disposed) imageReady = true;
    };
    const failed = () => {
      if (disposed) return;
      setImageFailed(true);
      imageReady = true;
    };

    image?.addEventListener("load", ready);
    image?.addEventListener("error", failed);
    if (image?.complete) {
      if (image.naturalWidth > 0) void ready();
      else failed();
    }
    // A stalled asset must never lock the visitor out of the site.
    const assetTimeout = setTimeout(() => { resourceReadyRef.current = true; failed(); }, 8000);

    const tick = (now: number) => {
      if (disposed) return;
      const duration = media.matches ? 160 : minimumDuration;
      const elapsed = now - started;
      const timedProgress = Math.floor(Math.min(elapsed / duration, 1) * 100);
      const next = imageReady && resourceReadyRef.current ? timedProgress : Math.min(timedProgress, 94);
      setProgress(next);

      if (next === 100) {
        completedAt ??= now;
        if (now - completedAt >= (media.matches ? 80 : 160)) {
          setExiting(true);
          exitTimer = setTimeout(onComplete, media.matches ? 120 : 500);
          return;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      clearTimeout(assetTimeout);
      clearTimeout(exitTimer);
      image?.removeEventListener("load", ready);
      image?.removeEventListener("error", failed);
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [onComplete, minimumDuration]);

  const message = imageFailed
    ? "A abertura está pronta. Vamos continuar."
    : progress < 38
      ? "Alinhando órbita estelar"
      : progress < 84
        ? "Preparando galáxia Beile"
        : "Pronto para exibição";

  return (
    <div
      ref={screenRef}
      className="brand-opening fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden outline-none"
      data-exiting={exiting}
      data-testid="brand-opening"
      tabIndex={-1}
    >
      <span className="opening-eyebrow absolute top-8 text-[10px] tracking-[.32em] uppercase sm:top-12">
        Um novo tempo para cuidar
      </span>

      <div className="opening-composition flex w-full flex-col items-center px-6">
        <div className="orbit-stage relative flex shrink-0 items-center justify-center">
          <OrbitGeometry />
          {imageFailed ? (
            <span className="logo-fallback">Beile</span>
          ) : (
            <Image
              ref={logoRef}
              src={LOGO}
              alt="Beile"
              width={134}
              height={66}
              preload
              unoptimized
              className="opening-logo relative z-10 h-auto w-[176px] sm:w-[208px]"
            />
          )}
        </div>

        <div className="opening-progress w-full max-w-[320px] sm:max-w-[360px]">
          <div className="progress-track h-[2px] w-full overflow-hidden" aria-hidden="true">
            <div className="progress-fill h-full w-full origin-left" style={{ transform: `scaleX(${progress / 100})` }} />
          </div>
          <div className="mt-5 flex items-start justify-between gap-4">
            <p className="opening-status text-[11px] leading-5 sm:text-xs" role="status" aria-live="polite" aria-atomic="true">
              {message}
            </p>
            <span className="opening-percent font-mono text-[11px] leading-5 tabular-nums sm:text-xs" aria-hidden="true">
              {String(progress).padStart(3, "0")}%
            </span>
          </div>
        </div>
      </div>

      <p className="opening-signoff absolute bottom-8 text-[9px] tracking-[.24em] uppercase sm:bottom-12">
        Beleza em seu próprio ritmo
      </p>
    </div>
  );
}

export function BrandOpening({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(true);
  const [run, setRun] = useState(0);
  const replayRef = useRef<HTMLButtonElement>(null);
  const complete = useCallback(() => {
    setVisible(false);
    if (run > 0) {
      // Wait until React removes inert before returning focus to the trigger.
      requestAnimationFrame(() => replayRef.current?.focus({ preventScroll: true }));
    }
  }, [run]);

  return (
    <>
      <div inert={visible} className="site-shell flex min-h-svh flex-col">
        {children}
        <footer className="mt-auto flex justify-center px-6 pb-8 pt-8">
          <button
            ref={replayRef}
            type="button"
            onClick={() => {
              setRun((value) => value + 1);
              setVisible(true);
            }}
            className="replay-button min-h-11 rounded-sm px-3 text-xs underline decoration-[#576a94]/25 underline-offset-4 transition-colors hover:text-[#543254] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#576a94]"
          >
            Rever tela de carregamento
          </button>
        </footer>
      </div>
      {visible && <LoadingScreen key={run} onComplete={complete} />}
    </>
  );
}
