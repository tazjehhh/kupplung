"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { hierarchy, cluster } from "d3-hierarchy";
import { ALL_SPECIES } from "@/lib/species";
import { buildTree, type TaxNode } from "@/lib/tree";
import { getDB } from "@/lib/db";

const R = 520;
const RANK_DE: Record<string, string> = { domain: "Domäne", kingdom: "Reich", phylum: "Stamm", class: "Klasse", order: "Ordnung", family: "Familie", genus: "Gattung", species: "Art" };

export default function Baum() {
  const router = useRouter();
  const [mastery, setMastery] = useState<Map<string, number>>(new Map());
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [hover, setHover] = useState<{ name: string; rank: string; n: number; known: number } | null>(null);
  const ptrs = useRef(new Map<number, { x: number; y: number }>()); const pinch = useRef<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => { void getDB().mastery.toArray().then((m) => setMastery(new Map(m.map((x) => [x.speciesId, x.level])))); }, []);

  const { nodes, links } = useMemo(() => {
    const root = hierarchy<TaxNode>(buildTree(ALL_SPECIES)).sum((d) => (d.species ? 1 : 0));
    cluster<TaxNode>().size([2 * Math.PI, R]).separation((a, b) => (a.parent === b.parent ? 1 : 2))(root);
    return { nodes: root.descendants(), links: root.links() };
  }, []);
  const known = (n: (typeof nodes)[number]) => n.leaves().filter((l) => (mastery.get(l.data.species!.id) ?? 0) >= 3).length;
  const pt = (a: number, r: number) => [r * Math.cos(a - Math.PI / 2), r * Math.sin(a - Math.PI / 2)] as const;

  const toSvg = (dx: number) => { const w = svg.current?.clientWidth ?? 1; return (dx / w) * (2 * R + 160) / view.k; };
  const onDown = (e: React.PointerEvent) => { (e.currentTarget as Element).setPointerCapture(e.pointerId); ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
  const onMove = (e: React.PointerEvent) => {
    const prev = ptrs.current.get(e.pointerId); if (!prev) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size === 2) { const [a, b] = [...ptrs.current.values()]; const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      if (pinch.current) setView((v) => ({ ...v, k: Math.min(12, Math.max(0.6, v.k * (d / pinch.current!))) })); pinch.current = d; return; }
    setView((v) => ({ ...v, x: v.x + toSvg(e.clientX - prev.x), y: v.y + toSvg(e.clientY - prev.y) }));
  };
  const onUp = (e: React.PointerEvent) => { ptrs.current.delete(e.pointerId); if (ptrs.current.size < 2) pinch.current = null; };
  const zoom = (f: number) => setView((v) => ({ ...v, k: Math.min(12, Math.max(0.6, v.k * f)) }));

  const total = ALL_SPECIES.length, mastered = [...mastery.values()].filter((l) => l >= 3).length;
  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div><h1 className="font-display text-3xl text-primary md:text-4xl">Baum des Lebens</h1>
          <p className="text-sm text-soft">{total} Arten · {mastered} gemeistert · Ziehen = verschieben, Mausrad/Zwei Finger = zoomen, Art antippen = Dossier</p></div>
        <div className="mono flex gap-1 text-sm">
          <button onClick={() => zoom(1.4)} aria-label="Hineinzoomen" className="h-11 w-11 border border-line">+</button>
          <button onClick={() => zoom(1 / 1.4)} aria-label="Herauszoomen" className="h-11 w-11 border border-line">−</button>
          <button onClick={() => setView({ x: 0, y: 0, k: 1 })} className="h-11 border border-line px-3 text-xs">Reset</button></div>
      </header>
      <div className="card relative overflow-hidden" style={{ background: "var(--surface)" }}>
        <svg ref={svg} viewBox={`${-R - 80} ${-R - 80} ${2 * R + 160} ${2 * R + 160}`} className="h-[70vh] w-full cursor-grab touch-none select-none"
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
          onWheel={(e) => zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15)} role="img" aria-label="Radiales Kladogramm aller Arten">
          <defs><filter id="glow"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            {links.map((l, i) => { const [x0, y0] = pt(l.source.x!, l.source.y!), [x1, y1] = pt(l.target.x!, l.target.y!), [xm, ym] = pt(l.target.x!, l.source.y!);
              const lit = known(l.target) > 0;
              return <path key={i} d={`M${x0} ${y0} L${xm} ${ym} L${x1} ${y1}`} fill="none" stroke={lit ? "var(--accent)" : "var(--line)"} strokeWidth={(lit ? 1.2 : 0.7) / Math.sqrt(view.k)} opacity={lit ? 0.9 : 1} />; })}
            {nodes.map((n, i) => { const [x, y] = pt(n.x!, n.y!); const sp = n.data.species; const lvl = sp ? mastery.get(sp.id) ?? 0 : 0;
              const info = { name: sp ? `${sp.names.german} (${sp.names.scientific})` : n.data.name, rank: n.data.rank, n: n.leaves().length, known: known(n) };
              const deg = (n.x! * 180) / Math.PI - 90, flip = n.x! > Math.PI;
              return (<g key={i} transform={`translate(${x} ${y})`} className={sp ? "cursor-pointer" : ""}
                onPointerEnter={() => setHover(info)} onClick={() => (sp ? router.push(`/art/${sp.id}`) : setHover(info))}>
                <circle r={(sp ? 2.4 : 3.2) / Math.sqrt(view.k)} fill={sp ? (lvl >= 3 ? "var(--accent)" : lvl > 0 ? "var(--primary)" : "var(--line)") : "var(--ink-soft)"} filter={lvl >= 3 ? "url(#glow)" : undefined} />
                {sp && <circle r={8 / view.k} fill="transparent" />}
                {((sp && view.k > 2.5) || (!sp && n.depth <= 3 + Math.floor(view.k))) && (
                  <text transform={`rotate(${flip ? deg + 180 : deg})`} x={flip ? -6 / view.k : 6 / view.k} dy=".32em" textAnchor={flip ? "end" : "start"}
                    fontSize={(sp ? 7 : 9 + (6 - n.depth)) / view.k} fill="var(--ink)" className={sp ? "latin" : "mono"}>{sp ? sp.names.german : n.data.name}</text>)}
              </g>); })}
          </g>
        </svg>
        {hover && <div className="card mono absolute bottom-2 left-2 max-w-[90%] p-2 text-xs">
          <span className="text-soft">{RANK_DE[hover.rank]}</span> <b className="text-ink">{hover.name}</b> · {hover.n} Art{hover.n === 1 ? "" : "en"} · <span className="text-accent">{hover.known} gemeistert</span></div>}
      </div>
      <p className="mono text-[10px] text-soft">● leuchtend = gemeistert (Lernstufe ≥ 3) · ● dunkel = in Arbeit · ● gedämpft = unbekannt</p>
    </div>
  );
}
