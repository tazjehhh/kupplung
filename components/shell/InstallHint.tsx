"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";

type BIP = Event & { prompt: () => Promise<void> };

/** Hinweis „Zum Home-Bildschirm“ – nur im Browser, nicht in der installierten App. */
export function InstallHint() {
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);
  const [evt, setEvt] = useState<BIP | null>(null);
  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone;
    if (standalone || localStorage.getItem("nk-install-hide")) return;
    setIos(/iPhone|iPad|iPod/.test(navigator.userAgent)); setShow(true);
    const h = (e: Event) => { e.preventDefault(); setEvt(e as BIP); };
    addEventListener("beforeinstallprompt", h); return () => removeEventListener("beforeinstallprompt", h);
  }, []);
  if (!show) return null;
  const hide = () => { localStorage.setItem("nk-install-hide", "1"); setShow(false); };
  return (
    <section className="card border-accent p-4">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-display text-xl text-primary">Als App aufs Handy</h2>
        <button onClick={hide} aria-label="Hinweis ausblenden" className="grid min-h-11 min-w-11 place-items-center text-soft"><X size={18} strokeWidth={1.5} aria-hidden /></button>
      </div>
      {evt ? (<><p className="text-sm text-soft">Ein Tipp – und das Naturkabinett liegt als App-Symbol auf deinem Startbildschirm.</p>
          <button onClick={() => void evt.prompt().then(hide)} className="btn btn-accent mt-3">App installieren</button></>)
        : ios ? <p className="text-sm text-soft">In Safari unten auf <b>Teilen</b> (□ mit Pfeil ↑) tippen, dann <b>„Zum Home-Bildschirm“</b>. Danach startet das Naturkabinett wie eine eigene App.</p>
        : <p className="text-sm text-soft">Im Browser-Menü (⋮ oben rechts) <b>„App installieren“</b> oder <b>„Zum Startbildschirm hinzufügen“</b> wählen.</p>}
    </section>
  );
}
