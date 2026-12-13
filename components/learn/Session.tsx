"use client";
import Link from "next/link";
import { Check, X, Lightbulb, Link2, PenLine, Keyboard, MousePointerClick, CircleHelp, Brain, Repeat, Scale, Target, Leaf, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ALL_SPECIES, SPECIES_BY_ID } from "@/lib/species";
import { getDB } from "@/lib/db";
import { audioSrc } from "@/lib/media";
import { mulberry, revealImage } from "@/lib/quiz";
import { matchTyped } from "@/lib/answer";
import { FlagPhoto } from "./FlagPhoto";
import { TAXA_DE } from "@/lib/taxa-de";
import { currentMonth } from "@/lib/format";
import { compareHref, exploreHref } from "@/lib/routes";
import { introduce, recordAnswer, type Progress } from "@/lib/progress";
import { loadProgress, saveProgress } from "@/lib/hooks/useProgress";
import type { Species } from "@/lib/types";
import { DONT_KNOW, focusPool, nextStep, relativeText, type FocusId, type SessionCtx, type Step } from "@/lib/learn";

export const ROUND = 12;
/** Gespeicherte Vorliebe: Artnamen eintippen statt auswählen. */
const TYPE_KEY = "nk-eintippen";
const KIND: Record<Step["kind"], { label: string; icon: LucideIcon }> = {
  pretest: { label: "Kennst du die?", icon: CircleHelp }, recall: { label: "Festigen", icon: Brain },
  review: { label: "Wiederholen", icon: Repeat }, contrast: { label: "Doppelgänger", icon: Scale }, practice: { label: "Üben", icon: Target },
};

/** Eine adaptive Lernrunde. Jede Aufgabe wird erst nach der vorigen Antwort bestimmt. */
export function Session({ focus, practice = false, onExit, onAgain }: { focus: FocusId; practice?: boolean; onExit: () => void; onAgain: () => void }) {
  const ctx = useRef<(SessionCtx & { prog: Map<string, Progress>; graded: Set<string> }) | null>(null);
  const [step, setStep] = useState<Step | null | undefined>(undefined);
  const [chosen, setChosen] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(true);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState<{ text: string; exact: boolean } | null>(null);
  useEffect(() => { setTyping(localStorage.getItem(TYPE_KEY) === "1"); }, []);
  const toggleTyping = () => { const next = !typing; setTyping(next); localStorage.setItem(TYPE_KEY, next ? "1" : "0"); };
  const fb = useRef<HTMLDivElement>(null);

  const advance = useCallback(() => {
    const c = ctx.current!; c.now = Date.now();
    setStep(nextStep(c) ?? null); setChosen(null); setTyped(null); setZoomed(true); scrollTo(0, 0);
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
  useEffect(() => { if (chosen) fb.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [chosen]);

  const answer = (id: string) => {
    if (!step || chosen) return;
    const c = ctx.current!; const s = step.species; const correct = id === step.q.correctId; const now = Date.now();
    setChosen(id);
    c.log.push({ id: s.id, kind: step.kind, correct, given: id, mode: step.q.mode });
    let p: Progress;
    if (step.kind === "pretest") p = correct ? recordAnswer(c.prog.get(s.id), { speciesId: s.id, mode: step.q.mode, correct, now, knewIt: true }) : introduce(s.id, now);
    else {
      // Nur die erste Abfrage je Art und Runde zählt für die Planung – Wiederholungen in derselben Runde sagen wenig über das Gedächtnis.
      const graded = !c.graded.has(s.id);
      p = recordAnswer(c.prog.get(s.id), { speciesId: s.id, mode: step.q.mode, correct, now, graded });
    }
    c.graded.add(s.id); c.prog.set(s.id, p);
    void saveProgress(p, id === DONT_KNOW ? undefined : { speciesId: s.id, given: id, correct, mode: step.q.mode, at: now });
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
      if (!chosen && typing && canTypeFor(step)) return; // Antwortknöpfe sind im Tippmodus ausgeblendet
      if (chosen && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); advance(); }
      else if (!chosen && "1234".includes(e.key)) { const o = step.q.options[+e.key - 1]; if (o) answer(o.id); }
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  });

  if (step === undefined) return <p className="mono text-sm">Lade …</p>;
  const c = ctx.current!;
  if (step === null) return <Summary log={c.log} prog={c.prog} practice={practice} onExit={onExit} onAgain={onAgain} />;
  const q = step.q; const k = KIND[step.kind]; const correct = chosen === q.correctId;
  const done = c.log.length - (chosen ? 1 : 0);
  const canType = canTypeFor(step);
  const typeMode = typing && canType;
  const dontKnow = q.options.some((o) => o.id === DONT_KNOW);

  return (
    <div className="mx-auto max-w-xl space-y-4 pb-6">
      <header className="flex items-center justify-between gap-3">
        <button onClick={onExit} className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm text-soft"><X size={16} strokeWidth={1.5} aria-hidden />Beenden</button>
        <div className="h-1.5 flex-1 bg-line" role="progressbar" aria-valuenow={done} aria-valuemax={ROUND}><div className="h-full origin-left bg-accent transition-transform duration-300" style={{ transform: `scaleX(${c.log.length / ROUND})` }} /></div>
        <span className="mono shrink-0 text-xs text-soft">{Math.min(done + 1, ROUND)}/{ROUND}</span>
      </header>
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-soft"><k.icon size={16} strokeWidth={1.5} aria-hidden />{k.label}</p>
        {canType && !chosen && <button onClick={toggleTyping} aria-pressed={typing} className="inline-flex min-h-11 items-center gap-1.5 text-sm text-soft underline-offset-4 hover:underline">
          {typing ? <><MousePointerClick size={16} strokeWidth={1.5} aria-hidden />Auswählen</> : <><Keyboard size={16} strokeWidth={1.5} aria-hidden />Eintippen</>}</button>}
      </div>
      <h2 className="font-display text-2xl leading-tight text-primary">{q.prompt.text}</h2>

      {q.prompt.image && (
        <div className="card relative aspect-[4/3] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={q.prompt.image.url} alt="" className="h-full w-full object-cover transition-transform duration-500"
            style={q.mode === "zoom" && zoomed && !chosen ? { transform: "scale(3)", transformOrigin: "45% 45%" } : undefined} />
          {q.mode === "zoom" && zoomed && !chosen && <button onClick={() => setZoomed(false)} className="mono absolute bottom-2 right-2 min-h-11 bg-surface/90 px-3 text-xs">Ganzes Bild</button>}
        </div>)}
      {q.prompt.image && chosen && <FlagPhoto key={q.key} speciesId={step.species.id} image={q.prompt.image} />}
      {q.prompt.audioUrl && <audio key={q.key} src={audioSrc(q.prompt.audioUrl)} controls autoPlay className="w-full" />}
      {q.prompt.lines && <ul className="card space-y-1 p-4 text-sm">{q.prompt.lines.map((l, i) => <li key={i}>· {l}</li>)}</ul>}
      {q.prompt.hints && <ul className="card space-y-1 p-4 text-sm">{q.prompt.hints.map((h, i) => <li key={i}><span className="mono text-accent">{i + 1} · </span>{h}</li>)}</ul>}

      {typeMode && !chosen && <TypedAnswer key={q.key} onSubmit={submitTyped} onDontKnow={dontKnow ? () => answer(DONT_KNOW) : undefined} />}
      {typeMode && chosen && typed && <p className="card border p-3 text-sm" style={{ borderColor: correct ? "var(--rlok)" : "var(--rl1)" }}>
        Deine Antwort: <b>{typed.text}</b>{correct && !typed.exact && <span className="text-soft"> · richtig geschrieben: {step.species.names.german}</span>}</p>}

      {!typeMode && <ul className="grid gap-2">{q.options.map((o, i) => {
        const isRight = o.id === q.correctId, isChosen = o.id === chosen, dk = o.id === DONT_KNOW;
        const style = !chosen ? "border-line hover:border-accent" : isRight ? "border-[color:var(--rlok)] bg-[color:var(--rlok)]/10" : isChosen && !dk ? "border-[color:var(--rl1)] bg-[color:var(--rl1)]/10" : "border-line opacity-50";
        return <li key={o.id + i}><button disabled={!!chosen} onClick={() => answer(o.id)}
          className={`card flex w-full items-start gap-3 border p-3 text-left ${dk ? "min-h-12 border-dashed" : "min-h-14"} ${style}`}>
          <span className="mono hidden text-xs text-soft md:inline">{i + 1}</span>
          <span><span className={dk ? "mono text-sm" : q.answerType === "species" ? "font-display text-lg" : "text-sm"}>{o.label}</span>{o.sub && <span className="latin block text-sm text-soft">{o.sub}</span>}</span>
          {chosen && isRight && <Check size={18} strokeWidth={1.5} className="ml-auto shrink-0" aria-label="richtig" />}{chosen && isChosen && !isRight && !dk && <X size={18} strokeWidth={1.5} className="ml-auto shrink-0" aria-label="falsch" />}</button></li>; })}</ul>}

      {chosen && <div ref={fb} className="scroll-mb-24 space-y-3">
        {step.kind === "pretest" ? <Reveal step={step} knew={correct} /> : <Feedback step={step} correct={correct} chosen={chosen} />}
        <button autoFocus onClick={advance} className="btn btn-accent w-full">{c.log.length >= ROUND ? "Zur Auswertung →" : "Weiter →"}</button>
      </div>}
    </div>
  );
}

/** Eintippen nur, wo ein Artname gefragt ist; beim Doppelgänger-Paar verrät die Frage die Namen ohnehin. */
const canTypeFor = (step: Step) => step.q.answerType === "species" && step.kind !== "contrast";

function TypedAnswer({ onSubmit, onDontKnow }: { onSubmit: (t: string) => void; onDontKnow?: () => void }) {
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
      {onDontKnow && <button type="button" onClick={onDontKnow} className="card mono min-h-12 w-full border border-dashed border-line text-sm">Weiß ich nicht</button>}
    </form>);
}

function RevealPhoto({ step }: { step: Step }) {
  const img = revealImage(step.species, step.q);
  if (!img) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <div><img src={img.url} alt={img.caption} className="aspect-[4/3] w-full rounded-lg object-cover" /><FlagPhoto key={step.q.key} speciesId={step.species.id} image={img} /></div>;
}

function Reveal({ step, knew }: { step: Step; knew: boolean }) {
  const s = step.species;
  if (knew) return (
    <div className="card space-y-1 border-[color:var(--rlok)] p-4" role="status">
      <p className="flex items-center gap-2 text-sm" style={{ color: "var(--rlok)" }}><Check size={16} strokeWidth={1.5} aria-hidden />Kennst du schon</p>
      <p className="text-sm">{s.names.german} kommt direkt in deine Sammlung – ohne Einüben. Später fragen wir sie zur Sicherheit noch mal ab.</p>
    </div>);
  return (
    <div className="card space-y-3 border-accent p-4" role="status">
      <RevealPhoto step={step} />
      <div><p className="text-sm text-soft">Das ist</p>
        <p className="font-display text-3xl text-primary">{s.names.german}</p>
        <p className="latin text-soft">{s.names.scientific} · {TAXA_DE[s.taxonomy.family] ?? s.taxonomy.family}</p></div>
      {step.relative && <p className="flex gap-2 border-l-2 border-primary pl-3 text-sm"><Link2 size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-soft" aria-hidden /><span>{relativeText(step.relative, s)}</span></p>}
      <div><p className="text-sm text-soft">Woran du sie erkennst</p>
        <ul className="space-y-1 text-sm">{s.identification.keyDiagnosticTraits.slice(0, 3).map((t) => <li key={t}>• {t}</li>)}</ul></div>
      {s.learningMeta.mnemonicTip && <p className="flex gap-2 border-l-2 border-accent pl-3 text-sm"><Lightbulb size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-soft" aria-hidden /><span>{s.learningMeta.mnemonicTip}</span></p>}
      {s.audio?.songUrl && <audio controls preload="none" src={audioSrc(s.audio.songUrl)} className="w-full" />}
      <Doppel s={s} />
      <OwnMnemonic s={s} />
      <p className="text-xs text-soft">Gleich fragen wir dich danach – mit einem anderen Bild.</p>
    </div>);
}

function Doppel({ s }: { s: Species }) {
  const c = s.identification.confusionSpecies.find((x) => x.speciesId && SPECIES_BY_ID.has(x.speciesId));
  if (!c) return null;
  return <p className="text-sm"><span className="text-soft">Nicht verwechseln mit </span><b>{c.speciesName}</b>: {c.distinctionCriteria}{" "}
    <Link href={compareHref([s.id, c.speciesId!])} className="mono whitespace-nowrap text-xs underline">vergleichen</Link></p>;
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

function Feedback({ step, correct, chosen }: { step: Step; correct: boolean; chosen: string }) {
  const s = step.species; const wrongSp = !correct ? SPECIES_BY_ID.get(chosen) : undefined;
  const diff = wrongSp && (s.identification.confusionSpecies.find((c) => c.speciesId === wrongSp.id) ?? wrongSp.identification.confusionSpecies.find((c) => c.speciesId === s.id));
  const pair = wrongSp ?? step.partner;
  return (
    <div className="card space-y-2 p-4" role="status">
      <RevealPhoto step={step} />
      <p className="flex items-center gap-2 text-sm" style={{ color: correct ? "var(--rlok)" : "var(--rl1)" }}>{correct ? <Check size={16} strokeWidth={1.5} aria-hidden /> : <X size={16} strokeWidth={1.5} aria-hidden />}{correct ? "Richtig" : "Nicht ganz"}</p>
      <p className="font-display text-2xl text-primary">{s.names.german} <span className="latin text-base text-soft">{s.names.scientific}</span></p>
      {diff ? <p className="text-sm"><b>{wrongSp!.names.german} oder {s.names.german}?</b> {diff.distinctionCriteria}</p> : step.q.explanation && <p className="text-sm">{step.q.explanation}</p>}
      {!correct && s.learningMeta.mnemonicTip && <p className="flex gap-2 border-l-2 border-accent pl-3 text-sm"><Lightbulb size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-soft" aria-hidden /><span>{s.learningMeta.mnemonicTip}</span></p>}
      {!correct && <p className="text-xs text-soft">Kommt in dieser Runde gleich noch mal.</p>}
      <p className="flex flex-wrap gap-x-4 text-xs">
        <Link href={`/art/${s.id}/`} className="mono inline-flex min-h-11 items-center underline">Steckbrief</Link>
        {pair && <Link href={compareHref([s.id, pair.id])} className="mono inline-flex min-h-11 items-center underline">vergleichen</Link>}
        <Link href={exploreHref("family", s.taxonomy.family)} className="mono inline-flex min-h-11 items-center underline">Verwandte</Link>
      </p>
    </div>);
}

function Summary({ log, prog, practice, onExit, onAgain }: { log: SessionCtx["log"]; prog: ReadonlyMap<string, Progress>; practice: boolean; onExit: () => void; onAgain: () => void }) {
  const uniq = (ids: string[]) => [...new Set(ids)].map((id) => SPECIES_BY_ID.get(id)!).filter(Boolean);
  const fresh = uniq(log.filter((l) => l.kind === "pretest" && !l.correct).map((l) => l.id));
  const knew = uniq(log.filter((l) => l.kind === "pretest" && l.correct).map((l) => l.id));
  const tricky = uniq(log.filter((l) => l.kind !== "pretest" && !l.correct).map((l) => l.id));
  const repeated = uniq(log.filter((l) => l.kind === "review" || l.kind === "contrast").map((l) => l.id));
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="card p-6 text-center"><Leaf size={32} strokeWidth={1.5} className="mx-auto text-accent" aria-hidden />
        <p className="font-display mt-2 text-3xl text-primary">Runde geschafft</p>
        <p className="text-sm text-soft">{prog.size} Arten in deiner Sammlung{repeated.length ? ` · ${repeated.length} aufgefrischt` : ""}</p></div>
      {fresh.length > 0 && <section className="card p-4"><h3 className="font-display text-xl">Neu kennengelernt</h3>
        <SpList list={fresh} />
        <p className="mt-2 text-xs text-soft">Sie kommen in den nächsten Tagen wieder – genau dann, wenn du sie sonst vergessen würdest.</p></section>}
      {knew.length > 0 && <section className="card p-4"><h3 className="font-display text-xl">Kanntest du schon</h3><SpList list={knew} /></section>}
      {tricky.length > 0 && <section className="card p-4"><h3 className="font-display text-xl">Knifflig waren</h3>
        <p className="mt-1 text-sm">{tricky.map((s, i) => <span key={s.id}>{i ? ", " : ""}<Link href={`/art/${s.id}/`} className="underline">{s.names.german}</Link></span>)}</p>
        <p className="mt-1 text-xs text-soft">Die kommen bald wieder dran.</p></section>}
      <button onClick={onAgain} className="btn btn-accent w-full">{practice ? "Weiter üben" : "Noch eine Runde"}</button>
      <button onClick={onExit} className="btn w-full">Fertig</button>
    </div>);
}

function SpList({ list }: { list: Species[] }) {
  return <ul className="mt-2 grid grid-cols-2 gap-2">{list.map((s) => <li key={s.id}><Link href={`/art/${s.id}/`} className="flex min-h-12 items-center gap-2">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {s.media.primaryImage && <img src={s.media.primaryImage.thumbnailUrl ?? s.media.primaryImage.url} alt="" className="h-12 w-12 shrink-0 object-cover" />}
    <span className="text-sm leading-tight">{s.names.german}</span></Link></li>)}</ul>;
}
