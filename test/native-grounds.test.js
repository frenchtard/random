const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");

// Capture colour mixing even inside the pre-rendered textures. The backdrops
// never need their own type, and they must not disturb the next drawing pass.
function setup() {
  const sheets = [];
  function canvas(dpr = 1) {
    const stack = [], commands = [];
    function record(...args) {
      for (const x of args) {
        if (typeof x === "number") assert.ok(Number.isFinite(x));
        if (typeof x === "string" && x.startsWith("#")) {
          assert.match(x, /^#([a-f0-9]{2})\1\1([a-f0-9]{2})?$/i, "grey cover grew a colour");
        }
      }
      commands.push(args.filter((x) => typeof x === "number").join(","));
    }
    const gradient = (...coords) => { record(...coords); return { addColorStop: record }; };
    const g = new Proxy({
      globalAlpha: 1,
      save() { stack.push(this.globalAlpha); },
      restore() { assert.ok(stack.length); this.globalAlpha = stack.pop(); },
      getTransform: () => ({ a: dpr, b: 0 }),
      createLinearGradient: gradient, createRadialGradient: gradient,
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      fillText: assert.fail, strokeText: assert.fail,
    }, {
      get: (o, k) => k in o ? o[k] : record,
      set(o, k, v) {
        if (k === "fillStyle" || k === "strokeStyle") record(v);
        if (k === "globalAlpha") assert.ok(v >= 0 && v <= 1);
        o[k] = v; return true;
      },
    });
    const c = { commands, stack, getContext: () => g };
    sheets.push(c); return c;
  }
  const context = { document: { createElement: () => canvas() } };
  context.window = context; vm.createContext(context);
  const load = (file) => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8")
    .replace("window.Show = {", "window.interiors = { ...BACKDROPS }; window.Show = {"), context, { filename: file });
  load("moves.js"); load("show.js");
  let grounds;
  const add = context.Show.ground;
  context.Show.ground = (make) => add((kit) => grounds = make(kit));
  load("grounds.js");
  let skies;
  const dress = context.Show.dress;
  context.Show.dress = make => dress(kit => skies = make(kit));
  load("airs.js");
  return { sheets, canvas, backdrops: grounds.backdrops, skies, interiors: context.interiors };
}

const way = { ground: "#151515", a: "#888888", b: "#666666", hero: "#eeeeee" };
test("the eight printed grounds seek cleanly and respect a monochrome cover", () => {
  const { sheets, canvas, backdrops } = setup();
  for (const [name, paint] of Object.entries(backdrops)) {
    const draw = (W, H, t) => {
      const output = canvas(), g = output.getContext("2d");
      paint(g, { W, H, way, phase: 1.65 }, t, 1.7);
      assert.equal(g.globalAlpha, 1, name);
      assert.ok(sheets.every((c) => !c.stack.length), name);
      return output.commands;
    };
    const first = draw(390, 844, 1.4);
    draw(844, 390, 16.8);
    assert.deepEqual(draw(390, 844, 1.4), first, name);
  }
  assert.equal(Object.keys(backdrops).length, 8);
});

test("board grain respects higher clip density at the same logical size", () => {
  const { sheets, canvas, backdrops } = setup();
  function widths(dpr) {
    const g = canvas(dpr).getContext("2d"), from = sheets.length;
    backdrops.boards(g, { W: 360, H: 640, way, phase: 0 }, 3.2, 0.6);
    return sheets.slice(from).map((s) => s.width);
  }
  assert.ok(widths(1).some((w) => w >= 360));
  assert.ok(widths(2).some((w) => w >= 720));
  assert.deepEqual(widths(2), []);
});

test("camera zooms reuse the same grain and oversized boards have a pixel ceiling", () => {
  const { sheets, canvas, backdrops } = setup();
  const draw = (zoom, width = 360, height = 640) => {
    const g = canvas(zoom).getContext("2d"), from = sheets.length;
    backdrops.boards(g, { W: width, H: height, way, phase: 0, dpr: 2 }, 1.4, .45);
    return sheets.slice(from);
  };
  assert.ok(draw(2).length > 0);
  assert.equal(draw(2.42).length, 0);
  assert.equal(draw(1.47).length, 0);
  const large = draw(2, 1920, 1080);
  assert.ok(large.length && large.every(c => c.width * c.height <= 2 * 1024 * 1024));
});

test("vibe and chorus backdrops paint the same geometry after a resize and seek", () => {
  const { sheets, canvas, skies, interiors } = setup();
  const paints = Object.entries(skies).filter(([, v]) => typeof v.air === "function").map(([k, v]) => [k, v.air]);
  assert.equal(paints.length, 6);
  assert.equal(Object.keys(interiors).length, 6);
  for (const [name, paint] of [...paints, ...Object.entries(interiors)]) {
    function draw(W, H, t) {
      const out = canvas(), g = out.getContext("2d");
      paint(g, { W, H, way, phase: 1.65, from: 0, words: [], plate: () => ({}), melted: { lamps: [], dust: {} } }, t, .6);
      assert.equal(g.globalAlpha, 1, name);
      assert.ok(sheets.every(s => !s.stack.length), name);
      return out.commands;
    }
    const a = draw(390, 844, 1.35);
    draw(844, 390, 15);
    assert.deepEqual(draw(390, 844, 1.35), a, name);
  }
});
