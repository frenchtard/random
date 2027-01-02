// Vibes that are acted out by the words themselves: which lines they get, and what the words do.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const Director = require("../director.js");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8"), files = [...read("index.html").matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((f) => f !== "app.js" && !f.startsWith("songs/"));
const SAD = "sink", PARTY = "jostle";

const row = (start, more = {}) => ({ start, end: start + 1.6, ok: true, ...more });
const verse = (n, from = 0, more = {}) => Array.from({ length: n }, (_, i) => row(from + i * 2, more));

test("a vibe starts with the first line, takes three at a time and leaves room for the genre", () => {
  const got = Director.runs(verse(10));
  assert.deepEqual([...got.keys()], [0, 1, 2, 5, 6, 7]);
  assert.deepEqual([...got.values()].map((r) => r.k), [0, 1, 2, 0, 1, 2]);
  assert.deepEqual([...got.get(6).lines], [5, 6, 7]);
});
test("every chorus opens with it, and no run crosses into another part or a silence", () => {
  const song = [...verse(4), ...verse(4, 8, { chorus: true }), ...verse(2, 16), ...verse(4, 30)];
  const got = Director.runs(song);
  assert.ok(got.has(4) && got.get(4).k === 0);
  for (const { lines } of got.values()) for (let i = 1; i < lines.length; i++) { assert.equal(song[lines[i]].chorus, song[lines[0]].chorus); assert.ok(song[lines[i]].start - song[lines[i - 1]].end < 2.2); }
});
test("lines that belong to something else are left alone", () => {
  const song = verse(6); song[1].ok = false; const got = Director.runs(song);
  assert.ok(!got.has(1)); assert.deepEqual([...got.get(0).lines], [0]);
});

/* The real show, with a canvas that writes down where every letter goes. */
function canvas(log) {
  let m = [1, 0, 0, 1, 0, 0], font = ""; const held = [], by = ([a, b, c, d, e, f], [A, B, C, D, E, F]) => [a * A + c * B, b * A + d * B, a * C + c * D, b * C + d * D, a * E + c * F + e, b * E + d * F + f];
  const slope = () => ({ addColorStop() {} }), check = (...v) => v.forEach((x) => assert.ok(typeof x !== "number" || Number.isFinite(x)));
  const own = {
    globalAlpha: 1, save() { held.push([m, own.globalAlpha]); }, restore() { if (held.length) [m, own.globalAlpha] = held.pop(); }, setTransform(a, b, c, d, e, f) { m = typeof a === "object" ? [a.a, a.b, a.c, a.d, a.e, a.f] : [a, b, c, d, e, f]; }, resetTransform() { m = [1, 0, 0, 1, 0, 0]; },
    translate(x, y) { check(x, y); m = by(m, [1, 0, 0, 1, x, y]); }, scale(x, y) { check(x, y); m = by(m, [x, 0, 0, y, 0, 0]); }, rotate(a) { check(a); m = by(m, [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]); },
    fillText(s, x = 0, y = 0) { check(x, y); log && log.push({ s: String(s), alpha: own.globalAlpha, x: m[0] * (x + s.length * 50) + m[2] * (y - 70) + m[4], y: m[1] * (x + s.length * 50) + m[3] * (y - 70) + m[5], turn: Math.atan2(m[1], m[0]), corners: [[x, y - 140], [x + s.length * 100, y - 140], [x, y + 20], [x + s.length * 100, y + 20]].map(([u, v]) => [m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]]), ink: typeof own.fillStyle === "string" ? own.fillStyle : "made" }); },
    measureText: (s) => ({ width: s.length * 100, actualBoundingBoxLeft: 0, actualBoundingBoxRight: s.length * 100, actualBoundingBoxAscent: 140, actualBoundingBoxDescent: 20 }),
    getTransform: () => ({ a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] }), createLinearGradient: slope, createRadialGradient: slope, createPattern: () => ({}),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), 
    // A solid block of ink, for the scenes that trace the outline of a letter.
    getImageData(x, y, w, h) { const data = new Uint8ClampedArray(w * h * 4); for (let j = Math.floor(h / 4); j < h * 0.75; j++) data.fill(255, (j * w + Math.floor(w / 4)) * 4, (j * w + Math.floor(w * 0.75)) * 4); return { data, width: w, height: h }; },
  };
  const g = new Proxy(own, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => ((o[k] = v), true) });
  return (own.canvas = { width: 1, height: 1, getContext: (kind) => (kind === "2d" ? g : null) });
}
function stage(w = 1280, h = 720, edit = (f, code) => code) {
  const env = { console, performance, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, requestIdleCallback() {}, innerWidth: w, innerHeight: h, devicePixelRatio: 1, document: { createElement: () => canvas(), fonts: Object.assign(new Set(), { check: () => true }) }, FontFace: class { async load() { return this; } }, Path2D: class { constructor() { return new Proxy({}, { get: () => () => {} }); } } };
  env.window = env; vm.createContext(env); for (const f of files) vm.runInContext(edit(f, read(f)), env, { filename: f });
  const log = [], show = env.Show.create(canvas(log)); show.reserve(0);
  return { env, show, log, see(t) { log.length = 0; show.paint(t); return log.slice(); } };
}
const line = (text, start, each = 0.4) => { const all = text.split(" "), words = all.map((t, j) => ({ text: t, start: start + j * each, end: start + (j + 1) * each, space: j < all.length - 1, over: 0 })); return { text, words, start, end: words.at(-1).end }; };
const TEXTS = ["Paper boats on water", "Counting every passing car", "Leave it on the table", "Nothing in the cupboard", "Seven little windows", "Under all the numbers", "Marble", "Carry on without them", "Another empty bottle", "Somewhere near the harbour", "Painted over twice", "Tell the other people"];
const song = (vibe, more = {}) => ({ key: "manner", look: 0, title: "Sequence", artists: ["Tester"], duration: 30, mood: "pop", vibe, style: null, lines: TEXTS.map((t, i) => line(t, 1 + i * 2.3)), ...more });

for (const [vibe, scene] of [["sad", SAD], ["party", PARTY]]) {
  test(`${vibe}: the words act it out on at least four lines in ten, whatever the genre, and the genre keeps its share`, () => {
    const { show } = stage();
    for (const mood of ["pop", "neon", "indie", "silk", "heavy", "haze", "hush", "street"]) {
      let mine = 0, all = 0; for (const key of ["a", "b", "c", "d"]) { show.load(song(vibe, { mood, key })); for (const s of show.shots) if (s.words.length && s.label !== "Sequence") { all++; if (s.scene === scene) mine++; } }
      assert.ok(mine / all >= 0.4 && mine / all <= 0.75, `${mood}: ${mine} of ${all}`);
    }
  });
  test(`${vibe}: nothing for other vibes, or with Reduce Motion`, () => {
    const { show } = stage(); for (const other of ["tender", "dreamy", null]) { show.load(song(other)); assert.ok(!show.shots.some((s) => s.scene === scene), String(other)); }
    show.load(song(vibe)); show.setCalm(true); assert.ok(!show.shots.some((s) => s.scene === scene));
  });
  for (const [w, h] of [[1280, 720], [390, 844]]) test(`${vibe}: every word is there and readable while it's sung, ${w}×${h}`, () => {
    const { show, see } = stage(w, h); let seen = 0;
    for (const [key, held] of [["a"], ["b"], ["c"], ["d"], ["e"], ["f"], ["g"], ["h"], ["a", 1], ["d", 1], ["f", 1]]) {
      const it = song(vibe, { key, duration: 40 }); if (held) it.lines = TEXTS.map((text, i) => line(text, 1 + i * 3)); if (held) for (const l of it.lines) { const w = l.words.at(-1); w.end += 0.7; w.over = 0.7; l.end = w.end; }
      show.load(it);
      for (const s of show.shots.filter((x) => x.scene === scene)) for (const x of s.words) {
        // From the moment it lands until it has been sung, the whole of every letter.
        for (const t of x.over ? [x.end - 0.02] : [x.start + 0.02, x.start + 0.06, x.start + 0.1, x.start + 0.2, x.end - 0.02]) { // a held word comes in letter by letter
          const got = see(t), text = got.map((l) => l.s).join("").toLowerCase(), at = text.lastIndexOf(x.text.toLowerCase()); assert.ok(at >= 0, `${x.text} in "${text}"`);
          let n = 0; for (const l of got) {
            if (n >= at && n < at + x.text.length) {
              if (l.alpha >= 0.5) for (const [u, v] of l.corners) assert.ok(u > -w * 0.005 && u < w * 1.005 && v > -h * 0.005 && v < h * 1.005, `${key}, ${x.text}, ${Math.round((t - x.start) * 1000)} ms: ${l.s} reaches ${Math.round(u)}, ${Math.round(v)}`);
              if (t === x.start + 0.2) assert.ok(Math.abs(l.turn) < 0.5, `${x.text} turned ${l.turn}`);
            }
            n += l.s.length;
          }
        }
        seen++;
      }
    }
    assert.ok(seen > 40);
  });
  test(`${vibe}: the same moment always looks the same, and a run carries on across its lines`, () => {
    const { show, see } = stage(); show.load(song(vibe));
    const run = show.shots.filter((s) => s.scene === scene), t = run[1].words[0].start + 0.5, first = see(t); see(run.at(-1).from + 1); see(0.5); assert.deepEqual(see(t), first);
    const cut = show.shots.find((s) => s.scene === scene && s.wall === 2).from, before = see(cut - 0.001), after = see(cut + 0.001); assert.equal(before.length, after.length);
    before.forEach((l, i) => assert.ok(Math.hypot(l.x - after[i].x, l.y - after[i].y) < 25, `${l.s} jumps ${Math.hypot(l.x - after[i].x, l.y - after[i].y)}`));
  });
}
test("Heartbroken: lines lose their grip once they've been sung, and nothing stays behind", () => {
  const { show, see } = stage(); show.load(song("sad")); const all = show.shots.filter((x) => x.scene === SAD && x.wall < x.run.lines.length); assert.ok(all.length > 2);
  for (const s of all) {
    const end = s.words.at(-1).end, letters = s.words.map((w) => w.text).join("").length; assert.ok(see(end).length >= letters * 0.5);
    const next = show.shots[show.shots.indexOf(s) + 1], late = see(next.words[0].start + 1.5), count = next.words.filter((w) => w.start <= next.words[0].start + 1.5).map((w) => w.text).join("").length;
    assert.ok(late.length <= count, `${late.map((l) => l.s).join("")} has leftovers of ${s.label}`);
  }
});
test("Party: a pile keeps the lines under it", () => {
  const { show, see } = stage(); let piles = 0;
  for (const key of ["a", "b", "c", "d", "e", "f"]) { show.load(song("party", { key })); for (const s of show.shots.filter((x) => x.scene === PARTY && x.wall === 2)) { const text = see(s.words.at(-1).end - 0.05).map((l) => l.s).join("").toLowerCase(), before = show.shots[show.shots.indexOf(s) - 1].words; if (before.every((w) => text.includes(w.text.toLowerCase()))) piles++; } }
  assert.ok(piles >= 3, `${piles} piles`);
});
test("in the genre's own scenes the words only get a touch of it, and with Reduce Motion nothing", () => {
  const live = "manner = calm || ", off = (f, code) => { if (f !== "show.js") return code; assert.ok(code.includes(live)); return code.replace(live, "manner = true || "); };
  for (const vibe of ["sad", "party"]) {
    const a = stage(), b = stage(1280, 720, off); let moved = 0;
    for (const key of ["a", "b", "c"]) {
      for (const s of [a, b]) { s.show.setCalm(false); s.show.load(song(vibe, { key })); }
      for (const s of a.show.shots.filter((x) => x.words.length && !x.run)) for (const t of [s.words[0].start + 0.1, s.words.at(-1).end, s.words.at(-1).end + 0.3]) {
        const one = a.see(t), two = b.see(t); assert.equal(one.length, two.length);
        one.forEach((l, i) => { const d = Math.hypot(l.x - two[i].x, l.y - two[i].y); if (d > 1) moved++; assert.ok(d < 72, `${vibe}, ${s.scene}: ${l.s} is ${Math.round(d)} px off`); });
      }
    }
    assert.ok(moved > 20, `${vibe}: ${moved} letters moved`);
    for (const s of [a, b]) { s.show.load(song(vibe)); s.show.setCalm(true); }
    for (const t of [1.6, 9, 14]) assert.deepEqual(a.see(t), b.see(t));
  }
});
test("neither brings a picture to put behind the words", () => {
  const src = read("airs.js"); for (const v of ["sad", "party"]) assert.ok(!new RegExp(`\\b${v}: \\{ air`).test(src), v);
});
