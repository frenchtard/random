const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8"), all = (dir) => fs.readdirSync(path.join(__dirname, "..", dir)).map((f) => read(`${dir}/${f}`)).join("\n");
const grounds = read("grounds.js"), show = read("show.js"), styles = all("styles"), looks = show.slice(show.indexOf("const MOODS = {"), show.indexOf("Styles made for one song")) + styles;

test("every backdrop and wear a genre asks for exists", () => {
  const names = (key) => [...looks.matchAll(new RegExp(`\\b${key}: "(\\w+)"`, "g"))].map((m) => m[1]), backdrops = show.slice(show.indexOf("const BACKDROPS = {")) + grounds;
  assert.ok(names("backdrop").length >= 10);
  for (const n of names("backdrop")) assert.match(backdrops, new RegExp(`\\n    ${n}\\(g, `), n);
  for (const n of names("wear")) assert.match(grounds, new RegExp(`\\n    ${n}: worn\\(`), n);
});
test("scenes listed as not being print are real ones", () => {
  const list = grounds.match(/clean = new Set\(\[(.*?)\]\)/)[1].match(/\w+/g), src = show + styles + all("scenes");
  assert.ok(list.length > 15);
  for (const n of list) assert.match(src, new RegExp(`function ${n}\\(`), n);
});
