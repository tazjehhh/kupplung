"use client";
import { useState } from "react";
import type { MediaAsset, Species } from "@/lib/types";
import { Binocular } from "@/components/lab/Binocular";
import { SplitSlider } from "@/components/lab/SplitSlider";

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
      <div role="tablist" aria-label="Ansicht" className="-mx-1 mb-2 flex gap-1 overflow-x-auto px-1">
        {tabs.map((x) => (
          <button key={x.key} role="tab" aria-selected={cur === x.key} onClick={() => setCur(x.key)}
            className={`mono min-h-11 shrink-0 rounded-lg border px-3 text-xs transition-colors ${cur === x.key ? "border-accent bg-surface text-accent" : "border-line text-soft"}`}>{x.label}</button>))}
        {canSplit && <button role="tab" aria-selected={cur === "split"} onClick={() => setCur("split")}
          className={`mono min-h-11 shrink-0 rounded-lg border px-3 text-xs transition-colors ${cur === "split" ? "border-accent bg-surface text-accent" : "border-line text-soft"}`}>♂ | ♀ Vergleich</button>}
      </div>
      {cur === "split" && canSplit ? (
        <SplitSlider left={/* eslint-disable-next-line @next/next/no-img-element */<img src={m.maleImage!.url} alt={m.maleImage!.caption} className="h-full w-full object-cover" />}
          right={/* eslint-disable-next-line @next/next/no-img-element */<img src={m.femaleImage!.url} alt={m.femaleImage!.caption} className="h-full w-full object-cover" />} />
      ) : t && <Binocular key={t.key} src={t.asset.url} alt={t.asset.caption} hotspots={detail && "hotspots" in detail ? detail.hotspots : []} />}
    </div>
  );
}
