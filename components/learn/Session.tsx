"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ALL_SPECIES } from "@/lib/species";
import { getDB } from "@/lib/db";
import { audioSrc } from "@/lib/media";
import { masteryLevel } from "@/lib/srs";
import { MODE_INFO, mulberry } from "@/lib/quiz";
import { TAXA_DE } from "@/lib/taxa-de";
import type { QuizAnswer, Species } from "@/lib/types";
import { applyAnswer, focusPool, nextStep, relativeText, type FocusId, type LearnState, type SessionCtx, type Step } from "@/lib/learn";

const BY_ID = new Map(ALL_SPECIES.map((s) => [s.id, s]));
export const ROUND = 12;
const KIND: Record<Step["kind"], { label: string; icon: string }> = {
  discover: { label: "Neue Art", icon: "✨" }, recall: { label: "Festigen", icon: "🧠" },
  review: { label: "Wiederholen", icon: "🔁" }, contrast: { label: "Doppelgänger", icon: "⚖️" },
};
const btn = "mono min-h-12 border px-4 text-sm";

/** Eine adaptive Lernrunde (~12 Aufgaben). Jede Aufgabe wird erst nach der vorigen Antwort bestimmt. */
export function Session({ focus, onExit, onAgain }: { focus: FocusId; onExit: () => void; onAgain: () => void }) {
  const ctx = useRef<SessionCtx | null>(null);
  const [step, setStep] = useState<Step | null | undefined>(undefined);
  const [chosen, setChosen] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(true);
  const t0 = useRef(0); const sid = useRef(crypto.randomUUID()); const started = useRef(Date.now());
  const answers = useRef<QuizAnswer[]>([]);

  const advance = useCallback(() => {
    const c = ctx.current!; c.now = Date.now();
    const st = c.log.length >= ROUND ? null : nextStep(c) ?? null;
    setStep(st); setChosen(null); setZoomed(true); t0.current = Date.now(); scrollTo(0, 0);
  }, []);

  useEffect(() => {
    void getDB().learn.toArray().then((ls) => {
      const states = new Map(ls.map((l) => [l.speciesId, l]));
      const now = Date.now();
      ctx.current = { all: ALL_SPECIES, pool: focusPool(ALL_SPECIES, focus, states, new Date(now).getMonth() + 1), states, now, rng: mulberry(now % 1e9), log: [] };
      advance();
    });
  }, [focus, advance]);

  const answer = async (id: string) => {
    if (!step || chosen) return;
    const c = ctx.current!; const correct = id === step.q.correctId; const ms = Date.now() - t0.current; const now = Date.now();
    setChosen(id);
    const next: LearnState = applyAnswer(c.states.get(step.species.id), step.species.id, step.kind, correct, ms, now);
    c.states.set(next.speciesId, next); c.log.push({ id: step.species.id, kind: step.kind, correct });
    const db = getDB(); await db.learn.put(next);
    if (step.kind !== "discover") {
      const m = await db.mastery.get(next.speciesId);
      await db.mastery.put({ speciesId: next.speciesId, level: Math.max(m?.level ?? 0, masteryLevel(next.fsrs)) as 0 | 1 | 2 | 3 | 4, updatedAt: now });
      answers.current.push({ speciesId: step.species.id, given: id, correct, modality: MODE_INFO[step.q.mode].modality, ms });
      await db.sessions.put({ id: sid.current, mode: "Lernrunde", startedAt: started.current, answers: answers.current });
    }
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!step) return;
      if (chosen && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); advance(); }
      else if (!chosen && "123".includes(e.key)) { const o = step.q.options[+e.key - 1]; if (o) void answer(o.id); }
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  });

  if (step === undefined) return <p className="mono text-sm">Lade …</p>;
  if (step === null) return <Summary log={ctx.current!.log} states={ctx.current!.states} onExit={onExit} onAgain={onAgain} />;
  const c = ctx.current!; const s = step.species; const q = step.q; const k = KIND[step.kind];
  const correct = chosen === q.correctId;

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <header className="flex items-center justify-between gap-3">
        <button onClick={onExit} className="mono min-h-11 shrink-0 text-xs underline">✕ Beenden</button>
        <div className="h-1.5 flex-1 bg-line" role="progressbar" aria-valuenow={c.log.length} aria-valuemax={ROUND}><div className="h-full bg-accent transition-all" style={{ width: `${(c.log.length / ROUND) * 100}%` }} /></div>
        <span className="mono shrink-0 text-xs text-soft">{Math.min(c.log.length + (chosen ? 0 : 1), ROUND)}/{ROUND}</span>
      </header>
      <p className="mono text-xs text-accent">{k.icon} {k.label.toUpperCase()}</p>
      <h2 className="font-display text-2xl leading-tight text-primary">{q.prompt.text}</h2>

      {q.prompt.image && (
        <div className="card relative aspect-[4/3] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={q.prompt.image.url} alt="" className="h-full w-full object-cover transition-transform duration-500"
            style={q.mode === "zoom" && zoomed && !chosen ? { transform: "scale(3)", transformOrigin: "45% 45%" } : undefined} />
          {q.mode === "zoom" && zoomed && !chosen && <button onClick={() => setZoomed(false)} className="mono absolute bottom-2 right-2 min-h-11 bg-surface/90 px-3 text-xs">Ganzes Bild</button>}
        </div>)}
      {q.prompt.audioUrl && <audio key={q.key} src={audioSrc(q.prompt.audioUrl)} controls autoPlay className="w-full" />}
      {q.prompt.lines && <ul className="card space-y-1 p-4 text-sm">{q.prompt.lines.map((l, i) => <li key={i}>· {l}</li>)}</ul>}
      {q.prompt.hints && <ul className="card space-y-1 p-4 text-sm">{q.prompt.hints.slice(0, 3).map((h, i) => <li key={i}><span className="mono text-accent">{i + 1} · </span>{h}</li>)}</ul>}

      <ul className="grid gap-2">{q.options.map((o, i) => {
        const isRight = o.id === q.correctId, isChosen = o.id === chosen;
        const style = !chosen ? "border-line hover:border-accent" : isRight ? "border-[color:var(--rlok)] bg-[color:var(--rlok)]/10" : isChosen ? "border-[color:var(--rl1)] bg-[color:var(--rl1)]/10" : "border-line opacity-50";
        return <li key={o.id + i}><button disabled={!!chosen} onClick={() => void answer(o.id)} className={`card flex min-h-14 w-full items-start gap-3 border p-3 text-left ${style}`}>
          <span className="mono hidden text-xs text-soft md:inline">{i + 1}</span>
          <span><span className={q.answerType === "species" ? "font-display text-lg" : "text-sm"}>{o.label}</span>{o.sub && <span className="latin block text-sm text-soft">{o.sub}</span>}</span>
          {chosen && isRight && <span className="ml-auto" aria-label="richtig">✓</span>}{chosen && isChosen && !isRight && <span className="ml-auto" aria-label="falsch">✗</span>}</button></li>; })}</ul>

      {chosen && (step.kind === "discover" ? <Reveal step={step} guessedRight={correct} /> : <Feedback s={s} correct={correct} chosen={chosen} explanation={q.explanation} />)}
      {chosen && <button autoFocus onClick={advance} className={`${btn} sticky bottom-20 w-full border-accent bg-bg text-accent md:bottom-4`}>Weiter →</button>}
    </div>
  );
}

function Reveal({ step, guessedRight }: { step: Extract<Step, { kind: "discover" }>; guessedRight: boolean }) {
  const s = step.species;
  return (
    <div className="card space-y-3 border-accent p-4" role="status">
      <p className="text-sm">{guessedRight ? "👀 Gut beobachtet!" : "Nicht ganz – aber jetzt weißt du, worauf du achten musst."}</p>
      <div><p className="mono text-[11px] text-soft">DAS IST</p>
        <p className="font-display text-3xl text-primary">{s.names.german}</p>
        <p className="latin text-soft">{s.names.scientific} · {TAXA_DE[s.taxonomy.family] ?? s.taxonomy.family}</p></div>
      {step.relative && <p className="border-l-4 border-primary pl-3 text-sm">🔗 {relativeText(step.relative, s)}</p>}
      <ul className="space-y-1 text-sm">{s.identification.keyDiagnosticTraits.slice(0, 3).map((t) => <li key={t}>• {t}</li>)}</ul>
      {s.learningMeta.mnemonicTip && <p className="border-l-4 border-accent pl-3 text-sm">💡 {s.learningMeta.mnemonicTip}</p>}
      {s.audio?.songUrl && <audio controls preload="none" src={audioSrc(s.audio.songUrl)} className="w-full" />}
      <p className="text-xs text-soft">Gleich fragen wir dich danach – merk sie dir!</p>
    </div>
  );
}

function Feedback({ s, correct, chosen, explanation }: { s: Species; correct: boolean; chosen: string; explanation: string }) {
  const wrongSp = !correct ? BY_ID.get(chosen) : undefined;
  const diff = wrongSp && (s.identification.confusionSpecies.find((c) => c.speciesId === wrongSp.id) ?? wrongSp.identification.confusionSpecies.find((c) => c.speciesId === s.id));
  return (
    <div className="card space-y-2 p-4" role="status">
      <p className="mono text-sm" style={{ color: correct ? "var(--rlok)" : "var(--rl1)" }}>{correct ? "✓ Richtig!" : "✗ Nicht ganz"}</p>
      <p className="font-display text-2xl text-primary">{s.names.german} <span className="latin text-base text-soft">{s.names.scientific}</span></p>
      {diff ? <p className="text-sm"><b>{wrongSp!.names.german} oder {s.names.german}?</b> {diff.distinctionCriteria}</p> : <p className="text-sm">{explanation}</p>}
      {!correct && s.learningMeta.mnemonicTip && <p className="border-l-4 border-accent pl-3 text-sm">💡 {s.learningMeta.mnemonicTip}</p>}
      <Link href={`/art/${s.id}`} className="mono inline-block min-h-11 text-xs underline">Steckbrief ansehen</Link>
    </div>
  );
}

function Summary({ log, states, onExit, onAgain }: { log: SessionCtx["log"]; states: Map<string, LearnState>; onExit: () => void; onAgain: () => void }) {
  const qs = log.filter((l) => l.kind !== "discover"); const right = qs.filter((l) => l.correct).length;
  const fresh = useMemo(() => [...new Set(log.filter((l) => l.kind === "discover").map((l) => l.id))].map((id) => BY_ID.get(id)!), [log]);
  const tricky = [...new Set(qs.filter((l) => !l.correct).map((l) => l.id))].map((id) => BY_ID.get(id)!);
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="card p-6 text-center"><p className="text-5xl" aria-hidden>{qs.length && right / qs.length >= 0.8 ? "🌟" : "🌱"}</p>
        <p className="font-display mt-2 text-3xl text-primary">Runde geschafft!</p>
        <p className="mono text-sm text-soft">{right} von {qs.length} richtig · {states.size} Arten in deiner Sammlung</p></div>
      {fresh.length > 0 && <section className="card p-4"><h3 className="font-display text-xl">Neu kennengelernt</h3>
        <ul className="mt-2 grid grid-cols-2 gap-2">{fresh.map((s) => <li key={s.id}><Link href={`/art/${s.id}`} className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.media.primaryImage && <img src={s.media.primaryImage.thumbnailUrl ?? s.media.primaryImage.url} alt="" className="h-12 w-12 shrink-0 object-cover" />}
          <span className="text-sm leading-tight">{s.names.german}</span></Link></li>)}</ul>
        <p className="mt-2 text-xs text-soft">Sie kommen in den nächsten Tagen zur Wiederholung – genau dann, wenn du sie sonst vergessen würdest.</p></section>}
      {tricky.length > 0 && <section className="card p-4"><h3 className="font-display text-xl">Knifflig waren</h3>
        <p className="mt-1 text-sm">{tricky.map((s, i) => <span key={s.id}>{i ? ", " : ""}<Link href={`/art/${s.id}`} className="underline">{s.names.german}</Link></span>)}</p>
        <p className="mt-1 text-xs text-soft">Die kommen bald wieder dran.</p></section>}
      <button onClick={onAgain} className={`${btn} w-full border-accent bg-accent text-bg`}>Noch eine Runde</button>
      <button onClick={onExit} className={`${btn} w-full border-line`}>Fertig</button>
    </div>
  );
}
