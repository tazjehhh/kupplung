import type { GroupId, Species } from "@/lib/types";
import { GROUPS } from "@/lib/types";
import birds from "@/data/species/birds.json";

export const ALL_SPECIES: Species[] = [...(birds as unknown as Species[])];

export function countByGroup(list: Species[] = ALL_SPECIES): Record<GroupId, number> {
  const out = Object.fromEntries(Object.keys(GROUPS).map((g) => [g, 0])) as Record<GroupId, number>;
  for (const s of list) out[s.group]++;
  return out;
}

/** Strukturelle Prüfung: Pflichtregeln aus dem Datenmodell. Gibt Fehlermeldungen zurück. */
export function validateSpecies(s: Species): string[] {
  const e: string[] = [];
  const m = s.id.match(/^DE-[A-Z]{3}-\d{3}$/);
  if (!m) e.push(`${s.id}: ID-Format`);
  if (s.names.scientific !== `${s.taxonomy.genus} ${s.taxonomy.species}`) e.push(`${s.id}: Binomen ≠ Taxonomie`);
  if (s.identification.sexualDimorphism.hasDimorphism &&
      !(s.identification.sexualDimorphism.maleTraits?.length && s.identification.sexualDimorphism.femaleTraits?.length))
    e.push(`${s.id}: Dimorphismus ohne ♂/♀-Merkmale`);
  if (s.group === "birds" && !s.audio) e.push(`${s.id}: Vogel ohne Audio-Eintrag`);
  return e;
}
