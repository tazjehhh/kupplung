"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Session } from "@/components/learn/Session";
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
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="font-display text-4xl">Gezielt üben</h1>
      <FocusPicker value={focus} onChange={setFocus} />
      <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] -mx-4 flex gap-2 bg-bg px-4 py-2 md:bottom-0">
        <button onClick={() => start(focus, { practice: true })} className="btn min-h-14">Nur Bekanntes</button>
        <button onClick={() => start(focus)} className="btn btn-accent min-h-14 flex-1 flex-col text-lg"><span>Runde starten</span>
          <span className="text-sm font-normal">{focusLabel(focus, currentMonth())}{due > 0 ? `, ${due} fällig` : ""}</span></button>
      </div>
      <p className="text-sm text-soft">Bestimmungsschlüssel, Exkursion und Weiteres stehen in der <Link href="/werkstatt/" className="underline">Werkstatt</Link>.</p>
    </div>
  );
}
