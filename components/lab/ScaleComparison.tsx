import { SCALE_REFS, scaleLayout, tickStepCm, type ScaleRef } from "@/lib/lab";

/** Maßstabsgetreuer Größenvergleich: Millimeter-/cm-Skala, Art-Silhouette neben Referenz. */
export function ScaleComparison({ speciesCm, reference, label, width = 640 }: {
  speciesCm: number; reference: ScaleRef; label: string; width?: number;
}) {
  const pad = 24, avail = width - 2 * pad;
  const { pxPerCm, speciesPx, refPx } = scaleLayout(speciesCm, reference, avail);
  const totalCm = avail / pxPerCm, step = tickStepCm(totalCm);
  const ticks = Array.from({ length: Math.floor(totalCm / step) + 1 }, (_, i) => i * step);
  const H = 150, base = 100;
  return (
    <svg viewBox={`0 0 ${width} ${H}`} role="img" className="w-full text-ink"
      aria-label={`${label}: ${speciesCm} cm, Referenz ${SCALE_REFS[reference].label} ${SCALE_REFS[reference].cm} cm`}>
      <rect x="0" y="0" width={width} height={H} fill="var(--surface)" />
      {/* Art: Ellipse als neutrale Silhouette (Phase 3 ersetzt sie durch artspezifische Vektoren) */}
      <ellipse cx={pad + speciesPx / 2} cy={base - 22} rx={speciesPx / 2} ry={Math.max(4, Math.min(22, speciesPx / 5))} fill="var(--primary)" opacity=".85" />
      <rect x={pad} y={base - 12 - Math.min(10, refPx / 4)} width={refPx} height={Math.min(10, refPx / 4)} fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="4 2" transform={`translate(0 ${-0})`} />
      <line x1={pad} x2={pad + avail} y1={base} y2={base} stroke="currentColor" strokeWidth=".8" />
      {ticks.map((t) => (
        <g key={t}><line x1={pad + t * pxPerCm} x2={pad + t * pxPerCm} y1={base} y2={base + 8} stroke="currentColor" strokeWidth=".8" />
          <text x={pad + t * pxPerCm} y={base + 20} fontSize="9" textAnchor="middle" fill="currentColor" className="mono">{+t.toFixed(2)}</text></g>))}
      <text x={width - pad} y={base + 36} fontSize="9" textAnchor="end" fill="var(--ink-soft)" className="mono">cm</text>
      <text x={pad} y="16" fontSize="11" fill="currentColor" className="mono">{label} · {speciesCm} cm</text>
      <text x={pad} y={base + 36} fontSize="9" fill="var(--accent)" className="mono">- - {SCALE_REFS[reference].label} · {SCALE_REFS[reference].cm} cm</text>
    </svg>
  );
}
