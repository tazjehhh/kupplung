/**
 * Adaptive Lernrunde. Vor jeder Aufgabe wird neu entschieden, was gerade am meisten bringt:
 * Fehler und frisch Gelerntes festigen → fällige Wiederholungen → neue Art per Namens-Vortest.
 * Neue Arten werden an Bekanntes angeknüpft, Doppelgänger gezielt gegeneinander geübt.
 * Alles schreibt in ein Lernermodell (lib/progress.ts).
 */
import type { GroupId, MediaAsset, Species } from "./types";
import { makeQuestion, availableModes, fieldLevel, larvaeUnfit, toTaxonQuestion, distractors, shuffle, type QMode, type Question, type Rng } from "./quiz";
import { FACET_OF, isWeak, stability, type Progress } from "./progress";
import { LEVEL_DE, MONTH_NAMES } from "./format";
import { TAXA_DE } from "./taxa-de";

/* ───────────── Fokus ───────────── */

export type FocusId = "all" | "season" | "weak" | `group:${GroupId}` | `habitat:${HabitatId}` | `taxon:${string}:${string}`;
export type HabitatId = "garden" | "forest" | "meadow" | "water" | "coast" | "mountain";
export const HABITATS: Record<HabitatId, { label: string; re: RegExp }> = {
  garden: { label: "Garten & Stadt", re: /garten|gärten|park|siedlung|dorf|stadt|gebäude|friedhof|hof\b/i },
  forest: { label: "Wald", re: /wald|forst|gehölz|hecke/i },
  meadow: { label: "Wiese & Feld", re: /wiese|weide|acker|feld|brache|rasen|heide|wegrand|ruderal|streuobst/i },
  water: { label: "Gewässer", re: /see|teich|fluss|flüsse|bach|graben|gräben|altarm|moor|sumpf|ufer|röhricht|weiher|tümpel|quell/i },
  coast: { label: "Meer & Küste", re: /küste|meer|watt|litoral|ästuar|strand|salzwiese|hafen|nordsee|ostsee/i },
  mountain: { label: "Berge", re: /berg|alpen|alpin|fels|geröll|schutt|gipfel/i },
};

export function focusLabel(f: FocusId, month: number): string {
  if (f === "all") return "Empfohlen";
  if (f === "season") return `Jetzt draußen (${MONTH_NAMES[month - 1]})`;
  if (f === "weak") return "Meine Schwachstellen";
  if (f.startsWith("habitat:")) return HABITATS[f.slice(8) as HabitatId].label;
  if (f.startsWith("taxon:")) { const name = f.split(":")[2]!; return TAXA_DE[name] ?? name; }
  return f.slice(6);
}

/** Aktiv in diesem Monat (Ganzjahresarten zählen dazu – Amsel & Co. sind ja auch im Winter da). */
const activeIn = (s: Species, month: number) => s.ecology.phenologyMonths.includes(month);
/** Nur saisonal: nicht ganzjährig, gerade aktiv – Bonus für neue Arten. */
const seasonal = (s: Species, month: number) => activeIn(s, month) && s.ecology.phenologyMonths.length < 12;

export function focusPool(all: Species[], focus: FocusId, prog: ReadonlyMap<string, Progress>, month: number, now = Date.now()): Species[] {
  if (focus === "all") return all;
  if (focus === "season") return all.filter((s) => activeIn(s, month));
  if (focus === "weak") return all.filter((s) => { const p = prog.get(s.id); return !!p && isWeak(p, now); });
  if (focus.startsWith("group:")) return all.filter((s) => s.group === focus.slice(6));
  if (focus.startsWith("taxon:")) { const [, rank, name] = focus.split(":") as [string, keyof Species["taxonomy"], string]; return all.filter((s) => s.taxonomy[rank] === name); }
  const h = HABITATS[focus.slice(8) as HabitatId];
  return all.filter((s) => s.ecology.habitats.some((x) => h.re.test(x)));
}

/* ───────────── Schritte ───────────── */

export type StepKind = "pretest" | "recall" | "review" | "contrast" | "practice";
export interface Step { kind: StepKind; species: Species; q: Question; relative?: Relative; partner?: Species }
export interface Relative { species: Species; rank: "genus" | "family" | "order" }
export interface LogEntry { id: string; kind: StepKind; correct: boolean; given?: string; mode?: QMode }

export interface SessionCtx {
  all: Species[]; byId: ReadonlyMap<string, Species>;
  pool: Species[]; poolIds: ReadonlySet<string>;
  prog: ReadonlyMap<string, Progress>;
  now: number; month: number; rng: Rng;
  round: number; practice: boolean;
  log: LogEntry[];
}

export const DONT_KNOW = "__weiss_nicht__";
const FAMILIAR: Partial<Record<GroupId, number>> = { birds: 1.5, mammals: 1.5, plants: 1, amphibians: 1, reptiles: 0.5 };

/** Bekannte Verwandte je Rang: „rank:name“ → stabilste bekannte Art. Einmal pro Schritt, dann O(1)-Abfragen. */
function relativeIndex(ctx: SessionCtx): Map<string, Species> {
  const best = new Map<string, { s: Species; st: number }>();
  for (const p of ctx.prog.values()) {
    const s = ctx.byId.get(p.speciesId); if (!s) continue; const st = stability(p);
    for (const r of ["genus", "family", "order"] as const) { const k = `${r}:${s.taxonomy[r]}`; const b = best.get(k); if (!b || st > b.st) best.set(k, { s, st }); }
  }
  return new Map([...best].map(([k, v]) => [k, v.s]));
}
function relativeOf(s: Species, idx: Map<string, Species>): Relative | undefined {
  for (const rank of ["genus", "family", "order"] as const) { const r = idx.get(`${rank}:${s.taxonomy[rank]}`); if (r && r.id !== s.id) return { species: r, rank }; }
  return undefined;
}

const partnersOf = (s: Species) => s.identification.confusionSpecies.map((c) => c.speciesId).filter((x): x is string => !!x);

/** Eignung einer neuen Art: leicht, vertraut, verwandt mit Bekanntem, Doppelgänger schon stabil, gerade saisonal. */
function newScore(s: Species, ctx: SessionCtx, idx: Map<string, Species>): number {
  let v = 6 - s.learningMeta.difficulty + (FAMILIAR[s.group] ?? 0);
  const rel = relativeOf(s, idx); if (rel) v += rel.rank === "genus" ? 3 : rel.rank === "family" ? 2.5 : 1.2;
  if (partnersOf(s).some((id) => { const p = ctx.prog.get(id); return !!p && stability(p) > 5; })) v += 3;
  if (seasonal(s, ctx.month)) v += 1;
  if (s.ecology.habitats.some((h) => HABITATS.garden.re.test(h))) v += 0.7;
  if (!s.media.primaryImage) v -= 4;
  return v + ctx.rng() * 1.5;
}

const accuracy = (log: LogEntry[], n: number) => { const xs = log.filter((l) => l.kind !== "pretest").slice(-n); return xs.length ? xs.filter((l) => l.correct).length / xs.length : 1; };

/** Wie viele fällige Arten gibt es insgesamt? */
/** Fällig – aber frühestens ein paar Stunden nach der letzten Abfrage (Kurzzeit-Fehler regelt die Runde selbst). */
const REST = 4 * 3_600_000;
export const isDue = (p: Progress, now: number) => Math.max(p.due, p.lastAt + REST) <= now;
export const dueCount = (prog: ReadonlyMap<string, Progress>, now: number) => { let n = 0; for (const p of prog.values()) if (isDue(p, now)) n++; return n; };

/** Entscheidet die nächste Aufgabe – oder undefined, wenn die Runde vorbei ist. */
export function nextStep(ctx: SessionCtx): Step | undefined {
  const { log, round, prog, now, rng } = ctx;
  if (log.length >= round) return undefined;
  const remaining = round - log.length;
  const recent = new Set(log.slice(-2).map((l) => l.id));
  const inLog = new Set(log.map((l) => l.id));
  const idx = relativeIndex(ctx);
  const learnedNew = log.filter((l) => l.kind === "pretest" && !l.correct).map((l) => l.id);
  const distPool = [...new Set([...ctx.pool, ...[...prog.keys()].map((id) => ctx.byId.get(id)!).filter(Boolean)])];

  // 1) Festigen: neu Gelerntes (bis 2× richtig) und Fehler dieser Runde (bis 1× richtig), mit Abstand
  const firm = consolidate(false); if (firm) return firm;
  function consolidate(relaxed: boolean): Step | undefined {
  for (const id of inLog) {
    if (relaxed ? log.at(-1)?.id === id : recent.has(id)) continue;
    const entries = log.filter((l) => l.id === id);
    const lastIdx = log.map((l) => l.id).lastIndexOf(id), since = log.length - 1 - lastIdx;
    const afterIntro = entries.filter((l) => l.kind !== "pretest");
    const isNew = learnedNew.includes(id);
    const rights = afterIntro.filter((l) => l.correct).length;
    const lastWrong = [...entries].reverse().find((l) => l.kind !== "pretest" && !l.correct);
    const needs = isNew ? rights < 2 : !!lastWrong && entries.at(-1) === lastWrong;
    if (!needs || (!relaxed && since < (isNew && rights === 0 ? 2 : 3))) continue;
    const s = ctx.byId.get(id)!;
    const partner = lastWrong?.given ? ctx.byId.get(lastWrong.given) : undefined;
    if (partner && partnersOf(s).includes(partner.id) && canContrast(s, partner)) return contrast(s, partner);
    return ask(s, "recall", isNew && rights === 0 ? "first" : "vary");
  }
  return undefined;
  }

  // 2) Fällige Wiederholungen (Fokus zuerst, überfälligste zuerst) – jede Art max. einmal pro Runde
  const due = [...prog.values()].filter((p) => isDue(p, now) && !inLog.has(p.speciesId) && ctx.byId.has(p.speciesId))
    .map((p) => ({ p, k: (ctx.poolIds.has(p.speciesId) ? 0 : 1e15) + p.due })).sort((a, b) => a.k - b.k).map((x) => x.p);
  const backlog = dueCount(prog, now);
  const maxNew = ctx.practice ? 0 : backlog > 2 * round ? 0 : backlog > round ? 1 : 3;
  const lastTwoPretests = log.length >= 2 && log.slice(-2).every((l) => l.kind === "pretest");
  const canNew = learnedNew.length < maxNew && remaining > 3 && !lastTwoPretests && accuracy(log, 4) >= 0.7;
  const wantNew = canNew && (due.length === 0 || log.length % 3 === 2);
  if (due.length && !wantNew) {
    const s = ctx.byId.get(due[0]!.speciesId)!;
    const known = partnersOf(s).map((id) => ctx.byId.get(id)).find((x) => x && prog.has(x.id));
    if (known && canContrast(s, known) && rng() < 0.35) return contrast(s, known);
    return ask(s, "review", stability(due[0]!) < 3 ? "vary" : "hard");
  }

  // 3) Neue Art per Namens-Vortest (nie zwei Doppelgänger in derselben Runde neu)
  if (canNew) {
    const blocked = new Set(learnedNew.flatMap((id) => partnersOf(ctx.byId.get(id)!)));
    const cands = ctx.pool.filter((s) => !prog.has(s.id) && !inLog.has(s.id) && !blocked.has(s.id) && s.identification.keyDiagnosticTraits.length);
    if (cands.length) {
      let best = cands[0]!, bv = -Infinity;
      for (const s of cands) { const v = newScore(s, ctx, idx); if (v > bv) { bv = v; best = s; } }
      return { kind: "pretest", species: best, q: pretestQuestion(best, ctx.all, rng), relative: relativeOf(best, idx) };
    }
  }

  // 4) Üben: schwache/unsichere Arten aus dem Fokus (im Übungsmodus auch unbekannte)
  const seenIn = (id: string) => log.filter((l) => l.id === id).length;
  const pick = (max: number) => ctx.pool.filter((s) => !recent.has(s.id) && (ctx.practice || prog.has(s.id)) && seenIn(s.id) < max);
  let cand = pick(2);
  if (!cand.length) { const firm2 = consolidate(true); if (firm2) return firm2; cand = pick(4); } // wenige bekannte Arten: lieber nochmal abfragen als abbrechen
  if (!cand.length) return undefined;
  const w = cand.map((s) => { const p = prog.get(s.id); return !p ? 1 : isWeak(p, now) ? 4 : stability(p) < 21 ? 2 : 0.5; });
  let x = rng() * w.reduce((a, b) => a + b, 0), i = 0; while ((x -= w[i]!) > 0 && i < cand.length - 1) i++;
  return ask(cand[i]!, ctx.practice ? "practice" : "review", "vary");

  function ask(s: Species, kind: StepKind, level: "first" | "vary" | "hard"): Step {
    const firstAlt = level === "first" ? altImage(s) : undefined;
    const prefer: QMode[] = level === "first" ? ["image", "audio", "traits"] : level === "vary" ? ["image", "audio", "traits", "hints", "sex", "stage"] : ["image", "hints", "stage", "sex", "audio", "traits"];
    const avail = availableModes(s, distPool).filter((m) => !(level === "first" && m === "image" && !firstAlt)); // direkt nach dem Kennenlernen nie dasselbe Foto
    const modes = prefer.filter((m) => avail.includes(m));
    // Abwechslung mit Sinn: die am wenigsten geübte Facette (Sehen/Hören/Merkmale) zuerst, und nicht zweimal hintereinander dieselbe Frageart
    const p = prog.get(s.id), lastModes = log.slice(-2).map((l) => l.mode);
    const cost = (m: QMode) => (p?.facets[FACET_OF[m]]?.stability ?? 0) + (lastModes.includes(m) ? 4 : 0) + (lastModes.some((x) => x && FACET_OF[x] === FACET_OF[m]) ? 1.5 : 0) + rng() * 2;
    const mode = modes.length ? modes.reduce((a, b) => (cost(b) < cost(a) ? b : a)) : avail.includes("image") ? "image" : "traits";
    const q = makeQuestion(s, mode, distPool, rng);
    const alt = mode === "image" ? firstAlt ?? altImage(s, rng) : undefined; // möglichst nicht immer dasselbe Foto
    return { kind, species: s, q: alt ? withImage(q, alt) : q };
  }
  function contrast(s: Species, partner: Species): Step {
    const base = makeQuestion(s, "doppel", [s, partner, ...distPool], rng), alt = altImage(s, rng), q = alt ? withImage(base, alt) : base;
    return { kind: "contrast", species: s, partner, q: { ...q, prompt: { ...q.prompt, text: `Wer ist das: ${s.names.german} oder ${partner.names.german}?` }, options: shuffle([s, partner], rng).map((x) => ({ id: x.id, label: x.names.german, sub: x.names.scientific })) } };
  }
}

/** Ansichten, die in den Steckbrief gehören, an denen man die Art aber nicht fair bestimmen kann (Gelege, Nester, Spuren, Präparat-Details). */
const NOT_FOR_ID = /^(Gelege|Nest|Nesthügel|Kokon|Laich|Laichballen|Eikapsel|Eiablage|Kotsandhaufen|Maulwurfshügel|Fraß.*|Flügelfeder|Flügelmuster|Hinterleibsanhänge|Hinterende|Farbvarianten|Hexenei.*|Wurzelknollen|Ährchen|Blattwimpern|Horstbasis|Schloss mit Löffel|Sohle|Vergrößerung|Wohnröhre.*|am Bau|im Nest|Alte Fruchtkörper|Knospe|Leisten|Ring|Stachel)$/;

/** Ein anderes Foto als das Kennenlern-Foto (♂, ♀, Jungtier, weitere Ansicht). */
export function altImage(s: Species, rng?: Rng): MediaAsset | undefined {
  const m = s.media;
  const young = larvaeUnfit(s) ? [] : m.juvenileOrLarvaImages ?? [];
  const alts = [m.maleImage, m.femaleImage, ...young, ...(m.detailImages ?? []).filter((d) => !NOT_FOR_ID.test(d.detailLabel))].filter((x): x is MediaAsset => !!x && x.url !== m.primaryImage?.url);
  if (!alts.length) return undefined;
  return rng ? alts[Math.floor(rng() * (alts.length + 1))] : alts[0]; // undefined = Hauptfoto, gleich wahrscheinlich
}
function withImage(q: Question, img: MediaAsset): Question { return { ...q, prompt: { ...q.prompt, image: img } }; }
/** Bildpaar „A oder B?“ – nur bei zwei Fotos und Arten, die mit bloßem Auge trennbar sind (sonst ein Ratespiel). */
const canContrast = (a: Species, b: Species) => !!a.media.primaryImage && !!b.media.primaryImage && fieldLevel(a) === "species" && fieldLevel(b) === "species";

/** Vortest: Foto (sonst Stimme/Steckbrief) + 3 Namen + „Weiß ich nicht“. Wer die Art kennt, muss sie nicht einüben. */
export function pretestQuestion(s: Species, all: Species[], r: Rng): Question {
  const q = speciesPretest(s, all, r); const lvl = fieldLevel(s);
  if (lvl === "species") return q;
  // Nur gattungs-/familiengenau bestimmbar: nach dieser Stufe fragen, „Weiß ich nicht“ bleibt.
  const t = toTaxonQuestion(q, s, lvl, all, r);
  return { ...t, prompt: { ...t.prompt, text: `Kennst du diese ${LEVEL_DE[lvl]}?` }, options: [...t.options, { id: DONT_KNOW, label: "Weiß ich nicht" }] };
}

function speciesPretest(s: Species, all: Species[], r: Rng): Question {
  const others = distractors(s, all, 2, r, (x) => x.taxonomy.genus !== s.taxonomy.genus);
  const options = [...shuffle([s, ...others], r).map((x) => ({ id: x.id, label: x.names.german, sub: x.names.scientific })), { id: DONT_KNOW, label: "Weiß ich nicht" }];
  const base = { key: `${s.id}:pretest:${Math.floor(r() * 1e9)}`, speciesId: s.id, answerType: "species" as const, correctId: s.id, options, explanation: "" };
  if (s.media.primaryImage) return { ...base, mode: "image", prompt: { text: "Kennst du diese Art?", image: s.media.primaryImage } };
  if (s.audio?.songUrl) return { ...base, mode: "audio", prompt: { text: "Kennst du diese Stimme?", audioUrl: s.audio.songUrl } };
  return { ...base, mode: "traits", prompt: { text: "Kennst du diese Art?", lines: [s.identification.summary.replaceAll(s.names.german, "Diese Art")] } };
}

export const relativeText = (rel: Relative, s: Species) =>
  `Wie ${rel.species.names.german}, die du schon kennst: beide gehören zur ${LEVEL_DE[rel.rank]} ${TAXA_DE[s.taxonomy[rel.rank]] ?? s.taxonomy[rel.rank]}.`;
