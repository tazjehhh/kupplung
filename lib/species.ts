import type { GroupId, Species } from "@/lib/types";
import { GROUPS } from "@/lib/types";
import { SPECIES_DATA } from "@/lib/species-data";

export const ALL_SPECIES: Species[] = [...SPECIES_DATA].sort((a, b) => a.id.localeCompare(b.id));

export function countByGroup(list: Species[] = ALL_SPECIES): Record<GroupId, number> {
  const out = Object.fromEntries(Object.keys(GROUPS).map((g) => [g, 0])) as Record<GroupId, number>;
  for (const s of list) out[s.group]++;
  return out;
}

export { validateSpecies } from "@/lib/validate";
