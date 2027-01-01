// Scenes made for a monitor: there when there's room, nowhere else, and never at the cost of what a genre is known for.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8"), files = [...read("index.html").matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((f) => f !== "app.js" && !f.startsWith("songs/"));
const WIDE = ["triptych", "closeup", "soundstage", "panorama", "splitscreen", "videowall", "surround"];

function board() {
  const slope = () => ({ addColorStop() {} });
  const g = new Proxy({ measureText: (s) => ({ width: s.length * 100, actualBoundingBoxLeft: 0, actualBoundingBoxRight: s.length * 100, actualBoundingBoxAscent: 140, actualBoundingBoxDescent: 20 }), createLinearGradient: slope, createRadialGradient: slope, createConicGradient: slope, createPattern: () => ({ setTransform() {} }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  return (g.canvas = { width: 1, height: 1, getContext: (kind) => (kind === "2d" ? g : null) });
}
function page(w, h, { touch = false, agent = touch ? "Mozilla/5.0 (Linux; Android 14)" : "Mozilla/5.0 (Windows NT 10.0)" } = {}) {
  const env = { console, navigator: { userAgent: agent }, matchMedia: () => ({ matches: !touch }), performance, innerWidth: w, innerHeight: h, devicePixelRatio: 1, document: { createElement: () => board(), fonts: Object.assign(new Set(), { check: () => true }) }, FontFace: class { async load() { return this; } }, Path2D: class { moveTo() {} lineTo() {} arc() {} closePath() {} rect() {} }, requestIdleCallback() {}, setTimeout, clearTimeout };
  env.window = env; vm.createContext(env);
  for (const f of files) vm.runInContext(f === "show.js" ? read(f).replace("window.Show = {", "window.inside = { MOODS }; window.Show = {") : read(f), env, { filename: f });
  return env;
}
const TEXTS = ["Walking down the river road", "Nothing ever stays the same", "Counting every passing car", "Leave a little light for me", "Somebody told me yesterday", "All the numbers on the wall", "Over and over again", "Window open to the rain"];
const line = (text, start, each = 0.42) => { const words = text.split(" ").map((t, j) => ({ text: t, start: start + j * each, end: start + (j + 1) * each, space: true })); return { text, words, start, end: words.at(-1).end }; };
function load(env, mood, key) { const show = env.Show.create(board()), lines = [...TEXTS, ...TEXTS, ...TEXTS].map((t, i) => line(t, 1 + i * 3)); show.load({ key, look: 0, title: "Sequence", artists: ["Tester"], duration: 80, mood, style: null, lines }); return show; }
const count = (shots) => { const sung = shots.filter((s) => s.words.length); return sung.filter((s) => WIDE.includes(s.scene)).length / sung.length; };

test("every genre uses the wide scenes on a monitor, and keeps its own", () => {
  const env = page(2560, 1440);
  for (const [id, m] of Object.entries(env.inside.MOODS)) {
    if (m.world || m.choose) continue;
    let all = 0, own = 0; for (let i = 0; i < 8; i++) { const { shots } = load(env, id, `song ${i}`); all += count(shots) / 8; if (m.star && shots.some((s) => s.scene === m.star)) own++; }
    assert.ok(all > 0.12 && all < 0.7, `${id}: ${all.toFixed(2)}`);
    if (m.star) assert.ok(own >= 7, `${id} lost ${m.star}: ${own} of 8`);
  }
});

test("a phone, a tablet and a small window never see them", () => {
  for (const [w, h] of [[390, 844], [844, 390], [1180, 820], [1100, 600], [1300, 1000]]) { const env = page(w, h); for (const id of ["pop", "haze", "street"]) assert.equal(count(load(env, id, "a").shots), 0, `${id} at ${w}×${h}`); }
});

test("a tablet as big as a small monitor doesn't get them either, and a computer that size does", () => {
  for (const id of ["pop", "haze", "street"]) { assert.equal(count(load(page(1280, 800, { touch: true }), id, "a").shots), 0, id); assert.ok(count(load(page(1280, 800), id, "a").shots) > 0, id); }
});

test("a picture softened for a big screen is sharp again in a small window", () => {
  const canvas = board(), env = page(3840, 2160); 
  const show = env.Show.create(canvas); show.resize(); for (let i = 0; i < 3; i++) show.soften();
  assert.deepEqual([canvas.width, canvas.height], [1920, 1080]);
  env.innerWidth = 1280; env.innerHeight = 720; show.resize(); assert.deepEqual([canvas.width, canvas.height], [1280, 720]);
  env.innerWidth = 3840; env.innerHeight = 2160; show.resize(); assert.deepEqual([canvas.width, canvas.height], [1920, 1080]);
});

test("filling the screen brings them in, and leaving it takes them out", () => {
  const env = page(1100, 640), show = load(env, "pop", "song 1");
  assert.equal(count(show.shots), 0);
  env.innerWidth = 2560; env.innerHeight = 1440; show.resize(); assert.ok(count(show.shots) > 0);
  env.innerWidth = 1100; env.innerHeight = 640; show.resize(); assert.equal(count(show.shots), 0);
});

test("a clip is never planned with them, whatever it's made on", () => {
  const code = read("show.js"); assert.match(code, /broad = !film && /);
});

test("each one draws from before its first word to after its last, in every genre", () => {
  const env = page(2560, 1440), show = load(env, "pop", "song 1"); let drawn = 0;
  for (const scene of WIDE) for (const at of [0, 3, 6]) { const s = show.shots.filter((x) => x.words.length)[at]; s.scene = scene; s.paint = null; const [a, z] = [s.words[0].start, s.words.at(-1).end]; for (const t of [a - 0.05, a, a + 0.3, (a + z) / 2, z, z + 0.4]) { show.paint(t); drawn++; } }
  assert.equal(drawn, WIDE.length * 18);
});
