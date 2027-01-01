// Taps along to a song: hears where every beat falls, whether or not they come evenly.
// What it hears with are the eight small networks that madmom (Böck, Krebs and Widmer) finds beats with, and it picks the
// beats out the way madmom does. `listener.js` runs this in its worker and brings the networks.
(function (root) {
  "use strict";

  const SUNG = 44100, STEP = 441; // it looks at the song a hundred times a second
  const SIZES = [1024, 2048, 4096], WIDE = 25, NETS = 8;

  /* ---------- What it looks at ---------- */

  /** A Fourier transform of `size`, in place. */
  function transform(size) {
    const half = size / 2, cos = new Float64Array(half), sin = new Float64Array(half), flip = new Uint16Array(size);
    for (let i = 0; i < half; i++) { cos[i] = Math.cos((2 * Math.PI * i) / size); sin[i] = Math.sin((2 * Math.PI * i) / size); }
    for (let i = 0; i < size; i++) flip[i] = (flip[i >> 1] >> 1) | (i & 1 ? half : 0);
    return (re, im) => {
      for (let i = 0; i < size; i++) { const j = flip[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      for (let n = 1; n < size; n *= 2) for (let k = 0, jump = half / n; k < n; k++) {
        const c = cos[k * jump], s = -sin[k * jump];
        for (let i = k; i < size; i += n * 2) { const j = i + n, a = re[j] * c - im[j] * s, b = re[j] * s + im[j] * c; re[j] = re[i] - a; im[j] = im[i] - b; re[i] += a; im[i] += b; }
      }
    };
  }

  /** Overlapping bands, six to an octave: [[first bin, weights]]. */
  function bands(size) {
    const near = new Set();
    for (let k = Math.floor(6 * Math.log2(30 / 440)); k < Math.ceil(6 * Math.log2(17000 / 440)); k++) {
      const f = 440 * 2 ** (k / 6);
      if (f < 30 || f > 17000) continue;
      const at = (f * size) / SUNG, up = Math.min(size / 2 - 1, Math.max(1, Math.ceil(at)));
      near.add(at - (up - 1) < up - at ? up - 1 : up);
    }
    const bins = [...near].sort((a, b) => a - b), out = [];
    for (let i = 0; i + 3 <= bins.length; i++) {
      let [from, mid, to] = bins.slice(i, i + 3);
      if (to - from < 2) { mid = from; to = from + 1; }
      const w = Array.from({ length: to - from }, (_, j) => (j < mid - from ? j / (mid - from) : 1 - (j - mid + from) / (to - mid))), sum = w.reduce((a, b) => a + b, 0);
      out.push([from, w.map((x) => x / sum)]);
    }
    return out;
  }

  /** How loud each band is, and by how much it just grew, in windows of three sizes. -> { seen, across, frames } */
  function look(x) {
    const frames = Math.ceil(x.length / STEP), plans = SIZES.map((size) => ({ size, bands: bands(size) })), across = plans.reduce((n, p) => n + 2 * p.bands.length, 0), seen = new Float32Array(frames * across);
    let col = 0;
    for (const { size, bands: all } of plans) {
      const go = transform(size), re = new Float64Array(size), im = new Float64Array(size), hann = Float64Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1)));
      const back = Math.max(1, Math.round((size / 2 - hann.findIndex((h) => h > 0.5 * hann[size / 2])) / STEP)), one = new Float64Array(size / 2), two = new Float64Array(size / 2), n = all.length;
      for (let t = 0; t < frames; t += 2) {
        // Two moments share a transform, since sound has no imaginary part.
        for (let i = 0, at = t * STEP - size / 2; i < size; i++, at++) { re[i] = at >= 0 && at < x.length ? x[at] * hann[i] : 0; const b = at + STEP; im[i] = b >= 0 && b < x.length ? x[b] * hann[i] : 0; }
        go(re, im);
        for (let k = 0; k < size / 2; k++) { const j = (size - k) % size, a = re[k] + re[j], b = im[k] - im[j], c = im[k] + im[j], d = re[j] - re[k]; one[k] = Math.sqrt(a * a + b * b) / 2; two[k] = Math.sqrt(c * c + d * d) / 2; }
        for (let b = 0; b < n; b++) {
          const [from, w] = all[b]; let p = 0, q = 0;
          for (let j = 0; j < w.length; j++) { p += one[from + j] * w[j]; q += two[from + j] * w[j]; }
          seen[t * across + col + b] = Math.log10(1 + p);
          if (t + 1 < frames) seen[(t + 1) * across + col + b] = Math.log10(1 + q);
        }
      }
      for (let t = back; t < frames; t++) for (let b = 0; b < n; b++) seen[t * across + col + n + b] = Math.max(0, seen[t * across + col + b] - seen[(t - back) * across + col + b]);
      col += 2 * n;
    }
    return { seen, across, frames };
  }

  /* ---------- What it makes of it ---------- */

  /** Half-precision numbers, as they're stored. */
  function widen(bytes) {
    const half = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), out = new Float32Array(bytes.byteLength / 2);
    for (let i = 0; i < out.length; i++) { const h = half.getUint16(2 * i, true), e = (h >> 10) & 31, m = h & 1023; out[i] = (h & 32768 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * (m / 1024)); }
    return out;
  }
  const sigmoid = (x) => 1 / (1 + Math.exp(-x));

  /** Adds `n` numbers of `x`, each times its row of `W`, to `z`. Four rows at a time, since this is where nearly all the work is. */
  function gather(z, x, from, n, W) {
    const G = z.length; let j = 0;
    for (; j + 4 <= n; j += 4) {
      const a = x[from + j], b = x[from + j + 1], c = x[from + j + 2], d = x[from + j + 3], A = j * G, B = A + G, C = B + G, D = C + G;
      if (a !== 0 || b !== 0 || c !== 0 || d !== 0) for (let g = 0; g < G; g++) z[g] += a * W[A + g] + b * W[B + g] + c * W[C + g] + d * W[D + g];
    }
    for (; j < n; j++) { const a = x[from + j], A = j * G; for (let g = 0; g < G; g++) z[g] += a * W[A + g]; }
  }

  /** One layer of memory cells, run one way through the song, writing to every other half row of `out`. */
  function cells(x, across, frames, weigh, out, way) {
    const G = 4 * WIDE, W = weigh(across * G), R = weigh(WIDE * G), B = weigh(G), P = weigh(3 * WIDE), z = new Float32Array(G), was = new Float32Array(WIDE), held = new Float32Array(WIDE), shift = way > 0 ? 0 : WIDE;
    for (let n = 0, t = way > 0 ? 0 : frames - 1; n < frames; n++, t += way) {
      z.set(B);
      gather(z, x, t * across, across, W); gather(z, was, 0, WIDE, R);
      for (let c = 0; c < WIDE; c++) {
        const old = held[c], now = Math.tanh(z[2 * WIDE + c]) * sigmoid(z[c] + old * P[c]) + old * sigmoid(z[WIDE + c] + old * P[WIDE + c]);
        held[c] = now; was[c] = Math.tanh(now) * sigmoid(z[3 * WIDE + c] + now * P[2 * WIDE + c]);
        out[2 * WIDE * t + shift + c] = was[c];
      }
    }
  }

  /** How much each hundredth of a second sounds like a beat, from 0 to 1. */
  function feel({ seen, across, frames }, bytes, tick = () => {}) {
    const all = widen(bytes), sum = new Float64Array(frames); let at = 0;
    const weigh = (n) => all.subarray(at, (at += n));
    for (let net = 0; net < NETS; net++) {
      let x = seen, wide = across;
      for (let layer = 0; layer < 3; layer++) { const out = new Float32Array(frames * 2 * WIDE); cells(x, wide, frames, weigh, out, 1); cells(x, wide, frames, weigh, out, -1); x = out; wide = 2 * WIDE; }
      const w = weigh(2 * WIDE), [b] = weigh(1);
      for (let t = 0; t < frames; t++) { let z = b; for (let j = 0; j < 2 * WIDE; j++) z += x[t * 2 * WIDE + j] * w[j]; sum[t] += sigmoid(z); }
      tick((net + 1) / NETS);
    }
    if (at !== all.length) throw new Error("These aren't the networks for hearing beats");
    return sum.map((s) => s / NETS);
  }

  /* ---------- Tapping along ---------- */

  const FASTEST = 28, SLOWEST = 109; // hundredths of a second from one beat to the next: 215 to 55 a minute
  const FAITH = 40; // how much it takes to believe the tempo changed. madmom has 100, for music that hardly does

  /** The run of beats that explains `felt` best, with a tempo that may change a little at every one. -> [hundredths of a second] */
  function follow(felt) {
    let from = 0, to = felt.length;
    while (from < to && felt[from] < 0.05) from++;
    while (to > from && felt[to - 1] < 0.05) to--;
    const T = to - from, K = SLOWEST - FASTEST + 1;
    if (T < 2 * SLOWEST) return [];
    // Adding up what it would mean for every moment to be on a beat, or off it, makes any stretch a matter of two differences.
    const on = new Float64Array(T + 1), off = new Float64Array(T + 1);
    for (let t = 0; t < T; t++) { const p = Math.min(1 - 1e-7, Math.max(1e-7, felt[from + t])); on[t + 1] = on[t] + Math.log(p); off[t + 1] = off[t] + Math.log((1 - p) / 15); }
    const edge = Array.from({ length: K }, (_, i) => Math.ceil((FASTEST + i) / 16)), turn = new Float64Array(K * K);
    for (let a = 0; a < K; a++) { let sum = 0; for (let b = 0; b < K; b++) sum += turn[a * K + b] = Math.exp(-FAITH * Math.abs((FASTEST + b) / (FASTEST + a) - 1)); for (let b = 0; b < K; b++) turn[a * K + b] = Math.log(turn[a * K + b] / sum); }
    /** How well `a` to `b` goes with a beat of `i` that began at `s`, perhaps before the song did. */
    const fits = (s, i, a, b) => { const e = Math.min(b, Math.max(a, s + edge[i])); return on[e] - on[a] + off[b] - off[e]; };
    const best = new Float64Array((T + 1) * K).fill(-Infinity), back = new Uint8Array((T + 1) * K).fill(255), done = new Float64Array(K);
    for (let t = 0; t <= T; t++) {
      for (let i = 0; i < K; i++) { const s = t - FASTEST - i; done[i] = s < 0 ? fits(s, i, 0, t) : best[s * K + i] + fits(s, i, s, t); }
      for (let i = 0; i < K; i++) { let top = -Infinity, who = 255; for (let j = 0; j < K; j++) { const v = done[j] + turn[j * K + i]; if (v > top) { top = v; who = j; } } best[t * K + i] = top; back[t * K + i] = who; }
    }
    let end = null, top = -Infinity;
    for (let s = Math.max(0, T - SLOWEST); s < T; s++) for (let i = 0; i < K; i++) if (s + FASTEST + i >= T) { const v = best[s * K + i] + fits(s, i, s, T); if (v > top) { top = v; end = [s, i]; } }
    const beats = [];
    for (let [s, i] = end; s >= 0; ) { beats.push([s, edge[i]]); const before = back[s * K + i]; s -= FASTEST + before; i = before; }
    return beats.reverse().map(([s, wide]) => {
      let at = from + s;
      for (let t = at; t < Math.min(to, from + s + wide); t++) if (felt[t] > felt[at]) at = t;
      // The top of the curve is between two looks.
      const a = felt[at - 1], b = felt[at], c = felt[at + 1], bend = a - 2 * b + c;
      return at + (b >= a && b >= c && bend < 0 ? (a - c) / (2 * bend) : 0);
    });
  }

  const CLEAR = 0.22; // what nine beats in a row come to, on average, in music that has one. Noise and talk stay under it
  const JUMP = 1.2; // a player drifts from one beat to the next, but by less than this

  /** The stretches, as [first beat, last beat], where it's surely a beat and not a guess. `beats`: as `follow` gives them. */
  function trust(beats, felt) {
    const loud = beats.map((b) => felt[Math.round(b)]), ok = [];
    const clear = loud.map((_, i) => { const near = loud.slice(Math.max(0, i - 4), i + 5); return near.reduce((a, b) => a + b, 0) / near.length >= CLEAR; });
    for (let i = 0; i < beats.length; i++) {
      if (!clear[i]) continue;
      let j = i;
      const gap = (k) => beats[k + 1] - beats[k], even = (k) => k === i || Math.max(gap(k) / gap(k - 1), gap(k - 1) / gap(k)) < JUMP;
      while (j + 1 < beats.length && clear[j + 1] && even(j)) j++;
      if (j - i >= 11) ok.push([i, j]);
      if (j > i) i = j - 1; // where the tempo jumps, one stretch's last beat is the next one's first
    }
    return ok;
  }

  /** The beats of a song: { times: [seconds], ok: [[first, last]] }, or null if it hasn't got any to speak of. `bytes`: the networks. */
  function tap({ left, right, bytes, tick }) {
    const felt = feel(look(left.map((x, i) => (x + right[i]) / 2)), bytes, tick), beats = follow(felt), ok = trust(beats, felt);
    return ok.length ? { times: beats.map((at) => Math.round((at * STEP * 1000) / SUNG) / 1000), ok } : null;
  }

  const api = { SUNG, STEP, NETS, WIDE, bands, look, feel, follow, trust, tap };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Foot = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
