"use client";
import { X } from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { ALL_SPECIES } from "@/lib/species";
import { useLightbox } from "@/lib/hooks/useLocalList";
import { sizeCm, taxonomicSplit, BNAT, MONTHS_DE } from "@/lib/format";
import { SpeciesPicker } from "@/components/archive/SpeciesPicker";
import { RedListBadge } from "@/components/archive/Badges";
import { SpectrogramPlayer } from "@/components/lab/SpectrogramPlayer";
import { Photo } from "@/components/ui/Photo";
import type { Species } from "@/lib/types";

export default function Vergleichen() {
  return <Suspense fallback={null}><Compare /></Suspense>;
}

function Compare() {
  const lb = useLightbox();
  const params = useSearchParams(); const idsParam = params.get("ids"); const setList = lb.set;
  useEffect(() => { if (!idsParam) return; const ids = idsParam.split(",").filter((id) => ALL_SPECIES.some((s) => s.id === id)).slice(0, 4); if (ids.length) setList(ids); }, [idsParam, setList]);
  const list = lb.list.map((id) => ALL_SPECIES.find((s) => s.id === id)).filter((s): s is Species => !!s);
  const split = list.length > 1 ? taxonomicSplit(list) : undefined;
  const maxCm = Math.max(...list.map((s) => sizeCm(s) ?? 0), 1);
  const rows: Array<[string, (s: Species) => string]> = [
    ["Familie", (s) => s.taxonomy.family], ["Ordnung", (s) => s.taxonomy.order], ["Größe", (s) => (sizeCm(s) ? `${sizeCm(s)!.toFixed(1)} cm` : "–")],
    ["Rote Liste", (s) => s.conservation.redListGermany], ["BNatSchG", (s) => BNAT[s.conservation.bnatschgStatus]],
    ["FFH", (s) => s.conservation.ffhDirective.join("/") || "–"], ["Lebensraum", (s) => s.ecology.habitats.slice(0, 3).join(", ")],
    ["Monate", (s) => s.ecology.phenologyMonths.map((m) => MONTHS_DE[m - 1]).join(" ")],
  ];
  return (
    <div className="space-y-6">
      <header><h1 className="font-display text-3xl text-primary md:text-4xl">Vergleichen</h1>
        <p className="text-sm text-soft">Lege bis zu 4 Arten nebeneinander, um Unterschiede zu sehen. Oder auf der Seite einer Art „+ Vergleichen“ antippen.</p></header>
      {list.length < 4 && <div className="max-w-md"><SpeciesPicker exclude={lb.list} onPick={(id) => lb.toggle(id)} label="Art hinzufügen …" /></div>}
      {split && <p className="card p-3 text-sm"><span className="mono text-[10px] text-accent">Systematik-Abzweigung · </span>
        Gemeinsam bis {split.shared ? <><b>{split.shared}</b> <span className="latin">{split.sharedName}</span></> : "zur Domäne"}, getrennt ab <b>{split.splitsAt ?? "–"}</b>.</p>}
      {list.length === 0 ? <p className="mono text-sm text-soft">Noch keine Art ausgewählt.</p> : (
        <div className="-mx-4 overflow-x-auto px-4"><div className="grid min-w-max gap-3" style={{ gridTemplateColumns: `repeat(${list.length}, minmax(15rem, 1fr))` }}>
          {list.map((s) => { const img = s.media.primaryImage; return (
            <div key={s.id} className="card overflow-hidden">
              <div className="relative flex min-h-44 items-center bg-bg [contain:inline-size]">{img && <Photo src={img.url} alt={img.caption} maxSvh={34} />}
                <button onClick={() => lb.toggle(s.id)} aria-label={`${s.names.german} entfernen`} className="mono absolute right-1 top-1 grid h-11 w-11 place-items-center rounded-lg bg-surface/90"><X size={18} strokeWidth={1.5} aria-hidden /></button></div>
              <div className="space-y-3 p-3">
                <Link href={`/art/${s.id}/`}><h2 className="font-display text-2xl leading-none text-primary">{s.names.german}</h2><p className="latin text-soft">{s.names.scientific}</p></Link>
                <div><p className="mono text-[10px] text-soft">Größe (gemeinsamer Maßstab)</p>
                  <div className="mt-1 h-2 bg-line"><div className="h-full bg-primary" style={{ width: `${((sizeCm(s) ?? 0) / maxCm) * 100}%` }} /></div></div>
                <dl className="space-y-1 text-sm">{rows.map(([k, f]) => { const v = f(s); const differs = new Set(list.map(f)).size > 1; return (
                  <div key={k} className="flex justify-between gap-2"><dt className="mono text-[10px] text-soft">{k}</dt>
                    <dd className={differs ? "text-right font-medium" : "text-right text-soft"} style={differs ? { color: "var(--accent)" } : undefined}>{k === "Rote Liste" ? <RedListBadge s={s} /> : v}</dd></div>); })}</dl>
                <div><p className="mono text-[10px] text-soft">Schlüsselmerkmale</p><ul className="list-disc pl-4 text-sm">{s.identification.keyDiagnosticTraits.map((t) => <li key={t}>{t}</li>)}</ul></div>
                {s.audio?.songUrl && <SpectrogramPlayer src={s.audio.songUrl} label={s.names.german} mnemonic={s.audio.mnemonic} />}
              </div>
            </div>); })}
        </div></div>)}
      {list.length > 1 && <p className="mono text-[10px] text-soft">Abweichende Werte sind farbig hervorgehoben.</p>}
    </div>
  );
}
