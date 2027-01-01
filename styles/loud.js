// One more scene each that only Hip-hop, Heavy, Punk, Electronic, Hyperpop, Retro and Pop have.
"use strict";
(() => {
  // Which item is on, counting one as on from `early` seconds before its first word.
  const nowAt = (items, t, early) => { let i = 0; while (i < items.length - 1 && t >= items[i + 1].t - early) i++; return i; };
  /** Pictures made when they're first wanted. Only the last `most` are kept, since phones run out of room. */
  const shelf = (most, make) => { const has = new Map(); return (k) => { let v = has.get(k); if (v) has.delete(k); else v = make(k); has.set(k, v); if (has.size > most) has.delete(has.keys().next().value); return v; }; };
  const quiet = (w) => w.replace(/[^\p{L}\p{N}'’ ]/gu, "") || w;
  // A letter that is only an upright. Pulled wide enough to fill a screen it's a blank slab, so it stays a bar.
  const upright = (s) => /^[Iil1|]$/.test(quiet(s));
  const slim = (type, f, W) => (upright(type.text) ? { ...f, w: Math.min(f.w, f.h * 0.34, W * 0.32) } : f);
  // Words the way they're written. Scenes that stretch a long note themselves have no use for extra letters.
  const plain = (words) => words.map((w) => (w.run ? { ...w, sung: undefined, run: undefined } : w));
  // Numbers that look random but are the same every time, for things too small to need the song's dice.
  const speck = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  /** Finished lettering, `w` by `h` round 0,0, that comes out the same whenever it's made: what goes into a picture mustn't depend on the moment. */
  const ink = (g, cut, w, h, stroke = 0) => {
    g.save(); g.scale(w / cut.w, h / cut.h); g.translate(cut.l - cut.w / 2, cut.a - cut.h / 2); g.font = cut.font; g.textBaseline = "alphabetic"; g.textAlign = "left"; g.lineJoin = "round";
    const seen = (cut.w / w + cut.h / h) / 2;
    for (const l of cut.parts) {
      const k = l.k || 1, put = (c, x) => (stroke ? g.strokeText(c, x, 0) : g.fillText(c, x, 0)); g.save(); g.translate(l.x, l.y || 0); g.scale(k, k); if (stroke) g.lineWidth = (stroke * seen) / k;
      if (!cut.track) put(l.s, 0); else { let run = ""; [...l.s].forEach((c, i) => { put(c, g.measureText(run).width + cut.track * i); run += c; }); } g.restore();
    }
    g.restore();
  };
  /** The strongest version of a hue there is: some only sing when they're light and others when they're deep. */
  const loudest = (vivid, rgb, hex, spare) => [0.9, 0.84, 0.78, 0.72, 0.66].map((l) => vivid(hex, spare, l, 0.27)).map((c) => { const p = rgb(c); return [c, Math.max(...p) - Math.min(...p) * 1.1 + (p[0] * 0.3 + p[1] * 0.59) * 0.25]; }).sort((a, b) => b[1] - a[1])[0][0];

  /* ---------- Hip-hop: hoarding ---------- */
  Show.enrich("street", ({ clamp, lerp, inOut, dice, setType, cover, gather, bites, blend, vivid, light, spring, flood, board, leaves, says, screen }) => {
    // A wall of day-glo posters in black wood type, pasted one over another. The camera is carried up or down it.
    function hoarding(env, words, { shot }) {
      const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, tall ? 9 : 8), 0.32), end = leaves(shot, words), dir = env.lean ? 1 : -1;
      const pw = W * (tall ? 0.95 : 0.87), ph = H * (tall ? 0.66 : 0.88), step = ph * (tall ? 0.8 : 0.9), black = blend(blend(way.a, "#000000", 0.85), "#08070a", 0.6), paper = blend(vivid(way.b, 80, 0.93, 0.03), "#fffaf0", 0.5);
      const hot = vivid(way.a, 95, 0.8, 0.2), warm = vivid(way.b, 20, 0.72, 0.21), near = Math.abs(light(hot) - light(warm)) < 0.12 ? blend(warm, "#ffffff", 0.35) : warm;
      // Four ways these get printed: ink fading across the roller, black on cheap paper, and the paper showing through black.
      const looks = [{ bg: [hot, hot, near], fg: [black, black], tab: black, on: hot }, { bg: [paper, paper, paper], fg: [black, black], tab: near, on: black }, { bg: [black, black, black], fg: [hot, near], tab: hot, on: black }, { bg: [near, near, hot], fg: [black, black], tab: paper, on: black }], first = Math.floor(roll() * 4);
      const box = { w: pw * (tall ? 0.9 : 0.93), h: ph * 0.78 }, sheets = [], kinds = []; let y = 0;
      sets.forEach((b, i) => {
        const type = setType(b, ["any", "anton", "any"][i % 3], true), rest = sets[i + 1] ? sets[i + 1][0].start - 0.2 : end, held = Math.min(type.end, rest) - type.start, look = looks[(first + i) % 4], more = held > 0.62 ? Math.min(6, Math.floor((held - 0.25) / 0.26)) : 0, r = dice(Math.floor(roll() * 1e9)), one = type.words.map((w) => quiet(says(w)).toUpperCase()).join(" ");
        const kind = { f: slim(type, cover(type, box.w, box.h), W), look, tab: i % 2 ? -1 : 1, corner: r() < 0.5 ? 1 : -1, bite: Array.from({ length: 12 }, () => r()), flip: r() < 0.5, fold: m * (0.11 + r() * 0.1), small: Array(Math.max(2, Math.round(46 / (one.length + 2)))).fill(one).join("  \u00b7  ") }; kinds.push(kind);
        // A long note gets pasted again and again, each one a bit further along.
        for (let k = 0; k <= more; k++) {
          const last = sheets[sheets.length - 1]; y += last ? dir * (k ? ph * 0.3 : step) : 0;
          sheets.push({ kind: i, odd: k % 2, t: type.start + k * 0.26, y, x: k ? last.x + (r() - 0.5) * W * 0.02 : (r() - 0.5) * W * 0.035, turn: k ? last.turn + (r() - 0.5) * 0.02 : (i % 2 ? 1 : -1) * (0.012 + r() * 0.022), from: (r() - 0.5) * 0.3, again: k });
        }
      });
      // What was up before: scraps of older sheets, worn down to one dirty wall. It joins up with itself top to bottom.
      const wide = W * 1.36, high = H * 1.3, wall = board(wide, high), z = wall.getContext("2d"), grime = blend(way.ground, "#000000", light(way.ground) > 0.5 ? 0.72 : 0.45); z.fillStyle = grime; z.fillRect(0, 0, wide, high);
      for (let k = 0; k < (tall ? 20 : 24); k++) {
        const { f } = kinds[Math.floor(roll() * kinds.length)], l = looks[k % 4], w = m * (0.45 + roll() * 0.5), h = w * (0.7 + roll() * 0.8), x = roll() * wide, y0 = roll() * high, turn = (roll() - 0.5) * 0.2, zoom = 1 + roll() * 1.8, rip = Array.from({ length: 26 }, () => roll());
        for (const dy of [-high, 0, high]) {
          if (y0 + dy < -h || y0 + dy > high + h) continue; z.save(); z.translate(x, y0 + dy); z.rotate(turn);
          const edge = (grow) => { z.beginPath(); rip.forEach((v, q) => { const a = (q / 26) * 4, side = Math.floor(a), p = a - side, j = 1 + grow - v * 0.1, [ex, ey] = side === 0 ? [p * 2 - 1, -j] : side === 1 ? [j, p * 2 - 1] : side === 2 ? [1 - p * 2, j] : [-j, 1 - p * 2]; z.lineTo((ex * w) / 2, (ey * h) / 2); }); z.closePath(); };
          z.fillStyle = blend(paper, grime, 0.35); edge(0.035); z.fill(); edge(0); z.clip(); z.fillStyle = blend(l.bg[k % 3], grime, 0.42); z.fillRect(-w, -h, w * 2, h * 2); z.fillStyle = blend(l.fg[0], grime, 0.3); z.translate((speck(k) - 0.5) * w * 0.5, (speck(k + 9) - 0.5) * h * 0.3); ink(z, f.cut, w * zoom, h * zoom * 0.8); z.restore();
        }
      }
      // Creases and trapped air, the same picture laid over every sheet, turned about.
      const creased = board(640, 480), c = creased.getContext("2d"), cr = dice(4242); c.lineJoin = "round";
      for (let k = 0; k < 30; k++) { let x = cr() * 640, y1 = cr() * 480, a = cr() * 6.3; const pts = [[x, y1]]; for (let q = 0; q < 7; q++) { a += (cr() - 0.5) * 0.9; x += Math.cos(a) * 28; y1 += Math.sin(a) * 28; pts.push([x, y1]); } for (const [o, col] of [[1.4, `rgba(0,0,0,${0.1 + cr() * 0.12})`], [0, `rgba(255,255,255,${0.14 + cr() * 0.2})`]]) { c.strokeStyle = col; c.lineWidth = 0.7 + cr() * 1.2; c.beginPath(); pts.forEach(([px, py]) => c.lineTo(px + o, py + o)); c.stroke(); } }
      for (let k = 0; k < 800; k++) { c.fillStyle = `rgba(255,255,255,${cr() * 0.5})`; const d = 0.5 + cr() ** 4 * 2.6; c.fillRect(cr() * 640, cr() * 480, d, d); }
      const w = pw / 2, h = ph / 2, pad = m * 0.03, sharp = Math.min(1.5, screen.dpr || 1);
      const printed = shelf(4, (key) => {
        const s = kinds[key >> 1], { look, fold, corner: k } = s, bg = key & 1 ? look.bg.slice().reverse() : look.bg, pic = board((pw + pad * 2) * sharp, (ph + pad * 2) * sharp), g = pic.getContext("2d"), bite = pw * 0.14; g.scale(sharp, sharp); g.translate(w + pad, h + pad);
        // One top corner was torn by whoever carried it, and the bottom one never got enough paste.
        const outline = (grow) => { g.beginPath(); g.moveTo(-k * (w - bite), -h - grow); g.lineTo(k * (w + grow), -h - grow); g.lineTo(k * (w + grow), h - fold * 0.8); g.lineTo(k * (w - fold), h + grow); g.lineTo(-k * (w + grow), h + grow); s.bite.forEach((v, q) => { const p = q / 11; g.lineTo(-k * (w + grow - bite * p - (v - 0.3) * m * 0.02 * Math.sin(p * 3.14)), -h - grow + bite * 0.8 * (1 - p) + (v - 0.5) * m * 0.028); }); g.closePath(); };
        g.fillStyle = "rgba(0,0,0,.42)"; g.save(); g.translate(m * 0.007, m * 0.014); outline(m * 0.004); g.fill(); g.restore(); g.fillStyle = "#fbf8f0"; outline(m * 0.007); g.fill(); outline(0); g.clip();
        const flow = g.createLinearGradient(0, -h, 0, h); bg.forEach((q, n) => flow.addColorStop([0, 0.38, 1][n], q)); g.fillStyle = flow; g.fillRect(-w, -h, pw, ph);
        // Damp paper picks up the light behind it. The pasted type stays opaque.
        if (env.encore) {
          g.save(); g.globalCompositeOperation = "destination-out"; g.globalAlpha = .32;
          g.fillRect(-w, -h, pw, ph); g.restore();
        }
        const bar = ph * 0.105, by = s.tab > 0 ? h - bar - ph * 0.022 : -h + ph * 0.022, ty = s.tab > 0 ? -h + ph * 0.042 + box.h / 2 : h - ph * 0.042 - box.h / 2;
        g.fillStyle = look.tab; g.fillRect(-w, by, pw, bar); g.fillStyle = look.on; g.font = `${bar * 0.74}px "anton", "any75", sans-serif`; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText(s.small, 0, by + bar * 0.54);
        const fg = g.createLinearGradient(0, -s.f.cut.a, 0, s.f.cut.h - s.f.cut.a); fg.addColorStop(0, look.fg[0]); fg.addColorStop(1, look.fg[1]); g.fillStyle = fg; g.save(); g.translate(0, ty); ink(g, s.f.cut, s.f.w, box.h); g.restore();
        g.globalAlpha = look.bg[0] === black ? 0.5 : 0.85; g.save(); g.scale(s.flip ? -1 : 1, 1); g.drawImage(creased, -w, -h, pw, ph); g.restore(); g.globalAlpha = 1;
        const shade = g.createLinearGradient(k * (w - fold * 1.5), h - fold * 1.2, k * (w - fold * 0.5), h - fold * 0.4); shade.addColorStop(0, "rgba(0,0,0,0)"); shade.addColorStop(1, "rgba(0,0,0,.45)"); g.fillStyle = shade; g.fillRect(-w, -h, pw, ph);
        return pic;
      });
      const carried = (t) => { let at = 0, x = sheets[0].x, a = sheets[0].turn; sheets.forEach((s, i) => { if (!i) return; const go = s.again ? 0.24 : 0.17, u = t - s.t, p = u < 0 ? clamp(1 + u / go) ** 2.4 * 0.96 : 0.96 + 0.04 * spring(u, 17, 0.13) + 0.05 * Math.exp(-u / 0.12) * Math.sin(u * 19), q = sheets[i - 1]; at += (s.y - q.y) * p; x += (s.x - q.x) * p; a += (s.turn - q.turn) * p; }); return [at, x, a]; };
      function sheet(g, s, i, t, top, cy) {
        const over_ = sheets[i + 1], hid = over_ && over_.again && t > over_.t; // pasted over: only a strip of it still shows
        const u = t - s.t, kind = kinds[s.kind], k = kind.corner, far = clamp(-u / 0.13), hit = u > 0 ? Math.exp(-u / 0.09) * Math.cos(u * 30) : 0, big = 1 + (s.again ? 0.16 : 0.62) * far ** 0.8 - 0.035 * hit, fold = kind.fold;
        g.save(); g.translate(s.x + far * k * W * 0.05, s.y - far * dir * H * 0.1); g.rotate(s.turn + far * s.from + 0.012 * hit * k); g.scale(big, big);
        if (far > 0) { const lift = m * 0.1 * far; g.fillStyle = `rgba(0,0,0,${0.42 - far * 0.2})`; g.beginPath(); g.moveTo(-w + lift, -h + lift * 2); g.lineTo(w + lift, -h + lift * 2); if (k > 0) { g.lineTo(w + lift, h - fold * 0.7); g.lineTo(w - fold * 0.8, h + lift * 1.4); g.lineTo(-w + lift, h + lift * 1.4); } else { g.lineTo(w + lift, h + lift * 1.4); g.lineTo(-w + fold, h + lift * 1.4); g.lineTo(-w + lift, h - fold * 0.7); } g.fill(); }
        // Only as much of it as is in the picture.
        const from = Math.max(-h - pad, top ? -h - pad : cy - H * 0.57 - s.y, hid && dir < 0 ? over_.y + h - s.y - kind.fold * 1.3 : -h - pad), to = Math.min(h + pad, top ? h + pad : cy + H * 0.57 - s.y, hid && dir > 0 ? over_.y - h - s.y + pw * 0.14 : h + pad); if (to <= from) { g.restore(); return; }
        g.drawImage(printed(s.kind * 2 + s.odd), 0, (from + h + pad) * sharp, (pw + pad * 2) * sharp, (to - from) * sharp, -w - pad, from, pw + pad * 2, to - from);
        // The brush goes over it once, wet.
        const wet = u / 0.42; if (top && wet > 0 && wet < 1) { const wy = lerp(-h * 1.1, h * 1.15, inOut(wet)), y0 = Math.max(-h, wy - ph * 0.2), y1 = Math.min(h - fold, wy + ph * 0.06), q = g.createLinearGradient(0, wy - ph * 0.2, 0, wy + ph * 0.06); q.addColorStop(0, "rgba(255,255,255,0)"); q.addColorStop(0.85, "rgba(255,255,255,.34)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; if (y1 > y0) g.fillRect(-w, y0, pw, y1 - y0); }
        // The loose corner flaps with every sheet that goes up near it.
        const flap = 1 + 0.3 * (u > 0 ? Math.exp(-u / 0.5) * Math.sin(u * 15) : 0.8) + 0.07 * Math.sin(t * 2.6 + i), ax = k * (w - fold), bx = k * w, by = h - fold * 0.8, tx = k * (w - fold * 0.78 * flap), ty = h - fold * 0.84 * flap, curl = g.createLinearGradient((ax + bx) / 2, (h + by) / 2, tx, ty); curl.addColorStop(0, "#d3cdc0"); curl.addColorStop(0.4, "#ffffff"); curl.addColorStop(1, "#c9c2b3"); g.fillStyle = curl; g.beginPath(); g.moveTo(ax, h); g.lineTo(bx, by); g.quadraticCurveTo(k * (w - fold * 0.42), by - fold * 0.04 * flap, tx, ty); g.quadraticCurveTo(k * (w - fold * 0.74), h - fold * 0.4, ax, h); g.fill();
        g.restore();
      }
      return (g, t) => {
        const [cy, cx, ca] = carried(t), i = nowAt(sheets, t, 0), u = t - sheets[i].t, zoom = 1 + 0.035 * clamp(u / 1.4) + 0.015 * Math.sin(t * 1.1); if (u > 0.08 && sheets[i + 1]) printed(sheets[i + 1].kind * 2 + sheets[i + 1].odd);
        flood(g, W, H, grime); g.translate(W / 2, H / 2); g.rotate(-ca * 0.75); g.scale(zoom, zoom); g.translate(-cx, -cy);
        const x0 = cx - W * 0.57, x1 = cx + W * 0.57, top = cy - H * 0.57, foot = cy + H * 0.57, bricks = (xa, ya, xb, yb) => { if (xb <= xa) return; for (let y1 = Math.floor(ya / high) * high; y1 < yb; y1 += high) { const from = Math.max(y1, ya), to = Math.min(y1 + high, yb); if (to > from) g.drawImage(wall, xa + wide / 2, from - y1, xb - xa, to - from, xa, from, xb - xa + 0.7, to - from + 0.7); } };
        // There's no use painting the wall where the newest sheet covers it.
        const s = sheets[i], edge = pw * 0.15; if (u < 0) bricks(x0, top, x1, foot); else { const xa = s.x - w + edge, xb = s.x + w - edge, ya = clamp(s.y - h + edge, top, foot), yb = clamp(s.y + h - edge, ya, foot); bricks(x0, top, x1, ya); bricks(x0, yb, x1, foot); bricks(x0, ya, xa, yb); bricks(xb, ya, x1, yb); }
        env.encore?.(g, "hall", grime);
        for (let j = Math.max(0, i - 2); j < sheets.length && t > sheets[j].t - 0.13; j++) if (Math.abs(sheets[j].y - cy) < H * 0.53 + ph * 0.52) sheet(g, sheets[j], j, t, j >= i, cy);
      };
    }
    return { needs: ["anton"], own: { hoarding: 9 }, scenes: { hoarding } };
  });

  /* ---------- Heavy: forge ---------- */
  Show.enrich("heavy", ({ clamp, lerp, out, dice, setType, cover, gather, bites, face, blend, spring, over, flood, board, glow, soften, leaves, screen, TAU }) => {
    let scale = null;
    // The black crust that forms as metal cools, broken into flakes, with nothing in the cracks so the heat shows through.
    function crust() {
      if (scale) return scale;
      const w = 640, h = 400, c = board(w, h), z = c.getContext("2d"), px = z.createImageData(w, h), r = dice(31), cols = 24, rows = 15, bins = Array.from({ length: cols * rows }, () => []);
      for (let i = 0; i < 420; i++) { const p = [r() * w, r() * h, 0.4 + r() * 0.6], bx = Math.floor((p[0] / w) * cols), by = Math.floor((p[1] / h) * rows); for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (bx + x >= 0 && bx + x < cols && by + y >= 0 && by + y < rows) bins[(by + y) * cols + bx + x].push(p); }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 1e9, b = 1e9, v = 0.6; const sx = x + 5 * Math.sin(y * 0.13) + 3 * Math.sin(y * 0.41 + x * 0.07), sy = y + 5 * Math.sin(x * 0.12) + 3 * Math.sin(x * 0.37); for (const p of bins[Math.floor((y / h) * rows) * cols + Math.floor((x / w) * cols)]) { const d = Math.hypot(p[0] - sx, p[1] - sy); if (d < a) { b = a; a = d; v = p[2]; } else if (d < b) b = d; } const k = clamp((b - a - 0.3) / 3.2), o = (y * w + x) * 4; const heat = 0.5 + 0.5 * Math.sin(x * 0.021 + Math.sin(y * 0.03) * 2) * Math.sin(y * 0.033 + Math.sin(x * 0.017) * 2); px.data[o] = 30 + 40 * v; px.data[o + 1] = 7 + 6 * v; px.data[o + 2] = 7; px.data[o + 3] = 255 * k * (0.62 + 0.38 * v) * (1 - 0.5 * heat ** 3) * (0.9 + 0.1 * r()); }
      z.putImageData(px, 0, 0); return (scale = c);
    }
    // Each word is struck out of white-hot metal. The next blow comes down on top of it and flattens it into the pile.
    function forge(env, sung, { shot }) {
      const words = plain(sung);
      const { W, H, roll } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, tall ? 6 : 8), 0.34), end = leaves(shot, words), floor = H * 0.99, n = sets.length, slab = Math.min(H * (tall ? 0.07 : 0.095), (H * (tall ? 0.36 : 0.28)) / Math.max(1, n - 1)), DROP = 0.16, sharp = Math.min(1.5, screen.dpr || 1), wide = W * 0.91, pad = m * 0.02;
      const items = sets.map((b, i) => {
        const type = setType(b, face(env, i), roll() < 0.9), next = sets[i + 1] ? sets[i + 1][0].start : end, foot = floor - i * slab * 1.1, most = foot - H * 0.035, cut = type.cut(wide / most), natural = (wide / cut.w) * cut.h, r = dice(Math.floor(roll() * 1e9));
        // However long the word, it's hammered out until it fills the space there is.
        return { type, cut: cover(type, wide, most).cut, broad: upright(type.text) ? Math.min(wide * 0.36, most * 0.32) : wide, t: type.start, next, foot, h: clamp(natural * (tall ? 2.9 : 1.8), most * (tall ? 0.42 : 0.62), most * (tall ? 0.9 : 1)), most, held: type.held > 0.75 ? Math.min(type.end, next) - type.start : 0, shift: roll() * 500, wideAs: 0.9 + roll() * 0.13, off: (roll() - 0.5) * W * 0.03,
          sparks: Array.from({ length: tall ? 80 : 110 }, () => { const side = r() < 0.5 ? -1 : 1, a = -0.05 - r() ** 1.5 * 1.4, v = m * (0.9 + r() ** 2 * 3.6); return { x: (r() - 0.5) * 1.02, vx: Math.cos(a) * v * side, vy: Math.sin(a) * v, life: 0.25 + r() * 0.8, late: r() * 0.04 }; }) };
      });
      // Two pictures of each word, white-hot and nearly cold. Everything in between is one showing through the other.
      const struck = shelf(2, (i) => {
        const it = items[i], h = it.h, deep = Math.min(m * 0.024, h * 0.06), sheet = (s) => { const c = board((wide + pad * 2) * s, (h + pad * 2 + deep) * s), z = c.getContext("2d"); z.scale(s, s); z.translate(wide / 2 + pad, h / 2 + pad); return [c, z]; };
        const [mask, a] = sheet(sharp); a.fillStyle = "#fff"; ink(a, it.cut, it.broad, h);
        // The light that hugs the edges: everything that isn't letter, blurred, seen only where there is letter.
        const [hole, b] = sheet(sharp / 2); b.fillStyle = "#ff5208"; b.fillRect(-W, -H * 2, W * 2, H * 4); b.globalCompositeOperation = "destination-out"; ink(b, it.cut, it.broad, h); const rim = soften(hole, 3);
        const lay = (z, pic) => { z.save(); z.setTransform(1, 0, 0, 1, 0, 0); z.drawImage(pic, 0, 0, z.canvas.width, z.canvas.height); z.restore(); };
        const make = (paint, side) => { const [f, y] = sheet(sharp), [c, z] = sheet(sharp); y.drawImage(mask, -wide / 2 - pad, -h / 2 - pad, wide + pad * 2, h + pad * 2 + deep); y.globalCompositeOperation = "source-atop"; paint(y); for (let k = 3; k > 0; k--) { z.fillStyle = blend(side[0], side[1], k / 3); z.save(); z.translate(0, (deep * k) / 3); ink(z, it.cut, it.broad, h); z.restore(); } lay(z, f); return c; };
        const hot = make((y) => { const f = y.createLinearGradient(0, -h / 2, 0, h / 2); [[0, "#ff7a16"], [0.4, "#ffa02c"], [0.66, "#ffc65a"], [1, "#ff8c1c"]].forEach(([p, c]) => f.addColorStop(p, c)); y.fillStyle = f; y.fillRect(-W, -H, W * 2, H * 2); y.globalAlpha = 0.85; lay(y, rim[2]); y.globalAlpha = 1; }, ["#ff8a1e", "#e2410a"]);
        const fresh = make((y) => { const f = y.createLinearGradient(0, -h / 2, 0, h / 2); [[0, "#ffc64a"], [0.3, "#fff0b8"], [0.6, "#fffef4"], [1, "#ffdf7a"]].forEach(([p, c]) => f.addColorStop(p, c)); y.fillStyle = f; y.fillRect(-W, -H, W * 2, H * 2); y.globalAlpha = 0.6; lay(y, rim[1]); y.globalAlpha = 1; }, ["#ffb030", "#ff6a10"]);
        const cold = make((y) => { const f = y.createLinearGradient(0, -h / 2, 0, h / 2); [[0, "#e8380a"], [0.6, "#ff6a14"], [1, "#ff9a30"]].forEach(([p, c]) => f.addColorStop(p, c)); y.fillStyle = f; y.fillRect(-W, -H, W * 2, H * 2); const big = m * 0.95; for (let x = -wide / 2 - pad; x < wide / 2; x += big) for (let q = -h / 2; q < h / 2; q += big * 0.625) y.drawImage(crust(), x, q, big + 1, big * 0.625 + 1); y.globalAlpha = 0.95; lay(y, rim[3]); lay(y, rim[1]); y.globalAlpha = 1; }, ["#a02407", "#3a0a05"]);
        // The light it throws on the smoke, over the whole room. It's too soft to need more than a tiny picture.
        const tiny = 1 / 20, room = board(W * 1.2 * tiny, H * 1.2 * tiny), y = room.getContext("2d"), under = y.createRadialGradient(room.width / 2, room.height, 0, room.width / 2, room.height, room.width * 0.7); [[0, "#8a2606"], [0.4, "#3d0f05"], [0.75, "#170504"], [1, "#090304"]].forEach(([p, c]) => under.addColorStop(p, c)); y.fillStyle = under; y.fillRect(0, 0, room.width, room.height);
        const spill = board(room.width, room.height), q = spill.getContext("2d"); q.drawImage(hot, (W * 0.6 - wide / 2 - pad) * tiny, (H * 0.1 + it.foot - h - pad) * tiny, (wide + pad * 2) * tiny, (h + pad * 2 + deep) * tiny); q.globalCompositeOperation = "source-in"; q.fillStyle = "#ff5208"; q.fillRect(0, 0, spill.width, spill.height); y.globalCompositeOperation = "lighter"; // It goes up in shafts as tall as the room, each as wide as the letter that throws it.
        const shaft = board(room.width, room.height), l = shaft.getContext("2d"), foot = (H * 0.1 + it.foot) * tiny, high = (h + pad * 2) * tiny; for (const [a, up] of [[0.5, 1.6], [0.4, 2.6], [0.3, 4]]) { l.globalAlpha = a; l.drawImage(spill, 0, foot - high, room.width, high, 0, foot - high * up, room.width, high * up); } const fade = l.createLinearGradient(0, 0, 0, foot); fade.addColorStop(0, "rgba(0,0,0,.12)"); fade.addColorStop(1, "rgba(0,0,0,.75)"); l.globalCompositeOperation = "destination-in"; l.globalAlpha = 1; l.fillStyle = fade; l.fillRect(0, 0, room.width, room.height); y.globalCompositeOperation = "lighter"; y.drawImage(shaft, 0, 0);
        for (const [n, a] of [[1, 0.65], [2, 0.6]]) { y.globalAlpha = a; y.drawImage(soften(spill, n)[n], 0, 0, room.width, room.height); }
        const smoke = board(W * 0.6, H * 0.6), s1 = smoke.getContext("2d"); s1.imageSmoothingQuality = "high"; s1.drawImage(room, 0, 0, smoke.width, smoke.height);
        const bar = board(W, slab * 1.4), z = bar.getContext("2d"); z.drawImage(cold, 0, 0, bar.width, bar.height); it.bar = bar;
        return { fresh, hot, cold, room: smoke, w: wide + pad * 2, h: h + pad * 2 + deep };
      });
      const white = glow("#ffe2a0"), motes = Array.from({ length: 60 }, () => ({ x: roll(), v: 0.12 + roll() * 0.3, p: roll(), s: 0.5 + roll() * 1.8, w: roll() * TAU }));
      /** Where a word's metal is, how wide and high, and how hot. */
      const shape = (it, t, last) => {
        const u = t - it.t, v = t - it.next; if (u < -DROP) return null;
        if (u < 0) { const p = clamp(1 + u / DROP) ** 2.2; return { w: 0.82, h: it.h * lerp(1.3, 1.1, p), y: lerp(-it.h * 0.9, it.foot, p), hot: 1 }; }
        const blow = Math.exp(-u / 0.11) * Math.cos(u * 25), long = it.held ? out(clamp(u / it.held)) : 0, h = Math.min(it.most, it.h * (it.held ? 0.78 + 0.34 * long + 0.012 * Math.sin(t * 14) * long : 1)) * (1 - 0.2 * blow) * (1 + 0.012 * Math.sin(t * 2.3 + it.shift)), w = 1 + 0.1 * blow;
        const cool = Math.exp(-Math.max(0, u - 0.12) / 0.42), hot = it.held && t < it.t + it.held + 0.2 ? Math.max(cool, 0.72 + 0.1 * Math.sin(t * 9)) : cool;
        if (v < 0 || last) return { w, h, y: it.foot, hot };
        // Flattened: straight down to a bar, with one bounce.
        const s = spring(v + 0.012, 24, 0.08); return { w: lerp(w, it.wideAs * 1.04, clamp(s, 0, 1.06)), h: Math.max(slab * 0.6, lerp(h, slab, s)), y: it.foot, hot: Math.exp(-v / 0.3) * 0.9, flat: v };
      };
      return (g, t) => {
        const i = nowAt(items, t, 0), it = items[i], u = t - it.t, held = it.held && u < it.held, lit = u >= 0 ? 0.36 + 0.4 * Math.exp(-u / 0.5) + (held ? 0.2 : 0) + 0.04 * Math.sin(t * 11) : 0; if (u > 0.3 && items[i + 1]) struck(i + 1);
        flood(g, W, H, "#080304"); g.translate(0, m * 0.016 * (u > 0 ? Math.exp(-u / 0.08) * Math.cos(u * 44) : 0)); if (u >= 0) { g.globalAlpha = clamp(lit); g.imageSmoothingEnabled = false; g.drawImage(struck(i).room, -W * 0.1, -H * 0.1, W * 1.2, H * 1.2); g.imageSmoothingEnabled = true; g.globalAlpha = 1; }
        env.encore?.(g, "mist", "#080304");
        for (const d of motes) { const p = (d.p + t * d.v * 0.7) % 1, x = W * (d.x + 0.03 * Math.sin(t * 1.7 + d.w)), y = H * (1.05 - p * 1.15); g.globalAlpha = clamp(Math.sin(p * Math.PI) * (0.55 + 0.45 * Math.sin(t * 9 + d.w))); g.fillStyle = "#ff8a2a"; const s = m * 0.0034 * d.s; g.fillRect(x, y, s, s * 1.9); } g.globalAlpha = 1;
        items.forEach((x, k) => {
          const s = shape(x, t, k === n - 1); if (!s) return; const cx = W / 2 + (s.flat ? x.off * clamp(s.flat / 0.1) : 0);
          if (s.flat > 0.24) { if (!x.bar) struck(k); // after a jump nobody saw it being struck
            // set hard: from here on a small picture will do
            let jump = 0; for (const o of items) if (o.t > x.next + 0.05 && t > o.t) jump = Math.exp(-(t - o.t) / 0.25); const w = s.w * wide; g.save(); g.translate(cx, s.y - s.h + slab * 0.06 * jump); g.drawImage(x.bar, -w / 2, 0, w, s.h * 1.02); const heat = clamp(s.hot + 0.3 * jump); if (heat > 0.04) { g.globalCompositeOperation = "lighter"; g.globalAlpha = heat; g.drawImage(x.bar, -w / 2, 0, w, s.h * 1.02); } g.restore(); return;
          }
          const p = struck(k), sx = s.w, sy = s.h / x.h; g.save(); g.translate(cx, s.y); g.scale(sx, sy); const y = -x.h - pad;
          // Dull to orange, then orange to white: never more than two pictures at once.
          const half = 0.45, up = s.hot > half, blendIn = up ? (s.hot - half) / (1 - half) : s.hot / half; if (blendIn < 0.98) g.drawImage(up ? p.hot : p.cold, -p.w / 2, y, p.w, p.h); if (blendIn > 0.02) { g.globalAlpha = blendIn; g.drawImage(up ? p.fresh : p.hot, -p.w / 2, y, p.w, p.h); } g.restore();
        });
        // The blow itself: a line of light where the two met, and what flies off.
        g.globalCompositeOperation = "lighter";
        for (let k = Math.max(0, i - 1); k <= i; k++) {
          const x = items[k], v = t - x.t, at = x.foot; if (v < 0 || v > 1.1) continue; if (v < 0.24) { const f = 1 - v / 0.24; g.globalAlpha = f; g.drawImage(white, W / 2 - W * 0.9, at - m * 0.1 * f, W * 1.8, m * 0.2 * f); g.globalAlpha = 1; }
          g.lineCap = "round"; for (const [from, to, col] of [[0, 0.33, "#fff3c4"], [0.33, 0.66, "#ffb03a"], [0.66, 1.01, "#d8480c"]]) { g.strokeStyle = col; g.beginPath(); for (const s of x.sparks) { const w = v - s.late, p = w / s.life; if (w < 0 || p < from || p >= to) continue; const d = (w1) => { const e = (1 - Math.exp(-w1 * 2.6)) / 2.6; return [W / 2 + s.x * wide * 0.5 + s.vx * e, at + s.vy * e + m * 1.5 * w1 * w1]; }, [ax, ay] = d(w), [bx, by] = d(Math.max(0, w - 0.035)); g.moveTo(ax, ay); g.lineTo(bx, by); } g.lineWidth = m * 0.0048 * (1.25 - from); g.stroke(); }
        }
        over(g);
      };
    }
    return { own: { forge: 9 }, scenes: { forge } };
  });

  /* ---------- Punk: photocopy ---------- */
  Show.enrich("punk", ({ clamp, lerp, inOut, dice, setType, cover, gather, bites, face, vivid, rgb, spring, over, flood, board, settle, screen, joltAt }) => {
    let grain = null;
    // Where toner didn't take, and where it went when it shouldn't have.
    function dust() {
      if (grain) return grain;
      const c = board(1000, 640), z = c.getContext("2d"), r = dice(77); z.fillStyle = "#000";
      for (let i = 0; i < 5200; i++) { const d = 0.5 + r() ** 9 * 3.4; z.globalAlpha = 0.5 + r() * 0.5; z.fillRect(r() * 1000, r() * 640, d * 1.4, d * 1.4); }
      z.globalAlpha = 1; for (let i = 0; i < 9; i++) { const x = r() * 1000; for (let y = 0; y < 640; y += 9) if (r() < 0.7) z.fillRect(x + r(), y, 0.6 + r(), 10); }
      for (let i = 0; i < 9; i++) { const x = r() * 1000, y = r() * 640, s = 30 + r() * 80; for (let k = 0; k < 260; k++) { const a = r() * 6.3, d = s * r() ** 0.7; z.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, 1.5, 1.5); } }
      return (grain = c);
    }
    // Somebody drags the word across the glass while the lamp is passing, so it comes out stretched to the height of the page.
    function photocopy(env, sung) {
      const { roll, way } = env, words = plain(sung), sets = gather(words, bites(words, 9), 0.32), long = Math.max(...sets.map((b) => b.reduce((n, w) => n + w.text.length * (w.tuck ? 0.5 : 1), 0))), turn = env.H > env.W && long > 5 ? (roll() < 0.5 ? 1 : -1) : 0, W = turn ? env.H : env.W, H = turn ? env.W : env.H, tall = H > W, m = Math.min(W, H), fluo = loudest(vivid, rgb, way.a, 125), toner = "#0c0a0d", white = "#f7f5ef", first = Math.floor(roll() * 3), k = Math.min(1.5, screen.dpr || 1);
      // One ink, three papers.
      const papers = [[fluo, toner], [toner, fluo], [white, toner]];
      const items = sets.map((b, i) => { const [bg, fg] = papers[(first + i) % 3]; return { t: b[0].start, type: setType(b, face(env, i), roll() < 0.85), bg, fg, side: roll.sign(), low: 0.3 + roll() * 0.42, slip: roll() * 9, until: sets[i + 1] ? sets[i + 1][0].start : 1e9, rag: Array.from({ length: 40 }, () => roll()) }; });
      const pw = Math.ceil(W * 1.16 * k), ph = Math.ceil((tall ? H * 0.7 : H * 0.8) * k), page = board(pw, H * k), z = page.getContext("2d"); z.imageSmoothingEnabled = false;
      // The original, dirt and all. It's as wide as the page, so that copying it across is only a matter of lines.
      const original = shelf(3, (i) => {
        const it = items[i], c = board(pw, ph), y = c.getContext("2d"), t = board(pw, ph), x = t.getContext("2d"), f = cover(it.type, W * (tall ? 0.84 : 0.9) * k, ph * 0.97), big = Math.max(pw, ph / 0.64); x.translate(pw / 2, ph / 2); x.fillStyle = it.fg; ink(x, f.cut, f.w, f.h); x.globalCompositeOperation = "destination-out"; x.scale(i % 2 ? 1 : -1, 1); x.drawImage(dust(), -pw / 2, -ph / 2, big, big * 0.64);
        y.fillStyle = it.fg; y.fillRect(0, 0, pw, ph); y.globalCompositeOperation = "destination-in"; y.globalAlpha = 0.5; y.drawImage(dust(), 0, 0, big, big * 0.64); y.globalAlpha = 1;
        // With moving light on the glass, cache only the toner. The paper is exposed afresh on each pass.
        if (!env.encore) { y.globalCompositeOperation = "destination-over"; y.fillStyle = it.bg; y.fillRect(0, 0, pw, ph); }
        over(y); y.drawImage(t, 0, 0);
        const edge = Math.round(W * 0.075 * k); y.fillStyle = it.bg === toner ? fluo : toner; y.beginPath(); const left = it.side > 0, at = (v) => (left ? v : pw - v); y.moveTo(at(0), 0); it.rag.forEach((v, q) => y.lineTo(at(edge + W * k * (0.018 * v + 0.014 * Math.sin(q * 0.5 + it.slip))), (q / 39) * ph)); y.lineTo(at(0), ph); y.fill(); return settle(c);
      });
      const rows = Math.ceil((H * k) / 3), rate = new Float32Array(rows), high = (H * k) / rows;
      /** One page, copied line by line. `up` is how far it has been fed in. */
      const copy = (g, i, t, y0, from, to) => {
        const it = items[i], pic = original(i), u = t - it.t, held = Math.max(0, Math.min(it.until, it.type.end) - it.t), drawn = held > 0.7 ? clamp(u / held) : 0, jolt = joltAt(it.type.words, t);
        // The lamp drags one edge of the word along. Only once it has been heard does the drag run on into the middle of it.
        const loose = inOut((u - Math.max(0.34, (it.type.end - it.t) * 0.85)) / 0.5), rim = it.low < 0.5 ? 0.1 : 0.9;
        // How much of the original goes by on each line of the copy: none at all where it was dragged along with the lamp.
        const formed = u < 0 ? 0 : clamp(spring(u + 0.045, 21, 0.09), 0, 1.15), wide = 0.05 + 0.01 * Math.sin(t * 2.3 + it.slip) + 0.03 * drawn + 0.1 * loose, at = lerp(rim + (rim < 0.5 ? 1 : -1) * (0.05 * drawn + 0.015 * Math.sin(t * 1.7 + it.slip)), it.low, loose);
        let sum = 0; for (let y = 0; y < rows; y++) { const d = Math.abs(y / rows - at) / wide, drag = d < 1 ? 1 : Math.exp(-((d - 1) ** 2) * 9), r = Math.max(0, lerp(Math.abs(y / rows - at) < 0.05 ? 1 : 0.004, 1 - 0.996 * drag, formed)); rate[y] = r; sum += r; }
        const sc = pic.height / sum, shove = m * k * (0.03 + 0.05 * jolt + 0.06 * loose + 0.02 * Math.sin(t * 1.3 + it.slip)) * it.side, x0 = 0; over(z); let s = 0;
        if (env.encore) { z.fillStyle = it.bg; z.fillRect(0, 0, pw, page.height); env.encore(z, "paper", it.bg); }
        for (let y = 0; y < rows; y++) { const take = rate[y] * sc, d = (y / rows - at) / (wide * 0.8), dx = Math.round(x0 + shove * Math.tanh(d * 1.6)), sy = Math.min(pic.height - 1, s); if (y * high >= from - 4 && y * high <= to + 4) { z.drawImage(pic, 0, Math.floor(sy), pw, Math.max(1, Math.min(Math.round(take), pic.height - Math.floor(sy))), dx, Math.floor(y * high), pw, Math.ceil(high) + 1); if (dx) { z.fillStyle = (dx > 0) === (it.side > 0) ? (it.bg === toner ? fluo : toner) : it.bg; z.fillRect(dx > 0 ? 0 : pw + dx, Math.floor(y * high), Math.abs(dx), Math.ceil(high) + 1); } } s += take; }
        g.drawImage(page, 0, from, pw, Math.max(1, to - from), -W * 0.08, y0 + from / k, W * 1.16, (to - from) / k);
        // The lamp goes down the page once, and starts again if the note is still going.
        const round = held > 0.9 ? (Math.max(0, u) / 0.8) % 1 : clamp(u / 0.7), ly = y0 + H * (round * 1.3 - 0.12); if (u > 0 && round < 1) { const f = g.createLinearGradient(0, ly - H * 0.13, 0, ly); const c = it.bg === toner ? rgb(fluo).join() : "255,255,255"; f.addColorStop(0, `rgba(${c},0)`); f.addColorStop(1, `rgba(${c},.6)`); g.fillStyle = f; g.fillRect(-W * 0.1, ly - H * 0.13, W * 1.2, H * 0.13); g.fillStyle = "#ffffff"; g.fillRect(-W * 0.1, ly, W * 1.2, H * 0.006); }
      };
      return (g, t) => {
        const i = nowAt(items, t, 0.14), it = items[i], u = t - it.t, up = clamp(1 + u / 0.14) ** 1.8, full = Math.ceil(H * k); if (u > 0.05 && items[i + 1]) original(i + 1);
        flood(g, env.W, env.H, it.bg); if (turn) { g.translate(env.W / 2, env.H / 2); g.rotate((turn * Math.PI) / 2); g.translate(-W / 2, -H / 2); } if (i && up < 1) { copy(g, i - 1, t, -H * up, full * up, full); }
        copy(g, i, t, i ? H * (1 - up) : 0, 0, full); if (i && up < 1) { g.fillStyle = toner; g.fillRect(-W * 0.1, H * (1 - up) - m * 0.014, W * 1.2, m * 0.028); }
      };
    }
    return { own: { photocopy: 9 }, scenes: { photocopy } };
  });

  /* ---------- Electronic: raster ---------- */
  Show.enrich("neon", ({ clamp, lerp, inOut, setType, cover, draw, gather, bites, blend, rgb, vivid, legible, over, flood, board, spring }) => {
    // Lettering made of nothing but upright bars. They never leave: they slide, split and join until they spell the next word.
    function raster(env, sung) {
      const { W, H, roll, way } = env, words = plain(sung), sets = gather(words, bites(words, 10), 0.3), long = Math.max(...sets.map((b) => b.reduce((n, w) => n + (w.tuck ? 0.5 : 1) * w.text.length + 0.3, 0))), turn = H > W && long > 5.6 ? (roll() < 0.5 ? 1 : -1) : 0, w = turn ? H : W, h = turn ? W : H, m = Math.min(W, H);
      const cols = Math.round(clamp(long * 22, 104, 216)), wide = w * 0.91, bold = 13, high = turn ? h * 0.86 : H > W ? Math.min(h * 0.78, w * 1.35) : h * 0.84, pitch = wide / cols, ruler = board(cols * 5, 420).getContext("2d", { willReadFrequently: true }), black = "#050507", hot = legible(blend(way.hero, "#ffffff", 0.35), black, "#ffffff", 0.62), spot = vivid(way.a, 145, 0.74, 0.2), out = Math.ceil((w * 0.62) / pitch);
      /** For every bar, where the word covers it: tops and bottoms from -0.5 to 0.5. */
      const read = (b) => { const type = setType(b, "unica", true), f = cover(type, cols * 5, 418); ruler.setTransform(1, 0, 0, 1, 0, 0); ruler.clearRect(0, 0, cols * 5, 420); ruler.save(); ruler.translate(cols * 2.5, 210); ruler.fillStyle = "#000"; ink(ruler, f.cut, f.w * 0.985, f.h * 0.97); ruler.strokeStyle = "#000"; ink(ruler, f.cut, f.w * 0.985, f.h * 0.97, bold); ruler.restore(); const d = ruler.getImageData(0, 0, cols * 5, 420).data; return Array.from({ length: cols }, (_, c) => { const runs = []; let on = -1; for (let y = 0; y <= 420; y++) { let v = 0; if (y < 420) for (const x of [1, 2, 3]) v += d[(y * cols * 5 + c * 5 + x) * 4 + 3] > 120 ? 1 : 0; if (v > 1 && on < 0) on = y; else if (v <= 1 && on >= 0) { if (y - on > 7) runs.push([on / 420 - 0.5, y / 420 - 0.5]); on = -1; } } return runs; }); };
      const none = Array.from({ length: cols }, () => []), items = sets.map((b, i) => ({ t: b[0].start, end: b[b.length - 1].end, held: Math.max(...b.map((x) => x.end - x.start)), dir: i % 2 ? -1 : 1, bars: read(b), centre: roll() })), GO = 0.17;
      // Pairs up the bars of two words, so that every one has somewhere to go. Spare ones shrink to a point, or grow from one.
      const pair = (A, B) => A.map((a, c) => { const b = B[c], n = Math.max(a.length, b.length, 1), list = []; for (let k = 0; k < n; k++) { const p = a[Math.min(k, a.length - 1)], q = b[Math.min(k, b.length - 1)], spare = (r, o) => { const mid = r ? (r[0] + r[1]) / 2 : o ? (o[0] + o[1]) / 2 : 0; return [mid, mid]; }; list.push([k < a.length ? p : spare(p, q), k < b.length ? q : spare(q, p)]); } return list; });
      items.forEach((it, i) => (it.pairs = pair(i ? items[i - 1].bars : none, it.bars)));
      return (g, t, age) => {
        flood(g, W, H, black); env.encore?.(g, "mist", black);
        g.translate(W / 2, H / 2); if (turn) g.rotate((turn * Math.PI) / 2);
        const i = nowAt(items, t, GO), it = items[i], u = t - it.t, x0 = -wide / 2, hum = it.held > 0.7 ? clamp(u / 0.3) * clamp((it.end - t) / 0.2) : 0, ring = u > 0 ? Math.exp(-u / 0.14) * Math.cos(u * 21) : 0, zoom = 1 + 0.035 * clamp(u / 1.2); g.scale(zoom, zoom);
        // The scan: one block of columns that's always travelling, and turns whatever it's over to the other ink.
        const beat = items.reduce((s, x, k) => s + (t > x.t - 0.05 ? spring(t - x.t + 0.05, 12, 0.16) * (k % 2 ? 0.37 : 0.61) : 0), 0), head = (((beat + age * 0.11 + env.phase) % 1.24) - 0.12) * cols, span = cols * 0.085;
        // Hairlines from edge to edge: the grid itself.
        g.fillStyle = blend(black, hot, 0.17); for (let c = -out + Math.floor(cols / 2); c < out + cols / 2; c++) g.fillRect(x0 + (c + 0.5) * pitch - 0.5, -h, 1, h * 2);
        const plain = new Path2D(), lit = new Path2D(), faint = new Path2D();
        for (let c = 0; c < cols; c++) {
          const e = it.dir > 0 ? c / cols : 1 - c / cols, p = inOut(clamp((u + GO - e * 0.055) / (GO - 0.03))), amp = 0.5 + 0.5 * Math.sin(c * 0.33 + it.centre * 9), wave = Math.sin(c * 0.16 - t * 4.2 * it.dir) * 0.5 + 0.5, near = Math.abs(c - head) < span, edge = Math.abs(c / cols - 0.5) * 2, thick = pitch * (near ? 0.98 : lerp(lerp(0.9, 0.62, edge ** 3) + 0.08 * wave, 0.98, clamp(ring * 1.3))), x = x0 + (c + 0.5) * pitch - thick / 2;
          // It lands with a bounce, every bar by its own amount, and a held note keeps pulling them up and down the frame.
          const push = 1 + 0.13 * ring * (0.4 + amp), pull = hum * (0.1 + 0.26 * Math.max(0, Math.sin(c * 0.21 - t * 5.2)) ** 2); let topmost = 1, lowest = -1;
          for (const [a, b] of it.pairs[c]) { topmost = Math.min(topmost, a[0], b[0]); lowest = Math.max(lowest, a[1], b[1]); }
          for (const [a, b] of it.pairs[c]) { let y0 = lerp(a[0], b[0], p) * high * push, y1 = lerp(a[1], b[1], p) * high * push; if (y1 - y0 < 1.5) continue; if (hum) { if (b[0] === topmost) y0 -= pull * h; if (b[1] === lowest) y1 += pull * h; } (near ? lit : plain).rect(x, y0, thick, y1 - y0); }
          if (near) faint.rect(x + thick * 0.36, -h * 0.8, thick * 0.28, h * 1.6);
        }
        g.fillStyle = blend(black, spot, 0.6); g.fill(faint); g.fillStyle = hot; g.fill(plain); g.fillStyle = spot; g.fill(lit);
        // A row of ticks at the very top and bottom, counting along.
        const tick = Math.floor(clamp(head / cols) * cols); g.fillStyle = hot; for (let c = 0; c < cols; c += 1) { const l = c % 8 ? 0.008 : 0.02, on = c <= tick; g.globalAlpha = on ? 0.95 : 0.3; for (const s of [-1, 1]) g.fillRect(x0 + (c + 0.5) * pitch - pitch * 0.2, s * h * 0.478 - (s < 0 ? 0 : m * l), pitch * 0.4, m * l); } g.globalAlpha = 1; over(g);
      };
    }
    void rgb; return { needs: ["unica"], own: { raster: 9 }, scenes: { raster } };
  });

  /* ---------- Hyperpop: stickers ---------- */
  Show.enrich("hyper", ({ clamp, lerp, setType, fit, gather, bites, face, blend, rgb, vivid, spring, sway, over, flood, board, settle, screen, TAU, leaves }) => {
    const thin = (hex, a) => { const [r, q, b] = rgb(hex); return `rgba(${r},${q},${b},${a})`; };
    const star = (g, x, y, r, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); for (let k = 0; k < 4; k++) { const q = (k * TAU) / 4; g.lineTo(Math.cos(q) * r, Math.sin(q) * r); g.quadraticCurveTo(0, 0, Math.cos(q + TAU / 4) * r, Math.sin(q + TAU / 4) * r); } g.fill(); g.restore(); };
    // Every word is a fat shiny sticker that gets slapped on, dragging copies of itself behind it, until there's no screen left.
    function stickers(env, words, { shot }) {
      const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, tall ? 8 : 9), 0.28), pink = vivid(way.a, 350, 0.72, 0.23), blue = vivid(way.b, 235, 0.74, 0.17), other = vivid(blend(pink, blue, 0.5), 300, 0.8, 0.16), dark = blend(blend(way.a, "#120018", 0.7), "#000000", 0.35), end = leaves(shot, words), pad = m * 0.075, sharp = Math.min(1.5, screen.dpr || 1), FLY = 0.16;
      // Chrome, jelly, oil on water, and jelly again.
      const COATS = [[[0, "#ffffff"], [0.2, blend(blue, "#ffffff", 0.55)], [0.44, blend(blue, dark, 0.25)], [0.5, dark], [0.56, pink], [0.76, blend(pink, "#ffffff", 0.75)], [0.88, "#ffffff"], [1, blue]], [[0, blend(pink, "#ffffff", 0.45)], [0.45, pink], [1, blend(pink, dark, 0.3)]], [[0, "#fff7b0"], [0.3, pink], [0.55, other], [0.8, blue], [1, "#d8fff0"]], [[0, blend(blue, "#ffffff", 0.5)], [0.5, blue], [1, blend(blue, dark, 0.35)]]];
      const items = sets.map((b, i) => { const type = setType(b, ["bagel", face(env, i), "bagel"][i % 3], roll() < 0.5), f = slim(type, fit(type, W * (tall ? 0.84 : 0.77), H * (tall ? 0.42 : 0.66), tall ? 2.8 : 2), W), next = sets[i + 1] ? sets[i + 1][0].start : end; return { type, t: type.start, end: Math.min(type.end, next), f, coat: (i + env.lean) % 4, turn: (i % 2 ? 1 : -1) * (0.03 + roll() * 0.07), from: env.phase + i * 2.4, bend: roll.sign(), side: roll.sign() }; });
      const made = shelf(3, (i) => {
        const it = items[i], { cut, w, h } = it.f, sheet = (s) => { const c = board((w + pad * 2) * s, (h + pad * 2) * s), z = c.getContext("2d"); z.scale(s, s); z.translate(w / 2 + pad, h / 2 + pad); return [c, z]; }, lay = (z, pic) => { z.save(); z.setTransform(1, 0, 0, 1, 0, 0); z.drawImage(pic, 0, 0, z.canvas.width, z.canvas.height); z.restore(); };
        // The shiny face, worked on by itself so the light stays inside the letters.
        const [front, z] = sheet(sharp); z.fillStyle = "#fff"; ink(z, cut, w, h); z.globalCompositeOperation = "source-atop"; const coat = z.createLinearGradient(0, -h / 2, h * 0.16, h / 2); COATS[it.coat].forEach(([p, c]) => coat.addColorStop(p, c)); z.fillStyle = coat; z.fillRect(-w, -h, w * 2, h * 2);
        const rim = (dx, dy, c) => { const [r, y] = sheet(sharp); y.fillStyle = c; ink(y, cut, w, h); y.globalCompositeOperation = "destination-out"; y.fillStyle = "#000"; y.translate(dx, dy); ink(y, cut, w, h); lay(z, r); }; rim(-m * 0.012, -m * 0.017, thin(dark, 0.42)); rim(m * 0.009, m * 0.014, "rgba(255,255,255,.95)");
        // A lozenge of reflected window near the top of every letter.
        z.fillStyle = "rgba(255,255,255,.82)"; for (const p of cut.parts) { const cs = [...p.s], one = p.w / cs.length; cs.forEach((c, q) => { if (!c.trim()) return; const x = ((p.x + one * (q + 0.42) + cut.l) / cut.w - 0.5) * w, wide = (one / cut.w) * w; z.save(); z.translate(x - wide * 0.06, -h * 0.3); z.rotate(-0.35); z.beginPath(); z.ellipse(0, 0, Math.min(wide * 0.17, h * 0.12), Math.min(h * 0.036, wide * 0.09), 0, 0, TAU); z.fill(); z.restore(); }); }
        const [c, y] = sheet(sharp); for (const [thick, col] of [[0.122, thin(dark, 0.32)], [0.108, "#ffffff"], [0.038, dark]]) { y.strokeStyle = col; ink(y, cut, w, h, m * thick); } lay(y, front);
        const [s, q] = sheet(0.5); q.imageSmoothingQuality = "high"; lay(q, c); return { big: settle(c), small: settle(s), w: w + pad * 2, h: h + pad * 2 };
      });
      // Where the copies end up: spread so evenly that nowhere is left out for long.
      const spots = []; let n = 0; const each = Math.ceil(clamp(36 / items.length, 8, 12));
      items.forEach((it, i) => { it.spots = []; for (let c = 0; c < each; c++, n++) { const x = (0.5 + n * 0.7549 + env.phase) % 1, y = (0.5 + n * 0.5698) % 1, s = { i, t: it.t + 0.02 + c * 0.024, x: W * (x * 1.12 - 0.06), y: H * (y * 1.12 - 0.06), s: (tall ? 0.46 : 0.32) + 0.26 * speck(n), turn: (speck(n + 50) - 0.5) * 1.1, p: speck(n + 90) * TAU }; it.spots.push(s); spots.push(s); } });
      const put = (g, pic, img, x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.drawImage(img, -pic.w / 2, -pic.h / 2, pic.w, pic.h); g.restore(); };
      const cell = m * 0.16, bed = blend(blue, "#ffffff", 0.35), dots = blend(pink, "#ffffff", 0.35), M = m * 0.08;
      // Everything stuck on before this word, as one sheet, a shade darker each time so the new ones stand out.
      const under = shelf(2, (n) => {
        const c = board(W + M * 2, H + M * 2), z = c.getContext("2d"), i = n >> 1; z.translate(M, M);
        if (!n) {
          if (!env.encore) { z.fillStyle = bed; z.fillRect(-M, -M, W * 2, H * 2); }
          z.fillStyle = dots; for (let y = -2; y * cell < H * 1.2; y++) for (let x = -2; x * cell < W * 1.2; x++) if ((x + y) & 1) z.fillRect(x * cell, y * cell, cell, cell); return c;
        }
        z.drawImage(under(n - 1), -M, -M); if (n & 1) { const pic = made(i); for (const s of items[i].spots) put(z, pic, pic.small, s.x, s.y, s.s, s.turn); return c; }
        const pic = made(i - 1); put(z, pic, pic.small, W / 2, H / 2, 0.98, items[i - 1].turn); z.fillStyle = thin(dark, 0.17); z.fillRect(-M, -M, W * 2, H * 2); return c;
      });
      const wander = (it, t) => { const u = t - it.t, long = it.end - it.t > 0.6 ? clamp((u - 0.25) / 0.4) : 0; return [W / 2 + long * W * (tall ? 0.05 : 0.08) * Math.sin(u * 4.2) * it.side, H / 2 + long * H * (tall ? 0.24 : 0.14) * Math.sin(u * 2.7 + 0.2) * it.bend]; };
      return (g, t) => {
        const i = nowAt(items, t, FLY), it = items[i], u = t - it.t, wag = sway(words, t), pic = made(i), slow = 1 + 0.03 * clamp(u / 1.5) + 0.01 * Math.sin(t * 1.3); if (u > 0.62 && items[i + 1]) made(i + 1); const set = u > 0.6;
        flood(g, W, H, bed); env.encore?.(g, "hall", bed);
        g.save();
        // The accumulated copies let light through even after the gaps fill up.
        if (env.encore) g.globalAlpha = .73;
        g.translate(W / 2, H / 2); g.rotate(0.006 * Math.sin(t * 1.1) + 0.008 * wag); g.scale(slow, slow); g.drawImage(under(i * 2 + (set ? 1 : 0)), -W / 2 - M, -H / 2 - M); g.restore();
        if (!set) { const loose = 1 - clamp(u / 0.58); for (const c of it.spots) if (t > c.t) put(g, pic, pic.small, W / 2 + (c.x - W / 2) * slow, H / 2 + (c.y - H / 2) * slow, c.s * slow * lerp(1, spring(t - c.t, 19, 0.12), clamp(loose * 3)), c.turn + loose * (0.1 * Math.sin(t * 6 + c.p) + 0.12 * wag * (c.p > 3 ? 1 : -1))); }
        // The one being sung comes in off the edge with its own ghosts strung out behind it.
        const sx = Math.cos(it.from) * W * 0.95, sy = Math.sin(it.from) * H * 0.95, fly = (v) => { const p = clamp(1 + v / FLY) ** 2; return [lerp(sx, 0, p) + Math.sin(p * Math.PI) * m * 0.12 * it.bend, lerp(sy, 0, p), lerp(0.62, 1, p), it.turn + (1 - p) * 0.7 * it.side]; };
        const tail = clamp(1 - (u - 0.02) / 0.3); if (tail > 0) for (let q = 4; q > 0; q--) { const [x, y, s, a] = fly(Math.min(u, 0) - q * 0.034 * tail ** 0.6); put(g, pic, pic.small, W / 2 + x, H / 2 + y, s, a); }
        // Dragged about for as long as the note lasts, it never lets go of where it's been.
        if (it.end - it.t > 0.6) for (let c = Math.max(3, Math.ceil((u - 0.95) / 0.17)); c * 0.17 < Math.min(u, it.end - it.t); c++) { const [x, y] = wander(it, it.t + c * 0.17); put(g, pic, pic.small, x, y, 1 - 0.05 * clamp(u - c * 0.17), it.turn + 0.05 * Math.sin(c * 0.5)); }
        const [x, y, s, a] = fly(Math.min(u, 0)), hit = u > 0 ? Math.exp(-u / 0.1) * Math.cos(u * 27) : 0, [px, py] = wander(it, t), live = u > 0 ? 1 + 0.018 * Math.sin(t * 3.1) : 1;
        g.save(); g.translate(px + x, py + y); g.rotate(a + 0.02 * Math.sin(t * 2.1) * clamp(u) + 0.035 * hit * it.side + (it.end - it.t > 0.6 ? 0.05 * Math.sin(u * 3) * clamp(u / 0.5) : 0)); g.scale(s * live * (1 + 0.13 * hit), s * live * (1 - 0.13 * hit)); g.drawImage(pic.big, -pic.w / 2, -pic.h / 2, pic.w, pic.h);
        // Sparkles where the light catches, never twice in the same place.
        g.fillStyle = "#ffffff"; if (u > 0) for (let q = 0; q < 5; q++) { const cyc = u * 1.5 + q * 0.37, c0 = Math.floor(cyc), v = cyc - c0, r = m * 0.075 * Math.sin(v * Math.PI) ** 2 * (0.5 + speck(q + c0 * 7)); star(g, (speck(q * 3 + c0 * 11 + i) - 0.5) * pic.w * 0.86, (speck(q * 5 + c0 * 13 + i) - 0.5) * pic.h * 0.7, r, v * 0.6); }
        g.restore(); over(g);
      };
    }
    return { needs: ["bagel"], own: { stickers: 10 }, scenes: { stickers } };
  });

  /* ---------- Retro: arcade ---------- */
  Show.enrich("retro", ({ clamp, lerp, out, setType, fit, gather, bites, face, blend, vivid, over, flood, board, settle, screen, joltAt, glow, lamp, TAU }) => {
    // A title sequence off an old optical printer: the shutter stays open while each word flies up at you, and its outline burns a trail of light all the way back.
    function arcade(env, sung) {
      const words = plain(sung), { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, 9), 0.36), hot = vivid(way.a, 350, 0.72, 0.24), cool = vivid(way.b, 230, 0.74, 0.17), sky = blend(vivid(way.b, 285, 0.24, 0.14), "#05020c", 0.45), top = blend(sky, "#000000", 0.6), sharp = Math.min(1.5, screen.dpr || 1), FLY = 0.2;
      const items = sets.map((b, i) => { const type = setType(b, face(env, i), roll() < 0.8), f = slim(type, fit(type, W * (tall ? 0.82 : 0.8), H * (tall ? 0.46 : 0.6), tall ? 3 : 1.7), W), below = (i + env.lean) % 2 ? -1 : 1; return { t: type.start, held: type.held, f, vx: W * (0.5 + (roll() - 0.5) * (tall ? 0.5 : 0.7)), vy: H * (0.5 + below * (tall ? 0.56 : 0.72)), y: H * (0.5 - below * (tall ? 0.16 : 0.13)), below, turn: (roll() - 0.5) * 0.06 }; });
      const pad = m * 0.07, made = shelf(3, (i) => {
        const { cut, w, h } = items[i].f, sheet = (s) => { const c = board((w + pad * 2) * s, (h + pad * 2) * s), z = c.getContext("2d"); z.scale(s, s); z.translate(w / 2 + pad, h / 2 + pad); return [c, z]; };
        // Outline inside outline, then airbrush: dark at the crown, white where the horizon would be.
        const [c, z] = sheet(sharp); for (const [thick, col] of [[0.1, hot], [0.082, top], [0.062, cool], [0.046, top], [0.022, "#ffffff"]]) { z.strokeStyle = col; ink(z, cut, w, h, m * thick); }
        const f = z.createLinearGradient(0, -cut.a, 0, cut.h - cut.a); [[0, blend(cool, top, 0.35)], [0.26, cool], [0.47, blend(cool, "#ffffff", 0.88)], [0.5, "#ffffff"], [0.525, blend(hot, top, 0.72)], [0.72, hot], [0.93, blend(hot, "#fff2c0", 0.7)], [1, "#fffbe6"]].forEach(([p, q]) => f.addColorStop(p, q)); z.fillStyle = f; ink(z, cut, w, h);
        const [l, y] = sheet(0.5); y.strokeStyle = "#ffffff"; ink(y, cut, w, h, m * 0.018); return { face: settle(c), line: settle(l), w: w + pad * 2, h: h + pad * 2 };
      });
      const q = tall ? 0.5 : 0.36, E = 0.07, A = board(W * (1 + E * 2) * q, H * (1 + E * 2) * q), B = board(A.width, A.height), lens = glow("#ffffff"), haze = glow(hot), haze2 = glow(cool), stars = Array.from({ length: 90 }, () => [roll() * TAU, roll(), 0.3 + roll() * 0.9]), back0 = board((W * (1 + E * 2)) / 8, (H * (1 + E * 2)) / 8), y0 = back0.getContext("2d");
      return (g, t) => {
        const i = nowAt(items, t, FLY), jolt = joltAt(words, t), now = items[i], u0 = t - now.t, aim = clamp((u0 + FLY) / 0.45), was = items[Math.max(0, i - 1)], ease = 1 - (1 - aim) ** 3, vx = lerp(was.vx, now.vx, ease) + W * 0.03 * Math.sin(t * 0.8), vy = lerp(was.vy, now.vy, ease) + H * 0.02 * Math.sin(t * 1.1); if (u0 > 0.05 && items[i + 1]) made(i + 1);
        // The haze is so soft that a tiny picture of it will do.
        y0.setTransform(1 / 8, 0, 0, 1 / 8, (W * E) / 8, (H * E) / 8); over(y0); const bg = y0.createLinearGradient(0, 0, 0, H), low = clamp(vy / H); bg.addColorStop(0, blend(top, hot, 0.5 * (1 - low))); bg.addColorStop(0.5, sky); bg.addColorStop(1, blend(top, hot, 0.5 * low)); y0.fillStyle = bg; y0.fillRect(-W, -H, W * 3, H * 3); y0.globalCompositeOperation = "screen"; lamp(y0, haze2, vx, vy, Math.max(W, H) * 1.5, 0.55 + 0.25 * jolt); lamp(y0, haze, vx, vy, Math.max(W, H) * 0.9, 0.7 + 0.3 * jolt);
        env.encore?.(y0, "wall", sky);
        const fronts = [];
        for (let j = Math.max(0, i - 1); j <= i; j++) {
          const it = items[j], u = t - it.t, v = items[j + 1] ? t - items[j + 1].t : -1, gone = clamp((v + FLY) / 0.26); if (u < -FLY || gone >= 1) continue;
          const come = clamp(1 + u / FLY) ** 2.6, hit = u > 0 ? Math.exp(-u / 0.12) * Math.cos(u * 23) : 0, long = it.held > 0.7 ? out(clamp(u / it.held)) : 0, s = lerp(0.02, 1, come) * (1 + 0.075 * hit + 0.045 * clamp(u / 1.6) + 0.08 * long) * (1 + 2.6 * gone ** 1.7), x = lerp(vx, W / 2, come), y = lerp(vy, it.y + 0.012 * H * Math.sin(t * 1.9), come), away = gone ** 1.7 * H * 0.75 * -it.below;
          // How far back the light reaches: right to the start while it flies, then it's drawn in, and held notes let it out again.
          const back = clamp(lerp(0.12, 0.6, out(clamp((u - 0.02) / 0.6))) - 0.3 * long + 0.05 * Math.sin(t * 2.4), 0.1, 0.8); fronts.push({ it, pic: made(j), s, x, y: y + away, a: it.turn * (1 - come * 0.5) + 0.01 * Math.sin(t * 1.4 + j), seen: 1 - gone ** 1.5, back, u });
        }
        // Drawn once, faintly, or it would all add up to white, then doubled six times over, each time shrunk towards where it came from: sixty-four exposures for the price of six.
        const f = fronts[fronts.length - 1]; let a = A.getContext("2d"), b = B.getContext("2d"); for (const c of [a, b]) { c.setTransform(1, 0, 0, 1, 0, 0); over(c); c.globalAlpha = 1; } a.clearRect(0, 0, A.width, A.height);
        if (f) {
          a.setTransform(q, 0, 0, q, W * E * q, H * E * q); a.translate(f.x, f.y); a.rotate(f.a); a.scale(f.s, f.s); a.globalAlpha = 0.16; a.drawImage(f.pic.line, -f.pic.w / 2, -f.pic.h / 2, f.pic.w, f.pic.h); a.globalAlpha = 1; a.setTransform(1, 0, 0, 1, 0, 0);
          const each = f.back ** (1 / 63), cx = (vx + W * E) * q, cy = (vy + H * E) * q; for (let n = 0; n < 6; n++) { const z = each ** (2 ** n); b.globalCompositeOperation = "copy"; b.drawImage(a.canvas, 0, 0); b.globalCompositeOperation = "lighter"; b.globalAlpha = 0.972 ** (2 ** n); b.drawImage(a.canvas, cx * (1 - z), cy * (1 - z), A.width * z, A.height * z); b.globalAlpha = 1; [a, b] = [b, a]; }
          const far = Math.hypot(f.x - vx, f.y - vy) * q + A.width * 0.3, tint = a.createRadialGradient(cx, cy, 0, cx, cy, far); [[0, "#ffffff"], [0.2, blend(cool, "#ffffff", 0.2)], [0.5, cool], [0.8, hot], [1, blend(hot, "#ffffff", 0.25)]].forEach(([p, c]) => tint.addColorStop(p, c)); a.globalCompositeOperation = "source-in"; a.fillStyle = tint; a.fillRect(0, 0, A.width, A.height);
        }
        // The haze goes in behind, so that the whole room is one picture by the time it reaches the screen.
        a.globalCompositeOperation = "destination-over"; a.drawImage(back0, 0, 0, A.width, A.height); flood(g, W, H, top); g.drawImage(a.canvas, -W * E, -H * E, W * (1 + E * 2), H * (1 + E * 2));
        // Stars come past us from the same place.
        g.strokeStyle = "#ffffff"; g.lineCap = "round"; for (let b = 0; b < 3; b++) { g.globalAlpha = 0.3 + b * 0.3; g.lineWidth = m * 0.0014 * (b + 1); g.beginPath(); stars.forEach(([a, p, v], n) => { if (n % 3 !== b) return; const d = ((p + t * 0.22 * v) % 1) ** 2, R = Math.hypot(W, H) * 1.5, l = 0.015 + 0.05 * jolt; g.moveTo(vx + Math.cos(a) * R * d, vy + Math.sin(a) * R * d); g.lineTo(vx + Math.cos(a) * R * d * (1 + l) + 0.1, vy + Math.sin(a) * R * d * (1 + l)); }); g.stroke(); } g.globalAlpha = 1;
        for (const f of fronts) { over(g); g.save(); g.globalAlpha = f.seen * clamp(f.s * 3); g.translate(f.x, f.y); g.rotate(f.a); g.scale(f.s, f.s); g.drawImage(f.pic.face, -f.pic.w / 2, -f.pic.h / 2, f.pic.w, f.pic.h); g.globalAlpha = 1;
          // A flare runs along the top edge, and stays as long as the note does.
          if (f.u > -0.02 && f.seen > 0.5) { const run = f.u / Math.max(0.7, f.it.held * 1.1), glint = run < 1 ? Math.sin(Math.PI * clamp(run) ** 0.6) : 0, x = lerp(-0.46, 0.46, clamp(run)) * f.pic.w * 0.9, y = -f.it.f.h * 0.47, hit = Math.exp(-Math.max(0, f.u) / 0.12), L = m * (0.5 * glint + 0.7 * hit); g.globalCompositeOperation = "lighter"; lamp(g, lens, x, y, L * 0.5, 0.9); g.globalAlpha = 0.95; g.drawImage(lens, x - L * 1.5, y - L * 0.012, L * 3, L * 0.024); g.drawImage(lens, x - L * 0.012, y - L * 0.7, L * 0.024, L * 1.4); g.globalAlpha = 1; }
          g.restore(); }
        over(g);
      };
    }
    return { own: { arcade: 10 }, scenes: { arcade } };
  });

  /* ---------- Pop: panels ---------- */
  Show.enrich("pop", ({ clamp, lerp, setType, gather, bites, blend, rgb, vivid, light, legible, spring, over, flood, says, leaves, TAU }) => {
    // The whole screen is a few words, each on a sheet of flat colour of its own. The sheets roll over like drums to bring the next ones.
    // The word is the unit: its letters share one colour, one size and nearly their own proportions, and its apostrophe stays small.
    function panels(env, words, { shot }) {
      const { W, H, roll, way } = env, sets = gather(words, bites(words, 9), 0.32), end = leaves(shot, words), tall = H > W, X = W * 0.045, wide = W * 0.91, Y = H * 0.035, high = H * 0.93, faces = ["chango", "bowlby", "any"], shift = Math.floor(roll() * 3);
      // How far letters may be pulled up and sideways before they stop looking like themselves.
      const UP = tall ? 1.8 : 1.45, OUT = 1.3, GAP = 0.3, AGAIN = 1.1;
      const black = blend(vivid(way.a, 300, 0.2, 0.05), "#0d0910", 0.4), paper = "#fff7ea", mid = blend(way.a, way.b, 0.5), deep = [vivid(way.a, 15, 0.6, 0.24), vivid(way.b, 262, 0.52, 0.23), vivid(mid, 330, 0.36, 0.15)], bright = [loudest(vivid, rgb, way.a, 90), vivid(way.b, 200, 0.84, 0.15), blend(vivid(mid, 350, 0.88, 0.1), "#ffffff", 0.3)]; if (light(bright[0]) < 0.5) bright[0] = vivid(way.a, 90, 0.8, 0.18);
      // Three flat colours for each set of words and one ink that shouts on all of them.
      const sheets = [[deep, paper], [bright, black], [[deep[0], black, deep[1]], paper], [[paper, bright[0], bright[1]], black]].map(([s, ink]) => s.map((c) => [legible(c, ink, light(ink) > 0.5 ? "#000000" : "#ffffff", 0.5), ink])), first = Math.floor(roll() * 4);
      // A held word from as it's written (0) to drawn out in full (1). Only the extra letters come and go, never its ending.
      const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""), drawn = (w, much) => {
        const all = says(w); if (!w.run) return all;
        const [at, n] = w.run, cut = (m) => all.slice(0, at + m) + all.slice(at + n); let few = 0;
        while (few < n && plain(cut(few)) !== plain(w.text)) few++; // if it's another word altogether, all of it stays
        return cut(Math.round(lerp(few, n, much)));
      };
      const list = []; sets.forEach((b, i) => {
        const next = sets[i + 1] ? sets[i + 1][0].start : end, last = b[b.length - 1], held = Math.min(last.end, next - 0.15) - last.start, more = held > AGAIN ? Math.min(3, Math.floor(held / AGAIN)) : 0, most = Math.max(...b.map((w) => [...w.text].length)), family = most > (tall ? 4 : 6) ? "any" : faces[(i + shift) % 3];
        // A long note keeps rolling over in other colours, and picks up its extra letters on the way.
        for (let k = 0; k <= more; k++) {
          const lines = []; b.forEach((w) => { const said = { s: quiet(drawn(w, more ? k / more : 1)).toUpperCase().trim(), at: w.start }, row = lines[lines.length - 1]; if (w.tuck && row && row.small) row.said.push(said); else lines.push({ said: [said], small: Boolean(w.tuck) }); });
          const rows = lines.map(({ said, small }) => {
            const cells = said.map(({ s, at }) => { const cut = setType([{ text: s, start: 0, end: 0.3, space: false }], family, true).cut((wide / said.length) / (high / lines.length)); return { cut, at, ratio: cut.w / cut.h, wide: cut.w / cut.h + GAP, thin: upright(s), post: s === "I" }; }), all = cells.reduce((a, c) => a + c.wide, 0);
            return { cells, small, h: Math.min(small && lines.length > 1 ? high * 0.26 : high, ((wide * 0.9) / all) * UP * 1.45) };
          });
          // Whatever the words leave of the screen goes to rows of cut paper shapes, or to air if it isn't much.
          const sum = rows.reduce((a, r) => a + r.h, 0), spare = high - sum;
          if (spare < high * 0.22) rows.forEach((r) => { r.h *= high / sum; });
          else { const each = Math.max(1, Math.round(spare / 2 / (Math.min(W, H) * (tall ? 0.36 : 0.26)))), h = spare / 2 / each, n = Math.max(2, Math.round(wide / h)); for (let q = 0; q < each; q++) for (const put of ["unshift", "push"]) rows[put]({ h, shapes: true, cells: Array.from({ length: n }, () => ({ wide: 1 })) }); }
          let y = Y; const palette = sheets[(first + i + k) % 4];
          rows.forEach((r, j) => { r.y = y; y += r.h; r.cells.forEach((c, q) => { const id = speck(q * 7 + j * 31 + i * 101 + k * 13); c.ink = palette[(q + j * 2 + k) % 3]; c.with = blend(c.ink[0], palette[(q + j * 2 + k + 1) % 3][0], 0.5); c.shape = Math.floor(id * 6); c.quarter = Math.floor(id * 40) % 4; }); });
          list.push({ t: k ? last.start + k * AGAIN : b[0].start, rows, drums: clamp(most, 3, 7), dir: (i + k) % 2 ? 1 : -1, seed: roll() * 6 });
        }
      });
      const GO = 0.17, far = Math.max(W, H);
      /** Where a row's sheets begin and end. Shapes nudge each other about; words keep their places. */
      const widths = (r, u, t) => { const wave = clamp((u + 0.05) / 0.3), w = r.cells.map((c, k) => c.wide * (r.shapes ? 1 + 0.12 * wave * Math.sin(t * 1.9 + k * 1.7 + r.y) : 1)), sum = w.reduce((a, b) => a + b, 0); let x = X; return w.map((v) => { const from = x; x += (v / sum) * wide; return [from, x]; }); };
      const spread = (it, t) => it.rows.map((r) => widths(r, t - it.t, t));
      // Circles, halves, quarters, stripes and dots, as big as their block.
      const shape = (g, kind, w, h) => { const s = Math.min(w, h) / 2; g.beginPath(); if (kind === 0) g.arc(0, 0, s * 0.8, 0, TAU); else if (kind === 1) { g.moveTo(-w / 2, -h / 2); g.ellipse(-w / 2, -h / 2, w, h, 0, 0, TAU / 4); g.closePath(); } else if (kind === 2) for (let q = 0; q < 3; q++) g.rect(-w / 2 + (w * (q * 2 + 0.5)) / 6, -h / 2, w / 6, h); else if (kind === 3) g.ellipse(0, h / 2, w * 0.5, h * 0.92, 0, Math.PI, TAU); else if (kind === 4) for (let q = 0; q < 9; q++) { const x = ((q % 3) - 1) * w * 0.3, y = (Math.floor(q / 3) - 1) * h * 0.3; g.moveTo(x + s * 0.17, y); g.arc(x, y, s * 0.17, 0, TAU); } else { g.moveTo(-w / 2, h / 2); g.lineTo(w / 2, h / 2); g.lineTo(-w / 2, -h / 2); g.closePath(); } g.fill(); };
      // An "I" by itself is only a slab of colour until it has feet.
      const post = (g, h) => { const w = h * 0.24, foot = h * 0.58, bar = h * 0.2; g.beginPath(); g.moveTo(-foot / 2, -h / 2); for (const [x, y] of [[foot / 2, -h / 2], [foot / 2, bar - h / 2], [w / 2, bar - h / 2], [w / 2, h / 2 - bar], [foot / 2, h / 2 - bar], [foot / 2, h / 2], [-foot / 2, h / 2], [-foot / 2, h / 2 - bar], [-w / 2, h / 2 - bar], [-w / 2, bar - h / 2], [-foot / 2, bar - h / 2]]) g.lineTo(x, y); g.closePath(); g.fill(); };
      // Gloss: one hard-edged reflection sliding over the paper, never over the ink.
      const gloss = (g, t) => { const s = ((t * 0.32 + env.phase) % 1.7) - 0.35; g.fillStyle = "rgba(255,255,255,.12)"; for (const [d, w] of [[0, 0.13], [0.17, 0.035]]) { const x = (s + d) * W * 1.1, l = H * 0.42, y0 = -H * 0.1, y1 = H * 1.1; g.beginPath(); g.moveTo(x + l, y0); g.lineTo(x + l + W * w, y0); g.lineTo(x - l + W * w, y1); g.lineTo(x - l, y1); g.fill(); } };
      // The part of a set's sheets between two edges, block by block.
      const paint = (g, it, spans, t, x0, x1) => {
        const u = t - it.t, rows = it.rows.length, each = (f) => it.rows.forEach((r, j) => { const n = r.cells.length, up = j ? r.y - 0.6 : -far, down = j < rows - 1 ? r.y + r.h + 0.6 : far * 2; r.cells.forEach((c, k) => { const [a, b] = spans[j][k], left = k ? a - 0.6 : -far, right = k < n - 1 ? b + 0.6 : far * 2; if (right > x0 && left < x1) f(c, r, j, k, a, b, left, right, up, down); }); });
        each((c, r, j, k, a, b, left, right, up, down) => {
          g.fillStyle = c.ink[0]; g.fillRect(left, up, right - left, down - up);
          // Leave the little paper ornaments opaque. Only the word panels catch the light.
          if (c.cut) { env.encore?.(g, "tile", c.ink[0], [left, up, right - left, down - up]); return; }
          const w = b - a; g.save(); g.translate((a + b) / 2, r.y + r.h / 2); const wait = 0.05 * ((k * 3 + j * 5) % 7), more = Math.max(0, u - 0.7 - wait), spin = c.quarter + (u > 0 ? spring(u - wait, 13, 0.16) + Math.floor(more / 0.8) + spring(more % 0.8, 13, 0.16) : 0), side = Math.abs(Math.sin((spin * TAU) / 4)); g.rotate((spin * TAU) / 4); g.fillStyle = c.with; shape(g, c.shape, lerp(w, r.h, side), lerp(r.h, w, side)); g.restore();
        });
        gloss(g, t);
        each((c, r, j, k, a, b) => {
          if (!c.cut) return;
          // Each word gives a kick as it's sung, and sways for as long as it's up.
          const [bg, fg] = c.ink, w = b - a, v = t - Math.max(c.at, it.t), kick = v > 0 ? 0.06 * Math.exp(-v / 0.13) * Math.cos(v * 24) : 0, deep = Math.min(w, r.h) * 0.045; let h = Math.min(r.h * 0.8, c.post ? w * 0.9 : Infinity); const lw = Math.min(w * (r.cells.length > 1 ? 0.78 : 0.9), c.ratio * h * (c.thin ? 1 : OUT)); h = Math.min(h, (lw / c.ratio) * UP);
          g.save(); g.translate((a + b) / 2, r.y + r.h / 2 + r.h * 0.01 * Math.sin(t * 2.7 + k * 1.15 + it.seed)); g.rotate(0.012 * Math.sin(t * 1.9 + j * 1.7 + k + it.seed)); g.scale(1 + kick, 1 + kick);
          for (const [q, d] of [[blend(bg, "#000000", bg === black ? 0.7 : 0.26), deep], [fg, 0]]) { g.fillStyle = q; g.save(); g.translate(d - deep / 2, d - deep / 2); if (c.post) post(g, h); else ink(g, c.cut, lw, h); g.restore(); }
          g.restore();
        });
      };
      return (g, t) => {
        const i = nowAt(list, t, GO), it = list[i], was = list[i - 1], u = t - it.t, spans = spread(it, t); flood(g, W, H, it.rows[0].cells[0].ink[0]);
        if (!was || u > 0.2) paint(g, it, spans, t, -far, far * 2); else {
          // The new sheet turns as a row of drums from top to bottom: the old one goes over the edge as it comes round.
          const old = spread(was, t), n = it.drums, Y0 = -H * 0.06, all = H * 1.12;
          for (let k = 0; k < n; k++) {
            const late = (it.dir > 0 ? k : n - 1 - k) * Math.min(0.02, 0.09 / n), v = u + GO - late, r = v - GO + 0.03, p = v <= 0 ? 0 : r < 0 ? 0.97 * clamp(v / (GO - 0.03)) ** 1.7 : 0.97 + 0.03 * clamp(r / 0.1), th = clamp(p) * (Math.PI / 2), edge = Math.cos(th) / (Math.cos(th) + Math.sin(th)), cut = (q) => Math.round(X + (wide * q) / n), x0 = k ? cut(k) : -far, x1 = k < n - 1 ? cut(k + 1) : far * 2;
            if (edge < 0.004) { g.save(); g.beginPath(); g.rect(x0, -far, x1 - x0, far * 3); g.clip(); paint(g, it, spans, t, x0, x1); g.restore(); continue; }
            const side = (sheet, sp, from, to, dim) => { if (to - from < 0.002) return; const top = from <= 0 ? -far : Y0 + from * all, foot = to >= 1 ? far * 2 : Y0 + to * all; g.save(); g.beginPath(); g.rect(x0, top, x1 - x0, foot - top); g.clip(); g.translate(0, Y0 + from * all); g.scale(1, to - from); g.translate(0, -Y0); paint(g, sheet, sp, t, x0, x1); if (dim > 0.01) { g.fillStyle = `rgba(0,0,0,${dim})`; g.fillRect(x0, -far * 9, x1 - x0, far * 20); } g.restore(); };
            if (it.dir > 0) { side(was, old, 0, edge, 0.5 * Math.sin(th)); side(it, spans, edge, 1, 0.42 * Math.cos(th)); } else { side(it, spans, 0, 1 - edge, 0.42 * Math.cos(th)); side(was, old, 1 - edge, 1, 0.5 * Math.sin(th)); }
          }
        }
        over(g);
      };
    }
    return { needs: ["chango", "bowlby"], own: { panels: 9 }, scenes: { panels } };
  });
})();
