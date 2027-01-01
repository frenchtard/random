// Listens to a recording and works out when every word of its lyrics starts and ends. Two models do the hearing: one parts the
// voice from the music (Demucs), the other tells which letters it sings (Meta's MMS aligner). They run in `listener.js`;
// everything around them is here. `helper/timing.py` does the same outside the browser, and the two should agree.
(function (root) {
  "use strict";

  const node = typeof module !== "undefined" && module.exports;
  const L = node ? require("./lyrics.js") : root.Lyrics;
  const RATE = 16000, FRAME = 320, HOP = FRAME / RATE; // the reader hears 50 slices a second
  const SUNG = 44100, PIECE = 343980; // what the parter wants: this rate, this many samples at a time
  const VOICED = 0.05; // how likely the letters of a middling word must sound. Singing gives about 0.24; silence 0.01; hiss, or a song without its singer, 0.04
  const SETTLED = 0.35; // fewer words than this that the listens agree on, and it isn't this song
  const SLOW = 1.7;
  const LETTERS = Object.fromEntries([..."-aienoutsrmkldghybpwcvjzf'qx"].map((c, i) => [c, i])), KINDS = 28;

  /** A song that can't be timed, and why, in words for the listener. */
  class Skip extends Error {}

  /* ---------- Sums ---------- */

  const sorted = (x) => Float64Array.from(x).sort();
  function middle(x) { const s = sorted(x), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; }
  function percentile(x, p) { const s = sorted(x), at = ((s.length - 1) * p) / 100, i = Math.floor(at); return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (at - i); }

  const SIZE = 4096, STEP = SIZE / 4, BINS = SIZE / 2;
  const cos = new Float64Array(BINS), sin = new Float64Array(BINS), flip = new Uint16Array(SIZE), hann = new Float64Array(SIZE);
  for (let i = 0; i < BINS; i++) { cos[i] = Math.cos((2 * Math.PI * i) / SIZE); sin[i] = Math.sin((2 * Math.PI * i) / SIZE); }
  for (let i = 0; i < SIZE; i++) { flip[i] = (flip[i >> 1] >> 1) | (i & 1 ? BINS : 0); hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / SIZE); }
  /** In place. `way` is 1 there and -1 back, without dividing by the size. */
  function fft(re, im, way) {
    for (let i = 0; i < SIZE; i++) { const j = flip[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let half = 1; half < SIZE; half *= 2) for (let k = 0, jump = BINS / half; k < half; k++) {
      const c = cos[k * jump], s = -way * sin[k * jump];
      for (let i = k; i < SIZE; i += half * 2) { const j = i + half, a = re[j] * c - im[j] * s, b = re[j] * s + im[j] * c; re[j] = re[i] - a; im[j] = im[i] - b; re[i] += a; im[i] += b; }
    }
  }

  /* ---------- The voice on its own ---------- */

  const FRAMES = Math.ceil(PIECE / STEP), AHEAD = 1536;
  /** Both channels of `mix` as the spectrum the parter reads: [left real, left imaginary, right real, right imaginary] x bins x frames. */
  function spectrum(mix) {
    const out = new Float32Array(4 * BINS * FRAMES), re = new Float64Array(SIZE), im = new Float64Array(SIZE), all = BINS * FRAMES, scale = 0.5 / Math.sqrt(SIZE);
    const mirror = (i) => (i < 0 ? -i : i >= PIECE ? 2 * PIECE - 2 - i : i);
    for (let t = 0; t < FRAMES; t++) {
      // A real signal needs only half a transform, so the two channels share one.
      for (let i = 0; i < SIZE; i++) { const at = mirror(t * STEP - AHEAD + i); re[i] = mix[at] * hann[i]; im[i] = mix[PIECE + at] * hann[i]; }
      fft(re, im, 1);
      for (let k = 0; k < BINS; k++) {
        const j = (SIZE - k) % SIZE, at = k * FRAMES + t;
        out[at] = (re[k] + re[j]) * scale; out[all + at] = (im[k] - im[j]) * scale;
        out[2 * all + at] = (im[k] + im[j]) * scale; out[3 * all + at] = (re[j] - re[k]) * scale;
      }
    }
    return out;
  }
  /** And back to sound, added to `wave`. */
  function unspectrum(spec, wave) {
    const re = new Float64Array(SIZE), im = new Float64Array(SIZE), all = BINS * FRAMES, scale = 1 / Math.sqrt(SIZE) / 1.5; // four windows, squared, add up to 1.5
    for (let t = 0; t < FRAMES; t++) {
      re.fill(0); im.fill(0);
      re[0] = spec[t]; im[0] = spec[2 * all + t];
      for (let k = 1; k < BINS; k++) {
        const at = k * FRAMES + t, a = spec[at], b = spec[all + at], c = spec[2 * all + at], d = spec[3 * all + at];
        re[k] = a - d; im[k] = b + c; re[SIZE - k] = a + d; im[SIZE - k] = c - b;
      }
      fft(re, im, -1);
      for (let i = 0, at = t * STEP - AHEAD; i < SIZE; i++, at++) if (at >= 0 && at < PIECE) { wave[at] += re[i] * hann[i] * scale; wave[PIECE + at] += im[i] * hann[i] * scale; }
    }
    return wave;
  }

  /** The singing in a recording, as one channel. `part(mix, spectrum)` is the model: -> { wave, spec } of the voice. */
  async function voice(left, right, part, tick = () => {}) {
    const n = left.length, out = new Float64Array(n), sum = new Float64Array(n), stride = Math.floor(0.75 * PIECE), half = PIECE / 2;
    let mean = 0, spread = 0;
    for (let i = 0; i < n; i++) mean += (left[i] + right[i]) / 2;
    mean /= n;
    for (let i = 0; i < n; i++) spread += ((left[i] + right[i]) / 2 - mean) ** 2;
    const std = Math.sqrt(spread / Math.max(1, n - 1)) + 1e-8, pieces = Math.ceil(n / stride);
    for (let p = 0; p < pieces; p++) {
      const from = p * stride, long = Math.min(PIECE, n - from), lead = (PIECE - long) >> 1, mix = new Float32Array(2 * PIECE);
      for (let i = 0, at = from - lead; i < PIECE; i++, at++) if (at >= 0 && at < n) { mix[i] = (left[at] - mean) / std; mix[PIECE + i] = (right[at] - mean) / std; }
      const { wave, spec } = await part(mix, spectrum(mix));
      const y = unspectrum(spec, Float64Array.from(wave));
      for (let i = 0; i < long; i++) { const w = Math.min(i + 1, PIECE - i) / half; out[from + i] += ((y[lead + i] + y[PIECE + lead + i]) / 2) * w; sum[from + i] += w; }
      tick((p + 1) / pieces);
    }
    return Float32Array.from(out, (x, i) => (x / sum[i]) * std + mean);
  }

  /** From the parter's rate to the reader's. */
  function resample(x) {
    const from = 441, to = 160, base = to * 0.99, out = new Float32Array(Math.ceil((x.length * to) / from)), reach = Math.ceil((6 * from) / base);
    const taps = Array.from({ length: to }, (_, i) => {
      const first = Math.floor((i * from) / to) - reach, w = new Float64Array(2 * reach + 2);
      for (let k = 0; k < w.length; k++) { const t = ((first + k) / from - i / to) * base, a = Math.PI * t; if (Math.abs(t) < 6) w[k] = ((t ? Math.sin(a) / a : 1) * Math.cos(a / 12) ** 2 * base) / from; }
      return { first, w };
    });
    for (let i = 0; i < out.length; i++) {
      const { first, w } = taps[i % to], at = Math.floor(i / to) * from + first; let y = 0;
      for (let k = Math.max(0, -at), end = Math.min(w.length, x.length - at); k < end; k++) y += x[at + k] * w[k];
      out[i] = y;
    }
    return out;
  }

  /** The same voice, `by` times slower and no lower: short overlapping pieces, each taken from where it best carries on from the one before. */
  function slowed(x, by = SLOW) {
    const size = 640, hop = size / 2, seek = 160, out = new Float32Array(Math.floor(x.length * by)), fade = new Float64Array(hop);
    for (let i = 0; i < hop; i++) fade[i] = 0.5 - 0.5 * Math.cos((Math.PI * (i + 0.5)) / hop);
    const X = (i) => (i >= 0 && i < x.length ? x[i] : 0);
    let last = 0; // where the piece before was taken from
    for (let i = 0; i < hop && i < out.length; i++) out[i] = X(i);
    for (let at = hop; at < out.length; at += hop) {
      const due = Math.round(at / by), next = last + hop; let best = -Infinity, pick = due;
      const score = (s, every) => { let dot = 0, power = 1e-9; for (let i = 0; i < hop; i += every) { const a = X(s + i); dot += a * X(next + i); power += a * a; } return dot / Math.sqrt(power); };
      for (let s = due - seek; s <= due + seek; s += 4) { const v = score(s, 4); if (v > best) { best = v; pick = s; } }
      best = -Infinity;
      for (let s = pick - 3, end = pick + 3; s <= end; s++) { const v = score(s, 1); if (v > best) { best = v; pick = s; } }
      for (let i = 0; i < hop && at + i < out.length; i++) out[at + i] = X(next + i) * (1 - fade[i]) + X(pick + i) * fade[i];
      last = pick;
    }
    return out;
  }

  /* ---------- Hearing letters ---------- */

  /** For every slice, how likely each letter is, as logarithms: slices x letters. `hear(sound)` is the model. */
  async function read(v, hear, tick = () => {}) {
    const size = 20 * RATE, pad = 2 * RATE, out = [];
    for (let a = 0; a < v.length; a += size) {
      const lo = Math.max(0, a - pad), hi = Math.min(v.length, a + size + pad), n = Math.floor(Math.min(size, v.length - a) / FRAME);
      if (hi - lo >= 800 && n) { const e = await hear(v.slice(lo, hi)), skip = ((a - lo) / FRAME) * KINDS; out.push(e.slice(skip, skip + n * KINDS)); }
      tick(Math.min(1, (a + size) / v.length));
    }
    const all = new Float32Array(out.reduce((s, e) => s + e.length, 0)); let at = 0;
    for (const e of out) { all.set(e, at); at += e.length; }
    return all;
  }

  /** What was heard in the slowed voice, back at the song's own pace, keeping the peak of every letter. */
  function quicken(E, T, by = SLOW) {
    const out = new Float32Array(T * KINDS), long = E.length / KINDS, row = new Float64Array(KINDS);
    for (let j = 0; j < T; j++) {
      const a = Math.floor(j * by), b = Math.min(long, Math.ceil((j + 1) * by)); row.fill(0);
      if (b > a) {
        let least = Infinity, mean = 0, loud = 0;
        for (let t = a; t < b; t++) { for (let k = 1; k < KINDS; k++) { const p = Math.exp(E[t * KINDS + k]); if (p > row[k]) row[k] = p; if (p > loud) loud = p; } const p = Math.exp(E[t * KINDS]); least = Math.min(least, p); mean += p / (b - a); }
        row[0] = loud > 0.3 ? least : mean;
      } else row[0] = 1;
      let sum = 0; for (const p of row) sum += p;
      for (let k = 0; k < KINDS; k++) out[j * KINDS + k] = Math.log(row[k] / sum + 1e-9);
    }
    return out;
  }

  /** Three goes at the same song: the voice, the voice slowed down, and the voice with some music left in. */
  async function listens(left, right, models, tick = () => {}) {
    const v = resample(await voice(left, right, models.part, (x) => tick(x * 0.4))), mix = resample(Float32Array.from(left, (x, i) => (x + right[i]) / 2));
    const first = await read(v, models.hear, (x) => tick(0.4 + x * 0.15)), T = first.length / KINDS;
    const slow = quicken(await read(slowed(v), models.hear, (x) => tick(0.55 + x * 0.27)), T);
    const some = await read(v.map((x, i) => x * 0.7 + mix[i] * 0.3), models.hear, (x) => tick(0.82 + x * 0.15));
    return { v, heard: [first, slow, some] };
  }

  /* ---------- Fitting the words to the sound ---------- */

  const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
  const TENS = "- - twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
  function number(digits) {
    const n = Number(digits);
    if (digits.length > 3) return digits.length === 4 && digits.slice(1) !== "000" ? number(digits.slice(0, 2)) + number(digits.slice(2)) : [...digits].map((c) => ONES[c]).join("");
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ONES[n % 10] : "");
    return `${ONES[Math.floor(n / 100)]}hundred${n % 100 ? number(String(n % 100)) : ""}`;
  }
  /** The letters to listen for. Everything is written the way it sounds in Latin letters (`latin` sees to that), numbers too. */
  function spell(word, latin = (s) => s) {
    const plain = word.replace(/[0-9]+/g, number).replace(/\u2019/g, "'").replace(/&/g, "and").normalize("NFKD").replace(/\p{M}/gu, (c) => (c <= "\u036f" ? "" : c)).normalize("NFC");
    return [...latin(plain).toLowerCase()].filter((c) => c !== "-" && c in LETTERS).map((c) => LETTERS[c]);
  }

  /** How loud the voice is every 10 ms, in dB below its loud parts. */
  function loudness(v, n) {
    const h = RATE / 100, power = new Float64Array(v.length + h * 3 + 1), d = new Float64Array(n);
    for (let i = 0; i < power.length - 1; i++) { const x = i >= h && i < h + v.length ? v[i - h] : 0; power[i + 1] = power[i] + x * x; }
    for (let i = 0; i < n; i++) { const at = Math.min(i * h, power.length - 1 - h * 3); d[i] = 10 * Math.log10((power[at + h * 3] - power[at]) / (h * 3) + 1e-12); }
    const top = percentile(d, 90);
    return d.map((x) => x - top);
  }

  /** The best way through all the letters, in order: for each slice, which letter it is, or which gap. -> Map { word: [first, last slice] }
   *  `near` and `windows` (one of each per line): when a line is due, and between which slices it has to be. */
  function place(E, letters, line, owner, still, near = null, windows = null) {
    const T = E.length / KINDS, N = letters.length, S = 2 * N + 1, INF = Infinity;
    // Between lines anything may be sung: an ad-lib, or words nobody wrote down.
    const gap = Array.from({ length: N + 1 }, (_, i) => !i || i === N || line[i] !== line[i - 1]);
    // A pause can't be inside a word. Otherwise a silent letter drifts off across it.
    const inside = Array.from({ length: N + 1 }, (_, i) => (i && i < N && owner[i] === owner[i - 1] ? 0.5 : 0));
    const lo = new Float64Array(S), hi = new Float64Array(S).fill(T), due = new Float64Array(S).fill(NaN), twice = new Uint8Array(S);
    for (let i = 0; i < N; i++) {
      const s = 2 * i + 1; twice[s] = !i || letters[i] === letters[i - 1] ? 1 : 0;
      if (!windows) continue;
      [lo[s], hi[s]] = windows[line[i]];
      if (i) { lo[s - 1] = windows[line[i - 1]][0]; hi[s - 1] = windows[line[i]][1]; }
      if (gap[i]) due[s] = near[line[i]] / HOP; // a line starts about where people said
    }
    for (let s = 0; s < S; s += 2) twice[s] = 1;
    const back = new Uint8Array(T * S); let score = new Float64Array(S).fill(-INF), next = new Float64Array(S);
    for (let t = 0; t < T; t++) {
      const row = t * KINDS, blank = Math.max(-9, E[row]), free = Math.max(blank, -1.5), from = t * S;
      for (let s = 0; s < S; s++) {
        let em;
        if (t < lo[s] || t >= hi[s] || (!t && s > 1)) em = -INF;
        else if (s & 1) { em = Math.max(-9, E[row + letters[s >> 1]]); if (due[s] === due[s]) em -= Math.min(20, 0.5 * (((t - due[s]) * HOP) / 0.35) ** 2); }
        else { em = gap[s >> 1] ? free : blank; if (still[t]) em -= inside[s >> 1]; }
        if (!t) { next[s] = em; continue; }
        let best = score[s], way = 0;
        if (s && score[s - 1] > best) { best = score[s - 1]; way = 1; }
        if (!twice[s] && score[s - 2] > best) { best = score[s - 2]; way = 2; }
        back[from + s] = way; next[s] = best + em;
      }
      [score, next] = [next, score];
    }
    let s = score[S - 1] >= score[S - 2] ? S - 1 : S - 2;
    if (!Number.isFinite(score[s])) return null;
    const path = new Int32Array(T), spans = new Map();
    for (let t = T - 1; t >= 0; t--) { path[t] = s; s -= back[t * S + s]; }
    for (let t = 0; t < T; t++) if (path[t] & 1) { const o = owner[path[t] >> 1], had = spans.get(o); if (had) had[1] = t; else spans.set(o, [t, t]); }
    return spans;
  }

  /** The model marks where a letter is surest, not where the voice takes a word up or lets it go. So between two words,
   *  look at the sound: a real pause, or else the dip where one runs into the next. -> Map { word: [start, end] } */
  function edges(spans, loud, hush) {
    const order = [...spans.keys()].sort((a, b) => a - b), starts = new Map(), ends = new Map(), n = loud.length;
    const most = (a, b) => { let m = -Infinity; for (let i = a; i < Math.min(b, n); i++) m = Math.max(m, loud[i]); return m; };
    for (let k = 0; k <= order.length; k++) {
      const was = k ? spans.get(order[k - 1]) : null, is = k < order.length ? spans.get(order[k]) : null;
      const a = was ? was[1] * 2 + 1 : 0, b = is ? is[0] * 2 : n, long = Math.max(0, Math.min(b + 1, n) - a);
      const floor = Math.max((was ? most(Math.max(0, Math.min(a - 12, was[0] * 2)), a + 1) : most(b, b + 12)) - 22, hush), pauses = [];
      for (let i = 0, run = 0; i < long; i++) { run = loud[a + i] < floor ? run + 1 : 0; if (run === 5) pauses.push([i - 4, i]); else if (run > 5) pauses[pauses.length - 1][1] = i; }
      let out, on;
      if (pauses.length) { out = a + pauses[0][0]; on = a + pauses[pauses.length - 1][1] + 1; }
      else if (!was || !is) { out = a + 2; on = Math.max(0, b - 4); }
      else if (long > 2) { let best = Infinity; for (let i = 0; i < long; i++) { const x = loud[a + i] + 0.15 * Math.abs(i - long + 5); if (x < best) { best = x; out = a + i; } } on = out; }
      else out = on = b;
      if (was) ends.set(order[k - 1], Math.max(out, a) / 100);
      if (is) starts.set(order[k], Math.min(on, b) / 100);
    }
    return new Map(order.map((o) => [o, [starts.get(o), Math.max(ends.get(o), starts.get(o) + 0.04)]]));
  }

  /** How likely the letters of a middling word sound where it was put. Something has to be put somewhere even in silence, and three
   *  goes at silence can agree. One mumbled word says nothing, so this is for the whole song. */
  function voiced(heard, letters, owner, start, end) {
    const of = new Map(); owner.forEach((o, i) => { if (!of.has(o)) of.set(o, []); of.get(o).push(letters[i]); });
    return middle([...of].map(([o, mine]) => middle(heard.map((E) => {
      const a = Math.max(0, Math.floor(start[o] / HOP) - 1), b = Math.min(E.length / KINDS, Math.ceil(end[o] / HOP) + 1);
      if (!(b > a)) return 0;
      return mine.reduce((sum, k) => { let m = -Infinity; for (let t = a; t < b; t++) m = Math.max(m, E[t * KINDS + k]); return sum + Math.exp(m); }, 0) / mine.length;
    }))));
  }

  /** `lines`: [{ text, start }], start being null if nobody has timed them. `models`: { part, hear }.
   *  -> { timing, shift }: the timing as `tap.js` packs it, and how far the recording is behind the lines' own times. */
  async function time({ left, right, lines, models, latin, tick = () => {} }) {
    lines = lines.map((l) => ({ ...l, words: L.splitWords(l.text) })).filter((l) => l.words.length);
    const words = lines.flatMap((l, i) => l.words.map((w) => ({ i, text: w.text }))), letters = [], owner = [];
    words.forEach((w, n) => { for (const c of spell(w.text, latin)) { letters.push(c); owner.push(n); } });
    if (letters.length < 12) throw new Skip("there aren't enough words to go by");
    const seconds = left.length / SUNG, line = owner.map((n) => words[n].i);
    if (seconds / HOP < 2 * letters.length * 0.6) throw new Skip("there are far more words than fit in it. It's probably another version");
    const { v, heard } = await listens(left, right, models, tick);
    if (heard.some((E) => E.some((x) => x !== x))) throw new Error("The models answered with nonsense");
    const T = heard[0].length / KINDS, loud = loudness(v, T * 2), hush = Math.min(-20, percentile(loud, 3) + 5), low = Math.max(hush, -26), still = Uint8Array.from({ length: T }, (_, t) => Math.max(loud[2 * t], loud[2 * t + 1]) < low);
    const goes = [], shifts = [], known = lines.every((l) => l.start != null);
    for (const E of heard) {
      let spans = place(E, letters, line, owner, still);
      if (!spans) continue;
      if (known) {
        const firsts = new Map();
        for (const n of [...spans.keys()].sort((a, b) => a - b)) if (!firsts.has(words[n].i)) firsts.set(words[n].i, spans.get(n)[0] * HOP);
        const off = [...firsts].map(([i, t]) => t - lines[i].start), shift = middle(off);
        // If most lines land where people put them, hold the strays near their own line and try again.
        if (off.filter((x) => Math.abs(x - shift) < 1.5).length / off.length > 0.5) {
          const near = lines.map((l) => l.start + shift), until = near.map((t, i) => Math.min(Math.min(i + 1 < near.length ? near[i + 1] : Infinity, t + 4 + lines[i].words.length) + 2.5, T * HOP));
          spans = place(E, letters, line, owner, still, near, near.map((t, i) => [(t - 2) / HOP, until[i] / HOP])) || spans;
          shifts.push(shift);
        }
      }
      goes.push(edges(spans, loud, hush));
    }
    if (goes.length < 3) throw new Skip("the words don't fit in it. It's probably another version");
    const start = [], end = [], sure = [];
    words.forEach((_, n) => {
      if (!goes[0].has(n)) { start.push(NaN); end.push(NaN); sure.push(false); return; }
      const at = goes.map((g) => g.get(n)), mid = middle(at.map((x) => x[0])), off = at.map((x) => Math.abs(x[0] - mid)).sort((a, b) => a - b);
      start.push(mid); end.push(middle(at.filter((x) => Math.abs(x[0] - mid) < 0.08).map((x) => x[1])));
      sure.push(off[1] < 0.08 && off[2] < 0.3); // the middle one is off by nothing. The second has to agree with it, and the third not be far
    });
    if (voiced(heard, letters, owner, start, end) < VOICED) throw new Skip("no singing could be heard in it");
    if (sure.filter(Boolean).length / sure.length < SETTLED) throw new Skip("it couldn't follow the singing. The words may be for another version, or the voice is too buried");
    // A word with nothing to listen for, like a dash, sits where the next one starts.
    // After the last word that could be heard there is no next one, so those follow on from its end.
    let last = words.length - 1; while (start[last] !== start[last]) last--;
    for (let n = last + 1; n < words.length; n++) start[n] = end[last];
    for (let n = last - 1; n >= 0; n--) if (start[n] !== start[n]) start[n] = start[n + 1];
    for (let n = 0, before = -1; n < words.length; n++) before = start[n] = Math.max(start[n], before + 0.02);
    const tidy = (x) => Math.round(x * 100) / 100, done = words.map((_, n) => {
      const a = start[n], b = Math.max(a + 0.02, Math.min(end[n] === end[n] ? Math.max(end[n], a + 0.05) : a + 0.05, n + 1 < words.length ? start[n + 1] : Infinity));
      return [tidy(a), tidy(b), ...(sure[n] ? [] : [1])];
    });
    let n = 0; tick(1);
    return { timing: { v: 1, exact: 1, rest: [], lines: lines.map((l) => [l.text, 0, l.words.map((w) => [w.text, w.space ? 1 : 0, ...done[n++]])]) }, shift: shifts.length ? tidy(middle(shifts)) : null };
  }

  const api = { RATE, SUNG, PIECE, FRAMES, BINS, HOP, FRAME, KINDS, LETTERS, Skip, spectrum, unspectrum, voice, resample, slowed, read, quicken, number, spell, loudness, place, edges, voiced, time };
  if (node) module.exports = api; else root.Ear = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
