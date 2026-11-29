// Builds the map's base data for the area around Lehi, UT.
// Runs in GitHub Actions (monthly, or by hand). Each dataset is independent:
// if one source fails, the old file is kept and the error is noted in data/meta.json.
import fs from "node:fs/promises";

const BBOX = [-112.6, 39.6, -110.6, 41.0]; // west, south, east, north
const RAW = "data/raw";
const LAND_URL = "https://gis.trustlands.utah.gov/mapping/rest/services/Land_Ownership/FeatureServer/0";
const TRAILS_URL = "https://services1.arcgis.com/99lidPhWCzftIe9K/ArcGIS/rest/services/TrailsAndPathways/FeatureServer/0";
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getJSON(url, opts = {}, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { ...opts, headers: { "User-Agent": "camp-map (personal, github.com/Feirzen/camp-map)", ...(opts.headers || {}) } });
      if (!r.ok) throw new Error(`HTTP ${r.status} for ${url.slice(0, 120)}`);
      return await r.json();
    } catch (e) {
      if (i >= tries) throw e;
      await sleep(3000 * i);
    }
  }
}

// Esri JSON polygon/line to GeoJSON geometry. MapLibre sorts rings by winding, so rings can stay as-is.
function esriGeom(g) {
  if (!g) return null;
  if (g.rings) return { type: "Polygon", coordinates: g.rings };
  if (g.paths) return g.paths.length === 1 ? { type: "LineString", coordinates: g.paths[0] } : { type: "MultiLineString", coordinates: g.paths };
  if (g.x != null) return { type: "Point", coordinates: [g.x, g.y] };
  return null;
}

async function arcgisQuery(url, where, outFields, offset) {
  const p = new URLSearchParams({
    where, outFields, returnGeometry: "true", outSR: "4326", inSR: "4326",
    geometry: BBOX.join(","), geometryType: "esriGeometryEnvelope", spatialRel: "esriSpatialRelIntersects",
    maxAllowableOffset: "0.0002", geometryPrecision: "5",
    resultOffset: String(offset), resultRecordCount: "1000", f: "json"
  });
  const j = await getJSON(`${url}/query?${p}`);
  if (j.error) throw new Error(`ArcGIS error: ${JSON.stringify(j.error).slice(0, 300)}`);
  return j;
}

async function arcgisAll(url, where, outFields) {
  const feats = [];
  for (let offset = 0; offset < 200000; offset += 1000) {
    const j = await arcgisQuery(url, where, outFields, offset);
    for (const f of j.features || []) {
      const geometry = esriGeom(f.geometry);
      if (geometry) feats.push({ type: "Feature", properties: f.attributes || {}, geometry });
    }
    if (!j.exceededTransferLimit && (j.features || []).length < 1000) break;
  }
  return feats;
}

function agencyOf(v) {
  const s = String(v || "").toUpperCase();
  if (!s) return null;
  if (s.includes("PRIVATE")) return null;
  if (s.includes("BLM")) return "BLM";
  if (s.includes("USFS") || s.includes("FOREST")) return "USFS";
  if (s.includes("SITLA") || s.includes("TRUST")) return "SITLA";
  if (s.includes("NPS") || s.includes("PARK SERVICE")) return "NPS";
  if (s === "USP" || s.includes("STATE PARK")) return "USP";
  if (s.includes("UDWR") || s.includes("WILDLIFE")) return "UDWR";
  if (s.includes("TRIBAL") || s.includes("BIA") || s.includes("INDIAN")) return null;
  return "OTHER";
}

async function buildLand() {
  const info = await getJSON(`${LAND_URL}?f=json`);
  const names = (info.fields || []).map(f => f.name);
  const pick = re => names.find(n => re.test(n));
  const adminF = pick(/^admin$/i) || pick(/admin/i) || pick(/^owner$/i) || pick(/owner/i);
  if (!adminF) throw new Error("No admin/owner field. Fields: " + names.join(","));
  let feats;
  try {
    feats = await arcgisAll(LAND_URL, `UPPER(${adminF}) NOT LIKE '%PRIVATE%'`, adminF);
  } catch (e) {
    console.warn("Filtered land query failed, retrying without filter:", e.message);
    feats = await arcgisAll(LAND_URL, "1=1", adminF);
  }
  const out = [];
  for (const f of feats) {
    const a = agencyOf(f.properties[adminF]);
    if (a) out.push({ ...f, properties: { agency: a } });
  }
  await fs.writeFile(`${RAW}/land.geojson`, JSON.stringify({ type: "FeatureCollection", features: out }));
  return { field: adminF, count: out.length };
}

async function buildTrails() {
  const info = await getJSON(`${TRAILS_URL}?f=json`);
  const names = (info.fields || []).map(f => f.name);
  const nameF = names.find(n => /^primaryname$/i.test(n)) || names.find(n => /name/i.test(n));
  const surfF = names.find(n => /surface/i.test(n));
  const fields = [nameF, surfF].filter(Boolean).join(",") || "*";
  const feats = await arcgisAll(TRAILS_URL, "1=1", fields);
  const out = [];
  for (const f of feats) {
    const surf = surfF ? String(f.properties[surfF] || "").toLowerCase() : "";
    if (/paved|concrete|asphalt/.test(surf)) continue; // skip city paths
    out.push({ ...f, properties: { name: nameF ? (f.properties[nameF] || "") : "" } });
  }
  await fs.writeFile(`${RAW}/trails.geojson`, JSON.stringify({ type: "FeatureCollection", features: out }));
  return { count: out.length, nameField: nameF || null };
}

function kindOf(t) {
  if (t.tourism === "camp_site" || t.tourism === "caravan_site") return "campground";
  if (t.natural === "hot_spring") return "hot_spring";
  if (t.natural === "cave_entrance") return "cave";
  if (t.natural === "arch") return "landmark";
  if (t.waterway === "waterfall") return "waterfall";
  if (t.tourism === "viewpoint") return "view";
  if (t.highway === "trailhead") return "trailhead";
  if (t.tourism === "attraction" || t.historic) return "landmark";
  return null;
}

async function buildPOI() {
  const [w, s, e, n] = BBOX;
  const bb = `(${s},${w},${n},${e})`;
  const q = `[out:json][timeout:180];(
    nwr["tourism"~"^(camp_site|caravan_site)$"]${bb};
    nwr["natural"~"^(hot_spring|cave_entrance|arch)$"]${bb};
    nwr["waterway"="waterfall"]${bb};
    node["tourism"="viewpoint"]["name"]${bb};
    nwr["highway"="trailhead"]${bb};
    nwr["tourism"="attraction"]["name"]${bb};
    nwr["historic"~"^(ruins|mine|monument|archaeological_site)$"]["name"]${bb};
  );out center tags;`;
  let j, lastErr;
  for (const url of OVERPASS) {
    try { j = await getJSON(url, { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "Content-Type": "application/x-www-form-urlencoded" } }, 2); break; }
    catch (e) { lastErr = e; }
  }
  if (!j) throw lastErr;
  const out = [];
  for (const el of j.elements || []) {
    const t = el.tags || {};
    const kind = kindOf(t);
    if (!kind) continue;
    if (["private", "no"].includes(t.access)) continue;
    if (kind === "campground" && t.camp_site === "camp_pitch") continue;
    const lon = el.lon ?? el.center?.lon, lat = el.lat ?? el.center?.lat;
    if (lon == null) continue;
    const name = t.name || "";
    if (!name && !["hot_spring", "cave", "waterfall", "campground"].includes(kind)) continue;
    const p = { id: `osm-${el.type[0]}${el.id}`, src: "osm", kind, name };
    if (t.fee) p.fee = t.fee;
    if (t.dog) p.dogs = t.dog;
    if (t.website || t["contact:website"]) p.web = t.website || t["contact:website"];
    if (t.reservation) p.reservation = t.reservation;
    if (t.description) p.desc = String(t.description).slice(0, 240);
    if (t.operator) p.operator = t.operator;
    if (t.opening_hours) p.hours = t.opening_hours;
    if (t.drinking_water) p.water = t.drinking_water;
    out.push({ type: "Feature", properties: p, geometry: { type: "Point", coordinates: [+lon.toFixed(5), +lat.toFixed(5)] } });
  }
  await fs.writeFile("data/poi.geojson", JSON.stringify({ type: "FeatureCollection", features: out }));
  return { count: out.length };
}

await fs.mkdir(RAW, { recursive: true });
let meta = {};
try { meta = JSON.parse(await fs.readFile("data/meta.json", "utf8")); } catch {}
meta.bbox = BBOX;
meta.sources = meta.sources || {};
for (const [name, fn] of [["land", buildLand], ["trails", buildTrails], ["poi", buildPOI]]) {
  try {
    const r = await fn();
    meta.sources[name] = { ok: true, updated: new Date().toISOString(), ...r };
    console.log(name, "ok", r);
  } catch (e) {
    meta.sources[name] = { ...(meta.sources[name] || {}), ok: false, error: String(e.message || e).slice(0, 400), tried: new Date().toISOString() };
    console.error(name, "FAILED", e);
  }
}
await fs.writeFile("data/meta.json", JSON.stringify(meta, null, 2));
