/** Caching-Proxy für Tonaufnahmen (Xeno-canto liefert keine CORS-Header → Spektrogramm/Web Audio bräuchten sonst Zugriff). */
const ALLOWED = /^https:\/\/(www\.)?xeno-canto\.org\/\d+\/download$/;

export async function GET(req: Request) {
  const url = new URL(req.url).searchParams.get("u") ?? "";
  if (!ALLOWED.test(url)) return new Response("Nicht erlaubte Quelle", { status: 400 });
  const range = req.headers.get("range");
  const res = await fetch(url, { headers: range ? { range } : {}, next: { revalidate: 60 * 60 * 24 * 30 } });
  if (!res.ok && res.status !== 206) return new Response("Aufnahme nicht verfügbar", { status: 502 });
  const h = new Headers({ "Content-Type": res.headers.get("content-type") ?? "audio/mpeg", "Cache-Control": "public, max-age=2592000, immutable", "Accept-Ranges": "bytes" });
  for (const k of ["content-length", "content-range"]) { const v = res.headers.get(k); if (v) h.set(k, v); }
  return new Response(res.body, { status: res.status, headers: h });
}
