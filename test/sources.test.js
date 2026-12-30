// Lyrics from several places at once, some of them broken. All made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const local = file => require(`${__dirname}/../${file}`);
const L = local('lyrics.js'), Tap = local('tap.js'), Beat = local('beat.js');
const display = line => line.words.map(w => w.text + (w.space ? ' ' : '')).join('').trim();

test('Tap timing can still save after rewinding, replacing a line and undoing twice', () => {
  const lines = L.buildTimeline([{text:'foo bar', start:4}, {text:'one two three', start:8},
    {text:'after', start:12}], 20);
  const t = Tap.create(lines);
  const press = at => { t.follow(at); assert.ok(t.press(at)); };
  [4, 5, 8, 9, 10].forEach(press);
  t.follow(7);
  press(8);
  for (let i = 0; i < 2; i++) { assert.ok(t.done); t.back(); }
  press(8.1);
  const saved = Tap.unpack(Tap.pack(t.result(), t.rest()));
  assert.ok(saved && saved.lines.every(l => l.words.every(w => Number.isFinite(w.start))));
});

function parsed(words) {
  const doc = {lines:[{text:'foo bar baz', start_ms:1000, words}]};
  return L.buildTimeline(L.parseLyricsfile(doc), 10)[0];
}
test('A missing timestamp must not remove a word from the displayed line', () => {
  const words = [{text:'foo ',start_ms:1000}, {text:'bar ',start_ms:null}, {text:'baz',start_ms:1600}];
  assert.equal(display(parsed(words)), 'foo bar baz');
});
test('Leading spaces in timed tokens separate words just like trailing spaces', () => {
  const words = ['foo',' bar',' baz'].map((text,i) => ({text,start_ms:1000+300*i}));
  assert.equal(display(parsed(words)), 'foo bar baz');
});

test('Snap to beat keeps successive words distinct across a line break', () => {
  const beat = Beat.heard(Array.from({length:200}, (_,i) => i/2), 120);
  const line = (ts, end) => ({text:'a b c d',start:ts[0],end,
    words:ts.map((start,i) => ({text:'abcd'[i],space:true,start,end:ts[i+1] ?? end}))});
  const [a,b] = Beat.snap([line([9.74,9.84,9.94,10.04],10.18), line([10.18,10.28,10.38,10.48],10.58)], beat);
  const last = a.words.at(-1).start, next = b.words[0].start;
  assert.ok(last < next, 'Expected strictly ordered onsets, got ' + last + ' and ' + next);
});

// app.js has no module exports. Load its LRCLIB section alone with a fresh cache and fake fetch.
const app = fs.readFileSync(`${__dirname}/../app.js`, 'utf8');
const start = app.indexOf('const LRCLIB ='), stop = app.indexOf('async function fetchLyrics(', start);
const track = {key:'synthetic',title:'Sample',artists:['Sample Artist'],duration:30,album:'Test'};
const record = {id:1,trackName:track.title,artistName:track.artists[0],duration:30,
  syncedLyrics:'[00:04]first label\n[00:07]last label'};
const ok = data => ({ok:true,status:200,json:async()=>data});
async function lookup(get, search) {
  assert.ok(start >= 0 && stop > start, 'Update harness to locate the LRCLIB section in app.js');
  const fetch = async url => new URL(url).pathname.endsWith('/get') ? get : ok(search);
  const lyricsFor = vm.runInNewContext(app.slice(start,stop) + '\nlyricsFor', {
    L, Singing:local('singing.js'), jsyaml:local('vendor/js-yaml.min.js'),
    fetch, URLSearchParams, AbortSignal, setTimeout, clearTimeout
  });
  const result = await lyricsFor({...track});
  assert.deepEqual(Array.from(result.lines, l => l.start), [4,7], result.note || 'Timed lyrics missing');
}
test('Control case returns both timed lines from a valid exact match', () => lookup(ok(record), []));
test('A failing exact lookup still allows a usable search result', () =>
  lookup({ok:false,status:500}, [record]));
test('An unusable word file cannot displace valid line timing', () =>
  lookup(ok(record), [{...record,id:2,syncedLyrics:null,hasWordSync:true,lyricsfile:'lines: []'}]));

test('Artists match by whole names, not by letters they happen to share', () => {
  assert.ok(L.sameArtist('Beyoncé', 'Beyonce'));
  assert.ok(!L.sameArtist('Ye', 'Yeah Yeah Yeahs'));
});

// Damaged files and failing searches, looked up the way the app does.
const missing = {ok:false,status:404};
const failure = {ok:false,status:503};
const source = lines => ({...record,id:2,syncedLyrics:null,hasWordSync:true,lyricsfile:JSON.stringify({lines})});
const song = [
  {text:'first label',start_ms:4000,words:[{text:'first ',start_ms:4000},{text:'label',start_ms:4300}]},
  {text:'last label',start_ms:7000,words:[{text:'last ',start_ms:7000},{text:'label',start_ms:7300}]}
];
function harness(get, search, more = () => ok([]), yaml = local('vendor/js-yaml.min.js')) {
  assert.ok(start >= 0 && stop > start, 'Update harness to locate LRCLIB in app.js');
  const fetch = async url => {
    const u = new URL(url);
    return u.pathname.endsWith('/get') ? get : u.searchParams.has('q') ? more() : search;
  };
  const lookup = vm.runInNewContext(app.slice(start,stop) + '\nlyricsFor', {
    L, Singing:local('singing.js'),jsyaml:yaml,fetch,
    URLSearchParams,AbortSignal,setTimeout:()=>{},clearTimeout:()=>{}
  });
  return (override={}) => lookup({...track,...override});
}
const shown = r => Array.from(r.lines,l => l.words.map(w=>w.text+(w.space?' ':'')).join('').trim());
const expected = ['first label','last label'];

test('Control • a complete word file still supplies real word times',async()=>{
  const r = await harness(ok(record),ok([source(song)]))();
  assert.deepEqual(shown(r),expected);
  assert.equal(r.lines[0].words[1].start,4.3);
});

test('A missing token in the timing array must not erase a visible word',async()=>{
  const damaged = structuredClone(song);
  damaged[0].words.pop();
  const r = await harness(ok(record),ok([source(damaged)]))();
  assert.deepEqual(shown(r),expected);
});

test('A line with no usable timestamp must survive via a complete alternative',async()=>{
  const damaged = structuredClone(song);
  damaged[1].start_ms = null;
  damaged[1].words.forEach(w=>{w.start_ms=null});
  const r = await harness(ok(record),ok([source(damaged)]))();
  assert.deepEqual(shown(r),expected);
});

test('LRCLIB • backward timestamps in a short line cannot reach playback',async()=>{
  const damaged = structuredClone(song);
  damaged[0].words[1].start_ms = 3800;
  const r = await harness(ok(record),ok([source(damaged)]))();
  assert.deepEqual(shown(r),expected);
  const ts = r.lines[0].words.map(w=>w.start);
  assert.ok(ts[0]<ts[1], 'onsets in displayed order = '+ts.join(', '));
});

test('An exact LRC containing only a break must yield to usable timed search results',async()=>{
  const r = await harness(ok({...record,id:2,syncedLyrics:'[00:00]'}),ok([record]))();
  assert.deepEqual(shown(r),expected);
});

test('A temporary failure on the broader search must not cache a permanent miss',async()=>{
  let tries=0;
  const lookup = harness(missing,ok([]),()=>++tries === 1 ? failure : ok([record]));
  await lookup().catch(()=>{});
  const r = await lookup();
  assert.deepEqual(shown(r),expected,'broader search attempts = '+tries);
});

test('Redoing then undoing a plain line must preserve song order on save and reopen',()=>{
  const original = 'alpha\nbeta\ngamma';
  const t = Tap.create(Tap.untimed(original));
  t.each='line';
  const press = at => { t.follow(at); assert.ok(t.press(at)); };
  press(5); press(8); t.follow(4); press(5.1); t.back();
  const saved = Tap.unpack(Tap.pack(t.result(), t.rest()));
  const reopened = [...saved.lines, ...Tap.untimed(saved.rest)];
  assert.deepEqual(reopened.map(l=>l.text),original.split('\n'));
  assert.equal(reopened[1].start,8);
});

const beat = Beat.heard(Array.from({length:80}, (_,i) => i),60);
function line(ts,end) {
  const words = ts.map((start,i)=>({text:'w'+i,space:true,start,end:ts[i+1]??end}));
  return {text:words.map(w=>w.text).join(' '),start:ts[0],end,words};
}
function ordered(lines) {
  const last = lines[0].words.at(-1).start, next = lines[1].words[0].start;
  assert.ok(last<next,'line boundary onsets = '+last+' then '+next);
}
test('Snapping must stop before a fast unsnapped line',()=>{
  const a = line([9,9.16,9.32],9.46), b = line([9.46,9.62,9.78,9.94,10.10,10.26,10.42,10.58],10.74);
  ordered(Beat.snap([a,b],beat));
});
test('Quiet lining-up to the beat keeps neighbouring words distinct',()=>{
  const a = line([9,9.945],10.055), b = line([10.055,10.36],10.7);
  ordered(Beat.tighten([a,b],beat));
});
test('Lyrics performance • identical exact and search payloads are parsed once per lookup',async()=>{
  const record=source(Array.from({length:80},(_,i)=>({
    start_ms:3000*i, text:'one two red stone hill view dark sky',
    words:'one two red stone hill view dark sky'.split(' ').map((word,j)=>({text:word+' ', start_ms:3000*i+300*j}))
  })));
  record.duration=240;
  const yaml=local('vendor/js-yaml.min.js');
  let reads=0;
  const result=await harness(ok(record),ok([structuredClone(record)]),()=>ok([]),
    {load(text){ reads++; return yaml.load(text); }})({duration:240});
  assert.equal(result.lines.length,80);
  assert.equal(reads,1,'Parsed identical YAML '+reads+' times');
});

test('Tap • ordinary undo still removes the newest untimed row',()=>{
  const t=Tap.create(Tap.untimed('one\ntwo\nthree'));
  t.each='line';
  for(const at of [5,8]){ t.follow(at); t.press(at); }
  t.back();
  assert.deepEqual(t.result().map(l=>l.text),['one']);
  assert.deepEqual(t.rest(),['two','three']);
});

test('Keep usable timed material when no complete alternative exists',async()=>{
  const damaged=structuredClone(song);
  damaged[1].start_ms=null;
  damaged[1].words.forEach(w=>{w.start_ms=null});
  const r=await harness(missing,ok([source(damaged)]))();
  assert.ok(shown(r).includes('first label'));
});
