// Gives a song a plan, the way a music video has one: a few kinds of scene instead of all of them, one idea
// that runs through it, and choruses that each go further than the one before.
(function (root) {
  "use strict";

  const TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, p) => a + (b - a) * p;

  /* ---------- Who's in it ---------- */

  // Draw `n` names, the likely ones first, never one twice.
  function draw(odds, n, roll) {
    const left = { ...odds }, out = [];
    while (out.length < n) {
      const all = Object.entries(left).filter(([, v]) => v > 0), sum = all.reduce((a, [, v]) => a + v, 0);
      if (!all.length) break;
      let r = roll() * sum, name = all[all.length - 1][0];
      for (const [k, v] of all) if ((r -= v) < 0) { name = k; break; }
      out.push(name); delete left[name];
    }
    return out;
  }

  /** Which scenes this song gets. `lines` as [{ chorus, bridge, odds }], odds being what each line would suit.
   *  -> { verse, chorus, bridge }, each a Set of names. What's kept for the chorus or the bridge isn't in a verse.
   *  `star` always gets a part, as long as some line suits it: it's the genre's own scene, and there's no mistaking the genre with it on. */
  function cast(lines, roll, star) {
    const sum = (list) => { const all = {}; for (const l of list) { const total = Object.values(l.odds).reduce((a, b) => a + b, 0) || 1; for (const k in l.odds) all[k] = (all[k] || 0) + l.odds[k] / total; } return all; };
    const without = (odds, ...sets) => Object.fromEntries(Object.entries(odds).filter(([k]) => !sets.some((s) => s.has(k))));
    const chorus = lines.filter((l) => l.chorus), bridge = lines.filter((l) => l.bridge && !l.chorus), verse = lines.filter((l) => !l.chorus && !l.bridge);
    // A long, wordy song needs a few more to live on.
    const front = (list, n) => { const odds = sum(list), names = draw(odds, n, roll); if (n && star && odds[star] > 0 && !names.includes(star)) { if (names.length >= n) names.pop(); names.unshift(star); } return new Set(names); };
    const big = front(chorus, chorus.length && clamp(Math.round(3 + chorus.length / 12), 3, 5));
    const many = clamp(Math.round(3.6 + verse.length / 12), 4, 9), plain = big.size ? new Set(draw(without(sum(verse), big), many, roll)) : front(verse, many);
    return { chorus: big, verse: plain, bridge: new Set(draw(without(sum(bridge), big, plain), bridge.length && clamp(Math.round(1.6 + bridge.length / 9), 2, 5), roll)) };
  }

  /** Narrow what a line would suit down to its part's scenes, or to anything already in the song, or give up and allow it all. */
  function pick(odds, cast, line) {
    const own = line.chorus ? cast.chorus : line.bridge ? cast.bridge : cast.verse, whole = Object.values(odds).reduce((a, b) => a + b, 0);
    for (const ok of [(k) => own.has(k), (k) => cast.verse.has(k) || cast.chorus.has(k)]) {
      const kept = Object.fromEntries(Object.entries(odds).filter(([k]) => ok(k))), sum = Object.values(kept).reduce((a, b) => a + b, 0);
      // Within the cast everybody gets a go, not just whoever suits the most lines.
      if (sum > Math.min(0.4, whole * 0.1)) return Object.fromEntries(Object.entries(kept).map(([k, v]) => [k, v ** 0.6]));
    }
    return odds;
  }

  /** Which lines a vibe acts out by itself (scenes/manners.js), in runs that are laid out as one piece. The rest belong to the genre.
   *  `lines` as [{ start, end, chorus, bridge, opens, ok }]. -> Map of line to { k: how far into the run, lines: everyone in it } */
  function runs(lines, { most = 3, close = 2.2 } = {}) {
    const out = new Map(); let mine = true;
    for (let i = 0; i < lines.length;) {
      // A part of the song: nobody breaks off for long, and it's all verse or all chorus.
      let to = i + 1; while (to < lines.length && !lines[to].chorus === !lines[i].chorus && !lines[to].bridge === !lines[i].bridge && !lines[to].opens && lines[to].start - lines[to - 1].end < 3.5) to++;
      if (lines[i].chorus) mine = true;
      while (i < to) {
        if (!mine) { const from = i++; while (i < to && i - from < 2) i++; mine = true; continue; }
        if (!lines[i].ok) { i++; continue; }
        const run = [i++]; while (i < to && run.length < most && lines[i].ok && lines[i].start - lines[i - 1].end < close) run.push(i++);
        run.forEach((n, k) => out.set(n, { k, lines: run })); mine = false;
      }
    }
    return out;
  }

  /* ---------- How it builds ---------- */

  /** How far the song goes at each point, from the parts Shape found. `at(t)` is 0 for nothing at all, about 0.2 in a verse, and 1 in the last chorus. */
  function climb(parts, duration = 0) {
    const all = parts.filter((p) => p.chorus).length, steps = [];
    let nth = 0;
    for (const p of parts) {
      if (p.chorus) nth++;
      const to = p.chorus ? (all > 1 ? lerp(0.62, 1, (nth - 1) / (all - 1)) : 0.9) : p.kind === "bridge" ? 0 : 0.16 + 0.05 * nth;
      const before = steps[steps.length - 1];
      if (before && before.chorus === p.chorus && before.kind === p.kind && p.from - before.end < 8) { before.end = p.to; continue; }
      steps.push({ from: p.from - 0.12, end: p.to, to, chorus: p.chorus, kind: p.kind, nth });
    }
    // With no chorus to wait for, it simply grows, all the way through.
    const whole = Math.max(duration, ...parts.map((p) => p.to)), goal = (s, t) => (all || s.kind === "bridge" ? s.to : lerp(0.15, 0.75, clamp(Math.min(t, s.end) / whole)));
    // It arrives with a little too much enthusiasm, and settles.
    const settle = (u) => (u <= 0 ? 0 : 1 - Math.exp(-u * 5.5) * Math.cos(u * 7));
    return {
      all,
      at(t) {
        let v = 0.1, last = 0.1;
        for (const s of steps) { if (t < s.from) break; const to = goal(s, t); v = last + (to - last) * settle(s.chorus ? t - s.from : (t - s.from) * 0.6); last = goal(s, 1e9); }
        return Math.max(0, v);
      },
      /** 0 outside choruses; then up to 1 for the last one. */
      rise(t) { let s = null; for (const x of steps) if (t >= x.from) s = x; return s && s.chorus ? (all > 1 ? lerp(0.45, 1, (s.nth - 1) / (all - 1)) : 0.9) : 0; },
    };
  }

  /* ---------- What runs through it ---------- */

  // One shape or word, somewhere in the picture from the first line to the last, whatever scene is on.
  // Each is drawn from the song's clock, not the scene's, so it carries straight on through a cut.
  //   v  how big a part it plays (see climb), k  how hard a word has just landed, u  how far through the song we are
  const THREADS = {
    // Crosses the sky as the song goes by, and comes down to meet every chorus.
    sun(g, { W, H, m, one, two }, t, v, k, u, side) {
      const in_ = clamp((v - 0.2) / 0.45), x = lerp(W * (side > 0 ? 0.1 + 0.8 * u : 0.9 - 0.8 * u), W / 2, in_), y = lerp(H * (0.3 - 0.2 * Math.sin(u * Math.PI)), H / 2, in_), R = m * (0.07 + 0.56 * v) * (1 + 0.05 * k + 0.012 * Math.sin(t * 1.1));
      const D = Math.hypot(W, H), n = Math.round(clamp((v - 0.5) / 0.5) * 3 + 0.3);
      g.strokeStyle = two;
      // Rings leave it one after another, like something struck.
      for (let i = 0; i < n + (n ? 1 : 0); i++) { const p = (i + t * 0.9) / (n + 1) % 1; g.lineWidth = m * 0.085 * (1 - p) * (1 + 0.6 * k); g.beginPath(); g.arc(x, y, Math.min(D, R + (D * 0.55 - R * 0.4) * p), 0, TAU); g.stroke(); }
      g.fillStyle = one; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    },
    // Standing stripes, one at first and then a wall of them.
    bars(g, { W, H, one, two }, t, v, k, u, side) {
      const tall = H > W, L = tall ? H : W, S = tall ? W : H, n = tall ? 9 : 7, step = L / n, first = side > 0 ? 1 : n - 2, in_ = clamp((v - 0.3) / 0.7);
      for (let i = -1; i <= n; i++) {
        const far = Math.abs(i - first) / (n - 1), wide = step * 0.62 * clamp(v * 2.1 - far * 1.25, i === first ? 0.14 : 0) * (1 + 0.16 * k * Math.cos(i * 2.1)), at = (i + 0.5) * step + step * (0.22 * Math.sin(t * 0.31 + i) + 0.55 * in_ * Math.sin(t * 1.7 + i * 0.9));
        if (wide < 1) continue;
        g.fillStyle = (i - first) % 2 ? two : one;
        if (tall) g.fillRect(-W, at - wide / 2, W * 3, wide); else g.fillRect(at - wide / 2, -S, wide, S * 3);
      }
    },
    // A corner of another colour that takes half the frame when it matters.
    split(g, { W, H, one, two }, t, v, k, u, side) {
      const D = Math.hypot(W, H), turn = side * (0.62 + 0.35 * u + 0.05 * Math.sin(t * 0.4) + 0.5 * clamp((v - 0.3) / 0.7) * Math.sin(t * 0.95)) + (side > 0 ? 0 : Math.PI), off = D * lerp(0.46, 0.0, clamp(v * 1.05)) - D * 0.012 * k;
      g.save(); g.translate(W / 2, H / 2); g.rotate(turn); g.fillStyle = two; const edge = D * 0.05 * clamp((v - 0.3) * 1.6) * (1 + k); g.fillRect(off - edge, -D, D * 2, D * 2); g.fillStyle = one; g.fillRect(off, -D, D * 2, D * 2); g.restore();
    },
    // A border, then a corridor of them coming at you.
    frame(g, { W, H, m, one, two }, t, v, k) {
      const n = Math.round(clamp((v - 0.45) / 0.55) * 4), line = m * (0.014 + 0.03 * v) * (1 + 0.5 * k), ring = (p, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.strokeRect(W / 2 - (W / 2) * p, H / 2 - (H / 2) * p, W * p, H * p); };
      for (let i = 0; i < n; i++) { const p = (((i + t * (0.5 + 0.9 * v)) % n) + n) % n / n; ring(0.12 + 1.1 * p ** 1.6, line * (0.35 + 1.5 * p), i % 2 ? two : one); }
      if (!n) ring(0.93 - 0.01 * k, line, one);
    },
    // Arches rising out of the floor.
    arches(g, { W, H, m, one, two }, t, v, k, u, side) {
      const n = 1 + Math.round(v * 5), x = W * (0.5 + side * lerp(0.36, 0, clamp(v * 1.3))), wide = Math.max(W * 0.5, H * 0.62) * (0.2 + 0.85 * v);
      const go = v > 0.45 ? (t * (0.4 + v)) % 2 : 0;
      for (let i = n + (go ? 2 : 0); i > 0; i--) { const r = Math.max(0, (wide * (i - 2 * !!go + go)) / n) * (1 + 0.05 * k * Math.sin(i * 1.9) + 0.012 * Math.sin(t * 1.2 - i * 0.7)); g.fillStyle = i % 2 ? one : two; g.beginPath(); g.arc(x, H * 1.04, r, Math.PI, TAU); g.lineTo(x + r, H * 1.6); g.lineTo(x - r, H * 1.6); g.fill(); }
    },
    // The word the song is named after, too big to fit, and then everywhere.
    name(g, { W, H, one, two, letter }, t, v, k, u, side) {
      const rows = v < 0.4 ? 1 : H > W ? 6 : 4, high = v < 0.4 ? H * 0.42 : (H * 1.06) / rows, wide = letter.w * (high / letter.h) + high * 0.3;
      for (let r = 0; r < rows; r++) {
        const dir = r % 2 ? -side : side, y = v < 0.4 ? H * 0.84 : high * (r + 0.5) - H * 0.03, go = (((t * high * dir * (v < 0.4 ? 0.12 : 0.5)) % wide) + wide) % wide;
        for (let x = go - wide; x < W + wide; x += wide) { g.save(); g.translate(x + wide / 2, y + high * 0.03 * k * dir); letter.draw(g, high * 0.92, r % 2 ? two : one); g.restore(); }
      }
    },
  };

  // Not every shape suits every kind of music. 1 unless given.
  const SUITS = {
    jazz: { sun: 0.5, arches: 0.4, bars: 1.6, split: 1.4 }, heavy: { sun: 0.3, arches: 0, split: 2, name: 1.6 }, punk: { sun: 0, arches: 0, split: 2, name: 1.8 }, groove: { arches: 2, sun: 1.5, split: 0.3, frame: 0.4 },
    retro: { sun: 1.8, arches: 0.6, name: 0.5 }, neon: { frame: 1.8, bars: 1.5, arches: 0.3 }, country: { sun: 1.8, arches: 1.4, frame: 0.5, name: 0.4 }, street: { arches: 0.2, name: 1.8, split: 1.4 }, hyper: { split: 0.6 }, indie: { arches: 1.4, sun: 1.4 },
  };
  /** `named`: whether there's a word fit for the name of the song. */
  const thread = (genre, named, roll) => draw(Object.fromEntries(Object.keys(THREADS).map((k) => [k, k === "name" && !named ? 0 : (SUITS[genre] || {})[k] ?? 1])), 1, roll)[0];

  const api = { cast, pick, runs, climb, thread, THREADS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Director = api;
})(typeof window !== "undefined" ? window : globalThis);
