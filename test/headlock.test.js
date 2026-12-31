const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

// Record type on the output and any scratch canvas composited into it.
// In-world signage can contain text, but must never pick up a vocal edit.
function surface() {
  const words = [], gradient = () => ({ addColorStop() {} });
  const canvas = { words, getContext: () => g };
  const g = new Proxy({
    canvas, createLinearGradient: gradient, createRadialGradient: gradient,
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    measureText: text => ({ width: text.length * 52, actualBoundingBoxAscent: 73, actualBoundingBoxDescent: 10 }),
    fillText: text => words.push(String(text)), strokeText: text => words.push(String(text)),
    clearRect: () => { words.length = 0; },
    drawImage: src => { if (src.words) words.push(...src.words); },
  }, { get: (obj, key) => key in obj ? obj[key] : () => {} });
  return canvas;
}

const env = vm.createContext({ Moves: { ACTS: {} }, Image: class {}, document: { createElement: surface } });
env.window = env;
vm.runInContext(read("show.js"), env);
let style;
const register = env.Show.tailor;
env.Show.tailor = make => register(kit => (style = make(kit)));
vm.runInContext(read("songs/headlock.js"), env);

function line(start, text, step = 0.3) {
  const words = text.split(" ").map((word, i) => ({
    text: word, start: start + i * step, end: start + (i + 1) * step, space: true,
  }));
  return { start, end: words.at(-1).end, text, label: text, words };
}

function check(lines, duration) {
  const before = structuredClone(lines);
  const shots = Array.from(style.script({ lines, duration }));
  assert.deepEqual(lines, before);
  const expected = lines.flatMap(l => l.words), actual = shots.flatMap(s => s.words);
  assert.equal(actual.length, expected.length);
  actual.forEach((word, i) => assert.equal(word, expected[i]));
  if (duration > 0) assert.equal(shots[0].from, 0);
  shots.forEach((s, i) => {
    assert.ok(style.scenes[s.scene], s.scene);
    assert.ok(s.until > s.from);
    assert.equal(s.until, shots[i + 1]?.from ?? duration);
    for (const w of s.words) assert.ok(w.start >= s.from && w.start < s.until, w.text);
  });
  return shots;
}

test("Headlock is picked for Imogen Heap, including a tagged release", () => {
  const pick = (title, artist) => env.Show.tailored(title, [artist])?.id;
  assert.equal(pick("Headlock", "Imogen Heap"), "headlock");
  assert.equal(pick("HEADLOCK - Remaster", "IMOGEN HEAP"), "headlock");
  assert.notEqual(pick("Headlock", "Other Artist"), "headlock");
  assert.notEqual(pick("Headlocker", "Imogen Heap"), "headlock");
});

test("Headlock keeps overlapping voices and fragments of a single line in cue order", () => {
  const pieces = [line(8, "hollow"), line(8.5, "crates")].map(l => ({ ...l, line: 7 }));
  const shots = check([line(2, "heavy doors", 1), line(2, "second"), line(3.2, "voice"), ...pieces], 10);
  const first = shots.find(s => s.words.length);
  assert.equal(first.words.length, 4);
  assert.ok(first.until >= 4, "the held voice should finish before cutting away");
});

test("Headlock ignores small timestamp overlaps without swallowing a run of cuts", () => {
  const lines = Array.from({ length: 8 }, (_, i) => line(i * 2, "cargo manifest", 1.006));
  const sung = check(lines, 17).filter(s => s.words.length);
  assert.equal(sung.length, lines.length);
});

test("Headlock covers long silences and empty performances without inventing vocal cues", () => {
  const shots = check([line(12, "first crate"), line(36, "last crate")], 52);
  assert.ok(shots.some(s => !s.words.length && s.from > 13 && s.until <= 36));
  check([{ words: [] }], 24);
  assert.equal(check([], 0).length, 0);
});

test("Headlock keeps corrections on the lyric layer, including after a backward seek", () => {
  const lines = [line(0.6, "cargo crate"), line(3, "candle light"), line(6, "window glass")];
  for (const l of lines) Object.assign(l.words[1], { sung: "Zéphyr", yours: true });
  const canvas = surface(), g = canvas.getContext("2d");
  for (const shot of check(lines, 9).filter(s => s.words.some(w => w.yours))) {
    const edited = shot.words.find(w => w.yours);
    for (const [W, H] of [[390, 844], [844, 390]]) {
      const draw = style.scenes[shot.scene]({ W, H }, shot.words, { shot, until: shot.until });
      function printed(paint, time) {
        canvas.words.length = 0;
        paint(g, time);
        return canvas.words.join(" ").toLowerCase();
      }
      const t = edited.start + 0.18;
      assert.doesNotMatch(printed(draw.art, t), /zéphyr/);
      const visible = printed(draw.lyrics, t);
      assert.match(visible, /zéphyr/);
      assert.doesNotMatch(visible, /crate|light|glass/);
      assert.doesNotMatch(printed(draw.lyrics, edited.start - 0.01), /zéphyr/);
      assert.equal(printed(draw.lyrics, t), visible);
    }
  }
});

test("Headlock cuts into the lock before the title lands and holds across a joined word", () => {
  const cue = line(0, "bring us inside the heart of this Headlock", .35);
  const a = check([cue], 4).at(-1);
  assert.equal(a.scene, "deadbolt");
  assert.ok(a.from < cue.words.at(-1).start);
  cue.words[3].space = false;
  assert.equal(check([cue], 4).length, 1);
});

test("The mascot returns and the title wall cannot print the next word early", () => {
  const shots = check([line(0, "badge"), line(2, "delivery"), line(4, "blame again")], 6);
  assert.deepEqual(shots.slice(0, 2).map(s => [s.scene, s.visit]), [["absent", 0], ["absent", 1]]);
  const shot = shots.at(-1);
  assert.equal(shot.scene, "testimony");
  const canvas = surface();
  const draw = style.scenes.testimony({ W: 390, H: 844 }, shot.words, { shot });
  draw.lyrics(canvas.getContext("2d"), 4.1);
  assert.match(canvas.words.join(" "), /blame/i);
  assert.doesNotMatch(canvas.words.join(" "), /again/i);
});
