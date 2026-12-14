"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const COLORS = ["87,106,148", "84,50,84", "158,136,192", "164,181,218"];
const TAU = Math.PI * 2;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ease = (value: number) => 1 - (1 - clamp(value)) ** 3;
// Stable particles keep scrubbing and replay visually consistent.
const particles = Array.from({ length: 850 }, (_, i) => {
  const noise = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  return { a: noise(i + 1) * TAU, r: noise(i + 9), size: .5 + noise(i + 20) * 1.7, offset: noise(i + 50), color: COLORS[i % COLORS.length] };
});

function star(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, alpha: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 3);
  glow.addColorStop(0, "rgba(180,163,214,.6)");
  glow.addColorStop(1, "rgba(180,163,214,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-size * 3, -size * 3, size * 6, size * 6);
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * .13, -size * .13, size, 0);
  ctx.quadraticCurveTo(size * .13, size * .13, 0, size);
  ctx.quadraticCurveTo(-size * .13, size * .13, -size, 0);
  ctx.quadraticCurveTo(-size * .13, -size * .13, 0, -size);
  const fill = ctx.createLinearGradient(-size, -size, size, size);
  fill.addColorStop(0, "#576a94");
  fill.addColorStop(.5, "#a99bc2");
  fill.addColorStop(1, "#543254");
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function paint(canvas: HTMLCanvasElement, time: number, reduced: boolean) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h * .47;
  const radius = Math.min(w * .33, h * .4, 360);
  const t = reduced ? 8 : time;

  // 0–2s: curved descent and a fine, dissolving comet tail.
  if (t < 2.3) {
    const fall = ease(t / 2);
    const y = -80 + (cy + 80) * fall;
    const x = cx + Math.sin(fall * Math.PI) * radius * .32;
    for (let i = 35; i >= 1; i--) {
      const f = ease(Math.max(0, t - i * .018) / 2);
      const px = cx + Math.sin(f * Math.PI) * radius * .32;
      const py = -80 + (cy + 80) * f;
      ctx.fillStyle = `rgba(158,136,192,${(1 - i / 36) * .2})`;
      ctx.beginPath(); ctx.arc(px, py, 1 + (1 - i / 36) * 3, 0, TAU); ctx.fill();
    }
    star(ctx, x, y, 19, 1 - clamp((t - 2) / .3));
  }

  // 2–4s: three fluid spiral arms gather around the central star.
  if (t >= 1.8 && t < 5.1) {
    const formation = ease((t - 1.8) / 1.3);
    const contraction = 1 - clamp((t - 3.5) / .5) * .28;
    const fade = 1 - ease((t - 4) / 1.1);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, .64); ctx.rotate(-.22);
    for (let arm = 0; arm < 3; arm++) {
      for (let strand = 0; strand < 5; strand++) {
        ctx.beginPath();
        for (let i = 0; i <= 150; i++) {
          const f = i / 150;
          const a = f * TAU * 1.2 + arm * TAU / 3 + t * .85 + strand * .025;
          const r = (10 + f * radius) * formation * contraction;
          const x = Math.cos(a) * r, y = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${COLORS[arm]},${.1 * fade * formation})`;
        ctx.lineWidth = (1 + strand * 1.9) * (1 - strand / 7);
        ctx.stroke();
      }
    }
    for (const p of particles) {
      const a = p.r * TAU * 1.2 + Math.floor(p.offset * 3) * TAU / 3 + t * .85;
      const r = (12 + p.r * radius) * formation * contraction;
      ctx.fillStyle = `rgba(${p.color},${(.12 + p.offset * .45) * fade})`;
      ctx.beginPath();ctx.arc(Math.cos(a) * r + Math.sin(p.a) * 9, Math.sin(a) * r + Math.cos(p.a) * 9, p.size, 0, TAU);ctx.fill();
    }
    ctx.restore();
    star(ctx, cx, cy, 17 + clamp((t - 3.5) / .5) * 13, fade);
  }

  // 4–5s: controlled radial expansion, without a full-screen flash.
  if (t >= 4 && t < 6.5) {
    const burst = ease((t - 4) / 1.7);
    const alpha = 1 - ease((t - 4.5) / 2);
    for (const p of particles) {
      const r = (20 + p.r * Math.max(w, h) * .72) * burst;
      ctx.fillStyle = `rgba(${p.color},${alpha * (.2 + p.offset * .45)})`;
      ctx.beginPath();ctx.arc(cx + Math.cos(p.a) * r, cy + Math.sin(p.a) * r * .75, p.size * (1 - burst * .35), 0, TAU);ctx.fill();
    }
    ctx.strokeStyle = `rgba(87,106,148,${alpha * .2})`;
    ctx.lineWidth = .7;
    ctx.beginPath();ctx.ellipse(cx, cy, radius * burst * 2, radius * burst, 0, 0, TAU);ctx.stroke();
  }

  // 5–8s and onward: sparse edge dust leaves the copy area clear.
  if (t > 5 || reduced) {
    const alpha = reduced ? 1 : ease((t - 5) / 2);
    for (const [i, p] of particles.entries()) {
      if (i % 3 !== 0) continue;
      const x = p.r * w;
      const y = p.offset * h;
      if (Math.abs(x - cx) < w * .29 && Math.abs(y - cy) < h * .29) continue;
      const drift = reduced ? 0 : Math.sin(t * .18 + p.a) * 7;
      const twinkle = reduced ? .65 : .5 + Math.sin(t * .7 + p.a) * .2;
      ctx.fillStyle = `rgba(${p.color},${alpha * twinkle * .45})`;
      ctx.beginPath();ctx.arc(x + drift, y + drift * .4, p.size * .7, 0, TAU);ctx.fill();
      if (i % 51 === 0) star(ctx, x + drift, y, 4 + p.size * 2, alpha * .55);
    }
  }
}

export default function HeroMotionTest() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const elapsed = useRef(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [showCopy, setShowCopy] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(media.matches);
    change();media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);

  useEffect(() => {
    let frame = 0, last = performance.now(), reported = 0;
    const draw = (now: number) => {
      const delta = Math.min((now - last) / 1000, .05); last = now;
      if (playing && !reduced) elapsed.current += delta * speed;
      if (canvas.current) paint(canvas.current, elapsed.current, reduced);
      if (now - reported > 70) {setTime(Math.min(elapsed.current, 8));reported = now;}
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, reduced]);

  const phase = time < 2 ? "01 / Queda" : time < 4 ? "02 / Espiral" : time < 5 ? "03 / Expansão" : "04 / Poeira estelar";
  const button = "min-h-10 rounded-full border border-[#576a94]/20 px-4 text-xs hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#576a94]";

  return (
    <main className="relative isolate min-h-svh overflow-hidden bg-[#f7f8fc] text-[#1d202b]">
      <div className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_50%_45%,#fff_0%,#f7f8fc_55%,#edf0f7_100%)]" />
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full" />
      <header className="flex items-center justify-between px-6 py-6 sm:px-12 sm:py-8">
        <Image src="/beile-logo.svg" alt="Beile" width={134} height={66} unoptimized className="h-auto w-24" />
        <span className="text-[9px] tracking-[.22em] text-[#576a94] uppercase">Estudo de movimento · 01</span>
      </header>
      <section className="pointer-events-none absolute inset-x-6 top-[36%] mx-auto max-w-2xl text-center transition-opacity duration-700" style={{ opacity: showCopy && (time >= 5.4 || reduced) ? 1 : 0 }} aria-hidden={!showCopy || (!reduced && time < 5.4)}>
        <p className="mb-5 text-[10px] tracking-[.25em] text-[#576a94] uppercase">Beleza em seu próprio ritmo</p>
        <h1 className="text-3xl leading-tight tracking-tight sm:text-5xl">Seu cliente escolhe o horário.<br />Você organiza o dia.</h1>
        <p className="mx-auto mt-6 max-w-md text-sm leading-7 text-[#5a5d5e]">Uma página com seus serviços, preços e horários disponíveis. Seu próximo atendimento começa com um link.</p>
      </section>
      <aside aria-label="Controles do teste de animação" className="absolute inset-x-4 bottom-5 mx-auto max-w-3xl rounded-2xl border border-[#576a94]/15 bg-white/80 p-5 backdrop-blur-md sm:bottom-8 sm:p-6">
        <div className="mb-4 flex items-center justify-between text-[10px] tracking-[.12em] text-[#576a94] uppercase"><span>{reduced ? "Movimento reduzido ativo" : phase}</span><span className="font-mono tabular-nums">{time.toFixed(1)} / 8.0s</span></div>
        <input aria-label="Posição da animação" type="range" min="0" max="8" step="0.01" value={time} onChange={(event) => {elapsed.current = Number(event.target.value);setTime(elapsed.current);setPlaying(false);}} className="mb-5 block w-full accent-[#576a94]" />
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={button} onClick={() => {elapsed.current = 0;setTime(0);setPlaying(true);}}>Recomeçar</button>
          <button type="button" className={button} onClick={() => setPlaying(!playing)}>{playing ? "Pausar" : "Continuar"}</button>
          <label className="ml-1 flex items-center gap-2 text-xs">Velocidade<select aria-label="Velocidade" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} className="min-h-10 rounded-lg px-2"><option value="0.5">0,5×</option><option value="1">1×</option><option value="1.5">1,5×</option></select></label>
          <label className="ml-auto flex min-h-10 items-center gap-2 text-xs"><input type="checkbox" checked={showCopy} onChange={(event) => setShowCopy(event.target.checked)} className="accent-[#576a94]" />Prévia com texto</label>
        </div>
      </aside>
    </main>
  );
}
