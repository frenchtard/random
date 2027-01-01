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

