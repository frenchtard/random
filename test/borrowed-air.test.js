// Run with node --test. Render with a recording 2D context and no WebGL.
// Use original placeholder cues to test order, edits and arbitrary seek points.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function rehearsal() {
  let film;
  const calls = [];
  const pen = {
    measureText(text) {
      return { width: text.length * 22, actualBoundingBoxLeft: 0,
        actualBoundingBoxRight: text.length * 22, actualBoundingBoxAscent: 32, actualBoundingBoxDescent: 9 };
    },
    createImageData(w,h) { return { data: new Uint8ClampedArray(w*h*4) }; },
    getImageData(x,y,w,h) { return this.createImageData(w,h); },
    putImageData() {}, createPattern() { return "grain"; },
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
  };
  for (const op of ["fillRect","save","restore","translate","rotate","scale","fillText","strokeText","drawImage",
    "transform","beginPath","closePath","moveTo","lineTo","fill","stroke","quadraticCurveTo"]) {
    pen[op] = (...args) => {
      for (const arg of args) if (typeof arg === "number") assert.ok(Number.isFinite(arg),op);
      calls.push([op,...args.map(a => typeof a === "object" ? "image" : a)]);
    };
  }
  const kit = { TAU: 2*Math.PI, lerp: (a,b,t)=>a+(b-a)*t, clamp: x=>Math.max(0, Math.min(1,x)),
    says: w=>w.sung ?? w.text, lag: (w,k)=>k*.05 };
  const ctx = {
    Show: { tailor(make) { film = make(kit); } },
    document: { createElement: () => ({ getContext: type => type === "2d" ? pen : null }) }
  };
  vm.runInNewContext(fs.readFileSync(require.resolve("../songs/heart.js"), "utf8"),ctx);
  const paint = (fn,t) => { calls.length=0; fn(pen,t); return calls.slice(); };
  const shot = (scene,words,n=0,W=1366,H=768) =>
    film.scenes[scene]({ W,H },words,{ shot:{ scene, n, from:0, until:5 }, until:5, title:"Sample" });
  return { film, paint, shot };
}

test("Borrowed Air separates the picture and timed text in every shot, including on 2D devices", () => {
  const {film,paint,shot} = rehearsal();
  for (const [i,scene] of Object.keys(film.scenes).entries()) {
    const words = ["alone","dusk"].includes(scene) ? [] :
      [{text:"side",start:.4,end:.9,space:true},{text:"effect",start:1,end:1.55,space:true}];
    const p = shot(scene,words,i%3,390,844);
    const picture = paint(p.art,2);
    assert.ok(picture.length && !picture.some(([op])=>op==="fillText"),scene);
    assert.equal(paint(p.lyrics,.1).filter(([op])=>op==="fillText" || op==="drawImage").length,0,scene);
    const two = paint(p,2);
    paint(p,4.87);
    assert.deepEqual(paint(p,2),two,scene+" must seek deterministically");
    assert.equal(two.filter(([op])=>op==="save").length,two.filter(([op])=>op==="restore").length,scene);
  }
});

test("Borrowed Air honours manual spellings and per-letter lag without modifying a source cue", () => {
  const {film,paint,shot} = rehearsal();
  const word = Object.freeze({text:"unmodified",sung:"été",start:1,end:2,yours:true,over:.1,space:true});
  const [cut] = film.script({lines:[{line:1,words:[word],end:2}],duration:3});
  const p = shot(cut.scene,cut.words);
  const at=t=>paint(p.lyrics,t).filter(([op])=>op==="fillText").map(c=>c[1]).join("");
  assert.equal(at(.99),"");
  assert.equal(at(1.04),"é");
  assert.equal(at(1.22),"été");
  assert.equal(word.text,"unmodified");
});

test("Borrowed Air makes the foil from the edited word, including punctuated non-ASCII letters", () => {
  const {paint,shot} = rehearsal();
  const at = p => paint(p.lyrics,3).filter(([op])=>op==="drawImage").length;
  const make = sung => shot("others",[{text:"heart",sung,yours:true,start:1,end:2.5}]);
  assert.equal(at(make("é!")),2);
  assert.equal(at(make("étoile")),6);
});

const Studio = require("../studio.js");
const cue = (...tokens) => ({
  start: tokens[0][1], end: tokens.at(-1)[2],
  words: tokens.map(([text, start, end], i) => ({ text, start, end, space: i < tokens.length - 1 })),
});

test("Dragging a short final word in Studio keeps it visible until the next line", () => {
  const { film, paint } = rehearsal();
  const original = [cue(["slow",1,1.5],["tip",1.5,2]), cue(["again",2,3])];
  const edit = Studio.edit(original);
  edit.commit(Studio.moved(edit.lines,0,1,1.9,4), "drag", 100);
  const shots = film.script({lines:edit.lines,duration:4});
  const visible = t => {
    const s = shots.filter(x => x.from <= t).at(-1);
    const p = film.scenes[s.scene]({W:2560,H:1030},s.words,{shot:s,until:s.until});
    return paint(p.lyrics,t).filter(([op])=>op==="fillText").map(c=>c[1]).join("");
  };
  assert.equal(visible(1.86),"slow");
  assert.equal(visible(1.97),"slowtip");
  assert.equal(visible(2.07),"again");
  assert.equal(shots[0].until,shots[1].from);
  assert.equal(original[0].words[1].start,1.5);
});

test("An internal cut uses only the gap the Studio edit leaves before the next word", () => {
  const {film} = rehearsal();
  const edit = Studio.edit([cue(["wrong",1,1.5],["to",1.5,1.8],["pause",2,3])]);
  edit.commit(Studio.moved(edit.lines,0,1,1.1,5), "drag", 100);
  const [before,after] = film.script({lines:edit.lines,duration:5});
  assert.equal(before.scene,"wrong");
  assert.equal(after.scene,"help");
  assert.equal(after.from,1.1);
  assert.equal(before.until,after.from);
  const gap = film.script({lines:[cue(["wrong",1,1.1],["to",1.5,2])],duration:4});
  assert.equal(gap[1].from,1.5-.13);
});

test("Studio moves and undo restore both the foil and the response to its cue", () => {
  const {film,paint} = rehearsal();
  const line = cue(["No",1,1.3],["Other",1.3,1.7],["Heart",1.7,2.4]);
  Object.assign(line.words[2],{yours:true,sung:"Air!"});
  const editor = Studio.edit([line]);
  function plan() {
    const [s] = film.script({lines:editor.lines,duration:4});
    return film.scenes[s.scene]({W:1280,H:510},s.words,{shot:s,until:s.until});
  }
  const glyphs = (p,t) => paint(p.lyrics,t).filter(([op])=>op==="drawImage").length;
  const before = plan(), picture = paint(before.art,2);
  assert.equal(glyphs(before,2),4);
  editor.commit(Studio.moved(editor.lines,0,2,2.15,4),"drag",100);
  const moved = plan();
  assert.equal(glyphs(moved,2),0);
  assert.equal(glyphs(moved,2.35),4);
  assert.notDeepEqual(paint(moved.art,2),picture);
  editor.undo();
  assert.equal(glyphs(plan(),2),4);
  assert.deepEqual(paint(plan().art,2),picture);
});
