// When does the singer reach each word, if all we have is when the line starts? Another edition of the
// song may know. Failing that, it's worked out from how tightly this singer packs their lines.
(function (root) {
  "use strict";

  const L = typeof module !== "undefined" && module.exports ? require("./lyrics.js") : root.Lyrics;
  const { fold, pairUp, weight, parseLyricsfile, buildTimeline, sameTitle } = L;
  const sum = (list) => list.reduce((a, b) => a + b, 0), log = Math.log;
  const at = (list, p) => { const s = [...list].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

  // Fitted to 102 songs whose words are timed (4,800 lines), and checked on songs left out of the fitting.
  const SPAN = [-0.929, 0.784, -0.503, -0.166];
  const LEAN = 1.15; // a word that's early looks worse than one that's late

  const tried = (job) => { try { return job(); } catch { return []; } };

  /**
   * `lines` from buildTimeline, with better times for the words that were guessed. `records` are LRCLIB's
   * for this song, `read` turns a lyricsfile's text into a document. Lines with real word times aren't touched.
   */
  function follow(lines, records, track, read) {
    if (!lines.some((l) => l.guess && l.words.length > 1)) return lines;
    const mine = [], from = lines.map((l) => { const k = mine.length; mine.push(...l.words.map((w) => fold(w.text))); return k; });
    const known = records.filter((r) => r && sameTitle(r, track)), off = (r) => Math.abs((r.duration || 0) - track.duration);
    const lined = (words) => (mine.length * words.length > 4e6 ? mine.map(() => -1) : pairUp(mine, words));
    // Word k of line i, and everything up to the next line, unbroken in the other version?
    const whole = (to, i, n) => { const j = to[from[i]]; if (j < 0) return -1; for (let k = 1; k < n; k++) if (to[from[i] + k] !== j + k) return -1; return j; };

    const editions = known.filter((r) => r.hasWordSync && r.lyricsfile).sort((a, b) => off(a) - off(b)).slice(0, 4).map((r) => tried(() => buildTimeline(parseLyricsfile(read(r.lyricsfile)), r.duration)))
      .map((all) => all.flatMap((l) => l.words.map((w) => ({ ...w, guess: l.guess })))).filter((words) => words.some((w) => !w.guess)).map((words) => ({ words, to: lined(words.map((w) => fold(w.text))) }));

    const next = (i) => (lines[i + 1] ? lines[i + 1].start : Infinity), room = (i) => Math.max(0.3, lines[i].room ?? Math.min(8, next(i) - lines[i].start));
    const heft = lines.map((l) => l.words.map((w) => weight(w.text))), sung = heft.map(sum), several = lines.map((_, i) => i).filter((i) => lines[i].words.length > 1);
    // How tightly this singer packs a line, when they aren't leaving a long gap after it.
    const usual = log(at(several.map((i) => room(i) / sung[i]), 0.35));

    // Is it the same singing? It is if it takes as long to get to the next line, or for the last one, from the line before.
    function lag({ words, to }, i) {
      const n = lines[i].words.length, j = whole(to, i, n + (lines[i + 1] ? 1 : 0)), before = i ? to[from[i - 1]] : -1;
      if (j < 0) return Infinity;
      if (lines[i + 1]) return Math.abs(words[j + n].start - words[j].start - (next(i) - lines[i].start));
      return before >= 0 && before === j - lines[i - 1].words.length ? Math.abs(words[j].start - words[before].start - (lines[i].start - lines[i - 1].start)) : Infinity;
    }
    // Whoever timed the lines was a bit out here and there, so an edition that mostly agrees gets some leeway.
    for (const e of editions) {
      e.lags = lines.map((_, i) => lag(e, i));
      const known = e.lags.filter(Number.isFinite);
      e.leeway = known.length > 7 && at(known, 0.5) < 0.4 ? 0.9 : 0.45;
    }

    function borrowed(i) {
      for (const { words, to, lags, leeway } of editions) {
        if (lags[i] > leeway) continue;
        const own = words.slice(to[from[i]], to[from[i]] + lines[i].words.length), zero = own[0].start;
        if (own.some((w) => w.guess) || own[own.length - 1].start - zero > room(i) * 0.97 - 0.05) continue;
        return own.map((w) => [w.start - zero, w.end - zero]);
      }
      return null;
    }

    function worked(i) {
      const n = heft[i].length, space = room(i), a = log(space / sung[i]), clues = [1, a, Math.max(0, a - usual), usual];
      // `span`: from the first word to the start of the last.
      const span = Math.min(space * 0.95, sung[i] * Math.exp(clues.reduce((t, x, k) => t + x * SPAN[k], 0)) * LEAN), unit = span / sum(heft[i].slice(0, -1));
      let t = 0;
      return heft[i].map((w, k) => { const start = t; t = k < n - 1 ? t + w * unit : Math.min(space * 0.98, t + Math.max(0.3, w * unit * 1.5)); return [start, t]; });
    }

    return lines.map((l, i) => {
      if (!l.guess || l.words.length < 2) return l;
      const real = borrowed(i), times = real || worked(i), words = l.words.map((w, k) => {
        const start = times[k][0], end = Math.min(times[k][1], times[k + 1] ? times[k + 1][0] : room(i));
        return { ...w, start: l.start + start, end: l.start + Math.max(end, start + 0.01) };
      });
      const { guess, ...rest } = l;
      return { ...rest, words, end: words[words.length - 1].end, ...(real ? { lent: true } : { guess }) };
    });
  }

  const api = { follow };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Singing = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
