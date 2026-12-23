"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Session, ROUND } from "@/components/learn/Session";
import { FocusPicker, LAST_FOCUS, lastFocus } from "@/components/learn/FocusPicker";
import { currentMonth } from "@/lib/format";
import { learnHref } from "@/lib/routes";
import { useProgress } from "@/lib/hooks/useProgress";
import { dueCount, focusLabel, type FocusId } from "@/lib/learn";

export default function Page() { return <Suspense fallback={<p className="mono text-sm">Lade …</p>}><Lernen /></Suspense>; }

function Lernen() {
  const router = useRouter(); const params = useSearchParams();
  const urlFocus = params.get("f") as FocusId | null; const go = params.get("go") === "1"; const practice = params.get("ueben") === "1";
  const [focus, setFocus] = useState<FocusId>("all");
  const [run, setRun] = useState(0);
  const prog = useProgress();
  useEffect(() => { setFocus(urlFocus ?? lastFocus()); }, [urlFocus]);
  useEffect(() => { if (go && urlFocus && !practice) localStorage.setItem(LAST_FOCUS, urlFocus); }, [go, urlFocus, practice]);
  const start = (f: FocusId, opts: { practice?: boolean } = {}) => router.push(learnHref(f, opts));

  if (go && urlFocus) return <Session key={`${urlFocus}-${practice}-${run}`} focus={urlFocus} practice={practice}
    onExit={() => router.push("/")} onAgain={() => { setRun((r) => r + 1); scrollTo(0, 0); }} />;
  const due = prog ? dueCount(prog, Date.now()) : 0;
  return (
    <div className="space-y-6">
      <header><h1 className="font-display text-3xl text-primary md:text-4xl">Lernen</h1>
        <p className="text-sm text-soft">Eine Runde dauert ca. 5 Minuten ({ROUND} Aufgaben). Sie mischt neue Arten, Wiederholungen und Doppelgänger – passend zu dem, was du schon kannst.</p></header>
      <div className="space-y-2">
        <button onClick={() => start(focus)} className="card flex w-full items-center justify-between gap-3 border-accent bg-accent p-4 text-left text-bg">
          <span><span className="mono block text-xs opacity-80">Runde starten · {due > 0 ? `${due} fällig` : "neue Arten warten"}</span>
            <span className="font-display block text-3xl">{focusLabel(focus, currentMonth())}</span></span><span aria-hidden className="text-3xl">▶</span></button>
        <button onClick={() => start(focus, { practice: true })} className="btn w-full">Frei üben – ohne neue Arten, zählt trotzdem</button>
      </div>
      <section><h2 className="font-display mb-2 text-xl text-primary">Worauf hast du Lust?</h2><FocusPicker value={focus} onChange={setFocus} /></section>
      <p className="text-sm text-soft">Spezialübungen (Bestimmungsschlüssel, Exkursion …) findest du in der <Link href="/werkstatt/" className="underline">Werkstatt</Link>.</p>
    </div>
  );
}
