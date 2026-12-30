const test = require("node:test");
const assert = require("node:assert/strict");
const { rhymes, families } = require("../rhyme.js");
const pairs = (s) => s.split("|").map((p) => p.split(" "));

test("words rhyme by sound, not by spelling", () => {
  for (const [a, b] of pairs("night fight|train rain|time rhyme|money honey|runnin' gunning|hoping coping|hopping stopping|day way|flow go|mind find|street heat|baby maybe|city pretty|bank tank|stack track|love above|you through|move groove|fire higher|bought thought|station nation|played stayed|faces places|flame shame|enough tough|name train")) assert.ok(rhymes(a, b), `${a} / ${b}`);
  for (const [a, b] of pairs("night day|cat dog|love move|cold cool|name time|talk take|running singing|happy city|bed bad|food good|cut put|back luck")) assert.ok(!rhymes(a, b), `${a} / ${b}`);
});

test("French and Spanish go by their own rules", () => {
  for (const [a, b] of pairs("amour toujours|beau eau|fou vous|moi toi|aimer danser|chanson raison|feu yeux")) assert.ok(rhymes(a, b, "fr"), `${a} / ${b}`);
  for (const [a, b] of pairs("corazón canción|despacito favorito|vida herida|noche coche")) assert.ok(rhymes(a, b, "es"), `${a} / ${b}`);
  assert.ok(!rhymes("amor canción", "es") && !rhymes("vida", "noche", "es"));
});

const say = (...lines) => lines.map((l) => l.split(" ").map((text) => ({ text })));
test("a family is two different words near each other, one of them ending a line", () => {
  const [a, b, c] = families(say("waiting for the train", "standing in the rain", "never going home"));
  assert.ok(a[3] >= 0 && a[3] === b[3]); assert.ok(c.every((x) => x === -1));
  assert.ok(families(say("give me more", "give me more")).flat().every((x) => x === -1), "a word doesn't rhyme with itself");
  const far = families(say("see the train", "a b", "c d", "e f", "g h", "feel the rain"));
  assert.ok(far.flat().every((x) => x === -1), "too far apart to hear");
});

test("nothing to rhyme with is no trouble", () => {
  assert.deepEqual(families([]), []);
  assert.deepEqual(families([[], [{ text: "..." }], [{ text: "愛" }], [{ text: "حب" }], [{ text: "constructor" }], [{ text: "toString" }]]).flat(), [-1, -1, -1, -1, -1]);
});
