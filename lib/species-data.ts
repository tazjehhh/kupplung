// Automatisch erzeugt von scripts/gen-index.ts – nicht von Hand bearbeiten.
import type { Species } from "@/lib/types";
import d_amphibians_json from "@/data/species/amphibians.json";
import d_annelids_json from "@/data/species/annelids.json";
import d_arthropods_1_json from "@/data/species/arthropods-1.json";
import d_arthropods_2_json from "@/data/species/arthropods-2.json";
import d_arthropods_3_json from "@/data/species/arthropods-3.json";
import d_birds_json from "@/data/species/birds.json";
import d_cnidarians_json from "@/data/species/cnidarians.json";
import d_echinoderms_json from "@/data/species/echinoderms.json";
import d_fish_json from "@/data/species/fish.json";
import d_fungi_json from "@/data/species/fungi.json";
import d_lampreys_json from "@/data/species/lampreys.json";
import d_mammals_json from "@/data/species/mammals.json";
import d_mollusks_json from "@/data/species/mollusks.json";
import d_plants_json from "@/data/species/plants.json";
import d_platyhelminthes_json from "@/data/species/platyhelminthes.json";
import d_reptiles_json from "@/data/species/reptiles.json";

export const SPECIES_DATA = [
  ...(d_amphibians_json as unknown as Species[]),
  ...(d_annelids_json as unknown as Species[]),
  ...(d_arthropods_1_json as unknown as Species[]),
  ...(d_arthropods_2_json as unknown as Species[]),
  ...(d_arthropods_3_json as unknown as Species[]),
  ...(d_birds_json as unknown as Species[]),
  ...(d_cnidarians_json as unknown as Species[]),
  ...(d_echinoderms_json as unknown as Species[]),
  ...(d_fish_json as unknown as Species[]),
  ...(d_fungi_json as unknown as Species[]),
  ...(d_lampreys_json as unknown as Species[]),
  ...(d_mammals_json as unknown as Species[]),
  ...(d_mollusks_json as unknown as Species[]),
  ...(d_plants_json as unknown as Species[]),
  ...(d_platyhelminthes_json as unknown as Species[]),
  ...(d_reptiles_json as unknown as Species[]),
];
