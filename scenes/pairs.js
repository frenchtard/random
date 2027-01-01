// Few songs are only one thing. When two feelings share one, the second changes what the first does: seven set pieces, each
// for a pair, that turn up two or three times in a song and pick up where they left off (`k` of `of`). See traces.js for when.
"use strict";
Show.share((kit) => {
  const { screen, clamp, lerp, out, inOut, TAU, fit, setType, draw, blend, over, flood, light, board, legible, glow, lamp, soften, says, spring, face, joltAt, gather, bites, vivid, print } = kit;
  const paleOn = (c) => (light(c) > 0.5 ? "#08070d" : "#ffffff"), past = (text) => ({ text, start: -9, end: -8, space: false }), alone = (w) => ({ ...w, start: -9, end: -8, act: null, run: undefined, sung: says(w) });
  const quiet = (env) => !(env.mood.knock > 0.2), veil = (hex, a) => kit.marks.veil(hex, a);
  // One heavy face, and the genre's own every other time.
  const faceOf = (env, i) => (i % 2 ? face(env, 1) : env.fat || face(env, 0));
  /** The line in a few beats, each set to fill a box: [{ type, f, t, end }]. */
  const beatsOf = (env, words, most, w, h, give = 2.2) => { const n = Math.max(1, Math.ceil(words.reduce((a, x) => a + says(x).length + 1, 0) / most)); let sets = gather(words, bites(words, Math.ceil(words.reduce((a, x) => a + says(x).length + 1, 0) / n) + 1), 0.4); return sets.map((ws, i) => { const type = setType(ws, faceOf(env, i), true); return { ws, type, f: fit(type, w, h, give), t: ws[0].start, end: ws[ws.length - 1].end }; }); };
  /** The line in rows that fill a box together, every one of them there at the end. */
  function rowsIn(env, words, box, most, give = 2.4, key = faceOf(env, 0)) {
    const sets = []; let k = 0; for (const w of words) { const c = says(w).length + 1; if (!sets.length || k + c > most) { sets.push([]); k = 0; } sets[sets.length - 1].push(w); k += c; }
    const rows = sets.map((ws) => { const type = setType(ws, key, true); return { ws, type, t: ws[0].start, end: ws[ws.length - 1].end, h: clamp((box.w / Math.max(2, type.text.length)) * 1.9, box.h * 0.12, box.h * 0.6) }; }), z = Math.min(1.6, box.h / rows.reduce((a, r) => a + r.h, 0)); let y = box.y + (box.h - rows.reduce((a, r) => a + r.h * z, 0)) / 2;
    for (const r of rows) { r.h *= z; r.f = fit(r.type, box.w, r.h * 0.86, give); r.x = box.x + box.w / 2; r.y = y + r.h / 2; y += r.h; } return rows;
  }
  const at = (items, t, lead = 0) => { let k = 0; items.forEach((it, i) => { if (t >= it.t - lead) k = i; }); return k; };
  const write = (g, f, x, y, t, enter, colour, more) => { g.save(); g.translate(x, y); if (more && more.stroke) g.strokeStyle = colour; else g.fillStyle = colour; draw(g, f.cut, f.w, f.h, t, enter, more); g.restore(); };
  /** The word from last time, as a mask. */
  const lastOne = (env, pair, w, h) => { const f = fit(setType([past(pair.was || "")], faceOf(env, 0), true), w, h, 2.2), pad = Math.min(env.W, env.H) * 0.03, s = { f, w: f.w + pad * 2, h: f.h + pad * 2, K: Math.min(1.25, screen.dpr || 1), x: 0, y: 0 }; return { s, mask: kit.marks.maskOf(s) }; };

  /* ---------- Flirty and party: the photo booth ---------- */
  // Every beat's another exposure on the same strip. Then it comes out of the slot, and somebody has pulled a face in the last one.
  function booth(env, words, { shot, until }) {
    env = { ...env, fat: shot.pair.face };
    const { W, H, way, roll } = env, tall = H > W, m = Math.min(W, H), { k, of, lead } = shot.pair, last = k === of - 1, pw = tall ? W * 0.86 : W * 0.62, ph = tall ? H * 0.5 : H * 0.78, items = beatsOf(env, words, tall ? 8 : 12, pw * 0.86, ph * 0.72).slice(0, 5), end = words[words.length - 1].end, stop = until ?? (shot.next ? shot.next.from : end + 3);
    // One frame too many, and what's in it depends on who's winning.
    const wink = lead === "party" ? "!!!" : ";)", gap = ph * 0.05, step = ph + gap, papers = [way.a, way.hero, way.b], extra = { t: end, f: fit(setType([past(wink)], "any", true), pw * 0.6, ph * 0.5, 1.6), extra: true }, all = [...items, extra], tilt = items.map(() => (roll() - 0.5) * 0.16);
    const wall = blend(way.ground, "#000000", light(way.ground) > 0.5 ? 0.12 : 0.35), card = "#f7f3ea", bulb = glow("#ffffff"), rose = glow(way.a), folds = Array.from({ length: 13 }, (_, i) => [i / 12, 0.5 + roll() * 0.5]), tones = all.map((_, i) => { const c = papers[(i + k + env.lean) % 3]; return [c, legible(way.ground, c, paleOn(c), 0.42)]; }), zAll = Math.min((H * 0.94) / (step * all.length), (W * 0.9) / pw), show = Math.min(end + 0.12, stop - 0.75);
    return (g, t, age) => {
      const i = at(items, t, 0.1), it = items[i], u = t - it.t, back = inOut(clamp((t - show) / 0.5)), jump = spring(u + 0.1, 13, 0.13), pos = i ? i - 1 + jump : 0, flash = Math.exp(-Math.max(0, u) / 0.16) * (u > -0.02 ? 1 : 0);
      flood(g, W, H, wall); env.encore?.(g, "wall", wall); over(g); for (const [x, d] of folds) { const X = W * (x * 1.2 - 0.1) + Math.sin(t * 0.8 + x * 9) * m * 0.01, w = W * 0.07, f = g.createLinearGradient(X - w, 0, X + w, 0); f.addColorStop(0, veil("#000000", 0)); f.addColorStop(0.5, veil("#000000", 0.28 * d)); f.addColorStop(0.75, veil("#ffffff", 0.09 * d)); f.addColorStop(1, veil("#ffffff", 0)); g.fillStyle = f; g.fillRect(X - w, -H * 0.2, w * 2, H * 1.4); }
      lamp(g, rose, W / 2, H / 2, Math.max(W, H) * 1.4, 0.3 + 0.2 * flash);
      const z = lerp(1, zAll, back), mid = lerp(pos, (all.length - 1) / 2, back); g.save(); g.translate(W / 2, H / 2); g.rotate(lerp(0.02 * Math.sin(age * 1.3) + (tilt[i] || 0) * 0.35, (env.lean ? 1 : -1) * (tall ? 0.05 : 0.09), back) + (back ? 0.02 * Math.sin((t - show) * 9) * Math.exp(-(t - show) / 0.5) : 0)); g.scale(z, z); g.translate(0, -mid * step);
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(-pw / 2 - gap + m * 0.012, -step / 2 - gap * 0.5 + m * 0.016, pw + gap * 2, step * all.length + gap); g.fillStyle = card; g.fillRect(-pw / 2 - gap, -step / 2 - gap * 0.5, pw + gap * 2, step * all.length + gap);
      all.forEach((q, j) => {
        if (Math.abs(j - mid) * z > (H / step) * 0.5 + 1) return; const [paper, ink] = tones[j], v = t - q.t, done = v > -0.08; g.save(); g.translate(0, j * step); g.beginPath(); g.rect(-pw / 2, -ph / 2, pw, ph); g.clip(); g.fillStyle = done ? paper : "#141116"; g.fillRect(-pw / 2, -ph / 2, pw, ph);
        if (done) {
          env.encore?.(g, "tile", paper);
          // Paper hung behind them, in dots.
          g.fillStyle = veil(ink, 0.13); g.beginPath(); const c = ph / 9; for (let a = -6; a < 7; a++) for (let b = -5; b < 6; b++) { const X = (a + (b & 1) * 0.5) * c * 1.15, Y = b * c, R = c * (0.2 + 0.07 * Math.sin(t * 2 + a + b)); g.moveTo(X + R, Y); g.arc(X, Y, R, 0, TAU); } g.fill();
          g.save(); g.rotate(q.extra ? 0.12 * Math.sin(t * 5) : tilt[j]); const pop = 1 + 0.12 * Math.exp(-Math.max(0, v) / 0.12) + 0.03 * Math.min(2, Math.max(0, v)); g.scale(pop, pop);
          if (q.extra && lead === "party" && last) items.forEach((o, n) => write(g, { ...o.f, w: o.f.w * 0.8, h: (ph * 0.8) / items.length }, 0, (n - (items.length - 1) / 2) * (ph * 0.84) / items.length, 1e9, "slam", ink)); else write(g, q.f, 0, 0, t, "punch", ink);
          // A second voice squeezes in at the edge once there's been a first time.
          if (!q.extra && k > 0 && shot.pair.was && j % 2 === (k & 1)) { extra.was ||= fit(setType([past(shot.pair.was)], face(env, 1), true), pw * 0.5, ph * 0.2, 1.4); g.rotate(-0.22); write(g, extra.was, pw * 0.27, -ph * 0.36 + ph * 0.03 * Math.sin(t * 6), 1e9, "slam", blend(ink, paper, 0.25)); }
          g.restore(); const f = Math.exp(-Math.max(0, v) / 0.16); if (f > 0.02) { g.fillStyle = `rgba(255,255,255,${0.6 * f})`; g.fillRect(-pw / 2, -ph / 2, pw, ph); }
        }
        g.restore();
      });
      g.restore(); lamp(g, bulb, W / 2, -H * 0.06, m * 1.7, 0.55 * flash);
    };
  }

  /* ---------- Dark and fierce: the press ---------- */
  // Two slabs come together on every beat and stop a hair short of the words. What they did to the last word is still in the steel.
  function press(env, words, { shot }) {
    env = { ...env, fat: shot.pair.face };
    const { W, H, way, roll } = env, tall = H > W, m = Math.min(W, H), { k, of, lead } = shot.pair, night = kit.marks.nightOf(way), steel = blend(night, "#8a8f98", 0.3), items = beatsOf(env, words, tall ? 8 : 13, W * 0.92, H * (tall ? 0.34 : 0.46), 2.6), hot = vivid(way.a, 30, 0.72, 0.2), ink = legible(way.hero, night, "#ffffff", 0.5), ember = glow(hot), n = items.length;
    const slab = (() => { const K = 1, c = board(W * 1.2 * K, H * 0.7 * K), z = c.getContext("2d"), q = z.createLinearGradient(0, 0, 0, c.height); q.addColorStop(0, blend(steel, "#000000", 0.45)); q.addColorStop(0.86, steel); q.addColorStop(0.97, blend(steel, "#ffffff", 0.35)); q.addColorStop(1, blend(steel, "#000000", 0.5)); z.fillStyle = q; z.fillRect(0, 0, c.width, c.height); for (let i = 0; i < 260; i++) { z.fillStyle = i % 2 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.09)"; z.fillRect(roll() * c.width - 80, roll() * c.height, 40 + roll() * 260, 1 + roll() * 1.6); } return c; })();
    const old = shot.pair.was ? lastOne(env, shot.pair, W * 0.86, H * (tall ? 0.24 : 0.3)) : null, scar = old && (() => { const c = board(old.mask.width, old.mask.height), z = c.getContext("2d"), { around } = kit.marks, d = m * 0.006 * old.s.K; for (const [col, x, a] of [["#000000", d, 0.95], ["#ffffff", -d, 0.5]]) { const b = board(c.width, c.height), y = b.getContext("2d"); y.drawImage(soften(around(old.mask, col), 1)[1], x, x, c.width, c.height); y.globalCompositeOperation = "destination-in"; y.drawImage(old.mask, 0, 0); z.globalAlpha = a; z.drawImage(b, 0, 0); } return c; })();
    const scale = Array.from({ length: 60 }, () => [(roll() - 0.5), roll() < 0.5 ? -1 : 1, 0.4 + roll() * 1.4, 0.3 + roll(), m * (0.002 + roll() ** 2 * 0.012), roll() * TAU]), end = words[words.length - 1].end;
    return (g, t, age) => {
      const i = at(items, t, 0.06), it = items[i], u = t - it.t, wide = it.f.h / 2 + m * 0.02 + H * 0.02 * (1 - k / Math.max(1, of - 1)), open = H * 0.46;
      // Dark holds its breath before the blow, fierce throws everything into it.
      const shut = u < 0 ? clamp((u + 0.06) / 0.06) ** 3 : Math.exp(-Math.max(0, u - (lead === "dark" ? 0.5 : 0.22)) / 0.7), creep = lerp(0.62, 1, shut), half = lerp(open, wide, creep) + (u >= 0 ? m * 0.02 * Math.exp(-u / 0.06) * Math.cos(u * 60) : 0), mid = H / 2, hit = u >= 0 ? Math.exp(-u / 0.14) : 0;
      flood(g, W, H, blend(night, "#000000", 0.35)); over(g); env.encore?.(g, "wall", night); lamp(g, ember, W / 2, mid, Math.max(W, H) * 1.3, 0.12 + 0.34 * hit + 0.1 * (k / of));
      const X = -W * 0.1, SH = H * 0.7; g.drawImage(slab, X, mid - half - SH, W * 1.2, SH); g.save(); g.translate(0, mid + half); g.scale(1, -1); g.drawImage(slab, X, -SH, W * 1.2, SH); g.restore();
      env.encore?.(g, "paper", steel, [X, mid - half - SH, W * 1.2, SH]);
      env.encore?.(g, "floor", steel, [X, mid + half, W * 1.2, SH]);
      if (scar) for (const s of [-1, 1]) { g.save(); g.translate(W / 2, mid + s * (half + old.s.h * 0.5 + H * 0.01)); g.globalAlpha = 0.85; g.drawImage(scar, -old.s.w / 2, -old.s.h / 2, old.s.w, old.s.h); g.restore(); if (tall) continue; }
      // The heat between them.
      for (const s of [-1, 1]) { const y = mid + s * half, q = g.createLinearGradient(0, y, 0, y - s * m * 0.09); q.addColorStop(0, veil(hot, 0.2 + 0.6 * hit)); q.addColorStop(1, veil(hot, 0)); g.fillStyle = q; g.fillRect(-W * 0.1, Math.min(y, y - s * m * 0.09), W * 1.2, m * 0.09); }
      g.save(); g.translate(W / 2, mid); const sq = 1 - 0.06 * hit; g.scale(1 + 0.05 * hit, sq); write(g, it.f, 0, 0, t, "slam", ink); g.restore();
      const from = lead === "fierce" ? it.t + 0.02 : i === n - 1 ? it.t + 0.02 : 1e9, v = t - from; if (v > 0 && v < 1.6) for (const [x, s, up, out2, r, p] of scale) { const y = mid + s * half * 0.98 - s * (H * 0.28 * up * v - H * 0.5 * v * v * (s > 0 ? 1 : -0.3)), a = clamp(1.2 - v / out2); if (a <= 0) continue; g.fillStyle = veil(blend(hot, "#ffffff", 0.5 * a), a); g.save(); g.translate(W * (0.5 + x * (0.8 + v * 0.7)), y); g.rotate(p + v * 9 * up); g.fillRect(-r, -r * 0.4, r * 2, r * 0.8); g.restore(); }
      if (t > end + 0.2) lamp(g, ember, W / 2, mid, m * 1.4, 0.16 * (1 - clamp((t - end) / 2)));
    };
  }

  /* ---------- Heartbroken and tender: bleached by the sun ---------- */
  // Two pictures hung side by side in the late sun. One of them goes, and the wall remembers which.
  function bleached(env, words, { shot }) {
    env = { ...env, fat: shot.pair.face };
    const { W, H, way, roll } = env, tall = H > W, m = Math.min(W, H), { k, of, lead } = shot.pair, dark = light(way.ground) < 0.45, wall = dark ? blend(way.ground, "#ffffff", 0.1) : blend(way.ground, "#ffffff", 0.12), fresh = dark ? blend(way.ground, way.a, 0.16) : blend(way.ground, blend(way.a, way.hero, 0.35), 0.36), sun = blend(wall, blend("#ffe6b0", way.a, 0.18), dark ? 0.62 : 0.8), shade = dark ? "#000000" : blend(way.hero, "#1a1420", 0.4), warm = glow(sun), ink = legible(way.hero, sun, paleOn(sun), 0.5), dim = legible(way.hero, wall, paleOn(wall), 0.42), side = env.lean ? 1 : -1, end = k === of - 1;
    const fw = tall ? W * 0.31 : H * 0.36, fh = fw * 1.24, fy = tall ? H * 0.21 : H * 0.36, spots = tall ? [W / 2 - fw * 0.62, W / 2 + fw * 0.62] : [W * 0.13, W * 0.13 + fw * 1.18], gone = k === 0 ? -1 : env.lean, box = tall ? { x: W * 0.06, y: H * 0.42, w: W * 0.88, h: H * 0.54 } : { x: W * 0.5, y: H * 0.08, w: W * 0.45, h: H * 0.84 }, rows = rowsIn(env, words, box, tall ? 10 : 12);
    const paint = (g, i) => { // a horizon each, and between them they make one
      g.fillStyle = blend(way.b, "#ffffff", 0.25); g.fillRect(-fw / 2, -fh / 2, fw, fh); g.fillStyle = blend(way.a, "#ffffff", 0.3); g.beginPath(); g.arc(i ? -fw * 0.62 : fw * 0.62, fh * 0.06, fw * 0.62, 0, TAU); g.fill(); g.fillStyle = blend(way.hero, way.b, 0.35); g.fillRect(-fw / 2, fh * 0.14, fw, fh); };
    let grain = null;
    return (g, t, age) => {
      const slide = lead === "sad" ? 0.09 : 0.045, x0 = W * (0.5 - side * 0.09 * k + side * slide * (1 - Math.exp(-age / 5))), went = k === of - 1 && of > 1 ? inOut(clamp((age - 0.3) / 1.6)) : 0; flood(g, W, H, wall); env.encore?.(g, "wall", wall); over(g); g.fillStyle = grain ||= g.createPattern(kit.marks.pulp(), "repeat"); g.fillRect(-W * 0.2, -H * 0.2, W * 1.4, H * 1.4);
      const pane = () => { g.save(); g.translate(x0, H * 0.5); g.transform(1, 0.1 * side, -0.3 * side, 1, 0, 0); g.beginPath(); const a = W * (tall ? 0.62 : 0.5), b = H * (tall ? 0.47 : 0.6), j = m * 0.03; for (const i of [-1, 0]) for (const q of [-1, 0]) g.rect(i * a + j / 2, q * b + j / 2, a - j, b - j); g.restore(); };
      lamp(g, warm, x0, H / 2, Math.max(W, H) * 1.5, 0.45); pane(); g.fillStyle = sun; g.globalAlpha = 0.92; g.fill(); g.globalAlpha = 1;
      spots.forEach((x, i) => {
        const off = i === gone ? 1 : 0; g.save(); g.translate(x, fy);
        if (off) { g.fillStyle = fresh; g.fillRect(-fw / 2, -fh / 2, fw, fh); g.fillStyle = veil(shade, 0.1); g.fillRect(-fw / 2, -fh / 2, fw, m * 0.006); g.fillStyle = "#0a0808"; for (const p of [-0.3, 0.3]) { g.beginPath(); g.arc(p * fw, -fh * 0.43, m * 0.006, 0, TAU); g.fill(); } }
        else {
          // Tender keeps the shadow reaching over to where the other one was.
          const reach = m * (lead === "tender" ? 0.075 + 0.05 * k : 0.04), dx = (i === 0 ? 1 : -1) * reach; g.save(); g.rotate(0.012 * Math.sin(t * 0.9 + i)); g.fillStyle = veil(shade, 0.26); g.beginPath(); g.moveTo(-fw / 2, -fh / 2); g.lineTo(fw / 2, -fh / 2); g.lineTo(fw / 2 + dx, -fh / 2 + reach); g.lineTo(fw / 2 + dx, fh / 2 + reach); g.lineTo(-fw / 2 + dx, fh / 2 + reach); g.lineTo(-fw / 2, fh / 2); g.fill();
          const e = fw * 0.06; g.fillStyle = blend(way.hero, "#ffffff", dark ? 0.1 : 0.05); g.fillRect(-fw / 2, -fh / 2, fw, fh); g.beginPath(); g.rect(-fw / 2 + e, -fh / 2 + e, fw - e * 2, fh - e * 2); g.clip(); paint(g, i); g.fillStyle = veil("#ffffff", 0.16); g.beginPath(); g.moveTo(-fw / 2, -fh * 0.1); g.lineTo(fw * 0.2, -fh / 2); g.lineTo(fw * 0.42, -fh / 2); g.lineTo(-fw / 2, fh * 0.16); g.fill(); g.restore();
        }
        g.restore();
      });
      // The words are printed on the wall: dark in the sun, pale out of it.
      for (const r of rows) write(g, r.f, r.x, r.y, t, "drift", dim); g.save(); pane(); g.clip(); for (const r of rows) { write(g, r.f, r.x, r.y, t, "drift", ink); } g.restore();
      if (went && lead === "sad") { g.fillStyle = veil(shade, 0.22 * went); g.fillRect(-W * 0.2, -H * 0.2, W * 1.4, H * 1.4); for (const r of rows) write(g, r.f, r.x, r.y, t, "drift", veil(dim, went)); }
    };
  }

  /* ---------- Flirty and sultry: almost ---------- */
  // Two halves of the same word lean in, and stop. Each time they start from as close as they got.
  function kiss(env, words, { shot }) {
    env = { ...env, fat: shot.pair.face };
    const { W, H, way } = env, tall = H > W, m = Math.min(W, H), { k, of, lead } = shot.pair, last = k === of - 1, night = kit.marks.nightOf(way), items = beatsOf(env, words, tall ? 7 : 12, W * 0.9, H * (tall ? 0.42 : 0.62), 2.8), A = legible(vivid(way.a, 10, 0.72, 0.18), night, "#ffffff", 0.42), B = legible(blend(way.hero, "#ffffff", 0.2), night, "#ffffff", 0.5), ga = glow(A), gb = glow(B), spark = glow("#ffffff"), gapOf = (j) => m * [0.075, 0.034, 0.013][Math.min(2, j)], slant = (env.lean ? 1 : -1) * (tall ? 0.22 : 0.4), seam = (g, w, h, s, d) => { g.beginPath(); const e = 3 * Math.max(W, H); g.moveTo(s * d, 0); g.moveTo(-slant * h + s * d, -h); g.lineTo(slant * h + s * d, h); g.lineTo(slant * h + s * e, h); g.lineTo(-slant * h + s * e, -h); g.closePath(); };
    const foil = (g, c, t, q) => { const x = ((t * 0.32 + q) % 2.2) * 260 - 230, s = g.createLinearGradient(x - 190, -40, x + 190, 40); s.addColorStop(0, blend(c, "#000000", 0.28)); s.addColorStop(0.4, c); s.addColorStop(0.5, blend(c, "#ffffff", 0.8)); s.addColorStop(0.6, c); s.addColorStop(1, blend(c, "#000000", 0.28)); return s; }, end = words[words.length - 1];
    return (g, t, age) => {
      const i = at(items, t, 0.1), it = items[i], u = t - it.t, held = Math.max(0.5, it.end - it.t), final = i === items.length - 1;
      // They come in fast and hang back; sultry goes on closing the distance, flirty darts off again.
      const start = k ? gapOf(k - 1) * 1.6 : m * 0.26, rest = gapOf(k), near = 1 - Math.exp(-Math.max(0, u + 0.12) / (lead === "sultry" ? 0.45 : 0.2)), touch = last && final ? inOut(clamp((u - held * 0.55) / 0.35)) : 0, dart = lead === "flirty" && !touch ? m * 0.045 * Math.sin(clamp((u - held * 0.7) / 0.35) * Math.PI) : 0, d = lerp(lerp(start, rest, near) + dart, 0, touch) * (1 + 0.1 * Math.sin(t * 1.7) * (1 - touch)), tip = 0.018 * (1 - touch) * near;
      flood(g, W, H, blend(night, "#000000", 0.2)); over(g); env.encore?.(g, "mist", night); g.globalCompositeOperation = "screen"; const q = (d / m) * 2; lamp(g, ga, W * 0.5 - W * (0.16 + q), H * (0.42 + 0.04 * Math.sin(t * 0.6)), Math.max(W, H) * 1.15, 0.36); lamp(g, gb, W * 0.5 + W * (0.16 + q), H * (0.58 + 0.04 * Math.cos(t * 0.5)), Math.max(W, H) * 1.0, 0.2); over(g);
      g.save(); g.translate(W / 2, H / 2); const z = 1 + 0.05 * near + 0.05 * out(clamp(u / held)); g.scale(z, z);
      for (const s of [-1, 1]) { g.save(); g.translate(s * d * 0.5, s * d * 0.32); g.rotate(s * tip); seam(g, W, H, s, 0); g.clip(); g.globalAlpha = clamp((u + 0.12) / 0.12); g.fillStyle = foil(g, s < 0 ? A : B, t, s * 0.18); draw(g, it.f.cut, it.f.w, it.f.h, t, "drift"); g.restore(); }
      // Light gets through the gap, and more of it the smaller it is.
      const near2 = clamp(1 - d / (m * 0.09)), glowing = near2 * (0.35 + 0.65 * Math.exp(-touch * 1.2)) + touch * Math.exp(-Math.max(0, u - held * 0.9) / 0.8); if (glowing > 0.02 && u > -0.05) { g.globalCompositeOperation = "screen"; g.save(); g.rotate(-Math.atan(slant)); g.scale(0.09, 1.0); lamp(g, spark, 0, 0, it.f.h * 1.7, 0.75 * glowing); g.restore(); lamp(g, spark, 0, 0, m * (0.5 + 1.2 * touch), 0.35 * glowing); over(g); }
      g.restore();
    };
  }

  /* ---------- Heartbroken and hopeful: the high-water mark ---------- */
  // The tide leaves a line of salt where the last words were. The next ones stand above it, and it's getting light.
  function tidemark(env, words, { shot }) {
    env = { ...env, fat: shot.pair.face };
    const { W, H, way, roll } = env, tall = H > W, m = Math.min(W, H), { k, of } = shot.pair, dawn = of > 1 ? k / (of - 1) : 1, night = kit.marks.nightOf(way), F = screen.h || H, line = H * (tall ? 0.66 : 0.64), top = blend(night, way.b, 0.12 + 0.3 * dawn), low = blend(blend(night, way.a, 0.3), blend(way.a, "#ffe9c9", 0.5), dawn * 0.85), sand = blend(night, blend(way.ground, "#c9b29a", 0.4), 0.2 + 0.22 * dawn), sea = blend(night, way.b, 0.24 + 0.2 * dawn), rows = rowsIn(env, words, { x: W * 0.05, y: H * 0.05, w: W * 0.9, h: line - H * 0.1 }, tall ? 10 : 20), whole = [0, 0.5, 1].map((q) => light(blend(top, low, q))), pale = Math.min(...whole) + Math.max(...whole) < 0.72 ? blend(way.hero, "#ffffff", light(way.hero) > 0.5 ? 0.35 : 0.92) : blend(night, "#05040a", 0.45), sun = glow(blend(way.a, "#fff0d0", 0.6)), foam = blend("#ffffff", way.b, 0.15), glints = Array.from({ length: 70 }, () => [roll(), roll(), roll() * TAU, 0.6 + roll() * 0.8]);
    const old = shot.pair.was ? lastOne(env, shot.pair, W * 0.8, (F - line) * 0.42) : null, salt = old && (() => { const s = old.s, { canvasOf, EVER } = kit.marks, c = canvasOf(s, (z) => { for (const [w, a] of [[26, 0.25], [17, 0.4], [8, 0.8]]) { z.globalAlpha = a; z.strokeStyle = foam; draw(z, s.f.cut, s.f.w, s.f.h, EVER, "slam", { stroke: w, still: true }); z.globalAlpha = 1; z.globalCompositeOperation = "destination-out"; draw(z, s.f.cut, s.f.w, s.f.h, EVER, "slam", { stroke: Math.max(1, w - 5), still: true }); z.globalCompositeOperation = "source-over"; } }); const z = c.getContext("2d"); z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = "destination-out"; for (let i = 0; i < 700; i++) { z.globalAlpha = 0.5 + roll() * 0.5; z.beginPath(); z.arc(roll() * c.width, roll() * c.height, 0.6 + roll() ** 3 * 5, 0, TAU); z.fill(); } return c; })();
    const edge = (x, t, y, p) => y + m * 0.018 * Math.sin((x / W) * 7 + p + t * 0.7) + m * 0.011 * Math.sin((x / W) * 15 - t * 0.9 + p * 2), wave = (g, t, y, p) => { g.beginPath(); g.moveTo(-W * 0.2, F * 1.2); for (let i = 0; i <= 30; i++) { const x = W * (-0.2 + (1.4 * i) / 30); g.lineTo(x, edge(x, t, y, p)); } g.lineTo(W * 1.2, F * 1.2); g.closePath(); };
    return (g, t, age) => {
      flood(g, W, H, top); over(g); const sky = g.createLinearGradient(0, 0, 0, line); sky.addColorStop(0, top); sky.addColorStop(1, low); g.fillStyle = sky; g.fillRect(-W * 0.2, -H * 0.2, W * 1.4, line + H * 0.2); env.encore?.(g, "sky", top, [-W * 0.2, -H * 0.2, W * 1.4, line + H * 0.2]); lamp(g, sun, W * 0.5, line * (1.12 - 0.16 * dawn - 0.03 * out(clamp(age / 5))), Math.max(W, H) * (0.7 + 0.5 * dawn), 0.4 + 0.55 * dawn);
      g.fillStyle = sand; g.fillRect(-W * 0.2, line, W * 1.4, F * 1.3 - line); const wet = g.createLinearGradient(0, line, 0, F); wet.addColorStop(0, veil(low, 0.45)); wet.addColorStop(0.5, veil(low, 0.05)); wet.addColorStop(1, veil("#000000", 0.35)); g.fillStyle = wet; g.fillRect(-W * 0.2, line, W * 1.4, F * 1.3 - line);
      env.encore?.(g, "floor", sand, [-W * 0.2, line, W * 1.4, F * 1.3 - line]);
      // It comes up once, over whatever was there, and goes out further than it came in.
      const come = age < 1 ? lerp(0.55, 0.08, inOut(age)) : lerp(0.08, 0.74, inOut(clamp((age - 1) / 3))), y = line + (F - line) * come;
      if (salt) { const s = old.s, seen = clamp((age - 1.2) / 1.6); g.globalAlpha = (age < 0.6 ? 0.85 * (1 - clamp(age / 0.6)) : 0.95 * seen) + 0.0001; g.drawImage(salt, W / 2 - s.w / 2, line + (F - line) * 0.36 - s.h / 2, s.w, s.h); g.globalAlpha = 1; }
      const deep = g.createLinearGradient(0, y, 0, F); deep.addColorStop(0, blend(sea, low, 0.45)); deep.addColorStop(0.25, sea); deep.addColorStop(1, blend(sea, "#000000", 0.45)); wave(g, t, y - (F - line) * 0.035, -0.4); g.fillStyle = veil(sea, 0.4); g.fill(); wave(g, t, y, 1); g.fillStyle = deep; g.fill();
      // Light on the water, thickest under the sun.
      g.save(); g.clip(); g.fillStyle = blend(low, "#ffffff", 0.35); for (const [a, b, p, v] of glints) { const d = b * b, Y = y + m * 0.03 + d * (F - y), tw = Math.sin(t * 1.5 * v + p); if (tw < 0) continue; g.globalAlpha = tw * (0.3 + 0.5 * dawn); g.beginPath(); g.ellipse(W * 0.5 + (a - 0.5) * W * (0.2 + 0.9 * d) + Math.sin(t * 0.5 + p) * m * 0.02, Y, m * (0.012 + 0.06 * d) * v, m * (0.0016 + 0.003 * d), 0, 0, TAU); g.fill(); } g.restore(); g.globalAlpha = 1; g.strokeStyle = foam; g.lineCap = "round"; for (const [dy, w, a] of [[0, 0.009, 0.85], [0.03, 0.004, 0.4], [0.075, 0.003, 0.25]]) { g.globalAlpha = a; g.lineWidth = m * w; g.beginPath(); for (let i = 0; i <= 30; i++) { const x = W * (-0.2 + (1.4 * i) / 30); g.lineTo(x, edge(x, t, y + (F - line) * dy, 1 + dy * 30)); } g.stroke(); } g.globalAlpha = 1;
      for (const r of rows) { const u = clamp((t - r.t) / 2.5); write(g, r.f, r.x, r.y - H * 0.012 * u, t, "rise", pale); }
    };
  }

  /* ---------- Dreamy and heartbroken: different stops ---------- */
  // The word on the window and its reflection go opposite ways. For a moment they're the same word.
  function stops(env, words, { shot }) {
    env = { ...env, fat: shot.pair.face };
    const { W, H, way, roll } = env, tall = H > W, m = Math.min(W, H), { k, of, lead } = shot.pair, last = k === of - 1, night = kit.marks.nightOf(way), items = beatsOf(env, words, tall ? 8 : 13, W * 0.9, H * (tall ? 0.36 : 0.5), 2.6), ink = legible(blend(way.hero, "#ffffff", 0.25), night, "#ffffff", 0.55), tone = legible(vivid(way.a, 220, 0.74, 0.13), night, "#ffffff", 0.35), side = env.lean ? 1 : -1, { canvasOf, dyedAs, EVER } = kit.marks, lamps = [way.a, way.b, way.hero].map((c) => glow(blend(c, "#ffffff", 0.3))), streaks = Array.from({ length: 22 }, () => [roll(), roll(), 0.4 + roll() * 0.8, Math.floor(roll() * 3), 0.02 + roll() ** 2 * 0.09]);
    for (const it of items) { const pad = m * 0.08, s = { f: fit(setType(it.ws.map(alone), faceOf(env, items.indexOf(it)), true), it.f.w, it.f.h, 9), K: 0.5, w: it.f.w + pad * 2, h: it.f.h + pad * 2 }; it.s = s; it.blur = soften(dyedAs(canvasOf(s, (z) => { draw(z, it.f.cut === s.f.cut ? it.f.cut : s.f.cut, it.f.w, it.f.h, EVER, "slam", { still: true }); }), tone), 2); }
    // Dreamy finds its moment in the end. Heartbroken is always a little late.
    const miss = (lead === "dreamy" ? [0.05, 0.025, 0] : [0.04, 0.075, 0.12])[Math.min(2, last ? 2 : k)] * W;
    return (g, t, age) => {
      flood(g, W, H, night); env.encore?.(g, "wall", night); over(g); g.globalCompositeOperation = "screen"; lamp(g, lamps[1], W * 0.5, H * 0.95, Math.max(W, H) * 1.3, 0.2); const go = t * 0.16 * side;
      for (const [x, y, v, c, r] of streaks) { const X = ((((x + go * v) % 1.5) + 1.5) % 1.5 - 0.25) * W, w = m * (0.5 + v), h = m * r; g.save(); g.translate(X, H * y); g.scale(w / h, 1); lamp(g, lamps[c], 0, 0, h, 0.42); g.restore(); } over(g);
      const i = at(items, t, 0.12);
      items.forEach((it, j) => {
        const next = items[j + 1], u = t - it.t, held = Math.max(0.6, it.end - it.t), away = next ? inOut(clamp((t - next.t + 0.28) / 0.34)) : 0; if (u < -0.3 || away >= 1) return;
        // Both slow right down as they pass each other.
        const p = (u - held * 0.55) / 1.1, pass = Math.sign(p) * Math.max(0, Math.abs(p) - 0.12) ** 1.35 * W * 0.13, x = side * (clamp(u * 2, -1, 0) * -W * 0.05) + side * pass * 0.35 + side * away * W * 1.1, rx = -side * pass * 1.5 + side * miss - side * away * W * 1.25, y = H / 2 + Math.sin(t * 0.9) * m * 0.006, close = Math.exp(-(((x - rx) / (W * 0.045)) ** 2)), seen = clamp((u + 0.3) / 0.4);
        g.globalCompositeOperation = "screen"; g.globalAlpha = seen * (0.42 + 0.3 * close); const pic = it.blur[close > 0.75 ? 1 : 2], z = 1.05 - 0.05 * close; g.drawImage(pic, W / 2 + rx - (it.s.w * z) / 2, y + m * 0.03 * (1 - close) - (it.s.h * z) / 2, it.s.w * z, it.s.h * z); g.globalAlpha = 1; if (close > 0.05) lamp(g, lamps[0], W / 2 + x, y, (it.f.w + it.f.h) * 0.9, 0.3 * close); over(g);
        write(g, it.f, W / 2 + x, y, t, "drift", ink);
      });
      // The window frame goes with whoever's leaving.
      g.fillStyle = veil("#000000", 0.4); const f = m * 0.03, r = W * (((go * 0.7) % 1.6 + 1.6) % 1.6 - 0.3); g.fillRect(r, -H * 0.2, f, H * 1.5); g.fillStyle = veil("#ffffff", 0.07); g.fillRect(r + f, -H * 0.2, m * 0.004, H * 1.5);
    };
  }

  /* ---------- Tender and party: held together ---------- */
  // Everything hangs from one line, tied in the middle. Every word pulls it tighter, until it lifts the lot.
  function knot(env, words, { shot }) {
    env = { ...env, fat: shot.pair.face };
    const { W, H, way, roll } = env, tall = H > W, m = Math.min(W, H), { k, of, lead } = shot.pair, last = k === of - 1, ground = way.ground, dark = light(ground) < 0.5, sun = glow(blend(ground, dark ? way.a : "#ffffff", dark ? 0.4 : 0.75)), cord = legible(way.hero, ground, paleOn(ground), 0.42), inks = [way.a, way.hero, way.b], list = beatsOf(env, words, tall ? 8 : 9, 10, 10), per = tall ? 1 : Math.min(3, Math.ceil(list.length / 2)), lines = []; for (let i = 0; i < list.length; i += per) lines.push(list.slice(i, i + per));
    const n = lines.length, high = (H * 0.86) / n; lines.forEach((row, r) => { row.y = H * 0.05 + high * r; row.forEach((it, c) => { const w = (W * (tall ? 0.84 : 0.92)) / row.length; it.f = fit(it.type, w * 0.84, high * 0.52, 2.2); it.x = W * (tall ? 0.08 : 0.04) + w * (c + 0.5); it.paper = inks[(r * per + c + env.lean) % 3]; it.paper = Math.abs(light(it.paper) - light(ground)) < 0.08 ? blend(it.paper, paleOn(ground), 0.4) : it.paper; it.ink = legible(ground, it.paper, paleOn(it.paper), 0.45); }); });
    const bulbs = Array.from({ length: tall ? 9 : 15 }, (_, i) => i), lit = inks.map((c) => glow(blend(c, "#ffffff", 0.35))), end = words[words.length - 1].end, spin = roll() * TAU;
    return (g, t, age) => {
      flood(g, W, H, ground); env.encore?.(g, "hall", ground); over(g); lamp(g, sun, W * 0.5, H * 0.4, Math.max(W, H) * 1.5, 0.7);
      let pull = k * 0.7, kick = 0; for (const w of words) { const u = t - w.start; if (u > -0.05) { pull += spring(u + 0.05, 14, 0.2); if (u > 0) kick = Math.exp(-u / 0.25) * Math.sin(u * 19); } } const tight = pull / (words.length + (of - 1) * 0.7), up = last ? inOut(clamp((t - end + 0.35) / 0.7)) : 0;
      lines.forEach((row, r) => {
        const sag = high * (0.3 - 0.27 * tight) + high * 0.025 * kick * (r % 2 ? 1 : -1), top = row.y - H * 0.05 * up * (r + 1) * 0.6, Y = (x) => top + sag * (1 - ((x / W) * 2 - 1) ** 2), X0 = -W * 0.08, seen = clamp((t - row[0].t + 0.45) / 0.3); if (seen <= 0 && r) return;
        g.globalAlpha = r ? seen : 1; g.strokeStyle = cord; g.lineWidth = m * 0.0085; g.lineCap = "round"; g.beginPath(); for (let i = 0; i <= 30; i++) { const x = X0 + (W * 1.16 * i) / 30; g.lineTo(x, Y(x)); } g.stroke(); g.globalAlpha = 1;
        // A party has lights on it.
        if (lead === "party" || last) bulbs.forEach((b) => { const x = W * ((b + 0.5) / bulbs.length), on = clamp((tight * 1.25 - b / bulbs.length) * 4), y = Y(x) + m * 0.014; if (on > 0) lamp(g, lit[b % 3], x, y, m * 0.17, on * (0.6 + 0.25 * Math.sin(t * 3 + b * 1.7 + spin))); g.fillStyle = blend(cord, "#ffffff", on * 0.8); g.beginPath(); g.arc(x, y, m * 0.0085, 0, TAU); g.fill(); });
        row.forEach((it, c) => {
          const u = t - it.t; if (u < -0.22) return; const drop = u < 0 ? inOut(1 + u / 0.22) : 1, swing = 0.02 * Math.sin(t * 1.5 + c * 2 + r) + 0.13 * Math.exp(-Math.max(0, u) / 0.45) * Math.sin(Math.max(0, u) * 9 + 0.4) * (c % 2 ? 1 : -1) + 0.02 * kick, w = it.f.w * 1.12, h = it.f.h * 1.34, y = Y(it.x), tilt = (Y(it.x + 8) - Y(it.x - 8)) / 16;
          g.save(); g.translate(it.x, y); g.rotate(tilt + swing); g.scale(1, drop); g.strokeStyle = cord; g.lineWidth = m * 0.005; g.beginPath(); for (const s of [-0.38, 0.38]) { g.moveTo(s * w, -m * 0.004); g.lineTo(s * w, m * 0.028); } g.stroke(); g.translate(0, m * 0.026); g.fillStyle = "rgba(0,0,0,.16)"; g.fillRect(-w / 2 + m * 0.008, m * 0.011, w, h); g.fillStyle = it.paper; g.fillRect(-w / 2, 0, w, h); g.translate(0, h / 2); write(g, it.f, 0, 0, t, lead === "tender" ? "drift" : "punch", it.ink); g.restore();
        });
        // The knot, smaller the harder it's pulled.
        const x = W / 2, y = Y(x), z = m * (0.034 - 0.014 * tight); if (!r) { g.save(); g.translate(x, y); g.rotate(0.2 * kick); g.strokeStyle = cord; g.lineWidth = m * 0.011; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * z * 0.75, 0, z, z * 0.62, s * 0.5, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * z * 0.8, z * 1.3, s * z * (0.9 + 0.2 * Math.sin(t * 2 + s)), z * 2.3); g.stroke(); } g.fillStyle = cord; g.beginPath(); g.arc(0, 0, z * 0.5, 0, TAU); g.fill(); g.restore(); }
      });
    };
  }

  const never = () => 0;
  return { scenes: { booth, press, bleached, kiss, tidemark, stops, knot }, odds: { booth: never, press: never, bleached: never, kiss: never, tidemark: never, stops: never, knot: never }, busy: ["booth", "press", "bleached", "kiss", "tidemark", "stops", "knot"], full: true };
});
