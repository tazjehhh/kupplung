/** Eine Quelle für Navigation, Offline-Seiten und Links zwischen den Bereichen. */
export const TABS = [
  { href: "/", label: "Lernen", icon: "🧭" },
  { href: "/arten/", label: "Arten", icon: "🔎" },
  { href: "/meins/", label: "Meins", icon: "🗂" },
] as const;

/** Seiten, die für die Offline-Nutzung vorab gespeichert werden (zusätzlich alle /art/<id>/). */
export const OFFLINE_PAGES = ["/", "/lernen/", "/arten/", "/meins/", "/vergleichen/", "/werkstatt/"] as const;

/** Links in die Lernrunde. focus z. B. "all", "season", "weak", "group:birds", "habitat:forest", "taxon:family:Paridae". */
export const learnHref = (focus: string, opts: { practice?: boolean } = {}) =>
  `/lernen/?f=${encodeURIComponent(focus)}&go=1${opts.practice ? "&ueben=1" : ""}`;
/** Explorer-Knoten, z. B. exploreHref("family", "Paridae"). */
export const exploreHref = (rank?: string, name?: string) => (rank && name ? `/arten/?p=${encodeURIComponent(`${rank}:${name}`)}` : "/arten/");
export const compareHref = (ids: string[]) => `/vergleichen/?ids=${ids.join(",")}`;
