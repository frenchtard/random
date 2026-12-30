const test = require("node:test"), assert = require("node:assert/strict");
const L = require("../lyrics.js"), Singing = require("../singing.js");
const track = { title: "Paper Boats", artists: ["Nobody"], duration: 60, album: "" };
const stamp = (t) => `[00:${t.toFixed(2).padStart(5, "0")}]`, lrc = (rows) => rows.map(([t, x]) => `${stamp(t)}${x}`).join("\n");
const record = (id, rows, more = {}) => ({ id, trackName: track.title, artistName: "Nobody", duration: 60, syncedLyrics: lrc(rows), ...more });
const text = ["little paper boats are sailing", "down the river to the sea", "nobody remembers sending", "any letters home to me", "little paper boats are sinking", "slowly in the evening rain"];
const rows = (gap, from = 2) => text.map((x, i) => [from + i * gap, x]);
const plain = (list) => L.buildTimeline(L.parseLrc(lrc(list)), 60);
const starts = (l) => l.words.map((w) => +(w.start - l.start).toFixed(2));
// A word file: every word `step` after the last.
const wordy = (id, list, step, duration) => ({ id, trackName: track.title, artistName: "Nobody", duration, hasWordSync: true, lyricsfile: { lines: list.map(([t, x]) => ({ text: x, start_ms: t * 1000, words: x.split(" ").map((w, i) => ({ text: `${w} `, start_ms: (t + i * step) * 1000, end_ms: (t + i * step + step * 0.9) * 1000 })) })) } });
const sound = (lines) => lines.forEach((l, i) => {
  l.words.forEach((w, k) => { assert.ok(Number.isFinite(w.start) && w.end > w.start, `${l.text}: ${w.text}`); if (k) assert.ok(w.start >= l.words[k - 1].end - 1e-6, `${l.text}: ${w.text} in order`); });
  assert.equal(l.end, l.words.at(-1).end);
  if (lines[i + 1]) assert.ok(l.end <= lines[i + 1].start + 1e-6, `${l.text} runs on`);
});

test("a line is sung faster when the song leaves less room, and never runs into the next", () => {
  const long = (gap) => { const lines = Singing.follow(plain(rows(gap)), [], track, (x) => x); sound(lines); return lines[0].words.at(-1).start - lines[0].start; };
  assert.ok(long(1.2) < long(2.4) && long(2.4) < long(4), [1.2, 2.4, 4].map(long).join());
  assert.ok(long(9) < 5, "a long wait isn't a slow singer");
});

test("a song with word times is left as it is", () => {
  const lines = L.buildTimeline(L.parseLyricsfile(wordy(1, rows(3), 0.3, 60).lyricsfile), 60);
  assert.deepEqual(Singing.follow(lines, [record(2, rows(3))], track, (x) => x), lines);
});

test("another edition lends its word times, moved to where this one has the line", () => {
  const other = wordy(3, rows(3, 9), 0.21, 70), lines = Singing.follow(plain(rows(3)), [other], track, (x) => x);
  assert.deepEqual(starts(lines[1]), [0, 0.21, 0.42, 0.63, 0.84, 1.05]);
  assert.equal(lines[1].start, 5);
  assert.ok(!lines[1].guess);
  sound(lines);
});

test("an edition at another speed, by someone else, or of another song lends nothing", () => {
  const before = Singing.follow(plain(rows(3)), [], track, (x) => x).map(starts);
  for (const other of [wordy(3, rows(5), 0.5, 95), { ...wordy(3, rows(3), 0.21, 60), artistName: "Somebody" }, { ...wordy(3, rows(3), 0.21, 60), trackName: "Paper Planes" }, { ...wordy(3, rows(3), 0.21, 60), lyricsfile: null }])
    assert.deepEqual(Singing.follow(plain(rows(3)), [other], track, (x) => x).map(starts), before);
});

test("odd lines don't break it", () => {
  for (const list of [[[1, "oh"]], [[1, "oh"], [1.3, "no no no no no no"], [1.6, "yes"]], [[1, "夜に駆ける"], [4, "沈むように"]], [[1, "привет моя любовь"], [4, "사랑해 너를"]], [[1, "... !!"], [2, ""], [3, "a b"]]]) sound(Singing.follow(plain(list), [record(1, list), record(2, rows(3))], track, (x) => x));
  assert.deepEqual(Singing.follow([], [], track, (x) => x), []);
});
