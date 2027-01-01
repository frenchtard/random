// Scenes any genre can draw on that are made of something: ink in water, folded paper, liquid metal.
"use strict";
Show.share(({ asSet, clamp, lerp, out, inOut, TAU, fit, packed, setType, draw, gather, leave, brisk, bites, face, blend, rgb, spring, flood, light, board, inkOn, picture }) => {
  const readable = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d", { willReadFrequently: true }); };
  // Lettering made of parallel lines turns to noise in here.
  const whole = (f) => (f === "monoton" ? "any" : f);
  // Metal needs strokes with some meat on them.
  const FRAIL = new Set(["monoton", "rye", "sancreek", "smokum", "holtwood", "mania", "pirata", "fraktur", "beanie", "garamond", "italiana", "bodoni", "limelight", "elite", "vt", "gochi", "grace", "unica"]), sturdy = (f) => (FRAIL.has(f) ? "any" : f);
  const nowAt = (items, t, early) => { let i = 0; while (i < items.length - 1 && t >= items[i + 1].t - early) i++; return i; };

  /* ---------- Ink ---------- */
  // Every word is dropped into still water, bleeds from its edges, and is carried off when the next one lands.
  function ink(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, 7), 0.5), k = Math.sqrt(30000 / (W * H)), w = Math.round(W * k), h = Math.round(H * k), dark = light(way.ground) < 0.42;
    const inks = [way.hero, way.a, way.b].map((c) => { for (let q = 0; (dark ? light(c) - light(way.ground) : light(way.ground) - light(c)) < 0.55 && q < 9; q++) c = blend(c, dark ? "#ffffff" : "#000000", 0.17); return c; });
    // Two still currents. Turning slowly from one into the other keeps the water moving.
    const flow = () => {
      const waves = Array.from({ length: 9 }, (_, i) => { const f = (1.6 + i * 1.15) / Math.min(w, h), a = roll() * TAU; return [Math.cos(a) * f * TAU, Math.sin(a) * f * TAU, roll() * TAU, 1 / (1 + i * 0.36)]; }), dx = new Float32Array(w * h), dy = new Float32Array(w * h);
      for (const [kx, ky, p, a] of waves) { const s = 1 / Math.hypot(kx, ky); for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o++) { const c = a * Math.cos(kx * x + ky * y + p); dx[o] += c * ky * s; dy[o] -= c * kx * s; } }
      return [dx, dy];
    };
    const [ax, ay] = flow(), [bx, by] = flow(), small = readable(w, h), sheet = small.createImageData(w, h), cloud = board(w, h), cg = cloud.getContext("2d");
    const items = sets.map((b, i) => {
      const type = b[0], f = packed(b, whole(face(env, i)), roll() < 0.7, W * (tall ? 0.9 : 0.84), H * (tall ? 0.6 : 0.72), tall ? 3 : 1.6), x = W / 2 + (roll() - 0.5) * (W - f.w) * 0.35, y = H / 2 + (roll() - 0.5) * H * 0.12, ink = inks[(i + env.lean) % 3];
      small.setTransform(1, 0, 0, 1, 0, 0); small.clearRect(0, 0, w, h); small.fillStyle = "#000"; small.setTransform(k, 0, 0, k, x * k, y * k); f.draw(small); small.setTransform(1, 0, 0, 1, 0, 0);
      const data = small.getImageData(0, 0, w, h).data, mask = new Uint8Array(w * h); for (let o = 0; o < mask.length; o++) mask[o] = data[o * 4 + 3];
      for (let go = 0; go < 2; go++) for (const step of [1, w]) for (let o = step, a = mask[0]; o < mask.length - step; o++) { const b = mask[o]; mask[o] = ((step === 1 ? a : mask[o - step]) + 2 * b + mask[o + step]) >> 2; a = b; } // soft edges, or the wisps show rings
      // It opens from a few drops, soaking outward.
      const drops = Array.from({ length: 5 }, (_, j) => [x - f.w / 2 + ((j + 0.2 + roll() * 0.6) / 5) * f.w, y + (roll() - 0.5) * f.h * 0.7]);
      return { t: type.start, f, x, y, mask, rgb: rgb(blend(ink, way.ground, 0.38)), pic: picture(f, ink), drops };
    });
    const jig = Float32Array.from({ length: 1024 }, () => roll()), soak = board(W / 2, H / 2), sg = soak.getContext("2d");
    function bleed(it, t, wide, sink, strength, most) {
      const px = sheet.data, c = Math.cos(t * 0.85), s = Math.sin(t * 0.85), [r, g, b] = it.rgb, { mask } = it;
      for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o++) {
        const vx = (ax[o] * c + bx[o] * s) * wide, vy = (ay[o] * c + by[o] * s) * wide - sink; let sum = 0;
        for (let q = 0; q < 9; q++) { const f = (q + jig[o & 1023]) / 9, sx = (x + vx * f + 0.5) | 0, sy = (y + vy * f + 0.5) | 0; if (sx >= 0 && sy >= 0 && sx < w && sy < h) sum += mask[sy * w + sx] * (0.72 - f * 0.45); }
        const p = o * 4; px[p] = r; px[p + 1] = g; px[p + 2] = b; px[p + 3] = Math.min(most, sum * strength);
      }
      small.putImageData(sheet, 0, 0); cg.clearRect(0, 0, w, h); cg.drawImage(small.canvas, 0, 0);
    }
    return (g, t, age) => {
      flood(g, W, H, way.ground); const i = nowAt(items, t, 0.12);
      const gx = W * (0.5 + 0.3 * Math.sin(age * 0.4 + env.phase)), glow = g.createRadialGradient(gx, H * 0.35, 0, gx, H * 0.35, Math.max(W, H) * 0.8), tint = dark ? blend(way.ground, way.a, 0.3) : blend(way.ground, "#ffffff", 0.45); glow.addColorStop(0, tint); glow.addColorStop(1, way.ground); g.fillStyle = glow; g.fillRect(-W, -H, W * 3, H * 3);
      env.encore?.(g, "paper", way.ground);
      const zoom = 1.02 + Math.min(0.06, age * 0.012); g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-W / 2, -H / 2); g.imageSmoothingQuality = "high";
      for (let j = Math.max(0, i - 1); j <= i; j++) {
        const it = items[j], u = t - it.t, v = j < i ? t - items[j + 1].t + 0.12 : -1, gone = v > 0 ? clamp(v / 1.05) : 0; if (u < -0.12 || gone >= 1) continue;
        const pushed = v > 0 ? out(v / 1.25) : 0, wide = 5 + 15 * out(Math.max(0, u) / 2.4) + 26 * pushed + (j === i ? 13 * env.voice.hold(t) : 0), sink = 2 + 7 * out(Math.max(0, u) / 2.5) + 16 * pushed;
        bleed(it, t, wide, sink, 0.42 * clamp((u + 0.05) / 0.16) * (1 - gone) ** 1.3 * (1 + pushed), v > 0 ? lerp(215, 95, clamp(v / 0.35)) : 215); g.drawImage(cloud, 0, 0, W, H);
        const solid = v > 0.08 ? clamp(1 - (v - 0.08) / 0.15) : 1; if (solid <= 0) continue;
        const hit = 1 + 0.13 * Math.exp(-Math.max(0, u) / 0.09) * Math.cos(Math.max(0, u) * 22), bob = Math.sin(t * 1.5 + j) * m * 0.014, place = (c) => { c.translate(it.x, it.y + bob); c.scale(hit, hit); c.rotate(0.008 * Math.sin(t * 1.1 + j * 2)); };
        g.globalAlpha = solid;
        if (u < 0.14) {
          sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = "source-over"; sg.clearRect(0, 0, soak.width, soak.height); const grow = out((u + 0.12) / 0.26);
          for (const [x, y] of it.drops) { const r = Math.max(1, grow * (it.f.w * 0.17 + it.f.h * 0.62) * 0.5), q = sg.createRadialGradient(x / 2, y / 2, r * 0.55, x / 2, y / 2, r); q.addColorStop(0, "#000"); q.addColorStop(1, "transparent"); sg.fillStyle = q; sg.fillRect(x / 2 - r, y / 2 - r, r * 2, r * 2); }
          sg.globalCompositeOperation = "source-in"; sg.scale(0.5, 0.5); place(sg); sg.drawImage(it.pic, -it.f.w / 2, -it.f.h / 2, it.f.w, it.f.h); g.drawImage(soak, 0, 0, W, H);
        } else {
          // Seen through moving water: every strip of it leans a little differently.
          g.save(); place(g); const n = 20, sh = it.pic.height / n, dh = it.f.h / n, soft = clamp((u - 0.14) / 0.5); for (let q = 0; q < n; q++) g.drawImage(it.pic, 0, q * sh, it.pic.width, sh, -it.f.w / 2 + soft * m * (0.0065 * Math.sin(q * 0.26 - t * 2.6 + j) + 0.0025 * Math.sin(q * 0.55 + t * 1.7)), -it.f.h / 2 + q * dh, it.f.w, dh + 0.7); g.restore();
        }
        g.globalAlpha = 1;
      }
    };
  }

  /* ---------- Origami ---------- */
  // Every word is a sheet of paper in a Miura fold, the one that opens a whole map with one pull.
  function origami(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, 8), 0.45), bed = blend(way.ground, light(way.ground) > 0.5 ? "#000000" : "#ffffff", 0.05), papers = [way.a, way.hero, way.b].map((c) => (Math.abs(light(c) - light(bed)) < 0.12 ? blend(c, light(bed) > 0.5 ? "#000000" : "#ffffff", 0.3) : c));
    const SLANT = 1.2, tan = Math.tan(SLANT), sin = Math.sin(SLANT);
    const items = sets.map((b, i) => {
      const type = setType(b, face(env, i), roll() < 0.75), wide = W * (tall ? 0.96 : 0.9), f = fit(type, wide * 0.9, H * (tall ? 0.34 : 0.62), 1.5), nx = tall ? 6 : 8, tooth = (wide / nx) / tan, high = Math.max(f.h * 1.12, H * (tall ? 0.24 : 0.42)) + tooth, ny = clamp(Math.round(high / (wide / nx) / 0.95), 2, 5), colour = papers[(i + env.lean) % 3];
      const c = board(wide, high + tooth), z = c.getContext("2d"); z.fillStyle = colour; z.fillRect(0, 0, c.width, c.height);
      for (let q = 0; q < 260; q++) { z.fillStyle = q % 2 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.05)"; z.fillRect(roll() * c.width, roll() * c.height, 4 + roll() * m * 0.05, 1); }
      z.translate(wide / 2, (high + tooth) / 2); z.fillStyle = inkOn(way, colour); draw(z, f.cut, f.w, f.h, 1e9);
      return { t: type.start, pic: c, wide, high, nx, ny, tooth, colour, spin: (roll() - 0.5) * 0.1, from: roll() < 0.5 ? -1 : 1 };
    });
    // Where the corners go when the fold is closed by `a`: 0 is flat, a quarter turn is shut.
    const corners = (it, a) => {
      const A = it.high / it.ny, B = it.wide / it.nx / sin, c = Math.cos(a) * tan, q = Math.sqrt(1 + c * c), S = (B * c) / q, V = B / q, L = A * Math.sqrt(1 - (Math.sin(a) * sin) ** 2), Z = A * Math.sin(a) * sin;
      return (i, j) => [(i - it.nx / 2) * S, (j - it.ny / 2) * L + ((i % 2) - 0.5) * V, ((j % 2) - 0.5) * Z];
    };
    const OUT = brisk(sets, 0.3);
    return (g, t, age) => {
      flood(g, W, H, bed); const i = nowAt(items, t, OUT);
      env.encore?.(g, "hall", bed);
      for (let n = Math.max(0, i - 1); n <= i; n++) {
        const it = items[n], u = t - it.t, v = n < i ? t - items[n + 1].t + OUT : -1; if (u < -OUT || v > 0.55) continue;
        const open = spring(u + OUT * 0.9, 12.5, 0.15), rest = 0.42 + 0.13 * Math.sin(t * 2.1 + n * 2) , shut = v > 0 ? clamp(v / (OUT * 1.13)) ** 1.6 : 0, a = clamp(lerp(lerp(1.5, rest, open), 1.5, shut), 0.04, 1.52);
        const tilt = 0.62 + 0.12 * Math.sin(age * 0.9 + n), ct = Math.cos(tilt * 0.55), st = Math.sin(tilt), at = corners(it, a), flat = corners(it, 0), size = 1.05 / Math.max(0.8, Math.cos(rest) ** 0.5) * (1 - 0.25 * shut), see = ([x, y, z]) => [x, y * ct - z * st];
        g.save(); g.translate(W / 2 + it.from * W * 0.75 * shut * shut, H / 2 + (v > 0 ? H * 0.28 * shut * shut : 0) + Math.sin(t * 1.3 + n) * m * 0.008); g.rotate(it.spin + it.from * (0.5 * (1 - clamp(open)) + 1.1 * shut)); g.scale(size, size);
        const cells = []; for (let y = 0; y < it.ny; y++) for (let x = 0; x < it.nx; x++) { const p = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], w = p.map((q) => at(...q)); cells.push({ x, y, w, s: w.map(see) }); }
        const trace = (s, grow) => { const cx = (s[0][0] + s[2][0]) / 2, cy = (s[0][1] + s[2][1]) / 2; g.beginPath(); for (const [x, y] of s) { const d = Math.hypot(x - cx, y - cy) || 1; g.lineTo(x + ((x - cx) / d) * grow, y + ((y - cy) / d) * grow); } g.closePath(); };
        const high = m * (0.03 + 0.05 * Math.sin(a)); g.save(); g.translate(high * 0.6, high); g.fillStyle = "#000000"; g.globalAlpha = 0.24; g.beginPath(); for (const { s } of cells) { s.forEach(([x, y], q) => (q ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); } g.fill("nonzero"); g.restore();
        for (const { x, y, w, s } of cells) {
          const F = [flat(x, y), flat(x + 1, y), flat(x, y + 1)], ex = F[1][0] - F[0][0], ey = F[1][1] - F[0][1], fy = F[2][1] - F[0][1]; // the third corner is straight below the first
          const c = (s[3][0] - s[0][0]) / fy, d = (s[3][1] - s[0][1]) / fy, A = (s[1][0] - s[0][0] - ey * c) / ex, B = (s[1][1] - s[0][1] - ey * d) / ex;
          g.save(); trace(s, 0.7); g.clip(); g.transform(A, B, c, d, s[0][0] - A * F[0][0] - c * F[0][1], s[0][1] - B * F[0][0] - d * F[0][1]); g.drawImage(it.pic, -it.wide / 2, -it.pic.height / 2); g.restore();
          const p = w[1].map((q, k) => q - w[0][k]), r = w[3].map((q, k) => q - w[0][k]), nrm = [p[1] * r[2] - p[2] * r[1], p[2] * r[0] - p[0] * r[2], p[0] * r[1] - p[1] * r[0]], len = Math.hypot(...nrm) || 1, lit = (nrm[0] * -0.42 + nrm[1] * -0.5 + nrm[2] * 0.76) / len, dim = 0.76 - lit;
          g.globalAlpha = clamp(Math.abs(dim) * (dim > 0 ? 0.75 : 0.5), 0, 0.7); g.fillStyle = dim > 0 ? "#05030c" : "#ffffff"; trace(s, 0.7); g.fill(); g.globalAlpha = 0.16; g.strokeStyle = "#ffffff"; g.lineWidth = Math.max(1, m * 0.0018); g.beginPath(); g.moveTo(...s[0]); g.lineTo(...s[1]); g.moveTo(...s[0]); g.lineTo(...s[3]); g.stroke(); g.globalAlpha = 1;
        }
        g.restore();
      }
    };
  }

  /* ---------- Liquid metal ---------- */
  // How far each point is inside the letters (or outside, below zero). Every point finds its nearest edge pixel, then
  // measures to the edge that runs through it. Measuring to the pixel instead leaves ridges down every slanted stroke.
  function depths(mask, w, h) {
    const BIG = 1e9, N = w * h, n = Math.max(w, h), f = new Float32Array(N).fill(BIG), src = new Int32Array(N).fill(-1), v = new Int32Array(n), z = new Float32Array(n + 1), line = new Float32Array(n), from = new Int32Array(n);
    for (let y = 1; y < h - 1; y++) for (let x = 1, o = y * w + 1; x < w - 1; x++, o++) if (mask[o] > 127 && (mask[o - 1] < 128 || mask[o + 1] < 128 || mask[o - w] < 128 || mask[o + w] < 128)) { f[o] = 0; src[o] = o; }
    const sweep = (at, step, len) => {
      for (let q = 0; q < len; q++) { line[q] = f[at + q * step]; from[q] = src[at + q * step]; }
      let k = 0; v[0] = 0; z[0] = -BIG; z[1] = BIG;
      for (let q = 1; q < len; q++) { let s; while ((s = (line[q] + q * q - line[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k])) <= z[k] && k > 0) k--; if (s <= z[k]) { v[k] = q; } else { k++; v[k] = q; z[k] = s; } z[k + 1] = BIG; }
      k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; f[at + q * step] = (q - v[k]) ** 2 + line[v[k]]; src[at + q * step] = from[v[k]]; }
    };
    for (let x = 0; x < w; x++) sweep(x, w, h);
    for (let y = 0; y < h; y++) sweep(y * w, 1, w);
    const d = new Float32Array(N).fill(-60);
    for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o++) {
      const e = src[o]; if (e < 0) continue;
      const far = Math.sqrt(f[o]), inside = mask[o] > 127; if (far > 60) { d[o] = inside ? 60 : -60; continue; }
      const ex = e % w, dx = x - ex, dy = y - (e - ex) / w;
      const gx = mask[e + 1 - w] + 2 * mask[e + 1] + mask[e + 1 + w] - mask[e - 1 - w] - 2 * mask[e - 1] - mask[e - 1 + w], gy = mask[e - 1 + w] + 2 * mask[e + w] + mask[e + 1 + w] - mask[e - 1 - w] - 2 * mask[e - w] - mask[e + 1 - w], g = Math.hypot(gx, gy) || 1, off = ((mask[e] / 255 - 0.5) * (Math.abs(gx) + Math.abs(gy))) / g;
      // Beside a straight edge, straight across to it; round a corner, to the corner itself.
      const side = Math.abs(dx * gy - dy * gx) / g, round = clamp((side - 1) / 1.5), across = (dx * gx + dy * gy) / g + off, direct = inside ? far + off : off - far;
      d[o] = across + (direct - across) * round;
    }
    // Rounded off, or every pixel on an edge would catch the light.
    const e = new Float32Array(d.length), sharp = d.slice();
    for (let go = 0; go < 6; go++) { for (let o = 1; o < d.length - 1; o++) e[o] = (d[o - 1] + 2 * d[o] + d[o + 1]) / 4; for (let o = w; o < d.length - w; o++) d[o] = (e[o - w] + 2 * e[o] + e[o + w]) / 4; }
    // Rounding eats thin strokes, so they keep their middles.
    for (let o = 0; o < d.length; o++) if (sharp[o] > 0 && d[o] < sharp[o] * 0.8) d[o] = sharp[o] * 0.8;
    return d;
  }
  // Chrome that runs from one word into the next.
  function chrome(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, 8), 0.4), k = Math.min(1, Math.sqrt(125000 / (W * H))), w = Math.round(W * k), h = Math.round(H * k), bed = light(way.ground) > 0.74 ? blend(blend(way.hero, way.a, 0.22), "#08070d", 0.6) : blend(way.ground, "#08070d", clamp(0.35 + (light(way.ground) - 0.35) * 1.1, 0.35, 0.7)), draft = readable(w, h), sheet = draft.createImageData(w, h), px = new Uint32Array(sheet.data.buffer), F = new Float32Array(w * h), R = Math.max(3, Math.min(w, h) * (tall ? 0.022 : 0.026));
    // What it mirrors, from straight up to straight down: a bright sky, a hard horizon, and the light off the floor.
    // The faces stay bright whatever the colours are, but for a horizon across the middle; the slopes catch the dark.
    const sky = [[0, "#0d0d15"], [0.08, blend(way.a, "#1a1c26", 0.4)], [0.17, blend(way.b, "#ffffff", 0.35)], [0.3, blend(way.b, "#ffffff", 0.8)], [0.42, blend(way.b, "#ffffff", 0.45)], [0.475, blend(way.b, "#14141f", 0.62)], [0.49, "#ffffff"], [0.6, blend(way.a, "#ffffff", 0.8)], [0.76, blend(way.a, "#ffffff", 0.42)], [0.84, blend(way.b, "#0d0d15", 0.45)], [0.9, "#0d0d15"], [1, blend(way.b, "#ffffff", 0.2)]], LUT = new Uint32Array(512);
    for (let i = 0; i < 512; i++) { const p = i / 511; let j = 0; while (j < sky.length - 2 && p > sky[j + 1][0]) j++; const [r, g, b] = rgb(blend(sky[j][1], sky[j + 1][1], clamp((p - sky[j][0]) / (sky[j + 1][0] - sky[j][0])))); LUT[i] = (b << 16) | (g << 8) | r; }
    const measure = (paint) => { draft.setTransform(1, 0, 0, 1, 0, 0); draft.clearRect(0, 0, w, h); draft.fillStyle = "#000"; paint(draft); draft.setTransform(1, 0, 0, 1, 0, 0); const d = draft.getImageData(0, 0, w, h).data, mask = new Uint8Array(w * h); for (let o = 0; o < mask.length; o++) mask[o] = d[o * 4 + 3]; return depths(mask, w, h); };
    const items = sets.map((b, i) => { const type = b[0], f = packed(b, sturdy(face(env, i)), roll() < 0.7, W * (tall ? 0.9 : 0.84), H * (tall ? 0.5 : 0.74), tall ? 3 : 2); return { t: type.start, tall: Math.min(1, (f.h * k) / h), get d() { const d = asSet(type.start, () => measure((z) => { z.setTransform(k, 0, 0, k, w / 2, h / 2); f.draw(z); })); Object.defineProperty(this, "d", { value: d }); return d; } }; });
    const puddle = measure((z) => { for (let i = 0; i < 6; i++) { z.beginPath(); z.ellipse(w * (0.2 + 0.12 * i), h * (0.5 + (roll() - 0.5) * 0.1), w * 0.05 * (0.5 + roll()), h * 0.035 * (0.6 + roll()), 0, 0, TAU); z.fill(); } });
    const wx = new Float32Array(w), wy = new Float32Array(h), fx = new Float32Array(w), fy = new Float32Array(h), p1 = roll() * TAU, melts = leave(sets, 0.3);
    return (g, t, age) => {
      flood(g, W, H, bed); let i = 0; while (i < items.length - 1 && t >= items[i + 1].t - melts[i + 1]) i++; const MELT = melts[i], it = items[i], u = t - it.t, A = i ? items[i - 1].d : puddle, B = it.d; if (u > 0.05 && items[i + 1]) items[i + 1].d;
      const p = inOut((u + MELT) / MELT) + (u > 0 ? 0.1 * Math.exp(-u / 0.13) * Math.sin(u * 24) : 0), melting = Math.sin(clamp((u + MELT) / MELT) * Math.PI), shake = Math.exp(-Math.max(0, u) / 0.3), amp = 0.5 + 0.8 * melting + (u > -0.02 ? 1.5 * shake : 0) + 1.3 * env.voice.hold(t), size = Math.min(w, h);
      for (let x = 0; x < w; x++) { const s = x / size; wx[x] = amp * (Math.sin(s * 7 + t * 3.1 + p1) + 0.5 * Math.sin(s * 12 - t * 5)); fx[x] = 22 * Math.sin(s * 3.1 - t * 1.25 + p1) + 12 * Math.sin(s * 8 + t * 1.9); }
      for (let y = 0; y < h; y++) { const s = y / size; wy[y] = amp * (Math.sin(s * 8 - t * 2.7) + 0.5 * Math.sin(s * 13 + t * 4.4)); fy[y] = 14 * Math.sin(s * 4.3 + t * 0.9) + ((y / h - 0.5) / it.tall) * -330; }
      for (let y = 0, o = 0; y < h; y++) { const c = wy[y] + melting * h * 0.022 + amp; for (let x = 0; x < w; x++, o++) F[o] = A[o] + (B[o] - A[o]) * p + c + wx[x] - 0.2; }
      px.fill(0);
      for (let y = 1; y < h - 1; y++) for (let x = 1, o = y * w + 1; x < w - 1; x++, o++) {
        const d = F[o]; if (d <= -0.5) continue;
        const steep = d < R ? Math.sqrt(1 - (d < 0 ? 0 : d) / R) : 0, nx = (F[o - 1] - F[o + 1]) * 0.5 * steep, ny = (F[o - w] - F[o + w]) * 0.5 * steep;
        // The face tips a little with every wave, so the reflections never sit still.
        let q = 250 + 215 * ny + 95 * nx + (fx[x] + fy[y]) * (1 - steep * 0.6); q = q < 0 ? 0 : q > 511 ? 511 : q | 0; px[o] = ((d >= 0.5 ? 255 : ((d + 0.5) * 255) | 0) << 24) | LUT[q];
      }
      draft.putImageData(sheet, 0, 0);
      const zoom = 1 + Math.min(0.05, age * 0.01), cx = W / 2, floor = g.createRadialGradient(cx, H * 0.5, 0, cx, H * 0.5, Math.max(W, H) * 0.7); floor.addColorStop(0, blend(bed, way.a, 0.22)); floor.addColorStop(1, bed); g.fillStyle = floor; g.fillRect(-W, -H, W * 3, H * 3);
      env.encore?.(g, "hall", bed);
      g.translate(cx, H / 2); g.scale(zoom, zoom); g.rotate(0.012 * Math.sin(age * 0.8 + p1)); g.translate(-cx, -H / 2); g.imageSmoothingQuality = "high"; g.drawImage(draft.canvas, 0, 0, W, H);
    };
  }

  const odds = {
    ink: ({ n, len, held }) => (len < 0.9 ? 0 : held > 0.8 ? 2.6 : n <= 10 ? 1.5 : 0),
    origami: ({ n, len }) => (n >= 2 && len > 1.2 ? 1.7 : 0),
    chrome: ({ n, len }) => (len > 0.9 && n <= 12 ? 1.6 : 0),
  };
  return { scenes: { ink, origami, chrome }, odds, busy: ["ink", "origami", "chrome"] };
});
