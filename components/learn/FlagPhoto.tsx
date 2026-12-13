"use client";
import { useState } from "react";
import { Flag, Check } from "lucide-react";
import { FLAG_REASONS, flagPhoto } from "@/lib/photo-flags";
import type { MediaAsset } from "@/lib/types";

/** Kleiner Melde-Knopf unter einem Foto; die Meldungen sammelt „Meins“. */
export function FlagPhoto({ speciesId, image }: { speciesId: string; image: MediaAsset }) {
  const [state, setState] = useState<"idle" | "open" | "done">("idle");
  if (state === "done") return <p className="mono inline-flex min-h-11 items-center gap-1 text-xs text-soft"><Check size={14} strokeWidth={1.5} aria-hidden />Foto gemeldet – danke</p>;
  if (state === "idle") return <button onClick={() => setState("open")} className="mono inline-flex min-h-11 items-center gap-1 text-xs text-soft underline-offset-4 hover:underline"><Flag size={14} strokeWidth={1.5} aria-hidden />Foto unpassend?</button>;
  return (
    <div className="flex flex-wrap gap-2 py-1" role="group" aria-label="Grund">
      {FLAG_REASONS.map((r) => <button key={r} className="btn min-h-11 text-xs" onClick={() => { flagPhoto({ speciesId, url: image.url, thumbnailUrl: image.thumbnailUrl, caption: image.caption, reason: r }); setState("done"); }}>{r}</button>)}
    </div>);
}
