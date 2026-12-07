"use client";
import { useEffect, useState } from "react";
import { ALL_SPECIES } from "@/lib/species";
import { GROUPS, type GroupId } from "@/lib/types";
import { getDB } from "@/lib/db";
import { HABITATS, focusLabel, focusPool, type FocusId, type HabitatId, type LearnState } from "@/lib/learn";

export const LAST_FOCUS = "nk-focus";

/** Fokus wählen: keine feste Reihenfolge – man lernt, was gerade interessiert. */
export function FocusPicker({ value, onChange }: { value: FocusId; onChange: (f: FocusId) => void }) {
  const [states, setStates] = useState<Map<string, LearnState>>(new Map());
  useEffect(() => { void getDB().learn.toArray().then((ls) => setStates(new Map(ls.map((l) => [l.speciesId, l])))); }, []);
  const month = new Date().getMonth() + 1;
  const chip = (f: FocusId, label: string, icon = "") => {
    const pool = focusPool(ALL_SPECIES, f, states, month); if (!pool.length) return null;
    const known = pool.filter((s) => states.has(s.id)).length; const on = value === f;
    return (
      <button key={f} aria-pressed={on} onClick={() => onChange(f)}
        className={`card flex min-h-14 flex-col justify-center px-3 py-2 text-left ${on ? "border-accent bg-accent/10" : ""}`}>
        <span className="text-sm leading-tight">{icon && <span aria-hidden>{icon} </span>}{label}</span>
        <span className="mono text-[10px] text-soft">{known} / {pool.length} kennengelernt</span>
      </button>);
  };
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
        {chip("all", "Empfohlen", "✨")}{chip("season", focusLabel("season", month), "🌱")}
        {[...states.values()].some((s) => s.wrong > 0 || s.fsrs.lapses > 0) && chip("weak", "Meine Schwachstellen", "🎯")}
      </div>
      <div><p className="mono mb-1 text-[11px] text-soft">LEBENSRAUM</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{(Object.keys(HABITATS) as HabitatId[]).map((h) => chip(`habitat:${h}`, HABITATS[h].label, HABITATS[h].icon))}</div></div>
      <div><p className="mono mb-1 text-[11px] text-soft">GRUPPE</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{(Object.keys(GROUPS) as GroupId[]).map((g) => chip(`group:${g}`, GROUPS[g].label))}</div></div>
    </div>
  );
}
