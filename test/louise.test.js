// Compare synthetic cues with the cuts the player can actually reach.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");

const ctx = vm.createContext({ Moves: { ACTS: {} }, Path2D: class {}, document: { createElement: () => ({ getContext: () => ({}) }) } });
ctx.window = ctx;
const load = (file) => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), ctx, { filename: file });
load("show.js");
let film, dice, tools;
const register = ctx.Show.tailor;
ctx.Show.tailor = (make) => register((kit) => { tools = kit; dice = kit.dice; film = make(kit); return film; });
load("songs/louise.js");

function phrase(line, start, end, text, chorus = false) {
  const tokens = text.split(" "), at = (i) => start + (end - start) * i / tokens.length;
  const words = tokens.map((text, i) => ({ text, start: at(i), end: at(i + 1), space: true }));
  return { line, start, end, text, label: text, words, chorus };
}

const cues = (list) => Array.from(list).flatMap((s) => Array.from(s.words, (w) => [w.text, w.start, w.end, w.space, w.sung, w.yours]));
function check(lines, duration) {
  const original = structuredClone(lines);
  for (const tall of [true, false]) {
    const shots = film.script({ lines, duration, tall, roll: dice(16) });
    assert.deepEqual(lines, original, "replanning must leave the source untouched");
    assert.deepEqual(cues(shots), cues(original), "every cue once, in source order, including edits");
    for (const [i, s] of shots.entries()) {
      const cut = shots[i + 1]?.from ?? duration;
      assert.ok(s.from < cut, "each shot must be reachable before playback ends");
      for (const w of s.words) {
        assert.ok(s.from <= w.start + 1e-8, w.text + " already started before its shot");
        assert.ok(w.end <= cut + 1e-8, w.text + " cut short by the next shot");
      }
    }
  }
}

test("Louise keeps a short last syllable when the next phrase touches it", () => {
  const a = phrase(0, 1, 1.12, "turn left"), b = phrase(0, 1.12, 2, "blue glass");
  a.label = b.label = "turn left blue glass";
  check([a, b], 2.5);
});

test("Louise keeps simultaneous voices visible for both cue intervals", () => {
  check([phrase(0, 1, 1.7, "rose"), phrase(1, 1, 1.3, "cobalt"), phrase(2, 1.7, 2.3, "silver")], 3);
});

test("Louise lets a short answer start immediately after the final chorus", () => {
  const hook = phrase(0, 2, 3, "last frame", true), answer = phrase(1, 3, 3.14, "click");
  check([hook, answer], 3.14);
  check([hook, answer], 3.21);
  check([hook, answer], 15);
});

test("Louise carries spelling edits and spacing through a return and the exit", () => {
  const lines = [phrase(0, 1, 2, "light", true), phrase(1, 3, 4, "blue ink"), phrase(2, 5, 6, "light", true), phrase(3, 7, 8, "one print")];
  Object.assign(lines[2].words[0], { sung: "Lumière", yours: true });
  Object.assign(lines[3].words[0], { sung: "l’", yours: true, space: false });
  check(lines, 12);
});

test("the three exposures lead into one continuous departure, even across lyric cuts", () => {
  const lines = [
    phrase(0, 0, 1, "Louise", true), phrase(1, 2, 3, "Louise", true), phrase(2, 4, 5, "Louise", true),
    phrase(3, 5, 6, "the coin"), phrase(4, 7, 8, "fell through"),
  ];
  const shots = film.script({ lines, duration: 12, roll: dice(0) });
  assert.deepEqual(Array.from(shots, (s) => s.scene), ["name", "sheet", "lenses", "leaving", "leaving"]);
  assert.equal(shots[3].departure, 5);
  assert.equal(shots[4].departure, shots[3].departure);
  assert.equal(shots[4].stop, 12);
});

test("the print holds no lettering and a correction lands on its cue after a rewind", () => {
  const log = [], ink = (s) => log.push(s);
  const surface = new Proxy({
    fillText: ink, strokeText: ink, measureText: (s) => ({ width: 84 * s.length }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
  }, { get: (o, k) => k in o ? o[k] : () => {} });
  const canvas = () => ({ getContext: () => surface });
  let style;
  const saved = ctx.Show.tailor;
  ctx.Show.tailor = (make) => { style = make({ ...tools, board: canvas, plate: () => null }); };
  try { load("songs/louise.js"); } finally { ctx.Show.tailor = saved; }
  const l = phrase(0, 1, 2, "pale glass");
  l.words[1].sung = "bleuâtre";
  const shot = { scene: "sheet", words: l.words, from: 0, until: 3, index: 0 };
  const paint = style.scenes.sheet({ W: 390, H: 844 }, l.words, { shot });
  const at = (t) => { log.length = 0; paint.lyrics(surface, t); return [...new Set(log)]; };
  paint.art(surface, 1.85);
  assert.deepEqual(log, []);
  assert.deepEqual(at(1.5), ["pale", "bleuâtre"]);
  assert.deepEqual(at(0.95), []);
  assert.deepEqual(at(1.49), ["pale"]);
});
