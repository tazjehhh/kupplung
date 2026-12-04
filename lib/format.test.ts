import { describe, it, expect } from "vitest";
import { normalize, taxonomicSplit } from "./format";
import type { Species } from "./types";
const t = (family: string, genus: string, species: string) => ({ taxonomy: { domain: "E", kingdom: "Animalia", phylum: "Chordata", class: "Aves", order: "Passeriformes", family, genus, species }, names: { scientific: `${genus} ${species}` } }) as unknown as Species;
describe("format", () => {
  it("normalisiert Umlaute & ß", () => expect(normalize("Mönchsgrasmücke Straße")).toBe("monchsgrasmucke strasse"));
  it("findet die Trennungsebene", () => {
    expect(taxonomicSplit([t("Phylloscopidae", "Phylloscopus", "collybita"), t("Phylloscopidae", "Phylloscopus", "trochilus")])).toMatchObject({ shared: "Gattung", splitsAt: "Art" });
    expect(taxonomicSplit([t("Turdidae", "Turdus", "merula"), t("Sturnidae", "Sturnus", "vulgaris")])).toMatchObject({ shared: "Ordnung", splitsAt: "Familie" });
  });
});
