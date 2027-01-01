// A signature each for seven warmer genres, scenes nobody else has: a wall of sound for Dreamy, a paper lantern for Quiet,
// pillars of light for R&B, a sleeve that turns on the offbeat for Jazz, swelling posters for Groovy, a hand-printed page for
// Indie and a painted wall for Country.
(() => {
  "use strict";
  /* ---------- What they share. Nothing here touches the page until a scene is built. ---------- */
  const TAU = Math.PI * 2, clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x)), lerp = (a, b, p) => a + (b - a) * p;
  const veil = (hex, a) => `rgba(${[1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)).join()},${a})`;
  const opposite = (hex) => `#${[1, 3, 5].map((k) => (255 - parseInt(hex.slice(k, k + 2), 16)).toString(16).padStart(2, "0")).join("")}`;
  /** A steady random number, 0 to 1, for a place in a pattern. */
  const chance = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  /** Sets off early, speeds up, arrives exactly on time, goes a little too far and comes back. */
  const land = (u, early = 0.16, over = 0.1, settle = 0.1) => (u <= -early ? 0 : u < 0 ? ((u + early) / early) ** 2.3 : 1 + over * Math.exp(-u / settle) * Math.sin(u * 21));
  /** The unhurried version: nearly there on time, and still arriving for a while after. */
  const ease = (u, early = 0.4, late = 0.7) => { const p = clamp((u + early) / (early + late)); return 1 - (1 - p) ** 5; };
  /** Which item is being sung, counting it from `early` seconds before. */
  const nowAt = (items, t, early) => { let i = 0; while (i < items.length - 1 && t >= items[i + 1].start - early) i++; return i; };
  /** How far a long note has been stretched, 0 to 1. It lets go when the voice does. */
  const pull = (words, t) => { let v = 0; for (const w of words) { const long = w.end - w.start; if (long > 0.5 && t > w.start) v = Math.max(v, clamp((long - 0.3) / 1.2) * (1 - (1 - clamp((t - w.start) / long)) ** 2) * Math.exp(-Math.max(0, t - w.end) / 0.3)); } return v; };
  /** Every word gives a push that dies away. */
  const push = (words, t, fade = 0.3) => { let v = 0; for (const w of words) if (t > w.start) v = Math.max(v * 0.5, Math.exp(-(t - w.start) / fade)); return v; };

  /* Lettering as outlines, so it can be bent into any shape and given sides. The browser won't hand over the curves
     of a typeface, so each letter is drawn once and its edge walked round. */
  const drawn = new Map(); let desk = null;
  const deskOf = () => (desk ||= document.createElement("canvas").getContext("2d", { willReadFrequently: true }));
  // Drop the points a straight line can do without.
  function thinned(p, from, to, slack, keep) {
    let far = 0, at = -1; const [ax, ay] = p[from], [bx, by] = p[to], dx = bx - ax, dy = by - ay, long = Math.hypot(dx, dy) || 1e-6;
    for (let i = from + 1; i < to; i++) { const d = long < 1e-3 ? Math.hypot(p[i][0] - ax, p[i][1] - ay) : Math.abs((p[i][0] - ax) * dy - (p[i][1] - ay) * dx) / long; if (d > far) { far = d; at = i; } }
    if (far > slack) { thinned(p, from, at, slack, keep); keep.push(p[at]); thinned(p, at, to, slack, keep); }
  }
  function glyph(font, s) {
    const key = `${font}|${s}`; if (drawn.has(key)) return drawn.get(key);
    const z = deskOf(), Q = 1.5; z.font = font; const m = z.measureText(s), l = Math.ceil(m.actualBoundingBoxLeft) + 3, a = Math.ceil(m.actualBoundingBoxAscent) + 3, w = Math.ceil((l + m.actualBoundingBoxRight + 3) * Q), h = Math.ceil((a + m.actualBoundingBoxDescent + 3) * Q), loops = [];
    if (w > 4 && h > 4 && w < 2400 && h < 2400) {
      z.canvas.width = w; z.canvas.height = h; z.setTransform(Q, 0, 0, Q, 0, 0); z.font = font; z.fillStyle = "#000"; z.fillText(s, l, a);
      const d = z.getImageData(0, 0, w, h).data, v = (i) => d[i * 4 + 3] - 127.5, next = new Int32Array(w * h * 2).fill(-1);
      // Each square of four pixels says which way the edge crosses it. The ink is always on the left.
      for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) {
        const i = y * w + x, k = (v(i) > 0 ? 1 : 0) | (v(i + 1) > 0 ? 2 : 0) | (v(i + w + 1) > 0 ? 4 : 0) | (v(i + w) > 0 ? 8 : 0); if (!k || k === 15) continue;
        const T = i * 2, L = T + 1, R = (i + 1) * 2 + 1, B = (i + w) * 2, go = (p, q) => (next[p] = q);
        if (k === 1) go(L, T); else if (k === 2) go(T, R); else if (k === 4) go(R, B); else if (k === 8) go(B, L); else if (k === 3) go(L, R); else if (k === 6) go(T, B); else if (k === 12) go(R, L); else if (k === 9) go(B, T);
        else if (k === 7) go(L, B); else if (k === 11) go(B, R); else if (k === 13) go(R, T); else if (k === 14) go(T, L); else if (k === 5) { go(L, T); go(R, B); } else { go(T, R); go(B, L); }
      }
      for (let e = 0; e < next.length; e++) {
        if (next[e] < 0) continue; const p = []; let c = e;
        while (next[c] >= 0) { const i = c >> 1, y = Math.floor(i / w), x = i - y * w, a0 = v(i), b0 = v(c & 1 ? i + w : i + 1), f = a0 / (a0 - b0); p.push([((c & 1 ? x : x + f) + 0.5) / Q - l, ((c & 1 ? y + f : y) + 0.5) / Q - a]); const n = next[c]; next[c] = -1; c = n; }
        if (p.length < 9) continue; let half = 0, far = 0; p.forEach(([x, y], i) => { const q = Math.hypot(x - p[0][0], y - p[0][1]); if (q > far) { far = q; half = i; } });
        const keep = [p[0]]; p.push(p[0]); thinned(p, 0, half, 0.18, keep); keep.push(p[half]); thinned(p, half, p.length - 1, 0.18, keep); loops.push(keep);
      }
    }
    if (drawn.size > 240) drawn.clear(); drawn.set(key, loops); return loops;
  }
  /** A cut of some words as loops of points, across and down from 0 to 1. `fine`: enough points to bend. */
  function lettering(cut, fine) {
    if (cut.loops) return cut.loops; const z = deskOf(), loops = [], letters = [];
    for (const l of cut.parts) {
      const k = l.k || 1; let run = "";
      Array.from(l.s).forEach((c, i) => {
        z.font = cut.font; const dx = z.measureText(run).width + (cut.track || 0) * i; run += c; if (!c.trim()) return; const n = letters.length, box = { t: l.t, x0: 1, x1: 0, y0: 1, y1: 0 }; letters.push(box);
        for (const loop of glyph(cut.font, c)) {
          const p = []; loop.forEach((q, j) => { const r = loop[(j + 1) % loop.length], X = (l.x + k * (dx + q[0]) + cut.l) / cut.w, Y = ((l.y || 0) + k * q[1] + cut.a) / cut.h, ex = (k * (r[0] - q[0])) / cut.w, ey = (k * (r[1] - q[1])) / cut.h, many = fine ? Math.max(1, Math.ceil(Math.max(Math.abs(ex) / 0.035, Math.abs(ey) / 0.12))) : 1; box.x0 = Math.min(box.x0, X); box.x1 = Math.max(box.x1, X); box.y0 = Math.min(box.y0, Y); box.y1 = Math.max(box.y1, Y); for (let s = 0; s < many; s++) p.push(X + (ex * s) / many, Y + (ey * s) / many); });
          loops.push({ n, p: Float32Array.from(p), q: new Float32Array(p.length) });
        }
      });
    }
    cut.letters = letters; return (cut.loops = loops);
  }
  /** Bend every point with `to(x, y, letter, o)`, which leaves its answer in o[0] and o[1]. */
  function bend(loops, letters, to) { const o = [0, 0]; for (const { n, p, q } of loops) for (let i = 0; i < p.length; i += 2) { to(p[i], p[i + 1], letters[n], o); q[i] = o[0]; q[i + 1] = o[1]; } }
  function trail(g, loops) { g.beginPath(); for (const { q } of loops) { g.moveTo(q[0], q[1]); for (let i = 2; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.closePath(); } }

  /** Finished lettering, w by h round the middle, holding quite still. (The kit's own keeps swaying, so a picture of it depends on when it was taken.) */
  function set(g, cut, w, h, stroke = 0) {
    g.save(); g.scale(w / cut.w, h / cut.h); g.translate(cut.l - cut.w / 2, cut.a - cut.h / 2); g.font = cut.font; g.textBaseline = "alphabetic"; g.lineWidth = stroke; g.lineJoin = "round"; const put = (s, x) => (stroke ? g.strokeText(s, x, 0) : g.fillText(s, x, 0));
    for (const l of cut.parts) { g.save(); g.translate(l.x, l.y || 0); g.scale(l.k || 1, l.k || 1); if (!cut.track) put(l.s, 0); else { let run = ""; Array.from(l.s).forEach((c, i) => { put(c, g.measureText(run).width + cut.track * i); run += c; }); } g.restore(); }
    g.restore();
  }

  /** Where each word of a cut sits, as { a: from, b: to, at: when }, across from 0 to 1. Small words stacked by a big one count as one with whatever they overlap. */
  function spans(cut) {
    const list = cut.parts.map((l) => ({ a: (l.x + cut.l) / cut.w, b: (l.x + (l.w || 0) + cut.l) / cut.w, at: l.t, end: l.trail || l.mid == null })).sort((x, y) => x.a - y.a), kept = [];
    for (const s of list) { const p = kept[kept.length - 1]; if (p && (s.a < p.b - 0.004 || Math.abs(s.at - p.at) < 0.02)) { p.b = Math.max(p.b, s.b); p.at = Math.min(p.at, s.at); } else kept.push({ ...s }); }
    return kept;
  }
  /** The same, with no gaps between them, for cutting a picture up. */
  const slices = (cut) => { const s = spans(cut).map((x) => ({ ...x })); s.forEach((x, i) => { const n = s[i + 1]; if (n) x.b = n.a = (x.b + n.a) / 2; }); s[0].a = -0.2; s[s.length - 1].b = 1.2; return s; };
  /** Gives words that share a row the whole of it from the start: the first one is stretched, and shoved along as the others turn up. */
  function seated(cut, t, most) {
    const seats = (cut.seats ||= spans(cut)); let all = 0; if (!cut.sat) { cut.sat = true; for (const l of cut.letters) { const mid = (l.x0 + l.x1) / 2; l.seat = seats.find((s) => mid < s.b + 0.004) || seats[seats.length - 1]; } for (const s of seats) { s.a = 1; s.b = 0; } for (const l of cut.letters) { l.seat.a = Math.min(l.seat.a, l.x0); l.seat.b = Math.max(l.seat.b, l.x1); } }
    seats.forEach((s, i) => { const n = seats[i + 1]; s.room = Math.max(0, s.b - s.a) + (n ? Math.max(0, n.a - s.b) : 0); s.p = clamp(land(t - s.at, 0.13, 0.1, 0.12), 0, 1.1); all += s.p * s.room; });
    const zoom = Math.min(1 / Math.max(0.05, all), most); let from = 0.5 - (all * zoom) / 2; for (const s of seats) { s.from = from; s.zoom = s.p * zoom; from += s.p * s.room * zoom; s.top = 0; s.tall = 1; s.high = 1; s.low = 0; }
    // Small words set one above the other share the height in the same way: the first has it all to itself.
    if (cut.text === null) for (const s of seats) { let y0 = 1, y1 = 0, Y0 = 1, Y1 = 0; const mine = cut.letters.filter((l) => l.seat === s), first = Math.min(...mine.map((l) => l.t)); for (const l of mine) { Y0 = Math.min(Y0, l.y0); Y1 = Math.max(Y1, l.y1); if (l.t < first + 0.02) { y0 = Math.min(y0, l.y0); y1 = Math.max(y1, l.y1); } } let a = y0, b = y1; for (const l of mine) { const p = clamp(land(t - l.t, 0.13, 0.1, 0.12)); a = Math.min(a, lerp(y0, l.y0, p)); b = Math.max(b, lerp(y1, l.y1, p)); } s.top = a; s.tall = Math.max(0.05, b - a); s.low = Y0; s.high = Y1 - Y0; }
  }
  const seatY = (y, l) => l.seat.low + ((y - l.seat.top) / l.seat.tall) * l.seat.high;
  const seat = (x, l) => l.seat.from + (x - l.seat.a) * l.seat.zoom;

  /* ---------- Dreamy: exposure ---------- */
  // Too much light on too much sound. The word is its own backdrop, over and over, smeared up the wall and coming towards you,
  // and every exposure slides into register just as it's sung. Then they drift apart again.
  Show.enrich("haze", ({ screen, setType, fit, gather, leave, face, board, blend, vivid, glow }) => {
    function exposure(env, words) {
      const { W, H, way, phase } = env, F = screen.h, tall = H > W, S = 7, fw = Math.ceil((W * 1.12) / S), fh = Math.ceil((F * 1.12) / S), sharp = Math.min(2, screen.dpr || 1);
      const hot = vivid(way.a, 350, 0.6, 0.25), warm = vivid(way.b, 32, 0.66, 0.2), deep = blend(vivid(way.ground, 300, 0.38, 0.17), "#0e0318", 0.6), pale = blend(hot, "#fffaf2", 0.94);
      const field = board(fw, fh), z = field.getContext("2d"), lamps = [hot, warm, blend(warm, "#ffffff", 0.45)].map((c) => glow(c));
      const sets = gather(words, tall ? 10 : 7, tall ? 0.4 : 0.55), early = leave(sets, 0.34), items = sets.map((b, i) => {
        // Thin letters would drown in this much light, so all of them are a little over-inked.
        const type = setType(b, face(env, i), false), f = fit(type, W * (tall ? 0.84 : 0.86), H * (tall ? 0.68 : 0.7), tall ? 5 : 1.75), pad = 8 + f.h * 0.05, wide = f.w + pad * 2, high = f.h + pad * 2, pic = board(wide * sharp, high * sharp), p = pic.getContext("2d");
        p.scale(sharp, sharp); p.translate(wide / 2, high / 2); p.fillStyle = p.strokeStyle = pale; set(p, f.cut, f.w, f.h); set(p, f.cut, f.w, f.h, 5);
        // The same word tiny, which is the same word out of focus: a little, a lot, and dragged up and down until it's only streaks.
        const tint = (s, c) => { const k = s.getContext("2d"); k.globalAlpha = 1; k.globalCompositeOperation = "source-in"; k.fillStyle = c; k.fillRect(0, 0, s.width, s.height); return s; };
        const blur = (soft, c, again = 1) => { const room = 14, w = wide / S, h = high / S, tiny = board((w + room * 2) / soft, (h + room * 2) / soft), k = tiny.getContext("2d"); k.imageSmoothingQuality = "high"; k.drawImage(pic, room / soft, room / soft, w / soft, h / soft); const s = board(w + room * 2, h + room * 2), q = s.getContext("2d"), r = soft * 0.45; q.imageSmoothingQuality = "high"; for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { q.globalAlpha = 0.36 * again; q.drawImage(tiny, dx, dy, s.width, s.height); } return Object.assign(tint(s, c), { w: s.width, h: s.height }); };
        const near = [blur(1.7, hot), blur(1.7, warm)], far = [blur(3.6, hot, 1.3), blur(3.6, warm, 1.3)];
        const streaks = board(wide / S, 90), k = streaks.getContext("2d"); for (let j = 0; j < 16; j++) { const h = 90 * (0.2 + 0.8 * (j / 15) ** 1.3); k.globalAlpha = 0.15; k.drawImage(near[0], 0, 45 - h / 2, streaks.width, h); } tint(streaks, blend(hot, "#ffffff", 0.1));
        return { type, start: type.start, f, pic, parts: slices(f.cut).map((s) => { const x = Math.max(0, pad + s.a * f.w); return [x, Math.min(wide, pad + s.b * f.w) - x, s.at]; }), wide, high, near, far, streaks, dark: blur(5.5, blend(deep, "#000000", 0.25), 2.2), side: i % 2 ? 1 : -1 };
      });
      return (g, t) => {
        const reach = fh * 0.55, cy = fh / 2, cx = fw / 2, held = pull(words, t), loud = push(words, t, 0.6), bent = 0.045 * Math.sin(t * 1.15 + phase) + 0.03 * held * Math.sin(t * 5);
        z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = "source-over"; z.globalAlpha = 1;
        const a = t * 0.12 + phase, wash = z.createLinearGradient(cx - Math.cos(a) * fw * 0.3, cy - fh * 0.62, cx + Math.cos(a) * fw * 0.3, cy + fh * 0.62); wash.addColorStop(0, deep); wash.addColorStop(0.42, blend(deep, hot, 0.5)); wash.addColorStop(0.72, blend(deep, blend(hot, warm, 0.45), 0.62)); wash.addColorStop(1, blend(deep, warm, 0.3)); z.fillStyle = wash; z.fillRect(0, 0, fw, fh);
        env.encore?.(z, "hall", deep);
        z.globalCompositeOperation = "screen";
        lamps.forEach((l, k) => { const big = Math.max(fw, fh) * (0.85 + 0.2 * Math.sin(t * 0.31 + k)); z.globalAlpha = (0.26 + 0.1 * Math.sin(t * 0.5 + k * 2)) * (k === 2 ? 0.5 + 0.7 * loud : 1); z.drawImage(l, cx + Math.sin(t * 0.21 + k * 2.1 + phase) * fw * 0.42 - big / 2, cy + Math.cos(t * 0.17 + k * 1.7 + phase) * fh * 0.4 - big / 2, big, big); });
        const seen = items.map((it, i) => { const next = items[i + 1], since = t - it.start, on = ease(since, early[i], 0.3), gone = next ? ease(t - next.start, early[i + 1] * 0.55, 0.3) : 0; return { it, since, on, gone, much: on * (1 - gone) }; }).filter((s) => s.since > -0.34 && s.gone < 0.995);
        for (const { it, on, gone, much } of seen) {
          z.save(); z.translate(cx, cy); z.transform(1, 0, bent * 1.5, 1, 0, 0);
          z.globalAlpha = 0.55 * much; const sw = it.streaks.width * (1.05 + 0.12 * Math.sin(t * 0.4)), sh = fh * (1.1 + 0.5 * on + 0.4 * held); z.drawImage(it.streaks, -sw / 2 + it.side * sw * 0.05 * Math.sin(t * 0.5), -sh / 2 - fh * 0.1 * gone, sw, sh);
          // Exposures leave the word one after another, upwards and downwards, longer and softer the further they get.
          const walk = t * 0.42 + held * 0.6, whole = Math.floor(walk);
          for (let n = 4; n >= 0; n--) for (const dir of [-1, 1]) { const d = (n + walk - whole) / 5, al = clamp(d * 5) * (1 - d) ** 0.8 * 0.78 * much, id = n - whole + 3000 + (dir > 0 ? 1 : 0); if (al < 0.01) continue; const pic = d < 0.3 ? it.near[id % 2] : it.far[id % 2], sx = 1 + 0.3 * d, sy = 1 + 1.5 * d + 0.5 * held * d; z.globalAlpha = al; z.save(); z.transform(1, 0, bent * 3 * d * dir, 1, 0, 0); z.drawImage(pic, (-pic.w / 2) * sx + it.side * dir * d * pic.w * 0.06, (-pic.h / 2) * sy + dir * (d * reach + (pic.h - 28) * 0.18), pic.w * sx, pic.h * sy); z.restore(); }
          z.globalCompositeOperation = "source-over"; z.globalAlpha = 0.62 * much; for (const s of [1.02]) z.drawImage(it.dark, (-it.dark.w / 2) * s, (-it.dark.h / 2) * s, it.dark.w * s, it.dark.h * s); z.globalCompositeOperation = "screen"; z.restore();
        }
        // The second and third exposure of the word itself, a touch out of register and further out the longer it's held.
        for (const { it, since, on, gone } of seen) { const off = 1 - on, z0 = 1 + 0.35 * gone, d = (W * 0.006 + W * 0.004 * clamp(since, 0, 4) + W * 0.016 * held) / S, up = (off * H * 0.2 + gone * H * 0.12) / S; z.save(); z.translate(cx, cy); z.transform(z0, 0, bent * z0, z0, 0, 0); for (const s of [0, 1]) { const e = it.near[s], w = s ? 1 : -1; z.globalAlpha = 0.6 * on * (1 - gone); z.drawImage(e, -e.w / 2 + w * d, -e.h / 2 + w * (up + d * 0.8), e.w, e.h); } z.restore(); }
        g.globalCompositeOperation = "source-over"; g.imageSmoothingQuality = "low"; g.drawImage(field, -W * 0.06, -F * 0.06, W * 1.12, F * 1.12);
        for (const { it, since, on, gone } of seen) {
          const off = 1 - on, z0 = 1 + 0.01 * clamp(since, 0, 5) + 0.35 * gone, { pic, wide, high } = it, x = -wide / 2, y = -high / 2;
          g.save(); g.translate(W / 2, H / 2); g.transform(z0, 0, bent * z0, z0 * (1 + 0.2 * held * (1 - gone) + 0.5 * off), 0, 0);
          if (off > 0.04 || gone > 0.04) for (const s of [-1, 1]) { g.globalAlpha = 0.34 * on * (1 - gone); g.drawImage(pic, x, y + s * (off * H * 0.2 + gone * H * 0.12), wide, high); }
          const all = clamp(on ** 3 * 1.2) * (1 - gone) ** 1.6;
          // A word that shares the line but hasn't been sung yet is only a trace.
          for (const [a, w, at] of it.parts) { g.globalAlpha = all * lerp(0.2, 1, clamp((t - at + 0.12) / 0.16)); g.drawImage(pic, a * sharp, 0, w * sharp, pic.height, x + a, y, w, high); } g.restore();
        }
        g.globalAlpha = 1;
      };
    }
    return { only: { exposure: 3 }, scenes: { exposure } };
  });

  /* ---------- Quiet: papercut ---------- */
  // Sheets of heavy paper, one in front of the other, with the words cut out of them and a lamp somewhere behind.
  // Every line slides up a new sheet, and its word lights as it's sung.
  Show.enrich("hush", ({ screen, setType, fit, gather, face, board, blend, light, vivid, glow }) => {
    function papercut(env, words) {
      const { W, H, roll, way, phase } = env, F = screen.h, tall = H > W, m = Math.min(W, H), sharp = Math.min(1.5, screen.dpr || 1), room = W * 0.06, wide = W + room * 2;
      const dark = (c, l) => { for (let k = 0; light(c) > l && k < 12; k++) c = blend(c, "#0c0a14", 0.16); return c; }, lamp = blend("#ffe2a0", way.a, 0.06), flame = blend("#ff9a3a", way.a, 0.14), far = blend("#e2542c", vivid(way.b, 20, 0.6, 0.15), 0.35); // whatever the paper, it's candlelight
      const papers = [dark(vivid(way.a, 40, 0.42, 0.13), 0.3), dark(vivid(way.b, 20, 0.4, 0.12), 0.26), dark(blend(vivid(way.a, 40, 0.4, 0.1), vivid(way.b, 20, 0.4, 0.1), 0.5), 0.22)];
      const wave = (k) => { const a = [0, 1, 2, 3].map((i) => chance(k * 7 + i + phase) * TAU); return (u) => 0.5 * Math.sin(u * 4.4 + a[0]) + 0.32 * Math.sin(u * 9.1 + a[1]) + 0.14 * Math.sin(u * 17 + a[2]); };
      const amp = H * (tall ? 0.022 : 0.045), edge = (k, x0, x1, y, high, step = 14) => { k.lineTo(x0, y(0)); for (let x = x0; x <= x1; x += step) k.lineTo(x, y((x - x0) / (x1 - x0)) * high); k.lineTo(x1, y(1) * high); };
      // The grain of the paper: a few thousand short hairs, light and dark.
      const fibres = (k, w, h, n) => { for (let i = 0; i < n; i++) { const x = roll() * w, y = roll() * h, a = roll() * TAU, l = 3 + roll() * 12; k.strokeStyle = i % 2 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.07)"; k.lineWidth = 0.6 + roll() * 0.8; k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); k.stroke(); } };
      const items = gather(words, tall ? 7 : 6, 0.6).map((b, i) => {
        const type = setType(b, face(env, i), false), f = fit(type, W * (tall ? 0.8 : 0.8), H * (tall ? 0.3 : 0.54), tall ? 3 : 1.6), above = amp * 2.6 + H * 0.05, lip = 26, high = above + f.h + H * 0.1 + lip, paper = papers[i % 3], curve = wave(i + 1);
        const sheet = board(wide * sharp, high * sharp), k = sheet.getContext("2d"), mx = wide / 2, my = lip + above + f.h / 2;
        const ink = (c, dx = 0, dy = 0, stroke = 0) => { c.save(); c.translate(mx + dx, my + dy); if (stroke) set(c, f.cut, f.w, f.h, stroke); set(c, f.cut, f.w, f.h); c.restore(); };
        k.scale(sharp, sharp); k.save(); k.shadowColor = "rgba(0,0,0,.75)"; k.shadowBlur = m * 0.05 * sharp; k.shadowOffsetY = -m * 0.008; const fall = k.createLinearGradient(0, lip, 0, high); fall.addColorStop(0, blend(paper, flame, 0.16)); fall.addColorStop(0.5, paper); fall.addColorStop(1, blend(paper, "#000000", 0.18)); k.fillStyle = fall;
        const top = () => { k.beginPath(); k.moveTo(-20, high + 40); k.translate(0, lip + amp); edge(k, -20, wide + 20, curve, amp); k.translate(0, -lip - amp); k.lineTo(wide + 20, high + 40); k.closePath(); }; top(); k.fill(); k.restore();
        k.save(); top(); k.clip(); fibres(k, wide, high, 1100); k.strokeStyle = veil(blend(paper, lamp, 0.6), 0.8); k.lineWidth = 3; top(); k.stroke(); k.restore();
        // The cut: light catches the far edge of the paper, and the near edge throws its own shade into the hole.
        k.save(); k.fillStyle = k.strokeStyle = blend(paper, lamp, 0.45); ink(k, 0, 0, 13); k.globalCompositeOperation = "destination-out"; k.fillStyle = k.strokeStyle = "#000"; ink(k, 0, 0, 9); k.restore();
        const shade = board(sheet.width, sheet.height), z = shade.getContext("2d"); z.scale(sharp, sharp); z.fillStyle = z.strokeStyle = blend(paper, "#000000", 0.55); ink(z, 0, 0, 9); z.globalCompositeOperation = "destination-out"; ink(z, m * 0.0055, m * 0.009, 9); k.globalAlpha = 0.6; k.drawImage(shade, 0, 0, wide, high);
        // Out of focus: what spills onto the front of the paper.
        const spill = board(wide / 14, high / 14), s = spill.getContext("2d"); s.scale(1 / 14, 1 / 14); s.fillStyle = s.strokeStyle = blend(vivid(paper, 40, 0.62, 0.15), flame, 0.22); ink(s, 0, 0, 14);
        const parts = f.cut.parts.map((l, j, all) => ({ first: !j, last: j === all.length - 1, x: ((l.x + f.cut.l) / f.cut.w - 0.5) * f.w, w: ((l.w || 1) / f.cut.w) * f.w, t: l.t }));
        return { type, start: type.start, f, sheet, spill, above, my, high, foot: blend(paper, "#000000", 0.18), parts, turn: (roll() - 0.5) * 0.02 };
      });
      // How far the stack climbs for each new sheet: just enough for its edge to clear the last word.
      const climbs = items.map((it, i) => (i ? items[i - 1].f.h / 2 + it.f.h / 2 + it.above + amp * 0.8 : 0));
      // The frame round it all, the sheet nearest to you.
      const rim = board(wide * sharp, (F + room * 2) * sharp); { const k = rim.getContext("2d"), a = wave(40), b = wave(41), c = wave(42), d = wave(43), paper = dark(papers[1], 0.13); k.scale(sharp, sharp); k.shadowColor = "rgba(0,0,0,.8)"; k.shadowBlur = m * 0.06 * sharp; k.fillStyle = paper; k.beginPath(); k.rect(-60, -60, wide + 120, F + room * 2 + 120);
        const N = 60, bx = W * (tall ? 0.05 : 0.036), X0 = room + bx, X1 = wide - X0, Y0 = room + F * (tall ? 0.022 : 0.034), Y1 = room + F * 0.945, soft = (q) => Math.min(1, q * 8, (1 - q) * 8), go = (x, y) => k.lineTo(x, y); k.moveTo(X0, Y0);
        for (let i = 1; i <= N; i++) { const q = i / N; go(X0 + bx * 0.45 * a(q * 1.8) * soft(q), lerp(Y0, Y1, q)); } for (let i = 1; i <= N; i++) { const q = i / N; go(lerp(X0, X1, q), Y1 + F * 0.03 * b(q * 1.1) * soft(q)); } for (let i = 1; i <= N; i++) { const q = i / N; go(X1 + bx * 0.45 * c(q * 1.8) * soft(q), lerp(Y1, Y0, q)); } for (let i = 1; i <= N; i++) { const q = i / N; go(lerp(X1, X0, q), Y0 + F * 0.013 * d(q * 1.6) * soft(q)); } k.fill("evenodd"); k.shadowBlur = 0; k.shadowColor = "transparent"; k.strokeStyle = veil(blend(paper, lamp, 0.5), 0.6); k.lineWidth = 2; k.stroke(); }
      // The lamp, small and soft; it's stretched to whatever it has to shine through.
      const back = board(160, 100), q = back.getContext("2d"), bulb = glow(blend(lamp, "#ffffff", 0.6)), ember = glow(flame), hills = [0, 1, 2, 3].map((i) => ({ y: wave(20 + i), at: 0.17 + i * 0.135, c: blend(blend(lamp, flame, 0.25 + i * 0.2), papers[i % 2], 0.08 + i * 0.2) }));
      const fronts = [0, 1].map((i) => { const c = dark(papers[(items.length + i) % 3], 0.2 - i * 0.05); return { y: wave(30 + i), at: (tall ? 0.78 : 0.9) + i * (tall ? 0.085 : 0.05), c, rim: blend(c, lamp, 0.4) }; });
      return (g, t) => {
        const held = pull(words, t), lift = push(words, t, 0.5), lx = 0.5 + 0.3 * Math.sin(t * 0.33 + phase), ly = 0.42 + 0.22 * Math.cos(t * 0.27 + phase);
        q.globalCompositeOperation = "source-over"; q.globalAlpha = 1; q.fillStyle = blend(flame, far, 0.35 + 0.2 * Math.sin(t * 0.4)); q.fillRect(0, 0, 160, 100); const spot = (s, big, a) => { q.globalAlpha = a; q.drawImage(s, lx * 160 - big / 2, ly * 100 - big / 2, big, big); }; spot(ember, 300, 0.5); spot(bulb, 250, 0.95); spot(bulb, 130, 0.75); q.globalAlpha = 1;
        env.encore?.(q, "hall", flame);
        g.globalCompositeOperation = "source-over"; g.imageSmoothingQuality = "low"; let climb = 0; items.forEach((it, i) => { if (i) climb += climbs[i] * ease(t - it.start, 0.42, 0.5); });
        const front = H * (tall ? 0.5 : 0.54) - climb + (1 - ease(t - items[0].start, 0.5, 0.5)) * H * 0.25 - items[0].f.h / 2 - items[0].above + amp * 2 + m * 0.03; // everything below this is hidden by the first sheet
        if (front > -F * 0.05) g.drawImage(back, 0, 0, 160, clamp((front / F + 0.15) / 1.2, 0.01, 1) * 100, -W * 0.1, -F * 0.1, W * 1.2, clamp(front / F + 0.15, 0.012, 1.2) * F);
        for (const [i, h] of hills.entries()) { const y = F * h.at - climb * (0.1 + 0.07 * i) + Math.sin(t * 0.5 + i * 1.7) * F * 0.006, floor = Math.min(front + 40, F * (h.at + 0.3)); if (y - F * 0.05 > front) continue; const high = F * 0.04, off = Math.sin(t * 0.21 + i * 2) * W * 0.02; for (const [d, c] of [[m * 0.02, "rgba(30,10,0,.07)"], [m * 0.01, "rgba(30,10,0,.1)"], [0, h.c]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-W * 0.2, floor); g.save(); g.translate(off, y - d); edge(g, -W * 0.2, W * 1.2, h.y, high, 22); g.restore(); g.lineTo(W * 1.2, floor); g.fill(); } }
        let rest = climb; const home = H * (tall ? 0.5 : 0.54);
        const spots = items.map((it, i) => { if (i) rest -= climbs[i]; return home - rest + (i ? 0 : (1 - ease(t - it.start, 0.5, 0.5)) * H * 0.25) + Math.sin(t * 0.7 + i * 1.3) * H * 0.006; });
        items.forEach((it, i) => {
          const since = t - it.start, next = items[i + 1], y = spots[i], x = Math.sin(t * 0.43 + i * 2.2) * W * 0.008;
          if (y - it.my > F * 1.15 || y + it.high < -F * 0.4 || (next && y + it.f.h < -F * 0.12)) return;
          const now = !next || t < next.start, grow = 1 + (now ? 0.05 * held : 0) + 0.012 * lift * (now ? 1 : 0);
          g.save(); g.translate(W / 2 + x, y); g.rotate(it.turn + 0.004 * Math.sin(t * 0.6 + i)); g.scale(grow, grow);
          // Behind each word the lamp comes up as it's sung, and stays on, lower, once it's over.
          for (const l of it.parts) { const u = t - l.t, on = clamp((u + 0.1) / 0.13), dim = lerp(0.62, 1, clamp(1 - (u - 1.2) / 2)) * (next ? lerp(1, 0.72, clamp((t - next.start) / 0.6)) : 1), pad = it.f.w * 0.012, x0 = l.x - pad * (l.first ? 6 : 1), w = l.x + l.w + pad * (l.last ? 6 : 1) - x0, y0 = -it.f.h * 0.54 - 6, h = it.f.h * 1.08 + 12; g.fillStyle = blend(it.foot, flame, 0.14); g.fillRect(x0, y0, w, h); if (on) { g.globalAlpha = on * dim; const s = 26, sw = clamp((w / W) * 110, 6, 120), sx = clamp((0.5 + l.x / W) * 160 - 8 + Math.sin(t * 0.8) * s * 0.3, 0, 160 - sw), sh = tall ? 34 : 60; g.drawImage(back, sx, clamp(ly * 100 - sh / 2 + 4 * Math.sin(t * 0.9 + i), 0, 100 - sh), sw, sh, x0, y0, w, h); g.globalAlpha = 1; } }
          // Only as far down as anybody can see: the rest is behind the next sheet, or off the bottom.
          const seen = Math.min(F * 1.06 - y, next ? spots[i + 1] - next.my + 26 + amp * 2 + m * 0.05 - y : F * 2) + it.my, tallOf = clamp(seen, 1, it.high); g.drawImage(it.sheet, 0, 0, it.sheet.width, tallOf * sharp, -wide / 2, -it.my, wide, tallOf); if (seen > it.high) { g.fillStyle = it.foot; g.fillRect(-wide / 2, it.high - it.my - 1, wide, seen - it.high + 2); }
          const lit = clamp((since + 0.1) / 0.15) * (now ? 1 : 0); if (lit) { g.globalCompositeOperation = "screen"; g.globalAlpha = lit * (0.26 + 0.3 * lift + 0.3 * held); const s = 1.03 + 0.05 * held; g.drawImage(it.spill, (-wide / 2) * s, -it.my * s, it.spill.width * 14 * s, it.spill.height * 14 * s); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }
          g.restore();
        });
        // Two more sheets come up in front once the last line is out.
        const close = ease(t - items[items.length - 1].start, 0.3, 1.2); for (const [i, h] of fronts.entries()) { const y = F * (1.12 - (1.12 - h.at) * close) + Math.sin(t * 0.5 + i * 2) * F * 0.006; if (y > F * 1.05) continue; for (const [d, c] of [[m * 0.03, "rgba(0,0,0,.12)"], [m * 0.014, "rgba(0,0,0,.2)"], [1.6, h.rim], [0, h.c]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-W * 0.2, F * 1.1); g.save(); g.translate(0, y - d); edge(g, -W * 0.2, W * 1.2, h.y, F * 0.035, 22); g.restore(); g.lineTo(W * 1.2, F * 1.1); g.fill(); } }
        // Only its edges: the middle is a hole, and drawing nothing takes as long as drawing something.
        const all = F + room * 2, bx = room + W * (tall ? 0.13 : 0.1), by = room + F * 0.1, low = room + F * 0.85, cut = (x, y, w, h) => g.drawImage(rim, x * sharp, y * sharp, w * sharp, h * sharp, x - room, y - room, w, h);
        cut(0, 0, wide, by); cut(0, low, wide, all - low); cut(0, by, bx, low - by); cut(wide - bx, by, bx, low - by);
      };
    }
    return { only: { papercut: 3 }, scenes: { papercut } };
  });

  /* ---------- R&B: pillars ---------- */
  // Fashion lettering pulled as tall as the room, in front of a velvet curtain. Light runs down through it like honey, and each
  // line rises past the last one, letter by letter.
  Show.enrich("silk", ({ screen, setType, fit, gather, brisk, face, board, blend, vivid, light }) => {
    const parse = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
    function pillars(env, words) {
      const { W, H, way, phase } = env, F = screen.h, tall = H > W, K = Math.min(1.5, screen.dpr || 1), sheet = board(W * 1.1 * K, F * K), z = sheet.getContext("2d");
      const dark = (c, l) => { for (let k = 0; light(c) > l && k < 12; k++) c = blend(c, "#07040a", 0.18); return c; };
      const night = parse(dark(vivid(way.ground, 340, 0.2, 0.08), 0.07)), pile = parse(dark(vivid(way.a, 10, 0.42, 0.17), 0.3)), gleam = parse(dark(vivid(way.a, 10, 0.55, 0.19), 0.5));
      const honey = parse(vivid(way.a, 30, 0.68, 0.16)), body = parse(blend(way.hero, vivid(way.a, 40, 0.86, 0.1), 0.35)), white = [255, 252, 244];
      const cloth = board(tall ? 60 : 104, tall ? 90 : 60), c = cloth.getContext("2d", { willReadFrequently: true }), folds = c.createImageData(cloth.width, cloth.height), pour = board(tall ? 40 : 80, 60), q = pour.getContext("2d", { willReadFrequently: true }), liquid = q.createImageData(pour.width, 60);
      const sets = gather(words, tall ? 12 : 8, tall ? 0.3 : 0.5), pages = [], early = brisk(sets, 0.45); // no word is shoved off before it has been sung
      // One line to a screen, or up to three held upright. Never three when the last would be left alone.
      for (let i = 0; i < sets.length;) { const left = sets.length - i, n = tall ? (left === 4 ? 2 : Math.min(3, left)) : 1; pages.push(sets.slice(i, i + n)); i += n; }
      let count = 0; const n = tall ? 12 : 18, items = pages.map((page) => {
        const room = (H * (tall ? 0.93 : 0.92)) / page.length, rows = page.map((b, k) => {
          const type = setType(b, face(env, count++), false), f = fit(type, W * (tall ? 0.85 : 0.86), room * (page.length > 1 ? 0.9 : tall ? 0.7 : 0.9), type.text.length < 2 ? 1.2 : tall ? 5 : 3.1), pad = 6 + f.h * 0.04, sharp = Math.min(2, screen.dpr || 1), pic = board((f.w + pad * 2) * sharp, (f.h + pad * 2) * sharp), sung = slices(f.cut);
          pic.wide = f.w + pad * 2; pic.high = f.h + pad * 2; const ink = pic.getContext("2d"); ink.scale(sharp, sharp); ink.translate(pic.wide / 2, pic.high / 2); ink.fillStyle = "#fff"; set(ink, f.cut, f.w, f.h);
          const strips = Array.from({ length: n }, (_, i) => { const x = (pic.wide * i) / n; const at = (x + pic.wide / n / 2 - pad) / f.w; return (sung.find((s) => at < s.b) || sung[sung.length - 1]).at; });
          return { type, f, pic, pad, strips, at: (k - (page.length - 1) / 2) * room };
        });
        return { start: rows[0].type.start, rows };
      });
      const mix = (d, i, a, b, p) => { for (let k = 0; k < 3; k++) d[i + k] = a[k] + (b[k] - a[k]) * p; };
      return (g, t) => {
        const s = t * 0.42 + phase, held = pull(words, t), lit = push(words, t, 0.7);
        // Light through the letters: slow ribbons sliding down, folding into each other as they go.
        { const d = liquid.data, w = pour.width; for (let y = 0, i = 0; y < 60; y++) for (let x = 0; x < w; x++, i += 4) { const u = (x / w) * (tall ? 0.6 : 1.5), v = y / 60, flow = v * 1.15 - s * 0.62 + 0.42 * Math.sin(u * 4.3 + s * 0.9 + v * 1.7) + 0.2 * Math.sin(u * 9.7 - s * 0.8 + v * 3.1), k = 0.5 + 0.5 * Math.cos(flow * TAU), crest = k ** (9 - 5 * held); mix(d, i, honey, body, clamp(k * 1.25)); const p = clamp(crest * (0.75 + 0.5 * lit)); for (let j = 0; j < 3; j++) d[i + j] += (white[j] - d[i + j]) * p; d[i + 3] = 255; } q.putImageData(liquid, 0, 0); }
        z.setTransform(K, 0, 0, K, 0, 0); z.globalCompositeOperation = "source-over"; z.clearRect(0, 0, W * 1.1, F); z.imageSmoothingQuality = "low";
        items.forEach((it, i) => {
          const next = items[i + 1]; if (t < it.start - 0.46 || (next && t > next.start + 0.75)) return;
          for (const r of it.rows) {
            const { pic, strips } = r, sw = pic.width / n, w = pic.wide / n, long = 1 + 0.1 * held;
            // How far down the lettering hangs at `x`, from 0 to 1. Each strip leans to meet the next, so the whole word flows.
            // A page that comes up in one go keeps its later words unlit until they're sung.
            const hang = (x) => { const since = t - r.type.start - x * 0.06, on = ease(since, early, 0.35), gone = next ? ease(t - next.start - x * 0.06, early, 0.35) : 0; return (1 - on) * H * 1.02 - gone * H * 1.05 + H * 0.013 * Math.sin(x * 5.5 - t * 1.5 + i * 2) - H * 0.01 * clamp(since, 0, 5); };
            const left = W * 0.55 - pic.wide / 2, mid = H / 2 + r.at; let y0 = hang(0);
            for (let k = 0; k < n; k++) { const y1 = hang((k + 1) / n), slope = (y1 - y0) / w; if (y0 < H * 1.2 && y0 > -H * 1.2) { z.setTransform(K, K * slope, 0, K, K * (left + k * w), K * (mid + y0)); z.globalAlpha = lerp(0.24, 1, clamp((t - strips[k] + 0.1) / 0.14)); z.drawImage(pic, k * sw, 0, sw, pic.height, 0, (-pic.high / 2) * long, w + 0.6, pic.high * long); } y0 = y1; }
          }
        });
        z.setTransform(K, 0, 0, K, 0, 0); z.globalAlpha = 1; z.globalCompositeOperation = "source-atop"; z.drawImage(pour, 0, 0, W * 1.1, F);
        // The curtain: narrow pleats, with a light wandering along it, and whatever the letters throw onto it.
        { const d = folds.data, w = cloth.width, h = cloth.height, at = 0.5 + 0.34 * Math.sin(s * 0.8); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const u = x / w, v = y / h, f = 0.5 + 0.5 * Math.sin(u * (tall ? 20 : 42) + 1.5 * Math.sin(v * 1.9 + s * 0.7 + u * 3) + 0.6 * Math.sin(u * 13 - s)), k = f * f, near = Math.exp(-((u - at - 0.12 * (v - 0.5)) ** 2) * 9) * (0.55 + 0.45 * Math.sin(v * 2.6 + 0.4)); mix(d, i, night, pile, k * (0.6 + 0.5 * near)); const p = clamp((k - 0.55) * 1.6 * near); for (let j = 0; j < 3; j++) d[i + j] += (gleam[j] - d[i + j]) * p; d[i + 3] = 255; } c.putImageData(folds, 0, 0); c.imageSmoothingQuality = "medium"; c.globalAlpha = 0.16 + 0.12 * lit + 0.16 * held; c.globalCompositeOperation = "screen"; for (const o of [-1.6, 0, 1.6]) c.drawImage(sheet, o, o * 0.7, w, h); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
        g.globalCompositeOperation = "source-over"; g.imageSmoothingQuality = "low"; g.drawImage(cloth, -W * 0.05, -F * 0.05, W * 1.1, F * 1.1);
        env.encore?.(g, "wall", "#110916");
        g.drawImage(sheet, -W * 0.05, 0, W * 1.1, F);
      };
    }
    return { only: { pillars: 3 }, scenes: { pillars } };
  });

  /* ---------- Jazz: offbeat ---------- */
  // A record sleeve that won't sit still. Each word is set at right angles to the last one, and the whole sleeve swings a quarter
  // turn to read it: what was the headline a moment ago now runs up the side. The blocks keep time, but never quite on the beat.
  Show.enrich("jazz", ({ screen, setType, fit, gather, face, draw, blend, light, inkOn, flood, says }) => {
    function offbeat(env, words) {
      const { W, H, roll, way, phase } = env, tall = H > W, m = Math.min(W, H), shout = roll() < 0.55, side = W * (tall ? 0.24 : 0.19), base = way.ground;
      const apart = (c, from) => { for (let k = 0; k < 8 && Math.abs(light(c) - light(from)) < 0.16; k++) c = blend(c, light(from) > 0.5 ? "#000000" : "#ffffff", 0.14); return c; }, inks = [apart(way.a, base), way.hero, apart(way.b, base)], first = env.lean * 2;
      const sets = gather(words, tall ? 8 : 9, 0.32), items = sets.map((b, i) => {
        const type = setType(b, face(env, i), shout), turn = roll() < 0.5 ? -1 : 1, x0 = i && turn < 0 ? side : 0, room = i ? W - side : W, f = fit(type, room * (i ? 0.89 : 0.9), H * (tall ? 0.5 : 0.66), tall ? 4.2 : 1.5), band = f.h + m * 0.075, ink = inks[(i + first) % 3];
        return { type, start: type.start, f, band, x: x0 + room / 2, y: H - band / 2, top: H - band, turn, ink, on: inkOn(way, ink), faint: blend(ink, inkOn(way, ink), 0.16), parts: slices(f.cut), kind: (i + env.lean + Math.floor(phase)) % 3, n: tall ? 5 : 8, seed: Math.floor(roll() * 900), bars: [inks[(i + first + 1) % 3], inks[(i + first + 2) % 3]] };
      });
      // How to get from one word's setting to the next: a turn and a change of size about one still point.
      items.forEach((it, i) => { const p = items[i - 1]; if (!p) return; const s = side / p.band, k = s * it.turn, dx = it.turn < 0 ? -s * p.top : W + s * p.top, dy = H / 2 - k * p.x; const q = 1 + k * k; it.pivot = [(dx - k * dy) / q, (dy + k * dx) / q]; it.scale = s; p.long = clamp((H * 0.9) / (p.f.w * s), 0.6, 3.6); }); // on its side it's drawn out to the full height
      const swing = (g, it, p) => { g.translate(...it.pivot); g.rotate((it.turn * p * Math.PI) / 2); const s = it.scale ** p; g.scale(s, s); g.translate(-it.pivot[0], -it.pivot[1]); };
      // Blocks above a word. They change their minds between the beats, one after another.
      function blocks(g, it, t, since) {
        const { n, top, kind, seed, bars } = it, step = (j) => { const v = t * 1.9 + j * 0.37 + seed, k = Math.floor(v), p = clamp((v - k) / 0.22), e = 1 - (1 - p) ** 3; return lerp(chance(k * 13 + j), chance(k * 13 + 13 + j), e); }, come = clamp((since + 0.1) / 0.3), cell = W / n;
        if (top < m * 0.05) return;
        if (kind === 0) for (let j = 0; j < n; j++) { const long = top * (0.16 + 0.74 * step(j)) * (1 - (1 - come) ** 3); g.fillStyle = bars[j % 3 === seed % 3 ? 1 : 0]; g.fillRect(j * cell + cell * 0.14, -H, cell * 0.72, H + long); }
        else if (kind === 1) { const rows = Math.max(1, Math.round(top / cell)), d = Math.min(cell, top / rows); for (let r = 0; r < rows; r++) for (let j = 0; j < n; j++) { const odd = (r * n + j + seed) % 7 === 3, a = (Math.PI / 2) * Math.floor(step(j + r * 5) * 4) + (Math.PI / 2) * clamp((step(j + r * 5) * 4) % 1 / 0.4), s = d * 0.46 * clamp(come * 2.4 - (j + r) * 0.12); if (s <= 0) continue; g.fillStyle = bars[odd ? 1 : 0]; g.beginPath(); g.arc(cell * (j + 0.5), top - d * (rows - r - 0.5), s, a, a + (odd ? TAU : Math.PI)); g.fill(); } }
        else { const rows = tall ? 9 : 6, h = top / rows; for (let r = 0; r < rows; r++) { const long = W * (0.2 + 0.8 * step(r)) * (1 - (1 - come) ** 3), left = (r + seed) % 2; g.fillStyle = bars[(r + seed) % 4 === 1 ? 1 : 0]; g.fillRect(left ? -W : W - long, h * r + h * 0.2, left ? W + long : W + long, h * 0.6); } }
      }
      function setting(g, it, t, since, now, held, aside) {
        const { f, band, ink, on, faint } = it, up = now ? Math.min(1 + 0.32 * held, Math.max(1, (H * 0.97) / band)) : 1, high = band * up;
        g.fillStyle = ink; g.fillRect(-W * 6, H - high, W * 13, high + (now ? H * 2 : 1));
        env.encore?.(g, "tile", ink, [-W * 6, H - high, W * 13, high + (now ? H * 2 : 1)]);
        g.save(); if (now) { g.beginPath(); g.rect(-W * 6, H - high, W * 13, high + H); g.clip(); } g.translate(it.x, H - high / 2); g.scale(now ? 1 + 0.02 * Math.sin(t * 1.7 + it.seed) : lerp(1, it.long, aside) * (1 + 0.012 * Math.sin(t * 2.1 + it.seed)), up); // Words still to come are already on the sleeve, barely.
        if (now) for (const { a, b, at } of it.parts) if (t < at) { g.save(); g.beginPath(); g.rect((a - 0.5) * f.w, -band, (b - a) * f.w, band * 2); g.clip(); g.fillStyle = faint; draw(g, f.cut, f.w, f.h, 1e9); g.restore(); }
        g.fillStyle = on; draw(g, f.cut, f.w, f.h, since > 0.95 && !now ? 1e9 : t, "stamp", { held: t }); g.restore();
      }
      return (g, t) => {
        const i = nowAt(items, t, 0.17), it = items[i], before = items[i - 1], since = t - it.start, held = pull(it.type.words, t), p = before ? land(since, 0.17, 0.075, 0.09) : 1;
        flood(g, W, H, base); env.encore?.(g, "paper", base);
        g.translate(W / 2, H / 2); g.rotate(0.011 * Math.sin(t * 0.8 + phase)); g.translate(-W / 2, -H / 2);
        g.save(); if (before) swing(g, it, p - 1); blocks(g, it, t, since); setting(g, it, t, since, true, held); g.restore();
        if (before) { g.save(); swing(g, it, p); if (p < 0.9) blocks(g, before, t, 9); setting(g, before, t, t - before.start, false, 0, p); g.restore(); }
      };
    }
    return { own: { offbeat: 9 }, scenes: { offbeat } };
  });

  /* ---------- Groovy: lava ---------- */
  // Ballroom poster lettering: every word swells to fill whatever room it's given, edge to edge, and shoves the others up to make
  // it. The whole shape breathes like a lava lamp and sends rings off into colours that fight.
  Show.enrich("groove", ({ screen, setType, gather, face, blend, vivid, light, flood }) => {
    function lava(env, words) {
      const { W, H, roll, way, phase, cast } = env, F = screen.h, tall = H > W, m = Math.min(W, H), hot = vivid(way.a, 25, 0.68, 0.24), cold = vivid(opposite(hot), 200, 0.62, 0.17), dark = blend(vivid(opposite(hot), 280, 0.28, 0.13), "#0c0318", 0.35), cream = blend(vivid(hot, 80, 0.93, 0.08), "#fff6d8", 0.6), third = vivid(way.b, 330, 0.72, 0.19);
      const faces = cast.loud.concat(cast.odd).filter((f) => ["shrikhand", "chango", "bagel", "bowlby", "slab", "climate", "righteous"].includes(f)), sets = gather(words, tall ? 7 : 5, tall ? 0.28 : 0.32), kind = Math.floor(roll() * 4), step = m * (tall ? 0.055 : 0.05);
      const items = sets.map((b, i) => { const type = setType(b, faces.length && (i + env.lean) % 3 ? faces[i % faces.length] : "any", true), cut = type.cut(tall ? 1.5 : 2.6); lettering(cut, true); return { type, cut, start: type.start, ink: [hot, third, cold][i % 3] }; });
      // Half as wide as the shape is at height `y`, from 0 to 1: a bulb, a bell, a pinched waist or an onion.
      const waist = [(y) => 0.385 + 0.06 * Math.sin(Math.PI * y), (y) => 0.345 + 0.1 * y * y, (y) => 0.45 - 0.065 * Math.sin(Math.PI * y) ** 2, (y) => 0.37 + 0.075 * Math.sin(Math.PI * Math.min(1, y * 1.25)) ** 2][kind];
      return (g, t) => {
        const i = nowAt(items, t, 0.17), held = pull(items[i].type.words, t), hit = push(words, t, 0.22), breath = t * 1.15 + phase;
        // Whoever's singing takes most of the height; the rest squeeze up.
        const size = items.map((it, k) => { const next = items[k + 1], on = land(t - it.start, 0.17, 0.3, 0.16), off = next ? land(t - next.start, 0.17, 0.15, 0.16) : 0; return Math.max(0, on * (0.3 + (1.15 + 0.5 * held) * (1 - 0.92 * off) + 0.05 * Math.sin(breath * 1.3 + k * 2))); });
        if (t < items[0].start) size[0] = Math.max(size[0], 0.001); const all = size.reduce((a, b) => a + b, 0); let most = 0, squares = 0; items.forEach((it, k) => { const share = size[k] / all; most += (share * W * 5.6) / it.cut.letters.length; squares += share * share; });
        // Letters can only be pulled so tall before they turn into railings. What's left over goes to the rings.
        const swell = 1 + 0.03 * hit + 0.02 * Math.sin(breath * 0.9), tallest = Math.min(F * 0.9, most / squares), topY = (F - tallest) / 2, lowY = F - topY;
        const spot = (u, y, o) => {
          const mid = Math.sin(Math.PI * y), arch = (2 * u - 1) ** 2, hw = waist(y) * W * swell + W * 0.012 * Math.sin(y * 7 + breath * 1.4), bulge = u + 0.028 * Math.sin(TAU * u) * (1 + held) + 0.012 * Math.sin(TAU * u * 1.5 + breath);
          o[0] = W / 2 + (bulge - 0.5) * 2 * hw; o[1] = lerp(topY + arch * Math.min(F * (tall ? 0.05 : 0.1), tallest * 0.16), lowY - arch * Math.min(F * (tall ? 0.04 : 0.075), tallest * 0.12), y) + Math.min(F * (tall ? 0.03 : 0.045), tallest * 0.075) * mid * (1 + 0.7 * held) * Math.sin(u * 5.2 + breath + y * 4) - F * 0.02 * mid * hit * Math.cos((u - 0.5) * 5);
        };
        // The rim of the shape, and which way is out at each point of it.
        const rim = [], o = [0, 0], N = 36; for (const [a, b] of [[(k) => k, () => 0], [() => 1, (k) => k], [(k) => 1 - k, () => 1], [() => 0, (k) => 1 - k]]) for (let k = 0; k < N; k++) { spot(a(k / N), b(k / N), o); rim.push([o[0], o[1]]); }
        const out = rim.map((p, k) => { let x = 0, y = 0; for (let d = 2; d < 12; d += 3) { const a = rim[(k + rim.length - d) % rim.length], b = rim[(k + d) % rim.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; x += (b[1] - a[1]) / l; y -= (b[0] - a[0]) / l; } const l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
        const ring = (d) => { g.beginPath(); rim.forEach(([x, y], k) => g.lineTo(x + out[k][0] * d, y + out[k][1] * d)); g.closePath(); g.fill(); };
        flood(g, W, H, cold); const walk = t * 0.85 + 1.4 * hit * 0.12, whole = Math.floor(walk), many = Math.max(tall ? 5 : 6, Math.ceil((topY + m * 0.12) / step));
        for (let k = many; k >= 0; k--) { const d = (k + walk - whole) * step; g.fillStyle = [hot, dark, cold, cream][(((k - whole) % 4) + 4) % 4]; ring(d + step * 0.35 + step * 0.12 * Math.sin(breath * 2 - k)); }
        env.encore?.(g, "tile", cold);
        g.fillStyle = dark; ring(step * 0.32);
        let y0 = 0; items.forEach((it, k) => {
          const share = size[k] / all, y1 = y0 + share, gap = Math.min(0.012, share * 0.08), a = y0 + (k ? gap : 0.012), b = y1 - (k < items.length - 1 ? gap : 0.012); y0 = y1; if (share < 0.004 || t < it.start - 0.17) return;
          const now = k === i, loops = it.cut.loops, letters = it.cut.letters, slim = clamp((tall ? 5 : 11) / letters.length, 0.2, 1); // thinner outlines round thinner letters
          // A word later in the same line waits its turn, then grows up from the bottom of the row.
          for (const l of letters) l.up = clamp(land(t - l.t, 0.12, 0.12, 0.12), 0, 1.15); seated(it.cut, t, 3); bend(loops, letters, (x, v, l, q) => spot(0.018 + seat(x, l) * 0.964, lerp(b, a, clamp((1 - seatY(v, l)) * l.up)), q));
          trail(g, loops); g.lineJoin = "round";
          if (now) { g.strokeStyle = hot; g.lineWidth = m * slim * (0.02 + 0.012 * hit); g.stroke(); g.strokeStyle = dark; g.lineWidth = m * 0.009 * slim; g.stroke(); }
          g.fillStyle = now ? cream : it.ink; g.fill();
        });
      };
    }
    return { own: { lava: 9 }, scenes: { lava } };
  });

  /* ---------- Indie: zine ---------- */
  // A page run through the copy-shop press three times, never quite straight: halftone shapes in one ink, solid ones in another,
  // and the words on top in felt pen and wood type, marked up by hand. It moves the way cut-out animation does, eight frames a second.
  Show.enrich("indie", ({ screen, setType, fit, gather, face, draw, board, blend, vivid, light, flood }) => {
    function zine(env, words) {
      const { W, H, roll, way } = env, F = screen.h, tall = H > W, m = Math.min(W, H), sharp = Math.min(1.5, screen.dpr || 1);
      let paper = light(way.ground) > 0.55 ? blend(way.ground, "#fffaf0", 0.5) : blend(vivid(way.hero, 90, 0.93, 0.03), "#fff8ea", 0.4); while (light(paper) < 0.86) paper = blend(paper, "#ffffff", 0.3);
      const one = vivid(way.a, 10, 0.72, 0.21), two = (() => { const c = vivid(way.b, 220, 0.76, 0.17), a = vivid(way.a, 10, 0.7, 0.2); return Math.abs(light(c) - light(a)) + (c === a) < 0.05 ? vivid(opposite(a), 220, 0.78, 0.17) : c; })();
      let pen = light(way.hero) < light(way.ground) ? way.hero : way.ground; while (light(pen) > 0.17) pen = blend(pen, "#0a0a18", 0.3);
      // Cut the page up between the words, the longer ones getting more of it.
      const sets = gather(words, tall ? 6 : 6, 0.3), weight = sets.map((b) => 3 + b.reduce((n, w) => n + w.text.length * (w.tuck ? 0.3 : 1), 0)), cells = [];
      (function cut(from, to, x, y, w, h) {
        if (to - from === 1) { cells[from] = { x, y, w, h }; return; } let best = from + 1, miss = 9, all = 0, run = 0; for (let i = from; i < to; i++) all += weight[i];
        for (let i = from; i < to - 1; i++) { run += weight[i]; const d = Math.abs(run / all - 0.5); if (d < miss) { miss = d; best = i + 1; } } let p = 0; for (let i = from; i < best; i++) p += weight[i] / all; p = clamp(p, 0.36, 0.64);
        if (w > h * 1.9) { cut(from, best, x, y, w * p, h); cut(best, to, x + w * p, y, w * (1 - p), h); } else { cut(from, best, x, y, w, h * p); cut(best, to, x, y + h * p, w, h * (1 - p)); }
      })(0, sets.length, W * 0.02, H * 0.02, W * 0.96, H * 0.96);
      const shapeOf = (k, kind, w, h) => { k.beginPath(); if (kind === 0) k.arc(w / 2, h / 2, Math.min(w, h) * 0.5, 0, TAU); else if (kind === 1) { k.moveTo(0, h); k.lineTo(0, h * 0.5); k.ellipse(w / 2, h * 0.5, w / 2, h * 0.5, 0, Math.PI, TAU); k.lineTo(w, h); } else if (kind === 2) for (let i = 0; i < 6; i++) k.rect((i * w) / 6, 0, w / 12, h); else if (kind === 3) { for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU, r = 0.42 + 0.075 * Math.sin(a * 3 + w) + 0.04 * Math.sin(a * 5); k.lineTo(w / 2 + Math.cos(a) * r * w, h / 2 + Math.sin(a) * r * h); } } else if (kind === 4) { k.moveTo(0, h); k.lineTo(w, h); k.lineTo(w, 0); } else { const n = 5; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2 === 0) k.rect((i * w) / n, (j * h) / n, w / n, h / n); } k.closePath(); };
      // One ink's worth of a shape: flat, or in dots that swell from one side to the other.
      const shape = (kind, w, h, ink, dots) => { const c = board(w * sharp, h * sharp), k = c.getContext("2d"); k.scale(sharp, sharp); k.fillStyle = ink; if (!dots) { shapeOf(k, kind, w, h); k.fill(); } else { k.save(); shapeOf(k, kind, w, h); k.clip(); const s = m * 0.017, a = 0.42, L = Math.hypot(w, h), side = roll() * TAU; k.beginPath(); for (let i = -L; i < L; i += s) for (let j = -L; j < L; j += s) { const x = w / 2 + i * Math.cos(a) - j * Math.sin(a), y = h / 2 + i * Math.sin(a) + j * Math.cos(a); if (x < -s || y < -s || x > w + s || y > h + s) continue; const p = clamp(0.5 + ((x / w - 0.5) * Math.cos(side) + (y / h - 0.5) * Math.sin(side)) * 0.95), r = s * (0.16 + 0.56 * p); k.moveTo(x + r, y); k.arc(x, y, r, 0, TAU); } k.fill(); k.restore(); } return Object.assign(c, { wide: w, high: h }); };
      const items = sets.map((b, i) => {
        const c = cells[i], type = setType(b, face(env, i), roll() < 0.3), f = fit(type, c.w * 0.9, c.h * 0.74, tall ? 2.2 : 1.6), a = (i + env.lean) % 2, big = Math.min(c.w * 1.05, c.h * 1.25), kinds = [0, 3, 1, 5, 4, 2], kind = kinds[(i + Math.floor(env.phase * 2)) % 6], other = kinds[(i + 2 + Math.floor(env.phase * 2)) % 6];
        return { type, start: type.start, f, parts: slices(f.cut), x: c.x + c.w / 2, y: c.y + c.h / 2, c, back: shape(kind, kind === 0 ? Math.min(c.w, c.h) * 1.12 : c.w * 0.94, kind === 0 ? Math.min(c.w, c.h) * 1.12 : c.h * 0.94, a ? one : two, true), solid: shape(other, big * 0.62, big * 0.5, a ? two : one, false), off: [(roll() - 0.5) * c.w * 0.4, (roll() - 0.5) * c.h * 0.36], turn: (roll() - 0.5) * 0.16, spin: (roll() - 0.5) * 0.5, mark: Math.floor(roll() * 5), ghost: a ? one : two, ink: a ? two : one, seed: i * 31 + Math.floor(roll() * 90), top: Math.min(1.7, (W * 0.86) / f.w, (H * 0.74) / f.h) };
      });
      // Marks made with the same pen: a loop round the word, a scrawl under it, dashes flying off it, a run of crosses, a spring.
      const strokes = [
        (q, w, h) => { const a = -2.2 + q * TAU * 2.1, r = 1 + 0.07 * q; return [Math.cos(a) * w * 0.58 * r, Math.sin(a) * h * 0.72 * r]; },
        (q, w, h) => { const n = q * 5, k = Math.floor(n), u = n - k; return [(k % 2 ? 0.46 - u * 0.86 : -0.46 + u * 0.92) * w * (1 - k * 0.06), h * (0.6 + k * 0.045 + 0.02 * Math.sin(q * 40))]; },
        null, null,
        (q, w, h) => { const a = q * TAU * 9; return [(-0.5 + q) * w + Math.sin(a) * h * 0.13, h * 0.68 + Math.cos(a) * h * 0.1]; },
      ];
      function mark(g, it, p, tick, w, h) {
        if (p <= 0) return; const shaky = (k) => (chance(tick * 7 + k + it.seed) - 0.5) * m * 0.007; g.lineCap = g.lineJoin = "round"; g.beginPath(); const path = strokes[it.mark];
        if (path) { const n = 90; for (let k = 0; k <= n * p; k++) { const [x, y] = path(k / n, w, h); g.lineTo(x + shaky(Math.floor(k / 4)), y + shaky(Math.floor(k / 4) + 50)); } }
        else if (it.mark === 2) for (let k = 0; k < 22; k++) { const a = (k / 22) * TAU, u = clamp(p * 1.6 - (k % 4) * 0.15), x = Math.cos(a) * w * 0.57, y = Math.sin(a) * h * 0.72, l = m * (0.05 + 0.05 * chance(k + it.seed)) * u; if (u > 0) { g.moveTo(x + shaky(k), y + shaky(k + 9)); g.lineTo(x + Math.cos(a) * l + shaky(k + 3), y + Math.sin(a) * l + shaky(k + 5)); } }
        else for (let k = 0; k < 7; k++) { const u = clamp(p * 7 - k), s = m * 0.022, x = (-0.42 + k * 0.14) * w, y = h * 0.68 + shaky(k); if (u > 0) { g.moveTo(x - s, y - s); g.lineTo(x + s * (2 * u - 1), y + s * (2 * u - 1)); if (u > 0.5) { g.moveTo(x + s, y - s); g.lineTo(x - s, y + s); } } }
        g.stroke();
      }
      // The page behind the words only changes eight times a second, so it's kept until it does.
      const page = board(W * 1.12 * sharp, F * 1.12 * sharp), under = page.getContext("2d"); let kept = null; const began = items.map((it) => Math.ceil(it.start * 8));
      return (g, t) => {
        const tick = Math.floor(t * 8), i = nowAt(items, t, 0.1), held = pull(items[i].type.words, t), jog = (k, a) => (chance(tick * 3.7 + k) - 0.5) * a, slip = push(words, t, 0.12);
        const solid = (g, k, z, slip) => { const it = items[k], { solid } = it; g.save(); g.translate(it.x + it.off[0] + m * 0.02 * slip + jog(k + 60, m * 0.005), it.y + it.off[1] + jog(k + 70, m * 0.005)); g.rotate(it.spin + tick * 0.012 * (k % 2 ? 1 : -1)); g.scale(z, z); g.drawImage(solid, -solid.wide / 2, -solid.high / 2, solid.wide, solid.high); g.restore(); };
        // First pass: the whole page of shapes is there from the start.
        if (kept !== tick) { kept = tick; const g = under; g.setTransform(sharp, 0, 0, sharp, W * 0.06 * sharp, F * 0.06 * sharp); flood(g, W, H, paper); g.globalCompositeOperation = "multiply"; items.forEach((it, k) => { const { back } = it, ago = tick - began[k], z = 1 + 0.12 * (ago >= 0 ? Math.exp(-ago / 2) : 0) + 0.03 * Math.sin(tick * 0.7 + k * 2); g.save(); g.translate(it.x + jog(k, m * 0.006), it.y + jog(k + 20, m * 0.006)); g.rotate(-it.turn + jog(k + 40, 0.012) + 0.05 * Math.sin(tick * 0.16 + k)); g.scale(z, z); g.drawImage(back, -back.wide / 2, -back.high / 2, back.wide, back.high); g.restore(); }); items.forEach((_, k) => { if (tick - began[k] >= 6) solid(g, k, 1, 0); }); }
        g.globalCompositeOperation = "source-over"; g.drawImage(page, -W * 0.06, -F * 0.06, W * 1.12, F * 1.12);
        env.encore?.(g, "paper", paper); g.globalCompositeOperation = "multiply";
        // Second pass: a solid shape drops in with each word.
        items.forEach((it, k) => { const since = t - it.start; if (since >= -0.05 && tick - began[k] < 6) solid(g, k, 1 + 0.6 * Math.exp(-Math.floor((since + 0.05) * 12) * 0.9), slip); });
        // Third: the words. Whoever's being sung comes forward and grows over its neighbours.
        const order = items.map((_, k) => k).filter((k) => k !== i); order.push(i);
        for (const k of order) {
          const it = items[k], next = items[k + 1], since = t - it.start; if (since < -0.12) continue; const on = land(since, 0.12, 0.12, 0.13), off = next ? 1 - (1 - clamp((t - next.start + 0.1) / 0.28)) ** 3 : 0, big = lerp(1, it.top, clamp(on, 0, 1.2) * (1 - off)) * (k === i ? 1 + 0.12 * held : 1), now = k === i, w = it.f.w * big, h = it.f.h * big;
          const x = clamp(lerp(it.x, W / 2, 0.35 * (1 - off)), w / 2 + W * 0.065, W - w / 2 - W * 0.065), y = clamp(it.y, h / 2 + H * 0.05, H - h / 2 - H * 0.09), turn = it.turn * (now ? 0.45 : 1) + jog(k + 30, 0.012) + (since > 0 ? 0.05 * Math.exp(-since / 0.16) * Math.sin(since * 19) : 0);
          g.save(); g.translate(x + jog(k + 80, m * 0.005), y + jog(k + 90, m * 0.005)); g.rotate(turn); g.scale(big, big);
          // The paper is left bare round the word being sung, as if it had been cut out and stuck down.
          if (now) { g.globalCompositeOperation = "source-over"; g.strokeStyle = g.fillStyle = paper; draw(g, it.f.cut, it.f.w, it.f.h, t, "stamp", { stroke: 34, landed: true }); g.globalCompositeOperation = "multiply"; }
          // What's left of the line is only pencilled in.
          if (now) for (const { a, b, at } of it.parts) if (t < at - 0.02) { g.save(); g.beginPath(); g.rect((a - 0.5) * it.f.w, -it.f.h, (b - a) * it.f.w, it.f.h * 2); g.clip(); g.strokeStyle = blend(paper, pen, 0.5); draw(g, it.f.cut, it.f.w, it.f.h, 1e9, "stamp", { stroke: 3 }); g.restore(); }
          const slide = m * (0.011 + 0.03 * (now ? slip : 0)) + jog(k + 11, m * 0.004); g.fillStyle = it.ghost; g.save(); g.translate(slide, slide * 0.7); draw(g, it.f.cut, it.f.w, it.f.h, t, "stamp", { landed: true }); g.restore();
          g.fillStyle = now || off < 0.5 ? pen : it.ink; if (!now && off >= 0.5) g.globalAlpha = 0.95; draw(g, it.f.cut, it.f.w, it.f.h, t, "stamp", { landed: true }); g.globalAlpha = 1;
          if (now) { g.strokeStyle = blend(it.ink, pen, 0.12); g.lineWidth = m * 0.011; mark(g, it, clamp((since - 0.08) / 0.42), tick, it.f.w, it.f.h); }
          g.restore();
        }
        // Crosses in the corners, for lining the passes up. Nobody has.
        g.strokeStyle = pen; g.lineWidth = Math.max(1, m * 0.0022); g.beginPath(); for (const [x, y] of [[0.045, 0.05], [0.955, 0.05], [0.045, 0.95], [0.955, 0.95]]) { const X = W * x, Y = F * y, s = m * 0.022; g.moveTo(X - s, Y); g.lineTo(X + s, Y); g.moveTo(X, Y - s); g.lineTo(X, Y + s); g.moveTo(X + s * 0.55, Y); g.arc(X, Y, s * 0.55, 0, TAU); } g.stroke(); g.globalCompositeOperation = "source-over";
      };
    }
    return { own: { zine: 9 }, scenes: { zine } };
  });

  /* ---------- Country: boardwalk ---------- */
  // Signs painted straight onto the planks, one above another, on a wall as tall as the song. Every word is cut from thick wood type:
  // its sides shoot out as it lands, and the sun going over swings them round. The camera cranes from one sign to the next.
  Show.enrich("country", ({ screen, setType, fit, gather, face, board, blend, vivid, light, flood, cover }) => {
    function boardwalk(env, words) {
      const { W, H, roll, way, phase } = env, F = screen.h, tall = H > W, m = Math.min(W, H), sharp = Math.min(1.5, screen.dpr || 1), high = H * (tall ? 0.8 : 0.93);
      const down = (c, l) => { for (let k = 0; light(c) > l && k < 12; k++) c = blend(c, "#1a0d08", 0.16); return c; }, soot = down(blend(way.hero, "#1a0d08", 0.6), 0.1), cream = blend(vivid(way.hero, 85, 0.94, 0.04), "#fff0cf", 0.6), red = down(vivid(way.a, 30, 0.52, 0.17), 0.42), blue = down(vivid(way.b, 200, 0.42, 0.1), 0.33), gold = vivid(blend(way.a, "#ffb52e", 0.6), 80, 0.8, 0.15);
      // Three ways to paint a sign: [ground, rays, letters, lower half of the letters, line inside them, sides]
      const paints = [[red, blend(red, gold, 0.24), cream, gold, red, soot], [blend(cream, gold, 0.25), blend(cream, gold, 0.62), red, blue, cream, soot], [blue, blend(blue, cream, 0.2), gold, cream, blue, soot]];
      const sets = gather(words, tall ? 9 : 9, 0.32), items = sets.map((b, i) => {
        // On a phone a short word hangs as an upright sign, a letter to each board.
        const alone = b.length === 1 && Array.from(b[0].text).length, upright = tall && alone >= 2 && alone <= 6 && !b[0].run && i % 2 === env.lean, one = alone ? [{ ...b[0], tuck: false }] : b, long = b.reduce((n, w) => n + w.text.length, 0), type = setType(one, tall && !upright && long > 6 ? "any" : face(env, i), upright || roll() < 0.6), f = fit(type, W * (tall ? 0.84 : 0.82), high * (tall ? 0.62 : 0.6), long < 2 ? 1.2 : tall ? 4.6 : 2.2); lettering(f.cut, true);
        return { type, start: type.start, f, upright, paint: paints[(i + env.lean) % 3], bow: Math.floor(roll() * 4), y: i * high, w: f.w, h: upright ? high * 0.8 : f.h };
      });
      // The wall itself, as shade and light to lay over any paint: boards, grain, knots, nail heads and years of weather.
      const wide = W * 1.12, wall = board(wide * sharp, high * sharp); { const k = wall.getContext("2d"), n = tall ? 9 : 7, bh = high / n; k.scale(sharp, sharp); for (let i = 0; i < n; i++) { const y = i * bh; k.fillStyle = i % 2 ? `rgba(0,0,0,${0.03 + roll() * 0.09})` : `rgba(255,240,210,${0.02 + roll() * 0.05})`; k.fillRect(0, y, wide, bh); for (let j = 0; j < 26; j++) { const y1 = y + roll() * bh, a = roll() * 9, x0 = roll() * wide * 0.8, l = wide * (0.1 + roll() * 0.5); k.strokeStyle = j % 3 ? `rgba(20,8,0,${0.05 + roll() * 0.12})` : `rgba(255,235,200,${0.04 + roll() * 0.1})`; k.lineWidth = 0.5 + roll() * 1.4; k.beginPath(); for (let x = 0; x <= l; x += 24) k.lineTo(x0 + x, clamp(y1 + Math.sin((x0 + x) * 0.008 + a) * bh * 0.05, y, y + bh)); k.stroke(); } for (let j = 0; j < 9; j++) { k.fillStyle = `rgba(30,14,4,${0.08 + roll() * 0.14})`; k.fillRect(roll() * wide, y + roll() * bh, 10 + roll() * 70, 0.8 + roll() * 1.6); } k.fillStyle = "rgba(10,4,0,.5)"; k.fillRect(0, y + bh - 1.8, wide, 1.8); k.fillStyle = "rgba(255,236,205,.16)"; k.fillRect(0, y, wide, 1.3); const joint = wide * (0.15 + roll() * 0.7); k.fillStyle = "rgba(10,4,0,.42)"; k.fillRect(joint, y, 1.8, bh); for (const x of [joint - 9, joint + 10]) for (const v of [0.25, 0.75]) { k.beginPath(); k.arc(x, y + bh * v, 1.9, 0, TAU); k.fill(); } } }
      const O = [0, 0], diamond = (g, x, y, a, b) => { g.moveTo(x - a, y); g.lineTo(x, y - b); g.lineTo(x + a, y); g.lineTo(x, y + b); g.closePath(); };
      function sign(g, it, i, t, now, from, to) {
        const [ground, ray, ink, low, line, side] = it.paint, since = t - it.start, held = now ? pull(it.type.words, t) : 0, hit = since > 0 ? Math.exp(-since / 0.22) : 0, w = it.w, h = it.h, sun = 0.62 * Math.sin(t * 0.5 + phase + i), vx = W * 0.42 * sun, vy = high * (0.62 + 0.1 * Math.cos(t * 0.6 + i));
        g.save(); if (!now) { g.beginPath(); g.rect(-W * 0.6, from, W * 1.2, to - from); g.clip(); } g.fillStyle = ground; g.fillRect(-W * 0.6, -high / 2, W * 1.2, high);
        env.encore?.(g, "tile", ground, [-W * 0.6, -high / 2, W * 1.2, high]);
        // Rays from the same point the letters' sides run away to.
        g.fillStyle = ray; g.beginPath(); const many = tall ? 18 : 26, R = Math.hypot(W, high) * 1.3, spin = t * 0.05 + 0.06 * hit; for (let k = 0; k < many; k++) { const a = (k / many) * TAU + spin, b = a + (TAU / many) * (0.42 + 0.14 * hit); g.moveTo(vx, vy); g.lineTo(vx + Math.cos(a) * R, vy + Math.sin(a) * R); g.lineTo(vx + Math.cos(b) * R, vy + Math.sin(b) * R); } g.fill();
        // Border: a scalloped valance top and bottom, a ruled line, and diamonds that turn over in a wave.
        const s = W / (tall ? 9 : 18), edge = high / 2; g.fillStyle = line === ground ? ink : line; g.beginPath(); for (const e of [-1, 1]) { g.rect(-W * 0.6, e < 0 ? -edge : edge - m * 0.03, W * 1.2, m * 0.03); for (let k = -Math.ceil((W * 0.6) / s); k * s < W * 0.62; k++) { const r = s * (0.44 + 0.07 * Math.sin(t * 2.4 - k * 0.6 + i)); g.moveTo(k * s + r, e * (edge - m * 0.03)); g.arc(k * s, e * (edge - m * 0.03), r, 0, TAU); } } g.fill();
        g.fillStyle = ground; g.beginPath(); for (const e of [-1, 1]) for (let k = -Math.ceil((W * 0.6) / s); k * s < W * 0.62; k++) diamond(g, k * s, e * (edge - m * 0.036), s * 0.16 * Math.abs(Math.cos(t * 1.2 - k * 0.5)) + 1, s * 0.2); g.fill();
        if (since > -0.16 && to > -h * 0.62 && from < h * 0.62) {
          const loops = it.f.cut.loops, letters = it.f.cut.letters, n = letters.length, deep = 0.19 * (0.35 * clamp((since + 0.1) / 0.1) + 0.65 * land(since - 0.05, 0.12, 0.5, 0.17)) + 0.05 * held + 0.012 * Math.sin(t * 1.3 + i), cell = h / n;
          letters.forEach((l, k) => { const late = l.t + (n > 1 ? (0.09 * k) / n : 0), p = land(t - late, 0.14, 0.14, 0.13); l.z = p <= 0 ? 0 : 1 + 0.5 * (1 - Math.min(1, p)) + 0.5 * (p - Math.min(1, p)); l.k = k; l.bob = Math.sin(t * 1.7 + k * 0.7) * h * 0.008; });
          if (!it.upright) seated(it.f.cut, t, 2.6);
          bend(loops, letters, (x, y, l, o) => {
            let X, Y, mid = (l.x0 + l.x1) / 2;
            if (it.upright) { const lw = (l.x1 - l.x0) * w, z = Math.min((W * 0.62) / lw, 6); X = (x - mid) * w * z * l.z; Y = -h / 2 + cell * (l.k + 0.5) + (y - 0.5) * cell * 0.86 * l.z; }
            else { x = seat(x, l); y = seatY(y, l); mid = seat(mid, l); X = ((mid - 0.5) + (x - mid) * l.z) * w; const u = X / (w / 2), arch = u * u; let top = -0.5, foot = 0.5; if (it.bow === 0) top += 0.2 * arch; else if (it.bow === 1) { top += 0.13 * arch - 0.05; foot -= 0.13 * arch - 0.05; } else if (it.bow === 2) { top += 0.16 * arch - 0.08; foot += 0.16 * arch - 0.08; } else { top += 0.09 * u - 0.05; foot += 0.09 * -u + 0.02; } const c = (top + foot) / 2; Y = (c + (y - 0.5) * (foot - top) * l.z) * h * (1 + 0.1 * held) + l.bob; }
            o[0] = X; o[1] = Y;
          });
          const seen = loops.filter((l) => letters[l.n].z > 0);
          // The sides, in three tones by which way they face. Only the ones you could see from here.
          const tones = [blend(side, ink, 0.05), blend(side, ink, 0.24), blend(side, ink, 0.42)], packs = [[], [], []];
          for (const { q } of seen) for (let a = q.length - 2, b = 0; b < q.length; a = b, b += 2) { const ex = q[b] - q[a], ey = q[b + 1] - q[a + 1], dx = vx - q[a], dy = vy - q[a + 1]; if (ex * dy - ey * dx <= 0) continue; const l = Math.hypot(ex, ey) || 1, flat = ex / l; packs[flat > 0.72 ? 0 : ey < 0 ? 1 : 2].push(q[a], q[a + 1], q[b], q[b + 1]); }
          packs.forEach((p, k) => { g.fillStyle = tones[k]; g.beginPath(); for (let a = 0; a < p.length; a += 4) { g.moveTo(p[a], p[a + 1]); g.lineTo(p[a + 2], p[a + 3]); g.lineTo(p[a + 2] + (vx - p[a + 2]) * deep, p[a + 3] + (vy - p[a + 3]) * deep); g.lineTo(p[a] + (vx - p[a]) * deep, p[a + 1] + (vy - p[a + 1]) * deep); g.closePath(); } g.fill(); });
          trail(g, seen); g.fillStyle = ink; g.fill(); g.save(); g.clip();
          // Two colours meeting in a sawtooth halfway down, and a line following the edge just inside it.
          g.fillStyle = low; if (it.upright) for (let k = 0; k < n; k++) g.fillRect(-W / 2, -h / 2 + cell * (k + 0.53), W, cell * 0.47); else { const teeth = tall ? 18 : 34, z = w / teeth; g.beginPath(); g.moveTo(-W, h * 1.2); for (let k = -4; k <= teeth + 4; k++) { const x = -w / 2 + k * z; g.lineTo(x, h * 0.075); g.lineTo(x + z / 2, h * 0.015); } g.lineTo(W, h * 1.2); g.fill(); }
          if (!it.upright) { g.strokeStyle = line; g.lineWidth = m * 0.013; g.stroke(); } g.restore();
          const into = m * 0.0105; g.lineJoin = "round"; g.strokeStyle = line; g.lineWidth = m * 0.0048; g.beginPath(); for (const { q } of seen) { const N = q.length; let open = false; for (let a = 0; a <= N; a += 2) { const b = a % N, p = (b + N - 2) % N, n1 = (b + 2) % N; let ax = q[b] - q[p], ay = q[b + 1] - q[p + 1], bx = q[n1] - q[b], by = q[n1 + 1] - q[b + 1]; const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1; ax /= la; ay /= la; bx /= lb; by /= lb; const d = Math.max(0.35, 1 + ax * bx + ay * by), x = q[b] + ((ay + by) / d) * into, y = q[b + 1] - ((ax + bx) / d) * into; if (open) g.lineTo(x, y); else g.moveTo(x, y); open = true; } } g.stroke(); g.strokeStyle = side; g.lineWidth = m * 0.0035; trail(g, seen); g.stroke();
        }
        g.drawImage(wall, 0, (from + high / 2) * sharp, wall.width, (to - from) * sharp, -wide / 2, from, wide, to - from); g.restore();
      }
      return (g, t) => {
        const i = nowAt(items, t, 0.2), it = items[i], before = items[i - 1], p = before ? land(t - it.start, 0.2, 0.035, 0.11) : 1, y = before ? lerp(before.y, it.y, p) : it.y, sag = 0.006 * Math.sin(t * 0.9) + (before && p < 1 ? 0.02 * Math.sin(p * Math.PI) * (i % 2 ? 1 : -1) : 0);
        flood(g, W, H, soot); g.translate(W / 2, H / 2); g.rotate(sag); g.translate(0, -y + H * 0.01 * Math.sin(t * 0.6));
        // The one being sung first, so its neighbours tidy up whatever runs over its edges.
        for (const k of [i, i - 1, i + 1]) { if (!items[k]) continue; const at = items[k].y - y; if (Math.abs(at) > (H * 1.1 + high) / 2) continue; g.save(); g.translate(0, items[k].y); sign(g, items[k], k, t, k === i, Math.max(-high / 2, -at - H * 0.58), Math.min(high / 2, -at + H * 0.58)); g.restore(); }
        // Above the first sign and below the last there's more wall, painted plain.
        for (const [k, side] of [[0, -1], [items.length - 1, 1]]) { const e = items[k].y + (side * high) / 2; if (Math.abs(e - y) > H * 0.6) continue; g.fillStyle = blend(items[k].paint[0], soot, 0.45); g.fillRect(-W * 0.6, side < 0 ? e - H * 0.4 : e, W * 1.2, H * 0.4); g.drawImage(wall, 0, 0, wall.width, wall.height / 2, -wide / 2, side < 0 ? e - high / 2 : e, wide, high / 2); }
      };
    }
    return { own: { boardwalk: 9 }, scenes: { boardwalk } };
  });
})();
