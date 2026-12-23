"use client";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { MediaAsset, Species } from "@/lib/types";
import { focusStyle } from "@/lib/media";
import { GROUPS } from "@/lib/types";
import { BNAT, LEVEL_DE, RL_LABEL, sizeCm } from "@/lib/format";
import { useLightbox } from "@/lib/hooks/useLocalList";
import { useProgress } from "@/lib/hooks/useProgress";
import { level, LEVEL_LABEL } from "@/lib/progress";
import { learnHref, exploreHref, compareHref } from "@/lib/routes";
import { getDB } from "@/lib/db";
import { MorphViewer } from "./MorphViewer";
import { FieldNotes } from "./FieldNotes";
import { RedListBadge, LegalBadges } from "./Badges";
import { ScaleComparison } from "@/components/lab/ScaleComparison";
import { GermanyMap, type RegionId } from "@/components/lab/GermanyMap";
import { PhenologyWheel } from "@/components/lab/PhenologyWheel";
import { SpectrogramPlayer } from "@/components/lab/SpectrogramPlayer";

const PHENO_LABEL: Partial<Record<Species["group"], string>> = { plants: "Blütezeit", arthropods: "Flug-/Aktivzeit", birds: "Anwesenheit", amphibians: "Aktivität", fish: "Laichzeit", fungi: "Fruchtkörper" };

const H = ({ children }: { children: React.ReactNode }) => <h2 className="font-display mb-2 text-2xl text-primary">{children}</h2>;

export interface ConfusionInfo { name: string; criteria: string; id?: string; thumb?: MediaAsset }
export interface Crumb { rank: "class" | "order" | "family"; name: string; label: string }

export function Dossier({ s, confusions, crumbs }: { s: Species; confusions: ConfusionInfo[]; crumbs: Crumb[] }) {
  const lb = useLightbox(); const pinned = lb.list.includes(s.id);
  const prog = useProgress(); const lvl = prog ? level(prog.get(s.id)) : undefined;
  const [seen, setSeen] = useState(false); const [noteTick, setNoteTick] = useState(0);
  const sighted = async () => {
    await getDB().notes.add({ id: crypto.randomUUID(), speciesId: s.id, kind: "sighting", text: "Gesehen", date: Date.now() });
    setSeen(true); setNoteTick((n) => n + 1);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.key === "c" || e.key === "C") && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) lb.toggle(s.id); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [lb, s.id]);
  const id = s.identification, tx = s.taxonomy, c = s.conservation, size = sizeCm(s);
  const media = [s.media.primaryImage, s.media.maleImage, s.media.femaleImage, ...(s.media.juvenileOrLarvaImages ?? []), ...(s.media.detailImages ?? [])].filter(Boolean);
  const uniqueMedia = media.filter((m, i) => media.findIndex((x) => x!.url === m!.url) === i);
  return (
    <article className="space-y-8">
      <nav aria-label="Einordnung" className="-mx-4 mb-0 flex md:-mx-5 md:px-5 items-center gap-x-1 overflow-x-auto whitespace-nowrap px-4 text-sm text-soft [scrollbar-width:none]">
        {crumbs.map((c, i) => (<span key={c.rank} className="flex shrink-0 items-center gap-1">{i > 0 && <ChevronRight size={14} strokeWidth={1.5} aria-hidden />}
          <Link href={exploreHref(c.rank, c.name)} className="inline-flex min-h-11 items-center transition-colors hover:text-ink">{c.label}</Link></span>))}
      </nav>
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
        <div>
          <p className="mono text-xs text-soft">{s.catalogNumber} · {GROUPS[s.group].label}</p>
          <h1 className="font-display text-4xl leading-none text-primary md:text-6xl">{s.names.german}</h1>
          <p className="mono mt-2 text-xs text-soft">Lernstand: <b className={lvl ? "text-accent" : ""}>{prog ? (lvl ? LEVEL_LABEL[lvl] : "Noch nicht gelernt") : "…"}</b></p>
          <p className="mt-1 text-lg"><span className="latin">{s.names.scientific}</span> <span className="text-soft">{s.names.authorYear}</span></p>
          {s.names.germanAliases?.length ? <p className="text-sm text-soft">auch: {s.names.germanAliases.join(", ")}</p> : null}
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end">
          <div className="flex gap-2"><RedListBadge s={s} /><LegalBadges s={s} /></div>
          <button onClick={() => lb.toggle(s.id)} aria-pressed={pinned} className={`btn ${pinned ? "btn-accent" : ""}`}>
            {pinned ? "Im Vergleich" : "Vergleichen"} <span className="ml-1 hidden md:inline">[C]</span></button>
        </div>
      </header>
      <div className="-mt-4 flex flex-wrap items-center gap-2">
        <Link href={learnHref(`taxon:family:${s.taxonomy.family}`)} className="btn btn-accent">Mit Verwandten lernen</Link>
        <button onClick={() => void sighted()} disabled={seen} className="btn">{seen ? "Heute gesehen" : "Gesehen"}</button>
        {seen && <span role="status" className="text-sm text-soft">Sichtung für heute ({new Date().toLocaleDateString("de-DE")}) unten bei deinen Notizen eingetragen</span>}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-6">
          <MorphViewer s={s} />
          {s.audio?.songUrl ? <SpectrogramPlayer src={s.audio.songUrl} label={s.names.german} mnemonic={s.audio.mnemonic} />
            : s.audio && <div className="card p-3 text-sm"><p className="mono text-[10px] text-soft">Stimme · keine Aufnahme vorhanden</p>
              {s.audio.mnemonic && <p className="latin mt-1">„{s.audio.mnemonic}“</p>}<p className="mt-1 text-soft">{s.audio.acousticDescription}</p></div>}
          <section><H>Bestimmung</H>
            <p>{id.summary}</p>
            <ol className="mt-3 space-y-1.5">{id.keyDiagnosticTraits.map((t, i) => (
              <li key={i} className="flex gap-3"><span className="mono text-accent">{String(i + 1).padStart(2, "0")}</span><span>{t}</span></li>))}</ol>
            {id.loupeTraits?.length ? <div className="mt-3"><p className="text-sm text-soft">Nur mit Lupe/Binokular</p>
              <ul className="space-y-1 text-sm">{id.loupeTraits.map((t) => <li key={t}>· {t}</li>)}</ul></div> : null}
            {id.fieldId && id.fieldId.level !== "species" && <p className="mt-3 border-l-2 border-primary pl-3 text-sm">
              Mit bloßem Auge sicher nur bis zur {LEVEL_DE[id.fieldId.level]} ({s.taxonomy[id.fieldId.level]}). {id.fieldId.note}</p>}
            {s.learningMeta.mnemonicTip && <p className="latin mt-3 border-l-2 border-accent pl-3">Eselsbrücke: {s.learningMeta.mnemonicTip}</p>}
            {s.names.etymology && <p className="mt-3 text-sm text-soft"><span className="mono text-[10px]">Etymologie · </span>{s.names.etymology}</p>}
          </section>
          {id.sexualDimorphism.hasDimorphism && <section><H>Geschlechtsdimorphismus</H>
            {id.sexualDimorphism.summary && <p className="mb-2">{id.sexualDimorphism.summary}</p>}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="card p-3"><p className="mono text-accent">♂</p><ul className="list-disc pl-5 text-sm">{id.sexualDimorphism.maleTraits?.map((t) => <li key={t}>{t}</li>)}</ul></div>
              <div className="card p-3"><p className="mono text-accent">♀</p><ul className="list-disc pl-5 text-sm">{id.sexualDimorphism.femaleTraits?.map((t) => <li key={t}>{t}</li>)}</ul></div>
            </div></section>}
          {id.developmentalStages.hasDistinctStages && <section><H>Entwicklungsstadien</H>
            <ol className="grid gap-3 sm:grid-cols-2">{id.developmentalStages.stages.map((st, i) => (
              <li key={i} className="card p-3"><p className="mono text-[10px] text-accent">Stadium {i + 1}</p><h3 className="font-display text-xl">{st.stageName}</h3>
                <p className="text-sm">{st.description}</p>{st.keyTraits.length > 0 && <ul className="mt-1 list-disc pl-5 text-sm text-soft">{st.keyTraits.map((t) => <li key={t}>{t}</li>)}</ul>}</li>))}</ol></section>}
          <section><H>Verwechslungsgefahr</H>
            <ul className="space-y-2">{confusions.map((cs) => (
              <li key={cs.name} className="card flex gap-3 p-3">
                {cs.thumb && /* eslint-disable-next-line @next/next/no-img-element */ <img src={cs.thumb.thumbnailUrl ?? cs.thumb.url} alt="" loading="lazy" style={focusStyle(cs.thumb)} className="h-16 w-16 shrink-0 object-cover" />}
                <div className="min-w-0"><p className="font-display text-lg">{cs.id ? <Link href={`/art/${cs.id}/`} className="underline decoration-accent">{cs.name}</Link> : cs.name}</p>
                  <p className="text-sm">{cs.criteria}</p>
                  {cs.id && <Link href={compareHref([s.id, cs.id])} className="btn btn-accent mt-1">vergleichen</Link>}</div></li>))}</ul></section>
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
            <dl className="space-y-2"><div><dt className="mono text-[10px] text-soft">Lebensraum</dt><dd>{s.ecology.habitats.join(" · ")}</dd></div>
              {s.ecology.dietOrNutrition && <div><dt className="mono text-[10px] text-soft">Ernährung</dt><dd>{s.ecology.dietOrNutrition}</dd></div>}
              <div><dt className="mono text-[10px] text-soft">Rolle</dt><dd>{s.ecology.ecologicalRole}</dd></div>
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

      <FieldNotes key={noteTick} speciesId={s.id} />

      <footer className="mono border-t border-line pt-3 text-[10px] text-soft">
        <p>Nachweis · Taxonomie: {s.verification?.taxonomy === "gbif" ? `GBIF Backbone (Key ${s.verification.gbifKey})` : "ungeprüft"}</p>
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
