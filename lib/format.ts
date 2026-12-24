import type { Species, RedList } from "@/lib/types";

export const RL_LABEL: Record<RedList, string> = {
  "0": "Ausgestorben/verschollen", "1": "Vom Aussterben bedroht", "2": "Stark gefährdet", "3": "Gefährdet",
  G: "Gefährdung unbekannten Ausmaßes", R: "Extrem selten", V: "Vorwarnliste", "*": "Ungefährdet", D: "Daten unzureichend",
  nb: "Nicht bewertet", "♦": "Nicht bewertet (Neobiota)",
};
export function rlColor(c: RedList): string {
  return c === "0" || c === "1" ? "var(--rl1)" : c === "2" ? "var(--rl2)" : c === "3" || c === "G" || c === "R" ? "var(--rl3)"
    : c === "V" ? "var(--accent)" : c === "*" ? "var(--rlok)" : "var(--ink-soft)";
}
export const BNAT: Record<Species["conservation"]["bnatschgStatus"], string> = {
  none: "nicht geschützt", besonders_geschuetzt: "besonders geschützt", streng_geschuetzt: "streng geschützt",
};
export const MONTHS_DE = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
export const MONTH_NAMES = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
/** Aktueller Monat 1–12. */
export const currentMonth = (now = Date.now()) => new Date(now).getMonth() + 1;

/** Länge für den Größenvergleich: Mittelwert aus Länge, sonst Höhe, sonst Spannweite. */
export function sizeCm(s: Species): number | undefined {
  const m = s.identification.measurements; const r = m.lengthCm ?? m.heightCm ?? m.wingspanCm;
  return r ? (r[0] + r[1]) / 2 : undefined;
}

export function normalize(t: string): string {
  return t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss").replace(/[^a-z0-9 ]/g, " ");
}

/** Volltext-Index: deutsch, latein, Aliase, Familie, Merkmale, Eselsbrücke. */
export function searchText(s: Species): string {
  return normalize([s.names.german, s.names.scientific, ...(s.names.germanAliases ?? []), ...(s.names.synonyms ?? []),
    s.names.english ?? "", s.taxonomy.family, s.taxonomy.order, s.taxonomy.class, ...s.identification.keyDiagnosticTraits,
    s.learningMeta.mnemonicTip ?? "", s.audio?.mnemonic ?? "", ...s.ecology.habitats].join(" "));
}

const LEVELS = ["kingdom", "phylum", "class", "order", "family", "genus", "species"] as const;
export const LEVEL_DE: Record<(typeof LEVELS)[number], string> = { kingdom: "Reich", phylum: "Stamm", class: "Klasse", order: "Ordnung", family: "Familie", genus: "Gattung", species: "Art" };
/** Tiefste gemeinsame taxonomische Ebene und die Ebene, ab der sich die Arten trennen. */
export function taxonomicSplit(list: Species[]): { shared?: string; sharedName?: string; splitsAt?: string } {
  let last: (typeof LEVELS)[number] | undefined;
  for (const l of LEVELS) { if (new Set(list.map((s) => s.taxonomy[l])).size > 1) return { shared: last && LEVEL_DE[last], sharedName: last && list[0]!.taxonomy[last], splitsAt: LEVEL_DE[l] }; last = l; }
  return { shared: "Art", sharedName: list[0]?.names.scientific };
}

/** Maßangabe: ab 1 m in Metern, sonst in cm (bzw. mm unter 1 cm). */
export function fmtRange([a, b]: [number, number]): string {
  const de = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",");
  if (b >= 100) return `${de(a / 100)}–${de(b / 100)} m`;
  return b < 1 ? `${de(a * 10)}–${de(b * 10)} mm` : `${de(a)}–${de(b)} cm`;
}
