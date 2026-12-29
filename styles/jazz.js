// Jazz: two inks, one enormous typeface, and a lot of nerve, after the great record sleeves of around 1960.
Show.style((kit) => {
  "use strict";
  const { clamp, lerp, out, fit, setType, draw, gather, face, joltAt, blend, spring, sway } = kit;
  const solid = (g) => (g.globalCompositeOperation = "source-over");
  // Snap into place and sit there, slightly pleased with itself.
  const snap = (u) => { const p = clamp(u); return 1 - (1 - p) ** 4; };

  // Rows of type, each shoved in by a bar of colour that takes whatever room is left.
  function sleeve(env, words) {
    const { W, H, roll, way } = env, tall = H > W, sets = gather(words, tall ? 7 : 4, 0.3), n = sets.length, sizes = sets.map((_, i) => 1 + ((i * 7 + env.lean * 3) % 5) * 0.16), all = sizes.reduce((a, b) => a + b, 0), inks = [way.a, way.b, way.hero], m = Math.min(W, H) * 0.055;
    let y = m; const items = sets.map((b, i) => {
      const h = ((H - m * 2) * sizes[i]) / all, type = setType(b, face(env, i), roll() < 0.35), f = fit(type, W * 0.78, h * 0.9, 1.12), left = (i + env.lean) % 2 === 0, r = { type, f, left, y: y + h / 2, h, ink: inks[(i + env.lean) % 3], bars: i % 3 === 2 ? 5 : 1 }; y += h; return r;
    });
    return (g, t) => {
      solid(g); const push = sway(words, t);
      items.forEach((r, n) => {
        const u = t - r.type.start; if (u < -0.14) return; const p = snap((u + 0.14) / 0.24), room = W - m * 2 - r.f.w - m, long = room * p * (0.955 + 0.045 * Math.sin(t * 2.1 + n * 1.7)) + push * m * 1.6 * (n % 2 ? 1 : -1), x0 = r.left ? W - m - long : m, h = r.h * 0.84;
        g.fillStyle = r.ink; const each = h / r.bars; for (let k = 0; k < r.bars; k++) g.fillRect(x0, r.y - h / 2 + k * each, long * (r.bars > 1 ? 0.76 + 0.2 * Math.sin(t * 2.4 + k * 1.9 + n) : 1), each * (r.bars > 1 ? 0.62 : 1));
        const x = r.left ? lerp(W + r.f.w, m + r.f.w / 2, p) : lerp(-r.f.w, W - m - r.f.w / 2, p);
        g.save(); g.translate(x, r.y); g.fillStyle = way.hero; draw(g, r.f.cut, r.f.w, r.f.h, 1e9, "slam", { held: t }); g.restore();
      });
    };
  }

  // A row of columns that keeps rearranging itself, with a word on top of each step.
  function steps(env, words) {
    const { W, H, roll, way } = env, tall = H > W, sets = gather(words, tall ? 5 : 7, 0.28), n = sets.length, m = Math.min(W, H) * 0.03, cw = (W - m * 2) / n, inks = [way.a, way.b], up = roll() < 0.5;
    const items = sets.map((b, i) => { const type = setType(b, face(env, i), roll() < 0.4), upright = cw < W * 0.3 && type.text.length > 3, k = n < 2 ? 0.5 : i / (n - 1), top = H * lerp(up ? 0.62 : 0.2, up ? 0.16 : 0.62, k) + (i % 2 ? H * 0.06 : 0); return { type, upright, top, f: upright ? fit(type, H - top - m * 3, cw * 0.72, 1.25) : fit(type, cw * 0.88, (H - top) * 0.6, 1.5), ink: inks[(i + env.lean) % 2], x: m + cw * (i + 0.5) }; });
    if (n < 3) return sleeve(env, words); // one step is just a box
    return (g, t) => {
      solid(g);
      items.forEach((r, i) => {
        const u = t - r.type.start, p = spring(u + 0.13, 11, 0.15), idle = H * (0.93 + 0.03 * Math.sin(t * 2.6 + i * 1.3)), top = lerp(idle, r.top, p) + (u > 0 ? H * 0.03 * Math.sin(t * 2.6 + i * 1.1) + H * 0.035 * sway(words, t) * (i % 2 ? 1 : -1) : 0), w = cw * 0.9;
        g.fillStyle = r.ink; g.fillRect(r.x - w / 2, top, w, H * 1.2 - top);
        for (let k = 1; k < 4; k++) g.fillRect(r.x - w / 2, top - H * 0.028 * k * p, w, H * 0.028 * (0.62 - k * 0.14)); // the echo above each step
        if (p <= 0) return; g.save(); g.beginPath(); g.rect(r.x - w / 2, top, w, H * 1.2); g.clip();
        g.translate(r.x, r.upright ? top + m + r.f.w / 2 : top + m + r.f.h / 2); if (r.upright) g.rotate(-Math.PI / 2); g.fillStyle = way.hero; draw(g, r.f.cut, r.f.w, r.f.h, 1e9, "slam", { held: t }); g.restore();
      });
    };
  }

  return {
    id: "jazz", name: "Jazz", spot: [250, 0.8],
    casts: [{ loud: ["gothic", "gothic"], voice: "limelight", odd: "bodoni" }, { loud: ["gothic", "abril"], voice: "bodoni", odd: "gothic" }, { loud: ["any", "gothic"], voice: "limelight", odd: "unica" }],
    hits: ["punch", "whip"], knock: 0, shout: 0.3, gusto: 0.4, backdrop: "blocks", ways: [2, 0, 3, 1], wipes: ["cut", "side", "blinds"],
    odds: { crowd: 0.4, stack: 0.8, slam: 0.3, chase: 0.4, tunnel: 0, wheel: 0.7, march: 0.6, ribbon: 0.4, murmur: 1, cutout: 1.2, columns: 1, signs: 1.6, flaps: 0.9, lift: 0.8, dominoes: 0.5, elastic: 0.5, magnets: 0.4, pile: 0 }, own: { sleeve: 9, steps: 7 }, titles: ["sleeve", "steps", "cutout"],
    scenes: { sleeve, steps },
  };
});
