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
        return canvas.words.join("").toLowerCase(); // letters land one at a time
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
  const shots = check([line(0, "badge"), line(2, "window"), line(4, "delivery"), line(6, "blame again")], 8);
  assert.deepEqual(shots.slice(0, 3).map(s => [s.scene, s.visit]), [["absent", 0], ["viewport", 0], ["absent", 1]]);
  const shot = shots.at(-1);
  assert.equal(shot.scene, "testimony");
  const canvas = surface();
  const draw = style.scenes.testimony({ W: 390, H: 844 }, shot.words, { shot });
  draw.lyrics(canvas.getContext("2d"), 6.1);
  const wall = canvas.words.join("").replace(/\s/g, "");
  assert.match(wall, /blame/i);
  assert.doesNotMatch(wall, /again/i);
});

/** Everything a painter puts on the output, with where it was put. */
function trace(draw, t) {
  const put = [], stack = [];
  let m = [1, 0, 0, 1, 0, 0];
  const mul = (b) => { const a = m; m = [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]; };
  const base = surface().getContext("2d");
  const g = new Proxy({
    save: () => stack.push(m), restore: () => { m = stack.pop(); },
    translate: (x, y) => mul([1, 0, 0, 1, x, y]), scale: (x, y) => mul([x, 0, 0, y, 0, 0]), rotate: (a) => mul([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]),
    fillText: (s, x, y) => put.push([s, ...[m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]].map((v) => +v.toFixed(3))]),
  }, { get: (o, k) => (k in o ? o[k] : base[k]) });
  draw(g, t);
  assert.equal(stack.length, 0, "every save has its restore");
  return put;
}
const song = () => Array.from({ length: 30 }, (_, i) => line(1 + i * 3.4, ["red lamps by the harbor headlock", "late signal at the pier start", "tell me you know it better", "the crew believe in it", "copper rope on the outside"][i % 5], 0.42));

test("The door is kept for the title, and never plays two titles in a row", () => {
  const shots = check(song(), 112), title = shots.filter((s) => s.words.some((w) => w.text === "headlock"));
  assert.equal(title.length, 6);
  assert.equal(shots.filter((s) => s.scene === "deadbolt").every((s) => title.includes(s)), true);
  title.forEach((s, i) => i && assert.notDeepEqual([s.scene, s.take], [title[i - 1].scene, title[i - 1].take]));
  assert.ok(new Set(title.map((s) => s.scene)).size >= 3);
});

test("Neighbouring shots are never the same room, and a room comes back staged differently", () => {
  const sung = check(song(), 112).filter((s) => s.words.length), last = {};
  sung.forEach((s, i) => {
    if (i) assert.notEqual(s.scene, sung[i - 1].scene);
    if (s.scene in last && !s.words.some((w) => w.text === "headlock")) assert.notEqual(s.take, last[s.scene]);
    last[s.scene] = s.take;
  });
});

test("The words before the title leave as the door shuts on it", () => {
  const cue = line(0.5, "bring us to the headlock", 0.5), shot = check([cue], 6).find((s) => s.scene === "deadbolt"), at = shot.words.at(-1).start;
  for (const [W, H] of [[390, 844], [844, 390]]) for (const take of [0, 1, 2]) {
    const draw = style.scenes.deadbolt({ W, H }, shot.words, { shot: { ...shot, take }, until: shot.until });
    const text = (t) => trace(draw.lyrics, t).map((x) => x[0]).join("").toLowerCase();
    assert.match(text(at - 0.02), /the/);
    assert.doesNotMatch(text(at - 0.02), /headlock/);
    assert.doesNotMatch(text(at + 0.2), /bring|the/);
    assert.match(text(at + 0.2), /headlock/);
  }
});

test("Every staging draws every word, keeps a word sung in parts together, and rewinds exactly", () => {
  const words = line(1, "red lamps light the whole harbor", 0.45).words;
  words[4].space = false; // "whole" and "harbor" are one word sung in two parts
  for (const [scene, paint] of Object.entries(style.scenes)) for (let take = 0; take < 4; take++) for (const [W, H] of [[390, 844], [844, 390]]) {
    const draw = paint({ W, H }, words, { shot: { scene, take, visit: take, from: 0.9, until: 4.2 }, until: 4.2 });
    const seen = new Set();
    for (let t = 1; t < 4.1; t += 0.05) {
      const now = trace(draw.lyrics, t).map((x) => x[0]).join("").toLowerCase().replace(/\s/g, "").replace(/(.)\1+/g, "$1"); // around the dial each letter gets all its coats at once
      for (const w of words) { if (now.includes(w.text)) { seen.add(w.text); assert.ok(t >= w.start - 1e-9, `${scene}: ${w.text} came early`); } }
    }
    assert.equal(seen.size, 6, `${scene} ${take} ${W}: ${[...seen]}`);
    const before = trace(draw.lyrics, 2.6); trace(draw.lyrics, 3.9);
    assert.deepEqual(trace(draw.lyrics, 2.6), before);
  }
});

test("A held word keeps the singer's pace, letter by letter, in every room", () => {
  const w = { text: "slooooow", start: 1, end: 3, space: true, run: [2, 5] };
  for (const [scene, paint] of Object.entries(style.scenes)) for (let take = 0; take < 4; take++) {
    const draw = paint({ W: 390, H: 844 }, [w], { shot: { scene, take, visit: 0, from: 0.9, until: 3.4 }, until: 3.4 });
    const letters = (t) => new Set(trace(draw.lyrics, t).filter((x) => /[slow]/i.test(x[0])).map((x) => x[0].toLowerCase())).size;
    assert.ok(letters(1.3) < 4, `${scene} ${take} spelled the word out at once`);
    assert.equal(letters(2.95), 4, `${scene} ${take} never finished the word`);
  }
});

test("Lines that each ask for the same room still don't show it twice running", () => {
  const texts = ["watch the lamp by the pier", "her eyes are on the rope", "machines hum in the harbor", "warning on the dial", "alarm in the tower", "copper eye on us", "in a headlock", "watch the rope", "eyes on it now"];
  const sung = check(Array.from({ length: 27 }, (_, i) => line(1 + i * 3.4, texts[i % 9], 0.42)), 100).filter((s) => s.words.length);
  sung.forEach((s, i) => i && assert.notEqual(s.scene, sung[i - 1].scene, `shot ${i}`));
  assert.ok(sung.some((s) => s.scene === "optic" && s.words.some((w) => /eye|watch/.test(w.text))), "the eye still answers its own words");
  assert.ok(sung.some((s) => s.scene === "mayday"), "the warnings still appear");
});
