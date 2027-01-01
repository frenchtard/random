// One scene each that only Heavy, Electronic, Hip-hop and Groovy have.
"use strict";
Show.extend("heavy", ({ clamp, lerp, out, dice, fit, setType, draw, gather, bites, face, overprint, joltAt, FLIGHT, TAU }) => {
  // The word lands hard enough to split the ground, and itself.
  function rupture(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H);
    const items = gather(words, bites(words, 10), 0.45).map((b, i) => {
      const type = setType(b, face(env, i), roll() < env.mood.shout), turned = tall && type.text.length > 5, f = fit(type, (turned ? H : W) * 0.9, (turned ? W : H) * 0.72, 1.5), a = (tall ? Math.PI / 2 : 0) + (roll() - 0.5) * 0.9, L = Math.hypot(W, H) * 0.62, main = [];
      for (let k = -9; k <= 9; k++) main.push([(k / 9) * L * Math.cos(a) - (roll() - 0.5) * m * 0.17 * Math.sin(a), (k / 9) * L * Math.sin(a) + (roll() - 0.5) * m * 0.17 * Math.cos(a)]);
      const twigs = Array.from({ length: 11 }, () => { let [x, y] = main[2 + Math.floor(roll() * 15)], d = a + roll.sign() * (0.6 + roll() * 0.9), p = [[x, y]]; for (let k = 0; k < 5; k++) { d += (roll() - 0.5) * 0.9; const s = m * (0.04 + roll() * 0.08); x += Math.cos(d) * s; y += Math.sin(d) * s; p.push([x, y]); } return p; });
      return { type, f, a, main, twigs, turn: turned ? (roll.sign() * Math.PI) / 2 : (roll() - 0.5) * 0.08 };
    });
    return (g, t) => {
      let i = 0; while (i < items.length - 1 && t >= items[i + 1].type.start - FLIGHT) i++; const it = items[i], since = t - it.type.start, open = out(since / 0.12) * m * 0.02 + Math.max(0, since) * m * 0.012, nx = -Math.sin(it.a), ny = Math.cos(it.a), far = Math.hypot(W, H);
      g.translate(W / 2, H / 2);
      const line = (p, grow, wide, colour) => { const n = p.length - 1, mid = p === it.main ? n / 2 : 0; g.fillStyle = colour; const one = [], two = []; p.forEach(([x, y], k) => { const u = p === it.main ? Math.abs(k - mid) / mid : k / n; if (u > grow + 0.01) return; const s = wide * (1 - u * 0.75) * (grow < 1 && u > grow - 0.2 ? 0.3 : 1); one.push([x + nx * s, y + ny * s]); two.unshift([x - nx * s, y - ny * s]); }); if (one.length < 2) return; g.beginPath(); one.concat(two).forEach(([x, y]) => g.lineTo(x, y)); g.fill(); };
      if (since > 0) { it.twigs.forEach((p, k) => line(p, clamp((since - 0.03 - k * 0.006) / 0.16), m * 0.007 + open * 0.14, k % 3 ? way.b : way.a)); line(it.main, clamp(since / 0.09), open * 1.6, way.a); }
      const word = () => { g.rotate(it.turn); overprint(g, env, it.f.cut, it.f.w, it.f.h, t, "slam", way.hero, joltAt(it.type.words, t)); };
      if (since <= 0) { g.save(); word(); g.restore(); return; }
      for (const s of [-1, 1]) { g.save(); g.translate(nx * open * s, ny * open * s); g.rotate(s * 0.006 * clamp(since / 0.1)); g.beginPath(); it.main.forEach(([x, y]) => g.lineTo(x, y)); const [x1, y1] = it.main[18], [x0, y0] = it.main[0]; g.lineTo(x1 + nx * far * s, y1 + ny * far * s); g.lineTo(x0 + nx * far * s, y0 + ny * far * s); g.closePath(); g.clip(); word(); g.restore(); }
    };
  }
  return { own: { rupture: 8 }, scenes: { rupture } };
});
Show.extend("neon", ({ clamp, lerp, out, fit, setType, draw, gather, bites, face, blend, rgb, joltAt, FLIGHT, TAU }) => {
  const thin = (hex, a) => { const [r, q, b] = rgb(hex); return `rgba(${r},${q},${b},${a})`; };
  // A lighting rig over a dark room: the beams swing on every word and the lettering is what they hit.
  function lasers(env, words) {
    const { W, H, roll, way } = env, tall = H > W, sets = gather(words, bites(words, 9), 0.45), hot = [blend(way.a, "#ffffff", 0.25), blend(way.hero, "#ffffff", 0.1)], R = Math.hypot(W, H) * 1.3;
    const items = sets.map((b, i) => { const type = setType(b, face(env, i), roll() < 0.7); return { type, f: fit(type, W * 0.86, H * (tall ? 0.36 : 0.62), tall ? 1.9 : 1.5) }; }), rigs = [[0.08, -0.03], [0.92, -0.03], [0.36, 1.03], [0.64, 1.03]];
    return (g, t) => {
      let i = 0; while (i < items.length - 1 && t >= items[i + 1].type.start - FLIGHT) i++; const it = items[i], since = t - it.type.start, jolt = joltAt(words, t); let swing = 0; items.forEach((x) => (swing += out((t - x.type.start + 0.06) / 0.22)));
      g.globalCompositeOperation = "source-over"; const dark = blend(way.ground, "#000000", 0.55); g.fillStyle = dark; g.fillRect(-W, -H, W * 3, H * 3);
      env.encore?.(g, "wall", dark); g.globalCompositeOperation = "screen";
      rigs.forEach(([x, y], k) => {
        const down = y < 0.5, base = down ? Math.PI / 2 : -Math.PI / 2, side = x < 0.5 ? 1 : -1, n = down ? 9 : 5, spread = (down ? 0.5 : 0.24) + 0.2 * Math.sin(swing * 1.9 + k), aim = base + side * (down ? -0.42 : 0.2) + 0.34 * Math.sin(swing * 1.35 + k * 1.7) + 0.05 * Math.sin(t * 0.9 + k), c = hot[k % 2];
        for (let j = 0; j < n; j++) { const a = aim + (j / (n - 1) - 0.5) * spread * 2, ex = Math.cos(a), ey = Math.sin(a); for (const [wide, al] of [[0.02, 0.09], [0.0045, 0.34 + 0.2 * jolt]]) { g.fillStyle = thin(c, al); g.beginPath(); g.moveTo(W * x, H * y); g.lineTo(W * x + ex * R - ey * R * wide, H * y + ey * R + ex * R * wide); g.lineTo(W * x + ex * R + ey * R * wide, H * y + ey * R - ex * R * wide); g.fill(); } }
      });
      g.globalCompositeOperation = "source-over"; g.translate(W / 2, H / 2); const z = 1 + Math.max(0, since) * 0.03; g.scale(z, z); const { cut, w, h } = it.f;
      // It's burned into the smoke behind, again and again, on the way back.
      for (let k = 5; k >= 1; k--) { const far = 1 + k * (0.13 + 0.05 * jolt) + 0.03 * Math.sin(t * 2.2 - k * 0.8), a = (0.42 - 0.07 * k) * clamp((since - k * 0.035) / 0.05); if (a <= 0) continue; g.save(); g.translate(W * 0.018 * k * Math.sin(t * 0.9 + i), H * 0.02 * k * Math.cos(t * 0.7 + i)); g.scale(far, far); g.globalCompositeOperation = "screen"; g.strokeStyle = thin(hot[(k + i) % 2], a); draw(g, cut, w, h, t - k * 0.035, "punch", { stroke: 5 / far, landed: true }); g.restore(); }
      for (const [s, al] of [[52, 0.1], [30, 0.16], [14, 0.4]]) { g.strokeStyle = thin(hot[0], al); draw(g, cut, w, h, t, "punch", { stroke: s, landed: true }); }
      g.fillStyle = blend(way.ground, "#000000", 0.7); draw(g, cut, w, h, t, "punch", { landed: true });
      g.save(); const lit = clamp(since / 0.05) * (0.7 + 0.3 * Math.exp(-Math.max(0, since - 0.2) / 0.9) + 0.08 * Math.sin(t * 6)); g.globalAlpha = clamp(lit); g.fillStyle = way.hero; draw(g, cut, w, h, t, "punch", { landed: true }); g.restore();
      g.strokeStyle = way.hero; draw(g, cut, w, h, t, "punch", { stroke: 4, landed: true });
    };
  }
  return { own: { lasers: 8 }, scenes: { lasers } };
});
Show.extend("street", ({ clamp, lerp, out, dice, fit, setType, draw, gather, face, blend, legible, rgb, joltAt, FLIGHT, TAU }) => {
  const thin = (hex, a) => { const [r, q, b] = rgb(hex); return `rgba(${r},${q},${b},${a})`; };
  // Straight onto the wall, close enough that it runs.
  function spray(env, words) {
    const { W, H, roll, way } = env, tall = H > W, sets = gather(words, tall ? 6 : 3, 0.35), m = Math.min(W, H), high = (H * 0.84) / sets.length, inks = [way.hero, legible(way.a, way.ground, way.mode === "screen" ? "#ffffff" : way.hero, 0.36)];
    const rows = sets.map((b, i) => {
      const type = setType(b, i % 2 ? env.cast.voice : "marker", roll() < 0.75), f = fit(type, W * (tall ? 0.8 : 0.88), high * 0.86, tall ? 2.6 : 1.4), y = H * 0.47 + (i - (sets.length - 1) / 2) * high, x = W / 2 + (roll() - 0.5) * W * (tall ? 0.02 : 0.05), r = dice(Math.floor(roll() * 1e9));
      return { type, f, x, y, turn: (roll() - 0.5) * 0.1, ink: inks[(i + env.lean) % 2], runs: Array.from({ length: 5 + Math.floor(f.w / m * 5) }, () => ({ x: (r() - 0.5) * 0.92, y: 0.1 + r() * 0.3, long: high * (0.16 + r() ** 2 * 0.7), wide: m * (0.004 + r() * 0.006), wait: 0.08 + r() * 0.5, slow: 0.7 + r() * 1.6 })), mist: Array.from({ length: 70 }, () => { const a = r() * TAU, d = 0.5 + r() ** 2 * 0.35; return [Math.cos(a) * d * f.w * 1.02, Math.sin(a) * d * f.h * 1.15, m * (0.0015 + r() ** 3 * 0.006)]; }) };
    });
    return (g, t) => {
      g.globalCompositeOperation = "source-over";
      for (const r of rows) {
        const since = t - r.type.start; if (since < -FLIGHT) continue; const { cut, w, h } = r.f, wet = clamp(since / 0.06);
        g.save(); g.translate(r.x, r.y); g.rotate(r.turn); g.lineCap = "round";
        if (wet) { for (const [s, al] of [[84, 0.035], [70, 0.04], [56, 0.05], [42, 0.07], [28, 0.1], [14, 0.14]]) { g.strokeStyle = thin(r.ink, al * wet); draw(g, cut, w, h, t, "slam", { stroke: s, landed: true }); } g.fillStyle = r.ink; g.globalAlpha = wet * 0.8; g.beginPath(); for (const [x, y, d] of r.mist) { g.moveTo(x + d, y); g.arc(x, y, d, 0, TAU); } g.fill(); g.globalAlpha = 1; }
        g.fillStyle = r.ink; draw(g, cut, w, h, t, "slam", { landed: true });
        // Drips: quick at first, then thinking about it.
        for (const d of r.runs) { const u = since - d.wait; if (u <= 0) continue; const l = d.long * (1 - Math.exp(-u / d.slow)), x = d.x * w, y = d.y * h; g.strokeStyle = r.ink; g.lineWidth = d.wide; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + l); g.stroke(); g.fillStyle = r.ink; g.beginPath(); g.arc(x, y + l, d.wide * 0.85, 0, TAU); g.fill(); }
        g.restore();
      }
    };
  }
  return { needs: ["marker"], own: { spray: 7 }, scenes: { spray } };
});
Show.extend("groove", ({ clamp, lerp, out, fit, setType, draw, gather, face, blend, joltAt, FLIGHT }) => {
  // Lettering with its own ripples: stripes that keep spreading, like a sweater from 1974.
  function stripes(env, words) {
    const { W, H, roll, way } = env, tall = H > W, sets = gather(words, tall ? 5 : 3, 0.5), high = (H * 0.8) / sets.length;
    const rows = sets.map((b, i) => { const type = setType(b, face(env, i), false); return { type, f: fit(type, W * 0.74, high * 0.64, 1.25), y: H / 2 + (i - (sets.length - 1) / 2) * high, x: W / 2 + (sets.length > 1 ? (i % 2 ? 1 : -1) * W * 0.03 : 0) }; }), mid = blend(way.a, way.b, 0.5), bands = [way.a, way.ground, way.b, way.ground, mid, way.ground];
    return (g, t) => {
      g.globalCompositeOperation = "source-over"; const jolt = joltAt(words, t);
      for (let k = bands.length; k > 0; k--) for (const r of rows) { const since = t - r.type.start - k * 0.028; if (since < 0) continue; const p = out(since / 0.22), s = (k * 25 + 9 * jolt + 5 * Math.sin(t * 3.4 - k * 0.8)) * p + 6; g.save(); g.translate(r.x, r.y + Math.sin(t * 2.1 - k * 0.42) * H * 0.006 * k); g.rotate(0.02 * Math.sin(t * 2.1 - k * 0.3)); g.strokeStyle = bands[k - 1]; draw(g, r.f.cut, r.f.w, r.f.h, 1e9, "slam", { stroke: s * 2, held: t }); g.restore(); }
      for (const r of rows) { g.save(); g.translate(r.x, r.y); g.rotate(0.02 * Math.sin(t * 2.1)); g.fillStyle = way.hero; draw(g, r.f.cut, r.f.w, r.f.h, t, "punch", { landed: true }); g.restore(); }
    };
  }
  return { own: { stripes: 8 }, scenes: { stripes } };
});
