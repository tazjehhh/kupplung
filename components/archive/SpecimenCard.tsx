import Link from "next/link";
import type { Species } from "@/lib/types";
import { focusStyle } from "@/lib/media";
import { RedListBadge } from "./Badges";

/** Artkarte: Foto, Name, Familie. */
export function SpecimenCard({ s }: { s: Species }) {
  const img = s.media.primaryImage;
  return (
    <Link href={`/art/${s.id}`} className="card group relative block overflow-hidden transition-colors hover:border-accent">
      <div className="relative aspect-[4/3] overflow-hidden bg-bg">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img.thumbnailUrl ?? img.url} alt={img.caption} loading="lazy" style={focusStyle(img)} className="h-full w-full object-cover" />
        ) : <div className="font-display grid h-full place-items-center text-4xl text-line">{s.names.german[0]}</div>}
        <span className="absolute right-2 top-2"><RedListBadge s={s} /></span>
      </div>
      <div className="p-3">
        <h3 className="font-display text-xl leading-tight text-primary">{s.names.german}</h3>
        <p className="latin text-sm text-soft">{s.names.scientific}</p>
        <p className="mono mt-2 flex justify-between text-[13px] text-soft"><span>{s.catalogNumber}</span><span>{s.taxonomy.family}</span></p>
      </div>
    </Link>
  );
}
