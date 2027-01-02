// Vibes the words act out by themselves, with nothing behind them. Heartbroken: nothing holds. Party: nobody has any personal space.
// Up to three lines in a row share a scene, laid out as one piece, so each can fall into or pile onto the next (see Director.runs).
"use strict";
Show.share(({ clamp, lerp, inOut, out, setType, draw, says, lag, lettersOf, flood, blend, legible, leaves, light, grown, roomFor }) => {
  const { sin, cos, exp, abs, min, max, floor, sign, hypot } = Math, D = Math.PI / 180, ease = (u) => inOut(clamp(u));
  const small = (w) => window.Sense.isSmall(w.text), size = (ws) => ws.reduce((n, w) => n + says(w).length, 0);
  /** The lines of the run this shot belongs to. Shown by itself, a line is a run of one. */
  const linesOf = (shot, words) => (shot.run ? shot.run.lines : [{ words, till: leaves(shot, words) }]);
  /** The word being sung gets the strongest ink there is. The ones before it take on the song's colours, and whatever's letting go fades. */
  function inks({ way }) { const hero = legible(way.hero, way.ground, light(way.ground) < 0.5 ? "#ffffff" : "#000000"); const said = [way.a, way.b].map((c) => legible(c, way.ground, hero, 0.36)); return { hero, said, low: blend(said[0], way.ground, 0.38) }; }
  const bare = (w) => ({ ...w, tuck: false, act: undefined });

  /* ---------- Heartbroken ---------- */
  function sink(env, words, { shot = {} } = {}) {
    const { W, H, roll, way } = env, tall = H > W, { hero, said, low } = inks(env), rest = blend(hero, said[0], 0.6), upper = roll() < 0.5, face = env.cast.loud[env.lean % env.cast.loud.length], list = linesOf(shot, words), first = floor(roll() * 4), calls = roll();
    // The line in as many rows as make it biggest, at its own proportions.
    function lay(ws, wide, high) {
      const plain = setType(ws.map(bare), face, upper).cuts[0].font, types = ws.map((w) => setType([bare(w)], face, upper)), same = types.every((q) => q.cuts[0].font === plain), sets = same ? types : ws.map((w) => setType([bare(w)], "plain", upper)); let best = null;
      for (let c = 0; c < sets[0].cuts.length; c++) {
        const cuts = sets.map((q) => q.cuts[min(c, q.cuts.length - 1)]), a = max(...cuts.map((q) => q.a)), d = max(0, ...cuts.map((q) => q.h - q.a)), gap = a * 0.34, all = cuts.reduce((n, q) => n + q.w + gap, 0);
        for (let n = 1; n <= min(ws.length, tall ? 7 : 3); n++) {
          const rows = [[]]; let at = 0; cuts.forEach((q, i) => { if (rows[rows.length - 1].length && rows.length < n && at + q.w / 2 > (all * rows.length) / n) rows.push([]); rows[rows.length - 1].push(i); at += q.w + gap; });
          const long = max(...rows.map((r) => r.reduce((x, i) => x + cuts[i].w + gap, -gap))), pitch = a * 1.1 + d * 0.75, k = min(wide / long, high / (pitch * (rows.length - 1) + a + d)) ; if (!best || k * a > best.cap * 1.04) best = { k, cap: k * a, cuts, rows, gap: gap * k, pitch: pitch * k, deep: d * k };
        }
      }
      // On a phone held upright there's height to spare, so the letters take some of it.
      const { k, cuts, rows, gap } = best, up = tall ? clamp((high * 0.9) / (best.pitch * (rows.length - 1) + best.cap + best.deep), 1, 1.5) : 1, cap = best.cap * up, pitch = best.pitch * up, deep = best.deep * up, top = (H - pitch * (rows.length - 1) - cap - deep) * 0.42;
      return { cap, up, rows: rows.map((r, n) => {
        const long = r.reduce((x, i) => x + cuts[i].w * k + gap, -gap); let x = (W - long) / 2;
        const placed = r.map((i, at) => { const cut = cuts[i], p = { w: ws[i], cut, k, x, wide: cut.w * k, foot: top + cap + pitch * n, at }; p.letters = cut.parts.flatMap((l) => lettersOf(cut, l)).map((l, j, every) => ({ s: l.s, wide: l.wide, x: x + (l.x + cut.l) * k, t: p.w.start + (p.w.over === undefined ? (min((p.w.end - p.w.start) * 0.35, 0.45) * j) / every.length : lag(p.w, j)) })); x += p.wide + gap; return p; });
        // Where it comes apart: the gap nearest the middle, between words if there's a choice.
        const seams = (placed.length > 1 ? placed.slice(1).map((p) => p.x - gap / 2) : placed[0].letters.slice(1).map((l, j) => (l.x + placed[0].letters[j].x) / 2)); placed.seam = seams.reduce((b, v) => (abs(v - W / 2) < abs(b - W / 2) ? v : b), seams[0] ?? W / 2);
        return placed;
      }) };
    }
    let was = null;
    const acts = list.map(({ words: ws, till }, j) => {
      const n = ws.length, start = ws[0].start, end = ws[n - 1].end, room = till - end, held = max(...ws.map((w) => w.end - w.start)), turns = ["split", "hang", "slip", "one"];
      const fits = { split: n > 1, hang: n > 1 && n < 7, slip: true, one: n > 2 && (end - start) / n > 0.3 };
      let how = n < 3 && size(ws) < 10 && (held > 0.7 || n === 1) ? "sag" : j === list.length - 1 && n > 2 && n < 8 && room > 1.3 && calls < 0.75 ? "keep" : null;
      for (let i = 0; !how || how === was; i++) { const k = turns[(first + j + i) % 4]; if (fits[k] && (k !== was || i > 3)) { how = k; break; } } was = how;
      const sheet = lay(ws, W * (how === "sag" ? 0.72 : how === "split" ? 0.8 : 0.88), H * (how === "sag" ? 0.62 : 0.76)), ps = sheet.rows.flat(), total = ps.reduce((q, p) => q + p.letters.length, 0);
      // Quick songs fall quicker, and with a wait ahead it holds on a little longer.
      const rush = clamp(2.7 / max(0.3, till - start), 0.8, 2.4), hang = clamp(room - 1.3 / rush, 0, 1.6), kept = how === "keep" ? ps.reduce((b, p) => ((p.w.end - p.w.start) * (small(p.w) ? 0.4 : 1) > (b.w.end - b.w.start) * (small(b.w) ? 0.4 : 1) ? p : b)) : null;
      return { how, sheet, ps, total, start, end, till, room, rush, hang, kept, K: sheet.cap };
    });
    const camera = acts.find((a) => a.kept);
    return (g, t) => {
      flood(g, W, H, way.ground); g.save(); g.textBaseline = "alphabetic"; g.lineJoin = "round";
      if (camera && t > camera.end) { const p = camera.kept, near = ease((t - camera.end - 0.15) / max(1.1, camera.room)), z = lerp(1, clamp((W * 0.46) / p.wide, 1, 2.1), near); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-lerp(W / 2, p.x + p.wide / 2, near), -lerp(H / 2, p.foot - camera.K / 2, near)); }
      // What's falling goes behind what's still standing.
      for (const falling of [true, false]) for (const a of acts) {
        if (t < a.start - 0.1 || (!a.kept && t > a.end + a.hang + 3)) continue;
        const { how, K, rush, end, hang } = a, tallness = a.sheet.up, apart = min(K / tallness, W * 0.3); let id = 0;
        for (const row of a.sheet.rows) for (const p of row) {
          const N = p.letters.length, done = t - p.w.end; g.font = p.cut.font; const shown = [];
          p.letters.forEach((l, i) => {
            const me = id++, came = clamp((t - l.t + 0.07) / 0.1); if (!came) return;
            // It's set down where it belongs when it's sung, and never quite keeps still.
            const r = ((me * 73) % 11) / 11 - 0.5, up = out(clamp((t - l.t + 0.07) / 0.35)), h = K / 2; let x = l.x, y = p.foot - h - K * 0.07 * (1 - up) + K * 0.012 * sin(t * 1.3 + me * 1.9), turn = 0.01 * sin(t * 0.9 + me), go = 1e9, sy = 1;
            const about = (px, py, th) => { const dx = x - px, dy = y - py; x = px + dx * cos(th) - dy * sin(th); y = py + dx * sin(th) + dy * cos(th); turn += th; };
            if (how === "split") { // Down the middle, and the letters at the break lose hold first.
              const side = x < row.seam ? -1 : 1, far = abs(x - row.seam) / (W * 0.47), o = out(clamp(((t - end) * rush) / 1.5)); about(W / 2 + side * W * 0.45, p.foot, side * 7 * D * o); x += side * apart * 0.26 * o; go = end + hang + (0.1 + far * 0.42) / rush; turn += side * 0.1 * ease((t - go + 0.25) / 0.4);
            } else if (how === "hang") { // Each word is left hanging by one corner.
              const left = p.at % 2 === 0, d = max(0, done) * rush; about(left ? p.x : p.x + p.wide, p.foot - K, (left ? 1 : -1) * (min(13 * D, (0.3 * K) / p.wide) * (1 - exp(-2.1 * d) * cos(6.2 * d)) + 6 * D * ease((t - end - hang) / 0.5))); go = end + hang + (0.14 + a.ps.indexOf(p) * 0.1 + (left ? N - i : i) * 0.035) / rush;
            } else if (how === "slip") { // One letter after another, like losing count.
              go = end + hang + (((me * 7) % a.total) * 0.85) / a.total / rush; const q = ease((t - go + 0.5) / 0.6) + 0.4 * ease(done); turn += r * 0.2 * q; y += K * 0.035 * q;
            } else if (how === "one") { // Every word gives up as soon as it has been said.
              go = max(p.w.end + 0.42, p.w.start + 0.6) + i * 0.045; const q = ease(done / 0.5); turn += r * 0.2 * q; y += K * 0.045 * q;
            } else if (how === "sag") { // Held for as long as it can be, and it still sags in the middle and tears.
              const long = max(0.9, end - a.start), m = a.total > 1 ? (me / (a.total - 1)) * 2 - 1 : 0, give = ease((t - a.start - 0.25 * long) / (0.7 * long)), tear = ease((t - a.start - 0.45 * long) / (0.6 * long)), side = sign(m); sy = 1 + give * (0.2 - 0.1 * abs(m)); y += give * K * (0.05 + 0.18 * (1 - m * m * 0.9)); turn += side * (tear * 9 - give * 4) * D; x += side * tear * apart * 0.24; go = end + hang + (abs(m) * 0.45 - 0.05) / rush;
            } else if (p === a.kept) { const q = ease((t - end - 0.5) / max(1.6, a.room)), m = N > 1 ? (i / (N - 1)) * 2 - 1 : 0; x += m * K * 0.42 * q; turn += m * 5 * D * q; }
            else { go = max(p.w.end + 0.35, end - 0.2 + a.ps.indexOf(p) * 0.1) + i * 0.045; const q = ease(done / 0.5); turn += r * 0.2 * q; y += K * 0.05 * q; }
            const d = t - go; if (d > 0 !== falling) return; if (d > 0) { y += H * 0.8 * (d * rush) ** 2; x += r * K * 0.15 * d; turn += (r * 1.5 + sign(r) * 0.25) * d; } if (y - K > H * 1.05) return;
            const cool = clamp((done - 0.02) / 0.35);
            shown.push([l, x, y, turn, sy * tallness, h / (p.k * tallness), came < 1 ? blend(way.ground, hero, came) : p === a.kept ? hero : cool < 1 ? blend(hero, rest, cool) : blend(rest, low, ease((t - go + 0.25) / 0.5))]);
          });
          // A rim of bare ground keeps it apart from what's behind it, but not from its own neighbours.
          for (const rim of [true, false]) for (const [l, x, y, turn, sy, foot, ink] of shown) { g.save(); g.translate(x, y); g.rotate(turn); g.scale(p.k, p.k * sy); if (rim) { g.strokeStyle = way.ground; g.lineWidth = (K * 0.07) / p.k; g.strokeText(l.s, -l.wide / 2, foot); } else { g.fillStyle = ink; g.fillText(l.s, -l.wide / 2, foot); } g.restore(); }
        }
      }
      g.restore();
    };
  }

  /* ---------- Party ---------- */
  const spring = (u) => (u <= 0 ? 0 : 1 - exp(-10 * u) * cos(17 * u));
  function jostle(env, words, { shot = {}, tempo } = {}) {
    const { W, H, roll, way } = env, tall = H > W, { hero, said } = inks(env), face = env.cast.loud[env.lean % env.cast.loud.length], list = linesOf(shot, words), edge = min(W, H) * 0.062, TOP = max(edge, H * (tall ? 0.055 : 0.07)), GAP = min(W, H) * 0.026, SPACE = min(W, H) * (tall ? 0.05 : 0.075), FULL = W - edge * 2, room = H - TOP * 2, piles = roll() < 0.62, sideways = roll() < 0.5 ? 1 : -1;
    const all = [], beatAt = tempo ? tempo.beat : (t) => t * 2; let stage = null;
    const make = (w, line) => { const type = setType([{ ...w, tuck: false }], face, true), it = { w, type, line, keys: [], n: all.length, gone: null, wide: type.cuts[floor((type.cuts.length - 1) / 2)] }; it.wide = it.wide.w / it.wide.h; all.push(it); return it; };
    const key = (when, it, box) => it.keys.push({ t: when, box, cut: it.type.cut(box[2] / box[3]) });
    // Words sharing the width, the longer ones getting more of it.
    const share = (its, y, h, space = SPACE) => { const sum = its.reduce((n, q) => n + q.wide ** 0.8, 0), free = FULL - space * (its.length - 1); let x = edge; return its.map((q) => { const w = (free * q.wide ** 0.8) / sum, box = [x, y, w, h]; x += w + space; return box; }); };
    const strain = (rows, h) => rows.reduce((n, r, y) => n + share(r, 0, h[y]).reduce((m, b, i) => m + abs(Math.log(b[2] / b[3] / r[i].wide)), 0), 0);
    const even = (n) => Array.from({ length: n }, () => (room - GAP * (n - 1)) / n);
    const clear = (when, how) => { if (stage) for (const it of stage.its) it.gone ||= { t: when, how }; stage = null; };
    list.forEach(({ words: ws, till }, j) => {
      const start = ws[0].start, short = ws.length < 3 && size(ws) < 11, its = ws.map((w) => make(w, j));
      if (short) { // It lands on everybody else, and sends them flying.
        clear(start, "burst"); const rows = tall ? its.map((q) => [q]) : [its], h = even(rows.length);
        rows.forEach((r, y) => share(r, TOP + y * (h[0] + GAP), h[y], W * 0.085).forEach((b, i) => { key(start, r[i], b); r[i].from = [0, -1]; r[i].solo = true; })); stage = { its, rows, kind: "solo" };
      } else if (piles && (!stage || stage.kind === "pile") ) { // Lines fall on top of each other, and whatever's underneath gets squeezed.
        const most = tall ? 8 : 17, rows = [[]]; its.forEach((q) => { const r = rows[rows.length - 1]; if (r.length && size(r.map((z) => z.w)) + says(q.w).length > most) rows.push([q]); else r.push(q); });
        if (stage && stage.rows.length + rows.length > (tall ? 8 : 4)) clear(start, "burst"); stage ||= { its: [], rows: [], kind: "pile" };
        stage.its.push(...its); stage.rows = [...rows, ...stage.rows]; const weigh = stage.rows.map((r) => (r[0].line === j ? 1.45 : 1)), fill = room * min(1, (tall ? 0.3 : 0.62) + 0.17 * (stage.rows.length - 1)) - GAP * (stage.rows.length - 1), sum = weigh.reduce((a, b) => a + b, 0); let foot = H - TOP;
        for (let y = stage.rows.length - 1; y >= 0; y--) { const h = (fill * weigh[y]) / sum; foot -= h; share(stage.rows[y], foot, h).forEach((b, i) => key(start, stage.rows[y][i], b)); foot -= GAP; }
        its.forEach((q) => (q.from = [0, -1]));
      } else { // One at a time, and every new one has to shove the others aside to fit.
        clear(start, "off"); const rows = [];
        its.forEach((q, i) => {
          const join = rows.length ? [...rows.slice(0, -1), [...rows[rows.length - 1], q]] : [[q]], own = [...rows, [q]], better = !rows.length || (strain(join, even(join.length)) <= strain(own, even(own.length)) * 1.02 && rows[rows.length - 1].length < (tall ? 2 : 3)) || rows.length >= (tall ? 7 : 4);
          const next = better ? join : own, h = even(next.length); rows.splice(0, rows.length, ...next); rows.forEach((r, y) => share(r, TOP + y * (h[0] + GAP), h[y]).forEach((b, z) => key(q.w.start, r[z], b)));
          q.from = better ? [i ? (rows[rows.length - 1].length > 1 ? 1 : sideways) : sideways, 0] : [0, 1];
        });
        stage = { its, rows, kind: "crowd" };
      }
      // With nobody in a hurry to take over, they see themselves out.
      if (j === list.length - 1 && till - ws[ws.length - 1].end > 1.6) clear(till - 0.5, "burst");
    });
    const far = hypot(W, H), rooms = new Map();
    // A word with a move of its own is set smaller, so that it has room for it inside its box.
    const spare = (cut) => { if (!rooms.has(cut)) rooms.set(cut, roomFor({ cut, w: cut.w, h: cut.h }, cut.w / 0.91, cut.h / 0.88, 0)); return rooms.get(cut); };
    return (g, t) => {
      flood(g, W, H, way.ground); g.save(); g.lineJoin = "round";
      const b = beatAt(t), k = floor(b), p = b - k, pace = max(0.2, 1 / max(0.5, (beatAt(t + 0.05) - beatAt(t - 0.05)) / 0.1)), since = p * pace; let newest = null; for (const it of all) if (it.w.start <= t + 1e-6) newest = it;
      { const z = 1 + 0.018 * exp(-7 * since); g.translate(W / 2, H / 2); g.scale(z, z); g.rotate((k % 2 ? 1 : -1) * 0.5 * D * exp(-5 * since)); g.translate(-W / 2, -H / 2); }
      for (const it of all) {
        const { w, keys, n } = it, d = t - w.start, u = -d / 0.15; if (u > 1 || (it.gone && t - it.gone.t > 1.2)) continue;
        let box = keys[0].box.slice(), cut = keys[0].cut; for (let i = 1; i < keys.length; i++) { const u = t - keys[i].t + 0.05; if (u <= 0) break; const s = spring(u), a = keys[i - 1].box, z = keys[i].box; box = box.map((v, q) => v + (z[q] - a[q]) * s); cut = keys[i].cut; }
        let [x, y, bw, bh] = box, turn = 0; const [fx, fy] = it.from, lean = n % 2 ? 1 : -1;
        if (u > 0) { x += fx * u * W * 0.8; y += fy * u * H * 0.95; turn = fx * u * 0.25; const st = 1 + 0.35 * min(1, u * 4); if (fx) { bw *= st; bh /= st ** 0.5; } else bh *= st; }
        else { const q = exp(-9 * d) * cos(19 * d); if (fx) { const z = bw * 0.26 * q; if (fx > 0) x += z; bw -= z; y -= bh * 0.05 * q; bh *= 1 + 0.1 * q; } else { const z = bh * 0.3 * q; if (fy < 0) y += z; bh -= z; x -= bw * 0.03 * q; bw *= 1 + 0.06 * q; } turn += lean * 2.4 * D * exp(-6 * d) * sin(21 * d); }
        // Everybody already there feels it land.
        for (const o of all) { const e = t - o.w.start; if (o === it || e <= 0 || e > 0.5 || w.start >= o.w.start || (it.gone && it.gone.t <= o.w.start)) continue; const q = exp(-8 * e) * sin(20 * e); turn += lean * 2.2 * D * q; y += (o.from[1] < 0 ? 0.015 : o.from[1] > 0 ? -0.024 : 0) * H * q; x -= o.from[0] * W * 0.01 * q; }
        // On the beat they leave the floor, one a little after the other, and come down flat.
        if (u <= 0) { const late = (n % 3) * 0.05, v = clamp((p - late) / (1 - late)), hop = 4 * v * (1 - v), big = clamp(d / 0.3), flat = bh * 0.07 * (v > 0 ? exp(-16 * v) : 0) * big; y -= hop * H * (0.011 + (n % 3) * 0.008) * big; y += flat; bh -= flat; turn += ((n + k) % 2 ? 1 : -1) * 1.1 * D * hop * big; }
        if (it.gone && t > it.gone.t) { const e = t - it.gone.t; if (it.gone.how === "off") { x -= sideways * W * 1.35 * (e / 0.24) ** 1.3; turn -= sideways * e * 1.2; } else { const side = (x + bw / 2 - W / 2) / (W / 2); x += (side * 0.9 + lean * 0.16) * W * e; y -= (2 + ((n * 37) % 5) * 0.24) * H * e; turn += lean * 3.2 * e; } }
        if (x > W + far * 0.1 || x + bw < -far * 0.1 || y + bh < -far * 0.1) continue;
        // As big as the box, without pulling the letters completely out of shape.
        const s = min(bw / cut.w, bh / cut.h), give = 3, at = max(t, w.start + 1); let ww = max(1, min(bw, cut.w * s * give)), hh = max(1, min(bh, cut.h * s * give)), ink = it === newest || u > 0 ? hero : said[n % 2];
        let cx = x + bw / 2, cy = y + bh / 2;
        if (u <= 0 && !(it.gone && t > it.gone.t)) { // Once it has landed it stays in the frame, whatever the tilt, the hop, the stretch and the shaking add up to.
          if (it.solo) { hh *= 0.97; cy += hh * 0.015; } // `ww` by `hh` is everything it reaches, its own move included
          const hit = exp(-5 * max(0, t - newest.w.start)), mx = W * 0.023 + H * 0.016 + (W * 0.018 + min(W, H) * 0.03) * hit, my = H * 0.023 + W * 0.016 + (H * 0.018 + min(W, H) * 0.03) * hit, c = abs(cos(turn)), q = abs(sin(turn)), up = it.solo ? 0 : (grown(it.type, at) - 1) * (cut.a / cut.h);
          const wide = ww * c + hh * (1 + up) * q, high = ww * q + hh * (1 + up) * c, k = min(1, (W - mx * 2) / wide, (H - my * 2) / high); ww *= k; hh *= k;
          const X = (wide * k) / 2, Y = (high * k) / 2, over = (hh * up) / 2, f = it.solo ? 1 : spare(cut); ww *= f; hh *= f; cx = clamp(cx, mx + X, W - mx - X); cy = clamp(cy - over, my + Y, H - my - Y) + over;
        }
        g.save(); g.translate(cx, cy); g.rotate(turn);
        if (it.solo) { // A word with the floor to itself dances letter by letter.
          const sx = ww / cut.w, sy = hh / cut.h, ls = it.letters?.cut === cut ? it.letters.list : (it.letters = { cut, list: cut.parts.flatMap((l) => lettersOf(cut, l)) }).list, loose = clamp((d - 0.3) / 0.2); g.font = cut.font; g.textBaseline = "alphabetic";
          for (const rim of d < 0.25 ? [true, false] : [false]) ls.forEach((l, i) => { if (t < w.start + (w.over ? lag(w, i) : 0) - 0.15) return; const on = (i + k) % 2 === 0, e = exp(-5.5 * since) * clamp(since / 0.03) * loose, h = 1 - (on ? 0 : 0.22) * e, foot = hh / 2 - (cut.h - cut.a) * sy; g.save(); g.translate((l.x + cut.l) * sx - ww / 2, foot - (on ? hh * 0.03 * e : 0)); g.scale(sx * 0.98, sy * h); if (rim) { g.strokeStyle = way.ground; g.lineWidth = 26; g.strokeText(l.s, -l.wide / 2, 0); } else { g.fillStyle = loose && ls.length > 1 && i === ((k % ls.length) + ls.length) % ls.length ? said[0] : ink; g.fillText(l.s, -l.wide / 2, 0); } g.restore(); });
        } else { const held = w.over > 0.08 ? t + 0.15 : at, how = { held, acting: max(t, w.start) }; if (d < 0.25 || it.gone) { g.strokeStyle = way.ground; draw(g, cut, ww, hh, at, "slam", { ...how, stroke: 26 }); } g.fillStyle = ink; draw(g, cut, ww, hh, at, "slam", how); }
        g.restore();
      }
      g.restore();
    };
  }

  // Never picked by chance: the director hands them their lines.
  return { scenes: { sink, jostle }, odds: { sink: () => 0, jostle: () => 0 }, busy: ["sink", "jostle"], full: true, still: ["sink"] };
});
