// Timing a song by tapping along. Keeps track of which word a tap is for, and turns
// the taps into timed lines. Times are in seconds.
(function (root) {
  "use strict";

  const L = typeof module !== "undefined" && module.exports ? require("./lyrics.js") : root.Lyrics;
  const EARLY = 1.5; // a tap this long before a line is due isn't for it
  const HELD = 0.35; // pressing for longer than this says how long the word is sung

  // Taps out of turn mustn't leave a word before the one it follows.
  function inOrder(lines) {
    let before = -1;
    return lines.map((l) => {
      let moved = false;
      const words = l.words.map((w) => {
        const start = Math.max(w.start, before + 0.05);
        before = start;
        if (start === w.start) return w;
        moved = true;
        return { ...w, start, end: Math.max(w.end, start + 0.05) };
      });
      return moved ? { ...l, words, start: words[0].start, end: Math.max(l.end, words[words.length - 1].end) } : l;
    });
  }

  // `lines` as the show uses them. Lines nobody has timed yet have no `start`.
  function create(lines) {
    const taps = lines.map(() => []); // per line, per word: { at, end }
    const order = []; // [line, word] of every tap, for going back
    const before = new Map(); // the taps a line had until the one in `order` that started it again
    const made = new WeakMap(); // which tap a finger is holding, even if the line has been started again since
    let i = 0, j = 0, last = -9, clock = null;
    let place = { run: null, zero: 0 }; // how the song's clock stood last time we looked

    // How far this listener's taps usually fall from the times we had.
    const shift = () => {
      const recent = lines.map((l, k) => (taps[k][0] && l.start != null ? taps[k][0].at - l.start : null)).filter((x) => x !== null).slice(-5).sort((a, b) => a - b);
      return recent.length ? recent[recent.length >> 1] : 0;
    };
    const due = (k) => (taps[k] && taps[k][0] ? taps[k][0].at : lines[k] && lines[k].start != null ? lines[k].start + shift() : Infinity);
    const wordDue = (k, n) => (lines[k] && lines[k].start != null ? lines[k].words[n].start + shift() : Infinity);
    // Too far into a line to start tapping it from its first word.
    const gone = (k, t) => t > due(k) + Math.min(2, 0.6 * (due(k + 1) - due(k)));
    const go = (line, word = 0) => { i = line; j = word; };
    // Every line as it would be saved right now: null for the ones without a time.
    function timed() {
      const start = (k) => (taps[k][0] ? taps[k][0].at : lines[k].start);
      const out = lines.map(() => null);
      let free = 0;
      lines.forEach((l, k) => {
        if (start(k) == null) return;
        let limit = Infinity;
        for (let n = k + 1; n < lines.length; n++) if (start(n) != null) { limit = start(n); break; }
        const t = taps[k], n = t.length;
        if (!n) {
          // Left alone, unless the line before now runs into it.
          const by = Math.max(0, free - l.start);
          out[k] = by ? { ...l, start: l.start + by, end: l.end + by, words: l.words.map((w) => ({ ...w, start: w.start + by, end: w.end + by })) } : l;
          free = by ? l.end + by : 0;
          return;
        }
        const from = t[n - 1].at;
        limit = Math.max(limit, from + 0.2 * (l.words.length - n + 1));
        // Words after the last tap keep the pace they had, squeezed in if there's no room.
        const rest = l.words.slice(n - 1).map((w) => w.text + (w.space ? " " : "")).join("").trim();
        const old = l.start != null ? l.words.slice(n - 1) : L.buildTimeline([{ text: rest, start: 0 }, { text: "", start: Math.min(limit - from, 8) }])[0].words;
        const zero = old[0].start, span = old[old.length - 1].end - zero, pace = Math.min(1, (limit - from) / span);
        const words = l.words.map((w, m) => {
          const guess = old[m - n + 1], at = m < n ? t[m].at : from + (guess.start - zero) * pace;
          const nextAt = m + 1 < n ? t[m + 1].at : m + 1 < l.words.length ? from + (old[m - n + 2].start - zero) * pace : limit;
          const natural = m < n && n > 1 ? at + 0.6 : from + (guess.end - zero) * pace; // a quick tap is a short word
          return { text: w.text, space: w.space, ...((m >= n || n === 1) && !(t[m] && t[m].end) && { loose: true }), start: at, end: Math.max(at + 0.05, Math.min(nextAt, (t[m] && t[m].end) || natural)) };
        });
        const end = words[words.length - 1].end;
        out[k] = { text: l.text, start: words[0].start, end, words, tapped: true };
        free = end;
      });
      return out;
    }
    let kept = null; // what `timed` said, until the next tap
    // When the words of line `k` are sung: [start, end] each, or null if nobody knows. Going by what would be saved, so what lights up is what you get.
    function sung(k, each) {
      const l = (kept || (kept = timed()))[k], n = taps[k] ? taps[k].length : 0, tap = taps[k] && taps[k][n - 1];
      if (!l) return null;
      const times = l.words.map((w) => [w.start, w.end]);
      if (!tap) return times;
      // Tapping every word, a held one goes on until you say so, whatever was expected to come after it.
      const next = times[n], over = each === "word" && next && (tap.down || (k === i && j === n && tap.end > next[0]));
      if (over) { times[n - 1][1] = tap.end ?? Infinity; for (let m = n; m < times.length; m++) times[m] = [Infinity, Infinity]; }
      if (tap.down && (over || !next)) times[n - 1][1] = Infinity;
      return times;
    }

    return {
      each: "word",
      get line() { return i; },
      get word() { return j; },
      get over() { return i >= lines.length; },
      get done() { return taps.filter((t) => t.length).length; },
      /** Seconds until the next line should start, if we know. */
      until: (t) => due(i) - t,

      /** What to light up in line `k`: the last word that has been begun (-1: none), and whether it's still being sung. */
      lit(k, t) {
        const times = sung(k, this.each) || [], word = times.findLastIndex(([from]) => from <= t);
        return { word, on: word >= 0 && t < times[word][1] };
      },
      /** The line being sung: one that's been tapped already, the one to tap, or the one after it if that starts first. -1 if nobody sings. */
      singing(t) {
        for (let k = Math.min(i + 1, lines.length - 1); k >= 0; k--) { const times = sung(k, this.each); if (times && times[0][0] <= t) return t < times[times.length - 1][1] ? k : -1; }
        return -1;
      },

      /**
       * Call often. `run` goes up when the clock finds its place afresh, and `zero` moves a little whenever it corrects
       * itself. The taps it had already timed were out by just as much, so they move along with it.
       */
      settle(run, zero) {
        const by = run === place.run ? zero - place.zero : 0;
        if (Math.abs(by) > 1e-4) {
          for (const line of [...taps, ...before.values()]) for (const tap of line) if (tap && tap.run === run) { tap.at += by; if (tap.end !== null) tap.end += by; }
          last += by;
          kept = null;
        }
        if (by || run !== place.run) place = { run, zero };
      },

      /** Call often with the time in the song: follows skips, and moves on from lines that went by untapped. */
      follow(t) {
        const jumped = clock === null || t < clock - 1 || t > clock + 2;
        clock = t;
        if (jumped) {
          // The next line due after here, or the first that has no time yet,
          // unless one has only just begun and still needs doing.
          let k = lines.findIndex((_, n) => due(n) > t);
          if (k < 0) k = lines.length;
          if (k && !gone(k - 1, t) && !taps[k - 1].length && !lines[k - 1].tapped) k--;
          go(k);
          last = -9;
          return;
        }
        if (t - last < 0.7) return;
        while (i < lines.length - 1) {
          if (!(j === 0 ? gone(i, t) : t > due(i + 1) + 0.3)) break;
          go(i + 1);
        }
      },

      /** Is the next line still too far off to tap? */
      waiting: (t) => i < lines.length && j === 0 && due(i) !== Infinity && due(i) - t > EARLY,

      /** A tap at `t`. Returns which word it was for, or null. */
      press(t) {
        if (i >= lines.length || this.waiting(t)) return null;
        // Lost count? The line starting right now is a better match than a leftover word.
        const mine = Math.abs(t - (this.each === "line" ? due(i) : wordDue(i, j))), next = i + 1 < lines.length ? Math.abs(t - due(i + 1)) : Infinity;
        if (next < 0.4 && next + 0.15 < mine) go(i + 1);
        // One stray tap long before a line, and now the line itself: start it again.
        else if (j === 1 && taps[i].length === 1 && lines[i].start - taps[i][0].at > 0.8 && Math.abs(t - lines[i].start) < 0.4) j = 0;
        const spot = [i, j];
        // Tapping a line again replaces it, until that's taken back.
        if (j === 0 && taps[i].length) { before.set(spot, taps[i]); taps[i] = []; }
        made.set(spot, (taps[i][j] = { at: t, end: null, down: true, run: place.run }));
        order.push(spot);
        last = t;
        kept = null;
        if (this.each === "line" || j === lines[i].words.length - 1) go(i + 1); else j++;
        return spot;
      },

      /** The finger that tapped `spot` came up at `t`. */
      release(spot, t) {
        const tap = spot && made.get(spot);
        if (tap) tap.down = false;
        kept = null;
        if (tap && t - tap.at >= HELD) tap.end = t;
      },

      back() {
        const spot = order.pop();
        if (!spot) return;
        kept = null;
        if (before.has(spot)) { taps[spot[0]] = before.get(spot); before.delete(spot); } else taps[spot[0]].length = Math.min(taps[spot[0]].length, spot[1]);
        go(...spot);
        last = clock ?? -9;
      },

      /** Every line that has a time, tapped or not. */
      result: () => inOrder(timed().filter(Boolean)),

      /** Lines that still have no time at all. */
      rest: () => lines.filter((l, k) => l.start == null && !taps[k].length).map((l) => l.text),
    };
  }

  // Lyrics without any times, ready for tapping.
  const untimed = (text) => String(text || "").split(/\r?\n/).map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean)
    .map((t) => ({ text: t, words: L.splitWords(t) }));

  const r2 = (x) => Math.round(x * 100) / 100;
  /** `exact`: placed by hand in the Studio, so nobody should tidy it up. */
  const pack = (lines, rest = [], exact = false) => JSON.stringify({ v: 1, ...(exact && { exact: 1 }), rest, lines: lines.map((l) => [l.text, l.tapped ? 1 : 0, l.words.map((w) => [w.text, w.space ? 1 : 0, r2(w.start), r2(w.end), ...(l.guess || w.loose ? [1] : [])])]) });
  function unpack(text) {
    try {
      const { v, lines, rest, exact } = JSON.parse(text);
      if (v !== 1 || !lines.length) return null;
      return { rest: rest.join("\n"), ...(exact && { exact: true }), lines: lines.map(([t, tapped, ws]) => {
        const words = ws.map(([w, space, start, end, loose]) => ({ text: w, space: !!space, start, end, ...(loose && { loose: true }) }));
        return { text: t, start: words[0].start, end: words[words.length - 1].end, words, tapped: !!tapped };
      }) };
    } catch { return null; }
  }

  const api = { create, untimed, pack, unpack };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Tap = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
