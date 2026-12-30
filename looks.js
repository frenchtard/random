// Complete looks: lettering, colour, what's behind the words and how the sheet is finished, all from one place and time.
// A song picks one that suits its genre and its vibe, so two pop songs needn't look related.
"use strict";
Show.look(({ clamp, lerp, out, inOut, TAU, dice, blend, light, glow, lamp, ink, letters, clock }) => {
  const solid = (g) => (g.globalCompositeOperation = "source-over");
  const wrap = (v, n = 1) => ((v % n) + n) % n, at = (i, k) => wrap(Math.sin(i * 127.1 + k * 311.7) * 43758.5);
  const lights = new Map(), lit = (c) => { if (!lights.has(c)) { if (lights.size > 30) lights.clear(); lights.set(c, glow(c)); } return lights.get(c); };
  const near = (way, c, p) => blend(way.ground, c, p);
  // Where a slow, stepping movement has got to: it waits, then goes.
  const step = (t, every, off) => { const n = Math.floor(t / every + off), f = wrap(t / every + off); return [n, inOut(clamp((f - 0.72) / 0.28))]; };
  // Things too slow to draw on every frame.
  const kept = new Map();
  function keep(key, w, h, paint) { if (!kept.has(key)) { if (kept.size > 18) kept.clear(); const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); paint(c.getContext("2d")); kept.set(key, c); } return kept.get(key); }
  // The cover's two hues, or the genre's accent if it's black and white.
  const hues = ({ h1, h2, c, tint }, spot) => (c ? [h1, h2, Math.max(0.6, c)] : [tint ?? spot[0], tint ?? spot[0], 0.9 * spot[1]]);
  const olive = (h) => (h > 82 && h < 128 ? 74 : h);
  const rust = (h) => (h > 36 && h < 128 ? 30 : h); // and a dark orange is mud
  const small = (g, face, size) => { g.font = letters(face, size); g.textBaseline = "alphabetic"; };

  const looks = {};

  /* ---------- Riso ---------- */
  // Two spot inks on cheap paper. Where they overlap there's a third for nothing, and they never quite line up.
  const HALF = 620;
  const dotted = (colour, kind) => keep(`dot${colour}${kind}`, HALF, HALF, (g) => {
    g.fillStyle = colour; g.translate(HALF / 2, HALF / 2); g.rotate(kind ? 0.26 : 0.78); const s = 13, n = Math.ceil(HALF / s);
    g.beginPath(); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) { const x = (a + (b % 2) / 2) * s, y = b * s * 0.866, d = Math.hypot(x, y) / (HALF / 2 - s); if (d > 1) continue; const v = kind ? clamp(0.5 + y / HALF * 1.5) : 1.02 - d * 0.75, r = s * 0.74 * Math.sqrt(clamp(v)); if (r > 0.6) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } } g.fill();
  });
  looks.riso = {
    name: "Riso print", genres: { pop: 1, indie: 1.2, groove: 0.8, punk: 0.7, country: 0.4, retro: 0.5 }, vibes: { sunny: 1.6, party: 1.2, flirty: 1.2, tender: 1, sad: 0.5 },
    casts: [{ loud: ["any", "bagel"], voice: "jost", odd: "brush" }, { loud: ["bowlby", "abril"], voice: "marker", odd: "any" }], needs: ["jost"],
    wear: "copy", wipes: ["cut", "side", "pan", "up", "twist"], odds: { cutout: 1.6, crowd: 1.3, wheel: 1.3, tunnel: 0.5, signs: 0.2, marquee: 0.3, melt: 0.4 },
    ways(colour, spot) {
      const [h1, h2, c] = hues(colour, spot), far = colour.c && Math.abs(((h2 - h1 + 540) % 360) - 180) < 40 ? (h1 + 150) % 360 : h2, paper = ink(0.955, 0.018, 85), hot = ink(0.72, 0.21 * c, h1), cool = ink(0.66, 0.16 * c, far), deep = ink(0.33, 0.14 * c, far);
      return [{ ground: paper, hero: deep, a: hot, b: ink(0.83, 0.13 * c, far), mode: "multiply" }, { ground: deep, hero: paper, a: ink(0.6, 0.2 * c, h1), b: ink(0.45, 0.15 * c, far), mode: "screen" }, { ground: ink(0.8, 0.16 * c, h1), hero: deep, a: ink(0.75, 0.15 * c, far), b: paper, mode: "multiply" }, { ground: ink(0.86, 0.1 * c, far), hero: ink(0.32, 0.13 * c, h1), a: hot, b: cool, mode: "multiply" }];
    },
    backdrop(g, { W, H, way, phase }, t, jolt, v = 0.4) {
      const big = Math.max(W, H), dark = light(way.ground) < 0.4; g.globalCompositeOperation = dark ? "screen" : "multiply"; const one = near(way, way.a, dark ? 0.75 : 0.8), two = near(way, way.b, 0.8);
      const s = big * (0.52 + 0.2 * v + 0.02 * jolt), side = phase % 2 > 1 ? 1 : -1; g.drawImage(dotted(one, 0), W * (0.5 + side * 0.3) - s / 2 + W * 0.05 * Math.sin(t * 0.3 + phase), H * 0.34 - s / 2 + H * 0.04 * Math.cos(t * 0.24), s, s);
      g.save(); g.translate(W * (0.5 - side * 0.32) + W * 0.04 * Math.cos(t * 0.21), H * 0.86); g.rotate(t * 0.05 * side); const q = big * (0.62 + 0.22 * v); g.drawImage(dotted(two, 1), -q / 2, -q / 2, q, q); g.restore(); solid(g);
    },
    // The marks a printer lines the sheets up by, and a strip of each ink.
    finish(g, { W, way }, t, info, H) {
      const m = Math.min(W, H), r = m * 0.016, e = m * 0.045; g.strokeStyle = way.hero; g.globalAlpha = 0.7; g.lineWidth = Math.max(1, m * 0.0018);
      for (const [x, y] of [[W - e, e], [e, H - e]]) for (const [dx, dy] of [[0, 0], [r * 0.16, r * 0.1]]) { g.beginPath(); g.arc(x + dx, y + dy, r * 0.55, 0, TAU); g.moveTo(x - r + dx, y + dy); g.lineTo(x + r + dx, y + dy); g.moveTo(x + dx, y - r + dy); g.lineTo(x + dx, y + r + dy); g.stroke(); }
      [way.a, way.b, way.hero].forEach((c, i) => { g.fillStyle = c; g.globalAlpha = 0.95; g.fillRect(W - e - r * (3.4 - i * 1.15) - r, H - e - r * 0.5, r, r); });
    },
  };

  /* ---------- Swiss ---------- */
  // One family of type, one accent, everything on the grid. It keeps the time in the corner.
  looks.swiss = {
    name: "Swiss poster", genres: { neon: 1.1, pop: 1, indie: 1, hyper: 0.6, street: 0.7, jazz: 0.5 }, vibes: { party: 0.8, fierce: 1, sunny: 0.6, dark: 0.6, sad: 0.5 },
    casts: [{ loud: ["any", "any"], voice: "jost", odd: "jost" }, { loud: ["anton", "any"], voice: "jost", odd: "any" }], needs: ["jost"],
    glass: true, wipes: ["side", "drop", "cut", "blinds", "stairs", "lift"], sway: false, hits: ["whip", "stamp", "slam", "rise", "plunge", "launch"], odds: { columns: 2, march: 1.8, chase: 1.4, stack: 1.5, ribbon: 0.2, wheel: 0.6, crossword: 1.4, stitched: 0, marquee: 0.2, kaleido: 0.3, melt: 0.2, signs: 0.2 },
    ways(colour, spot) {
      const [h1, h2, c] = hues(colour, spot), hot = ink(0.62, 0.22 * c, olive(h1)), other = ink(0.5, 0.19 * c, olive(h2)), white = "#f5f4f0", black = "#0f0f10";
      return [{ ground: white, hero: black, a: hot, b: ink(0.84, 0.02, h1), mode: "multiply" }, { ground: black, hero: white, a: ink(0.55, 0.22 * c, olive(h1)), b: "#2c2c2f", mode: "screen" }, { ground: ink(0.68, 0.21 * c, h1), hero: black, a: white, b: ink(0.78, 0.15 * c, h1), mode: "multiply" }, { ground: ink(0.44, 0.18 * c, rust(h2)), hero: white, a: other, b: ink(0.34, 0.14 * c, rust(h2)), mode: "screen" }];
    },
    backdrop(g, { W, H, way, phase }, t, jolt, v = 0.4) {
      solid(g); const m = Math.min(W, H), big = Math.max(W, H), cell = big / 6; g.fillStyle = near(way, way.hero, 0.16); for (let i = 0; i <= 6; i++) { g.fillRect((W > H ? i * cell : (i * W) / 6) - 0.5, -H, 1.2, H * 3); }
      // One big shape that turns by quarters, and a bar that measures things.
      const [n, p] = step(t, 4.2, phase), q = (lerp(n, n + 1, p) * Math.PI) / 2, R = m * (0.5 + 0.22 * v + 0.015 * jolt), px = (k) => W * (0.2 + 0.6 * at(k, 3)), py = (k) => H * (0.25 + 0.5 * at(k, 4));
      g.save(); g.translate(lerp(px(n), px(n + 1), p), lerp(py(n), py(n + 1), p)); g.rotate(q); g.fillStyle = near(way, way.a, 0.55); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, 0, Math.PI / 2 + Math.PI * 0.5 * clamp(v * 1.4)); g.fill(); g.restore();
      const y = H * lerp(at(n, 6), at(n + 1, 6), p); g.fillStyle = near(way, way.b, 0.85); g.fillRect(-W, y, W * 3, m * (0.05 + 0.05 * v));
    },
    finish(g, { W, H, way }, t, info) {
      const m = Math.min(W, H), e = m * 0.045, s = Math.max(10, m * 0.021); g.fillStyle = way.hero; g.globalAlpha = 0.85; small(g, "jost", s); g.fillRect(e, e, W - e * 2, Math.max(1, m * 0.002)); g.fillRect(e, e, (W - e * 2) * clamp((info.at ?? t) / info.duration), m * 0.006);
      g.textAlign = "left"; g.fillText(info.title.slice(0, 34), e, e + s * 1.6); g.textAlign = "right"; g.fillText(clock(info.at ?? t), W - e, e + s * 1.6); g.textAlign = "start";
    },
  };

  /* ---------- Supergraphic ---------- */
  // Stripes that run round a room and over its furniture, about 1974.
  looks.super = {
    name: "Supergraphic", genres: { groove: 1.3, retro: 1, pop: 0.9, country: 0.7, silk: 0.6, indie: 0.5 }, vibes: { sunny: 1.6, flirty: 1.1, tender: 1.1, party: 1.1, sultry: 0.6 },
    casts: [{ loud: ["shrikhand", "chango"], voice: "righteous", odd: "bagel" }, { loud: ["righteous", "shrikhand"], voice: "yellowtail", odd: "chango" }, { loud: ["bagel", "abril"], voice: "righteous", odd: "yellowtail" }],
    wear: "print", wipes: ["iris", "side", "pan", "twist", "up"], hits: ["swing", "punch", "rise", "stamp", "squash", "launch"], odds: { ribbon: 1.6, wheel: 1.4, echo: 1.3, march: 0.6, signs: 0.3, shatter: 0.1, crossword: 0.5 },
    ways(colour, spot) {
      const [h1, , c] = hues(colour, spot), warm = lerp(((h1 + 180) % 360) - 180, 50, 0.35), k = Math.max(0.75, c), gold = Math.min(warm + 38, 82), cream = ink(0.93, 0.045, 85), brown = ink(0.28, 0.07, warm);
      return [{ ground: cream, hero: brown, a: ink(0.68, 0.18 * k, warm), b: ink(0.82, 0.15 * k, gold), mode: "multiply" }, { ground: brown, hero: cream, a: ink(0.58, 0.18 * k, warm), b: ink(0.7, 0.15 * k, gold), mode: "screen" }, { ground: ink(0.81, 0.15 * k, gold), hero: brown, a: ink(0.62, 0.19 * k, warm), b: cream, mode: "multiply" }, { ground: ink(0.5, 0.16 * k, warm - 8), hero: cream, a: ink(0.74, 0.15 * k, gold), b: brown, mode: "screen" }];
    },
    backdrop(g, { W, H, way, phase }, t, jolt, v = 0.4) {
      solid(g); const m = Math.min(W, H), big = Math.max(W, H), side = phase % 2 > 1 ? 1 : -1, bands = [near(way, way.a, 0.72), near(way, way.b, 0.72), near(way, blend(way.a, way.hero, 0.35), 0.6), near(way, way.b, 0.4)], w = m * (0.055 + 0.03 * v + 0.004 * jolt), run = clamp(0.35 + 0.65 * out(clamp(v * 1.5)));
      g.save(); if (side < 0) { g.translate(W, 0); g.scale(-1, 1); } g.lineWidth = w + 1; g.lineCap = "butt"; g.lineJoin = "round";
      // Down one wall, round the corner, along, and up again. More of it with every chorus.
      const x0 = W * 0.16, y0 = H * (0.62 + 0.03 * Math.sin(t * 0.23)), r = m * 0.24, long = H + W * 1.4 + r; bands.forEach((c, i) => { const o = (i - 1.5) * w, R = r - o; g.strokeStyle = c; const p = new Path2D(); p.moveTo(x0 + o, -H * 0.2); p.lineTo(x0 + o, y0 - r); p.arc(x0 + r, y0 - r, Math.max(1, R), Math.PI, Math.PI / 2, true); p.lineTo(W * 0.72, y0 - o); p.arc(W * 0.72, y0 - r * 1.15 - o, r * 1.15, Math.PI / 2, -0.25 + 0.05 * Math.sin(t * 0.4), true); p.lineTo(W * 1.4, H * 0.1 - o); g.setLineDash([long * run * (1 - i * 0.03), long * 4]); g.stroke(p); }); g.setLineDash([]);
      const R = big * (0.13 + 0.09 * v) * (1 + 0.03 * jolt); for (let i = 0; i < 3; i++) { g.fillStyle = bands[i]; g.beginPath(); g.arc(W * 0.8, H * 0.18, R * (1 - i * 0.28), 0, TAU); g.fill(); } g.restore();
    },
  };

  /* ---------- Cut paper ---------- */
  // Film titles from the fifties: black, one colour, and somebody in a hurry with the scissors.
  function jag(g, points, roll, m) { g.beginPath(); points.forEach(([x, y], i) => { const [a, b] = points[(i + 1) % points.length]; for (let k = 0; k < 4; k++) { const f = k / 4, j = k ? m * 0.012 : 0; g.lineTo(lerp(x, a, f) + (roll() - 0.5) * j, lerp(y, b, f) + (roll() - 0.5) * j); } }); g.closePath(); g.fill(); }
  looks.scissors = {
    name: "Cut paper", genres: { jazz: 1.1, heavy: 0.8, street: 0.8, punk: 0.8, retro: 0.8, indie: 0.7, pop: 0.6 }, vibes: { dark: 1.7, fierce: 1.3, sad: 0.9, sultry: 1, party: 0.5 },
    casts: [{ loud: ["bowlby", "gothic"], voice: "grace", odd: "climate" }, { loud: ["any", "gothic"], voice: "marker", odd: "bowlby" }],
    wear: "print", wipes: ["cut", "side", "drop", "jaws", "down"], hits: ["stamp", "skid", "hurl", "slam", "plunge", "tumble"], odds: { cutout: 1.8, slam: 1.3, shatter: 1.5, dominoes: 1.4, pile: 1.4, signs: 0.2, marquee: 0.1, globe: 0.2, stitched: 0.8, swarm: 0.4 },
    ways(colour, spot) {
      const [h1, h2, c] = hues(colour, spot), k = Math.max(0.8, c), hot = ink(0.6, 0.21 * k, olive(h1)), black = "#121013", bone = "#f1ebdc", other = ink(0.72, 0.16 * k, olive(h2));
      return [{ ground: bone, hero: black, a: hot, b: other, mode: "multiply" }, { ground: black, hero: bone, a: hot, b: ink(0.42, 0.15 * k, rust(h2)), mode: "source-over" }, { ground: ink(0.65, 0.2 * k, olive(h1)), hero: black, a: bone, b: other, mode: "multiply" }, { ground: ink(0.47, 0.16 * k, rust(h2)), hero: bone, a: black, b: hot, mode: "source-over" }];
    },
    backdrop(g, { W, H, way, phase }, t, jolt, v = 0.4) {
      solid(g); const m = Math.min(W, H), dark = light(way.ground) < 0.5, inks = [near(way, dark ? way.a : way.hero, dark ? 0.62 : 0.24), near(way, way.b, 0.6), near(way, way.a, 0.75)], n = 2 + Math.round(3 * v), f = Math.floor(t * 6);
      // Slabs shoved in from the edges. They jump, because that's how it was filmed.
      for (let i = 0; i < n; i++) { const [k, p] = step(t, 3.6 + i * 0.7, i * 0.37 + phase), reach = (q) => 0.16 + 0.3 * at(q + i * 7, 9) * (0.6 + 0.7 * v), d = lerp(reach(k), reach(k + 1), Math.round(p * 5) / 5) + 0.02 * jolt, across = at(i, 11 + Math.floor(phase * 9)), wide = 0.1 + 0.16 * at(i, 12), edge = (i + Math.floor(phase * 5)) % 4, lean = (at(i, 13) - 0.5) * 0.3, roll = dice(i * 77 + (f % 3)); g.fillStyle = inks[i % 3];
        const P = [[-0.1, across - wide], [d, across - wide * 0.55 + lean * d], [d * 0.9, across + wide * 0.6 + lean * d], [-0.1, across + wide]].map(([a, b]) => (edge === 0 ? [a, b] : edge === 1 ? [1 - a, b] : edge === 2 ? [b, a] : [b, 1 - a])).map(([x, y]) => [x * W, y * H]); jag(g, P, roll, m); }
    },
  };

  /* ---------- Phosphor ---------- */
  // A green screen, or whichever colour the cover leaves switched on.
  looks.phosphor = {
    name: "Phosphor", genres: { neon: 1, hyper: 1, street: 0.5, heavy: 0.3 }, vibes: { dark: 1.5, sad: 0.9, fierce: 1, party: 0.4, dreamy: 0.6 }, glass: true,
    casts: [{ loud: ["jersey", "vt"], voice: "vt", odd: "silkscreen" }, { loud: ["silkscreen", "jersey"], voice: "vt", odd: "michroma" }], needs: ["vt"],
    wipes: ["blinds", "cut", "drop", "tiles", "stairs"], hits: ["punch", "whip", "stamp", "unfold", "plunge"], odds: { march: 1.6, columns: 1.6, flaps: 1.4, swarm: 1.5, crossword: 1.4, stitched: 0, ribbon: 0.2, cutout: 0.1, melt: 0.5, signs: 0.6, ink: 0.2, origami: 0.1, emboss: 0, vellum: 0, typed: 0.4, mobile: 0.1, sunpatch: 0.2, fogged: 0.2 },
    ways(colour, spot) {
      const [h1, , c] = hues(colour, spot), k = Math.max(0.75, c), w = (g, h, a, b, d = 0) => ({ ground: ink(g, 0.035 * k, h1 + d), hero: ink(h, 0.16 * k, h1 + d), a: ink(a, 0.17 * k, h1 + d), b: ink(b, 0.09 * k, h1 + d), mode: "screen" });
      return [w(0.17, 0.88, 0.52, 0.32), w(0.12, 0.84, 0.46, 0.26), w(0.24, 0.92, 0.56, 0.38), w(0.15, 0.86, 0.5, 0.3, 14)];
    },
    backdrop(g, { W, H, way, phase }, t, jolt, v = 0.4) {
      const m = Math.min(W, H), s = m * 0.034, rows = Math.ceil(H / (s * 1.25)); small(g, "vt", s * 1.2); g.fillStyle = near(way, way.a, 0.42 + 0.2 * v);
      // It's listing what's in its memory. Only numbers and marks: a lyric back here would read as a hidden message.
      const top = Math.floor(t * (2 + 5 * v)), wide = Math.ceil(W / (s * 0.5)); for (let i = 0; i < rows; i++) { const n = i + top, len = Math.floor(wide * (0.15 + 0.75 * at(n, 41) ** 2)); if (at(n, 42) < 0.25) continue; let line = `${String(n * 16 % 65536).padStart(5, "0")}  `; for (let k = 0; line.length < len; k++) line += k % 9 === 8 ? "  " : `${String(Math.floor(at(n + k * 7, 44) * 100)).padStart(2, "0")} `; g.fillText(line.slice(0, len), s * 0.6 + (at(n, 43) > 0.6 ? s * 3 : 0), (i + 1) * s * 1.25); }
      solid(g); lamp(g, lit(near(way, way.a, 0.55)), W / 2, H / 2, Math.max(W, H) * 1.1, 0.3 + 0.2 * jolt);
    },
    finish(g, { W, H, way }, t, info, F) {
      g.fillStyle = "#000"; g.globalAlpha = 0.24; const s = Math.max(3, Math.round(F / 260)); g.beginPath(); for (let y = 0; y < F; y += s) g.rect(0, y, W, s * 0.42); g.fill();
      const y = F * (wrap(t * 0.13) * 1.5 - 0.25), bar = g.createLinearGradient(0, y - F * 0.12, 0, y + F * 0.02); bar.addColorStop(0, `${way.a}00`); bar.addColorStop(1, way.a); g.globalAlpha = 0.13; g.fillStyle = bar; g.fillRect(0, y - F * 0.12, W, F * 0.14);
      const v = g.createRadialGradient(W / 2, F / 2, Math.min(W, F) * 0.42, W / 2, F / 2, Math.hypot(W, F) * 0.56); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.72)"); g.globalAlpha = 1; g.fillStyle = v; g.fillRect(0, 0, W, F);
    },
  };

  /* ---------- Flyer ---------- */
  // Handed to you outside a warehouse. Black, one unreasonable colour, and small print round the edge.
  looks.flyer = {
    name: "Rave flyer", genres: { hyper: 1.1, neon: 0.9, punk: 0.6, street: 0.5, pop: 0.5, heavy: 0.4 }, vibes: { party: 1.6, fierce: 1.3, dark: 0.8, flirty: 0.5 },
    casts: [{ loud: ["climate", "any"], voice: "michroma", odd: "mania" }, { loud: ["audiowide", "any"], voice: "michroma", odd: "climate" }], needs: ["michroma"],
    wear: "print", wipes: ["through", "blinds", "cut", "lift", "tiles"], hits: ["slam", "whip", "punch", "flip", "launch", "unfold"], odds: { tunnel: 1.6, kaleido: 1.6, wheel: 1.4, melt: 1.4, stitched: 0, murmur: 0.3, crossword: 0.4 },
    ways(colour, spot) {
      const [h1, h2, c] = hues(colour, spot), k = Math.max(0.85, c), acid = ink(0.84, 0.21 * k, h1), acid2 = ink(0.8, 0.2 * k, h2), black = "#0b0a0e";
      return [{ ground: acid, hero: black, a: ink(0.66, 0.21 * k, h2), b: ink(0.74, 0.2 * k, h1), mode: "multiply" }, { ground: black, hero: acid, a: ink(0.52, 0.22 * k, olive(h2)), b: ink(0.32, 0.12 * k, h1), mode: "screen" }, { ground: ink(0.24, 0.1 * k, olive(h2)), hero: acid, a: ink(0.55, 0.22 * k, olive(h2)), b: ink(0.38, 0.14 * k, h1), mode: "screen" }, { ground: acid2, hero: black, a: acid, b: ink(0.7, 0.19 * k, h2), mode: "multiply" }];
    },
    backdrop(g, { W, H, way, phase }, t, jolt, v = 0.4, info) {
      // Two sets of rings that don't agree, which is most of what a warehouse looked like.
      solid(g); const R = Math.hypot(W, H) * 0.62, n = 26, gap = R / n, a = t * 0.35 + phase; g.fillStyle = near(way, way.b, 0.8); g.beginPath();
      for (let i = n; i > 0; i--) { const r = (i - wrap(t * (0.35 + 0.7 * v))) * gap * 1.12; if (r > 0) { const s = 0.62 + 0.22 * Math.sin(i * 0.24 + a); g.ellipse(W / 2 + W * 0.1 * Math.sin(a + i * 0.09), H / 2 + H * 0.1 * Math.cos(a * 0.8 + i * 0.08), r, r * s, 0.4 * Math.sin(a * 0.5 + i * 0.05), 0, TAU); g.closePath(); } } g.fill("evenodd");
      lamp(g, lit(near(way, way.a, 0.8)), W * (0.5 + 0.35 * Math.sin(t * 0.5)), H * (0.5 + 0.3 * Math.cos(t * 0.4)), Math.max(W, H) * 0.9, 0.35 + 0.35 * v + 0.2 * jolt); solid(g); if (!info) return;
      // The small print goes under the words, in a colour they can be read on.
      const m = Math.min(W, H), s = Math.max(9, m * 0.02), h = s * 2, bar = way.a, over = blend(way.a, way.hero, 0.8); small(g, "michroma", s); const line = `${info.title.toUpperCase()}  +++  ${info.artist.toUpperCase()}  +++  `, wide = Math.max(60, g.measureText(line).width);
      for (const [y, d] of [[0, 1], [H - h, -1]]) { g.fillStyle = bar; g.fillRect(0, y, W, h); g.fillStyle = over; for (let x = -wrap(t * m * 0.06 * d, wide); x < W; x += wide) g.fillText(line, x, y + h * 0.68); }
    },
  };

  /* ---------- Broadside ---------- */
  // A bill pasted up in 1890: wood type, black, and red only for the words that cost extra.
  looks.bill = {
    name: "Playbill", genres: { country: 1.3, punk: 0.5, indie: 0.7, jazz: 0.5, heavy: 0.4 }, vibes: { sad: 0.9, tender: 0.8, fierce: 0.8, sunny: 0.8, dark: 0.8 },
    casts: [{ loud: ["slab", "gothic"], voice: "playfair", odd: "sancreek" }, { loud: ["holtwood", "gothic"], voice: "playfair", odd: "rye" }, { loud: ["abril", "gothic"], voice: "playfair", odd: "smokum" }],
    wear: "wood", wipes: ["cut", "drop", "side", "jaws", "up"], hits: ["stamp", "stamp", "slam", "rise", "plunge", "squash"], odds: { stack: 2, slam: 1.4, columns: 1.3, signs: 0.1, swarm: 0.3, kaleido: 0.2, tunnel: 0.3, melt: 0.2 },
    ways(colour, spot) {
      const [h1, , c] = hues(colour, spot), k = Math.max(0.7, c), sheet = ink(0.9, 0.045, 82), old = ink(0.82, 0.07, 76), red = ink(0.5, 0.18 * k, rust(h1)), black = "#1c1614";
      return [{ ground: sheet, hero: black, a: red, b: ink(0.76, 0.06, 78), mode: "multiply" }, { ground: ink(0.21, 0.02, 60), hero: sheet, a: ink(0.52, 0.18 * k, olive(h1)), b: ink(0.34, 0.04, 65), mode: "screen" }, { ground: old, hero: black, a: red, b: sheet, mode: "multiply" }, { ground: ink(0.42, 0.15 * k, rust(h1)), hero: sheet, a: black, b: ink(0.33, 0.12 * k, rust(h1)), mode: "source-over" }];
    },
    backdrop(g, { W, H, way, phase }, t, jolt, v = 0.4) {
      // Rules and sorts out of the printer's case, sliding along like a forme being locked up.
      solid(g); const m = Math.min(W, H), c = near(way, way.hero, light(way.ground) > 0.5 ? 0.2 : 0.16), rows = 7; g.fillStyle = c; for (let i = 0; i < rows; i++) { const y = H * ((i + 0.5) / rows), kind = (i + Math.floor(phase * 7)) % 4, x = wrap(t * m * 0.02 * (i % 2 ? 1 : -1), m * 0.08) - m * 0.08, h = m * 0.018;
        if (kind === 0) { g.fillRect(-W, y - h * 0.5, W * 3, h * 0.6); g.fillRect(-W, y + h * 0.5, W * 3, h * 0.18); } else for (let q = x; q < W + m * 0.1; q += m * 0.04 * kind) { g.beginPath(); if (kind === 1) { g.moveTo(q, y - h); g.lineTo(q + h * 0.8, y); g.lineTo(q, y + h); g.lineTo(q - h * 0.8, y); } else if (kind === 2) g.arc(q, y, h * 0.62, 0, TAU); else for (let s = 0; s < 10; s++) { const r = s % 2 ? h * 0.55 : h * 1.35, a = (s / 10) * TAU - Math.PI / 2; g.lineTo(q + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } }
      lamp(g, lit(near(way, way.b, 0.9)), W / 2, H / 2, Math.max(W, H) * 0.95, 0.85);
    },
    finish(g, { W, way }, t, info, H) {
      const m = Math.min(W, H), e = m * 0.028, c = m * 0.03; g.strokeStyle = way.hero; g.globalAlpha = 0.85; for (const [o, w] of [[0, 0.007], [0.014, 0.0022]]) { const x = e + m * o, r = c - m * o * 0.5; g.lineWidth = m * w; g.beginPath(); g.moveTo(x + r, x); g.lineTo(W - x - r, x); g.arc(W - x, x, r, Math.PI, Math.PI / 2, true); g.lineTo(W - x, H - x - r); g.arc(W - x, H - x, r, -Math.PI / 2, Math.PI, true); g.lineTo(x + r, H - x); g.arc(x, H - x, r, 0, -Math.PI / 2, true); g.lineTo(x, x + r); g.arc(x, x, r, Math.PI / 2, 0, true); g.closePath(); g.stroke(); }
    },
  };

  /* ---------- Widescreen ---------- */
  // Shot at night on a lens that costs more than the car. The frame opens up when the chorus does.
  looks.wide = {
    name: "Widescreen", genres: { pop: 0.7, silk: 0.8, retro: 0.7, neon: 0.4, indie: 0.6, street: 0.4, jazz: 0.4 }, vibes: { sad: 1.9, sultry: 1.5, dark: 1.2, tender: 1.2, dreamy: 1.5 }, glass: true,
    casts: [{ loud: ["italiana", "bodoni"], voice: "garamond", odd: "jost" }, { loud: ["jost", "abril"], voice: "garamond", odd: "italiana" }],
    wipes: ["cut", "iris", "lift", "up"], hits: ["punch", "drift", "rise", "unfold"], shout: 0.25, odds: { murmur: 1.6, echo: 1.4, swarm: 1.6, shadows: 1.6, projector: 1.5, signs: 1.5, cutout: 0.1, stitched: 0.1, crossword: 0.2, pile: 0.4, dominoes: 0.5 },
    ways(colour, spot) {
      const [h1, h2, c] = hues(colour, spot), k = Math.max(0.6, c), warm = ink(0.93, 0.05, 80), w = (g, h, a, b) => ({ ground: ink(g, 0.05 * k, h), hero: warm, a: ink(0.58, 0.18 * k, olive(a)), b: ink(0.4, 0.13 * k, olive(b)), mode: "screen" });
      return [w(0.19, h2, h1, h2), w(0.14, h1, h2, h1), w(0.22, h1, h1, h2), w(0.17, h2, h2, h1)];
    },
    backdrop(g, { W, H, way, phase }, t, jolt, v = 0.4) {
      g.globalCompositeOperation = "screen"; const big = Math.max(W, H), m = Math.min(W, H); lamp(g, lit(way.b), W * (0.2 + 0.1 * Math.sin(t * 0.13)), H * 0.85, big * 1.2, 0.6); lamp(g, lit(way.a), W * (0.85 + 0.08 * Math.cos(t * 0.17)), H * 0.2, big, 0.35 + 0.3 * v);
      // Lights a long way off, and the streak each one leaves across the glass.
      for (let i = 0; i < 11; i++) { const near = 0.4 + 0.6 * at(i, 71), x = W * wrap(at(i, 72 + phase) + t * 0.012 * near, 1.2) - W * 0.1, y = H * (0.2 + 0.6 * at(i, 73)), a = (0.35 + 0.3 * Math.sin(t * 0.7 + i * 2)) * near, c = i % 3 ? way.a : way.b; lamp(g, lit(c), x, y, m * 0.16 * near, a); if (i % 3 === 0) { g.save(); g.translate(x, y); g.scale(1, 0.02 + 0.012 * jolt); lamp(g, lit(blend(c, "#ffffff", 0.35)), 0, 0, big * (0.7 + 0.7 * v), a * (0.6 + 0.6 * v)); g.restore(); } }
      solid(g);
      // The black bars go behind the words, which are free to stick out over them.
      if (H < W * 1.1) { const bar = H * lerp(0.075, 0.012, inOut(clamp((v - 0.2) / 0.6))); g.fillStyle = "#000"; g.fillRect(0, 0, W, bar); g.fillRect(0, H - bar, W, bar); }
    },
  };

  /* ---------- Cyanotype ---------- */
  // Paper painted with something that goes blue in the sun. Whatever lay on it stays white.
  looks.cyan = {
    name: "Cyanotype", genres: { hush: 1 }, vibes: { sad: 1.6, dreamy: 1.2, tender: 0.9, dark: 0.9 },
    ways(colour, spot) { const h = 250, tilt = (colour.c ? (((colour.h1 - h + 540) % 360) - 180) * 0.1 : 0) + h, w = (l, c) => ({ ground: ink(l, c, tilt), hero: "#f3f4ec", a: ink(0.76, 0.08, tilt - 12), b: ink(0.5, 0.11, tilt), mode: "screen" }), paper = { ground: "#eceadd", hero: ink(0.33, 0.11, tilt), a: ink(0.52, 0.12, tilt), b: ink(0.78, 0.06, tilt), mode: "multiply" }; return [w(0.36, 0.11), w(0.27, 0.09), paper, w(0.42, 0.12)]; },
    backdrop(g, { W, H, way, phase }, t) {
      solid(g); const big = Math.max(W, H), dark = light(way.ground) < 0.5; for (let i = 0; i < 7; i++) lamp(g, lit(near(way, i % 2 ? way.b : dark ? "#04122c" : "#ffffff", 0.7)), W * (at(i, 81 + phase) + 0.05 * Math.sin(t * 0.2 + i)), H * (at(i, 82) + 0.05 * Math.cos(t * 0.17 + i)), big * (0.5 + 0.5 * at(i, 83)), 0.5);
      // The brush didn't reach the edges, and the strokes show.
      g.fillStyle = near(way, dark ? "#ffffff" : way.hero, 0.05); for (let i = 0; i < 22; i++) g.fillRect(-W * 0.1, H * (i / 22) + H * 0.012 * Math.sin(i * 3), W * 1.2, H * 0.012 * (0.4 + at(i, 84)));
    },
    finish(g, { W, way }, t, info, F) {
      if (light(way.ground) > 0.5) return; const roll = dice(41), m = Math.min(W, F), e = m * (F < W ? 0.016 : 0.03), edge = keep(`edge${W}x${F}`, W, F, (z) => { z.fillStyle = "#eeebdf"; z.fillRect(0, 0, W, F); z.globalCompositeOperation = "destination-out"; z.fillStyle = "#000"; const n = 34; for (let i = 0; i < n; i++) { const y = (i / n) * (F - e * 1.4) + e * 0.7, a = e * (0.3 + roll() * 0.9), b = e * (0.3 + roll() * 0.9); z.globalAlpha = 1; z.fillRect(a, y - 0.5, W - a - b, (F - e * 1.4) / n + 1); z.globalAlpha = 0.5; z.fillRect(a * 0.35, y, W - (a + b) * 0.35, (F / n) * 0.6); } }); g.drawImage(edge, 0, 0, W, F);
    },
  };

  /* ---------- Nocturne ---------- */
  // Everybody's gone to bed. One moon, and whatever it finds.
  looks.nocturne = {
    name: "Nocturne", genres: { hush: 1.1 }, vibes: { sad: 1.3, dark: 1.7, tender: 1, dreamy: 1.4, sultry: 1.2 }, odds: { emboss: 0.15, fogged: 0.7, stitched: 0.2, vellum: 0.2, typed: 0.2, sunpatch: 1.7, ink: 2.4, strings: 2.2, mobile: 1.3 },
    ways(colour, spot) { const [h1, h2, c] = hues(colour, spot), k = c * 0.8, night = (h) => 268 + (((h - 268 + 540) % 360) - 180) * 0.22, w = (l, h, o) => ({ ground: ink(l, 0.055, night(h)), hero: ink(0.92, 0.035, 85), a: ink(0.76, 0.1 * k, o), b: ink(0.42, 0.1, night(h)), mode: "screen" }); return [w(0.2, h1, h2), w(0.16, h2, h1), w(0.25, h2, h1), w(0.18, h1, h2)]; },
    backdrop(g, { W, H, way, phase }, t, jolt, v = 0.4) {
      solid(g); const m = Math.min(W, H), big = Math.max(W, H), x = W * (0.5 + 0.34 * (phase % 2 > 1 ? 1 : -1) + 0.02 * Math.sin(t * 0.1)), y = H * (0.3 - 0.08 * v + 0.015 * Math.cos(t * 0.13)), pale = near(way, way.a, 0.8), r = m * (0.13 + 0.05 * v); lamp(g, lit(near(way, way.b, 0.9)), x, y, big * 1.7, 0.8); lamp(g, lit(pale), x, y, m * (1.2 + 0.5 * v), 0.4 + 0.2 * v); g.fillStyle = blend(pale, "#fffaf0", 0.45); g.globalAlpha = 0.85; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1;
      for (let i = 0; i < 5; i++) { g.save(); g.translate(W * (wrap(at(i, 91) + t * (0.006 + 0.004 * i), 1.6) - 0.3), y + H * (0.05 + 0.1 * i)); g.scale(1, 0.16); lamp(g, lit(near(way, "#000000", 0.35)), 0, 0, big * (0.7 + 0.3 * at(i, 92)), 0.6); g.restore(); }
    },
  };

  return looks;
});
