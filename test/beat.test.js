const test = require("node:test");
const assert = require("node:assert/strict");
const Beat = require("../beat.js");
const Clock = require("../clock.js");

// Someone tapping, a little unevenly, `n` beats from `from`.
let seed = 5;
const wobble = (by) => { seed = (seed * 48271) % 2147483647; return (seed / 2147483647 - 0.5) * 2 * by; };
const taps = (from, n, { period = 0.5, at = 0.13, by = 0.03, off = 0, run = 0 } = {}) => ({ run, taps: Array.from({ length: n }, (_, i) => at + (Math.ceil((from - at) / period) + i) * period + wobble(by) + off) });
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what || ""} ${a} should be within ${by} of ${b}`);

test("finds the tempo and where the beat falls", () => {
  const b = Beat.solve([taps(10, 20)]);
  near(b.period, 0.5, 0.004, "period");
  near(Beat.late(b, 15.13), 0, 0.03, "beat");
  const [from, to] = Beat.reach(b);
  assert.ok(from < 10 && to > 25 && to < 150, `sure from ${from} to ${to}`);
});

test("a missed tap and a bounced finger don't throw it", () => {
  const r = taps(10, 22);
  r.taps.splice(7, 2);
  r.taps.splice(12, 0, r.taps[11] + 0.06);
  near(Beat.solve([r]).period, 0.5, 0.004);
});

test("a second round further on carries it through the song", () => {
  const b = Beat.solve([taps(10, 20), taps(45, 16)]);
  near(b.period, 0.5, 0.0008);
  assert.ok(Beat.reach(b)[1] > 150);
  assert.ok(Beat.solve([taps(10, 20), taps(45, 12, { period: 1 })]).period < 0.51, "tapping half as often is the same beat");
});

test("a measured tempo makes one round go much further, unless it isn't what's being tapped", () => {
  const one = [taps(10, 14)], alone = Beat.reach(Beat.solve(one))[1], b = Beat.solve(one, 120);
  near(b.period, 0.5, 0.0003);
  assert.ok(b.measured && Beat.reach(b)[1] > alone + 40, `${alone} -> ${Beat.reach(b)[1]}`);
  near(Beat.solve(one, 60).period, 0.5, 0.0003, "listed at half the speed");
  near(Beat.solve(one, 240).period, 0.5, 0.0003, "listed at twice the speed");
  const wrong = Beat.solve(one, 131);
  assert.equal(wrong.measured, false);
  near(wrong.period, 0.5, 0.004);
});

test("says why when it can't", () => {
  assert.equal(Beat.solve([taps(10, 5)]).why, "few");
  assert.equal(Beat.solve([{ run: 0, taps: [1, 1.3, 2.1, 2.4, 3.3, 3.6, 4.6, 4.9, 5.8, 6.5, 6.8] }]).why, "uneven");
  assert.equal(Beat.solve([taps(10, 20), taps(40, 20, { period: 0.55 })]).why, "tempo");
  assert.equal(Beat.solve([taps(10, 10, { by: 0.05 }), taps(200, 10, { by: 0.05 })]).why, "far");
  const faster = []; let t = 10, p = 0.5;
  for (let i = 0; i < 30; i++) { faster.push(t); t += p; p *= 0.99; }
  assert.equal(Beat.solve([{ run: 0, taps: Beat.warmed(faster) }]).why, "uneven");
});

test("a false start is forgiven", () => {
  const r = taps(10, 14);
  r.taps.unshift(8.2, 9.1);
  assert.equal(Beat.solve([{ run: 0, taps: Beat.warmed(r.taps) }]).why, undefined);
});

test("taps on a known beat say how far out the clock is this time", () => {
  const known = [taps(10, 20), taps(45, 16)];
  for (const off of [0.11, -0.09]) near(Beat.solve([...known, taps(30, 10, { off, run: 1 })]).ahead[1], off, 0.03, "ahead");
  assert.equal(Beat.solve([...known, taps(30, 10, { off: 0.25, run: 1 })]).why, "between", "on the off-beat");
});

test("only words already near the beat move, and they stay in order", () => {
  const b = Beat.solve([taps(0, 40, { by: 0 })]);
  const words = [[5.15, 5.4], [5.52, 5.6], [5.63 + 0.02, 6]].map(([start, end]) => ({ text: "x", start, end, space: true }));
  const line = { text: "x x x", start: 5.15, end: 6, words }, [out] = Beat.tighten([line], b);
  near(out.words[0].start, 5.13, 0.003);
  assert.equal(out.words[1].start, 5.52);
  near(out.words[2].start, 5.63, 0.003);
  assert.equal(out.start, out.words[0].start);
  assert.equal(line.words[0].start, 5.15, "the lyrics themselves aren't touched");
  const late = { ...line, start: 900, end: 901, words: words.map((w) => ({ ...w, start: w.start + 895, end: w.end + 895 })) };
  assert.equal(Beat.tighten([late], Beat.solve([taps(10, 10)]))[0], late, "too far from any tap");
});

test("saves survive a round trip, and rubbish is ignored", () => {
  const rounds = [taps(10, 20), taps(45, 16, { run: 1 })];
  near(Beat.solve(Beat.unpack(Beat.pack(rounds)).rounds).period, Beat.solve(rounds).period, 1e-4);
  assert.equal(Beat.unpack(Beat.pack(rounds, 120.1)).bpm, 120.1);
  for (const bad of [null, "", "{}", '{"v":1,"rounds":[]}', '{"v":1,"rounds":[[0,["a"]]]}']) assert.equal(Beat.unpack(bad), null);
});

test("the clock keeps what the listener told it until a pause or a skip", () => {
  let now = 0;
  const c = Clock.create(() => now), report = (stale) => c.sync(now / 1000 - stale, now, now, true, 200, false);
  c.sync(0, 0, 0, true, 200, true);
  const run = c.run;
  for (now = 1000; now < 9000; now += 1000) report(0.12);
  const before = c.now();
  c.shift(0.12);
  near(c.now(), before + 0.12, 1e-9);
  for (; now < 30000; now += 1000) report(0.05 + (now % 3000) / 6000);
  near(c.now(), before + 0.12 + (now - 9000) / 1000, 0.001);
  assert.equal(c.run, run);
  c.sync(100, now, now, true, 200, false);
  near(c.now(), 100, 0.001);
  assert.notEqual(c.run, run);
  assert.equal(c.pin, null);
  // A skip back too small to spot at once still wins in the end.
  c.shift(0.05);
  const again = c.run, from = now;
  for (now += 1000; now < from + 12000; now += 1000) c.sync(100 + (now - from) / 1000 - 1.5, now, now, true, 200, false);
  near(c.now(), 100 + (now - from) / 1000 - 1.5, 0.05);
  assert.notEqual(c.run, again);
});

/* Beats looked up rather than tapped: a band that speeds up as it goes. */
const drifting = (n = 300, p = 0.5) => { const out = [0.6]; for (let i = 1; i < n; i++) out.push(out[i - 1] + p * (1 - 0.00012 * i)); return out; };
const heardAs = (list) => list.map((t) => Math.round(t / 0.0116) * 0.0116);

test("a heard beat is followed as it drifts, and jumps aren't trusted", () => {
  const real = drifting(), b = Beat.heard(heardAs(real), 120);
  assert.ok(b);
  for (let i = 0; i < 300; i++) assert.ok(Math.abs(Beat.when(b, i) - real[i]) < 0.008);
  for (const t of [0.1, 30, 77.7, 200]) assert.ok(Math.abs(Beat.when(b, Beat.count(b, t)) - t) < 1e-6);
  const cut = heardAs(real).map((t, i) => (i >= 150 ? t + 0.21 : t)), c = Beat.heard(cut, 120);
  assert.equal(c.ok.length, 2);
  assert.ok(!Beat.sure(c, (cut[149] + cut[150]) / 2) && Beat.sure(c, 30) && Beat.sure(c, 100));
  assert.equal(Beat.heard(heardAs(real), 97), null, "another tempo");
  assert.equal(Beat.heard(heardAs(real).map((t, i) => t + (i % 3) * 0.13), 0), null, "all over the place");
  for (const bad of [null, [], [1, 2, 3], Array(50).fill(1)]) assert.equal(Beat.heard(bad), null);
});

test("one round of taps moves a heard beat for the whole song", () => {
  const real = drifting(), b = Beat.heard(heardAs(real.map((t) => t + 0.2)), 120), taps = (from, n, by = 1) => real.filter((_, i) => i >= from && (i - from) % by === 0).slice(0, n);
  const one = Beat.join([{ run: 0, taps: taps(20, 10) }], 120, b);
  assert.ok(!one.why && one.times);
  for (const i of [30, 150, 280]) assert.ok(Math.abs(Beat.late(one, real[i])) < 0.03, `beat ${i}`);
  // Tapped half as often, it's every other beat, and the right ones.
  const slow = Beat.join([{ run: 0, taps: taps(21, 10, 2) }], 120, b);
  assert.ok(Math.abs(slow.period - 1) < 0.03);
  assert.ok(Math.abs(Beat.late(slow, real[201])) < 0.03 && Math.abs(Beat.late(slow, real[200])) > 0.4);
  // A later round that no longer fits one steady tempo still fits the beat that was heard.
  const both = Beat.join([{ run: 0, taps: taps(10, 10) }, { run: 0, taps: taps(270, 10) }], 0, b);
  assert.ok(!both.why && Math.abs(Beat.late(both, real[150])) < 0.03);
});

test("snapping puts sloppy taps back on the beat, in order, without touching the lyrics", () => {
  const b = Beat.solve([taps(0, 60, { by: 0 })]), p = b.period, truth = [0, 1, 1.5, 2, 3, 4, 4.5, 5.5].map((k) => b.at + (12 + k) * p);
  const slips = [0.06, 0.02, 0.09, 0.05, 0.08, 0.03, 0.07, 0.04], words = truth.map((t, i) => ({ text: `w${i}`, start: t + slips[i], end: t + slips[i] + 0.2, space: true }));
  const line = { text: "w", start: words[0].start, end: words[7].end, words }, before = JSON.stringify(line), [out] = Beat.snap([line], b);
  out.words.forEach((w, i) => near(w.start, truth[i], 0.02));
  assert.equal(JSON.stringify(line), before);
  assert.equal(out.start, out.words[0].start);
  for (let i = 0; i < 8; i++) { assert.ok(out.words[i].end > out.words[i].start); if (i) assert.ok(out.words[i].start > out.words[i - 1].start && out.words[i].start >= out.words[i - 1].end - 1e-9); }
});
test("snapping leaves alone what it can't place", () => {
  const b = Beat.solve([taps(0, 60, { by: 0 })]), run = Array.from({ length: 30 }, (_, i) => ({ text: "x", start: 8 + i * 0.04, end: 8.03 + i * 0.04 }));
  const fast = { text: "x", start: 8, end: 9.3, words: run }, blank = { text: "", start: 10, end: 12, words: [] }, far = { text: "y", start: 900, end: 901, words: [{ text: "y", start: 900, end: 901 }] };
  const out = Beat.snap([fast, blank, far], Beat.solve([taps(10, 10)]));
  assert.equal(out[0], fast); assert.equal(out[1], blank); assert.equal(out[2], far);
  assert.deepEqual(Beat.snap([], b), []);
});

test("taps made while the clock is still settling keep the tempo they were tapped at", () => {
  // The first answer was slow, so we start 0.18 s behind and glide into place over the next few reports.
  let now = 0; const c = Clock.create(() => now), taps = [], stamps = [];
  c.sync(4 - 0.18, 0, 0, true, 200, true);
  for (now = 50; now <= 8050; now += 50) {
    if (now % 1200 === 0) c.sync(4 + now / 1000, now, now, true, 200, false);
    if (now % 500 === 250) { taps.push(c.now()); stamps.push(c.now() - c.zero()); }
  }
  const steady = Beat.solve([{ run: 0, taps: stamps.map((t) => t + c.zero()) }]), moved = Beat.solve([{ run: 0, taps }]);
  near(60 / steady.period, 120, 0.01);
  assert.ok(moved.why || Math.abs(60 / moved.period - 120) > 0.5, "without that, the tempo comes out wrong");
});

test("lining words up never swaps neighbours, and leaves voices that overlap to overlap", () => {
  const beat = Beat.heard(Array.from({ length: 200 }, (_, i) => i / 2), 120);
  const line = (...ts) => ({ text: ts.map(() => "a").join(" "), start: ts[0], end: ts.at(-1) + 0.3, words: ts.map((start, i) => ({ text: "a", space: true, start, end: ts[i + 1] ?? start + 0.3 })) });
  let turn = 11; const roll = () => (turn = (turn * 48271) % 2147483647) / 2147483647;
  for (const move of [Beat.snap, Beat.tighten]) for (let n = 0; n < 400; n++) {
    let t = 5 + roll();
    const lines = Array.from({ length: 5 }, () => line(...Array.from({ length: 1 + Math.floor(roll() * 5) }, () => (t += 0.03 + roll() ** 2 * 0.6))));
    const all = move(lines, beat).flatMap((l) => l.words.map((w) => w.start));
    all.forEach((x, i) => assert.ok(!i || x > all[i - 1], `${move.name} ${n}: ${all[i - 1]} then ${x}`));
  }
  const both = [line(10.02, 10.51, 11.03, 11.49), line(10.52, 11.01), { text: "", start: 12, end: 12, words: [] }, line(12.49)];
  assert.deepEqual(Beat.tighten(both, beat).flatMap((l) => l.words.map((w) => w.start)), [10, 10.5, 11, 11.5, 10.5, 11, 12.5]);
});

test("a looked-up beat that was dragged stays where it was put", () => {
  const heard = Beat.solve([{ run: 0, taps: Array.from({ length: 40 }, (_, i) => 1 + i * 0.5) }]), text = Beat.dragged(null, 0.08), now = Beat.known(text, heard);
  assert.ok(Math.abs(Beat.when(now, 10) - Beat.when(heard, 10) - 0.08) < 1e-9);
  assert.ok(Math.abs(Beat.unpack(Beat.dragged(text, 0.02)).by - 0.1) < 1e-9, "drags add up");
  assert.equal(Beat.dragged(text, -0.08), null, "and dragging it back leaves nothing to remember");
  assert.equal(Beat.known(null, heard), heard); assert.equal(Beat.known(text, null), null);
});

test("a tapped beat that's dragged takes its taps along", () => {
  const taps = Array.from({ length: 16 }, (_, i) => 2 + i * 0.5), text = Beat.pack([{ run: 0, taps }]), was = Beat.known(text, null), now = Beat.known(Beat.dragged(text, -0.05), null);
  assert.ok(Math.abs(Beat.when(now, 10) - Beat.when(was, 10) + 0.05) < 0.002);
});
