// Everything about lyrics that doesn't need a browser: parsing, timing, matching.
// Times are in seconds.
(function (root) {
  "use strict";

  const LRC_STAMP = /\[(\d+):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;
  // Scripts written without spaces between words.
  const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

  // -> [{ text, start }] sorted by time. Empty text marks a deliberate break.
  function parseLrc(lrc) {
    const out = [];
    for (const raw of String(lrc || "").split(/\r?\n/)) {
      const line = raw.trim();
      const starts = [];
      let end = 0;
      LRC_STAMP.lastIndex = 0;
      for (let m; (m = LRC_STAMP.exec(line)) && m.index === end; end = LRC_STAMP.lastIndex) {
        starts.push(+m[1] * 60 + +m[2] + (m[3] ? +`0.${m[3]}` : 0));
      }
      const text = line.slice(end).replace(/<\d+:\d+(?:[.:]\d+)?>/g, "").replace(/\s+/g, " ").trim();
      for (const start of starts) out.push({ text, start });
    }
    return out.sort((a, b) => a.start - b.start);
  }

  // A word without a time is still sung. It goes somewhere between its neighbours. If none has a time, none of this is any use.
  function timeAll(words, from, to) {
    const known = (w) => Number.isFinite(w.start_ms);
    if (!words.some(known)) return [];
    if (words.every(known)) return words;
    const out = words.map((w) => ({ ...w })), sung = out.filter((w) => String(w.text).trim());
    sung.forEach((w, i) => {
      if (known(w)) return;
      let j = i; while (j < sung.length && !known(sung[j])) j++;
      const was = sung[i - 1], left = j - i + (was ? 1 : 0), next = sung[j];
      const start = was ? was.start_ms : Number.isFinite(from) && !(next && from > next.start_ms) ? from : Math.max(0, next.start_ms - 250 * left);
      const end = next ? next.start_ms : Number.isFinite(to) && to > start ? to : start + 300 * left;
      w.start_ms = was ? start + (end - start) / left : start;
      delete w.end_ms;
    });
    // Tokens that are only a space sit right before whatever follows them.
    out.forEach((w, i) => { if (!known(w)) { const next = out.slice(i).find(known), was = out.slice(0, i).findLast(known); w.start_ms = next ? next.start_ms : was.end_ms ?? was.start_ms + 300; } });
    return out;
  }

  // A line that came without any time still gets sung, somewhere between its neighbours.
  function placeAll(lines) {
    if (!lines.some((l) => l.start !== null)) return [];
    lines.forEach((l, i) => {
      if (l.start !== null) return;
      const was = lines[i - 1], ahead = lines.slice(i).findIndex((x) => x.start !== null), next = ahead < 0 ? null : lines[i + ahead], n = next ? ahead : lines.length - i;
      if (!was) { l.start = Math.max(0, next.start - 3 * n); return; }
      const free = Math.max(was.start + 0.3, was.end ?? was.start + 3);
      l.start = next ? Math.max(was.start, Math.min(free, next.start - (next.start - was.start) * (n / (n + 1)))) : free;
    });
    return lines;
  }

  // `doc` is the already-parsed YAML of an LRCLIB "lyricsfile".
  function parseLyricsfile(doc) {
    const out = [];
    for (const line of (doc && Array.isArray(doc.lines) && doc.lines) || []) {
      if (!line) continue;
      const timed = timeAll((Array.isArray(line.words) ? line.words : []).filter((w) => w && w.text != null), line.start_ms, line.end_ms);
      const start = Number.isFinite(line.start_ms) ? line.start_ms : timed.length ? timed[0].start_ms : null;
      const text = String(line.text ?? timed.map((w) => w.text).join("")).replace(/\s+/g, " ").trim();
      if (start === null && !text) continue;
      const item = { text, start: start === null ? null : start / 1000 };
      if (Number.isFinite(line.end_ms)) item.end = line.end_ms / 1000;
      if (timed.length) {
        item.words = timed.map((w) => ({
          text: String(w.text),
          start: w.start_ms / 1000,
          end: Number.isFinite(w.end_ms) ? w.end_ms / 1000 : null,
        }));
      }
      out.push(item);
    }
    return placeAll(out).sort((a, b) => a.start - b.start);
  }

  // -> [{ text, space }] where `space` says a gap follows the word.
  function splitWords(text) {
    const words = [];
    for (const chunk of text.split(/\s+/).filter(Boolean)) {
      if (UNSPACED.test(chunk) && typeof Intl !== "undefined" && Intl.Segmenter) {
        for (const seg of new Intl.Segmenter(undefined, { granularity: "word" }).segment(chunk)) {
          const last = words[words.length - 1];
          // Punctuation rides along with the word before it.
          if (!seg.isWordLike && last && !last.space) last.text += seg.segment;
          else words.push({ text: seg.segment, space: false });
        }
      } else {
        words.push({ text: chunk, space: false });
      }
      words[words.length - 1].space = true;
    }
    return words;
  }

  // How long a word takes to sing, relative to its neighbours.
  function weight(word) {
    const letters = word.replace(/[^\p{L}\p{N}]/gu, "");
    if (UNSPACED.test(word)) return Math.max(1, letters.length);
    const vowels = letters.match(/[aeiouyàâäáãåèéêëìíîïòóôöõùúûüœæ]+/gi);
    return (vowels ? vowels.length : 1) + letters.length * 0.12 + (/[,.;:!?…]$/.test(word) ? 0.5 : 0);
  }

  // Only line starts are known: spread the words over the line, at singing pace.
  function estimateWords(text, start, limit) {
    const parts = splitWords(text);
    const weights = parts.map((p) => weight(p.text));
    const total = weights.reduce((a, b) => a + b, 0);
    const span = Math.max(0.2, Math.min((limit - start) * 0.92, total * 0.42 + 0.4));
    let t = start;
    return parts.map((p, i) => {
      const w = { text: p.text, space: p.space, start: t, end: t + (weights[i] / total) * span };
      t = w.end;
      return w;
    });
  }

  // Lyricsfile "words" can be syllables ("hel", "lo "). Glue them into whole
  // words so a line never breaks mid-word, keeping the full sung duration.
  function mergeSyllables(pieces, limit) {
    const words = [];
    let open = false;
    pieces.forEach((p, i) => {
      const next = pieces[i + 1];
      const natural = p.end ?? (next ? next.start : p.start + Math.min(2, limit - p.start));
      const end = Math.max(p.start + 0.05, next ? Math.min(natural, Math.max(next.start, p.start + 0.05)) : natural);
      const text = p.text.trim();
      if ((!text || /^\s/.test(p.text)) && words.length) words[words.length - 1].space = true;
      if (!text) { open = false; return; }
      if (open && !/^\s/.test(p.text) && !UNSPACED.test(text)) {
        const w = words[words.length - 1];
        w.text += text;
        w.end = end;
        w.space = /\s$/.test(p.text);
      } else {
        words.push({ text, start: p.start, end, space: /\s$/.test(p.text) });
      }
      open = !/\s$/.test(p.text);
    });
    if (words.length) words[words.length - 1].space = true;
    return words.flatMap(unglue);
  }

  // Without spaces, a file may time a whole phrase as one word. Share its time out.
  function unglue(w) {
    if (!UNSPACED.test(w.text)) return [w];
    const parts = splitWords(w.text), weights = parts.map((p) => weight(p.text)), total = weights.reduce((a, b) => a + b, 0);
    let t = w.start;
    return parts.map((p, i) => {
      const start = t, last = i === parts.length - 1;
      t = last ? w.end : t + (weights[i] / total) * (w.end - w.start);
      return { text: p.text, space: last ? w.space : p.space, start, end: t };
    });
  }

  // Did the machine give up and pile the words on top of each other? Either several land at once,
  // or the whole line is over in a blink with a long wait after it.
  function rushed(words, limit) {
    const gaps = words.slice(1).map((w, i) => w.start - words[i].start);
    if (gaps.length < 3) return false;
    const long = (i) => words[i].text.replace(/[^\p{L}]/gu, "").length > 3;
    if (gaps.some((x, i) => (i > 1 && gaps[i - 2] + gaps[i - 1] + x < 0.1) || (i && x < 0.06 && gaps[i - 1] < 0.06 && long(i - 1) && long(i)))) return true;
    const span = words[words.length - 1].start - words[0].start;
    return span < gaps.length * 0.12 && limit - words[0].start > span * 2.5;
  }

  // A short version of a song leaves verses out, and some people who time one squeeze the missing lines into a second or
  // two. Nobody sings that fast, so they go. "That fast" depends on the song: a rapper's normal is a ballad's impossible.
  function uncrush(raw) {
    const rate = raw.map((l, i) => { const n = l.text ? splitWords(l.text).length : 0; return n && raw[i + 1] ? n / Math.max(0.01, raw[i + 1].start - l.start) : 0; });
    const sung = rate.filter(Boolean).sort((a, b) => a - b); if (sung.length < 12) return raw;
    const usual = sung[sung.length >> 1], limit = Math.max(9, usual * 3.5), odd = rate.map((p) => p > limit), gone = new Set();
    // One such line is a slip of the finger. It takes a crowd of them, close together.
    odd.forEach((o, i) => { if (o && [-3, -2, -1, 1, 2, 3].filter((d) => odd[i + d]).length >= 2) gone.add(i); });
    raw.forEach((l, i) => { if (!gone.has(i) && gone.has(i - 1) && gone.has(i + 1) && rate[i] > usual * 1.6) gone.add(i); });
    return gone.size ? raw.filter((_, i) => !gone.has(i)) : raw;
  }

  // Raw lines -> lines with every word timed. Breaks disappear, but still end the line before.
  function buildTimeline(raw, duration) {
    const lines = [];
    if (!raw.some((l) => l.words)) raw = uncrush(raw);
    raw.forEach((line, i) => {
      if (!line.text) return;
      const next = raw[i + 1];
      const limit = Math.max(line.start + 0.3, next ? next.start : Math.min(duration || Infinity, line.start + 8));
      let words = null;
      if (line.words) {
        words = mergeSyllables(line.words, limit);
        // Files that list bare words ("Hello", "world") would glue into one blob.
        const spaced = splitWords(line.text);
        if (words.length < spaced.length && line.words.length === spaced.length) {
          words = mergeSyllables(line.words.map((w) => ({ ...w, text: `${w.text.trim()} ` })), limit);
          words.forEach((w, j) => { w.space = spaced[j] ? spaced[j].space : true; });
        }
      }
      // Not to be trusted: words piled up, in the wrong order, or fewer than the line has.
      if (words && (rushed(words, limit) || words.some((w, j) => j && w.start < words[j - 1].start) || fold(words.map((w) => w.text).join("")).length < fold(line.text).length)) words = null;
      // Word files say when a line ends, not when its last word does. Same thing,
      // unless the end is only a copy of the next line's start.
      const last = words && words[words.length - 1];
      if (last && line.end > last.start && line.end < limit - 0.01) last.end = line.end;
      const guess = !words || !words.length;
      if (guess) words = estimateWords(line.text, line.start, limit);
      // `guess`: only the line's start is known, so how long each word is held is not. `room`: how long it could be.
      lines.push({ text: line.text, start: line.start, end: words[words.length - 1].end, words, ...(guess && { guess, room: limit - line.start }) });
    });
    return lines;
  }

  // "Song - Remastered 2011" / "Song (feat. Someone)" -> "Song"
  function cleanTitle(title) {
    const tidy = title
      .replace(/\s+[-–]\s+[^-–]*\b(remaster(ed)?|version|edit|mix|mono|stereo|live|deluxe|from)\b.*$/i, "")
      .replace(/\s*[([][^)\]]*\b(feat\.?|ft\.?|with|remaster(ed)?|version|edit)\b[^)\]]*[)\]]/gi, "")
      .trim();
    return tidy || title;
  }

  const fold = (s) => String(s || "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

  // Best LRCLIB record for a track. Wrong-length recordings are out of sync, so they're out.
  const sameSong = (r, track) => Boolean(r) && Math.abs((r.duration || 0) - track.duration) <= 3 && sameTitle(r, track);

  /** The same song by the same artist, whichever edition. */
  function sameTitle(r, track) {
    if (fold(cleanTitle(r.trackName || r.name || "")) !== fold(cleanTitle(track.title))) return false;
    return track.artists.some((a) => sameArtist(r.artistName, a));
  }

  const namesIn = (s) => String(s || "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  // Is one name in the other, as whole words? "Foo & Bar" has Foo in it. "Footsteps" hasn't.
  function within(whole, part) {
    const words = namesIn(whole), name = fold(part);
    if (!name) return false;
    if (UNSPACED.test(name)) return fold(whole).includes(name);
    for (let i = 0; i < words.length; i++) for (let j = i, run = ""; j < words.length && run.length < name.length; j++) if ((run += words[j]) === name) return true;
    return false;
  }
  /** The same artist, whether or not one of the names lists others too. */
  const sameArtist = (a, b) => within(a, b) || within(b, a);

  // Does it really have a time for every word? Some files that say so are empty, or can't be read.
  const checked = new WeakMap();
  function wordy(r, read) {
    if (!r || !r.hasWordSync || !r.lyricsfile) return false;
    if (!checked.has(r)) { let ok = false; try { ok = parseLyricsfile(read(r.lyricsfile)).some((l) => l.words); } catch {} checked.set(r, ok); }
    return checked.get(r);
  }

  function pickBest(records, track, read) {
    let best = null, bestScore = -Infinity;
    for (const r of records) {
      if (!sameSong(r, track)) continue;
      const words = read ? wordy(r, read) : r.hasWordSync, timed = r.syncedLyrics && parseLrc(r.syncedLyrics).some((l) => l.text);
      if (!(timed || words || r.instrumental || r.plainLyrics)) continue;
      const off = Math.abs((r.duration || 0) - track.duration);
      const kind = words ? 30 : timed ? 20 : r.instrumental ? 10 : 0;
      // A recording even a second or two different drifts out of time, which costs more than word timing gains.
      const score = kind - off * 8 + (fold(r.albumName) === fold(track.album) ? 1 : 0);
      if (score > bestScore) { best = r; bestScore = score; }
    }
    return best;
  }

  const middle = (list) => { const s = [...list].sort((a, b) => a - b), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; };

  // People split into camps (some like the words up early), and the middle of two camps suits
  // nobody. So take the biggest camp, and the later one if they're level.
  function camp(list) {
    const groups = list.map((x) => list.filter((y) => Math.abs(x - y) <= 0.2)).sort((a, b) => b.length - a.length || middle(b) - middle(a));
    return middle(groups[0]);
  }

  // For each line of `a`, which line of `b` is it? Keeps the order; -1 where there's none.
  function pairUp(a, b) {
    const T = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) T[i][j] = a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    const out = Array(a.length).fill(-1);
    for (let i = 0, j = 0; i < a.length && j < b.length;) {
      if (a[i] === b[j]) out[i++] = j++;
      else if (T[i + 1][j] >= T[i][j + 1]) i++;
      else j++;
    }
    return out;
  }

  // "Moving on" sung twice, with the line broken differently: is this the same one? It is if the words just before or just after are too.
  function placer(lines) {
    const at = [], words = [];
    lines.forEach((l) => { at.push(words.length); words.push(...l.text.split(/\s+/).map(fold).filter(Boolean)); });
    at.push(words.length);
    return (i) => [words.slice(Math.max(0, at[i] - 3), at[i]).join(" "), words.slice(at[i + 1], at[i + 1] + 3).join(" ")];
  }

  // Several people have usually timed the same recording, each with their own slips. Compare them
  // all, start from the version the others agree with most, and move the lines they outvote.
  // `records` are LRCLIB's; `read` turns a lyricsfile's text into a document. -> { lines, about }, or null.
  function agree(records, track, read) {
    // A second or two of extra length can mean a different edit, whose times are all shifted.
    const near = records.filter((r) => sameSong(r, track) && Math.abs(r.duration - track.duration) <= 1.5);
    const distinct = (list) => { const seen = new Set(); return list.filter((x) => { const k = x.map((l) => l.start.toFixed(1)).join(); return x.length > 0 && !seen.has(k) && seen.add(k); }); };
    const sung = (lines) => lines.filter((l) => l.text);
    const ids = new Map(), from = (r, lines) => { ids.set(lines, r.id); return lines; };
    // Word-by-word files are matched to the audio by machine, so they beat any person's version.
    const files = distinct(near.filter((r) => r.hasWordSync && r.lyricsfile).map((r) => { try { return from(r, parseLyricsfile(read(r.lyricsfile))); } catch { return []; } }).filter((f) => f.some((l) => l.words)));
    const people = distinct(near.filter((r) => r.syncedLyrics).map((r) => from(r, parseLrc(r.syncedLyrics)))).map((all) => ({ all, lines: sung(all) })).filter((p) => {
      p.keys = p.lines.map((l) => fold(l.text));
      if (!p.lines.length) return false;
      // Some are only a word file saved in the older format. Those can't vouch for it.
      return !files.some((f) => {
        const lines = sung(f), pairs = pairUp(p.keys, lines.map((l) => fold(l.text)));
        return pairs.filter((j, i) => j >= 0 && Math.abs(lines[j].start - p.lines[i].start) < 0.12).length > p.lines.length * 0.95;
      });
    });
    if (people.length < (files.length ? 2 : 4)) return null;
    let best = null;
    for (const all of files.length ? files : people.map((p) => p.all)) {
      const lines = sung(all), keys = lines.map((l) => fold(l.text)), here = placer(lines);
      const votes = [];
      for (const p of people) {
        if (p.all === all) continue;
        const pairs = pairUp(keys, p.keys), gaps = pairs.map((j, i) => (j < 0 ? null : p.lines[j].start - lines[i].start));
        const known = gaps.filter((g) => g !== null);
        if (known.length < lines.length * 0.6) continue;
        // Someone who's early or late throughout can still say which lines are out of place.
        const usual = middle(known);
        const there = placer(p.lines);
        const same = (i) => { const [a, b] = here(i), [c, d] = there(pairs[i]); return a === c || b === d; };
        votes.push({ usual, gaps: gaps.map((g, i) => (g === null || (Math.abs(g - usual) > 1 && !same(i)) ? null : g - usual)) });
      }
      if (votes.length < (files.length ? 2 : 3)) continue;
      const moves = lines.map((_, i) => {
        const v = votes.map((x) => x.gaps[i]).filter((g) => g !== null);
        // Two people are enough against a machine, but only if they agree and it's well out.
        if (v.length === 2) return Math.abs(v[0] - v[1]) <= 0.35 && Math.abs(v[0] + v[1]) / 2 > 0.8 ? (v[0] + v[1]) / 2 : 0;
        if (v.length < 3) return 0;
        const m = middle(v);
        return middle(v.map((g) => Math.abs(g - m))) < Math.abs(m) * 0.5 ? m : 0;
      });
      // A machine that times a line the same way in both choruses has heard it right, whatever people say about one of them.
      if (files.length) {
        const asked = [...moves], gap = (i, d) => (lines[i + d].start - lines[i].start);
        moves.forEach((m, i) => {
          if (Math.abs(m) <= 0.35) return;
          const steady = keys.some((k, j) => j !== i && k === keys[i] && Math.abs(asked[j] - m) > 0.35 && [-1, 1].some((d) => keys[i + d] && keys[i + d] === keys[j + d] && Math.abs(asked[i + d]) <= 0.35 && Math.abs(gap(i, d) - gap(j, d)) < 0.25));
          if (steady) moves[i] = 0;
        });
      }
      const wrong = moves.reduce((n, m) => n + Math.min(1, Math.max(0, Math.abs(m) - 0.15)), 0) / lines.length;
      if (!best || wrong < best.wrong) best = { wrong, all, lines, moves, usual: camp(votes.map((v) => v.usual).concat(0)) };
    }
    if (!best) return null;
    const least = files.length ? 0.35 : 0.2, whole = files.length ? 0 : best.usual;
    const moved = new Map(best.lines.map((l, i) => [l, (Math.abs(best.moves[i]) > least ? best.moves[i] : 0) + whole]));
    const out = [];
    const shifted = [];
    let free = 0; // where the line before stops needing room
    best.all.forEach((l, i) => {
      const next = best.all[i + 1];
      let by = moved.get(l) ?? whole;
      // A move that would trample a neighbour isn't worth it.
      if (Math.abs(by - whole) > 0 && (l.start + by < free || (next && l.start + by > next.start + (moved.get(next) ?? whole) - 0.3))) by = whole;
      const start = Math.max(0, l.start + by), shift = start - l.start;
      if (by !== whole) shifted.push({ line: best.lines.indexOf(l) + 1, by: by - whole });
      const to = { ...l, start };
      // Words crammed into an instant were lost by the machine too, so they're timed afresh.
      const crammed = by !== whole && l.words && l.words[l.words.length - 1].start - l.words[0].start < 0.12 * l.words.length;
      if (crammed) { delete to.words; delete to.end; out.push(to); free = start + 0.3; return; }
      if (l.end != null) to.end = l.end + shift;
      if (l.words) to.words = l.words.map((w) => ({ ...w, start: w.start + shift, end: w.end == null ? null : w.end + shift }));
      out.push(to);
      free = start + 0.3;
    });
    return {
      lines: out.sort((a, b) => a.start - b.start),
      about: { id: ids.get(best.all), machine: files.length > 0, files: files.length, people: people.length, whole, shifted },
    };
  }

  // Which lines are the chorus: usually the ones that come back, and whatever sits between them.
  function findChorus(lines) {
    const keys = lines.map((l) => fold(l.text)), n = lines.length, count = new Map();
    for (const k of keys) count.set(k, (count.get(k) || 0) + 1);
    const again = lines.map((l, i) => l.words.length > 1 && count.get(keys[i]) > 1);
    const all = again.map((x, i) => x || (again[i - 1] && again[i + 1]) || false);
    if (all.filter(Boolean).length <= n * 0.65) return all;
    // Nearly everything repeats, so look for the passage that does it best without taking over.
    let best = null;
    for (let size = 6; size >= 1; size--) {
      const places = new Map();
      for (let i = 0; i + size <= n; i++) {
        const k = keys.slice(i, i + size).join("|"), at = places.get(k) || [];
        if (!at.length || i >= at[at.length - 1] + size) places.set(k, [...at, i]);
      }
      for (const at of places.values()) {
        const share = (at.length * size) / n;
        if (at.length < 2 || share > 0.55) continue;
        // Longer passages make better choruses than a stray repeated line, and
        // lines that also turn up everywhere else don't belong to one.
        const inside = new Map();
        for (const a of at) for (const k of keys.slice(a, a + size)) inside.set(k, (inside.get(k) || 0) + 1);
        const own = [...inside].reduce((sum, [k, x]) => sum + x / count.get(k), 0) / inside.size;
        // What a song opens with is usually a verse, even when it comes back whole.
        const score = share * (1 + size * 0.15) * own * (at[0] < 3 ? 0.75 : 1);
        if (!best || score > best.score) best = { score, at, size };
      }
    }
    if (!best) return keys.map(() => false);
    // It goes on for as long as most of them go on the same way, up to a proper break. Before it there may be
    // a run-up that isn't part of it, so going back they all have to agree.
    const gap = (i) => (lines[i] && lines[i - 1] ? lines[i].start - lines[i - 1].end : 99), parts = best.at.map((a) => [a, a + best.size - 1]), inside = keys.map(() => false);
    const mark = () => { for (const [a, b] of parts) for (let i = a; i <= b; i++) inside[i] = true; };
    mark();
    for (const step of [1, -1]) {
      for (let going = parts; ;) {
        const at = (p) => (step > 0 ? p[1] + 1 : p[0] - 1), open = going.filter((p) => { const i = at(p); return i > 0 && i < n && !inside[i] && count.get(keys[i]) > 1 && gap(step > 0 ? i : i + 1) < 3.5; });
        const votes = new Map(); for (const p of open) votes.set(keys[at(p)], [...(votes.get(keys[at(p)]) || []), p]);
        const same = [...votes.values()].sort((a, b) => b.length - a.length)[0] || [];
        if (same.length < 2 || same.length < parts.length * (step > 0 ? 0.5 : 1) || (inside.filter(Boolean).length + same.length) / n > 0.45) break;
        for (const p of same) p[step > 0 ? 1 : 0] = at(p);
        mark(); going = same;
      }
    }
    // The last one is often cut short or mixed up, so a few of its lines in a row will do.
    const its = new Set(keys.filter((_, i) => inside[i])), apart = [...its].filter((k) => keys.filter((x, i) => x === k && !inside[i]).length <= parts.length * 2);
    const near = keys.map((k, i) => inside[i] || apart.includes(k)), run = (i) => { let a = i, b = i; while (near[a - 1]) a--; while (near[b + 1]) b++; return new Set(keys.slice(a, b + 1)).size; };
    const more = near.map((x, i) => inside[i] || (x && run(i) >= Math.min(3, its.size)));
    return more.map((x, i) => x || !!(more[i - 1] && more[i + 1]));
  }

  // Long lines, cut where a singer would breathe: at commas and pauses, near the middle.
  function phrases(words, most = 8) {
    if (words.length <= most) return [words];
    let cut = 0, best = -Infinity;
    for (let i = 3; i <= words.length - 3; i++) {
      const a = words[i - 1], b = words[i];
      // Neither half may be over in a blink.
      if (b.start - words[0].start < 0.8 || words[words.length - 1].end - b.start < 0.8) continue;
      const score = (/[,;:.!?…)]$/.test(a.text) ? 1.2 : 0) + Math.min(1, (b.start - a.end) * 3) + Math.min(0.6, a.end - a.start) - Math.abs(i / words.length - 0.5) * 2.4;
      if (score > best) { best = score; cut = i; }
    }
    return cut ? [...phrases(words.slice(0, cut), most), ...phrases(words.slice(cut), most)] : [words];
  }

  // Words sung a second, while there's singing.
  function pace(lines) {
    let n = 0, long = 0;
    for (const { words } of lines || []) if (words.length > 1) { n += words.length; long += words[words.length - 1].end - words[0].start; }
    return long > 0 ? n / long : 2;
  }

  /** The words of a song nobody has timed, as lines spread evenly over it: fine for reading what it's about, no good for singing along. */
  function roughly(text, duration) {
    const list = String(text || "").split(/\r?\n/).map((x) => x.replace(/\s+/g, " ").trim()).filter((x) => x && !/^\[.*\]$/.test(x)), each = ((duration || 200) * 0.7) / (list.length || 1);
    return list.map((x, i) => ({ text: x, start: i * each, end: (i + 1) * each }));
  }

  /** The few short lines a song keeps coming back to, most repeated first. A line that has the title in it comes before one that hasn't. */
  function hooks(lines, title, most = 4) {
    const name = fold(cleanTitle(title || "").replace(/\s*[([].*$/, "")), seen = new Map();
    for (const l of lines || []) {
      const text = l.text.replace(/\([^)]*\)/g, "").replace(/\s+/g, " ").trim(), key = fold(text), n = key ? text.split(" ").length : 0;
      if (n < 2 || n > 7 || text.length > 40) continue;
      const it = seen.get(key) || { text: text.replace(/[,;:.\s]+$/, ""), key, n: 0 }; it.n++; seen.set(key, it);
    }
    const kept = [];
    for (const it of [...seen.values()].map((it) => ({ ...it, worth: it.n + (name && it.key.includes(name) ? 2.5 : 0) })).filter((it) => it.worth > 1.5).sort((a, b) => b.worth - a.worth)) {
      if (it.key !== name && !kept.some((k) => k.key.includes(it.key) || it.key.includes(k.key))) kept.push(it);
      if (kept.length === most) break;
    }
    return kept.map((k) => k.text);
  }

  const api = { fold, pairUp, weight, sameTitle, sameArtist, wordy, roughly, hooks, parseLrc, parseLyricsfile, splitWords, uncrush, buildTimeline, cleanTitle, pickBest, agree, findChorus, phrases, pace };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Lyrics = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
