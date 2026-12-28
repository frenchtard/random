// node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../lyrics.js");
const yaml = require("../vendor/js-yaml.min.js");

test("LRC: repeated stamps, 2/3 digit fractions, metadata and breaks", () => {
  const got = L.parseLrc("[ar: Someone]\n[00:10.50][01:00.250]Again\n[00:12.00]\n[00:05]First <00:05.50>word\njunk");
  assert.deepEqual(got, [
    { text: "First word", start: 5 },
    { text: "Again", start: 10.5 },
    { text: "", start: 12 },
    { text: "Again", start: 60.25 },
  ]);
});

test("estimated words stay in order and inside the line", () => {
  const [a] = L.buildTimeline(L.parseLrc("[00:01.00]one extraordinary thing, okay\n[00:04.00]next"), 10);
  assert.equal(a.words[0].start, 1);
  a.words.forEach((w, i) => { assert.ok(w.end > w.start); if (i) assert.equal(w.start, a.words[i - 1].end); });
  assert.ok(a.end <= 4);
  const len = (w) => w.end - w.start;
  assert.ok(len(a.words[1]) > len(a.words[0]));
});

test("lyricsfile: real word timings, syllables glued, held note kept", () => {
  const doc = yaml.load(`
lines:
  - text: Hello world
    start_ms: 1000
    words:
      - { text: 'Hel', start_ms: 1000 }
      - { text: 'lo ', start_ms: 1200 }
      - { text: 'world', start_ms: 1500, end_ms: 3500 }
  - { text: Later, start_ms: 4000 }`);
  const [a, b] = L.buildTimeline(L.parseLyricsfile(doc), 10);
  assert.deepEqual(a.words, [
    { text: "Hello", start: 1, end: 1.5, space: true },
    { text: "world", start: 1.5, end: 3.5, space: true },
  ]);
  assert.equal(b.text, "Later");
});

test("lyricsfile: bare words without trailing spaces stay separate", () => {
  const doc = yaml.load("lines: [{text: Hello world, start_ms: 1000, words: [{text: Hello, start_ms: 1000}, {text: world, start_ms: 1500}]}]");
  const [a] = L.buildTimeline(L.parseLyricsfile(doc), 10);
  assert.deepEqual(a.words.map((w) => w.text), ["Hello", "world"]);
});

test("lyricsfile: the last word is held until the line ends", () => {
  const at = (end_ms) => {
    const doc = { lines: [
      { text: "Oh no", start_ms: 1000, end_ms, words: [{ text: "Oh ", start_ms: 1000 }, { text: "no", start_ms: 1500 }] },
      { text: "Later", start_ms: 9000 },
    ] };
    return L.buildTimeline(L.parseLyricsfile(doc), 20)[0].words[1].end;
  };
  assert.equal(at(5500), 5.5);
  assert.equal(at(1800), 1.8);
  assert.equal(at(9000), 3.5); // copied from the next line: fall back to a guess
});

test("malformed lyricsfiles give nothing rather than exploding", () => {
  for (const doc of [null, "hi", {}, { lines: "no" }, { lines: [null, {}, { text: "x" }] }]) {
    assert.deepEqual(L.parseLyricsfile(doc), []);
  }
});

test("unspaced scripts split into words", () => {
  const w = L.splitWords("今日は雨です。");
  assert.ok(w.length > 1);
  assert.equal(w.map((x) => x.text).join(""), "今日は雨です。");
});

test("cues: intro rises, line sings, break rises, song ends", () => {
  const lines = L.buildTimeline(L.parseLrc("[00:10.00]one two\n[00:12.00]three\n[00:14.00]\n[00:30.00]four"), 60);
  assert.equal(L.cueAt(lines, 5).mode, "rise");
  assert.equal(L.cueAt(lines, 5).index, 0);
  assert.deepEqual(L.cueAt(lines, 10.1), { mode: "sing", index: 0 });
  assert.deepEqual(L.cueAt(lines, 12), { mode: "sing", index: 1 });
  const gap = L.cueAt(lines, 25);
  assert.equal(gap.mode, "rise"); assert.equal(gap.index, 2); assert.ok(gap.amount > 0.5 && gap.amount < 1);
  assert.deepEqual(L.cueAt(lines, 30), { mode: "sing", index: 2 });
  assert.equal(L.cueAt(lines, 55).mode, "over");
  assert.equal(L.cueAt([], 5).mode, "over");
});

test("titles lose their marketing suffixes, but not their words", () => {
  assert.equal(L.cleanTitle("Song - Remastered 2011"), "Song");
  assert.equal(L.cleanTitle("Song (feat. Someone) [Radio Edit]"), "Song");
  assert.equal(L.cleanTitle("Live and Learn"), "Live and Learn");
  assert.equal(L.cleanTitle("With You"), "With You");
});

test("matching prefers word sync, rejects wrong length, artist or title", () => {
  const track = { title: "Song - Remastered", artists: ["Björk"], album: "A", duration: 200 };
  const r = (o) => ({ trackName: "Song", artistName: "Bjork", albumName: "A", duration: 200, syncedLyrics: "x", ...o });
  assert.equal(L.pickBest([r({ id: 1 }), r({ id: 2, hasWordSync: true })], track).id, 2);
  assert.equal(L.pickBest([r({ duration: 240 })], track), null);
  assert.equal(L.pickBest([r({ artistName: "Tribute Band" })], track), null);
  assert.equal(L.pickBest([r({ trackName: "Other" })], track), null);
});
