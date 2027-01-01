const test = require("node:test");
const assert = require("node:assert/strict");
const Tap = require("../tap.js");
const L = require("../lyrics.js");

const song = () => L.buildTimeline([{ text: "one two three", start: 10 }, { text: "four five six", start: 14 }, { text: "seven eight", start: 18 }, { text: "", start: 21 }], 60);
const starts = (l) => l.words.map((w) => Number(w.start.toFixed(2)));
const tapAt = (s, ...times) => times.forEach((t) => { s.follow(t - 0.01); s.press(t); });

test("tapped words land exactly where they were tapped; other lines stay put", () => {
  const lines = song(), s = Tap.create(lines);
  tapAt(s, 10.2, 11, 12.4);
  const out = s.result();
  assert.deepEqual(starts(out[0]), [10.2, 11, 12.4]);
  assert.equal(out[1], lines[1]);
  assert.equal(s.done, 1);
});

test("holding a tap stretches the word, and never past the next one", () => {
  const s = Tap.create(song());
  s.follow(10); const a = s.press(10); s.release(a, 10.1);
  s.follow(11); const b = s.press(11); s.release(b, 12.5);
  s.follow(12.2); s.press(12.2);
  const [w1, w2] = s.result()[0].words;
  assert.ok(w1.end - w1.start <= 0.6);
  assert.equal(w2.end, 12.2);
});

test("a missed tap only costs the rest of its line", () => {
  const s = Tap.create(song());
  tapAt(s, 10, 11.5); // forgot "three"
  tapAt(s, 14, 15, 16);
  const out = s.result();
  assert.deepEqual(starts(out[1]), [14, 15, 16]);
  assert.ok(out[0].words[2].start > 11.5 && out[0].end <= 14);
});

test("a stray tap before a line doesn't throw the line off", () => {
  const s = Tap.create(song());
  tapAt(s, 10, 11, 12, 12.6);
  tapAt(s, 14, 15, 16);
  assert.deepEqual(starts(s.result()[1]), [14, 15, 16]);
});

test("lines that go by untapped are skipped", () => {
  const s = Tap.create(song());
  for (let t = 9; t < 17.8; t += 0.05) s.follow(t);
  assert.equal(s.line, 2);
  tapAt(s, 18, 19);
  assert.deepEqual(starts(s.result()[2]), [18, 19]);
  assert.equal(s.done, 1);
});

test("opening it part-way through a line joins that line, not the next", () => {
  const s = Tap.create(song());
  tapAt(s, 10.6, 11.2, 11.9);
  assert.deepEqual(starts(s.result()[0]), [10.6, 11.2, 11.9]);
  assert.deepEqual([s.line, s.word], [1, 0]);
});

test("taps long before a line is due don't count towards it", () => {
  const lines = song(), s = Tap.create(lines);
  s.follow(13); // too late for the first line
  assert.equal(s.line, 1);
  const t = Tap.create(lines);
  t.follow(5);
  assert.equal(t.press(5), null);
  assert.equal(t.waiting(5), true);
  assert.deepEqual(t.press(9.5), [0, 0]);
});

test("one tap a line moves the whole line", () => {
  const lines = song(), s = Tap.create(lines);
  s.each = "line";
  s.follow(9);
  tapAt(s, 10.5, 14.5);
  const out = s.result();
  out.slice(0, 2).forEach((l, i) => l.words.forEach((w, k) => assert.ok(Math.abs(w.start - lines[i].words[k].start - 0.5) < 0.15)));
  assert.equal(s.line, 2);
});

test("going back undoes the last tap, and rewinding the song lets a line be done again", () => {
  const s = Tap.create(song());
  tapAt(s, 10, 11);
  s.back();
  assert.deepEqual([s.line, s.word], [0, 1]);
  tapAt(s, 11.2, 12);
  s.follow(13); s.follow(9);
  assert.deepEqual([s.line, s.word], [0, 0]);
  tapAt(s, 10.3, 11.3, 12.3);
  assert.deepEqual(starts(s.result()[0]), [10.3, 11.3, 12.3]);
});

test("lyrics nobody has timed can be tapped from nothing", () => {
  const s = Tap.create(Tap.untimed("one two\n\nthree four\nfive six"));
  tapAt(s, 5, 6, 8);
  const out = s.result();
  assert.deepEqual(out.map((l) => l.text), ["one two", "three four"]);
  assert.deepEqual(starts(out[0]), [5, 6]);
  assert.ok(out[1].words[1].start > 8);
  s.follow(9); s.follow(4);
  assert.equal(s.line, 0);
});

test("a half-finished untimed song can be picked up where it was left", () => {
  const a = Tap.create(Tap.untimed("one two\nthree four\nfive six"));
  a.each = "line";
  tapAt(a, 5, 8);
  const saved = Tap.unpack(Tap.pack(a.result(), a.rest()));
  assert.equal(saved.rest, "five six");
  const b = Tap.create([...saved.lines, ...Tap.untimed(saved.rest)]);
  tapAt(b, 12, 13);
  assert.deepEqual(b.result().map((l) => l.start), [5, 8, 12]);
});

test("times always run forwards, however wild the tapping", () => {
  let a = 5; const roll = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let round = 0; round < 200; round++) {
    const s = Tap.create(round % 3 ? song() : Tap.untimed("one two three\nfour five six\nseven eight"));
    s.each = round % 2 ? "word" : "line";
    for (let t = 8; t < 24; t += 0.05 + roll() * 0.8) { s.follow(t); const x = s.press(t); if (roll() < 0.3) s.release(x, t + roll() * 2); if (roll() < 0.1) s.back(); }
    let before = -1;
    for (const l of s.result()) for (const w of l.words) { assert.ok(w.start >= before && w.end > w.start, `round ${round}`); before = w.start; }
  }
});

test("saved timings come back the same", () => {
  const s = Tap.create(song());
  tapAt(s, 10.25, 11, 12.5);
  const out = s.result(), again = Tap.unpack(Tap.pack(out)).lines;
  assert.deepEqual(starts(again[0]), [10.25, 11, 12.5]);
  assert.deepEqual(again.map((l) => l.tapped), [true, false, false]);
  assert.equal(Tap.unpack("nonsense"), null);
  assert.equal(Tap.unpack(null), null);
});

test("when the clock corrects itself, the taps it already timed move along, and older ones stay", () => {
  const s = Tap.create(song()), tap = (t) => { s.follow(t - 0.01); return s.press(t); };
  s.settle(4, -100); tap(10); s.release(tap(11), 11.6);
  s.settle(4, -99.8); // we were 0.2 s behind
  tap(12.4);
  let [line] = s.result();
  assert.deepEqual(starts(line), [10.2, 11.2, 12.4]);
  assert.equal(line.words[1].end.toFixed(2), "11.80");
  s.settle(5, -40); s.settle(5, -39.5); // a skip: another run, which says nothing about the first
  [line] = s.result();
  assert.deepEqual(starts(line), [10.2, 11.2, 12.4]);
});

test("taking back a line that was tapped again brings its old taps back, however often it was replaced", () => {
  const s = Tap.create(song());
  tapAt(s, 10, 11, 12, 14, 15, 16);
  for (const by of [0.2, 0.4]) { s.follow(8); s.follow(9.9); tapAt(s, 10 + by, 11 + by); }
  assert.deepEqual(starts(s.result()[0]).slice(0, 2), [10.4, 11.4]);
  s.back(); s.back();
  assert.deepEqual(starts(s.result()[0]).slice(0, 2), [10.2, 11.2]);
  s.back(); s.back();
  assert.deepEqual(starts(s.result()[0]), [10, 11, 12], "as they were the first time");
  assert.deepEqual(starts(s.result()[1]), [14, 15, 16], "the line after never changed");
  for (let i = 0; i < 6; i++) s.back();
  assert.equal(s.done, 0);
});

test("taps that were set aside follow the clock's corrections too", () => {
  const t = Tap.create(song());
  t.settle(1, 0);
  tapAt(t, 10, 11, 12);
  t.follow(9);
  tapAt(t, 10.5);
  t.settle(1, 0.3);
  t.back();
  assert.deepEqual(starts(t.result()[0]), [10.3, 11.3, 12.3]);
});

test("a finger that lets go late holds the word it tapped, not the one that replaced it", () => {
  const s = Tap.create(song());
  s.follow(10); const old = s.press(10);
  s.follow(8); s.follow(10); const now = s.press(10);
  s.release(old, 13);
  s.release(now, 10.1);
  assert.ok(s.result()[0].words[0].end < 13);
  s.back();
  assert.equal(s.done, 1, "the first tap is back");
});

// ---------- Which word lights up ----------

const timedLine = (text, start, each) => { const ws = text.split(" "); return { text, start, end: start + ws.length * each, words: ws.map((w, k) => ({ text: w, space: k < ws.length - 1, start: start + k * each, end: start + (k + 1) * each })) }; };
const two = () => [timedLine("paper moons rising", 2, 0.5), timedLine("over the harbour", 6, 0.5)];

test("words light up when they're sung, and stay said", () => {
  const taps = Tap.create(two());
  assert.deepEqual(taps.lit(0, 1.9), { word: -1, on: false });
  assert.deepEqual(taps.lit(0, 2.1), { word: 0, on: true });
  assert.deepEqual(taps.lit(0, 2.6), { word: 1, on: true });
  assert.deepEqual(taps.lit(0, 3.8), { word: 2, on: false });
});

test("a tapped word lights up when it's tapped, and the rest of the line follows from there", () => {
  const taps = Tap.create(two());
  taps.follow(2); taps.release(taps.press(2.3), 2.4);
  assert.deepEqual(taps.lit(0, 2.3), { word: 0, on: true });
  assert.deepEqual(taps.lit(0, 2.75), { word: 0, on: true });
  assert.deepEqual(taps.lit(0, 2.85), { word: 1, on: true });
});

test("a word stays lit for as long as it's held, and no longer than until the next one", () => {
  const taps = Tap.create([timedLine("go", 2, 0.4)]);
  taps.follow(2); const spot = taps.press(2);
  assert.deepEqual(taps.lit(0, 5), { word: 0, on: true });
  taps.release(spot, 5);
  assert.deepEqual(taps.lit(0, 4.9), { word: 0, on: true });
  assert.deepEqual(taps.lit(0, 5.1), { word: 0, on: false });
});

test("with one tap a line, the line being sung is still known after the tap has moved on", () => {
  const taps = Tap.create(two()); taps.each = "line";
  taps.follow(2);
  assert.equal(taps.singing(2), 0);
  taps.release(taps.press(2.2), 2.3);
  assert.equal(taps.line, 1);
  assert.equal(taps.singing(2.3), 0);
  assert.deepEqual(taps.lit(0, 2.8), { word: 1, on: true });
  assert.equal(taps.singing(5), -1, "nobody sings in between");
  assert.equal(taps.singing(6.3), 1);
});

test("lyrics nobody has timed only light up once they're tapped", () => {
  const taps = Tap.create(Tap.untimed("paper moons rising\nover the harbour")); taps.each = "line";
  taps.follow(3);
  assert.equal(taps.singing(3), -1);
  assert.deepEqual(taps.lit(0, 3), { word: -1, on: false });
  taps.release(taps.press(3), 3.1);
  assert.equal(taps.singing(3.1), 0);
  assert.deepEqual(taps.lit(0, 3.1), { word: 0, on: true });
  assert.ok(taps.lit(0, 9).word === 2, "its words get through at a likely pace");
  assert.equal(taps.singing(60), -1);
});

// Three words a line, half a second each.
const even = (...starts) => starts.map((from) => ({ text: "one two three", start: from, end: from + 1.5, words: ["one", "two", "three"].map((text, k) => ({ text, space: k < 2, start: from + k / 2, end: from + k / 2 + 0.5 })) }));

test("a held word stays lit until you let go or tap the next one", () => {
  const taps = Tap.create(even(2, 6));
  taps.follow(1.9);
  const first = taps.press(2);
  assert.deepEqual(taps.lit(0, 2.8), { word: 0, on: true }, "not the word that was expected at 2.5");
  assert.equal(taps.word, 1, "which is still the one to tap");
  assert.equal(taps.singing(3.9), 0, "however long it's held");
  taps.release(first, 3.2);
  assert.deepEqual(taps.lit(0, 3.25), { word: 0, on: false }, "nothing lights up between letting go and the next tap");
  const second = taps.press(3.3);
  assert.deepEqual(taps.lit(0, 3.35), { word: 1, on: true });
  taps.release(second, 3.4);
  assert.deepEqual(taps.lit(0, 2.8), { word: 0, on: true }, "and the same again on the way back");
});

test("a second finger takes over from one that's still down", () => {
  const taps = Tap.create(even(2));
  taps.follow(1.9); taps.press(2); taps.press(2.3);
  assert.deepEqual(taps.lit(0, 2.35), { word: 1, on: true });
});

test("holding on with one tap a line doesn't stop its words", () => {
  const taps = Tap.create(even(2, 6));
  taps.each = "line"; taps.follow(1.9); taps.press(2);
  assert.deepEqual(taps.lit(0, 2.7), { word: 1, on: true });
  assert.deepEqual(taps.lit(0, 3.2), { word: 2, on: true });
});

test("a line you haven't tapped lights up when its saved words say so, however early or late you tap", () => {
  for (const by of [-0.9, 0.9]) {
    const taps = Tap.create(even(2, 6));
    taps.each = "line"; taps.follow(1);
    taps.release(taps.press(2 + by), 2.1 + by);
    assert.equal(taps.lit(1, 5.9).word, -1);
    assert.deepEqual(taps.lit(1, 6.2), { word: 0, on: true });
    assert.equal(taps.singing(6.2), 1);
  }
});

test("what lights up is what gets saved", () => {
  const agree = (taps, count) => {
    const saved = Tap.unpack(Tap.pack(taps.result())).lines;
    for (let k = 0; k < count; k++) saved[k].words.forEach((w, m) => assert.equal(taps.lit(k, (w.start + w.end) / 2).word, m, `line ${k}, word ${m}`));
  };
  const late = Tap.create(even(2, 4)); // the first line runs into the second, which makes room
  late.each = "line"; late.follow(1); late.release(late.press(3.2), 3.3);
  agree(late, 2);
  const tight = Tap.create(even(2, 4)); // both tapped, so the first has to hurry
  tight.each = "line"; tight.follow(1); tight.release(tight.press(3.2), 3.3); tight.release(tight.press(4), 4.1);
  agree(tight, 2);
  tight.back();
  agree(tight, 2);
});

test("the next line lights up on time even if the one before was only half tapped", () => {
  const at = [5.9, 6.2, 6.7, 7.1, 7.3, 7.6], look = (taps, t) => { taps.follow(t); const k = taps.singing(t); return [k, k < 0 ? null : taps.lit(k, t)]; };
  const start = () => { const taps = Tap.create(even(2, 6)); taps.follow(2); taps.release(taps.press(2.9), 3); return taps; };
  const live = start(), seen = []; let asked = null;
  for (let n = 60; n <= 152; n++) { const t = n / 20; const now = look(live, t); if (t === 6.2) asked = live.line; if (at.includes(t)) seen.push(now); }
  assert.equal(asked, 0, "the tap is still for the line before, as it was");
  assert.deepEqual(seen, [[-1, null], [1, { word: 0, on: true }], [1, { word: 1, on: true }], [1, { word: 2, on: true }], [1, { word: 2, on: true }], [-1, null]]);
  const again = start(); again.follow(20); again.follow(5);
  assert.deepEqual(at.map((t) => look(again, t)), seen, "and the same on replay");
});
