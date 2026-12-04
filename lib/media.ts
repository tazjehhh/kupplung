/** Präfix für Dateien aus public/ (GitHub Pages liegt unter /<repo>/). */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Lokale Aufnahmen (audio/…) liegen in public/ und werden mit dem Basis-Pfad versehen; externe URLs bleiben unverändert. */
export const audioSrc = (url: string) => (/^https?:/.test(url) ? url : `${BASE}/${url.replace(/^\//, "")}`);
