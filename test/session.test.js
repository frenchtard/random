// app.js as shipped, with a pretend page, clock and Spotify. Only the answers a test hands over ever arrive.
"use strict";
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = ['clock.js', 'lyrics.js', 'singing.js', 'tap.js', 'beat.js', 'trail.js', 'letters.js',
  'shape.js', 'genre.js', 'learned.js', 'vibe.js', 'mind.js', 'tones.js', 'app.js']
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

async function setup({expired = false} = {}) {
  let ms = 0;
  const nodes = new Map(), data = new Map(), handlers = {}, polls = [], tokens = [];
  const noop = () => {};
  const node = id => {
    if (!nodes.has(id)) nodes.set(id, {
      textContent: '', showModal: noop, close: noop, focus: noop, children: [], options: [{}], add: noop, setAttribute: noop,
      removeAttribute: noop, classList: {add: noop, remove: noop, contains: () => false},
      style: {setProperty: noop},
    });
    return nodes.get(id);
  };
  const doc = {
    hidden: false, body: node('body'), documentElement: node('html'), getElementById: node,
    addEventListener: (key, fn) => { handlers[key] = fn; }, querySelector: () => null,
  };
  const localStorage = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)), removeItem: key => data.delete(key),
  };
  localStorage.setItem('biglyrics.refresh', 'dummy-initial');
  localStorage.setItem('biglyrics.expires', expired ? 0 : 4600000);
  const scope = {
    console, URLSearchParams, AbortController, AbortSignal, localStorage,
    document: doc, location: new URL('http://127.0.0.1/'), navigator: {userAgent: 'test'},
    performance: {now: () => ms}, Date: class extends Date { static now() { return 1000000 + ms; } },
    addEventListener: noop, requestAnimationFrame: noop, setTimeout: noop, clearTimeout: noop,
    matchMedia: () => ({matches: false, addEventListener: noop}),
    Option: class {}, MutationObserver: class {observe() {}},
    Clip: {able: async () => ({codec:'fake'}), span: require('../clip.js').span},
    devicePixelRatio: 1,
    Show: {
      moods: [], tailored: () => null, isTailored: () => false, hasPhotos: () => false,
      create: () => ({load: () => ({}), wearing: {free: false}, film: noop, shots: [],
        setBold: noop, reserve: noop, resize: noop, setCalm: noop}),
    },
    async fetch(url, opts = {}) {
      const path = new URL(url).pathname;
      if (path.endsWith('/currently-playing') || path.endsWith('/api/token')) {
        const queue = path.endsWith('/api/token') ? tokens : polls;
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
    node, read, polls, tokens, localStorage,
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
