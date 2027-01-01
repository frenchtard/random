// Trace the drawing contract without a DOM. Pixel comparisons belong in the browser.
"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const art = ["night-bus", "overcast-coast", "fading-afternoon"];
const cuts = ["passing-light", "backwash", "venetian"];
const sizes = [[1600, 900], [900, 1600]];
const systems = new Map();
const scope = vm.createContext({
  Show: { system(s) { assert.ok(!systems.has(s.id)); systems.set(s.id, s); } },
  Path2D: class {
    points = [];
    moveTo(x, y) { this.points.push(x, y); }
    lineTo(x, y) { this.points.push(x, y); }
    quadraticCurveTo() {} bezierCurveTo() {} closePath() {}
    rect() {} arc() {} ellipse() {} addPath() {}
  },
});
for (const id of ["heartbroken", ...art, ...cuts]) {
  const file = path.join(__dirname, "..", "systems", id + ".js");
  vm.runInContext(fs.readFileSync(file, "utf8"), scope, { filename: file });
}

// Keep texture construction cheap. Trace only the final drawing and reject
// baked text on every canvas, including sheets that are never displayed alone.
const noop = () => {}, slope = () => ({ addColorStop() {} });
const noText = () => assert.fail("the environment must leave the words live");
function board(width, height, trace) {
  const canvas = { width, height, getContext: () => context };
  const g = {
    canvas, fillText: noText, strokeText: noText, createPattern: () => ({}),
    createLinearGradient: slope, createRadialGradient: slope,
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  };
  if (trace) {
    for (const op of ["save", "restore", "clip", "fillRect", "ellipse", "transform", "translate", "scale", "rotate"]) {
      g[op] = (...args) => trace.push([op, ...args]);
    }
    g.drawImage = (source, ...args) => trace.push(["drawImage", source.width, source.height, ...args]);
    Object.defineProperty(g, "globalAlpha", {
      get() { return this.alpha ?? 1; },
      set(a) { this.alpha = a; trace.push(["alpha", a]); },
    });
  }
  const context = new Proxy(g, { get: (o, k) => k in o ? o[k] : noop });
  return canvas;
}
const make = (id, take = 0) => systems.get(id).make({ board }, { seed: "shore", take, genre: "indie", vibe: "sad" });

for (const id of art) test(id + " cycles three motifs on remix", () => {
  const s = systems.get(id);
  assert.equal(s.slot, "environment");
  assert.deepEqual([...s.vibes], ["sad"]);
  assert.equal(s.variants, 3);
  const choices = [0, 1, 2, 3].map(take => {
    const item = make(id, take);
    item.drop();
    return item.variant;
  });
  assert.deepEqual([...choices.slice(0, 3)].sort(), [0, 1, 2]);
  assert.equal(choices[3], choices[0]);
});

for (const id of art) for (const [w, h] of sizes) {
  test(id + " replays after seeking and stays still at budget 0, " + w + "×" + h, () => {
    const live = make(id), replay = make(id);
    live.warm(w, h);
    function frame(instance, budget, t) {
      const trace = [], g = board(w, h, trace).getContext("2d");
      const late = t > 10;
      instance.paint(g, w, h, t, {
        budget, clear: [w * .25, h * .4, w * .5, h * .2], hit: late ? .9 : .1, hold: .36,
      }, late ? { kind: "chorus", from: 12, to: 24, level: .94 } : { kind: "verse", from: 0, to: 9, level: .3 });
      return trace;
    }
    for (const budget of [2, 1, 0]) {
      const first = frame(live, budget, 2.875);
      assert.ok(first.some(([op]) => op === "drawImage"));
      assert.ok(first.every(row => row.every(x => typeof x !== "number" || Number.isFinite(x))));
      assert.deepEqual(frame(replay, budget, 2.875), first, "replay with the same seed");
      const later = frame(live, budget, 18);
      if (budget === 0) assert.deepEqual(later, first, "frozen across timing and section changes");
      else assert.notDeepEqual(later, first, "the environment moves");
      assert.deepEqual(frame(live, budget, 2.875), first, "rewind");
    }
    live.drop(); replay.drop();
    assert.deepEqual(frame(live, 2, 1), []);
  });
}

for (const id of cuts) test(id + " draws each live subject once inside its mask", () => {
  assert.equal(systems.get(id).slot, "transition");
  const reveal = take => {
    const trace = [], mask = make(id, take);
    mask.cut(board(1600, 900, trace).getContext("2d"), noop, noop, .48, { budget: 2 });
    mask.drop();
    return trace.filter(([op]) => op === "clip")[1][1].points;
  };
  const points = reveal(0);
  assert.ok(points.length && points.every(Number.isFinite));
  assert.deepEqual(reveal(0), points);
  assert.notDeepEqual(reveal(1), points);
  const cut = make(id);
  cut.warm();
  for (const [w, h] of sizes) for (const budget of [2, 1, 0]) {
    for (const p of [0, .35, .68, 1]) {
      const trace = [], calls = [], g = board(w, h, trace).getContext("2d");
      const subject = name => target => { assert.equal(target, g); calls.push(name); };
      cut.cut(g, subject("before"), subject("after"), p, { budget, frame: [w, h] });
      const blend = budget > 0 && p > 0 && p < 1;
      assert.deepEqual(calls, blend ? ["before", "after"] : [p < .5 ? "before" : "after"]);
      assert.deepEqual(trace.map(row => row[0]), blend ? ["save", "clip", "restore", "save", "clip", "restore"] : []);
    }
  }
  cut.drop();
});
