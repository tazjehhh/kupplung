"use client";
import Link from "next/link";
import { focusStyle } from "@/lib/media";
import { useEffect, useState } from "react";
import { SPECIES_BY_ID } from "@/lib/species";
import { currentMonth } from "@/lib/format";
import { isWeak } from "@/lib/progress";
import { learnHref } from "@/lib/routes";
import { useProgress } from "@/lib/hooks/useProgress";
import { dueCount, focusLabel, type FocusId } from "@/lib/learn";
import { lastFocus } from "./FocusPicker";

/** Startseite: ein klarer nächster Schritt (mit Begründung), ein paar Abzweige, das zuletzt Gelernte. */
export function TodayCard() {
  const prog = useProgress();
  const [focus, setFocus] = useState<FocusId>("all");
  useEffect(() => setFocus(lastFocus()), []);
  if (!prog) return <div className="card h-32 animate-pulse" />;
  const now = Date.now(); const month = currentMonth(now);
  const due = dueCount(prog, now); const known = prog.size; const fresh = known === 0;
  const reason = fresh ? "Du lernst Arten durch Anschauen und Raten kennen – ohne vorher etwas lesen zu müssen."
    : due ? `${due} ${due === 1 ? "Art will" : "Arten wollen"} aufgefrischt werden, bevor du sie vergisst.`
    : "Alles aufgefrischt – Zeit für neue Arten.";
  const weak = [...prog.values()].some((p) => isWeak(p, now));
  const chips: Array<[FocusId, string]> = [["season", focusLabel("season", month)], ...(weak ? [["weak", "Schwachstellen"] as [FocusId, string]] : []), ["habitat:garden", "Garten & Stadt"], ["group:birds", "Vögel"]];
  const recent = [...prog.values()].filter((p) => !p.knewIt).sort((a, b) => b.introducedAt - a.introducedAt).slice(0, 6).map((p) => SPECIES_BY_ID.get(p.speciesId)).filter((s) => !!s);
  return (
    <div className="space-y-6">
      <section className="space-y-2" aria-label="Weiterlernen">
        <Link href={learnHref(focus)} className="card flex items-center justify-between gap-3 border-accent bg-accent p-4 text-bg">
          <span><span className="mono block text-xs opacity-80">{fresh ? "Los geht’s" : due ? `${due} fällig` : "Neue Arten"} · ca. 5 Min.</span>
            <span className="font-display block text-3xl">{fresh ? "Erste Lernrunde starten" : "Weiterlernen"}</span>
            <span className="text-xs opacity-80">Fokus: {focusLabel(focus, month)}</span></span><span aria-hidden className="text-3xl">▶</span></Link>
        <p className="text-sm text-soft">{reason}{!fresh && <> · {known} Arten in deiner Sammlung</>}</p>
      </section>
      <section aria-label="Oder lieber">
        <h2 className="font-display mb-2 text-xl text-primary">Oder lieber …</h2>
        <div className="flex flex-wrap gap-2">
          {chips.map(([f, l]) => <Link key={f} href={learnHref(f)} onClick={() => localStorage.setItem("nk-focus", f)} className="card inline-flex min-h-11 items-center px-3 text-sm hover:border-accent">{l}</Link>)}
          <Link href="/lernen/" className="mono inline-flex min-h-11 items-center px-2 text-xs underline">Alle Themen →</Link>
        </div>
      </section>
      {recent.length > 0 && <section aria-label="Zuletzt kennengelernt">
        <h2 className="font-display mb-2 text-xl text-primary">Zuletzt kennengelernt</h2>
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">{recent.map((s) => <li key={s.id}><Link href={`/art/${s.id}/`} className="block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.media.primaryImage ? <img src={s.media.primaryImage.thumbnailUrl ?? s.media.primaryImage.url} alt="" style={focusStyle(s.media.primaryImage)} className="aspect-square w-full object-cover" /> : <div className="aspect-square w-full bg-line" />}
          <span className="mt-1 block text-xs leading-tight">{s.names.german}</span></Link></li>)}</ul>
      </section>}
    </div>
  );
}
