"use client";
import type { Flashcard, Species } from "@/lib/types";
import { CardFace } from "./CardFace";

/** Druckbogen: je 8 Karten Vorderseiten, dann gespiegelte Rückseiten (für beidseitigen Druck, kurze Kante). */
export function PrintSheet({ cards, byId, onClose }: { cards: Flashcard[]; byId: Map<string, Species>; onClose: () => void }) {
  const pages: Flashcard[][] = []; for (let i = 0; i < cards.length; i += 8) pages.push(cards.slice(i, i + 8));
  const mirror = (p: Flashcard[]) => { const out: (Flashcard | null)[] = []; for (let r = 0; r < 4; r++) out.push(p[r * 2 + 1] ?? null, p[r * 2] ?? null); return out; };
  return (
    <div>
      <style>{`@media print { header, nav, footer, .no-print { display:none !important } main { padding:0 !important; max-width:none !important } .sheet { page-break-after: always } body { background: white !important } }
        .sheet { display:grid; grid-template-columns:1fr 1fr; grid-auto-rows: 66mm; gap:0; width:190mm; margin:0 auto 8mm }
        .sheet > div { border:0.3mm dashed #999; overflow:hidden; background:#FAF7F0; color:#1C2A24 }`}</style>
      <div className="no-print mb-4 flex gap-2"><button onClick={onClose} className="mono min-h-11 border border-line px-3 text-xs">← Zurück</button>
        <button onClick={() => print()} className="mono min-h-11 border border-accent px-3 text-xs text-accent">Drucken / als PDF speichern</button>
        <p className="self-center text-xs text-soft">Beidseitig drucken (an kurzer Kante wenden), entlang der Linien schneiden.</p></div>
      {pages.map((p, i) => (<div key={i}>
        <div className="sheet">{p.map((c) => <div key={c.id}><CardFace t={c.template} s={byId.get(c.speciesId)!} side="front" /></div>)}</div>
        <div className="sheet">{mirror(p).map((c, j) => <div key={j}>{c && <CardFace t={c.template} s={byId.get(c.speciesId)!} side="back" />}</div>)}</div>
      </div>))}
    </div>
  );
}
