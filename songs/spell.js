// "Under Your Spell" by Snow Strippers, in the shades of the "April Mixtape 3" cover: a grey curtain
// with morning behind it, filmed on a phone in the dark. Words are shadows on the cloth, and the light
// breathes with the loop. "Permanent" stains the curtain for good; "I am not" is gone before you've read it.
Show.tailor((kit) => {
  "use strict";
  const { plate, place, clamp, lerp, out, inOut, TAU, dice, setType, fit, draw, joltAt, stack, printRow } = kit;

  // Measured from the cover.
  const HAIR = "#100e0c", UMBER = "#362718", SHADE = "#6e6c66", CLOTH = "#90948e", LIGHT = "#a4a9a5", ROSE = "#74595b", BLUSH = "#a88f90", PLUM = "#4b3436";
  const [DAY, NIGHT, DUSK] = [0, 1, 2];
  const INKS = [
    { ground: SHADE, hero: HAIR, a: ROSE, b: LIGHT, mode: "source-over" },
    { ground: HAIR, hero: LIGHT, a: ROSE, b: UMBER, mode: "source-over" },
    { ground: PLUM, hero: LIGHT, a: HAIR, b: ROSE, mode: "source-over" },
  ];
  const wide = (env) => env.W > env.H * 0.95;
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

  /* ---------- The loop ---------- */

  // How long four beats last and where they fall, worked out from when the lines come in.
  const LOOP = 1.6553;
  let loop = { p: LOOP, at: 0.22 };
  function findLoop(starts) {
    let best = { score: 0, p: LOOP, at: 0.22 };
    for (let k = 0.8; k <= 1.26; k += 0.0002) {
      let x = 0, y = 0; const p = LOOP * k;
      for (const s of starts) { x += Math.cos((TAU * s) / p); y += Math.sin((TAU * s) / p); }
      const score = Math.hypot(x, y) / starts.length;
      if (score > best.score) best = { score, p, at: ((Math.atan2(y, x) / TAU) * p + p) % p };
    }
    return starts.length > 7 && best.score > 0.6 ? best : { p: LOOP, at: 0.22 };
  }
  const beatAt = (t) => ((t - loop.at) / loop.p) * 4;
  const pulse = (t) => { const b = beatAt(t); return Math.exp(-(b - Math.floor(b)) * 3.2); };

  // Somebody's carrying the light about behind the curtain: across and back every eight beats.
  const lamp = (t) => Math.sin(beatAt(t) * Math.PI / 4);

  /* ---------- The curtain ---------- */

  // How far the cloth stands out at `x`, 0 to 1 across. The words bend over the same folds.
  const fold = (x) => 0.42 * Math.sin(x * 41 + 1) + 0.3 * Math.sin(x * 67.3 + 2.2) + 0.2 * Math.sin(x * 23.1 + 0.4) + 0.14 * Math.sin(x * 131 + 5);
  const sway = (x, t) => 0.5 * Math.sin(x * 5 - t * 0.9) + 0.3 * Math.sin(x * 11 + t * 0.63) + 0.2 * Math.sin(x * 2.3 - t * 0.37);
  const CW = 480, CH = 200;
  let cloth = null, noise = null;
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  function weave() {
    if (cloth) return cloth;
    cloth = canvas(CW, CH);
    const g = cloth.getContext("2d"), pic = g.createImageData(CW, CH), ramp = [UMBER, "#514d47", SHADE, CLOTH, LIGHT].map(rgb), roll = dice(31);
    const threads = Array.from({ length: CW }, () => (roll() - 0.5) * 0.05);
    for (let y = 0, i = 0; y < CH; y++) for (let x = 0; x < CW; x++, i += 4) {
      const u = x / CW, v = y / CH, lean = u + (v - 0.5) * 0.012 * Math.sin(u * 9), slope = (fold(lean + 0.004) - fold(lean - 0.004)) * 2.1;
      const lit = clamp(0.8 + 0.2 * fold(lean) + 0.24 * slope + threads[x] - 0.3 * v ** 2.4 - 0.1 * (1 - v) ** 5) * (ramp.length - 1), k = Math.min(ramp.length - 2, Math.floor(lit));
      for (let j = 0; j < 3; j++) pic.data[i + j] = lerp(ramp[k][j], ramp[k + 1][j], lit - k);
      pic.data[i + 3] = 255;
    }
    g.putImageData(pic, 0, 0);
    return cloth;
  }
  // Painted small and scaled up: there was never any detail in it. `light` is how much gets through, `gust` how far the cloth moves.
  let back = null;
  const L0 = 0.08, T0 = 0.06, WIDE = 1.16, HIGH = 1.32; // it reaches past the edges, since the picture shakes
  function curtain(g, env, t, { light = 1, gust = 1 } = {}) {
    const { W, H } = env, tex = weave(), k = 460 / Math.max(W * WIDE, H * HIGH), w = Math.round(W * WIDE * k), h = Math.round(H * HIGH * k), n = 44, sw = CW / n, dw = w / n;
    if (!back) back = canvas(w, h);
    if (back.width !== w || back.height !== h) { back.width = w; back.height = h; }
    const c = back.getContext("2d"); c.globalAlpha = 1; c.imageSmoothingEnabled = true;
    for (let i = 0; i < n; i++) {
      c.setTransform(1, 0, sway(i / n, t) * 0.06 * gust * (W < H ? 0.5 : 1), 1, i * dw, 0);
      c.drawImage(tex, i * sw, 0, Math.min(sw + 2, CW - i * sw), CH, 0, 0, dw * (1 + 2 / sw) + 1, h);
    }
    c.setTransform(k, 0, 0, k, W * L0 * k, H * T0 * k);
    // The window behind it, brighter in the middle and on the beat.
    const R = Math.hypot(W, H) * 0.62, dim = clamp(1 - light * (0.94 + 0.06 * pulse(t))), f = c.createRadialGradient(W * 0.5, H * 0.4, R * 0.1, W * 0.5, H * 0.4, R);
    f.addColorStop(0, `rgba(16,14,12,${dim})`); f.addColorStop(0.55, `rgba(16,14,12,${dim + (1 - dim) * 0.08})`); f.addColorStop(1, `rgba(16,14,12,${dim + (1 - dim) * 0.5})`);
    c.fillStyle = f; c.fillRect(-W, -H, W * 3, H * 3);
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.drawImage(back, -W * L0, -H * T0, W * WIDE, H * HIGH);
  }
  // What a phone makes up when there isn't enough light: green and pink blotches that never sit still.
  let blotches = null, drawn = -1;
  function murk(g, env, t, much = 1) {
    const { W, H } = env;
    if (!noise) {
      noise = [0, 1, 2, 3].map((k) => {
        const c = canvas(72, 72), q = c.getContext("2d"), pic = q.createImageData(72, 72), roll = dice(90 + k);
        for (let i = 0; i < pic.data.length; i += 4) { const hue = roll(), v = roll(); const c3 = hue < 0.36 ? [70, 150, 96] : hue < 0.72 ? [186, 82, 118] : v < 0.5 ? [22, 20, 24] : [205, 210, 205]; for (let j = 0; j < 3; j++) pic.data[i + j] = c3[j]; pic.data[i + 3] = 34 * roll() ** 2; }
        q.putImageData(pic, 0, 0); return c;
      });
      blotches = canvas(128, 128);
    }
    const k = Math.floor(t * 11), s = Math.max(W, H * 1.2);
    if (k !== drawn) { // fine ones and coarse ones, eleven times a second
      const c = blotches.getContext("2d"), roll = dice(k * 131 + 7); drawn = k; c.clearRect(0, 0, 128, 128); c.imageSmoothingEnabled = true;
      c.globalAlpha = 0.62; c.drawImage(noise[((k % 4) + 4) % 4], -38 * roll(), -38 * roll(), 180, 180); c.globalAlpha = 0.45; c.drawImage(noise[(((k + 2) % 4) + 4) % 4], -220 * roll(), -220 * roll(), 360, 360);
    }
    g.save(); g.globalCompositeOperation = "source-over"; g.imageSmoothingEnabled = true; g.globalAlpha = Math.min(1, much); g.drawImage(blotches, -s * 0.06, -s * 0.06, s * 1.15, s * 1.15); g.restore();
  }

  /* ---------- Words ---------- */

  const row = (words, face, x, y, w, h, enter = "slam", shout = false, give = 1.25) => ({ type: setType(words, face, shout), enter, x, y, w, h });
  const settle = (r) => ((r.f = fit(r.type, r.w, r.h, r.give || 1.25)), r);
  const full = (env) => ({ x: env.W * 0.06, y: env.H * 0.09, w: env.W * 0.88, h: env.H * 0.82 });
  const ENTERS = ["slam", "stamp", "slam", "whip"];

  // Shadows. `paint(c)` draws the words on a sheet of their own, which is then laid over the folds.
  // With `blur` they're further from the curtain, so out of focus: drawn tiny, and scaled up.
  let sheet = null, bent = null, soft = null;
  function sized(c, w, h) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const q = c.getContext("2d"); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); q.globalAlpha = 1; return q; }
  function cast(g, env, t, paint, { alpha = 1, blur = 0, gust = 1 } = {}) {
    if (alpha <= 0.01) return;
    const { W, H } = env, far = blur > 0.02, k = (far ? lerp(500, 46, clamp(blur) ** 0.6) : 1000) / Math.max(W, H), w = Math.max(8, Math.round(W * k)), h = Math.max(8, Math.round(H * k));
    if (!sheet) { sheet = canvas(1, 1); bent = canvas(1, 1); soft = canvas(1, 1); }
    const from = far ? soft : sheet, c = sized(from, w, h); c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = HAIR; c.save(); paint(c); c.restore();
    let to = from;
    if (!far) {
      const b = sized(bent, w, h), step = Math.max(4, Math.round(w / 150)), deep = Math.min(w, h) * 0.019; to = bent;
      for (let x0 = 0; x0 < w; x0 += step) {
        const x = ((x0 + step / 2) / w + 0.08) / 1.16, at = Math.max(0, x0 - sway(x, t) * deep * 1.2 * gust), much = Math.min(step, w - x0, w - at);
        if (much > 0) b.drawImage(from, at, 0, much, h, x0, fold(x) * deep, much, h);
      }
    }
    g.save(); g.globalCompositeOperation = "source-over"; g.globalAlpha = alpha; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = far ? "low" : "medium"; g.drawImage(to, 0, 0, W, H); g.restore();
  }
  const set = (c, rows, t, z = 1) => rows.forEach((r) => { c.save(); c.translate(r.x, r.y); c.scale(z, z); draw(c, r.f.cut, r.f.w, r.f.h, t, r.enter); c.restore(); });
  // Seconds since the last word of a line landed.
  const since = (words, t) => (words.length ? Math.max(0, t - words[words.length - 1].start) : 0);
  // Leaving the curtain: the shadow swells, softens and thins while nobody sings.
  const leaving = (words, t, wait = 2.2, over = 2.6) => clamp((since(words, t) - wait) / over);

  const letters = (s) => [...s.toLowerCase().replace(/[^\p{L}\p{N}' ]/gu, "")];
  let ruler = null;
  // A line of type bent round a circle, `turns` copies to fill it.
  function around(g, text, R, size, turn, seen = 1) {
    if (!ruler) ruler = new Map();
    const face = `"bodoni", serif`, key = text;
    if (!ruler.has(key)) { g.save(); g.font = `100px ${face}`; ruler.set(key, letters(text).map((s) => [s, g.measureText(s).width / 100 + 0.05])); g.restore(); }
    const set = ruler.get(key), one = set.reduce((n, [, w]) => n + w, 0) * size, copies = Math.max(1, Math.round((TAU * R) / one)), k = (TAU * R) / (one * copies);
    g.save(); g.font = `${size}px ${face}`; g.textAlign = "center"; g.textBaseline = "alphabetic";
    let a = turn; const total = set.length * copies, limit = Math.ceil(total * seen); let i = 0;
    for (let c = 0; c < copies; c++) for (const [s, w] of set) {
      const half = (w * size * k) / R / 2; a += half;
      if (i++ < limit && s !== " ") { g.save(); g.rotate(a); g.fillText(s, 0, -R); g.restore(); }
      a += half;
    }
    g.restore();
  }

  /* ---------- Photographs ---------- */

  const candle = () => plate("candle", ["#000000", "#000000", PLUM, BLUSH, "#d9d6cf"], { contrast: 1.25 });
  const panda = (way) => plate("panda", way === NIGHT ? [HAIR, UMBER, SHADE, LIGHT] : [HAIR, PLUM, ROSE, "#c9b9b8"], { contrast: 1.2 });
  const moth = () => plate("moth", [HAIR, HAIR, UMBER, SHADE, LIGHT], { contrast: 1.35 });
  const someone = () => plate("backlit", [HAIR, HAIR, "#3b352f", SHADE, LIGHT], { contrast: 1.15 });
  const burn = (g, x, y, h) => { g.save(); g.globalCompositeOperation = "screen"; place(g, candle(), x, y, { h, ay: 1 }); g.restore(); };
  // Candlelight, fluttering.
  function glow(g, x, y, r, t, colour = "168,143,144", much = 0.5) {
    const k = 1 + 0.05 * Math.sin(t * 11) + 0.04 * Math.sin(t * 17.3), f = g.createRadialGradient(x, y, 0, x, y, r * k);
    f.addColorStop(0, `rgba(${colour},${much})`); f.addColorStop(0.35, `rgba(${colour},${much * 0.4})`); f.addColorStop(1, `rgba(${colour},0)`);
    g.fillStyle = f; g.fillRect(x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4);
  }
  // The two halves of a moth, hinged at the body. `open` is 1 with the wings flat.
  function flap(g, x, y, w, turn, open) {
    const p = moth(); if (!p) return;
    const k = w / p.width, h = p.height * k, mid = p.width / 2;
    g.save(); g.translate(x, y); g.rotate(turn); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    for (const s of [0, 1]) { g.save(); g.transform(open, (s ? -1 : 1) * 0.22 * (1 - open), 0, 1, 0, 0); g.drawImage(p, s * mid, 0, mid, p.height, s ? -0.5 : -w / 2, -h / 2, w / 2 + 0.5, h); g.restore(); }
    g.restore();
  }
  const flight = (t, k) => [Math.sin(t * 1.7 + k * 2.1) * 0.6 + Math.sin(t * 4.3 + k) * 0.22, Math.cos(t * 1.3 + k * 1.7) * 0.6 + Math.sin(t * 5.1 + k * 3) * 0.2];

  /* ---------- Scenes ---------- */

  // The line as shadows on the curtain. Each time it comes back it stands a little closer.
  function veil(env, words, { shot }) {
    const { W, H, roll } = env, n = shot.n || 0, tall = !wide(env), last = words.length - 1, kind = last < 2 ? 2 : n % 4;
    let rows;
    if (kind === 1) {
      const lead = words.slice(0, last), end = words.slice(last);
      rows = tall
        ? [...stack(env, lead, { x: W * 0.08, y: H * 0.1, w: W * 0.84, h: H * 0.38 }, { most: 3, quickest: 0.3, enters: ["stamp"] }), row(end, "pirata", W / 2, H * 0.68, W * 0.8, H * 0.36, "slam")]
        : [row(lead, "bodoni", W / 2, H * 0.17, W * 0.8, H * 0.17, "stamp"), row(end, "pirata", W / 2, H * 0.61, W * 0.84, H * 0.66, "slam")];
    } else if (kind === 0 && !tall) rows = [row(words, "bodoni", W / 2, H * 0.5, W * 0.86, H * 0.3, "slam")];
    else rows = stack(env, words, full(env), { most: tall ? 5 : 3, quickest: 0.36, enters: ENTERS });
    rows.forEach((r) => r.f || settle(r));
    const echo = kind === 3 || shot.chorus;
    return (g, t, age) => {
      const j = joltAt(words, t), gone = leaving(words, t), z = 1 + 0.012 * pulse(t) + 0.1 * gone + 0.02 * Math.min(4, age);
      curtain(g, env, t, { light: shot.light || 1, gust: 1 + j * 0.8 });
      const l = lamp(t), low = 1 + (tall ? 0.16 : 0.07) * (0.5 - 0.5 * Math.cos(beatAt(t) * Math.PI / 4)); // the lower the light, the longer the shadows
      const at = (dx, dy, s, far = 1) => (c) => { c.translate(W / 2 + dx + l * far * Math.min(W, H) * 0.022, H / 2 + dy); c.transform(1, 0, l * far * 0.09, low, 0, 0); c.scale(s, s); c.translate(-W / 2, -H / 2); set(c, rows, t); };
      const m = Math.min(W, H);
      // A second and third light throw their own shadows.
      if (echo) { const a = 0.35 * (1 - gone); cast(g, env, t, at(-l * m * 0.12, m * 0.05, z * 1.1, -1.6), { alpha: a, blur: 0.75 }); }
      cast(g, env, t, at(l * m * 0.045, m * 0.012, z * (1.04 + 0.05 * j), 1.7), { alpha: 0.45 * (1 - gone), blur: 0.6 + 0.4 * gone });
      cast(g, env, t, at(0, 0, z), { alpha: 0.93 * (1 - gone) ** 1.5, blur: gone * 0.9 });
      murk(g, env, t);
    };
  }

  // A circle of the words themselves, round a candle. More rings light up on each beat.
  function circle(env, words, { shot, title }) {
    const { W, H } = env, m = Math.min(W, H), tall = !wide(env), text = `${words.length ? words.map((w) => w.sung ?? w.text).join(" ") : title} `, x = W / 2, y = H * 0.5;
    const rows = words.length ? [settle(row(words.slice(-1), "pirata", x, y + m * 0.02, m * (tall ? 0.86 : 0.8), m * 0.34, "slam"))] : [];
    return (g, t, age) => {
      const p = pulse(t), first = words.length ? words[0].start : shot.from, done = words.length ? words[words.length - 1].start : shot.from + 0.8, seen = clamp((t - first + 0.1) / Math.max(0.3, done - first));
      glow(g, x, y - m * 0.1, m * 0.8, t, "116,89,91", 0.62);
      burn(g, x, y + m * 0.56, m * 0.98);
      const open = Math.floor(Math.max(0, beatAt(t) - beatAt(done)));
      for (let i = 0; i < (tall ? 9 : 6); i++) {
        const R = m * (0.33 + i * 0.125 + 0.02 * p * Math.sin(i * 0.9 + 0.6)), at = i ? clamp((beatAt(t) - beatAt(done)) - i + 1) : seen;
        if (at <= 0) continue;
        g.save(); g.translate(x, y); g.globalAlpha = i ? 0.95 - i * (tall ? 0.07 : 0.1) : 1; g.fillStyle = i % 2 ? BLUSH : LIGHT;
        around(g, text, R, m * (0.082 + (tall ? 0.004 : -0.002) * i), (i % 2 ? -1 : 1) * (t * (0.42 - i * 0.03)) + i, i ? 1 : seen);
        g.restore();
      }
      if (rows.length && open < 4) { g.save(); g.globalAlpha = 1 - clamp((beatAt(t) - beatAt(done) - 2) / 2); rows.forEach((r) => printRow(g, env, r, t, LIGHT, PLUM)); g.restore(); }
      murk(g, env, t, 0.7);
    };
  }

  // Waiting: a candle burns down beside the words, and the last of them stretches for as long as it can.
  function waiting(env, words, { shot, until }) {
    const { W, H } = env, tall = !wide(env), side = (shot.n || 0) % 2 ? -1 : 1, last = words.slice(-1), lead = words.slice(0, -1);
    const box = tall ? { x: W * 0.07, y: H * 0.07, w: W * 0.86, h: H * 0.36 } : { x: side > 0 ? W * 0.3 : W * 0.05, y: H * 0.07, w: W * 0.65, h: H * 0.5 };
    const rows = lead.length ? stack(env, lead, box, { most: tall ? 3 : 2, quickest: 0.4, enters: ENTERS }) : [];
    const end = settle(row(last, "any", tall ? W / 2 : box.x + box.w / 2, tall ? H * 0.53 : H * 0.76, tall ? W * 0.86 : box.w, H * (tall ? 0.16 : 0.3), "slam", true));
    const cx = tall ? W * 0.5 : side > 0 ? W * 0.16 : W * 0.86, stop = Math.max(until || 0, last[0].start + 1);
    return (g, t, age) => {
      const u = clamp((t - shot.from) / (stop - shot.from)), h = tall ? H * 0.62 : H * 1.05, top = lerp(0, h * 0.24, u);
      glow(g, cx, (tall ? H * 0.62 : H * 0.28) + top, Math.min(W, H) * 0.85, t, "116,89,91", 0.55 * (1 - 0.5 * u));
      burn(g, cx, (tall ? H * 1.16 : H * 1.12) + top, h);
      rows.forEach((r, i) => { g.save(); g.translate((i % 2 ? -1 : 1) * lamp(t) * W * 0.018, 0); printRow(g, env, r, t, LIGHT, PLUM); g.restore(); });
      // Pulled out for as long as the wait is: sideways past the edge of the picture, or down the length of a phone.
      const pull = 1 + (tall ? 0.3 : 0.9) * inOut(clamp((t - last[0].start - 0.12) / (stop - last[0].start))) ** 1.4;
      const held = tall ? 0 : -side * end.f.w * 0.5, foot = end.f.h * 0.5, along = clamp((t - last[0].start - 0.12) / (stop - last[0].start)); g.save(); g.translate(end.x + held, end.y); if (tall) { g.translate(0, -foot); g.scale(1, 1 + 1.7 * inOut(along) + 0.05 * pulse(t)); g.translate(0, foot); } else g.scale(pull, 1 - 0.18 * (pull - 1)); g.translate(-held, 0); g.fillStyle = BLUSH; draw(g, end.f.cut, end.f.w, end.f.h, t, end.enter); g.restore();
      murk(g, env, t, 0.7);
    };
  }

  // Cut across, and healed not quite straight.
  function scars(env, words, { shot }) {
    const { W, H, roll } = env, tall = !wide(env), rows = stack(env, words, full(env), { most: tall ? 5 : 3, quickest: 0.4, enters: ENTERS });
    const hit = (words.find((w) => /scar/i.test(w.text)) || words[Math.floor(words.length / 2)]).start, n = tall ? 5 : 4, lean = (env.lean ? 1 : -1) * (0.22 + roll() * 0.14);
    const cuts = Array.from({ length: n }, (_, i) => ({ y: ((i + 0.6 + roll() * 0.5) / (n + 0.4)) * H, a: lean * (0.7 + roll() * 0.6), at: hit + i * 0.045 })), slides = Array.from({ length: n + 1 }, (_, i) => (i % 2 ? 1 : -1) * (0.5 + roll() * 0.6));
    const edge = (c, x) => c.y + (x - W / 2) * Math.tan(c.a);
    return (g, t) => {
      const m = Math.min(W, H), j = joltAt(words, t), X0 = -W * 0.3, X1 = W * 1.3;
      for (let i = 0; i <= n; i++) {
        const above = cuts[i - 1], below = cuts[i], open = out(clamp((t - hit) / 0.16)), slip = slides[i] * m * open * (0.05 + 0.045 * Math.sin((beatAt(t) - beatAt(hit)) * Math.PI / 2) * clamp((t - hit) / 0.5));
        g.save(); g.beginPath();
        if (above) { g.moveTo(X0, edge(above, X0)); g.lineTo(X1, edge(above, X1)); } else { g.moveTo(X0, -H); g.lineTo(X1, -H); }
        if (below) { g.lineTo(X1, edge(below, X1)); g.lineTo(X0, edge(below, X0)); } else { g.lineTo(X1, H * 2); g.lineTo(X0, H * 2); }
        g.clip(); g.translate(slip, slip * Math.tan(lean));
        rows.forEach((r) => printRow(g, env, r, t, LIGHT, HAIR));
        g.restore();
      }
      // The marks stay pale after.
      for (const c of cuts) {
        const p = out(clamp((t - c.at + 0.05) / 0.12)); if (p <= 0) continue;
        g.strokeStyle = BLUSH; g.lineWidth = m * (0.006 + 0.012 * j); g.lineCap = "round"; g.globalAlpha = 0.9;
        const a = lean > 0 ? X0 : X1, b = lerp(a, lean > 0 ? X1 : X0, p); g.beginPath(); g.moveTo(a, edge(c, a)); g.lineTo(b, edge(c, b)); g.stroke();
      }
      g.globalAlpha = 1; murk(g, env, t);
    };
  }

  // "Permanent" goes into the cloth, one more every time. "I am not" goes up in smoke.
  const STAINS = 5;
  function stains(c, env, k, fresh, t) {
    const { W, H } = env, tall = !wide(env), word = fresh || [{ text: "permanent", start: -9, end: -8 }], n = tall ? 7 : STAINS, h = H / n;
    for (let i = 0; i <= Math.min(k, n - 1); i++) {
      const mine = i === k || (k >= n && i === n - 1), r = settle(row(mine ? word : word.map((w) => ({ ...w, start: -9, end: -8 })), "any", W / 2, H - h * (i + 0.5), W * 0.97, h * 0.86, "slam", true, 1.6));
      c.save(); c.globalAlpha = 1; c.translate(r.x, r.y); draw(c, r.f.cut, r.f.w, r.f.h, t, "stamp"); c.restore();
    }
  }
  function permanent(env, words, { shot }) {
    const { W, H, roll } = env, at = Math.max(0, words.findIndex((w) => /perman/i.test(w.text))), mark = words.slice(at, at + 1).map((w) => ({ ...w, text: w.text.replace(/[^\p{L}]/gu, ""), sung: w.sung && w.sung.replace(/[^\p{L}]/gu, "") })), lead = words.slice(0, at), rest = words.slice(at + 1), tall = !wide(env);
    const k = Math.min(shot.k || 0, (tall ? 7 : STAINS) - 2), free = H * (1 - (k + 1) / (tall ? 7 : STAINS));
    const small = lead.length ? settle(row(lead, "bodoni", W / 2, free * 0.2, W * 0.7, Math.min(free * 0.26, H * 0.16), "slam")) : null;
    const cuts = rest.map((w) => setType([w], "bodoni", false).cuts[0]), gap = 60, run = cuts.reduce((n, c) => n + c.w + gap, -gap), size = Math.min((W * (tall ? 0.82 : 0.72)) / run, (free * 0.4) / Math.max(1, ...cuts.map((c) => c.a)));
    let x = W / 2 - (run * size) / 2;
    const smoke = rest.map((w, i) => { const cut = cuts[i], r = { f: { cut, w: cut.w * size, h: cut.h * size }, x: x + (cut.w * size) / 2, y: free * 0.76 - (cut.a - cut.h / 2) * size, enter: "slam" }; x += (cut.w + gap) * size; return { w, r, dx: (roll() - 0.5) * 0.5, turn: (roll() - 0.5) * 0.7 }; });
    return (g, t) => {
      const j = joltAt(words, t);
      curtain(g, env, t, { gust: 1 + j });
      if (small) cast(g, env, t, (c) => set(c, [small], t), { alpha: 0.9 * (1 - clamp(since(words, t) / 1.1)) });
      cast(g, env, t, (c) => stains(c, env, k, mark, t), { alpha: 0.94, gust: 0.7 });
      if (t > mark[0].start) { const b = beatAt(t), u = b - Math.floor(b); cast(g, env, t, (c) => { c.translate(0, -H * 0.09 * out(u)); c.translate(W / 2, 0); c.scale(1 + 0.06 * u, 1); c.translate(-W / 2, 0); stains(c, env, k, mark, t); }, { alpha: 0.34 * (1 - u), blur: 0.08 + 0.2 * u }); }
      const last = since(words, t);
      for (const { w, r, dx, turn } of smoke) {
        const u = clamp((t - w.start - 0.16 - (last > 0 ? 0 : 0.1)) / 1.5), a = 1 - out(u); if (t < w.start - 0.1 || a <= 0.01) continue;
        for (let i = 0; i < 4; i++) { // thins out into copies of itself as it rises
          const v = u * (0.5 + i * 0.35); if (i && u <= 0) break;
          g.save(); g.globalAlpha = i ? a * 0.3 : a; g.translate(r.x + W * 0.12 * dx * v + Math.sin(t * 2 + i * 2) * W * 0.02 * u, r.y - free * 0.5 * v); g.rotate(turn * v * 0.6); g.scale(1 + v * 0.5, 1 + v * 0.9);
          g.fillStyle = "#e3e6e1"; draw(g, r.f.cut, r.f.w, r.f.h, t, r.enter); g.restore();
        }
      }
      murk(g, env, t);
    };
  }

  // A toy left on the bed.
  function innocent(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), last = words.slice(-1), lead = words.slice(0, -1);
    const box = tall ? { x: W * 0.07, y: H * 0.07, w: W * 0.86, h: H * 0.4 } : { x: W * 0.05, y: H * 0.08, w: W * 0.55, h: H * 0.52 };
    const rows = lead.length ? stack(env, lead, box, { most: 3, quickest: 0.36, enters: ENTERS }) : [], love = settle(row(last, "bodoni", tall ? W * 0.5 : W * 0.32, tall ? H * 0.9 : H * 0.78, W * (tall ? 0.8 : 0.5), H * (tall ? 0.16 : 0.32), "slam"));
    const x = tall ? W * 0.5 : W * 0.79, s = tall ? H * 0.37 : H * 0.84;
    return (g, t, age) => {
      const p = pulse(t);
      glow(g, x, tall ? H * 0.62 : H * 0.45, s * 1.05, t * 0.15, "168,143,144", 0.6);
      place(g, panda(shot.way), x, tall ? H * 0.82 : H * 0.98, { h: s * (1 + 0.012 * p + 0.008 * Math.min(5, age)), ay: 1, turn: lamp(t) * 0.085 });
      rows.forEach((r) => printRow(g, env, r, t, LIGHT, HAIR)); printRow(g, env, love, t, "#d6c3c3", HAIR);
      murk(g, env, t);
    };
  }

  // The same line again above and below, getting smaller, for the rest of time.
  function forever(env, words) {
    const { W, H } = env, tall = !wide(env), rows = stack(env, words, { x: W * 0.05, y: 0, w: W * 0.9, h: H * (tall ? 0.24 : 0.36) }, { most: tall ? 2 : 1, quickest: 0.3, enters: ["slam"] }), h = H * (tall ? 0.24 : 0.36), first = words[0].start, SMALL = 0.74;
    const at = (u) => (Math.sign(u) * h * (1 - SMALL ** Math.abs(u))) / (1 - SMALL) * (0.5 + SMALL * 0.5); // how far out copy `u` sits
    return (g, t) => {
      const go = Math.max(0, t - first - 0.5) * 1.6, slide = go % 1, turn = Math.floor(go);
      for (let i = 7; i >= 0; i--) for (const s of i ? [-1, 1] : [1]) {
        const u = i ? i - 1 + slide : 0; if (i === 1 && slide < 0.02) continue;
        const z = SMALL ** u;
        g.save(); g.translate(W / 2, H / 2 + at(u) * s); g.rotate(-0.09 * Math.sin(t * 0.9 + i * 0.35)); g.scale(z, z); g.translate(-W / 2, -h / 2);
        g.globalAlpha = i ? clamp(1.05 - u * 0.13) : 1;
        for (const r of rows) {
          g.save(); g.translate(r.x, r.y);
          if (i) { g.strokeStyle = (i + turn) % 2 ? BLUSH : SHADE; draw(g, r.f.cut, r.f.w, r.f.h, t, r.enter, { stroke: 4 / z }); }
          else { g.strokeStyle = HAIR; draw(g, r.f.cut, r.f.w, r.f.h, t, r.enter, { stroke: 26 }); g.fillStyle = LIGHT; draw(g, r.f.cut, r.f.w, r.f.h, t, r.enter); }
          g.restore();
        }
        g.restore();
      }
      murk(g, env, t, 0.7);
    };
  }

  // The letters slip off their line and drop out of the picture, like something off a hanger.
  function slip(env, words) {
    const { W, H, roll } = env, tall = !wide(env), rows = stack(env, words, full(env), { most: tall ? 5 : 3, quickest: 0.4, enters: ENTERS });
    const off = words[words.length - 1].start + 0.5, bits = rows.flatMap((r) => r.f.cut.parts.map((p) => ({ r, p, wait: roll() * 0.9, spin: (roll() - 0.5) * 1.5, drift: (roll() - 0.5) * 0.24, phase: roll() * 6 })));
    return (g, t) => {
      curtain(g, env, t, { gust: 1 + 1.6 * clamp((t - off) / 0.6) });
      if (t < off) cast(g, env, t, (c) => set(c, rows, t), { alpha: 0.93 });
      else cast(g, env, t, (c) => {
        for (const { r, p, wait, spin, drift, phase } of bits) {
          const u = Math.max(0, t - off - wait), cut = r.f.cut, sx = r.f.w / cut.w, sy = r.f.h / cut.h, x = r.x + (cut.l - cut.w / 2 + p.mid) * sx + W * drift * Math.sin(u * 2.4 + phase) * Math.min(1, u) - W * drift * Math.sin(phase) * Math.min(1, u) * 0.4, y = r.y + (cut.a - cut.h / 2) * sy + H * (0.5 * u * u + 0.02 * u);
          if (y > H * 1.7) continue;
          c.save(); c.translate(x, y); c.rotate(spin * u * 0.7); c.scale(sx * (1 - 0.3 * Math.abs(Math.sin(u * 2.4)) * Math.min(1, u)), sy); c.font = cut.font; c.textBaseline = "alphabetic"; c.fillText(p.s, p.x - p.mid, 0); c.restore();
        }
      }, { alpha: 0.93 });
      murk(g, env, t);
    };
  }

  // It says "(iPhone dropped)", so the camera does.
  function dropped(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), hit = (words[words.length - 1] || { start: shot.from + 0.5 }).start, rows = words.length ? [settle(row(words, "any", W / 2, H * 0.5, W * (tall ? 0.8 : 0.5), H * 0.12, "punch"))] : [];
    return (g, t) => {
      const u = clamp((t - hit + 0.34) / 0.34), fall = u * u, after = Math.max(0, t - hit), ring = Math.exp(-after * 9) * Math.cos(after * 40) * (u >= 1 ? 1 : 0);
      g.save(); g.translate(W / 2, H / 2 + H * 0.05 * ring); g.rotate(fall * 1.18 + ring * 0.07); const z = 1 + (tall ? 1.4 : 0.9) * fall; g.scale(z, z); g.translate(-W / 2, -H / 2 - H * 0.12 * fall);
      curtain(g, env, t, { light: 1 - 0.55 * fall, gust: 0.4 }); g.restore();
      for (const r of rows) { g.save(); g.translate(0, H * 0.04 * ring); g.fillStyle = "#d6d9d4"; g.translate(r.x, r.y); g.rotate(-0.06 * fall); draw(g, r.f.cut, r.f.w, r.f.h, t, r.enter); g.restore(); }
      murk(g, env, t, 1.3);
    };
  }

  // Moths at the window, and the lyric pinned across the biggest.
  function moths(env, words) {
    const { W, H } = env, tall = !wide(env), rows = words.length ? stack(env, words, { x: W * 0.06, y: H * (tall ? 0.56 : 0.5), w: W * 0.88, h: H * (tall ? 0.36 : 0.42) }, { most: tall ? 3 : 2, quickest: 0.36, enters: ENTERS }) : [];
    return (g, t) => {
      const m = Math.min(W, H), gone = leaving(words, t, 2.6), j = joltAt(words, t);
      curtain(g, env, t, { light: 0.95 });
      for (let k = 7; k > 0; k--) {
        const [fx, fy] = flight(t * (0.8 + k * 0.13), k);
        g.save(); g.globalAlpha = 0.5 + 0.06 * k; flap(g, W * (0.5 + fx * 0.6), H * (0.5 + fy * 0.6), m * [0, 0.2, 0.28, 0.4, 0.24, 0.34, 0.17, 0.46][k], fx * 0.9 + k, 0.35 + 0.65 * Math.abs(Math.sin(t * 13 + k))); g.restore();
      }
      // The big one has settled, and opens its wings on the loop.
      flap(g, W / 2 + Math.sin(t * 0.9) * W * 0.015, H * (rows.length ? 0.36 : 0.48), tall ? W * 1.02 : Math.min(W * 0.86, H * 1.5), lamp(t) * 0.1, 1 - 0.42 * pulse(t));
      rows.forEach((r) => { g.save(); g.globalAlpha = 1 - gone; g.translate(r.x, r.y); g.lineJoin = "round"; g.strokeStyle = HAIR; draw(g, r.f.cut, r.f.w, r.f.h, t, r.enter, { stroke: 11 + 8 * j }); g.fillStyle = "#c3c8c3"; draw(g, r.f.cut, r.f.w, r.f.h, t, r.enter); g.restore(); });
      murk(g, env, t);
    };
  }

  // Somebody between you and the light.
  function shape(env, words, { title }) {
    const { W, H } = env, tall = !wide(env), rows = words.length ? stack(env, words, { x: W * 0.06, y: H * (tall ? 0.58 : 0.5), w: W * 0.88, h: H * (tall ? 0.36 : 0.44) }, { most: tall ? 3 : 2, quickest: 0.4, enters: ENTERS }) : [];
    return (g, t, age) => {
      const z = 1.04 + 0.012 * age + 0.01 * pulse(t);
      const x = W / 2 + lamp(t) * W * 0.045;
      if (tall) { // the picture is wider than the screen, so it sits in the dark with its top and bottom faded out
        const h = W * 1.28 * z, y = H * 0.4, up = g.createLinearGradient(0, y - h * 0.5, 0, y + h * 0.5);
        place(g, someone(), x, y, { h, flip: env.lean });
        up.addColorStop(0, HAIR); up.addColorStop(0.3, "rgba(16,14,12,0)"); up.addColorStop(0.72, "rgba(16,14,12,0)"); up.addColorStop(0.98, HAIR); g.fillStyle = up; g.fillRect(-W, y - h * 0.52, W * 3, h * 1.04);
      } else place(g, someone(), x, H * 0.52, { w: W * z, h: H * 1.16 * z, flip: env.lean });
      // The daylight round the outline swells with the loop.
      glow(g, W / 2, tall ? H * 0.24 : H * 0.16, Math.min(W, H) * 0.6, t * 0.2, "164,169,165", 0.1 + 0.12 * pulse(t));
      if (!rows.length) { const m = Math.min(W, H), size = m * 0.075; g.save(); g.translate(W / 2, H * (tall ? 0.42 : 0.5)); g.fillStyle = BLUSH; g.globalAlpha = clamp(age / 0.8); for (let i = 0; i < (tall ? 6 : 4); i++) { g.globalAlpha = clamp(age / 0.8 - i * 0.45) * (0.95 - i * 0.12); around(g, `${title} `, m * (0.41 + i * 0.14), size, (i % 2 ? -1 : 1) * t * 0.42 + i); } g.restore(); }
      rows.forEach((r, i) => { g.save(); g.translate((i % 2 ? 1 : -1) * lamp(t) * W * 0.02, 0); printRow(g, env, r, t, LIGHT, PLUM); g.restore(); });
      murk(g, env, t);
    };
  }

  // Nobody sings for forty seconds, so the title does, a word to a beat, in the dark cloth.
  function chant(env, words, { title }) {
    const { W, H } = env, tall = !wide(env), said = title.split(/\s+/).filter(Boolean).slice(0, 6), faces = ["pirata", "bodoni", "any"];
    const upright = (s) => tall && s.length > 3, big = said.map((s) => faces.map((f) => settle(row([{ text: s, start: -9, end: -8 }], f, W / 2, H / 2, upright(s) ? H * 0.88 : W * 0.94, upright(s) ? W * 0.9 : H * (tall ? 0.4 : 0.8), "slam", f === "any", upright(s) ? 1.7 : 1.25))));
    return (g, t) => {
      const b = beatAt(t), i = Math.floor(b), u = b - i, n = said.length + 1, at = ((i % n) + n) % n, turn = Math.floor(i / n);
      curtain(g, env, t, { gust: 1.6 });
      const show = (k, a, blur, z) => { if (k < said.length) cast(g, env, t, (c) => { c.translate(W / 2, H / 2); c.scale(z, z); if (upright(said[k])) c.rotate((turn + k) % 2 ? Math.PI / 2 : -Math.PI / 2); c.transform(1, 0, lamp(t) * 0.08, 1, 0, 0); c.translate(-W / 2, -H / 2); set(c, [big[k][(((turn + k) % 3) + 3) % 3]], t); }, { alpha: a, blur }); };
      show((at + n - 1) % n, 0.4 * (1 - u), 0.7 + 0.3 * u, 1.05 + 0.25 * u);
      show(at, 0.95, 0.5 * (1 - clamp(u * 7)), 1 + 0.5 * (1 - out(clamp(u * 5))) + 0.05 * u);
      murk(g, env, t);
    };
  }

  // The light goes, the words go. One doesn't.
  function lights(env, words, { shot, until }) {
    const k = wide(env) ? 0 : 1;
    return (g, t, age) => {
      const u = clamp(age / Math.max(2, (until - shot.from) * 0.8));
      curtain(g, env, t, { light: 1 - 0.8 * inOut(u), gust: 1 - 0.7 * u });
      cast(g, env, t, (c) => stains(c, env, k, null, t), { alpha: 0.94 * clamp(age / 1.2), blur: 0.5 * (1 - clamp(age / 1.2)) });
      murk(g, env, t, 1 + 0.4 * u);
    };
  }

  /* ---------- The film ---------- */

  function script({ lines, duration }) {
    loop = findLoop(lines.filter((l) => l.words.length).map((l) => l.words[0].start));
    const shots = [], add = (s) => { const prev = shots[shots.length - 1]; if (prev && s.from <= prev.from) s.from = prev.from + 0.05; shots.push(s); };
    const count = {}, nth = (k) => (count[k] = (count[k] ?? -1) + 1);
    const wait = (from, until) => { // cut on the loop, eight beats or sixteen at a time
      const parts = [["chant", DAY], ["shape", NIGHT], ["circle", NIGHT], ["moths", DAY]], long = loop.p * (until - from > 20 ? 4 : 2);
      let a = Math.ceil((from - loop.at) / loop.p) * loop.p + loop.at;
      while (until - a > 1.2) {
        const [scene, way] = parts[nth("wait") % parts.length], b = until - a < long * 1.5 ? until : a + long;
        add({ from: a, until: b, scene, way, words: [], label: "Under Your Spell", wipe: "cut" }); a = b;
      }
    };
    let run = 0;
    lines.forEach((l, i) => {
      const next = lines[i + 1], until = next ? next.start - 0.12 : duration, words = l.words.map((w) => ({ ...w, act: undefined })), base = { from: Math.max(0, l.start - 0.12), until, words, label: l.label, chorus: l.chorus, wipe: "cut" }, s = l.text.toLowerCase();
      if (!words.length) return;
      if (!i && l.start > 6) wait(0, l.start - 0.12);
      if (!/perman/.test(s) && !/clothes/.test(s) && run) run = 0;
      if (/dropped/.test(s)) add({ ...base, scene: "dropped", way: DAY });
      else if (/perman/.test(s)) add({ ...base, scene: "permanent", way: DAY, k: run++, force: 1.3 });
      else if (/waited/.test(s)) add({ ...base, scene: "waiting", way: NIGHT, n: nth("wait-line") });
      else if (/scar/.test(s)) add({ ...base, scene: "scars", way: DUSK, force: 1.2 });
      else if (/innocent/.test(s)) add({ ...base, scene: "innocent", way: DUSK });
      else if (/rest of time/.test(s)) add({ ...base, scene: "forever", way: NIGHT });
      else if (/clothes/.test(s)) add({ ...base, scene: "slip", way: DAY });
      else {
        const n = nth("spell"), scene = n > 2 && n % 5 === 3 ? "circle" : n > 2 && n % 5 === 1 ? "moths" : n > 2 && n % 5 === 4 ? "shape" : "veil";
        add({ ...base, scene, way: scene === "circle" || scene === "shape" ? NIGHT : DAY, n });
      }
      if (next && next.start - l.end > 8) wait(l.end + 3.2, next.start - 0.12);
      if (!next && duration - l.end > 3) add({ from: l.end + 1.6, until: duration, scene: "lights", way: DAY, words: [], label: "", wipe: "cut" });
    });
    return shots;
  }

  return {
    id: "spell", name: "Under Your Spell",
    match: (title, artists) => /^under your spell$/i.test(title) && artists.some((a) => /^snow strippers$/i.test(a)),
    casts: [{ loud: ["bodoni", "any"], voice: "bodoni", odd: "pirata" }],
    hits: ["slam", "stamp", "whip"], knock: 0.3, shout: 0.5, gusto: 0, grit: 0.7, ways: [DAY, NIGHT, DUSK], wipes: ["cut"], odds: {}, titles: ["chant"],
    photos: ["candle", "panda", "moth", "backlit"], inks: INKS, scenes: { veil, circle, waiting, scars, permanent, innocent, forever, slip, dropped, moths, shape, chant, lights }, script,
  };
});
