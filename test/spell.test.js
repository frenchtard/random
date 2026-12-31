// Flashburn runs from supplied events. No recording or lyric file is required.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), vm = require("node:vm"), path = require("node:path");
const load = (name) => fs.readFileSync(path.join(__dirname, "..", name), "utf8");

function film() {
  let style;
  const seen = [];
  const gradient = () => ({ addColorStop() {} });
  const g = new Proxy({
    fillText: (x) => seen.push(x), strokeText: (x) => seen.push(x), getTransform: () => ({ a: 1 }),
    measureText: (x) => ({ width: x.length * 52, actualBoundingBoxAscent: 73, actualBoundingBoxDescent: 10 }),
    createLinearGradient: gradient, createRadialGradient: gradient,
  }, { get: (o, k) => k in o ? o[k] : () => {} });
  const ctx = vm.createContext({
    Moves: { ACTS: {} },
    document: { createElement: () => ({ getContext: () => g }) },
    Image: class { decode() { return Promise.resolve(); } },
    Path2D: class { moveTo() {} lineTo() {} closePath() {} arc() {} rect() {} quadraticCurveTo() {} bezierCurveTo() {} },
  });
  ctx.window = ctx;
  vm.runInContext(load("show.js"), ctx);
  const register = ctx.Show.tailor;
  ctx.Show.tailor = (make) => register((kit) => (style = make(kit)));
  vm.runInContext(load("songs/spell.js"), ctx);
  return { style, g, seen };
}
function line(start, text, step = 0.23) {
  const words = text.split(" ").map((word, i) => ({ text: word, start: start + i * step, end: start + (i + 1) * step, space: true }));
  return { start, end: words.at(-1).end, text, label: text, words };
}
function check(style, lines, duration) {
  const before = structuredClone(lines);
  const shots = style.script({ lines, duration });
  assert.deepEqual(lines, before);
  const expected = lines.flatMap((l) => l.words);
  const all = Array.from(shots).flatMap((s) => Array.from(s.words));
  assert.equal(all.length, expected.length);
  all.forEach((w, j) => assert.equal(w, expected[j]));
  if (shots.length) assert.equal(shots[0].from, 0);
  for (const [j, s] of shots.entries()) {
    assert.ok(style.scenes[s.scene]);
    assert.ok(s.until > s.from);
    assert.equal(s.until, shots[j + 1]?.from ?? duration);
    for (const w of s.words) assert.ok(w.start >= s.from - 1e-8 && w.end <= s.until + 1e-8);
  }
  return shots;
}

test("instrumental passages, empty cues and overlapping voices stay reachable", () => {
  const { style } = film();
  check(style, [], 0);
  check(style, [{ start: 0, words: [] }], 33);
  const lines = [line(4, "thin blue ice"), line(4, "silver"), line(4.5, "running"), line(28, "safe"), line(28.23, "now")];
  const shots = check(style, lines, 48);
  assert.ok(shots.filter((s) => !s.words.length).length >= 6);
  assert.equal(shots.at(-1).scene, "lights");
  assert.ok(shots.at(-1).lastLight);
});

test("refrains change art and the pendant returns in another colour", () => {
  const { style } = film();
  const lines = [0, 1.7, 3.4, 5.1, 13].map((t) => line(t, "a spell"));
  const shots = check(style, lines, 14).filter((s) => s.words.length);
  assert.deepEqual(Array.from(shots, (s) => s.scene), ["locket", "glance", "ballroom", "moths", "locket"]);
  assert.notEqual(shots[0].round, shots.at(-1).round);
});

test("the spelling determines the subject while stretched vocals keep the original cue", () => {
  const { style } = film();
  const a = line(0, "flame"), b = line(2, "blue");
  a.words[0].sung = "flaaaame";
  Object.assign(b.words[0], { sung: "lily", yours: true });
  const shots = check(style, [a, b], 3);
  assert.deepEqual(Array.from(shots, (s) => s.scene), ["moths", "innocent"]);
});

test("a second plan cannot change the pulse of a playing film or an open export", () => {
  const { style } = film();
  const plan = (spacing) => check(style, Array.from({ length: 11 }, (_, i) => line(i * spacing, "satin")), 24);
  const a = plan(1.71), old = { ...a[0].loop }, b = plan(1.47);
  assert.ok(Math.abs(a[0].loop.p - b[0].loop.p) > 0.15);
  assert.deepEqual({ ...a[0].loop }, old);
});

test("the live layer respects word onsets and corrections after a seek on every set", () => {
  const { style, seen, g } = film();
  // Around a ring the letters are set one by one; everywhere else words stay whole.
  const has = (text, word) => text.includes(word) || [...word].every((c) => text.split(" ").includes(c));
  for (const [scene, make] of Object.entries(style.scenes)) for (const take of [0, 1, 2, 3]) {
    for (const [W, H] of [[390,844], [844,390]]) {
      const words = line(1, "rose moth", 0.4).words;
      Object.assign(words[1], { sung: "Étain", yours: true });
      const draw = make({ W, H }, words, { shot: { scene, take, round: 1, k: 2, from: 0, until: 2 } });
      const where = `${scene} ${take} ${W}x${H}`;
      const calls = (fn, t) => { seen.length = 0; fn(g, t); return seen.join(" ").toLowerCase(); };
      assert.equal(calls(draw.art, 1.62), "", where);
      assert.ok(has(calls(draw.lyrics, 1.72), "étain"), where);
      assert.equal(calls(draw.lyrics, 0.99), "", where);
      const first = calls(draw.lyrics, 1.32);
      assert.ok(has(first, "rose"), where);
      assert.ok(!has(first, "étain") && !has(first, "moth"), where);
    }
  }
});

test("the imprint waits for a stretched mark to finish spelling itself", () => {
  const { style, g } = film();
  const cue = line(1, "imprint", 1.5);
  Object.assign(cue.words[0], { sung: "impriiiint", over: 1.2 });
  const shot = { scene: "permanent", k: 2, from: 0.8, until: 3 };
  const draw = style.scenes.permanent({ W: 390, H: 844 }, cue.words, { shot });
  let clips = 0, unmasked = 0;
  g.clip = () => ++clips;
  g.fillText = () => { if (!clips) ++unmasked; };
  draw.lyrics(g, 1.61);
  assert.equal(clips, 1);
  assert.equal(unmasked, 0);
  clips = 0;
  draw.lyrics(g, 2.45);
  assert.ok(unmasked >= 3);
});

test("glass breaks on a late cue and still hits during a short one", () => {
  const { style, g } = film();
  // Count the fracture rays that originate at the impact point.
  let cracks = 0, inside = false;
  g.translate = (x, y) => { if (x === 137 && y === 108) inside = true; };
  g.moveTo = (x, y) => { if (inside && x === 0 && y === 0) cracks++; };
  const checkFrame = (words, until, t) => {
    const shot = { scene: "dropped", from: 0, until };
    const draw = style.scenes.dropped({ W: 390, H: 844 }, words, { shot });
    inside = false; cracks = 0; draw.art(g, t); return cracks;
  };
  const late = line(1, "phone dropped", 0.5).words;
  assert.equal(checkFrame(late, 2, 1.48), 0);
  assert.ok(checkFrame(late, 2, 1.95) > 0);
  assert.ok(checkFrame(line(0, "dropped", 0.1).words, 0.1, 0.09) > 0);
});

test("a line that returns to the same set is staged another way each time", () => {
  const { style } = film();
  const lines = Array.from({ length: 6 }, (_, i) => line(i * 1.7, i % 2 ? "forest scars" : "velvet permanent"));
  const shots = Array.from(check(style, lines, 11)).filter((s) => s.words.length);
  for (const scene of ["scars", "permanent"]) assert.equal(new Set(shots.filter((s) => s.scene === scene).map((s) => s.take)).size, 3, scene);
});

test("the prints of a permanent word are solid, never faint leftovers", () => {
  const { style, g } = film();
  let alpha = 1, faint = 0, drawn = 0; const stack = [];
  g.save = () => stack.push(alpha); g.restore = () => { alpha = stack.pop(); };
  Object.defineProperty(g, "globalAlpha", { get: () => alpha, set: (v) => { alpha = v; } });
  g.fillText = g.strokeText = () => { drawn++; if (alpha < 0.99) faint++; };
  for (const take of [0, 1, 2]) for (const [W, H] of [[390, 844], [844, 390]]) {
    const words = line(0.2, "velvet permanent rose", 0.4).words, draw = style.scenes.permanent({ W, H }, words, { shot: { scene: "permanent", take, round: 0, k: 3, from: 0, until: 2.4 } });
    for (let t = 0; t < 2.4; t += 0.05) draw.lyrics(g, t);
  }
  assert.ok(drawn > 100);
  assert.equal(faint, 0);
});

test("the glass holds until the word itself, even at the very end of a shot", () => {
  const { style, g } = film();
  const lines = [line(2, "phone dropped", 0.2), line(2.4, "eyes", 0.4)], shot = check(style, lines, 6).find((s) => s.scene === "dropped");
  let cracks = 0, inside = false;
  g.translate = (x, y) => { if (x === 137 && y === 108) inside = true; };
  g.moveTo = (x, y) => { if (inside && x === 0 && y === 0) cracks++; };
  const draw = style.scenes.dropped({ W: 390, H: 844 }, shot.words, { shot, until: shot.until });
  const at = (t) => { inside = false; cracks = 0; draw.art(g, t); return cracks; };
  assert.equal(at(2.1), 0);
  assert.ok(at(2.35) > 0);
  assert.equal(at(2.1), 0);
});

test("a second voice that starts early is seen on its own cue, whatever group it's set in", () => {
  const { style, g, seen } = film();
  const words = [...line(1, "silk gold glass", 0.4).words, ...line(1, "zinc", 0.35).words];
  const has = (text, word) => text.includes(word) || [...word].every((c) => text.split(" ").includes(c));
  for (const [scene, make] of Object.entries(style.scenes)) for (const take of [0, 1, 2, 3]) for (const [W, H] of [[390, 844], [844, 390]]) {
    const draw = make({ W, H }, words, { shot: { scene, take, round: 0, k: 1, from: 0.8, until: 2.6 } });
    for (const t of [1.2, 2.5, 1.2]) {
      seen.length = 0; draw.lyrics(g, t);
      if (t > 2) continue;
      const text = seen.join(" ").toLowerCase(), where = `${scene} ${take} ${W}x${H}`;
      assert.ok(has(text, "silk"), `silk ${where}`); assert.ok(has(text, "zinc"), `zinc ${where}`);
      assert.ok(!text.includes("gold") && !text.includes("glass"), where);
    }
  }
});
