// What a song remembers. Its lyrics are all there before the first frame, so the ending can be chosen first and set up early:
// one word leaves a mark, every return goes deeper into it, and the last one breaks through.
(function (root) {
  "use strict";

  const Sense = typeof module !== "undefined" && module.exports ? require("./sense.js") : root.Sense;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const REST = 5; // a silence this long is worth more than another pattern
  const ROOM = 11; // seconds between moments, or they stop being moments
  // Some words are fine to sing once and wrong to carve across a whole song.
  const NEVER = /^(?:suicid|die[sd]?$|dying|dead|death|kill|murder|rape|rapist|nigg|fagg|retard|whore|slut|cunt|bitch|puss(?:y|ies)$|dick|cock)/;
  const bare = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  // "Lanterns" and "lantern" leave the same mark.
  const stem = (w) => bare(w).replace(/(?<=\p{L}{3})(?:s|es)$/u, "");

  /** Where a word comes up in a way that could carry a whole song: [{ line, word, at, chorus, nth }], a moment each. */
  function returns(lines, w) {
    const all = [];
    lines.forEach((l, i) => { let best = -1; l.words.forEach((x, k) => { if (stem(x.text) === w && !x.back && (best < 0 || x.end - x.start > l.words[best].end - l.words[best].start)) best = k; }); if (best >= 0) all.push({ line: i, word: best, at: l.words[best].start, held: l.words[best].end - l.words[best].start, chorus: l.chorus, nth: l.nth || 0, size: l.words.length }); });
    return all;
  }

  /** Four or so of them: the first, the last, and what lies about evenly between. */
  function moments(all, most, end) {
    if (!all.length) return [];
    // Each chorus speaks once, on the line where the word has the most room.
    const kept = []; for (const m of all) { const p = kept[kept.length - 1]; if (p && (m.at - p.at < ROOM || (m.chorus && p.chorus && m.nth === p.nth && m.at - p.at < 30))) { if (worth(m) > worth(p) * 1.25 && kept.length > 1 && m.at - kept[kept.length - 2].at >= ROOM) kept[kept.length - 1] = m; continue; } kept.push(m); }
    // The ending comes as late as it can, even if that's twice in the last chorus.
    { const end = all[all.length - 1], p = kept[kept.length - 1]; if (kept.length > 1 && end !== p && end.at > p.at) { if (end.at - p.at >= ROOM) kept.push(end); else if (end.at - kept[kept.length - 2].at >= ROOM && end.size > 1) kept[kept.length - 1] = end; } }
    if (kept.length <= most) return kept;
    const first = kept[0], last = kept[kept.length - 1], out = [first], mid = kept.slice(1, -1);
    for (let k = 1; k < most - 1; k++) { const want = first.at + ((last.at - first.at) * k) / (most - 1), left = mid.filter((m) => !out.includes(m) && m.at > out[out.length - 1].at); if (!left.length) break; out.push(left.reduce((a, b) => (Math.abs(b.at - want) - (b.chorus ? 8 : 0) < Math.abs(a.at - want) - (a.chorus ? 8 : 0) ? b : a))); }
    return [...out, last];
  }
  const worth = (m) => (0.4 + Math.min(1.2, m.held)) * (m.size > 1 && m.size < 9 ? 1 : 0.7);

  /**
   * The plan. `lines` as the show has them, each { words, start, end, chorus }, in order; `title` the song's; `end` when the song's over.
   * -> { story: "grow" | "gap", word, moments: [{ line, word, at, v, last }], rests: [{ after, from, to, v }] }, or null when the lyrics
   * don't give enough to go on. `v`, 0 to 1, is how far it has got.
   */
  function plan(lines, title = "", end = 0) {
    const sung = lines.map((l, i) => ({ ...l, i })).filter((l) => l.words && l.words.length);
    if (sung.length < 6) return null;
    let nth = 0; sung.forEach((l, i) => { if (l.chorus && !(sung[i - 1] && sung[i - 1].chorus)) nth++; l.nth = nth; });
    const from = sung[0].start, to = sung[sung.length - 1].end, span = Math.max(1, to - from), star = Sense.starOf(sung, title), named = new Set(title.replace(/\s*[([].*$|\s+-\s.*$/, "").split(/[\s-]+/).map(stem));
    // The longest silences: one in the middle, and the one at the end if the words stop early.
    const silent = []; sung.forEach((l, i) => { const next = sung[i + 1]; if (next && next.start - l.end >= REST && i > 0) silent.push({ after: l.i, from: l.end, to: next.start }); });
    silent.sort((a, b) => b.to - b.from - (a.to - a.from));

    let best = null;
    const words = new Set(sung.flatMap((l) => l.words.map((w) => stem(w.text))));
    // Lines lean on their last word, so that's worth a little too.
    for (const w of words) {
      const shown = sung.flatMap((l) => l.words).find((x) => stem(x.text) === w).text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
      if ([...w].length < 3 || [...w].length > 11 || Sense.isSmall(shown) || Sense.isNoise(shown) || NEVER.test(w)) continue;
      const hits = returns(sung, w), list = moments(hits, 5, end); if (list.length < 3) continue;
      const wide = (list[list.length - 1].at - list[0].at) / span; if (wide < 0.4) continue;
      const v = wide * (0.6 + 0.4 * Math.min(1, list.length / 4)) * (named.has(w) ? 1.7 : 1) * (star && stem(star) === w ? 1.35 : 1) * (list.some((m) => m.chorus) ? 1.25 : 1) * (0.7 + 0.5 * clamp(list.reduce((a, m) => a + m.held, 0) / list.length)) * (w.length > 3 ? 1 : 0.8) * (list.filter((m) => m.word === m.size - 1).length * 2 > list.length ? 1.12 : 1) * (hits.length > sung.length * 0.45 ? 0.8 : 1);
      if (!best || v > best.v) best = { v, w, list };
    }
    // What's left of a word that nobody finishes is a story of its own.
    const rests = (at) => silent.slice(0, 1).map((r) => ({ ...r, v: at(r.from) }));
    if (!best) return silent.length && silent[0].to - silent[0].from >= 7 ? { story: "gap", word: null, moments: [], rests: rests(() => 0.3) } : null;
    const n = best.list.length, marks = best.list.map((m, k) => ({ line: sung[m.line].i, word: m.word, at: m.at, v: 0.12 + (0.88 * k) / (n - 1), last: k === n - 1 }));
    const depth = (t) => marks.reduce((v, m) => (m.at <= t ? m.v : v), 0);
    const first = sung.find((l) => l.i === marks[0].line).words[marks[0].word].text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    return { story: "grow", word: best.w, text: first, moments: marks, rests: rests(depth), hits: returns(sung, best.w).map((m) => m.at) };
  }

  /* ---------- What it's left in ---------- */

  const MADE = {
    paper: { indie: 2, punk: 1.6, country: 2.2, jazz: 1.4, hush: 1.6, retro: 0.8, street: 1.4, heavy: 1.3, haze: 0.4, silk: 0.6, neon: 0.3, hyper: 0.6 },
    glass: { haze: 2.2, silk: 1.8, hush: 1.4, jazz: 1.1, indie: 0.8, pop: 0.7, country: 0.4, street: 0.6, groove: 0.4, heavy: 0.5, punk: 0.3, neon: 0.7, hyper: 0.5, retro: 0.4 },
    light: { neon: 2.4, hyper: 2, retro: 1.7, pop: 1.2, groove: 1.5, punk: 0.6, hush: 0.3, country: 0.4, indie: 0.6 },
  };
  const FEEL = {
    paper: { sunny: 1.8, tender: 1.5, fierce: 1.6, party: 0.6, dark: 0.7, sultry: 0.4 }, glass: { sad: 2.2, sultry: 1.8, dreamy: 1.6, dark: 1.3, party: 0.25, sunny: 0.4, fierce: 0.4 }, light: { party: 2.2, dreamy: 1.3, sultry: 1.2, flirty: 1.3, sad: 0.6 },
  };
  /** What this song's mark is made in: the likeliest for its genre and vibe, times how `liking` takes to it. */
  function material(genre, vibe, roll, liking = () => 1) {
    return Object.keys(MADE).map((id) => [id, (MADE[id][genre] ?? 1) * (FEEL[id][vibe] ?? 1) * liking(id) * (0.45 + 1.1 * roll())]).sort((a, b) => b[1] - a[1])[0][0];
  }
  /** What time does to it: heartbreak fades, and anger never heals. -> how much is left, so many seconds after it was last touched. */
  const keeping = (vibe) => (vibe === "sad" ? (u) => 0.3 + 0.8 * Math.exp(-u / 16) : vibe === "fierce" ? () => 1.35 : vibe === "dreamy" ? (u) => 0.8 + 0.25 * Math.sin(u * 0.5) : (u) => 0.75 + 0.35 * Math.exp(-u / 30));
  // It takes a fat letter to cut anything into.
  const FAT = new Set("any anton slab chango bowlby dela unbounded climate modak gravitas shrikhand shoulders bungee bagel ultra holtwood abril gloock rubik".split(" "));
  const HEAVY = { haze: ["abril", "gloock"], silk: ["abril", "gloock"], jazz: ["abril", "gravitas"], hush: ["gloock", "abril"], country: ["slab", "ultra"], heavy: ["anton", "bowlby"], punk: ["anton", "slab"], retro: ["gravitas", "unbounded"], indie: ["dela", "abril"], neon: ["unbounded", "anton"] };
  /** The typeface it's left in: the song's own if that's heavy enough. `slim`: how many letters have to stand side by side on an upright phone. */
  const typeface = (cast, genre, roll, slim = 0) => { if (slim > 4) return slim > 6 ? "sixcaps" : "anton"; const own = [...cast.loud, cast.odd].filter((f) => FAT.has(f)), more = HEAVY[genre] || ["anton", "slab", "bowlby"]; return own.length ? own[0] : more[Math.floor(roll() * more.length)]; };
  /** The mark answers whenever its word is sung, wherever that is: 1, dying away. */
  function heard(plan, t) { let v = 0; for (const at of plan.hits || []) if (t >= at) v = Math.exp(-(t - at) / 0.7) * clamp((t - at) / 0.08); return v; }

  /** How deep the mark is at time t, and when it was last touched: { v, since, k, last }. */
  function state(plan, t) {
    let now = null, k = -1; for (const m of plan.moments) if (t >= m.at) { now = m; k++; }
    return now ? { v: now.v, since: t - now.at, k, last: now.last } : { v: 0, since: 0, k: -1, last: false };
  }

  const api = { plan, state, material, keeping, typeface, heard };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Traces = api;
})(typeof window !== "undefined" ? window : globalThis);
