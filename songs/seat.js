// Window Seat, for the sped-up cut of mthu's "it's like i'm not even here". The art is Capri's (songs/window-seat.js);
// this is its journey, its words and its clock. A day goes by outside the train while they sing. When the singing
// stops, the window goes dark, the seat is empty, and then there's the sea. Nobody sings over that part.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp } = kit, { min, max, abs, sin, exp, ceil, floor } = Math;
  const ramp = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const board = kit.board || ((w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }));
  const say = (w) => (kit.says ? kit.says(w) : w.sung ?? w.text);

  /* ---------- The landscapes, made out of sight ---------- */

  const ORDER = [0, 3, 1, 2, 7, 8, 9, 10, 4, 5, 6];
  let art = null, making = null, queue = [], seen = 0, watch = 0;
  const look = () => (art ||= makeWindowSeat(board));
  /** Starts on every view that isn't there yet. -> a promise for when they all are */
  function warm() {
    seen = Date.now();
    if (making) return making;
    const a = look(), phone = min(innerWidth, innerHeight) < 600, high = phone ? 502 : Math.round(clamp(innerHeight * (window.devicePixelRatio || 1) * 0.86, 740, 1030));
    queue = ORDER.filter((v) => !a.cache[v]);
    let left = queue.length, slow = false, busy = false; const workers = [];
    const mine = (making = new Promise((done) => {
      if (!left) return done();
      const put = (v, plate) => {
        if (making !== mine && making) return plate.close && plate.close();
        a.cache[v] = plate;
        if ((v === 0 || v === 3) && a.cache[0] && a.cache[3]) prepareWindow();
        if (!--left) { workers.forEach((w) => w.terminate()); done(); }
      };
      // Without a worker they're made here, smaller, with a breather after each.
      const slowly = () => { if (!queue.length) { busy = false; return; } const v = queue.shift(); put(v, a.createPlate(v, min(high, 420))); setTimeout(slowly, 60); };
      const fall = () => { slow = true; if (!busy) { busy = true; setTimeout(slowly, 0); } }; // a worker can give up after this has run dry
      if (typeof Worker !== "function" || typeof OffscreenCanvas !== "function") return fall();
      for (let i = 0; i < 2; i++) {
        let on = null, w;
        const next = () => { if (slow || !queue.length) { on = null; return; } on = queue.shift(); w.postMessage([on, high]); };
        try { w = new Worker("songs/window-seat.js"); } catch { return fall(); }
        workers.push(w);
        w.onmessage = ({ data }) => { on = null; put(data.view, data.plate); next(); };
        w.onerror = (e) => { if (e.preventDefault) e.preventDefault(); if (on !== null) queue.unshift(on); on = null; fall(); };
        next();
      }
    }));
    // They take up room, so they go once the film hasn't been on for a while.
    clearInterval(watch);
    watch = setInterval(() => { if (Date.now() - seen < 90000 || left) return; clearInterval(watch); a.cache.forEach((p) => p && p.close && p.close()); a.cache.length = 0; a.pieces.clear(); making = null; }, 30000);
    return mine;
  }
  /** A view that's needed now goes to the front of the queue. */
  function plate(v) {
    seen = Date.now(); warm();
    const p = look().cache[v]; if (p) return p;
    const i = queue.indexOf(v); if (i > 0) queue.unshift(...queue.splice(i, 1));
    return null;
  }

  /* ---------- What goes by. Heights are 1, and the origin is at the top, in the middle. ---------- */

  const WIDEST = 1.85; // how far her views reach; a wider window crops the top and bottom instead
  const sky = (g, v) => { const c = look().camera[v][4].split(" "); const s = g.createLinearGradient(0, 0, 0, 1); [c[0], c[1], c[2], c[0]].forEach((x, i) => s.addColorStop([0, 0.4, 0.68, 1][i], `#${x}`)); g.fillStyle = s; g.fillRect(-1.3, 0, 2.6, 1); };
  function outside(g, v, u, a) {
    const A = look(), p = plate(v);
    if (!p) return sky(g, v);
    g.save(); g.translate(0, 0.0013 * sin(u * 4.4) + 0.003 * Math.cos(u * 2.7)); g.scale(1.02, 1.023); g.translate(0, -0.013);
    A.far(g, p, v, u, a);
    if (v === 2 || v === 4 || v === 9) A.watercraft(g, v === 9 ? 2 : v, u);
    if (v === 4 || v === 5) A.birds(g, v, u, a);
    if (v === 1 || v === 8) A.meadow(g, u, a, v === 8);
    if (v === 4) A.lastSun(g, u, a);
    if (v === 5) A.swift(g, u);
    g.restore();
  }
  const TREES = new Set([0, 10, 2, 9, 6]);
  // Three planes of windblown snow, with a handful of close flakes that
  // slip through the gaps faster. At a seek all positions follow the clock.
  function snow(g, u, a) {
    const { pieces, tools: { rnd, dot } } = look();
    const px = 610, period = 1.14;
    for (let j = 0; j < 3; j++) {
      const z = [0.04, 0.26, 0.61][j], id = "flurry/" + j;
      let c = pieces.get(id);
      if (!c) {
        const R = rnd(4411 + j);
        c = board(ceil(px * period), ceil(px * period));
        const q = c.getContext("2d"); q.scale(px, px);
        for (let i = 0; i < [75, 43, 26][j]; i++) {
          const r = (0.0012 + 0.0024 * z) * (0.7 + 0.66 * R());
          q.globalAlpha = 0.42 + 0.51 * R();
          dot(q, "#ffffff", 0.016 + R() * (period - 0.032), 0.005 + R() * (period - 0.01), r * (1 + 3.4 * z), r, -0.13);
        }
      }
      look().remember(id, c);
      const dx = (u * (0.16 + 1.5 * z)) % period, dy = (u * (0.07 + 0.2 * z) + 0.021 * sin(u * 2 + j)) % period;
      for (let x = -a / 2 - dx; x < a / 2; x += period)
        for (let y = dy - period; y < 1; y += period) g.drawImage(c, x, y, period, period);
    }
    const R = rnd(926);
    for (let i = 0; i < 21; i++) {
      const z = 0.72 + 0.28 * R(), x = (R() * 2.6 - u * (1.42 + 0.31 * z) % 2.6 + 2.6) % 2.6 - 1.3;
      const y = (R() + u * (0.09 + 0.2 * z) + 0.02 * sin(u * 2 + i)) % 1.05;
      if (abs(x) < a / 2 + 0.05) dot(g, "#ffffffad", x, y, 0.016 * z, 0.0032 * z, -0.14);
    }
  }
  // Another train, going the other way. It's gone in less than half a second, so it's only ever a smear of lit windows.
  let passing = null;
  function express(g, time) {
    if (abs(time) > 0.46) return;
    if (!passing) {
      const c = board(680, 200), q = c.getContext("2d", { willReadFrequently: true }); passing = c; q.scale(200, 200);
      const wall = q.createLinearGradient(0, 0, 0, 1); [[0, "#1d2a3f"], [0.05, "#0d1525"], [0.68, "#0a101d"], [1, "#05080f"]].forEach((x) => wall.addColorStop(...x)); q.fillStyle = wall; q.fillRect(0, 0, 3.4, 1);
      for (let i = 0; i < 15; i++) for (let k = 0; k < 14; k++) { const l = 0.06 + i * 0.222 + k * 0.0065; q.globalAlpha = 0.16; const f = q.createLinearGradient(0, 0.27, 0, 0.58); [[0, "#ffb76400"], [0.08, "#ffc27a"], [0.3, "#ffe9bf"], [0.9, "#e99a55"], [1, "#ffb76400"]].forEach((x) => f.addColorStop(...x)); q.fillStyle = f; q.fillRect(l, 0.27, 0.06, 0.31); }
      q.globalAlpha = 0.5; const glow = q.createLinearGradient(0, 0.58, 0, 0.9); glow.addColorStop(0, "#ffb76430"); glow.addColorStop(1, "#ffb76400"); q.fillStyle = glow; q.fillRect(0, 0.58, 3.4, 0.32);
      q.globalCompositeOperation = "destination-out"; q.globalAlpha = 1; for (const [a, b] of [[0, 0.3], [3.4, 3.1]]) { const e = q.createLinearGradient(a, 0, b, 0); e.addColorStop(0, "#000"); e.addColorStop(1, "#0000"); q.fillStyle = e; q.fillRect(min(a, b), 0, 0.3, 1); }
    }
    g.drawImage(passing, -time * 7.5 - 1.7, 0, 3.4, 1);
  }
  // A bank of cloud across the line.
  function cloud(g, time) {
    const k = ramp(0.5, 0.06, abs(time)); if (!k) return;
    const { lamp, shine } = look().tools; g.save(); g.globalAlpha = k; g.fillStyle = "#dfeae2"; g.globalAlpha = k * k; g.fillRect(-1.3, 0, 2.6, 1); g.globalAlpha = k;
    for (let i = 0; i < 5; i++)
      lamp(g, "cloud", 1.6, 1, (i - 2) * 0.5 - time * 2.2 - 0.8, 0.22 * sin(i * 2.4), q => shine(q, 0.8, 0.5, 0.8, 0.5, "#f4f9f2e0", "#e3eee690", "#dfeae200"));
    g.restore();
  }

  /* ---------- Up against the glass ---------- */

  // Out of focus it can be redrawn thirty times a second, and nobody can tell.
  let small = null, held = "";
  function blurred(a, v, time) {
    const h = 110, w = ceil(h * a), u = floor(time * 30) / 30, now = `${w}/${v}/${u}/${!!look().cache[v]}`; if (now === held) return small;
    held = now; if (!small || small.width !== w) small = board(w, h);
    const q = small.getContext("2d", { willReadFrequently: true }); q.setTransform(h, 0, 0, h, w / 2, 0); outside(q, v, u, a); q.setTransform(1, 0, 0, 1, 0, 0);
    if ("filter" in q) { q.filter = "blur(1.6px)"; q.drawImage(small, 0, 0); q.filter = "none"; }
    return small;
  }
  // The lens holds the inverted landscape. Its shape, rim and two highlights
  // are static, so only its position and stretch change as it runs down the glass.
  function lens(i) {
    const A = look(), plate = A.cache[0], k = i % 5, id = "lens/" + k;
    if (!plate) return null;
    let c = A.pieces.get(id);
    if (!c) {
      c = board(180, 180);
      const q = c.getContext("2d", { willReadFrequently: true }), tilt = 0.14 * sin(31 * k);
      q.setTransform(70, 0, 0, 70, 90, 90);
      q.rotate(tilt);
      q.beginPath();
      q.moveTo(-0.02, -0.99);
      q.bezierCurveTo(0.52, -1.02, 0.94, -0.41 - tilt, 0.91, 0.15);
      q.bezierCurveTo(0.87, 0.88, 0.32, 1.04, -0.18, 0.98);
      q.bezierCurveTo(-0.84, 0.93, -1.02, 0.48, -0.89, -0.1);
      q.bezierCurveTo(-0.74, -0.76, -0.54 + tilt, -1, -0.02, -0.99);
      q.closePath();
      q.shadowColor = "#04152a99"; q.shadowBlur = 12; q.shadowOffsetY = 7; q.fillStyle = "#182f48"; q.fill();
      q.shadowColor = "transparent"; q.clip();
      q.rotate(-tilt);
      q.save(); q.scale(-1, -1);
      q.drawImage(plate, 0, 0, plate.width, Math.round(plate.width / 2.28), -2.72 + tilt * 5, -1.15, 5.44, 2.38);
      q.restore();
      const s = q.createRadialGradient(0.06, 0.28, 0.06, 0, 0, 1.01);
      s.addColorStop(0, "#cdf8ff33"); s.addColorStop(0.62, "#26426033"); s.addColorStop(0.92, "#061429ca"); s.addColorStop(1, "#b8e4f49e");
      q.fillStyle = s; q.fillRect(-1.1, -1.1, 2.2, 2.2);
      A.tools.shine(q, 0.22, 0.71, 0.67, 0.38, "#e2f6ffc2", "#acddf600");
      A.tools.dot(q, "#f7fffff2", -0.36, -0.63, 0.16, 0.061, -0.66);
      A.tools.dot(q, "#fffde6b2", -0.58, -0.41, 0.036);
    }
    return A.remember(id, c);
  }
  function drops(g, u, a, seen) {
    const R = look().tools.rnd(2024), lenses = Array.from({ length: 5 }, (_, i) => lens(i));
    for (let i = 0; i < 64; i++) {
      const r = 0.0045 + 0.035 * R() ** 2.6, X = (R() - 0.5) * 2, Y = R() * 1.02, go = 1.2 + R() * 7;
      const runs = i % 7 === 2, v = runs ? max(0, u - go) : 0, fall = v * v * (0.116 + 0.009 * sin(2 * v));
      const y = Y + fall, x = X - fall * 0.05 + (runs ? 0.004 * sin(y * 22) : 0), c = lenses[i % 5];
      if (!c || abs(x) > a / 2 + 0.06 || y > 1.1) continue;
      const ry = r * (1.29 + min(0.75, fall)), rx = r * 1.23 * (1 + 0.03 * sin(u * 1.7 + i));
      if (fall > 0.01) {
        g.globalAlpha = 0.11 * seen; g.strokeStyle = "#ccf3ff"; g.lineWidth = r * 0.6;
        g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + 0.004, y - fall / 2, x, y); g.stroke();
      }
      g.globalAlpha = 0.9 * seen;
      g.drawImage(c, x - rx, y - ry, 2 * rx, 2 * ry);
    }
    g.globalAlpha = 1;
  }

  // As soon as the glass and its reflection arrive, build the lenses and
  // composite a small opening frame while the rest of the route is painting.
  // Otherwise the first use of these GPU paths can stall a cold browser.
  function prepareWindow() {
    const c = board(320, 180), g = c.getContext("2d", { alpha: false });
    g.setTransform(180, 0, 0, 180, 160, 0);
    draw(g, { stop: "pane", since: 0, till: 8, sung: 8 }, 0, 16 / 9);
    // Let the browser submit the batch even though this canvas is offscreen.
    if (c.toBlob) c.toBlob(() => {});
  }

  /* ---------- The stops ---------- */

  // `v`: her view. `into`: what goes past the window as it begins. `at`: two places for a line, as [across, down].
  // `eye`: where the camera is, as [when, how close, across, down]; `when` is a share of the time there.
  const STOPS = {
    pane: { v: 0, at: [[-0.05, 0.4], [0.06, 0.17]], eye: [[0, 1, 0, 0.5]] },
    meadow: { v: 1, into: (g, d) => look().ribbon(g, d), at: [[-0.12, 0.2], [0.08, 0.5]], eye: [[0, 1, 0, 0.5], [0.3, 1.02, 0, 0.6], [0.66, 1.5, 0.12, 0.84], [1, 1.66, 0.16, 0.86]] },
    alps: { v: 2, at: [[-0.05, 0.19], [0.05, 0.87]], eye: [[0, 1.5, 0.02, 0.4], [0.42, 1, 0.02, 0.4], [1, 1, 0, 0.5]] },
    pass: { v: 7, into: express, at: [[0, 0.2], [0.03, 0.82]], eye: [[0, 1, -0.2, 0.34], [0.5, 1.22, -0.2, 0.34], [1, 1.34, 0.12, 0.34]] },
    poppies: { v: 8, into: (g, d) => look().ribbon(g, d, "#14281c"), at: [[0.08, 0.2], [-0.05, 0.5]], eye: [[0, 1.75, 0, 0.92], [0.3, 1.05, 0, 0.7], [0.62, 1, 0, 0.5], [1, 1.4, -0.3, 0.3]] },
    mist: { v: 9, into: cloud, at: [[-0.03, 0.83], [0.04, 0.17]], eye: [[0, 1.42, 0.05, 0.2], [0.55, 1.05, 0, 0.5], [1, 1.12, 0, 0.8]] },
    storm: { v: 10, into: (g, d) => look().ribbon(g, d, "#060b14"), at: [[-0.04, 0.4], [0.05, 0.17]], eye: [[0, 1, 0, 0.5], [1, 1.14, 0, 0.45]] },
    berth: { v: 3 }, shore: { v: 4 }, flock: { v: 5 }, village: { v: 6 },
  };
  const WAY = Object.keys(STOPS);
  function eyeAt(list, p) {
    if (!list) return [1, 0, 0.5];
    let i = 0; while (i < list.length - 2 && p > list[i + 1][0]) i++;
    const a = list[i], b = list[i + 1] || a, q = ramp(a[0], b[0], b === a ? 1 : p);
    return [1, 2, 3].map((k) => lerp(a[k], b[k], q));
  }
  /** One stop at `t`, without its words. `over` is called where those go. */
  function draw(g, s, t, a, over) {
    const A = look(), stop = STOPS[s.stop], v = stop.v, u = max(0, t - s.since), span = max(0.5, s.till - s.since), [z, cx, cy] = eyeAt(stop.eye, clamp(u / span));
    const near = (job) => { g.save(); g.translate(cx, cy); g.scale(z, z); g.translate(-cx, -cy); job(); g.restore(); };
    g.save();
    if (s.stop === "berth") {
      // The wall comes across the window, and the further it gets, the more there is to see in the glass.
      const k = ramp(0, WALL, u), x = lerp(1.1, -1.14, k), dark = u - WALL;
      if (dark < 0) {
        if (s.prior) { draw(g, s.prior, t, a); } else sky(g, 10);
        g.fillStyle = "#0b1021"; g.fillRect(x, 0, 2.4, 1); A.reflection(g, 0.68 * ramp(0, WALL * 0.85, u), dark, a, x);
      } else {
        g.fillStyle = "#0c0b21"; g.fillRect(-1.3, 0, 2.6, 1); A.tunnel(g, dark, a);
        A.reflection(g, 0.724 + 0.26 * ramp(0, 0.66, dark), dark, a); A.sweep(g, dark);
      }
      if (over) over();
      const light = ramp(span - 0.69, span, u); if (light) A.spill(g, light);
      if (dark > 0) A.glass(g, 3, dark, a);
      return g.restore();
    }
    // The opening starts with its nose on the glass, and has looked up by the time anybody sings.
    const first = s.stop === "pane" ? s.sung ?? 0 : 0, sharp = first > 4 ? ramp(first * 0.42, first * 0.66, u) : 1, pic = sharp < 1 ? blurred(a, v, u) : null;
    near(() => { if (sharp) outside(g, v, s.stop === "flock" ? u + 1.1 : u, a); });
    if (pic) { g.globalAlpha = 1 - sharp; g.drawImage(pic, -a / 2 - 0.01, -0.005, a + 0.02, 1.01); g.globalAlpha = 1; }
    if (stop.into && s.since > 0) stop.into(g, t - s.since);
    if (s.then && STOPS[s.then].into) STOPS[s.then].into(g, t - s.till);
    near(() => {
      if (v === 0 || v === 10) { g.globalAlpha = sharp; A.wire(g, u, a, 0, v === 10); }
      if (TREES.has(v)) A.track(g, v, u, a);
      g.globalAlpha = 1;
    });
    if (v === 0 || v === 10) { g.fillStyle = v === 10 ? "#0a152a40" : "#0d47621a"; g.fillRect(-1.3, 0, 2.6, 1); }
    near(() => {
      if (v === 7) snow(g, u, a);
      if (v === 4) A.blooms(g, u, a);
      if (v === 6) { g.save(); g.translate(0, -0.085); A.wire(g, u, a, 6); g.restore(); }
    });
    if (v === 0 || v === 10) { g.globalAlpha = sharp; A.rain(g, u, a); g.globalAlpha = 1; }
    if (pic) drops(g, u, a, 1 - sharp);
    // The carriage is in the glass whenever it's darker outside than in.
    A.reflection(g, v === 0 ? 0.195 : v === 10 ? lerp(0.16, 0.34, ramp(0, 0.9, u / span)) : v === 6 ? 0.232 : v === 4 ? 0.3 * exp(-u * 3.2) + 0.018 : v === 5 ? 0 : 0.029, u, a);
    if (v === 4 && u < 1.1) { g.globalAlpha = 0.72 * (1 - ramp(0, 1.08, u)); g.fillStyle = "#ffefcf"; g.fillRect(-1.3, 0, 2.6, 1); g.globalAlpha = 1; }
    A.glass(g, v === 10 ? 0 : v > 6 ? 1 : v, u, a);
    if (over) over();
    const dusk = s.end ? max(s.end - 1.1, s.quiet || 0) : 0, shut = dusk && s.end - dusk > 0.25 ? ramp(dusk, s.end - 0.1, t) : 0; // only once it's quiet
    if (shut) { g.globalAlpha = shut; g.fillStyle = "#080e20"; g.fillRect(-1.3, 0, 2.6, 1); }
    g.restore();
  }

  /* ---------- The words ---------- */

  const FONT = '"instrument", Georgia, serif', letters = typeof Intl !== "undefined" && Intl.Segmenter ? (s) => Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s), (x) => x.segment) : (s) => [...s];
  const JOINED = /[\u0590-\u08ff\u0900-\u0dff\ufb1d-\ufefc]/; // scripts whose letters change beside each other come as whole words
  let ruler = null;
  const wide = (s) => { ruler ||= board(4, 4).getContext("2d"); ruler.font = `100px ${FONT}`; return ruler.measureText(s).width / 100; };

  /** Parts `n` words into `k` rows of much the same length, sooner after a comma than in the middle of a phrase. */
  function rows(widths, gap, k, comma) {
    const n = widths.length, row = (i, j) => { let w = 0; for (let x = i; x < j; x++) w += widths[x] + (x > i ? gap[x - 1] : 0); return w; }, memo = new Map();
    const best = (i, k) => { if (k === 1) return [row(i, n) ** 3, [[i, n]]]; const key = `${i}/${k}`; if (memo.has(key)) return memo.get(key); let r = [Infinity, null]; for (let j = i + 1; j <= n - k + 1; j++) { const [w, rest] = best(j, k - 1), m = (row(i, j) * (comma[j - 1] ? 0.85 : 1)) ** 3 + w; if (m < r[0]) r = [m, [[i, j], ...rest]]; } memo.set(key, r); return r; };
    const list = best(0, k)[1]; return { list, wide: max(...list.map(([i, j]) => row(i, j))), row };
  }
  /** Where a line goes. `a`: how wide the window is for its height. */
  function lay(words, a, [px, py, bottom = 1], most = 1) {
    const set = words.map((word) => ({ word, s: say(word) })).filter((x) => x.s.trim()); if (!set.length) return null;
    const upright = a < 1.06, widths = set.map((x) => wide(x.s)), gap = set.map((x) => (x.word.space === false ? 0 : 0.2)), comma = set.map((x) => /[,;:.!?]$/.test(x.s));
    const biggest = (upright ? min(0.103, a * 0.155) : 0.11) * most, room = upright ? a * 0.86 : min(a * 0.68, 1.3);
    let pick = null;
    for (let k = 1; k <= min(upright ? 5 : 3, set.length); k++) { const r = rows(widths, gap, k, comma), size = min(biggest, room / r.wide), worth = size * (1 - 0.1 * (k - 1)); if (!pick || worth > pick.worth * 1.001) pick = { ...r, size, worth, k }; }
    const { list, size, k, row } = pick, step = size * 1.06, items = [], tall = (k * step) / 2; py = clamp(py, 0.05 * bottom + tall, 0.95 * bottom - tall);
    list.forEach(([i, j], r) => {
      const w = row(i, j) * size, mid = clamp(upright ? 0 : px * a, -a * 0.45 + w / 2, a * 0.45 - w / 2); let x = mid - w / 2;
      for (let n = i; n < j; n++) { items.push({ ...set[n], x, y: py + (r - (k - 1) / 2) * step + size * 0.28, w: widths[n] * size }); x += (widths[n] + gap[n]) * size; }
    });
    const left = min(...items.map((q) => q.x)), right = max(...items.map((q) => q.x + q.w));
    return { items, size, box: [left, py - (k * step) / 2, right, py + (k * step) / 2] };
  }
  const meet = (p, q) => p && q && p.box[0] < q.box[2] && q.box[0] < p.box[2] && p.box[1] < q.box[3] - 0.015 && q.box[1] < p.box[3] - 0.015;

  // A word is printed once with its shadow, and uncovered letter by letter.
  function print(q, size, px) {
    const pad = ceil(size * px * 0.4), c = board(ceil(q.w * px) + pad * 2, ceil(size * px * 1.5) + pad), g = c.getContext("2d"), base = pad * 0.5 + size * px * 1.05, chars = JOINED.test(q.s) ? [q.s] : letters(q.s);
    g.font = `${size * px}px ${FONT}`; g.textBaseline = "alphabetic"; g.shadowColor = "#071325f0"; g.shadowBlur = max(2, px * 0.011); g.shadowOffsetY = px * 0.0025;
    g.fillStyle = "#10213f"; g.fillText(q.s, pad, base + px * 0.0018); g.shadowColor = "transparent"; g.fillStyle = "#fffaea"; g.fillText(q.s, pad, base);
    let run = ""; const cuts = chars.map((ch) => { const x = run ? pad + wide(run) * size * px : 0; run += ch; return Math.round(x); }); cuts.push(c.width);
    const held = max(0.05, q.word.end - q.word.start), step = min(0.022, (held * 0.45) / chars.length);
    return { c, pad, base, cuts, due: chars.map((_, i) => (q.word.over === 0 ? 0 : max(kit.lag ? kit.lag(q.word, i) : 0, i * step))) }; // `over` is 0 when somebody wants whole words at once
  }
  function write(g, line, t, px, gone) {
    if (!line || gone >= 1) return;
    const { items, size, box } = line, shown = items.some((q) => t > q.word.start - 0.06); if (!shown) return;
    const first = items[0].word.start, fade = 1 - gone;
    g.globalAlpha = fade * ramp(-0.1, 0.45, t - first) * 0.91;
    look().tools.shine(g, (box[0] + box[2]) / 2, (box[1] + box[3]) / 2, (box[2] - box[0]) * 0.62 + 0.06, (box[3] - box[1]) * 0.72 + 0.05, "#0c183d9c", "#0c183d55", "#0c183d00");
    for (const q of items) {
      const v = t - q.word.start + 0.05; if (v <= 0) continue;
      const p = (q.print ||= print(q, size, px)), last = p.due[p.due.length - 1], k = 1 / px, y = q.y - p.base * k - 0.012 * gone - min(4, v) * 0.0012, x = q.x - p.pad * k, soft = clamp((q.word.over || 0) / p.due.length * 1.8, 0.26, 0.5);
      if (v > last + soft) { g.globalAlpha = fade; g.drawImage(p.c, x, y, p.c.width * k, p.c.height * k); continue; }
      p.due.forEach((due, i) => { const r = ramp(0, soft, v - due), w = p.cuts[i + 1] - p.cuts[i]; if (!r || w < 1) return; g.globalAlpha = r * fade; g.drawImage(p.c, p.cuts[i], 0, w, p.c.height, x + p.cuts[i] * k, y + 0.014 * (1 - r), w * k, p.c.height * k); });
    }
    g.globalAlpha = 1;
  }

  /* ---------- The film ---------- */

  const WALL = 0.55, GO = 0.35;
  const frame = ({ W, H, dpr = 1 }) => { const D = max(H, (kit.screen && kit.screen.h) || 0), A = W / D; return { D, A, a: min(A, WIDEST), crop: max(1, A / WIDEST), share: H / D, px: D * dpr }; };
  /** The view behind and around, and the words in front of it, in heights of the window. */
  function show(g, f, W, paint) { g.save(); g.translate(W / 2, 0); g.scale(f.D, f.D); paint(); g.restore(); }
  function scene(env, words, { shot, title }) {
    const { W } = env, f = frame(env), s = shot.stop ? shot : { stop: "pane", since: shot.from, till: shot.from + 6 };
    const spot = (at) => [at[0], at[1] * f.share, f.share];
    const place = (x) => { // the lines before this one decide where it can go, so that two are never on top of each other
      if (!x || x.laid !== undefined) return x ? x.laid : null;
      const at = STOPS[x.stop].at || [[0, 0.4], [0, 0.2]], prev = x.before ? place(x.before) : null; let line = x.words.length ? lay(x.words, f.A, spot(at[(x.turn || 0) % 2])) : null;
      if (meet(line, prev)) { const other = lay(x.words, f.A, spot(at[((x.turn || 0) + 1) % 2])); if (!meet(other, prev)) line = other; }
      return (x.laid = line);
    };
    if (shot.laidFor !== `${W}/${f.D}`) { for (let x = shot; x; x = x.before) x.laid = undefined; shot.laidFor = `${W}/${f.D}`; }
    const line = place({ ...s, words, before: s.before, laid: undefined }), old = s.before ? place(s.before) : null;
    // Before anybody sings, the song says what it's called.
    const name = s.titled ? lay(String(title || "").replace(/\s*[-–(\[]\s*(sped|slowed).*$/i, "").split(/\s+/).filter(Boolean).map((text, i) => ({ text, start: s.since + 1.1 + i * 0.28, end: s.since + 1.5 + i * 0.28, over: 0.25, space: true })), f.A, spot([0, 0.46])) : null;
    return (g, t) => show(g, f, W, () => {
      const put = () => {
        g.save(); if (f.crop > 1) { g.translate(0, 0.5); g.scale(1 / f.crop, 1 / f.crop); g.translate(0, -0.5); }
        if (name) write(g, name, t, f.px, ramp(s.sung * 0.5, s.sung * 0.62, t - s.since));
        if (old) write(g, old, t, f.px, clamp((t - shot.from - 0.05) / 0.34));
        write(g, line, t, f.px, shot.leave ? ramp(shot.leave, shot.leave + GO - 0.02, t) : 0);
        g.restore();
      };
      if (f.crop > 1) { g.translate(0, 0.5); g.scale(f.crop, f.crop); g.translate(0, -0.5); }
      // The worker has already made every depth layer for this view.
      look().begin();
      draw(g, s, t, f.a, put);
    });
  }

  // Where along the singing each stop begins. Every cut lands on the start of a line, whichever is nearest.
  const ALONG = [["pane", 0], ["meadow", 0.045], ["alps", 0.23], ["pass", 0.349], ["poppies", 0.513], ["mist", 0.738], ["storm", 0.864]];
  /** Shares out the silence at the end. -> [[stop, from], …] */
  function ending(from, until) {
    const room = until - from;
    if (room < 5) return [];
    const parts = room < 9 ? [["berth", 0.38], ["shore", 0.62]] : [["berth", 0.215], ["shore", 0.37], ["flock", 0.165], ["village", 0.25]]; let at = from;
    return parts.map(([name, share]) => { const q = [name, at]; at += share * room; return q; });
  }
  /** Gives neighbouring shots at the same stop one beginning and one end. */
  function join(shots, end) {
    const quiet = max(0, ...shots.flatMap((s) => s.words.map((w) => w.end)));
    for (let i = 0; i < shots.length; ) {
      let j = i; while (j < shots.length && shots[j].stop === shots[i].stop) j++;
      for (let k = i; k < j; k++) Object.assign(shots[k], { since: shots[i].from, till: shots[j] ? shots[j].from : end, then: shots[j] && shots[j].stop, prior: i && shots[i - 1].stop ? { stop: shots[i - 1].stop, since: shots[i - 1].since, till: shots[i].from } : null, ...(!shots[j] && { end, quiet }) });
      i = j;
    }
    return shots;
  }
  const CROWD = 14; // words in one picture when voices overlap
  function script({ lines, duration }) {
    // The app cuts long lines in two, and sometimes two people sing at once. Either way it's one line here.
    const sung = [], last = (l) => max(...l.words.map((w) => w.end));
    for (const l of lines) {
      if (!l.words.length) continue;
      const words = l.words.map((w) => ({ ...w, act: undefined })), start = min(...words.map((w) => w.start)), p = sung[sung.length - 1], half = p && l.line !== undefined && p.of.has(l.line), both = p && (words.some((w) => w.start <= p.start) || last(p) > start + 0.3 || p.words.some((w) => w.start >= start));
      const label = l.label || l.text || "";
      if (half || (both && (start <= p.start || p.words.length + words.length <= CROWD))) { p.words.push(...words); p.of.add(l.line); p.label = `${p.label} ${label}`.trim(); continue; }
      // Too many at once for one picture: whatever is still to come moves on to the next.
      // A word that's still being held is in both, so that it goes on.
      const late = both ? p.words.filter((w) => w.start >= start || w.end > start + 0.3) : [];
      if (late.length) p.words = p.words.filter((w) => w.start < start);
      sung.push({ of: new Set([l.line]), start, words: [...late, ...words], label, chorus: l.chorus });
    }
    if (!sung.length) return [];
    const hush = max(...sung.flatMap((l) => l.words.map((w) => w.end))), end = max(duration || 0, hush), whole = max(0.1, hush - sung[0].start), shots = [];
    if (sung[0].start > 1.5) shots.push({ from: 0, stop: "pane", words: [], label: "", titled: sung[0].start > 7 });
    sung.forEach((l, i) => {
      const along = (l.start - sung[0].start) / whole, stop = ALONG.filter(([, k]) => along >= k - 0.02).pop()[0], from = max(0, l.start - 0.14), before = shots[shots.length - 1];
      shots.push({ from: before && from <= before.from ? before.from + 0.02 : from, stop, words: l.words, label: l.label, chorus: l.chorus, turn: 0, before: i ? before : null });
      const mine = shots.filter((s) => s.stop === stop && s.words.length); shots[shots.length - 1].turn = mine.length - 1;
    });
    // The last word is sung to its end, and gone before the wall comes.
    const rest = ending(hush + GO, end);
    shots[shots.length - 1].leave = rest.length ? hush : null;
    for (const [stop, from] of rest) shots.push({ from, stop, words: [], label: "" });
    join(shots, end);
    for (const s of shots) { s.scene = s.stop === "berth" ? "berth" : s.stop; s.way = 0; s.wipe = "cut"; if (s.stop === "pane") s.sung = sung[0].start > 1.5 ? sung[0].start : 0; }
    shots.forEach((s, i) => (s.until = shots[i + 1] ? shots[i + 1].from : end));
    return shots;
  }
  /** Without timed words, the same journey is shared out over the whole song. */
  function stage(shots, end) {
    shots.forEach((s, i) => Object.assign(s, { stop: WAY[floor((i * WAY.length) / shots.length)], turn: i, wipe: "cut", way: 0, sung: 0 }));
    join(shots, max(end || 0, shots[shots.length - 1].from + 4)).forEach((s) => (s.scene = s.stop));
  }
  // With Reduce Motion, a window that doesn't move. Which one depends on how far along the song is.
  function still(env, words, { shot }) {
    const f = frame(env); let last = shot; while (last.next) last = last.next;
    const stop = WAY.filter((k) => k !== "berth")[floor(clamp(shot.from / max(1, last.from + 0.01)) * (WAY.length - 1.001))], s = { stop, since: shot.from - 2.5, till: shot.from + 5, sung: 0 }, at = (STOPS[stop].at || [[0, 0.3]])[0], line = lay(words.map((w) => ({ ...w, start: w.start, over: 0, run: undefined })), f.A, [at[0], at[1] * f.share, f.share]);
    return (g, t) => show(g, f, env.W, () => { look().begin(1); g.save(); if (f.crop > 1) { g.translate(0, 0.5); g.scale(f.crop, f.crop); g.translate(0, -0.5); } draw(g, s, s.since + 2.5, f.a); g.restore(); write(g, line, t > 1e8 ? t : max(t, words[0].start > 1e8 ? 2e9 : t), f.px, 0); });
  }

  return {
    id: "seat", name: "Window Seat",
    match: (title, artists) => /^it['’]?s like i['’]?m not even here\b.*\bsped[\s-]*up\b/i.test(title) && artists.some((a) => /^mthu$/i.test(a.trim())),
    casts: [{ loud: ["instrument"], voice: "instrument", odd: "instrument" }], needs: ["instrument"], hits: ["drift"], knock: 0, shout: 0, gusto: 0, grit: -1, life: 0, ways: [0], wipes: ["cut"], odds: {}, titles: ["pane"], rest: "pane",
    photos: [], inks: [{ ground: "#0c0b21", hero: "#fffaea", a: "#ffb073", b: "#84aac1", mode: "source-over" }],
    scenes: { still, ...Object.fromEntries(WAY.map((k) => [k, scene])) }, script, stage, warm,
  };
});
