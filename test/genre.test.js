const test = require("node:test");
const assert = require("node:assert/strict");
const { moodFrom } = require("../genre.js");
const tags = (s) => s.split(", ").map((x) => { const [name, n] = x.split(":"); return { name, count: +n || 1 }; });

test("genres map to the right mood", () => {
  for (const [list, mood] of [
    ["shoegaze:20, alternative rock:12, dream pop:9, noise pop:4, rock:5", "haze"],
    ["hip-hop:9, pop rap:3, pop:6", "street"],
    ["black metal:6, folk metal:2", "heavy"],
    ["house:5, electronic:14, french house:6, disco:3", "neon"],
    ["trip-hop:12, electronic:11, downtempo:4", "haze"],
    ["contemporary r&b:8, soul:4, pop:7", "groove"],
    ["singer-songwriter:4, folk:9, rock:6", "hush"],
    ["pop:12, dance-pop:2", "pop"],
    ["rock:20, art rock:5, classic rock:8", "pop"],
  ]) assert.equal(moodFrom(tags(list)), mood, list);
});

test("no usable tags means no opinion", () => {
  assert.equal(moodFrom([]), null);
  assert.equal(moodFrom(undefined), null);
  assert.equal(moodFrom([{ name: "seen live", count: 40 }]), null);
});
