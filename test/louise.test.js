// Compare synthetic cues with the cuts the player can actually reach.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");

const ctx = vm.createContext({ Moves: { ACTS: {} }, Path2D: class {}, document: { createElement: () => ({ getContext: () => ({}) }) } });
ctx.window = ctx;
const load = (file) => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), ctx, { filename: file });
load("show.js");
let film, dice, tools;
const register = ctx.Show.tailor;
ctx.Show.tailor = (make) => register((kit) => { tools = kit; dice = kit.dice; film = make(kit); return film; });
load("songs/louise.js");

function phrase(line, start, end, text, chorus = false) {
  const tokens = text.split(" "), at = (i) => start + (end - start) * i / tokens.length;
  const words = tokens.map((text, i) => ({ text, start: at(i), end: at(i + 1), space: true }));
  return { line, start, end, text, label: text, words, chorus };
}

const cues = (list) => Array.from(list).flatMap((s) => Array.from(s.words, (w) => [w.text, w.start, w.end, w.space, w.sung, w.yours]));
function check(lines, duration) {
  const original = structuredClone(lines);
  for (const tall of [true, false]) {
    const shots = film.script({ lines, duration, tall, roll: dice(16) });
    assert.deepEqual(lines, original, "replanning must leave the source untouched");
    assert.deepEqual(cues(shots), cues(original), "every cue once, in source order, including edits");
    for (const [i, s] of shots.entries()) {
      const cut = shots[i + 1]?.from ?? duration;
      assert.ok(s.from < cut, "each shot must be reachable before playback ends");
      for (const w of s.words) {
        assert.ok(s.from <= w.start + 1e-8, w.text + " already started before its shot");
        assert.ok(w.end <= cut + 1e-8, w.text + " cut short by the next shot");
      }
    }
  }
}

test("Louise keeps a short last syllable when the next phrase touches it", () => {
  const a = phrase(0, 1, 1.12, "turn left"), b = phrase(0, 1.12, 2, "blue glass");
  a.label = b.label = "turn left blue glass";
  check([a, b], 2.5);
});

test("Louise keeps simultaneous voices visible for both cue intervals", () => {
  check([phrase(0, 1, 1.7, "rose"), phrase(1, 1, 1.3, "cobalt"), phrase(2, 1.7, 2.3, "silver")], 3);
});

test("Louise lets a short answer start immediately after the final chorus", () => {
  const hook = phrase(0, 2, 3, "last frame", true), answer = phrase(1, 3, 3.14, "click");
  check([hook, answer], 3.14);
  check([hook, answer], 3.21);
  check([hook, answer], 15);
});

test("Louise carries spelling edits and spacing through a return and the exit", () => {
  const lines = [phrase(0, 1, 2, "light", true), phrase(1, 3, 4, "blue ink"), phrase(2, 5, 6, "light", true), phrase(3, 7, 8, "one print")];
  Object.assign(lines[2].words[0], { sung: "Lumière", yours: true });
  Object.assign(lines[3].words[0], { sung: "l’", yours: true, space: false });
  check(lines, 12);
});

test("three views of her name lead into one continuous departure, even across lyric cuts", () => {
  const lines = [
    phrase(0, 0, 1, "Louise", true), phrase(1, 2, 3, "Louise", true), phrase(2, 4, 5, "Louise", true),
    phrase(3, 5, 6, "the coin"), phrase(4, 7, 8, "fell through"),
  ];
  const shots = film.script({ lines, duration: 12, roll: dice(0) });
  assert.deepEqual(Array.from(shots, (s) => s.scene), ["name", "sheet", "lenses", "leaving", "leaving"]);
  assert.equal(shots[3].departure, 5);
  assert.equal(shots[4].departure, shots[3].departure);
  assert.equal(shots[4].stop, 12);
});

test("the print holds no lettering and a correction lands on its cue after a rewind", () => {
  const log = [], ink = (s) => log.push(s);
  const surface = new Proxy({
    fillText: ink, strokeText: ink, measureText: (s) => ({ width: 84 * s.length }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
  }, { get: (o, k) => k in o ? o[k] : () => {} });
  const canvas = () => ({ getContext: () => surface });
  let style;
  const saved = ctx.Show.tailor;
  ctx.Show.tailor = (make) => { style = make({ ...tools, board: canvas, plate: () => null }); };
  try { load("songs/louise.js"); } finally { ctx.Show.tailor = saved; }
  const l = phrase(0, 1, 2, "pale glass");
  l.words[1].sung = "bleuâtre";
  const shot = { scene: "sheet", words: l.words, from: 0, until: 3, index: 0 };
  const paint = style.scenes.sheet({ W: 390, H: 844 }, l.words, { shot });
  const at = (t) => { log.length = 0; paint.lyrics(surface, t); return [...new Set(log)]; };
  paint.art(surface, 1.85);
  assert.deepEqual(log, []);
  assert.deepEqual(at(1.5), ["pale", "bleuâtre"]);
  assert.deepEqual(at(0.95), []);
  assert.deepEqual(at(1.49), ["pale"]);
});

test("Cat Eyes fills long instrumental gaps without swallowing the next pickup", () => {
  const lines = [phrase(1,0,1.3,"past"), phrase(2,20,20.18,"here"), phrase(3,34,35,"later")];
  const shots = film.script({lines, duration:40});
  const inserts = shots.filter(q=>q.interlude!=null);
  assert.ok(inserts.some(s=>s.until===shots.find(p=>p.words[0]?.text==="here").from));
  assert.ok(inserts.some(s=>s.from>21 && s.until<=34));
  assert.ok(inserts.every(s=>!s.words.length && s.until-s.from>=3));
  assert.ok(shots.every(s=>s.until>s.from && film.scenes[s.scene]));
  check(lines,40);
});

test("Cat Eyes keeps the two lenses live through an edit, held note and rewind", () => {
  const seen = [];
  const pen = new Proxy({
    fillText: s=>seen.push(s),
    measureText: s=>({width:s.length*60,actualBoundingBoxAscent:80,actualBoundingBoxDescent:20})
  }, {get:(o,k)=>k in o?o[k]:()=>{}});
  for (const [W,H] of [[2560,1440],[390,844],[844,390]]) {
    const {words}=phrase(0,1,3,"left right");
    Object.assign(words[1], {sung:"bleu",over:.6,yours:true});
    const make=()=>film.scenes.lenses({W,H},words,{shot:{scene:"lenses",from:0,until:3}});
    const show=(p,t)=>{seen.length=0; p.lyrics(pen,t); return seen.slice();};
    const first=make();
    assert.deepEqual(show(first,2.1),["left","b"]);
    assert.deepEqual(show(first,2.7),["left","bleu"]);
    assert.deepEqual(show(first,1.9),["left"]);
    words[1].sung="rose";
    assert.deepEqual(show(make(),2.9),["left","rose"]);
    assert.equal(words[1].text,"right");
  }
});

test("Cat Eyes draws every scene without photographs or lettering in the art layer", () => {
  let n=0, depth=0, printed=0;
  const g = new Proxy({
    fillText(){printed++;}, strokeText(){printed++;}, save(){depth++;}, restore(){depth--;},
    measureText:s=>({width:s.length*67}),
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    createPattern:()=>"test-pattern",
  },{ get:(o,k)=>k in o?o[k]:(...args)=>{
    n++;
    for (const value of args) if(typeof value==="number") assert.ok(Number.isFinite(value),String(k));
  }});
  let style;
  const saved=ctx.Show.tailor;
  ctx.Show.tailor=make=>{style=make({...tools,plate:()=>assert.fail("Unexpected photo plate"),board:()=>({getContext:()=>g})});};
  try { load("songs/louise.js"); } finally {ctx.Show.tailor=saved;}
  assert.equal(style.photos.length,0);
  for(const key of Object.keys(style.scenes)) {
    const {words}=phrase(0,.5,2,"side effect");
    const s={from:0,until:3,scene:key,words};
    const p=style.scenes[key]({W:1280,H:720},words,{shot:s});
    n=printed=0;
    p.art(g,1.8);
    assert.ok(n>0,key);
    assert.equal(printed,0,key);
    p.lyrics(g,.25);
    assert.equal(printed,0,key);
    p.lyrics(g,1.8);
    assert.ok(printed>0,key);
    assert.equal(depth,0,key);
  }
});

test("The contact sheet reuses four ink drawings while the script stays editable", () => {
  let buffers=0, letters=0;
  const g=new Proxy({
    fillText(){letters++;}, strokeText(){letters++;},
    measureText:s=>({width:s.length*68}),
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    createPattern:()=>"test-pattern",
  }, {get:(o,k)=>k in o?o[k]:()=>{}});
  let style;
  const saved=ctx.Show.tailor;
  ctx.Show.tailor=make=>{style=make({...tools,board:(w,h)=>{
    if (w>300)buffers++;
    return {getContext:()=>g};
  }});};
  try { load("songs/louise.js"); } finally {ctx.Show.tailor=saved;}
  for(const [W,H] of [[2560,1440],[390,844]]){
    const words=phrase(0,0,1,"Louise").words;
    const paint=style.scenes.sheet({W,H},words,{shot:{scene:"sheet",from:0,until:5}});
    letters=0;
    for(const t of [0,.5,2.1,4.2,.3])paint.art(g,t);
    assert.equal(buffers,4);
    assert.equal(letters,0);
    paint.lyrics(g,.5);
    assert.ok(letters>0);
  }
});

test("Cat Eyes plays a line another way when it comes round again", () => {
  const verse = ["dance with the lamp", "one puppy waits", "hell is a hallway"];
  const lines = [...verse, ...verse].map((text, i) => phrase(i, 1 + i * 3, 3.5 + i * 3, text));
  const shots = film.script({ lines, duration: 20 }).filter((s) => s.words.length);
  const look = (s) => [s.scene, s.play, s.lone].join();
  for (const [i, s] of shots.slice(0, 3).entries()) {
    assert.equal(shots[i + 3].label, s.label);
    assert.notEqual(look(shots[i + 3]), look(s), s.label);
  }
  check(lines, 20);
});

test("Cat Eyes opens and closes an instrumental in different places each time", () => {
  const lines = [phrase(0, 24, 27, "paper boats"), phrase(1, 30, 33, "green glass")];
  const shots = film.script({ lines, duration: 75 });
  const intro = shots.filter((s) => s.until <= 24), outro = shots.filter((s) => s.from > 33);
  const look = (s) => [s.scene, s.play, s.place, s.interlude % 3].join();
  for (const list of [intro, outro]) {
    assert.ok(list.length >= 4);
    assert.equal(new Set(Array.from(list, look)).size, list.length);
    assert.ok(list.every((s) => !s.words.length && s.until - s.from < 16));
  }
  assert.equal(shots.at(-1).scene, "leaving");
  assert.equal(shots.at(-1).until, 75);
  // With little left to play there's only time for the goodbye.
  assert.deepEqual(Array.from(film.script({ lines, duration: 40 }), (s) => s.scene).slice(-1), ["leaving"]);
  check(lines, 75);
  // A few more lines after the last chorus, then a long way out: they part once, and only once.
  const late = [phrase(0, 1, 3, "Louise", true), phrase(1, 4, 6, "green glass"), phrase(2, 7, 9, "blue glass"), phrase(3, 10, 12, "no glass")];
  assert.equal(film.script({ lines: late, duration: 50 }).filter((s) => s.scene === "cats" && s.play === 4).length, 1);
  check(late, 50);
});

test("Cat Eyes keeps every sung letter on the screen", () => {
  let m, stack = [], seen = [];
  const apply = (a, b, c, d, e, f) => {
    const [A, B, C, D, E, F] = m;
    m = [A * a + C * b, B * a + D * b, A * c + C * d, B * c + D * d, A * e + C * f + E, B * e + D * f + F];
  };
  const size = (s) => ({ width: s.length * 50, actualBoundingBoxLeft: 0, actualBoundingBoxRight: s.length * 50, actualBoundingBoxAscent: 74, actualBoundingBoxDescent: 21 });
  const g = new Proxy({
    save: () => stack.push(m), restore: () => { m = stack.pop(); },
    translate: (x, y) => apply(1, 0, 0, 1, x, y), scale: (x, y) => apply(x, 0, 0, y, 0, 0),
    rotate: (r) => apply(Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0), transform: apply,
    measureText: size,
    fillText(s, x, y) {
      for (const [X, Y] of [[x, y - 74], [x + s.length * 50, y - 74], [x, y + 21], [x + s.length * 50, y + 21]])
        seen.push([s, m[0] * X + m[2] * Y + m[4], m[1] * X + m[3] * Y + m[5]]);
    },
  }, { get: (o, k) => k in o ? o[k] : () => {} });
  const plays = { leader: 2, cats: 5, dance: 3, bed: 2, heart: 3, whisper: 2, pair: 2, facade: 2, tricolour: 2 };
  for (const [W, H] of [[2560, 1440], [3440, 1440], [390, 844], [844, 390], [820, 1180]])
    for (const scene of Object.keys(film.scenes)) for (let play = 0; play < (plays[scene] || 1); play++) for (const n of [0, 1])
      for (const line of ["oh", "paper boats", "extraordinarily", "one two three four five six seven eight nine ten"]) for (const pace of [0.2, 0.9]) for (const spare of [0.02, 1.2]) for (const lead of [0, 0.15]) {
        const words = phrase(0, lead, lead + pace * line.split(" ").length, line).words, sung = words.at(-1).end, until = sung + spare;
        const paint = film.scenes[scene]({ W, H }, words, { shot: { scene, play, n, words, from: 0, until, stop: until + 9 }, until });
        // Late to early, as after a rewind, down to the frame a word is first sung on.
        for (const t of [sung, ...words.flatMap((w) => [Math.min(w.end, w.start + 0.5), w.start + 0.033, w.start])]) {
          m = [1, 0, 0, 1, 0, 0]; stack = []; seen = [];
          paint.lyrics(g, t);
          assert.ok(seen.length, `${scene}${play} shows nothing at ${t}`);
          for (const [s, x, y] of seen)
            assert.ok(x > -0.03 * W && x < 1.03 * W && y > -0.03 * H && y < 1.03 * H, `${scene}${play} ${W}x${H} "${line}" lead ${lead} at ${t}: ${s} at ${x | 0},${y | 0}`);
        }
      }
});

test("Cat Eyes cuts to the glasses on the word when the line before leaves no gap", () => {
  // The cue before ends where this one starts, so the shot can't open any earlier.
  const before = phrase(0, 0.2, 1, "green kettle"), now = phrase(1, 1, 1.05, "my attention");
  const shots = film.script({ lines: [before, now], duration: 3 }), shot = shots.find((s) => s.words[0] === now.words[0]);
  assert.equal(shot.scene, "lenses");
  assert.equal(shot.from, 1);
  check([before, now], 3);
});
