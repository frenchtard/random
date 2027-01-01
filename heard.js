// Timing that was heard in the listener's own copies of songs, either dropped on the window or by `helper/timing.py`, which
// makes one file for a whole folder. This reads that file, keeps the songs, and finds the right one again.
(function (root) {
  "use strict";

  const node = typeof module !== "undefined" && module.exports;
  const L = node ? require("./lyrics.js") : root.Lyrics, Tap = node ? require("./tap.js") : root.Tap;
  const SAME = 0.35; // recordings whose lengths are this close start at the same moment
  const ANY = 3; // and this far apart they aren't the same recording at all

  const words = (v) => typeof v === "string" && v.trim() !== "";
  /** The song's lines, or null if anything about them is off. The file has been out of our hands. */
  function linesOf(s) {
    const got = s && s.timing && Tap.unpack(JSON.stringify(s.timing));
    if (!got) return null;
    let before = 0;
    for (const l of got.lines) {
      if (!words(l.text)) return null;
      for (const w of l.words) {
        if (!words(w.text) || !Number.isFinite(w.start) || !Number.isFinite(w.end) || w.start < before || w.end < w.start) return null;
        before = w.start;
      }
    }
    return got.lines;
  }
  /** The song's beat, the way `beat.js` has them, or null if there is none or something about it is off. */
  function beatOf(s, late = 0) {
    const b = s && s.beat;
    if (!b || !Array.isArray(b.times) || !Array.isArray(b.ok) || !b.ok.length || b.times.length < 2) return null;
    if (!b.times.every((t, i) => Number.isFinite(t) && t >= 0 && (!i || t > b.times[i - 1]))) return null;
    if (!b.ok.every((x, i) => Array.isArray(x) && x.length === 2 && x.every(Number.isInteger) && x[0] >= (i ? b.ok[i - 1][1] : 0) && x[1] > x[0] && x[1] < b.times.length)) return null;
    const times = b.times.map((t) => t - late), gaps = b.ok.flatMap(([i, j]) => times.slice(i + 1, j + 1).map((t, k) => t - times[i + k])).sort((x, y) => x - y);
    return { period: gaps[gaps.length >> 1], at: times[0], times, ok: b.ok.map(([i, j]) => [times[i], times[j]]) };
  }
  const sound = (s) => Boolean(s) && words(s.title) && Array.isArray(s.artists) && s.artists.length > 0 && s.artists.every(words) && Number.isFinite(s.length) && s.length > 0
    && (s.shift == null || Number.isFinite(s.shift)) && linesOf(s) !== null;

  /** The songs in the helper's file, or null if this isn't one. */
  function read(text) {
    let doc = null;
    try { doc = JSON.parse(text); } catch {}
    if (!doc || doc.app !== "big-lyrics-timing" || doc.v !== 1 || !Array.isArray(doc.songs)) return null;
    return doc.songs.filter(sound).map(({ title, artists, length, shift, timing, beat }) => ({ title, artists, length, shift: shift ?? null, timing, ...(beatOf({ beat }) && { beat }) }));
  }

  const nameOf = (s) => `${L.fold(s.title) || s.title}/${L.fold(s.artists[0]) || s.artists[0]}/${Math.round(s.length)}`;
  /** [name, title, artists, length] of every song that's kept, without their words. */
  function list(store) { try { const all = JSON.parse(store.get("heard")); return Array.isArray(all) ? all : []; } catch { return []; } }

  /** Adds songs to the ones that are kept, in place of older timings of the same. What doesn't fit in the browser is left as it was. -> { kept, lost } */
  function keep(store, songs) {
    const had = store.get("heard"), old = new Map(list(store).map((x) => [x[0], x])), fresh = new Map(songs.map((s) => [nameOf(s), s]));
    const row = (n) => { const s = fresh.get(n); return [n, s.title, s.artists, s.length]; }, size = (x) => JSON.stringify(x).length;
    const back = (key, was) => store.set(key, was); // a store that's full keeps what it was given until the page closes, which would only hide the trouble
    // The list goes first, so no song is ever stored that the list doesn't know about. Of an old row and the one to replace it
    // the longer goes in for now, so there's sure to be room for whichever is right in the end.
    const first = new Map(old);
    for (const n of fresh.keys()) if (!old.has(n) || size(row(n)) > size(old.get(n))) first.set(n, row(n));
    if (!store.set("heard", JSON.stringify([...first.values()]))) { back("heard", had); return { kept: 0, lost: fresh.size }; }
    const kept = [];
    for (const [name, s] of fresh) { const key = `heard.${name}`, was = store.get(key); if (store.set(key, JSON.stringify(s))) kept.push(name); else back(key, was); }
    for (const n of kept) old.set(n, row(n));
    store.set("heard", kept.length ? JSON.stringify([...old.values()]) : had);
    return { kept: kept.length, lost: fresh.size - kept.length };
  }

  function forget(store) { for (const [name] of list(store)) store.set(`heard.${name}`, null); store.set("heard", null); }

  /** What was heard of `track`, in Spotify's time, or null. */
  function find(store, track) {
    const near = list(store).filter(([, title, artists, length]) => Math.abs(length - track.duration) <= ANY && L.sameTitle({ trackName: title, artistName: artists.join(", ") }, track))
      .sort((a, b) => Math.abs(a[3] - track.duration) - Math.abs(b[3] - track.duration));
    for (const [name] of near) {
      let s = null;
      try { s = JSON.parse(store.get(`heard.${name}`)); } catch {}
      const lines = linesOf(s);
      if (!lines) continue;
      // A copy with a longer silence in front runs late all the way. How late shows in where people have put the lines.
      const late = Math.abs(s.length - track.duration) > SAME && s.shift ? s.shift : 0, at = (t) => Math.max(0, t - late);
      return { late, beat: beatOf(s, late), lines: late ? lines.map((l) => ({ ...l, start: at(l.start), end: at(l.end), words: l.words.map((w) => ({ ...w, start: at(w.start), end: at(w.end) })) })) : lines };
    }
    return null;
  }

  const api = { read, keep, find, list, forget };
  if (node) module.exports = api; else root.Heard = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
