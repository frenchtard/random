const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../lyrics.js");

// Load a tailored style with stand-ins for the browser's drawing parts.
function load(file) {
  let style;
  globalThis.Path2D = class { moveTo() {} bezierCurveTo() {} closePath() {} rect() {} };
  globalThis.Show = { tailor: (make) => (style = make({ clamp: (x) => Math.min(1, Math.max(0, x)) })) };
  delete require.cache[require.resolve(file)];
  require(file);
  return style;
}
const scenesExist = (style, shots, shared) => shots.forEach((s, i) => {
  assert.ok(style.scenes[s.scene] || shared.includes(s.scene), s.scene);
  assert.ok(style.inks[s.way], `ink ${s.way}`);
  assert.ok(!i || s.from > shots[i - 1].from, "in order");
});
const dice = () => { let a = 7; const roll = () => (a = (a * 16807) % 2147483647) / 2147483647; roll.pick = (l) => l[Math.floor(roll() * l.length)]; return roll; };
const line = (start, text, more) => {
  const words = text.split(" ").map((t, i) => ({ text: t, start: start + i * 0.25, end: start + i * 0.25 + 0.24, space: true }));
  return { start, end: words[words.length - 1].end, text, label: text, words, line: start, ...more };
};

test("Godzilla is recognised, and other songs of that name aren't", () => {
  const { match } = load("../songs/godzilla.js");
  assert.ok(match(L.cleanTitle("Godzilla (feat. Juice WRLD)"), ["Eminem", "Juice WRLD"]));
  assert.ok(match("Godzilla", ["Eminem"]));
  assert.ok(!match("Godzilla", ["Blue Öyster Cult"]));
  assert.ok(!match("Rap God", ["Eminem"]));
});

test("Godzilla's script shows every word once, in order, with inks and scenes that exist", () => {
  const style = load("../songs/godzilla.js");
  const lines = [line(1, "here comes a monster"), line(5, "one two three four five"), line(20, "red moon over town", { chorus: true, opens: true }), line(24, "blood on the tiles", { chorus: true }),
    ...Array.from({ length: 14 }, (_, i) => line(86 + i, "too fast"))];
  const shots = style.script({ lines, roll: dice(), duration: 102 });
  assert.deepEqual(shots.flatMap((s) => s.words.map((w) => w.start)), lines.flatMap((l) => l.words.map((w) => w.start)));
  const shared = new Set(["stomp", "skyline", "slam", "crowd", "stack", "chase", "cutout", "columns"]);
  shots.forEach((s, i) => {
    assert.ok(style.scenes[s.scene] || shared.has(s.scene), s.scene);
    assert.ok(style.inks[s.way], `ink ${s.way}`);
    assert.ok(!i || s.from > shots[i - 1].from, "in order");
  });
  assert.equal(shots[0].scene, "jaws");
  assert.deepEqual(shots.filter((s) => s.chorus).map((s) => s.scene), ["rampage", "blood"]);
  assert.ok(shots.some((s) => s.scene === "breath") && shots.some((s) => s.scene === "wall"));
  for (const w of style.ways) assert.ok(style.inks[w]);
});

test("Louise is recognised, and other songs of that name aren't", () => {
  const { match } = load("../songs/louise.js");
  assert.ok(match("Louise", ["TV Girl"]));
  assert.ok(!match("Louise", ["The Human League"]));
  assert.ok(!match("Lovers Rock", ["TV Girl"]));
});

test("Louise's film has opening titles, all the words, and an exit", () => {
  const style = load("../songs/louise.js");
  const lines = [line(0.2, "somebody talking"), line(23, "just a plain one"), line(27, "over in the bed"), line(56, "Louise (Louise)", { chorus: true, opens: true }), line(60, "the way you dance", { chorus: true }), line(64, "Louise (Louise)", { chorus: true }),
    line(64, "sung over the top", { chorus: true }), line(120, "one last mumble")];
  const shots = style.script({ lines, roll: dice(), duration: 150 });
  scenesExist(style, shots, ["ribbon"]);
  assert.deepEqual(shots.map((s) => s.scene).filter((x) => x !== "cameo" && x !== "card"), ["leader", "titles", "bed", "name", "ribbon", "sheet", "leaving"]);
  assert.deepEqual(shots.flatMap((s) => s.words.map((w) => w.start)), lines.flatMap((l) => l.words.map((w) => w.start)));
  // Without a chorus to end on, nothing sung is lost.
  const short = style.script({ lines: lines.map((l) => ({ ...l, chorus: false, opens: false })), roll: dice(), duration: 150 });
  assert.equal(short.flatMap((s) => s.words).length, lines.flatMap((l) => l.words).length);
});
