/* Camp Map: one warm map for free camping, campgrounds, hikes, and cool spots around Utah. */
(() => {
"use strict";
const C = window.CM_CONTENT;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const LS = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem("cm-" + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("cm-" + k, JSON.stringify(v)); } catch {} }
};

/* ---------- icons (path-only so they work in HTML and on the map canvas) ---------- */
const I = {
  tent: "M3 20L12 5l9 15M12 5v15M8.5 20l3.5-5.5 3.5 5.5",
  hot: "M8 3.5c-1.5 2 1.5 3 0 5M12 3.5c-1.5 2 1.5 3 0 5M16 3.5c-1.5 2 1.5 3 0 5M3.5 14c2.7-1.6 5.8 1.6 8.5 0s5.8-1.6 8.5 0M3.5 18.5c2.7-1.6 5.8 1.6 8.5 0s5.8-1.6 8.5 0",
  cave: "M3 20c0-7 4-13 9-13s9 6 9 13zM9.5 20c0-3 1.1-5.5 2.5-5.5s2.5 2.5 2.5 5.5",
  fall: "M4.5 4h15M8 4c0 6 1 10 0 16M12 4v16M16 4c0 6-1 10 0 16",
  view: "M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 9.5a2.5 2.5 0 1 1 0 5a2.5 2.5 0 1 1 0-5z",
  arch: "M3 20v-9a9 9 0 0 1 18 0v9h-5v-8a4 4 0 0 0-8 0v8z",
  trail: "M3 19l6-10 4 6 3-4 5 8z",
  lake: "M3 10c3-2 6 2 9 0s6-2 9 0M3 15c3-2 6 2 9 0s6-2 9 0",
  star: "M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z",
  dollar: "M12 3v18M16.5 7.5c-1-1.3-2.6-2-4.5-2-2.5 0-4 1.3-4 3.2 0 4.3 9 2.4 9 6.8 0 1.9-1.8 3.3-4.5 3.3-2 0-3.8-.8-4.8-2.2",
  flame: "M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-3.5 2-5 1 1 1.5 2 1.5 3 1-2 1.5-5 1.5-8z",
  cal: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  car: "M5 16h14l-1.5-6h-11zM7 16v2.5M17 16v2.5M8 13h.01M16 13h.01",
  paw: "M12 12.3c-2.7 0-5.2 3.3-5.2 5.4 0 1.6 1.2 2.5 2.7 2.5 1 0 1.6-.5 2.5-.5s1.5.5 2.5.5c1.5 0 2.7-.9 2.7-2.5 0-2.1-2.5-5.4-5.2-5.4zM3.6 11.2a1.6 2 0 1 0 3.2 0a1.6 2 0 1 0-3.2 0zM7.4 6.9a1.7 2.2 0 1 0 3.4 0a1.7 2.2 0 1 0-3.4 0zM13.2 6.9a1.7 2.2 0 1 0 3.4 0a1.7 2.2 0 1 0-3.4 0zM17.2 11.2a1.6 2 0 1 0 3.2 0a1.6 2 0 1 0-3.2 0z",
  drop: "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z",
  trees: "M7 3l-4 8h3l-3 6h8l-3-6h3zM7 17v4M17 6l-3 6h2l-2 5h6l-2-5h2zM17 17v4",
  sun: "M12 8a4 4 0 1 1 0 8a4 4 0 1 1 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5",
  link: "M7 17L17 7M9 7h8v8",
  nav: "M3.5 11.2L20.5 3.5l-7.7 17-2-7.3z",
  gear: "M10.3 2.5h3.4l.5 2.6a7.6 7.6 0 0 1 2 1.1l2.5-.9 1.7 3-2 1.7a7.7 7.7 0 0 1 0 2.3l2 1.7-1.7 3-2.5-.9a7.6 7.6 0 0 1-2 1.1l-.5 2.6h-3.4l-.5-2.6a7.6 7.6 0 0 1-2-1.1l-2.5.9-1.7-3 2-1.7a7.7 7.7 0 0 1 0-2.3l-2-1.7 1.7-3 2.5.9a7.6 7.6 0 0 1 2-1.1zM12 9a3 3 0 1 1 0 6a3 3 0 1 1 0-6z",
  list: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  flag: "M5 21V4M5 4h11l-2 4 2 4H5",
  ask: "M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8",
  close: "M6 6l12 12M18 6L6 18",
  back: "M15 5l-7 7 7 7",
  down: "M12 4v10M8 10l4 4 4-4M5 19h14",
  check: "M5 12.5l4.5 4.5L19 7",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
  dist: "M4 18c4 0 4-12 8-12s4 12 8 12",
  land: "M4 5h16v14H4zM4 12h16M12 5v14",
  info: "M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18zM12 8v.01M11 12h1v5h1",
  plus: "M12 5v14M5 12h14",
  dot: "M12 7.5a4.5 4.5 0 1 1 0 9a4.5 4.5 0 1 1 0-9z",
  book: "M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14",
  sound: "M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11",
  cloud: "M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z",
  rain: "M7 15h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 15zM9 18l-1 3M13 18l-1 3M17 18l-1 3",
  snow: "M7 15h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 15zM9 19h.01M13 19h.01M17 19h.01M11 21.5h.01M15 21.5h.01",
  storm: "M7 15h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 15zM13 15l-2 4h3l-2 4",
  share: "M12 3v12M8 7l4-4 4 4M5 12v8h14v-8",
  heart: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z",
  lock: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3",
  road: "M8.5 4L4 20M15.5 4L20 20M12 5v2.5M12 11v2.5M12 17v3",
  clock: "M12 3.5a8.5 8.5 0 1 1 0 17a8.5 8.5 0 1 1 0-17zM12 7.5V12l3 2",
  play: "M8 5.5v13l10.5-6.5z",
  pause: "M8.5 5.5v13M15.5 5.5v13",
  turn: "M6 20v-7a4 4 0 0 1 4-4h8M14 5l4 4-4 4",
  moon: "M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"
};
const ic = (n, cls = "ic") => `<svg viewBox="0 0 24 24" class="${cls}" aria-hidden="true"><path d="${I[n] || I.dot}"/></svg>`;

/* ---------- what each kind of place is ---------- */
const KIND = {
  free_camp: { label: "Free camping", icon: "tent", group: "free", bg: "#D97757" },
  campground: { label: "Campground", icon: "tent", group: "camps", bg: "#FFFCF5" },
  hot_spring: { label: "Hot spring", icon: "hot", group: "sights", bg: "#F8DCCB" },
  cave: { label: "Cave", icon: "cave", group: "sights", bg: "#FFFCF5" },
  landmark: { label: "Landmark", icon: "arch", group: "sights", bg: "#FFFCF5" },
  waterfall: { label: "Waterfall", icon: "fall", group: "sights", bg: "#DCEAF3" },
  lake: { label: "Lake", icon: "lake", group: "sights", bg: "#DCEAF3" },
  view: { label: "Viewpoint", icon: "view", group: "sights", bg: "#FFFCF5" },
  trailhead: { label: "Trailhead", icon: "trail", group: "hikes", bg: "#FFFCF5" },
  hike: { label: "Hike", icon: "trail", group: "hikes", bg: "#E3EEDA" },
  pin: { label: "Your pin", icon: "star", group: "pins", bg: "#F2C14E" }
};
const GROUPS = [
  { id: "free", label: "Free camping", icon: "tent" },
  { id: "camps", label: "Campgrounds", icon: "tent" },
  { id: "hikes", label: "Hikes + trails", icon: "trail" },
  { id: "sights", label: "Cool spots", icon: "view" },
  { id: "pins", label: "My pins", icon: "star" }
];
const groupIcon = { free: '<span class="mini"></span>', camps: ic("tent"), hikes: ic("trail"), sights: ic("view"), pins: ic("star") };

/* ---------- state ---------- */
const S = {
  base: LS.get("base", "map"),
  on: Object.assign({ free: true, camps: true, hikes: false, sights: true, pins: true }, LS.get("on2", {})),
  landMode: LS.get("landMode", "off"),   // off | camp | owner
  must: Object.assign({ dogs: false, easy: false }, LS.get("must", {})),
  me: null,
  vol: LS.get("vol", 0.5),
  pins: LS.get("pins", []),
  saved: LS.get("saved", {}),       // offline areas: id -> {label, tiles, at}
  areas: [], places: [], osm: [], land: null, meta: null
};
const save = () => { LS.set("base", S.base); LS.set("on2", S.on); LS.set("landMode", S.landMode); LS.set("must", S.must); LS.set("pins", S.pins); LS.set("saved", S.saved); LS.set("vol", S.vol); };

/* ---------- sound: one soft tick, nothing loud ---------- */
let actx;
function tick(up = true) {
  if (!S.vol) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.type = "sine"; o.frequency.setValueAtTime(up ? 740 : 520, t); o.frequency.exponentialRampToValueAtTime(up ? 980 : 420, t + 0.08);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06 * S.vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.18);
  } catch {}
}

/* ---------- shared kit: flags only (this app has its own settings) ---------- */
window.KitConfig = { gear: null };

/* ---------- toast + sheet ---------- */
let toastT;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2200); }
const sheet = $("#sheet"), body = $("#sheetBody"), scrim = $("#scrim");
let sheetStack = [];
function openSheet(html, { push = false, after } = {}) {
  if (push && !sheet.hidden) sheetStack.push(body.innerHTML); else sheetStack = [];
  body.innerHTML = html; body.scrollTop = 0;
  sheet.hidden = false; scrim.hidden = false; requestAnimationFrame(() => sheet.classList.remove("hidden"));
  $(".bottom").classList.add("away");
  if (after) after(body);
}
function closeSheet() {
  sheet.classList.add("hidden"); scrim.hidden = true; $(".bottom").classList.remove("away"); sheetStack = [];
  if (selMarker) { selMarker.remove(); selMarker = null; }
  if (location.hash) history.replaceState(null, "", location.pathname);
  setTimeout(() => { if (sheet.classList.contains("hidden")) sheet.hidden = true; }, 320);
}
sheet.classList.add("hidden");
$("#grab").onclick = closeSheet; scrim.onclick = closeSheet;
let dragY = null;
$("#grab").addEventListener("touchstart", e => dragY = e.touches[0].clientY, { passive: true });
$("#grab").addEventListener("touchmove", e => { if (dragY == null) return; const d = Math.max(0, e.touches[0].clientY - dragY); sheet.style.transform = `translateY(${d}px)`; }, { passive: true });
$("#grab").addEventListener("touchend", e => { const d = e.changedTouches[0].clientY - (dragY ?? 0); sheet.style.transform = ""; dragY = null; if (d > 70) closeSheet(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });
body.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act, v = b.dataset.v;
  if (a === "close") closeSheet();
  else if (a === "back") { const prev = sheetStack.pop(); if (prev != null) { body.innerHTML = prev; body.scrollTop = 0; window.CM.onBack?.(); } else closeSheet(); }
  else if (a === "place") openPlace(findPlace(v), true);
  else if (a === "area") openArea(S.areas.find(x => x.id === v), true);
  else if (a === "guide") openGuide(v, true);
  else if (a === "fly") { const [lon, lat, z] = v.split(",").map(Number); map.flyTo({ center: [lon, lat], zoom: z || 13, speed: 1.4 }); closeSheet(); }
  else if (a === "savepin") { const [lon, lat] = v.split(",").map(Number); editPin({ lon, lat, name: b.dataset.name || "" }); }
  else if (a === "editpin") editPin(S.pins.find(p => p.id === v));
  else if (a === "delpin") { S.pins = S.pins.filter(p => p.id !== v); save(); refreshPins(); closeSheet(); toast("Pin removed"); tick(false); }
  else if (a === "ask") askClaude(b.dataset.q);
  else if (a === "dl") downloadArea(v);
  else if (a === "dlview") downloadView();
  else if (a === "unsave") { delete S.saved[v]; save(); openMenu(); }
  else if (a === "export") exportPins(b);
  else if (a === "exportgpx") exportGpx(b);
  else if (a === "import") { pinStatus(""); $("#importFile")?.click(); }
  else if (a === "clearTiles") clearTiles();
  else if (a === "nearby") openList();
  else if (a === "guides") openGuides(true);
  else if (a === "flag") { closeSheet(); setTimeout(() => window.Kit?.flag?.menu ? window.Kit.flag.menu() : toast("Flags aren't loaded"), 350); }
  else if (a === "share") share(v, b.dataset.name, b.dataset.lat, b.dataset.lon, b.dataset.note, b);
  else if (a === "land") { S.landMode = v; save(); applyLand(); renderChips(); const y = body.scrollTop; openMenu(); body.scrollTop = y; tick(); }
});

/* ---------- map ---------- */
const start = LS.get("view", { center: [-111.45, 40.35], zoom: 8.4 });
const map = new maplibregl.Map({
  container: "map", style: "https://tiles.openfreemap.org/styles/liberty",
  center: start.center, zoom: start.zoom, attributionControl: false, maxPitch: 0, dragRotate: false, pitchWithRotate: false
});
map.touchZoomRotate.disableRotation();
map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");
map.addControl(new maplibregl.ScaleControl({ unit: "imperial", maxWidth: 80 }), "bottom-left");
window.__map = map; window.__S = S;

const USGS = "https://basemap.nationalmap.gov/arcgis/rest/services";
const RASTERS = {
  sat: { tiles: [`${USGS}/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}`], maxzoom: 16, attribution: "USGS The National Map" },
  topo: { tiles: [`${USGS}/USGSTopo/MapServer/tile/{z}/{y}/{x}`], maxzoom: 16, attribution: "USGS The National Map" },
  hill: { tiles: [`${USGS}/USGSShadedReliefOnly/MapServer/tile/{z}/{y}/{x}`], maxzoom: 15, attribution: "USGS" }
};
const AG = C.agencies;
const landColor = (k) => ["match", ["get", "agency"], ...Object.entries(AG).filter(([a]) => a !== "NONE").flatMap(([a, v]) => [a, v[k]]), "#DDD3C3"];

function warmify() {
  const style = map.getStyle(); let firstSymbol;
  for (const l of style.layers) {
    const id = l.id, set = (p, v) => { try { map.setPaintProperty(id, p, v); } catch {} };
    if (l.type === "symbol" && !firstSymbol) firstSymbol = id;
    if (l.type === "background") set("background-color", "#F5F0E6");
    else if (l.type === "fill") {
      if (/water/.test(id)) set("fill-color", "#AFCDE0");
      else if (/wood|forest|park|grass|landcover|scrub|wetland/.test(id)) { set("fill-color", "#D9E3C6"); set("fill-opacity", 0.55); }
      else if (/building/.test(id)) set("fill-color", "#E7DCCB");
      else if (/landuse|residential|aeroway/.test(id)) set("fill-color", "#EEE5D5");
      else if (/ice|glacier|sand|rock/.test(id)) set("fill-color", "#EDE6DA");
    } else if (l.type === "line") {
      if (/waterway|river|stream/.test(id)) set("line-color", "#8DB8D8");
      else if (/casing/.test(id)) set("line-color", "#CDBEA3");
      else if (/path|track|cycle|pier/.test(id)) set("line-color", "#B5A98F");
      else if (/boundary|admin/.test(id)) set("line-color", "#BBAE96");
      else if (/motorway|trunk/.test(id)) set("line-color", "#E2A65C");
      else if (/primary/.test(id)) set("line-color", "#EDC387");
      else if (/secondary|tertiary/.test(id)) set("line-color", "#F6DDB2");
      else if (/road|highway|street|bridge|tunnel|minor|service/.test(id)) set("line-color", "#FFFDF8");
    } else if (l.type === "symbol") {
      if (/^poi/.test(id)) { try { map.setLayoutProperty(id, "visibility", "none"); } catch {} continue; }
      set("text-color", /place|city|town|village/.test(id) ? "#1F1E1B" : "#3D3A34"); set("text-halo-color", "#F5F0E6"); set("text-halo-width", 1.6);
      if (/water_name|waterway/.test(id)) set("text-color", "#3E6F94");
    } else if (l.type === "fill-extrusion") { try { map.setLayoutProperty(id, "visibility", "none"); } catch {} }
  }
  return firstSymbol;
}

function makeIcon(kind, approx) {
  const k = KIND[kind], size = 34, r = 2, c = document.createElement("canvas");
  c.width = c.height = (size + 6) * r;
  const x = c.getContext("2d"); x.scale(r, r);
  const cx = (size + 6) / 2;
  x.beginPath(); x.arc(cx + 1.5, cx + 1.5, size / 2 - 1, 0, Math.PI * 2); x.fillStyle = "rgba(31,30,27,.18)"; x.fill();
  x.beginPath(); x.arc(cx, cx, size / 2 - 1, 0, Math.PI * 2); x.fillStyle = k.bg; x.fill();
  x.lineWidth = 1.7; x.strokeStyle = "#1F1E1B"; if (approx) x.setLineDash([3, 2.5]); x.stroke(); x.setLineDash([]);
  const s = 0.72; x.save(); x.translate(cx - 12 * s, cx - 12 * s); x.scale(s, s);
  x.lineWidth = 1.9 / s * 0.9; x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = "#1F1E1B";
  const p = new Path2D(I[k.icon]);
  if (kind === "pin") { x.fillStyle = "#FFFCF5"; x.fill(p); }
  x.stroke(p); x.restore();
  return { width: c.width, height: c.height, data: x.getImageData(0, 0, c.width, c.height).data };
}

const empty = { type: "FeatureCollection", features: [] };
map.on("load", async () => {
  const firstSymbol = warmify();
  for (const kind of Object.keys(KIND)) {
    map.addImage("k-" + kind, makeIcon(kind, false), { pixelRatio: 2 });
    map.addImage("k-" + kind + "-a", makeIcon(kind, true), { pixelRatio: 2 });
  }
  for (const [id, src] of Object.entries(RASTERS)) map.addSource(id, { type: "raster", tileSize: 256, ...src });
  map.addLayer({ id: "hill", type: "raster", source: "hill", paint: { "raster-opacity": 0.2, "raster-saturation": -0.7 } }, firstSymbol);
  map.addLayer({ id: "sat", type: "raster", source: "sat", layout: { visibility: "none" }, paint: { "raster-fade-duration": 200 } }, firstSymbol);
  map.addLayer({ id: "topo", type: "raster", source: "topo", layout: { visibility: "none" }, paint: { "raster-opacity": 0.95 } }, firstSymbol);
  // labels get their own copy of each source so missing fonts (offline) can never hide the icons
  ["land", "trails", "osm", "curated", "pins", "areas", "osmL", "curatedL", "pinsL", "areasL"].forEach(id => map.addSource(id, { type: "geojson", data: empty }));
  map.addLayer({ id: "land-fill", type: "fill", source: "land", layout: { visibility: "none" }, paint: { "fill-color": landColor("fill"), "fill-opacity": 0.5 } }, firstSymbol);
  map.addLayer({ id: "land-line", type: "line", source: "land", layout: { visibility: "none" }, paint: { "line-color": landColor("line"), "line-width": 1, "line-opacity": 0.75 } }, firstSymbol);
  map.addLayer({ id: "trails", type: "line", source: "trails", minzoom: 11, layout: { "line-cap": "round" }, paint: { "line-color": "#A8492A", "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1, 15, 2.6], "line-dasharray": [0.6, 2.2], "line-opacity": 0.85 } });
  // the open road trip: its line and its stops
  ["trip", "trip-stops"].forEach(id => map.addSource(id, { type: "geojson", data: empty }));
  map.addLayer({ id: "trip-case", type: "line", source: "trip", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#1F1E1B", "line-width": ["interpolate", ["linear"], ["zoom"], 6, 5.5, 13, 10] } });
  map.addLayer({ id: "trip-line", type: "line", source: "trip", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#F2C14E", "line-width": ["interpolate", ["linear"], ["zoom"], 6, 3, 13, 6.5] } });
  const label = { "text-field": ["get", "name"], "text-font": ["Noto Sans Regular"], "text-size": 12, "text-offset": [0, 1.55], "text-anchor": "top", "text-max-width": 9, "text-optional": true };
  const lpaint = { "text-color": "#1F1E1B", "text-halo-color": "#FFFCF5", "text-halo-width": 1.6 };
  // icons and labels are separate layers so icons still draw if label fonts can't load offline
  map.addLayer({ id: "osm-lbl", type: "symbol", source: "osmL", minzoom: 13, layout: { ...label, "text-size": 11, "text-offset": [0, 1.3] }, paint: lpaint });
  map.addLayer({ id: "cur-lbl", type: "symbol", source: "curatedL", minzoom: 11, layout: label, paint: lpaint });
  map.addLayer({ id: "pin-lbl", type: "symbol", source: "pinsL", minzoom: 10, layout: label, paint: lpaint });
  map.addLayer({ id: "osm-sym", type: "symbol", source: "osm", minzoom: 11, layout: { "icon-image": ["concat", "k-", ["get", "kind"]], "icon-size": ["interpolate", ["linear"], ["zoom"], 9, 0.62, 14, 0.85], "icon-allow-overlap": ["step", ["zoom"], false, 13, true] } });
  map.addLayer({ id: "cur-sym", type: "symbol", source: "curated", layout: { "icon-image": ["concat", "k-", ["get", "kind"], ["case", ["get", "approx"], "-a", ""]], "icon-size": ["interpolate", ["linear"], ["zoom"], 7, 0.7, 13, 1.05], "icon-allow-overlap": ["step", ["zoom"], false, 11, true] }, paint: { "icon-opacity": ["case", ["==", ["get", "open"], false], 0.45, 1] } });
  // researched areas: a thin hand-drawn outline around their spots, fading out as you zoom in
  const fade = ["interpolate", ["linear"], ["zoom"], 9.5, 1, 11.5, 0];
  map.addLayer({ id: "area-fill", type: "fill", source: "areas", maxzoom: 11.5, paint: { "fill-color": "#D97757", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 9.5, 0.05, 11.5, 0] } }, "osm-lbl");
  map.addLayer({ id: "area-line", type: "line", source: "areas", maxzoom: 11.5, layout: { "line-join": "round" }, paint: { "line-color": "#C8643F", "line-width": 1.4, "line-dasharray": [3, 2], "line-opacity": fade } }, "osm-lbl");
  map.addLayer({ id: "area-lbl", type: "symbol", source: "areasL", maxzoom: 11, layout: { "text-field": ["get", "name"], "text-font": ["Noto Sans Bold"], "text-size": 12, "text-max-width": 9, "text-letter-spacing": 0.03, "symbol-placement": "point" }, paint: { "text-color": "#8A4120", "text-halo-color": "#FFFCF5", "text-halo-width": 2, "text-opacity": fade } });
  map.addLayer({ id: "pin-sym", type: "symbol", source: "pins", layout: { "icon-image": "k-pin", "icon-size": 1.05, "icon-allow-overlap": true } });
  map.addLayer({ id: "trip-sym", type: "symbol", source: "trip-stops", layout: { "icon-image": ["concat", "k-", ["get", "kind"]], "icon-size": ["interpolate", ["linear"], ["zoom"], 6, 0.6, 10, 1], "icon-allow-overlap": true } });
  applyBase(); applyLand(); applyLayers(); refreshPins();
  await loadData();
});
// keep the credits tucked into the little (i) unless he taps it
let attribOpened = false;
document.addEventListener("click", e => { if (e.target.closest(".maplibregl-ctrl-attrib-button")) attribOpened = true; }, true);
map.on("idle", () => { if (!attribOpened) document.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show"); });
map.on("moveend", () => { LS.set("view", { center: map.getCenter().toArray(), zoom: map.getZoom() }); updatePeek(); });
map.on("error", e => { if (e?.error?.status !== 404) console.warn("map", e?.error?.message || e); });

function applyBase() {
  if (!map.getLayer("sat")) return;
  map.setLayoutProperty("sat", "visibility", S.base === "sat" ? "visible" : "none");
  map.setLayoutProperty("topo", "visibility", S.base === "topo" ? "visible" : "none");
  map.setLayoutProperty("hill", "visibility", S.base === "map" ? "visible" : "none");
  applyLand();
}
// "camp" = one soft green for land where free camping is generally OK; "owner" = color by agency
const CAMP_OK = ["BLM", "USFS", "SITLA"];
function applyLand() {
  if (!map.getLayer("land-fill")) return;
  const on = S.landMode !== "off", vis = on ? "visible" : "none";
  map.setLayoutProperty("land-fill", "visibility", vis);
  map.setLayoutProperty("land-line", "visibility", vis);
  if (!on) return;
  const onSat = S.base !== "map";
  if (S.landMode === "camp") {
    const ok = ["in", ["get", "agency"], ["literal", CAMP_OK]];
    map.setPaintProperty("land-fill", "fill-color", ["case", ok, onSat ? "#9BE07F" : "#6FA35C", "rgba(0,0,0,0)"]);
    map.setPaintProperty("land-fill", "fill-opacity", onSat ? 0.22 : 0.2);
    map.setPaintProperty("land-line", "line-color", ["case", ok, onSat ? "#C9F5B5" : "#4F7A45", "rgba(0,0,0,0)"]);
    map.setPaintProperty("land-line", "line-width", ["interpolate", ["linear"], ["zoom"], 7, 0.8, 12, 2]);
    map.setPaintProperty("land-line", "line-dasharray", [2, 1.5]);
  } else {
    map.setPaintProperty("land-fill", "fill-color", landColor("fill"));
    map.setPaintProperty("land-fill", "fill-opacity", onSat ? 0.25 : 0.45);
    map.setPaintProperty("land-line", "line-color", landColor("line"));
    map.setPaintProperty("land-line", "line-width", ["interpolate", ["linear"], ["zoom"], 7, 0.6, 12, onSat ? 2.4 : 1.6]);
    map.setPaintProperty("land-line", "line-dasharray", [1, 0]);
  }
}
function applyLayers() {
  if (!map.getLayer("land-fill")) return;
  const vis = on => on ? "visible" : "none";
  map.setLayoutProperty("trails", "visibility", vis(S.on.hikes));
  map.setLayoutProperty("pin-sym", "visibility", vis(S.on.pins));
  map.setLayoutProperty("pin-lbl", "visibility", vis(S.on.pins));
  const groups = GROUPS.map(g => g.id).filter(g => S.on[g]);
  const f = ["in", ["get", "group"], ["literal", groups]];
  const musts = [f];
  if (S.must.dogs) musts.push(["==", ["get", "dogsOk"], true]);
  if (S.must.easy) musts.push(["==", ["get", "easy"], true]);
  const fc = musts.length > 1 ? ["all", ...musts] : f;
  const strict = S.must.dogs || S.must.easy; // the extra OpenStreetMap spots don't have this info
  ["osm-sym", "osm-lbl"].forEach(l => { map.setFilter(l, f); map.setLayoutProperty(l, "visibility", vis(!strict)); });
  ["cur-sym", "cur-lbl"].forEach(l => map.setFilter(l, fc));
  renderChips();
  updatePeek();
}

/* ---------- quick chips under the search bar ---------- */
const CHIPS = [
  { id: "camp", label: "Can I camp?", icon: "land", on: () => S.landMode !== "off", toggle: () => { S.landMode = S.landMode === "off" ? "camp" : "off"; applyLand(); if (S.landMode !== "off") toast("Green = free camping usually OK"); } },
  { id: "free", label: "Free spots", dot: true, on: () => S.on.free, toggle: () => S.on.free = !S.on.free },
  { id: "dogs", label: "Dogs OK", icon: "paw", on: () => S.must.dogs, toggle: () => S.must.dogs = !S.must.dogs },
  { id: "easy", label: "Easy roads", icon: "car", on: () => S.must.easy, toggle: () => S.must.easy = !S.must.easy },
  { id: "camps", label: "Campgrounds", icon: "tent", on: () => S.on.camps, toggle: () => S.on.camps = !S.on.camps },
  { id: "hikes", label: "Hikes", icon: "trail", on: () => S.on.hikes, toggle: () => S.on.hikes = !S.on.hikes },
  { id: "sights", label: "Cool spots", icon: "view", on: () => S.on.sights, toggle: () => S.on.sights = !S.on.sights }
];
function renderChips() {
  const row = $("#chipsRow"); if (!row) return;
  row.innerHTML = CHIPS.map(c => `<button class="qchip ${c.on() ? "on" : ""}" data-chip="${c.id}" aria-pressed="${c.on()}">${c.dot ? '<span class="mini"></span>' : ic(c.icon, "ic sm")}${c.label}</button>`).join("");
}
$("#chipsRow").addEventListener("click", e => {
  const b = e.target.closest("[data-chip]"); if (!b) return;
  CHIPS.find(c => c.id === b.dataset.chip).toggle(); save(); applyLayers(); tick();
});

/* ---------- data ---------- */
const getJ = async u => { const r = await fetch(u, { cache: "no-cache" }); if (!r.ok) throw new Error(r.status); return r.json(); };
const setData = (id, fc) => { map.getSource(id)?.setData(fc); map.getSource(id + "L")?.setData(fc); };
const toPoint = (props, lon, lat) => ({ type: "Feature", properties: props, geometry: { type: "Point", coordinates: [lon, lat] } });
/* each piece loads on its own; if one fails the app keeps working and a banner offers a retry */
const DATA_LABELS = { areas: "camp area guides", poi: "campgrounds and spots", land: "land ownership", trails: "trails", meta: "data info" };
const failed = new Set();
function applyPlaces() {
  S.places = S.areas.flatMap(a => a.places.map(p => {
    const q = { ...p, area: a.id, areaName: a.name, src: "claude", group: (KIND[p.kind] || KIND.landmark).group };
    q.months = monthsOf(q); q.open = isOpen(q.months);
    q.free = q.kind === "free_camp" || /^free/i.test(q.fee || "");
    q.dogsOk = q.dogs === "yes" || q.dogs === "leash";
    q.easy = q.civic_ok !== false && !/rough|4wd/.test(q.road || "");
    return q;
  }));
  setData("curated", { type: "FeatureCollection", features: S.places.map(p => toPoint({ id: p.id, name: p.name, kind: KIND[p.kind] ? p.kind : "landmark", group: p.group, approx: !!p.approx, open: p.open, dogsOk: p.dogsOk, easy: p.easy }, p.lon, p.lat)) });
  const shaped = S.areas.filter(a => !a.roundup);
  map.getSource("areas").setData({ type: "FeatureCollection", features: shaped.map(a => ({ type: "Feature", properties: { id: a.id, name: a.name }, geometry: areaShape(a) })) });
  map.getSource("areasL").setData({ type: "FeatureCollection", features: shaped.map(a => toPoint({ id: a.id, name: a.name }, ...areaLabelAt(a))) });
}
function applyPoi() {
  if (!S.poiRaw) return;
  const near = (a, b) => Math.abs(a[0] - b.lon) < 0.002 && Math.abs(a[1] - b.lat) < 0.0015;
  S.osm = S.poiRaw.features.filter(f => !S.places.some(p => near(f.geometry.coordinates, p)))
    .map(f => ({ ...f.properties, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], group: KIND[f.properties.kind]?.group || "sights" }));
  setData("osm", { type: "FeatureCollection", features: S.osm.map(p => toPoint({ id: p.id, name: p.name, kind: p.kind, group: p.group }, p.lon, p.lat)) });
}
const LOADERS = {
  async areas() {
    const ids = await getJ("data/areas/index.json");
    let miss = 0;
    S.areas = (await Promise.all(ids.map(id => getJ(`data/areas/${id}.json`).catch(() => { miss++; return null; })))).filter(Boolean);
    applyPlaces(); applyPoi(); openFromHash(); updatePeek();
    if (miss) throw new Error("some area files missing");
  },
  async poi() { S.poiRaw = await getJ("data/poi.geojson"); applyPoi(); updatePeek(); },
  async land() {
    const g = await getJ("data/land.geojson");
    for (const f of g.features) f.bbox = bboxOf(f.geometry);
    S.land = g; map.getSource("land").setData(g);
  },
  async trails() { map.getSource("trails").setData(await getJ("data/trails.geojson")); },
  async meta() { S.meta = await getJ("data/meta.json"); }
};
async function runLoads(keys) {
  await Promise.all(keys.map(k => LOADERS[k]().then(() => failed.delete(k), () => { failed.add(k); })));
  showDataBanner();
}
function showDataBanner(busy) {
  let b = $("#dataBanner");
  if (!failed.size) { b?.remove(); return; }
  if (!b) {
    b = document.createElement("div"); b.id = "dataBanner"; b.className = "dbanner hand"; b.setAttribute("role", "status");
    document.body.appendChild(b);
    b.addEventListener("click", e => {
      if (e.target.closest("[data-x]")) { b.remove(); return; }
      if (e.target.closest("[data-retry]")) { showDataBanner(true); runLoads([...failed]); }
    });
  }
  const names = [...failed].map(k => DATA_LABELS[k]);
  const list = names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names.slice(-1) : names[0];
  const what = list + " data";
  b.innerHTML = busy ? `<span>Loading ${esc(list)}…</span><button disabled>Loading…</button>`
    : `<span>${navigator.onLine ? "" : "Offline. "}Couldn't load ${esc(what)}.</span><button data-retry>Retry</button><button class="x" data-x aria-label="Dismiss">${ic("close", "ic sm")}</button>`;
}
function loadData() { return runLoads(Object.keys(LOADERS)); }
function findPlace(id) { return S.places.find(p => p.id === id) || S.osm.find(p => p.id === id) || S.pins.find(p => p.id === id); }

/* ---------- geometry helpers ---------- */
function bboxOf(g) {
  let b = [180, 90, -180, -90];
  const walk = c => typeof c[0] === "number" ? (b = [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[0]), Math.max(b[3], c[1])]) : c.forEach(walk);
  walk(g.coordinates); return b;
}
function inRings(rings, x, y) {
  let inside = false;
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function landAt(lon, lat) {
  if (!S.land) return undefined;
  for (const f of S.land.features) {
    const b = f.bbox; if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) continue;
    const g = f.geometry;
    const polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
    if (polys.some(p => inRings(p, lon, lat))) return f.properties.agency;
  }
  return null;
}
function km(a, b) {
  const R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
const mi = k => { const m = k * 0.621371; return m < 0.2 ? "here" : m < 10 ? m.toFixed(1) + " mi" : Math.round(m) + " mi"; };
// soft outline around an area's spots: hull of small circles around every spot, then smoothed
function hull(pts) {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of pts.slice().reverse()) { while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function smooth(ring, n = 3) {
  for (let k = 0; k < n; k++) {
    const out = [];
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    ring = out;
  }
  return ring;
}
function areaShape(a) {
  const pts = S.places.filter(p => p.area === a.id).map(p => [p.lon, p.lat]).concat([a.center]);
  const r = 0.018, ring = [];
  for (const [x, y] of pts) for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2; ring.push([x + Math.cos(t) * r * 1.3, y + Math.sin(t) * r]); }
  const h = smooth(hull(ring));
  return { type: "Polygon", coordinates: [h.concat([h[0]])] };
}
function areaLabelAt(a) {
  const ring = areaShape(a).coordinates[0];
  const top = ring.reduce((m, p) => p[1] > m[1] ? p : m, ring[0]);
  return [top[0], top[1] + 0.012];
}
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const MON_NAME = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function monthsOf(p) {
  if (Array.isArray(p.months) && p.months.length === 2) return p.months;
  const t = String(p.season || "").toLowerCase().split(/[;(]/)[0];
  if (/year[- ]?round|all year/.test(t)) return [1, 12];
  if (/clos|gate|except|snow|unless/.test(t)) return null; // too fuzzy to guess
  const m = [...t.matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/g)].map(x => MON[x[1]]);
  return m.length >= 2 ? [m[0], m[m.length - 1]] : null;
}
function isOpen(r, mon = new Date().getMonth() + 1) {
  if (!r) return null;
  const [a, b] = r;
  return a <= b ? mon >= a && mon <= b : mon >= a || mon <= b;
}
function areaNear(pt) { return S.areas.filter(a => !a.roundup).map(a => ({ a, d: km(pt, { lon: a.center[0], lat: a.center[1] }) })).filter(x => x.d < 22).sort((x, y) => x.d - y.d)[0]?.a; }

/* ---------- peek ("around here") ---------- */
function visiblePlaces() {
  const b = map.getBounds();
  const inB = p => b.contains([p.lon, p.lat]);
  const osm = S.must.dogs || S.must.easy || map.getZoom() < 11 ? [] : S.osm;
  const cur = S.places.filter(p => (!S.must.dogs || p.dogsOk) && (!S.must.easy || p.easy));
  return [...cur, ...osm, ...S.pins.map(p => ({ ...p, kind: "pin", group: "pins" }))].filter(p => S.on[p.group] && inB(p));
}
function updatePeek() {
  const counts = {};
  for (const p of visiblePlaces()) counts[p.group] = (counts[p.group] || 0) + 1;
  const order = ["free", "camps", "hikes", "sights", "pins"].filter(g => counts[g]);
  $("#peekCounts").innerHTML = order.length ? order.slice(0, 4).map(g => `<span title="${g}">${groupIcon[g]}${counts[g]}</span>`).join("") : `<span style="font-weight:500;color:var(--dim)">Zoom out to see spots</span>`;
}
$("#peek").onclick = () => openList();
/* ---------- list view: names first, easy filters ---------- */
const L = Object.assign({ scope: "researched", kind: "all", free: false, dogs: false, easy: false, open: false, area: "all", sort: "near" }, LS.get("list", {}));
const KIND_TABS = [["all", "All"], ["free", "Free camping"], ["camps", "Campgrounds"], ["hikes", "Hikes"], ["sights", "Cool spots"], ["pins", "Pins"]];
function listItems() {
  const ref = S.me || (() => { const c = map.getCenter(); return { lon: c.lng, lat: c.lat }; })();
  let items = L.scope === "screen"
    ? [...S.places, ...(map.getZoom() >= 11 ? S.osm : []), ...S.pins.map(p => ({ ...p, kind: "pin", group: "pins" }))].filter(p => map.getBounds().contains([p.lon, p.lat]))
    : [...S.places, ...S.pins.map(p => ({ ...p, kind: "pin", group: "pins" }))];
  if (L.kind !== "all") items = items.filter(p => p.group === L.kind);
  if (L.area !== "all") items = items.filter(p => p.area === L.area);
  if (L.free) items = items.filter(p => p.free || p.kind === "pin");
  if (L.dogs) items = items.filter(p => p.dogsOk || p.kind === "pin");
  if (L.easy) items = items.filter(p => p.easy || p.kind === "pin");
  if (L.open) items = items.filter(p => p.open !== false);
  const withD = items.map(p => ({ p, d: km(ref, p) }));
  withD.sort(L.sort === "name" ? (a, b) => (a.p.name || "").localeCompare(b.p.name || "") : (a, b) => a.d - b.d);
  return withD;
}
function openList() {
  const items = listItems();
  const pill = (key, val, label, on) => `<button class="qchip ${on ? "on" : ""}" data-lf="${key}" data-lv="${val}">${label}</button>`;
  openSheet(`
    <div style="display:flex;align-items:center;gap:10px"><h2 style="flex:1">Spots</h2>
      <button class="btn sq" style="width:44px;height:44px" data-lf="sort" data-lv="${L.sort === "near" ? "name" : "near"}" aria-label="Sort">${L.sort === "near" ? ic("nav", "ic sm") : '<b style="font-size:13px">A-Z</b>'}</button></div>
    <div class="seg" style="margin:6px 0 10px">${[["researched", "Researched"], ["screen", "On the map now"]].map(([v, l]) => `<button class="${L.scope === v ? "on" : ""}" data-lf="scope" data-lv="${v}">${l}</button>`).join("")}</div>
    <div class="chips-inline">${KIND_TABS.map(([v, l]) => pill("kind", v, l, L.kind === v)).join("")}</div>
    <div class="chips-inline">${pill("free", !L.free, "No fee", L.free)}${pill("dogs", !L.dogs, ic("paw", "ic sm") + "Dogs OK", L.dogs)}${pill("easy", !L.easy, ic("car", "ic sm") + "Easy roads", L.easy)}${pill("open", !L.open, "Open now", L.open)}${L.scope === "researched" ? S.areas.map(a => pill("area", L.area === a.id ? "all" : a.id, esc(a.name.split(/ [+(]/)[0]), L.area === a.id)).join("") : ""}</div>
    <p class="sub" style="margin:6px 0 4px">${items.length} spot${items.length === 1 ? "" : "s"}${L.sort === "near" ? (S.me ? " · closest to you first" : " · closest to the map center first") : " · A to Z"}</p>
    ${items.length ? items.slice(0, 80).map(({ p, d }) => placeRow(p, d)).join("") : `<p class="sub">Nothing matches. Try clearing a filter.</p>`}
  `, {
    after(b) {
      b.querySelectorAll("[data-lf]").forEach(x => x.onclick = () => {
        const k = x.dataset.lf, v = x.dataset.lv;
        L[k] = v === "true" ? true : v === "false" ? false : v;
        LS.set("list", L); tick(); const y = body.scrollTop; openList(); body.scrollTop = y;
      });
    }
  });
}
function placeRow(p, d) {
  const k = KIND[p.kind] || KIND.landmark;
  const dotCls = p.kind === "free_camp" ? "dot clay" : p.kind === "pin" ? "dot gold" : "dot";
  const sub = [k.label, p.kind !== "free_camp" && p.fee && /free/i.test(p.fee) ? "Free" : "", p.open === false ? "closed now" : "", d != null ? mi(d) : ""].filter(Boolean).join(" · ");
  return `<button class="row" data-act="place" data-v="${esc(p.id)}"><span class="${dotCls}">${p.kind === "free_camp" ? "" : ic(k.icon, "ic sm")}</span><span class="t"><b>${esc(p.name || k.label)}</b><small>${esc(sub)}</small></span></button>`;
}

/* ---------- taps ---------- */
let selMarker = null;
function mark(lon, lat) {
  if (selMarker) selMarker.remove();
  const el = document.createElement("div");
  el.innerHTML = `<svg width="34" height="42" viewBox="0 0 34 42" aria-hidden="true"><path d="M17 40S3 25 3 15a14 14 0 0 1 28 0c0 10-14 25-14 25z" fill="#D97757" stroke="#1F1E1B" stroke-width="1.8"/><circle cx="17" cy="15" r="5" fill="#FFFCF5" stroke="#1F1E1B" stroke-width="1.5"/></svg>`;
  selMarker = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([lon, lat]).addTo(map);
}
map.on("click", e => {
  if (!sheet.hidden && !sheet.classList.contains("hidden")) { closeSheet(); return; }
  $("#results").hidden = true;
  const p = e.point, box = [[p.x - 16, p.y - 16], [p.x + 16, p.y + 16]];
  const layers = ["pin-sym", "cur-sym", "osm-sym"].filter(l => map.getLayer(l));
  const stop = map.getLayer("trip-sym") && map.queryRenderedFeatures(box, { layers: ["trip-sym"] })[0];
  if (stop && window.CM.onTripStop) { window.CM.onTripStop(stop.properties.id); return; }
  const hit = map.queryRenderedFeatures(box, { layers })[0];
  if (hit) { openPlace(findPlace(hit.properties.id)); return; }
  const ar = map.getZoom() < 11 && map.queryRenderedFeatures(box, { layers: ["area-fill", "area-lbl"] })[0];
  if (ar) { openArea(S.areas.find(a => a.id === ar.properties.id)); return; }
  const tr = map.getLayer("trails") && map.queryRenderedFeatures([[p.x - 8, p.y - 8], [p.x + 8, p.y + 8]], { layers: ["trails"] })[0];
  if (tr) { openTrail(tr, e.lngLat); return; }
  openSpot(e.lngLat.lng, e.lngLat.lat);
});
// long press drops a pin
let pressT = null;
const cancelPress = () => { clearTimeout(pressT); pressT = null; };
map.on("touchstart", e => { cancelPress(); if (e.points?.length !== 1) return; const ll = e.lngLat; pressT = setTimeout(() => { pressT = null; navigator.vibrate?.(12); editPin({ lon: ll.lng, lat: ll.lat }); }, 600); });
["touchend", "touchcancel", "movestart", "zoomstart", "dragstart"].forEach(ev => map.on(ev, cancelPress));
map.on("touchmove", e => { if (pressT && e.points && e.originalEvent?.touches?.length > 1) cancelPress(); });
map.on("contextmenu", e => editPin({ lon: e.lngLat.lng, lat: e.lngLat.lat }));

// Apple Maps on iPhone/iPad, Google Maps everywhere else
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const dirUrl = (lat, lon) => isApple ? `https://maps.apple.com/?daddr=${lat},${lon}&dirflg=d` : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
function fact(icon, text, cls = "") { return text ? `<div class="fact ${cls}">${ic(icon)}<b>${esc(text)}</b></div>` : ""; }
function actionRow(lon, lat, name, q, extra = "", sh = {}) {
  return `<div class="actions">
    <a class="btn primary" href="${dirUrl(lat, lon)}" target="_blank" rel="noopener">${ic("nav", "ic sm")}Directions</a>
    ${extra}
    ${shareBtn(name, sh.hash || "at=" + lat.toFixed(5) + "," + lon.toFixed(5), lat, lon, sh.note)}
    <button class="btn sq" data-act="savepin" data-v="${lon},${lat}" data-name="${esc(name)}" aria-label="Save as pin">${ic("star")}</button>
    <button class="btn sq" data-act="ask" data-q="${esc(q)}" aria-label="Ask Claude about this">${ic("ask")}</button>
  </div>`;
}

function openSpot(lon, lat) {
  mark(lon, lat);
  const ag = landAt(lon, lat);
  const area = areaNear({ lon, lat });
  const loc = `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  history.replaceState(null, "", "#at=" + lat.toFixed(5) + "," + lon.toFixed(5));
  if (ag === undefined) {
    openSheet(`<div class="kicker">This spot</div><h2>Land map still loading</h2><p class="sub">The public land layer isn't downloaded yet. It usually shows up within a few minutes of setup.</p>${actionRow(lon, lat, "", `Can I camp at ${loc} in Utah? Whose land is it and what are the rules?`)}`);
    return;
  }
  const a = AG[ag || "NONE"];
  const verdictCls = a.camp === "yes" ? "good" : a.camp === "no" ? "bad" : "warn";
  const near = [...S.places, ...S.osm].map(p => ({ p, d: km({ lon, lat }, p) })).filter(x => x.d < 12 && S.on[x.p.group]).sort((x, y) => x.d - y.d).slice(0, 4);
  openSheet(`
    <div class="kicker">${esc(a.name)}</div>
    <h2>${esc(a.verdict)}</h2>
    <p class="sub">${S.me ? mi(km(S.me, { lon, lat })) + " from you · " : ""}${esc(loc)}</p>
    <div class="facts">
      ${fact("dollar", a.fee, a.fee === "Free" ? "good" : "")}
      ${fact("cal", a.stay)}
      ${fact("flame", a.fire, /no /i.test(a.fire) ? "warn" : "")}
    </div>
    <div class="note"><div class="lbl">${ic("info", "ic sm")}The rules</div><p>${esc(a.rules)}</p></div>
    ${wxSlot(lat, lon)}
    ${area ? `<button class="row" data-act="area" data-v="${area.id}" style="margin-top:10px"><span class="dot">${ic("book", "ic sm")}</span><span class="t"><b>${esc(area.name)}</b><small>Researched area · season, dogs, bears, Civic roads</small></span></button>` : ""}
    ${near.length ? `<h3>Close by</h3>${near.map(x => placeRow(x.p, x.d)).join("")}` : ""}
    ${actionRow(lon, lat, "", `Can I camp at ${loc} (${a.name}) in Utah? Check dog rules, fees, Honda Civic road access, current fire restrictions, closures, recent bear sightings, and recent trip reports.`, a.link ? `<a class="btn sq" href="${a.link}" target="_blank" rel="noopener" aria-label="Official rules">${ic("link")}</a>` : "")}
    ${verdictCls === "bad" ? "" : `<p class="src">Rules here are the standing ones. Fire restrictions change in summer, so ask me before you go.</p>`}
  `, { after: fillWx });
}

function openPlace(p, push = false) {
  if (!p) return;
  const kind = p.kind || "pin", k = KIND[kind] || KIND.landmark;
  mark(p.lon, p.lat);
  if (kind === "pin") return openPin(p, push);
  const area = p.area ? S.areas.find(a => a.id === p.area) : null;
  const road = p.road ? { paved: "Paved", graded: "Graded dirt", rough: "Rough road", "4wd": "Needs 4WD" }[p.road] || p.road : "";
  const roadCls = p.civic_ok === false || /rough|4wd/.test(p.road || "") ? "bad" : p.road ? "good" : "";
  const dogs = p.dogs ? ({ yes: "Dogs OK", leash: "Leashed dogs", no: "No dogs", unknown: "Dogs?" }[p.dogs] || (p.dogs === "yes" ? "Dogs OK" : "Dogs: " + p.dogs)) : "";
  const dogCls = /no dogs/i.test(dogs) ? "bad" : /ok|leash/i.test(dogs) ? "good" : "";
  const fee = p.fee ? (p.fee === "no" ? "Free" : p.fee === "yes" ? "Fee" : p.fee) : "";
  const water = p.water && p.water !== "none" ? { creek: "Creek", potable: "Tap water", lake: "Lake" }[p.water] || p.water : p.water === "none" ? "No water" : "";
  const priv = p.privacy && p.privacy !== "n/a" ? { low: "Busy", medium: "Some privacy", high: "Private" }[p.privacy] || p.privacy : "";
  const h = p.hike;
  const facts = [
    fact("dollar", fee.length > 18 ? fee.split(/[,(]/)[0].trim() : fee, /free/i.test(fee) ? "good" : ""),
    fact("paw", dogs, dogCls),
    fact("car", p.civic_ok === false ? "Not for Civic" : road, roadCls),
    h ? fact("dist", h.miles ? `${h.miles} mi` : "") : "",
    h ? fact("trail", h.gain_ft ? `${h.gain_ft} ft up` : "") : "",
    h ? fact("trail", h.difficulty ? h.difficulty[0].toUpperCase() + h.difficulty.slice(1) : "") : "",
    fact("drop", water, /no water/i.test(water) ? "" : water ? "good" : ""),
    fact("trees", priv, priv === "Private" ? "good" : ""),
    fact("sun", String(p.season || "").split(/[;(]/)[0].trim().slice(0, 24))
  ].filter(Boolean).slice(0, 9).join("");
  const srcs = (p.sources || []).map(u => { try { return `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(new URL(u).hostname.replace("www.", ""))}</a>`; } catch { return ""; } }).join(" · ");
  const q = `Tell me about ${p.name || k.label} near ${p.lat.toFixed(4)}, ${p.lon.toFixed(4)} in Utah${area ? ` (${area.name})` : ""}. Check dog rules, fees, Honda Civic road access, current fire restrictions, closures, recent bear sightings, and recent trip reports.`;
  openSheet(`
    ${push && sheetStack.length ? `<button class="row" data-act="back" style="padding:4px 0;width:auto">${ic("back", "ic sm")}<small style="font-weight:600">Back</small></button>` : ""}
    <div class="kicker">${esc(k.label)}${area ? " · " + esc(area.name) : p.src === "osm" ? " · OpenStreetMap" : ""}</div>
    <h2>${esc(p.name || k.label)}</h2>
    ${subLine(p)}
    ${facts ? `<div class="facts">${facts}</div>` : ""}
    ${wxSlot(p.lat, p.lon)}
    ${p.notes || p.desc ? `<div class="note"><div class="lbl">${ic("book", "ic sm")}Good to know</div><p>${esc(p.notes || p.desc)}</p></div>` : ""}
    ${p.src === "osm" ? `<p class="sub" style="margin-top:12px">From OpenStreetMap. I haven't researched this one yet, tap ${ic("ask", "ic sm")} and I'll dig in.</p>` : ""}
    ${p.web ? `<p><a href="${esc(p.web)}" target="_blank" rel="noopener">Website</a></p>` : ""}
    ${actionRow(p.lon, p.lat, p.name || "", q, "", { hash: "p=" + p.id, note: shareNote(p.notes || p.desc || [k.label, area?.name].filter(Boolean).join(" in ")) })}
    ${srcs ? `<p class="src">Sources: ${srcs}</p>` : ""}
  `, { push, after: fillWx });
}

function subLine(p) {
  const bits = [];
  if (p.open === false) bits.push(`<span class="chip warn">${ic("lock", "ic sm")}Closed now${p.months ? " · opens " + MON_NAME[p.months[0]] : ""}</span>`);
  else if (p.open === true) bits.push(`<span class="chip good">Open now</span>`);
  if (S.me) bits.push(`<span class="chip">${mi(km(S.me, p))} away</span>`);
  if (p.approx) bits.push(`<span class="chip">${ic("info", "ic sm")}Approx. pin</span>`);
  if (p.id) history.replaceState(null, "", "#p=" + encodeURIComponent(p.id));
  return bits.length ? `<div class="chips">${bits.join("")}</div>` : "";
}
function shareNote(t) { const s = String(t || "").replace(/\s+/g, " ").trim(); const m = s.match(/^.{12,140}?[.!?](?=\s|$)/); return m ? m[0] : s.slice(0, 140); }
function shareBtn(title, hash, lat, lon, note) {
  return `<button class="btn sq" data-act="share" data-v="${esc(hash)}" data-name="${esc(title || "Camp spot")}" data-lat="${lat}" data-lon="${lon}" data-note="${esc(note || "")}" aria-label="Share">${ic("share")}</button>`;
}

/* weather: free Open-Meteo forecast, no key needed */
const wxCache = {};
const wxIcon = c => c <= 1 ? "sun" : c <= 3 || c === 45 || c === 48 ? "cloud" : (c >= 71 && c <= 77) || c === 85 || c === 86 ? "snow" : c >= 95 ? "storm" : "rain";
function wxSlot(lat, lon) { return `<div class="wx" data-wx="${lat.toFixed(3)},${lon.toFixed(3)}"><div class="wx-load">Checking the weather…</div></div>`; }
async function fillWx(root) {
  const el = root.querySelector("[data-wx]"); if (!el) return;
  const [lat, lon] = el.dataset.wx.split(",");
  try {
    const key = el.dataset.wx;
    let d = wxCache[key];
    if (!d || Date.now() - d.t > 30 * 60e3) {
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunset&temperature_unit=fahrenheit&timezone=America%2FDenver&forecast_days=4`;
      const r = await fetch(u); if (!r.ok) throw 0;
      d = { t: Date.now(), j: await r.json() }; wxCache[key] = d;
    }
    const j = d.j, dl = j.daily, names = ["Today", "Tmrw"];
    const day = i => names[i] || new Date(dl.time[i] + "T12:00").toLocaleDateString(undefined, { weekday: "short" });
    const sunset = new Date(dl.sunset[0]).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
    el.innerHTML = `<div class="wx-days">${dl.time.map((_, i) => `<div class="wx-day"><small>${day(i)}</small>${ic(wxIcon(dl.weather_code[i]))}<b>${Math.round(dl.temperature_2m_max[i])}°</b><small>${Math.round(dl.temperature_2m_min[i])}°${dl.precipitation_probability_max[i] >= 20 ? ` · ${dl.precipitation_probability_max[i]}%` : ""}</small></div>`).join("")}</div>
      <div class="wx-meta">${ic("sun", "ic sm")}Sunset ${sunset}${j.elevation != null ? ` · ${Math.round(j.elevation * 3.281).toLocaleString()} ft up` : ""}</div>`;
  } catch { el.innerHTML = `<div class="wx-load bad">${navigator.onLine ? "Weather unavailable right now" : "Weather unavailable offline"}</div>`; }
}
async function share(hash, name, lat, lon, note, btn) {
  if (btn?.disabled) return;
  const url = location.origin + location.pathname + "#" + hash;
  const parts = [name, note || "A spot on Camp Map"];
  if (lat !== "" && lat != null && !isNaN(+lat)) parts.push("Apple Maps: https://maps.apple.com/?ll=" + (+lat).toFixed(5) + "," + (+lon).toFixed(5) + "&q=" + encodeURIComponent(name));
  parts.push("Camp Map: " + url);
  const text = parts.join("\n");
  if (btn) { btn.disabled = true; btn.setAttribute("aria-busy", "true"); }
  try {
    if (navigator.share) {
      try { await navigator.share({ title: name, text }); }
      catch (e) { if (e?.name !== "AbortError") toast("Couldn't open sharing"); }
    } else {
      try { await navigator.clipboard.writeText(text); toast("Copied. Paste it into a message"); }
      catch { toast("Couldn't copy. Sharing isn't available here"); }
    }
  } finally { if (btn) { btn.disabled = false; btn.removeAttribute("aria-busy"); } }
}
function openFromHash() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith("p=")) { const p = findPlace(h.slice(2)); if (p) { map.jumpTo({ center: [p.lon, p.lat], zoom: 13 }); openPlace(p); } }
  else if (h.startsWith("at=")) { const [lat, lon] = h.slice(3).split(",").map(Number); if (!isNaN(lat)) { map.jumpTo({ center: [lon, lat], zoom: 13 }); map.once("idle", () => openSpot(lon, lat)); } }
  else if (h.startsWith("a=")) openArea(S.areas.find(a => a.id === h.slice(2)));
}

function openTrail(f, ll) {
  mark(ll.lng, ll.lat);
  const name = f.properties.name || "Trail";
  openSheet(`<div class="kicker">Trail</div><h2>${esc(name)}</h2>
    <p class="sub">From OpenStreetMap. Distance and difficulty aren't in the data yet, tap the sparkle and I'll look it up.</p>
    ${actionRow(ll.lng, ll.lat, name, `Tell me about the ${name} trail near ${ll.lat.toFixed(4)}, ${ll.lng.toFixed(4)} in Utah: distance, elevation gain, difficulty, dogs allowed, best season, and highlights.`)}`);
}

/* ---------- areas + guides ---------- */
function openArea(a, push = false) {
  if (!a) return;
  const ps = S.places.filter(p => p.area === a.id);
  if (a.roundup && ps.length) map.fitBounds([[Math.min(...ps.map(p => p.lon)), Math.min(...ps.map(p => p.lat))], [Math.max(...ps.map(p => p.lon)), Math.max(...ps.map(p => p.lat))]], { padding: { top: 140, bottom: 380, left: 40, right: 40 }, maxZoom: 11 });
  else map.flyTo({ center: a.center, zoom: 11, speed: 1.3 });
  const sec = (icon, title, text) => text ? `<details><summary>${ic(icon)}${esc(title)}</summary><div>${esc(text)}</div></details>` : "";
  const order = { free_camp: 0, hot_spring: 1, cave: 1, landmark: 1, waterfall: 1, lake: 1, view: 1, hike: 2, trailhead: 2, campground: 3 };
  const places = S.places.filter(p => p.area === a.id).sort((x, y) => (order[x.kind] ?? 9) - (order[y.kind] ?? 9));
  const saved = S.saved[a.id];
  openSheet(`
    ${push && sheetStack.length ? `<button class="row" data-act="back" style="padding:4px 0;width:auto">${ic("back", "ic sm")}<small style="font-weight:600">Back</small></button>` : ""}
    <div class="kicker">${esc(a.drive || "Area")}</div>
    <h2>${esc(a.name)}</h2>
    <p>${esc(a.summary)}</p>
    <div style="margin-top:6px">
      ${sec("sun", "Season + closures", a.season)}
      ${sec("car", "Roads for the Civic", a.civic)}
      ${sec("paw", "Dogs", a.dogs)}
      ${sec("tent", "Camping rules", a.camping_rules)}
      ${sec("flame", "Fire", a.fire)}
      ${sec("paw", "Bears", a.bears)}
    </div>
    ${(() => { const top = places.filter(p => p.free && p.dogsOk && p.easy && p.kind === "free_camp");
      return (top.length ? `<h3>Free, dog friendly, easy roads</h3>${top.map(p => placeRow(p)).join("")}` : "") + `<h3>${top.length ? "Everything else" : "Spots"}</h3>${places.filter(p => !top.includes(p)).map(p => placeRow(p)).join("")}`; })()}
    <div class="actions">
      ${a.roundup ? "" : `<button class="btn ${saved ? "" : "primary"}" data-act="dl" data-v="${a.id}">${ic(saved ? "check" : "down", "ic sm")}${saved ? "Saved offline" : "Save offline"}</button>`}
      ${shareBtn(a.name, "a=" + a.id, a.center[1], a.center[0], shareNote(a.summary))}
      <button class="btn sq" data-act="ask" data-q="${esc(`I'm thinking about camping in ${a.name}, Utah soon. Check current fire restrictions, road and campground closures, recent bear sightings, snow, and recent trip reports. We have a dog and a Honda Civic and want free camping near water.`)}" aria-label="Ask Claude about this area">${ic("ask")}</button>
    </div>
    ${a.links?.length ? `<p class="src">Official: ${a.links.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.title)}</a>`).join(" · ")}</p>` : ""}
  `, { push });
}
function openGuides(push = false) {
  openSheet(`${push ? `<button class="row" data-act="back" style="padding:4px 0;width:auto">${ic("back", "ic sm")}<small style="font-weight:600">Back</small></button>` : ""}<div class="kicker">Know before you go</div><h2>Guides</h2>
    ${C.guides.map(g => `<button class="row" data-act="guide" data-v="${g.id}"><span class="dot">${ic(g.icon, "ic sm")}</span><span class="t"><b>${esc(g.title)}</b></span></button>`).join("")}
    <h3>Researched areas</h3>
    ${S.areas.map(a => `<button class="row" data-act="area" data-v="${a.id}"><span class="dot">${ic("book", "ic sm")}</span><span class="t"><b>${esc(a.name)}</b><small>${esc(a.drive || "")}</small></span></button>`).join("")}`, { push });
}
function openGuide(id, push) {
  const g = C.guides.find(x => x.id === id); if (!g) return;
  openSheet(`<button class="row" data-act="back" style="padding:4px 0;width:auto">${ic("back", "ic sm")}<small style="font-weight:600">Guides</small></button><h2>${esc(g.title)}</h2>${g.body}`, { push });
}


/* ---------- the one menu: map style, layers, guides, offline, pins, sound ---------- */
function openMenu() {
  const bases = [["map", "Map", "m"], ["sat", "Satellite", "s"], ["topo", "Topo", "t"]];
  const saved = Object.entries(S.saved);
  const m = S.meta?.sources || {};
  const stamps = [S.meta?.updated, S.meta?.generated, S.meta?.date, ...Object.values(m).map(x => x?.updated)].map(x => x && Date.parse(x)).filter(Boolean);
  const refreshed = stamps.length ? new Date(Math.max(...stamps)).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "";
  const when = x => x?.updated ? new Date(x.updated).toLocaleDateString() : "not yet";
  openSheet(`<h2>Map</h2>
    <div class="bases">${bases.map(([id, l, c]) => `<button class="base ${S.base === id ? "on" : ""}" data-base="${id}"><i class="${c}"></i>${l}</button>`).join("")}</div>
    <h4 style="margin:0 0 8px">Land</h4>
    <div class="seg">${[["off", "Off"], ["camp", "Can I camp?"], ["owner", "Who owns it"]].map(([v, l]) => `<button class="${S.landMode === v ? "on" : ""}" data-act="land" data-v="${v}">${l}</button>`).join("")}</div>
    <p class="sub" style="margin:8px 0 16px">${S.landMode === "owner" ? "Each agency gets its own color. Guides › What the colors mean." : "Green shows land where free camping is usually OK (BLM, Forest, trust land)."}</p>
    <h4 style="margin:0 0 8px">Show on map</h4>
    <div class="toggles">${GROUPS.map(g => `<label class="tog">${g.id === "free" ? '<span class="mini" style="flex:none;width:18px;height:18px;margin:0 2px"></span>' : ic(g.icon)}<span>${g.label}</span><input type="checkbox" class="sw" data-g="${g.id}" ${S.on[g.id] ? "checked" : ""}></label>`).join("")}</div>

    <div class="menu-rows">
      <button class="row" data-trip="list"><span class="dot gold">${ic("road", "ic sm")}</span><span class="t"><b>Road trips</b><small>Stories that play as you drive</small></span></button>
      <button class="row" data-act="guides"><span class="dot">${ic("book", "ic sm")}</span><span class="t"><b>Guides</b><small>Bears, fire, dogs, hot springs, checklist</small></span></button>
      <button class="row" data-act="nearby"><span class="dot">${ic("list", "ic sm")}</span><span class="t"><b>All spots as a list</b><small>Filter by kind, area, dogs, roads</small></span></button>
    </div>

    <h3 style="display:flex;align-items:center">Offline<button class="btn sq" style="margin-left:auto;width:44px;height:44px" data-act="dlview" aria-label="Save what's on screen">${ic("plus")}</button></h3>
    <p class="sub">Saved maps work with no signal. Tap + to save what's on screen.</p>
    ${saved.length ? saved.map(([id, x]) => `<div class="offl">${ic("down", "ic")}<span>${esc(x.label)}<br><small>${x.tiles} map tiles</small></span><button class="btn sq" style="width:40px;height:40px;box-shadow:none" data-act="unsave" data-v="${esc(id)}" aria-label="Forget">${ic("close", "ic sm")}</button></div>`).join("") : ""}
    ${S.areas.filter(a => !a.roundup && !S.saved[a.id]).map(a => `<button class="row" data-act="dl" data-v="${a.id}"><span class="dot">${ic("down", "ic sm")}</span><span class="t"><b>${esc(a.name)}</b><small>Save for offline</small></span></button>`).join("")}
    <div id="dlProg" hidden><div class="bar"><i></i></div><p class="sub" id="dlTxt"></p></div>

    <h3>My pins</h3><p class="sub" id="pinCount">${pinCountText()}</p>
    <div class="actions"><button class="btn" data-act="exportgpx">${ic("down", "ic sm")}Export GPX</button><button class="btn" data-act="import">${ic("plus", "ic sm")}Import</button></div>
    <div class="actions" style="margin-top:8px"><button class="btn" data-act="export">${ic("down", "ic sm")}Backup (.json)</button></div>
    <p class="sub" id="pinStatus" role="status" aria-live="polite" hidden style="margin-top:8px"></p>
    <input type="file" id="importFile" accept=".gpx,.json,application/json,application/gpx+xml,application/xml,text/xml" hidden>

    <h3>Sound</h3>
    <label class="vol">${ic("sound")}<input type="range" id="vol" min="0" max="1" step="0.05" value="${S.vol}" aria-label="Sound volume"></label>

    <div class="menu-rows" style="margin-top:14px">
      <button class="row" data-act="flag"><span class="dot">${ic("flag", "ic sm")}</span><span class="t"><b>Plant a flag</b><small>Point out something to fix or add</small></span></button>
    </div>
    ${refreshed ? `<p class="sub" style="margin:12px 0 0;font-size:12px">Data refreshed ${refreshed}</p>` : ""}
    <details style="margin-top:8px"><summary>${ic("info")}About the map data</summary><div>
      Public land: ${when(m.land)} · Trails: ${when(m.trails)} · Spots: ${when(m.poi)}. Refreshes on its own each month.<br><br>
      Land: Utah Trust Lands Administration. Trails and spots: OpenStreetMap. Satellite and topo: USGS. Base map: OpenFreeMap. Weather: Open-Meteo. Researched areas: Claude, with sources on each spot.
      <div class="actions"><button class="btn" data-act="clearTiles">${ic("trash", "ic sm")}Clear saved maps</button></div>
    </div></details>
  `, {
    after(b) {
      b.querySelectorAll("[data-base]").forEach(x => x.onclick = () => { S.base = x.dataset.base; save(); applyBase(); b.querySelectorAll("[data-base]").forEach(y => y.classList.toggle("on", y === x)); tick(); });
      b.querySelectorAll("[data-g]").forEach(x => x.onchange = () => { S.on[x.dataset.g] = x.checked; save(); applyLayers(); });
      const vol = b.querySelector("#vol"); vol.oninput = () => { S.vol = +vol.value; save(); }; vol.onchange = () => tick();
      b.querySelector("#importFile").onchange = e => importPins(e.target, b.querySelector('[data-act="import"]'));
    }
  });
}
$("#menuBtn").onclick = openMenu;

const tileKey = u => u.replace(/\/planet\/[^/]+\//, "/planet/_/");
function tilesFor(bounds, zmin, zmax) {
  const out = [];
  const lon2x = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z);
  const lat2y = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
  for (let z = zmin; z <= zmax; z++) {
    const x0 = lon2x(bounds[0], z), x1 = lon2x(bounds[2], z), y0 = lat2y(bounds[3], z), y1 = lat2y(bounds[1], z);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push([z, x, y]);
  }
  return out;
}
async function saveTiles(id, label, bounds) {
  if (!("caches" in window)) { toast("Offline saving isn't supported here"); return; }
  const vec = map.getSource("openmaptiles")?.tiles?.[0];
  const jobs = [];
  const add = (tpl, zmin, zmax) => tpl && tilesFor(bounds, zmin, zmax).forEach(([z, x, y]) => jobs.push(tpl.replace("{z}", z).replace("{x}", x).replace("{y}", y)));
  add(vec, 6, 14); add(RASTERS.sat.tiles[0], 8, 15); add(RASTERS.topo.tiles[0], 8, 14); add(RASTERS.hill.tiles[0], 8, 13);
  for (const f of ["data/land.geojson", "data/trails.geojson", "data/poi.geojson"]) jobs.push(new URL(f, location.href).href);
  if (jobs.length > 6000) { toast("That's too big. Zoom in a bit first."); return; }
  const cache = await caches.open("cm-tiles");
  const prog = $("#dlProg"); if (prog) prog.hidden = false;
  let done = 0, ok = 0;
  const step = () => { const bar = $("#dlProg .bar i"), t = $("#dlTxt"); if (bar) bar.style.width = (done / jobs.length * 100) + "%"; if (t) t.textContent = `Saving ${label}: ${done} of ${jobs.length}`; };
  toast(`Saving ${label}…`);
  const queue = jobs.slice();
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const u = queue.shift();
      try {
        const key = tileKey(u);
        if (!(await cache.match(key))) { const r = await fetch(u, { mode: "cors" }); if (r.ok) { await cache.put(key, r); ok++; } } else ok++;
      } catch {}
      done++; if (done % 20 === 0) step();
    }
  }));
  step();
  S.saved[id] = { label, tiles: ok, bounds, at: Date.now() }; save();
  tick(); toast(ok ? `${label} saved for offline` : "Couldn't save. Check your connection.");
  if ($("#dlProg")) openMenu();
}
function downloadArea(id) {
  const a = S.areas.find(x => x.id === id); if (!a || a.roundup) return;
  const pts = S.places.filter(p => p.area === id);
  const lons = pts.map(p => p.lon).concat(a.center[0]), lats = pts.map(p => p.lat).concat(a.center[1]);
  const pad = 0.04;
  saveTiles(id, a.name, [Math.min(...lons) - pad, Math.min(...lats) - pad, Math.max(...lons) + pad, Math.max(...lats) + pad]);
}
function downloadView() {
  const b = map.getBounds(); const z = map.getZoom();
  if (z < 9.5) { toast("Zoom in closer first"); return; }
  const id = "view-" + Date.now();
  saveTiles(id, `Area at ${b.getCenter().lat.toFixed(2)}, ${b.getCenter().lng.toFixed(2)}`, [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]);
}
async function clearTiles() { if ("caches" in window) await caches.delete("cm-tiles"); S.saved = {}; save(); toast("Offline maps cleared"); openMenu(); }

/* ---------- pins ---------- */
function refreshPins() {
  setData("pins", { type: "FeatureCollection", features: S.pins.map(p => toPoint({ id: p.id, name: p.name, kind: "pin", group: "pins" }, p.lon, p.lat)) });
  updatePeek();
}
function editPin(p) {
  if (!p) return;
  const isNew = !p.id;
  mark(p.lon, p.lat);
  openSheet(`<div class="kicker">${isNew ? "New pin" : "Edit pin"}</div><h2>${isNew ? "Save this spot" : esc(p.name)}</h2>
    <label class="field">Name<input id="pinName" value="${esc(p.name || "")}" placeholder="Like: Creekside spot"></label>
    <label class="field">Notes<textarea id="pinNote" placeholder="Flat? Shade? How was the road?">${esc(p.note || "")}</textarea></label>
    <div class="actions"><button class="btn primary" id="pinSave">${ic("star", "ic sm")}Save pin</button></div>`, {
    after(b) {
      b.querySelector("#pinSave").onclick = () => {
        const name = b.querySelector("#pinName").value.trim() || "My spot", note = b.querySelector("#pinNote").value.trim();
        if (isNew) S.pins.push({ id: "pin-" + Date.now(), lon: +p.lon.toFixed(5), lat: +p.lat.toFixed(5), name, note, at: new Date().toISOString().slice(0, 10) });
        else Object.assign(S.pins.find(x => x.id === p.id), { name, note });
        save(); refreshPins(); tick(); closeSheet(); toast("Pin saved");
      };
      if (isNew) setTimeout(() => b.querySelector("#pinName").focus(), 350);
    }
  });
}
function openPin(p, push) {
  openSheet(`<div class="kicker">Your pin${p.at ? " · " + esc(p.at) : ""}</div><h2>${esc(p.name)}</h2>
    ${p.note ? `<div class="note"><div class="lbl">${ic("book", "ic sm")}Your notes</div><p>${esc(p.note)}</p></div>` : ""}
    <div class="actions">
      <a class="btn primary" href="${dirUrl(p.lat, p.lon)}" target="_blank" rel="noopener">${ic("nav", "ic sm")}Directions</a>
      ${shareBtn(p.name, "at=" + (+p.lat).toFixed(5) + "," + (+p.lon).toFixed(5), p.lat, p.lon, shareNote(p.note))}
      <button class="btn sq" data-act="editpin" data-v="${p.id}" aria-label="Edit pin">${ic("edit")}</button>
      <button class="btn sq" data-act="delpin" data-v="${p.id}" aria-label="Delete pin">${ic("trash")}</button>
      <button class="btn sq" data-act="ask" data-q="${esc(`Research my saved camping spot "${p.name}" at ${p.lat}, ${p.lon} in Utah. ${p.note ? "My notes: " + p.note + ". " : ""}Check land rules, dogs, fees, Civic road access, fire restrictions, bears, and recent trip reports.`)}" aria-label="Ask Claude">${ic("ask")}</button>
    </div>`, { push });
}
const pinCountText = () => `${S.pins.length} saved on this phone. Export a GPX file for Apple Maps, Gaia or Google Earth, or a .json backup.`;
function pinStatus(msg, kind = "") { const el = $("#pinStatus"); if (!el) return; el.textContent = msg; el.hidden = !msg; el.style.color = kind === "bad" ? "var(--clay-ink)" : ""; }
function pinBusy(btn, label, on) {
  if (!btn) return;
  if (on) { btn.dataset.html = btn.innerHTML; btn.disabled = true; btn.setAttribute("aria-busy", "true"); btn.innerHTML = label; }
  else { if (btn.dataset.html != null) btn.innerHTML = btn.dataset.html; btn.disabled = false; btn.removeAttribute("aria-busy"); }
}
const xml = s => String(s ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
function download(txt, type, name) {
  const url = URL.createObjectURL(new Blob([txt], { type }));
  const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
function exportGpx(btn) {
  pinStatus("");
  if (!S.pins.length) { pinStatus("No pins to export yet. Hold the map to save one.", "bad"); return; }
  pinBusy(btn, `${ic("down", "ic sm")}Making file…`, true);
  setTimeout(() => {
    try {
      const wpts = S.pins.map(p => `  <wpt lat="${(+p.lat).toFixed(6)}" lon="${(+p.lon).toFixed(6)}">\n    <name>${xml(p.name || "My spot")}</name>${p.note ? `\n    <desc>${xml(p.note)}</desc>` : ""}${/^\d{4}-\d\d-\d\d/.test(p.at || "") ? `\n    <time>${p.at.slice(0, 10)}T12:00:00Z</time>` : ""}\n    <sym>Campground</sym>\n  </wpt>`).join("\n");
      const gpx = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Camp Map" xmlns="http://www.topografix.com/GPX/1/1">\n  <metadata><name>Camp Map pins</name></metadata>\n${wpts}\n</gpx>\n`;
      download(gpx, "application/gpx+xml", "camp-map-pins.gpx");
      pinStatus(`Exported ${S.pins.length} pin${S.pins.length === 1 ? "" : "s"} to camp-map-pins.gpx`); toast("GPX file ready");
    } catch { pinStatus("Couldn't make the file. Try again.", "bad"); toast("Export failed"); }
    finally { pinBusy(btn, "", false); }
  }, 60);
}
function exportPins(btn) {
  pinStatus("");
  if (!S.pins.length) { pinStatus("No pins to back up yet.", "bad"); return; }
  pinBusy(btn, `${ic("down", "ic sm")}Making file…`, true);
  try {
    const txt = JSON.stringify(S.pins, null, 2);
    navigator.clipboard?.writeText(txt).then(() => toast("Pins copied. Paste them to me in chat."), () => {});
    download(txt, "application/json", "camp-map-pins.json");
    pinStatus(`Backed up ${S.pins.length} pin${S.pins.length === 1 ? "" : "s"} to camp-map-pins.json`);
  } catch { pinStatus("Couldn't make the file. Try again.", "bad"); toast("Backup failed"); }
  finally { pinBusy(btn, "", false); }
}
const meters = (a, b) => { const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r; const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(h)); };
function parsePins(text, name) {
  const out = [];
  if (/\.gpx$/i.test(name) || /^\s*(<\?xml|<gpx)/i.test(text)) {
    const doc = new DOMParser().parseFromString(text, "application/xml");
    if (doc.querySelector("parsererror") || !doc.documentElement || doc.documentElement.localName !== "gpx") throw new Error("That isn't a valid GPX file.");
    const kid = (el, t) => [...el.children].find(c => c.localName === t)?.textContent.trim() || "";
    [...doc.getElementsByTagName("*")].filter(el => el.localName === "wpt").forEach(w => out.push({ lat: parseFloat(w.getAttribute("lat")), lon: parseFloat(w.getAttribute("lon")), name: kid(w, "name"), note: kid(w, "desc") || kid(w, "cmt"), at: kid(w, "time").slice(0, 10) }));
  } else {
    let j; try { j = JSON.parse(text); } catch { throw new Error("That isn't a valid .json or .gpx file."); }
    const arr = Array.isArray(j) ? j : Array.isArray(j?.pins) ? j.pins : null;
    if (!arr) throw new Error("That file doesn't look like Camp Map pins.");
    arr.forEach(p => p && out.push({ lat: +p.lat, lon: +p.lon, name: String(p.name ?? "").trim(), note: String(p.note ?? "").trim(), at: String(p.at ?? "").slice(0, 10), id: p.id }));
  }
  const good = out.filter(p => isFinite(p.lat) && isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180);
  if (!good.length) throw new Error("No pins found in that file.");
  return good;
}
async function importPins(input, btn) {
  const f = input.files?.[0]; if (!f) return;
  pinStatus(""); pinBusy(btn, `${ic("plus", "ic sm")}Reading…`, true);
  try {
    if (f.size > 5e6) throw new Error("That file is too big to be a pin file.");
    const found = parsePins(await f.text(), f.name);
    let added = 0, same = 0;
    found.forEach((p, i) => {
      const nm = (p.name || "My spot").toLowerCase();
      const dup = S.pins.some(x => (x.name || "My spot").toLowerCase() === nm && meters(x, p) <= 10);
      if (dup) { same++; return; }
      let id = p.id && !S.pins.some(x => x.id === p.id) ? p.id : "pin-" + Date.now() + "-" + i;
      S.pins.push({ id, lon: +p.lon.toFixed(5), lat: +p.lat.toFixed(5), name: p.name || "My spot", note: p.note || "", at: /^\d{4}-\d\d-\d\d$/.test(p.at) ? p.at : new Date().toISOString().slice(0, 10) });
      added++;
    });
    if (added) { save(); refreshPins(); tick(); }
    const msg = `Added ${added} pin${added === 1 ? "" : "s"}` + (same ? ` (${same} already saved)` : "");
    pinStatus(msg); toast(msg);
    const c = $("#pinCount"); if (c) c.textContent = pinCountText();
  } catch (e) {
    pinStatus(e?.message || "That file didn't work.", "bad"); toast("That file didn't work");
  } finally { pinBusy(btn, "", false); input.value = ""; }
}

/* ---------- ask Claude ---------- */
function askClaude(q) {
  navigator.clipboard?.writeText(q).catch(() => {});
  window.open("https://claude.ai/new?q=" + encodeURIComponent(q), "_blank", "noopener");
  toast("Question copied too, just in case");
}

/* ---------- search ---------- */
const q = $("#q"), res = $("#results");
function runSearch() {
  const s = q.value.trim().toLowerCase();
  $("#qClear").hidden = !s;
  if (!s) {
    res.innerHTML = `<h5>Researched areas</h5>${S.areas.map(a => `<button class="row" data-a="${a.id}"><span class="dot">${ic("book", "ic sm")}</span><span class="t"><b>${esc(a.name)}</b><small>${esc(a.drive || "")}</small></span></button>`).join("")}
      <h5>Guides</h5>${C.guides.slice(0, 3).map(g => `<button class="row" data-g="${g.id}"><span class="dot">${ic(g.icon, "ic sm")}</span><span class="t"><b>${esc(g.title)}</b></span></button>`).join("")}`;
    res.hidden = false; return;
  }
  const hit = x => (x.name || "").toLowerCase().includes(s);
  const trips = (window.CM.trips?.list() || []).filter(t => `${t.name} ${t.from} ${t.to} road trip`.toLowerCase().includes(s));
  const areas = S.areas.filter(a => hit(a) || a.summary.toLowerCase().includes(s)).slice(0, 4);
  const kindHit = p => (KIND[p.kind]?.label || "").toLowerCase().includes(s);
  const places = [...S.pins.map(p => ({ ...p, kind: "pin" })), ...S.places, ...S.osm].filter(p => hit(p) || kindHit(p)).slice(0, 12);
  res.innerHTML = (trips.length ? `<h5>Road trips</h5>${trips.map(t => `<button class="row" data-trip="open" data-v="${esc(t.id)}"><span class="dot gold">${ic("road", "ic sm")}</span><span class="t"><b>${esc(t.from)} to ${esc(t.to)}</b><small>${Math.round(t.miles)} miles</small></span></button>`).join("")}` : "") + (areas.length ? `<h5>Areas</h5>${areas.map(a => `<button class="row" data-a="${a.id}"><span class="dot">${ic("book", "ic sm")}</span><span class="t"><b>${esc(a.name)}</b><small>${esc(a.drive || "")}</small></span></button>`).join("")}` : "")
    + (places.length ? `<h5>Spots</h5>${places.map(p => placeRow(p).replace('data-act="place"', 'data-p')).join("")}` : "")
    + `<button class="row" data-ask="1"><span class="dot">${ic("ask", "ic sm")}</span><span class="t"><b>Ask Claude about “${esc(q.value.trim())}”</b><small>I'll research it and add it to the map</small></span></button>`;
  res.hidden = false;
}
q.addEventListener("input", runSearch);
q.addEventListener("focus", runSearch);
q.addEventListener("keydown", e => { if (e.key === "Enter") { const first = res.querySelector(".row"); first?.click(); } });
$("#qClear").onclick = () => { q.value = ""; runSearch(); q.focus(); };
res.addEventListener("click", e => {
  const b = e.target.closest(".row"); if (!b) return;
  res.hidden = true; q.blur();
  if (b.dataset.trip) window.CM.trips.openTrip(b.dataset.v);
  else if (b.dataset.a) openArea(S.areas.find(a => a.id === b.dataset.a));
  else if (b.dataset.g) openGuide(b.dataset.g);
  else if (b.dataset.ask) askClaude(`Find good camping and cool spots for "${q.value.trim()}" in Utah. We have a dog, a Honda Civic, and prefer free camping near water. Add the best ones to my camp map.`);
  else if (b.hasAttribute("data-p")) { const p = findPlace(b.dataset.v); if (p) { map.flyTo({ center: [p.lon, p.lat], zoom: Math.max(map.getZoom(), 13), speed: 1.4 }); openPlace(p); } }
});
document.addEventListener("click", e => { if (!e.target.closest(".results,.search")) res.hidden = true; });

/* ---------- locate + offline badge ---------- */
let me = null;
function locate(fly = true) {
  if (!navigator.geolocation) return toast("Location isn't available");
  navigator.geolocation.getCurrentPosition(pos => {
    const ll = [pos.coords.longitude, pos.coords.latitude];
    S.me = { lon: ll[0], lat: ll[1] };
    if (!me) { const el = document.createElement("div"); el.className = "me"; me = new maplibregl.Marker({ element: el }).setLngLat(ll).addTo(map); } else me.setLngLat(ll);
    if (fly) map.flyTo({ center: ll, zoom: Math.max(map.getZoom(), 11), speed: 1.4 });
  }, () => fly && toast("Couldn't get your location"), { enableHighAccuracy: true, timeout: 12000, maximumAge: 120000 });
}
$("#locateBtn").onclick = () => locate(true);
navigator.permissions?.query({ name: "geolocation" }).then(r => { if (r.state === "granted") locate(false); }).catch(() => {});
const onl = () => { $("#offlineBadge").hidden = navigator.onLine; };
addEventListener("online", onl); addEventListener("offline", onl); onl();

renderChips();
if (!LS.get("hinted", false)) {
  const h = $("#hint"); h.hidden = false;
  h.querySelector("button").onclick = () => { h.hidden = true; LS.set("hinted", true); };
}

/* what trips.js borrows from this file */
window.CM = { map, S, LS, ic, esc, toast, tick, openSheet, closeSheet, askClaude, tileKey, RASTERS, dirUrl,
  fitTrip: (line, bottom = Math.round(innerHeight * 0.42)) => { const x = line.map(c => c[0]), y = line.map(c => c[1]); map.fitBounds([[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]], { padding: { top: 140, bottom, left: 50, right: 50 }, maxZoom: 11, duration: 900 }); } };

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
