// The offline copy, the training data and the sharpness of clips. No network, browser or graphics card.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const vm = require('node:vm');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const test = require('node:test');
const assert = require('node:assert/strict');

test('An interrupted cache write leaves one complete version available', async () => {
  const versions = new Map(), failed = 'app.js';
  let rejectOne = false;
  const caches = {
    async open(name) {
      if (!versions.has(name)) versions.set(name, new Map());
      const files = versions.get(name);
      return {
        async put(file, response) {
          if (rejectOne && file === failed) throw new DOMException('Injected write failure','QuotaExceededError');
          files.set(file,response);
        },
        async match(file) { return files.get(file)?.clone(); },
      };
    },
  };
  const ctx = vm.createContext({
    caches, addEventListener() {}, AbortSignal, Response,
    fetch:async () => new Response(rejectOne ? 'new' : 'old'),
  });
  const sw = vm.runInContext(fs.readFileSync(path.join(root, 'sw.js'),'utf8')+
    '\n({ download, kept, open, CORE })',ctx);
  await sw.download(sw.CORE,{});
  assert.equal(await (await sw.kept(failed)).text(), 'old');
  rejectOne = true;
  const page = await sw.open('./');
  const app = await sw.kept(failed);
  assert.equal(await page.text(), await app.text(), 'Navigation paired new HTML with old app.js');
});

test('Training and playback extract the same pace feature from the same LRC', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'big-lyrics-test-'));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  const songs = path.join(dir,'songs'), out = path.join(dir,'features.json');
  fs.mkdirSync(songs);
  const two = n => String(n).padStart(2,'0');
  const lrc = Array.from({length:40}, (_,i) =>
    '['+two(Math.floor(i*4/60))+':'+two(i*4%60)+']alpha beta gamma delta epsilon').join('\n');
  const song = {title:'Example',artist:'Test',mood:'pop',want:['sunny'],dur:160,lrc};
  fs.writeFileSync(path.join(songs,'example.json'), JSON.stringify(song));
  execFileSync(process.execPath,[path.join(root, 'training/clues.js'),out,songs]);
  const [training] = JSON.parse(fs.readFileSync(out,'utf8'));
  const L = require(path.join(root, 'lyrics.js')), V = require(path.join(root, 'vibe.js'));
  const live = V.clues(L.buildTimeline(L.parseLrc(lrc),song.dur),null,song.title,song.mood);
  assert.equal(training.clues[9], live[9]);
});

test('Sharp export keeps stable internal water and text resolutions under load', () => {
  // Intercept only dimensions. No claim about shader correctness or device FPS.
  let now = 0, style, viewport, sheet;
  const stub = object => new Proxy(object,{get:(o,k)=>k in o ? o[k] : ()=>{}});
  const gl = stub({
    ACTIVE_UNIFORMS:3,
    getShaderParameter:()=>true, getProgramParameter:(_,k)=>k===3?0:true,
    viewport(x,y,w,h){ viewport=[w,h]; },
    texImage2D(...args){ const c=args.at(-1); sheet=[c.width,c.height]; },
  });
  const document = { fonts:new Set(), createElement(){
    const canvas = {addEventListener(){},getContext(type){
      return type==='webgl2' ? gl : stub({canvas,measureText:()=>({width:90,actualBoundingBoxAscent:142})});
    }};
    return canvas;
  }};
  const kit = {
    clamp:(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n)), lerp:(a,b,t)=>a+(b-a)*t,
    TAU:Math.PI*2, dice:()=>()=>0.5,
    screen:{film:{w:405,h:720,dpr:1080/405,from:0,sharp:true},h:720,dpr:1080/405}
  };
  const context={document,console,performance:{now:()=>now},Show:{tailor:make=>{style=make(kit)}}};
  vm.runInNewContext(fs.readFileSync(path.join(root, 'songs/drown.js'),'utf8'),context);
  const words=[{text:'Trial',start:1,end:3}];
  const shot=style.script({lines:[{text:'Trial',start:1,end:3,words}],duration:6})[0];
  const draw=style.scenes[shot.scene]({W:405,H:720},shot.words,{shot});
  const output=stub({canvas:{width:1080,height:1920}});
  function frame() {
    now+=33;
    draw(output,2,2-shot.from);
    assert.ok(viewport && sheet, 'Exercise the GL path');
    return {viewport,sheet};
  }
  const first=frame();
  let end;
  for(let i=1;i<151;i++) end=frame();
  assert.deepEqual(end, first);
});

test('Songs fetched for training belong to the title and artist in the list, whatever row they are on', t => {
  try { execFileSync('python3', ['--version']); } catch { return t.skip('no python3 here'); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'big-lyrics-test-'));
  t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
  const list = path.join(dir,'list.txt'), out = path.join(dir,'songs');
  fs.mkdirSync(out);
  const put = (file, title) => fs.writeFileSync(path.join(out,file), JSON.stringify({title,artist:'Someone',mood:'pop',want:['sunny'],lrc:'x'}));
  put('000.json','Gone'); put('001.json','Kept');
  fs.writeFileSync(list,'Kept|Someone|rock|dark dreamy\n');
  execFileSync('python3',[path.join(root,'training/fetch.py'),list,out]);
  assert.deepEqual(fs.readdirSync(out).sort(),['001.json','unlisted']);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out,'001.json'))),{title:'Kept',artist:'Someone',mood:'rock',want:['dark','dreamy'],lrc:'x'});
  assert.deepEqual(fs.readdirSync(path.join(out,'unlisted')),['000.json']);
});
