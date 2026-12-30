const test = require("node:test");
const assert = require("node:assert/strict");
const Letters = require("../letters.js");

const song = (long, texts = ["paper lanterns drifting home", "I carry every candle"]) => {
  let t = 0;
  return texts.map((text) => { const words = text.split(" ").map((x) => ({ text: x, space: true, start: t, end: (t += long) })); return { text, start: words[0].start, end: t, words }; });
};
const spelled = (lines) => lines.flatMap((l) => l.words.map((w) => w.over));

test("a quick song keeps its letters exactly as they were", () => {
  const lines = song(0.2);
  assert.equal(Letters.auto(lines), 0);
  assert.equal(Letters.pace(lines), lines);
});

test("the slower the singing, the longer a word's letters take", () => {
  const [quick, middling, slow] = [0.28, 0.42, 0.8].map((x) => Letters.auto(song(x)));
  assert.equal(quick, 0);
  assert.ok(middling > 0 && middling < slow);
  const over = Letters.pace(song(0.8))[0].words[1].over;
  assert.ok(over > 0.4 && over < 0.8, String(over));
});

test("a chosen speed wins over the song's own, both ways", () => {
  const took = (long, id) => Letters.pace(song(long), id)[0].words[1].over;
  assert.ok(took(0.8, "medium") < took(0.8, "slow") && took(0.8, "slow") < took(0.8, "sung"));
  assert.equal(took(0.8, "together"), 0);
  assert.equal(took(0.8, "fast"), undefined);
  assert.ok(took(0.25, "slow") > 0.1);
});

test("the last letter always arrives before the word is over", () => {
  for (const { id } of Letters.LEVELS) for (const long of [0.05, 0.12, 0.3, 0.8, 2, 6]) for (const over of spelled(Letters.pace(song(long), id))) if (over !== undefined) assert.ok(over >= 0 && over < long, `${id} ${long} ${over}`);
});

test("a very long note doesn't keep a short word waiting, unless asked to", () => {
  const word = (id) => Letters.pace([{ text: "bare", start: 0, end: 8, words: [{ text: "bare", start: 0, end: 8 }] }], id)[0].words[0].over;
  assert.ok(word("slow") <= 0.9);
  assert.ok(word("sung") > 7);
});

test("words that overlap, single letters and empty songs do no harm", () => {
  const [l] = Letters.pace([{ text: "I am", start: 0, end: 2, words: [{ text: "I", start: 0, end: 2 }, { text: "am", start: 0, end: 2 }] }], "slow");
  assert.deepEqual(l.words.map((w) => w.over >= 0 && w.over < 2), [true, true]);
  assert.equal(l.words[0].over, 0);
  assert.equal(Letters.auto([]), 0);
  assert.deepEqual(Letters.pace([], "slow"), []);
});
