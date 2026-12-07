import type { Species } from "./types";

/** Präfix für Dateien aus public/ (GitHub Pages liegt unter /<repo>/). */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Pfad mit Basis-Präfix (für fetch/Cache – Next-Links ergänzen ihn selbst). */
export const withBase = (path: string) => `${BASE}/${path.replace(/^\//, "")}`;
/** Lokale Aufnahmen (audio/…) liegen in public/ und werden mit dem Basis-Pfad versehen; externe URLs bleiben unverändert. */
export const audioSrc = (url: string) => (/^https?:/.test(url) ? url : withBase(url));

/** Alle Foto- und Ton-URLs einer Art (für den Offline-Cache). */
export function speciesMediaUrls(s: Species): string[] {
  const m = s.media;
  const imgs = [m?.primaryImage, m?.maleImage, m?.femaleImage, ...(m?.juvenileOrLarvaImages ?? []), ...(m?.detailImages ?? [])].map((x) => x?.url);
  const audio = [s.audio?.songUrl, s.audio?.callUrl].map((u) => (u ? audioSrc(u) : undefined));
  return [...imgs, ...audio].filter((u): u is string => !!u);
}
