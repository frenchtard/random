// The whole show, minus the page and the drawing: what gets planned for a song, and when its words are asked for.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8"), files = [...read("index.html").matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((f) => f !== "app.js");

function board(said = []) {
  const slope = () => ({ addColorStop() {} });
  const g = new Proxy({ fillText: (s) => said.push(s), measureText: (s) => ({ width: s.length * 100, actualBoundingBoxLeft: 0, actualBoundingBoxRight: s.length * 100, actualBoundingBoxAscent: 140, actualBoundingBoxDescent: 20 }), createLinearGradient: slope, createRadialGradient: slope, createPattern: () => ({}),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) }, { get: (o, k) => (k in o ? o[k] : () => {}) });
  return (g.canvas = { width: 1, height: 1, getContext: (kind) => (kind === "2d" ? g : null) });
}
/** A page with the show on it. `edit` may change a file on its way in. */
function page({ films = false, encore = false, w = 405, h = 720, edit = (f, code) => code, extra = {} } = {}) {
  const env = { console, performance, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, innerWidth: w, innerHeight: h, devicePixelRatio: 1, document: { createElement: () => board(), fonts: Object.assign(new Set(), { check: () => true }) }, FontFace: class { async load() { return this; } }, Path2D: class { moveTo() {} lineTo() {} quadraticCurveTo() {} bezierCurveTo() {} ellipse() {} closePath() {} rect() {} arc() {} }, requestIdleCallback() {} };
  Object.assign(env, extra); env.window = env; vm.createContext(env);
  for (const f of files) if (films || !f.startsWith("songs/")) vm.runInContext(edit(f, f === "show.js" ? read(f).replace("window.Show = {", "window.inside = { suits, direct, MOODS }; window.Show = {") : read(f)), env, { filename: f });
  if (encore) env.Encore.on = true;
  return env;
}
const line = (text, start, each = 0.36) => { const words = text.split(" ").map((t, j) => ({ text: t, start: start + j * each, end: start + (j + 1) * each, space: true })); return { text, words, start, end: words.at(-1).end }; };
function plan(env, mood, texts, { key = "test0", gap = 3, look = 0 } = {}) {
  const show = env.Show.create(board()), lines = texts.map((t, i) => line(t, 1 + i * gap));
  show.load({ key, look, title: "Sequence", artists: ["Tester"], duration: lines.at(-1).end + 2, mood, style: null, lines });
  return [...show.shots];
}
const often = (n, block) => Array.from({ length: n }, () => block).flat();

test("a line that comes back without its second voice doesn't get the duet back", () => {
  const env = page();
  for (const key of ["test0", "b", "c"]) for (const s of plan(env, "pop", often(5, ["Ping (pong) time", "Square", "Ping pong time", "Twelve"]), { key })) if (s.scene === "reply") assert.ok(s.words.some((w) => w.back) && s.words.some((w) => !w.back), s.label);
});

test("a thing is drawn twice at most, however often its line comes round", () => {
  const env = page();
  for (const mood of ["haze", "pop", "hush"]) { const n = plan(env, mood, often(5, ["coffee", "sample", "Never the same", "Nineteen forty seven"])).filter((s) => s.scene === "emblem" && s.label === "coffee").length; assert.ok(n <= 2, `${mood}: ${n}`); }
});

test("every song in a genre shows that genre's own scene", () => {
  const env = page(), song = often(3, ["Walking down the river road", "Nothing ever stays the same", "Counting every passing car", "Leave a little light for me", "Somebody told me yesterday", "All the numbers on the wall", "Over and over again"]);
  for (const [id, m] of Object.entries(env.inside.MOODS)) if (m.star) for (let i = 0; i < 24; i++) {
    const key = `song ${i}`;
    const shots = plan(env, id, song, { key }), fits = shots.some((s) => s.words.length > 1 && s.scene === m.star);
    assert.ok(fits, `${id} never shows ${m.star} (${key})`);
  }
});

test("a rhyme keeps its colour for as long as the wall of bars stands", () => {
  const env = page(), rap = ["sign mine line", "might light bright", "stone phone tone", "heat beat seat", "town brown clown", "night flight light", "north work fork", "bread head thread", "chain rain pain", "floor store more", "king ring wing", "wheel steel peel"];
  const walls = plan(env, "street", rap, { gap: 1.35 }).filter((s) => s.scene === "bars"); let kept = 0;
  walls.forEach((s, i) => {
    assert.equal(new Set(s.words.map((w) => s.slots.get(w.rhyme))).size, new Set(s.words.map((w) => w.rhyme)).size);
    if (s.wall < 2) return;
    // The last three lines are the ones you can still read.
    const near = new Set(s.prior.slice(-3).flat().map((w) => w.rhyme)); for (const [f, c] of walls[i - 1].slots) if (near.has(f)) { assert.equal(s.slots.get(f), c); kept++; }
    const now = new Set(s.words.map((w) => w.rhyme)); for (const f of near) if (!now.has(f)) for (const x of now) assert.notEqual(s.slots.get(f), s.slots.get(x), "neighbours differ");
  });
  assert.ok(kept > 4);
});

test("what Remix learns about a scene counts in every genre, once", () => {
  const env = page(), { Mind } = env, l = { ...line("Pencil paper teapot kettle", 0, 0.5), energy: 0.5 };
  for (const [genre, scene] of [["pop", "water"], ["haze", "water"], ["hush", "water"], ["silk", "lens"], ["indie", "film"], ["jazz", "sleeve"], ["pop", "panels"]]) {
    const at = Mind.about({ genre }), taste = Mind.open(null), odds = () => env.inside.suits(l, { ...env.inside.MOODS[genre], at, taste }, true).odds[scene], before = odds();
    for (let n = 0; n < 8; n++) Mind.learn(taste, `scene:${scene}`, at, -0.25);
    assert.ok(Math.abs(odds() / before - Mind.taste(taste, `scene:${scene}`, at)) < 1e-6, `${genre} ${scene}`);
  }
});

test("a neon sign hung upright lights its letters when a level one does", () => {
  const times = (w, h) => {
    const env = page({ w, h, edit: (f, code) => (f === "scenes/places.js" ? "" : code) }), seen = []; let scenes, kit; const share = env.Show.share;
    env.Show.share = (make) => share((k) => { kit = k; const made = make({ ...k, face: () => "anton", draw: (g, cut) => cut.parts.forEach((p) => seen.length < 6 && seen.push([p.s.toLowerCase(), +p.t.toFixed(3)])) }); scenes = made.scenes; return made; });
    vm.runInContext(read("scenes/places.js"), env);
    scenes.signs({ W: w, H: h, roll: kit.dice(615), lean: 0, mood: { spot: [40] }, way: { a: "#ffcb40", b: "#ce64ee", ground: "#160c12", hero: "#fefefe" } }, [{ text: "signal", start: 1, end: 3.4, over: 1.6, space: true }, { text: "echo", start: 3.4, end: 4.4, over: 0, space: true }]);
    return seen;
  };
  const want = [..."signal"].map((s, i) => [s, +(1 + i * 0.32).toFixed(2)]);
  assert.deepEqual(times(844, 390), want); assert.deepEqual(times(390, 844), want);
});

test("Louise hears out the last word before the credits, and drops them if there's no time", () => {
  const texts = ["Aqua sample", "Repeated pair", "Blue sample", "Orange sample", "Repeated pair", "Copper", "Violet", "Last"], lines = texts.map((t, i) => line(t, [1, 4, 7, 10, 13, 16, 19, 23][i]));
  for (const duration of [25, 35]) {
    const said = [], env = page({ edit: (f, code) => code }), tailor = env.Show.tailor; let style;
    env.Show.tailor = (make) => tailor((kit) => (style = make({ ...kit, fit: (q) => ({ cut: q[0].text }), setType: (q) => q, draw: (g, s) => said.push(s), place() {}, plate() {} })));
    vm.runInContext(read("songs/louise.js"), env);
    const shot = env.inside.direct({ title: "Louise", artists: ["TV Girl"], lines, duration }, 7, false, style, true, null).findLast((s) => s.from <= 23); assert.equal(shot.scene, "leaving");
    const act = style.scenes.leaving({ W: 390, H: 844, cast: { loud: ["anton"] } }, shot.words, { shot, until: shot.until }), g = board(said).getContext("2d"), at = (t) => { said.length = 0; act(g, t, t - shot.from); return said.join(" "); };
    for (let t = 23; t < 24; t += 0.1) assert.match(at(t), /Last/);
    assert.equal(/FIN/.test(at(duration - 0.5)), duration > 30);
  }
});

test("Until I Drown and Virtual Insanity show your spelling, and don't stretch words by themselves", () => {
  const said = [], env = page({ films: true }), { Trail, inside } = env, l = { ...line("Color", 1, 1.6) }, g = board(said).getContext("2d");
  for (const id of ["drown", "insanity"]) for (const [edits, want] of [[{}, "COLOR"], [{ [Trail.keyOf(l, 0)]: "Colour" }, "COLOUR"]]) {
    const film = inside.MOODS[id], shot = inside.direct({ title: film.name, lines: Trail.sing([l], { auto: true, edits }), duration: 4 }, 7, false, film, true, null).find((s) => s.words.length);
    said.length = 0; film.scenes[shot.scene]({ W: 390, H: 844 }, shot.words, { shot, until: shot.until, from: shot.from })(g, 2.4, 2.4 - shot.from); assert.ok(said.includes(want), `${id}: ${said}`);
  }
});

test("lightning goes by Flash harder, and stays out of clips", () => {
  for (const [bold, film, want] of [[false, null, 0], [true, { w: 405, h: 720, sharp: true }, 0], [true, null, 1]]) {
    const flashes = []; let screen, style; const env = page(), tailor = env.Show.tailor;
    env.gl = { c: {}, at: { more: "more" }, l: new Proxy({ uniform4f: (k, glow, flash) => k === "more" && flashes.push(flash) }, { get: (o, k) => o[k] || (() => {}) }) }; env.performance = { now: () => 30 };
    env.Show.tailor = (make) => tailor((kit) => { screen = kit.screen; return (style = make(kit)); });
    const code = read("songs/drown.js"); assert.ok(code.includes("function machine() {")); vm.runInContext(code.replace("function machine() {", "function machine() { G = window.gl; return true;"), env);
    Object.assign(screen, { h: 720, bold, film });
    for (const scene of ["overload", "wreck"]) { flashes.length = 0; const paint = style.scenes[scene]({ W: 405, H: 720, mood: {} }, scene === "wreck" ? [] : [{ text: "overload", start: 0.1, end: 3 }], { shot: { from: 0, until: 6, kind: "storm", debris: ["TEST"] }, until: 6, from: 0 }); for (let i = 0; i < 180; i++) paint(board().getContext("2d"), i / 30, i / 30); assert.equal(flashes.length, 180); assert.equal(flashes.some((x) => x > 0), Boolean(want), `${scene}, ${bold}, ${Boolean(film)}`); }
  }
});

test("a song's returning word gets its own scenes, and the colour behind the last one stays for the rest of the song", () => {
  const env = page(), texts = ["Hold the lantern", "Green paint outside", "Seven buttons lost", "Counting dinner plates", "Hold the lantern", "Nobody closed drawers", "Copper kettle boiling", "Paper hats together", "Hold the lantern", "Chairs along walls", "Another spoon falling", "Yellow doors again"];
  for (const mood of ["pop", "indie", "neon", "silk", "hush"]) {
    const shots = plan(env, mood, texts, { gap: 4 }), marks = shots.filter((s) => s.scene === "trace"); assert.equal(marks.length, 3, mood);
    marks.forEach((s, k) => { assert.equal(s.trace.k, k); assert.equal(s.words[s.trace.i].text, s.trace.story.text); assert.equal(s.trace.last, k === 2); });
    const after = shots.slice(shots.indexOf(marks[2]) + 1); assert.ok(after.length); assert.equal(new Set(after.map((s) => s.way)).size, 1, `${mood} stays there`); assert.notEqual(after[0].way, marks[2].way);
  }
});

test("films made for one song never get a mark", () => {
  const env = page({ films: true }); env.Image = class { decode() { return Promise.resolve(); } }; env.fetch = async () => { throw new Error("offline"); }; const made = Object.entries(env.inside.MOODS).filter(([, m]) => typeof m.match === "function"); let n = 0;
  const texts = often(4, ["Hold the lantern", "Green paint outside", "Seven buttons lost", "Counting dinner plates"]);
  for (const [id] of made) { n++; assert.ok(plan(env, id, texts, { gap: 4 }).every((s) => !s.trace && !s.changed && !s.vacant && !s.pair), id); }
  assert.ok(n > 0);
});

test("every mark paints, at every age, in every way it can be made", () => {
  const texts = often(4, ["Hold the lantern higher", "Green paint outside", "Seven buttons lost", "Counting dinner plates"]);
  for (const made of ["paper", "glass", "light"]) for (const [w, h] of [[405, 720], [720, 405]]) {
    const env = page({ w, h }); env.Traces.material = () => made;
    const show = env.Show.create(board()), lines = texts.map((t, i) => line(t, 1 + i * 4)); show.load({ key: "m", look: 0, title: "Lantern", artists: ["Tester"], duration: lines.at(-1).end + 6, mood: "pop", style: null, lines });
    const marks = show.shots.filter((s) => s.trace); assert.ok(marks.length >= 3);
    for (const s of show.shots) for (const d of [0.05, 0.6, 1.5, 3]) show.paint(s.from + d);
  }
});

// A song with a line that changes, two long silences and a chorus, sung at the times given.
const HALL = [["Paint the hallway green", 6], ["Nobody counted trains", 10], ["I left the kettle singing", 14], ["I left the window singing", 18], ["Numbers on the wall", 22], ["Somebody moved the furniture", 26], ["Yellow paper on the floor", 42], ["Take the stairs again", 46], ["Put the ladder by the station", 50], ["Open up the garden now", 64], ["Under every single light", 68]];
function sung(env, mood, song = HALL, more = {}) { const show = env.Show.create(board()), lines = song.map(([t, at]) => line(t, at, 0.45)); show.load({ key: "hall", look: 0, title: "Hallway", artists: ["Tester"], duration: lines.at(-1).end + 8, mood, style: null, lines, ...more }); return show; }

test("a line that comes back changed keeps its old word until the new one's sung", () => {
  const env = page();
  for (const mood of ["indie", "hush", "neon"]) {
    const s = sung(env, mood).shots.find((s) => s.scene === "carbon"); assert.ok(s, mood);
    assert.deepEqual([s.words[s.changed.i].text, s.changed.n, [...s.changed.old]], ["window", 1, ["kettle"]]); assert.equal(s.changed.made, { indie: "ink", hush: "foil", neon: "glow" }[mood]);
  }
});

test("the last word before a silence leaves its place, and the next line moves in without a cut", () => {
  const env = page(), shots = [...sung(env, "indie").shots], k = shots.findIndex((s) => s.scene === "vacancy"); assert.ok(k > 0);
  const [gone, next] = [shots[k], shots[k + 1]]; assert.equal(gone.words.length, 0); assert.ok(shots[k - 1].words.some((w) => w.text === gone.vacant.text));
  assert.equal(next.scene, "vacancy"); assert.equal(next.vacant.text, gone.vacant.text); assert.equal(next.wipe, "cut"); assert.equal(next.way, gone.way); assert.equal(next.vacant.face, gone.vacant.face); assert.ok(next.words[next.vacant.i]);
});

const RETURNS = often(3, ["Leave the lantern burning", "Until morning finds us", "Green paint outside", "Seven buttons lost", "Counting dinner plates"]).map((t, i) => [t, 6 + i * 5]);
test("two vibes at once get their own set piece, unless you've said what the song feels like", () => {
  const env = page(); env.Traces.plan = () => null;
  const of = (more) => [...sung(env, "pop", RETURNS, more).shots].filter((s) => s.pair), both = { vibe: "sad", fit: { sad: 0.45, tender: 0.3 } };
  const goes = of(both); assert.ok(goes.length >= 2); goes.forEach((s, k) => { assert.equal(s.scene, "bleached"); assert.equal(s.pair.k, k); assert.equal(s.pair.lead, "sad"); assert.equal(Boolean(s.pair.was), k > 0); });
  assert.equal(of({ ...both, feel: "sad" }).length, 0); assert.equal(of({ vibe: "sad", fit: { sad: 0.8, tender: 0.1 } }).length, 0);
});

test("changed lines, empty places and pairs paint at every moment, upright and sideways", () => {
  for (const [w, h] of [[405, 720], [720, 405]]) {
    const env = page({ w, h });
    for (const [sheet, gap] of [["ink", "wall"], ["foil", "cloth"], ["glow", "tube"]]) { env.Traces.sheet = () => sheet; env.Traces.gapIn = () => gap; const show = sung(env, "pop"); for (const s of show.shots) if (s.changed || s.vacant) for (const d of [0.05, 0.5, 1.2, 2.5, 6]) show.paint(s.from + d); }
    env.Traces.plan = () => null; const seen = new Set();
    for (const id of Object.keys(env.Traces.PAIRS)) { const [a, b] = id.split("+"); for (const [x, y] of [[a, b], [b, a]]) { const show = sung(env, "pop", RETURNS, { vibe: x, fit: { [x]: 0.45, [y]: 0.3 } }); for (const s of show.shots) if (s.pair) { seen.add(s.scene); for (const d of [0.05, 0.5, 1.2, 2.5, 4]) show.paint(s.from + d); } } }
    assert.equal(seen.size, 7);
  }
});

const DIARY = (x) => [["Green paint", 1], ["Copper spoon", 4], [x, 14], ["Violet ink", 18], ["Open furnace", 22], [x, 26], ["Candy cane", 30], ["Station master", 34], [x, 38]];
test("a word a narrow phone breaks in two never becomes the mark, and turning the phone doesn't change which one is", () => {
  const marks = (w, h, x) => [...sung(page({ w, h }), "pop", DIARY(x)).shots].filter((s) => s.trace).map((s) => s.trace.text || s.trace.story.text);
  assert.ok([...sung(page(), "pop", DIARY("misunderstanding")).shots].some((s) => s.words.some((w) => w.part)), "it is broken in two");
  for (const x of ["misunderstanding", "lantern"]) assert.deepEqual(marks(405, 720, x), marks(720, 405, x), x);
  assert.ok(!marks(405, 720, "misunderstanding").some((t) => "misunderstanding".includes(t.toLowerCase()))); assert.equal(marks(405, 720, "lantern").length, 3);
});

test("a silence before the word's first been sung doesn't give it away, and one after it does recall it", () => {
  const env = page(), relics = (song) => [...sung(env, "pop", song).shots].filter((s) => s.scene === "relic");
  assert.equal(relics(DIARY("lantern")).length, 0);
  const later = relics([...DIARY("lantern").slice(0, 6), ["Candy cane", 36], ["Station master", 40], ["lantern", 44]]); assert.equal(later.length, 1); assert.ok(later[0].from > 26); assert.equal(later[0].trace.text, "lantern"); assert.equal(later[0].trace.k, 1);
});

test("every typeface asked for has a name", () => {
  const env = page(), asked = []; env.FontFace = class { constructor(name, url) { asked.push(`${name} ${url}`); } async load() { return this; } };
  sung(env, "pop", DIARY("lantern")); sung(env, "indie"); env.Traces.plan = () => null; sung(env, "pop", RETURNS, { vibe: "sad", fit: { sad: 0.45, tender: 0.3 } });
  assert.ok(asked.length > 5); assert.deepEqual(asked.filter((a) => /undefined|null/.test(a)), []);
});

test("Superficiel without timings tells its story once, however long the song is", () => {
  const env = page({ films: true }); env.Image = class { decode() { return Promise.resolve(); } }; env.fetch = async () => { throw new Error("offline"); };
  for (const duration of [4, 9, 20, 27, 30, 34, 40, 92, 176.6, 180, 300]) {
    const shots = [...sung(env, "superficiel", [["x", 1]], { lines: [], duration }).shots], cues = shots.map((s) => s.cue), once = ["corner", "peel", "rig", "monitor"].map((c) => cues.filter((x) => x === c).length);
    assert.ok(cues.length && cues.every(Boolean), `${duration}`); assert.ok(once.every((n) => n < 2), `${duration}: ${cues}`); assert.equal(shots.at(-1).next, undefined); assert.equal(shots.at(-1).until, duration, "ends with the song");
    if (duration >= 27) { assert.equal(cues.at(-1), "monitor"); const at = ["peel", "side", "rig", "monitor"].map((c) => cues.indexOf(c)); assert.ok(at.every((x, i) => x > (i ? at[i - 1] : -1)), `${duration}: ${cues}`); assert.ok(duration - shots.at(-1).from >= 3.5); }
  }
});

test("what a silence or a pair looks back on is always a whole word, whichever way the phone's held", () => {
  const X = "misunderstanding", early = DIARY(X).map(([t, at], i) => [t, i === 2 ? 7 : at]), pairs = (first) => [[first, 6], ...["green paint", "copper spoon", "violet ink", "open furnace", "candy cane", "station master", "yellow door", "paper hats"].map((t, i) => [t, 10 + i * 4])], places = [];
  for (const [w, h] of [[405, 720], [720, 405]]) {
    const env = page({ w, h }), shots = [...sung(env, "pop", early).shots], relic = shots.find((s) => s.scene === "relic"); assert.equal(relic.trace.text, X);
    for (const s of shots) if (s.motif) assert.ok(!X.includes(s.motif) || s.motif === X, s.motif);
    env.Traces.plan = () => null; const goes = (first) => [...sung(env, "pop", pairs(first), { vibe: "dark", fit: { dark: 0.45, fierce: 0.3 } }).shots].filter((s) => s.pair), gone = goes(`the ${X}`); assert.ok(gone.length > 1); assert.equal(gone[1].pair.was, X);
    places.push(goes(X).map((s) => `${s.pair.line} ${s.pair.was}`)); // on its own it's one word, too few for a pair to share
  }
  assert.ok(places[0].length > 1); assert.deepEqual(places[0], places[1]);
});

test("the crowd spells a line's word the way the listener corrected it, and only when that's what was sung before", () => {
  const T = require("../trail.js"), env = page(), texts = ["Brass lantern", "New places", "Brass lantern!", "Old numbers"], spelt = []; let scenes, kit; const share = env.Show.share;
  env.Show.share = (make) => share((k) => { kit = k; const made = make({ ...k, setType: (words, ...rest) => { if (words[0].text.includes("\u200a") || words[0].start === 0) spelt.push(words[0].text.replace(/\u200a/g, "")); return k.setType(words, ...rest); } }); scenes = made.scenes; return made; });
  vm.runInContext(read("scenes/returns.js").replaceAll("arena", "hall").replaceAll("downpour", "pour"), env);
  env.inside.MOODS.pop.choose = () => "arena";
  const run = (edits) => {
    const lines = T.sing(texts.map((t, i) => ({ ...line(t, 1 + i * 3, 0.4), end: 3 + i * 3 })).map((l) => ({ ...l, words: l.words.map((w, k) => (k ? { ...w, end: l.end } : w)) })), { auto: false, edits: Object.fromEntries(edits.map(([i, k, w]) => [T.keyOf({ text: texts[i] }, k), w])) }), show = env.Show.create(board());
    show.load({ key: "test0", look: 0, title: "Sequence", artists: ["Tester"], duration: 14, mood: "pop", style: null, lines }); const shots = [...show.shots].filter((s) => s.scene === "arena" && s.words.length), third = shots.find((s) => s.words.some((w) => w.start >= 7 && w.start < 9));
    assert.ok(third, shots.map((s) => s.label).join()); spelt.length = 0; scenes.hall({ W: 390, H: 844, roll: kit.dice(6), lean: 0, mood: { ...env.inside.MOODS.pop }, cast: { loud: ["anton"], voice: "anton", odd: "anton" }, way: { a: "#ffcb40", b: "#ce64ee", ground: "#160c12", hero: "#fefefe" } }, third.words, { shot: { visits: 1 } });
    return [third.visits, spelt.at(-1)];
  };
  assert.deepEqual(run([]), [1, "LANTERN"]);
  assert.deepEqual(run([[2, 1, "beacon!"]]), [0, "BEACON"], "a word nobody has sung yet");
  assert.deepEqual(run([[0, 1, "beacon"], [2, 1, "beacon!"]]), [1, "BEACON"], "corrected both times");
  assert.deepEqual(run([[2, 1, "lanteeeern!"]]), [1, "LANTERN"], "only drawn out");
});

test("a typeface keeps the letters it can draw, however they're stored, and asks again after a failed download", async () => {
  const env = page({ edit: (f, code) => (f === "show.js" ? code.replace("window.inside = {", "window.inside = { setType, loadFace, solo, dice, roomFor, fit, ") : code) }), { setType } = env.inside, w = (text) => [{ text, start: 1, end: 1.6, space: true }];
  const set = (text, face = "anton", shout = true) => { const c = setType(w(text), face, shout).cuts[0]; return [/plain|Anybody"?,? "Hira/.test(c.font.split("px ")[1].slice(0, 22)) ? "plain" : face, c.text]; };
  assert.deepEqual(set("c\u0153ur"), ["anton", "C\u0152UR"]);
  assert.deepEqual(set("l\u2019e\u0301te\u0301"), set("l\u2019\u00e9t\u00e9"));
  assert.deepEqual(set("c\u0153ur", "italiana", false), ["plain", "c\u0153ur"], "this one has no \u0153");
  assert.deepEqual(set("\u0141\u00f3d\u017a"), ["plain", "\u0141\u00d3D\u0179"], "still in capitals");
  let tries = 0; env.FontFace = class { async load() { if (++tries === 1) throw Error("offline"); return this; } }; const had = env.document.fonts.size;
  await env.inside.loadFace("test-face", "x"); await env.inside.loadFace("test-face", "x"); await env.inside.loadFace("test-face", "x");
  assert.deepEqual([tries, env.document.fonts.size - had], [2, 1]);
});

test("a word stays on screen while it acts, however far its move goes", () => {
  const env = page({ edit: (f, code) => (f === "show.js" ? code.replace("window.inside = {", "window.inside = { setType, roomFor, fit, ") : code) }), { setType, fit, roomFor } = env.inside;
  for (const act of Object.keys(env.Moves.ACTS)) for (const [W, H] of [[390, 844], [844, 390]]) {
    const f = fit(setType([{ text: "louder", act, gusto: 1, level: 0.5, start: 1, end: 3, space: true }], "anton", true), W * 0.8, H * 0.44, 1.7), room = roomFor(f, W, H);
    assert.ok(room >= 0.5 && room <= 1, `${act}: ${room}`);
    if (act === "grow") assert.ok(f.w * room * 1.6 < W, `grow: ${room}`);
  }
});

test("a song that changes colour as it goes doesn't pile up finished pictures", () => {
  const env = page({ w: 390, h: 844 }), show = env.Show.create(board()), lines = Array.from({ length: 24 }, (_, i) => line("Red", 1 + 3 * i, 1.8));
  show.load({ key: "trial", title: "Red", artists: ["Tester"], duration: 73, lines, mood: "pop", style: null });
  for (const l of lines) { show.paint(l.start + 1); assert.ok(show.shots.filter((s) => s.paint || (s.dyed && s.dyed.paint)).length <= 5); }
  assert.ok(show.shots.some((s) => s.dyed));
});

test("the Swiss poster's clock tells the time with motion reduced too, and no look lists the lyrics behind the words", () => {
  const env = page({ w: 390, h: 844 }), song = (style) => ({ key: "trial", title: "Morning", artists: ["Tester"], duration: 45, mood: style === "swiss" ? "pop" : "neon", style, lines: ["Pink", "Spring", "Always", "Quiet", "Next"].map((t, i) => line(t, 1 + i * 3, 1)) });
  for (const calm of [false, true]) { const said = [], show = env.Show.create(board(said)); show.setCalm(calm); show.load(song("swiss")); for (const t of [2, 7, 13]) { said.length = 0; show.paint(t); assert.ok(said.includes(`0:${String(t).padStart(2, "0")}`), `${calm} ${t}`); } }
  const said = [], g = board(said).getContext("2d"); env.Show.looks.phosphor.backdrop(g, { W: 390, H: 844, way: { ground: "#111111", a: "#ff3f49", b: "#777777", hero: "#ffffff" }, phase: 0.5, words: [{ text: "Later", start: 5, end: 6 }] }, 1, 0, 0.4);
  assert.ok(said.length > 10 && said.every((s) => /^[\d ]+$/.test(s)));
});

/* ---------- The listener's own spelling, and times nobody measured ---------- */
test("a corrected word is the one that joins two lines, and the one that's drawn", () => {
  const T = require("../trail.js"), said = [], env = page({ w: 405, h: 720, edit: (f, code) => (f === "show.js" ? code.replace("window.inside = {", "window.inside = { setType, ") : code) }), texts = ["Walk me to the harbour", "Harbour lights are on", "Nobody closed the drawer", "Seven buttons on a coat"];
  const run = (edits) => {
    said.length = 0; const lines = T.sing(texts.map((t, i) => line(t, 1 + i * 3)), { auto: false, edits: Object.fromEntries(edits.map(([i, k, w]) => [T.keyOf({ text: texts[i] }, k), w])) }), show = env.Show.create(board(said));
    show.load({ key: "test0", look: 0, title: "Sequence", artists: ["Tester"], duration: 14, mood: "pop", style: null, lines });
    const pins = [...show.shots].filter((s) => s.scene === "hinge"); for (const s of pins) for (let t = s.from + 0.02; t < s.from + 2.4; t += 0.1) show.paint(t); return [pins.length, said.join("")];
  };
  assert.equal(run([])[0], 2);
  assert.equal(run([[1, 0, "Harbor"]])[0], 0, "two different words now");
  const [n, drawn] = run([[0, 4, "harbor"], [1, 0, "Harbor"]]); assert.equal(n, 2); assert.match(drawn, /HARBOR/); assert.doesNotMatch(drawn, /HARBOUR/);
});

test("a song carried from first line to last cuts the listener's spelling into the paper", () => {
  const T = require("../trail.js"), env = page(), texts = ["parcel", "ladder", "copper", "garden", "window", "kettle", "button", "drawer", "platform", "salt", "clock", "finger"], lines = texts.map((t, i) => line(t, 1 + i * 6, 0.8));
  const show = env.Show.create(board()), sung = T.sing(lines, { auto: false, edits: { [T.keyOf({ text: "parcel" }, 0)]: "package" } });
  show.load({ key: "test0", look: 0, title: "Sequence", artists: ["Tester"], duration: 72, mood: "pop", style: null, lines: sung });
  const first = [...show.shots].find((s) => s.scene === "trace"); assert.equal(first.trace.story.story, "journey"); assert.equal(first.trace.story.moments[0].text, "package");
  // What's asked of the lettering, on a cold seek.
  const set = [], cold = page({ edit: (f, code) => (f === "scenes/traces.js" ? code.replace("Show.share((kit) => {", "Show.share((given) => { const kit = { ...given, setType: (ws, ...rest) => { window.asked.push(...ws.map((w) => given.says(w))); return given.setType(ws, ...rest); } };") : code) }); cold.asked = set;
  const again = cold.Show.create(board()); again.load({ key: "test0", look: 0, title: "Sequence", artists: ["Tester"], duration: 72, mood: "pop", style: null, lines: sung }); set.length = 0; again.paint(1.33);
  assert.ok(set.includes("package"), set.join()); assert.ok(!set.includes("parcel"), set.join());
});

test("a held word only counts as held when somebody timed it", () => {
  const env = page(), L = env.Lyrics, starts = [{ start: 1, text: "I am in a hurry" }, { start: 4, text: "just now" }], guessed = L.buildTimeline(starts, 9);
  assert.ok(guessed[0].guess); const shots = (lines) => { const out = []; for (const key of ["test0", "b", "c", "d", "e", "f"]) { const show = env.Show.create(board()); show.load({ key, look: 0, title: "Sequence", artists: ["Tester"], duration: 9, mood: "pop", style: null, lines }); out.push(...show.shots); } return out; };
  const own = guessed.map(({ guess, room, ...l }) => l), a = shots(guessed), b = shots(own);
  assert.equal(a.filter((s) => s.scene === "windup").length, 0); assert.ok(b.some((s) => s.scene === "windup"), "the same times, measured");
  assert.ok(a.filter((s) => s.words.length).every((s) => s.words.every((w) => w.loose) || !s.words.some((w) => w.text === "hurry")));
});

test("rapid lines keep their active word even when two crossfades would overlap", () => {
  const env = page(), seen = [];
  env.Show.share(() => ({ scenes: { probe: (_, words) => () => seen.push(words[0].text) }, odds: {}, busy: [] }));
  const lines = ["Mercury", "Venus", "Earth", "Mars", "Saturn"].map((text, i) => line(text, 1 + i * 0.2, 0.2));
  for (const mood of ["haze", "hush", "silk", "pop", "street"]) {
    const show = env.Show.create(board());
    show.load({ title: "Solar", artists: ["Atlas"], key: "orbits", style: null, mood, lines, duration: 3 });
    for (const shot of show.shots) shot.scene = "probe";
    for (const l of [...lines, lines[1]]) {
      seen.length = 0;
      show.paint(l.start + 0.05);
      assert.deepEqual(seen, [l.text], mood + " should hold " + l.text);
    }
  }
});

test("rapid lines keep their active word with reduced motion too, played or sought", () => {
  const said = [], env = page(), names = ["Mercury", "Venus", "Earth", "Mars", "Saturn"], lines = names.map((text, i) => line(text, 1 + i * 0.2, 0.2));
  for (const { id: mood } of env.Show.moods) {
    const show = env.Show.create(board(said));
    show.load({ title: "Solar", artists: ["Atlas"], key: "orbits", style: null, mood, lines, duration: 3 }); show.setCalm(true);
    for (const [t, i] of [[1.05, 0], [1.19, 0], [1.25, 1], [1.39, 1], [1.45, 2], [1.85, 4], [1.05, 0], [1.25, 1]]) {
      said.length = 0;
      const back = show.paint(t), text = said.join("").toLowerCase(), at = `${mood} at ${t} s`;
      assert.ok(text.includes(names[i].toLowerCase()), `${at} should draw ${names[i]}, drew ${text}`);
      for (const other of names) if (other !== names[i]) assert.ok(!text.includes(other.toLowerCase()), `${at} also drew ${other}`);
      assert.equal(show.now.words[0].text, names[i], at); assert.equal(back, names[i], at);
    }
  }
});

test("a beat can move a cut into silence but never onto the preceding syllable", () => {
  const env = page(), show = env.Show.create(board());
  const lines = [line("Mercury", 1, 1.02), line("Venus", 2.1, 0.65), line("Earth", 3.2, 0.6)];
  const beat = { at: 0, period: 0.5, ok: [[0, 5]] };
  show.load({ title: "Solar", artists: ["Atlas"], key: "orbits", style: null, mood: "pop", lines, duration: 4, beat });
  const [, second, third] = show.shots;
  assert.ok(second.from >= lines[0].end && second.from <= lines[1].start, "2.0 s is still occupied");
  assert.equal(third.from, 3, "the next beat is clear");
});

test("the scene and label follow the displayed word through a very short gap", () => {
  const env = page(), show = env.Show.create(board());
  const lines = [line("Mercury", 1, .98), line("Venus", 2, .5)];
  show.load({ title: "Solar", artists: ["Atlas"], key: "orbits", style: null, mood: "pop", lines, duration: 3 });
  const [a, b] = show.shots;
  b.wipe = "iris";
  assert.equal(show.paint(1.99), a.label);
  assert.equal(show.now, a);
  assert.equal(show.paint(2), b.label);
  assert.equal(show.now, b);
});

test("ordinary performances use the shared poses, films and reduced motion skip them", () => {
  const env = page({ films: true }), show = env.Show.create(board());
  const lines = [line("Home", 1, .8), line("Velvet", 2, .5)];
  const song = { title: "Studio", artists: ["Atlas"], key: "checks", mood: "pop", style: null, duration: 3, lines };
  let poses = 0;
  const fn = env.Effects.pose;
  env.Effects.pose = (...args) => { poses++; return fn(...args); };
  show.load(song);
  show.shots[0].scene = "crowd";
  show.paint(1.06);
  assert.ok(poses > 0);
  poses = 0;
  show.setCalm(true);
  show.paint(1.06);
  assert.equal(poses, 0);
  show.setCalm(false);
  show.load({ ...song, mood: "sweetest", title: "Sweetest Pie", artists: ["Dua Lipa"] });
  show.paint(1.06);
  assert.equal(poses, 0);
});

test("a hook that comes back to the torn paper finds how often it has been there, in the listener's spelling", () => {
  const env = page({ edit: (f, code) => (f === "show.js" ? code.replace("window.inside = {", "window.inside = { SCENES, setType, tallest, ") : code) }), T = require("../trail.js"), texts = ["Open the window", "Seven grey boxes", "Open the window", "Nobody counted them", "Open the window"];
  env.inside.MOODS.pop.choose = () => "slam";
  const run = (edits = {}) => { const show = env.Show.create(board()); show.load({ key: "test0", look: 0, title: "Sequence", artists: ["Tester"], duration: 17, mood: "pop", style: null, lines: T.sing(texts.map((t, i) => line(t, 1 + i * 3)), { auto: false, edits }) }); return [...show.shots].filter((s) => s.scene === "slam" && s.words.length === 3 && s.words[0].start % 6 === 1).map((s) => s.visits); };
  assert.deepEqual(run(), [0, 1, 2]);
  assert.deepEqual(run({ [T.keyOf({ text: texts[0] }, 2)]: "door" }), [0, 1, 2], "every one of them was corrected");
});

test("a held word is measured at its tallest, so it can grow inside its box", () => {
  const { inside } = page({ edit: (f, code) => (f === "show.js" ? code.replace("window.inside = {", "window.inside = { setType, tallest, ") : code) }), of = (long) => inside.tallest(inside.setType([{ text: "harbour", start: 1, end: 1 + long, space: true }], "anton", true));
  assert.equal(of(0.3), 1); assert.ok(of(2.4) > 1.3 && of(2.4) < 1.6);
});

test("Encore shares one absolute frame across a held cut, a wipe and a backward seek", () => {
  const env = page({ encore: true }), samples = [], calls = [];
  env.EncoreArt = key => (g, w, h, t, signal) => samples.push([key, t, signal.chorus]);
  const create = env.Encore.create;
  env.Encore.create = (...args) => {
    const room = create(...args), put = room.put;
    room.put = (g, kind, ...rest) => { calls.push(kind); put(g, kind, ...rest); };
    return room;
  };
  const show = sung(env, "pop", HALL, { vibe: "sad", style: "wide" });
  const a = { scene: "solo", words: line("blue", .1, 1.78).words, from: 0, seed: 1, way: 0, wipe: "cut" };
  const b = { scene: "panorama", words: line("late rain", 2).words, from: 1.82, seed: 2, way: 0, wipe: "iris", chorus: true };
  show.shots.splice(0, show.shots.length, a, b);
  for (const t of [1.86, 1.94, 2.2, 1.86]) show.paint(t);
  assert.deepEqual(samples.map(([key, , chorus]) => [key, chorus]), [["sad", false], ["sad", true], ["sad", true], ["sad", false]]);
  // The scenery moves on the sixtieths of a second, and going back gives the same one.
  samples.forEach(([, at], i) => { const t = [1.86, 1.94, 2.2, 1.86][i]; assert.ok(at <= t + 1e-6 && t - at < 1 / 60 + 1e-6, `${at} for ${t}`); });
  assert.equal(samples[0][1], samples[3][1]);
  assert.equal(calls.filter(k => k === "room").length, 3);
  assert.equal(calls.filter(k => k === "sky").length, 2);
  show.setEncore(0);
  assert.ok(!a.env && !b.env);
  show.paint(2.2);
  assert.equal(samples.length, 4);
  assert.equal(show.shots[1], b);
  show.setEncore(.7); show.paint(2.2);
  assert.equal(samples.length, 5);
  show.setCalm(true); show.paint(6.2);
  assert.equal(samples.length, 5);
});

test("Encore stays off until it's cheap enough, and a song paints nothing for it", () => {
  const env = page(), started = []; env.Encore.create = (key) => { started.push(key); return null; };
  const show = sung(env, "pop", HALL, { vibe: "sad", style: "wide" }); show.paint(7); show.paint(15);
  assert.deepEqual(started, []);
});

test("Encore holds back where the picture comes close to the lettering", () => {
  const { most } = page().Encore, night = [[5, 5, 12], [40, 44, 70]], lanterns = [[90, 40, 20], [250, 190, 120]];
  assert.equal(most("#101018", "#f5f0e8", night), 1);
  const some = most("#101018", "#f5f0e8", lanterns);
  assert.ok(some > 0.2 && some < 0.8, `${some}`);
  assert.equal(most("rgb(16, 16, 24)", "#f5f0e8", lanterns), some);
  assert.equal(most("#101018", "#151520", lanterns), most("#101018", undefined, lanterns)); // lettering that couldn't be read there isn't what's used there
  assert.equal(most("no colour", "#ffffff", lanterns), 1);
});

// Encore's own canvas, as wide as it was for each picture painted on it.
function watched(env) {
  const seen = [];
  env.EncoreArt = () => (g, w, h, t, signal) => seen.push({ wide: g.canvas ? g.canvas.width : 0, t, hit: signal.hit });
  return seen;
}

test("a device that can't keep up gets a cheaper Encore even where the text can't get any softer", () => {
  for (const [w, h] of [[1920, 1080], [1280, 720], [2560, 1440]]) {
    const env = page({ encore: true }); Object.assign(env, { innerWidth: w, innerHeight: h, devicePixelRatio: 1 });
    const seen = watched(env), show = sung(env, "pop", HALL, { vibe: "sad", style: "wide" }); show.resize();
    const second = () => { seen.length = 0; for (let i = 0; i < 60; i++) show.paint(7 + (i + .5) / 60); return [seen.length, Math.max(...seen.map(x => x.wide))]; };
    assert.deepEqual(second(), [60, 1280], `${w}x${h}`);
    show.soften(); show.soften();
    const [times, wide] = second();
    assert.ok(times >= 30 && times <= 31, `${w}x${h}: ${times} times`); assert.equal(wide, 900);
    show.film({ w: 1280, h: 720, from: 7, dpr: 1, sharp: true });
    assert.equal(second()[0], 60); // a clip gets every frame
  }
});

test("Encore's first picture fades in even while the song is paused, and then nothing is painted again", () => {
  let clock = 1000, worker; const jobs = [], alphas = [];
  const extra = { Date: class extends Date { static now() { return clock; } }, OffscreenCanvas: class { transferToImageBitmap() {} }, Worker: class { constructor() { worker = this; } postMessage(job) { jobs.push(job); } terminate() {} } };
  const env = page({ encore: true, w: 1280, h: 720, extra }), canvas = board(), g = canvas.getContext("2d"), kept = []; g.globalAlpha = 1;
  g.save = () => kept.push(g.globalAlpha); g.restore = () => { g.globalAlpha = kept.pop() ?? 1; }; g.drawImage = (pic) => { if (pic.sky) alphas.push(g.globalAlpha); };
  const show = env.Show.create(canvas); show.load({ key: "a", look: 0, title: "Still", artists: ["Tester"], duration: 20, mood: "pop", vibe: "tender", style: null, lines: [line("Every window humming low", 1), line("Nobody is home tonight", 4)] });
  // The page's own rule for leaving a paused picture alone, run at 60 frames a second.
  const rule = read("app.js").match(/if \((at === painted\.at && .*?)\) return;/)[1], still = Function("at", "painted", "show", "stamp", `return ${rule}`); let painted = {}, paints = [];
  const run = (ms) => { for (const end = clock + ms; clock < end; clock += 1000 / 60) { if (still(1.5, painted, show, clock)) continue; alphas.length = 0; show.paint(1.5); painted = { at: 1.5, version: show.version, stamp: clock }; paints.push([clock, alphas[0]]); } };
  run(100); assert.equal(paints.at(-1)[1], undefined, "no picture yet"); assert.equal(jobs.length, 1);
  const came = clock; worker.onmessage({ data: { bitmap: { sky: true, width: 1280, height: 720, close() {} }, tones: [[0, 0, 0], [60, 60, 60]] } }); paints = []; run(560);
  const at = (ms) => paints.findLast(([when]) => when <= came + ms + 1)[1], full = paints.at(-1)[1];
  assert.ok(at(0) === 0 && full > 0 && Math.abs(at(250) / full - 0.5) < 0.05, `${at(0)}, ${at(250)}, ${full}`); assert.equal(at(520), full);
  paints = []; run(400); assert.equal(paints.length, 0, "settled"); assert.equal(jobs.length, 1);
});

test("Encore repaints when a word's timing changes under a stopped song, and only then", () => {
  const env = page({ encore: true }), seen = watched(env), show = env.Show.create(board());
  const load = (long, key = "hall") => show.load({ key, look: 0, title: "Hallway", artists: ["Tester"], duration: 20, mood: "pop", vibe: "party", style: "wide", lines: [{ ...line("carry me", 6), end: 6 + long, words: ["carry", "me"].map(text => ({ text, start: 6, end: 6 + long, space: true })) }] });
  load(.25); show.paint(6.25); show.paint(6.25);
  assert.equal(seen.length, 1);
  load(.75); show.paint(6.25);
  assert.equal(seen.length, 2);
  show.paint(8); show.paint(6.25);
  assert.equal(seen.at(-1).hit, seen[1].hit);
  assert.notEqual(seen[0].hit, seen[1].hit);
});

test("another song with the same vibe measures Encore's picture again", () => {
  const env = page({ encore: true }), made = [], make = env.Encore.create; env.Encore.create = (...a) => { made.push(a[0]); return make(...a); };
  const show = sung(env, "pop", HALL, { vibe: "sad", style: "wide" }); assert.equal(made.length, 1);
  const again = (key) => show.load({ key, look: 0, title: "Hallway", artists: ["Tester"], duration: 80, mood: "pop", vibe: "sad", style: "wide", lines: HALL.map(([t, at]) => line(t, at, .45)) });
  again("hall"); assert.equal(made.length, 1);
  again("stairs"); assert.equal(made.length, 2);
});

test("Encore honours the native air switch and leaves Hopeful and bespoke songs alone", () => {
  const env = page({ encore: true, films: true }), started = [], make = env.EncoreArt;
  env.EncoreArt = (key, board) => { started.push(key); return make(key, board); };
  for (const vibe of [null, "hopeful"]) sung(env, "pop", HALL, { vibe });
  const custom = Object.keys(env.inside.MOODS).find(k => env.Show.isTailored(k) && !env.Show.hasPhotos(k));
  assert.ok(custom);
  sung(env, custom, HALL, { vibe: "sad" });
  assert.deepEqual(started, []);
  const show = sung(env, "pop", HALL, { vibe: "sad" });
  assert.deepEqual(started, ["sad"]);
  show.setEncore(0); show.setEncore(.86);
  assert.deepEqual(started, ["sad", "sad"]);
});

test("all nine environments can be drawn in landscape and portrait", () => {
  const env = page(), display = board().getContext("2d");
  display.globalAlpha = 1;
  for (const id of ["sad", "dark", "sultry", "flirty", "sunny", "dreamy", "tender", "party", "fierce"]) {
    const art = env.Encore.create(id, () => .2);
    assert.ok(art, id);
    for (const [w, h] of [[1280, 720], [390, 844]]) {
      art.frame(1.2, { words: line("little lights", .6).words, chorus: true }, w, h, 1, false, .86, .4, .5);
      art.enter(display);
      art.put(display, "tile", "#221100", [0, 0, w, h]);
    }
  }
});

test("every registered dynamic scene samples the environment", () => {
  const env = page({ encore: true, w: 1280, h: 720, edit: (file, code) => file === "show.js" ? code.replace("window.inside = {", "window.inside = { SCENES, ") : code });
  // Provide a solid little glyph silhouette for scenes that trace the edges of ink.
  env.document.createElement = () => {
    const canvas = board();
    canvas.getContext("2d").getImageData = (x, y, w, h) => {
      const data = new Uint8ClampedArray(w * h * 4);
      for (let j = Math.floor(h / 4); j < h * .75; j++) data.fill(255, (j * w + Math.floor(w / 4)) * 4, (j * w + Math.floor(w * .75)) * 4);
      return { data, width: w, height: h };
    };
    return canvas;
  };
  // Special shots normally get these fields from the director.
  const special = (scene, words) => {
    const i = words.length > 1 ? 1 : 0, face = "any", text = words[i]?.text || "rain";
    const lead = { booth: "party", press: "fierce", bleached: "sad", kiss: "flirty", tidemark: "sad", stops: "dreamy", knot: "tender" }[scene];
    if (lead) return { pair: { face, lead, k: 1, of: 3 } };
    if (scene === "carbon") return { changed: { face, i, n: 1, old: ["light"], made: "glow" } };
    if (scene === "vacancy") return { vacant: { face, i, text: "night", made: "tube", since: 0 } };
    if (scene === "trace" || scene === "relic") return {
      trace: { i, k: 1, of: 3, text, last: false, fades: false, story: { face, made: "paper", target: "#ee9911", palette: ["#717172", "#ee9911", "#665522"] } }
    };
    if (scene === "hinge") return { hinge: { side: true, other: [...words.slice(1), words[0]] } };
    if (scene === "reply") return { words: words.map((w, j) => ({ ...w, back: j >= Math.ceil(words.length / 2) })) };
    if (scene === "bars") return {
      words: words.map((w, j) => ({ ...w, rhyme: j % 3 === 1 ? -1 : j % 2 })),
      prior: [], slots: new Map([[0, 0], [1, 1]])
    };
    if (["macro", "orbit", "swell", "slats", "interlude", "sheen"].includes(scene)) return { motif: "After rain", label: "After rain" };
    return {};
  };
  const hits = new Set(), create = env.Encore.create;
  env.EncoreArt = () => () => {};
  env.Encore.create = (...args) => {
    const room = create(...args), put = room.put;
    room.put = (g, kind, bg, rect) => {
      assert.ok(typeof bg === "string" && (!rect || rect.every(Number.isFinite)), kind);
      hits.add(kind);
      put(g, kind, bg, rect);
    };
    return room;
  };
  const blank = new Set(["relic", "interlude", "macro", "slats", "swell", "orbit", "sheen", "lull"]);
  for (const { id } of env.Show.moods) {
    const scenes = Object.keys(env.inside.MOODS[id].scenes || {});
    if (id === "pop") scenes.push(...Object.keys(env.inside.SCENES).filter((k) => !["sink", "jostle"].includes(k))); // those two are bare on purpose (scenes/manners.js)
    const show = sung(env, id, HALL, { vibe: "sad" });
    for (const scene of scenes) {
      const words = blank.has(scene) ? [] : line("a quiet corner after rain", .1, .62).words;
      const shot = { scene, words, seed: 18, way: 0, from: 0, until: 4, force: 1, wipe: "cut", label: "After rain", next: { from: 4, way: 1 }, ...special(scene, words) };
      show.shots.splice(0, show.shots.length, shot);
      hits.clear();
      for (const t of [.65, 1.58, 2.4]) show.paint(t);
      assert.ok(hits.size, scene + " needs a surface or a shared backdrop");
    }
  }
});
