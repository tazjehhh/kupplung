"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getDB } from "@/lib/db";
import { review, preview, fmtInterval, masteryLevel } from "@/lib/srs";
import type { Deck, Flashcard, Rating, Species } from "@/lib/types";
import { CardFace } from "./CardFace";

const NEW_PER_DAY = 20;
const LABEL: Record<Rating, string> = { 1: "Nochmal", 2: "Schwer", 3: "Gut", 4: "Leicht" };

export function Study({ deck, byId, onClose, onReviewed, doneLabel }: { deck: Deck; byId: Map<string, Species>; onClose: () => void; onReviewed: (sid: string, lvl: number) => void; doneLabel?: string }) {
  const [queue, setQueue] = useState<Flashcard[] | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const x0 = useRef<number | null>(null);

  useEffect(() => { void (deck.id === "*" ? getDB().cards.toArray() : getDB().cards.where("deckId").equals(deck.id).toArray()).then((cs) => { const now = Date.now();
    const due = cs.filter((c) => c.fsrs.reps > 0 && c.fsrs.due <= now).sort((a, b) => a.fsrs.due - b.fsrs.due);
    const fresh = deck.id === "*" ? [] : cs.filter((c) => c.fsrs.reps === 0).sort(() => Math.random() - 0.5).slice(0, NEW_PER_DAY);
    setQueue([...due, ...fresh]); }); }, [deck.id]);

  const card = queue?.[0];
  const rate = useCallback(async (r: Rating) => {
    if (!card || !flipped) return;
    const next = { ...card, fsrs: review(card.fsrs, r) }; await getDB().cards.put(next); onReviewed(card.speciesId, masteryLevel(next.fsrs));
    setQueue((q) => { const rest = q!.slice(1); return next.fsrs.due - Date.now() < 15 * 60000 ? [...rest, next] : rest; }); // kurze Lernschritte in dieser Sitzung wiederholen
    setFlipped(false); setDone((d) => d + 1);
  }, [card, flipped, onReviewed]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === " ") { e.preventDefault(); setFlipped((f) => !f); } else if ("1234".includes(e.key)) void rate(+e.key as Rating); else if (e.key === "Escape") onClose(); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [rate, onClose]);

  if (!queue) return <p className="mono text-sm">Lade …</p>;
  const s = card && byId.get(card.speciesId); const pv = card && preview(card.fsrs);
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <header className="flex items-center justify-between"><button onClick={onClose} className="mono min-h-11 text-xs underline">← {deck.name}</button>
        <span className="mono text-xs text-soft">{done} gelernt · {queue.length} offen</span></header>
      {!card || !s ? <div className="card p-8 text-center"><p className="stamp">Pensum erledigt</p><p className="mt-3 text-soft">{done ? `Super – ${done} Karten geschafft!` : "Für heute sind keine Karten mehr fällig."}</p>
        <button onClick={onClose} className="mono mt-5 min-h-12 w-full border border-accent text-sm text-accent">{doneLabel ?? "Zurück"}</button></div> : (<>
        <div style={{ perspective: 1200 }} className="h-[52vh] max-h-[34rem] min-h-72 md:h-[60vh]"
          onPointerDown={(e) => { x0.current = e.clientX; }}
          onPointerUp={(e) => { const dx = x0.current == null ? 0 : e.clientX - x0.current; x0.current = null;
            if (flipped && Math.abs(dx) > 80) void rate(dx > 0 ? 3 : 1); else if (Math.abs(dx) < 10) setFlipped((f) => !f); }}>
          <AnimatePresence mode="wait">
            <motion.div key={card.id + done} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.25 }} className="h-full">
              <motion.div animate={{ rotateY: flipped ? 180 : 0 }} transition={{ type: "spring", stiffness: 120, damping: 18 }} className="relative h-full" style={{ transformStyle: "preserve-3d" }}>
                <div className="card absolute inset-0 cursor-pointer overflow-auto" style={{ backfaceVisibility: "hidden" }}><CardFace t={card.template} s={s} side="front" /></div>
                <div className="card absolute inset-0 overflow-auto" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}><CardFace t={card.template} s={s} side="back" /></div>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>
        {flipped ? <div className="grid grid-cols-4 gap-2">{([1, 2, 3, 4] as Rating[]).map((r) => (
          <button key={r} onClick={() => void rate(r)} className="mono flex min-h-14 flex-col items-center justify-center border border-line text-xs" style={r === 1 ? { color: "var(--rl1)" } : r === 3 ? { color: "var(--rlok)" } : undefined}>
            <span>{LABEL[r]}</span><span className="text-[10px] text-soft">{fmtInterval(pv![r])} · {r}</span></button>))}</div>
          : <button onClick={() => setFlipped(true)} className="mono min-h-14 w-full border border-accent text-sm text-accent">Umdrehen <span className="hidden md:inline">[Leertaste]</span></button>}
        <p className="mono text-center text-[10px] text-soft md:hidden">Nach dem Umdrehen: wischen → Gut · ← Nochmal</p>
      </>)}
    </div>
  );
}
