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

  // `doc` is the already-parsed YAML of an LRCLIB "lyricsfile".
  function parseLyricsfile(doc) {
    const out = [];
    for (const line of (doc && Array.isArray(doc.lines) && doc.lines) || []) {
      if (!line) continue;
      const timed = (Array.isArray(line.words) ? line.words : []).filter(
        (w) => w && w.text != null && Number.isFinite(w.start_ms)
      );
      const start = Number.isFinite(line.start_ms) ? line.start_ms : timed.length ? timed[0].start_ms : null;
      if (start === null) continue;
      const text = String(line.text ?? timed.map((w) => w.text).join("")).replace(/\s+/g, " ").trim();
      const item = { text, start: start / 1000 };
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
    return out.sort((a, b) => a.start - b.start);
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
    return words;
  }

  // Raw lines -> lines with every word timed. Breaks disappear, but still end the line before.
  function buildTimeline(raw, duration) {
    const lines = [];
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
      // Word files say when a line ends, not when its last word does. Same thing,
      // unless the end is only a copy of the next line's start.
      const last = words && words[words.length - 1];
      if (last && line.end > last.start && line.end < limit - 0.01) last.end = line.end;
      if (!words || !words.length) words = estimateWords(line.text, line.start, limit);
      lines.push({ text: line.text, start: line.start, end: words[words.length - 1].end, words });
    });
    return lines;
  }

  // Which line belongs on screen at time t?
  //   sing: it's being sung (or was just sung)
  //   rise: a break; `line` is the next one, `amount` 0..1 is how close it is
  const BREAK = 3.5; // shorter gaps than this just hold the line
  const LINGER = 0.9;
  function cueAt(lines, t) {
    let lo = 0, hi = lines.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (lines[mid].start <= t) lo = mid + 1; else hi = mid;
    }
    const index = lo - 1;
    const cur = lines[index], next = lines[index + 1];
    const from = cur ? cur.end + LINGER : 0;
    if (!next) return cur && t < from + 3 ? { mode: "sing", index } : { mode: "over", index };
    if (next.start - (cur ? cur.end : 0) >= BREAK && t >= from) {
      return { mode: "rise", index: index + 1, amount: Math.min(1, (t - from) / (next.start - from)) };
    }
    if (!cur) return { mode: "sing", index: 0 };
    // Bring the next line in a beat early, but never while words are still being sung.
    const lead = Math.min(0.3, Math.max(0, next.start - cur.end));
    return { mode: "sing", index: t >= next.start - lead ? index + 1 : index };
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
  function pickBest(records, track) {
    const title = fold(cleanTitle(track.title));
    const artists = track.artists.map(fold).filter(Boolean);
    let best = null, bestScore = -Infinity;
    for (const r of records) {
      if (!r || !(r.syncedLyrics || r.hasWordSync || r.instrumental || r.plainLyrics)) continue;
      const off = Math.abs((r.duration || 0) - track.duration);
      if (off > 3) continue;
      if (fold(cleanTitle(r.trackName || r.name || "")) !== title) continue;
      const by = fold(r.artistName);
      if (!artists.some((a) => by.includes(a) || (by && a.includes(by)))) continue;
      const kind = r.hasWordSync ? 30 : r.syncedLyrics ? 20 : r.instrumental ? 10 : 0;
      const score = kind - off * 2 + (fold(r.albumName) === fold(track.album) ? 1 : 0);
      if (score > bestScore) { best = r; bestScore = score; }
    }
    return best;
  }

  const api = { parseLrc, parseLyricsfile, splitWords, buildTimeline, cueAt, cleanTitle, pickBest };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Lyrics = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
