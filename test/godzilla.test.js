// Plan with real show tools and synthetic cues. No recording or lyric file required.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const { cleanTitle } = require("../lyrics.js");

const ctx = vm.createContext({ Path2D: class { constructor() { return new Proxy({}, { get: () => () => {} }); } }, Moves: { ACTS: {} }, document: { createElement: () => ({ getContext: () => ({}) }) } });
ctx.window = ctx;
ctx.Image = class { addEventListener() {} decode() { return Promise.resolve(); } };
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

test("the eclipse changes hue on a return and seeking preserves the change", () => {
  const lines = ["red moon", "ink for blood", "alley", "red moon", "ink for blood", "alley"]
    .map((text, i) => ({ ...line(i, i * 2, text), chorus: i % 3 !== 2, opens: i % 3 === 0 }));
  const shots = film.script({ lines, duration: 16 });
  const drops = shots.filter((s) => s.scene === "rampage");
  assert.deepEqual(Array.from(drops, (s) => s.damage), [0, 1]);
  assert.equal(shots[5].damage, 2);
  assert.equal(shots.at(-1).scene, "fin");
});

test("rehearsing artwork alone never stamps a lyric, in any setting", () => {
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
    // Letters are set one by one, so what's on screen is read back a letter at a time.
    for (const scene of Object.keys(film.scenes)) for (const [W, H] of [[390, 844], [844, 390]]) for (const lay of ["low", "high", "full"]) for (const leg of [0, 1, 2, 3]) {
      const shot = { scene, lay, leg, from: 0, index: 2, until: 2, damage: 1, run: 0, stop: 2 }, draw = film.scenes[scene]({ W, H }, words, { shot });
      const textAt = (t) => { written.length = 0; draw.lyrics(g, t); return [...new Set(written)].sort().join(""); };
      const where = [scene, W, lay, leg].join(" ");
      written.length = 0; draw.art(g, 1.24); assert.deepEqual(written, [], where);
      assert.equal(textAt(1.19), "INT", where); assert.equal(textAt(1.39), "!ACILNTÉ", where);
      assert.equal(textAt(0.99), "", where); assert.equal(textAt(1.19), "INT", where + " after a rewind");
    }
  } finally { ctx.document.createElement = original; }
});

test("the sprint starts where the voice stops easing off, and goes through four laps", () => {
  // Slow, then a quick burst with a breather after it, then flat out to the end.
  const lines = [], add = (from, to, step) => { for (let t = from, i = 0; t < to; t += step * 8 + 0.02, i++) lines.push(line(lines.length, t, "ash tin ice oak map fog jar ink", step)); };
  add(0, 140, 0.24); add(140, 146, 0.13); add(148, 170, 0.24); add(172, 206, 0.13);
  const shots = film.script({ lines, duration: 210 }), run = shots.filter((s) => s.run != null && s.words.length);
  assert.ok(run[0].from > 160 && run[0].from < 175, "started at " + run[0].from);
  assert.deepEqual([...new Set(run.map((s) => s.leg))], [0, 1, 2, 3]);
  assert.ok(run.every((s) => s.scene === "breath" || s.scene === "wall" || s.scene === "fin"));
  assert.equal(shots.filter((s) => s.scene === "breath" && s.from < 160).length, 0);
});

test("a line that comes back finds its set again, played another way", () => {
  const text = ["copper wire", "red moon", "ink for blood", "alley cat lamp"], lines = [...text, ...text].map((x, i) => ({ ...line(i, i * 2, x), chorus: i % 4 < 3, opens: i % 4 === 0 }));
  const shots = film.script({ lines, duration: 40 });
  for (let i = 0; i < 3; i++) {
    for (const k of ["scene", "home"]) assert.equal(shots[i + 4][k], shots[i][k], k + " of line " + i);
    if (i) assert.notEqual(shots[i + 4].take, shots[i].take, "take of line " + i);
  }
  assert.ok(shots[5].damage > shots[1].damage);
});

test("held vowels keep their subject while spelling corrections can change it", () => {
  const cue = line(0, 0, "moon", 1.4);
  cue.words[0].sung = "moooooon";
  const plan = () => film.script({ lines: [cue], duration: 2 })[0];
  assert.equal(plan().scene, "rampage");
  assert.equal(plan().words[0].sung, "moooooon");
  Object.assign(cue.words[0], { sung: "fuse", yours: true });
  assert.equal(plan().scene, "primer");
});

test("a dense section never takes a chorus line into the sprint", () => {
  const lines = Array.from({ length: 10 }, (_, i) => line(i, 17 + i * 0.6, "tin tin ice ice", 0.13));
  Object.assign(lines[6], { chorus: true, opens: true });
  const shots = film.script({ lines, duration: 24 });
  assert.ok(shots.some((s) => s.run != null));
  const sung = shots.find((s) => s.words.includes(lines[6].words[0]));
  assert.equal(sung.chorus, true);
  assert.equal(sung.run, undefined);
  check(lines, 24);
});

test("the three wildlife prints each get an idle rehearsal slot", () => {
  const lines = ["film", "tin oak", "screen", "ash tile", "paper"].map((x, i) => line(i, 1 + i * 2, x));
  const prints = film.script({ lines, duration: 12 }).filter((s) => s.scene === "xerox");
  assert.deepEqual(Array.from(prints, (s) => s.thing), [0, 1, 2]);
});

test("a verse can change sets and faces without relying on literal keywords", () => {
  const lines = Array.from({ length: 14 }, (_, i) => line(i, 1.7 * i, "oak tin ash " + i));
  const cut = film.script({ lines, duration: 36 });
  const active = cut.filter((s) => s.words.length);
  assert.ok(new Set(active.map((s) => s.scene)).size >= 10);
  assert.ok(new Set(film.needs).size >= 10);
  check(lines, 36);
});

test("a burst of tiny cues holds the backdrop", () => {
  const lines = ["bomb", "jet", "mouth", "roll", "film", "wire"].map((x, i) => line(i, 0.1 * i, x, 0.08));
  const active = film.script({ lines, duration: 2 }).filter((s) => s.words.length);
  // Its colours, its photo and its staging too, or the whole screen flashes with every word.
  for (const k of ["scene", "tint", "thing", "home", "damage", "take"]) assert.equal(new Set(active.map((s) => s[k])).size, 1, k);
  check(lines, 2);
  const posters = film.script({ lines: ["film", "oak", "tin", "ash", "ice"].map((x, i) => line(i, 0.1 * i, x, 0.08)), duration: 2 }).filter((s) => s.words.length);
  assert.deepEqual([...new Set(posters.map((s) => [s.scene, s.thing, s.tint].join()))].length, 1);
});

test("a chorus that keeps coming back is staged differently from the time before", () => {
  for (const other of ["alley ", "tin lamp hill "]) {
    const lines = Array.from({ length: 24 }, (_, i) => ({ ...line(i, i * 2, i % 4 < 3 ? ["moon silver", "copper wire", "bomb gold"][i % 4] : other + i, 0.4), chorus: i % 4 < 3, opens: i % 4 === 0 }));
    const shots = film.script({ lines, duration: 60 }).filter((s) => s.words.length);
    for (const k of [0, 1, 2]) {
      const back = shots.filter((s) => s.label === lines[k].label);
      assert.equal(back.length, 6);
      assert.equal(new Set(back.map((s) => s.scene + s.home)).size, 1, "its set stays its own");
      for (let i = 1; i < back.length; i++) assert.notEqual(back[i].take, back[i - 1].take, `${lines[k].label}, time ${i + 1}: ${back.map((s) => s.take)}`);
    }
  }
});

test("no set follows itself, and no layout does either, all the way through a verse", () => {
  const lines = Array.from({ length: 44 }, (_, i) => line(i, 1.6 * i, ["oak tin lamp " + "abc"[i % 3], "copper wheel on a hill tonight", "monster in the hallway"][i % 3]));
  const shots = film.script({ lines, duration: 74 }).filter((s) => s.words.length && s.run == null);
  assert.ok(shots.length > 30);
  for (let i = 1; i < shots.length; i++) assert.notEqual(shots[i].scene, shots[i - 1].scene, "shot " + i);
  const seen = new Set(shots.map((s) => [s.scene, s.take, s.tint].join()));
  assert.ok(seen.size > shots.length * 0.8, seen.size + " different pictures in " + shots.length + " shots");
});

test("every way of playing a set shows each word on its own cue, two voices included", () => {
  let written = [];
  const g = new Proxy({
    fillText: (s) => written.push(s), strokeText() {}, measureText: (text) => ({ width: text.length * 52 }), getTransform: () => ({ a: 1 }),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
  }, { get: (o, k) => k in o ? o[k] : () => {} });
  const original = ctx.document.createElement;
  ctx.document.createElement = () => ({ getContext: () => g });
  try {
    const plain = line(0, 1, "TIN LAMP OF COPPER BY DUSK", 0.3).words;
    // The second voice is written after the first, and comes in before it's done.
    const both = [...line(0, 1, "TIN LAMP COPPER", 0.4).words, ...line(1, 1.2, "BY DUSK", 0.4).words];
    for (const words of [plain, both, plain.slice(3, 4)]) for (const scene of Object.keys(film.scenes)) for (const [W, H] of [[390, 844], [844, 390]]) for (let take = 0; take < 6; take++) for (const leg of /breath|wall/.test(scene) ? [0, 1, 2, 3] : [0]) {
      const shot = { scene, take, leg, from: 0.9, index: take, until: 4, tint: take % 3, was: "jaws" }, draw = film.scenes[scene]({ W, H }, words, { shot }), where = [scene, take, leg, W].join(" ");
      const at = (t) => { written = []; draw.lyrics(g, t); return written.join(""); };
      assert.equal(at(0.99), "", where + " before the first word");
      for (const w of words) {
        const now = at(w.start + 0.17);
        for (const c of w.text) assert.ok(now.includes(c), `${where}: ${w.text} is missing "${c}"`);
        assert.equal(at(w.start + 0.17), now, where + " after a rewind");
      }
      draw.art(g, 1);
    }
  } finally { ctx.document.createElement = original; }
});

test("a held word spells itself out along the eclipse as slowly as everywhere else", () => {
  let written = [];
  const g = new Proxy({
    fillText: (s) => written.push(s), strokeText() {}, measureText: (text) => ({ width: text.length * 52 }), getTransform: () => ({ a: 1 }),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
  }, { get: (o, k) => k in o ? o[k] : () => {} });
  const original = ctx.document.createElement;
  ctx.document.createElement = () => ({ getContext: () => g });
  try {
    for (const change of [{ over: 0.9 }, { run: [1, 4], sung: "MOOOOON" }]) for (const [W, H] of [[390, 844], [844, 390]]) {
      const words = line(0, 4, "MOON SILVER", 1).words; Object.assign(words[0], change);
      const seen = [0, 1].map((take) => {
        const draw = film.scenes.rampage({ W, H }, words, { shot: { scene: "rampage", take, from: 3.9, index: 1, until: 7, tint: 0, was: "jaws" } });
        const at = (t) => { written = []; draw.lyrics(g, t); return written.length; };
        return [4.05, 4.2, 4.45, 4.7, 4.95, 4.2].map(at);
      });
      assert.deepEqual(seen[1], seen[0], JSON.stringify(change) + " at " + W);
      assert.ok(seen[0][1] < seen[0][4], "it spells itself out");
      assert.equal(seen[1][5], seen[1][1], "after a rewind");
    }
  } finally { ctx.document.createElement = original; }
});
