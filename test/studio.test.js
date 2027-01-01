// The Studio's editing rules: what happens to a song's words when one of them is dragged, pulled or nudged.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Studio = require("../studio.js");
const Tap = require("../tap.js");
const Beat = require("../beat.js");
const Shape = require("../shape.js");

// "a@1-1.5 b@1.5-2": words with their times.
const line = (text, more) => {
  const words = text.split(" ").map((x) => { const [w, t] = x.split("@"), [start, end] = t.split("-").map(Number); return { text: w, space: true, start, end }; });
  words[words.length - 1].space = false;
  return { text: words.map((w) => w.text).join(" "), start: words[0].start, end: words[words.length - 1].end, words, ...more };
};
const song = () => [line("paper@1-1.5 moons@1.5-2 over@2.4-2.8"), line("the@4-4.2 harbour@4.2-5"), line("sleep@8-9")];
const times = (l) => l.words.map((w) => [w.start, w.end].map((x) => Math.round(x * 1000) / 1000));
const sound = (lines, length = 20) => {
  let last = -1;
  for (const l of lines) for (const w of l.words) {
    assert.ok(w.start > last, `${w.text} comes after the word before it`);
    assert.ok(w.end - w.start >= 0.049, `${w.text} lasts long enough to see`);
    assert.ok(w.start >= 0 && w.end <= length + 1e-9, `${w.text} is inside the song`);
    last = w.start;
  }
  for (const l of lines) { assert.equal(l.start, l.words[0].start); assert.equal(l.end, l.words[l.words.length - 1].end); }
};

test("a word on its own moves and keeps its length", () => {
  const was = song(), now = Studio.moved(was, 0, 2, 2.6, 20);
  assert.deepEqual(times(now[0]), [[1, 1.5], [1.5, 2], [2.6, 3]]);
  assert.equal(now[1], was[1], "other lines aren't touched");
  assert.deepEqual(times(was[0])[2], [2.4, 2.8], "what was there before isn't changed");
});

test("words sung without a gap stay joined when one of them moves", () => {
  assert.deepEqual(times(Studio.moved(song(), 0, 1, 1.7, 20)[0]).slice(0, 2), [[1, 1.7], [1.7, 2.2]]);
  assert.deepEqual(times(Studio.moved(song(), 0, 0, 0.8, 20)[0]).slice(0, 2), [[0.8, 1.5], [1.5, 2]]);
});

test("a word can't pass the words or lines beside it, however far it's dragged", () => {
  for (const to of [-50, 0, 1.2, 3, 4.1, 50]) for (const [i, l] of song().entries()) for (const j of l.words.keys()) {
    const now = Studio.moved(song(), i, j, to, 20);
    sound(now);
  }
});

test("pulling the end holds a word longer, up to the next one", () => {
  assert.deepEqual(times(Studio.held(song(), 0, 2, 3.5, 20)[0])[2], [2.4, 3.5]);
  assert.equal(times(Studio.held(song(), 0, 2, 50, 20)[0])[2][1], 4, "up to the next line");
  assert.equal(times(Studio.held(song(), 0, 0, 50, 20)[0])[0][1], 1.5, "up to the next word");
  assert.equal(times(Studio.held(song(), 2, 0, 50, 20)[2])[0][1], 20, "up to the end of the song");
  for (const to of [-5, 1, 4.1, 50]) for (const [i, l] of song().entries()) for (const j of l.words.keys()) sound(Studio.held(song(), i, j, to, 20));
});

test("a line slides as one, and can take every later line along", () => {
  const alone = Studio.slid(song(), 1, 0.5, false, 20);
  assert.deepEqual(times(alone[1]), [[4.5, 4.7], [4.7, 5.5]]);
  assert.deepEqual(times(alone[2]), [[8, 9]]);
  const all = Studio.slid(song(), 1, 0.5, true, 20);
  assert.deepEqual(times(all[1]), [[4.5, 4.7], [4.7, 5.5]]);
  assert.deepEqual(times(all[2]), [[8.5, 9.5]]);
  for (const by of [-50, -2, 2, 3.9, 50]) for (const i of [0, 1, 2]) for (const after of [false, true]) sound(Studio.slid(song(), i, by, after, 20));
});

test("sliding later lines stops at the end of the song without squashing them", () => {
  const all = Studio.slid(song(), 1, 50, true, 20);
  assert.deepEqual(times(all[2]), [[19, 20]]);
  assert.deepEqual(times(all[1]), [[15, 15.2], [15.2, 16]]);
});

test("voices that overlapped to begin with are left overlapping, and can still be moved", () => {
  const two = [line("hold@1-6"), line("me@3-3.5 now@3.5-4"), line("still@3.2-3.9 here@4.5-5")];
  const now = Studio.moved(two, 1, 1, 3.6, 20);
  assert.equal(now[0], two[0], "the long note underneath isn't cut short");
  assert.equal(times(now[1])[1][0], 3.6);
  assert.deepEqual(Studio.slid(two, 1, 0, false, 20), two);
  assert.equal(times(Studio.moved(two, 0, 0, 1.1, 20)[0])[0][0], 1.1);
});

test("words that start together can be moved apart, and never change places", () => {
  const tied = () => [line("one@1-1 two@1-2 three@2-3"), line("later@5-6")], order = (l) => l.words.every((w, k) => !k || w.start >= l.words[k - 1].start);
  for (const j of [0, 1]) for (const to of [0.8, 1.2, 4]) {
    const now = Studio.moved(tied(), 0, j, to, 20), back = Tap.unpack(Tap.pack(now, [], true));
    assert.ok(order(now[0]) && order(back.lines[0]), `${j} to ${to}`);
  }
  assert.equal(times(Studio.moved(tied(), 0, 1, 1.2, 20)[0])[1][0], 1.2);
  assert.equal(times(Studio.moved(tied(), 0, 0, 0.8, 20)[0])[0][0], 0.8);
  const three = [line("one@1-1 two@1-1 three@1-2")];
  for (const j of [0, 1, 2]) for (const to of [0.5, 1.5]) assert.ok(order(Studio.moved(three, 0, j, to, 20)[0]));
});

test("lines keep their order, also when two voices sing at once", () => {
  const two = () => [line("hold@1-2 on@3-6"), line("me@2-2.5 now@3.5-4"), line("still@3.2-3.9")];
  for (let i = 0; i < 3; i++) for (let j = 0; j < two()[i].words.length; j++) for (const to of [0, 2.7, 9]) {
    const now = Studio.moved(two(), i, j, to, 20);
    for (let k = 1; k < 3; k++) assert.ok(now[k].start >= now[k - 1].start, `${i} ${j} to ${to}`);
  }
  const same = [line("a@1-2"), line("b@1-2")];
  assert.equal(Studio.moved(same, 0, 0, 3, 20), same);
  assert.equal(times(Studio.slid(two(), 1, 0.3, false, 20)[1])[0][0], 2.3, "a second voice can be slid too");
  assert.equal(times(Studio.slid(two(), 1, -0.3, false, 20)[1])[0][0], 1.7);
});

test("placing a word makes it certain, and its neighbours stay guesses", () => {
  const was = [line("paper@1-1.5 moons@1.5-2", { guess: true }), song()[1]];
  const now = Studio.moved(was, 0, 1, 1.6, 20);
  assert.deepEqual(now[0].words.map((w) => !!w.loose), [true, false]);
  assert.ok(!now[0].guess && now[0].tapped);
  assert.ok(Studio.slid(was, 0, 0.1, false, 20)[0].words.every((w) => w.loose), "sliding a line says nothing about the words in it");
});

test("everything can be undone and done again, and nudges in a row count as one step", () => {
  const e = Studio.edit(song());
  assert.ok(!e.changed && !e.undo());
  e.commit(Studio.moved(e.now, 0, 2, 2.5, 20), "nudge", 0);
  e.commit(Studio.moved(e.now, 0, 2, 2.6, 20), "nudge", 300);
  e.commit(Studio.held(e.now, 0, 2, 3.2, 20), "end", 500);
  const end = e.now;
  assert.ok(e.changed && e.canUndo && !e.canRedo);
  assert.ok(e.undo());
  assert.equal(times(e.now[0])[2][0], 2.6);
  assert.ok(e.undo());
  assert.deepEqual(e.now, song());
  assert.ok(!e.changed && !e.canUndo);
  assert.ok(e.redo() && e.redo());
  assert.deepEqual(e.now, end);
  e.undo();
  e.commit(Studio.slid(e.now, 2, 1, false, 20), "slide", 9000);
  assert.ok(!e.canRedo, "a new change leaves nothing to do again");
  assert.ok(!e.commit(e.now, "slide", 9100), "no change isn't a step");
});

test("one undo covers words, energy and settings alike", () => {
  const first = { lines: song(), energy: [], beat: null, spell: {}, letters: "", genre: "", vibe: "", offset: 0, stretch: true }, e = Studio.edit(first);
  e.commit({ ...e.now, energy: Shape.stroke([], [1, 0.2], [3, 0.8]) }, undefined, 0);
  e.commit({ ...e.now, vibe: "sad" }, undefined, 10);
  e.commit({ ...e.now, lines: Studio.moved(e.now.lines, 0, 2, 2.6, 20) }, "move 0 2", 20);
  e.undo(); assert.equal(e.now.lines, first.lines); assert.equal(e.now.vibe, "sad");
  e.undo(); e.undo(); assert.equal(e.now, first); assert.ok(!e.changed);
  e.redo(); assert.ok(e.now.energy.some((x) => x != null)); assert.equal(e.now.vibe, "");
});

test("putting every word on the beat leaves the lines that are on it alone", () => {
  const beat = Beat.solve([{ run: 0, taps: Array.from({ length: 40 }, (_, i) => 1 + i * 0.5) }]), was = [line("paper@1-1.5 moons@1.5-2"), line("over@4.06-4.5 there@4.55-5")], now = Studio.snapped(was, beat);
  assert.equal(now[0], was[0]); assert.notEqual(now[1], was[1]);
  for (const w of now[1].words) { const n = Beat.count(beat, w.start) * 4; assert.ok(Math.abs(n - Math.round(n)) < 0.02, w.text); }
});

test("putting every word on the beat changes nothing where the beat isn't known", () => {
  const beat = Beat.solve([{ run: 0, taps: Array.from({ length: 16 }, (_, i) => 1 + i * 0.5) }]), was = [line("paper@61.1-61.5"), line("moons@65.1-65.5")];
  assert.equal(Studio.snapped(was, beat), was, "the very same, or it would count as timed by hand");
});

test("a word near a beat is pulled on to it, and one further off is left alone", () => {
  const beat = Beat.solve([{ run: 0, taps: Array.from({ length: 40 }, (_, i) => 1 + i * 0.5) }]);
  assert.ok(!beat.why);
  assert.ok(Math.abs(Studio.pulled(beat, 3.02, 0.03) - 3) < 1e-6);
  assert.equal(Studio.pulled(beat, 3.05, 0.03), 3.05);
  assert.equal(Studio.pulled(null, 3.02, 0.03), 3.02);
  assert.equal(Studio.pulled(beat, 3.06, 0.5), 3.06, "however far out you are zoomed, there is room between two beats");
});

test("timing made in the Studio is stored to the hundredth and says it's exact", () => {
  const lines = Studio.moved(song(), 0, 2, 2.61, 20);
  const back = Tap.unpack(Tap.pack(lines, ["left over"], true));
  assert.ok(back.exact);
  assert.deepEqual(back.lines.map(times), lines.map(times));
  assert.equal(back.rest, "left over");
  assert.ok(!Tap.unpack(Tap.pack(lines)).exact, "tapped timing doesn't");
});

test("where a loop starts and ends gives you a run-up and a breath", () => {
  assert.deepEqual(Studio.round(song()[1], 20), [3, 5.6]);
  assert.deepEqual(Studio.round(line("go@0.2-0.4"), 20).map((x) => Math.round(x * 10) / 10), [0, 2.5]);
});

test("a line that overlaps another can't be slid off the end of the song", () => {
  const two = [line("lead@92-98 tail@98-99.5"), line("second@96-97")];
  assert.deepEqual(times(Studio.slid(two, 0, 2.5, false, 100)[0]), [[92.5, 98.5], [98.5, 100]]);
  // Whatever you slide, every word stays inside the song and no line changes places.
  const voices = () => [line("a@0.2-3 b@3-9"), line("c@1-2 d@2-4"), line("e@5-9.5"), line("f@9-9.8")], held = (l) => times(l).map(([a, b]) => Math.round((b - a) * 1000));
  for (let i = 0; i < 4; i++) for (const by of [-20, -0.5, 0.5, 20]) for (const after of [false, true]) {
    const now = Studio.slid(voices(), i, by, after, 10);
    now.forEach((l, k) => { assert.ok(l.words.every((w) => w.start >= 0 && w.end <= 10 + 1e-9), `${i} by ${by}`); if (k) assert.ok(l.start >= now[k - 1].start); });
    if (Math.abs(by) < 1) assert.deepEqual(held(now[i]), held(voices()[i])); // pushed all the way into the next line, its last word is cut short
  }
});

test("a loop only covers what Spotify can play with the lyrics shifted", () => {
  // Shifted by 3 s, the song's first moment is 3 s into the lyrics.
  assert.equal(Studio.round(line("go@0.2-0.6"), 120, 3), null, "over before the song starts");
  assert.deepEqual(Studio.round(line("go@3.5-4"), 120, 3), [3, 5.5]);
  // Shifted the other way, the song ends before the lyrics do, and Spotify must never get as far as its next one.
  assert.equal(Studio.round(line("bye@118-119"), 120, -3), null);
  assert.deepEqual(Studio.round(line("bye@114-117"), 120, -3), [113, 116]);
  assert.deepEqual(Studio.round(line("bye@118-120"), 120, 0), [117, 119]);
  for (const shift of [-5, -3, -0.1, 0, 0.1, 3, 5]) for (const at of [0, 0.5, 2, 4, 60, 113, 116, 118, 119.5]) {
    const r = Studio.round({ start: at, end: at + 0.5 }, 120, shift);
    if (!r) continue;
    assert.ok(r[0] - shift >= 0 && r[1] - shift < 120 && r[1] <= 120, `${shift} ${at}`);
    assert.ok(r[1] - r[0] >= 1, "long enough not to seek over and over");
  }
});
