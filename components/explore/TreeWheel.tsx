"use client";
import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { hierarchy, cluster, type HierarchyPointNode } from "d3-hierarchy";
import type { TaxNode, TreeItem } from "@/lib/tree";
import { level, type Progress } from "@/lib/progress";
import { TAXA_DE } from "@/lib/taxa-de";
import { exploreHref } from "@/lib/routes";

const SPECIES_LABELS = 48; // bis zu so vielen Arten werden Namen ins Rad geschrieben

type P = HierarchyPointNode<TaxNode>;
const TREE_LEAVES = (n: TaxNode): number => (n.species ? 1 : (n.children ?? []).reduce((a, c) => a + TREE_LEAVES(c), 0));
const pt = (a: number, r: number): [number, number] => [r * Math.cos(a - Math.PI / 2), r * Math.sin(a - Math.PI / 2)];
const deg = (a: number) => (a * 180) / Math.PI - 90;

/** Kladogramm-Ast: radial vom Elternknoten, dann auf dessen Kreis entlang, dann hinaus zum Kind. */
function branch(s: P, t: P) {
  const [x0, y0] = pt(s.x, s.y), [x1, y1] = pt(t.x, s.y), [x2, y2] = pt(t.x, t.y);
  const sweep = t.x > s.x ? 1 : 0, large = Math.abs(t.x - s.x) > Math.PI ? 1 : 0;
  return `M${x0},${y0}A${s.y},${s.y} 0 ${large} ${sweep} ${x1},${y1}L${x2},${y2}`;
}
/** Tortenstück zwischen zwei Winkeln (Antippfläche für einen Ast). */
function wedge(a0: number, a1: number, r0: number, r1: number) {
  const [ax, ay] = pt(a0, r0), [bx, by] = pt(a1, r0), [cx, cy] = pt(a1, r1), [dx, dy] = pt(a0, r1);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${ax},${ay}A${r0},${r0} 0 ${large} 1 ${bx},${by}L${cx},${cy}A${r1},${r1} 0 ${large} 0 ${dx},${dy}Z`;
}

/**
 * Der Baum des Lebens als Rad – ohne Ziehen und Pinch-Zoom: Antippen eines Astes
 * öffnet ihn als eigenes Rad (die Seite wechselt zu diesem Knoten). Punkte zeigen den Lernstand.
 */
export function TreeWheel({ node, items, prog }: { node: TaxNode; items: TreeItem[]; prog: ReadonlyMap<string, Progress> | null }) {
  const router = useRouter();
  // Wenige Arten: kleineres Rad, damit die Namen außen größer lesbar bleiben
  const R = (TREE_LEAVES(node) <= SPECIES_LABELS) ? 190 : 300;
  const { root, nodes, links, leaves } = useMemo(() => {
    const root = cluster<TaxNode>().size([2 * Math.PI, R]).separation((a, b) => (a.parent === b.parent ? 1 : 1.6))(hierarchy(node));
    return { root, nodes: root.descendants(), links: root.links(), leaves: root.leaves() };
  }, [node, R]);
  const step = (2 * Math.PI) / Math.max(leaves.length, 1);
  const showSpecies = leaves.length <= SPECIES_LABELS;
  const now = Date.now();
  const labelSize = leaves.length <= 16 ? 32 : leaves.length <= 30 ? 27 : 23;
  // Platz für Beschriftungen nach der längsten Beschriftung (grobe Zeichenbreite ≈ 0,56 × Schriftgröße)
  const longest = showSpecies ? Math.max(...leaves.map((l) => l.data.species?.names.german.length ?? 0)) * labelSize
    : Math.max(0, ...items.map((it) => it.kind === "node" ? ((TAXA_DE[it.node.name] ?? it.node.name).length + 5) * 28 : 0));
  const PAD = Math.max(120, longest * 0.56 + 40); const SIZE = 2 * (R + PAD);

  // Antippbare Äste = die angezeigten Kinder (wie in der Liste)
  const sectors = useMemo(() => items.flatMap((it) => {
    if (it.kind !== "node") return [];
    const h = nodes.find((n) => n.data === it.node); if (!h) return [];
    const ls = h.leaves(); const a0 = ls[0]!.x - step / 2, a1 = ls[ls.length - 1]!.x + step / 2;
    return [{ node: it.node, a0, a1, n: ls.length }];
  }), [items, nodes, step]);

  const dot = (id: string) => {
    const l = level(prog?.get(id), now);
    return l === "solid" ? { fill: "var(--accent)", stroke: "none", r: 6 }
      : l === "learning" ? { fill: "var(--primary)", stroke: "none", r: 5.5 }
      : l === "new" ? { fill: "var(--surface)", stroke: "var(--primary)", r: 5 }
      : showSpecies ? { fill: "var(--ink-soft)", stroke: "none", r: 5, o: 0.5 } : { fill: "var(--ink-soft)", stroke: "none", r: 2.5, o: 0.35 };
  };

  return (
    <figure className="card overflow-hidden p-2">
      <svg key={`${node.rank}:${node.name}`} viewBox={`${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`} className="wheel-in mx-auto block w-full max-w-[640px]"
        role="img" aria-label={`Kladogramm: ${TAXA_DE[node.name] ?? node.name}, ${leaves.length} Arten`}>
        {/* Antippflächen der Äste */}
        {sectors.map((s, i) => {
          const mid = (s.a0 + s.a1) / 2, flip = mid > Math.PI;
          const [lx, ly] = pt(mid, R + 22); const big = s.a1 - s.a0 > 0.11;
          return (
            <g key={s.node.rank + s.node.name} className="group cursor-pointer" onClick={() => router.push(exploreHref(s.node.rank, s.node.name))}>
              <path d={wedge(s.a0, s.a1, 28, R + PAD - 8)} fill={i % 2 ? "var(--ink)" : "transparent"} fillOpacity={0.025}
                className="transition-[fill-opacity] group-hover:[fill-opacity:0.07]" />
              {!showSpecies && big && (
                <text transform={`translate(${lx},${ly}) rotate(${flip ? deg(mid) + 180 : deg(mid)})`} textAnchor={flip ? "end" : "start"} dy=".35em"
                  fontSize={28} fill="var(--ink)" className="font-sans">
                  {TAXA_DE[s.node.name] ?? s.node.name}<tspan fill="var(--ink-soft)" fontSize={21}>{`  ${s.n}`}</tspan></text>)}
            </g>);
        })}
        {/* Äste */}
        <g fill="none" pointerEvents="none" stroke="var(--ink-soft)" strokeOpacity={0.35} strokeWidth={1.2}>
          {links.map((l, i) => <path key={i} d={branch(l.source, l.target)} />)}
        </g>
        {/* Arten */}
        {leaves.map((lf) => {
          const sp = lf.data.species; if (!sp) return null;
          const [x, y] = pt(lf.x, lf.y); const d = dot(sp.id); const flip = lf.x > Math.PI;
          return (
            <Link key={sp.id} href={`/art/${sp.id}/`} aria-label={sp.names.german}>
              <circle cx={x} cy={y} r={d.r} fill={d.fill} stroke={d.stroke} strokeWidth={2} opacity={d.o ?? 1} />
              {showSpecies && <text transform={`translate(${x},${y}) rotate(${flip ? deg(lf.x) + 180 : deg(lf.x)})`} x={flip ? -12 : 12} dy=".35em"
                textAnchor={flip ? "end" : "start"} fontSize={labelSize} fill="var(--ink)" className="font-sans">{sp.names.german}</text>}
            </Link>);
        })}
        {/* Mitte */}
        <circle r={26} fill="var(--surface)" stroke="var(--line)" pointerEvents="none" />
        <text textAnchor="middle" dy=".35em" fontSize={18} fill="var(--ink)" className="pointer-events-none font-mono tabular-nums">{root.leaves().length}</text>
      </svg>
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 px-2 pb-1 text-xs text-soft">
        <span className="inline-flex items-center gap-1.5"><i className="inline-block size-2.5 rounded-full bg-accent" />sicher</span>
        <span className="inline-flex items-center gap-1.5"><i className="inline-block size-2.5 rounded-full bg-primary" />im Aufbau</span>
        <span className="inline-flex items-center gap-1.5"><i className="inline-block size-2.5 rounded-full border-2 border-primary" />neu</span>
        <span className="inline-flex items-center gap-1.5"><i className="inline-block size-1.5 rounded-full bg-soft opacity-50" />unbekannt</span>
        <span className="ml-auto">{showSpecies ? "Art antippen öffnet den Steckbrief" : "Ast antippen öffnet ihn"}</span>
      </figcaption>
    </figure>
  );
}
