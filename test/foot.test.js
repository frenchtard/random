const test = require("node:test"), assert = require("node:assert/strict"), Foot = require("../foot.js"), Heard = require("../heard.js"), Beat = require("../beat.js");

/** What the networks say of a song with beats at `times`: a soft peak at each, and a murmur in between. */
const felt = (times, seconds, clear = 0.7, hum = 0.02) => Float64Array.from({ length: seconds * 100 }, (_, t) => Math.max(hum, ...times.filter((b) => Math.abs(b * 100 - t) < 5).map((b) => clear * Math.exp(-(((b * 100 - t) / 1.5) ** 2)))));
const played = (seconds, gap) => { const out = [0.4]; while (out.at(-1) < seconds - 1) out.push(out.at(-1) + gap(out.at(-1), out.length)); return out; };
const check = (real, name) => {
  const f = felt(real, 60), got = Foot.follow(f);
  assert.ok(Math.abs(got.length - real.length) <= 1, `${name}: ${got.length} of ${real.length}`);
  for (const b of real.slice(1, -1)) assert.ok(got.some((g) => Math.abs(g / 100 - b) < 0.01), `${name}: the beat at ${b}`);
  return Foot.trust(got, f);
};

test("beats are found whether or not they come evenly", () => {
  assert.equal(check(played(60, () => 0.5), "steady").length, 1);
  assert.equal(check(played(60, (t) => 0.62 + 0.08 * Math.sin(t / 4)), "drifting").length, 1);
  assert.equal(check(played(60, (t) => 0.75 - t * 0.005), "speeding up").length, 1);
  assert.equal(check(played(60, (t, i) => 0.55 * (i % 2 ? 1.06 : 0.94)), "limping").length, 1);
  const two = check(played(60, (t) => (t < 30 ? 0.66 : 0.43)), "another tempo half way");
  assert.ok(two.length === 2 && two[0][1] <= two[1][0], "each tempo is trusted by itself");
});

test("a missed beat is filled in, and a noise between two isn't one", () => {
  const real = played(60, () => 0.5), f = felt(real.filter((_, i) => i % 11 !== 5), 60); f[1023] = 0.5;
  const got = Foot.follow(f).map((g) => g / 100);
  assert.ok(real.slice(1, -1).every((b) => got.some((g) => Math.abs(g - b) < 0.04)) && got.length <= real.length + 1);
});

test("where there's no beat to speak of, none is claimed", () => {
  for (const f of [felt([], 60), new Float64Array(6000), new Float64Array(50), felt(played(60, () => 0.5), 60, 0.12)]) assert.deepEqual(Foot.trust(Foot.follow(f), f), []);
  const real = played(60, () => 0.5), f = felt(real, 60); for (let t = 2500; t < 4000; t++) f[t] = 0.03;
  const got = Foot.follow(f), ok = Foot.trust(got, f).map(([i, j]) => [got[i] / 100, got[j] / 100]);
  assert.ok(ok.length === 2 && ok[0][1] < 27 && ok[1][0] > 38, "a quiet middle isn't trusted");
});

test("it looks at 266 things a hundred times a second", () => {
  const x = new Float32Array(44100); for (let i = 22050; i < 44100; i++) x[i] = Math.sin((2 * Math.PI * 1000 * i) / 44100);
  const { seen, across, frames } = Foot.look(x), n = Foot.bands(1024).length;
  assert.deepEqual([across, frames], [266, 100]);
  for (const size of [1024, 2048, 4096]) for (const [, w] of Foot.bands(size)) assert.ok(Math.abs(w.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  const row = (t) => seen.subarray(t * across, t * across + n), top = row(80).indexOf(Math.max(...row(80))), [from, w] = Foot.bands(1024)[top];
  assert.ok(from * 43.07 < 1100 && (from + w.length) * 43.07 > 900, "the loudest band is where the tone is");
  const grown = (t) => seen.subarray(t * across + n, t * across + 2 * n).reduce((a, b) => a + b, 0);
  assert.ok(grown(50) > 20 * (grown(80) + 0.01) && row(20).every((v) => v === 0), "and it only grows where it starts");
});

/* The networks, made up, and worked out the long way round. */
const SIZE = Foot.NETS * ([266, 50, 50].reduce((n, x) => n + 2 * (x * 100 + 25 * 100 + 100 + 75), 0) + 51);
const half = (v) => { if (!v) return 0; const s = v < 0 ? 32768 : 0, a = Math.abs(v), e = Math.floor(Math.log2(a)); return s | ((e + 15) << 10) | Math.floor((a / 2 ** e - 1) * 1024); };
const whole = (h) => (h & 32768 ? -1 : 1) * (h & 31744 ? 2 ** (((h >> 10) & 31) - 15) * (1 + (h & 1023) / 1024) : 0);
test("the networks are run the way they were trained", () => {
  let seed = 7; const some = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648 - 0.5) * 0.4, bytes = new Uint8Array(SIZE * 2), view = new DataView(bytes.buffer), w = [];
  for (let i = 0; i < SIZE; i++) { const h = half(some()); view.setUint16(2 * i, h, true); w.push(whole(h)); }
  const frames = 6, seen = Float32Array.from({ length: frames * 266 }, (_, i) => (i % 3 ? Math.abs(some()) * 5 : 0)), sig = (x) => 1 / (1 + Math.exp(-x)); let at = 0;
  const take = (n) => w.slice(at, (at += n)), sum = Array(frames).fill(0);
  for (let net = 0; net < Foot.NETS; net++) {
    let x = Array.from({ length: frames }, (_, t) => [...seen.subarray(t * 266, t * 266 + 266)]);
    for (let layer = 0; layer < 3; layer++) {
      const ways = [1, -1].map((way) => {
        const wide = x[0].length, W = take(wide * 100), R = take(2500), B = take(100), P = take(75), rows = []; let h = Array(25).fill(0), c = Array(25).fill(0);
        for (const v of way > 0 ? x : [...x].reverse()) {
          const z = B.map((b, g) => b + v.reduce((s, a, j) => s + a * W[j * 100 + g], 0) + h.reduce((s, a, j) => s + a * R[j * 100 + g], 0));
          const now = c.map((old, k) => Math.tanh(z[50 + k]) * sig(z[k] + old * P[k]) + old * sig(z[25 + k] + old * P[25 + k]));
          h = now.map((n, k) => Math.tanh(n) * sig(z[75 + k] + n * P[50 + k])); c = now; rows.push(h);
        }
        return way > 0 ? rows : rows.reverse();
      });
      x = ways[0].map((r, t) => [...r, ...ways[1][t]]);
    }
    const last = take(50), [b] = take(1); x.forEach((r, t) => { sum[t] += sig(b + r.reduce((s, a, j) => s + a * last[j], 0)) / Foot.NETS; });
  }
  const got = Foot.feel({ seen, across: 266, frames }, bytes);
  got.forEach((g, t) => assert.ok(Math.abs(g - sum[t]) < 1e-5, `${g} should be ${sum[t]}`));
  assert.throws(() => Foot.feel({ seen, across: 266, frames }, new Uint8Array(SIZE * 2 + 2)), /networks/);
});

test("the beat is kept with the song, moves with it, and is dropped if it's been tampered with", () => {
  const kept = new Map(), store = { get: (k) => kept.get(k) ?? null, set: (k, v) => (v == null ? kept.delete(k) : kept.set(k, v), true) };
  const times = Array.from({ length: 41 }, (_, i) => 3 + (i < 20 ? i * 0.5 : 10 + (i - 20) * 0.4)), track = { title: "Lanterns", artists: ["Nobody"], duration: 100 };
  const song = (beat, length = 100) => ({ title: "Lanterns", artists: ["Nobody"], length, shift: 2, timing: { v: 1, rest: [], lines: [["river", 0, [["river", 1, 2, 3]]]] }, beat });
  Heard.keep(store, [song({ times, ok: [[0, 20], [20, 40]] })]);
  const { beat } = Heard.find(store, track);
  assert.ok(Beat.sure(beat, 4) && Beat.sure(beat, 20) && !Beat.sure(beat, 30)); assert.equal(Beat.when(beat, 21), times[21]);
  assert.equal(Math.round(beat.period * 10) / 10 === 0.5 || Math.round(beat.period * 10) / 10 === 0.4, true);
  Heard.forget(store); Heard.keep(store, [song({ times, ok: [[0, 40]] }, 102)]);
  assert.equal(Beat.when(Heard.find(store, track).beat, 0), 1, "a copy that starts later");
  for (const bad of [{ times }, { times, ok: [] }, { times, ok: [[0, 41]] }, { times, ok: [[5, 2]] }, { times: [1, 1, 2], ok: [[0, 2]] }, { times: ["1", 2, 3], ok: [[0, 2]] }, 7]) {
    Heard.keep(store, [song(bad, 102)]); const got = Heard.find(store, track); assert.equal(got.beat, null, JSON.stringify(bad).slice(-30)); assert.equal(got.lines[0].text, "river");
  }
});

test("tapping along to a beat that isn't even puts it right everywhere", () => {
  const real = played(120, (t) => 0.5 + 0.12 * Math.sin(t / 12)), heard = { period: 0.5, at: real[0] + 0.15, times: real.map((t) => t + 0.15), ok: [[real[0] + 0.15, real.at(-1) + 0.15]] };
  const at = real.findIndex((t) => t > 18), one = Beat.join([{ run: 0, taps: real.slice(at, at + 10) }], 0, heard); // where it's slowest
  assert.ok(!one.why && one.times); for (const i of [5, 100, 200]) assert.ok(Math.abs(Beat.late(one, real[i])) < 0.03, `beat ${i}`);
});

test("two rounds at one tempo keep the other tempo between them", () => {
  const times = [0]; while (times.at(-1) < 40) { const t = times.at(-1); times.push(Math.round((t + (t >= 10 && t < 20 ? 0.4 : 0.5)) * 1000) / 1000); }
  const heard = { period: 0.5, at: 0, times, ok: [[0, times.at(-1)]] }, ten = (from) => Array.from({ length: 10 }, (_, i) => from + i * 0.5);
  for (const rounds of [[2], [22], [2, 22]]) {
    const b = Beat.join(rounds.map((t, run) => ({ run, taps: ten(t) })), 0, heard);
    assert.ok(b.times && b.times.length === times.length, `tapped at ${rounds}`);
    for (const t of [5, 10.8, 15.2, 30]) assert.ok(Math.abs(Beat.late(b, t)) < 0.02, `${t} after tapping at ${rounds}`);
  }
});
