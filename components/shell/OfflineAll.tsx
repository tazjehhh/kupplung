"use client";
import { useEffect, useState } from "react";
import { BASE, speciesMediaUrls } from "@/lib/media";
import { OFFLINE_PAGES } from "@/lib/routes";

const KEY = "nk-offline-done";

/** Lädt alle Artseiten, Fotos und Stimmen in den Cache, damit die App komplett ohne Netz läuft. */
export function OfflineAll() {
  const [state, setState] = useState<"idle" | "busy" | "done" | "na">("idle");
  const [prog, setProg] = useState(0);
  const [failed, setFailed] = useState(0);
  useEffect(() => { if (!("caches" in window) || !("serviceWorker" in navigator)) setState("na"); else if (localStorage.getItem(KEY)) setState("done"); }, []);
  if (state === "na") return null;

  const run = async () => {
    setState("busy"); setProg(0); setFailed(0);
    const { ALL_SPECIES } = await import("@/lib/species"); // Artdaten erst bei Bedarf laden
    const pages = await caches.open("nk-pages"), media = await caches.open("nk-media");
    const jobs: Array<() => Promise<unknown>> = [];
    const page = (u: string) => jobs.push(() => pages.match(u).then((h) => h ? undefined : fetch(u).then((r) => { if (!r.ok) throw new Error(u); return pages.put(u, r); })));
    const file = (u: string) => jobs.push(() => media.match(u).then((h) => h ? undefined : fetch(u, { mode: "no-cors" }).then((r) => media.put(u, r))));
    for (const p of OFFLINE_PAGES) { page(BASE + p); page(`${BASE}${p}index.txt`); }
    for (const s of ALL_SPECIES) { page(`${BASE}/art/${s.id}/`); page(`${BASE}/art/${s.id}/index.txt`); speciesMediaUrls(s).forEach(file); }
    let done = 0, bad = 0, i = 0, last = 0;
    const tick = () => { const t = Date.now(); if (t - last > 250 || done === jobs.length) { last = t; setProg(done / jobs.length); setFailed(bad); } };
    const worker = async () => { while (i < jobs.length) { const j = jobs[i++]!; await j().catch(() => { bad++; }); done++; tick(); } };
    await Promise.all(Array.from({ length: 6 }, worker));
    if (bad < jobs.length * 0.05) localStorage.setItem(KEY, String(Date.now()));
    setState("done");
  };

  return (
    <section className="card p-4" aria-live="polite">
      <h2 className="font-display text-xl text-primary">Offline benutzen</h2>
      {state === "done" ? <p className="text-sm text-soft">{failed ? `Fast alles gespeichert – ${failed} Dateien fehlen (Netz?).` : "Alles gespeichert – die App funktioniert jetzt auch ohne Internet."} <button onClick={run} className="inline-flex min-h-11 items-center underline">Erneut laden</button></p>
        : state === "busy" ? (<><p className="text-sm text-soft">Wird geladen … {Math.round(prog * 100)} % – App bitte geöffnet lassen.</p>
          <div className="mt-2 h-2 bg-line"><div className="h-full origin-left bg-accent transition-transform" style={{ transform: `scaleX(${prog})` }} /></div></>)
        : (<><p className="text-sm text-soft">Alle Arten, Fotos und Vogelstimmen aufs Handy laden, z. B. für unterwegs im Wald. Ca. 150 MB – am besten im WLAN.</p>
          <button onClick={run} className="btn mt-3 border-accent text-accent">Alles offline speichern</button></>)}
    </section>
  );
}
