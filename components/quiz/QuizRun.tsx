"use client";
import { audioSrc } from "@/lib/media";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getDB } from "@/lib/db";
import { ALL_SPECIES } from "@/lib/species";
import type { QuizAnswer, Species } from "@/lib/types";
import { MODE_INFO, mulberry, nextQuestion, fuzzyMatch, statsFrom, type QMode, type Question } from "@/lib/quiz";

export type AnswerForm = "mc" | "free" | "self";
export interface QuizConfig { modes: QMode[]; pool: Species[]; length: number; form: AnswerForm; title: string; passMark?: number }
export interface QuizResult { right: number; total: number; passed?: boolean }

const BY_ID = new Map(ALL_SPECIES.map((s) => [s.id, s]));

/** Führt eine Quiz-Sitzung aus: adaptiv, gemischte Modalitäten, drei Antwortformen. */
export function QuizRun({ cfg, onExit }: { cfg: QuizConfig; onExit: (r?: QuizResult) => void }) {
  const rng = useMemo(() => mulberry(Date.now() % 1e9), []);
  const stats = useRef(statsFrom([]));
  const [history, setHistory] = useState<QuizAnswer[]>([]);
  const [q, setQ] = useState<Question | undefined>();
  const [answered, setAnswered] = useState<{ id: string; correct: boolean; close?: boolean } | null>(null);
  const [score, setScore] = useState(0);
  const [hintN, setHintN] = useState(1);
  const [zoom, setZoom] = useState(6);
  const [text, setText] = useState("");
  const [revealed, setRevealed] = useState(false);
  const t0 = useRef(Date.now());
  const sessionId = useRef(crypto.randomUUID()); const started = useRef(Date.now());
  const recent = useRef<string[]>([]);

  useEffect(() => { void getDB().sessions.toArray().then((ss) => { stats.current = statsFrom(ss.flatMap((s) => s.answers)); next(); }); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const next = useCallback(() => {
    const nq = nextQuestion(cfg.pool, cfg.modes, stats.current, recent.current, rng);
    recent.current = [...recent.current, ...(nq ? [nq.speciesId] : [])].slice(-Math.min(8, Math.floor(cfg.pool.length / 2)));
    setQ(nq); setAnswered(null); setHintN(1); setZoom(6); setText(""); setRevealed(false); t0.current = Date.now();
  }, [cfg, rng]);

  const finish = async (given: string, correct: boolean, close = false) => {
    if (!q || answered) return;
    const a: QuizAnswer = { speciesId: q.speciesId, given, correct, modality: MODE_INFO[q.mode].modality, ms: Date.now() - t0.current };
    const h = [...history, a]; setHistory(h); setAnswered({ id: given, correct, close });
    const st = stats.current.get(q.speciesId) ?? { seen: 0, wrong: 0, lastModes: [] }; st.seen++; if (!correct) st.wrong++; stats.current.set(q.speciesId, st);
    const bonus = q.mode === "hints" ? 6 - hintN : q.mode === "zoom" ? Math.max(1, zoom - 1) : 1;
    if (correct) setScore((s) => s + bonus);
    await getDB().sessions.put({ id: sessionId.current, mode: cfg.title, startedAt: started.current, answers: h });
    if (correct) { const m = await getDB().mastery.get(q.speciesId); if (!m || m.level < 1) await getDB().mastery.put({ speciesId: q.speciesId, level: 1, updatedAt: Date.now() }); }
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (answered && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); next(); }
      if (!answered && q && cfg.form === "mc" && "1234".includes(e.key)) { const o = q.options[+e.key - 1]; if (o) void finish(o.id, o.id === q.correctId); }
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  });

  const done = history.length >= cfg.length || !q;
  if (done) return <Summary answers={history} score={score} onExit={onExit} pass={cfg.passMark} />;
  const sp = BY_ID.get(q.speciesId)!;
  const form = q.answerType === "option" || q.mode === "doppel" ? "mc" : cfg.form;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <header className="mono flex items-center justify-between text-xs">
        <button onClick={() => onExit()} className="min-h-11 shrink-0 whitespace-nowrap underline">← Beenden</button>
        <span className="text-right text-soft">{MODE_INFO[q.mode].label} · Frage {history.length + 1}/{cfg.length} · <span className="text-accent">{score} Pkt.</span></span>
      </header>
      <div className="h-1 bg-line"><div className="h-full bg-accent transition-all" style={{ width: `${(history.length / cfg.length) * 100}%` }} /></div>
      <h2 className="font-display text-2xl text-primary">{q.prompt.text}</h2>

      {q.prompt.image && (
        <div className="card relative aspect-[3/2] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={q.prompt.image.url} alt="Präparat" className="h-full w-full object-cover transition-transform duration-500"
            style={q.mode === "zoom" && !answered ? { transform: `scale(${zoom})`, transformOrigin: `${30 + (q.key.length * 7) % 40}% ${35 + (q.key.length * 13) % 30}%` } : undefined} />
          {q.mode === "zoom" && !answered && zoom > 1 && <button onClick={() => setZoom((z) => Math.max(1, z - 1.5))} className="mono absolute bottom-2 right-2 min-h-11 bg-surface/90 px-3 text-xs">Herauszoomen ({zoom.toFixed(1)}×)</button>}
        </div>
      )}
      {q.prompt.audioUrl && <audio src={audioSrc(q.prompt.audioUrl)} controls autoPlay className="w-full" />}
      {q.prompt.lines && <ul className="card space-y-1 p-4 text-sm">{q.prompt.lines.map((l, i) => <li key={i}>· {l}</li>)}</ul>}
      {q.prompt.hints && (
        <div className="card space-y-2 p-4">
          {q.prompt.hints.slice(0, answered ? 5 : hintN).map((h, i) => <p key={i} className="text-sm"><span className="mono text-accent">Hinweis {i + 1} · </span>{h}</p>)}
          {!answered && hintN < 5 && <button onClick={() => setHintN((n) => n + 1)} className="mono min-h-11 text-xs underline">Nächster Hinweis (−1 Pkt.)</button>}
        </div>
      )}

      {!answered && form === "mc" && (
        <ul className="grid gap-2 sm:grid-cols-2">{q.options.map((o, i) => (
          <li key={o.id}><button onClick={() => void finish(o.id, o.id === q.correctId)} className="card flex min-h-14 w-full items-start gap-3 p-3 text-left hover:border-accent">
            <span className="mono hidden text-xs text-soft md:inline">{i + 1}</span>
            <span><span className={q.answerType === "species" ? "font-display text-lg" : "text-sm"}>{o.label}</span>{o.sub && <span className="latin block text-sm text-soft">{o.sub}</span>}</span></button></li>))}</ul>
      )}
      {!answered && form === "free" && (
        <form onSubmit={(e) => { e.preventDefault(); const m = fuzzyMatch(text, sp); void finish(m ? sp.id : `frei:${text}`, !!m, m === "close"); }} className="flex gap-2">
          <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Deutscher oder wissenschaftlicher Name" aria-label="Antwort"
            autoCapitalize="off" autoCorrect="off" spellCheck={false} className="min-h-12 flex-1 border border-line bg-surface px-3 text-base" />
          <button className="mono min-h-12 border border-accent px-4 text-xs text-accent">Prüfen</button>
        </form>
      )}
      {!answered && form === "self" && (!revealed
        ? <button onClick={() => setRevealed(true)} className="mono min-h-12 w-full border border-accent text-sm text-accent">Lösung zeigen</button>
        : <div className="space-y-2"><p className="font-display text-2xl">{sp.names.german} <span className="latin text-base text-soft">{sp.names.scientific}</span></p>
            <div className="grid grid-cols-2 gap-2"><button onClick={() => void finish("self:no", false)} className="mono min-h-12 border border-line text-xs" style={{ color: "var(--rl1)" }}>Nicht gewusst</button>
              <button onClick={() => void finish(sp.id, true)} className="mono min-h-12 border border-line text-xs" style={{ color: "var(--rlok)" }}>Gewusst</button></div></div>)}

      {answered && (
        <div className="card space-y-2 p-4" role="status">
          <p className="mono text-sm" style={{ color: answered.correct ? "var(--rlok)" : "var(--rl1)" }}>
            {answered.correct ? (answered.close ? "✓ Richtig (kleiner Schreibfehler)" : "✓ Richtig") : "✗ Leider falsch"}</p>
          <p className="font-display text-2xl text-primary">{sp.names.german} <span className="latin text-base text-soft">{sp.names.scientific}</span></p>
          {q.answerType === "option" && <p className="text-sm"><b>Lösung:</b> {q.options.find((o) => o.id === q.correctId)?.label}</p>}
          <p className="text-sm">{q.explanation}</p>
          <button autoFocus onClick={next} className="mono min-h-12 w-full border border-accent text-sm text-accent">Weiter <span className="hidden md:inline">[Enter]</span></button>
        </div>
      )}
    </div>
  );
}

function Summary({ answers, score, onExit, pass }: { answers: QuizAnswer[]; score: number; onExit: (r?: QuizResult) => void; pass?: number }) {
  const right = answers.filter((a) => a.correct).length;
  const passed = pass == null ? undefined : answers.length > 0 && right / answers.length >= pass;
  const wrong = answers.filter((a) => !a.correct);
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="card p-6 text-center"><p className="stamp">Protokoll abgeschlossen</p>
        <p className="font-display mt-3 text-5xl text-primary">{answers.length ? Math.round((right / answers.length) * 100) : 0} %</p>
        <p className="mono text-sm text-soft">{right} von {answers.length} richtig · {score} Punkte</p>
        {passed != null && <p className="mt-3 font-display text-xl" style={{ color: passed ? "var(--rlok)" : "var(--rl1)" }}>{passed ? "✓ Bestanden!" : `Noch nicht ganz – ${Math.round(pass! * 100)} % sind nötig.`}</p>}</div>
      {wrong.length > 0 && <div className="card p-4"><h3 className="font-display text-xl">Zum Wiederholen</h3>
        <ul className="mt-2 space-y-1 text-sm">{[...new Set(wrong.map((w) => w.speciesId))].map((id) => { const s = BY_ID.get(id); const g = wrong.find((w) => w.speciesId === id)!.given;
          return <li key={id}><Link href={`/art/${id}`} className="underline decoration-accent">{s?.names.german}</Link>{BY_ID.get(g) ? <span className="text-soft"> – verwechselt mit {BY_ID.get(g)!.names.german}</span> : null}</li>; })}</ul></div>}
      <button onClick={() => onExit({ right, total: answers.length, passed })} className="mono min-h-12 w-full border border-accent text-sm text-accent">{passed == null ? "Zur Übersicht" : "Weiter"}</button>
    </div>
  );
}
