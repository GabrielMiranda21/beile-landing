"use client";

import Image from "next/image";
import Lenis from "lenis";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { LoadingScreen } from "./brand-opening";

type Stage = "loading" | "intro" | "ambient";
const PORTRAIT_MEDIA = "(max-width: 1024px) and (orientation: portrait)";
const AGENDA_PREVIEW = "/beile-agenda-atualizada.png";
const PRODUCT_DETAILS = [
  { title: "Serviços e preços", x: 460, y: 435, size: 300 },
  { title: "Horários disponíveis", x: 148, y: 755, size: 400 },
  { title: "Novos pedidos", x: 725, y: 890, size: 280 },
  { title: "Status dos atendimentos", x: 620, y: 440, size: 300 },
  { title: "Seu calendário", x: 1020, y: 290, size: 380 },
  { title: "Seu link de agendamento", x: 715, y: 775, size: 310 },
];
const STARS = Array.from({ length: 72 }, (_, i) => {
  const n = (seed: number) => { let v = Math.imul(seed ^ 61, 0x45d9f3b); v ^= v >>> 16; v = Math.imul(v, 0x45d9f3b); return (v >>> 0) / 4294967296; };
  let x = n(i + 1) * 100;
  const y = n(i + 92) * 100;
  if (x > 16 && x < 79 && y > 23 && y < 85) x = i % 2 ? 5 + n(i + 38) * 9 : 86 + n(i + 29) * 10;
  const round = (value: number) => Number(value.toFixed(2));
  return { x: round(x), y: round(y), size: i % 9 === 0 ? 8 : round(1 + n(i + 33) * 2), duration: round(3 + n(i + 16) * 5), delay: round(-n(i + 4) * 9) };
});

function ActionDialog({ type, dialogRef, onLearnMore }: { type: "login" | "signup"; dialogRef: React.RefObject<HTMLDialogElement | null>; onLearnMore: () => void }) {
  const signup = type === "signup";
  return (
    <dialog ref={dialogRef} className="landing-dialog" aria-labelledby={`${type}-title`} onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="dialog-content">
        <form method="dialog"><button className="dialog-close" aria-label="Fechar" type="submit">×</button></form>
        <Image src="/beile-logo.svg" alt="Beile" width={134} height={66} unoptimized className="dialog-logo" />
        <p className="eyebrow">Um novo tempo para cuidar</p>
        <h2 id={`${type}-title`}>{signup ? "Seu próximo capítulo está chegando." : "Seu espaço na Beile."}</h2>
        <p>{signup ? "Estamos preparando a Beile para receber você. A criação da sua página estará disponível em breve." : "A área de acesso estará disponível em breve. Enquanto isso, conheça uma forma mais simples de organizar seus agendamentos."}</p>
        <form method="dialog"><button className="button button-primary" onClick={onLearnMore}>Conhecer como funciona <span aria-hidden="true">↗</span></button></form>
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
  const smoothScroll = useRef<Lenis | null>(null);
  const productSection = useRef<HTMLElement>(null);
  const productShell = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = productSection.current;
    const shell = productShell.current;
    if (!revealed || !section || !shell) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const bounds = section.getBoundingClientRect();
      const preview = shell.parentElement?.getBoundingClientRect();
      if (!preview) return;
      // Animate while the image itself is visible, ending at the next section.
      const start = Math.max(0, preview.top + window.scrollY - window.innerHeight);
      const end = Math.max(start + 1, bounds.bottom + window.scrollY - window.innerHeight);
      const progress = reduced ? 1 : Math.max(0, Math.min(1, (window.scrollY - start) / (end - start)));
      const maximumTilt = window.innerWidth <= 540 ? 14 : 12;
      shell.style.setProperty("--preview-tilt", `${((1 - progress) * maximumTilt).toFixed(3)}deg`);
      section.dataset.scrollProgress = progress.toFixed(4);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    if (reduced) return;
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(section);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [revealed, reduced]);

  useEffect(() => {
    if (!revealed || reduced) return;
    const lenis = new Lenis({
      autoRaf: true,
      smoothWheel: true,
      syncTouch: false,
      lerp: .12,
      prevent: (node) => Boolean(node.closest("dialog")),
    });
    smoothScroll.current = lenis;
    return () => {
      lenis.destroy();
      smoothScroll.current = null;
    };
  }, [revealed, reduced]);

  const scrollToSection = (hash: string) => {
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
    if (smoothScroll.current) smoothScroll.current.scrollTo(target, { duration: .9 });
    else target.scrollIntoView({ behavior: "auto" });
  };
  const navigate = (event: MouseEvent<HTMLAnchorElement>, hash: string) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    scrollToSection(hash);
  };
  const learnMore = () => requestAnimationFrame(() => scrollToSection("#como-funciona"));

  useEffect(() => {
    let cancelled = false;
    const settled = (image: HTMLImageElement) => {
      // Include images below the fold and inside dialogs in the opening preload.
      image.loading = "eager";
      return image.decode().catch(() => {});
    };
    const background = new window.Image();
    background.src = matchMedia(PORTRAIT_MEDIA).matches ? "/beile-ambient-mobile.jpg" : "/beile-ambient.jpg";
    const openingBackground = new window.Image();
    openingBackground.src = matchMedia(PORTRAIT_MEDIA).matches ? "/beile-intro-mobile.jpg" : "/beile-intro.jpg";
    const pageLoaded = document.readyState === "complete" ? Promise.resolve() : new Promise<void>((resolve) => window.addEventListener("load", () => resolve(), { once: true }));
    void Promise.allSettled([pageLoaded, document.fonts.ready, settled(background), settled(openingBackground), ...Array.from(document.images, settled)]).then(() => {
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
      video.poster = portrait.matches ? "/beile-intro-mobile.jpg" : "/beile-intro.jpg";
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
    if (videoRef.current) videoRef.current.currentTime = 0;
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
            poster="/beile-intro.jpg"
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
            <div className="hero-introduction">
            <header className="site-header reveal-item" data-node-id="215:3644">
              <div className="header-capsule">
                <a href="#inicio" onClick={(event) => navigate(event, "#inicio")} className="brand-link" aria-label="Beile — início"><Image src="/beile-logo.svg" alt="Beile" width={134} height={66} unoptimized className="header-logo" /></a>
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
                <a href="#como-funciona" onClick={(event) => navigate(event, "#como-funciona")} className="button button-secondary button-large">Ver como funciona <span aria-hidden="true">↓</span></a>
              </div>
            </main>
            </div>
            <section ref={productSection} className="product-section" aria-label="Conheça a agenda Beile">
              <figure className="product-preview reveal-item" aria-label="Prévia do sistema Beile">
                <div ref={productShell} className="product-preview-shell">
                  <Image
                    src={AGENDA_PREVIEW}
                    alt="Agenda da Beile com atendimentos, clientes, serviços, status e calendário."
                    width={1440}
                    height={1160}
                    sizes="(max-width: 540px) 760px, (max-width: 1296px) 90vw, 1120px"
                    loading="eager"
                    unoptimized
                    className="product-preview-image"
                  />
                </div>
                <figcaption className="sr-only">Uma prévia da sua rotina organizada na Beile.</figcaption>
              </figure>
            </section>
          </div>
          {stage === "intro" && <button className="skip-intro" onClick={() => { videoRef.current?.pause(); finish(); }}>Pular abertura <span aria-hidden="true">→</span></button>}
        </section>

        <div className="continuation" inert={!revealed} aria-hidden={!revealed}>
          <section className="benefits-section" aria-labelledby="benefits-title">
            <div className="benefits-content">
              <p className="eyebrow">Mais leveza no seu dia</p>
              <h2 id="benefits-title">Sua agenda organizada.<br /><span>Mais tempo para cuidar de quem chega.</span></h2>
              <div className="product-details">
                {PRODUCT_DETAILS.map(({ title, x, y, size }) => (
                  <figure className="product-detail" key={title}>
                    <div className="product-detail-visual" aria-hidden="true">
                      <Image src={AGENDA_PREVIEW} alt="" width={1440} height={1160} unoptimized loading="eager" style={{ width: `${1440 / size * 100}%`, left: `${-x / size * 100}%`, top: `${-y / size * 100}%` }} />
                    </div>
                    <figcaption>{title}</figcaption>
                  </figure>
                ))}
              </div>
              <p className="benefits-description">Apresente seus serviços, mostre os horários disponíveis e receba agendamentos em uma página só sua. Com a Beile, seus clientes escolhem quando marcar e você acompanha tudo em um só lugar.</p>
            </div>
          </section>
          <section id="como-funciona" className="how-section">
            <div className="how-intro"><p className="eyebrow">Simples desde o primeiro agendamento</p><h2>Do seu link ao próximo atendimento,<br /><span>em três passos.</span></h2><p>Prepare sua página, compartilhe e acompanhe cada novo horário.</p></div>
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
      <ActionDialog type="signup" dialogRef={signup} onLearnMore={learnMore} />
      <ActionDialog type="login" dialogRef={login} onLearnMore={learnMore} />
      {stage === "loading" && <LoadingScreen key={run} onComplete={begin} minimumDuration={4000} resourceReady={pageReady && (videoReady || reduced)} />}
    </>
  );
}
