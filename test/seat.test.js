const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), root = path.join(__dirname, "..");

// A canvas that remembers the letters it was given.
function paper() {
  const g = { idle: false, calls: 0, canvas: { width: 1280, height: 720 }, drawn: [], measureText: (s) => ({ width: s.length * 42 }), fillText: (s) => g.drawn.push(s) };
  return new Proxy(g, { get: (o, k) => (k in o ? o[k] : k === "createLinearGradient" || k === "createRadialGradient" ? () => ({ addColorStop() {} }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : k === "createImageData" ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : ["fill", "stroke", "fillRect", "drawImage"].includes(k) ? () => { o.calls++; } : () => {}), set: (o, k, v) => ((o[k] = v), true) });
}
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
function load(made = []) {
  let style;
  globalThis.window = globalThis;
  globalThis.setInterval = () => 0; globalThis.innerWidth = 1280; globalThis.innerHeight = 720;
  const board = (w, h) => { const g = paper(); g.canvas = { width: w, height: h }; made.push(g); return { width: w, height: h, getContext: () => g, get letters() { return g.drawn.length > 0; } }; };
  globalThis.makeWindowSeat = (b) => {
    const art = (globalThis.seatArt = real(b));
    for (let i = 0; i < 11; i++) art.cache[i] = i === 3 ? { width: 1940, height: 1030 } : { width: 2348, height: 1940 };
    return art;
  };
  globalThis.Show = { tailor: (make) => (style = make({ clamp, lerp: (a, b, t) => a + (b - a) * t, TAU: Math.PI * 2, board, says: (w) => w.sung ?? w.text, lag: (w, k) => ((w.over || 0) * k) / Math.max(1, w.text.length - 1) })) };
  delete require.cache[require.resolve("../songs/seat.js")];
  require("../songs/seat.js");
  return style;
}
const vm = require("node:vm"), real = vm.runInThisContext(`(() => { ${fs.readFileSync(path.join(root, "songs/window-seat.js"), "utf8")}; return makeWindowSeat; })()`);
const line = (start, text, more) => { const words = text.split(" ").map((t, i) => ({ text: t, start: start + i * 0.25, end: start + i * 0.25 + 0.24, space: true })); return { start, end: words[words.length - 1].end, text, label: text, words, line: start, ...more }; };
const song = Array.from({ length: 20 }, (_, i) => line(14 + i * 2.8, ["paper boats go by", "somebody left the kettle on", "two tickets and a window", "blue"][i % 4]));
const DURATION = 87;

test("Window Seat is for mthu's sped-up cut, and the other two keep their own", () => {
  const { match } = load();
  for (const t of ["it’s like i’m not even here - sped-up", "it's like i'm not even here (sped up)", "It’s Like I’m Not Even Here - Sped Up"]) assert.ok(match(t, ["mthu"]) && match(t, ["Mthu"]), t);
  for (const t of ["it's like i'm not even here", "it's like i'm not even here - slowed", "not even here - sped up"]) assert.ok(!match(t, ["mthu"]), t);
  assert.ok(!match("it's like i'm not even here - sped-up", ["Somebody Else"]));
  // The first film that recognises a song gets it, and the other one knows this cut too.
  const page = fs.readFileSync(path.join(root, "index.html"), "utf8"), at = (f) => page.indexOf(`src="songs/${f}"`);
  assert.ok(at("window-seat.js") > 0 && at("window-seat.js") < at("seat.js") && at("seat.js") < at("here.js"));
});

test("every word has its place once, in order, whatever the app does to the lines", () => {
  const style = load(), starts = song.flatMap((l) => l.words.map((w) => w.start));
  const halves = song.flatMap((l) => (l.words.length > 2 ? [{ ...l, words: l.words.slice(0, 2) }, { ...l, start: l.words[2].start, words: l.words.slice(2) }] : [l]));
  for (const lines of [song, halves]) {
    const shots = style.script({ lines, duration: DURATION });
    assert.deepEqual(shots.flatMap((s) => s.words.map((w) => w.start)), starts);
    shots.forEach((s, i) => { assert.ok(style.scenes[s.scene], s.scene); assert.ok(!i || s.from > shots[i - 1].from, "in order"); if (s.words.length) assert.ok(s.from <= s.words[0].start, "the line is there before it's sung"); });
  }
});

test("the journey ends in an empty seat and the sea, with nobody singing over them", () => {
  const style = load(), shots = style.script({ lines: song, duration: DURATION }), stops = shots.map((s) => s.stop).filter((s, i, l) => s !== l[i - 1]);
  assert.deepEqual(stops, ["pane", "meadow", "alps", "pass", "poppies", "mist", "storm", "berth", "shore", "flock", "village"]);
  const quiet = shots.slice(shots.findIndex((s) => s.stop === "berth"));
  assert.ok(quiet.every((s) => !s.words.length) && quiet[0].from >= song[song.length - 1].words[0].end);
  const shore = quiet.find((s) => s.stop === "shore"); assert.ok(shore.until - shore.from > 3, "the sea has time");
  assert.equal(shots[shots.length - 1].until, DURATION);
});

test("a song that stops with the singing still ends, without squeezing the sea in", () => {
  const style = load(), last = song[song.length - 1].words.at(-1).end;
  for (const [room, want] of [[1, []], [4.9, []], [7, ["berth", "shore"]], [12, ["berth", "shore", "flock", "village"]]]) {
    const shots = style.script({ lines: song, duration: last + room }); assert.deepEqual(shots.filter((s) => s.stop === "berth" || ["shore", "flock", "village"].includes(s.stop)).map((s) => s.stop), want, `${room} s`);
  }
  assert.deepEqual(style.script({ lines: [], duration: 80 }), []);
  assert.ok(style.script({ lines: [line(0, "only this")], duration: 1 }).length);
});

// What a frame puts on the page, in order: the letters it uncovers, and the closing dark.
function frame(style, shots, t) {
  const s = shots.filter((x) => x.from <= t).pop(), g = paper(), seen = [], spy = new Proxy(g, { get: (o, k) => (k === "drawImage" ? (c) => { if (c.letters && o.globalAlpha > 0.02) seen.push("letter"); } : k === "fillRect" ? () => { if (o.fillStyle === "#080e20" && o.globalAlpha > 0.02) seen.push("dark"); } : o[k]), set: (o, k, v) => ((o[k] = v), true) });
  style.scenes[s.scene]({ W: 1280, H: 720, dpr: 1 }, s.words, { shot: s, title: "" })(spy, t, t - s.from);
  return { stop: s.stop, letters: seen.filter((x) => x === "letter").length, covered: seen.lastIndexOf("dark") > seen.lastIndexOf("letter") };
}
const one = (text, start, end, more) => [{ line: start, start, end, label: text, text, words: [{ text, start, end, space: true, ...more }] }];

test("a held last word is sung to its end before the window goes dark", () => {
  const style = load(), shots = style.script({ lines: one("lanterns", 10, 13, { over: 2.7 }), duration: 20 });
  assert.ok(shots.find((s) => s.stop === "berth").from >= 13);
  assert.deepEqual(frame(style, shots, 12.99), { stop: "pane", letters: 8, covered: false });
  // When it leaves too little time, the seat and the sea stay out of it together.
  assert.ok(!style.script({ lines: one("lanterns", 10, 17), duration: 20 }).some((s) => s.stop === "berth" || s.stop === "shore"));
});

test("the closing dark waits for the last word, or doesn't come", () => {
  const style = load(), short = style.script({ lines: one("go", 9.9, 10), duration: 10 }), some = style.script({ lines: one("go", 8, 9), duration: 10 });
  for (const t of [9.95, 9.999]) { const f = frame(style, short, t); assert.ok(f.letters && !f.covered, `${t}`); }
  assert.ok(!frame(style, some, 8.99).covered && frame(style, some, 9.9).covered);
});

test("a word comes whole when that's how somebody wants it", () => {
  const style = load(), at = (over, t) => frame(style, style.script({ lines: one("lanterns", 10, 11, { over }), duration: 30 }), t).letters;
  assert.equal(at(0, 10.03), 8);
  assert.ok(at(undefined, 10.03) < 8 && at(undefined, 10.9) >= 1);
});

test("two people singing at once both get all their words", () => {
  const style = load(), sing = (line, ...words) => ({ line, start: words[0][1], end: Math.max(...words.map((w) => w[2])), label: "", text: "", words: words.map(([text, start, end]) => ({ text, start, end, space: true })) });
  const first = sing(0, ["paper", 10, 11], ["blue", 11, 12], ["lanterns", 12, 13]), plan = (...lines) => style.script({ lines, duration: 40 });
  const over = plan(first, sing(1, ["(garden)", 11, 12]));
  const alone = plan(first), more = (t) => frame(style, over, t).letters - frame(style, alone, t).letters;
  assert.equal(over.filter((s) => s.words.length).length, 1);
  for (const t of [12.5, 11.5, 12.5]) assert.ok(more(t) >= 1 && frame(style, alone, t).letters > 1, `${t}`);
  // A long note under the next line stays as well.
  const held = plan(sing(0, ["low", 10, 14]), sing(1, ["paper", 11, 11.5], ["boats", 11.5, 12]));
  assert.equal(held.find((s) => s.words.length).words.length, 3);
  // A choir that never lets go is shared out over several pictures, and still nothing is left out.
  const choir = plan(...Array.from({ length: 12 }, (_, i) => sing(i, ...Array.from({ length: 4 }, (_, k) => [`w${i}${k}`, 10 + i + k * 0.6, 10.5 + i + k * 0.6])))), sung = choir.filter((s) => s.words.length);
  assert.equal(new Set(sung.flatMap((s) => s.words.map((w) => w.text))).size, 48);
  for (const s of sung) { assert.ok(s.words.length <= 18, `${s.words.length} words`); for (const w of s.words) assert.ok(w.end > s.from && w.start < s.until, `${w.text} is sung while its line is up`); }
  // And a word held across the split goes on in the next picture.
  const long = plan(sing(0, ...Array.from({ length: 7 }, (_, i) => [`n${i}`, 3 + i, 4 + i]), ["lanterns", 10, 13]), sing(1, ...Array.from({ length: 7 }, (_, i) => [`m${i}`, 11 + i * 0.32, 11.3 + i * 0.32])));
  for (const s of long) for (const w of s.words) if (w.text === "lanterns") w.over = 2.7;
  assert.ok(long.find((s) => s.from > 10 && s.from <= 11).words.some((w) => w.text === "lanterns"));
  const only = plan(sing(1, ...Array.from({ length: 7 }, (_, i) => [`m${i}`, 11 + i * 0.32, 11.3 + i * 0.32])));
  assert.equal(frame(style, long, 12.95).letters - frame(style, only, 12.95).letters, 8);
  // Lines that only touch stay apart.
  assert.equal(plan(sing(0, ["paper", 10, 11]), sing(1, ["boats", 11, 12])).filter((s) => s.words.length).length, 2);
});

test("every view gets made, whenever the workers give up", async () => {
  const keep = { Worker: globalThis.Worker, OffscreenCanvas: globalThis.OffscreenCanvas, setTimeout: globalThis.setTimeout }, soon = [];
  try {
    for (const gap of [true, false]) {
      const style = load(), crew = [], art = {};
      globalThis.makeWindowSeat = (b) => Object.assign(art, real(b), { createPlate: () => ({ width: 1, height: 1 }) });
      globalThis.OffscreenCanvas = class {}; globalThis.setTimeout = (f) => soon.push(f);
      globalThis.Worker = class { constructor() { crew.push(this); } postMessage([v]) { this.on = v; } terminate() {} };
      const drain = () => { while (soon.length) soon.shift()(); }, finish = (w) => w.onmessage({ data: { view: w.on, plate: { width: 1, height: 1 } } });
      let ready = false; const all = style.warm().then(() => (ready = true));
      for (let i = 0; i < 9; i++) finish(crew[i % 2]);
      crew[0].onerror({}); if (gap) drain();
      crew[1].onerror({}); drain();
      assert.equal(Array.from({ length: 11 }, (_, v) => art.cache[v]).filter(Boolean).length, 11);
      await all; assert.ok(ready);
    }
  } finally { Object.assign(globalThis, keep); }
});

test("nothing it draws depends on what was drawn before, and every frame can be drawn", () => {
  const style = load(), env = { W: 1280, H: 720, dpr: 1 }, shots = style.script({ lines: song, duration: DURATION });
  for (const size of [env, { W: 390, H: 844, dpr: 3 }, { W: 3440, H: 1440, dpr: 1 }]) for (const s of shots) {
    const paint = style.scenes[s.scene](size, s.words, { shot: s, title: "it's like i'm not even here - sped-up" });
    for (const k of [0, 0.3, 1]) assert.doesNotThrow(() => paint(paper(), s.from + (s.until - s.from) * k, 0), `${s.stop} at ${k}`);
  }
});

test("each line is written as the words say, corrections included", () => {
  const made = [], style = load(made), lines = [line(3, "wrong paper boats"), line(6, "a line with quite a lot of words in it so that it has to take several rows on a phone")]; lines[0].words[0].sung = "right";
  const shots = style.script({ lines, duration: 30 });
  for (const s of shots.filter((x) => x.words.length)) style.scenes[s.scene]({ W: 390, H: 844, dpr: 2 }, s.words, { shot: s, title: "" })(paper(), s.words.at(-1).end, 1);
  const written = new Set(made.flatMap((g) => g.drawn));
  for (const w of ["right", "paper", "boats", "several", "phone"]) assert.ok(written.has(w), w);
  assert.ok(!written.has("wrong"));
});

test("without timed words the journey is shared out, and Reduce Motion gets a window that stands still", () => {
  const style = load(), shots = Array.from({ length: 16 }, (_, i) => ({ from: i * 5.4, words: i % 2 ? [] : line(i * 5.4, "a title").words }));
  style.stage(shots, DURATION);
  assert.equal(new Set(shots.map((s) => s.scene)).size, 11);
  const shot = { from: 30, words: song[3].words }, paint = style.scenes.still({ W: 1280, H: 720, dpr: 1 }, shot.words, { shot });
  assert.doesNotThrow(() => { paint(paper(), 30, 0); paint(paper(), 34, 4); });
});

// Plays the film a frame at a time. -> for each frame: the stop, how much was drawn on the window, and how many pictures had to be made
function play(from, to, rate = 60) {
  const made = [], frames = [], fresh = load(made), list = fresh.script({ lines: song, duration: DURATION }), g = paper(), env = { W: 1280, H: 720, dpr: 1 }, painters = new Map();
  list.forEach((s, i) => (s.next = list[i + 1]));
  for (let t = from; t < to; t += 1 / rate) {
    const shot = [...list].reverse().find((s) => s.from <= t); if (!painters.has(shot)) painters.set(shot, fresh.scenes[shot.scene](env, shot.words, { shot, title: "x" }));
    g.calls = 0; const before = made.length; painters.get(shot)(g, t); frames.push({ t, stop: shot.stop, calls: g.calls, made: made.length - before });
  }
  return frames;
}

test("a view is ready before the cut, so nothing stops for it", () => {
  const shots = load().script({ lines: song, duration: DURATION }), cuts = shots.filter((s, i) => i && s.stop !== shots[i - 1].stop && ["meadow", "poppies", "shore", "village"].includes(s.stop));
  for (const rate of [144, 60, 50, 41, 40, 30, 24]) for (const cut of cuts) {
    const frames = play(Math.max(0, cut.from - 4.6), cut.from + 0.5, rate), after = frames.filter((f) => f.t >= cut.from);
    assert.ok(Math.max(...after.map((f) => f.made)) <= 12, `${cut.stop} at ${rate} a second: ${Math.max(...after.map((f) => f.made))} pictures in one frame`);
  }
});

test("the opening looks up without a stop, and boards are used again", () => {
  const first = play(0, 12); first.forEach((f) => assert.ok(f.t < 0.1 || f.made <= 12, `${f.made} pictures in one frame at ${f.t.toFixed(2)}`));
  const fast = play(0, 2, 360).filter((f) => f.t > 1).reduce((n, f) => n + f.made, 0); assert.ok(fast <= 6, `${fast} new boards in a second of blur on a 360 Hz screen`);
  const s = load().script({ lines: song, duration: DURATION }).find((x) => x.stop === "poppies"), made = play(s.from + 1, s.from + 7).filter((f) => f.t > s.from + 4).reduce((n, f) => n + f.made, 0);
  assert.ok(made <= 25, `${made} new boards in three seconds of the same field`);
});

test("the land, the grass and the rain are moved, not drawn again", () => {
  const shots = load().script({ lines: song, duration: DURATION });
  for (const stop of ["pane", "meadow", "alps", "pass", "poppies", "mist", "storm", "berth", "shore", "village"]) {
    const s = shots.filter((x) => x.stop === stop).at(-1), at = s.from + 0.6, calls = play(at, at + 0.2).slice(1).map((f) => f.calls).sort((a, b) => a - b);
    assert.ok(calls[calls.length >> 1] < 200, `${stop}: ${calls[calls.length >> 1]} calls a frame`);
  }
});

test("the worker packs the moving planes into each landscape and playback stays within it", () => {
  let boards = 0;
  const art = real((width, height) => {
    const g = paper(); boards++;
    return (g.canvas = { width, height, getContext: () => g });
  });
  // Odd heights exercise the rounding at the border between the sky and foreground.
  for (const [v, layers] of [[0, 2], [1, 3], [2, 2], [4, 2], [5, 0], [6, 2], [7, 1], [8, 3], [9, 2], [10, 2]]) {
    const cv = (art.cache[v] = art.createPlate(v, 135)), before = boards, rows = new Set(), g = paper();
    g.drawImage = (source, x, y, w, h, dx, dy, dw, dh) => {
      assert.equal(source, cv);
      assert.ok([x, y, w, h, dx, dy, dw, dh].every(Number.isFinite));
      assert.ok(x >= 0 && y >= 0 && x + w <= cv.width && y + h <= cv.height, "source rectangle within landscape " + v);
      if (y >= 135) rows.add(y);
    };
    for (const t of [0.35, 29, 1.2]) {
      art.far(g, cv, v, t, 1.85);
      if (v === 1 || v === 8) art.meadow(g, t, 1.85, v === 8);
      if (v === 4) art.blooms(g, t, 1.85);
      if ([0, 2, 6, 9, 10].includes(v)) art.track(g, v, t, 1.85);
    }
    assert.equal(rows.size, layers, "all foreground layers used at stop " + v);
    assert.equal(boards, before, "no new scenery boards at stop " + v);
  }
});

test("with Reduce Motion, pictures of earlier views and sizes are let go", () => {
  const style = load(), shots = style.script({ lines: song, duration: DURATION }); shots.forEach((s, i) => (s.next = shots[i + 1]));
  for (const [W, H, dpr, most] of [[2560, 1440, 1, 300], [390, 844, 2, 190]]) for (const size of [1, 0.93]) {
    const h = Math.round(H * size), g = paper(); g.canvas = { width: W * dpr, height: h * dpr };
    // As the app does, a view with nobody singing shows the title.
    for (const shot of shots) style.scenes.still({ W, H: h, dpr }, shot.words.length ? shot.words : [{ text: "x", start: 1e9, end: 1e9, space: true }], { shot, title: "x" })(g, shot.from + 1);
    assert.ok(seatArt.pieces.size <= most, `${W}x${h}: ${seatArt.pieces.size} pictures kept`);
  }
  const old = [...seatArt.pieces.keys()].filter((k) => [1440, Math.round(1440 * 0.93)].includes(+k.split("/").pop()));
  assert.equal(old.length, 0, "nothing is left from the bigger window");
});
