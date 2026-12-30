const test = require("node:test");
const assert = require("node:assert/strict");
const D = require("../director.js"), L = require("../lyrics.js");
const dice = (a = 7) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const kinds = Object.fromEntries("abcdefghijklmnopqrst".split("").map((k, i) => [k, 1 + (i % 4)]));
const lines = (verse, chorus, bridge) => [...Array(verse).fill({}), ...Array(chorus).fill({ chorus: true }), ...Array(bridge).fill({ bridge: true })].map((l) => ({ ...l, odds: kinds }));

test("a song gets a handful of scenes, and what's kept for the chorus stays there", () => {
  for (let seed = 1; seed < 40; seed++) for (const [v, c, b] of [[20, 12, 4], [140, 40, 30], [6, 0, 0], [0, 9, 0]]) {
    const cast = D.cast(lines(v, c, b), dice(seed)), all = [...cast.verse, ...cast.chorus, ...cast.bridge];
    assert.equal(new Set(all).size, all.length, "nobody plays two parts");
    assert.ok(all.length <= 19 && (v ? cast.verse.size >= 4 : true) && (c ? cast.chorus.size >= 3 : !cast.chorus.size), `${v}/${c}/${b}`);
    assert.deepEqual([...D.cast(lines(v, c, b), dice(seed)).verse], [...cast.verse], "the same song always gets the same cast");
  }
});

test("a line sticks to its part's scenes, unless none of them suit it", () => {
  const cast = { verse: new Set(["a", "b"]), chorus: new Set(["c"]), bridge: new Set(["d"]) };
  assert.deepEqual(Object.keys(D.pick({ a: 2, b: 1, c: 5, z: 9 }, cast, {})), ["a", "b"]);
  assert.deepEqual(Object.keys(D.pick({ a: 2, c: 5, z: 9 }, cast, { chorus: true })), ["c"]);
  assert.deepEqual(Object.keys(D.pick({ a: 2, d: 0, z: 9 }, cast, { bridge: true })), ["a"]);
  assert.deepEqual(D.pick({ a: 0, z: 9 }, cast, {}), { a: 0, z: 9 });
});

test("every chorus goes further than the one before, and verses keep back", () => {
  const part = (kind, from) => ({ kind, chorus: kind === "chorus", from, to: from + 18 });
  const arc = D.climb([part("verse", 10), part("chorus", 30), part("verse", 50), part("chorus", 70), part("bridge", 90), part("chorus", 110)], 140);
  const [v1, c1, v2, c2, b, c3] = [27, 47, 67, 87, 107, 127].map(arc.at);
  assert.ok(v1 < 0.3 && v2 < 0.35 && b < 0.05, "quiet parts"); assert.ok(c1 > 0.5 && c2 > c1 + 0.1 && c3 > c2 + 0.1 && c3 <= 1.02, "choruses climb");
  assert.deepEqual([20, 60, 100].map(arc.rise), [0, 0, 0]); assert.ok(arc.rise(40) < arc.rise(80) && arc.rise(80) < arc.rise(120));
  for (let t = 0; t < 140; t += 0.05) assert.ok(arc.at(t) >= 0 && arc.at(t) < 1.3);
  const plain = D.climb([part("verse", 10), part("verse", 60), part("verse", 100)], 130); assert.ok(plain.at(120) > plain.at(20), "without a chorus it grows");
  const one = D.climb([{ ...part("verse", 1), to: 24 }], 26), v = [4, 13, 22].map((t) => one.at(t)); assert.ok(v[1] > v[0] + 0.1 && v[2] > v[1] + 0.1 && v[2] < 0.8, `even inside one long verse: ${v}`); assert.equal(one.rise(13), 0);
  assert.ok(Number.isFinite(D.climb([], 100).at(50)));
});

test("what runs through the song can always be drawn", () => {
  const calls = [], g = new Proxy({}, { get: (_, k) => (...a) => calls.push([k, a]), set: () => true });
  const letter = { w: 900, h: 200, draw: (_, high, c) => calls.push(["letter", [high]]) };
  for (const [kind, paint] of Object.entries(D.THREADS)) for (const [W, H] of [[390, 844], [1280, 720]]) for (const v of [0, 0.2, 0.62, 1, 1.25]) for (const side of [1, -1]) {
    calls.length = 0; paint(g, { W, H, m: Math.min(W, H), one: "#111111", two: "#222222", letter }, 42.7, v, 0.5, 0.4, side);
    for (const [k, a] of calls) for (const x of a) if (typeof x === "number") assert.ok(Number.isFinite(x), `${kind}.${k}`);
    for (const [k, a] of calls) if (k === "arc") assert.ok(a[2] >= 0, kind);
    assert.ok(calls.length < 400, `${kind} stays cheap`);
  }
  for (let s = 1; s < 60; s++) { assert.notEqual(D.thread("pop", false, dice(s)), "name"); assert.ok(!["sun", "arches"].includes(D.thread("punk", true, dice(s)))); }
});

test("a chorus is found whole in songs where nearly everything repeats", () => {
  const say = (keys) => keys.split(" ").map((k, i) => ({ start: i * 3, end: i * 3 + 2.5, text: `line number ${k}`, words: [{ text: "line", start: i * 3, end: i * 3 + 1 }, { text: k, start: i * 3 + 1, end: i * 3 + 2 }] }));
  const mark = (keys) => L.findChorus(say(keys)).map((x) => (x ? "x" : ".")).join("");
  // Seven lines long, which is more than one look takes in, and cut short the last time.
  assert.equal(mark("v w a b c d e f g p p q q r r s s x y a b c d e f g i i j j k k l l a b c d"), "..xxxxxxx..........xxxxxxx........xxxx");
  // What a song opens with is a verse, even if it comes back.
  assert.equal(mark("a b c p q r a b c p q r p q r a p"), "...xxx...xxxxxx..");
});

test("a genre's own scene always gets a part, in the chorus if there is one", () => {
  for (let seed = 1; seed < 30; seed++) {
    const odds = Object.fromEntries([..."abcdefghijkl"].map((k) => [k, 5])), all = (chorus) => ({ chorus, odds: { ...odds, own: 0.01 } });
    const sung = D.cast([...Array(12).fill(all(false)), ...Array(8).fill(all(true))], dice(seed), "own");
    assert.ok(sung.chorus.has("own") && !sung.verse.has("own"));
    assert.ok(sung.chorus.size <= 5);
    assert.ok(D.cast(Array(12).fill(all(false)), dice(seed), "own").verse.has("own"));
    assert.ok(!D.cast(Array(12).fill({ chorus: false, odds }), dice(seed), "own").verse.has("own"), "nothing suits it");
  }
});
