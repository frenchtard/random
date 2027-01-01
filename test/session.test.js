// app.js as shipped, with a pretend page, clock and Spotify. Only the answers a test hands over ever arrive.
"use strict";
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// In the order the page loads them, since some lean on others.
const wanted = ['clock.js', 'lyrics.js', 'singing.js', 'tap.js', 'heard.js', 'drop.js', 'beat.js', 'trail.js', 'letters.js',
  'studio.js', 'shape.js', 'genre.js', 'learned.js', 'vibe.js', 'mind.js', 'tones.js', 'app.js'];
const source = [...fs.readFileSync(`${__dirname}/../index.html`, 'utf8').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => wanted.includes(f))
  .map(file => new vm.Script(fs.readFileSync(`${__dirname}/../${file}`, 'utf8'), { filename: file }));
const flush = () => new Promise(resolve => setImmediate(resolve));
const rotated = () => Response.json({
  refresh_token: 'dummy-rotated', access_token: 'dummy-access', expires_in: 3600,
});
const track = (name, pos) => Response.json({
  currently_playing_type: 'track', is_playing: true, progress_ms: pos,
  item: { name, uri: 'spotify:track:' + name, artists: [], duration_ms: 100000 },
});
const throttle = () => new Response(null, {status: 429, headers: {'Retry-After':'60'}});

// `pc`: on a computer, where `commands` collects what Spotify is told to do and `reply` decides what it says. `shared`: another tab's storage. `wake`: collects the holds that keep the screen on. `hold`: leave questions about the queue open.
async function setup({expired = false, shared, wake = [], hold = false, locks, pc = false} = {}) {
  let ms = 0;
  const nodes = new Map(), data = shared ?? new Map(), handlers = {}, polls = [], tokens = [], queues = [], loads = [], shown = [], on = {}, commands = [], told = { reply: () => new Response(null, {status: 204}) };
  const noop = () => {};
  const node = id => {
    if (!nodes.has(id)) nodes.set(id, {
      textContent: '', showModal: noop, close: noop, focus: noop, children: [], options: [{}], add: noop, setAttribute: noop,
      removeAttribute: noop, classList: {add: noop, remove: noop, toggle: noop, contains: () => false},
      style: {setProperty: noop}, querySelectorAll: () => [], addEventListener: noop, append: noop, replaceChildren: noop,
    });
    return nodes.get(id);
  };
  const doc = {
    hidden: false, head: {append: noop}, createElement: () => ({}), body: node('body'), documentElement: node('html'), getElementById: node,
    addEventListener: (key, fn) => { handlers[key] = fn; }, querySelector: () => null,
  };
  const localStorage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key),
  };
  if (!shared) {
    localStorage.setItem('biglyrics.refresh', 'dummy-initial');
    localStorage.setItem('biglyrics.access', 'dummy-original');
    localStorage.setItem('biglyrics.expires', expired ? 0 : 4600000);
  }
  const wakeLock = { async request() { const ticket = {released:false, async release() { this.released = true; }}; wake.push(ticket); return ticket; } };
  const scope = {
    console, URLSearchParams, AbortController, AbortSignal, localStorage,
    document: doc, location: new URL('http://127.0.0.1/'), navigator: {userAgent: 'test', wakeLock, locks},
    performance: {now: () => ms}, Date: class extends Date { static now() { return 1000000 + ms; } },
    addEventListener: (type, fn) => { on[type] = fn; }, requestAnimationFrame: noop, setTimeout: (callback, delay) => ({callback, delay}), clearTimeout: noop,
    matchMedia: q => ({matches: pc && /hover/.test(q), addEventListener: noop}),
    ResizeObserver: class { observe() {} },
    Desk: require('../desk.js'), setInterval: noop,
    Panel: {
      chooser: () => ({value: '', match: noop, chips: new Map()}),
      create: () => ({open: false, show: noop, offer: noop, place: noop, fitTitle: noop, shelve: noop}),
    },
    Clip: {able: async () => ({codec:'fake'}), span: require('../clip.js').span},
    devicePixelRatio: 1,
    Show: {
      moods: [], tailored: () => null, isTailored: () => false, hasPhotos: () => false,
      create: () => ({load: s => { loads.push(s.key); shown.push((s.lines || []).map(l => l.text).join('/')); return {}; }, wearing: {free: false}, film: noop, shots: [],
        setBold: noop, reserve: noop, resize: noop, setCalm: noop}),
    },
    async fetch(url, opts = {}) {
      const path = new URL(url).pathname;
      if (opts.method === 'PUT') { const u = new URL(url); commands.push(u.pathname.split('/').pop() + u.search); return told.reply(commands[commands.length - 1]); }
      if (path.endsWith('/currently-playing') || path.endsWith('/api/token') || (hold && path.endsWith('/queue'))) {
        const queue = path.endsWith('/api/token') ? tokens : path.endsWith('/queue') ? queues : polls;
        return new Promise((resolve, reject) => {
          queue.push(async (response, elapsed = 0) => { ms += elapsed; resolve(response); await flush(); });
          const abort = () => reject(new DOMException('Aborted', 'AbortError'));
          if (opts.signal?.aborted) abort();
          else opts.signal?.addEventListener('abort', abort, {once:true});
        });
      }
      if (path.endsWith('/queue')) return Response.json({queue: []});
      return new Response(null, {status: 404});
    },
  };
  scope.window = scope;
  const ctx = vm.createContext(scope);
  for (const script of source) script.runInContext(ctx);
  await flush();
  const read = expr => vm.runInContext(expr, ctx);
  return {
    shown, node, read, polls, tokens, localStorage, data, queues, loads, on, commands, told, pass: x => { ms += x; },
    next: async (delay = 0) => { ms += delay; read('void poll()'); await flush(); },
    foreground: async () => {
      doc.hidden = true; handlers.visibilitychange();
      doc.hidden = false; handlers.visibilitychange();
      await flush();
    },
  };
}

test('Control for #36 — missing progress keeps the song clock running', async () => {
  const app = await setup();
  await app.polls[0](track('A', 60000));
  await app.next(3000);
  await app.polls[1](track('A', null));
  assert.equal(app.read('clock.now()'), 63);
});

test('Refresh latency is excluded from playback sampling', async () => {
  const app = await setup({expired:true});
  await app.tokens[0](rotated(), 3000);
  // A 10s position sampled halfway through a 100ms request should reach 10.05s.
  await app.polls[0](track('A', 10000), 100);
  assert.equal(app.read('song.title'), 'A');
  assert.equal(app.read('clock.now()'), 10.05);
});

test('Disconnect during refresh leaves no tokens and starts no more playback requests', async () => {
  const app = await setup({expired:true});
  app.node('disconnect').onclick();
  await app.tokens[0](rotated());
  const keys = ['access','refresh','expires'].filter(k => app.localStorage.getItem('biglyrics.'+k));
  assert.deepEqual({keys, requests:app.polls.length}, {keys:[], requests:0});
});

test('Returning to the app cannot let a late response replace a newer track', async () => {
  const app = await setup();
  await app.foreground();
  if (app.polls.length === 1) {
    // A single outstanding request also prevents out-of-order completion.
    await app.polls[0](track('A', 90000));
    if (app.polls.length === 1) await app.next();
    await app.polls[1](track('B', 2000));
  } else {
    await app.polls[1](track('B', 2000));
    assert.equal(app.read('song.title'), 'B');
    await app.polls[0](track('A', 90000));
  }
  assert.equal(app.read('song.title'), 'B');
});

test('Returning to the app respects a pending 60-second Retry-After', async () => {
  const app = await setup();
  await app.polls[0](throttle());
  await app.foreground();
  assert.equal(app.polls.length, 1);
});

test('Recovery on the same song clears the playback warning', async () => {
  const app = await setup();
  await app.polls[0](track('A', 3000));
  await app.next();
  await app.polls[1](new Response(null, {status:503}));
  const warning = app.node('status').textContent;
  assert.match(warning, /Spotify/);
  await app.next(5000);
  await app.polls[2](track('A', 8000));
  assert.equal(app.read('clock.log.length'), 2);
  assert.notEqual(app.node('status').textContent, warning);
});

test('A → B → HTTP 204 keeps B as the last track in the timing report', async () => {
  const app = await setup();
  await app.polls[0](track('A', 3000));
  await app.next();
  await app.polls[1](track('B', 2000));
  await app.next();
  await app.polls[2](new Response(null,{status:204}));
  assert.match(app.read('timingReport()'), /spotify:track:B/);
});

test('A clip preview cannot save the previous track’s look under the new track', async () => {
  const app = await setup();
  await app.polls[0](track('A', 2000));
  app.read(`
    song.lines = Lyrics.buildTimeline([{start:2,text:'label'}],100);
    stageSong(song);
    show.wearing = {free:true, look:'look-of-A'};
    startClip();
  `);
  assert.equal(app.read('clipping.song.title'),'A');
  await app.next(1000);
  await app.polls[1](track('B', 1000));
  app.read("song.lines = Lyrics.buildTimeline([{start:2,text:'trial'}],100); stageSong(song)");
  await app.next(26000);
  await app.polls[2](track('B', 27000));
  assert.equal(app.read('song.title'),'B');
  assert.notEqual(app.localStorage.getItem('biglyrics.wear.spotify:track:B'),'look-of-A');
});

test('Saving the first timed line immediately enables Spelling and supported clip controls', async () => {
  const app = await setup();
  await app.polls[0](track('A', 2000));
  app.read('song.plain="sample words"; song.lines=[]; offerTaps(); startTaps(); tapping.taps.follow(2); tapping.taps.press(2); endTaps(true)');
  assert.equal(app.read('song.lines.length'), 1);
  assert.ok(app.localStorage.getItem('biglyrics.taps.spotify:track:A'));
  assert.deepEqual([app.node('spell').hidden,app.node('clip').hidden], [false,false]);
});

test('A temporary failure while looking up facts does not suppress beat lookup for the rest of the session', async () => {
  const app = await setup();
  await app.polls[0](track('A', 1000)); // factory returns 404 for this first facts call
  const lookedUp = await app.read(`(async () => {
    let calls = 0;
    fetch = async u => {
      if (u.includes('/isrc/')) calls++;
      return Response.json({recordings:[]});
    };
    store.set('facts.A',JSON.stringify({loud: -6, isrc: 'AA1234567890', tempo:120, energy:0.6}));
    const second = {...song};
    const known = await factsFor(second);
    await pulseFor(second);
    return {known:known.isrc,calls};
  })()`);
  assert.equal(lookedUp.known,'AA1234567890');
  assert.equal(lookedUp.calls,1);
});

test('Taps that make no sense are never saved over good timing', async () => {
  const app = await setup();
  await app.polls[0](track('A', 2000));
  app.read(`song.plain="sample words"; song.lines=[]; offerTaps(); startTaps(); tapping.taps.follow(2); tapping.taps.press(2);
    tapping.taps.result = () => [{text:'sample words', start:2, end:3, words:[{text:'sample', start:undefined, end:3}]}]; endTaps(true)`);
  assert.equal(app.localStorage.getItem('biglyrics.taps.spotify:track:A'), null);
  assert.equal(app.read('song.lines.length'), 0);
});

test('Signing out forgets a playback answer that is still on its way', async () => {
  const app = await setup();
  app.node('disconnect').onclick();
  await app.polls[0](track('A', 2000));
  assert.notEqual(app.read('song && song.title'), 'A');
});

test('Disconnect in one tab also invalidates a late refresh in another tab', async () => {
  const a = await setup({expired:true});
  const b = await setup({shared:a.data});
  b.node('disconnect').onclick();
  await a.tokens[0](rotated());
  assert.equal(a.localStorage.getItem('biglyrics.refresh'), null);
});

test('A stale refresh failure in a second tab cannot erase a newly rotated token', async () => {
  const a = await setup({expired:true});
  const b = await setup({shared:a.data});
  await a.tokens[0](rotated());
  if (b.tokens.length) await b.tokens[0](new Response(null,{status:400}));
  assert.equal(a.localStorage.getItem('biglyrics.refresh'),'dummy-rotated');
});

test('A queue throttle applies to an in-flight playback 401 retry too', async () => {
  const a = await setup({hold:true});
  await a.polls[0](track('A',10000));
  assert.equal(a.queues.length,1);
  await a.next(1200);
  await a.polls[1](new Response(null,{status:401}));
  await a.queues[0](throttle());
  assert.equal(a.read('quiet - Date.now()'),60000);
  await a.tokens[0](rotated(),100);
  assert.equal(a.polls.length,2,'Unexpected player retry 100 ms into 60 s cooldown');
});

test('Long podcast playback should not poll like a song ending in under a second', async () => {
  const a = await setup();
  const episode = Response.json({
    currently_playing_type:'episode', is_playing:true, progress_ms:2000,
    item:{name:'Talk',type:'episode',duration_ms:3600000}
  });
  await a.polls[0](episode);
  const delay = a.read('polling.delay');
  assert.ok(delay>=3000, 'Next podcast poll in '+delay+' ms');
});

test('Unchanged idle state does not rebuild the stage for every HTTP 204', async () => {
  const a = await setup();
  await a.polls[0](new Response(null,{status:204}));
  assert.equal(a.read('song'), null);
  const before = a.loads.length;
  for(let i=1;i<=5;i++){
    await a.next(5000);
    await a.polls[i](new Response(null,{status:204}));
  }
  assert.equal(a.loads.length-before,0);
});

test('Disconnect releases the screen wake lock in a visible tab', async () => {
  const wake = [];
  const a = await setup({wake});
  assert.equal(wake.length,1);
  a.node('disconnect').onclick();
  await flush();
  assert.equal(wake.filter(x => !x.released).length,0);
});

test('The hint for adding sound preserves the actual cut within one video frame', async()=>{
  const a = await setup();
  await a.polls[0](track('A', 5000));
  const from = a.read(`song.lines = Lyrics.buildTimeline([{text:'start',start:16.125},{text:'more',start:30}],100);
    show.shots=[{from:15.875,words:song.lines[0].words}];
    startClip(); clipping.file = {}; clipButtons(); clipping.from`);
  assert.equal(from,15.875);
  const hint = a.node('clip-hint').textContent;
  const stamp = hint.match(/(\d+):(\d+(?:\.\d+)?)/);
  assert.ok(stamp,hint);
  assert.ok(Math.abs(from - (Number(stamp[1])*60 + Number(stamp[2]))) <= 1/30,
    'Cut at '+from+' s. '+hint);
});

test('A drawing the browser has no room for lasts until the page closes',async()=>{
  const a = await setup();
  await a.polls[0](track('A', 5000));
  a.localStorage.setItem = () => { throw new DOMException('Full','QuotaExceededError'); };
  const drawing = a.read(`
    let lastLoad;
    show.load = input => { lastLoad = input; return {}; };
    const sketch = Shape.sketch();
    sketch.draw(5, 0.9);
    feeling = {song, drawing: sketch, touched:true};
    endFeel(true);
    lastLoad.drawing`);
  assert.ok(drawing,'freshly edited envelope lost as soon as the editor closed');
});

test('Editing one word avoids rebuilding all 480 word buttons each time', async()=>{
  const a = await setup();
  await a.polls[0](track('A', 5000));
  const result = a.read(`
    let buttons = 0, firstButton;
    document.createElement = type => {
      if(type==='button') buttons++;
      const element = {dataset:{}, classList:{toggle(){}}, append(){}, setAttribute(){}, scrollIntoView(){}};
      if (type==='button' && !firstButton) firstButton=element;
      return element;
    };
    let rows=[];
    $('spell-lines').replaceChildren = (...r) => {rows=r};
    const labels = Array.from({length:60},(_,i)=>({text:'sample flat stone view rain home bird number'+i, start:i*3}));
    song.lines=Lyrics.buildTimeline(labels,180);
    spelling={song, edits:{}, picked:null, changed:false,lang:Trail.tongue(song.lines)};
    listWords();
    const before = buttons;
    const k=Trail.keyOf(song.lines[0],0);
    firstButton.onclick();
    for (let n=1;n<=10;n++) $('spell-text').oninput({target:{value:'sample'+'e'.repeat(n)}});
    ({before,extra:buttons-before, saved:editsOf(song)[k], displayed:spelling.picked.button.textContent})`);
  assert.equal(result.before,480);
  assert.equal(result.saved,'sample'+'e'.repeat(10));
  assert.equal(result.displayed,result.saved);
  assert.ok(result.extra < result.before,'10 inputs created '+result.extra+' buttons');
});

test('A paused song at 30 Hz does not spend the quality budget on skipped frames', async()=>{
  const a = await setup();
  await a.polls[0](Response.json({currently_playing_type:'track',is_playing:false,progress_ms:1500,
    item:{name:'A',uri:'spotify:track:A',artists:[],duration_ms:100000}}));
  const result = a.read(`
    let paintedHere=0, softenedHere=0;
    show.paint=()=>{paintedHere++;return 'test'};
    show.soften=()=>{softenedHere++};
    $('progress').firstElementChild={style:{}};
    for(let i=1;i<=120;i++)frame(i*1000/30);
    ({paints:paintedHere,downgrades:softenedHere})`);
  assert.ok(result.paints < 12);
  assert.equal(result.downgrades,0,JSON.stringify(result));
});

test('Tabs that need a new key at the same moment ask for one between them', async () => {
  let turn = Promise.resolve();
  const locks = {request: (_, __, job) => (turn = turn.then(job, job))};
  const a = await setup({expired:true, locks}), b = await setup({shared:a.data, locks});
  assert.equal(a.tokens.length + b.tokens.length, 1);
  await a.tokens[0](rotated());
  await flush();
  assert.equal(b.tokens.length, 0);
  assert.equal(b.polls.length, 1, 'the second tab carries on with the new key');
});

test('A tab hears that another one has disconnected', async () => {
  const a = await setup(), b = await setup({shared:a.data});
  b.node('disconnect').onclick();
  a.on.storage({key:'biglyrics.refresh'});
  assert.equal(a.read('connected'), false);
  a.data.set('biglyrics.refresh', 'dummy-new');
  const c = await setup({shared:a.data});
  c.on.storage({key:'biglyrics.refresh'});
  assert.equal(c.read('connected'), true, 'a new key is no reason to leave');
});

test('A screen hold that is granted after disconnecting is let go', async () => {
  let grant;
  const a = await setup(), ticket = {released:false, async release() { this.released = true; }};
  a.read('awake = null');
  a.read('navigator').wakeLock.request = () => new Promise(resolve => { grant = resolve; });
  a.read('void stayAwake()');
  a.node('disconnect').onclick();
  grant(ticket);
  await flush();
  assert.ok(ticket.released);
});

test('An ad is watched closely, so the lyrics are back when the music is', async () => {
  const a = await setup();
  await a.polls[0](Response.json({currently_playing_type:'ad', is_playing:true, item:null}));
  assert.ok(a.read('polling.delay') <= 2000);
});

test('Where a clip starts is rounded as a whole', async () => {
  const a = await setup();
  assert.deepEqual([15.875, 15.999, 59.996, 61.5].map(t => a.read(`exactly(${t})`)), ['0:15.88', '0:16.00', '1:00.00', '1:01.50']);
});

test('A clip can jump to each chorus in turn, whatever the film cuts on', async () => {
  const a = await setup();
  await a.polls[0](track('A', 5000));
  const jumps = (texts) => a.read(`(() => { const lines = Lyrics.buildTimeline(${JSON.stringify(texts)}.map((text,i) => ({text,start:1+i*3})),60); show.shots=[{from:1,words:lines[0].words}]; const c={lines}; return [0,2,6].map(line => chorusAfter(Object.assign(c,{line}))).join(); })()`);
  const verse = ['paint it green','orange every morning','come back around','turquoise at noon','fresh from the oven','draw another one','come back around','turquoise at noon','fourth of the week','blue and late'];
  assert.equal(jumps(verse), '2,6,2');
  assert.equal(jumps(verse.map((t,i) => t+' '+'abcdefghij'[i])), ',,');
});

test('Picking the vibe it had already guessed counts at once', async () => {
  const a = await setup();
  const seen = a.read(`(() => { const loads=[], load=show.load.bind(show); show.load=(s,img)=>{loads.push({vibe:s.vibe,fit:{...s.fit}});return load(s,img)};
    Show.moods.push({id:'pop',name:'Pop'});
    setSong({key:'v',title:'Mock',artists:['Sample'],artistKey:'sample',duration:120,lines:[],scores:{pop:1},facts:{energy:.82,valence:.78,tempo:130,dance:.8,acoustic:.05}});
    const was=loads.at(-1); vibePicker.blur=()=>{}; vibePicker.value=was.vibe; vibePicker.onchange(); const now=loads.at(-1); vibePicker.value=''; vibePicker.onchange(); const back=loads.at(-1);
    return JSON.stringify([was.vibe,was.fit[was.vibe],now.fit[was.vibe],back.fit[was.vibe]]); })()`);
  const [vibe, was, now, back] = JSON.parse(seen);
  assert.ok(vibe && now > was + 0.2, seen); assert.equal(back, was);
});

// ---------- The Studio, and telling Spotify what to play ----------

const allowed = async (how = {}) => {
  const app = await setup({ pc: true, ...how });
  app.localStorage.setItem('biglyrics.scope', 'user-read-playback-state user-modify-playback-state');
  await app.polls[0](track('A', 30000));
  return app;
};

test('Only a computer asks to control playback', async () => {
  for (const pc of [true, false]) {
    const app = await setup({ pc });
    assert.equal(app.read('scopes()').includes('user-modify-playback-state'), pc);
    assert.ok(app.read('scopes()').includes('user-read-currently-playing'));
  }
});

test('What Spotify allows is remembered from the sign-in, and an old sign-in allows no control', async () => {
  const app = await setup({ pc: true, expired: true });
  assert.equal(app.read('steers()'), false);
  await app.tokens[0](Response.json({ access_token: 'x', expires_in: 3600, scope: 'user-read-playback-state user-modify-playback-state' }));
  assert.equal(app.read('steers()'), true);
});

test('Jumping moves the clock at once, and an answer about the old place is ignored', async () => {
  const app = await allowed();
  app.read('void steer(10, true)'); await flush();
  assert.deepEqual(app.commands, ['seek?position_ms=10000']);
  assert.equal(app.read('clock.now()'), 10);
  await app.next(500);
  await app.polls.at(-1)(track('A', 31000));
  assert.ok(Math.abs(app.read('clock.now()') - 10.5) < 0.1, 'stale');
  await app.next(700);
  await app.polls.at(-1)(track('A', 11150));
  assert.ok(Math.abs(app.read('clock.now()') - 11.2) < 0.1, 'true');
  await app.next(4000);
  await app.polls.at(-1)(track('A', 60000));
  assert.ok(app.read('clock.now()') > 59, 'somebody skipped in Spotify');
});

test('An answer that was on its way when we jumped is thrown away', async () => {
  const app = await allowed();
  await app.next(1000);
  const late = app.polls.at(-1);
  app.read('void steer(10, true)'); await flush();
  await late(track('A', 31000));
  assert.ok(app.read('clock.now()') < 11);
});

test('Play and pause are only sent when they change something', async () => {
  const app = await allowed();
  app.read('void steer(null, false)'); await flush();
  assert.equal(app.read('clock.playing'), false);
  app.read('void steer(12.5, true)'); await flush();
  assert.equal(app.read('clock.playing'), true);
  assert.deepEqual(app.commands, ['pause', 'seek?position_ms=12500', 'play']);
});

test('A refusal says what to do about it and leaves the clock alone', async () => {
  for (const [status, reason, expected] of [[404, 'NO_ACTIVE_DEVICE', /press play/i], [403, 'PREMIUM_REQUIRED', /Premium/], [401, '', /sign in/i]]) {
    const app = await allowed();
    app.told.reply = () => Response.json({ error: { status, reason, message: '' } }, { status });
    app.read('steer(10, true).then(x => { globalThis.said = x; })'); await flush();
    if (status === 401) { await app.tokens[0](rotated()); await flush(); }
    assert.match(app.read('said'), expected);
    assert.ok(app.read('clock.now()') >= 30, String(status));
  }
});

test('A refusal to play or pause only counts as done if Spotify says it already is', async () => {
  const state = (pos, is_playing) => { const r = track('A', pos); return r.json().then(x => Response.json({...x, is_playing})); };
  for (const want of [false, true]) for (const already of [false, true]) {
    const app = await allowed(), was = already ? want : !want;
    if (want) { await app.next(1000); await app.polls.at(-1)(await state(31000, false)); }
    assert.equal(app.read('clock.playing'), !want);
    app.told.reply = () => Response.json({error: {status: 403, reason: 'REMOTE_CONTROL_DISALLOW', message: 'Player command failed'}}, {status: 403});
    const asked = app.polls.length;
    app.read(`steer(null, ${want}).then(x => { globalThis.said = x; })`); await flush();
    assert.equal(app.polls.length, asked + 1, 'asks how things are');
    await app.polls.at(-1)(await state(31000, was)); await flush();
    if (already) assert.equal(app.read('said'), ''); else assert.match(app.read('said'), want ? /play/ : /pause/);
    assert.equal(app.read('clock.playing'), was, `${want} ${already}`);
    await app.next(500);
    await app.polls.at(-1)(await state(45000, was));
    if (!already) assert.ok(Math.abs(app.read('clock.now()') - 45) < 1, 'and the clock goes on following Spotify');
  }
});

test('Asked to go somewhere else before Spotify has answered, the last place wins', async () => {
  const app = await allowed(), answers = [];
  app.told.reply = () => new Promise(done => answers.push(() => done(new Response(null, {status: 204}))));
  app.read('globalThis.done = 0; for (const to of [10, 30, 50]) steer(to, true).then(() => { done++; })'); await flush();
  assert.deepEqual(app.commands, ['seek?position_ms=10000'], 'one at a time, so they arrive in order');
  answers.shift()(); await flush();
  assert.deepEqual(app.commands, ['seek?position_ms=10000', 'seek?position_ms=50000'], 'and nobody needs the one in between');
  assert.equal(app.read('done'), 0, 'still busy');
  answers.shift()(); await flush();
  assert.equal(app.read('done'), 3);
  assert.equal(app.read('clock.now()'), 50);
  await app.next(500);
  await app.polls.at(-1)(track('A', 50500));
  assert.ok(Math.abs(app.read('clock.now()') - 50.5) < 0.1);
});

test('Pressing play during a pause that was on its way somewhere still goes there', async () => {
  const app = await allowed();
  app.read('void steer(50, false); void steer(null, true)'); await flush();
  assert.deepEqual(app.commands, ['pause', 'seek?position_ms=50000', 'play']);
});

test('Pausing while a jump is waiting still goes there, and a new song calls it off', async () => {
  for (const change of [false, true]) {
    const app = await allowed(), answers = [];
    app.told.reply = () => new Promise(done => answers.push(() => done(new Response(null, {status: 204}))));
    app.read('void steer(10, true); void steer(50, true); void steer(null, false)'); await flush();
    if (change) app.read("setSong({...song, key: 'spotify:track:B', title: 'B'})");
    while (answers.length) { answers.shift()(); await flush(); }
    assert.deepEqual(app.commands.slice(1), change ? [] : ['pause', 'seek?position_ms=50000']);
    if (!change) { assert.equal(app.read('clock.playing'), false); assert.equal(app.read('clock.now()'), 50); }
  }
});

test('What the Studio changes shows at once, and is only kept once it is saved', async () => {
  for (const keep of [false, true]) {
    const app = await allowed();
    const kept = () => JSON.parse(app.read(`JSON.stringify([store.get('letters.' + song.key), store.get('energy.' + song.key) !== null, store.get('spell.' + song.key), store.get('beat.' + song.key), store.get('vibe.' + song.key), store.get('taps.' + song.key), offset, Number(store.get('offset')) || 0])`));
    app.read(`song.lines = Lyrics.buildTimeline([{start: 2, text: 'paper moons'}, {start: 6, text: 'over the harbour'}], 100);
      studio = { song, had: { lines: song.lines, exact: song.exact, kept: 'swiss', tried: undefined }, draft: {} };
      { const first = settings(song, song.lines), state = { ...first, letters: 'fast', energy: Shape.stroke([], [1, 0.2], [3, 0.9]), spell: { [Trail.keyOf(song.lines[0], 0)]: 'papeeer' }, beat: 'off', vibe: 'party', offset: 0.3 };
        Object.defineProperty(bench, 'first', { value: first }); Object.defineProperty(bench, 'state', { value: state }); studio.draft = draftOf(song, state, first); showOffset(0.3); }`);
    assert.deepEqual(JSON.parse(app.read(`JSON.stringify([saved('letters.' + song.key), saved('vibe.' + song.key), muted(song), editsOf(song)[Trail.keyOf(song.lines[0], 0)], offset])`)), ['fast', 'party', true, 'papeeer', 0.3], 'shown');
    assert.deepEqual(kept(), [null, false, null, null, null, null, 0.3, 0], 'and not kept yet');
    app.read(`endStudio(${keep})`);
    assert.deepEqual(kept(), keep ? ['fast', true, '{"paper moons\\n0":"papeeer"}', 'off', 'party', null, 0.3, 0.3] : [null, false, null, null, null, null, 0, 0]);
    assert.equal(app.read('song.kept'), keep ? undefined : 'swiss', 'another vibe calls for another look');
  }
});

test('What tapping a beat in the Studio does to the clock can be taken back', async () => {
  const app = await allowed();
  app.read(`studio = { song, had: {}, ear: null, restage: 0 }; clock.jump(18, true); clock.pin = null;`);
  const at = () => JSON.parse(app.read('JSON.stringify([+clock.now().toFixed(4), clock.pin === null])'));
  const ear = by => app.read(`setEar({ run: clock.run, by: ${by} })`);
  ear(-0.1); assert.deepEqual(at(), [17.9, false]);
  ear(-0.1); assert.deepEqual(at(), [17.9, false], 'once is enough');
  ear(-0.13); assert.deepEqual(at(), [17.87, false], 'a second go adds to it');
  ear(-0.1); assert.deepEqual(at(), [17.9, false], 'undo takes back only that');
  app.read('setEar(null)'); assert.deepEqual(at(), [18, true], 'and then everything, pin included');
  ear(0.2); app.read('globalThis.was = { run: clock.run, by: 0.2 }; clock.jump(40, true); setEar(null)');
  assert.deepEqual(at(), [40, true], 'somewhere else in the song there is nothing to take back');
  app.read('setEar(was)'); assert.deepEqual(at(), [40, true], 'and redo leaves it alone too');
});

test('Discarding the Studio puts the clock back, and saving leaves it', async () => {
  for (const keep of [false, true]) {
    const app = await allowed();
    app.read(`song.lines = Lyrics.buildTimeline([{start: 2, text: 'paper moons'}], 100); clock.jump(18, true);
      studio = { song, had: { lines: song.lines }, draft: {}, ear: null, restage: 0 };
      { const first = settings(song, song.lines); Object.defineProperty(bench, 'first', { value: first }); Object.defineProperty(bench, 'state', { value: { ...first, ear: { run: clock.run, by: -0.1 } } }); }
      setEar(bench.state.ear); endStudio(${keep})`);
    assert.equal(app.read('+clock.now().toFixed(4)'), keep ? 17.9 : 18);
  }
});

test('Taps that are no beat yet say so before they are saved', async () => {
  const app = await allowed();
  const why = n => app.read(`{ const b = tapsFor(song); if (${n}) b.rounds.push({ run: runId(song, []), taps: [], stamps: [] });
    for (let i = 0; i < ${n}; i++) b.rounds[0].stamps.push(5 + i * 0.5 - clock.zero()); settleTaps(b); weigh(b); shortOf(b); }`);
  assert.equal(why(0), '');
  assert.match(why(7), /too few taps to save/);
  assert.equal(why(8), '');
});

test('A song that is only partly timed keeps Tap timing next to the Studio', async () => {
  const app = await allowed();
  const hidden = () => JSON.parse(app.read(`offerTaps(), JSON.stringify([$('tap').hidden, $('retime').hidden])`));
  app.read(`song.lines = Lyrics.buildTimeline([{start: 2, text: 'paper moons'}], 100); song.plain = 'over the harbour'`);
  assert.deepEqual(hidden(), [false, false]);
  app.read(`song.plain = ''`);
  assert.deepEqual(hidden(), [true, false]);
});

test('Words placed in the Studio are shown exactly there, beat or no beat', async () => {
  const app = await allowed();
  app.read(`
    song.heard = Beat.solve([{run: 0, taps: Array.from({length: 60}, (_, i) => i / 2)}]);
    song.lines = Lyrics.buildTimeline([{start: 2.03, text: 'paper moons'}, {start: 6.04, text: 'over the harbour'}], 100);
  `);
  assert.ok(app.read('beatOf(song)'), 'there is a beat');
  assert.notEqual(app.read('sungLines(song, beatOf(song))[0].start'), 2.03);
  app.read('song.own = song.exact = true');
  assert.equal(app.read('sungLines(song, beatOf(song))[0].start'), 2.03);
  app.localStorage.setItem('biglyrics.snap.' + app.read('song.key'), 'on');
  assert.equal(app.read('sungLines(song, beatOf(song))[0].start'), 2, 'unless Snap to beat is switched on by hand');
});

test('Timing from the listener\'s files beats the library, and timing they made themselves beats both', async () => {
  const app = await setup({pc: true});
  const play = () => Response.json({ currently_playing_type: 'track', is_playing: true, progress_ms: 1000,
    item: { name: 'Lanterns', uri: 'spotify:track:L', artists: [{name: 'Example'}], duration_ms: 100000 } });
  await app.polls[0](play());
  await flush();
  const file = (word) => ({ size: 1, text: async () => JSON.stringify({ app: 'big-lyrics-timing', v: 1, songs: [{ title: 'Lanterns', artists: ['Example'], length: 100, shift: 0,
    timing: { v: 1, rest: [], lines: [[word, 0, [[word, 1, 2, 3]]]] } }] }) });
  const load = async (f) => { app.node('hear-file').files = [f]; await app.node('hear-file').onchange(); await flush(); };
  await load({ text: async () => 'a shopping list' });
  assert.match(app.node('hear-state').textContent, /isn't the helper's file/);
  await load(file('paper'));
  assert.deepEqual([app.read('song.lines[0].text'), app.read('song.listened'), app.read('song.exact'), app.read('song.own')], ['paper', true, true, false]);
  assert.equal(app.read('beatOf(song)'), null, 'a song without a beat still has none');
  app.read('song.heard = { at: 1, period: 0.5, ok: [[0, 9]] }; void fetchLyrics(song)');
  assert.equal(app.read('beatOf(song).period'), 0.5, 'and a looked-up beat is kept');
  assert.match(app.node('hear-state').textContent, /^1 song loaded\. You're hearing one now: Lanterns\.$/);
  assert.match(app.read('timingReport()'), /heard in the listener's own file, 1 lines, unsure of 0 words/);

  app.read(`store.set('taps.spotify:track:L', Tap.pack([{text:'mine', words:[{text:'mine', space:true, start:4, end:5}]}])); void fetchLyrics(song)`);
  await flush();
  await load(file('river'));
  assert.deepEqual([app.read('song.lines[0].text'), app.read('song.listened'), app.read('song.own')], ['mine', false, true]);
  assert.match(app.node('hear-state').textContent, /the timing you made yourself wins/);
  app.read(`store.set('taps.spotify:track:L', null); void fetchLyrics(song)`);
  await flush();
  assert.equal(app.read('song.lines[0].text'), 'river');
});

test('What was heard in a dropped song waits for the Studio to close', async () => {
  const app = await setup({pc: true});
  await app.polls[0](Response.json({ currently_playing_type: 'track', is_playing: true, progress_ms: 1000,
    item: { name: 'Lanterns', uri: 'spotify:track:L', artists: [{name: 'Example'}], duration_ms: 100000 } }));
  await flush();
  const heard = `Heard.keep(store, [{ title: 'Lanterns', artists: ['Example'], length: 100, shift: 0, timing: { v: 1, rest: [], lines: [['river', 0, [['river', 1, 2, 3]]]] } }])`;
  app.read(`studio = {}; ${heard}; useHeard(song)`); await flush();
  assert.ok(!app.read('song.listened'), 'the words being worked on stay put');
  app.read('studio = null; useHeard(unheard)'); await flush();
  assert.deepEqual([app.read('song.listened'), app.read('song.lines[0].text'), app.read('unheard')], [true, 'river', null]);
});

test('The beat heard in a dropped song is used, even under words they timed themselves, until it is forgotten', async () => {
  const app = await setup({pc: true});
  await app.polls[0](Response.json({ currently_playing_type: 'track', is_playing: true, progress_ms: 1000,
    item: { name: 'Lanterns', uri: 'spotify:track:L', artists: [{name: 'Example'}], duration_ms: 100000 } }));
  await flush();
  app.read(`store.set('taps.spotify:track:L', Tap.pack([{text:'mine', words:[{text:'mine', space:true, start:4, end:5}]}])); void fetchLyrics(song)`); await flush();
  assert.equal(app.read('beatOf(song)'), null);
  app.read(`var times = Array.from({length: 40}, (_, i) => i < 20 ? i * .5 : 10 + (i - 20) * .4);
    Heard.keep(store, [{ title: 'Lanterns', artists: ['Example'], length: 100, shift: 0, timing: { v: 1, rest: [], lines: [['river', 0, [['river', 1, 2, 3]]]] }, beat: { times, ok: [[0, 20], [20, 39]] } }]);
    useHeard(song)`); await flush();
  assert.deepEqual([app.read('song.own'), app.read('song.lines[0].text'), app.read('song.pulse')], [true, 'mine', 'file']);
  assert.equal(app.read('Beat.when(beatOf(song), 30)').toFixed(3), '14.000', 'where the tempo has changed');
  // Newer timing for the song that has no beat: what had been looked up is used again, without waiting for the next play.
  app.read(`store.set('pulse.spotify:track:L', packBeats(Array.from({length: 200}, (_, i) => i * .5)));
    var file = (beat) => Heard.keep(store, [{ title: 'Lanterns', artists: ['Example'], length: 100, shift: 0, timing: { v: 1, rest: [], lines: [['river', 0, [['river', 1, 2, 3]]]] }, ...(beat && { beat }) }]);
    file(null); useHeard(song)`); await flush();
  assert.deepEqual([app.read('song.pulse'), app.read('song.lines[0].text'), app.read('beatOf(song).times.length')], [null, 'mine', 200]);
  app.read(`file(null); useHeard(song); file({ times, ok: [[0, 20], [20, 39]] }); useHeard(song)`); await flush();
  assert.deepEqual([app.read('song.pulse'), app.read('beatOf(song).times.length')], ['file', 40], 'and never over a newer one from a file');
  app.read(`store.set('pulse.spotify:track:L', '-'); pulsing.clear()`);
  app.read(`store.set('beat.spotify:track:L', 'off')`); assert.equal(app.read('beatOf(song)'), null, 'it can be turned off');
  app.read(`store.set('beat.spotify:track:L', null); confirm = () => true`);
  app.node('hear-forget').onclick(); await flush();
  assert.deepEqual([app.read('beatOf(song)'), app.read('song.lines[0].text')], [null, 'mine']);
});

// Loads the helper's file for a song called Lanterns, while the library's answer about it is still on its way.
async function importing() {
  const app = await setup({pc: true});
  app.read(`let answer, fail; shelf.set('spotify:track:L', new Promise((yes, no) => { answer = yes; fail = no; }))`);
  await app.polls[0](Response.json({ currently_playing_type: 'track', is_playing: true, progress_ms: 1000,
    item: { name: 'Lanterns', uri: 'spotify:track:L', artists: [{name: 'Example'}], duration_ms: 100000 } }));
  app.node('hear-file').files = [{ text: async () => JSON.stringify({ app: 'big-lyrics-timing', v: 1, songs: [{ title: 'Lanterns', artists: ['Example'], length: 100, shift: 0,
    timing: { v: 1, rest: [], lines: [['paper', 0, [['paper', 1, 2, 3]]]] } }] }) }];
  await app.node('hear-file').onchange(); await flush();
  const state = () => [app.read('song.lines.map((l) => l.text).join("/")'), app.read('song.listened'), app.read('song.own'), app.shown[app.shown.length - 1]];
  const library = word => app.read(`answer({ lines: ${word ? `[{ text: '${word}', start: 1, end: 2, words: [{ text: '${word}', space: true, start: 1, end: 2 }] }]` : '[]'}, note: '', plain: '', about: null })`);
  return { app, state, library };
}

test('A slow answer from the library, or none, leaves the timing that was loaded meanwhile', async () => {
  for (const ending of ['answer', 'fail']) {
    const { app, state, library } = await importing();
    assert.deepEqual(state(), ['paper', true, false, 'paper']);
    if (ending === 'answer') library('library'); else app.read('fail(new Error("offline"))');
    await flush();
    assert.deepEqual(state(), ['paper', true, false, 'paper'], ending);
    assert.doesNotMatch(app.node('status').textContent, /library/);
  }
});

test('Nor does it replace timing made by hand meanwhile', async () => {
  const { app, state, library } = await importing();
  app.read('Heard.forget(store); void fetchLyrics(song)'); // asks the library again, and its answer is still on its way
  app.read(`store.set('taps.spotify:track:L', null); studio = { song, had: {} }; bench.close = () => {};
    Object.defineProperty(bench, 'first', { value: settings(song, song.lines) });
    Object.defineProperty(bench, 'state', { value: { ...bench.first, lines: [{ text: 'mine', start: 4, end: 5, words: [{ text: 'mine', space: true, start: 4, end: 5 }] }] } }); endStudio(true)`);
  library('library'); await flush();
  assert.deepEqual(state(), ['mine', false, true, 'mine']);
});

test('Forgetting the files takes their words off the screen, whatever the library says', async () => {
  for (const ending of ['empty', 'fail', 'pending']) {
    const { app, state, library } = await importing();
    app.read('globalThis.confirm = () => true');
    app.node('hear-forget').onclick();
    if (ending === 'empty') library(''); else if (ending === 'fail') app.read('fail(new Error("offline"))');
    await flush();
    assert.deepEqual(state(), ['', false, false, ''], ending);
  }
});

test('Forgetting the files takes their beat off the stage too, whatever the library says', async () => {
  for (const [looked, left] of [['-', null], [null, 200]]) for (const ending of ['empty', 'fail', 'pending']) {
    const { app, library } = await importing();
    app.read(`confirm = () => true; var beats = [], load = show.load.bind(show); show.load = (s, img) => { beats.push(s.beat ? s.beat.times.length : null); return load(s, img); };
      store.set('pulse.spotify:track:L', ${looked ? `'${looked}'` : 'packBeats(Array.from({ length: 200 }, (_, i) => i * .5))'}); pulsing.clear();
      Heard.keep(store, [{ title: 'Lanterns', artists: ['Example'], length: 100, shift: 0, timing: { v: 1, rest: [], lines: [['paper', 0, [['paper', 1, 2, 3]]]] },
        beat: { times: Array.from({ length: 40 }, (_, i) => i * .4), ok: [[0, 39]] } }]);
      useHeard(song)`); await flush();
    assert.equal(app.read('beats.at(-1)'), 40);
    app.read('beats.length = 0'); app.node('hear-forget').onclick();
    assert.equal(app.read('beats[0]'), null, 'gone from the first picture after it');
    if (ending === 'empty') library(''); else if (ending === 'fail') app.read('fail(new Error("offline"))');
    await flush();
    assert.ok(!app.read('beats.includes(40)'), ending);
    assert.equal(app.read('beats.at(-1)'), left, `${ending}: what was looked up takes over`);
  }
});
