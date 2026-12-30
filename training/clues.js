// Turns fetched songs into what the trainer reads, with the app's own code, so that both see a song the same way.
// usage: node clues.js <out.json> <training folder> <exam folder>
const fs = require("fs"), path = require("path"), Vibe = require("../vibe.js"), Lyrics = require("../lyrics.js");
const [, , out, ...dirs] = process.argv;
const songs = dirs.flatMap((dir, exam) => fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => {
  const s = JSON.parse(fs.readFileSync(path.join(dir, f))), m = s.facts, lines = s.lrc ? Lyrics.buildTimeline(Lyrics.parseLrc(s.lrc), s.dur) : [] /* every word timed, as when it's played */, title = Lyrics.cleanTitle(s.title);
  const facts = m && { energy: m.energy, valence: m.valence, dance: m.danceability, acoustic: m.acousticness, tempo: m.tempo, loud: m.loudness, speech: m.speechiness, played: m.instrumentalness, mode: m.mode };
  return { exam: !!exam, title: s.title, artist: s.artist, genre: s.mood, want: s.want, words: Vibe.tokens(lines), clues: Vibe.clues(lines, facts, title, s.mood), lines, facts };
}));
fs.writeFileSync(out, JSON.stringify(songs.map(({ lines, facts, ...s }) => s)));
// With learned.js in place, this is also the exam.
if (fs.existsSync(path.join(__dirname, "../learned.js"))) for (const exam of [false, true]) {
  const some = songs.filter((s) => s.exam === exam); let first = 0, fine = 0, none = 0;
  for (const s of some) { const r = Vibe.read(s.lines, s.facts, Lyrics.cleanTitle(s.title), s.genre); if (!r) none++; else { first += r.id === s.want[0]; fine += s.want.includes(r.id); } }
  console.log(exam ? "exam" : "training", some.length, "songs: right", (fine / some.length).toFixed(3), "first choice", (first / some.length).toFixed(3), "no vibe", none);
}
