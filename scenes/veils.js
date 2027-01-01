// Slow, tall and full of light: silk, water, depth, curtains of sky, one enormous sun, threads, letters turning in space.
"use strict";
Show.share(({ screen, clamp, lerp, out, TAU, fit, setType, draw, print, gather, bites, face, blend, over, flood, light, board, legible, glow, lamp, soften, vivid, rgb }) => {
  const veil = (hex, a) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${clamp(a).toFixed(3)})`; };
  /** Nudged towards white until it's at least this light, or towards black until it's at most this light. */
  const lit = (c, least) => { for (let k = 0; light(c) < least && k < 14; k++) c = blend(c, "#ffffff", 0.12); return c; };
  const sunk = (c, most) => { for (let k = 0; light(c) > most && k < 16; k++) c = blend(c, "#04030a", 0.14); return c; };
  const ease = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
  // Working surfaces are shared by every scene here and wiped before each use, so a song holds two or three and not two per line.
  const pool = {};
  const scratch = (name, w, h) => {
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    const c = pool[name] ||= board(w, h); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const z = c.getContext("2d"); z.setTransform(1, 0, 0, 1, 0, 0); z.globalAlpha = 1; over(z); return z;
  };
  /** These scenes have a slow camera of their own, and a level horizon. The general one would only tilt them, and tilted pictures cost several times as much to draw.
   *  When the frame is being carried off or brought in by a cut, it goes along. */
  const steady = (g, W, F) => {
    if (!g.getTransform) return;
    const q = screen.dpr || 1, k = g.getTransform(), size = Math.hypot(k.a, k.b) / q, dx = (k.a * W / 2 + k.c * F / 2 + k.e) / q - W / 2, dy = (k.b * W / 2 + k.d * F / 2 + k.f) / q - F / 2;
    if (Math.abs(k.b) < 0.08 * k.a && size > 0.98 && size < 1.13 && Math.abs(dx) < W * 0.04 && Math.abs(dy) < F * 0.05) g.setTransform(q, 0, 0, q, 0, 0);
  };
  /** Whatever is only soft light is painted a quarter of the size, which looks the same and costs a sixteenth. A little is added all round for the camera's moves. */
  const air = (g, W, F, paint) => {
    const z = scratch("air", W * 0.275, F * 0.275); z.scale(0.25, 0.25); z.translate(W * 0.05, F * 0.05); paint(z);
    over(g); g.globalAlpha = 1; g.drawImage(z.canvas, -W * 0.05, -F * 0.05, W * 1.1, F * 1.1);
  };
  const crisp = (W, F, most = 1500) => Math.min(screen.dpr || 1, most / Math.max(W, F));
  const tallOf = (H) => Math.max(H, screen.h || 0);
  /** The colours of a scene lit from within: a deep ground, two lights, and lettering that's nearly white. */
  const nightOf = (way) => {
    const hue = light(way.ground) < 0.35 ? way.ground : light(way.a) < light(way.b) ? way.a : way.b;
    return { deep: sunk(blend(hue, "#07050f", 0.35), 0.09), a: lit(vivid(way.a, 285, 0.66, 0.21), 0.36), b: lit(vivid(way.b, 200, 0.66, 0.21), 0.36), pale: lit(blend(way.hero, "#ffffff", 0.35), 0.86) };
  };
  /** The words set in the shape that fills a box of w by h best: on one line, or stacked with every line made as wide as the widest. Small words stay with the big one they lead up to. */
  const setBlock = (words, family, w, h) => {
    const flat = setType(words, family, false), rows = [[]]; for (const x of words) { const row = rows[rows.length - 1]; if (row.length && !row[row.length - 1].tuck && !x.tuck) rows.push([x]); else row.push(x); }
    if (rows.length < 2) return flat;
    const sets = rows.map((row) => setType(row, family, false)); if (sets.some((x) => x.cuts.length !== flat.cuts.length || x.cuts.some((c, j) => c.font !== flat.cuts[j].font))) return flat;
    const cuts = flat.cuts.map((base, j) => {
      const lines = sets.map((x) => x.cuts[j]), W = Math.max(...lines.map((c) => c.w)), sizes = lines.map((c) => Math.min(W / c.w, 2)), gap = 26, high = lines.reduce((a, c, k) => a + c.h * sizes[k] + (k ? gap : 0), 0), parts = []; let y = -high;
      lines.forEach((c, k) => { const z = sizes[k], x0 = (W - c.w * z) / 2; for (const q of c.parts) parts.push({ ...q, x: x0 + (q.x + c.l) * z, w: q.w * z, mid: x0 + (q.mid + c.l) * z, k: (q.k || 1) * z, y: y + c.a * z + (q.y || 0) * z }); y += c.h * z + gap; });
      return { font: base.font, text: null, track: base.track, parts, l: 0, a: high, w: W, h: high, done: Math.max(...lines.map((c) => c.done)) };
    });
    const off = (c) => Math.abs(Math.log(c.w / c.h / (w / h))), best = (list) => list.reduce((a, c) => (off(c) < off(a) ? c : a)); if (off(best(flat.cuts)) * 0.55 <= off(best(cuts))) return flat; // only when it's clearly the better fit, or the letters end up squat
    return { ...flat, cuts, cut: (ratio) => cuts.reduce((a, c) => (Math.abs(Math.log(c.w / c.h / ratio)) < Math.abs(Math.log(a.w / a.h / ratio)) ? c : a)) };
  };
  /** Which of the items is being sung, counting it from `lead` seconds early. */
  const nowAt = (items, t, lead = 0) => { let i = 0; while (i < items.length - 1 && t >= items[i + 1].t - lead) i++; return i; };
  /** How far along its own lettering the voice has got, 0 to 1. */
  const voiceAt = (type, cut, t) => {
    const parts = cut.parts, last = parts.length - 1; let k = -1; while (k < last && t >= parts[k + 1].t) k++;
    if (k < 0) return 0;
    const p = parts[k], stop = k < last ? parts[k + 1].t : type.end;
    return clamp((p.x + (cut.l || 0) + p.w * clamp((t - p.t) / Math.max(0.12, stop - p.t))) / cut.w);
  };
  /** How long before item `i` things may start to move on to it. The last word of the one before gets its moment first. */
  const leadTo = (items, i, longest, share) => { const from = items[i - 1], last = from.type.words[from.type.words.length - 1].start; return Math.min(longest, (items[i].t - from.t) * share, Math.max(0.13, (items[i].t - last) * share * 0.75)); };
  /** A camera that stops at 0, 1, 2… as each item is sung, and between stops never quite stands still. */
  const dolly = (items, slow, longest = 1, share = 0.52) => {
    const lead = items.map((it, i) => (i ? leadTo(items, i, longest, share) : longest));
    return (t) => {
      const i = nowAt(items, t), it = items[i], next = items[i + 1];
      if (t < it.t) return i - slow - 0.85 * (1 - ease((t - it.t + lead[i]) / lead[i]));
      const room = next ? Math.max(0.05, next.t - lead[i + 1] - it.t) : 4.5, u = t - it.t, here = i - slow + 2 * slow * (next ? clamp(u / room) : 1 - Math.exp((-u / room) * 1.6));
      return next && u > room ? lerp(here, i + 1 - slow, ease((u - room) / lead[i + 1])) : here;
    };
  };

  /* ---------- Banners ---------- */
  // Lengths of silk hung from above the frame to below it, a word running down each. Whoever is singing has the light.
  function banners(env, words) {
    const { W, H, roll, way } = env, F = tallOf(H), tall = H > W, m = Math.min(W, H), dot = screen.dpr || 1, K = 0.84 * crisp(W, F, 1650), sets = gather(words, bites(words, tall ? 5 : 6), 0.5), n = sets.length, cols = tall ? clamp(n, 2, 3) : clamp(n, 3, 5), WIDE = 2.3, cw = (W * 0.94 * WIDE) / (WIDE + (cols - 1) * 0.9), CW = Math.round(cw * K), FH = Math.round(F * K);
    const dim = light(way.ground) > 0.45, room = dim ? blend(way.ground, way.a, 0.2) : sunk(blend(way.ground, "#05040a", 0.3), 0.12), dusk = dim ? sunk(blend(way.hero, way.a, 0.4), 0.16) : "#05030c", first = Math.floor(roll() * 2);
    const dyes = [way.a, way.b, blend(way.hero, way.a, 0.25)].map((c) => { for (let k = 0; Math.abs(light(c) - light(room)) < 0.14 && k < 8; k++) c = blend(c, dim ? dusk : way.hero, 0.14); return c; });
    const items = sets.map((b, i) => {
      const type = setType(b, face(env, i), false), cloth = dyes[(i + first) % 3], ink = light(cloth) > 0.4 ? sunk(blend(cloth, dusk, 0.5), 0.1) : lit(blend(way.hero, "#ffffff", 0.3), 0.88), f = fit(type, F * 0.84, cw * 0.8, tall ? 2 : 2.6), c = board(CW, FH), z = c.getContext("2d");
      z.scale(K, K); z.translate(cw / 2, F / 2); z.rotate(Math.PI / 2); z.fillStyle = ink; draw(z, f.cut, f.w, f.h, 1e9);
      return { t: type.start, type, f, cloth, pic: c, col: n < cols ? i + (cols - n) / 2 : i % cols, layer: Math.floor(i / cols), p1: roll() * TAU, p2: roll() * TAU, k1: 1.0 + roll() * 0.4, k2: 2.3 + roll() * 0.8 };
    });
    items.forEach((it, i) => { it.gap = i ? clamp((it.t - items[i - 1].t) * 0.95, 0.3, 0.7) : 0.7; });
    const slots = Array.from({ length: Math.max(cols, ...items.map((it) => Math.ceil(it.col) + 1)) }, (_, c) => items.filter((it) => Math.floor(it.col) === c)), shift = n < cols && (cols - n) % 2 ? 0.5 : 0;
    const sun = glow(lit(blend(way.b, "#ffffff", 0.4), 0.7)), p0 = roll() * TAU, hem = blend(room, "#000000", dim ? 0.12 : 0.5), sheen = blend(room, way.a, dim ? 0.5 : 0.55);
    return (g, t, age) => {
      steady(g, W, F); flood(g, W, H, hem);
      const sungAt = items.map((it, i) => { const next = items[i + 1], u = t - it.t, lead = i ? Math.min(0.4, (it.t - items[i - 1].t) * 0.5) : 0.4; return ease((u + lead) / (lead + 0.03)) * (next ? 1 - ease((t - next.t + Math.min(0.4, (next.t - it.t) * 0.5)) / 0.5) : 1); });
      // Whoever's singing has the room; the rest are drawn together to the sides.
      const share = (c) => (slots[c] || []).reduce((w, it) => w + sungAt[items.indexOf(it)] * (WIDE - 0.9) + (it.layer ? 0 : 0.25 * ease((t - it.t + it.gap) / it.gap)), 0.65), spans = Array.from({ length: cols }, (_, c) => share(c)), whole = spans.reduce((a, b) => a + b, 0) + shift, left = []; let run0 = shift / 2; for (const w of spans) { left.push(run0 / whole); run0 += w; }
      // Behind: the same silk, hanging in the dark.
      let open = 0; while (open < cols && slots[open].some((it) => t > it.t + 0.1)) open++;
      g.save(); g.beginPath(); g.rect(0, 0, m * 0.12, F); if (open < cols) g.rect(open ? Math.floor(left[open] * W - m * 0.1) : 0, 0, W * 1.1, F); else g.rect(W - m * 0.12, 0, W, F); g.clip();
      air(g, W, F, (z) => {
        const far = z.createLinearGradient(-W * 0.05, 0, W * 1.05, 0); for (let i = 0; i <= 60; i++) { const x = i / 60, f = 0.5 + 0.3 * Math.sin(x * 23 + 0.9 * Math.sin(t * 0.31) + p0) + 0.2 * Math.sin(x * 51 - t * 0.27 + p0); far.addColorStop(x, blend(hem, sheen, f * f)); }
        z.fillStyle = far; z.fillRect(-W * 0.05, -F * 0.05, W * 1.1, F * 1.1); z.globalCompositeOperation = dim ? "source-over" : "screen"; lamp(z, sun, W * (0.5 + 0.2 * Math.sin(t * 0.22)), 0, Math.max(W, F) * 1.3, dim ? 0.4 : 0.4); over(z);
      }); g.restore();
      env.encore?.(g, "curtain", room);
      const cur = nowAt(items, t, 0.3), order = items.map((_, i) => i).filter((i) => i !== cur); order.push(cur);
      for (const i of order) {
        const it = items[i], u = t - it.t, p = clamp((u + it.gap) / (it.gap + 0.05)); if (p <= 0) continue;
        if (items.some((o) => o.col === it.col && o.layer > it.layer && t > o.t + 0.8)) continue; // hidden by the one hung over it
        const sung = sungAt[i], slot = Math.floor(it.col), room1 = (spans[slot] / whole) * W * 0.98, now = Math.min(CW, Math.max(8, Math.round(room1 * K))), drop = ease(p) * 0.55 + p ** 1.6 * 0.45, long = F * drop * 1.05, kick = u > 0 ? Math.max(Math.exp(-u / 0.8), i === cur ? 1.3 * env.voice.hold(t) : 0) : 0, low = 0.42 * (1 - sung);
        const fold = (x) => 0.62 * Math.sin(x * TAU * it.k1 + it.p1 + t * 0.42) + 0.38 * Math.sin(x * TAU * it.k2 + it.p2 - t * 0.31), body = blend(it.cloth, "#ffffff", 0.12 * sung), at = lerp(0.06, 0.94, voiceAt(it.type, it.f.cut, t));
        // First its light and shade, small: folds from side to side, and a brightness that runs down it with the voice.
        const s = scratch("shade", 96, 240); s.scale(1, 2.5); s.fillStyle = body; s.fillRect(0, 0, 96, 96);
        const down = s.createLinearGradient(0, 0, 0, 96); down.addColorStop(0, veil(dusk, 0.3 + low * 0.6)); down.addColorStop(0.24, veil(dusk, low * 0.8)); down.addColorStop(0.82, veil(dusk, low)); down.addColorStop(1, veil(dusk, 0.16 + low)); s.fillStyle = down; s.fillRect(0, 0, 96, 96);
        if (sung > 0.01) { const run = s.createLinearGradient(0, 0, 26, 96); run.addColorStop(0, veil("#ffffff", 0.05 * sung)); run.addColorStop(clamp(at - 0.32), veil("#ffffff", 0.07 * sung)); run.addColorStop(clamp(at), veil("#ffffff", 0.42 * sung)); run.addColorStop(clamp(at + 0.26), veil("#ffffff", 0)); run.addColorStop(1, veil("#ffffff", 0)); s.fillStyle = run; s.fillRect(0, 0, 96, 96); }
        const side = (x) => (fold(x + 0.02) - fold(x - 0.02)) * 1.9, pleat = (z, w, h, most, up) => { const f = z.createLinearGradient(0, 0, w, 0); for (let k = 0; k <= 40; k++) { const v = side(k / 40); f.addColorStop(k / 40, v > 0 ? veil("#ffffff", Math.min(0.36, v * 0.3) * up) : veil(dusk, Math.min(0.52, -v * 0.46) * most)); } z.fillStyle = f; z.fillRect(0, 0, w, h); }; pleat(s, 96, 96, 1, 1);
        env.encore?.(s, "fabric", body);
        // The lettering on the one being sung bends with the folds and goes in and out of their shade. The rest can do without.
        const cuts = sung > 0.02 ? 22 : 1, bend = CW * 0.022 * sung, c = scratch("cloth", CW, FH); c.clearRect(0, 0, CW, FH); c.globalAlpha = clamp(0.97 - 1.05 * low, 0.2);
        if (cuts < 2) c.drawImage(it.pic, 0, 0, now, FH); else { let x0 = 0; for (let k = 0; k < cuts; k++) { const x1 = Math.round(((k + 1) / cuts) * now), s0 = clamp((k / cuts) * CW + bend * fold(k / cuts), 0, CW), s1 = clamp(((k + 1) / cuts) * CW + bend * fold((k + 1) / cuts), 0, CW); if (s1 > s0 && k > 0 && k < cuts - 1) c.drawImage(it.pic, s0, 0, s1 - s0, FH, x0, 0, x1 - x0, FH); x0 = x1; } }
        c.globalAlpha = 1; if (cuts > 1) { c.globalCompositeOperation = "source-atop"; pleat(c, now, FH, sung, 0); } c.globalCompositeOperation = "destination-over"; c.drawImage(s.canvas, 0.5, 0.5, 95, 239, 0, 0, now, FH); over(c);
        // Then it hangs: every row a little further along the wave than the one above, and lapping over it so no seam shows.
        const cw1 = room1, mid = W * 0.01 + (left[slot] + spans[slot] / whole / 2) * W * 0.98, size = 1.02 + 0.03 * sung + 0.01 * Math.sin(t * 0.7 + it.p1), swing = m * (0.014 + 0.035 * kick), row = Math.round(6 * dot) / dot, lap = Math.ceil(dot * 0.8) / dot;
        const dx = (d) => swing * (0.25 + d) * Math.sin(d * 5.2 - t * 1.25 + it.p1) + m * 0.022 * d * d * Math.sin(t * 0.6 + it.p2), wide = (d) => cw1 * size * (1 + 0.03 * Math.sin(d * 5 + t * 0.8 + it.p2)), blur = m * 0.06;
        for (const way1 of [-1, 1]) { const e = mid + way1 * cw1 * size * 0.48, dark = g.createLinearGradient(e, 0, e + way1 * blur * 1.6, 0); dark.addColorStop(0, veil(dusk, 0.6)); dark.addColorStop(0.5, veil(dusk, 0.2)); dark.addColorStop(1, veil(dusk, 0)); g.fillStyle = dark; g.fillRect(Math.min(e, e + way1 * blur * 1.6), -F * 0.05, blur * 1.6, long + F * 0.05); }
        const end = Math.min(long, F * 1.04); for (let y = -Math.ceil((F * 0.05) / row) * row; y < end; y += row) { const d = y / F, w = wide(d); g.drawImage(c.canvas, 0, clamp(d, 0, 0.99) * FH, now, row * K, mid - w / 2 + dx(d), y, w, Math.min(row, end - y) + lap); }
        if (drop < 0.97) { const r = m * (0.012 + 0.03 * (1 - drop)), d = long / F, w = wide(d) * 1.012, x = mid - w / 2 + dx(d), tube = g.createLinearGradient(0, long - r, 0, long + r); tube.addColorStop(0, blend(body, dusk, 0.75)); tube.addColorStop(0.3, blend(body, "#ffffff", 0.16)); tube.addColorStop(0.62, blend(body, dusk, 0.3)); tube.addColorStop(1, blend(body, dusk, 0.85)); g.fillStyle = tube; g.beginPath(); g.roundRect(x, long - r, w, r * 2, r * 0.7); g.fill(); }
      }
    };
  }

  /* ---------- Water ---------- */
  // Each word stands on the horizon as wide as the sea. The lower half of the frame is only its reflection.
  function water(env, words) {
    const { W, H, roll, way } = env, F = tallOf(H), tall = H > W, m = Math.min(W, H), K = crisp(W, F, 1400), day = light(way.ground) > 0.5, dot = screen.dpr || 1, line = Math.round(F * (tall ? 0.52 : 0.56) * dot) / dot, row = Math.round(2 * dot) / dot, sets = gather(words, bites(words, 6), 0.55), N = nightOf(way);
    const high = day ? blend(way.ground, way.a, 0.38) : N.deep, low = day ? lit(blend(way.ground, "#fff6e8", 0.6), 0.88) : blend(N.deep, N.a, 0.6), warm = day ? lit(vivid(way.b, 60, 0.74, 0.19), 0.6) : lit(blend(N.b, "#ffffff", 0.15), 0.5), ink = day ? sunk(blend(way.hero, way.a, 0.2), 0.12) : N.pale, deep = day ? blend(way.ground, sunk(way.a, 0.3), 0.6) : blend(N.deep, "#000000", 0.3), spark = day ? "#ffffff" : lit(warm, 0.8);
    const items = sets.map((b, i) => {
      const type = setBlock(b, face(env, i), W * 0.92, line * (tall ? 0.78 : 0.74)), f = fit(type, W * 0.92, line * (tall ? 0.78 : 0.74), tall ? 3 : 1.8), pic = print(type, f.w, f.h, ink, 2, K), z = pic.getContext("2d");
      z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = "source-atop"; const foot = z.createLinearGradient(0, 0, 0, pic.height); foot.addColorStop(0.3, veil(warm, 0)); foot.addColorStop(1, veil(day ? way.a : warm, day ? 0.5 : 0.42)); z.fillStyle = foot; z.fillRect(0, 0, pic.width, pic.height);
      return { t: type.start, end: type.end, held: type.held, type, pic, w: pic.wide, h: pic.high };
    });
    items.forEach((it, i) => { it.gap = i ? Math.max(0.14, leadTo(items, i, 0.65, 0.5)) : 0.75; });
    const sun = glow(warm), haze = glow(day ? "#ffffff" : N.a), heart = glow(lit(warm, day ? 0.9 : 0.72)), sparks = Array.from({ length: 80 }, () => [roll(), roll(), roll() * TAU, 0.5 + roll()]);
    const swell = (y, t) => { const d = (y - line) / (F - line), n = 8 / (d + 0.32); return [d, Math.sin(n * 2.6 + t * 1.7), Math.sin(n * 4.3 - t * 2.3 + 1)]; };
    return (g, t, age) => {
      steady(g, W, F); flood(g, W, H, deep); const it = items[nowAt(items, t, 0.1)], hit = t > it.t ? Math.exp(-(t - it.t) / 0.9) : ease((t - it.t + 0.2) / 0.2), sx = W * (0.5 + 0.2 * Math.sin(t * 0.13 + env.phase)), held = env.voice.hold(t), stir = 1 + 1.5 * hit + 0.9 * held, stretch = 1 + 0.55 * held;
      air(g, W, F, (z) => {
        const sky = z.createLinearGradient(0, 0, 0, line); sky.addColorStop(0, high); sky.addColorStop(0.5, blend(high, low, 0.42)); sky.addColorStop(1, low); z.fillStyle = sky; z.fillRect(-W * 0.05, -F * 0.05, W * 1.1, line + F * 0.06);
        const sea = z.createLinearGradient(0, line, 0, F); sea.addColorStop(0, blend(low, deep, 0.35)); sea.addColorStop(0.5, blend(blend(high, low, 0.4), deep, 0.55)); sea.addColorStop(1, deep); z.fillStyle = sea; z.fillRect(-W * 0.05, line, W * 1.1, F * 1.05 - line);
        // The sun is on the horizon, half of it in the water.
        z.globalCompositeOperation = day ? "source-over" : "screen"; lamp(z, haze, W - sx, line, W * (tall ? 2.2 : 1.3), day ? 0.5 : 0.4); lamp(z, sun, sx, line, Math.max(W, line) * (1.0 + 0.12 * hit), day ? 0.8 : 0.62); lamp(z, heart, sx, line, Math.max(W, line) * (0.5 + 0.1 * hit), day ? 0.8 : 0.5); over(z);
        for (let y = line; y < F * 1.05; y += 4) { const [d, a, b] = swell(y, t), v = (a * 0.6 + b * 0.4) * (0.3 + 0.7 * d); z.fillStyle = veil(v > 0 ? low : deep, Math.abs(v) * 0.42 * Math.min(1.5, stir)); z.fillRect(-W * 0.05, y, W * 1.1, 4); }
      });
      env.encore?.(g, "lake", high, [-W, -F, W * 3, F + line]);
      env.encore?.(g, "water", deep, [-W, line, W * 3, F * 2]);
      items.forEach((o, i) => {
        const next = items[i + 1], u = t - o.t, come = u + o.gap; if (come <= 0) return;
        const down = next ? clamp((t - next.t + next.gap * 1.1) / (next.gap * 0.85)) ** 1.8 : 0; if (down >= 1) return;
        // Up out of the water a little too far, then it bobs. A held word goes on growing.
        const p = clamp(come / (o.gap + 0.05)), rise = u < 0.05 ? 1.04 * (1 - (1 - p) ** 2.4) : 1 + 0.04 * Math.exp(-(u - 0.05) / 0.8) * Math.cos((u - 0.05) * 3.4), h = o.h * (1 + 0.28 * (1 - Math.exp(-Math.max(0, u) / Math.max(1.2, o.held * 1.1)))), w = o.w * (1 + 0.012 * Math.sin(t * 0.8)), up = h * (rise * (1 - down) - 0.012 * (1 + Math.sin(t * 1.3))), x = W / 2 - w / 2;
        if (up <= 1) return; const s = o.pic.height / h; g.drawImage(o.pic, 0, 0, o.pic.width, Math.min(o.pic.height, up * s), x, line - up, w, Math.min(h, up));
        // The far water is nearly flat, and the swell gets longer and wider the closer it comes.
        // While a note is held the word stands still and only its reflection goes on growing towards us.
        const PW = o.pic.width, far = (up / 0.92) * stretch;
        for (let y = line; y < F * 1.03; y += row) {
          const [d, a, b] = swell(y, t), back = ((y - line) * 0.92) / stretch + m * 0.024 * d * (a + b * 0.6) * stir; if (back < 0 || back >= up || y - line > far + m * 0.06) continue;
          const dx = m * (0.0015 + 0.028 * d) * (a * 0.7 + b * 0.45) * stir; g.globalAlpha = (day ? 0.72 : 0.78) * (1 - 0.62 * d); g.drawImage(o.pic, 0, Math.min(o.pic.height - 1, (up - back) * s), PW, 1, x + dx, y, w, row);
        }
        g.globalAlpha = 1;
      });
      // Rings from where it came up, lying flat on the water.
      g.save(); g.beginPath(); g.rect(-W, line, W * 3, F); g.clip(); g.strokeStyle = spark;
      for (const o of items) for (let k = 0; k < 4; k++) { const u = t - o.t + 0.12 - k * 0.32; if (u <= 0 || u > 3.4) continue; const r = o.w * 0.3 + W * 0.66 * out(u / 3.4) * (1 + 0.08 * k); g.globalAlpha = (day ? 0.8 : 0.62) * (1 - u / 3.4) ** 1.7 * Math.min(1, u / 0.15); g.lineWidth = m * 0.0055 * (1 + u * 0.5); g.beginPath(); g.ellipse(W / 2, line, r, r * (tall ? 0.52 : 0.26), 0, 0, Math.PI); g.stroke(); }
      // Sparks of light down the middle of the water.
      g.fillStyle = spark; for (const [x, y, p, s] of sparks) { const d = y * y, tw = Math.sin(t * 1.6 * s + p); if (tw < 0.1) continue; g.globalAlpha = tw * 0.8; const w = m * (0.008 + 0.05 * d) * s; g.beginPath(); g.ellipse(sx + (x - 0.5) * W * (0.12 + 0.6 * d) + Math.sin(t * 0.6 + p) * w, line + d * (F - line) * 0.92 + 3, w, m * (0.0012 + 0.003 * d), 0, 0, TAU); g.fill(); }
      g.restore(); const edge = g.createLinearGradient(0, 0, W, 0); edge.addColorStop(0, veil(spark, 0)); edge.addColorStop(clamp(sx / W), veil(spark, 0.9)); edge.addColorStop(1, veil(spark, 0)); g.fillStyle = edge; g.fillRect(0, line - 1, W, 2);
    };
  }

  /* ---------- Passing ---------- */
  // Words hang in the air at their own depths and drift towards us. The one being sung is where the lens is focused.
  function passing(env, words) {
    const { W, H, roll, way } = env, F = tallOf(H), tall = H > W, m = Math.min(W, H), day = light(way.ground) > 0.5, N = nightOf(way), sets = gather(words, bites(words, 6), 0.6), deep = day ? way.ground : N.deep, inks = day ? [sunk(way.hero, 0.16), sunk(blend(way.a, way.hero, 0.3), 0.24)] : [N.pale, lit(blend(N.b, "#ffffff", 0.45), 0.74)], K = Math.min(1.25, crisp(W, F, 1500)), STEP = Math.log(tall ? 3.4 : 4.6), side = env.lean ? 1 : -1;
    const items = sets.map((b, i) => {
      const type = setBlock(b, face(env, i), W * 0.9, F * (tall ? 0.56 : 0.76)), f = fit(type, W * 0.9, F * (tall ? 0.56 : 0.76), tall ? 3.2 : 2), pad = m * 0.09, pic = print(type, f.w, f.h, inks[i % 2], pad, K);
      return { t: type.start, held: type.held, type, x: (0.1 + 0.16 * roll()) * (roll() < 0.5 ? -1 : 1), y: i % 2 ? side : -side, w: pic.wide, h: pic.high, prints: soften(pic, 5), turn: (roll() - 0.5) * 0.06 };
    });
    const n = items.length, at = dolly(items, 0.045, 1.1, 0.62), sun = glow(day ? lit(blend(way.ground, "#ffffff", 0.6), 0.9) : N.a), second = glow(day ? lit(way.b, 0.5) : N.b), discs = [day ? "#ffffff" : N.a, day ? lit(way.a, 0.6) : N.b, day ? "#ffffff" : N.pale].map((c, i) => glow(c, i === 1));
    /** Where word `k` is, how big, how blurred and how solid. */
    const pose = (k, cam, t) => {
      const o = items[k], d = cam - k;
      // Those still to come wait above and below the lettering in front, and swing in to the middle as they near.
      const away = Math.max(0, -d - 0.05), off = out(away * 1.15), s = Math.exp(STEP * (d < 0 ? d * 0.94 : d * 1.05)), blur = clamp((Math.abs(d) - 0.07) * (d > 0 ? 9 : 4.6), 0, d > 0 ? 5 : 3.2), seen = d > 0 ? 0.75 * clamp((0.92 - d) / 0.62) + 0.25 * clamp(1 - (d - 0.05) * 5) : clamp(0.55 + 0.5 * Math.exp(d * 2)) * clamp((d + 3) / 0.6), w = o.w * s, h = o.h * s;
      const px = W * (o.x * off * 1.5 + 0.014 * Math.sin(t * 0.4 + k) - o.x * Math.max(0, d - 0.05) * 3), py = F * (o.y * off * (tall ? 0.36 : 0.39) * (1 - 0.12 * Math.max(0, away - 1)) + 0.01 * Math.cos(t * 0.5 + k) - o.y * Math.max(0, d - 0.05) * 0.5);
      return { px, py, w, h, blur, seen };
    };
    // Out of focus lights, spread so that there are as many far off as close by.
    const motes = Array.from({ length: 34 + n * 14 }, (_, i) => { const z = -0.8 + roll() * (n + 2.6), wide = 0.62 * Math.exp(STEP * 0.7 * (0.3 + roll() * 1.7)); return { z, x: (roll() * 2 - 1) * wide * W, y: (roll() * 2 - 1) * wide * F, s: 0.4 + roll() ** 2 * 1.4, c: i % 3 }; }).sort((p, q) => q.z - p.z);
    return (g, t, age) => {
      const cam = at(t); steady(g, W, F); flood(g, W, H, deep);
      air(g, W, F, (z) => { z.fillStyle = deep; z.fillRect(-W, -F, W * 3, F * 3); z.globalCompositeOperation = day ? "source-over" : "screen"; const big = Math.max(W, F); lamp(z, sun, W * (0.5 + 0.14 * Math.sin(t * 0.23)), F * (0.42 + 0.08 * Math.cos(t * 0.19)), big * 1.2, day ? 0.7 : 0.6); lamp(z, second, W * (0.5 - 0.44 * Math.sin(t * 0.17 + 1)), F * 0.98, big * 1.15, 0.55); lamp(z, second, W * (0.5 + 0.44 * Math.sin(t * 0.17 + 1)), 0, big * 0.9, day ? 0.45 : 0.3);
        // The one in focus lights the air round it.
        const k = nowAt(items, t, 0.1), o = items[k], d = cam - k, near = clamp(1 - Math.abs(d) * 4) * (0.3 + 0.5 * Math.exp(-Math.max(0, t - o.t) / 0.7)); if (near > 0.02 && !day) { const { px, py, w, h } = pose(k, cam, t); z.globalAlpha = near; z.drawImage(o.prints[5], W / 2 + px - w * 0.52, F / 2 + py - h * 0.54, w * 1.04, h * 1.08); } });
      env.encore?.(g, "hall", deep);
      const cast = (near) => { g.globalCompositeOperation = day ? "source-over" : "screen"; for (const o of motes) { const d = cam - o.z; if (d > 0.9 || d < -2.6 || near !== d > 0.02) continue; const s = Math.exp(STEP * 0.7 * d), px = W / 2 + o.x * s, py = F / 2 + o.y * s, size = m * (o.c === 1 ? 0.045 : 0.085) * o.s * (0.25 + s + Math.abs(d) * 0.1); if (Math.abs(px - W / 2) > W * 0.55 + size || Math.abs(py - F / 2) > F * 0.55 + size) continue; lamp(g, discs[o.c], px, py, size * 2, (day ? 0.55 : 0.38) * clamp((d + 2.6) / 1.4) * clamp((0.9 - d) / 0.5)); } over(g); };
      cast(false);
      for (let k = n - 1; k >= 0; k--) {
        const o = items[k], d = cam - k; if (d < -3 || d > 0.98) continue;
        const { px, py, w, h, blur, seen } = pose(k, cam, t);
        if (seen < 0.01) continue;
        g.save(); g.translate(W / 2 + px, F / 2 + py); g.rotate(o.turn * d * 2);
        // Close by, one soft copy is as good as a blend of two.
        const lo = d > 0.3 ? Math.round(blur) : Math.floor(blur), mix = d > 0.3 ? 0 : blur - lo; for (const [l, a] of [[lo, 1], [Math.min(5, lo + 1), mix]]) if (a > 0.02) { g.globalAlpha = clamp(seen * (l === lo && mix > 0.5 ? 2 - 2 * mix : a)); g.drawImage(o.prints[l], -w / 2, -h / 2, w, h); }
        g.restore();
      }
      cast(true); g.globalAlpha = 1;
    };
  }

  /* ---------- Aurora ---------- */
  // The word's own light, drawn out into curtains that reach the top and the bottom of the frame.
  function aurora(env, words) {
    // Here words don't act out what they mean: the light has to stay on the letters it comes from.
    const { W, H, roll, way } = env, F = tallOf(H), tall = H > W, m = Math.min(W, H), N = nightOf(way), sets = gather(words.map((w) => ({ ...w, act: undefined })), bites(words, 6), 0.55), BW = tall ? 260 : 460, BH = tall ? 220 : 130, third = lit(vivid(blend(way.a, way.b, 0.5), 150, 0.7, 0.2), 0.45), tints = [N.a, N.b, third, N.a].map(rgb);
    const items = sets.map((b, i) => {
      const type = setBlock(b, face(env, i), W * 0.9, F * (tall ? 0.42 : 0.5)), f = fit(type, W * 0.9, F * (tall ? 0.42 : 0.5), tall ? 3 : 1.8);
      // Squashed to a single line of light: bright where there are stems, dark between the letters.
      const c = board(BW, 96), z = c.getContext("2d", { willReadFrequently: true }); z.translate(BW / 2, 48); z.scale(BW / W, 96 / f.h); z.fillStyle = "#fff"; draw(z, f.cut, f.w, f.h, 1e9);
      const px = z.getImageData(0, 0, BW, 96).data, raw = new Float32Array(BW), line = new Float32Array(BW + 2); let top = 0.01; for (let x = 0; x < BW; x++) { let v = 0; for (let y = 0; y < 96; y++) v += px[(y * BW + x) * 4 + 3]; raw[x] = v; } for (let x = 0; x < BW; x++) { line[x] = raw[x] * 0.6 + 0.2 * ((raw[x - 1] || 0) + (raw[x + 1] || 0)); top = Math.max(top, line[x]); } let sum = 0; for (let x = 0; x < BW; x++) sum += line[x] = (line[x] / top) ** 1.25;
      const even = clamp((0.2 * BW) / Math.max(1, sum), 0.4, 1.15); for (let x = 0; x < BW; x++) line[x] *= even; // heavy lettering would otherwise drown the word in light
      // The same again without its detail, for the haze behind.
      const mist = new Float32Array(BW + 2), wide = Math.round(BW * 0.03); let run = 0; for (let x = -wide; x < BW; x++) { run += (line[x + wide] || 0) - (line[x - wide - 1] || 0); if (x >= 0) mist[x] = run / (wide * 2 + 1); }
      return { t: type.start, held: type.held, type, f, lines: [line, mist], p: roll() * TAU };
    });
    const layers = [{ far: 0.7, s: 1, k: 2.2, v: 0.5, w: 0.034, a: 1.6, u: 9, soft: 0 }, { far: 0.58, s: 1.05, k: 3.1, v: -0.66, w: 0.026, a: 1.15, u: 14, soft: 0 }, { far: 0.86, s: 1.12, k: 1.6, v: 0.36, w: 0.06, a: 1.7, u: 5, soft: 1 }], tail = new Float32Array(BW), stars = Array.from({ length: 70 }, () => [roll(), roll(), 0.4 + roll(), roll() * TAU]), airs = [glow(N.a), glow(N.b)], sx = new Float32Array(BW), cx = new Float32Array(BW), sum = new Float32Array(BW * BH * 3), strip = new Float32Array((BW + 2) * 3), dark = rgb(blend(N.deep, "#000000", 0.4)), dusk = rgb(blend(N.deep, N.a, 0.14));
    let sheet = null;
    return (g, t, age) => {
      for (let y = 0; y < BH; y++) { const e = Math.abs((y + 0.5) / BH - 0.5) * 2, r = lerp(dusk[0], dark[0], e), q = lerp(dusk[1], dark[1], e), b = lerp(dusk[2], dark[2], e); for (let o = y * BW * 3, end = o + BW * 3; o < end; o += 3) { sum[o] = r; sum[o + 1] = q; sum[o + 2] = b; } }
      items.forEach((it, i) => {
        const next = items[i + 1], u = t - it.t + 0.2; if (u <= 0) return; const gone = next ? ease((t - next.t + 0.15) / 0.9) : 0; if (gone >= 1) return;
        const sung = next && t > next.t ? 0 : env.voice.hold(t), reach = (0.1 + 0.9 * out(u / 0.95)) * (1 + 0.4 * sung), flash = (1 + 0.45 * sung + 0.8 * Math.exp(-Math.max(0, u - 0.2) / 0.5)) * clamp(u / 0.2), half = (it.f.h / F) * 0.5;
        layers.forEach((l, n) => {
          if (gone > 0.35 && n === 1) return;
          // Colours drift through it from side to side, fine rays flicker in it, and each part of it hangs to a length of its own.
          const from = it.lines[l.soft];
          for (let x = 0; x < BW; x++) { const p = x / BW, c = ((((p * 1.1 + t * 0.055 * (n % 2 ? -1 : 1) + n * 0.31 + it.p) % 1) + 1) % 1) * 3, k = Math.floor(c), f = c - k, ray = l.soft ? 1 : 0.72 + 0.28 * Math.sin(p * 210 + 3 * Math.sin(p * 17 + t * 0.6) + t * l.v), v = from[x] * ray * (0.66 + 0.34 * Math.sin(p * 13 + t * 0.9 * l.v + it.p + n)); for (let q = 0; q < 3; q++) strip[x * 3 + q] = v * lerp(tints[k][q], tints[k + 1][q], f); const w = p * l.u + t * l.v * 0.5; sx[x] = Math.sin(w); cx[x] = Math.cos(w); const long = Math.max(0.02, l.far * reach * (0.8 + 0.2 * Math.sin(p * l.u * 1.4 - t * l.v + n) + 0.08 * Math.sin(p * l.u * 4.1 + t * 0.8))); tail[x] = 1 / (long * long); }
          for (let y = 0; y < BH; y++) {
            const d = ((y + 0.5) / BH - 0.5) * 1.06, e = Math.abs(d), ee = e * e, off = Math.max(0, e - half * 0.4);
            const a = l.a * flash * (1 - gone) * (0.36 + 0.64 * ease((e - half * 0.6) / 0.16)), loose = ease(off * 2.2) * (1 + gone), wide = l.s + off * off * 0.7 + gone * 0.2, dx = BW * l.w * loose * Math.sin(d * l.k - t * l.v + it.p + n);
            // The curtain is gathered closer in some places than in others, and that moves along it.
            const go = 1 / wide, x0 = BW / 2 - (BW / 2 + dx) * go, bunch = BW * l.w * loose, cb = bunch * Math.cos(d * l.k * 0.8 + it.p), sb = bunch * Math.sin(d * l.k * 0.8 + it.p); let o = y * BW * 3;
            for (let x = 0; x < BW; x++, o += 3) { const fall = 1 - ee * tail[x]; if (fall <= 0) continue; const p = x0 + x * go + sx[x] * cb + cx[x] * sb; if (p < 0 || p >= BW - 1) continue; const c = p | 0, f = p - c, m2 = a * fall, h = m2 * (1 - f), j = m2 * f, s = c * 3; sum[o] += strip[s] * h + strip[s + 3] * j; sum[o + 1] += strip[s + 1] * h + strip[s + 4] * j; sum[o + 2] += strip[s + 2] * h + strip[s + 5] * j; }
          }
        });
      });
      const z = scratch("rays", BW, BH); sheet ||= z.createImageData(BW, BH); const px = sheet.data; for (let s = 0, o = 0; s < sum.length; s += 3, o += 4) { px[o] = sum[s]; px[o + 1] = sum[s + 1]; px[o + 2] = sum[s + 2]; px[o + 3] = 255; } z.putImageData(sheet, 0, 0);
      z.globalCompositeOperation = "screen"; z.save(); z.scale(BW / W, BH / F); lamp(z, airs[0], W * (0.28 + 0.1 * Math.sin(t * 0.2)), F * 0.5, Math.max(W, F) * 0.9, 0.2); lamp(z, airs[1], W * (0.74 + 0.1 * Math.cos(t * 0.17)), F * 0.5, Math.max(W, F) * 0.9, 0.18); z.restore();
      steady(g, W, F); flood(g, W, H, N.deep); g.drawImage(z.canvas, -W * 0.03, -F * 0.03, W * 1.06, F * 1.06);
      env.encore?.(g, "mist", N.deep);
      g.fillStyle = N.pale; for (const [x, y, s, p] of stars) { g.globalAlpha = 0.4 * s * (0.55 + 0.45 * Math.sin(t * 0.9 * s + p)); const r = m * 0.0028 * (0.6 + s); g.fillRect(x * W, y * F, r, r); } g.globalAlpha = 1;
      const i = nowAt(items, t, 0.14), show = (it, a, u) => { if (a <= 0) return; const s = 1 + 0.06 * (1 - Math.exp(-Math.max(0, u) / Math.max(1.2, it.held))); g.save(); g.globalAlpha = a; g.translate(W / 2, F / 2); g.scale(s, s); g.fillStyle = N.pale; if (t < it.f.cut.done) { g.globalAlpha = 0.16 * a * ease((u + 0.14) / 0.2); draw(g, { ...it.f.cut, text: null, loose: true, parts: it.f.cut.parts.filter((q) => q.t > t + 0.1) }, it.f.w, it.f.h, 1e9); g.globalAlpha = a; } draw(g, it.f.cut, it.f.w, it.f.h, t, "unfold"); g.restore(); }; // those still to be sung are there already, faintly
      if (i) show(items[i - 1], 1 - ease((t - items[i].t + 0.14) / 0.2), t - items[i - 1].t); show(items[i], 1, t - items[i].t);
    };
  }

  /* ---------- Eclipse ---------- */
  // One enormous sun goes over, and the words turn to shadow exactly where its edge meets them.
  function eclipse(env, words) {
    const { W, H, roll, way } = env, F = tallOf(H), tall = H > W, m = Math.min(W, F), N = nightOf(way), sets = gather(words, bites(words, 6), 0.55), deep = blend(N.deep, "#000000", 0.15), hot = lit(blend(vivid(way.b, 50), "#ffffff", 0.12), 0.62), rim = lit(blend(hot, "#ffffff", 0.6), 0.86), core = lit(blend(vivid(way.a, 20), hot, 0.35), 0.46), shadow = sunk(blend(deep, core, 0.06), 0.06), ink = lit(blend(way.hero, hot, 0.25), 0.8), R = tall ? W * 0.74 : F * 0.66, side = env.lean ? 1 : -1;
    const items = sets.map((b, i) => { const type = setBlock(b, face(env, i), W * 0.9, F * (tall ? 0.72 : 0.8)); return { t: type.start, held: type.held, type, f: fit(type, W * 0.9, F * (tall ? 0.72 : 0.8), tall ? 3.8 : 2.3) }; }), at = dolly(items, 0.012, 0.85, 0.5), pitch = F * 1.02;
    // Its halo, softest where it's furthest out.
    const halo = board(512, 512), z = halo.getContext("2d"), r = 512 / 2 / 1.7, ring = z.createRadialGradient(256, 256, r * 0.9, 256, 256, 256); [[0, 1], [0.13, 1], [0.17, 0.72], [0.26, 0.44], [0.45, 0.2], [0.7, 0.07], [1, 0]].forEach(([k, a]) => ring.addColorStop(k, veil(k < 0.2 ? rim : hot, a))); z.fillStyle = ring; z.fillRect(0, 0, 512, 512);
    const stop = words[words.length - 1].end, from = env.from ?? words[0].start, span = Math.max(3.2, stop - from + 1.2);
    return (g, t, age) => {
      const q = (t - from) / span, go = q < 1 ? q : 1 + (1 - Math.exp(-(q - 1))) * 0.3, x = W * (0.5 + side * (tall ? 0.6 : 0.42) * (go * 2 - 1)), y = F * (0.5 - 0.1 * Math.sin(clamp(go) * Math.PI) + (tall ? 0.34 * (0.5 - go) : 0.06)), i = nowAt(items, t), swell = Math.max(env.voice.hold(t), Math.exp(-Math.max(0, t - items[i].t) / 0.8) * (t > items[i].t ? 1 : 0)), rr = R * (1 + 0.012 * Math.sin(t * 0.7) + 0.02 * swell + 0.035 * env.voice.hold(t)), cam = at(t);
      steady(g, W, F); flood(g, W, H, deep); air(g, W, F, (z) => { z.fillStyle = deep; z.fillRect(-W, -F, W * 3, F * 3); z.globalAlpha = 0.86 + 0.14 * swell; const big = rr * 1.7 * (1 + 0.05 * swell); z.drawImage(halo, x - big, y - big, big * 2, big * 2); });
      env.encore?.(g, "wall", deep);
      const type = (ink) => { g.fillStyle = ink; items.forEach((it, k) => { const d = k - cam; if (Math.abs(d) > 0.96) return; const u = Math.max(0, t - it.t), s = 1 + 0.06 * (1 - Math.exp(-u / 2)); g.save(); g.translate(W / 2, F / 2 + d * pitch); g.scale(s, s); draw(g, it.f.cut, it.f.w, it.f.h, 1e9, "unfold", { held: t }); g.restore(); }); };
      type(ink);
      g.save(); g.beginPath(); g.arc(x, y, rr, 0, TAU); g.clip();
      const disc = g.createLinearGradient(x - rr * 0.5 * side, y - rr, x + rr * 0.5 * side, y + rr); disc.addColorStop(0, rim); disc.addColorStop(0.42, hot); disc.addColorStop(1, core); g.fillStyle = disc;
      const mask = [Math.max(-W * 0.06, x - rr), Math.max(-F * 0.06, y - rr), Math.min(W * 1.12, rr * 2), Math.min(F * 1.12, rr * 2)];
      g.fillRect(...mask); env.encore?.(g, "paper", hot, mask);
      type(shadow); g.restore();
      g.strokeStyle = rim; for (const [w, a] of [[0.022, 0.25], [0.004, 1]]) { g.globalAlpha = a; g.lineWidth = m * w; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.stroke(); } g.globalAlpha = 1;
    };
  }

  /* ---------- Spill ---------- */
  // The letters run down in long threads of light, and where those end the next word gathers. The line falls through the whole frame.
  function spill(env, words) {
    const { W, H, roll, way } = env, F = tallOf(H), tall = H > W, m = Math.min(W, H), K = crisp(W, F, 1500), day = light(way.ground) > 0.5, N = nightOf(way), bed = day ? way.ground : N.deep, inks = day ? [way.hero, way.a, way.b].map((c) => legible(c, bed, "#0a0612", 0.45)) : [N.pale, lit(blend(N.a, "#ffffff", 0.42), 0.78), lit(blend(N.b, "#ffffff", 0.42), 0.78)], sets = gather(words, bites(words, 6), 0.55), n = sets.length, pitch = F * (tall ? 0.56 : 0.78), turn = Math.floor(roll() * 2), COLS = 320, ROWS = 120;
    const items = sets.map((b, i) => {
      const type = setBlock(b, face(env, i), W * 0.88, pitch * 0.58), f = fit(type, W * 0.88, pitch * 0.58, tall ? 3 : 1.9), colour = i % 2 ? inks[1 + ((i >> 1) + turn) % 2] : inks[0], c = board(COLS, ROWS), z = c.getContext("2d", { willReadFrequently: true });
      z.scale(COLS / f.w, ROWS / f.h); z.translate(f.w / 2, f.h / 2); z.fillStyle = "#fff"; draw(z, f.cut, f.w, f.h, 1e9); const px = z.getImageData(0, 0, COLS, ROWS).data, low = [], top = [];
      for (let x = 0; x < COLS; x++) { let a = -1, o = -1; for (let y = 0; y < ROWS; y++) if (px[(y * COLS + x) * 4 + 3] > 150) { if (a < 0) a = y; o = y; } top.push(a < 0 ? null : (a + 0.5) / ROWS - 0.5); low.push(o < 0 ? null : (o + 0.6) / ROWS - 0.5); }
      return { t: type.start, end: type.end, type, f, w: f.w, h: f.h, colour, y: i * pitch, low, top, pic: print(type, f.w, f.h, colour, 2, K) };
    });
    const ends = (it, x, key) => { const k = Math.floor(((x + it.w / 2) / it.w) * COLS); return k < 0 || k >= COLS || it[key][k] == null ? null : it.y + it[key][k] * it.h; };
    // As even as the strings of a harp. How far each one falls follows a slow curve, so the ends draw a shape of their own.
    const gap = Math.max(4.8, m * 0.0128), falls = [];
    for (let i = -1; i < n; i++) {
      const from = items[i], next = items[i + 1], list = [], wide = (from || next).w, a = roll() * TAU, b = roll() * TAU;
      for (let x = -wide / 2; x < wide / 2; x += gap) {
        const y0 = from ? ends(from, x, "low") : next.y - F * 1.3, hit = next ? ends(next, x, "top") : null; if (y0 == null || (!from && hit == null)) continue;
        const c = clamp(0.5 + 0.34 * Math.sin((x / W) * 9 + a) + 0.22 * Math.sin((x / W) * 23 + b)), long = next ? pitch * (0.82 + 0.6 * c) : F * (0.22 + 0.72 * c); // those that miss the next word go on down behind it
        list.push({ x, y0, hit: hit != null, y1: hit != null ? hit + m * 0.006 : (from || next).y + (from ? from.h * 0.42 : 0) + long, late: 0.32 * (0.5 + 0.5 * Math.sin((x / W) * 13 + b)) });
      }
      falls.push({ from, next, list });
    }
    const at = dolly(items, 0.03, 0.95, 0.55), sun = glow(day ? "#ffffff" : N.a), other = glow(day ? lit(way.b, 0.65) : N.b), bead = glow(day ? inks[1] : "#ffffff"), fat = Math.max(1.2, gap * 0.36), BANDS = 10;
    return (g, t, age) => {
      const cam = at(t), aim = n > 1 ? lerp(0.32, 0.55, ease(cam)) : 0.32, base = F * aim - cam * pitch;
      steady(g, W, F); flood(g, W, H, bed); air(g, W, F, (z) => { z.fillStyle = bed; z.fillRect(-W, -F, W * 3, F * 3); z.globalCompositeOperation = day ? "source-over" : "screen"; const big = Math.max(W, F); lamp(z, sun, W * (0.5 + 0.24 * Math.sin(t * 0.21)), F * 0.25, big * 1.2, day ? 0.6 : 0.5); lamp(z, other, W * (0.5 - 0.3 * Math.sin(t * 0.17)), F * 1.02, big * 1.2, day ? 0.45 : 0.5); });
      env.encore?.(g, "wall", bed);
      g.save(); g.translate(W / 2, base); const seen = (y0, y1) => y1 > -base - F * 0.06 && y0 < F * 1.06 - base;
      for (const { from, next, list } of falls) {
        const begin = from ? from.t - 0.02 : -1e3, until = next ? next.t - 0.04 : from.t + clamp((from.end - from.t) * 1.05, 1.2, 3), u = t - begin; if (u <= 0) continue; const top = from ? from.y - from.h / 2 : -F * 1.3, foot = next ? next.y + next.h * 0.2 : from.y + F * 1.1; if (!seen(top, foot)) continue;
        const span = Math.max(0.2, until - begin), after = Math.max(0, t - until), last = from ? from.colour : blend(bed, next.colour, 0.35), to = next ? next.colour : inks[1 + ((n >> 1) + turn) % 2], y0 = from ? from.y : -base, y9 = next ? next.y - next.h * 0.3 : from.y + F * 0.95, tips = [], bands = Array.from({ length: BANDS }, () => new Path2D()), rest = from ? from.y + from.h * 0.42 : 0;
        for (const s of list) {
          // Down quickly at first, then taking its time, and always there when the next word is.
          const p = from ? clamp((u / span - s.late) / (1 - s.late)) : 1, run = p < 1 ? 0.55 * (1 - (1 - p) ** 2.6) + 0.45 * p : 1, y1 = lerp(from ? Math.max(s.y0, rest - (1 - run) * from.h * 0.3) : s.y0, s.y1 + (s.hit ? 0 : F * 0.06 * (1 - Math.exp(-after / 1.5))), run), long = y1 - s.y0; if (long < 2) continue;
          // Neighbours swing together, so the whole fall moves like one cloth. A string held at both ends bows in the middle instead.
          const pinned = s.hit && p >= 1, wave = Math.sin(t * 1.15 + s.x * 0.0075 * (720 / m)) * 0.7 + Math.sin(t * 0.7 - s.x * 0.013 * (720 / m)) * 0.45, sway = Math.min(1.2, long / (F * 0.35)) * m * 0.02 * wave, ring = pinned && from ? Math.exp(-after / 0.6) * m * 0.01 * Math.sin(after * 10 - s.x * 0.01) : 0, bow = (pinned ? 1 : 0.35) * (sway + ring), end = pinned ? 0 : sway * 1.5;
          // Cut into lengths of one colour each, which is far cheaper than a gradient.
          const steps = Math.max(2, Math.min(12, Math.round(long / 40))); let band = -1, px = s.x, py = s.y0;
          for (let k = 1; k <= steps; k++) { const q = k / steps, x = s.x + bow * 4 * q * (1 - q) + end * q * q, y = s.y0 + long * q; if (y + base > -20 && py + base < F * 1.05) { const c = clamp(Math.floor(((py + y) / 2 - y0) / (y9 - y0) * BANDS), 0, BANDS - 1); if (c !== band) { bands[c].moveTo(px, py); band = c; } bands[c].lineTo(x, y); } px = x; py = y; }
          if (!pinned && y1 + base < F * 1.05 && y1 + base > -F * 0.05) tips.push([px, py]);
        }
        g.lineWidth = fat; g.globalAlpha = day ? 0.8 : 0.62; bands.forEach((path, k) => { g.strokeStyle = blend(last, to, k / (BANDS - 1)); g.stroke(path); });
        if (!day) g.globalCompositeOperation = "lighter"; const size = fat * 4.6; for (const [x, y] of tips) g.drawImage(bead, x - size / 2, y - size / 2, size, size); g.globalAlpha = 1; over(g);
      }
      items.forEach((it) => {
        const u = t - it.t + 0.2; if (u <= 0 || !seen(it.y - it.h / 2, it.y + it.h / 2)) return;
        // Gathers from the top, where the threads come in.
        const p = ease(u / 0.26), w = it.pic.wide, h = it.pic.high, grow = 1 + 0.05 * (1 - Math.exp(-Math.max(0, u - 0.2) / 1.4)); g.drawImage(it.pic, 0, 0, it.pic.width, Math.max(1, it.pic.height * p), -w / 2, it.y - h / 2, w, h * p * (p < 1 ? 1 : grow));
      });
      g.restore();
    };
  }

  /* ---------- Slow turn ---------- */
  // Letters too big for the frame turn past the camera, out of focus. The word being sung comes clear in front of them.
  function slowturn(env, words) {
    const { W, H, roll, way } = env, F = tallOf(H), tall = H > W, m = Math.min(W, H), day = light(way.ground) > 0.5, N = nightOf(way), sets = gather(words, bites(words, 6), 0.55), bed = day ? way.ground : N.deep, ink = day ? sunk(way.hero, 0.12) : N.pale, K = crisp(W, F, 1500), Q = 460 / Math.max(W, F), side = env.lean ? 1 : -1;
    const made = (word, i) => {
      const s = [...(word.sung ?? word.text)].find((c) => /[\p{L}\p{N}]/u.test(c)) || "o", type = setType([{ text: s, start: 0, end: 1 }], i % 2 ? env.cast.loud[0] : env.cast.voice, s.toLowerCase() !== "i"), cut = type.cut(0.8), ratio = clamp(cut.w / cut.h, 0.35, 1.4), hue = day ? blend(bed, i % 2 ? way.a : way.b, 0.6) : blend(bed, i % 2 ? N.a : N.b, 0.72);
      const cards = [blend(hue, day ? sunk(hue, 0.1) : bed, day ? 0.3 : 0.5), day ? lit(hue, 0.5) : blend(hue, "#ffffff", 0.16)].map((c, k) => {
        const pic = print(type, 380 * ratio, 380, c, 46, 1); if (k) { const z = pic.getContext("2d"); z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = "source-atop"; const f = z.createLinearGradient(0, 0, pic.width, pic.height); f.addColorStop(0, veil("#ffffff", 0.4)); f.addColorStop(0.5, veil("#ffffff", 0)); f.addColorStop(1, veil(bed, 0.5)); z.fillStyle = f; z.fillRect(0, 0, pic.width, pic.height); }
        return soften(pic, 4);
      });
      return { cards, ratio: cards[0][0].width / cards[0][0].height, spin: roll() - 0.5, x: (roll() - 0.5) * 0.3, y: (roll() - 0.5) * 0.24 };
    };
    const items = sets.map((b, i) => {
      const type = setBlock(b, face(env, i), W * 0.88, F * (tall ? 0.56 : 0.66)), f = fit(type, W * 0.88, F * (tall ? 0.56 : 0.66), tall ? 3.2 : 1.8), pad = m * 0.08;
      return { t: type.start, held: type.held, type, f, prints: soften(print(type, f.w, f.h, ink, pad, K), 4), shade: soften(print(type, f.w, f.h, day ? lit(bed, 0.8) : bed, pad, Math.min(K, 0.5)), 3)[3], w: f.w + pad * 2, h: f.h + pad * 2 };
    });
    const giants = [...sets.map((b, i) => made(b.find((w) => !w.tuck) || b[0], i)), made(words[words.length - 1], sets.length)], at = dolly(items, 0.1, 1.1, 0.6), sun = glow(day ? "#ffffff" : N.a), other = glow(day ? lit(way.b, 0.6) : N.b), D = 1.7;
    return (g, t, age) => {
      const cam = at(t) + 0.02 * age, v = scratch("small", W * Q, F * Q), VW = v.canvas.width, VH = v.canvas.height, big = Math.max(VW, VH); v.fillStyle = bed; v.fillRect(0, 0, VW, VH); v.globalCompositeOperation = day ? "source-over" : "screen"; lamp(v, sun, VW * (0.5 + 0.24 * Math.sin(t * 0.2)), VH * 0.3, big * 1.3, day ? 0.7 : 0.42); lamp(v, other, VW * (0.5 - 0.24 * Math.sin(t * 0.2)), VH, big, 0.34); over(v);
      env.encore?.(v, "fabric", bed);
      for (let k = giants.length - 1; k >= 0; k--) {
        const o = giants[k], d = cam - k; if (d < -1.9 || d > 1.2) continue;
        // Sideways on when it's far off or going by, and never when it's the one in the middle.
        const near = Math.exp(d * 0.72), high = Math.max(VH * 1.9, VW * 1.05) * near, wide = high * o.ratio, a = side * (d * 0.8 + o.spin * 0.4 + 0.16 * Math.sin(t * 0.35 + k)), cos = Math.cos(a), sin = Math.sin(a), X = VW * (0.5 + o.x - side * d * (tall ? 1.0 : 0.6) * near), Y = VH * (0.5 + o.y * near), blur = Math.round(clamp(1.6 + Math.abs(d) * 1.5, 0, 4)), seen = clamp((d + 1.9) / 0.8) * clamp((1.2 - d) / 0.55);
        if (cos < 0.05 || X + wide < 0 || X - wide > VW) continue;
        // A few cards one behind the other make it thick; the front one takes the light.
        [0.05, 0.026, 0].forEach((z0, c) => { if (c === 1 && blur > 2) return;
          const pic = o.cards[c === 2 ? 1 : 0][blur], cuts = 18, at = (u) => { const w = (u - 0.5) * wide, z = w * sin + z0 * high * cos, s = D / (D + z / high); return [X + (w * cos - z0 * high * sin) * s, s]; }; v.globalAlpha = seen;
          let [x0, s0] = at(0); x0 = Math.round(x0); for (let j = 1; j <= cuts; j++) { const [e, s1] = at(j / cuts), x1 = Math.round(e); if (x1 > x0 && x0 < VW && x1 > 0) { const h = (high * (s0 + s1)) / 2; v.drawImage(pic, ((j - 1) / cuts) * pic.width, 0, pic.width / cuts, pic.height, x0, Y - h / 2, x1 - x0, h); } if (x1 > x0) x0 = x1; s0 = s1; }
        });
      }
      // Shrunk and grown again, which is what puts it out of focus.
      const s = scratch("soft", VW * 0.42, VH * 0.42); s.drawImage(v.canvas, 0, 0, s.canvas.width, s.canvas.height); v.globalAlpha = 1; v.drawImage(s.canvas, 0, 0, VW, VH);
      const shown = items.map((it, i) => {
        const next = items[i + 1], lead = i ? leadTo(items, i, 0.5, 0.42) : 0.6, u = t - it.t; if (u < -lead) return null; const off = next ? leadTo(items, i + 1, 0.5, 0.46) : 1, gone = next ? ease((t - next.t + off) / (off * 0.8)) : 0; if (gone >= 1) return null;
        const p = ease((u + lead) / (lead + 0.02)), s = 1 + 0.08 * (1 - p) + 0.07 * (1 - Math.exp(-Math.max(0, u) / Math.max(1.4, it.held))) + 0.3 * gone * gone; return { it, blur: 4 * (1 - p) + 4 * gone, a: p * (1 - gone), w: it.w * s, h: it.h * s, x: W / 2 + W * 0.006 * Math.sin(t * 0.6 + i), y: F / 2 + F * 0.008 * Math.cos(t * 0.5 + i) };
      }).filter(Boolean);
      // A soft dark edge round the word, so it reads over anything that goes by behind it.
      for (const o of shown) { v.globalAlpha = 0.95 * o.a; for (const k of [1.05, 1.015]) { const w = (o.w * k) / 1.06, h = (o.h * k) / 1.06; v.drawImage(o.it.shade, ((o.x - W / 2) / 1.06 + W / 2 - w / 2) * Q, ((o.y - F / 2) / 1.06 + F / 2 - h / 2) * Q, w * Q, h * Q); } } v.globalAlpha = 1;
      steady(g, W, F); flood(g, W, H, bed); g.drawImage(v.canvas, -W * 0.03, -F * 0.03, W * 1.06, F * 1.06);
      for (const { it, blur, a, w, h, x, y } of shown) { const lo = Math.floor(blur), mix = blur - lo; for (const [l, q] of [[lo, 1], [Math.min(4, lo + 1), mix]]) if (q > 0.02) { g.globalAlpha = clamp(a * (l === lo && mix > 0.5 ? 2 - 2 * mix : q)); g.drawImage(it.prints[Math.min(4, l)], x - w / 2, y - h / 2, w, h); } }
      g.globalAlpha = 1;
    };
  }

  // Slow scenes need room: something like half a second for every word.
  const slow = (most, best = 2.2, least = 1.4) => ({ n, len, held }) => (n > most || len < least ? 0 : best * Math.min(1, Math.max(0.25, (len / Math.max(1, n) - 0.16) / 0.22)) * (n === 1 && held < 1 ? 0.4 : 1));
  const odds = { banners: slow(12), water: slow(10, 2.4), passing: slow(12, 2.4), aurora: slow(10, 2.4), eclipse: slow(10, 2.4), spill: ({ n, len, held }) => (n > 10 || len < 1.4 ? 0 : 1.6 + Math.min(1, Math.max(0, (held - 0.6) / 0.8)) * 1.4), slowturn: slow(10) };
  return { scenes: { banners, water, passing, aurora, eclipse, spill, slowturn }, odds, busy: ["banners", "water", "passing", "aurora", "eclipse", "spill", "slowturn"], full: true };
});
