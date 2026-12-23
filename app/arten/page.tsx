"use client";
import { Suspense, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { focusStyle } from "@/lib/media";
import { useSearchParams } from "next/navigation";
import { ALL_SPECIES, SPECIES_BY_ID } from "@/lib/species";
import { GROUPS, type GroupId, type RedList, type Species } from "@/lib/types";
import { searchText, normalize, MONTHS_DE, LEVEL_DE } from "@/lib/format";
import { TAXA_DE } from "@/lib/taxa-de";
import { buildTree, indexTree, findNode, displayChildren, breadcrumbPath, type TaxNode } from "@/lib/tree";
import { exploreHref, learnHref } from "@/lib/routes";
import { useProgress } from "@/lib/hooks/useProgress";
import { countLevels, level, LEVEL_LABEL, type Progress } from "@/lib/progress";
import { SpecimenCard } from "@/components/archive/SpecimenCard";
import { TreeWheel } from "@/components/explore/TreeWheel";

const INDEX = ALL_SPECIES.map((s) => ({ s, t: searchText(s) }));
const TREE = indexTree(buildTree(ALL_SPECIES));
const RLS: RedList[] = ["0", "1", "2", "3", "G", "R", "V", "D", "*", "nb", "♦"];
const sel = "mono min-h-11 rounded-lg border border-line bg-surface px-2 text-xs";
const PAGE = 60;
type Prog = ReadonlyMap<string, Progress> | null;

const de = (n: TaxNode) => TAXA_DE[n.name] ?? n.name;
const hasDe = (n: TaxNode) => !!TAXA_DE[n.name];
const thumb = (s: Species) => s.media.primaryImage?.thumbnailUrl ?? s.media.primaryImage?.url;

const exCache = new Map<TaxNode, Species[]>();
/** Die drei leichtesten Arten mit Foto unterhalb eines Knotens. */
function examples(n: TaxNode): Species[] {
  let r = exCache.get(n);
  if (!r) {
    r = (TREE.leaves.get(n) ?? []).map((id) => SPECIES_BY_ID.get(id)!).filter((s) => s && thumb(s))
      .sort((a, b) => a.learningMeta.difficulty - b.learningMeta.difficulty || a.id.localeCompare(b.id)).slice(0, 3);
    exCache.set(n, r);
  }
  return r;
}

function Bar({ ids, prog, className = "h-2" }: { ids: string[]; prog: Prog; className?: string }) {
  const c = useMemo(() => (prog ? countLevels(ids, prog) : null), [ids, prog]);
  const t = ids.length || 1;
  return (
    <div className={`flex w-full overflow-hidden border border-line bg-bg ${className}`} role="img"
      aria-label={c ? `${c.solid} sicher, ${c.learning} im Aufbau, ${c.new} neu` : "Lernstand wird geladen"}>
      {c && <><div className="bg-accent" style={{ width: `${(c.solid / t) * 100}%` }} />
        <div className="bg-primary" style={{ width: `${(c.learning / t) * 100}%` }} />
        <div className="bg-line" style={{ width: `${(c.new / t) * 100}%` }} /></>}
    </div>
  );
}

function Legend({ ids, prog }: { ids: string[]; prog: Prog }) {
  const c = useMemo(() => (prog ? countLevels(ids, prog) : null), [ids, prog]);
  if (!c) return null;
  const unk = c.total - c.solid - c.learning - c.new;
  return <p className="mono mt-1.5 text-[11px] leading-relaxed text-soft">{c.solid} sicher · {c.learning} im Aufbau · {c.new} neu · {unk} noch unbekannt</p>;
}

function Photos({ list }: { list: Species[] }) {
  return (
    <div className="grid w-28 shrink-0 grid-cols-3 gap-0.5 overflow-hidden rounded-lg sm:w-36">
      {[0, 1, 2].map((i) => {
        const s = list[i], u = s && thumb(s);
        // eslint-disable-next-line @next/next/no-img-element
        return u ? <img key={i} src={u} alt="" loading="lazy" style={focusStyle(s!.media.primaryImage)} className="aspect-square w-full object-cover" /> : <div key={i} className="aspect-square bg-bg" />;
      })}
    </div>
  );
}

function NodeCard({ n, prog }: { n: TaxNode; prog: Prog }) {
  const ids = TREE.leaves.get(n)!;
  return (
    <Link href={exploreHref(n.rank, n.name)} className="card flex min-h-11 items-center gap-3 p-2.5 hover:border-accent">
      <Photos list={examples(n)} />
      <div className="min-w-0 flex-1">
        <h3 className="font-display truncate text-xl leading-tight text-primary">{de(n)}</h3>
        {hasDe(n) && <p className="latin truncate text-sm text-soft">{n.name}</p>}
        <p className="mono mt-0.5 text-[10px] text-soft">{LEVEL_DE[n.rank as keyof typeof LEVEL_DE]} · {ids.length} {ids.length === 1 ? "Art" : "Arten"}</p>
        <div className="mt-1.5"><Bar ids={ids} prog={prog} className="h-1.5" /></div>
      </div>
    </Link>
  );
}

function SpeciesRow({ s, prog }: { s: Species; prog: Prog }) {
  const l = level(prog?.get(s.id)); const u = thumb(s);
  return (
    <Link href={`/art/${s.id}/`} className="card flex min-h-11 items-center gap-3 p-2.5 hover:border-accent">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {u ? <img src={u} alt="" loading="lazy" style={focusStyle(s.media.primaryImage)} className="size-16 shrink-0 object-cover" /> : <div className="size-16 shrink-0 bg-bg" />}
      <div className="min-w-0 flex-1">
        <h3 className="font-display truncate text-xl leading-tight text-primary">{s.names.german}</h3>
        <p className="latin truncate text-sm text-soft">{s.names.scientific}</p>
      </div>
      <span className={`mono shrink-0 border px-1.5 py-0.5 text-[10px] ${l === "solid" ? "border-accent text-accent" : l === "learning" ? "border-primary text-primary" : "border-line text-soft"}`}>
        {l ? LEVEL_LABEL[l] : "unbekannt"}</span>
    </Link>
  );
}

const VIEW_KEY = "nk-arten-ansicht";

function Explorer({ p, prog }: { p: string | null; prog: Prog }) {
  const [view, setView] = useState<"liste" | "rad">("liste");
  useEffect(() => { if (localStorage.getItem(VIEW_KEY) === "rad") setView("rad"); }, []);
  const pick = (v: "liste" | "rad") => { setView(v); localStorage.setItem(VIEW_KEY, v); };
  const [rank, name] = useMemo(() => { const i = p?.indexOf(":") ?? -1; return p && i > 0 ? [p.slice(0, i), p.slice(i + 1)] : [undefined, undefined]; }, [p]);
  const node = findNode(TREE, rank, name) ?? TREE.root;
  const isRoot = node === TREE.root;
  const items = useMemo(() => displayChildren(node), [node]);
  const crumbs = useMemo(() => breadcrumbPath(TREE, node), [node]);
  const ids = TREE.leaves.get(node)!;
  const focus = `taxon:${node.rank}:${node.name}`;
  const nodes = items.filter((i) => i.kind === "node"), spec = items.filter((i) => i.kind === "species");
  return (
    <div>
      <div role="tablist" aria-label="Ansicht" className="mb-2 grid grid-cols-2 rounded-lg border border-line p-1 text-sm">
        {(["liste", "rad"] as const).map((v) => <button key={v} role="tab" aria-selected={view === v} onClick={() => pick(v)}
          className={`min-h-11 rounded-md px-3 transition-colors ${view === v ? "bg-surface text-ink shadow-sm" : "text-soft"}`}>{v === "liste" ? "Liste" : "Baum des Lebens"}</button>)}
      </div>
      <nav aria-label="Pfad" className="-mx-4 overflow-x-auto px-4">
        <ol className="mono flex min-h-11 w-max items-center gap-1 whitespace-nowrap text-xs">
          <li><Link href={exploreHref()} className={`flex min-h-11 items-center px-1 ${isRoot ? "text-primary" : "text-accent underline"}`}>Alle Arten</Link></li>
          {crumbs.map((c, i) => (
            <li key={c.rank + c.name} className="flex items-center gap-1"><span aria-hidden className="text-soft">›</span>
              {i === crumbs.length - 1 ? <span aria-current="page" className="px-1 text-primary">{de(c)}</span>
                : <Link href={exploreHref(c.rank, c.name)} className="flex min-h-11 items-center px-1 text-accent underline">{de(c)}</Link>}</li>))}
        </ol>
      </nav>
      <header className="mt-2">
        <p className="mono text-xs text-soft">{isRoot ? "Start" : LEVEL_DE[node.rank as keyof typeof LEVEL_DE]}</p>
        <h2 className="font-display text-3xl text-primary">{isRoot ? "Alle Arten" : de(node)}</h2>
        {!isRoot && hasDe(node) && <p className="latin text-soft">{node.name}</p>}
        <p className="mono mt-1 text-xs text-soft">{ids.length} Arten</p>
        <div className="mt-3"><Bar ids={ids} prog={prog} className="h-3" /><Legend ids={ids} prog={prog} /></div>
        {!isRoot && (
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Link href={learnHref(focus)} className="btn flex-1 border-primary bg-primary text-bg">Hier lernen</Link>
            <Link href={learnHref(focus, { practice: true })} className="btn flex-1">Frei üben</Link>
          </div>)}
      </header>
      <div className="mt-6 flex items-center justify-between gap-2">
        <h3 className="text-sm text-soft">{nodes.length ? `${LEVEL_DE[(nodes[0] as { node: TaxNode }).node.rank as keyof typeof LEVEL_DE]}: wähle weiter` : "Arten"}</h3>
      </div>
      {view === "rad" ? <div className="mt-2"><TreeWheel node={node} items={items} prog={prog} /></div> : <div className="mt-2 grid gap-2 md:grid-cols-2">
        {nodes.map((i) => i.kind === "node" && <NodeCard key={i.node.rank + i.node.name} n={i.node} prog={prog} />)}
        {spec.map((i) => i.kind === "species" && <SpeciesRow key={i.species.id} s={i.species} prog={prog} />)}
      </div>}
    </div>
  );
}

function Arten() {
  const sp = useSearchParams();
  const prog = useProgress();
  const [q, setQ] = useState(""); const dq = useDeferredValue(q);
  const [group, setGroup] = useState<GroupId | "">("");
  const [rl, setRl] = useState<RedList | "">("");
  const [legal, setLegal] = useState("");
  const [month, setMonth] = useState(0);
  const [diff, setDiff] = useState(0);
  const [flags, setFlags] = useState({ dimorph: false, audio: false, stages: false });
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(PAGE);
  useEffect(() => { const g = sp.get("g"); if (g && g in GROUPS) { setGroup(g as GroupId); setOpen(true); } }, [sp]);
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => { if (new URLSearchParams(location.search).has("fokus")) box.current?.focus(); }, []);

  const active = [group, rl, legal, month, diff, ...Object.values(flags)].filter(Boolean).length;
  const searching = normalize(dq).trim() !== "" || active > 0;
  useEffect(() => setShown(PAGE), [dq, group, rl, legal, month, diff, flags]);

  const hits = useMemo(() => {
    if (!searching) return [];
    const words = normalize(dq).split(" ").filter(Boolean);
    return INDEX.filter(({ s, t }) => words.every((w) => t.includes(w))
      && (!group || s.group === group) && (!rl || s.conservation.redListGermany === rl)
      && (!legal || (legal === "streng" ? s.conservation.bnatschgStatus === "streng_geschuetzt"
        : legal === "ffh2" ? s.conservation.ffhDirective.includes("II") : legal === "ffh4" ? s.conservation.ffhDirective.includes("IV")
        : legal === "vsrl" ? s.conservation.euBirdsDirective : true))
      && (!month || s.ecology.phenologyMonths.includes(month)) && (!diff || s.learningMeta.difficulty === diff)
      && (!flags.dimorph || s.identification.sexualDimorphism.hasDimorphism) && (!flags.audio || !!s.audio?.songUrl)
      && (!flags.stages || s.identification.developmentalStages.hasDistinctStages)).map((x) => x.s);
  }, [searching, dq, group, rl, legal, month, diff, flags]);

  return (
    <div className="min-w-0">
      <h1 className="font-display text-3xl text-primary md:text-4xl">Arten</h1>
      <div className="sticky top-14 z-10 -mx-4 mt-3 bg-bg/95 px-4 py-2 backdrop-blur md:top-16 md:mx-0 md:px-0">
        <div className="flex gap-2">
          <input ref={box} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, Familie, Merkmal …"
            aria-label="Suche" className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 text-base md:text-sm" />
          <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="mono min-h-11 rounded-lg border border-line px-3 text-xs">Filter{active ? ` (${active})` : ""}</button>
        </div>
        <div className={`${open ? "flex" : "hidden"} mt-2 flex-wrap gap-2`}>
          <select className={sel} value={group} onChange={(e) => setGroup(e.target.value as GroupId)} aria-label="Gruppe">
            <option value="">Alle Gruppen</option>{(Object.keys(GROUPS) as GroupId[]).map((g) => <option key={g} value={g}>{GROUPS[g].label}</option>)}</select>
          <select className={sel} value={rl} onChange={(e) => setRl(e.target.value as RedList)} aria-label="Rote Liste">
            <option value="">Rote Liste: alle</option>{RLS.map((r) => <option key={r} value={r}>RL {r}</option>)}</select>
          <select className={sel} value={legal} onChange={(e) => setLegal(e.target.value)} aria-label="Schutzstatus">
            <option value="">Schutz: alle</option><option value="streng">streng geschützt</option><option value="ffh2">FFH Anhang II</option>
            <option value="ffh4">FFH Anhang IV</option><option value="vsrl">VS-RL Anhang I</option></select>
          <select className={sel} value={month} onChange={(e) => setMonth(+e.target.value)} aria-label="Monat">
            <option value={0}>Monat: alle</option>{MONTHS_DE.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select>
          <select className={sel} value={diff} onChange={(e) => setDiff(+e.target.value)} aria-label="Schwierigkeit">
            <option value={0}>Stufe: alle</option>{[1, 2, 3, 4, 5].map((d) => <option key={d} value={d}>Stufe {d}</option>)}</select>
          {([["dimorph", "♂/♀ verschieden"], ["stages", "Jugendstadien"], ["audio", "mit Audio"]] as const).map(([k, l]) => (
            <label key={k} className="mono flex min-h-11 items-center gap-1.5 border border-line px-2 text-xs">
              <input type="checkbox" checked={flags[k]} onChange={(e) => setFlags((f) => ({ ...f, [k]: e.target.checked }))} />{l}</label>))}
          {active > 0 && <button className="mono min-h-11 px-2 text-xs text-accent underline" onClick={() => { setGroup(""); setRl(""); setLegal(""); setMonth(0); setDiff(0); setFlags({ dimorph: false, audio: false, stages: false }); }}>Filter zurücksetzen</button>}
        </div>
      </div>
      {searching ? (
        <section className="mt-2">
          <p className="mono text-xs text-soft" aria-live="polite">{hits.length} von {ALL_SPECIES.length} Arten</p>
          {hits.length === 0 && <p className="mt-4 text-sm text-soft">Nichts gefunden. Versuche einen anderen Namen oder weniger Filter.</p>}
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {hits.slice(0, shown).map((s) => <SpecimenCard key={s.id} s={s} />)}
          </div>
          {hits.length > shown && <button onClick={() => setShown((n) => n + PAGE)} className="mono mt-4 min-h-11 w-full border border-line text-sm text-primary">Mehr zeigen ({hits.length - shown} weitere)</button>}
        </section>
      ) : <Explorer p={sp.get("p")} prog={prog} />}
    </div>
  );
}

export default function ArtenPage() {
  return <Suspense fallback={<p className="mono text-xs text-soft">Lädt …</p>}><Arten /></Suspense>;
}
