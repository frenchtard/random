"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { seat } = require("../panel.js");
const read = (f) => fs.readFileSync(`${__dirname}/../${f}`, "utf8");

test("the show keeps its shape and stays clear of the panel and the strip", () => {
  for (const [w, h, side, panel] of [[390, 844, false, 422], [320, 568, false, 284], [844, 390, true, 422], [1440, 810, true, 440], [768, 1024, true, 384], [2560, 1080, true, 440]]) {
    const strip = 72, s = seat({ w, h }, { side, panel, strip }), right = s.x + w * s.k, bottom = s.y + h * s.k;
    assert.ok(s.k > 0.2 && s.k < 1, `${w}x${h}: ${s.k}`);
    assert.ok(s.x >= 0 && s.y >= 0 && right <= (side ? w - panel : w) && bottom <= h - strip - (side ? 0 : panel), `${w}x${h}`);
    if (s.beside) assert.ok(w - right > 150, `${w}x${h}: room for what's on`);
  }
});

test("a window with hardly any room still gets a picture", () => {
  const s = seat({ w: 300, h: 150 }, { side: false, panel: 75, strip: 72 });
  assert.ok(s.k > 0 && Number.isFinite(s.x) && Number.isFinite(s.y));
});

test("everything the app looks for is on the page, once", () => {
  const page = read("index.html"), ids = [...page.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
  const wanted = new Set([...read("app.js").matchAll(/\$\("([^"]+)"\)/g)].map((m) => m[1]));
  assert.deepEqual([...wanted].filter((id) => !ids.includes(id)), []);
  for (const [, id] of page.matchAll(/aria-(?:controls|labelledby|describedby)="([^"]+)"/g)) assert.ok(ids.includes(id), id);
});
