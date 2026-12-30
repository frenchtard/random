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
