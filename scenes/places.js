// Scenes any genre can draw on that are somewhere: a street at night, a departure hall, a lift.
"use strict";
Show.share(({ vivid, clamp, lerp, out, inOut, TAU, fit, setType, draw, gather, packed, leave, bites, face, blend, rgb, dice, spring, flood, light, board, inkOn, says, lag }) => {
  const veil = (hex, a) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };
  /** Which item is on now, given when each starts. */
  const nowAt = (items, t, early) => { let i = 0; while (i < items.length - 1 && t >= items[i + 1].t - early) i++; return i; };

  /* ---------- Night signs ---------- */
  // Drifting down a wet street. Every word is a neon sign that stutters on as you reach it.
  function signs(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), night = blend(way.ground, "#05060d", light(way.ground) > 0.4 ? 0.9 : 0.72), sets = gather(words, bites(words, 8), 0.5), gap = m * 1.5, F = m * 1.15;
    const spare = env.mood.spot[0], gases = [vivid(way.a, spare, 0.7, 0.2), vivid(way.b, spare + 40, 0.76, 0.16), vivid(blend(way.hero, way.a, 0.5), spare, 0.8, 0.13)];
    const items = sets.map((b, i) => {
      // On a phone the signs hang down the wall, one letter under the other, like they do outside.
      const alone = tall && b.length === 1 && /^[\p{Script=Latin}'’]{2,11}$/u.test(says(b[0])), spell = alone ? [...says(b[0]).toUpperCase()].flatMap((s, k) => (/['’]/.test(s) ? [] : [{ ...b[0], start: b[0].start + lag(b[0], k), text: s, sung: s, act: null, run: undefined }])) : tall && b.length > 1 ? b : null, look = face(env, i);
      const type = setType(b, look, roll() < 0.6), f = spell ? { w: W * (alone ? 0.42 : 0.62), h: Math.min(H * 0.62, W * (alone ? 0.42 : 0.4) * spell.length) } : fit(type, W * (tall ? 0.7 : 0.68), H * (tall ? 0.34 : 0.44), 1.9), gas = gases[(i + env.lean) % 3], pad = m * (tall ? 0.075 : 0.13), k = 0.8, w = f.w + pad * 2, h = f.h + pad * 2;
      const cells = spell && spell.map((s) => fit(setType([{ ...s, tuck: false }], look, true), f.w, (f.h / spell.length) * 0.9, 2.2));
      const print = (lit) => {
        const c = board(w * k, h * k), g = c.getContext("2d"); g.scale(k, k); g.translate(w / 2, h / 2);
        g.lineJoin = g.lineCap = "round"; const box = [-f.w / 2 - pad * 0.42, -f.h / 2 - pad * 0.42, f.w + pad * 0.84, f.h + pad * 0.84];
        g.fillStyle = blend(night, gas, lit ? 0.13 : 0.05); g.beginPath(); g.roundRect(...box, pad * 0.3); g.fill();
        const frame = (g, wide, colour) => { g.strokeStyle = colour; g.lineWidth = wide; g.beginPath(); g.roundRect(...box, pad * 0.3); g.stroke(); }, tube = (g, wide, colour) => { g.strokeStyle = colour; if (!spell) return draw(g, f.cut, f.w, f.h, 1e9, "slam", { stroke: wide, landed: true }); cells.forEach((l, n) => { g.save(); g.translate(0, f.h * ((n + 0.5) / spell.length - 0.5)); draw(g, l.cut, l.w, l.h, 1e9, "slam", { stroke: wide, landed: true }); g.restore(); }); };
        if (lit) {
          // The glow is drawn tiny and blown up, which blurs it for next to nothing.
          g.globalCompositeOperation = "lighter"; g.imageSmoothingQuality = "high";
          for (const [small, wide, a] of [[0.05, 26, 0.75], [0.11, 14, 0.7]]) { const q = board(w * small, h * small), z = q.getContext("2d"); z.scale(small, small); z.translate(w / 2, h / 2); z.lineJoin = "round"; tube(z, wide, gas); frame(z, m * 0.02, gas); g.globalAlpha = a; g.drawImage(q, -w / 2, -h / 2, w, h); }
          g.globalAlpha = 1; frame(g, m * 0.007, gas); tube(g, 9, gas); g.globalCompositeOperation = "source-over"; tube(g, 3.6, blend(gas, "#ffffff", 0.82));
        } else { frame(g, m * 0.006, blend(night, gas, 0.3)); tube(g, 7, blend(night, gas, 0.6)); }
        return c;
      };
      const side = (i + env.lean) % 2 ? 1 : -1;
      // Off, on, off, half on, on: never the same stutter twice.
      const stutter = [0, 0.05, 0.05 + roll() * 0.03, 0.12 + roll() * 0.04, 0.17 + roll() * 0.06];
      // What the puddles show: the sign upside down, and soft.
      const on = print(true), wet = board(w * 0.16, h * 0.16), q = wet.getContext("2d"); q.imageSmoothingQuality = "high"; q.translate(0, wet.height); q.scale(1, -1); q.drawImage(on, 0, 0, wet.width, wet.height);
      // A word that's gone in a blink can't spend that blink flickering.
      const until = sets[i + 1] ? sets[i + 1][0].start - type.start : 1; stutter.forEach((v, q) => (stutter[q] = v * clamp(until / 0.9, 0.25, 0.6)));
      return { t: type.start, w, h, on, wet, off: print(false), gas, z: i * gap, x: side * W * 0.09, y: (roll() - 0.62) * H * 0.14, side, stutter, hum: 3 + roll() * 5, tired: roll() < 0.3 };
    });
    const lamps = Array.from({ length: 30 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (0.62 + roll() * 0.9) * W, y: -H * (roll() * 1.15 - 0.22), z: roll() * gap * 6, r: m * (0.006 + roll() * 0.014), c: gases[Math.floor(roll() * 3)], a: 0.25 + roll() * 0.55 }));
    const blocks = Array.from({ length: 12 }, (_, i) => ({ side: i % 2 ? 1 : -1, z: Math.floor(i / 2) * gap + roll() * gap * 0.2, deep: gap * 0.8, lit: Array.from({ length: 48 }, (_, k) => [0.03 + (k % 6) * 0.16, 0.12 + Math.floor(k / 6) * 0.13, gases[Math.floor(roll() * 3)], roll() < 0.3 ? 0.2 + roll() * 0.4 : 0.045]) }));
    const rain = Array.from({ length: 70 }, () => [roll() * 1.2 - 0.1, roll(), 0.6 + roll() * 0.8]);
    const early = leave(sets, 0.24);
    const power = (it, t) => { const u = t - it.t; if (u < 0) return 0; const [, a, b, c, d] = it.stutter; let p = u < a ? 1 : u < b ? 0.35 : u < c ? 1 : u < d ? 0.7 : 1; if (it.tired && u > 0.6 && Math.sin(t * it.hum) > 0.975) p = 0.6; return p * (0.95 + 0.05 * Math.sin(t * 50 + it.hum)); };
    return (g, t, age) => {
      flood(g, W, H, night); env.encore?.(g, "hall", night); let z = -gap * 0.35, x = 0; items.forEach((it, i) => { const p = spring(t - it.t + early[i], 8, 0.12); if (i) z += gap * p; else z += gap * 0.35 * p; x += (it.x - (i ? items[i - 1].x : 0)) * p; }); z += m * 0.1 * (1 - Math.exp(-age / 3));
      const cx = W / 2 - x * 1.3 + Math.sin(age * 0.6) * W * 0.008, cy = H * (tall ? 0.4 : 0.4), wet = H * 0.27, seen = (d) => F / (F + d);
      const now = items[nowAt(items, t, 0.05)], glow = 0.35 + 0.65 * out((t - now.t) / 0.5); // the tubes stutter, the street doesn't
      const haze = g.createRadialGradient(cx + now.x, cy, 0, cx + now.x, cy, Math.max(W, H) * 0.75); haze.addColorStop(0, veil(now.gas, 0.3 * glow)); haze.addColorStop(1, veil(now.gas, 0)); g.fillStyle = haze; g.fillRect(-W, -H, W * 3, H * 3);
      // Buildings either side, a few people still up, and the road between them.
      for (const b of blocks) { const span = gap * 6, d = (((b.z - z) % span) + span) % span, s0 = seen(d - F * 0.6), s1 = seen(d + b.deep - F * 0.6), a = clamp((span - d) / gap) * clamp(d / (gap * 0.4)), X = b.side * W * (tall ? 0.72 : 0.62), at = (u, v) => { const s = 1 / lerp(1 / s0, 1 / s1, u); return [cx + X * s, cy + (wet - v * H * 1.5) * s]; }; b.lit.forEach(([u, v, c, on]) => { g.fillStyle = veil(c, a * on * (0.8 + 0.2 * glow)); g.beginPath(); [[u, v], [u + 0.1, v], [u + 0.1, v + 0.075], [u, v + 0.075]].forEach((q) => g.lineTo(...at(...q))); g.fill(); }); }
      const road = g.createLinearGradient(0, cy, 0, H); road.addColorStop(0, veil(night, 0)); road.addColorStop(0.5, veil(blend(night, now.gas, 0.1 + 0.12 * glow), 0.9)); road.addColorStop(1, veil(blend(night, "#000000", 0.3), 0.9)); g.fillStyle = road; g.fillRect(-W, cy + H * 0.02, W * 3, H);
      env.encore?.(g, "floor", night, [-W, cy + H * 0.02, W * 3, H]);
      g.globalCompositeOperation = "lighter";
      for (const l of lamps) { const d = (((l.z - z) % (gap * 6)) + gap * 6) % (gap * 6), s = seen(d - F * 0.5), a = l.a * clamp(d / (gap * 0.6)) * clamp((gap * 6 - d) / gap), px = cx + l.x * s, py = cy + l.y * s; g.fillStyle = veil(l.c, a); g.beginPath(); g.arc(px, py, l.r * s * 1.3, 0, TAU); g.fill(); g.fillStyle = veil(l.c, a * 0.22); g.fillRect(px - l.r * s * 0.7, cy + wet * s + (cy + wet * s - py) * 0.25, l.r * s * 1.4, m * 0.16 * s); }
      g.globalCompositeOperation = "source-over";
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i], d = it.z - z; if (d < -F * 0.72 || d > gap * 3.2) continue;
        const s = seen(d), p = power(it, t), far = clamp((gap * 3.2 - d) / gap) * clamp((d + F * 0.72) / (F * 0.3)), swing = 0.02 * Math.sin(t * 1.1 + i * 2) + 0.05 * Math.exp(-Math.max(0, t - it.t) / 0.3) * Math.sin((t - it.t) * 14) * (t > it.t ? 1 : 0), w = it.w * s, h = it.h * s, px = cx + it.x * s * 1.6 + it.side * Math.max(0, -d) * 0.9, py = cy + it.y * s, ground = cy + wet * s;
        // The same sign, shaking in the puddles.
        g.imageSmoothingQuality = "high"; const strips = 34, long = h * 1.15; for (let k = 0; k < strips && ground < H * 1.1; k++) { const v = k / strips, y0 = ground + (ground - py - h / 2) * 0.3 + v * long, wob = (Math.sin(t * 2.1 + v * 17 + i) + 0.5 * Math.sin(t * 3.7 - v * 41)) * w * 0.011 * (0.4 + 2.2 * v); g.globalAlpha = far * 0.62 * Math.max(p, 0.12) * (1 - v) ** 1.2; if (g.globalAlpha > 0.01) g.drawImage(it.wet, 0, it.wet.height * v, it.wet.width, it.wet.height / strips, px - w / 2 + wob, y0, w, long / strips + 0.7); }
        g.save(); g.translate(px, py - h * 0.5); g.rotate(swing); g.strokeStyle = blend(night, "#000000", 0.5); g.lineWidth = m * 0.006 * s; g.globalAlpha = far; g.beginPath(); for (const e of [-0.3, 0.3]) { g.moveTo(e * w, h * 0.12); g.lineTo(e * w, -H); } g.stroke(); g.drawImage(it.off, -w / 2, 0, w, h); if (p > 0) { g.globalAlpha = far * p; g.drawImage(it.on, -w / 2, 0, w, h); } g.restore();
      }
      g.globalAlpha = 1; g.strokeStyle = veil(now.gas, 0.13 + 0.1 * glow); g.lineWidth = Math.max(1, m * 0.0016); g.beginPath(); for (const [rx, ry, v] of rain) { const y = ((ry + t * v * 1.7) % 1.1) * H * 1.1 - H * 0.05, px = rx * W + y * 0.05; g.moveTo(px, y); g.lineTo(px + m * 0.003 * v, y + m * 0.05 * v); } g.stroke();
    };
  }

  /* ---------- Departure board ---------- */
  // Split flaps, clattering round to each word as it's sung.
  function flaps(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), REEL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&?!", list = words.map((w) => ({ s: [...says(w).toUpperCase()], t: w.start, w })), long = Math.max(...list.map((w) => w.s.length)), all = list.reduce((s, w) => s + w.s.length + 1, 0);
    // The fewest columns that still leave every word whole and the line on the board.
    const lay = (cols) => { const rows = [[]]; let at = 0; for (const w of list) { if (at && at + w.s.length > cols) { rows.push([]); at = 0; } rows[rows.length - 1].push({ ...w, at }); at += w.s.length + 1; } return rows; };
    const shape = tall ? 1.55 : 1.42; let cols = Math.max(long, tall ? 6 : 9), rows = lay(cols); while (rows.length * ((W * 0.98) / cols) * shape > H * (tall ? 0.62 : 0.86) && cols < all + 2) rows = lay(++cols);
    const cw = (W * (tall ? 0.86 : 0.92)) / cols, row = cols + 4, ch = cw * shape, many = Math.ceil((H * 1.08) / ch / 2) * 2 + 1 + (rows.length % 2 ? 0 : 1), first = Math.floor((many - rows.length) / 2), top = H / 2 - (many * ch) / 2, dark = light(way.ground) < 0.5, leaf = blend(way.ground, dark ? "#ffffff" : "#000000", dark ? 0.1 : 0.84), bed = blend(leaf, "#000000", 0.55), pale = inkOn(way, leaf);
    const atlas = new Map(), cut = face(env, 0), family = cut === "any" || ["monoton", "climate"].includes(cut) ? "any75" : cut, k = clamp(140 / cw, 0.6, 1.6), gapW = cw * 0.045;
    const tile = (c, lit) => { const key = c + lit, colour = lit ? blend(leaf, "#000000", 0.25) : pale, back = lit ? pale : leaf; let p = atlas.get(key); if (!p) { p = board((cw - gapW * 2) * k, (ch - gapW * 2) * k); const g = p.getContext("2d"), w = p.width, h = p.height, sheen = g.createLinearGradient(0, 0, 0, h); sheen.addColorStop(0, blend(back, "#ffffff", 0.09)); sheen.addColorStop(0.49, back); sheen.addColorStop(0.51, blend(back, "#ffffff", 0.05)); sheen.addColorStop(1, blend(back, "#000000", 0.22)); g.fillStyle = sheen; g.beginPath(); g.roundRect(0, 0, w, h, w * 0.09); g.fill(); if (c !== " ") { g.fillStyle = colour; g.textAlign = "center"; g.font = `${h}px "${family}", "any75", sans-serif`; const q = g.measureText(c), hi = g.measureText("H").actualBoundingBoxAscent, s = Math.min((h * 0.72) / hi, ((w * 0.84) / q.width) * 1.6), sx = Math.min(s, (w * 0.84) / q.width); g.save(); g.translate(w / 2, h / 2 + (hi * s) / 2); g.scale(sx, s); g.fillText(c, 0, 0); g.restore(); } g.fillStyle = bed; g.fillRect(0, h / 2 - Math.max(1, h * 0.008), w, Math.max(2, h * 0.016)); atlas.set(key, p); } return p; };
    const cells = []; for (let r = 0; r < many; r++) for (let c = -2; c < cols + 2; c++) cells.push({ r, c, to: " ", t: 1e9, n: 0, seed: Math.floor(roll() * 1e6) });
    rows.forEach((line, r) => { const wide = line[line.length - 1].at + line[line.length - 1].s.length, off = Math.floor((cols - wide) / 2); for (const w of line) w.s.forEach((c, j) => { const q = cells[(first + r) * row + 2 + off + w.at + j]; if (q) Object.assign(q, { to: c, t: w.t + (w.w.run || w.w.over ? lag(w.w, j) : j * 0.018), n: 5 + Math.floor(roll() * 4) + j, w: w.t }); }); });
    const RATE = 24, starts = list.map((w) => ({ t: w.t }));
    return (g, t, age) => {
      flood(g, W, H, bed); env.encore?.(g, "hall", bed); const cur = starts[nowAt(starts, t, 0)].t, since = t - cur, thud = since > 0 ? Math.exp(-since / 0.09) * Math.cos(since * 34) : 0; g.translate(W / 2, H / 2 + thud * ch * 0.014 * (env.mood.knock ? 1 : 0.2)); g.rotate(-0.028 + 0.008 * Math.sin(age * 0.5)); const zoom = 1.06 + Math.min(0.06, age * 0.012); g.scale(zoom, zoom); g.translate(-W / 2, -H / 2);
      for (const q of cells) {
        const x = (q.c - cols / 2) * cw + W / 2 + gapW, y = top + q.r * ch + gapW, w = cw - gapW * 2, h = ch - gapW * 2, ink = q.w === cur && t >= q.t ? 1 : 0; let a = " ", b = " ", p = 1;
        // How many flips are left, counted back from the moment it has to be right.
        const left = (q.t - t) * RATE; if (left <= 0) a = b = q.to; else if (left < q.n) { const i = Math.ceil(left); p = 1 - (left - Math.floor(left)); const reel = (j) => (j <= 0 ? q.to : j >= q.n ? " " : REEL[(q.seed + j * 7) % REEL.length]); a = reel(i); b = reel(i - 1); }
        // The rest of the board can't sit still either.
        else if (q.t > 1e8) { const beat = Math.floor(t * 1.1 + q.r * 0.37), d = dice(q.seed + beat * 977), go = d() < 0.06, u = (t * 1.1 + q.r * 0.37 - beat) * 11; if (go && u < 6) { const i = Math.floor(u), reel = (j) => (j <= 0 || j >= 6 ? " " : REEL[(q.seed + j * 5 + beat) % REEL.length]); p = u - i; a = reel(i); b = reel(i + 1); } }
        const A = tile(a, ink), B = tile(b, ink), hw = A.height / 2;
        if (env.encore && a === " " && b === " ") { g.globalAlpha = 0.54; g.drawImage(B, x, y, w, h); g.globalAlpha = 1; continue; }
        if (p >= 1 || a === b) { const u = t - q.t, give = u > 0 && u < 0.2 ? 0.05 * Math.exp(-u / 0.05) * Math.cos(u * 50) : 0; g.drawImage(B, 0, 0, B.width, B.height, x, y, w, h * (1 + give)); continue; }
        g.drawImage(B, 0, 0, B.width, hw, x, y, w, h / 2); g.drawImage(A, 0, hw, A.width, hw, x, y + h / 2, w, h / 2);
        const s = Math.cos(p * Math.PI); if (s > 0) g.drawImage(A, 0, 0, A.width, hw, x, y + (h / 2) * (1 - s), w, (h / 2) * s); else g.drawImage(B, 0, hw, B.width, hw, x, y + h / 2, w, (h / 2) * -s);
        g.fillStyle = `rgba(0,0,0,${0.35 * Math.sin(p * Math.PI)})`; if (s > 0) g.fillRect(x, y + (h / 2) * (1 - s), w, (h / 2) * s); else g.fillRect(x, y + h / 2, w, (h / 2) * -s);
      }
    };
  }

  /* ---------- Lift ---------- */
  // A ride up the building: the doors open on a different word, in a different room, at every floor.
  function lift(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, clamp(Math.floor((words[words.length - 1].end - words[0].start) / 0.85), 1, 7), 0.75), rooms = [way.a, way.b, way.hero, blend(way.a, way.b, 0.5)].map((c) => { let q = c; for (let k = 0; Math.abs(light(q) - light(way.a)) > 0.13 && k < 1; ) q = blend(c, way.a, (k += 0.12)); return q; }), // near enough in brightness that a quick ride doesn't flash
      ground = 1 + Math.floor(roll() * 30), up = roll() < 0.75 ? 1 : -1, steel = blend(blend(way.ground, "#8d929c", 0.45), way.a, 0.6), slab = H * 0.13, tread = H + slab;
    const dw = W * (tall ? 0.94 : 0.86), dh = H * 0.86, back = 0.74, bw = dw * back, bh = dh * back;
    const door = (() => { const c = board(dw / 2, dh), g = c.getContext("2d"), f = g.createLinearGradient(0, 0, c.width, 0); [[0, -0.25], [0.22, 0.2], [0.5, 0], [0.78, 0.28], [1, -0.12]].forEach(([p, v]) => f.addColorStop(p, blend(steel, v < 0 ? "#000000" : "#ffffff", Math.abs(v)))); g.fillStyle = f; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 0.06; for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? "#ffffff" : "#000000"; g.fillRect(roll() * c.width, 0, 1 + roll() * 2, c.height); } g.globalAlpha = 1; return c; })();
    const items = sets.map((b, i) => { const room = rooms[(i + env.lean) % 4], look = face(env, i), type = setType(b, look, roll() < 0.75), ink = inkOn(way, room), base = { t: b[0].start, type, room, ink, no: String(ground + i * up) };
      // A tall wall takes its words one above the other, and a long one on its side.
      if (tall && b.length > 1) { const h = Math.min(bh * 0.86, bw * 0.62 * b.length), rows = b.map((w) => fit(setType([{ ...w, tuck: false }], look, true), bw * 0.95, (h / b.length) * 0.92, 2)), c = board(bw * 0.98, h * 1.02), g = c.getContext("2d"); g.fillStyle = ink; rows.forEach((f, k) => { g.save(); g.translate(c.width / 2, c.height * ((k + 0.5) / b.length)); draw(g, f.cut, f.w, f.h, 1e9); g.restore(); }); return { ...base, print: c }; }
      if (tall && says(b[0]).length > 4) { const flat = picture2(fit(type, bh * 0.84, bw * 0.82, 1.7), ink), c = board(flat.height, flat.width), g = c.getContext("2d"); g.translate(c.width / 2, c.height / 2); g.rotate(((i % 2 ? 1 : -1) * Math.PI) / 2); g.drawImage(flat, -flat.width / 2, -flat.height / 2); return { ...base, print: c }; }
      const all = packed(b, look, true, bw * 0.92, bh * (tall ? 0.6 : 0.84), tall ? 2.6 : 1.9), c = board(all.w * 1.04, all.h * 1.04), g = c.getContext("2d"); g.translate(c.width / 2, c.height / 2); g.fillStyle = ink; all.draw(g); return { ...base, print: c }; });
    function picture2(f, colour) { const c = board(f.w * 1.04, f.h * 1.04), g = c.getContext("2d"); g.translate(c.width / 2, c.height / 2); g.fillStyle = colour; draw(g, f.cut, f.w, f.h, 1e9); return c; }
    return (g, t, age) => {
      const wall = blend(way.ground, "#000000", 0.5); flood(g, W, H, wall); env.encore?.(g, "mist", wall); let at = 0; items.forEach((it, i) => { if (i) at += spring(t - it.t + 0.25, 14, 0.13); });
      g.translate(W / 2, H / 2 + Math.sin(age * 1.4) * m * 0.003);
      items.forEach((it, i) => {
        const y = (at - i) * tread * up; if (Math.abs(y) > tread * 1.02) return;
        const next = items[i + 1], u = t - it.t, shut = next ? clamp((t - next.t + 0.36) / 0.17) : 0, open = clamp(spring(u + 0.07, 15, 0.09), 0, 1.02) * (1 - inOut(shut));
        g.save(); g.translate(0, y);
        g.save(); g.beginPath(); g.rect(-dw / 2, -dh / 2, dw, dh); g.clip();
        if (open > 0.002) {
          // A plain room with a lit ceiling, and the word on the far wall coming to meet you.
          const w = dw / 2, h = dh / 2, sway_ = Math.sin(age * 1.15 + i) * dw * 0.035, B = [[-bw / 2 + sway_, -bh / 2], [bw / 2 + sway_, -bh / 2], [bw / 2 + sway_, bh / 2], [-bw / 2 + sway_, bh / 2]], O = [[-w, -h], [w, -h], [w, h], [-w, h]];
          [0.3, -0.16, -0.34, -0.1].forEach((v, k) => { g.fillStyle = blend(it.room, v > 0 ? "#ffffff" : "#000000", Math.abs(v)); g.beginPath(); [O[k], O[(k + 1) % 4], B[(k + 1) % 4], B[k]].forEach((q) => g.lineTo(...q)); g.fill(); });
          g.fillStyle = it.room; g.fillRect(B[0][0], B[0][1], bw, bh);
          env.encore?.(g, "wall", it.room, [B[0][0], B[0][1], bw, bh]);
          g.fillStyle = blend(it.room, "#ffffff", 0.75); for (const e of [-0.25, 0.25]) { g.beginPath(); [[e - 0.09, 0.3], [e + 0.09, 0.3], [e + 0.09, 0.8], [e - 0.09, 0.8]].forEach(([x, d]) => g.lineTo(lerp(x * dw, x * bw + sway_, d), lerp(-h, -bh / 2, d))); g.fill(); }
          const p = u < 0 ? 0 : spring(u, 17, 0.14), z = (0.55 + 0.45 * p) * (1 + Math.max(0, u) * 0.035), pw = it.print.width * z, ph = it.print.height * z, float = Math.sin(t * 2.1 + i) * m * 0.016, tilt = 0.02 * Math.sin(t * 1.6 + i * 2);
          g.globalAlpha = 0.2; g.fillStyle = "#000000"; g.beginPath(); g.ellipse(sway_, bh / 2 + (h - bh / 2) * 0.4, pw * 0.45, m * 0.022, 0, 0, TAU); g.fill();
          g.globalAlpha = 0.28; g.save(); g.translate(sway_ + m * 0.012, m * 0.018 + float); g.globalCompositeOperation = "multiply"; g.drawImage(it.print, -pw / 2, -ph / 2, pw, ph); g.restore(); g.globalAlpha = 1;
          g.save(); g.translate(sway_ * 1.7, float); g.rotate(tilt); g.drawImage(it.print, -pw / 2, -ph / 2, pw, ph); g.restore();
        }
        for (const s of [-1, 1]) { g.save(); g.scale(s, 1); const x = (dw / 2) * open * 0.985; g.drawImage(door, x, -dh / 2, dw / 2 + 1, dh); g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(x, -dh / 2, Math.max(1.5, m * 0.004), dh); if (open > 0.02 && open < 0.98) { g.fillStyle = veil(it.room, 0.5); g.fillRect(x + m * 0.004, -dh / 2, m * 0.012, dh); } g.restore(); }
        g.restore();
        // The frame, and which floor this is.
        g.strokeStyle = blend(steel, "#000000", 0.35); g.lineWidth = m * 0.022; g.strokeRect(-dw / 2, -dh / 2, dw, dh); const sh = H * 0.055, sy = -dh / 2 - H * 0.036; g.fillStyle = "#07080b"; g.beginPath(); g.roundRect(-sh * 1.3, sy - sh / 2, sh * 2.6, sh, sh * 0.18); g.fill(); g.fillStyle = t >= it.t - 0.12 ? blend(way.a, "#ffffff", light(way.a) < 0.4 ? 0.45 : 0.1) : blend(way.a, "#07080b", 0.75); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${sh * 0.8}px "any100", sans-serif`; g.fillText(it.no, 0, sy + sh * 0.05);
        g.fillStyle = blend(way.ground, "#000000", 0.72); g.fillRect(-W, H / 2, W * 2, slab); g.fillStyle = blend(steel, "#000000", 0.3); g.fillRect(-W, H / 2, W * 2, m * 0.008); g.fillRect(-W, H / 2 + slab - m * 0.008, W * 2, m * 0.008);
        g.restore();
      });
    };
  }

  const odds = {
    signs: ({ n, len }) => (n >= 2 && len > 1.1 ? 2 : 0),
    flaps: ({ n, latin, letters }) => (latin && n >= 2 && letters < 70 ? 1.9 : 0),
    lift: ({ n, len }) => (n >= 2 && len > 1.6 ? 1.6 : 0),
  };
  return { scenes: { signs, flaps, lift }, odds, busy: ["signs", "flaps", "lift"] };
});
