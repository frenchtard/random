// Scenes for a monitor: several pictures side by side, sets you travel past, words wider than the screen. They need the room, so phones and tablets never see them.
"use strict";
Show.share(({ screen, clamp, lerp, out, inOut, TAU, EM, fit, setType, draw, print, gather, face, blend, over, flood, light, board, inkOn, legible, glow, lamp, leaves, vivid, rgb }) => {
  const THIN = new Set(["jost", "poiret", "italiana", "garamond", "neon", "pinyon", "vt", "instrument", "yellowtail", "elite", "monoton", "beanie", "gochi", "unica", "limelight", "sancreek", "smokum", "rampart", "glitch", "faster"]);
  const strong = (env, i) => { const f = face(env, i); return THIN.has(f) ? (env.cast.loud.find((x) => !THIN.has(x)) || "any") : f; };
  const quiet = (env) => Boolean(env.mood.soft) || !(env.mood.knock > 0.3);
  const enters = (env, calm) => (calm ? "drift" : env.roll.pick(["slam", "stamp", "punch", "plunge"]));
  const chance = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  const nowAt = (items, t, early = 0) => { let i = 0; while (i < items.length - 1 && t >= items[i + 1].t - early) i++; return i; };
  /** At most `most` groups of words, by joining the quickest neighbours. */
  const few = (words, most, quickest) => { const sets = gather(words, most, quickest).slice(); while (sets.length > most) { let k = 0, short = Infinity; for (let i = 0; i < sets.length - 1; i++) { const d = sets[i + 1][sets[i + 1].length - 1].end - sets[i][0].start; if (d < short) { short = d; k = i; } } sets.splice(k, 2, sets[k].concat(sets[k + 1])); } return sets; };
  /** How long before item `i` the move to it may begin, so that the one before is never cheated of its moment. */
  const lead = (items, i, calm) => (i ? Math.min(calm ? 0.7 : 0.24, Math.max(0.06, (items[i].t - items[i - 1].t) * 0.5)) : calm ? 0.7 : 0.24);
  /** From 0 to 1, there just as the word lands. Loud songs run past it and swing back. */
  const land = (u, T, calm, kick = 0.14) => (u <= -T ? 0 : calm ? inOut((u + T) / (T * 1.35)) : u < 0 ? ((u + T) / T) ** 2.3 : 1 + kick * Math.sin(u * 15) * Math.exp(-u / 0.15));
  /** A value that goes from stop to stop, one for each item. */
  const ride = (items, calm, stops, kick) => (t) => { let v = stops[0]; for (let i = 1; i < items.length; i++) { const T = lead(items, i, calm); if (t <= items[i].t - T) break; v += (stops[i] - stops[i - 1]) * land(t - items[i].t, T, calm, kick); } return v; };
  const hold = (type, t) => (type.held > 0.6 ? out((t - type.end + type.held) / type.held) * clamp((type.held - 0.5) / 0.8) : 0);
  /** The slow push in on whatever is being sung, up to `a`, and `b` more on a long note. It lets go gently when the next word comes. */
  const push = (items, a, b) => { const v = (i, t) => a * out((t - items[i].t) / 2) + b * hold(items[i].type, t) + (i ? v(i - 1, items[i].t) * (1 - inOut((t - items[i].t) / 0.45)) : 0); return (t) => v(nowAt(items, t), t); };
  /** How far item `i` has become the one before: 0 while it's sung, 1 once the next has taken over. */
  const past = (items, i, t, calm) => (i < items.length - 1 ? inOut((t - items[i + 1].t + (calm ? 0.35 : 0.03)) / (calm ? 0.8 : 0.12)) : 0);
  /** Four papers that can stand next to each other, each with an ink that reads on it. */
  const papers = (way) => { const all = [way.ground, way.a, way.hero, way.b].filter((c, i, list) => list.findIndex((x) => x === c) === i); return all.map((c) => ({ bg: c, ink: inkOn(way, c) })).filter((p) => Math.abs(light(p.bg) - light(p.ink)) > 0.28); };
  // A dark room takes its colour from whichever ink isn't yellow: dark yellow is brown.
  const muddy = (c) => { const [r, g, b] = rgb(c); return r > b * 1.35 && g > b * 1.15; };
  const dusk = (way, l = 0.21) => vivid([way.ground, way.b, way.a, way.hero].find((c) => !muddy(c)) || "#808080", 290, l, 0.085);

  /* ---------- Triptych ---------- */
  // The screen is a row of tall panels, each its own paper. Whoever is singing shoves the others aside; they turn and stand on end.
  function triptych(env, words) {
    const { W, H, way, lean } = env, calm = quiet(env), sets = few(words, 5, 0.32), n = sets.length, sheets = papers(way), OPEN = n < 3 ? 2.6 : 3.6, slant = H * 0.1 * (lean ? 1 : -1);
    const wide = W * (OPEN / (OPEN + (n - 1) * 0.8));
    const items = sets.map((b, i) => { const type = setType(b, strong(env, i), true); return { type, t: type.start, f: fit(type, wide * 0.74, H * 0.68, 2.1), up: fit(type, H * 0.8, (W - wide) / Math.max(1, n - 1) * 0.5, 1.6), sheet: sheets[(i + lean) % sheets.length], enter: enters(env, calm) }; });
    const open = (i, t) => { let v = i === 0 ? 1 : 0; for (const k of [i, i + 1]) if (k > 0 && k < n) v += (k === i ? 1 : -1) * land(t - items[k].t, lead(items, k, calm), calm, 0.1); return v; };
    return (g, t) => {
      flood(g, W, H, way.ground); const q = items.map((_, i) => open(i, t));
      // Nobody stands quite still: they lean on each other.
      const share = q.map((v, i) => Math.max(0.12, lerp(0.8, OPEN, v) + 0.05 * Math.sin(t * 1.1 + i * 2.1))), all = share.reduce((a, b) => a + b, 0), swing = slant * (0.7 + 0.3 * Math.sin(t * 0.7));
      let x = 0;
      items.forEach((o, i) => {
        const w = (share[i] / all) * W, x0 = i ? x : -W * 0.1, x1 = i === n - 1 ? W * 1.1 : x + w, mid = x + w / 2; x += w;
        g.save(); g.beginPath(); g.moveTo(x0 + (i ? swing : 0), -H * 0.1); g.lineTo(x1 + (i < n - 1 ? swing : 0), -H * 0.1); g.lineTo(x1 - (i < n - 1 ? swing : 0), H * 1.1); g.lineTo(x0 - (i ? swing : 0), H * 1.1); g.closePath(); g.fillStyle = o.sheet.bg; g.fill(); g.clip();
        env.encore?.(g, "tile", o.sheet.bg);
        if (t > o.t - 0.4) {
          const v = clamp(t < o.t ? 1 : q[i]), turn = (1 - v) * ((Math.PI / 2) * (i % 2 ? 1 : -1) + Math.atan((2 * swing) / (1.2 * H)) * (i ? 1 : 0.5)), swell = 1 + 0.07 * hold(o.type, t) + 0.025 * out((t - o.t) / 2.5);
          g.translate(mid, H / 2); g.rotate(turn); g.scale(swell, swell); g.fillStyle = o.sheet.ink;
          draw(g, o.f.cut, lerp(o.up.w, o.f.w, v), lerp(o.up.h, o.f.h, v), t, o.enter);
        }
        g.restore();
      });
    };
  }

  /* ---------- Close-up ---------- */
  // Words wider than the screen, on a strip of coloured film. The camera goes along with the voice, then steps back to show the lot.
  function closeup(env, words, { shot }) {
    const { W, H, way, lean } = env, calm = quiet(env), sets = few(words, 7, 0.34), sheets = papers(way), HIGH = H * 0.78; let x = 0;
    const items = sets.map((b, i) => {
      const type = setType(b, strong(env, i), true), long = type.end - type.start, most = W * (long < 0.7 ? 0.86 : clamp(0.86 + (long - 0.7) * 0.9, 0.86, 1.9));
      const f = fit(type, most, HIGH, 1.5), room = Math.max(f.w + W * 0.14, W * 0.42), o = { type, t: type.start, f, x0: x, x1: x + room, sheet: sheets[(i + lean) % sheets.length], enter: enters(env, calm) }; x += room;
      // A word that doesn't fit is followed from its first letter to its last.
      const over_ = Math.max(0, f.w - W * 0.84) / 2; o.from = (o.x0 + o.x1) / 2 - over_; o.to = (o.x0 + o.x1) / 2 + over_; return o;
    });
    const total = x, last = items[items.length - 1], done = last.type.end + 0.1, free = leaves(shot, words) - done, back = free > 0.5 && items.length > 1, K = clamp((W * 0.97) / total, 0.3, 0.6), ROW = H * 1.02, zoom = push(items, 0.02, 0.05);
    const along = (o, t) => lerp(o.from, o.to, inOut((t - o.t) / Math.max(0.35, (o.type.end - o.t) * 0.9)));
    return (g, t) => {
      flood(g, W, H, way.ground); const i = nowAt(items, t), o = items[i], next = items[i + 1];
      let at = along(o, t);
      if (next) { const T = lead(items, i + 1, calm); if (t > next.t - T) at = lerp(at, next.from, land(t - next.t, T, calm)); }
      for (let k = i; k > 0 && t < items[k].t + 0.7; k--) at += (along(items[k - 1], items[k].t) - items[k].from) * (1 - land(t - items[k].t, lead(items, k, calm), calm));
      at += W * 0.012 * Math.sin(t * 0.8);
      const q = back ? inOut((t - done) / Math.min(calm ? 2 : 1.1, free * 0.9)) : 0, z = lerp(1 + zoom(t), K, q), slide = Math.max(0, t - done) * W * 0.05 * q;
      // Stepping back, it turns out to be one of many strips, side by side and running opposite ways.
      g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-at, 0);
      const rows = q ? Math.ceil(H * 0.56 / z / ROW - 0.5) : 0, x0 = at - (W * 0.56) / z, x1 = at + (W * 0.56) / z;
      for (let row = -rows; row <= rows; row++) {
        const shift = row * total * 0.38 + (row % 2 ? -1 : 1) * slide, first = q ? Math.floor((x0 - shift) / total) : 0, final = q ? Math.floor((x1 - shift) / total) : 0;
        for (let lap = first; lap <= final; lap++) items.forEach((p, k) => {
          const dx = lap * total + shift, l = dx + p.x0 - (!q && !k ? W : 0), r = dx + p.x1 + (!q && k === items.length - 1 ? W : 1); if (r < x0 || l > x1) return;
          const top = row * ROW - (q ? ROW / 2 : H * 0.62), high = q ? ROW + 1 : H * 1.24;
          g.fillStyle = p.sheet.bg; g.fillRect(l, top, r - l, high);
          env.encore?.(g, "tile", p.sheet.bg, [l, top, r - l, high]);
          if (t < p.t - 0.4) return;
          g.save(); g.translate(dx + (p.x0 + p.x1) / 2, row * ROW); g.fillStyle = p.sheet.ink; draw(g, p.f.cut, p.f.w, p.f.h, t, p.enter); g.restore();
        });
      }
    };
  }

  /* ---------- Sound stage ---------- */
  // A dark stage as wide as the street. Every word is a set standing on it, and gets a spotlight of its own as it's sung.
  function soundstage(env, words, { shot }) {
    const { W, H, way, roll, lean } = env, calm = quiet(env), sets = few(words, 6, 0.36), dark = dusk(way, 0.17), FLOOR = H * 0.8;
    const beams = [way.hero, way.a, way.b].map((c) => vivid(c, 80, 0.8, 0.17)), pools = beams.map((c) => glow(c)); let x = 0;
    const items = sets.map((b, i) => {
      const type = setType(b, strong(env, i), true), deep = i % 3 === 1 ? 0.78 : i % 3 === 2 ? 0.9 : 1, f = fit(type, W * 0.66 * deep, H * 0.6 * deep, 1.8), o = { type, t: type.start, f, c: (i + lean) % 3, foot: FLOOR - (1 - deep) * H * 0.3, hang: (roll() - 0.5) * 0.5, enter: enters(env, calm) };
      x += f.w / 2; o.x = x; x += f.w / 2 + W * 0.055; return o;
    });
    const total = x - W * 0.055, end = leaves(shot, words), done = items[items.length - 1].type.end + 0.1, wideK = Math.min(1, (W * 0.9) / total), back = items.length > 1 && end - done > 0.5;
    const cam = ride(items, calm, items.map((o) => o.x), 0.1), zoom = push(items, 0.035, 0.06);
    const on = (o, t) => { const u = t - o.t + (calm ? 0.35 : 0.03); return u <= 0 ? 0 : calm ? out(u / 0.8) : u < 0.16 ? (Math.floor(u * 26) % 2 ? 0.55 : 1) : 1; };
    return (g, t) => {
      flood(g, W, H, dark); const q = back ? inOut((t - done) / Math.min(calm ? 2.4 : 1.4, (end - done) * 0.9)) : 0, z = lerp(1 + zoom(t), wideK, q), at = lerp(cam(t) + W * 0.01 * Math.sin(t * 0.6), total / 2, q), foot = lerp(FLOOR, H * 0.66, q);
      env.encore?.(g, "stage", dark);
      g.save(); g.translate(W / 2, foot); g.scale(z, z); g.translate(-at, -FLOOR);
      // The floor catches a little of everything.
      const shine = g.createLinearGradient(0, FLOOR - H * 0.16, 0, H * 1.3); shine.addColorStop(0, blend(dark, beams[1], 0.3)); shine.addColorStop(1, dark); g.fillStyle = shine; g.fillRect(at - W * 2, FLOOR - H * 0.16, W * 4, H * 2);
      env.encore?.(g, "floor", dark, [at - W * 2, FLOOR - H * 0.16, W * 4, H * 2]);
      const seen = items.filter((p) => t > p.t - 0.4 && Math.abs(p.x - at) * z < W * 0.5 + p.f.w * z * 0.6);
      g.globalCompositeOperation = "screen";
      for (const p of seen) {
        const v = on(p, t), gone = past(items, items.indexOf(p), t, calm), now = 1 - 0.5 * gone; if (!v) continue; const top = -H * 1.1, sx = p.x + p.hang * W * 0.4 + W * 0.02 * Math.sin(t * 0.5 + p.x), r = p.f.w * 0.58, ray = g.createLinearGradient(sx, top, p.x, p.foot);
        ray.addColorStop(0, blend("#000000", beams[p.c], 0.95 * v * now)); ray.addColorStop(1, blend("#000000", beams[p.c], 0.2 * v * now)); g.fillStyle = ray;
        g.beginPath(); g.moveTo(sx - W * 0.012, top); g.lineTo(sx + W * 0.012, top); g.lineTo(p.x + r, p.foot); g.lineTo(p.x - r, p.foot); g.closePath(); g.fill();
        // Two thin ones from the wings cross over it and keep searching.
        if (gone < 1) for (const side of [-1, 1]) { const bx = p.x + side * W * 0.62, aim = p.x - side * r * (0.35 + 0.3 * Math.sin(t * 0.9 + side)), c = beams[(p.c + 1 + (side > 0)) % 3], thin = g.createLinearGradient(bx, FLOOR - H * 1.1, aim, p.foot); thin.addColorStop(0, blend("#000000", c, 0.7 * v * (1 - gone))); thin.addColorStop(1, blend("#000000", c, 0.1 * v * (1 - gone))); g.fillStyle = thin; g.beginPath(); g.moveTo(bx - W * 0.006, FLOOR - H * 1.1); g.lineTo(bx + W * 0.006, FLOOR - H * 1.1); g.lineTo(aim + r * 0.3, p.foot); g.lineTo(aim - r * 0.3, p.foot); g.closePath(); g.fill(); }
        g.save(); g.translate(p.x, p.foot); g.scale(1, 0.17); lamp(g, pools[p.c], 0, 0, r * 2.9, 0.85 * v * now); g.restore();
      }
      over(g);
      for (const p of seen) {
        const v = on(p, t); if (v <= 0 && !calm) continue; const f = p.f; g.save(); g.translate(p.x, p.foot); g.fillStyle = blend(beams[p.c], "#ffffff", 0.55 * (1 - past(items, items.indexOf(p), t, calm)));
        // Standing on the floor, and in it.
        g.save(); g.scale(1, -0.42); g.translate(0, -f.h / 2 - H * 0.008); g.globalAlpha = 0.2 * v; draw(g, f.cut, f.w, f.h, t, p.enter, { landed: true }); g.restore();
        g.globalAlpha = calm ? v : 1; g.translate(0, -f.h / 2 - H * 0.006); draw(g, f.cut, f.w, f.h, t, p.enter); g.restore();
      }
      g.restore();
    };
  }

  /* ---------- Panorama ---------- */
  // A long slow look along a range of hills. Words come up from behind them like buildings, each at its own distance.
  function panorama(env, words, { shot }) {
    const { W, H, way, roll } = env, calm = quiet(env), sets = few(words, 6, 0.5), pale = light(way.ground) > 0.5, far = way.ground, near = pale ? blend(way.a, "#05030a", 0.45) : blend(way.a, "#05030a", 0.55), LAYERS = 5;
    const hills = Array.from({ length: LAYERS }, (_, i) => { const d = (i + 1) / LAYERS; return { d, ink: blend(blend(far, way.b, 0.22 + 0.3 * d), near, d ** 1.5), y: H * (0.56 + 0.35 * d ** 1.15), a: H * (0.034 + 0.02 * d), p: roll() * 9, move: 0.16 + 0.84 * d ** 1.6 }; });
    const ridge = (o, x) => o.y + o.a * (Math.sin(x / (W * 0.19) + o.p) * 0.6 + Math.sin(x / (W * 0.083) + o.p * 2.3) * 0.28 + Math.sin(x / (W * 0.41) - o.p) * 0.7);
    let along = 0;
    const items = sets.map((b, i) => { const type = setType(b, strong(env, i), true), k = [2, 1, 3][i % 3], f = fit(type, W * (0.58 + 0.05 * k), H * (0.42 + 0.04 * k), 1.8); along += f.w / 2; const o = { type, t: type.start, f, k, x: along }; along += f.w / 2 + W * 0.07; return o; });
    // The words keep their distance from each other; it's the hills that slide past at speeds of their own.
    const go_ = ride(items, calm, items.map((o) => o.x), 0.05), drift = (t) => go_(t) + W * 0.012 * Math.sin(t * 0.5), sun = glow(pale ? "#ffffff" : vivid(muddy(way.a) ? way.b : way.a, 90, 0.6, 0.15)), disc = pale ? blend(far, "#ffffff", 0.7) : vivid(muddy(way.a) ? way.b : way.a, 90, 0.66, 0.14);
    items.forEach((o) => { o.ink = legible(pale ? way.hero : blend(way.hero, "#ffffff", 0.2), blend(far, hills[o.k].ink, 0.5), pale ? "#05030a" : "#ffffff", 0.45); });
    const end = leaves(shot, words);
    return (g, t) => {
      const at = drift(t), go = clamp((t - items[0].t + 1) / Math.max(4, end - items[0].t + 1)); flood(g, W, H, far);
      const sky = g.createLinearGradient(0, 0, 0, H * 0.85); sky.addColorStop(0, blend(far, near, pale ? 0.1 : 0.35)); sky.addColorStop(1, blend(far, way.b, 0.5)); g.fillStyle = sky; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);
      // The sun crosses the whole width while the line lasts.
      const sx = W * lerp(0.14, 0.86, go), sy = H * (0.34 - 0.13 * Math.sin(go * Math.PI)), r = H * 0.2; lamp(g, sun, sx, sy, r * 6.5, pale ? 0.75 : 0.6); g.fillStyle = disc; g.beginPath(); g.arc(sx, sy, r, 0, TAU); g.fill();
      env.encore?.(g, "sky", far);
      hills.forEach((h, k) => {
        for (const o of items) if (o.k === k && t > o.t - 0.9) {
          const x = W / 2 + o.x - at, f = o.f, u = at * h.move, T = calm ? 0.8 : 0.26, up = land(t - o.t, T, calm, 0.16), swell = 1 + 0.08 * hold(o.type, t); if (Math.abs(x - W / 2) > W * 0.55 + f.w / 2) continue;
          // It stands on the slope it has, so no letter is buried deeper than its ankles.
          const l = ridge(h, u + x - f.w * 0.36), m = ridge(h, u + x), e = ridge(h, u + x + f.w * 0.36), a = ridge(h, u + x - f.w * 0.18), c = ridge(h, u + x + f.w * 0.18), lie = (l + m + e) / 3, foot = Math.min(lie, m, (l + e) / 2, a + (e - l) / 4, c - (e - l) / 4), slow = o.type.words[0].over > 0.08;
          g.save(); g.translate(x, foot + H * 0.022); g.rotate(Math.atan((e - l) / (f.w * 0.72))); g.translate(0, (1 - up) * (f.h + H * 0.1)); g.scale(swell, swell); g.translate(0, -f.h / 2); g.fillStyle = o.ink; draw(g, f.cut, f.w, f.h, slow || t >= o.t ? t : o.t, "rise"); g.restore();
        }
        g.fillStyle = h.ink; g.beginPath(); g.moveTo(-W * 0.1, H * 1.2); for (let i = 0; i <= 48; i++) { const x = W * (-0.1 + (1.2 * i) / 48); g.lineTo(x, ridge(h, x + at * h.move)); } g.lineTo(W * 1.1, H * 1.2); g.closePath(); g.fill();
        if (env.encore) { g.save(); g.clip(); env.encore(g, "ridge", h.ink); g.restore(); }
      });
    };
  }

  /* ---------- Split screen ---------- */
  // One word, six cameras, the way car chases used to be cut. With every word the frames change places.
  const PLANS = [ // [x, y, w, h] in twelfths of the screen; the first is where the whole word is
    [[0, 0, 8, 8], [8, 0, 4, 5], [8, 5, 4, 7], [0, 8, 3, 4], [3, 8, 5, 4]], [[4, 3, 8, 9], [0, 0, 4, 7], [0, 7, 4, 5], [4, 0, 5, 3], [9, 0, 3, 3]], [[0, 4, 9, 8], [0, 0, 4, 4], [4, 0, 5, 4], [9, 0, 3, 7], [9, 7, 3, 5]],
    [[3, 0, 9, 8], [0, 0, 3, 5], [0, 5, 3, 7], [3, 8, 6, 4], [9, 8, 3, 4]], [[2, 2, 8, 8], [0, 0, 2, 12], [10, 0, 2, 12], [2, 0, 8, 2], [2, 10, 8, 2]],
  ];
  function splitscreen(env, words) {
    const { W, H, way, lean, seed } = { seed: 1, ...env }, calm = quiet(env), sets = few(words, 8, 0.3), sheets = papers(way), gap = H * 0.009, first = Math.floor(env.roll() * PLANS.length);
    const items = sets.map((b, i) => { const type = setType(b, strong(env, i), true), plan = PLANS[(first + i) % PLANS.length], [, , w, h] = plan[0]; return { type, t: type.start, plan, f: fit(type, (w / 12) * W * 0.78, (h / 12) * H * 0.72, 1.8), enter: enters(env, calm), crops: plan.map((_, k) => ({ x: chance(i * 7 + k, 1) - 0.5, y: chance(i, k * 5 + 2) - 0.5, z: 1.5 + 2.2 * chance(k, i + 3), turn: k % 3 === 2 ? (k % 2 ? 1 : -1) * Math.PI / 2 : 0, slow: 0.5 + chance(i, k) })) }; });
    const spots = [0, 1, 2, 3, 4].map((k) => [0, 1, 2, 3].map((j) => ride(items, calm, items.map((o) => o.plan[k][j]), 0.07)));
    return (g, t) => {
      flood(g, W, H, dusk(way)); const i = nowAt(items, t, calm ? 0.3 : 0);
      /** Panel `k` while item `j` is on. */
      const shown = (j, k, w, h) => {
        const o = items[j], c = o.crops[k], u = t - o.t, sheet = sheets[(k + j + lean) % sheets.length]; g.fillStyle = sheet.bg; g.fillRect(-W, -H, W * 2, H * 2); env.encore?.(g, "tile", sheet.bg); g.fillStyle = sheet.ink;
        if (!k) { const z = 1 + 0.03 * out(u / 2) + 0.09 * hold(o.type, t); g.scale(z, z); draw(g, o.f.cut, o.f.w, o.f.h, t, o.enter); return; }
        // The others are too close to read anything: a shoulder of a letter, a corner, always creeping along.
        const z = Math.max((w / 12) * W / o.f.w, (h / 12) * H / o.f.h) * c.z * (1 + 0.1 * out(u / 1.6)); g.rotate(c.turn); g.scale(z, z); g.translate(-c.x * o.f.w * 0.7 + o.f.w * 0.035 * c.slow * (k % 2 ? u : -u), -c.y * o.f.h * 0.4); draw(g, o.f.cut, o.f.w, o.f.h, t, calm ? "drift" : "punch");
      };
      spots.forEach((s, k) => {
        const [x, y, w, h] = s.map((go) => go(t)), edge = (v, far) => (v < 0.02 ? -far * 0.08 : v), L = edge(x, W), T = edge(y, H), px = (L < 0 ? L : (L / 12) * W + gap / 2), py = (T < 0 ? T : (T / 12) * H + gap / 2), R = x + w > 11.98 ? W * 1.08 : ((x + w) / 12) * W - gap / 2, B = y + h > 11.98 ? H * 1.08 : ((y + h) / 12) * H - gap / 2;
        if (R - px < 2 || B - py < 2) return;
        // Loud songs cut on the word. In quiet ones a new picture is drawn across the old one, panel after panel.
        const q = calm && i ? inOut((t - items[i].t + 0.3 - k * 0.07) / 0.5) : 1;
        for (const j of q < 1 ? [i - 1, i] : [i]) {
          g.save(); g.beginPath(); const over_ = j === i ? q : 1, down = k % 2; g.rect(px, py, (R - px) * (down ? 1 : over_), (B - py) * (down ? over_ : 1)); g.clip();
          g.translate(((x + w / 2) / 12) * W, ((y + h / 2) / 12) * H); shown(j, k, w, h); g.restore();
        }
      });
    };
  }

  /* ---------- Video wall ---------- */
  // Forty screens that turn over in a wave to spell one thing between them. Now and then some of them have ideas of their own.
  function videowall(env, words) {
    const { W, H, way, lean } = env, calm = quiet(env), sets = few(words, 6, 0.4), COLS = 8, ROWS = 5, w = W / COLS, h = H / ROWS, sheets = papers(way), frame = dusk(way), K = Math.min(screen.dpr || 1, 0.8), at = env.phase;
    const items = sets.map((b, i) => { const type = setType(b, strong(env, i), true), sheet = sheets[(i + lean) % sheets.length], odd = sheets[(i + lean + 1) % sheets.length], pad = 0, high = H * 0.8, pic = [sheet, odd].map((s) => print(type, W * 0.87, high, s.ink, pad, K)), from = [chance(i, 3) < 0.5 ? 0 : COLS - 1, Math.floor(chance(i, 9) * ROWS)]; return { type, t: type.start, sheet, odd, pic, from, over: pic[0].wide, high: pic[0].high }; });
    const FAR = Math.hypot(COLS - 1, (ROWS - 1) * 0.7), T = items.map((_, i) => lead(items, i, calm) * 1.15 + 0.06);
    return (g, t) => {
      flood(g, W, H, frame); let i = 0; while (i < items.length - 1 && t >= items[i + 1].t - T[i + 1] + 0.06) i++;
      for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
        const o = items[i], late = (Math.hypot(c - o.from[0], (r - o.from[1]) * 0.7) / FAR) * 0.5, q = clamp(((t - o.t + T[i] - 0.06) / T[i] - late) / 0.5), old = q < 0.5, p = old ? items[i - 1] : o, flip = Math.abs(Math.cos(q * Math.PI));
        const cx = (c + 0.5) * w, cy = (r + 0.5) * h; g.save(); g.translate(cx, cy); g.scale(Math.max(0.01, i || !old ? flip : 1), 1 - 0.06 * Math.sin(q * Math.PI));
        const iw = w - H * 0.008, ih = h - H * 0.008;
        if (!p) { g.fillStyle = blend(frame, way.a, 0.16); g.fillRect(-iw / 2, -ih / 2, iw, ih); env.encore?.(g, "cell", frame, [cx, cy, iw, ih]); g.restore(); continue; }
        // A few show the other colours, a few are zoomed in, and they swap twice a second. The word stays readable: never two neighbours.
        const beat = Math.floor((t - p.t) / 0.5), wild = (old || q >= 1) && t > p.t && (c * 2 + r) % 5 === (beat + Math.floor(at)) % 5 && chance(c + beat * 3, r) < 0.5, s = wild ? p.odd : p.sheet, pic = p.pic[wild ? 1 : 0]; g.fillStyle = s.bg; g.fillRect(-iw / 2, -ih / 2, iw, ih);
        env.encore?.(g, "cell", s.bg, [cx, cy, iw, ih]);
        const swell = 1 + 0.03 * out((t - p.t) / 2.5) + 0.07 * hold(p.type, t), X = (cx - iw / 2 - W / 2) / swell + p.over / 2, Y = (cy - ih / 2 - H / 2) / swell + p.high / 2, sw = iw / swell, sh = ih / swell, x0 = clamp(X, 0, p.over), y0 = clamp(Y, 0, p.high), x1 = clamp(X + sw, 0, p.over), y1 = clamp(Y + sh, 0, p.high), kx = pic.width / p.over, ky = pic.height / p.high;
        if (x1 - x0 > 0.5 && y1 - y0 > 0.5) g.drawImage(pic, x0 * kx, y0 * ky, (x1 - x0) * kx, (y1 - y0) * ky, -iw / 2 + (x0 - X) * swell, -ih / 2 + (y0 - Y) * swell, (x1 - x0) * swell, (y1 - y0) * swell);
        g.restore();
      }
    };
  }

  /* ---------- Surround ---------- */
  // Standing in the middle of a round screen. Words go past at eye level and get enormous at the edges; the bands above and below run the other way.
  function surround(env, words) {
    const { W, H, way, roll } = env, calm = quiet(env), sets = few(words, 8, 0.3), F = W * 0.34, EYE = H * 0.31, sheets = papers(way), rim = dusk(way); let a = 0;
    const items = sets.map((b, i) => { const type = setType(b, strong(env, i), true), f = fit(type, W * 0.86, EYE * 1.6, 1.7), arc = Math.min(1.62, (f.w / F) * 0.8), o = { type, t: type.start, f, arc, a: a + arc / 2, a0: a - 0.1, a1: a + arc + 0.1, sheet: sheets[(i + env.lean) % sheets.length] }; a += arc + 0.2; return o; });
    const cam = ride(items, calm, items.map((o) => o.a), 0.12), LIMIT = 1.12, zoom = push(items, 0.03, 0.05), notches = TAU / 64, tilt = (roll() - 0.5) * 0.05;
    return (g, t) => {
      flood(g, W, H, rim); const look = cam(t) + 0.02 * Math.sin(t * 0.7), z = 1 + zoom(t); g.translate(W / 2, H / 2); g.rotate(tilt * Math.sin(t * 0.4)); g.scale(z, z);
      const px = (b) => Math.tan(b) * F, k = (b) => 1 / Math.cos(b), strip = (b0, b1, y0, y1) => { const x0 = px(b0), x1 = px(b1), p = k(b0), q = k(b1); g.beginPath(); g.moveTo(x0, y0 * p); g.lineTo(x1 + 0.6, y0 * q); g.lineTo(x1 + 0.6, y1 * q); g.lineTo(x0, y1 * p); g.closePath(); g.fill(); };
      env.encore?.(g, "hall", rim);
      // Each word hangs on its own stretch of wall, and the next colour comes round before its word does.
      items.forEach((o, j) => { const a0 = Math.max(-LIMIT, (j ? o.a0 : -9) - look), a1 = Math.min(LIMIT, (j < items.length - 1 ? o.a1 : 99) - look); if (a1 <= a0) return; g.fillStyle = o.sheet.bg; for (let b = a0; b < a1; b += 0.06) strip(b, Math.min(a1, b + 0.06), -EYE, EYE); });
      env.encore?.(g, "wall", rim);
      // Rows of lamps above and below, on rings that turn the other way.
      for (const [side, n] of [[-1, 1.6], [1, -1.3]]) {
        const shift = look * n + t * 0.05 * side; for (let m = Math.floor((-LIMIT + shift) / notches) - 1; m * notches - shift < LIMIT; m++) { g.fillStyle = sheets[((m >> 2) % sheets.length + sheets.length) % sheets.length].bg; if (((m % 4) + 4) % 4 === 3) continue; const b0 = Math.max(-LIMIT, m * notches - shift), b1 = Math.min(LIMIT, b0 + notches * 0.62); if (b1 > b0) strip(b0, b1, EYE * (side < 0 ? -1.34 : 1.12), EYE * (side < 0 ? -1.12 : 1.34)); }
      }
      g.textBaseline = "alphabetic"; g.textAlign = "left";
      items.forEach((o) => {
        const cut = o.f.cut, v = o.f.h / cut.h; if (o.a - look - o.arc / 2 > LIMIT || o.a - look + o.arc / 2 < -LIMIT) return; g.font = cut.font; g.fillStyle = o.sheet.ink;
        for (const part of cut.parts) {
          const list = /[\u0590-\u109f\u1780-\u17ff\u200d]/.test(part.s) ? [part.s] : Array.from(part.s), q = part.k || 1; let run = "";
          list.forEach((c, m) => {
            const x0 = g.measureText(run).width; run += c; const wide = g.measureText(run).width - x0, late = m * 0.014, w = t - part.t - late; if (w < (calm ? -0.25 : -0.1)) return;
            const come = calm ? out((w + 0.25) / 0.7) : w < 0 ? ((w + 0.1) / 0.1) ** 2 : 1 + 0.2 * Math.sin(w * 22) * Math.exp(-w / 0.1), mid = ((part.x + x0 * q + (cut.track || 0) * m * q + (wide * q) / 2 + cut.l) / cut.w - 0.5) * o.arc + o.a - look; if (Math.abs(mid) > LIMIT) return;
            // Each letter flat, but leaning into the curve where it hangs.
            const e = 0.01, sx = ((px(mid + e) - px(mid - e)) / (2 * e)) * (o.arc / cut.w), lean_ = (k(mid + e) - k(mid - e)) / (2 * e) * (o.arc / cut.w), y = (part.y || 0) + cut.a - cut.h / 2;
            g.save(); g.transform(sx, 0, 0, v * k(mid), px(mid), 0); g.transform(1, (lean_ * y) / k(mid) * 0.5, 0, 1, 0, y); g.translate(0, -cut.a * 0.45 * q); g.scale(q * lerp(0.5, 1, Math.min(1.3, come)), q * come); g.translate(0, (cut.a * 0.45)); g.fillText(c, -wide / 2, 0); g.restore();
          });
        }
      });
    };
  }

  const only = (f) => (facts) => (screen.wide && facts.latin ? f(facts) : 0);
  const odds = {
    triptych: only(({ n, len }) => (n >= 2 && n <= 9 && len / n > 0.16 ? 3 : 0)),
    closeup: only(({ n, len, held }) => (n <= 9 && len / n > 0.24 ? (held > 0.9 ? 3.4 : 2.4) : 0)),
    soundstage: only(({ n, len }) => (n >= 2 && len / n > 0.22 ? 3 : 0)),
    panorama: only(({ n, len }) => (n >= 2 && len / n > 0.3 ? 2.6 : 0)),
    splitscreen: only(({ n, len }) => (n >= 2 && len / n > 0.2 ? 2.6 : 0)),
    videowall: only(({ n, len }) => (len / n > 0.3 ? 2.4 : 0)),
    surround: only(({ n, len }) => (n >= 3 && len / n > 0.2 ? 2.6 : 0)),
  };
  return { scenes: { triptych, closeup, soundstage, panorama, splitscreen, videowall, surround }, odds, busy: Object.keys(odds), full: true, wide: true };
});
