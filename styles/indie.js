// Indie: somebody's holiday slides and a strip of film, with light getting in at the edges.
Show.style((kit) => {
  "use strict";
  const { clamp, lerp, out, inOut, TAU, fit, packed, setType, draw, gather, bites, face, blend, glow, lamp, joltAt, FLIGHT, spring, sway } = kit;
  const solid = (g) => (g.globalCompositeOperation = "source-over");
  const pale = (way) => (way.mode === "multiply" ? way.ground : way.hero), dark = (way) => (way.mode === "multiply" ? way.hero : way.ground);
  function card(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

  // Fogged film: two soft patches of colour leaking in from the sides.
  const leaks = new Map();
  function leak(g, env, t) {
    const { W, H, way } = env, big = Math.max(W, H);
    [way.a, way.b].forEach((c, i) => {
      if (!leaks.has(c)) { if (leaks.size > 12) leaks.clear(); leaks.set(c, glow(c)); }
      const side = i ? 1.02 : -0.02;
      lamp(g, leaks.get(c), W * side + Math.sin(t * 0.23 + i * 2 + env.phase) * W * 0.12, H * (0.5 + 0.42 * Math.sin(t * 0.17 + i * 3 + env.phase)), big * 1.15, 0.5 + 0.14 * Math.sin(t * 0.6 + i));
    });
    g.globalAlpha = 1;
  }

  // Slides dropped on the table one by one, each a different corner of the cover.
  function slides(env, words) {
    const { W, H, roll, way } = env, m = Math.min(W, H), tall = H > W, paper = blend(pale(way), "#ffffff", 0.55), ink = dark(way);
    const sets = gather(words, bites(words, 7), 0.45), n = sets.length, size = tall ? W * (n > 3 ? 0.64 : 0.78) : Math.min(H * [0, 1, 0.96, 0.8, 0.68][Math.min(n, 4)], W * [0, 0.6, 0.52, 0.42, 0.36][Math.min(n, 4)]);
    const items = sets.map((b, i) => {
      const at = n < 2 ? 0 : (i / (n - 1)) * 2 - 1, type = setType(b, face(env, i), false);
      return { type, x: W / 2 + (tall ? (n < 2 ? 0 : i % 2 ? 0.08 : -0.08) * W : at * (W * 0.445 - size / 2)), y: H / 2 + (tall ? at * (H * 0.43 - size * 0.4) : (n < 2 ? 0 : i % 2 ? 1 : -1) * (n > 3 ? 0.15 : 0.06) * H), turn: (roll() - 0.5) * 0.24, crop: [roll() * 0.5, roll() * 0.55, 0.38 + roll() * 0.12], f: fit(type, size * 0.98, size * 0.34, 1.2) };
    });
    return (g, t, age) => {
      solid(g); const photo = env.photo(way);
      g.translate(W / 2, H / 2); g.rotate(0.012 * Math.sin(age * 0.5)); g.scale(1 + age * 0.012, 1 + age * 0.012); g.translate(-W / 2, -H / 2);
      // A lit table under them, with the light wandering about.
      const lx = W * (0.5 + 0.3 * Math.sin(age * 0.7 + env.phase)), lit = g.createRadialGradient(lx, H * 0.45, 0, lx, H * 0.45, Math.max(W, H) * 0.7); lit.addColorStop(0, blend(way.a, paper, 0.35)); lit.addColorStop(0.5, blend(way.a, ink, 0.3)); lit.addColorStop(1, blend(way.a, ink, 0.72)); g.fillStyle = lit; g.fillRect(-W, -H, W * 3, H * 3);
      env.encore?.(g, "hall", blend(way.a, ink, 0.3));
      const pens = [];
      items.forEach((it, i) => {
        const since = t - it.type.start; if (since < -0.16) return;
        const p = clamp((since + 0.16) / 0.16), far = 1 - p * p, land = since > 0 ? 0.035 * Math.exp(-since / 0.07) * Math.cos(since * 32) : 0, h = size * 0.8, under = Math.min(2, items.length - 1 - i);
        // Lying loose: each one drifts, and slides aside when the next lands beside it.
        let dx = 0, dy = 0, spin = 0; for (let j = i + 1; j < items.length; j++) { const o = items[j], v = t - o.type.start; if (v <= 0) break; const push = spring(v, 9, 0.25) * 0.02 * size, ex = it.x - o.x, ey = it.y - o.y, d = Math.hypot(ex, ey) + 1; dx += (ex / d) * push; dy += (ey / d) * push; spin += (ex > 0 ? 1 : -1) * 0.03 * spring(v, 9, 0.25); }
        const at = () => { g.translate(it.x + dx + Math.sin(t * 0.9 + i * 2.1) * size * 0.018, it.y + dy - far * H * 0.12 + Math.cos(t * 0.75 + i * 1.3) * size * 0.018); g.rotate(it.turn + far * 0.25 + spin + 0.026 * Math.sin(t * 0.8 + i * 1.9) + (since > 0 ? 0.09 * Math.exp(-since / 0.2) * Math.sin(since * 14) : 0)); g.scale(1 + far * 0.5 + land * 1.8, 1 + far * 0.5 + land * 1.8); }; g.save(); at(); g.globalAlpha = clamp(p * 2.2);
        g.fillStyle = "rgba(0,0,0,.2)"; card(g, -size / 2 + size * (0.012 + far * 0.12), -h / 2 + size * (0.02 + far * 0.16), size, h, size * 0.035); g.fill();
        g.fillStyle = paper; card(g, -size / 2, -h / 2, size, h, size * 0.035); g.fill();
        const ww = size * 0.8, wh = h * 0.68, [c0, c1, c2] = it.crop, pan = Math.max(0, since), cs = c2 * (1 - 0.16 * out(pan / 6)), cx = c0 + 0.03 * Math.sin(t * 0.5 + i), cy = c1 + 0.03 * Math.cos(t * 0.45 + i), s = 480 * cs;
        g.save(); card(g, -ww / 2, -h * 0.42, ww, wh, size * 0.022); g.clip(); g.drawImage(photo, 480 * cx, 480 * cy, s, (s * wh) / ww, -ww / 2, -h * 0.42, ww, wh);
        g.globalAlpha *= 0.32; g.fillStyle = ink; g.fillRect(-ww / 2, -h * 0.42, ww, wh); g.restore();
        g.globalAlpha = clamp(p * 2.2) * 0.4; g.fillStyle = ink; g.fillRect(-ww / 2, h * 0.36, size * 0.2, 1.5); g.fillRect(ww / 2 - size * 0.12, h * 0.36, size * 0.12, 1.5); g.globalAlpha = clamp(p * 2.2);
        g.restore(); pens.push([it, at]);
      });
      // Written across them in fat pen, running over the edge. Last of all, so the next slide can't cover the end of a word.
      for (const [it, at] of pens) { g.save(); at(); g.globalAlpha = 1; g.translate(0, size * (0.048 + (n > 1 && !tall ? (items.indexOf(it) % 2 ? 0.17 : -0.17) : 0))); g.rotate(-0.03); g.strokeStyle = ink; draw(g, it.f.cut, it.f.w, it.f.h, t, "punch", { stroke: 34, landed: true }); g.fillStyle = paper; draw(g, it.f.cut, it.f.w, it.f.h, t, "punch", { landed: true }); g.restore(); }
    };
  }

  // A strip of film being wound on, a frame for each beat.
  function film(env, words) {
    const { W, H, roll, way } = env, tall = H > W, sets = gather(words, bites(words, 10), 0.45), fh = tall ? H * 0.4 : H * 0.7, fw = tall ? W * 0.72 : Math.min(W * 0.76, fh * 1.6), step = (tall ? fh : fw) * 1.045, base = blend(dark(way), "#000000", 0.45), tilt = (roll() - 0.5) * 0.09;
    const items = sets.map((b, i) => { return { type: b[0], f: packed(b, face(env, i), false, fw * 0.9, fh * 0.84, tall ? 2.6 : 1.8), pic: i % 3 !== 1, crop: [roll() * 0.4, roll() * 0.5], back: i % 2 ? way.a : way.b }; });
    const cross = tall ? fw : fh, edge = cross * 0.145, hole = step / 8;
    return (g, t, age) => {
      solid(g); const photo = env.photo(way); let at = -0.02 * Math.min(1, age);
      items.forEach((it, i) => { if (i) at += spring(t - it.type.start + 0.15, 12, 0.12); }); at += 0.05 * Math.sin(age * 0.8);
      const shake = joltAt(words, t) * 0.004 * cross + (0.0035 * Math.sin(t * 23) + 0.003 * Math.sin(t * 37)) * cross, flicker = 0.04 * Math.sin(t * 19) * Math.sin(t * 7.3);
      g.translate(W / 2 + shake, H / 2); g.rotate(tilt + 0.014 * Math.sin(age * 0.9) + (tall ? Math.PI / 2 : 0)); const L = Math.hypot(W, H), y0 = -cross / 2 - edge;
      g.fillStyle = base; g.fillRect(-L, y0, L * 2, cross + edge * 2);
      g.fillStyle = pale(way);
      for (let x = -L - ((at * step) % hole) - hole; x < L; x += hole) for (const y of [y0 + edge * 0.36, cross / 2 + edge * 0.26]) { g.beginPath(); g.roundRect(x, y, hole * 0.46, edge * 0.4, edge * 0.09); g.fill(); }
      for (let i = Math.floor(at) - 2; i <= at + 2; i++) {
        const it = items[i], x = (i - at) * step; g.save(); g.translate(x, 0); if (tall) g.rotate(-Math.PI / 2);
        g.beginPath(); g.roundRect(-fw / 2, -fh / 2, fw, fh, cross * 0.02); g.clip();
        const [cx, cy] = it ? it.crop : [0.2, 0.2]; g.fillStyle = it && !it.pic ? it.back : dark(way); g.fillRect(-fw / 2, -fh / 2, fw, fh);
        if (!it || it.pic) { g.globalAlpha = 0.62 + flicker; g.drawImage(photo, 480 * cx + 28 * Math.sin(t * 0.6 + i), 480 * cy + 20 * Math.cos(t * 0.5 + i), 270, (270 * fh) / fw, -fw / 2, -fh / 2, fw, fh); g.globalAlpha = 0.35; g.fillStyle = dark(way); g.fillRect(-fw / 2, -fh / 2, fw, fh); g.globalAlpha = 1; }
        env.encore?.(g, it && !it.pic ? "tile" : "mist", it && !it.pic ? it.back : dark(way));
        if (it) { const on = it.pic || way.mode === "screen" ? pale(way) : dark(way); g.fillStyle = on; it.f.draw(g, () => ({ landed: true }), t, "punch"); }
        g.restore();
        g.fillStyle = way.a; g.font = `${edge * 0.24}px "any100", sans-serif`; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(`${((i + 40) % 36) + 1}${i % 2 ? "A" : ""}`, x - (tall ? fh : fw) * 0.46, y0 + edge * 0.17);
      }
    };
  }

  return {
    id: "indie", name: "Indie", spot: [40, 0.8],
    casts: [{ loud: ["grace", "abril"], voice: "brush", odd: "gochi" }, { loud: ["abril", "gochi"], voice: "grace", odd: "any" }, { loud: ["any", "grace"], voice: "gochi", odd: "abril" }, { loud: ["instrument", "londrina"], voice: "grace", odd: "rampart" }, { loud: ["dela", "instrument"], voice: "beanie", odd: "sedgwick" }],
    hits: ["punch", "slam", "stamp", "swing", "flip", "squash", "tumble", "unfold"], knock: 0.45, shout: 0.12, gusto: 0.8, backdrop: "leak", drab: 0.85, ways: [0, 1, 2, 3], wipes: ["cut", "pan", "side", "cut", "up", "tiles", "twist"],
    odds: { crowd: 0.8, stack: 1.2, slam: 0.6, chase: 1.1, tunnel: 0.2, wheel: 0.6, murmur: 1.8, ribbon: 1.2, cutout: 1.4, columns: 0.5, magnets: 1.6, flaps: 1.2, signs: 0.8, dominoes: 0.8, elastic: 0.8, lift: 0.8, pile: 0.6, swarm: 0.8, kaleido: 0.6, melt: 0.8, shatter: 0.5, crossword: 1.6, marquee: 0.8, stitched: 2.2, globe: 1 }, own: { slides: 9, film: 8 }, titles: ["slides", "film", "cutout"], backdrop: leak,
    scenes: { slides, film },
  };
});
