/* Naturkabinett Service Worker – offline im Wald.
 * Seiten: Netz zuerst (Cache nur offline) · gehashte Build-Dateien und Fotos/Audio: Cache zuerst */
const VERSION = "nk-v6";
const PAGES = "nk-pages";
const BASE = new URL(self.registration.scope).pathname.replace(/\/$/, "");
/* Muss zu OFFLINE_PAGES in lib/routes.ts passen */
const SHELL = ["/", "/lernen/", "/arten/", "/meins/", "/vergleichen/", "/werkstatt/", "/manifest.webmanifest", "/icon.svg", "/icon-192.png"].map((p) => BASE + p);
const MEDIA = "nk-media", MAX_MEDIA = 4000;

self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== MEDIA && k !== PAGES).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

/* Aufräumen höchstens alle 30 s statt nach jedem Foto */
let trimTimer = 0;
function trim(cache) { if (trimTimer) return; trimTimer = setTimeout(async () => { trimTimer = 0; const keys = await cache.keys(); for (let i = 0; i < keys.length - MAX_MEDIA; i++) await cache.delete(keys[i]); }, 30000); }

self.addEventListener("fetch", (e) => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  const isMedia = /\.(jpe?g|png|webp|mp3|wav|ogg)$/i.test(url.pathname) || /inaturalist|wikimedia|xeno-canto/.test(url.host) || url.pathname.startsWith(BASE + "/audio/");
  if (isMedia) {
    e.respondWith(caches.open(MEDIA).then(async (c) => {
      const hit = await c.match(req); if (hit) return hit;
      try { const res = await fetch(req); if (res.ok || res.type === "opaque") { c.put(req, res.clone()); trim(c); } return res; }
      catch { return new Response("", { status: 504 }); }
    })); return;
  }
  if (url.origin !== location.origin) return;
  /* Gehashte Build-Dateien ändern sich nie: Cache zuerst */
  if (url.pathname.startsWith(BASE + "/_next/static/")) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return res; })));
    return;
  }
  /* Seiten und Seitendaten: Netz zuerst, damit Updates sofort ankommen. Offline (oder nach 4 s ohne Antwort) aus dem Cache.
   * Gespeicherte Offline-Seiten („nk-pages“) werden dabei mit aktualisiert, statt ewig alt zu bleiben.
   * Query (?_rsc, ?g) ist beim statischen Export bedeutungslos. */
  e.respondWith((async () => {
    const cached = () => caches.match(req, { ignoreSearch: true }).then((h) => h || caches.match(BASE + "/"));
    const net = fetch(req).then(async (res) => {
      if (res.ok) {
        const key = url.origin + url.pathname;
        (await caches.open(VERSION)).put(key, res.clone());
        const pages = await caches.open(PAGES); if (await pages.match(key)) pages.put(key, res.clone());
      }
      return res;
    });
    const timeout = new Promise((r) => setTimeout(r, 4000)).then(cached);
    try { return await Promise.race([net, timeout]) || await net; } catch { return (await cached()) || new Response("Offline", { status: 503 }); }
  })());
});

