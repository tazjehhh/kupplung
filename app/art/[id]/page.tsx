import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ALL_SPECIES } from "@/lib/species";
import { Dossier } from "@/components/archive/Dossier";

export const generateStaticParams = () => ALL_SPECIES.map((s) => ({ id: s.id }));
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params; const s = ALL_SPECIES.find((x) => x.id === id);
  return { title: s ? `${s.names.german} (${s.names.scientific}) · Naturkabinett` : "Naturkabinett" };
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const s = ALL_SPECIES.find((x) => x.id === id);
  if (!s) notFound();
  return <Dossier s={s} />;
}
