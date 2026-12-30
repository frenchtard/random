const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const show = fs.readFileSync(path.join(__dirname, "../show.js"), "utf8"), from = show.indexOf("  function voiced("), voiced = new Function(`${show.slice(from, show.indexOf("\n  }\n", from) + 4)}\nreturn voiced;`)();
const back = (text) => voiced([{ text, words: text.split(" ").map((t) => ({ text: t })) }])[0].words.filter((w) => w.back).map((w) => w.text);

test("what's in brackets is sung by somebody else", () => {
  assert.deepEqual(back("hold on (hold on) hold on (oh)"), ["(hold", "on)", "(oh)"]);
  assert.deepEqual(back("(say it again) I want you"), ["(say", "it", "again)"]);
  assert.deepEqual(back("nothing to see here"), []);
});

test("a bracket nobody closed is only a typo", () => {
  assert.deepEqual(back("hold on (hold on"), []);
  assert.deepEqual(back("one (two) three (four"), []);
  assert.deepEqual(back("hold on :) (yes)"), ["(yes)"]);
});
