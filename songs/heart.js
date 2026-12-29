// "No Other Heart" by Mac DeMarco, told with three foil balloons: his heart is red, hers is blue, and hers is
// tied to a gold one. They sag when she's low, get pumped up when he makes his pitch, and by the end his is the
// one left on the floor. The words that matter are balloons too. Nothing is a photo: each balloon is inflated,
// creased and lit here. The colours are from the "Another One" cover.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp, out, inOut, TAU, dice, setType, fit, joltAt } = kit;

  // Measured from the cover.
  const SKY = "#b9cbcc", HAZE = "#c7c6b2", LAKE = "#758d8d", DEEP = "#384447", BRICK = "#984b34", GOLD = "#e1ae47", INK = "#141314", PALE = "#f4f1e4";
  const HIS = [205, 52, 38], HERS = [122, 172, 194], ANOTHER = [236, 170, 52], CROWDS = [[[176, 172, 156], [160, 160, 152], [190, 180, 156]], [[108, 100, 92], [126, 116, 102], [92, 90, 90]]];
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
    if (box.h > box.w) tallest = Math.min(tallest, 0.27); // on a phone, short words would tower over the ones that matter
    let best = null;
    for (let n = 1; n <= Math.min(most, words.length); n++) {
      const size = words.reduce((a, w) => a + w.text.length + 1, 0) / n, sets = [[]]; let have = 0;
      words.forEach((w, i) => { if (sets.length < n && sets[sets.length - 1].length && (have + w.text.length / 2 > size * sets.length || words.length - i <= n - sets.length)) sets.push([]); sets[sets.length - 1].push(w); have += w.text.length + 1; });
      const types = sets.map((s) => setType(s, face, false)), high = types.map((ty) => { const c = ty.cut(4); return Math.min((box.w * c.h) / c.w, box.h * tallest); }), sum = high.reduce((a, b) => a + b, 0), k = Math.min(1, box.h / sum);
      let y = box.y + (box.h - sum * k) * (box.foot ?? 0.5), area = 0;
      const rows = sets.map((s, i) => { const h = high[i] * k, r = row(s, face, 0, y + h / 2, box.w, h * gap); r.x = box.x + (box.left ? r.f.w / 2 : box.w / 2); y += h; area += r.f.w * r.f.h; return r; });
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
  const warble = (t, much = 1) => (i, l, since) => { const k = much * clamp(since / 0.5); return [0.012 * k * Math.sin(t * 2.6 + i * 0.5), 0.05 * k * Math.sin(t * 2.2 + l.cx / 170), 0.045 * k * Math.cos(t * 2.2 + l.cx / 170), 1, 1]; };
  function ink(g, env, r, t, colour, shade, move = warble(t)) {
    const d = Math.min(r.f.h * 0.05, Math.min(env.W, env.H) * 0.016) * (1 + 1.6 * joltAt(r.words, t));
    if (shade) { g.save(); g.translate(d, d * 0.8); g.fillStyle = shade; spell(g, r, t, move); g.restore(); }
    g.fillStyle = colour; spell(g, r, t, move);
  }
  const isHeart = (w) => /^heart/i.test(w.text);

  /* ---------- Foil ---------- */

  // Blow up a flat shape: solve for how far each point rises when the edges are held, which is what a balloon does.
  function inflate(mask) {
    const W = mask.width, H = mask.height, k = Math.min(1, 280 / Math.max(W, H)), w = Math.ceil(W * k) + 2, h = Math.ceil(H * k) + 2, c = canvas(w, h), q = c.getContext("2d", { willReadFrequently: true });
    q.imageSmoothingQuality = "high"; q.drawImage(mask, 1, 1, w - 2, h - 2);
    const d = q.getImageData(0, 0, w, h).data, u = new Float32Array(w * h), inside = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (d[i * 4 + 3] > 110) inside.push(i); }
    for (let n = 0; n < 110; n++) for (let j = 0; j < inside.length; j++) { const i = inside[j]; u[i] += 1.86 * ((u[i - 1] + u[i + 1] + u[i - w] + u[i + w] + 1) / 4 - u[i]); }
    return { u, w, h, k };
  }
  // The room it reflects: a big window up on the left, a strip light on the right, a pale ceiling and a dark floor line.
  const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  function room(x, y, z) {
    const win = step(0.38, 0.2, Math.abs(x + 0.46)) * step(0.34, 0.17, Math.abs(y + 0.52)) * (0.75 + 0.25 * step(0.012, 0.03, Math.abs(x + 0.46))), strip = step(0.13, 0.05, Math.abs(x - 0.72)) * step(0.62, 0.4, Math.abs(y + 0.05));
    return [0.24 + 0.5 * step(0.25, -0.9, y) + 0.32 * step(0.3, 0.95, y) - 0.12 * step(0.3, 0.05, Math.abs(y - 0.22)) + 0.14 * z, win * 1.15 + strip * 0.55];
  }
  const wave = (s) => Math.sin(s) * 0.5 + Math.sin(s * 2.3 + 1.7) * 0.32 + Math.sin(s * 0.47 + 0.6) * 0.45;
  // Ripples along whichever way the seam (`tx`, `ty`) is running here.
  const RUNS = [0, 1, 2, 3].map((i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);
  function crimp(x, y, tx, ty) { let s = 0, all = 0; for (const [a, b] of RUNS) { const m = (tx * a + ty * b) ** 6; if (m > 0.02) { s += m * wave((x * a + y * b) * 66 + a * 9); all += m; } } return all ? s / all : 0; }
  // `air` 1 is full, 0 is flat; `yaw` turns it to one side, `roll` turns the light instead of the shape.
  function foil(mask, puff, tint, { air = 1, yaw = 0, roll = 0, crease = 1 } = {}) {
    const W = mask.width, H = mask.height, { u, w, h, k } = puff, c = canvas(W, H), q = c.getContext("2d", { willReadFrequently: true }); q.drawImage(mask, 0, 0);
    const pic = q.getImageData(0, 0, W, H), d = pic.data, deep = lerp(0.3, 0.86, air), size = Math.min(w, h), cy = Math.cos(yaw), sy = Math.sin(yaw), cr = Math.cos(roll), sr = Math.sin(roll), A = (0.2 + 0.5 * (1 - air)) * crease;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
      if (d[i + 3] < 4) continue;
      const fx = x * k + 1, fy = y * k + 1, x0 = Math.min(w - 3, Math.max(1, fx | 0)), y0 = Math.min(h - 3, Math.max(1, fy | 0)), ax = fx - x0, ay = fy - y0, j = y0 * w + x0;
      const at = (a, b, e, f) => (a * (1 - ax) + b * ax) * (1 - ay) + (e * (1 - ax) + f * ax) * ay;
      const v = at(u[j], u[j + 1], u[j + w], u[j + w + 1]), gx = at(u[j + 1] - u[j - 1], u[j + 2] - u[j], u[j + w + 1] - u[j + w - 1], u[j + w + 2] - u[j + w]) / 2, gy = at(u[j + w] - u[j - w], u[j + w + 1] - u[j - w + 1], u[j + 2 * w] - u[j], u[j + 2 * w + 1] - u[j + 1]) / 2;
      const rise = Math.sqrt(2 * v) + 0.35, g = Math.hypot(gx, gy) + 1e-6, tx = -gy / g, ty = gx / g;
      // Creases run in from the seam and fade towards the middle; with less air they reach further.
      const near = Math.exp(-rise / (size * lerp(0.2, 0.062, air))), fold = near < 0.01 ? 0 : A * near * crimp(fx / size, fy / size, tx, ty) + (1 - air) ** 1.5 * 0.3 * wave((fx * 0.8 + fy * 0.55) / size * 13 + 2 * Math.sin((fy / size) * 9));
      let nx = (-gx / rise) * deep + tx * fold, ny = (-gy / rise) * deep + ty * fold; const n = 1 / Math.hypot(nx, ny, 1); nx *= n; ny *= n; let nz = n;
      const ox = nx; nx = ox * cy + nz * sy; nz = nz * cy - ox * sy; if (nz < 0.05) nz = 0.05;
      const px = nx * cr - ny * sr, py = nx * sr + ny * cr, [l, hot] = room(2 * nz * px, 2 * nz * py, 2 * nz * nz - 1), rim = (1 - nz) ** 3 * 0.3, seam = step(0.9, 0.35, rise) * 0.3;
      for (let m = 0; m < 3; m++) { const a = tint[m] * (l * 1.35 - seam + rim) + (255 - tint[m] * 0.25) * hot * 0.72; d[i + m] = 255 * (1 - Math.exp(-a / 175)) * 1.18; }
    }
    q.putImageData(pic, 0, 0);
    const done = canvas(W, H); done.getContext("2d").drawImage(c, 0, 0); // a copy that's quick to draw
    return done;
  }
  const HEART = 400;
  const shapes = new Map(); // by size: the ones in a crowd needn't be big
  function heartShape(size) {
    if (shapes.has(size)) return shapes.get(size);
    const mask = canvas(size, size), q = mask.getContext("2d"), s = size / 35.5; q.translate(size / 2, size * 0.462); q.fillStyle = "#fff"; q.beginPath();
    for (let i = 0; i <= 160; i++) { const a = (TAU * i) / 160, x = 16.6 * Math.sin(a) ** 3, y = -(13 * Math.cos(a) - 4.6 * Math.cos(2 * a) - 1.7 * Math.cos(3 * a) - 0.7 * Math.cos(4 * a)); q[i ? "lineTo" : "moveTo"](x * s, y * s); }
    q.fill(); q.beginPath(); q.moveTo(-0.7 * s, 15 * s); q.lineTo(-1.25 * s, 18.4 * s); q.lineTo(1.25 * s, 18.4 * s); q.lineTo(0.7 * s, 15 * s); q.fill();
    shapes.set(size, { mask, puff: inflate(mask) });
    return shapes.get(size);
  }

  // The same balloon in the same light is only made once.
  const made = new Map();
  function keep(key, make) {
    let c = made.get(key);
    if (c) made.delete(key); else c = make();
    made.set(key, c);
    if (made.size > 150) made.delete(made.keys().next().value);
    return c;
  }
  const near = (v, s) => Math.round(v / s) * s;
  // Making one takes a few hundredths of a second, which shows. So they're made ahead, one at a time, and if
  // the right one still isn't there, the nearest that is stands in for it.
  const queue = new Map(); let busy = false, lately = -1e9;
  const idle = (go) => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 120 }) : setTimeout(go, 24));
  function work() {
    const [key, v] = queue.entries().next().value || []; if (!v) { busy = false; return; }
    queue.delete(key); if (!made.has(key)) render(key, v);
    idle(work);
  }
  const keyOf = (v) => `${v.tint}/${v.a}/${v.y}/${v.r}/${v.size}`;
  function render(key, v) { return keep(key, () => { const { mask, puff } = heartShape(v.size), c = foil(mask, puff, v.tint, { air: v.a, yaw: v.y, roll: v.r }); c.v = v; shade(c); lately = performance.now(); return c; }); }
  function plan(tint, { air = 1, yaw = 0, roll = 0, size = HEART }) { return { tint, a: near(clamp(air), 0.125), y: near(Math.max(-0.75, Math.min(0.75, yaw)), 0.15), r: near(roll, 0.35), size }; }
  function ahead(tint, how) { const v = plan(tint, how), key = keyOf(v); if (!made.has(key)) queue.set(key, v); if (!busy && queue.size) { busy = true; idle(work); } }
  function heart(tint, how) {
    const v = plan(tint, how), key = keyOf(v); if (made.has(key)) return keep(key);
    let best = null, miss = Infinity;
    if (performance.now() - lately < 90) for (const c of made.values()) if (c.v && c.v.tint === tint && c.v.size === v.size) { const d = 2 * Math.abs(c.v.a - v.a) + Math.abs(c.v.y - v.y) + 0.3 * Math.abs(c.v.r - v.r); if (d < miss) { miss = d; best = c; } }
    if (!best) return render(key, v);
    ahead(tint, how); return best;
  }
  function warm() {
    const turns = [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45, 0.6, 0.75, -0.6, -0.75], airs = [0.875, 0.75, 0.625, 0.5, 0.375, 0.25, 0.125];
    for (const air of [0, ...airs]) ahead(HIS, { air });
    for (const yaw of turns.slice(0, 7)) { ahead(HIS, { yaw }); ahead(HERS, { yaw }); }
    for (const tint of CROWDS.flat()) for (const yaw of [0, 0.3, -0.3, 0.6, -0.6]) ahead(tint, { yaw, size: 190 });
    for (const air of airs) ahead(HERS, { air }); ahead(ANOTHER, { yaw: -0.3 });
    for (const yaw of turns.slice(7)) ahead(HERS, { yaw });
    for (let i = 1; i < 11; i++) ahead(HIS, { roll: i * 0.35 });
  }
  // Its shadow on the paper behind.
  const shade = (sprite) => (sprite.shade ||= (() => {
    const k = 84 / Math.max(sprite.width, sprite.height), P = 12, w = sprite.width * k + P * 2, h = sprite.height * k + P * 2; let from = canvas(w, h); from.getContext("2d").drawImage(sprite, P, P, sprite.width * k, sprite.height * k);
    for (const d of [3, 1.5]) { const c = canvas(w, h), q = c.getContext("2d"); let n = 0; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { q.globalAlpha = 1 / ++n; q.drawImage(from, x * d, y * d); } from = c; }
    const q = from.getContext("2d"); q.globalCompositeOperation = "source-in"; q.fillStyle = "#1c1614"; q.fillRect(0, 0, from.width, from.height); from.k = k; from.pad = P * 2;
    return from;
  })());
  function cast(g, sprite, x, y, w, h, off, dark = 0.4) { const s = shade(sprite), px = (s.pad / s.k / sprite.width) * w, py = (s.pad / s.k / sprite.height) * h; g.save(); g.globalAlpha *= dark; g.imageSmoothingEnabled = true; g.drawImage(s, x - w / 2 - px / 2 + off * 0.7, y - h / 2 - py / 2 + off, w + px, h + py); g.restore(); }
  // A heart `size` across, its middle at x, y. `tilt` swings it, `air` is what's left in it.
  function hang(g, env, x, y, size, tint, { air = 1, yaw = 0, roll = 0, tilt = 0, off, dark, sx = 1, sy = 1, px = HEART } = {}) {
    if (size < 1 || x < -size * 2 || x > env.W + size * 2 || y < -size * 2 || y > env.H + size * 2) return;
    const c = heart(tint, { air, yaw, roll, size: px }), w = size * 1.06 * sx * (1 - 0.13 * Math.abs(yaw)), h = size * 1.06 * sy * lerp(0.93, 1, clamp(air));
    g.save(); g.translate(x, y); if (dark !== 0) { g.save(); g.rotate(tilt); cast(g, c, 0, 0, w, h, off ?? size * 0.09, dark); g.restore(); }
    g.rotate(tilt); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(c, -w / 2, -h / 2, w, h); g.restore();
  }
  const knot = (x, y, size, tilt = 0, air = 1) => { const d = size * 0.47 * lerp(0.93, 1, air); return [x - Math.sin(tilt) * d, y + Math.cos(tilt) * d]; };
  // Ribbon between two points, with some slack in it.
  function ribbon(g, env, [x0, y0], [x1, y1], t, { slack = 0.2, colour = PALE, seed = 0 } = {}) {
    const m = small(env), n = 26, len = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / (len || 1), ny = (x1 - x0) / (len || 1), at = (i) => { const u = i / n, bow = Math.sin(u * Math.PI), s = bow * slack * Math.min(m * 0.16, len * 0.2) * Math.sin(u * Math.min(11, 3 + (len / m) * 11) - t * 1.7 + seed); return [lerp(x0, x1, u) + nx * s, lerp(y0, y1, u) + ny * s + bow * slack * len * 0.25 * Math.abs(ny)]; };
    g.save(); g.lineCap = g.lineJoin = "round";
    for (const [c, w, d] of [["rgba(28,22,20,.28)", 0.0075, 0.012], [colour, 0.0075, 0], ["rgba(20,19,20,.3)", 0.002, 0.0016]]) { g.strokeStyle = c; g.lineWidth = m * w; g.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = at(i); g[i ? "lineTo" : "moveTo"](x + d * m, y + d * m); } g.stroke(); }
    g.restore();
  }

  // Words as balloons. Each is blown up on its beat; `air` as for the hearts.
  function blow(words, tint, x, y, w, h, { give = 1.2, air = 1, face = ROUND } = {}) {
    const r = row(words, face, x, y, w, h, give), c = r.f.cut, sx = r.f.w / c.w, sy = r.f.h / c.h, k = Math.min(1.6, 330 / r.f.h, 1000 / r.f.w), groups = [];
    r.glyphs.forEach((l) => { const o = groups[groups.length - 1]; if (o && o.n === l.n) o.set.push(l); else groups.push({ n: l.n, set: [l] }); });
    r.puffs = groups.map(({ set }) => {
      const a = set[0].x * sx, b = (set[set.length - 1].x + set[set.length - 1].w) * sx, pad = r.f.h * 0.16, ww = b - a + pad * 2, hh = r.f.h + pad * 2, left = r.x + (c.l - c.w / 2) * sx + a - pad, top = r.y - r.f.h / 2 - pad;
      const sprite = (left_) => keep(`${set.map((l) => l.s).join("")}/${tint}/${Math.round(ww * k)}x${Math.round(hh * k)}/${left_}`, () => { const m = canvas(ww * k, hh * k), q = m.getContext("2d"); q.scale(k, k); q.translate(pad - a, pad + c.a * sy); q.scale(sx, sy); q.font = c.font; q.fillStyle = q.strokeStyle = "#fff"; q.lineJoin = "round"; q.lineWidth = 9; for (const l of set) { q.fillText(l.s, l.x, 0); q.strokeText(l.s, l.x, 0); } return foil(m, inflate(m), tint, { air: left_ }); });
      return { sprite, x: left + ww / 2, y: top + hh / 2, w: ww, h: hh, t: set[0].t };
    });
    r.puffs.forEach((p) => shade(p.sprite(near(clamp(air), 0.25)))); r.air = air; return r;
  }
  function float(g, env, r, t, move) {
    r.puffs.forEach((p, i) => {
      const since = t - p.t; if (since <= -0.06) return;
      const u = clamp((since + 0.06) / 0.1), z = since < 0.04 ? lerp(0.15, 1.12, u) : 1 + 0.12 * Math.exp(-(since - 0.04) / 0.11) * Math.cos((since - 0.04) * 24), [dx, dy, turn, air = r.air, sy = 1] = (move && move(i, p, Math.max(0, since))) || [0, 0, 0], c = p.sprite(near(clamp(air), 0.25));
      const sway = 0.018 * Math.sin(t * 1.6 + i * 1.3), up = small(env) * 0.006 * Math.sin(t * 1.9 + i);
      g.save(); g.translate(p.x + dx, p.y + dy + up); g.save(); g.rotate(turn + sway); g.scale(z, z * sy); cast(g, c, 0, 0, p.w, p.h, r.f.h * 0.09, 0.42); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(c, -p.w / 2, -p.h / 2, p.w, p.h); g.restore(); g.restore();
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
    if (floor) { const y = H * floor, s = g.createLinearGradient(0, y - H * 0.1, 0, H * 1.1); s.addColorStop(0, "rgba(28,22,20,0)"); s.addColorStop(0.35, "rgba(28,22,20,.16)"); s.addColorStop(1, "rgba(28,22,20,.04)"); g.fillStyle = s; g.fillRect(-W * 0.2, y - H * 0.1, W * 1.4, H * 0.5); }
  }
  const type = (way, t) => (way >= RED || (way !== SUN && late(t) > 0.7) ? PALE : INK), under = (way, t) => (type(way, t) === PALE ? "#1c1614" : null);
  const say = (g, env, rows, t, way, move) => rows.forEach((r) => ink(g, env, r, t, type(way, t), under(way, t), move));
  // A heartbeat: lub, dub.
  const beat = (t, p = 1.1) => { const b = (((t / p) % 1) + 1) % 1; return Math.exp(-b * 9) + 0.6 * Math.exp(-Math.abs(b - 0.27) * 15); };
  const hits = (words, t) => words.reduce((n, w) => n + (t >= w.start ? 1 : 0), 0);
  const spring = (s, f = 11, d = 4) => (s <= 0 ? 0 : 1 - Math.exp(-s * d) * Math.cos(s * f)); // 0 to 1, overshooting
  // Where the heart goes and where the words go.
  const sides = (env, flip) => (wide(env) ? { hx: env.W * (flip ? 0.26 : 0.75), hy: env.H * 0.45, size: env.H * 0.66, box: { x: env.W * (flip ? 0.49 : 0.055), y: env.H * 0.12, w: env.W * 0.46, h: env.H * 0.76 } } : { hx: env.W * 0.5, hy: env.H * 0.29, size: env.W * 0.72, box: { x: env.W * 0.08, y: env.H * 0.55, w: env.W * 0.84, h: env.H * 0.33 } });

  /* ---------- Scenes ---------- */

  const named = (title, from) => title.split(/\s+/).filter(Boolean).slice(0, 6).map((text, i) => ({ text, start: from + 0.6 + i * 0.7, end: from + 1.2 + i * 0.7, space: true }));

  // His heart, on its own ribbon, being pumped up while nobody sings.
  function alone(env, words, { shot }) {
    const { W, H } = env, m = small(env), x = W / 2, y = H * 0.45, size = m * (wide(env) ? 0.8 : 0.86);
    return (g, t, age) => {
      const puffs = clamp(age / 0.9) + clamp((age - 1.3) / 0.8) + clamp((age - 2.6) / 0.8), air = clamp(puffs / 3), full = age > 3.4 ? 1 + 0.03 * beat(t) : 1, s = size * lerp(0.34, 1, inOut(air)) * full, yaw = 0.3 * Math.sin(t * 0.7), yy = lerp(H * 0.8, y, inOut(air)) + H * 0.012 * Math.sin(t * 1.4), tilt = 0.05 * Math.sin(t * 1.1);
      paper(g, env, t, shot.way); ribbon(g, env, knot(x, yy, s, tilt, air), [x + W * 0.03 * Math.sin(t * 0.8), H * 1.12], t, { slack: 0.5 }); hang(g, env, x, yy, s, HIS, { air, yaw, tilt });
    };
  }

  // The title: two words in ink, and the one that counts in foil.
  function rise(env, words, { shot, title }) {
    const { W, H } = env, tall = !wide(env), set = words.length ? words : named(title, shot.from), at = set.findIndex(isHeart), lead = at > 0 ? set.slice(0, at) : [], rest = at < 0 ? set : set.slice(at);
    const top = lead.length ? lay(lead, { x: W * 0.08, y: H * (tall ? 0.24 : 0.08), w: W * 0.84, h: H * (tall ? 0.2 : 0.34) }, { most: tall ? 2 : 1, tallest: 1 }) : [], big = blow(rest, HIS, W / 2, H * (tall ? 0.58 : 0.67), W * 0.88, H * (tall ? 0.26 : 0.46));
    return (g, t) => { paper(g, env, t, shot.way); say(g, env, top, t, shot.way); float(g, env, big, t, () => [0, 0, 0]); };
  }

  // Asking. Her heart turns away, and half back.
  function ask(env, words, { shot }) {
    const { W, H } = env, s = sides(env, shot.n % 2), rows = lay(words, s.box, { most: wide(env) ? (words.length > 5 ? 4 : 2) : 3, tallest: 0.5 }), end = words[words.length - 1].start;
    return (g, t, age) => {
      const u = t - end, yaw = 0.7 * spring(u, 3.2, 1.1) * (shot.n % 2 ? -1 : 1), tilt = 0.06 * Math.sin(t * 1.3) - 0.05 * joltAt(words, t), y = s.hy + H * 0.014 * Math.sin(t * 1.5);
      paper(g, env, t, shot.way); ribbon(g, env, knot(s.hx, y, s.size, tilt), [s.hx + W * 0.04 * Math.sin(t * 0.7), H * 1.1], t, { slack: 0.5 }); hang(g, env, s.hx, y, s.size, HERS, { yaw, tilt }); say(g, env, rows, t, shot.way);
    };
  }

  // Feeling low: the air goes out of her heart, and it comes down.
  function low(env, words, { shot, until }) {
    const { W, H } = env, tall = !wide(env), s = sides(env), rows = lay(words, s.box, { most: tall ? 4 : 4 }), first = words[0].start, key = words.find((w) => /^low/i.test(w.text)) || words[words.length - 1];
    return (g, t) => {
      const u = clamp((t - first) / Math.max(1.2, key.start - first)), air = lerp(1, 0.12, inOut(u)), land = spring(t - key.start, 13, 6), y0 = s.hy, y1 = tall ? H * 0.36 : H * 0.7, y = lerp(y0, lerp(y0, y1, 0.55), inOut(u)) + (y1 - lerp(y0, y1, 0.55)) * land, tilt = 0.05 * Math.sin(t * 1.2) * (1 - land) + 0.34 * clamp(land);
      paper(g, env, t, shot.way, { floor: tall ? 0.45 : 0.86 }); hang(g, env, s.hx, y, s.size * lerp(1, 0.92, u), HERS, { air, tilt, yaw: 0.2 * u, sy: 1 - 0.1 * clamp(land), off: s.size * 0.05 });
      say(g, env, rows, t, shot.way, (i, l, since) => { const k = inOut(clamp((t - first - 0.6) / 3)); return [0, 0.09 * k * Math.sin(l.cx / 130) + 0.06 * k, 0.06 * k * Math.cos(l.cx / 130), 1, 1]; });
    };
  }

  // Nowhere to go: it hops from word to word and can't settle on any.
  function hop(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), rows = lay(words, { x: W * 0.07, y: H * (tall ? 0.22 : 0.27), w: W * 0.86, h: H * (tall ? 0.62 : 0.66) }, { most: tall ? 5 : 3, gap: 0.62 }), size = small(env) * (tall ? 0.24 : 0.25);
    const spots = rows.flatMap((r) => r.words.map((w) => { const c = r.f.cut, own = r.glyphs.filter((l) => Math.abs(l.t - w.start) < 0.001 || (l.t > w.start && l.t < w.end)), x = own.length ? own.reduce((a, l) => a + l.cx, 0) / own.length : c.w / 2; return { t: w.start, x: r.x + ((x + c.l - c.w / 2) * r.f.w) / c.w, y: r.y - r.f.h * 0.5 - size * 0.62 }; }));
    return (g, t) => {
      let i = -1; while (i < spots.length - 1 && spots[i + 1].t <= t) i++;
      const a = spots[i] || { t: spots[0].t - 0.6, x: -size, y: H * 0.1 }, b = spots[i + 1] || { t: a.t + 2.4, x: W + size * 1.4, y: H * 0.16 }, u = clamp((t - a.t) / Math.max(0.05, b.t - a.t)), x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u) - 4 * u * (1 - u) * Math.min(H * 0.2, H * 0.07 + Math.abs(b.x - a.x) * 0.18), s = t - a.t, sq = i >= 0 ? 0.2 * Math.exp(-s / 0.07) : 0;
      paper(g, env, t, shot.way); say(g, env, rows, t, shot.way, (k, l, since) => [0, 0.05 * Math.exp(-since / 0.12) * Math.cos(since * 25), 0, 1, 1]);
      ribbon(g, env, knot(x, y, size), [x - (b.x - a.x) * 0.08, y + size * 0.86], t, { slack: 0.3 }); hang(g, env, x, y, size, HERS, { air: 0.75, tilt: Math.sign(b.x - a.x) * 0.2 * Math.sin(u * Math.PI), yaw: Math.sign(b.x - a.x) * 0.3, sx: 1 + sq, sy: 1 - sq, off: size * 0.2 });
    };
  }

  // Bringing you down: every word is another weight on the string.
  function down(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), n = words.length, x = W / 2, gap = H * (tall ? 0.1 : 0.11), size = small(env) * (tall ? 0.62 : 0.4), rows = words.map((w, i) => row([w], ROUND, 0, 0, W * (i === n - 1 ? 0.7 : 0.6), gap * (i === n - 1 ? 1.3 : 0.92)));
    const drop = (H * (tall ? 0.16 : 0.15)) / n;
    return (g, t) => {
      let fall = 0; words.forEach((w) => (fall += drop * spring(t - w.start, 12, 5)));
      const y0 = H * (tall ? 0.09 : -0.01) + fall, swing = 0.05 * Math.sin(t * 2) + 0.05 * joltAt(words, t), k = hits(words, t), air = lerp(1, 0.35, clamp(fall / (drop * n)));
      paper(g, env, t, shot.way); const from = knot(x, y0, size, swing, air), last = from[1] + gap * (Math.max(1, k) + 0.1); if (k) ribbon(g, env, from, [x, last], t, { slack: 0.05 });
      hang(g, env, x, y0, size, HERS, { air, tilt: swing, yaw: 0.3 * Math.sin(t * 1.1), sy: 1 + 0.12 * joltAt(words, t) });
      rows.forEach((r, i) => { const s = t - words[i].start, y = from[1] + gap * (i + 0.72 + (i === n - 1 ? 0.12 : 0)) + gap * 0.25 * Math.exp(-Math.max(0, s) * 5) * Math.sin(Math.max(0, s) * 14), side = (i % 2 ? 1 : -1) * W * 0.012; g.save(); g.translate(x + side, y); g.rotate(0.035 * Math.sin(t * 2.2 - i * 0.6) * (1 + i * 0.3)); ink(g, env, { ...r, x: 0, y: 0 }, t, type(shot.way, t), null, null); g.restore(); });
    };
  }

  // The pitch: one pump for every word, until it hardly fits in the room.
  function lover(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), rows = lay(words, { x: W * 0.09, y: H * (tall ? 0.24 : 0.14), w: W * 0.82, h: H * (tall ? 0.5 : 0.7) }, { most: tall ? 4 : 2 }), m = small(env), second = words.some((w) => /^lover/i.test(w.text)), a = second ? 1.05 : 0.45, b = second ? 1.75 : 1.05;
    return (g, t) => {
      let p = 0; words.forEach((w) => (p += spring(t - w.start, 15, 7) / words.length)); const s = m * lerp(a, b, p) * (1 + 0.02 * beat(t)), y = H * (tall ? 0.49 : 0.53), tilt = 0.06 * Math.sin(t * 1.7), sq = 0.05 * joltAt(words, t);
      paper(g, env, t, shot.way); hang(g, env, W / 2, y, s, HIS, { air: clamp(0.5 + p * 0.6 + (second ? 0.4 : 0)), tilt, yaw: 0.35 * Math.sin(t * 1.3), sx: 1 + sq, sy: 1 - sq });
      rows.forEach((r) => ink(g, env, r, t, PALE, "#2a0f0b", warble(t, 1.4)));
    };
  }

  // Sparkle: foil under a moving light.
  function shine(env, words, { shot }) {
    const { W, H, roll } = env, tall = !wide(env), key = words.findIndex((w) => /sparkle|^eyes/i.test(w.text)), at = key < 0 ? words.length - 1 : key > 0 && /^your/i.test(words[key - 1].text) ? key - 1 : key, lead = words.slice(0, at), core = words.slice(at);
    const top = lead.length ? lay(lead, { x: W * 0.1, y: H * (tall ? 0.24 : 0.09), w: W * 0.8, h: H * (tall ? 0.18 : 0.27) }, { most: tall ? 2 : 1, tallest: 1 }) : [], big = blow(core, shot.n % 2 ? HERS : ANOTHER, W / 2, H * (tall ? 0.56 : 0.64), W * 0.92, H * (tall ? 0.24 : 0.48)), m = small(env), hit = core[0].start;
    const lights = Array.from({ length: 26 }, () => ({ x: big.x + (roll() - 0.5) * big.f.w, y: big.y + (roll() - 0.5) * big.f.h * 0.9, p: roll() * TAU, v: 1.8 + roll() * 2.4, r: 0.03 + roll() * 0.06 }));
    return (g, t) => {
      paper(g, env, t, NIGHT); say(g, env, top, t, NIGHT); float(g, env, big, t); if (t < hit) return;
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
    const size = tall ? W * 0.5 : H * 0.5, y = H * (tall ? 0.33 : 0.33), A = hers.length ? row(hers, ROUND, W * (tall ? 0.5 : 0.255), H * (tall ? 0.61 : 0.82), W * (tall ? 0.76 : 0.4), H * (tall ? 0.1 : 0.22)) : null, D = link.length ? row(link, HAND, W * 0.5, H * (tall ? 0.695 : 0.7), W * 0.36, H * (tall ? 0.045 : 0.07)) : null, B = blow(whose, ANOTHER, W * (tall ? 0.5 : 0.735), H * (tall ? 0.8 : 0.82), W * (tall ? 0.9 : 0.46), H * (tall ? 0.16 : 0.27)), C = lead.length ? row(lead, HAND, W * (tall ? 0.5 : 0.5), H * (tall ? 0.09 : 0.075), W * 0.5, H * (tall ? 0.05 : 0.09)) : null;
    const t1 = hers.length ? hers[0].start : words[0].start, t2 = link.length ? link[0].start : whose[0].start, t3 = whose[0].start;
    return (g, t) => {
      const come = spring(t - t3 + 0.12, 7, 3.4), pull = inOut(clamp((t - t2) / Math.max(0.4, t3 - t2))), side = inOut(clamp((t - t1 + 0.5) / 0.7)), bob = H * 0.012 * Math.sin(t * 1.4), bump = Math.exp(-Math.max(0, t - t3) * 4) * Math.sin(Math.max(0, t - t3) * 16);
      const gap = size * (tall ? 0.36 : 0.43), hx = lerp(W * 0.5, W * 0.5 - gap, Math.max(pull * 0.5, clamp(come))), gx = lerp(W * 1.35, W * 0.5 + gap, come), ht = 0.05 * Math.sin(t * 1.2) + 0.13 * clamp(come) - 0.1 * bump, gt = 0.04 * Math.sin(t * 1.3 + 1) - 0.13 * clamp(come) + 0.1 * bump;
      paper(g, env, t, shot.way);
      // His, on the way out.
      const rs = size * (tall ? 0.42 : 0.5), rx = lerp(W * (tall ? 0.14 : 0.13), -rs, inOut(clamp((t - t3 - 0.3) / 2.6))), ry = lerp(y, H * (tall ? 0.42 : 0.4), clamp(t - t3)); hang(g, env, rx, ry + bob, rs, HIS, { air: lerp(1, 0.4, clamp((t - t3) / 1.5)), tilt: -0.12 * clamp(t - t3), yaw: 0.6 });
      const k1 = knot(hx, y + bob, size, ht), k2 = knot(gx, y - bob, size, gt), meet = [W * 0.5, y + size * 0.63]; if (t > t2 - 0.1) { ribbon(g, env, k1, come > 0.5 ? meet : [lerp(k1[0], W * 1.1, pull), k1[1] + H * 0.09], t, { slack: 0.35 }); ribbon(g, env, k2, come > 0.5 ? meet : [gx - W * 0.2, k2[1] + H * 0.1], t, { slack: 0.35, seed: 2 }); } else ribbon(g, env, k1, [hx, y + size * 0.72], t, { slack: 0.2 });
      hang(g, env, gx, y - bob, size, ANOTHER, { tilt: gt, yaw: -0.35 }); hang(g, env, hx, y + bob, size * side, HERS, { tilt: ht, yaw: 0.35 * clamp(come) + 0.2 * Math.sin(t) * (1 - clamp(come)) });
      say(g, env, [C, A, D].filter(Boolean), t, shot.way); float(g, env, B, t);
    };
  }

  // No other heart will do. A room full of perfectly good ones, and he isn't looking.
  function others(env, words, { shot, title }) {
    const { W, H, roll } = env, tall = !wide(env), n = shot.n || 0, m = small(env), set = words.length ? words : named(title, shot.from), h = set.findIndex(isHeart), lead = h > 0 ? set.slice(0, h) : [], core = h < 0 ? set : [set[h]], rest = h < 0 ? [] : set.slice(h + 1), hit = core[0].start;
    const cols = tall ? 4 : 7, lines = tall ? 7 : 4, cw = W / (cols - 0.6), ch = H / (lines - 0.7), all = []; for (let j = 0; j < lines; j++) for (let i = 0; i < cols; i++) all.push({ x: (i + (j % 2 ? 0.15 : -0.2)) * cw + cw * 0.12 + (roll() - 0.5) * cw * 0.12, y: (j - 0.05) * ch + ch * 0.12 + (roll() - 0.5) * ch * 0.12, p: roll() * TAU, wait: roll() * 0.5, spin: (roll() - 0.5) * 3, side: roll() < 0.5 ? -1 : 1, tone: Math.floor(roll() * 3) });
    const size = Math.max(cw, ch) * 0.94, tones = CROWDS[n > 1 ? 1 : 0];
    const top = lead.length ? row(lead, ROUND, W / 2, H * (tall ? 0.31 : 0.18), W * (tall ? 0.84 : 0.6), H * (tall ? 0.11 : 0.18)) : null, big = blow(core, HERS, W / 2, H * (tall ? 0.51 : 0.515), W * (tall ? 0.92 : 0.72), H * (tall ? 0.24 : 0.46)), foot = rest.length ? row(rest, ROUND, W / 2, H * (tall ? 0.7 : 0.865), W * (tall ? 0.7 : 0.6), H * (tall ? 0.1 : 0.17)) : null;
    return (g, t, age) => {
      const way = shot.way, s = t - hit; paper(g, env, t, way);
      for (const o of all) {
        const u = Math.max(0, s - o.wait * (n % 3 === 2 ? 2 : 0.7)), gone = u > 0, kind = n % 3; let x = o.x, y = o.y + H * 0.008 * Math.sin(t * 1.5 + o.p), tilt = 0.08 * Math.sin(t * 1.1 + o.p), air = 1, z = clamp((age + 0.15 - o.wait * 0.5) / 0.3);
        if (gone && kind === 0) { y += H * 0.95 * u * u - H * 0.12 * Math.sin(Math.min(1, u * 3) * Math.PI); tilt += o.spin * u; } // dropped
        if (gone && kind === 1) { y -= H * 0.55 * u * u; tilt += 0.3 * Math.sin(u * 5 + o.p) * Math.min(1, u); } // let go
        if (gone && kind === 2) { air = 1 - clamp(u / 1.1) * 0.9; y += H * 0.16 * u * u; tilt += o.side * 0.5 * clamp(u); z *= 1 - 0.25 * clamp(u); } // gone flat
        if (z > 0 && y < H * 1.3 && y > -H * 0.3) hang(g, env, x, y, size * out(z), tones[o.tone], { tilt, air: near(air, 0.25), yaw: near(0.5 * Math.sin(t * 0.6 + o.p), 0.3), dark: 0.28, off: size * 0.07, px: 190 });
      }
      const b = s > 0.5 ? 1 + 0.03 * beat(s) : 1; for (const r of [top, foot]) if (r) { g.save(); g.lineJoin = "round"; g.strokeStyle = PALE; if (type(way, t) === INK && r === top && s < 1.6) { g.globalAlpha = 1 - clamp((s - 0.6) / 1); spell(g, r, t, warble(t), { stroke: 46 }); g.globalAlpha = 1; } g.restore(); ink(g, env, r, t, type(way, t), under(way, t)); }
      g.save(); g.translate(big.x, big.y); g.scale(b, b); g.translate(-big.x, -big.y); float(g, env, big, t); g.restore();
    };
  }

  // Is it wrong? His heart goes over.
  function wrong(env, words, { shot }) {
    const { W, H } = env, s = sides(env), rows = lay(words, s.box, { most: 2, tallest: 0.5 }), hit = words[words.length - 1].start;
    return (g, t) => { const u = t - hit + 0.05, a = Math.PI * spring(u, 7, 3.2) + 0.05 * Math.sin(t * 1.4); paper(g, env, t, shot.way); if (u < 0) ribbon(g, env, knot(s.hx, s.hy, s.size, a), [s.hx, H * 1.1], t, { slack: 0.4 }); else ribbon(g, env, knot(s.hx, s.hy, s.size, a), [s.hx + s.size * 0.5, H * 1.1], t, { slack: 1.1 }); hang(g, env, s.hx, s.hy, s.size, HIS, { tilt: a, roll: a }); say(g, env, rows, t, shot.way); };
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
    const { W, H } = env, tall = !wide(env), a = Math.max(0, words.findIndex((w) => /stubborn/i.test(w.text))), z = Math.max(a, words.findIndex(isHeart)) + 1, lead = words.slice(0, a), core = words.slice(a, z), rest = words.slice(z), size = small(env) * (tall ? 0.95 : 0.98), y = H * (tall ? 0.5 : 0.52);
    const rows = lay(core, { x: W * (tall ? 0.08 : 0.2), y: H * (tall ? 0.38 : 0.24), w: W * (tall ? 0.84 : 0.6), h: H * (tall ? 0.2 : 0.46) }, { most: 2 }), L = lead.length ? row(lead, HAND, W / 2, H * (tall ? 0.16 : 0.075), W * 0.8, H * (tall ? 0.055 : 0.1)) : null, E = rest.length ? row(rest, HAND, W * (tall ? 0.5 : 0.74), H * (tall ? 0.84 : 0.86), W * (tall ? 0.5 : 0.36), H * (tall ? 0.055 : 0.1)) : null;
    return (g, t) => {
      let dx = 0, turn = 0; words.forEach((w, i) => { const s = t - w.start; if (s <= 0) return; const k = (i % 2 ? 1 : -1) * Math.exp(-s * 5) * Math.sin(s * 17); dx += k * W * 0.045; turn += k * 0.13; });
      paper(g, env, t, shot.way); hang(g, env, W / 2 + dx, y, size, HIS, { tilt: turn, yaw: 0.12 * Math.sin(t * 0.8), sx: 1 - 0.05 * joltAt(words, t), sy: 1 + 0.03 * joltAt(words, t) }); say(g, env, [L, E].filter(Boolean), t, shot.way); g.save(); g.translate(dx * 0.6, 0); rows.forEach((r) => ink(g, env, r, t, PALE, "#2a0f0b", warble(t, 0.5))); g.restore();
    };
  }

  // Rambling away: somebody lets go of the neck.
  function ramble(env, words, { shot, until }) {
    const { W, H } = env, tall = !wide(env), m = small(env), rows = lay(words, { x: W * 0.07, y: H * (tall ? 0.36 : 0.3), w: W * 0.86, h: H * (tall ? 0.28 : 0.42) }, { most: tall ? 2 : 1, tallest: 1 }), off = words[Math.min(1, words.length - 1)].start + 0.3, size = m * 0.5, over = Math.max(1.6, until - off - 0.5);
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
      const u = clamp(age / Math.max(3, until - shot.from)), up = inOut(clamp((u - 0.05) / 0.62)), y = lerp(H * 0.32, -H * 0.5, up), sag = clamp(u / 0.45), rx = W * (tall ? 0.5 : 0.5), ry = lerp(H * 0.72, H * 0.77, spring(age - 0.5, 5, 2)), pulse = u < 0.93 ? beat(t, 1.1 + u * 1.7) * (1 - u) : 0, bx = W * 0.5 + W * 0.02 * Math.sin(t * 0.8);
      paper(g, env, t, NIGHT, { floor: 0.82 }); const k1 = knot(bx - size * 0.42, y, size, 0.12), k2 = knot(bx + size * 0.42, y - H * 0.01, size, -0.12), meet = [bx, y + size * 0.68]; ribbon(g, env, k1, meet, t, { slack: 0.35 }); ribbon(g, env, k2, meet, t, { slack: 0.35, seed: 2 });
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
    hits: ["slam"], knock: 0.4, shout: 0, gusto: 0, grit: 0.7, ways: [CREAM, BLUE, SUN, RED, NIGHT], wipes: ["cut"], odds: {}, titles: ["rise"],
    photos: [], inks: INKS, scenes: { alone, rise, ask, low, hop, down, lover, shine, lose, another, others, wrong, help, stubborn, ramble, dusk }, script,
  };
});
