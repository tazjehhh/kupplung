/** Leitet Aufnahmen ohne CORS über den eigenen Proxy (/api/audio), damit Web Audio sie analysieren kann. */
export const audioSrc = (url: string) => (/xeno-canto\.org/.test(url) ? `/api/audio?u=${encodeURIComponent(url)}` : url);
