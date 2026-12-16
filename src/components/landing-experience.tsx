"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { LoadingScreen } from "./brand-opening";

type Stage = "loading" | "intro" | "ambient";
const PORTRAIT_MEDIA = "(max-width: 1024px) and (orientation: portrait)";
const STARS = Array.from({ length: 72 }, (_, i) => {
  const n = (seed: number) => { let v = Math.imul(seed ^ 61, 0x45d9f3b); v ^= v >>> 16; v = Math.imul(v, 0x45d9f3b); return (v >>> 0) / 4294967296; };
  let x = n(i + 1) * 100;
  const y = n(i + 92) * 100;
  if (x > 16 && x < 79 && y > 23 && y < 85) x = i % 2 ? 5 + n(i + 38) * 9 : 86 + n(i + 29) * 10;
  const round = (value: number) => Number(value.toFixed(2));
  return { x: round(x), y: round(y), size: i % 9 === 0 ? 8 : round(1 + n(i + 33) * 2), duration: round(3 + n(i + 16) * 5), delay: round(-n(i + 4) * 9) };
});

function ActionDialog({ type, dialogRef }: { type: "login" | "signup"; dialogRef: React.RefObject<HTMLDialogElement | null> }) {
  const signup = type === "signup";
  return (
    <dialog ref={dialogRef} className="landing-dialog" aria-labelledby={`${type}-title`} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="dialog-content">
        <form method="dialog"><button className="dialog-close" aria-label="Fechar" type="submit">×</button></form>
        <Image src="/beile-logo.svg" alt="Beile" width={134} height={66} unoptimized className="dialog-logo" />
        <p className="eyebrow">Um novo tempo para cuidar</p>
        <h2 id={`${type}-title`}>{signup ? "Seu próximo capítulo está chegando." : "Seu espaço na Beile."}</h2>
        <p>{signup ? "Estamos preparando a Beile para receber você. A criação da sua página estará disponível em breve." : "A área de acesso estará disponível em breve. Enquanto isso, conheça uma forma mais simples de organizar seus agendamentos."}</p>
        <form method="dialog"><button className="button button-primary" onClick={() => document.getElementById("como-funciona")?.scrollIntoView({ behavior: "smooth" })}>Conhecer como funciona <span aria-hidden="true">↗</span></button></form>
      </div>
    </dialog>
  );
}

export function LandingExperience({ children }: { children?: ReactNode }) {
  const [stage, setStage] = useState<Stage>("loading");
  const [videoReady, setVideoReady] = useState(false);
  const [pageReady, setPageReady] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [run, setRun] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const replayRef = useRef<HTMLButtonElement>(null);
  const signup = useRef<HTMLDialogElement>(null);
  const login = useRef<HTMLDialogElement>(null);
  const started = useRef(false);
  const reducedRef = useRef(false);
  const replaying = useRef(false);
  const videoFailed = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const settled = (image: HTMLImageElement) => {
      // Include images below the fold and inside dialogs in the opening preload.
      image.loading = "eager";
      return image.decode().catch(() => {});
    };
    const background = new window.Image();
    background.src = matchMedia(PORTRAIT_MEDIA).matches ? "/beile-ambient-mobile.jpg" : "/beile-ambient.jpg";
    const pageLoaded = document.readyState === "complete" ? Promise.resolve() : new Promise<void>((resolve) => window.addEventListener("load", () => resolve(), { once: true }));
    void Promise.allSettled([pageLoaded, document.fonts.ready, settled(background), ...Array.from(document.images, settled)]).then(() => {
      if (!cancelled) setPageReady(true);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (revealed) return;
    const root = document.documentElement;
    root.setAttribute("data-beile-opening", "true");
    window.scrollTo({ top: 0, behavior: "instant" });
    const preventScroll = (event: Event) => event.preventDefault();
    document.addEventListener("touchmove", preventScroll, { passive: false });
    document.addEventListener("wheel", preventScroll, { passive: false });
    return () => {
      root.removeAttribute("data-beile-opening");
      document.removeEventListener("touchmove", preventScroll);
      document.removeEventListener("wheel", preventScroll);
    };
  }, [revealed]);

  const finish = useCallback(() => {
    videoRef.current?.pause();
    setRevealed(true);
    setStage("ambient");
    if (replaying.current) {
      replaying.current = false;
      requestAnimationFrame(() => replayRef.current?.focus({ preventScroll: true }));
    }
  }, []);

  const begin = useCallback(() => {
    if (reducedRef.current || videoFailed.current || !videoRef.current || videoRef.current.error || videoRef.current.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) { finish(); return; }
    setStage("intro");
    const video = videoRef.current;
    video.currentTime = 0;
    void video.play().catch(finish);
  }, [finish]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const portrait = matchMedia(PORTRAIT_MEDIA);
    let restorePosition: (() => void) | undefined;
    const selectFormat = () => {
      const source = portrait.matches ? "/beile-entrance-mobile.mp4" : "/beile-entrance.mp4";
      video.poster = portrait.matches ? "/beile-ambient-mobile.jpg" : "/beile-ambient.jpg";
      if (!video.currentSrc || new URL(video.currentSrc).pathname === source) return;
      const position = video.currentTime;
      const resume = !video.paused;
      if (restorePosition) video.removeEventListener("loadedmetadata", restorePosition);
      restorePosition = () => {
        video.currentTime = Math.min(position, Math.max(0, video.duration - .1));
        if (resume) void video.play().catch(finish);
      };
      video.addEventListener("loadedmetadata", restorePosition, { once: true });
      video.load();
    };
    const checkReady = () => { if (video.readyState >= 3 || video.error || video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE) setVideoReady(true); };
    // Cached media may have fired canplay before React hydrated the page.
    video.addEventListener("canplay", checkReady);
    video.addEventListener("error", checkReady);
    portrait.addEventListener("change", selectFormat);
    const frame = requestAnimationFrame(() => { selectFormat(); checkReady(); });
    return () => {
      cancelAnimationFrame(frame);
      video.removeEventListener("canplay", checkReady);
      video.removeEventListener("error", checkReady);
      portrait.removeEventListener("change", selectFormat);
      if (restorePosition) video.removeEventListener("loadedmetadata", restorePosition);
    };
  }, [finish]);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => {
      reducedRef.current = media.matches;
      setReduced(media.matches);
      if (media.matches && started.current) { videoRef.current?.pause(); finish(); }
    };
    change();
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, [finish]);

  useEffect(() => {
    if (stage !== "intro") return;
    started.current = true;
    // Covers stalled media and browsers that refuse automatic playback.
    const timeout = setTimeout(finish, 6500);
    return () => clearTimeout(timeout);
  }, [stage, finish]);

  const replay = () => {
    videoRef.current?.pause();
    started.current = false;
    replaying.current = true;
    setRevealed(false);
    setStage("loading");
    setRun((n) => n + 1);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  return (
    <>
      <div className="landing" data-stage={stage} data-revealed={revealed} data-reduced={reduced} data-resources-ready={pageReady && (videoReady || reduced)}>
        <section className="hero-scene" aria-label="Apresentação da Beile">
          <div className="hero-atmosphere" aria-hidden="true">
            <div className="ambient-image" />
            <div className="ambient-glow ambient-glow-one" />
            <div className="ambient-glow ambient-glow-two" />
            <div className="ambient-stars">{STARS.map((star, i) => <span key={i} className={i % 9 === 0 ? "ambient-star ambient-spark" : "ambient-star"} style={{ left: `${star.x}%`, top: `${star.y}%`, width: star.size, height: star.size, "--twinkle-duration": `${star.duration}s`, "--twinkle-delay": `${star.delay}s` } as CSSProperties} />)}</div>
          </div>
          <video
            ref={videoRef}
            className="hero-video"
            poster="/beile-ambient.jpg"
            muted playsInline preload="auto" aria-hidden="true" tabIndex={-1}
            onCanPlay={() => setVideoReady(true)}
            onError={() => { setVideoReady(true); if (started.current) finish(); }}
            onTimeUpdate={(event) => { if (event.currentTarget.currentTime >= 2.85 && started.current) setRevealed(true); }}
            onEnded={finish}
          >
            <source src="/beile-entrance-mobile.mp4" media={PORTRAIT_MEDIA} type="video/mp4" onError={() => { videoFailed.current = true; setVideoReady(true); if (started.current) finish(); }} />
            <source src="/beile-entrance.mp4" type="video/mp4" onError={() => { videoFailed.current = true; setVideoReady(true); if (started.current) finish(); }} />
          </video>

          <div className="site-content" inert={!revealed} aria-hidden={!revealed}>
            <header className="site-header reveal-item" data-node-id="215:3644">
              <div className="header-capsule">
                <a href="#inicio" className="brand-link" aria-label="Beile — início"><Image src="/beile-logo.svg" alt="Beile" width={134} height={66} unoptimized className="header-logo" /></a>
                <nav aria-label="Acesso à Beile" className="header-actions">
                  <button className="button button-text header-login" onClick={() => login.current?.showModal()}>Login</button>
                  <button className="button button-primary header-signup" onClick={() => signup.current?.showModal()}>Cadastre-se</button>
                </nav>
              </div>
            </header>

            <main id="inicio" className="hero-content">
              <p className="eyebrow hero-eyebrow reveal-item">Seu tempo merece cuidado.</p>
              <h1 className="hero-title reveal-item" data-node-id="226:20">Uma agenda que acompanha sua rotina de <span>beleza e bem-estar.</span></h1>
              <p className="hero-description reveal-item" data-node-id="229:30">Uma página com seus serviços, preços e horários disponíveis. Compartilhe seu link e acompanhe os agendamentos em um só lugar.</p>
              <div className="hero-actions reveal-item">
                <button className="button button-primary button-large" onClick={() => signup.current?.showModal()}>Criar minha página <span aria-hidden="true">↗</span></button>
                <a href="#como-funciona" className="button button-secondary button-large">Ver como funciona <span aria-hidden="true">↓</span></a>
              </div>
              <p className="hero-note reveal-item"><span aria-hidden="true" className="note-dot" />Seu cliente agenda pelo link. Sem criar uma conta.</p>
            </main>
            <a href="#como-funciona" className="hero-scroll reveal-item"><span>Mais espaço para o que importa</span><span aria-hidden="true">↓</span></a>
          </div>
          {stage === "intro" && <button className="skip-intro" onClick={() => { videoRef.current?.pause(); finish(); }}>Pular abertura <span aria-hidden="true">→</span></button>}
        </section>

        <div className="continuation" inert={!revealed} aria-hidden={!revealed}>
          <section id="como-funciona" className="how-section">
            <div className="how-intro"><p className="eyebrow">Simples desde o primeiro agendamento</p><h2>Sua agenda organizada.<br /><span>Mais tempo para cuidar.</span></h2><p>Do seu link ao próximo atendimento, em três passos.</p></div>
            <div className="how-steps">{[
              ["01", "Prepare seu espaço", "Cadastre seus serviços, preços e horários de atendimento."],
              ["02", "Compartilhe seu link", "Coloque sua página na bio do Instagram e envie pelo WhatsApp."],
              ["03", "Receba os agendamentos", "Seu cliente escolhe o serviço e o horário. Você acompanha tudo em um só lugar."],
            ].map(([n, title, text]) => <article className="how-step" key={n}><span className="step-number">{n}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
          </section>
          {children}
          <footer className="landing-footer"><Image src="/beile-logo.svg" alt="Beile" width={134} height={66} unoptimized className="footer-logo" /><p>Beleza em seu próprio ritmo.</p><button ref={replayRef} className="replay-button" onClick={replay}>Rever tela de carregamento</button></footer>
        </div>
      </div>
      <ActionDialog type="signup" dialogRef={signup} />
      <ActionDialog type="login" dialogRef={login} />
      {stage === "loading" && <LoadingScreen key={run} onComplete={begin} minimumDuration={4000} resourceReady={pageReady && (videoReady || reduced)} />}
    </>
  );
}
