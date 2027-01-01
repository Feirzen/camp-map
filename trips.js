/* Camp Map road trips: the Trips list, one trip's page, offline saving, and the driving screen.
   What plays when is decided in trip-engine.js. Trip files and how to make a new one: trips/HOWTO.md */
(() => {
"use strict";
const { map, S, LS, ic, esc, toast, tick, openSheet, closeSheet, fitTrip, tileKey, RASTERS, dirUrl } = window.CM;
const $ = (s, r = document) => r.querySelector(s);
const CLIPS = "cm-trips";
let index = [], G = null;                 // list of trips, and the one that's open
const guides = {};

/* ---------- what each track and stop looks like ---------- */
const TK = {
  intro: ["sound", "Hello"], history: ["book", "History"], geology: ["trail", "Geology"], nature: ["trees", "Nature"], odd: ["ask", "Odd but true"],
  legend: ["flame", "Legend"], turn: ["turn", "Turn ahead"], detour: ["flag", "Stop worth making"], heads: ["info", "Heads up"], quiet: ["moon", "Quiet stretch"], outro: ["heart", "You made it"]
};
const DK = { museum: "arch", lake: "lake", view: "view", weird: "ask", hike: "trail", food: "heart", town: "star" };
const DOGS = { yes: "Dogs OK", leash: "Dogs on leash", no: "No dogs", unknown: "Dogs: ask first" };
const clock = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const dur = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ""}`;
const mi = m => m < 0.95 ? `${Math.max(1, Math.round(m * 10)) / 10} mi` : m < 9.5 ? `${(Math.round(m * 2) / 2)} mi` : `${Math.round(m)} mi`;
const addedTotal = d => d.drive_min + d.visit_min;

/* ---------- loading ---------- */
const getJ = async u => { const r = await fetch(u, { cache: "no-cache" }); if (!r.ok) throw new Error(r.status); return r.json(); };
async function loadIndex() { index = await getJ("trips/index.json"); return index; }
async function loadGuide(id) { return guides[id] || (guides[id] = await getJ(`trips/${id}/guide.json`)); }
const clipUrl = (g, t) => new URL(`trips/${g.id}/audio/${t.file}`, location.href).href;
const allClips = g => [...g.tracks, ...(g.offTrack ? [g.offTrack] : [])];

/* ---------- sound: one <audio> element for everything, so two clips can never talk over each other ----------
   iPhones only let a page make sound on its own if that same element was started by a tap first. Start and Play both do that. */
const A = new Audio(); A.preload = "auto";
const SILENCE = "data:audio/wav;base64,UklGRmQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YUAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIA=";
let token = 0, loaded = false, blobUrl = null, wantPlay = false, blocked = false, lastMove = 0, lastPos = -1;
const ready = new Map();                  // clip -> blob, fetched a little ahead of time
function unlock() { if (A.dataset.ok) return; A.src = SILENCE; A.play().then(() => { A.dataset.ok = "1"; }).catch(() => {}); }
async function clipBlob(g, t) {
  const u = clipUrl(g, t);
  if (ready.has(u)) return ready.get(u);
  let r = null;
  try { r = await (await caches.open(CLIPS)).match(u); } catch {}
  if (!r) { r = await fetch(u); if (!r.ok) throw new Error("clip " + r.status); }
  const b = new Blob([await r.arrayBuffer()], { type: "audio/mpeg" });
  ready.set(u, b); if (ready.size > 6) ready.delete(ready.keys().next().value);
  return b;
}
async function playClip(g, t, from) {
  const my = ++token; loaded = false; wantPlay = true; lastPos = -1; lastMove = Date.now();
  A.dataset.from = from || 0;
  try {
    const b = await clipBlob(g, t); if (my !== token) return;
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    blobUrl = URL.createObjectURL(b); A.src = blobUrl; loaded = true;
    if (from) { const go = () => { try { A.currentTime = from; } catch {} }; A.readyState ? go() : A.addEventListener("loadedmetadata", go, { once: true }); }
    if (window.CM_RATE) A.playbackRate = window.CM_RATE;      // only the test drive sets this
    await tryPlay();
  } catch (e) {
    if (my !== token) return;
    wantPlay = false; toast("Couldn't load that clip"); E.ended();
  }
}
async function tryPlay() {
  const my = token;
  try { await A.play(); if (my === token) blocked = false; }
  catch (e) { if (my === token && e?.name === "NotAllowedError") blocked = true; }
  draw();
}
function stopClip() { const at = loaded ? A.currentTime : +A.dataset.from || 0; token++; wantPlay = false; loaded = false; A.pause(); return at; }
A.addEventListener("ended", () => { if (!loaded) return; loaded = false; wantPlay = false; token++; E.ended(); });
A.addEventListener("error", () => { if (!loaded) return; loaded = false; wantPlay = false; token++; toast("That clip wouldn't play"); E.ended(); });
["play", "pause"].forEach(n => A.addEventListener(n, () => draw()));
A.addEventListener("timeupdate", () => { if (A.currentTime !== lastPos) { lastPos = A.currentTime; lastMove = Date.now(); } drawBar(); });
// A phone call, Siri or a nav voice can pause us. Try to pick back up; if the phone says no, show a big button.
setInterval(() => {
  if (!wantPlay || !loaded || E?.paused) return;
  if (A.paused) tryPlay();
  else if (Date.now() - lastMove > 20000) { loaded = false; wantPlay = false; token++; A.pause(); E.ended(); }   // stuck clip: move on
}, 3000);

/* ---------- the engine, shared by the trip page (Play buttons) and the driving screen ---------- */
let E = null;
function useEngine(g) {
  if (E && E.g === g) return E;
  if (E?.playing) stopClip();
  E = new TripEngine(g, {
    play: (t, from) => { playClip(g, t, from); media(t); warm(); persist(); },
    stop: stopClip,
    changed: () => draw()
  });
  return E;
}
function warm() {   // have the next few clips in hand before they're needed
  if (!driving || E.mile == null) return;
  E.tracks.filter(t => !E.done.has(t.id) && t.until >= E.mile).slice(0, 3).concat(E.g.offTrack || []).forEach(t => clipBlob(E.g, t).catch(() => {}));
}
function media(t) {
  if (!("mediaSession" in navigator) || !window.MediaMetadata) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: E.g.name, album: "Camp Map", artwork: [{ src: "icons/icon-192.png", sizes: "192x192", type: "image/png" }] });
  const on = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch {} };
  on("play", () => pauseTap(false)); on("pause", () => pauseTap(true)); on("nexttrack", () => E.skip());
}
function pauseTap(p = !E.paused) {
  if (p) { A.pause(); E.setPaused(true); } else { E.setPaused(false); if (loaded) { wantPlay = true; tryPlay(); } }
}

/* ---------- Trips list ---------- */
const back = '<button class="row" data-act="back" style="padding:4px 0;width:auto">' + ic("back", "ic sm") + '<small style="font-weight:600">Back</small></button>';
async function openTrips(push = false) {
  if (!index.length) { try { await loadIndex(); } catch { toast("Couldn't load trips. Check your signal."); return; } }
  const run = LS.get("trip-run", null);
  openSheet(`${push ? back : ""}<div class="kicker">Drive and listen</div><h2>Road trips</h2>
    <p class="sub">Stories play by themselves as you pass each place.</p>
    <div class="trip-cards">${index.map(t => `<button class="trip-card" data-trip="open" data-v="${esc(t.id)}">
      ${roadArt(t.scenes, t.miles)}
      <span class="tc-t"><b>${esc(t.from)} to ${esc(t.to)}</b><small>${Math.round(t.miles)} mi · ${dur(t.minutes)} · ${t.stories} stories · ${t.detours} stops</small></span>
      ${run?.id === t.id && fresh(run) ? `<span class="chip good">${ic("nav")}On this trip</span>` : ""}</button>`).join("")}</div>
    <button class="row" data-trip="new"><span class="dot gold">${ic("plus", "ic sm")}</span><span class="t"><b>Make a new trip</b><small>Opens Claude. Say where you're going.</small></span></button>`, { push });
}
const fresh = r => r && Date.now() - r.at < 12 * 3600e3 && r.mile != null;
// little drawing for the card: ridges that change color along the way, and the road
const SC = { valley: ["#B9D3A8", "#8FB07F"], canyon: ["#C7B48D", "#8E9A66"], desert: ["#EBCB96", "#CFA268"], redrock: ["#E8A684", "#C8643F"] };
function roadArt(scenes, miles) {
  const at = f => (scenes.filter(s => s[0] / miles <= f).pop() || scenes[0])[1];
  const hump = [18, 30, 14, 34, 22, 38, 20, 31];
  return `<svg class="tc-art" viewBox="0 0 320 84" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="320" height="84" fill="#F8EBD2"/><circle cx="262" cy="22" r="11" fill="#F2C14E" stroke="#1F1E1B" stroke-width="1.5"/>
    ${hump.map((h, i) => { const x = i * 42 - 8, c = SC[at(i / 7.5)]; const flat = at(i / 7.5) === "redrock"; return `<path d="${flat ? `M${x} 66l6-${h}h30l8 ${h}z` : `M${x} 66q12-${h + 6} 26-${h}t28 ${h}z`}" fill="${c[i % 2]}" stroke="#1F1E1B" stroke-width="1.4" stroke-linejoin="round"/>`; }).join("")}
    <path d="M0 66h320v18H0z" fill="#E9DDC4"/><path d="M-4 75c60-9 100 7 160 0s110-7 170-1" fill="none" stroke="#3D3A34" stroke-width="7" stroke-linecap="round"/><path d="M-4 75c60-9 100 7 160 0s110-7 170-1" fill="none" stroke="#F2C14E" stroke-width="1.3" stroke-dasharray="8 7"/></svg>`;
}

// the route itself, sketched from the real road line, with a dot for every stop and the towns along the way
function routeArt(g) {
  const W = 340, H = 190, xs = g.line.map(p => p[0]), ys = g.line.map(p => p[1]), k = Math.cos(ys[0] * Math.PI / 180);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), s = Math.min((W - 84) / ((x1 - x0) * k), (H - 44) / (y1 - y0));
  const P = (lon, lat) => [((lon - (x0 + x1) / 2) * k * s + W / 2).toFixed(1), (H / 2 - (lat - (y0 + y1) / 2) * s).toFixed(1)];
  const line = "M" + g.line.filter((_, i) => i % 3 === 0 || i === g.line.length - 1).map(p => P(...p).join(" ")).join("L"), inside = p => p[0] > 8 && p[0] < W - 8 && p[1] > 8 && p[1] < H - 8;
  const A = P(...g.line[0]), B = P(...g.line[g.line.length - 1]), flip = +A[0] < +B[0];
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect width="${W}" height="${H}" fill="#EFE6D2"/><path d="M-5 150q50-26 96-8t90 4 80 8 90-14V200H-5z" fill="#E6D3AE"/><path d="M-5 60q40-34 84-22t76-12 90 6 100-10V-5H-5z" fill="#DDE6CC"/>
    <path d="${line}" fill="none" stroke="#1F1E1B" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${line}" fill="none" stroke="#F2C14E" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    ${g.detours.map(d => P(d.lon, d.lat)).filter(inside).map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4.4" fill="#FFFCF5" stroke="#1F1E1B" stroke-width="1.5"/>`).join("")}
    ${[[A, g.from, flip], [B, g.to, !flip]].map(([p, n, left]) => `<circle cx="${p[0]}" cy="${p[1]}" r="7" fill="#D97757" stroke="#1F1E1B" stroke-width="2"/><text x="${+p[0] + (left ? -12 : 12)}" y="${+p[1] + 5}" text-anchor="${left ? "end" : "start"}">${esc(n)}</text>`).join("")}</svg>`;
}

/* ---------- one trip ---------- */
const view = { show: "all" };
async function openTrip(id, push = false) {
  let g; try { g = await loadGuide(id); } catch { toast("That trip isn't saved on this phone and there's no signal."); return; }
  G = g; useEngine(g); drawOnMap(g); fitTrip(g.line);
  const run = LS.get("trip-run", null), canResume = run?.id === id && fresh(run);
  openSheet(`${push ? back : ""}<div class="kicker">Road trip</div><h2>${esc(g.from)} to ${esc(g.to)}</h2><p>${esc(g.summary)}</p>
    <button class="route-map ${g.line[g.line.length - 1][0] > g.line[0][0] ? "l" : ""}" data-trip="map" aria-label="See the route on the map">${routeArt(g)}<span>${ic("view", "ic sm")}See it on the map</span></button>
    <div class="facts"><div class="fact">${ic("road")}<b>${Math.round(g.miles)} miles</b></div><div class="fact">${ic("clock")}<b>${dur(g.minutes)}</b></div><div class="fact">${ic("sound")}<b>${dur(Math.round(g.tracks.reduce((a, t) => a + t.secs, 0) / 60))} of audio</b></div></div>
    <div class="actions"><button class="btn primary big" data-trip="start" data-v="${esc(id)}">${ic("nav", "ic")}${canResume ? `Pick up at mile ${Math.round(run.mile)}` : "Start"}</button></div>
    ${canResume ? `<button class="linkish" data-trip="restart" data-v="${esc(id)}">Start over instead</button>` : ""}
    <div class="actions"><button class="btn" id="tripSave" data-trip="save" data-v="${esc(id)}">${ic("down", "ic sm")}Save for no signal</button></div>
    <p class="sub" id="tripSaveTxt" role="status"></p>
    <details><summary>${ic("info")}Before you drive</summary><div>
      <ul><li><b>Keep Camp Map on the screen.</b> An iPhone stops giving a web app its location when the screen locks or you switch apps, so stories stop too. Open it again and it catches up.</li>
      <li><b>Mount and plug in your phone.</b> The screen stays on for the whole trip, which uses battery.</li>
      <li><b>This isn't turn-by-turn directions.</b> You get a heads-up before the big turns. For full directions, run Maps on another phone or your car's screen.</li>
      <li><b>Music will likely stop</b> when a story starts.</li>
      <li><b>Hours and prices change.</b> Each stop shows when it was checked and where.</li></ul></div></details>
    <div class="seg trip-seg">${[["all", "All"], ["listen", "Stories"], ["stops", "Stops"]].map(([v, l]) => `<button class="${view.show === v ? "on" : ""}" data-trip="show" data-v="${v}">${l}</button>`).join("")}</div>
    <div id="tripList" class="trip-list"></div>`, { push });
  drawList(); savedState(g);
}
function rows(g) {
  const t = g.tracks.filter(x => x.kind !== "quiet" || view.show === "all").map(x => ({ m: x.mile, s: x.start, t: x }));
  const d = g.detours.map(x => ({ m: x.mile, s: x.mile, d: x }));
  return (view.show === "listen" ? t.filter(r => r.t.kind !== "turn") : view.show === "stops" ? d : t.concat(d)).sort((a, b) => a.s - b.s);
}
function drawList() {
  const el = $("#tripList"); if (!el || !G) return;
  const legs = G.legs || []; let leg = -1, html = "";
  for (const r of rows(G)) {
    while (legs[leg + 1] && r.m >= legs[leg + 1].mile) { leg++; html += `<h3>${esc(legs[leg].name)}</h3>`; }
    html += r.t ? trackRow(r.t) : detourRow(r.d);
  }
  el.innerHTML = html; drawPlaying();
}
const trackRow = t => `<div class="trow" data-track="${esc(t.id)}"><button class="pbtn" data-trip="play" data-v="${esc(t.id)}" aria-label="Play ${esc(t.title)}">${ic("play")}</button>
  <button class="row" data-trip="track" data-v="${esc(t.id)}"><span class="t"><b>${esc(t.title)}</b><small>${esc((TK[t.kind] || TK.history)[1])} · mile ${Math.round(t.mile)} · ${clock(t.secs)}</small></span></button></div>`;
const detourRow = d => `<button class="row stop" data-trip="detour" data-v="${esc(d.id)}"><span class="dot">${ic(DK[d.kind] || "star", "ic sm")}</span><span class="t"><b>${esc(d.name)}</b><small>Adds ${dur(addedTotal(d))} · ${esc(d.cost_short)} · ${esc(DOGS[d.dogs] || DOGS.unknown)}</small></span></button>`;
function drawPlaying() {
  document.querySelectorAll("[data-track]").forEach(el => {
    const on = E?.playing?.id === el.dataset.track;
    el.classList.toggle("on", on); el.classList.toggle("played", !!E?.done.has(el.dataset.track) && !on);
    const b = $(".pbtn", el); if (b) { const p = on && !A.paused; if (b.dataset.s !== String(p)) { b.dataset.s = p; b.innerHTML = ic(p ? "pause" : "play"); } }
  });
}
function playRow(id) {
  unlock(); const t = E.byId[id];
  if (E.playing === t) { if (A.paused) { E.paused = false; wantPlay = true; tryPlay(); } else { A.pause(); wantPlay = false; } return; }
  E.manual(id);
}
const srcList = a => a?.length ? `<p class="src">Sources: ${a.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>`).join(" · ")}</p>` : "";
function openTrack(id) {
  const t = G.tracks.find(x => x.id === id);
  openSheet(`${back}<div class="kicker">${esc((TK[t.kind] || TK.history)[1])} · mile ${Math.round(t.mile)}</div><h2>${esc(t.title)}</h2>
    ${t.legend ? `<div class="note"><div class="lbl">${ic("flame", "ic sm")}This one's a legend</div><p>${esc(t.legend)}</p></div>` : ""}
    <div class="actions" data-track="${esc(t.id)}"><button class="btn primary" data-trip="play" data-v="${esc(t.id)}">${ic("sound", "ic sm")}Play or pause (${clock(t.secs)})</button></div>
    ${t.text.split("\n").map(p => `<p>${esc(p)}</p>`).join("")}${srcList(t.sources)}`, { push: true });
  if (t.lat) map.flyTo({ center: [t.lon, t.lat], zoom: 12, speed: 1.4 });
}
function openDetour(id) {
  const d = G.detours.find(x => x.id === id);
  openSheet(`${back}<div class="kicker">Stop · leave the road near mile ${Math.round(d.mile)}</div><h2>${esc(d.name)}</h2><p>${esc(d.why)}</p>
    <div class="facts"><div class="fact">${ic("clock")}<b>+${dur(addedTotal(d))}</b></div><div class="fact">${ic("dollar")}<b>${esc(d.cost_short)}</b></div>
      <div class="fact ${d.dogs === "yes" || d.dogs === "leash" ? "good" : d.dogs === "no" ? "warn" : ""}">${ic("paw")}<b>${esc(DOGS[d.dogs] || DOGS.unknown)}</b></div></div>
    <p class="sub">${d.drive_min ? `About ${dur(d.drive_min)} of extra driving plus ${dur(d.visit_min)} there.` : `Right on the way. Plan ${dur(d.visit_min)}.`} Times are estimates.</p>
    ${[["nav", "How to get there", d.exit], ["cal", "Hours", d.hours], ["dollar", "Cost", d.cost], ["paw", "Dogs", d.dogs_note], ["car", "Road", d.road]].filter(x => x[2]).map(x => `<div class="note"><div class="lbl">${ic(x[0], "ic sm")}${x[1]}</div><p>${esc(x[2])}</p></div>`).join("")}
    <div class="actions"><a class="btn primary" href="${dirUrl(d.lat, d.lon)}" target="_blank" rel="noopener">${ic("nav", "ic sm")}Directions</a></div>
    <p class="src">Checked ${esc(d.checked)}. Call or look before you count on it.</p>${srcList(d.sources)}`, { push: true });
  map.flyTo({ center: [d.lon, d.lat], zoom: 12, speed: 1.4 });
}

/* ---------- on the map ---------- */
const FC = f => ({ type: "FeatureCollection", features: f });
function drawOnMap(g) {
  pill(g);
  if (!map.getSource("trip")) { map.once("idle", () => map.getSource("trip") && drawOnMap(g)); return; }
  map.getSource("trip").setData(FC([{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: g.line } }]));
  const kinds = { museum: "landmark", weird: "landmark", town: "landmark", food: "landmark", hike: "hike", lake: "lake", view: "view" };
  map.getSource("trip-stops").setData(FC(g.detours.map(d => ({ type: "Feature", properties: { id: d.id, name: d.name, kind: kinds[d.kind] || "landmark" }, geometry: { type: "Point", coordinates: [d.lon, d.lat] } }))));
}
window.CM.onTripStop = id => { if (G) openDetour(id); };
function pill(g) { $("#tripsLbl").textContent = g ? `${g.from} to ${g.to}` : "Trips"; $("#tripsX").hidden = !g; }
$("#tripsX").onclick = () => { map.getSource("trip")?.setData(FC([])); map.getSource("trip-stops")?.setData(FC([])); if (E?.playing) { stopClip(); E.playing = null; } G = null; pill(null); tick(false); };

/* ---------- saving a trip for no signal ---------- */
function corridor(line, zmin, zmax) {   // the map squares the road passes through, with neighbors while zoomed out
  const out = new Set();
  for (let z = zmin; z <= zmax; z++) for (const [lon, lat] of line) {
    const n = 2 ** z, r = lat * Math.PI / 180, x = Math.floor((lon + 180) / 360 * n), y = Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n), pad = z <= 11 ? 1 : 0;
    for (let a = -pad; a <= pad; a++) for (let b = -pad; b <= pad; b++) out.add(`${z}/${x + a}/${y + b}`);
  }
  return [...out].map(s => s.split("/"));
}
async function missing(g) {
  const c = await caches.open(CLIPS), have = new Set((await c.keys()).map(r => r.url));
  return allClips(g).map(t => clipUrl(g, t)).filter(u => !have.has(u));
}
async function savedState(g) {
  const b = $("#tripSave"), x = $("#tripSaveTxt"); if (!b || !("caches" in window)) return;
  const miss = await missing(g), mb = Math.round(allClips(g).reduce((a, t) => a + t.bytes, 0) / 1e6), ok = !miss.length;
  const tripGuide = ok && await (await caches.open(CLIPS)).match(new URL(`trips/${g.id}/guide.json`, location.href).href);
  const done = ok && tripGuide;
  // a trip saved before, with new recordings since: top it up quietly
  if (!ok && !saving && navigator.onLine && LS.get("trips-saved", {})[g.id]) { saveTrip(g.id); return; }
  b.innerHTML = ic(done ? "check" : "down", "ic sm") + (done ? "Saved on this phone" : "Save for no signal");
  x.textContent = done ? "Works with no signal." : `About ${mb} MB. Do this on wifi before you leave, in the app you'll drive with.`;
}
let saving = false;
async function saveTrip(id) {
  if (saving) return; if (!("caches" in window)) { toast("Saving isn't supported here"); return; }
  saving = true; const g = await loadGuide(id), x = () => $("#tripSaveTxt"), b = $("#tripSave"); if (b) b.disabled = true;
  try {
    navigator.storage?.persist?.().catch(() => {});
    const c = await caches.open(CLIPS), todo = await missing(g), all = allClips(g).length; let got = all - todo.length;
    const say = t => { const e = x(); if (e) e.textContent = t; };
    const pool = async (jobs, n, f) => { const q = jobs.slice(); await Promise.all(Array.from({ length: n }, async () => { while (q.length) await f(q.shift()); })); };
    await pool(todo, 4, async u => { for (let n = 0; n < 2; n++) try { const r = await fetch(u); if (r.ok) { await c.put(u, r); got++; break; } } catch {} say(`Saving stories: ${got} of ${all}`); });
    if (got === all) {
      LS.set("trips-saved", { ...LS.get("trips-saved", {}), [id]: true });
      for (const f of ["trips/index.json", `trips/${id}/guide.json`]) { const u = new URL(f, location.href).href; const r = await fetch(u, { cache: "no-cache" }); if (r.ok) await c.put(u, r); }
      // old recordings this trip no longer uses
      const keep = new Set(allClips(g).map(t => clipUrl(g, t))), mine = new URL(`trips/${id}/audio/`, location.href).href;
      for (const k of await c.keys()) if (k.url.startsWith(mine) && !keep.has(k.url)) c.delete(k);
    }
    // the map along the road: nice to have, never blocks the stories
    const tpl = map.getSource("openmaptiles")?.tiles?.[0]; let maps = 0;
    if (tpl && got === all) {
      const t = await caches.open("cm-tiles"), jobs = corridor(g.line, 6, 13).map(([z, xx, y]) => tpl.replace("{z}", z).replace("{x}", xx).replace("{y}", y)); let n = 0;
      await pool(jobs, 6, async u => { try { const k = tileKey(u); if (await t.match(k)) maps++; else { const r = await fetch(u); if (r.ok) { await t.put(k, r); maps++; } } } catch {} if (++n % 20 === 0) say(`Saving the map: ${n} of ${jobs.length}`); });
    }
    toast(got === all ? "Trip saved for no signal" : `Saved ${got} of ${all}. Tap save again.`); tick();
  } catch { toast("Couldn't save. Check your signal and space."); }
  finally { saving = false; if (b) b.disabled = false; savedState(g); }
}

/* ---------- the driving screen ---------- */
let driving = false, watchId = null, lock = null, lockFail = false, lastFix = 0, gpsErr = "", passenger = false, sceneNow = "", ui = null, slowTimer = null, savedAt = 0;
const moving = () => E.speed > 8 && Date.now() - lastFix < 15000;
function build() {
  const d = document.createElement("section"); d.id = "drive"; d.hidden = true; d.setAttribute("aria-label", "Driving");
  d.innerHTML = `<div class="dv-top"><span class="dv-status" role="status"></span><button class="dv-end hand" data-dv="end">End</button></div>
    <div class="dv-scene" aria-hidden="true"></div>
    <div class="dv-main"><div class="dv-kind"></div><div class="dv-title"></div><div class="dv-bar"><i></i></div></div>
    <div class="dv-next hand"><span class="dv-nic"></span><span class="dv-nt"><small></small><b></b></span><span class="dv-nd"></span></div>
    <div class="dv-btns"><button class="dv-play hand" data-dv="pause"></button><button class="dv-list hand" data-dv="list">${ic("list")}<span>All tracks</span></button></div>
    <button class="dv-pass" data-dv="pass">I'm the passenger</button>
    <div class="dv-tracks hand" hidden><div class="dv-th"><b>All tracks</b><button data-dv="list" aria-label="Close">${ic("close")}</button></div><div class="dv-tl"></div></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", e => {
    const t = e.target.closest("[data-trip='play']"); if (t) { playRow(t.dataset.v); return; }
    const b = e.target.closest("[data-dv]"); if (!b) return; const a = b.dataset.dv;
    if (a === "pause") { if (blocked) { blocked = false; wantPlay = true; A.dataset.ok = "1"; tryPlay(); } else pauseTap(); }
    else if (a === "end") endTrip();
    else if (a === "pass") { passenger = !passenger; draw(); }
    else if (a === "list") { const l = $(".dv-tracks", d); l.hidden = !l.hidden; if (!l.hidden) { $(".dv-tl", d).innerHTML = E.tracks.map(trackRow).join(""); drawPlaying(); $(".trow:not(.played)", l)?.scrollIntoView({ block: "center" }); } }
  });
  return d;
}
async function startTrip(id, over) {
  unlock();                                   // must happen inside the tap
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {}   // be heard even with the silent switch on
  const g = await loadGuide(id), run = LS.get("trip-run", null);
  useEngine(g); if (E.playing) stopClip();
  const resume = !over && run?.id === id && fresh(run);
  E.reset(resume ? run : null); if (resume) E.mile = null; else LS.set("trip-run", null);
  ui = ui || build(); driving = true; passenger = false; gpsErr = ""; lastFix = 0; sceneNow = ""; $(".dv-tracks", ui).hidden = true;
  closeSheet(); drawOnMap(g); ui.hidden = false; document.body.classList.add("driving"); requestAnimationFrame(() => ui.classList.add("in"));
  keepAwake(); night(); drawScene(g.scenes[0][1]);
  if (navigator.geolocation) watchId = navigator.geolocation.watchPosition(onFix, onGpsErr, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
  else gpsErr = "This phone isn't sharing location";
  slowTimer = setInterval(() => { night(); draw(); }, 5000);
  const intro = E.tracks.find(t => t.kind === "intro"); if (intro && !resume) E.begin(intro, 0);
  warm(); draw();
}
function onFix(p) {
  lastFix = Date.now(); gpsErr = "";
  E.fix({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy || 20, t: p.timestamp || Date.now() });
  if (Date.now() - savedAt > 5000) { savedAt = Date.now(); persist(); warm(); }
}
function onGpsErr(e) { if (e.code === 1) gpsErr = "Location is off. Allow it in Settings, or use All tracks."; draw(); }
function persist(live = true) { if (driving && E.mile != null) LS.set("trip-run", { id: E.g.id, at: Date.now(), live, ...E.save() }); }
function endTrip() {
  persist(false); driving = false; if (watchId != null) navigator.geolocation.clearWatch(watchId); watchId = null; clearInterval(slowTimer);
  if (E.playing) { stopClip(); E.playing = null; } E.held = null;
  lock?.release?.().catch(() => {}); lock = null;
  if (E.arrived) LS.set("trip-run", null);
  ui.classList.remove("in"); document.body.classList.remove("driving"); setTimeout(() => { if (!driving) ui.hidden = true; }, 350);
  openTrip(E.g.id);
}
async function keepAwake() {
  if (!driving || document.visibilityState !== "visible" || (lock && !lock.released)) return;
  try { lock = await navigator.wakeLock.request("screen"); lockFail = false; lock.addEventListener("release", () => { lock = null; }); }
  catch { lockFail = true; }
  draw();
}
document.addEventListener("visibilitychange", () => { keepAwake(); if (driving) { persist(); draw(); } });

// dark screen at night, worked out from the sun so it needs no signal
function sunUp(lat, lon, d = new Date()) {
  const day = (d - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5, R = Math.PI / 180, dec = -23.44 * Math.cos(R * 360 / 365 * (day + 10));
  const hr = (d.getUTCHours() + d.getUTCMinutes() / 60 + lon / 15 + 24) % 24, h = (hr - 12) * 15;
  return Math.sin(lat * R) * Math.sin(dec * R) + Math.cos(lat * R) * Math.cos(dec * R) * Math.cos(h * R) > -0.05;
}
function night() { const [lon, lat] = E.last ? [E.last.lon, E.last.lat] : E.g.line[0]; ui.classList.toggle("night", !sunUp(lat, lon)); }

const SCENES = {
  valley: { sky: "#DCEAF3", far: "M0 150 40 96 74 118 120 62 160 92 196 52 244 104 280 80 330 122 372 88 400 120V240H0z", near: "M0 190q60-34 130-14t140-6 130-10V240H0z", c: ["#A9BFCB", "#B9D3A8"] },
  canyon: { sky: "#E4EBDD", far: "M0 60 50 44 96 92 130 150 170 176 230 172 270 138 306 84 352 50 400 64V240H0z", near: "M0 130q50 16 92 60t110 20q60 0 100-40t98-52V240H0z", c: ["#C7B48D", "#8E9A66"] },
  desert: { sky: "#F8E6C4", far: "M0 120H60L76 136H150L160 104H252L268 134H330L342 112H400V240H0z", near: "M0 196q90-22 190-6t210-8V240H0z", c: ["#D9B27C", "#EBCB96"] },
  redrock: { sky: "#FBDCC4", far: "M0 130 26 74H96L112 122H142L150 60 166 52 176 60 182 122H226L240 82H330L348 124H400V240H0z", near: "M0 188q80-26 170-4t230-12V240H0z", c: ["#D97757", "#E8B08A"] }
};
function drawScene(n) {
  if (n === sceneNow || !SCENES[n]) return; sceneNow = n; const s = SCENES[n], box = $(".dv-scene", ui);
  const el = document.createElement("div"); el.className = "sc";
  el.innerHTML = `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice"><rect class="sky" width="400" height="240" fill="${s.sky}"/><g class="sun"><circle cx="0" cy="0" r="17" fill="#F2C14E" stroke="var(--ink)" stroke-width="2"/></g>
    <g stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"><path d="${s.far}" fill="${s.c[0]}"/><path d="${s.near}" fill="${s.c[1]}"/></g>
    <path d="M150 240q40-26 44-40t8-16" fill="none" stroke="#3D3A34" stroke-width="2"/><path d="M128 242C186 218 190 200 197 182h6c6 18 12 36 70 60z" fill="#4A463F" stroke="var(--ink)" stroke-width="2" stroke-linejoin="round"/><path d="M200 238v-14M200 214v-9M200 198v-6" stroke="#F2C14E" stroke-width="3" stroke-linecap="round"/></svg>`;
  box.appendChild(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("in")));
  setTimeout(() => { while (box.children.length > 1) box.firstChild.remove(); }, 1600);
}
function drawBar() { if (driving) { const b = $(".dv-bar i", ui); if (b) b.style.transform = `scaleX(${loaded && A.duration ? Math.min(1, A.currentTime / A.duration) : 0})`; } }
const put = (s, v) => { const e = $(s, ui); if (e.textContent !== v) e.textContent = v; };
function draw() {
  drawPlaying(); if (!driving || !ui) return;
  const t = E.playing, go = moving(), turn = E.nextTurn(), story = E.nextStory(), m = E.mile, stale = lastFix && Date.now() - lastFix > 20000;
  ui.classList.toggle("moving", go && !passenger); if (go && !passenger) $(".dv-tracks", ui).hidden = true;
  let kind = "", title = "";
  if (t && t === E.g.offTrack) { kind = "Off the route"; title = t.title; }
  else if (t) { kind = t.legend ? "Legend" : (TK[t.kind] || TK.history)[1]; title = t.title; }
  else if (gpsErr) { kind = "No location"; title = gpsErr; }
  else if (E.off) { const d = E.g.detours.find(d => Math.abs(d.mile - E.leftAt.mile) < 2); kind = E.missed ? "Missed the turn" : "Off the route"; title = E.missed ? "Turn around when it's safe. I'll pick back up." : d ? "Enjoy the stop. I'll wait." : "I'll pick back up when you're on the road again."; }
  else if (m == null) { kind = "Getting ready"; title = lastFix ? "Head for the start. I'll begin when you're on the route." : "Finding you"; }
  else if (E.arrived) { kind = "You made it"; title = E.g.to; }
  else if (stale) { kind = "Weak GPS"; title = "Waiting for a better signal"; }
  else { kind = "Quiet for now"; title = story ? "Enjoy the view" : `On to ${E.g.to}`; }
  put(".dv-kind", kind); put(".dv-title", title);
  ui.classList.toggle("talking", !!t);
  // the card: a turn if one is close, then a stop, then the next story
  const det = E.nextDetour(6); let n = null;
  if (m != null && !E.off && !E.arrived) {
    if (turn && turn.mile - m < 8) n = ["turn", turn.short || "Turn", turn.title, turn.mile - m];
    else if (det) n = [DK[det.kind] || "star", `Adds ${dur(addedTotal(det))}${det.dogs === "unknown" ? "" : " · " + DOGS[det.dogs]}`, det.name, det.mile - m];
    else if (story) n = ["sound", "Next story", story.title, story.start - m];
    else if (turn) n = ["turn", turn.short || "Turn", turn.title, turn.mile - m];
  }
  const nx = $(".dv-next", ui); nx.classList.toggle("gone", !n); nx.classList.toggle("isturn", n?.[0] === "turn");
  if (n) { const h = ic(n[0]); if ($(".dv-nic", ui).dataset.i !== n[0]) { $(".dv-nic", ui).dataset.i = n[0]; $(".dv-nic", ui).innerHTML = h; } put(".dv-nt small", n[1]); put(".dv-nt b", n[2]); put(".dv-nd", mi(n[3])); }
  const p = $(".dv-play", ui), st = blocked ? "tap" : E.paused || (t && A.paused && !wantPlay) ? "play" : "pause";
  if (p.dataset.s !== st) { p.dataset.s = st; p.innerHTML = ic(st === "pause" ? "pause" : "play") + `<span>${{ tap: "Tap to hear it", play: "Resume", pause: "Pause" }[st]}</span>`; }
  put(".dv-status", lockFail ? "Screen may sleep. Set Auto-Lock to Never." : m != null ? `Mile ${Math.round(m)} of ${Math.round(E.g.miles)}` : navigator.onLine ? "" : "No signal. That's fine.");
  put(".dv-pass", passenger ? "Back to driver mode" : "I'm the passenger");
  if (m != null) { drawScene((E.g.scenes.filter(s => s[0] <= m).pop() || E.g.scenes[0])[1]); ui.style.setProperty("--go", (m / E.g.miles).toFixed(3)); }
}

/* ---------- buttons ---------- */
document.addEventListener("click", e => {
  const b = e.target.closest("#sheet [data-trip], #tripsBtn, #results [data-trip]"); if (!b) return;
  if (b.id === "tripsBtn") { tick(); G ? openTrip(G.id) : openTrips(); return; }
  const a = b.dataset.trip, v = b.dataset.v;
  if (a === "open") openTrip(v, !!b.closest("#sheet"));
  else if (a === "list") openTrips(true);
  else if (a === "map") { closeSheet(); fitTrip(G.line, 150); }
  else if (a === "start") startTrip(v, false);
  else if (a === "restart") startTrip(v, true);
  else if (a === "save") saveTrip(v);
  else if (a === "show") { view.show = v; $(".trip-seg").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); drawList(); tick(); }
  else if (a === "play") playRow(v);
  else if (a === "track") openTrack(v);
  else if (a === "detour") openDetour(v);
  else if (a === "new") window.CM.askClaude("Make a Camp Map road trip from [start] to [end]. Follow trips/HOWTO.md in my GitHub repo Feirzen/camp-map.");
});
window.CM.onBack = () => { if ($("#tripList")) { drawList(); savedState(G); } };
function fromHash() { const m = /^#trip=([\w-]+)/.exec(location.hash); if (m) openTrip(m[1]); }
addEventListener("hashchange", fromHash);
window.CM.trips = { open: openTrips, openTrip, start: startTrip, engine: () => E, audio: A, list: () => index };
// if the phone closed the app in the middle of a drive, come back to that trip with "Pick up at mile ..." ready
loadIndex().catch(() => {}).then(() => { const run = LS.get("trip-run", null); if (location.hash) fromHash(); else if (run?.live && fresh(run)) openTrip(run.id); });
})();
