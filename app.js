"use strict";

const $ = (id) => document.getElementById(id);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const calm = matchMedia("(prefers-reduced-motion: reduce)");
// What the browser has no room for is remembered for as long as the page is open.
const unsaved = new Map();
const store = {
  get(k) { if (unsaved.has(k)) return unsaved.get(k); try { return localStorage.getItem(`biglyrics.${k}`); } catch { return null; } },
  /** Did it fit? */
  set(k, v) {
    try { v == null ? localStorage.removeItem(`biglyrics.${k}`) : localStorage.setItem(`biglyrics.${k}`, v); unsaved.delete(k); return true; } catch { unsaved.set(k, v == null ? null : String(v)); return false; }
  },
};

/** What's kept under `k`, as the Studio has it while that's open: nothing it changes is kept until you save. */
const saved = (k) => (studio && studio.draft && k in studio.draft ? studio.draft[k] : store.get(k));

/* ---------- What's playing, and where in it we are ---------- */

const clock = Clock.create();
let song = null; // { key, title, artists, album, duration, url, cover, lines, look }
let offset = Number(store.get("offset")) || 0;
let clipping = null; // while making a clip: see startClip
let studio = null; // while the Studio is open: see startStudio
let tapping = null; // while timing a song by hand: { song, lines, taps, drawn, fingers }

/* ---------- Putting it on stage ---------- */

const L = window.Lyrics;
const LEAD = 0.04; // a word reads as "on time" when it has already landed, not when it starts moving
const show = Show.create($("stage"));
const nothing = { key: "idle", title: "Play something on Spotify", artists: [], lines: [], duration: 600 };
let staged = null, stagedCover = null;
let taste = Mind.open(store.get("taste")); // what you seem to like, kept in this browser and nowhere else

function stageSong(s, img) {
  staged = s;
  if (img !== undefined) stagedCover = img;
  if (clipping) return; // the stage is taken; whatever is playing by then goes up when the clip is done
  const beat = s.demo ? null : beatOf(s);
  const { ground, hero } = show.load({ ...s, beat, taste: s.demo ? null : taste, drawing: s.demo ? null : Shape.unpack(saved(`energy.${s.key}`)), ...(s.lines && s.lines.length ? { lines: sungLines(s, beat) } : s.plain && { hooks: L.hooks(L.roughly(s.plain, s.duration), s.title) }) }, img);
  document.documentElement.style.setProperty("--ground", ground);
  document.documentElement.style.setProperty("--ink", hero);
  if (desk) { let m = document.querySelector("meta[name=theme-color]"); if (!m) document.head.append(m = Object.assign(document.createElement("meta"), { name: "theme-color" })); m.content = ground; } // the window's own title bar
  if (s === song) { markSnap(); markLetters(); markMine(s); markNow(s); }
}

let slow = 0, lastFrame = 0, painted = {}, busy = false; // busy: the last frame had something to paint
function frame(stamp) {
  requestAnimationFrame(frame);
  const took = stamp - lastFrame;
  lastFrame = stamp;
  if (busy && took < 200 && !(clipping && clipping.stop)) slow = clamp(slow + (took > 24 ? 1 : -0.5), 0, 60);
  if (slow === 60) { slow = 0; show.soften(); }
  busy = Boolean(clipping);

  if (clipping) return void followClip();
  if (tapping) return void followTaps();
  if (beating) return void followBeat();
  if (feeling) return void followFeel();
  const real = song ? clock.shown() : (performance.now() / 1000) % nothing.duration;
  const at = real + (song ? offset + LEAD : 0);
  if (studio) bench.follow(real + offset, clock.playing);
  // Paused, there's nothing new to paint. Now and then is enough, for anything that was still loading.
  if (at === painted.at && show.version === painted.version && stamp - painted.stamp < 500) return;
  busy = !song || clock.playing;
  const label = show.paint(at);
  painted = { at, version: show.version, stamp };
  if (frame.label !== label) $("stage").setAttribute("aria-label", (frame.label = label));
  $("progress").firstElementChild.style.transform = `scaleX(${song && clock.length ? real / clock.length : 0})`;
}

/* ---------- Genre, from MusicBrainz ---------- */

const picker = Panel.chooser($("mood"), Show.moods);
const vibePicker = Panel.chooser($("vibe"), [...Vibe.list, { id: "none", name: "None" }]);
// The Studio has the same three beside its timeline.
const beside = { genre: Panel.chooser($("studio-genre"), Show.moods), vibe: Panel.chooser($("studio-vibe"), [...Vibe.list, { id: "none", name: "None" }]), letters: Panel.chooser($("studio-letters"), Letters.LEVELS) };

// How fast the letters of a word turn up: as fast as the song calls for, unless you've said otherwise.
const letterPicker = Panel.chooser($("letters"), Letters.LEVELS);
function markLetters() {
  const ready = song && !song.demo && song.lines && song.lines.length;
  letterPicker.hidden = !ready || canStudio(song);
  $("no-words").hidden = !!ready;
  if (!ready) return;
  for (const p of [letterPicker, beside.letters]) {
    p.match(`Match: ${{ fast: "Fast", medium: "Medium", slow: "Slow", sung: "Slow" }[Letters.nearest(Letters.auto(song.lines)).id]}`);
    p.value = saved(`letters.${song.key}`) || "";
  }
}
// Every genre's name is in its own lettering. The files only come once somebody opens the panel.
function dressPicker() {
  for (const [id, { label }] of picker.chips) if (id) { const { family, size } = Show.sign(id); label.style.fontFamily = family; label.style.fontSize = `${size}em`; }
  dressPicker = () => {};
}
letterPicker.onchange = () => {
  if (!song) return;
  store.set(`letters.${song.key}`, letterPicker.value || null);
  stageSong(song);
};

const BRAINZ = "https://musicbrainz.org/ws/2";
let lastAsk = 0;
async function brainz(path, params, tries = 5) {
  // They ask for no more than one request a second.
  const wait = lastAsk + 1100 - Date.now();
  lastAsk = Math.max(Date.now(), lastAsk + 1100);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  const res = await fetch(`${BRAINZ}/${path}?${new URLSearchParams({ ...params, fmt: "json" })}`);
  if (res.status === 404) return null;
  // "Busy" is a routine answer there, so ask again, a little later each time.
  if (res.status === 503 && tries > 1) {
    await new Promise((r) => setTimeout(r, (6 - tries) * 700));
    return brainz(path, params, tries - 1);
  }
  if (!res.ok) throw new Error(`MusicBrainz ${res.status}`);
  return res.json();
}

const tagsOf = (artist) => (artist ? [...(artist.genres || []), ...(artist.tags || [])].filter((t) => t.count > 0) : []);

async function findScores(artist) {
  // The artist's Spotify page is an exact match; the name is a decent guess.
  if (artist.id) {
    const page = await brainz("url", { resource: `https://open.spotify.com/artist/${artist.id}`, inc: "artist-rels" });
    const linked = new Set(((page && page.relations) || []).filter((r) => r.artist).map((r) => r.artist.id));
    // Two bands of the same name can both be linked to it, and there's no telling whose tags fit. The shop knows this song.
    if (linked.size > 1) return {};
    // And one is certainly them, so if they've no tags, don't go looking for a namesake who has.
    if (linked.size) return Genre.scoresFrom(tagsOf(await brainz(`artist/${[...linked][0]}`, { inc: "genres+tags" })));
  }
  const found = await brainz("artist", { query: `artist:"${artist.name.replace(/["\\]/g, " ")}"`, limit: 3 });
  const same = ((found && found.artists) || []).find((x) => x.score >= 95 && x.name.toLowerCase() === artist.name.toLowerCase());
  return Genre.scoresFrom(tagsOf(same));
}

// Nobody has tagged most small artists on MusicBrainz, but the iTunes shop files every song it sells under something.
const shopping = new Map();
async function shopGenre(s) {
  const key = `shop.${s.key}`, known = store.get(key);
  if (known !== null) return Genre.scoresFrom([{ name: known, count: 1 }]);
  if (!s.artist || s.demo) return null;
  if (!shopping.has(key)) shopping.set(key, (async () => {
    const term = `${s.artist.name} ${L.cleanTitle(s.title)}`, res = await fetch(`https://itunes.apple.com/search?${new URLSearchParams({ term, entity: "song", limit: 5 })}`, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`iTunes ${res.status}`);
    const found = ((await res.json()).results || []).find((x) => L.sameArtist(x.artistName, s.artist.name));
    const name = (found && found.primaryGenreName) || "";
    store.set(key, name);
    return Genre.scoresFrom([{ name, count: 1 }]);
  })().finally(() => shopping.delete(key)));
  return shopping.get(key).catch(() => null);
}

/* ---------- What the recording is like, from ReccoBeats ---------- */

const facting = new Map(); // songs being looked up right now
// -> { tempo, energy, valence, dance, acoustic, loud, speech, played, mode, isrc }, all but the last measured from the recording, or null if it isn't known there.
async function factsFor(s) {
  const id = (/^spotify:track:(\w+)$/.exec(s.key) || [])[1];
  if (!id) return null;
  let known = null;
  try { known = JSON.parse(store.get(`facts.${id}`)); } catch {}
  if (known && "loud" in known) return known; // older ones lack some of it
  if (!facting.has(id)) facting.set(id, (async () => {
    // It can take ten seconds to answer.
    const res = await fetch(`https://api.reccobeats.com/v1/audio-features?ids=${id}`, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) throw new Error(`ReccoBeats ${res.status}`);
    const f = ((await res.json()).content || []).find((x) => String(x.href).endsWith(id));
    if (!f || !(f.tempo > 30 && f.tempo < 300) || !(f.energy >= 0 && f.energy <= 1)) return known;
    const facts = { tempo: f.tempo, energy: f.energy, valence: f.valence ?? null, dance: f.danceability ?? null, acoustic: f.acousticness ?? null, loud: f.loudness ?? null, speech: f.speechiness ?? null, played: f.instrumentalness ?? null, mode: f.mode ?? null, isrc: /^\w{12}$/.test(f.isrc) ? f.isrc : "" };
    store.set(`facts.${id}`, JSON.stringify(facts));
    return facts;
  })().catch(() => { facting.delete(id); return known; }));
  return facting.get(id);
}

/* ---------- When every beat falls, from AcousticBrainz ---------- */

const ACOUSTIC = "https://acousticbrainz.org/api/v1";
const SAME = 0.2; // seconds two copies of a recording may differ in length and still start at the same moment
const pulsing = new Map();
// Beats are kept as the milliseconds from one to the next.
const packBeats = (list) => { let was = 0; return list.map((t) => { const at = Math.round(t * 1000), gap = at - was; was = at; return gap.toString(36); }).join(" "); };
const unpackBeats = (text) => { let at = 0; return text.split(" ").map((x) => (at += parseInt(x, 36)) / 1000); };

// -> [seconds], or null if nobody ever sent in this copy of the recording. They stopped taking new ones in 2022.
async function pulseFor(s) {
  const kept = store.get(`pulse.${s.key}`);
  if (kept) return kept === "-" ? null : unpackBeats(kept);
  if (!pulsing.has(s.key)) pulsing.set(s.key, (async () => {
    const facts = await factsFor(s);
    if (!facts || !facts.isrc) { pulsing.delete(s.key); return null; } // perhaps next time
    const none = () => { store.set(`pulse.${s.key}`, "-"); return null; };
    const ids = (((await brainz(`isrc/${facts.isrc}`, {})) || {}).recordings || []).slice(0, 3).map((r) => r.id);
    if (!ids.length) return none();
    const get = async (path) => { const res = await fetch(`${ACOUSTIC}/${path}`, { signal: AbortSignal.timeout(90000) }); if (!res.ok) throw new Error(`AcousticBrainz ${res.status}`); return res.json(); };
    // Several people may have sent it in, from an album, a single or a video. Only the copy that's as long as Spotify's will do.
    const asked = ids.flatMap((id) => Array.from({ length: 8 }, (_, n) => `${id}:${n}`)), found = await get(`low-level?${new URLSearchParams({ recording_ids: asked.join(";"), features: "metadata.audio_properties" })}`);
    const copies = ids.flatMap((id) => Object.entries(found[id] || {}).map(([n, x]) => ({ id, n, off: Math.abs(((((x || {}).metadata || {}).audio_properties || {}).length || 0) - s.duration) }))).sort((a, b) => a.off - b.off);
    if (!copies.length || copies[0].off > SAME) return none();
    const list = ((await get(`${copies[0].id}/low-level?n=${copies[0].n}`)).rhythm || {}).beats_position;
    if (!Array.isArray(list) || !Beat.heard(list, facts.tempo)) return none();
    store.set(`pulse.${s.key}`, packBeats(list));
    return list;
  })().catch(() => { pulsing.delete(s.key); return null; }));
  return pulsing.get(s.key);
}

/** Uses the beat that was heard in the listener's own copy of `s`. If that one's gone, it's back to what can be looked up. -> whether there is one */
function ownPulse(s) {
  const heard = s.demo ? null : Heard.find(store, s), beat = (heard && heard.beat) || null, gone = !beat && s.pulse === "file";
  if (beat || gone) Object.assign(s, { heard: beat, pulse: beat && "file" });
  if (gone) lookUpPulse(s);
  return Boolean(beat);
}
const matchPulse = async (s) => { if (!ownPulse(s)) await lookUpPulse(s); };
async function lookUpPulse(s) {
  const list = await pulseFor(s), heard = list && Beat.heard(list, s.facts ? s.facts.tempo : 0);
  if (!heard || s.pulse === "file") return;
  s.heard = heard;
  if (song === s && staged === s) stageSong(s);
}

async function matchFacts(s) {
  const facts = await factsFor(s);
  if (!facts) return;
  s.facts = facts;
  s.year = Mind.yearOf(s.released, facts.isrc);
  if (song === s && !applyMood(s) && staged === s) stageSong(s);
}

// The colours an artist keeps going back to, from up to eight of their covers. Only fills in what this song's own cover hasn't got.
async function matchTones(s) {
  if (s.demo || !s.artist || Tones.waysOf(s.artists)) return;
  const key = `tones.${s.artistKey}`, known = store.get(key);
  let tones = null;
  if (known !== null) { try { tones = JSON.parse(known); } catch { /* look again next time */ } } else {
    const res = await fetch(`https://itunes.apple.com/search?${new URLSearchParams({ term: s.artist.name, entity: "album", limit: 25 })}`, { signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (!res || !res.ok) return;
    const same = (name) => name && name.toLowerCase() === s.artist.name.toLowerCase(), albums = ((await res.json()).results || []).filter((a) => same(a.artistName) && a.artworkUrl100).slice(0, 8);
    const covers = await Promise.all(albums.map((a) => new Promise((done) => { const img = new Image(); img.crossOrigin = "anonymous"; img.onload = () => { try { done(Show.readCover(img)); } catch { done(null); } }; img.onerror = () => done(null); img.src = a.artworkUrl100; })));
    tones = Tones.common(covers);
    store.set(key, JSON.stringify(tones));
  }
  if (!tones) return;
  s.tones = tones;
  if (song === s && staged === s) stageSong(s);
}

const asked = new Map(); // artists being looked up right now
// -> how much the artist's tags say for each genre, or null.
async function genreFor(s) {
  const key = `tags2.${s.artistKey}`, known = store.get(key);
  if (known !== null) { try { return JSON.parse(known); } catch { return null; } }
  if (!s.artist) return null;
  if (!asked.has(key)) asked.set(key, findScores(s.artist).then((scores) => { store.set(key, JSON.stringify(scores)); store.set(`tags.${s.artistKey}`, null); return scores; }).finally(() => asked.delete(key)));
  return asked.get(key).catch(() => null);
}
async function matchMood(s) {
  let scores = await genreFor(s);
  if (song !== s) return;
  if (!Genre.pick(scores)) scores = await shopGenre(s);
  if (song !== s) return;
  s.scores = scores;
  applyMood(s);
}

const choiceKey = (s) => (Show.tailored(L.cleanTitle(s.title), s.artists) ? `mood.song.${s.key}` : `mood.${s.artistKey}`);

/** Settle on a genre and a vibe from everything known so far. -> whether that changed the look. */
function applyMood(s) {
  const chosen = saved(choiceKey(s)) || "", feel = saved(`vibe.${s.key}`) || "";
  const own = Show.tailored(L.cleanTitle(s.title), s.artists), tailored = chosen ? Show.isTailored(chosen) : !!own;
  const lean = Mind.leanFor(taste, s.artistKey), called = L.cleanTitle(s.title), plain = s.demo || tailored;
  // Genre and vibe are worked out together, unless you've settled one of them.
  // A song nobody has timed can still be read.
  const words = s.lines && s.lines.length ? s.lines : s.plain ? L.roughly(s.plain, s.duration) : s.lines;
  const both = plain || chosen ? null : Vibe.settle(words, s.facts, called, s.scores, lean), known = [words, s.facts, called, chosen || (both && both.genre)];
  const heard = plain ? null : both ? both.heard : Vibe.read(...known, lean), vibe = tailored || feel === "none" ? null : feel || (heard && heard.id) || null;
  // Few songs are all one thing, so the whole mix counts, not only the winner. Your word counts for most of it.
  s.guess = heard && heard.id;
  s.fit = s.demo || tailored || feel === "none" ? null : heard ? heard.fit : Vibe.mix(...known);
  if (feel && feel !== "none") s.fit = Object.fromEntries(Vibe.list.map(({ id }) => [id, 0.25 * ((s.fit || {})[id] || 0) + (id === feel ? 0.75 : 0)]));
  // An artist's tags can pull several ways. How this song feels decides between them.
  s.matched = both && !feel ? both.genre : Genre.pick(s.scores, vibe ? (m) => Vibe.pull(vibe, m) : undefined);
  const mood = chosen || (own && own.id) || s.matched || "pop";
  const nameOf = (id) => (Show.moods.find((m) => m.id === id) || {}).name;
  for (const p of [picker, beside.genre]) { p.match(own ? "Made for this song" : s.matched ? `Match: ${nameOf(s.matched)}` : "Match"); p.value = chosen; }
  for (const p of [vibePicker, beside.vibe]) { p.match(heard ? `Match: ${Vibe.nameOf(heard.id)}` : "Match"); p.value = feel; p.hidden = tailored || !!s.demo; }
  $("credits").hidden = !Show.hasPhotos(mood);
  $("mood-reach").textContent = $("studio-reach").textContent = s.demo ? "" : tailored ? "for this song" : "for this artist";
  // Picking the vibe it had already guessed still makes that vibe count for more.
  if (mood === s.mood && vibe === (s.vibe ?? null) && feel === s.feel) return false;
  Object.assign(s, { mood, vibe, feel });
  stageSong(s);
  return true;
}

/* ---------- What you like ---------- */

/** Remember how you took to what was on: each from -1, can't stand it, to 1. `w` comes from show.wearing. */
function judge(w, { look = 0, cast = 0, scene = 0 }) {
  if (!w || !w.free) return;
  if (look) Mind.learn(taste, `look:${w.look || "own"}`, w.at, look);
  if (cast) Mind.learn(taste, `cast:${w.cast}`, w.at, cast);
  if (cast && w.mark) Mind.learn(taste, `mark:${w.mark}`, w.at, cast * 0.7);
  if (scene) for (const id of [].concat(w.scene || [])) Mind.learn(taste, `scene:${id}`, w.at, scene);
  keepTaste();
}
function keepTaste() { store.set("taste", taste.times ? JSON.stringify(taste) : null); $("forget").hidden = !taste.times; }

/** The song that was on is over. Sitting through most of it says you didn't mind how it looked, and picking that look out says a lot more. */
function farewell(s, at) {
  if (!s || s.demo || staged !== s || clipping) return;
  const on = Math.min(at, (performance.now() - s.since) / 1000);
  if (on > 0.55 * s.duration) judge(show.wearing, s.tried ? { look: 0.7, cast: 0.5 } : { look: 0.12, cast: 0.08 });
}
/** Once a song has settled in, it keeps its look for good, whatever is learned later. */
function settle(s) {
  if (!s || s.demo || clipping || studio || s.kept !== undefined || staged !== s || !s.mood || !(s.lines && s.lines.length) || performance.now() - s.since < 25000) return;
  const w = show.wearing;
  if (!w.free) return;
  s.kept = w.look;
  store.set(`wear.${s.key}`, w.look || "own");
}
/** A different genre or vibe calls for a different look. */
function undress(s) { s.kept = s.tried = undefined; store.set(`wear.${s.key}`, null); }

function remix() {
  const s = song || nothing;
  const w = staged === s ? show.wearing : null;
  s.look = (s.look || 0) + 1;
  if (w && w.free) {
    // On to the look that suits it best out of those you haven't just turned down. After the last, round again.
    const tried = (s.tried || new Set()).add(w.look), left = w.choices.filter((id) => !tried.has(id));
    s.tried = left.length ? tried : new Set([w.look]);
    s.kept = left.length ? left[0] : w.choices.find((id) => id !== w.look) ?? null;
    if (!s.demo && song) {
      judge(w, { look: w.choices.length > 1 ? -0.6 : 0, cast: -0.35, scene: -0.25 });
      store.set(`wear.${s.key}`, s.kept || "own");
    }
  }
  if (song && !song.demo) store.set(`look.${s.key}`, s.look);
  stageSong(s);
  // Saying what it's called makes it easier to say which one you can't stand.
  if (!show.look || !song || song.demo) return;
  // It borrows the artist's line, so the strip keeps its height and the button stays under your thumb.
  const note = `${show.look} look`;
  $("artist").textContent = note; setTimeout(() => { if (song && $("artist").textContent === note) $("artist").textContent = song.artists.join(", "); }, 2500);
}

function loadCover(s) {
  $("cover").hidden = true;
  if (!s.cover) return;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    if (song !== s) return;
    $("cover").src = s.cover;
    $("cover").hidden = false;
    try { stageSong(s, img); } catch { stageSong(s, null); }
  };
  img.src = s.cover;
}

/* ---------- The strip and its panel ---------- */

const panel = Panel.create({
  panel: $("adjust"), strip: $("bar"), stage: $("stage"), title: $("title"), toggle: $("toggle"),
  onmove: () => { if (panel.open) dressPicker(); fitShow(); stir(); },
});
/** The strip floats over the show once connected; before that, the show makes room for it. With the panel open the whole show steps back instead. */
function fitShow() {
  show.reserve(connected || panel.open ? 0 : $("bar").offsetHeight);
}
/** Tick what you've already made for this song. */
function markMine(s) {
  const has = { tap: !!s.own, files: !!s.listened, beat: !!(Beat.unpack(store.get(`beat.${s.key}`)) || { rounds: [] }).rounds.length, feel: !!store.get(`energy.${s.key}`), spell: Object.keys(editsOf(s)).length > 0 };
  for (const [id, mine] of Object.entries(has)) $(id).classList.toggle("mine", !s.demo && mine);
}
/** What's on, beside the small picture. */
function markNow(s) {
  const id = Show.isTailored(s.mood) ? null : s.mood, mood = Show.moods.find((m) => m.id === id), sign = mood && panel.open ? Show.sign(id) : null;
  $("now-genre").textContent = mood ? mood.name : "Made for this song";
  $("now-genre").classList.toggle("film", !mood);
  $("now-genre").style.fontFamily = sign ? sign.family : "";
  $("now-vibe").textContent = mood && s.vibe ? Vibe.nameOf(s.vibe) : "";
  $("now-look").textContent = show.look ? `${show.look} look` : "";
}

const say = (text) => { if ($("status").textContent !== text) $("status").textContent = text; };

function setSong(s) {
  if (tapping) endTaps(true);
  if (studio) endStudio(true, { leaving: true });
  if (spelling) $("speller").close();
  if (beating) endBeat(true, true);
  if (feeling) endFeel(true, true);
  song = s;
  $("title").textContent = s ? s.title : "";
  panel.fitTitle();
  $("artist").textContent = s ? s.artists.join(", ") : "";
  if (s && s.url) $("title").href = s.url; else $("title").removeAttribute("href");
  document.title = s && !s.demo ? `${s.title} by ${s.artists[0] || "unknown"}` : "Big lyrics";
  stageSong(s || nothing, null);
  if (s) { applyMood(s); loadCover(s); } else $("cover").hidden = true;
  offerTaps();
}

const tenths = (v) => Math.round(clamp(v, -5, 5) * 10) / 10;
function setOffset(v) {
  showOffset(v);
  store.set("offset", offset);
}
function showOffset(v) {
  offset = tenths(v);
  for (const id of ["offset", "studio-offset"]) $(id).textContent = offset ? `${offset > 0 ? "+" : "\u2212"}${Math.abs(offset).toFixed(1)} s` : "In sync";
}

/* ---------- Lyrics, from LRCLIB ---------- */

const LRCLIB = "https://lrclib.net/api";
const shelf = new Map();

async function lrclib(path, params, wait) {
  const res = await fetch(`${LRCLIB}/${path}?${new URLSearchParams(params)}`, wait ? { signal: AbortSignal.timeout(wait) } : {});
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) throw new Error(`LRCLIB ${res.status}`);
  return res.json();
}

function linesFrom(record, duration, read) {
  if (L.wordy(record, read)) {
    try {
      const lines = L.buildTimeline(L.parseLyricsfile(read(record.lyricsfile)), duration);
      if (lines.length) return lines;
    } catch {}
  }
  return L.buildTimeline(L.parseLrc(record.syncedLyrics), duration);
}

async function findLyrics(track) {
  const artist_name = track.artists[0] || "";
  let missed = null;
  const without = (e) => { missed = e; return null; };
  const exactly = lrclib("get", { track_name: track.title, artist_name, album_name: track.album, duration: Math.round(track.duration) }, 25000).catch(without);
  // Everyone else's timing of the same song, or the song filed under a plainer title.
  const search = lrclib("search", { track_name: L.cleanTitle(track.title), artist_name }, 25000).catch(without);
  const exact = await exactly;
  // With one good answer in hand, the others get a few more seconds to turn up.
  let late;
  const found = await (exact && exact.syncedLyrics ? Promise.race([search, new Promise((r) => { late = setTimeout(r, 8000); }).then(() => without(new Error("LRCLIB is slow")))]) : search);
  clearTimeout(late);
  if (!exact && !(found && found.length) && missed) throw missed;
  const all = [exact, ...(found || [])].filter(Boolean), partial = !!missed, files = new Map();
  // Reading a file is slow, and several steps want the same ones.
  const read = (text) => { if (!files.has(text)) { let doc = null; try { doc = jsyaml.load(text); } catch {} files.set(text, doc); } return files.get(text); };
  let gap = null;
  // A search stops at twenty, which on a popular song can leave out the ones with a time for every word. Asked another way, it finds others.
  if (!all.some((r) => L.wordy(r, read) && L.sameTitle(r, track) && Math.abs(r.duration - track.duration) <= 1)) {
    const more = await lrclib("search", { q: `${L.cleanTitle(track.title)} ${artist_name}` }, 6000).catch((e) => { gap = e; return null; }), had = new Set(all.map((r) => r.id));
    all.push(...(more || []).filter((r) => r && !had.has(r.id)));
  }
  const timed = (lines) => { try { return Singing.follow(lines, all, track, read); } catch { return lines; } };
  const agreed = L.agree(all, track, read);
  if (agreed) {
    const lines = timed(L.buildTimeline(agreed.lines, track.duration));
    if (lines.length) return { lines, note: "", about: agreed.about, partial };
  }
  const best = L.pickBest(all, track, read) || exact;
  // Only a search that got an answer can say there's nothing.
  if (!best && (gap || missed)) throw gap || missed;
  if (!best) return { lines: [], note: "No lyrics found for this one", partial };
  if (best.instrumental) return { lines: [], note: "Instrumental", partial };
  const lines = timed(linesFrom(best, track.duration, read));
  return { lines, note: lines.length ? "" : "Lyrics exist, but nobody has timed them yet. You can, with Tap timing.", plain: lines.length ? "" : best.plainLyrics, about: { id: best.id, machine: L.wordy(best, read), versions: all.length }, partial: partial || Boolean(gap && !lines.length) };
}

// One lookup per song, shared by whoever asks. Failures and half answers are forgotten so they can be tried again.
function lyricsFor(s) {
  if (!shelf.has(s.key)) {
    const job = findLyrics(s), forget = () => { if (shelf.get(s.key) === job) shelf.delete(s.key); };
    shelf.set(s.key, job);
    job.then((x) => { if (x.partial) forget(); }, forget);
    if (shelf.size > 60) shelf.delete(shelf.keys().next().value);
  }
  return shelf.get(s.key);
}

let searches = 0; // goes up whenever a song's words come from somewhere new, so a slow answer can't replace them
async function fetchLyrics(s, tries = 0) {
  const mine = ++searches, late = () => song !== s || searches !== mine;
  ownPulse(s);
  // The listener's own timing beats anyone else's.
  const own = Tap.unpack(store.get(`taps.${s.key}`));
  if (own) {
    Object.assign(s, { lines: own.lines, plain: own.rest, own: true, listened: false, exact: !!own.exact, about: null });
    if (!applyMood(s)) stageSong(s);
    say((s.note = ""));
    return offerTaps();
  }
  // Then what was heard in their own copy of it. Words are where they're sung, so the beat doesn't tidy them.
  const heard = Heard.find(store, s);
  if (heard) {
    Object.assign(s, { lines: heard.lines, plain: "", own: false, listened: true, late: heard.late, exact: true, about: null });
    if (!applyMood(s)) stageSong(s);
    say((s.note = ""));
    return offerTaps();
  }
  say("Finding lyrics");
  try {
    const { lines, note, about, plain } = await lyricsFor(s), had = s.lines && s.lines.length;
    if (late()) return;
    Object.assign(s, { lines, about, plain, own: false, listened: false, exact: false });
    if (!applyMood(s) && (lines.length || plain || had)) stageSong(s);
    offerTaps();
    say((s.note = note));
  } catch {
    if (late()) return;
    say("Can't reach the lyrics library. Trying again.");
    setTimeout(() => { if (!late()) fetchLyrics(s, tries + 1); }, Math.min(60, 3 * 2 ** tries) * 1000);
  }
}

/* ---------- Spotify ---------- */

const ACCOUNTS = "https://accounts.spotify.com";
const redirectUri = () => location.origin + location.pathname.replace(/index\.html$/, "");
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const randomText = () => b64url(crypto.getRandomValues(new Uint8Array(48)));

const CONTROL = "user-modify-playback-state";
/** What to ask for. Only the Studio plays and skips, and only computers have one. */
const scopes = () => `user-read-currently-playing user-read-playback-state${desk ? ` ${CONTROL}` : ""}`;
const steers = () => (store.get("scope") || "").split(" ").includes(CONTROL);

async function login(clientId) {
  const verifier = randomText(), state = randomText();
  store.set("client", clientId);
  store.set("verifier", verifier);
  store.set("state", state);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  location.assign(`${ACCOUNTS}/authorize?${new URLSearchParams({
    client_id: clientId, response_type: "code", redirect_uri: redirectUri(), state,
    scope: scopes(),
    code_challenge_method: "S256", code_challenge: b64url(new Uint8Array(digest)),
  })}`);
}

class SignedOut extends Error {}
class Stale extends Error {} // the answer to a question nobody is asking any more

let session = 0; // goes up with every connect and disconnect, so answers from before can be told apart
let quiet = 0; // Spotify has asked not to be called before this moment

async function token(params, spent) {
  const mine = session;
  // Patient, because a new key that gets lost on the way back can't be asked for twice.
  const res = await fetch(`${ACCOUNTS}/api/token`, {
    method: "POST", body: new URLSearchParams({ client_id: store.get("client"), ...params }), signal: AbortSignal.timeout(30000),
  });
  const t = res.ok ? await res.json() : null;
  // Another tab may have disconnected, or signed in afresh, in the meantime. What it left behind stands.
  if (mine !== session || (spent && store.get("refresh") !== spent)) throw new Stale();
  if (res.status === 400 || res.status === 401) throw new SignedOut();
  if (!res.ok) throw new Error(`Spotify sign-in ${res.status}`);
  store.set("access", t.access_token);
  // Left out when it's exactly what was asked for.
  if (t.scope || params.grant_type === "authorization_code") store.set("scope", t.scope || scopes());
  store.set("expires", Date.now() + (t.expires_in - 60) * 1000);
  if (t.refresh_token) store.set("refresh", t.refresh_token);
}

// A refresh token may only be good for one use, so whoever needs a new key waits for the same one, in other tabs too.
let renewing = null;
async function inTurn(job) {
  if (!navigator.locks) return job();
  let begun = false;
  try { return await navigator.locks.request("biglyrics.key", { signal: AbortSignal.timeout(10000) }, () => { begun = true; return job(); }); }
  catch (e) { if (begun) throw e; return job(); } // a tab the phone put to sleep may never let go
}
function renew() {
  if (!renewing) {
    const mine = session, old = store.get("access");
    const job = (renewing = inTurn(async () => {
      if (mine !== session) throw new Stale();
      if (store.get("access") !== old && Date.now() < Number(store.get("expires"))) return; // another tab just did it
      const spent = store.get("refresh");
      if (!spent) throw new SignedOut();
      await token({ grant_type: "refresh_token", refresh_token: spent }, spent);
    }).finally(() => { if (renewing === job) renewing = null; }));
  }
  return renewing;
}
// Disconnecting in one tab disconnects them all.
addEventListener("storage", (e) => { if (connected && (e.key === null || e.key === "biglyrics.refresh") && !store.get("refresh")) disconnect("Disconnected in another tab."); });

// -> { status, body, sent, got }: the answer, and when the question that got it was sent. Fetching a new key first doesn't count.
async function spotify(path, signal, retried, method = "GET") {
  const mine = session, key = store.get("access");
  if (retried || Date.now() > Number(store.get("expires"))) await renew();
  if (mine !== session || (signal && signal.aborted)) throw new Stale();
  // We may have been asked to be quiet while the new key was on its way.
  if (Date.now() < quiet) return { status: 429, body: null };
  const stop = new AbortController(), late = setTimeout(() => stop.abort(), 12000), quit = () => stop.abort();
  if (signal) signal.addEventListener("abort", quit, { once: true });
  try {
    const sent = performance.now(), res = await fetch(`https://api.spotify.com/v1/${path}`, { method, headers: { Authorization: `Bearer ${store.get("access")}` }, cache: "no-store", signal: stop.signal }), got = performance.now();
    if (mine !== session) throw new Stale();
    if (res.status === 401 && !retried) {
      // Somebody else may have fetched a new key while we were asking with the old one.
      return await spotify(path, signal, store.get("access") === key || !key, method);
    }
    if (res.status === 429) quiet = Math.max(quiet, Date.now() + (Number(res.headers.get("Retry-After")) || 15) * 1000);
    // Told to do something, it only has anything to say when it won't.
    const body = method === "GET" ? (res.status === 200 ? await res.json() : null) : res.ok ? null : await res.json().catch(() => null);
    if (mine !== session) throw new Stale();
    return { status: res.status, body, sent, got };
  } finally { clearTimeout(late); if (signal) signal.removeEventListener("abort", quit); }
}

let polling, connected = false;

function songFrom(item) {
  const artists = (item.artists || []).map((a) => a.name).filter(Boolean);
  const duration = item.duration_ms / 1000;
  const key = item.uri || `${item.name}/${artists}/${duration}`;
  const images = (item.album && item.album.images) || [], worn = store.get(`wear.${key}`);
  return {
    key, title: item.name, artists, album: (item.album && item.album.name) || "", duration,
    look: Number(store.get(`look.${key}`)) || 0, kept: worn === "own" ? null : worn || undefined, since: performance.now(),
    released: item.album && item.album.release_date, year: Mind.yearOf(item.album && item.album.release_date),
    artist: artists[0] ? { id: item.artists[0].id, name: artists[0] } : null,
    artistKey: (item.artists && item.artists[0] && item.artists[0].id) || artists[0] || "nobody",
    url: item.external_urls && item.external_urls.spotify,
    cover: (images[1] || images[0] || {}).url, lines: null,
  };
}

// Get the next song ready while this one plays: once it has settled in, and again
// near the end in case the queue has changed. Nice to have, so it fails quietly.
const ahead = { allowed: true, song: null, looks: 0, cover: null };
async function lookAhead() {
  if (!ahead.allowed || !song || !clock.playing || Date.now() < quiet) return;
  if (ahead.song !== song) Object.assign(ahead, { song, looks: 0 });
  const due = [8, clock.length - 20][ahead.looks];
  if (due === undefined || clock.now() < due) return;
  ahead.looks++;
  try {
    const { status, body } = await spotify("me/player/queue");
    // Not permitted: signed in before this existed, or not on offer to this app.
    if (status === 401 || status === 403 || status === 404) ahead.allowed = false;
    if (!body) return;
    const next = (body.queue || [])[0];
    if (!next || !next.duration_ms || (next.type && next.type !== "track")) return;
    const s = songFrom(next);
    if (song && s.key === song.key) return;
    if (!store.get(`taps.${s.key}`) && !Heard.find(store, s)) lyricsFor(s).catch(() => {});
    genreFor(s);
    pulseFor(s); // which needs its facts as well
    if (s.cover) { ahead.cover = new Image(); ahead.cover.crossOrigin = "anonymous"; ahead.cover.src = s.cover; }
  } catch {}
}

/** Before another song, or none, takes its place. */
function leaveSong() {
  if (!song || song.demo) return;
  previous = describeTiming(song);
  farewell(song, clock.now());
}

function hear(state, sent, got) {
  const item = state && state.item;
  if (!item || state.currently_playing_type !== "track") {
    if (song) { leaveSong(); setSong(null); }
    clock.playing = false;
    const kind = state && state.currently_playing_type;
    say(kind === "ad" ? "Ad break. Lyrics resume after it." : kind === "episode" ? "Podcasts don't come with lyrics" : "");
    return;
  }
  const s = songFrom(item), fresh = !song || song.key !== s.key;
  if (fresh) leaveSong();
  clock.sync(typeof state.progress_ms === "number" ? state.progress_ms / 1000 : null, sent, got, state.is_playing, s.duration, fresh);
  if (!fresh) return settle(song);
  setSong(s);
  fetchLyrics(song);
  matchMood(song);
  matchFacts(song).then(() => matchPulse(s));
  matchTones(song).catch(() => {});
}

// What went wrong with Spotify, until it's right again. Then the song gets to say its own piece.
let trouble = "";
const warn = (text) => say((trouble = text));
function mended() {
  if (trouble && $("status").textContent === trouble) say((song && song.note) || "");
  trouble = "";
}
const awhile = (s) => (s < 90 ? "Back shortly." : s < 5400 ? `Back in ${Math.round(s / 60)} minutes.` : `Back in ${Math.round(s / 3600)} hours.`);

// One question at a time. Coming back to the page asks afresh, and whatever was still on its way no longer counts.
let asker = null;
async function poll() {
  clearTimeout(polling);
  if (asker) asker.abort();
  asker = null;
  if (!connected) return;
  const again = (wait) => { clearTimeout(polling); if (connected && !document.hidden) polling = setTimeout(poll, Math.min(wait * 1000, 2e9)); };
  const hush = (quiet - Date.now()) / 1000;
  if (hush > 0) return again(hush);
  const me = (asker = new AbortController());
  let wait = 5;
  try {
    const { status, body: state, sent, got } = await spotify("me/player/currently-playing", me.signal);
    if (asker !== me) return; // another question was asked while the answer was arriving
    if (status === 200) {
      mended();
      if (echo(state, sent, got)) { asker = null; return again(0.7); }
      hear(state, sent, got);
      // Check in quickly at the start of a song to pin the timing down, then settle.
      if (state.currently_playing_type === "ad") wait = 2;
      else if (song && state.is_playing) wait = clamp(clock.length - clock.now() + 0.25, 0.8, clock.reports.length < 8 || clock.unsure ? 1.2 : 3);
      lookAhead();
    } else if (status === 204) {
      mended();
      hear(null);
    } else if (status === 429) {
      wait = (quiet - Date.now()) / 1000;
      warn(`Spotify asked us to slow down. ${awhile(wait)}`);
    } else if (status === 403) {
      wait = 30;
      warn("Spotify refused. Check that the app's owner has Premium and that this account is on the app's user list.");
    } else throw new Error(`Spotify ${status}`);
  } catch (e) {
    if (asker !== me) return;
    if (e instanceof SignedOut) return disconnect("Spotify signed you out. Connect again to carry on.");
    if (e instanceof Stale) { asker = null; return again(1); } // another tab has newer keys
    warn("Can't reach Spotify. Trying again.");
  }
  asker = null;
  again(wait);
}

/* ---------- Telling Spotify what to play: only from the Studio, and only when somebody asks it to ---------- */

let steered = -1e9; // when we last did. For a moment afterwards, Spotify may still describe how things were before
function echo(state, sent, got) {
  if (performance.now() - steered > 3500 || !song || !state.item || state.item.uri !== song.key || !Number.isFinite(state.progress_ms)) return false;
  const told = state.progress_ms / 1000 + (state.is_playing ? (performance.now() - (sent + got) / 2) / 1000 : 0);
  return state.is_playing !== clock.playing || Math.abs(told - clock.now()) > 1.2;
}

let steering = null, wanted = null; // what Spotify is busy doing for us, and what to ask for after that
/**
 * Go to `to` (null: stay where we are), with the music `playing` or not. -> "", or what went wrong. One thing at a time, because
 * answers can come back in any order. Ask for something else in the meantime and only the last of it happens; everybody hears how that went.
 */
function steer(to, playing) {
  wanted = { song, to: to === null && wanted && wanted.song === song ? wanted.to : to, playing };
  const all = async () => {
    let trouble = "";
    try { while (wanted) { const next = wanted; wanted = null; trouble = next.song === song ? await tellSpotify(next) : ""; } } finally { steering = null; }
    return trouble;
  };
  return steering || (steering = all());
}
async function tellSpotify({ song: s, to, playing }) {
  // Somebody wants to be somewhere else by now, or the song is over.
  const overtaken = () => song !== s || (wanted && wanted.to !== null), go = async (what) => {
    const { status, body } = await spotify(`me/player/${what}`, undefined, false, "PUT"), why = (body && body.error && body.error.reason) || "";
    if (status >= 200 && status < 300) return "";
    if (status === 401 || (status === 403 && /scope/i.test((body && body.error && body.error.message) || ""))) { store.set("scope", null); return "Spotify wants you to sign in again before this can play or skip."; }
    if (status === 404) return "Spotify has nowhere to play. Open it, press play there once, then try again.";
    if (status === 429) return `Spotify asked us to slow down. ${awhile((quiet - Date.now()) / 1000)}`;
    if (why === "PREMIUM_REQUIRED") return "Spotify only lets Premium accounts do this.";
    // It also refuses to pause what's paused, which is fine by us. It doesn't say so clearly, so look.
    if (status === 403 && /^(play|pause)$/.test(what)) {
      const { body: now } = await spotify("me/player/currently-playing");
      return now && now.is_playing === (what === "play") ? "" : `Spotify won't ${what} this from here. Use Spotify itself.`;
    }
    return `Spotify couldn't do that just now (${status}).`;
  };
  // Nobody should ask where we are while we're moving.
  clearTimeout(polling);
  if (asker) asker.abort();
  asker = null;
  let trouble = "";
  try {
    if (!playing && clock.playing) { trouble = await go("pause"); if (!trouble && song === s) { steered = performance.now(); clock.jump(clock.now(), false); } }
    if (!trouble && to !== null && !overtaken()) { to = clamp(to, 0, Math.max(0, clock.length - 0.5)); trouble = await go(`seek?position_ms=${Math.round(to * 1000)}`); if (!trouble && song === s) { steered = performance.now(); clock.jump(to, clock.playing); } }
    if (!trouble && playing && !clock.playing && song === s && !wanted) { trouble = await go("play"); if (!trouble && song === s) { steered = performance.now(); clock.jump(clock.now(), true); } }
  } catch (e) {
    if (e instanceof SignedOut) { disconnect("Spotify signed you out. Connect again to carry on."); return "Spotify signed you out."; }
    trouble = e instanceof Stale ? "" : "Can't reach Spotify. Try again.";
  }
  clearTimeout(polling);
  if (connected && !document.hidden) polling = setTimeout(poll, 500);
  return trouble;
}

function connect() {
  connected = true;
  session++;
  showFlash();
  ahead.allowed = true;
  document.body.classList.add("connected");
  $("install-first").hidden = !desk || $("install").hidden;
  $("connect").hidden = true;
  $("disconnect").hidden = $("report").hidden = false;
  setSong(null);
  say("");
  poll();
}

function disconnect(note = "") {
  connected = false;
  letSleep();
  session++;
  renewing = null;
  trouble = "";
  if (asker) asker.abort();
  asker = null;
  document.body.classList.remove("connected", "idle");
  clearTimeout(polling);
  for (const k of ["access", "refresh", "expires", "scope"]) store.set(k, null);
  $("connect").hidden = false;
  $("install-first").hidden = $("install").hidden;
  $("disconnect").hidden = $("report").hidden = $("tap").hidden = true;
  previous = "";
  showFlash();
  playDemo(note);
}

/* ---------- The demo: what you see before connecting ---------- */

function playDemo(note) {
  const script = [
    [0.7, "Press:.3 connect:.9"],
    [2.4, "and:.15 watch:.3 the:.12 words:.35 misbehave:1"],
    [4.7, "They:.2 run:.4 they:.2 spin:.45 they:.2 climb:.5 the:.15 walls:.6"],
    [7.7, "You:.2 can:.2 feel:.3 the:.15 heart:.45 beat:1.1"],
    [10.4, "Hold:.4 a:.2 note:2.3"],
    [13.6, "(and:.3 whisper:.6 the:.3 small:.5 ones):.8"],
    [16.5, "Let:.25 it:.2 all:.35 fall:1.4"],
    [18.9, "Let:.25 it:.2 all:.35 burn:1.6"],
    [21.5, "Fast:.2 ones:.2 land:.2 like:.18 this:.2 and:.14 this:.2 and:.14 THIS!:.5"],
    [27.4, "That:.2 was:.2 a:.1 guitar:.4 solo:1"],
    [29.6, "Let:.25 it:.2 all:.35 fall:1.4"],
    [32.0, "Let:.25 it:.2 all:.35 burn:1.6"],
    [34.6, "Now:.4 play:.4 me:.25 something:.6 real:1.9"],
  ];
  const lines = script.map(([start, text]) => {
    let t = start;
    const words = text.split(" ").map((bit) => {
      const [word, held] = bit.split(/:(?=\.?\d)/);
      const w = { text: word, space: true, start: t, end: t + Number(held) };
      t = w.end;
      return w;
    });
    return { text: words.map((w) => w.text).join(" "), start, end: t, words };
  });
  Object.assign(clock, { pos: 0, at: performance.now(), playing: true, length: 39.5, loop: true, reports: [] });
  setSong({ key: "demo", artistKey: "demo", demo: true, title: "Big lyrics", artists: ["A silent demo"], lines, duration: 39.5, look: 1 });
  say(note);
}

/* ---------- The timing report: what to paste when a song drifts ---------- */

const signed = (x, digits = 2) => (Number(x.toFixed(digits)) < 0 ? "-" : "+") + Math.abs(x).toFixed(digits);

const lent = (lines) => { const n = lines.filter((l) => l.lent).length; return n ? ` (words of ${n} lines from another edition)` : ""; };
function describeTiming(s) {
  const at = clock.now(), lines = s.lines && s.lines.length ? sungLines(s, beatOf(s)) : [], a = s.about; // the lines as they're shown
  const line = lines.filter((l) => l.start <= at + offset + LEAD).length;
  const out = [
    `Song: ${s.title} by ${s.artists.join(", ")} (${s.key})`,
    `Length ${s.duration.toFixed(1)} s, now at ${at.toFixed(1)} s, ${clock.playing ? "playing" : "paused"}, nudge ${signed(offset, 1)} s, style ${s.mood}`,
    s.own ? `Lyrics: timed by the listener, ${lines.filter((l) => l.tapped).length} of ${lines.length} lines, on line ${line}`
      : s.listened ? `Lyrics: heard in the listener's own file${s.late ? `, which runs ${signed(s.late)} s late` : ""}, ${lines.length} lines, unsure of ${lines.flatMap((l) => l.words).filter((w) => w.loose).length} words, on line ${line}`
      : !a || !lines.length ? "Lyrics: none with timing"
      : `Lyrics: LRCLIB ${a.id}, ${a.machine ? "timed by word" : "timed by line"}${lent(lines)}, ${lines.length} lines, on line ${line}${line ? ` (starts ${lines[line - 1].start.toFixed(2)} s)` : ""}`,
  ];
  if (a && a.people) {
    out.push(`Compared: ${a.people} people's timings, ${a.files} word files, whole song moved ${signed(a.whole)} s, lines moved: ${a.shifted.map((x) => `${x.line} by ${signed(x.by)}`).join(", ") || "none"}`);
  } else if (a) out.push(`Compared: no, too few matching versions (${a.versions} found)`);
  // "Stale" is against the clock's best guess for that stretch of playing, which begins at a fresh start (*).
  out.push(`Spotify's readings, as position: seconds stale / reply time in ms / clock moved by (* started over):`);
  out.push(clock.log.map((r) => `${r.reset ? "* " : ""}${r.pos.toFixed(1)}: ${signed(r.start - r.best)}/${Math.round(r.slack * 1000)}/${signed(r.moved)}`).join("; ") || "none");
  return out.join("\n");
}

let previous = ""; // how the last song went, since people notice drift just as a song ends
const timingReport = () => `Big lyrics timing report\n${song && !song.demo ? describeTiming(song) : "Nothing playing"}${previous && (!song || clock.now() < 30) ? `\n\nThe song before\n${previous}` : ""}`;

$("report").onclick = async () => {
  const text = timingReport();
  try {
    await navigator.clipboard.writeText(text);
    $("report").firstElementChild.textContent = "Copied";
    setTimeout(() => ($("report").firstElementChild.textContent = "Copy timing report"), 1500);
  } catch {
    $("report-text").value = text;
    $("report-box").showModal();
    $("report-text").select();
  }
};
$("close-report").onclick = () => $("report-box").close();

/* ---------- Tapping the beat ---------- */

let beating = null; // while tapping: see tapsFor
const canBeat = (s) => connected && s && !s.demo && s.duration > 0;
const muted = (s) => saved(`beat.${s.key}`) === "off";
// Taps win over what was looked up, but borrow from it.
let beatKnown = {}; // the last one worked out, since several places ask about the same song in a row
function beatOf(s) {
  const text = saved(`beat.${s.key}`);
  if (beatKnown.key === s.key && beatKnown.text === text && beatKnown.heard === s.heard) return beatKnown.beat;
  const beat = muted(s) ? null : Beat.known(text, s.heard);
  beatKnown = { key: s.key, text, heard: s.heard, beat };
  return beat;
}
const minutes = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
const tempo = (b) => (60 / b.period).toFixed(1).replace(/\.0$/, "");

// The clock's idea of the time is off by something else in every run of it, so taps are filed by run.
let beatRuns = { key: null, ids: new Map() };
function runId(s, saved) {
  if (beatRuns.key !== s.key) beatRuns = { key: s.key, ids: new Map() };
  const { ids } = beatRuns;
  if (!ids.has(clock.run)) ids.set(clock.run, Math.max(-1, ...saved.map((r) => r.run), ...ids.values()) + 1);
  return ids.get(clock.run);
}

/** Somebody is about to tap the beat of `s`: -> { song, saved, bpm, rounds, found, nudge, fingers }. */
function tapsFor(s) {
  const kept = Beat.unpack(saved(`beat.${s.key}`)) || { rounds: [], bpm: 0 };
  return { song: s, saved: kept.rounds, bpm: kept.bpm || (s.facts && s.facts.tempo) || 0, rounds: [], found: null, nudge: 0, fingers: new Set() };
}

function startBeat() {
  if (!canBeat(song) || asking()) return;
  beating = tapsFor(song);
  $("beat-title").textContent = `The beat of ${song.title}`;
  weighBeat();
  $("beater").showModal();
  $("beat-pad").focus();
}

function beatTap(e, finger) {
  e.preventDefault();
  if (beating && tapInto(beating, e, finger)) weighBeat();
}
/** One tap. -> whether it counted. */
function tapInto(b, e, finger) {
  if (!clock.playing || b.fingers.has(finger)) return false;
  b.fingers.add(finger);
  const at = songTime(e), { rounds, saved, song: s } = b, run = runId(s, saved), round = rounds[rounds.length - 1], last = round && round.stamps[round.stamps.length - 1] + clock.zero();
  // A long rest, a pause or a skip starts a new round.
  if (!round || round.run !== run || at < last || at - last > 4) rounds.push({ run, taps: [at], stamps: [at - clock.zero()] }); else { round.taps.push(at); round.stamps.push(at - clock.zero()); }
  settleTaps(b);
  return true;
}

// Early in a song the clock is still finding its place, and taps that moved along with it would come out as another
// tempo. How far apart they were is known exactly, so they're kept that far apart and moved together.
function settleTaps(b) {
  const run = runId(b.song, b.saved);
  for (const round of b.rounds) if (round.run === run) round.taps = round.stamps.map((t) => t + clock.zero());
}

const goodRounds = (b) => b.rounds.filter((r) => r.taps.length >= Beat.ENOUGH).map((r) => ({ run: r.run, taps: Beat.warmed(r.taps) }));

// What all the taps so far add up to.
function weigh(b) {
  const { song: s, saved, bpm } = b, known = beatOf(s), mine = goodRounds(b);
  const found = (b.found = mine.length ? Beat.join([...saved, ...mine], bpm, s.heard) : known || { why: "few" }), good = !found.why;
  // How far ahead of the beat we've been running this time, which goes for the lyrics too.
  b.nudge = (good && mine.length && -found.ahead[mine[mine.length - 1].run]) || 0;
  return { known, mine, found, good };
}
function weighBeat() {
  const { song: s, saved, rounds } = beating, { known, mine, found, good } = weigh(beating), round = rounds[rounds.length - 1];
  const shown = good ? found : known;
  if (shown) { const small = document.createElement("small"); small.textContent = "beats a minute"; $("beat-tempo").replaceChildren(tempo(shown), small); } else $("beat-tempo").textContent = round ? round.taps.length : "Tap";
  const [from, to] = shown ? Beat.reach(shown) : [0, 0], bar = $("beat-map").firstElementChild, share = (t) => clamp(t / s.duration, 0, 1) * 100;
  bar.style.left = `${share(from)}%`; bar.style.width = `${share(to) - share(from)}%`;
  $("beat-save").disabled = !good || !mine.length;
  $("beat-again").hidden = !rounds.length;
  $("beat-remove").hidden = !saved.length && !s.heard;
  $("beat-remove").textContent = saved.length ? "Remove beat" : muted(s) ? "Turn beat on" : "Turn beat off";
  $("beat-cancel").textContent = rounds.length ? "Discard" : "Close";
}

function beatHint({ found, rounds, song: s, saved }) {
  const round = rounds[rounds.length - 1];
  if (!clock.playing) return "Paused. Press play in Spotify to carry on.";
  if (round && round.taps.length < Beat.ENOUGH && clock.now() + offset - round.taps[round.taps.length - 1] < 4) return `Keep going, ${Beat.ENOUGH - round.taps.length} more.`;
  if (found.why === "few") return "Tap on every beat, the way you'd nod along.";
  if (found.why === "uneven") return "Those taps don't make one steady beat yet. Keep going, or start over.";
  if (found.why === "between") return "Those taps fall between the beats you saved. Start over on the beat, or remove the old one.";
  if (found.why === "tempo") return `This part goes at ${(60 / found.now).toFixed(0)} a minute and the rest at ${(60 / found.was).toFixed(0)}. Tapping only works for songs that keep one tempo.${desk ? " For one that doesn't, drop its file on this window." : ""}`;
  if (found.why === "far") return `That's too far from your other taps to be sure. Tap some more around ${minutes(found.between)}.`;
  if (!saved.length && !rounds.length) return "This song's beat was found for you. If the ring is off, tap 8 beats to put it right.";
  const [from, to] = Beat.reach(found), lined = rounds.length ? "" : saved.length ? "Lyrics off today? Tap 8 beats to line them up. " : "";
  // A looked-up beat runs from the first drum to the last.
  if (found.ok) return "Your taps set the beat for the whole song.";
  if (to >= s.duration - 1) return `${lined}${from > 5 ? `The beat is locked in from ${minutes(from)} to the end.` : "The beat is locked in for the whole song."}`;
  return `${lined}The beat is locked in until ${minutes(to)}. Let it play, then tap 8 more at about ${minutes(to)} to carry it further.`;
}

// Runs every frame in place of the show.
function followBeat() {
  const hint = beatHint(beating), at = clock.now() + offset, known = beating.found.why ? null : beating.found;
  if ($("beat-hint").textContent !== hint) $("beat-hint").textContent = hint;
  $("beat-map").lastElementChild.style.left = `${clamp(at / beating.song.duration, 0, 1) * 100}%`;
  // The ring shows the beat we think you mean.
  const u = known ? Beat.count(known, at + beating.nudge) : 0, push = known && clock.playing ? Math.exp(-(u - Math.floor(u)) * 5) : 0;
  $("beat-ring").style.transform = `scale(${calm.matches ? 1 : 0.8 + 0.2 * push})`;
  $("beat-ring").style.opacity = 0.14 + 0.2 * push;
}

/** What to remember of the taps once they're done: { text, here, nudge }, `here` if the clock turned out to be `nudge` off. Or null. */
function beatMade(b, leaving) {
  if (!leaving && clock.playing) { settleTaps(b); weigh(b); }
  const { song: s, saved, found, nudge, bpm } = b, mine = goodRounds(b);
  if (!mine.length || found.why) return null;
  // Once the clock has been put right, this run's taps count as right as well.
  const now = mine[mine.length - 1].run, here = !leaving && now === runId(s, saved);
  const all = [...(found.alone ? [] : saved), ...(found.alone ? mine.slice(-1) : mine).map((r) => (here && r.run === now ? { run: r.run, taps: r.taps.map((t) => t + nudge) } : r))];
  return { text: Beat.pack(all.length > 12 ? [all[0], ...all.slice(-11)] : all, found.measured ? bpm : 0), here, nudge };
}

// `leaving`: the clock already belongs to another song.
function endBeat(keep, leaving) {
  const s = beating.song, made = keep && beatMade(beating, leaving);
  beating = null;
  $("beater").close();
  if (!made) return;
  const { text, here, nudge } = made;
  const fits = store.set(`beat.${s.key}`, text);
  if (here) clock.shift(nudge);
  if (!leaving) stageSong(s);
  const moved = here && Math.abs(nudge) >= 0.03 ? ` Lyrics now come ${Math.abs(nudge).toFixed(2)} s ${nudge > 0 ? "earlier" : "later"}.` : "";
  tell(s, fits ? `Saved the beat of ${s.title}.${moved}` : "This browser is out of room, so the beat will be lost when you close the page.");
}

$("beat").onclick = startBeat;
$("beat-save").onclick = () => endBeat(true);
$("beat-cancel").onclick = () => endBeat(false);
$("beat-again").onclick = () => { beating.rounds = []; weighBeat(); $("beat-pad").focus(); };
$("beat-remove").onclick = () => { const { song: s, saved } = beating; store.set(`beat.${s.key}`, saved.length || muted(s) ? null : "off"); endBeat(false); stageSong(s); };
$("beater").oncancel = (e) => { e.preventDefault(); if (beating && !beating.rounds.some((r) => r.taps.length >= Beat.ENOUGH)) endBeat(false); };

/* ---------- Snapping words to the beat ---------- */

const canSnap = (s) => connected && s && !s.demo && s.lines && s.lines.length > 0 && s.duration > 0;
// Fingers are less exact than singers, so timing somebody tapped themselves is snapped unless they'd rather not.
const snaps = (s) => { if (studio && studio.song === s && s.exact) return false; const kept = store.get(`snap.${s.key}`); return kept ? kept === "on" : !!s.own && !s.exact; };
function markSnap() {
  $("snap").hidden = !canSnap(song) || canStudio(song);
  $("snap").setAttribute("aria-pressed", !!(canSnap(song) && beatOf(song) && snaps(song)));
}
$("snap").onclick = () => {
  const s = song;
  if (!canSnap(s)) return;
  if (!beatOf(s)) return void tell(s, `This song needs a beat to snap to. Tap one ${canStudio(song) ? "in the Studio" : "with Tap beat"} first.`);
  const on = !snaps(s);
  store.set(`snap.${s.key}`, on ? "on" : "off");
  stageSong(s);
  tell(s, on ? "Words now land on the nearest beat." : "Words are back where they were timed.");
};

/* ---------- Drawing how big each part is ---------- */

let feeling = null; // while drawing: { song, drawing, guess, before, touched, level, held, finger }
const LATE = 0.2; // seconds a hand trails what the ear hears
// A film made for one song already knows how it goes.
const canFeel = (s) => connected && s && !s.demo && s.duration > 0 && !Show.isTailored(s.mood);

function startFeel() {
  if (!canFeel(song) || asking()) return;
  const saved = Shape.unpack(store.get(`energy.${song.key}`));
  feeling = { song, saved: !!saved, before: saved ? saved.dots : [], drawing: Shape.sketch(saved ? saved.dots : []), guess: Shape.read(song.lines, song.duration, song.facts ? song.facts.energy : null), touched: false, level: 0.5, finger: null, keys: 0, typing: false };
  $("feel-title").textContent = `The energy of ${song.title}`;
  feelButtons();
  $("feeler").showModal();
  $("feel-pad").focus();
}

function feelButtons() {
  const { touched, saved } = feeling;
  $("feel-save").disabled = $("feel-again").disabled = !touched;
  $("feel-remove").hidden = !saved;
  $("feel-cancel").textContent = touched ? "Discard" : "Close";
}

const levelAt = (e) => { const box = $("feel-pad").getBoundingClientRect(), edge = 40; return clamp(1 - (e.clientY - box.top - edge) / Math.max(1, box.height - edge * 2), 0, 1); };

// Runs every frame in place of the show.
let feltAt = 0;
function followFeel() {
  const { drawing, guess, song: s } = feeling, stamp = performance.now(), dt = Math.min(0.1, (stamp - feltAt) / 1000), at = clock.now() + offset;
  feltAt = stamp;
  if (feeling.keys) feeling.level = clamp(feeling.level + feeling.keys * dt * 0.8, 0, 1);
  const down = feeling.finger !== null || feeling.typing;
  if (down && clock.playing) {
    drawing.draw(at - LATE, feeling.level);
    if (!feeling.touched) { feeling.touched = true; feelButtons(); }
  } else drawing.lift();
  const hint = !clock.playing ? "Paused. Press play in Spotify to carry on." : down ? "Up when it gets big, down when it goes quiet."
    : drawing.empty ? "Hold and slide up and down while the song plays. The faint line is the app's guess." : "Hold to carry on drawing. Parts you skip keep the app's guess, and drawing over a part replaces it.";
  if ($("feel-hint").textContent !== hint) $("feel-hint").textContent = hint;
  const now = Math.round((down ? feeling.level : guess ? guess.at(at) : 0.5) * 100);
  if (down && $("feel-pad").getAttribute("aria-valuenow") !== String(now)) $("feel-pad").setAttribute("aria-valuenow", now);

  const c = $("feel-chart"), k = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, edge = 14;
  if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
  const g = c.getContext("2d"), ink = getComputedStyle($("feeler")).color, x = (t) => (t / s.duration) * w, y = (e) => edge + (1 - e) * (h - edge * 2);
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); g.strokeStyle = g.fillStyle = ink; g.lineJoin = g.lineCap = "round";
  if (guess) { g.globalAlpha = 0.4; g.lineWidth = 2; g.setLineDash([2, 6]); g.beginPath(); for (let i = 0; i <= w; i += 2) g.lineTo(i, y(guess.at((i / w) * s.duration))); g.stroke(); g.setLineDash([]); }
  const { dots } = drawing;
  for (let i = 0; i < dots.length; i++) {
    if (dots[i] == null) continue;
    let j = i; while (j + 1 < dots.length && dots[j + 1] != null) j++;
    const a = x(i * Shape.STEP), b = Math.max(a + 2, x(j * Shape.STEP));
    g.beginPath(); for (let q = i; q <= j; q++) g.lineTo(q === j ? b : x(q * Shape.STEP), y(dots[q]));
    g.globalAlpha = 1; g.lineWidth = 4; g.stroke(); g.lineTo(b, h); g.lineTo(a, h); g.globalAlpha = 0.22; g.fill();
    i = j;
  }
  g.globalAlpha = 0.8; g.fillRect(x(at) - 1, 0, 2, h);
  g.globalAlpha = 1; g.beginPath(); g.arc(clamp(x(at), 0, w), y(down ? feeling.level : guess ? guess.at(at) : 0.5), down ? 13 : 7, 0, 7); g.fill();
}

// `leaving`: another song has started.
function endFeel(keep, leaving) {
  const { song: s, drawing, touched } = feeling;
  feeling = null;
  $("feeler").close();
  if (!keep || !touched) return;
  const text = drawing.pack();
  const fits = store.set(`energy.${s.key}`, text);
  if (!leaving) stageSong(s);
  tell(s, fits ? `Saved the energy of ${s.title}.` : "This browser is out of room, so your drawing will be lost when you close the page.");
}

$("feel").onclick = startFeel;
$("feel-save").onclick = () => endFeel(true);
$("feel-cancel").onclick = () => endFeel(false);
$("feel-again").onclick = () => { Object.assign(feeling, { drawing: Shape.sketch(feeling.before), touched: false, typing: false, keys: 0 }); feelButtons(); $("feel-pad").focus(); };
$("feel-remove").onclick = () => { const s = feeling.song; store.set(`energy.${s.key}`, null); endFeel(false); stageSong(s); };
$("feeler").oncancel = (e) => { e.preventDefault(); if (feeling && !feeling.touched) endFeel(false); };
$("feel-pad").onpointerdown = (e) => {
  if (!feeling || feeling.finger !== null) return;
  e.preventDefault();
  $("feel-pad").focus();
  $("feel-pad").setPointerCapture(e.pointerId);
  Object.assign(feeling, { finger: e.pointerId, level: levelAt(e), typing: false });
};
$("feel-pad").onpointermove = (e) => { if (feeling && feeling.finger === e.pointerId) feeling.level = levelAt(e); };
$("feel-pad").onpointerup = $("feel-pad").onpointercancel = $("feel-pad").onlostpointercapture = (e) => { if (feeling && feeling.finger === e.pointerId) feeling.finger = null; };
// With keys: the arrows move it, and it draws until space stops it.
$("feeler").onkeydown = (e) => {
  if (!feeling || e.target !== $("feel-pad") || e.ctrlKey || e.metaKey || e.altKey) return;
  const way = { ArrowUp: 1, ArrowDown: -1 }[e.key];
  if (way) { e.preventDefault(); if (!feeling.typing) { const at = clock.now() + offset; feeling.level = feeling.guess ? feeling.guess.at(at) : 0.5; } feeling.typing = true; feeling.keys = way; }
  if (e.key === " ") { e.preventDefault(); feeling.typing = false; feeling.keys = 0; }
};
addEventListener("keyup", (e) => { if (feeling && (e.key === "ArrowUp" || e.key === "ArrowDown")) feeling.keys = 0; });

/* ---------- Saving part of a song as a video ---------- */

const CLIP = { w: 405, h: 720 }; // the clip as the scenes see it: about a phone, held upright
let clipHow = null; // how this device can make one, if it can
Clip.able().then((how) => { clipHow = how; offerTaps(); }).catch(() => {});
const canClip = (s) => connected && clipHow && s && !s.demo && s.lines && s.lines.length > 0;

/** `span`: exactly which part, { from, to }, picked in the Studio. Otherwise it's picked here. */
function startClip(span = null) {
  if (!canClip(song) || (asking() && !span) || staged !== song) return;
  const lines = song.lines.filter((l) => l.words.length), now = span ? span.from : clock.now() + offset;
  clipping = { span, song, lines, line: Math.max(0, lines.findLastIndex((l) => l.start <= now + 0.3)), want: Number(store.get("clip")) || 15, from: 0, to: 1, began: 0, file: null, url: null, stop: null, note: "" };
  show.film({ ...CLIP, dpr: Math.min(2, devicePixelRatio || 1), from: 0 });
  $("clip-title").textContent = `Save a clip of ${song.title}`;
  $("clip-from").max = lines.length - 1;
  chooseClip();
  $("clipper").showModal();
}

/** Work out the stretch from the line and length picked, and play it round and round. */
function chooseClip() {
  const c = clipping, line = c.lines[c.line], cuts = show.shots.map((s) => s.from);
  const at = Math.max(line.start - 1, cuts.findLast((t) => t <= line.start) ?? 0, 0);
  Object.assign(c, c.span || Clip.span(at, c.want, cuts, c.song.duration), { began: performance.now(), file: null, note: "" });
  if (c.url) URL.revokeObjectURL(c.url);
  c.url = null;
  show.film({ ...CLIP, dpr: Math.min(2, devicePixelRatio || 1), from: c.from + LEAD + 0.01 });
  clipButtons();
}

// The words say where the choruses are. A film's own big moments only count when the words don't.
const chorusAfter = (c) => { if (!c.starts) { const flags = Lyrics.findChorus(c.lines); c.starts = flags.flatMap((f, i) => (f && !flags[i - 1] ? [i] : [])); if (!c.starts.length) c.starts = show.shots.filter((s) => s.drop && s.words.length).map((s) => c.lines.findIndex((l) => l.end > s.words[0].start)).filter((i) => i >= 0); } return c.starts.find((i) => i > c.line) ?? c.starts[0]; };
const exactly = (t) => { const s = Math.round(t * 100) / 100; return minutes(s) + (s % 1).toFixed(2).slice(1); };
function clipButtons() {
  const c = clipping, busy = !!c.stop, line = c.lines[c.line];
  $("clip-from").value = c.line;
  $("clip-from").setAttribute("aria-valuetext", `${minutes(line.start)}, ${line.text}`);
  $("clip-line").textContent = `${minutes(line.start)}  ${line.text}`;
  for (const b of $("clip-long").children) { b.setAttribute("aria-pressed", Number(b.value) === c.want); b.disabled = busy; }
  $("clip-from").disabled = $("clip-chorus").disabled = $("clip-save").disabled = busy;
  $("clip-chorus").hidden = !!c.span || chorusAfter(c) === undefined;
  $("clip-long").hidden = !!c.span;
  $("clip-close").textContent = busy ? "Stop" : "Close";
  $("clip-save").hidden = !!c.file;
  $("clip-file").hidden = !c.file;
  $("clip-share").hidden = !c.file || !navigator.canShare?.({ files: [c.file] });
  $("clip-done").hidden = !busy;
  $("clip-where").hidden = busy || !!c.span;
  $("clip-hint").textContent = c.note || (c.file ? `Your clip is ready. It has no sound, so add the song where you post it and start it at ${exactly(c.from)}.`
    : busy ? "Making your clip. Keep this page open." : `${Math.round(c.to - c.from)} seconds, from ${minutes(c.from)} to ${minutes(c.to)}. The video has no sound.`);
}

function showClip() {
  const v = $("clip-view"), s = $("stage");
  if (v.width !== s.width || v.height !== s.height) { v.width = s.width; v.height = s.height; }
  v.getContext("2d").drawImage(s, 0, 0);
}
function followClip() {
  const c = clipping;
  if (c.stop) return;
  show.paint(c.from + LEAD + (((performance.now() - c.began) / 1000) % (c.to - c.from)));
  showClip();
}

async function makeClip() {
  const c = clipping;
  if (c.stop) return;
  c.stop = new AbortController(); c.note = "";
  const { signal } = c.stop, done = (p) => { $("clip-done").firstElementChild.style.transform = `scaleX(${p})`; };
  done(0); clipButtons();
  const film = { ...CLIP, from: c.from + LEAD + 0.01 };
  let blob = null, n = 0;
  try {
    show.film({ ...film, dpr: Clip.WIDE / CLIP.w, sharp: true });
    await show.dressed;
    // Run through it once out of sight, so anything that loads or warms up on first use is ready.
    for (const [i, s] of show.shots.entries()) if (!signal.aborted && s.from < c.to && (i + 1 === show.shots.length || show.shots[i + 1].from > c.from)) { show.paint(clamp(s.from + 0.6, c.from, c.to)); await new Promise((r) => setTimeout(r, 60)); }
    await new Promise((r) => setTimeout(r, 200));
    if (!signal.aborted) blob = await Clip.make({ canvas: $("stage"), how: clipHow, from: c.from, to: c.to, signal, paint: (t) => { show.paint(t + LEAD); if (n++ % 3 === 0) showClip(); }, progress: done });
  } catch { c.note = "This device couldn't make the clip. A shorter one may work."; }
  if (clipping !== c) return;
  c.stop = null;
  if (blob) {
    const name = `${c.song.title} lyrics`.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").trim().slice(0, 80);
    c.file = new File([blob], `${name}.mp4`, { type: "video/mp4" });
    c.url = URL.createObjectURL(c.file);
    Object.assign($("clip-file"), { href: c.url, download: c.file.name });
    // Nobody saves a clip of something they can't stand.
    if (!c.praised) { c.praised = true; judge({ ...show.wearing, scene: [...new Set(show.shots.filter((x) => x.words.length && x.from >= c.from - 0.1 && x.from < c.to).map((x) => x.scene))] }, { look: 0.8, cast: 0.6, scene: 0.4 }); }
  }
  show.film({ ...film, dpr: Math.min(2, devicePixelRatio || 1) });
  c.began = performance.now();
  clipButtons();
  if (blob) ($("clip-share").hidden ? $("clip-file") : $("clip-share")).focus();
}

function endClip() {
  const c = clipping;
  if (!c) return;
  if (c.stop) c.stop.abort();
  // Give the browser time to finish saving it.
  if (c.url) setTimeout(() => URL.revokeObjectURL(c.url), 60000);
  clipping = null;
  $("clipper").close();
  show.film(null, false);
  stageSong(song || nothing, stagedCover);
}

$("clip").onclick = () => startClip();
$("clip-from").oninput = () => { clipping.line = Number($("clip-from").value); chooseClip(); };
for (const b of $("clip-long").children) b.onclick = () => { clipping.want = Number(b.value); store.set("clip", b.value); chooseClip(); };
$("clip-chorus").onclick = () => { clipping.line = chorusAfter(clipping); chooseClip(); };
$("clip-save").onclick = makeClip;
$("clip-share").onclick = () => navigator.share({ files: [clipping.file] }).catch(() => {});
$("clip-close").onclick = () => { if (clipping && clipping.stop) { clipping.stop.abort(); } else endClip(); };
$("clipper").oncancel = (e) => { e.preventDefault(); $("clip-close").click(); };
$("clipper").onclose = endClip;

/* ---------- Spelling words the way they're sung ---------- */

let spelling = null; // while the list is open: { song, edits, picked: { key, said, buttons }, changed }
const canSpell = (s) => connected && s && !s.demo && s.lines && s.lines.length > 0;
const stretches = () => saved("stretch") !== "off";
function editsOf(s) {
  try { return JSON.parse(saved(`spell.${s.key}`)) || {}; } catch { return {}; }
}
/** The song's lines when they're sung: on the beat if that's wanted, and otherwise only tidied up. Words placed by hand in the Studio are where they belong. */
const timed = (s, beat) => (!beat ? s.lines : snaps(s) ? Beat.snap(s.lines, beat) : s.exact ? s.lines : Beat.tighten(s.lines, beat));
function sungLines(s, beat) {
  try { return Letters.pace(Trail.sing(timed(s, beat), { auto: stretches(), edits: s.demo ? {} : editsOf(s) }), s.demo ? "" : saved(`letters.${s.key}`)); } catch { return s.lines; }
}

function startSpelling() {
  if (!canSpell(song)) return;
  spelling = { song, edits: editsOf(song), picked: null, buttons: null, changed: false, lang: Trail.tongue(song.lines) };
  $("spell-title").textContent = `Spelling: ${song.title}`;
  $("spell-auto").checked = stretches();
  $("spell-note").textContent = "";
  $("spell-word").hidden = true;
  listWords();
  $("speller").showModal();
  // Open at the line being sung.
  const at = clock.now() + offset, now = song.lines.findLast((l) => l.start <= at);
  const row = now && [...$("spell-lines").children].find((li) => li.dataset.line === now.text);
  if (row) { row.scrollIntoView({ block: "center" }); row.querySelector("button").focus({ preventScroll: true }); }
}

// Builds the list the first time, and after that only changes what's written on it.
function listWords() {
  const { song: s, edits, buttons: had } = spelling, buttons = had || new Map(), seen = new Set(), picked = spelling.picked && spelling.picked.key, rows = [];
  for (const l of Trail.sing(s.lines, { auto: stretches(), edits })) {
    if (seen.has(l.text)) continue;
    seen.add(l.text);
    const li = had ? null : document.createElement("li");
    if (li) li.dataset.line = l.text;
    l.words.forEach((w, i) => {
      const key = Trail.keyOf(l, i), b = buttons.get(key) || document.createElement("button"), said = w.sung ?? w.text;
      if (b.textContent !== said) b.textContent = said;
      b.classList.toggle("mine", key in edits);
      if (had) return;
      buttons.set(key, b);
      b.type = "button";
      b.setAttribute("aria-pressed", key === picked);
      b.onclick = () => pickWord(key, w.text, b);
      if (key === picked) spelling.picked.button = b;
      li.append(b, ...(w.space ? [" "] : []));
    });
    rows.push(li);
  }
  if (had) return;
  spelling.buttons = buttons;
  $("spell-lines").replaceChildren(...rows);
}

function pickWord(key, said, button) {
  if (spelling.picked) spelling.picked.button.setAttribute("aria-pressed", false);
  spelling.picked = { key, said, button };
  button.setAttribute("aria-pressed", true);
  $("spell-word").hidden = false;
  $("spell-note").textContent = "";
  $("spell-text").value = button.textContent;
  $("spell-reset").disabled = !(key in spelling.edits);
  button.scrollIntoView({ block: "nearest" });
}

// `text` is the new spelling; null goes back to what it was.
function respell(text, typing) {
  const { song: s, edits, picked } = spelling;
  if (text === null) delete edits[picked.key]; else edits[picked.key] = text;
  spelling.changed = true;
  const saved = Object.keys(edits).length ? JSON.stringify(edits) : null;
  $("spell-note").textContent = store.set(`spell.${s.key}`, saved) ? "" : "This browser is out of room, so this will be lost when you close the page.";
  listWords();
  if (!typing) $("spell-text").value = picked.button.textContent;
  $("spell-reset").disabled = !(picked.key in edits);
}
const nudgeWord = (by) => respell(Trail.nudge($("spell-text").value.trim() || spelling.picked.said, spelling.picked.said, by, spelling.lang));

$("spell").onclick = startSpelling;
$("spell-more").onclick = () => nudgeWord(1);
$("spell-less").onclick = () => nudgeWord(-1);
$("spell-reset").onclick = () => respell(null);
$("spell-text").oninput = (e) => respell(e.target.value.replace(/\s+/g, " ").trim() || null, true);
$("spell-text").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); spelling.picked.button.focus(); } };
$("spell-auto").onchange = (e) => {
  store.set("stretch", e.target.checked ? null : "off");
  spelling.changed = true;
  listWords();
  if (spelling.picked) $("spell-text").value = spelling.picked.button.textContent;
};
$("spell-done").onclick = () => $("speller").close();
$("speller").onclose = () => {
  const { song: s, changed } = spelling;
  spelling = null;
  if (changed && song === s) stageSong(s);
};

/* ---------- Timing a song by tapping along ---------- */

const canTap = (s) => connected && s && !s.demo && ((s.lines && s.lines.length) || s.plain);
function offerTaps() {
  const one = canStudio(song); // it does all of these, but for lines nobody has timed yet
  $("tap").hidden = (one && !song.plain) || !canTap(song); $("spell").hidden = one || !canSpell(song); $("beat").hidden = one || !canBeat(song); $("feel").hidden = one || !canFeel(song); $("clip").hidden = one || !canClip(song);
  $("retime").hidden = !one; $("files").hidden = !desk || !connected;
  markSnap(); markLetters();
  offerTabs();
}
function offerTabs() { panel.offer(["look", ...(connected ? ["timing"] : []), ...(connected && !canStudio(song) ? ["words"] : []), ...(connected || !$("install").hidden || !$("forget").hidden ? ["more"] : [])]); }

function startTaps() {
  if (!canTap(song)) return;
  const lines = [...(song.lines || []), ...Tap.untimed(song.plain)];
  tapping = { song, lines, taps: Tap.create(lines), drawn: "", rows: {}, fingers: new Map() };
  $("tap-title").textContent = `Timing ${song.title}`;
  $("tap-remove").hidden = !song.own;
  tapEach(store.get("tap-each") === "line" ? "line" : "word");
  $("tapper").showModal();
  $("pad").focus();
}

function tapEach(what) {
  tapping.taps.each = what;
  tapping.drawn = "";
  store.set("tap-each", what);
  for (const b of $("tap-each").children) b.setAttribute("aria-pressed", b.value === what);
}

// Runs every frame in place of the show.
function followTaps() {
  const { taps, lines } = tapping, at = clock.now() + offset;
  if (clock.playing) { taps.settle(clock.run, clock.zero()); taps.follow(at); }
  const wait = taps.waiting(at) ? Math.ceil(taps.until(at)) : 0;
  const hint = !clock.playing ? "Paused. Press play in Spotify to carry on."
    : taps.over ? "That was the last line. Save it, or skip back in Spotify to redo a part."
    : wait ? `Next line in ${wait}`
    : taps.each === "line" ? "Tap as each line starts. Skip back in Spotify to redo a part."
    : "Tap each word as you hear it, and hold for long notes. Skip back in Spotify to redo a part.";
  if ($("tap-hint").textContent !== hint) $("tap-hint").textContent = hint;
  const sung = taps.singing(at), before = sung < taps.line ? sung : -1, line = lines[taps.line];
  tapWords("tap-now", before);
  tapWords("tap-line", taps.line);
  tapWords("tap-next", taps.line + 1);
  const state = `${taps.line} ${taps.word} ${taps.done}`;
  if (tapping.drawn === state) return;
  tapping.drawn = state;
  $("tap-line").classList.toggle("long", !!line && line.text.length > 34);
  $("tap-count").textContent = `${taps.done} of ${lines.length} lines tapped`;
  $("tap-back").disabled = $("tap-save").disabled = !taps.done;
  $("tap-cancel").textContent = taps.done ? "Discard" : "Close";
}

// Line `k` in `where`, with the word being sung lit up and an outline around the one to tap next.
function tapWords(where, k) {
  const { taps, lines, rows } = tapping, line = lines[k], at = clock.now() + offset, { word, on } = line ? taps.lit(k, at) : {}, mine = k === taps.line;
  const state = `${k} ${word} ${on} ${mine && taps.word}`, row = rows[where] || (rows[where] = {});
  if (row.state === state) return;
  if (row.k !== k) {
    row.spans = line ? line.words.map((w) => { const span = document.createElement("span"); span.textContent = w.text; return span; }) : [];
    $(where).replaceChildren(...row.spans.flatMap((span, n) => (line.words[n].space ? [span, " "] : [span])));
  }
  Object.assign(row, { k, state });
  row.spans.forEach((span, n) => { span.className = [mine && n === taps.word && "due", (n <= word || (mine && n < taps.word)) && "said", on && n === word && "sung"].filter(Boolean).join(" "); });
}

// When it happened, not when we got round to it.
const songTime = (e) => clock.now() + offset - Math.max(0, performance.now() - e.timeStamp) / 1000;
function tapDown(e, finger) {
  e.preventDefault();
  if (!tapping || !clock.playing || tapping.fingers.has(finger)) return;
  const at = songTime(e);
  tapping.taps.settle(clock.run, clock.zero());
  tapping.taps.follow(at);
  tapping.fingers.set(finger, tapping.taps.press(at));
}
function tapUp(e, finger) {
  if (!tapping || !tapping.fingers.has(finger)) return;
  tapping.taps.release(tapping.fingers.get(finger), songTime(e));
  tapping.fingers.delete(finger);
}

function endTaps(keep) {
  const { song: s, taps } = tapping;
  if (song === s && clock.playing) taps.settle(clock.run, clock.zero());
  tapping = null;
  $("tapper").close();
  if (!keep || !taps.done) return;
  let lines = [];
  try { lines = taps.result(); } catch {}
  // Never put something broken over a timing that worked.
  if (!lines.length || !lines.every((l) => l.words.every((w) => Number.isFinite(w.start) && Number.isFinite(w.end)))) return tell(s, "Those taps couldn't be saved. What you had before is untouched.");
  const text = Tap.pack(lines, taps.rest(), s.exact);
  Object.assign(s, { lines, plain: taps.rest().join("\n"), own: true, listened: false });
  if (song === s) searches++;
  const note = store.set(`taps.${s.key}`, text) ? `Saved your timing for ${s.title}` : "This browser is out of room, so your timing will be lost when you close the page.";
  if (song === s) { stageSong(s); offerTaps(); }
  tell(s, note);
}

// A passing note about `s`. If that song just ended, let the next one say its piece first.
function tell(s, note) {
  setTimeout(() => {
    if (song !== s && $("status").textContent) return;
    say(note);
    setTimeout(() => { if ($("status").textContent === note) say(""); }, 5000);
  }, 400);
}

$("tap").onclick = startTaps;
$("tap-save").onclick = () => endTaps(true);
$("tap-cancel").onclick = () => endTaps(false);
$("tap-back").onclick = () => { tapping.taps.back(); $("pad").focus(); };
$("tap-each").onclick = (e) => { if (e.target.value) { tapEach(e.target.value); $("pad").focus(); } };
$("tap-remove").onclick = () => {
  const s = tapping.song;
  store.set(`taps.${s.key}`, null);
  endTaps(false);
  fetchLyrics(s);
};
// Escape closes it, unless that would throw taps away.
$("tapper").oncancel = (e) => { e.preventDefault(); if (tapping && !tapping.taps.done) endTaps(false); };
const lift = (e, finger) => { tapUp(e, finger); if (beating) beating.fingers.delete(finger); };
for (const [dialog, pad, down] of [["tapper", "pad", tapDown], ["beater", "beat-pad", beatTap]]) {
  $(pad).onpointerdown = (e) => { $(pad).focus(); down(e, e.pointerId); };
  $(dialog).onkeydown = (e) => {
    const key = e.key.toLowerCase();
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) { if (key === " " && e.target === $(pad)) e.preventDefault(); return; }
    if (key === "f" || key === "j" || (key === " " && e.target.tagName !== "BUTTON")) down(e, key);
  };
}
for (const type of ["pointerup", "pointercancel"]) addEventListener(type, (e) => lift(e, e.pointerId));
addEventListener("keyup", (e) => lift(e, e.key.toLowerCase()));

/* ---------- Timing that was heard in the listener's own files ---------- */

function showHeard(news = "") {
  const n = Heard.list(store).length;
  $("hear-state").textContent = news || (n ? `${n} ${n === 1 ? "song is" : "songs are"} loaded.` : "");
  $("hear-forget").hidden = !n;
}
$("files").onclick = () => { showHeard(); $("hearer").showModal(); };
$("hear-close").onclick = () => $("hearer").close();
$("hear-load").onclick = () => $("hear-file").click();
$("hear-file").onchange = async () => {
  const input = $("hear-file"), file = input.files[0];
  if (!file) return;
  let songs = null;
  try { songs = Heard.read(await file.text()); } catch {}
  input.value = ""; // so the same file can be loaded again once it has grown
  if (!songs || !songs.length) return showHeard(songs ? "There are no songs in that file yet." : "That isn't the helper's file. Look for Big lyrics timing in the folder you gave it.");
  const { kept, lost } = Heard.keep(store, songs), s = song, here = s && !s.demo && Heard.find(store, s);
  const loaded = kept ? `${kept} ${kept === 1 ? "song" : "songs"} loaded.` : "Nothing was loaded.";
  const room = lost ? ` This browser has no room for ${kept ? `${lost} more` : lost === 1 ? "it" : `those ${lost} songs`}.` : "";
  showHeard(loaded + room + (!here ? "" : s.own ? ` ${s.title} is one of them, but the timing you made yourself wins. To use this one, ${canStudio(s) ? "open the Studio and press Original timing" : "open Tap timing and remove yours"}.` : ` You're hearing one now: ${s.title}.`));
  if (here) useHeard(s);
};
$("hear-forget").onclick = () => {
  if (!confirm("Forget the timing from your files? Timing you made yourself stays.")) return;
  Heard.forget(store);
  showHeard();
  const s = song;
  if (!s || (!s.listened && s.pulse !== "file")) return;
  if (!s.listened) return void fetchLyrics(s);
  // Off the screen at once: the library may have nothing to put in their place, or be out of reach.
  Object.assign(s, { lines: [], plain: "", listened: false, late: 0, exact: false });
  ownPulse(s);
  if (!applyMood(s)) stageSong(s);
  offerTaps();
  fetchLyrics(s);
};

/* Songs dropped on the window. The listening itself is in `listener.js`. */

let unheard = null; // a song whose new timing waits until nobody is working on the old one
/** Puts what was just heard of `s` on screen, now or as soon as they're done. */
function useHeard(s) {
  unheard = null;
  if (song !== s) return;
  if (studio || tapping || beating) unheard = s; else fetchLyrics(s);
}
addEventListener("close", () => { if (unheard) useHeard(unheard); }, true);

const ears = Drop.create({
  playing: () => (song && !song.demo ? song : null),
  async decode(buffer) {
    // Everything comes out at the rate asked for here, whatever the file's own. It's `SUNG` in `ear.js`, which only the worker loads.
    const got = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(buffer), left = got.getChannelData(0);
    return { left, right: got.numberOfChannels > 1 ? got.getChannelData(1) : left, length: got.duration };
  },
  async words(who) {
    const s = who.playing ? who : { ...who, key: `file/${L.fold(who.title)}/${L.fold(who.artists[0])}/${Math.round(who.duration)}` };
    const { lines, plain, note } = await lyricsFor(s).catch(() => { throw new Drop.Skip("the lyrics library can't be reached. Try again later"); });
    if (lines.length) return lines.map(({ text, start }) => ({ text, start }));
    const rows = (plain || "").split("\n").map((t) => t.trim()).filter((t) => t && !/^\[[^\]]*\]$/.test(t));
    if (!rows.length) throw new Drop.Skip(note === "Instrumental" ? "it's listed as an instrumental" : "nobody has written down its lyrics yet");
    return rows.map((text) => ({ text, start: null }));
  },
  hire: () => new Worker("listener.js"),
  keep(heard) {
    const fits = Heard.keep(store, [heard]).kept > 0, s = song;
    if (fits && $("hearer").open) showHeard();
    if (fits && s && !s.demo && Heard.find(store, s) && L.sameTitle({ trackName: heard.title, artistName: heard.artists.join(", ") }, s)) useHeard(s);
    return fits;
  },
  tell: tellEars,
});

const MB = (n) => Math.round(n / 1e6);
let earsGone = 0;
function tellEars({ stage, title, part, done, total, gpu, left, kept, missed }) {
  const box = $("ears"), over = document.querySelector("dialog[open]") || document.body, more = left ? ` ${left} more after it.` : "";
  // A dialog covers the rest of the page, so this goes inside.
  if (box.parentNode !== over) over.append(box);
  clearTimeout(earsGone);
  box.hidden = false;
  let line, how = null;
  if (kept) {
    const one = kept.length === 1 && kept[0].title, mine = kept.length && song && !song.demo && Heard.find(store, song) && kept.some((w) => L.sameTitle({ trackName: w.title, artistName: w.artists.join(", ") }, song));
    line = kept.length ? `${one || `${kept.length} songs`} ${one ? "is" : "are"} timed.` : "";
    if (mine) line += song.own ? ` The timing you made yourself stays in use${canStudio(song) ? " until you press Original timing in the Studio" : ""}.` : one ? "" : ` That includes the one playing, ${song.title}.`;
    if (missed.length) line += `${line ? " " : ""}${missed.length > 3 ? `${missed.length} couldn't be: ${missed.slice(0, 3).map((m) => m.title).join(", ")} and ${missed.length - 3} more. The first one: ${missed[0].why}.` : missed.map((m) => `${m.title} couldn't be timed: ${m.why}.`).join(" ")}`;
    if (!missed.length) earsGone = setTimeout(() => { box.hidden = true; }, 8000);
  } else if (stage === "fetching") { line = `Downloading what it listens with, once: ${MB(done)} of ${MB(total)} MB`; how = done / total; }
  else if (stage === "waking") line = "Getting ready to listen";
  else if (stage === "listening") { line = `Listening to ${title}: ${Math.floor(part * 100)}%.${gpu ? "" : " There's no graphics card to use, so this takes a while."}${more}`; how = part; }
  else line = `Opening ${title}`;
  if ($("ears-line").textContent !== line) $("ears-line").textContent = line;
  $("ears-part").hidden = how === null; $("ears-part").firstElementChild.style.transform = `scaleX(${how || 0})`;
  $("ears-stop").textContent = kept ? "Close" : "Stop";
}
$("ears-stop").onclick = () => { if (ears.busy) ears.stop(); $("ears").hidden = true; };
// It may be inside a dialog that closes.
addEventListener("close", () => { if (!$("ears").hidden && $("ears").parentNode !== document.body) document.body.append($("ears")); }, true);

function timeFiles(files) {
  if (!files.length) { if (!ears.busy) tellEars({ kept: [], missed: [{ title: "That", why: "it isn't a song file" }] }); return; }
  // Ask the browser not to clear out the big download when it runs short.
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  ears.add(files);
}
$("hear-pick").onclick = () => $("hear-songs").click();
$("hear-songs").onchange = () => { const files = [...$("hear-songs").files]; $("hear-songs").value = ""; $("hearer").close(); timeFiles(files); };
function catchDrops() {
  const carries = (e) => e.dataTransfer && [...e.dataTransfer.types].includes("Files"); let since = 0;
  const show = (on) => { $("catch").hidden = !on; if (on) (document.querySelector("dialog[open]") || document.body).append($("catch")); };
  // A drag can end elsewhere without a word, but while it's here this one never stops. Held still, it comes about twice a second.
  addEventListener("dragover", (e) => { if (!carries(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; clearTimeout(since); since = setTimeout(() => show(false), 1000); if ($("catch").hidden) show(true); });
  addEventListener("dragleave", (e) => { if (!e.relatedTarget) show(false); });
  addEventListener("drop", (e) => { if (!carries(e)) return; e.preventDefault(); clearTimeout(since); show(false); Drop.gather(e.dataTransfer).then(timeFiles); });
}

/* ---------- The Studio: the whole song on a timeline, on a computer ---------- */

const canStudio = (s) => desk && canSpell(s) && s.lines.some((l) => l.words.length);

/** Everything there is to set for `s`, as the Studio keeps it. */
function settings(s, lines) {
  const drawn = Shape.unpack(store.get(`energy.${s.key}`));
  return { lines, energy: drawn ? drawn.dots : [], beat: store.get(`beat.${s.key}`), spell: editsOf(s), letters: store.get(`letters.${s.key}`) || "",
    genre: store.get(choiceKey(s)) || "", vibe: store.get(`vibe.${s.key}`) || "", offset, stretch: stretches(), ear: null };
}
/**
 * Tapping a beat also tells us how far behind the clock is. `ear` is that, { run, by }, as a setting like any other so it
 * can be taken back. It only holds for the stretch of playing it was tapped in.
 */
function setEar(ear) {
  const mine = studio.ear && studio.ear.run === clock.run ? studio.ear : (studio.ear = { run: clock.run, by: 0, pin: clock.pin });
  const by = ear && ear.run === clock.run ? ear.by : 0;
  if (by === mine.by) return;
  if (by) clock.shift(by - mine.by); else clock.unshift(mine.by, mine.pin);
  mine.by = by;
}
/** What of it has changed, the way it's kept. Words and sync are kept their own way. */
function draftOf(s, now, first) {
  const draft = {}, put = (what, key, value) => { if (now[what] !== first[what]) draft[key] = value; };
  put("energy", `energy.${s.key}`, now.energy.some((e) => e != null) ? Shape.sketch(now.energy).pack() : null);
  put("beat", `beat.${s.key}`, now.beat);
  put("spell", `spell.${s.key}`, Object.keys(now.spell).length ? JSON.stringify(now.spell) : null);
  put("letters", `letters.${s.key}`, now.letters || null);
  put("genre", choiceKey(s), now.genre || null);
  put("vibe", `vibe.${s.key}`, now.vibe || null);
  put("stretch", "stretch", now.stretch ? null : "off");
  return draft;
}

const bench = Studio.create(document, {
  change(state) {
    const mine = studio, { song: s, had } = mine, { first } = bench, dressed = state.genre === first.genre && state.vibe === first.vibe;
    mine.draft = draftOf(s, state, first);
    Object.assign(s, had, state.lines !== first.lines && { lines: state.lines, exact: true }, !dressed && { kept: undefined, tried: undefined });
    showOffset(state.offset);
    setEar(state.ear);
    $("studio-stretch").checked = state.stretch;
    // Planning the show again takes a moment, so it waits for a lull, though not for long.
    const now = performance.now();
    clearTimeout(mine.restage);
    mine.since = mine.since || now;
    mine.restage = setTimeout(() => { if (studio === mine) restudio(); }, now - mine.since > 350 ? 0 : 120);
  },
  beat: () => beatOf(studio.song),
  sung: (state) => Trail.sing(state.lines, { auto: state.stretch, edits: state.spell }),
  toggle: () => steer(null, !clock.playing),
  go: (t) => steer(t - offset, true),
  shift: () => offset,
  at: songTime,
  run: () => clock.run,
  zero: () => clock.zero(),
  tapBeat: {
    start() { studio.taps = tapsFor(studio.song); weigh(studio.taps); },
    press(e, finger) { const b = studio.taps; if (tapInto(b, e, finger)) weigh(b); return tapped(b); },
    release(finger) { studio.taps.fingers.delete(finger); },
    undo() {
      const b = studio.taps, last = b.rounds[b.rounds.length - 1];
      if (last) { last.taps.pop(); last.stamps.pop(); if (!last.taps.length) b.rounds.pop(); weigh(b); }
      return tapped(b);
    },
    hint: () => beatHint(studio.taps),
    short: () => shortOf(studio.taps),
    end(leaving) {
      const b = studio.taps, made = beatMade(b, leaving);
      studio.taps = null;
      if (!made) return b.rounds.length ? { why: b.found.why && b.found.why !== "few" ? beatHint(b) : `That's too few taps to go on. It takes ${Beat.ENOUGH} in a row.` } : {};
      const { ear } = bench.state, had = ear && ear.run === clock.run ? ear.by : 0;
      return { beat: made.text, ...(made.here && { ear: { run: clock.run, by: had + made.nudge } }) };
    },
  },
  untimed: () => Boolean(studio.song.plain),
  beatButton(state) {
    const kept = Beat.unpack(state.beat);
    return state.beat === "off" ? "Turn on" : kept ? (kept.rounds.length ? "Clear taps" : "Put back") : studio.song.heard ? "Turn off" : "";
  },
  noBeat: (state) => (state.beat ? null : "off"),
  cuts: () => show.shots.map((s) => s.from),
  film(span) { clearTimeout(studio.restage); restudio(); startClip(span); },
  fold: (names) => store.set("folded", names.length ? names.join(" ") : null),
  each: (what) => store.set("tap-each", what),
  leave: (keep) => endStudio(keep),
  allow() { if (bench.changed && !confirm("Save your changes and go to Spotify to sign in?")) return; endStudio(true); login(store.get("client")); },
  original() {
    const s = studio.song;
    if (!confirm("Go back to the timing this song came with? Yours will be deleted.")) return;
    endStudio(true, { words: false });
    store.set(`taps.${s.key}`, null);
    fetchLyrics(s);
  },
  full: () => $("full").click(),
});
/** Why these taps can't be saved as a beat, if they can't. */
const shortOf = (b) => (!b.rounds.length || beatMade(b) ? "" : b.found.why && b.found.why !== "few" ? beatHint(b) : `That's too few taps to save. Keep going until you have ${Beat.ENOUGH} in a row, or discard them.`);
const tapped = (b) => ({ taps: b.rounds.flatMap((r) => r.taps), found: !b.found.why && goodRounds(b).length ? b.found : null });

/** Put the song on stage the way the Studio has it now. */
function restudio() {
  const s = studio.song;
  studio.since = 0;
  if (!applyMood(s)) stageSong(s);
  bench.allow({ energy: canFeel(s) });
}
beside.genre.onchange = () => bench.put({ genre: beside.genre.value });
beside.vibe.onchange = () => bench.put({ vibe: beside.vibe.value });
beside.letters.onchange = () => bench.put({ letters: beside.letters.value });
$("studio-stretch").onchange = (e) => bench.put({ stretch: e.target.checked });
$("studio-earlier").onclick = () => bench.put({ offset: tenths(offset + 0.1) }, "offset");
$("studio-later").onclick = () => bench.put({ offset: tenths(offset - 0.1) }, "offset");

const makeRoom = () => { if (studio) { panel.shelve(bench.size); bench.redraw(); } };
const roomy = new ResizeObserver(makeRoom);
roomy.observe($("studio-bench")); roomy.observe($("studio-side"));

/** `row`: which one to begin in, if it isn't the words. */
function startStudio(row) {
  if (!canStudio(song) || asking()) return;
  const s = song, lines = timed(s, beatOf(s)).filter((l) => l.words.length), state = settings(s, lines);
  panel.show(false);
  studio = { song: s, had: { lines: s.lines, exact: s.exact, kept: s.kept, tried: s.tried }, draft: {}, taps: null, ear: null, restage: 0, since: 0 };
  document.body.classList.add("studio");
  for (const [id, { label }] of beside.genre.chips) if (id) { const { family, size } = Show.sign(id); label.style.fontFamily = family; label.style.fontSize = `${size}em`; }
  $("studio-stretch").checked = state.stretch;
  bench.open({ title: s.title, state, length: s.duration, chorus: L.findChorus(lines), can: { steer: steers(), energy: canFeel(s), clip: canClip(s) }, own: s.own, at: clock.now() + offset, row,
    guess: Shape.read(lines, s.duration, s.facts ? s.facts.energy : null), folds: (store.get("folded") || "").split(" "), each: store.get("tap-each") === "line" ? "line" : "word", clip: Number(store.get("clip")) || 15, lang: Trail.tongue(lines) });
  panel.shelve(bench.size);
}

/** `leaving`: another song is taking over, and the clock is already on it. `words`: false to leave how they were timed out of it. */
function endStudio(keep, { leaving = false, words = true } = {}) {
  if (keep) bench.finish(leaving);
  const { song: s, had } = studio, { state, first } = bench, { lines } = state, draft = keep ? draftOf(s, state, first) : {};
  const timed = keep && words && lines !== first.lines && lines.every((l) => l.words.every((w) => Number.isFinite(w.start) && Number.isFinite(w.end)));
  if (!keep) setEar(null);
  clearTimeout(studio.restage);
  bench.close();
  document.body.classList.remove("studio");
  panel.shelve({ down: 0, side: 0 });
  studio = null;
  Object.assign(s, had);
  if (keep && state.offset !== first.offset) setOffset(state.offset); else showOffset(first.offset);
  let fits = true;
  for (const [key, value] of Object.entries(draft)) fits = store.set(key, value) && fits;
  if (state.genre !== first.genre || state.vibe !== first.vibe) {
    if (keep) undress(s);
    if (keep && state.vibe !== first.vibe && state.vibe && state.vibe !== "none") { Mind.correct(taste, s.artistKey, s.guess, state.vibe); keepTaste(); }
  }
  if (timed) {
    Object.assign(s, { lines, own: true, listened: false, exact: true });
    if (song === s) searches++;
    // Words that were on the beat are there already, and the ones that aren't were put where they are on purpose.
    if (store.get(`snap.${s.key}`) === "on") store.set(`snap.${s.key}`, null);
    fits = store.set(`taps.${s.key}`, Tap.pack(lines, (s.plain || "").split("\n").filter(Boolean), true)) && fits;
  }
  if (song === s && !leaving) { if (!applyMood(s)) stageSong(s); offerTaps(); }
  if (timed || Object.keys(draft).length) tell(s, fits ? `Saved your changes to ${s.title}` : "This browser is out of room, so your changes will be lost when you close the page.");
}
// Closing the window in the middle of it doesn't throw the work away.
addEventListener("pagehide", () => { if (studio && bench.changed) endStudio(true); });

$("retime").onclick = () => startStudio();

/* ---------- Buttons and keys ---------- */

$("connect").onclick = () => {
  const served = location.protocol !== "file:";
  $("setup-form").hidden = !served;
  $("needs-server").hidden = served;
  $("redirect").textContent = redirectUri();
  $("client-id").value = store.get("client") || "";
  $("client-error").textContent = "";
  $("setup").showModal();
};
$("cancel").onclick = $("close-server").onclick = () => $("setup").close();
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(redirectUri());
    $("copy").textContent = "Copied";
  } catch {
    getSelection().selectAllChildren($("redirect"));
    $("copy").textContent = "Selected";
  }
  setTimeout(() => ($("copy").textContent = "Copy"), 1500);
};
$("setup-form").onsubmit = (e) => {
  e.preventDefault();
  const id = $("client-id").value.trim();
  if (/^[0-9a-f]{32}$/i.test(id)) return void login(id);
  $("client-error").textContent = "A client ID is 32 letters and numbers. Copy it from the app's page in the dashboard.";
  $("client-id").focus();
};
$("disconnect").onclick = () => disconnect();
$("earlier").onclick = () => setOffset(offset + 0.1);
$("later").onclick = () => setOffset(offset - 0.1);
$("remix").onclick = remix;
$("forget").onclick = () => {
  if (!confirm("Forget what you like? Songs you've already heard keep their looks.")) return;
  taste = Mind.open(null);
  keepTaste();
  if (song) { applyMood(song); stageSong(song); }
  say("Forgotten. It's back to guessing.");
};
$("forget").hidden = !taste.times;
picker.onchange = () => {
  if (!song) return;
  store.set(choiceKey(song), picker.value || null);
  undress(song);
  applyMood(song);
};
// How a song feels is about the song, so it isn't remembered for the whole artist.
vibePicker.onchange = () => {
  if (!song) return;
  store.set(`vibe.${song.key}`, vibePicker.value || null);
  undress(song);
  if (vibePicker.value && vibePicker.value !== "none") { Mind.correct(taste, song.artistKey, song.guess, vibePicker.value); keepTaste(); }
  applyMood(song);
};
// It goes past what's safe for people with photosensitive epilepsy. So a stranger watching the demo never gets it unasked;
// it's on for whoever has signed in to their own Spotify, until they turn it off.
const flashes = () => (store.get("flash") === null ? Boolean(store.get("refresh")) : store.get("flash") === "1");
const showFlash = () => { $("flash").setAttribute("aria-pressed", flashes()); show.setBold(flashes()); };
$("flash").onclick = () => {
  const on = !flashes();
  store.set("flash", on ? "1" : "0");
  showFlash();
  say(on ? "Choruses now flash hard. Turn it off if anyone watching is sensitive to flashing lights." : "Flashing is back to gentle.");
};

/* ---------- Installing ---------- */

const installed = matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches || navigator.standalone === true;
const desk = Desk.is((q) => matchMedia(q), navigator.userAgent);
// iPads introduce themselves as Macs, but Macs don't have touchscreens.
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/** Installing comes before connecting, since the installed app has its own sign-in. So until you're connected it's on the strip too. */
function offerInstall(yes) { $("install").hidden = !yes; $("install-first").hidden = !yes || (connected && !desk); offerTabs(); }
let offer = null; // the browser's own install prompt, where there is one
const byHand = apple || desk; // no offer needed: the steps can be shown instead
offerInstall(!installed && byHand);
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  offer = e;
  offerInstall(!installed);
});
addEventListener("appinstalled", () => offerInstall(false));
$("install").onclick = $("install-first").onclick = () => {
  if (!offer) return $("install-help").showModal();
  // Each offer works once; the browser sends another if it's turned down.
  offer.prompt();
  offer = null;
  offerInstall(byHand);
};
$("close-install").onclick = () => $("install-help").close();

/* ---------- Full screen ---------- */

// On a computer the shortcuts are written on the buttons, and everything is a size up on a big monitor.
document.documentElement.classList.toggle("desk", desk);
$("full").classList.toggle("primary", desk && installed);
const curtain = Desk.curtain({ page: document, stage: $("stage"), app: desk && installed, busy: () => panel.open || asking(),
  onchange: (full) => { if (!desk) return; $("full").textContent = full ? "Exit full screen" : "Full screen"; $("full").classList.remove("primary"); } });
$("full").hidden = !document.fullscreenEnabled;
$("full").onclick = curtain.toggle;
if (desk) {
  $("install-title").textContent = "Put it on your desktop";
  $("install-help").querySelectorAll("li p").forEach((p, i) => { p.textContent = Desk.steps(navigator.userAgent)[i]; });
  $("install-where").textContent = "Put Big lyrics on your desktop. It opens in its own window.";
  catchDrops();
}

// Only on the real site: on 127.0.0.1 it would linger and haunt whatever else uses that port.
if (location.protocol === "https:") navigator.serviceWorker?.register("sw.js").catch(() => {});

const asking = () => document.querySelector("dialog[open]") !== null;

addEventListener("keydown", (e) => {
  if (asking() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "f" || e.key === "F") $("full").click();
  if (e.key === "a" || e.key === "A") $("toggle").click();
  if (e.key === "Escape") panel.show(false);
  if (e.key === "r" || e.key === "R") remix();
  if (e.key === "t" || e.key === "T") startStudio();
  if (e.key === "b" || e.key === "B") (canStudio(song) ? startStudio("beat") : startBeat());
  if (e.key === "e" || e.key === "E") (canStudio(song) && canFeel(song) ? startStudio("energy") : startFeel());
  if (e.key === "c" || e.key === "C") (canStudio(song) && canClip(song) ? startStudio("clip") : startClip());
  if (e.key === "s" || e.key === "S") $("snap").click();
  if (e.key === "[") $("later").click();
  if (e.key === "]") $("earlier").click();
});

let idle;
function stir() {
  document.body.classList.remove("idle");
  clearTimeout(idle);
  idle = setTimeout(() => { if (connected && !asking() && !panel.open) document.body.classList.add("idle"); }, 3000);
}
for (const type of ["pointermove", "pointerdown", "keydown"]) addEventListener(type, stir);

// Keep the screen on while connected.
let awake = null;
// A monitor left on a paused song may go dark after five minutes. Phones have always stayed on, and still do.
const drowsy = Desk.drowsy();
let resting = false;
setInterval(() => { if (!desk || !connected) return; const rest = drowsy(clock.playing, performance.now() / 1000); if (rest !== resting) { resting = rest; if (rest) letSleep(); else stayAwake(); } }, 5000);
async function stayAwake() {
  if (!connected || resting || document.hidden || !navigator.wakeLock || (awake && !awake.released)) return;
  try {
    const hold = await navigator.wakeLock.request("screen");
    if (connected && (!awake || awake.released)) awake = hold; else hold.release().catch(() => {});
  } catch {}
}
function letSleep() {
  if (awake) awake.release().catch(() => {});
  awake = null;
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) { poll(); stayAwake(); } });

/* ---------- Start ---------- */

async function start() {
  // Spotify refuses "localhost" as a redirect address, but accepts the same machine by number.
  if (location.hostname === "localhost") return location.replace(location.href.replace("//localhost", "//127.0.0.1"));
  setOffset(offset);
  addEventListener("resize", () => { fitShow(); show.resize(); panel.place(); bench.redraw(); });
  calm.addEventListener("change", () => show.setCalm(calm.matches));
  show.setCalm(calm.matches);
  showFlash();

  const back = new URLSearchParams(location.search);
  let note = "";
  if (back.has("code") || back.has("error")) {
    history.replaceState(null, "", location.pathname);
    const expected = store.get("state"), verifier = store.get("verifier");
    store.set("state", null);
    store.set("verifier", null);
    if (back.has("error")) note = back.get("error") === "access_denied" ? "Spotify wasn't connected." : "Spotify couldn't sign you in. Check the client ID and redirect URI.";
    else if (!expected || back.get("state") !== expected) note = "That sign-in link expired. Connect again.";
    else {
      try {
        await token({ grant_type: "authorization_code", code: back.get("code"), redirect_uri: redirectUri(), code_verifier: verifier });
      } catch { note = "Spotify couldn't finish signing you in. Connect again."; }
    }
  }
  if (store.get("refresh") && !note) { connect(); stayAwake(); } else playDemo(note);
  stir();
  fitShow();
  show.resize();
  panel.place();
  offerTabs();
  requestAnimationFrame(frame);
}
start();
