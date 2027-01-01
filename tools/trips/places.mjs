#!/usr/bin/env node
/* Checks where things really are. Reads the "lookup" list in trips/<id>/trip.json (plain place names, or "lat,lon" to ask what is there),
   and writes trips/<id>/places.json with OpenStreetMap's answer for each, plus every numbered exit along the road.
   Use it to get real coordinates instead of guessing. Needs the internet, so the "Build trips" Action runs it. */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const id = process.argv[2], dir = new URL(`../../trips/${id}/`, import.meta.url);
const trip = JSON.parse(readFileSync(new URL("trip.json", dir)));
const out = new URL("places.json", dir);
const old = existsSync(out) ? JSON.parse(readFileSync(out)) : { found: {}, exits: null };
const UA = { headers: { "User-Agent": "camp-map trip builder (github.com/Feirzen/camp-map)" } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const found = {};
for (const q of trip.lookup || []) {
  if (old.found[q]?.length) { found[q] = old.found[q]; continue; }
  const ll = /^(-?[\d.]+),\s*(-?[\d.]+)$/.exec(q);
  const u = ll ? `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=17&lat=${ll[1]}&lon=${ll[2]}`
    : `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&countrycodes=us&q=${encodeURIComponent(q)}`;
  try {
    const j = await (await fetch(u, UA)).json();
    found[q] = [].concat(j).filter(x => x.lat).map(x => ({ lat: +(+x.lat).toFixed(5), lon: +(+x.lon).toFixed(5), type: `${x.category}/${x.type}`, name: x.display_name }));
  } catch (e) { console.warn("lookup failed:", q, e.message); }
  await wait(1100);   // their limit is one a second
}
let exits = old.exits;
const route = JSON.parse(readFileSync(new URL("route.json", dir)));
if (!exits?.list?.length || exits.key !== route.key) {
  const pts = route.line.filter((_, i) => i % Math.ceil(route.line.length / 180) === 0).map(c => `${c[1]},${c[0]}`).join(",");
  const q = `[out:json][timeout:120];(node["highway"="motorway_junction"](around:700,${pts});node["highway"="rest_area"](around:900,${pts});way["highway"~"rest_area|services"](around:900,${pts});node["tourism"~"viewpoint|artwork|museum|attraction"](around:900,${pts});way["tourism"~"viewpoint|museum|attraction"](around:900,${pts});node["historic"](around:900,${pts}););out center tags;`;
  for (const host of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]) {
    try {
      const r = await fetch(host, { method: "POST", body: "data=" + encodeURIComponent(q), headers: { ...UA.headers, "Content-Type": "application/x-www-form-urlencoded" } });
      const j = await r.json();
      exits = { key: route.key, list: j.elements.map(e => ({ lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon, ref: e.tags.ref, name: e.tags.name || e.tags["destination"] || "", type: e.tags.highway || e.tags.tourism || "historic/" + e.tags.historic })).filter(e => e.ref || e.name) };
      break;
    } catch (e) { console.warn(host, e.message); }
  }
}
writeFileSync(out, JSON.stringify({ found, exits }, null, 1) + "\n");
console.log(id, "places:", Object.keys(found).length, "looked up,", exits?.list?.length || 0, "along the road");
