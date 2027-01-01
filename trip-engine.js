/* Camp Map trip engine: decides what plays and when, from GPS alone.
   No screens, no sound, no clock of its own, so tools/trips/check.mjs can drive a whole trip through it in a second.

   const eng = new TripEngine(guide, host)
   host.play(track, fromSeconds)  start this clip (stop any other first)
   host.stop() -> seconds         stop the clip and say how far it got
   host.changed()                 something on screen may need a redraw

   Feed it eng.fix({lat, lon, acc, t}) for every GPS reading (t in ms), eng.ended() when a clip finishes.

   The rules, in order:
   1. One clip at a time. A turn heads-up may interrupt a story, which then picks up where it stopped.
   2. A clip plays by itself once, when the car is between its `start` and `until` miles and moving toward the end.
   3. A story waits if a turn heads-up is due before it would finish, unless waiting means losing it.
   4. Off the route everything goes quiet. Back on it, the trip carries on from wherever the car is.
   5. Anything driven past stays quiet. It can still be played by hand. */
(function (root) {
"use strict";
const MI = 1609.344, RAD = Math.PI / 180;
const OFF_M = 450, ON_M = 220;        // leave the route past 450 m, rejoin within 220 m
const OFF_FIXES = 4, BAD_ACC = 250;   // four far readings in a row; ignore readings vaguer than 250 m

class TripEngine {
  constructor(guide, host) {
    this.g = guide; this.host = host;
    this.tracks = guide.tracks; this.byId = Object.fromEntries(guide.tracks.map(t => [t.id, t]));
    const L = guide.line; this.k = Math.cos(L[Math.floor(L.length / 2)][1] * RAD);
    this.cum = [0];
    for (let i = 1; i < L.length; i++) this.cum.push(this.cum[i - 1] + this.dist(L[i - 1], L[i]) / MI);
    this.scale = guide.miles / this.cum[this.cum.length - 1];
    this.cum = this.cum.map(x => x * this.scale);
    this.reset();
  }
  reset(saved) {
    this.done = new Set(saved?.done || []);
    this.mile = saved?.mile ?? null; this.ref = null; this.dir = 0; this.speed = 0;
    this.off = false; this.farCount = 0; this.awayM = null; this.leftAt = null; this.missed = null; this.toldOff = false;
    this.playing = null; this.held = null; this.paused = false; this.last = null; this.arrived = false;
  }
  save() { return { done: [...this.done], mile: this.mile }; }

  dist(a, b) { const k = this.k || Math.cos(a[1] * RAD); const x = (b[0] - a[0]) * RAD * k, y = (b[1] - a[1]) * RAD; return Math.sqrt(x * x + y * y) * 6371000; }
  // closest point on the road line, between two mile marks
  project(lon, lat, from = -1, to = 1e9) {
    const L = this.g.line, c = this.cum, k = this.k; let best = { m: Infinity, mile: 0 };
    for (let i = 1; i < L.length; i++) {
      if (c[i] < from) continue; if (c[i - 1] > to) break;
      const ax = (L[i - 1][0] - lon) * k, ay = L[i - 1][1] - lat, bx = (L[i][0] - lon) * k, by = L[i][1] - lat;
      const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
      const u = len ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len)) : 0;
      const px = ax + u * dx, py = ay + u * dy, m = Math.sqrt(px * px + py * py) * RAD * 6371000;
      if (m < best.m) best = { m, mile: c[i - 1] + u * (c[i] - c[i - 1]) };
    }
    return best;
  }

  fix(f) {
    if (!(isFinite(f.lat) && isFinite(f.lon)) || f.acc > BAD_ACC) return;
    const dt = this.last ? (f.t - this.last.t) / 1000 : 0;
    if (this.last && dt < 0) return;
    if (dt > 0.4) {
      const v = this.dist([this.last.lon, this.last.lat], [f.lon, f.lat]) / dt * 2.23694;
      this.speed = dt > 20 ? v : this.speed * 0.6 + v * 0.4;
    }
    // look near where the car was first; only search the whole road if that fails
    let p = null;
    if (this.mile != null && this.last && !this.off) {
      const room = 1 + dt / 3600 * 110;
      p = this.project(f.lon, f.lat, this.mile - room, this.mile + room);
    }
    if (!p || p.m > ON_M) { const q = this.project(f.lon, f.lat); if (!p || q.m < p.m) p = q; }
    this.last = f; this.awayM = p.m;

    if (!this.off) {
      if (p.m > OFF_M) {
        if (++this.farCount >= OFF_FIXES) this.goOff(f);
        this.host.changed?.(); return;
      }
      this.farCount = 0;
    } else {
      if (p.m > ON_M) { this.maybeTell(f); this.host.changed?.(); return; }
      this.off = false; this.farCount = 0; this.missed = null; this.ref = null; this.dir = 0;
      this.mile = p.mile;
    }
    this.mile = p.mile;
    if (this.ref == null) this.ref = p.mile;
    else if (Math.abs(p.mile - this.ref) >= 0.08) { this.dir = p.mile > this.ref ? 1 : -1; this.ref = p.mile; }
    if (this.mile >= this.g.miles - 0.3) this.arrived = true;
    this.pump(); this.host.changed?.();
  }

  goOff(f) {
    this.off = true; this.leftAt = { mile: this.mile, t: f.t };
    this.missed = this.tracks.find(t => t.kind === "turn" && this.mile >= t.mile - 0.4 && this.mile <= t.mile + 2) || null;
    this.toldOff = false; this.maybeTell(f);
  }
  // Say it once, and only for a missed turn. Leaving anywhere else is probably gas, food or a detour.
  maybeTell(f) {
    if (this.toldOff || !this.missed || this.paused || !this.g.offTrack) return;
    if (this.playing?.kind === "turn") return;
    this.toldOff = true;
    if (this.playing) this.held = { track: this.playing, at: this.host.stop() };
    this.begin(this.g.offTrack, 0);
  }

  status(t) {
    if (this.playing === t) return "playing";
    if (this.done.has(t.id)) return "played";
    if (this.mile != null && this.mile > t.until) return "passed";
    return "ahead";
  }
  due(t) { return !this.done.has(t.id) && !t.manual && this.mile >= t.start && this.mile <= t.until; }
  secsTo(mile) { return (mile - this.mile) / Math.max(this.speed, 20) * 3600; }

  pump() {
    if (this.off || this.paused || this.mile == null || this.dir < 1) return;
    const turn = this.tracks.find(t => t.kind === "turn" && this.due(t));
    if (turn) {
      if (this.playing?.kind === "turn") return;
      if (this.playing) this.held = { track: this.playing, at: this.host.stop() };
      return this.begin(turn, 0);
    }
    if (this.playing) return;
    if (this.held) { const h = this.held; this.held = null; return this.begin(h.track, Math.max(0, h.at - 1.5)); }
    for (const t of this.tracks) {
      if (t.kind === "turn" || !this.due(t)) continue;
      const nextTurn = this.tracks.find(x => x.kind === "turn" && !this.done.has(x.id) && x.start > this.mile);
      if (nextTurn && this.secsTo(nextTurn.start) < t.secs + 3 && t.until > nextTurn.start + 0.3) continue; // room to wait
      return this.begin(t, 0);
    }
  }
  begin(t, from) { this.playing = t; this.done.add(t.id); this.host.play(t, from); this.host.changed?.(); }
  // a clip finished (or could not play)
  ended() {
    this.playing = null;
    if (this.held && (this.off || this.dir < 1)) { const h = this.held; this.held = null; this.begin(h.track, Math.max(0, h.at - 1.5)); return; }
    this.pump(); this.host.changed?.();
  }
  // the Play button: always works, GPS or not
  manual(id) {
    const t = this.byId[id]; if (!t) return;
    if (this.playing) this.host.stop();
    this.held = null; this.paused = false; this.begin(t, 0);
  }
  skip() { if (this.playing) { this.host.stop(); this.held = null; this.ended(); } }
  setPaused(p) { this.paused = p; if (!p && !this.playing) this.pump(); this.host.changed?.(); }

  // what's coming: for the driving screen
  nextTurn() { return this.mile == null ? null : this.tracks.find(t => t.kind === "turn" && t.mile > this.mile) || null; }
  nextStory() { return this.mile == null ? null : this.tracks.find(t => t.kind !== "turn" && t.kind !== "quiet" && t.kind !== "heads" && !t.manual && !this.done.has(t.id) && t.start > this.mile) || null; }
  // (half-day side trips stay on the trip's page; nobody decides on a hike at 60 miles an hour)
  nextDetour(within = 8) { return this.mile == null ? null : (this.g.detours || []).find(d => d.mile > this.mile && d.mile - this.mile <= within && d.drive_min + d.visit_min <= 135) || null; }
}
root.TripEngine = TripEngine;
if (typeof module !== "undefined") module.exports = { TripEngine };
})(typeof window !== "undefined" ? window : globalThis);
