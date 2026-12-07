/* Naturkabinett Service Worker – offline im Wald.
 * Seiten/JS/CSS: stale-while-revalidate · Fotos/Audio: cache-first (max. Einträge begrenzt) */
const VERSION = "nk-v4";
const BASE = new URL(self.registration.scope).pathname.replace(/\/$/, "");
const SHELL = ["/", "/archiv/", "/karteikarten/", "/quiz/", "/leuchttisch/", "/baum/", "/tagebuch/", "/manifest.webmanifest", "/icon.svg", "/icon-192.png"].map((p) => BASE + p);
const MEDIA = "nk-media", MAX_MEDIA = 4000;

self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== MEDIA && k !== "nk-pages").map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function trim(cache) { const keys = await cache.keys(); for (let i = 0; i < keys.length - MAX_MEDIA; i++) await cache.delete(keys[i]); }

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
  e.respondWith(caches.open(VERSION).then(async (c) => {
    /* Suche in allen Caches (inkl. „nk-pages“ aus „Alles offline speichern“); Query (?_rsc, ?g) ist beim statischen Export bedeutungslos */
    const hit = await caches.match(req, { ignoreSearch: true });
    const net = fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit || c.match(BASE + "/"));
    return hit || net;
  }));
});

/* Vorab-Download eines Decks für Offline-Nutzung: postMessage({ type: "precache", urls: [...] }) */
self.addEventListener("message", (e) => {
  if (e.data?.type !== "precache") return;
  e.waitUntil(caches.open(MEDIA).then((c) => Promise.all(e.data.urls.map((u) => c.match(u).then((h) => h || fetch(u, { mode: "no-cors" }).then((r) => c.put(u, r)).catch(() => {}))))));
});
