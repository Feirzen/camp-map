#!/usr/bin/env node
/* Step 1 of a trip: turns the waypoints in trips/<id>/trip.json into the real road line.
   Writes trips/<id>/route.json: { line: [[lon, lat], ...], miles, minutes, steps: [turns] }.
   Needs the internet (OSRM's free public router, OpenStreetMap roads).
   Run: node tools/trips/route.mjs <trip id>   (the "Build trips" GitHub Action runs it for you) */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";

const id = process.argv[2], force = process.argv.includes("--force");
const dir = new URL(`../../trips/${id}/`, import.meta.url);
const trip = JSON.parse(readFileSync(new URL("trip.json", dir)));
const key = createHash("sha1").update(JSON.stringify(trip.waypoints)).digest("hex").slice(0, 10);
const out = new URL("route.json", dir);
if (!force && existsSync(out) && JSON.parse(readFileSync(out)).key === key) { console.log(id, "route is up to date"); process.exit(0); }

const pts = trip.waypoints.map(w => `${w.lon},${w.lat}`).join(";");
const url = `https://router.project-osrm.org/route/v1/driving/${pts}?overview=full&geometries=geojson&steps=true`;
let j;
for (let n = 1; ; n++) {
  try {
    const r = await fetch(url, { headers: { "User-Agent": "camp-map trip builder (github.com/Feirzen/camp-map)" } });
    j = await r.json();
    if (j.code === "Ok") break;
    throw new Error(j.message || j.code);
  } catch (e) { if (n === 4) throw e; await new Promise(r => setTimeout(r, n * 5000)); }
}
const R = j.routes[0];
const steps = R.legs.flatMap(l => l.steps).map(s => ({
  type: s.maneuver.type, mod: s.maneuver.modifier, name: s.name, ref: s.ref, exits: s.exits, to: s.destinations,
  lon: s.maneuver.location[0], lat: s.maneuver.location[1], miles: +(s.distance / 1609.344).toFixed(2)
}));
writeFileSync(out, JSON.stringify({ key, miles: +(R.distance / 1609.344).toFixed(1), minutes: Math.round(R.duration / 60), steps,
  line: R.geometry.coordinates.map(c => [+c[0].toFixed(5), +c[1].toFixed(5)]) }) + "\n");
console.log(id, "route:", (R.distance / 1609.344).toFixed(1), "miles,", R.geometry.coordinates.length, "points");
