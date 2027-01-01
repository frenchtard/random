// Places that remember who has been there. Nothing in here ever writes an old word again: what stays is where it was.
"use strict";
Show.share(({ meant, screen, clamp, lerp, out, inOut, TAU, dice, fit, setType, draw, gather, bites, face, blend, spring, over, flood, light, board, legible, glow, lamp, rgb, lag }) => {
  const veil = (hex, a) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };
  const inksOf = (way) => [way.a, way.b, way.hero, way.ground], palest = (way) => inksOf(way).reduce((x, c) => (light(c) > light(x) ? c : x)), darkest = (way) => inksOf(way).reduce((x, c) => (light(c) < light(x) ? c : x));
  const nightOf = (way, dark) => { let c = blend(darkest(way), "#07070d", dark); for (let k = 0; light(c) > 0.1 && k < 9; k++) c = blend(c, "#04040a", 0.35); return c; };
  // Lights that are off are no use, so the dark inks are left out.
  const lampsOf = (way) => { const lit = [way.a, way.b, way.hero, way.ground].filter((c) => light(c) > 0.22); return (lit.length ? lit : [palest(way)]).map((c) => legible(c, "#000000", "#ffffff", 0.42)); };

  /* ---------- Rain on a bus window ---------- */

  /** The rows of a line and where they go. The same words with the same dice always end up in the same place. */
  function seats(env, words) {
    const { W, H } = env, tall = H > W, sets = gather(words, Math.min(tall ? 4 : 2, Math.max(bites(words, 9), Math.ceil(words.length / 3))), 1), high = (H * (tall ? 0.74 : 0.84)) / sets.length;
    const rows = sets.map((b, i) => { const type = setType(b, face(env, i), false), f = fit(type, W * (tall ? 0.8 : 0.76), Math.min(high * 0.72, H * (tall ? 0.36 : 0.52)), tall ? 2.2 : 1.25); return { type, f, w: f.w, h: f.h }; });
    const gap = Math.min(H * 0.1, high * 0.3), all = rows.reduce((a, r) => a + r.h, 0) + gap * (rows.length - 1); let y = (H - all) * (0.5 + (tall ? 0 : 0.12 * (env.lean ? 1 : -1) * (rows.length < 2)));
    rows.forEach((r, i) => { r.y = y + r.h / 2; y += r.h + gap; r.x = W / 2 + ((i + env.lean) % 2 ? 1 : -1) * (W * 0.45 - r.w / 2) * 0.5 * (rows.length > 1 || !tall); });
    for (const r of rows) {
      const { cut } = r.f, k = r.w / cut.w, at = (x) => r.x + (x + cut.l - cut.w / 2) * k;
      r.marks = cut.parts.map((p) => ({ t: p.t, x0: at(p.x), x1: at(p.x + p.w) })).sort((a, b) => a.t - b.t);
      r.x0 = Math.min(...r.marks.map((m) => m.x0)); r.x1 = Math.max(...r.marks.map((m) => m.x1), at(Math.max(...cut.parts.map((p) => p.x + p.w))));
    }
    return rows;
  }
  // One drop of water, lit from below because it turns the street upside down: its body, and the part that catches the light.
  let sprites = null;
  function drops() {
    if (sprites) return sprites;
    const make = (paint) => { const c = document.createElement("canvas"); c.width = c.height = 96; paint(c.getContext("2d")); return c; };
    const body = make((g) => {
      let f = g.createRadialGradient(48, 40, 6, 48, 48, 45); f.addColorStop(0, "rgba(255,255,255,.05)"); f.addColorStop(0.62, "rgba(0,0,0,.16)"); f.addColorStop(0.9, "rgba(0,0,0,.62)"); f.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = f; g.fillRect(0, 0, 96, 96);
      g.fillStyle = "rgba(255,255,255,.92)"; g.beginPath(); g.ellipse(35, 27, 7, 4.5, -0.6, 0, TAU); g.fill();
    });
    const shine = make((g) => { const f = g.createRadialGradient(48, 54, 10, 48, 48, 43); f.addColorStop(0, "rgba(255,255,255,.3)"); f.addColorStop(0.8, "rgba(255,255,255,1)"); f.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = f; g.beginPath(); g.arc(48, 48, 43, 0, TAU); g.fill(); g.globalCompositeOperation = "destination-out"; const d = g.createLinearGradient(0, 24, 0, 74); d.addColorStop(0, "rgba(0,0,0,1)"); d.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = d; g.fillRect(0, 0, 96, 96); });
    return (sprites = { body, shine });
  }
  const dyed = (shape, colour) => { const c = document.createElement("canvas"); c.width = shape.width; c.height = shape.height; const g = c.getContext("2d"); g.drawImage(shape, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height); return c; };
  // A street at night going past a wet window. A sleeve wipes a hole in the wet just ahead of each word, as wide as what has
  // been sung so far. Where earlier lines were wiped the glass never quite mists over again, and a line that comes back finds
  // its own place still open, and wipes it wider.
  function downpour(env, words, { shot = {} } = {}) {
    const { W, H, roll, way } = env, m = Math.min(W, H), F = Math.max(H, screen.h), K = Math.min(1.5, screen.dpr, 1500 / Math.max(W, F)), back = shot.visits || 0, water = drops();
    const night = nightOf(way, 0.55), lamps = lampsOf(way), near = lamps.map((c) => glow(blend(c, "#ffffff", 0.1))), discs = lamps.map((c) => glow(blend(c, "#ffffff", 0.28), true)), tints = lamps.map((c) => dyed(water.shine, c)), ink = legible(light(way.hero) > 0.4 ? way.hero : palest(way), night, "#ffffff", 0.58);
    const shade = glow(blend(night, "#000000", 0.45)), rows = seats(env, words), calm = !(env.mood.knock > 0.45), enter = calm ? "drift" : roll.pick(env.mood.hits), pad = m * 0.045 * (1 + 0.5 * Math.min(2, back));
    const was = (shot.past || []).map((p) => { const r = dice(p.seed), lean = Math.floor(r() * 2); r(); return seats({ ...env, roll: r, lean }, p.words); });
    const street = board(W / 4, F / 4), sg = street.getContext("2d"), spill = board(W / 16, F / 16), pg = spill.getContext("2d"), pane = board(W * K, F * K), z = pane.getContext("2d"), wet = board(W * K, F * K), beads = board(W * K, F * K), caught = board(W * K, F * K), cz = caught.getContext("2d");
    sg.imageSmoothingQuality = "high"; // from the first frame on, so a jump looks the same as playing up to it
    const lights = Array.from({ length: 24 }, (_, i) => ({ x: roll(), y: 0.12 + roll() * 0.6, r: 0.04 + roll() ** 2 * 0.12, c: i % lamps.length, p: roll() * TAU })), fast = Array.from({ length: 4 }, (_, i) => ({ x: roll(), y: 0.15 + roll() * 0.5, c: i % lamps.length }));
    // Thousands of beads, mostly tiny. They're laid once and only what shines in them moves.
    { const a = beads.getContext("2d"), b = wet.getContext("2d"), n = Math.round(Math.min(2600, (W * F) / 190)); a.scale(K, K); b.scale(K, K); for (let i = 0; i < n; i++) { const r = m * (0.0028 + 0.021 * roll() ** 7), x = roll() * W, y = roll() * F, d = r * 2.2, tall = 1 + 0.25 * roll(); a.drawImage(water.body, x - d / 2, y - (d * tall) / 2, d, d * tall); b.drawImage(water.shine, x - d / 2, y - (d * tall) / 2, d, d * tall); } }
    // The ones pushed to the edge of a wipe, fatter for having been pushed.
    const edge = (r, wide) => {
      const w = r.x1 - r.x0 + wide * 2, h = r.h + wide * 2, list = [], put = (x, y, size) => list.push({ x: r.x0 - wide + x, y: r.y - h / 2 + y, r: size, tall: 1 + 0.35 * roll() }), wander = roll() * TAU, wave = (x) => (Math.sin(x * 0.031 + wander) + 0.6 * Math.sin(x * 0.083 + wander * 3)) * m * 0.007;
      for (let x = m * 0.02; x < w - m * 0.02; ) { const big = roll() ** 2.5, size = m * (0.0035 + 0.017 * big); put(x + size, h + wave(x) + size * 0.4 + (roll() - 0.4) * m * 0.016, size); x += size * (1.2 + roll() * 1.6) + (roll() < 0.22 ? m * 0.05 * roll() : 0); }
      for (let x = 0; x < w; x += m * (0.01 + 0.07 * roll())) put(x, wave(x + 90) - m * 0.004, m * (0.003 + 0.005 * roll()));
      for (const side of [0, w]) for (let y = h * 0.12; y < h * 0.95; y += m * (0.01 + 0.05 * roll())) put(side + wave(y + side) * 0.8, y, m * (0.003 + 0.009 * roll() ** 2));
      return list;
    };
    const inside = (b, r, wide) => b.x > r.x0 - wide && b.x < r.x1 + wide && Math.abs(b.y - r.y) < r.h / 2 + wide;
    for (const r of rows) r.edge = edge(r, pad).filter((b) => !rows.some((o) => o !== r && inside(b, o, pad + m * 0.03)));
    // Older ones have had time to settle into the rest.
    { const a = beads.getContext("2d"), b = wet.getContext("2d"); for (const rs of was) for (const r of rs) for (const d of edge(r, m * 0.03)) { if (rows.some((o) => inside(d, o, pad)) || rs.some((o) => o !== r && inside(d, o, m * 0.05))) continue; const s = d.r * 2, h = s * d.tall; a.drawImage(water.body, d.x - s / 2, d.y - h / 2, s, h); b.drawImage(water.shine, d.x - s / 2, d.y - h / 2, s, h); } }
    // Drops too heavy to stay. One of them has waited for the longest note.
    const held = words.reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a)), long = held.end - held.start, from = rows.find((r) => r.marks.some((k) => Math.abs(k.t - held.start) < 0.01)), spot = from && from.marks.find((k) => Math.abs(k.t - held.start) < 0.01);
    const falls = Array.from({ length: 6 }, (_, i) => ({ x: (i + 0.15 + roll() * 0.7) / 6 * W, every: 3.2 + roll() * 4, off: roll(), r: m * (0.011 + 0.008 * roll()), w: roll() * TAU }));
    const heavy = spot && long > 0.7 ? { x: lerp(spot.x0, spot.x1, 0.35 + roll() * 0.3), y: from.y + from.h / 2 + pad, t: held.start + long * 0.45, r: m * 0.026, w: roll() * TAU } : null;
    // It sticks, lets go, sticks again.
    const slide = (u) => u + 0.045 * Math.sin(u * TAU * 3.2) + 0.02 * Math.sin(u * TAU * 7.3), bend = (d, y) => Math.sin(d.w + y * 0.021) * m * 0.008 + Math.sin(d.w * 2 + y * 0.055) * m * 0.004;
    const track = (c, d, y0, y1) => { c.lineWidth = d.r * 1.25; c.beginPath(); c.moveTo(d.x + bend(d, y0), y0); for (let y = y0 + 14; y < y1; y += 14) c.lineTo(d.x + bend(d, y), y); c.lineTo(d.x + bend(d, y1), y1); c.stroke(); };
    // A soft-edged box with round corners, for as much of the row as has been wiped.
    const hole = (c, x0, x1, y, h, a) => { const w = x1 - x0; if (w <= 0 || h <= 0) return; const r = Math.min(w, h) * 0.3; for (const [more, k] of [[m * 0.016, 0.3], [m * 0.007, 0.5], [0, 1]]) { c.globalAlpha = a * k; c.beginPath(); c.roundRect(x0 - more, y - h / 2 - more, w + more * 2, h + more * 2, r + more); c.fill(); } c.globalAlpha = 1; };
    const wiped = (r, t) => { const first = r.marks[0], open = out(clamp((t - first.t + 0.2) / 0.3)); let x0 = first.x0, x1 = first.x0; for (const k of r.marks) { const u = out(clamp((t - k.t + 0.16) / 0.26)); x0 = Math.min(x0, lerp(x1, k.x0, u)); x1 = Math.max(x1, lerp(x1, k.x1, u)); } const swell = life(t, r); return { open, x0: x0 - pad - swell, x1: (x1 > r.x1 - 1 ? r.x1 : x1) + pad + swell, h: (r.h + pad * 2) * lerp(0.35, 1, open) + swell * 2 }; };
    const life = (t, r) => m * 0.004 * Math.sin(t * 1.3 + r.y);
    return (g, t, age) => {
      // The street, out of focus, and the light of the words themselves leaking into everything wet.
      sg.setTransform(0.25, 0, 0, 0.25, 0, 0); over(sg); sg.globalAlpha = 1; sg.fillStyle = night; sg.fillRect(0, 0, W, F); sg.globalCompositeOperation = "lighter";
      for (const l of lights) { const X = W * ((((l.x - t * (0.02 + l.r * 0.5)) % 1.3) + 1.3) % 1.3 - 0.15), Y = F * l.y, s = 0.55 + 0.2 * Math.sin(t * 0.7 + l.p); lamp(sg, near[l.c], X, Y, m * l.r * 8, s * 0.5); lamp(sg, discs[l.c], X, Y, m * l.r * 2.6, s); }
      // Street lamps close by go past in a rush.
      for (const l of fast) { const X = W * ((((l.x * 2.6 - t * 0.55) % 2.6) + 2.6) % 2.6 - 0.8); lamp(sg, near[l.c], X, F * l.y, m * 1.5, 0.5); }
      pg.setTransform(1 / 16, 0, 0, 1 / 16, 0, 0); pg.clearRect(0, 0, W, F); pg.fillStyle = ink; for (const r of rows) { pg.save(); pg.translate(r.x, r.y); draw(pg, r.f.cut, r.w, r.h, t, enter, { still: true }); pg.restore(); }
      sg.globalAlpha = 0.5; sg.imageSmoothingQuality = "high"; sg.drawImage(spill, 0, 0, W, F); sg.globalAlpha = 1;

      const zoom = 1.03 + 0.004 * age; g.save(); g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-W / 2, -H / 2);
      flood(g, W, H, night); g.globalAlpha = 0.5; g.imageSmoothingQuality = "high"; g.drawImage(street, 0, 0, W, F); g.globalAlpha = 1;
      env.encore?.(g, "wall", night);
      for (const r of rows) { const a = 0.62 * clamp((t - r.marks[0].t + 0.25) / 0.3); if (a > 0) { g.globalAlpha = a; g.drawImage(shade, r.x - r.w * 0.72, r.y - r.h * 0.95, r.w * 1.44, r.h * 1.9); } } g.globalAlpha = 1;

      // The wet: a film over the glass, then the beads, each with a little upside-down street in it.
      z.setTransform(K, 0, 0, K, 0, 0); z.globalCompositeOperation = "copy"; const film = z.createLinearGradient(0, 0, 0, F), pale = blend(night, blend(lamps[0], "#ffffff", 0.45), 0.36); film.addColorStop(0, veil(pale, 0.6)); film.addColorStop(1, veil(blend(pale, lamps[lamps.length - 1], 0.18), 0.72)); z.fillStyle = film; z.fillRect(0, 0, W, F);
      z.globalCompositeOperation = "source-atop"; z.globalAlpha = 0.5; z.drawImage(street, 0, 0, W, F); z.globalAlpha = 1; over(z); z.drawImage(beads, 0, 0, W, F);
      cz.setTransform(1, 0, 0, 1, 0, 0); cz.globalCompositeOperation = "copy"; cz.drawImage(wet, 0, 0); cz.globalCompositeOperation = "source-in"; cz.setTransform(K, 0, 0, -K, 0, F * K); cz.drawImage(street, 0, 0, W, F);
      z.globalCompositeOperation = "lighter"; z.drawImage(caught, 0, 0, W, F); z.drawImage(caught, 0, 0, W, F);

      // What has been wiped off it.
      z.globalCompositeOperation = "destination-out"; z.fillStyle = z.strokeStyle = "#000"; z.lineCap = z.lineJoin = "round";
      was.forEach((rs, i) => { for (const r of rs) hole(z, r.x0 - m * 0.03, r.x1 + m * 0.03, r.y, r.h + m * 0.06, 0.4 - 0.13 * (was.length - 1 - i)); });
      const now = rows.map((r) => wiped(r, t)); if (back) rows.forEach((r) => hole(z, r.x0 - m * 0.045, r.x1 + m * 0.045, r.y, r.h + m * 0.09, 0.55));
      rows.forEach((r, i) => { if (t > r.marks[0].t - 0.2) hole(z, now[i].x0, now[i].x1, r.y, now[i].h, 1); });
      const heads = falls.map((d) => { const u = (t / d.every + d.off) % 1, y = -m * 0.1 + (F + m * 0.3) * slide(u); z.globalAlpha = 0.8; track(z, d, Math.max(-20, y - F * 0.42), y); return { ...d, y }; });
      if (heavy && t > heavy.t - 0.5) { const u = t - heavy.t, y = heavy.y + (u < 0 ? 0 : (F - heavy.y + m * 0.2) * slide(clamp((u / 2.4) ** 1.5))); z.globalAlpha = 1; if (u > 0) track(z, heavy, heavy.y - m * 0.02, y); heads.push({ ...heavy, y, r: heavy.r * out(clamp((u + 0.5) / 0.5)) }); }
      z.globalAlpha = 1; g.drawImage(pane, 0, 0, W, F);

      // Pushed-up water along the edges, and the drops on their way down.
      const sparkle = (x) => tints[Math.abs(Math.round(x * 7.3)) % tints.length], drop = (x, y, r, tall, a) => { const d = r * 2.3; g.globalAlpha = a; g.drawImage(water.body, x - d / 2, y - (d * tall) / 2, d, d * tall); if (r < m * 0.006) return; g.globalCompositeOperation = "lighter"; g.globalAlpha = a * 0.5; g.drawImage(sparkle(x), x - d / 2, y - (d * tall) / 2, d, d * tall); over(g); };
      rows.forEach((r, i) => { const n = now[i]; if (t < r.marks[0].t - 0.2 && !back) return; for (const b of r.edge) { if (!back && (b.x < n.x0 - m * 0.03 || b.x > n.x1 + m * 0.03)) continue; const y = r.y + (b.y - r.y) * (back ? 1 : n.h / (r.h + pad * 2)); drop(clamp(b.x, back ? -W : n.x0, back ? 2 * W : n.x1), y, b.r, b.tall, 1); } });
      for (const d of heads) if (d.r > 0) drop(d.x + bend(d, d.y), d.y, d.r, 1.45, 1);
      g.globalAlpha = 1;

      // And the words, on dry glass.
      g.fillStyle = ink; for (const r of rows) { g.save(); g.translate(r.x, r.y); draw(g, r.f.cut, r.w, r.h, t, enter, {}); g.restore(); }
      g.restore();
    };
  }

  /* ---------- The crowd ---------- */

  // The word a whole hall would shout: the one held longest, small ones aside.
  const loudest = (words) => { const S = window.Sense, bare = (w) => meant(w).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""), big = words.filter((w) => !w.back && !S.isSmall(meant(w)) && bare(w).length > 1), pool = big.length ? big : words; const w = pool.reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a)); return { text: bare(w), start: w.start, end: w.end }; };
  // An arena seen from the stage, with the lights off. The first time a line is sung, every word gets another block of seats
  // to hold their phones up. They keep them up. So when the line comes back they already know it, and they spell its
  // biggest word themselves.
  function arena(env, words, { shot = {}, tempo } = {}) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), F = Math.max(H, screen.h), back = shot.visits || 0, calm = !(env.mood.knock > 0.45), enter = calm ? "drift" : roll.pick(env.mood.hits), beat = tempo ? tempo.beat : (t) => t * 1.8;
    const night = nightOf(way, 0.6), lamps = lampsOf(way), warm = blend(lamps[0], "#fff0d2", 0.62), ink = legible(light(way.hero) > 0.4 ? way.hero : palest(way), night, "#ffffff", 0.62), key = loudest(words);
    // The line itself is up on the screen over their heads.
    const sets = gather(words, Math.min(tall ? 3 : 2, Math.max(bites(words, 9), Math.ceil(words.length / 4))), 1), top = H * (tall ? 0.07 : 0.05), room = H * (tall ? 0.42 : 0.47), high = room / sets.length;
    const rows = sets.map((b, i) => { const type = setType(b, face(env, i), env.mood.shout > 0.5), f = fit(type, W * 0.88, high * 0.74, tall ? 1.9 : 1.2); return { f, w: f.w, h: f.h, x: W / 2, t: type.start }; }); { const all = rows.reduce((a, r) => a + r.h, 0) + high * 0.2 * (rows.length - 1); let y = top + (room - all) / 2; for (const r of rows) { r.y = y + r.h / 2; y += r.h + high * 0.2; } }
    // Rows of seats, closer together the further up they are, bent round the stage.
    const y0 = H * (tall ? 0.53 : 0.54), y1 = F * 1.02, seats = [], step = m * (tall ? 0.0142 : 0.0165), blocks = tall ? 5 : 9, drifts = [roll() * TAU, roll() * TAU];
    for (let v = 0, y = y0; y < y1; v = (y - y0) / (y1 - y0)) { const s = step * lerp(0.82, 1.25, v), shift = roll(); for (let x = -s * shift; x < W + s; x += s) { const u = x / W - 0.5; const f = u / lerp(0.72, 1.3, v), ragged = f + (roll() - 0.5) * 0.05; seats.push({ f, x: x + (roll() - 0.5) * s * 0.3, y: y + u * u * H * 0.07 * (1 - v * 0.6) + (roll() - 0.5) * s * 0.25, s, v, u, b: clamp(Math.floor((ragged + 0.5) * blocks), 0, blocks - 1), up: v + (roll() - 0.5) * 0.09 > 0.46 ? 1 : 0, thick: 0.5 + 0.3 * Math.sin(x / m * 11 + drifts[0]) + 0.3 * Math.sin((y / m) * 13 + (x / m) * 6 + drifts[1]), r: roll(), q: roll(), word: 0 }); } y += s; }
    // Gangways between the blocks.
    const aisle = (p) => Math.abs((((p.f + 0.5) * blocks) % 1 + 1) % 1 - 0.5) > 0.5 - 0.035 || Math.abs(p.v - 0.46) < 0.01;
    // The word laid over the seats. Whoever sits under a letter is in it. Too long to read in lights: a wave goes round instead.
    const letters = [...key.text].length, spells = back > 0 && letters > 1 && letters <= (tall ? 9 : 15);
    if (spells) {
      const type = setType([{ text: /^[\p{Script=Latin}\p{N}]+$/u.test(key.text) ? [...key.text.toLocaleUpperCase()].join("\u200a") : key.text, start: 0, end: 0.1, space: false }], "any", true), mw = 300, mh = Math.max(20, Math.round((mw * (F - y0)) / W)), mask = board(mw, mh), k = mask.getContext("2d", { willReadFrequently: true }), f = fit(type, mw * (tall ? 0.88 : 0.92), mh * (tall ? 0.74 : 0.8), tall ? 2.4 : 1.6); k.fillStyle = "#fff"; k.translate(mw / 2, mh * (tall ? 0.48 : 0.46)); draw(k, f.cut, f.w, f.h, 1e8, "drift", { still: true, held: 1e7 });
      const d = k.getImageData(0, 0, mw, mh).data, at = (p) => { const u = p.x / W - 0.5, x = Math.round((p.x / W) * mw), y = Math.round(((p.y - u * u * H * 0.07 * (1 - p.v * 0.6) - y0) / (F - y0)) * mh); return x < 0 || y < 0 || x >= mw || y >= mh ? 0 : d[(y * mw + x) * 4 + 3] / 255; };
      for (const p of seats) p.word = at(p) > 0.6 ? 1 : 0;
    }
    const taken = seats.filter((p) => p.word || !aisle(p));
    // Which word gets which block to join in. The big one goes to the middle.
    const order = Array.from({ length: blocks * 2 }, (_, i) => [roll(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), joins = new Map(); words.forEach((w, i) => { for (let k = 0; k < Math.max(1, Math.floor((blocks * 2 * 0.7) / words.length)); k++) { const b = order[(i + k * words.length) % order.length]; if (!joins.has(b)) joins.set(b, w.start); } });
    for (const p of taken) { const b = p.b + p.up * blocks, t = joins.get(b); p.on = t == null ? null : p.q < 0.52 * p.thick ? t + 0.05 + p.r * 0.55 : null; if (p.on == null && p.q > 0.985) p.on = -1e3; p.c = p.r > 0.8 ? 1 + (p.q * 97 | 0) % Math.max(1, lamps.length) : 0; }
    // What nobody's lighting: the backs of all those heads, just about.
    const K = Math.min(1.5, screen.dpr, 1500 / Math.max(W, F)), dark = board(W * K, F * K); { const g = dark.getContext("2d"); g.scale(K, K); const near = blend(night, lamps[0], 0.16), far = blend(night, lamps[lamps.length - 1], 0.07); for (const p of taken) { g.fillStyle = blend(far, near, p.v * (0.6 + 0.4 * p.r)); g.beginPath(); g.ellipse(p.x, p.y + p.s * 0.5, p.s * 0.3, p.s * 0.36, 0, 0, TAU); g.fill(); } const f = g.createLinearGradient(0, y0 - 2, 0, y0 + H * 0.12); f.addColorStop(0, "rgba(0,0,0,1)"); f.addColorStop(1, "rgba(0,0,0,0)"); g.globalCompositeOperation = "destination-out"; g.fillStyle = f; g.fillRect(0, 0, W, y0 + H * 0.12); }
    const haze = lamps.map((c) => glow(c)), halo = board(W / 5, F / 5), hz = halo.getContext("2d"), tones = [warm, ...lamps.map((c) => blend(c, "#ffffff", 0.25))], beams = Array.from({ length: 4 }, (_, i) => ({ x: W * (0.14 + 0.24 * i), c: i % lamps.length, p: roll() * TAU }));
    const LEVELS = 4, bins = tones.map(() => Array.from({ length: LEVELS }, () => []));
    return (g, t, age) => {
      const sung = clamp((t - key.start + 0.08) / 0.4), lets = t - Math.max(key.end, key.start + 0.7), arm = Math.sin(beat(t) * Math.PI);
      flood(g, W, H, night); env.encore?.(g, "wall", night); const zoom = 1.02 + 0.005 * age; g.save(); g.translate(W / 2, H * 0.6); g.scale(zoom, zoom); g.translate(-W / 2, -H * 0.6);
      // The rig, sweeping over them.
      g.globalCompositeOperation = "lighter"; for (const b of beams) { const a = Math.sin(t * 0.5 + b.p) * 0.42, x0 = b.x, x1 = b.x + Math.tan(a) * F * 0.7, wide = m * 0.2, f = g.createLinearGradient(x0, 0, x1, F * 0.95); f.addColorStop(0, veil(lamps[b.c], 0.34)); f.addColorStop(0.55, veil(lamps[b.c], 0.13)); f.addColorStop(1, veil(lamps[b.c], 0)); g.fillStyle = f; g.beginPath(); g.moveTo(x0 - 3, -9); g.lineTo(x0 + 3, -9); g.lineTo(x1 + wide, F); g.lineTo(x1 - wide, F); g.fill(); }
      over(g); g.drawImage(dark, 0, 0, W, F);

      for (const a of bins) for (const b of a) b.length = 0;
      const wave = !spells && t > key.start ? (t - key.start) / 1.5 : -1;
      for (const p of taken) {
        // Those who joined in the first time have had their phones up ever since.
        const since = p.on == null ? -1 : back ? 9 : t - p.on; let a = since > 0 ? 0.5 * out(clamp(since / 0.35)) * (0.8 + 0.2 * Math.sin(t * 1.7 + p.r * 40)) : 0, big = 1, still = 1;
        if (wave >= 0) { const d = (p.u + 0.5) * 0.8 + p.r * 0.05 - wave; if (d < 0 && d > -0.3 && p.q < 0.2 + 0.7 * p.thick) a = Math.max(a, Math.sin((-d / 0.3) * Math.PI) * 0.95); }
        if (spells && sung > 0) {
          // Left to right, as it's sung. Everybody who isn't in it puts theirs down.
          const mine = clamp((t - key.start + 0.1 - (p.u + 0.5) * Math.min(0.5, (key.end - key.start) * 0.45) - p.r * 0.08) / 0.16), rest = clamp((lets - 0.5 - p.r * 1.4) / 0.5);
          a = p.word ? Math.max(a * (1 - mine), mine * lerp(1, 0.55, rest)) : a * (1 - 0.86 * sung * (1 - 0.5 * rest)); if (p.word) { still = 1 - 0.8 * mine; big = 1 + 0.25 * mine; }
        }
        if (a < 0.04) continue;
        const x = p.x + arm * p.s * 0.5 * still * (0.6 + 0.4 * p.r), y = p.y - Math.abs(arm) * p.s * 0.12 * still; bins[Math.min(p.word && sung ? 0 : p.c, tones.length - 1)][Math.min(LEVELS - 1, Math.floor(a * LEVELS))].push(x, y, p.s * 0.27 * big);
      }
      // What they give off, then the lights themselves.
      hz.setTransform(0.2, 0, 0, 0.2, 0, 0); hz.clearRect(0, 0, W, F); hz.globalCompositeOperation = "lighter"; bins.forEach((a, c) => a.forEach((b, l) => { if (!b.length) return; hz.globalAlpha = (0.1 + 0.16 * l) * (spells ? 1 - 0.55 * sung : 1); hz.fillStyle = tones[c]; for (let i = 0; i < b.length; i += 3) hz.fillRect(b[i] - 5, b[i + 1] - 5, 10, 10); }));
      g.globalCompositeOperation = "lighter"; g.imageSmoothingQuality = "high"; g.globalAlpha = 0.55; g.drawImage(halo, 0, 0, W, F); g.globalAlpha = 0.3; g.drawImage(halo, -W * 0.01, -F * 0.012, W * 1.02, F * 1.02); over(g);
      bins.forEach((a, c) => a.forEach((b, l) => { if (!b.length) return; g.globalAlpha = 0.3 + 0.7 * ((l + 1) / LEVELS); g.fillStyle = tones[c]; g.beginPath(); for (let i = 0; i < b.length; i += 3) { g.moveTo(b[i] + b[i + 2], b[i + 1]); g.arc(b[i], b[i + 1], b[i + 2], 0, TAU); } g.fill(); })); g.globalAlpha = 1;

      g.globalCompositeOperation = "lighter"; { const lit = clamp((t - rows[0].t + 0.1) / 0.4); lamp(g, haze[0], W / 2, top + room / 2, Math.max(W, room) * 1.5, 0.2 * lit); } over(g);
      g.fillStyle = ink; for (const r of rows) { g.save(); g.translate(r.x, r.y); draw(g, r.f.cut, r.w, r.h, t, enter, {}); g.restore(); }
      g.restore();
    };
  }

  const slow = (most, least = 0.9) => ({ n, len }) => (n <= most && len > least ? 1.1 : 0);
  // Both are at their best when the line comes back, and the crowd is there for nothing else.
  const wet = slow(12, 1), odds = { downpour: (l) => wet(l) * (l.times > 1 ? 1.6 : 0.9), arena: ({ n, len, latin, times = 1 }) => (n >= 2 && n <= 12 && len > 1.1 ? (latin ? 1 : 0.6) * (times > 1 ? 3.4 : 0.3) : 0) };
  return { scenes: { downpour, arena }, odds, busy: Object.keys(odds), full: true };
});
