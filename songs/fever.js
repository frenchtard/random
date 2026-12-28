// "FEVER" by Buckshot and fakemink, filmed on a thermal camera. Scenes paint warmth, not colour:
// a small grey picture where white is hot, which is blurred and then looked up in a palette.
// People are only ever a shape and a temperature. Words land white-hot and cool while you watch, and leave some of it on the next shot.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp, out, inOut, back, TAU, dice, fit, setType, draw, joltAt, beats, stack } = kit;

  const [ICE, IRON, ROSE, RAINBOW, NEGATIVE] = [0, 1, 2, 3, 4];
  const RAMPS = [
    ["#01030d", "#06184a", "#0b47a6", "#1691dd", "#79dcf5", "#ffffff"],
    ["#05010f", "#210a52", "#7a0f8c", "#d32a55", "#f97a1f", "#ffcf3a", "#fffbe6"],
    ["#0a0112", "#3b0747", "#a50e55", "#ff2f57", "#ff9a86", "#ffffff"],
    ["#07021a", "#1a1a86", "#0787a0", "#22b14c", "#d8e02a", "#ff7a1a", "#ff2a2a", "#ffffff"],
    ["#f4f4ee", "#cfd0cc", "#9b9c9b", "#5f6063", "#26262b", "#000000"],
  ];
  const inks = RAMPS.map((r, i) => ({ ground: r[0], hero: r[r.length - 1], a: r[r.length - 3], b: r[2], mode: i === NEGATIVE ? "multiply" : "screen" }));

  // 256 steps from coldest to hottest.
  const LUTS = RAMPS.map((ramp) => {
    const rgb = ramp.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))), lut = new Uint8ClampedArray(768);
    for (let i = 0; i < 256; i++) { const x = (i / 255) * (rgb.length - 1), k = Math.min(rgb.length - 2, Math.floor(x)); for (let j = 0; j < 3; j++) lut[i * 3 + j] = lerp(rgb[k][j], rgb[k + 1][j], x - k); }
    return lut;
  });
  const tint = (way, heat) => { const i = Math.round(clamp(heat) * 255) * 3, l = LUTS[way]; return `rgb(${l[i]},${l[i + 1]},${l[i + 2]})`; };
  const warm = (v) => { const n = Math.round(clamp(v) * 255); return `rgb(${n},${n},${n})`; };

  /* ---------- The camera ---------- */

  const PIXELS = 40000, OVER = 0.05, UNDER = 0.16; // it sees a little past the edges, since the picture shakes
  let sensor = null, c = null, frame = null, heat = null, spare = null, noise = null;
  function aim(W, H) {
    if (!sensor) { sensor = document.createElement("canvas"); c = sensor.getContext("2d", { willReadFrequently: true }); }
    const vw = W * (1 + OVER * 2), vh = H * (1 + OVER + UNDER), k = Math.sqrt(PIXELS / (vw * vh)), w = Math.round(vw * k), h = Math.round(vh * k);
    if (sensor.width !== w || sensor.height !== h) {
      sensor.width = w; sensor.height = h; frame = c.createImageData(w, h); heat = new Float32Array(w * h); spare = new Float32Array(w * h);
      const roll = dice(11), columns = Array.from({ length: w }, () => (roll() - 0.5) * 4); noise = new Float32Array(w * h).map((_, i) => columns[i % w] + (roll() - 0.5) * 7);
    }
    return k;
  }
  // One pass of a box blur, `n` cells apart along each run.
  function smear(from, to, runs, length, step, jump, r) {
    const share = 1 / (r * 2 + 1);
    for (let y = 0; y < runs; y++) {
      const o = y * jump, last = o + (length - 1) * step;
      let sum = from[o] * (r + 1);
      for (let i = 0; i < r; i++) sum += from[o + Math.min(length - 1, i) * step];
      for (let x = 0; x < length; x++) { const add = x + r, drop = x - r - 1; sum += (add < length ? from[o + add * step] : from[last]) - (drop >= 0 ? from[o + drop * step] : from[o]); to[o + x * step] = sum * share; }
    }
  }
  // Turns `scene(c, t, age)` into a picture on the big canvas. `flood` lets a second palette in through a circle.
  function film(env, shot, scene, { ambient = 0.1, blur = 2, flood } = {}) {
    const { W, H } = env;
    return (g, t, age) => {
      const k = aim(W, H), w = sensor.width, h = sensor.height;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.fillStyle = warm(ambient); c.fillRect(0, 0, w, h);
      c.setTransform(k, 0, 0, k, W * OVER * k, H * OVER * k);
      const old = shot.before && shot.before.rows, cooled = 0.4 * Math.exp(-age / 0.6);
      c.save(); scene(c, t, age); c.restore();
      if (old && old.size === W * H && cooled > 0.03) { c.globalCompositeOperation = "lighter"; c.fillStyle = warm(cooled); for (const r of old) { c.save(); c.translate(r.x, r.y); draw(c, r.f.cut, r.f.w, r.f.h, 1e9); c.restore(); } }
      c.globalCompositeOperation = "lighter";
      for (const r of shot.rows || []) if (t >= r.type.start) { c.save(); c.translate(r.x, r.y); c.fillStyle = warm(0.16 + 0.4 * warmth(r, t)); draw(c, r.f.cut, r.f.w, r.f.h, t, r.enter); c.restore(); }
      const seen = c.getImageData(0, 0, w, h).data, px = frame.data, shake = Math.floor(t * 12) * 7919;
      for (let i = 0, n = w * h; i < n; i++) heat[i] = seen[i * 4];
      for (let i = 0; i < 2; i++) { smear(heat, spare, h, w, 1, w, blur); smear(spare, heat, w, h, w, 1, blur); }
      const f = flood && flood(t), lut = LUTS[shot.way], other = f && LUTS[f.way], fx = f && (f.x + W * OVER) * k, fy = f && (f.y + H * OVER) * k, fr = f && (f.r * k) ** 2;
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
        const v = Math.max(0, Math.min(255, (heat[i] + noise[(i + shake) % noise.length]) | 0)) * 3, l = f && (x - fx) ** 2 + (y - fy) ** 2 < fr ? other : lut, o = i * 4;
        px[o] = l[v]; px[o + 1] = l[v + 1]; px[o + 2] = l[v + 2]; px[o + 3] = 255;
      }
      c.putImageData(frame, 0, 0);
      g.globalCompositeOperation = "source-over"; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      g.drawImage(sensor, -W * OVER, -H * OVER, W * (1 + OVER * 2), H * (1 + OVER + UNDER));
      for (const r of shot.rows || []) say(g, r, t, f && f.r > 0 && t >= f.at && r.type.start >= f.at - 0.02 ? f.way : shot.way);
      readout(g, env, shot, t);
    };
  }

  /* ---------- Words ---------- */

  // 1 as a word lands, sinking towards 0.
  function warmth(r, t) { let at = r.type.start; for (const w of r.type.words) if (w.start <= t) at = w.start; return Math.exp(-Math.max(0, t - at) / 0.7); }
  function say(g, r, t, way) {
    g.save(); g.translate(r.x, r.y);
    g.strokeStyle = tint(way, 0.02); draw(g, r.f.cut, r.f.w, r.f.h, t, r.enter, { stroke: 13 });
    g.fillStyle = tint(way, 0.8 + 0.2 * warmth(r, t)); draw(g, r.f.cut, r.f.w, r.f.h, t, r.enter); g.restore();
  }
  const wide = (env) => env.W > env.H * 0.95;
  const ENTERS = ["slam", "punch", "whip"];
  // Shares the screen between the words and a picture. `over` sets the words across everything.
  function share(env, shot, words, { over, flip = env.roll() < 0.5, most } = {}) {
    const { W, H } = env, tall = !wide(env);
    const box = over ? { x: W * 0.06, y: H * (tall ? 0.12 : 0.09), w: W * 0.88, h: H * (tall ? 0.76 : 0.82) } : tall ? { x: W * 0.06, y: H * 0.09, w: W * 0.88, h: H * 0.43 } : { x: W * (flip ? 0.06 : 0.43), y: H * 0.1, w: W * 0.51, h: H * 0.8 };
    shot.rows = words.length ? stack(env, words, box, { most: most || (tall ? 5 : 4), quickest: 0.34, enters: ENTERS }) : [];
    shot.rows.size = W * H;
    return over ? { x: W / 2, y: H * 0.52, s: Math.min(H * 0.46, W * 0.62), tall, flip } : tall ? { x: W / 2, y: H * 0.75, s: Math.min(H * 0.21, W * 0.46), tall, flip } : { x: W * (flip ? 0.78 : 0.22), y: H * 0.52, s: Math.min(H * 0.4, W * 0.21), tall, flip };
  }

  // What the camera thinks it's looking at: a reading, and the scale it's using.
  function readout(g, env, shot, t) {
    const { W, H } = env, m = Math.min(W, H), size = Math.max(15, m * 0.042), deg = shot.fever ? shot.fever(t) : 36.6, x = W * 0.03, y = H * 0.035 + size * 0.5;
    const mark = tint(shot.way, 0.86), dark = tint(shot.way, 0.03);
    g.save(); g.font = `${size}px "jersey-10", monospace`; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = size * 0.22; g.strokeStyle = dark; g.fillStyle = mark;
    const text = `${deg.toFixed(1)}°C`; g.strokeText(text, x, y); g.fillText(text, x, y);
    const bw = Math.min(W * 0.2, m * 0.34), bx = W - x - bw, bh = size * 0.34, steps = 24;
    for (let i = 0; i < steps; i++) { g.fillStyle = tint(shot.way, i / (steps - 1)); g.fillRect(bx + (bw * i) / steps, y - bh / 2, bw / steps + 0.7, bh); }
    g.fillStyle = mark; const at = bx + bw * clamp((deg - 36) / 5.6); g.beginPath(); g.moveTo(at, y + bh * 0.7); g.lineTo(at - bh * 0.7, y + bh * 2); g.lineTo(at + bh * 0.7, y + bh * 2); g.fill();
    g.restore();
  }

  /* ---------- Warm things ---------- */

  function glow(c, x, y, r, v, { sx = 1, sy = 1, turn = 0 } = {}) {
    if (v <= 0 || r <= 0) return;
    c.save(); c.globalCompositeOperation = "lighter"; c.translate(x, y); c.rotate(turn); c.scale(sx, sy);
    const f = c.createRadialGradient(0, 0, 0, 0, 0, r); f.addColorStop(0, warm(v)); f.addColorStop(0.5, warm(v * 0.45)); f.addColorStop(1, "#000");
    c.fillStyle = f; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.restore();
  }
  function oval(c, x, y, rx, ry, v, turn = 0) { c.fillStyle = warm(v); c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, TAU); c.fill(); }
  function limb(c, points, width, v) { c.strokeStyle = warm(v); c.lineWidth = width; c.lineCap = c.lineJoin = "round"; c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); }

  // Somebody with their hood up. There's nobody in there to see, only how warm they are. `s` is half the height of the hood.
  function hood(c, x, y, s, { tilt = 0, inside = 0.05, cloth = 0.34, heat: h = 1 } = {}) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = warm(cloth * h); c.beginPath(); c.moveTo(-2.3, 3.6); c.quadraticCurveTo(-2.15, 1.55, -0.85, 1.05); c.lineTo(0.85, 1.05); c.quadraticCurveTo(2.15, 1.55, 2.3, 3.6); c.fill();
    c.rotate(tilt);
    c.fillStyle = warm(cloth * 1.25 * h); c.beginPath(); c.moveTo(0, -1.3); c.bezierCurveTo(0.95, -1.28, 1.2, -0.4, 1.08, 0.35); c.bezierCurveTo(1.02, 0.95, 0.5, 1.32, 0, 1.36); c.bezierCurveTo(-0.5, 1.32, -1.02, 0.95, -1.08, 0.35); c.bezierCurveTo(-1.2, -0.4, -0.95, -1.28, 0, -1.3); c.fill();
    const gap = () => { c.beginPath(); c.moveTo(0, -0.88); c.bezierCurveTo(0.66, -0.86, 0.8, -0.2, 0.72, 0.3); c.bezierCurveTo(0.64, 0.74, 0.3, 0.96, 0, 0.98); c.bezierCurveTo(-0.3, 0.96, -0.64, 0.74, -0.72, 0.3); c.bezierCurveTo(-0.8, -0.2, -0.66, -0.86, 0, -0.88); };
    gap(); c.fillStyle = warm(inside); c.fill(); if (inside > 0.3) glow(c, 0, 0.05, 1.5, inside * 0.45);
    for (const k of [-1, 1]) limb(c, [[k * 0.2, 1.3], [k * 0.26, 2]], 0.05, cloth * 1.9 * h);
    c.restore();
  }

  // Somebody standing, `s` tall, with their feet at `y`.
  function body(c, x, y, s, { step = 0, stride = 0.13, heat: h = 1, turn = 0, reach = 0 } = {}) {
    c.save(); c.translate(x, y); c.scale(s, s); c.translate(0, -0.5); c.rotate(turn); c.translate(0, 0.5);
    for (const k of [-1, 1]) { const a = Math.sin(step + (k > 0 ? Math.PI : 0)), up = Math.max(0, Math.cos(step + (k > 0 ? Math.PI : 0))) * 0.05; limb(c, [[k * 0.045, -0.5], [k * 0.05 + a * stride * 0.5, -0.27 - up], [k * 0.055 + a * stride, -0.03 - up]], 0.085, 0.55 * h); oval(c, k * 0.055 + a * stride + 0.02, -0.015 - up, 0.05, 0.022, 0.25 * h); }
    limb(c, [[0, -0.76], [0, -0.52]], 0.2, 0.48 * h); limb(c, [[-0.075, -0.78], [0.075, -0.78]], 0.1, 0.5 * h); glow(c, 0, -0.68, 0.13, 0.35 * h);
    for (const k of [-1, 1]) { const a = Math.sin(step + (k > 0 ? 0 : Math.PI)) * 0.1, hy = lerp(-0.45, -1.02, reach), hx = k * lerp(0.15, 0.2, reach) + a * (1 - reach); limb(c, [[k * 0.12, -0.77], [k * 0.17 + a * 0.4, lerp(-0.61, -0.86, reach)], [hx, hy]], 0.062, 0.52 * h); oval(c, hx, hy, 0.034, 0.04, 0.92 * h); }
    limb(c, [[0, -0.86], [0, -0.8]], 0.07, 0.88 * h); oval(c, 0, -0.925, 0.062, 0.078, 0.9 * h); oval(c, 0, -0.965, 0.066, 0.045, 0.32 * h);
    c.restore();
  }

  // The print a warm hand leaves on something cold.
  function hand(c, x, y, s, turn, v) {
    if (v < 0.02) return;
    c.save(); c.globalCompositeOperation = "lighter"; c.translate(x, y); c.rotate(turn); c.scale(s, s);
    oval(c, 0, 0.1, 0.36, 0.38, v * 0.8); limb(c, [[-0.34, 0.15], [-0.62, -0.14]], 0.17, v * 0.7);
    [[-0.27, -0.27, -0.36, -0.78], [-0.09, -0.32, -0.11, -0.98], [0.1, -0.31, 0.13, -0.93], [0.28, -0.22, 0.37, -0.68]].forEach(([a, b, d, e]) => { limb(c, [[a, b], [d, e]], 0.15, v * 0.62); oval(c, d, e, 0.085, 0.1, v * 0.35); });
    c.restore();
  }

  /* ---------- Scenes ---------- */

  // A finger writes the title on something cold, and it fades as they do on windows.
  function boot(env, _w, { shot, title }) {
    const { W, H, cast } = env, tall = !wide(env), long = shot.until - shot.from, words = [{ text: (title || "Fever").replace(/\s*[([].*/, "").toUpperCase(), start: 0, end: 0.1 }];
    const f = fit(setType(words, cast.loud[0], true), W * 0.88, H * (tall ? 0.34 : 0.62), 1.6), y = H * (tall ? 0.42 : 0.52), pace = Math.min(long * 0.42, 3.4), left = W / 2 - f.w / 2;
    return film(env, shot, (c, t, age) => {
      const p = clamp((age - 0.5) / pace), come = inOut((age - pace - 1) / Math.max(1, long - pace - 1.2));
      if (come > 0) hood(c, W / 2, H * lerp(1.3, 0.5, come), Math.min(H * 0.32, W * 0.4), { heat: come, inside: 0.02, tilt: Math.sin(age * 0.8) * 0.05 });
      c.save(); c.globalCompositeOperation = "lighter"; c.beginPath(); c.rect(0, 0, left + f.w * p, H); c.clip(); c.translate(W / 2, y);
      const old = clamp((age - pace - 0.5) / Math.max(1, long - pace)); c.fillStyle = warm(lerp(0.86, 0.3, old)); draw(c, f.cut, f.w, f.h, 1e9); c.restore();
      if (p > 0 && p < 1) { const tipY = y + Math.sin(age * 13) * f.h * 0.36; glow(c, left + f.w * p, tipY, H * 0.13, 1); hand(c, left + f.w * p + H * 0.1, tipY + H * 0.24, H * 0.22, -0.35, 0.8); }
    }, { ambient: 0.07 });
  }

  // An empty hood, cold until they say otherwise. Then it fills, and spreads to everything else.
  function coldhot(env, words, { shot }) {
    const p = share(env, shot, words, { over: shot.over }), hot = words.find((w) => /^\W*hot\b/i.test(w.text)), at = hot ? hot.start : words[0].start, s = p.s * (shot.over ? 0.72 : 0.56), far = Math.hypot(env.W, env.H) * 1.1;
    return film(env, shot, (c, t, age) => {
      const on = clamp((t - at) / 0.3), y = p.y - s * (shot.over ? 0.15 : 0.35);
      hood(c, p.x, y, s, { tilt: Math.sin(age * 1.7) * 0.07, inside: lerp(0.03, shot.over ? 0.62 : 0.95, on) * (1 + 0.1 * joltAt(words, t)), cloth: lerp(0.3, 0.4, on) });
      if (on) glow(c, p.x, y, s * 2.6, 0.3 * on);
      else for (let i = 0; i < 3; i++) { const q = (age * 0.7 + i / 3) % 1; glow(c, p.x + s * q * 1.1, y + s * (0.6 - q * 0.5), s * (0.2 + q * 0.5), 0.22 * (1 - q)); } // you can see their breath
    }, { flood: (t) => (t < at ? null : { way: shot.hot, at, x: p.x, y: p.y + s * 0.6, r: far * out((t - at) / 0.42) }) });
  }

  // Two litres, straight from the fridge, in a warm hand.
  function bottle(env, words, { shot }) {
    const p = share(env, shot, words, { over: shot.over }), s = p.s * 1.02, roll = dice(5), fizz = Array.from({ length: 26 }, () => [roll() * 2 - 1, roll(), 0.4 + roll() * 0.9]);
    return film(env, shot, (c, t, age) => {
      const j = joltAt(words, t); glow(c, p.x, p.y, s * 1.9, 0.42);
      c.translate(p.x, p.y); c.rotate(Math.sin(age * 2.2) * 0.07 + (p.flip ? 0.16 : -0.16) + j * 0.05); c.scale(s, s);
      limb(c, [[0.62, 1.7], [0.5, 0.42]], 0.42, 0.55);
      c.fillStyle = warm(0.03); c.beginPath(); c.moveTo(-0.14, -0.94); c.lineTo(0.14, -0.94); c.lineTo(0.16, -0.72); c.bezierCurveTo(0.2, -0.5, 0.42, -0.46, 0.42, -0.2); c.lineTo(0.42, 0.88); c.quadraticCurveTo(0.42, 0.98, 0.3, 0.98); c.lineTo(-0.3, 0.98); c.quadraticCurveTo(-0.42, 0.98, -0.42, 0.88); c.lineTo(-0.42, -0.2); c.bezierCurveTo(-0.42, -0.46, -0.2, -0.5, -0.16, -0.72); c.closePath(); c.fill();
      c.save(); c.clip(); const top = -0.42 + Math.sin(age * 5) * 0.03; c.fillStyle = warm(0.2); c.fillRect(-0.5, top, 1, 2); c.fillStyle = warm(0.42); c.fillRect(-0.5, -0.02, 1, 0.44);
      for (const [x, o, v] of fizz) { const q = (o + age * v * 0.6) % 1; oval(c, x * 0.36, lerp(0.95, top, q), 0.022 + 0.02 * v, 0.022 + 0.02 * v, 0.5); } c.restore();
      c.fillStyle = warm(0.5); c.fillRect(-0.18, -1.04, 0.36, 0.13);
      for (let i = 0; i < 4; i++) { const y = 0.12 + i * 0.17; limb(c, [[0.56, y + 0.03], [0.1, y - 0.02], [-0.18 + i * 0.03, y]], 0.145, 0.8); oval(c, -0.2 + i * 0.03, y, 0.08, 0.07, 1); }
    });
  }

  // Rabbits keep cool through their ears, so on this camera that's nearly all you see.
  function bunny(env, words, { shot }) {
    const p = share(env, shot, words, { over: shot.over }), s = p.s * 0.95, roll = dice(3), fur = Array.from({ length: 150 }, () => [roll() * TAU, 0.85 + roll() * 0.3, roll()]);
    return film(env, shot, (c, t, age) => {
      let hop = 0; for (const w of words) if (t >= w.start) hop = Math.sin(clamp((t - w.start) / 0.22) * Math.PI); const y = p.y + s * 0.1 - hop * s * 0.16;
      glow(c, p.x, p.y + s * 0.98, s * 0.9, 0.3 * (1 - hop * 0.5), { sy: 0.2 });
      c.translate(p.x, y); c.scale(s * (1 - hop * 0.04), s * (1 + hop * 0.06));
      const tuft = (x, yy, rx, ry, v) => { oval(c, x, yy, rx, ry, v); c.lineCap = "round"; c.lineWidth = 0.045; for (const [a, l, q] of fur) { c.strokeStyle = warm(v * (0.7 + q * 0.5)); c.beginPath(); c.moveTo(x + Math.cos(a) * rx * 0.86, yy + Math.sin(a) * ry * 0.86); c.lineTo(x + Math.cos(a) * rx * (l + 0.14), yy + Math.sin(a) * ry * (l + 0.14)); c.stroke(); } };
      tuft(0, 0.45, 0.56, 0.47, 0.34); tuft(-0.3, 0.86, 0.2, 0.11, 0.42); tuft(0.3, 0.86, 0.2, 0.11, 0.42);
      for (const k of [-1, 1]) { const flick = k * 0.17 + Math.sin(age * 3 + k) * 0.05 + (k > 0 ? hop * 0.25 : 0); c.save(); c.translate(k * 0.16, -0.4); c.rotate(flick); oval(c, 0, -0.36, 0.13, 0.46, 0.62); oval(c, 0, -0.38, 0.075, 0.38, 1); c.restore(); }
      tuft(0, -0.18, 0.38, 0.33, 0.44);
      for (const k of [-1, 1]) oval(c, k * 0.17, -0.22, 0.065, 0.075, 1); oval(c, 0, -0.05, 0.05, 0.035, 0.12); for (const k of [-1, 1]) for (const a of [-0.03, 0.05]) limb(c, [[k * 0.1, -0.03 + a * 0.4], [k * 0.44, -0.04 + a * 1.6]], 0.012, 0.6);
    });
  }

  // Letters that run. Everything warm is on its way down.
  function tee(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), s = tall ? W * 0.6 : H * 0.62, cx = W / 2, top = tall ? H * 0.2 : H * 0.06; share(env, shot, words, { over: true });
    const box = { x: cx - s * 0.62, y: top + s * 0.2, w: s * 1.24, h: tall ? s * 1.25 : H * 0.72 }; shot.rows = stack(env, words, box, { most: tall ? 5 : 4, quickest: 0.34, enters: ENTERS }); shot.rows.size = W * H;
    const roll = dice(9), drips = shot.rows.flatMap((r) => Array.from({ length: 5 }, () => ({ x: r.x + (roll() - 0.5) * r.f.w * 0.94, y: r.y + r.f.h * 0.3, at: r.type.start + 0.05 + roll() * 0.5, v: 0.5 + roll() * 0.7, w: 0.6 + roll() * 0.8 })));
    return film(env, shot, (c, t, age) => {
      c.save(); c.translate(cx, top); c.scale(s, s); c.rotate(Math.sin(age * 1.4) * 0.015);
      c.fillStyle = warm(0.3); c.beginPath(); c.moveTo(-0.3, 0); c.quadraticCurveTo(0, 0.24, 0.3, 0); c.lineTo(0.72, 0.08); c.lineTo(1.24, 0.56); c.lineTo(0.96, 0.86); c.lineTo(0.74, 0.68); c.lineTo(0.76, 2.4); c.lineTo(-0.76, 2.4); c.lineTo(-0.74, 0.68); c.lineTo(-0.96, 0.86); c.lineTo(-1.24, 0.56); c.lineTo(-0.72, 0.08); c.closePath(); c.fill(); c.restore();
      glow(c, cx, top - s * 0.05, s * 0.4, 0.7); glow(c, cx, top + s * 0.8, s * 0.85, 0.16);
      for (const d of drips) { const q = t - d.at; if (q <= 0) continue; const l = H * 0.17 * d.v * (1 - Math.exp(-q * 1.5)) + q * H * 0.035 * d.v, w = s * 0.022 * d.w; limb(c, [[d.x, d.y], [d.x, d.y + l]], w, lerp(0.9, 0.5, clamp(q / 2))); oval(c, d.x, d.y + l, w * 0.95, w * 1.35, 0.98); }
    }, { ambient: 0.06 });
  }

  // Following their car down a road that's been in the sun all day. The roof goes when they say so.
  function drive(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), sky = tall ? 0.5 : 0.47; shot.rows = stack(env, words, { x: W * 0.06, y: H * (tall ? 0.09 : 0.1), w: W * 0.88, h: H * (tall ? 0.37 : 0.36) }, { most: tall ? 4 : 2, quickest: 0.34, enters: ENTERS }); shot.rows.size = W * H;
    const off = words.find((w) => /^\W*(keep|off)\b/i.test(w.text)), s = tall ? W * 0.4 : H * 0.36, y0 = H * sky;
    return film(env, shot, (c, t, age) => {
      const cx = W / 2 + Math.sin(t * 0.9) * W * 0.03, bend = Math.sin(t * 0.5) * W * 0.05;
      glow(c, W / 2 + bend * 2, y0, Math.min(W, H) * 0.42, 0.75, { sy: 0.8 });
      c.fillStyle = warm(0.12); c.fillRect(-W, y0, W * 3, H); c.fillStyle = warm(0.25); c.beginPath(); c.moveTo(W / 2 + bend - W * 0.02, y0); c.lineTo(W / 2 + bend + W * 0.02, y0); c.lineTo(W * (tall ? 1.35 : 0.98), H * 1.15); c.lineTo(W * (tall ? -0.35 : 0.02), H * 1.15); c.fill();
      for (let i = 0; i < 7; i++) { const q = ((i / 7 + t * 0.9) % 1) ** 2.4, q2 = q * 1.25 + 0.012, x = (z) => W / 2 + bend * (1 - z), yy = (z) => lerp(y0, H * 1.15, z), w = W * 0.018; c.fillStyle = warm(0.08); c.beginPath(); c.moveTo(x(q) - w * q, yy(q)); c.lineTo(x(q) + w * q, yy(q)); c.lineTo(x(q2) + w * q2, yy(q2)); c.lineTo(x(q2) - w * q2, yy(q2)); c.fill();
        for (const k of [-1, 1]) { const px = lerp(W / 2 + bend, W / 2 + k * W * (tall ? 1.1 : 0.62), q); limb(c, [[px, yy(q)], [px, yy(q) - H * 0.55 * q]], W * 0.01 * q + 1, 0.24); glow(c, px - k * W * 0.03 * q, yy(q) - H * 0.55 * q, H * 0.12 * q + 1, 0.8); } }
      const bob = Math.sin(t * 11) * s * 0.008, open = off ? out((t - off.start) / 0.6) : 0; c.translate(cx, H * (tall ? 0.86 : 0.83) + bob); c.scale(s, s);
      if (off) for (const k of [-1, 1]) { oval(c, k * 0.24, -0.4, 0.085, 0.11, 0.92); oval(c, k * 0.24, -0.45, 0.095, 0.075, 0.36); limb(c, [[k * 0.24 - 0.08, -0.24], [k * 0.24 + 0.08, -0.24]], 0.13, 0.5); if (open > 0.3) limb(c, [[k * 0.36, -0.26], [k * 0.46, lerp(-0.3, -0.72, inOut((open - 0.3) * 2))]], 0.05, 0.85); }
      if (open < 1) { c.save(); c.translate(open * 0.7, -open * 1.7); c.rotate(open * 1.6); c.fillStyle = warm(0.44); c.beginPath(); c.moveTo(-0.6, -0.2); c.quadraticCurveTo(-0.46, -0.6, -0.3, -0.62); c.lineTo(0.3, -0.62); c.quadraticCurveTo(0.46, -0.6, 0.6, -0.2); c.fill(); c.fillStyle = warm(0.1); c.fillRect(-0.36, -0.52, 0.72, 0.22); c.restore(); }
      glow(c, 0, 0.3, 1.1, 0.35, { sy: 0.25 }); c.fillStyle = warm(0.5); c.beginPath(); c.roundRect(-0.8, -0.26, 1.6, 0.5, 0.14); c.fill(); c.fillStyle = warm(0.05); c.fillRect(-0.2, -0.08, 0.4, 0.13); c.fillStyle = warm(0.16); c.fillRect(-0.68, 0.12, 1.36, 0.14);
      for (const k of [-1, 1]) { c.fillStyle = warm(1); c.fillRect(k * 0.56 - 0.13, -0.1, 0.26, 0.09); oval(c, k * 0.57, 0.25, 0.13, 0.1, 0.72); oval(c, k * 0.3, 0.2, 0.045, 0.04, 1); for (let i = 0; i < 3; i++) { const q = (t * 2.4 + i / 3) % 1; glow(c, k * 0.3 + Math.sin(i * 9 + t * 5) * 0.05, 0.22 + q * 0.18, 0.06 + q * 0.18, 0.55 * (1 - q)); } }
    }, { ambient: 0.05, blur: 1 });
  }

  // Every word leaves a dent with a hot rim. No picture; the words are plenty.
  function impact(env, words, { shot }) {
    const { W, H } = env, roll = dice(shot.seed || 4); share(env, shot, words, { over: true });
    const marks = shot.rows.flatMap((r) => r.type.words.map((w, i, all) => ({ at: w.start, x: r.x + ((i + 0.5) / all.length - 0.5) * r.f.w + (roll() - 0.5) * W * 0.04, y: r.y + (roll() - 0.5) * r.f.h * 0.4, r: Math.min(W, H) * (0.12 + Math.min(0.2, (w.end - w.start) * 0.28)) })));
    return film(env, shot, (c, t) => {
      for (const m of marks) { const q = t - m.at; if (q < 0) continue; const e = Math.exp(-q / 0.8); glow(c, m.x, m.y, m.r * 1.9, 0.42 * e); c.globalCompositeOperation = "lighter"; for (const k of [0, 0.12]) if (q > k) { c.strokeStyle = warm(0.5 * Math.exp(-(q - k) / 0.35)); c.lineWidth = m.r * 0.14; c.beginPath(); c.arc(m.x, m.y, m.r * (0.4 + 2.6 * out((q - k) / 0.9)), 0, TAU); c.stroke(); } }
    }, { ambient: 0.08 });
  }

  // Everybody wants some. One hand for every beat, and the prints stay behind.
  function hands(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), roll = dice((shot.seed || 7) + 2), list = words.length ? words : [{ start: shot.from }]; share(env, shot, words, { over: true, most: 4 });
    const cols = tall ? 2 : 4, rows = tall ? 4 : 2, spots = Array.from({ length: cols * rows }, (_, i) => [((i % cols) + 0.5) / cols, (Math.floor(i / cols) + 0.62) / rows]).sort(() => roll() - 0.5);
    const prints = list.map((w, i) => { const [x, y] = spots[i % spots.length]; return { at: w.start, x: W * (x + (roll() - 0.5) * 0.08), y: H * (y + (roll() - 0.5) * 0.08), s: Math.min(W, H) * (tall ? 0.3 : 0.27) * (0.85 + roll() * 0.35), turn: (x - 0.5) * 1.3 + (roll() - 0.5) * 0.5 }; });
    return film(env, shot, (c, t) => { for (const m of prints) { const q = t - m.at; if (q < 0) continue; const v = 0.8 * Math.exp(-q / 1.5), s = m.s * (1 + 0.12 * Math.exp(-q / 0.06)); hand(c, m.x, m.y, s, m.turn, v); } }, { ambient: 0.07 });
  }

  // Down the runway. The little hot points are photographers.
  function runway(env, words, { shot }) {
    const { W, H } = env, p = share(env, shot, words, {}), roll = dice(8), pops = Array.from({ length: 34 }, () => [roll(), roll(), roll()]), away = /\bframe\b/.test(shot.said), feet = p.tall ? H * 0.985 : H * 0.97, tallness = p.tall ? H * 0.44 : H * 0.84;
    return film(env, shot, (c, t, age) => {
      const x = p.x, base = p.tall ? H * 0.5 : 0; c.fillStyle = warm(0.2); c.beginPath(); c.moveTo(x - p.s * 0.16, base + H * 0.12); c.lineTo(x + p.s * 0.16, base + H * 0.12); c.lineTo(x + p.s * 1.2, H * 1.2); c.lineTo(x - p.s * 1.2, H * 1.2); c.fill();
      for (const [a, b, o] of pops) { const q = (t * 0.9 + o * 5) % 5, side = a < 0.5 ? -1 : 1; if (q < 0.4) glow(c, x + side * p.s * (0.55 + b * 0.85), base + H * (0.16 + a * 0.55), p.s * 0.2, 0.75 * Math.exp(-q / 0.08)); }
      const z = away ? 1 : lerp(0.62, 1, clamp(age / 2.2)), slide = away ? out((age - 0.7) / 1.3) * p.s * 3 * (p.flip ? 1 : -1) : 0;
      glow(c, x + slide, lerp(H * 0.7, feet, z), p.s * 0.6 * z, 0.35, { sy: 0.18 }); body(c, x + slide, lerp(H * 0.7, feet, z), tallness * z, { step: age * 7.5, stride: 0.07 });
      if (away) { c.strokeStyle = warm(0.9); c.lineWidth = p.s * 0.035; const fw = p.s * 0.72, fh = tallness * 0.52, cy = feet - tallness * 0.5; for (const k of [-1, 1]) for (const l of [-1, 1]) { c.beginPath(); c.moveTo(x + k * fw, cy + l * (fh - p.s * 0.28)); c.lineTo(x + k * fw, cy + l * fh); c.lineTo(x + k * (fw - p.s * 0.28), cy + l * fh); c.stroke(); } }
    });
  }

  // A chest, and a heart that has somewhere to be.
  function pulse(env, words, { shot }) {
    const { W, H } = env, p = share(env, shot, words, {}), s = p.s, rate = 2.3;
    const trace = (q) => { const x = q % 1; return x < 0.1 ? -0.1 * Math.sin((x / 0.1) * Math.PI) : x > 0.2 && x < 0.24 ? 0.25 * ((x - 0.2) / 0.04) : x >= 0.24 && x < 0.3 ? lerp(0.25, -1, (x - 0.24) / 0.06) : x >= 0.3 && x < 0.36 ? lerp(-1, 0.4, (x - 0.3) / 0.06) : x >= 0.36 && x < 0.42 ? lerp(0.4, 0, (x - 0.36) / 0.06) : x > 0.55 && x < 0.75 ? -0.18 * Math.sin(((x - 0.55) / 0.2) * Math.PI) : 0; };
    return film(env, shot, (c, t, age) => {
      const b = (t * rate) % 1, beat = Math.exp(-b / 0.13) + 0.6 * Math.exp(-((b - 0.28) ** 2) / 0.002);
      c.save(); c.translate(p.x, p.y); c.scale(s, s); c.fillStyle = warm(0.4); c.beginPath(); c.moveTo(-0.3, -0.95); c.quadraticCurveTo(-1, -0.86, -1.02, -0.3); c.lineTo(-0.86, 2); c.lineTo(0.86, 2); c.lineTo(1.02, -0.3); c.quadraticCurveTo(1, -0.86, 0.3, -0.95); c.lineTo(0.24, -1.5); c.lineTo(-0.24, -1.5); c.closePath(); c.fill(); for (const k of [-1, 1]) limb(c, [[k * 0.1, -0.76], [k * 0.72, -0.8]], 0.06, 0.55);
      glow(c, 0.16, -0.1, 0.8, 0.4 + 0.25 * beat); c.translate(0.16, -0.1); c.rotate(0.25); const z = 0.24 * (1 + 0.2 * beat); c.scale(z, z); c.fillStyle = warm(1); c.beginPath(); c.moveTo(0, 0.95); c.bezierCurveTo(-0.4, 0.6, -1.05, 0.2, -1.05, -0.35); c.bezierCurveTo(-1.05, -1, -0.2, -1.05, 0, -0.5); c.bezierCurveTo(0.2, -1.05, 1.05, -1, 1.05, -0.35); c.bezierCurveTo(1.05, 0.2, 0.4, 0.6, 0, 0.95); c.fill(); c.restore();
      const y = p.tall ? H * 0.94 : H * 0.92, tip = clamp(age / 1.7) * W * 1.1; c.lineWidth = H * 0.009; c.lineJoin = "round"; c.strokeStyle = warm(0.85); c.beginPath(); for (let x = -W * 0.05; x < tip; x += W / 160) { const yy = y + trace((x / W) * 5) * H * 0.075; x < 0 ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke(); glow(c, tip, y, H * 0.05, 0.8);
    });
  }

  // Breathing out, slowly. It's the warmest thing in the room.
  function breath(env, words, { shot }) {
    const { W, H } = env, p = share(env, shot, words, {}), s = p.s * 0.92, k = p.flip ? -1 : 1, roll = dice(6), puffs = Array.from({ length: 22 }, () => [roll(), roll() - 0.5, roll()]);
    return film(env, shot, (c, t, age) => {
      c.save(); c.translate(p.x - k * s * 0.18, p.y); c.scale(k * s, s);
      c.fillStyle = warm(0.34); c.beginPath(); c.moveTo(-1.5, 2); c.quadraticCurveTo(-1.3, 0.95, -0.5, 0.72); c.lineTo(0.16, 0.74); c.quadraticCurveTo(0.6, 1, 0.7, 2); c.fill();
      c.fillStyle = warm(0.44); c.beginPath(); c.moveTo(-0.6, 1); c.bezierCurveTo(-1.15, 0.7, -1.15, -0.9, -0.2, -1.12); c.bezierCurveTo(0.35, -1.2, 0.72, -0.8, 0.74, -0.34); c.bezierCurveTo(0.58, 0.05, 0.5, 0.5, 0.3, 0.98); c.closePath(); c.fill(); // a hood from the side
      oval(c, 0.52, 0.12, 0.13, 0.42, 0.03, 0.22); c.restore();
      for (const [o, side, v] of puffs) { const q = age * 0.55 - o * 0.7; if (q < 0 || q > 1.2) continue; const d = out(q) * s * 2.3; glow(c, p.x + k * (s * 0.42 + d), p.y + s * (0.27 + side * q * 0.9 - q * q * 0.35), s * (0.1 + q * 0.5), 0.36 * Math.max(0, 1 - q / 1.2) * (0.6 + v * 0.6)); }
    }, { ambient: 0.05 });
  }

  // Warm drops on a cold window, and somebody on the other side of it.
  function tears(env, words, { shot }) {
    const { W, H } = env, roll = dice(13), p = share(env, shot, words, {}), drops = Array.from({ length: 30 }, (_, i) => ({ x: roll(), y: roll() * 0.7 - 0.25, at: (i / 30) * 1.7 * roll(), v: 0.35 + roll() * 0.75, w: 0.6 + roll() }));
    return film(env, shot, (c, t, age) => {
      const u = Math.min(W, H) * 0.021; hood(c, p.x, p.y - p.s * 0.1, p.s * 0.62, { tilt: 0.16 + Math.sin(age * 1.2) * 0.04, inside: 0.14, cloth: 0.24 });
      for (const d of drops) { const q = age - d.at; if (q <= 0) continue; const run = Math.max(0, q - 0.12) * d.v * H * (0.5 + 0.12 * Math.sin(q * 5 + d.w * 9)), x = W * d.x + Math.sin(q * 3 + d.w * 7) * u * 0.7, y = H * d.y; limb(c, [[W * d.x, y], [x, y + run]], u * d.w * 0.7, 0.42); oval(c, x, y + run, u * d.w * 0.8, u * d.w * 1.25, 1); }
    }, { ambient: 0.07 });
  }

  // The curtain comes in from both sides, and whoever's behind it is still warm.
  function curtain(env, words, { shot }) {
    const { W, H } = env, long = Math.max(1, words[words.length - 1].start - shot.from); share(env, shot, words, { over: true });
    return film(env, shot, (c, t, age) => {
      const shut = inOut(age / long), fade = 1 - shut * 0.55; glow(c, W / 2, H * 0.9, W * 0.5, 0.5 * fade, { sy: 0.3 }); body(c, W / 2, H * 0.97, H * 0.8, { reach: 1 - shut, heat: fade });
      const folds = 9, w = lerp(W * 0.1, W * 0.52, shut); for (const k of [-1, 1]) for (let i = 0; i < folds; i++) { const fw = w / folds, x = k < 0 ? i * fw : W - (i + 1) * fw, sway = Math.sin(age * 2.4 + i) * fw * 0.25; const f = c.createLinearGradient(x, 0, x + fw, 0); f.addColorStop(0, warm(0.1)); f.addColorStop(0.5, warm(0.34)); f.addColorStop(1, warm(0.1)); c.globalAlpha = 0.86; c.fillStyle = f; c.fillRect(x - (k < 0 ? W * 0.06 * (i === 0) : 0) + sway * (k < 0 ? i / folds : 1 - i / folds), -H * 0.1, fw + W * 0.06 + 1, H * 1.4); } c.globalAlpha = 1;
    });
  }

  // Falling, with the lit windows going past.
  function fall(env, words, { shot }) {
    const { W, H } = env, roll = dice(12), p = share(env, shot, words, { over: true }), lit = Array.from({ length: 46 }, () => [roll(), roll(), 0.5 + roll()]);
    return film(env, shot, (c, t, age) => {
      for (const [x, y, v] of lit) { const yy = (((y - age * v * 0.95) % 1.3) + 1.3) % 1.3; c.fillStyle = warm(0.12 + 0.2 * v * 0.7); c.fillRect(W * x, H * (yy - 0.12), W * 0.012 * v, H * 0.2 * v); }
      const y = H * (0.5 + 0.06 * Math.sin(age * 2)), s = p.tall ? H * 0.42 : H * 0.8; glow(c, W / 2, y - s * 0.4, s * 0.5, 0.18, { sy: 1.8 }); body(c, W / 2 + Math.sin(age * 1.5) * W * 0.05, y + s / 2, s, { turn: age * 1.5 + 1.9, reach: 0.8, step: age * 6, stride: 0.16, heat: 0.8 });
    }, { ambient: 0.05 });
  }

  // Something very bright is behind the third door along.
  function stall(env, words, { shot }) {
    const { W, H } = env, p = share(env, shot, words, {}), s = p.s;
    return film(env, shot, (c, t, age) => {
      const lean = clamp(age / 1.6), x = p.x, top = p.y - s * 1.02, h = s * 1.8, w = s * 0.92, on = 0.75 + 0.25 * Math.sin(age * 2.6), n = p.tall ? 1 : 1;
      c.fillStyle = warm(0.16); for (const k of [-1, 0, 1]) c.fillRect(x + k * (w + s * 0.1) - w / 2, top, w, h);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + age * 0.2; c.save(); c.globalCompositeOperation = "lighter"; c.translate(x, top + h * 0.42); c.rotate(a); c.fillStyle = warm(0.13 * on); c.beginPath(); c.moveTo(0, -s * 0.05); c.lineTo(s * 2.6 * n, -s * 0.32); c.lineTo(s * 2.6 * n, s * 0.32); c.lineTo(0, s * 0.05); c.fill(); c.restore(); }
      glow(c, x, top + h * 0.45, s * 1.7, 0.5 * on); c.fillStyle = warm(1); c.fillRect(x - w / 2 - s * 0.06, top - s * 0.06, w + s * 0.12, h + s * 0.3); c.fillStyle = warm(0.2); c.fillRect(x - w / 2 + w * lean * 0.2, top + s * 0.03, w * (1 - lean * 0.2), h - s * 0.03);
      oval(c, x + w * 0.36, top + h * 0.52, s * 0.055, s * 0.055, 0.95); hand(c, x - w * 0.02 + w * 0.1, top + h * 0.5, s * 0.34, 0.12, 0.5 * clamp((age - 0.2) * 3));
      c.strokeStyle = warm(1); c.lineWidth = s * 0.07; c.beginPath(); c.ellipse(x, top - s * 0.22 + Math.sin(age * 2) * s * 0.03, s * 0.42, s * 0.11, 0, 0, TAU); c.stroke(); glow(c, x, top - s * 0.22, s * 0.7, 0.35, { sy: 0.5 });
    }, { ambient: 0.05 });
  }

  // Flat on your back, watching the fan. The words are up there too.
  function ceiling(env, words, { shot }) {
    const { W, H } = env, p = share(env, shot, words, { over: true }), r = p.tall ? W * 0.62 : H * 0.62;
    return film(env, shot, (c, t, age) => {
      c.translate(W / 2, H * 0.52); const v = 0.08; for (let i = 0; i < 5; i++) { c.strokeStyle = warm(v + 0.05); c.lineWidth = r * 0.012; c.beginPath(); c.arc(0, 0, r * (0.5 + i * 0.4) * (1 + 0.03 * Math.sin(age * 1.5 - i)), 0, TAU); c.stroke(); }
      for (let i = 0; i < 4; i++) { c.save(); c.rotate(t * 3.4 + (i * TAU) / 4); for (let j = 0; j < 3; j++) { c.save(); c.rotate(-j * 0.09); c.globalCompositeOperation = "lighter"; oval(c, r * 0.56, 0, r * 0.46, r * 0.1, [0.22, 0.08, 0.04][j], 0.08); c.restore(); } c.restore(); }
      glow(c, 0, 0, r * 0.5, 0.7); oval(c, 0, 0, r * 0.12, r * 0.12, 0.95);
    });
  }

  // The words go where they say they're going.
  function tumble(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), turns = { up: [0.27, 0.2, 0], down: [0.73, 0.32, 0], sideways: [0.5, 0.5, 0] }; const rest = [];
    const rows = []; const put = (list, x, y, w, h, enter) => { const type = setType(list, env.cast.loud[rows.length % env.cast.loud.length], true); rows.push({ type, enter, f: fit(type, w, h, 1.5), x, y }); };
    for (const w of words) { const go = turns[w.text.toLowerCase().replace(/\W/g, "")]; if (go && !rest.length) put([w], W * go[0], H * go[1], W * (go[2] === 0 && go[0] === 0.5 ? 0.88 : 0.4), H * (tall ? 0.12 : 0.24), go[1] === 0.2 ? "stamp" : "whip"); else rest.push(w); }
    if (rest.length) stack(env, rest, { x: W * 0.06, y: H * (rows.length ? 0.62 : 0.1), w: W * 0.88, h: H * (rows.length ? 0.32 : 0.8) }, { most: rows.length ? 2 : 4, quickest: 0.34, enters: ENTERS }).forEach((r) => rows.push(r));
    shot.rows = rows; rows.size = W * H; const s = Math.min(H * 0.8, W * 1.1);
    return film(env, shot, (c, t, age) => { for (let i = 0; i < 6; i++) { const q = (i / 6 + age * 0.35) % 1; c.strokeStyle = warm(0.3 * (1 - q)); c.lineWidth = s * 0.03; c.save(); c.translate(W / 2, H / 2); c.rotate(age * 0.5 + i * 0.15); const z = (1 - q) * Math.max(W, H) * 0.7; c.strokeRect(-z, -z * 0.6, z * 2, z * 1.2); c.restore(); } const z = lerp(1, 0.35, out(age / 2.2)); body(c, W / 2, H / 2 + (s * z) / 2, s * z, { turn: -age * 1.1, reach: 0.7, step: 1, heat: 0.75 }); }, { ambient: 0.05 });
  }

  // One window on in the whole street.
  function home(env, words, { shot }) {
    const { W, H } = env, p = share(env, shot, words, {}), s = p.s;
    return film(env, shot, (c, t, age) => {
      const base = p.y + s * 0.95; c.fillStyle = warm(0.1); c.fillRect(-W, base, W * 3, H); c.save(); c.translate(p.x, base); c.scale(s, s); c.fillStyle = warm(0.2); c.beginPath(); c.moveTo(-0.85, 0); c.lineTo(-0.85, -1.1); c.lineTo(0, -1.9); c.lineTo(0.85, -1.1); c.lineTo(0.85, 0); c.fill(); limb(c, [[-1, -1], [0, -1.92], [1, -1]], 0.09, 0.32); c.fillStyle = warm(0.3); c.fillRect(-0.6, -0.55, 0.34, 0.55);
      glow(c, 0.25, -0.75, 1.1, 0.4); c.fillStyle = warm(0.85); c.fillRect(-0.05, -1.1, 0.62, 0.62); c.save(); c.beginPath(); c.rect(-0.05, -1.1, 0.62, 0.62); c.clip(); const x = 0.26 + Math.sin(age * 0.9) * 0.1; oval(c, x, -0.74, 0.1, 0.13, 0.3); limb(c, [[x - 0.1, -0.45], [x + 0.1, -0.45]], 0.24, 0.3); c.restore(); limb(c, [[0.26, -1.1], [0.26, -0.48]], 0.03, 0.2); limb(c, [[-0.05, -0.79], [0.57, -0.79]], 0.03, 0.2);
      for (let i = 0; i < 4; i++) { const q = (age * 0.4 + i / 4) % 1; glow(c, 0.55 + q * 0.25 + Math.sin(q * 6) * 0.05, -1.65 - q * 0.7, 0.08 + q * 0.2, 0.4 * (1 - q)); } c.restore();
    }, { ambient: 0.05 });
  }

  // It breaks. They get up and go, and the wall remembers them a little longer.
  function breaks(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), long = shot.until - shot.from, go = Math.min(long * 0.42, 6.5); shot.rows = words.length ? stack(env, words, { x: W * 0.06, y: H * 0.76, w: W * 0.88, h: H * 0.16 }, { most: 1, enters: ["punch"] }) : []; shot.rows.size = W * H;
    const s = H * (tall ? 0.56 : 0.86), x = W / 2, y = H * (tall ? 0.72 : 0.97), end = fit(setType([{ text: "36.6°", start: 0, end: 0.1 }], env.cast.loud[0], true), W * (tall ? 0.7 : 0.34), H * 0.3, 1.2);
    return film(env, shot, (c, t, age) => {
      const q = Math.max(0, age - go), print = age > go ? 0.72 * Math.exp(-q / Math.max(1.5, long * 0.22)) : 0;
      if (print > 0.01) body(c, x, y, s, { heat: print, reach: 0.25 }); if (age < go + 4) body(c, x + (q > 0 ? q * W * 0.2 : 0), y, s, { heat: lerp(1, 0.72, clamp(age / go)), step: q * 7, stride: q > 0 ? 0.1 : 0.02, reach: 0.25 * (1 - clamp(q * 2)) });
      const shown = clamp((age - long + 3.6) / 1.2); if (shown) { c.save(); c.translate(W / 2, H * (tall ? 0.42 : 0.46)); c.globalCompositeOperation = "lighter"; c.fillStyle = warm(0.78 * shown); draw(c, end.cut, end.w, end.h, 1e9); c.restore(); }
    }, { ambient: 0.07 });
  }

  /* ---------- The script ---------- */

  const CUES = [
    [/\bcold\b.*\bhot\b/, "coldhot"], [/\blitre|liter\b/, "bottle"], [/\bbunny\b/, "bunny"], [/\bblood\b|\btee\b/, "tee"], [/\bdrivin|\btop off\b|\bfast life\b/, "drive"],
    [/\bwait\b/, "hands"], [/\bsideways\b/, "tumble"], [/\b(leap|fallin\w*)\b/, "fall"], [/\bcurtain\b/, "curtain"], [/\b(bathroom|sins)\b/, "stall"], [/\bceiling\b/, "ceiling"], [/\bhouse\b/, "home"],
    [/\b(heart|chest)\b/, "pulse"], [/\bbreath\b/, "breath"], [/\b(tears|cryin\w*)\b/, "tears"], [/\b(moments|frame|runways?|paris)\b/, "runway"],
  ];
  const CHORUS = [[ICE, IRON], [ICE, ROSE], [ROSE, RAINBOW], [IRON, RAINBOW], [ICE, IRON]], VERSE = [ICE, ROSE, NEGATIVE, RAINBOW, IRON];

  function script({ lines, roll, duration, title = "Fever" }) {
    // Phrases of one line share a scene here: the pictures are worth a second look.
    const whole = [];
    for (const l of lines) { const last = whole[whole.length - 1]; if (last && l.line != null && last.line === l.line) Object.assign(last, { words: last.words.concat(l.words), end: l.end }); else whole.push({ ...l }); }
    const first = whole[0].start, end = whole[whole.length - 1].end, shots = [];
    // Warmer all song, worse in the chorus, and gone within a few seconds of the last word.
    const peak = whole.filter((l) => l.words.length > 2).pop() || whole[whole.length - 1];
    const fever = (t) => { const now = 36.6 + 4.1 * clamp((t - first) / Math.max(10, peak.end - first)) ** 0.8, hot = whole.some((l) => l.chorus && t >= l.start && t < l.end) ? 0.5 : 0; return lerp(now + hot + Math.sin(t * 1.9) * 0.08, 36.6, inOut((t - peak.end) / Math.max(4, (duration - peak.end) * 0.6))); };
    const add = (s) => { const before = shots[shots.length - 1]; if (before && s.from <= before.from) s.from = before.from + 0.05; shots.push(Object.assign(s, { fever, before })); return s; };
    if (first > 2.5) add({ from: -1, until: first - 0.16, scene: "boot", way: ICE, wipe: "cut", words: [], label: title, force: 0.2 });
    let round = -1, since = 0, verse = -1, plain = 0;
    whole.forEach((l, i) => {
      const said = l.label.toLowerCase(), before = whole[i - 1], cue = CUES.find(([re]) => re.test(said)), from = Math.max(l.start - 0.16, before ? Math.min(before.end, l.start) - 0.04 : -1);
      if (l.start > peak.start && l.words.length <= 2) return; // somebody's name over the outro
      if (cue && cue[1] === "coldhot") { round++; since = 0; } else if (l.chorus) since++; else if (!before || before.chorus || ++plain % 4 === 0) { verse++; plain = 0; }
      const inks = CHORUS[Math.max(0, round) % CHORUS.length], way = cue && cue[1] === "home" ? ICE : l.chorus ? (cue && cue[1] === "coldhot" ? inks[0] : inks[1]) : VERSE[Math.max(0, verse) % VERSE.length];
      add({ from, scene: cue ? cue[1] : ["impact", "hands"][roll() < 0.8 ? 0 : 1], way, hot: inks[1], over: l.chorus && round % 2 === 1, words: l.words, label: l.label, said, chorus: l.chorus, wipe: "cut", force: l.chorus ? 1 : 0.7, seed: 1 + Math.floor(roll() * 1e6) });
    });
    const after = whole.filter((l) => l.start > peak.start && l.words.length <= 2), from = Math.max(peak.end + 0.3, shots[shots.length - 1].from + 0.05);
    if (after.length || duration - end > 4) add({ from, until: Math.max(duration, end + 5), scene: "breaks", way: IRON, wipe: "cut", words: after.flatMap((l) => l.words), label: after.map((l) => l.label).join(" ") || title, force: 0.3 });
    return shots;
  }

  return {
    id: "fever", name: "Fever",
    match: (title, artists) => /^fever( [([]?solo[)\]]?)?$/i.test(title.trim()) && artists.some((a) => /\b(fakemink|buckshot)\b/i.test(a)),
    casts: [{ loud: ["any", "anton"], voice: "any", odd: "jersey" }],
    hits: ["slam", "punch", "whip"], knock: 1.1, shout: 0.7, gusto: 0.6, grit: 0.25, ways: [ICE, IRON, ROSE], wipes: ["cut"], odds: { slam: 2, tunnel: 2 }, titles: ["crowd", "tunnel", "wheel"],
    inks, scenes: { boot, coldhot, bottle, bunny, tee, drive, impact, hands, runway, pulse, breath, tears, curtain, fall, stall, ceiling, tumble, home, breaks }, script,
  };
});
