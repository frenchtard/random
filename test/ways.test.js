// The breaks between lines: every way through one has to be there, and finish as the singing starts.
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const source = fs.readFileSync(path.join(__dirname, "../show.js"), "utf8");

/** Runs the shapes on their own against a canvas that keeps a grid of what was last painted where. */
function through() {
  const from = source.indexOf("  const THROUGH = {"), to = source.indexOf("\n  };\n", from) + 5;
  const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x)), lerp = (a, b, p) => a + (b - a) * p;
  return new Function("clamp", "lerp", "TAU", "back", "blend", `${source.slice(from, to)}; return THROUGH;`)(clamp, lerp, Math.PI * 2, (x) => x, (a) => a);
}

test("there are four ways through a break besides the opening shape", () => {
  assert.deepEqual(Object.keys(through()), ["climb", "rays", "tiles", "waves"]);
});

test("no way through draws anything that isn't a number, from start to finish, on any beat", () => {
  for (const [name, draw] of Object.entries(through())) for (const [W, H] of [[390, 844], [1280, 720]]) for (let p = 0; p <= 1; p += 0.05) {
    const seen = [], g = new Proxy({}, { get: (o, k) => o[k] ?? ((...a) => { seen.push(...a.filter((x) => typeof x === "number")); }), set: (o, k, v) => { if (typeof v === "number") seen.push(v); o[k] = v; return true; } });
    draw(g, { W, H, way: { ground: "#111111", hero: "#eeeeee", a: "#aa0000", b: "#00aa00" }, next: { ground: "#0000aa" }, t: p * 7, age: p * 7, p, late: p ** 6, on: () => 0.5, beat: (t) => t * 1.9, twist: p > 0.5 ? 1 : -1, seed: 41 });
    assert.ok(seen.length > 10 && seen.every(Number.isFinite), `${name} at ${p}`);
  }
});

test("by the end every tile has turned to the next scene's colour", () => {
  let paint = 0, other = 0; const g = new Proxy({ fillStyle: "" }, { get: (o, k) => o[k] ?? (k === "fillRect" ? () => { if (o.fillStyle === "#0000aa") paint++; } : k === "arc" ? () => other++ : () => {}) });
  through().tiles(g, { W: 390, H: 844, way: { ground: "#111111", hero: "#eeeeee", a: "#aa0000", b: "#00aa00" }, next: { ground: "#0000aa" }, t: 7, p: 1, on: () => 0, beat: (t) => t, twist: 1, seed: 7 });
  assert.equal(other, 0); assert.equal(paint, 4 * 9);
});
