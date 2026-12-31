"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");

const src = fs.readFileSync(path.join(__dirname, "../show.js"), "utf8");
const start = src.indexOf("  function nativeCut("), stop = src.indexOf("  function createShow(", start);
const { nativeCut, wipes, moves } = new Function("clamp", "lerp", "TAU", src.slice(start, stop) +
  "\nreturn { nativeCut, wipes: NATIVE_WIPES, moves: NATIVE_MOVES };")(
  (p, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, p)), (a, b, p) => a + (b - a) * p, Math.PI * 2);

test("shared transitions wait for the last syllable and finish on the incoming word", () => {
  const shot = { words: [{ start: 1.8, end: 1.88 }] };
  const at = (t) => nativeCut(t, 1.82, 2, shot);
  assert.equal(at(1.86), 0);
  assert.equal(at(2), 1);
  assert.ok(Math.abs(at(1.94) - 0.5) < 1e-8, "seek to the middle of the silence");
  for (const end of [1.96, 2, 2.12]) {
    const before = { words: [{ end }] };
    assert.equal(nativeCut(1.999, 1.82, 2, before), 0, "cut a dense phrase without a partial wipe");
    assert.equal(nativeCut(2, 1.82, 2, before), 1);
  }
  assert.ok(Math.abs(nativeCut(1.9, 1.8, 2, { words: [] }) - 0.5) < 1e-8);
});

test("shared masks and camera moves are deterministic in both orientations", () => {
  assert.deepEqual(Object.keys(wipes).sort(), ["blinds", "drop", "iris", "jaws", "lift", "side", "stairs", "tiles"]);
  assert.deepEqual(Object.keys(moves).sort(), ["down", "pan", "through", "twist", "up"]);
  for (const [w, h] of [[390, 844], [844, 390], [960, 90]]) {
    for (const draw of [...Object.values(wipes), ...Object.values(moves).flat()]) {
      const paint = (p) => {
        const commands = [];
        const g = new Proxy({}, { get: (_, key) => (...args) => {
          assert.ok(args.every(Number.isFinite), key);
          commands.push([key, ...args]);
        } });
        draw(g, w, h, p);
        return commands;
      };
      const a = paint(0.375);
      assert.ok(a.length);
      for (const t of [0, 0.5, 0.999, 1]) paint(t);
      assert.deepEqual(paint(0.375), a);
    }
  }
});

// At either endpoint each wipe's curves flatten to segments. Check a lattice
// near the edges too, where narrow screens used to expose little slivers.
test("every shared wipe opens from empty to full", () => {
  for (const [w, h] of [[390, 844], [844, 390]]) for (const [name, wipe] of Object.entries(wipes)) {
    for (const p of [0, 1]) {
      const paths = [], add = (x, y) => paths.at(-1).push([x, y]);
      wipe({
        moveTo: (x, y) => paths.push([[x, y]]), lineTo: add, closePath() {},
        bezierCurveTo: (...coords) => add(...coords.slice(-2)),
      }, w, h, p);
      const inside = (x, y) => paths.some((points) => {
        let odd = false, [a, b] = points.at(-1);
        for (const [u, v] of points) {
          if ((b > y) !== (v > y) && x < a + (u - a) * (y - b) / (v - b)) odd = !odd;
          a = u; b = v;
        }
        return odd;
      });
      for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) {
        assert.equal(inside(0.5 + (w - 1) * i / 12, 0.5 + (h - 1) * j / 12), Boolean(p), name);
      }
    }
  }
});
