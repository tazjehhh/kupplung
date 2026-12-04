import { it, expect } from "vitest";
import { KEYS, isSpecies } from "./keys";
import { ALL_SPECIES } from "./species";
it("Schlüssel: alle Ziele existieren, keine Sackgassen, jede Art einmal erreichbar", () => {
  for (const k of KEYS) {
    const steps = new Map(k.steps.map((s) => [s.id, s])); const reached: string[] = [];
    const walk = (to: string) => { if (isSpecies(to)) { reached.push(to); return; } const s = steps.get(to); expect(s, `Schritt ${to}`).toBeDefined(); walk(s!.a.to); walk(s!.b.to); };
    walk(k.start);
    for (const id of reached) expect(ALL_SPECIES.some((s) => s.id === id), id).toBe(true);
    expect(new Set(reached).size).toBe(reached.length);
  }
});
