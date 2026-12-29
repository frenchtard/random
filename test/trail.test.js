const test = require("node:test");
const assert = require("node:assert/strict");
const Trail = require("../trail.js");
const Tap = require("../tap.js");
const L = require("../lyrics.js");

const line = (...words) => { // [text, start, end]
  const ws = words.map(([text, start, end]) => ({ text, start, end, space: true }));
  return { text: ws.map((w) => w.text).join(" "), start: ws[0].start, end: ws.at(-1).end, words: ws };
};
const sung = (lines, o) => Trail.sing(lines, o).map((l) => l.words.map((w) => w.sung ?? w.text).join(" "));
const EN = line(["you", 0, 0.2], ["and", 0.2, 0.4], ["the", 0.4, 0.6]);

test("the letter that trails is one a singer would hold", () => {
  const en = { run: "ruuun", burn: "buuurn", days: "dayyys", likes: "liiikes", baby: "babyyy", forever: "foreverrr", heaven: "heavennn", queen: "queeeen", green: "greeeen", you: "youuu", "Fire,": "Fiiire,", "you're": "youuu're", heart: "heaaart", mmm: "mmm", OH: "OHHH" };
  for (const [w, want] of Object.entries(en)) assert.equal((Trail.stretch(w, 2) || { sung: w }).sung, want);
  for (const [w, want] of [["amour", "amouuur"], ["rose", "rooose"], ["vie", "viiie"]]) assert.equal(Trail.stretch(w, 2, "fr").sung, want);
  for (const [w, want] of [["corazón", "corazóoon"], ["noche", "nocheee"]]) assert.equal(Trail.stretch(w, 2, "es").sung, want);
  for (const w of ["I", "I'm", "雨", "привет", "42", "yeahhhh"]) assert.equal(Trail.stretch(w, 2), null, w);
});

test("`run` points at exactly the extra letters", () => {
  for (const w of ["(run)", "Fire,", "forever", "corazón", "you're"]) {
    const { sung: s, run: [at, n] } = Trail.stretch(w, 4);
    assert.equal(n, 4);
    assert.equal((s.slice(0, at) + s.slice(at + n)).length, w.length);
    assert.equal(new Set(s.slice(at, at + n)).size, 1);
  }
});

test("only held words stretch, longer notes stretch further, and one per short line", () => {
  const lines = [EN, line(["run", 1, 1.6], ["away", 1.6, 2]), line(["run", 3, 4.2]), line(["run", 5, 9]), line(["burn", 10, 12], ["it", 12, 12.2], ["down", 12.2, 15])];
  const [, quick, held, long, two] = sung(lines);
  assert.equal(quick, "run away");
  assert.match(held, /^ru{3,4}n$/);
  assert.equal(long, "ruuuuuuun");
  assert.match(two, /^burn it do{4,}wn$/);
  assert.equal(lines[3].words[0].sung, undefined, "the lyrics themselves aren't touched");
});

test("guessed times stretch nothing but a cry with room after it", () => {
  const lines = L.buildTimeline([{ text: "you and the rain", start: 0 }, { text: "all the way ooh", start: 4 }, { text: "", start: 12 }, { text: "yeah", start: 20 }, { text: "", start: 26 }], 60);
  assert.ok(lines.every((l) => l.guess));
  assert.deepEqual(sung(lines), ["you and the rain", "all the way oohhhh", "yeah"]);
});

test("times that were tapped by line are still guesses after saving", () => {
  const lines = L.buildTimeline([{ text: "hold the rain", start: 1 }, { text: "burn", start: 9 }, { text: "", start: 14 }], 60);
  const taps = Tap.create(lines);
  taps.follow(1); taps.press(1.1); // only the line
  taps.follow(9); const b = taps.press(9); taps.release(b, 12); // held
  const back = Tap.unpack(Tap.pack(taps.result()));
  assert.ok(back.lines[0].words.every((w) => w.loose));
  assert.equal(back.lines[1].words[0].loose, undefined);
  assert.match(sung(back.lines)[1], /^bu{5,}rn$/);
  assert.equal(Tap.unpack('{"v":1,"rest":[],"lines":[["a",1,[["a",1,1,2]]]]}').lines[0].words[0].loose, undefined, "older saves still open");
});

test("the listener's spelling wins, everywhere the line comes back", () => {
  const going = (t) => line(["going", t, t + 0.2], ["to", t + 0.2, t + 0.3], ["run", t + 0.3, t + 3]);
  const lines = [going(0), going(10)], key = Trail.keyOf(lines[0], 0), run = Trail.keyOf(lines[0], 2);
  assert.deepEqual(sung(lines, { edits: { [key]: "gonnaaa", [run]: "run" } }), ["gonnaaa to run", "gonnaaa to run"]);
  assert.deepEqual(Trail.sing(lines, { edits: { [key]: "gonnaaa" } })[1].words[0].run, [5, 2]);
  assert.deepEqual(sung(lines, { auto: false }), ["going to run", "going to run"]);
});

test("Longer and Shorter undo each other and stop at the proper spelling", () => {
  for (const said of ["run", "good", "more", "más", "(yeah)"]) {
    let w = said;
    for (let i = 0; i < 20; i++) w = Trail.nudge(w, said, 1);
    assert.ok(w.length > said.length + 5 && w.length < said.length + 18, w);
    for (let i = 0; i < 20; i++) w = Trail.nudge(w, said, -1);
    assert.equal(w, said);
  }
  assert.equal(Trail.nudge("雨", "雨", 1), "雨");
});
