import { describe, expect, it } from "vitest";
import { makeQuestion, availableModes, mulberry } from "./quiz";
import { pretestQuestion, DONT_KNOW } from "./learn";
import { ALL_SPECIES } from "./species";
import type { Species } from "./types";

const base = ALL_SPECIES.find((s) => s.names.german === "Gartenkreuzspinne")!;
const genusOnly: Species = { ...base, identification: { ...base.identification, fieldId: { level: "genus", note: "Epigyne nötig" } } };

describe("Feldbestimmbarkeit", () => {
  it("fragt bei nur gattungsgenau bestimmbaren Arten die Gattung ab", () => {
    const q = makeQuestion(genusOnly, "image", ALL_SPECIES, mulberry(1));
    expect(q.answerType).toBe("option");
    expect(q.correctId).toBe(base.taxonomy.genus);
    expect(q.prompt.text).toMatch(/Gattung/);
    expect(new Set(q.options.map((o) => o.id)).size).toBe(q.options.length);
    expect(q.options.some((o) => o.id === base.taxonomy.genus)).toBe(true);
  });
  it("lässt Systematik- und Rechtsfragen unverändert", () => {
    expect(makeQuestion(genusOnly, "legal", ALL_SPECIES, mulberry(2)).prompt.text).not.toMatch(/Gattung\?/);
  });
  it("keine Larven-Fragen bei Arthropoden", () => {
    const withLarva = ALL_SPECIES.filter((s) => s.group === "arthropods" && s.media.juvenileOrLarvaImages?.length);
    for (const s of withLarva) expect(availableModes(s, ALL_SPECIES)).not.toContain("stage");
  });
  it("füllt Alternativen auf, wenn der Fokus nur eine Gattung enthält", () => {
    const q = makeQuestion(genusOnly, "image", [genusOnly], mulberry(3));
    expect(q.options.length).toBe(4);
  });
  it("verrät bei Familienfragen die Familie nicht im Hinweis", () => {
    const fam: Species = { ...base, identification: { ...base.identification, fieldId: { level: "family", note: "x" } } };
    const q = makeQuestion(fam, "hints", ALL_SPECIES, mulberry(4));
    expect(q.prompt.hints!.join(" ")).not.toContain(base.taxonomy.family);
  });
  it("Vortest fragt ebenfalls nur die Gattung", () => {
    const q = pretestQuestion(genusOnly, ALL_SPECIES, mulberry(5));
    expect(q.correctId).toBe(base.taxonomy.genus);
    expect(q.options.at(-1)!.id).toBe(DONT_KNOW);
  });
});
