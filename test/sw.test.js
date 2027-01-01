const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

// A file missing from the list breaks the app offline; a listed file that doesn't exist stops it installing at all.
test("sw.js lists exactly the files the app is made of", () => {
  const listed = [...read("sw.js").matchAll(/^  "(.+)",$/gm)].map((m) => (m[1] === "./" ? "index.html" : m[1])).sort();
  const actual = fs.readdirSync(root, { recursive: true })
    .map((f) => f.split(path.sep).join("/"))
    .filter((f) => !/^(\.|test\/|training\/|node_modules)/.test(f) && /\.(html|js|css|png|webp|bin|woff2|webmanifest)$/.test(f) && f !== "sw.js" && f !== "balloons/foil.bin").sort(); // the balloons are kept for a film that isn't shown now
  assert.deepEqual(listed, actual);
});

test("the manifest's icons exist", () => {
  for (const { src } of JSON.parse(read("manifest.webmanifest")).icons) assert.ok(fs.existsSync(path.join(root, src)), src);
});
