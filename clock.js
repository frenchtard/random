// Where in the song we are, worked out from Spotify's reports. Times in seconds, stamps in ms.
(function (root) {
  "use strict";

  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

  // Spotify's position is often stale by a random amount, up to a second and a half, so any one
  // report may say we're earlier in the song than we are, but hardly ever later. While a song
  // plays on undisturbed, the reports that put us furthest along are therefore the ones to trust.
  function create(tick = () => performance.now()) {
    return {
      pos: 0, at: 0, playing: false, length: 0, loop: false, reports: [], unsure: false,
      run: 0, // goes up whenever we have to find our place afresh
      pin: null, // when the song was at zero, if the listener has told us
      log: [], // every report this song, for the timing report
      glide: null, // a correction that what's on screen is still catching up with: { by, from, over }

      now() {
        const t = this.pos + (this.playing ? (tick() - this.at) / 1000 : 0);
        return this.loop ? t % this.length : clamp(t, 0, this.length || Infinity);
      },

      /** The same for what's on screen, where a correction is a slight change of speed for a moment and never a jump. */
      shown() {
        const t = this.now(), g = this.glide, left = g && !this.loop ? 1 - (tick() - g.from) / g.over : 0;
        return left > 0 ? clamp(t + g.by * left, 0, this.length || Infinity) : t;
      },

      /** What to add to a stamp in seconds to get our place in the song. Holds still but for corrections. */
      zero() { return this.pos - this.at / 1000; },

      // `sent` and `got` are when we asked and when the answer came. Spotify doesn't always say where it is: `pos` may be missing.
      sync(pos, sent, got, playing, length, fresh) {
        if (!Number.isFinite(pos)) return this.guess(playing, length, fresh);
        const now = tick(), mid = (sent + got) / 2, seen = this.shown();
        const report = { start: mid / 1000 - pos, slack: (got - sent) / 1000, latest: got / 1000 - pos }; // start: when the song was at zero, and at the very latest
        const told = pos + (playing ? (now - mid) / 1000 : 0), ahead = told - this.now();
        this.unsure = false;
        if (fresh) this.log = [];
        const entry = { pos, start: report.start, slack: report.slack, moved: 0, reset: false, run: 0, best: report.start };
        this.log = [...this.log, entry].slice(-150);
        // A new song, a pause, or a jump too big to be staleness or a slow answer: start over.
        const vague = report.slack / 2 + 0.05;
        if (fresh || !playing || !this.playing || this.loop || ahead > Math.max(0.9, vague) || ahead < -Math.max(2.5, vague)) {
          entry.reset = true;
          this.reports = playing ? [report] : [];
          this.pin = null; entry.run = ++this.run;
          Object.assign(this, { pos: told, at: now, playing, length, loop: false, glide: null });
          return;
        }
        this.reports = [...this.reports, report].slice(-60);
        // Later than we think, several times running: they skipped back a little, or it stalled.
        const est = this.best(), before = this.reports.length, later = (n, by) => this.reports.length > n && this.reports.slice(-n).every((r) => r.start > est + by);
        if (later(3, 0.9) || later(6, 0.6)) { this.reports = this.reports.slice(later(3, 0.9) ? -3 : -6); this.pin = null; this.run++; }
        else this.unsure = report.start > est + 0.9;
        entry.reset = this.reports.length < before; entry.run = this.run;
        if (entry.reset) for (const e of this.log.slice(-this.reports.length)) e.run = this.run;
        // What we know now says more about how stale the earlier ones were, but only since we last started over.
        const best = this.best();
        for (const e of this.log) if (e.run === this.run) e.best = best;
        // Small corrections come in halves, and `shown` glides to them; nobody should see the clock move.
        const here = this.now(), off = now / 1000 - best - here;
        entry.moved = Math.abs(off) > 0.25 ? off : off * 0.5;
        Object.assign(this, { pos: here + entry.moved, at: now, length });
        const by = seen - this.now(), far = Math.abs(by);
        this.glide = far > 0.9 || far < 0.0005 ? null : { by, from: now, over: clamp((far / 0.08) * 1000, 250, 3000) };
      },

      /** Spotify answered, but without a position: carry on from where we think we are. */
      guess(playing, length, fresh) {
        if (!fresh && !this.loop && playing === this.playing) { this.length = length; return; }
        const pos = fresh || this.loop ? 0 : this.now();
        if (fresh) this.log = [];
        this.pin = null; this.run++; this.unsure = false;
        Object.assign(this, { pos, at: tick(), playing, length, loop: false, reports: [], glide: null });
      },

      /** We told Spotify to go to `pos` ourselves, so this is where we are. Earlier reports have nothing to say about it. */
      jump(pos, playing) {
        this.run++;
        Object.assign(this, { pos: Math.max(0, pos), at: tick(), playing, loop: false, reports: [], pin: null, unsure: false, glide: null });
      },

      /** The listener can hear that we're `by` seconds behind. Holds until a pause or a skip. */
      shift(by) {
        this.pos = Math.max(0, this.pos + by);
        this.pin = this.at / 1000 - this.pos;
      },
      /** They take all of that back: `pin` is what it was before. */
      unshift(by, pin) { this.pos = Math.max(0, this.pos - by); this.pin = pin; },

      // The earliest start, near enough: not the very first, in case one report is a fluke.
      best() {
        if (this.pin !== null) return this.pin;
        // A song can't have started later than an answer allows, so a report that says it did was stale, however quick.
        // Only the honest ones say how quick an answer can be.
        const latest = this.reports.map((r) => r.latest).sort((a, b) => a - b)[Math.floor(this.reports.length * 0.12)];
        const quick = Math.min(...this.reports.filter((r) => r.start <= latest).map((r) => r.slack)) + 0.2;
        const starts = this.reports.filter((r) => r.slack <= quick).map((r) => r.start).sort((a, b) => a - b);
        return starts[Math.floor(starts.length * 0.12)];
      },
    };
  }

  const api = { create };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Clock = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
