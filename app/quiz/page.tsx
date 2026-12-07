"use client";
import { useEffect, useMemo, useState } from "react";
import { ALL_SPECIES } from "@/lib/species";
import { GROUPS, type GroupId, type QuizAnswer } from "@/lib/types";
import { getDB } from "@/lib/db";
import { MODE_INFO, confusionPairs, type QMode, type Modality } from "@/lib/quiz";
import { QuizRun, type QuizConfig, type AnswerForm } from "@/components/quiz/QuizRun";
import { KeyRun, PinpointRun, LifecycleRun, TaxonomyBuilder, MorningConcert, Excursion } from "@/components/quiz/Modes";

const BY_ID = new Map(ALL_SPECIES.map((s) => [s.id, s]));
const btn = "mono min-h-11 border border-line px-3 text-xs";
const PRESETS: Array<{ id: string; title: string; desc: string; modes: QMode[] }> = [
  { id: "all", title: "Gemischtes Quiz", desc: "Von allem etwas: Fotos, Stimmen, Merkmale – der beste Einstieg", modes: ["image", "sex", "stage", "audio", "traits", "taxonomy", "legal", "doppel"] },
  { id: "img", title: "Fotos erkennen", desc: "Ganzes Tier, Männchen/Weibchen, Jungtiere und Nahaufnahmen", modes: ["image", "sex", "stage", "zoom"] },
  { id: "audio", title: "Vogelstimmen", desc: "Welcher Vogel singt da?", modes: ["audio"] },
  { id: "who", title: "Wer bin ich?", desc: "Rate die Art mit möglichst wenigen Hinweisen", modes: ["hints", "traits"] },
  { id: "doppel", title: "Doppelgänger", desc: "Arten, die leicht verwechselt werden – und wie man sie unterscheidet", modes: ["doppel", "doppelTrait"] },
  { id: "legal", title: "Naturschutz", desc: "Wie gefährdet, wie geschützt? (Rote Liste, Gesetze)", modes: ["legal"] },
  { id: "tax", title: "Verwandtschaft", desc: "Zu welcher Familie und Ordnung gehört die Art?", modes: ["taxonomy"] },
];
const SPECIAL = [
  { id: "key", title: "Bestimmungsschlüssel-Parcours", desc: "Echt dichotom schlüsseln: Froschlurche", C: KeyRun },
  { id: "pin", title: "Morphologie-Pinpoint", desc: "Merkmale auf Anatomie-Tafeln markieren", C: PinpointRun },
  { id: "life", title: "Lebenszyklus-Sequenzer", desc: "Stadien in die richtige Reihenfolge bringen", C: LifecycleRun },
  { id: "build", title: "Systematik-Baumeister", desc: "Arten Familien zuordnen", C: TaxonomyBuilder },
  { id: "concert", title: "Morgenkonzert", desc: "Mehrere Stimmen gleichzeitig heraushören", C: MorningConcert },
  { id: "exc", title: "Virtuelle Feldexkursion", desc: "6 Biotope · 10 Fundstationen · Protokoll", C: Excursion },
] as const;

export default function Quiz() {
  const [run, setRun] = useState<QuizConfig | null>(null);
  const [special, setSpecial] = useState<(typeof SPECIAL)[number] | null>(null);
  const [groups, setGroups] = useState<GroupId[]>([]);
  const [form, setForm] = useState<AnswerForm>("mc");
  const [length, setLength] = useState(15);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);

  useEffect(() => { if (!run && !special) void getDB().sessions.toArray().then((s) => setAnswers(s.flatMap((x) => x.answers))); }, [run, special]);
  const pool = useMemo(() => (groups.length ? ALL_SPECIES.filter((s) => groups.includes(s.group)) : ALL_SPECIES), [groups]);

  if (run) return <QuizRun cfg={run} onExit={() => setRun(null)} />;
  if (special) { const C = special.C; return <C onExit={() => setSpecial(null)} />; }

  const pairs = confusionPairs(answers, new Set(BY_ID.keys())).slice(0, 8);
  const cure = () => { const ids = new Set(pairs.flatMap((p) => [p.truth, p.given]));
    setRun({ title: "Doppelgänger-Kur", modes: ["image", "traits", "doppel", "doppelTrait", "audio"], pool: ALL_SPECIES.filter((s) => ids.has(s.id)), length: Math.max(8, ids.size * 2), form }); };
  return (
    <div className="space-y-8">
      <header><h1 className="font-display text-3xl text-primary md:text-4xl">Quiz</h1>
        <p className="text-sm text-soft">Einfach unten ein Quiz antippen. Arten, die du verwechselst, kommen öfter dran.</p></header>

      <section><h2 className="font-display mb-3 text-2xl text-primary">Quiz starten</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{PRESETS.map((p) => (
          <button key={p.id} onClick={() => setRun({ title: p.title, modes: p.modes, pool, length, form })} className="card min-h-24 p-4 text-left hover:border-accent">
            <span className="font-display block text-xl text-primary">{p.title}</span><span className="text-sm text-soft">{p.desc}</span></button>))}</div></section>

      <details className="card space-y-3 p-4">
        <summary className="font-display min-h-11 cursor-pointer text-xl">Einstellungen <span className="mono text-xs text-soft">· {groups.length ? `${pool.length} Arten` : "alle Arten"} · {form === "mc" ? "Antworten zur Auswahl" : form === "free" ? "Name eintippen" : "selbst bewerten"} · {length} Fragen</span></summary>
        <div className="flex flex-wrap gap-1">{(Object.keys(GROUPS) as GroupId[]).map((g) => { const on = groups.includes(g); return (
          <button key={g} aria-pressed={on} onClick={() => setGroups((x) => (on ? x.filter((y) => y !== g) : [...x, g]))} className={`${btn} ${on ? "border-accent text-accent" : ""}`}>{GROUPS[g].label}</button>); })}</div>
        <p className="mono text-[10px] text-soft">{groups.length ? `${pool.length} Arten ausgewählt` : `Alle ${ALL_SPECIES.length} Arten`}</p>
        <div className="flex flex-wrap items-center gap-2">
          {([["mc", "Antworten zur Auswahl"], ["free", "Name eintippen"], ["self", "Selbst bewerten"]] as const).map(([k, l]) => (
            <button key={k} aria-pressed={form === k} onClick={() => setForm(k)} className={`${btn} ${form === k ? "border-accent text-accent" : ""}`}>{l}</button>))}
          <label className="mono flex min-h-11 items-center gap-2 text-xs">Fragen<select value={length} onChange={(e) => setLength(+e.target.value)} className="min-h-11 border border-line bg-surface px-2">
            {[10, 15, 25, 50].map((n) => <option key={n}>{n}</option>)}</select></label>
        </div>
      </details>

      <section><h2 className="font-display mb-3 text-2xl text-primary">Besondere Übungen</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{SPECIAL.map((p) => (
          <button key={p.id} onClick={() => setSpecial(p)} className="card min-h-24 p-4 text-left hover:border-accent">
            <span className="font-display block text-xl text-primary">{p.title}</span><span className="text-sm text-soft">{p.desc}</span></button>))}</div></section>

      <Dashboard answers={answers} />

      <section className="card p-4"><h2 className="font-display text-2xl text-primary">Verwechslungs-Matrix</h2>
        {pairs.length === 0 ? <p className="text-sm text-soft">Noch keine Verwechslungen protokolliert.</p> : (<>
          <ul className="mt-2 space-y-1 text-sm">{pairs.map((p) => (
            <li key={p.truth + p.given}>Du hast <b>{BY_ID.get(p.truth)?.names.german}</b> {p.n}× für <b>{BY_ID.get(p.given)?.names.german}</b> gehalten.</li>))}</ul>
          <button onClick={cure} className={`${btn} mt-3 border-accent text-accent`}>Doppelgänger-Kur für diese Paare</button></>)}</section>
    </div>
  );
}

const MODALITIES: Array<[Modality, string]> = [["visual", "Visuell"], ["acoustic", "Akustisch"], ["text", "Merkmalstext"], ["taxonomy", "Systematik"], ["legal", "Recht"]];
const RANKS = [[0, "Novize"], [25, "Feldbeobachter"], [100, "Artenkenner Bronze"], [250, "Artenkenner Silber"], [400, "Artenkenner Gold"], [560, "Kurator"]] as const;

function Dashboard({ answers }: { answers: QuizAnswer[] }) {
  const [mastered, setMastered] = useState(0);
  useEffect(() => { void getDB().mastery.toArray().then((m) => setMastered(m.filter((x) => x.level >= 3).length)); }, [answers]);
  const rate = (f: (a: QuizAnswer) => boolean) => { const xs = answers.filter(f); return xs.length ? xs.filter((a) => a.correct).length / xs.length : 0; };
  const mod = MODALITIES.map(([m, l]) => ({ l, v: rate((a) => a.modality === m), n: answers.filter((a) => a.modality === m).length }));
  const byGroup = (Object.keys(GROUPS) as GroupId[]).map((g) => ({ g, v: rate((a) => BY_ID.get(a.speciesId)?.group === g), n: answers.filter((a) => BY_ID.get(a.speciesId)?.group === g).length })).filter((x) => x.n);
  const rank = [...RANKS].reverse().find(([n]) => mastered >= n)!; const nextRank = RANKS.find(([n]) => n > mastered);
  const c = 90, R = 70; const pt = (i: number, v: number) => { const a = (i / mod.length) * 2 * Math.PI - Math.PI / 2; return [c + R * v * Math.cos(a), c + R * v * Math.sin(a)] as const; };
  return (
    <section className="grid gap-4 md:grid-cols-[auto_1fr]">
      <div className="card p-4"><h2 className="font-display text-2xl text-primary">Kompetenz-Matrix</h2>
        <svg viewBox="0 0 180 180" className="mx-auto w-56" role="img" aria-label={`Trefferquote je Modalität: ${mod.map((m) => `${m.l} ${Math.round(m.v * 100)} %`).join(", ")}`}>
          {[0.25, 0.5, 0.75, 1].map((r) => <polygon key={r} points={mod.map((_, i) => pt(i, r).join(",")).join(" ")} fill="none" stroke="var(--line)" />)}
          <polygon points={mod.map((m, i) => pt(i, m.v).join(",")).join(" ")} fill="var(--accent)" fillOpacity=".3" stroke="var(--accent)" />
          {mod.map((m, i) => { const [x, y] = pt(i, 1.22); return <text key={m.l} x={x} y={y} fontSize="8" textAnchor="middle" fill="var(--ink-soft)" className="mono">{m.l}</text>; })}
        </svg></div>
      <div className="card space-y-3 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><span className="stamp">{rank[1]}</span>
          <span className="mono text-xs text-soft">{mastered} Arten gemeistert{nextRank ? ` · nächste Stufe „${nextRank[1]}“ ab ${nextRank[0]}` : ""}</span></div>
        {byGroup.length === 0 ? <p className="text-sm text-soft">Noch keine Quizdaten – starte eine Runde.</p> : byGroup.map((x) => (
          <div key={x.g}><div className="mono flex justify-between text-xs"><span>{GROUPS[x.g].label}</span><span className="text-soft">{Math.round(x.v * 100)} % · {x.n}</span></div>
            <div className="h-1.5 bg-line"><div className="h-full bg-accent" style={{ width: `${x.v * 100}%` }} /></div></div>))}
      </div>
    </section>
  );
}
