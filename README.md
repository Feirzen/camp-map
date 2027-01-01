# Camp Map

A warm, simple map for finding camping spots around Utah: public land colors, free camping, campgrounds, hikes, hot springs, caves, and other cool spots, plus plain-English rules for wherever you tap.

Live at **https://feirzen.github.io/camp-map/** (add it to your home screen in Safari: Share > Add to Home Screen).

## How it works
- **Tap anywhere:** tells you whose land it is and whether you can camp there.
- **Tap a spot:** fees, dogs, Civic road access, water, privacy, season, and notes.
- **Long-press:** drop your own pin with notes (saved on your phone).
- **Layers:** Map, Satellite (USGS), or Topo, and turn groups on or off.
- **Offline:** save a researched area or whatever is on screen, then it works with no signal.
- **Road trips:** tap Trips, pick one, tap Start. Stories play by themselves as you pass each place, with turn heads-ups and optional stops. Save a trip first and it works with no signal.
- **Sparkle button:** sends the spot to Claude for a deep check (fire restrictions, bears, closures, trip reports).

## Where the data comes from
| What | Source | Updates |
|---|---|---|
| Public land | Utah Trust Lands Administration land ownership | Monthly (GitHub Action) |
| Campgrounds, hot springs, caves, waterfalls, trailheads, trails | OpenStreetMap | Monthly |
| Satellite + topo | USGS The National Map (public domain) | Live |
| Base map | OpenFreeMap | Live |
| Road trips (`trips/*`) | Written by Claude with a source on every story. Road line from OSRM and OpenStreetMap. Voice: Kokoro (Apache 2.0) | When you ask |
| Researched areas (`data/areas/*.json`) | Claude, with sources on every spot | When you ask |

To refresh the base data by hand: Actions tab > Refresh map data > Run workflow.


## Road trips
Want a new one? Tell Claude "make a Camp Map trip from A to B." The steps and file format are in [`trips/HOWTO.md`](trips/HOWTO.md).

| File | What it does |
|---|---|
| `trip-engine.js` | Decides what plays and when. No screens or sound, so it can be tested alone |
| `trips.js`, `trips.css` | The Trips list, trip pages, offline saving, and the driving screen |
| `tools/trips/` | Finds the road, measures stops, records the voice, packages the trip, and test-drives it |
| `trips/<id>/trip.json` | The only file you write for a trip. Everything else in the folder is built |
