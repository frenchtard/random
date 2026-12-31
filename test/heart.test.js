// Room for Two runs from supplied events. No recording or lyric file is required.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), vm = require("node:vm"), path = require("node:path");
const load = (name) => fs.readFileSync(path.join(__dirname, "..", name), "utf8");

function film() {
  let style;
  const seen = [];
  const gradient = () => ({ addColorStop() {} });
  // Text printed on a curved surface still belongs to the canvas
  // receiving that surface. Follow the letters through drawImage too.
  function context(out) {
    return new Proxy({
      fillText: x=>out.push(x), strokeText: x=>out.push(x),
      drawImage: cv=>{if(cv.words)out.push(...cv.words)},
      getTransform: () => ({ a: 1 }),
      measureText: x=>({width:x.length*52,actualBoundingBoxAscent:73,actualBoundingBoxDescent:10}),
      getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      createLinearGradient:gradient, createRadialGradient:gradient,
    }, {get:(o,k)=>k in o?o[k]:()=>{}});
  }
  const g=context(seen);
  function surface(){
    const words=[], pen=context(words);
    return {getContext:()=>pen,words};
  }
  const ctx = vm.createContext({
    Moves: { ACTS: {} },
    document: { createElement: surface },
    Image: class { decode() { return Promise.resolve(); } },
    Path2D: class { moveTo() {} lineTo() {} closePath() {} arc() {} rect() {} quadraticCurveTo() {} bezierCurveTo() {} },
  });
  ctx.window = ctx;
  vm.runInContext(load("show.js"), ctx);
  const register = ctx.Show.tailor;
  ctx.Show.tailor = (make) => register((kit) => (style = make(kit)));
  vm.runInContext(load("songs/heart.js"), ctx);
  return { style, g, seen };
}
function line(start, text, step = 0.23) {
  const words = text.split(" ").map((word, i) => ({ text: word, start: start + i * step, end: start + (i + 1) * step, space: true }));
  return { start, end: words.at(-1).end, text, label: text, words };
}
function check(style, lines, duration) {
  const before = structuredClone(lines);
  const shots = style.script({ lines, duration });
  assert.deepEqual(lines, before);
  const expected = lines.flatMap((l) => l.words);
  const all = Array.from(shots).flatMap((s) => Array.from(s.words));
  assert.equal(all.length, expected.length);
  all.forEach((w, j) => assert.equal(w, expected[j]));
  if (shots.length) assert.equal(shots[0].from, 0);
  for (const [j, s] of shots.entries()) {
    assert.ok(style.scenes[s.scene]);
    assert.ok(s.until > s.from);
    assert.equal(s.until, shots[j + 1]?.from ?? duration);
    for (const w of s.words) assert.ok(w.start >= s.from - 1e-8 && w.start < s.until && w.end <= s.until + 0.040001);
  }
  return shots;
}

test("tiny line-end overlaps do not collapse an entire verse into one shot", () => {
  const {style} = film();
  const lines = Array.from({length:10}, (_,i) => line(2*i, "a very long swim below", 2.012/5));
  const sung = check(style,lines,21).filter(s=>s.words.length);
  assert.equal(sung.length,10);
  sung.forEach((s,i)=>assert.ok(s.from<=i*2 && s.words.length===5));
});

test("true simultaneous voices and a held lead stay together, even across a phrase boundary", () => {
  const {style} = film();
  const lines = [line(4, "wanted ad tonight", .7), line(4, "again"), line(5.1, "here"), line(11, "deep water")];
  const shots=check(style,lines,14).filter(s=>s.words.length);
  assert.equal(shots.length,2);
  assert.equal(shots[0].words.length,5);
  const fragments = [line(1,"deep"),line(1.5,"blue")].map(s=>({...s,line:0}));
  const single=check(style,fragments,2);
  assert.equal(single.length,1);
  assert.equal(single[0].scene,"swim");
});

test("instrumental inserts preserve sung visits and the shutter closes only after the last word", () => {
  const {style} = film();
  const lines = [line(20,"helium"),line(23,"first prize"),line(26,"pulse"),
    line(30,"helium"),line(34,"first prize"),line(36,"pulse")];
  const shots=check(style,lines,50);
  for (const id of ["helium","jackpot","transistor"]) {
    assert.deepEqual(Array.from(shots.filter(s=>s.scene===id && s.words.length),s=>s.visit),[0,1]);
  }
  assert.equal(shots.at(-1).scene,"dusk");
  assert.ok(shots.every(s=>s.scene!=="dusk"||s===shots.at(-1)));
  assert.ok(shots.some(s=>s.scene==="inn"&&!s.words.length));
  assert.equal(check(style,[],0).length,0);
  check(style,[{words:[]}],24);
});

test("portraits and widescreen put every word on the editable layer, never on a prop", () => {
  const {style,g,seen} = film();
  for(const scene of Object.keys(style.scenes)) {
    const words=scene==="dusk"?[]:line(.25,"first prize").words;
    for(const [W,H] of [[390,844],[844,390]])for(const visit of [0,1]){
      const shot={from:0,until:2,scene,visit};
      const painter=style.scenes[scene]({W,H},words,{shot});
      seen.length=0;
      painter.art(g,1.8);
      assert.equal(seen.length,0,scene+" painted text into the art");
      if(!words.length)continue;
      painter.lyrics(g,.249);
      assert.equal(seen.length,0);
      painter.lyrics(g,.26);
      assert.ok(seen.every(s=>s.toLowerCase()==="first"));
      painter.lyrics(g,1.16);
      assert.ok(seen.some(s=>s.toLowerCase()==="prize"),scene+" dropped a word");
    }
  }
});

test("a title can fill the opening without adding fake words to the cue list",()=>{
  const {style,g,seen} = film();
  const shots=check(style,[line(12,"one petal")],23);
  const shot=shots[0];
  assert.ok(shot.billing);
  assert.equal(shot.words.length,0);
  const painter=style.scenes[shot.scene]({W:360,H:640},[],{shot,title:"Pink Sunset"});
  painter.art(g,1);
  assert.equal(seen.length,0);
  painter.lyrics(g,1);
  assert.ok(seen.some(s=>s.toLowerCase()==="sunset"));
});

test("balloon and melting type use the current spelling, even after a rewind",()=>{
  for(const name of ["helium","sipping"]){
    const {style,g,seen}=film();
    const shot={from:0,until:3,scene:name};
    for (const sung of ["Red","Été","Red"]) {
      const words=line(1,"old").words;
      Object.assign(words[0],{start:1.75,end:2.5,yours:true,sung});
      const draw=style.scenes[name]({W:390,H:844},words,{shot});
      seen.length=0;
      draw.art(g,2);
      draw.lyrics(g,1.74);
      assert.equal(seen.length,0);
      draw.lyrics(g,2.1);
      assert.ok(seen.length>0&&seen.every(x=>x.toLowerCase()===sung.toLowerCase()));
    }
  }
});

test("returning materials change without retiming any existing shot",()=>{
  const {style}=film();
  const raw=[line(12,"motel"),line(15,"motel"),line(20,"motel")];
  const shots=check(style,raw,27);
  const versions=()=>Array.from(shots.filter(s=>s.scene==="inn"),s=>s.material%3);
  assert.deepEqual(versions(),[0,1,2,0]);
  check(style,[line(0,"cold sea")],8);
  assert.deepEqual(versions(),[0,1,2,0]);
});

test("the radio echo cannot spell out the end of a word before its letters arrive",()=>{
  const {style,g,seen}=film();
  const words=[{text:"Echo",start:0,end:2,over:1.6}];
  const shot={from:0,until:3,scene:"transistor"};
  const draw=style.scenes.transistor({W:390,H:844},words,{shot});
  let clips=0;
  g.clip=()=>{clips++};
  draw.lyrics(g,.61);
  assert.equal(clips,1);
  assert.equal(seen.length,2);
  seen.length=0;
  draw.lyrics(g,2.12);
  assert.ok(seen.length>2);
});

test("all sets respond to the same song selection",()=>{
  const {style}=film();
  assert.ok(style.match("No Other Heart",["Mac DeMarco"]));
  assert.ok(!style.match("No Other Heart",["Another singer"]));
  const terms=["room","key","swim","call","cherry","kiss","match","helium","run","darling","eyes","prize","petal","radio"];
  const cuts=check(style,terms.map((s,i)=>line(i*2,s)),31);
  assert.deepEqual(new Set(cuts.map(s=>s.scene)),new Set(Object.keys(style.scenes)));
});

test("matches and room keys respond to different cues",()=>{
  const {style}=film();
  const lines=["One match","Another","Two keys","Matches"].map((x,i)=>line(i*2,x));
  const sung=check(style,lines,7).filter(s=>s.words.length);
  assert.deepEqual(Array.from(sung,s=>[s.scene,s.visit]),[["another",0],["another",1],["keys",0],["another",2]]);
});

test("repeated titles alternate between the marquee and the towel without creating a lyric",()=>{
  const {style}=film();
  const lines=[0,3,6,9].map(t=>line(t,"No Other Heart"));
  const shots=check(style,lines,11);
  assert.deepEqual(Array.from(shots,s=>s.scene),["inn","helium","inn","helium"]);
  assert.ok(shots.every(s=>!s.billing));
});
