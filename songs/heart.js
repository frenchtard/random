// "No Other Heart" by Mac DeMarco: an afternoon at the lake on the cover of "Another One", from noon to
// the last light. There are no pictures in it. The water is worked out as it goes, and the words float on
// it, sink in it, or are reflected as something else.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp, out, inOut, TAU, dice, setType, fit, joltAt } = kit;

  // Measured from the cover: sky, haze, lake, pebbles, a brick red shoe and a yellow charm.
  const SKY = "#b9cbcc", HAZE = "#c7c6b2", LAKE = "#758d8d", DEEP = "#384447", BED = "#473827", BRICK = "#984b34", SAND = "#c4a479", GOLD = "#e1ae47", INK = "#141314", PALE = "#eef1e8";
  const [AIR, WATER, SUN] = [0, 1, 2];
  const INKS = [
    { ground: HAZE, hero: INK, a: BRICK, b: LAKE, mode: "source-over" },
    { ground: DEEP, hero: PALE, a: INK, b: GOLD, mode: "source-over" },
    { ground: GOLD, hero: INK, a: BRICK, b: HAZE, mode: "source-over" },
  ];
  const wide = (env) => env.W > env.H * 0.95;
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], clamp(k)))).join(",")})`; };

  // The sun goes down over the second half of the song.
  let total = 173;
  const late = (t) => inOut(clamp((t / total - 0.42) / 0.5));
  const pale = (t) => mix(PALE, "#f6dfb4", late(t));

  /* ---------- The lake ---------- */

  const N = 256, NOON = ["#1c2325", "#2b3639", DEEP, "#586868", LAKE, "#93a9a6", SKY, "#f4f6ee"].map(rgb), DUSK = ["#100e0f", "#1b1a1c", "#33302e", BED, "#7a4a2c", "#b5773f", GOLD, "#fff0c4"].map(rgb);
  let swell = null, pic = null, pool = null, tones = null, tonesAt = -1;
  // Two sheets of waves that repeat without a seam. Their crests lie mostly across the picture.
  function waves() {
    if (swell) return swell;
    swell = [5, 23].map((seed) => {
      const roll = dice(seed), set = Array.from({ length: 16 }, (_, i) => { const f = 2 + Math.floor(roll() * (6 + i)); return [Math.round((roll() - 0.5) * f * 1.1), f + 2, roll() * TAU, 1 / (f + 5)]; }), h = new Float32Array(N * N);
      let most = 0;
      for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { let s = 0; for (const [a, b, p, m] of set) s += m * Math.sin((TAU * (a * x + b * y)) / N + p); h[i] = s; most = Math.max(most, Math.abs(s)); }
      for (let i = 0; i < h.length; i++) h[i] /= most;
      return h;
    });
    return swell;
  }
  const pack = (c) => (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
  const along = (ramp, u) => { const v = clamp(u) * (ramp.length - 1), k = Math.min(ramp.length - 2, Math.floor(v)); return ramp[k].map((c, j) => lerp(c, ramp[k + 1][j], v - k)); };
  function shades(dusk) {
    const at = Math.round(dusk * 60);
    if (at !== tonesAt) { tonesAt = at; tones = new Uint32Array(256); for (let i = 0; i < 256; i++) { const a = along(NOON, i / 255), b = along(DUSK, i / 255); tones[i] = pack(a.map((v, j) => lerp(v, b[j], (at / 60) * 0.9))); } }
    return tones;
  }
  const EDGE = 0.09; // it reaches past the edges, since the picture moves
  // Sky down to `hor` (a share of the height; below 0 is water only), then the lake, running at `flow`.
  function lake(g, env, t, { hor = 0.45, dim = 0, glare = 0.6, flow = 1, sun = 0.5, dusk = late(t) } = {}) {
    const { W, H } = env, bw = Math.round(Math.sqrt((56000 * W) / H)), bh = Math.round(56000 / bw);
    if (!pool || pool.width !== bw || pool.height !== bh) { pool = canvas(bw, bh); pic = pool.getContext("2d").createImageData(bw, bh); }
    const px = new Uint32Array(pic.data.buffer), [n1, n2] = waves(), tone = shades(dusk), mid = bw * 0.5;
    const top = rgb("#9fbac0").map((v, j) => lerp(v, rgb("#3c4448")[j], dusk)), low = rgb("#d2d2be").map((v, j) => lerp(v, rgb("#dc9a4c")[j], dusk));
    for (let y = 0, i = 0; y < bh; y++) {
      const fy = (y / bh) * (1 + 2 * EDGE) - EDGE;
      if (fy < hor) { const u = clamp((fy + EDGE) / (hor + EDGE)) ** 1.5, c = pack(top.map((v, j) => lerp(v, low[j], u))); for (let x = 0; x < bw; x++) px[i++] = c; continue; }
      const d = (fy - hor) / (1 + EDGE - hor), z = 1 / (d + 0.075), v1 = z * 108 + t * 14 * flow, v2 = z * 80 + t * 9 * flow, a = Math.floor(v1), b = Math.floor(v2), ka = v1 - a, kb = v2 - b;
      const r1 = (a & 255) * N, r2 = ((a + 1) & 255) * N, r3 = (b & 255) * N, r4 = ((b + 1) & 255) * N, su = (z * 215) / bw, hard = 0.12 + 0.3 * clamp(d * 3), base = lerp(0.68, 0.36, d ** 0.55) - dim * (0.4 + 0.6 * d), away = 0.05 + 0.3 * d, drift = t * 3.2 * flow;
      for (let x = 0; x < bw; x++) {
        const u1 = ((x - mid) * su + drift + 9000) & 255, u2 = ((x - mid) * su * 0.77 - drift * 0.6 + 9000) & 255;
        const s = n1[r1 + u1] * (1 - ka) + n1[r2 + u1] * ka + n2[r3 + u2] * (1 - kb) + n2[r4 + u2] * kb;
        let l = base + hard * s * 0.62;
        if (glare) { const q = (x / bw - sun) / away; if (q > -2.4 && q < 2.4) { const lit = glare * Math.exp(-q * q); l += lit * 0.12; if (s > 0.3) l += lit * (s - 0.3) * 1.5; } }
        px[i++] = tone[l <= 0 ? 0 : l >= 1 ? 255 : (l * 255) | 0];
      }
    }
    pool.getContext("2d").putImageData(pic, 0, 0);
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "medium";
    g.drawImage(pool, -W * EDGE, -H * EDGE, W * (1 + 2 * EDGE), H * (1 + 2 * EDGE));
  }

  // The shallows: pebbles a long way out of focus.
  let stones = null;
  function pebbles() {
    if (stones) return stones;
    const w = 300, h = 110, roll = dice(12), hues = [BED, BED, "#5a4b31", "#6b5e46", "#887447", SAND, "#2b251e", "#2b251e", "#7c4a33", "#3f4034"].map(rgb), dots = Array.from({ length: 420 }, () => { const y = roll(); return { x: roll() * w, y: y * h, r: 0.6 + y, c: hues[Math.floor(roll() * hues.length)] }; });
    stones = canvas(w, h); const q = stones.getContext("2d"), im = q.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      let a = 1e9, b = 1e9, who = dots[0];
      for (const p of dots) { const dx = (x - p.x) / p.r / 1.6, dy = (y - p.y) / p.r, m = dx * dx + dy * dy; if (m < a) { b = a; a = m; who = p; } else if (m < b) b = m; }
      const edge = clamp((Math.sqrt(b) - Math.sqrt(a)) / 2.6), lit = 0.3 + 0.75 * edge;
      for (let j = 0; j < 3; j++) im.data[i + j] = who.c[j] * lit;
      im.data[i + 3] = 255 * clamp(y / 45);
    }
    q.putImageData(im, 0, 0);
    const far = canvas(w / 3.4, h / 3.4); far.getContext("2d").drawImage(stones, 0, 0, far.width, far.height); // and out of focus
    return (stones = far);
  }

  // The lake cut open: air above `level` (in px), water below, darker the deeper it gets. `bed` is where the bottom is.
  const lip = (env, x, t) => env.H * (0.012 * Math.sin((x / env.W) * 7 + t * 1.5) + 0.007 * Math.sin((x / env.W) * 17 - t * 2.2));
  function surface(g, env, t, level, close) {
    const { W, H } = env; g.beginPath();
    for (let i = 0; i <= 40; i++) { const x = W * (-0.15 + (1.3 * i) / 40); g[i ? "lineTo" : "moveTo"](x, level + lip(env, x, t)); }
    if (close) { const y = close > 0 ? H * 3 : -H * 3; g.lineTo(W * 1.15, level + y); g.lineTo(-W * 0.15, level + y); g.closePath(); }
  }
  function cutaway(g, env, t, level, bed) {
    const { W, H } = env, dusk = late(t), sky = g.createLinearGradient(0, level - H, 0, level);
    sky.addColorStop(0, mix("#9fbac0", "#3c4448", dusk)); sky.addColorStop(1, mix("#d2d2be", "#dc9a4c", dusk));
    g.fillStyle = sky; g.fillRect(-W * 0.2, -H * 0.3, W * 1.4, H * 1.7);
    const deep = g.createLinearGradient(0, level, 0, bed); deep.addColorStop(0, mix(LAKE, "#b5773f", dusk * 0.7)); deep.addColorStop(0.35, "#4a5c5e"); deep.addColorStop(1, "#1d2526");
    g.save(); surface(g, env, t, level, 1); g.fillStyle = deep; g.fill(); g.clip();
    g.imageSmoothingEnabled = true; const broad = Math.max(W * 1.3, H * 1.25); g.drawImage(pebbles(), W / 2 - broad / 2, bed - H * 0.42, broad, H * 0.62);
    // Sunlight coming down through it.
    g.globalCompositeOperation = "screen";
    for (let i = 0; i < 6; i++) {
      const x = W * (0.02 + i * 0.19 + 0.05 * Math.sin(t * 0.4 + i * 2)), w = W * (0.05 + 0.03 * Math.sin(t * 0.7 + i)), f = g.createLinearGradient(0, level, 0, bed);
      f.addColorStop(0, `rgba(199,214,200,${0.17 + 0.07 * Math.sin(t * 0.9 + i * 1.7)})`); f.addColorStop(0.8, "rgba(199,214,200,0)"); g.fillStyle = f;
      g.beginPath(); g.moveTo(x, level - H * 0.05); g.lineTo(x + w, level - H * 0.05); g.lineTo(x + w * 2.6 - W * 0.16, bed); g.lineTo(x - w - W * 0.16, bed); g.fill();
    }
    g.restore();
    g.save(); surface(g, env, t, level); g.strokeStyle = PALE; g.globalAlpha = 0.85; g.lineWidth = Math.min(W, H) * 0.008; g.stroke(); g.restore();
  }

  // The lens it was shot through: warm at one edge, dark in the corners.
  function lens(g, env, t) {
    const { W, H } = env, x = W * (0.96 + 0.05 * Math.sin(t * 0.23)), y = H * (0.2 + 0.1 * Math.sin(t * 0.17)), R = Math.max(W, H);
    g.save(); g.globalCompositeOperation = "screen"; const f = g.createRadialGradient(x, y, 0, x, y, R * 0.5); f.addColorStop(0, "rgba(225,150,70,.26)"); f.addColorStop(1, "rgba(225,150,70,0)"); g.fillStyle = f; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2); g.restore();
    const v = g.createRadialGradient(W / 2, H / 2, R * 0.38, W / 2, H / 2, R * 0.74); v.addColorStop(0, "rgba(20,19,20,0)"); v.addColorStop(1, "rgba(20,19,20,.42)"); g.fillStyle = v; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);
  }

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

  // What's below `top`, seen through moving water: `paint(c)` as it is, or upside down with `flip`.
  let sheet = null;
  function through(g, env, t, paint, { top = 0, flip = false, alpha = 1, fade = 0, rough = 1 } = {}) {
    if (alpha <= 0.01) return;
    const { W, H } = env, k = 1000 / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k);
    if (!sheet) sheet = canvas(1, 1);
    if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h; }
    const c = sheet.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, w, h); c.setTransform(k, 0, 0, k, 0, 0); c.save(); paint(c); c.restore();
    const step = H / 120, m = Math.min(W, H); g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "low";
    for (let y = Math.max(0, top); y < H * 1.03; y += step) {
      const d = (y - top) / H, near = flip ? clamp(0.18 + d * 2.2) : 0.6, a = rough * near * m, wob = 0.017 * Math.sin(y / m * 34 - t * 3.1) + 0.01 * Math.sin(y / m * 71 + t * 4.3) + 0.008 * Math.sin(y / m * 13 - t * 1.3);
      const from = (flip ? 2 * top - y - step : y) + a * 0.012 * Math.sin(y / m * 52 - t * 2.4);
      if (from < 0 || from + step > H) continue;
      g.globalAlpha = alpha * clamp(1 - fade * d); g.drawImage(sheet, 0, from * k, w, step * k, a * wob, y, W, step + 0.8);
    }
    g.restore();
  }

  // Rings going out from where something landed.
  function rings(g, env, x, y, since, { size = 1, flat = 0.34, colour = PALE, n = 4 } = {}) {
    if (since <= 0) return;
    const m = Math.min(env.W, env.H) * size;
    g.save(); g.translate(x, y); g.scale(1, flat); g.strokeStyle = colour;
    for (let i = 0; i < n; i++) { const r = since * 0.5 - i * 0.13, a = clamp(1 - r / 1.25) * clamp(r * 8); if (r <= 0 || a <= 0) continue; g.globalAlpha = 0.75 * a; g.lineWidth = m * 0.017 * (0.4 + a); g.beginPath(); g.arc(0, 0, m * r, 0, TAU); g.stroke(); }
    g.restore();
  }

  // Words made of nothing but sun on the water.
  function sparks(env, rows, most) {
    const { W, H } = env, k = 380 / Math.max(W, H), c = canvas(W * k, H * k), q = c.getContext("2d", { willReadFrequently: true }), all = [], roll = dice(77);
    q.setTransform(k, 0, 0, k, 0, 0);
    rows.forEach((r) => r.glyphs.forEach((l) => { all.push({ r, l }); const f = r.f.cut; q.save(); q.fillStyle = `rgb(${all.length},0,0)`; q.translate(r.x, r.y); q.scale(r.f.w / f.w, r.f.h / f.h); q.translate(f.l - f.w / 2, f.a - f.h / 2); q.font = f.font; q.fillText(l.s, l.x, 0); q.restore(); }));
    const d = q.getImageData(0, 0, c.width, c.height).data, spots = [];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] && d[i] <= all.length) spots.push([(i / 4) % c.width, Math.floor(i / 4 / c.width), d[i] - 1]);
    const n = Math.min(most, spots.length * 2);
    return Array.from({ length: n }, () => { const s = spots[Math.floor(roll() * spots.length)], o = all[s[2]]; return { x: (s[0] + roll()) / k, y: (s[1] + roll()) / k, t: o.l.t, heart: o.r.words.some(isHeart), p: roll() * TAU, v: 2.5 + roll() * 5, z: 0.6 + roll() ** 3 * 1.5, last: roll(), tone: roll() }; }).sort((a, b) => a.tone - b.tone);
  }
  // `left(d)` is how much of a spark is still there.
  function sparkle(g, env, dots, t, left) {
    const s = Math.min(env.W, env.H) * 0.0085, dusk = late(t), tint = [mix("#cfdcd6", "#d99a4b", dusk), mix("#ffffff", "#ffe2a0", dusk), mix("#f3d27e", "#fff3cf", dusk)]; let on = -1;
    g.save();
    for (const d of dots) {
      const since = t - d.t; if (since < -0.03) continue;
      const k = d.tone < 0.45 ? 0 : d.tone < 0.82 ? 1 : 2; if (k !== on) { on = k; g.fillStyle = tint[k]; }
      const w = 0.5 + 0.5 * Math.sin(t * d.v + d.p), z = (0.5 + 0.75 * w ** 3 + 0.9 * Math.exp(-since * 6)) * d.z * (left ? left(d) : 1); if (z <= 0.03) continue;
      const a = s * z * 1.9, b = s * z * 0.62; g.fillRect(d.x - a / 2 + s * 0.8 * Math.sin(d.y / s * 0.13 + t * 2.4), d.y - b / 2, a, b);
    }
    g.restore();
  }

  // A line of type bent round a ripple.
  const widths = new Map();
  function around(g, text, R, size, turn) {
    const face = `"${ROUND}", serif`;
    if (!widths.has(text)) { const q = pen(); q.font = `100px ${face}`; widths.set(text, [...text].map((s) => [s, q.measureText(s).width / 100 + 0.03])); }
    const set = widths.get(text), one = set.reduce((n, [, w]) => n + w, 0) * size, copies = Math.max(1, Math.round((TAU * R) / one)), k = (TAU * R) / (one * copies);
    g.save(); g.font = `${size}px ${face}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; let a = turn;
    for (let c = 0; c < copies; c++) for (const [s, w] of set) { const half = (w * size * k) / R / 2; a += half; if (s !== " ") { g.save(); g.rotate(a); g.fillText(s, 0, -R); g.restore(); } a += half; }
    g.restore();
  }

  /* ---------- Scenes ---------- */

  const named = (title, from) => title.split(/\s+/).filter(Boolean).slice(0, 6).map((text, i) => ({ text, start: from + 0.5 + i * 0.7, end: from + 1.1 + i * 0.7, space: true }));
  const old = (words) => words.map((w) => ({ ...w, start: -9, end: -8 }));

  // The title comes up from behind the far shore, with its reflection.
  function rise(env, words, { shot, title }) {
    const { W, H } = env, tall = !wide(env), hor = tall ? 0.56 : 0.6, rows = lay(old(words.length ? words : named(title, 0)), { x: W * 0.07, y: H * (tall ? 0.16 : 0.06), w: W * 0.86, h: H * (tall ? 0.4 : 0.535), foot: 1 }, { most: tall ? 3 : 2 });
    return (g, t, age) => {
      const up = (1 - out(clamp(age / 4.5))) * H * 0.56, top = hor * H, paint = (c) => { c.beginPath(); c.rect(-W, -H, W * 3, H + top); c.clip(); c.translate(0, up); rows.forEach((r) => { c.fillStyle = r.words.some(isHeart) ? BRICK : INK; spell(c, r, t, warble(t, 0.5)); }); };
      lake(g, env, t, { hor, glare: 0.9 }); through(g, env, t, paint, { top, flip: true, alpha: 0.72, fade: 1 }); g.save(); paint(g); g.restore(); lens(g, env, t);
    };
  }

  // A plain question: the line on the horizon, and the lake saying it back.
  function mirror(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), many = words.length > 5, hor = tall ? 0.6 : many ? 0.66 : 0.56, rows = lay(words, { x: W * 0.07, y: H * (tall ? 0.14 : 0.07), w: W * 0.86, h: H * (hor - (tall ? 0.15 : 0.085)), foot: 1 }, { most: tall || many ? 3 : 1, tallest: 0.9 });
    return (g, t, age) => {
      const top = hor * H, sink = (r, k) => H * 0.012 * Math.sin(t * 1.4 + k), night = late(t), dark = mix(INK, "#0e0d0e", night);
      const paint = (c) => rows.forEach((r, k) => { c.save(); c.translate(0, sink(r, k)); ink(c, env, r, t, dark, null, warble(t, many ? 1.4 : 1)); c.restore(); });
      lake(g, env, t, { hor, glare: 0.8, sun: 0.5 + 0.16 * Math.sin((shot.n || 0) * 2.4 + 1) }); through(g, env, t, paint, { top, flip: true, alpha: 0.78, fade: 0.7 }); g.save(); paint(g); g.restore(); lens(g, env, t);
    };
  }

  // Feeling low: the water comes up over the line.
  function low(env, words, { shot, until }) {
    const { W, H } = env, tall = !wide(env), rows = lay(words, { x: W * 0.06, y: H * 0.07, w: W * 0.88, h: H * 0.86 }, { most: tall ? 5 : 3 }), first = words[0].start;
    return (g, t) => {
      const level = lerp(H * 0.94, H * 0.2, inOut(clamp((t - first) / Math.max(1.5, until - first - 0.6))));
      cutaway(g, env, t, level, H * 1.25);
      g.save(); surface(g, env, t, level, -1); g.clip(); rows.forEach((r) => ink(g, env, r, t, INK, null)); g.restore();
      g.save(); surface(g, env, t, level, 1); g.clip(); through(g, env, t, (c) => { c.translate(0, H * 0.012); rows.forEach((r) => ink(c, env, r, t, "#d7e2dc", null)); }, { top: level - H * 0.03, alpha: 0.9, rough: 1.1 }); g.restore(); lens(g, env, t);
    };
  }

  // Nowhere to go: one word at a time, a long way apart, each drifting its own way.
  function nowhere(env, words) {
    const { W, H, roll } = env, tall = !wide(env), hor = tall ? 0.24 : 0.2, m = Math.min(W, H), each = tall ? 2 : 3, lanes = Math.ceil(words.length / each), set = [];
    for (let k = 0; k < lanes; k++) { // three to a lane, the lanes coming closer
      const own = words.slice(k * each, k * each + each), d = lerp(0.24, 0.9, lanes > 1 ? k / (lanes - 1) : 1), size = own.map((w) => Math.max(2.6, w.text.length)), sum = size.reduce((a, b) => a + b, 0), span = W * lerp(0.6, 0.94, d); let x = W / 2 - span / 2;
      own.forEach((w, i) => { const room = (span * size[i]) / sum, r = row([w], ROUND, 0, 0, room * 0.78, m * 0.24 * d ** 0.7), base = H * (hor + d * (0.95 - hor)) - H * 0.05 * ((i + k) % 2) * (tall ? 0.5 : 1); r.x = x + r.f.w / 2 + (room - r.f.w) * lerp(0.2, 0.8, roll()); r.y = base - r.f.h / 2; x += room; set.push({ r, go: (r.x < W / 2 ? -1 : 1) * (0.2 + roll() * 0.4), base }); });
    }
    return (g, t) => {
      lake(g, env, t, { hor, dim: 0.1, glare: 0.35 });
      for (const { r, go, base } of set) {
        const since = t - r.words[0].start; if (since < -0.1) continue;
        const dx = go * W * 0.012 * Math.max(0, since), dy = H * 0.007 * Math.sin(t * 1.7 + r.x);
        rings(g, env, r.x + dx, base, since, { size: 0.35 + r.f.h / m, flat: 0.2, n: 3 });
        g.save(); g.translate(dx, dy); g.save(); g.translate(0, base * 2); g.scale(1, -1); g.globalAlpha = 0.24; g.fillStyle = INK; spell(g, r, t); g.restore(); ink(g, env, r, t, pale(t), "#22292b"); g.restore();
      }
      lens(g, env, t);
    };
  }

  // Down, a word at a time, from the air to the pebbles.
  function down(env, words) {
    const { W, H } = env, tall = !wide(env), n = words.length, gap = H * (tall ? 0.24 : 0.46), at = (i) => H * 0.4 + i * gap, level = H * 0.4 + gap * 0.62, bed = at(n - 1) + H * 0.42;
    const rows = words.map((w, i) => { const end = i === n - 1; return row([w], ROUND, W * (end || tall ? 0.5 : [0.36, 0.62, 0.5, 0.64][i % 4]), at(i), W * (end ? 0.84 : tall ? 0.8 : 0.62), H * (tall ? 0.2 : end ? 0.62 : 0.44)); });
    return (g, t) => {
      let y = at(0); words.forEach((w, i) => { if (i) y = lerp(y, at(i), inOut(clamp((t - w.start + 0.24) / 0.42))); });
      const cam = y - H * 0.5 + H * 0.02 * Math.sin(t * 0.9), wet = level - cam;
      cutaway(g, env, t, wet, bed - cam);
      const seen = rows.map((r, i) => ({ ...r, i, y: r.y - cam + Math.max(0, t - words[i].start) * H * 0.01 })).filter((r) => r.y > -H * 0.5 && r.y < H * 1.5 && t > words[r.i].start - 0.1), dry = (r) => at(r.i) < level;
      seen.filter(dry).forEach((r) => ink(g, env, r, t, INK, null));
      const sunk = seen.filter((r) => !dry(r));
      if (sunk.length) through(g, env, t, (c) => sunk.forEach((r) => ink(c, env, r, t, mix("#e3ebe4", SAND, 0.6 * clamp((at(r.i) - level) / (bed - level))), "#1b2324")), { rough: 0.7 });
      // What's left of its breath.
      g.strokeStyle = PALE; g.lineWidth = Math.min(W, H) * 0.004;
      for (let i = 0; i < 16; i++) { const u = (t * (0.13 + (i % 5) * 0.03) + i * 0.137) % 1, y2 = lerp(bed - cam, wet, u); if (y2 < wet + H * 0.02) continue; g.globalAlpha = 0.5 * (1 - u); g.beginPath(); g.arc(W * ((i * 0.377) % 1) + W * 0.012 * Math.sin(t * 3 + i), y2, H * (0.004 + 0.008 * ((i * 0.61) % 1)), 0, TAU); g.stroke(); }
      g.globalAlpha = 1; lens(g, env, t);
    };
  }

  // The pitch. Warm, loud, and with a bit too much echo on it.
  function lover(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), rows = lay(words, { x: W * 0.07, y: H * (tall ? 0.12 : 0.08), w: W * 0.84, h: H * (tall ? 0.7 : 0.76) }, { most: tall ? 4 : 2 }), lean = shot.n % 2 ? -1 : 1, fire = [BRICK, "#b5672f", "#cf8a3a", "#eac36d"], m = Math.min(W, H);
    return (g, t) => {
      const night = late(t), sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, mix(GOLD, BRICK, night * 0.75)); sky.addColorStop(1, mix("#eac36d", GOLD, night)); g.fillStyle = sky; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);
      for (let i = 0; i < 4; i++) { // each repeat a little later and a little further off, the nearest one last
        const k = 4 - i, d = m * 0.03 * k;
        g.save(); g.translate(lean * d * (0.5 + 0.5 * Math.sin(t * 1.3 - k * 0.35)), d * 1.15); g.fillStyle = fire[(3 - i + (night > 0.5 ? 1 : 0)) % 4]; rows.forEach((r) => spell(g, r, t - k * 0.07, warble(t - k * 0.13, 1.5))); g.restore();
      }
      rows.forEach((r) => { g.fillStyle = INK; spell(g, r, t, warble(t, 1.5)); }); lens(g, env, t);
    };
  }

  // Written in glints. For the title, for sparkles, and for the end.
  function glint(env, words, { shot, title }) {
    const { W, H } = env, tall = !wide(env), set = words.length ? words : named(title, shot.from), rows = lay(set, { x: W * 0.05, y: H * (tall ? 0.24 : 0.16), w: W * 0.9, h: H * (tall ? 0.56 : 0.72) }, { most: tall && set.length > 4 ? 3 : 2, gap: 0.96 }), dots = sparks(env, rows, tall ? 2600 : 3400);
    return (g, t) => {
      lake(g, env, t, { hor: tall ? 0.12 : 0.08, dim: 0.4, glare: 0.15 });
      g.save(); g.globalAlpha = 0.34; rows.forEach((r) => { g.fillStyle = pale(t); spell(g, r, t); }); g.restore();
      sparkle(g, env, dots, t); lens(g, env, t);
    };
  }

  // What could you lose? Everything: the letters come loose and the current has them.
  function lose(env, words) {
    const { W, H, roll } = env, tall = !wide(env), rows = lay(words, { x: W * 0.07, y: H * (tall ? 0.22 : 0.14), w: W * 0.86, h: H * (tall ? 0.56 : 0.72) }, { most: tall ? 3 : 2 }), off = words[words.length - 1].start + 0.55, fate = rows.map((r) => r.glyphs.map(() => [roll() * 0.9, 0.5 + roll(), (roll() - 0.5) * 1.6, roll() * 6]));
    return (g, t) => {
      lake(g, env, t, { hor: -0.12, dim: 0.2, glare: 0.3, flow: 1.6 });
      const wob = warble(t); rows.forEach((r, k) => ink(g, env, r, t, pale(t), "#22292b", (i, l, since) => {
        const [wait, fast, spin, p] = fate[k][i], u = Math.max(0, t - off - wait), w = wob(i, l, since), z = Math.min(1, u);
        return [w[0] + 0.9 * fast * u * z, w[1] + 0.5 * u * z * fast + 0.12 * Math.sin(u * 2 + p) * z, w[2] + spin * u * 0.6, 1 - 0.13 * Math.min(3, u), 1 - clamp((u - 0.7) / 1.5)];
      })); lens(g, env, t);
    };
  }

  // Her heart, above the water. Below it, whose it is.
  function another(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), hor = 0.5, top = H * hor, find = (re, not) => { const i = words.findIndex((w) => re.test(w.text)); return i < 0 ? not : i; };
    const end = words.length - 1, her = find(/^her/i, 0), by = Math.min(end, find(/^belong/i, end)), lead = words.slice(0, her), hers = words.slice(her, by), link = words.slice(by, end), whose = words.slice(end), m = Math.min(W, H);
    const w = W * 0.88, A = hers.length ? row(hers, ROUND, W / 2, 0, w, H * (tall ? 0.2 : 0.31), 1.35) : null, B = row(whose, ROUND, W / 2, 0, w, H * (tall ? 0.19 : 0.31), 1.35);
    if (A) A.y = top - A.f.h / 2 - H * 0.025; B.y = top + B.f.h / 2 + H * (tall ? 0.105 : 0.135);
    const C = lead.length ? row(lead, HAND, W / 2, H * (tall ? 0.2 : 0.095), W * (tall ? 0.6 : 0.4), H * (tall ? 0.07 : 0.11)) : null, D = link.length ? row(link, HAND, W / 2, top + H * (tall ? 0.05 : 0.07), W * 0.4, H * (tall ? 0.055 : 0.09)) : null, hit = whose[0].start;
    return (g, t) => {
      const u = out(clamp((t - hit + 0.05) / 0.35)), night = late(t), tilt = 1 + 0.25 * joltAt(whose, t);
      lake(g, env, t, { hor, dim: 0.14 + 0.1 * u, glare: 0.7 });
      if (C) ink(g, env, C, t, night > 0.4 ? PALE : INK, night > 0.4 ? INK : null);
      const mine = (c) => { if (A) { c.fillStyle = mix(BRICK, "#7d3018", night); spell(c, A, t, warble(t, 0.6)); } };
      through(g, env, t, mine, { top, flip: true, alpha: 0.85 * (1 - u), fade: 0.4 });
      if (u > 0) { rings(g, env, W / 2, B.y, t - hit, { size: 1.3, flat: 0.26 }); through(g, env, t, (c) => ink(c, env, B, t, mix(PALE, "#ffe9bd", night), INK, warble(t, 0.8)), { top: top + H * 0.01, rough: tilt }); }
      g.save(); mine(g); g.restore(); if (D) ink(g, env, D, t, pale(t), "#22292b"); lens(g, env, t);
    };
  }

  // Each word dropped in the lake. The heart goes on beating, and by the end its ripples are words too.
  function drop(env, words, { shot, title }) {
    const { W, H } = env, tall = !wide(env), n = shot.n || 0, m = Math.min(W, H), set = words.length ? words : named(title, shot.from), h = set.findIndex(isHeart), lead = h > 0 ? set.slice(0, h) : [], heart = h < 0 ? set : set.slice(h, h + 1), rest = h < 0 ? [] : set.slice(h + 1);
    const big = n > 1 && set === words, R = row(heart, ROUND, W / 2, H * 0.51, W * (big ? (tall ? 0.64 : 0.44) : tall ? 0.86 : 0.7), H * (tall ? 0.24 : big ? 0.25 : 0.46)), top = lead.length ? row(lead, ROUND, W / 2, H * (big ? (tall ? 0.38 : 0.315) : tall ? 0.27 : 0.15), W * (big ? (tall ? 0.6 : 0.36) : tall ? 0.8 : 0.6), H * (tall ? 0.1 : big ? 0.11 : 0.17)) : null, foot = rest.length ? row(rest, ROUND, W / 2, H * (big ? (tall ? 0.625 : 0.7) : tall ? 0.74 : 0.87), W * (big ? (tall ? 0.52 : 0.32) : tall ? 0.7 : 0.6), H * (tall ? 0.1 : big ? 0.1 : 0.17)) : null, hit = heart[heart.length - 1].start;
    const spots = [top, R, foot].filter(Boolean).flatMap((r) => r.words.map((w) => { const own = r.glyphs.filter((l) => l.t >= w.start - 0.001 && l.t < w.start + Math.max(0.05, w.end - w.start)), c = r.f.cut, x = own.length ? own.reduce((a, l) => a + l.cx, 0) / own.length : 0; return { x: r.x + ((x + c.l - c.w / 2) * r.f.w) / c.w, y: r.y + r.f.h * 0.3, t: w.start, big: r === R }; }));
    return (g, t) => {
      const since = t - hit, b = (since / 1.15) % 1, beat = since > 0.5 ? Math.exp(-b * 9) + 0.6 * Math.exp(-Math.abs(b - 0.26) * 14) : 0;
      lake(g, env, t, { hor: tall ? -0.2 : -0.3, dim: 0.26, glare: 0.35 });
      for (const s of spots) rings(g, env, s.x, s.y, t - s.t, { size: s.big ? 1.3 : 0.6, flat: 0.42 });
      if (since > 0) for (let i = 1; i < 6; i++) rings(g, env, W / 2, H * 0.54, since - i * 2.3, { size: 1.4, flat: 0.42, n: 2 });
      if (big && since > 0) for (let i = 0; i < 4; i++) { // no other heart, no other heart, all the way to the edge
        const go = out(clamp((since - i * 0.35) / 1.6)), r = m * (tall ? 0.47 : 0.54) * (0.7 + 0.3 * go) + i * m * 0.21 * go + m * 0.012 * since; if (go <= 0) continue;
        g.save(); g.translate(W / 2, H * 0.51); g.scale(tall ? 0.92 : 1.25, tall ? 1.12 : 0.74); g.globalAlpha = go * (0.85 - i * 0.16); g.fillStyle = i % 2 ? mix(SAND, GOLD, 0.4) : pale(t); around(g, "no other heart  ", r, m * 0.1, (i % 2 ? -1 : 1) * t * 0.09 + i); g.restore();
      }
      if (top) ink(g, env, top, t, pale(t), "#1c2224"); if (foot) ink(g, env, foot, t, pale(t), "#1c2224");
      g.save(); g.translate(R.x, R.y); g.scale(1 + 0.045 * beat, 1 + 0.045 * beat); g.translate(-R.x, -R.y); ink(g, env, R, t, GOLD, big ? BRICK : "#5b240e", warble(t, 0.8)); g.restore(); lens(g, env, t);
    };
  }

  // Is it wrong? The whole lake tips.
  function wrong(env, words) {
    const { W, H } = env, tall = !wide(env), hor = 0.6, top = H * hor, rows = lay(words, { x: W * 0.17, y: H * (tall ? 0.26 : 0.2), w: W * 0.66, h: H * (tall ? 0.33 : 0.385), foot: 1 }, { most: tall ? 3 : 2, tallest: 0.8 }), hit = words[words.length - 1].start;
    return (g, t) => {
      const s = t - hit, a = s < -0.08 ? 0.02 * Math.sin(t * 2) : -0.24 * (1 - Math.exp(-(s + 0.08) * 7) * Math.cos((s + 0.08) * 9)) + 0.03 * Math.sin(s * 1.6), z = 1 + Math.abs(a) * 1.5;
      g.save(); g.translate(W / 2, H * 0.55); g.rotate(a); g.scale(z, z); g.translate(-W / 2, -H * 0.55);
      lake(g, env, t, { hor, glare: 0.7, sun: 0.7 }); const paint = (c) => rows.forEach((r) => ink(c, env, r, t, INK, null));
      through(g, env, t, paint, { top, flip: true, alpha: 0.75, fade: 0.8 }); g.save(); paint(g); g.restore(); g.restore(); lens(g, env, t);
    };
  }

  // The stubborn part stays put while the lake runs past it.
  function stubborn(env, words) {
    const { W, H } = env, tall = !wide(env), a = Math.max(0, words.findIndex((w) => /stubborn/i.test(w.text))), h = words.findIndex(isHeart), z = h < a ? words.length : h + 1, lead = words.slice(0, a), core = words.slice(a, z), rest = words.slice(z), m = Math.min(W, H);
    const rows = lay(core, { x: W * 0.06, y: H * (tall ? 0.3 : 0.2), w: W * 0.88, h: H * (tall ? 0.4 : 0.62) }, { most: 2 }), L = lead.length ? row(lead, HAND, W / 2, H * (tall ? 0.22 : 0.115), W * 0.66, H * (tall ? 0.07 : 0.12)) : null, E = rest.length ? row(rest, HAND, W / 2, H * (tall ? 0.78 : 0.9), W * 0.4, H * (tall ? 0.07 : 0.12)) : null, still = () => [0, 0, 0, 1, 1];
    return (g, t) => {
      lake(g, env, t, { hor: -0.15, dim: 0.22, glare: 0.4, flow: 4.5 });
      // Streaks where the water has to go round.
      const on = clamp((t - core[0].start) / 0.4); g.strokeStyle = PALE; g.lineCap = "round";
      for (let i = 0; i < 26; i++) { const y = H * ((i * 0.619) % 1), u = (t * (0.5 + (i % 7) * 0.09) + i * 0.31) % 1.4 - 0.2; g.globalAlpha = 0.34 * on * Math.sin(clamp((u + 0.2) / 1.4) * Math.PI); g.lineWidth = m * 0.0045 * (1 + (i % 3)); g.beginPath(); g.moveTo(W * u, y); g.lineTo(W * (u + 0.12 + 0.05 * (i % 4)), y); g.stroke(); }
      g.globalAlpha = 1; if (L) ink(g, env, L, t, pale(t), "#22292b"); if (E) ink(g, env, E, t, pale(t), "#22292b");
      rows.forEach((r) => ink(g, env, r, t, r.words.some(isHeart) ? GOLD : PALE, INK, still)); lens(g, env, t);
    };
  }

  // Rambling away: letter after letter wanders off over the water until it's a dot on the far side.
  function ramble(env, words) {
    const { W, H } = env, tall = !wide(env), hor = tall ? 0.28 : 0.24, top = H * hor, rows = lay(words, { x: W * 0.05, y: H * 0.44, w: W * 0.9, h: H * (tall ? 0.36 : 0.5) }, { most: 1 }), n = rows.reduce((a, r) => a + r.glyphs.length, 0), off = words[words.length - 1].start + 0.45, all = []; let k = 0;
    rows.forEach((r) => { const c = r.f.cut, sx = r.f.w / c.w, sy = r.f.h / c.h; r.glyphs.forEach((l) => all.push({ l, c, sx, sy, i: k++, x: r.x + (l.cx + c.l - c.w / 2) * sx, y: r.y + r.f.h / 2 })); });
    return (g, t) => {
      lake(g, env, t, { hor, dim: 0.1, glare: 0.7, sun: 0.7 }); g.textBaseline = "alphabetic"; g.textAlign = "center";
      for (const o of all) { // the last letter leads the way, so the furthest are drawn first
        const since = t - o.l.t; if (since < -0.03) continue;
        const e = clamp((t - off - (n - 1 - o.i) * 0.13) / 3.6), d = Math.max(0.035, (1 - e) ** 1.7), land = since < 0.4 ? 0.22 * Math.exp(-since / 0.08) * Math.cos(since * 28) : 0;
        const x = lerp(W * 0.7, o.x, d) + W * 0.13 * Math.sin(e * 8) * Math.sqrt(d) * clamp(e * 4), y = top + (o.y - top) * d + H * 0.006 * Math.sin(t * 3 + o.i), step = Math.sin(t * 7 + o.i) * 0.08 * clamp(e * 6);
        const put = (dx, colour, flip) => { g.save(); g.translate(x + dx, y + dx); g.scale(o.sx * d * (1 + land), o.sy * d * (1 - land) * flip); g.rotate(step); g.font = o.c.font; g.fillStyle = colour; g.fillText(o.l.s, 0, 0); g.restore(); };
        g.globalAlpha = 0.22; put(0, INK, -0.7); g.globalAlpha = 1; put(Math.min(W, H) * 0.012 * d, "#22292b", 1); put(0, pale(t), 1);
      }
      lens(g, env, t);
    };
  }

  // The light goes. The word that goes last is the one you'd expect.
  function dusk(env, words, { shot, until, title }) {
    const { W, H } = env, tall = !wide(env), hor = tall ? 0.2 : 0.16, rows = lay(old(named(title, 0)), { x: W * 0.06, y: H * (tall ? 0.3 : 0.24), w: W * 0.88, h: H * (tall ? 0.5 : 0.7) }, { most: 2 }), dots = sparks(env, rows, tall ? 2400 : 3200).map((d) => ({ ...d, t: shot.from + d.last * 1.4 }));
    return (g, t, age) => {
      const u = clamp(age / Math.max(2, until - shot.from)); lake(g, env, t, { hor, dim: 0.3 + 0.3 * u, glare: 0.5 * (1 - u), dusk: 1 });
      const dark = g.createLinearGradient(0, 0, 0, H); dark.addColorStop(0, `rgba(20,19,20,${0.85 * u})`); dark.addColorStop(1, `rgba(20,19,20,${0.7 * u})`); g.fillStyle = dark; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);
      sparkle(g, env, dots, t, (d) => clamp(((d.heart ? 0.62 + 0.36 * d.last : 0.2 + 0.4 * d.last) - u) / 0.06)); lens(g, env, t);
    };
  }

  /* ---------- The film ---------- */

  function script({ lines, duration }) {
    total = Math.max(30, duration);
    const shots = [], add = (s) => { const prev = shots[shots.length - 1]; if (prev && s.from <= prev.from) s.from = prev.from + 0.05; s.wipe = "cut"; shots.push(s); };
    const count = {}, nth = (k) => (count[k] = (count[k] ?? -1) + 1), LABEL = "No Other Heart";
    const wait = (from, until) => { const parts = [["rise", AIR], ["glint", WATER], ["drop", WATER]], n = Math.max(1, Math.round((until - from) / 6.6)); for (let k = 0; k < n; k++) { const [scene, way] = parts[nth("wait") % 3]; add({ from: from + ((until - from) * k) / n, until: from + ((until - from) * (k + 1)) / n, scene, way, words: [], label: LABEL, n: 0 }); } };
    // Whole lines again, however they arrived.
    const whole = []; lines.forEach((l, i) => { const prev = whole[whole.length - 1], key = l.line ?? i; if (!l.words.length) return; const words = l.words.map((w) => ({ ...w, act: undefined })); if (prev && prev.key === key) { prev.words[prev.words.length - 1].space = true; prev.words.push(...words); prev.end = l.end; } else whole.push({ key, words, end: l.end, label: l.label, chorus: l.chorus }); });
    const SCENES = [[/belongs? to/, "another", WATER], [/no other heart/, "drop", WATER], [/wrong/, "wrong", AIR, /^to$/i, "mirror"], [/stubborn/, "stubborn", WATER, /^rambl/i, "ramble"], [/sparkle/, "glint", WATER, /^right$/i, "glint"], [/lover boy/, "lover", SUN, /^lover$/i, "lover"], [/lose/, "lose", WATER], [/\blow\b/, "low", AIR], [/place to go/, "nowhere", WATER], [/you down/, "down", AIR]];
    whole.forEach((l, i) => {
      const next = whole[i + 1], text = l.words.map((w) => w.text).join(" ").toLowerCase(), [, scene, way, cut, then] = SCENES.find(([re]) => re.test(text)) || [0, l.words.length > 9 ? "low" : "mirror", AIR], start = l.words[0].start, k = cut ? l.words.findIndex((w, j) => j && cut.test(w.text)) : -1;
      if (!i && start > 5) wait(0, start - 0.3);
      const until = next ? next.words[0].start - 0.3 : duration, base = { label: l.label, chorus: l.chorus }, show = (scene, words, from, until) => add({ ...base, from: Math.max(0, from), until, scene, way: scene === "ramble" ? WATER : way, words, n: nth(scene === "drop" ? "heart" : scene) });
      if (k > 0) { const at = l.words[k].start - 0.13; show(scene, l.words.slice(0, k), start - 0.3, at); show(then, l.words.slice(k), at, until); } else show(scene, l.words, start - 0.3, until);
      if (next && next.words[0].start - l.end > 7) wait(l.end + 1.8, next.words[0].start - 0.3);
      if (!next && duration - l.end > 3) add({ from: l.end + 0.7, until: duration, scene: "dusk", way: WATER, words: [], label: LABEL });
    });
    return shots;
  }

  return {
    id: "heart", name: "No Other Heart",
    match: (title, artists) => /^no other heart\b/i.test(title) && artists.some((a) => /^mac demarco$/i.test(a)),
    casts: [{ loud: [ROUND], voice: HAND, odd: ROUND }],
    hits: ["slam"], knock: 0.4, shout: 0, gusto: 0, grit: 0.8, ways: [AIR, WATER, SUN], wipes: ["cut"], odds: {}, titles: ["rise", "glint"],
    photos: [], inks: INKS, scenes: { rise, mirror, low, nowhere, down, lover, glint, lose, another, drop, wrong, stubborn, ramble, dusk }, script,
  };
});
