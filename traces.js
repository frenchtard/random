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
    lines.forEach((l, i) => { let best = -1; l.words.forEach((x, k) => { if (stem(x.text) === w && !x.back && !x.part && (best < 0 || x.end - x.start > l.words[best].end - l.words[best].start)) best = k; }); if (best >= 0) all.push({ line: i, word: best, at: l.words[best].start, held: l.words[best].end - l.words[best].start, chorus: l.chorus, nth: l.nth || 0, size: l.words.length }); });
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
    const words = new Set(sung.flatMap((l) => l.words.filter((w) => !w.part).map((w) => stem(w.text)))); // half of a long word that a narrow screen broke in two isn't a word
    // Lines lean on their last word, so that's worth a little too.
    for (const w of words) {
      const shown = sung.flatMap((l) => l.words).find((x) => !x.part && stem(x.text) === w).text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
      if ([...w].length < 3 || [...w].length > 11 || Sense.isSmall(shown) || Sense.isNoise(shown) || NEVER.test(w)) continue;
      const hits = returns(sung, w), list = moments(hits, 5, end); if (list.length < 3) continue;
      const wide = (list[list.length - 1].at - list[0].at) / span; if (wide < 0.4) continue;
      const v = wide * (0.6 + 0.4 * Math.min(1, list.length / 4)) * (named.has(w) ? 1.7 : 1) * (star && stem(star) === w ? 1.35 : 1) * (list.some((m) => m.chorus) ? 1.25 : 1) * (0.7 + 0.5 * clamp(list.reduce((a, m) => a + m.held, 0) / list.length)) * (w.length > 3 ? 1 : 0.8) * (list.filter((m) => m.word === m.size - 1).length * 2 > list.length ? 1.12 : 1) * (hits.length > sung.length * 0.45 ? 0.8 : 1);
      if (!best || v > best.v) best = { v, w, list };
    }
    // What's left of a word that nobody finishes is a story of its own.
    const rests = (at, since = 0) => silent.filter((r) => r.from >= since).slice(0, 1).map((r) => ({ ...r, v: at(r.from) }));
    if (!best) return silent.length && silent[0].to - silent[0].from >= 7 ? { story: "gap", word: null, moments: [], rests: rests(() => 0.3) } : null;
    const n = best.list.length, marks = best.list.map((m, k) => ({ line: sung[m.line].i, word: m.word, at: m.at, v: 0.12 + (0.88 * k) / (n - 1), last: k === n - 1 }));
    const depth = (t) => marks.reduce((v, m) => (m.at <= t ? m.v : v), 0);
    const first = sung.find((l) => l.i === marks[0].line).words[marks[0].word].text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    return { story: "grow", word: best.w, text: first, moments: marks, rests: rests(depth, marks[0].at) };
  }

  /* ---------- The same line, one word different ---------- */

  // Little words mostly change by accident. These ones change what's being said.
  const TURNS = new Set("i me my mine you your yours we us our he him his she her they them never always not no don't won't can't without everybody nobody".split(" "));
  // Written without spaces, where a word ends is anyone's guess.
  const RUNS_ON = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
  const telling = (w) => { if (RUNS_ON.test(w)) return false; const x = w.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\p{N}']/gu, ""); return x && !Sense.isNoise(x) && !NEVER.test(bare(x)) && (TURNS.has(x) || !Sense.isSmall(x)); };
  /** Where two lines part: { i, n, was, m }, `n` words from word `i` of `b` where `a` had `m` from `was`; or null unless it's one clear change. */
  function differs(a, b) {
    const x = a.map((w) => bare(w.text)), y = b.map((w) => bare(w.text)); let i = 0, j = 0;
    while (i < x.length && i < y.length && x[i] === y[i]) i++;
    while (j < x.length - i && j < y.length - i && x[x.length - 1 - j] === y[y.length - 1 - j]) j++;
    const m = x.length - i - j, n = y.length - i - j, same = i + j;
    if (!m || !n || m > 2 || n > 2 || same < 2 || same < Math.max(m, n) || b.length > 9) return null;
    // "Run" and "running" are the same word with its coat on.
    const p = x.slice(i, i + m).join(""), q = y.slice(i, i + n).join(""); if (!p || !q || p.startsWith(q) || q.startsWith(p)) return null;
    if (!b.slice(i, i + n).some((w) => telling(w.text)) || !a.slice(i, i + m).some((w) => telling(w.text)) || a.concat(b).some((w) => w.back) || a.slice(i, i + m).concat(b.slice(i, i + n)).some((w) => w.part)) return null;
    return { i, n, was: i, m };
  }
  /** The lines that come back with something changed, the few most worth noticing: Map(line -> { i, n, old: [words] }). `taken(i)`: spoken for already. */
  function changes(lines, taken = () => false, most = 3) {
    const found = [];
    lines.forEach((l, i) => {
      if (!l.words || l.words.length < 3 || taken(i)) return;
      for (let j = i - 1; j >= 0 && j > i - 60; j--) {
        const o = lines[j]; if (!o.words || o.words.length < 3) continue;
        if (fold(o) === fold(l)) return; // it has been like this before, so it's not news
        const d = differs(o.words, l.words); if (!d) continue;
        const held = l.words.slice(d.i, d.i + d.n).reduce((a, w) => Math.max(a, w.end - w.start), 0), small = l.words.slice(d.i, d.i + d.n).every((w) => Sense.isSmall(w.text));
        found.push({ line: i, at: l.words[0].start, i: d.i, n: d.n, old: o.words.slice(d.was, d.was + d.m).map((w) => w.text), v: (0.5 + Math.min(0.8, held)) * (small ? 0.8 : 1) * (d.n === 1 && d.m === 1 ? 1 : 0.8) * (i - j < 6 ? 1.2 : 1) * (l.words.length > 3 ? 1 : 0.8) });
        return;
      }
    });
    const kept = []; for (const f of found.sort((a, b) => b.v - a.v)) if (kept.length < most && kept.every((k) => Math.abs(k.at - f.at) >= ROOM * 1.6)) kept.push(f);
    return new Map(kept.map((k) => [k.line, k]));
  }
  const fold = (l) => l.words.map((w) => bare(w.text)).join(" ");

  /** The silences where the last thing sung should be left standing: Map(line before -> which of its words). `taken(i)`: something else happens there. */
  function vacancies(lines, taken = () => false, most = 2) {
    const all = [];
    lines.forEach((l, i) => {
      const next = lines[i + 1]; if (!i || !next || !l.words || !l.words.length || !next.words.length || next.start - l.end < REST || taken(i)) return;
      // The last word that means something, or whatever was held longest after it.
      let k = -1; l.words.forEach((w, j) => { if (!w.back && !w.part && telling(w.text) && !Sense.isSmall(w.text) && [...bare(w.text)].length > 2 && [...bare(w.text)].length < 12) k = j; });
      if (k >= 0) all.push({ line: i, word: k, long: next.start - l.end });
    });
    return new Map(all.sort((a, b) => b.long - a.long).slice(0, most).map((r) => [r.line, r.word]));
  }

  /* ---------- Two feelings at once ---------- */

  // Few songs are only one thing. Seven pairs do something together that neither does alone (see scenes/pairs.js).
  const PAIRS = { "flirty+party": "booth", "dark+fierce": "press", "sad+tender": "bleached", "flirty+sultry": "kiss", "hopeful+sad": "tidemark", "dreamy+sad": "stops", "party+tender": "knot" };
  /** `fit`: how much of each vibe a song has. -> { scene, lead, other } when two of them clearly share it, or null. */
  function pair(fit, lead) {
    if (!fit || !lead || !(fit[lead] > 0)) return null;
    let best = null;
    for (const [id, p] of Object.entries(fit)) {
      const scene = id !== lead && PAIRS[[id, lead].sort().join("+")];
      if (scene && p >= 0.18 && p + fit[lead] >= 0.55 && (!best || p > best.p)) best = { scene, lead, other: id, p };
    }
    return best && { scene: best.scene, lead, other: best.other };
  }
  /** Where they do it: [{ line, k, of }], up to three goes. The choruses first, then lines that come back, a good way apart. */
  function pairing(lines, taken = () => false, most = 3) {
    const said = (l) => l.words.filter((w, i, all) => !(w.part && i && all[i - 1].part === w.part && !all[i - 1].space)).length; // broken in two for a narrow screen or not, it's one word
    const good = (l) => l.words && said(l) > 1 && said(l) < 8 && !l.words.every((w) => w.back), seen = new Map(), all = [];
    lines.forEach((l, i) => { if (!l.words || !l.words.length) return; const key = fold(l), again = seen.has(key); seen.set(key, true); if (good(l) && !taken(i)) all.push({ line: i, at: l.words[0].start, v: (l.chorus ? 2 : again ? 1 : 0) + (l.opens ? -0.4 : 0) + Math.min(0.5, (l.words[l.words.length - 1].end - l.words[0].start) / 8) }); });
    const few = all.filter((m) => m.v >= 1), from = few.length > 1 ? few : all; if (from.length < 2) return [];
    const first = from[0].at, last = from[from.length - 1].at, out = [];
    for (let k = 0; k < most; k++) { const want = first + ((last - first) * k) / (most - 1), left = from.filter((m) => out.every((o) => Math.abs(o.at - m.at) >= ROOM * 1.8)); if (!left.length) break; out.push(left.reduce((a, b) => (Math.abs(b.at - want) - b.v * 6 < Math.abs(a.at - want) - a.v * 6 ? b : a))); }
    out.sort((a, b) => a.at - b.at); return out.length < 2 ? [] : out.map((m, k) => ({ line: m.line, k, of: out.length }));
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
  // What a changed line is written on, and what an empty place is a gap in.
  const SHEET = { silk: "foil", jazz: "foil", hush: "foil", haze: "foil", neon: "glow", hyper: "glow", retro: "glow", groove: "glow" };
  const GAP = { neon: "tube", hyper: "tube", retro: "tube", street: "tube", groove: "tube", haze: "cloth", silk: "cloth", jazz: "cloth" };
  const sheet = (genre, vibe) => (vibe === "party" && SHEET[genre] !== "foil" ? "glow" : SHEET[genre] || "ink");
  const gapIn = (genre, vibe) => (vibe === "party" || (vibe === "sultry" && genre === "pop") ? "tube" : vibe === "tender" && GAP[genre] !== "tube" ? "cloth" : GAP[genre] || "wall");
  // It takes a fat letter to cut anything into.
  const FAT = new Set("any anton slab chango bowlby dela unbounded climate modak gravitas shrikhand shoulders bungee bagel ultra holtwood abril gloock rubik".split(" "));
  const HEAVY = { haze: ["abril", "gloock"], silk: ["abril", "gloock"], jazz: ["abril", "gravitas"], hush: ["gloock", "abril"], country: ["slab", "ultra"], heavy: ["anton", "bowlby"], punk: ["anton", "slab"], retro: ["gravitas", "unbounded"], indie: ["dela", "abril"], neon: ["unbounded", "anton"] };
  /** The typeface it's left in: the song's own if that's heavy enough. `slim`: how many letters have to stand side by side on an upright phone. */
  const typeface = (cast, genre, roll, slim = 0) => { if (slim > 4) return slim > 6 ? "sixcaps" : "anton"; const own = [...cast.loud, cast.odd].filter((f) => FAT.has(f)), more = HEAVY[genre] || ["anton", "slab", "bowlby"]; return own.length ? own[0] : more[Math.floor(roll() * more.length)]; };
  /** How deep the mark is at time t, and how long ago it was last touched: { v, since, k, last }. */
  function state(plan, t) {
    let now = null, k = -1; for (const m of plan.moments) if (t >= m.at) { now = m; k++; }
    if (!now) return { v: 0, since: 0, k: -1, last: false };
    return { v: now.v, since: t - now.at, k, last: now.last };
  }

  /** Tells every shot of a place that remembers how often its own line has been there (`visits`), and which two others were there last (`past`). */
  function visits(shots, keyOf) {
    const had = [];
    for (const s of shots) {
      const key = keyOf(s), others = new Map(); for (const x of had) if (x.key !== key) { others.delete(x.key); others.set(x.key, { words: x.words, seed: x.seed }); }
      s.visits = had.filter((x) => x.key === key).length; s.past = [...others.values()].slice(-2); had.push({ key, words: s.words, seed: s.seed });
    }
    return shots;
  }

  /* ---------- How a line is phrased ---------- */

  /** At least four quick words and then one held for twice as long or more: { hold }, which word that is, or null. */
  function winds(words) {
    if (!words || words.length < 5 || words.length > 14 || words.some((w) => w.back || w.loose)) return null; // a guess at how long a note is held isn't a held note
    for (let k = words.length - 1; k >= 4; k--) {
      const w = words[k], long = w.end - w.start; if (long < 0.7 || w.part) continue;
      const gaps = words.slice(Math.max(0, k - 5), k).map((x, j, all) => ((all[j + 1] || w).start - x.start)).slice(-5), last = gaps.slice(-4).sort((a, b) => a - b), usual = (last[1] + last[2]) / 2;
      if (last[3] < 0.5 && usual > 0.05 && long >= 2 * usual && k >= words.length - 4) return { hold: k };
    }
    return null;
  }

  /** Lines that end on the word the next one starts with: Map(line -> { side: 0 | 1, other: line }). */
  function handoffs(lines, taken = () => false, most = 2) {
    const found = new Map(); let n = 0, was = -99;
    lines.forEach((l, i) => {
      const next = lines[i + 1]; if (n >= most || !next || !l.words || l.words.length < 2 || l.words.length > 9 || !next.words || next.words.length < 2 || next.words.length > 9 || taken(i) || taken(i + 1) || found.has(i)) return;
      const a = l.words[l.words.length - 1], b = next.words[0], w = bare(a.text);
      if (w !== bare(b.text) || w.length < 2 || w.length > 11 || a.back || b.back || a.part || b.part || !telling(a.text) || fold(l) === fold(next) || b.start - a.end > 2.5 || b.start - a.start < 0.35 || a.start - was < ROOM * 1.6) return;
      found.set(i, { side: 0, other: i + 1 }); found.set(i + 1, { side: 1, other: i }); n++; was = a.start;
    });
    return found;
  }

  /** A line that has been answered from the back and comes round again without its answer: Map(line -> the line that was answered). */
  function seats(lines, taken = () => false, most = 2) {
    const heard = new Map(), found = new Map(), own = (l) => l.words.filter((w) => !w.back).map((w) => bare(w.text)).join(" ");
    lines.forEach((l, i) => {
      if (!l.words || !l.words.length) return; const key = own(l), backed = l.words.some((w) => w.back); if (!key) return;
      if (backed) { heard.set(key, i); return; }
      if (heard.has(key) && found.size < most && !taken(i) && l.words.length < 10) { found.set(i, heard.get(key)); heard.delete(key); }
    });
    return found;
  }

  /**
   * When no word comes back often enough to carry a song, its first and last lines still can. The same sheet is cut four times, each time deeper,
   * by whatever is being sung, and the last word goes through. Same shape as plan(), except that every moment has a word of its own.
   */
  function journey(lines) {
    const sung = lines.map((l, i) => ({ l, i })).filter(({ l }) => l.words && l.words.length); if (sung.length < 12) return null;
    const best = ({ l, i }) => { let k = -1, v = 0; l.words.forEach((w, j) => { const x = [...bare(w.text)]; if (w.back || w.part || x.length < 3 || x.length > 9 || !telling(w.text) || Sense.isSmall(w.text)) return; const q = 0.4 + Math.min(1.4, w.end - w.start) + (j === l.words.length - 1 ? 0.3 : 0); if (q > v) { v = q; k = j; } }); return k < 0 || l.words.length > 10 || l.words.some((w) => w.back) ? null : { line: i, word: k, at: l.words[k].start, w: l.words[k], text: l.words[k].text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""), q: v }; };
    const all = sung.map(best), first = all.slice(0, 3).find(Boolean), last = all.slice(-3).reverse().find(Boolean); if (!first || !last || last.at - first.at < 60) return null;
    const mids = [1 / 3, 2 / 3].map((p) => { const want = lerp(first.at, last.at, p), near = all.filter((m) => m && Math.abs(m.at - want) < (last.at - first.at) * 0.1); return near.length ? near.reduce((a, b) => (b.q > a.q ? b : a)) : null; }).filter(Boolean);
    const marks = [first, ...mids, last]; if (marks.length < 3 || marks.some((m, k) => k && m.at - marks[k - 1].at < ROOM)) return null;
    return { story: "journey", word: null, text: marks.reduce((a, m) => (m.text.length > a.length ? m.text : a), ""), moments: marks.map((m, k) => ({ line: m.line, word: m.word, at: m.at, text: m.text, v: 0.12 + (0.88 * k) / (marks.length - 1), last: k === marks.length - 1 })), rests: [] };
  }
  const lerp = (a, b, p) => a + (b - a) * p;

  const api = { plan, state, visits, material, typeface, differs, changes, vacancies, sheet, gapIn, pair, pairing, PAIRS, winds, handoffs, seats, journey };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Traces = api;
})(typeof window !== "undefined" ? window : globalThis);
