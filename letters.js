// How quickly the letters of a word turn up. In a rap they land as good as together; in a slow song each word is
// spelled out for about as long as it's sung. `over` on a word is how many seconds pass from its first letter to its last.
(function (root) {
  "use strict";

  // `share`: how much of a word's singing its letters take to arrive. 0 is the quick way that suits most songs, -1 is all at once.
  const LEVELS = [
    { id: "together", name: "Letters all at once", share: -1 },
    { id: "fast", name: "Fast letters", share: 0 },
    { id: "medium", name: "Medium letters", share: 0.35 },
    { id: "slow", name: "Slow letters", share: 0.6 },
    { id: "sung", name: "Letters last the whole word", share: 0.92 },
  ];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lengthOf = (words, i) => Math.max(0, Math.min(words[i].end, words[i + 1] ? words[i + 1].start : Infinity) - words[i].start);

  /** Half the song's words are sung for longer than this many seconds. */
  function usual(lines) {
    const all = (lines || []).flatMap((l) => l.words.map((_, i) => lengthOf(l.words, i))).filter((x) => x > 0).sort((a, b) => a - b);
    return all.length ? all[all.length >> 1] : 0;
  }
  // Of 39 songs with a time for every word, raps come out at 0.13 to 0.22 and slow songs at 0.45 to 0.9.
  const auto = (lines) => 0.6 * clamp((usual(lines) - 0.3) / 0.22);
  const nearest = (share) => LEVELS.slice(1).reduce((a, b) => (Math.abs(b.share - share) < Math.abs(a.share - share) ? b : a));

  function over(held, n, share) {
    if (n < 2 || share < 0) return 0;
    const quick = held > 0.9 ? Math.min(held * 0.35, 0.45) : Math.min(0.075, n * 0.016);
    // A note held for ages would leave you waiting for the end of a word you've long since heard, unless that's what you asked for.
    const long = share > 0.9 ? held * share : Math.min(share * (held < 1.5 ? held : 1.5 + (held - 1.5) * 0.5), 0.3 * (n - 1));
    return Math.min(Math.max(quick, long), held * 0.95);
  }

  /** The lines with every word told how long its letters take. `id` is one of LEVELS, or anything else to go by the song. */
  function pace(lines, id) {
    const level = LEVELS.find((l) => l.id === id), share = level ? level.share : auto(lines);
    if (share === 0) return lines;
    return lines.map((l) => ({ ...l, words: l.words.map((w, i) => ({ ...w, over: over(lengthOf(l.words, i), [...(w.sung || w.text)].length, share) })) }));
  }

  const api = { LEVELS, usual, auto, nearest, over, pace };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Letters = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
