"use client";
import Link from "next/link";
import { useState } from "react";
import { KeyRun, PinpointRun, LifecycleRun, TaxonomyBuilder, MorningConcert, Excursion } from "@/components/quiz/Modes";

const SPECIAL = [
  { id: "key", title: "Bestimmungsschlüssel-Parcours", desc: "Echt dichotom schlüsseln: Froschlurche", C: KeyRun },
  { id: "pin", title: "Morphologie-Pinpoint", desc: "Merkmale auf Anatomie-Tafeln markieren", C: PinpointRun },
  { id: "life", title: "Entwicklungszyklen", desc: "Zyklen mit Besonderheiten: Nesseltiere, Parasiten, Aal, Flussperlmuschel …", C: LifecycleRun },
  { id: "build", title: "Systematik-Baumeister", desc: "Arten Familien zuordnen", C: TaxonomyBuilder },
  { id: "concert", title: "Morgenkonzert", desc: "Mehrere Stimmen gleichzeitig heraushören", C: MorningConcert },
  { id: "exc", title: "Virtuelle Feldexkursion", desc: "6 Biotope · 10 Fundstationen · Protokoll", C: Excursion },
] as const;

export default function Werkstatt() {
  const [active, setActive] = useState<(typeof SPECIAL)[number] | null>(null);
  if (active) { const C = active.C; return <C onExit={() => setActive(null)} />; }
  return (
    <div className="space-y-6">
      <Link href="/meins/" className="btn border-0 px-0 underline">← Zurück zu Meins</Link>
      <header><h1 className="font-display text-3xl text-primary md:text-4xl">Werkstatt</h1>
        <p className="text-sm text-soft">Besondere Übungen zum Ausprobieren. Sie ergänzen das Lernen, ändern deinen Lernstand aber nicht.</p></header>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{SPECIAL.map((p) => (
        <button key={p.id} onClick={() => setActive(p)} className="card min-h-24 p-4 text-left hover:border-accent">
          <span className="font-display block text-xl text-primary">{p.title}</span><span className="text-sm text-soft">{p.desc}</span></button>))}</div>
    </div>
  );
}
