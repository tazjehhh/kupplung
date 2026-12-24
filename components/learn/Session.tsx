"use client";
import Link from "next/link";
import { Check, X, PenLine } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ALL_SPECIES, SPECIES_BY_ID } from "@/lib/species";
import { getDB } from "@/lib/db";
import { audioSrc, focusStyle } from "@/lib/media";
import { mulberry, revealImage, type Question } from "@/lib/quiz";
import { spotsFor } from "@/lib/spots";
import { matchTyped } from "@/lib/answer";
import { FlagPhoto } from "./FlagPhoto";
import { Photo, frameStyle, useRatio } from "@/components/ui/Photo";
import { MarkedPhoto } from "@/components/ui/MarkedPhoto";
import { TAXA_DE } from "@/lib/taxa-de";
import { currentMonth } from "@/lib/format";
import { introduce, recordAnswer, remember, type Progress } from "@/lib/progress";
import { loadProgress, saveProgress } from "@/lib/hooks/useProgress";
import type { Species } from "@/lib/types";
import { DONT_KNOW, focusPool, nextStep, relativeText, type FocusId, type SessionCtx, type Step } from "@/lib/learn";

export const ROUND = 12;
/** Gespeicherte Vorliebe: Artnamen eintippen statt auswählen. */
const TYPE_KEY = "nk-eintippen";

/** Eine adaptive Lernrunde. Jede Aufgabe wird erst nach der vorigen Antwort bestimmt. */
export function Session({ focus, practice = false, onExit, onAgain }: { focus: FocusId; practice?: boolean; onExit: () => void; onAgain: () => void }) {
  const ctx = useRef<(SessionCtx & { prog: Map<string, Progress>; graded: Set<string> }) | null>(null);
  const [step, setStep] = useState<Step | null | undefined>(undefined);
  const [chosen, setChosen] = useState<string | null>(null);
  const [guessed, setGuessed] = useState(false);
  /** Vorliebe: immer eintippen / nie / unentschieden (dann nur bei Arten, die schon gut sitzen) */
  const [typing, setTyping] = useState<boolean | null>(null);
  const [pickHere, setPickHere] = useState(false);
  const before = useRef<{ p?: Progress; now: number; image?: string } | null>(null);
  const [typed, setTyped] = useState<{ text: string; exact: boolean } | null>(null);
  useEffect(() => { const v = localStorage.getItem(TYPE_KEY); setTyping(v === null ? null : v === "1"); }, []);
  const typeNow = (st: Step) => typing === true || (typing === null && !!st.recallHard && !pickHere);
  const switchTyping = (on: boolean) => { if (on && typing === null) { setPickHere(true); return; } setTyping(!on); localStorage.setItem(TYPE_KEY, on ? "0" : "1"); };

  const advance = useCallback(() => {
    const c = ctx.current!; c.now = Date.now();
    setStep(nextStep(c) ?? null); setChosen(null); setTyped(null); setGuessed(false); setPickHere(false); scrollTo(0, 0);
  }, []);

  useEffect(() => {
    void loadProgress().then((stored) => {
      const prog = new Map(stored); const now = Date.now(); const month = currentMonth(now);
      const pool = focusPool(ALL_SPECIES, focus, prog, month, now);
      ctx.current = { all: ALL_SPECIES, byId: SPECIES_BY_ID, pool, poolIds: new Set(pool.map((s) => s.id)), prog, now, month,
        rng: mulberry(now % 1e9), round: ROUND, practice, log: [], graded: new Set() };
      advance();
    });
  }, [focus, practice, advance]);

  // Auflösungsfoto schon während der Frage laden, damit es nach der Antwort sofort da ist.
  useEffect(() => { const img = step && revealImage(step.species, step.q); if (img) new Image().src = img.url; }, [step]);
  useEffect(() => { if (chosen) scrollTo(0, 0); }, [chosen]);

  const answer = (id: string) => {
    if (!step || chosen) return;
    const c = ctx.current!; const s = step.species; const correct = id === step.q.correctId; const now = Date.now();
    setChosen(id);
    c.log.push({ id: s.id, kind: step.kind, correct, given: id, mode: step.q.mode });
    const image = (step.q.prompt.image ?? step.q.prompt.photos?.find((x) => x.id === s.id)?.image ?? revealImage(s, step.q))?.url;
    const old = c.prog.get(s.id); before.current = { p: old, now, image };
    // Nur die erste Abfrage je Art und Runde zählt für die Planung – Wiederholungen in derselben Runde sagen wenig über das Gedächtnis.
    const pre = step.kind === "pretest", graded = pre || !c.graded.has(s.id);
    const p = pre && !correct ? { ...introduce(s.id, now), shown: remember(undefined, image) }
      : recordAnswer(old, { speciesId: s.id, mode: step.q.mode, correct, now, graded, knewIt: pre || undefined, image });
    c.graded.add(s.id); c.prog.set(s.id, p);
    void saveProgress(p, id === DONT_KNOW ? undefined : { speciesId: s.id, given: id, correct, mode: step.q.mode, at: now });
  };

  /** Glückstreffer zurückstufen: neue Art wird doch eingeübt, Wiederholung zählt nur als „schwer“. */
  const markGuessed = () => {
    const c = ctx.current!, b = before.current!, s = step!.species, entry = c.log.at(-1)!; setGuessed(true);
    const pre = step!.kind === "pretest"; if (pre) entry.correct = false; entry.unsure = true;
    const p = pre ? { ...introduce(s.id, b.now), shown: remember(undefined, b.image) }
      : recordAnswer(b.p, { speciesId: s.id, mode: step!.q.mode, correct: true, now: b.now, unsure: true, image: b.image });
    c.prog.set(s.id, p); void saveProgress(p);
  };

  const submitTyped = (text: string) => {
    if (!step || chosen || !text.trim()) return;
    const m = matchTyped(text, step.species, ALL_SPECIES);
    setTyped({ text: text.trim(), exact: m.exact });
    answer(m.correct ? step.q.correctId : m.species?.id ?? `getippt:${text.trim()}`);
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!step || e.target instanceof HTMLInputElement) return;
      if (!chosen && canTypeFor(step) && typeNow(step)) return; // Antwortknöpfe sind im Tippmodus ausgeblendet
      if (chosen && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); advance(); }
      else if (!chosen && "1234".includes(e.key)) { const o = (step.q.prompt.photos ?? step.q.options)[+e.key - 1]; if (o) answer(o.id); }
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  });

  const active = step !== null;
  useEffect(() => { if (!active) return; const h = document.documentElement; h.dataset.session = "1"; return () => { delete h.dataset.session; }; }, [active]);

  if (step === undefined) return <p className="py-4 text-sm">Lade …</p>;
  const c = ctx.current!;
  if (step === null) return <Summary log={c.log} prog={c.prog} practice={practice} onExit={onExit} onAgain={onAgain} />;
  const q = step.q; const correct = chosen === q.correctId;
  const canType = canTypeFor(step);
  const typeMode = canType && typeNow(step);
  const choices = q.options.filter((o) => o.id !== DONT_KNOW);

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <header className="flex h-12 shrink-0 items-center gap-2">
        <button onClick={onExit} aria-label="Runde beenden" className="-ml-3 grid size-11 shrink-0 place-items-center"><X size={22} aria-hidden /></button>
        <div className="flex flex-1 gap-[3px]" role="progressbar" aria-label="Fortschritt" aria-valuenow={c.log.length} aria-valuemax={ROUND}>
          {Array.from({ length: ROUND }, (_, i) => { const l = c.log[i], cur = i === c.log.length - (chosen ? 1 : 0);
            return <span key={i} className={`h-2.5 flex-1 border ${cur ? "border-[#14171A] bg-mark" : l?.correct ? "border-ink bg-ink" : l ? "border-ink" : "border-line"}`} />; })}
        </div>
        <span className="mono shrink-0 pl-1 text-sm font-semibold">{Math.min(c.log.length + (chosen ? 0 : 1), ROUND)} von {ROUND}</span>
      </header>

      {!chosen ? (<>
        {/* gleiche Höhe wie der Namenskopf der Auflösung: das Foto springt beim Antworten nicht */}
        <div className={`flex items-end pb-3 ${q.prompt.image ? "min-h-[5.75rem]" : ""}`}><h1 className="font-display text-[1.9rem]">{q.prompt.text}</h1></div>
        {q.prompt.image && <div className="-mx-4 sm:mx-0"><Photo src={q.prompt.image.url} alt="" maxSvh={42} /></div>}
        {q.prompt.photos && <div className="-mx-4 space-y-2 sm:mx-0">{q.prompt.photos.map((x, i) => <PairPhoto key={x.image.url} src={x.image.url} n={i + 1} onPick={() => answer(x.id)} />)}</div>}
        {q.prompt.audioUrl && <audio key={q.key} src={audioSrc(q.prompt.audioUrl)} controls autoPlay className="my-2 w-full" />}
        <Lines q={q} />
        <div className="mt-auto space-y-2 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3">
          {typeMode ? <TypedAnswer key={q.key} onSubmit={submitTyped} />
            : !q.prompt.photos && <ul className={`grid gap-2 ${choices.every((o) => o.label.length < 34) ? "grid-cols-2" : ""}`}>{choices.map((o, i) => <li key={o.id + i}>
              <button onClick={() => answer(o.id)} className="card flex min-h-[4.5rem] h-full w-full flex-col justify-center px-3 py-2 text-left hover:border-ink active:bg-mark active:text-onmark">
                <span lang="de" className="font-display hyphens-auto text-[1.22rem]">{o.label}</span>{o.sub && <span className="latin mt-0.5 text-sm leading-tight text-soft">{o.sub}</span>}</button></li>)}</ul>}
          <div className="flex justify-between gap-4 text-[15px] font-semibold">
            <button onClick={() => answer(DONT_KNOW)} className="inline-flex min-h-11 items-center underline underline-offset-4">Weiß ich nicht</button>
            {canType && <button onClick={() => switchTyping(typeMode)} className="inline-flex min-h-11 items-center underline underline-offset-4">{typeMode ? "Namen auswählen" : "Name eintippen"}</button>}
          </div>
        </div>
      </>) : (<>
        <Solution step={step} correct={correct} chosen={chosen} typed={typed} guessed={guessed} />
        <div className="sticky bottom-0 mt-auto -mx-4 flex gap-2 bg-bg px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-2 sm:mx-0 sm:px-0">
          {correct && !guessed && !typed && <button onClick={markGuessed} className="btn min-h-14 px-4">War geraten</button>}
          <button autoFocus onClick={advance} className="btn btn-accent min-h-14 flex-1 text-lg">{c.log.length >= ROUND ? "Zur Auswertung" : "Weiter"}</button>
        </div>
      </>)}
    </div>
  );
}

/** Fotos der Paarfrage: Antippen ist die Antwort. */
function PairPhoto({ src, n, onPick }: { src: string; n: number; onPick: () => void }) {
  const { ratio, imgProps } = useRatio(src);
  return <button onClick={onPick} aria-label={`Foto ${n}`} className="block overflow-hidden outline-offset-[-4px] active:opacity-80" style={frameStyle(ratio, 36)}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img {...imgProps} src={src} alt="" className="h-full w-full object-contain" /></button>;
}

function Lines({ q }: { q: Question }) {
  const xs = q.prompt.lines ?? q.prompt.hints; if (!xs) return null;
  return <ul className="card divide-y divide-line px-3 text-[15px] leading-snug">{xs.map((l, i) => <li key={i} className="py-2">{l}</li>)}</ul>;
}

/** Auflösung: das Foto bleibt oben stehen, der Name ersetzt die Frage, Striche zeigen die Merkmale im Bild. */
function Solution({ step, correct, chosen, typed, guessed }: { step: Step; correct: boolean; chosen: string; typed: { text: string; exact: boolean } | null; guessed: boolean }) {
  const { species: s, q } = step;
  const img = q.prompt.image ?? q.prompt.photos?.find((x) => x.id === s.id)?.image ?? revealImage(s, q);
  const spots = spotsFor(s, img);
  const right = q.options.find((o) => o.id === q.correctId); const byName = q.answerType === "species";
  const given = typed && !correct ? typed.text : q.options.find((o) => o.id === chosen)?.label;
  const wrongSp = correct ? undefined : SPECIES_BY_ID.get(chosen.replace(/:[mf]$/, ""));
  const other = wrongSp && wrongSp.id !== s.id ? wrongSp : correct && q.mode === "pair" ? step.partner : undefined;
  const isNew = step.kind === "pretest" && !correct;
  const [more, setMore] = useState(false);
  const traits = spots.length ? [] : s.identification.keyDiagnosticTraits.slice(0, 3);
  const details = !byName ? q.explanation : "";
  return (
    <div role="status" className="space-y-3 pb-4">
      <div className="min-h-[5rem]">
        <p className="flex items-center gap-1 text-[15px] font-semibold" style={{ color: correct ? "var(--rlok)" : chosen === DONT_KNOW ? "var(--ink-soft)" : "var(--rl1)" }}>
          {correct ? <Check size={18} aria-hidden /> : chosen !== DONT_KNOW && <X size={18} aria-hidden />}
          {correct ? (guessed ? "Richtig geraten, kommt noch mal" : step.kind === "pretest" ? "Richtig, kennst du schon" : "Richtig") : chosen === DONT_KNOW ? "Das ist" : other || !given ? "Falsch, richtig ist" : `Falsch: ${given}. Richtig ist`}</p>
        <h1 className="font-display text-[1.9rem]">{byName ? s.names.german : right?.label}</h1>
        <p className="text-soft"><span className="latin">{byName ? s.names.scientific : right?.sub ?? s.names.scientific}</span>{byName ? ` · ${TAXA_DE[s.taxonomy.family] ?? s.taxonomy.family}` : q.mode === "sex" ? "" : ` · hier ${s.names.german}`}</p>
      </div>
      {img && <div className="-mx-4 sm:mx-0"><MarkedPhoto src={img.url} alt={s.names.german} spots={spots} maxSvh={42} why={!correct || guessed} /></div>}
      {q.prompt.audioUrl && <audio src={audioSrc(q.prompt.audioUrl)} controls className="w-full" />}
      {traits.length > 0 && byName && <ul className="space-y-1 text-[15px] leading-snug">{traits.map((x) => <li key={x} className="border-l-4 border-mark pl-2">{x}</li>)}</ul>}
      {details && <p className="text-[15px] leading-snug">{details}</p>}
      {other && <Compare s={s} other={other} wrong={!correct} />}
      {step.relative && isNew && <p className="text-[15px] leading-snug text-soft">{relativeText(step.relative, s)}</p>}
      {!more ? <button onClick={() => setMore(true)} className="inline-flex min-h-11 items-center text-[15px] font-semibold underline underline-offset-4">Mehr zu dieser Art</button>
        : <div className="card space-y-3 p-3 text-[15px] leading-snug">
          <p>{s.identification.summary}</p>
          <ul className="list-disc space-y-1 pl-5">{s.identification.keyDiagnosticTraits.map((x) => <li key={x}>{x}</li>)}</ul>
          {s.learningMeta.mnemonicTip && <p><b>Merkhilfe:</b> {s.learningMeta.mnemonicTip}</p>}
          {s.audio?.songUrl && !q.prompt.audioUrl && <audio controls preload="none" src={audioSrc(s.audio.songUrl)} className="w-full" />}
          <OwnMnemonic s={s} />
          <p className="flex flex-wrap items-center gap-x-5"><Link href={`/art/${s.id}/`} className="inline-flex min-h-11 items-center font-semibold underline">Steckbrief</Link>
            {img && <FlagPhoto key={q.key} speciesId={s.id} image={img} />}</p>
        </div>}
    </div>);
}

/** Die verwechselte Art mit ihren eigenen Merkmalen, direkt unter der richtigen. */
function Compare({ s, other, wrong }: { s: Species; other: Species; wrong: boolean }) {
  const img = other.media.primaryImage;
  const diff = (s.identification.confusionSpecies.find((c) => c.speciesId === other.id) ?? other.identification.confusionSpecies.find((c) => c.speciesId === s.id))?.distinctionCriteria;
  return (
    <section className="card -mx-4 space-y-2 border-x-0 py-3 sm:mx-0 sm:border-x">
      <div className="px-4"><p className="text-sm text-soft">{wrong ? "Deine Antwort war" : "Das andere Foto war"}</p>
        <h2 className="font-display text-2xl">{other.names.german} <span className="latin text-base font-normal text-soft" style={{ fontStretch: "100%" }}>{other.names.scientific}</span></h2>
        {diff && <p className="mt-1 text-[15px] leading-snug">{diff}</p>}</div>
      {img && <MarkedPhoto src={img.url} alt={other.names.german} spots={spotsFor(other, img)} maxSvh={30} />}
    </section>);
}

/** Eintippen nur, wo ein Artname gefragt ist; beim Doppelgänger-Paar verrät die Frage die Namen ohnehin. */
const canTypeFor = (step: Step) => step.q.answerType === "species" && step.kind !== "contrast";

function TypedAnswer({ onSubmit }: { onSubmit: (t: string) => void }) {
  const [v, setV] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(v); }} className="space-y-2">
      <label className="sr-only" htmlFor="typed-answer">Artname</label>
      <div className="flex gap-2">
        <input id="typed-answer" value={v} onChange={(e) => setV(e.target.value)} placeholder="Deutscher oder wissenschaftlicher Name"
          autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} enterKeyHint="done"
          className="card min-h-12 w-full flex-1 border border-line bg-surface px-3 text-base outline-none focus:border-accent" />
        <button type="submit" disabled={!v.trim()} className="btn btn-accent shrink-0 disabled:opacity-50">Prüfen</button>
      </div>
    </form>);
}

/** Eigene Eselsbrücke – Selbstformuliertes bleibt besser hängen. */
function OwnMnemonic({ s }: { s: Species }) {
  const [open, setOpen] = useState(false); const [text, setText] = useState(""); const [saved, setSaved] = useState(false);
  if (saved) return <p className="flex items-center gap-2 text-sm text-soft"><Check size={16} strokeWidth={1.5} aria-hidden />Eselsbrücke gespeichert, steht im Steckbrief</p>;
  if (!open) return <button onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center gap-2 text-sm text-soft underline"><PenLine size={16} strokeWidth={1.5} aria-hidden />Eigene Eselsbrücke notieren</button>;
  const save = async () => { if (!text.trim()) return; await getDB().notes.put({ id: crypto.randomUUID(), speciesId: s.id, kind: "mnemonic", text: text.trim(), date: Date.now() }); setSaved(true); };
  return <div className="flex gap-2"><input autoFocus value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") void save(); }}
    placeholder="Wie merkst du sie dir?" className="min-h-11 min-w-0 flex-1 border border-line bg-bg px-3 text-sm" />
    <button onClick={() => void save()} className="btn">Speichern</button></div>;
}

function Summary({ log, prog, practice, onExit, onAgain }: { log: SessionCtx["log"]; prog: ReadonlyMap<string, Progress>; practice: boolean; onExit: () => void; onAgain: () => void }) {
  const uniq = (ids: string[]) => [...new Set(ids)].map((id) => SPECIES_BY_ID.get(id)!).filter(Boolean);
  const fresh = uniq(log.filter((l) => l.kind === "pretest" && !l.correct).map((l) => l.id));
  const knew = uniq(log.filter((l) => l.kind === "pretest" && l.correct).map((l) => l.id));
  const tricky = uniq(log.filter((l) => l.kind !== "pretest" && !l.correct).map((l) => l.id)).filter((s) => !fresh.includes(s));
  const repeated = uniq(log.filter((l) => l.kind === "review" || l.kind === "contrast").map((l) => l.id));
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="pt-2"><h1 className="font-display text-4xl">{log.filter((l) => l.correct).length} von {log.length} richtig</h1>
        <p className="mt-1 text-soft">{prog.size} Arten in deiner Sammlung{repeated.length ? ` · ${repeated.length} aufgefrischt` : ""}</p></div>
      {fresh.length > 0 && <section className="card p-4"><h3 className="font-display text-xl">Neu dazugekommen</h3>
        <SpList list={fresh} />
        <p className="mt-2 text-xs text-soft">Kommen in den nächsten Tagen wieder.</p></section>}
      {knew.length > 0 && <section className="card p-4"><h3 className="font-display text-xl">Kanntest du schon</h3><SpList list={knew} /></section>}
      {tricky.length > 0 && <section className="card p-4"><h3 className="font-display text-xl">Noch unsicher</h3>
        <SpList list={tricky} /></section>}
      <button onClick={onAgain} className="btn btn-accent min-h-14 w-full text-lg">{practice ? "Weiter üben" : "Noch eine Runde"}</button>
      <button onClick={onExit} className="btn min-h-12 w-full">Fertig</button>
    </div>);
}

function SpList({ list }: { list: Species[] }) {
  return <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">{list.map((s) => <li key={s.id}><Link href={`/art/${s.id}/`} className="flex min-h-12 min-w-0 items-center gap-2">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {s.media.primaryImage && <img src={s.media.primaryImage.thumbnailUrl ?? s.media.primaryImage.url} alt="" style={focusStyle(s.media.primaryImage)} className="h-12 w-12 shrink-0 object-cover" />}
    <span lang="de" className="min-w-0 hyphens-auto text-[15px] leading-tight">{s.names.german}</span></Link></li>)}</ul>;
}
