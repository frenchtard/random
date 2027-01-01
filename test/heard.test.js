const test = require("node:test");
const assert = require("node:assert/strict");
const Heard = require("../heard.js");

const shelf = (room = Infinity) => {
  const kept = new Map();
  return { kept, get: (k) => kept.get(k) ?? null, set(k, v) { if (v == null) return kept.delete(k), true; if (kept.size >= room) return false; kept.set(k, v); return true; } };
};
const song = (over = {}) => ({ title: "Paper Lanterns", artists: ["The Examples", "Someone"], album: "Test", length: 100.1, shift: 0.3, file: "a/b.mp3", mark: "1",
  timing: { v: 1, exact: 1, rest: [], lines: [["paper lanterns", 0, [["paper", 1, 2, 2.4], ["lanterns", 1, 2.4, 3.1, 1]]], ["over you", 0, [["over", 1, 5, 5.2], ["you", 1, 5.2, 7]]]] }, ...over });
const file = (...songs) => JSON.stringify({ app: "big-lyrics-timing", v: 1, songs });
const track = (over = {}) => ({ title: "Paper Lanterns", artists: ["The Examples"], duration: 100, ...over });

test("a song from the helper's file is found again when Spotify plays it", () => {
  const store = shelf();
  assert.equal(Heard.keep(store, Heard.read(file(song()))), 1);
  const { lines, late } = Heard.find(store, track({ title: "Paper Lanterns (feat. Someone)" }));
  assert.equal(late, 0);
  assert.deepEqual(lines[0].words[0], { text: "paper", space: true, start: 2, end: 2.4 });
  assert.equal(lines[0].words[1].loose, true, "a word the helper isn't sure of is marked as a guess");
  assert.equal(Heard.find(store, track({ title: "Paper Boats" })), null);
  assert.equal(Heard.find(store, track({ artists: ["Another Band"] })), null);
  assert.equal(Heard.find(store, track({ duration: 130 })), null, "another version is as good as another song");
});

test("a copy with a longer silence in front is moved to Spotify's time, and one of the same length is left alone", () => {
  const store = shelf();
  Heard.keep(store, Heard.read(file(song({ length: 102, shift: 2.5 }))));
  const { lines, late } = Heard.find(store, track());
  assert.equal(late, 2.5);
  assert.deepEqual([lines[0].start, lines[1].words[0].start, lines[1].end], [0, 2.5, 4.5]);
  assert.equal(Heard.find(store, track({ duration: 102.1 })).lines[0].start, 2);
  Heard.keep(store, Heard.read(file(song({ length: 103, shift: null }))));
  assert.equal(Heard.find(store, track({ duration: 103.5 })).late, 0);
});

test("of two versions, the one nearest in length is used", () => {
  const store = shelf();
  Heard.keep(store, Heard.read(file(song({ length: 102, shift: 0 }), song({ timing: { v: 1, rest: [], lines: [["closer", 0, [["closer", 1, 1, 2]]]] } }))));
  assert.equal(Heard.find(store, track()).lines[0].text, "closer");
});

test("loading a file again replaces what it had and leaves the other songs", () => {
  const store = shelf();
  Heard.keep(store, Heard.read(file(song(), song({ title: "Other" }))));
  Heard.keep(store, Heard.read(file(song({ timing: { v: 1, rest: [], lines: [["again", 0, [["again", 1, 1, 2]]]] } }))));
  assert.equal(Heard.list(store).length, 2);
  assert.equal(Heard.find(store, track()).lines[0].text, "again");
  Heard.forget(store);
  assert.equal(store.kept.size, 0);
  assert.equal(Heard.find(store, track()), null);
});

test("anything but the helper's file is turned away, and a broken song doesn't take the others along", () => {
  for (const text of ["", "{", "[]", "null", '{"songs":[]}', '{"app":"big-lyrics-timing","v":2,"songs":[]}']) assert.equal(Heard.read(text), null, text);
  const timing = (...w) => ({ timing: { v: 1, rest: [], lines: [["x y", 0, w]] } });
  const broken = [null, {}, song({ title: 5 }), song({ artists: [] }), song({ length: "long" }), song({ shift: "1" }), song({ timing: null }), song(timing()),
    song(timing(["x", 1, null, 2])), song(timing(["x", 1, 3, 2])), song(timing(["x", 1, 3, 4], ["y", 1, 2, 5])), song(timing([7, 1, 1, 2]))];
  assert.equal(Heard.read(file(...broken, song())).length, 1);
});

test("it says how many songs there was room for", () => {
  assert.equal(Heard.keep(shelf(1), Heard.read(file(song(), song({ title: "Other" })))), 1);
  const store = shelf(); store.set("heard", "not a list");
  assert.deepEqual(Heard.list(store), []);
});
