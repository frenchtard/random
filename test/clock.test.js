const test = require("node:test");
const assert = require("node:assert/strict");
const { create } = require("../clock.js");

// Play a song from time zero, with each report stale by `lag(i)` seconds.
function play(lag, reports = 40, jump = () => 0) {
  let t = 1e6;
  const zero = t, clock = create(() => t), errors = [];
  for (let i = 0; i < reports; i++) {
    const truth = () => (t - zero) / 1000 + jump(i);
    const sent = t, pos = truth() + 0.05 - lag(i);
    t += 100;
    clock.sync(Math.max(0, pos), sent, t, true, 500, i === 0);
    errors.push(clock.now() - truth());
    t += 3000;
  }
  return errors;
}

test("stale reports don't drag the clock around", () => {
  const settled = play((i) => [0.1, 0.9, 0.4, 1, 0, 0.7][i % 6]).slice(10);
  assert.ok(Math.max(...settled) - Math.min(...settled) < 0.15, String(settled));
  assert.ok(Math.abs(settled.at(-1)) < 0.15);
});

test("skipping is followed at once, and small skips back soon after", () => {
  const skipped = (by) => play(() => 0, 40, (i) => (i >= 15 ? by : 0));
  assert.ok(Math.abs(skipped(30)[15]) < 0.1);
  assert.ok(Math.abs(skipped(-30)[15]) < 0.1);
  assert.ok(Math.abs(skipped(-1.5)[18]) < 0.1);
  assert.ok(Math.abs(skipped(-0.8)[24]) < 0.1);
});

test("pausing stops the clock", () => {
  let t = 0;
  const clock = create(() => t);
  clock.sync(10, 0, 0, true, 200, true);
  t = 2000;
  clock.sync(12, 2000, 2000, false, 200, false);
  t = 9000;
  assert.equal(clock.now(), 12);
});

test("the log keeps this song's reports and says when it started over", () => {
  let t = 0;
  const clock = create(() => t);
  clock.sync(50, 0, 0, true, 200, true);
  t = 3000;
  clock.sync(0, 3000, 3000, true, 200, true);
  t = 6000;
  clock.sync(90, 6000, 6000, true, 200, false);
  assert.deepEqual(clock.log.map((x) => [x.pos, x.reset]), [[0, true], [90, true]]);
});

test("an answer without a position leaves the clock where it was", () => {
  let t = 0;
  const clock = create(() => t);
  clock.sync(0, 0, 0, true, 200, true);
  t = 60000;
  clock.sync(60, 60000, 60000, true, 200, false);
  const run = clock.run;
  t = 63000;
  clock.sync(null, 63000, 63000, true, 200, false);
  assert.ok(Math.abs(clock.now() - 63) < 0.01, String(clock.now()));
  assert.equal(clock.run, run);
  // Pausing and playing on without one works too, and the next real position is trusted straight away.
  t = 64000;
  clock.sync(undefined, 64000, 64000, false, 200, false);
  t = 70000;
  assert.ok(Math.abs(clock.now() - 64) < 0.01);
  clock.sync(null, 70000, 70000, true, 200, false);
  t = 71000;
  assert.ok(Math.abs(clock.now() - 65) < 0.01);
  clock.sync(66, 71000, 71000, true, 200, false);
  assert.ok(Math.abs(clock.now() - 66) < 0.01, String(clock.now()));
  // A new song has to start somewhere.
  clock.sync(null, 71000, 71000, true, 180, true);
  assert.equal(clock.now(), 0);
  assert.equal(clock.length, 180);
});

test("a shift the listener takes back leaves no trace", () => {
  let t = 0;
  const clock = create(() => t), plain = create(() => t), hear = (at, pos, fresh) => { t = at * 1000; for (const c of [clock, plain]) c.sync(pos, t, t, true, 200, fresh); };
  hear(0, 0, true); hear(3, 2.9);
  const pin = clock.pin;
  clock.shift(-0.1);
  hear(6, 5.95);
  assert.ok(clock.pin !== null && Math.abs(clock.now() - plain.now()) > 0.05);
  clock.unshift(-0.1, pin);
  assert.equal(clock.pin, null);
  hear(9, 8.95); hear(12, 11.95);
  assert.ok(Math.abs(clock.now() - plain.now()) < 0.02, `${clock.now()} ${plain.now()}`);
});

test("the log measures each report against the stretch it belongs to, and says what the clock really did", () => {
  let t = 0;
  const clock = create(() => t), hear = (at, pos, fresh) => { t = at * 1000; const was = clock.now(); clock.sync(pos, t, t, true, 200, fresh); return clock.now() - was; };
  hear(0, 0, true); hear(3, 2.9); hear(6, 6);
  hear(9, 170); // skipped ahead
  const did = [hear(12, 173.1), hear(15, 176.6)];
  hear(18, 20); hear(21, 23);
  const late = clock.log.map((r) => r.start - r.best);
  assert.ok(late.every((x) => Math.abs(x) < 0.7), String(late));
  assert.deepEqual(clock.log.slice(4, 6).map((r) => r.moved.toFixed(3)), did.map((x) => x.toFixed(3)));
});

// One slow answer, and all its delay on the way out.
function simulate(at, ms, jump = 0) {
  let now = 0;
  const clock = create(() => now);
  const errors = [];
  for (let i=0; i<10; i++) {
    const sent = now;
    now += i === at ? ms : 50;
    const truth = 10 + now/1000 + (i >= at ? jump : 0);
    // The slow request spends all of its time outbound. The server sees
    // the current position at the end of the trip. The others are symmetric.
    const pos = i === at ? truth : truth - 0.025;
    clock.sync(pos,sent,now,true,360,i===0);
    errors.push(Math.round(1000*(clock.now()-truth)));
    now += 1200;
  }
  return errors;
}

test('A slow first response is corrected by the first fast report', () => {
  assert.deepEqual(simulate(0,1600).slice(1),Array(9).fill(0));
});
test('A slow second response cannot pull the lyrics ahead by 800 ms', () => {
  assert.deepEqual(simulate(1,1600),Array(10).fill(0));
});
test('A slow second response cannot masquerade as a 1.2 s skip', () => {
  assert.deepEqual(simulate(1,2400),Array(10).fill(0));
});
test('A real large seek on a slow request still takes effect immediately', () => {
  for (const jump of [30,-4]) {
    const errors = simulate(1,2400,jump);
    assert.ok(Math.abs(errors[1]) <= 1200);
    assert.deepEqual(errors.slice(2),Array(8).fill(0));
  }
});

test('One fast but stale position cannot outweigh 59 subsequent accurate samples', () => {
  let ms = 0;
  const clock = create(() => ms);
  const errors = [];
  for (let i=0; i<70; i++) {
    // Smooth playback starting at 10 s. All samples taken at request midpoint.
    // The eleventh response is fast but its position is stale by 800 ms.
    const sent = ms;
    ms += i===10 ? 50 : 400;
    const pos = 10 + (sent + ms)/2000 - (i===10 ? 0.8 : 0);
    clock.sync(pos,sent,ms,true,360,i===0);
    errors.push(clock.now() - (10 + ms/1000));
    ms += clock.reports.length < 8 || clock.unsure ? 1200 : 3000;
  }
  assert.ok(Math.abs(errors[9]) < 0.001);
  assert.ok(Math.abs(errors.at(-1)) < 0.15,
    'Still off by '+Math.round(errors.at(-1)*1000)+' ms after 59 accurate reports');
});

// Plays `seconds` with a report every 1.2 s, `stale(i)` seconds old. -> the time on screen, frame by frame
function watched(seconds, stale) {
  let now = 1000; const clock = create(() => now), seen = [];
  for (let i = 0, next = 1000; now < 1000 + seconds * 1000; now += 1000 / 60) {
    if (now >= next) { const sent = now - 80; clock.sync((now - 40) / 1000 + 4 - stale(i), sent, now, true, 90, i === 0); i++; next += 1200; }
    seen.push({ now: (now - 1000) / 1000, shown: clock.shown(), told: clock.now() });
  }
  return { clock, seen };
}
test("what's on screen speeds up or slows down a little for a correction, and never jumps or goes back", () => {
  const { seen } = watched(20, (i) => [0.3, 0.1, 0.24, 0.02, 0.2, 0.16, 0][i % 7]);
  const steps = (k) => seen.slice(1).map((x, i) => (x[k] - seen[i][k]) * 60);
  assert.ok(Math.max(...steps("told").map((d) => Math.abs(d - 1))) > 1.5, "the clock itself did jump");
  for (const d of steps("shown")) assert.ok(d > 0.6 && d < 1.4, `${d.toFixed(2)} times the speed`);
  for (const x of seen.filter((q) => q.now > 12)) assert.ok(Math.abs(x.shown - x.told) < 0.06, "and it arrives");
});
test("a skip, a pause and a nudge show at once", () => {
  let now = 0; const clock = create(() => now), at = (pos, playing = true, fresh = false) => clock.sync(pos, now - 40, now, playing, 200, fresh);
  at(10, true, true); now = 1200; at(11.1); now = 2400; at(40);
  assert.equal(clock.shown(), clock.now()); now = 3600; at(41.1); now = 4000; clock.jump(80, true); assert.equal(clock.shown(), 80);
  clock.shift(0.3); assert.ok(Math.abs(clock.shown() - 80.3) < 1e-9);
  now = 5000; at(81.3, false); assert.equal(clock.shown(), clock.now());
});
