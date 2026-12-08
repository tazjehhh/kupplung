import type { Species } from "./types.ts";

/** Vergleichsform: klein, Umlaute ausgeschrieben, ohne Leer-/Satzzeichen ("Grüner Knollenblätterpilz" → "gruenerknollenblaetterpilz"). */
export const norm = (t: string) => t.toLowerCase().trim()
  .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
  .normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, "");

function lev(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur[j] = v; rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
    prev = cur;
  }
  return prev[b.length]!;
}

/** Erlaubte Tippfehler je nach Länge: kurze Namen exakt, lange großzügiger. */
const tolerance = (n: number) => (n < 5 ? 0 : n < 10 ? 1 : 2);

const namesOf = (s: Species) => [s.names.german, ...(s.names.germanAliases ?? []), s.names.scientific, ...(s.names.synonyms ?? [])].map(norm).filter(Boolean);

/** Abstand der Eingabe zum nächstliegenden Namen der Art, oder undefined, wenn außerhalb der Toleranz. */
export function nameDistance(input: string, s: Species): number | undefined {
  const x = norm(input); if (!x) return undefined;
  let best: number | undefined;
  for (const n of namesOf(s)) {
    const d = lev(x, n, tolerance(n.length));
    if (d <= tolerance(n.length) && (best === undefined || d < best)) best = d;
  }
  return best;
}

/** Ordnet eine getippte Antwort einer Art zu: erst die gesuchte, sonst die nächstliegende andere (für den Doppelgänger-Hinweis). */
export function matchTyped(input: string, target: Species, all: Species[]): { correct: boolean; species?: Species; exact: boolean } {
  const d = nameDistance(input, target);
  if (d === 0) return { correct: true, species: target, exact: true };
  // Ein exakt getippter Name einer anderen Art zählt nicht als Tippfehler der gesuchten.
  const other = all.find((s) => s.id !== target.id && nameDistance(input, s) === 0);
  if (other) return { correct: false, species: other, exact: true };
  if (d !== undefined) return { correct: true, species: target, exact: false };
  let best: { s: Species; d: number } | undefined;
  for (const s of all) { const e = nameDistance(input, s); if (e !== undefined && (!best || e < best.d)) best = { s, d: e }; if (best?.d === 0) break; }
  return { correct: false, species: best?.s, exact: best?.d === 0 };
}
