"use strict";
const test = require("node:test");
const assert = require("node:assert");
const Tones = require("../tones.js");

test("an artist's own colours are found however the name is written", () => {
  assert.ok(Tones.waysOf(["TV Girl"]).length >= 4);
  assert.ok(Tones.waysOf(["Somebody Else", "tv  girl"]));
  assert.equal(Tones.waysOf(["Nobody"]), null);
  assert.equal(Tones.waysOf(undefined), null);
});

test("colours that keep coming back on the covers are the artist's", () => {
  const pink = { h1: 350, h2: 250, c: 0.9 }, odd = { h1: 120, h2: 160, c: 0.5 };
  const { h1, h2, sure } = Tones.common([pink, { ...pink, h1: 355 }, odd, { c: 0 }, null]);
  assert.ok(h1 >= 345 && h1 <= 358, String(h1));
  assert.ok(Math.abs(h2 - 250) < 5, String(h2));
  assert.ok(sure > 0.4 && sure <= 1);
  assert.equal(Tones.common([pink, { c: 0 }]), null, "one cover says nothing about the rest");
});

test("the song's own cover always comes first", () => {
  const tones = { h1: 350, h2: 250 };
  assert.deepEqual(Tones.blend({ h1: 10, h2: 200, c: 1, alone: false }, tones), { h1: 10, h2: 200, c: 1, alone: false });
  assert.equal(Tones.blend({ h1: 345, h2: 30, c: 1, alone: true }, tones).h2, 250, "a second colour that isn't the first again");
  assert.equal(Tones.blend({ c: 0 }, tones).tint, 350, "an accent for a black and white cover");
  assert.equal(Tones.blend({ c: 0, tint: 90 }, tones).tint, 90);
  assert.deepEqual(Tones.blend({ c: 0 }, null), { c: 0 });
});
