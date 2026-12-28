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
      // A recording even a second or two different drifts out of time, which costs more than word timing gains.
      const score = kind - off * 8 + (fold(r.albumName) === fold(track.album) ? 1 : 0);
      if (score > bestScore) { best = r; bestScore = score; }
    }
    return best;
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
        const score = share * (1 + size * 0.15) * own;
        if (!best || score > best.score) best = { score, at, size };
      }
    }
    return keys.map((_, i) => !!best && best.at.some((a) => i >= a && i < a + best.size));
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

  const api = { parseLrc, parseLyricsfile, splitWords, buildTimeline, cleanTitle, pickBest, findChorus, phrases };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Lyrics = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
