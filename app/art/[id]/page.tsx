import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ALL_SPECIES, SPECIES_BY_ID } from "@/lib/species";
import { TAXA_DE } from "@/lib/taxa-de";
import { Dossier, type ConfusionInfo, type Crumb } from "@/components/archive/Dossier";

export const generateStaticParams = () => ALL_SPECIES.map((s) => ({ id: s.id }));
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params; const s = SPECIES_BY_ID.get(id);
  return { title: s ? `${s.names.german} (${s.names.scientific}) · Naturkabinett` : "Naturkabinett" };
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const s = SPECIES_BY_ID.get(id);
  if (!s) notFound();
  // Alles, was das Dossier von anderen Arten braucht, wird hier aufgelöst – so landet nicht der ganze Katalog im Browser-Bundle.
  const confusions: ConfusionInfo[] = s.identification.confusionSpecies.map((cs) => {
    const o = cs.speciesId ? SPECIES_BY_ID.get(cs.speciesId) : undefined;
    return { name: o?.names.german ?? cs.speciesName, criteria: cs.distinctionCriteria, id: o?.id, thumb: o?.media.primaryImage?.url };
  });
  const crumbs: Crumb[] = (["class", "order", "family"] as const).map((rank) => ({ rank, name: s.taxonomy[rank], label: TAXA_DE[s.taxonomy[rank]] ?? s.taxonomy[rank] }));
  return <Dossier s={s} confusions={confusions} crumbs={crumbs} />;
}
