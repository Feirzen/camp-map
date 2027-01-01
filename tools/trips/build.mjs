#!/usr/bin/env node
/* Step 3 of a trip: puts trip.json, the road line and the recordings together into the one file the app reads,
   trips/<id>/guide.json, and refreshes trips/index.json. Stops with a plain message if anything is missing.
   Run: node tools/trips/build.mjs <trip id> */
import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
const { TripEngine } = createRequire(import.meta.url)("../../trip-engine.js");
const id = process.argv[2], root = new URL("../../trips/", import.meta.url), dir = new URL(`${id}/`, root);
const J = (u, d) => existsSync(u) ? JSON.parse(readFileSync(u)) : d;
const trip = J(new URL("trip.json", dir)), route = J(new URL("route.json", dir)), audio = J(new URL("audio/index.json", dir), {});
const measured = J(new URL("stops.json", dir), {});
const base = J(new URL("./defaults.json", import.meta.url));
const bad = [], need = (ok, msg) => { if (!ok) bad.push(msg); };
if (!trip || !route) { console.error("Needs trip.json and route.json first"); process.exit(1); }

// trim the road line to points that matter (within about 10 m), so phones have less to chew on
function slim(pts, tol) {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const k = Math.cos(pts[0][1] * Math.PI / 180), todo = [[0, pts.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop(); let far = 0, at = -1; const dx = (pts[b][0] - pts[a][0]) * k, dy = pts[b][1] - pts[a][1], L = dx * dx + dy * dy;
    for (let i = a + 1; i < b; i++) {
      const px = (pts[i][0] - pts[a][0]) * k, py = pts[i][1] - pts[a][1], u = L ? Math.max(0, Math.min(1, (px * dx + py * dy) / L)) : 0;
      const d = Math.hypot(px - u * dx, py - u * dy) * 111320; if (d > far) { far = d; at = i; }
    }
    if (far > tol) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const eng = new TripEngine({ line: route.line, miles: route.miles, tracks: [] }, {});
const mileOf = (x, what) => {
  if (x.mile != null) return x.mile;
  need(x.at, `${what}: needs "at": [lat, lon] or "mile"`); if (!x.at) return 0;
  return eng.project(x.at[1], x.at[0]).mile;
};
const LEAD = { intro: 0, turn: 2, quiet: 0, outro: 0.5, detour: 5 }, ROOM = { intro: 3, turn: 1.3, quiet: 6, outro: 3, detour: 2.5 };
const tracks = trip.tracks.map(t => {
  const what = `track "${t.id}"`, a = audio[t.id];
  need(a, `${what}: no recording yet. Run voice.py`); need(t.title && t.text && t.kind, `${what}: needs title, kind and text`);
  need(["intro", "turn", "quiet", "heads", "outro"].includes(t.kind) || t.sources?.length, `${what}: every story needs at least one source`);
  need(t.kind !== "legend" || t.legend, `${what}: say what is story and what is documented in "legend"`);
  const mile = mileOf(t, what), start = Math.max(0, mile - (t.lead ?? LEAD[t.kind] ?? 1)), until = Math.min(route.miles, Math.max(start + 0.2, start + (t.room ?? ROOM[t.kind] ?? 3)));
  const r = n => +n.toFixed(2);
  return { id: t.id, kind: t.kind, title: t.title, short: t.short, mile: r(mile), start: r(start), until: r(until), lat: t.at?.[0], lon: t.at?.[1],
    ...(a || {}), text: t.text, legend: t.legend, sources: (t.sources || []).map(([title, url]) => ({ title, url })) };
}).sort((a, b) => a.start - b.start);
const detours = (trip.detours || []).map(x => {
  const m = measured[x.id] || {}, d = { ...x, drive_min: x.drive_min ?? m.drive_min, leave_mile: x.leave_mile ?? m.leave_mile, extra_miles: m.extra_miles };
  const what = `stop "${d.id}"`;
  for (const k of ["name", "kind", "why", "exit", "hours", "cost", "cost_short", "dogs", "dogs_note", "road", "checked"]) need(d[k], `${what}: needs "${k}" ("unknown" is a fine answer)`);
  need(d.at && isFinite(d.drive_min) && isFinite(d.visit_min), `${what}: needs "at", "drive_min" and "visit_min"`); need(d.sources?.length, `${what}: needs a source`);
  need(["yes", "leash", "no", "unknown"].includes(d.dogs), `${what}: dogs must be yes, leash, no or unknown`);
  return { ...d, leave_mile: undefined, at: undefined, mile: +mileOf({ mile: d.leave_mile, at: d.at }, what).toFixed(2), lat: d.at?.[0], lon: d.at?.[1], sources: (d.sources || []).map(([title, url]) => ({ title, url })) };
}).sort((a, b) => a.mile - b.mile);
need(new Set([...tracks, ...detours].map(x => x.id)).size === tracks.length + detours.length, "two things share an id");
if (bad.length) { console.error("Not built:\n- " + bad.join("\n- ")); process.exit(1); }
const off = audio["off-track"];
const guide = { id, name: trip.name, from: trip.from, to: trip.to, summary: trip.summary, updated: trip.updated, miles: route.miles, minutes: trip.minutes || route.minutes,
  legs: trip.legs, scenes: trip.scenes, speeds: trip.speeds, line: slim(route.line, 10), tracks, detours,
  offTrack: off && { id: "off-track", kind: "turn", title: "Turn around when it's safe", text: trip.offTrack || base.offTrack, ...off } };
writeFileSync(new URL("guide.json", dir), JSON.stringify(guide) + "\n");
const list = readdirSync(root, { withFileTypes: true }).filter(x => x.isDirectory() && existsSync(new URL(`${x.name}/guide.json`, root))).map(x => {
  const g = J(new URL(`${x.name}/guide.json`, root));
  return { id: g.id, name: g.name, from: g.from, to: g.to, miles: g.miles, minutes: g.minutes, scenes: g.scenes, stories: g.tracks.filter(t => !["turn", "quiet", "heads", "intro", "outro"].includes(t.kind)).length, detours: g.detours.length };
});
writeFileSync(new URL("index.json", root), JSON.stringify(list, null, 1) + "\n");
console.log(id, "built:", tracks.length, "tracks,", detours.length, "stops,", guide.line.length, "road points,", (tracks.reduce((a, t) => a + t.bytes, 0) / 1e6).toFixed(1), "MB of audio");
