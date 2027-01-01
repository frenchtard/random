// Scenes any genre can draw on that build the words out of something: squares, light bulbs, thread, a turning globe.
"use strict";
Show.share(({ asSet, packed, screen, vivid, settle, clamp, lerp, out, inOut, TAU, fit, setType, draw, gather, bites, face, blend, spring, sway, over, flood, light, board, inkOn, legible, glow, lamp, joltAt, says, lag }) => {
  const STRIPED = new Set(["monoton"]), whole = (f) => (STRIPED.has(f) ? "any" : f);
  const nowAt = (items, t, early) => { let i = 0; while (i < items.length - 1 && t >= items[i + 1].t - early) i++; return i; };
  const crisp = () => Math.min(2, screen.dpr);

  /* ---------- Crossword ---------- */
  // Each word is written through the last one, at a letter they share.
  function crossword(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), bed = blend(way.ground, light(way.ground) > 0.5 ? "#000000" : "#ffffff", 0.06), taken = new Map(), key = (x, y) => `${x},${y}`;
    const list = words.map((w) => ({ w, s: [...says(w).toUpperCase().normalize("NFC")].filter((c) => /[\p{L}\p{N}]/u.test(c)) })).filter((x) => x.s.length), laid = [];
    // Fits if every square is empty or already holds that letter, and nothing touches it that isn't part of it.
    const fits = (s, x, y, d) => { let shared = 0; const [dx, dy] = d ? [0, 1] : [1, 0]; if (taken.has(key(x - dx, y - dy)) || taken.has(key(x + dx * s.length, y + dy * s.length))) return -1; for (let k = 0; k < s.length; k++) { const cx = x + dx * k, cy = y + dy * k, c = taken.get(key(cx, cy)); if (c) { if (c.c !== s[k] || c.d === d) return -1; shared++; } else if (taken.has(key(cx + dy, cy + dx)) || taken.has(key(cx - dy, cy - dx))) return -1; } return shared; };
    list.forEach(({ w, s }, i) => {
      let best = null; const last = laid[i - 1], mid = last ? [last.x + (last.d ? 0 : last.s.length / 2), last.y + (last.d ? last.s.length / 2 : 0)] : [0, 0];
      const offer = (x, y, d, cost) => { const n = fits(s, x, y, d); if (n < 0) return; const far = Math.hypot(x + (d ? 0 : s.length / 2) - mid[0], y + (d ? s.length / 2 : 0) - mid[1]); const c = cost + far - n * 5 + (Boolean(d) !== tall ? (tall ? 4.6 : 2.6) * Math.max(0, s.length - 4) : 0); if (!best || c < best.c) best = { x, y, d, c }; };
      if (!last) best = { x: 0, y: 0, d: tall && s.length > 5 ? 1 : 0 };
      else {
        for (const p of laid.slice(-3)) p.s.forEach((c, a) => s.forEach((e, k) => { if (c === e) { const d = 1 - p.d; offer(p.x + (p.d ? 0 : a) - (d ? 0 : k), p.y + (p.d ? a : 0) - (d ? k : 0), d, p === last ? 0 : 3); } }));
        if (!best) for (let r = 2; r < 12 && !best; r++) for (const d of [1 - last.d, last.d]) for (let q = -r; q <= r; q++) for (const [x, y] of [[q, -r], [q, r], [-r, q], [r, q]]) offer(Math.round(mid[0]) + x - (d ? 0 : s.length >> 1), Math.round(mid[1]) + y - (d ? s.length >> 1 : 0), d, 9);
        if (!best) best = { x: Math.round(mid[0]), y: Math.round(mid[1]) + 14, d: 0 };
      }
      const it = { ...best, s, t: w.start, w, ink: i % 3, gap: clamp(((w.end - w.start) * 0.5) / s.length, 0.018, 0.09) }; laid.push(it); s.forEach((c, k) => { const q = key(it.x + (it.d ? 0 : k), it.y + (it.d ? k : 0)); if (!taken.has(q)) taken.set(q, { c, d: it.d }); });
    });
    const font = setType([words[0]], whole(face(env, 0)), true).cut(1).font.replace(/[\d.]+px/, "100px"), tiles = [way.hero, way.a, way.b].map((c) => legible(c, bed, light(bed) > 0.5 ? "#000000" : "#ffffff", 0.22)), sheet = new Map();
    // One picture per letter and colour, since they turn over and over.
    const S = Math.round(120 * crisp()), tile = (c, ink) => { const q = c + ink; if (!sheet.has(q)) { const p = board(S, S), z = p.getContext("2d"), bg = tiles[ink]; z.scale(S / 100, S / 100); z.fillStyle = blend(bg, "#000000", 0.28); z.fillRect(2, 5, 96, 95); z.fillStyle = bg; z.fillRect(2, 2, 96, 92); z.fillStyle = "rgba(255,255,255,.16)"; z.fillRect(2, 2, 96, 3); z.font = font; z.textBaseline = "alphabetic"; const b = z.measureText(c), w = b.actualBoundingBoxLeft + b.actualBoundingBoxRight, h = b.actualBoundingBoxAscent + b.actualBoundingBoxDescent, s = Math.min(76 / w, 70 / h, 1.5); z.translate(50, 48); z.scale(s, s); z.fillStyle = inkOn(way, bg); z.fillText(c, b.actualBoundingBoxLeft - w / 2, b.actualBoundingBoxAscent - h / 2); sheet.set(q, p); } return sheet.get(q); };
    // The camera frames the word being sung and, when there's room, the one it grew from.
    const frame = laid.map((it, i) => { const x1 = it.x + (it.d ? 1 : it.s.length), y1 = it.y + (it.d ? it.s.length : 1), p = laid[i - 1], both = p && [Math.min(it.x, p.x), Math.min(it.y, p.y), Math.max(x1, p.x + (p.d ? 1 : p.s.length)), Math.max(y1, p.y + (p.d ? p.s.length : 1))]; const b = both && Math.max((both[2] - both[0]) / W, (both[3] - both[1]) / H) * m < 5.6 ? both : [it.x, it.y, x1, y1]; return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, Math.min((W * 0.84) / (b[2] - b[0]), (H * 0.8) / (b[3] - b[1]), m * 0.3)]; });
    const lean = (roll() - 0.5) * 0.12;
    if (!laid.length) return (g) => { flood(g, W, H, bed); env.encore?.(g, "hall", bed); };
    return (g, t, age) => {
      flood(g, W, H, bed); let [x, y, s] = frame[0]; for (let i = 1; i < laid.length; i++) { const p = spring(t - laid[i].t + 0.16, 9, 0.13); x += (frame[i][0] - x) * p; y += (frame[i][1] - y) * p; s += (frame[i][2] - s) * clamp(p); }
      env.encore?.(g, "wall", bed);
      s *= 1 + 0.02 * Math.sin(age * 0.8); g.translate(W / 2, H / 2); g.rotate(lean + 0.025 * Math.sin(age * 0.6)); g.scale(s, s); g.translate(-x, -y);
      // Empty squares all round, a few of them blacked out.
      const reach = Math.hypot(W, H) / 2 / s + 1; g.lineWidth = 0.03; g.strokeStyle = blend(bed, way.hero, 0.22); g.beginPath(); for (let q = Math.floor(x - reach); q <= x + reach; q++) { g.moveTo(q, y - reach); g.lineTo(q, y + reach); } for (let q = Math.floor(y - reach); q <= y + reach; q++) { g.moveTo(x - reach, q); g.lineTo(x + reach, q); } g.stroke();
      g.fillStyle = blend(bed, way.b, 0.32); g.beginPath(); for (let a = Math.floor(x - reach); a <= x + reach; a++) for (let b = Math.floor(y - reach); b <= y + reach; b++) { const v = Math.sin(a * 12.9 + b * 78.2 + env.phase) * 43758.5; if (v - Math.floor(v) > 0.8 && !taken.has(key(a, b))) g.rect(a, b, 1, 1); } g.fill();
      const i = laid.reduce((n, it, k) => (t >= it.t - 0.15 ? k : n), 0);
      laid.forEach((it, n) => it.s.forEach((c, k) => {
        const u = t - it.t + 0.1 - (it.w.over ? lag(it.w, k) : k * it.gap); if (u <= 0) return; const cx = it.x + (it.d ? 0 : k) + 0.5, cy = it.y + (it.d ? k : 0) + 0.5, p = spring(u, 17, 0.12), here = n === i, wave = here ? 0.05 * Math.sin(t * 5 - k * 0.8) : 0.014 * Math.sin(t * 2 + cx + cy), hop = 1 + 0.75 * Math.exp(-u / 0.08) * (1 - p), z = (here ? 1.03 : 0.97) * hop;
        g.save(); g.translate(cx, cy + wave); g.rotate((1 - p) * 0.7 * (k % 2 ? 1 : -1) + wave * 0.5); g.scale(z * Math.max(0.05, Math.abs(p)), z); g.globalAlpha = 0.25; g.fillStyle = "#000"; g.fillRect(-0.44, -0.4, 0.96, 0.98); g.globalAlpha = 1; g.drawImage(tile(c, it.ink), -0.5, -0.5, 1, 1); g.restore();
      }));
    };
  }

  /* ---------- Marquee ---------- */
  // Upright screens get the sort of sign that hangs down the side of the building.
  // A theatre front: every letter is made of bulbs, and more of them chase each other round the edge.
  // Faces that survive being spelled out in bulbs.
  const BOLD = new Set(["any", "anton", "bowlby", "slab", "jersey", "gothic", "bagel", "silkscreen", "chango"]);
  function marquee(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, 9), 0.4), cell = m / (tall ? 38 : 42), edge = cell * 3, cols = Math.floor((W - edge * 2) / cell), rows = Math.floor((H - edge * 2) / cell), ox = (W - cols * cell) / 2, oy = (H - rows * cell) / 2, q = crisp(), wall = blend(blend(way.ground, "#000000", light(way.ground) > 0.5 ? 0.82 : 0.6), way.b, 0.08), warm = [legible(vivid(way.a, 75), wall, "#ffffff", 0.4), legible(vivid(way.b, 330), wall, "#ffffff", 0.4)];
    const z = board(cols, rows).getContext("2d", { willReadFrequently: true });
    const bulb = (c, on) => { const p = board(cell * 2 * q, cell * 2 * q), g = p.getContext("2d"), r = p.width / 2; if (on) { const v = g.createRadialGradient(r, r, 0, r, r, r); v.addColorStop(0, "#ffffff"); v.addColorStop(0.14, blend(c, "#ffffff", 0.7)); v.addColorStop(0.34, c); v.addColorStop(0.43, blend(c, "#000000", 0.25)); v.addColorStop(0.48, `${c}48`); v.addColorStop(1, `${c}00`); g.fillStyle = v; g.fillRect(0, 0, r * 2, r * 2); } else { g.fillStyle = blend(wall, "#000000", 0.45); g.beginPath(); g.arc(r, r, r * 0.4, 0, TAU); g.fill(); g.fillStyle = blend(wall, c, 0.2); g.beginPath(); g.arc(r, r, r * 0.33, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,.22)"; g.beginPath(); g.arc(r * 0.88, r * 0.86, r * 0.09, 0, TAU); g.fill(); } return p; };
    const off = bulb(warm[0], false), on = warm.map((c) => bulb(c, true));
    const dark = board(W * q, H * q), dg = dark.getContext("2d"); dg.scale(q, q); dg.fillStyle = wall; dg.fillRect(0, 0, W, H); for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) dg.drawImage(off, ox + (x - 0.5) * cell, oy + (y - 0.5) * cell, cell * 2, cell * 2);
    const items = sets.map((b, i) => { const f = face(env, i), type = setType(b, BOLD.has(f) ? f : "any", true); return { t: type.start, type, b, look: BOLD.has(f) ? f : "any", ink: (i + env.lean) % 2, how: Math.floor(roll() * 3), pic: null }; });
    const lit = (it) => it.pic || asSet(it.t, () => wire(it));
    function wire(it) {
      const turn = tall && it.type.text.length > 3, f = turn ? packed(it.b, it.look, true, rows * 0.94, cols * 0.86, 1.7) : packed(it.b, it.look, true, cols * 0.96, rows * (tall ? 0.5 : 0.9), 1.6); z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, cols, rows); z.translate(cols / 2, rows / 2); if (turn) z.rotate(Math.PI / 2); z.fillStyle = "#000"; f.draw(z);
      // Shaved a little, or the holes in the letters fill up with light. Letters only a few bulbs wide can't spare any.
      const shave = (r) => 1.2 * clamp((r.w / r.long - 6.5) / 5); z.globalCompositeOperation = "destination-out"; f.draw(z, (r) => ({ stroke: (Math.max(0.01, shave(r)) * r.cut.w) / r.w })); z.globalCompositeOperation = "source-over";
      const d = z.getImageData(0, 0, cols, rows).data, p = board(W * q, H * q), g = p.getContext("2d"); g.scale(q, q); g.globalCompositeOperation = "lighter"; it.on = []; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (d[(y * cols + x) * 4 + 3] > 135) { g.drawImage(on[it.ink], ox + (x - 0.5) * cell, oy + (y - 0.5) * cell, cell * 2, cell * 2); it.on.push([x, y]); } return (it.pic = p);
    }
    const rim = []; { const a = cell * 1.9, w = W - a * 2, h = H - a * 2, n = Math.floor((w + h) / cell / 1.5) * 2, all = (w + h) * 2; for (let i = 0; i < n; i++) { let s = (i / n) * all; rim.push(s < w ? [a + s, a] : (s -= w) < h ? [a + w, a + s] : (s -= h) < w ? [a + w - s, a + h] : [a, a + h - (s - w)]); } }
    return (g, t, age) => {
      over(g); const i = nowAt(items, t, 0.1), it = items[i], u = t - it.t + 0.1, jolt = joltAt(it.type.words, t), zoom = 1.015 + 0.012 * Math.sin(age * 0.7) + 0.018 * jolt; if (u > 0.2 && items[i + 1]) lit(items[i + 1]); lit(it);
      g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.rotate(0.006 * Math.sin(age * 0.9)); g.translate(-W / 2, -H / 2); g.fillStyle = wall; g.fillRect(-W, -H, W * 3, H * 3); g.drawImage(dark, 0, 0, W, H);
      env.encore?.(g, "mist", wall);
      g.save(); g.globalCompositeOperation = "lighter";
      const show = (x, p, back) => { // bulbs come on in the order the board is wired
        const pic = lit(x), n = 26; if (p >= 1 !== back && (back ? p <= 0 : p >= 1)) { if (!back) g.drawImage(pic, 0, 0, W, H); return; }
        g.save(); g.beginPath(); for (let k = 0; k < n; k++) { const on = it.how === 0 ? k / n : it.how === 1 ? Math.abs(k - n / 2) / (n / 2) : ((k * 7) % n) / n; if (on < p === !back) g.rect((W * k) / n, 0, W / n + 0.5, H); } g.clip(); g.drawImage(pic, 0, 0, W, H); g.restore();
      };
      if (items[i - 1] && u < 0.12) show(items[i - 1], u / 0.12, true); show(it, u / 0.12, false);
      // A few are always about to go, and a gleam keeps running across the rest.
      if (u > 0.16) { const s = ((t * 0.55 + env.phase) % 1.5) * (cols + rows * 0.5); for (const [x, y] of it.on) { const near = 1 - Math.abs(x + y * 0.5 - s) / 3.5; if (near > 0) { g.globalAlpha = near * 0.75; g.drawImage(on[it.ink], ox + (x - 0.5) * cell, oy + (y - 0.5) * cell, cell * 2, cell * 2); } } }
      const step = Math.floor(t * 7 + i * 2); rim.forEach(([x, y], k) => { const lit = (k - step) % 3 === 0 || (k - step) % 3 === -0; g.globalAlpha = lit ? 1 : 0.22 + 0.3 * jolt; g.drawImage(on[(it.ink + 1) % 2], x - cell * 1.15, y - cell * 1.15, cell * 2.3, cell * 2.3); }); g.restore();
      if (u > 0.16) { g.fillStyle = wall; for (let k = 0; k < 3; k++) { const n = Math.floor(t * 5 + k * 1.7), b = it.on[Math.floor((Math.abs(Math.sin(n * 91.7 + k * 13)) * it.on.length))]; if (b && n % 3) { g.globalAlpha = 0.6; g.beginPath(); g.arc(ox + (b[0] + 0.5) * cell, oy + (b[1] + 0.5) * cell, cell * 0.36, 0, TAU); g.fill(); } } g.globalAlpha = 1; }
    };
  }

  /* ---------- Stitched ---------- */
  // Thread on cloth: an outline run round by hand, then filled in.
  function stitched(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, tall ? 5 : 4), 0.6), q = crisp(), dark = light(way.ground) < 0.5, cloth = blend(way.ground, dark ? "#ffffff" : "#000000", 0.04), n = sets.length, per = tall ? 1 : n > 2 ? 2 : 1, rowsN = Math.ceil(n / per);
    const weave = board(8 * q, 8 * q), wz = weave.getContext("2d"); wz.scale(q, q); wz.fillStyle = cloth; wz.fillRect(0, 0, 8, 8); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const over = (x + y) % 2; wz.fillStyle = `rgba(${over ? "255,255,255" : "0,0,0"},${over ? 0.07 : 0.1})`; wz.fillRect(x * 2 + 0.2, y * 2 + 0.2, 1.7, 1.7); }
    const threads = [way.hero, legible(way.a, cloth, dark ? "#ffffff" : "#000000", 0.32), legible(way.b, cloth, dark ? "#ffffff" : "#000000", 0.32)];
    const items = sets.map((b, i) => {
      const row = Math.floor(i / per), inRow = Math.min(per, n - row * per), cw = (W * 0.92) / inRow, type = setType(b, whole(face(env, i)), roll() < env.mood.shout), f = fit(type, cw * 0.9, ((H * 0.86) / rowsN) * 0.8, 1.35), c = threads[(i + env.lean) % 3];
      return { t: type.start, end: type.end, type, f, c, x: W * 0.04 + cw * ((i % per) + 0.5), y: H * 0.07 + ((H * 0.86) / rowsN) * (row + 0.5), turn: (roll() - 0.5) * 0.09, slope: roll() < 0.5 ? 0.5 : -0.6, pic: null };
    });
    const pad = m * 0.05, felt = [blend(cloth, "#000000", dark ? 0.45 : 0.62), blend(cloth, "#ffffff", dark ? 0.86 : 0.7)];
    // Each one is a patch: satin letters on felt, held down with blanket stitch. Sewn once, then shown as it's worked.
    const sew = (it) => it.pic || asSet(it.t, () => stitch(it));
    function stitch(it) {
      const { w, h, cut } = it.f, s = cut.w / w, pw = w + pad * 2, ph = h + pad * 2, sheet = () => { const p = board(pw * q, ph * q), g = p.getContext("2d"); g.setTransform(q, 0, 0, q, (pw / 2) * q, (ph / 2) * q); return [p, g]; }, [base, g] = sheet(), [top, z] = sheet();
      const under = Math.abs(light(it.c) - light(felt[0])) > Math.abs(light(it.c) - light(felt[1])) ? felt[0] : felt[1], line = (c, wide, dash = []) => { g.strokeStyle = c; g.setLineDash(dash.map((d) => d * s)); draw(g, cut, w, h, 1e9, "slam", { stroke: wide * s }); };
      g.save(); g.translate(m * 0.004, m * 0.009); g.globalAlpha = 0.3; line("#000000", m * 0.058); g.restore();
      line(it.c, m * 0.07, [m * 0.0045, m * 0.0125]); line(under, m * 0.054); g.setLineDash([]);
      // Satin stitch: threads side by side, each round enough to have a light side.
      z.fillStyle = it.c; draw(z, cut, w, h, 1e9); z.globalCompositeOperation = "source-atop"; const far = Math.hypot(w, h), step = Math.max(2.2, m * 0.0062); z.rotate(it.slope); for (let y = -far, k = 0; y < far; y += step, k++) { z.fillStyle = `rgba(255,255,255,${0.16 + 0.12 * Math.abs(Math.sin(k * 1.7))})`; z.fillRect(-far, y, far * 2, step * 0.36); z.fillStyle = `rgba(0,0,0,${0.2 + 0.1 * Math.abs(Math.sin(k * 2.3))})`; z.fillRect(-far, y + step * 0.68, far * 2, step * 0.32); }
      return (it.pic = [settle(base), settle(top)]);
    }
    return (g, t, age) => {
      over(g); g.save(); const pull = sway(words, t) * 0.012; g.translate(W / 2, H / 2); g.rotate(pull * 0.4 + 0.006 * Math.sin(age * 0.7)); g.scale(1.03 + pull, 1.03 - pull); g.translate(-W / 2, -H / 2); if (!weave.fill) weave.fill = g.createPattern(weave, "repeat"); g.save(); g.scale(1 / q, 1 / q); g.fillStyle = weave.fill; g.fillRect(-W * q, -H * q, W * 3 * q, H * 3 * q); g.restore();
      env.encore?.(g, "paper", cloth);
      // The cloth hangs, and the light finds its folds.
      for (let k = 0; k < 5; k++) { const x = W * (0.1 + 0.22 * k) + W * 0.05 * Math.sin(t * 0.6 + k * 1.9), w = W * 0.16, v = g.createLinearGradient(x - w, 0, x + w, 0), a = 0.09 + 0.03 * Math.sin(t * 0.8 + k); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(0.42, `rgba(0,0,0,${a})`); v.addColorStop(0.58, `rgba(255,255,255,${a * 0.9})`); v.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = v; g.fillRect(x - w, -H, w * 2, H * 3); }
      const ahead = items.find((it) => !it.pic); if (ahead && ahead.t - t < 1.2) sew(ahead);
      items.forEach((it, i) => {
        const u = t - it.t + 0.1; if (u <= 0) return; const { w, h } = it.f, line = clamp(u / 0.12), fill = inOut((u - 0.04) / clamp((it.end - it.t) * 0.8, 0.2, 0.6)), pop = spring(u, 13, 0.15), pw = w + pad * 2, ph = h + pad * 2, live = i === items.length - 1 || t < items[i + 1].t, lift = 1 + (live ? 0.045 : 0.02) * Math.sin(t * 2 + i * 2);
        g.save(); g.translate(it.x, it.y + Math.sin(t * 1.4 + i * 1.7) * m * 0.009); g.rotate(it.turn + 0.02 * Math.sin(t * 1.1 + i) + pull * 0.8 * (i % 2 ? 1 : -1)); g.scale(lerp(0.8, 1, pop) * lift, lerp(0.8, 1, pop) * lift);
        const [base, top] = sew(it), show = (p, pic) => { if (p > 0) g.drawImage(pic, 0, 0, Math.max(1, pic.width * p), pic.height, -pw / 2, -ph / 2, pw * p, ph); }; show(line, base); show(fill, top);
        // The needle, while there's still sewing to do.
        if (fill < 1) { const x = -pw / 2 + pw * fill, y = Math.sin(u * 42) * h * 0.36; g.strokeStyle = it.c; g.lineWidth = m * 0.004; g.beginPath(); g.moveTo(x, y * 0.2); g.quadraticCurveTo(x + m * 0.05, y - m * 0.08, x + m * 0.1, y); g.stroke(); g.strokeStyle = "#eef2f6"; g.lineWidth = m * 0.006; g.lineCap = "round"; g.beginPath(); g.moveTo(x + m * 0.1, y); g.lineTo(x + m * 0.17, y - m * 0.05); g.stroke(); }
        g.restore();
      });
      g.restore();
    };
  }

  /* ---------- Globe ---------- */
  // The line runs round a turning world, and whatever's being sung is on the near side.
  let halo;
  function globe(env, words) {
    halo ||= glow("#ffffff");
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), sets = gather(words, bites(words, 10), 0.35), R = tall ? W * 0.62 : H * 0.62, high = R * 0.62, tilt = roll.sign() * (0.1 + roll() * 0.12), body = blend(way.ground, way.b, 0.5), ink = inkOn(way, body), bandC = legible(way.a, ink, light(ink) > 0.5 ? "#000000" : "#ffffff", 0.42), q = crisp();
    let at = 0; const items = sets.map((b, i) => { const type = setType(b, whole(face(env, i)), roll() < 0.8), f = fit(type, R * (tall ? 1.38 : 1.75), high * 0.84, tall ? 1.9 : 1.45), wide = f.w / R, it = { t: type.start, type, f, mid: at + wide / 2, wide, pic: null }; at += wide + 0.22; return it; });
    const pic = (it) => (it.pic ||= asSet(it.t, () => { const c = board(it.f.w * q, it.f.h * q), z = c.getContext("2d"); z.translate(c.width / 2, c.height / 2); z.scale(q, q); z.fillStyle = ink; draw(z, it.f.cut, it.f.w, it.f.h, 1e9); return settle(c); }));
    // Smaller lines north and south, going the other way.
    const small = [0.86, 1.13].flatMap((l) => [l, -l]).map((lat, i) => { const type = setType(sets[(i * 2 + 1) % sets.length], env.cast.voice === "monoton" ? "any" : env.cast.voice, true), hh = R * (Math.abs(lat) > 1 ? 0.13 : 0.19), f = fit(type, R * 1.1, hh, 1.1), c = board(f.w * q, f.h * q), z = c.getContext("2d"); z.translate(c.width / 2, c.height / 2); z.scale(q, q); z.fillStyle = blend(body, ink, 0.6); draw(z, f.cut, f.w, f.h, 1e9); return { lat, f, c: settle(c), dir: i % 2 ? 1 : -1 }; });
    const strip = (g, c, w, h, lon, y, r, n) => { const sw = c.width / n; for (let k = 0; k < n; k++) { const a = lon + ((k + 0.5) / n - 0.5) * (w / r); if (Math.abs(a) > 1.5) continue; const x0 = Math.sin(lon + (k / n - 0.5) * (w / r)) * r, x1 = Math.sin(lon + ((k + 1) / n - 0.5) * (w / r)) * r, cos = Math.cos(a), hh = h * (0.72 + 0.28 * cos); g.drawImage(c, k * sw, 0, sw, c.height, x0, y - hh / 2, x1 - x0 + 0.7, hh); } };
    // The world is painted upright on a sheet of its own, then tipped: slices are slow to draw at an angle.
    const D = R * 2 + 4, ball = board(D * q, D * q), b = ball.getContext("2d"); b.scale(q, q); b.translate(D / 2, D / 2); b.beginPath(); b.arc(0, 0, R, 0, TAU); b.clip(); b.imageSmoothingQuality = "low";
    return (stage, t, age) => {
      over(stage); const i = nowAt(items, t, 0.14); let turn = items[0].mid - 0.9; items.forEach((it, k) => { turn += (it.mid - (k ? items[k - 1].mid : items[0].mid - 0.9)) * spring(t - it.t + 0.16, 10, 0.14); }); const it = items[i], u = Math.max(0, t - it.t), jolt = joltAt(it.type.words, t);
      const hang = env.voice.flow(t) - t; turn += 0.08 * Math.sin(t * 1.3) + Math.min(0.12, u * 0.05); stage.translate(W / 2, H / 2 + Math.sin(age * 0.9) * m * 0.012); stage.rotate(tilt + 0.03 * Math.sin(age * 0.6)); const z = 1 + 0.035 * jolt + 0.012 * Math.sin(t * 1.7); stage.scale(z, z);
      lamp(stage, halo, 0, 0, R * (3.3 + 0.5 * env.voice.hold(t)), 0.5 + 0.35 * Math.max(jolt, env.voice.hold(t)));
      const g = b, v = g.createRadialGradient(-R * 0.35, -R * 0.45, R * 0.1, 0, 0, R); v.addColorStop(0, blend(body, "#ffffff", 0.2)); v.addColorStop(0.6, body); v.addColorStop(1, blend(body, "#000000", 0.42)); g.fillStyle = v; g.fillRect(-R - 2, -R - 2, D, D);
      g.strokeStyle = blend(body, ink, 0.24); g.lineWidth = Math.max(1, m * 0.0022); for (let k = 0; k < 12; k++) { const a = ((((k / 12) * Math.PI - turn) % Math.PI) + Math.PI) % Math.PI - Math.PI / 2; g.beginPath(); g.ellipse(0, 0, Math.abs(Math.sin(a)) * R, R, 0, a > 0 ? -Math.PI / 2 : Math.PI / 2, a > 0 ? Math.PI / 2 : Math.PI * 1.5); g.stroke(); }
      for (const s of small) { const r = R * Math.cos(s.lat), y = R * Math.sin(s.lat), span = s.f.w / r + 0.35, n = Math.max(2, Math.ceil(Math.PI / span) + 1); let a = ((turn * s.dir * 0.8 + (age + 2.5 * hang) * 0.22 * s.dir) % span + span) % span - span * Math.ceil(n / 2); for (let k = 0; k <= n + 1; k++, a += span) if (Math.abs(a) < 1.6 + span / 2) strip(g, s.c, s.f.w, s.f.h, a, y, r, 18); }
      g.fillStyle = bandC; g.fillRect(-R, -high / 2, R * 2, high); g.fillStyle = ink; g.fillRect(-R, -high / 2 - m * 0.014, R * 2, m * 0.006); g.fillRect(-R, high / 2 + m * 0.008, R * 2, m * 0.006);
      items.forEach((x, k) => { const lon = x.mid - turn; if (t < x.t - 0.16 || Math.abs(lon) > 1.6 + x.wide / 2) return; const p = k === i ? spring(t - x.t + 0.12, 16, 0.12) : 1; strip(g, pic(x), x.f.w, x.f.h * p, lon, 0, R, 46); });
      const s = g.createLinearGradient(-R, 0, R, 0); s.addColorStop(0, "rgba(0,0,0,.55)"); s.addColorStop(0.2, "rgba(0,0,0,.08)"); s.addColorStop(0.38, "rgba(255,255,255,.1)"); s.addColorStop(0.8, "rgba(0,0,0,.08)"); s.addColorStop(1, "rgba(0,0,0,.6)"); g.fillStyle = s; g.fillRect(-R - 2, -R - 2, D, D); stage.drawImage(ball, -D / 2, -D / 2, D, D);
    };
  }

  const odds = {
    crossword: ({ n, len, latin }) => (latin && n >= 2 && n <= 9 && len > 1 ? 2 : 0),
    marquee: ({ n, len, latin }) => (latin && len > 0.8 && n <= 12 ? 1.4 : 0),
    stitched: ({ n, len }) => (n >= 2 && n <= 9 && len > 1.4 ? 1.2 : 0),
    globe: ({ n, len }) => (n >= 3 && len > 1.2 ? 1.6 : 0),
  };
  return { scenes: { crossword, marquee, stitched, globe }, odds, busy: ["crossword", "marquee", "stitched"] };
});
