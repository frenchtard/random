// Songs dropped on the window: what each file says it is, which song that makes it, and one after another to the listener.
(function (root) {
  "use strict";

  const node = typeof module !== "undefined" && module.exports;
  const L = node ? require("./lyrics.js") : root.Lyrics;
  const SONGS = /\.(mp3|m4a|mp4|aac|flac|ogg|oga|opus|wav|wma|aiff?|webm)$/i, LONGEST = 15 * 60, HEAVIEST = 600e6;
  const ANY = 3; // further apart than this in length and they're different recordings, as in `heard.js`

  /** Why a song was passed over, in words for the listener. */
  class Skip extends Error {}

  /* ---------- What a file says about itself ---------- */

  const text = (b, kind = "utf-8") => new TextDecoder(kind).decode(b);
  const clean = (s) => s.replace(/\0[\s\S]*$/, "").trim();
  const ascii = (b, at, n) => String.fromCharCode(...b.subarray(at, at + n));
  const big = (b, at, n = 4) => { let x = 0; for (let i = 0; i < n; i++) x = x * 256 + b[at + i]; return x; };
  const safe = (b, at) => (b[at] << 21) | (b[at + 1] << 14) | (b[at + 2] << 7) | b[at + 3];

  function id3(b) {
    const v = b[3], end = Math.min(b.length, 10 + safe(b, 6)), old = v === 2, out = {}, names = old ? { TT2: "title", TP1: "artist", TAL: "album" } : { TIT2: "title", TPE1: "artist", TALB: "album" };
    let at = 10;
    if (b[5] & 0x40 && !old) at += v === 4 ? safe(b, 10) : 4 + big(b, 10);
    while (at + (old ? 6 : 10) < end && b[at]) {
      const name = ascii(b, at, old ? 3 : 4), size = old ? big(b, at + 3, 3) : v === 4 ? safe(b, at + 4) : big(b, at + 4), from = at + (old ? 6 : 10);
      if (size > 1 && names[name]) {
        let x = b.subarray(from + 1, Math.min(end, from + size));
        if (b[from] === 1 && x[0] === 0xfe) out[names[name]] = text(x, "utf-16be"); else out[names[name]] = text(x, ["windows-1252", "utf-16le", "utf-16be", "utf-8"][b[from]] || "utf-8");
        // Version 2.4 puts a zero between several artists.
        out[names[name]] = names[name] === "artist" ? out.artist.split("\0").map((s) => s.trim()).filter(Boolean).join("; ") : clean(out[names[name]]);
      }
      at = from + size;
    }
    return out;
  }
  function vorbis(b, at) {
    const little = (i) => b[i] + b[i + 1] * 256 + b[i + 2] * 65536 + b[i + 3] * 16777216, out = {}, artists = [];
    at += 4 + little(at); let n = little(at); at += 4;
    for (; n > 0 && at + 4 <= b.length; n--) {
      const size = little(at); if (at + 4 + size > b.length) break;
      const [, k, x] = /^([^=]{1,40})=([\s\S]*)$/.exec(size < 5000 ? text(b.subarray(at + 4, at + 4 + size)) : "") || [];
      if (k && /^artist$/i.test(k)) artists.push(x.trim()); else if (k && /^(title|album)$/i.test(k)) out[k.toLowerCase()] = x.trim();
      at += 4 + size;
    }
    return { ...out, artist: artists.join("; ") };
  }
  function mp4(b, from, end, out = {}) {
    for (let at = from; at + 8 <= end; ) {
      let size = big(b, at), head = 8; const name = ascii(b, at + 4, 4);
      if (size === 1) { size = big(b, at + 8, 8); head = 16; } else if (!size) size = end - at;
      if (size < head) break;
      const to = Math.min(end, at + size), key = { "\xa9nam": "title", "\xa9ART": "artist", "\xa9alb": "album" }[name];
      if (["moov", "udta", "ilst"].includes(name)) mp4(b, at + head, to, out); else if (name === "meta") mp4(b, at + head + 4, to, out);
      else if (key) out[key] = clean(text(b.subarray(at + head + 16, to)));
      at += size;
    }
    return out;
  }
  function find(b, what, until) { const w = [...what].map((c) => c.charCodeAt(0)); for (let i = 0; i < until - w.length; i++) if (b[i] === w[0] && w.every((c, j) => b[i + j] === c)) return i; return -1; }

  /** -> { title, artists, album }, as far as the file tells. Nothing in it can be relied on. */
  function read(buffer) {
    const b = new Uint8Array(buffer); let got = {};
    try {
      if (ascii(b, 0, 3) === "ID3") got = id3(b);
      else if (ascii(b, 0, 4) === "fLaC") { for (let at = 4, last = false; !last && at + 4 < b.length; at += 4 + big(b, at + 1, 3)) { last = b[at] > 127; if ((b[at] & 127) === 4) got = vorbis(b, at + 4); } }
      else if (ascii(b, 0, 4) === "OggS") { const near = Math.min(b.length, 1e5), o = find(b, "OpusTags", near), v = find(b, "\x03vorbis", near); if (o >= 0) got = vorbis(b, o + 8); else if (v >= 0) got = vorbis(b, v + 7); }
      else if (ascii(b, 4, 4) === "ftyp") got = mp4(b, 0, b.length);
      if (!got.title && b.length > 128 && ascii(b, b.length - 128, 3) === "TAG") { const at = b.length - 125, x = (i) => clean(text(b.subarray(at + i, at + i + 30), "windows-1252")); got = { title: x(0), artist: x(30), album: x(60) }; }
    } catch {}
    return { title: got.title || "", artists: people(got.artist), album: got.album || "" };
  }
  const people = (s) => (s || "").split(/\s*(?:,|;|\/|\bfeat\.?\s|\bft\.?\s)\s*/i).map((a) => a.trim()).filter(Boolean);

  const long = (s) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;
  // What shops, sites and rips like to put after a title.
  const NOISE = /\s*(?:[([][^)\]]*\b(?:official|audio|video|lyrics?|visuali[sz]er|explicit|hd|hq|4k)\b[^)\]]*[)\]]|\b(?:official (?:audio|video)|\d{3} ?kbps|320|spotisaver|spotidown(?:loader)?)\b[\s.]*)$/i;
  function tidy(title) { for (let was = title; ; was = title) { title = title.replace(NOISE, "").trim(); if (!title) return was; if (title === was) return title; } }
  const COUNT = /^(?:\d{1,3}\s*[.\-\u2013)]\s*|0\d\s+)(?=\S)/; // where it came on the album
  const KIND = "radio|single|album|extended|original|club|clean|explicit|acoustic|live|demo|studio|instrumental|stereo|mono|deluxe|short|long|full|video|film|movie|tv|uk|us|alternate|alternative";
  /** What only ever says which edition a song is. */
  const EDITION = new RegExp(`^(?:(?:\\d{4} )?(?:digital(?:ly)? )?remaster(?:ed)?(?: version)?(?: \\d{4})?|(?:(?:${KIND}) )+(?:edit|version|mix|cut)(?: \\d{4})?)$`, "i");
  /** What may say that, or may be the song: there are songs called "Stereo". */
  const MAYBE = /^(?:live|acoustic|stereo|mono|demo|deluxe|live (?:at|in|from|on) .*)$/i;
  const NAMELESS = /^(?:track|audio|song|untitled|unknown|download)?[\s.()#\d-]*$/i;
  /** What "one - other" is made of, without which edition it is: "Paper - Radio Edit" is one piece. `most`: without what may be one, too. */
  function pieces(s, most = false) { const bits = s.split(/\s+[-\u2013]\s+/), over = (x) => EDITION.test(x) || (most && MAYBE.test(x)); while (bits.length > 1 && over(bits[bits.length - 1])) bits.pop(); return bits; }

  /** Which song a file is: the one that's `playing` if that's what it says, or else what its tags or its name say. -> { title, artists, album, duration, playing } */
  function recognise(tag, file, length, playing) {
    const name = tidy(file.replace(/\.[^.]+$/, "").replace(/_+/g, " ").trim()), bare = name.replace(COUNT, ""), title = tidy(tag.title), same = (a, b) => L.fold(a) !== "" && L.fold(L.cleanTitle(a)) === L.fold(L.cleanTitle(b));
    const share = (some, others) => some.some((a) => others.some((b) => L.sameArtist(a, b)));
    // "one - other" is an artist and a title, and either may come first.
    const either = (s) => pieces(s).slice(1).flatMap((_, i) => { const bits = pieces(s), a = bits.slice(0, i + 1).join(" - "), b = bits.slice(i + 1).join(" - "); return [[tidy(b), people(a)], [tidy(a), people(b)]]; });
    const whole = (s) => (pieces(s, true).length === 1 || (playing && L.fold(s) === L.fold(playing.title)) ? [[s, null]] : []);
    // What it may be: [title, artists], the likeliest first. Artists are null where nothing says who it's by.
    let says = [];
    if (title && tag.artists.length) says = [[title, tag.artists]];
    else if (title) { const by = either(bare).find(([t]) => same(t, title)); says = by ? [[title, by[1]]] : [...whole(title), ...either(title)]; }
    else if (!NAMELESS.test(name)) {
      if (!tag.artists.length) says = [...whole(bare), ...whole(name), ...either(bare)];
      else { const by = either(bare).find(([, a]) => share(a, tag.artists)); says = (by ? [by[0]] : [bare, name]).map((t) => [t, tag.artists]); }
    }
    if (playing) {
      const off = Math.abs(length - playing.duration), it = says.find(([t, by]) => same(t, playing.title) && (!by || share(by, playing.artists)));
      if (it && off <= ANY) return { ...playing, playing: true };
      if (it && it[1]) throw new Skip(`your copy is ${long(length)} long and the one playing is ${long(playing.duration)}, so it's another version`);
    }
    const known = says.find(([, by]) => by && by.length);
    if (known) return { title: known[0], artists: known[1], album: tag.album, duration: length, playing: false };
    // It says next to nothing. If it's exactly as long as what's playing, that's what it'll be; if not, the listener won't find the words.
    if (playing && !title && (!tag.artists.length || share(tag.artists, playing.artists)) && Math.abs(length - playing.duration) <= 1) return { ...playing, playing: true };
    throw new Skip('the file doesn\'t say which song it is. Name it "Artist - Title", or play the song and drop it again');
  }

  /** The songs in what was dropped, folders and all. Has to be called before the drop is over, and can be waited for afterwards. */
  function gather(transfer) {
    const entries = [...(transfer.items || [])].map((i) => i.kind === "file" && i.webkitGetAsEntry && i.webkitGetAsEntry()), loose = [...transfer.files];
    const open = (e) => new Promise((done, fail) => e.file(done, fail)).catch(() => null);
    async function inside(e) {
      if (!e) return [];
      if (e.isFile) return [await open(e)];
      const reader = e.createReader(), all = [];
      for (let some; (some = await new Promise((done) => reader.readEntries(done, () => done([])))).length; ) all.push(...some); // it hands them out a hundred at a time
      return (await Promise.all(all.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })).map(inside))).flat();
    }
    const found = entries.some((e) => e && e.isDirectory) ? Promise.all(entries.map(inside)).then((x) => x.flat().filter(Boolean)) : Promise.resolve(loose);
    return found.then((files) => files.filter((f) => SONGS.test(f.name) || /^audio\//.test(f.type)));
  }

  /* ---------- One after another ---------- */

  /** `playing()`: Spotify's song, or null. `decode(buffer)`: -> { left, right, length }. `words(song)`: -> its lines. `hire()`: a fresh worker.
   *  `keep(song, who)`: whether there was room for it. `tell(news)`: { stage, title, part, done, total, gpu, left }, or { kept, missed } once all are through. */
  function create({ playing, decode, words, hire, keep, tell }) {
    let queue = [], busy = false, worker = null, plain = false, run = 0, kept = [], missed = [];
    const fire = () => { if (worker) worker.terminate(); worker = null; };

    function listen(sound, lines, news) {
      return new Promise((done, fail) => {
        worker ||= hire();
        worker.onmessage = ({ data }) => {
          if (data.heard) done(data.heard);
          else if (data.skip) fail(new Skip(data.skip));
          else if (data.broke) fail(Object.assign(new Error(data.broke), { gpu: data.gpu }));
          else news(data);
        };
        // A worker that runs out of memory goes without a word more than this.
        worker.onerror = (e) => { e.preventDefault(); fail(Object.assign(new Error(e.message || "The listener stopped"), { gpu: !plain })); };
        worker.postMessage({ left: sound.left, right: sound.right, lines, plain });
      });
    }

    async function one(file, mine) {
      let title = file.name;
      const news = (x) => { if (mine === run) tell({ title, left: queue.length, ...x }); }, gone = () => mine !== run;
      try {
        news({ stage: "opening" });
        if (file.size > HEAVIEST) throw new Skip("it's too big a file");
        const buffer = await file.arrayBuffer(), tag = read(buffer); let sound;
        try { sound = await decode(buffer); } catch { throw new Skip("it can't be opened. It may be damaged or protected"); }
        if (gone()) return;
        if (sound.length > LONGEST) throw new Skip("it's over 15 minutes long");
        const who = recognise(tag, file.name, sound.length, playing()); title = who.title; news({ stage: "opening" });
        const lines = await words(who);
        if (gone()) return;
        let heard;
        try { heard = await listen(sound, lines, news); } catch (e) {
          if (gone()) return;
          if (e instanceof Skip || !e.gpu) throw e;
          fire(); plain = true; // the graphics card wouldn't, so without it
          heard = await listen(sound, lines, news);
        }
        if (gone()) return;
        if (!keep({ title: who.title, artists: who.artists, length: Math.round(sound.length * 100) / 100, shift: heard.shift, timing: heard.timing, ...(heard.beat && { beat: heard.beat }) }, who)) throw new Skip("this browser has no room left for its timing");
        kept.push(who);
      } catch (e) {
        if (gone()) return;
        if (!(e instanceof Skip)) { fire(); if (root.console) root.console.warn(e); }
        missed.push({ title, why: e instanceof Skip ? e.message : "something went wrong while listening" });
      }
    }

    async function work() {
      if (busy) return;
      busy = true; const mine = run;
      while (queue.length && mine === run) await one(queue.shift(), mine);
      if (mine !== run) return;
      busy = false; fire(); // the models take up a lot of memory
      const all = { kept, missed }; kept = []; missed = []; tell(all);
    }

    return {
      add(files) { queue.push(...files); if (files.length) work(); },
      /** Drops what it's on and everything still to come. What's been timed stays. */
      stop() { run++; queue = []; busy = false; fire(); kept = []; missed = []; },
      get busy() { return busy; },
    };
  }

  const api = { read, recognise, gather, create, Skip };
  if (node) module.exports = api; else root.Drop = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
