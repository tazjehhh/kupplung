import { describe, it, expect } from "vitest";
import { ALL_SPECIES, validateSpecies, countByGroup } from "./species";

describe("Artdaten", () => {
  it("alle Einträge sind strukturell gültig und IDs eindeutig", () => {
    expect(ALL_SPECIES.flatMap(validateSpecies)).toEqual([]);
    expect(new Set(ALL_SPECIES.map((s) => s.id)).size).toBe(ALL_SPECIES.length);
  });
  it("zählt je Gruppe", () => expect(countByGroup().birds).toBe(ALL_SPECIES.length));
});
