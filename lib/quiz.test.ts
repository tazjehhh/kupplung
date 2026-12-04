import { describe, it, expect } from "vitest";
import { ALL_SPECIES } from "./species";
import { makeQuestion, availableModes, fuzzyMatch, mulberry, nextQuestion, confusionPairs, redact } from "./quiz";

const r = mulberry(42);
describe("Quiz-Engine", () => {
  it("erzeugt für jede Art und jeden möglichen Modus gültige Fragen", () => {
    for (const s of ALL_SPECIES) for (const m of availableModes(s, ALL_SPECIES)) {
      const q = makeQuestion(s, m, ALL_SPECIES, r);
      expect(q.options.map((o) => o.id)).toContain(q.correctId);
      expect(new Set(q.options.map((o) => o.id)).size).toBe(q.options.length);
    }
  });
  it("Freitext toleriert Tippfehler, lehnt Fremdes ab", () => {
    const s = ALL_SPECIES.find((x) => x.id === "DE-AVE-001")!;
    expect(fuzzyMatch("Mönchsgrasmücke", s)).toBe("exact"); expect(fuzzyMatch("monchsgrasmuecke", s)).toBe("close");
    expect(fuzzyMatch("sylvia atricapila", s)).toBe("close"); expect(fuzzyMatch("Amsel", s)).toBe(false);
  });
  it("Hinweise verraten den Namen nicht", () => {
    const s = ALL_SPECIES[0]!; expect(redact(`Die ${s.names.german} ist`, s)).not.toContain(s.names.german);
  });
  it("adaptive Auswahl liefert Fragen und Verwechslungen werden gezählt", () => {
    expect(nextQuestion(ALL_SPECIES, ["traits", "taxonomy"], new Map(), [], r)).toBeDefined();
    const p = confusionPairs([{ speciesId: "A", given: "B", correct: false, modality: "visual", ms: 1 }, { speciesId: "A", given: "B", correct: false, modality: "visual", ms: 1 }], new Set(["B"]));
    expect(p[0]).toEqual({ truth: "A", given: "B", n: 2 });
  });
});
