// Automatisch erzeugt von scripts/gen-index.ts – nicht von Hand bearbeiten.
import type { Species } from "@/lib/types";
import d_birds_json from "@/data/species/birds.json";

export const SPECIES_DATA = [
  ...(d_birds_json as unknown as Species[]),
];
