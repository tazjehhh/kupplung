export const CYCLES = {
  holometabol: { title: "Holometabole Entwicklung", stages: ["Ei", "Larve / Raupe", "Puppe", "Imago"] },
  hemimetabol: { title: "Hemimetabole Entwicklung", stages: ["Ei", "Larve / Nymphe", "Häutungen", "Imago"] },
  amphibien: { title: "Amphibien-Metamorphose", stages: ["Laich", "Kaulquappe", "Metamorphose", "Adultus"] },
  qualle: { title: "Generationswechsel Polyp/Meduse", stages: ["Planula", "Polyp", "Strobila", "Meduse"] },
  neunauge: { title: "Neunaugen-Zyklus", stages: ["Ei", "Querder (Ammocoetes)", "Metamorphose", "Adultus"] },
  wirtswechsel: { title: "Wirtswechsel (Parasit)", stages: ["Ei", "Larve im Zwischenwirt", "Infektiöse Larve", "Adult im Endwirt"] },
} as const;
export type CycleId = keyof typeof CYCLES;

/** Kreislauf-Diagramm: vier Stadien mit gerichteten Pfeilen. */
export function LifeCycle({ id }: { id: CycleId }) {
  const { title, stages } = CYCLES[id];
  const pts = [[200, 30], [330, 110], [200, 190], [70, 110]] as const;
  return (
    <figure className="card p-3">
      <svg viewBox="0 0 400 220" role="img" aria-label={`${title}: ${stages.join(" → ")}`} className="w-full text-ink">
        <defs><marker id={`ar-${id}`} markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8Z" fill="var(--accent)" /></marker></defs>
        {pts.map((p, i) => { const q = pts[(i + 1) % 4]!;
          const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = (mx - 200) * 0.25, dy = (my - 110) * 0.25;
          return <path key={i} d={`M${p[0]} ${p[1]} Q${mx + dx} ${my + dy} ${q[0]} ${q[1]}`} fill="none" stroke="var(--accent)" strokeWidth="1.5" markerEnd={`url(#ar-${id})`} />; })}
        {pts.map((p, i) => (<g key={i}><circle cx={p[0]} cy={p[1]} r="17" fill="var(--surface)" stroke="currentColor" />
          <text x={p[0]} y={p[1] + 4} textAnchor="middle" fontSize="11" className="mono" fill="currentColor">{i + 1}</text></g>))}
        {stages.map((s, i) => { const p = pts[i]!;
          return <text key={s} x={p[0]} y={p[1] + (i === 0 ? -24 : i === 2 ? 36 : 4)} dx={i === 1 ? 24 : i === 3 ? -24 : 0}
            textAnchor={i === 1 ? "start" : i === 3 ? "end" : "middle"} fontSize="11" fill="currentColor" className="latin">{s}</text>; })}
      </svg>
      <figcaption className="mono text-xs text-soft">{title}</figcaption>
    </figure>
  );
}
