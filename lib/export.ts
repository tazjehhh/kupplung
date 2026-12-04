import type { Flashcard, Species } from "./types";
import { front, back } from "@/components/study/CardFace";

const esc = (t: string) => t.replace(/[\t\n\r]/g, " ").replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** Anki-Import (Notiztyp „Basic“, Trennzeichen Tab, HTML erlaubt). */
export function toAnkiTsv(cards: Flashcard[], byId: Map<string, Species>, deckName: string): string {
  const rows = cards.map((c) => { const s = byId.get(c.speciesId); if (!s) return null; const f = front(c.template, s), b = back(c.template, s);
    const fh = [f.image ? `<img src="${f.image}">` : "", f.audio ? `[Audio] ${f.audio}` : "", `<b>${esc(f.title)}</b>`, ...(f.lines ?? []).map(esc)].filter(Boolean).join("<br>");
    const bh = [`<b>${esc(b.title)}</b>`, `<i>${esc(b.sub)}</i>`, ...b.lines.map(esc), `<small>${esc([s.media.primaryImage?.attribution, s.media.primaryImage?.license].filter(Boolean).join(" · "))}</small>`].join("<br>");
    return `${fh}\t${bh}\t${c.template.replace(/[^a-z]/gi, "_")} ${s.group}`; }).filter(Boolean);
  return [`#separator:tab`, `#html:true`, `#deck:${deckName}`, `#tags column:3`, ...rows].join("\n");
}
export function download(name: string, text: string, type = "text/plain") {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
