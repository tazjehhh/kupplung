"use client";
import { useEffect, useRef, useState } from "react";
import type { Spot } from "@/lib/spots";
import { Photo, useRatio } from "./Photo";

const GAP = 10, DROP = 8, pad = 16;

/** Foto mit Kennstrichen: vom Merkmal im Bild gerade hinunter zu seiner Beschriftung. `spots` leer = einfaches Foto. */
export function MarkedPhoto({ src, alt, spots, maxSvh = 42, why = false, max = 3 }: { src: string; alt: string; spots: Spot[]; maxSvh?: number; why?: boolean; max?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number; fw: number }>();
  const { ratio } = useRatio(src);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const read = () => { const f = el.querySelector("button")!.getBoundingClientRect(); setSize({ w: el.clientWidth, h: f.height, fw: f.width }); };
    const ro = new ResizeObserver(read); ro.observe(el); ro.observe(el.querySelector("button")!); return () => ro.disconnect();
  }, [src, ratio]);
  // Spalten in der Reihenfolge der Merkmale im Bild (links → rechts), damit sich Striche nicht kreuzen
  const cols = spots.slice(0, max).sort((a, b) => a.x - b.x); const n = cols.length;
  const colW = size ? (size.w - 2 * pad - (n - 1) * GAP) / n : 0;
  return (
    <div>
      <div ref={box} className="relative">
        <Photo src={src} alt={alt} maxSvh={maxSvh} />
        {size && n > 0 && <svg key={src} className="kenn pointer-events-none absolute inset-0 overflow-visible" width={size.w} height={size.h} aria-hidden>
          {cols.map((s, i) => {
            const x = (size.w - size.fw) / 2 + (size.fw * s.x) / 100, y = (size.h * s.y) / 100, l = pad + i * (colW + GAP), r = l + colW, bottom = size.h + DROP;
            const down = Math.min(r - 8, Math.max(l + 8, x)); // liegt der Punkt außerhalb seiner Spalte: erst waagerecht, dann hinunter
            const line = `M${x} ${y}H${down}V${bottom}`, bar = `M${l} ${bottom}H${r}`, delay = { animationDelay: `${i * 0.16}s` };
            return <g key={s.label} fill="none">
              {[["#14171A", 4.6], ["#FFD400", 2]].map(([c, w]) => <g key={c} stroke={c as string} strokeWidth={w as number}><path pathLength={1} d={line} style={delay} /><path pathLength={1} d={bar} style={delay} /></g>)}
              <circle cx={x} cy={y} r={4.5} fill="#FFD400" stroke="#14171A" strokeWidth={1.6} /></g>; })}
        </svg>}
      </div>
      {n > 0 && <ul className="grid text-[15px] leading-tight" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, columnGap: GAP, paddingInline: pad, paddingTop: DROP + 7 }}>
        {cols.map((s) => <li key={s.label} lang="de" className="font-semibold hyphens-auto break-words">{s.label}{why && s.why && <span className="mt-1 block text-sm font-normal text-soft">{s.why}</span>}</li>)}
      </ul>}
    </div>);
}
