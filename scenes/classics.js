// The scenes every song leans on most: one word landing, a held note, a run of words, a column of them, and something said under the breath.
"use strict";
Show.share(({ asSet, screen, clamp, lerp, out, inOut, TAU, FLIGHT, fit, setType, draw, overprint, gather, bites, face, blend, spring, sway, over, flood, light, board, inkOn, legible, picture, soften, joltAt, says }) => {
  const quiet = (env) => Boolean(env.mood.soft) || !(env.mood.knock > 0.3);
  const crisp = () => Math.min(2, screen.dpr || 1);
  const nowAt = (list, t, early = 0) => { let i = 0; while (i < list.length - 1 && t >= list[i + 1].t - early) i++; return i; };
  const poly = (g, p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
  // Here the whole picture turns over with every word. On quick lines that would flicker, so they come in bigger bites unless somebody asked for the full force.
  const turns = (words, most) => Math.min(bites(words, most), screen.bold && !screen.film ? most : Math.max(1, Math.floor((words[words.length - 1].end - words[0].start) * 1.6)));
  // A keyline in the paper's colour, so lettering stays readable over anything.
  const keyed = (g, f, c, t, enter, wide = 34) => { g.strokeStyle = c; draw(g, f.cut, f.w, f.h, t, enter, { stroke: wide, landed: true }); };

  /* ---------- Slam ---------- */
  // Cut paper at a boxing match. The screen print recoils from the same
  // centre as the word. The edges of the sheet are torn once per cut.
  // A line that comes back finds the tear it made the first time, and rips it open one layer further.
  function slam(env, words, { shot = {} } = {}) {
    const back = Math.min(3, shot.visits || 0), ripped = (tear, by) => (by ? tear.map(([x, y], i) => [x, y + (i < tear.length / 2 ? -by : by)]) : tear);
    const { W, H, roll, way } = env, m = Math.min(W, H), tall = H > W, calm = quiet(env);
    const paper = way.ground, ink = inkOn(way, paper);
    const accents = [way.a, way.b].map(c => legible(c, paper, ink, 0.27));
    const items = gather(words, turns(words, 14), 0.4).map((b, i) => {
      const type = setType(b, face(env, i), roll() < env.mood.shout);
      const vertical = tall && type.text.length > 6 && H > W * 1.48;
      const span = vertical ? H : W, cross = vertical ? W : H;
      const f = fit(type, span * (tall ? 0.84 : 0.8), cross * (vertical ? 0.6 : tall ? 0.46 : 0.5), tall && !vertical ? 2.6 : 1.8);
      const turn = (vertical ? -Math.PI / 2 : 0) + roll.sign() * (0.023 + roll() * 0.062);
      const tear = [];
      for (const sign of [-1, 1]) for (let k = 0; k <= 42; k++) {
        const x = (k / 42 - 0.5) * span * 1.32 * sign;
        const y = sign * (f.h / 2 + m * (0.073 + roll() ** 3 * 0.033)) + x * 0.035;
        tear.push([x, y]);
      }
      const spikes = Array.from({ length: 38 }, (_, j) => {
        const a = (j + roll() * 0.5) * TAU / 38;
        const r = (0.12 + roll() * 0.36) * m;
        return { a, r, w: (0.004 + roll() ** 2 * 0.045) * m };
      });
      return { t: type.start, type, f, turn, tear, spikes, span, enter: roll.pick(env.mood.hits), mark: accents[(i + env.lean) % 2] };
    });
    const far = Math.hypot(W, H), dot = m / 24;
    return (g, t) => {
      const i = nowAt(items, t), it = items[i], { type, f, tear, mark, span } = it;
      const hit = calm ? 0 : clamp(joltAt(type.words, t)), u = Math.max(0, t - it.t);
      flood(g, W, H, paper);
      env.encore?.(g, "paper", paper);
      g.save(); g.translate(W / 2, H / 2); g.rotate(it.turn);
      // The rays cut through halftone screens at opposing angles.
      g.fillStyle = mark;
      for (const side of [-1, 1]) {
        g.save(); g.rotate(side * 0.31);
        g.beginPath();
        for (let j = 0; j < 8; j++) for (let k = -12; k <= 12; k++) {
          const x = (k - side * (u * 1.5 % 1)) * dot, y = side * (m * 0.39 + j * dot);
          const r = dot * (0.087 + j * 0.048); g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU);
        }
        g.fill(); g.restore();
      }
      for (const { a, r, w } of it.spikes) {
        const x = Math.cos(a), y = Math.sin(a), tip = r * (1.3 - hit * 0.53);
        g.fillStyle = w > m * 0.023 ? mark : ink;
        poly(g, [[tip * x, tip * y], [far * x + y * w, far * y - x * w], [far * x - y * w, far * y + x * w]]);
      }
      const shift = m * (0.032 + hit * 0.047), layer = m * 0.062, wide = back ? layer * (back - 1 + (calm ? inOut(u / 0.9) : out(u / 0.45))) : 0;
      g.save(); g.translate(0, shift); g.fillStyle = ink; poly(g, ripped(tear, wide)); g.restore();
      g.save(); g.translate(0, -shift * 0.65); g.fillStyle = mark; poly(g, ripped(tear, wide)); g.restore();
      for (let k = back; k > 0; k--) { g.fillStyle = blend(paper, accents[(k + accents.indexOf(mark)) % 2], 0.42 + 0.2 * (k % 2)); poly(g, ripped(tear, Math.min(wide, layer * k))); }
      g.fillStyle = paper; poly(g, tear);
      g.save(); g.clip();
      g.globalAlpha = 0.15; g.translate(span * 0.085 * Math.sin(t * 0.85), 0);
      g.fillStyle = mark;
      draw(g, f.cut, f.w * 1.9, f.h * 2.4, t, it.enter, { landed: true });
      g.restore();
      const z = 1 + (calm ? 0 : 0.054 * hit);
      g.scale(z, z);
      keyed(g, f, paper, t, it.enter, 18);
      overprint(g, env, f.cut, f.w, f.h, t, it.enter, ink, hit * 0.46, mark);
      g.restore();
    };
  }

  /* ---------- Echo ---------- */
  // A held note fills the screen with itself. Each row does what the one before it did a moment earlier, so whatever the voice does travels to the edges.
  function echo(env, words) {
    const { W, H, roll, way } = env, tall = H > W, calm = quiet(env); let peak = 0; words.forEach((w, i) => { if (w.end - w.start > words[peak].end - words[peak].start) peak = i; });
    const star = setType([words[peak]], env.cast.loud[env.lean % env.cast.loud.length], roll() < 0.6), len = Math.max(0.4, star.end - star.start), side = tall ? 5 : 3, late = calm ? 0.13 : 0.085, cut = star.cut((W * 0.87) / (H * (tall ? 0.2 : 0.34))), low = light(way.ground) < 0.5, bed = blend(way.ground, low ? "#000000" : "#ffffff", 0.12);
    const inks = Array.from({ length: side + 1 }, (_, k) => (k ? blend(k % 2 ? way.a : way.b, bed, 0.1 + 0.62 * (k / (side + 1))) : legible(way.hero, bed, low ? "#ffffff" : "#000000", 0.5)));
    const aside = (list, most) => (list.length ? gather(list, most, 0.6).map((b) => ({ type: setType(b, env.cast.voice, false), t: b[0].start })) : []), before = aside(words.slice(0, peak), tall ? 5 : 3), after = aside(words.slice(peak + 1), 2);
    // However slowly it's sung, the whole word is there almost at once: it's the rows that draw it out.
    const slow = cut.slow, quick = slow ? 1 : Math.max(1, len / 0.3);
    // How hard the voice is pushing, `u` seconds in.
    const voice = (u) => (u <= 0 ? 0 : (1 - Math.exp(-u / 0.09)) * (u < len ? 1 : Math.exp(-(u - len) / 0.4)) * (1 + (calm ? 0 : 0.5 * Math.exp(-u / 0.12)) + 0.14 * Math.sin(u * 6.5)));
    return (g, t) => {
      const u = t - star.start; flood(g, W, H, bed);
      env.encore?.(g, "echo", bed);
      if (u < 0) {
        const h = (H * 0.8) / Math.max(1, before.length);
        before.forEach(({ type }, i) => {
          const f = fit(type, W * 0.82, h * 0.8, 1.7);
          g.save(); g.translate(W / 2, H * 0.1 + h * (i + 0.5));
          overprint(g, env, f.cut, f.w, f.h, t, "stamp", inks[0], joltAt(type.words, t)); g.restore();
        });
        return;
      }
      // A fan of folded posters. Each fold lags the one nearer the
      // singer. Its crease and type agree on the same vanishing point.
      const strength = voice(u), centre = H * (tall ? 0.18 : 0.31) * (1 + 0.16 * strength);
      const space = (H - centre) / 2, step = space / (side - 0.5);
      const bend = W * Math.sin(t * 1.08) * (calm ? 0.025 : 0.064);
      for (const sign of [-1, 1]) {
        let y = H / 2 + sign * centre / 2;
        for (let k = 1; k <= side; k++) {
          const T = t - k * late, v = voice(T - star.start), high = step * (1.1 + v * 0.11 - k * 0.027);
          const slope = (k % 2 ? 1 : -1) * (0.075 + v * 0.11);
          const edge = y + sign * high;
          const fold = g.createLinearGradient(0, y, 0, edge);
          fold.addColorStop(0, blend(bed, inks[0], k % 2 ? 0.14 : 0.02));
          fold.addColorStop(1, blend(bed, inks[0], k % 2 ? 0.01 : 0.075));
          g.fillStyle = fold; g.fillRect(-W, Math.min(edge, y), W * 3, high + 1);
          env.encore?.(g, "fold", bed, [-W, Math.min(edge, y), W * 3, high + 1]);
          if (T >= star.start) {
            g.save();
            g.translate(W / 2 + bend * k / side, (edge + y) / 2);
            g.transform(1, 0, sign * slope, 1, 0, 0);
            g.fillStyle = g.strokeStyle = legible(inks[k], bed, inks[0], 0.27);
            g.globalAlpha = 1 - 0.6 * (k / side) ** 2;
            draw(g, cut, W * (0.83 + k * 0.072), high * 0.83, star.start + (T - star.start) * quick, "rise",
              { held: slow ? T : 1e8, acting: T, stroke: k % 2 ? 4 : 0, landed: true });
            g.restore();
          }
          y = edge;
        }
      }
      g.save(); g.translate(W / 2, H / 2);
      g.fillStyle = inks[0];
      // The long vowel keeps travelling up the folds, but the next
      // phrase takes the centre as soon as it is sung.
      if (after.length && t >= after[0].t) {
        const f = fit(after[nowAt(after, t)].type, W * 0.83, centre * 0.79, 1.5);
        draw(g, f.cut, f.w, f.h, t, "rise", { landed: true });
      } else {
        draw(g, cut, W * 0.82, centre * 0.81, star.start + u * quick, "rise", { held: slow ? t : 1e8, acting: t });
      }
      g.restore();
    };
  }

  /* ---------- Chase ---------- */
  // Every word lives in a colour of its own. The next one comes in like a door, from the side it's on, and the camera is thrown after it.
  function chase(env, words) {
    const { W, H, roll, way } = env, tall = H > W, calm = quiet(env), low = light(way.ground) < 0.5, paints = [way.ground, blend(way.a, way.ground, 0.12), blend(way.ground, way.b, 0.8)]; let x = 0, y = 0, last = null;
    const items = gather(words, turns(words, 12)).map((b, i) => {
      const type = setType(b, face(env, i), roll() < env.mood.shout), turned = tall && type.text.length > 4, f = fit(type, turned ? H * 0.8 : W * 0.84, turned ? W * 0.72 : H * (tall ? 0.52 : 0.66), tall ? 2.4 : 1.7), paint = paints[(i + env.lean) % 3], ink = legible(inkOn(way, paint), paint, light(paint) < 0.5 ? "#ffffff" : "#000000", 0.45);
      let dir = null; if (i) { const across = roll() < (tall ? 0.35 : 0.55); dir = across ? [roll.sign(), 0] : [0, roll.sign()]; if (last && dir[0] === -last[0] && dir[1] === -last[1]) dir = [last[1], last[0]]; x += dir[0] * W * 0.82; y += dir[1] * H * 0.84; last = dir; }
      return { type, t: type.start, f, turned, paint, ink, dir, x, y, slant: (roll() - 0.5) * 0.24, roll: (roll() - 0.5) * 0.11, enter: roll.pick(env.mood.hits), ghost: blend(paint, light(paint) < 0.5 ? way.b : way.a, 0.5), side: roll.sign(), big: null };
    });
    items.forEach((it, i) => { it.lead = i ? Math.min(calm ? 0.4 : 0.2, (it.t - items[i - 1].t) * 0.6) : 0.2; });
    const go = (it, t) => { const u = t - it.t; return calm ? inOut((u + it.lead) / (it.lead * 1.6)) : u < 0 ? clamp((u + it.lead) / it.lead) ** 2 : 1 + 0.06 * Math.sin(u * 15) * Math.exp(-u / 0.13); };
    return (g, t, age) => {
      over(g); let cx = 0, cy = 0, turn = items[0].roll, i = 0;
      for (let k = 1; k < items.length; k++) { const p = go(items[k], t); if (p <= 0) break; i = k; cx += (items[k].x - items[k - 1].x) * p; cy += (items[k].y - items[k - 1].y) * p; turn += (items[k].roll - items[k - 1].roll) * p; }
      // It leans towards wherever it's going next.
      const next = items[i + 1], u = Math.max(0, t - items[i].t), want = next ? 0.05 * inOut(u / 1.2) : 0; if (next) { cx += next.dir[0] * W * want; cy += next.dir[1] * H * want; }
      g.save(); g.translate(W / 2, H / 2); g.rotate(turn + 0.012 * Math.sin(t * 0.9)); const z = 1 + 0.04 * out(u / 1.5); g.scale(z, z); g.translate(-cx, -cy);
      const R = Math.max(W, H) * 3;
      for (let k = Math.max(0, i - 3); k <= Math.min(items.length - 1, i + 1); k++) {
        const it = items[k], p = k === Math.max(0, i - 3) ? 1 : clamp(go(it, t) * 1.7); if (p <= 0) continue;
        g.save();
        if (k > Math.max(0, i - 3)) { const [a, b] = it.dir, span = (a ? W * 0.82 : H * 0.84), ex = it.x - (a * span) / 2 + a * span * 0.75 * (1 - p), ey = it.y - (b * span) / 2 + b * span * 0.75 * (1 - p); g.translate(ex, ey); g.rotate(Math.atan2(b, a) + it.slant); g.fillStyle = it.paint; g.beginPath(); g.rect(0, -R, R, R * 2); g.fill(); g.clip(); g.rotate(-Math.atan2(b, a) - it.slant); g.translate(-ex, -ey); } else { g.fillStyle = it.paint; g.fillRect(it.x - R, it.y - R, R * 2, R * 2); }
        env.encore?.(g, "tile", it.paint);
        const v = t - it.t, pic = (it.big ||= asSet(it.t, () => picture(it.f, it.ghost, Math.min(1, 600 / it.f.w)))), h = (it.turned ? W : H) * 1.3, w = Math.min(h * 4, (h * it.f.w) / it.f.h);
        g.translate(it.x, it.y); g.rotate(it.turned ? (it.side * Math.PI) / 2 : 0); g.drawImage(pic, -w / 2 + it.side * w * (0.12 - 0.07 * v), -h / 2, w, h);
        const live = k === i, grow = 1 + 0.18 * clamp(it.type.held - 0.5) * out(Math.max(0, v) / Math.max(0.2, it.type.held)); g.rotate(sway(it.type.words, t) * (calm ? 0 : 0.035)); g.scale(1, grow);
        if (v > -FLIGHT * 3) overprint(g, env, it.f.cut, it.f.w, it.f.h, t, it.enter, it.ink, live ? joltAt(it.type.words, t) : 0, blend(it.paint, it.ink, 0.42));
        g.restore();
      }
      g.restore();
    };
  }

  /* ---------- Stack ---------- */
  // A poster column that keeps being added to. New rows shove in at the bottom and everybody above gives way; whichever is being sung stands on a bar of colour.
  // Handwriting and old book type were never meant to shout.
  const LOWER = new Set(["gochi", "grace", "yellowtail", "pinyon", "garamond", "instrument", "italiana", "elite", "neon"]);
  function stack(env, words) {
    const { W, H, roll, way } = env, tall = H > W, calm = quiet(env), most = tall ? 5 : 3, left = W * 0.06, room = W * 0.88, low = light(way.ground) < 0.5, bar = blend(way.a, way.ground, 0.08), over1 = legible(inkOn(way, bar), bar, light(bar) < 0.5 ? "#ffffff" : "#000000", 0.45), ink = legible(way.hero, way.ground, low ? "#ffffff" : "#000000", 0.45);
    const items = gather(words, 7, 0.34).map((b, i) => { const name = env.cast.loud[(i + env.lean) % env.cast.loud.length], type = setType(b, name, roll() < (LOWER.has(name) ? 0.2 : 0.85)), f = fit(type, room, H * (tall ? 0.21 : 0.36), tall ? 1.7 : 1.5); return { type, t: type.start, f, side: roll.sign(), enter: roll.pick(env.mood.hits), fill: room - f.w > room * 0.12 }; });
    const come = (it, t) => { const u = t - it.t; return calm ? inOut((u + 0.3) / 0.45) : u < -0.09 ? 0 : u < 0 ? (1 + u / 0.09) ** 2 : 1 + 0.2 * Math.sin(u * 17) * Math.exp(-u / 0.13); };
    return (g, t, age) => {
      over(g); const i = nowAt(items, t, 0.09), rows = items.slice(0, i + 1).map((it, k) => { const next = items[k + 1], full = items[k + most], held = 1 + 0.5 * clamp((it.type.held - 0.5) / 1.2) * out(Math.max(0, t - it.t) / Math.max(0.3, it.type.held)); return { it, k, h: it.f.h * 1.12 * (k ? come(it, t) : 1) * held * (1 + 0.035 * Math.sin(t * 1.9 - k * 1.1)), on: next ? 1 - inOut((t - next.t + 0.09) / 0.14) : 1, here: full ? 1 - inOut((t - full.t + 0.1) / 0.25) : 1 }; });
      const sum = rows.reduce((a, r) => a + r.h * r.here, 0), gone = rows.reduce((a, r) => a + r.h * (1 - r.here), 0), k = clamp((H * 0.94) / Math.max(1, sum), 0.4, (tall ? 1.9 : 1.6) + 1.3 * Math.max(0, 2 - rows.reduce((a, r) => a + r.here * Math.min(1, r.h / (r.it.f.h * 1.12)), 0))), tilt = -0.025 + 0.008 * Math.sin(t * 0.8); let y = (H - sum * k) / 2 - gone * k;
      env.encore?.(g, "wall", way.ground);
      g.save(); g.translate(W / 2, H / 2); g.rotate(tilt); g.translate(-W / 2, -H / 2);
      for (const { it, h, on, k: n } of rows) {
        const hh = h * k, u = t - it.t; if (y + hh > -H * 0.1 && hh > 1) {
          if (on > 0) { const p = out((u + 0.09) / 0.16); g.fillStyle = bar; const w = W * 1.3 * p, x = it.side > 0 ? -W * 0.15 : W * 1.15 - w; g.fillRect(x, y + (hh * (1 - on)) / 2, w, hh * on); env.encore?.(g, "paper", bar, [x, y + (hh * (1 - on)) / 2, w, hh * on]); }
          const slide = Math.sin(t * 0.7 + n * 1.3) * W * 0.008, lean = sway(it.type.words, t) * (calm ? 0 : 0.12) + 0.02 * Math.sin(t * 1.3 + n), f = it.f;
          g.save(); g.translate(left + f.w / 2 + slide, y + hh / 2); g.transform(1, 0, lean, 1, 0, 0); const c = on > 0.5 ? over1 : ink; overprint(g, env, f.cut, f.w, hh * 0.86, t, it.enter, c, on > 0.5 ? joltAt(it.type.words, t) : 0, on > 0.5 ? blend(bar, c, 0.35) : way.b); g.restore();
          // Short rows are finished off with a block, the way a printer would.
          if (it.fill) { const x = left + f.w + W * 0.03, w = (left + room - x) * (calm ? inOut((u - 0.05) / 0.6) : spring(u - 0.06, 14, 0.13)); if (w > 1) { g.fillStyle = on > 0.5 ? over1 : way.b; g.fillRect(x + slide, y + hh * 0.13, w, hh * 0.74); } }
        }
        y += hh;
      }
      g.restore();
    };
  }

  /* ---------- Murmur ---------- */
  // Said quietly, so it's small, and close. The same words go past behind it, enormous and out of focus, like a mouth against your ear.
  function murmur(env, words) {
    const { W, H, roll, way } = env, tall = H > W, low = light(way.ground) < 0.5, bed = blend(way.ground, low ? "#000000" : "#ffffff", 0.1), ink = legible(way.hero, bed, low ? "#ffffff" : "#000000", 0.5);
    const sets = tall ? gather(words, 5, 0.12) : gather(words, clamp(Math.round(words.length / 2), Math.min(2, words.length), 3), 0.8), hh = Math.min(H * (tall ? 0.26 : 0.32), (H * (tall ? 0.8 : 0.78)) / sets.length);
    const rows = sets.map((b, i) => { const type = setType(b, env.cast.voice, false), f = fit(type, W * (tall ? 0.82 : 0.7), hh * 0.9, tall ? 1.7 : 1.3); return { type, t: type.start, f, off: (i % 2 ? 1 : -1) * (env.lean ? 1 : -1) * Math.min(W * 0.14, (W * 0.84 - f.w) / 2) }; });
    const vast = sets.map((b, i) => { const type = setType(b, env.cast.loud[(env.lean + i) % env.cast.loud.length], false), f = fit(type, 520, 170, 1.4), pic = picture(f, blend(bed, i % 2 ? way.b : way.a, 0.75)), c = board(pic.width + 80, pic.height + 80); c.getContext("2d").drawImage(pic, 40, 40); return { pic: soften(c, 3), w: c.width, h: c.height, side: i % 2 ? 1 : -1, t: b[0].start }; });
    return (g, t, age) => {
      flood(g, W, H, bed); const i = nowAt(rows, t, 0.5);
      env.encore?.(g, "wall", bed);
      for (let k = Math.max(0, i - 1); k <= i; k++) { const v = vast[k], u = t - v.t + 0.5, a = k < i ? 1 - inOut((t - rows[k + 1].t + 0.5) / 0.9) : k ? inOut(u / 0.9) : 1; if (a <= 0) continue; const h = H * (tall ? 0.78 : 1.7) * (1 + 0.05 * u), w = (h * v.w) / v.h, near = clamp(1.6 - u * 0.5, 0, 2); g.save(); g.globalAlpha = a; g.translate(W / 2 + v.side * (W * 0.3 - W * 0.17 * u), H * (0.5 + 0.03 * Math.sin(t * 0.6 + k))); g.rotate(v.side * (0.1 - 0.02 * u)); g.drawImage(v.pic[1 + Math.min(1, Math.floor(near))], -w / 2, -h / 2, w, h); g.restore(); }
      rows.forEach((r, k) => { const u = t - r.t, rise = 1 - Math.exp(-Math.max(0, u + 0.3) / 0.6), z = 1 + 0.035 * Math.max(0, Math.min(3, u)); g.save(); g.translate(W / 2 + r.off * (1.25 - 0.25 * rise) + Math.sin(t * 0.9 + k * 1.7) * W * 0.014, H / 2 + (k - (rows.length - 1) / 2) * hh * 1.16 + (1 - rise) * H * 0.03 + Math.cos(t * 0.8 + k) * H * 0.006); g.rotate(0.018 * Math.sin(t * 0.7 + k * 1.3)); g.scale(z, z); g.globalAlpha = 0.85; keyed(g, r.f, bed, t, "drift", 26); g.globalAlpha = 1; g.fillStyle = ink; draw(g, r.f.cut, r.f.w, r.f.h, t, "drift"); g.restore(); });
    };
  }

  const odds = {
    slam: ({ n, len }) => (n <= 5 ? 3 : len / n > 0.24 && n < 10 ? 1.6 : 0.3), chase: ({ n, len }) => (n < 3 ? 0 : len / n > 0.32 ? 3.4 : 0.8), stack: ({ n }) => (n >= 2 && n <= 9 ? 1.6 : 0),
    echo: ({ n, held }) => (held > 1.1 && n <= 10 ? 7 : 0), murmur: ({ n, len, held, aside }) => (aside ? 30 : len / n > 0.75 && held < 1.6 ? 2.2 : 0.15),
  };
  return { scenes: { slam, chase, stack, echo, murmur }, odds, busy: ["chase", "echo", "murmur"], full: true };
});
