// Camera rehearsal with synthetic cues only. Check the same ink, boundaries,
// ownership and timing contracts as the main player, with a record-only pen.
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
function pen(){
  const marks=[], xfm=[], levels=[];
  const shape={addColorStop(){}};
  const store={depth:0,marks,globalAlpha:1,canvas:{width:1440,height:810},
    measureText(s){return {width:s.length*84,actualBoundingBoxAscent:120,actualBoundingBoxDescent:20};},
    save(){levels.push(this.globalAlpha);this.depth++},restore(){assert.ok(this.depth>0);this.depth--;this.globalAlpha=levels.pop()},
    createLinearGradient(){return shape},createRadialGradient(){return shape},createPattern(){return {}},
    getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}},
    fillText(s){marks.push(s)}, getImageData:null};
  return new Proxy(store,{get:(o,k)=>k in o?o[k]:(...a)=>{if(a.some(n=>typeof n==="number"&&!Number.isFinite(n)))throw Error("Nonfinite "+String(k))}});
}
class FakePath {constructor(){return new Proxy(this,{get:(o,k)=>k in o?o[k]:()=>{}})}}
const page=vm.createContext({document:{createElement:()=>({getContext:pen})},Path2D:FakePath});
page.window=page;
function load(file){vm.runInContext(fs.readFileSync(require.resolve("../"+file),"utf8"),page,{filename:file})}
load("moves.js");load("show.js");
let film;
const register=page.Show.tailor;
page.Show.tailor=make=>register(kit=>(film=make(kit)));
load("songs/fever.js");
const cue=(line,start,end,text,options={})=>Object.freeze({line,start,end,words:[Object.freeze({text,start,end,...options})]});
const mount=(s,W=1280,H=720)=>film.scenes[s.scene]({W,H},s.words,{shot:s,until:s.until,title:"FEVER"});
function plan(lines,duration) {
  const shots=Array.from(film.script({lines,duration}));
  assert.deepEqual(shots.flatMap(s=>s.words),lines.flatMap(l=>l.words));
  for(let i=0;i<shots.length;i++) {
    const s=shots[i];
    assert.ok(film.scenes[s.scene]&&film.inks[s.way]);
    assert.ok(s.until>s.from);
    assert.equal(s.until,shots[i+1]?.from??duration);
    for(const w of s.words)assert.ok(w.start>=s.from&&w.end<=s.until,w.text);
  }
  return shots;
}
function print(p,t){const g=pen();p.lyrics(g,t);assert.equal(g.depth,0);return g.marks.join("")}
test("Campaign returns to the same eight objects in four physical states",()=>{
  const text=["cold foil hot wire","pour silver","rabbit","tee","summer","roof","flash","counter"];
  const lines=Array.from({length:32},(_,i)=>cue(i,2+i*2,3+i*2,text[i%8]));
  const shots=plan(lines,72);
  for(let p=0;p<4;p++) {
    const run=shots.slice(1+p*8,9+p*8);
    assert.deepEqual(run.map(s=>s.key),Array.from(film.eau.campaign));
    assert.ok(run.every(s=>s.temperature===[0,-1,1,0][p]&&s.wear===Number(p===3)));
  }
  assert.equal(shots[0].key,"intro");assert.equal(shots.at(-1).key,"outro");
});
test("Split words attach to their neighbour and overlapping voices retain their clocks",()=>{
  const lines=[cue(0,1,1.2,"co",{space:false}),cue(0,1.2,1.4,"ld",{space:true}),
    cue(0,1.55,2.4,"hot",{space:false}),cue(1,1.9,2.1,"echo"),cue(2,2.4,3,"ash")];
  const [first,next]=plan(lines,4),p=mount(first);
  assert.equal(first.key,"bottle");assert.equal(first.label,"cold hot echo");assert.equal(next.from,2.4);
  assert.equal(print(p,1.54),"cold");assert.equal(print(p,1.89),"coldhot");assert.equal(print(p,2.05),"coldhotecho");
});
test("Edited spelling, held letters, a 60 ms tail and a backward seek",()=>{
  const lines=[cue(0,1,2,"price",{sung:"Été",yours:true,over:.6}),cue(1,2,2.06,"Oh")];
  const [s,a]=plan(lines,7),p=mount(s,390,844);
  assert.equal(s.label,"Été");
  assert.deepEqual([.999,1.01,1.31,1.61,1.29].map(t=>print(p,t)),["","É","Ét","Été","É"]);
  assert.equal(print(mount(a),2.03),"Oh");assert.equal(lines[0].words[0].text,"price");
});
test("All sets expose separate layers and playhead-driven surfaces in both orientations",()=>{
  assert.equal(film.photos.length,0);
  for(const key of film.eau.keys)for(const [w,h] of [[2560,1440],[390,844]]) {
    const s=film.eau.take(key,0,3,[{start:1,end:2,text:"velvet"}],1);
    const p=mount(s,w,h);
    for(const layer of [p,p.art,p.lyrics]){
      const g=pen();layer(g,1.51);assert.equal(g.depth,0,key);
    }
    const a=JSON.stringify(p.surfaces(1.38));p.surfaces(.17);
    assert.equal(JSON.stringify(p.surfaces(1.38)),a,key);
    assert.equal(print(p,.95),"",key);
    const g=pen();p.render(g,1.25,{temperature:1,wear:1,impact:{strength:.8,x:120,y:9},camera:{push:1.04,roll:.08}});assert.equal(g.depth,0);
  }
});
const model3=(key,aspect=16/9,pass=0,u=.58)=>({
  key,u,t:4.7+u*2,age:u*2,span:2,k:.15,pass,low:aspect<1,tall:aspect<1,aspect,
  ice:Number(pass===1),heat:Number(pass===2),wear:Number(pass===3),ctrl:{}
});
test("Every 3D set produces finite geometry, valid indices and a perspective camera",()=>{
  const {geometryBank,setupStage,keys}=film.eau, bank=geometryBank();
  for(const key of keys)for(const aspect of [16/9,390/844]){
    const {idx,v,view,opaque}=setupStage(bank,model3(key,aspect));
    assert.ok(v.length>0&&v.length%13===0&&v.every(Number.isFinite),key);
    assert.ok(idx.length>0&&idx.length%3===0&&idx.every(i=>i<v.length/13),key);
    assert.ok(opaque<=idx.length&&opaque%3===0,key);
    assert.ok(view.sx>0&&view.sy>0&&view.eye.every(Number.isFinite),key);
    assert.ok(Math.abs(view.sy/view.sx-aspect)<1e-6,key);
  }
});
test("A camera orbit changes the viewpoint without moving the label on the ad",()=>{
  const {geometryBank,setupStage,campaign}=film.eau,bank=geometryBank();
  for(const key of campaign){
    const z=model3(key),a=setupStage(bank,z),b=setupStage(bank,{...z,ctrl:{yaw:.42,pitch:.1}});
    assert.ok(a.view.eye.some((v,i)=>Math.abs(v-b.view.eye[i])>.1),key);
    assert.ok(a.surfaces.length&&b.surfaces.length,key);
    assert.deepEqual(a.surfaces[0].at(.5,.4),b.surfaces[0].at(.5,.4),key);
  }
});
test("Frozen and melting meshes are seekable, and torn-out ads live on paper",()=>{
  const {geometryBank,setupStage,campaign,bedroom3}=film.eau,bank=geometryBank();
  for(const key of campaign){
    const a=model3(key,1,1),b=model3(key,1,2),c=model3(key,1,3);
    const snapshot=z=>{const sc=setupStage(bank,z);return Array.from(sc.v.slice(0,200));};
    const before=snapshot(a);snapshot(b);
    const page=bedroom3(bank,c);
    assert.ok(page.v.some((v,i)=>i%13===10&&v===11));
    assert.deepEqual(snapshot(a),before,key);
  }
});
