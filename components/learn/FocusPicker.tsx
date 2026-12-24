"use client";
import { ALL_SPECIES } from "@/lib/species";
import { GROUPS, type GroupId } from "@/lib/types";
import { currentMonth } from "@/lib/format";
import { isWeak } from "@/lib/progress";
import { useProgress } from "@/lib/hooks/useProgress";
import { HABITATS, focusLabel, focusPool, type FocusId, type HabitatId } from "@/lib/learn";

export const LAST_FOCUS = "nk-focus";
export const lastFocus = (): FocusId => (typeof localStorage !== "undefined" && (localStorage.getItem(LAST_FOCUS) as FocusId | null)) || "all";

/** Fokus wählen: keine feste Reihenfolge – man lernt, was gerade interessiert. */
export function FocusPicker({ value, onChange }: { value: FocusId; onChange: (f: FocusId) => void }) {
  const prog = useProgress() ?? new Map();
  const month = currentMonth(); const now = Date.now();
  const chip = (f: FocusId, label: string) => {
    const pool = focusPool(ALL_SPECIES, f, prog, month, now); if (!pool.length) return null;
    const known = pool.filter((s) => prog.has(s.id)).length; const on = value === f;
    return (
      <button key={f} aria-pressed={on} onClick={() => onChange(f)}
        className={`card flex min-h-14 flex-col justify-center px-3 py-2 text-left ${on ? "border-[#14171A] bg-mark text-onmark" : ""}`}>
        <span className="font-semibold leading-tight">{label}</span>
        <span className={`mono text-sm ${on ? "" : "text-soft"}`}>{known} von {pool.length}</span>
      </button>);
  };
  const hasWeak = [...prog.values()].some((p) => isWeak(p, now));
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {chip("all", "Alles gemischt")}{chip("season", focusLabel("season", month))}
        {hasWeak && chip("weak", "Meine Schwachstellen")}
        {value.startsWith("taxon:") && chip(value, focusLabel(value, month))}
      </div>
      <div><p className="mb-2 font-semibold">Lebensraum</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{(Object.keys(HABITATS) as HabitatId[]).map((h) => chip(`habitat:${h}`, HABITATS[h].label))}</div></div>
      <div><p className="mb-2 font-semibold">Gruppe</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{(Object.keys(GROUPS) as GroupId[]).map((g) => chip(`group:${g}`, GROUPS[g].label))}</div></div>
    </div>
  );
}
