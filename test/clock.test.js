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
