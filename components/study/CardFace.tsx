import { audioSrc } from "@/lib/media";
import type { CardTemplate, Species } from "@/lib/types";
import { BNAT, RL_LABEL } from "@/lib/format";
import { redact } from "@/lib/quiz";

/** Vorder-/Rückseite einer Karteikarte je Vorlage (auch für Druck/Anki-Export genutzt). */
export function front(t: CardTemplate, s: Species): { title: string; image?: string; audio?: string; lines?: string[] } {
  switch (t) {
    case "photo→name": return { title: "Welche Art?", image: s.media.primaryImage?.url };
    case "german→latin": return { title: s.names.german, lines: ["Wissenschaftlicher Name?"] };
    case "traits→name": return { title: "Welche Art?", lines: s.identification.keyDiagnosticTraits.map((l) => redact(l, s)) };
    case "audio→name": return { title: "Wer singt?", audio: s.audio?.songUrl };
    case "taxonomy": return { title: s.names.german, lines: ["Ordnung und Familie?"] };
    case "legal": return { title: s.names.german, lines: ["Rote Liste D, BNatSchG, FFH?"] };
  }
}
export function back(t: CardTemplate, s: Species): { title: string; sub: string; lines: string[] } {
  const c = s.conservation;
  const lines = t === "taxonomy" ? [`${s.taxonomy.class} › ${s.taxonomy.order} › ${s.taxonomy.family}`]
    : t === "legal" ? [`RL ${c.redListGermany} – ${RL_LABEL[c.redListGermany]}`, `BNatSchG: ${BNAT[c.bnatschgStatus]}`, `FFH: ${c.ffhDirective.join(", ") || "–"}${c.euBirdsDirective ? " · VS-RL I" : ""}`]
    : s.identification.keyDiagnosticTraits.slice(0, 3);
  return { title: s.names.german, sub: `${s.names.scientific} ${s.names.authorYear}`, lines: [...lines, ...(s.learningMeta.mnemonicTip ? [`Eselsbrücke: ${s.learningMeta.mnemonicTip}`] : [])] };
}

export function CardFace({ t, s, side }: { t: CardTemplate; s: Species; side: "front" | "back" }) {
  if (side === "front") { const f = front(t, s); return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {f.image && <img src={f.image} alt="Präparat" className="max-h-64 w-full object-contain" />}
      {f.audio && <audio src={audioSrc(f.audio)} controls className="w-full" />}
      <p className="font-display text-3xl text-primary">{f.title}</p>
      {f.lines && <ul className="space-y-1 text-left text-sm">{f.lines.map((l) => <li key={l}>· {l}</li>)}</ul>}
    </div>); }
  const b = back(t, s);
  return (
    <div className="flex h-full flex-col justify-center gap-2 p-4">
      <p className="font-display text-3xl leading-none text-primary">{b.title}</p><p className="latin text-soft">{b.sub}</p>
      <ul className="mt-2 space-y-1 text-sm">{b.lines.map((l) => <li key={l}>· {l}</li>)}</ul>
      <p className="mono mt-auto text-right text-[10px] text-soft">{s.catalogNumber}</p>
    </div>);
}
