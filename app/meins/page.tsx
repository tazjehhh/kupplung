"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getDB, exportBackup, importBackup, type Backup, type LoggedAnswer } from "@/lib/db";
import { useProgress, resetProgressCache } from "@/lib/hooks/useProgress";
import { level, countLevels, LEVEL_LABEL, type Level } from "@/lib/progress";
import { SPECIES_BY_ID, GROUP_IDS, nameOf } from "@/lib/species";
import { GROUPS, type CardTemplate, type FieldNote, type Species } from "@/lib/types";
import { confusionPairs } from "@/lib/quiz";
import { learnHref, compareHref } from "@/lib/routes";
import { TEMPLATES, makeCards } from "@/lib/srs";
import { toAnkiTsv, download } from "@/lib/export";
import { PrintSheet } from "@/components/study/PrintSheet";
import { OfflineAll } from "@/components/shell/OfflineAll";
import { PhotoFlags } from "@/components/learn/PhotoFlags";

const H = ({ children }: { children: React.ReactNode }) => <h2 className="font-display mb-2 text-2xl text-primary">{children}</h2>;
const KIND: Record<FieldNote["kind"], string> = { mnemonic: "Eselsbrücke", sighting: "Sichtung", note: "Notiz" };
const LEVELS: Level[] = ["new", "learning", "solid"];
const ALL_TEMPLATES = Object.keys(TEMPLATES) as CardTemplate[];

export default function Meins() {
  const prog = useProgress();
  const [answers, setAnswers] = useState<LoggedAnswer[]>([]);
  const [notes, setNotes] = useState<FieldNote[]>([]);
  const [msg, setMsg] = useState("");
  const [print, setPrint] = useState<ReturnType<typeof makeCards> | null>(null);
  const loadAll = () => { const db = getDB(); void db.answers.toArray().then(setAnswers); void db.notes.orderBy("date").reverse().toArray().then(setNotes); };
  useEffect(loadAll, []);

  const counts = useMemo(() => (prog ? countLevels(prog.keys(), prog) : { new: 0, learning: 0, solid: 0, total: 0 }), [prog]);
  const byLevel = useMemo(() => {
    const m: Record<Level, string[]> = { new: [], learning: [], solid: [] };
    if (prog) for (const [id, p] of prog) { const l = level(p); if (l && SPECIES_BY_ID.has(id)) m[l].push(id); }
    for (const l of LEVELS) m[l].sort((a, b) => nameOf(a).localeCompare(nameOf(b), "de"));
    return m;
  }, [prog]);
  const pairs = useMemo(() => confusionPairs(answers, new Set(SPECIES_BY_ID.keys())).slice(0, 5), [answers]);
  const notesBySpecies = useMemo(() => {
    const m = new Map<string, FieldNote[]>(); for (const n of notes) m.set(n.speciesId, [...(m.get(n.speciesId) ?? []), n]);
    return [...m].sort((a, b) => nameOf(a[0]).localeCompare(nameOf(b[0]), "de"));
  }, [notes]);

  // Drucken & Anki
  const [setId, setSetId] = useState<string>("mine");
  const [templates, setTemplates] = useState<CardTemplate[]>(["photo→name", "german→latin"]);
  const exportSpecies = () => (setId === "mine" ? [...(prog?.keys() ?? [])].map((id) => SPECIES_BY_ID.get(id)).filter((s) => !!s) : [...SPECIES_BY_ID.values()].filter((s) => s.group === setId));
  const setLabel = setId === "mine" ? "Meine Sammlung" : GROUPS[setId as keyof typeof GROUPS].label;
  const build = () => { const sp = exportSpecies(); const cards = makeCards("export", sp, templates); if (!cards.length) { setMsg("Für diese Auswahl gibt es noch keine Karten."); return null; } setMsg(""); return cards; };
  const toAnki = () => { const cards = build(); if (cards) download(`naturkabinett-${setId}.txt`, toAnkiTsv(cards, SPECIES_BY_ID as Map<string, Species>, `Naturkabinett – ${setLabel}`), "text/tab-separated-values"); };
  const toPrint = () => { const cards = build(); if (cards) setPrint(cards); };

  // Sicherung
  const dl = async () => {
    const b = await exportBackup(getDB()); const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(b, null, 1)], { type: "application/json" }));
    a.download = `naturkabinett-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };
  const up = async (f?: File) => { if (!f) return;
    try { await importBackup(getDB(), JSON.parse(await f.text()) as Backup); resetProgressCache(); loadAll(); setMsg("Sicherung eingespielt."); } catch (e) { setMsg(`Fehler: ${(e as Error).message}`); } };

  if (print) return <PrintSheet cards={print} byId={SPECIES_BY_ID as Map<string, Species>} onClose={() => setPrint(null)} />;

  return (
    <div className="space-y-10">
      <header><h1 className="font-display text-3xl text-primary md:text-4xl">Meins</h1>
        <p className="text-sm text-soft">Dein Lernstand, deine Notizen und alles zum Mitnehmen.</p></header>

      <section aria-label="Deine Sammlung"><H>Deine Sammlung</H>
        {!prog ? <p className="mono text-sm text-soft">Lädt …</p> : counts.total === 0 ? <p className="text-sm text-soft">Noch nichts gelernt. Starte im Tab „Lernen“ – hier siehst du dann deinen Fortschritt.</p> : (
          <div className="space-y-2">
            <p className="text-sm">{counts.new} neu · {counts.learning} im Aufbau · {counts.solid} sicher</p>
            {LEVELS.map((l) => (
              <details key={l} className="card p-3">
                <summary className="flex min-h-11 cursor-pointer items-center font-display text-xl">{LEVEL_LABEL[l]} <span className="mono ml-2 text-xs text-soft">({byLevel[l].length})</span></summary>
                {byLevel[l].length === 0 ? <p className="text-sm text-soft">Noch keine Arten.</p> : (
                  <ul className="flex flex-wrap gap-2 pt-2">{byLevel[l].map((id) => <li key={id}><Link href={`/art/${id}/`} className="btn">{nameOf(id)}</Link></li>)}</ul>)}
              </details>))}
          </div>)}
      </section>

      <section aria-label="Knifflige Paare"><H>Knifflige Paare</H>
        {pairs.length === 0 ? <p className="text-sm text-soft">Noch keine Verwechslungen – gut so.</p> : (<>
          <ul className="space-y-2">{pairs.map((p) => (
            <li key={p.truth + p.given} className="card flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
              <span>Du hast <b>{nameOf(p.truth)}</b> {p.n}× für <b>{nameOf(p.given)}</b> gehalten.</span>
              <Link href={compareHref([p.truth, p.given])} className="btn">vergleichen</Link></li>))}</ul>
          <Link href={learnHref("weak")} className="btn btn-accent mt-3">Gezielt üben</Link></>)}
      </section>

      <section aria-label="Notizen und Sichtungen"><H>Notizen &amp; Sichtungen</H>
        <p className="mb-2 text-sm text-soft">Neue Einträge legst du unten auf der Seite einer Art an.</p>
        {notesBySpecies.length === 0 ? <p className="text-sm text-soft">Noch keine Einträge.</p> : (
          <div className="space-y-3">{notesBySpecies.map(([sid, list]) => (
            <div key={sid} className="card p-3">
              {SPECIES_BY_ID.has(sid) ? <Link href={`/art/${sid}/`} className="font-display inline-flex min-h-11 items-center text-xl text-primary underline decoration-accent">{nameOf(sid)}</Link> : <p className="font-display text-xl text-primary">{sid === "EXKURSION" ? "Exkursionen" : sid}</p>}
              <ul className="space-y-1.5">{list.map((n) => (
                <li key={n.id} className="text-sm"><span className="mono text-[10px] text-soft">{new Date(n.date).toLocaleDateString("de-DE")} · {KIND[n.kind]}{n.place ? ` · ${n.place}` : ""}</span><br />{n.text}</li>))}</ul>
            </div>))}</div>)}
      </section>

      <section aria-label="Gemeldete Fotos"><H>Gemeldete Fotos</H><PhotoFlags /></section>

      <section aria-label="Werkstatt"><H>Werkstatt</H>
        <Link href="/werkstatt/" className="card block min-h-11 p-4 hover:border-accent">
          <span className="font-display block text-xl text-primary">Besondere Übungen</span>
          <span className="text-sm text-soft">Bestimmungsschlüssel, Morgenkonzert, Feldexkursion und mehr.</span></Link>
      </section>

      <section aria-label="Drucken und Anki"><H>Drucken &amp; Anki</H>
        <div className="card space-y-3 p-4">
          <label className="mono flex flex-wrap items-center gap-2 text-xs">Auswahl
            <select value={setId} onChange={(e) => setSetId(e.target.value)} className="min-h-11 border border-line bg-surface px-2 text-base md:text-sm">
              <option value="mine">Meine Sammlung ({counts.total})</option>
              {GROUP_IDS.map((g) => <option key={g} value={g}>{GROUPS[g].label}</option>)}</select></label>
          <fieldset><legend className="mono mb-1 text-xs text-soft">Kartenarten</legend>
            <div className="flex flex-wrap gap-2">{ALL_TEMPLATES.map((t) => { const on = templates.includes(t); return (
              <button key={t} aria-pressed={on} onClick={() => setTemplates((x) => (on ? x.filter((y) => y !== t) : [...x, t]))} className={`btn ${on ? "btn-accent" : ""}`}>{TEMPLATES[t].label}</button>); })}</div></fieldset>
          <div className="flex flex-wrap gap-2">
            <button onClick={toAnki} disabled={!templates.length} className="btn btn-accent">Anki-Datei laden</button>
            <button onClick={toPrint} disabled={!templates.length} className="btn">Karten drucken</button></div>
        </div>
      </section>

      <section aria-label="Offline"><H>Offline</H><OfflineAll /></section>

      <section aria-label="Sicherung"><H>Sicherung</H>
        <p className="mb-2 text-sm text-soft">Alles liegt nur auf diesem Gerät. Mit einer Sicherung kannst du es auf ein anderes mitnehmen.</p>
        <div className="flex flex-wrap gap-2"><button onClick={() => void dl()} className="btn">Sicherung speichern</button>
          <label className="btn">Sicherung einspielen<input type="file" accept="application/json" className="sr-only" onChange={(e) => void up(e.target.files?.[0])} /></label></div>
      </section>
      {msg && <p role="status" className="mono text-xs text-accent">{msg}</p>}
    </div>
  );
}
