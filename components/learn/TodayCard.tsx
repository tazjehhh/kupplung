"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getDB } from "@/lib/db";
import { focusLabel, type FocusId } from "@/lib/learn";
import { LAST_FOCUS } from "./FocusPicker";

/** Startseite: ein klarer nächster Schritt – die Lernrunde. */
export function TodayCard() {
  const [info, setInfo] = useState<{ due: number; known: number; focus: FocusId } | null>(null);
  useEffect(() => { const db = getDB(); void Promise.all([db.learn.where("fsrs.due").belowOrEqual(Date.now()).count(), db.learn.count()])
    .then(([due, known]) => setInfo({ due, known, focus: (localStorage.getItem(LAST_FOCUS) as FocusId) ?? "all" })); }, []);
  if (!info) return <div className="card h-32 animate-pulse" />;
  const fresh = info.known === 0; const month = new Date().getMonth() + 1;
  return (
    <section className="space-y-2" aria-label="Lernen">
      <Link href={`/lernen/?f=${encodeURIComponent(info.focus)}&go=1`} className="card flex items-center justify-between gap-3 border-accent bg-accent p-4 text-bg">
        <span><span className="mono block text-[11px] opacity-80">{fresh ? "LOS GEHT’S · CA. 5 MINUTEN" : info.due ? `${info.due} WIEDERHOLUNGEN FÄLLIG · CA. 5 MIN.` : "NEUE ARTEN WARTEN · CA. 5 MIN."}</span>
          <span className="font-display block text-2xl">{fresh ? "Erste Lernrunde starten" : "Lernrunde starten"}</span>
          <span className="text-xs opacity-80">Fokus: {focusLabel(info.focus, month)}</span></span><span aria-hidden className="text-3xl">▶</span></Link>
      <p className="text-sm text-soft">{fresh ? "Du lernst Arten durch Anschauen, Raten und Wiederholen kennen – ohne vorher etwas lesen zu müssen."
        : <>{info.known} Arten in deiner Sammlung · <Link href="/lernen/" className="underline">Fokus ändern</Link></>}</p>
    </section>
  );
}
