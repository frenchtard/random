const test = require("node:test");
const assert = require("node:assert/strict");
const Drop = require("../drop.js");

const bytes = (...parts) => Uint8Array.from(parts.flatMap((p) => (typeof p === "string" ? [...Buffer.from(p, "latin1")] : Array.isArray(p) || p instanceof Uint8Array ? [...p] : [p]))).buffer;
const big = (n) => [n >>> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255], little = (n) => big(n).reverse();
const playing = { key: "k", title: "Paper Boats (feat. Someone)", artists: ["The Examples"], duration: 144.2 };
const tag = (title = "", ...artists) => ({ title, artists, album: "" });

test("tags are read from the kinds of files songs come in", () => {
  const frame = (name, kind, data, flags = [0, 0]) => bytes(name, big(data.length + 1), flags, kind, data), join = (...x) => bytes(...x.map((b) => new Uint8Array(b)));
  const wide = [0xff, 0xfe, ...Buffer.from("Paper Boats \u00e9", "utf16le")], body = new Uint8Array(join(frame("TIT2", 1, wide), frame("TPE1", 0, [...Buffer.from("The Examples/Someone\0")]), frame("TALB", 3, [...Buffer.from("Alb\u00fcm")])));
  assert.deepEqual(Drop.read(bytes("ID3", 3, 0, 0, [0, 0, body.length >> 7, body.length & 127], body)), { title: "Paper Boats \u00e9", artists: ["The Examples", "Someone"], album: "Alb\u00fcm" });
  const note = (s) => [...little(Buffer.byteLength(s)), ...Buffer.from(s)], notes = [...note("maker"), ...little(3), ...note("TITLE=Paper Boats"), ...note("artist=A"), ...note("Artist=B")];
  assert.deepEqual(Drop.read(bytes("fLaC", 0, [0, 0, 2], 9, 9, 0x84, big(notes.length).slice(1), notes)), { title: "Paper Boats", artists: ["A", "B"], album: "" });
  const atom = (name, ...inside) => { const x = [...new Uint8Array(bytes(...inside))]; return [...big(x.length + 8), ...Buffer.from(name, "latin1"), ...x]; }, data = (s) => atom("data", big(1), big(0), [...Buffer.from(s)]);
  const m4a = [...atom("ftyp", "M4A "), ...atom("moov", atom("udta", atom("meta", big(0), atom("ilst", atom("\xa9nam", data("Paper Boats")), atom("\xa9ART", data("A feat. B"))))))];
  assert.deepEqual(Drop.read(bytes(m4a)), { title: "Paper Boats", artists: ["A", "B"], album: "" });
  const field = (s, n) => s.padEnd(n, "\0");
  assert.deepEqual(Drop.read(bytes("\xff\xfb", new Array(200).fill(7), "TAG", field("Paper Boats", 30), field("A", 30), field("Alb", 30), new Array(35).fill(0))), { title: "Paper Boats", artists: ["A"], album: "Alb" });
});

test("a file that says nothing, or is broken, has no tags rather than an error", () => {
  const none = { title: "", artists: [], album: "" };
  for (const b of [bytes(), bytes("RIFF"), bytes("ID3", 4, 0, 0, [127, 127, 127, 127], "TIT2", [127, 127, 127, 127], 0, 0, 9), bytes("fLaC", 0x84, [255, 255, 255], [255, 255, 255, 255]), bytes("OggSOpusTags"), bytes(big(0), "ftyp"), bytes(big(3), "ftyp", big(2))]) assert.deepEqual(Drop.read(b), none);
});

test("the song that's playing is recognised by tags or by name", () => {
  for (const [t, name] of [[tag("Paper Boats", "The Examples", "Someone"), "x.mp3"], [tag("Paper Boats (Official Audio)", "The Examples"), "x.mp3"], [tag(), "The_Examples_-_Paper_Boats_320.mp3"], [tag(), "Paper Boats - The Examples.flac"], [tag(), "01 paper boats.mp3"]])
    assert.equal(Drop.recognise(t, name, 144.9, playing).key, "k", name);
  assert.equal(Drop.recognise(tag(), "track 7.mp3", 144.5, playing).key, "k", "a file without a name that's exactly as long");
});

test("another song is never taken for the one that's playing", () => {
  assert.deepEqual(Drop.recognise(tag("Lanterns", "Nobody"), "x.mp3", 144.2, playing), { title: "Lanterns", artists: ["Nobody"], album: "", duration: 144.2, playing: false });
  assert.deepEqual(Drop.recognise(tag("Paper Boats", "Another Band"), "x.mp3", 144.2, playing).artists, ["Another Band"]);
  assert.deepEqual(Drop.recognise(tag(), "03 - Nobody - Lanterns.mp3", 100, null), { title: "Lanterns", artists: ["Nobody"], album: "", duration: 100, playing: false });
  assert.throws(() => Drop.recognise(tag("Paper Boats", "The Examples"), "x.mp3", 130, playing), /2:10 long and the one playing is 2:24/);
  assert.throws(() => Drop.recognise(tag(), "track 7.mp3", 100, playing), /doesn't say which song/);
});

test("a file goes by what it says, not by what the playing song's name happens to be in", () => {
  const paper = { key: "p", title: "Paper", artists: ["The Examples"], duration: 180 }, is = (t, name, s) => { const w = Drop.recognise(t, name, s, paper); return w.playing ? "playing" : `${w.artists[0]} - ${w.title}`; };
  assert.equal(is(tag("Paper Boats", "The Examples"), "x.mp3", 181), "The Examples - Paper Boats");
  assert.equal(is(tag("Paper Boats", "The Examples"), "x.mp3", 204), "The Examples - Paper Boats");
  assert.equal(is(tag(), "Other Band - Paper.wav", 180), "Other Band - Paper");
  assert.equal(is(tag("Paper"), "Other Band - Paper.wav", 180), "Other Band - Paper");
  assert.equal(is(tag("Paper"), "x.mp3", 180), "playing");
  assert.equal(is(tag("The Examples - Paper (Official Video)"), "x.mp3", 180), "playing");
  assert.equal(is(tag("Paper", "Examples"), "x.mp3", 180.5), "playing");
  for (const t of [tag("Paper", "The Examples"), tag("Paper - Remastered 2011", "The Examples")]) assert.throws(() => is(t, "x.mp3", 204), /another version/);
  assert.throws(() => is(tag(), "The Examples - Paper.mp3", 204), /another version/);
});

test("a file with only half its tags keeps to the half it has", () => {
  const paper = { key: "p", title: "Paper", artists: ["The Examples"], duration: 180 };
  const is = (t, name, s = 180, on = paper) => { try { const w = Drop.recognise(t, name, s, on); return w.playing ? "playing" : `${w.artists[0]} - ${w.title}`; } catch (e) { assert.ok(e instanceof Drop.Skip); return e.message.slice(0, 20); } };
  const by = (artist) => tag("", artist), unsaid = "the file doesn't say", other = "your copy is 3:24 lon";
  // only an artist
  assert.equal(is(by("Other Band"), "Paper.mp3", 182), "Other Band - Paper");
  assert.equal(is(by("Other Band"), "Lanterns.mp3"), "Other Band - Lanterns");
  assert.equal(is(by("Other Band"), "07 - Other Band - Lanterns.mp3"), "Other Band - Lanterns");
  assert.equal(is(by("Other Band"), "Lanterns - Other Band.mp3"), "Other Band - Lanterns");
  assert.equal(is(by("The Examples"), "Lanterns.mp3"), "The Examples - Lanterns");
  for (const name of ["Paper.mp3", "07 Paper.mp3", "The Examples - Paper.mp3", "Paper - Radio Edit.mp3", "track 7.mp3"]) assert.equal(is(by("The Examples"), name), "playing", name);
  assert.equal(is(by("Other Band"), "track 7.mp3"), unsaid);
  assert.equal(is(by("The Examples"), "Paper.mp3", 204), other.slice(0, 20));
  // only a title
  for (const name of ["Paper - Radio Edit", "Paper - Remastered 2011", "Paper - 2011 Remaster", "Paper - Live at the Harbour", "The Examples - Paper - Radio Edit"]) assert.equal(is(tag(name), "07 Paper.mp3", 182), "playing", name);
  for (const name of ["Lanterns - Radio Edit", "Lanterns"]) assert.equal(is(tag(name), "x.mp3"), unsaid, name);
  assert.equal(is(tag("Lanterns - Radio Edit"), "Other Band - Lanterns.mp3"), "Other Band - Lanterns - Radio Edit");
  assert.equal(is(tag("Other Band - Live Forever After"), "x.mp3"), "Other Band - Live Forever After", "not every title with Live in it is an edition");
  // nothing but a name
  assert.equal(is(tag(), "Paper - Radio Edit.mp3", 182), "playing"); assert.equal(is(tag(), "Lanterns - Radio Edit.mp3", 150), unsaid);
  // some songs are called what others are an edition of
  for (const on of [null, paper]) for (const name of ["Learn to Live", "Stereo", "Live", "Long Demo Days"]) assert.equal(is(tag(), `Other Band - ${name}.wav`, 180, on), `Other Band - ${name}`);
  for (const name of ["Paper - Stereo", "Paper - Live", "The Examples - Paper - Live", "Paper - Single Version", "Paper - 2011 Digital Remaster"]) assert.equal(is(tag(), `${name}.wav`), "playing", name);
  assert.equal(is(tag("Part One - Part Two"), "x.mp3", 180, { ...paper, title: "Part One - Part Two" }), "playing", "a title with a dash of its own");
});

test("what sites and albums add to a file's name is taken off, and numbers that belong there aren't", () => {
  const is = (name) => { const w = Drop.recognise(tag(), name, 100, null); return [w.artists.join(), w.title]; };
  assert.deepEqual(is("Nobody__Someone_-_Lanterns_SPOTISAVER.mp3"), ["Nobody Someone", "Lanterns"]);
  assert.deepEqual(is("07. Nobody - Lanterns (Official Lyric Video) 320 kbps.mp3"), ["Nobody", "Lanterns"]);
  assert.deepEqual(is("50 Cats - 99 Lanterns.mp3"), ["50 Cats", "99 Lanterns"]);
  assert.deepEqual(is("Nobody - Audio.mp3"), ["Nobody", "Audio"]);
});

/* One after another, with stand-ins for everything that listens. */
const file = (name) => ({ name, size: 9, arrayBuffer: async () => new ArrayBuffer(8) });
const heard = { timing: { v: 1, lines: [] }, shift: 0.1 };
function bench(answers, over = {}) {
  const log = { news: [], kept: [], hired: 0, fired: 0, asked: [] }; let end; log.end = new Promise((r) => { end = r; });
  const queue = Drop.create({
    playing: () => null, decode: async () => ({ left: [0], right: [0], length: 100 }), words: async (who) => { if (who.title === "Unknown") throw new Drop.Skip("nobody knows it"); return [{ text: "hi", start: 1 }]; },
    hire() { log.hired++; return { terminate() { log.fired++; }, postMessage(m) { log.asked.push(m.plain); const say = answers.shift(); if (say) setTimeout(() => say(this)); } }; },
    keep: (s) => { log.kept.push(s); return true; }, tell: (x) => { log.news.push(x); if (x.kept) end(x); }, ...over });
  return { queue, log };
}
const good = (w) => { w.onmessage({ data: { stage: "listening", part: 0.5, gpu: true } }); w.onmessage({ data: { heard } }); };

test("songs are timed one after another by one worker, and a bad one doesn't stop the rest", async () => {
  const { queue, log } = bench([good, (w) => w.onmessage({ data: { skip: "no singing could be heard in it" } }), good]);
  queue.add([file("A - One.mp3"), file("A - Two.mp3"), file("A - Unknown.mp3"), file("nothing.mp3")]); queue.add([file("A - Three.mp3")]);
  const { kept, missed } = await log.end;
  assert.deepEqual([kept.map((k) => k.title), missed.map((m) => m.title)], [["One", "Three"], ["Two", "Unknown", "nothing.mp3"]]);
  assert.deepEqual(log.kept[0], { title: "One", artists: ["A"], length: 100, shift: 0.1, timing: heard.timing });
  assert.deepEqual([log.hired, log.fired, queue.busy], [1, 1, false]);
  assert.ok(log.news.some((x) => x.part === 0.5 && x.title === "One" && x.left === 4));
});

test("when the graphics card lets it down, the same song is tried without, and so are the next ones", async () => {
  const fails = (w) => w.onmessage({ data: { broke: "device lost", gpu: true } });
  const { queue, log } = bench([fails, good, good]);
  queue.add([file("A - One.mp3"), file("A - Two.mp3")]);
  assert.equal((await log.end).kept.length, 2); assert.deepEqual([log.asked, log.hired], [[false, true, true], 2]);
  const crash = (w) => w.onerror({ preventDefault() {}, message: "out of memory" }), warn = console.warn; console.warn = () => {};
  const again = bench([crash, crash, good]); again.queue.add([file("A - One.mp3"), file("A - Two.mp3")]);
  const end = await again.log.end; console.warn = warn;
  assert.deepEqual([end.missed.map((m) => m.title), end.kept.map((k) => k.title)], [["One"], ["Two"]]);
});

test("stopping drops what it's on, keeps quiet about it, and leaves it ready for more", async () => {
  const { queue, log } = bench([null, good]);
  queue.add([file("A - One.mp3"), file("A - Two.mp3")]); await new Promise((r) => setTimeout(r, 20));
  assert.ok(queue.busy); queue.stop(); const said = log.news.length;
  assert.deepEqual([queue.busy, log.fired], [false, 1]); await new Promise((r) => setTimeout(r, 20)); assert.equal(log.news.length, said);
  queue.add([file("A - Three.mp3")]); assert.deepEqual((await log.end).kept.map((k) => k.title), ["Three"]);
});

test("a full browser is a reason, not a success", async () => {
  const { queue, log } = bench([good], { keep: () => false }); queue.add([file("A - One.mp3")]);
  assert.match((await log.end).missed[0].why, /no room/);
});

test("a dropped folder is opened up, and only songs are taken out of it", async () => {
  const f = (name) => ({ name, type: "" }), one = (name) => ({ name, isFile: true, file: (done) => done(f(name)) });
  const dir = (name, ...inside) => ({ name, isDirectory: true, createReader: () => { const batches = [inside, []]; return { readEntries: (done) => done(batches.shift()) }; } });
  const item = (e) => ({ kind: "file", webkitGetAsEntry: () => e });
  const got = await Drop.gather({ items: [item(dir("Music", one("10.mp3"), one("2.flac"), one("cover.jpg"), dir("More", one("b.ogg"))))], files: [] });
  assert.deepEqual(got.map((x) => x.name), ["2.flac", "10.mp3", "b.ogg"]);
  assert.deepEqual((await Drop.gather({ items: [], files: [f("a.MP3"), f("a.txt"), { name: "voice", type: "audio/mpeg" }] })).length, 2);
});
