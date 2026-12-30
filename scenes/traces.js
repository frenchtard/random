// The scenes that remember. A song's word is cut into paper, wiped into glass or burnt into the dark; every return finds
// the last one still there and goes further, and the last of all breaks through. See traces.js for which word, and when.
"use strict";
Show.share((kit) => {
  const { screen, clamp, lerp, out, inOut, TAU, vivid, dice, fit, setType, draw, blend, over, flood, light, board, legible, glow, lamp, soften, says, rgb, spring } = kit;
  const EVER = 1e9;
  const veil = (hex, a) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };
  const nightOf = (way) => { let c = [way.a, way.b, way.hero, way.ground].reduce((x, y) => (light(y) < light(x) ? y : x)); for (let k = 0; light(c) > 0.17 && k < 9; k++) c = blend(c, "#07060c", 0.3); return c; };
  const colourful = (hex) => { const c = rgb(hex); return Math.max(...c) - Math.min(...c); };
  // A black and white song stays black and white.
  const bold = (hex, l, c) => (colourful(hex) > 26 ? vivid(hex, 0, l, c) : blend(hex, "#ffffff", 0.5));
  const alone_ = (w) => ({ text: w.text, start: w.start, end: w.end, over: w.over, space: false });

  /* ---------- Where it sits ---------- */
  // Always the same place and size, so that it's the same mark whatever has been on in between.
  function seat(W, H, face, word) {
    const tall = H > W, f = fit(setType([word], face, true), W * (tall ? 0.87 : 0.89) * ([...word.text].length > 11 ? 0.9 : 1), H * (tall ? 0.46 : 0.54), 2.4), pad = Math.min(W, H) * 0.06, K = Math.min(1.5, screen.dpr || 1, 1100 / f.w);
    return { f, pad, K, w: f.w + pad * 2, h: f.h + pad * 2, x: W / 2, y: H / 2 };
  }
  // On a phone held upright, anything longer than four letters runs up the screen, where there's room for it to be enormous.
  // Everything's then drawn lying down, W and H changing places, with the strip under the controls to the left of 0.
  const lies = (W, H, text, made) => made !== "glass" && H > W * 1.2 && [...text].length > 4 && !/[^\u0000-\u024f\u2010-\u2026]/.test(text);
  const stage = (env, text, made) => (lies(env.W, env.H, text, made) ? { ...env, W: env.H, H: env.W, x0: Math.min(0, env.H - (screen.h || env.H)), F: env.W, fall: [-1, 0], turned: true } : { ...env, x0: 0, F: screen.h || env.H, fall: [0, 1] });
  const turn = (g, env) => { if (env.turned) { g.translate(env.H / 2, env.W / 2); g.rotate(-Math.PI / 2); g.translate(-env.W / 2, -env.H / 2); } };
  const canvasOf = (s, paint) => { const c = board(s.w * s.K, s.h * s.K), z = c.getContext("2d"); z.translate(c.width / 2, c.height / 2); z.scale(s.K, s.K); z.fillStyle = z.strokeStyle = "#000"; paint(z); return c; };
  // Its shape, or that shape with the edges drawn in.
  const maskOf = (s, inset = 0) => canvasOf(s, (z) => { draw(z, s.f.cut, s.f.w, s.f.h, EVER, "slam", { still: true }); if (inset) { z.globalCompositeOperation = "destination-out"; draw(z, s.f.cut, s.f.w, s.f.h, EVER, "slam", { stroke: inset, still: true }); } });
  const dyedAs = (mask, colour) => { const c = board(mask.width, mask.height), z = c.getContext("2d"); z.drawImage(mask, 0, 0); z.globalCompositeOperation = "source-in"; z.fillStyle = colour; z.fillRect(0, 0, c.width, c.height); return c; };
  const around = (mask, colour) => { const c = board(mask.width, mask.height), z = c.getContext("2d"); z.fillStyle = colour; z.fillRect(0, 0, c.width, c.height); z.globalCompositeOperation = "destination-out"; z.drawImage(mask, 0, 0); return c; };
  const put = (g, pic, s, dx = 0, dy = 0, z = 1) => g.drawImage(pic, s.x + dx - (s.w * z) / 2, s.y + dy - (s.h * z) / 2, s.w * z, s.h * z);

  // The roomiest spot inside the letters, to go in by: { x, y, r } from the middle, in px. Drawn afresh and small, on a
  // board that's only for reading: a picture fetched back from the graphics card can differ by a hair each time, and then so does the door.
  function doorOf(s) {
    const n = 150, m = Math.max(8, Math.round((n * s.h) / s.w)), c = document.createElement("canvas"); c.width = n; c.height = m; const z = c.getContext("2d", { willReadFrequently: true }); z.translate(n / 2, m / 2); z.scale(n / s.w, n / s.w); z.fillStyle = "#000"; draw(z, s.f.cut, s.f.w, s.f.h, EVER, "slam", { still: true });
    const px = z.getImageData(0, 0, n, m).data, solid = (x, y) => x >= 0 && y >= 0 && x < n && y < m && px[(y * n + x) * 4 + 3] > 140; let best = { r: 0, x: n / 2, y: m / 2, v: -1 };
    for (let y = 1; y < m; y++) for (let x = 1; x < n; x++) { if (!solid(x, y)) continue; let r = 1; while (r < 40 && solid(x - r, y) && solid(x + r, y) && solid(x, y - r) && solid(x, y + r)) r++; const v = r - 0.05 * Math.abs(x - n / 2); if (v > best.v) best = { r, x, y, v }; }
    return { x: (best.x / n - 0.5) * s.w, y: (best.y / m - 0.5) * s.h, r: Math.max(2, ((best.r * s.w) / n) * 0.7) };
  }

  /* ---------- The rest of the line ---------- */
  function rowsFor(words, env, y0, y1, up) {
    if (!words.length) return [];
    const { W, H } = env, tall = H > W, chars = words.reduce((n, w) => n + says(w).length + 1, 0), n = Math.min(words.length, Math.max(1, Math.min(tall ? 3 : 2, Math.round(chars / (tall ? 11 : 24))))), sets = Array.from({ length: n }, () => []); let k = 0, so = 0;
    words.forEach((w) => { if (so >= (chars * (k + 1)) / n && k < n - 1) k++; sets[k].push(w); so += says(w).length + 1; });
    const rows = sets.filter((x) => x.length).map((b) => fit(setType(b, env.cast.voice, false), W * 0.86, Math.min(((y1 - y0) / n) * 0.86, H * (tall ? 0.09 : 0.17)), 1.2)), gap = Math.min(H * 0.02, 12), all = rows.reduce((a, f) => a + f.h + gap, -gap);
    let y = up ? y1 - all : y0; return rows.map((f) => { const r = { f, y: y + f.h / 2 }; y += f.h + gap; return r; });
  }
  // `edge`: { colour, a }, a rim of what the words were set on, for when something else comes by behind them.
  const speak = (g, rows, W, t, colour, alpha = 1, edge = null) => { if (alpha <= 0) return; for (const r of rows) { g.save(); g.translate(W / 2, r.y); if (edge && edge.a > 0.01) { g.globalAlpha = alpha * edge.a; g.strokeStyle = edge.colour; draw(g, r.f.cut, r.f.w, r.f.h, t, "rise", { stroke: 44 }); } g.globalAlpha = alpha; g.fillStyle = colour; draw(g, r.f.cut, r.f.w, r.f.h, t, "rise"); g.restore(); } };

  /* ---------- What it's made on ---------- */
  // Each: (env, seat, { n, of, colours, target }) -> { ground, under(g, t, n, p), arrive(g, t, p) }: the mark with `n` goes at it so far.

  const pulp = (() => { let c; return () => { if (c) return c; c = board(280, 280); const z = c.getContext("2d"), roll = dice(5); for (let i = 0; i < 2200; i++) { z.fillStyle = i % 2 ? "rgba(255,255,255,.10)" : "rgba(0,0,0,.09)"; z.save(); z.translate(roll() * 280, roll() * 280); z.rotate(roll() * TAU); z.fillRect(0, 0, 1 + roll() * 6, 0.8); z.restore(); } return c; }; })();

  // Paper, layer under layer, each a new colour. Every return cuts through one more.
  function paper(env, s, { of, target, palette }) {
    const { W, H, way } = env, m = Math.min(W, H), ground = way.ground, dark = light(ground) < 0.5;
    // Whole colours, never a blend of two, each one as far as it can be from the one around it.
    const far = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) / 441; }, inks = [ground];
    for (let i = 1; i < of; i++) { const left = palette.filter((c) => far(c, target) > 0.12 || i < of - 1).map((c) => [c, Math.min(far(c, inks[i - 1]), i === 1 ? Math.abs(light(c) - light(ground)) * 1.6 : 1) + 0.25 * Math.min(0.6, far(c, inks[i - 2] || "#808080")) - 0.12 * inks.filter((x) => x === c).length]).sort((x, y) => y[1] - x[1]); inks.push(left[0][0]); }
    inks.push(target); inks[1] = legible(inks[1], ground, dark ? "#ffffff" : "#0a0810", 0.3);
    const masks = [maskOf(s)], sheets = [], shades = [], door = doorOf(s), stem = door.r / 0.7, inset = (Math.min(stem * 0.5, m * 0.05) / Math.max(2, of)) * 2 / Math.min(s.f.w / s.f.cut.w, s.f.h / s.f.cut.h), sun = glow(blend(ground, "#ffffff", dark ? 0.3 : 0.75)), dusk = glow(blend(ground, "#000000", 0.6)), mask = (k) => (masks[k] ||= maskOf(s, k * inset)), sheet = (k) => (sheets[k] ||= around(mask(k), inks[k])), shade = (k) => (shades[k] ||= soften(around(mask(k), "#000"), 2)[2]), rim = {}, hole = board(s.w * s.K, s.h * s.K), z = hole.getContext("2d"); let grain = null;
    const lip = (k, c) => (rim[k] ||= dyedAs(mask(k), c)), one = { ...s, x: s.w / 2, y: s.h / 2 };
    return {
      ground, on: ground,
      back(g, t) { flood(g, W, H, ground); g.fillStyle = grain ||= g.createPattern(pulp(), "repeat"); g.fillRect(-W * 0.2, -H * 0.2, W * 1.4, H * 2); const a = 0.9 + 0.5 * Math.sin(t * 0.5 + env.phase), big = Math.max(W, H); lamp(g, dusk, W / 2 + Math.cos(a) * W * 0.55, H / 2 + Math.sin(a) * H * 0.8, big * 1.5, 0.5); lamp(g, sun, W / 2 - Math.cos(a) * W * 0.4, H / 2 - Math.sin(a) * H * 0.6, big * 1.4, dark ? 0.55 : 0.8); },
      mark(g, t, n, p = 1) {
        if (n < 1) return; const a = 0.9 + 0.5 * Math.sin(t * 0.5 + env.phase), d = Math.min(m * 0.022, stem * 0.42), dx = Math.cos(a) * d, dy = Math.sin(a) * d, sx = stem * 0.05 * Math.sin(t * 0.62), sy = stem * 0.05 * Math.cos(t * 0.47);
        z.setTransform(s.K, 0, 0, s.K, 0, 0); over(z); z.globalAlpha = 1; z.fillStyle = inks[n]; z.fillRect(0, 0, s.w, s.h);
        for (let k = n - 1; k > 0; k--) { z.globalAlpha = 0.5; put(z, shade(k), one, sx * k + dx * 0.7, sy * k + dy * 0.7); z.globalAlpha = 1; put(z, sheet(k), one, sx * k, sy * k); }
        z.globalAlpha = 0.62; put(z, shade(0), one, dx, dy); z.globalAlpha = 1; z.globalCompositeOperation = "destination-in"; put(z, mask(0), one); over(z);
        // The cut edge catches the light on the far side.
        g.globalAlpha = (dark ? 0.55 : 0.95) * p; put(g, lip(0, blend(ground, "#ffffff", dark ? 0.35 : 0.8)), s, dx * 0.16, dy * 0.16); g.globalAlpha = p; put(g, hole, s); g.globalAlpha = 1;
      },
      // In through the letters, and out into the last colour there is.
      through(g, t, n, q) {
        const whole = door, far = (Math.hypot(W, H) * 0.56) / Math.max(2, stem * 0.45), z = Math.exp(Math.log(far) * q ** 1.5), go = inOut(clamp(q * 1.5));
        g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-(s.x + whole.x) + (s.x + whole.x - W / 2) * (1 - go), -(s.y + whole.y) + (s.y + whole.y - H / 2) * (1 - go)); this.back(g, t); this.mark(g, t, n); g.restore();
        if (q > 0.72) { g.globalAlpha = clamp((q - 0.72) / 0.22); g.fillStyle = target; g.fillRect(-W, -H, W * 3, H * 3); g.globalAlpha = 1; }
      },
    };
  }

  // A misted window at night. Every return clears more of it, and the last time a sleeve does the rest.
  function glass(env, s, { of, target, palette }) {
    const { W, H, way, roll, F, x0, fall } = env, L = W - x0, m = Math.min(W, H), night = nightOf(way), K = Math.min(1.25, screen.dpr || 1, 1300 / Math.max(L, F)), street = board(L / 4, F / 4), sg = street.getContext("2d"), pane = board(L * K, F * K), z = pane.getContext("2d"), wet = board(L * K, F * K), y = wet.getContext("2d");
    const hues = [way.a, way.b, way.hero, target].map((c) => { let x = c; for (let k = 0; light(x) < 0.45 && k < 8; k++) x = blend(x, "#ffffff", 0.18); return x; }), lamps = hues.map((c) => glow(c)), drops = hues.map((c) => glow(blend(c, "#ffffff", 0.25), true)), lights = Array.from({ length: 30 }, (_, i) => [roll(), 0.05 + roll() * 0.9, 0.05 + roll() ** 2 * 0.12, i % 4, roll() * TAU]);
    let mist = blend(light(way.hero) > 0.6 ? way.hero : blend(way.hero, "#ffffff", 0.7), palette.reduce((a, b) => (colourful(b) > colourful(a) ? b : a)), 0.3); for (let k = 0; light(mist) < 0.68 && k < 8; k++) mist = blend(mist, "#ffffff", 0.15); const bead = board(256, 256); { const b = bead.getContext("2d"); for (let i = 0; i < 850; i++) { b.fillStyle = i % 3 ? "rgba(255,255,255,.12)" : veil(night, 0.1); b.beginPath(); b.arc(roll() * 256, roll() * 256, 0.4 + roll() ** 4 * 2.6, 0, TAU); b.fill(); } }
    const mask = maskOf(s), breath = dyedAs(mask, mist), runs = Array.from({ length: 8 + of * 7 }, (_, i) => ({ k: i % of, x: s.x + (roll() - 0.5) * s.f.w * 0.94, y: s.y + (fall[1] ? s.f.h * (0.2 + roll() * 0.28) : (roll() - 0.5) * s.f.h * 0.8), far: (fall[1] ? H : W) * (0.08 + roll() * 0.36), late: roll() * 3, slow: 1.5 + roll() * 3, wide: m * (0.005 + roll() * 0.011), wob: roll() * TAU }));
    let beads = null;
    const world = (g, t, n) => {
      sg.setTransform(0.25, 0, 0, 0.25, 0, 0); over(sg); sg.fillStyle = night; sg.fillRect(0, 0, L, F); sg.globalCompositeOperation = "screen"; const up = 0.36 + 0.2 * Math.min(1.2, n / of);
      for (const [x, yy, r, c, p] of lights) { const X = L * ((((x + t * ((c % 2) - 0.5) * (0.014 + r * 0.14)) % 1.4) + 1.4) % 1.4 - 0.2), Y = F * (yy + 0.012 * Math.cos(t * 0.4 + p)), on = (0.62 + 0.25 * Math.sin(t * 0.8 + p)) * up; lamp(sg, lamps[c], X, Y, m * r * 8, on * 0.8); lamp(sg, drops[c], X, Y, m * r * 2.6, on); }
      over(g); g.drawImage(street, x0, 0, L, F);
    };
    const fogged = (t, n, live, since) => {
      z.setTransform(K, 0, 0, K, -x0 * K, 0); z.globalCompositeOperation = "copy"; const thick = 0.95 - 0.27 * (n / of), f = z.createLinearGradient(x0, 0, W * 0.6, F); f.addColorStop(0, veil(mist, thick)); f.addColorStop(1, veil(blend(mist, way.a, 0.4), thick - 0.1)); z.fillStyle = f; z.fillRect(x0, 0, L, F);
      z.globalCompositeOperation = "source-atop"; z.fillStyle = beads ||= z.createPattern(bead, "repeat"); z.fillRect(x0, 0, L, F); z.globalCompositeOperation = "destination-out"; z.fillStyle = z.strokeStyle = "#000"; z.lineCap = "round";
      if (n) put(z, mask, s); if (live) live(z);
      for (const d of runs) { if (d.k >= n || d.y < s.y) continue; const u = (d.k === n - 1 ? since : since + 9) - d.late; if (u <= 0) continue; const long = d.far * (1 - Math.exp(-u / d.slow)); z.lineWidth = d.wide; z.beginPath(); z.moveTo(d.x, d.y); const at = (q) => { const sway = Math.sin(d.wob + q * long * 0.03) * d.wide * 0.9; return [d.x + fall[0] * long * q + fall[1] * sway, d.y + fall[1] * long * q + fall[0] * sway]; }; for (let q = 0.2; q <= 1.001; q += 0.2) z.lineTo(...at(q)); z.stroke(); z.beginPath(); z.ellipse(...at(1), d.wide * (fall[1] ? 0.8 : 1.3), d.wide * (fall[1] ? 1.3 : 0.8), 0, 0, TAU); z.fill(); }
    };
    let seen = 1;
    return {
      ground: mist, on: mist,
      back(g, t) { this.t = t; world(g, t, seen); },
      // Wiping is the landing here: the finger goes where the letters do.
      wipes: true,
      mark(g, t, n, p = 1, { live, since = 9 } = {}) { seen = n; fogged(t, n, live, since); g.globalAlpha = 1; g.drawImage(pane, x0, 0, L, F); },
      through(g, t, n, q) {
        seen = n + q; world(g, t, of * (1 + 0.5 * q)); fogged(t, n, null, 6);
        // The sleeve, in four sweeps down the glass. What was clear is all that stays misted.
        const lanes = 4, high = F / lanes, path = (c) => { c.lineCap = c.lineJoin = "round"; c.lineWidth = high * 1.7; c.beginPath(); const at = (u) => { const i = Math.min(lanes - 1, Math.floor(u)), f = inOut(u - i), dir = i % 2 ? 1 - f : f; return [lerp(x0 - W * 0.12, W * 1.12, dir), high * (i + 0.5) + high * 0.2 * Math.sin(f * Math.PI)]; }; const end = q * lanes; c.moveTo(...at(0)); for (let u = 0.06; u < end; u += 0.06) c.lineTo(...at(u)); c.lineTo(...at(Math.min(end, lanes - 0.0001))); c.stroke(); };
        z.globalCompositeOperation = "destination-out"; path(z); g.drawImage(pane, x0, 0, L, F);
        y.setTransform(K, 0, 0, K, -x0 * K, 0); y.globalCompositeOperation = "copy"; put(y, breath, s); y.globalCompositeOperation = "destination-in"; y.strokeStyle = "#000"; path(y); g.globalAlpha = 0.94; g.drawImage(wet, x0, 0, L, F); g.globalAlpha = 1;
      },
      after: "#ffffff", night,
    };
  }

  // Written with light in a dark room. Each return is a fresh exposure, and the ones before it step back to make room.
  function lamplight(env, s, { of, target }) {
    const { W, H, way } = env, m = Math.min(W, H), night = nightOf(way), bright = (c) => { let x = c; for (let k = 0; light(x) < 0.62 && k < 10; k++) x = blend(x, "#ffffff", 0.14); return x; }, inks = [way.a, way.hero, way.b].map((c) => (colourful(c) > 26 ? bold(c, 0.74, 0.2) : bright(c))), mask = maskOf(s), haze = soften(mask, 4), film = {}, tone = (i, l) => (film[`${i % 3}/${l}`] ||= dyedAs(haze[l], inks[i % 3])), edge = canvasOf(s, (z) => { draw(z, s.f.cut, s.f.w, s.f.h, EVER, "slam", { stroke: 9, still: true }); z.globalCompositeOperation = "destination-out"; draw(z, s.f.cut, s.f.w, s.f.h, EVER, "slam", { still: true }); }), lines = inks.map((c) => dyedAs(edge, blend(c, "#ffffff", 0.12))), room = inks.map((c) => glow(c));
    // `d` steps out from the front, which can be part of one: each is a size bigger, until they run off the edges.
    const ghost = (g, t, i, d, a) => { if (d < 0.02 || a <= 0.01) return; const z = 1.27 ** d * (1 + 0.012 * Math.sin(t * 0.9 - d)), x = Math.sin(t * 0.45 + i) * m * 0.012 * d, y = Math.cos(t * 0.38 + i) * m * 0.01 * d; g.globalAlpha = a * 0.5; put(g, tone(i, 3), s, x, y, z); g.globalAlpha = a; put(g, lines[i % 3], s, x, y, z); };
    const at = (g, t, n, step, a = 1, pull = 0) => { g.globalCompositeOperation = "screen"; for (let i = 0; i < n - 1; i++) { const d = (n - 1 - i - 1 + step) * (1 - pull); ghost(g, t, i, d, a * Math.max(0.16, 0.62 - 0.13 * d) * (0.9 + 0.1 * Math.sin(t * 1.7 + i * 2)) * (1 - 0.6 * pull)); } };
    const front = (g, t, n, a) => { if (a <= 0) return; const i = n - 1, hum = 0.94 + 0.06 * Math.sin(t * 2.3); g.globalCompositeOperation = "screen"; g.globalAlpha = 0.6 * a * hum; for (const k of [1.05, 1.0]) put(g, tone(i, 4), s, 0, 0, k); g.globalAlpha = a; put(g, tone(i, 2), s, 0, 0, 1.01); over(g); g.globalAlpha = a; put(g, (film[`c${i % 3}`] ||= dyedAs(mask, blend(inks[i % 3], "#ffffff", 0.72))), s); g.globalAlpha = 1; };
    return {
      ground: night, on: night, steps: true,
      back(g, t, n = 1) { flood(g, W, H, night); g.globalCompositeOperation = "screen"; lamp(g, room[1], W * (0.5 + 0.2 * Math.sin(t * 0.3)), H * 0.42, Math.max(W, H) * 1.3, 0.1 + 0.16 * (n / of)); lamp(g, room[2], W * 0.5, H * 1.04, Math.max(W, H) * 0.9, 0.08 + 0.12 * (n / of)); over(g); },
      mark(g, t, n, p = 1, { step = 1 } = {}) { if (n < 1) return; at(g, t, n, step); front(g, t, n, p); over(g); g.globalAlpha = 1; },
      // Just before: everything so far has moved back a place, and the front is empty.
      waiting(g, t, n, step) { at(g, t, n + 1, step); over(g); g.globalAlpha = 1; if (step < 1 && n > 0) front(g, t, n, 1 - step); },
      through(g, t, n, q) {
        this.back(g, t, of); const pull = inOut(clamp(q * 2)); at(g, t, n, 1, 1, pull); front(g, t, n, 1);
        // All of them at once, and it's more light than the room can hold.
        const r = clamp((q - 0.3) / 0.7); g.globalCompositeOperation = "screen"; for (let i = 0; i < 9; i++) { g.globalAlpha = 0.34 * Math.sin(Math.min(1, r * 1.4) * Math.PI * 0.5) * (1 - i / 9); put(g, tone(n - 1 + (i % 2), 3), s, 0, 0, 1 + r * r * i * 0.34 + i * 0.03 * r); } over(g);
        if (q > 0.6) { g.globalAlpha = inOut((q - 0.6) / 0.4); g.fillStyle = target; g.fillRect(-W, -H, W * 3, H * 3); } g.globalAlpha = 1;
      },
    };
  }
  const MADE = { paper, glass, light: lamplight };

  // The far side: the word whole at last, and its outline ringing out from it to the edges and past them.
  function beyond(env, s, target, colour) {
    const { W, H, way } = env, m = Math.min(W, H), dark = light(target) < 0.5, edge = canvasOf(s, (z) => { draw(z, s.f.cut, s.f.w, s.f.h, EVER, "slam", { stroke: 12, still: true }); z.globalCompositeOperation = "destination-out"; draw(z, s.f.cut, s.f.w, s.f.h, EVER, "slam", { still: true }); }), rings = [way.a, way.ground, way.b].map((c) => dyedAs(edge, legible(c, target, dark ? "#ffffff" : "#0a0810", 0.12))), solid = dyedAs(maskOf(s), colour), sun = glow(blend(target, "#ffffff", dark ? 0.22 : 0.8));
    return (g, t, age, p) => {
      g.save(); g.globalAlpha = p; g.fillStyle = target; g.fillRect(-W, -H, W * 3, H * 3); g.globalAlpha = 1; lamp(g, sun, W / 2, H / 2, Math.max(W, H) * 1.3, 0.7 * p);
      for (let i = 6; i >= 0; i--) { const d = ((i + age * 0.55) % 7) + 0.15; g.globalAlpha = p * 0.42 * clamp(1.15 - d / 6) * clamp(d * 2) * clamp(age * 1.6 - d * 0.22); if (g.globalAlpha > 0.01) put(g, rings[i % 3], s, 0, 0, 1.24 ** d); }
      const b = clamp(p * 1.2), pop = 1 + 0.16 * (1 - out(clamp(age / 0.5))) + 0.012 * Math.sin(t * 1.4); g.globalAlpha = b; put(g, solid, s, 0, m * 0.004 * Math.sin(t), pop); g.restore();
    };
  }

  /* ---------- A line that leaves its mark ---------- */
  function trace(env, words, { shot, until }) {
    const { story, i, k, of, last } = shot.trace; env = stage(env, words[i].text, story.made); const { W, H, way } = env, calm = !(env.mood.knock > 0.2), word = alone_(words[i]), face = story.face, s = seat(W, H, face, word), stuff = MADE[story.made](env, s, { of, target: story.target || way.a, palette: story.palette }), n = k + 1, half = s.f.h / 2, tall = H > W;
    const above = rowsFor(words.slice(0, i), env, H * 0.04, H / 2 - half - H * 0.055, true), below = rowsFor(words.slice(i + 1), env, H / 2 + half + H * 0.055, H * 0.97, false);
    const quiet = legible(way.hero, stuff.on, light(stuff.on) > 0.5 ? "#08070d" : "#ffffff", 0.5), landed = Math.max(...s.f.cut.parts.map((p) => p.t)) + 0.05, shut = until ?? (shot.next ? shot.next.from : landed + 4);
    // It has to be read before it's gone through.
    const long = calm ? 2 : 1.35, opens = last ? Math.max(landed + 0.25, Math.min(Math.max(word.end, landed + 0.45), shut - long)) : EVER, enter = calm ? "drift" : "slam", stamp = legible(way.hero, stuff.on, light(stuff.on) > 0.5 ? "#08070d" : "#ffffff", 0.5), end = last && !stuff.wipes ? beyond(env, s, story.target || way.a, legible(story.voice || way.hero, story.target || way.a, light(story.target || way.a) > 0.5 ? "#08070d" : "#ffffff", 0.45)) : null, later = legible(story.voice || way.hero, story.target || way.a, light(story.target || way.a) > 0.5 ? "#08070d" : "#ffffff", 0.55);
    return (g, t, age) => {
      const u = t - landed, q = clamp((t - opens) / long), z = q ? 1 : 1.0 + 0.02 * inOut(clamp(age / 5)) + (calm || u < 0 ? 0 : 0.035 * Math.exp(-u / 0.12) * Math.cos(u * 26));
      over(g); turn(g, env); g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
      if (q > 0) { if (q < 1 || !end) stuff.through(g, t, n, q); if (end && q > 0.62) end(g, t, Math.max(0, t - opens - long * 0.62), inOut(clamp((q - 0.62) / 0.34))); }
      else if (stuff.wipes) { stuff.back(g, t); stuff.mark(g, t, u > 0.6 ? n : k, 1, { since: u > 0.6 ? u : 8, live: u > 0.6 ? null : (c) => { c.save(); c.translate(s.x, s.y); draw(c, s.f.cut, s.f.w, s.f.h, t, "drift", { landed: true }); c.restore(); } }); }
      else if (stuff.steps) { stuff.back(g, t, u > 0 ? n : k); const step = inOut(clamp((t - word.start + 0.42) / 0.5)); if (u < 0.12) { stuff.waiting(g, t, k, step); } else stuff.mark(g, t, n, clamp((u - 0.12) / 0.2)); }
      else { stuff.back(g, t); stuff.mark(g, t, u > 0 ? n : k); }
      // The word itself, until the surface has taken it.
      if (!stuff.wipes && q <= 0 && u < 0.6) { const f = stuff.steps ? clamp((u - 0.1) / 0.22) : clamp((u - 0.14) / 0.4), fall = 1 - 0.1 * f * f; g.save(); g.translate(s.x, s.y + (stuff.steps ? 0 : H * 0.03 * f * f)); g.scale(fall, fall); g.globalAlpha = 1 - f; g.fillStyle = stamp; draw(g, s.f.cut, s.f.w, s.f.h, t, enter); g.restore(); }
      g.restore();
      speak(g, above, W, t, quiet, 1 - clamp(q * 3)); speak(g, below, W, t, q > 0.6 ? (stuff.after || later) : quiet, 1, { colour: q > 0.6 ? (stuff.wipes ? stuff.night : story.target || way.a) : stuff.on, a: (stuff.wipes && q <= 0.6 ? 0 : clamp(q * 8)) * clamp((1 - q) * 6) });
    };
  }

  /* ---------- Nobody singing ---------- */
  // Only the mark is left, and whatever light there is moves over it.
  function relic(env, words, { shot, until }) {
    env = stage(env, shot.trace.text, shot.trace.story.made); const { W, H, way } = env, { story, text, k, of, fades } = shot.trace, word = { text, start: -9, end: -8, space: false }, s = seat(W, H, story.face, word), stuff = MADE[story.made](env, s, { of, target: story.target || way.a, palette: story.palette }), n = Math.max(1, k + 1), stamp = legible(way.hero, stuff.on, light(stuff.on) > 0.5 ? "#08070d" : "#ffffff", 0.5), long = Math.max(2, (until || shot.from + 7) - shot.from);
    return (g, t, age) => {
      // The last word somebody sang is still standing there; then it goes, and leaves its shape.
      const f = fades ? inOut(clamp((age - 0.35) / 1.1)) : 1, v = fades ? 1 : inOut(clamp(age / (long * 0.7))), z = lerp(1.75, 1.02, v) + 0.03 * Math.sin(age * 0.35); over(g); turn(g, env); g.save(); g.translate(W / 2, H / 2); g.rotate(0.05 * (1 - v) + 0.012 * Math.sin(age * 0.4)); g.scale(z, z); g.translate(-W / 2 + (W * 0.2 * (1 - v)) * (env.lean ? 1 : -1), -H / 2);
      stuff.back(g, t, n); stuff.mark(g, t, n, fades ? 0.5 + 0.5 * f : 1, { since: age + (fades ? 0 : 5), step: 1 });
      if (f < 1) { g.save(); g.translate(s.x, s.y - H * 0.05 * f); g.scale(1 + 0.05 * f, 1 + 0.05 * f); g.globalAlpha = 1 - f; g.fillStyle = stamp; draw(g, s.f.cut, s.f.w, s.f.h, EVER, "slam", { still: true }); g.restore(); }
      g.restore();
    };
  }

  /* ---------- In between ---------- */
  // The scenes that follow still have the mark in them for a few seconds: a dent, a smear or an afterimage.
  const kept = new Map();
  function linger(g, { W, H, way, story, state, t, jolt }) {
    if (!state.v || state.last || !(state.keep > 0.02 || state.heard > 0.02)) return;
    const env = stage({ W, H }, story.text, story.made); W = env.W; H = env.H;
    const key = `${story.made}/${story.text}/${story.face}/${W}x${H}/${env.turned}/${story.made === "light" ? way.a + way.hero : ""}/${story.ready}`; let pic = kept.get(key);
    if (!pic) {
      if (kept.size > 7) kept.clear();
      const s = seat(W, H, story.face, { text: story.text, start: -9, end: -8, space: false }); s.K = Math.min(s.K, 1); const mask = maskOf(s), c = board(mask.width, mask.height), z = c.getContext("2d"), lit = (colour, dx, dy, a) => { const b = around(mask, colour), f = soften(b, 1); const x = board(c.width, c.height), y = x.getContext("2d"); y.drawImage(f[1], dx, dy, c.width, c.height); y.globalCompositeOperation = "destination-in"; y.drawImage(mask, 0, 0); z.globalAlpha = a; z.drawImage(x, 0, 0); z.globalAlpha = 1; };
      const d = Math.max(1.5, Math.min(W, H) * 0.007 * s.K);
      if (story.made === "paper") { lit("#000000", d, d, 0.75); lit("#ffffff", -d, -d, 0.75); }
      else if (story.made === "glass") { const b = soften(dyedAs(mask, "#ffffff"), 2); z.globalAlpha = 0.3; z.drawImage(b[2], 0, 0, c.width, c.height); z.globalAlpha = 1; lit("#ffffff", -d * 0.5, -d * 0.5, 0.8); }
      else { const e = canvasOf(s, (y) => { draw(y, s.f.cut, s.f.w, s.f.h, EVER, "slam", { stroke: 5, still: true }); }); z.drawImage(soften(dyedAs(e, blend(light(way.a) > 0.4 ? way.a : way.hero, "#ffffff", 0.35)), 2)[1], 0, 0, c.width, c.height); }
      kept.set(key, (pic = { c, s }));
    }
    // Never strong: the word being sung comes first.
    const { c, s } = pic, a = clamp((0.2 + 0.2 * state.v) * state.keep + 0.3 * state.heard, 0, 0.6); g.save(); turn(g, env); g.globalCompositeOperation = story.made === "light" ? "screen" : "source-over"; g.globalAlpha = a;
    const x = Math.sin(t * 0.31) * W * 0.008, y = Math.cos(t * 0.27) * H * 0.006, z = 1 + 0.02 * state.heard; put(g, c, s, x, y, z);
    // A party shouts it back, once above and once below.
    if (story.many && state.heard > 0.02) for (const k of [-1, 1]) { g.globalAlpha = a * 0.8 * Math.min(1, state.heard * 1.4); put(g, c, s, x * -k, y + k * (s.f.h + H * 0.03), z); }
    g.restore();
  }
  if (typeof window !== "undefined") window.Traces.linger = linger;
  // For the other scenes that leave things behind.
  kit.marks = { EVER, veil, nightOf, colourful, bold, seat, canvasOf, maskOf, dyedAs, around, put, rowsFor, speak, pulp, stage, turn };

  return { scenes: { trace, relic }, odds: { trace: () => 0, relic: () => 0 }, busy: ["trace", "relic"], full: true };
});
