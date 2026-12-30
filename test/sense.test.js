const test = require("node:test");
const assert = require("node:assert/strict");
const { actOf, castWords, isSmall, signIn, colourIn } = require("../sense.js");

test("words, their forms and their accents find the right act", () => {
  for (const [word, act] of Object.entries({
    fall: "fall", "Falling,": "fall", "burnin'": "burn", shining: "shine", dropped: "fall", "STARS!": "shine", "brûle": "burn",
    "cœur": "beat", "corazón": "beat", "rêve": "float", running: "run", dances: "wave", broken: "break", "(whisper": "shrink", tears: "wave",
  })) assert.equal(actOf(word), act, word);
});

test("ordinary words stay put", () => {
  for (const word of ["the", "king", "thing", "staring", "bring", "during", "red", "", "...", "今日", "love", "string", "bed", "us"]) assert.equal(actOf(word), null, word);
});

test("a line gives out two parts at most, longest notes first", () => {
  const words = [["burn", 0.2], ["to", 1], ["the", 0.1], ["fire", 0.9], ["falling", 0.5]].map(([text, held], i) => ({ text, start: i, end: i + held }));
  const acted = castWords(words, 0.5);
  assert.deepEqual(acted.map((w) => w.act), [undefined, undefined, undefined, "burn", "fall"]);
  assert.equal(acted[3].gusto, 0.5);
  assert.equal(words[3].act, undefined); // the song itself is left alone
});

test("filler words only act when they're held", () => {
  const act = (text, held) => castWords([{ text, start: 0, end: held }])[0].act;
  assert.equal(act("up", 0.2), undefined);
  assert.equal(act("around,", 0.3), undefined);
  assert.equal(act("up", 1), "rise");
  assert.equal(act("fire", 0.2), "burn");
});

test("only words that hold a sentence together count as small", () => {
  for (const word of ["the", "Of", "I'm", "you're,", "les", "el", "の", "って"]) assert.equal(isSmall(word), true, word);
  for (const word of ["love", "never", "no", "go", "夜", "騒がしい", "fuego", "!"]) assert.equal(isSmall(word), false, word);
});

test("a phrase that names a thing says which, and how it moves", () => {
  const say = (s) => s.split(" ").map((text, i) => ({ text, start: i * 0.4, end: i * 0.4 + 0.3 }));
  assert.equal(signIn(say("dancing in the moonlight")).sign, "🌙");
  assert.equal(signIn(say("dancing in the moonlight")).i, 3);
  assert.equal(signIn(say("you broke my heart")).sign, "💔");
  assert.equal(signIn(say("my heart is yours")).sign, "❤");
  assert.equal(signIn(say("nothing here at all")), null);
  const held = say("fire and rain"); held[2].end += 2;
  assert.equal(signIn(held).sign, "🌧", "the one held longest");
});

test("a phrase that names a colour says which, and on what word", () => {
  const say = (s) => s.split(" ").map((text, i) => ({ text, start: i * 0.4, end: i * 0.4 + 0.3 }));
  assert.deepEqual(colourIn(say("under a blue, blue sky")), { name: "blue", i: 2 });
  assert.equal(colourIn(say("tout est noir")).name, "black");
  assert.equal(colourIn(say("a golden morning")).name, "gold");
  for (const s of ["pretty white girl", "brown eyes", "golden hair on the pillow", "she rose up early", "sacred words", "nothing at all"]) assert.equal(colourIn(say(s)), null, s);
});

test("time, wind and cold act too, once they mean it", () => {
  for (const [word, act] of Object.entries({ hours: "tick", wind: "blow", swinging: "swing", secrets: "hide", knives: "cut", frozen: "cold", hiver: "cold" })) assert.equal(actOf(word), act, word);
  assert.equal(castWords([{ text: "time", start: 0, end: 0.2 }])[0].act, undefined);
  assert.equal(castWords([{ text: "time", start: 0, end: 0.9 }])[0].act, "tick");
});
