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

test("titles lose their marketing suffixes, but not their words", () => {
  assert.equal(L.cleanTitle("Song - Remastered 2011"), "Song");
  assert.equal(L.cleanTitle("Song (feat. Someone) [Radio Edit]"), "Song");
  assert.equal(L.cleanTitle("Live and Learn"), "Live and Learn");
  assert.equal(L.cleanTitle("With You"), "With You");
});

test("matching prefers word sync, rejects wrong length, artist or title", () => {
  const track = { title: "Song - Remastered", artists: ["Björk"], album: "A", duration: 200 };
  const r = (o) => ({ trackName: "Song", artistName: "Bjork", albumName: "A", duration: 200, syncedLyrics: "[00:01]x", ...o });
  assert.equal(L.pickBest([r({ id: 1 }), r({ id: 2, hasWordSync: true })], track).id, 2);
  assert.equal(L.pickBest([r({ id: 1 }), r({ id: 2, hasWordSync: true, duration: 202 })], track).id, 1);
  assert.equal(L.pickBest([r({ duration: 240 })], track), null);
  assert.equal(L.pickBest([r({ artistName: "Tribute Band" })], track), null);
  assert.equal(L.pickBest([r({ trackName: "Other" })], track), null);
});

const song = (text) => text.split("").map((c, i) => ({ text: `line ${c} here`, words: [{}, {}, {}], start: i, end: i + 1 }));
const marks = (text) => L.findChorus(song(text)).map((x) => (x ? "x" : ".")).join("");

test("the chorus is what comes back, plus what sits inside it", () => {
  assert.equal(marks("abcdXYZefghXYZ"), "....xxx....xxx");
  assert.equal(marks("abcdXYeXfghiXYjXklmn"), "....xxxx....xxxx....");
  assert.equal(marks("abcdef"), "......");
});

test("very repetitive songs still get a chorus, unless there's only one line", () => {
  const found = marks("aaaaXYZaaaaXYZaaaaXYZ");
  assert.equal(found, "....xxx....xxx....xxx");
  assert.equal(marks("aaaaaaaa"), "........");
});

test("long lines are cut at a breath, short ones aren't", () => {
  const say = (text, held = 0.3) => text.split(" ").map((w, i) => ({ text: w, start: i * held, end: (i + 1) * held }));
  const cut = (words) => L.phrases(words).map((p) => p.map((w) => w.text).join(" "));
  assert.deepEqual(cut(say("one two three four")), ["one two three four"]);
  assert.deepEqual(cut(say("one two three four five, six seven eight nine ten")), ["one two three four five,", "six seven eight nine ten"]);
  const long = say(Array.from({ length: 24 }, (_, i) => `w${i}`).join(" "));
  assert.ok(L.phrases(long).every((p) => p.length <= 8 && p.length >= 3));
  assert.deepEqual(L.phrases(long).flat(), long);
  // Too quick to cut without the halves flickering past.
  assert.equal(L.phrases(say("a b c d e f g h i j", 0.1)).length, 1);
});

test("a phrase timed as one word is split when the script has no spaces", () => {
  const [line] = L.buildTimeline([{ text: "二人だけの空が広がる", start: 0, end: 5, words: [{ text: "二人だけの空が広がる", start: 0, end: 5 }] }], 10);
  assert.ok(line.words.length > 2);
  assert.equal(line.words.map((w) => w.text).join(""), "二人だけの空が広がる");
  assert.equal(line.words[0].start, 0);
  assert.equal(line.words.at(-1).end, 5);
  line.words.slice(1).forEach((w, i) => assert.equal(w.start, line.words[i].end));
});

// Six people time the same ten lines; `tweak` says how each one gets it wrong.
const crowd = (tweaks, extra = {}) => tweaks.map((tweak, k) => ({
  id: k, trackName: "Song", artistName: "Band", duration: 100, ...extra,
  syncedLyrics: Array.from({ length: 10 }, (_, i) => `[00:${(5 + i * 5 + tweak(i)).toFixed(2).padStart(5, "0")}]line number ${"abcdefghij"[i]}`).join("\n"),
}));
const track = { title: "Song", artists: ["Band"], album: "", duration: 100 };
const starts = (lines) => lines.map((l) => Math.round(l.start * 100) / 100);
const right = Array.from({ length: 10 }, (_, i) => 5 + i * 5);
const near = (got, want, by) => got.forEach((x, i) => assert.ok(Math.abs(x - want[i]) <= by, `line ${i}: ${x} is not ${want[i]}`));

test("lines one person got wrong are outvoted", () => {
  const slip = (at, by) => (i) => (i === at ? by : 0);
  near(starts(L.agree(crowd([slip(3, 1), slip(5, -0.9), slip(7, 0.8), slip(1, 1.2), slip(8, 0.02)]), track).lines), right, 0.05);
});

test("people who are early throughout don't drag the rest with them", () => {
  near(starts(L.agree(crowd([() => -1, () => -0.85, () => 0, () => 0.1, () => -0.1, (i) => (i % 2) * 0.1]), track).lines), right, 0.1);
});

test("too few versions, or other edits of the song, get no vote", () => {
  assert.equal(L.agree(crowd([() => 0, () => 0.1, () => 0.2]), track), null);
  assert.equal(L.agree(crowd([() => 0, () => 0.1, () => 0.2, () => 0.3, () => 0.4], { duration: 103 }), track), null);
});

test("a machine-timed file keeps its words, and a line it got wrong moves whole", () => {
  const file = { lines: right.map((s, i) => ({ text: `line number ${"abcdefghij"[i]}`, start_ms: (s + (i === 4 ? 1.5 : 0)) * 1000, words: ["line ", "number ", "abcdefghij"[i]].map((text, k) => ({ text, start_ms: (s + (i === 4 ? 1.5 : 0) + k * 0.4) * 1000 })) })) };
  const all = crowd([() => 0, () => 0.1, () => -0.1, (i) => (i % 2) * 0.1, (i) => (i % 3) * 0.1]);
  Object.assign(all[0], { hasWordSync: true, lyricsfile: "x" });
  const { lines: out, about } = L.agree(all, track, () => file);
  assert.deepEqual([about.id, about.machine, about.people, about.shifted.map((x) => x.line)], [0, true, 5, [5]]);
  near(starts(out), right, 0.12);
  assert.equal(out[4].words.length, 3);
  assert.ok(Math.abs(out[4].words[2].start - out[4].start - 0.8) < 0.001);
  // An unreadable file is ignored rather than fatal.
  near(starts(L.agree(all, track, () => { throw new Error("bad yaml"); }).lines), right, 0.15);
});

test("a machine's timing saved as someone's own doesn't get a vote, and two real people can overrule it", () => {
  const right = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], wrong = right.map((s, i) => (i === 6 ? s + 3 : s));
  const name = (i) => `line ${"abcdefghij"[i]} here`;
  const lrc = (starts) => starts.map((s, i) => `[${String(Math.floor(s / 60)).padStart(2, "0")}:${(s % 60).toFixed(2).padStart(5, "0")}]${name(i)}`).join("\n");
  const doc = { lines: wrong.map((s, i) => ({ text: name(i), start_ms: s * 1000, words: name(i).split(" ").map((w, k) => ({ text: `${w} `, start_ms: (s + k * (i === 6 ? 0.05 : 0.4)) * 1000 })) })) };
  const rec = (id, more) => ({ id, trackName: "Song", artistName: "Band", duration: 120, ...more });
  const copies = [1, 2, 3].map((id) => rec(id, { syncedLyrics: lrc(wrong.map((s) => s + id * 0.03)) }));
  const file = rec(9, { hasWordSync: true, lyricsfile: "x" });
  const people = [0.2, -0.15].map((d, k) => rec(20 + k, { syncedLyrics: lrc(right.map((s, i) => s + d + (i % 2 ? 0.1 : -0.1))) }));
  const track = { title: "Song", artists: ["Band"], duration: 120 };
  assert.equal(L.agree([file, ...copies], track, () => doc), null);
  const { lines, about } = L.agree([file, ...copies, ...people], track, () => doc);
  assert.equal(about.people, 2);
  assert.deepEqual(about.shifted.map((x) => x.line), [7]);
  assert.ok(Math.abs(lines[6].start - 70) < 0.3);
  assert.equal(lines[6].words, undefined); // crammed into an instant, so timed afresh
  assert.ok(lines[5].words);
});

test("words a machine piled up are spread out again, and fast singing is left alone", () => {
  const line = (starts, text) => ({ text, start: starts[0], words: text.split(" ").map((w, i) => ({ text: `${w} `, start: starts[i], end: null })) });
  const starts = (l) => l.words.map((w) => w.start);
  const blink = L.buildTimeline([line([10, 10.06, 10.12, 10.18, 10.24], "gone in half a second"), { text: "next", start: 12.5 }], 20)[0];
  assert.ok(starts(blink)[4] > 11, "spread over the wait that follows");
  const heap = L.buildTimeline([line([10, 11.8, 11.82, 11.83, 11.85], "one then all at once"), { text: "next", start: 12 }], 20)[0];
  assert.ok(starts(heap)[4] - starts(heap)[1] > 0.5);
  const fast = [10, 10.1, 10.19, 10.3, 10.4, 10.5];
  assert.deepEqual(starts(L.buildTimeline([line(fast, "this is just a quick one"), { text: "next", start: 10.7 }], 20)[0]), fast);
});

test("pace counts the words a second while there's singing", () => {
  const line = (from, each, n) => ({ words: Array.from({ length: n }, (_, i) => ({ text: "la", start: from + i * each, end: from + (i + 1) * each })) });
  const sung = [line(0, 0.8, 5), line(60, 0.8, 5)]; // the long gap doesn't make it slower
  assert.ok(Math.abs(L.pace(sung) - 1.25) < 0.01);
  assert.ok(L.pace([line(0, 0.2, 10)]) > 4.9);
  assert.equal(L.pace([]), 2);
  assert.equal(L.pace(undefined), 2);
  assert.equal(L.pace([{ words: [] }, line(0, 1, 1)]), 2);
});

// A song as [text, start] lines: a machine's file, and people who time it `off` seconds away.
const twice = (machine, people) => {
  const rec = (id, more) => ({ id, trackName: "Song", artistName: "Band", duration: 120, ...more });
  const doc = { lines: machine.map(([text, s]) => ({ text, start_ms: s * 1000, words: text.split(" ").map((w, k) => ({ text: `${w} `, start_ms: (s + k * 0.4) * 1000 })) })) };
  const lrc = (lines, off) => lines.map(([text, s], i) => `[00:${(s + off + (i % 2) * 0.14).toFixed(2).padStart(5, "0")}]${text}`).join("\n");
  return L.agree([rec(9, { hasWordSync: true, lyricsfile: "x" }), ...people.map((p, k) => rec(k, { syncedLyrics: lrc(p, k * 0.13) }))], { title: "Song", artists: ["Band"], duration: 120 }, () => doc);
};

test("a repeated line isn't mistaken for the copy before it when people break lines elsewhere", () => {
  const machine = [["one two three", 5], ["so long I'll be moving on", 10], ["moving on", 16], ["you always know", 22], ["the whole truth", 27]];
  const person = [["one two three", 5], ["so long I'll be", 10], ["moving on", 12.4], ["moving on now", 16], ["you always know", 22], ["the whole truth", 27]];
  assert.deepEqual(twice(machine, [person, person, person, person]).about.shifted, []);
});

test("a line stays put when the song's own repeat of it has the same rhythm", () => {
  const machine = [["I watch you go", 5], ["and it plays out", 8.5], ["so long", 11.4], ["a verse goes here", 20], ["I watch you go", 30], ["and it plays out", 33.6], ["so long", 36.5]];
  const late = (at) => machine.map(([text, s], i) => [text, s + (at.includes(i) ? 0.9 : 0)]);
  assert.deepEqual(twice(machine, [late([1]), late([1]), late([1]), late([1])]).about.shifted, []);
  // Out in both choruses is a mistake the machine made twice.
  assert.deepEqual(twice(machine, [late([1, 5]), late([1, 5]), late([1, 5]), late([1, 5])]).about.shifted.map((x) => x.line), [2, 6]);
});

test("a song nobody has timed gives up its hooks: what it repeats, or what has its title in it", () => {
  const text = "[Chorus]\nTurn the paper moon around\nTurn the paper moon around, \nSomething that only comes once in here\n\nLet it go (oh)\nLet it go\nLet it go\nPaper Moon\nPaper Moon\nhey\nhey\nhey";
  const lines = L.roughly(text, 100);
  assert.equal(lines[0].text, "Turn the paper moon around"); assert.ok(lines.at(-1).end <= 100 && lines.every((l) => l.end > l.start));
  assert.deepEqual(L.hooks(lines, "Paper Moon (Live)"), ["Turn the paper moon around", "Let it go"], "not the title itself, not one word, not what's said once");
  assert.deepEqual(L.hooks([], "x"), []); assert.deepEqual(L.hooks(L.roughly("愛\n愛", 9), "x"), []); assert.deepEqual(L.roughly("", 5), []);
});

test("lines crammed into a gap they can't fit in are left out, but fast singing stays", () => {
  const at = (s) => `[${String(Math.floor(s / 60)).padStart(2, "0")}:${(s % 60).toFixed(2).padStart(5, "0")}]`, song = (gap, words) => Array.from({ length: 14 }, (_, i) => `${at(i * gap)}line ${"la ".repeat(words - 2)}n${i}`);
  const text = (l) => l.map((x) => x.text.split(" ").pop());
  const slow = song(4, 7), crammed = [0.3, 0.7, 1.1, 1.4].map((d, i) => `${at(56 + d)}these were sung in another version x${i}`), rest = [`${at(60)}and on it goes`, `${at(64)}`];
  assert.deepEqual(text(L.buildTimeline(L.parseLrc([...slow, ...crammed, ...rest].join("\n")), 70)), [...Array.from({ length: 14 }, (_, i) => `n${i}`), "x3", "goes"]); // the last one has room, so nothing gives it away
  // One line too close to the next is only a slip.
  assert.equal(L.buildTimeline(L.parseLrc([...slow, crammed[0], `${at(56.7)}okay then`, ...rest].join("\n")), 70).length, 17);
  // Eight words a second all the way through is a rapper.
  assert.equal(L.buildTimeline(L.parseLrc([...song(1.25, 10), ...rest].join("\n")), 70).length, 15);
});
