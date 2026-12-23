/** Gemeldete Fotos (lokal gespeichert), damit unpassende Bilder gesammelt und später ersetzt werden können. */
export interface PhotoFlag { speciesId: string; url: string; thumbnailUrl?: string; caption: string; reason: string; at: number }
const KEY = "nk-foto-meldungen";
export const FLAG_REASONS = ["zu weit weg", "verdeckt / angeschnitten", "untypisch / Hybrid", "falsche Art", "unscharf"] as const;

export function getFlags(): PhotoFlag[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as PhotoFlag[]; } catch { return []; }
}
export function flagPhoto(f: Omit<PhotoFlag, "at">) {
  const list = getFlags().filter((x) => x.url !== f.url);
  localStorage.setItem(KEY, JSON.stringify([...list, { ...f, at: Date.now() }]));
}
export const clearFlags = () => localStorage.removeItem(KEY);
/** Klartext zum Weiterschicken (Messenger/Mail). */
export const flagsText = (list: PhotoFlag[], nameOf: (id: string) => string) =>
  list.map((f) => `${f.speciesId} ${nameOf(f.speciesId)} – ${f.reason} – ${f.caption}\n${f.url}`).join("\n\n");
