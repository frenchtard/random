// R&B: late, slow and satin.
Show.style((kit) => {
  "use strict";
  const { clamp, lerp, out, inOut, fit, setType, draw, gather, face, rgb, blend, EM } = kit;
  const solid = (g) => (g.globalCompositeOperation = "source-over");

  // Folds of satin, worked out small and stretched: soft is the whole idea.
  const cloth = document.createElement("canvas"), c = cloth.getContext("2d"); cloth.width = 96; cloth.height = 60; const pic = c.createImageData(96, 60);
  function satin(g, env, t) {
    const { W, H, way } = env, lo = rgb(blend(way.ground, "#000000", 0.35)), mid = rgb(blend(way.ground, way.a, 0.75)), hi = rgb(blend(way.a, "#ffffff", 0.45)), d = pic.data, s = t * 0.22 + env.phase, asp = W > H ? 1 : 0.62;
    for (let y = 0, i = 0; y < 60; y++) for (let x = 0; x < 96; x++, i += 4) {
      const u = (x / 96) * 3.2 * asp, v = (y / 60) * 2 / asp, w = u * 0.9 + v * 1.5 + 0.55 * Math.sin(v * 1.7 - s) + 0.35 * Math.sin(u * 2.1 + s * 0.8), f = 0.5 + 0.5 * Math.sin(w * 2.6 + s * 1.3 + 0.8 * Math.sin(w * 1.3 - s)), k = f * f * f, sheen = Math.max(0, f - 0.9) * 6;
      for (let n = 0; n < 3; n++) d[i + n] = lerp(lerp(lo[n], mid[n], k), hi[n], sheen); d[i + 3] = 255;
    }
    c.putImageData(pic, 0, 0); solid(g); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(cloth, 0, 0, W, H);
    g.globalAlpha = 0.3; g.fillStyle = way.ground; g.fillRect(-W, -H, W * 3, H * 3); g.globalAlpha = 1;
  }

  // Ink that arrives as a sweep of light: everything left of `p` is lit, with a gleam at the edge. In the lettering's own measure.
  const thin = (hex, a) => { const [r, q, b] = rgb(hex); return `rgba(${r},${q},${b},${a})`; };
  function sweep(g, cut, p, colour, gleam, keep = 1) {
    const e = lerp(-0.15, 1.3, clamp(p)), f = g.createLinearGradient(-cut.l, 0, cut.w - cut.l, -cut.h * 0.35), at = (v) => clamp(v);
    f.addColorStop(0, thin(colour, keep)); f.addColorStop(at(e - 0.26), thin(colour, keep)); f.addColorStop(at(e - 0.12), thin(gleam, keep)); f.addColorStop(at(e), thin(colour, 0)); f.addColorStop(1, thin(colour, p >= 1 ? keep : 0)); return f;
  }

  // One phrase at a time, drawn across the dark like a hand.
  function satinWords(env, words) {
    const { W, H, roll, way } = env, tall = H > W, sets = gather(words, 6, 0.9), light = blend(way.hero, "#ffffff", 0.7);
    const items = sets.map((b, i) => { const type = setType(b, face(env, i), false), side = i % 2 ? 1 : -1; return { type, side, f: fit(type, W * (tall ? 0.9 : 0.8), H * (tall ? 0.24 : 0.5), 1.05), y: tall ? (sets.length > 1 ? lerp(0.32, 0.68, i / (sets.length - 1)) : 0.5) : 0.5 + (sets.length > 1 ? side * 0.07 : 0) }; });
    return (g, t) => {
      solid(g);
      items.forEach((it, i) => {
        const next = items[i + 1], since = t - it.type.start; if (since < -0.12) return;
        const gone = next ? out((t - next.type.start + 0.24) / 0.42) : 0; if (gone > 0.97) return; const long = clamp(it.type.end - it.type.start + 0.25, 0.5, 1.6);
        g.save(); g.translate(W / 2 + it.side * W * (0.012 * since + 0.03 * gone), H * it.y - H * 0.05 * gone); const z = 1 + since * 0.012 + gone * 0.07; g.scale(z, z);
        const p = (since + 0.12) / long, keep = (1 - gone) ** 1.5;
        g.fillStyle = sweep(g, it.f.cut, p, blend(way.ground, "#000000", 0.4), blend(way.ground, "#000000", 0.4), 0.55 * keep); g.save(); g.translate(0, it.f.h * 0.045); draw(g, it.f.cut, it.f.w, it.f.h, 1e9, "slam", { held: t }); g.restore();
        g.fillStyle = sweep(g, it.f.cut, p, way.hero, light, keep); draw(g, it.f.cut, it.f.w, it.f.h, 1e9, "slam", { held: t }); g.restore();
      });
    };
  }

  // Standing on wet black lacquer, with the reflection to prove it.
  function lacquer(env, words) {
    const { W, H, way } = env, tall = H > W, sets = gather(words, 5, 0.9), light = blend(way.hero, "#ffffff", 0.6), dark = blend(way.ground, "#000000", 0.55), line = H * (tall ? 0.52 : 0.6);
    const items = sets.map((b, i) => { const type = setType(b, face(env, i), false); return { type, f: fit(type, W * 0.86, H * (tall ? 0.2 : 0.42), 1.05) }; });
    return (g, t, age) => {
      solid(g); const floor = g.createLinearGradient(0, line, 0, H); floor.addColorStop(0, thin(dark, 0.96)); floor.addColorStop(1, thin(dark, 0.72)); g.fillStyle = floor; g.fillRect(-W, line, W * 3, H * 2);
      const edge = g.createLinearGradient(0, 0, W, 0), at = 0.5 + 0.35 * Math.sin(age * 0.5 + env.phase); edge.addColorStop(0, thin(way.a, 0)); edge.addColorStop(at, thin(light, 0.9)); edge.addColorStop(1, thin(way.a, 0)); g.fillStyle = edge; g.fillRect(0, line - 1, W, 2);
      items.forEach((it, i) => {
        const next = items[i + 1], since = t - it.type.start; if (since < -0.12) return; const gone = next ? out((t - next.type.start + 0.24) / 0.42) : 0; if (gone > 0.97) return;
        const { cut, w, h } = it.f, p = (since + 0.12) / clamp(it.type.end - it.type.start + 0.2, 0.45, 1.4), keep = 1 - gone, x = W / 2 + (i % 2 ? 1 : -1) * W * (0.05 * gone + 0.008 * since), foot = (cut.h - cut.a) * (h / cut.h);
        g.save(); g.beginPath(); g.rect(-W, line, W * 3, H); g.clip(); g.translate(x, line + h / 2 - foot + h * 0.02); g.scale(1, -0.92); g.fillStyle = sweep(g, cut, p, way.a, way.hero, 0.34 * keep); draw(g, cut, w, h, 1e9, "slam", { held: t }); g.restore();
        g.save(); g.translate(x, line - h / 2 + foot); g.fillStyle = sweep(g, cut, p, way.hero, light, keep); draw(g, cut, w, h, 1e9, "slam", { held: t }); g.restore();
      });
      const fade = g.createLinearGradient(0, line, 0, line + H * 0.36); fade.addColorStop(0, thin(dark, 0)); fade.addColorStop(1, thin(dark, 1)); g.fillStyle = fade; g.fillRect(-W, line, W * 3, H * 2);
    };
  }

  return {
    id: "silk", name: "R&B", spot: [20, 0.9],
    casts: [{ loud: ["playfair", "abril"], voice: "yellowtail", odd: "bodoni" }, { loud: ["bodoni", "yellowtail"], voice: "playfair", odd: "abril" }, { loud: ["abril", "italiana"], voice: "yellowtail", odd: "playfair" }],
    hits: ["drift"], knock: 0, shout: 0, gusto: 0, grit: 0.3, ways: [1, 3], single: true, soft: 0.7, wipes: ["cut"], backdrop: satin,
    only: { satinWords: 3, lacquer: 2.4, signs: 1.5, ink: 1.4, shadows: 1.3, chrome: 1.1 }, titles: ["satinWords", "lacquer"], rest: "sheen",
    // Nobody singing: the title, barely there, catching the light.
    scenes: { satinWords, lacquer, sheen: (env, _, { shot }) => { const { W, H, way } = env, words = window.Lyrics.splitWords(shot.motif || shot.label || " ").slice(0, 6).map((w) => ({ ...w, start: 0, end: 0.1 })), type = setType(words, env.cast.voice, false), f = fit(type, W * 0.7, H * 0.3, 1.02); return (g, t, age) => { solid(g); g.translate(W / 2, H / 2); g.fillStyle = sweep(g, f.cut, 1, way.hero, way.hero, 0.16 * clamp(age)); draw(g, f.cut, f.w, f.h, 1e9); const p = (age % 5) / 3.4; if (p < 1) { const e = lerp(-0.2, 1.2, p), s = g.createLinearGradient(-f.cut.l, 0, f.cut.w, 0); s.addColorStop(0, thin(way.hero, 0)); s.addColorStop(clamp(e - 0.2), thin(way.hero, 0)); s.addColorStop(clamp(e), thin(way.hero, 0.85)); s.addColorStop(clamp(e + 0.12), thin(way.hero, 0)); s.addColorStop(1, thin(way.hero, 0)); g.fillStyle = s; draw(g, f.cut, f.w, f.h, 1e9, "slam", { held: t }); } }; } },
  };
});
