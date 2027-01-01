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
  const kit={TAU:2*Math.PI,lerp:(a,b,t)=>a+(b-a)*t,clamp:x=>Math.max(0,Math.min(1,x)),says:w=>w.sung ?? w.text,lag:(w,k)=>k*(w.over||0)/Math.max(1,w.text.length-1)};
  vm.runInNewContext(fs.readFileSync(require.resolve("../songs/heart.js"),"utf8"),{Show:{tailor(make){film=make(kit);}},
    document:{createElement:()=>({getContext:type=>type==="2d" ? pen : null})}});
  return {film,letters(p,t){m=[1,0,0,1,0,0];seen=[];p.lyrics(pen,t);return seen;}};
}

/** Every letter has to be inside the frame when it's sung, and every word as a whole once its last letter has faded in. */
function watch(letters,make,words,[W,H],what) {
  const p=make(), order=[];
  for (let k=0;k<40;k++) letters(p,words[0].start-.1+k*.001); // foil letters are inflated one a frame
  const inside=(l,w,t)=>assert.ok(l.x>-.01*W&&l.x<1.01*W&&l.y>-.02*H&&l.y<1.02*H,
    `${what} at ${W}: "${l.text}" of "${w.text}" is at ${(l.x/W).toFixed(2)}, ${(l.y/H).toFixed(2)} at ${t.toFixed(2)} s`);
  for (const w of words) for (let k=0;k<w.text.length;k++) {
    // Rows can be drawn in any order, so look for the letter that wasn't there a moment ago.
    const t=w.start+k*w.over/Math.max(1,w.text.length-1), old=letters(p,t-.001), all=letters(p,t+.001);
    assert.equal(all.length,old.length+1,`${what}: one more letter for "${w.text}"`);
    let i=0;
    while (i<old.length&&old[i].text===all[i].text&&Math.hypot(old[i].x-all[i].x,old[i].y-all[i].y)<.01*W) i++;
    order.splice(i,0,{w,t}); inside(all[i],w,t);
  }
  for (const w of words) for (const t of [w.start+w.over+.001,w.start+w.over+.1]) {
    const there=order.filter(o=>o.t<t), all=letters(p,t);
    assert.equal(all.length,there.length,`${what}: the letters at ${t}`);
    all.forEach((l,i)=>{if(there[i].w===w)inside(l,w,t);});
  }
}
const STAGINGS={ask:3,lover:4,shine:4,lose:2,another:3,others:3}; // the other scenes have one
const SCREENS=[[2560,1440],[1280,800],[390,844],[820,1180],[844,390],[3440,1440]];
const sing=(line,pace,at=.33)=>line.split(" ").map((text,i)=>({text,start:at+i*pace,end:at+(i+.92)*pace,over:Math.min(.05*(text.length-1),pace*.6),space:true}));

test("Borrowed Air has the camera on every word as it's sung, whatever the line, the pace, the staging or the screen", () => {
  const {film,letters}=surveyor(), calm=["alone","plenty","dusk"];
  const lines=["oh","paper moon","some paper moons","maybe some paper moons belong to another harbour","a b c d e f g h i j k l","unbelievable circumstances",
    "all the little paper lanterns on the long way home tonight","belongs to","belongs to another","she belongs to another","well now her kettle belongs to another"];
  for (const scene of Object.keys(film.scenes)) if (!calm.includes(scene)) for (const line of lines) for (const pace of [.22,.6,1.1]) for (const size of SCREENS) for (let n=0;n<(STAGINGS[scene]||1);n++) {
    const words=sing(line,pace), until=words.at(-1).end+.8;
    watch(letters,()=>film.scenes[scene]({W:size[0],H:size[1]},words,{shot:{scene,n,from:0,until},until,title:"Sample"}),words,size,`${scene} ${n}, "${line}" at ${pace}`);
  }
});

test("Borrowed Air keeps a three-word line in the frame, also when you jump straight into it", () => {
  for (const size of SCREENS) {
    const {film,letters}=surveyor(), words=[1,1.6,2.2,7,7.6,8.2].map((start,i)=>({text:["belongs","to","another"][i%3],start,end:start+.55,over:.05*(["belongs","to","another"][i%3].length-1),space:true}));
    const cuts=film.script({lines:[{line:0,words:words.slice(0,3),end:2.75},{line:1,words:words.slice(3),end:8.75}],duration:12}).filter(s=>s.scene==="another");
    assert.equal(cuts.map(s=>s.n).join(),"0,1");
    for (const cut of cuts) {
      const make=()=>film.scenes.another({W:size[0],H:size[1]},cut.words,{shot:cut,until:cut.until,title:"Sample"}), from=cut.words[0].start;
      const jumped=letters(make(),from+.3); // a fresh scene, as after a seek
      assert.equal(jumped.length,7);
      for (const l of jumped) assert.ok(l.x>0&&l.x<size[0]&&l.y>0&&l.y<size[1],`${cut.n} at ${size[0]}: ${l.text} after a jump`);
      watch(letters,make,cut.words,size,`another ${cut.n}`);
    }
  }
});

test("Borrowed Air keeps whole words in the frame when a line is quick in one place and slow in another", () => {
  const line=(texts,starts,overs)=>texts.split(" ").map((text,i)=>({text,start:starts[i],end:starts[i+1]??starts[i]+.6,over:overs[i],space:true}));
  const quickStart=line("she belongs to another",[1,1.2,1.4,2.4],[.1,.18,.05,.3]);
  for (const size of SCREENS) {
    const {film,letters}=surveyor();
    const [cut]=film.script({lines:[{line:0,words:quickStart,end:3}],duration:6}).filter(s=>s.scene==="another");
    for (const n of [0,1,2]) {
      const make=()=>film.scenes.another({W:size[0],H:size[1]},cut.words,{shot:{...cut,n},until:cut.until,title:"Sample"});
      watch(letters,make,cut.words,size,`another ${n}`);
      for (const t of [1.381,1.471]) { // straight into the middle word
        const all=letters(make(),t);
        assert.equal(all.length,t<1.4?10:12);
        for (const l of all) assert.ok(l.x>0&&l.x<size[0]&&l.y>0&&l.y<size[1],`another ${n} at ${size[0]}: ${l.text} at ${t}`);
      }
    }
    // A burst in the middle of the second stop.
    const burst=line("well now her kettle belongs to another",[.3,.5,1.4,1.6,1.8,3.3,4.06],[.17,.28,.14,.07,.46,.12,.08]);
    for (const n of [0,1,2]) watch(letters,()=>film.scenes.another({W:size[0],H:size[1]},burst,{shot:{scene:"another",n,from:0,until:5.5},until:5.5,title:"Sample"}),burst,size,`another ${n}, burst`);
    // And any mixture of quick and slow words.
    let seed=7; const dice=()=>(seed=seed*16807%2147483647)/2147483647;
    for (const scene of ["low","help","another","lover","lose","ramble","wrong"]) for (let round=0;round<60;round++) {
      let t=.3;
      const words=["she belongs to another","well now her kettle belongs to another","some paper moons go under","belongs to another"][round%4].split(" ").map(text=>{
        const long=[.16,.2,.3,.5,.9,1.6][Math.floor(dice()*6)], start=t, over=Math.min(.14*(text.length-1),long*(.3+.6*dice()));
        t+=long+(dice()<.2?.6:0);
        return {text,start,end:start+long,over,space:true};
      });
      const until=words.at(-1).end+.8, n=round%(STAGINGS[scene]||1);
      watch(letters,()=>film.scenes[scene]({W:size[0],H:size[1]},words,{shot:{scene,n,from:0,until},until,title:"Sample"}),words,size,
        `${scene} ${n}, ${words.map(w=>`${w.text} ${w.start.toFixed(2)}+${w.over.toFixed(2)}`).join(", ")}`);
    }
  }
});
