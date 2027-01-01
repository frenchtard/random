// Pop's panels: a word is one thing to read. One colour, one size and one baseline, with its apostrophe where it belongs.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8"), files = [...read("index.html").matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((f) => f !== "app.js" && !f.startsWith("songs/"));
const PROPER = (s) => (/['’]/.test(s) ? 22 : /[IJL1]/.test(s) ? 45 : 80);

function stage(w, h) {
  const marks = [], slope = () => ({ addColorStop() {} });
  function board() {
    let m = [1, 0, 0, 1, 0, 0], fill = "", kept = [];
    const times = (a, b, c, d, e, f) => { const [A, B, C, D, E, F] = m; m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F]; };
    const has = {
      measureText: (s) => { const width = [...s].reduce((n, c) => n + PROPER(c), 0); return { width, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width, actualBoundingBoxAscent: 72, actualBoundingBoxDescent: 0 }; },
      createLinearGradient: slope, createRadialGradient: slope, createConicGradient: slope, createPattern: () => ({ setTransform() {} }),
      createImageData: (a, b) => ({ data: new Uint8ClampedArray(a * b * 4) }), getImageData: (x, y, a, b) => ({ data: new Uint8ClampedArray(a * b * 4) }),
      getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }),
      save: () => kept.push([m, fill]), restore: () => { if (kept.length) [m, fill] = kept.pop(); },
      setTransform: (...a) => (m = a.length === 6 ? a : [1, 0, 0, 1, 0, 0]), resetTransform: () => (m = [1, 0, 0, 1, 0, 0]), transform: times,
      translate: (x, y) => times(1, 0, 0, 1, x, y), scale: (x, y) => times(x, 0, 0, y, 0, 0), rotate: (a) => times(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0),
      fillText: (s, x, y) => marks.push({ s, m: [...m], fill, x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] }),
    };
    const g = new Proxy(has, { get: (o, k) => (k === "fillStyle" ? fill : k in o ? o[k] : () => {}), set: (o, k, v) => { if (k === "fillStyle") fill = v; else o[k] = v; return true; } });
    return (has.canvas = { width: 1, height: 1, getContext: (kind) => (kind === "2d" ? g : null) });
  }
  const env = { console, navigator: { userAgent: "Mozilla/5.0 (Windows NT 10.0)" }, matchMedia: () => ({ matches: true }), performance, innerWidth: w, innerHeight: h, devicePixelRatio: 1, requestAnimationFrame: () => 0, document: { createElement: () => board(), fonts: Object.assign(new Set(), { check: () => true }) }, Path2D: class {}, FontFace: class { load() { return Promise.resolve(this); } }, setTimeout, addEventListener() {} };
  env.window = env; vm.createContext(env);
  for (const f of files) vm.runInContext(read(f), env, { filename: f });
  return { env, marks, show: env.Show.create(board()) };
}

const TEXTS = ["Who's on the landing", "I can't find o'clock", "But I'll take it", "Somebody's umbrella isn't yours", "You and I"];
for (const [w, h] of [[2560, 1440], [1280, 720], [390, 844]]) test(`every word holds together at ${w}×${h}`, () => {
  const { marks, show } = stage(w, h);
  const lines = TEXTS.map((text, i) => { const start = 2 + i * 4, words = text.split(" ").map((t, j) => ({ text: t, start: start + j * 0.6, end: start + j * 0.6 + 0.55, space: true })); return { text, label: text, words, start, end: words.at(-1).end }; });
  show.load({ key: "panels", look: 0, title: "Landing", artists: ["Tester"], duration: 24, mood: "pop", style: null, lines });
  const shots = show.shots.filter((s) => s.words.length); let seen = 0;
  for (const s of shots) s.scene = "panels";
  for (const s of shots) for (const word of s.words) {
    const t = word.start + 0.3; if (t >= (s.until ?? 24)) continue;
    marks.length = 0; show.paint(t);
    const text = word.text.toUpperCase(), letters = [...text]; if (text === "I") continue;
    // The last run of letters that spells the word is its face; the shadow comes before it.
    const spelt = marks.flatMap((k) => [...k.s].map((c) => ({ ...k, c }))), at = spelt.map((k) => k.c).join("").lastIndexOf(text);
    assert.ok(at >= 0, `${word.text} is set in one go`);
    const run = spelt.slice(at, at + letters.length), [one] = run, size = (k) => [Math.hypot(k.m[0], k.m[1]), Math.hypot(k.m[2], k.m[3])];
    for (const k of run) {
      assert.equal(k.fill, one.fill, `${word.text}: one ink`);
      size(k).forEach((v, j) => assert.ok(Math.abs(v / size(one)[j] - 1) < 0.02, `${word.text}: ${k.c} is as big as the rest`));
      assert.ok(k.x >= 0 && k.x <= w && k.y >= 0 && k.y <= h, `${word.text} is on the screen`);
    }
    const [across, up] = size(one); assert.ok(across / up < 1.6 && up / across < 3, `${word.text} keeps its proportions: ${(across / up).toFixed(2)}`);
    seen++;
  }
  assert.ok(seen > 10, `looked at ${seen} words`);
});

/** The last whole word drawn at `t`: its face comes after its shadow. */
const sheet = (show, marks, t) => { marks.length = 0; show.paint(t); return marks.length ? marks.map((k) => k.s).join("").match(/[\p{L}'’]+$/u)?.[0] : ""; };
/** What one held word says on its first sheet (twice), on its last, and on the first again after a rewind. */
function held(w, h, text, length, own) {
  const { env, marks, show } = stage(w, h), line = (at, t, len) => ({ text: t, label: t, start: at, end: at + len, words: [{ text: t, start: at, end: at + len, space: true }] });
  const lines = env.Trail.sing([line(2, "Lamps", 0.4), line(6, text, length), line(12, "Lamps", 0.4)], own ? { edits: { [env.Trail.keyOf({ text }, 0)]: own } } : {});
  show.load({ key: "panels", look: 0, title: "Landing", artists: ["Tester"], duration: 16, mood: "pop", style: null, lines });
  for (const s of show.shots) if (s.words.length) s.scene = "panels";
  const word = lines[1].words[0], last = 6 + 1.1 * Math.min(3, Math.floor(length / 1.1)) + 0.25, one = (t) => { const s = sheet(show, marks, t), half = s.length / 2; return s.slice(0, half) === s.slice(half) ? s.slice(half) : s; };
  return { word, full: (word.sung ?? word.text).toUpperCase(), seen: [6.3, 6.8, last, 6.8].map(one) };
}

for (const [w, h] of [[1280, 720], [390, 844]]) test(`a held word keeps its ending on every sheet at ${w}×${h}`, () => {
  for (const [text, length, own] of [["can't", 1.3], ["can’t", 1.3], ["forever", 2.6], ["can't", 1.3, "caaaaan't"], ["good", 1.3, "goooood"], ["ooh", 1.3, "oooooh"]]) {
    const { word, full, seen } = held(w, h, text, length, own), plain = text.toUpperCase();
    assert.ok(word.run, `${text} is drawn out`);
    assert.deepEqual(seen, [plain, plain, full, plain], own ?? text);
  }
  // A correction that isn't just the written word drawn out is shown as the listener wrote it.
  const { full, seen } = held(w, h, "gonna", 1.3, "gooooing");
  assert.deepEqual(seen, [full, full, full, full]);
});
