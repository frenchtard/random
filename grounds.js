// What a genre is printed on: the backdrop behind its words, and how its ink has worn.
"use strict";
Show.ground(({ clamp, lerp, TAU, dice, blend, light, glow, lamp, spring }) => {
  const N = 512, board = (n) => { const c = document.createElement("canvas"); c.width = c.height = n; return c; };

  // Smooth noise that tiles, from a few sizes of it at once: [across, down, how much].
  function noise(n, layers, seed) {
    const out = new Float32Array(n * n), all = layers.reduce((a, l) => a + l[2], 0), roll = dice(seed), ease = (f) => f * f * (3 - 2 * f);
    for (const [nx, ny, k] of layers) {
      const grid = Float32Array.from({ length: nx * ny }, () => roll()), col = Array.from({ length: n }, (_, x) => { const f = (x / n) * nx, i = Math.floor(f); return [i, (i + 1) % nx, ease(f - i)]; });
      for (let y = 0, o = 0; y < n; y++) {
        const f = (y / n) * ny, j = Math.floor(f), v = ease(f - j), r0 = j * nx, r1 = ((j + 1) % ny) * nx;
        for (let x = 0; x < n; x++, o++) { const [a, b, u] = col[x], p = grid[r0 + a] + (grid[r0 + b] - grid[r0 + a]) * u, q = grid[r1 + a] + (grid[r1 + b] - grid[r1 + a]) * u; out[o] += ((p + (q - p) * v) * k) / all; }
      }
    }
    return out;
  }
  // A shape kept as opacity, and dyed whenever a new colour is wanted.
  function dyed(n, alpha) {
    let mask = null; const dyes = new Map();
    return (colour) => {
      if (!mask) { mask = board(n); const g = mask.getContext("2d"), d = g.createImageData(n, n), a = alpha(); for (let i = 0; i < a.length; i++) d.data[i * 4 + 3] = clamp(a[i]) * 255; g.putImageData(d, 0, 0); }
      if (!dyes.has(colour)) {
        if (dyes.size > 15) dyes.clear();
        const c = board(n), g = c.getContext("2d"); g.fillStyle = colour; g.fillRect(0, 0, n, n); g.globalCompositeOperation = "destination-in"; g.drawImage(mask, 0, 0); dyes.set(colour, c);
      }
      return dyes.get(colour);
    };
  }

  /* ---------- Wear ---------- */
  // Where the ink didn't take. It fails in patches: nothing for a while, then a whole corner of a letter gone thin.
  const worn = (fine, patch, from, to, seed, more) => dyed(N, () => {
    const f = noise(N, fine, seed), p = noise(N, patch, seed + 1), out = new Float32Array(N * N);
    for (let i = 0; i < out.length; i++) out[i] = clamp((f[i] - lerp(from, to, clamp((p[i] - 0.38) / 0.34) ** 1.6)) / 0.06) * 0.92;
    if (more) more(out);
    return out;
  });
  const WEAR = {
    print: worn([[210, 210, 1], [96, 96, 0.7]], [[6, 6, 1], [17, 17, 0.8]], 0.88, 0.7, 11),
    rough: worn([[190, 190, 1], [80, 80, 1], [34, 34, 0.5]], [[5, 5, 1], [12, 12, 0.8]], 0.84, 0.58, 21, (a) => {
      // Scratched, too.
      const roll = dice(5); for (let s = 0; s < 26; s++) { let x = roll() * N, y = roll() * N, turn = -0.5 + roll() * 0.5; const long = 40 + roll() * 150, deep = 0.35 + roll() * 0.5; for (let k = 0; k < long; k++) { turn += (roll() - 0.5) * 0.05; x += Math.cos(turn); y += Math.sin(turn); const o = (((y | 0) + N) % N) * N + (((x | 0) + N) % N); a[o] = Math.max(a[o], deep * Math.sin((k / long) * Math.PI)); } }
    }),
    // Wood type prints its own grain.
    wood: worn([[22, 230, 1], [9, 120, 0.8], [150, 150, 0.5]], [[4, 7, 1], [9, 17, 0.7]], 0.85, 0.62, 31),
    // A copy of a copy of a copy.
    copy: worn([[256, 256, 1], [120, 120, 0.8]], [[4, 4, 1], [30, 3, 0.6], [15, 15, 0.6]], 0.88, 0.62, 41),
  };
  const grain = dyed(256, () => { const r = dice(77); return Float32Array.from({ length: 65536 }, () => r() ** 2 * 0.075); });

  /* ---------- Backdrops ---------- */
  const cloud = dyed(256, () => noise(256, [[3, 3, 1], [7, 7, 0.55], [15, 15, 0.3], [34, 34, 0.16]], 51).map((v) => (v - 0.34) / 0.4));
  const lights = new Map(), lit = (c) => { if (!lights.has(c)) { if (lights.size > 40) lights.clear(); lights.set(c, glow(c)); } return lights.get(c); };
  const solid = (g) => (g.globalCompositeOperation = "source-over");
  const wrap = (v, n) => ((v % n) + n) % n;
  const at = (i, k) => wrap(Math.sin(i * 127.1 + k * 311.7) * 43758.5, 1);
  /** Halfway to one of the scene's other colours, so the words stay the loudest thing there. */
  const near = (way, c, p) => blend(way.ground, c, p);
  function drift(g, sheet, W, H, size, x, y, alpha) { g.globalAlpha = alpha; for (let a = wrap(x, size) - size; a < W; a += size) for (let b = wrap(y, size) - size; b < H; b += size) g.drawImage(sheet, a, b, size + 1, size + 1); g.globalAlpha = 1; }
  // Light and smoke have no edges to lose, so they're painted small and laid down in one go.
  const haze = board(1), hz = haze.getContext("2d"), SPILL = 0.07;
  function softly(g, W, H, paint, scale = 5) {
    const x = W * SPILL, y = H * SPILL, w = Math.ceil((W + 2 * x) / scale), h = Math.ceil((H + 2 * y) / scale);
    if (haze.width !== w || haze.height !== h) { haze.width = w; haze.height = h; }
    hz.setTransform(1, 0, 0, 1, 0, 0); hz.globalAlpha = 1; hz.clearRect(0, 0, w, h); hz.setTransform(1 / scale, 0, 0, 1 / scale, x / scale, y / scale);
    hz.save(); paint(hz); hz.restore(); g.drawImage(haze, -x, -y, w * scale, h * scale);
  }
  // Something that never moves is painted once.
  const still = new Map();
  const budget = 4 * 1024 * 1024; // RGBA backs together stay under 16 MiB
  let pixels = 0;
  function once(g, key, W, H, density, paint) {
    // A zoom changes the current transform on every frame. Cache at render
    // resolution, independent of the camera. Bound one sheet as well as the sum.
    const dpr = density || Math.hypot(g.getTransform().a, g.getTransform().b) || 1;
    const x = W * SPILL, size = W + 2 * x;
    const z = Math.min(2, Math.round(dpr * 2) / 2 || .5, Math.sqrt((budget * .49) / (size * H)));
    const width = Math.ceil(size * z), height = Math.ceil(H * z);
    const k = `${key} ${W} ${H} ${width} ${height}`;
    let c = still.get(k);
    if (!c) {
      while (still.size && (still.size >= 6 || pixels + width * height > budget)) {
        const first = still.keys().next().value, old = still.get(first);
        pixels -= old.width * old.height;
        still.delete(first);
      }
      c = document.createElement("canvas"); c.width = width; c.height = height;
      const o = c.getContext("2d"); o.setTransform(z, 0, 0, z, x * z, 0);
      paint(o); still.set(k, c); pixels += width * height;
    }
    g.drawImage(c, -x, 0, size, H);
  }
  // The cards rearrange themselves every few seconds, and go at slightly different times.
  const step = (t, every, i) => { const u = t / every + at(i, 40), n = Math.floor(u); return [n, spring((u - n) * every, 7, 0.24)]; };

  // Mix the two cover inks at full chroma if their brightness is close to
  // the paper. Keep a smaller contrast budget than the voice on top of it.
  function ink(way, colour, strength, limit = 0.22) {
    const difference = Math.abs(light(colour) - light(way.ground));
    return near(way, colour, Math.min(strength, limit / Math.max(0.01, difference)));
  }
  function strip(g, x, y, w, h, ...colours) {
    const shade = g.createLinearGradient(x, y, x + w, y + h);
    colours.forEach((c, i) => shade.addColorStop(i / (colours.length - 1), c));
    return shade;
  }
  function ring(g, x, y, r, width, colour) {
    g.beginPath(); g.arc(x, y, r, 0, TAU);
    g.strokeStyle = colour; g.lineWidth = width; g.stroke();
  }

  // A shaft of light catches airborne motes. Closed-form paths also run backwards.
  function dust(g, W, H, phase, t, colour) {
    const m = Math.min(W, H);
    g.fillStyle = colour;
    for (let i = 0; i < 38; i++) {
      const x = at(i, 2 + phase) * W + m * 0.03 * Math.sin(i + t * 0.38);
      const age = wrap(at(i, 37) + t * (0.008 + 0.025 * at(i, 54)), 1);
      const r = m * (0.001 + 0.003 * at(i, 99) ** 3);
      g.globalAlpha = (0.34 + 0.32 * Math.sin(t + i)) * Math.sin(age * Math.PI);
      g.beginPath(); g.arc(x, (1 - age) * H, r, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }

  const backdrops = {
    // Two halftone plates wrap around a wave. The second ink slips on a hit.
    dots(g, { W, H, way, phase }, t, jolt = 0) {
      solid(g);
      const m = Math.min(W, H), cell = Math.max(m / 18, Math.max(W, H) / 46);
      const beat = clamp(jolt), angle = 0.36 + 0.07 * Math.sin(phase + t * 0.35);
      const c = Math.cos(angle), s = Math.sin(angle), reach = Math.hypot(W, H) * 0.5;
      const focus = phase + 1.3 * Math.sin(t * 0.53 + phase);
      const x0 = Math.cos(focus) * m * 0.44, y0 = Math.sin(focus) * m * 0.48;
      const a = ink(way, way.a, 0.59), b = ink(way, way.b, 0.69, 0.25);
      softly(g, W, H, (g) => lamp(g, lit(a), W / 2 - x0, H / 2 - y0, 1.85 * reach, 0.64));
      g.save(); g.translate(W / 2, H / 2); g.rotate(angle);
      const n = Math.ceil(reach / cell);
      for (let layer = 0; layer < 2; layer++) {
        const shift = layer ? 0 : cell * (0.24 + 0.22 * beat);
        g.fillStyle = layer ? b : a; g.beginPath();
        for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
          const x = cell * i, y = cell * j;
          if (Math.abs(x * c - y * s) > W * 0.5 + cell * 2 || Math.abs(x * s + y * c) > H * 0.5 + cell * 2) continue;
          const d = Math.sqrt((x - x0) ** 2 + (y - y0) ** 2);
          const wave = 0.5 + 0.5 * Math.cos(9 * d / m - t * 1.17 + phase);
          const radius = cell * (0.045 + wave ** 1.7 * (0.36 + beat * 0.064));
          const u = x + shift, v = y + cell * (wave * 0.68 - 0.34) - shift * 0.2;
          g.moveTo(u + radius, v); g.arc(u, v, radius, 0, TAU);
        }
        g.fill();
      }
      g.restore();
    },

    // Stage fog rolling up over a footlight. Ash drifts faster than the fog
    // and catches the light only as it crosses the hot part of the column.
    smoke(g, { W, H, way, phase }, t, jolt = 0) {
      solid(g);
      const big = Math.max(W, H), m = Math.min(W, H), beat = clamp(jolt);
      const centre = W * (0.5 + 0.24 * Math.sin(t * 0.31 + phase));
      const cold = ink(way, way.b, 0.65, 0.27), heat = ink(way, way.a, 0.92, 0.37);
      const deep = near(way, "#000000", light(way.ground) < 0.5 ? 0.8 : 0.14);
      softly(g, W, H, (g) => {
        drift(g, cloud(cold), W, H, big, t * W * 0.021 + phase * 99, -t * H * 0.045, 0.68);
        lamp(g, lit(heat), centre, H * (0.94 - beat * 0.04), big * (1.17 + beat * 0.14), 0.72);
        drift(g, cloud(deep), W, H, big * 0.68, -t * W * 0.036, -t * H * 0.085 + phase * 60, 0.83);
        for (let i = 0; i < 13; i++) {
          const k = i / 12, x = centre + m * k * 0.15 * Math.sin(t * 1.7 + k * 11 + phase);
          lamp(g, lit(heat), x, H * (1 - k * 0.47), m * (0.53 - k * 0.25), (1 - k) ** 2 * (0.48 + beat * 0.22));
        }
      });
      const spark = ink(way, blend(way.a, way.hero, 0.56), 0.88, 0.48);
      g.strokeStyle = spark;
      for (let i = 0; i < 52; i++) {
        const age = wrap(at(i, 2) + t * (0.05 + 0.19 * at(i, 3)), 1);
        const turn = t * 1.8 + age * 5 + i, y = H * (1 - age);
        const x = centre + (at(i, 7) - 0.5) * (m * 0.52 + age * W) + 0.09 * m * Math.sin(turn);
        const len = m * (0.003 + 0.022 * at(i, 6) ** 3) * (1 + 0.5 * beat);
        g.globalAlpha = Math.sin(Math.sqrt(age) * Math.PI) * (0.52 + 0.38 * Math.sin(turn * 1.9));
        g.lineWidth = m * (0.0016 + 0.003 * at(i, 9));
        g.beginPath(); g.moveTo(x, y); g.lineTo(x - len * Math.cos(turn), y + len); g.stroke();
      }
      g.globalAlpha = 1;
    },

    // Flyposters on an alley wall. Each layer has a printed face, a ragged
    // underside and a real edge of paper. Wind lifts the loose corners.
    paste(g, { W, H, way, phase }, t, jolt = 0) {
      solid(g);
      const m = Math.max(W, H), beat = clamp(jolt);
      const face = [ink(way, way.a, 0.48), ink(way, way.b, 0.56), ink(way, way.hero, 0.14)];
      const paper = ink(way, way.hero, 0.35), shadow = ink(way, "#000000", 0.42);
      for (let i = 0; i < 9; i++) {
        const w = m * (0.32 + 0.21 * at(i, 1 + phase)), h = m * (0.27 + 0.26 * at(i, 2 + phase));
        const x = W * ((i % 3) + at(i, 3 + phase)) / 3, y = H * (Math.floor(i / 3) + at(i, 4 + phase)) / 3;
        const lift = w * (0.075 + 0.029 * Math.sin(t * 1.3 + i) + beat * 0.055);
        const edge = () => {
          g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0);
          for (let k = 17; k >= 0; k--) g.lineTo(k / 17 * w, h * (0.89 + 0.11 * at(k + i * 18, 8)));
          g.closePath();
        };
        g.save(); g.translate(x, y); g.rotate((at(i, 5 + phase) - 0.5) * 0.53);
        g.translate(-w / 2, -h / 2); g.save(); g.translate(w * 0.018, lift * 0.22);
        g.fillStyle = shadow; edge(); g.fill(); g.restore();
        g.fillStyle = face[i % 3]; edge(); g.fill();
        g.strokeStyle = paper; g.lineWidth = w * 0.008; g.stroke(); g.clip();
        if (i % 2) {
          for (let k = 0; k < 6; k++) ring(g, w * 0.4, h * 0.52, w * (0.074 + 0.087 * k), w * 0.035, way.ground);
        } else {
          g.fillStyle = way.ground;
          for (let k = 0; k < 10; k++) g.fillRect(w * 0.06, h * (0.1 + k * 0.077), w * (k % 3 ? 0.88 : 0.63), h * 0.052);
        }
        g.fillStyle = strip(g, 0, h * 0.79, 0, h * 0.18, paper + "00", paper + "77", paper);
        g.fillRect(0, h * 0.79, w, h * 0.22);
        g.fillStyle = strip(g, w - lift, 0, lift, -lift, shadow, paper, face[(i + 1) % 3]);
        g.beginPath(); g.moveTo(w - lift, 0); g.lineTo(w, lift); g.lineTo(w, 0); g.fill();
        g.fillStyle = shadow; g.translate(w * 0.16, 0); g.rotate(-0.2); g.fillRect(0, -w * 0.03, w * 0.31, w * 0.09);
        g.restore();
      }
      softly(g, W, H, (g) => {
        drift(g, cloud(way.ground), W, H, m * 0.9, phase * 200 + t * 3, phase * 90, 0.48);
        lamp(g, lit(face[0]), W * (0.5 + 0.5 * Math.sin(t * 0.35 + phase)), H * 0.1, m, 0.25 + 0.22 * beat);
      });
    },

    // Hand-planed boards. Grain curves round the knots and grazes the nail heads.
    boards(g, { W, H, way, phase, dpr }, t, jolt = 0) {
      solid(g);
      const n = H > W ? 7 : 5, h = H / n, m = Math.min(W, H), big = Math.max(W, H);
      const edge = ink(way, "#000000", 0.67), rim = ink(way, "#ffffff", 0.64);
      const grain = ink(way, way.b, 0.38), lightInk = ink(way, way.a, 0.64);
      once(g, `boards ${way.ground} ${way.b}`, W, H, dpr, (g) => {
        for (let i = 0; i < n; i++) {
          const y = i * h, knot = W * (0.13 + at(i, 21) * 0.74), size = h * (0.07 + 0.11 * at(i, 20));
          g.fillStyle = strip(g, 0, y, 0, h, edge, i % 2 ? way.ground : grain, way.ground, edge);
          g.fillRect(-W * 0.1, y, W * 1.2, h + 1);
          g.strokeStyle = grain; g.beginPath();
          for (let j = -12; j <= 12; j++) {
            const v = y + h * (0.5 + j / 26), bulge = Math.sign(j) * size * 1.55 * Math.exp(-Math.abs(j) / 4);
            g.moveTo(-W * 0.1, v);
            g.bezierCurveTo(knot * 0.5, v + size * Math.sin(i + j), knot - size * 2.5, v + bulge, knot, v + bulge);
            g.bezierCurveTo(knot + size * 3, v + bulge, knot + W * 0.23, v + size * Math.sin(j), W * 1.1, v);
          }
          g.lineWidth = h * 0.008; g.stroke();
          g.save(); g.translate(knot, y + h * 0.5); g.scale(2.36, 1);
          g.fillStyle = edge; g.beginPath(); g.arc(0, 0, size * 0.51, 0, TAU); g.fill();
          ring(g, 0, 0, size * 0.64, h * 0.011, grain);
          ring(g, 0, 0, size * 0.79, h * 0.01, edge);
          ring(g, size * 0.09, 0, size * 0.97, h * 0.016, grain);
          g.restore();
          g.fillRect(-W * 0.1, y, W * 1.2, h * 0.032); g.fillStyle = rim; g.fillRect(-W * 0.1, y + h * 0.032, W * 1.2, h * 0.009);
          for (const x of [m * 0.053, W - m * 0.053]) for (const k of [0.2, 0.8]) {
            const cy = y + k * h, r = m * 0.009;
            g.fillStyle = strip(g, x, cy - r, 0, r * 2, rim, edge, way.ground);
            g.beginPath(); g.arc(x, cy, r, 0, TAU); g.fill();
            ring(g, x, cy, r, r * 0.22, edge);
          }
        }
      });
      softly(g, W, H, (g) => {
        g.translate(W * (0.46 + 0.17 * Math.sin(t * 0.23 + phase)), H * 0.5); g.rotate(0.47);
        g.globalAlpha = 0.52 + 0.08 * clamp(jolt);
        for (let i = -1; i < 2; i++) {
          const x = i * big * 0.19;
          g.fillStyle = strip(g, x, 0, big * 0.12, 0, lightInk + "00", lightInk, lightInk, lightInk + "00");
          g.fillRect(x, -big, big * 0.12, big * 2);
        }
      });
    },

    // A jazz sleeve in pieces. The record turns; each hinged flap catches
    // on its own beat before it swings into the next composition.
    blocks(g, { W, H, way, phase }, t, jolt = 0) {
      solid(g);
      const m = Math.min(W, H), beat = clamp(jolt);
      const a = ink(way, way.a, 0.79), b = ink(way, way.b, 0.82), rim = ink(way, way.hero, 0.19);
      const shade = ink(way, "#000000", 0.55, 0.12);
      for (let i = 0; i < 4; i++) {
        const [n, p] = step(t, 3.4, i + phase * 9), spot = (k, q) => at(k * 7 + i * 13 + q, 31 + phase);
        const slide = (k) => lerp(spot(n - 1, k), spot(n, k), p);
        const x = W * ((i % 2) * 0.48 + 0.08 + slide(1) * 0.36);
        const y = H * ((i >> 1) * 0.5 + 0.07 + slide(2) * 0.36);
        const turn = (slide(3) - 0.5) * 2.4 + 0.031 * Math.sin(t * 0.73 + i);
        const r = m * (0.27 + 0.075 * at(i, 33)) * (1 + 0.045 * beat);
        g.save(); g.translate(x, y); g.rotate(turn);
        if (i === 0) {
          g.fillStyle = shade; g.fillRect(-r * 0.79, -r * 0.79, 1.8 * r, 1.8 * r);
          g.fillStyle = a; g.fillRect(-r * 0.9, -r * 0.9, 1.8 * r, 1.8 * r);
          g.fillStyle = way.ground; g.beginPath(); g.moveTo(-r * 0.9, -r * 0.9);
          g.arc(-r * 0.9, -r * 0.9, 1.37 * r, 0, Math.PI / 2); g.fill();
        } else if (i === 1) {
          g.fillStyle = b; g.fillRect(-r * 0.7, -r, 1.4 * r, r * 2);
          g.fillStyle = way.ground;
          for (let j = 0; j < 5; j++) g.fillRect(-r * 0.7, r * (j * 0.36 - 0.88), r * (j % 2 ? 0.92 : 1.2), r * 0.16);
        } else if (i === 2) {
          for (let j = 0; j < 6; j++) {
            g.rotate(-0.2); g.fillStyle = j % 3 === 1 ? rim : a;
            g.fillRect(0, -r * 1.34, r * 0.093, r * 2.7);
          }
        } else {
          g.rotate(t * 0.92);
          g.fillStyle = strip(g, -r, -r, 2 * r, 2 * r, shade, b, way.ground, b, shade);
          g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
          for (let j = 0; j < 10; j++) ring(g, 0, 0, r * (0.41 + 0.059 * j), r * 0.008, way.ground);
          ring(g, 0, 0, r * 0.2, r * 0.29, a);
          g.fillStyle = rim; g.beginPath(); g.arc(0, 0, r * 0.35, 0.05, 2.9); g.fill();
        }
        g.restore();
      }
    },

    // Fogged 35 mm stock. The strip stays fixed in the gate while the
    // sprockets slip by and a curved wash of light creeps under the edge.
    leak(g, { W, H, way, phase }, t, jolt = 0) {
      solid(g);
      const m = Math.min(W, H), big = Math.max(W, H), beat = clamp(jolt);
      const warm = ink(way, way.a, 0.92, 0.35), cool = ink(way, way.b, 0.78);
      const flare = ink(way, blend(way.hero, way.a, 0.49), 0.86, 0.42);
      const driftX = m * (0.12 + 0.068 * Math.sin(t * 0.47 + phase) + 0.028 * beat);
      g.save();
      if (Math.floor(phase * 7) % 2) { g.translate(W, 0); g.scale(-1, 1); }
      softly(g, W, H, (g) => {
        drift(g, cloud(cool), W, H, big, t * 9 + phase * 80, phase * 50, 0.36);
        lamp(g, lit(cool), W * (1 + 0.12 * Math.cos(t * 0.37)), H * 0.35, big * 0.91, 0.75);
        lamp(g, lit(warm), driftX, H * (0.65 + 0.2 * Math.sin(t * 0.28)), big * 1.13, 0.82);
        g.save(); g.translate(driftX, H * 0.52); g.rotate(0.17 * Math.cos(t * 0.45 + phase)); g.scale(1, big / m * 4);
        lamp(g, lit(flare), 0, 0, m * 0.38, 0.83);
        lamp(g, lit(flare), m * 0.12, m * 0.02, m * 0.088, 0.56);
        g.restore();
      });
      const pitch = Math.max(0.112 * m, H / 34), side = pitch * 0.78;
      g.fillStyle = way.ground; g.globalAlpha = 0.53; g.fillRect(0, 0, side, H);
      g.globalAlpha = 0.76; g.fillStyle = flare;
      for (let y = -pitch + wrap(t * 0.23 + phase, 1) * pitch; y < H; y += pitch) {
        g.fillRect(side * 0.23, y, side * 0.54, pitch * 0.37);
      }
      g.globalAlpha = 0.44;
      for (let i = 0; i < 3; i++) {
        const x = side + m * (0.01 + at(i, 27 + phase) * 0.23);
        g.fillRect(x, wrap(at(i, 14) + t * 0.16, 1.5) * H - H * 0.5, m * 0.002, H * 0.5);
      }
      dust(g, W, H, phase, t * 1.1, flare); g.restore();
    },

    // Dappled light. Project a swaying branch onto a skewed window of sun.
    // Paint the shadow at low resolution so even the finest stems have a penumbra.
    pane(g, { W, H, way, phase }, t, jolt = 0) {
      solid(g);
      const m = Math.min(W, H), dark = light(way.ground) < 0.5;
      const sun = ink(way, dark ? blend(way.a, way.hero, 0.29) : "#ffffff", 0.88, 0.24);
      const shade = ink(way, dark ? "#000000" : way.hero, 0.5, 0.16);
      g.fillStyle = strip(g, 0, 0, W, H, shade, way.ground, ink(way, way.b, 0.4));
      g.fillRect(0, 0, W, H);
      softly(g, W, H, (g) => {
        g.save(); g.translate(W * (0.47 + 0.055 * Math.sin(t * 0.11 + phase)), H * 0.49);
        g.transform(1, 0.17, -0.42, 1, 0, 0);
        const w = W * 0.39, h = H * 0.38, gap = m * 0.048;
        g.fillStyle = sun;
        for (const i of [-1, 0]) for (const j of [-1, 0]) g.fillRect(i * (w + gap) + gap / 2, j * (h + gap) + gap / 2, w, h);
        g.restore();
        g.fillStyle = shade; g.strokeStyle = shade; g.globalAlpha = 0.73;
        for (let i = 0; i < 5; i++) {
          const wind = 0.06 * Math.sin(t * 0.78 + phase + i) + 0.03 * Math.sin(t * 1.9 + i);
          g.save(); g.translate(W + m * 0.05, H * (0.16 + 0.21 * i));
          g.rotate(-0.12 + 0.84 * at(i, 41 + phase) + wind);
          const length = m * (0.41 + at(i, 7) * 0.46);
          g.lineWidth = m * 0.008;
          g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-length * 0.5, -length * 0.26, -length, 0); g.stroke();
          for (let j = 1; j <= 12; j++) {
            const u = j / 12;
            g.save(); g.translate(-length * u, -length * 0.52 * u * (1 - u));
            g.rotate((j % 2 ? -1 : 1) * (0.47 + 0.52 * at(j, i)) + u * wind * 1.9);
            const size = m * (0.23 - 0.14 * u) * (0.67 + 0.38 * at(j, 40 + i));
            g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-size * 0.58, size * 0.29, -size, 0);
            g.quadraticCurveTo(-size * 0.36, -size * 0.39, 0, 0); g.fill(); g.restore();
          }
          g.restore();
        }
      }, 2.5);
      dust(g, W, H, phase, t, ink(way, way.hero, 0.35 + 0.05 * clamp(jolt), 0.38));
    },

    // The roller drags torn registration marks through the scanning beam.
    // Stray toner, streaks and a badly aligned proof survive the next pass.
    copier(g, { W, H, way, phase }, t, jolt = 0) {
      solid(g);
      const m = Math.min(W, H), big = Math.max(W, H), n = Math.floor(t * 8), beat = clamp(jolt);
      const dirt = ink(way, way.b, 0.69), proof = ink(way, way.hero, 0.21);
      const glare = ink(way, way.a, 0.94, 0.36);
      drift(g, cloud(dirt), W, H, big * 0.72, phase * 300 + (n % 3) * 3, phase * 170 + (n % 2) * 3, 0.56);
      g.save(); g.translate(m * 0.013 * beat, 0);
      for (const x of [m * 0.091, W - m * 0.091]) for (const y of [m * 0.091, H - m * 0.091]) {
        ring(g, x, y, m * 0.027, m * 0.004, proof);
        g.fillStyle = proof;
        g.fillRect(x - m * 0.051, y, m * 0.102, m * 0.003);
        g.fillRect(x, y - m * 0.051, m * 0.003, m * 0.102);
      }
      for (let i = 0; i < 54; i++) {
        g.fillStyle = i % 4 ? dirt : proof;
        const w = i % 4 ? 0.027 : 0.063;
        g.fillRect((0.16 + 0.68 * i / 54) * W, m * 0.037, m * 0.003, m * w);
        g.fillRect((0.16 + 0.68 * i / 54) * W, H - m * 0.073, m * 0.009, m * 0.052 * at(i, 16));
      }
      g.translate(W * (phase > 3 ? 0.08 : 0.92), H * 0.69);
      g.rotate(-0.41);
      // A torn fragment of screening still clings to one corner.
      g.globalAlpha = 0.63;
      const dot = m * 0.009;
      g.beginPath();
      for (let i = -10; i <= 10; i++) {
        const half = Math.floor(Math.sqrt(105 - i * i));
        for (let j = -half; j <= half; j++) {
          const r = dot * (0.36 + 0.94 * at(i, j));
          g.moveTo(j * dot * 3 + r, i * dot * 3); g.arc(j * dot * 3, i * dot * 3, r, 0, TAU);
        }
      }
      g.fillStyle = proof; g.fill();
      g.restore();
      g.fillStyle = dirt;
      for (let i = 0; i < 13; i++) {
        g.globalAlpha = 0.25 + 0.45 * at(i, 51);
        const x = W * at(i, 52 + phase) + (at(n, i) - 0.5) * 2;
        g.fillRect(x, 0, m * (0.001 + 0.007 * at(i, 53)), H);
      }
      const x = W * (wrap(t * 0.24 + phase, 1.7) - 0.35), w = m * 0.24;
      g.fillStyle = strip(g, x - w, 0, w * 1.25, 0, glare + "00", glare + "38", glare + "8c", glare, glare + "00");
      g.globalAlpha = 0.6 + 0.14 * beat; g.fillRect(x - w, 0, w * 1.25, H);
      g.fillStyle = proof; g.globalAlpha = 0.84;
      for (let i = 0; i < 80; i++) g.fillRect(x, i * H / 80, m * (0.004 + 0.057 * at(i, n / 8) ** 4), H / 80 + 0.4);
      g.globalAlpha = 1;
    },
  };

  // Scenes made of light, metal, water or a screen. Nobody printed those, so they get a little film grain and no wear.
  const clean = new Set(["signs", "chrome", "ink", "projector", "shadows", "flaps", "lasers", "drive", "tracking", "film", "popups", "jelly", "beam", "deep", "prism", "ripple", "bloom", "tide", "lull", "lift", "lacquer", "satinWords", "spray", "sundown", "swarm", "marquee", "stitched", "kaleido", "shatter", "forge", "raster", "stickers", "arcade", "water", "aurora", "eclipse", "passing", "slowturn", "spill", "banners", "helix", "exposure", "pillars", "monolith", "downpour", "arena", "soundstage", "panorama"]);
  return { backdrops, wear: (kind, colour) => WEAR[kind] ? WEAR[kind](colour) : WEAR.print(colour), grain: (colour) => grain(colour), clean };
});
