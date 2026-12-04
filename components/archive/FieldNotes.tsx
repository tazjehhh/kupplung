"use client";
import { useEffect, useState } from "react";
import { getDB } from "@/lib/db";
import type { FieldNote } from "@/lib/types";

const KIND: Record<FieldNote["kind"], string> = { mnemonic: "Eselsbrücke", sighting: "Sichtung", note: "Notiz" };

/** Eigene Eselsbrücken, Notizen und Sichtungen zu einer Art (IndexedDB, offline). */
export function FieldNotes({ speciesId }: { speciesId: string }) {
  const [notes, setNotes] = useState<FieldNote[]>([]);
  const [kind, setKind] = useState<FieldNote["kind"]>("mnemonic");
  const [text, setText] = useState(""); const [place, setPlace] = useState("");
  const load = () => getDB().notes.where("speciesId").equals(speciesId).reverse().sortBy("date").then(setNotes);
  useEffect(() => { void load(); }, [speciesId]); // eslint-disable-line react-hooks/exhaustive-deps
  const add = async (e: React.FormEvent) => {
    e.preventDefault(); if (!text.trim()) return;
    await getDB().notes.add({ id: crypto.randomUUID(), speciesId, kind, text: text.trim(), date: Date.now(), place: place.trim() || undefined });
    setText(""); setPlace(""); void load();
  };
  return (
    <section aria-label="Feld-Tagebuch" className="card p-4">
      <h2 className="font-display text-2xl text-primary">Feld-Tagebuch</h2>
      <form onSubmit={add} className="mt-3 grid gap-2">
        <div className="flex gap-1">{(Object.keys(KIND) as FieldNote["kind"][]).map((k) => (
          <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(k)}
            className={`mono min-h-11 flex-1 border text-xs ${kind === k ? "border-accent text-accent" : "border-line text-soft"}`}>{KIND[k]}</button>))}</div>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} aria-label="Text" placeholder={kind === "sighting" ? "Beobachtung, Anzahl, Verhalten …" : "Eigener Merksatz …"}
          className="border border-line bg-bg p-2 text-base md:text-sm" />
        {kind === "sighting" && <input value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Ort / Biotop" aria-label="Ort"
          className="min-h-11 border border-line bg-bg px-2 text-base md:text-sm" />}
        <button className="mono min-h-11 border border-accent text-xs text-accent">Eintragen</button>
      </form>
      <ul className="mt-3 space-y-2">{notes.map((n) => (
        <li key={n.id} className="border-l-2 border-accent pl-3 text-sm">
          <span className="mono text-[10px] text-soft">{KIND[n.kind]} · {new Date(n.date).toLocaleDateString("de-DE")}{n.place ? ` · ${n.place}` : ""}</span>
          <p>{n.text}</p>
          <button onClick={async () => { await getDB().notes.delete(n.id); void load(); }} className="mono min-h-8 text-[10px] text-soft underline">löschen</button></li>))}</ul>
    </section>
  );
}
