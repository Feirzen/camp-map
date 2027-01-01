# How to make a road trip

For Claude. When someone says "make a trip from A to B," this is the whole job. You write **one file**, `trips/<id>/trip.json`. A GitHub Action finds the road, measures the stops, records the voice, packages it, and test-drives it. `trips/lehi-moab/trip.json` is the finished example to copy from.

You don't need a computer for this. The GitHub connector is enough.

## The steps
1. **Start a branch** called `trip-<id>` (like `trip-lehi-zion`).
2. **Find the road.** Push a small `trip.json` with just `id`, `waypoints`, and a `lookup` list of every place you might mention. With no tracks yet, the Action saves three files and stops: `route.json` (the road and every turn), `places.json` (real coordinates, plus each exit and rest area on the way) and, once you add stops, `stops.json` (real detour times). Check it's the road you meant. If not, add a waypoint in the middle, right on the road.
3. **Research.** Split the road into stretches of 50 miles or so and give each to a cheaper helper. Rules below.
4. **Write the tracks and stops** into `trip.json`.
5. **Push.** The "Build trips" Action takes 10 to 40 minutes, mostly recording. If it fails, the log says what to fix in plain words, and nothing gets saved.
6. **Read the running order** in the log (it prints mile, time, and minutes of quiet before each track). Fix bunching or long gaps.
7. **Merge to main.** The trip shows up in the app by itself. Update Flag Hub.

## The file
```jsonc
{
 "id": "lehi-moab", "name": "Lehi to Moab", "from": "Lehi", "to": "Moab", "updated": "2027-01-01",
 "summary": "One or two sentences.",
 "minutes": 205,                     // honest drive time with no stops (the free router runs slow)
 "waypoints": [{"name": "...", "lon": -111.848, "lat": 40.388}, ...],   // start, end, and any "go this way" points
 "legs":   [{"mile": 0, "name": "Utah Valley"}, ...],                    // headings in the list
 "scenes": [[0, "valley"], [27, "canyon"], [88, "desert"], [176, "redrock"]],  // the drawing while driving. Only these four exist
 "speeds": [[0, 32], [1, 69], ...],  // from this mile on, normal speed in mph. Used for the pretend drives
 "tracks": [ ... ], "detours": [ ... ], "lookup": ["Thistle, Utah", ...],
 "say": {"Goshen": "Goashen"}        // respell a word the voice gets wrong. Listeners hear it, readers don't see it
}
```

**A track**
```jsonc
{"id": "thistle", "kind": "geology", "title": "The town that drowned",
 "at": [39.9927, -111.4976],         // where the thing is. Or "mile": 35.1 if it's about a stretch of road
 "lead": 4,                          // start this many miles before it
 "room": 1.6,                        // still worth starting for this many miles after that. Then it's skipped, never played late
 "text": "First paragraph.\nSecond paragraph.",
 "sources": [["Utah Geological Survey", "https://..."]],
 "legend": "What's story and what's documented. Required for legends."}
```
Kinds: `intro`, `history`, `geology`, `nature`, `odd`, `legend`, `detour` (talks up a stop), `turn`, `heads` (gas, weather, long gaps), `quiet`, `outro`. Turns also take `"short": "Exit 257B"` for the big card.

**A stop**
```jsonc
{"id": "helper-town", "name": "Helper: Main Street and the railroad museum", "kind": "town",
 "at": [39.683, -110.8563], "why": "One or two sentences.", "visit_min": 45,
 "cost_short": "Free to walk", "cost": "...", "hours": "... with winter hours and closed days",
 "dogs": "yes|leash|no|unknown", "dogs_note": "...", "road": "paved, or what a low car should know",
 "exit": "Exit 232, then into town.", "checked": "Jan 2027", "sources": [["Helper City", "https://..."]]}
```
Kinds: `museum`, `lake`, `view`, `weird`, `hike`, `food`, `town`. Extra driving time and the mile to leave the road are measured for you. Set `"drive_min"` yourself only when the number is silly (the router thinks dirt roads are walking trails).

## Rules for the facts
- Every story has a source somebody **opened**, not a search result. Parks, museums, universities, geological surveys, state history and newspapers first. Wikipedia is a backup.
- Say where sources disagree, or use wording that's true either way ("between seven and nine thousand dollars"). Never average.
- Legends are fine and fun. Use kind `legend`, say so **out loud** in the text, and fill in `legend`.
- Native history: use tribal, museum or university sources, name the nation, present tense for living people.
- Can't confirm hours, a price or a dog rule? Write "unknown" or "call first." Don't guess.
- "On your left" comes from `places.json` and the road line, never from memory.
- The repo is public. No names, no home addresses, no "your house." Start from a main street or landmark.

## Rules for the writing
- Talk like a friend in the passenger seat. Plain words, short sentences, real jokes. No long dashes.
- 20 to 75 seconds each, about 2.7 words a second. One idea per track.
- Write numbers the way you'd say them. Years and exit numbers are handled ("1776", "exit 257 B").
- Heavy story? Give it room. No jokes, and a gap before the next funny one.
- Turns: under 15 seconds, starts 2 or more miles early, says the exit number and the road.
- Leave quiet. Aim for talking less than a fifth of the time, and say so before a long gap.
- Warn about the last gas, long no-signal stretches, and roads a low car shouldn't take.

## How playing works
`trip-engine.js` decides what plays, and its first comment lists the rules. Short version: one clip at a time, once each, only moving forward, turns win, quiet when off the route, never late. `tools/trips/check.mjs` drives each trip about 35 ways: normal, slow, fast, bad GPS, every turn missed, every stop taken, GPS gone for 12 miles, started halfway, closed and reopened, and backwards. All of it has to pass.

Trips run one way, because the words say left and right. For the drive home, make a second trip.

## What an iPhone can and can't do (checked January 2027)
- **Locked or in another app: no location, so no new stories.** Web apps only get GPS while they're on the screen. There's no setting for it. A clip that's already playing may finish.
- **Keeping the screen on works** in Safari from iOS 16.4, and in Home Screen apps from iOS 18.4. It lets go when you leave the app and comes back when you return.
- **Sound needs one tap first.** Start does that. After that, one audio player is reused for everything. If a call or Siri stops it and the phone won't let it restart, a big "Tap to hear it" shows.
- **Save trips inside the Home Screen app**, not a Safari tab. They keep separate storage, and Safari clears sites you haven't opened in about a week of use.
- Not confirmed anywhere, so test on the phone: how Maps voice directions, music apps and Low Power Mode behave alongside it.

Sources: [W3C Geolocation](https://www.w3.org/TR/geolocation/), [WebKit: wake lock in Home Screen apps](https://bugs.webkit.org/show_bug.cgi?id=254545), [WebKit: background audio](https://bugs.webkit.org/show_bug.cgi?id=198277), [WebKit: storage](https://webkit.org/blog/14403/updates-to-storage-policy/).
