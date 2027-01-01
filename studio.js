// The Studio: a song's words laid out along a line, to drag where they belong. Only on a computer.
// The first half is the rules, and needs no browser. Times are in seconds.
(function (root) {
  "use strict";

  const node = typeof module !== "undefined" && module.exports;
  const B = node ? require("./beat.js") : root.Beat, S = node ? require("./shape.js") : root.Shape, T = node ? require("./trail.js") : root.Trail, Taps = node ? require("./tap.js") : root.Tap;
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

  /** Every word on the beat nearest to it. Lines that are on it already stay the very same, and so does the lot if they all are. */
  function snapped(lines, beat) {
    const out = B.snap(lines, beat).map((l, i) => (l.words.every((w, j) => Math.abs(w.start - lines[i].words[j].start) < 0.005 && Math.abs(w.end - lines[i].words[j].end) < 0.005) ? lines[i] : { ...l, tapped: true }));
    return out.every((l, i) => l === lines[i]) ? lines : out;
  }

  /** How things are now, and every step that led there. */
  function edit(first) {
    let now = first, past = [], future = [], last = { tag: null, at: 0 };
    return {
      get now() { return now; },
      get first() { return first; },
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
  const SHORT = 3, LONG = 60; // seconds a clip may last
  const ROWS = ["energy", "words", "beat", "clip"];
  const stamp = (t) => `${Math.floor(t / 60)}:${(Math.floor(t * 100) / 100 % 60).toFixed(2).padStart(5, "0")}`;

  /**
   * What's being edited is one object: { lines, energy, beat, spell, letters, genre, vibe, offset, stretch }. `energy` is a drawing's
   * dots, and everything from `beat` on is the app's business and only carried along here, so one undo covers it all.
   * `act` is what the Studio asks of the app: change(state), and beat() and sung(state) to hear what that comes to;
   * toggle() and go(t), which answer with what went wrong or "", and shift(), how far the lyrics are ahead of the music; at(e),
   * run() and zero() for the clock while tapping; tapBeat, see there; leave(keep), original(), allow(), full(), film(span), cuts(), fold(names), each(what).
   */
  function create(page, act) {
    const $ = (id) => page.getElementById(id), box = $("studio"), bench = $("studio-bench"), scroll = $("studio-scroll"), lane = $("studio-lane"), chart = $("studio-chart"), map = $("studio-map"), head = $("studio-head");
    const hill = $("studio-hill"), grid = $("studio-grid"), block = $("studio-clip"), text = $("studio-text");
    let s = null;

    const x = (t) => PAD + t * s.zoom, timeAt = (px) => (px - PAD) / s.zoom;
    const inLane = (e) => e.clientX - scroll.getBoundingClientRect().left + scroll.scrollLeft;
    /** How things stand, with whatever is being dragged or tapped right now. */
    const now = () => (s.live ? { ...s.edit.now, ...s.live } : s.edit.now);
    const beatNow = () => (s.by ? B.shifted(s.beat, s.by) : s.tap && s.tap.what === "beat" && s.tap.found ? s.tap.found : s.beat);
    const folded = (name) => s.folds.has(name);

    /* Building and laying out */

    /** How a word is written: your own spelling if it has one. */
    const said = (l, j, spell) => spell[T.keyOf(l, j)] ?? l.words[j].text;
    // How wide each word is with its letters at their narrowest and at their widest.
    function measure(lines, spell) {
      const rack = page.createElement("div"), spans = lines.map((l) => l.words.map((w, j) => { const el = page.createElement("span"); el.textContent = said(l, j, spell); rack.append(el); return el; }));
      rack.className = "rack";
      bench.append(rack);
      const at = (wide) => { rack.style.fontStretch = `${wide}%`; return spans.map((row) => row.map((el) => el.offsetWidth)); };
      const thin = at(50), broad = at(150);
      rack.remove();
      return thin.map((row, i) => row.map((a, j) => [a, broad[i][j]]));
    }

    function build() {
      const { lines, spell } = s.edit.now;
      s.sizes = measure(lines, spell); s.spelled = spell; s.words = []; s.bars = []; s.drawn = [];
      const all = page.createDocumentFragment();
      lines.forEach((l, i) => {
        const bar = page.createElement("button"), line = page.createElement("span");
        Object.assign(bar, { type: "button", className: "line", tabIndex: -1 });
        bar.dataset.i = i; line.textContent = l.text; bar.append(line);
        s.bars.push(bar);
        s.words.push(l.words.map((w, j) => {
          const b = page.createElement("button"), word = page.createElement("span");
          Object.assign(b, { type: "button", className: "word", tabIndex: -1 });
          b.dataset.i = i; b.dataset.j = j; word.textContent = said(l, j, spell);
          b.append(word, page.createElement("i"));
          return b;
        }));
        all.append(...s.words[i], bar);
      });
      lane.replaceChildren(head, hill, grid, block, all);
      lay(lines);
    }
    /** Write the words the way they're spelled now. */
    function respell() {
      const { lines, spell } = s.edit.now;
      if (spell === s.spelled) return;
      s.spelled = spell; s.drawn = [];
      lines.forEach((l, i) => l.words.forEach((w, j) => { const el = s.words[i][j].firstChild, want = said(l, j, spell); if (el.textContent !== want) el.textContent = want; }));
      s.sizes = measure(lines, spell);
    }

    // A word's letters are as wide as the note is long.
    function dress(el, [thin, broad], width) {
      const room = width - 12, wide = broad > thin ? clamp(50 + (100 * (room - thin)) / (broad - thin), 50, 150) : 100;
      el.style.fontStretch = `${wide.toFixed(1)}%`;
      el.style.fontSize = room < thin ? `${Math.max(0.55, room / thin).toFixed(3)}em` : "";
    }

    /** Put everything where `lines` says. Lines that haven't changed stay as they are. */
    function lay(lines) {
      // While something's being dragged or tapped the rows keep their height, or everything would jump about under your hand.
      const two = !s.live || box.classList.contains("voices");
      let ends = [-1, -1], rows = 1;
      lines.forEach((l, i) => {
        // Two voices at once get a row each.
        const row = !two || l.start >= ends[0] - TOUCH || l.start < ends[1] - TOUCH ? 0 : 1;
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
      if (!s.live) box.classList.toggle("voices", rows === 2);
      lane.style.width = `${x(s.length) + PAD}px`;
      layClip();
    }
    function layClip() { block.style.left = `${x(s.clip.from)}px`; block.style.width = `${(s.clip.to - s.clip.from) * s.zoom}px`; $("studio-long").textContent = `${Math.round(s.clip.to - s.clip.from)} s`; block.setAttribute("aria-label", `Clip from ${stamp(s.clip.from)} to ${stamp(s.clip.to)}. Left and right move it, and with Shift they change its length.`); }

    const inks = () => getComputedStyle(box).color;
    function sharp(canvas, w, h) {
      const k = window.devicePixelRatio || 1, g = canvas.getContext("2d");
      if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); }
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
      g.fillStyle = g.strokeStyle = s.ink = inks();
      return g;
    }
    /** Where a row is, in px from the top of the timeline. */
    const band = (name) => { const el = $(`studio-row-${name}`); return { top: el.offsetTop, high: el.offsetHeight }; };
    const EDGE = 9; // px an energy of 0 or 1 stays away from the edges of its row
    const levelY = (b, e) => b.top + b.high - EDGE - e * (b.high - EDGE * 2);

    // Everything behind the words: the ruler, the energy, the beat and the clip.
    function draw() {
      const w = scroll.clientWidth, h = scroll.clientHeight, g = sharp(chart, w, h), from = timeAt(scroll.scrollLeft), to = Math.min(s.length, timeAt(scroll.scrollLeft + w)), beat = beatNow(), { energy } = now();
      const at = (t) => x(t) - scroll.scrollLeft, [e, , b, c] = ROWS.map(band), words = band("words");
      g.globalAlpha = 0.07;
      for (const r of [e, b]) if (r.high) g.fillRect(0, r.top, w, r.high);
      const every = [1, 2, 5, 10].find((n) => n * s.zoom > 90) || 20, high = e.top || words.top;
      g.font = `600 14px ${getComputedStyle(box).fontFamily}`;
      for (let t = Math.max(0, Math.ceil(from / every) * every); t <= to; t += every) { g.globalAlpha = 0.24; g.fillRect(Math.round(at(t)), high - 8, 1, 8); g.globalAlpha = 0.8; g.fillText(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`, at(t) + 5, high - 12); }
      if (beat && !folded("beat")) for (let n = Math.ceil(B.count(beat, Math.max(0, from)) * 4); ; n++) {
        const t = B.when(beat, n / 4);
        if (!(t <= to)) break;
        if (t < 0 || !B.sure(beat, t)) continue;
        const whole = n % 4 === 0;
        if (!whole && beat.period * s.zoom <= (n % 2 ? 120 : 50)) continue;
        if (!folded("words")) { g.globalAlpha = whole ? 0.3 : 0.12; g.fillRect(Math.round(at(t)), words.top, 1, words.high); }
        g.globalAlpha = whole ? 1 : 0.35; const tall = b.high * (whole ? 0.62 : n % 2 ? 0.22 : 0.36); g.fillRect(Math.round(at(t)) - (whole ? 1 : 0), b.top + (b.high - tall) / 2, whole ? 3 : 1, tall);
      }
      if (s.tap && s.tap.what === "beat") { g.globalAlpha = 1; for (const t of s.tap.taps) { g.beginPath(); g.arc(at(t), b.top + b.high / 2, 5, 0, 7); g.fill(); } }
      if (s.loop && stretch()) { const [p, q] = stretch(); g.globalAlpha = 0.12; g.fillRect(at(p), words.top, (q - p) * s.zoom, words.high); }
      if (s.can.clip && !folded("clip")) { g.globalAlpha = 0.6; for (const t of [s.clip.from, s.clip.to]) g.fillRect(Math.round(at(t)), high, 1, c.top - high); }
      if (e.high && !folded("energy")) drawEnergy(g, e, energy, from, to, at);
      const wide = map.clientWidth, seen = map.querySelector("i");
      seen.style.left = `${(clamp(from, 0, s.length) / s.length) * wide}px`; seen.style.width = `${((to - clamp(from, 0, s.length)) / s.length) * wide}px`;
    }
    function drawEnergy(g, b, dots, from, to, at) {
      const guess = s.guess, a = Math.max(0, from), low = b.top + b.high, near = 3 / s.zoom;
      g.save(); g.beginPath(); g.rect(0, b.top, scroll.clientWidth, b.high); g.clip(); g.lineJoin = g.lineCap = "round";
      if (guess) { g.globalAlpha = 0.5; g.lineWidth = 2; g.setLineDash([2, 6]); g.beginPath(); for (let t = a; t <= to; t += near) g.lineTo(at(t), levelY(b, guess.at(t))); g.stroke(); g.setLineDash([]); }
      const first = Math.max(0, Math.floor(from / S.STEP) - 1), end = Math.min(dots.length - 1, Math.ceil(to / S.STEP) + 1);
      for (let i = first; i <= end; i++) {
        if (dots[i] == null) continue;
        let j = i; while (j + 1 <= end && dots[j + 1] != null) j++;
        g.beginPath(); for (let k = i; k <= j; k++) g.lineTo(at(k * S.STEP), levelY(b, dots[k]));
        if (i === j) g.lineTo(at(i * S.STEP) + 3, levelY(b, dots[i]));
        g.globalAlpha = 1; g.lineWidth = 3.5; g.stroke();
        g.lineTo(Math.max(at(j * S.STEP), at(i * S.STEP) + 3), low); g.lineTo(at(i * S.STEP), low); g.globalAlpha = 0.24; g.fill();
        i = j;
      }
      g.restore();
    }
    // The whole song: bigger parts stand taller, and lines you've changed are solid.
    function drawMap() {
      const w = map.clientWidth, h = map.clientHeight, g = sharp(map.querySelector("canvas"), w, h), { lines, energy } = now(), drawn = energy.some((e) => e != null), big = drawn ? S.follow(s.guess, S.sketch(energy), lines) : s.guess;
      lines.forEach((l, i) => {
        const tall = (h - 6) * (big && s.can.energy ? 0.25 + 0.75 * big.at((l.start + l.end) / 2) : s.chorus[i] ? 1 : 0.5);
        g.globalAlpha = l === s.edit.first.lines[i] ? 0.45 : 1; g.fillRect((l.start / s.length) * w, h - 3 - tall, Math.max(2, ((l.end - l.start) / s.length) * w - 1), tall);
      });
    }
    function redraw() { if (!s) return; draw(); drawMap(); }

    /* What's picked */

    const lines = () => now().lines;
    const wordOf = ([i, j]) => lines()[i].words[j ?? 0];
    const elOf = ([i, j]) => (j === null ? s.bars[i] : s.words[i][j]);
    function pick(to, { focus = false, show = false } = {}) {
      const was = s.picked;
      if (was) { elOf(was).setAttribute("aria-pressed", false); elOf(was).tabIndex = -1; }
      s.picked = to;
      elOf(to).setAttribute("aria-pressed", true); elOf(to).tabIndex = 0;
      if (focus) elOf(to).focus({ preventScroll: true });
      if (show) bring(wordOf(to).start, wordOf(to).end);
      if (s.loop && was && was[0] !== to[0]) { draw(); listen(); }
      read();
    }
    function bring(from, to = from) {
      const left = x(from) - scroll.scrollLeft, right = x(to) - scroll.scrollLeft, w = scroll.clientWidth;
      if (left < w * 0.06 || right > w * 0.94) scroll.scrollLeft = x(from) - w * 0.25;
    }
    /** What's picked, in writing, and how it's spelled. */
    function read() {
      const [i, j] = s.picked, l = lines()[i], w = j === null ? null : l.words[j];
      $("studio-word").textContent = w ? `${stamp(w.start)}, held ${(w.end - w.start).toFixed(2)} s${l.guess || w.loose ? ", a guess" : ""}` : `Whole line, ${stamp(l.start)} to ${stamp(l.end)}`;
      $("studio-spell").hidden = !w;
      if (!w) return;
      const mine = T.keyOf(l, j) in s.edit.now.spell;
      if (page.activeElement !== text) text.value = sungNow();
      $("studio-written").disabled = !mine;
    }
    /** The picked word as the show sings it, long notes stretched and all. */
    function sungNow() {
      const [i, j] = s.picked, state = s.edit.now;
      if (!s.sung || s.sung.state !== state) s.sung = { state, lines: act.sung(state) };
      const w = s.sung.lines[i].words[j];
      return w.sung ?? w.text;
    }
    function spellAs(to, how = "spell") {
      const [i, j] = s.picked, l = lines()[i], key = T.keyOf(l, j), spell = { ...s.edit.now.spell };
      if (to === null) delete spell[key]; else spell[key] = to;
      put({ spell }, `${how} ${key}`);
    }
    const stretchWord = (by) => { text.blur(); const l = lines()[s.picked[0]]; spellAs(T.nudge(text.value.trim() || l.words[s.picked[1]].text, l.words[s.picked[1]].text, by, s.lang), "stretch"); };

    function buttons() {
      const { edit, tap } = s, state = edit.now, any = state.energy.some((e) => e != null);
      if (!any) s.rub = false; // nothing left to rub out, so the mouse draws again
      $("studio-undo").disabled = !(tap ? tap.count() : edit.canUndo); $("studio-redo").disabled = Boolean(tap) || !edit.canRedo;
      $("studio-save").disabled = !edit.changed && !(tap && tap.count());
      $("studio-close").textContent = edit.changed || (tap && tap.count()) ? "Discard" : "Close";
      $("studio-play").firstChild.textContent = s.playing ? "Pause" : "Play";
      $("studio-play").disabled = $("studio-loop").disabled = !s.can.steer;
      $("studio-loop").setAttribute("aria-pressed", s.loop); $("studio-after").setAttribute("aria-pressed", s.after);
      $("studio-snap").setAttribute("aria-pressed", Boolean(s.beat && s.snap)); $("studio-snap").disabled = $("studio-snap-all").disabled = !s.beat;
      $("studio-snap").title = s.beat ? "Words you drag catch on a beat when they come close" : "Tap this song's beat first";
      $("studio-allow").hidden = s.can.steer;
      $("studio-rub").setAttribute("aria-pressed", s.rub); $("studio-rub").disabled = $("studio-clear").disabled = !any;
      for (const what of ["words", "beat"]) { const on = Boolean(tap && tap.what === what), b = $(`studio-tap-${what}`); b.setAttribute("aria-pressed", on); b.textContent = on ? "Done" : "Tap along"; }
      $("studio-each").hidden = !(tap && tap.what === "words"); $("studio-each").setAttribute("aria-pressed", s.each === "line"); $("studio-snap-all").hidden = Boolean(tap && tap.what === "words");
      const off = act.beatButton(state); $("studio-no-beat").hidden = !off; $("studio-no-beat").textContent = off || "";
      box.classList.toggle("tapping", Boolean(tap));
      hint();
    }
    const HINTS = {
      energy: () => "Draw how big each part should look. The dotted line is the app's guess, and the right mouse button gives a part back to it.",
      words: () => `Drag a word to move it, or pull its right edge to hold it longer.${lines().some((l) => l.guess || l.words.some((w) => w.loose)) ? " Hollow words are guesses." : ""}`,
      beat: () => (s.beat ? "Drag the lines if they're a little off, or tap along to set them yourself." : "Press Tap along, then tap the way you'd nod to this song."),
      clip: () => "Drag the block to the part you want and pull its ends, then make the video.",
    };
    function hint() {
      const say = s.note || (s.tap ? s.tap.hint() : s.can.steer || s.row !== "words" ? HINTS[s.row]() : "To play and loop from here, sign in to Spotify again and allow it.");
      if ($("studio-hint").textContent !== say) $("studio-hint").textContent = say;
    }
    function note(text) { if (!s) return; const mine = s; clearTimeout(s.noting); s.note = text; hint(); if (text) s.noting = setTimeout(() => { if (s === mine) { s.note = ""; hint(); } }, 7000); }

    /* Changing things */

    /** One step: some of what's being edited is different now. */
    function put(change, tag) {
      const was = s.edit.now, same = Object.keys(change).every((k) => change[k] === was[k]);
      s.live = null;
      if (same || !s.edit.commit({ ...was, ...change }, tag, performance.now())) { show(); return; }
      changed();
    }
    function show() { respell(); lay(lines()); read(); drawMap(); draw(); buttons(); }
    function changed() { s.sung = null; act.change(s.edit.now); s.beat = act.beat(); show(); }
    function step(back) { if (s.drag) return; if (s.tap) { if (back) s.tap.back(); return; } if (back ? s.edit.undo() : s.edit.redo()) { changed(); if (page.activeElement === text) text.value = sungNow(); } }

    const rowAt = (e) => { const y = e.clientY - scroll.getBoundingClientRect().top; return ROWS.find((n) => { const b = band(n); return b.high && y >= b.top && y < b.top + b.high; }) || null; };
    const levelAt = (e) => { const b = band("energy"); return clamp(1 - (e.clientY - scroll.getBoundingClientRect().top - b.top - EDGE) / (b.high - EDGE * 2), 0, 1); };
    /** What's under the pointer, and how to take hold of it: { move(e), drop(keep) }. */
    const HOLDS = {
      energy(e) {
        const rub = s.rub || e.button === 2, spot = (e) => [clamp(timeAt(inLane(e)), 0, s.length), rub ? null : levelAt(e)];
        let last = spot(e);
        const go = (to) => { s.live = { energy: S.stroke(now().energy, last, to) }; last = to; draw(); act.change(now()); };
        go(last);
        return { at: 0, move: (e) => go(spot(e)), drop(keep) { const { energy } = s.live; s.live = null; if (keep) put({ energy }); else { act.change(s.edit.now); show(); } } };
      },
      beat(e) {
        if (!s.beat) { note("Press Tap along, then tap this song's beat."); return null; }
        const from = inLane(e);
        return { move(e) { s.by = clamp((inLane(e) - from) / s.zoom, -s.beat.period, s.beat.period); draw(); },
          drop(keep) { const by = s.by; s.by = 0; if (keep && Math.abs(by) > 0.0005) put({ beat: B.dragged(s.edit.now.beat, by) }); else draw(); } };
      },
      clip(e) {
        const edge = e.target.closest("#studio-clip i"), side = edge && edge.dataset.edge, was = s.clip, from = inLane(e), long = was.to - was.from;
        const near = (t) => { const cut = act.cuts().reduce((a, c) => (Math.abs(c - t) < Math.abs(a - t) ? c : a), Infinity); return Math.abs(cut - t) < 9 / s.zoom ? cut : t; };
        if (!e.target.closest("#studio-clip")) { const at = clamp(near(timeAt(from)), 0, s.length - long); setClip(at, at + long); return null; }
        return { move(e) {
          const by = (inLane(e) - from) / s.zoom;
          if (side === "from") setClip(near(was.from + by), was.to, "from"); else if (side === "to") setClip(was.from, near(was.to + by), "to");
          else { const at = clamp(near(was.from + by), 0, Math.max(0, s.length - long)); setClip(at, at + long); }
        }, drop(keep) { if (!keep) setClip(was.from, was.to); } };
      },
      words(e) {
        const word = e.target.closest(".word"), bar = e.target.closest(".line"), el = word || bar;
        if (!el) { seek(e); return null; }
        const i = Number(el.dataset.i), j = word ? Number(el.dataset.j) : null, what = bar ? "line" : e.target.tagName === "I" ? "end" : "word", from = inLane(e), base = s.edit.now.lines;
        pick([i, j], { focus: true });
        box.classList.toggle("pulling", what === "end");
        const dragged = (e) => {
          const by = (inLane(e) - from) / s.zoom, near = 9 / s.zoom, beat = s.snap && !e.altKey ? s.beat : null, l = base[i];
          if (what === "word") return moved(base, i, j, pulled(beat, l.words[j].start + by, near), s.length);
          if (what === "end") return held(base, i, j, pulled(beat, l.words[j].end + by, near), s.length);
          return slid(base, i, pulled(beat, l.start + by, near) - l.start, s.after, s.length);
        };
        return { move(e) { s.live = { lines: dragged(e) }; lay(lines()); read(); }, drop(keep) {
          box.classList.remove("pulling");
          const next = s.live && s.live.lines; s.live = null;
          if (next) return keep ? put({ lines: next }) : show();
          // Not dragged, so a click. A second one on the same word plays it.
          const again = s.click && keep && j !== null && s.click.i === i && s.click.j === j && performance.now() - s.click.at < 450;
          s.click = again ? null : { i, j, at: performance.now() };
          if (again) listen();
        } };
      },
    };
    function setClip(from, to, side) {
      if (side === "from") from = clamp(from, Math.max(0, to - LONG), to - SHORT); else to = clamp(to, from + SHORT, Math.min(s.length, from + LONG));
      s.clip = { from, to }; layClip(); draw();
    }
    function seek(e) { if (s.can.steer) { stop(); ask(act.go(clamp(timeAt(inLane(e)), 0, s.length))); } }

    lane.onpointerdown = (e) => {
      if (!s || s.drag || (e.button && !(e.button === 2 && rowAt(e) === "energy"))) return;
      s.touched = performance.now();
      const row = rowAt(e);
      // While you tap along, a click is a tap. On the ruler it still goes there.
      if (s.tap && row) { e.preventDefault(); lane.setPointerCapture(e.pointerId); return s.tap.press(e, e.pointerId); }
      if (!row || folded(row)) return seek(e);
      if (!e.target.closest("button")) { e.preventDefault(); if (row === "energy") hill.focus({ preventScroll: true }); if (row === "beat") grid.focus({ preventScroll: true }); }
      const hold = HOLDS[row](e);
      if (!hold) return;
      s.drag = { ...hold, x: e.clientX, far: hold.at ?? 3, going: false };
      lane.setPointerCapture(e.pointerId);
    };
    const over = (row) => { if (row && row !== s.row) { s.row = row; hint(); } };
    lane.onpointermove = (e) => {
      if (s && !s.drag) over(rowAt(e));
      if (!s || !s.drag || (!s.drag.going && Math.abs(e.clientX - s.drag.x) < s.drag.far)) return;
      s.drag.going = true; s.drag.move(e);
    };
    function drop(keep) { if (!s || !s.drag) return; const { drop } = s.drag; s.drag = null; s.touched = performance.now(); drop(keep); }
    lane.onpointerup = (e) => { if (s && s.tap) s.tap.release(e, e.pointerId); drop(true); };
    lane.onpointercancel = (e) => { if (s && s.tap) s.tap.release(e, e.pointerId); drop(false); };
    lane.oncontextmenu = (e) => { if (s && rowAt(e) === "energy") e.preventDefault(); };

    function nudge(by, hold) {
      const [i, j] = s.picked, { lines } = s.edit.now;
      if (j === null) return hold ? undefined : put({ lines: slid(lines, i, by, s.after, s.length) }, `slide ${i} ${s.after}`);
      const w = lines[i].words[j];
      put({ lines: hold ? held(lines, i, j, w.end + by, s.length) : moved(lines, i, j, w.start + by, s.length) }, `${hold ? "hold" : "move"} ${i} ${j}`);
    }
    function walk(by) {
      const [i, j] = s.picked, all = lines();
      if (j === null) return pick([clamp(i + by, 0, all.length - 1), null], { focus: true, show: true });
      let a = i, b = j + by;
      if (b < 0) { if (!a) return; a--; b = all[a].words.length - 1; } else if (b >= all[a].words.length) { if (a === all.length - 1) return; a++; b = 0; }
      pick([a, b], { focus: true, show: true });
    }
    /** The energy of the line that's picked, a little higher or lower. */
    function lift(by) {
      const l = lines()[s.picked[0]], { energy } = s.edit.now, mid = (l.start + l.end) / 2, had = energy[Math.round(mid / S.STEP)], e = clamp((had ?? (s.guess ? s.guess.at(mid) : 0.5)) + by, 0, 1);
      put({ energy: S.stroke(energy, [l.start, e], [l.end, e]) }, `lift ${s.picked[0]}`);
      bring(l.start, l.end);
    }

    /* Tapping along */

    function startTap(what) {
      if (s.tap) { const was = s.tap.what; finishTap(); if (was === what) return; }
      stop(); drop(false); note("");
      unfold(what);
      s.tap = what === "words" ? tapWords() : tapBeat();
      if (s.can.steer && !s.playing) ask(what === "words" ? act.go(Math.max(0, lines()[s.picked[0]].start - 2)) : act.toggle());
      scroll.focus({ preventScroll: true });
      buttons(); draw();
    }
    function tapWords() {
      const taps = Taps.create(s.edit.now.lines), fingers = new Map();
      taps.each = s.each;
      const keep = () => { s.live = taps.done ? { lines: taps.result() } : null; lay(lines()); read(); buttons(); };
      const settle = () => taps.settle(act.run(), act.zero());
      return { what: "words", taps, count: () => taps.done,
        press(e, finger) { if (!s.playing || fingers.has(finger)) return; s.note = ""; const at = act.at(e); settle(); taps.follow(at); fingers.set(finger, taps.press(at)); keep(); },
        release(e, finger) { if (!fingers.has(finger)) return; taps.release(fingers.get(finger), act.at(e)); fingers.delete(finger); keep(); },
        follow(t) { if (s.playing) { settle(); taps.follow(t); } const due = taps.over ? null : s.words[taps.line][taps.word]; if (due !== s.due) { if (s.due) s.due.classList.remove("due"); if (due) due.classList.add("due"); s.due = due; } },
        back() { taps.back(); keep(); },
        hint() {
          if (!s.playing) return "Paused. Press play to carry on.";
          if (taps.over) return act.untimed() ? "That was the last line with a time. Press Done and save, then Tap timing under Adjust has the rest." : "That was the last line. Press Done, or click the ruler to go back.";
          const t = s.time, wait = taps.waiting(t) ? Math.ceil(taps.until(t)) : 0;
          return wait ? `Next line in ${wait}` : taps.each === "line" ? "Press space or click as each line starts." : "Press space or click as each word starts, and hold for long notes.";
        },
        /** `gone`: the clock already belongs to another song. */
        end(gone) { if (!gone && s.playing) settle(); if (s.due) s.due.classList.remove("due"); s.due = null; const lines = taps.done ? taps.result() : null; return lines && lines.every((l) => l.words.every((w) => Number.isFinite(w.start) && Number.isFinite(w.end))) ? { lines } : null; } };
    }
    // The app knows what makes a beat: tapBeat.start(), press(e, finger), release(finger), undo(), short() -> why it can't be saved yet, end(gone) -> { beat, ear } or { why }, and hint().
    function tapBeat() {
      const t = act.tapBeat, self = { what: "beat", taps: [], found: null, count: () => self.taps.length,
        press(e, finger) { if (!s.playing) return; s.note = ""; look(t.press(e, finger)); }, release(e, finger) { t.release(finger); }, follow() {}, back() { look(t.undo()); }, short: t.short, hint: () => (s.playing ? t.hint() : "Paused. Press play to carry on."),
        end(gone) { const { why, ...change } = t.end(gone); if (why) note(why); return change.beat ? change : null; } };
      const look = (to) => { Object.assign(self, to); draw(); buttons(); };
      t.start();
      return self;
    }
    function finishTap(gone = false) {
      if (!s || !s.tap) return;
      const { tap } = s;
      s.tap = null; s.live = null; // first, or whatever it has to say would be lost behind its own hint
      const change = tap.end(gone);
      if (change) put(change); else show();
    }

    /* Listening */

    function ask(answer) { const mine = s; s.busy = true; return Promise.resolve(answer).then((trouble) => { if (s !== mine) return; s.busy = false; if (trouble) { stop(); note(trouble); } buttons(); }); }
    const stretch = () => round(lines()[s.picked[0]], s.length, act.shift());
    const stuck = () => { if (stretch()) return false; stop(); note("This line can't loop. It's too close to the start or end of what Spotify plays."); return true; };
    /** From just before what's picked, or the top of its loop. */
    function listen() { if (!s.can.steer) return note("Sign in to Spotify again and allow it, and this can play for you."); if (s.loop && stuck()) return; ask(act.go(s.loop ? stretch()[0] : Math.max(0, wordOf(s.picked).start - 0.7))); }
    function stop() { if (!s.loop) return; s.loop = false; buttons(); draw(); }
    function loop() { if (!s.can.steer || s.tap || (!s.loop && stuck())) return; s.loop = !s.loop; buttons(); draw(); if (s.loop) { const [a, b] = stretch(); bring(a, b); listen(); } }

    /** Every frame, with the time in the song. */
    function follow(t, playing) {
      if (!s) return;
      s.time = t;
      if (playing !== s.playing) { s.playing = playing; buttons(); }
      if (s.tap) { s.tap.follow(t); hint(); }
      const px = x(t), at = performance.now();
      head.style.transform = `translateX(${px}px)`;
      map.querySelector("b").style.transform = `translateX(${(clamp(t, 0, s.length) / s.length) * map.clientWidth}px)`;
      let sung = null;
      if (playing) lines().forEach((l, i) => { if (!sung && t >= l.start && t < l.end) { const j = l.words.findIndex((w) => t >= w.start && t < w.end); if (j >= 0) sung = s.words[i][j]; } });
      if (sung !== s.lit) { if (s.lit) s.lit.classList.remove("sung"); if (sung) sung.classList.add("sung"); s.lit = sung; }
      if (s.loop && playing && !s.busy && !stuck()) { const [a, b] = stretch(); if (t > b + 4 || t < a - 4) stop(); else if (t >= b) ask(act.go(a)); }
      // The page turns when the music runs off it, unless you're busy with something.
      const seen = px - scroll.scrollLeft, w = scroll.clientWidth;
      if (playing && !s.loop && !s.drag && (s.tap || at - s.touched > 4000) && (seen < 0 || seen > w * 0.88)) scroll.scrollLeft = px - w * 0.12;
      if (at - s.looked > 400) { s.looked = at; const beat = act.beat(); if (beat !== s.beat) { s.beat = beat; draw(); buttons(); } if (inks() !== s.ink) redraw(); }
    }

    function zoom(k, px = scroll.clientWidth / 2) {
      const t = timeAt(scroll.scrollLeft + px), to = clamp(s.zoom * k, 40, 1200);
      if (to === s.zoom || s.drag) return;
      s.zoom = to; s.drawn = [];
      lay(lines()); scroll.scrollLeft = x(t) - px; draw();
    }

    /* Rows */

    function folding() { for (const n of ROWS) { box.classList.toggle(`no-${n}`, folded(n)); $(`studio-fold-${n}`).setAttribute("aria-expanded", !folded(n)); } }
    function fold(name) { if (s.tap) finishTap(); if (folded(name)) s.folds.delete(name); else s.folds.add(name); folding(); act.fold([...s.folds]); redraw(); }
    function unfold(name) { if (folded(name)) fold(name); }
    for (const n of ROWS) { $(`studio-fold-${n}`).onclick = () => fold(n); $(`studio-row-${n}`).onpointerenter = () => { if (s) over(n); }; }

    /* Buttons and keys */

    scroll.onscroll = () => { if (s) draw(); };
    scroll.addEventListener("wheel", (e) => {
      if (!s) return;
      s.touched = performance.now();
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.002), e.clientX - scroll.getBoundingClientRect().left); }
      else if (!e.deltaX && !e.shiftKey) { e.preventDefault(); scroll.scrollLeft += e.deltaY; }
    }, { passive: false });
    const turnTo = (e) => { s.touched = performance.now(); const r = map.getBoundingClientRect(); scroll.scrollLeft = x((clamp(e.clientX - r.left, 0, r.width) / r.width) * s.length) - scroll.clientWidth / 2; };
    map.onpointerdown = (e) => { map.setPointerCapture(e.pointerId); turnTo(e); };
    map.onpointermove = (e) => { if (e.buttons) turnTo(e); };

    $("studio-play").onclick = () => { if (s.can.steer && !s.busy) ask(act.toggle()); };
    $("studio-loop").onclick = loop;
    $("studio-after").onclick = () => { s.after = !s.after; buttons(); };
    $("studio-snap").onclick = () => { s.snap = !s.snap; buttons(); };
    $("studio-snap-all").onclick = () => { if (!s.beat) return; const { lines } = s.edit.now, to = snapped(lines, s.beat); if (to === lines) note("Nothing to move. Every word the beat reaches is on it already."); else put({ lines: to }); };
    $("studio-in").onclick = () => zoom(1.4);
    $("studio-out").onclick = () => zoom(1 / 1.4);
    $("studio-undo").onclick = () => step(true);
    $("studio-redo").onclick = () => step(false);
    $("studio-allow").onclick = () => act.allow();
    $("studio-original").onclick = () => act.original();
    $("studio-save").onclick = () => {
      // Taps that don't make a beat yet aren't thrown away: carry on, or discard them.
      const why = s.tap && s.tap.short && s.tap.short();
      if (why) { note(why); scroll.focus({ preventScroll: true }); } else act.leave(true);
    };
    $("studio-close").onclick = () => act.leave(false);
    $("studio-rub").onclick = () => { s.rub = !s.rub; buttons(); };
    $("studio-clear").onclick = () => { s.rub = false; put({ energy: [] }); };
    $("studio-tap-words").onclick = () => startTap("words");
    $("studio-tap-beat").onclick = () => startTap("beat");
    $("studio-each").onclick = () => { s.each = s.each === "line" ? "word" : "line"; if (s.tap && s.tap.taps) s.tap.taps.each = s.each; act.each(s.each); buttons(); };
    $("studio-no-beat").onclick = () => { if (s.tap) finishTap(); put({ beat: act.noBeat(s.edit.now), ear: null }); };
    $("studio-film").onclick = () => { if (s.tap) finishTap(); stop(); act.film(s.clip); };
    text.oninput = () => spellAs(text.value.replace(/\s+/g, " ").trim() || null);
    text.onblur = () => { if (s) read(); };
    text.onkeydown = (e) => { if ((e.key === "Enter" || e.key === "Escape") && !e.isComposing) { e.preventDefault(); e.stopPropagation(); elOf(s.picked).focus({ preventScroll: true }); } };
    $("studio-less").onclick = () => stretchWord(-1);
    $("studio-more").onclick = () => stretchWord(1);
    $("studio-written").onclick = () => spellAs(null);

    function escape() { if (s.drag) drop(false); else if (s.tap) finishTap(); else if (s.edit.changed) note("Save your changes or discard them first."); else act.leave(false); }
    box.oncancel = (e) => { e.preventDefault(); if (s) escape(); };
    // Browsers only let a page refuse to close a dialog so many times. If it goes anyway, nothing is lost.
    box.onclose = () => { if (s && !box.open) act.leave(true); };
    const held1 = new Set(); // keys that are down while tapping
    // A button that greys out lets go of the keyboard, and then nobody would be listening.
    page.addEventListener("keydown", (e) => { if (s && e.target === page.body) box.onkeydown(e); });
    page.addEventListener("keyup", (e) => { if (s && e.target === page.body) box.onkeyup(e); });
    box.onkeydown = (e) => {
      const key = e.key.toLowerCase(), does = (f) => { e.preventDefault(); f(); };
      if (e.ctrlKey || e.metaKey) { if (key === "z") does(() => step(!e.shiftKey)); else if (key === "y") does(() => step(false)); return; }
      if (key === "escape" && e.target !== text) return does(escape);
      // Words being typed and lists of choices keep their keys.
      if (e.altKey || s.drag || e.target === text || e.target.type === "radio") return;
      if (s.tap) {
        if (key === " ") return does(() => { if (e.repeat) return; if (!s.playing) { if (s.can.steer && !s.busy) ask(act.toggle()); return; } held1.add(" "); s.tap.press(e, "key"); });
        if (key === "backspace") return does(() => s.tap.back());
      }
      const on = e.target.closest("footer, header, aside, #studio-rows, #studio-spell") !== null;
      const way = { arrowleft: -1, arrowright: 1 }[key], up = { arrowup: 1, arrowdown: -1 }[key];
      const go = s.tap ? null : e.target === hill ? up && (() => lift(up * 0.05)) : e.target === grid ? way && s.beat && (() => put({ beat: B.dragged(s.edit.now.beat, way * 0.01) }, "beat"))
        : e.target === block ? way && (() => { const { from, to } = s.clip, long = to - from, at = clamp(from + way * 0.5, 0, s.length - long); if (e.shiftKey) setClip(from, to + way); else setClip(at, at + long); bring(s.clip.from); })
        : on ? null : way ? () => nudge(way * 0.02, e.shiftKey) : up ? () => walk(-up) : null;
      if (go) return does(() => { s.touched = performance.now(); go(); });
      if (key === "+" || key === "=") return does(() => zoom(1.4));
      if (key === "-") return does(() => zoom(1 / 1.4));
      if (e.repeat) { if (key === " " && !on) e.preventDefault(); return; }
      if (key === "l") does(loop);
      if (key === "t") does(() => startTap("words"));
      if (key === "b") does(() => startTap("beat"));
      if (key === "f") does(() => act.full());
      // On a button, these two press it.
      if (key === " " && !on) does(() => $("studio-play").click());
      if (key === "enter" && !on) does(listen);
    };
    box.onkeyup = (e) => { if (e.key === " " && held1.delete(" ") && s && s.tap) { e.preventDefault(); s.tap.release(e, "key"); } };

    return {
      get state() { return s && s.edit.now; },
      get first() { return s && s.edit.first; },
      get changed() { return Boolean(s && (s.edit.changed || (s.tap && s.tap.count()))); },
      get size() { return s ? { down: bench.offsetHeight, side: $("studio-side").offsetWidth } : { down: 0, side: 0 }; },
      /** `at`: where the song is. `chorus`: for each line, whether it's in one. `can`: { steer, energy, clip }. `row`: where to begin. */
      open({ title, state, length, chorus, can, own, at, guess, folds, each, clip, lang, row }) {
        const long = state.lines.flatMap((l) => l.words.map((w) => w.end - w.start)).sort((a, b) => a - b);
        s = { edit: edit(state), length, chorus, can, guess, lang, each, beat: act.beat(), folds: new Set(folds.filter((n) => ROWS.includes(n) && n !== row)), live: null, by: 0, tap: null, rub: false, clip: { from: 0, to: 1 }, time: at,
          row: row || "words", picked: null, drag: null, click: null, loop: false, after: false, snap: true, busy: false, playing: false, lit: null, due: null, sung: null, touched: -1e9, looked: 0, note: "", ink: "",
          zoom: clamp(95 / (long[long.length >> 1] || 0.4), 130, 420) };
        $("studio-title").textContent = title;
        $("studio-original").hidden = !own;
        for (const n of ["energy", "clip"]) { box.classList.toggle(`without-${n}`, !can[n]); }
        folding();
        box.showModal();
        const i = Math.max(0, state.lines.findLastIndex((l) => l.start <= at + 0.3)), j = Math.max(0, state.lines[i].words.findLastIndex((w) => w.start <= at)), from = clamp(state.lines[i].start, 0, Math.max(0, length - clip));
        s.clip = { from, to: Math.min(length, from + clip) };
        build();
        pick([i, j], { focus: true });
        scroll.scrollLeft = x(wordOf([i, j]).start) - scroll.clientWidth * 0.25;
        redraw(); buttons();
        const first = { energy: hill, beat: s.beat ? grid : $("studio-tap-beat"), clip: block }[row];
        if (first) first.focus({ preventScroll: true });
      },
      /** What's possible can change with the genre: { energy }. */
      allow(can) { if (s && can.energy !== s.can.energy) { Object.assign(s.can, can); box.classList.toggle("without-energy", !can.energy); lay(lines()); redraw(); } },
      /** A setting from beside the timeline. Goes into the same undo. */
      put(change, tag) { if (!s) return; if (s.tap) finishTap(); put(change, tag); },
      /** Taps still in the air are kept. `gone`: the clock already belongs to another song. */
      finish: finishTap,
      close() { if (s) clearTimeout(s.noting); s = null; box.close(); lane.replaceChildren(head, hill, grid, block); },
      follow, redraw,
    };
  }

  const api = { moved, held, slid, snapped, pulled, round, edit, create };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Studio = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
