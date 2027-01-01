// The Studio: a song's words laid out along a line, to drag where they belong. Only on a computer.
// The first half is the rules, and needs no browser. Times are in seconds.
(function (root) {
  "use strict";

  const B = typeof module !== "undefined" && module.exports ? require("./beat.js") : root.Beat;
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const GAP = 0.05; // no two words start closer together than this, and none is shorter
  const TOUCH = 0.02; // closer than this, one word runs into the next

  /* ---------- The rules ---------- */

  // A line with some of its words replaced. Whoever placed a word by ear is sure of it; the rest of a guessed line is still a guess.
  function redone(l, change) {
    const words = l.words.map((w, k) => (change[k] || l.guess ? { ...w, ...(l.guess && { loose: true }), ...change[k] } : w));
    for (const k of Object.keys(change)) if (change[k].sure) { delete words[k].sure; delete words[k].loose; }
    const { guess, ...rest } = l;
    return { ...rest, words, start: words[0].start, end: words[words.length - 1].end, tapped: true };
  }
  const lastOf = (l) => l && l.words[l.words.length - 1];
  const swap = (lines, changes) => lines.map((l, k) => changes[k] || l);

  /** The word `j` of line `i` starting at `to`, or as near as its neighbours allow. Words sung without a gap stay joined. */
  function moved(lines, i, j, to, length) {
    const l = lines[i], w = l.words[j], was = l.words[j - 1], next = l.words[j + 1], lineWas = lastOf(lines[i - 1]), lineNext = lines[i + 1] && lines[i + 1].words[0];
    const after = next || lineNext;
    // Words of one line stay in order, even if they started together. Voices that overlap already may go on doing so, as long as their lines stay in order.
    const lo = was ? was.start + GAP : lineWas ? (lineWas.start < w.start ? lineWas : lines[i - 1]).start + GAP : 0;
    const hi = Math.min(next ? next.start : lineNext && lineNext.start > w.start ? lineNext.start : length, !was && lineNext ? lineNext.start : length) - GAP;
    const start = clamp(to, Math.min(lo, w.start), Math.max(hi, w.start));
    if (Math.abs(start - w.start) < 1e-6) return lines;
    const joined = next && Math.abs(w.end - next.start) < TOUCH, limit = after && w.end <= after.start + TOUCH ? after.start : length;
    const end = Math.max(start + GAP, Math.min(limit, joined ? next.start : w.end + start - w.start));
    const change = { [j]: { start, end, sure: true } }, changes = {};
    if (was && (Math.abs(was.end - w.start) < TOUCH || (was.end > start && was.end <= w.start))) change[j - 1] = { end: start };
    else if (!was && lineWas && lineWas.end > start && lineWas.end <= w.start + TOUCH) changes[i - 1] = redone(lines[i - 1], { [lines[i - 1].words.length - 1]: { end: start } });
    changes[i] = redone(l, change);
    return swap(lines, changes);
  }

  /** The same word held until `to`. */
  function held(lines, i, j, to, length) {
    const l = lines[i], w = l.words[j], after = l.words[j + 1] || (lines[i + 1] && lines[i + 1].words[0]);
    const end = clamp(to, w.start + GAP, Math.max(w.end, after ? after.start : length));
    return Math.abs(end - w.end) < 1e-6 ? lines : swap(lines, { [i]: redone(l, { [j]: { end, sure: true } }) });
  }

  /** Line `i` moved by `by` in one piece, with every later line too if `after`. */
  function slid(lines, i, by, after, length) {
    const l = lines[i], was = lastOf(lines[i - 1]), next = lines[i + 1] && lines[i + 1].words[0], end = Math.max(...lines.slice(i, after ? undefined : i + 1).flatMap((x) => x.words.map((w) => w.end)));
    const from = l.words[0].start, last = lastOf(l);
    const lo = (was ? (was.start < from ? was : lines[i - 1]).start + GAP : 0) - from, hi = Math.min(length - end, after || !next ? Infinity : next.start - GAP - (next.start > last.start ? last.start : from));
    const go = clamp(by, Math.min(0, lo), Math.max(0, hi));
    if (Math.abs(go) < 1e-6) return lines;
    const out = lines.map((x, k) => {
      if (k < i || (k > i && !after)) return x;
      const words = x.words.map((w) => ({ ...w, start: w.start + go, end: w.end + go, ...(x.guess && { loose: true }) })), { guess, ...rest } = x;
      return { ...rest, words, start: words[0].start, end: lastOf({ words }).end, tapped: true };
    });
    // Whoever used to finish before the next line still does.
    for (const k of [i - 1, i]) {
      const a = lastOf(lines[k]), b = lines[k + 1] && lines[k + 1].words[0];
      if (!a || !b || a.end > b.start + TOUCH) continue;
      const e = lastOf(out[k]), s = out[k + 1].words[0].start;
      if (e.end > s) { const words = [...out[k].words.slice(0, -1), { ...e, end: Math.max(e.start + GAP, s) }]; out[k] = { ...out[k], words, end: lastOf({ words }).end, tapped: true }; }
    }
    return out;
  }

  /** `t`, or the beat, half or quarter of one that it's nearly on. */
  function pulled(beat, t, near) {
    if (!beat || !B.sure(beat, t)) return t;
    const parts = beat.period * 0.25 >= 0.1 ? 4 : 2, by = B.late(beat, t, parts);
    return Math.abs(by) <= Math.min(near, (beat.period / parts) * 0.3) ? t - by : t; // always with room in between
  }

  /**
   * What to play over and over to hear line `l`: [from, to], with a run-up and a breath after. With the lyrics `shift` seconds
   * ahead of the music, Spotify can only reach part of them, and its last second is left alone so it never goes on to the next
   * song. null if that leaves nothing to loop.
   */
  function round(l, length, shift = 0) {
    const from = Math.max(0, shift, l.start - 1), to = Math.min(length, length + shift - 1, Math.max(l.end + 0.6, from + 2.5));
    return to - from < 1 || l.end <= from || l.start >= to ? null : [from, to];
  }

  /** The lines as they are now, and every step that led there. */
  function edit(first) {
    let now = first, past = [], future = [], last = { tag: null, at: 0 };
    return {
      get lines() { return now; },
      get changed() { return now !== first; },
      get canUndo() { return past.length > 0; },
      get canRedo() { return future.length > 0; },
      /** Steps with the same `tag` soon after one another are one step. */
      commit(next, tag, at) {
        if (next === now) return false;
        if (!(tag && tag === last.tag && at - last.at < 900 && past.length)) past.push(now);
        last = { tag, at };
        now = next; future = [];
        return true;
      },
      undo() { if (!past.length) return false; future.push(now); now = past.pop(); last.tag = null; return true; },
      redo() { if (!future.length) return false; past.push(now); now = future.pop(); last.tag = null; return true; },
    };
  }

  /* ---------- The screen ---------- */

  const PAD = 48; // px before the song starts
  const stamp = (t) => `${Math.floor(t / 60)}:${(Math.floor(t * 100) / 100 % 60).toFixed(2).padStart(5, "0")}`;

  /**
   * `act` is what it asks of the app: change(lines), toggle() and go(t), which answer with what went wrong or "", and
   * leave(keep), original(), allow(), full(). shift() is how far the lyrics are ahead of the music.
   */
  function create(page, act) {
    const $ = (id) => page.getElementById(id), box = $("studio"), scroll = $("studio-scroll"), lane = $("studio-lane"), beats = $("studio-beats"), map = $("studio-map"), head = $("studio-head");
    let s = null;

    const x = (t) => PAD + t * s.zoom, timeAt = (px) => (px - PAD) / s.zoom;
    const inLane = (e) => e.clientX - scroll.getBoundingClientRect().left + scroll.scrollLeft;

    /* Building and laying out */

    // How wide each word is with its letters at their narrowest and at their widest.
    function measure(lines) {
      const rack = page.createElement("div"), spans = lines.map((l) => l.words.map((w) => { const el = page.createElement("span"); el.textContent = w.text; rack.append(el); return el; }));
      rack.className = "rack";
      box.append(rack);
      const at = (wide) => { rack.style.fontStretch = `${wide}%`; return spans.map((row) => row.map((el) => el.offsetWidth)); };
      const thin = at(50), broad = at(150);
      rack.remove();
      return thin.map((row, i) => row.map((a, j) => [a, broad[i][j]]));
    }

    function build() {
      const { lines } = s.edit;
      s.sizes = measure(lines); s.words = []; s.bars = []; s.drawn = [];
      const all = page.createDocumentFragment();
      lines.forEach((l, i) => {
        const bar = page.createElement("button"), text = page.createElement("span");
        Object.assign(bar, { type: "button", className: "line", tabIndex: -1 });
        bar.dataset.i = i; text.textContent = l.text; bar.append(text);
        s.bars.push(bar);
        s.words.push(l.words.map((w, j) => {
          const b = page.createElement("button"), said = page.createElement("span");
          Object.assign(b, { type: "button", className: "word", tabIndex: -1 });
          b.dataset.i = i; b.dataset.j = j; said.textContent = w.text;
          b.append(said, page.createElement("i"));
          return b;
        }));
        all.append(...s.words[i], bar);
      });
      lane.replaceChildren(head, all);
      lay(lines);
    }

    // A word's letters are as wide as the note is long.
    function dress(el, [thin, broad], width) {
      const room = width - 12, wide = broad > thin ? clamp(50 + (100 * (room - thin)) / (broad - thin), 50, 150) : 100;
      el.style.fontStretch = `${wide.toFixed(1)}%`;
      el.style.fontSize = room < thin ? `${Math.max(0.55, room / thin).toFixed(3)}em` : "";
    }

    /** Put everything where `lines` says. Lines that haven't changed stay as they are. */
    function lay(lines) {
      let ends = [-1, -1], rows = 1;
      lines.forEach((l, i) => {
        // Two voices at once get a row each.
        const row = l.start >= ends[0] - TOUCH || l.start < ends[1] - TOUCH ? 0 : 1;
        ends[row] = Math.max(ends[row], l.end); rows = Math.max(rows, row + 1);
        if (s.drawn[i] && s.drawn[i].l === l && s.drawn[i].row === row) return;
        s.drawn[i] = { l, row };
        for (const el of [s.bars[i], ...s.words[i]]) el.classList.toggle("low", row === 1);
        s.bars[i].style.left = `${x(l.start)}px`; s.bars[i].style.width = `${Math.max(6, (l.end - l.start) * s.zoom)}px`;
        l.words.forEach((w, j) => {
          const el = s.words[i][j], width = Math.max(5, (w.end - w.start) * s.zoom - 2);
          el.style.left = `${x(w.start)}px`; el.style.width = `${width}px`;
          el.classList.toggle("guess", Boolean(l.guess || w.loose));
          dress(el, s.sizes[i][j], width);
        });
      });
      box.classList.toggle("voices", rows === 2);
      lane.style.width = `${x(s.length) + PAD}px`;
    }

    const inks = () => getComputedStyle(box).color;
    function sharp(canvas, w, h) {
      const k = window.devicePixelRatio || 1, g = canvas.getContext("2d");
      canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
      g.setTransform(k, 0, 0, k, 0, 0);
      g.fillStyle = s.ink = inks();
      return g;
    }
    function drawBeats() {
      const w = scroll.clientWidth, h = scroll.clientHeight, g = sharp(beats, w, h), from = timeAt(scroll.scrollLeft), to = timeAt(scroll.scrollLeft + w), { beat } = s;
      const mark = (t, alpha, top) => { if (t < 0 || t > s.length) return; g.globalAlpha = alpha; g.fillRect(Math.round(x(t) - scroll.scrollLeft), top, 1, h - top); };
      if (beat) for (let n = Math.ceil(B.count(beat, Math.max(0, from)) * 4); ; n++) {
        const t = B.when(beat, n / 4);
        if (t > Math.min(to, s.length)) break;
        if (!B.sure(beat, t)) continue;
        if (n % 4 === 0) mark(t, 0.42, 24); else if (beat.period * s.zoom > (n % 2 ? 120 : 50)) mark(t, 0.16, 24);
      }
      if (s.loop && stretch()) { const [a, b] = stretch(); g.globalAlpha = 0.14; g.fillRect(x(a) - scroll.scrollLeft, 18, (b - a) * s.zoom, h - 18); }
      const every = [1, 2, 5, 10].find((n) => n * s.zoom > 90) || 20;
      g.font = `600 14px ${getComputedStyle(box).fontFamily}`;
      for (let t = Math.max(0, Math.ceil(from / every) * every); t <= Math.min(to, s.length); t += every) { mark(t, beat ? 0.3 : 0.24, beat ? 18 : 24); g.globalAlpha = 0.8; g.fillText(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`, x(t) - scroll.scrollLeft - 2, 13); }
      const wide = map.clientWidth, seen = map.querySelector("i");
      seen.style.left = `${(clamp(from, 0, s.length) / s.length) * wide}px`; seen.style.width = `${((clamp(to, 0, s.length) - clamp(from, 0, s.length)) / s.length) * wide}px`;
    }
    // The whole song: choruses stand taller, and lines you've changed are solid.
    function drawMap() {
      const w = map.clientWidth, h = map.clientHeight, g = sharp(map.querySelector("canvas"), w, h);
      s.edit.lines.forEach((l, i) => { const tall = s.chorus[i] ? h - 6 : (h - 6) * 0.5; g.globalAlpha = l === s.first[i] ? 0.45 : 1; g.fillRect((l.start / s.length) * w, h - 3 - tall, Math.max(2, ((l.end - l.start) / s.length) * w - 1), tall); });
    }
    function redraw() { if (!s) return; drawBeats(); drawMap(); }

    /* What's picked */

    const wordOf = ([i, j]) => s.edit.lines[i].words[j ?? 0];
    const elOf = ([i, j]) => (j === null ? s.bars[i] : s.words[i][j]);
    function pick(to, { focus = false, show = false } = {}) {
      const was = s.picked;
      if (was) { elOf(was).setAttribute("aria-pressed", false); elOf(was).tabIndex = -1; }
      s.picked = to;
      elOf(to).setAttribute("aria-pressed", true); elOf(to).tabIndex = 0;
      if (focus) elOf(to).focus({ preventScroll: true });
      if (show) bring(wordOf(to).start, wordOf(to).end);
      if (s.loop && was && was[0] !== to[0]) { drawBeats(); listen(); }
      read(s.edit.lines);
    }
    function bring(from, to = from) {
      const left = x(from) - scroll.scrollLeft, right = x(to) - scroll.scrollLeft, w = scroll.clientWidth;
      if (left < w * 0.06 || right > w * 0.94) scroll.scrollLeft = x(from) - w * 0.25;
    }
    function read(lines) {
      const [i, j] = s.picked, l = lines[i], w = j === null ? null : l.words[j];
      $("studio-word").textContent = w ? `${w.text}  ${stamp(w.start)}, held ${(w.end - w.start).toFixed(2)} s${l.guess || w.loose ? ", a guess" : ""}` : `Whole line  ${stamp(l.start)} to ${stamp(l.end)}`;
    }
    function buttons() {
      const { edit } = s;
      $("studio-undo").disabled = !edit.canUndo; $("studio-redo").disabled = !edit.canRedo;
      $("studio-save").disabled = !edit.changed;
      $("studio-close").textContent = edit.changed ? "Discard" : "Close";
      $("studio-play").firstChild.textContent = s.playing ? "Pause" : "Play";
      $("studio-play").disabled = $("studio-loop").disabled = !s.can;
      $("studio-loop").setAttribute("aria-pressed", s.loop); $("studio-after").setAttribute("aria-pressed", s.after);
      $("studio-snap").setAttribute("aria-pressed", Boolean(s.beat && s.snap)); $("studio-snap").disabled = !s.beat;
      $("studio-snap").title = s.beat ? "Words you drag catch on a beat when they come close" : "Tap this song's beat first, with Tap beat";
      $("studio-allow").hidden = s.can;
      hint();
    }
    function hint() {
      const loose = s.edit.lines.some((l) => l.guess || l.words.some((w) => w.loose));
      const text = s.note || (s.can ? `Drag a word to move it, or pull its right edge to hold it longer. Double-click a word to hear it.${loose ? " Hollow words are guesses." : ""}`
        : "Drag words to where you hear them. To play and loop from here, sign in to Spotify again and allow it.");
      if ($("studio-hint").textContent !== text) $("studio-hint").textContent = text;
    }
    function note(text) { if (!s) return; const mine = s; clearTimeout(s.noting); s.note = text; hint(); if (text) s.noting = setTimeout(() => { if (s === mine) { s.note = ""; hint(); } }, 7000); }

    /* Changing things */

    function settle(next, tag) { if (!s.edit.commit(next, tag, performance.now())) { lay(s.edit.lines); read(s.edit.lines); return; } changed(); }
    function changed() { lay(s.edit.lines); read(s.edit.lines); drawMap(); if (s.loop) drawBeats(); buttons(); act.change(s.edit.lines); }
    function step(back) { if (s.drag) return; if (back ? s.edit.undo() : s.edit.redo()) changed(); }

    function dragged(e) {
      const { what, i, j, from, base } = s.drag, by = (inLane(e) - from) / s.zoom, near = 9 / s.zoom, beat = s.snap && !e.altKey ? s.beat : null, l = base[i];
      if (what === "word") return moved(base, i, j, pulled(beat, l.words[j].start + by, near), s.length);
      if (what === "end") return held(base, i, j, pulled(beat, l.words[j].end + by, near), s.length);
      return slid(base, i, pulled(beat, l.start + by, near) - l.start, s.after, s.length);
    }
    lane.onpointerdown = (e) => {
      if (e.button || s.drag) return;
      const word = e.target.closest(".word"), bar = e.target.closest(".line"), el = word || bar;
      s.touched = performance.now();
      if (!el) { if (s.can) { stop(); ask(act.go(clamp(timeAt(inLane(e)), 0, s.length))); } return; }
      const i = Number(el.dataset.i), j = word ? Number(el.dataset.j) : null;
      pick([i, j]);
      s.drag = { what: bar ? "line" : e.target.tagName === "I" ? "end" : "word", i, j, from: inLane(e), x: e.clientX, base: s.edit.lines, next: null };
      lane.setPointerCapture(e.pointerId);
      box.classList.toggle("pulling", s.drag.what === "end");
    };
    lane.onpointermove = (e) => {
      if (!s || !s.drag || (!s.drag.next && Math.abs(e.clientX - s.drag.x) < 3)) return;
      s.drag.next = dragged(e);
      lay(s.drag.next); read(s.drag.next);
    };
    function drop(keep) {
      if (!s || !s.drag) return;
      const { next, i, j } = s.drag;
      s.drag = null; s.touched = performance.now(); box.classList.remove("pulling");
      if (next) return keep ? settle(next) : (lay(s.edit.lines), read(s.edit.lines));
      // Not dragged, so a click. A second one on the same word plays it.
      const again = s.click && keep && j !== null && s.click.i === i && s.click.j === j && performance.now() - s.click.at < 450;
      s.click = again ? null : { i, j, at: performance.now() };
      if (again) listen();
    }
    lane.onpointerup = () => drop(true);
    lane.onpointercancel = () => drop(false);

    function nudge(by, hold) {
      const [i, j] = s.picked, { lines } = s.edit;
      if (j === null) return hold ? undefined : settle(slid(lines, i, by, s.after, s.length), `slide ${i} ${s.after}`);
      const w = lines[i].words[j];
      settle(hold ? held(lines, i, j, w.end + by, s.length) : moved(lines, i, j, w.start + by, s.length), `${hold ? "hold" : "move"} ${i} ${j}`);
    }
    function walk(by) {
      const [i, j] = s.picked, { lines } = s.edit;
      if (j === null) return pick([clamp(i + by, 0, lines.length - 1), null], { focus: true, show: true });
      let a = i, b = j + by;
      if (b < 0) { if (!a) return; a--; b = lines[a].words.length - 1; } else if (b >= lines[a].words.length) { if (a === lines.length - 1) return; a++; b = 0; }
      pick([a, b], { focus: true, show: true });
    }

    /* Listening */

    function ask(answer) { const mine = s; s.busy = true; return Promise.resolve(answer).then((trouble) => { if (s !== mine) return; s.busy = false; if (trouble) { stop(); note(trouble); } buttons(); }); }
    const stretch = () => round(s.edit.lines[s.picked[0]], s.length, act.shift());
    const stuck = () => { if (stretch()) return false; stop(); note("This line can't loop. It's too close to the start or end of what Spotify plays."); return true; };
    /** From just before what's picked, or the top of its loop. */
    function listen() { if (!s.can) return note("Sign in to Spotify again and allow it, and this can play for you."); if (s.loop && stuck()) return; ask(act.go(s.loop ? stretch()[0] : Math.max(0, wordOf(s.picked).start - 0.7))); }
    function stop() { if (!s.loop) return; s.loop = false; buttons(); drawBeats(); }
    function loop() { if (!s.can || (!s.loop && stuck())) return; s.loop = !s.loop; buttons(); drawBeats(); if (s.loop) { const [a, b] = stretch(); bring(a, b); listen(); } }

    /** Every frame, with the time in the song. */
    function follow(t, playing) {
      if (!s) return;
      if (playing !== s.playing) { s.playing = playing; buttons(); }
      const px = x(t), now = performance.now();
      head.style.transform = `translateX(${px}px)`;
      map.querySelector("b").style.transform = `translateX(${(clamp(t, 0, s.length) / s.length) * map.clientWidth}px)`;
      let sung = null;
      if (playing) s.edit.lines.forEach((l, i) => { if (!sung && t >= l.start && t < l.end) { const j = l.words.findIndex((w) => t >= w.start && t < w.end); if (j >= 0) sung = s.words[i][j]; } });
      if (sung !== s.sung) { if (s.sung) s.sung.classList.remove("sung"); if (sung) sung.classList.add("sung"); s.sung = sung; }
      if (s.loop && playing && !s.busy && !stuck()) { const [a, b] = stretch(); if (t > b + 4 || t < a - 4) stop(); else if (t >= b) ask(act.go(a)); }
      // The page turns when the music runs off it, unless you're busy with something.
      const seen = px - scroll.scrollLeft, w = scroll.clientWidth;
      if (playing && !s.loop && !s.drag && now - s.touched > 4000 && (seen < 0 || seen > w * 0.88)) scroll.scrollLeft = px - w * 0.12;
      if (now - s.looked > 400) { s.looked = now; if (inks() !== s.ink) redraw(); }
    }

    function zoom(k, px = scroll.clientWidth / 2) {
      const t = timeAt(scroll.scrollLeft + px), to = clamp(s.zoom * k, 40, 1200);
      if (to === s.zoom || s.drag) return;
      s.zoom = to; s.drawn = [];
      lay(s.edit.lines); scroll.scrollLeft = x(t) - px; drawBeats();
    }

    /* Buttons and keys */

    scroll.onscroll = () => { if (s) drawBeats(); };
    scroll.addEventListener("wheel", (e) => {
      if (!s) return;
      s.touched = performance.now();
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.002), e.clientX - scroll.getBoundingClientRect().left); }
      else if (!e.deltaX && !e.shiftKey) { e.preventDefault(); scroll.scrollLeft += e.deltaY; }
    }, { passive: false });
    const turnTo = (e) => { s.touched = performance.now(); const r = map.getBoundingClientRect(); scroll.scrollLeft = x((clamp(e.clientX - r.left, 0, r.width) / r.width) * s.length) - scroll.clientWidth / 2; };
    map.onpointerdown = (e) => { map.setPointerCapture(e.pointerId); turnTo(e); };
    map.onpointermove = (e) => { if (e.buttons) turnTo(e); };

    $("studio-play").onclick = () => { if (s.can && !s.busy) ask(act.toggle()); };
    $("studio-loop").onclick = loop;
    $("studio-after").onclick = () => { s.after = !s.after; buttons(); };
    $("studio-snap").onclick = () => { s.snap = !s.snap; buttons(); };
    $("studio-in").onclick = () => zoom(1.4);
    $("studio-out").onclick = () => zoom(1 / 1.4);
    $("studio-undo").onclick = () => step(true);
    $("studio-redo").onclick = () => step(false);
    $("studio-allow").onclick = () => act.allow();
    $("studio-original").onclick = () => act.original();
    $("studio-save").onclick = () => act.leave(true);
    $("studio-close").onclick = () => act.leave(false);
    box.oncancel = (e) => { e.preventDefault(); if (s.drag) drop(false); else if (s.edit.changed) note("Save your changes or discard them first."); else act.leave(false); };
    box.onkeydown = (e) => {
      const key = e.key.toLowerCase(), typing = e.target.closest("footer, header") !== null;
      const does = (f) => { e.preventDefault(); f(); };
      if (e.ctrlKey || e.metaKey) { if (key === "z") does(() => step(!e.shiftKey)); else if (key === "y") does(() => step(false)); return; }
      if (e.altKey || s.drag) return;
      const go = { arrowleft: () => nudge(-0.02, e.shiftKey), arrowright: () => nudge(0.02, e.shiftKey), arrowup: () => walk(-1), arrowdown: () => walk(1) }[key];
      if (go) return does(() => { s.touched = performance.now(); go(); });
      if (key === "+" || key === "=") return does(() => zoom(1.4));
      if (key === "-") return does(() => zoom(1 / 1.4));
      if (e.repeat) { if (key === " " && !typing) e.preventDefault(); return; }
      if (key === "l") does(loop);
      if (key === "f") does(() => act.full());
      // On a button, these two press it.
      if (key === " " && !typing) does(() => $("studio-play").click());
      if (key === "enter" && !typing) does(listen);
    };

    return {
      get lines() { return s && s.edit.lines; },
      get changed() { return Boolean(s && s.edit.changed); },
      get height() { return s ? box.offsetHeight : 0; },
      /** `at`: where the song is. `chorus`: for each line, whether it's in one. `can`: whether we may play and skip. */
      open({ title, lines, length, beat, chorus, can, own, at }) {
        const long = lines.flatMap((l) => l.words.map((w) => w.end - w.start)).sort((a, b) => a - b);
        s = { edit: edit(lines), first: lines, length, beat, chorus, can, picked: null, drag: null, click: null, loop: false, after: false, snap: true, busy: false, playing: false, sung: null, touched: -1e9, looked: 0, note: "", ink: "",
          zoom: clamp(95 / (long[long.length >> 1] || 0.4), 130, 420) };
        $("studio-title").textContent = title;
        $("studio-original").hidden = !own;
        box.showModal();
        build();
        const i = Math.max(0, lines.findLastIndex((l) => l.start <= at + 0.3)), j = Math.max(0, lines[i].words.findLastIndex((w) => w.start <= at));
        pick([i, j], { focus: true });
        scroll.scrollLeft = x(wordOf([i, j]).start) - scroll.clientWidth * 0.25;
        redraw(); buttons();
      },
      close() { if (s) clearTimeout(s.noting); s = null; box.close(); lane.replaceChildren(head); },
      follow, redraw,
    };
  }

  const api = { moved, held, slid, pulled, round, edit, create };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Studio = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
