'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const FreePlay = require('./renderer.js');
const examples = [
 [[0,3.52,1.04,"I was only asking"],
  [3.72,7.36,1.48,"for a little longer"],
  [7.54,10.48,0.57,"You said it was fine"],
  [10.56,14.68,1.95,"So did I"],
  [14.91,18.3,0.65,"I never really knew what to say"],
  [18.34,21.98,0.93,"It was getting late"],
  [22.16,25.9,1.96,"We could stay"],
  [26.2,29.88,1.17,"or we could go"]],
  [[0,3.32,1.78,"I was early"],
  [3.5,6.53,0.61,"A table for us"],
  [6.58,10.48,1.68,"I ordered tea"],
  [10.75,14.45,1.24,"You were almost here"],
  [14.6,18.23,0.83,"Then I checked my calendar"],
  [18.43,22.07,2.25,"It was Tuesday"],
  [22.1,25.98,0.69,"You meant Thursday"],
  [26.11,29.88,1.11,"I kept the receipt"]]];
const fp = FreePlay();
const [a,b] = examples.map(r => fp.cues(r));
const desktop = {width:2560, height:1440};
const phone = {width:390, height:844};
const order = lines => fp.direct(lines).map(x => x.kind);

test('the first demo covers each machine once and changing phrasing recasts it', () => {
  const x = order(a), y = order(b);
  assert.equal(new Set(x).size,8);
  assert.equal(new Set(y).size,8);
  assert.equal(x[0], 'pin');
  assert.equal(y[0], 'disc');
  assert.equal(x.at(-1), 'pay');
  assert.equal(y.at(-1), 'pay');
  assert.ok(x.filter((k,i)=>y[i]!==k).length>=5);
  const recast = a.map((l,i)=>({...l,words:l.words.map((w,j)=>({...w,text:'word'+i+j}))}));
  assert.deepEqual(order(recast),x);
});
test('absolute time, reverse seek and different layouts agree at every word boundary', () => {
  for(const lines of [a,b]){
    const shots = fp.direct(lines);
    for(const s of shots.slice().reverse()){
      for(let j=s.words.length-1;j>=0;j--){
        const start=s.words[j].start;
        for(const view of [desktop,phone]){
          const at=fp.frame(view,shots,start);
          assert.equal(at.idx,s.index);
          assert.equal(at.i,j);
          assert.equal(at.p,view===phone);
          const before=fp.frame(view,shots,start-.00001);
          if(j||!s.index)assert.equal(before.i,j-1);
          else assert.equal(before.idx,s.index-1);
          assert.equal(at.wipe,0);
          assert.equal(fp.frame(view,shots,s.end-.0001).wipe,0);
          assert.equal(fp.frame(view,shots,start,true).motion,0);
        }
      }
    }
  }
});
test('a live spelling edit keeps authored timings and propagates to the ticket', () => {
  const original=JSON.stringify(a), plain=fp.direct(a);
  const copy=JSON.parse(original);
  copy[0].words[0].sung='Été';
  const after=fp.direct(copy);
  assert.equal(after[0].words[0].text,'Été');
  assert.deepEqual(after.at(-1).memory[0][0],[0,3]);
  assert.deepEqual(plain.at(-1).memory[0][0],[0,1]);
  assert.equal(after[0].words[0].start,plain[0].words[0].start);
  assert.equal(JSON.stringify(a),original);
  assert.deepEqual(fp.direct(a),plain);
});
test('phrasings of unequal length work without a song script', () => {
  const short=fp.cues([[0,1,.4,'One'],[1.1,2.1,.4,'One!']]);
  const shots=fp.direct(short);
  assert.equal(shots[1].echo,0);
  assert.equal(fp.frame(phone,shots,1.05).wipe,0);
  assert.equal(fp.frame(phone,shots,1.1).idx,1);
  assert.deepEqual(fp.direct([]),[]);
});
