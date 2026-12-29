const test = require("node:test"), assert = require("node:assert/strict");
require("../outdoors.js");
const dice = (a) => { const roll = () => (a = (a * 16807) % 2147483647) / 2147483647; roll.pick = (l) => l[Math.floor(roll() * l.length)]; return roll; };
let made; globalThis.Show = { dress: (make) => (made = make({ clamp: (x) => Math.min(1, Math.max(0, x)), lerp: (a, b, t) => a + (b - a) * t, TAU: Math.PI * 2, dice })) };
require("../hopeful.js");
const world = made.hopeful.world({ id: "pop", name: "Pop", knock: 1, sway: true, backdrop: "dots", casts: ["the genre's own"], hits: ["slam"], lift: "burst" });
const line = (more) => ({ n: 5, len: 2.5, held: 0.5, letters: 24, energy: 0.5, ...more });

test("a genre keeps its lettering outdoors and leaves its wallpaper at home", () => {
  assert.deepEqual(world.casts, ["the genre's own"]); assert.deepEqual(world.hits, ["slam"]);
  assert.ok(!world.backdrop && !world.sway && !world.lift);
  assert.equal(world.soft, 0); assert.ok(made.hopeful.world({ knock: 0 }).soft > 0, "calm genres dissolve instead of cutting");
  for (const k of [...world.titles, world.rest, ...Object.keys(world.only)]) assert.equal(typeof world.scenes[k], "function", k);
});
test("views suit their lines, never come twice in a row, and a chorus opens on the light", () => {
  const roll = dice(5), seen = new Set(); let recent = [];
  for (let i = 0; i < 400; i++) { const k = world.choose(line({ n: 1 + (i % 11), len: 0.8 + (i % 5), energy: (i % 10) / 10, bridge: i % 40 > 35 }), roll, recent); assert.ok(world.scenes[k], k); assert.notEqual(k, recent[0]); seen.add(k); recent = [k, ...recent].slice(0, 3); }
  assert.equal(seen.size, Object.keys(world.only).length, "all of them turn up");
  for (let i = 0; i < 50; i++) assert.ok(["sunrise", "cloudsea", "onward"].includes(world.choose(line({ opens: true, chorus: true, energy: 0.9 }), roll, [])));
});
const plan = (kinds) => { const shots = kinds.map((k, i) => ({ from: i * 4, scene: k === "rest" ? "wander" : "field", words: k === "rest" ? [] : [{ text: "la", start: i * 4 + 0.2, end: i * 4 + 1 }], ...(k !== "rest" && { energy: 0.5 }), chorus: k === "chorus", bridge: k === "bridge", drop: k === "chorus" && kinds[i - 1] !== "chorus" })); shots.forEach((s, i) => (s.next = shots[i + 1])); world.stage(shots, kinds.length * 4 + 2, dice(3)); return shots; };
test("a day goes by over the song, and we come up for air before each chorus", () => {
  const shots = plan(["rest", "verse", "verse", "chorus", "chorus", "verse", "verse", "chorus", "chorus", "bridge", "bridge", "chorus", "chorus", "rest"]);
  assert.equal(shots[1].sky.from, "dark"); assert.deepEqual([shots[3].sky.from, shots[3].sky.to], ["dawn", "gold"]);
  assert.equal(shots[10].sky.to === "night" || shots[10].scene === "surface", true); assert.deepEqual([shots[11].sky.from, shots[11].sky.to], ["dawn", "gold"], "the last chorus is a new morning");
  shots.forEach((s, i) => { if (s.next && s.next.drop) assert.equal(s.scene, "surface"); assert.ok(s.until > s.from); if (i) assert.equal(shots[i - 1].until, s.from); assert.ok(s.sky.a <= s.sky.b); });
});
test("without a chorus the day just goes round, and long instrumentals don't repeat a view", () => {
  const flat = plan(Array(40).fill("verse")); assert.ok(new Set(flat.map((s) => s.sky.from)).size > 5);
  const quiet = plan(Array(8).fill("rest")); assert.equal(new Set(quiet.map((s) => s.roam)).size, 8);
});
