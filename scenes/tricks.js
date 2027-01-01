// Scenes any genre can draw on that do something to the lettering itself: scatter it, mirror it, melt it, break it.
"use strict";
Show.share(({ asSet, packed, dice, RTL, screen, clamp, lerp, out, inOut, TAU, fit, setType, draw, gather, leave, bites, face, blend, rgb, spring, sway, over, flood, light, board, inkOn, legible, leaves, picture, settle, joltAt }) => {
  // Thin or striped faces fall apart in here.
  const FRAIL = new Set(["monoton", "beanie", "garamond", "italiana", "gochi", "unica", "limelight", "sancreek", "smokum"]), sturdy = (f) => (FRAIL.has(f) ? "any" : f);
  const nowAt = (items, t, early) => { let i = 0; while (i < items.length - 1 && t >= items[i + 1].t - early) i++; return i; };
  const crisp = () => Math.min(2, screen.dpr);
  const loud = (way, c) => legible(c, way.ground, light(way.ground) > 0.5 ? "#000000" : "#ffffff", 0.36);

  /* ---------- Swarm ---------- */
  // Thousands of specks that agree on a word, then change their minds together.
  function swarm(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, 9), 0.4), calm = Boolean(env.mood.soft), FLY = calm ? 0.8 : 0.42, N = 11000;
    // They're too many to draw one by one, so they're set straight into a picture.
    const k = Math.min(crisp(), 1080 / Math.max(W, H)), w = Math.ceil(W * k), h = Math.ceil(H * k), z = board(w, h).getContext("2d", { willReadFrequently: true }), sheet = z.createImageData(w, h), px = new Uint32Array(sheet.data.buffer), M = m * k;
    const items = sets.map((b, i) => {
      const look = sturdy(face(env, i)), shout = roll() < 0.75, type = setType(b, look, shout), turn = tall && type.text.length > 6 ? -Math.PI / 2 : 0, f = turn ? packed(b, look, shout, H * 0.78, W * 0.74, 1.8) : packed(b, look, shout, W * 0.84, H * (tall ? 0.34 : 0.7), tall ? 2.6 : 1.6), cx = W * (0.5 + (roll() - 0.5) * 0.05), cy = H * (0.5 + (roll() - 0.5) * (turn ? 0.03 : tall ? 0.16 : 0.08));
      return { t: type.start, end: type.end, f, cx, cy, turn, spin: roll.sign(), seed: Math.floor(roll() * 1e9), get at() {
        const roll = dice(this.seed); // its own, so it settles the same whenever it is first needed
        z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, w, h); z.setTransform(k, 0, 0, k, cx * k, cy * k); z.rotate(turn); z.fillStyle = "#000"; asSet(type.start, () => f.draw(z)); z.setTransform(1, 0, 0, 1, 0, 0);
        const d = z.getImageData(0, 0, w, h).data, spots = []; for (let x = 0; x < w; x += 2) for (let y = 0; y < h; y += 2) if (d[(y * w + x) * 4 + 3] > 110) spots.push(x, y);
        // Taken in order from left to right, so the flock crosses the frame as one and not as static.
        const at = new Float32Array(N * 2), n = spots.length / 2; for (let q = 0; q < N; q++) { const s = Math.min(n - 1, Math.floor(((q + roll()) / N) * n)) * 2; at[q * 2] = (spots[s] ?? w / 2) + roll() * 2; at[q * 2 + 1] = (spots[s + 1] ?? h / 2) + roll() * 2; }
        Object.defineProperty(this, "at", { value: at }); return at;
      } };
    });
    // They set off in time to land, but never before the last word has been read.
    leave(sets, FLY).forEach((v, i) => { items[i].fly = v; });
    const own = Float32Array.from({ length: N * 3 }, () => roll()), start = new Float32Array(N * 2); for (let q = 0; q < N; q++) { const a = (q / N) * TAU * 3, r = Math.max(w, h) * (0.25 + 0.35 * own[q * 3 + 1]); start[q * 2] = w / 2 + Math.cos(a) * r; start[q * 2 + 1] = h / 2 + Math.sin(a) * r; }
    const pack = (c) => { const [r, g, b] = rgb(c); return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; }, inks = [...Array(14).fill(way.hero), loud(way, way.a), loud(way, way.b)].map(pack), dye = Uint32Array.from({ length: N }, () => inks[Math.floor(roll() * inks.length)]);
    return (g, t) => {
      over(g); let i = 0; while (i < items.length - 1 && t >= items[i + 1].t - items[i + 1].fly) i++; const it = items[i], fly = it.fly, B = it.at, A = i ? items[i - 1].at : start, u = t - it.t, hit = u > 0 ? Math.exp(-u / 0.2) : 0; if (u > 0.05 && items[i + 1]) items[i + 1].at;
      const wide = M * (calm ? 0.34 : 0.26), stir = M * 0.0035 * (calm ? 2 : 1), cx = it.cx * k, cy = it.cy * k, zoom = 1 + Math.min(0.06, Math.max(0, u) * 0.03), late = fly * 0.5, trip = fly * 0.6;
      // The word itself is solid under them for as long as it's sung, and turns to dust after that.
      const solid = clamp((u + 0.02) / 0.1) * lerp(0.96, 0.5, clamp((t - Math.max(it.end, it.t + 0.35)) / 0.6));
      if (solid > 0) { g.save(); g.globalAlpha = solid; g.translate(it.cx, it.cy); g.rotate(it.turn); g.scale(zoom, zoom); g.fillStyle = way.hero; it.f.draw(g); g.restore(); }
      px.fill(0); const front = (((t * 0.42 + it.spin * 0.13) % 1.6) - 0.3) * w, gust = M * (calm ? 0.09 : 0.075), swirl = it.spin * 1.2 + t * 0.8, wag = Math.sin(t * 1.3);
      for (let q = 0, e = 0; q < N; q++, e += 3) {
        const r1 = own[e], r2 = own[e + 1], r3 = own[e + 2], along = q / N, p = inOut((u + fly - (it.spin > 0 ? along : 1 - along) * late * 0.7 - r1 * late * 0.3) / trip), ax = A[q * 2], ay = A[q * 2 + 1];
        let x = ax + (B[q * 2] - ax) * p, y = ay + (B[q * 2 + 1] - ay) * p;
        if (p < 1) { const arc = 4 * p * (1 - p) * wide * (0.3 + r2), a = swirl + (x + y * it.spin) / M * 2.4 + r3 * 1.6; x += arc * Math.cos(a); y += arc * Math.sin(a) * 0.9; }
        // Landing knocks them outward, and then they never quite hold still.
        const a = t * (1.5 + r1 * 1.4) + r3 * TAU, far = r2 > 0.93 ? 7 : 1; x += Math.sin(a) * stir * (0.4 + r2 * 1.6) * far + (x - cx) * hit * 0.12 * r2; y += Math.cos(a * 0.9 + r1 * 5) * stir * (0.4 + r1 * 1.6) * far + (y - cy) * hit * 0.22 * r3 + wag * stir;
        // A breeze keeps passing over and lifting some of them off.
        const d = 1 - Math.abs(x - front) / (w * 0.13); if (d > 0 && r1 > 0.45) { const l = d * d * gust * (r1 - 0.3) * 2; x += l * (1.1 + Math.sin(a * 2)); y -= l * (0.9 + Math.cos(a * 3)); }
        x = (cx + (x - cx) * zoom) | 0; y = (cy + (y - cy) * zoom) | 0; const big = r3 > 0.8 ? 3 : 2; if (x < 0 || y < 0 || x >= w - 3 || y >= h - 3) continue;
        const o = y * w + x, c = dye[q]; px[o] = c; px[o + 1] = c; px[o + w] = c; px[o + w + 1] = c; if (big === 3) { px[o + 2] = c; px[o + w + 2] = c; px[o + w * 2] = c; px[o + w * 2 + 1] = c; px[o + w * 2 + 2] = c; }
      }
      z.putImageData(sheet, 0, 0); g.drawImage(z.canvas, 0, 0, W, H);
    };
  }

  /* ---------- Kaleidoscope ---------- */
  // The word in the middle, and a tube of mirrors making wallpaper out of it.
  function kaleido(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, 8), 0.45), R = Math.hypot(W, H) * 0.54, n = 12, wedge = TAU / n, bed = blend(way.ground, light(way.ground) > 0.5 ? "#ffffff" : "#000000", 0.25), inks = [way.a, way.b, way.hero];
    const soft = 0.6, wall = board(W * soft, H * soft), wg = wall.getContext("2d"), S = 420, chip = board(S, S), z = chip.getContext("2d"), bits = Array.from({ length: 16 }, () => ({ x: roll(), y: roll(), r: 0.06 + roll() * 0.13, v: (roll() - 0.5) * 2, k: Math.floor(roll() * 3), ink: inks[Math.floor(roll() * 3)] }));
    const items = sets.map((b, i) => { const type = setType(b, face(env, i), roll() < 0.8), f = fit(type, W * (tall ? 0.84 : 0.74), H * (tall ? 0.22 : 0.42), tall ? 2.2 : 1.4); return { t: type.start, type, f, ink: inks[(i + env.lean) % 2], enter: roll.pick(env.mood.hits), pic: null }; });
    const RIM = [[0.085, way.hero], [0.062, way.ground]], sticker = (it, e) => (it.back ||= asSet(it.t, () => { const { w, h, cut } = it.f, c = board(w + m * 0.12, h + m * 0.12), z = c.getContext("2d"); z.translate(c.width / 2, c.height / 2); z.lineJoin = "round"; for (const [thick, ink] of RIM) { z.strokeStyle = ink; draw(z, cut, w, h, 1e9, "slam", { stroke: m * thick * e }); } return settle(c); }));
    return (g, t, age) => {
      flood(g, W, H, bed); const i = nowAt(items, t, 0.1), it = items[i], u = t - it.t; let turned = 0; items.forEach((x, j) => (turned += (j % 2 ? -0.7 : 1) * spring(t - x.t + 0.1, 9, 0.22))); turned += 1.4 * (env.voice.flow(t) - t);
      if (!it.pic) it.pic = asSet(it.t, () => picture(fit(it.type, S * 0.9, S * 0.34, 1.5), "#000000", 1));
      // What the mirrors are pointed at: chips of colour and pieces of the word, sliding about.
      over(z); z.setTransform(1, 0, 0, 1, 0, 0); z.fillStyle = way.b; z.fillRect(0, 0, S, S); z.fillStyle = blend(way.b, way.ground, 0.5); for (let q = 0; q < 8; q++) z.fillRect(0, S * (q / 8 + ((t * 0.05) % 0.125)), S, S / 16);
      env.encore?.(z, "fabric", way.b);
      for (const b of bits) { const x = S * (0.5 + 0.5 * Math.sin(b.x * TAU + t * 0.35 * b.v + turned * 0.5)), y = S * (0.5 + 0.5 * Math.cos(b.y * TAU + t * 0.28 * b.v - turned * 0.4)), r = b.r * S; z.fillStyle = b.ink; z.save(); z.translate(x, y); z.rotate(t * b.v * 0.6 + turned); z.beginPath(); if (b.k === 0) z.arc(0, 0, r, 0, TAU); else if (b.k === 1) z.rect(-r * 2.4, -r * 0.3, r * 4.8, r * 0.6); else { z.moveTo(0, -r * 1.3); z.lineTo(r * 1.2, r); z.lineTo(-r * 1.2, r); z.closePath(); } z.fill(); z.restore(); }
      for (let q = 0; q < 3; q++) { z.save(); z.translate(S * (0.3 + 0.26 * q), S * (0.25 + 0.25 * q) + Math.sin(t * 0.8 + q * 2) * S * 0.08); z.rotate(0.5 * q + t * 0.22 + turned * 0.6); const c = tint(it.pic, q === 1 ? way.ground : way.hero), big = 0.34 * S / Math.max(it.pic.height, S * 0.13); z.scale(Math.min(1.6, big), Math.min(1.6, big)); z.drawImage(c, -c.width / 2, -c.height / 2); z.restore(); }
      wg.setTransform(soft, 0, 0, soft, (W / 2) * soft, (H / 2) * soft); wg.rotate(age * 0.07 + turned * 0.3); const near = 1 + 0.05 * Math.sin(t * 0.9) + 0.07 * joltAt(it.type.words, t) + 0.16 * env.voice.hold(t), s = (R / S) * 1.12 * near;
      for (let q = 0; q < n; q++) { wg.save(); wg.rotate(q * wedge); if (q % 2) wg.scale(1, -1); wg.beginPath(); wg.moveTo(0, 0); wg.lineTo(R * 1.1, -R * 1.1 * Math.tan(wedge / 2) - 1.5); wg.lineTo(R * 1.1, R * 1.1 * Math.tan(wedge / 2) + 1.5); wg.closePath(); wg.clip(); wg.rotate(-wedge / 2 + 0.12 * Math.sin(t * 0.3)); wg.scale(s, s); wg.drawImage(chip, 0, -S * 0.36); wg.restore(); }
      g.imageSmoothingQuality = "high"; g.drawImage(wall, 0, 0, W, H);
      // The word sits on top with a thick outline, like a sticker.
      const { w, h, cut } = it.f, e = cut.w / w, grow = 1 + 0.02 * Math.sin(t * 2.2) + 0.05 * joltAt(it.type.words, t); g.save(); g.translate(W / 2, H / 2); g.rotate(0.02 * Math.sin(t * 1.1)); g.scale(grow, grow); g.lineJoin = "round";
      if (u > -0.1) { const p = spring(u + 0.1, 15, 0.13); if (t > cut.done + 0.15) { const c = sticker(it, e); g.drawImage(c, -c.width / 2, -c.height / 2); } else for (const [thick, c] of RIM) { g.strokeStyle = c; draw(g, cut, w, h, t, it.enter, { stroke: m * thick * e * p }); } }
      g.fillStyle = way.a; g.save(); g.translate(m * 0.008, m * 0.012); draw(g, cut, w, h, t, it.enter); g.restore(); g.fillStyle = inkOn(way, way.ground); draw(g, cut, w, h, t, it.enter, { landed: true }); g.restore();
    };
  }
  const dyes = new WeakMap();
  function tint(pic, colour) { let by = dyes.get(pic); if (!by) dyes.set(pic, (by = new Map())); if (!by.has(colour)) { const c = board(pic.width, pic.height), z = c.getContext("2d"); z.fillStyle = colour; z.fillRect(0, 0, c.width, c.height); z.globalCompositeOperation = "destination-in"; z.drawImage(pic, 0, 0); by.set(colour, c); } return by.get(colour); }

  /* ---------- Melt ---------- */
  // Every word is poured in from above, sets for a moment, and starts to run.
  function melt(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, 7), 0.5), calm = Boolean(env.mood.soft), deep = blend(way.ground, "#000000", 0.12), coats = [legible(way.b, way.ground, "#ffffff", 0.12), legible(way.a, way.ground, light(way.ground) > 0.5 ? "#000000" : "#ffffff", 0.2), inkOn(way, way.ground)];
    const items = sets.map((b, i) => { const type = setType(b, sturdy(face(env, i)), roll() < 0.85), f = fit(type, W * 0.88, H * (tall ? 0.4 : 0.54), tall ? 2.4 : 1.7), p = Array.from({ length: 5 }, () => roll() * TAU); return { t: type.start, type, f, p, y: H * (tall ? 0.44 : 0.43), pics: null }; });
    // How far each drop has run. Mostly nothing, then a few long ones: runs gather.
    const run = (p, x) => { const v = 0.5 + 0.26 * Math.sin(x * 13 + p[0]) + 0.17 * Math.sin(x * 29 + p[1]) + 0.12 * Math.sin(x * 53 + p[2]); return clamp(v) ** 3.2 * 1.25 + 0.06; };
    const poured = (it) => (it.pics ||= asSet(it.t, () => coats.map((c) => picture(it.f, c, Math.min(crisp(), 1100 / it.f.w)))));
    // It runs down from above as well, behind the words.
    const above = Array.from({ length: 5 }, () => roll() * TAU), sheetInk = [0.55, 0.3].map((k) => blend(coats[0], way.ground, k)), begun = items[0].t;
    // Sliced up on a sheet of its own: slices are slow to draw once the camera leans.
    const q = Math.min(1.5, crisp()), sheet = board(W * q, H * q), z = sheet.getContext("2d"); z.imageSmoothingQuality = "low";
    const from = 0.52; // the part of a letter that softens
    return (g, t) => {
      over(g); z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, sheet.width, sheet.height); z.scale(q, q); const i = nowAt(items, t, 0.2); if (t - items[i].t > 0.05 && items[i + 1]) poured(items[i + 1]);
      for (let j = Math.max(0, i - 1); j <= i; j++) {
        const it = items[j], u = t - it.t, v = j < i ? t - items[j + 1].t + 0.2 : -1, gone = v > 0 ? clamp(v / 0.42) : 0; if (gone >= 1 || u < -0.2) continue;
        const pics = poured(it), { w, h } = it.f, x0 = W / 2 - w / 2, y0 = it.y - h / 2, cols = Math.min(220, Math.ceil(w / 3.5)), cw = w / cols;
        const land = clamp((u + 0.2) / 0.2), ooze = (1 - Math.exp(-Math.max(0, u - 0.1) / (calm ? 2 : 1.1))) * (j === i ? 1 + 0.45 * env.voice.hold(t) : 1), wob = sway(it.type.words, t) * m * 0.012;
        z.globalAlpha = 1 - gone ** 2;
        coats.forEach((_, c) => {
          const pic = pics[c], back = 2 - c, sw = pic.width / cols, cut = pic.height * from, kept = h * from;
          for (let n = 0; n < cols; n++) {
            const e = (n + 0.5) / cols, r = run(it.p, e * (w / m) * 0.6 + back * 0.045), late = clamp(land * 1.5 - 0.5 * (0.5 + 0.5 * Math.sin(e * 9 + it.p[3]))), fall = (1 - late ** 2) * -(y0 + h * 1.2);
            const swell = Math.sin(e * 7 + t * 2.1 + it.p[4]) * m * 0.006 * (1 + back) + wob * Math.sin(e * TAU), long = (H * 0.95 * r * (ooze * (0.62 + 0.3 * back) + 0.05 * back) + (1 - late) * H * 0.4 + gone * H * 0.9 * (0.4 + r)) , x = x0 + n * cw, y = y0 + fall + swell + back * m * 0.012 + gone * H * 0.25 * r;
            z.drawImage(pic, n * sw, 0, sw, cut, x, y, cw + 0.8, kept + 0.6); z.drawImage(pic, n * sw, cut, sw, pic.height - cut, x, y + kept, cw + 0.8, h - kept + long);
          }
        });
        z.globalAlpha = 1;
      }
      sheetInk.forEach((c, k) => { const ran = 1 - Math.exp(-Math.max(0, t - begun + 0.6 - k * 0.2) / 2.2); g.fillStyle = c; g.beginPath(); g.moveTo(-W * 0.1, -H * 0.2); for (let x = -W * 0.1; x <= W * 1.1; x += W / 90) g.lineTo(x, H * (0.03 - 0.02 * k) + H * 0.62 * (1 - 0.3 * k) * run(above, (x / m) * 0.55 + k * 0.6) * ran + m * 0.012 * Math.sin((x / W) * 8 + t * 1.6 + k * 2)); g.lineTo(W * 1.1, -H * 0.2); g.fill(); });
      g.drawImage(sheet, 0, 0, W, H);
      // What has run off collects at the bottom.
      const full = m * (0.03 + 0.1 * clamp((t - items[0].t) / 5)); coats.slice(0, 2).forEach((c, q) => { g.fillStyle = q ? c : blend(c, deep, 0.35); g.beginPath(); g.moveTo(-W, H * 2); for (let x = -W * 0.1; x <= W * 1.1; x += W / 50) g.lineTo(x, H - full * (1.5 - q * 0.6) + Math.sin((x / W) * 9 + t * (1.3 + q * 0.5) + q * 2) * m * 0.012); g.lineTo(W * 2, H * 2); g.fill(); });
    };
  }

  /* ---------- Shatter ---------- */
  // Each word is painted on a sheet of glass. The next one comes through it.
  function shatter(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, tall ? 9 : 7), 0.6), far = Math.hypot(W, H), panes = [way.ground, way.a, way.b].map((c) => c), q = crisp();
    const items = sets.map((b, i) => {
      const type = setType(b, face(env, i), roll() < 0.85), up = tall && !RTL.test(b[0].text) && type.text.length > 3, f = up ? fit(type, H * 0.84, W * 0.74, 2) : fit(type, W * 0.86, H * (tall ? 0.62 : 0.68), tall ? 3.6 : 1.6), bed = panes[(i + env.lean) % 3], hx = W * (0.3 + roll() * 0.4), hy = H * (0.3 + roll() * 0.4), arms = 13, rings = [0, 0.09, 0.21, 0.42, 1.25], turn = roll() * TAU;
      const bend = Array.from({ length: arms }, (_, a) => turn + ((a + (roll() - 0.5) * 0.62) / arms) * TAU), at = bend.map((a) => rings.map((r, k) => { const d = r * far * (k && k < 4 ? 0.78 + roll() * 0.5 : 1), w = a + (k && k < 4 ? (roll() - 0.5) * 0.13 : 0); return [hx + Math.cos(w) * d, hy + Math.sin(w) * d]; }));
      const bits = []; for (let a = 0; a < arms; a++) for (let k = 0; k < rings.length - 1; k++) { const e = (a + 1) % arms, p = k ? [at[a][k], at[a][k + 1], at[e][k + 1], at[e][k]] : [at[a][0], at[a][1], at[e][1]], x = p.reduce((s, z) => s + z[0], 0) / p.length, y = p.reduce((s, z) => s + z[1], 0) / p.length; bits.push({ p, x: k === 3 ? lerp(hx, x, 0.7) : x, y: k === 3 ? lerp(hy, y, 0.7) : y, k, v: 0.6 + roll() * 0.8, spin: (roll() - 0.5) * 5, tip: roll() * TAU }); }
      return { t: type.start, type, f, up: up ? (roll() < 0.5 ? -1 : 1) : 0, bed, ink: inkOn(way, bed), under: legible(bed === way.a ? way.b : way.a, bed, "#000000", 0.14), hx, hy, at, bits, tilt: (roll() - 0.5) * 0.12, enter: roll.pick(env.mood.hits.filter((x) => x !== "drift").concat("punch")), pane: null };
    });
    const paint = (g, it, t, live) => {
      over(g); g.fillStyle = it.bed; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2); if (live) env.encore?.(g, "wall", it.bed); g.fillStyle = it.under; g.globalAlpha = 0.22; g.beginPath(); for (const k of [0.1, 0.52, 0.66]) { g.moveTo(W * k, -H * 0.1); g.lineTo(W * (k + 0.13), -H * 0.1); g.lineTo(W * (k - 0.14), H * 1.1); g.lineTo(W * (k - 0.27), H * 1.1); g.closePath(); } g.fill(); g.globalAlpha = 1;
      const u = Math.max(0, t - it.t), z = 1 + Math.min(0.07, u * 0.04) + 0.008 * Math.sin(u * 2.4); g.save(); g.translate(W / 2, H / 2 + Math.sin(u * 1.7) * m * 0.008); g.rotate(it.tilt * (1 - u * 0.2) * (it.up ? 0.5 : 1) + (it.up * Math.PI) / 2); g.scale(z, z); g.fillStyle = it.under; g.save(); g.translate(m * 0.012, m * 0.016); draw(g, it.f.cut, it.f.w, it.f.h, t, it.enter); g.restore(); g.fillStyle = it.ink; draw(g, it.f.cut, it.f.w, it.f.h, t, it.enter, { landed: true }); g.restore();
    };
    const cracks = (g, it, p, size = 1) => { if (p <= 0) return; g.lineJoin = "round"; for (const [c, w, d] of [["rgba(0,0,0,.3)", 3, 1.6], ["rgba(255,255,255,.75)", 1.5, 0]]) { g.strokeStyle = c; g.lineWidth = Math.max(1, m * 0.0016 * w * size); g.beginPath(); it.at.forEach((arm, a) => { const long = clamp(p * (1.15 - (a % 3) * 0.18)) * 3.6; arm.forEach(([x, y], k) => { if (!k) g.moveTo(x + d, y + d); else if (k <= long) g.lineTo(x + d, y + d); else if (k - 1 < long) { const [ox, oy] = arm[k - 1], e = long - k + 1; g.lineTo(ox + (x - ox) * e + d, oy + (y - oy) * e + d); } }); const nx = it.at[(a + 1) % it.at.length]; for (const k of [1, 2]) if (long > k + 0.6 && (a + k) % 3) { g.moveTo(arm[k][0] + d, arm[k][1] + d); g.lineTo(nx[k][0] + d, nx[k][1] + d); } }); g.stroke(); } };
    return (g, t) => {
      const LEAD = 0.13, i = nowAt(items, t, LEAD), it = items[i], u = t - it.t; g.save(); paint(g, it, t, true);
      const next = items[i + 1]; // held words feel it coming
      if (next) cracks(g, it, clamp((t - next.t + 0.62) / 0.5) * 0.55); g.restore();
      const old = items[i - 1], v = u + LEAD; if (!old || v > 0.95) return;
      if (!old.pane) { old.pane = board(W * q, H * q); const z = old.pane.getContext("2d"); z.scale(q, q); paint(z, old, it.t - LEAD); cracks(z, old, 1); }
      // It gives way from the middle, and the big outer pieces go last.
      for (const b of old.bits) {
        const w = Math.max(0, v - b.k * 0.035), e = w / 0.95, dx = b.x - old.hx, dy = b.y - old.hy, d = Math.hypot(dx, dy) || 1, push = far * 0.55 * b.v * out(e * 1.3) * (0.35 + 0.65 * (1 - Math.min(1, d / far))), x = b.x + (dx / d) * push, y = b.y + (dy / d) * push + H * 1.5 * w * w, s = 1 + 0.9 * e * b.v; if (y > H * 1.6) continue;
        g.save(); g.translate(x, y); g.rotate(b.spin * w); g.scale(s * Math.max(0.12, Math.abs(Math.cos(b.spin * w * 1.4))), s); g.beginPath(); b.p.forEach(([px, py]) => g.lineTo(px - b.x, py - b.y)); g.closePath(); g.save(); g.clip(); g.drawImage(old.pane, -b.x, -b.y, W, H); const shine = 0.5 * Math.max(0, Math.sin(b.tip + w * 9)); if (w > 0) { g.globalAlpha = shine * 0.42 * Math.min(1, w * 5); g.fillStyle = "#ffffff"; g.fillRect(-W, -H, W * 2, H * 2); } g.restore(); g.globalAlpha = 0.55; g.strokeStyle = "#ffffff"; g.lineWidth = 1.2; g.stroke(); g.restore();
      }
    };
  }

  const odds = {
    swarm: ({ n, len }) => (len > 0.9 && n <= 14 ? 1.7 : 0),
    kaleido: ({ n, len }) => (len > 1.2 && n <= 10 ? 1.3 : 0),
    melt: ({ n, len, held }) => (len < 1 ? 0 : held > 0.8 ? 2.4 : n <= 10 ? 1.3 : 0),
    shatter: ({ n, len }) => (n >= 2 && len / n > 0.2 && n <= 12 ? 1.6 : 0),
  };
  return { scenes: { swarm, kaleido, melt, shatter }, odds, busy: ["kaleido", "shatter"] };
});
