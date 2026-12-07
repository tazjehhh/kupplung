"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getDB, exportBackup, importBackup, type Backup } from "@/lib/db";
import { ALL_SPECIES } from "@/lib/species";
import type { FieldNote } from "@/lib/types";

const name = (id: string) => ALL_SPECIES.find((s) => s.id === id)?.names.german ?? id;

export default function Tagebuch() {
  const [notes, setNotes] = useState<FieldNote[]>([]); const [msg, setMsg] = useState("");
  const load = () => getDB().notes.orderBy("date").reverse().toArray().then(setNotes);
  useEffect(() => { void load(); }, []);
  const dl = async () => {
    const b = await exportBackup(getDB()); const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(b, null, 1)], { type: "application/json" }));
    a.download = `naturkabinett-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };
  const up = async (f?: File) => { if (!f) return;
    try { await importBackup(getDB(), JSON.parse(await f.text()) as Backup); setMsg("Backup eingespielt."); void load(); } catch (e) { setMsg(`Fehler: ${(e as Error).message}`); } };
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="font-display text-3xl text-primary md:text-4xl">Feld-Tagebuch</h1>
        <p className="text-sm text-soft">Alle eigenen Eselsbrücken, Notizen und Sichtungen. Neue Einträge legst du unten auf der Seite einer Art an.</p></div>
        <div className="mono flex gap-2 text-xs"><button onClick={dl} className="min-h-11 border border-line px-3">Backup exportieren</button>
          <label className="flex min-h-11 cursor-pointer items-center border border-line px-3">Backup importieren<input type="file" accept="application/json" className="sr-only" onChange={(e) => void up(e.target.files?.[0])} /></label></div></header>
      {msg && <p role="status" className="mono text-xs text-accent">{msg}</p>}
      {notes.length === 0 ? <p className="mono text-sm text-soft">Noch keine Einträge.</p> : (
        <ul className="space-y-2">{notes.map((n) => (
          <li key={n.id} className="card p-3"><p className="mono text-[10px] text-soft">{new Date(n.date).toLocaleDateString("de-DE")} · {({ mnemonic: "Eselsbrücke", sighting: "Sichtung", note: "Notiz" })[n.kind]}{n.place ? ` · ${n.place}` : ""}</p>
            <Link href={`/art/${n.speciesId}`} className="font-display text-xl text-primary underline decoration-accent">{name(n.speciesId)}</Link><p>{n.text}</p></li>))}</ul>)}
    </div>
  );
}
