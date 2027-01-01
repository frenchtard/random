// Scenes any genre can draw on that are made of light: a lamp swinging past, a projector in a dark room.
"use strict";
Show.share(({ clamp, lerp, out, TAU, fit, setType, draw, gather, packed, bites, face, blend, rgb, spring, flood, light, board }) => {
  const veil = (hex, a) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };

  /* ---------- Shadow play ---------- */
  // Letters the same colour as the wall. All there is to read is the shadow they throw as a lamp swings past.
  // The blinds stand a little further open each time a line comes back.
  function shadows(env, words, { shot = {} } = {}) {
    const slat = 1 - 0.24 * Math.min(3, shot.visits || 0);
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), pale = [way.a, way.b, way.hero].reduce((x, c) => (light(c) > light(x) ? c : x));
    let wall = light(way.ground) > 0.3 ? way.ground : pale;
    for (let k = 0; light(wall) < 0.5 && k < 9; k++) wall = blend(wall, "#ffffff", 0.14);
    const shade = blend(blend(wall, light(way.ground) < 0.3 ? way.ground : way.hero, 0.45), "#07040f", 0.72), top = blend(wall, "#ffffff", clamp(0.16 + 1.5 * (0.8 - light(wall)), 0.16, 0.72)); // on a strong colour the letters need to be lighter than the wall, not only cast a shadow
    const sets = gather(words, bites(words, tall ? 6 : 4), 0.4), rh = (H * (tall ? 0.76 : 0.75)) / Math.max(tall ? 2 : 1.6, sets.length), K = Math.min(0.4, 330 / m), reach = m * 0.55;
    const items = sets.map((b, i) => {
      const type = setType(b, face(env, i), roll() < 0.75), f = fit(type, W * 0.79, rh * 0.73, tall ? 2.1 : 1.35), side = (i + env.lean) % 2 ? 1 : -1;
      return { f, t: type.start, w: f.w, h: f.h, x: W / 2 + side * (W * 0.397 - f.w / 2) * 0.8, y: H / 2 + (i - (sets.length - 1) / 2) * rh };
    });
    // Smearing a shape along a line by doubling: eight copies of copies are as good as 256.
    const wide = (Math.max(...items.map((i) => i.w)) + reach * 2) * K, high = (Math.max(...items.map((i) => i.h)) + reach * 2) * K, A = board(wide, high), B = board(wide, high), a = A.getContext("2d"), b = B.getContext("2d"), turn = (roll() < 0.5 ? -1 : 1), slow = 1.55 + roll() * 0.4;
    return (g, t, age) => {
      flood(g, W, H, wall);
      env.encore?.(g, "wall", wall);
      const swing = Math.sin((age + 0.8 * (env.voice.flow(t) - t)) * slow - 0.9) * turn, lx = W * (0.5 + 0.62 * swing), ly = H * (tall ? 0.3 : 0.2) - Math.cos(swing * 1.1) * H * 0.12, zoom = 1 + Math.min(0.05, age * 0.01);
      g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-W / 2, -H / 2);
      // Hard light from a high window cuts a sloping ladder across the
      // plaster. Its cast drifts with the same lamp as the letter shadows.
      g.save(); g.translate(W / 2, H / 2);
      g.rotate(-0.49 + 0.1 * swing);
      const span = Math.hypot(W, H), bar = Math.max(m * 0.18, span / 30);
      for (let k = -Math.ceil(span / bar); k < span / bar; k++) {
        const y = bar * (k + swing * 0.47), penumbra = g.createLinearGradient(0, y, 0, y + bar);
        for (const [at, a] of [[0, 0], [0.08, 0.07], [0.13, 0.33], [0.43, 0.35], [0.52, 0.04], [0.61, 0]])
          penumbra.addColorStop(at * slat, veil(shade, a));
        g.fillStyle = penumbra; g.fillRect(-span, y, span * 2, bar);
      }
      g.fillStyle = veil(shade, 0.35);
      g.fillRect(-m * 0.4 + swing * 0.09 * m, -span, bar * 0.54, span * 2);
      g.restore();
      const up = items.map((it) => { const u = t - it.t; return u < -0.1 ? 0 : 0.17 * out((u + 0.1) / 0.1) * (1 + 1.5 * Math.exp(-Math.max(0, u) / 0.13) * Math.cos(Math.max(0, u) * 9)); });
      items.forEach((it, i) => {
        if (up[i] <= 0.002) return;
        let dx = (it.x - lx) * up[i] * 1.15, dy = (it.y - ly) * up[i] * 1.15; const far = Math.hypot(dx, dy), cap = Math.min(1, (reach * 0.95) / Math.max(1, far)); dx *= cap * K; dy *= cap * K;
        let from = a, to = b;
        const w = Math.ceil((it.w + reach * 2) * K), h = Math.ceil((it.h + reach * 2) * K);
        a.clearRect(0, 0, w, h);
        a.save(); a.translate(w / 2, h / 2); a.scale(K, K);
        a.fillStyle = shade; draw(a, it.f.cut, it.w, it.h, t, "stamp", { landed: true }); a.restore();
        for (let s = 0.5, n = Math.ceil(Math.log2(Math.max(2, Math.hypot(dx, dy) / 1.6))); n > 0; n--, s /= 2) { to.clearRect(0, 0, w, h); to.drawImage(from.canvas, 0, 0, w, h, 0, 0, w, h); to.drawImage(from.canvas, 0, 0, w, h, dx * s, dy * s, w, h); [from, to] = [to, from]; }
        g.drawImage(from.canvas, 0, 0, w, h, it.x - w / K / 2, it.y - h / K / 2, w / K, h / K);
      });
      // The pool of light falls on the wall first. Crisp, raised type is
      // lit separately so the far end of a word is never lost in the dark.
      g.globalCompositeOperation = "multiply";
      const pool = g.createRadialGradient(lx, ly, m * 0.1, lx, ly, Math.hypot(W, H) * 0.91);
      pool.addColorStop(0, "#ffffff"); pool.addColorStop(0.35, blend("#ffffff", wall, 0.35));
      pool.addColorStop(1, blend(shade, wall, 0.27));
      g.fillStyle = pool; g.fillRect(-W, -H, W * 3, H * 3); g.globalCompositeOperation = "source-over";
      items.forEach((it, i) => {
        if (up[i] <= 0.002) return;
        g.save(); g.translate(it.x, it.y);
        g.strokeStyle = shade; g.lineJoin = "round";
        draw(g, it.f.cut, it.w, it.h, t, "stamp", { landed: true, stroke: 6 });
        const faceLight = g.createLinearGradient(-it.w * 0.48 * swing, -it.h / 2, it.w * 0.48 * swing, it.h / 2);
        faceLight.addColorStop(0, "#ffffff"); faceLight.addColorStop(0.6, top); faceLight.addColorStop(1, wall);
        g.fillStyle = faceLight;
        draw(g, it.f.cut, it.w, it.h, t, "stamp", { landed: true }); g.restore();
      });
    };
  }

  /* ---------- Projector ---------- */
  // A slide for every word, thrown on whatever's there: a curtain, the corner of a room, a flight of stairs.
  function projector(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, 8), 0.45), room = blend(way.ground, "#0a0812", light(way.ground) > 0.4 ? 0.88 : 0.55), K = 0.8;
    const lamps = [way.a, way.hero, way.b].map((c) => { while (light(c) < 0.5) c = blend(c, "#ffffff", 0.2); return c; });
    const SW = W * (tall ? 0.94 : 0.86), SH = H * (tall ? 0.5 : 0.8), kinds = ["folds", "stairs", "corner"], start = Math.floor(roll() * 3), p1 = roll() * TAU, p2 = roll() * TAU;
    const slides = sets.map((b, i) => {
      const type = setType(b, face(env, i), roll() < 0.75), f = packed(b, face(env, i), true, SW * 0.79, SH * 0.655, 1.8), c = board(SW * K, SH * K), z = c.getContext("2d"), lamp = lamps[(i + env.lean) % 3];
      z.scale(K, K); const wash = z.createRadialGradient(SW / 2, SH / 2, 0, SW / 2, SH / 2, SW * 0.62); wash.addColorStop(0, veil(lamp, 0.34)); wash.addColorStop(1, veil(lamp, 0.13)); z.fillStyle = wash; z.beginPath(); z.roundRect(0, 0, SW, SH, m * 0.03); z.fill();
      // Registration holes in both edges of the film gate.
      z.fillStyle = veil(lamp, 0.72);
      const pitch = Math.max(m * 0.057, SH / 48), count = Math.floor((SH - pitch) / pitch);
      for (let k = 0; k < count; k++) for (const side of [-1, 1]) {
        const x = SW / 2 + side * (SW / 2 - 0.45 * pitch), y = SH / 2 + (k - (count - 1) / 2) * pitch;
        z.beginPath(); z.roundRect(x - pitch * 0.17, y - pitch * 0.25, pitch * 0.34, pitch * 0.5, pitch * 0.08); z.fill();
      }
      // Walls stay put for a while, so it reads as one room.
      return { t: type.start, f, pic: c, lamp, kind: ((k) => (k === "stairs" && f.h < SH * 0.42 ? "folds" : k))(kinds[(start + Math.floor(i / 2)) % 3]) }; // small print gets lost on stairs
    });
    const depth = {
      folds: (s, t) => 0.62 * Math.sin(s * TAU * (tall ? 2.6 : 4.2) + p1 + 0.35 * Math.sin(t * 0.8)) + 0.3 * Math.sin(s * TAU * (tall ? 5.7 : 9.7) + p2 - t * 0.5),
      corner: (s) => 1 - Math.abs(s - 0.46) * 4.2,
      stairs: (s) => { const q = s * (tall ? 6 : 4.4), f = q - Math.floor(q); return f < 0.55 ? 1 - f / 0.55 * 2 : ((f - 0.55) / 0.45) * 2 - 1; },
    };
    const motes = Array.from({ length: 46 }, () => [roll(), roll(), 0.4 + roll(), roll() * TAU]);
    // Drawn on a sheet of its own, where slices meet on whole pixels, or the camera's moves would show every seam.
    const q = Math.min(1, 1000 / Math.max(W, H)), view = board(W * q, H * q), v = view.getContext("2d", { alpha: false });
    return (stage, t, age) => {
      const g = v; v.setTransform(1, 0, 0, 1, 0, 0); v.fillStyle = room; v.fillRect(0, 0, view.width, view.height); let i = 0; while (i < slides.length - 1 && t >= slides[i + 1].t) i++;
      const it = slides[i], u = t - it.t, z = depth[it.kind], down = it.kind === "stairs", across = down ? H * 1.16 : W * 1.16;
      // Where you stand isn't where the projector stands, and that's what bends the picture.
      const kick = 0.5 * Math.exp(-Math.max(0, u) / 0.22) * Math.cos(Math.max(0, u) * 13), step = 0.55 * Math.sin(age * 0.85 + p1) + (i % 2 ? 0.75 : -0.75) + kick, bend = step * m * (down ? 0.022 : it.kind === "corner" ? 0.1 : 0.055);
      const slip = (1 - spring(u + 0.05, 19, 0.09)) * (down ? SW : SH) * 0.55, on = u < -0.05 ? 0 : clamp((u + 0.05) / 0.05), size = 1 + Math.min(0.06, Math.max(0, u) * 0.03);
      v.scale(q, q);
      // Let some of the room show through the lit strips. The projected type stays at full strength.
      env.encore?.(v, "fabric", room);
      const pic = it.pic, deep = (s) => z(s, t);
      // Stairs only need cutting where they turn; cloth bends everywhere.
      const n = down ? 64 : 150;
      for (let j = 0; j < n; j++) {
        const s0 = j / n, s1 = (j + 1) / n, z0 = deep(s0), z1 = deep(s1), slope = (z1 - z0) * n, lit = down ? (slope < 0 ? 1 : 0.5) : it.kind === "corner" ? (slope > 0 ? 1 : 0.62) : clamp(0.78 + slope * 0.02, 0.42, 1.1);
        const e0 = (s0 - 0.5) * across, e1 = (s1 - 0.5) * across, near = 1 + (it.kind === "corner" ? -0.16 : 0.05) * z0;
        if (down) {
          const y0 = Math.round((H / 2 + e0 + z0 * m * 0.012) * q) / q, y1 = Math.round((H / 2 + e1 + z1 * m * 0.012) * q) / q, x0 = bend * z0, x1 = bend * z1; if (y1 <= y0) continue; g.fillStyle = blend(room, it.lamp, 0.05 + 0.13 * lit * on); if (env.encore) g.globalAlpha = 0.44; g.fillRect(0, y0, W, y1 - y0); if (env.encore) g.globalAlpha = 1;
          const v0 = (e0 / size / SH + 0.5) * pic.height, v1 = (e1 / size / SH + 0.5) * pic.height; if (v1 <= 0 || v0 >= pic.height || on <= 0) continue;
          const cut0 = Math.max(0, v0), cut1 = Math.min(pic.height, v1), h = ((y1 - y0) * (cut1 - cut0)) / (v1 - v0) || 0, y = y0 + ((y1 - y0) * (cut0 - v0)) / (v1 - v0); if (h <= 0) continue;
          g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = lit * on; g.transform(1, 0, (x1 - x0) / (y1 - y0), 1, W / 2 + x0 + slip - ((x1 - x0) / (y1 - y0)) * y, 0); g.drawImage(pic, 0, cut0, pic.width, cut1 - cut0, (-SW / 2) * size, y, SW * size, h); g.restore();
        } else {
          const x0 = Math.round((W / 2 + e0 + bend * z0) * q) / q, x1 = Math.round((W / 2 + e1 + bend * z1) * q) / q; if (x1 <= x0) continue; g.fillStyle = blend(room, it.lamp, 0.05 + 0.13 * lit * on); if (env.encore) g.globalAlpha = 0.44; g.fillRect(x0, 0, x1 - x0, H); if (env.encore) g.globalAlpha = 1;
          const v0 = (e0 / size / SW + 0.5) * pic.width, v1 = (e1 / size / SW + 0.5) * pic.width; if (v1 <= 0 || v0 >= pic.width || on <= 0) continue;
          const cut0 = Math.max(0, v0), cut1 = Math.min(pic.width, v1), h = SH * size * near, w = ((x1 - x0) * (cut1 - cut0)) / (v1 - v0);
          g.globalCompositeOperation = "lighter"; g.globalAlpha = Math.min(1, lit) * on; g.drawImage(pic, cut0, 0, cut1 - cut0, pic.height, x0 + ((x1 - x0) * (cut0 - v0)) / (v1 - v0), H / 2 - h / 2 + slip, w, h); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
        }
      }
      flood(stage, W, H, room); const zoom = 1.03; stage.drawImage(view, (-W * (zoom - 1)) / 2, (-H * (zoom - 1)) / 2, W * zoom, H * zoom);
      // Light spills off the gate into the auditorium. The edge of the
      // beam moves with the slide, while the word comes to a hard stop.
      stage.save();
      const cx = W * (0.24 + 0.16 * Math.sin(t * 0.55 + p1)), cy = -m * 0.12;
      const cone = stage.createRadialGradient(cx, cy, 0, cx, cy, H * 1.21);
      cone.addColorStop(0, veil(it.lamp, 0.64)); cone.addColorStop(0.48, veil(it.lamp, 0.13)); cone.addColorStop(1, veil(it.lamp, 0));
      stage.fillStyle = cone;
      stage.beginPath(); stage.moveTo(cx, cy); stage.lineTo(W * 1.3, H * 1.1); stage.lineTo(-W * 0.14, H * 1.1); stage.fill();
      const shade = stage.createRadialGradient(W / 2, H / 2, m * 0.23, W / 2, H / 2, Math.hypot(W, H) * 0.57);
      shade.addColorStop(0, veil(room, 0)); shade.addColorStop(1, veil(room, 0.85));
      stage.fillStyle = shade; stage.fillRect(0, 0, W, H);
      stage.translate(W / 2, H / 2);
      stage.rotate(0.012 * Math.sin(t + p2));
      stage.fillStyle = blend(it.lamp, "#ffffff", 0.76); stage.strokeStyle = room; stage.lineJoin = "round";
      it.f.draw(stage, () => ({ landed: true, stroke: 11 }), t, "rise");
      it.f.draw(stage, () => ({ landed: true }), t, "rise");
      stage.restore();
      // Dust in the beam.
      stage.globalCompositeOperation = "lighter"; stage.fillStyle = it.lamp;
      for (const [x, y, r, p] of motes) { stage.globalAlpha = 0.34 * on * (0.5 + 0.5 * Math.sin(t * 1.3 * r + p)); stage.beginPath(); stage.arc(((x + t * 0.012 * r) % 1) * W + Math.sin(t * 0.7 + p) * m * 0.02, ((((y - t * 0.02 * r) % 1) + 1) % 1) * H, m * 0.0026 * r + 0.5, 0, TAU); stage.fill(); }
      stage.globalAlpha = 1; stage.globalCompositeOperation = "source-over";
    };
  }

  const odds = {
    shadows: ({ n, len }) => (n >= 2 && len > 1 ? 1.8 : 0),
    projector: ({ n, len }) => (n >= 2 && len > 1.1 ? 1.8 : 0),
  };
  return { scenes: { shadows, projector }, odds, busy: ["shadows", "projector"] };
});
