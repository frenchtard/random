// How a song's vibe dresses its genre: the air behind the words, which scenes turn up, how dark it is and how hard it hits.
"use strict";
Show.dress(({ clamp, TAU, blend, light, glow, lamp }) => {
  // Lights are kept per colour, since making one costs more than drawing it.
  const lights = new Map();
  const lit = (colour, edge) => { const k = colour + (edge ? "o" : ""); if (!lights.has(k)) { if (lights.size > 60) lights.clear(); lights.set(k, glow(colour, edge)); } return lights.get(k); };
  // A shiny ball lit from the top left by a window, with light bouncing back up from the floor.
  const balls = new Map();
  function ball(colour) {
    if (balls.has(colour)) return balls.get(colour);
    if (balls.size > 40) balls.clear();
    const c = document.createElement("canvas"), R = 160, g = c.getContext("2d"); c.width = c.height = R * 2;
    const round = (x, y, r0, r1, stops) => { const f = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([p, k]) => f.addColorStop(p, k)); g.fillStyle = f; g.fillRect(0, 0, R * 2, R * 2); };
    g.beginPath(); g.arc(R, R, R - 1.5, 0, TAU); g.clip();
    round(R * 0.72, R * 0.6, 0, R * 1.55, [[0, blend(colour, "#ffffff", 0.42)], [0.3, colour], [0.72, blend(colour, "#000000", 0.42)], [1, blend(colour, "#000000", 0.62)]]);
    round(R * 1.25, R * 1.62, 0, R * 0.75, [[0, `${blend(colour, "#ffffff", 0.35)}88`], [1, `${colour}00`]]);
    // The window's reflection bends with the ball, and is brighter towards the top.
    const shine = g.createLinearGradient(R * 0.4, R * 0.25, R * 0.8, R * 0.95); shine.addColorStop(0, "rgba(255,255,255,.95)"); shine.addColorStop(1, "rgba(255,255,255,.12)");
    g.fillStyle = shine; g.beginPath(); g.moveTo(R * 0.36, R * 0.78); g.quadraticCurveTo(R * 0.42, R * 0.36, R * 0.86, R * 0.26); g.quadraticCurveTo(R * 0.92, R * 0.42, R * 0.88, R * 0.54); g.quadraticCurveTo(R * 0.6, R * 0.6, R * 0.52, R * 0.86); g.quadraticCurveTo(R * 0.42, R * 0.86, R * 0.36, R * 0.78); g.fill();
    g.strokeStyle = "rgba(255,255,255,.3)"; g.lineWidth = R * 0.035; g.lineCap = "round"; g.beginPath(); g.arc(R, R, R * 0.9, 0.25, 1.15); g.stroke();
    balls.set(colour, c);
    return c;
  }
  const wrap = (x) => ((x % 1) + 1) % 1;
  const at = (i, k) => wrap(Math.sin(i * 127.1 + k * 311.7) * 43758.5); // the same scatter every time
  const soft = (g) => (g.globalCompositeOperation = "source-over");
  const bright = (way, c, p) => (light(way.ground) > 0.5 ? blend(c, way.ground, 1 - p) : c);

  const AIR = {
    // Two low lights that flicker, and smoke curling between them.
    candle(g, { W, H, way, phase }, t, jolt) {
      soft(g); const big = Math.max(W, H), flick = 0.9 + 0.06 * Math.sin(t * 7.3) + 0.04 * Math.sin(t * 13.1 + 2);
      lamp(g, lit(bright(way, way.a, 0.6)), W * (0.22 + 0.06 * Math.sin(t * 0.31 + phase)), H * (0.95 + 0.05 * Math.sin(t * 0.23)), big * 1.25, (0.75 + 0.2 * jolt) * flick);
      lamp(g, lit(bright(way, blend(way.b, "#ff5a3c", 0.25), 0.6)), W * (0.85 + 0.07 * Math.cos(t * 0.27 + phase)), H * (0.15 + 0.06 * Math.sin(t * 0.37)), big * 1.05, (0.55 + 0.15 * jolt) * (1.9 - flick));
      const smoke = lit(blend(way.hero, way.a, 0.5));
      for (let k = 0; k < 2; k++) for (let i = 0; i < 16; i++) { const p = i / 15, y = 1.1 - p * 1.25; lamp(g, smoke, W * (0.3 + k * 0.42 + (0.05 + 0.13 * p) * Math.sin(p * 5 - t * 0.7 + k * 2.4 + phase)), H * y, Math.min(W, H) * (0.16 + 0.34 * p), 0.085 * Math.sin(p * Math.PI)); }
    },
    // Lacquered balls, like sweets or nail varnish, that hop when a word lands. The small ones are further off.
    gloss(g, { W, H, way, phase }, t, jolt) {
      soft(g); const m = Math.min(W, H), skins = [blend(way.a, way.ground, 0.12), blend(way.b, way.ground, 0.15), blend(way.a, way.hero, 0.3)], n = 12;
      for (let i = 0; i < n; i++) {
        const near = i / (n - 1), r = m * (0.045 + 0.15 * near ** 1.6), hop = Math.abs(Math.sin(t * (2.1 - 0.8 * near) + i * 1.7 + phase)), side = i % 2 ? 1 : -1;
        // They keep to the edges, so the words have the middle.
        const x = W * (0.5 + side * (0.2 + 0.32 * at(i, 23))) + m * 0.02 * Math.sin(t * 0.6 + i), y = H * (0.1 + 0.86 * at(i, 22)) - m * (0.08 * hop + 0.05 * jolt * (0.4 + near));
        // One squashes as it touches down and stretches on the way up.
        const flat = 1 + 0.12 * (0.5 - hop) + 0.05 * jolt;
        g.globalAlpha = 0.55 + 0.4 * near; g.drawImage(ball(skins[i % 3]), x - r * flat, y - r / flat, r * 2 * flat, (r * 2) / flat);
      }
      g.globalAlpha = 1;
    },
    // Lights out of focus, drifting up.
    bokeh(g, { W, H, way, phase }, t, jolt) {
      soft(g); const m = Math.min(W, H), inks = [way.a, way.b, blend(way.a, way.hero, 0.3)];
      for (let i = 0; i < 18; i++) { const near = 0.35 + at(i, 1), y = 1.2 - 1.4 * wrap(at(i, 2) + t * 0.018 * near), x = at(i, 3) + 0.03 * Math.sin(t * 0.4 + i + phase); lamp(g, lit(inks[i % 3], true), W * x, H * y, m * 0.3 * near, (0.2 + 0.14 * Math.sin(t * 0.8 + i * 1.9) + 0.1 * jolt) * near); }
    },
    // A wet window at night: lights beyond it, drops running down.
    rain(g, { W, H, way, phase }, t, jolt) {
      soft(g); const m = Math.min(W, H);
      for (let i = 0; i < 6; i++) lamp(g, lit(i % 2 ? way.a : way.b, true), W * (at(i, 5) + 0.02 * Math.sin(t * 0.2 + i)), H * (0.25 + 0.6 * at(i, 6)), m * (0.35 + 0.35 * at(i, 7)), 0.2 + 0.08 * jolt);
      g.strokeStyle = way.hero; g.lineCap = "round";
      for (let i = 0; i < 54; i++) {
        // A drop hangs, then lets go.
        const own = at(i, 8), p = wrap(t * (0.05 + 0.08 * own) + at(i, 9)), y = p < 0.35 ? p * 0.12 : 0.042 + ((p - 0.35) / 0.65) ** 1.7 * 1.15, x = W * at(i, 10) + Math.sin(y * 19 + i) * m * 0.006 + phase, long = H * (0.012 + (p > 0.35 ? 0.16 * (p - 0.35) : 0)) * (0.6 + own);
        g.globalAlpha = 0.13 + 0.17 * own; g.lineWidth = m * (0.0025 + 0.004 * own); g.beginPath(); g.moveTo(x, H * (y - 0.02) - long); g.lineTo(x, H * (y - 0.02)); g.stroke();
      }
      g.globalAlpha = 1;
    },
    // Fog along the floor, and the edges closing in.
    fog(g, { W, H, way, phase }, t, jolt) {
      soft(g); const big = Math.max(W, H);
      for (let i = 0; i < 9; i++) { const x = 1.6 * wrap(at(i, 11) + t * (0.008 + 0.014 * at(i, 12)) * (i % 2 ? 1 : -1)) - 0.3; lamp(g, lit(i % 3 ? way.b : way.a), W * x, H * (0.72 + 0.35 * at(i, 13) + 0.03 * Math.sin(t * 0.3 + i + phase)), big * (0.5 + 0.35 * at(i, 14)), 0.42 + 0.16 * jolt); }
      const v = g.createRadialGradient(W / 2, H * 0.48, Math.min(W, H) * 0.3, W / 2, H * 0.48, big * 0.72); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, `rgba(0,0,0,${0.5 + 0.1 * Math.sin(t * 0.9)})`); g.fillStyle = v; g.fillRect(-W, -H, W * 3, H * 3);
    },
    // Something burning just out of frame.
    embers(g, { W, H, way, phase }, t, jolt) {
      soft(g); const m = Math.min(W, H), big = Math.max(W, H);
      lamp(g, lit(way.a), W * (0.5 + 0.1 * Math.sin(t * 0.7 + phase)), H * 1.2, big * (1.25 + 0.2 * jolt), 0.6 + 0.3 * jolt);
      g.fillStyle = blend(way.a, way.hero, 0.45);
      for (let i = 0; i < 60; i++) { const own = at(i, 15), p = wrap(at(i, 16) + t * (0.16 + 0.3 * own)), x = W * (at(i, 17) + 0.05 * Math.sin(p * 9 + i)), r = m * (0.0025 + 0.005 * own) * (1 - p * 0.6); g.globalAlpha = (1 - p) * (0.5 + 0.5 * Math.sin(t * 11 * (0.5 + own) + i)); g.save(); g.translate(x, H * (1.05 - 1.15 * p)); g.rotate(0.35 * Math.sin(p * 9 + i)); g.fillRect(-r, -r * 2.6, r * 2, r * 5.2); g.restore(); }
      g.globalAlpha = 1;
    },
    // A mirror ball: rows of light sliding round the room.
    mirrorball(g, { W, H, way, phase }, t, jolt) {
      soft(g); const m = Math.min(W, H), inks = [way.a, way.hero, way.b];
      for (let row = -3; row <= 3; row++) for (let i = 0; i < 16; i++) {
        const a = (i / 16) * TAU + t * 0.42 + row * 0.21 + phase, z = Math.cos(a); if (z < -0.1) continue;
        const lat = row * 0.36, x = W / 2 + Math.sin(a) * Math.cos(lat) * W * 0.68, y = H / 2 + Math.sin(lat) * H * 0.72, s = m * (0.035 + 0.05 * z);
        g.globalAlpha = clamp((z + 0.1) * 0.34 * (0.7 + 0.3 * Math.sin(t * 2.3 + i * 2 + row)) + 0.2 * jolt * z); g.fillStyle = inks[(i + row + 6) % 3]; g.save(); g.translate(x, y); g.rotate(Math.sin(a) * lat); g.beginPath(); g.ellipse(0, 0, s * (0.35 + 0.65 * Math.abs(z)), s, 0, 0, TAU); g.fill(); g.restore();
      }
      g.globalAlpha = 1;
    },
    // Sun through a window, with somebody walking past the lens.
    daylight(g, { W, H, way, phase }, t, jolt) {
      soft(g); const big = Math.max(W, H), sun = blend(way.a, "#fff3c4", 0.45);
      lamp(g, lit(sun), W * (0.12 + 0.05 * Math.sin(t * 0.3 + phase)), -H * 0.02, big * (1.3 + 0.1 * jolt), 0.85); lamp(g, lit(way.b), W * (1 + 0.06 * Math.sin(t * 0.21)), H * (0.9 + 0.08 * Math.cos(t * 0.26)), big * 0.8, 0.5);
      g.fillStyle = sun; for (let i = 0; i < 5; i++) { const a = 0.42 + i * 0.21 + 0.04 * Math.sin(t * 0.35 + i), w = 0.035 + 0.03 * at(i, 18); g.globalAlpha = 0.2 + 0.1 * Math.sin(t * 0.6 + i * 2.1); g.beginPath(); g.moveTo(-W * 0.05, -H * 0.1); g.lineTo(Math.cos(a - w) * big * 1.7, Math.sin(a - w) * big * 1.7); g.lineTo(Math.cos(a + w) * big * 1.7, Math.sin(a + w) * big * 1.7); g.fill(); }
      g.globalAlpha = 1;
    },
  };

  //   air     what's behind the words      ways   which colourways, all from the cover (the genre's own if not given)
  //   lift    whether choruses keep the genre's own burst
  //   knock   times how hard words land    odds   times how likely each scene is        sway   whether everything rocks
  return {
    sultry: { air: AIR.candle, ways: [1, 3, 1], knock: 0.75, sway: true, odds: { downpour: 1.8, arena: 0.3, shadows: 2.6, ink: 2.4, chrome: 2, projector: 1.8, signs: 2, elastic: 1.6, satinWords: 1.3, dominoes: 0.4, flaps: 0.3, march: 0.4, pile: 0.4, lift: 0.4, magnets: 0.3, crowd: 0.6, wheel: 0.5, melt: 2, swarm: 1.3, marquee: 1.3, shatter: 0.2, crossword: 0.4, kaleido: 0.8, banners: 2.4, helix: 2, taffy: 1.7, eclipse: 1.8, lens: 1.7, spill: 1.6, slowturn: 1.8, passing: 1.2, water: 1.2, flag: 1.5, tape: 0.2, stairs: 0.3, tower: 0.3, reels: 0.4, canyon: 0.3, vortex: 0.4, levels: 0.5, mosaic: 0.6, monolith: 0.7 } },
    flirty: { air: AIR.gloss, ways: [0, 2, 1], lift: true, knock: 0.7, sway: true, odds: { downpour: 0.5, arena: 0.9, elastic: 2.4, magnets: 2, chrome: 1.8, wheel: 1.6, dominoes: 1.5, signs: 1.4, cutout: 1.3, ribbon: 1.2, slam: 0.4, pile: 0.8, murmur: 0.4, ink: 0.5, shadows: 0.6, tunnel: 0.5, crossword: 1.6, globe: 1.6, marquee: 1.6, kaleido: 1.4, melt: 1.3, shatter: 0.3, reels: 2.4, taffy: 2.4, lens: 2, levels: 1.5, accordion: 1.6, cube: 1.6, flight: 1.2, stairs: 1.4, emblem: 1.4, monolith: 0.1, eclipse: 0.4, canyon: 0.4, vortex: 0.5, tape: 0.5, water: 0.3, banners: 0.6 } },
    tender: { air: AIR.bokeh, ways: [0, 2, 3], knock: 0.4, odds: { downpour: 1.3, arena: 1.2, ink: 2.2, origami: 1.8, ribbon: 1.8, shadows: 1.7, elastic: 1.6, cutout: 1.4, murmur: 1.8, slam: 0.4, pile: 0.3, chase: 0.4, march: 0.3, tunnel: 0.3, chrome: 0.4, stitched: 2.6, swarm: 1.4, crossword: 1.2, shatter: 0.1, marquee: 0.5, melt: 0.6, banners: 2.4, spill: 2.2, passing: 2, flag: 1.8, water: 2, cascade: 1.5, lens: 1.2, slowturn: 1.5, aurora: 1.2, tape: 0.1, vortex: 0.2, canyon: 0.2, levels: 0.3, slices: 0.4, reels: 0.3, monolith: 0.3, extrude: 0.4, tower: 0.4, inside: 0.7 } },
    sad: { air: AIR.rain, ways: [1, 3, 1], knock: 0.5, odds: { downpour: 3, arena: 0.9, ink: 2.8, shadows: 2.2, projector: 2.2, murmur: 2, echo: 1.3, signs: 1.4, wheel: 0.2, crowd: 0.5, march: 0.3, magnets: 0.3, pile: 0.5, chase: 0.5, ribbon: 0.5, melt: 2.2, stitched: 1.4, swarm: 1.4, shatter: 0.8, kaleido: 0.3, marquee: 0.5, globe: 0.6, spill: 3, water: 3, passing: 2, eclipse: 2, banners: 1.5, monolith: 1.4, slowturn: 1.8, helix: 0.9, aurora: 1.2, cascade: 1, tape: 0.2, reels: 0.1, taffy: 0.4, stairs: 0.4, levels: 0.4, extrude: 0.4, cube: 0.5, accordion: 0.7, canyon: 0.6 } },
    dark: { air: AIR.fog, ways: [1], knock: 1, odds: { downpour: 2, arena: 0.7, shadows: 3, projector: 2.2, ink: 2, tunnel: 1.5, echo: 1.5, signs: 1.3, wheel: 0.1, ribbon: 0.2, magnets: 0.1, origami: 0.4, crowd: 0.6, melt: 2, shatter: 1.7, swarm: 1.5, kaleido: 0.6, stitched: 0.5, crossword: 0.5, marquee: 0.5, globe: 0.4, monolith: 3.4, eclipse: 2.6, canyon: 2, vortex: 2.2, inside: 1.6, slices: 1.5, helix: 1.2, spill: 1.4, slowturn: 1.3, reels: 0.1, taffy: 0.2, stairs: 0.4, extrude: 0.5, banners: 0.7, levels: 0.6, flag: 0.6 } },
    fierce: { air: AIR.embers, lift: true, knock: 1.25, odds: { downpour: 0.3, arena: 1.5, slam: 1.7, pile: 1.7, chrome: 1.7, stack: 1.4, dominoes: 1.4, tunnel: 1.4, ribbon: 0.3, magnets: 0.4, cutout: 0.7, ink: 0.5, murmur: 0.3, shatter: 2.6, melt: 1, swarm: 0.8, stitched: 0.3, crossword: 0.7, tape: 2.6, tower: 2.2, canyon: 2.2, extrude: 2, levels: 1.8, vortex: 1.7, slices: 1.8, monolith: 1.8, inside: 1.6, flight: 1.6, mosaic: 1.4, water: 0.1, spill: 0.2, banners: 0.2, passing: 0.3, taffy: 0.4, aurora: 0.3, flag: 0.7 } },
    party: { air: AIR.mirrorball, lift: true, knock: 1.1, sway: true, odds: { downpour: 0.2, arena: 2.4, wheel: 1.6, elastic: 1.7, signs: 1.5, chrome: 1.6, march: 1.4, tunnel: 1.4, lift: 1.4, murmur: 0.2, shadows: 0.6, ink: 0.5, marquee: 2.2, kaleido: 1.9, globe: 1.7, shatter: 1.2, stitched: 0.3, levels: 2.6, reels: 2.2, cube: 1.8, accordion: 1.8, vortex: 1.6, extrude: 1.7, stairs: 1.5, flight: 1.5, tape: 1.4, inside: 1.5, helix: 1.3, water: 0.1, spill: 0.2, monolith: 0.2, banners: 0.3, eclipse: 0.3, passing: 0.4 } },
    sunny: { air: AIR.daylight, ways: [0, 2, 0, 2], lift: true, knock: 0.9, sway: true, odds: { downpour: 0.1, arena: 1.4, origami: 2.4, ribbon: 1.7, magnets: 1.8, elastic: 1.7, wheel: 1.5, shadows: 1.5, cutout: 1.3, signs: 0.3, projector: 0.4, tunnel: 0.6, globe: 2, crossword: 1.6, kaleido: 1.5, stitched: 1.5, marquee: 0.8, melt: 0.6, shatter: 0.3, stairs: 2.2, flag: 2, extrude: 1.8, taffy: 1.8, cascade: 1.7, accordion: 1.5, flight: 1.4, emblem: 1.4, cube: 1.3, reels: 1.3, monolith: 0.1, eclipse: 0.2, vortex: 0.3, canyon: 0.5, spill: 0.4, aurora: 0.5, slices: 0.6 } },
    dreamy: { air: "wash", ways: [1, 3], knock: 0.4, odds: { downpour: 2.2, arena: 1, ink: 2.8, shadows: 1.7, projector: 1.6, signs: 1.5, elastic: 1.4, echo: 1.4, slam: 0.4, pile: 0.4, march: 0.4, stack: 0.6, chase: 0.5, swarm: 2.4, kaleido: 2, melt: 1.5, stitched: 1, shatter: 0.2, crossword: 0.5, marquee: 0.6, aurora: 3, passing: 2.6, water: 2.2, slowturn: 2.4, eclipse: 1.9, helix: 1.8, banners: 1.6, inside: 1.4, spill: 1.5, flag: 1.2, tape: 0.1, tower: 0.3, reels: 0.3, levels: 0.5, stairs: 0.4, canyon: 0.5, extrude: 0.4, monolith: 0.6, slices: 0.7 } },
  };
});
