const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const show = fs.readFileSync(path.join(__dirname, "../show.js"), "utf8");
const line = (name) => show.split("\n").find((l) => l.startsWith(`  const ${name} = `)), from = show.indexOf("  function readable("), body = show.slice(from, show.indexOf("\n  }\n", from) + 4);
const { readable, UPRIGHT, LYING } = new Function(`const graphemes = (s) => [...s]; ${line("says")}\n${line("JOINED")}\n${line("UPRIGHT")}\n${body}\nreturn { readable, UPRIGHT, LYING };`)();
const sing = (text) => { const words = text.split(" ").map((x, i, all) => ({ text: x, start: i, end: i + 0.9, space: i < all.length - 1 })); return { start: 0, end: words.length, text, words }; };
const texts = (l) => l.words.map((w) => w.text);

test("a mark on its own isn't a word, but signs and pictures are", () => {
  assert.deepEqual(texts(readable([sing("hey — hey ...")], false)[0]), ["hey", "hey"]);
  assert.deepEqual(texts(readable([sing("rock & roll 24/7 @ 🔥 ♪")], false)[0]), ["rock", "&", "roll", "24/7", "@", "🔥", "♪"]);
  assert.deepEqual(texts(readable([sing("...")], false)[0]), ["..."], "a line with nothing else keeps it");
});

test("on a phone a very long word comes in pieces that keep its letters and its time", () => {
  const l = sing("oh antidisestablishmentarianism forever"), [wide] = readable([l], false), [tall] = readable([l], true);
  assert.equal(wide, l, "a wide screen has the room");
  const parts = tall.words.slice(1, -1);
  assert.ok(parts.length === 3 && parts.every((w) => w.text.length > 5 && w.text.length < 15));
  assert.equal(parts.map((w) => w.text).join(""), "antidisestablishmentarianism");
  assert.equal(parts[0].start, 1);
  assert.ok(Math.abs(parts[2].end - 1.9) < 1e-9);
  parts.slice(1).forEach((w, i) => assert.ok(Math.abs(w.start - parts[i].end) < 1e-9));
  assert.deepEqual(parts.map((w) => w.space), [false, false, true]);
  assert.deepEqual(texts(readable([sing("everything beautiful")], true)[0]), ["everything", "beautiful"], "ordinary words are left alone");
});

test("only scripts that are written downwards stand up when a line is turned", () => {
  for (const s of ["夢を見た", "사랑해", "永远", "ラララー"]) assert.ok(UPRIGHT.test(s), s);
  for (const s of ["stay", "夢 dream", "навсегда", "حبيبي"]) assert.ok(!UPRIGHT.test(s), s);
  assert.ok(LYING.test("ー") && !LYING.test("一"));
});

test("a row of nothing but small words is still a row of type", () => {
  const start = show.indexOf("  function setType("), code = show.slice(start, show.indexOf("\n  }\n", start) + 4);
  const setType = new Function(`const says = (w) => w.text, beyond = () => false, FLEX = [75, 100], setIn = (f) => ({ how: "set", f, w: 300, h: 150 }), lockUp = (f) => ({ how: "tucked", f, w: 1, h: 1 });\n${code}\nreturn setType;`)();
  const w = (text, tuck) => ({ text, tuck, start: 0, end: 0.4 }), how = (...words) => setType(words, "chango", false).cuts[0].how;
  assert.equal(how(w("your", true)), "set", "with no big word to measure against, it would be a solid block");
  assert.equal(how(w("in", true), w("the", true)), "set");
  assert.equal(how(w("in", true), w("love")), "tucked", "beside a big word they stay small");
  assert.equal(how(w("love")), "set");
});

test("a scene that hurries a word's letters along doesn't hurry what the word does", () => {
  const start = show.indexOf("  function draw(g, cut"), code = show.slice(start, show.indexOf("\n  }\n", start) + 4), seen = [];
  const draw = new Function("perform", `const UPRIGHT = /x^/, EM = 100, FLIGHT = 0.1, SETTLE = 0.3, life = 1, surface = null, baking = false, out = (x) => x, reachOf = () => 1, ENTER = { slam: () => [0, 0, 0, 1, 1] };\n${code}\nreturn draw;`)((act, since) => { seen.push(since); return [0, 0, 0, 1, 1, 1]; });
  const g = new Proxy({}, { get: () => () => {}, set: () => true }), cut = { text: "stay", w: 9, h: 9, l: 0, a: 9, done: Infinity, parts: [{ s: "s", x: 0, w: 9, mid: 4, t: 2, act: {} }] };
  draw(g, cut, 9, 9, 2.5, "slam"); draw(g, cut, 9, 9, 6, "slam", { acting: 2.5 });
  // The extra letters of a stretched word, which a scene lets in with `held`: with the singer, and all at once.
  cut.parts[0].trail = true;
  draw(g, cut, 9, 9, 2.5, "slam"); draw(g, cut, 9, 9, 6, "slam", { held: 1e8, acting: 2.5 });
  assert.deepEqual(seen, [0.5, 0.5, 0.5, 0.5]);
});
