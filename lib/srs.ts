import { fsrs, createEmptyCard, Rating as R, State, type Card, type Grade } from "ts-fsrs";
import type { CardTemplate, Flashcard, FSRSState, Rating, Species } from "./types";

const scheduler = fsrs({ request_retention: 0.9, enable_fuzz: true });

export const TEMPLATES: Record<CardTemplate, { label: string; needs?: (s: Species) => boolean }> = {
  "photo→name": { label: "Foto → Name", needs: (s) => !!s.media.primaryImage },
  "german→latin": { label: "Deutsch → Wissenschaftlich" },
  "traits→name": { label: "Merkmale → Name" },
  "audio→name": { label: "Stimme → Name", needs: (s) => !!s.audio?.songUrl },
  taxonomy: { label: "Art → Familie/Ordnung" },
  legal: { label: "Art → Schutzstatus" },
};

const toState = (c: Card): FSRSState => ({ due: c.due.getTime(), stability: c.stability, difficulty: c.difficulty,
  elapsedDays: c.elapsed_days, scheduledDays: c.scheduled_days, reps: c.reps, lapses: c.lapses, state: c.state as FSRSState["state"],
  lastReview: c.last_review?.getTime(), learningSteps: c.learning_steps } as FSRSState);
const fromState = (s: FSRSState): Card => ({ ...createEmptyCard(), due: new Date(s.due), stability: s.stability, difficulty: s.difficulty,
  elapsed_days: s.elapsedDays, scheduled_days: s.scheduledDays, reps: s.reps, lapses: s.lapses, state: s.state as State,
  last_review: s.lastReview ? new Date(s.lastReview) : undefined, learning_steps: (s as FSRSState & { learningSteps?: number }).learningSteps ?? 0 });

export const newState = (now = Date.now()): FSRSState => toState(createEmptyCard(new Date(now)));

const GRADE: Record<Rating, Grade> = { 1: R.Again, 2: R.Hard, 3: R.Good, 4: R.Easy };
export function review(s: FSRSState, rating: Rating, now = Date.now()): FSRSState {
  return toState(scheduler.next(fromState(s), new Date(now), GRADE[rating]).card);
}
/** Vorschau der nächsten Intervalle je Bewertung (für die Buttons). */
export function preview(s: FSRSState, now = Date.now()): Record<Rating, number> {
  const r = scheduler.repeat(fromState(s), new Date(now));
  return { 1: r[R.Again].card.due.getTime() - now, 2: r[R.Hard].card.due.getTime() - now, 3: r[R.Good].card.due.getTime() - now, 4: r[R.Easy].card.due.getTime() - now };
}
/** Abrufwahrscheinlichkeit jetzt (Vergessenskurve). */
export function retrievability(s: FSRSState, now = Date.now()): number {
  if (s.state === 0) return 0;
  return scheduler.get_retrievability(fromState(s), new Date(now), false) as number;
}
/** Lernstufe 0–4 für Baum/Statistik aus Stabilität. */
export function masteryLevel(s: FSRSState): 0 | 1 | 2 | 3 | 4 {
  if (s.reps === 0) return 0; if (s.stability < 2) return 1; if (s.stability < 10) return 2; if (s.stability < 45) return 3; return 4;
}
export function fmtInterval(ms: number): string {
  const m = ms / 60000; if (m < 60) return `${Math.max(1, Math.round(m))} min`; const h = m / 60; if (h < 24) return `${Math.round(h)} h`;
  const d = h / 24; if (d < 31) return `${Math.round(d)} T`; if (d < 365) return `${Math.round(d / 30)} Mo`; return `${(d / 365).toFixed(1)} J`;
}

export function makeCards(deckId: string, species: Species[], templates: CardTemplate[], now = Date.now()): Flashcard[] {
  return species.flatMap((s) => templates.filter((t) => TEMPLATES[t].needs?.(s) ?? true)
    .map((t) => ({ id: `${deckId}:${s.id}:${t}`, speciesId: s.id, deckId, template: t, fsrs: newState(now) })));
}
