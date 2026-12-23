import type { Species } from "./types.ts";

const PREFIX: Record<Species["group"], string> = {
  plants: "PLA", mammals: "MAM", amphibians: "AMP", reptiles: "REP", birds: "AVE", arthropods: "ART", fish: "FIS",
  lampreys: "LAM", mollusks: "MOL", annelids: "ANN", cnidarians: "CNI", platyhelminthes: "PLH", echinoderms: "ECH", fungi: "FUN",
};
const RL = ["0", "1", "2", "3", "G", "R", "V", "*", "D", "nb", "♦"];
const nonEmpty = (v: unknown) => typeof v === "string" ? v.trim().length > 0 : Array.isArray(v) ? v.length > 0 : v != null;

/** Strukturelle Pflichtregeln des Datenmodells. Gibt Fehlermeldungen zurück (leer = gültig). */
export function validateSpecies(s: Species): string[] {
  const e: string[] = []; const id = s.id ?? "?";
  if (!new RegExp(`^DE-${PREFIX[s.group]}-\\d{3}$`).test(id)) e.push(`${id}: ID-Format/Präfix (erwartet DE-${PREFIX[s.group]}-NNN)`);
  if (s.catalogNumber !== `NK-${id}`) e.push(`${id}: catalogNumber muss NK-${id} sein`);
  const sci = s.names?.scientific ?? "";
  if (sci !== `${s.taxonomy?.genus} ${s.taxonomy?.species}`) e.push(`${id}: Binomen ≠ genus+species`);
  for (const [k, v] of Object.entries({ german: s.names?.german, authorYear: s.names?.authorYear, summary: s.identification?.summary,
    keyTraits: s.identification?.keyDiagnosticTraits, habitats: s.ecology?.habitats, distribution: s.ecology?.distributionGermany,
    phenology: s.ecology?.phenologyMonths, diet: s.group === "plants" ? "-" : s.ecology?.dietOrNutrition, role: s.ecology?.ecologicalRole,
    legal: s.conservation?.legalSummary, family: s.taxonomy?.family, order: s.taxonomy?.order, class: s.taxonomy?.class }))
    if (!nonEmpty(v)) e.push(`${id}: Pflichtfeld ${k} leer`);
  if ((s.identification?.keyDiagnosticTraits?.length ?? 0) < 2) e.push(`${id}: mind. 2 Schlüsselmerkmale`);
  if (!s.identification?.confusionSpecies?.length) e.push(`${id}: mind. 1 Verwechslungsart`);
  const sd = s.identification?.sexualDimorphism;
  if (sd?.hasDimorphism && !(sd.maleTraits?.length && sd.femaleTraits?.length)) e.push(`${id}: Dimorphismus ohne ♂/♀-Merkmale`);
  const ds = s.identification?.developmentalStages;
  if (ds?.hasDistinctStages && !ds.stages?.length) e.push(`${id}: Stadien angekündigt, aber leer`);
  if (!s.ecology?.phenologyMonths?.every((m) => Number.isInteger(m) && m >= 1 && m <= 12)) e.push(`${id}: Monate 1–12`);
  const regions = ["nordsee", "ostsee", "tiefland", "mittelgebirge", "alpen"];
  if (!s.ecology?.distributionRegions?.length || !s.ecology.distributionRegions.every((r) => regions.includes(r))) e.push(`${id}: distributionRegions ⊂ ${regions.join("/")}`);
  if (!RL.includes(s.conservation?.redListGermany)) e.push(`${id}: Rote-Liste-Code`);
  if (s.group === "birds" && !s.audio?.acousticDescription) e.push(`${id}: Vogel ohne Lautbeschreibung`);
  if (![1, 2, 3, 4, 5].includes(s.learningMeta?.difficulty)) e.push(`${id}: difficulty 1–5`);
  return e;
}
