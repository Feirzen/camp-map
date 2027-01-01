#!/usr/bin/env node
/* Measures each stop instead of guessing: how many minutes of driving it really adds, and the mile where you leave the road.
   Reads "detours" in trips/<id>/trip.json, writes trips/<id>/stops.json. Needs the internet (OSRM), so the "Build trips" Action runs it. */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
const { TripEngine } = createRequire(import.meta.url)("../../trip-engine.js");
const id = process.argv[2], dir = new URL(`../../trips/${id}/`, import.meta.url), J = f => JSON.parse(readFileSync(new URL(f, dir)));
const trip = J("trip.json"), route = J("route.json"), eng = new TripEngine({ line: route.line, miles: route.miles, tracks: [] }, {});
const out = new URL("stops.json", dir), old = existsSync(out) ? J("stops.json") : {}, res = {};
const A = trip.waypoints[0], Z = trip.waypoints[trip.waypoints.length - 1];
for (const d of trip.detours || []) {
  const key = route.key + "|" + d.at.join(",");
  if (old[d.id]?.key === key) { res[d.id] = old[d.id]; continue; }
  const u = `https://router.project-osrm.org/route/v1/driving/${A.lon},${A.lat};${d.at[1]},${d.at[0]};${Z.lon},${Z.lat}?overview=full&geometries=geojson&steps=true&continue_straight=false`;
  let j; for (let n = 1; n < 4; n++) { try { j = await (await fetch(u, { headers: { "User-Agent": "camp-map trip builder (github.com/Feirzen/camp-map)" } })).json(); if (j.code === "Ok") break; } catch {} await new Promise(r => setTimeout(r, 4000 * n)); }
  if (j?.code !== "Ok") { console.warn("no route to", d.id); continue; }
  const out1 = j.routes[0].legs[0].steps.flatMap(s => s.geometry.coordinates); let leave = null;
  for (const c of out1) { const p = eng.project(c[0], c[1]); if (p.m < 40) leave = p.mile; }
  const end = out1[out1.length - 1];
  res[d.id] = { key, drive_min: Math.max(0, Math.round((j.routes[0].duration / 60 - route.minutes))), extra_miles: +Math.max(0, j.routes[0].distance / 1609.344 - route.miles).toFixed(1), leave_mile: leave == null ? null : +leave.toFixed(2), road_ends_m_away: Math.round(eng.dist(end, [d.at[1], d.at[0]])) };
  console.log(d.id, JSON.stringify(res[d.id])); await new Promise(r => setTimeout(r, 1200));
}
writeFileSync(out, JSON.stringify(res, null, 1) + "\n");
