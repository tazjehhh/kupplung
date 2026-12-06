"use client";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ALL_SPECIES } from "@/lib/species";
import { GROUPS, type GroupId, type RedList } from "@/lib/types";
import { searchText, normalize, MONTHS_DE } from "@/lib/format";
import { SpecimenCard } from "@/components/archive/SpecimenCard";

const INDEX = ALL_SPECIES.map((s) => ({ s, t: searchText(s) }));
const RLS: RedList[] = ["0", "1", "2", "3", "G", "R", "V", "D", "*", "nb", "♦"];
const sel = "mono min-h-11 border border-line bg-surface px-2 text-xs";

export default function Archiv() {
  const [q, setQ] = useState(""); const dq = useDeferredValue(q);
  const [group, setGroup] = useState<GroupId | "">("");
  const [rl, setRl] = useState<RedList | "">("");
  const [legal, setLegal] = useState("");
  const [month, setMonth] = useState(0);
  const [diff, setDiff] = useState(0);
  const [flags, setFlags] = useState({ dimorph: false, audio: false, stages: false });
  const [open, setOpen] = useState(false);
  useEffect(() => { const g = new URLSearchParams(location.search).get("g"); if (g) setGroup(g as GroupId); }, []);
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => { if (new URLSearchParams(location.search).has("fokus")) box.current?.focus(); }, []);

  const hits = useMemo(() => {
    const words = normalize(dq).split(" ").filter(Boolean);
    return INDEX.filter(({ s, t }) => words.every((w) => t.includes(w))
      && (!group || s.group === group) && (!rl || s.conservation.redListGermany === rl)
      && (!legal || (legal === "streng" ? s.conservation.bnatschgStatus === "streng_geschuetzt"
        : legal === "ffh2" ? s.conservation.ffhDirective.includes("II") : legal === "ffh4" ? s.conservation.ffhDirective.includes("IV")
        : legal === "vsrl" ? s.conservation.euBirdsDirective : true))
      && (!month || s.ecology.phenologyMonths.includes(month)) && (!diff || s.learningMeta.difficulty === diff)
      && (!flags.dimorph || s.identification.sexualDimorphism.hasDimorphism) && (!flags.audio || !!s.audio?.songUrl)
      && (!flags.stages || s.identification.developmentalStages.hasDistinctStages)).map((x) => x.s);
  }, [dq, group, rl, legal, month, diff, flags]);

  const active = [group, rl, legal, month, diff, ...Object.values(flags)].filter(Boolean).length;
  return (
    <div>
      <h1 className="font-display text-3xl text-primary md:text-4xl">Archiv</h1>
      <div className="sticky top-14 z-10 -mx-4 mt-4 bg-bg/95 px-4 py-2 backdrop-blur md:top-16 md:mx-0 md:px-0">
        <div className="flex gap-2">
          <input ref={box} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Deutsch, Latein, Familie, Merkmal …"
            aria-label="Volltextsuche" className="min-h-11 flex-1 border border-line bg-surface px-3 text-base md:text-sm" />
          <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="mono min-h-11 border border-line px-3 text-xs md:hidden">Filter{active ? ` (${active})` : ""}</button>
        </div>
        <div className={`${open ? "flex" : "hidden"} mt-2 flex-wrap gap-2 md:flex`}>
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
        </div>
      </div>
      <p className="mono mt-3 text-xs text-soft" aria-live="polite">{hits.length} von {ALL_SPECIES.length} Präparaten</p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {hits.slice(0, 200).map((s) => <SpecimenCard key={s.id} s={s} />)}
      </div>
      {hits.length > 200 && <p className="mono mt-4 text-xs text-soft">Erste 200 Treffer – Suche verfeinern.</p>}
    </div>
  );
}
