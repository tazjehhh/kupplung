"use client";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { getDB } from "@/lib/db";
import { focusStyle } from "@/lib/media";
import { ALL_SPECIES, SPECIES_BY_ID } from "@/lib/species";
import { currentMonth } from "@/lib/format";
import { isWeak, level } from "@/lib/progress";
import { compareHref, learnHref } from "@/lib/routes";
import { useProgress } from "@/lib/hooks/useProgress";
import { dueCount, focusLabel, type FocusId } from "@/lib/learn";
import type { Species } from "@/lib/types";
import { lastFocus } from "./FocusPicker";

/** Startseite: ein klarer nächster Schritt, die letzte Verwechslung, gezielte Abzweige. */
export function TodayCard() {
  const prog = useProgress();
  const [focus, setFocus] = useState<FocusId>("all");
  const [mixed, setMixed] = useState<[Species, Species] | null>(null);
  useEffect(() => {
    setFocus(lastFocus());
    void getDB().answers.toArray().then((xs) => {
      const last = xs.filter((a) => !a.correct && a.given !== a.speciesId && SPECIES_BY_ID.has(a.given) && SPECIES_BY_ID.has(a.speciesId)).sort((a, b) => b.at - a.at)[0];
      if (last) setMixed([SPECIES_BY_ID.get(last.speciesId)!, SPECIES_BY_ID.get(last.given)!]);
    });
  }, []);
  if (!prog) return <div className="card h-32 animate-pulse" />;
  const now = Date.now(); const month = currentMonth(now);
  const due = dueCount(prog, now);
  const plan = prog.size === 0 ? "12 Aufgaben. Was du schon kennst, wird übersprungen." : due ? `${due} ${due === 1 ? "Art" : "Arten"} zum Wiederholen${due <= 24 ? ", dazu neue" : ""}.` : "Alles wiederholt, heute kommen neue Arten.";
  const weak = [...prog.values()].some((p) => isWeak(p, now));
  const solid = [...prog.values()].filter((p) => level(p, now) === "solid").length;
  const rows: Array<[FocusId, string]> = [["all", "Alles gemischt"], ["season", focusLabel("season", month)], ...(weak ? [["weak", "Meine Schwachstellen"] as [FocusId, string]] : []), ["group:birds", "Vögel"], ["group:plants", "Pflanzen"], ["group:fungi", "Pilze"]];
  return (
    <div className="space-y-7">
      <section aria-label="Runde starten">
        <Link href={learnHref(focus)} className="-mx-4 block bg-mark px-4 py-5 text-onmark sm:mx-0">
          <span className="font-display block text-[2.5rem]">Runde starten</span>
          <span className="mt-1 block leading-snug">{plan} Dauert etwa 5 Minuten.</span>
          {focus !== "all" && <span className="mt-1 block font-semibold">Thema: {focusLabel(focus, month)}</span>}
        </Link>
        <p className="mt-2 text-[15px] text-soft">{prog.size === 0 ? `${ALL_SPECIES.length} Arten aus Deutschland` : <Link href="/meins/" className="inline-flex min-h-11 items-center underline underline-offset-4">{prog.size} von {ALL_SPECIES.length} Arten begonnen, {solid} sicher</Link>}</p>
      </section>
      {mixed && <section aria-label="Zuletzt verwechselt">
        <h2 className="font-display mb-2 text-2xl">Zuletzt verwechselt</h2>
        <Link href={compareHref(mixed.map((s) => s.id))} className="grid grid-cols-2 gap-2">{mixed.map((s) => <span key={s.id} className="min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.media.primaryImage ? <img src={s.media.primaryImage.thumbnailUrl ?? s.media.primaryImage.url} alt="" style={focusStyle(s.media.primaryImage)} className="aspect-[4/3] w-full object-cover" /> : <span className="block aspect-[4/3] bg-line" />}
          <span className="font-display mt-1 block text-lg">{s.names.german}</span></span>)}</Link>
      </section>}
      <section aria-label="Gezielt üben">
        <h2 className="font-display mb-1 text-2xl">Gezielt üben</h2>
        <ul className="divide-y divide-line border-y border-line">
          {rows.map(([f, l]) => <li key={f}><Link href={learnHref(f)} className="flex min-h-12 items-center justify-between text-[17px] font-medium">{l}<ChevronRight size={20} className="text-soft" aria-hidden /></Link></li>)}
          <li><Link href="/lernen/" className="flex min-h-12 items-center justify-between text-[17px] font-medium">Alle Gruppen und Lebensräume<ChevronRight size={20} className="text-soft" aria-hidden /></Link></li>
        </ul>
      </section>
    </div>
  );
}
