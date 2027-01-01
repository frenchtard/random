// Scenes any genre can draw on, where the words have weight: they fall, snap together, topple and stretch.
"use strict";
Show.share(({ clamp, lerp, out, inOut, TAU, EM, fit, setType, draw, gather, bites, face, blend, spring, sway, over, flood, light, board, inkOn, leaves, picture, says, lag, grown }) => {
  const FRAIL = new Set(["monoton", "beanie", "italiana", "gochi", "unica", "sancreek", "smokum", "limelight"]), sturdy = (f) => (FRAIL.has(f) ? "any" : f);
  /* ---------- Pile-up ---------- */
  // Solid blocks: gravity, spin, friction and stacking, worked out ahead so the scene can be played from anywhere.
  function overlap(A, B) {
    const ca = Math.cos(A.a), sa = Math.sin(A.a), cb = Math.cos(B.a), sb = Math.sin(B.a), dx = B.x - A.x, dy = B.y - A.y, c = Math.abs(ca * cb + sa * sb), s = Math.abs(ca * sb - sa * cb);
    const tries = [[ca, sa, A.w + B.w * c + B.h * s, A, B], [-sa, ca, A.h + B.w * s + B.h * c, A, B], [cb, sb, B.w + A.w * c + A.h * s, B, A], [-sb, cb, B.h + A.w * s + A.h * c, B, A]];
    let best = null;
    tries.forEach(([nx, ny, reach, ref, inc], i) => { const d = dx * nx + dy * ny, gap = Math.abs(d) - reach; if (best === false || gap > 0) { best = false; return; } if (!best || gap > best.gap * 0.95 + 0.01) { const f = d < 0 ? -1 : 1; best = { gap, nx: nx * f, ny: ny * f, ref, inc, i, flip: i > 1 }; } });
    if (!best) return [];
    // From here on the normal points out of the block whose face is being hit.
    const { ref, inc, i, flip } = best, k = flip ? -1 : 1, nx = best.nx * k, ny = best.ny * k, ci = Math.cos(inc.a), si = Math.sin(inc.a), px = nx * ci + ny * si, py = -nx * si + ny * ci;
    let e = Math.abs(px) > Math.abs(py) ? [[-Math.sign(px) * inc.w, -inc.h], [-Math.sign(px) * inc.w, inc.h]] : [[-inc.w, -Math.sign(py) * inc.h], [inc.w, -Math.sign(py) * inc.h]];
    e = e.map(([x, y]) => [inc.x + x * ci - y * si, inc.y + x * si + y * ci]);
    const tx = -ny, ty = nx, mid = ref.x * tx + ref.y * ty, side = i % 2 ? ref.w : ref.h, face_ = ref.x * nx + ref.y * ny + (i % 2 ? ref.h : ref.w);
    for (const f of [1, -1]) { const d = e.map(([x, y]) => (x * tx + y * ty - mid) * f - side); if (d[0] > 0 && d[1] > 0) return []; if (d[0] * d[1] < 0) { const u = d[0] / (d[0] - d[1]), p = [lerp(e[0][0], e[1][0], u), lerp(e[0][1], e[1][1], u)]; e[d[0] > 0 ? 0 : 1] = p; } }
    return e.map(([x, y]) => ({ x, y, gap: x * nx + y * ny - face_, nx: nx * k, ny: ny * k })).filter((q) => q.gap <= 0).map((q) => ({ ...q, A, B }));
  }
  function tumble(blocks, W, floor, from, open, until, G) {
    const dt = 1 / 100, steps = Math.ceil(Math.min(10, until - from) / dt), wall = (x, y, w, h) => ({ x, y, w, h, a: 0, vx: 0, vy: 0, spin: 0, im: 0, ii: 0 }), ground = wall(W / 2, floor + W, W * 3, W), sides = [wall(-W * 0.975, 0, W, W * 9), wall(W * 1.975, 0, W, W * 9)], hits = [], n = blocks.length;
    for (const b of blocks) { const m = b.w * b.h; b.im = 1 / m; b.ii = 3 / (m * (b.w * b.w + b.h * b.h)); b.path = new Float32Array((Math.floor(steps / 2) + 1) * 3); b.live = false; }
    for (let s = 0; s <= steps; s++) {
      const t = from + s * dt, live = blocks.filter((b) => (b.live ||= t >= b.t)), solid = t < open ? [ground, ...sides] : sides, joints = [];
      for (const b of live) { b.vy += G * dt; b.spin -= Math.sin(b.a) * 9 * dt; b.spin *= 0.996; }
      for (let i = 0; i < live.length; i++) { for (const w of solid) joints.push(...overlap(w, live[i])); for (let j = i + 1; j < live.length; j++) { const A = live[i], B = live[j], r = A.w + A.h + B.w + B.h; if (Math.abs(A.x - B.x) < r && Math.abs(A.y - B.y) < r) joints.push(...overlap(A, B)); } }
      for (const c of joints) {
        const { A, B, nx, ny } = c; c.ax = c.x - A.x; c.ay = c.y - A.y; c.bx = c.x - B.x; c.by = c.y - B.y; const an = c.ax * ny - c.ay * nx, bn = c.bx * ny - c.by * nx, at = c.ax * nx + c.ay * ny, bt = c.bx * nx + c.by * ny;
        c.mn = 1 / (A.im + B.im + an * an * A.ii + bn * bn * B.ii); c.mt = 1 / (A.im + B.im + at * at * A.ii + bt * bt * B.ii); c.pn = c.pt = 0;
        const v = (B.vx - B.spin * c.by - A.vx + A.spin * c.ay) * nx + (B.vy + B.spin * c.bx - A.vy - A.spin * c.ax) * ny; c.push = Math.min(500, Math.max(0, -c.gap - 0.6) * 0.16 / dt) + (v < -G * 0.12 ? -v * 0.24 : 0);
        if (v < -G * 0.22) for (const b of [A, B]) if (b.im && !(t - b.hit < 0.12)) { b.hit = t; hits.push({ t, x: c.x, y: c.y, v: -v / G, b }); }
      }
      const kick = (c, jx, jy) => { const { A, B } = c; A.vx -= jx * A.im; A.vy -= jy * A.im; A.spin -= (c.ax * jy - c.ay * jx) * A.ii; B.vx += jx * B.im; B.vy += jy * B.im; B.spin += (c.bx * jy - c.by * jx) * B.ii; };
      for (let k = 0; k < 9; k++) for (const c of joints) {
        const { A, B, nx, ny } = c, vx = B.vx - B.spin * c.by - A.vx + A.spin * c.ay, vy = B.vy + B.spin * c.bx - A.vy - A.spin * c.ax, p0 = c.pn; c.pn = Math.max(0, p0 + c.mn * (c.push - vx * nx - vy * ny)); kick(c, nx * (c.pn - p0), ny * (c.pn - p0));
        const ux = B.vx - B.spin * c.by - A.vx + A.spin * c.ay, uy = B.vy + B.spin * c.bx - A.vy - A.spin * c.ax, q0 = c.pt; c.pt = clamp((q0 + c.mt * (ux * ny - uy * nx)) / (c.pn * 0.5 || 1), -1, 1) * c.pn * 0.5; kick(c, -ny * (c.pt - q0), nx * (c.pt - q0));
      }
      for (const b of live) { b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.spin * dt; }
      if (s % 2 === 0) for (const b of blocks) b.path.set([b.x, b.y, b.a], (s / 2) * 3);
    }
    return { hits, at(b, t) { const u = clamp((t - from) * 50, 0, b.path.length / 3 - 1), i = Math.min(Math.floor(u), b.path.length / 3 - 2), f = u - i, p = b.path, k = i * 3; return [0, 1, 2].map((q) => lerp(p[k + q], p[k + 3 + q], f)); } };
  }
  // Words fall in with real weight until the frame is full. Then the floor goes.
  function pile(env, words, { shot }) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, Math.min(words.length, tall ? 7 : 11), tall ? 0.24 : 0.16), n = sets.length, spares = tall ? clamp(20 - n, 8, 16) : clamp(Math.round(15 - n * 1.3), 3, 11), end = leaves(shot, words), last = sets[n - 1][0].start, open = end - last > 0.75 ? end - 0.4 : Infinity, floor = H * 0.955, area = (W * H * 0.4) / Math.max(3.4, n), slabs = [way.a, way.b, way.hero];
    const blocks = sets.map((b, i) => {
      const type = setType(b, face(env, i), roll() < 0.7), held = clamp((type.held - 0.4) / 1.2), cut = type.cut(tall ? 1.8 : 2.6), shape = clamp(cut.w / cut.h, 0.8, 5.2), big = area * (1 + held * 0.7) * (0.8 + 0.4 * roll()); let w = Math.min(Math.sqrt(big * shape), W * (tall ? 0.84 : 0.66)), h = Math.min(w / shape, H * 0.42); w = Math.min(w, h * shape * 1.25);
      const slab = i % 5 === 1 || i % 5 === 3 ? slabs[(i + env.lean) % 3] : null, pad = slab ? 0.8 : 0.97, side = ((i * 0.618 + env.phase) % 1) * 2 - 1;
      return { type, slab, f: fit(type, w * pad, h * pad, 1.3), w: w / 2, h: h / 2, x: W / 2 + side * Math.max(0, W / 2 - w * 0.54), y: -h * 0.7, a: (roll() - 0.5) * 0.9, vx: -side * W * 0.12, vy: H * 3.4, spin: (roll() - 0.5) * 3.2, t: type.start - 0.17, ink: slab ? inkOn(way, slab) : way.hero, under: i % 2 ? way.a : way.b };
    });
    // Smaller castings of the same words, thrown in after them.
    for (let k = 0; k < spares; k++) { const o = blocks[k % n], z = (0.34 + roll() * 0.24) * (tall ? 1.55 : 1), w = Math.max(m * 0.05, o.w * z), h = Math.max(m * 0.03, o.h * z), slab = roll() < 0.45 ? slabs[k % 3] : null, pad = slab ? 1.6 : 1.94; blocks.push({ type: o.type, slab, f: fit(o.type, w * pad, h * pad, 1.3), w, h, x: W * (0.1 + 0.8 * ((k * 0.618 + env.phase) % 1)), y: -h * 1.4, a: (roll() - 0.5) * 2, vx: 0, vy: H * 2.2, spin: (roll() - 0.5) * 6, t: o.t + 0.1 + roll() * 0.3, ink: slab ? inkOn(way, slab) : k % 2 ? way.a : way.b, under: blend(way.ground, "#000000", 0.4) }); }
    const sim = tumble(blocks, W, floor, blocks[0].t - 0.02, open, Math.min(end + 0.6, open + 1.6), H * 4.6), deep = m * 0.014, base = way.a;
    return (g, t) => {
      over(g);
      // Trapdoors.
      const fall = t > open ? clamp((t - open) / 0.22) ** 2 : 0, jolt = sim.hits.reduce((s, q) => { const u = t - q.t; return u > 0 && u < 0.4 ? s + Math.min(1, q.v) * Math.exp(-u / 0.07) * Math.cos(u * 40) : s; }, 0) * m * 0.006;
      g.translate(0, clamp(jolt, -m * 0.02, m * 0.02)); g.fillStyle = base; for (const s of [-1, 1]) { g.save(); g.translate(W / 2 + s * W * 0.75, floor); g.rotate(-s * fall * 1.35); g.fillRect(s > 0 ? -W * 0.75 : 0, 0, W * 0.75, H * 0.3 * (1 - fall * 0.85)); g.restore(); }
      for (const q of sim.hits) { const u = t - q.t; if (u < 0 || u > 0.45) continue; g.fillStyle = way.hero; for (let k = 0; k < 7; k++) { const a = Math.PI * (1 + (k + 0.5) / 7), v = m * (0.5 + ((k * 37) % 10) / 14) * Math.min(1.4, q.v), s = m * 0.014 * (1 - u / 0.45); g.fillRect(q.x + Math.cos(a) * v * u * 1.6 - s / 2, q.y + Math.sin(a) * v * u + m * 2.4 * u * u - s / 2, s, s); } }
      for (const b of blocks) {
        if (t < b.t) continue; const [x, y, a] = sim.at(b, t); if (y - b.w > H * 1.3) continue; const hit = sim.hits.find((q) => q.b === b), u = hit ? t - hit.t : -1, give = u > 0 ? 0.11 * Math.exp(-u / 0.09) * Math.cos(u * 27) : 0;
        g.save(); g.translate(x, y); g.rotate(a); g.scale(1 + give, 1 - give);
        if (b.slab) { const w = b.w * 2, h = b.h * 2, r = Math.min(w, h) * 0.1; g.fillStyle = blend(b.slab, "#000000", 0.45); for (const [d, c] of [[deep, blend(b.slab, "#000000", 0.45)], [0, b.slab]]) { g.fillStyle = c; g.beginPath(); g.roundRect(-w / 2 + d * Math.sin(a) * 0.6, -h / 2 + d, w, h, r); g.fill(); } } else { g.fillStyle = b.under; g.save(); g.translate(deep * Math.sin(a), deep * Math.cos(a)); draw(g, b.f.cut, b.f.w, b.f.h, 1e9); g.restore(); }
        g.fillStyle = b.ink; draw(g, b.f.cut, b.f.w, b.f.h, 1e9); g.restore();
      }
    };
  }

  /* ---------- Magnets ---------- */
  // Letters lie about until a word needs them. The same ones get used again and again.
  function magnets(env, words, { shot }) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), pick = sturdy(face(env, 0)), family = pick === "any" ? "any125" : pick, font = `${EM}px "${family}", "any100", sans-serif`, ruler = board(1, 1).getContext("2d"); ruler.font = font;
    const loud = roll() < 0.75, sets = gather(words, bites(words, tall ? 9 : 13), 0.3), seen = (c) => Math.abs(light(c) - light(way.ground)), clear = (c) => { for (let k = 0; k < 1; k += 0.15) { const q = blend(c, way.hero, k); if (seen(q) > 0.42) return q; } return way.hero; }, inks = [way.hero, way.a, way.b, blend(way.a, way.hero, 0.45)].map(clear), stock = [], size = new Map(), rise = tall ? 1.5 : 1;
    const wide = (c) => { let s = size.get(c); if (!s) { const q = ruler.measureText(c); size.set(c, (s = { w: Math.max(q.width, EM * 0.2), a: q.actualBoundingBoxAscent, d: q.actualBoundingBoxDescent })); } return s; };
    const lines = sets.map((set) => { const all = set.map((w) => (loud ? says(w).toUpperCase() : says(w))), n = all.join(" ").length, rows = []; for (const [i, s] of all.entries()) {
      // The extra letters of a held word come over one by one, as it's sung.
      const w = set[i], late = [...s].map((_, k) => (w.over || (w.run && k >= w.run[0]) ? w.start - set[0].start + lag(w, k) : 0)), row = rows[rows.length - 1];
      if (row && row.s.length + s.length < (tall ? 8 : n > 14 ? 9 : 99)) { row.s += ` ${s}`; row.late.push(0, ...late); } else rows.push({ s, i, late });
    } return { rows, t: set[0].start }; });
    let slot = 0; const spot = () => { const a = env.phase + slot++ * 2.39996, r = [1.02, 0.86, 1.12][slot % 3]; return { x: W * (0.5 + 0.47 * clamp(Math.cos(a) * r * 1.12, -1.04, 1.04)), y: H * (0.5 + 0.46 * clamp(Math.sin(a) * r * 1.12, -1.04, 1.04)), z: (m * (0.15 + roll() * 0.09)) / EM, turn: (roll() - 0.5) * 1.7, s: 1 }; };
    const at = (q, t) => { let i = q.keys.length - 1; while (i > 0 && t < q.keys[i].t) i--; const k = q.keys[i]; if (!i) return k.to; const u = t - k.t, p = k.fling ? out(u / 0.42) : spring(u, 19, 0.1), r = {}; for (const f of ["x", "y", "z", "turn", "s"]) r[f] = lerp(k.from[f], k.to[f], p); return r; };
    const add = (c) => { const q = { c, ink: inks[(c.codePointAt(0) * 7 + stock.length) % 4], keys: [{ t: -1e9, to: spot() }], busy: -1 }; stock.push(q); return q; };
    const go = (q, t, to, fling) => { const from = at(q, t); q.keys.push({ t, to, from, fling, word: to.word }); };
    lines.forEach((line, n) => {
      const widths = line.rows.map((r) => [...r.s].reduce((s, c) => s + wide(c).w, 0)), high = EM * 0.95 * rise, z = Math.min((W * 0.86) / Math.max(...widths), (H * (tall ? 0.5 : 0.72)) / (line.rows.length * high), (H * 0.62) / EM / rise), used = new Set();
      line.rows.forEach((row, j) => { let x = W / 2 - (widths[j] * z) / 2; [...row.s].forEach((c, k) => { const w = wide(c).w * z; if (c !== " ") { const q = stock.filter((s) => s.c === c && s.busy !== n).sort((a, b) => b.busy - a.busy)[0] || add(c); q.busy = n; used.add(q); go(q, line.t - 0.12 + (row.late[k] || k * 0.012), { x: x + w / 2, y: H / 2 + (j - (line.rows.length - 1) / 2) * high * z, z, turn: (roll() - 0.5) * 0.09, s: rise, word: true }); } x += w; }); });
      // The ones nobody wants any more get thrown back.
      for (const q of stock) if (q.busy === n - 1 && !used.has(q)) { const last = q.keys.pop(); go(Object.assign(q, { keys: [...q.keys, last] }), line.t - 0.13, spot(), true); }
    });
    for (const c of "ABEKMORSTXZ&?!") if (stock.length < (tall ? 26 : 30)) add(loud ? c : c.toLowerCase());
    for (const q of stock) { q.on = (t) => { let k = q.keys[0]; for (const x of q.keys) if (x.t <= t) k = x; return k.word ? 1 : 0; }; const s = wide(q.c); q.mid = (s.a - s.d) / 2; q.keys.sort((a, b) => a.t - b.t); }
    const starts = lines.map((l) => ({ start: l.t })), dark = blend(way.ground, "#000000", 0.4);
    // Iron filings all over the floor. They point along the pull between a line's letters, never lie under them, and every new line turns the poles round.
    const NF = Math.min(900, Math.round((W * H) / (m * m * 0.0023))), step = Math.sqrt((W * H * 1.21) / NF), cols = Math.ceil((W * 1.1) / step), iron = Array.from({ length: cols * Math.ceil((H * 1.1) / step) }, (_, i) => ({ x: ((i % cols) + roll()) * step - W * 0.05, y: (Math.floor(i / cols) + roll()) * step - H * 0.05, own: roll() }));
    const poles = lines.map((l, n) => { const p = [], boxes = []; for (const q of stock) for (const k of q.keys) if (k.word && k.t >= l.t - 0.13 && (!lines[n + 1] || k.t < lines[n + 1].t - 0.13)) { const s = wide(q.c); p.push(k.to); boxes.push([k.to.x, k.to.y, (s.w * k.to.z) / 2 + m * 0.02, EM * 0.42 * k.to.z * rise + m * 0.02]); } p.sort((a, b) => a.x - b.x || a.y - b.y); return { boxes, list: p.map((o, i) => [o.x, o.y, (i % 2 ? -1 : 1) * (n % 2 ? -1 : 1)]) }; });
    const field = lines.map((_, n) => { const { list, boxes } = poles[n]; return iron.map((f) => { let ex = 1e-9, ey = 0; for (const [x, y, c] of list) { const dx = f.x - x, dy = f.y - y, d = dx * dx + dy * dy + m * m * 0.002; ex += (c * dx) / d; ey += (c * dy) / d; } return { a: Math.atan2(ey, ex), v: clamp(Math.hypot(ex, ey) * m * 0.16, 0.16, 1), out: boxes.some(([x, y, w, h]) => Math.abs(f.x - x) < w && Math.abs(f.y - y) < h) ? 0 : 1 }; }); });
    const rust = [0.3, 0.52].map((k) => blend(way.ground, light(way.ground) > 0.5 ? "#120c10" : "#ffffff", k));
    return (g, t) => {
      over(g); g.font = font; g.textAlign = "center"; g.textBaseline = "alphabetic"; let now = -1; lines.forEach((l, i) => { if (t > l.t - 0.13) now = i; }); const pull = lines.reduce((s, l) => { const u = t - l.t + 0.05; return u > 0 && u < 1 ? s + Math.exp(-u / 0.14) * Math.sin(u * 20) : s; }, 0), buzz = sway(starts, t), held = env.voice.hold(t);
      if (now >= 0) {
        const F = field[now], P = now ? field[now - 1] : null, u = t - lines[now].t + 0.13; g.lineCap = "round"; g.lineWidth = Math.max(1, m * 0.0034);
        for (const tone of [0, 1]) {
          g.strokeStyle = rust[tone]; g.beginPath();
          iron.forEach((f, i) => { const o = F[i], w = P && P[i]; if ((o.v > 0.45 ? 1 : 0) !== tone) return; const p = clamp(spring(u - 0.1 * f.own, 13, 0.18), 0, 1.4); let a = o.a, v = o.v, on = o.out; if (w) { let d = o.a - w.a; d -= TAU * Math.round(d / TAU); a = w.a + d * p; v = lerp(w.v, o.v, clamp(p)); on = lerp(w.out, o.out, clamp(u / 0.12)); } if (on < 0.05) return; a += 0.09 * Math.sin(t * 2.1 + f.own * 9) + 0.5 * pull * (f.own - 0.5) + 0.05 * held * Math.sin(t * 41 + i); const l = m * (H > W ? 1.5 : 1) * (0.007 + 0.017 * v) * on * (1 + 0.55 * held + 0.3 * Math.abs(pull)), x = f.x + (W / 2 - f.x) * 0.02 * held, y = f.y + (H / 2 - f.y) * 0.02 * held, dx = Math.cos(a) * l, dy = Math.sin(a) * l; g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy); });
          g.stroke();
        }
      }
      const items = stock.map((q, i) => ({ q, i, ...at(q, t) })).sort((a, b) => (a.q.on(t) - b.q.on(t)) || a.z - b.z);
      for (const it of items) {
        const { q, i } = it, u = t - q.keys[0].t, near = q.on(t), ink = near ? q.ink : blend(q.ink, way.ground, 0.6); let { x, y, turn } = it; const px = x, py = y;
        // Loose ones feel the tug.
        if (!near) { const tug = 0.09 * pull + 0.07 * held; x += (W / 2 - x) * tug; y += (H / 2 - y) * tug; turn += buzz * 0.25 * (i % 2 ? 1 : -1) + 0.05 * Math.sin(t * 1.3 + i); } else { y += Math.sin(t * 2.2 - px * 0.012) * m * 0.006; turn += 0.018 * Math.sin(t * 1.8 + i); }
        g.save(); g.translate(x, y); g.rotate(turn); g.scale(it.z, it.z * it.s); const d = EM * 0.035; g.lineJoin = "round";
        for (const [dx, dy, c] of [[d * 1.6, d * 2.2, dark], [d * 0.7, d * 0.9, blend(ink, "#000000", 0.42)], [0, 0, ink]]) { const c1 = Math.cos(turn), s1 = Math.sin(turn); g.fillStyle = c; g.fillText(q.c, dx * c1 + dy * s1, q.mid + dy * c1 - dx * s1); }
        g.restore();
      }
    };
  }

  /* ---------- Dominoes ---------- */
  // Each word is on the back of a slab standing on its end. Down one goes, and it sets off the next, back and forth.
  function dominoes(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, 9), 0.22), long = W * (tall ? 0.86 : 0.72), pitch = 1.02, C = Math.cos(pitch), S = Math.sin(pitch), D = Math.max(W, H) * 1.25, thick = m * 0.075, inks = [way.a, way.hero, way.b], bed = blend(way.ground, light(way.ground) > 0.5 ? "#000000" : "#ffffff", 0.07);
    if (sets.length < 2) return elastic(env, words); // one domino is just a plank
    const tile = m * 0.46, floor = [bed, blend(bed, way.b, light(way.ground) > 0.5 ? 0.3 : 0.42)];
    let z = 0; const slabs = sets.map((b, i) => { const type = setType(b, face(env, i), roll() < 0.75), cut = type.cut(tall ? 1.3 : 3.2), deep = clamp((long * cut.h) / cut.w, H * 0.22, H * (tall ? 0.36 : 0.42)) * 1.18, ink = inks[(i + env.lean) % 3], f = fit(type, long * 0.9, deep * 0.76, tall ? 2.6 : 1.7), pic = board(long, deep), q = pic.getContext("2d"); q.fillStyle = ink; q.fillRect(0, 0, long, deep); q.fillStyle = inkOn(way, ink); q.translate(long / 2, deep / 2); draw(q, f.cut, f.w, f.h, 1e9); const o = { t: type.start, ink, side: blend(ink, "#000000", 0.38), belly: blend(ink, "#000000", 0.6), pic, deep, z, dir: (i + env.lean) % 2 ? -1 : 1, mid: z - deep / 2 }; z -= deep * 1.16; return o; });
    return (g, t, age) => {
      flood(g, W, H, bed); let look = slabs[0].mid; slabs.forEach((s, i) => { if (i) look += (s.mid - slabs[i - 1].mid) * spring(t - s.t + 0.2, 9, 0.17); }); look -= m * ((tall ? -0.24 : 0.05) + 0.03 * age);
      const roll_ = 0.05 * Math.sin(age * 0.5 + env.phase); g.translate(W / 2, H / 2); g.rotate(roll_); g.translate(-W / 2, -H / 2);
      const see = (x, y, d) => { const Y = y - D * S, Z = d - look + D * C, q = D / Math.max(D * 0.12, Z * C - Y * S); return [W / 2 + x * q, H / 2 - (Y * C + Z * S) * q]; }, quad = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); };
      // A tiled floor, so there's somewhere to fall and you can tell you're moving.
      g.fillStyle = floor[1]; g.beginPath(); for (let j = Math.floor((look - D * 0.62) / tile); j * tile < look + D * 0.8; j++) for (let i = -9 + (j & 1); i < 9; i += 2) { const p = [see(i * tile, 0, j * tile), see((i + 1) * tile, 0, j * tile), see((i + 1) * tile, 0, (j + 1) * tile), see(i * tile, 0, (j + 1) * tile)]; if (p.every((q) => q[0] < -m * 0.2) || p.every((q) => q[0] > W + m * 0.2)) continue; g.moveTo(...p[0]); g.lineTo(...p[1]); g.lineTo(...p[2]); g.lineTo(...p[3]); g.closePath(); } g.fill();
      env.encore?.(g, "wall", bed);
      const fall = g.createRadialGradient(W / 2, H * 0.55, m * 0.2, W / 2, H * 0.55, Math.max(W, H) * 0.75); fall.addColorStop(0, `${bed}00`); fall.addColorStop(1, blend(bed, "#000000", 0.35)); g.fillStyle = fall; g.fillRect(-W, -H, W * 3, H * 3);
      slabs.forEach((s, i) => {
        const u = t - s.t; if (s.z - look > D * 0.9 || s.z - look < -D * 0.75) return;
        // It teeters when the one before comes down, then goes.
        const shove = i ? t - slabs[i - 1].t : -1, lean = 0.035 + (shove > 0 ? 0.075 * (1 - Math.exp(-shove / 0.2) * Math.cos(shove * 9)) : 0), p = clamp((u + 0.3) / 0.3), a = u < 0 ? lerp(lean, Math.PI / 2, p ** 2.6) : Math.PI / 2 - 0.16 * Math.abs(Math.sin(u * 13)) * Math.exp(-u / 0.12), ca = Math.cos(a), sa = Math.sin(a), x0 = (-s.dir * long) / 2, near = s.z - s.deep, at = (e, k, d) => see(x0 + s.dir * (e * sa - k * ca), e * ca + k * sa, d);
        g.globalAlpha = 0.32; quad("#000000", see(x0, 0, s.z + m * 0.02), see(x0 + s.dir * long * sa * 1.03, 0, s.z + m * 0.02), see(x0 + s.dir * long * sa * 1.03, 0, near - m * 0.045), see(x0, 0, near - m * 0.045)); g.globalAlpha = 1;
        const A = at(0, thick, s.z), B = at(long, thick, s.z), E = at(0, thick, near), front = ((B[0] - A[0]) * (E[1] - A[1]) - (B[1] - A[1]) * (E[0] - A[0])) * s.dir > 0;
        quad(s.belly, at(0, 0, s.z), at(long, 0, s.z), at(long, 0, near), at(0, 0, near)); quad(s.side, at(long, 0, s.z), at(long, thick, s.z), at(long, thick, near), at(long, 0, near));
        if (front) { const n = u > 0.5 ? 14 : 22, w = long / n; for (let k = 0; k < n; k++) { const e0 = k * w, e1 = e0 + w + 0.6, P = at(e0, thick, s.z), Q = at(e1, thick, s.z), R = at(e0, thick, near), R2 = at(e1, thick, near), left = s.dir > 0 ? e0 : long - e1, lap = (v, o) => [v[0] + Math.sign(v[0] - o[0]) * 0.8, v[1]]; g.save(); const [p0, p1, r0, r1] = s.dir > 0 ? [P, Q, R, R2] : [Q, P, R2, R]; g.beginPath(); g.moveTo(...lap(p0, p1)); g.lineTo(...lap(p1, p0)); g.lineTo(...lap(r1, r0)); g.lineTo(...lap(r0, r1)); g.clip(); g.transform((p1[0] - p0[0] + (r1[0] - r0[0])) / 2 / (w + 0.6), (p1[1] - p0[1]) / (w + 0.6), (r0[0] - p0[0] + r1[0] - p1[0]) / 2 / s.deep, (r0[1] - p0[1]) / s.deep, (p0[0] + p1[0]) / 2 - (p1[0] - p0[0] + r1[0] - r0[0]) / 4, p0[1]); const spill = 2; g.drawImage(s.pic, Math.max(0, left - spill), 0, w + 0.6 + spill * 2, s.deep, Math.max(0, left - spill) - left, 0, w + 0.6 + spill * 2, s.deep); g.restore(); } }
        quad(s.side, at(0, 0, near), at(long, 0, near), at(long, thick, near), at(0, thick, near));
        if (u > 0 && u < 0.4) { g.fillStyle = blend(bed, light(way.ground) > 0.5 ? "#000000" : "#ffffff", 0.45); for (let k = 0; k < 18; k++) { const own = ((k * 29) % 17) / 17, e = ((k + 0.2 + own * 0.6) / 18) * long, v = 0.35 + 0.8 * own, [x, y] = see(x0 + s.dir * e, m * 0.1 * v * out(u / 0.4), near - m * 0.42 * v * out(u / 0.4)); g.globalAlpha = 0.34 * (1 - u / 0.4); g.beginPath(); g.arc(x, y, m * (0.012 + 0.035 * own) * (0.4 + out(u / 0.4)), 0, TAU); g.fill(); } g.globalAlpha = 1; }
      });
    };
  }

  /* ---------- Elastic ---------- */
  // Elastic. A strip pulled between two chrome capstans. Pull on the
  // stressed syllable, release into a damped vibration, leave the type intact.
  // Every time a line comes back there are more strands on the pins, and the old ones hang a little slacker.
  function elastic(env, words, { shot = {} } = {}) {
    const back = Math.min(3, shot.visits || 0);
    const { W, H, roll, way } = env, m = Math.min(W, H);
    const sets = gather(words, bites(words, 6), 0.32);
    const items = sets.map((b, i) => {
      const type = setType(b, face(env, i), roll() < 0.6);
      const f = fit(type, W * 0.69, H * (H > W ? 0.34 : 0.4), H > W ? 2.4 : 1.65);
      const edge = (i + env.lean) % 2 ? way.a : way.b;
      const strip = blend(way.ground, edge, 0.85);
      return { t: type.start, type, b, f, strip, ink: inkOn(way, strip), dir: (i + env.lean) % 2 ? 1 : -1 };
    });
    const radius = m * 0.044;
    function spindle(g, side, turn) {
      g.save(); g.translate(side * (W / 2 - radius * 0.75), 0);
      const metal = g.createLinearGradient(-radius, -radius, radius, radius);
      [way.ground, "#fffefa", "#71717c", "#e7edf5", "#0c0b10"].forEach((c, i) => metal.addColorStop(i / 4, c));
      g.fillStyle = metal; g.beginPath(); g.arc(0, 0, radius, 0, TAU); g.fill();
      g.rotate(side * turn); g.fillStyle = "#151225";
      g.fillRect(-radius * 0.75, -radius * 0.13, radius * 1.5, radius * 0.26);
      g.restore();
    }
    return (g, t) => {
      let i = 0; while (i + 1 < items.length && t >= items[i + 1].t) i++;
      const { type, b, f, strip, ink, dir } = items[i];
      let pull = 0;
      for (const w of b) {
        const age = t - w.start; if (age < 0) continue;
        const len = Math.max(0.06, w.end - w.start), release = Math.max(0, t - w.end);
        const load = 0.2 + 0.8 * clamp((len - 0.15) / 1.05);
        pull += load * out(Math.min(age / len, 1) * 1.16) * Math.exp(-release * 7) * Math.cos(release * 24);
      }
      const force = dir * clamp(pull, -0.5, 1), dy = H * 0.117 * force;
      const more = grown(type, t), half = f.h * more * 0.628 + m * 0.044, edge = W * 0.316;
      over(g); g.translate(W / 2, H / 2);
      // The centre hardly bends. Most of the stretch happens near the pins.
      const bow = (y, h, k) => {
        g.beginPath(); g.moveTo(-W / 2, 0);
        g.bezierCurveTo(-W * 0.4, y * k, -W * 0.44, y - h, -edge, y - h);
        g.lineTo(edge, y - h); g.bezierCurveTo(W * 0.44, y - h, W * 0.4, y * k, W / 2, 0);
        g.bezierCurveTo(W * 0.4, y * k, W * 0.44, y + h, edge, y + h);
        g.lineTo(-edge, y + h); g.bezierCurveTo(-W * 0.44, y + h, -W * 0.4, y * k, -W / 2, 0);
        g.closePath();
      };
      for (const sign of [-1, 1]) {
        g.strokeStyle = sign > 0 ? way.a : way.b;
        g.lineWidth = m * 0.005;
        for (let j = 1; j <= 4 + back * 2; j++) {
          const y = dy * (1 - 0.22 * Math.min(4, j)) + sign * (half + j * 0.042 * H) + (j > 4 ? H * 0.012 * Math.sin(t * 1.7 + j) : 0);
          bow(y, m * 0.003, 0.57); g.globalAlpha = 0.76 - Math.min(4, j) * 0.125 / (1 + 0.5 * back); g.stroke();
        }
      }
      g.globalAlpha = 1; bow(dy, half, 1.06);
      g.fillStyle = strip; g.fill(); g.strokeStyle = ink; g.lineWidth = m * 0.006; g.stroke();
      const sheen = g.createLinearGradient(0, dy - half, 0, dy + half);
      for (const [at, c] of [[0, "#ffffff66"], [0.09, "#ffffff07"], [0.68, "#08041400"], [1, "#08041465"]])
        sheen.addColorStop(at, c);
      g.fillStyle = sheen; g.fill();
      spindle(g, -1, force * 3); spindle(g, 1, force * 3);
      g.translate(0, dy); g.scale(1 - 0.037 * Math.abs(force), 1 + 0.076 * Math.abs(force));
      g.translate(0, (f.h * (more - 1)) / 2); // the band stretches with a held note, and the word stays in the middle of it
      g.fillStyle = ink; draw(g, f.cut, f.w, f.h, t, "squash", { landed: true });
    };
  }

  // How likely each is, given `n` words in `len` seconds, the longest of them held for `held`.
  const odds = {
    pile: ({ n, len }) => (n >= 4 && len > 1.4 ? 2.6 : 0),
    magnets: ({ n, latin }) => (latin && n >= 2 && n <= 12 ? 2 : 0),
    dominoes: ({ n, len }) => (n >= 3 && len > 1.2 ? 1.8 : 0),
    elastic: ({ n, held }) => (held > 0.7 && n <= 8 ? 4 : n <= 5 ? 0.8 : 0),
  };
  return { scenes: { pile, magnets, dominoes, elastic }, odds, busy: ["pile", "magnets", "dominoes"] };
});
