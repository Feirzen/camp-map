#!/usr/bin/env node
/* Step 4 of a trip: drives it with pretend GPS, many ways, through the same engine the app uses, and fails loudly if anything is off.
   Run: node tools/trips/check.mjs <trip id>   (add --show to see the running order) */
import { readFileSync, existsSync, statSync } from "node:fs";
import { createRequire } from "node:module";
const { TripEngine } = createRequire(import.meta.url)("../../trip-engine.js");
const id = process.argv[2], dir = new URL(`../../trips/${id}/`, import.meta.url);
const g = JSON.parse(readFileSync(new URL("guide.json", dir))), geo = new TripEngine(g, {});
const turns = g.tracks.filter(t => t.kind === "turn"), auto = g.tracks.filter(t => !t.manual);
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log("  FAIL", m); } };
const at = mile => { const c = geo.cum; let i = c.findIndex(x => x >= mile); if (i < 1) i = mile <= 0 ? 1 : c.length - 1; const u = Math.max(0, Math.min(1, (mile - c[i - 1]) / (c[i] - c[i - 1] || 1))), a = g.line[i - 1], b = g.line[i]; return [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])]; };
const mph = mile => (g.speeds.filter(s => s[0] <= mile).pop() || [0, 60])[1];
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;

/* A pretend car and a pretend speaker. plan(car) may move the car itself and return true. */
function drive({ from = 0, to = g.miles, pace = 1, noise = 0, plan, every = 1, saved, restartAt } = {}) {
  const log = []; let now = null, clock = 0, mile = from, eng, overlap = 0;
  const host = {
    play(t, s) { if (now) overlap++; now = { t, left: t.secs - s, at: s }; log.push({ id: t.id, t, mile: +mile.toFixed(2), from: s, clock }); },
    stop() { const s = now ? now.at : 0; log.push({ stop: now?.t.id, mile, clock }); now = null; return s; }
  };
  eng = new TripEngine(g, host); eng.reset(saved);
  const intro = g.tracks.find(t => t.kind === "intro"); if (from === 0 && intro && !saved) eng.begin(intro, 0);
  const car = { get mile() { return mile; }, set mile(v) { mile = v; }, get clock() { return clock; }, pos: null, eng, log };
  const dirn = to >= from ? 1 : -1;
  while (dirn > 0 ? mile < to : mile > to) {
    clock++; if (clock > 60 * 3600) throw new Error("the car never arrived");
    car.pos = null; car.skipFix = false;
    if (!plan?.(car)) mile += dirn * mph(mile) * pace / 3600;
    if (now) { now.left--; now.at++; if (now.left <= 0) { const d = now; now = null; log.push({ end: d.t.id, mile, clock }); eng.ended(); } }
    if (!car.skipFix && clock % every === 0) { const p = car.pos || at(mile); eng.fix({ lon: p[0] + rnd() * noise / 42000, lat: p[1] + rnd() * noise / 55000, acc: 8 + noise, t: clock * 1000 }); }
  }
  for (let i = 0; i < 400 && now; i++) { now.left--; if (now.left <= 0) { now = null; eng.ended(); } }
  const plays = log.filter(x => x.id && !x.from), ids = plays.map(x => x.id);
  return { log, plays, ids, overlap, eng };
}
function basics(name, r, { all = true, skip = [] } = {}) {
  const before = fails, real = r.ids.filter(x => x !== "off-track");
  ok(r.overlap === 0, "two clips at once");
  ok(new Set(real).size === real.length, "played twice: " + real.filter((x, i) => real.indexOf(x) !== i));
  const order = real.map(x => auto.findIndex(t => t.id === x)); ok(order.every((x, i) => !i || x > order[i - 1]), "out of order: " + real.filter((x, i) => i && order[i] < order[i - 1]));
  if (all) { const miss = auto.filter(t => !real.includes(t.id) && !skip.includes(t.id)).map(t => t.id); ok(!miss.length, "never played: " + miss.join(", ")); }
  for (const p of r.plays) if (p.id !== "off-track" && p.t.kind !== "intro") ok(p.mile >= p.t.start - 0.3 && p.mile <= p.t.until + 0.3, `${p.id} played at mile ${p.mile}, meant for ${p.t.start} to ${p.t.until}`);
  console.log(fails === before ? "  ok  " : "  ^^^ ", name, `(${real.length} tracks)`);
  return r;
}

console.log(`${g.name}: ${auto.length} tracks, ${g.miles} miles`);
/* the files themselves */
for (const t of [...g.tracks, g.offTrack]) { const f = new URL("audio/" + t.file, dir); ok(existsSync(f) && statSync(f).size === t.bytes && t.secs > 1, `recording missing for ${t.id}`); }
for (const t of g.tracks) { ok(!/[\u2013\u2014]/.test(t.text + t.title), `${t.id} has a long dash`); ok(t.sources.every(s => /^https?:\/\//.test(s.url)), `${t.id} has a bad source link`); if (t.legend) ok(/legend|story|stories|folklore|tale|goes|claim|reported|told/i.test(t.text), `${t.id} is a legend but never says so out loud`); }
for (const t of turns) ok(t.mile - t.start >= 1 && t.secs < 30, `${t.id}: a turn heads-up should be short and start at least a mile early`);

const normal = basics("normal drive", drive());
if (process.argv.includes("--show")) { let e = 0; for (const p of normal.plays) { console.log(`   ${String(p.mile).padStart(6)}  ${Math.floor(p.clock / 3600)}:${String(Math.floor(p.clock / 60) % 60).padStart(2, "0")}  quiet ${String(Math.max(0, Math.round((p.clock - e) / 60))).padStart(2)} min  ${p.t.kind.padEnd(8)} ${p.id} (${Math.round(p.t.secs)}s)`); e = p.clock + p.t.secs; } }
for (const t of turns) { const p = normal.plays.find(x => x.id === t.id), end = p && p.mile + t.secs * mph(p.mile) / 3600; ok(end < t.mile - 0.4, `${t.id} finishes too close to the turn`); }
basics("slow day, 30% under", drive({ pace: 0.7 }));
basics("quick day, 12% over", drive({ pace: 1.12 }));
basics("shaky GPS, one reading every 3 seconds", drive({ noise: 60, every: 3 }));

/* miss each turn: sail past, go 3 miles the wrong way, come back */
for (const t of turns) {
  let phase = 0, out = 0, spot, head;
  const r = drive({ plan: c => {
    if (phase === 0 && c.mile >= t.mile) { phase = 1; spot = at(t.mile); const b = at(t.mile - 0.5); const k = Math.cos(spot[1] / 57.3), x = (spot[0] - b[0]) * k, y = spot[1] - b[1], n = Math.hypot(x, y); head = [x / n / k, y / n]; const a = at(t.mile + 2), s = (a[0] - spot[0]) * k * y - (a[1] - spot[1]) * x; const th = s > 0 ? 0.6 : -0.6; head = [(x * Math.cos(th) - y * Math.sin(th)) / n / k, (x * Math.sin(th) + y * Math.cos(th)) / n]; }
    if (phase === 1 || phase === 2) { out += (phase === 1 ? 1 : -1) * 60 / 3600; if (out >= 3) phase = 2; if (out <= 0 && phase === 2) { phase = 3; c.mile = t.mile; } const d = Math.max(0, out) * 1609.344 / 111320; c.pos = [spot[0] + head[0] * d, spot[1] + head[1] * d]; return true; }
  } });
  basics(`missed turn: ${t.title}`, r, { all: false });
  ok(r.ids.filter(x => x === "off-track").length === 1, `${t.id}: should say "missed the turn" exactly once, said it ${r.ids.filter(x => x === "off-track").length} times`);
  const lost = auto.filter(x => x.start > t.mile + 1 && !r.ids.includes(x.id)); ok(!lost.length, "lost after the missed turn: " + lost.map(x => x.id));
}
/* leave for every stop, wander 25 minutes, come back */
for (const d of g.detours) {
  let wait = 0, done = false;
  const r = drive({ plan: c => { if (!done && c.mile >= d.mile) { if (++wait > 1500) { done = true; return; } const p = at(d.mile), f = Math.min(1, wait / 400, (1500 - wait) / 400); c.pos = [p[0] + (d.lon - p[0]) * f, p[1] + (d.lat - p[1]) * f]; return true; } } });
  const b = fails; basics(`stop: ${d.name}`, r, { all: false });
  const lost = auto.filter(x => x.start > d.mile + 0.5 && !r.ids.includes(x.id)); ok(!lost.length, `after ${d.id}, never played: ` + lost.map(x => x.id));
  ok(!r.ids.includes("off-track") || turns.some(t => Math.abs(t.mile - d.mile) < 2.5), `${d.id}: nagged about a missed turn during a planned stop`);
}
/* GPS vanishes for 12 miles, three times; a phone that was locked looks the same */
basics("GPS drops out for 12 miles, three times", drive({ plan: c => { c.skipFix = [[40, 52], [105, 117], [180, 192]].some(([a, b]) => c.mile > a && c.mile < b); } }), { all: false });
/* start halfway, and pick back up after the app was closed */
const mid = basics("start halfway", drive({ from: g.miles / 2 }), { all: false }); ok(!mid.plays.some(p => p.t.mile < g.miles / 2 - 4), "played something from behind the car");
const first = drive({ to: 90 }); const rest = drive({ from: 88, saved: JSON.parse(JSON.stringify(first.eng.save())) }); basics("app closed and reopened", rest, { all: false }); ok(!rest.ids.some(x => first.ids.includes(x)), "repeated after reopening");
/* driving home the other way should stay quiet: the stories say left and right for the way there */
const home = drive({ from: g.miles - 1, to: 1 }); ok(home.ids.length === 0, "talked while driving the trip backwards: " + home.ids); console.log("  ok   driving it backwards stays quiet");
/* the Play button */
{ const log = []; let cur = null, over = 0; const e = new TripEngine(g, { play: t => { if (cur) over++; cur = t; log.push(t.id); }, stop: () => { cur = null; return 3; } }); for (const t of g.tracks) e.manual(t.id); ok(log.length === g.tracks.length && !over, "Play button"); console.log("  ok   every Play button works with no GPS at all"); }
console.log(fails ? `\n${fails} problem${fails > 1 ? "s" : ""}. Not ready.` : "\nAll good. Ready to drive.");
process.exit(fails ? 1 : 0);
