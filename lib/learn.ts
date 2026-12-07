/**
 * Adaptive Lernrunde: Vor jeder Aufgabe wird neu entschieden, was gerade am meisten bringt –
 * fällige Wiederholung, frisch Gelerntes festigen, Doppelgänger trennen oder eine neue Art entdecken.
 * Neue Arten werden aktiv eingeführt (erst raten, dann Auflösung) und bevorzugt an Bekanntes angeknüpft.
 */
import type { FSRSState, GroupId, Rating, Species } from "./types";
import { makeQuestion, availableModes, distractors, shuffle, type QMode, type Question, type Rng } from "./quiz";
import { newState, review, retrievability } from "./srs";
import { TAXA_DE } from "./taxa-de";

export interface LearnState { speciesId: string; fsrs: FSRSState; introducedAt: number; seen: number; wrong: number; lastAt: number }

/* ───────────── Fokus ───────────── */

export type FocusId = "all" | "season" | "weak" | `group:${GroupId}` | `habitat:${HabitatId}` | `taxon:${string}:${string}`;
export type HabitatId = "garden" | "forest" | "meadow" | "water" | "coast" | "mountain";
export const HABITATS: Record<HabitatId, { label: string; icon: string; re: RegExp }> = {
  garden: { label: "Garten & Stadt", icon: "🏡", re: /garten|gärten|park|siedlung|dorf|stadt|gebäude|friedhof|hof\b/i },
  forest: { label: "Wald", icon: "🌲", re: /wald|forst|gehölz|hecke/i },
  meadow: { label: "Wiese & Feld", icon: "🌾", re: /wiese|weide|acker|feld|brache|rasen|heide|wegrand|ruderal|streuobst/i },
  water: { label: "Gewässer", icon: "💧", re: /see|teich|fluss|flüsse|bach|graben|gräben|altarm|moor|sumpf|ufer|röhricht|weiher|tümpel|quell/i },
  coast: { label: "Meer & Küste", icon: "🌊", re: /küste|meer|watt|litoral|ästuar|strand|salzwiese|hafen|nordsee|ostsee/i },
  mountain: { label: "Berge", icon: "⛰️", re: /berg|alpen|alpin|fels|geröll|schutt|gipfel/i },
};
export const MONTH_NAMES = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

export function focusLabel(f: FocusId, month: number): string {
  if (f === "all") return "Empfohlen"; if (f === "season") return `Jetzt draußen (${MONTH_NAMES[month - 1]})`; if (f === "weak") return "Meine Schwachstellen";
  if (f.startsWith("habitat:")) return HABITATS[f.slice(8) as HabitatId].label;
  if (f.startsWith("taxon:")) { const name = f.split(":")[2]!; return TAXA_DE[name] ?? name; }
  return f.slice(6);
}

export const inSeason = (s: Species, month: number) => s.ecology.phenologyMonths.includes(month) && s.ecology.phenologyMonths.length < 12;
export function focusPool(all: Species[], focus: FocusId, states: Map<string, LearnState>, month: number): Species[] {
  if (focus === "all") return all;
  if (focus === "season") return all.filter((s) => inSeason(s, month));
  if (focus === "weak") return all.filter((s) => { const st = states.get(s.id); return st && (st.wrong > 0 || st.fsrs.lapses > 0); });
  if (focus.startsWith("group:")) return all.filter((s) => s.group === focus.slice(6));
  if (focus.startsWith("taxon:")) { const [, rank, name] = focus.split(":") as [string, keyof Species["taxonomy"], string]; return all.filter((s) => s.taxonomy[rank] === name); }
  const h = HABITATS[focus.slice(8) as HabitatId];
  return all.filter((s) => s.ecology.habitats.some((x) => h.re.test(x)));
}

/* ───────────── Schritte ───────────── */

export type Step =
  | { kind: "discover"; species: Species; q: Question; relative?: { species: Species; rank: string } }
  | { kind: "recall" | "review" | "contrast"; species: Species; q: Question };

export interface SessionCtx {
  all: Species[]; pool: Species[]; states: Map<string, LearnState>; now: number; rng: Rng;
  /** Verlauf dieser Runde: Art + richtig? */
  log: Array<{ id: string; kind: Step["kind"]; correct: boolean }>;
  maxNew?: number;
}

const RANK_LABEL: Record<string, string> = { genus: "Gattung", family: "Familie", order: "Ordnung", class: "Klasse" };

/** Bekannte nächste Verwandte (für „du kennst schon …“). */
export function knownRelative(s: Species, states: Map<string, LearnState>, all: Species[]): { species: Species; rank: string } | undefined {
  const known = all.filter((x) => x.id !== s.id && states.has(x.id));
  for (const rank of ["genus", "family", "order"] as const) {
    const hit = known.filter((x) => x.taxonomy[rank] === s.taxonomy[rank]).sort((a, b) => (states.get(b.id)!.fsrs.stability - states.get(a.id)!.fsrs.stability))[0];
    if (hit) return { species: hit, rank };
  }
  return undefined;
}

/** Wie gut passt eine neue Art jetzt? Leicht, verwandt mit Bekanntem, gerade aktiv, mit Foto. */
export function newScore(s: Species, states: Map<string, LearnState>, all: Species[], month: number): number {
  let sc = 6 - s.learningMeta.difficulty;
  const rel = knownRelative(s, states, all);
  if (rel) sc += rel.rank === "genus" ? 3 : rel.rank === "family" ? 2.5 : 1.2;
  if (inSeason(s, month)) sc += 1;
  if (!s.media.primaryImage) sc -= 4;
  return sc;
}

const acc = (log: SessionCtx["log"], n: number) => { const xs = log.filter((l) => l.kind !== "discover").slice(-n); return xs.length ? xs.filter((l) => l.correct).length / xs.length : 1; };

/** Entscheidet die nächste Aufgabe. */
export function nextStep(ctx: SessionCtx): Step | undefined {
  const { all, pool, states, now, rng, log } = ctx; const maxNew = ctx.maxNew ?? 4;
  const byId = new Map(all.map((s) => [s.id, s]));
  const recentIds = log.slice(-2).map((l) => l.id);
  const introduced = log.filter((l) => l.kind === "discover").map((l) => l.id);
  const known = all.filter((s) => states.has(s.id) || introduced.includes(s.id));
  const distPool = [...new Set([...known, ...pool])];

  // 1) Frisch Entdecktes festigen: 2–4 Schritte später abfragen, bis zweimal richtig
  for (const id of introduced) {
    const since = log.length - 1 - log.map((l) => l.id).lastIndexOf(id);
    const rights = log.filter((l) => l.id === id && l.kind !== "discover" && l.correct).length;
    if (rights < 2 && since >= (rights === 0 ? 2 : 3) && !recentIds.includes(id)) return recall(byId.get(id)!, "recall", rights === 0 ? ["image", "audio"] : ["traits", "image", "audio", "sex"]);
  }
  // 2) Fällige Wiederholungen (Fokus zuerst), überfälligste zuerst
  const due = [...states.values()].filter((st) => st.fsrs.due <= now && !recentIds.includes(st.speciesId) && !log.some((l) => l.id === st.speciesId))
    .sort((a, b) => Number(pool.some((s) => s.id === b.speciesId)) - Number(pool.some((s) => s.id === a.speciesId)) || a.fsrs.due - b.fsrs.due);
  const newsSoFar = introduced.length;
  const wantNew = newsSoFar < maxNew && acc(log, 4) >= 0.7 && (due.length === 0 || log.length % 3 === 2);
  if (due.length && !wantNew) {
    const s = byId.get(due[0]!.speciesId)!;
    // Doppelgänger schon bekannt? Dann Kontrastfrage
    if (s.identification.confusionSpecies.some((c) => c.speciesId && states.has(c.speciesId)) && rng() < 0.5) return recall(s, "contrast", ["doppel", "doppelTrait"]);
    return recall(s, "review", harderModes(states.get(s.id)!));
  }
  // 3) Neue Art entdecken
  if (newsSoFar < maxNew) {
    const cands = pool.filter((s) => !states.has(s.id) && !introduced.includes(s.id) && s.identification.keyDiagnosticTraits.length);
    if (cands.length) {
      const month = new Date(now).getMonth() + 1;
      const scored = cands.map((s) => ({ s, v: newScore(s, states, all, month) + rng() * 1.5 })).sort((a, b) => b.v - a.v);
      return discover(scored[0]!.s);
    }
  }
  // 4) Sonst: schwächste bekannte Art aus dem Fokus (niedrigste Abrufwahrscheinlichkeit)
  const weak = known.filter((s) => pool.some((p) => p.id === s.id) && !recentIds.includes(s.id))
    .map((s) => ({ s, r: states.get(s.id) ? retrievability(states.get(s.id)!.fsrs, now) : 0.5 })).sort((a, b) => a.r - b.r + (rng() - 0.5) * 0.2);
  if (weak.length) return recall(weak[0]!.s, "review", ["image", "traits", "audio", "sex", "stage", "doppelTrait"]);
  return undefined;

  function recall(s: Species, kind: "recall" | "review" | "contrast", prefer: QMode[]): Step {
    const avail = availableModes(s, distPool);
    const modes = prefer.filter((m) => avail.includes(m));
    const mode = modes.length ? modes[Math.floor(rng() * modes.length)]! : avail.includes("image") ? "image" : "traits";
    return { kind, species: s, q: makeQuestion(s, mode, distPool, rng) };
  }
  function discover(s: Species): Step {
    return { kind: "discover", species: s, q: discoverQuestion(s, all, rng), relative: knownRelative(s, states, all) };
  }
}

function harderModes(st: LearnState): QMode[] {
  if (st.fsrs.stability < 3) return ["image", "audio", "traits"];
  if (st.fsrs.stability < 15) return ["traits", "sex", "stage", "audio", "image", "hints"];
  return ["zoom", "hints", "stage", "sex", "doppelTrait", "audio"];
}

/** Aktive Einführung: Foto zeigen, typisches Merkmal erkennen lassen – Distraktoren sind Merkmale ähnlicher Arten. */
export function discoverQuestion(s: Species, all: Species[], r: Rng): Question {
  const right = s.identification.keyDiagnosticTraits[0]!;
  const others = distractors(s, all, 8, r).flatMap((x) => x.identification.keyDiagnosticTraits.slice(0, 2)).filter((t) => t !== right && !s.identification.keyDiagnosticTraits.includes(t));
  const opts = shuffle([right, ...shuffle([...new Set(others)], r).slice(0, 2)], r).map((t, i) => ({ id: t === right ? s.id : `x${i}`, label: t }));
  const hasImg = !!s.media.primaryImage;
  return {
    key: `${s.id}:discover:${Math.floor(r() * 1e9)}`, mode: hasImg ? "image" : "traits", speciesId: s.id, answerType: "option", correctId: s.id, options: opts,
    prompt: hasImg ? { text: "Neue Art! Was ist typisch für sie?", image: s.media.primaryImage } : { text: "Neue Art! Welches Merkmal gehört zu ihr?", lines: [s.identification.summary.replaceAll(s.names.german, "Diese Art")] },
    explanation: s.identification.keyDiagnosticTraits.slice(0, 3).join(" · "),
  };
}

/** Bewertung aus Antwort ableiten: falsch → Nochmal, richtig aber langsam → Schwer, sonst Gut. */
export function ratingFor(correct: boolean, ms: number): Rating { return !correct ? 1 : ms > 9000 ? 2 : 3; }

export function applyAnswer(st: LearnState | undefined, speciesId: string, kind: Step["kind"], correct: boolean, ms: number, now: number): LearnState {
  const base: LearnState = st ?? { speciesId, fsrs: newState(now), introducedAt: now, seen: 0, wrong: 0, lastAt: now };
  if (kind === "discover") return { ...base, lastAt: now }; // Einführung zählt nicht als Abruf
  return { ...base, fsrs: review(base.fsrs, ratingFor(correct, ms), now), seen: base.seen + 1, wrong: base.wrong + (correct ? 0 : 1), lastAt: now };
}

export const relativeText = (rel: { species: Species; rank: string }, s: Species) =>
  `Verwandt mit ${rel.species.names.german}, die du schon kennst – beide gehören zur ${RANK_LABEL[rel.rank]} ${TAXA_DE[s.taxonomy[rel.rank as "family"]] ?? s.taxonomy[rel.rank as "family"]}.`;
