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
