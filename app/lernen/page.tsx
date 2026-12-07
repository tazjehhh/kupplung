"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Session, ROUND } from "@/components/learn/Session";
import { FocusPicker, LAST_FOCUS } from "@/components/learn/FocusPicker";
import { focusLabel, type FocusId } from "@/lib/learn";
import { getDB } from "@/lib/db";

export default function Page() { return <Suspense fallback={<p className="mono text-sm">Lade …</p>}><Lernen /></Suspense>; }

function Lernen() {
  const router = useRouter(); const params = useSearchParams();
  const urlFocus = params.get("f") as FocusId | null; const go = params.get("go") === "1";
  const [focus, setFocus] = useState<FocusId>("all");
  const [run, setRun] = useState(0);
  const [due, setDue] = useState(0);
  useEffect(() => { const f = urlFocus ?? (localStorage.getItem(LAST_FOCUS) as FocusId | null); if (f) setFocus(f); }, [urlFocus]);
  useEffect(() => { void getDB().learn.where("fsrs.due").belowOrEqual(Date.now()).count().then(setDue); }, [run, go]);
  const start = (f: FocusId) => { localStorage.setItem(LAST_FOCUS, f); router.push(`/lernen/?f=${encodeURIComponent(f)}&go=1`); };

  if (go && urlFocus) return <Session key={`${urlFocus}-${run}`} focus={urlFocus} onExit={() => router.push("/lernen/")} onAgain={() => { setRun((r) => r + 1); scrollTo(0, 0); }} />;
  const month = new Date().getMonth() + 1;
  return (
    <div className="space-y-6">
      <header><h1 className="font-display text-3xl text-primary md:text-4xl">Lernen</h1>
        <p className="text-sm text-soft">Eine Runde dauert ca. 5 Minuten ({ROUND} Aufgaben). Sie mischt neue Arten, Wiederholungen und Doppelgänger – passend zu dem, was du schon kannst.</p></header>
      <button onClick={() => start(focus)} className="card flex w-full items-center justify-between gap-3 border-accent bg-accent p-4 text-left text-bg">
        <span><span className="mono block text-[11px] opacity-80">RUNDE STARTEN · {due > 0 ? `${due} Wiederholungen fällig` : "neue Arten warten"}</span>
          <span className="font-display block text-2xl">{focusLabel(focus, month)}</span></span><span aria-hidden className="text-3xl">▶</span></button>
      <section><h2 className="font-display mb-2 text-xl text-primary">Worauf hast du Lust?</h2><FocusPicker value={focus} onChange={setFocus} /></section>
      <p className="text-sm text-soft">Außerdem: <Link href="/karteikarten/" className="underline">Karteikarten</Link> für gezieltes Pauken (z. B. vor einer Prüfung).</p>
    </div>
  );
}
