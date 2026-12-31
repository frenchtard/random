// Exercise the live lettering path. Only text on the display counts.
// Text printed on a brush, a mask or a prop does not satisfy this check.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

function canvas(log = []) {
  const gradient = () => ({ addColorStop() {} });
  const g = new Proxy({
    fillText(s) { log.push(String(s).toLowerCase()); },
    measureText(s) { return { width: s.length * 100, actualBoundingBoxLeft: 0, actualBoundingBoxRight: s.length * 100, actualBoundingBoxAscent: 140, actualBoundingBoxDescent: 20 }; },
    createLinearGradient: gradient, createRadialGradient: gradient, createPattern: () => ({}),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
  }, { get: (o, k) => k in o ? o[k] : () => {} });
  return g.canvas = { width: 1, height: 1, getContext: type => type === "2d" ? g : null };
}

for (const [innerWidth, innerHeight] of [[390, 844], [844, 390]]) {
  test(`shared scenes keep corrected words live after a seek at ${innerWidth}×${innerHeight}`, async () => {
    const env = {
      innerWidth, innerHeight, console, performance, devicePixelRatio: 1, requestIdleCallback() {},
      document: { createElement: () => canvas(), fonts: Object.assign(new Set(), { check: () => true }) },
      FontFace: class { async load() { return this; } },
      Path2D: class { constructor() { return new Proxy({}, { get: () => () => {} }); } },
    };
    env.window = env;
    vm.createContext(env);
    for (const [, file] of read("index.html").matchAll(/<script src="([^"]+)"/g)) {
      if (!file.startsWith("songs/") && file !== "app.js") vm.runInContext(read(file), env, { filename: file });
    }
    const log = [], show = env.Show.create(canvas(log));
    const words = [
      { text: "opal", start: 0.1, end: 1.6, space: true, over: 0 },
      { text: "white", sung: "écru", start: 1.6, end: 2.4, space: false, over: 0 },
    ];
    show.load({ title: "Test", artists: ["Test"], key: "shared", mood: "pop", duration: 3, lines: [{ text: "opal white", start: 0.1, end: 2.4, words }] });
    await show.dressed;
    const paint = t => { log.length = 0; show.paint(t); return log.join(""); };
    for (const scene of ["slam", "echo", "shadows", "projector", "elastic", "strings", "crowd", "columns"]) {
      show.shots.splice(0, show.shots.length, { scene, words, from: 0, until: 3, seed: 12, way: 0, wipe: "cut" });
      const first = paint(0.8);
      assert.match(first, /opal/, scene);
      assert.doesNotMatch(first, /écru/, scene);
      const last = paint(2);
      assert.match(last, /écru/, scene);
      assert.doesNotMatch(last, /white/, scene);
      assert.equal(paint(0.8), first, scene);
    }
  });
}
