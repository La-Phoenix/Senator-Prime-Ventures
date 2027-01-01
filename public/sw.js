/* Makes the store and admin installable and quick. Only static files are cached.
   Pages, admin and APIs always come from the network, so prices and stock are never stale. */
const VERSION = "spv-v1";
const PRECACHE = ["/offline", "/icons/icon-192.png"];
const STATIC = /^\/(_next\/static|brand|icons|hero)\//;

self.addEventListener("install", (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (req.mode === "navigate") return e.respondWith(fetch(req).catch(() => caches.match("/offline")));
  if (!STATIC.test(url.pathname)) return;
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    const hit = await cache.match(req);
    const fresh = fetch(req).then((res) => { if (res.ok) cache.put(req, res.clone()); return res; });
    if (!hit) return fresh;
    fresh.catch(() => {});
    return hit;
  }));
});
