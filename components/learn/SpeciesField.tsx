"use client";
import Link from "next/link";
import { ALL_SPECIES } from "@/lib/species";
import { GROUPS, type GroupId } from "@/lib/types";
import { level, type Progress } from "@/lib/progress";
import { isDue } from "@/lib/learn";
import { learnHref } from "@/lib/routes";

type State = "solid" | "learning" | "due" | "none";
const LEGEND: Array<[State, string]> = [["solid", "sicher"], ["learning", "im Aufbau"], ["due", "wieder fällig"], ["none", "noch offen"]];
const ORDER: State[] = ["solid", "learning", "due", "none"];
const GROUPED = (Object.keys(GROUPS) as GroupId[]).map((g) => ({ g, list: ALL_SPECIES.filter((s) => s.group === g) })).filter((x) => x.list.length);
const Cell = ({ st }: { st: State }) => <span className="block size-2.5" style={{ background: `var(--field-${st})` }} />;

/** Artenfeld: ein Kästchen je Art, nach Gruppen – der Lernstand auf einen Blick, auch bevor man angefangen hat. */
export function SpeciesField({ prog }: { prog: ReadonlyMap<string, Progress> }) {
  const now = Date.now();
  const stateOf = (id: string): State => { const p = prog.get(id); return !p ? "none" : isDue(p, now) ? "due" : level(p, now) === "solid" ? "solid" : "learning"; };
  return (
    <div className="space-y-3">
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">{LEGEND.map(([st, l]) => <span key={st} className="inline-flex items-center gap-1.5"><Cell st={st} />{l}</span>)}</p>
      <ul className="space-y-1">{GROUPED.map(({ g, list }) => {
        const states = list.map((s) => stateOf(s.id)).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
        const known = states.filter((x) => x !== "none").length;
        return <li key={g}><Link href={learnHref(`group:${g}`)} aria-label={`${GROUPS[g].label}: ${known} von ${list.length} begonnen, üben`} className="block py-1.5">
          <span className="flex items-baseline justify-between gap-3"><span className="font-semibold">{GROUPS[g].label}</span><span className="mono text-sm text-soft">{known} von {list.length}</span></span>
          <span className="mt-1 flex flex-wrap gap-0.5" aria-hidden>{states.map((st, i) => <Cell key={i} st={st} />)}</span></Link></li>; })}</ul>
    </div>);
}
