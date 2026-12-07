"use client";
import Link from "next/link";
import { useEffect } from "react";
import type { Species } from "@/lib/types";
import { GROUPS } from "@/lib/types";
import { ALL_SPECIES } from "@/lib/species";
import { BNAT, RL_LABEL, sizeCm } from "@/lib/format";
import { useLightbox } from "@/lib/hooks/useLocalList";
import { MorphViewer } from "./MorphViewer";
import { FieldNotes } from "./FieldNotes";
import { RedListBadge, LegalBadges } from "./Badges";
import { ScaleComparison } from "@/components/lab/ScaleComparison";
import { GermanyMap, type RegionId } from "@/components/lab/GermanyMap";
import { PhenologyWheel } from "@/components/lab/PhenologyWheel";
import { SpectrogramPlayer } from "@/components/lab/SpectrogramPlayer";

const PHENO_LABEL: Partial<Record<Species["group"], string>> = { plants: "Blütezeit", arthropods: "Flug-/Aktivzeit", birds: "Anwesenheit", amphibians: "Aktivität", fish: "Laichzeit" };

const H = ({ children }: { children: React.ReactNode }) => <h2 className="font-display mb-2 text-2xl text-primary">{children}</h2>;

export function Dossier({ s }: { s: Species }) {
  const lb = useLightbox(); const pinned = lb.list.includes(s.id);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.key === "c" || e.key === "C") && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) lb.toggle(s.id); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [lb, s.id]);
  const id = s.identification, tx = s.taxonomy, c = s.conservation, size = sizeCm(s);
  const media = [s.media.primaryImage, s.media.maleImage, s.media.femaleImage, ...(s.media.juvenileOrLarvaImages ?? []), ...(s.media.detailImages ?? [])].filter(Boolean);
  const uniqueMedia = media.filter((m, i) => media.findIndex((x) => x!.url === m!.url) === i);
  const byId = (sid?: string) => (sid ? ALL_SPECIES.find((x) => x.id === sid) : undefined);
  return (
    <article className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="mono text-[10px] tracking-widest text-soft">{s.catalogNumber} · {GROUPS[s.group].label.toUpperCase()}</p>
          <h1 className="font-display text-4xl leading-none text-primary md:text-6xl">{s.names.german}</h1>
          <p className="mt-1 text-lg"><span className="latin">{s.names.scientific}</span> <span className="text-soft">{s.names.authorYear}</span></p>
          {s.names.germanAliases?.length ? <p className="text-sm text-soft">auch: {s.names.germanAliases.join(", ")}</p> : null}
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end">
          <div className="flex gap-2"><RedListBadge s={s} /><LegalBadges s={s} /></div>
          <button onClick={() => lb.toggle(s.id)} aria-pressed={pinned} className={`mono min-h-11 border px-3 text-xs ${pinned ? "border-accent text-accent" : "border-line"}`}>
            {pinned ? "✓ Im Vergleich" : "+ Vergleichen"} <span className="hidden md:inline">[C]</span></button>
        </div>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          <MorphViewer s={s} />
          {s.audio?.songUrl ? <SpectrogramPlayer src={s.audio.songUrl} label={s.names.german} mnemonic={s.audio.mnemonic} />
            : s.audio && <div className="card p-3 text-sm"><p className="mono text-[10px] text-soft">STIMME · keine Aufnahme vorhanden</p>
              {s.audio.mnemonic && <p className="latin mt-1">„{s.audio.mnemonic}“</p>}<p className="mt-1 text-soft">{s.audio.acousticDescription}</p></div>}
          <section><H>Bestimmung</H>
            <p>{id.summary}</p>
            <ol className="mt-3 space-y-1.5">{id.keyDiagnosticTraits.map((t, i) => (
              <li key={i} className="flex gap-3"><span className="mono text-accent">{String(i + 1).padStart(2, "0")}</span><span>{t}</span></li>))}</ol>
            {s.learningMeta.mnemonicTip && <p className="latin mt-3 border-l-2 border-accent pl-3">Eselsbrücke: {s.learningMeta.mnemonicTip}</p>}
            {s.names.etymology && <p className="mt-3 text-sm text-soft"><span className="mono text-[10px]">ETYMOLOGIE · </span>{s.names.etymology}</p>}
          </section>
          {id.sexualDimorphism.hasDimorphism && <section><H>Geschlechtsdimorphismus</H>
            {id.sexualDimorphism.summary && <p className="mb-2">{id.sexualDimorphism.summary}</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="card p-3"><p className="mono text-accent">♂</p><ul className="list-disc pl-5 text-sm">{id.sexualDimorphism.maleTraits?.map((t) => <li key={t}>{t}</li>)}</ul></div>
              <div className="card p-3"><p className="mono text-accent">♀</p><ul className="list-disc pl-5 text-sm">{id.sexualDimorphism.femaleTraits?.map((t) => <li key={t}>{t}</li>)}</ul></div>
            </div></section>}
          {id.developmentalStages.hasDistinctStages && <section><H>Entwicklungsstadien</H>
            <ol className="grid gap-3 sm:grid-cols-2">{id.developmentalStages.stages.map((st, i) => (
              <li key={i} className="card p-3"><p className="mono text-[10px] text-accent">STADIUM {i + 1}</p><h3 className="font-display text-xl">{st.stageName}</h3>
                <p className="text-sm">{st.description}</p>{st.keyTraits.length > 0 && <ul className="mt-1 list-disc pl-5 text-sm text-soft">{st.keyTraits.map((t) => <li key={t}>{t}</li>)}</ul>}</li>))}</ol></section>}
          <section><H>Verwechslungsgefahr</H>
            <ul className="space-y-2">{id.confusionSpecies.map((cs) => { const o = byId(cs.speciesId); return (
              <li key={cs.speciesName} className="card p-3"><p className="font-display text-lg">{o ? <Link href={`/art/${o.id}`} className="underline decoration-accent">{cs.speciesName}</Link> : cs.speciesName}</p>
                <p className="text-sm">{cs.distinctionCriteria}</p>
                {o && <button onClick={() => { if (!lb.list.includes(s.id)) lb.toggle(s.id); if (!lb.list.includes(o.id)) lb.toggle(o.id); }} className="mono min-h-9 text-[10px] text-accent underline">beide vergleichen</button>}</li>); })}</ul></section>
        </div>

        <aside className="space-y-6">
          {size && <section><H>Größe</H><div className="card p-2"><ScaleComparison speciesCm={size} reference={id.measurements.scaleReference} label={s.names.german} width={420} /></div>
            <p className="mono mt-1 text-xs text-soft">{[id.measurements.lengthCm && `Länge ${id.measurements.lengthCm.join("–")} cm`, id.measurements.heightCm && `Höhe ${id.measurements.heightCm.join("–")} cm`,
              id.measurements.wingspanCm && `Spannweite ${id.measurements.wingspanCm.join("–")} cm`, id.measurements.weightGrams && `${id.measurements.weightGrams.join("–")} g`].filter(Boolean).join(" · ")}</p></section>}
          <section className="grid grid-cols-2 items-start gap-4">
            <div><H>Verbreitung</H><GermanyMap regions={s.ecology.distributionRegions as RegionId[]} size={180} /></div>
            <div><H>Jahresuhr</H><PhenologyWheel months={s.ecology.phenologyMonths} label={PHENO_LABEL[s.group] ?? "Sichtbarkeit"} size={170} /></div>
          </section>
          <p className="text-sm">{s.ecology.distributionGermany}</p>
          <section className="card p-4 text-sm"><H>Ökologie</H>
            <dl className="space-y-2"><div><dt className="mono text-[10px] text-soft">LEBENSRAUM</dt><dd>{s.ecology.habitats.join(" · ")}</dd></div>
              <div><dt className="mono text-[10px] text-soft">ERNÄHRUNG</dt><dd>{s.ecology.dietOrNutrition}</dd></div>
              <div><dt className="mono text-[10px] text-soft">ROLLE</dt><dd>{s.ecology.ecologicalRole}</dd></div>
              {id.taxonSpecificData && <TaxonData d={id.taxonSpecificData} />}</dl></section>
          <section className="card p-4"><H>Systematik</H>
            <ol className="mono space-y-0.5 text-xs">{(["kingdom", "phylum", "class", "order", "family", "genus"] as const).map((l, i) => (
              <li key={l} style={{ paddingLeft: i * 10 }}>└ <span className="text-soft">{({ kingdom: "Reich", phylum: "Stamm", class: "Klasse", order: "Ordnung", family: "Familie", genus: "Gattung" })[l]}</span> {tx[l]}</li>))}
              <li style={{ paddingLeft: 60 }} className="latin text-sm text-accent">└ {s.names.scientific}</li></ol></section>
          <section className="card p-4 text-sm"><H>Schutz & Recht</H>
            <p><b>Rote Liste D:</b> {c.redListGermany} – {RL_LABEL[c.redListGermany]}{c.redListTrend && c.redListTrend !== "unknown" ? ` (Trend: ${({ decreasing: "abnehmend", stable: "stabil", increasing: "zunehmend" })[c.redListTrend]})` : ""}</p>
            <p><b>BNatSchG:</b> {BNAT[c.bnatschgStatus]}{c.bartschv ? " · BArtSchV" : ""}</p>
            <p><b>FFH-RL:</b> {c.ffhDirective.length ? `Anhang ${c.ffhDirective.join(", ")}` : "–"} · <b>VS-RL Anh. I:</b> {c.euBirdsDirective ? "ja" : "nein"}{c.citesAppendix ? ` · CITES ${c.citesAppendix}` : ""}</p>
            {c.specialLaws?.map((l) => <p key={l}>· {l}</p>)}<p className="mt-2 text-soft">{c.legalSummary}</p>
            {s.verification?.conservation !== "bfn_checked" && <p className="mono mt-2 text-[10px]" style={{ color: "var(--rl2)" }}>Schutzangaben noch nicht gegen BfN-Listen abgeglichen.</p>}</section>
        </aside>
      </div>

      <FieldNotes speciesId={s.id} />

      <footer className="mono border-t border-line pt-3 text-[10px] text-soft">
        <p>ARCHIV-NACHWEIS · Taxonomie: {s.verification?.taxonomy === "gbif" ? `GBIF Backbone (Key ${s.verification.gbifKey})` : "ungeprüft"}</p>
        {uniqueMedia.map((m) => <p key={m!.url}>{m!.caption}: {m!.attribution} · {m!.license}</p>)}
        {s.audio?.songUrl && <p>Audio: {s.audio.songCredit}</p>}
      </footer>
    </article>
  );
}

function TaxonData({ d }: { d: NonNullable<Species["identification"]["taxonSpecificData"]> }) {
  const rows: Array<[string, string | undefined]> = [
    ["Blütenformel", d.floralFormula], ["Zahnformel", d.dentalFormula], ["Spuren", d.tracksAndSigns], ["Gewässerregion", d.fishZone],
    ["Giftigkeit", d.toxicity && ({ none: "ungiftig", mild: "schwach giftig", toxic: "giftig", deadly: "tödlich giftig" })[d.toxicity]],
    ["Zugverhalten", d.migrationStatus && ({ resident: "Standvogel", short_distance: "Kurzstreckenzieher", long_distance: "Langstreckenzieher", winter_guest: "Wintergast" })[d.migrationStatus]],
    ["Aktivität", d.activityPattern && ({ diurnal: "tagaktiv", nocturnal: "nachtaktiv", crepuscular: "dämmerungsaktiv", cathemeral: "tag- & nachtaktiv" })[d.activityPattern]],
    ["Ellenberg", d.ellenbergIndicators && Object.entries(d.ellenbergIndicators).map(([k, v]) => `${k}${v}`).join(" ")],
  ];
  return <>{rows.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="mono text-[10px] text-soft">{k.toUpperCase()}</dt><dd className={k === "Zahnformel" || k === "Blütenformel" || k === "Ellenberg" ? "mono" : ""}>{v}</dd></div>)}</>;
}
