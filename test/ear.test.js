const test = require("node:test");
const assert = require("node:assert/strict");
const Ear = require("../ear.js");
const { KINDS, HOP, FRAME, LETTERS } = Ear;

/** What a perfect ear would make of `spelling`, a letter for every slice. "-" is no letter, "." is silence. */
function said(spelling) {
  const E = new Float32Array(spelling.length * KINDS).fill(Math.log(0.002));
  [...spelling].forEach((c, t) => { E[t * KINDS + (LETTERS[c] ?? 0)] = Math.log(0.95); });
  return { E, still: Uint8Array.from(spelling, (c) => (c === "." ? 1 : 0)) };
}
function put(words, spelling, { lines = words.map(() => 0), near = null, windows = null } = {}) {
  const { E, still } = said(spelling), letters = [], owner = [];
  words.forEach((w, n) => { for (const c of w) { letters.push(LETTERS[c]); owner.push(n); } });
  const spans = Ear.place(E, letters, owner.map((n) => lines[n]), owner, still, near, windows);
  return spans && Object.fromEntries(spans);
}

test("words land on their letters", () => assert.deepEqual(put(["cab", "bad"], "---c-a--b---b-aa-d---"), { 0: [3, 8], 1: [12, 17] }));
test("a silent letter stays with its word", () => assert.ok(put(["cabe", "dad"], `-c-a-b-${".".repeat(30)}-d-a-d-`)[0][1] < 12));
test("an ad-lib between lines is left alone", () => assert.deepEqual(put(["cab", "fed"], "-c-a-b-----h-e-j--k-----f-e-d--", { lines: [0, 1] })[1], [24, 28]));
test("a line is looked for near its time", () => {
  const spelling = `-c-a-b-${"-".repeat(200)}-c-a-b-`;
  assert.deepEqual(put(["cab"], spelling, { near: [208 * HOP], windows: [[110, 214]] })[0], [208, 212]);
});
test("too many words for the sound fit nowhere", () => assert.equal(put(["cabbage"], "cab"), null));

test("a word ends where the voice stops, and one that runs into the next ends where it dips", () => {
  const loud = new Float64Array(200).fill(-60).fill(0, 20, 60).fill(0, 90, 140), flat = (m) => [...m.values()].flat().map((x) => Math.round(x * 100) / 100);
  assert.deepEqual(flat(Ear.edges(new Map([[0, [11, 20]], [1, [47, 60]]]), loud, -35)), [0.2, 0.6, 0.9, 1.4]);
  const run = new Float64Array(200).fill(-60).fill(0, 20, 140); run[80] = -9;
  assert.deepEqual(flat(Ear.edges(new Map([[0, [11, 35]], [1, [47, 60]]]), run, -35)), [0.2, 0.8, 0.8, 1.4]);
});

test("words are spelled the way they sound", () => {
  const out = (w, latin) => Ear.spell(w, latin).map((i) => Object.keys(LETTERS)[i]).join("");
  assert.deepEqual(["7", "42", "100", "305", "1999"].map((w) => out(w)), ["seven", "fortytwo", "onehundred", "threehundredfive", "nineteenninetynine"]);
  assert.equal(out("Don\u2019t\u2026"), "don't"); assert.equal(out("\u00c7a-va!"), "cava"); assert.equal(out("\u266a"), "");
  assert.equal(out("\u0434\u0430", (s) => s.replace("\u0434", "d").replace("\u0430", "a")), "da");
  const kana = "\u304c"; Ear.spell(kana, (s) => { assert.equal(s, kana, "marks that make another sound are left for whoever writes it in Latin letters"); return "ga"; });
});

/* ---------- The sound itself ---------- */

const noise = (n, seed = 1) => Float32Array.from({ length: n }, () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.4);
const far = (a, b, from = 0, to = a.length) => { let m = 0; for (let i = from; i < to; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };

test("a voice that's let straight through comes out as it went in, whatever the song's length", async () => {
  // A tone well inside the spectrum, so nothing is lost at its edges. Half comes back as sound, half as a spectrum, like the model's.
  const through = async (mix, spec) => ({ wave: mix.map((x) => x / 2), spec: spec.map((x) => x / 2) });
  for (const n of [30000, Ear.PIECE + 12345]) {
    const x = Float32Array.from({ length: n }, (_, i) => 0.3 * Math.sin(i * 0.06) + 0.1 * Math.sin(i * 0.31)), y = await Ear.voice(x, x, through);
    assert.equal(y.length, n); const off = far(x, y, 3000, n - 3000); assert.ok(off < 0.02, `${n}: off by ${off}`); // the first and last moments fade, as they do in the original
  }
});

test("resampling keeps a tone's pitch and height, and slowing keeps its pitch for longer", () => {
  const tone = (hz, rate, n) => Float32Array.from({ length: n }, (_, i) => Math.sin((2 * Math.PI * hz * i) / rate)), ups = (x) => x.reduce((s, v, i) => s + (i && v >= 0 && x[i - 1] < 0 ? 1 : 0), 0);
  const y = Ear.resample(tone(440, 44100, 44100)); assert.equal(y.length, 16000); assert.ok(far(y, tone(440, 16000, 16000), 100, 15900) < 1e-3);
  const slow = Ear.slowed(tone(200, 16000, 32000), 1.7); assert.equal(slow.length, 54400); assert.ok(Math.abs(ups(slow) / 3.4 - 200) < 3, String(ups(slow) / 3.4));
});

test("every slice is read once, and what was heard slowed down goes back to its own moment", async () => {
  const v = noise(47 * 16000 + 90), rows = [];
  const E = await Ear.read(v, async (x) => { const out = new Float32Array(Math.floor(x.length / FRAME) * KINDS); for (let t = 0; t < out.length / KINDS; t++) out[t * KINDS] = x[t * FRAME]; rows.push(x.length); return out; });
  assert.equal(E.length / KINDS, 47 * 50); assert.ok([0, 999, 1000, 2000, 2349].every((t) => E[t * KINDS] === v[t * FRAME])); assert.equal(Math.max(...rows), 24 * 16000);
  const slow = said("-".repeat(85) + "a" + "-".repeat(84)).E, back = Ear.quicken(slow, 100), best = [...Array(100).keys()].reduce((a, t) => (back[t * KINDS + 1] > back[a * KINDS + 1] ? t : a), 0);
  assert.equal(best, 50);
});

/* ---------- All of it, with a perfect ear standing in for the two models ---------- */

function sing(spelling, lines) {
  const v = new Float32Array(Math.round(spelling.length * HOP * Ear.SUNG)); for (let i = 0; i < v.length; i++) v[i] = /[-.]/.test(spelling[Math.floor(i / Ear.SUNG / HOP)] || "-") && /^[-.]*$/.test(spelling.slice(Math.max(0, Math.floor(i / Ear.SUNG / HOP) - 3), Math.floor(i / Ear.SUNG / HOP) + 4)) ? 0 : 0.3 * Math.sin(i * 0.05);
  let at = 0, go = 0; const n = spelling.length, slow = Array.from({ length: Math.floor(n * 1.7) }, (_, t) => spelling[Math.floor(t / 1.7)]).join("");
  const models = {
    part: async (mix) => ({ wave: mix, spec: new Float32Array(4 * Ear.BINS * Ear.FRAMES) }),
    // Each go starts over. It's handed a little of what came before, except at the start.
    hear: async (x) => { const all = [spelling, slow, spelling][go], from = Math.max(0, at - 100), long = Math.floor(x.length / FRAME), e = said(all.slice(from, from + long).padEnd(long, "-")).E; at += 1000; if (at >= all.length) { at = 0; go++; } return e; },
  };
  return Ear.time({ left: v, right: v, lines, models });
}
const words = (r) => r.timing.lines.flatMap((l) => l[2]);

test("words with no letters still get a time, and all of them stay in order", async () => {
  const spelling = `${"-".repeat(20)}p-a-p-e-r--b-o-a-t-s--r-i-s-e${"-".repeat(60)}`;
  for (const texts of [["paper boats rise", "\u266a \u266a"], ["\u266a \u266a", "paper boats rise"], ["paper \u266a \u266a", "boats rise \u266a \u266a \u266a"]]) {
    const r = await sing(spelling, texts.map((text) => ({ text, start: null }))), got = words(r);
    assert.ok(got.every(([, , a, b], i) => Number.isFinite(a) && b > a && (!i || a >= got[i - 1][2])), JSON.stringify(got)); assert.equal(r.shift, null);
    assert.ok(Math.abs(got.find((w) => w[0] === "paper")[2] - 0.4) < 0.08);
  }
});

test("how far the file runs behind the lines is measured, and the app can read the result", async () => {
  const one = (w) => [...w].join("-"), rest = "-".repeat(120), spelling = `${rest}${one("paper")}--${one("boats")}${rest}${one("violet")}--${one("lamps")}${rest}`;
  const first = 120 * HOP, second = (spelling.indexOf("v-i") * HOP), r = await sing(spelling, [{ text: "paper boats", start: first - 1 }, { text: "violet lamps", start: second - 1 }]);
  assert.ok(Math.abs(r.shift - 1) < 0.05, String(r.shift));
  const store = new Map(), shelf = { get: (k) => store.get(k) ?? null, set: (k, v) => { store.set(k, v); return true; } }, Heard = require("../heard.js");
  const length = spelling.length * HOP, song = { title: "Boats", artists: ["A"], length, ...r };
  assert.equal(Heard.keep(shelf, [song]).kept, 1); assert.equal(Heard.find(shelf, { title: "Boats", artists: ["A"], duration: length }).lines.length, 2);
});

test("silence is never timed", async () => {
  // Three goes at nothing agree perfectly, since the words have to go somewhere.
  for (const nothing of [".".repeat(500), `${"-".repeat(200)}x-x-q-x${"-".repeat(300)}`]) for (const start of [null, 2])
    await assert.rejects(sing(nothing, ["paper boats rise", "violet lamps shine"].map((text, i) => ({ text, start: start && start + i * 3 }))), (e) => e instanceof Ear.Skip && /no singing/.test(e.message));
});

test("songs it can't do are turned down before any listening", async () => {
  const v = new Float32Array(44100 * 2);
  await assert.rejects(Ear.time({ left: v, right: v, lines: [{ text: "hi", start: 0 }] }), /aren't enough words/);
  await assert.rejects(Ear.time({ left: v, right: v, lines: Array.from({ length: 20 }, () => ({ text: "paper boats rise", start: null })) }), /far more words/);
  await assert.rejects(Ear.time({ left: new Float32Array(44100 * 9), right: new Float32Array(44100 * 9), lines: [{ text: "paper boats rise", start: null }], models: { part: async (m) => ({ wave: m, spec: new Float32Array(4 * Ear.BINS * Ear.FRAMES) }), hear: async (x) => new Float32Array(Math.floor(x.length / FRAME) * KINDS).fill(NaN) } }), /nonsense/);
});
