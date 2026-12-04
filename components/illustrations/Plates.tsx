"use client";
import { useState } from "react";

export interface PlatePart { id: string; label: string; note: string; x: number; y: number }
/** Gemeinsamer Rahmen: Kupferstich-Tafel mit Hover-/Fokus-Labels an Messpunkten. */
export interface PlateProps { onPick?: (id: string) => void; quiz?: boolean; mark?: { id: string; ok: boolean } }
function Plate({ title, parts, children, onPick, quiz, mark }: { title: string; parts: PlatePart[]; children: React.ReactNode } & PlateProps) {
  const [a, setA] = useState<string | null>(null);
  const cur = parts.find((p) => p.id === a);
  return (
    <figure className="card p-3">
      <svg viewBox="0 0 400 220" role="img" aria-label={title} className="w-full text-ink" fill="none" stroke="currentColor" strokeWidth="1.2">
        {children}
        {parts.map((p) => (
          <g key={p.id} tabIndex={0} role="button" aria-label={quiz ? `Messpunkt ${parts.indexOf(p) + 1}` : `${p.label}: ${p.note}`} className="cursor-pointer outline-none"
            onClick={() => (onPick ? onPick(p.id) : setA(p.id))} onPointerEnter={(e) => e.pointerType === "mouse" && setA(p.id)} onPointerLeave={(e) => e.pointerType === "mouse" && setA(null)} onFocus={() => setA(p.id)} onBlur={() => setA(null)}>
            <circle cx={p.x} cy={p.y} r="18" fill="transparent" stroke="none" /><circle cx={p.x} cy={p.y} r="9" fill={mark?.id === p.id ? (mark.ok ? "var(--rlok)" : "var(--rl1)") : a === p.id && !quiz ? "var(--accent)" : "var(--surface)"} stroke="var(--accent)" />
            <circle cx={p.x} cy={p.y} r="2" fill="var(--accent)" stroke="none" />
          </g>))}
      </svg>
      <figcaption className="mono min-h-10 text-xs text-soft">
        {quiz ? title : cur ? <><b className="text-ink">{cur.label}</b> – {cur.note}</> : `${title} · Messpunkte antippen`}
      </figcaption>
    </figure>
  );
}

export const BIRD_PARTS: PlatePart[] = [
  { id: "scheitel", label: "Scheitel", note: "Oberseite des Kopfes; Kappenfarbe oft artdiagnostisch.", x: 92, y: 62 },
  { id: "uas", label: "Überaugenstreif", note: "Heller Streif über dem Auge (z. B. Fitis deutlich, Zilpzalp schwach).", x: 80, y: 75 },
  { id: "binde", label: "Flügelbinde", note: "Helle Binde auf den Großen Armdecken.", x: 190, y: 90 },
  { id: "hsp", label: "Handschwingenprojektion", note: "Überstand der Handschwingen über die Armschwingen am ruhenden Flügel.", x: 255, y: 112 },
  { id: "buerzel", label: "Bürzel", note: "Rückenende vor dem Schwanzansatz.", x: 285, y: 90 },
  { id: "usd", label: "Unterschwanzdecken", note: "Federn an der Schwanzunterseite; Färbung oft artspezifisch.", x: 300, y: 125 },
];
export function BirdPlate(props: PlateProps = {}) {
  return (<Plate title="Vogel-Topographie" parts={BIRD_PARTS} {...props}>
    <path d="M70 80 C70 55 105 50 118 72 C150 78 215 70 270 92 L340 118 L275 122 C240 150 150 150 118 112 C90 108 72 98 70 80Z" />
    <path d="M118 90 C170 95 230 105 262 112" /><circle cx="86" cy="72" r="2.5" fill="currentColor" />
    <path d="M70 80 L52 84 L70 86" /><line x1="150" y1="148" x2="146" y2="185" /><line x1="170" y1="148" x2="172" y2="185" />
  </Plate>);
}

export const PLANT_PARTS: PlatePart[] = [
  { id: "blatt", label: "Blattspreite", note: "Form (eiförmig, lanzettlich …) und Rand (ganzrandig, gesägt, gelappt).", x: 110, y: 100 },
  { id: "stellung", label: "Blattstellung", note: "wechselständig, gegenständig oder quirlig.", x: 200, y: 140 },
  { id: "bluete", label: "Blüte", note: "Kronblätter, Kelch, Staub- und Fruchtblätter → Blütenformel.", x: 300, y: 60 },
  { id: "stand", label: "Blütenstand", note: "Traube, Ähre, Dolde, Köpfchen, Rispe …", x: 300, y: 110 },
];
export function PlantPlate(props: PlateProps = {}) {
  return (<Plate title="Pflanzen-Morphologie" parts={PLANT_PARTS} {...props}>
    <path d="M200 205 L200 40" /><path d="M200 150 C160 140 120 120 100 100 C130 95 175 115 200 140" /><path d="M200 120 C240 110 270 100 290 95" />
    <circle cx="300" cy="55" r="14" /><circle cx="300" cy="55" r="5" /><path d="M200 70 C230 60 270 60 290 55" /><path d="M200 60 L300 110" strokeDasharray="3 3" />
  </Plate>);
}

export const INSECT_PARTS: PlatePart[] = [
  { id: "caput", label: "Caput", note: "Kopf mit Facettenaugen, Fühlern und Mundwerkzeugen.", x: 70, y: 105 },
  { id: "thorax", label: "Thorax", note: "Brust mit drei Beinpaaren und Flügelansätzen.", x: 140, y: 100 },
  { id: "elytren", label: "Elytren / Flügeldecken", note: "Verhärtete Vorderflügel der Käfer.", x: 230, y: 90 },
  { id: "geaeder", label: "Flügelgeäder", note: "Aderung: wichtiges Bestimmungsmerkmal (z. B. Libellen, Hautflügler).", x: 190, y: 55 },
  { id: "abdomen", label: "Abdomen", note: "Hinterleib; Segmentierung und Zeichnung.", x: 300, y: 110 },
  { id: "tarsus", label: "Tarsen", note: "Fußglieder; Gliederzahl systematisch relevant.", x: 150, y: 170 },
];
export function InsectPlate(props: PlateProps = {}) {
  return (<Plate title="Insekten-Anatomie" parts={INSECT_PARTS} {...props}>
    <circle cx="70" cy="105" r="16" /><ellipse cx="140" cy="102" rx="26" ry="20" /><ellipse cx="270" cy="108" rx="62" ry="26" />
    <path d="M170 90 C190 40 260 40 280 85" /><path d="M120 115 L100 165 L90 185" /><path d="M140 120 L150 170 L140 190" /><path d="M160 120 L190 165 L200 188" />
    <path d="M62 92 L40 60" /><path d="M78 92 L96 60" />
  </Plate>);
}

export const FISH_PARTS: PlatePart[] = [
  { id: "ruecken", label: "Rückenflosse(n)", note: "Zahl, Lage und Strahlen (Hart-/Weichstrahlen) bestimmen Familien.", x: 190, y: 50 },
  { id: "fett", label: "Fettflosse", note: "Strahlenlose Flosse – typisch für Salmoniden.", x: 285, y: 62 },
  { id: "seitenlinie", label: "Seitenlinienorgan", note: "Sinnesorgan für Strömung/Druck; Schuppenzahl der Linie ist Schlüsselmerkmal.", x: 200, y: 100 },
  { id: "bartel", label: "Barteln", note: "Tastfäden am Maul (Barbe, Gründling, Schmerle).", x: 62, y: 118 },
  { id: "kieme", label: "Kiemenöffnung", note: "Bei Neunaugen sieben Kiemenöffnungen.", x: 112, y: 100 },
  { id: "after", label: "Afterflosse", note: "Flossenform und Strahlenzahl unterscheiden Karpfenartige.", x: 270, y: 150 },
];
export function FishPlate(props: PlateProps = {}) {
  return (<Plate title="Fisch-Anatomie" parts={FISH_PARTS} {...props}>
    <path d="M50 110 C90 60 220 55 310 100 L350 70 L350 150 L310 120 C220 160 90 160 50 110Z" /><path d="M110 85 L110 135" />
    <path d="M150 70 C170 40 210 40 230 70" /><path d="M262 148 L280 170 L300 140" /><path d="M85 100 L310 108" strokeDasharray="4 2" />
    <path d="M58 118 L48 130" /><circle cx="78" cy="98" r="3" fill="currentColor" />
  </Plate>);
}

export const HERP_PARTS: PlatePart[] = [
  { id: "parotis", label: "Parotiden", note: "Ohrdrüsen hinter dem Auge (Kröten, Feuersalamander).", x: 120, y: 90 },
  { id: "pupille", label: "Pupillenform", note: "waagerecht-oval, senkrecht-geschlitzt oder rund – trennt viele Arten.", x: 78, y: 82 },
  { id: "kamm", label: "Rückenkamm", note: "Zur Paarungszeit bei Molch-Männchen.", x: 200, y: 62 },
  { id: "kiel", label: "Schuppenkielung", note: "Gekielte vs. glatte Rückenschuppen (Ringel- vs. Schlingnatter).", x: 250, y: 105 },
  { id: "schilde", label: "Kopfschilde", note: "Anordnung der Schilde (z. B. Praeocularia, Supralabialia).", x: 92, y: 110 },
];
export function HerpPlate(props: PlateProps = {}) {
  return (<Plate title="Amphibien- & Reptilien-Merkmale" parts={HERP_PARTS} {...props}>
    <path d="M60 95 C60 70 100 65 125 80 C170 70 260 80 330 120 C260 135 170 130 125 112 C95 118 62 112 60 95Z" />
    <ellipse cx="78" cy="82" rx="6" ry="3" /><path d="M170 72 C190 55 215 55 235 78" /><path d="M200 150 L190 185 M160 125 L150 170" />
    <path d="M236 100 l10 6 l10 -6 l10 6 l10 -6" />
  </Plate>);
}

export const MOLLUSC_PARTS: PlatePart[] = [
  { id: "apex", label: "Apex", note: "Spitze des Gehäuses (Embryonalgewinde).", x: 255, y: 40 },
  { id: "wirbel", label: "Windungen", note: "Zahl und Richtung (rechts-/linksgewunden) der Umgänge.", x: 235, y: 100 },
  { id: "muendung", label: "Mündung", note: "Form, Mundsaum und Zähne (Schließmundschnecken).", x: 160, y: 150 },
  { id: "nabel", label: "Nabel", note: "Offener, enger oder fehlender Nabel unter der Basis.", x: 215, y: 165 },
  { id: "schloss", label: "Schlosszähne", note: "Bei Muscheln: Anordnung der Zähne am Schlossrand.", x: 330, y: 150 },
];
export function MolluscPlate(props: PlateProps = {}) {
  return (<Plate title="Mollusken-Schalenterminologie" parts={MOLLUSC_PARTS} {...props}>
    <path d="M255 40 C300 50 300 120 240 160 C190 190 130 170 140 135 C150 100 210 100 215 130 C220 150 190 150 185 135" />
    <path d="M250 60 C275 75 270 115 235 135" /><ellipse cx="160" cy="150" rx="22" ry="15" />
    <path d="M300 160 C320 130 350 130 365 160 Z" /><path d="M325 150 l5 5 l5 -5" />
  </Plate>);
}

export const PLATES = [
  { title: "Vogel-Topographie", parts: BIRD_PARTS, C: BirdPlate }, { title: "Pflanzen-Morphologie", parts: PLANT_PARTS, C: PlantPlate },
  { title: "Insekten-Anatomie", parts: INSECT_PARTS, C: InsectPlate }, { title: "Fisch-Anatomie", parts: FISH_PARTS, C: FishPlate },
  { title: "Amphibien- & Reptilien-Merkmale", parts: HERP_PARTS, C: HerpPlate }, { title: "Mollusken-Schalenterminologie", parts: MOLLUSC_PARTS, C: MolluscPlate },
];
