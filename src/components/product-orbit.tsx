"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent } from "react";

type Detail = { title: string; x: number; y: number; size: number };

export function ProductOrbit({ items, imageSrc, enabled, reduced }: { items: Detail[]; imageSrc: string; enabled: boolean; reduced: boolean }) {
  const region = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ x: number; y: number; start: number; step: number } | null>(null);
  const target = useRef(0);
  const current = useRef(0);
  const [position, setPosition] = useState(0);
  const [spacing, setSpacing] = useState(180);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const count = items.length;
  const active = ((Math.round(position) % count) + count) % count;
  const automatic = enabled && visible && !reduced && !dragging && !hovered && !focused;

  useEffect(() => {
    const element = region.current;
    if (!element) return;
    const measure = () => {
      const viewport = document.documentElement.clientWidth;
      setSpacing(viewport <= 540 ? element.clientWidth * .42 : Math.max(180, Math.min(252, viewport * .21)));
    };
    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(element);
    return () => resize.disconnect();
  }, []);

  useEffect(() => {
    const element = region.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting && entry.intersectionRatio >= .3), { threshold: .3 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let frame = 0;
    let previous = 0;
    const animate = (time: number) => {
      const elapsed = previous ? Math.min(time - previous, 64) : 16;
      previous = time;
      const difference = target.current - current.current;
      if (Math.abs(difference) > .0001) {
        current.current = reduced ? target.current : current.current + difference * (1 - Math.exp(-elapsed / (gesture.current ? 65 : 180)));
        setPosition(current.current);
      }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [reduced]);

  useEffect(() => {
    if (!automatic) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") target.current = Math.round(target.current) + 1;
    }, 4200);
    return () => clearInterval(timer);
  }, [automatic]);

  const release = (event: PointerEvent<HTMLDivElement>, cancel = false) => {
    const start = gesture.current;
    if (!start) return;
    const delta = event.clientX - start.x;
    target.current = cancel ? Math.round(start.start) : Math.abs(delta) > 40 ? Math.round(start.start) - Math.sign(delta) * Math.max(1, Math.round(Math.abs(delta) / start.step)) : Math.round(target.current);
    gesture.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  return (
    <div ref={region} className="orbit-carousel" role="region" aria-roledescription="carrossel" aria-label="Recursos da Beile" data-active-index={active} data-autoplay={automatic}
      onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={event => { if (event.pointerType === "mouse") setHovered(false); }}
      onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
      <div className="orbit-window" tabIndex={0} aria-label="Arraste para explorar os recursos ou use as setas do teclado" data-dragging={dragging}
        onPointerDown={event => {
          if (event.button !== 0 || !event.isPrimary) return;
          const width = event.currentTarget.querySelector<HTMLElement>(".orbit-card")?.offsetWidth ?? 320;
          gesture.current = { x: event.clientX, y: event.clientY, start: target.current, step: width * .7 };
          setDragging(true);
          if (event.pointerType === "mouse") event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          const start = gesture.current;
          if (!start) return;
          const dx = event.clientX - start.x;
          if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(event.clientY - start.y)) event.currentTarget.setPointerCapture(event.pointerId);
          target.current = start.start - dx / start.step;
        }}
        onPointerUp={event => release(event)} onPointerCancel={event => release(event, true)}
        onLostPointerCapture={event => { if (event.target !== event.currentTarget) return; if (gesture.current) { target.current = Math.round(target.current); gesture.current = null; setDragging(false); } }}
        onKeyDown={event => {
          if (["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) {
            event.preventDefault();
            target.current = event.key === "Home" ? 0 : event.key === "End" ? count - 1 : Math.round(target.current) + (event.key === "ArrowRight" ? 1 : -1);
          }
        }}>
        {items.map(({ title, x, y, size }, index) => {
          const distance = ((index - position + count * 1000 + count / 2) % count) - count / 2;
          const depth = Math.abs(distance);
          const visible = depth < 2.65;
          return <article className="product-detail orbit-card" key={title} aria-hidden={!visible} style={{
            transform: `translate(-50%, -50%) translate3d(${distance * spacing}px, 0, 0) scale(${Math.max(.48, 1 - depth * .2)})`, "--card-brightness": Math.max(.55, 1 - depth * .15),
            opacity: Math.max(0, Math.min(1, (2.65 - depth) * 4)), visibility: visible ? "visible" : "hidden", zIndex: Math.round((4 - depth) * 100),
          } as CSSProperties}>
            <span className="product-detail-visual" aria-hidden="true">
              <Image src={imageSrc} alt="" width={1440} height={1160} unoptimized loading="eager" draggable={false} style={{ width: `${1440 / size * 100}%`, left: `${-x / size * 100}%`, top: `${-y / size * 100}%` }} />
            </span>
            <h3 className="product-detail-title">{title}</h3>
          </article>;
        })}
      </div>
      <span className="sr-only" role="status" aria-live={automatic ? "off" : "polite"} aria-atomic="true">{items[active].title}, {active + 1} de {count}</span>
    </div>
  );
}

