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
  for (const [i,scene] of Object.keys(film.scenes).entries()) for (let n=0;n<4;n++) {
    const words = ["alone","dusk"].includes(scene) ? [] :
      [{text:"side",start:.4,end:.9,space:true},{text:"effect",start:1,end:1.55,space:true}];
    const p = shot(scene,words,n,...(i%2 ? [390,844] : [1366,768]));
    const picture = paint(p.art,2);
    assert.ok(picture.length && !picture.some(([op])=>op==="fillText"),scene);
    assert.equal(paint(p.lyrics,.1).filter(([op])=>op==="fillText" || op==="drawImage").length,0,scene);
    for (let k=0;k<12;k++) paint(p,.3+k*.01); // foil letters are inflated one a frame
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


// Follow the transforms, to know where on the screen a letter ends up.
function surveyor() {
  let film, m=[1,0,0,1,0,0], seen=[];
  const stack=[], times=([a,b,c,d,e,f],[A,B,C,D,E,F])=>[a*A+c*B,b*A+d*B,a*C+c*D,b*C+d*D,a*E+c*F+e,b*E+d*F+f];
  const apply=(...o)=>{m=times(m,o);};
  const note=(text,x,y)=>seen.push({text,x:m[0]*x+m[2]*y+m[4],y:m[1]*x+m[3]*y+m[5]});
  const pen=new Proxy({
    save(){stack.push(m);}, restore(){m=stack.pop();}, translate:(x,y)=>apply(1,0,0,1,x,y), scale:(x,y)=>apply(x,0,0,y,0,0),
    rotate:a=>apply(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0), transform:apply,
    // About the proportions of the real lettering.
    measureText:text=>({width:text.length*52,actualBoundingBoxLeft:0,actualBoundingBoxRight:text.length*52,actualBoundingBoxAscent:80,actualBoundingBoxDescent:24}),
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}), getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    createPattern:()=>"grain", createLinearGradient:()=>({addColorStop(){}}), createRadialGradient:()=>({addColorStop(){}}),
    fillText:(text,x,y)=>note(text,x+26,y-30), drawImage:(image,x,y,w,h)=>{if(w)note("foil",x+w/2,y+h/2);},
  },{get:(o,k)=>o[k] ?? (()=>{}),set:()=>true});
  const kit={TAU:2*Math.PI,lerp:(a,b,t)=>a+(b-a)*t,clamp:x=>Math.max(0,Math.min(1,x)),says:w=>w.sung ?? w.text,lag:(w,k)=>k*.05};
  vm.runInNewContext(fs.readFileSync(require.resolve("../songs/heart.js"),"utf8"),{Show:{tailor(make){film=make(kit);}},
    document:{createElement:()=>({getContext:type=>type==="2d" ? pen : null})}});
  return {film,letters(p,t){m=[1,0,0,1,0,0];seen=[];p.lyrics(pen,t);return seen;}};
}

test("Borrowed Air has the camera on every word by the time it's sung, whatever the staging or the screen", () => {
  const {film,letters}=surveyor(), line="maybe some paper moons belong to another harbour".split(" ");
  const words=line.map((text,i)=>({text,start:1+i*.6,end:1.55+i*.6,over:.05*(text.length-1),space:true}));
  for (const [W,H] of [[2560,1440],[390,844]]) for (const scene of Object.keys(film.scenes)) for (let n=0;n<4;n++) {
    if (["alone","plenty","dusk"].includes(scene)) continue;
    const p=film.scenes[scene]({W,H},words,{shot:{scene,n,from:0,until:9},until:9,title:"Sample"});
    for (let k=0;k<40;k++) letters(p,.5+k*.001); // foil letters are inflated one a frame
    for (const w of words) for (let k=0;k<w.text.length;k++) {
      // Rows can be drawn in any order, so look for the letters that weren't there a moment ago.
      const t=w.start+k*.05, old=letters(p,t-.001), all=letters(p,t+.001);
      const fresh=all.filter(l=>!old.some(o=>o.text===l.text&&Math.hypot(o.x-l.x,o.y-l.y)<.01*W));
      assert.equal(all.length,old.length+1,`${scene} ${n}: one more letter for "${w.text}"`);
      for (const l of fresh) assert.ok(l.x>0&&l.x<W&&l.y>-.02*H&&l.y<1.02*H,
        `${scene} ${n} at ${W}: "${l.text}" of "${w.text}" is at ${(l.x/W).toFixed(2)}, ${(l.y/H).toFixed(2)}`);
    }
  }
});
