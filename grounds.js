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
  const haze = board(1), hz = haze.getContext("2d"), SMALL = 5, SPILL = 0.07;
  function softly(g, W, H, paint) {
    const x = W * SPILL, y = H * SPILL, w = Math.ceil((W + 2 * x) / SMALL), h = Math.ceil((H + 2 * y) / SMALL);
    if (haze.width !== w || haze.height !== h) { haze.width = w; haze.height = h; }
    hz.setTransform(1, 0, 0, 1, 0, 0); hz.globalAlpha = 1; hz.clearRect(0, 0, w, h); hz.setTransform(1 / SMALL, 0, 0, 1 / SMALL, x / SMALL, y / SMALL);
    hz.save(); paint(hz); hz.restore(); g.drawImage(haze, -x, -y, w * SMALL, h * SMALL);
  }
  // Something that never moves is painted once.
  const still = new Map();
  function once(g, key, W, H, paint) {
    const k = `${key} ${W} ${H}`, z = Math.min(2, Math.hypot(g.getTransform().a, g.getTransform().b) || 1), x = W * SPILL;
    if (!still.has(k)) { if (still.size > 5) still.clear(); const c = document.createElement("canvas"); c.width = Math.ceil((W + 2 * x) * z); c.height = Math.ceil(H * z); const o = c.getContext("2d"); o.setTransform(z, 0, 0, z, x * z, 0); paint(o); still.set(k, c); }
    g.drawImage(still.get(k), -x, 0, W + 2 * x, H);
  }
  // The cards rearrange themselves every few seconds, and go at slightly different times.
  const step = (t, every, i) => { const u = t / every + at(i, 40), n = Math.floor(u); return [n, spring((u - n) * every, 7, 0.24)]; };

  const backdrops = {
    // Pop: halftone dots swelling round a light that wanders past.
    dots(g, { W, H, way, phase }, t, jolt) {
      solid(g); const m = Math.min(W, H), cell = m / 15, far = Math.max(W, H) * 0.7, lx = W * (0.5 + 0.55 * Math.sin(t * 0.23 + phase)), ly = H * (0.5 + 0.55 * Math.cos(t * 0.19 + phase * 1.7)), tilt = 0.4;
      softly(g, W, H, (g) => lamp(g, lit(near(way, light(way.ground) > 0.6 ? "#ffffff" : way.a, 0.5)), W - lx, H - ly, far * 1.9, 0.5));
      g.save(); g.translate(W / 2, H / 2); g.rotate(tilt); const cx = (lx - W / 2) * Math.cos(tilt) + (ly - H / 2) * Math.sin(tilt), cy = (ly - H / 2) * Math.cos(tilt) - (lx - W / 2) * Math.sin(tilt), n = Math.ceil(far / cell);
      g.fillStyle = near(way, way.b, 0.55); g.beginPath();
      for (let j = Math.floor((cy - far) / cell); j <= (cy + far) / cell; j++) for (let i = Math.floor((cx - far) / cell); i <= (cx + far) / cell; i++) { const x = i * cell, y = j * cell, r = cell * 0.62 * (1 - Math.hypot(x - cx, y - cy) / far) ** 1.3 * (1 + 0.22 * jolt + 0.12 * Math.sin(t * 1.4 - (i + j) * 0.35)); if (!(r > cell * 0.05)) continue; const px = W / 2 + x * Math.cos(tilt) - y * Math.sin(tilt), py = H / 2 + x * Math.sin(tilt) + y * Math.cos(tilt); if (px < -cell * 2 || px > W + cell * 2 || py < -cell * 2 || py > H + cell * 2) continue; g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
      if (n) g.fill(); g.restore();
    },
    // Heavy: smoke, lit from underneath.
    smoke(g, { W, H, way, phase }, t, jolt) {
      solid(g); const big = Math.max(W, H);
      softly(g, W, H, (g) => {
        lamp(g, lit(near(way, way.a, 0.75)), W * (0.5 + 0.2 * Math.sin(t * 0.3 + phase)), H * 1.05, big * 1.5, 0.55 + 0.3 * jolt);
        drift(g, cloud(near(way, way.b, 0.8)), W, H, big * 1.25, t * W * 0.022 + phase * 99, -t * H * 0.05, 0.6); drift(g, cloud(near(way, light(way.ground) > 0.5 ? way.hero : "#000000", 0.45)), W, H, big * 0.8, -t * W * 0.035, -t * H * 0.08 + phase * 60, 0.42);
      });
    },
    // Hip-hop: a wall that's been pasted over for years.
    paste(g, { W, H, way, phase }, t, jolt) {
      solid(g); const m = Math.max(W, H), dark = light(way.ground) < 0.5;
      for (let i = 0; i < 9; i++) {
        const w = m * (0.22 + 0.24 * at(i, 1 + phase)), h = m * (0.16 + 0.24 * at(i, 2 + phase)), x = W * (1.2 * at(i, 3 + phase) - 0.1) + Math.sin(t * 0.2 + i) * m * 0.006, y = H * (1.2 * at(i, 4 + phase) - 0.1) - t * 0;
        g.save(); g.translate(x, y); g.rotate((at(i, 5 + phase) - 0.5) * 0.36 + 0.004 * Math.sin(t * 0.9 + i * 2) + 0.006 * jolt * (i % 2 ? 1 : -1));
        const edge = () => { g.beginPath(); for (let k = 0; k <= 9; k++) g.lineTo((k / 9 - 0.5) * w, -h / 2 + (at(k + i * 20, 6) - 0.5) * m * 0.012); for (let k = 9; k >= 0; k--) g.lineTo((k / 9 - 0.5) * w, h / 2 + (at(k + i * 20, 7) - 0.5) * m * 0.03); g.closePath(); };
        g.save(); g.translate(m * 0.004, m * 0.006); g.fillStyle = "rgba(0,0,0,.16)"; edge(); g.fill(); g.restore();
        g.fillStyle = near(way, [way.b, way.a, dark ? "#ffffff" : "#000000"][i % 3], [0.34, 0.2, 0.07][i % 3]); edge(); g.fill(); g.strokeStyle = near(way, "#ffffff", dark ? 0.22 : 0.5); g.lineWidth = m * 0.0016; g.stroke(); g.restore();
      }
      softly(g, W, H, (g) => {
        drift(g, cloud(near(way, "#000000", 0.6)), W, H, m * 0.9, phase * 200 + t * 3, phase * 90, dark ? 0.4 : 0.22);
        lamp(g, lit(near(way, dark ? way.a : "#ffffff", 0.5)), W * (0.5 + 0.5 * Math.sin(t * 0.35 + phase)), H * 0.1, m * 1.1, 0.3 + 0.2 * jolt);
      });
    },
    // Country: the boards of a barn, with the light moving over them.
    boards(g, { W, H, way, phase }, t) {
      solid(g); const n = H > W ? 7 : 5, h = H / n, big = Math.max(W, H), dark = light(way.ground) < 0.5, fibre = WEAR.wood(near(way, dark ? "#ffffff" : "#000000", 0.3));
      once(g, `boards ${way.ground} ${way.b}`, W, H, (g) => { for (let i = -1; i <= n; i++) {
        g.fillStyle = near(way, i % 2 ? way.b : "#000000", i % 2 ? 0.16 + 0.12 * at(i, 21) : 0.03 + 0.05 * at(i, 21)); g.fillRect(-W * 0.1, i * h, W * 1.2, h + 1);
        g.save(); g.beginPath(); g.rect(-W * 0.1, i * h, W * 1.2, h); g.clip(); g.globalAlpha = 0.55; for (let x = -at(i, 22) * h * 6 - W * 0.1; x < W * 1.1; x += h * 6) g.drawImage(fibre, x, i * h - at(i, 23) * h, h * 6, h * 2.4); g.restore();
        g.fillStyle = `rgba(0,0,0,${dark ? 0.5 : 0.2})`; g.fillRect(-W * 0.1, i * h - 1, W * 1.2, Math.max(2, h * 0.02)); g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(-W * 0.1, i * h + h * 0.02, W * 1.2, 1.5);
      } });
      softly(g, W, H, (g) => lamp(g, lit(near(way, dark ? blend(way.a, "#ffd9a0", 0.4) : "#fff4d8", 0.7)), W * (0.5 + 0.55 * Math.sin(t * 0.22 + phase)), H * (0.35 + 0.2 * Math.cos(t * 0.17)), big * 1.3, 0.55));
    },
    // Jazz: cut paper that keeps changing its mind about where to be.
    blocks(g, { W, H, way, phase }, t, jolt) {
      solid(g); const m = Math.min(W, H), inks = [near(way, way.b, 0.5), near(way, way.a, 0.36), near(way, way.hero, 0.1)];
      for (let i = 0; i < 4; i++) {
        const [n, p] = step(t, 3.4, i + phase * 9), spot = (k, q) => at(k * 7 + i * 13 + q, 31 + phase), x = lerp(spot(n - 1, 1), spot(n, 1), p) * W, y = lerp(spot(n - 1, 2), spot(n, 2), p) * H, turn = (lerp(Math.floor(spot(n - 1, 3) * 4), Math.floor(spot(n, 3) * 4), p) * Math.PI) / 2, s = m * (0.42 + 0.3 * at(i, 33)) * (1 + 0.04 * jolt);
        g.fillStyle = inks[i % 3]; g.save(); g.translate(x, y); g.rotate(turn + 0.03 * Math.sin(t * 0.7 + i)); g.beginPath();
        if (i === 0) { g.moveTo(-s / 2, -s / 2); g.arc(-s / 2, -s / 2, s, 0, Math.PI / 2); } else if (i === 1) g.arc(0, 0, s * 0.42, 0, TAU); else if (i === 2) for (let k = 0; k < 5; k++) g.rect(-s * 0.7, (k - 2.5) * s * 0.17, s * 1.4, s * 0.085); else g.rect(-s * 0.16, -s, s * 0.32, s * 2);
        g.fill(); g.restore();
      }
    },
    // Indie: light getting into the camera.
    leak(g, { W, H, way, phase }, t, jolt) {
      solid(g); const big = Math.max(W, H), dark = light(way.ground) < 0.5, warm = near(way, blend(way.a, "#ff8a4c", 0.35), 0.75), other = near(way, way.b, 0.7);
      softly(g, W, H, (g) => {
        drift(g, cloud(near(way, dark ? "#000000" : "#ffffff", 0.5)), W, H, big * 1.3, t * 9 + phase * 80, phase * 50, 0.4);
        const side = Math.floor(phase * 7) % 2; g.save(); g.translate(W / 2, H / 2); g.rotate(0.34 * (side ? 1 : -1) + 0.07 * Math.sin(t * 0.24)); g.scale(1, 3.2);
        const x = W * (side ? 0.52 : -0.52); lamp(g, lit(warm), x + W * 0.13 * Math.sin(t * 0.5 + phase), 0, big * 0.85, 0.75 + 0.14 * Math.sin(t * 2.3) + 0.1 * jolt); lamp(g, lit(blend(warm, "#fff0c0", 0.5)), x * 1.12 + W * 0.05 * Math.sin(t * 0.8), 0, big * 0.36, 0.55); lamp(g, lit(other), -x + W * 0.12 * Math.cos(t * 0.37), 0, big * 0.75, 0.55); g.restore();
      });
    },
    // Quiet: late sun through a window, and something growing outside it.
    pane(g, { W, H, way, phase }, t) {
      solid(g); const big = Math.max(W, H), m = Math.min(W, H), dark = light(way.ground) < 0.5, sun = near(way, dark ? way.a : "#fffaf0", dark ? 0.35 : 0.85), shade = near(way, dark ? "#000000" : way.hero, dark ? 0.35 : 0.13);
      const v = g.createLinearGradient(0, 0, W, H); v.addColorStop(0, shade); v.addColorStop(1, near(way, way.b, 0.25)); g.fillStyle = v; g.fillRect(-W, -H, W * 3, H * 3);
      g.save(); g.translate(W * (0.42 + 0.03 * Math.sin(t * 0.11 + phase)), H * 0.5); g.transform(1, 0.16, -0.42, 1, 0, 0); const w = big * 0.23, h = m * 0.42, gap = m * 0.035;
      // Soft at the edges, as shadows are once they've crossed a room.
      for (const [grow, a] of [[m * 0.018, 0.3], [m * 0.007, 0.4], [0, 0.75]]) { g.globalAlpha = a; g.fillStyle = sun; for (const i of [-1, 0]) for (const j of [-1, 0]) g.fillRect(i * (w + gap) + gap / 2 - grow, j * (h + gap) + gap / 2 - grow, w + grow * 2, h + grow * 2); }
      g.restore(); g.fillStyle = shade;
      for (let i = 0; i < 26; i++) { const wind = Math.sin(t * 0.9 + i * 0.4) + 0.5 * Math.sin(t * 2.1 + i), x = W * (0.55 + 0.5 * at(i, 61)) + wind * m * 0.01, y = H * (0.05 + 0.7 * at(i, 62)); g.globalAlpha = 0.32; g.beginPath(); g.ellipse(x, y, m * (0.05 + 0.05 * at(i, 63)), m * 0.018, at(i, 64) * 1.6 - 0.2 + wind * 0.07, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    },
    // Punk: the copier's own dirt, and its lamp going past.
    copier(g, { W, H, way, phase }, t, jolt) {
      solid(g); const big = Math.max(W, H), dark = light(way.ground) < 0.5, n = Math.floor(t * 8), dirt = near(way, dark ? way.b : way.hero, dark ? 0.6 : 0.26);
      drift(g, cloud(dirt), W, H, big * 0.72, phase * 300 + (n % 3) * 4, phase * 170 + (n % 2) * 5, 0.5);
      g.fillStyle = dirt; for (let i = 0; i < 7; i++) { g.globalAlpha = 0.25 + 0.4 * at(i, 51); g.fillRect(W * at(i, 52 + phase) + (at(n, i) - 0.5) * 3, -H * 0.1, big * (0.001 + 0.004 * at(i, 53)), H * 1.2); }
      const x = W * (wrap(t * 0.24 + phase, 1.7) - 0.35), w = W * 0.2, bar = g.createLinearGradient(x - w, 0, x + w * 0.25, 0), glare = near(way, dark ? way.a : "#ffffff", 0.75); bar.addColorStop(0, `${glare}00`); bar.addColorStop(0.8, glare); bar.addColorStop(1, `${glare}00`);
      g.globalAlpha = 0.55 + 0.25 * jolt; g.fillStyle = bar; g.fillRect(x - w, -H * 0.1, w * 1.25, H * 1.2); g.globalAlpha = 1;
    },
  };

  // Scenes made of light, metal, water or a screen. Nobody printed those, so they get a little film grain and no wear.
  const clean = new Set(["signs", "chrome", "ink", "projector", "shadows", "flaps", "lasers", "drive", "tracking", "film", "popups", "jelly", "beam", "deep", "prism", "ripple", "bloom", "tide", "lull", "lift", "lacquer", "satinWords", "spray", "sundown", "swarm", "marquee", "stitched", "kaleido", "shatter", "forge", "raster", "stickers", "arcade", "water", "aurora", "eclipse", "passing", "slowturn", "spill", "banners", "helix", "exposure", "pillars", "monolith", "downpour", "arena"]);
  return { backdrops, wear: (kind, colour) => WEAR[kind] ? WEAR[kind](colour) : WEAR.print(colour), grain: (colour) => grain(colour), clean };
});
