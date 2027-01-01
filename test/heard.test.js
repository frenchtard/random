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
  assert.deepEqual(Heard.keep(store, Heard.read(file(song()))), { kept: 1, lost: 0 });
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

// Like the app's own: what doesn't fit is only remembered until the page closes.
function browser(room) {
  const disk = new Map(), ram = new Map();
  const size = (k, v) => [...disk].reduce((n, [a, b]) => n + (a === k ? 0 : a.length + b.length), k.length + v.length);
  return {
    disk, reload: () => ram.clear(), fill: (n) => { room = n; },
    get: (k) => (ram.has(k) ? ram.get(k) : disk.get(k) ?? null),
    set(k, v) { if (v == null) { disk.delete(k); ram.delete(k); return true; } if (size(k, v) > room) { ram.set(k, v); return false; } disk.set(k, v); ram.delete(k); return true; },
  };
}

test("when the browser is full, what it says it kept is there after a reload, and nothing is left behind", () => {
  const songs = Heard.read(file(...["One", "Two", "Three", "Four"].map((title) => song({ title }))));
  for (let room = 0; room < 2000; room += 7) {
    const store = browser(room), { kept, lost } = Heard.keep(store, songs);
    assert.equal(kept + lost, 4);
    for (const when of ["now", "after a reload"]) {
      assert.equal(Heard.list(store).length, kept, `${room} ${when}`);
      assert.equal(songs.filter((s) => Heard.find(store, track({ title: s.title }))).length, kept, `${room} ${when}`);
      store.reload();
    }
    Heard.forget(store);
    assert.equal(store.disk.size, 0, `${room}`);
  }
});

test("a full browser keeps the songs it had, as they were", () => {
  const longer = song({ timing: { v: 1, rest: [], lines: [["again and again", 0, "again and again and again".split(" ").map((w, i) => [w, 1, i, i + 1])]] } });
  const store = browser(1e6);
  Heard.keep(store, Heard.read(file(song())));
  const before = new Map(store.disk);
  store.fill([...before].reduce((n, [k, v]) => n + k.length + v.length, 0));
  assert.deepEqual(Heard.keep(store, Heard.read(file(longer, song({ title: "Other" })))), { kept: 0, lost: 2 });
  assert.deepEqual(store.disk, before);
  store.reload();
  assert.equal(Heard.find(store, track()).lines[0].text, "paper lanterns");
  store.set("heard", "not a list");
  assert.deepEqual(Heard.list(store), []);
});

test("a replaced song is looked for by its new length, and one that couldn't be replaced by its old one", () => {
  const take = (length, text) => song({ length, shift: 0, timing: { v: 1, rest: [], lines: [[text, 0, [[text, 1, 1, 2]]]] } });
  const store = browser(1e6), at = (duration) => Heard.find(store, track({ duration })).lines[0].text;
  Heard.keep(store, Heard.read(file(take(99.55, "first"), take(100.55, "second"))));
  Heard.keep(store, Heard.read(file(take(100.4, "newer"))));
  store.reload();
  assert.equal(Heard.list(store).length, 2);
  assert.deepEqual([at(100.4), at(100.56)], ["newer", "second"]);

  // At every size of browser: what's in the list is what's kept.
  const long = take(99.5, "a word that is far too long to fit in there");
  Heard.forget(store);
  Heard.keep(store, Heard.read(file(take(100.4, "newer"), take(100.55, "second"))));
  const before = new Map(store.disk), used = [...before].reduce((n, [k, v]) => n + k.length + v.length, 0), seen = new Set();
  for (let more = 0; more < 200; more++) {
    store.disk.clear(); for (const [k, v] of before) store.disk.set(k, v);
    store.fill(used + more);
    const { kept } = Heard.keep(store, Heard.read(file({ ...long, length: 99.501234 })));
    seen.add(kept); store.reload();
    for (const [name, , , length] of Heard.list(store)) assert.equal(JSON.parse(store.get(`heard.${name}`)).length, length, `${more}`);
    if (!kept) assert.deepEqual(store.disk, before, `${more}`);
  }
  assert.equal(seen.size, 2);
});
