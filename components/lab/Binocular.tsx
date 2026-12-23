"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Hotspot } from "@/lib/types";
import { frameStyle, useRatio } from "@/components/ui/Photo";

const ZOOMS = [2, 4, 6] as const;

/** Digitales Binokular: Lupe (Taste L), Mausrad = 2×/4×/6×, Fadenkreuz, Messskala, aufdeckbare Callout-Pins. */
export function Binocular({ src, alt, hotspots = [], lensPx = 170 }: {
  src: string; alt: string; hotspots?: Hotspot[]; lensPx?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [zi, setZi] = useState(0);
  const [pos, setPos] = useState({ x: 0.5, y: 0.5 });
  const [touch, setTouch] = useState(false);
  const [pins, setPins] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const zoom = ZOOMS[zi]!;
  const { ratio, imgProps } = useRatio(src);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.key === "l" || e.key === "L") && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement))
        setOn((v) => !v);
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, []);

  const move = useCallback((e: React.PointerEvent) => {
    setTouch(e.pointerType === "touch");
    const r = box.current!.getBoundingClientRect();
    setPos({ x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) });
  }, []);

  const w = box.current?.clientWidth ?? 600, h = box.current?.clientHeight ?? 400;
  const lx = pos.x * w - lensPx / 2, ly = pos.y * h - lensPx / 2 - (touch ? lensPx * 0.75 : 0); // Touch: Lupe über dem Finger

  return (
    <figure>
      <div ref={box} className="card relative select-none overflow-hidden"
        style={{ ...frameStyle(ratio, 60), cursor: on ? "none" : "zoom-in", touchAction: on ? "none" : "pan-y" }} onPointerMove={move} onPointerDown={move}
        onClick={() => setOn((v) => !v)}
        onWheel={(e) => { if (on) { setZi((i) => Math.min(2, Math.max(0, i + (e.deltaY < 0 ? 1 : -1)))); } }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img {...imgProps} src={src} alt={alt} className="h-full w-full object-contain" draggable={false} />
        {pins && hotspots.map((p, i) => (
          <button key={i} aria-label={p.label} onClick={(e) => { e.stopPropagation(); setOpen(open === i ? null : i); }}
            className="mono absolute grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-accent bg-surface text-[10px] text-accent"
            style={{ left: `${p.xPercent}%`, top: `${p.yPercent}%` }}>{i + 1}
            {open === i && (
              <span className="card absolute left-9 top-0 z-10 w-48 sm:w-52 p-2 text-left font-sans text-xs text-ink normal-case">
                <b>{p.label}</b><br />{p.traitExplanation}</span>)}
          </button>))}
        {on && (
          <div aria-hidden className="pointer-events-none absolute rounded-full border-2 border-accent shadow-xl"
            style={{ width: lensPx, height: lensPx, left: lx, top: ly, backgroundImage: `url("${src}")`, backgroundRepeat: "no-repeat",
              backgroundSize: `${w * zoom}px ${h * zoom}px`,
              backgroundPosition: `${-(pos.x * w * zoom - lensPx / 2)}px ${-(pos.y * h * zoom - lensPx / 2)}px` }}>
            <svg viewBox="-50 -50 100 100" className="absolute inset-0 h-full w-full text-accent" fill="none" stroke="currentColor" strokeWidth=".4">
              <line x1="-50" y1="0" x2="50" y2="0" /><line x1="0" y1="-50" x2="0" y2="50" />
              {Array.from({ length: 36 }, (_, i) => { const a = (i * 10 * Math.PI) / 180, r = i % 3 ? 47 : 45;
                return <line key={i} x1={Math.cos(a) * 49} y1={Math.sin(a) * 49} x2={Math.cos(a) * r} y2={Math.sin(a) * r} />; })}
            </svg>
            <span className="mono absolute bottom-2 left-1/2 -translate-x-1/2 bg-surface/80 px-1 text-[10px] text-accent">{zoom}×</span>
          </div>)}
      </div>
      <figcaption className="mono mt-2 flex flex-wrap items-center gap-4 text-xs text-soft">
        <button onClick={() => setOn((v) => !v)} aria-pressed={on} className="min-h-11 underline decoration-dotted">Lupe <span className="hidden md:inline">[L] </span>{on ? "an" : "aus"}</button>
        <span className="flex items-center gap-1">Zoom
          <button aria-label="Weniger Zoom" onClick={() => setZi((i) => Math.max(0, i - 1))} className="grid h-11 w-11 place-items-center rounded-lg border border-line">−</button>
          {zoom}×
          <button aria-label="Mehr Zoom" onClick={() => setZi((i) => Math.min(2, i + 1))} className="grid h-11 w-11 place-items-center rounded-lg border border-line">+</button></span>
        {hotspots.length > 0 && <button aria-pressed={pins} onClick={() => { setPins((v) => !v); setOpen(null); }} className="min-h-11 underline decoration-dotted">Merkmals-Pins {pins ? "ausblenden" : "aufdecken"}</button>}
      </figcaption>
    </figure>
  );
}
