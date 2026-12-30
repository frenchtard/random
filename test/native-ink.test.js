const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const FX = require("../effects.js");
const source = fs.readFileSync(path.join(__dirname, "../show.js"), "utf8");
const names = /const ENTER = \{([\s\S]*?)\n  \};/.exec(source)[1].match(/^ {4}\w+/gm).map(s => s.trim());

test("all shared hits have distinct contacts, finite travel and a settled pose", () => {
  const traces = new Set();
  for (const name of names) {
    const flight = name === "drift" ? .3 : .1;
    const run = t => FX.pose(name, t, flight);
    const rest = [0, 0, 0, 1, 1, 0, 0, 0, 1];
    const clean = pose => pose.map(x => Math.abs(x) < 1e-8 ? 0 : x);
    assert.deepEqual(clean(run(0)), rest, name + " touches the baseline on the cue");
    assert.deepEqual(clean(run(1)), rest);
    assert.equal(run(-flight)[8], 0);
    for (let i = -30; i < 100; i++) {
      const pose = run(i / 100);
      assert.ok(pose.every(Number.isFinite), name);
      assert.ok(pose[3] > 0 && pose[4] > 0 && pose[8] >= 0 && pose[8] <= 1, name);
      if (i >= 0) {
        assert.equal(pose[8], 1, name + " stays readable");
        assert.ok(Math.max(...[0, 1, 2, 5, 6, 7].map(k => Math.abs(pose[k]))) < .16, name);
      }
    }
    const contact = JSON.stringify([run(.04), run(.16)]);
    assert.ok(!traces.has(contact), name + " copied another landing");
    traces.add(contact);
    assert.deepEqual(run(.04), run(.04), name + " seeks");
  }
  assert.equal(traces.size, 15);
});

test("fast syllables travel less, irrespective of how a word is positioned", () => {
  for (const name of names) {
    const slow = FX.pose(name, -.05, .1, -1), fast = FX.pose(name, -.05, .1, -1, .38);
    const change = a => Math.hypot(a[0], a[1], a[2], 1 - a[3], 1 - a[4]);
    assert.ok(change(fast) < change(slow), name);
    assert.equal(fast[8], slow[8]);
  }
});

test("ink never replaces a custom colour or mask, and a complete look gets its own finish", () => {
  const genres = "pop haze heavy neon street groove hush indie punk silk jazz country retro hyper".split(" ");
  const kinds = new Set(genres.map(g => FX.face(g)));
  assert.equal(kinds.size, 7);
  assert.equal(FX.face("pop", "swiss"), "book");
  assert.equal(FX.face("street", "phosphor"), "phosphor");
  const way = { ground: "#191919", a: "#888888", b: "#444444", hero: "#eeeeee" };
  const mix = (hero, c, u) => {
    assert.equal(hero, way.hero); assert.ok(u <= .25); return hero;
  };
  for (const kind of kinds) {
    const ink = FX.stock(kind, way, mix), mask = {};
    for (const fillStyle of [mask, "#abcdef", way.a]) {
      const g = { fillStyle };
      FX.coat(g, ink, 130, 0);
      assert.equal(g.fillStyle, fillStyle);
    }
    const sizes = [], fill = { addColorStop(k) { sizes.push(k); } };
    const g = { fillStyle: way.hero, createLinearGradient: () => fill };
    FX.coat(g, ink, 136, 1.65);
    assert.equal(g.fillStyle, kind === "book" ? way.hero : fill);
    assert.ok(sizes.every((x, i) => x >= 0 && x <= 1 && (!i || x > sizes[i - 1])));
    assert.ok(FX.register(kind, "stamp", 2, 180).every(Number.isFinite));
  }
});
