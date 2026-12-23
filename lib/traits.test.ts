import { describe, expect, it } from "vitest";
import { ALL_SPECIES } from "./species";
import { traitKind } from "./traits";
import { availableModes, makeQuestion, mulberry } from "./quiz";

describe("Merkmale & Fragen", () => {
  it("trennt Aussehen von Größe, Stimme und Verhalten", () => {
    for (const [t, k] of [["Weißer Bürzel", "body"], ["1,7–2,7 cm", "size"], ["Spannweite 3,5–4,5 cm", "size"], ["Ruf „kja“", "voice"], ["Taucht", "behaviour"],
      ["Trommelfell fast augengroß und nahe am Auge", "body"], ["Schackernder Ruf", "voice"], ["7–12 kurze Rückenstacheln", "body"], ["Breiter schwarzer Bartstreif („Helm“)", "body"]] as const) expect(traitKind(t), t).toBe(k);
  });
  it("„Wer bin ich?“ nennt immer ein sichtbares Körpermerkmal und nie die Ernährungsweise", () => {
    for (const s of ALL_SPECIES) {
      const h = makeQuestion(s, "hints", ALL_SPECIES, mulberry(1)).prompt.hints!;
      expect(h.some((x) => x.startsWith("Aussehen: ") && x.length > 12), s.names.german).toBe(true);
      expect(h.join(" ")).not.toMatch(/autotroph/i);
    }
  });
  it("Photoautotrophie steht nirgends mehr als Angabe bei Pflanzen", () => {
    for (const s of ALL_SPECIES) expect(JSON.stringify(s.ecology)).not.toMatch(/autotroph/i);
  });
  it("♂/♀-Frage fragt Art und Geschlecht", () => {
    for (const s of ALL_SPECIES) {
      if (!availableModes(s, ALL_SPECIES).includes("sex")) continue;
      const q = makeQuestion(s, "sex", ALL_SPECIES, mulberry(5));
      expect(q.options.length, s.id).toBe(4); expect(q.options.some((o) => o.id === q.correctId)).toBe(true);
    }
  });
});
