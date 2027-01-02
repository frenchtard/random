const test = require("node:test"), assert = require("node:assert");
const Vibe = require("../vibe.js"), Genre = require("../genre.js");
const say = (...texts) => texts.map((text) => ({ text }));
const SULTRY = say("Your lips taste like honey tonight", "Whisper on my skin, come closer baby", "Slow kisses in velvet and lace, I crave your touch", "Your body in the dark, oh so sweet");

test("lyrics outrank measurements that say something else", () => {
  assert.equal(Vibe.read(SULTRY).id, "sultry");
  assert.ok(["sultry", "flirty"].includes(Vibe.read(SULTRY, { energy: 0.72, valence: 0.67, dance: 0.7, acoustic: 0.01 }).id));
});
test("a song with little to say is judged by how it sounds", () => {
  const la = say("Around the world around the world around the world", "Around the world around the world around the world");
  assert.equal(Vibe.read(la), null);
  assert.equal(Vibe.read(la, { energy: 0.8, valence: 0.82, dance: 0.8, acoustic: 0 }).id, "party");
});
test("nothing to go on means no vibe", () => {
  assert.equal(Vibe.read([], null), null);
  assert.equal(Vibe.read(undefined, undefined), null);
  assert.equal(Vibe.read(say("Hey"), { energy: undefined }), null);
});
test("accents, clipped endings and plurals are understood", () => {
  assert.equal(Vibe.read(say("Nothing but tears, cryin all alone, so lonely", "Des larmes, je suis seul, tu me manques", "Goodbye heartbreak and all the sorrow we knew then")).id, "sad");
});
test("repeating one word doesn't drown out everything else", () => {
  const party = Array.from({ length: 30 }, () => "dance").join(" ");
  const fit = Vibe.mix(say(party, ...SULTRY.map((l) => l.text))); assert.ok(fit.sultry + fit.flirty > 2 * fit.party);
});
test("a vibe settles an artist's tied tags, but never invents a genre", () => {
  const scores = Genre.scoresFrom(["dance-pop", "electropop", "disco", "pop", "r&b", "soul", "electronica"].map((name) => ({ name, count: 1 })));
  assert.equal(Genre.pick(scores), "neon");
  assert.equal(Genre.pick(scores, (m) => Vibe.pull("sultry", m)), "silk");
  for (const { id } of Vibe.list) assert.ok(Genre.pick(scores, (m) => Vibe.pull(id, m)) in scores);
  assert.equal(Genre.pick(null, () => 2), null);
});
test("every vibe has a name and a look", () => {
  const src = ["airs.js", "hopeful.js"].map((f) => require("node:fs").readFileSync(require("node:path").join(__dirname, "..", f), "utf8")).join("\n");
  for (const { id, name } of Vibe.list) { assert.ok(name); assert.match(src, new RegExp(`\\n    ${id}: \\{ (air|manner|world):`)); }
});

test("swearing is only rage when the recording is", () => {
  const cheeky = say("Damn boy you're so fucking cute, call me", "Pretty girl, shit, you got me blushing on the phone", "Baby tease me, that's my bitch, she's a freak"), calm = { energy: 0.5, valence: 0.5, dance: 0.88, acoustic: 0.2 }, loud = { energy: 0.92, valence: 0.4, dance: 0.6, acoustic: 0 };
  assert.equal(Vibe.read(cheeky, calm).id, "flirty");
  const row = say("Fuck this shit, damn, get out of the way", "Bitch we came to fight, start a war, burn it", "Fucking scream");
  assert.equal(Vibe.read(row, loud).id, "fierce");
  assert.ok(Vibe.mix(row, loud).fierce > 3 * Vibe.mix(cheeky, loud).fierce);
});
test("a title counts for more than the same word further down", () => {
  const lines = say("I keep on waiting by the window for you to come around", "Such misery and I dream of the stars tonight again and again");
  const plain = Vibe.read(lines, { energy: 0.4, valence: 0.3, dance: 0.45 }), named = Vibe.read(lines, { energy: 0.4, valence: 0.3, dance: 0.45 }, "Misery");
  assert.equal(named.id, "sad");
  assert.ok(!plain || named.fit.sad > plain.fit.sad);
});
test("shop shelves and mixed rap tags lead to a genre", () => {
  const from = (...names) => Genre.moodFrom(names.map((name) => ({ name, count: 1 })));
  assert.equal(from("Hip-Hop/Rap"), "street"); assert.equal(from("R&B/Soul"), "silk"); assert.equal(from("Electronic"), "neon"); assert.equal(from("French Pop"), "pop"); assert.equal(from("Alternative"), "indie"); assert.equal(from("Soundtrack"), null); assert.equal(from(""), null);
  assert.equal(from("emo rap", "emo trap", "cloud rap"), "street");
});
test("hope has to be sung about, and a close call stays with the other vibe", () => {
  const rise = say("I believe we'll rise again tomorrow", "Hold on to hope, the sunrise is coming", "We are alive, unbreakable, we survived"), facts = { energy: 0.66, valence: 0.45, dance: 0.5, acoustic: 0.1 };
  assert.equal(Vibe.read(rise).id, "hopeful");
  assert.equal(Vibe.read(rise, facts).id, "hopeful");
  const plain = say("I walk around the corner and I look at all the shops again", "Then I turn around and count the windows one by one with you", "Nothing in particular is going on at number twenty four");
  assert.notEqual((Vibe.read(plain, facts) || {}).id, "hopeful");
  // Its everyday words are borrowed: the vibe they belong to counts them in full.
  assert.equal(Vibe.read(say("Sunshine on the beach, summer sky, happy, happy day", "Laughing in the sun, flowers and rainbows, paradise")).id, "sunny");
});
test("one everyday word in the title doesn't make a song hopeful", () => {
  const lonely = say("I drive around alone and I can't sleep until I see you", "The city's cold and empty, no one's around to judge me", "I can't see clearly when you're gone, all the lights are out");
  for (const title of ["Lights", "Around the World", undefined]) assert.notEqual((Vibe.read(lonely, null, title) || {}).id, "hopeful", title);
});

test("a song at full blast isn't tender, and a gloomy one isn't a party", () => {
  const both = say("Hold me gently, precious darling, dear", "Scream and shout, we fight and rage tonight", "Darling, safe and warm forever", "Smash the enemy, war and riot");
  assert.equal(Vibe.read(both, { energy: 0.95, valence: 0.4, dance: 0.5, acoustic: 0 }).id, "fierce");
  const calm = Vibe.mix(both, { energy: 0.25, valence: 0.4, dance: 0.45, acoustic: 0.8 }); assert.ok(calm.tender > calm.fierce && calm.tender > calm.party);
});
test("the genre settles a close call and leaves clear ones alone", () => {
  const close = say("My heart is broken and I cry, so lonely", "The ghosts are in the shadows, haunted, dead", "Tears in the darkness, sorrow, and a curse");
  assert.equal(Vibe.read(close, null, "", "heavy").id, "dark");
  assert.equal(Vibe.read(close, null, "", "hush").id, "sad");
  for (const genre of ["pop", "heavy", "hush", "neon"]) assert.equal(Vibe.read(SULTRY, null, "", genre).id, "sultry", genre);
});

test("a mix of vibes adds up to one, and leaning moves it", () => {
  const fit = Vibe.mix(SULTRY), sum = (m) => Object.values(m).reduce((a, b) => a + b, 0), leant = Vibe.read(SULTRY, null, "", null, { tender: 40 });
  assert.ok(Math.abs(sum(fit) - 1) < 1e-9 && Object.keys(fit).length === Vibe.list.length);
  assert.equal(leant.id, "tender"); assert.ok(Math.abs(sum(leant.fit) - 1) < 1e-9);
});
test("the word table is whole", () => {
  const L = require("../learned.js"), words = L.words.split(" ");
  assert.equal(L.marks.length, words.length * 11); assert.equal(new Set(words).size, words.length);
  assert.equal(L.rest.length, Vibe.clues([], null, "", "pop").length);
  assert.ok(L.rest.every((r) => r.length === Vibe.list.length && r.every(Number.isFinite)));
});
test("genre and vibe are settled together", () => {
  const scores = Genre.scoresFrom(["dance-pop", "electropop", "disco", "pop", "r&b", "soul", "electronica"].map((name) => ({ name, count: 1 }))), both = Vibe.settle(SULTRY, { energy: 0.6, valence: 0.6, dance: 0.7, acoustic: 0.05 }, "", scores);
  assert.equal(both.genre, "silk"); assert.equal(both.heard.id, "sultry");
  assert.equal(Vibe.settle(SULTRY, null, "", null), null); assert.equal(Vibe.settle([], null, "", { neon: 2, silk: 1 }).genre, "neon");
  assert.equal(Vibe.settle(SULTRY, null, "", { heavy: 1 }).genre, "heavy", "it never invents a genre");
});
