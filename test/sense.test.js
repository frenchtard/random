const test = require("node:test");
const assert = require("node:assert/strict");
const { actOf, castWords, isSmall, signIn, colourIn, starOf, marksOf } = require("../sense.js");

test("words, their forms and their accents find the right act", () => {
  for (const [word, act] of Object.entries({
    fall: "fall", "Falling,": "fall", "burnin'": "burn", shining: "shine", dropped: "fall", "STARS!": "shine", "brûle": "burn",
    "cœur": "beat", "corazón": "beat", "rêve": "float", running: "run", dances: "wave", broken: "break", "(whisper": "shrink", tears: "wave",
  })) assert.equal(actOf(word), act, word);
});

test("ordinary words stay put", () => {
  for (const word of ["the", "thing", "staring", "during", "red", "", "...", "今日", "string", "us"]) assert.equal(actOf(word), null, word);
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

test("everyday words act when they're sung like they mean it", () => {
  for (const [word, act] of Object.entries({ love: "yearn", kissing: "yearn", lonely: "alone", "stop!": "stop", waiting: "stop", eyes: "look", never: "no", "won't": "no", knocking: "hit", died: "die", calling: "ring", walked: "walk", free: "open", drunk: "drunk", forever: "endless", heavy: "heavy", stoned: "drunk", pulled: "pull", slowly: "slow", talking: "talk", amour: "yearn", nunca: "no" })) assert.equal(actOf(word), act, word);
  const act = (text, held) => castWords([{ text, start: 0, end: held }])[0].act;
  for (const word of ["love", "never", "wait", "look"]) { assert.equal(act(word, 0.3), undefined, word); assert.ok(act(word, 0.8), word); }
  for (const word of ["hat", "needle", "notice", "opera", "during"]) assert.equal(actOf(word), null, word);
});

test("the words songs are full of have moves too", () => {
  for (const [word, act] of Object.entries({ midnight: "night", "driving": "drive", hated: "mad", singing: "sing", parties: "party", "money,": "cash", smiling: "smile", sorry: "sad", hurts: "hurt", lies: "lie", lying: "lie", changes: "change",
    morning: "wake", again: "again", strong: "strong", deeper: "low", sugar: "sweet", magic: "magic", shot: "shot", devil: "wicked", pray: "pray", home: "home", world: "world", life: "live", ending: "end", scares: "shake", called: "ring", thoughts: "mind", streets: "city",
    hands: "reach", games: "play", body: "move", feelings: "feel", remember: "recall", noche: "night", dinero: "cash", ville: "city", monde: "world", mundo: "world", sonrisa: "smile" })) assert.equal(actOf(word), act, word);
  for (const word of ["cares", "cared", "caring", "wines", "evening", "player", "ladder", "handsome", "homie", "badge", "ended up".split(" ")[1] + "on", "liver", "singe", "headed", "playlist", "sin", "main", "he'll", "He’ll", "we'd", "sold", "hats", "rags", "card", "mars", "lasts", "amend", "news"]) assert.equal(actOf(word), null, word);
  const act = (text, held) => castWords([{ text, start: 0, end: held }])[0].act;
  for (const word of ["night", "feel", "life", "back", "world"]) { assert.equal(act(word, 0.3), undefined, word); assert.ok(act(word, 0.8), word); }
  for (const word of ["party", "money", "smile", "magic"]) assert.ok(act(word, 0.3), word);
});

test("a song's own word is the one it's built around", () => {
  const song = (list) => list.map((text) => ({ words: text.split(" ").map((x, i) => ({ text: x, start: i, end: i + 0.4 })) }));
  const verses = ["walking past the harbour", "paper lanterns on the water", "take my lantern, darling", "nothing ever changes here", "Lanterns in the morning", "yeah yeah yeah", "yeah oh yeah", "yeah you know"];
  assert.equal(starOf(song(verses), "Something Else"), "lantern");
  assert.equal(starOf(song(["harbour lights", "harbour nights", "harbour, harbour", "lantern one", "lantern two", "lantern three", "lantern four"]), "Harbour"), "harbour", "the title's word comes first");
  assert.equal(starOf(song(["one of these", "is not like", "the other lines"]), "Untitled"), null);
  assert.equal(starOf([], ""), null);
});

test("a song's own word always gets a part, with its own move or what it means, and both are marked", () => {
  const line = (s) => s.split(" ").map((text, i) => ({ text, start: i * 0.4, end: i * 0.4 + 0.3 }));
  const cast = castWords(line("fire on the lanterns burning"), 1, "lantern", 2);
  assert.deepEqual([cast[3].act, cast[3].star, cast[3].level], ["own", true, 2]);
  assert.equal(cast.filter((w) => w.act).length, 2);
  const literal = castWords(line("we burn tonight"), 1, "burn", 1)[1];
  assert.deepEqual([literal.act, literal.star, literal.level], ["burn", true, 1]);
  const quiet = castWords(line("we burn and fall tonight"), 0, "burn", 0);
  assert.deepEqual(quiet.map((w) => w.act), [undefined, "own", undefined, undefined, undefined], "in a quiet genre nothing flickers or drops");
  const soft = castWords(line("midnight falling slowly"), 0);
  assert.deepEqual(soft.map((w) => w.act), ["night", undefined, "slow"], "but what can be done gently is");
  assert.ok(soft[0].gusto > 0.5);
  assert.ok(quiet[1].gusto > 0.5);
});

test("a third helping of words, and none of the ones that only look like them", () => {
  for (const [word, act] of Object.entries({ throwing: "toss", found: "find", healed: "mend", standing: "stand", knees: "sit", hungry: "bite", trouble: "mess", machine: "work", foolish: "silly", softly: "smooth", walls: "shut", hundred: "count", queen: "crown",
    letters: "write", mistakes: "trip", butterfly: "flap", numb: "weak", dripping: "drip", coming: "come", going: "go", trying: "try", chains: "tied", please: "beg", ladies: "strut", everybody: "crowd", rhythm: "bass", suddenly: "pop", perfect: "cheer", promise: "solid", corner: "lean",
    "vérité": "solid", corona: "crown", oiseaux: "flap", problemas: "mess" })) assert.equal(actOf(word), act, word);
  for (const word of ["filled", "bones", "bond", "laced", "facing", "reins", "raped", "longing", "manning", "cents"]) assert.equal(actOf(word), null, word);
});

test("words a song keeps coming back to get a move of their own, and long lines give out more parts", () => {
  const line = (s, at) => ({ words: s.split(" ").map((text, i) => ({ text, start: at + i * 0.4, end: at + i * 0.4 + 0.3 })) });
  const lines = [line("zeppelin over the pantry", 0), line("my zeppelin in the kitchen", 5), line("騒がしい 夜", 10), line("騒がしい 海", 14)], marks = marksOf(lines);
  assert.deepEqual([...marks].sort(), ["zeppelin", "騒がしい".normalize("NFD").replace(/\p{M}/gu, "")].sort());
  const cast = castWords(lines[0].words, 0.6, null, 0, marks);
  assert.equal(cast[0].act, "mark"); assert.equal(cast[0].move, "zeppelin"); assert.equal(cast[2].act, undefined); assert.equal(cast[3].act, undefined, "said only once, and not held");
  const long = line("fire and money and party and magic and thunder", 0).words;
  assert.equal(castWords(long, 0.6).filter((w) => w.act).length, 2); assert.equal(castWords(long, 0.6, null, 0, marks).filter((w) => w.act).length, 4);
});
