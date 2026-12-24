import type { Species, QuizAnswer, MediaAsset } from "./types";
import { normalize, RL_LABEL, BNAT, LEVEL_DE } from "./format";
import { TAXA_DE } from "./taxa-de";
import { ALL_SPECIES } from "./species";
import { traitKind, type TraitKind } from "./traits";

export type Modality = QuizAnswer["modality"];
export type QMode = "image" | "sex" | "stage" | "audio" | "traits" | "hints" | "doppel" | "pair" | "taxonomy" | "legal";
export const MODE_INFO: Record<QMode, { label: string; modality: Modality }> = {
  image: { label: "Bild-Bestimmung", modality: "visual" }, sex: { label: "♂/♀-Bestimmung", modality: "visual" },
  stage: { label: "Larven & Jugendstadien", modality: "visual" },
  audio: { label: "Stimmen", modality: "acoustic" }, traits: { label: "Merkmals-Steckbrief", modality: "text" },
  hints: { label: "Wer bin ich?", modality: "text" }, doppel: { label: "A oder B?", modality: "visual" }, pair: { label: "Zwei Fotos", modality: "visual" },
   taxonomy: { label: "Systematik", modality: "taxonomy" },
  legal: { label: "Naturschutzrecht", modality: "legal" },
};

export interface Option { id: string; label: string; sub?: string }
export interface Question {
  key: string; mode: QMode; speciesId: string;
  prompt: { text: string; image?: MediaAsset; audioUrl?: string; hints?: string[]; lines?: string[]; pair?: [string, string];
    /** Zwei Fotos nebeneinander, Antwort = Tipp auf ein Foto */
    photos?: Array<{ id: string; image: MediaAsset }> };
  /** "species": Antwort ist eine Art (MC oder Freitext); "option": feste Auswahl */
  answerType: "species" | "option"; options: Option[]; correctId: string; explanation: string;
}

export type Rng = () => number;
export const mulberry = (seed: number): Rng => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = <T,>(a: T[], r: Rng) => a[Math.floor(r() * a.length)]!;
export const shuffle = <T,>(a: T[], r: Rng) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j]!, b[i]!]; } return b; };

/** Plausible Distraktoren: zuerst Verwechslungsarten, dann gleiche Gattung/Familie/Ordnung/Klasse/Gruppe. */
export function distractors(s: Species, pool: Species[], n: number, r: Rng, filter: (x: Species) => boolean = () => true): Species[] {
  const out: Species[] = []; const add = (x?: Species) => { if (x && x.id !== s.id && filter(x) && !out.includes(x) && out.length < n) out.push(x); };
  for (const c of s.identification.confusionSpecies) add(pool.find((x) => x.id === c.speciesId || x.names.german === c.speciesName));
  for (const lvl of ["genus", "family", "order", "class"] as const) shuffle(pool.filter((x) => x.taxonomy[lvl] === s.taxonomy[lvl]), r).forEach(add);
  shuffle(pool.filter((x) => x.group === s.group), r).forEach(add); shuffle(pool, r).forEach(add);
  return out;
}
const sp = (x: Species): Option => ({ id: x.id, label: x.names.german, sub: x.names.scientific });

/** Foto zur Auflösung, wenn die Frage selbst keins zeigte – bei ♂-Merkmalen bevorzugt das Männchen. */
export function revealImage(s: Species, q: Question): MediaAsset | undefined {
  if (q.prompt.image || q.prompt.photos) return undefined;
  const text = [...(q.prompt.lines ?? []), ...(q.prompt.hints ?? [])].join(" ");
  return (text.includes("♂") && s.media.maleImage) || s.media.primaryImage;
}

/** Insektenlarven und Kaulquappen/Molchlarven sind am Foto kaum bis zur Art bestimmbar – nur im Steckbrief zeigen, nie abfragen. */
export const larvaeUnfit = (s: Species) => s.group === "arthropods" || s.group === "amphibians";

/** Welche Modi sind für eine Art möglich? */
export function availableModes(s: Species, pool: Species[]): QMode[] {
  const m = s.media, out: QMode[] = ["traits", "hints", "taxonomy", "legal"];
  if (m.primaryImage) out.push("image");
  // Art + Geschlecht nur, wo die Art selbst am Foto bestimmbar ist und es einen Unterschied gibt.
  if (m.maleImage && m.femaleImage && fieldLevel(s) === "species" && s.identification.sexualDimorphism.hasDimorphism) out.push("sex");
  if (m.juvenileOrLarvaImages?.length && !larvaeUnfit(s)) out.push("stage");
  if (s.audio?.songUrl) out.push("audio");
  if (m.primaryImage && doppelPartner(s, pool)) out.push("doppel");
  return out;
}

/** Bildpaar-Partner: eine Verwechslungsart im Pool – nur wenn beide mit bloßem Auge trennbar sind. */
const doppelPartner = (s: Species, pool: Species[]) => fieldLevel(s) !== "species" ? undefined
  : pool.find((x) => fieldLevel(x) === "species" && s.identification.confusionSpecies.some((c) => c.speciesId === x.id));

/** Bis zu welcher Stufe die Art mit bloßem Auge sicher bestimmbar ist. */
export const fieldLevel = (s: Species) => s.identification.fieldId?.level ?? "species";
/** Modi, die nach dem Namen fragen – bei nur gattungs-/familiengenau bestimmbaren Arten wird daraus eine Taxonfrage. */
const NAME_MODES = new Set<QMode>(["image", "stage", "traits", "hints"]);

/** Fragt Gattung oder Familie statt Art ab (Arttrennung bräuchte Lupe/Präparat). */
export function toTaxonQuestion(q: Question, s: Species, lvl: "genus" | "family", pool: Species[], r: Rng): Question {
  const correct = s.taxonomy[lvl];
  const taxa = (p: Species[]) => distractors(s, p, 15, r).map((x) => x.taxonomy[lvl]).filter((x) => x !== correct);
  // Enger Fokus (z. B. nur eine Gattung) liefert keine Alternativen – dann aus dem Gesamtbestand auffüllen.
  const others = [...new Set([...taxa(pool), ...taxa(ALL_SPECIES)])].slice(0, 3);
  const opt = (x: string) => (TAXA_DE[x] ? { id: x, label: TAXA_DE[x], sub: x } : { id: x, label: x });
  const word = LEVEL_DE[lvl];
  const text = q.mode === "traits" ? `Steckbrief – welche ${word}?` : q.mode === "hints" ? `Wer bin ich? (${word})` : `Welche ${word} ist das?`;
  return { ...q, answerType: "option", correctId: correct, options: shuffle([correct, ...others], r).map(opt), prompt: { ...q.prompt, text },
    explanation: `${word} ${TAXA_DE[correct] ?? correct} – hier: ${s.names.german} (${s.names.scientific}). Bis zur Art: ${s.identification.fieldId!.note}` };
}

export function makeQuestion(s: Species, mode: QMode, pool: Species[], r: Rng): Question {
  const q = speciesQuestion(s, mode, pool, r); const lvl = fieldLevel(s);
  return lvl !== "species" && NAME_MODES.has(mode) ? toTaxonQuestion(q, s, lvl, pool, r) : q;
}

function speciesQuestion(s: Species, mode: QMode, pool: Species[], r: Rng): Question {
  const key = `${s.id}:${mode}:${Math.floor(r() * 1e9)}`;
  const opts = () => shuffle([sp(s), ...distractors(s, pool, 3, r).map(sp)], r);
  const base = { key, mode, speciesId: s.id, answerType: "species" as const, correctId: s.id };
  const why = `${s.names.german} (${s.names.scientific}): ${s.identification.keyDiagnosticTraits.slice(0, 2).join("; ")}.`;
  switch (mode) {
    case "image": return { ...base, prompt: { text: "Welche Art ist das?", image: s.media.primaryImage }, options: opts(), explanation: why };
    case "sex": { const male = r() < 0.5; const d = s.identification.sexualDimorphism;
      // Zweite Art zum Abgrenzen: ebenfalls mit Geschlechtsunterschied, möglichst nah verwandt.
      const other = distractors(s, pool, 1, r, (x) => x.identification.sexualDimorphism.hasDimorphism && fieldLevel(x) === "species")[0]
        ?? distractors(s, ALL_SPECIES, 1, r, (x) => x.identification.sexualDimorphism.hasDimorphism)[0]!;
      const opt = (x: Species, m: boolean): Option => ({ id: `${x.id}:${m ? "m" : "f"}`, label: `${x.names.german} ${m ? "♂" : "♀"}`, sub: x.names.scientific });
      return { ...base, answerType: "option", correctId: `${s.id}:${male ? "m" : "f"}`, prompt: { text: "Welche Art, und welches Geschlecht?", image: male ? s.media.maleImage! : s.media.femaleImage! },
        options: shuffle([opt(s, true), opt(s, false), opt(other, true), opt(other, false)], r),
        explanation: `♂ ${d.maleTraits?.join("; ")}. ♀ ${d.femaleTraits?.join("; ")}.` }; }
    case "stage": { const img = pick(s.media.juvenileOrLarvaImages!, r);
      return { ...base, prompt: { text: `Zu welcher Art gehört dieses Stadium (${img.caption.split("–").pop()?.trim()})?`, image: img }, options: opts(),
        explanation: s.identification.developmentalStages.stages.map((x) => `${x.stageName}: ${x.description}`).join(" ") || why }; }
    case "audio": return { ...base, prompt: { text: "Wer singt/ruft hier?", audioUrl: s.audio!.songUrl }, options: shuffle([sp(s), ...distractors(s, pool, 3, r, (x) => !!x.audio?.songUrl).map(sp)], r),
      explanation: `${s.names.german}: ${s.audio!.acousticDescription}${s.audio!.mnemonic ? ` – „${s.audio!.mnemonic}“` : ""}` };
    case "traits": return { ...base, prompt: { text: "Steckbrief – welche Art?", lines: [s.identification.summary.replaceAll(s.names.german, "Diese Art"), ...s.identification.keyDiagnosticTraits].map((l) => redact(l, s)) }, options: opts(), explanation: why };
    case "hints": { const de = (x: string) => TAXA_DE[x] ? `${TAXA_DE[x]} (${x})` : x;
      const of = (k: TraitKind) => s.identification.keyDiagnosticTraits.filter((t) => traitKind(t) === k).map((t) => redact(t, s));
      const body = of("body"), size = of("size"), more = [...of("voice"), ...of("behaviour")];
      return { ...base, prompt: { text: "Wer bin ich?", hints: [
        `Aussehen: ${body.join(" · ")}`, ...(size.length ? [`Größe: ${size.join(" · ")}`] : []), ...(more.length ? [`Stimme & Verhalten: ${more.join(" · ")}`] : []),
        `Lebensraum: ${s.ecology.habitats.join(", ")}`,
        // Bei nur familiengenau bestimmbaren Arten wird die Familie gefragt – dann nicht im Hinweis verraten.
        fieldLevel(s) === "family" ? de(s.taxonomy.order) : `${de(s.taxonomy.order)}, Familie ${de(s.taxonomy.family)}`] }, options: opts(), explanation: why }; }
    case "doppel": { const o = doppelPartner(s, pool)!;
      return { ...base, prompt: { text: `${s.names.german} oder ${o.names.german}?`, image: s.media.primaryImage, pair: [s.id, o.id] },
        options: shuffle([sp(s), sp(o)], r), explanation: s.identification.confusionSpecies.find((c) => c.speciesId === o.id)!.distinctionCriteria }; }
    case "pair": return pairQuestion(s, doppelPartner(s, pool)!, r);
    case "taxonomy": { const lvl = r() < 0.5 ? "family" : "order"; const correct = s.taxonomy[lvl];
      const others = shuffle([...new Set(pool.filter((x) => x.taxonomy.class === s.taxonomy.class || x.group === s.group).map((x) => x.taxonomy[lvl]))].filter((f) => f !== correct), r).slice(0, 3);
      return { ...base, answerType: "option", correctId: correct, prompt: { text: `Zu welcher ${lvl === "family" ? "Familie" : "Ordnung"} gehört ${s.names.german} (${s.names.scientific})?` },
        options: shuffle([correct, ...others], r).map((f) => ({ id: f, label: f })), explanation: `${s.taxonomy.class} › ${s.taxonomy.order} › ${s.taxonomy.family} › ${s.taxonomy.genus}` }; }
    case "legal": { const c = s.conservation; const kind = pick(["rl", "bnat", "ffh"] as const, r);
      if (kind === "rl") { const opts2 = shuffle([...new Set([c.redListGermany, ...shuffle(["1", "2", "3", "V", "*", "G"] as const, r)])].slice(0, 4), r);
        return { ...base, answerType: "option", correctId: c.redListGermany, prompt: { text: `Rote Liste Deutschland: Kategorie von ${s.names.german}?` }, options: opts2.map((x) => ({ id: x, label: `${x} – ${RL_LABEL[x]}` })), explanation: c.legalSummary }; }
      if (kind === "bnat") return { ...base, answerType: "option", correctId: c.bnatschgStatus, prompt: { text: `Schutzstatus nach BNatSchG: ${s.names.german}?` },
        options: (["none", "besonders_geschuetzt", "streng_geschuetzt"] as const).map((x) => ({ id: x, label: BNAT[x] })), explanation: c.legalSummary };
      const id = c.ffhDirective.length ? c.ffhDirective.join("+") : "keiner";
      const all = ["keiner", "II", "IV", "II+IV", "V", "II+V", "IV+V"]; const o = shuffle([...new Set([id, ...shuffle(all, r)])].slice(0, 4), r);
      return { ...base, answerType: "option", correctId: id, prompt: { text: `FFH-Richtlinie: In welchen Anhängen steht ${s.names.german}?` }, options: o.map((x) => ({ id: x, label: x === "keiner" ? "in keinem" : `Anhang ${x}` })), explanation: c.legalSummary }; }
  }
}

/** „Welches ist die Weidenmeise?“ – beide Fotos nebeneinander. Direkter Vergleich trennt ähnliche Arten am besten. */
export function pairQuestion(s: Species, o: Species, r: Rng, img: (x: Species) => MediaAsset = (x) => x.media.primaryImage!): Question {
  const c = s.identification.confusionSpecies.find((x) => x.speciesId === o.id) ?? o.identification.confusionSpecies.find((x) => x.speciesId === s.id);
  return { key: `${s.id}:pair:${Math.floor(r() * 1e9)}`, mode: "pair", speciesId: s.id, answerType: "species", correctId: s.id,
    prompt: { text: `Welches Foto zeigt: ${s.names.german}?`, photos: shuffle([s, o], r).map((x) => ({ id: x.id, image: img(x) })) },
    options: [sp(s), sp(o)], explanation: c?.distinctionCriteria ?? "" };
}

/** Entfernt Art- und Gattungsnamen aus Hinweistexten. */
export function redact(t: string, s: Species): string {
  let out = t; for (const n of [s.names.german, s.names.scientific, s.taxonomy.genus, ...(s.names.germanAliases ?? [])].filter((n) => n.length > 3))
    out = out.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "▒▒▒"); return out;
}

export function levenshtein(a: string, b: string): number {
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { let prev = d[0]!; d[0] = i;
    for (let j = 1; j <= b.length; j++) { const tmp = d[j]!; d[j] = Math.min(d[j]! + 1, d[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = tmp; } }
  return d[b.length]!;
}
export interface SpeciesStat { seen: number; wrong: number; lastModes: QMode[] }
export function statsFrom(answers: QuizAnswer[]): Map<string, SpeciesStat> {
  const m = new Map<string, SpeciesStat>();
  for (const a of answers) { const s = m.get(a.speciesId) ?? { seen: 0, wrong: 0, lastModes: [] }; s.seen++; if (!a.correct) s.wrong++; m.set(a.speciesId, s); }
  return m;
}
/** Adaptiv: schwache/neue Arten häufiger; Modus wechselt bei wiederholter Abfrage. */
export function nextQuestion(pool: Species[], modes: QMode[], stats: Map<string, SpeciesStat>, recent: string[], r: Rng): Question | undefined {
  const cands = pool.filter((s) => !recent.includes(s.id)).map((s) => ({ s, m: availableModes(s, pool).filter((x) => modes.includes(x)) })).filter((c) => c.m.length);
  if (!cands.length) return undefined;
  const w = cands.map(({ s }) => { const st = stats.get(s.id); return st ? 1 + 4 * (st.wrong + 1) / (st.seen + 2) : 2.5; });
  let x = r() * w.reduce((a, b) => a + b, 0), i = 0; while ((x -= w[i]!) > 0) i++;
  const c = cands[Math.min(i, cands.length - 1)]!; const st = stats.get(c.s.id);
  const fresh = c.m.filter((m) => !st?.lastModes.includes(m)); const mode = pick(fresh.length ? fresh : c.m, r);
  if (st) st.lastModes = [mode, ...st.lastModes].slice(0, 2);
  return makeQuestion(c.s, mode, pool, r);
}

/** Verwechslungs-Matrix: (richtig → gewählt) Häufigkeiten. */
export function confusionPairs<A extends Pick<QuizAnswer, "speciesId" | "given" | "correct">>(answers: ReadonlyArray<A>, valid: Set<string>): Array<{ truth: string; given: string; n: number }> {
  const m = new Map<string, number>();
  for (const a of answers) if (!a.correct && valid.has(a.given)) m.set(`${a.speciesId}|${a.given}`, (m.get(`${a.speciesId}|${a.given}`) ?? 0) + 1);
  return [...m].map(([k, n]) => { const [truth, given] = k.split("|") as [string, string]; return { truth, given, n }; }).sort((a, b) => b.n - a.n);
}
