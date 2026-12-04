"use client";
import { useState } from "react";

/** A/B-Vergleich ♂ / ♀ per Schieberegler (Bilder oder beliebige Nodes). */
export function SplitSlider({ left, right, leftLabel = "♂", rightLabel = "♀" }: {
  left: React.ReactNode; right: React.ReactNode; leftLabel?: string; rightLabel?: string;
}) {
  const [v, setV] = useState(50);
  return (
    <div>
      <div className="card relative aspect-[3/2] overflow-hidden">
        <div className="absolute inset-0">{right}</div>
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - v}% 0 0)` }}>{left}</div>
        <div aria-hidden className="absolute inset-y-0 w-px bg-accent" style={{ left: `${v}%` }} />
        <span className="stamp absolute left-2 top-2 bg-surface">{leftLabel}</span>
        <span className="stamp absolute right-2 top-2 bg-surface">{rightLabel}</span>
      </div>
      <input type="range" min={0} max={100} value={v} onChange={(e) => setV(+e.target.value)}
        aria-label={`Vergleich ${leftLabel} / ${rightLabel}`} className="mt-2 h-11 w-full accent-[var(--accent)]" />
    </div>
  );
}
