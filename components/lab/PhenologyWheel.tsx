import { arcPath, monthRuns } from "@/lib/lab";

const MONTHS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

/** 12-Monats-Jahresuhr; markiert aktive Monate (Blüte-/Flug-/Brut-/Laichzeit …). */
export function PhenologyWheel({ months, label = "Sichtbarkeit", size = 220 }: { months: number[]; label?: string; size?: number }) {
  const c = 110;
  return (
    <svg viewBox="0 0 220 220" width={size} height={size} role="img"
      aria-label={`${label}: Monate ${[...months].sort((a, b) => a - b).join(", ") || "keine"}`}>
      <circle cx={c} cy={c} r="92" fill="none" stroke="var(--line)" /><circle cx={c} cy={c} r="62" fill="none" stroke="var(--line)" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * 2 * Math.PI - Math.PI / 2;
        return <line key={i} x1={c + 62 * Math.cos(a)} y1={c + 62 * Math.sin(a)} x2={c + 92 * Math.cos(a)} y2={c + 92 * Math.sin(a)} stroke="var(--line)" />;
      })}
      {monthRuns(months).map(([s, l]) => <path key={s} d={arcPath(c, c, 62, 92, s, l)} fill="var(--accent)" opacity=".85" />)}
      {MONTHS.map((m, i) => { const a = ((i + .5) / 12) * 2 * Math.PI - Math.PI / 2;
        return <text key={i} x={c + 104 * Math.cos(a)} y={c + 104 * Math.sin(a) + 3} fontSize="9" textAnchor="middle" fill="var(--ink-soft)" className="mono">{m}</text>; })}
      <text x={c} y={c + 3} textAnchor="middle" fontSize="10" fill="var(--ink)" className="mono">{label}</text>
    </svg>
  );
}
