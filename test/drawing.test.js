// What the show draws, letter by letter, on a canvas that only writes down what it's told.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const Letters = require('../letters.js');
const source = fs.readFileSync(`${__dirname}/../show.js`, 'utf8');

// Expose internal functions on an in-memory copy. Trace the draw operations in
// lieu of rasterizing fonts, so changes in glyphs or positioning are observable.
function instrument() {
  const calls = [];
  const g = {
    canvas: {},
    measureText(text) {
      const width = [...text].length * 100;
      return { width, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width,
        actualBoundingBoxAscent: 145, actualBoundingBoxDescent: 30 };
    },
  };
  for (const op of ['save', 'restore', 'translate', 'scale', 'rotate', 'fillText'])
    g[op] = (...args) => { calls.push([op, ...args]); };
  const ctx = { window: { Moves: { ACTS: {} } }, document: { createElement: () => ({ getContext: () => g }) } };
  const hooks = `window.probe = { readable, setType, lag, still, frame(g,t,paint) {
    life = 0; surface = g.canvas; now = t; paint(g,t);
  }};`;
  vm.runInNewContext(source.replace('window.Show = {', hooks + '\nwindow.Show = {'), ctx);
  return { ...ctx.window.probe, g, calls };
}
function line(text, duration, level) {
  const words = text.split(' ').map((text, i) => ({
    text, space: true, start: 1 + i * duration, end: 1 + (i + 1) * duration,
  }));
  return Letters.pace([{ text, start: 1, end: words.at(-1).end, words }], level);
}
test('Reduced motion keeps a complete line still between two word starts with automatic pacing', () => {
  const { still, frame, g, calls } = instrument();
  const [l] = line('Monitor Paper', 2);
  const paint = still({ W:390, H:844, way:{hero:'white', a:'gray'} }, l.words);
  const at = t => { calls.length = 0; frame(g, t, paint); return calls.slice(); };
  const first = at(1.01), second = at(1.42);
  const text = events => events.filter(([op]) => op === 'fillText').map(([,s]) => s).join('').replace(/ /g, '');
  assert.equal(text(first), 'MonitorPaper', 'whole line visible even during the first word');
  assert.deepEqual(first, second, 'no moving or scaling glyphs during the same word');
});
test('Portrait splits keep each fragment’s last letter within the time of its fragment', () => {
  const { readable, setType } = instrument();
  const [l] = readable(line('understandingly now', 1), true);
  const parts = l.words.slice(0, -1);
  assert.equal(parts.map(w=>w.text).join(''), 'understandingly');
  const arrivals = parts.map(w => {
    const cut = setType([w], 'any', false).cuts[0];
    return {text:w.text, last:Math.max(...cut.parts.map(p=>p.t)), end:w.end};
  });
  assert.ok(arrivals.every(x => x.last <= x.end), JSON.stringify(arrivals));
});
test('Portrait splits of a manually respelled word show the edited spelling just once', () => {
  const { readable, setType } = instrument();
  const lines = line('understandingly now', 1);
  lines[0].words[0].sung = 'understandably';
  const [cut] = readable(lines, true);
  const drawn = cut.words.slice(0,-1).map(w=>setType([w],'any',false).cuts[0].text).join('');
  assert.equal(drawn, 'understandably');
});
