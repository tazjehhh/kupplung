"use client";
import { useMemo, useState } from "react";
import { ALL_SPECIES } from "@/lib/species";
import { normalize, searchText } from "@/lib/format";

const IDX = ALL_SPECIES.map((s) => ({ s, t: searchText(s) }));
/** Suchfeld mit Trefferliste zum Hinzufügen einer Art. */
export function SpeciesPicker({ onPick, exclude = [], label = "Art hinzufügen" }: { onPick: (id: string) => void; exclude?: string[]; label?: string }) {
  const [q, setQ] = useState("");
  const hits = useMemo(() => { const w = normalize(q).split(" ").filter(Boolean); return w.length ? IDX.filter((x) => !exclude.includes(x.s.id) && w.every((k) => x.t.includes(k))).slice(0, 8).map((x) => x.s) : []; }, [q, exclude]);
  return (
    <div className="relative">
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={label} aria-label={label}
        className="min-h-11 w-full border border-line bg-surface px-3 text-base md:text-sm" />
      {hits.length > 0 && <ul className="card absolute inset-x-0 z-20 mt-1 max-h-72 overflow-auto">{hits.map((s) => (
        <li key={s.id}><button onClick={() => { onPick(s.id); setQ(""); }} className="flex min-h-11 w-full items-baseline gap-2 px-3 text-left hover:bg-bg">
          <span>{s.names.german}</span><span className="latin text-sm text-soft">{s.names.scientific}</span></button></li>))}</ul>}
    </div>
  );
}
