// The beat of a song, from someone tapping along. Times are in seconds into the song.
// Taps are a few hundredths out each, so one round only pins the beat down for a while either side of it.
// Another round further on carries it further. A round is { run, taps }: Spotify is a little wrong about where
// we are, by a different amount in each `run` (every play, pause or skip starts one), so that gets worked out too.
(function (root) {
  "use strict";

  const ENOUGH = 8; // taps before a round says anything
  const TWITCH = 0.018; // nobody taps more evenly than this, whatever eight lucky taps say
  const ASTRAY = 0.08; // how far out Spotify's idea of where we are tends to be
  const MEASURED = 0.0005; // how far out a measured tempo may be, as a share of it
  const SURE = 0.1; // how far out the beat may be, in beats, and still be worth landing on

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const middle = (list) => { const s = [...list].sort((a, b) => a - b), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; };

  // The line through points [k, t]: the time of beat k is about `at + k * period`.
  function line(pts) {
    const n = pts.length, mk = pts.reduce((s, p) => s + p[0], 0) / n, mt = pts.reduce((s, p) => s + p[1], 0) / n;
    let kk = 0, kt = 0, off = 0;
    for (const [k, t] of pts) { kk += (k - mk) ** 2; kt += (k - mk) * (t - mt); }
    const period = kt / kk, at = mt - mk * period;
    for (const [k, t] of pts) off += (t - at - k * period) ** 2;
    return { period, at, mid: mk, kk, n, sd: Math.max(TWITCH, Math.sqrt(off / Math.max(1, n - 2))) };
  }

  function invert(m) {
    const n = m.length, a = m.map((r, i) => [...r, ...r.map((_, j) => (i === j ? 1 : 0))]);
    for (let i = 0; i < n; i++) {
      let best = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(a[r][i]) > Math.abs(a[best][i])) best = r;
      [a[i], a[best]] = [a[best], a[i]];
      const d = a[i][i];
      for (let c = 0; c < 2 * n; c++) a[i][c] /= d;
      for (let r = 0; r < n; r++) if (r !== i) { const f = a[r][i]; for (let c = 0; c < 2 * n; c++) a[r][c] -= f * a[i][c]; }
    }
    return a.map((r) => r.slice(n));
  }

  // The same through points [k, t, run], where each run may be off by a constant, most likely a small one.
  // `period`, if somebody has measured the song's tempo, counts as very good evidence.
  function fit(pts, sd, period) {
    const runs = [...new Set(pts.map((p) => p[2]))].sort((a, b) => a - b), size = 2 + runs.length, n = pts.length;
    const mk = pts.reduce((s, p) => s + p[0], 0) / n, mt = pts.reduce((s, p) => s + p[1], 0) / n;
    const m = Array.from({ length: size }, () => Array(size).fill(0)), v = Array(size).fill(0);
    const rows = pts.map(([k, t, run]) => { const x = Array(size).fill(0); x[0] = 1; x[1] = k - mk; x[2 + runs.indexOf(run)] = 1; return [x, t - mt]; });
    for (const [x, t] of rows) for (let i = 0; i < size; i++) { v[i] += (x[i] * t) / sd ** 2; for (let j = 0; j < size; j++) m[i][j] += (x[i] * x[j]) / sd ** 2; }
    for (let i = 2; i < size; i++) m[i][i] += 1 / ASTRAY ** 2;
    if (period) { const w = 1 / (period * MEASURED) ** 2; m[1][1] += w; v[1] += w * period; }
    const cov = invert(m), sol = cov.map((r) => r.reduce((s, c, i) => s + c * v[i], 0));
    let off = 0;
    for (const [x, t] of rows) off += (t - x.reduce((s, c, i) => s + c * sol[i], 0)) ** 2;
    const cost = off / sd ** 2 + sol.slice(2).reduce((s, c) => s + (c / ASTRAY) ** 2, 0);
    // Everything is told in the time of the first run.
    const a = mt + sol[0] + sol[2], doubt = [cov[0][0] + 2 * cov[0][2] + cov[2][2], cov[0][1] + cov[1][2], cov[1][1]];
    return { period: sol[1], at: a - mk * sol[1], mid: mk, doubt, sd, off, cost, n, ahead: Object.fromEntries(runs.map((r, i) => [r, sol[2 + i] - sol[2]])) };
  }

  // Which beat each tap was for. Missed beats leave a gap; a finger that bounced doesn't count twice.
  function count(taps) {
    const ts = taps.filter((t, i) => !i || t - taps[i - 1] > 0.2);
    if (ts.length < ENOUGH) return null;
    let period = middle(ts.slice(1).map((t, i) => t - ts[i]));
    let pts = [];
    for (let go = 0; go < 4; go++) {
      let k = 0;
      pts = ts.map((t, i) => { if (i) k += Math.max(1, Math.round((t - ts[i - 1]) / period)); return [k, t]; });
      period = line(pts).period;
    }
    // One wild tap shouldn't bend the rest.
    const all = line(pts), kept = pts.filter(([k, t]) => Math.abs(t - all.at - k * all.period) < Math.max(0.05, 2.5 * all.sd));
    return kept.length >= ENOUGH ? kept : pts;
  }

  const steady = (l) => l.sd < Math.min(0.075, l.period * 0.13);

  /** A round without a false start of a few taps, if that's all that was wrong with it. */
  function warmed(taps) {
    for (let i = 0; i <= 4 && taps.length - i >= ENOUGH; i++) { const pts = count(taps.slice(i)); if (pts && steady(line(pts))) return taps.slice(i); }
    return taps;
  }

  /**
   * -> { period, at, ahead, … }, where `ahead` is how far each run was ahead of the first; or { why } it can't be done:
   * "few" taps, "uneven" ones, another "tempo", taps too "far" from the others, or halfway "between" the known beats.
   */
  function solve(rounds, bpm = 0) {
    const parts = rounds.map((r) => ({ run: r.run, pts: count(r.taps) })).filter((p) => p.pts).map((p) => ({ ...p, pts: p.pts.map(([k, t]) => [k, t, p.run]), ...line(p.pts) }));
    if (!parts.length) return { why: "few" };
    if (parts.some((p) => !steady(p))) return { why: "uneven" };
    const usual = parts[0].period;
    // Start from the surest round, then add the others, nearest first.
    parts.sort((a, b) => a.sd / a.period / Math.sqrt(a.kk) - b.sd / b.period / Math.sqrt(b.kk));
    const first = parts.shift();
    // A measured tempo is only worth having if it's the one being tapped, or twice or half of it.
    const measured = bpm > 0 ? [0.5, 1, 2].map((x) => (60 / bpm) * x).sort((a, b) => Math.abs(Math.log(a / first.period)) - Math.abs(Math.log(b / first.period)))[0] : 0;
    const agrees = measured && Math.abs(first.period / measured - 1) < clamp((3.5 * first.sd) / Math.sqrt(first.kk) / first.period, 0.004, 0.03);
    const period = agrees ? measured : 0;
    let pts = first.pts, sd = first.sd, known = fit(pts, sd, period);
    const from = (p) => Math.min(...pts.map(([, t]) => Math.abs(t - p.at - p.mid * p.period)));
    while (parts.length) {
      parts.sort((a, b) => from(a) - from(b));
      const p = parts.shift(), ratio = p.period / known.period, step = [0.5, 1, 2].sort((a, b) => Math.abs(Math.log(ratio / a)) - Math.abs(Math.log(ratio / b)))[0];
      const other = { why: "tempo", was: known.period, now: p.period / step };
      if (Math.abs(ratio / step - 1) > Math.max(0.012, 3 * Math.hypot(p.sd / Math.sqrt(p.kk) / p.period, Math.sqrt(known.doubt[2]) / known.period))) return other;
      const grid = Math.min(1, step), start = (p.at + p.mid * p.period - known.at) / known.period - p.mid * step, near = Math.round(start / grid) * grid;
      sd = Math.max(sd, p.sd);
      // Any drift since the last round could have hidden a whole beat, so try the neighbours too.
      const tries = [0, -1, 1, -2, 2, -3, 3].map((j) => { const all = pts.concat(p.pts.map(([k, t, r]) => [near + j * grid + k * step, t, r])); return { ...fit(all, sd, period), all }; }).sort((a, b) => a.cost - b.cost);
      const middleOf = p.at + p.mid * p.period, [lo, hi] = reach(known);
      if (tries[1].cost - tries[0].cost < 5) return middleOf > lo && middleOf < hi ? { why: "between" } : { why: "far", between: (middleOf + known.at + known.mid * known.period) / 2 };
      if (tries[0].off / tries[0].n > Math.max(sd * 1.6, 0.03) ** 2) return other;
      ({ all: pts, ...known } = tries[0]);
    }
    // Tapping half or twice as often later on doesn't change what counts as the beat.
    const z = [0.5, 1, 2].sort((a, b) => Math.abs(Math.log((known.period / usual) / a)) - Math.abs(Math.log((known.period / usual) / b)))[0], [c, k, kk] = known.doubt;
    return { ...known, measured: !!period, period: known.period / z, mid: known.mid * z, doubt: [c, k / z, kk / z ** 2] };
  }

  /* ---------- Beats somebody else has already found ---------- */
  // These are { period, at, times, ok }: `times` is when each beat falls, and `ok` the stretches [from, to] that can be trusted.

  /** From a list of beats a computer heard, and the song's tempo if it's known; null if it isn't worth having. */
  function heard(beats, bpm = 0) {
    if (!Array.isArray(beats) || beats.length < 40 || !beats.every((t, i) => Number.isFinite(t) && (!i || t > beats[i - 1]))) return null;
    const gaps = beats.slice(1).map((t, i) => t - beats[i]), usual = middle(gaps);
    if (usual < 0.25 || usual > 1.7) return null;
    if (bpm > 0 && ![0.5, 1, 2].some((x) => Math.abs(usual / ((60 / bpm) * x) - 1) < 0.03)) return null;
    // A drummer speeds up a little. A computer that has lost the beat jumps.
    const calm = gaps.map((g, i) => Math.abs(g / middle(gaps.slice(Math.max(0, i - 4), i + 5)) - 1) < 0.12 && Math.abs(g / usual - 1) < 0.2);
    const times = [...beats], ok = [];
    let held = 0;
    for (let i = 0; i < calm.length; i++) {
      if (!calm[i]) continue;
      let j = i;
      while (j + 1 < calm.length && calm[j + 1]) j++;
      if (j - i >= 15) {
        // It hears in steps of a hundredth or two, so each beat is set by the few around it.
        for (let k = i; k <= j + 1; k++) {
          const near = [];
          for (let q = Math.max(i, k - 4); q <= Math.min(j + 1, k + 4); q++) near.push([q, beats[q]]);
          const l = line(near);
          times[k] = l.at + k * l.period;
        }
        ok.push([times[i], times[j + 1]]);
        held += j - i + 1;
      }
      i = j;
    }
    return held > gaps.length * 0.6 ? { period: middle(times.slice(1).map((t, i) => t - times[i])), at: times[0], times, ok } : null;
  }

  /** The same beats, moved to where somebody tapped them, and as often; null if the taps are for something else. */
  function moved(b, tapped, rounds) {
    const each = rounds.map((r) => warmed(r.taps).map((t) => t - (tapped.ahead[r.run] || 0))).filter((r) => r.length > 1), taps = each.flat();
    // Beats needn't come evenly, so it's the tempo where they tapped that counts, and not what happens between two rounds.
    const over = (f) => each.reduce((sum, r) => sum + f(Math.max(...r)) - f(Math.min(...r)), 0), here = over((t) => t) / over((t) => countAt(b, t)), step = [0.5, 1, 2].find((x) => Math.abs((tapped.period / here) / x - 1) < 0.04);
    if (!step) return null;
    let { times } = b;
    if (step === 0.5) times = times.flatMap((t, i) => (i + 1 < times.length ? [t, (t + times[i + 1]) / 2] : [t]));
    // Every other beat, when they tapped half as often: whichever half is nearer.
    const ways = step === 2 ? [0, 1].map((odd) => times.filter((_, i) => i % 2 === odd)) : [times];
    const tries = ways.map((ts) => {
      const way = { ...b, period: b.period * step, times: ts, at: ts[0] }, off = taps.filter((t) => sure(way, t)).map((t) => late(way, t));
      if (off.length < ENOUGH) return null;
      // Averaged round the clock, since half a beat late is also half a beat early.
      let x = 0, y = 0;
      for (const o of off) { x += Math.cos((o / way.period) * 2 * Math.PI); y += Math.sin((o / way.period) * 2 * Math.PI); }
      return { way, by: (Math.atan2(y, x) / (2 * Math.PI)) * way.period, tight: Math.hypot(x, y) / off.length };
    }).filter((w) => w && w.tight > 0.75).sort((a, b) => Math.abs(a.by) - Math.abs(b.by));
    if (!tries.length) return null;
    const { way, by } = tries[0];
    return { ...way, at: way.at + by, times: way.times.map((t) => t + by), ok: way.ok.map((s) => s.map((t) => t + by)) };
  }

  /** What all the taps come to, with the help of a heard beat if there is one. `alone`: only the last round fits it. */
  function join(rounds, bpm, b) {
    const all = solve(rounds, bpm);
    if (!b) return all;
    // A band that drifts can seem to change tempo between rounds, but the heard beat drifts with it.
    const last = rounds.slice(-1), alone = !!all.why, lead = alone ? solve(last, bpm) : all, m = lead.why ? null : moved(b, lead, alone ? last : rounds);
    return m ? { ...lead, ...m, alone } : all;
  }

  /** How many beats into the song `t` is, with a fraction. */
  function countAt(b, t) {
    if (!b.times) return (t - b.at) / b.period;
    const { times } = b, n = times.length;
    if (t <= times[0]) return (t - times[0]) / b.period;
    if (t >= times[n - 1]) return n - 1 + (t - times[n - 1]) / b.period;
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (times[m] <= t) lo = m; else hi = m; }
    return lo + (t - times[lo]) / (times[hi] - times[lo]);
  }
  /** When beat `n` falls; the other way round. */
  function when(b, n) {
    if (!b.times) return b.at + n * b.period;
    const last = b.times.length - 1, i = clamp(Math.floor(n), 0, last - 1);
    if (n <= 0) return b.times[0] + n * b.period;
    if (n >= last) return b.times[last] + (n - last) * b.period;
    return b.times[i] + (n - i) * (b.times[i + 1] - b.times[i]);
  }
  /** Whether the beat can be trusted at `t`. */
  function sure(b, t) {
    if (b.ok) return b.ok.some(([from, to]) => t >= from - 0.01 && t <= to + 0.01);
    const [from, to] = reach(b);
    return t >= from && t <= to;
  }

  /** The stretch of song, as [from, to], where the beat is sure enough to land things on. */
  function reach(b) {
    if (b.ok) return [b.ok[0][0], b.ok[b.ok.length - 1][1]];
    const [c, k, kk] = b.doubt, room = (SURE * b.period) ** 2, root = Math.sqrt(Math.max(0, k * k - kk * (c - room)));
    return [(-k - root) / kk, (-k + root) / kk].map((x) => b.at + (b.mid + x) * b.period);
  }

  /** How late `t` is for the beat nearest to it; negative is early. `parts` counts half beats (2) and so on. */
  function late(b, t, parts = 1) {
    return t - when(b, Math.round(countAt(b, t) * parts) / parts);
  }

  /**
   * Move each line with `move(line, i, last, sung)`, unless that would put words sung one after the other on top of each
   * other or the wrong way round. Such a line stays where it was. `last` is where the last word before it went, and
   * `sung` where that was sung. Voices that overlapped to begin with are free to go on doing so.
   */
  function inTurn(lines, move) {
    const starts = (l) => l.words.map((w) => w.start), next = [];
    for (let i = lines.length - 1, to = Infinity; i >= 0; i--) { next[i] = to; to = lines[i].words.length ? lines[i].words[0].start : to; }
    let last = -Infinity, sung = -Infinity;
    return lines.map((l, i) => {
      if (!l.words.length) return l;
      let to = move(l, i, last, sung);
      const old = [sung, ...starts(l), next[i]], now = [last, ...starts(to), next[i]];
      if (old.some((t, k) => k && t > old[k - 1] && now[k] <= now[k - 1])) to = l;
      last = to.words[to.words.length - 1].start; sung = old[old.length - 2];
      return to;
    });
  }

  // Words that were all but on the beat land exactly on it. The rest are the singer's business.
  function tighten(lines, b) {
    const near = Math.min(0.06, b.period * 0.11);
    return inTurn(lines, (l, i) => {
      if (!sure(b, l.start) || !sure(b, l.end)) return l;
      let before = i ? lines[i - 1].start : -1, moved = false;
      const words = l.words.map((w) => {
        const by = late(b, w.start, 2), start = w.start - by;
        const go = Math.abs(by) <= near && Math.abs(by) > 0.002 && start > before + 0.04 && start < w.end - 0.05;
        before = go ? start : w.start;
        if (go) moved = true;
        return go ? { ...w, start } : w;
      });
      if (!moved) return l;
      for (let k = 0; k < words.length - 1; k++) if (words[k].end > words[k + 1].start) words[k] = { ...words[k], end: Math.max(words[k].start + 0.03, words[k + 1].start) };
      return { ...l, words, start: words[0].start };
    });
  }

  const r3 = (x) => Math.round(x * 1000) / 1000;
  const pack = (rounds, bpm = 0, by = 0) => JSON.stringify({ v: 1, bpm, rounds: rounds.map((r) => [r.run, r.taps.map(r3)]), ...(by && { by: r3(by) }) });
  /** -> { rounds, bpm, by }, or null. `by`: how far a looked-up beat nobody has tapped was dragged. */
  function unpack(text) {
    try {
      const { v, rounds, bpm = 0, by = 0 } = JSON.parse(text), list = rounds.map(([run, taps]) => ({ run, taps }));
      if (v !== 1 || !Number.isFinite(by)) return null;
      if (!list.length) return by ? { rounds: [], bpm, by } : null;
      return list.every((r) => Number.isInteger(r.run) && r.taps.every(Number.isFinite)) && !solve(list, bpm).why ? { rounds: list, bpm, by: 0 } : null;
    } catch { return null; }
  }
  /** The same beat, `by` seconds later. */
  const shifted = (b, by) => (!b || !by ? b : { ...b, at: b.at + by, ...(b.times && { times: b.times.map((t) => t + by) }), ...(b.ok && { ok: b.ok.map((s) => s.map((t) => t + by)) }) });
  /** What to remember once a beat kept as `text` has been dragged `by` seconds. Taps move along, since that's where somebody says they belong. */
  function dragged(text, by) {
    const had = unpack(text) || { rounds: [], bpm: 0, by: 0 };
    if (had.rounds.length) return pack(had.rounds.map((r) => ({ run: r.run, taps: r.taps.map((t) => t + by) })), had.bpm);
    return r3(had.by + by) ? pack([], 0, had.by + by) : null;
  }
  /** The beat of a song, from what's kept of it and what was looked up. */
  function known(text, heard) {
    const kept = unpack(text);
    return !kept ? heard || null : kept.rounds.length ? join(kept.rounds, kept.bpm, heard) : shifted(heard || null, kept.by);
  }

  /**
   * The same lines with every word on the nearest beat, half beat or quarter beat, for words timed by hand or by guesswork.
   * A whole line is placed at once, so words keep their order and never share a spot. Beats are likelier than the gaps
   * between them. Lines too fast for that, or where nobody knows the beat, stay as they were.
   */
  const HAND = 0.055; // how far out a tapped word tends to be
  const REACH = 0.17; // further than this isn't a slip
  function place(l, b, lag, step) {
    const n = l.words.length, first = countAt(b, l.words[0].start - lag);
    if (!n || !sure(b, l.start) || !sure(b, l.end) || !Number.isFinite(first)) return null;
    let cost = 0, ways = null;
    const back = [];
    for (const w of l.words) {
      const t = w.start - lag, near = Math.round(countAt(b, t) / step), found = [];
      for (let k = near - 3; k <= near + 3; k++) {
        const at = when(b, k * step), off = at - t;
        if (Math.abs(off) > REACH) continue;
        const beats = k * step, odd = Number.isInteger(beats) ? 0 : Number.isInteger(beats * 2) ? 0.3 : 1.1;
        let from = null;
        if (ways) { for (const p of ways) if (p.k < k && (!from || p.sum < from.sum)) from = p; if (!from) continue; }
        found.push({ k, at, from, sum: (from ? from.sum : 0) + (off / HAND) ** 2 + odd });
      }
      if (!found.length) return null;
      back.push(ways = found);
    }
    let end = ways.reduce((a, c) => (c.sum < a.sum ? c : a));
    cost = end.sum;
    const at = Array(n);
    for (let i = n - 1; i >= 0; i--) { at[i] = end.at; end = end.from; }
    return { at, cost };
  }
  function snap(lines, b) {
    const step = b.period * 0.25 >= 0.1 ? 0.25 : 0.5;
    // People tap a little late, by about the same each time, and that shouldn't push words on to the wrong spot.
    let best = null;
    for (let lag = -0.1; lag <= 0.101; lag += 0.02) {
      const put = lines.map((l) => (l.words.length ? place(l, b, lag, step) : null));
      const cost = put.reduce((s, p, i) => s + (p ? p.cost : lines[i].words.length * 3), 0) + (lag / 0.06) ** 2;
      if (!best || cost < best.cost) best = { cost, put };
    }
    return inTurn(lines, (l, i, last, sung) => {
      const p = best.put[i];
      if (!p) return l;
      const at = [...p.at];
      // Two lines can want the same spot. If one was sung after the other, it stays after it, between the beats.
      if (l.words[0].start > sung) for (let k = 0; k < at.length && at[k] < last + 0.03; k++) {
        const next = at[k + 1] > last + 0.06 ? at[k + 1] : last + 0.12, own = l.words[k].start;
        last = at[k] = own > last + 0.03 && own < next - 0.03 ? own : (last + next) / 2;
      }
      const words = l.words.map((w, k) => {
        const start = at[k], next = at[k + 1] ?? Infinity;
        return { ...w, start, end: Math.max(start + 0.05, Math.min(next, w.end + start - w.start)) };
      });
      return { ...l, words, start: words[0].start, end: Math.max(l.end, words[words.length - 1].end) };
    });
  }

  /** The tempo people nod along to: 170 is felt as 85, and 55 as 110. */
  const felt = (bpm) => (bpm > 165 ? bpm / 2 : bpm < 65 ? bpm * 2 : bpm);

  const api = { felt, ENOUGH, snap, solve, heard, join, count: countAt, when, sure, reach, late, warmed, tighten, pack, unpack, shifted, dragged, known };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Beat = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
