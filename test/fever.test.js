// Synthetic cues. Use Show's actual spelling, grapheme and held-note rules.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const gradient = () => ({ addColorStop() {} });
function pen() {
  const marks = [], ink = [];
  return {
    marks, ink, globalAlpha: 1, depth: 0,
    save() { this.depth++; },
    restore() { assert.ok(this.depth-- > 0); },
    measureText(s) { return { width: s.length * 80, actualBoundingBoxAscent: 120, actualBoundingBoxDescent: 20 }; },
    createLinearGradient: gradient, createRadialGradient: gradient, createPattern() { return {}; },
    translate() {}, rotate() {}, scale() {}, transform() {}, clip() {},
    fill() { this.drawn = true; }, fillRect() { this.drawn = true; }, stroke() {},
    strokeText(s) { marks.push(s); }, fillText(s) { marks.push(s); ink.push(s); },
  };
}
const page = vm.createContext({
  document: { createElement: () => ({ getContext: pen }) },
  Path2D: class { moveTo() {} lineTo() {} ellipse() {} closePath() {} roundRect() {} },
});
page.window = page;
const load = file => vm.runInContext(fs.readFileSync(require.resolve("../" + file), "utf8"), page, { filename: file });
load("moves.js");
load("show.js");
let film;
const register = page.Show.tailor;
page.Show.tailor = make => register(kit => (film = make(kit)));
load("songs/fever.js");

function cue(line, start, end, text, more = {}) {
  const word = Object.freeze({ start, end, text, ...more });
  return Object.freeze({ line, start, end, text, words: Object.freeze([word]) });
}
function plan(lines, duration) {
  const shots = Array.from(film.script({ lines, duration }));
  assert.deepEqual(shots.flatMap(s => s.words), lines.flatMap(l => l.words));
  for (const [i, s] of shots.entries()) {
    assert.ok(film.scenes[s.scene] && film.inks[s.way], s.scene);
    assert.ok(s.from < s.until, s.scene);
    assert.equal(s.until, shots[i + 1]?.from ?? duration);
    for (const w of s.words) assert.ok(s.from <= w.start && w.end <= s.until, w.text);
  }
  return shots;
}
function prepare(s, W = 1280, H = 720) {
  return film.scenes[s.scene]({ W, H }, s.words, { shot: s, until: s.until, title: "Fever" });
}
function record(layer, t) {
  const g = pen();
  layer(g, t);
  assert.equal(g.depth, 0);
  return g;
}

test("FEVER joins split phrases and keeps overlapping voices on their own clocks", () => {
  const lines = [
    cue(0, 1, 1.2, "co", { space: false }), cue(0, 1.2, 1.3, "ld", { space: true }),
    cue(0, 1.55, 2.4, "hot", { space: false }), cue(1, 1.9, 2.1, "echo"), cue(2, 2.4, 3, "ash"),
  ];
  const [first, next] = plan(lines, 4);
  assert.equal(first.scene, "coldhot");
  assert.equal(first.label, "cold hot echo");
  assert.equal(next.from, 2.4);
  const { lyrics } = prepare(first);
  const at = t => record(lyrics, t).ink.join("").toLowerCase();
  assert.equal(at(1.54), "cold");
  assert.equal(at(1.89), "coldhot");
  assert.equal(at(2.05), "coldhotecho");
});

test("FEVER protects short pickups and the last 60 ms cue from early cuts and the cooldown", () => {
  const lines = [cue(0, 4, 4.1, "tin"), cue(1, 4.1, 5, "relay"), cue(2, 12, 12.06, "oh")];
  const shots = plan(lines, 18);
  assert.equal(shots[0].scene, "boot");
  assert.ok(shots.some(s => s.from > 5 && s.until <= 12 && !s.words.length));
  const last = shots.find(s => s.words[0]?.text === "oh");
  assert.equal(record(prepare(last).lyrics, 12.03).ink.join("").toLowerCase(), "oh");
  assert.equal(shots.at(-1).scene, "breaks");
  assert.equal(shots.at(-1).fever(18), 36.6);
  assert.equal(plan(lines, 12.06).at(-1).words[0].text, "oh");
});

test("FEVER remembers a plain line across eight distinct cues and replans deterministically", () => {
  const lines = ["glass", "echo", "sand", "rust", "silver", "chalk", "wire", "violet", "glass"]
    .map((s, i) => cue(i, i + 1, i + 1.6, s));
  const a = plan(lines, 10);
  const summary = shots => shots.map(s => [s.scene, s.way, s.n, s.from, s.until, s.fever(s.from)]);
  assert.deepEqual(summary(a), summary(plan(lines, 10)));
  assert.ok(new Set(a.slice(0, 8).map(s => s.scene)).size >= 6);
  assert.equal(a[0].scene, a[8].scene);
  assert.ok(a[8].n > a[0].n);
  assert.notEqual(a[0].way, a[8].way);
});

test("FEVER puts the space after the last joined syllable, even at the end of a line", () => {
  const words = ["A", "B", "C"].map((text, i) => cue(0, i / 2, i / 2 + .5, text, { space: i === 1 }).words[0]);
  // Equal-width letters on one row. AB should be tighter than B C.
  const g = pen(), centers = [];
  g.translate = x => { g.x = x; };
  g.fillText = () => centers.push(g.x);
  prepare({ scene: "impact", words, from: 0, until: 3 }, 1920, 720).lyrics(g, 2);
  assert.equal(centers.length, 3);
  const [a, b, c] = centers;
  assert.ok(b - a < c - b, "AB C was spaced as A BC");
});

test("FEVER honours edited spelling and held letters even on a seek backwards", () => {
  const line = cue(0, 1, 2, "breath", { yours: true, sung: "Été", over: .6 });
  const [shot] = plan([line], 3);
  assert.equal(shot.scene, "breath");
  assert.equal(shot.label, "Été");
  const { lyrics } = prepare(shot, 390, 844);
  const at = t => record(lyrics, t).ink.join("");
  assert.equal(at(.999), "");
  assert.equal(at(1.01), "É");
  assert.equal(at(1.31), "Ét");
  assert.equal(at(1.61), "Été");
  assert.equal(at(1.29), "É");
  assert.equal(line.words[0].text, "breath");
});

test("Every FEVER shot separates live lyrics from temperature readouts and needs no photos", () => {
  assert.equal(page.Show.hasPhotos("fever"), false);
  for (const scene of Object.keys(film.scenes)) {
    const { words } = cue(0, 1, 2, "silver");
    const p = prepare({ scene, words, from: 0, until: 3 });
    const art = record(p.art, 1.6);
    assert.ok(art.drawn && art.marks.every(s => /^\d+\.\d°(?:C)?$/.test(s)), scene);
    assert.deepEqual(record(p.lyrics, .999).marks, [], scene);
    assert.equal(record(p.lyrics, 1.5).ink.join("").toLowerCase(), "silver", scene);
  }
});
