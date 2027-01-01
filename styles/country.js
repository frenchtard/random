// Country: wood type off an old press, and the sun going down behind it.
Show.style((kit) => {
  "use strict";
  const { clamp, lerp, out, inOut, TAU, dice, fit, setType, draw, gather, beats, face, blend, rgb, joltAt, FLIGHT, spring, sway } = kit;
  const solid = (g) => (g.globalCompositeOperation = "source-over");
  const thin = (hex, a) => { const [r, q, b] = rgb(hex); return `rgba(${r},${q},${b},${a})`; };
  function star(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); }

  // A handbill: every line a different face, stretched to the same width, ruled off with stars.
  function playbill(env, words) {
    const { W, H, roll, way, cast } = env, tall = H > W, sets = gather(words, tall ? 6 : 4, 0.3), faces = [...cast.loud, cast.odd, cast.voice], m = Math.min(W, H) * 0.045, wide = W - m * 4.4;
    const rows = sets.map((b, i) => ({ type: setType(b, faces[(i + env.lean) % faces.length], roll() < 0.6), i })), natural = rows.map((r) => { const c = r.type.cut(3); return clamp((wide * c.h) / c.w, H * 0.1, H * 0.6); }), gap = m * 1.25, room = H - m * 4.6 - gap * (rows.length - 1), squeeze = room / natural.reduce((a, b) => a + b, 0);
    let y = m * 2.3 + (room - Math.min(room, natural.reduce((a, b) => a + b, 0) * Math.min(squeeze, 1.5))) / 2;
    rows.forEach((r, i) => { const h = natural[i] * Math.min(squeeze, 1.5); r.f = fit(r.type, wide, h, 1.6); r.y = y + h / 2; r.low = y + h + gap / 2; r.ink = i % 3 === 1 ? way.a : way.hero; y += h + gap; });
    return (g, t, age) => {
      const p = inOut(age / 0.5), wind = 0.012 * Math.sin(t * 1.3) + 0.012 * sway(words, t); g.translate(W / 2, 0); g.transform(1, 0, wind * 1.6, 1 + wind * 0.25, 0, 0); g.rotate(wind * 0.35); g.scale(0.94, 0.94); g.translate(-W / 2, H * 0.03); g.strokeStyle = way.hero; g.lineWidth = m * 0.24; g.strokeRect(m, m, W - m * 2, H - m * 2); g.lineWidth = m * 0.07; g.strokeRect(m * 1.45, m * 1.45, W - m * 2.9, H - m * 2.9); g.fillStyle = way.a; for (const [x, z] of [[m, m], [W - m, m], [m, H - m], [W - m, H - m]]) { g.save(); g.translate(x, z); g.rotate(t * 0.5 + x); star(g, 0, 0, m * 0.62 * p * (1 + 0.12 * Math.sin(t * 2.6 + x))); g.restore(); }
      rows.forEach((r, i) => {
        const since = t - r.type.start; if (since < -FLIGHT) return;
        if (i < rows.length - 1) { const u = out(since / 0.35); g.fillStyle = way.hero; g.fillRect(W / 2 - (wide / 2) * u, r.low - 1, wide * 0.42 * u, 2.4); g.fillRect(W / 2 + wide / 2 * u - wide * 0.42 * u, r.low - 1, wide * 0.42 * u, 2.4); g.fillStyle = way.a; for (const k of [-1, 0, 1]) star(g, W / 2 + k * m * 0.95, r.low, m * (k ? 0.26 : 0.4) * u); }
        // Pressed, with the ink a touch out of line.
        g.save(); g.translate(W / 2, r.y); const next = rows[i + 1], live = since < 0 ? 0 : spring(since, 9, 0.2) - (next ? 0.9 * spring(t - next.type.start + 0.05, 9, 0.2) : 0), down = (since > 0 ? 1 - 0.09 * Math.exp(-since / 0.1) * Math.cos(since * 24) : 1) * (0.93 + 0.1 * live + 0.012 * Math.sin(t * 2.2 + i * 1.7)); g.rotate(0.012 * live * Math.sin(t * 1.8 + i)); g.scale(down, down); g.fillStyle = r.ink === way.hero ? way.b : way.hero; g.globalAlpha = r.ink === way.hero ? 1 : 0.35; g.save(); g.translate(m * 0.13, m * 0.13); draw(g, r.f.cut, r.f.w, r.f.h, t, "stamp", { landed: true }); g.restore(); g.globalAlpha = 1; g.fillStyle = r.ink; draw(g, r.f.cut, r.f.w, r.f.h, t, "stamp", { landed: true }); g.restore();
      });
    };
  }

  // Words on the skyline at the end of the day, throwing shadows as long as the road.
  function sundown(env, words) {
    const { W, H, roll, way } = env, tall = H > W, night = way.mode === "screen" || kit.light(way.hero) > kit.light(way.ground), dark = night ? way.ground : way.hero, warm = way.a, line = H * (tall ? 0.6 : 0.66), sky = night ? blend(way.ground, way.a, 0.5) : way.ground, sun = blend(warm, "#ffffff", 0.35), R = Math.min(W * 0.36, H * 0.36), long = words[words.length - 1].end - words[0].start + 0.6;
    const ridge = (k) => { const r = dice(Math.floor(env.phase * 1e4) + k), a = [r() * 6, r() * 6, r() * 6]; return Array.from({ length: 41 }, (_, i) => { const u = i / 40; return line - H * (0.035 + 0.03 * k) * (1 + Math.sin(u * 5 + a[0]) + 0.5 * Math.sin(u * 11 + a[1]) + 0.18 * Math.sin(u * 27 + a[2])) * 0.7; }); };
    const hills = [2, 1].map((k) => ({ k, y: ridge(k), c: blend(sky, dark, k === 2 ? 0.38 : 0.62) })), sets = gather(words, 5, 0.7);
    const items = sets.map((b, i) => { const type = setType(b, face(env, i), roll() < 0.4); return { type, f: fit(type, W * 0.88, H * (tall ? 0.27 : 0.4), tall ? 2.2 : 1.2) }; }), early = kit.leave(sets, 0.36), ink = blend(dark, "#000000", 0.4), front = night ? kit.legible(way.hero, blend(sky, dark, 0.45), "#fff4e2", 0.42) : ink;
    return (g, t, age) => {
      solid(g); const s = g.createLinearGradient(0, 0, 0, line); s.addColorStop(0, sky); s.addColorStop(1, blend(sky, sun, 0.6)); g.fillStyle = s; g.fillRect(-W, -H, W * 3, H + line);
      env.encore?.(g, "sky", sky, [-W, -H, W * 3, H + line]);
      const sy = line - R * lerp(0.95, 0.1, clamp(age / long)); g.fillStyle = sun; g.beginPath(); g.arc(W * (0.5 + 0.18 * (env.lean ? 1 : -1)), sy, R, 0, TAU); g.fill();
      // Long thin clouds, sliding across the sun.
      for (let k = 0; k < 6; k++) { const wide = W * (0.3 + 0.12 * (k % 3)), x = (((k * 0.37 + env.phase + age * (0.018 + 0.006 * k)) % 1.5) - 0.25) * W, y = line * (0.16 + 0.125 * k), c = g.createLinearGradient(x - wide / 2, 0, x + wide / 2, 0), tone = k % 2 ? blend(sky, dark, 0.3) : blend(sun, "#ffffff", 0.3); c.addColorStop(0, thin(tone, 0)); c.addColorStop(0.5, thin(tone, 0.85)); c.addColorStop(1, thin(tone, 0)); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, wide / 2, H * (0.008 + 0.005 * (k % 3)), 0, 0, TAU); g.fill(); }
      for (const h of hills) { g.fillStyle = h.c; g.beginPath(); g.moveTo(-W * 0.1, H); h.y.forEach((y, i) => g.lineTo((i / 40) * W * 1.2 - W * 0.1 + ((env.lean ? 1 : -1) * age * 0.007 + 0.002 * Math.sin(t * 5 + i * 0.9)) * W * h.k, y)); g.lineTo(W * 1.1, H); g.fill(); }
      const f = g.createLinearGradient(0, line, 0, H); f.addColorStop(0, blend(dark, warm, 0.5)); f.addColorStop(1, blend(dark, warm, 0.12)); g.fillStyle = f; g.fillRect(-W, line, W * 3, H * 2);
      env.encore?.(g, "floor", dark, [-W, line, W * 3, H * 2]);
      items.forEach((it, i) => {
        const next = items[i + 1], since = t - it.type.start; if (since < -0.3 || (next && t > next.type.start - early[i + 1] * 0.28)) return; const { cut, w, h } = it.f, low = cut.h - cut.a, foot = low > cut.h * 0.08 ? 0 : low * (h / cut.h), heat = Math.sin(t * 1.6 + i), up = spring(since + 0.17, 10, 0.17), rise = Math.min(1, up), stretch = 1 + 0.55 * Math.max(-0.2, up > 1 || since > 0 ? up - 1 : 0), gone = next ? clamp((t - next.type.start + early[i + 1]) / (early[i + 1] * 0.67)) ** 2 : 0, drop = (1 - rise + gone) * (h * 1.15);
        g.save(); g.beginPath(); g.rect(-W, -H, W * 3, H + line + 1); g.clip(); g.translate(W / 2, line); g.transform(1, 0, 0.05 * sway(words, t) + 0.018 * Math.sin(t * 1.2), 1, 0, 0); g.scale(1 + 0.012 * heat, (1 + 0.035 * heat) * stretch); g.translate(0, -h / 2 + foot + drop); g.fillStyle = front; draw(g, cut, w, h, 1e9, "slam", { held: t }); g.restore();
        g.save(); g.beginPath(); g.rect(-W, line, W * 3, H); g.clip(); g.translate(W / 2, line); g.transform(1, 0, (env.lean ? -1 : 1) * (0.55 + 0.1 * Math.sin(age * 0.6)), -1.25 - 0.06 * heat, 0, 0); g.translate(0, -h / 2 + foot + drop); const q = g.createLinearGradient(0, 0, 0, -cut.a); q.addColorStop(0, thin(ink, 0.6)); q.addColorStop(1, thin(ink, 0)); g.fillStyle = q; draw(g, cut, w, h, 1e9, "slam", { held: t }); g.restore();
      });
    };
  }

  return {
    id: "country", name: "Country", spot: [45, 0.8],
    casts: [{ loud: ["rye", "holtwood"], voice: "smokum", odd: "slab" }, { loud: ["holtwood", "sancreek"], voice: "smokum", odd: "rye" }, { loud: ["slab", "rye"], voice: "sancreek", odd: "smokum" }, { loud: ["ultra", "holtwood"], voice: "yellowtail", odd: "rye" }, { loud: ["sixcaps", "ultra"], voice: "elite", odd: "sancreek" }],
    hits: ["stamp", "punch", "swing", "plunge", "launch"], knock: 0.25, shout: 0.3, gusto: 0.5, backdrop: "boards", wear: "wood", drab: 0.62, ways: [0, 2, 0, 3], wipes: ["cut", "side", "up", "lift"],
    odds: { crowd: 0.5, stack: 1.4, slam: 0.5, chase: 0.7, tunnel: 0, wheel: 1.2, march: 0.6, ribbon: 1, murmur: 0.8, cutout: 1, columns: 0.2, signs: 0.8, pile: 0.6, dominoes: 0.6, elastic: 0.5, magnets: 0.3, flaps: 0.3, lift: 0, swarm: 0.3, kaleido: 0.4, melt: 0.3, shatter: 0.3, crossword: 0.8, marquee: 1.6, stitched: 2.2, globe: 0.7 }, own: { playbill: 12, sundown: 9 }, titles: ["playbill", "sundown"],
    scenes: { playbill, sundown },
  };
});
