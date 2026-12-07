import type { GroupId, Species } from "@/lib/types";
import { GROUPS } from "@/lib/types";
import { SPECIES_DATA } from "@/lib/species-data";

export const ALL_SPECIES: Species[] = [...SPECIES_DATA].sort((a, b) => a.id.localeCompare(b.id));
export const SPECIES_BY_ID: ReadonlyMap<string, Species> = new Map(ALL_SPECIES.map((s) => [s.id, s]));
export const GROUP_IDS = Object.keys(GROUPS) as GroupId[];

/* Verwechslungsarten, die nur per Name angegeben sind, einmalig auf IDs auflösen. */
const BY_GERMAN = new Map(ALL_SPECIES.map((s) => [s.names.german, s.id]));
for (const s of ALL_SPECIES) for (const c of s.identification.confusionSpecies) if (!c.speciesId) { const id = BY_GERMAN.get(c.speciesName); if (id) c.speciesId = id; }

export const nameOf = (id: string) => SPECIES_BY_ID.get(id)?.names.german ?? id;

export function countByGroup(list: Species[] = ALL_SPECIES): Record<GroupId, number> {
  const out = Object.fromEntries(GROUP_IDS.map((g) => [g, 0])) as Record<GroupId, number>;
  for (const s of list) out[s.group]++;
  return out;
}

export { validateSpecies } from "@/lib/validate";
