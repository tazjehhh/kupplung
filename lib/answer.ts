import type { Species } from "./types.ts";
import { normalize } from "./format.ts";
import { levenshtein } from "./quiz.ts";

/** Vergleichsform: wie normalize, aber Umlaute ausgeschrieben und ohne Leerzeichen ("Grüner Knollenblätterpilz" → "gruenerknollenblaetterpilz"). */
export const norm = (t: string) =>
  normalize(t.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue")).replace(/[^a-z]/g, "");

/** Erlaubte Tippfehler je nach Länge: kurze Namen exakt, lange großzügiger. */
const tolerance = (n: number) => (n < 5 ? 0 : n < 10 ? 1 : 2);

const NAMES = new WeakMap<Species, string[]>();
const namesOf = (s: Species) => {
  let n = NAMES.get(s);
  if (!n) NAMES.set(s, (n = [s.names.german, ...(s.names.germanAliases ?? []), s.names.scientific, ...(s.names.synonyms ?? [])].map(norm).filter(Boolean)));
  return n;
};

/** Letztes Wort des deutschen Namens („Europäischer Dachs“ → „dachs“, „Busch-Windröschen“ → „windroeschen“) und „T. merula“. */
const shortsOf = (s: Species) => { const [g, sp] = s.names.scientific.split(" ");
  return [s.names.german.split(/[ -]/).at(-1)!, ...(sp ? [`${g![0]} ${sp}`] : [])].map(norm); };

/** Abstand der (normalisierten) Eingabe zum nächstliegenden Namen der Art, oder undefined, wenn außerhalb der Toleranz. */
function distance(x: string, s: Species): number | undefined {
  let best: number | undefined;
  for (const n of namesOf(s)) {
    const tol = tolerance(n.length);
    if (Math.abs(x.length - n.length) > tol) continue;
    const d = x === n ? 0 : levenshtein(x, n);
    if (d <= tol && (best === undefined || d < best)) best = d;
  }
  return best;
}

/**
 * Ordnet eine getippte Antwort einer Art zu. Richtig ist sie, wenn sie (bis auf Tippfehler) die gesuchte Art nennt –
 * außer sie nennt exakt eine andere Art. Sonst wird die nächstliegende Art geliefert (für den Doppelgänger-Hinweis).
 */
export function matchTyped(input: string, target: Species, all: Species[]): { correct: boolean; species?: Species; exact: boolean } {
  const x = norm(input); if (!x) return { correct: false, exact: false };
  const d = distance(x, target);
  let other: { s: Species; d: number } | undefined;
  for (const s of all) {
    if (s.id === target.id) continue;
    const e = distance(x, s);
    if (e !== undefined && (!other || e < other.d)) other = { s, d: e };
    if (other?.d === 0) break;
  }
  if (d !== undefined && (d === 0 || other?.d !== 0)) return { correct: true, species: target, exact: d === 0 };
  // Kurzname reicht, wenn er im ganzen Bestand nur diese Art meint
  if (other?.d !== 0) { const hits = all.filter((s) => shortsOf(s).includes(x)); if (hits.length === 1) return { correct: hits[0]!.id === target.id, species: hits[0], exact: true }; }
  return { correct: false, species: other?.s, exact: other?.d === 0 };
}
