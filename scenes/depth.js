// Scenes any genre can draw on with real depth: words as solid letters, standing in a world with a camera in it.
"use strict";
Show.share(({ screen, clamp, lerp, out, inOut, TAU, EM, fit, setType, gather, leave, brisk, bites, face, blend, spring, sway, over, flood, light, legible, inkOn, board, glow, lamp, says, rgb, joltAt, leaves }) => {
  /* ---------- Solid letters ---------- */
  // A canvas won't say what shape a letter is, so each one is drawn once, small, and its outline followed round.
  // From then on it's a polygon: it can be turned any way in space, given thick sides, and it stays sharp.
  const JOINED = /[\u0590-\u109f\u1780-\u17ff\u200d]/, FRAIL = new Set(["monoton", "beanie", "italiana", "gochi", "unica", "sancreek", "smokum", "limelight"]), sturdy = (f) => (FRAIL.has(f) ? "any" : f);
  const split = (s) => (JOINED.test(s) ? [s] : typeof Intl !== "undefined" && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].map((x) => x.segment) : Array.from(s));
  const TRACE = 1.35, known = new Map();
  let slate = null;
  // From which side of a cell the outline comes in, and where it leaves: top 0, right 1, bottom 2, left 3.
  const STEPS = [[], [0, 3], [1, 0], [1, 3], [2, 1], [0, 3, 2, 1], [2, 0], [2, 3], [3, 2], [0, 2], [1, 0, 3, 2], [1, 2], [3, 1], [0, 1], [3, 0], []];
  function follow(a, w, h) {
    const next = new Map(), at = (x, y) => a[(y * w + x) * 4 + 3], id = (x, y, s) => (s === 0 ? (y * w + x) * 2 : s === 2 ? ((y + 1) * w + x) * 2 : s === 3 ? (y * w + x) * 2 + 1 : (y * w + x + 1) * 2 + 1);
    for (let y = 0; y < h - 1; y++) for (let x = 0, l = (y * w) * 4 + 3; x < w - 1; x++, l += 4) {
      const c = (a[l] > 127 ? 1 : 0) | (a[l + 4] > 127 ? 2 : 0) | (a[l + w * 4 + 4] > 127 ? 4 : 0) | (a[l + w * 4] > 127 ? 8 : 0);
      if (c && c !== 15) { const s = STEPS[c]; for (let k = 0; k < s.length; k += 2) next.set(id(x, y, s[k]), id(x, y, s[k + 1])); }
    }
    const loops = [];
    while (next.size) {
      const first = next.keys().next().value, pts = [];
      for (let e = first; next.has(e);) {
        const to = next.get(e), down = e & 1, p = e >> 1, x = p % w, y = (p / w) | 0, v0 = at(x, y), v1 = down ? at(x, y + 1) : at(x + 1, y), f = (127.5 - v0) / (v1 - v0 || 1);
        pts.push(down ? x : x + f, down ? y + f : y); next.delete(e); e = to;
      }
      if (pts.length > 16) loops.push(pts);
    }
    return loops;
  }
  // Leaves out every point that isn't needed, and gives back the sharp corners that following a grid rounds off.
  function tidy(p, slack) {
    const n = p.length / 2, keep = new Uint8Array(n); let far = 0, best = -1;
    for (let i = 1; i < n; i++) { const d = (p[i * 2] - p[0]) ** 2 + (p[i * 2 + 1] - p[1]) ** 2; if (d > best) { best = d; far = i; } }
    keep[0] = keep[far] = 1;
    const todo = [[0, far], [far, n]];
    while (todo.length) {
      const [i, j] = todo.pop(), x0 = p[i * 2], y0 = p[i * 2 + 1], x1 = p[(j % n) * 2], y1 = p[(j % n) * 2 + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1; let worst = slack, k = -1;
      for (let q = i + 1; q < j; q++) { const d = Math.abs((p[q * 2] - x0) * (y1 - y0) - (p[q * 2 + 1] - y0) * (x1 - x0)) / l; if (d > worst) { worst = d; k = q; } }
      if (k > 0) { keep[k] = 1; todo.push([i, k], [k, j]); }
    }
    let q = []; for (let i = 0; i < n; i++) if (keep[i]) q.push([p[i * 2], p[i * 2 + 1]]);
    for (let i = 0; i < q.length && q.length > 4; i++) {
      const m = q.length, A = q[(i + m - 1) % m], B = q[i], C = q[(i + 1) % m], D = q[(i + 2) % m], short = Math.hypot(C[0] - B[0], C[1] - B[1]), ax = B[0] - A[0], ay = B[1] - A[1], bx = D[0] - C[0], by = D[1] - C[1], cross = ax * by - ay * bx;
      if (short > 3.2 || Math.hypot(ax, ay) < 9 || Math.hypot(bx, by) < 9 || Math.abs(cross) < 0.3 * Math.hypot(ax, ay) * Math.hypot(bx, by)) continue;
      const f = ((C[0] - B[0]) * by - (C[1] - B[1]) * bx) / cross; if (f < 0 || f * Math.hypot(ax, ay) > 4) continue;
      const at = (i + 1) % m; q[i] = [B[0] + ax * f, B[1] + ay * f]; q.splice(at, 1); if (at < i) i--;
    }
    return q.flat();
  }
  function outline(font, s) {
    slate ||= board(8, 8).getContext("2d", { willReadFrequently: true });
    slate.font = font; const m = slate.measureText(s), key = `${font}|${s}|${m.width.toFixed(1)}`;
    if (known.has(key)) return known.get(key);
    const l = Math.ceil(m.actualBoundingBoxLeft) + 3, a = Math.ceil(m.actualBoundingBoxAscent) + 3, w = Math.max(8, Math.ceil((l + m.actualBoundingBoxRight + 4) * TRACE)), h = Math.max(8, Math.ceil((a + m.actualBoundingBoxDescent + 4) * TRACE)), c = slate.canvas;
    if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); }
    slate.setTransform(1, 0, 0, 1, 0, 0); slate.clearRect(0, 0, w, h); slate.scale(TRACE, TRACE); slate.font = font; slate.textBaseline = "alphabetic"; slate.fillStyle = "#000"; slate.fillText(s, l, a);
    const raw = s.trim() ? follow(slate.getImageData(0, 0, w, h).data, w, h) : [], size = raw.reduce((n, p) => n + p.length, 0); let slack = 0.32, loops = raw.map((p) => tidy(p, slack));
    // Rough and splintery faces have far more detail than can be told apart once it moves.
    while (loops.reduce((n, p) => n + p.length, 0) > 190 && slack < 1.6 && size) { slack *= 1.5; loops = raw.map((p) => tidy(p, slack)); }
    loops = loops.filter((p) => p.length >= 6).map((p) => p.map((v, i) => v / TRACE - (i % 2 ? a : l)));
    if (known.size > 600) known.clear();
    known.set(key, loops); return loops;
  }
  /**
   * Words as solid letters: { w, h, letters: [{ t, loops, x0, x1, x, y }], n }, centred on 0,0 and exactly w by h.
   * `t` is when a letter lands; the extra letters of a long note come as they're sung.
   */
  function carve(type, w, h, give = 1.2) {
    const f = fit(type, w, h, give), cut = f.cut, letters = []; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    slate ||= board(8, 8).getContext("2d", { willReadFrequently: true });
    for (const p of cut.parts) {
      const z = p.k || 1; let run = "";
      split(p.s).forEach((c, i) => {
        slate.font = cut.font; const dx = slate.measureText(run).width + (cut.track || 0) * i; run += c;
        const loops = outline(cut.font, c).map((l) => l.map((v, q) => (q % 2 ? v * z + (p.y || 0) : p.x + (v + dx) * z)));
        if (!loops.length) return;
        for (const l of loops) for (let q = 0; q < l.length; q += 2) { x0 = Math.min(x0, l[q]); x1 = Math.max(x1, l[q]); y0 = Math.min(y0, l[q + 1]); y1 = Math.max(y1, l[q + 1]); }
        letters.push({ t: p.t, loops, small: Boolean(p.k), s: c });
      });
    }
    // Narrow letters pulled tall close up into a fence, so those get more air between them.
    const each = (x1 - x0) / Math.max(1, letters.length), air = each * 0.13 * clamp(f.h / (f.w / Math.max(1, letters.length)) / 2 - 0.6); let past = 0;
    if (air > 0) { for (const l of letters) { if (!l.small) past++; const by = air * Math.max(0, past - 1); if (by) l.loops = l.loops.map((p) => p.map((v, q) => (q % 2 ? v : v + by))); } x1 += air * Math.max(0, past - 1); }
    const kx = f.w / Math.max(1, x1 - x0), ky = f.h / Math.max(1, y1 - y0);
    for (const l of letters) {
      l.loops = l.loops.map((p) => Float32Array.from(p, (v, q) => (q % 2 ? (v - y0) * ky - f.h / 2 : (v - x0) * kx - f.w / 2)));
      l.x0 = l.y0 = 1e9; l.x1 = l.y1 = -1e9; for (const p of l.loops) for (let q = 0; q < p.length; q += 2) { l.x0 = Math.min(l.x0, p[q]); l.x1 = Math.max(l.x1, p[q]); l.y0 = Math.min(l.y0, p[q + 1]); l.y1 = Math.max(l.y1, p[q + 1]); }
      l.x = (l.x0 + l.x1) / 2; l.y = (l.y0 + l.y1) / 2;
    }
    return { w: f.w, h: f.h, letters, type, t: type.start, end: type.end, held: type.held, n: Math.max(1, letters.length) };
  }
  /** The same, but a face too thin to be solid is swapped for a heavy one. */
  function block(env, i, words, shout, w, h, give, least = 0.36) {
    const c = carve(setType(words, sturdy(face(env, i)), shout), w, h, give); let ink = 0, room = 0;
    for (const l of c.letters) { room += (l.x1 - l.x0) * (l.y1 - l.y0); for (const p of l.loops) for (let q = 0, n = p.length; q < n; q += 2) ink += (p[q] * p[(q + 3) % n] - p[(q + 2) % n] * p[q + 1]) / 2; }
    return Math.abs(ink) < room * least ? carve(setType(words, "any", shout), w, h, give) : c;
  }
  // A row is only as wide as what has been sung of it; the next letters shove the others along.
  const span = (it, t) => {
    let l0 = 1e9, l1 = -1e9, m0 = 1e9, m1 = -1e9, alone = 1, any = null;
    for (const l of it.letters) { const first = l.t <= it.t + 1e-3, p = first ? 1 : out((t - l.t + 0.15) / 0.15); if (p <= 0) continue; if (any && !first) alone = Math.min(alone, 1 - p); else if (any) alone = 0; any = l; if (l1 < l0) { l0 = l.x0; l1 = l.x1; m0 = l.y0; m1 = l.y1; } else { if (l.x0 < l0) l0 = lerp(l0, l.x0, p); if (l.x1 > l1) l1 = lerp(l1, l.x1, p); if (l.y0 < m0) m0 = lerp(m0, l.y0, p); if (l.y1 > m1) m1 = lerp(m1, l.y1, p); } }
    // A lone "I" pulled out to fill the frame would only be a box, so it's given room at its sides instead.
    if (any && alone > 0 && /^[iIl1|!]$/.test(any.s) && l1 - l0 < it.w * 1.01) { const more = (l1 - l0) * 1.35 * alone; l0 -= more; l1 += more; }
    return l1 > l0 ? [l0, l1, m0, m1] : [-it.w / 2, it.w / 2, -it.h / 2, it.h / 2];
  };
  /** Makes what has been sung so far fill a box `w` by `h`: [scale x, scale y, shift x, shift y] for `trace` and `sidesOf`. */
  const filling = (it, t, w, h, wide = 2, high = 3) => { const [x0, x1, y0, y1] = span(it, t), r0 = (x1 - x0) / (y1 - y0), a = Math.min(w / (x1 - x0), (h / (y1 - y0)) * wide), d = Math.min(h / (y1 - y0), a * high * Math.max(1, r0 / 6)); return [a, d, (-(x0 + x1) / 2) * a, (-(y0 + y1) / 2) * d]; };
  const nowAt = (items, t, early) => { let i = 0; while (i < items.length - 1 && t >= items[i + 1].t - early) i++; return i; };
  const isCalm = (env) => Boolean(env.mood.soft) || !(env.mood.knock > 0.15);
  // Shades of one colour, dark to light, picked by number so no colour has to be mixed while drawing.
  const ramp = (dark, mid, lit, n = 24) => Array.from({ length: n + 1 }, (_, i) => (i < n / 2 ? blend(dark, mid, i / (n / 2)) : blend(mid, lit, (i - n / 2) / (n / 2))));
  const shade = (list, v) => list[Math.round(clamp(v) * (list.length - 1))];
  const veil = (hex, a) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };

  // The colours from the middle of a soft light out to where it's gone.
  const haze = (lit, dark, n = 6) => Array.from({ length: n + 1 }, (_, i) => blend(dark, lit, 0.5 + 0.5 * Math.cos((i / n) * Math.PI)));

  /* ---------- Extrude ---------- */
  // Block letters on a poster, solid all the way back to a vanishing point that won't stay where it is.
  function extrude(env, words, { shot }) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), calm = isCalm(env), dark = light(way.ground) < 0.5, most = tall ? 4 : 3;
    const sets = gather(words, bites(words, 9), 0.34), FLY = brisk(sets, calm ? 0.34 : 0.17), ground = way.ground, front = inkOn(way, ground), back = blend(ground, dark ? "#000000" : way.a, dark ? 0.45 : 0.3);
    const base = legible(legible(way.a, ground, dark ? "#ffffff" : "#000000", 0.2), front, ground, 0.3), second = legible(way.b, base, dark ? "#000000" : "#ffffff", 0.16), banded = roll() < 0.4, spin = roll.sign(), start = roll() * TAU;
    const items = sets.map((b, i) => {
      const c = block(env, i, b, roll() < 0.9, W * 0.9, H * (tall ? 0.34 : 0.55), 3); return { ...c, a: roll() * TAU, i };
    });
    const under = blend(blend(way.b, base, 0.35), "#000000", dark ? 0.62 : 0.5), walls = ramp(under, base, blend(base, "#ffffff", 0.42)), other = ramp(blend(second, "#000000", 0.6), second, blend(second, "#ffffff", 0.35));
    const LX = -0.55, LY = -0.83, halo = haze(blend(ground, dark ? front : "#ffffff", dark ? 0.16 : 0.55), back), quads = [], second0 = legible(blend(front, base, 0.22), base, front, 0.3), BANDS = 5;
    const appear = (it, t) => clamp((t - it.t + FLY) / FLY);
    return (g, t, age) => {
      const i = nowAt(items, t, FLY * 0.5);
      // The vanishing point goes round slowly, and every word throws it somewhere else.
      let turned = start + spin * age * 0.55; items.forEach((it, j) => (turned += (j ? 1 : 0) * spin * 1.25 * spring(t - it.t + FLY, 5, 0.42)));
      const vx = W * (0.5 + (tall ? 0.6 : 0.46) * Math.cos(turned)), vy = H * (0.5 + 0.5 * Math.sin(turned));
      over(g); const sky = g.createRadialGradient(vx, vy, 0, vx, vy, Math.max(W, H) * 0.85); for (let k = 0; k <= 6; k++) sky.addColorStop(k / 6, halo[k]); g.fillStyle = sky; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);
      env.encore?.(g, "wall", ground);
      // Rows share the height of the frame. The new one takes what it needs and the older ones are squeezed.
      const rows = []; let sum = 0;
      for (let j = 0; j <= i + 1 && j < items.length; j++) {
        const it = items[j], u = t - it.t; if (u < -FLY) break;
        let a = u < 0 ? 0.55 * appear(it, t) ** 2 : 0.55 + 0.45 * spring(u, 13, 0.16); a *= 1 + 0.05 * Math.sin(t * 1.4 + it.a);
        for (let k = j + 1; k < items.length && k <= j + most; k++) { const q = spring(t - items[k].t + FLY * 0.6, 11, 0.17); a *= k === j + most ? Math.max(0, 1 - clamp(q)) : lerp(1, k === j + 1 ? 0.5 : 0.82, q); }
        if (u > 0 && it.held > 0.6) a *= 1 + 0.5 * out(u / it.held);
        if (a > 0.004) { rows.push({ it, a, u }); sum += a; }
      }
      const room = H * (tall ? 0.9 : 0.9), few = tall ? clamp(0.62 + 0.18 * rows.reduce((n, r) => n + Math.min(1, r.a * 2), 0), 0, 1) : 1; let y = H / 2 - (room * few) / 2; quads.length = 0;
      for (const r of rows) {
        const { it, u } = r, last = r === rows[rows.length - 1], high = (room * few * r.a) / sum, [l0, l1, m0, m1] = span(it, t), w = Math.min(W * 0.87, high * 0.83 * ((l1 - l0) / (m1 - m0)) * 1.8), h = Math.min(high * 0.83, (w * (m1 - m0) * 1.4) / (l1 - l0));
        r.kx = w / (l1 - l0); r.ky = h / (m1 - m0); r.x = -((l0 + l1) / 2) * r.kx + W / 2 + ((it.i + env.lean) % 2 ? 1 : -1) * (W * 0.45 - w / 2) * 0.75 + W * 0.006 * Math.sin(t * 0.9 + it.a); r.y = y + high / 2 - ((m0 + m1) / 2) * r.ky; y += high; r.last = last;
        // It comes from the vanishing point itself, leaving a solid trail, and the trail then catches up.
        r.s = u < 0 ? lerp(0.03, 1, appear(it, t) ** 2.4) : last ? 1 + (calm ? 0.03 : 0.08) * Math.exp(-u / 0.2) * Math.cos(u * 13) + 0.012 * Math.sin(t * 1.9) : lerp(1, 0.95, out((t - items[it.i + 1].t + FLY) / 0.3));
        const long = last ? 1.1 + 1.5 * clamp(u / Math.max(0.7, it.held)) + 0.25 * Math.sin(t * 1.3 + it.a) : 0.75 + 0.2 * Math.sin(t * 1.1 + it.a);
        r.b = u < 0 ? 0.03 : 1 / (1 + lerp(16, long, out(u / 0.4)));
        for (const l of it.letters) {
          const v = t - l.t; if (l.t > it.t + 1e-3 && v < -0.09) continue;
          const on = l.t > it.t + 1e-3 ? (v < 0 ? (1 + v / 0.09) ** 2 : 1) : 1, pop = v > 0 ? 1 + 0.16 * Math.exp(-v / 0.09) * Math.cos(v * 24) : 1, sf = Math.max(r.b + 0.01, r.s * on), hop = v > 0 ? 0.02 * Math.sin(t * 2.2 - l.x / it.w * 5) : 0;
          for (const p of l.loops) for (let q = 0, n = p.length; q < n; q += 2) {
            const e = (q + 2) % n, ax = r.x + p[q] * r.kx, ay = r.y + ((p[q + 1] - it.h / 2) * pop + it.h / 2 + hop * it.h) * r.ky, bx = r.x + p[e] * r.kx, by = r.y + ((p[e + 1] - it.h / 2) * pop + it.h / 2 + hop * it.h) * r.ky;
            const nx = by - ay, ny = ax - bx, mx = (ax + bx) / 2 - vx, my = (ay + by) / 2 - vy; if (nx * mx + ny * my >= 0) continue; // this side faces away
            const len = Math.hypot(nx, ny); if (len < 0.4) continue;
            quads.push({ ax: ax - vx, ay: ay - vy, bx: bx - vx, by: by - vy, nx: nx / len, ny: ny / len, l: len, d: mx * mx + my * my, s: sf, b: r.b, last });
          }
        }
      }
      quads.sort((a, b) => b.d - a.d);
      g.save(); g.translate(vx, vy);
      const quad = (q, s, b) => {
        const k = 0.6 / q.l, ex = q.ny * -k, ey = q.nx * k, ix = -q.nx * 0.8, iy = -q.ny * 0.8, ax = q.ax + ex * 1, ay = q.ay + ey * 1, bx = q.bx - ex, by = q.by - ey;
        g.moveTo((ax + ix) * s, (ay + iy) * s); g.lineTo((bx + ix) * s, (by + iy) * s); g.lineTo(bx * b, by * b); g.lineTo(ax * b, ay * b); g.closePath();
      };
      const lit = (q) => 0.5 + 0.5 * (q.nx * LX + q.ny * LY);
      const sides = (list, s, b) => {
        if (!banded) { for (const q of list) { g.fillStyle = shade(walls, lit(q)); g.beginPath(); quad(q, s(q), b(q)); g.fill(); } return; }
        // Stripes are painted from the far end forward. Within one stripe hardly anything overlaps, so it can go shade by shade.
        for (let c = BANDS - 1; c >= 0; c--) for (let k = 0; k < 5; k++) {
          let any = false; g.beginPath();
          for (const q of list) if (q.k === k) { const z0 = 1 / s(q), z1 = 1 / b(q), near = z0 + (z1 - z0) * (c / BANDS), far = z0 + (z1 - z0) * ((c + 1.02) / BANDS); quad(q, 1 / near, 1 / far); any = true; }
          if (any) { g.fillStyle = shade(c % 2 ? other : walls, k / 4); g.fill(); }
        }
      };
      const lid = (r) => {
        const { it } = r; g.beginPath();
        for (const l of it.letters) {
          const v = t - l.t, own = l.t > it.t + 1e-3; if (own && v < -0.09) continue;
          const s = Math.max(r.b + 0.01, r.s * (own && v < 0 ? (1 + v / 0.09) ** 2 : 1)), pop = v > 0 ? 1 + 0.16 * Math.exp(-v / 0.09) * Math.cos(v * 24) : 1, hop = v > 0 ? 0.02 * Math.sin(t * 2.2 - l.x / it.w * 5) : 0;
          for (const p of l.loops) { for (let q = 0; q < p.length; q += 2) { const x = (r.x + p[q] * r.kx - vx) * s, y = (r.y + ((p[q + 1] - it.h / 2) * pop + it.h / 2 + hop * it.h) * r.ky - vy) * s; if (q) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); }
        }
        g.fill();
      };
      for (const q of quads) q.k = Math.round(clamp(lit(q)) * 4);
      sides(quads, (q) => q.s, (q) => q.b);
      // The far end is lost in light.
      const far = Math.max(W, H) * 0.3, mist = g.createRadialGradient(0, 0, 0, 0, 0, far); for (let k = 0; k <= 6; k++) mist.addColorStop(k / 6, veil(halo[0], 0.9 * (0.5 + 0.5 * Math.cos((k / 6) * Math.PI)))); g.fillStyle = mist; g.fillRect(-far, -far, far * 2, far * 2);
      for (const r of rows) if (!r.last) { g.fillStyle = second0; lid(r); }
      const top = rows[rows.length - 1];
      if (top) { if (rows.length > 1 && top.s > 1.004) sides(quads.filter((q) => q.last), (q) => q.s, () => 0.985); g.fillStyle = front; lid(top); }
      g.restore();
    };
  }

  /* ---------- A world with a camera in it ---------- */
  // x runs right, y down and z away. A camera is { x, y, z, yaw, pitch, F, W, H, cx, cy }; F is how far away things are drawn at their own size.
  function eye(c) {
    const cy = Math.cos(c.yaw || 0), sy = Math.sin(c.yaw || 0), cp = Math.cos(c.pitch || 0), sp = Math.sin(c.pitch || 0), cr = Math.cos(c.tilt || 0), sr = Math.sin(c.tilt || 0);
    const turn = (x, y, z) => { const a = x * cy - z * sy, b = x * sy + z * cy, d = y * cp + b * sp, e = b * cp - y * sp; return [a * cr - d * sr, a * sr + d * cr, e]; };
    return { turn, at: (x, y, z) => turn(x - c.x, y - c.y, z - c.z), F: c.F, near: c.near || c.F * 0.06, cx: c.cx, cy: c.cy };
  }
  // A flat sheet in that world: where its middle is, and which way its right, its down and its front go.
  const sheet = (e, o, u, v, n) => { const O = e.at(...o), U = e.turn(...u), V = e.turn(...v), N = e.turn(...n); return { e, O, U, V, N }; };
  const buf = new Float64Array(6000);
  /** Adds a closed outline to the path, cut off where it comes too close to the camera. `T` = [scale x, scale y, shift x, shift y]. */
  function trace(g, P, p, lift, T) {
    const { O, U, V, N, e } = P, a = T ? T[0] : 1, d = T ? T[1] : 1, X = T ? T[2] : 0, Y = T ? T[3] : 0, ox = O[0] + N[0] * lift, oy = O[1] + N[1] * lift, oz = O[2] + N[2] * lift, n = Math.min(p.length, 5990); let k = 0, hidden = 0;
    for (let q = 0; q < n; q += 2, k += 3) { const x = p[q] * a + X, y = p[q + 1] * d + Y; buf[k] = ox + x * U[0] + y * V[0]; buf[k + 1] = oy + x * U[1] + y * V[1]; if ((buf[k + 2] = oz + x * U[2] + y * V[2]) < e.near) hidden++; }
    if (hidden * 3 === k) return;
    let pen = false; const put = (x, y, z) => { const f = e.F / z; if (pen) g.lineTo(e.cx + x * f, e.cy + y * f); else { g.moveTo(e.cx + x * f, e.cy + y * f); pen = true; } };
    for (let i = 0; i < k; i += 3) {
      const z = buf[i + 2];
      if (hidden) { const j = i ? i - 3 : k - 3, w = buf[j + 2]; if ((z < e.near) !== (w < e.near)) { const f = (e.near - w) / (z - w); put(buf[j] + (buf[i] - buf[j]) * f, buf[j + 1] + (buf[i + 1] - buf[j + 1]) * f, e.near); } if (z < e.near) continue; }
      put(buf[i], buf[i + 1], z);
    }
    g.closePath();
  }
  const rect = (x0, y0, x1, y1) => [x0, y0, x1, y0, x1, y1, x0, y1];
  /** How squarely the light falls on something facing (nx, ny, nz), 0 to 1. */
  const lightOn = (n, L) => { const l = Math.hypot(n[0], n[1], n[2]) || 1; return 0.5 + 0.5 * ((n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / l); };
  /** The sides of a letter that stands `lo` to `hi` off its sheet, as faces to be sorted and painted. */
  function sidesOf(list, P, l, lo, hi, T, L, tag) {
    const { O, U, V, N, e } = P, a = T ? T[0] : 1, d = T ? T[1] : 1, X = T ? T[2] : 0, Y = T ? T[3] : 0;
    for (const p of l.loops) for (let q = 0, n = p.length; q < n; q += 2) {
      const r = (q + 2) % n, x0 = p[q] * a + X, y0 = p[q + 1] * d + Y, x1 = p[r] * a + X, y1 = p[r + 1] * d + Y, nx = y1 - y0, ny = x0 - x1, len = Math.hypot(nx, ny); if (len < 0.3) continue;
      const n0 = nx * U[0] + ny * V[0], n1 = nx * U[1] + ny * V[1], n2 = nx * U[2] + ny * V[2], ax = O[0] + x0 * U[0] + y0 * V[0], ay = O[1] + x0 * U[1] + y0 * V[1], az = O[2] + x0 * U[2] + y0 * V[2];
      if (n0 * ax + n1 * ay + n2 * az >= 0) continue;
      const bx = O[0] + x1 * U[0] + y1 * V[0], by = O[1] + x1 * U[1] + y1 * V[1], bz = O[2] + x1 * U[2] + y1 * V[2], z0 = az + N[2] * lo, z1 = bz + N[2] * lo, z2 = bz + N[2] * hi, z3 = az + N[2] * hi; if (Math.min(z0, z1, z2, z3) < e.near) continue;
      const f0 = e.F / z0, f1 = e.F / z1, f2 = e.F / z2, f3 = e.F / z3, mx = (ax + bx + N[0] * (lo + hi)) / 2, my = (ay + by + N[1] * (lo + hi)) / 2, mz = (z0 + z1 + z2 + z3) / 4;
      list.push({ d: mx * mx + my * my + mz * mz, v: lightOn([n0, n1, n2], L), tag, p: [e.cx + (ax + N[0] * lo) * f0, e.cy + (ay + N[1] * lo) * f0, e.cx + (bx + N[0] * lo) * f1, e.cy + (by + N[1] * lo) * f1, e.cx + (bx + N[0] * hi) * f2, e.cy + (by + N[1] * hi) * f2, e.cx + (ax + N[0] * hi) * f3, e.cy + (ay + N[1] * hi) * f3] });
    }
  }
  /** Paint those sides, furthest first. Neighbours overlap by a hair so nothing shines through the joins. */
  function paintSides(g, list, colourOf) {
    list.sort((a, b) => b.d - a.d);
    for (const { p, v, tag } of list) {
      const ux = p[2] - p[0], uy = p[3] - p[1], l = 0.6 / (Math.hypot(ux, uy) || 1), wx = p[4] - p[6], wy = p[5] - p[7], k = 0.6 / (Math.hypot(wx, wy) || 1), tx = p[6] - p[0], ty = p[7] - p[1], h = 0.7 / (Math.hypot(tx, ty) || 1);
      g.fillStyle = colourOf(v, tag); g.beginPath(); g.moveTo(p[0] - ux * l, p[1] - uy * l); g.lineTo(p[2] + ux * l, p[3] + uy * l); g.lineTo(p[4] + wx * k + tx * h, p[5] + wy * k + ty * h); g.lineTo(p[6] - wx * k + tx * h, p[7] - wy * k + ty * h); g.closePath(); g.fill();
    }
  }

  // Reuse the projected face as a mask before drawing any letters on it.
  function surface(env, g, kind, colour) {
    if (!env.encore) return;
    g.save(); g.clip(); env.encore(g, kind, colour); g.restore();
  }

  /* ---------- Cube ---------- */
  // A block as big as the frame. Every word turns it onto its next face, and it comes round with some weight.
  function cube(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), calm = isCalm(env), dark = light(way.ground) < 0.5, FW = W, FH = H;
    const sets = gather(words, bites(words, 8), 0.42), FLY = brisk(sets, calm ? 0.5 : 0.26), paints = [way.ground, legible(way.a, way.ground, dark ? "#ffffff" : "#000000", 0.13), way.hero, legible(way.b, way.ground, dark ? "#ffffff" : "#000000", 0.1)], room = blend(blend(way.ground, way.b, 0.3), "#000000", 0.72), halo = haze(blend(room, way.a, 0.55), room);
    let last = roll() < 0.5 ? 0 : 1, was = -1; const LIT = [-0.42, -0.62, -0.66];
    const items = sets.map((b, i) => {
      // Never the same way back, and never the colour of the face it came from.
      const across = tall ? roll() < 0.35 : roll() < 0.5, sign = roll.sign(); let c = (last + 1 + (roll() < 0.4 ? 1 : 0)) % 4; last = c; was = sign;
      const paper = paints[c], ink = inkOn(way, paper), side = legible(blend(ink, paper, 0.45), ink, paper, 0.16), high = tall ? Math.min(0.68, 2.5 / b.reduce((n, w) => n + says(w).length, 0)) * (b.length > 1 ? 1.15 : 1) : 0.76, it = block(env, i, b, roll() < 0.9, W * 0.84, H * high, tall ? 2.6 : 1.9);
      return { ...it, across, sign, paper: ramp(blend(paper, "#000000", 0.78), blend(paper, "#000000", 0.12), blend(paper, "#ffffff", 0.16)), ink: ramp(blend(ink, "#000000", 0.5), ink, ink), side: ramp(blend(side, "#000000", 0.62), side, blend(side, ink, 0.4)), a: roll() * TAU, echo: tall && high < 0.6, bw: W * (tall ? 0.76 : 0.82), bh: H * (tall ? Math.max(0.27, high) : 0.74) };
    });
    const plain = items[0].paper, F = Math.max(W, H) * (tall ? 1.0 : 0.95);
    const whole = rect(-FW / 2, -FH / 2, FW / 2, FH / 2), rim = m * 0.028, edge = rect(-FW / 2 + rim, -FH / 2 + rim, FW / 2 - rim, FH / 2 - rim), hole = rect(-FW / 2 + rim * 1.35, -FH / 2 + rim * 1.35, FW / 2 - rim * 1.35, FH / 2 - rim * 1.35);
    return (g, t, age) => {
      over(g); const i = nowAt(items, t, FLY), it = items[i], u = t - it.t, before = items[i - 1], half = (it.across ? FW : FH) / 2;
      const go = u < 0 ? clamp(1 + u / FLY) ** (calm ? 2 : 2.4) : 1 + (calm ? 0.03 : 0.075) * Math.exp(-u / (calm ? 0.4 : 0.17)) * Math.sin(u * (calm ? 6 : 15)), angle = go * (Math.PI / 2), away = Math.max(0, Math.sin(Math.min(Math.PI, angle * 2)));
      // Between turns it's never quite still, like something heavy hanging from a wire.
      const lean = 0.35 + 0.65 * clamp(u / 0.6), yaw = lean * ((tall ? 0.11 : 0.15) * Math.sin(t * 0.8 + it.a)), pitch = lean * 0.1 * Math.sin(t * 0.63 + it.a * 1.7), rush = u < 0 ? 0 : Math.exp(-u / 0.22);
      const back = half * 0.62 * away + m * 0.05 * (1 - rush) * clamp(u / 0.3) - m * (it.held > 0.7 ? 0.1 : 0.04) * clamp(u / Math.max(0.8, it.held)), e = eye({ x: 0, y: 0, z: 0, F, cx: W / 2, cy: H / 2 }), mid = F + half + back;
      const sky = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.75); for (let k = 0; k <= 6; k++) sky.addColorStop(k / 6, halo[k]); g.fillStyle = sky; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);
      env.encore?.(g, "hall", room);
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), spin = ([x, y, z]) => { const a = x * cy + z * sy, b = z * cy - x * sy; return [a, y * cp - b * sp, y * sp + b * cp]; };
      const faceAt = (a) => { // the side of the block that is `a` round from the front
        const c = Math.cos(a), s = Math.sin(a) * it.sign, n = it.across ? [s, 0, -c] : [0, s, -c], uu = it.across ? [c, 0, s] : [1, 0, 0], vv = it.across ? [0, 1, 0] : [0, c, s], N = spin(n), o = [N[0] * half, N[1] * half, mid + N[2] * half]; return sheet(e, o, spin(uu), spin(vv), N);
      };
      const shows = (P) => P.N[0] * P.O[0] + P.N[1] * P.O[1] + P.N[2] * P.O[2] < 0;
      const two = [[before, faceAt(-angle)], [it, faceAt(Math.PI / 2 - angle)]].filter(([, P]) => shows(P)).sort((a, b) => b[1].O[2] - a[1].O[2]);
      for (const [x, P] of two) {
        const v = clamp((lightOn(P.N, LIT) - 0.5) * 2), paper = x ? x.paper : plain, lit = 0.12 + 0.78 * v; g.fillStyle = shade(paper, lit); g.beginPath(); trace(g, P, whole, 0); g.fill();
        surface(env, g, "tile", shade(paper, lit));
        if (!x) continue;
        g.fillStyle = shade(x.side, lit); g.beginPath(); trace(g, P, edge, 0); trace(g, P, hole, 0); g.fill("evenodd");
        const w = t - x.t, sides = [], tops = [], [ka, kd, kx, ky] = filling(x, t, x.bw, x.bh, 1.7, tall ? 2.6 : 2);
        if (x.echo) { g.save(); g.beginPath(); trace(g, P, whole, 0); g.clip(); g.fillStyle = shade(x.side, lit); g.beginPath(); const step = kd * x.h * 1.14, slide = Math.sin(t * 0.7 + x.a) * W * 0.02; for (const k of [-1, 1]) for (const l of x.letters) if (t >= l.t - 0.02 || l.t <= x.t + 1e-3) for (const p of l.loops) trace(g, P, p, 0, [ka, kd, kx + slide * k, ky + step * k]); g.fill(); g.restore(); }
        for (const l of x.letters) {
          const first = l.t <= x.t + 1e-3, z = t - l.t; if (!first && z < 0) continue;
          const pop = z > 0 ? 1 + (calm ? 0.05 : 0.2) * Math.exp(-z / 0.1) * Math.cos(z * 23 - l.x / x.w) : 1, sx = first ? 1 : lerp(0.2, 1, out(z / 0.09)), wave = 0.5 + 0.5 * Math.sin(t * 2.4 - (l.x / x.w) * 5 + x.a), grow = x.held > 0.6 ? clamp(w / x.held) : 0;
          const hi = m * (0.045 + 0.03 * wave + 0.12 * grow + (z > 0 ? 0.12 * Math.exp(-z / 0.13) : 0)), base = (l.y1 * kd + ky), T = [ka * sx, kd * pop, kx + l.x * ka * (1 - sx), ky * pop + base * (1 - pop)]; sidesOf(sides, P, l, 0, hi, T, LIT, x); tops.push([l, hi, T]);
        }
        paintSides(g, sides, (v, x) => shade(x.side, v * 0.9)); g.fillStyle = shade(x.ink, 0.1 + lit); g.beginPath(); for (const [l, hi, T] of tops) for (const p of l.loops) trace(g, P, p, hi, T); g.fill();
      }
    };
  }

  /* ---------- Canyon ---------- */
  // Flying down a street whose walls are words. The one being sung stands across it, and we go straight through.
  function canyon(env, words) {
    const { W, H, roll, way } = env, tall = H > W, calm = isCalm(env), dark = light(way.ground) < 0.5, K = 400, F = W * (tall ? 1.0 : 0.72), SPAN = 1.74, near = (F * SPAN) / (W * (tall ? 0.8 : 0.77)), STEP = calm ? 5 : 7;
    const sets = gather(words, bites(words, 8), 0.42), DASH = brisk(sets, calm ? 0.62 : 0.4), deep = blend(way.ground, "#000000", dark ? 0.55 : 0.1), mist = dark ? blend(blend(way.ground, way.a, 0.75), "#ffffff", 0.08) : blend(way.ground, "#ffffff", 0.7);
    const front = dark ? inkOn(way, mist) : inkOn(way, way.ground), stone = dark ? blend(deep, way.b, 0.45) : blend(way.ground, way.a, 0.75), cut = legible(dark ? blend(way.a, stone, 0.25) : blend(way.a, front, 0.35), stone, front, 0.1), side = legible(blend(way.a, front, 0.12), front, way.ground, 0.24);
    const fade = (c, n = 16) => Array.from({ length: n + 1 }, (_, i) => blend(c, mist, i / n)), INK = fade(cut), HOT = fade(blend(cut, front, 0.42)), EDGE = fade(blend(cut, "#000000", 0.5)), WALL = fade(stone), ROAD = fade(blend(stone, "#000000", dark ? 0.45 : 0.16)), SIDE = Array.from({ length: 5 }, (_, i) => ramp(blend(blend(side, "#000000", 0.6), mist, i / 5), blend(side, mist, i / 5), blend(blend(side, "#ffffff", 0.3), mist, i / 5))), FRONT = fade(front), LIT = [-0.35, -0.75, -0.55];
    const FLOOR = tall ? 0.95 : 0.52, TOP = tall ? 2.6 : 1.45, HIGH = tall ? 1.75 : 0.98;
    const items = sets.map((b, i) => ({ ...block(env, i, b, roll() < 0.9, SPAN * K, HIGH * K * (tall ? 0.8 : 1), tall ? 2.4 : 1.8), z: STEP * (i + 1), a: roll() * TAU })); for (const x of items) { x.high = Math.min(HIGH, (x.h / K) * (tall ? 1.7 : 1.3)); x.mid = tall ? -0.1 : FLOOR - 0.03 - x.high / 2; }
    // Each wall carries the whole line, over and over, as tall as the wall.
    const ROWS = tall ? 3 : 1, run = carve(setType(words, "any", true), 1e6, ((FLOOR + TOP) * 0.86 * K) / ROWS, 1), LONG = run.w / K + 0.7 / ROWS, FAR = tall ? 8 : 11;
    const zAt = (t) => { // close up and creeping while a word is sung, then a dash to the next
      const i = nowAt(items, t, 0), it = items[i], next = items[i + 1], stand = (k) => items[k].z - near;
      if (t < items[0].t) { const p = clamp(1 + (t - items[0].t) / DASH); return stand(0) - STEP * 0.8 * (1 - p) ** 1.5 * 1; }
      const u = t - it.t, slow = near * (calm ? 0.12 : 0.16) * (1 - Math.exp(-u / 0.5)) + 0.03 * u, over = calm ? 0 : -0.09 * Math.exp(-u / 0.16) * Math.sin(u * 15); if (!next) return stand(i) + slow + over;
      const gap = next.t - it.t, dash = DASH, p = clamp((t - next.t + dash) / dash), at = stand(i) + slow + over; return lerp(at, stand(i + 1), p < 1 ? p ** 2.1 * (1.55 - 0.55 * p) / 1 : 1);
    };
    return (g, t, age) => {
      over(g); const z = zAt(t), i = nowAt(items, t, 0.02), it = items[i], u = t - it.t, speed = clamp((zAt(t + 0.02) - zAt(t - 0.02)) / 0.04 / 22), bank = calm ? 0.3 : 1;
      // The camera circles a little round the word it's looking at, so that stays in the middle.
      const go = clamp((z - (it.z - near * 0.8)) / (STEP - near * 0.2)), mids = lerp(it.mid, (items[i + 1] || it).mid, inOut(go)), yaw = 0.13 * Math.sin(t * 0.55 + env.phase) * bank, pitch = 0.06 * Math.sin(t * 0.8 + 1), dist = near * 0.9;
      const e = eye({ x: -Math.tan(yaw) * dist, y: mids + Math.tan(pitch) * dist, z, yaw, pitch, tilt: 0.05 * Math.sin(t * 0.62 + env.phase * 2) * bank, F: F * (1 - 0.2 * speed), cx: W / 2, cy: H * 0.5, near: 0.07 });
      const end = e.turn(0, 0, 1), hx = W / 2 + (end[0] / end[2]) * e.F, hy = H / 2 + (end[1] / end[2]) * e.F, reach = Math.max(W, H) * 0.62;
      const lit = (list) => { const f = g.createRadialGradient(hx, hy, 0, hx, hy, reach); for (let k = 0; k <= 5; k++) { const d = Math.min(1, (F / Math.max(0.01, (k / 5) * reach)) / FAR); f.addColorStop(k / 5, list[Math.round(16 * d ** 0.8)]); } return f; };
      // Sky, then the two walls and the road, all fading into the same light at the far end.
      g.fillStyle = mist; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);
      env.encore?.(g, "sky", mist);
      const L = sheet(e, [-1, 0, z], [0, 0, 1], [0, 1, 0], [1, 0, 0]), R = sheet(e, [1, 0, z], [0, 0, -1], [0, 1, 0], [-1, 0, 0]), G = sheet(e, [0, FLOOR, z], [1, 0, 0], [0, 0, 1], [0, -1, 0]);
      g.fillStyle = lit(WALL); g.beginPath(); trace(g, L, rect(-1, -TOP, 60, FLOOR), 0); trace(g, R, rect(-60, -TOP, 1, FLOOR), 0); g.fill();
      surface(env, g, "paper", stone);
      g.fillStyle = lit(ROAD); g.beginPath(); trace(g, G, rect(-1, -1, 1, 60), 0); g.fill();
      surface(env, g, "floor", ROAD[0]);
      g.fillStyle = lit(INK); g.beginPath(); const lane = 1.1; for (let k = Math.floor(z / lane); k < (z + FAR) / lane; k++) for (const x of [-0.62, 0.62]) trace(g, G, rect(x - 0.02, k * lane - z, x + 0.02, k * lane + 0.55 - z), 0); g.fill();
      // A wave of light goes down the walls each time a word lands.
      let wave = -9, since = 9; for (const w of words) if (t >= w.start) { since = t - w.start; wave = since * 16; }
      const thick = 0.1, walls = [];
      for (let row = 0; row < ROWS; row++) for (const [P, way1] of [[L, 1], [R, -1]]) for (let n = Math.floor(z / LONG) - 2; n * LONG < z + FAR; n++) for (const l of run.letters) {
        // On the left a line runs away from us, on the right it comes towards us.
        const slip = row * LONG * 0.37, c = slip + (way1 > 0 ? n * LONG + (l.x + run.w / 2) / K - z : n * LONG + LONG - (l.x + run.w / 2) / K - z), w = (l.x1 - l.x0) / K / 2; if (c + w < 0.1 || c - w > FAR) continue; walls.push({ P, l, c, w, X: way1 * c - l.x / K, y: (FLOOR - TOP) / 2 + (row - (ROWS - 1) / 2) * ((FLOOR + TOP) / ROWS) * 0.97 });
      }
      walls.sort((a, b) => b.c - a.c);
      for (const { P, l, c, X, y: y0 } of walls) {
        const T = [1 / K, 1 / K, X, y0], d = clamp(c / FAR) ** 0.8, tone = Math.round(16 * d), hot = Math.exp(-Math.abs(c - wave) / 1.3) * Math.exp(-since / 0.5) > 0.22;
        if (c < 4) { const list = []; sidesOf(list, P, l, 0, thick, T, LIT, 0); g.fillStyle = EDGE[tone]; g.beginPath(); for (const { p } of list) { g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.lineTo(p[4], p[5]); g.lineTo(p[6], p[7]); g.closePath(); } g.fill(); }
        g.fillStyle = (hot ? HOT : INK)[tone]; g.beginPath(); for (const p of l.loops) trace(g, P, p, thick, T); g.fill();
      }
      // The words themselves, furthest first.
      for (let j = Math.min(items.length - 1, i + 1); j >= Math.max(0, i - 1); j--) {
        const x = items[j], v = t - x.t, away = x.z - z; if (away < -0.6) continue; const rise = v >= 0 ? 1 : calm ? inOut(1 + v / (DASH * 1.4)) : clamp(1 + v / DASH) ** 0.7; if (rise <= 0.01) continue;
        const [ka, kd, kx, ky] = filling(x, t, SPAN, x.high, 2, tall ? 3.4 : 2.6), { high, mid } = x, P = sheet(e, [0, mid + (1 - rise) * (FLOOR + 1), x.z], [1, 0, 0], [0, 1, 0], [0, 0, -1]), fog = clamp((away - near) / (STEP * 0.95)), part = clamp((near * 0.8 - away) / (near * 0.8)) ** 1.5, sides = [], tops = [], held = x.held > 0.6 ? clamp(v / x.held) : 0;
        for (const l of x.letters) {
          const first = l.t <= x.t + 1e-3, q = t - l.t; if (!first && q < -0.09) continue;
          const drop = !first && q < 0 ? (-q / 0.09) ** 1.6 : 0, pop = q > 0 ? 1 + (calm ? 0.05 : 0.2) * Math.exp(-q / 0.1) * Math.cos(q * 23) : 1, bob = q > 0 ? 0.012 * Math.sin(t * 2.3 - l.x / x.w * 5) : 0, lx = l.x * ka + kx, base = l.y1 * kd + ky, T = [ka, kd * pop, kx + Math.sign(lx || 1) * (0.25 + Math.abs(lx)) * part * 0.75, ky * pop + base * (1 - pop) - drop * 2.4 + bob];
          const lo = -0.35 - 0.5 * held; sidesOf(sides, P, l, lo, 0, T, LIT, 0); tops.push([l, T]);
        }
        if (part < 0.02) { g.fillStyle = veil(front, (tall ? 0.34 : 0.2) * (1 - fog)); g.beginPath(); const mir = sheet(e, [0, FLOOR, x.z], [1, 0, 0], [0, 0, 1], [0, -1, 0]); for (const [l, T] of tops) for (const p of l.loops) trace(g, mir, p, 0, tall ? [T[0], (-T[1] * 1.45) / high, T[2], (-T[3] * 1.45) / high - 0.85] : [T[0], -T[1] * 0.75, T[2], (-T[3] + high / 2) * 0.75]); g.fill(); }
        const list = SIDE[Math.min(4, Math.round(fog * 5))]; paintSides(g, sides, (v) => shade(list, v)); g.fillStyle = FRONT[Math.round(16 * fog * 0.9)]; g.beginPath(); for (const [l, T] of tops) for (const p of l.loops) trace(g, P, p, 0, T); g.fill();
      }
    };
  }

  /* ---------- Monolith ---------- */
  // Words as tall as buildings, seen from the ground. Each heaves up out of the earth in front of the ones before it.
  function monolith(env, words) {
    const { W, H, roll, way } = env, tall = H > W, calm = isCalm(env), dark = light(way.ground) < 0.5, K = 500, F = W * (tall ? 1.35 : 0.55), D = 0.7, LOW = tall ? 0.16 : 0.07, PITCH = tall ? 0.36 : 0.29, WIDE = tall ? 0.41 : 0.98, HIGH = tall ? 0.86 : 0.7;
    const sets = gather(words, bites(words, 7), 0.5), deep = blend(way.ground, "#000000", dark ? 0.55 : 0.05), mist = dark ? blend(blend(way.ground, way.a, 0.85), "#ffffff", 0.12) : blend(way.ground, "#ffffff", 0.72), sky = haze(mist, dark ? deep : blend(way.ground, way.a, 0.35), 6), front = inkOn(way, dark ? blend(deep, mist, 0.5) : way.ground), side = legible(blend(way.a, front, 0.1), front, way.ground, 0.26), earth = dark ? blend(deep, "#000000", 0.35) : blend(way.ground, way.a, 0.4);
    const dim = blend(front, dark ? way.ground : way.a, dark ? 0.2 : 0.22), glare = dark ? blend(front, "#ffffff", 0.6) : front, SIDES = ramp(blend(side, "#000000", 0.68), side, blend(side, "#ffffff", 0.3)), veil0 = veil(mist, 0);
    const items = sets.map((b, i) => ({ ...block(env, i, b, roll() < 0.92, WIDE * K, HIGH * K, tall ? 2.3 : 2), a: roll() * TAU, side: (i + env.lean) % 2 ? 1 : -1 })); for (const x of items) x.high = Math.min(HIGH, (x.h / K) * (tall ? 1.8 : 1.35));
    const early = leave(sets, 0.6);
    const lift = (i) => Math.min(calm ? 0.6 : 0.36, i ? early[i] : 0.4), rays = Array.from({ length: 7 }, (_, i) => ({ a: (i / 7) * TAU + roll() * 0.5, w: 0.05 + roll() * 0.09, v: (roll() - 0.5) * 0.1 }));
    return (g, t, age) => {
      over(g); let i = nowAt(items, t, 0); if (items[i + 1] && t > items[i + 1].t - lift(i + 1)) i++; const it = items[i], u = t - it.t, UP = lift(i), hit = u > 0 && !calm ? Math.exp(-u / 0.11) * Math.sin(u * 40) : 0;
      // The camera is always gliding, sideways and closer, and looks a little higher the longer a word is held.
      const slow = 1 - Math.exp(-Math.max(0, u + UP) / 1.6), pan = 0.11 * Math.sin(t * 0.42 + env.phase), pull = 0.075 * slow;
      const e = eye({ x: Math.sin(pan) * D * 1.05, y: -LOW + hit * 0.008, z: -0.07 + pull, yaw: -pan, pitch: PITCH + 0.03 * Math.sin(t * 0.5) + 0.02 * slow, tilt: 0.022 * Math.sin(t * 0.37 + env.phase), F, cx: W / 2, cy: H / 2, near: 0.03 });
      const sun = 0.75 * Math.sin(t * 0.33 + env.phase * 2), at = e.turn(sun, -0.12, 2.2), sx = W / 2 + (at[0] / at[2]) * F, sy = H / 2 + (at[1] / at[2]) * F, R = Math.hypot(W, H) * 0.82;
      let f = g.createRadialGradient(sx, sy, 0, sx, sy, R); sky.forEach((c, k) => f.addColorStop(k / 6, c)); g.fillStyle = f; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);
      env.encore?.(g, "sky", mist);
      g.fillStyle = veil(mist, dark ? 0.2 : 0.34); g.beginPath();
      for (const r of rays) { const a = r.a + t * r.v, w = r.w * (1 + 0.5 * Math.sin(t * 0.6 + r.a * 5)); if (Math.sin(a) > 0.2) continue; g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a - w) * R, sy + Math.sin(a - w) * R); g.lineTo(sx + Math.cos(a + w) * R, sy + Math.sin(a + w) * R); g.closePath(); } g.fill();
      const G = sheet(e, [0, 0, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0]); f = g.createLinearGradient(0, Math.min(sy, H * 1.05), 0, Math.max(sy + 1, H * 1.1)); f.addColorStop(0, mist); f.addColorStop(0.35, blend(mist, earth, 0.7)); f.addColorStop(1, earth); g.fillStyle = f; g.beginPath(); trace(g, G, rect(-40, -0.2, 40, 60), 0); g.fill();
      surface(env, g, "floor", earth);
      const LIT = [Math.cos(t * 0.5 + env.phase) * 0.8, -0.5, -0.35], stand = (x, k, up, drop) => { // k: how many have come since
        const far = k <= 0 ? 0 : k, near1 = Math.min(1, far), size = 1 + (tall ? 1.9 : 1.15) * near1 + 0.9 * Math.max(0, far - 1), ox = x.side * (tall ? 0.1 : 0.34) * near1 * (1 + 0.6 * Math.max(0, far - 1)), oz = D + 0.62 * far; if (far > 3.2) return;
        const w = t - x.t, held = x.held > 0.6 ? clamp(w / x.held) : 0, high = x.high * size * (1 + 0.16 * held + 0.03 * clamp(w / 3)), [a, d, X, Y] = filling(x, t, WIDE * size, high, 2.6, tall ? 3.6 : 2.8), P = sheet(e, [ox, drop, oz], [1, 0, 0], [0, 1, 0], [0, 0, -1]), fog = far ? clamp(0.7 * out(far * 1.3) + 0.08 * far, 0, 0.92) : 0, foot = span(x, t)[3] * d + Y, tops = [];
        for (const l of x.letters) { const first = l.t <= x.t + 1e-3, q = t - l.t, FL = 0.16; if (!first && q < -FL) continue; const p = first ? 1 : q < 0 ? (1 + q / FL) ** 2 : 1, pop = q > 0 ? 1 + (calm ? 0.03 : 0.1) * Math.exp(-q / 0.12) * Math.cos(q * 20) : 1, base = l.y1 * d + Y; tops.push([l, [a, d * pop, X, Y * pop + base * (1 - pop) - foot + (1 - p) * high]]); }
        // Its shadow lies along the ground towards us, and swings as the light behind it moves.
        const long = 1.5, S = sheet(e, [ox, 0, oz], [1, 0, 0], [(sun - ox) * 0.85, 0, long], [0, -1, 0]);
        if (k < 1.5) { g.save(); g.globalAlpha = 0.62 * (1 - fog) * up; g.fillStyle = blend(earth, "#000000", dark ? 0.8 : 0.45); g.beginPath(); for (const [l, T] of tops) for (const p of l.loops) trace(g, S, p, 0, [T[0], T[1] * up, T[2], T[3] * up]); g.fill(); g.restore(); }
        g.save(); if (drop > 0.002 || tops.length < x.letters.length || up < 1) { g.beginPath(); trace(g, sheet(e, [ox, 0, oz - 0.13], [1, 0, 0], [0, 1, 0], [0, 0, -1]), rect(-3, -6, 3, 0), 0); g.clip(); }
        const list = []; if (fog < 0.5) for (const [l, T] of tops) sidesOf(list, P, l, -0.16 * size, 0, T, LIT, 0);
        paintSides(g, list, (v) => { const c = shade(SIDES, v); return fog ? blend(c, mist, fog) : c; });
        const lo = e.at(ox - WIDE * size / 2, 0, oz), hi = e.at(ox + WIDE * size / 2, 0, oz), x0 = W / 2 + (lo[0] / Math.max(0.05, lo[2])) * F, x1 = W / 2 + (hi[0] / Math.max(0.05, hi[2])) * F, beam = ((t * 0.3 + x.a) % 1.7) - 0.35, near = far ? 0 : Math.exp(-Math.max(0, w) / 0.35);
        // Light rakes across the face. On the hit it's all lit at once.
        const s = g.createLinearGradient(x0, H, x1, H * 0.55), c0 = blend(blend(dim, glare, near), mist, fog), c1 = blend(glare, mist, fog); s.addColorStop(0, c0); for (const [k, c] of [[beam - 0.3, c0], [beam, c1], [beam + 0.12, c1], [beam + 0.42, c0]]) if (k > 0 && k < 1) s.addColorStop(k, c); if (beam < 0.0 && beam + 0.12 > 0) s.addColorStop(0, c1); s.addColorStop(1, c0);
        g.fillStyle = fog < 0.5 ? s : blend(c0, c1, 0.4); g.beginPath(); for (const [l, T] of tops) for (const p of l.loops) trace(g, P, p, 0, T); g.fill(); g.restore();
      };
      const p = u < 0 ? clamp(1 + u / UP) : 1, come = calm ? inOut(p) : p ** 1.7, bounce = u > 0 ? (calm ? 0.004 : 0.022) * Math.exp(-u / 0.16) * Math.sin(u * 22) : 0;
      for (let j = Math.max(0, i - 3); j < i; j++) stand(items[j], i - j - 1 + inOut(clamp((u + UP * 0.4) / (UP * 0.4 + 0.32))), 1, 0);
      // A bank of haze between the old ones and the new one.
      if (i) { const y = sy + H * 0.06, b = g.createLinearGradient(0, y - H * 0.34, 0, y + H * 0.12); b.addColorStop(0, veil0); b.addColorStop(0.7, veil(mist, 0.7)); b.addColorStop(1, veil0); g.fillStyle = b; g.fillRect(-W * 0.1, y - H * 0.34, W * 1.2, H * 0.46); }
      stand(it, 0, come, (1 - come) * it.high * 1.05 - bounce * it.high);
      // Dust thrown up where it broke through.
      const dust = u < 0 ? come * 0.8 : 0.8 * Math.exp(-u / 0.9); if (dust > 0.09) { const b = g.createLinearGradient(0, H * 0.72, 0, H * 1.05); b.addColorStop(0, veil0); b.addColorStop(1, veil(mist, 0.34 * dust)); g.fillStyle = b; g.fillRect(-W * 0.1, H * 0.72, W * 1.2, H * 0.4); }
    };
  }

  /* ---------- Vortex ---------- */
  // A funnel lined with the whole line, turning and draining. Words burst out of the middle and are dragged back in.
  function vortex(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), calm = isCalm(env), dark = light(way.ground) < 0.5, R = Math.hypot(W, H) * 0.56, dir = roll.sign(), PULL = tall ? 0.78 : 0.72;
    const sets = gather(words, bites(words, 8), 0.45), FLY = brisk(sets, calm ? 0.42 : 0.2), deep = blend(way.ground, "#000000", dark ? 0.62 : 0.08), hole = dark ? blend(deep, "#000000", 0.6) : blend(blend(way.a, way.hero, 0.6), "#000000", 0.2), front = inkOn(way, way.ground), band = dark ? blend(way.ground, way.b, 0.4) : blend(way.ground, way.b, 0.35), quiet = legible(blend(band, way.a, 0.55), band, front, 0.12), sung = [legible(way.a, band, front, 0.17), legible(blend(way.b, front, 0.35), band, front, 0.2)], rim = dark ? blend(way.ground, "#000000", 0.6) : blend(way.ground, "#ffffff", 0.55);
    // Long straight edges have to be able to bend.
    const supple = (c, most) => { for (const l of c.letters) l.loops = l.loops.map((p) => { const q = []; for (let i = 0, n = p.length; i < n; i += 2) { const x = p[(i + 2) % n], y = p[(i + 3) % n], k = Math.min(8, Math.ceil(Math.hypot(x - p[i], y - p[i + 1]) / most)); for (let s = 0; s < k; s++) q.push(p[i] + ((x - p[i]) * s) / k, p[i + 1] + ((y - p[i + 1]) * s) / k); } return Float32Array.from(q); }); return c; };
    const items = sets.map((b, i) => ({ ...supple(block(env, i, b, roll() < 0.9, W * 0.86, H * (tall ? 0.42 : 0.68), tall ? 2.4 : 1.8), m * 0.12), a: roll() * TAU }));
    // The strip of words on the wall. One unit along it is one radian round.
    const TALL = PULL * 0.74, strip = supple(carve(setType(words.map((w) => ({ ...w, start: 0, end: 0.1, run: undefined, act: undefined })), "any", true), 1e6, 100, 1), 45), k = TALL / 100, LONG = strip.w * k + 0.35, slope = PULL / TAU, starts = [];
    { let at = 0; const each = words.map((w) => Math.max(1, split(says(w)).filter((c) => c.trim()).length)); words.forEach((w, i) => { for (let q = 0; q < each[i]; q++) starts[at++] = i; }); }
    const owner = strip.letters.map((l, q) => starts[Math.min(starts.length - 1, q)] ?? 0), leftAt = words.map((w) => { const j = items.findIndex((x) => x.type.words.some((y) => y.start === w.start)); return items[j + 1] ? items[j + 1].t : Infinity; }), wordOf = items.map((x) => Math.max(0, words.findIndex((w) => w.start === x.t)));
    const FADES = [quiet, ...sung].map((c) => ramp(hole, blend(hole, c, 0.72), c));
    const along = (t) => 0.55 * t * (calm ? 0.6 : 1) + 0.75 * items.reduce((n, x) => n + spring(t - x.t + FLY, 6, 0.3), 0);
    return (g, t, age) => {
      over(g); const i = nowAt(items, t, FLY), it = items[i], u = t - it.t, S = along(t) - along(items[0].t), cx = W * 0.5 + W * 0.04 * Math.sin(t * 0.5 + env.phase), cy = H * 0.5 + H * 0.03 * Math.cos(t * 0.63), dx = W * 0.12 * Math.sin(t * 0.37 + env.phase * 2), dy = H * 0.11 * Math.cos(t * 0.31 + env.phase);
      let ox = 0, oy = 0; const wrap = (s, v) => { // s radians along the strip, v across it
        const r = R * 1.35 * Math.exp(-s * slope + v), a = dir * (s + v * slope) + env.phase, f = 1 - Math.min(1, r / R), b = f * f; ox = cx + r * Math.cos(a) + dx * b; oy = cy + r * Math.sin(a) + dy * b;
      };
      flood(g, W, H, deep); const END = Math.log((R * 1.35) / (m * 0.085)) / slope;
      env.encore?.(g, "hall", deep);
      // The band itself, darker the deeper it goes.
      const f = g.createRadialGradient(cx, cy, 0, cx, cy, R); for (let q = 0; q <= 5; q++) f.addColorStop(q / 5, blend(hole, band, out((q / 5) * 1.05))); g.fillStyle = f; g.beginPath();
      const half = PULL * 0.47; for (let s = 0; s <= END; s += 0.16) { wrap(s, half); if (s) g.lineTo(ox, oy); else g.moveTo(ox, oy); } for (let s = END; s >= 0; s -= 0.16) { wrap(s, -half); g.lineTo(ox, oy); } g.closePath(); g.fill();
      surface(env, g, "paper", band);
      // The band slides inwards, so the strip is found by counting back from where it is now.
      for (let n = Math.floor(-S / LONG) - 1; n * LONG + S < END; n++) strip.letters.forEach((l, q) => {
        const s0 = n * LONG + S + (l.x + strip.w / 2) * k; if (s0 < -0.4 || s0 > END) return; wrap(s0, 0); { const big = Math.hypot(ox - cx, oy - cy) * TALL; if (ox < -big || oy < -big || ox > W + big || oy > H + big) return; } const o = owner[q], gone = t - leftAt[o], flash = gone > 0 ? clamp(gone / 0.3) : 0, d = clamp(1 - Math.exp(-s0 * slope) * 1.35), mid = 0.5 + 0.5 * Math.sin(s0 * 0.5 - t * 3);
        // Letters run the way the band turns, so that they read clockwise whichever way it goes.
        g.fillStyle = shade(FADES[flash > 0.3 ? 1 + (o % 2) : 0], clamp(1 - d * 0.95 + (flash > 0.3 ? 0.12 * mid : 0))); g.beginPath();
        for (const p of l.loops) { for (let e = 0; e < p.length; e += 2) { wrap(n * LONG + S + (dir > 0 ? p[e] + strip.w / 2 : strip.w / 2 + p[e]) * k, -p[e + 1] * k); if (e) g.lineTo(ox, oy); else g.moveTo(ox, oy); } g.closePath(); } g.fill();
      });
      const well = m * 0.34, hollow = g.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, well); hollow.addColorStop(0, hole); hollow.addColorStop(0.25, veil(hole, 0.85)); hollow.addColorStop(1, veil(hole, 0)); g.fillStyle = hollow; g.fillRect(cx + dx - well, cy + dy - well, well * 2, well * 2);
      for (let j = Math.max(0, i - 1); j <= i; j++) {
        const x = items[j], w = t - x.t, v = j < i ? t - items[j + 1].t + FLY : 0, DRAG = calm ? 0.9 : 0.5, p = clamp(v / DRAG); if (p >= 1 || w < -FLY) continue;
        const come = w < 0 ? (calm ? inOut(1 + w / FLY) : clamp(1 + w / FLY) ** 2) : 1 + (calm ? 0.03 : 0.1) * Math.exp(-w / 0.15) * Math.sin(w * 17 + 0.6), q = inOut(p), held = x.held > 0.6 ? clamp(w / x.held) : 0, big = come * (1 + 0.05 * held + 0.03 * clamp(w / 2)), turn = dir * (w < 0 ? -2.3 * (1 - come) : 0) + 0.035 * Math.sin(t * 1.1 + x.a), twist = dir * (0.1 * Math.sin(t * 1.3 + x.a) + 0.16 * held + 0.1 * clamp(w / 2.5)) + dir * 1.1 * q * (1 - q), swirl = dir * 2.4;
        const [a, d, X, Y] = filling(x, t, W * (tall ? 0.88 : 0.84), x.h * (tall ? 1.15 : 1.05), 2, 2.4), mx = W / 2 * (0.6) + cx * 0.4, my = H / 2;
        // Where on the band it's going: its own place in the line, on the ring nearest half way in.
        const from = strip.letters.findIndex((l, z) => owner[z] === wordOf[j]), room = strip.letters.filter((l, z) => owner[z] >= wordOf[j] && owner[z] < wordOf[j] + x.type.words.length), s0 = ((room.length ? room[0].x0 : strip.letters[Math.max(0, from)].x0) + strip.w / 2) * k, s1 = room.length ? (room[room.length - 1].x1 + strip.w / 2) * k : s0 + 1, off = Math.round((TAU * 1.3 - along(x.t) + along(items[0].t) - s0) / LONG) * LONG + S;
        const put = (px, py) => {
          let bx = px * big, by = py * big; const far = Math.hypot(bx, by) / m, th = turn + twist * far * 1.6, c = Math.cos(th), s = Math.sin(th), fx = mx + bx * c - by * s, fy = my + bx * s + by * c; if (!q) { ox = fx; oy = fy; return; }
          wrap(off + s0 + ((px - left) / wide) * (s1 - s0), (-py / high) * TALL); const c1 = Math.cos(-swirl), s2 = Math.sin(-swirl), rx = ox - cx, ry = oy - cy, tx = rx * c1 - ry * s2, ty = rx * s2 + ry * c1, lx = lerp(fx - cx, tx, q), ly = lerp(fy - cy, ty, q), c3 = Math.cos(swirl * q), s3 = Math.sin(swirl * q); ox = cx + lx * c3 - ly * s3; oy = cy + lx * s3 + ly * c3;
        };
        const [l0, l1, m0, m1] = span(x, t), left = l0 * a + X, wide = (l1 - l0) * a, high = (m1 - m0) * d; g.beginPath();
        for (const l of x.letters) {
          const first = l.t <= x.t + 1e-3, z = t - l.t; if (!first && z < -0.1) continue; const grow = first ? 1 : z < 0 ? (1 + z / 0.1) ** 2 : 1 + 0.16 * Math.exp(-z / 0.1) * Math.cos(z * 22), mxl = l.x * a + X, myl = l.y * d + Y, wave = 0.018 * high * Math.sin(t * 2.4 - l.x / x.w * 5);
          for (const p of l.loops) { for (let e = 0; e < p.length; e += 2) { put((mxl + (p[e] * a + X - mxl) * grow) * (first ? 1 : lerp(0.3, 1, Math.min(1, grow))), myl + (p[e + 1] * d + Y - myl) * grow + wave); if (e) g.lineTo(ox, oy); else g.moveTo(ox, oy); } g.closePath(); }
        }
        g.lineJoin = "round"; g.strokeStyle = rim; g.lineWidth = m * 0.045 * Math.min(1, big) * (1 - q); if (g.lineWidth > 0.5 && q < 0.95) g.stroke(); g.fillStyle = blend(front, sung[wordOf[j] % 2], q); g.fill();
      }
    };
  }

  /* ---------- Stairs ---------- */
  // Every word is a slab dropped on top of the last one, set back a little. We climb as it's built.
  function stairs(env, words) {
    const { W, H, roll, way } = env, tall = H > W, calm = isCalm(env), dark = light(way.ground) < 0.5, K = 700, DEEP = tall ? 0.3 : 0.17, BIG = tall ? 0.62 : 0.25, SMALL = tall ? 0.3 : 0.135, F = W * 1.9, FAR = 2.08, sideways = roll.sign();
    const sets = gather(words, bites(words, 9), 0.34), FLY = brisk(sets, calm ? 0.42 : 0.24), to = dark ? "#ffffff" : "#000000", paints = [way.hero, legible(way.a, way.ground, to, 0.15), legible(way.b, way.ground, to, 0.13)], room = dark ? blend(way.ground, "#000000", 0.35) : way.ground, air = haze(dark ? blend(way.ground, way.a, 0.5) : blend(way.ground, "#ffffff", 0.75), room); let c = Math.floor(roll() * 3); const LIT = [-0.3 * sideways, -0.86, -0.42];
    const slab = (i) => { c = (c + 1) % 3; const paper = paints[c], ink = inkOn(way, paper), rib = legible(blend(ink, paper, 0.4), ink, paper, 0.14); return { paper, top: ramp(blend(paper, "#000000", 0.5), blend(paper, "#ffffff", 0.24), blend(paper, "#ffffff", 0.55)), face: ramp(blend(paper, "#000000", 0.6), blend(paper, "#000000", 0.06), paper), ink, rib: ramp(blend(rib, "#000000", 0.55), rib, blend(rib, ink, 0.5)), side: blend(paper, "#000000", 0.42), a: roll() * TAU }; };
    // A few blank ones underneath, so the flight doesn't start in mid air.
    const base = tall ? 4 : 3, blanks = Array.from({ length: base }, (_, i) => ({ ...slab(), t: -1e9, blank: true, ...{ word: carve(setType([{ ...words[(i * 2 + 1) % words.length], start: 0, end: 0.1, run: undefined, act: undefined }], "any", true), 0.9 * K, SMALL * 0.8 * K, 2.6) } })), items = [...blanks, ...sets.map((b, i) => ({ ...block(env, i, b, roll() < 0.92, 0.9 * K, BIG * 0.8 * K, tall ? 2.6 : 2.2), ...slab() }))];
    const highOf = (j, t) => { // how tall a slab stands: full while it's sung, pressed flat by the next one
      const x = items[j], n = items[j + 1]; let h = x.blank ? SMALL : BIG; if (!x.blank) { const u = t - x.t; if (x.held > 0.6 && u > 0) h *= 1 + 0.42 * out(u / x.held); if (u > 0) h *= 1 - (calm ? 0.05 : 0.2) * Math.exp(-u / 0.12) * Math.cos(u * 21); }
      if (n && !x.blank) h = lerp(h, SMALL, spring(t - n.t + 0.02, 15, 0.12)); const m = items[j + 2]; if (m && t > m.t) h *= 1 - 0.1 * Math.exp(-(t - m.t) / 0.1) * Math.cos((t - m.t) * 22); return h;
    };
    return (g, t, age) => {
      over(g); let i = nowAt(items, t, FLY); i = Math.max(base, i); const it = items[i], u = t - it.t, tops = []; let y = 0; for (let j = 0; j <= i; j++) { const h = highOf(j, t); y -= h; tops.push([y, h]); }
      // The view climbs to each new step just as it lands, and drifts round the flight all the while.
      const step = (j) => (j < 0 ? [0, 0] : [tops[Math.min(j, i)][0], j * DEEP]), climb = calm ? inOut(clamp((u + FLY) / (FLY + 0.35))) : spring(u + FLY * 0.55, 7.5, 0.2), a = step(i - 1), b = step(i), ty = lerp(a[0], b[0], climb), tz = lerp(a[1], b[1], climb), yaw = sideways * (tall ? 0.3 : 0.26) + 0.13 * Math.sin(t * 0.5 + env.phase), pitch = 0.44 + 0.06 * Math.sin(t * 0.41 + 1), dist = FAR * (1 - 0.05 * clamp(u / 1.5)), hit = u > 0 && !calm ? 0.012 * Math.exp(-u / 0.1) * Math.sin(u * 38) : 0;
      const cp = Math.cos(pitch), e = eye({ x: -Math.sin(yaw) * cp * dist, y: ty - Math.sin(pitch) * dist + hit, z: tz - Math.cos(yaw) * cp * dist, yaw, pitch: -pitch, tilt: 0.02 * Math.sin(t * 0.6), F, cx: W / 2, cy: H * (tall ? 0.27 : 0.25), near: 0.1 });
      const sky = g.createRadialGradient(W * 0.5, H * 0.1, 0, W * 0.5, H * 0.1, Math.max(W, H) * 0.95); air.forEach((x, k) => sky.addColorStop(k / 6, x)); g.fillStyle = sky; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2);
      env.encore?.(g, "hall", room);
      const right = yaw > 0 ? -1 : 1, LONG = DEEP * 6;
      for (let j = Math.max(0, i - (tall ? 9 : 6)); j <= i; j++) {
        const x = items[j], v = t - x.t, drop = v < 0 ? (1 - clamp(1 + v / FLY) ** 2) * (tall ? 1.2 : 0.7) : 0, [y0, h] = tops[j], z = j * DEEP, top = y0 - drop, P = sheet(e, [0, top + h / 2, z], [1, 0, 0], [0, 1, 0], [0, 0, -1]), T = sheet(e, [0, top, z], [1, 0, 0], [0, 0, 1], [0, -1, 0]), E = sheet(e, [right * 0.5, top, z], [0, 0, 1], [0, 1, 0], [right, 0, 0]), depth = clamp((i - j) * 0.09), lit = 0.95 - depth * 0.7;
        g.fillStyle = blend(x.side, room, depth); g.beginPath(); trace(g, E, rect(0, 0, LONG, h), 0); g.fill();
        g.fillStyle = shade(x.top, lit * 0.9); g.beginPath(); trace(g, T, rect(-0.5, 0, 0.5, LONG), 0); g.fill();
        surface(env, g, "ridge", x.paper);
        // The next slab's shadow closes up on the step as it comes down.
        const n = items[j + 1], fall = n && t < n.t ? clamp(1 - (n.t - t) / FLY) ** 1.5 : n ? 1 : 0; if (fall > 0.02) { g.save(); g.globalAlpha = 0.34 * fall; g.fillStyle = "#000000"; g.beginPath(); trace(g, T, rect(-0.5, DEEP * lerp(0.75, 0.62, fall), 0.5, DEEP + 0.02), 0); g.fill(); g.restore(); }
        g.fillStyle = shade(x.face, lit); g.beginPath(); trace(g, P, rect(-0.5, -h / 2, 0.5, h / 2), 0); g.fill();
        if (x.blank) { const c = x.word, a = 0.9 / c.w, d = (SMALL * 0.76) / c.h; g.fillStyle = blend(shade(x.face, lit), x.ink, 0.13); g.beginPath(); for (const l of c.letters) for (const p of l.loops) trace(g, P, p, 0, [a, d, 0, 0]); g.fill(); continue; }
        const pad = Math.min(h * 0.1, 0.035), [ka, kd, kx, ky] = filling(x, t, 0.92, h - pad * 2, tall ? 3 : 4.5, 3), list = [], lids = [], thick = 0.026 + (v > 0 ? 0.05 * Math.exp(-v / 0.14) : 0) + (j === i && x.held > 0.6 ? 0.05 * clamp(v / x.held) : 0);
        for (const l of x.letters) {
          const first = l.t <= x.t + 1e-3, q = t - l.t; if (!first && q < -0.1) continue; const p = first ? 1 : q < 0 ? (1 + q / 0.1) ** 2 : 1, pop = q > 0 && !first ? 1 + 0.2 * Math.exp(-q / 0.1) * Math.cos(q * 22) : p, base = l.y1 * kd + ky, hi = thick * (1 + (j === i ? 0.5 * Math.sin(t * 2.3 - (l.x / x.w) * 5) : 0)) + (1 - p) * 0.5, M = [ka, kd * pop, kx, ky * pop + base * (1 - pop)]; if (j > i - 3) sidesOf(list, P, l, 0, hi, M, LIT, 0); lids.push([l, hi, M]);
        }
        paintSides(g, list, (q) => shade(x.rib, q)); g.fillStyle = blend(x.ink, x.paper, depth * 0.7); g.beginPath(); for (const [l, hi, M] of lids) for (const p of l.loops) trace(g, P, p, hi, M); g.fill();
      }
    };
  }

  const odds = {
    extrude: ({ n, len, latin }) => (n >= 1 && n <= 9 && len > 0.7 && latin ? 2.4 : 0),
    cube: ({ n, len, latin }) => (n >= 2 && n <= 8 && len / n > 0.24 && latin ? 2 : 0),
    canyon: ({ n, len, latin }) => (n >= 2 && n <= 9 && len / n > 0.22 && latin ? 2 : 0),
    monolith: ({ n, len, latin }) => (n >= 1 && n <= 8 && len > 1.2 && len / n > 0.28 && latin ? 2 : 0),
    vortex: ({ n, len, latin }) => (n >= 2 && n <= 9 && len > 1.1 && len / n > 0.24 && latin ? 1.9 : 0),
    stairs: ({ n, len, latin }) => (n >= 3 && n <= 12 && len > 1 && latin ? 2.2 : 0),
  };
  return { scenes: { extrude, cube, canyon, monolith, vortex, stairs }, odds, busy: ["extrude", "cube", "canyon", "monolith", "vortex", "stairs"], full: true };
});
