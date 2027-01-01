const test = require("node:test");
const assert = require("node:assert/strict");
const Shape = require("../shape.js");

// A song in parts: [seconds in, lines], each line [text, seconds a word].
function song(parts) {
  return parts.flatMap(([from, lines]) => {
    let t = from;
    return lines.map(([text, each]) => {
      const words = text.split(" ").map((x) => ({ text: x, start: t, end: (t += each), space: true }));
      const line = { text, start: words[0].start, end: t, words };
      t += 0.4;
      return line;
    });
  });
}
const verse = (n) => ["walking down", "nobody knows", "somewhere along", "every window"].map((x, i) => [`${x} the ${["river", "harbour", "station", "garden", "market"][(n + i) % 5]} number ${n}${i}`, 0.3]);
const chorus = [["burn it all down tonight", 0.6], ["burn until the morning light", 0.6], ["never coming home again", 0.7]];
const pop = song([[15, verse(1)], [26, chorus], [45, verse(2)], [56, chorus], [75, verse(3).slice(0, 3)], [90, chorus]]);

test("choruses stand over verses, and the last one tallest", () => {
  const s = Shape.read(pop, 125);
  assert.deepEqual(s.parts.map((p) => p.kind), ["verse", "chorus", "verse", "chorus", "bridge", "chorus"]);
  const [v1, c1, v2, c2, , c3] = s.parts.map((p) => p.energy);
  assert.ok(c1 > v1 + 0.2 && c2 > v2 + 0.2, `${v1} ${c1} ${v2} ${c2}`);
  assert.ok(c3 > c2 && c2 >= c1);
});

test("energy stays between 0 and 1, never leaps except into a chorus, and dies away at the end", () => {
  const s = Shape.read(pop, 125), doors = s.parts.filter((p) => p.chorus).map((p) => p.from);
  for (let t = 0; t < 125; t += 0.05) {
    const e = s.at(t);
    assert.ok(e >= 0 && e <= 1);
    if (!doors.some((d) => Math.abs(d - t) < 0.3)) assert.ok(Math.abs(s.at(t + 0.05) - e) < 0.08, `leaps at ${t.toFixed(2)}`);
  }
  assert.ok(s.at(0) < 0.2 && s.at(124.9) < 0.15);
  assert.ok(s.at(-5) >= 0 && s.at(500) >= 0);
});

test("builds end exactly where the chorus starts", () => {
  const s = Shape.read(pop, 125);
  assert.equal(s.builds.length, 3);
  for (const b of s.builds) {
    assert.ok(s.parts.some((p) => p.chorus && p.from === b.to));
    assert.ok(b.from < b.to && b.to - b.from <= 4.001 && b.force > 0 && b.force <= 1);
  }
});

test("faster singing and held notes both count as effort", () => {
  const slow = verse(1), fast = verse(2).map(([x]) => [x, 0.14]), long = verse(3).map(([x]) => [x, 1.1]);
  const s = Shape.read(song([[0, slow], [20, verse(4)], [40, fast], [60, long], [95, verse(5)]]), 110);
  const e = s.parts.map((p) => p.energy);
  assert.ok(e[2] > e[1] && e[3] > e[1], e.join(" "));
});

test("a fierce recording is louder all round, and a gentle one quieter", () => {
  const [low, none, high] = [0.2, null, 0.95].map((e) => Shape.read(pop, 125, e).parts[0].energy);
  assert.ok(low < none && none < high);
});

test("too little to go on is left alone", () => {
  assert.equal(Shape.read([], 100), null);
  assert.equal(Shape.read(undefined, 100), null);
  assert.equal(Shape.read(pop.slice(0, 3), 100), null);
  assert.ok(Shape.read(pop, 0), "a missing length is fine");
});

test("syllables, near enough", () => {
  assert.deepEqual(["burn", "tonight", "beautiful", "love", "the"].map(Shape.syllables), [1, 2, 3, 1, 1]);
  assert.equal(Shape.syllables("夜に駆ける"), 4);
});

test("a drawing wins where it was drawn, and the guess holds everywhere else", () => {
  const guess = Shape.read(pop, 125), d = Shape.sketch();
  for (let t = 40; t <= 60; t += 0.1) d.draw(t, 0.05);
  const s = Shape.follow(guess, d, pop);
  assert.ok(Math.abs(s.at(50) - 0.05) < 0.01);
  for (const t of [5, 30, 70, 120]) assert.equal(s.at(t), guess.at(t));
  for (let t = 0; t < 125; t += 0.05) assert.ok(s.at(t) >= 0 && s.at(t) <= 1);
  assert.ok(guess.builds.some((b) => b.to === 56) && !s.builds.some((b) => b.to === 56), "no build where it was drawn flat");
  assert.ok(s.builds.some((b) => b.to === 26));
});

test("a leap in a drawing is a build, up to the line that starts there", () => {
  const d = Shape.sketch();
  for (let t = 0; t <= 60; t += 0.1) d.draw(t, t < 45.3 ? 0.2 : 0.9);
  const s = Shape.follow(null, d, pop);
  assert.deepEqual(s.builds.map((b) => b.to), [45]);
  assert.ok(s.at(20) < 0.25 && s.at(50) > 0.85);
});

test("lifting the pen or skipping leaves a gap, and going over it again replaces it", () => {
  const d = Shape.sketch();
  assert.ok(d.empty);
  d.draw(10, 0.4); d.draw(11, 0.8); d.draw(30, 0.1); d.lift(); d.draw(30.5, 0.2);
  assert.ok(Math.abs(d.dots[21] - 0.6) < 1e-9, "joined up");
  assert.equal(d.dots[40], undefined);
  d.lift(); d.draw(10, 0.1);
  assert.equal(d.dots[20], 0.1);
  const back = Shape.unpack(d.pack());
  assert.equal(back.dots.length, d.dots.length);
  assert.ok(Math.abs(back.dots[22] - 0.8) < 0.01 && back.dots[40] === null);
  for (const bad of [null, "", "{}", '{"v":1,"dots":"..."}', '{"v":1,"dots":"~~"}']) assert.equal(Shape.unpack(bad), null);
});

/* ---------- What the voice is doing ---------- */
const said = (list, from = 0) => { let t = from; return list.map(([text, long, gap = 0]) => { const w = { text, start: t, end: t + long, space: true }; t += long + gap; return w; }); };

test("a held word is felt while it lasts, and let go of quickly", () => {
  const w = said([["leave", 0.3], ["it", 0.3], ["open", 2]], 1), v = Shape.voice(w, { base: 3, from: 0.8 });
  assert.equal(v.hold(1.2), 0); assert.ok(v.hold(3) > 0.6, `${v.hold(3)}`); assert.ok(v.hold(4.6) < 0.05, `${v.hold(4.6)}`);
  for (let t = 0; t < 6; t += 0.05) for (const f of ["hold", "rush"]) assert.ok(v[f](t) >= 0 && v[f](t) <= 1, `${f} ${t}`);
});

test("a shouted word is louder, a backing one quieter", () => {
  const w = said([["come", 0.4], ["BACK", 0.6], ["please", 0.6]], 1); w[2].back = true;
  const v = Shape.voice(w, { base: 3, from: 0.8 });
  assert.ok(v.loud(1.6) > 0.5); assert.ok(v.loud(2.2) < 0);
  // In lyrics that are all capitals, capitals mean nothing.
  assert.ok(Shape.voice(w, { base: 3, from: 0.8, capitals: true }).loud(1.6) <= 0.01);
});

test("time in a scene never runs backwards, and jumping to a moment gives what playing up to it gives", () => {
  const w = said([["a", 0.1], ["quick", 0.12], ["little", 0.14], ["run", 0.1], ["home", 2.4]], 1), play = Shape.voice(w, { base: 3, from: 0.8 }), jump = Shape.voice(w, { base: 3, from: 0.8 });
  let was = -Infinity; const seen = []; for (let t = 0.8; t < 5; t += 1 / 60) { const x = play.flow(t); assert.ok(x >= was - 1e-9, `${t}`); was = x; seen.push([t, x]); }
  for (const [t, x] of seen.reverse()) assert.ok(Math.abs(jump.flow(t) - x) < 1e-9);
});

test("with Reduce Motion on, the voice changes nothing", () => {
  const v = Shape.voice(said([["WAIT!", 3]], 1), { base: 3, from: 0.8, still: true });
  for (let t = 0.8; t < 5; t += 0.2) { assert.equal(v.hold(t), 0); assert.equal(v.rush(t), 0); assert.equal(v.loud(t), 0); assert.ok(Math.abs(v.flow(t) - t) < 1e-9); }
});

test("guessed times don't move the scenery", () => {
  const w = said([["leave", 0.3], ["it", 0.3], ["open", 2]], 1).map((x) => ({ ...x, loose: true })), v = Shape.voice(w, { base: 3, from: 0.8 });
  for (let t = 0.8; t < 4; t += 0.2) { assert.equal(v.hold(t), 0); assert.equal(v.rush(t), 0); }
});

test("a stroke of the mouse fills in everything between its ends, either way, and rubs out the same", () => {
  const there = Shape.stroke([], [1, 0], [3, 1]), back = Shape.stroke([], [3, 1], [1, 0]);
  assert.deepEqual(there, [null, null, 0, 0.25, 0.5, 0.75, 1]); assert.deepEqual(back, there);
  assert.deepEqual(Shape.stroke(there, [1.5, null], [2, null]), [null, null, 0, null, null, 0.75, 1]);
  assert.deepEqual(Shape.stroke([], [0.5, 1.4], [0.5, 1.4]), [null, 1], "never off the scale");
  assert.ok(!there.includes(undefined) && Shape.unpack(Shape.sketch(there).pack()), "and it can be kept");
});
