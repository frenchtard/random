// Jazz: two inks, one enormous typeface, and a lot of nerve, after the great record sleeves of around 1960.
Show.style((kit) => {
  "use strict";
  const { clamp, lerp, out, fit, setType, draw, gather, face, joltAt, blend, spring, sway } = kit;
  const solid = (g) => (g.globalCompositeOperation = "source-over");
  // Snap into place and sit there, slightly pleased with itself.
  const snap = (u) => { const p = clamp(u); return 1 - (1 - p) ** 4; };

  // How much of the frame each piece takes: whoever is playing gets the room, and everybody else gives a little.
  const shares = (list, t, most, words) => {
    const push = sway(words, t), w = list.map((r, i) => { const next = list[i + 1], on = spring(t - r.type.start + 0.14, 10, 0.16), off = next ? spring(t - next.type.start + 0.14, 10, 0.16) : 0; return Math.max(0.12, 0.42 + most * Math.max(0, on - off * 0.86) + 0.05 * Math.sin(t * 2.3 + i * 1.9) + push * 0.16 * (i % 2 ? 1 : -1)); }), all = w.reduce((a, b) => a + b, 0);
    return w.map((x) => x / all);
  };

  // Rows of type, each shoved in by a bar of colour that takes whatever room is left.
  function sleeve(env, words) {
    const { W, H, way } = env, tall = H > W, sets = gather(words, tall ? 7 : 4, 0.3), inks = [way.a, way.b, way.hero], m = Math.min(W, H) * 0.055;
    const items = sets.map((b, i) => { const type = setType(b, face(env, i), env.roll() < 0.35); return { type, f: fit(type, W * 0.76, H * 0.5, 1.3), left: (i + env.lean) % 2 === 0, ink: inks[(i + env.lean) % 3], kind: (i + env.lean * 2) % 3 }; });
    return (g, t) => {
      solid(g); const push = sway(words, t), part = shares(items, t, 0.95, words); let y = m;
      items.forEach((r, n) => {
        const u = t - r.type.start, h = (H - m * 2) * part[n], mid = y + h / 2; y += h; if (u < -0.14) return;
        const p = snap((u + 0.14) / 0.24), s = Math.min(1, (h * 0.9) / r.f.h), w = r.f.w * s, room = W - m * 2 - w - m, long = Math.max(0, room * p * (0.94 + 0.06 * Math.sin(t * 2.1 + n * 1.7)) + push * m * 2 * (n % 2 ? 1 : -1)), x0 = r.left ? W - m - long : m, bar = h * 0.84;
        g.fillStyle = r.ink;
        // A block, five strips, or a row of discs, all keeping time.
        if (r.kind === 0) g.fillRect(x0, mid - bar / 2, long, bar);
        else if (r.kind === 1) for (let k = 0; k < 5; k++) { const v = long * (0.62 + 0.38 * Math.sin(t * 3.1 + k * 1.9 + n)); g.fillRect(r.left ? W - m - v : m, mid - bar / 2 + (k * bar) / 5, v, (bar / 5) * 0.6); }
        else { const d = Math.min(bar, Math.max(1, long)), many = Math.max(1, Math.floor(long / (d * 1.04))); for (let k = 0; k < many; k++) { const c = r.left ? W - m - d * (0.5 + k * 1.04) : m + d * (0.5 + k * 1.04), a = t * 1.7 + k * 0.9 + n; g.beginPath(); g.arc(c, mid, d / 2, a, a + Math.PI * (1.25 + 0.6 * Math.sin(t * 2.2 + k))); g.closePath(); g.fill(); } }
        const x = r.left ? lerp(W + w, m + w / 2, p) : lerp(-w, W - m - w / 2, p);
        g.save(); g.translate(x, mid); g.fillStyle = way.hero; draw(g, r.f.cut, w, r.f.h * s, 1e9, "slam", { held: t }); g.restore();
      });
    };
  }

  // A keyboard of columns. The word being sung widens its own and jumps; the rest keep comping.
  function steps(env, words) {
    const { W, H, roll, way } = env, tall = H > W, sets = gather(words, tall ? 5 : 7, 0.28), n = sets.length, m = Math.min(W, H) * 0.03, inks = [way.a, way.b], up = roll() < 0.5;
    if (n < 3) return sleeve(env, words); // one step is just a box
    const items = sets.map((b, i) => { const type = setType(b, face(env, i), roll() < 0.4), k = i / (n - 1), top = H * lerp(up ? 0.5 : 0.14, up ? 0.12 : 0.5, k) + (i % 2 ? H * 0.07 : 0); return { type, top, f: fit(type, W * 0.56, H * 0.62, 1.7), side: fit(type, H * 0.72, W * 0.2, 1.3), ink: inks[(i + env.lean) % 2] }; });
    return (g, t) => {
      solid(g); const part = shares(items, t, 1.5, words), push = sway(words, t); let x = m;
      items.forEach((r, i) => {
        const u = t - r.type.start, cw = (W - m * 2) * part[i], mid = x + cw / 2, p = spring(u + 0.13, 11, 0.15), beat = Math.abs(Math.sin(t * 3.4 + i * 1.3)) ** 3, idle = H * (0.9 - 0.12 * beat), top = lerp(idle, r.top, p) + (u > 0 ? H * 0.022 * Math.sin(t * 2.6 + i * 1.1) + H * 0.06 * push * (i % 2 ? 1 : -1) : 0), w = cw * 0.93; x += cw;
        g.fillStyle = r.ink; g.fillRect(mid - w / 2, top, w, H * 1.2 - top);
        for (let k = 1; k < 5; k++) g.fillRect(mid - w / 2, top - H * 0.03 * k * Math.max(0.3, p) * (1 + 0.35 * push), w, H * 0.03 * (0.66 - k * 0.12)); // the echo above each step
        if (p <= 0) return; g.save(); g.beginPath(); g.rect(mid - w / 2, top, w, H * 1.2); g.clip();
        // Upright once its column has been squeezed.
        const high = Math.max(top, H * 0.03), wide = w * 0.88, s = wide / r.f.w, next = items[i + 1], stood = next && t > next.type.start - 0.04 && r.type.text.length > 3, room = H * 0.97 - Math.max(top, r.top) - m * 2, z = stood ? Math.min((w * 0.78) / r.side.h, room / r.side.w) : Math.min(s, room / r.f.h);
        g.fillStyle = way.hero; if (stood) { g.translate(mid, high + m + (r.side.w * z) / 2); g.rotate(-Math.PI / 2); draw(g, r.side.cut, r.side.w * z, r.side.h * z, 1e9, "slam", { held: t }); } else { g.translate(mid, high + m + (r.f.h * z) / 2); draw(g, r.f.cut, r.f.w * z, r.f.h * z, 1e9, "slam", { held: t }); } g.restore();
      });
    };
  }

  return {
    id: "jazz", name: "Jazz", spot: [250, 0.8],
    casts: [{ loud: ["gothic", "gothic"], voice: "limelight", odd: "bodoni" }, { loud: ["gothic", "abril"], voice: "bodoni", odd: "gothic" }, { loud: ["any", "gothic"], voice: "limelight", odd: "unica" }, { loud: ["gravitas", "sixcaps"], voice: "poiret", odd: "limelight" }, { loud: ["gloock", "any"], voice: "poiret", odd: "gravitas" }],
    hits: ["punch", "whip", "flip", "rise", "unfold", "squash", "launch"], knock: 0, shout: 0.3, gusto: 0.4, backdrop: "blocks", ways: [2, 0, 3, 1], wipes: ["cut", "side", "blinds", "stairs", "lift", "twist"],
    odds: { crowd: 0.4, stack: 0.8, slam: 0.3, chase: 0.4, tunnel: 0, wheel: 0.7, march: 0.6, ribbon: 0.4, murmur: 1, cutout: 1.2, columns: 1, signs: 1.6, flaps: 0.9, lift: 0.8, dominoes: 0.5, elastic: 0.5, magnets: 0.4, pile: 0, swarm: 0.6, kaleido: 0.9, melt: 0.4, shatter: 0.3, crossword: 1.4, marquee: 1.8, stitched: 0.4, globe: 1 }, own: { sleeve: 9, steps: 7 }, titles: ["sleeve", "steps", "cutout"],
    scenes: { sleeve, steps },
  };
});
