const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../lyrics.js");
require("../outdoors.js");

// Load a tailored style with stand-ins for the browser's drawing parts.
function load(file) {
  let style;
  globalThis.Path2D = class { moveTo() {} bezierCurveTo() {} closePath() {} rect() {} arc() {} };
  globalThis.Show = { tailor: (make) => (style = make({ clamp: (x) => Math.min(1, Math.max(0, x)), lerp: (a, b, t) => a + (b - a) * t, TAU: Math.PI * 2, dice })) };
  delete require.cache[require.resolve(file)];
  require(file);
  return style;
}
const scenesExist = (style, shots, shared) => shots.forEach((s, i) => {
  assert.ok(style.scenes[s.scene] || shared.includes(s.scene), s.scene);
  assert.ok(style.inks[s.way], `ink ${s.way}`);
  assert.ok(!i || s.from > shots[i - 1].from, "in order");
});
test("every photo a song uses exists, is stored for offline use and is credited", () => {
  const fs = require("node:fs"), path = require("node:path"), root = path.join(__dirname, ".."), read = (f) => fs.readFileSync(path.join(root, f), "utf8");
  const files = fs.readdirSync(path.join(root, "photos")).filter((f) => f.endsWith(".webp")), stored = read("sw.js"), credits = read("photos/credits.html"), used = new Set();
  for (const song of ["godzilla", "louise", "fever", "spell", "heart", "headlock", "taking", "mirrors", "seat", "here", "insanity", "drown", "sweetest", "superficiel"]) {
    const code = read(`songs/${song}.js`), { photos } = load(`../songs/${song}.js`);
    for (const p of photos) { used.add(`${p}.webp`); assert.ok(code.split(`"${p}"`).length > 2, `${song} lists ${p} but never shows it`); }
    for (const [, p] of code.matchAll(/\b(?:plate|beast|lit|onto)\("(\w+)"|\bshoot\(c, "(\w+)"/g)) if (p) assert.ok(photos.includes(p), `${song} shows ${p} without listing it`);
  }
  assert.deepEqual([...used].sort(), files.sort());
  for (const f of files) { assert.ok(stored.includes(`"photos/${f}"`), `${f} in sw.js`); assert.ok(credits.includes(`src="${f}"`), `${f} credited`); }
});
const dice = () => { let a = 7; const roll = () => (a = (a * 16807) % 2147483647) / 2147483647; roll.pick = (l) => l[Math.floor(roll() * l.length)]; return roll; };
const line = (start, text, more) => {
  const words = text.split(" ").map((t, i) => ({ text: t, start: start + i * 0.25, end: start + i * 0.25 + 0.24, space: true }));
  return { start, end: words[words.length - 1].end, text, label: text, words, line: start, ...more };
};

test("Godzilla is recognised, and other songs of that name aren't", () => {
  const { match } = load("../songs/godzilla.js");
  assert.ok(match(L.cleanTitle("Godzilla (feat. Juice WRLD)"), ["Eminem", "Juice WRLD"]));
  assert.ok(match("Godzilla", ["Eminem"]));
  assert.ok(!match("Godzilla", ["Blue Öyster Cult"]));
  assert.ok(!match("Rap God", ["Eminem"]));
});

test("Godzilla's script shows every word once, in order, with inks and scenes that exist", () => {
  const style = load("../songs/godzilla.js");
  const lines = [line(1, "here comes a monster"), line(5, "one two three four five"), line(20, "red moon over town", { chorus: true, opens: true }), line(24, "blood on the tiles", { chorus: true }),
    ...Array.from({ length: 14 }, (_, i) => line(86 + i, "too fast"))];
  const shots = style.script({ lines, roll: dice(), duration: 102 });
  assert.deepEqual(shots.flatMap((s) => s.words.map((w) => w.start)), lines.flatMap((l) => l.words.map((w) => w.start)));
  const shared = new Set(["stomp", "skyline", "slam", "crowd", "stack", "chase", "cutout", "columns"]);
  shots.forEach((s, i) => {
    assert.ok(style.scenes[s.scene] || shared.has(s.scene), s.scene);
    assert.ok(style.inks[s.way], `ink ${s.way}`);
    assert.ok(!i || s.from > shots[i - 1].from, "in order");
  });
  assert.equal(shots[0].scene, "jaws");
  assert.deepEqual(shots.filter((s) => s.chorus).map((s) => s.scene), ["rampage", "blood"]);
  assert.ok(shots.some((s) => s.scene === "breath") && shots.some((s) => s.scene === "wall"));
  for (const w of style.ways) assert.ok(style.inks[w]);
});

test("Louise is recognised, and other songs of that name aren't", () => {
  const { match } = load("../songs/louise.js");
  assert.ok(match("Louise", ["TV Girl"]));
  assert.ok(!match("Louise", ["The Human League"]));
  assert.ok(!match("Lovers Rock", ["TV Girl"]));
});

test("Louise's film has opening titles, all the words, and an exit", () => {
  const style = load("../songs/louise.js");
  const lines = [line(0.2, "somebody talking"), line(23, "just a plain one"), line(27, "over in the bed"), line(56, "Louise (Louise)", { chorus: true, opens: true }), line(60, "the way you dance", { chorus: true }), line(64, "Louise (Louise)", { chorus: true }),
    line(64, "sung over the top", { chorus: true }), line(120, "one last mumble")];
  const shots = style.script({ lines, roll: dice(), duration: 150 });
  scenesExist(style, shots, []);
  assert.deepEqual(shots.filter((s) => s.interlude == null).map((s) => s.scene).filter((x) => !["cameo", "card", "pair"].includes(x)), ["leader", "titles", "bed", "name", "dance", "sheet", "cats", "leaving"]);
  assert.deepEqual(shots.flatMap((s) => s.words.map((w) => w.start)), lines.flatMap((l) => l.words.map((w) => w.start)));
  // Without a chorus to end on, nothing sung is lost.
  const short = style.script({ lines: lines.map((l) => ({ ...l, chorus: false, opens: false })), roll: dice(), duration: 150 });
  assert.equal(short.flatMap((s) => s.words).length, lines.flatMap((l) => l.words).length);
});

test("Fever is recognised, and other songs of that name aren't", () => {
  const { match } = load("../songs/fever.js");
  assert.ok(match("FEVER", ["Buckshot", "fakemink"]));
  assert.ok(match("Fever", ["fakemink"]));
  assert.ok(!match("Fever", ["Peggy Lee"]));
  assert.ok(!match("Easter Pink", ["fakemink"]));
});

test("Fever's film shows every word once, in order, with inks and scenes that exist", () => {
  const style = load("../songs/fever.js");
  const lines = [line(8, "you know I'm cold but I'm hot", { chorus: true, opens: true }), line(12, "fluffy like a bunny", { chorus: true }), line(20, "just a plain one"), line(30, "falling through the ceiling"), line(40, "wait wait"), line(60, "one last mumble")];
  const shots = style.script({ lines, roll: dice(), duration: 80 });
  scenesExist(style, shots, style.titles || []);
  assert.deepEqual(shots.flatMap((s) => s.words.map((w) => w.start)), lines.flatMap((l) => l.words.map((w) => w.start)));
  for (const w of style.ways) assert.ok(style.inks[w]);
});

test("Under Your Spell is Snow Strippers' one, not the others", () => {
  const { match } = load("../songs/spell.js");
  assert.ok(match("Under Your Spell", ["Snow Strippers"]));
  assert.ok(!match("Under Your Spell", ["Desire"]));
  assert.ok(!match("Under A Siege", ["Snow Strippers"]));
});

test("Under Your Spell shows every word once, and what's permanent piles up", () => {
  const style = load("../songs/spell.js");
  const lines = [line(0, "You keep me under your spell"), line(12, "(iPhone dropped)"), line(15, "It's like I waited-"), line(18, "But all the scars you can see"), line(20, "I want an innocent love"), line(22, "The rest of time"),
    line(24, "When I take my clothes off"), line(30, "They're permanent, I am not"), line(36, "They're permanent, I am not"), line(80, "You keep me under your spell"), line(82, "They're permanent, I am not")];
  const shots = style.script({ lines, roll: dice(), duration: 95 });
  scenesExist(style, shots, []);
  assert.deepEqual(shots.flatMap((s) => s.words.map((w) => w.start)), lines.flatMap((l) => l.words.map((w) => w.start)));
  assert.deepEqual(shots.filter((s) => s.scene === "permanent").map((s) => s.k), [0, 1, 0]);
  assert.ok(shots.some((s) => !s.words.length && s.from > 37 && s.until <= 80), "something happens while nobody sings");
  assert.equal(shots.at(-1).scene, "lights");
  for (const s of shots) assert.ok(s.until > s.from, `${s.scene} lasts`);
});

test("No Other Heart is Mac DeMarco's, however his name is written", () => {
  const { match } = load("../songs/heart.js");
  assert.ok(match("No Other Heart", ["Mac DeMarco"]) && match("No Other Heart", ["Mac Demarco"]));
  assert.ok(!match("No Other Heart", ["Somebody Else"]) && !match("Another One", ["Mac DeMarco"]));
});

test("No Other Heart shows every word once, whole lines or cut into phrases", () => {
  const style = load("../songs/heart.js"), all = [line(20, "Is it true?"), line(24, "You've been feeling sort of low these days"), line(34, "Must be bringing you down"), line(44, "Then come on give this lover boy a try"), line(49, "I'll put the sparkle right back in your eyes"), line(55, "What could you lose?"),
    line(60, "Well for one, her heart belongs to another"), line(71, "And no other heart will do"), line(81, "Is it wrong? To think my love could really help you"), line(90, "It's simply just my stubborn heart no doubt, rambling away")];
  const phrases = all.flatMap((l, i) => [{ ...l, line: i, words: l.words.slice(0, 2) }, { ...l, line: i, words: l.words.slice(2) }]);
  for (const lines of [all, phrases]) {
    const shots = style.script({ lines, roll: dice(), duration: 120 });
    scenesExist(style, shots, []);
    assert.deepEqual(shots.flatMap((s) => s.words.map((w) => w.start)), all.flatMap((l) => l.words.map((w) => w.start)));
    assert.deepEqual([...new Set(shots.map((s) => s.scene))].sort(), Object.keys(style.scenes).filter((k) => k !== "hop").sort());
    assert.equal(shots.filter((s) => s.scene === "another").length, 1);
    assert.equal(shots.at(-1).scene, "dusk");
    for (const s of shots) assert.ok(s.until > s.from, `${s.scene} lasts`);
  }
});

test("no song's own scene takes the name of a shared one", () => {
  const fs = require("node:fs"), root = require("node:path").join(__dirname, ".."), read = (f) => fs.readFileSync(`${root}/${f}`, "utf8");
  const shared = [read("show.js").match(/const SCENES = \{(.*)\};/)[1], ...fs.readdirSync(`${root}/scenes`).map((f) => read(`scenes/${f}`).match(/scenes: \{([^}]*)\}/)[1])].flatMap((s) => s.match(/\b[a-zA-Z]+\b/g));
  assert.ok(shared.includes("slam") && shared.includes("swell"));
  for (const song of ["godzilla", "louise", "fever", "spell", "heart", "headlock", "taking", "mirrors", "seat", "here", "insanity", "drown", "sweetest", "superficiel"]) for (const name of Object.keys(load(`../songs/${song}.js`).scenes)) assert.ok(name === "still" || !shared.includes(name), `${song}: ${name}`); // "still" is for Reduce Motion, and a film may set its own
});

test("Taking What's Not Yours is TV Girl's, with either apostrophe or none", () => {
  const { match } = load("../songs/taking.js");
  for (const t of ["Taking What's Not Yours", "Taking What\u2019s Not Yours", "Taking Whats Not Yours"]) assert.ok(match(t, ["TV Girl"]), t);
  assert.ok(!match("Taking What's Not Yours", ["Somebody Else"]) && !match("Louise", ["TV Girl"]));
});

test("Taking What's Not Yours shows every word once, and the last chorus loses its letters", () => {
  const style = load("../songs/taking.js"), steal = (t) => [line(t, "Thievin', stealin', takin' what's not yours"), line(t + 3, "Takin' what's not yours, takin' what's not yours")];
  const all = [...steal(10), line(20, "I don't really know if she cares or not"), line(25, "Ooh, I still have your lighter"), line(30, "And how about my Laura Nyro record"), line(35, "Something nobody planned for"), ...steal(40), line(50, "I'm taking it all back"), ...steal(60)];
  for (const tall of [false, true]) for (const lines of [all, all.flatMap((l) => [{ ...l, line: l.start, words: l.words.slice(0, 2) }, { ...l, line: l.start, words: l.words.slice(2) }])]) {
    const shots = style.script({ lines, tall, duration: 80, roll: dice() });
    assert.deepEqual(shots.flatMap((s) => s.words).map((w) => w.start), all.flatMap((l) => l.words).map((w) => w.start));
    shots.forEach((s, i) => { assert.ok(style.scenes[s.scene], s.scene); assert.ok(style.inks[s.way], `ink ${s.way}`); assert.ok(i === 0 || s.from > shots[i - 1].from); if (s.prop) assert.ok(require("node:fs").existsSync(`${__dirname}/../things/${s.prop}.webp`), s.prop); });
    const loss = shots.filter((s) => s.loss !== undefined).map((s) => s.loss > 0);
    assert.deepEqual(loss, [false, false, false, false, true, true]);
    assert.ok(shots[shots.length - 1].empty);
  }
});

test("mirrors demo is overtonight's, slowed and funk versions too", () => {
  const { match } = load("../songs/mirrors.js");
  for (const t of ["mirrors demo", "Mirrors Demo (slowed)", "mirrors demo funk"]) for (const a of ["overtonight throwaways", "overtonight"]) assert.ok(match(t, [a]), t);
  assert.ok(!match("mirrors demo", ["Somebody Else"]) && !match("Mirrors", ["overtonight"]));
});

test("mirrors demo shows every word once, and its last chorus lags when it's slower", () => {
  const style = load("../songs/mirrors.js"), chorus = (t, gap) => ["take down the lot", "my nose and mouth", "what I laugh about", "what I'm sad about", "ringing phone", "all my flaws", "what am I doing wrong"].map((x, i) => line(t + i * gap, x));
  const all = [...chorus(1, 2), line(16, "never any good"), line(19, "a wedding ring"), line(22, "one question"), ...chorus(30, 2), ...chorus(50, 2.5)];
  const halves = all.flatMap((l, i) => [{ ...l, line: i, words: l.words.slice(0, 2) }, { ...l, line: i, words: l.words.slice(2) }]).filter((l) => l.words.length);
  for (const tall of [false, true]) for (const lines of [all, halves]) {
    const shots = style.script({ lines, tall, duration: 70, roll: dice() });
    assert.deepEqual(shots.flatMap((s) => s.words).map((w) => w.start), all.flatMap((l) => l.words).map((w) => w.start));
    scenesExist(style, shots, []);
    for (const s of shots) assert.ok(s.until > s.from, `${s.scene} lasts`);
    assert.deepEqual(shots.filter((s) => s.scene === "glass").map((s) => [s.n, s.slow]), [[0, false], [1, false], [2, true]]);
    assert.ok(shots.at(-1).ends);
  }
});

test("it's like i'm not even here is mthu's, slowed and sped up too", () => {
  const { match } = load("../songs/here.js");
  for (const t of ["it’s like i’m not even here", "it's like i'm not even here - slowed", "It’s Like I’m Not Even Here (sped-up)"]) assert.ok(match(t, ["mthu"]) && match(t, ["Mthu"]), t);
  assert.ok(!match("it's like i'm not even here", ["Somebody Else"]) && !match("not even here", ["mthu"]));
});

test("it's like i'm not even here shows every word once, with views before and after the singing", () => {
  const style = load("../songs/here.js"), lines = [line(16, "all of it was under control"), line(20, "nobody told me what to do"), line(22, "so I'm a fool now"), line(26, "a room with lots of space"), line(29, "and something else entirely"), line(33, "it hums"), line(37, "a lighter for the candles")];
  for (const list of [lines, []]) {
    const shots = style.script({ lines: list, duration: 60 });
    assert.deepEqual(shots.flatMap((s) => s.words.map((w) => w.text)), list.flatMap((l) => l.words.map((w) => w.text)));
    shots.forEach((s, i) => { assert.ok(style.scenes[s.scene], s.scene); assert.ok(!i || s.from > shots[i - 1].from); });
    assert.equal(shots[0].from, 0); assert.equal(shots[0].scene, "open"); assert.equal(shots.at(-1).scene, "open");
  }
  // Two lines that share a view share a shot.
  assert.equal(style.script({ lines, duration: 60 }).filter((s) => s.scene === "wind").length, 1);
});

test("Virtual Insanity is Jamiroquai's, remastered or not", () => {
  const { match } = load("../songs/insanity.js");
  for (const t of ["Virtual Insanity", "Virtual Insanity - Remastered", "virtual insanity (edit)"]) assert.ok(match(L.cleanTitle(t), ["Jamiroquai"]), t);
  assert.ok(!match("Virtual Insanity", ["Somebody Else"]) && !match("Cosmic Girl", ["Jamiroquai"]));
});

test("Virtual Insanity shows every word once, and the furniture dances while nobody sings", () => {
  const style = load("../songs/insanity.js"), chorus = (t) => [line(t, "futures made of plastic"), line(t + 3, "governed by a kettle"), line(t + 6, "twisting of my shoelace"), line(t + 9, "there is no sound"), line(t + 12, "for we live underground")];
  const all = [line(20, "hello there you lot"), line(23, "a second plain line"), line(26, "a third plain line"), line(29, "it should be small"), line(32, "magic spells galore"), line(35, "and you can't breathe"), line(38, "you take but never give"), line(41, "it's a crazy world"), line(43, "immersed in jelly"), ...chorus(45), line(60, "oh what a mess"), line(63, "slip the lid"),
    line(66, "any colour you like"), line(69, "a new religion"), line(72, "another strain of it"), line(75, "your virtual reality"), ...chorus(95), line(110, "it's got to change"), line(113, "(plastic) now and then"), line(116, "well it's alright")];
  const halves = all.flatMap((l, i) => [{ ...l, line: i, words: l.words.slice(0, 2) }, { ...l, line: i, words: l.words.slice(2) }]).filter((l) => l.words.length);
  for (const lines of [all, halves]) {
    const shots = style.script({ lines, duration: 130 });
    assert.deepEqual(shots.flatMap((s) => s.words).map((w) => w.start), all.flatMap((l) => l.words).map((w) => w.start));
    scenesExist(style, shots, []);
    for (const s of shots) assert.ok(s.until > s.from, `${s.scene} lasts`);
    assert.equal(shots[0].scene, "floorshow"); assert.ok(shots[0].first); assert.equal(shots.at(-1).scene, "alone");
    assert.ok(shots.some((s) => s.scene === "floorshow" && s.from > 76 && s.until < 96));
    assert.deepEqual(Object.keys(style.scenes).filter((k) => !shots.some((s) => s.scene === k)), ["title"]);
  }
});

test("the room Virtual Insanity is set in is all there, and kept for offline use", () => {
  const fs = require("node:fs"), root = `${__dirname}/..`, stored = fs.readFileSync(`${root}/sw.js`, "utf8"), files = fs.readdirSync(`${root}/room`).filter((f) => /\.(webp|bin)$/.test(f));
  assert.equal(files.length, 7);
  for (const f of files) assert.ok(stored.includes(`"room/${f}"`), f);
  const buf = fs.readFileSync(`${root}/room/letters.bin`), letters = new Set(); let at = 6;
  for (let i = 0; i < buf.readUInt16LE(4); i++) { const [code, , , rings, n, a, b, c] = Array.from({ length: 8 }, (_, k) => buf.readUInt16LE(at + k * 2)); letters.add(String.fromCharCode(code)); at += 16 + rings * 2 + n * 20 + (a + b + c) * 3; at += at % 2; }
  assert.equal(at, buf.length); for (const l of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'-?!&") assert.ok(letters.has(l), l);
});

test("the balloon models are whole", () => {
  const { inflateSync } = require("node:zlib"), { readFileSync } = require("node:fs"), b = inflateSync(readFileSync(require("node:path").join(__dirname, "../balloons/foil.bin")));
  const names = []; let at = 2;
  for (let k = b.readUInt16LE(0); k > 0; k--) {
    const name = String.fromCharCode(b.readUInt16LE(at)), n = b.readUInt16LE(at + 2), tris = b.readUInt16LE(at + 4), poses = b[at + 6]; names.push(name);
    const lo = [0, 1, 2].map((i) => b.readFloatLE(at + 12 + i * 4)), hi = [0, 1, 2].map((i) => b.readFloatLE(at + 24 + i * 4)); lo.forEach((v, i) => assert.ok(v < hi[i], `${name} has a size`));
    assert.equal(poses, "*+".includes(name) ? 4 : 1, `${name}: poses`); at += 36 + poses * n * 7;
    const word = (o, i) => b[at + o * tris * 2 + i] + (b[at + o * tris * 2 + tris + i] << 8); let a = 0;
    for (let i = 0; i < tris; i++) { a = (a + word(0, i)) & 0xffff; for (const c of [a, (a + word(1, i)) & 0xffff, (a + word(2, i)) & 0xffff]) assert.ok(c < n, `${name}: triangle ${i} uses a corner that exists`); }
    at += tris * 6;
  }
  assert.equal(names.join(""), "*+abcdefghijklmnopqrstuvwxyzH"); assert.equal(at, b.length, "nothing left over");
});

test("Until I Drown is the Tears for Fears one, whatever the edition", () => {
  const { match } = load("../songs/drown.js");
  for (const t of ["Until I Drown", "until i drown", "Until I Drown (Remastered)", "Until I Drown - B-side"]) assert.ok(match(L.cleanTitle(t), ["Tears For Fears"]), t);
  assert.ok(!match("Until I Drown", ["Somebody Else"]) && !match("Shout", ["Tears For Fears"]) && !match("Until I Drowned", ["Tears For Fears"]));
});

test("Until I Drown gives every line its scene, shows each word once, and the water only ever rises", () => {
  const style = load("../songs/drown.js"), lines = [line(20, "my socks will mend"), line(24, "with these amends"), line(28, "so the story goes"), line(32, "let the toast burn"), line(36, "cake's all i crave"), line(40, "it comes in waves"), line(44, "paddling until i drown"),
    line(70, "sofa on overload"), line(74, "toes wake up cold"), line(78, "a bloody cross bun"), line(82, "jam on my hands"), line(86, "biscuits all the same"), line(90, "wax and wane twice"), line(94, "something else entirely"), line(140, "paddling until i drown")];
  const shots = style.script({ lines, duration: 160 }), sung = shots.filter((s) => s.words.length);
  assert.deepEqual(sung.map((s) => s.scene), ["mend", "mend", "current", "burn", "clock", "waves", "drown", "overload", "cold", "crossing", "letgo", "days", "moon", "stand", "drown"]);
  assert.deepEqual(sung.flatMap((s) => s.words.map((w) => w.text)), lines.flatMap((l) => l.words.map((w) => w.text)));
  assert.ok(sung.every((s) => s.words.every((w) => w.act === undefined && s.from <= w.start)));
  const dips = sung.filter((s) => s.scene !== "drown").map((s) => s.dip); assert.deepEqual(dips, [...dips].sort((a, b) => a - b));
  // Open water before he sings, a wreck while nobody does, and the last line has the end of the song to itself.
  assert.equal(shots[0].scene, "shore"); assert.ok(shots.some((s) => s.scene === "wreck")); assert.ok(shots.at(-1).final && shots.at(-1).until === 160);
  shots.forEach((s, i) => { assert.ok(style.scenes[s.scene], s.scene); if (i) assert.ok(s.from > shots[i - 1].from && s.from >= shots[i - 1].until - 0.21, `${i} ${s.scene}`); });
});

test("Superficiel is recognised, and its set comes apart and back together in order", () => {
  const style = load("../songs/superficiel.js"), { match, script } = style;
  for (const t of ["SUPERFICIEL", "Superficiel", "superficiel"]) assert.ok(match(L.cleanTitle(t), ["BLOWSOM"]), t); assert.ok(!match("Superficiel", ["Somebody Else"])); assert.ok(!match("Superficielle attraction", ["BLOWSOM"]));
  const verse = ["les chaises attendent", "un miroir sans reflet", "deux ficelles et du carton", "on repasse la chemise"], hook = "tout est superficiel", texts = [hook, ...verse, hook, ...verse, ...verse, hook, "le rideau dit merci", hook];
  const tell = (list, more) => { const lines = list.map((t, i) => line(5 + i * 4, t)); return script({ lines, duration: 5 + list.length * 4 + 6, ...more }); }, cues = (shots) => shots.map((s) => s.cue).filter(Boolean), order = (list, ...want) => want.reduce((k, c) => { const at = list.indexOf(c, k); assert.ok(at >= 0, `${c} in ${list}`); return at; }, 0);
  const shots = tell(texts), c = cues(shots); scenesExist(style, shots, []); order(c, "glint", "corner", "peel", "side", "rig", "crop", "monitor"); assert.equal(c.at(-1), "monitor"); assert.equal(c.filter((x) => x === "peel").length, 1);
  // What's come off stays off: nothing after the peel pretends it hasn't seen the screws.
  const peel = shots.findIndex((s) => s.cue === "peel"); assert.ok(shots.slice(0, peel + 1).every((s) => !s.known)); assert.ok(shots.slice(peel + 1).every((s) => s.known));
  // Every word gets sung, whatever the song's like: the title missing, edited, one line, or two.
  for (const list of [texts, texts.map((t) => t.replace("superficiel", "provisoire")), texts.map((t) => t.replace("superficiel", "Superficielle")), texts.slice(0, 1), texts.slice(0, 2), texts.slice(0, 3), texts.slice(0, 5)]) {
    const s = tell(list); scenesExist(style, s, []); assert.equal(s.flatMap((x) => x.words).length, list.join(" ").split(" ").length);
    for (const x of s) if (x.words.length) assert.ok(x.from <= x.words[0].start, "on time");
  }
  assert.deepEqual(script({ lines: [], duration: 60 }), []);
});
