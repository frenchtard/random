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

test("a calm song's own move never jerks", () => {
  for (let s = 1; s < 60; s++) { const play = Moves.compose(s * 31, true); for (let k = 0; k < letters; k++) for (let u = 0; u < 6; u += 1 / 60) {
    const a = play(u, k, letters, 0.8, 0.4, 0.5, 3, 0.5), b = play(u + 1 / 60, k, letters, 0.8, 0.4, 0.5, 3, 0.5);
    assert.ok(a.every((x, i) => Math.abs(x - b[i]) < 0.06), `seed ${s} at ${u}`);
  } }
});
