import { describe, expect, it } from "vitest";
import { ALL_SPECIES } from "./species";
import { mulberry } from "./quiz";
import { applyAnswer, focusPool, nextStep, type LearnState, type SessionCtx } from "./learn";

function simulate(states: Map<string, LearnState>, correct: (i: number) => boolean, n = 14, now = Date.UTC(2026, 4, 10)) {
  const ctx: SessionCtx = { all: ALL_SPECIES, pool: focusPool(ALL_SPECIES, "group:birds", states, 5), states, now, rng: mulberry(7), log: [] };
  const kinds: string[] = [];
  for (let i = 0; i < n; i++) {
    const st = nextStep(ctx); if (!st) break; kinds.push(st.kind);
    const ok = st.kind === "discover" ? true : correct(i);
    states.set(st.species.id, applyAnswer(states.get(st.species.id), st.species.id, st.kind, ok, 3000, now));
    ctx.log.push({ id: st.species.id, kind: st.kind, correct: ok });
    expect(st.q.options.some((o) => o.id === st.q.correctId)).toBe(true);
  }
  return { kinds, ctx };
}

describe("Lernrunde", () => {
  it("startet mit Entdecken, fragt Neues später wieder ab, max. 4 neue", () => {
    const { kinds, ctx } = simulate(new Map(), () => true);
    expect(kinds[0]).toBe("discover");
    expect(kinds.filter((k) => k === "discover").length).toBeLessThanOrEqual(4);
    expect(kinds).toContain("recall");
    const first = ctx.log[0]!.id; expect(ctx.log.filter((l) => l.id === first).length).toBeGreaterThanOrEqual(2);
  });
  it("bremst neue Arten bei vielen Fehlern", () => {
    const good = simulate(new Map(), () => true).kinds.filter((k) => k === "discover").length;
    const bad = simulate(new Map(), () => false).kinds.filter((k) => k === "discover").length;
    expect(bad).toBeLessThan(good);
  });
  it("Fokus „Jetzt draußen“ filtert nach Monat", () => {
    const dec = focusPool(ALL_SPECIES, "season", new Map(), 12), jun = focusPool(ALL_SPECIES, "season", new Map(), 6);
    expect(jun.length).toBeGreaterThan(dec.length);
  });
});
