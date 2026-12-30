// The stage and any cached artwork have separate text logs. Measuring a word is always fine.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");

function board(log) {
  const write = (s) => log.push(String(s).normalize("NFC").toLowerCase());
  const gradient = () => ({ addColorStop() {} });
  const image = (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
  const g = new Proxy({
    fillText: write, strokeText: write, globalAlpha: 1,
    measureText: (s) => ({ width: s.length * 100, actualBoundingBoxLeft: 0, actualBoundingBoxRight: s.length * 100, actualBoundingBoxAscent: 140, actualBoundingBoxDescent: 20 }),
    createLinearGradient: gradient, createRadialGradient: gradient, createConicGradient: gradient, createPattern: () => ({}),
    createImageData: image, getImageData: (x, y, w, h) => image(w, h),
  }, { get: (o, k) => k in o ? o[k] : () => {} });
  return (g.canvas = { width: 1, height: 1, getContext: (type) => type === "2d" ? g : null });
}

function screen(innerWidth, innerHeight) {
  const stage = [], artwork = [];
  const env = {
    console, performance, innerWidth, innerHeight, devicePixelRatio: 1, requestIdleCallback() {},
    document: { createElement: () => board(artwork), fonts: Object.assign(new Set(), { check: () => true }) },
    FontFace: class { async load() { return this; } }, Path2D: class { constructor() { return new Proxy({}, { get: () => () => {} }); } },
  };
  env.window = env;
  vm.createContext(env);
  for (const [, file] of read("index.html").matchAll(/<script src="([^"]+)"/g)) {
    if (file === "app.js" || (file.startsWith("songs/") && file !== "songs/superficiel.js")) continue;
    vm.runInContext(read(file), env, { filename: file });
  }
  const show = env.Show.create(board(stage));
  function paint(time) { stage.length = 0; show.paint(time); return stage.join(""); }
  return { show, paint, artwork, Trail: env.Trail, Letters: env.Letters };
}

for (const [w, h] of [[390, 844], [844, 390]]) test(`Superficiel honours spelling and timing after a seek at ${w}×${h}`, async () => {
  const { show, paint, artwork, Trail, Letters } = screen(w, h);
  const title = "Superficiel", artists = ["BLOWSOM"], mood = "superficiel";
  const texts = ["pince cuivre", "tissu azur", "ruban rose", "vernis jade", "soie lilas", "collier sable", "fermoir zinc", "médaillon ivoire"];
  async function load(delay, correction) {
    const raw = texts.map((text, i) => {
      const start = 2 + i * 3, end = start + 1.8;
      const words = text.split(" ").map((word, k) => ({ text: word, space: true, start: k ? start + 0.6 + delay : start, end: k ? end : start + 0.6 + delay }));
      return { text, start, end, words };
    });
    const edits = correction ? { [Trail.keyOf(raw[1], 1)]: correction } : {};
    const lines = Letters.pace(Trail.sing(raw, { edits, auto: false }), "together");
    show.load({ title, artists, mood, lines, duration: 28, key: "atelier" });
    await show.dressed;
  }
  await load(0);
  assert.match(paint(5.9), /azur/);
  await load(0.5, "écru");
  assert.doesNotMatch(paint(5.9), /azur|écru/, "the edited word moved later");
  const frame = paint(6.5);
  assert.match(frame, /écru/);
  assert.doesNotMatch(frame, /azur/);
  for (const s of show.shots) for (const word of s.words) {
    const text = word.sung ?? word.text;
    assert.ok(!paint(word.start - 0.001).includes(text), text + " arrived early");
    assert.ok(paint((word.start + word.end) / 2).includes(text), text + " missing on the stage");
  }
  assert.equal(paint(6.5), frame);
  const cached = artwork.join("");
  for (const word of texts.join(" ").split(" ").concat("écru")) assert.ok(!cached.includes(word), word + " was baked into the artwork");
});

test("Superficiel can rehearse the untimed film and the text independently", async () => {
  const { show, paint, artwork } = screen(390, 844);
  show.load({ title: "Superficiel", artists: ["BLOWSOM"], mood: "superficiel", lines: [], duration: 104, key: "showroom" });
  await show.dressed;
  for (const shot of show.shots) {
    const t = shot.from + 0.4;
    assert.equal(paint(t), "superficiel");
    const log = [], g = board(log).getContext("2d");
    shot.paint.art(g, t);
    assert.deepEqual(log, []);
    shot.paint.lyrics(g, t);
    assert.deepEqual(log, ["superficiel"]);
    if (shot.next) assert.equal(paint(shot.next.from - 0.01), "superficiel");
  }
  assert.equal(paint(103.8), "", "the pullback starts after the last word");
  assert.deepEqual(artwork, []);
});

test("the next cut leaves a short final word on screen for its syllable", async () => {
  const { show, paint } = screen(390, 844);
  const lines = [
    { text: "atelier bis", start: 0, end: 1, words: [
      { text: "atelier", space: true, start: 0, end: 0.92 },
      { text: "bis", space: true, start: 0.92, end: 1 },
    ] },
    { text: "nacre", start: 1, end: 2, words: [{ text: "nacre", space: true, start: 1, end: 2 }] },
  ];
  show.load({ title: "Superficiel", artists: ["BLOWSOM"], mood: "superficiel", lines, duration: 3, key: "cut" });
  await show.dressed;
  assert.equal(paint(0.91), "atelier");
  assert.equal(paint(0.95), "atelierbis");
  assert.equal(paint(1), "nacre");
});
