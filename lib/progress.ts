/**
 * Ein Lernermodell für die ganze App: je Art ein Datensatz mit FSRS-Zustand je Facette
 * (Sehen, Hören, Merkmale). Lernrunde und „Frei üben“ schreiben ausschließlich hierüber.
 */
import type { FSRSState, Rating } from "./types";
import { newState, review, retrievability } from "./srs";
import type { QMode } from "./quiz";

export type Facet = "visual" | "acoustic" | "text";
export const FACET_OF: Record<QMode, Facet> = {
  image: "visual", sex: "visual", stage: "visual", doppel: "visual", pair: "visual",
  audio: "acoustic", traits: "text", hints: "text", taxonomy: "text", legal: "text",
};

export interface Progress {
  speciesId: string;
  facets: Partial<Record<Facet, FSRSState>>;
  /** frühester Fälligkeitstermin aller Facetten (indiziert) */
  due: number;
  seen: number; wrong: number; lastWrongAt?: number;
  introducedAt: number; lastAt: number;
  /** beim Vortest sofort erkannt */
  knewIt?: boolean;
  /** zuletzt gezeigte Fotos (URLs, neuestes zuletzt) – damit Wiederholungen andere Bilder zeigen */
  shown?: string[];
}

export type Level = "new" | "learning" | "solid";
export const LEVEL_LABEL: Record<Level, string> = { new: "neu", learning: "im Aufbau", solid: "sicher" };
const DAY = 86_400_000;

/** Ratewahrscheinlichkeit einbeziehen: Zweier-Auswahl und „unsicher“ zählen nur als „Schwer“. */
export function ratingFor(correct: boolean, mode: QMode, knewIt = false, unsure = false): Rating {
  if (!correct) return 1;
  if (unsure) return 2;
  if (knewIt) return 4;
  return mode === "doppel" || mode === "pair" ? 2 : 3;
}

export function introduce(speciesId: string, now: number): Progress {
  return { speciesId, facets: {}, due: now, seen: 0, wrong: 0, introducedAt: now, lastAt: now };
}

/** Antwort verbuchen. `graded=false`: nur Zähler (z. B. zweite Abfrage derselben Art in einer Runde). */
export function recordAnswer(p: Progress | undefined, a: { speciesId: string; mode: QMode; correct: boolean; now: number; graded?: boolean; knewIt?: boolean; unsure?: boolean; image?: string }): Progress {
  const base = p ?? introduce(a.speciesId, a.now);
  const facet = FACET_OF[a.mode];
  const facets = { ...base.facets };
  if (a.graded !== false) facets[facet] = review(facets[facet] ?? newState(a.now), ratingFor(a.correct, a.mode, a.knewIt, a.unsure), a.now);
  const dues = Object.values(facets).map((f) => f!.due);
  return { ...base, facets, due: dues.length ? Math.min(...dues) : base.due, seen: base.seen + 1, wrong: base.wrong + (a.correct ? 0 : 1),
    lastWrongAt: a.correct ? base.lastWrongAt : a.now, lastAt: a.now, knewIt: base.knewIt || a.knewIt, shown: remember(base.shown, a.image) };
}
/** Foto als gezeigt merken (höchstens 12 je Art). */
export const remember = (shown: string[] | undefined, url?: string) => (url ? [...(shown ?? []).filter((u) => u !== url), url].slice(-12) : shown);

/** Wichtigste Facette = Sehen (Erkennen draußen); sonst die stabilste vorhandene. */
export function mainState(p: Progress): FSRSState | undefined {
  return p.facets.visual ?? Object.values(p.facets).sort((a, b) => b!.stability - a!.stability)[0];
}
export function stability(p: Progress): number { return mainState(p)?.stability ?? 0; }

export function level(p: Progress | undefined, now = Date.now()): Level | undefined {
  if (!p) return undefined;
  const st = mainState(p); if (!st) return "new";
  if (st.stability >= 21 && retrievability(st, now) >= 0.85) return "solid";
  return st.stability >= 2 ? "learning" : "new";
}

export function isWeak(p: Progress, now = Date.now()): boolean {
  if (p.lastWrongAt && now - p.lastWrongAt < 30 * DAY) return true;
  const st = mainState(p); return !!st && st.reps > 0 && retrievability(st, now) < 0.6;
}

export function countLevels(ids: Iterable<string>, prog: ReadonlyMap<string, Progress>, now = Date.now()) {
  const c = { new: 0, learning: 0, solid: 0, total: 0 };
  for (const id of ids) { c.total++; const l = level(prog.get(id), now); if (l) c[l]++; }
  return c;
}
