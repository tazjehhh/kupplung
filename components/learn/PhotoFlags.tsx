"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { clearFlags, flagsText, getFlags, type PhotoFlag } from "@/lib/photo-flags";
import { nameOf } from "@/lib/species";
import { download } from "@/lib/export";

/** Liste gemeldeter Fotos mit Kopieren zum Weiterschicken. */
export function PhotoFlags() {
  const [list, setList] = useState<PhotoFlag[]>([]); const [copied, setCopied] = useState(false);
  useEffect(() => setList(getFlags()), []);
  if (!list.length) return <p className="text-sm text-soft">Noch keine. Nach jeder Antwort kannst du unter dem Foto „Foto unpassend?“ antippen.</p>;
  const text = flagsText(list, nameOf);
  // Zwischenablage fehlt außerhalb von HTTPS oder kann verweigert werden – dann als Textdatei speichern.
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); } catch { download("foto-meldungen.txt", text, "text/plain"); } };
  return (
    <div className="space-y-2">
      <ul className="card divide-y divide-line">{list.map((f) => (
        <li key={f.url} className="flex items-center gap-3 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={f.thumbnailUrl ?? f.url} alt="" className="h-12 w-16 shrink-0 rounded object-cover" />
          <span className="text-sm"><Link href={`/art/${f.speciesId}/`} className="underline">{nameOf(f.speciesId)}</Link><span className="block text-xs text-soft">{f.reason}</span></span></li>))}</ul>
      <div className="flex gap-2">
        <button onClick={copy} className="btn btn-accent">{copied ? "Kopiert" : `Liste kopieren (${list.length})`}</button>
        <button onClick={() => { if (confirm("Alle Meldungen löschen?")) { clearFlags(); setList([]); } }} className="btn">Leeren</button>
      </div>
    </div>);
}
