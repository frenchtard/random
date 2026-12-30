const test = require("node:test"), assert = require("node:assert/strict");
const Moves = require("../moves.js"), Sense = require("../sense.js");
const times = Array.from({ length: 160 }, (_, i) => i * 0.05), letters = 6;
const each = (play, visit, level = 0) => { for (const u of times) for (let k = 0; k < letters; k++) visit(play(u, k, letters, 0.8, (k * 0.37) % 1, (k - 2.5) * 0.6, level, 0.5), u, k); };

test("every word that acts has a move, and every move a word", () => {
  assert.deepEqual(Object.keys(Moves.ACTS).sort(), [...Sense.acts].sort());
});

test("no move breaks, flings a letter away or hides it for good", () => {
  const own = Array.from({ length: 60 }, (_, i) => [`own ${i}`, Moves.compose(i * 7919 + 1, i % 2 === 0)]);
  for (const [name, play] of [...Object.entries(Moves.ACTS), ...own]) for (const level of [0, 3]) each(play, (p, u, k) => {
    assert.equal(p.length, 6, name);
    assert.ok(p.every(Number.isFinite), `${name} at ${u}, letter ${k}: ${p}`);
    assert.ok(Math.abs(p[0]) < 1.7 && Math.abs(p[1]) < 1.7, `${name} strays: ${p}`);
    assert.ok(p[5] >= 0 && p[5] <= 1, name);
  }, level);
});

test("letters are never left hidden, sideways or back to front", () => {
  for (const [name, play] of Object.entries(Moves.ACTS)) { if (["fade", "hide", "spin", "flip", "fall", "die", "break"].includes(name)) continue; for (let k = 0; k < letters; k++) {
    const seen = times.map((u) => play(u + 1, k, letters, 0.8, (k * 0.37) % 1, (k - 2.5) * 0.6, 0, 0.5)), fine = seen.filter((p) => p[5] > 0.45 && p[3] > 0.45 && p[4] > 0.45 && Math.cos(p[2]) > 0.75).length;
    assert.ok(fine > times.length * 0.7, `${name}, letter ${k}: readable ${fine} of ${times.length}`);
  } }
});

test("a word starts its move from where it landed", () => {
  for (const [name, play] of [...Array(40)].map((_, i) => [`own ${i}`, Moves.compose(i + 1, i % 2 === 0)])) {
    const p = play(0, 2, letters, 0.8, 0.4, -0.3, 2, 0.5);
    for (const [i, rest] of [0, 0, 0, 1, 1, 1].entries()) assert.ok(Math.abs(p[i] - rest) < 0.02, `${name}: ${p}`);
  }
});

test("a song's own move is always the same one, songs get different ones, and it grows", () => {
  const trace = (seed, calm, level = 0) => { const out = []; each(Moves.compose(seed, calm), (p) => out.push(...p.map((x) => +x.toFixed(4))), level); return out.join(); };
  assert.equal(trace(42, false), trace(42, false));
  assert.ok(new Set(Array.from({ length: 50 }, (_, i) => trace(i * 104729 + 3, false))).size > 45);
  const size = (level) => { let most = 0; each(Moves.compose(42, false), (p) => { most = Math.max(most, Math.hypot(p[0], p[1], p[2], p[3] - 1, p[4] - 1)); }, level); return most; };
  assert.ok(size(3) > size(0) * 1.2);
});

test("the moves quiet genres use never jerk either", () => {
  for (const act of Sense.GENTLE) for (let k = 0; k < letters; k++) for (let u = 0; u < 6; u += 1 / 60) {
    const at = (v) => Moves.ACTS[act](v, k, letters, 0.8, (k * 0.37) % 1, (k - 2.5) * 0.6), a = at(u), b = at(u + 1 / 60);
    assert.ok(a.every((x, i) => Math.abs(x - b[i]) < 0.06), `${act}, letter ${k}, at ${u.toFixed(2)}: ${a.map((x, i) => Math.abs(x - b[i]).toFixed(3))}`);
  }
});

test("a calm song's own move never jerks", () => {
  for (let s = 1; s < 60; s++) { const play = Moves.compose(s * 31, true); for (let k = 0; k < letters; k++) for (let u = 0; u < 6; u += 1 / 60) {
    const a = play(u, k, letters, 0.8, 0.4, 0.5, 3, 0.5), b = play(u + 1 / 60, k, letters, 0.8, 0.4, 0.5, 3, 0.5);
    assert.ok(a.every((x, i) => Math.abs(x - b[i]) < 0.06), `seed ${s} at ${u}`);
  } }
});

test("a word can be read while it's being sung, however long it's held", () => {
  const lost = ([dx, dy, turn, sx, sy, seen]) => seen < 0.45 || sx < 0.45 || sy < 0.45 || Math.cos(turn) < 0.7 || Math.abs(dy) > 0.7;
  for (const [name, play] of Object.entries(Moves.ACTS)) for (const n of [3, 4, 5, 6, 7, 8, 9, 10, 12]) for (const held of [0.24, 0.5, 0.8, 1.2, 2.4, 5]) {
    let fine = 0, all = 0, gone = 0, worst = 0;
    for (let u = 0.02; u < held; u += 0.01) {
      let bad = 0; for (let k = 0; k < n; k++) if (lost(play(u, k, n, held, (k * 0.37 + 0.13) % 1, (k - (n - 1) / 2) * 0.55, 0, 0.5))) bad++;
      const ok = bad <= Math.max(1, n / 4); all++; fine += ok; gone = ok ? 0 : gone + 0.01; worst = Math.max(worst, gone);
    }
    assert.ok(fine >= all * 0.72 && worst < 0.2, `${name}, ${n} letters held ${held} s: readable ${Math.round((100 * fine) / all)}% of the time, lost for ${worst.toFixed(2)} s`);
  }
});
