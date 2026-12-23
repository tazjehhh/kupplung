import Link from "next/link";
import type { Species } from "@/lib/types";
import { focusStyle } from "@/lib/media";
import { RedListBadge } from "./Badges";

/** Schaukasten statt Standard-Card: Gestaltungsdetail je Großgruppe. */
export function SpecimenCard({ s }: { s: Species }) {
  const img = s.media.primaryImage;
  const plant = s.group === "plants", insect = s.group === "arthropods";
  return (
    <Link href={`/art/${s.id}`} className="card group relative block overflow-hidden transition-colors hover:border-accent">
      <div className="relative aspect-[4/3] overflow-hidden bg-bg"
        style={insect ? { backgroundImage: "linear-gradient(var(--line) 1px,transparent 1px),linear-gradient(90deg,var(--line) 1px,transparent 1px)", backgroundSize: "10px 10px" } : undefined}>
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img.thumbnailUrl ?? img.url} alt={img.caption} loading="lazy" style={focusStyle(img)} className="h-full w-full object-cover" />
        ) : <div className="font-display grid h-full place-items-center text-4xl text-line">{s.names.german[0]}</div>}
        {plant && <><span aria-hidden className="absolute left-3 top-2 h-3 w-12 rotate-[-8deg] bg-[#e9dfc0]/80" /><span aria-hidden className="absolute bottom-2 right-3 h-3 w-12 rotate-[6deg] bg-[#e9dfc0]/80" />
          <span className="stamp absolute bottom-3 left-3 bg-surface/80 text-[8px]">Herbarium Germanicum</span></>}
        {insect && <span aria-hidden className="absolute left-1/2 top-3 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[#9E2A2B] shadow ring-1 ring-black/30" />}
        <span className="absolute right-2 top-2"><RedListBadge s={s} /></span>
      </div>
      <div className="p-3">
        <h3 className="font-display text-xl leading-tight text-primary">{s.names.german}</h3>
        <p className="latin text-sm text-soft">{s.names.scientific}</p>
        <p className="mono mt-2 flex justify-between text-[10px] text-soft"><span>{s.catalogNumber}</span><span>{s.taxonomy.family}</span></p>
      </div>
    </Link>
  );
}
