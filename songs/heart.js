// "No Other Heart" by Mac DeMarco, told with three foil balloons: his heart is red, hers is blue, and hers is
// tied to a gold one. They sag when she's low, get pumped up when he makes his pitch, and by the end his is the
// one left on the floor. The words that matter are balloons too. Nothing is a photo: they're 3D models, see
// balloons/README.md. The colours are from the "Another One" cover.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp, out, inOut, TAU, dice, setType, fit, joltAt } = kit;

  // Measured from the cover.
  const SKY = "#b9cbcc", HAZE = "#c7c6b2", LAKE = "#758d8d", DEEP = "#384447", BRICK = "#984b34", GOLD = "#e1ae47", INK = "#141314", PALE = "#f4f1e4";
  const HIS = "red", HERS = "blue", ANOTHER = "gold", CROWDS = [["pewter", "steel", "sand"], ["soot", "ash", "lead"]];
  // Where the pictures go. Hearts: left, top, width and height, and the end of the neck, in widths of a heart from its middle.
  // Letters: left, top, width and height in ems, from where the letter starts on its line.
  const BOX = [-0.5305, -0.4678, 1.0611, 1.1479], NECK = 0.6704;
  const FOIL = { a: [0.007, 0.535, 0.602, 0.542], b: [-0.018, 0.741, 0.665, 0.77], c: [0.016, 0.539, 0.553, 0.537], H: [-0.03, 0.685, 0.951, 0.702], d: [0.028, 0.75, 0.688, 0.767], e: [0.011, 0.534, 0.577, 0.533], f: [-0.07, 0.756, 0.693, 0.763], g: [-0.104, 0.677, 0.84, 0.867], h: [-0.064, 0.738, 0.73, 0.76], i: [-0.071, 0.755, 0.5, 0.763], j: [-0.18, 0.762, 0.612, 0.954], k: [-0.045, 0.739, 0.749, 0.774], l: [-0.077, 0.753, 0.526, 0.772], m: [-0.052, 0.547, 1.046, 0.57], n: [-0.059, 0.544, 0.74, 0.56], o: [0.017, 0.555, 0.628, 0.586], p: [-0.11, 0.544, 0.777, 0.749], q: [0.036, 0.543, 0.67, 0.733], r: [-0.055, 0.546, 0.665, 0.56], s: [-0.015, 0.545, 0.614, 0.558], t: [0.009, 0.648, 0.491, 0.667], u: [0.02, 0.544, 0.663, 0.56], v: [0.006, 0.545, 0.593, 0.565], w: [0.037, 0.548, 0.867, 0.57], x: [-0.003, 0.539, 0.616, 0.551], y: [-0.064, 0.548, 0.672, 0.737], z: [-0.025, 0.537, 0.698, 0.551] };
  const [CREAM, BLUE, SUN, RED, NIGHT] = [0, 1, 2, 3, 4];
  const paperInk = (ground, hero, a, b) => ({ ground, hero, a, b, mode: "source-over" });
  const INKS = [paperInk(HAZE, INK, BRICK, LAKE), paperInk(SKY, INK, BRICK, HAZE), paperInk(GOLD, INK, BRICK, HAZE), paperInk(BRICK, PALE, INK, GOLD), paperInk(DEEP, PALE, INK, GOLD)];
  const wide = (env) => env.W > env.H * 0.95;
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], clamp(k)))).join(",")})`; };
  const small = (env) => Math.min(env.W, env.H);

  /* ---------- Letters ---------- */

  const EM = 200, ROUND = "shrikhand", HAND = "brush";
  let ruler = null;
  const pen = () => (ruler = ruler || canvas(1, 1).getContext("2d"));
  const row = (words, face, x, y, w, h, give = 1.2) => { const type = setType(words, face, false), r = { type, words, x, y }; r.f = fit(type, w, h, give); return letter(r); };
  function letter(r) {
    const c = r.f.cut, q = pen(); q.font = c.font; r.glyphs = [];
    c.parts.forEach((p, n) => { const set = [...p.s]; let run = ""; set.forEach((s) => { const x = q.measureText(run).width; run += s; const w = q.measureText(s).width; r.glyphs.push({ s, x: p.x + x, w, cx: p.x + x + w / 2, mid: p.mid, t: p.t, n }); }); });
    return r;
  }
  // The same words cut into the number of rows that fills the box best. `hand` words are written small, by hand.
  function lay(words, box, { most = 3, face = ROUND, gap = 0.9, tallest = 0.62 } = {}) {
    if (box.h > box.w) tallest = Math.min(tallest, 0.42); // on a phone, short words would tower over the ones that matter
    let best = null;
    for (let n = 1; n <= Math.min(most, words.length); n++) {
      const size = words.reduce((a, w) => a + w.text.length + 1, 0) / n, sets = [[]]; let have = 0;
      words.forEach((w, i) => { if (sets.length < n && sets[sets.length - 1].length && (have + w.text.length / 2 > size * sets.length || words.length - i <= n - sets.length)) sets.push([]); sets[sets.length - 1].push(w); have += w.text.length + 1; });
      const types = sets.map((s) => setType(s, face, false)), grown = sets.map((s) => (s.some((w) => w.run) ? 2.1 : 1)), high = types.map((ty, i) => { const c = ty.cut(4); return Math.min(((box.w * c.h) / c.w) * grown[i], box.h * tallest); }), sum = high.reduce((a, b) => a + b, 0), k = Math.min(1, box.h / sum);
      let y = box.y + (box.h - sum * k) * (box.foot ?? 0.5), area = 0;
      const rows = sets.map((s, i) => { const h = high[i] * k, r = row(s, face, 0, y + h / 2, box.w, h * gap, 1.2 * grown[i]); // a drawn-out word grows tall, or its length would make it tiny
        r.x = box.x + (box.left ? r.f.w / 2 : box.w / 2); y += h; area += r.f.w * r.f.h; return r; });
      if (!best || area > best.area) best = { rows, area };
    }
    return best.rows;
  }
  // Every letter on its own. Whole words land together; `move(i, l, since)` then says where each letter has got to: [dx, dy in ems, turn, size, opacity].
  function spell(g, r, t, move, { stroke = 0 } = {}) {
    const c = r.f.cut, up = c.a * 0.45;
    g.save(); g.translate(r.x, r.y); g.scale(r.f.w / c.w, r.f.h / c.h); g.translate(c.l - c.w / 2, c.a - c.h / 2); g.font = c.font; g.textBaseline = "alphabetic"; g.textAlign = "left"; g.lineJoin = "round"; g.lineWidth = stroke;
    r.glyphs.forEach((l, i) => {
      const since = t - l.t; if (since <= -0.1) return;
      const far = since < 0 ? 1 - (1 + since / 0.1) ** 2.2 : 0, give = since >= 0 && since < 0.4 ? 0.2 * Math.exp(-since / 0.08) * Math.cos(since * 28) : 0, z = 1 + 1.3 * far, [dx, dy, turn, s, a] = (move && move(i, l, Math.max(0, since))) || [0, 0, 0, 1, 1];
      if (a <= 0.01) return;
      g.save(); g.globalAlpha *= a; g.translate(l.mid + (l.cx - l.mid) * z * (1 + give) + dx * EM, -up + dy * EM); g.rotate(turn); g.scale(z * (1 + give) * s, z * (1 - give) * s);
      if (stroke) g.strokeText(l.s, -l.w / 2, up); else g.fillText(l.s, -l.w / 2, up);
      g.restore();
    });
    g.restore();
  }
  // Like a tape that's been played too often: everything leans in and out of tune.
  const warble = (t, much = 1) => (i, l, since) => { const k = much * clamp(since / 0.5); return [0.014 * k * Math.sin(t * 2.6 + i * 0.5), 0.078 * k * Math.sin(t * 2.6 + l.cx / 170), 0.07 * k * Math.cos(t * 2.6 + l.cx / 170), 1, 1]; };
  function ink(g, env, r, t, colour, shade, move = warble(t)) {
    const d = Math.min(r.f.h * 0.05, Math.min(env.W, env.H) * 0.016) * (1 + 1.6 * joltAt(r.words, t));
    if (shade) { g.save(); g.translate(d, d * 0.8); g.fillStyle = shade; spell(g, r, t, move); g.restore(); }
    g.fillStyle = colour; spell(g, r, t, move);
  }
  const isHeart = (w) => /^heart/i.test(w.text);

  // Each picture is only dyed once in a colour, and the ones not used for longest are let go.
  const made = new Map();
  function keep(key, make) {
    let c = made.get(key);
    if (c) made.delete(key); else c = make();
    made.set(key, c);
    if (made.size > 110) made.delete(made.keys().next().value);
    return c;
  }

  /* ---------- Balloons ---------- */

  // The pictures in `balloons/` are 3D models: two flat sheets of foil welded round the edge and pumped up until
  // they creased by themselves (see balloons/README.md). They're silver, and dyed here. Dark to light:
  const DYES = {
    red: ["#240408", "#640b12", "#b51e1c", "#e8432f", "#ff9a7e", "#fff4ec"],
    gold: ["#3a1c06", "#7c4710", "#cf8d22", "#f5c149", "#ffe08a", "#fffcec"],
    blue: ["#0e1c2c", "#274a64", "#5b93b0", "#97c8dc", "#c9e4ee", "#fafeff"],
    pewter: ["#1d1d1c", "#4a4a47", "#8b8a83", "#b9b7ad", "#deddd5", "#ffffff"], steel: ["#1b1e20", "#464b4e", "#83898b", "#adb3b3", "#d6dada", "#ffffff"], sand: ["#26211a", "#5c5242", "#a1937a", "#cbbfa4", "#e9e0cb", "#fffdf6"],
    soot: ["#100e0d", "#2f2b28", "#5c554f", "#857c74", "#b9b0a7", "#f3eee9"], ash: ["#141210", "#38332c", "#6a6153", "#938977", "#c4bbaa", "#f6f2ea"], lead: ["#0f1011", "#2c2e30", "#565a5d", "#7f8487", "#b4b9bb", "#f0f3f4"],
  };
  const STEPS = [0, 0.19, 0.38, 0.55, 0.76, 1], baths = new Map();
  function bath(dye) {
    if (!baths.has(dye)) {
      const stops = DYES[dye].map(rgb), t = new Uint32Array(256);
      for (let v = 0; v < 256; v++) { let i = 0; while (i < 4 && v / 255 > STEPS[i + 1]) i++; const k = (v / 255 - STEPS[i]) / (STEPS[i + 1] - STEPS[i]), c = stops[i].map((x, j) => Math.round(lerp(x, stops[i + 1][j], k))); t[v] = c[0] | (c[1] << 8) | (c[2] << 16); }
      baths.set(dye, t);
    }
    return baths.get(dye);
  }
  const stock = new Map(), shadows = new Map(), queue = new Map(); let busy = false, lately = -1e9;
  function fetchFoil(name) {
    let o = stock.get(name);
    if (!o) { o = { img: new Image(), ready: false }; stock.set(name, o); o.img.onerror = () => stock.delete(name); o.img.src = `balloons/${name}.webp`; o.img.decode().then(() => (o.ready = true), () => {}); }
    return o;
  }
  // The balloon in a colour, or null while it's still on its way.
  function dyed(name, dye, size = 0) {
    const o = fetchFoil(name), key = `${name}/${dye}/${size}`; if (!o.ready) return null;
    if (made.has(key)) return keep(key);
    lately = performance.now();
    return keep(key, () => {
      const { naturalWidth: w, naturalHeight: h } = o.img, k = size ? size / w : 1, raw = canvas(w * k, h * k), q = raw.getContext("2d", { willReadFrequently: true }), t = bath(dye);
      q.imageSmoothingQuality = "high"; q.drawImage(o.img, 0, 0, raw.width, raw.height); const pic = q.getImageData(0, 0, raw.width, raw.height), px = new Uint32Array(pic.data.buffer);
      for (let i = 0; i < px.length; i++) { const v = px[i]; if (v >>> 24) px[i] = t[v & 255] | (v & 0xff000000); }
      q.putImageData(pic, 0, 0); const c = canvas(raw.width, raw.height); c.getContext("2d").drawImage(raw, 0, 0); // a copy that's quick to draw
      if (!shadows.has(name)) { const one = FOIL[name] ? canvas(c.width / 3, c.height) : c; if (one !== c) one.getContext("2d").drawImage(c, -c.width / 3, 0); shadows.set(name, shade(one)); }
      c.shade = shadows.get(name); return c;
    });
  }
  // Dyeing takes a moment, so it's done ahead of time, one at a time.
  const idle = (go) => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 150 }) : setTimeout(go, 30));
  function work() {
    for (const [key, v] of queue) { if (made.has(key) || dyed(...v)) { queue.delete(key); break; } }
    if (queue.size) setTimeout(() => idle(work), 12); else busy = false;
  }
  function ahead(...v) { const key = `${v[0]}/${v[1]}/${v[2] || 0}`; fetchFoil(v[0]); if (!made.has(key)) queue.set(key, v); if (!busy) { busy = true; idle(work); } }
  const TURNS = 6, SMALL = 230, turned = (i) => `heart-${i}`; // thirteen pictures of it turning, 6 degrees apart
  // The pictures for a heart with this much air, turned this far: one, and how much of a second to lay over it.
  function pose(air, yaw) {
    const AIRS = [[0.12, "heart-flat"], [0.45, "heart-limp"], [0.75, "heart-soft"], [0.97, turned(TURNS)]];
    if (air < 0.97) { let i = 0; while (i < 3 && air > AIRS[i][0]) i++; const [hi, b] = AIRS[i], [lo, a] = AIRS[Math.max(0, i - 1)]; return [a, b, hi > lo ? clamp((air - lo) / (hi - lo)) : 0]; }
    const at = Math.max(0, Math.min(2 * TURNS, (yaw * 180) / Math.PI / 6 + TURNS)), i = Math.min(2 * TURNS - 1, Math.floor(at)), wide = (k) => Math.cos(((k - TURNS) * 6 * Math.PI) / 180); return [turned(i), turned(i + 1), at - i, wide(at) / wide(i), wide(at) / wide(i + 1)]; // drawn equally wide, or the edges would double
  }
  function warm() {
    const mid = turned(TURNS), out = Array.from({ length: 13 }, (_, i) => turned(i)).sort((a, b) => Math.abs(a.slice(6) - TURNS) - Math.abs(b.slice(6) - TURNS));
    for (const n of ["heart-flat", "heart-soft", mid, "cap-h", ..."hearotnspkluy"]) fetchFoil(n); // the first to be needed, and the letters
    for (const n of ["heart-flat", "heart-limp", "heart-soft", mid, "heart-huge"]) ahead(n, HIS);
    for (const n of out.slice(0, 7)) { ahead(n, HIS); ahead(n, HERS); }
    for (const dye of CROWDS.flat()) for (const i of [3, 5, 6, 7, 9]) ahead(turned(i), dye, SMALL);
    for (const n of ["heart-flat", "heart-limp", "heart-soft", ...out.slice(7)]) ahead(n, HERS);
    for (const n of ["heart-flat", "heart-limp", "heart-soft"]) for (const dye of CROWDS[1]) ahead(n, dye, SMALL);
    for (const n of out.slice(1, 9)) ahead(n, ANOTHER); ahead("heart-over", HIS);
  }
  // Its shadow on the paper behind.
  function shade(sprite) {
    const k = 84 / Math.max(sprite.width, sprite.height), P = 12, w = sprite.width * k + P * 2, h = sprite.height * k + P * 2; let from = canvas(w, h); from.getContext("2d").drawImage(sprite, P, P, sprite.width * k, sprite.height * k);
    for (const d of [3, 1.5]) { const c = canvas(w, h), q = c.getContext("2d"); let n = 0; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { q.globalAlpha = 1 / ++n; q.drawImage(from, x * d, y * d); } from = c; }
    const q = from.getContext("2d"); q.globalCompositeOperation = "source-in"; q.fillStyle = "#1c1614"; q.fillRect(0, 0, from.width, from.height); from.pad = P * 2;
    return from;
  }
  function cast(g, sprite, x, y, w, h, off, dark = 0.4) { const s = sprite.shade, px = (s.pad / (s.width - s.pad)) * w, py = (s.pad / (s.height - s.pad)) * h; g.save(); g.globalAlpha *= dark; g.imageSmoothingEnabled = true; g.drawImage(s, x - w / 2 - px / 2 + off * 0.7, y - h / 2 - py / 2 + off, w + px, h + py); g.restore(); }
  // A heart `size` across, its middle at x, y. `tilt` swings it, `air` is what's left in it, `plain` is quicker, for crowds.
  function hang(g, env, x, y, size, dye, { air = 1, yaw = 0, over = 0, tilt = 0, off, dark, sx = 1, sy = 1, plain = false } = {}) {
    if (size < 1 || x < -size * 2 || x > env.W + size * 2 || y < -size * 2 || y > env.H + size * 2) return;
    let [first, second, more, fit1 = 1, fit2 = 1] = pose(clamp(air), yaw); const px = plain ? SMALL : 0, big = size * Math.hypot(g.getTransform().a, g.getTransform().b) > 700;
    if (plain) { if (more > 0.5) { first = second; fit1 = fit2; } more = 0; }
    if (more > 0.98 || (more > 0.02 && first === second)) { first = second; fit1 = fit2; more = 0; }
    if (big && first === turned(TURNS) && more < 0.02 && !over) first = "heart-huge";
    const c = dyed(first, dye, px); if (!c) return;
    const [bx, by, bw, bh] = BOX.map((v) => v * size), at = (p, fat = 1) => { if (!p) return; g.save(); g.scale(sx * fat, sy); g.drawImage(p, bx, by, bw, bh); g.restore(); };
    g.save(); g.translate(x, y); g.rotate(tilt); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    if (dark !== 0) { g.save(); g.rotate(-tilt); const d = off ?? size * 0.09; g.translate(d * 0.7, d); g.rotate(tilt); cast(g, c, (bx + bw / 2) * sx, (by + bh / 2) * sy, bw * sx, bh * sy, 0, dark); g.restore(); }
    at(c, fit1); const extra = more > 0.02 && (made.has(`${second}/${dye}/${px}`) || performance.now() - lately > 30) && dyed(second, dye, px);
    if (extra) { g.globalAlpha *= more; at(extra, fit2); g.globalAlpha /= more; }
    if (over > 0.02) { g.globalAlpha *= clamp(over); at(dyed("heart-over", dye)); } // lit the other way up
    g.restore();
  }
  const knot = (x, y, size, tilt = 0) => { const d = size * NECK; return [x - Math.sin(tilt) * d, y + Math.cos(tilt) * d]; };
  // Ribbon between two points, with some slack in it.
  function ribbon(g, env, [x0, y0], [x1, y1], t, { slack = 0.2, colour = PALE, seed = 0 } = {}) {
    const m = small(env), n = 44, len = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / (len || 1), ny = (x1 - x0) / (len || 1), at = (i) => { const u = i / n, bow = Math.sin(u * Math.PI), s = bow * slack * Math.min(m * 0.16, len * 0.2) * Math.sin(u * Math.min(11, 3 + (len / m) * 11) - t * 1.7 + seed); return [lerp(x0, x1, u) + nx * s, lerp(y0, y1, u) + ny * s + bow * slack * len * 0.25 * Math.abs(ny)]; };
    g.save(); g.lineCap = g.lineJoin = "round";
    for (const [c, w, d] of [["rgba(28,22,20,.24)", 0.006, 0.014], [colour, 0.0055, 0], ["rgba(20,19,20,.34)", 0.0018, 0.0013]]) { g.strokeStyle = c; g.lineWidth = m * w; g.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = at(i); g[i ? "lineTo" : "moveTo"](x + d * m, y + d * m); } g.stroke(); }
    g.restore();
  }

  // Words as balloons, a letter each, blown up on the beat.
  function blow(words, dye, x, y, w, h, { give = 1.12 } = {}) {
    const r = row(words, ROUND, x, y, w, h, give), c = r.f.cut, sx = r.f.w / c.w, sy = r.f.h / c.h, base = r.y + (c.a - c.h / 2) * sy; let n = -1, k = 0;
    r.puffs = r.glyphs.map((l) => {
      k = l.n === n ? k + 1 : 0; n = l.n; const name = l.s.toLowerCase(), m = FOIL[l.s] || FOIL[name], x0 = r.x + (l.x + c.l - c.w / 2) * sx, X = EM * sx, Y = EM * sy; if (!m) return null;
      const file = FOIL[l.s] ? l.s.replace(/[A-Z]/, (u) => `cap-${u.toLowerCase()}`) : name; ahead(file, dye);
      return { file, dye, ch: l.s, font: c.font, sx, sy, x0, base, x: x0 + (m[0] + m[2] / 2) * X, y: base + (m[3] / 2 - m[1]) * Y, w: m[2] * X * 1.13, h: m[3] * Y * 1.08, t: l.t - 0.05 + Math.min(0.12, k * 0.022) };
    }).filter(Boolean);
    return r;
  }
  function float(g, env, r, t) {
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    r.puffs.forEach((p, i) => {
      const since = t - p.t; if (since <= -0.06) return; const c = dyed(p.file, p.dye);
      const u = clamp((since + 0.06) / 0.11), wob = Math.exp(-Math.max(0, since - 0.05) / 0.22), z = since < 0.05 ? lerp(0.2, 1.1, u) : 1 + 0.1 * wob * Math.cos((since - 0.05) * 21), fat = since < 0.05 ? 1 : 1 - 0.05 * wob * Math.sin((since - 0.05) * 21);
      // Each hangs by itself, turning a little in the draught.
      const at = clamp(0.5 + 0.42 * Math.sin(t * 1.15 + i * 0.9) + 0.35 * wob * Math.cos(since * 13)) * 2, first = Math.min(1, Math.floor(at)), more = at - first, fw = c ? c.width / 3 : 0;
      g.save(); g.translate(p.x, p.y + small(env) * 0.016 * Math.sin(t * 2.1 + i * 0.8)); g.rotate(0.065 * Math.sin(t * 1.7 + i * 1.3) + 0.1 * wob * Math.sin(since * 15) * (i % 2 ? 1 : -1)); g.scale(z * fat, z / fat);
      // Never leave a gap in a word: a letter whose picture isn't here yet is plain.
      if (!c) { g.translate(p.x0 - p.x, p.base - p.y); g.scale(p.sx, p.sy); g.font = p.font; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = DYES[p.dye][3]; g.fillText(p.ch, 0, 0); g.restore(); return; }
      cast(g, c, 0, 0, p.w, p.h, r.f.h * 0.07, 0.5); const w = p.w * (1 - 0.039 * (at - 1) ** 2), lay = (k, a) => { if (a < 0.02) return; const ww = k === 1 ? w : w / 0.961; g.globalAlpha = a; g.drawImage(c, k * fw, 0, fw, c.height, -ww / 2, -p.h / 2, ww, p.h); };
      lay(first, 1); lay(first + 1, more); g.restore();
    });
  }
  // A glint: four thin points of light.
  function star(g, x, y, r, a) { if (a <= 0.02) return; g.save(); g.translate(x, y); g.globalAlpha = clamp(a); g.fillStyle = "#fffdf2"; g.beginPath(); for (let i = 0; i < 8; i++) { const b = (i * Math.PI) / 4, q = i % 2 ? r * 0.09 : r * (i % 4 ? 0.7 : 1); g[i ? "lineTo" : "moveTo"](Math.sin(b) * q, -Math.cos(b) * q); } g.fill(); g.restore(); }

  /* ---------- The room ---------- */

  let total = 173;
  const late = (t) => inOut(clamp((t / total - 0.55) / 0.4)); // the evening gets on
  const GROUNDS = [["#dcdac6", "#b3b19b"], ["#c9d8d8", "#96adb0"], ["#efc466", "#d0953a"], ["#b25a3f", "#7c3826"], ["#4a595c", "#20282b"]];
  // Seamless paper with a lamp on it.
  function paper(g, env, t, way, { floor = 0 } = {}) {
    const { W, H } = env, [lit, dim] = GROUNDS[way], k = way === NIGHT ? 0 : late(t) * 0.32, R = Math.hypot(W, H), f = g.createRadialGradient(W * 0.36, H * 0.26, 0, W * 0.45, H * 0.4, R * 0.72);
    f.addColorStop(0, mix(lit, "#6b4a35", k)); f.addColorStop(1, mix(dim, "#241b1a", k)); g.fillStyle = f; g.fillRect(-W * 0.2, -H * 0.2, W * 1.4, H * 1.4);
    if (floor) { const y = H * floor, s = g.createLinearGradient(0, y - H * 0.1, 0, H * 1.1); s.addColorStop(0, "rgba(28,22,20,0)"); s.addColorStop(0.35, "rgba(28,22,20,.16)"); s.addColorStop(1, "rgba(28,22,20,.04)"); g.fillStyle = s; g.fillRect(-W * 0.2, y - H * 0.1, W * 1.4, H * 1.2 - y); }
  }
  const type = (way, t) => (way >= RED || (way !== SUN && late(t) > 0.7) ? PALE : INK), under = (way, t) => (type(way, t) === PALE ? "#1c1614" : null);
  const say = (g, env, rows, t, way, move) => rows.forEach((r) => ink(g, env, r, t, type(way, t), under(way, t), move));
  // A heartbeat: lub, dub.
  const beat = (t, p = 1.1) => { const b = (((t / p) % 1) + 1) % 1; return Math.exp(-b * 9) + 0.6 * Math.exp(-Math.abs(b - 0.27) * 15); };
  const hits = (words, t) => words.reduce((n, w) => n + (t >= w.start ? 1 : 0), 0);
  const spring = (s, f = 11, d = 4) => (s <= 0 ? 0 : 1 - Math.exp(-s * d) * Math.cos(s * f)); // 0 to 1, overshooting
  // Where the heart goes and where the words go.
  const sides = (env, flip) => (wide(env) ? { hx: env.W * (flip ? 0.26 : 0.75), hy: env.H * 0.45, size: env.H * 0.66, box: { x: env.W * (flip ? 0.49 : 0.055), y: env.H * 0.12, w: env.W * 0.46, h: env.H * 0.76 } } : { hx: env.W * 0.5, hy: env.H * 0.235, size: env.W * 0.84, box: { x: env.W * 0.05, y: env.H * 0.485, w: env.W * 0.9, h: env.H * 0.475 } });

  /* ---------- Scenes ---------- */

  const named = (title, from) => title.split(/\s+/).filter(Boolean).slice(0, 6).map((text, i) => ({ text, start: from + 0.6 + i * 0.7, end: from + 1.2 + i * 0.7, space: true }));

  // His heart, on its own ribbon, being pumped up while nobody sings.
  function alone(env, words, { shot }) {
    const { W, H } = env, m = small(env), x = W / 2, y = H * (wide(env) ? 0.42 : 0.43), size = m * (wide(env) ? 0.78 : 1.08);
    return (g, t, age) => {
      const puffs = clamp(age / 0.9) + clamp((age - 1.3) / 0.8) + clamp((age - 2.6) / 0.8), air = clamp(puffs / 3), full = age > 3.4 ? 1 + 0.03 * beat(t) : 1, s = size * lerp(0.5, 1, inOut(air)) * full, yaw = 0.42 * Math.sin(t * 0.7) * clamp((air - 0.9) / 0.1), yy = lerp(H * 0.8, y, inOut(air)) + H * 0.012 * Math.sin(t * 1.4), tilt = 0.05 * Math.sin(t * 1.1);
      paper(g, env, t, shot.way); ribbon(g, env, knot(x, yy, s, tilt, air), [x + W * 0.03 * Math.sin(t * 0.8), H * 1.12], t, { slack: 0.5 }); hang(g, env, x, yy, s, HIS, { air, yaw, tilt });
    };
  }

  // The title: two words in ink, and the one that counts in foil.
  function rise(env, words, { shot, title }) {
    const { W, H } = env, tall = !wide(env), set = words.length ? words : named(title, shot.from), at = set.findIndex(isHeart), lead = at > 0 ? set.slice(0, at) : [], rest = at < 0 ? set : set.slice(at);
    const top = lead.length ? lay(lead, { x: W * 0.08, y: H * (tall ? 0.08 : 0.08), w: W * 0.84, h: H * (tall ? 0.38 : 0.34) }, { most: tall ? 2 : 1, tallest: 1 }) : [], big = blow(rest, HIS, W / 2, H * (tall ? 0.68 : 0.67), W * (tall ? 0.94 : 0.88), H * (tall ? 0.42 : 0.46), { give: tall ? 1.6 : 1.12 });
    return (g, t) => { paper(g, env, t, shot.way); say(g, env, top, t, shot.way); float(g, env, big, t); };
  }

  // Asking. Her heart turns away, and half back.
  function ask(env, words, { shot }) {
    const { W, H } = env, s = sides(env, shot.n % 2), rows = lay(words, s.box, { most: wide(env) ? (words.length > 5 ? 4 : 2) : 3, tallest: 0.5 }), end = words[words.length - 1].start;
    return (g, t, age) => {
      const u = t - end, yaw = 0.7 * spring(u, 3.2, 1.1) * (shot.n % 2 ? -1 : 1), tilt = 0.13 * Math.sin(t * 1.9) - 0.07 * joltAt(words, t), y = s.hy + H * 0.02 * Math.sin(t * 2.3);
      paper(g, env, t, shot.way); ribbon(g, env, knot(s.hx, y, s.size, tilt), [s.hx + W * 0.04 * Math.sin(t * 0.7), H * 1.1], t, { slack: 0.5 }); hang(g, env, s.hx, y, s.size, HERS, { yaw, tilt }); say(g, env, rows, t, shot.way);
    };
  }

  // Feeling low: the air goes out of her heart, and it comes down.
  function low(env, words, { shot, until }) {
    const { W, H } = env, tall = !wide(env), s = sides(env), rows = lay(words, s.box, { most: tall ? 4 : 4 }), first = words[0].start, key = words.find((w) => /^low/i.test(w.text)) || words[words.length - 1];
    return (g, t) => {
      const u = clamp((t - first) / Math.max(1.2, key.start - first)), air = lerp(1, 0.12, inOut(u)), land = spring(t - key.start, 13, 6), y0 = s.hy, y1 = tall ? H * 0.34 : H * 0.57, y = lerp(y0, lerp(y0, y1, 0.55), inOut(u)) + (y1 - lerp(y0, y1, 0.55)) * land, tilt = 0.05 * Math.sin(t * 1.2) * (1 - land) + 0.34 * clamp(land);
      paper(g, env, t, shot.way, { floor: tall ? 0.45 : 0.86 }); hang(g, env, s.hx, y, s.size * lerp(1, 0.92, u), HERS, { air, tilt, yaw: 0.2 * u, sy: 1 - 0.1 * clamp(land), off: s.size * 0.05 });
      say(g, env, rows, t, shot.way, (i, l, since) => { const k = inOut(clamp((t - first - 0.6) / 3)); return [0, 0.09 * k * Math.sin(l.cx / 130) + 0.06 * k, 0.06 * k * Math.cos(l.cx / 130), 1, 1]; });
    };
  }

  // Nowhere to go: it hops from word to word and can't settle on any.
  function hop(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), rows = lay(words, { x: W * 0.07, y: H * (tall ? 0.13 : 0.27), w: W * 0.86, h: H * (tall ? 0.84 : 0.66) }, { most: tall ? 5 : 3, gap: tall ? 0.7 : 0.62 }), size = small(env) * (tall ? 0.32 : 0.25);
    const spots = rows.flatMap((r) => r.words.map((w) => { const c = r.f.cut, own = r.glyphs.filter((l) => Math.abs(l.t - w.start) < 0.001 || (l.t > w.start && l.t < w.end)), x = own.length ? own.reduce((a, l) => a + l.cx, 0) / own.length : c.w / 2; return { t: w.start, x: r.x + ((x + c.l - c.w / 2) * r.f.w) / c.w, y: r.y - r.f.h * 0.5 - size * 0.74 }; }));
    return (g, t) => {
      let i = -1; while (i < spots.length - 1 && spots[i + 1].t <= t) i++;
      const a = spots[i] || { t: spots[0].t - 0.6, x: -size, y: H * 0.1 }, b = spots[i + 1] || { t: a.t + 2.4, x: W + size * 1.4, y: H * 0.16 }, u = clamp((t - a.t) / Math.max(0.05, b.t - a.t)), x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u) - 4 * u * (1 - u) * Math.min(H * 0.2, H * 0.07 + Math.abs(b.x - a.x) * 0.18), s = t - a.t, sq = i >= 0 ? 0.2 * Math.exp(-s / 0.07) : 0;
      paper(g, env, t, shot.way); say(g, env, rows, t, shot.way, (k, l, since) => [0, 0.05 * Math.exp(-since / 0.12) * Math.cos(since * 25), 0, 1, 1]);
      ribbon(g, env, knot(x, y, size), [x - (b.x - a.x) * 0.08, y + size * 0.86], t, { slack: 0.3 }); hang(g, env, x, y, size, HERS, { air: 0.75, tilt: Math.sign(b.x - a.x) * 0.2 * Math.sin(u * Math.PI), yaw: Math.sign(b.x - a.x) * 0.3, sx: 1 + sq, sy: 1 - sq, off: size * 0.2 });
    };
  }

  // Bringing you down: every word is another weight on the string.
  function down(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), n = words.length, x = W / 2, gap = H * (tall ? 0.098 : 0.105), size = small(env) * (tall ? 0.62 : 0.4), rows = words.map((w, i) => row([w], ROUND, 0, 0, W * (i === n - 1 ? 0.7 : 0.6), gap * (i === n - 1 ? 1.3 : 0.92)));
    const drop = (H * (tall ? 0.16 : 0.15)) / n;
    return (g, t) => {
      let fall = 0; words.forEach((w) => (fall += drop * spring(t - w.start, 12, 5)));
      const y0 = H * (tall ? 0.07 : -0.08) + fall, swing = 0.05 * Math.sin(t * 2) + 0.05 * joltAt(words, t), k = hits(words, t), air = lerp(1, 0.35, clamp(fall / (drop * n)));
      paper(g, env, t, shot.way); const from = knot(x, y0, size, swing, air), last = from[1] + gap * (Math.max(1, k) + 0.1); if (k) ribbon(g, env, from, [x, last], t, { slack: 0.05 });
      hang(g, env, x, y0, size, HERS, { air, tilt: swing, yaw: 0.3 * Math.sin(t * 1.1), sy: 1 + 0.12 * joltAt(words, t) });
      rows.forEach((r, i) => { const s = t - words[i].start, y = from[1] + gap * (i + 0.72 + (i === n - 1 ? 0.12 : 0)) + gap * 0.25 * Math.exp(-Math.max(0, s) * 5) * Math.sin(Math.max(0, s) * 14), side = (i % 2 ? 1 : -1) * W * 0.012; g.save(); g.translate(x + side, y); g.rotate(0.035 * Math.sin(t * 2.2 - i * 0.6) * (1 + i * 0.3)); ink(g, env, { ...r, x: 0, y: 0 }, t, type(shot.way, t), null, null); g.restore(); });
    };
  }

  // The pitch: one pump for every word, until it hardly fits in the room.
  function lover(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), rows = lay(words, { x: W * (tall ? 0.05 : 0.09), y: H * (tall ? 0.07 : 0.14), w: W * (tall ? 0.9 : 0.82), h: H * (tall ? 0.86 : 0.7) }, { most: tall ? 4 : 2 }), m = small(env), second = words.some((w) => /^lover/i.test(w.text)), a = second ? (tall ? 1.5 : 1.05) : tall ? 0.7 : 0.45, b = second ? (tall ? 2.5 : 1.75) : tall ? 1.5 : 1.05;
    return (g, t) => {
      let p = 0; words.forEach((w) => (p += spring(t - w.start, 15, 7) / words.length)); const s = m * lerp(a, b, p) * (1 + 0.02 * beat(t)), y = H * (tall ? 0.49 : 0.53), tilt = 0.06 * Math.sin(t * 1.7), sq = 0.05 * joltAt(words, t);
      paper(g, env, t, shot.way); hang(g, env, W / 2, y, s, HIS, { air: clamp(0.5 + p * 0.6 + (second ? 0.4 : 0)), tilt, sx: 1 + sq, sy: 1 - sq });
      rows.forEach((r) => ink(g, env, r, t, PALE, "#2a0f0b", warble(t, 1.4)));
    };
  }

  // Sparkle: foil under a moving light. On a phone it's laid out sideways, and runs up the screen.
  function shine(on, words, { shot }) {
    const up = !wide(on), env = up ? { ...on, W: on.H, H: on.W } : on, { W, H, roll } = env, tall = false, key = words.findIndex((w) => /sparkle|^eyes/i.test(w.text)), at = key < 0 ? words.length - 1 : key > 0 && /^your/i.test(words[key - 1].text) ? key - 1 : key, lead = words.slice(0, at), core = words.slice(at);
    const top = lead.length ? lay(lead, { x: W * 0.1, y: H * (tall ? 0.24 : 0.09), w: W * 0.8, h: H * (tall ? 0.18 : 0.27) }, { most: tall ? 2 : 1, tallest: 1 }) : [], big = blow(core, shot.n % 2 ? HERS : ANOTHER, W / 2, H * 0.64, W * 0.92, H * (up ? 0.6 : 0.48), { give: up ? 1.35 : 1.12 }), m = small(env), hit = core[0].start;
    const lights = Array.from({ length: 15 }, () => ({ x: big.x + (roll() - 0.5) * big.f.w, y: big.y + (roll() - 0.5) * big.f.h * 0.9, p: roll() * TAU, v: 1.8 + roll() * 2.4, r: 0.03 + roll() * 0.06 }));
    return (g, t) => {
      paper(g, on, t, NIGHT); if (up) { g.translate(0, on.H); g.rotate(-Math.PI / 2); } say(g, env, top, t, NIGHT); float(g, env, big, t); if (t < hit) return;
      for (const l of lights) star(g, l.x, l.y, m * l.r * (1 + 1.2 * Math.exp(-(t - hit) * 3)), Math.max(0, Math.sin(t * l.v + l.p)) ** 7 + 0.7 * Math.exp(-(t - hit) * 4));
    };
  }

  // What could you lose? He lets go of the string.
  function lose(env, words, { shot, until }) {
    const { W, H } = env, tall = !wide(env), s = sides(env, true), rows = lay(words, s.box, { most: 3 }), go = words[words.length - 1].start + 0.25;
    return (g, t) => {
      const u = Math.max(0, t - go), up = u * u * H * 0.24, x = s.hx + W * 0.03 * Math.sin(u * 3) * clamp(u), y = s.hy + H * 0.012 * Math.sin(t * 1.5) * (1 - clamp(u)) - up, tilt = 0.05 * Math.sin(t * 1.4) + 0.12 * Math.sin(u * 4) * clamp(u), end = u > 0 ? [x - W * 0.01 + W * 0.02 * Math.sin(u * 5), y + s.size * 1.35] : [s.hx, H * 1.1];
      paper(g, env, t, shot.way); ribbon(g, env, knot(x, y, s.size, tilt), end, t * (u > 0 ? 2 : 1), { slack: 0.45 + clamp(u) * 0.5 }); hang(g, env, x, y, s.size, HIS, { tilt, yaw: 0.25 * Math.sin(t * 0.9 + u), off: s.size * (0.09 + 0.07 * u) }); say(g, env, rows, t, shot.way);
    };
  }

  // Follow her string, and somebody else's heart is on the end of it.
  function another(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), find = (re, not) => { const i = words.findIndex((w) => re.test(w.text)); return i < 0 ? not : i; }, end = words.length - 1, her = find(/^her/i, 0), by = Math.min(end, find(/^belong/i, end)), lead = words.slice(0, her), hers = words.slice(her, by), link = words.slice(by, end), whose = words.slice(end), m = small(env);
    const size = tall ? W * 0.62 : H * 0.44, y = H * (tall ? 0.27 : 0.35), A = hers.length ? row(hers, ROUND, W * (tall ? 0.5 : 0.255), H * (tall ? 0.585 : 0.82), W * (tall ? 0.92 : 0.4), H * (tall ? 0.15 : 0.22), tall ? 1.9 : 1.2) : null, D = link.length ? row(link, HAND, W * 0.5, H * (tall ? 0.695 : 0.7), W * (tall ? 0.66 : 0.36), H * (tall ? 0.065 : 0.07)) : null, B = blow(whose, ANOTHER, W * (tall ? 0.5 : 0.735), H * (tall ? 0.855 : 0.82), W * (tall ? 0.94 : 0.46), H * (tall ? 0.24 : 0.27), { give: tall ? 1.6 : 1.12 }), C = lead.length ? row(lead, HAND, W * (tall ? 0.5 : 0.5), H * (tall ? 0.06 : 0.075), W * (tall ? 0.8 : 0.5), H * (tall ? 0.07 : 0.09)) : null;
    const t1 = hers.length ? hers[0].start : words[0].start, t2 = link.length ? link[0].start : whose[0].start, t3 = whose[0].start;
    return (g, t) => {
      const come = spring(t - t3 + 0.12, 7, 3.4), pull = inOut(clamp((t - t2) / Math.max(0.4, t3 - t2))), side = inOut(clamp((t - t1 + 0.5) / 0.7)), bob = H * 0.02 * Math.sin(t * 2.1), bump = Math.exp(-Math.max(0, t - t3) * 4) * Math.sin(Math.max(0, t - t3) * 16);
      const gap = size * (tall ? 0.36 : 0.43), hx = lerp(W * 0.5, W * 0.5 - gap, Math.max(pull * 0.5, clamp(come))), gx = lerp(W * 1.35, W * 0.5 + gap, come), ht = 0.1 * Math.sin(t * 1.9) + 0.13 * clamp(come) - 0.1 * bump, gt = 0.1 * Math.sin(t * 1.9 + 0.7) - 0.13 * clamp(come) + 0.1 * bump;
      paper(g, env, t, shot.way);
      // His, on the way out.
      const rs = size * (tall ? 0.42 : 0.5), rx = lerp(W * (tall ? 0.14 : 0.13), -rs, inOut(clamp((t - t3 - 0.3) / 2.6))), ry = lerp(y, H * (tall ? 0.42 : 0.4), clamp(t - t3)); hang(g, env, rx, ry + bob, rs, HIS, { air: lerp(1, 0.4, clamp((t - t3) / 1.5)), tilt: -0.12 * clamp(t - t3), yaw: 0.6 });
      const k1 = knot(hx, y + bob, size, ht), k2 = knot(gx, y - bob, size, gt), meet = [W * 0.5, y + size * 0.78]; if (t > t2 - 0.1) { ribbon(g, env, k1, come > 0.5 ? meet : [lerp(k1[0], W * 1.1, pull), k1[1] + H * 0.09], t, { slack: 0.35 }); ribbon(g, env, k2, come > 0.5 ? meet : [gx - W * 0.2, k2[1] + H * 0.1], t, { slack: 0.35, seed: 2 }); } else ribbon(g, env, k1, [hx, y + size * 0.86], t, { slack: 0.2 });
      hang(g, env, gx, y - bob, size, ANOTHER, { tilt: gt, yaw: -0.35 }); hang(g, env, hx, y + bob, size * side, HERS, { tilt: ht, yaw: 0.35 * clamp(come) + 0.2 * Math.sin(t) * (1 - clamp(come)) });
      say(g, env, [C, A, D].filter(Boolean), t, shot.way); float(g, env, B, t);
    };
  }

  // No other heart will do. A room full of perfectly good ones, and he isn't looking.
  function others(env, words, { shot, title }) {
    const { W, H, roll } = env, tall = !wide(env), n = shot.n || 0, m = small(env), set = words.length ? words : named(title, shot.from), h = set.findIndex(isHeart), lead = h > 0 ? set.slice(0, h) : [], core = h < 0 ? set : [set[h]], rest = h < 0 ? [] : set.slice(h + 1), hit = core[0].start;
    const cols = tall ? 4 : 7, lines = tall ? 7 : 4, cw = W / (cols - 0.6), ch = H / (lines - 0.7), all = []; for (let j = 0; j < lines; j++) for (let i = 0; i < cols; i++) all.push({ x: (i + (j % 2 ? 0.15 : -0.2)) * cw + cw * 0.12 + (roll() - 0.5) * cw * 0.12, y: (j - 0.05) * ch + ch * 0.12 + (roll() - 0.5) * ch * 0.12, p: roll() * TAU, wait: roll() * 0.5, spin: (roll() - 0.5) * 3, side: roll() < 0.5 ? -1 : 1, tone: Math.floor(roll() * 3) });
    const size = Math.max(cw, ch) * 0.94, tones = CROWDS[n > 1 ? 1 : 0];
    const top = lead.length ? row(lead, ROUND, W / 2, H * (tall ? 0.19 : 0.18), W * (tall ? 0.92 : 0.6), H * (tall ? 0.2 : 0.18), tall ? 2 : 1.2) : null, big = blow(core, HERS, W / 2, H * (tall ? 0.5 : 0.515), W * (tall ? 0.96 : 0.72), H * (tall ? 0.34 : 0.46), { give: tall ? 1.7 : 1.12 }), foot = rest.length ? row(rest, ROUND, W / 2, H * (tall ? 0.82 : 0.865), W * (tall ? 0.9 : 0.6), H * (tall ? 0.22 : 0.17), tall ? 1.7 : 1.2) : null;
    return (g, t, age) => {
      const way = shot.way, s = t - hit; paper(g, env, t, way);
      for (const o of all) {
        const u = Math.max(0, s - o.wait * (n % 3 === 2 ? 2 : 0.7)), gone = u > 0, kind = n % 3; let x = o.x, y = o.y + H * 0.008 * Math.sin(t * 1.5 + o.p), tilt = 0.08 * Math.sin(t * 1.1 + o.p), air = 1, z = clamp((age + 0.15 - o.wait * 0.5) / 0.3);
        if (gone && kind === 0) { y += H * 0.95 * u * u - H * 0.12 * Math.sin(Math.min(1, u * 3) * Math.PI); tilt += o.spin * u; } // dropped
        if (gone && kind === 1) { y -= H * 0.55 * u * u; tilt += 0.3 * Math.sin(u * 5 + o.p) * Math.min(1, u); } // let go
        if (gone && kind === 2) { air = 1 - clamp(u / 1.1) * 0.9; y += H * 0.16 * u * u; tilt += o.side * 0.5 * clamp(u); z *= 1 - 0.25 * clamp(u); } // gone flat
        if (z > 0 && y < H * 1.3 && y > -H * 0.3) hang(g, env, x, y, size * out(z), tones[o.tone], { tilt, air, yaw: 0.3 * Math.sin(t * 0.6 + o.p), dark: 0.28, off: size * 0.07, plain: true });
      }
      const b = s > 0.5 ? 1 + 0.03 * beat(s) : 1; for (const r of [top, foot]) if (r) { g.save(); g.lineJoin = "round"; g.strokeStyle = PALE; if (type(way, t) === INK && r === top && s < 1.6) { g.globalAlpha = 1 - clamp((s - 0.6) / 1); spell(g, r, t, warble(t), { stroke: 46 }); g.globalAlpha = 1; } g.restore(); ink(g, env, r, t, type(way, t), under(way, t)); }
      g.save(); g.translate(big.x, big.y); g.scale(b, b); g.translate(-big.x, -big.y); float(g, env, big, t); g.restore();
    };
  }

  // Is it wrong? His heart goes over.
  function wrong(env, words, { shot }) {
    const { W, H } = env, s = sides(env), rows = lay(words, s.box, { most: 2, tallest: 0.5 }), hit = words[words.length - 1].start;
    return (g, t) => { const u = t - hit + 0.05, a = Math.PI * spring(u, 7, 3.2) + 0.05 * Math.sin(t * 1.4); paper(g, env, t, shot.way); if (u < 0) ribbon(g, env, knot(s.hx, s.hy, s.size, a), [s.hx, H * 1.1], t, { slack: 0.4 }); else ribbon(g, env, knot(s.hx, s.hy, s.size, a), [s.hx + s.size * 0.5, H * 1.1], t, { slack: 1.1 }); hang(g, env, s.hx, s.hy, s.size, HIS, { tilt: a, over: (1 - Math.cos(a)) / 2 }); say(g, env, rows, t, shot.way); };
  }

  // Could help you: his does the lifting.
  function help(env, words, { shot, until }) {
    const { W, H } = env, tall = !wide(env), s = sides(env, true), rows = lay(words, s.box, { most: tall ? 3 : 4 }), first = words[0].start, key = words.find((w) => /^help/i.test(w.text)) || words[words.length - 1], size = s.size * (tall ? 0.62 : 0.68);
    return (g, t) => {
      const u = inOut(clamp((t - first) / Math.max(1, key.start - first))), up = spring(t - key.start, 6, 2.6), y1 = lerp(H * (tall ? 0.24 : 0.4), H * (tall ? 0.15 : 0.23), u) + H * 0.01 * Math.sin(t * 1.5), y2 = lerp(H * (tall ? 0.46 : 1.02), H * (tall ? 0.38 : 0.73), clamp(up) + 0.06 * (up - clamp(up)) * 4), x2 = s.hx + W * 0.02 * Math.sin(t * 1.1), x1 = s.hx - W * 0.02, a = 0.05 * Math.sin(t * 1.3), b = lerp(0.3, 0.06 * Math.sin(t * 1.6), clamp(up));
      paper(g, env, t, shot.way); ribbon(g, env, knot(x1, y1, size, a), [x2, y2 - size * 0.18], t, { slack: 0.6 * (1 - clamp(up)) + 0.03 }); hang(g, env, x1, y1, size, HIS, { tilt: a, yaw: 0.25 * Math.sin(t) }); hang(g, env, x2, y2, size * 0.76, HERS, { tilt: b, air: lerp(0.15, 0.8, clamp(up)), yaw: -0.2 }); say(g, env, rows, t, shot.way);
    };
  }

  // Stubborn: every word shoves it, and it comes straight back.
  function stubborn(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), a = Math.max(0, words.findIndex((w) => /stubborn/i.test(w.text))), z = Math.max(a, words.findIndex(isHeart)) + 1, lead = words.slice(0, a), core = words.slice(a, z), rest = words.slice(z), size = small(env) * (tall ? 1.3 : 0.84), y = H * (tall ? 0.45 : 0.55);
    const rows = lay(core, { x: W * (tall ? 0.08 : 0.2), y: H * (tall ? 0.27 : 0.24), w: W * (tall ? 0.84 : 0.6), h: H * (tall ? 0.38 : 0.46) }, { most: 2 }), L = lead.length ? row(lead, HAND, W / 2, H * (tall ? 0.08 : 0.075), W * (tall ? 0.92 : 0.8), H * (tall ? 0.08 : 0.1), tall ? 1.5 : 1.2) : null, E = rest.length ? row(rest, HAND, W * (tall ? 0.5 : 0.74), H * (tall ? 0.88 : 0.86), W * (tall ? 0.8 : 0.36), H * (tall ? 0.1 : 0.1)) : null;
    return (g, t) => {
      let dx = 0, turn = 0; words.forEach((w, i) => { const s = t - w.start; if (s <= 0) return; const k = (i % 2 ? 1 : -1) * Math.exp(-s * 5) * Math.sin(s * 17); dx += k * W * 0.045; turn += k * 0.13; });
      paper(g, env, t, shot.way); hang(g, env, W / 2 + dx, y, size, HIS, { tilt: turn, sx: 1 - 0.05 * joltAt(words, t), sy: 1 + 0.03 * joltAt(words, t) }); say(g, env, [L, E].filter(Boolean), t, shot.way); g.save(); g.translate(dx * 0.6, 0); rows.forEach((r) => ink(g, env, r, t, PALE, "#2a0f0b", warble(t, 0.5))); g.restore();
    };
  }

  // Rambling away: somebody lets go of the neck.
  function ramble(env, words, { shot, until }) {
    const { W, H } = env, tall = !wide(env), m = small(env), rows = lay(words, { x: W * 0.07, y: H * (tall ? 0.24 : 0.3), w: W * 0.86, h: H * (tall ? 0.52 : 0.42) }, { most: tall ? 2 : 1, tallest: 1 }), off = words[Math.min(1, words.length - 1)].start + 0.3, size = m * (tall ? 0.62 : 0.5), over = Math.max(1.6, until - off - 0.5);
    const path = (u) => [W * (0.5 + 0.43 * Math.sin(u * 8.6 + 0.4) * (1 - 0.15 * u) + 0.07 * Math.sin(u * 23)) + W * 0.9 * clamp((u - 0.82) / 0.18) ** 2, H * (0.5 + 0.38 * Math.cos(u * 11.7 + 2.4) - 0.05 * Math.sin(u * 29))], P0 = path(0), all = []; let k = 0;
    rows.forEach((r) => { const c = r.f.cut, sx = r.f.w / c.w, sy = r.f.h / c.h; r.glyphs.forEach((l) => all.push({ l, c, sx, sy, i: k++, x: r.x + (l.cx + c.l - c.w / 2) * sx, y: r.y + (c.a - c.h / 2) * sy })); });
    return (g, t) => {
      const u = clamp((t - off) / over), e = u * (0.75 + 0.25 * u), wait = clamp((t - words[0].start + 0.3) / 0.5), way = shot.way; paper(g, env, t, way);
      g.save(); g.strokeStyle = type(way, t); g.globalAlpha = 0.5; g.lineWidth = m * 0.006; g.lineCap = "round"; g.setLineDash([m * 0.001, m * 0.022]); g.beginPath(); if (u > 0) for (let i = 0; i <= 70; i++) { const v = Math.max(0, e - 0.42) + (Math.min(e, 0.42) * i) / 70, [x, y] = path(v); g[i ? "lineTo" : "moveTo"](x, y); } g.stroke(); g.restore();
      // The letters get caught up behind it, the last one first.
      g.textBaseline = "alphabetic"; g.textAlign = "center";
      for (const o of all) {
        const since = t - o.l.t; if (since < -0.03) continue; const lag = 0.035 + (all.length - 1 - o.i) * 0.021, go = inOut(clamp((e - lag * 1.3) / 0.13)), [px, py] = path(Math.max(0, e - lag)), land = since < 0.4 ? 0.22 * Math.exp(-since / 0.08) * Math.cos(since * 28) : 0, x = lerp(o.x, px, go), y = lerp(o.y, py, go), z = lerp(1, tall ? 0.72 : 0.6, go);
        g.save(); g.translate(x, y); g.rotate(go * 0.5 * Math.sin(o.i + t * 5)); g.scale(o.sx * z * (1 + land), o.sy * z * (1 - land)); g.font = o.c.font; g.fillStyle = type(way, t); g.fillText(o.l.s, 0, 0); g.restore();
      }
      const [x, y] = path(e), [x2, y2] = path(Math.min(1, e + 0.012)), turn = u > 0 ? Math.atan2(y2 - y, x2 - x) + Math.PI / 2 : 0; hang(g, env, u > 0 ? x : lerp(P0[0], P0[0], 1), u > 0 ? y : lerp(-size, P0[1], out(wait)), size * lerp(1, 0.5, u) * (1 + 0.04 * Math.sin(t * 60) * clamp(u * 9)), HIS, { air: 1 - 0.85 * u, tilt: turn, off: m * 0.05 });
    };
  }

  // The end of the evening. Two of them go up together. One stays.
  function dusk(env, words, { shot, until }) {
    const { W, H } = env, tall = !wide(env), m = small(env), size = m * (tall ? 0.46 : 0.42);
    return (g, t, age) => {
      const u = clamp(age / Math.max(3, until - shot.from)), up = inOut(clamp((u - 0.05) / 0.62)), y = lerp(H * 0.27, -H * 0.5, up), sag = clamp(u / 0.45), rx = W * (tall ? 0.5 : 0.5), ry = lerp(H * 0.68, H * 0.7, spring(age - 0.5, 5, 2)), pulse = u < 0.93 ? beat(t, 1.1 + u * 1.7) * (1 - u) : 0, bx = W * 0.5 + W * 0.02 * Math.sin(t * 0.8);
      paper(g, env, t, NIGHT, { floor: 0.82 }); const k1 = knot(bx - size * 0.42, y, size, 0.12), k2 = knot(bx + size * 0.42, y - H * 0.01, size, -0.12), meet = [bx, y + size * 0.84]; ribbon(g, env, k1, meet, t, { slack: 0.35 }); ribbon(g, env, k2, meet, t, { slack: 0.35, seed: 2 });
      hang(g, env, bx + size * 0.42, y - H * 0.01, size, ANOTHER, { tilt: -0.12 + 0.03 * Math.sin(t), yaw: -0.35 }); hang(g, env, bx - size * 0.42, y, size, HERS, { tilt: 0.12 + 0.03 * Math.sin(t + 1), yaw: 0.35 });
      hang(g, env, rx, ry, size * (tall ? 1.1 : 1), HIS, { air: lerp(0.7, 0.05, sag), tilt: 0.3 * clamp(spring(age - 0.5, 5, 2)), sx: 1 + 0.05 * pulse, sy: 0.92 + 0.07 * pulse, off: size * 0.04, dark: 0.6 });
      const f = g.createRadialGradient(rx, ry, size * 0.3, rx, ry, Math.hypot(W, H) * lerp(1.1, 0.42, u)); f.addColorStop(0, "rgba(14,16,18,0)"); f.addColorStop(1, `rgba(14,16,18,${0.9 * u})`); g.fillStyle = f; g.fillRect(-W * 0.2, -H * 0.2, W * 1.4, H * 1.4); const last = clamp((u - 0.93) / 0.07); if (last) { g.fillStyle = `rgba(14,16,18,${last})`; g.fillRect(-W * 0.2, -H * 0.2, W * 1.4, H * 1.4); }
    };
  }

  /* ---------- The film ---------- */

  function script({ lines, duration }) {
    total = Math.max(30, duration);
    if (globalThis.document) warm();
    const shots = [], add = (s) => { const prev = shots[shots.length - 1]; if (prev && s.from <= prev.from) s.from = prev.from + 0.05; s.wipe = "cut"; s.thing = s.words.map((w) => w.text).join(" "); shots.push(s); }; // `thing`: get each of these ready beforehand
    const count = {}, nth = (k) => (count[k] = (count[k] ?? -1) + 1), LABEL = "No Other Heart";
    const wait = (from, until) => { const parts = [["alone", SUN], ["rise", CREAM], ["others", BLUE]], n = Math.max(1, Math.round((until - from) / 6.6)); for (let k = 0; k < n; k++) { const [scene, way] = parts[nth("wait") % 3]; add({ from: from + ((until - from) * k) / n, until: from + ((until - from) * (k + 1)) / n, scene, way, words: [], label: LABEL, n: 0 }); } };
    // Whole lines again, however they arrived.
    const whole = []; lines.forEach((l, i) => { const prev = whole[whole.length - 1], key = l.line ?? i; if (!l.words.length) return; const words = l.words.map((w) => ({ ...w, act: undefined })); if (prev && prev.key === key) { prev.words[prev.words.length - 1].space = true; prev.words.push(...words); prev.end = l.end; } else whole.push({ key, words, end: l.end, label: l.label, chorus: l.chorus }); });
    const PLOT = [[/belongs? to/, "another", [BLUE, CREAM, NIGHT]], [/no other heart/, "others", [SUN, RED, NIGHT]], [/wrong/, "wrong", [BLUE], /^to$/i, "help"], [/stubborn/, "stubborn", [CREAM], /^rambl/i, "ramble"], [/sparkle/, "shine", [NIGHT], /^right$/i, "shine"], [/lover boy/, "lover", [SUN, BLUE], /^lover$/i, "lover"], [/lose/, "lose", [BLUE, CREAM]], [/\blow\b/, "low", [BLUE]], [/place to go/, "hop", [CREAM]], [/you down/, "down", [SUN]]];
    whole.forEach((l, i) => {
      const next = whole[i + 1], text = l.words.map((w) => w.text).join(" ").toLowerCase(), [, scene, ways, cut, then] = PLOT.find(([re]) => re.test(text)) || [0, "ask", [CREAM, BLUE, SUN]], start = l.words[0].start, k = cut ? l.words.findIndex((w, j) => j && cut.test(w.text)) : -1, way = ways[nth(`way ${scene}`) % ways.length];
      if (!i && start > 5) wait(0, start - 0.2);
      const until = next ? next.words[0].start - 0.2 : duration, base = { label: l.label, chorus: l.chorus }, show = (scene, words, from, until) => add({ ...base, from: Math.max(0, from), until, scene, way, words, n: nth(scene) });
      if (k > 0) { const at = l.words[k].start - 0.13; show(scene, l.words.slice(0, k), start - 0.2, at); show(then, l.words.slice(k), at, until); } else show(scene, l.words, start - 0.2, until);
      if (next && next.words[0].start - l.end > 7) wait(l.end + 1.8, next.words[0].start - 0.2);
      if (!next && duration - l.end > 3) add({ from: l.end + 0.7, until: duration, scene: "dusk", way: NIGHT, words: [], label: LABEL });
    });
    return shots;
  }

  return {
    id: "heart", name: "No Other Heart",
    match: (title, artists) => /^no other heart\b/i.test(title) && artists.some((a) => /^mac demarco$/i.test(a)),
    casts: [{ loud: [ROUND], voice: HAND, odd: ROUND }],
    hits: ["slam"], knock: 0, shout: 0, gusto: 0, grit: 0.3, ways: [CREAM, BLUE, SUN, RED, NIGHT], wipes: ["cut"], odds: {}, titles: ["rise"],
    photos: [], inks: INKS, scenes: { alone, rise, ask, low, hop, down, lover, shine, lose, another, others, wrong, help, stubborn, ramble, dusk }, script,
  };
});
