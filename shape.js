// How a song goes, guessed from its lyrics alone: which parts are big, which are quiet, and where it builds.
// Nobody here has heard the music. What gives it away is what comes back, how fast it's sung, how long notes
// are held, and where the singing stops.
(function (root) {
  "use strict";

  const Lyrics = typeof module !== "undefined" && module.exports ? require("./lyrics.js") : root.Lyrics;
  const REST = 3.5; // this long without words and the music has the floor
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (x) => { const u = clamp(x); return u * u * (3 - 2 * u); };
  const middle = (list) => { const s = [...list].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
  const fold = (s) => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "").trim();
  const first = (l) => (l.words.length ? l.words[0].start : l.start);
  const last = (l) => (l.words.length ? l.words[l.words.length - 1].end : l.end);

  // Roughly how many syllables. Scripts that don't write vowels out get one for every character or two.
  function syllables(text) {
    const latin = text.toLowerCase().replace(/e\b/g, "").match(/[aeiouyà-æè-ïò-öù-ý]+/g);
    if (latin) return latin.length;
    return /[^\p{Script=Latin}\P{L}]/u.test(text) ? Math.max(1, Math.round([...text].length * 0.7)) : 1;
  }

  // Lines that belong together: the same side of a chorus, with no long rest in between.
  function group(lines) {
    const chorus = Lyrics.findChorus(lines), seen = new Map(), parts = [];
    for (const l of lines) seen.set(fold(l.text), (seen.get(fold(l.text)) || 0) + 1);
    lines.forEach((l, i) => {
      const p = parts[parts.length - 1];
      if (p && p.chorus === chorus[i] && first(l) - last(lines[i - 1]) < REST) p.lines.push(l);
      else parts.push({ chorus: chorus[i], lines: [l] });
    });
    // A stray repeated line inside a verse isn't a chorus, nor is one odd line inside a chorus a verse.
    const whole = [];
    for (const p of parts) {
      const q = whole[whole.length - 1], brief = (x) => x.lines.length < 2 && last(x.lines[x.lines.length - 1]) - first(x.lines[0]) < 5;
      const near = q && first(p.lines[0]) - last(q.lines[q.lines.length - 1]) < REST;
      if (near && (p.chorus === q.chorus || (brief(p) && !brief(q)))) q.lines.push(...p.lines);
      else whole.push(p);
    }
    return whole.map((p) => {
      const words = p.lines.flatMap((l) => l.words), sung = Math.max(0.5, p.lines.reduce((s, l) => s + last(l) - first(l), 0));
      return {
        chorus: p.chorus, from: first(p.lines[0]), to: last(p.lines[p.lines.length - 1]), lines: p.lines.length,
        rate: words.reduce((s, w) => s + syllables(w.text), 0) / sung,
        belt: words.reduce((s, w) => s + Math.max(0, w.end - w.start - 0.6), 0) / sung,
        fresh: p.lines.filter((l) => seen.get(fold(l.text)) === 1).length / p.lines.length,
      };
    });
  }

  /** `energy`, 0 to 1, is how intense the recording is as a whole, if that has been measured. */
  /** -> { parts: [{ kind, from, to, energy }], builds: [{ from, to, force }], at(t) }, or null with nothing to go on. Energy runs from 0 to 1. */
  function read(lines, duration = 0, energy = null) {
    const sung = (lines || []).filter((l) => l.words && l.words.length);
    if (sung.length < 4) return null;
    const parts = group(sung), end = Math.max(duration, parts[parts.length - 1].to), choruses = parts.filter((p) => p.chorus).length;
    const rate = middle(parts.map((p) => p.rate)), belt = middle(parts.map((p) => p.belt));
    // A wall of guitars is loud however gently it's sung over.
    const lift = energy === null ? 0 : clamp((energy - 0.6) * 0.45, -0.14, 0.16);
    let nth = 0;
    parts.forEach((p, i) => {
      if (p.chorus) p.nth = ++nth;
      const left = choruses - nth;
      p.kind = p.chorus ? "chorus" : nth >= 2 && p.fresh > 0.5 && left > 0 && left <= 2 ? "bridge" : "verse";
      // Fast singing and long, held notes are both ways of giving it everything.
      const quick = clamp(Math.log2(p.rate / rate) / 0.8, -1, 1), held = clamp((p.belt - belt) / 0.18, -1, 1), effort = Math.max(quick, held);
      const base = p.chorus ? 0.72 + 0.05 * Math.min(3, nth - 1) + (left ? 0 : 0.06) : p.kind === "bridge" ? 0.42 : choruses ? 0.36 + (i ? 0.05 : -0.04) : 0.5;
      p.energy = clamp(base + lift + 0.17 * effort + (choruses ? 0 : 0.12 * (p.from / end - 0.5)), 0.08, 1);
    });

    // The way there: points in time with an energy each, eased between.
    const points = [], put = (t, e) => { const p = points[points.length - 1]; points.push([p ? Math.max(t, p[0] + 0.01) : t, clamp(e)]); }, builds = [];
    const opening = parts[0];
    if (opening.from > REST) { put(0, 0.14); put(opening.from - 0.4, Math.min(opening.energy, 0.4)); }
    parts.forEach((p, i) => {
      const before = parts[i - 1], next = parts[i + 1], rise = before ? p.energy - before.energy : 0, gap = before ? p.from - before.to : p.from;
      if (before && gap >= REST) {
        // The band carries on from where the singer left it, then makes room if something big is coming.
        put(before.to + Math.min(1.5, gap * 0.2), Math.max(before.energy * 0.92, 0.35));
        if (rise > 0.12 || (p.chorus && gap >= 8)) put(p.from - Math.min(4, gap * 0.45), 0.34);
      }
      put(p.from + (rise > 0 ? 0 : 0.6), p.energy);
      // Verses climb a little towards what's coming.
      const climbs = next && next.energy - p.energy > 0.12 && next.from - p.to < REST;
      if (climbs) put(Math.max(p.from + 0.1, p.to - 6), p.energy);
      put(Math.max(p.from + 0.1, p.to), p.energy + (climbs ? 0.4 * (next.energy - p.energy) : 0));
      if (p.chorus && rise > 0.12) {
        const from = gap >= 1 ? Math.max(before.to, p.from - 4) : p.from - Math.min(2.2, (before.to - before.from) / 2);
        builds.push({ from, to: p.from, force: clamp(rise / 0.35) * (gap >= 1 ? 1 : 0.5) });
      }
    });
    const close = parts[parts.length - 1];
    if (end - close.to > REST) { put(close.to + (end - close.to) * 0.4, close.energy * 0.85); put(end, 0.08); }

    function at(t) {
      let lo = 0, hi = points.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (points[m][0] <= t) lo = m + 1; else hi = m; }
      const a = points[lo - 1], b = points[lo];
      if (!a) return points[0][1];
      if (!b) return a[1];
      // A chorus doesn't fade up: it arrives.
      const span = b[0] - a[0], jump = b[1] > a[1] + 0.1 && parts.some((p) => p.chorus && Math.abs(p.from - b[0]) < 0.02);
      return a[1] + (b[1] - a[1]) * (jump ? smooth((t - b[0] + 0.12) / 0.12) : smooth((t - a[0]) / span));
    }
    return { parts, builds, at };
  }

  /* ---------- Somebody drew it instead ---------- */

  const STEP = 0.5; // seconds between points of a drawing
  const EDGE = 1.2; // seconds a drawn stretch takes to run into a guessed one

  /** An energy curve drawn by hand, as far as it goes: one number every half second, or nothing where nobody drew. */
  function sketch(from = []) {
    const dots = [...from];
    let pen = null;
    return {
      dots,
      get empty() { return !dots.some((x) => x != null); },
      /** The pen is at energy `e` at time `t`. It draws a line from where it last was, unless it was lifted or the song skipped. */
      draw(t, e) {
        if (t < 0) return;
        const i = Math.round(t / STEP), go = pen && i >= pen.i && t - pen.t < 1.6;
        for (let k = go ? pen.i + 1 : i; k <= i; k++) dots[k] = go && i > pen.i ? pen.e + ((e - pen.e) * (k - pen.i)) / (i - pen.i) : e;
        dots[i] = e;
        pen = { t, i, e };
      },
      lift() { pen = null; },
      pack: () => JSON.stringify({ v: 1, dots: Array.from(dots, (x) => (x == null ? "." : String.fromCharCode(48 + Math.round(clamp(x) * 60)))).join("") }),
    };
  }
  function unpack(text) {
    try {
      const { v, dots } = JSON.parse(text), list = [...dots].map((c) => (c === "." ? null : (c.charCodeAt(0) - 48) / 60));
      return v === 1 && list.some((x) => x !== null) && list.every((x) => x === null || (x >= 0 && x <= 1)) ? sketch(list) : null;
    } catch { return null; }
  }

  /** `dots` with a straight line of the pen from [t, e] to [t, e], in either direction; `e` null rubs out. */
  function stroke(dots, [t0, e0], [t1, e1]) {
    const out = dots.slice(), a = Math.max(0, Math.round(t0 / STEP)), b = Math.max(0, Math.round(t1 / STEP)), n = Math.abs(b - a);
    for (let k = 0; k <= n; k++) { const i = a + k * Math.sign(b - a); while (out.length < i) out.push(null); out[i] = e1 == null ? null : clamp(n ? e0 + ((e1 - e0) * k) / n : e1); }
    return out;
  }

  /** The guess, with a drawing laid over it. Works with no guess at all. */
  function follow(guess, drawing, lines) {
    const base = guess || { parts: [], builds: [], at: () => 0.5 }, { dots } = drawing, n = dots.length;
    // Hands shake, so each point is evened out with its neighbours.
    const even = Array.from({ length: n }, (_, i) => {
      if (dots[i] == null) return null;
      let sum = 0, weight = 0;
      for (const [k, w] of [[-1, 1], [0, 2], [1, 1]]) if (dots[i + k] != null) { sum += dots[i + k] * w; weight += w; }
      return sum / weight;
    });
    // How far each point is from the nearest one nobody drew, so the ends can be blended.
    const depth = even.map(() => 0);
    for (let i = 0; i < n; i++) depth[i] = even[i] == null ? 0 : (i ? depth[i - 1] : 99) + 1;
    for (let i = n - 1; i >= 0; i--) depth[i] = even[i] == null ? 0 : Math.min(depth[i], (i < n - 1 ? depth[i + 1] : 0) + 1);
    const at = (t) => {
      const x = Math.max(0, t / STEP), i = Math.floor(x), f = x - i, a = even[i], b = even[i + 1], e = base.at(t);
      if (a == null && b == null) return e;
      const own = a == null ? b : b == null ? a : a + (b - a) * f, sure = smooth((((depth[i] || 0) * (1 - f) + (depth[i + 1] || 0) * f) * STEP) / EDGE);
      return e + (own - e) * sure;
    };
    const drawn = (t) => even[Math.round(t / STEP)] != null, rise = (t) => at(t + 1) - at(t - 1.5);
    // A guessed build stays only if the drawing goes up there too, and a leap in the drawing is one nobody guessed.
    const builds = base.builds.filter((b) => !(drawn(b.to - 1) && drawn(b.to + 1)) || rise(b.to) > 0.1).map((b) => (drawn(b.to) ? { ...b, force: clamp(rise(b.to) / 0.4, 0.3, 1) } : b));
    const starts = (lines || []).filter((l) => l.words && l.words.length).map(first);
    for (let i = 3; i < n - 2; i++) {
      const t = i * STEP, up = drawn(t - 1.5) && drawn(t + 1) ? rise(t) : 0;
      if (up < 0.3 || up < rise(t - STEP) || up <= rise(t + STEP)) continue;
      // It most likely belongs to the line that comes in around then.
      const near = starts.reduce((a, s) => (Math.abs(s - t) < Math.abs(a - t) ? s : a), 1e9), to = Math.abs(near - t) < 1.3 ? near : t;
      if (!builds.some((b) => Math.abs(b.to - to) < 6)) builds.push({ from: Math.max(0, to - 2.5), to, force: clamp(up / 0.5) });
    }
    return { parts: base.parts, builds: builds.sort((a, b) => a.to - b.to), at, drawn };
  }

  // How fast the syllables come around a moment, in syllables a second.
  const rateAt = (words, t) => words.reduce((s, w) => { const q = (t - (w.start + w.end) / 2) / 0.45; return Math.abs(q) > 3 ? s : s + syllables(w.text) * Math.exp(-q * q); }, 0) / (0.45 * Math.sqrt(Math.PI));

  /** How quickly this song is usually sung, to tell what's quick for it. */
  function usual(lines) {
    return middle((lines || []).filter((l) => !l.guess).flatMap((l) => (l.words || []).map((w) => rateAt(l.words, (w.start + w.end) / 2))));
  }

  // Somebody who means it louder: written in capitals in a song that isn't, or with an exclamation mark.
  const shouted = (w) => !w.back && (/!/.test(w.text) || (w.text.replace(/[^\p{L}]/gu, "").length > 1 && w.text === w.text.toUpperCase() && w.text !== w.text.toLowerCase()));

  /** What the voice is doing during a few words, for scenery to follow. Everything only depends on the time, so seeking gives the same picture.
   *  hold(t): 0 to 1 as a long note goes on, letting go quickly when it stops. rush(t): 0 to 1 when the words come quicker than usual here.
   *  loud(t): 1 on a shouted word, below 0 on a backing one. flow(t): the time, for endless movement: it hurries with quick words and hangs on held ones. */
  function voice(words, { base = 0, from = 0, still = false, capitals = false } = {}) {
    if (still || !words.length) return { hold: () => 0, rush: () => 0, loud: () => 0, flow: (t) => t };
    const timed = words.filter((w) => !w.loose); if (timed.length < words.length / 2) base = 0;
    const holds = timed.filter((w) => w.end - w.start > 0.7).map((w) => ({ a: w.start + 0.25, b: w.end, most: clamp((w.end - w.start - 0.35) / 1.1, 0.35, 1), over: Math.min(1.6, w.end - w.start - 0.25) }));
    const accents = words.map((w) => ({ a: w.start, b: Math.max(w.end, w.start + 0.12), v: w.back ? -0.6 : !(capitals && !/!/.test(w.text)) && shouted(w) ? 1 : 0 })).filter((x) => x.v);
    const hold = (t) => { let h = 0; for (const n of holds) if (t > n.a) h = Math.max(h, n.most * smooth((Math.min(t, n.b) - n.a) / n.over) * (t > n.b ? Math.exp(-(t - n.b) / 0.11) : 1)); return h; };
    const loud = (t) => { let v = 0; for (const x of accents) if (t > x.a - 0.04 && t < x.b + 1.5) { const k = x.v * clamp((t - x.a + 0.04) / 0.08) * Math.exp(-Math.max(0, t - x.b) / 0.3); if (Math.abs(k) > Math.abs(v)) v = k; } return v; };
    const rush = (t) => { if (!base) return 0; const r = rateAt(words, t); return smooth((r / base - 1.12) / 0.75) * clamp((r - 2.8) / 1.6); };
    // Added up once, then looked up.
    const step = 0.05, last = words.reduce((m, w) => Math.max(m, w.end), from), n = Math.ceil((last + 2 - from) / step), sum = new Float32Array(n + 1);
    for (let i = 1; i <= n; i++) { const t = from + (i - 0.5) * step; sum[i] = sum[i - 1] + step * (1.3 * rush(t) + 0.5 * Math.max(0, loud(t)) - 0.7 * hold(t)); }
    const flow = (t) => { const x = clamp((t - from) / step, 0, n), i = Math.min(n - 1, Math.floor(x)); return t + sum[i] + (sum[i + 1] - sum[i]) * (x - i); };
    return { hold, rush, loud, flow };
  }

  const api = { read, follow, sketch, stroke, unpack, syllables, usual, voice, STEP };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Shape = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
