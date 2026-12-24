"use client";
import { useState } from "react";
import type { MediaAsset, Species } from "@/lib/types";
import { Binocular } from "@/components/lab/Binocular";
import { Photo } from "@/components/ui/Photo";
import { MarkedPhoto } from "@/components/ui/MarkedPhoto";
import { spotsFor } from "@/lib/spots";

type Tab = { key: string; label: string; asset: MediaAsset };

/** Präparate-Fenster mit Labor-Tabs: Habitus / ♂ / ♀ / Jugendstadien / Details + ♂-♀-Vergleich. */
export function MorphViewer({ s }: { s: Species }) {
  const m = s.media;
  const tabs: Tab[] = [
    ...(m.primaryImage ? [{ key: "habitus", label: "Habitus", asset: m.primaryImage }] : []),
    ...(m.maleImage ? [{ key: "m", label: "♂ Männchen", asset: m.maleImage }] : []),
    ...(m.femaleImage ? [{ key: "f", label: "♀ Weibchen", asset: m.femaleImage }] : []),
    ...(m.juvenileOrLarvaImages ?? []).map((a, i) => ({ key: `j${i}`, label: a.caption.split("–").pop()!.trim(), asset: a })),
    ...(m.detailImages ?? []).map((a, i) => ({ key: `d${i}`, label: a.detailLabel, asset: a })),
  ];
  const spots = spotsFor(s, m.primaryImage);
  const canSplit = !!(m.maleImage && m.femaleImage);
  const [cur, setCur] = useState(tabs[0]?.key ?? "");
  const t = tabs.find((x) => x.key === cur);
  if (!tabs.length) return (
    <div className="card grid aspect-[3/2] place-items-center p-6 text-center">
      <div><p className="font-display text-6xl text-line">{s.names.german[0]}</p>
        <p className="mono mt-2 text-xs text-soft">Noch kein Foto vorhanden</p></div></div>);
  const detail = m.detailImages?.find((d) => d === t?.asset);
  return (
    <div>
      {cur === "split" && canSplit ? (
        <div className="space-y-3">{([["♂", m.maleImage!], ["♀", m.femaleImage!]] as const).map(([sex, a]) => (
          <figure key={sex}><Photo src={a.url} alt={a.caption} maxSvh={38} /><figcaption className="mono mt-1 text-xs text-accent">{sex}</figcaption></figure>))}</div>
      ) : t?.key === "habitus" && spots.length ? <div className="-mx-4 sm:mx-0"><MarkedPhoto src={t.asset.url} alt={t.asset.caption} spots={spots} maxSvh={52} why /></div>
      : t && <Binocular key={t.key} src={t.asset.url} alt={t.asset.caption} hotspots={detail && "hotspots" in detail ? detail.hotspots : []} />}
      {tabs.length > 1 && <div role="tablist" aria-label="Ansicht" className="mt-3 flex gap-1 overflow-x-auto ">
        {tabs.map((x) => (
          <button key={x.key} role="tab" aria-selected={cur === x.key} onClick={() => setCur(x.key)}
            className={`min-h-11 shrink-0 border px-3 text-[15px] font-medium ${cur === x.key ? "border-[#14171A] bg-mark text-onmark" : "border-line bg-surface"}`}>{x.label}</button>))}
        {canSplit && <button role="tab" aria-selected={cur === "split"} onClick={() => setCur("split")}
          className={`min-h-11 shrink-0 border px-3 text-[15px] font-medium ${cur === "split" ? "border-[#14171A] bg-mark text-onmark" : "border-line bg-surface"}`}>♂ | ♀ Vergleich</button>}
      </div>}
    </div>
  );
}
