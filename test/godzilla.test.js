// Plan with real show tools and synthetic cues. No recording or lyric file required.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const { cleanTitle } = require("../lyrics.js");

const ctx = vm.createContext({ Moves: { ACTS: {} }, document: { createElement: () => ({ getContext: () => ({}) }) } });
ctx.window = ctx;
const load = (file) => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), ctx, { filename: file });
load("show.js");
const { Show } = ctx, register = Show.tailor;
let film, dice;
Show.tailor = (make) => register((kit) => { dice = kit.dice; film = make(kit); return film; });
load("songs/godzilla.js");

test("Godzilla belongs to the Eminem recording, including the featured artist credit", () => {
  assert.equal(Show.tailored(cleanTitle("Godzilla (feat. Juice WRLD)"), ["Juice WRLD", "Eminem"])?.id, "godzilla");
  assert.equal(Show.tailored("GODZILLA", ["eminem"])?.id, "godzilla");
  assert.equal(Show.tailored("Godzilla", ["Eminem Tribute"]), null);
  assert.equal(Show.tailored("Godzilla", []), null);
  assert.equal(Show.tailored("Godzilla Returns", ["Eminem"]), null);
});

function line(id, start, text, step = 0.2) {
  const words = text.split(" ").map((word, i) => ({ text: word, start: start + i * step, end: start + (i + 1) * step, space: true }));
  return { line: id, start, end: words.at(-1).end, text, label: text, words };
}
const cues = (list) => Array.from(list).flatMap((s) => Array.from(s.words, (w) => [w.text, w.start, w.end, w.space, w.sung, w.yours]));
function check(lines, duration) {
  const original = structuredClone(lines);
  for (const tall of [true, false]) {
    const shots = film.script({ lines, duration, tall, roll: dice(16) });
    assert.deepEqual(lines, original, "a replan can reuse the same input");
    assert.deepEqual(cues(shots), cues(original), "every cue once, in order, including edits");
    for (const [i, shot] of shots.entries()) {
      const cut = shots[i + 1]?.from ?? duration;
      assert.ok(shot.from >= 0 && shot.from < cut, "strictly increasing cuts");
      for (const w of shot.words) {
        assert.ok(shot.from <= w.start + 1e-8 && w.end <= cut + 1e-8, w.text + " must stay in the shot until its cue ends");
      }
    }
  }
}

test("Godzilla leaves a 60 ms syllable intact when the next phrase starts immediately", () => {
  const a = line(0, 1, "glass edge", 0.06), b = line(0, a.end, "turn the dial");
  a.label = b.label = "glass edge turn the dial";
  Object.assign(a.words[1], { sung: "Éclat!", yours: true });
  check([a, b], 2);
});

test("Godzilla keeps simultaneous voices in one reachable shot", () => {
  check([line(0, 2, "copper"), line(1, 2, "zinc"), line(2, 3, "brass")], 5);
});

test("Godzilla keeps every word at ten words per second through the final cut", () => {
  const fast = Array.from({ length: 22 }, (_, i) => line(i, 20 + i * 0.4, "ash tin ice " + i, 0.1));
  Object.assign(fast.at(-1).words[1], { sung: "étain", yours: true });
  check(fast, 28.8);
});

test("Godzilla tolerates empty timelines and silent gaps", () => {
  check([], 12);
  check([line(0, 1, "before"), { line: 1, start: 2, end: 9, text: "", label: "", words: [] }, line(2, 9, "after")], 12);
});

test("the needle cuts deeper on a return, and seeking can't reset the damage", () => {
  const lines = ["red moon", "ink for blood", "alley", "red moon", "ink for blood", "alley"]
    .map((text, i) => ({ ...line(i, i * 2, text), chorus: i % 3 !== 2, opens: i % 3 === 0 }));
  const shots = film.script({ lines, duration: 16 });
  const drops = shots.filter((s) => s.scene === "rampage");
  assert.deepEqual(Array.from(drops, (s) => s.damage), [0, 1]);
  assert.equal(shots[5].damage, 2);
  assert.equal(shots.at(-1).scene, "fin");
});

test("rehearsing artwork alone never stamps a lyric, even on the level meter", () => {
  const written = [];
  const g = new Proxy({
    fillText: (s) => written.push(s), strokeText: (s) => written.push(s),
    measureText: (text) => ({ width: text.length * 65 }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
  }, { get: (o, k) => k in o ? o[k] : () => {} });
  const original = ctx.document.createElement;
  ctx.document.createElement = () => ({ getContext: () => g });
  try {
    const words = line(0, 1, "tin glass").words;
    words[1].sung = "Éclat!";
    const shot = { scene: "overload", from: 0, index: 2, until: 2, damage: 1 };
    const draw = film.scenes.overload({ W: 390, H: 844 }, words, { shot });
    const textAt = (t) => { written.length = 0; draw.lyrics(g, t); return [...new Set(written)]; };
    draw.art(g, 1.24); assert.deepEqual(written, []);
    assert.deepEqual(textAt(1.19), ["TIN"]);
    assert.deepEqual(textAt(1.2), ["TIN", "ÉCLAT!"]);
    assert.deepEqual(textAt(0.99), []);
    assert.deepEqual(textAt(1.19), ["TIN"]);
  } finally { ctx.document.createElement = original; }
});
