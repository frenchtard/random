"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"), fs = require("node:fs"), path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "..", "encore.js"), "utf8");

function player({ blocked = false, query = "?encore=1" } = {}) {
  const jobs = [], drawn = [], sync = [], closed = [];
  let worker, ended = 0, updates = 0, clock = 1000;
  class Worker {
    constructor(url) {
      if (blocked) throw Error("blocked");
      assert.equal(url, "https://example.test/lyrics/encore-worker.js");
      worker = this;
    }
    postMessage(data) { jobs.push(data); }
    terminate() { ended++; }
  }
  function board() {
    const g = {
      getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
      save() {}, restore() {}, setTransform() {}, globalAlpha: 1,
      drawImage(pic) { drawn.push(pic.id); drawn.alpha = g.globalAlpha; g.globalAlpha = 1; },
      getImageData: () => ({ data: new Uint8ClampedArray(32 * 18 * 4) }),
    };
    return g.canvas = { id: "local", getContext: () => g };
  }
  const scope = vm.createContext({
    Worker, URL, URLSearchParams, Date: { now: () => clock }, location: { search: query }, Path2D: class {},
    document: { createElement: board, currentScript: { src: "https://example.test/lyrics/encore.js" } },
    OffscreenCanvas: class { transferToImageBitmap() {} },
    EncoreArt: () => (g, w, h, t) => sync.push(t),
  });
  scope.EncoreArt.supports = key => key === "sad";
  vm.runInContext(source, scope);
  const api = scope.Encore, art = api.create("sad", () => .1, () => updates++), display = board().getContext();
  art.enter(display);
  function paint(t, w = 2560, hit = .5) {
    art.frame(t, { from: 0, until: 30, words: [] }, w, 1440, 1, false, .86, hit, .3, "#ffffff", false);
  }
  function done(id) {
    const bitmap = { id, close: () => closed.push(id) };
    worker.onmessage({ data: { bitmap, tones: [[0, 0, 0], [120, 120, 120]] } });
  }
  function put() {
    drawn.length = 0;
    art.put(display, "room", "#000000");
    return drawn[0];
  }
  function alpha() { paint(jobs.at(-1)?.t ?? 0); put(); return drawn.alpha; }
  return { api, art, paint, done, put, alpha, wait: ms => { clock += ms; }, jobs, closed, sync, fail: () => worker.onerror(),
    get updates() { return updates; }, get ended() { return ended; } };
}

test("a crowded worker keeps one active and one latest request without blocking letters", () => {
  const p = player();
  assert.ok(p.api.on && p.art.isolated);
  for (let i = 0; i <= 10; i++) p.paint(i / 100);
  assert.equal(p.jobs.length, 1);
  assert.equal(p.jobs[0].pw, 1280);
  assert.equal(p.jobs[0].ph, 720);
  assert.equal(p.put(), undefined);
  p.done("opening");
  assert.deepEqual(p.jobs.map(j => j.t), [0, .1]);
  assert.equal(p.put(), "opening");
  p.done("latest");
  assert.deepEqual(p.closed, ["opening"]);
  assert.equal(p.put(), "latest");
  assert.deepEqual(p.sync, []);
  assert.equal(p.updates, 2);
  p.paint(.1);
  assert.equal(p.jobs.length, 2, "the paused repaint must not create another request");
});

test("a slow background stays on screen, a little behind, and never blinks", () => {
  const p = player(), seen = [];
  p.paint(0); p.done("first");
  // Each picture takes 0.3 s, and the page itself hangs for a moment in the middle.
  for (let i = 1, due = 0; i <= 240; i++) {
    if (i > 100 && i < 130) continue;
    p.paint(i / 60); seen.push(p.put());
    if (p.jobs.length > due + 1 && i % 18 === 0) { due++; p.done("late " + i); seen.push(p.put()); }
  }
  assert.ok(seen.every(Boolean), `${seen.filter((x) => !x).length} of ${seen.length} frames had no background`);
  assert.ok(new Set(seen).size > 8, "and it keeps moving");
});

test("the first picture comes up softly, once, and a clip's is there from the start", () => {
  const p = player();
  p.paint(0); p.done("first"); assert.equal(p.alpha(), 0);
  p.wait(250); const half = p.alpha(); p.wait(250); const full = p.alpha();
  assert.ok(half > 0 && half < full, `${half} then ${full}`);
  p.paint(1); p.done("second"); assert.equal(p.alpha(), full);
  const clip = player({ query: "?encore=sync" }); clip.paint(0); assert.equal(clip.alpha(), full);
});

test("after a seek, a resize or a timing edit the last picture holds until the right one is there, and each is freed once", () => {
  const p = player();
  p.paint(2); p.done("first");
  p.paint(2.01); p.paint(1.98);
  assert.equal(p.put(), "first");
  p.done("before the seek"); assert.equal(p.jobs.at(-1).t, 1.98);
  p.done("sought"); assert.equal(p.put(), "sought");
  p.paint(40); assert.equal(p.put(), "sought"); p.done("far"); assert.equal(p.put(), "far");
  p.paint(40, 720); assert.equal(p.jobs.at(-1).pw, 640); p.done("resized"); assert.equal(p.put(), "resized");
  p.paint(40, 720, .93); assert.equal(p.jobs.at(-1).signal.hit, .93); p.done("new cue"); assert.equal(p.put(), "new cue");
  p.paint(41, 720); p.art.dispose(); p.done("late");
  assert.deepEqual(p.closed, ["first", "before the seek", "sought", "far", "resized", "new cue", "late"]);
  assert.equal(p.ended, 1);
});

test("worker failure renders the latest exact time and never restarts in a loop", () => {
  const p = player();
  p.paint(1); p.paint(1.02); p.fail();
  assert.equal(p.ended, 1);
  assert.equal(p.art.isolated, false);
  assert.deepEqual(p.sync, [1.02]);
  assert.equal(p.put(), "local");
  p.paint(1.04);
  assert.deepEqual(p.sync, [1.02, 1.04]);
  const b = player({ blocked: true });
  b.paint(4.5);
  assert.deepEqual(b.sync, [4.5]);
  assert.equal(player({ query: "" }).api.on, false);
  assert.equal(player({ query: "?encore=sync" }).art.isolated, false);
});

test("vibe off skips the worker and direct renders use the exact export timestamp", () => {
  const p = player();
  assert.equal(p.api.create("none", () => .1, () => {}), null);
  const clip = p.api.create("sad", () => .1);
  assert.equal(clip.isolated, false);
  for (const t of [3.1234, 3.124, .407]) {
    clip.frame(t, { from: 0, words: [] }, 2560, 1440, 1, true, .86, 0, 0, "#ffffff", false);
  }
  assert.deepEqual(p.sync, [3.1234, 3.124, .407]);
  assert.equal(p.jobs.length, 0);
  clip.dispose();
});
