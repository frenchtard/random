const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const root = path.join(__dirname, ".."), read = (f) => fs.readFileSync(path.join(root, f), "utf8"), show = read("show.js"), Vibe = require("../vibe.js");
const colours = [], ink = (l, c, h) => { colours.push([l, c, h]); return `ink ${l}`; };
let looks; new Function("Show", read("looks.js"))({ look: (make) => (looks = make({ ink, TAU: Math.PI * 2, lerp: (a, b, p) => a + (b - a) * p, clamp: (x) => Math.min(1, Math.max(0, x)) })) });
const files = Object.fromEntries([.../const FILES = \{([\s\S]*?)\};/.exec(show)[1].matchAll(/(\w+): "([\w-]+)"/g)].map((m) => [m[1], m[2]]));
const genres = new Set([...show.matchAll(/^    (\w+): \{\n      name: "/gm)].map((m) => m[1]).concat([...read("genre.js").matchAll(/^    (\w+): "/gm)].map((m) => m[1])));
const scenes = /const SCENES = \{([^}]*)\}/.exec(show)[1] + fs.readdirSync(path.join(root, "scenes")).map((f) => /scenes: \{([^}]*)\}/.exec(read(`scenes/${f}`))[1]);

test("every look belongs to real genres and vibes, and has its typefaces", () => {
  assert.equal(Object.keys(looks).length, 10);
  const vibes = new Set(Vibe.list.map((v) => v.id));
  for (const [id, k] of Object.entries(looks)) {
    assert.ok(k.name && typeof k.backdrop === "function", id);
    for (const g of Object.keys(k.genres)) assert.ok(genres.has(g), `${id}: genre ${g}`);
    for (const v of Object.keys(k.vibes)) assert.ok(vibes.has(v), `${id}: vibe ${v}`);
    for (const f of [...(k.casts || []).flatMap((c) => [...c.loud, c.voice, c.odd]), ...(k.needs || [])]) assert.ok(f === "any" || fs.existsSync(path.join(root, `vendor/fonts/${files[f] || f}.woff2`)), `${id}: typeface ${f}`);
    for (const n of Object.keys(k.odds || {})) assert.ok(new RegExp(`\\b${n}\\b`).test(scenes) || /\bpage\b/.test(n), `${id}: scene ${n}`);
  }
});
test("a look has four colourways for any cover, black and white ones too", () => {
  const covers = [{ h1: 20, h2: 250, c: 1, l1: 0.6, l2: 0.4, light: 0.5 }, { h1: 100, h2: 100, c: 0.5, l1: 0.8, l2: 0.8, light: 0.9 }, { h1: 0, h2: 0, c: 0, light: 0.4, tint: null }];
  for (const [id, k] of Object.entries(looks)) for (const cover of covers) {
    colours.length = 0; const ways = k.ways(cover, [25, 1]);
    assert.equal(ways.length, 4, id);
    for (const w of ways) for (const part of ["ground", "hero", "a", "b", "mode"]) assert.ok(w[part], `${id}: ${part}`);
    for (const c of colours) assert.ok(c.every(Number.isFinite), `${id}: ${c}`);
  }
});
test("no look shakes a quiet genre", () => {
  for (const [id, k] of Object.entries(looks)) if (k.genres.hush) assert.ok(!k.hits && !k.wipes && Object.keys(k.genres).length === 1, id);
});
