// Punk: scissors, glue and somebody else's photocopier.
Show.style((kit) => {
  "use strict";
  const { clamp, lerp, out, TAU, fit, setType, draw, gather, bites, face, blend, joltAt, FLIGHT, spring, sway, says, lag } = kit;
  const solid = (g) => (g.globalCompositeOperation = "source-over");
  const pale = (way) => (way.mode === "multiply" ? way.ground : way.hero), dark = (way) => (way.mode === "multiply" ? way.hero : way.ground);
  const marks = document.createElement("canvas").getContext("2d");

  // Every letter cut from a different magazine.
  function ransom(env, words) {
    const { W, H, roll, way, cast } = env, faces = [...cast.loud, cast.odd, cast.voice, "slab", "anton"].filter((f, i, all) => f !== "any" && all.indexOf(f) === i && document.fonts.check(`20px "${f}"`)).concat("any50", "any150");
    const paper = blend(pale(way), "#ffffff", 0.4), ink = dark(way), PAIRS = [[paper, ink], [ink, paper], [way.a, way.mode === "multiply" ? ink : paper], [paper, ink], [way.b, way.mode === "multiply" ? ink : paper]];
    const cut = words.map((w) => [...says(w)].map((s, at) => {
      const up = roll() < 0.62 ? s.toUpperCase() : s.toLowerCase(), f = roll.pick(faces); marks.font = `100px "${f}", sans-serif`; const m = marks.measureText(up), wide = Math.max(18, m.actualBoundingBoxLeft + m.actualBoundingBoxRight), high = Math.max(18, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent), z = 100 / Math.max(high, 40), [bg, fg] = PAIRS[Math.floor(roll() * 5)];
      const w0 = Math.max(56, wide * z * 1 + 34), h0 = 134, j = () => (roll() - 0.5) * 15;
      return { s: up, f, z, dx: (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, dy: (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, w: w0, h: h0, bg, fg, turn: (roll() - 0.5) * 0.24, off: (roll() - 0.5) * 22, t: w.start + (w.run || w.over ? lag(w, at) : Math.min(at, 8) * 0.014), pts: [[-w0 / 2 + j(), -h0 / 2 + j()], [w0 / 2 + j(), -h0 / 2 + j()], [w0 / 2 + j(), h0 / 2 + j()], [-w0 / 2 + j(), h0 / 2 + j()]] };
    }));
    // As many rows as fill the frame best.
    const wides = cut.map((ls) => ls.reduce((n, l) => n + l.w * 0.93, 0)), gap = 46; let best = null;
    for (let n = 1; n <= Math.min(words.length, 7); n++) {
      const all = wides.reduce((a, b) => a + b + gap, 0) / n, rows = [[]]; let x = 0;
      wides.forEach((w, i) => { if (x && x + w * 0.6 > all && rows.length < n) { rows.push([]); x = 0; } rows[rows.length - 1].push(i); x += w + gap; });
      const long = Math.max(...rows.map((r) => r.reduce((s, i) => s + wides[i] + gap, -gap))), s = Math.min((W * 0.92) / long, (H * 0.88) / (rows.length * 158)); if (!best || s > best.s) best = { rows, s };
    }
    const spots = [], { rows, s } = best, high = clamp((H * 0.8) / (rows.length * 158 * s), 1, 1.7); // an upright screen gets longer scraps
    rows.forEach((r, j) => { let x = -r.reduce((n, i) => n + wides[i] + gap, -gap) / 2 + (roll() - 0.5) * 40; for (const i of r) { for (const l of cut[i]) { spots.push({ ...l, x: x + l.w * 0.46, y: (j - (rows.length - 1) / 2) * 158 }); x += l.w * 0.93; } x += gap; } });
    return (g, t, age) => {
      solid(g); g.translate(W / 2, H / 2); g.scale(s * (1 + age * 0.01), s * high * (1 + age * 0.01)); g.textAlign = "left"; g.textBaseline = "alphabetic";
      const slap = sway(words, t, 0.12, 24);
      for (const [n, l] of spots.entries()) {
        const since = t - l.t; if (since < -0.07) continue;
        const far = clamp(-since / 0.07), hit = since > 0 ? 0.2 * Math.exp(-since / 0.09) * Math.cos(since * 26) : 0, still = 1 - far, q = Math.floor(t * 8 + n * 0.37) + n * 3;
        // Re-stuck by hand, eight times a second.
        g.save(); g.translate(l.x + still * (((q * 37) % 11) - 5) * 0.45, l.y + l.off + still * ((((q * 53) % 11) - 5) * 0.45 + slap * 9 * (n % 2 ? 1 : -1))); g.rotate(l.turn + far * 0.5 + still * ((((q * 29) % 11) - 5) * 0.0055 + slap * 0.05 * (n % 2 ? 1 : -1))); g.scale(1 + far * 0.8 - hit, 1 + far * 0.8 - hit);
        g.fillStyle = "rgba(0,0,0,.3)"; g.beginPath(); l.pts.forEach(([x, y]) => g.lineTo(x + 5 + far * 30, y + 7 + far * 40)); g.fill();
        g.fillStyle = l.bg; g.beginPath(); l.pts.forEach(([x, y]) => g.lineTo(x, y)); g.fill();
        g.scale(l.z, l.z); g.fillStyle = l.fg; g.font = `100px "${l.f}", sans-serif`; g.fillText(l.s, l.dx, l.dy); g.restore();
      }
    };
  }

  // Strips of torn paper pasted over each other, a loud one for each beat.
  function torn(env, words) {
    const { W, H, roll, way } = env, tall = H > W, sets = gather(words, tall ? 6 : 4, 0.35), high = H / sets.length, paper = blend(pale(way), "#ffffff", 0.25), ink = dark(way);
    const looks = way.mode === "multiply" ? [[ink, paper], [way.a, ink], [paper, ink], [way.b, ink]] : [[paper, ink], [way.a, paper], [ink, paper], [way.b, paper]], first = Math.floor(roll() * 4);
    const rip = (n) => Array.from({ length: n + 1 }, (_, i) => [i / n, (roll() - 0.5) * 0.1 + Math.sin(i * 0.7 + first) * 0.03]);
    const items = sets.map((b, i) => { const type = setType(b, face(env, i), roll() < 0.8), [bg, fg] = looks[(first + i) % 4]; return { type, bg, fg, side: i % 2 ? 1 : -1, y: high * (i + 0.5), top: rip(26), low: rip(26), tilt: (roll() - 0.5) * 0.05, f: fit(type, W * 0.9, high * 0.74, 1.9) }; });
    const shape = (g, it, grow) => { g.beginPath(); it.top.forEach(([u, v]) => g.lineTo((u - 0.5) * W * 1.24, -high * (0.54 + grow) + v * high)); [...it.low].reverse().forEach(([u, v]) => g.lineTo((u - 0.5) * W * 1.24, high * (0.54 + grow) + v * high)); g.fill(); };
    return (g, t) => {
      solid(g);
      for (const it of items) {
        const since = t - it.type.start; if (since < -FLIGHT) continue;
        const far = clamp(-since / FLIGHT) ** 0.7, hit = since > 0 ? Math.exp(-since / 0.12) * Math.cos(since * 24) * 0.04 : 0, over = since > 0 ? Math.exp(-since / 0.13) * Math.sin(since * 20) * W * 0.035 : 0;
        g.save(); g.translate(W / 2 + it.side * (far * W * 1.2 - over) + Math.sin(t * 1.5 + it.y) * W * 0.012, it.y + sway(words, t) * high * 0.05 * it.side); g.rotate(it.tilt + hit + 0.009 * Math.sin(t * 1.8 + it.y * 0.02));
        g.fillStyle = "rgba(0,0,0,.28)"; g.save(); g.translate(0, high * 0.05); shape(g, it, 0.02); g.restore();
        g.fillStyle = "#f4f1ea"; shape(g, it, 0.028); g.fillStyle = it.bg; shape(g, it, 0); // the white core shows where it ripped
        // The copier drags: the same word again, a bit late.
        const drag = W * (0.012 + 0.008 * Math.sin(t * 2.3 + it.y)) * (1 + 3 * joltAt(it.type.words, t)); g.globalAlpha = 0.28; g.fillStyle = it.fg; for (let k = 2; k; k--) { g.save(); g.translate(-it.side * drag * k, 0); draw(g, it.f.cut, it.f.w, it.f.h, 1e9, "slam", { held: t }); g.restore(); }
        g.globalAlpha = 1; draw(g, it.f.cut, it.f.w, it.f.h, 1e9, "slam", { held: t }); g.restore();
      }
    };
  }

  return {
    id: "punk", name: "Punk", spot: [350, 1],
    casts: [{ loud: ["anton", "slab"], voice: "elite", odd: "marker" }, { loud: ["any", "bowlby"], voice: "elite", odd: "slab" }, { loud: ["marker", "anton"], voice: "elite", odd: "bowlby" }, { loud: ["lacquer", "any"], voice: "elite", odd: "wetpaint" }, { loud: ["sixcaps", "anton"], voice: "lacquer", odd: "marker" }],
    hits: ["slam", "stamp", "stamp", "hurl", "skid", "plunge", "tumble", "tumble"], knock: 1.5, drive: 0.65, shout: 0.7, backdrop: "copier", wear: "copy", ways: [0, 2, 1, 3], wipes: ["cut", "cut", "side", "jaws", "down"],
    odds: { crowd: 1.2, stack: 1.4, slam: 1.4, wheel: 0, ribbon: 0, murmur: 0.3, tunnel: 0.4, march: 1.2, cutout: 1, pile: 1.6, dominoes: 0.8, elastic: 0.6, flaps: 0.5, signs: 0.3, lift: 0.3, swarm: 0.5, kaleido: 0.2, melt: 0.9, shatter: 2.4, crossword: 0.6, marquee: 0.2, stitched: 1, globe: 0.3 }, own: { ransom: 11, torn: 10 }, titles: ["ransom", "torn", "crowd"], lift: "burst",
    scenes: { ransom, torn },
  };
});
