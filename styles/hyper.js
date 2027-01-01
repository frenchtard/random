// Hyperpop: too many windows open, and letters made of something you could chew.
Show.style((kit) => {
  "use strict";
  const { clamp, lerp, out, TAU, fit, packed, setType, draw, gather, bites, face, blend, rgb, EM, spring, sway } = kit;
  const solid = (g) => (g.globalCompositeOperation = "source-over");
  const light = (way) => (way.mode === "multiply" ? blend(way.ground, "#ffffff", 0.6) : blend(way.hero, "#ffffff", 0.6)), dark = (way) => (way.mode === "multiply" ? way.hero : blend(way.ground, "#000000", 0.35));

  // A chessboard sliding off somewhere.
  function checks(g, env, t) {
    const { W, H, way } = env, s = Math.min(W, H) / 5, dx = (t * s * 0.22) % (s * 2), dy = (t * s * 0.13) % (s * 2);
    g.fillStyle = way.b; g.globalAlpha = 0.5; g.beginPath(); for (let j = -2; j * s < H + s * 2; j++) for (let i = -2 + (((j % 2) + 2) % 2); i * s < W + s * 2; i += 2) g.rect(i * s + dx - s, j * s + dy - s, s, s); g.fill(); g.globalAlpha = 1;
  }

  const bright = (hex) => { const [r, q, b] = rgb(hex); return r * 0.3 + q * 0.59 + b * 0.11; };

  // Every word opens a window. Nobody closes any.
  function popups(env, words) {
    const { W, H, roll, way } = env, tall = H > W, sets = gather(words, bites(words, 9), 0.3), L = light(way), D = dark(way), bar = Math.min(W, H) * 0.062, m = Math.min(W, H), tints = [way.a, way.b, blend(way.a, way.b, 0.5)], n = sets.length;
    const items = sets.map((b, i) => {
      const type = b[0], look = face(env, i), shout = roll() < 0.3, last = i === n - 1, w0 = tall ? W * (last ? 0.9 : 0.68 + roll() * 0.16) : Math.min(W * 0.74, m * (last ? 1.3 : 0.92 + roll() * 0.24)), h0 = tall ? H * (0.17 + roll() * 0.05) + (last ? H * 0.05 : 0) : H * (last ? 0.66 : 0.48 + roll() * 0.12), k = n > 1 ? i / (n - 1) : 0.5, f = packed(b, look, shout, w0 * 0.88, h0 * 0.82, tall ? 2.2 : 1.6), w = Math.max(f.w / 0.86, w0 * 0.62);
      return { type, f, w, h: h0, x: clamp(W * (0.5 + (tall ? (roll() - 0.5) * 0.24 : lerp(-0.24, 0.24, (i * 0.618 + 0.2) % 1))), w / 2 + 8, W - w / 2 - 8), y: clamp(H * (tall ? lerp(0.18, 0.76, k) : 0.5 + (((i * 0.382 + 0.3) % 1) - 0.5) * 0.44), h0 / 2 + bar + 8, H - h0 / 2 - 8), tint: tints[i % 3], flip: i % 3 === 1, ink: i % 3 === 1 && Math.abs(bright(tints[1]) - bright(L)) > Math.abs(bright(tints[1]) - bright(D)) ? L : D };
    });
    const label = words.map((w) => w.text).join(" ").toLowerCase();
    return (g, t) => {
      solid(g); const poke = sway(words, t, 0.22, 15);
      env.encore?.(g, "hall", way.ground);
      items.forEach((it, i) => {
        const u = t - it.type.start + 0.07; if (u < 0) return; const p = clamp(u / 0.07), z = lerp(0.55, 1, p) + (p === 1 ? 0.13 * Math.exp(-(u - 0.07) / 0.1) * Math.cos((u - 0.07) * 26) : 0), front = i === n - 1 || t < items[i + 1].type.start - 0.07;
        g.save(); g.translate(it.x + Math.sin(t * 1.7 + i * 2.2) * m * 0.012, it.y + Math.cos(t * 2.1 + i * 1.4) * m * 0.014); g.rotate(0.012 * Math.sin(t * 1.9 + i * 1.6) + (front ? 0 : poke * 0.05 * (i % 2 ? 1 : -1))); g.scale(z * (1 + poke * (front ? 0.03 : 0.012)), z * (1 - poke * (front ? 0.03 : 0.012))); const x = -it.w / 2, y = -it.h / 2 - bar / 2, h = it.h + bar, e = Math.max(2, m * 0.005);
        g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(x + m * 0.016, y + m * 0.02, it.w, h); g.fillStyle = D; g.fillRect(x - e, y - e, it.w + e * 2, h + e * 2); g.fillStyle = it.flip ? it.tint : L; g.fillRect(x, y + bar, it.w, h - bar);
        if (front) env.encore?.(g, "paper", it.flip ? it.tint : L, [x, y + bar, it.w, h - bar]);
        const f = g.createLinearGradient(x, 0, x + it.w, 0); f.addColorStop(0, front ? it.tint : blend(it.tint, L, 0.45)); f.addColorStop(1, front ? blend(it.tint, L, 0.55) : blend(it.tint, L, 0.6)); g.fillStyle = f; g.fillRect(x, y, it.w, bar); g.fillStyle = D; g.fillRect(x, y + bar - e, it.w, e);
        g.save(); g.beginPath(); g.rect(x, y, it.w - bar * 3.3, bar); g.clip(); g.font = `${bar * 0.52}px "silkscreen", monospace`; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText(label, x + bar * 0.35, y + bar * 0.5); g.restore();
        for (let k = 0; k < 3; k++) { const bx = x + it.w - bar * (k + 0.92), by = y + bar * 0.2, s = bar * 0.58; g.fillStyle = D; g.fillRect(bx - e / 2, by - e / 2, s + e, s + e); g.fillStyle = L; g.fillRect(bx, by, s, s); g.strokeStyle = D; g.lineWidth = e * 0.9; g.beginPath(); const q = s * 0.27; if (k === 0) { g.moveTo(bx + q, by + q); g.lineTo(bx + s - q, by + s - q); g.moveTo(bx + s - q, by + q); g.lineTo(bx + q, by + s - q); } else if (k === 1) g.rect(bx + q, by + q, s - q * 2, s - q * 2); else { g.moveTo(bx + q, by + s - q); g.lineTo(bx + s - q, by + s - q); } g.stroke(); }
        g.translate(0, bar / 2); g.save(); g.translate(m * 0.008, m * 0.01); if (!it.flip) { g.fillStyle = it.tint; it.f.draw(g, () => ({ held: t })); } g.restore(); g.fillStyle = it.ink; it.f.draw(g, () => ({ held: t })); g.restore();
      });
    };
  }

  // Wobbly sweets. Built up on a spare canvas so the shine stays inside the letters.
  const pan = document.createElement("canvas"), c = pan.getContext("2d");
  function jelly(env, words) {
    const { W, H, roll, way } = env, tall = H > W, L = light(way), D = dark(way), sets = gather(words, bites(words, 6), 0.26);
    const items = sets.map((b, i) => { const type = setType(b, "bagel", false), f = fit(type, W * 0.84, H * (tall ? 0.46 : 0.68), tall ? 3.2 : 1.7), cut = f.cut, col = [way.a, way.b][i % 2]; let k = 0; c.font = cut.font; const ls = cut.parts.flatMap((p) => { let run = 0; const z = p.k || 1; return [...p.s].map((s) => { const w = c.measureText(s).width * z, l = { s, z, x: p.x + run + w / 2, y: p.y || 0, t: p.t, k: k++ }; run += w; return l; }); }); return { type, f, cut, ls, col, hi: blend(col, "#ffffff", 0.42), lo: blend(col, D, 0.24), turn: (roll() - 0.5) * 0.14 }; });
    const q = Math.min(1.5, kit.screen.dpr);
    return (g, t) => {
      let i = 0; while (i < items.length - 1 && t >= items[i + 1].type.start - 0.05) i++; const it = items[i], since = t - it.type.start; if (since < -0.06) return;
      if (pan.width !== Math.round(W * q) || pan.height !== Math.round(H * q)) { pan.width = Math.round(W * q); pan.height = Math.round(H * q); }
      const { cut, f } = it, sx = f.w / cut.w, sy = f.h / cut.h, up = cut.a * 0.42, put = (z, dx, dy, stroke) => { for (const l of it.ls) {
        const u = Math.min(since - l.k * 0.018, t - l.t) + 0.05; if (u <= 0) continue; const grow = u < 0.07 ? lerp(0.3, 1.18, u / 0.07) : 1 + 0.18 * Math.exp(-(u - 0.07) / 0.16) * Math.cos((u - 0.07) * 24), wide = u < 0.07 ? grow : 1 - (grow - 1) * 0.8, bob = 0.025 * Math.sin(t * 5.2 - l.k * 0.7);
        z.save(); z.translate(l.x, l.y + bob * EM); z.rotate(bob * 1.6); z.scale(wide * l.z, grow * l.z); z.textAlign = "center"; if (stroke) { z.lineWidth = stroke; z.strokeText(l.s, dx, dy); } else z.fillText(l.s, dx, dy); z.restore(); } };
      const frame = (z) => { z.translate(W / 2, H / 2); z.rotate(it.turn); z.scale(sx, sy); z.translate(cut.l - cut.w / 2, cut.a - cut.h / 2); z.font = cut.font; z.textBaseline = "alphabetic"; z.lineJoin = "round"; };
      c.setTransform(q, 0, 0, q, 0, 0); c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, W, H); c.save(); frame(c); c.fillStyle = it.lo; put(c, 0, 0);
      // A dark rim low down, and a wet line just inside the top edge.
      c.globalCompositeOperation = "source-atop"; c.fillStyle = it.col; put(c, -5, -9); c.strokeStyle = it.hi; put(c, 7, 10, 5);
      c.restore(); solid(g); g.save(); frame(g); g.strokeStyle = D; put(g, 0, 7, 40); g.strokeStyle = L; put(g, 0, 0, 24); g.restore(); g.drawImage(pan, 0, 0, W, H);
    };
  }

  return {
    id: "hyper", name: "Hyperpop", spot: [330, 1],
    casts: [{ loud: ["bagel", "jersey"], voice: "silkscreen", odd: "climate" }, { loud: ["jersey", "any"], voice: "silkscreen", odd: "bagel" }, { loud: ["any", "bagel"], voice: "silkscreen", odd: "climate" }, { loud: ["unbounded", "kablammo"], voice: "silkscreen", odd: "glitch" }, { loud: ["modak", "syne"], voice: "silkscreen", odd: "rampart" }],
    needs: ["bagel", "silkscreen"], hits: ["punch", "slam", "whip", "flip", "rise", "squash", "launch", "tumble", "squash"], knock: 0.9, drive: 0.6, shout: 0.35, split: true, raps: true, backdrop: checks, ways: [2, 0, 3, 1], wipes: ["cut", "drop", "blinds", "tiles", "stairs", "twist"],
    odds: { crowd: 1, stack: 1, slam: 1.4, chase: 1, tunnel: 1.2, wheel: 0.6, march: 2, murmur: 0.2, ribbon: 0.6, cutout: 0.6, columns: 0.8, elastic: 1.8, pile: 1.6, magnets: 1.5, signs: 0.8, dominoes: 0.8, flaps: 0.8, lift: 0.6, swarm: 1.3, kaleido: 1.8, melt: 1.5, shatter: 1.2, crossword: 1.3, marquee: 0.9, stitched: 0.4, globe: 1.4 }, own: { popups: 12, jelly: 10 }, titles: ["popups", "jelly", "tunnel"], lift: "burst",
    scenes: { popups, jelly },
  };
});
