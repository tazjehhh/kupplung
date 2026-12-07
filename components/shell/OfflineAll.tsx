"use client";
import { useEffect, useState } from "react";
import { ALL_SPECIES } from "@/lib/species";
import { BASE, audioSrc } from "@/lib/media";

const PAGES = ["/", "/archiv/", "/karteikarten/", "/quiz/", "/leuchttisch/", "/baum/", "/tagebuch/"];
const KEY = "nk-offline-done";

/** Lädt alle Artseiten, Fotos und Stimmen in den Cache, damit die App komplett ohne Netz läuft. */
export function OfflineAll() {
  const [state, setState] = useState<"idle" | "busy" | "done" | "na">("idle");
  const [prog, setProg] = useState(0);
  useEffect(() => { if (!("caches" in window) || !("serviceWorker" in navigator)) setState("na"); else if (localStorage.getItem(KEY)) setState("done"); }, []);
  if (state === "na") return null;

  const run = async () => {
    setState("busy"); setProg(0);
    const pages = await caches.open("nk-pages"), media = await caches.open("nk-media");
    const jobs: Array<() => Promise<unknown>> = [];
    const page = (u: string) => jobs.push(() => pages.match(u).then((h) => h ? undefined : fetch(u).then((r) => (r.ok ? pages.put(u, r) : undefined))));
    const img = (u?: string) => { if (u) jobs.push(() => media.match(u).then((h) => h ? undefined : fetch(u, { mode: "no-cors" }).then((r) => media.put(u, r)))); };
    for (const p of PAGES) { page(BASE + p); page(`${BASE}${p}index.txt`); }
    for (const s of ALL_SPECIES) {
      page(`${BASE}/art/${s.id}/`); page(`${BASE}/art/${s.id}/index.txt`);
      const m = s.media; img(m?.primaryImage?.url); img(m?.maleImage?.url); img(m?.femaleImage?.url);
      for (const st of [...(m?.juvenileOrLarvaImages ?? []), ...(m?.detailImages ?? [])]) img(st.url);
      if (s.audio?.songUrl) img(audioSrc(s.audio.songUrl)); if (s.audio?.callUrl) img(audioSrc(s.audio.callUrl));
    }
    let done = 0, i = 0;
    const worker = async () => { while (i < jobs.length) { const j = jobs[i++]!; await j().catch(() => {}); setProg(++done / jobs.length); } };
    await Promise.all(Array.from({ length: 6 }, worker));
    localStorage.setItem(KEY, String(Date.now())); setState("done");
  };

  return (
    <section className="card p-4" aria-live="polite">
      <h2 className="font-display text-xl text-primary">📥 Offline benutzen</h2>
      {state === "done" ? <p className="text-sm text-soft">Alles gespeichert – die App funktioniert jetzt auch ohne Internet. <button onClick={run} className="underline">Erneut laden</button></p>
        : state === "busy" ? (<><p className="text-sm text-soft">Wird geladen … {Math.round(prog * 100)} % – App bitte geöffnet lassen.</p>
          <div className="mt-2 h-2 bg-line"><div className="h-full bg-accent transition-all" style={{ width: `${prog * 100}%` }} /></div></>)
        : (<><p className="text-sm text-soft">Alle Arten, Fotos und Vogelstimmen aufs Handy laden, z. B. für unterwegs im Wald. Ca. 150 MB – am besten im WLAN.</p>
          <button onClick={run} className="mono mt-3 min-h-11 border border-accent px-4 text-xs text-accent">Alles offline speichern</button></>)}
    </section>
  );
}
