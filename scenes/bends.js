// Scenes any genre can draw on, where the lettering itself is stretched, cut, folded and dived into.
"use strict";
Show.share(({ clamp, lerp, out, inOut, TAU, setType, gather, bites, face, blend, spring, flood, light, board, inkOn, leaves, legible, says, lag }) => {
  /* ---------- Shared by all of them ---------- */
  // Hairlines, scribbles and blackletter capitals fall apart when they're pulled this far. The heavy grotesque stands in.
  const FAT = new Set(["any", "slab", "bowlby", "climate", "chango", "anton", "rubik", "bagel", "shrikhand"]), FINE = new Set(["playfair", "bodoni", "abril", "unica"]);
  const stout = (env, i) => { const f = face(env, i), r = env.roll(); return FAT.has(f) && r > 0.3 ? f : FINE.has(f) && !env.mood.knock ? f : "any"; };
  const fat = (env, i) => { const f = face(env, i); return FAT.has(f) ? f : "any"; };
  const wild = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7 + 1.3) * 43758.5453; return x - Math.floor(x); }; // the same number every time for the same pair

  /** Words that share the screen, with when each group starts, ends, and is pushed off. */
  function runs(env, words, most, quickest = 0.24) {
    const list = gather(words, bites(words, most), quickest).map((b) => ({ words: b.map((w) => ({ ...w, tuck: false })), t: b[0].start, end: b[b.length - 1].end, held: Math.max(...b.map((w) => w.end - w.start)) }));
    list.forEach((s, i) => { s.next = list[i + 1] ? list[i + 1].t : Infinity; s.gap = i ? s.t - list[i - 1].t : 9; });
    return list;
  }
  /** Field and ink for the nth group. Loud songs swap them round completely, calm ones only change the light. */
  function palette(env, n) {
    const { way } = env, list = env.mood.knock ? [way.ground, way.a, way.hero, way.b] : [way.ground, way.b, way.ground, way.a], bg = list[(n + env.lean) % 4], ink = inkOn(way, bg);
    const gap = (c) => Math.min(Math.abs(light(c) - light(bg)), 0.5) + Math.min(Math.abs(light(c) - light(ink)), 0.25), pop = [way.a, way.b, way.hero, way.ground].filter((c) => c !== bg && c !== ink).sort((a, b) => gap(b) - gap(a))[0] || ink;
    return { bg, ink, pop: legible(pop, bg, ink, 0.2), faint: blend(bg, ink, 0.09) };
  }
  /** How far something that has to touch down at `u` = 0 has come: it sets off `lead` before and is quickest at the end. */
  const land = (u, lead, power = 2.4) => (u >= 0 ? 1 : u <= -lead ? 0 : (1 + u / lead) ** power);
  const latest = (sets, t, lead) => { let i = 0; while (i < sets.length - 1 && t >= sets[i + 1].t - lead) i++; return i; };

  const ruler = () => board(1, 1).getContext("2d");
  /** Every letter of some words by itself, with the size of its ink, so each can be stretched to a box of its own. */
  function glyphs(words, name, ratio) {
    const type = setType(words, name, true), cut = type.cut(ratio), z = ruler(), list = []; z.font = cut.font;
    const cap = z.measureText("H").actualBoundingBoxAscent;
    words.forEach((w, n) => {
      [...says(w).toUpperCase().normalize("NFC")].forEach((c, k, all) => {
        const q = z.measureText(c), a = q.actualBoundingBoxAscent, d = q.actualBoundingBoxDescent, mark = !/[\p{L}\p{N}]/u.test(c), wide = Math.max(4, q.actualBoundingBoxLeft + q.actualBoundingBoxRight);
        // Accents and tails count towards a letter's height, so they don't get pushed off the edge.
        list.push({ c, w: wide, l: q.actualBoundingBoxLeft, top: a > cap * 1.07 ? a : cap, low: !mark && d > cap * 0.07 ? d : 0, t: w.start + lag(w, k), n, k, of: all.length, word: w, gap: n > 0 && k === 0, thin: /[I1!|.,'’]/.test(c), ratio: wide / cap });
      });
    });
    return { list, font: cut.font, cap };
  }
  /** One letter, its ink filling the box exactly. The font has to be set already. */
  function stamp(g, q, x, y, w, h) {
    if (w < 0.4 || h < 0.4) return;
    g.save(); g.transform(w / q.w, 0, 0, h / (q.top + q.low), x, y); g.fillText(q.c, q.l, q.top); g.restore();
  }
  /** Finished lettering that keeps perfectly still, centred on 0,0. */
  function still(g, cut, w, h) {
    if (!cut.placed) { const z = ruler(); z.font = cut.font; cut.placed = cut.parts.flatMap((p) => { let run = ""; return cut.track ? [...p.s].map((c, i) => { const x = p.x + z.measureText(run).width + cut.track * i; run += c; return [c, x]; }) : [[p.s, p.x]]; }); }
    g.save(); g.scale(w / cut.w, h / cut.h); g.translate(cut.l - cut.w / 2, cut.a - cut.h / 2); g.font = cut.font; g.textAlign = "left"; g.textBaseline = "alphabetic";
    for (const [s, x] of cut.placed) g.fillText(s, x, 0);
    g.restore();
  }
  const ready = (g, font) => { g.font = font; g.textAlign = "left"; g.textBaseline = "alphabetic"; };

  // The edges of a letter as a list of corners, from 0 to 1 across its ink and down it. A shape can be bent by moving its
  // corners, which stays sharp at any size and is far quicker than cutting up a picture.
  const shapes = new Map(); let pad = null;
  function outline(q, font) {
    const key = `${font}|${q.c}`; // round letters dip a little past the line, hence the rim
    if (shapes.has(key)) return shapes.get(key);
    const z = (pad ||= board(8, 8).getContext("2d", { willReadFrequently: true })), high = 250, k = high / (q.top + q.low), rim = 22, h = high + rim * 2, w = Math.min(700, Math.ceil(q.w * k) + rim * 2), kx = (w - rim * 2) / q.w; z.canvas.width = w; z.canvas.height = h; ready(z, font); z.setTransform(kx, 0, 0, k, rim, rim); z.fillText(q.c, q.l, q.top);
    const px = z.getImageData(0, 0, w, h).data, at = (x, y) => px[(y * w + x) * 4 + 3], next = new Map(), spot = new Map(), side = [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]];
    // Nearly every spot is all ink or all paper, so that's settled before anything else is.
    const row = w * 4, end = w - 1;
    for (let y = 0; y < h - 1; y++) for (let x = 0, i = y * row + 3; x < end; x++, i += 4) {
      const a = px[i] > 127; if (a === px[i + 4] > 127 && a === px[i + row] > 127 && a === px[i + row + 4] > 127) continue;
      const v = [px[i], px[i + 4], px[i + row + 4], px[i + row]];
      const edge = (e) => { const [ax, ay, bx, by] = side[e], p = (127.5 - v[e]) / (v[(e + 1) % 4] - v[e]), id = e === 0 ? (y * w + x) * 2 : e === 2 ? ((y + 1) * w + x) * 2 : e === 1 ? (y * w + x + 1) * 2 + 1 : (y * w + x) * 2 + 1; spot.set(id, [(x + lerp(ax, bx, p) + 0.5 - rim) / (w - rim * 2), (y + lerp(ay, by, p) + 0.5 - rim) / high]); return id; };
      // The outline comes in over one side of this little square and leaves by the next.
      for (let e = 0; e < 4; e++) if (v[e] <= 127 && v[(e + 1) % 4] > 127) for (let f = 1; f < 4; f++) { const o = (e + f) % 4; if (v[o] > 127 && v[(o + 1) % 4] <= 127) { next.set(edge(e), edge(o)); break; } }
    }
    const loops = [], rx = w - rim * 2;
    while (next.size) {
      let id = next.keys().next().value; const line = []; while (next.has(id)) { line.push(spot.get(id)); const to = next.get(id); next.delete(id); id = to; }
      if (line.length < 8) continue;
      // Only the corners that matter.
      const keep = new Uint8Array(line.length + 1), pts = [...line, line[0]], jobs = [[0, line.length >> 1], [line.length >> 1, line.length]]; keep[0] = keep[line.length >> 1] = keep[line.length] = 1;
      while (jobs.length) { const [a, b] = jobs.pop(), [ax, ay] = pts[a], dx = (pts[b][0] - ax) * rx, dy = (pts[b][1] - ay) * high, len = Math.hypot(dx, dy) || 1; let far = 0.22, i = -1; for (let j = a + 1; j < b; j++) { const d = Math.abs((pts[j][0] - ax) * rx * dy - (pts[j][1] - ay) * high * dx) / len; if (d > far) { far = d; i = j; } } if (i > 0) { keep[i] = 1; jobs.push([a, i], [i, b]); } }
      loops.push(pts.filter((_, i) => keep[i]).slice(0, -1));
    }
    // Long straight edges get extra corners, so they can bend as well.
    const shape = loops.map((l) => l.flatMap((p, i) => { const o = l[(i + 1) % l.length], n = Math.max(1, Math.ceil(Math.max(Math.abs(o[0] - p[0]) / 0.2, Math.abs(o[1] - p[1]) / 0.07))); return Array.from({ length: n }, (_, j) => [lerp(p[0], o[0], j / n), lerp(p[1], o[1], j / n)]); }));
    // How far each corner sits from the middle of its stroke, sideways, so strokes can be made thinner where they are.
    const runsOf = (x, y) => { const Y = clamp(Math.round(y * high + rim - 0.5), 0, h - 1), X = Math.round(x * rx + rim - 0.5); let best = 0; for (const d of [-1, 1]) { let n = 0; while (at(X + d * (n + 2), Y) > 127 && X + d * (n + 2) > 0 && X + d * (n + 2) < w) n++; if (n > Math.abs(best)) best = d * n; } return best / rx / 2; };
    for (const l of shape) for (const c of l) c.push(runsOf(c[0], c[1]));
    const thick = shape.flat().map((c) => Math.abs(c[2])).filter((v) => v > 0.02).sort((a, b) => a - b), stem = thick[Math.floor(thick.length * 0.35)] || 0; for (const l of shape) for (const c of l) c[2] = clamp(c[2], -stem, stem);
    if (shapes.size > 300) shapes.clear();
    shapes.set(key, shape); return shape;
  }
  /** Adds a letter to the path being drawn, every corner put where `bend(x, y)` says. */
  const trace = (g, shape, bend) => { for (const l of shape) { for (let i = 0; i < l.length; i++) { const p = bend(l[i][0], l[i][1], l[i][2]); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.closePath(); } };
  /** On a tall screen words that share a beat go under each other, so no letter gets thinner than it has to. */
  function storeys(list, tall, most = 6) {
    const rows = [[]]; let n = -1; for (const o of list) { const row = rows[rows.length - 1]; if (tall && o.n !== n && row.length > 1 && row.length + o.of > most) rows.push([]); n = o.n; rows[rows.length - 1].push(o); }
    return rows.map((row) => row.map((o, i) => (i ? o : { ...o, gap: false })));
  }
  /** Letters side by side across a width of 1: where each one's ink starts and how wide it is. */
  function setLine(q, tight = 0.05) { let x = 0; const run = q.list.map((o) => { x += o.gap ? 0.2 : 0; const c = { q: o, shape: outline(o, q.font), x, w: o.ratio }; x += o.ratio + tight; return c; }), all = x - tight; run.forEach((c) => { c.x /= all; c.w /= all; }); run.wide = all; run.lone = run.length === 1 && run[0].q.thin; return run; }

  /* ---------- Levels ---------- */
  // Every letter is a bar of an equaliser. The next word comes up through the floor and shoves this one out at the top.
  function levels(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), calm = !env.mood.knock, sets = runs(env, words, 9), LEAD = 0.17, keep = tall ? 0.3 : 0, pace = calm ? 0.62 : 0.25, seed = Math.floor(roll() * 99);
    const items = sets.map((s, i) => { const q = glyphs(s.words, stout(env, i), (W / H) * (tall ? 2 : 1.6)), rows = storeys(q.list, tall); return { ...s, ...q, rows, list: rows.flat(), ink: palette(env, i), i }; });
    const height = (it, j, t) => {
      const q = it.list[j], u = t - it.t, k = Math.floor(u / pace), v = u / pace - k, aim = (n) => (n < 0 ? 1 : 0.42 + 0.34 * (0.5 + 0.5 * Math.sin(j * 1.25 + n * 1.7 + seed)) + 0.3 * wild(j + it.i * 13, n + seed));
      // Up fast, down slowly, over and over.
      const drop = calm ? 0 : 0.2, from = aim(k - 1) * (1 - drop), to = aim(k), p = calm ? inOut(v) : spring(v * pace, 24, 0.06);
      let h = lerp(from, to, p) * (1 - drop * v * v); h = lerp(1, h, out(u / 0.22));
      // A long note leans on the letters one by one until they're all jammed against the ceiling.
      const w = q.word, long = w.end - w.start; if (long > 0.8) { const at = t - w.start - long * (0.1 + (0.62 * q.k) / q.of), hold = at > 0 ? spring(at, 16, 0.12) * (1 - out((t - w.end) / 0.35)) : 0; h = lerp(h, 0.985 + (calm ? 0.01 : 0.018) * Math.sin(t * (calm ? 4 : 31) + j * 2), hold); }
      return clamp(h, 0.2, 1);
    };
    return (g, t) => {
      const now = latest(sets, t, LEAD), arrive = (i) => (i < items.length ? land(t - items[i].t, i ? LEAD : 0.16) : 0), top = (i) => (i >= items.length ? H : lerp(H, i ? H * keep * (1 - arrive(i + 1)) : 0, arrive(i)));
      flood(g, W, H, items[Math.max(0, now - (tall ? 2 : 1))].ink.bg);
      for (let i = Math.max(0, now - 2); i <= now; i++) {
        const it = items[i], y0 = top(i), y1 = top(i + 1), R = y1 - y0; if (R < 2) continue;
        const u = t - it.t, c = it.ink, start = i ? y0 : -H, high = y1 - start + (i === now ? H : 0);
        g.fillStyle = c.bg; g.fillRect(-W, start, W * 3, high);
        env.encore?.(g, "wall", c.bg, [-W, start, W * 3, high]);
        // Lanes. Letters of a drawn-out note push their way in as they come.
        const air = m * 0.013; ready(g, it.font); let first = 0, ceil = y0; const room = it.rows.map((row) => clamp(row[0].t - it.t < 0.02 ? 1 : spring(t - row[0].t + 0.08, 15, 0.12), 0, 1.2)), rooms = room.reduce((a, b) => a + b, 0);
        it.rows.forEach((row, n) => {
          const at = first, born = row.map((q) => (q.t - it.t < 0.02 ? 1 : spring(t - q.t + 0.06, 17, 0.11))), size = row.map((q, j) => Math.max(0, born[j]) * Math.min(q.ratio ** 0.75, 1.1)), gaps = row.map((q) => (q.gap ? m * 0.045 : 0)), sum = size.reduce((a, b) => a + b, 0), space = gaps.reduce((a, b) => a + b, 0), unit = Math.min((W * 0.91 - space) / sum, H * 0.95); first += row.length;
          const high = (R * room[n]) / rooms, pad = Math.min(high * 0.02, H * 0.014), base = ceil + high - pad, full = high - pad * 2, cap = m * 0.02, step = m * 0.042; let x = (W - unit * sum - space) / 2;
          row.forEach((q, k) => {
            const j = at + k; x += gaps[k]; const wide = size[k] * unit, w = wide - air, lx = x + air / 2; x += wide; if (w < 1) return;
            const lv = height(it, j, t), h = full * lv; let peak = 0; if (u > 0.05) for (let s = 0; s < 7; s++) { const back = s * 0.06; if (u > back) peak = Math.max(peak, height(it, j, t - back) - back * back * 2.6); }
            // The lamps that aren't lit, and the marker that hangs where the bar last got to.
            const crown = base - full * Math.max(peak, lv); g.fillStyle = c.faint; for (let y = ceil + pad; y < crown - cap * 2.2 - step * 0.5; y += step) g.fillRect(lx, y, w, step * 0.55);
            if (peak && full > H * 0.12) { g.fillStyle = c.pop; g.fillRect(lx, crown - cap * 1.55, w, cap); }
            g.fillStyle = c.ink; stamp(g, q, lx, base - h, w, h);
          }); ceil += high;
        });
      }
    };
  }

  /* ---------- Lens ---------- */
  // The word is always as big as the screen. Whichever letter is being sung takes nearly all of it.
  function lens(env, words) {
    const { W, H } = env, tall = H > W, m = Math.min(W, H), sets = runs(env, words, 9), LEAD = 0.18, L = tall ? H : W, calm = !env.mood.knock;
    const items = sets.map((s, i) => {
      const q = glyphs(s.words, stout(env, i), tall ? 5 : (W / H) * 1.9), keys = q.list.map((o) => Math.max(o.t, o.word.start + ((o.word.end - o.word.start) * 0.86 * o.k) / o.of));
      return { ...s, ...q, keys, ink: palette(env, i), base: q.list.map((o) => (tall ? 1 : clamp(o.ratio, 0.35, 1.2) ** 0.6)) };
    });
    const eye = (it, t) => { const k = it.keys; let i = 0; while (i < k.length - 1 && t >= k[i + 1]) i++; if (i === k.length - 1) return i; const p = (t - k[i]) / (k[i + 1] - k[i]); return i + clamp(p) - (calm ? 0 : 0.09 * Math.sin(clamp(p) * TAU)); };
    return (g, t) => {
      const now = latest(sets, t, LEAD); flood(g, W, H, items[Math.max(0, now - 1)].ink.bg); 
      const come = now ? land(t - items[now].t, LEAD) : 1;
      for (let i = Math.max(0, now - 1); i <= now; i++) {
        const it = items[i], share = i === now ? come : 1 - come; if (share < 0.003) continue;
        const u = t - it.t, span = L * share, n = it.list.length, x0 = i === now ? L - span : 0, over_ = t - it.end, idle = clamp(over_ / 0.5);
        // Afterwards the bulge swims back through the word instead of stopping.
        const f = eye(it, t) - idle * (n - 1) * (0.5 - 0.5 * Math.cos(over_ * 1.5)), force = spring(u + 0.05, 13, 0.15) * (1 - 0.35 * idle) * Math.min(1, n / 3), born = it.list.map((q) => (q.t - it.t < 0.02 ? 1 : clamp((t - q.t + 0.05) / 0.12)));
        const size = it.list.map((q, j) => born[j] * it.base[j] * (1 + n * 0.34 * force * Math.exp(-(((j - f) / 0.72) ** 2)) + 0.12 * Math.sin(t * 2.3 - j * 0.9))), gap = 0.22, gaps = it.list.map((q) => (q.gap ? gap : 0)), sum = size.reduce((a, b) => a + b, 0) + gaps.reduce((a, b) => a + b, 0), unit = span / sum;
        const pane = tall ? [-W, i === now && i ? x0 : -H, W * 3, i === now ? H * 3 : H + span] : [i === now && i ? x0 : -W, -H, i === now ? W * 3 : W + span, H * 3];
        g.fillStyle = it.ink.bg; g.fillRect(...pane); env.encore?.(g, "tile", it.ink.bg, pane);
        g.fillStyle = it.ink.ink; ready(g, it.font); let x = x0; const air = Math.min(m * 0.02, unit * 0.12) / 2;
        it.list.forEach((q, j) => {
          x += gaps[j] * unit; const wide = size[j] * unit * 0.965, a = L * 0.0175 + x * 0.965 + air, w = wide - air * 2; x += size[j] * unit;
          if (tall) { const across = W * (q.thin ? 0.4 : 0.95); stamp(g, q, (W - across) / 2, a, across, w); } else { const thick = q.thin ? Math.min(w, H * 0.42) : w; stamp(g, q, a + (w - thick) / 2, H * 0.022, thick, H * 0.956); }
        });
      }
    };
  }

  /* ---------- Slices ---------- */
  // One word, the size of the screen, cut into bands that never quite line up for long.
  // On a tall screen a word is printed as many times as fit, or it would turn into a bar code.
  /** The part of a loop between two lines across (or down) the screen. */
  function between(loop, axis, lo, hi) {
    for (const [at, s] of [[lo, 1], [hi, -1]]) { const res = []; for (let i = 0; i < loop.length; i++) { const p = loop[i], q = loop[(i + 1) % loop.length], a = (p[axis] - at) * s, b = (q[axis] - at) * s; if (a >= 0) res.push(p); if (a * b < 0) { const u = a / (a - b); res.push([lerp(p[0], q[0], u), lerp(p[1], q[1], u)]); } } loop = res; if (!loop.length) break; }
    return loop;
  }
  function slices(env, words) {
    const { W, H, roll } = env, tall = H > W, m = Math.min(W, H), calm = !env.mood.knock, sets = runs(env, words, 7, 0.3), LEAD = calm ? 0.42 : 0.24;
    const items = sets.map((s, i) => {
      const name = stout(env, i), q = glyphs(s.words, name, (W / H) * 1.6), lines = storeys(q.list, tall, 7).map((list) => setLine({ list, font: q.font }, 0.13)), widest = Math.max(...lines.map((l) => l.wide)), most = Math.max(...lines.map((l) => l.length)), times = clamp(Math.round(((H / W) * widest) / lines.length / 2.5), 1, 5), print = Array.from({ length: times }, () => lines).flat(), up = i % 3 === (env.lean ? 1 : 2), n = (tall && !up ? 8 : 5) + Math.floor(roll() * 3), across = up ? W : H;
      const parts = Array.from({ length: n }, () => 0.5 + roll()), all = parts.reduce((a, b) => a + b, 0), loops = []; let at = 0;
      print.forEach((line, k) => { const h = H / print.length, many = print.length > 1, top = h * k + m * (many ? 0.014 : 0.024), tallness = h - m * (many ? 0.028 : 0.048); for (const c of line) for (const l of c.shape) loops.push(l.map(([x, y]) => [W * (0.5 + 0.96 * Math.min(line.lone ? 0.42 : 1, (line.wide * h * 1.7) / W) * (c.x + c.w * x - 0.5)), top + tallness * y])); });
      const bands = parts.map((p, j) => { const a = (at / all) * across, z = ((at + p) / all) * across, path = new Path2D(); at += p; for (const l of loops) { const cut = between(l, up ? 0 : 1, a - 0.4, z + 0.4); cut.forEach(([x, y], q) => (q ? path.lineTo(x, y) : path.moveTo(x, y))); path.closePath(); } return { a, z, path, late: (roll() - 0.45) * 0.09, dir: (j + env.lean) % 2 ? 1 : -1 }; });
      return { ...s, bands, up, play: up ? 1 : clamp(5 / most, 0.4, 1), ink: palette(env, i) };
    });
    const paint = (g, it, t) => {
      const u = t - it.t, { up } = it, L = up ? H : W, long = it.held > 0.8 ? clamp((u - 0.12) / 0.3) * (1 - clamp((t - it.end) / 0.3)) : 0, all = it.bands.every((b) => u >= b.late); if (all) { flood(g, W, H, it.ink.bg); env.encore?.(g, "fold", it.ink.bg); }
      it.bands.forEach((b, j) => {
        const v = u - b.late, p = land(v, LEAD, 2.6); if (p <= 0) return;
        // Afterwards a slow wave keeps going down through them, and a long note makes it a big one. The middle hardly moves, so there's always something to read.
        const calmest = 0.3 + 0.7 * Math.abs((2 * j) / Math.max(1, it.bands.length - 1) - 1), wave = calmest * it.play * clamp(v / 0.4) * L * 0.013 * Math.sin(t * 2.6 - j * 0.6), kick = v > 0 ? -b.dir * it.play * L * (calm ? 0.012 : 0.034) * Math.exp(-v / 0.11) * Math.sin(v * 21) : 0, pull = calmest * it.play * long * L * 0.062 * Math.sin((u - 0.12) * (calm ? 2.4 : 4.2) - j * 0.62), off = b.dir * (calm ? 1 - inOut(clamp(1 + v / LEAD)) : 1 - p) * L * 1.12 + wave + kick + pull;
        const bar = (o, more) => { const a = j ? b.a : -L * 0.1, z = j < it.bands.length - 1 ? b.z + 0.5 : b.z + L * 0.1; const strip = up ? [a, o - more, z - a, L + more * 2] : [o - more, a, L + more * 2, z - a];
          g.fillRect(...strip); env.encore?.(g, "fold", it.ink.bg, strip);
        };
        if (!all) { g.fillStyle = it.ink.bg; bar(v < 0 ? off : 0, v < 0 ? L * 0.04 : L * 0.1); } g.fillStyle = it.ink.ink;
        // What slides off one side comes back in on the other.
        for (const o of v < 0 ? [off] : [off, off - L, off + L]) { if (Math.abs(o) > L * 1.08) continue; g.save(); up ? g.translate(0, o) : g.translate(o, 0); g.fill(b.path); g.restore(); }
      });
    };
    return (g, t) => { const now = latest(sets, t, LEAD + 0.05), u = t - items[now].t; if (u < 0.08) { flood(g, W, H, items[Math.max(0, now - 1)].ink.bg); if (now) paint(g, items[now - 1], t); } paint(g, items[now], t); };
  }

  /* ---------- Flag ---------- */
  // A poster printed on cloth. It always fills the cloth: the row being sung shoulders the others aside.
  function flag(env, words) {
    const { W, H } = env, tall = H > W, m = Math.min(W, H), calm = !env.mood.knock, size = words.map((w) => says(w).length + 0.7), sum = size.reduce((a, b) => a + b, 0), most = clamp(Math.round(tall ? sum / 5.2 : sum / 9), 1, tall ? 7 : 4), rows = [[]];
    let fill = 0; words.forEach((w, i) => { if (rows[rows.length - 1].length && fill + size[i] / 2 > (sum / most) && rows.length < most) { rows.push([]); fill = 0; } fill += size[i]; rows[rows.length - 1].push(i); });
    const looks = [stout(env, 0), stout(env, 1)], set = rows.map((r, n) => ({ t: words[r[0]].start, ink: palette(env, n), cells: r.map((i) => { const w = { ...words[i], tuck: false }, line = setLine(glyphs([w], looks[n % 2], ((W * 0.9) / r.length) / ((H * 0.9) / Math.min(rows.length, 2.2)))); return { w, i, line, wide: Math.max(0.7, line.wide) }; }) }));
    const A = m * (tall ? 0.034 : 0.036) * (calm ? 0.85 : 1), k1 = TAU / Math.max(W * 0.62, m * 1.05), speed = calm ? 1.9 : 3.1, ph = env.phase, slant = 0.36, from = -W * 0.1 - slant * H * 0.6, span = W * 1.2 + slant * H * 1.2, N = 150, live = (u) => (u < -0.13 ? 0 : 0.85 * land(u, 0.13) + 0.15 * spring(u, 15, 0.15)), middle = [];
    set.forEach((r) => { const total = r.cells.reduce((s, c) => s + c.wide, 0); let x = 0; r.cells.forEach((c) => { middle[c.i] = W * ((x + c.wide / 2) / total); x += c.wide; }); });
    // Height of the cloth along its folds. Every word that's printed sends a ripple out both ways.
    const heave = (x, t) => { let v = Math.sin(x * k1 - t * speed + ph) + 0.42 * Math.sin(x * k1 * 2.17 - t * speed * 1.45 + 1.7) + 0.16 * Math.sin(x * k1 * 4.3 - t * speed * 2.1); for (let i = 0; i < words.length; i++) { const u = t - words[i].start; if (u < 0 || u > 1.6) continue; const d = Math.abs(x - middle[i]) - u * W * 1.05; v += (calm ? 0.55 : 1.15) * Math.exp(-u / 0.5) * Math.exp(-((d / (W * 0.13)) ** 2)) * Math.cos((d / W) * 21); } return v; };
    const lit = (i, t) => { const w = words[i], next = words[i + 1], u = t - w.start; if (u < -0.13) return 0; const off = next ? t - next.start + 0.13 : -1; return land(u, 0.13) * (0.8 + 0.2 * spring(u, 14, 0.16)) * (1 - out(off / 0.2)) * (1 + 0.5 * clamp(w.end - w.start - 0.6, 0, 1.4) * out(u / Math.max(0.3, w.end - w.start))); };
    return (g, t) => {
      const lift = new Float32Array(N + 1), pull = new Float32Array(N + 1); for (let i = 0; i <= N; i++) { const x = from + (i / N) * span; lift[i] = heave(x, t); pull[i] = Math.cos(x * k1 - t * speed + ph) * m * 0.024; }
      const bend = (x, y) => { const u = clamp((x + slant * (y - H / 2) - from) / span, 0, 0.9999) * N, i = Math.floor(u), f = u - i; return [x + lerp(pull[i], pull[i + 1], f), y + lerp(lift[i], lift[i + 1], f) * A]; };
      // A box on the cloth, its edges bent along with it.
      const patch = (x0, y0, x1, y1) => { const n = Math.max(2, Math.ceil(((x1 - x0) / W) * 40)); g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...bend(lerp(x0, x1, i / n), y0)); for (let i = 0; i <= 6; i++) g.lineTo(...bend(x1, lerp(y0, y1, i / 6))); for (let i = n; i >= 0; i--) g.lineTo(...bend(lerp(x0, x1, i / n), y1)); for (let i = 6; i >= 0; i--) g.lineTo(...bend(x0, lerp(y0, y1, i / 6))); g.fill();
        if (env.encore) { g.save(); g.clip(); env.encore(g, "paper", g.fillStyle); g.restore(); }
      };
      const X0 = -W * 0.1, X1 = W * 1.1, Y1 = H * 1.15, share = set.map((r) => Math.max(0, live(t - r.t)) * (0.62 + 1.5 * Math.max(0, ...r.cells.map((c) => lit(c.i, t))))), all = share.reduce((a, b) => a + b, 0) || 1, pad = m * 0.028, inset = m * 0.066; flood(g, W, H, set[0].ink.bg);
      env.encore?.(g, "paper", set[0].ink.bg);
      // On a tall screen a short poster is pasted up more than once, rather than stretched into stripes.
      const U = tall ? clamp(all * W * 0.5, H * 0.22, H) : H, more = U > H * 0.97 ? 0 : clamp(Math.ceil((H * 0.58) / U - 0.5), 0, 3); let y = H / 2 - U * (more + 0.5);
      for (let copy = -more; copy <= more; copy++) set.forEach((r, n) => {
        const h = (U * share[n]) / all; if (h < 0.5) return; const last = share.slice(n + 1).every((s) => s === 0) && copy === more, head = !n && copy === -more; if (!head) { g.fillStyle = r.ink.bg; patch(X0, y, X1, Y1); }
        const part = r.cells.map((c) => Math.max(0, live(t - c.w.start)) * (c.wide + 0.25) * (1 + 0.75 * lit(c.i, t))), total = part.reduce((a, b) => a + b, 0) || 1; let x = W * 0.02;
        r.cells.forEach((c, k) => {
          const w = (W * 0.96 * part[k]) / total, on = lit(c.i, t) > 0.3, top = y + (head ? inset : pad * 0.8), foot = y + h - (last ? inset : pad * 0.8), full = w - pad * 1.5, wide = c.line.lone ? Math.min(W * 0.42, full, (foot - top) * 0.6) : full, end = part.slice(k + 1).every((s) => !s);
          // The word being sung is printed the other way round.
          if (on && w > 1) { g.fillStyle = r.ink.ink; patch(k ? x : X0, head ? -H * 0.15 : y, end ? X1 : x + w, last ? Y1 : y + h); }
          if (wide > 2 && foot - top > 2) { g.fillStyle = on ? r.ink.bg : r.ink.ink; g.beginPath(); for (const o of c.line) { const p = c.w.over > 0.08 ? land(t - o.q.t, 0.2) : 1; if (p > 0.01) trace(g, o.shape, (a, b) => bend(x + pad * 0.75 + (full - wide) / 2 + wide * (o.x + o.w * a), foot - (foot - top) * (1 - b) * p)); } g.fill(); }
          x += w;
        });
        y += h;
      });
      // Whatever faces the light shines, whatever turns away goes dark.
      const S = 48, n = 1 + slant * slant, s = g.createLinearGradient(from, H / 2, from + span / n, H / 2 + (span * slant) / n);
      for (let i = 0; i <= S; i++) { const x = from + (i / S) * span, d = (heave(x + 6, t) - heave(x - 6, t)) / (12 * k1), v = clamp(d * 0.55, -1, 1); s.addColorStop(i / S, v > 0 ? `rgba(255,255,255,${(0.3 * v ** 1.6).toFixed(3)})` : `rgba(0,0,0,${(0.5 * Math.abs(v) ** 1.25).toFixed(3)})`); }
      g.fillStyle = s; g.fillRect(-W * 0.06, -H * 0.06, W * 1.12, H * 1.12);
    };
  }

  /* ---------- Inside ---------- */
  // Down into the stroke of a letter until its ink is all there is, and there's the next word, in there all along.
  const mul = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c], div = ([a, b], [c, d]) => { const n = c * c + d * d; return [(a * c + b * d) / n, (b * c - a * d) / n]; };
  const setRows = (g, level) => { for (const r of level.rows) { g.save(); g.translate(0, r.y); still(g, r.cut, r.w, r.h); g.restore(); } };
  /** The biggest place in the lettering where a frame the shape of the screen, perhaps turned, sees nothing but ink. */
  function hollow(level, W, H, S, z) {
    let best = null;
    for (const turn of level.turns) {
      // Turned back and squashed until that frame is a square: then it's just the biggest full square there is.
      z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, S, S); const c = Math.abs(Math.cos(turn)), d = Math.abs(Math.sin(turn)), kx = S / Math.max(level.w * c + level.h * d, ((level.w * d + level.h * c) * W) / H), ky = (kx * W) / H; z.setTransform(kx, 0, 0, ky, S / 2, S / 2); z.rotate(-turn); z.fillStyle = "#000"; setRows(z, level);
      const px = z.getImageData(0, 0, S, S).data, row = new Uint16Array(S + 1); let size = 0, bx = 0, by = 0;
      for (let y = 0; y < S; y++) { let diag = 0; for (let x = 0; x < S; x++) { const old = row[x + 1]; row[x + 1] = px[(y * S + x) * 4 + 3] > 248 ? Math.min(old, row[x], diag) + 1 : 0; diag = old; if (row[x + 1] > size) { size = row[x + 1]; bx = x; by = y; } } }
      if (size < 3) continue;
      const s = (size - 1.6) / kx / (W * 1.13), cx = (bx + 1 - size / 2 - S / 2) / kx, cy = (by + 1 - size / 2 - S / 2) / ky, cos = Math.cos(turn), sin = Math.sin(turn), score = s * (Math.abs(turn) > 1 ? 0.6 : 1 - 0.3 * Math.abs(turn));
      if (!best || score > best.score) best = { score, a: [s * cos, s * sin], c: [cx * cos - cy * sin, cx * sin + cy * cos] };
    }
    return best || { a: [0.02, 0], c: [0, 0] };
  }
  function inside(env, words, { shot }) {
    const { W, H, way } = env, tall = H > W, calm = !env.mood.knock, end = leaves(shot, words), sets = runs(env, words, 9, 0.28), S = 420, z = board(S, S).getContext("2d", { willReadFrequently: true });
    const far = (c, from) => { const to = light(from) > 0.5 ? "#000000" : "#ffffff"; for (let k = 0; k < 9 && Math.abs(light(c) - light(from)) < 0.45; k++) c = blend(c, to, 0.14); return c; }, rest = [way.ground, way.a, way.b].map((c) => far(c, way.hero)), tint = (k) => (k % 2 ? way.hero : rest[(k / 2) % 3]);
    // It opens inside its own first word.
    const deep = [sets[0], ...sets].map((s, i) => {
      const name = fat(env, i), lines = [[]]; for (const w of s.words) { const row = lines[lines.length - 1]; const n = row.reduce((n, x) => n + says(x).length, 0); if (tall && n > 1 && n + says(w).length > 5) lines.push([w]); else row.push(w); }
      const most = (H * (tall ? 0.82 : 0.86)) / lines.length, give = tall ? 5 : 3.6, rows = lines.map((row) => { const type = setType(row, name, true), cut = type.cut((W * 0.9) / most), stretch = type.text.length > 1 ? give : 1.5, k = Math.min((W * 0.9) / cut.w, (most * 0.95) / cut.h); return { cut, w: Math.min(W * (/^I$/i.test(type.text) ? 0.42 : 0.9), cut.w * k * stretch), h: Math.min(most * 0.95, cut.h * k * stretch) }; }), gap = H * 0.022, h = rows.reduce((a, r) => a + r.h + gap, -gap); let y = -h / 2; for (const r of rows) { r.y = y + r.h / 2; y += r.h + gap; }
      return { t: s.t, end: s.end, gap: s.gap, rows, w: Math.max(...rows.map((r) => r.w)), h, turns: [0, 0.16, -0.16, 0.34, -0.34, Math.PI / 2, -Math.PI / 2] };
    });
    for (const l of deep) { const q = hollow(l, W, H, S, z); l.a = q.a; l.fix = div(q.c, [1 - q.a[0], -q.a[1]]); l.c = q.c; l.log = [Math.log(Math.hypot(...q.a)), Math.atan2(q.a[1], q.a[0])]; }
    // How deep we are, in words. Slow while one is read, then a plunge that ends on the next one's beat.
    const last = deep[deep.length - 1], bye = end - last.t > 0.7 ? Math.max(end - 0.02, last.end + 0.25) : Infinity;
    const depth = (t) => {
      let k = 0; while (k < deep.length - 1 && t >= deep[k + 1].t) k++;
      const from = deep[k], next = deep[k + 1], u = t - from.t, goal = next ? next.t : bye, gap = goal - from.t, lead = !k ? 0.3 : Math.min(calm ? 0.95 : 0.52, gap * 0.5), p = goal < Infinity ? land(t - goal, lead, 2.1) * (next ? 0.93 : 1) : 0, creep = k ? -0.07 * Math.exp(-Math.max(0, u) / 0.09) + 0.055 * (1 - Math.exp(-Math.max(0, u) / 1.6)) : 0.35;
      return k + lerp(creep, 1, p);
    };
    return (g, t) => {
      const D = clamp(depth(t), 0, deep.length - 0.0001), k = Math.floor(D), p = D - k, l = deep[k], grow = Math.exp(-p * l.log[0]), turn = -p * l.log[1]; let a = [grow * Math.cos(turn), grow * Math.sin(turn)], q = mul(a, l.fix), o = [l.fix[0] - q[0], l.fix[1] - q[1]];
      flood(g, W, H, tint(k)); env.encore?.(g, "wall", tint(k)); g.translate(W / 2, H / 2);
      for (let i = k; i < deep.length && i < k + 4; i++) {
        const v = deep[i], big = Math.hypot(...a); if (big * v.w < 1.5) break;
        g.save(); g.transform(a[0], a[1], -a[1], a[0], o[0], o[1]); g.fillStyle = tint(i + 1); setRows(g, v); g.restore();
        const c = mul(a, v.c); o = [o[0] + c[0], o[1] + c[1]]; a = mul(a, v.a);
      }
    };
  }

  /* ---------- Tape ---------- */
  // Barrier tape, shot from wall to wall. The new one always goes over everything.
  function tape(env, words, { shot }) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), calm = !env.mood.knock, sets = runs(env, words, 8), side = env.lean ? 1 : -1;
    const roller = (s, thick, name, ink, most) => {
      const type = setType(s.words, name, true), h = thick * 0.74, cut = type.cut(Math.min(most / h, 3.4)), w = Math.min(most, ((h * cut.w) / cut.h) * 1.25), gap = thick * 0.62;
      return { cut, w, h, gap, ink, L: w + gap, thick };
    };
    const lean = (i) => { const steep = i % 3 === 1, a = tall ? (steep ? 0.98 : 0.5 + 0.12 * roll()) : steep ? 0.5 + 0.1 * roll() : 0.13 + 0.14 * roll(); return a * (i % 2 ? -side : side); };
    const items = sets.map((s, i) => { const angle = lean(i), chord = Math.min(W / Math.abs(Math.cos(angle)), H / Math.abs(Math.sin(angle)) || 1e9), thick = m * (tall ? 0.44 : 0.46) * (0.94 + 0.12 * roll()); return { ...s, angle, ...roller(s, thick, stout(env, i), palette({ ...env, lean: 1 }, i % 3), chord * 0.8), dir: i % 2 ? 1 : -1, away: (i % 2 ? 1 : -1) * (0.34 + 0.16 * roll()) }; });
    // Older tape that was already up when we got here.
    const old = Array.from({ length: tall ? 6 : 5 }, (_, k) => { const s = sets[(k * 2 + 1) % sets.length], dim = blend(way.ground, [way.a, way.b][k % 2], 0.5), thick = m * (0.13 + 0.1 * roll()); return { ...roller(s, thick, "any", { bg: dim, ink: blend(dim, way.ground, 0.72) }, thick * 5), angle: (tall ? 0.35 + 0.75 * roll() : 0.12 + 0.75 * roll()) * (k % 2 ? 1 : -1), x: W * (0.08 + (0.84 * ((k * 0.618 + env.phase) % 1))), y: H * ((k + 0.5) / (tall ? 6 : 5)), run: (k % 2 ? 1 : -1) * m * (0.1 + 0.15 * roll()) }; });
    const R = Math.hypot(W, H) * 1.16, shade = blend(way.ground, "#000000", 0.75);
    // A stretch of tape from -R/2 to `tip`, running along by `shift`.
    const lay = (g, it, x, y, angle, scale, shift, from, tip, dark) => {
      g.save(); g.translate(x, y); g.rotate(angle); const T = it.thick * scale, L = it.L * scale, a = -R / 2, b = R / 2, x0 = lerp(a, b, from), x1 = lerp(a, b, tip);
      const c = Math.cos(angle), s = Math.sin(angle), d = T * 0.075; g.globalAlpha = dark; g.fillStyle = shade; g.fillRect(x0 + d * s, -T / 2 + d * c, x1 - x0, T); g.globalAlpha = 1;
      if (tip < 1 || from > 0) { g.beginPath(); g.rect(x0, -T, x1 - x0, T * 2); g.clip(); }
      g.fillStyle = it.ink.bg; g.fillRect(x0, -T / 2, x1 - x0, T); env.encore?.(g, "tile", it.ink.bg, [x0, -T / 2, x1 - x0, T]);
      g.fillStyle = it.ink.ink; const w = it.w * scale, h = it.h * scale, gap = it.gap * scale, o = (((shift - w / 2 - a) % L) + L) % L;
      for (let p = a + o - L; p < b; p += L) {
        // Off the screen, or not out yet.
        const cx = x + c * (p + L / 2), cy = y + s * (p + L / 2), far = (L / 2) + T; if (p + L < x0 || p > x1 || cx < -far || cx > W + far || cy < -far || cy > H + far) continue;
        g.save(); g.translate(p + w / 2, 0); still(g, it.cut, w, h); g.restore();
        // The slashes between one word and the next.
        g.beginPath(); for (let k = 0; k < 2; k++) { const q = p + w + gap * (0.3 + k * 0.3), e = T * 0.37; g.moveTo(q + T * 0.1, -e); g.lineTo(q + T * 0.23, -e); g.lineTo(q + T * 0.03, e); g.lineTo(q - T * 0.1, e); g.closePath(); } g.fill();
      }
      // A plastic shine along one edge, shade along the other.
      g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(x0, -T / 2, x1 - x0, T * 0.055); g.fillStyle = "rgba(0,0,0,.16)"; g.fillRect(x0, T * 0.42, x1 - x0, T * 0.08);
      g.restore();
    };
    return (g, t, age) => {
      flood(g, W, H, way.ground); const LEAD = calm ? 0.34 : 0.17, now = latest(sets, t, LEAD); let hum = 0; if (!calm) for (const s of sets) { const u = t - s.t; if (u > 0 && u < 0.7) hum += Math.exp(-u / 0.12) * Math.sin(u * 44); }
      env.encore?.(g, "hall", way.ground);
      old.forEach((it, k) => lay(g, it, it.x + hum * m * 0.008 * (k % 2 ? 1 : -1), it.y, it.angle, 1, it.run * (t - sets[0].t) , 0, 1, 0.22));
      for (let i = Math.max(0, now - 4); i <= now; i++) {
        const it = items[i], u = t - it.t, tip = calm ? out(clamp(1 + u / LEAD)) : land(u, LEAD, 1.7); if (tip <= 0) continue;
        // Pushed aside and thinner with every one that comes after.
        let gone = 0; for (let k = i + 1; k <= now; k++) gone += k === i + 1 ? spring(t - items[k].t + 0.08, 12, 0.14) : 0.35 * out((t - items[k].t + 0.08) / 0.4);
        const scale = 1 + 0.09 * (u > 0 ? Math.exp(-u / 0.12) * Math.cos(u * 22) : 0) + (i === now ? 0.05 * out(u / 2) : 0) - 0.4 * Math.min(1, gone) - 0.12 * Math.max(0, gone - 1), off = it.away * Math.min(1.7, gone) * (tall ? H * 0.5 : H * 0.62), sn = Math.sin(it.angle), cs = Math.cos(it.angle), twang = i < now ? hum * m * 0.014 * (i % 2 ? 1 : -1) : 0;
        // It starts with the word in the middle of the screen, then runs. A long note keeps it racing.
        const long = clamp((it.held - 0.7) / 0.5), v = Math.max(0, u), dur = Math.max(0.3, it.end - it.t), shift = it.dir * m * ((calm ? 0.09 : 0.2) * v + long * (calm ? 0.35 : 1.15) * (Math.min(v, dur) ** 2 / (Math.min(v, dur) + 0.5) + 0.35 * out((v - dur) / 0.6)));
        lay(g, it, W / 2 - sn * (off + twang), H / 2 + cs * (off + twang), it.angle + gone * 0.05 * it.dir, scale, shift, it.dir > 0 ? 0 : 1 - tip, it.dir > 0 ? tip : 1, 0.3);
      }
    };
  }

  /* ---------- Taffy ---------- */
  // A lump of toffee, pulled between the top and the bottom of the screen. It's squashed back into a lump for the next word.
  function taffy(env, words) {
    const { W, H } = env, tall = H > W, m = Math.min(W, H), calm = !env.mood.knock, sets = runs(env, words, 6, 0.32), N = 40, LEAD = 0.06;
    const items = sets.map((s, i) => { const q = glyphs(s.words, stout(env, i), (W / H) * 1.8), rows = storeys(q.list, tall), ink = palette(env, i), dark = light(ink.bg) > 0.3; return { ...s, ink, rows: rows.length, lines: rows.map((row) => row.map((o) => ({ q: o, shape: outline(o, q.font), size: clamp(o.ratio, 0.3, 1.2) ** 0.8, gap: o.gap ? m * 0.05 : 0 }))), under: dark ? blend(ink.bg, "#000000", 0.38) : blend(ink.bg, ink.pop, 0.6), neck: blend(ink.ink, ink.pop, 0.35) }; });
    // Where each letter has been pulled to: the lines its edges follow, from top to bottom.
    const pull = (it, t) => {
      const u = t - it.t, bye = t - it.next, long = Math.max(0.35, (Number.isFinite(it.next) ? Math.min(it.next, it.end + 0.5) : it.end + 0.3) - it.t), lump = bye > -0.17 ? 1 - 0.9 * out((bye + 0.17) / 0.11) : 1;
      const room = it.lines.map((l) => clamp(l[0].q.t - it.t < 0.02 ? 1 : spring(t - l[0].q.t + 0.08, 15, 0.12), 0, 1.2)), rooms = room.reduce((a, b) => a + b, 0); let from = 0;
      return it.lines.flatMap((cells, row) => { const born = cells.map((c) => (c.q.t - it.t < 0.02 ? 1 : Math.max(0, spring(t - c.q.t + 0.06, 17, 0.11)))), gaps = cells.reduce((a, c) => a + c.gap, 0), sum = cells.reduce((a, c, j) => a + c.size * born[j], 0), high = (H * room[row]) / rooms, centre = from + high / 2, unit = Math.min((W * 0.95 - gaps) / sum, H * (tall ? 0.6 : 0.8)), base = tall ? Math.min(high * 0.62, unit * 1.9) : H * 0.44; let x = (W - sum * unit - gaps) / 2; from += high;
      return cells.map((c, j) => {
        const slim = /[NMWKXZVAY]/.test(c.q.c); // slanted strokes turn into other letters if they're thinned as far
        x += c.gap; const wide = c.size * born[j] * unit, cx = x + wide / 2; x += wide; const lead = u - (c.q.t - it.t), late = lead - 0.04 - 0.05 * wild(j, 5); if (lead < -LEAD || wide < 1) return null;
        // From lump to letter on the beat, then taken to both edges of the screen, no two letters alike.
        const pop = lead < 0 ? 0.12 + 0.88 * (1 + lead / LEAD) ** 0.8 : 1 + 0.22 * Math.exp(-lead / 0.13) * Math.sin(lead * 24), far = late > 0 ? (1 - Math.exp(-late / Math.min(0.5, long * 0.3))) * lerp(0.62, 1, inOut((lead - Math.max(0.3, (c.q.word.end - c.q.t) * 0.7)) / 0.6)) : 0, slow = calm ? 1.7 : 2.8, ends = [0, 1].map((e) => clamp(far * (0.87 + 0.15 * Math.sin(t * slow + j * 1.7 + e * 2.4) + 0.1 * wild(j, e)), 0, 1.03));
        const mid = centre, reach = high / 2 - H * 0.012, top = mid - lerp((base / 2) * pop, reach, ends[0]) * lump, low = mid + lerp((base / 2) * pop, reach, ends[1]) * lump, S = Math.max(0, (low - top) / base - 1);
        // The middle gives most and goes thin. The longer it hangs, the more of it sinks to the bottom.
        const droop = 1 - 0.32 * out(late / 2.2), bow = Math.min(m * 0.05, 0.2 * wide) * clamp(S) * Math.sin(t * (calm ? 1.5 : 2.5) + j * 1.1) + (lead > 0 ? 0.06 * wide * Math.exp(-lead / 0.2) * Math.sin(lead * 20 + j) : 0), Y = new Float32Array(N + 1), X = new Float32Array(N + 1), K = new Float32Array(N + 1), thin = new Float32Array(N + 1); let all = 0;
        for (let i = 0; i <= N; i++) { const b = Math.sin(Math.PI * (i / N) ** droop) ** 2; X[i] = cx + bow * b; K[i] = (wide - m * 0.014) * lerp(1, slim ? 0.96 : 0.9, clamp(b * S)); thin[i] = (slim ? 0.14 : 0.62) * clamp(b * S * 0.95); if (i) all += 0.4 + Math.min(4, S * 2.4) * b; Y[i] = all; }
        for (let i = 0; i <= N; i++) Y[i] = top + ((low - top) * Y[i]) / all;
        return { shape: c.shape, bend: (a, b, half) => { const v = clamp(b, 0, 0.9999) * N, i = Math.floor(v), f = v - i; return [lerp(X[i], X[i + 1], f) + (a + half * lerp(thin[i], thin[i + 1], f) - 0.5) * lerp(K[i], K[i + 1], f), lerp(Y[i], Y[i + 1], f) + (b < 0 ? b : b > 1 ? b - 1 : 0) * base]; } };
      }); });
    };
    return (g, t) => {
      const now = latest(sets, t, LEAD), it = items[now], u = t - it.t, open = now ? clamp((u + LEAD) / 0.2) : 1; flood(g, W, H, items[now ? now - 1 : 0].ink.bg);
      // The new colour opens like an eye from where the lump was.
      if (now) { g.fillStyle = it.ink.bg; const h = H * 0.62 * out(open); g.fillRect(-W * 0.2, H / 2 - h, W * 1.4, h * 2); }
      env.encore?.(g, "print", it.ink.bg);
      if (u < -LEAD) return;
      const bends = pull(it, t), d = m * 0.02, f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0.1, it.ink.ink); f.addColorStop(0.5, it.neck); f.addColorStop(0.9, it.ink.ink);
      for (const [dx, dy, c] of [[d * 0.8, d, it.under], [0, 0, f]]) { g.save(); g.translate(dx, dy); g.fillStyle = c; g.beginPath(); for (const b of bends) if (b) trace(g, b.shape, b.bend); g.fill(); g.restore(); }
    };
  }

  // How well each suits `n` words in `len` seconds, the longest of them held for `held`.
  const odds = {
    levels: ({ n, len, held, letters, latin }) => (latin && n <= 9 && letters >= 3 && len > 0.7 ? 2 + (held > 0.8 ? 1 : 0) : 0),
    lens: ({ n, len, held, letters, latin }) => (latin && n <= 7 && letters >= 4 && len / n > 0.28 ? 1.8 + (held > 0.7 ? 1 : 0) : 0),
    slices: ({ n, len, latin }) => (latin && n >= 2 && n <= 9 && len > 0.9 ? 2.2 : 0),
    flag: ({ n, len, latin }) => (latin && n >= 3 && len > 1 ? 2.2 : 0),
    inside: ({ n, len, latin }) => (latin && n >= 3 && n <= 10 && len / n > 0.34 && len > 1.1 ? 2.8 : 0),
    tape: ({ n, len, held }) => (n >= 2 && n <= 10 && len > 0.9 ? 2 + (held > 1 ? 0.5 : 0) : 0),
    taffy: ({ n, held, letters, latin }) => (latin && letters >= 2 && held > 0.7 && n <= 7 ? 3.6 : latin && n <= 4 && letters >= 4 ? 0.7 : 0),
  };
  return { scenes: { levels, lens, slices, flag, inside, tape, taffy }, odds, busy: ["levels", "lens", "slices", "flag", "inside", "tape", "taffy"], full: true };
});
