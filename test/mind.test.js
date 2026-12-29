const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const M = require("../mind.js"), Vibe = require("../vibe.js"), root = path.join(__dirname, ".."), read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const at = (o) => M.SCALES.map((k) => o[k] ?? 0), nth = (row, k) => row[M.SCALES.indexOf(k)];

test("everything there is has a place on every scale", () => {
  for (const list of [M.LOOKS, M.FACES, M.GENRES, M.VIBES]) for (const [id, row] of Object.entries(list)) { assert.equal(row.length, 7, id); assert.ok(row.every((x) => Math.abs(x) <= 1), id); }
  assert.deepEqual(Object.keys(M.VIBES).sort(), Vibe.list.map((v) => v.id).sort());
  assert.deepEqual(Object.keys(M.GENRES).sort(), [...Vibe.GENRES].sort());
  let looks; new Function("Show", read("looks.js"))({ look: (make) => (looks = make({})) });
  assert.deepEqual(Object.keys(M.LOOKS).sort(), Object.keys(looks).sort());
  const all = ["show.js", "looks.js", ...fs.readdirSync(path.join(root, "styles")).map((f) => `styles/${f}`)].map(read).join("\n");
  for (const [, list] of all.matchAll(/casts: (\[.*?\}\])/g)) for (const [, f] of list.matchAll(/"(\w+)"/g)) assert.ok(f === "any" || f in M.FACES, `typeface ${f}`);
});
test("a song's place follows how it feels, sounds, how fast it goes and how old it is", () => {
  const calm = M.about({ genre: "pop", fit: { sad: 1 }, facts: { energy: 0.2, valence: 0.15, acoustic: 0.9, tempo: 75 }, year: 1972 }), wild = M.about({ genre: "pop", fit: { party: 1 }, facts: { energy: 0.95, valence: 0.9, acoustic: 0, tempo: 128 }, year: 2024 });
  for (const k of ["heat", "bright", "play", "era"]) assert.ok(nth(wild, k) > nth(calm, k) + 0.5, k);
  assert.ok(nth(calm, "warm") > nth(wild, "warm"));
  const base = { genre: "indie", fit: { sad: 1 }, facts: { energy: 0.5, valence: 0.4 } };
  assert.ok(nth(M.about({ ...base, facts: { ...base.facts, tempo: 150 } }), "heat") > nth(M.about({ ...base, facts: { ...base.facts, tempo: 72 } }), "heat"));
  for (const odd of [undefined, {}, { genre: "nonsense" }, { facts: { energy: null, valence: NaN } }]) assert.ok(M.about(odd).every((x) => x >= -1 && x <= 1));
});
test("near is 1 in the same place and falls with distance", () => {
  const a = at({ heat: 1 }); assert.equal(M.near(a, a), 1);
  assert.ok(M.near(a, at({ heat: 0.5 })) > M.near(a, at({ heat: -1 })));
  assert.ok(M.near(a, M.sceneAt("unheard of")) > 0);
});
test("it takes the hint, for songs like that one more than for others", () => {
  const t = M.open(null), loud = at({ heat: 0.9, grit: 0.8 }), soft = at({ heat: -0.9, grit: -0.6 });
  assert.equal(M.taste(t, "look:riso", loud), 1);
  for (let i = 0; i < 4; i++) M.learn(t, "look:riso", loud, -0.6);
  assert.ok(M.taste(t, "look:riso", loud) < 0.65); assert.ok(M.taste(t, "look:riso", soft) > M.taste(t, "look:riso", loud) + 0.2);
  assert.equal(M.taste(t, "look:swiss", loud), 1);
  for (let i = 0; i < 9; i++) M.learn(t, "look:riso", loud, 0.8);
  assert.ok(M.taste(t, "look:riso", loud) > 1.5, "and can change its mind");
  for (let i = 0; i < 500; i++) M.learn(t, "x", loud, 1); assert.ok(M.taste(t, "x", loud) < 10, "but never goes overboard");
});
test("taste survives being put away, and nonsense starts afresh", () => {
  const t = M.open(null); M.learn(t, "look:own", at({}), 0.7); M.correct(t, "singer", "sad", "party");
  assert.deepEqual(M.open(JSON.stringify(t)), t);
  for (const bad of [null, "", "{", "7", "null", '{"v":0}']) assert.equal(M.open(bad).times, 0);
});
test("correcting a singer's vibe leans their next song that way, within reason", () => {
  const t = M.open(null); assert.equal(M.leanFor(t, "a"), null);
  M.correct(t, "a", "sad", "party"); const l = M.leanFor(t, "a"); assert.ok(l.party > 1 && l.sad < 1); assert.equal(M.leanFor(t, "b"), null);
  for (let i = 0; i < 50; i++) M.correct(t, "a", "sad", "party"); assert.ok(M.leanFor(t, "a").party < 3.5);
  M.correct(t, "a", "sad", "sad"); M.correct(t, undefined, "sad", "party"); assert.deepEqual(Object.keys(t.who), ["a"]);
});
test("a song is as old as the earliest date it carries", () => {
  assert.equal(M.yearOf("2015-11-06", "GBAYE0601498"), 2006); assert.equal(M.yearOf("1971", null), 1971); assert.equal(M.yearOf("1969-09-26", "GBAYE0601690"), 1969);
  assert.equal(M.yearOf("2024-05-17", "USUM72401994"), 2024); assert.equal(M.yearOf(undefined, "USSM19922509"), 1999); assert.equal(M.yearOf(null, ""), null);
});
