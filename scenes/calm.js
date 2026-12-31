// Quiet scenes. Nothing here hits anything: the words turn up through light, paper, thread and glass.
"use strict";
Show.share(({ screen, clamp, lerp, out, inOut, TAU, dice, fit, setType, draw, gather, bites, face, blend, spring, over, flood, light, board, inkOn, legible, glow, lamp, picture, soften, says, rgb, sway, lag }) => {
  const veil = (hex, a) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };
  const palest = (way) => [way.a, way.b, way.hero, way.ground].reduce((x, c) => (light(c) > light(x) ? c : x)), darkest = (way) => [way.a, way.b, way.hero, way.ground].reduce((x, c) => (light(c) < light(x) ? c : x));
  const paperOf = (way, white = 0.55) => { let c = blend(palest(way), "#fffdf7", white); for (let k = 0; light(c) < 0.8 && k < 9; k++) c = blend(c, "#ffffff", 0.2); return c; };
  const deepOf = (way, dark = 0.55) => { let c = blend(darkest(way), "#0a0912", dark); for (let k = 0; light(c) > 0.16 && k < 9; k++) c = blend(c, "#05040a", 0.3); return c; };
  /** Words set in a few rows, each as big as it can be, filling a box round the middle. */
  function rowsOf(env, words, { most = 2, w = 0.82, h = 0.86, give = 1.2, quickest = 1, voice, high: most1 = 0.24 } = {}) {
    const { W, H, roll } = env, tall = H > W, sets = gather(words, Math.min(tall ? most + 2 : most, Math.max(bites(words, 9), Math.ceil(words.length / 3))), quickest), high = (H * (tall ? h * 0.84 : h)) / sets.length;
    const list = sets.map((b, i) => { const type = setType(b, voice || face(env, i), false), f = fit(type, W * w, Math.min(high * 0.84, H * (tall ? most1 : 0.56)), give); return { type, f, t: type.start, w: f.w, h: f.h }; });
    const all = list.reduce((a, r) => a + r.h, 0), gap = Math.min(H * 0.07, all * 0.16); let y = H / 2 - (all + gap * (list.length - 1)) / 2;
    list.forEach((r, i) => { r.y = y + r.h / 2; y += r.h + gap; r.x = W / 2 + ((i + env.lean) % 2 ? 1 : -1) * (W * 0.46 - r.w / 2) * 0.42 * (list.length > 1); });
    return list;
  }

  // Turned to run up a phone, a scene's height is the screen's width, and there's nothing kept free below it.
  const across = (H) => (H < screen.h * 0.7 ? H : screen.h);

  /* ---------- Fogged glass ---------- */
  // Wiped into a misted window with a fingertip. What's outside shows through, and then it starts to run.
  function fogged(env, words) {
    const { W, H, roll, way } = env, m = Math.min(W, H), tall = H > W, rows = rowsOf(env, words, tall ? { w: 0.83, h: 1, give: 2.5, high: 0.4 } : { w: 0.82, give: 1.25 }), K = Math.min(1.5, screen.dpr, 1500 / Math.max(W, H)), F = screen.h, pane = board(W * K, F * K), z = pane.getContext("2d"), street = board(W / 4, F / 4), sg = street.getContext("2d");
    const night = deepOf(way, 0.45), lamps = [way.a, way.b, way.hero].map((c) => glow(blend(c, "#ffffff", 0.12))), lights = Array.from({ length: 26 }, (_, i) => [roll(), 0.06 + roll() * 0.88, 0.05 + roll() ** 2 * 0.13, i % 3, roll() * TAU]), drops = lamps.map((_, i) => glow(blend([way.a, way.b, way.hero][i], "#ffffff", 0.3), true));
    const mist = blend(paperOf(way, 0.35), night, 0.12), bead = board(256, 256); { const b = bead.getContext("2d"); for (let i = 0; i < 900; i++) { b.fillStyle = i % 3 ? "rgba(255,255,255,.10)" : veil(night, 0.09); b.beginPath(); b.arc(roll() * 256, roll() * 256, 0.4 + roll() ** 4 * 2.6, 0, TAU); b.fill(); } }
    // Runs start from wherever a letter ends, and take their time.
    const runs = rows.flatMap((r) => Array.from({ length: 3 + Math.round((r.w / W) * 5) }, () => ({ x: r.x + (roll() - 0.5) * r.w * 0.9, y: r.y + r.h * (0.1 + roll() * 0.34), t: r.type.words[Math.floor(roll() * r.type.words.length)].start + 0.4 + roll() * 1.4, far: H * (0.12 + roll() * 0.4), slow: 1.4 + roll() * 2.6, wide: m * (0.004 + roll() * 0.005), wob: roll() * TAU })));
    let beads = null;
    return (g, t, age) => {
      // Seen clearly through the letters, but only faintly, or they'd drown them. The mist is what really catches the light.
      const shine = (g, much) => { g.globalAlpha = much; g.drawImage(street, 0, 0, W, F); g.globalAlpha = 1; };
      sg.setTransform(0.25, 0, 0, 0.25, 0, 0); sg.clearRect(0, 0, W, F); sg.globalCompositeOperation = "screen"; for (const [x, y, r, c, p] of lights) { const X = W * (((((x + t * (c - 1 || 0.5) * (0.012 + r * 0.16)) % 1.4) + 1.4) % 1.4) - 0.2), Y = F * (y + 0.01 * Math.cos(t * 0.4 + p)), on = 0.6 + 0.25 * Math.sin(t * 0.8 + p); lamp(sg, lamps[c], X, Y, m * r * 7, on * 0.8); lamp(sg, drops[c], X, Y, m * r * 2.4, on); }
      flood(g, W, H, night); g.globalCompositeOperation = "screen"; shine(g, 0.22); over(g);
      z.setTransform(K, 0, 0, K, 0, 0); z.globalCompositeOperation = "copy"; const fog = z.createLinearGradient(0, 0, W * 0.3, F); const thin = 0.03 * Math.sin(t * 0.6 + env.phase); fog.addColorStop(0, veil(mist, 0.86 + thin)); fog.addColorStop(0.55, veil(blend(mist, way.b, 0.16), 0.82 - thin)); fog.addColorStop(1, veil(blend(mist, way.a, 0.3), 0.76 + thin)); z.fillStyle = fog; z.fillRect(0, 0, W, F);
      z.globalCompositeOperation = "source-atop"; shine(z, 0.62); z.globalAlpha = 1; z.fillStyle = beads ||= z.createPattern(bead, "repeat"); z.fillRect(0, 0, W, F); z.globalCompositeOperation = "destination-out"; z.strokeStyle = z.fillStyle = "#000"; z.lineCap = "round";
      for (const r of rows) { const slim = clamp((r.f.cut.w / Math.max(1, says({ text: r.f.cut.text || "" }).length || r.f.cut.parts.length) - 100) / 50); z.save(); z.translate(r.x, r.y); z.globalAlpha = 0.35; draw(z, r.f.cut, r.w, r.h, t, "drift", { landed: true, stroke: 4 + 22 * slim }); z.globalAlpha = 1; if (slim > 0.1) draw(z, r.f.cut, r.w, r.h, t, "drift", { landed: true, stroke: 7 * slim }); // a finger that wide would close up the holes in narrow letters
        draw(z, r.f.cut, r.w, r.h, t, "drift", { landed: true }); z.restore(); }
      z.globalAlpha = 1; for (const d of runs) { const u = t - d.t; if (u <= 0) continue; const long = d.far * (1 - Math.exp(-u / d.slow)); z.lineWidth = d.wide; z.beginPath(); z.moveTo(d.x, d.y); for (let s = 0.2; s <= 1.001; s += 0.2) z.lineTo(d.x + Math.sin(d.wob + s * long * 0.03) * d.wide * 0.9, d.y + long * s); z.stroke(); z.beginPath(); z.ellipse(d.x + Math.sin(d.wob + long * 0.03) * d.wide * 0.9, d.y + long, d.wide * 1.1, d.wide * 1.7, 0, 0, TAU); z.fill(); }
      const s = 1.03 + age * 0.004; g.translate(W / 2, H / 2); g.scale(s, s); g.drawImage(pane, -W / 2, -H / 2, W, F);
    };
  }

  /* ---------- Strings ---------- */
  // Taut lines right across the frame. A word is where they lift, and every one of them sets the rest humming.
  function strings(env, words) {
    const { W, H, way } = env, tall = H > W, sets = gather(words, bites(words, 6), 0.7), F = across(H), n = Math.round((tall ? 74 : 54) * (F / H)), cols = tall ? 110 : 210, bed = light(way.ground) > 0.5 ? way.ground : blend(way.ground, "#050409", 0.4), ink = legible(way.hero, bed, light(bed) > 0.5 ? "#000000" : "#ffffff", 0.45), dims = [blend(bed, way.a, 0.75), blend(bed, way.b, 0.75)], top = H * 0.05, step = (F - top) / n;
    const items = sets.map((b, i) => {
      const type = setType(b, env.mood.soft ? face(env, i) : env.cast.voice, false), f = fit(type, W * 0.9, H * (tall ? 0.34 : 0.7), tall ? 1.8 : 1.5), c = board(cols, n), z = c.getContext("2d", { willReadFrequently: true });
      z.scale(cols / W, n / (F - top)); z.translate(W / 2, H / 2 - top); z.fillStyle = z.strokeStyle = "#fff"; draw(z, f.cut, f.w, f.h, 1e9); if (env.mood.soft) draw(z, f.cut, f.w, f.h, 1e9, "drift", { stroke: 9 });
      const d = z.getImageData(0, 0, cols, n).data, a = new Float32Array(cols * n); for (let k = 0; k < a.length; k++) a[k] = d[k * 4 + 3] / 255;
      // Eased along each string, since a string can't turn a corner.
      const s = new Float32Array(a.length); for (let y = 0; y < n; y++) for (let x = 0; x < cols; x++) { const o = y * cols; s[o + x] = (a[o + Math.max(0, x - 1)] + 2 * a[o + x] + a[o + Math.min(cols - 1, x + 1)]) / 4; }
      return { t: type.start, s, a, f, x0: (W - f.w) / 2, w: f.w };
    });
    return (g, t, age) => {
      flood(g, W, H, bed); let i = 0; while (i < items.length - 1 && t >= items[i + 1].t - 0.22) i++;
      const now = items[i], old = items[i - 1], u = t - now.t + 0.22, come = clamp(u / 0.5), gone = old ? 1 - clamp(u / 0.4) : 0, high = step * 2.1, hum = Math.max(1.15 * env.voice.hold(t), Math.exp(-Math.max(0, u - 0.2) / 0.7) * (u > 0 ? 1 : 0)); g.lineJoin = "round";
      const hot = [new Path2D(), new Path2D()];
      // Every word plucks them, and the pluck runs outwards from where it was sung.
      const plucks = words.filter((w) => t > w.start && t - w.start < 1.8).map((w, k) => ({ v: t - w.start, x: 0.5 + 0.34 * Math.sin(w.start * 7.3), y: n * (0.5 + 0.3 * Math.cos(w.start * 5.1)) }));
      for (let y = 0; y < n; y++) {
        const o = y * cols, base = top + (y + 0.5) * step, path = new Path2D(), slow = 1.5 * step * Math.sin(t * 1.1 + y * 0.16), buzz = step * 0.5 * hum * Math.sin(t * 31 + y * 1.3); let on = false;
        for (let x = 0; x < cols; x++) {
          const p = x / (cols - 1), wave = Math.sin(p * Math.PI), sweep = clamp((come * 1.5 - Math.abs(p - 0.5)) * 3), e = sweep * sweep * (3 - 2 * sweep), v = now.s[o + x] * e + (old ? old.s[o + x] * gone * (1 - e) : 0), Y = base - high * v * (1 + 0.12 * Math.sin(t * 1.6 + x * 0.09)) + slow * wave * Math.sin(p * 5 + t * 0.5) + buzz * wave * Math.sin(p * 9) + plucks.reduce((a, q) => { const far = Math.hypot((p - q.x) * 2.4, (y - q.y) / n) - q.v * 1.5; return a + step * 2.6 * Math.exp(-q.v / 0.6 - far * far * 26) * Math.sin(q.v * 24); }, 0), X = p * W * 1.04 - W * 0.02;
          if (x) path.lineTo(X, Y); else path.moveTo(X, Y);
          if (v > 0.32) { if (on) hot[y % 2].lineTo(X, Y); else hot[y % 2].moveTo(X, Y); on = true; } else on = false;
        }
        g.strokeStyle = dims[Math.floor(y / 3) % 2]; g.lineWidth = step * (0.13 + 0.09 * Math.sin(y * 0.31 - t * 1.4) ** 2); g.stroke(path);
      }
      // A breath of the solid letter behind them, or the chunky typefaces fall to pieces.
      for (const [it, a] of [[old, gone], [now, come]]) if (it && a > 0) { g.save(); g.globalAlpha = (env.mood.soft ? 0.42 : 0.62) * a; g.translate(W / 2, H / 2 - high * 0.9); g.fillStyle = ink; draw(g, it.f.cut, it.f.w, it.f.h, 1e9); g.restore(); }
      g.strokeStyle = ink; g.lineWidth = step * 0.62; g.stroke(hot[0]); g.stroke(hot[1]);
    };
  }

  /* ---------- Vellum ---------- */
  // Sheets of tracing paper, one word to each. What was just sung stays visible under the next, going softer as it sinks.
  function vellum(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, 6), 0.65), under = light(way.ground) > 0.5 ? blend(way.ground, way.a, 0.55) : blend(way.ground, way.a, 0.3), paper = paperOf(way, 0.5), dark = legible(blend(darkest(way), "#0b0a12", 0.25), paper, "#07060c", 0.6), inks = [dark, legible(way.a, paper, dark, 0.4)], sun = glow(blend(way.b, "#ffffff", 0.35));
    const items = sets.map((b, i) => { const type = setType(b, face(env, i), false), f = fit(type, W * (tall ? 0.84 : 0.72), H * (tall ? 0.24 : 0.46), 1.2), side = (i + env.lean) % 2 ? 1 : -1, pad = m * 0.13, sw = f.w + pad * 2.2, sh = f.h + pad * 1.5, c = picture(f, inks[i % 2], Math.min(1, 700 / f.w)), wide = board(c.width + 60, c.height + 60); wide.getContext("2d").drawImage(c, 30, 30); return { t: type.start, type, f, side, sw, sh, q: f.w / c.width, prints: soften(wide, 4), x: W / 2 + side * Math.min(W * 0.1, Math.max(0, (W - sw) / 2)) , y: H / 2 + ((i % 3) - 1) * H * (tall ? 0.13 : 0.08), turn: (roll() - 0.5) * 0.14, ink: inks[i % 2] }; });
    const shade = soften((() => { const c = board(220, 160), z = c.getContext("2d"); z.fillStyle = blend(under, "#000000", 0.75); z.fillRect(40, 40, 140, 80); return c; })(), 4)[4];
    return (g, t, age) => {
      flood(g, W, H, under); lamp(g, sun, W * (0.3 + 0.08 * Math.sin(t * 0.2)), H * 0.2, Math.max(W, H) * 1.1, 0.5);
      const s = 1 + age * 0.006; g.translate(W / 2, H / 2); g.scale(s, s); g.translate(-W / 2, -H / 2);
      const top = items.reduce((n, it, k) => (t >= it.t - 0.4 ? k : n), 0);
      items.forEach((it, i) => {
        const u = t - it.t + 0.42; if (u <= 0 || top - i > 3) return;
        const p = 1 - Math.exp(-u * 4.6) * Math.cos(u * 2.2), deep = items.slice(i + 1).reduce((a, x) => a + inOut(clamp((t - x.t + 0.35) / 0.6)), 0), drift = Math.sin(t * 0.45 + i * 2);
        g.save(); g.translate(it.x + it.side * (1 - p) * W * 0.75 + drift * m * 0.012 - it.side * deep * W * 0.03, it.y - deep * m * 0.035 + m * 0.008 * Math.cos(t * 0.5 + i)); g.rotate(it.turn + (1 - p) * it.side * 0.3 + 0.012 * drift);
        g.globalAlpha = 0.5 * p; g.drawImage(shade, -it.sw * 0.78, -it.sh * 0.92, it.sw * 1.58, it.sh * 2); g.globalAlpha = 0.72; g.fillStyle = paper; g.fillRect(-it.sw / 2, -it.sh / 2, it.sw, it.sh);
        const edge = g.createLinearGradient(-it.sw / 2, 0, it.sw / 2, it.sh * 0.4); edge.addColorStop(0, "rgba(255,255,255,.45)"); edge.addColorStop(0.45, "rgba(255,255,255,0)"); edge.addColorStop(1, veil(under, 0.22)); g.globalAlpha = 1; g.fillStyle = edge; g.fillRect(-it.sw / 2, -it.sh / 2, it.sw, it.sh);
        if (deep < 0.03) { g.fillStyle = it.ink; draw(g, it.f.cut, it.f.w, it.f.h, t, "drift", {}); }
        else { const at = clamp(deep * 2.2, 0, 4), lo = Math.floor(at), w = it.prints[0].width * it.q, h = it.prints[0].height * it.q; for (const [k, a] of [[lo, 1 - (at - lo)], [Math.min(4, lo + 1), at - lo]]) if (a > 0.01) { g.globalAlpha = a * clamp(1 - deep * 0.24); g.drawImage(it.prints[k], -w / 2, -h / 2, w, h); } }
        g.restore();
      });
    };
  }

  /* ---------- Emboss ---------- */
  // Pressed into thick cotton paper. Before the ink arrives there's only the light, coming in low from one side and going round.
  function emboss(env, words) {
    const { W, H, roll, way } = env, m = Math.min(W, H), rows = rowsOf(env, words, { give: 1.45, h: 0.92, w: 0.86 }), paper = blend(paperOf(way, 0.35), way.a, 0.06), low = blend(blend(paper, darkest(way), 0.62), way.a, 0.2), foil = legible(way.a, paper, darkest(way), 0.44), bright = blend(foil, "#ffffff", 0.45);
    const items = rows.flatMap((r) => { const K = Math.min(1, 900 / r.w); return [{ ...r, K, plate: ["#ffffff", low].map((c) => { const p = picture(r.f, c, K), b = board(p.width + 60, p.height + 60); b.getContext("2d").drawImage(p, 30, 30); return soften(b, 2); }) }]; });
    const pulp = board(300, 300), z = pulp.getContext("2d"); for (let i = 0; i < 2600; i++) { z.fillStyle = i % 2 ? "rgba(255,255,255,.22)" : veil(low, 0.09); const a = roll() * TAU, x = roll() * 300, y = roll() * 300, l = 1 + roll() * 5; z.save(); z.translate(x, y); z.rotate(a); z.fillRect(0, 0, l, 0.8); z.restore(); }
    // The whole sheet is pressed with the line, over and over, too faint to read before it's sung.
    const size = m * 0.13, font = setTypeFont(env.cast.voice, size), said = words.map((w) => w.text).join(" ") + "   "; z.font = font; const wide = Math.max(60, Math.ceil(z.measureText(said).width)), blind = board(Math.min(1600, wide), Math.ceil(size * 2.5)); { const q = blind.getContext("2d"), d = m * 0.0035; q.scale(blind.width / wide, 1); q.font = font; for (const [c, o, al] of [[low, d, 0.28], ["#ffffff", -d, 0.62]]) { q.fillStyle = c; q.globalAlpha = al; q.fillText(said, o, size + o); for (const x of [-0.5, 0.5]) q.fillText(said, wide * x + o, size * 2.25 + o); } } let press = null;
    let cotton = null;
    return (g, t, age) => {
      const turn = -2.3 + env.phase * 0.2 + age * 0.62, lx = Math.cos(turn), ly = Math.sin(turn); flood(g, W, H, paper);
      const s = 1.02 + age * 0.008; g.translate(W / 2, H / 2); g.scale(s, s); g.translate(-W / 2, -H / 2); g.fillStyle = cotton ||= g.createPattern(pulp, "repeat"); g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 2);
      const wash = g.createLinearGradient(W / 2 + lx * W * 0.6, H / 2 + ly * H * 0.6, W / 2 - lx * W * 0.6, H / 2 - ly * H * 0.6); wash.addColorStop(0, "rgba(255,255,255,.55)"); wash.addColorStop(1, veil(low, 0.42)); g.fillStyle = wash; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 2);
      press ||= g.createPattern(blind, "repeat"); { const x = t * m * 0.045, y = t * m * 0.02; g.save(); g.rotate(-0.09); g.translate(-x, -y); g.fillStyle = press; g.fillRect(x - H * 0.12, y - H * 0.02, W * 1.02 + H * 0.14, H * 1.05 + W * 0.12); g.restore(); }
      for (const it of items) {
        const u = t - it.t + 0.5; if (u <= 0) continue; const press = spring(u, 5, 0.2) * m * 0.014, w = it.plate[0][0].width / it.K, h = it.plate[0][0].height / it.K; g.save(); g.translate(it.x, it.y); g.globalAlpha = clamp(u * 3); g.globalAlpha *= 0.8; g.strokeStyle = paper; draw(g, it.f.cut, it.w, it.h, 1e9, "drift", { stroke: 30 }); g.globalAlpha = 1;
        // Lit on the far lip, in shadow on the near one.
        for (const [pic, k, a, blur] of [[1, 1.7, 0.4, 2], [1, 0.75, 0.75, 1], [0, -1, 1, 1], [0, -0.5, 1, 0]]) { g.globalAlpha = a * clamp(u * 3); g.drawImage(it.plate[pic][blur], -w / 2 + lx * press * k, -h / 2 + ly * press * k, w, h); }
        g.globalAlpha = clamp(u * 3); g.fillStyle = blend(paper, low, 0.13); draw(g, it.f.cut, it.w, it.h, 1e9); g.globalAlpha = 1;
        // The foil goes down a word at a time, and catches the lamp as it comes past.
        const c = it.f.cut, p = ((turn * 0.6) % 1 + 1) % 1, shine = g.createLinearGradient(-c.l + c.w * (p * 1.8 - 0.75), 0, -c.l + c.w * (p * 1.8 - 0.35), c.h * 0.6); shine.addColorStop(0, foil); shine.addColorStop(0.5, bright); shine.addColorStop(1, foil); g.fillStyle = shine; draw(g, c, it.w, it.h, t, "punch", { landed: true }); g.restore();
      }
    };
  }

  /* ---------- Mobile ---------- */
  // Words hung on threads from the ceiling, turning in whatever air there is. The wall behind keeps count.
  function mobile(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), wall = light(way.ground) > 0.4 ? way.ground : blend(way.ground, way.b, 0.3), rows = rowsOf(env, words, { most: 3, w: tall ? 0.8 : 0.76, h: 0.84, quickest: 0.7, give: 1.9, high: tall ? 0.27 : 0.33 }), inks = [way.hero, way.a].map((c) => legible(c, wall, light(wall) > 0.5 ? "#08070d" : "#ffffff", 0.5)), shade = blend(wall, "#000000", 0.7), sun = glow(blend(wall, "#ffffff", 0.6));
    const items = rows.map((r, i) => { const K = Math.min(1.4, 1000 / r.w), p = picture(r.f, shade, Math.min(1, 500 / r.w)), b = board(p.width + 60, p.height + 60); b.getContext("2d").drawImage(p, 30, 30); return { ...r, x: tall ? r.x : W / 2 + ((i + env.lean) % 2 ? 1 : -1) * Math.min(W * 0.2, (W * 0.86 - r.w) / 2) * (rows.length > 1), pic: picture(r.f, inks[(i + env.lean) % 2], K), dark: soften(b, 3)[3], dw: (b.width * r.w) / p.width, dh: (b.height * r.w) / p.width, p1: roll() * TAU, slow: 0.42 + roll() * 0.25, spin: roll.sign(), arm: 0.32 + roll() * 0.12, dot: m * (0.018 + roll() * 0.022) }; });
    // Painted leaves on wires, wherever the words leave room.
    const top = Math.min(...items.map((it) => it.y - it.h / 2)), foot = Math.max(...items.map((it) => it.y + it.h / 2)), leafs = []; for (const [a, b] of [[0, top - m * 0.08], [foot + m * 0.02, H]]) if (b - a > m * 0.16) for (let i = 0; i < 4; i++) leafs.push({ x: W * ((i + 0.2 + roll() * 0.6) / 4), y: a + (b - a) * (0.25 + roll() * 0.6), r: Math.min(m * 0.17, (b - a) * 0.42) * (0.6 + roll() * 0.5), c: blend([way.a, way.b, way.hero][(i + env.lean) % 3], wall, 0.12), turn: (roll() - 0.5) * 1.1, p: roll() * TAU, v: (0.5 + roll() * 0.5) * roll.sign() });
    const leaf = (g, r) => { g.beginPath(); g.moveTo(-r * 1.25, 0); g.bezierCurveTo(-r * 0.7, -r * 0.95, r * 0.75, -r * 0.85, r * 1.1, -r * 0.05); g.bezierCurveTo(r * 0.9, r * 0.55, -r * 0.5, r * 0.75, -r * 1.25, 0); g.fill(); };
    return (g, t, age) => {
      flood(g, W, H, wall); lamp(g, sun, W * 0.22, H * 0.1, Math.max(W, H) * 1.3, 0.6);
      for (const pass of [0, 1]) for (const l of leafs) { const a = env.voice.flow(t) * l.v + l.p + 0.5 * sway(words, t), c = Math.cos(a), x = l.x + m * 0.04 * Math.sin(t * 0.6 + l.p), y = l.y + m * 0.012 * Math.sin(t * 0.9 + l.p); g.save(); if (!pass) { g.globalAlpha = 0.14; g.translate(m * 0.09, m * 0.08); g.fillStyle = shade; } else { g.strokeStyle = blend(wall, inks[0], 0.5); g.lineWidth = Math.max(1, m * 0.0022); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + m * 0.05 * Math.sin(l.p), y - H * 0.4, x - m * 0.1, -H); g.stroke(); g.fillStyle = blend(l.c, c > 0 ? "#ffffff" : "#000000", 0.14 * Math.abs(c)); } g.translate(x, y); g.rotate(l.turn); g.scale(c, 1); leaf(g, l.r); g.restore(); }
      const pose = items.map((it) => { const u = t - it.t + 0.55, p = u <= 0 ? 0 : 1 - Math.exp(-u * 4) * Math.cos(u * 5.2), a = it.spin * (2.6 * Math.exp(-Math.max(0, u) * 2.1) + 0.42 * Math.sin(t * it.slow * 1.6 + it.p1)); return { u, a, x: it.x + m * 0.02 * Math.sin(t * it.slow + it.p1), y: it.y - (1 - p) * H * 1.05, tip: 0.035 * Math.sin(t * it.slow * 1.9 + it.p1) + 0.1 * Math.exp(-Math.max(0, u - 0.2) * 1.8) * Math.sin(u * 5.5) }; });
      items.forEach((it, i) => { const o = pose[i]; if (o.u <= 0) return; g.save(); g.globalAlpha = 0.34; g.translate(o.x + m * 0.12, o.y + m * 0.1); g.rotate(o.tip); g.transform(Math.cos(o.a) * 1.05, Math.sin(o.a) * 0.06, 0, 1.05, 0, 0); g.drawImage(it.dark, -it.dw / 2, -it.dh / 2, it.dw, it.dh); g.restore(); });
      items.forEach((it, i) => {
        const o = pose[i]; if (o.u <= 0) return; const c = Math.cos(o.a), reach = it.w * it.arm; g.strokeStyle = blend(wall, inks[0], 0.6); g.lineWidth = Math.max(1, m * 0.0022);
        g.save(); g.translate(o.x, o.y); g.rotate(o.tip); const bar = -it.h / 2 - m * 0.035; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * reach * c, -it.h * 0.42); g.lineTo(s * reach * c, bar); } g.stroke(); g.lineWidth *= 2.2; g.beginPath(); g.moveTo(-reach * 1.12 * c, bar + m * 0.012); g.quadraticCurveTo(0, bar - m * 0.028, reach * 1.25 * c, bar + m * 0.004); g.stroke(); g.fillStyle = inks[(i + env.lean + 1) % 2]; g.beginPath(); g.ellipse(reach * 1.25 * c, bar + m * 0.004, it.dot * Math.max(0.2, Math.abs(c)), it.dot, 0, 0, TAU); g.fill();
        g.lineWidth /= 2.2; g.beginPath(); g.moveTo(0, bar - m * 0.012); g.lineTo(-Math.sin(o.tip) * H, -H * 1.6); g.stroke();
        g.transform(c, Math.sin(o.a) * 0.07, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(it.pic, -it.w / 2, -it.h / 2, it.w, it.h); g.restore(); g.globalAlpha = 1;
      });
    };
  }

  /* ---------- Contours ---------- */
  // Rings travel out from the edge of the lettering, like a map of a hill that won't stop growing. A new word's rings push the old ones off.
  function contours(env, words) {
    const { W, H, way } = env, tall = H > W, sets = gather(words, bites(words, 6), 0.65), F = across(H), cols = Math.round(Math.sqrt(84000 * (W / F))), high = Math.round((cols * F) / W), cell = W / cols, sheet = board(cols, high), z = sheet.getContext("2d"), img = z.createImageData(cols, high), px = new Uint32Array(img.data.buffer);
    const items = sets.map((b, i) => {
      const type = setType(b, face(env, i), false), f = fit(type, W * 0.88, H * (tall ? 0.32 : 0.62), tall ? 1.8 : 1.45), c = board(cols, high), k = c.getContext("2d", { willReadFrequently: true }); k.scale(1 / cell, 1 / cell); k.translate(W / 2, H / 2); k.fillStyle = "#fff"; draw(k, f.cut, f.w, f.h, 1e9, "drift", { stroke: 0 });
      // How far every point is from the nearest ink: two passes over the picture, there and back.
      const a = k.getImageData(0, 0, cols, high).data, N = cols * high, near = new Int32Array(N).fill(-1), d = new Float32Array(N).fill(1e9);
      for (let q = 0; q < N; q++) if (a[q * 4 + 3] > 110) { near[q] = q; d[q] = 0; }
      // Everybody asks the neighbours whose ink is closest, and measures it for themselves.
      const ask = (q, x, y, dx, dy) => { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= cols || Y >= high) return; const n = near[Y * cols + X]; if (n < 0) return; const e = (n % cols) - x, h = ((n / cols) | 0) - y, v = e * e + h * h; if (v < d[q]) { d[q] = v; near[q] = n; } };
      for (let y = 0; y < high; y++) { for (let x = 0; x < cols; x++) { const q = y * cols + x; ask(q, x, y, -1, 0); ask(q, x, y, -1, -1); ask(q, x, y, 0, -1); ask(q, x, y, 1, -1); } for (let x = cols - 1; x >= 0; x--) ask(y * cols + x, x, y, 1, 0); }
      for (let y = high - 1; y >= 0; y--) { for (let x = cols - 1; x >= 0; x--) { const q = y * cols + x; ask(q, x, y, 1, 0); ask(q, x, y, 1, 1); ask(q, x, y, 0, 1); ask(q, x, y, -1, 1); } for (let x = 0; x < cols; x++) ask(y * cols + x, x, y, -1, 0); }
      for (let q = 0; q < N; q++) d[q] = Math.sqrt(d[q]);
      return { t: type.start, type, f, d };
    });
    // Colours by height, dark by the word and lighter away from it, looked up instead of worked out for every point.
    const near = light(way.ground) > 0.5 ? way.ground : blend(way.ground, "#05040a", 0.2), ink = legible(way.hero, near, light(near) > 0.5 ? "#07060c" : "#ffffff", 0.5), bands = [near, blend(near, way.a, 0.55), blend(near, way.b, 0.6), blend(near, way.a, 0.85)], N = 1024, ramp = new Uint32Array(N), gap = Math.max(cols, high) / 24;
    // The rings never run quite parallel: two slow swells push them about.
    const push = [0, 1].map((s) => { const a = new Float32Array(cols * high); for (let y = 0, q = 0; y < high; y++) for (let x = 0; x < cols; x++, q++) { const X = (x / cols) * (W / F), Y = y / high; a[q] = 0.42 * Math.sin(X * (4.1 + s) + Y * (3.3 - s * 7) + s * 2) + 0.26 * Math.sin(Y * 8.7 - X * (6.2 - s * 9) + s); } return a; });
    for (let i = 0; i < N; i++) { const v = (i / N) * bands.length, k = Math.floor(v), f = clamp((v - k - 0.86) / 0.14), [r, q, b] = rgb(blend(bands[k], bands[(k + 1) % bands.length], f)); ramp[i] = (255 << 24) | (b << 16) | (q << 8) | r; }
    return (g, t, age) => {
      over(g); let i = 0; while (i < items.length - 1 && t >= items[i + 1].t - 0.12) i++; const now = items[i].d, old = items[i - 1] ? items[i - 1].d : null, u = Math.max(0, t - items[i].t + 0.12), front = old ? gap * (0.4 + 9 * u + 14 * u * u) : 1e9, go = (age + env.voice.flow(t) - t) * 0.75 + words.reduce((a, w) => a + 0.45 * (w.start > t ? 0 : 1 - Math.exp(-(t - w.start) / 0.3)), 0), turns = N / bands.length, [p0, p1] = push, c0 = Math.cos(t * 0.8), c1 = Math.sin(t * 0.8);
      for (let q = 0; q < px.length; q++) { const d = now[q], bent = d < gap * 1.2 ? 0 : p0[q] * c0 + p1[q] * c1, v = d < front ? d / gap - go + bent : old[q] / gap - go - 0.5 + bent; px[q] = ramp[((v * turns) % N + N) & (N - 1)]; }
      z.putImageData(img, 0, 0); g.imageSmoothingQuality = "high"; const s = 1.02 + age * 0.006; g.translate(W / 2, H / 2); g.scale(s, s); g.drawImage(sheet, -W / 2, -H / 2, W, F);
      const { cut, w, h } = items[i].f; g.fillStyle = near; draw(g, cut, w, h, 1e9, "drift", { stroke: 14 }); g.globalAlpha = 1; g.fillStyle = g.strokeStyle = near; draw(g, cut, w, h, 1e9, "drift", { stroke: 20 }); g.fillStyle = ink; draw(g, cut, w, h, t, "drift", {});
    };
  }

  /* ---------- Sun patch ---------- */
  // Late sun through a window with the words cut out of its blind. The letters are the light itself, and they're on the move.
  function sunpatch(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), rows = rowsOf(env, words, { w: tall ? 0.84 : 0.76, h: 0.92 }), wall = blend(deepOf(way, 0.2), way.a, 0.13), warm = blend(palest(way), "#ffe9b8", 0.5), edge = blend(way.a, warm, 0.35);
    const items = rows.map((r) => { const K = Math.min(1, 800 / r.w), one = (c) => { const p = picture(r.f, c, K), b = board(p.width + 70, p.height + 70); b.getContext("2d").drawImage(p, 35, 35); return soften(b, 4); }; return { ...r, K, sun: one(warm), rim: one(edge) }; });
    const leaves = Array.from({ length: 22 }, () => [roll(), roll(), 0.2 + roll() * 0.24, roll() * TAU, roll() * Math.PI]), blot = glow(blend(wall, "#000000", 0.35)), motes = Array.from({ length: 34 }, () => [roll(), roll(), 0.4 + roll(), roll() * TAU]), haze = glow(warm), blush = glow(edge);
    return (g, t, age) => {
      flood(g, W, H, wall); lamp(g, blush, W * 0.5, H * 0.45, Math.max(W, H) * 1.2, 0.2); g.save();
      const lean = -0.24 + 0.035 * Math.sin(t * 0.22 + env.phase) - 0.05 * (1 - Math.exp(-age / 5)); g.translate(W / 2 + W * 0.03 * (1 - 2 * Math.exp(-age / 4)), H / 2); g.transform(1, 0.05, lean, 1, 0, 0); g.translate(-W / 2, -H / 2); g.globalCompositeOperation = "screen";
      for (const it of items) {
        const u = t - it.t + 0.35; if (u <= 0) continue; const p = out(u / 0.7), w = it.sun[0].width / it.K, h = it.sun[0].height / it.K, flare = Math.max(it === items.findLast((x) => t >= x.t) ? env.voice.hold(t) : 0, Math.exp(-Math.max(0, u - 0.3) / 0.7)), z = 1 + 0.03 * (1 - p); g.save(); g.translate(it.x, it.y); g.scale(z, z);
        g.globalAlpha = p * (0.34 + 0.5 * flare); g.drawImage(it.rim[4], -w * 0.53, -h * 0.55, w * 1.06, h * 1.1); g.globalAlpha = p * 0.8; g.drawImage(it.rim[2], -w / 2 + m * 0.006, -h / 2 + m * 0.005, w, h); g.globalAlpha = p; g.drawImage(it.sun[p < 0.7 ? 2 : 0], -w / 2, -h / 2, w, h); g.restore();
      }
      // Something outside is moving in the wind.
      g.globalCompositeOperation = "source-over"; for (const [x, y, r, p, a] of leaves) { const wind = Math.sin(t * 0.9 + p) + 0.4 * Math.sin(t * 2.3 + p * 2); g.save(); g.translate(W * (x * 1.2 - 0.1) + wind * m * 0.018, H * (y * 1.2 - 0.1) + wind * m * 0.006); g.rotate(a + wind * 0.05); g.scale(1, 0.62); lamp(g, blot, 0, 0, m * r * 2.6, 0.3); g.restore(); }
      g.restore(); g.globalCompositeOperation = "screen"; for (const [x, y, d, p] of motes) { const X = W * (((x + t * 0.006 * d) % 1 + 1) % 1), Y = H * (((y - t * 0.01 * d) % 1 + 1) % 1); lamp(g, haze, X, Y, m * 0.022 * d, 0.4 + 0.35 * Math.sin(t * 0.9 + p)); } over(g);
    };
  }

  /* ---------- Typed ---------- */
  // Close enough to a typewriter to see the ribbon. The type always strikes the same spot; it's the paper that travels.
  function typed(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), paper = paperOf(way, 0.6), ink = legible(blend(darkest(way), "#0b0a10", 0.45), paper, "#050408", 0.62), red = legible(way.a, paper, ink, 0.34), family = document.fonts.check(`20px "elite"`) ? "elite" : env.cast.voice;
    const per = tall ? 8 : 15, lines = [[]]; let col = 0; for (const w of words) { const s = [...says(w)]; if (col && col + s.length > per) { lines.push([]); col = 0; } lines[lines.length - 1].push({ w, s, col }); col += s.length + 1; }
    const cw = (W * 0.84) / Math.max(tall ? 7 : 11, Math.min(per, Math.max(...lines.map((l) => { const e = l[l.length - 1]; return e ? e.col + e.s.length : 0; })))), lh = cw * 2.05, size = cw * 1.62, longest = words.reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a), words[0]);
    const keys = lines.flatMap((l, row) => l.flatMap(({ w, s, col }) => s.map((c, k) => ({ c, row, col: col + k, t: w.start + (w.over ? lag(w, k) : Math.min(0.11, Math.max(0.03, ((w.end - w.start) * 0.7) / s.length)) * k), dx: (roll() - 0.5) * cw * 0.05, dy: (roll() - 0.5) * cw * 0.07, turn: (roll() - 0.5) * 0.035, thin: 0.78 + roll() * 0.22, red: w === longest && w.end - w.start > 0.7 })))).sort((a, b) => a.t - b.t);
    const pulp = board(280, 280), z = pulp.getContext("2d"); for (let i = 0; i < 1500; i++) { z.fillStyle = i % 3 ? veil(ink, 0.035) : "rgba(255,255,255,.3)"; z.fillRect(roll() * 280, roll() * 280, 1 + roll() * 4, 0.9); } let grain = null;
    const strike = [W * (tall ? 0.62 : 0.6), H * (tall ? 0.76 : 0.7)], rollerY = strike[1] + lh * 0.62, steel = blend(darkest(way), "#08070c", 0.6), where = (k) => [strike[0] - (k.col + 0.5) * cw, strike[1] - k.row * lh], start = [strike[0] - cw * 0.5, strike[1] - H * 0.02];
    return (g, t, age) => {
      flood(g, W, H, paper); let [x, y] = start, hit = 0; for (let i = 0; i < keys.length; i++) { const u = t - keys[i].t + 0.05; if (u <= 0) break; const p = i && keys[i].row === keys[i - 1].row ? out(u / 0.09) : inOut(clamp((u + 0.1) / 0.34)), [a, b] = where(keys[i]); x += (a - x) * p; y += (b - y) * p; if (t >= keys[i].t) hit = Math.exp(-(t - keys[i].t) / 0.06); }
      // A long line drifts back towards the middle once it's down, so all of it can be read.
      const done = keys.filter((k) => k.t <= t), last = done[done.length - 1]; if (last) { const wide = Math.max(...done.filter((k) => k.row > last.row - 2).map((k) => k.col)), mid = W / 2 - ((wide + 1) / 2) * cw, calm = inOut(clamp((t - last.t - 0.12) / 0.9)); x += (mid - x) * Math.max(calm, last.row ? 0.93 : 0.84); }
      g.save(); g.translate(W / 2, H / 2); g.rotate(-0.022 + 0.004 * Math.sin(t * 0.5)); g.translate(-W / 2, -H / 2); g.save(); g.translate(x % 280, y % 280); g.fillStyle = grain ||= g.createPattern(pulp, "repeat"); g.fillRect(-W - 560, -H - 560, W * 3 + 1120, H * 3 + 1120); g.restore();
      g.font = setTypeFont(family, size); g.textAlign = "center"; g.textBaseline = "alphabetic";
      // The same line, typed all the way down the sheet before we came in.
      g.fillStyle = ink; for (let row = -1; y + row * lh > -lh; row--) { const l = lines[((row % lines.length) + lines.length) % lines.length], a = 0.3 - 0.035 * Math.min(5, -row); g.globalAlpha = a; for (const { s, col } of l) s.forEach((c, k) => g.fillText(c, x + (col + k + 0.5) * cw + Math.sin(row * 7 + k * 3) * cw * 0.03, y + row * lh + size * 0.3 + Math.cos(row * 5 + k * 4) * cw * 0.04)); } g.globalAlpha = 1;
      for (const k of done) { const u = t - k.t, X = x + (k.col + 0.5) * cw + k.dx, Y = y + k.row * lh + size * 0.3 + k.dy; if (X < -cw || X > W + cw || Y < -lh || Y > H + lh) continue; const wet = Math.exp(-u / 0.5); g.save(); g.translate(X, Y); g.rotate(k.turn); const big = 1 + 0.1 * Math.exp(-u / 0.05); g.scale(big, big); g.fillStyle = k.red ? red : ink; g.globalAlpha = 0.16; g.fillText(k.c, cw * 0.022, cw * 0.022); g.globalAlpha = Math.min(1, k.thin + 0.3 * wet); g.fillText(k.c, 0, 0); g.restore(); }
      g.restore(); g.textAlign = "start"; g.globalAlpha = 1;
      // The roller the paper comes round, with its scale running along under the strike.
      const drum = g.createLinearGradient(0, rollerY, 0, H * 1.05); drum.addColorStop(0, blend(steel, "#ffffff", 0.3)); drum.addColorStop(0.1, blend(steel, "#ffffff", 0.1)); drum.addColorStop(0.4, steel); drum.addColorStop(1, "#000000"); const under = g.createLinearGradient(0, rollerY - lh * 0.5, 0, rollerY); under.addColorStop(0, veil(ink, 0)); under.addColorStop(1, veil(ink, 0.35)); g.fillStyle = under; g.fillRect(-W, rollerY - lh * 0.5, W * 3, lh * 0.5); g.fillStyle = drum; g.fillRect(-W, rollerY, W * 3, H * 2);
      g.fillStyle = blend(steel, paper, 0.75); for (let i = Math.floor(-x / cw) - 1; i * cw + x < W + cw; i++) g.fillRect(x + i * cw - 1, rollerY + m * 0.02, Math.max(1.5, m * 0.004), m * (i % 5 ? 0.022 : 0.045)); g.fillStyle = red; const tip = rollerY - m * 0.006 - m * 0.018 * hit; g.beginPath(); g.moveTo(strike[0], tip); g.lineTo(strike[0] - m * 0.022, tip + m * 0.05); g.lineTo(strike[0] + m * 0.022, tip + m * 0.05); g.fill();
      const fall = g.createLinearGradient(0, 0, 0, screen.h); fall.addColorStop(0, veil(blend(paper, ink, 0.6), 0.42)); fall.addColorStop(0.3, veil(paper, 0)); fall.addColorStop(0.78, veil(paper, 0)); fall.addColorStop(1, veil(blend(paper, ink, 0.7), 0.5)); g.fillStyle = fall; g.fillRect(-W, -H * 0.1, W * 3, H * 3);
    };
  }
  const setTypeFont = (family, size) => setType([{ text: "a", start: 0, end: 1 }], family, false).cut(1).font.replace(/[\d.]+px/, `${size}px`);

  const slow = (most, least = 0.9) => ({ n, len }) => (n <= most && len > least ? 1.1 : 0);
  const odds = { fogged: slow(10, 1.2), strings: slow(9), vellum: slow(12, 1), emboss: slow(9, 1), mobile: slow(10, 1.2), contours: slow(9, 1), sunpatch: slow(10, 1.1), typed: ({ n, len, latin }) => (latin && n >= 3 && n <= 14 && len > 1.2 ? 1 : 0) };
  return { scenes: { fogged, strings, vellum, emboss, mobile, contours, sunpatch, typed }, odds, busy: Object.keys(odds) };
});
