// Retro: chrome lettering on a night drive, taped off the television.
Show.style((kit) => {
  "use strict";
  const { clamp, lerp, out, inOut, TAU, dice, fit, setType, draw, gather, face, blend, rgb, joltAt, FLIGHT } = kit;
  const solid = (g) => (g.globalCompositeOperation = "source-over");
  const thin = (hex, a) => { const [r, q, b] = rgb(hex); return `rgba(${r},${q},${b},${a})`; };
  const mixInk = (hex, k) => blend(hex, "#ffffff", k), deep = (hex, k) => blend(hex, "#000000", k);

  // Sky over chrome over road, in the lettering's own measure.
  function chrome(g, cut, way) {
    const f = g.createLinearGradient(0, -cut.a, 0, cut.h - cut.a), stops = [[0, mixInk(way.a, 0.1)], [0.3, mixInk(way.a, 0.82)], [0.5, "#ffffff"], [0.52, deep(way.a, 0.45)], [0.72, mixInk(way.b, 0.25)], [1, mixInk(way.hero, 0.6)]];
    for (const [p, c] of stops) f.addColorStop(p, c); return f;
  }
  const skies = (way) => [deep(way.ground, 0.45), blend(way.ground, way.b, 0.8), mixInk(way.a, 0.12)];

  // The sun, the grid, and words coming up the road.
  function drive(env, words) {
    const { W, H, roll, way } = env, tall = H > W, line = H * (tall ? 0.56 : 0.6), [top, mid, low] = skies(way), R = Math.min(W * 0.4, H * 0.34), hot = mixInk(way.a, 0.35), r = dice(Math.floor(env.phase * 999)), stars = Array.from({ length: 60 }, () => [r() * W, r() * line * 0.8, 0.6 + r() * 1.3, r() * 6]);
    const items = gather(words, tall ? 6 : 9, tall ? 0.35 : 0.6).map((b, i) => { const type = setType(b, face(env, i), roll() < env.mood.shout); return { type, f: fit(type, W * (tall ? 0.92 : 0.86), H * (tall ? 0.36 : 0.44), tall ? 2.8 : 1.35) }; });
    return (g, t, age) => {
      solid(g); const jolt = joltAt(words, t), sky = g.createLinearGradient(0, 0, 0, line); sky.addColorStop(0, top); sky.addColorStop(0.6, mid); sky.addColorStop(1, low); g.fillStyle = sky; g.fillRect(-W, -H, W * 3, H + line);
      env.encore?.(g, "sky", mid, [-W, -H, W * 3, H + line]);
      g.fillStyle = "#ffffff"; for (const [x, y, s, k] of stars) { g.globalAlpha = 0.35 + 0.3 * Math.sin(t * 1.6 + k); g.fillRect(x, y, s, s); } g.globalAlpha = 1;
      const cy = line - R * 0.42; g.save(); g.beginPath(); g.rect(0, -H, W, H + line); g.clip(); const s = g.createLinearGradient(0, cy - R, 0, cy + R); s.addColorStop(0, mixInk(way.hero, 0.3)); s.addColorStop(1, hot); g.fillStyle = s;
      for (let i = 0; i < 12; i++) { const y = cy - R + (i * R * 2) / 12, slit = clamp((i - 3) / 9) * 0.62; g.save(); g.beginPath(); g.rect(W / 2 - R, y, R * 2, (R / 6) * (1 - slit) + 0.6 * (slit === 0)); g.clip(); g.beginPath(); g.arc(W / 2, cy, R, 0, TAU); g.fill(); g.restore(); } g.restore();
      g.fillStyle = deep(way.ground, 0.62); g.fillRect(-W, line, W * 3, H * 2);
      env.encore?.(g, "floor", deep(way.ground, 0.62), [-W, line, W * 3, H * 2]);
      for (const [wide, a] of [[5, 0.16], [1.4, 0.95]]) {
        g.strokeStyle = thin(hot, a); g.beginPath();
        for (let i = 0; i < 14; i++) { const p = ((i + t * 1.5) % 14) / 14, y = line + (H * 1.05 - line) * p ** 2.6; g.moveTo(-W * 0.1, y); g.lineTo(W * 1.1, y); }
        for (let i = -16; i <= 16; i++) { g.moveTo(W / 2 + i * W * 0.03, line); g.lineTo(W / 2 + i * W * 0.26, H * 1.05); } g.lineWidth = wide; g.stroke();
      }
      items.forEach((it, i) => {
        const next = items[i + 1], since = t - it.type.start; if (since < -0.16) return; const gone = next ? clamp((t - next.type.start + 0.12) / 0.34) : 0; if (gone >= 1) return;
        const p = clamp((since + 0.16) / 0.16), z = lerp(0.06, 1, p * p) * (1 + 0.05 * out(Math.max(0, since) / 2.5)) * (1 + gone * gone * 1.6), y = lerp(line, H * (tall ? 0.42 : 0.44), p * p) - gone * H * 0.12, { cut, w, h } = it.f;
        g.save(); g.translate(W / 2, y); g.scale(z, z); g.globalAlpha = 1 - gone;
        g.strokeStyle = deep(way.ground, 0.6); draw(g, cut, w, h, 1e9, "slam", { stroke: 26, held: t }); g.strokeStyle = thin(mixInk(way.b, 0.4), 1); draw(g, cut, w, h, 1e9, "slam", { stroke: 9, held: t });
        g.fillStyle = chrome(g, cut, way); draw(g, cut, w, h, 1e9, "slam", { held: t }); g.restore();
        // A glint where it lands.
        const gl = clamp(1 - Math.abs(since - 0.12) / 0.22) * (1 - gone); if (gl > 0) { g.save(); g.translate(W / 2 + w * 0.4 * (i % 2 ? -1 : 1), y - h * 0.36); g.rotate(since); g.fillStyle = "#fff"; const q = Math.min(W, H) * 0.09 * gl; for (let k = 0; k < 2; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(-q, 0); g.quadraticCurveTo(0, 0, 0, -q * 0.12); g.quadraticCurveTo(0, 0, q, 0); g.quadraticCurveTo(0, 0, 0, q * 0.12); g.quadraticCurveTo(0, 0, -q, 0); g.fill(); } g.restore(); }
      });
    };
  }

  // Third-generation videotape, tracking slipping whenever a word lands.
  const tape = document.createElement("canvas"), v = tape.getContext("2d");
  function tracking(env, words) {
    const { W, H, roll, way } = env, tall = H > W, k = 0.5, sets = gather(words, tall ? 6 : 4, 0.4), rows = sets.map((b, i) => ({ type: setType(b, face(env, i), roll() < 0.6) })), high = (H * 0.72) / rows.length; rows.forEach((r, i) => { r.f = fit(r.type, W * 0.86, high * 0.9, tall ? 2.9 : 1.9); r.y = H * 0.46 + (i - (rows.length - 1) / 2) * high; });
    const blue = mixInk(way.b, 0.25), red = mixInk(way.a, 0.25), pad = (n) => String(Math.floor(n)).padStart(2, "0");
    const played = document.createElement("canvas"), r = played.getContext("2d"), dpr = Math.min(1.5, kit.screen.dpr); played.width = Math.ceil(W * dpr); played.height = Math.ceil(H * dpr); r.scale(dpr, dpr);
    return (g, t, age) => {
      if (tape.width !== Math.round(W * k * 2) || tape.height !== Math.round(H * k * 2)) { tape.width = Math.round(W * k * 2); tape.height = Math.round(H * k * 2); }
      const jolt = joltAt(words, t), tick = Math.floor(t * 18), roll2 = dice(tick + 5), slip = Math.min(W, H) * (0.007 + 0.03 * jolt);
      v.setTransform(k * 2, 0, 0, k * 2, 0, 0); v.globalCompositeOperation = "source-over"; const bg = v.createLinearGradient(0, 0, W, H); const dim = kit.light(way.ground) > 0.4 ? 0.62 : 0; bg.addColorStop(0, deep(way.ground, Math.max(0.25, dim))); bg.addColorStop(1, deep(blend(way.ground, way.b, 0.45), dim)); /* a tape only glows in the dark */ v.fillStyle = bg; v.fillRect(0, 0, W, H);
      env.encore?.(v, "wall", deep(way.ground, Math.max(0.25, dim)));
      v.textAlign = "left"; v.globalCompositeOperation = "screen"; for (const [c, dx] of [[red, -slip * 1.6], [blue, slip * 1.6], [kit.light(way.hero) > 0.6 ? way.hero : "#fff6e6", 0]]) { v.fillStyle = c; for (const r of rows) { v.save(); v.translate(W / 2 + dx, r.y); draw(v, r.f.cut, r.f.w, r.f.h, t, "punch"); v.restore(); } }
      v.globalCompositeOperation = "source-over"; const osd = Math.min(W, H) * 0.075; v.font = `${osd}px "vt", monospace`; v.fillStyle = "#ffffff"; v.textBaseline = "alphabetic"; v.textAlign = "left"; v.globalAlpha = 0.9; v.fillText("PLAY \u25b6", osd * 0.8, osd * 1.35); v.textAlign = "right"; v.fillText(`0:${pad(t / 60)}:${pad(t % 60)}`, W - osd * 0.8, H - osd * 0.8); v.globalAlpha = 1;
      // Played back in strips: a slow wobble, one torn band, and rubbish along the bottom.
      solid(r); const n = 90, sh = tape.height / n, band = ((t * 0.17 + env.phase) % 1.25) * n; r.fillStyle = way.ground; r.fillRect(0, 0, W, H);
      for (let i = 0; i < n; i++) { const near = Math.max(0, 1 - Math.abs(i - band) / 5), foot = Math.max(0, (i - n * 0.955) / (n * 0.045)), dx = Math.sin(i * 0.21 + t * 2.1) * W * 0.0016 + near * W * (0.03 + 0.05 * jolt) * (roll2() - 0.35) + foot * W * 0.07 * Math.sin(tick + i); r.drawImage(tape, 0, i * sh, tape.width, sh, dx, (i * H) / n, W, H / n + 0.6); if (near > 0.45) { r.fillStyle = `rgba(255,255,255,${0.09 * near})`; r.fillRect(0, (i * H) / n, W, H / n); } }
      r.fillStyle = "rgba(255,255,255,.5)"; for (let i = 0; i < 34; i++) { const low = i < 20, y = low ? H * (0.955 + 0.045 * roll2()) : ((band + (roll2() - 0.5) * 7) * H) / n; r.fillRect(roll2() * W, y, W * 0.05 * roll2(), 1.6); }
      r.fillStyle = "rgba(0,0,0,.16)"; for (let y = 0; y < H; y += 4) r.fillRect(0, y, W, 1.5);
      solid(g); g.drawImage(played, 0, 0, W, H);
    };
  }

  return {
    id: "retro", name: "Retro", spot: [345, 1],
    casts: [{ loud: ["audiowide", "righteous"], voice: "yellowtail", odd: "monoton" }, { loud: ["righteous", "yellowtail"], voice: "michroma", odd: "audiowide" }, { loud: ["audiowide", "any"], voice: "yellowtail", odd: "righteous" }, { loud: ["faster", "any"], voice: "yellowtail", odd: "monoton" }, { loud: ["gravitas", "righteous"], voice: "vt", odd: "faster" }],
    needs: ["vt"], hits: ["punch", "whip", "slam", "skid", "flip", "launch", "unfold"], knock: 0.4, drive: 0.2, shout: 0.45, gusto: 0.7, split: true, backdrop: "scan", ways: [1, 3], wipes: ["blinds", "drop", "cut", "stairs", "lift", "up"],
    odds: { crowd: 0.6, stack: 0.8, slam: 0.8, chase: 0.8, tunnel: 1.6, wheel: 0.8, march: 1.6, murmur: 0.4, ribbon: 0.6, cutout: 0.7, columns: 0.5, signs: 1.8, flaps: 1.5, lift: 0.8, magnets: 0.6, pile: 0.6, dominoes: 0.6, elastic: 0.8, swarm: 1.6, kaleido: 1.2, melt: 1.1, shatter: 0.9, crossword: 0.8, marquee: 1.6, stitched: 0.1, globe: 1.6 }, own: { drive: 11, tracking: 9 }, titles: ["drive", "tracking", "tunnel"], lift: "grid",
    scenes: { drive, tracking },
  };
});
