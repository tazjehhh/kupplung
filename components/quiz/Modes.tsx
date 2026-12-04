"use client";
import { audioSrc } from "@/lib/media";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ALL_SPECIES } from "@/lib/species";
import type { Species } from "@/lib/types";
import { KEYS, isSpecies } from "@/lib/keys";
import { PLATES } from "@/components/illustrations/Plates";
import { mulberry, shuffle, makeQuestion, availableModes, type Question } from "@/lib/quiz";
import { getDB } from "@/lib/db";

const BY_ID = new Map(ALL_SPECIES.map((s) => [s.id, s]));
const btn = "mono min-h-11 border border-line px-3 text-xs";
const Shell = ({ title, onExit, children, sub }: { title: string; sub?: string; onExit: () => void; children: React.ReactNode }) => (
  <div className="mx-auto max-w-2xl space-y-4">
    <button onClick={onExit} className="mono min-h-11 text-xs underline">← Übersicht</button>
    <h2 className="font-display text-3xl text-primary">{title}</h2>{sub && <p className="text-sm text-soft">{sub}</p>}{children}
  </div>);
const Feedback = ({ ok, children }: { ok: boolean; children: React.ReactNode }) =>
  <div role="status" className="card p-3 text-sm" style={{ borderColor: ok ? "var(--rlok)" : "var(--rl1)" }}>{children}</div>;

/* ── 6 · Dichotomer Bestimmungsschlüssel ───────────────────────────── */
export function KeyRun({ onExit }: { onExit: () => void }) {
  const key = KEYS[0]!; const steps = new Map(key.steps.map((s) => [s.id, s]));
  const targets = useMemo(() => key.steps.flatMap((s) => [s.a.to, s.b.to]).filter(isSpecies), [key]);
  const [target, setTarget] = useState(() => targets[Math.floor(Math.random() * targets.length)]!);
  const [path, setPath] = useState<Array<{ step: string; choice: "a" | "b" }>>([]);
  const [end, setEnd] = useState<string | null>(null);
  const t = BY_ID.get(target)!; const cur = steps.get(path.length ? (() => { const l = path[path.length - 1]!; return steps.get(l.step)![l.choice].to; })() : key.start);
  const choose = (c: "a" | "b") => { if (!cur) return; const to = cur[c].to; setPath((p) => [...p, { step: cur.id, choice: c }]); if (isSpecies(to)) setEnd(to); };
  const restart = () => { setTarget(targets[Math.floor(Math.random() * targets.length)]!); setPath([]); setEnd(null); };
  return (
    <Shell title="Bestimmungsschlüssel-Parcours" sub={`${key.title} · ${key.scope}`} onExit={onExit}>
      <div className="card p-3">
        <p className="mono text-[10px] text-soft">UNBEKANNTES PRÄPARAT</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {t.media.primaryImage ? <img src={t.media.primaryImage.url} alt="Unbekanntes Präparat" className="mt-1 aspect-[3/2] w-full object-cover" />
          : <ul className="mt-1 list-disc pl-5 text-sm">{t.identification.keyDiagnosticTraits.map((x) => <li key={x}>{x.replace(new RegExp(t.names.german, "gi"), "▒▒▒")}</li>)}</ul>}
        <p className="mono mt-1 text-[10px] text-soft">Länge {t.identification.measurements.lengthCm?.join("–")} cm</p>
      </div>
      <ol className="mono space-y-1 text-xs text-soft">{path.map((p) => <li key={p.step}>{p.step}{p.choice}: {steps.get(p.step)![p.choice].text}</li>)}</ol>
      {!end && cur && <div className="grid gap-2">{(["a", "b"] as const).map((c) => (
        <button key={c} onClick={() => choose(c)} className="card flex min-h-14 gap-3 p-3 text-left text-sm hover:border-accent">
          <span className="mono text-accent">{cur.id}{c}</span><span>{cur[c].text}</span><span className="mono ml-auto text-soft">→ {isSpecies(cur[c].to) ? "Art" : cur[c].to}</span></button>))}</div>}
      {end && <Feedback ok={end === target}>
        <p>{end === target ? "✓ Korrekt bestimmt: " : "✗ Ergebnis: "}<b>{BY_ID.get(end)?.names.german}</b>{end !== target && <> – richtig wäre <b>{t.names.german}</b></>}</p>
        <div className="mt-2 flex gap-2"><button onClick={restart} className={btn}>Nächstes Präparat</button>{end !== target && <button onClick={() => { setPath([]); setEnd(null); }} className={btn}>Nochmal schlüsseln</button>}</div>
      </Feedback>}
    </Shell>);
}

/* ── 7 · Morphologie-Pinpoint ──────────────────────────────────────── */
export function PinpointRun({ onExit }: { onExit: () => void }) {
  const r = useMemo(() => mulberry(Date.now() % 1e9), []);
  const draw = () => { const p = PLATES[Math.floor(r() * PLATES.length)]!; return { p, target: p.parts[Math.floor(r() * p.parts.length)]! }; };
  const [q, setQ] = useState(draw); const [mark, setMark] = useState<{ id: string; ok: boolean } | undefined>(); const [score, setScore] = useState([0, 0]);
  const C = q.p.C;
  return (
    <Shell title="Morphologie-Pinpoint" onExit={onExit} sub={`${score[0]} / ${score[1]} richtig`}>
      <p className="font-display text-2xl">Markiere: <span className="text-accent">{q.target.label}</span></p>
      <C quiz mark={mark} onPick={(id) => { if (mark) return; const ok = id === q.target.id; setMark({ id, ok }); setScore(([a = 0, b = 0]) => [a + (ok ? 1 : 0), b + 1]); }} />
      {mark && <Feedback ok={mark.ok}><p>{mark.ok ? "✓ Richtig." : `✗ Das war „${q.p.parts.find((x) => x.id === mark.id)?.label}“.`} <b>{q.target.label}</b>: {q.target.note}</p>
        <button onClick={() => { setQ(draw()); setMark(undefined); }} className={`${btn} mt-2`}>Weiter</button></Feedback>}
    </Shell>);
}

/* ── 8 · Lebenszyklus-Sequenzer ─────────────────────────────────────── */
export function LifecycleRun({ onExit }: { onExit: () => void }) {
  const pool = useMemo(() => ALL_SPECIES.filter((s) => s.identification.developmentalStages.stages.length >= 3), []);
  const pickOne = () => { const s = pool[Math.floor(Math.random() * pool.length)]!; return { s, shuffled: shuffle(s.identification.developmentalStages.stages.map((x, i) => ({ ...x, i })), Math.random) }; };
  const [q, setQ] = useState(pickOne); const [order, setOrder] = useState<number[]>([]);
  const n = q.s.identification.developmentalStages.stages.length; const done = order.length === n; const ok = done && order.every((v, i) => v === i);
  if (!pool.length) return <Shell title="Lebenszyklus-Sequenzer" onExit={onExit}><p className="text-sm text-soft">Keine Arten mit ≥ 3 Stadien vorhanden.</p></Shell>;
  return (
    <Shell title="Lebenszyklus-Sequenzer" onExit={onExit} sub="Tippe die Stadien in der richtigen Reihenfolge an.">
      <p className="font-display text-2xl">{q.s.names.german} <span className="latin text-base text-soft">{q.s.names.scientific}</span></p>
      <ol className="grid gap-2">{q.shuffled.map((st) => { const pos = order.indexOf(st.i); return (
        <li key={st.i}><button disabled={pos >= 0 || done} onClick={() => setOrder((o) => [...o, st.i])}
          className="card flex min-h-14 w-full items-center gap-3 p-3 text-left text-sm disabled:opacity-100"
          style={done ? { borderColor: order[pos] === pos ? "var(--rlok)" : "var(--rl1)" } : undefined}>
          <span className="mono grid h-8 w-8 shrink-0 place-items-center border border-line text-accent">{pos >= 0 ? pos + 1 : ""}</span>
          <span><b>{st.stageName}</b><span className="block text-soft">{st.description.slice(0, 110)}{st.description.length > 110 ? "…" : ""}</span></span></button></li>); })}</ol>
      {done && <Feedback ok={ok}><p>{ok ? "✓ Richtige Reihenfolge." : "✗ Richtig ist: " + q.s.identification.developmentalStages.stages.map((x) => x.stageName).join(" → ")}</p>
        <button onClick={() => { setQ(pickOne()); setOrder([]); }} className={`${btn} mt-2`}>Nächste Art</button></Feedback>}
      {!done && order.length > 0 && <button onClick={() => setOrder([])} className={btn}>Zurücksetzen</button>}
    </Shell>);
}

/* ── 9 · Systematik-Baumeister ─────────────────────────────────────── */
export function TaxonomyBuilder({ onExit }: { onExit: () => void }) {
  const make = () => { const fams = shuffle([...new Set(ALL_SPECIES.map((s) => s.taxonomy.family))], Math.random);
    const chosen = fams.filter((f) => ALL_SPECIES.filter((s) => s.taxonomy.family === f).length >= 2).slice(0, 3);
    const sp = shuffle(chosen.flatMap((f) => shuffle(ALL_SPECIES.filter((s) => s.taxonomy.family === f), Math.random).slice(0, 2)), Math.random);
    return { fams: chosen, sp }; };
  const [q, setQ] = useState(make); const [sel, setSel] = useState<string | null>(null); const [put, setPut] = useState<Record<string, string>>({});
  const done = Object.keys(put).length === q.sp.length; const right = q.sp.filter((s) => put[s.id] === s.taxonomy.family).length;
  return (
    <Shell title="Systematik-Baumeister" onExit={onExit} sub="Art antippen, dann die passende Familie.">
      <div className="flex flex-wrap gap-2">{q.sp.filter((s) => !put[s.id]).map((s) => (
        <button key={s.id} onClick={() => setSel(s.id)} aria-pressed={sel === s.id} className={`${btn} ${sel === s.id ? "border-accent text-accent" : ""}`}>{s.names.german}</button>))}</div>
      <div className="grid gap-2 sm:grid-cols-3">{q.fams.map((f) => (
        <button key={f} onClick={() => { if (sel) { setPut((p) => ({ ...p, [sel]: f })); setSel(null); } }} className="card min-h-28 p-3 text-left">
          <p className="mono text-xs text-accent">{f}</p>
          <ul className="mt-1 text-sm">{q.sp.filter((s) => put[s.id] === f).map((s) => <li key={s.id} style={done ? { color: s.taxonomy.family === f ? "var(--rlok)" : "var(--rl1)" } : undefined}>{s.names.german}</li>)}</ul></button>))}</div>
      {done && <Feedback ok={right === q.sp.length}><p>{right} / {q.sp.length} richtig zugeordnet.</p>
        {right < q.sp.length && <ul className="text-xs">{q.sp.filter((s) => put[s.id] !== s.taxonomy.family).map((s) => <li key={s.id}>{s.names.german} → {s.taxonomy.order} › {s.taxonomy.family}</li>)}</ul>}
        <button onClick={() => { setQ(make()); setPut({}); }} className={`${btn} mt-2`}>Neue Runde</button></Feedback>}
    </Shell>);
}

/* ── 3b · Morgenkonzert (Multi-Track Web Audio) ─────────────────────── */
export function MorningConcert({ onExit }: { onExit: () => void }) {
  const singers = useMemo(() => ALL_SPECIES.filter((s) => s.audio?.songUrl), []);
  const [round, setRound] = useState<Species[]>([]); const [guess, setGuess] = useState<string[]>([]); const [checked, setChecked] = useState(false);
  const ctx = useRef<AudioContext | null>(null); const srcs = useRef<AudioBufferSourceNode[]>([]);
  const options = useMemo(() => shuffle([...round, ...shuffle(singers.filter((s) => !round.includes(s)), Math.random).slice(0, 6 - round.length)], Math.random), [round, singers]);
  const stop = () => { srcs.current.forEach((s) => { try { s.stop(); } catch { /* bereits beendet */ } }); srcs.current = []; };
  const start = async () => {
    stop(); const n = Math.min(singers.length, 2 + Math.floor(Math.random() * 2)); const pick = shuffle(singers, Math.random).slice(0, n);
    setRound(pick); setGuess([]); setChecked(false);
    const c = (ctx.current ??= new AudioContext());
    await Promise.all(pick.map(async (s, i) => {
      const buf = await c.decodeAudioData(await (await fetch(audioSrc(s.audio!.songUrl))).arrayBuffer());
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
      const pan = c.createStereoPanner(); pan.pan.value = n === 1 ? 0 : -0.7 + (1.4 * i) / (n - 1);
      const g = c.createGain(); g.gain.value = 0.8 / n; src.connect(pan).connect(g).connect(c.destination); src.start(c.currentTime + i * 0.7); srcs.current.push(src);
    }));
  };
  useEffect(() => () => { stop(); void ctx.current?.close(); }, []);
  if (singers.length < 2) return <Shell title="Morgenkonzert" onExit={onExit}><p className="text-sm text-soft">Für das Morgenkonzert werden mindestens zwei Arten mit hydratisierter Aufnahme benötigt. Vogelstimmen werden über Xeno-canto geladen (scripts/hydrate-media.ts mit XC_KEY).</p></Shell>;
  return (
    <Shell title="Morgenkonzert" onExit={onExit} sub="2–3 Arten singen gleichzeitig (Stereo verteilt). Wähle alle aus, die du hörst.">
      <button onClick={() => void start()} className={`${btn} border-accent text-accent`}>{round.length ? "Neues Konzert" : "Konzert starten"}</button>
      {round.length > 0 && <><div className="grid grid-cols-2 gap-2">{options.map((s) => { const on = guess.includes(s.id); const isIn = round.includes(s);
        return <button key={s.id} disabled={checked} onClick={() => setGuess((g) => (on ? g.filter((x) => x !== s.id) : [...g, s.id]))}
          className={`${btn} ${on ? "border-accent text-accent" : ""}`} style={checked && (isIn || on) ? { color: isIn ? "var(--rlok)" : "var(--rl1)", borderColor: isIn ? "var(--rlok)" : "var(--rl1)" } : undefined}>{s.names.german}</button>; })}</div>
        {!checked ? <button onClick={() => { setChecked(true); stop(); }} className={`${btn} w-full`}>Auswerten</button>
          : <Feedback ok={round.every((s) => guess.includes(s.id)) && guess.length === round.length}><p>Es sangen: {round.map((s) => s.names.german).join(", ")}.</p></Feedback>}</>}
    </Shell>);
}

/* ── 11 · Virtuelle Feldexkursion ──────────────────────────────────── */
export const BIOTOPES = [
  { id: "buche", name: "Buchenwald im Mai", month: 5, words: ["buchenwald", "laubwald", "wald"] },
  { id: "watt", name: "Wattenmeer bei Niedrigwasser", month: 7, words: ["watt", "küste", "nordsee", "meer", "sandstrand", "schlick"] },
  { id: "moor", name: "Voralpines Niedermoor", month: 6, words: ["moor", "feuchtwiese", "ried", "sumpf", "nasswiese"] },
  { id: "bach", name: "Mittelgebirgsbach", month: 6, words: ["bach", "fließgewässer", "quell", "fluss"] },
  { id: "trocken", name: "Halbtrockenrasen", month: 7, words: ["trockenrasen", "magerrasen", "kalk", "heide", "trocken"] },
  { id: "park", name: "Großstadtpark", month: 5, words: ["park", "garten", "siedlung", "stadt"] },
] as const;

export function Excursion({ onExit }: { onExit: () => void }) {
  const [bio, setBio] = useState<(typeof BIOTOPES)[number] | null>(null);
  const [stations, setStations] = useState<Question[]>([]); const [i, setI] = useState(0);
  const [log, setLog] = useState<Array<{ q: Question; given: string; ok: boolean }>>([]);
  const begin = (b: (typeof BIOTOPES)[number]) => {
    const r = mulberry(Date.now() % 1e9);
    const fit = ALL_SPECIES.filter((s) => s.ecology.habitats.some((h) => b.words.some((w) => h.toLowerCase().includes(w))) && s.ecology.phenologyMonths.includes(b.month));
    const pool = fit.length >= 10 ? fit : ALL_SPECIES;
    const qs = shuffle(pool, r).slice(0, 10).map((s) => { const m = availableModes(s, ALL_SPECIES).filter((x) => ["audio", "image", "traits", "stage", "hints"].includes(x));
      return makeQuestion(s, (m.includes("audio") ? "audio" : m.includes("image") ? "image" : m[0] ?? "traits"), ALL_SPECIES, r); });
    setBio(b); setStations(qs); setI(0); setLog([]);
  };
  const done = bio && log.length === stations.length && stations.length > 0;
  useEffect(() => { if (done) { const stamps = JSON.parse(localStorage.getItem("nk-stamps") ?? "[]");
    localStorage.setItem("nk-stamps", JSON.stringify([...stamps, { biotope: bio!.name, date: Date.now(), score: log.filter((l) => l.ok).length, of: log.length }]));
    void getDB().notes.add({ id: crypto.randomUUID(), speciesId: "EXKURSION", kind: "note", text: `Exkursion „${bio!.name}“: ${log.filter((l) => l.ok).length}/${log.length} sicher bestimmt.`, date: Date.now(), biotope: bio!.name }); } }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!bio) return (
    <Shell title="Virtuelle Feldexkursion" onExit={onExit} sub="10 Fundstationen · Kartierungsprotokoll · Exkursionsstempel">
      <div className="grid gap-2 sm:grid-cols-2">{BIOTOPES.map((b) => <button key={b.id} onClick={() => begin(b)} className="card min-h-16 p-3 text-left font-display text-xl">{b.name}</button>)}</div>
    </Shell>);
  const q = stations[i];
  return (
    <Shell title={bio.name} onExit={onExit} sub={done ? "Exkursion abgeschlossen" : `Station ${i + 1} von ${stations.length}`}>
      {!done && q && (<>
        <p className="text-sm">{q.mode === "audio" ? "Aus dem Gebüsch ertönt es …" : q.mode === "traits" || q.mode === "hints" ? "Im Feldbuch notiert:" : "Fund am Wegesrand:"}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {q.prompt.image && <img src={q.prompt.image.url} alt="Fund" className="card aspect-[3/2] w-full object-cover" />}
        {q.prompt.audioUrl && <audio src={audioSrc(q.prompt.audioUrl)} controls autoPlay className="w-full" />}
        {(q.prompt.lines ?? q.prompt.hints?.slice(1, 4))?.map((l) => <p key={l} className="text-sm">· {l}</p>)}
        <div className="grid gap-2 sm:grid-cols-2">{q.options.map((o) => <button key={o.id} onClick={() => { setLog((L) => [...L, { q, given: o.id, ok: o.id === q.correctId }]); setI((x) => x + 1); }}
          className="card min-h-12 p-2 text-left"><span className="font-display text-lg">{o.label}</span></button>)}</div></>)}
      {log.length > 0 && <table className="mono w-full text-xs"><caption className="text-left text-soft">Kartierungsprotokoll</caption><tbody>{log.map((l, k) => (
        <tr key={k} className="border-t border-line"><td className="py-1">{k + 1}</td><td><Link href={`/art/${l.q.speciesId}`} className="underline">{BY_ID.get(l.q.speciesId)?.names.german}</Link></td>
          <td style={{ color: l.ok ? "var(--rlok)" : "var(--rl1)" }}>{l.ok ? "✓" : `✗ ${BY_ID.get(l.given)?.names.german ?? ""}`}</td></tr>))}</tbody></table>}
      {done && <div className="card p-6 text-center"><span className="stamp text-base">Exkursion · {bio.name}</span>
        <p className="font-display mt-3 text-4xl text-primary">{log.filter((l) => l.ok).length} / {log.length}</p><p className="text-sm text-soft">Stempel im Feld-Tagebuch vermerkt.</p>
        <button onClick={() => setBio(null)} className={`${btn} mt-3`}>Neue Exkursion</button></div>}
    </Shell>);
}
