// Plan the film with the real show registry and synthetic word times. No browser, account or network.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const L = require("../lyrics.js");
const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const ctx = vm.createContext({ Moves: { ACTS: {} }, document: { createElement: () => ({ getContext: () => ({}) }) } });
ctx.window = ctx;
vm.runInContext(read("show.js"), ctx, { filename: "show.js" });
const { Show } = ctx;
let style, dice;
const register = Show.tailor;
Show.tailor = (make) => register((kit) => { dice = kit.dice; style = make(kit); return style; });
vm.runInContext(read("songs/sweetest.js"), ctx, { filename: "songs/sweetest.js" });

test("Sweetest Pie is automatic for the single and stays out of the genre menu", () => {
  const artists = ["Megan Thee Stallion", "Dua Lipa"];
  for (const title of ["Sweetest Pie", "sweetest pie", "Sweetest Pie (with Dua Lipa)", "Sweetest Pie - Radio Edit"])
    assert.equal(Show.tailored(L.cleanTitle(title), artists)?.id, "sweetest");
  assert.ok(Show.isTailored("sweetest"));
  assert.ok(!Show.moods.some((m) => m.id === "sweetest"));
  assert.equal(Show.tailored("Sweetest Pie", ["Somebody Else"]), null);
  assert.equal(Show.tailored("Sweetest Pie", []), null);
  assert.equal(Show.tailored("Sweetest Pie", ["Megan Thee Stallion Tribute"]), null);
  for (const title of ["Pie", "Sweetest Pies", "The Sweetest Pie", "Sweetest Pie Crust"])
    assert.equal(Show.tailored(title, artists), null);
});

test("Sweetest Pie is registered once before playback and is part of the offline app", () => {
  const scripts = Array.from(read("index.html").matchAll(/<script\s+src="([^"]+)"/g), (m) => m[1]);
  const name = "songs/sweetest.js";
  assert.equal(scripts.filter((s) => s === name).length, 1);
  assert.ok(scripts.indexOf("show.js") < scripts.indexOf(name) && scripts.indexOf(name) < scripts.indexOf("app.js"));
  assert.ok(read("sw.js").includes('"' + name + '"'));
});

function line(id, start, text, step, extra) {
  const words = text.split(" ").map((word, i) => ({
    text: word, start: start + i * step, end: start + (i + 1) * step - 0.01, space: true,
  }));
  return { line: id, start, end: words.at(-1).end, text, label: text, words, ...extra };
}
const plan = (lines, duration, tall) => style.script({ lines, duration, tall, roll: dice(16) });
const transcript = (list) => Array.from(list).flatMap((l) => Array.from(l.words, (w) => [w.text, w.start, w.end, w.sung, w.over]));
function check(lines, duration, tall) {
  const expected = transcript(lines), shots = plan(lines, duration, tall);
  assert.deepEqual(transcript(shots), expected);
  for (const [i, s] of shots.entries()) {
    assert.equal(typeof style.scenes[s.scene], "function", s.scene);
    assert.ok(style.inks[s.way], "valid palette");
    assert.ok(s.from >= 0 && s.until > s.from && s.until <= duration + 1e-6, "positive shot duration");
    assert.ok(!i || s.from > shots[i - 1].from, "cuts in order for seeking");
    for (const w of s.words) assert.ok(s.from <= w.start && w.start < s.until, "shot covers " + w.text);
  }
  return shots;
}

test("Sweetest Pie keeps timed words and spelling through phrase splits, fast passages and chorus returns", () => {
  const hook = (id, t) => line(id, t, "Sweetest Pie", 0.58, { chorus: true, opens: true });
  const a = line(1, 7, "number one number two number three", 0.14);
  const b = line(1, 7.84, "number four number five", 0.14);
  a.label = b.label = a.text + " " + b.text;
  const lines = [hook(0, 4), a, b, line(2, 9.1, "low note", 0.95), hook(3, 17), line(4, 20, "turn the page", 0.33), hook(5, 23)];
  Object.assign(lines[3].words[0], { sung: "looow", over: 0.6 });
  for (const tall of [true, false]) {
    const shots = check(lines, 32, tall);
    assert.ok(shots.some((s) => s.words.length && s.drop), "clip picker can find a chorus");
    assert.ok(shots.some((s) => !s.words.length), "room for the instrumental");
    assert.deepEqual(shots, plan(lines, 32, tall), "repeatable after a seek or replan");
  }
});

test("Sweetest Pie handles an empty timeline and a rapid passage beginning at zero", () => {
  const fast = Array.from({ length: 18 }, (_, i) => line(i, i * 0.64, "silver copper gold bronze", 0.15));
  for (const tall of [false, true]) {
    check([], 24, tall);
    check(fast, 12, tall);
  }
});

test("the title still opens the pie when it straddles a line break", () => {
  const lines = [line(0, 0.3, "Sweetest", 0.6), line(1, 0.9, "Pie", 0.45)];
  for (const tall of [true, false]) {
    const shots = check(lines, 3.2, tall);
    const hit = shots.find((s) => s.scene === "bite");
    assert.ok(hit);
    assert.deepEqual(Array.from(hit.words, w => w.text), ["Sweetest", "Pie"]);
    assert.equal(hit.hit, 0.9);
  }
});

test("a quick line of rap gets a set to itself, and never the same one twice running", () => {
  const lines = Array.from({ length: 12 }, (_, i) => line(i, 1 + i * 2.2, "copper kettles rattle under seven silver spoons again", 0.22));
  for (const tall of [true, false]) {
    const names = check(lines, 30, tall).map((s) => s.scene), sets = names.filter((n) => ["road", "punch", "shove", "plate"].includes(n));
    assert.deepEqual([...new Set(sets)].sort(), ["plate", "punch", "road", "shove"]);
    names.forEach((n, i) => assert.ok(!i || !sets.includes(n) || n !== names[i - 1], n + " twice"));
  }
});

// A canvas that only takes notes: what's written on it, and whether every number it's given is one.
function paper() {
  const wrote = [], sound = { ok: true }, stop = { addColorStop: () => {} };
  const say = (args) => { for (const a of args) if (typeof a === "number" && !Number.isFinite(a)) sound.ok = false; };
  const g = new Proxy({ globalAlpha: 1 }, {
    get: (o, k) => {
      if (k in o) return o[k];
      if (k === "measureText") return (s) => ({ width: s.length * 52, actualBoundingBoxLeft: 1, actualBoundingBoxRight: s.length * 52, actualBoundingBoxAscent: 74, actualBoundingBoxDescent: 3 });
      if (k === "canvas") return { width: 390, height: 844 };
      return (...args) => { say(args); if (k === "fillText") wrote.push(args[0]); if (/^create/.test(k)) return stop; };
    },
    set: (o, k, v) => { say([v]); o[k] = v; return true; },
  });
  return { g, wrote, sound };
}

test("no word is on the screen before it's sung, and every one is there once it has been", () => {
  const made = ctx.document.createElement; ctx.document.createElement = () => ({ width: 0, height: 0, getContext: () => paper().g });
  try {
    const said = ["velvet", "kettles", "wander", "under", "copper", "lanterns", "humming"];
    const words = said.map((text, i) => ({ text, start: 1 + i * 0.4, end: 1.36 + i * 0.4, space: true }));
    for (const scene of Object.keys(style.scenes)) if (scene !== "still" && scene !== "shopsign") for (const [W, H] of [[390, 844], [844, 390]]) for (const slow of [false, true]) {
      const cast = words.map((w) => ({ ...w, ...(slow && { over: 0.3 }) })), shot = { from: 0.8, until: 5, scene, words: cast, hero: 5, hit: cast[5].start, side: 1, round: 0, entry: 0, seed: 1 };
      const paint = style.scenes[scene]({ W, H }, cast, { shot });
      const at = (t) => { const p = paper(); paint(p.g, t, t - shot.from); assert.ok(p.sound.ok, `${scene} at ${t}: a number that isn't one`); return p.wrote.map((s) => s.toLowerCase()); };
      for (const w of cast) {
        const early = at(w.start - 0.31), there = at(w.start + 0.33), whole = (list) => list.includes(w.text) || [...w.text].every((c) => list.includes(c));
        assert.ok(!early.includes(w.text), `${scene}: ${w.text} is early`);
        assert.ok(whole(there), `${scene}: ${w.text} is missing`);
      }
      // Seeking back shows the same thing again.
      assert.deepEqual(at(1.7), (at(4), at(1.7)));
    }
  } finally { ctx.document.createElement = made; }
});
