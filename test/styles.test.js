const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

// The drawing tools aren't needed to look at what a style declares.
function gather() {
  const styles = [], extras = {}, more = [], tools = new Proxy({}, { get: () => () => ({}) }), canvas = { getContext: () => new Proxy({}, { get: () => () => ({}), set: () => true }) };
  const Show = { style: (make) => styles.push(make(tools)), extend: (id, make) => (extras[id] = make(tools)), enrich: (id, make) => more.push({ id, ...make(tools) }) };
  for (const f of fs.readdirSync(path.join(root, "styles"))) new Function("Show", "document", "window", read(`styles/${f}`))(Show, { createElement: () => canvas, fonts: { check: () => true } }, {});
  return { styles, extras, more };
}

test("every genre in styles/ can be reached, has typefaces and draws what it promises", () => {
  const { styles, extras } = gather(), show = read("show.js"), genres = read("genre.js"), shared = /const SCENES = \{([^}]*)\}/.exec(show)[1] + fs.readdirSync(path.join(root, "scenes")).map((f) => /scenes: \{([^}]*)\}/.exec(read(`scenes/${f}`))[1]);
  assert.equal(styles.length, 7);
  const files = Object.fromEntries([.../const FILES = \{([\s\S]*?)\};/.exec(show)[1].matchAll(/(\w+): "([\w-]+)"/g)].map((m) => [m[1], m[2]]));
  const face = (f, who) => f === "any" || assert.ok(fs.existsSync(path.join(root, `vendor/fonts/${files[f] || f}.woff2`)), `${who}: typeface ${f}`);
  for (const s of styles) {
    assert.ok(new RegExp(`^    ${s.id}: "`, "m").test(genres), `${s.id} has tags in genre.js`);
    for (const c of s.casts) [...c.loud, c.voice, c.odd].forEach((f) => face(f, s.id));
    (s.needs || []).forEach((f) => face(f, s.id));
    for (const name of [...Object.keys(s.own || s.only), ...s.titles, ...(s.rest ? [s.rest] : [])]) assert.ok(s.scenes[name] || new RegExp(`\\b${name}\\b`).test(shared), `${s.id}: scene ${name}`);
  }
  for (const [id, x] of Object.entries(extras)) { assert.ok(new RegExp(`\\b${id}: \\{`).test(show), id); (x.needs || []).forEach((f) => face(f, id)); for (const name of Object.keys(x.own)) assert.ok(x.scenes[name], name); }
});

test("every genre has a signature scene that fills the screen, and no two share one", () => {
  const { more } = gather(), show = read("show.js"), genres = read("genre.js"), names = more.flatMap((m) => Object.keys(m.scenes));
  assert.equal(more.length, 14);
  assert.equal(new Set(more.map((m) => m.id)).size, 14);
  assert.equal(new Set(names).size, names.length);
  for (const m of more) {
    assert.ok(new RegExp(`^    ${m.id}: "`, "m").test(genres), m.id);
    // A genre that keeps to its own list has to have the scene on that list, or it'd never come up.
    const listed = m.only || m.own, quiet = ["haze", "hush", "silk"].includes(m.id);
    assert.ok(listed && Boolean(m.only) === quiet, m.id);
    for (const name of Object.keys(listed)) assert.equal(typeof m.scenes[name], "function", name);
  }
});

test("no scene in styles/ hides a shared one", () => {
  const { styles, extras, more } = gather(), shared = /const SCENES = \{([^}]*)\}/.exec(read("show.js"))[1].match(/\w+/g);
  for (const s of [...styles, ...Object.values(extras), ...more]) for (const name of Object.keys(s.scenes)) assert.ok(!shared.includes(name), name);
});

test("no scene in styles/ has the name of one in scenes/", () => {
  const { styles, extras, more } = gather(), tools = new Proxy({}, { get: () => () => ({}) }), names = new Set();
  for (const f of fs.readdirSync(path.join(root, "scenes"))) new Function("Show", "document", read(`scenes/${f}`))({ share: (make) => Object.keys(make(tools).scenes).forEach((n) => names.add(n)) }, {});
  for (const s of [...styles, ...Object.values(extras), ...more]) for (const name of Object.keys(s.scenes)) assert.ok(!names.has(name), name);
});

test("the scenes in scenes/ load, have odds and don't clash with the ones in show.js", () => {
  const show = read("show.js"), tools = new Proxy({}, { get: () => () => ({}) }), shared = /const SCENES = \{([^}]*)\}/.exec(show)[1].match(/\w+/g), seen = new Set();
  const Show = { share: (make) => { const more = make(tools);
    for (const [name, paint] of Object.entries(more.scenes)) {
      assert.equal(typeof paint, "function", name);
      assert.ok(!shared.includes(name) && !seen.has(name), `${name} is new`); seen.add(name);
      // Never on a single quick word, and never a nonsense number.
      for (const latin of [true, false]) for (const n of [1, 4, 12, 30]) for (const len of [0.3, 2, 9]) for (const held of [0.1, 2]) { const v = more.odds[name]({ n, len, held, latin, letters: n * 5 }); assert.ok(Number.isFinite(v) && v >= 0, name); }
    }
    assert.deepEqual(Object.keys(more.odds).sort(), Object.keys(more.scenes).sort());
    more.busy.forEach((k) => assert.ok(more.scenes[k], k)); } };
  for (const f of fs.readdirSync(path.join(root, "scenes"))) { new Function("Show", "document", read(`scenes/${f}`))(Show, {}); assert.ok(read("index.html").includes(`scenes/${f}`), f); }
  assert.equal(seen.size, 89);
  assert.equal((show.match(/^\s+only: \{[^}]*signs/gm) || []).length, 1);
});

test("every way a word can land, and every scene a genre or vibe has odds for, exists", () => {
  const show = read("show.js"), files = ["show.js", "airs.js", ...fs.readdirSync(path.join(root, "styles")).map((f) => `styles/${f}`)].map(read).join("\n");
  const ways = /const ENTER = \{([\s\S]*?)\n  \};/.exec(show)[1].match(/^ {4}\w+/gm).map((s) => s.trim());
  for (const [, list] of files.matchAll(/hits: \[([^\]]*)\]/g)) for (const [, hit] of list.matchAll(/"(\w+)"/g)) assert.ok(ways.includes(hit), hit);
  const { styles, extras, more } = gather(), known = new Set([.../const SCENES = \{([^}]*)\}/.exec(show)[1].match(/\w+/g), ...fs.readdirSync(path.join(root, "scenes")).flatMap((f) => /return \{ scenes: \{([^}]*)\}/.exec(read(`scenes/${f}`))[1].match(/\w+/g)), ...[...styles, ...Object.values(extras), ...more].flatMap((s) => Object.keys(s.scenes))]);
  for (const [, list] of files.matchAll(/\b(?:odds|only): \{([^}]*)\}/g)) for (const [, name] of list.matchAll(/(\w+):/g)) assert.ok(known.has(name), name);
  for (const [, name] of /const LEANS = \{([^}]*)\}/.exec(show)[1].matchAll(/(\w+):/g)) assert.ok(known.has(name), name);
});
