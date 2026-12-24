import { describe, expect, it } from "vitest";
import { matchTyped, norm } from "./answer";
import { ALL_SPECIES } from "./species";

const by = (g: string) => ALL_SPECIES.find((s) => s.names.german === g)!;

describe("getippte Antworten", () => {
  it("normalisiert Umlaute, Leerzeichen und Groß-/Kleinschreibung", () => {
    expect(norm(" Grüner Knollenblätterpilz ")).toBe("gruenerknollenblaetterpilz");
  });
  it("akzeptiert deutschen und wissenschaftlichen Namen", () => {
    const s = by("Steinpilz");
    expect(matchTyped("steinpilz", s, ALL_SPECIES).correct).toBe(true);
    expect(matchTyped("Boletus edulis", s, ALL_SPECIES).correct).toBe(true);
  });
  it("verzeiht kleine Tippfehler, aber nicht bei kurzen Namen", () => {
    expect(matchTyped("Knollenblaterpilz grüner", by("Grüner Knollenblätterpilz"), ALL_SPECIES).correct).toBe(false);
    expect(matchTyped("Gruener Knolenblätterpilz", by("Grüner Knollenblätterpilz"), ALL_SPECIES).correct).toBe(true);
    expect(matchTyped("Zunderschwam", by("Zunderschwamm"), ALL_SPECIES)).toMatchObject({ correct: true, exact: false });
  });
  it("erkennt, wenn eine andere Art gemeint war", () => {
    const r = matchTyped("Gallenröhrling", by("Steinpilz"), ALL_SPECIES);
    expect(r.correct).toBe(false);
    expect(r.species?.names.german).toBe("Gallenröhrling");
  });
  it("Umlaute ausgeschrieben, Binomen mit Tippfehler", () => {
    const s = by("Mönchsgrasmücke");
    expect(matchTyped("monchsgrasmuecke", s, ALL_SPECIES).correct).toBe(true);
    expect(matchTyped("sylvia atricapila", s, ALL_SPECIES).correct).toBe(true);
    expect(matchTyped("Amsel", s, ALL_SPECIES).correct).toBe(false);
  });
  it("Unsinn bleibt falsch", () => {
    expect(matchTyped("xyz", by("Steinpilz"), ALL_SPECIES)).toMatchObject({ correct: false, species: undefined });
  });
  it("nimmt eindeutige Kurznamen an, mehrdeutige nicht", () => {
    const end = (e: string) => ALL_SPECIES.find((s) => s.names.german.endsWith(` ${e}`))!;
    expect(matchTyped("Efeu", end("Efeu"), ALL_SPECIES).correct).toBe(true);
    expect(matchTyped("T. merula", by("Amsel"), ALL_SPECIES).correct).toBe(true);
    expect(matchTyped("Hahnenfuß", by("Scharfer Hahnenfuß"), ALL_SPECIES).correct).toBe(ALL_SPECIES.filter((s) => s.names.german.endsWith("Hahnenfuß")).length === 1);
    expect(matchTyped("Meise", by("Kohlmeise"), ALL_SPECIES).correct).toBe(false);
  });
});
