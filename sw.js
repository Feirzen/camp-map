/* Camp Map service worker: app works offline, map tiles you've seen or saved stay available. */
const APP = "cm-app-v8";
const TILES = "cm-tiles";
const DATA = "cm-data";
const SHELL = ["./", "index.html", "styles.css?v=5", "app.js?v=8", "trip-engine.js?v=1", "trips.js?v=1", "trips.css?v=1", "content.js?v=5", "vendor/maplibre-gl.js", "vendor/maplibre-gl.css",
  "manifest.webmanifest", "icons/favicon.svg", "icons/apple-touch-icon.png", "icons/icon-192.png", "data/areas/index.json", "trips/index.json"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(APP).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("cm-app-") && k !== APP).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// OpenFreeMap puts a weekly version in tile URLs; ignore it so saved tiles keep working.
const tileKey = u => u.replace(/\/planet\/[^/]+\//, "/planet/_/");

async function cacheFirst(req, cacheName, key) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(key || req);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok || res.type === "opaque") cache.put(key || req, res.clone());
    return res;
  } catch (err) {
    return new Response("", { status: 504 });
  }
}
async function networkFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    return (await cache.match(req)) || (await caches.match(req, { ignoreSearch: true })) || new Response("", { status: 504 });
  }
}

// Page loads: try the network first (so a new index.html is never stuck behind an old copy),
// but give up after ~3s and use the saved copy so it still opens fast with bad or no signal.
async function pageFirst(req) {
  const cache = await caches.open(APP);
  const net = fetch(req).then(res => { if (res.ok) { cache.put(req, res.clone()); if (req.mode === "navigate") cache.put("index.html", res.clone()); } return res; });
  const fallback = async () => (await cache.match(req, { ignoreSearch: true })) || (await cache.match("index.html")) || (await cache.match("./"));
  const timeout = new Promise(r => setTimeout(() => r(null), 3000));
  try {
    const first = await Promise.race([net, timeout]);
    if (first) return first;
    return (await fallback()) || await net;
  } catch {
    return (await fallback()) || new Response("", { status: 504 });
  }
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;

  const isPage = same && (req.mode === "navigate" || /\/(index\.html)?$/.test(url.pathname));
  if (isPage) return e.respondWith(pageFirst(req));
  // road trips: recordings never change under the same name, so a saved copy always wins.
  // Trip details try the network for 3 seconds, then use the saved copy (one weak bar shouldn't freeze the app).
  if (same && url.pathname.includes("/trips/")) {
    if (url.pathname.endsWith(".mp3")) return e.respondWith(caches.match(req.url).then(r => r || fetch(req)));
    return e.respondWith(Promise.race([networkFirst(req, DATA), new Promise(r => setTimeout(r, 3000)).then(() => caches.match(req, { ignoreSearch: true })).then(r => r || new Promise(() => {}))]));
  }
  if (same && url.pathname.includes("/data/")) return e.respondWith(networkFirst(req, DATA));
  if (same) return e.respondWith(caches.match(req, { ignoreSearch: false }).then(r => r || caches.match(req, { ignoreSearch: true })).then(r => r || fetch(req).catch(() => caches.match("index.html"))));

  // map tiles, fonts for labels, sprites, satellite and topo
  if (url.hostname === "tiles.openfreemap.org") {
    const last = url.pathname.split("/").pop();
    if (url.pathname.startsWith("/styles/") || !last.includes(".")) return e.respondWith(networkFirst(req, TILES));
    return e.respondWith(cacheFirst(req, TILES, tileKey(req.url)));
  }
  if (url.hostname === "basemap.nationalmap.gov") return e.respondWith(cacheFirst(req, TILES));
  if (url.hostname.endsWith("fonts.googleapis.com") || url.hostname.endsWith("fonts.gstatic.com")) return e.respondWith(cacheFirst(req, TILES));
  if (url.hostname === "api.open-meteo.com") return e.respondWith(networkFirst(req, DATA));
  if (url.hostname === "feirzen.github.io") return e.respondWith(networkFirst(req, APP));
});
