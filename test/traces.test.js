// What a song remembers: which word leaves the mark, when, and that nothing else is disturbed by it. All lyrics here are invented.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const Traces = require("../traces.js"), read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const song = (texts, { gap = 5, each = 0.4, at = 5 } = {}) => texts.map((text, i) => { const words = text.split(" ").map((t, j) => ({ text: t, start: at + i * gap + j * each, end: at + i * gap + (j + 1) * each })); return { text, words, start: words[0].start, end: words.at(-1).end }; });
const verse = ["green paint on the stairs", "seven buttons on a coat", "count the plates again", "nobody closed the drawer", "a kettle on the floor", "paper hats and string"];
const around = (hook) => [hook, verse[0], verse[1], hook, verse[2], verse[3], hook, verse[4], verse[5], hook];

test("the word that keeps coming back leaves the mark, deeper each time, and breaks through once, at the end", () => {
  const p = Traces.plan(song(around("hold the lantern")), "Lantern", 60);
  assert.equal(p.story, "grow"); assert.equal(p.text, "lantern"); assert.equal(p.moments.length, 4);
  p.moments.forEach((m, i) => { assert.equal(m.last, i === 3); if (i) { assert.ok(m.v > p.moments[i - 1].v); assert.ok(m.at - p.moments[i - 1].at >= 11, "room between them"); } });
  assert.equal(p.moments.at(-1).v, 1);
});

test("the ending waits for the last time it's sung", () => {
  // Sung twice, close together, right at the end.
  const lines = song([...around("hold the lantern"), "hold the lantern higher"]), p = Traces.plan(lines, "Lantern", 70);
  assert.equal(p.moments.at(-1).line, lines.length - 1);
});

test("the title's word wins over one that's sung as often", () => {
  const hook = "copper lantern", texts = around(hook);
  assert.equal(Traces.plan(song(texts), "Copper", 60).text, "copper"); assert.equal(Traces.plan(song(texts), "Lantern", 60).text, "lantern");
});

test("a song with nothing to go on is left alone", () => {
  assert.equal(Traces.plan(song(verse), "Kitchen", 40), null);
  assert.equal(Traces.plan([], "", 0), null);
  // Little words and noises can't carry a song.
  assert.equal(Traces.plan(song(["oh yeah", "na na na", "oh the", "and the", "yeah yeah", "la la", "oh oh", "na na"]), "Oh", 60), null);
});

test("with no word to follow, a long silence tells its own story", () => {
  const a = song(verse.slice(0, 4)), b = song(verse.slice(4), { at: 50 }), p = Traces.plan([...a, ...b], "Kitchen", 70);
  assert.equal(p.story, "gap"); assert.equal(p.moments.length, 0); assert.equal(p.rests.length, 1); assert.equal(p.rests[0].after, 3);
});

test("how deep the mark is depends on the time and on nothing else", () => {
  const p = Traces.plan(song(around("hold the lantern")), "Lantern", 60), at = p.moments.map((m) => m.at);
  assert.equal(Traces.state(p, at[0] - 0.01).v, 0);
  const forwards = [6, 20, 30, 49].map((t) => Traces.state(p, t)), back = [49, 30, 20, 6].map((t) => Traces.state(p, t)).reverse(); assert.deepEqual(forwards, back);
  assert.ok(Traces.state(p, at[3]).last);
});

test("genre and vibe decide what it's left in, and Remix can change it", () => {
  const most = (genre, vibe) => { const n = {}; for (let i = 0; i < 200; i++) { let k = i / 200; const id = Traces.material(genre, vibe, () => (k = (k * 7.13 + 0.31) % 1)); n[id] = (n[id] || 0) + 1; } return Object.entries(n).sort((a, b) => b[1] - a[1])[0][0]; };
  assert.equal(most("country", "tender"), "paper"); assert.equal(most("haze", "sad"), "glass"); assert.equal(most("neon", "party"), "light");
  // The mark has scenes of its own. Left faintly behind other lyrics it reads as a hidden message.
  assert.doesNotMatch(read("show.js") + read("scenes/traces.js"), /\blinger\(/);
  // Remix can teach it otherwise.
  assert.equal(Traces.material("country", "tender", () => 0.5, (id) => (id === "light" ? 50 : 1)), "light");
});

test("the letters it's left in are heavy enough to cut into, and exist", () => {
  const files = Object.fromEntries([.../const FILES = \{([\s\S]*?)\n  \};/.exec(read("show.js"))[1].matchAll(/(\w+): "([^"]+)"/g)].map((m) => [m[1], m[2]])), known = { has: (f) => f === "any" || fs.existsSync(path.join(__dirname, "../vendor/fonts", `${files[f] || f}.woff2`)) };
  for (const g of ["haze", "silk", "jazz", "hush", "country", "heavy", "punk", "retro", "indie", "neon", "pop"]) for (const r of [0, 0.5, 0.99]) for (const slim of [0, 5, 8]) assert.ok(known.has(Traces.typeface({ loud: ["garamond"], odd: null }, g, () => r, slim)), g);
  assert.equal(Traces.typeface({ loud: ["garamond", "ultra"] }, "country", () => 0), "ultra", "the song's own, if it can be");
});

test("some words are never carved across a whole song", () => {
  const p = Traces.plan(song(around("suicide lantern")), "", 60); assert.equal(p.text, "lantern");
  assert.notEqual((Traces.plan(song(around("murder")), "", 60) || {}).text, "murder");
});

test("one clear change in a line that comes back is noticed, and nothing vaguer", () => {
  const [a, b, c, d, e] = song(["I left the kettle singing", "I left the window singing", "I left the kettle singing", "you painted all the chairs", "I sold the window yesterday"]), at = (x, y) => { const r = Traces.differs(x.words, y.words); return r && [r.i, r.n, r.was, r.m]; };
  assert.deepEqual(at(a, b), [3, 1, 3, 1]); assert.equal(at(a, c), null); assert.equal(at(a, d), null); assert.equal(at(a, e), null);
  const all = Traces.changes(song(["I left the kettle singing", ...verse, "I left the window singing"]), () => false); assert.deepEqual([...all.keys()], [7]); assert.deepEqual(all.get(7).old, ["kettle"]);
  assert.equal(Traces.changes(song(["I left the kettle singing", ...verse, "I left the window singing"]), () => true).size, 0);
});

test("only a real silence leaves an empty place, twice at most", () => {
  const lines = song(verse, { gap: 14 }), v = Traces.vacancies(lines, () => false); assert.equal(v.size, 2); for (const [i, w] of v) assert.ok(lines[i].words[w]);
  assert.equal(Traces.vacancies(song(verse, { gap: 4 }), () => false).size, 0);
});

test("two vibes make a pair only when both are really there", () => {
  assert.equal(Traces.pair({ flirty: 0.4, party: 0.3 }, "flirty").scene, "booth"); assert.deepEqual(Traces.pair({ flirty: 0.3, party: 0.4 }, "party"), { scene: "booth", lead: "party", other: "flirty" });
  assert.equal(Traces.pair({ flirty: 0.8, party: 0.1 }, "flirty"), null); assert.equal(Traces.pair({ sultry: 0.4, party: 0.35 }, "sultry"), null); assert.equal(Traces.pair(null, null), null);
});

test("a place remembers how often a line has been there, and who else was there last", () => {
  const at = (key, seed) => ({ key, seed, words: [key] }), shots = Traces.visits([at("a", 1), at("b", 2), at("a", 1), at("c", 3), at("b", 2), at("a", 1)], (s) => s.key);
  assert.deepEqual(shots.map((s) => s.visits), [0, 0, 1, 0, 1, 2]);
  assert.deepEqual(shots.map((s) => s.past.map((p) => p.words[0]).join("")), ["", "a", "b", "ba", "ac", "cb"]);
});

/* ---------- How a line is phrased ---------- */
const line = (text, longs, at = 10) => { let t = at; const words = text.split(" ").map((x, i) => { const w = { text: x, start: t, end: t + longs[i] }; t += longs[i]; return w; }); return { text, words, start: at, end: t }; };

test("a run of quick words before a long one winds up, and an even line doesn't", () => {
  const w = line("pull it back and let go", [0.2, 0.2, 0.22, 0.2, 0.24, 1.6]).words;
  assert.deepEqual(Traces.winds(w), { hold: 5 });
  assert.equal(Traces.winds(line("pull it back and let go", [0.4, 0.4, 0.4, 0.4, 0.4, 0.5]).words), null);
  assert.equal(Traces.winds(line("pull it back and let go", [0.9, 0.9, 0.9, 0.9, 0.9, 1.6]).words), null, "a slow line with a slow ending");
  assert.equal(Traces.winds(w.map((x, i) => ({ ...x, back: i === 1 }))), null);
});

test("a word that ends one line and starts the next joins them, in both directions", () => {
  const l = [line("walk me to the harbour", [0.3, 0.3, 0.3, 0.3, 0.8], 10), line("Harbour lights are on", [0.5, 0.4, 0.3, 0.6], 13), line("nobody closed the drawer", [0.4, 0.4, 0.3, 0.6], 20)], h = Traces.handoffs(l);
  assert.deepEqual([...h], [[0, { side: 0, other: 1 }], [1, { side: 1, other: 0 }]]);
  assert.equal(Traces.handoffs(l, (i) => i === 1).size, 0, "not when one of them is spoken for");
  assert.equal(Traces.handoffs([l[0], line("harbour lights are on", [0.5, 0.4, 0.3, 0.6], 30)]).size, 0, "not across a long wait");
});

test("a line that was answered keeps the place when it comes back alone, once each time it was", () => {
  const answered = line("are you out there still here", [0.3, 0.3, 0.3, 0.3, 0.3, 0.3], 10); answered.words[4].back = answered.words[5].back = true;
  const alone = (at) => line("are you out there", [0.3, 0.3, 0.3, 0.3], at), s = Traces.seats([alone(2), answered, alone(20), alone(30)]);
  assert.deepEqual([...s], [[2, 1]]);
});

test("a song where no word returns is carried from its first line to its last, each time deeper", () => {
  const texts = [...verse, "copper wire round a finger", "someone moved the ladder", "eleven steps and a landing", "white salt along the window", "two chairs facing the garden", "leave the parcel by the hedge", "every clock a minute early", "rain across the platform"], l = song(texts, { gap: 9 }), p = Traces.journey(l);
  assert.equal(p.story, "journey"); assert.ok(p.moments.length >= 3); assert.ok(p.moments[0].line <= 2 && p.moments.at(-1).line >= texts.length - 3);
  p.moments.forEach((m, i) => { assert.equal(m.last, i === p.moments.length - 1); assert.equal(l[m.line].words[m.word].start, m.at); if (i) assert.ok(m.v > p.moments[i - 1].v); });
  assert.equal(p.moments.at(-1).v, 1); assert.equal(Traces.journey(song(verse)), null, "too short to go anywhere");
});
