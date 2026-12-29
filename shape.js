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

  const api = { read, syllables };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Shape = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
