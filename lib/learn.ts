/**
 * Adaptive Lernrunde. Vor jeder Aufgabe wird neu entschieden, was gerade am meisten bringt:
 * Fehler und frisch Gelerntes festigen → fällige Wiederholungen → neue Art per Namens-Vortest.
 * Neue Arten werden an Bekanntes angeknüpft, Doppelgänger gezielt gegeneinander geübt.
 * Alles schreibt in ein Lernermodell (lib/progress.ts).
 */
import { GROUPS, type GroupId, type MediaAsset, type Species } from "./types";
import { makeQuestion, availableModes, fieldLevel, larvaeUnfit, pairQuestion, toTaxonQuestion, distractors, shuffle, type QMode, type Question, type Rng } from "./quiz";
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
  if (f === "all") return "Alles gemischt";
  if (f === "season") return `Jetzt draußen (${MONTH_NAMES[month - 1]})`;
  if (f === "weak") return "Meine Schwachstellen";
  if (f.startsWith("habitat:")) return HABITATS[f.slice(8) as HabitatId].label;
  if (f.startsWith("taxon:")) { const name = f.split(":")[2]!; return TAXA_DE[name] ?? name; }
  return GROUPS[f.slice(6) as GroupId].label;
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
export interface Step { kind: StepKind; species: Species; q: Question; relative?: Relative; partner?: Species;
  /** Art sitzt schon gut: ohne Auswahl abfragen (Eintippen), sofern nicht abgeschaltet */
  recallHard?: boolean }
export interface Relative { species: Species; rank: "genus" | "family" | "order" }
export interface LogEntry { id: string; kind: StepKind; correct: boolean; given?: string; mode?: QMode; unsure?: boolean }

export interface SessionCtx {
  all: Species[]; byId: ReadonlyMap<string, Species>;
  pool: Species[]; poolIds: ReadonlySet<string>;
  prog: ReadonlyMap<string, Progress>;
  now: number; month: number; rng: Rng;
  round: number; practice: boolean;
  log: LogEntry[];
}

export const DONT_KNOW = "__weiss_nicht__";
const FAMILIAR: Partial<Record<GroupId, number>> = { birds: 1, plants: 1, mammals: 0.7, amphibians: 0.3 };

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

/**
 * Geschätztes Können je Gruppe auf der Schwierigkeitsskala 1–5, allein aus den Vortests (wie eine Elo-Zahl):
 * erkannt → rauf, nicht erkannt → runter. So landen Fachleute schnell bei Arten, die sie wirklich noch nicht kennen.
 */
export function abilityByGroup(prog: ReadonlyMap<string, Progress>, byId: ReadonlyMap<string, Species>): Map<GroupId, number> {
  const est = new Map<GroupId, number>();
  for (const p of [...prog.values()].sort((a, b) => a.introducedAt - b.introducedAt)) {
    const s = byId.get(p.speciesId); if (!s) continue;
    const e = est.get(s.group) ?? START_ABILITY, expected = 1 / (1 + Math.exp(s.learningMeta.difficulty - e));
    est.set(s.group, Math.min(5.5, Math.max(1, e + 1.1 * ((p.knewIt ? 1 : 0) - expected))));
  }
  return est;
}
export const START_ABILITY = 2.2;

interface NewCtx { idx: Map<string, Species>; ability: Map<GroupId, number>; groups: Map<GroupId, number>; sizes: Map<GroupId, number>; lastGroup?: GroupId }
/** Eignung einer neuen Art: passend schwer, verwandt mit Bekanntem, Doppelgänger schon stabil, gerade saisonal, Gruppen im Wechsel. */
function newScore(s: Species, ctx: SessionCtx, { idx, ability, groups, sizes, lastGroup }: NewCtx): number {
  const target = (ability.get(s.group) ?? START_ABILITY) + 0.4; // leicht über dem Können: etwa die Hälfte ist neu
  let v = 5 - 1.6 * Math.abs(s.learningMeta.difficulty - target) + (FAMILIAR[s.group] ?? 0) - 25 * (groups.get(s.group) ?? 0) / (sizes.get(s.group) ?? 1) - (s.group === lastGroup ? 2 : 0);
  const rel = relativeOf(s, idx); if (rel) v += rel.rank === "genus" ? 1.4 : rel.rank === "family" ? 1.2 : 0.6;
  if (partnersOf(s).some((id) => { const p = ctx.prog.get(id); return !!p && stability(p) > 5; })) v += 1.5;
  if (seasonal(s, ctx.month)) v += 1;
  if (s.ecology.habitats.some((h) => HABITATS.garden.re.test(h))) v += 0.7;
  if (!s.media.primaryImage) v -= 4;
  return v + ctx.rng() * 1.5;
}

const accuracy = (log: LogEntry[], n: number) => { const xs = log.filter((l) => l.kind !== "pretest").slice(-n); return xs.length ? xs.filter((l) => l.correct).length / xs.length : 1; };

/** Fällig – aber frühestens ein paar Stunden nach der letzten Abfrage (Kurzzeit-Fehler regelt die Runde selbst). */
const REST = 4 * 3_600_000;
export const isDue = (p: Progress, now: number) => Math.max(p.due, p.lastAt + REST) <= now;
export const dueCount = (prog: ReadonlyMap<string, Progress>, now: number) => { let n = 0; for (const p of prog.values()) if (isDue(p, now)) n++; return n; };

/** Entscheidet die nächste Aufgabe – oder undefined, wenn die Runde vorbei ist. */
export function nextStep(ctx: SessionCtx): Step | undefined {
  const { log, round, prog, now, rng, byId } = ctx;
  if (log.length >= round) return undefined;
  const remaining = round - log.length;
  const recent = new Set(log.slice(-2).map((l) => l.id));
  const inLog = new Set(log.map((l) => l.id));
  const idx = relativeIndex(ctx);
  const learnedNew = log.filter((l) => l.kind === "pretest" && !l.correct).map((l) => l.id);
  const distPool = [...new Set([...ctx.pool, ...[...prog.keys()].map((id) => ctx.byId.get(id)!).filter(Boolean)])];

  // 0) Gerade zwei Arten verwechselt: sofort beide Fotos nebeneinander – der direkte Vergleich wirkt nur ohne Pause
  const last = log.at(-1);
  if (last && !last.correct && last.given && last.kind !== "pretest" && last.mode !== "pair") {
    const s = byId.get(last.id), o = byId.get(last.given);
    if (s && o && partnersMutual(s, o) && canContrast(s, o)) return pairStep(s, o);
  }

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
    if (partner && partnersMutual(s, partner) && canContrast(s, partner)) return contrast(s, partner);
    return ask(s, "recall", isNew && rights === 0 ? "first" : "vary");
  }
  return undefined;
  }

  // 2) Fällige Wiederholungen (Fokus zuerst, überfälligste zuerst) – jede Art max. einmal pro Runde
  const due = [...prog.values()].filter((p) => isDue(p, now) && !inLog.has(p.speciesId) && ctx.byId.has(p.speciesId))
    .map((p) => ({ p, k: (ctx.poolIds.has(p.speciesId) ? 0 : 1e15) + p.due })).sort((a, b) => a.k - b.k).map((x) => x.p);
  const backlog = dueCount(prog, now);
  const maxNew = ctx.practice ? 0 : backlog > 2 * round ? 0 : backlog > round ? 1 : 4;
  const lastTwoPretests = log.length >= 2 && log.slice(-2).every((l) => l.kind === "pretest");
  const canNew = learnedNew.length < maxNew && remaining > 3 && !lastTwoPretests && accuracy(log, 4) >= 0.7;
  const wantNew = canNew && (due.length === 0 || log.length % 3 === 2);
  if (due.length && !wantNew) {
    const s = ctx.byId.get(due[0]!.speciesId)!;
    const known = partnersOf(s).map((id) => ctx.byId.get(id)).find((x) => x && prog.has(x.id));
    if (known && canContrast(s, known) && rng() < 0.45) return rng() < 0.5 ? pairStep(s, known) : contrast(s, known);
    return ask(s, "review", stability(due[0]!) < 3 ? "vary" : "hard");
  }

  // 3) Neue Art per Namens-Vortest (nie zwei Doppelgänger in derselben Runde neu)
  const fresh = canNew ? introduceNew() : undefined; if (fresh) return fresh;
  function introduceNew(): Step | undefined {
    const blocked = new Set(learnedNew.flatMap((id) => partnersOf(ctx.byId.get(id)!)));
    const cands = ctx.pool.filter((s) => !prog.has(s.id) && !inLog.has(s.id) && !blocked.has(s.id) && s.identification.keyDiagnosticTraits.length);
    if (cands.length) {
      const groups = new Map<GroupId, number>();
      for (const id of prog.keys()) { const g = byId.get(id)?.group; if (g) groups.set(g, (groups.get(g) ?? 0) + 1); }
      const sizes = new Map<GroupId, number>(); for (const s of ctx.all) sizes.set(s.group, (sizes.get(s.group) ?? 0) + 1);
      const nc: NewCtx = { sizes, idx, ability: abilityByGroup(prog, byId), groups, lastGroup: last && byId.get(last.id)?.group };
      let best = cands[0]!, bv = -Infinity;
      for (const s of cands) { const v = newScore(s, ctx, nc); if (v > bv) { bv = v; best = s; } }
      return { kind: "pretest", species: best, q: pretestQuestion(best, ctx.all, rng, (nc.ability.get(best.group) ?? START_ABILITY) >= 3), relative: relativeOf(best, idx) };
    }
    return undefined;
  }

  // 4) Üben: schwache/unsichere Arten aus dem Fokus (im Übungsmodus auch unbekannte)
  const seenIn = (id: string) => log.filter((l) => l.id === id).length;
  const justKnown = new Set(log.filter((l) => l.kind === "pretest" && l.correct).map((l) => l.id)); // sofort erkannt: heute nicht noch mal
  const pick = (max: number) => ctx.pool.filter((s) => !recent.has(s.id) && !justKnown.has(s.id) && (ctx.practice || prog.has(s.id)) && seenIn(s.id) < max);
  let cand = pick(2);
  if (!cand.length) { const firm2 = consolidate(true); if (firm2) return firm2; cand = pick(4); } // wenige bekannte Arten: lieber nochmal abfragen als abbrechen
  if (!cand.length) return ctx.practice || backlog > round ? undefined : introduceNew(); // wer (fast) alles kennt, bekommt weitere neue Arten statt eines frühen Endes
  const w = cand.map((s) => { const p = prog.get(s.id); return !p ? 1 : isWeak(p, now) ? 4 : stability(p) < 21 ? 2 : 0.5; });
  let x = rng() * w.reduce((a, b) => a + b, 0), i = 0; while ((x -= w[i]!) > 0 && i < cand.length - 1) i++;
  return ask(cand[i]!, ctx.practice ? "practice" : "review", "vary");

  function ask(s: Species, kind: StepKind, level: "first" | "vary" | "hard"): Step {
    const p = prog.get(s.id);
    const firstAlt = level === "first" ? altImage(s, rng, [...(p?.shown ?? []), s.media.primaryImage?.url ?? ""]) : undefined;
    const prefer: QMode[] = level === "first" ? ["image", "audio", "traits"] : ["image", "audio", "sex", "stage", "hints", "traits"];
    const avail = availableModes(s, distPool).filter((m) => !(level === "first" && m === "image" && !firstAlt)); // direkt nach dem Kennenlernen nie dasselbe Foto
    const modes = prefer.filter((m) => avail.includes(m));
    // Draußen zählt das Sehen: Foto zuerst, Stimme regelmäßig, Text nur gelegentlich. Nicht zweimal hintereinander dieselbe Frageart außer Foto.
    const lastModes = log.slice(-2).map((l) => l.mode);
    const cost = (m: QMode) => MODE_COST[m]! + Math.min(6, p?.facets[FACET_OF[m]]?.stability ?? 0) * 0.35 + (m !== "image" && lastModes.includes(m) ? 3 : 0) + rng() * 3;
    const mode = modes.length ? modes.reduce((a, b) => (cost(b) < cost(a) ? b : a)) : avail.includes("image") ? "image" : "traits";
    const q = makeQuestion(s, mode, distPool, rng);
    const alt = mode === "image" ? firstAlt ?? altImage(s, rng, p?.shown) : undefined;
    return { kind, species: s, q: alt ? withImage(q, alt) : q, recallHard: level === "hard" && !!p && stability(p) >= 10 };
  }
  function contrast(s: Species, partner: Species): Step {
    const base = makeQuestion(s, "doppel", [s, partner, ...distPool], rng), alt = altImage(s, rng, prog.get(s.id)?.shown), q = alt ? withImage(base, alt) : base;
    return { kind: "contrast", species: s, partner, q: { ...q, prompt: { ...q.prompt, text: `Wer ist das: ${s.names.german} oder ${partner.names.german}?` }, options: shuffle([s, partner], rng).map((x) => ({ id: x.id, label: x.names.german, sub: x.names.scientific })) } };
  }
  function pairStep(s: Species, partner: Species): Step {
    return { kind: "contrast", species: s, partner, q: pairQuestion(s, partner, rng, (x) => altImage(x, rng, prog.get(x.id)?.shown) ?? x.media.primaryImage!) };
  }
}
/** Grundkosten je Frageart: niedriger = öfter. */
const MODE_COST: Partial<Record<QMode, number>> = { image: 0, audio: 0.8, sex: 0.4, stage: 2, hints: 2.6, traits: 3.4 };
/** Verwechslung in einer der beiden Richtungen eingetragen? */
const partnersMutual = (a: Species, b: Species) => partnersOf(a).includes(b.id) || partnersOf(b).includes(a.id);

/** Ansichten, die in den Steckbrief gehören, an denen man die Art aber nicht fair bestimmen kann (Gelege, Nester, Spuren, Präparat-Details). */
const NOT_FOR_ID = /^(Gelege|Nest|Nesthügel|Kokon|Laich|Laichballen|Eikapsel|Eiablage|Kotsandhaufen|Maulwurfshügel|Fraß.*|Flügelfeder|Flügelmuster|Hinterleibsanhänge|Hinterende|Farbvarianten|Hexenei.*|Wurzelknollen|Ährchen|Blattwimpern|Horstbasis|Schloss mit Löffel|Sohle|Vergrößerung|Wohnröhre.*|am Bau|im Nest|Alte Fruchtkörper|Knospe|Leisten|Ring|Stachel)$/;

/** Alle Fotos, an denen man die Art fair bestimmen kann; das Hauptfoto zuerst. */
export function photosOf(s: Species): MediaAsset[] {
  const m = s.media, young = larvaeUnfit(s) ? [] : m.juvenileOrLarvaImages ?? [];
  const all = [m.primaryImage, m.maleImage, m.femaleImage, ...young, ...(m.detailImages ?? []).filter((d) => !NOT_FOR_ID.test(d.detailLabel))].filter((x): x is MediaAsset => !!x);
  return all.filter((x, i) => all.findIndex((y) => y.url === x.url) === i);
}
/** Nächstes Foto: noch nie gezeigte zuerst, sonst das am längsten nicht gezeigte. undefined = Hauptfoto. */
export function altImage(s: Species, rng: Rng, shown: string[] = []): MediaAsset | undefined {
  const all = photosOf(s); if (!all.length) return undefined;
  const unseen = all.filter((x) => !shown.includes(x.url));
  const pick = unseen.length ? unseen[Math.floor(rng() * unseen.length)]! : all.reduce((a, b) => (shown.indexOf(b.url) < shown.indexOf(a.url) ? b : a));
  return pick.url === s.media.primaryImage?.url ? undefined : pick;
}
function withImage(q: Question, img: MediaAsset): Question { return { ...q, prompt: { ...q.prompt, image: img } }; }
/** Bildpaar „A oder B?“ – nur bei zwei Fotos und Arten, die mit bloßem Auge trennbar sind (sonst ein Ratespiel). */
const canContrast = (a: Species, b: Species) => !!a.media.primaryImage && !!b.media.primaryImage && fieldLevel(a) === "species" && fieldLevel(b) === "species";

/** Vortest: Foto (sonst Stimme/Steckbrief) + 4 Namen + „Weiß ich nicht“. Wer die Art kennt, muss sie nicht einüben. */
export function pretestQuestion(s: Species, all: Species[], r: Rng, hard = false): Question {
  const q = speciesPretest(s, all, r, hard); const lvl = fieldLevel(s);
  if (lvl === "species") return q;
  // Nur gattungs-/familiengenau bestimmbar: nach dieser Stufe fragen, „Weiß ich nicht“ bleibt.
  const t = toTaxonQuestion(q, s, lvl, all, r);
  return { ...t, prompt: { ...t.prompt, text: `Kennst du diese ${LEVEL_DE[lvl]}?` }, options: [...t.options, { id: DONT_KNOW, label: "Weiß ich nicht" }] };
}

function speciesPretest(s: Species, all: Species[], r: Rng, hard: boolean): Question {
  // Wer in der Gruppe schon viel erkennt, bekommt echte Doppelgänger zur Auswahl – sonst wird Raten als Wissen verbucht.
  const others = distractors(s, all, 3, r, hard ? undefined : (x) => x.taxonomy.genus !== s.taxonomy.genus);
  const options = [...shuffle([s, ...others], r).map((x) => ({ id: x.id, label: x.names.german, sub: x.names.scientific })), { id: DONT_KNOW, label: "Weiß ich nicht" }];
  const base = { key: `${s.id}:pretest:${Math.floor(r() * 1e9)}`, speciesId: s.id, answerType: "species" as const, correctId: s.id, options, explanation: "" };
  if (s.media.primaryImage) return { ...base, mode: "image", prompt: { text: "Kennst du diese Art?", image: s.media.primaryImage } };
  if (s.audio?.songUrl) return { ...base, mode: "audio", prompt: { text: "Kennst du diese Stimme?", audioUrl: s.audio.songUrl } };
  return { ...base, mode: "traits", prompt: { text: "Kennst du diese Art?", lines: [s.identification.summary.replaceAll(s.names.german, "Diese Art")] } };
}

export const relativeText = (rel: Relative, s: Species) =>
  `Wie ${rel.species.names.german}, die du schon kennst: beide gehören zur ${LEVEL_DE[rel.rank]} ${TAXA_DE[s.taxonomy[rel.rank]] ?? s.taxonomy[rel.rank]}.`;
