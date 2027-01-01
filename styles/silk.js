// R&B: late, slow and satin.
Show.style((kit) => {
  "use strict";
  const { clamp, lerp, out, inOut, fit, setType, draw, gather, face, rgb, blend, EM, TAU } = kit;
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

  // Lettering that hangs like cloth: painted flat on a sheet of its own, then let go in thin strips, each a little late.
  function drape(W, H) {
    const q = Math.min(1.5, kit.screen.dpr), flat = document.createElement("canvas"), hung = document.createElement("canvas"); for (const s of [flat, hung]) { s.width = Math.ceil(W * q); s.height = Math.ceil(H * q); } const f = flat.getContext("2d"), z = hung.getContext("2d"), n = Math.min(150, Math.ceil(W / 7)), sw = flat.width / n;
    return {
      ink: f, clear() { f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, flat.width, flat.height); f.scale(q, q); },
      /** Hang it: `lift(x)` is how far down each strip sits, `x` from 0 to 1. */
      hang(g, lift) { z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, hung.width, hung.height); for (let i = 0; i < n; i++) { const x = (i + 0.5) / n, a = lift(x), b = lift(x + 0.01) - a; z.drawImage(flat, i * sw, 0, sw, flat.height, i * sw, a * q - flat.height * b * 0.02, sw + 0.7, flat.height * (1 + b * 0.04)); } g.drawImage(hung, 0, 0, W, H); },
      /** The same in rows, for a reflection: `slide(y)` is how far sideways, `y` in pixels. */
      ripple(g, from, to, slide) { const rows = Math.ceil((to - from) / 5), rh = (to - from) / rows; z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, hung.width, hung.height); for (let i = 0; i < rows; i++) { const y = from + i * rh; z.drawImage(flat, 0, y * q, flat.width, rh * q, slide(y) * q, y * q, flat.width, rh * q + 0.7); } g.drawImage(hung, 0, 0, W, H); },
    };
  }

  // One phrase at a time, drawn across the dark like a hand, and never quite still.
  function satinWords(env, words) {
    const { W, H, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, 6, 0.9), early = kit.leave(sets, 0.24), light = blend(way.hero, "#ffffff", 0.7), sheet = drape(W, H);
    const items = sets.map((b, i) => { const type = setType(b, face(env, i), false), side = i % 2 ? 1 : -1; return { type, side, f: fit(type, W * (tall ? 0.9 : 0.86), H * (tall ? 0.3 : 0.66), tall ? 2.4 : 1.2), y: tall ? (sets.length > 1 ? lerp(0.34, 0.66, i / (sets.length - 1)) : 0.5) : 0.5 + (sets.length > 1 ? side * 0.05 : 0) }; });
    return (g, t) => {
      solid(g); const pulse = words.reduce((v, w) => (t > w.start ? Math.max(v * 0.6, Math.exp(-(t - w.start) / 0.55)) : v), 0);
      items.forEach((it, i) => {
        const next = items[i + 1], since = t - it.type.start; if (since < -0.12) return;
        const gone = next ? out((t - next.type.start + early[i + 1]) / (early[i + 1] * 1.75)) : 0; if (gone > 0.97) return; const long = clamp(it.type.end - it.type.start + 0.25, 0.5, 1.6), k = sheet.ink; sheet.clear();
        k.save(); k.translate(W / 2 + it.side * W * (0.012 * Math.min(4, since) + 0.03 * gone), H * it.y - H * 0.05 * gone); const z = 1 + Math.min(4, since) * 0.012 + gone * 0.07; k.scale(z, z);
        const p = (since + 0.12) / long, keep = (1 - gone) ** 1.5, shade = blend(way.ground, "#000000", 0.4);
        k.fillStyle = sweep(k, it.f.cut, p, shade, shade, 0.55 * keep); k.save(); k.translate(0, it.f.h * 0.045); draw(k, it.f.cut, it.f.w, it.f.h, 1e9, "slam", { held: t }); k.restore();
        k.fillStyle = sweep(k, it.f.cut, p, way.hero, light, keep); draw(k, it.f.cut, it.f.w, it.f.h, 1e9, "slam", { held: t }); k.restore();
        // The folds of the satin run through the letters too, as light and as movement.
        k.save(); k.globalCompositeOperation = "source-atop"; for (let j = 0; j < 4; j++) { const x = W * (((j * 0.31 + t * 0.09 + env.phase) % 1.3) - 0.15), wide = W * 0.1, v = k.createLinearGradient(x - wide, 0, x + wide, H * 0.12); v.addColorStop(0, thin(way.a, 0)); v.addColorStop(0.45, thin(way.a, 0.6 * keep)); v.addColorStop(0.62, thin("#ffffff", 0.75 * keep)); v.addColorStop(1, thin("#ffffff", 0)); k.fillStyle = v; k.fillRect(x - wide, 0, wide * 2, H); } k.restore();
        const high = m * (0.02 + 0.03 * pulse + 0.07 * gone); sheet.hang(g, (x) => high * (Math.sin(x * 5.2 - t * 2.1 + i) + 0.45 * Math.sin(x * 11 - t * 3.3)));
      });
    };
  }

  // Standing in wet black lacquer, with the reflection to prove it. Every word sends a ring across the floor.
  function lacquer(env, words) {
    const { W, H, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, 5, 0.9), early = kit.leave(sets, 0.24), light = blend(way.hero, "#ffffff", 0.6), dark = blend(way.ground, "#000000", 0.55), line = H * (tall ? 0.54 : 0.62), sheet = drape(W, H);
    const items = sets.map((b, i) => { const type = setType(b, face(env, i), false); return { type, f: fit(type, W * 0.9, H * (tall ? 0.26 : 0.5), tall ? 1.7 : 1.25) }; });
    return (g, t, age) => {
      solid(g); env.encore?.(g, "hall", way.ground);
      const floor = g.createLinearGradient(0, line, 0, H); floor.addColorStop(0, thin(dark, 0.96)); floor.addColorStop(1, thin(dark, 0.72)); g.fillStyle = floor; g.fillRect(-W, line, W * 3, H * 2);
      env.encore?.(g, "floor", dark, [-W, line, W * 3, H * 2]);
      const at = 0.5 + 0.38 * Math.sin(age * 0.9 + env.phase), shaft = g.createLinearGradient(W * (at - 0.22), 0, W * (at + 0.22), 0); shaft.addColorStop(0, thin(way.a, 0)); shaft.addColorStop(0.5, thin(way.a, 0.34)); shaft.addColorStop(1, thin(way.a, 0)); g.fillStyle = shaft; g.beginPath(); g.moveTo(W * (at - 0.05), -H * 0.1); g.lineTo(W * (at + 0.05), -H * 0.1); g.lineTo(W * (at + 0.24), line); g.lineTo(W * (at - 0.24), line); g.fill();
      const paint = (k, up) => items.forEach((it, i) => {
        const next = items[i + 1], since = t - it.type.start; if (since < -0.12) return; const gone = next ? out((t - next.type.start + early[i + 1]) / (early[i + 1] * 1.75)) : 0; if (gone > 0.97) return;
        const { cut, w, h } = it.f, p = (since + 0.12) / clamp(it.type.end - it.type.start + 0.2, 0.45, 1.4), keep = 1 - gone, x = W / 2 + (i % 2 ? 1 : -1) * W * (0.05 * gone + 0.008 * Math.min(4, since)), sink = h * 0.5 * gone + h * 0.012 * Math.sin(t * 1.5 + i), tip = 0.012 * Math.sin(t * 1.1 + i * 2);
        k.save(); k.beginPath(); k.rect(-W, up ? -H : line, W * 3, up ? H + line : H * 2); k.clip(); k.translate(x, line); if (!up) k.scale(1, -0.92); k.rotate(tip); k.translate(0, -h / 2 + sink); k.fillStyle = up ? sweep(k, cut, p, way.hero, light, keep) : sweep(k, cut, p, blend(way.a, way.hero, 0.4), way.hero, 0.62 * keep); draw(k, cut, w, h, 1e9, "slam", { held: t }); k.restore();
      });
      sheet.clear(); paint(sheet.ink, false); let stir = 0.35; for (const w of words) if (t > w.start) stir = Math.max(stir * 0.8, 1.5 * Math.exp(-(t - w.start) / 0.6));
      sheet.ripple(g, line, H, (y) => { const d = (y - line) / (H - line); return m * (0.006 + 0.03 * d) * (0.5 + stir) * (Math.sin(d * 26 - t * 4.2) + 0.5 * Math.sin(d * 47 + t * 5.5)); });
      const fade = g.createLinearGradient(0, line, 0, line + H * 0.4); fade.addColorStop(0, thin(dark, 0)); fade.addColorStop(1, thin(dark, 0.94)); g.fillStyle = fade; g.fillRect(-W, line, W * 3, H * 2);
      g.save(); g.beginPath(); g.rect(-W, line, W * 3, H * 2); g.clip(); g.strokeStyle = light; for (const w of words) { const u = t - w.start; if (u < 0 || u > 1.9) continue; for (const d of [0, 0.22]) { const v = u - d; if (v <= 0) continue; const r = W * 0.42 * out(v / 1.9) + m * 0.04; g.globalAlpha = 0.5 * (1 - v / 1.9) ** 2; g.lineWidth = Math.max(1, m * 0.005 * (1 - v / 2.2)); g.beginPath(); g.ellipse(W / 2, line + m * 0.05, r, r * 0.17, 0, 0, TAU); g.stroke(); } } g.restore(); g.globalAlpha = 1;
      const edge = g.createLinearGradient(0, 0, W, 0); edge.addColorStop(0, thin(way.a, 0)); edge.addColorStop(at, thin(light, 0.9)); edge.addColorStop(1, thin(way.a, 0)); g.fillStyle = edge; g.fillRect(0, line - 1, W, 2);
      paint(g, true);
    };
  }

  return {
    id: "silk", name: "R&B", spot: [20, 0.9],
    casts: [{ loud: ["playfair", "abril"], voice: "yellowtail", odd: "bodoni" }, { loud: ["bodoni", "yellowtail"], voice: "playfair", odd: "abril" }, { loud: ["abril", "italiana"], voice: "yellowtail", odd: "playfair" }, { loud: ["gloock", "instrument"], voice: "pinyon", odd: "italiana" }, { loud: ["sixcaps", "gloock"], voice: "pinyon", odd: "instrument" }],
    hits: ["drift"], knock: 0, shout: 0, gusto: 0, ways: [1, 3], single: true, soft: 0.7, wipes: ["cut"], backdrop: satin,
    only: { satinWords: 3, lacquer: 2.4, signs: 1.5, ink: 1.4, shadows: 1.3, chrome: 1.1, swarm: 1.2, melt: 0.9, strings: 1.6, contours: 1.2, fogged: 1.2, banners: 2.4, helix: 2, lens: 1.9, taffy: 1.6, eclipse: 1.8, slowturn: 1.8, spill: 1.6, passing: 1.4, flag: 1.6, mosaic: 1, inside: 0.9, downpour: 1.8, arena: 0.6 }, titles: ["satinWords", "banners", "lacquer"], rest: "sheen",
    // Nobody singing: the title, barely there, catching the light.
    scenes: { satinWords, lacquer, sheen: (env, _, { shot }) => { const { W, H, way } = env, words = window.Lyrics.splitWords(shot.motif || shot.label || " ").slice(0, 6).map((w) => ({ ...w, start: 0, end: 0.1 })), type = setType(words, env.cast.voice, false), f = fit(type, W * 0.7, H * 0.3, 1.02); return (g, t, age) => { solid(g); g.translate(W / 2, H / 2); g.fillStyle = sweep(g, f.cut, 1, way.hero, way.hero, 0.16 * clamp(age)); draw(g, f.cut, f.w, f.h, 1e9); const p = (age % 5) / 3.4; if (p < 1) { const e = lerp(-0.2, 1.2, p), s = g.createLinearGradient(-f.cut.l, 0, f.cut.w, 0); s.addColorStop(0, thin(way.hero, 0)); s.addColorStop(clamp(e - 0.2), thin(way.hero, 0)); s.addColorStop(clamp(e), thin(way.hero, 0.85)); s.addColorStop(clamp(e + 0.12), thin(way.hero, 0)); s.addColorStop(1, thin(way.hero, 0)); g.fillStyle = s; draw(g, f.cut, f.w, f.h, 1e9, "slam", { held: t }); } }; } },
  };
});
