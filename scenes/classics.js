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
  // The word lands on a slab of colour, and everything takes the hit: the slab changes shape, wedges stab in from the edges,
  // the old word is thrown out. Behind it the same word goes by, far too big for the frame.
  const SLABS = [[0.09, 0.1, 0.92, 0.06, 0.9, 0.92, 0.07, 0.9], [-0.3, -0.3, 0.62, -0.3, 0.4, 1.3, -0.3, 1.3], [-0.3, 0.3, 1.3, 0.16, 1.3, 0.72, -0.3, 0.86], [0.56, -0.3, 1.3, -0.3, 1.3, 1.3, 0.36, 1.3], [-0.3, 0.52, 1.3, 0.4, 1.3, 1.3, -0.3, 1.3], [0.2, -0.3, 0.86, -0.3, 0.8, 1.3, 0.14, 1.3]];
  function slam(env, words) {
    const { W, H, roll, way } = env, tall = H > W, calm = quiet(env), first = Math.floor(roll() * SLABS.length), hop = 1 + Math.floor(roll() * (SLABS.length - 1));
    const tints = [blend(way.ground, way.a, 0.62), blend(way.ground, way.b, 0.62)];
    const items = gather(words, turns(words, 14), 0.4).map((b, i) => {
      const type = setType(b, face(env, i), roll() < env.mood.shout), long = type.text.length > 4, turned = tall ? long : !long && roll() < 0.12, side = roll.sign(), tint = tints[(i + env.lean) % 2], low = light(way.ground) < 0.5;
      const f = fit(type, (turned ? H * 0.84 : W * 0.86), (turned ? W * 0.68 : H * (tall ? 0.5 : 0.66)), tall ? 2.3 : 1.6), ink = legible(way.hero, tint, low ? "#ffffff" : "#000000", 0.42);
      return { type, t: type.start, f, turned, side, tint, ink, slab: SLABS[(first + i * hop) % SLABS.length], lean: (roll() - 0.5) * 0.16, enter: roll.pick(env.mood.hits), at: roll() * TAU, dx: (roll() - 0.5) * 0.04, dy: (roll() - 0.5) * 0.05, wedges: [roll() < 0.5 ? 0 : 1, roll()], big: null };
    });
    const m = Math.min(W, H), wide = (it) => (it.turned ? [it.f.h, it.f.w] : [it.f.w, it.f.h]);
    const huge = (it) => (it.big ||= asSet(it.t, () => picture(it.f, blend(it.tint, way.ground, 0.42), Math.min(1, 700 / it.f.w))));
    const stand = (it) => (it.turned ? (it.side * Math.PI) / 2 : 0);
    return (g, t, age) => {
      const i = nowAt(items, t, FLIGHT), it = items[i], was = items[i - 1], u = t - it.t, hit = Math.max(0, u), jolt = joltAt(it.type.words, t);
      if (i < items.length - 1 && u > 0.12) huge(items[i + 1]);
      over(g);
      // One slab, pushed from shape to shape. It never quite settles.
      const p = was ? (calm ? inOut((u + 0.25) / 0.5) : u < 0 ? 0 : spring(u, 15, 0.14)) : 1, from = (was || it).slab, slab = it.slab.map((v, k) => lerp(from[k], v, p) + 0.012 * Math.sin(t * 1.1 + k * 1.7));
      g.save(); g.fillStyle = u < 0 && was ? was.tint : it.tint; poly(g, [0, 2, 4, 6].map((k) => [slab[k] * W, slab[k + 1] * H]));
      g.beginPath(); [0, 2, 4, 6].forEach((k) => (k ? g.lineTo(slab[k] * W, slab[k + 1] * H) : g.moveTo(slab[k] * W, slab[k + 1] * H))); g.closePath(); g.clip();
      { const it2 = u < 0 && was ? was : it, v = t - it2.t, pic = huge(it2), h = (it2.turned ? W : H) * 1.75, w = Math.min(h * 4.5, (h * it2.f.w) / it2.f.h), roam = it2.side * (0.16 - 0.11 * v), kick = 1 + (calm ? 0 : 0.12 * Math.exp(-Math.max(0, v) / 0.16)); g.translate(W / 2, H / 2); g.rotate(stand(it2) + it2.side * 0.06); g.scale(kick, kick); g.drawImage(pic, -w / 2 + roam * w, -h / 2, w, h); }
      g.restore();
      // Wedges go in with the hit, and draw back while the word stands.
      if (u > -0.02) { const [bw, bh] = wide(it), z = calm ? 0.35 * out(hit / 0.8) : 0.42 + 0.58 * Math.exp(-hit / 0.28) + 0.05 * Math.sin(t * 2.3), c = [way.a, way.b]; [0, 1, 2, 3].forEach((k) => { if (it.wedges[0] !== k % 2 && items.length > 1) return; const flat = k % 2 === 0, s = k < 2 ? -1 : 1, edge = flat ? W / 2 : H / 2, reach = Math.max(m * 0.1, edge - (flat ? bw : bh) / 2 + m * 0.12) * z * clamp((u + 0.02) / 0.05), half = m * (0.13 + 0.1 * z), off = (it.wedges[1] - 0.5) * (flat ? H : W) * 0.3 * s; g.fillStyle = c[(k >> 1) ^ env.lean]; const q = flat ? [[W / 2 + s * W * 0.62, H / 2 + off - half * 1.4], [W / 2 + s * W * 0.62, H / 2 + off + half * 1.4], [W / 2 + s * (edge - reach), H / 2 + off * 0.4]] : [[W / 2 + off - half * 1.4, H / 2 + s * H * 0.62], [W / 2 + off + half * 1.4, H / 2 + s * H * 0.62], [W / 2 + off * 0.4, H / 2 + s * (edge - reach)]]; poly(g, q); }); }
      // Holding its ground until it's hit, then gone.
      if (was) { const v = t - was.t, q = u < 0 ? 0 : clamp(hit / (calm ? 0.5 : 0.3)); if (q < 1) { const go = q * q * 0.4 + q * 0.9; g.save(); g.globalAlpha = calm ? 1 - q : 1; g.translate(W * (0.5 + was.dx) + (calm ? 0 : Math.cos(it.at) * W * go * 1.1), H * (0.5 + was.dy) + (calm ? 0 : Math.sin(it.at) * H * go * 1.1)); g.rotate(stand(was) + was.lean * (1 - 0.3 * Math.min(2, v)) + (calm ? 0 : it.side * q * 0.9)); const z = 1 + Math.min(0.1, Math.max(0, v) * 0.05) - (calm ? 0 : 0.25 * q); g.scale(z, z); keyed(g, was.f, way.ground, 1e9, "drift"); g.fillStyle = was.ink; draw(g, was.f.cut, was.f.w, was.f.h, 1e9, "drift"); g.restore(); } }
      const z = 1 + Math.min(0.1, hit * 0.05) + (calm ? 0 : 0.1 * Math.exp(-hit / 0.09) * Math.cos(hit * 24)) * (u > 0), nod = sway(it.type.words, t) * (calm ? 0 : 0.03);
      g.save(); g.translate(W * (0.5 + it.dx + 0.006 * Math.sin(t * 1.3)), H * (0.5 + it.dy + 0.006 * Math.cos(t * 1.1))); g.rotate(stand(it) + it.lean * (1 - 0.3 * Math.min(2, hit)) + nod); g.scale(z, z);
      keyed(g, it.f, way.ground, t, it.enter); overprint(g, env, it.f.cut, it.f.w, it.f.h, t, it.enter, it.ink, jolt, way.a); g.restore();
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
    const strip = (g, list, t, y, h, c) => { if (!list.length || t < list[0].t - 0.1) return; const n = list.length, p = out((t - list[0].t + 0.1) / 0.25); g.fillStyle = bed; g.fillRect(-W, y + (h * n * (1 - p)) / 2, W * 3, h * n * p); list.forEach(({ type }, i) => { const f = fit(type, W * 0.86, h * 0.72, 1); g.save(); g.translate(W / 2, y + h * (i + 0.5)); g.fillStyle = c; draw(g, f.cut, f.w, f.h, t, "drift"); g.restore(); }); };
    return (g, t, age) => {
      const u = t - star.start; flood(g, W, H, bed);
      if (u < -FLIGHT) { const h = (H * 0.8) / Math.max(1, before.length); before.forEach(({ type }, i) => { const f = fit(type, W * 0.88, h * 0.8, 1.7), go = Math.sin(t * 0.9 + i) * W * 0.01; g.save(); g.translate(W / 2 + go, H * 0.1 + h * (i + 0.5)); overprint(g, env, f.cut, f.w, f.h, t, "stamp", inks[0], joltAt(type.words, t)); g.restore(); }); return; }
      const lens = Array.from({ length: side + 1 }, (_, k) => 0.42 + voice(u - k * late) * (k ? 1.5 * Math.exp(-k * 0.3) : 2.6)), all = lens.reduce((a, v, k) => a + v * (k ? 2 : 1), 0), h = (H * 1.06) / all;
      for (let k = side; k >= 0; k--) for (const s of k ? [-1, 1] : [1]) {
        let y = 0; for (let q = 0; q < k; q++) y += lens[q] * (q ? 1 : 0.5); y = H / 2 + s * (k ? y + lens[k] / 2 : 0) * h;
        const v = voice(u - k * late), T = t - k * late, swing = Math.sin(u * 2.1 - k * 0.75) * W * (0.012 + 0.03 * v) * (k ? 1 : 0.3), z = 1 + 0.06 * k * v;
        g.save(); g.translate(W / 2 + swing, y); g.transform(1, 0, 0.1 * Math.sin(u * 1.7 - k * 0.6) * (k ? 1 : 0.35), 1, 0, 0); g.fillStyle = inks[k]; draw(g, cut, W * 0.87 * z, lens[k] * h * 0.9, T > star.start ? star.start + (T - star.start) * quick : T, "rise", { held: T >= star.start && !slow ? 1e8 : T, acting: T }); g.restore();
      }
      const rowH = H * (tall ? 0.062 : 0.115); strip(g, before, 1e8, H * 0.03, rowH, inks[0]); strip(g, after, t, H * 0.97 - rowH * after.length, rowH, inks[0]);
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
      g.save(); g.translate(W / 2, H / 2); g.rotate(tilt); g.translate(-W / 2, -H / 2);
      for (const { it, h, on, k: n } of rows) {
        const hh = h * k, u = t - it.t; if (y + hh > -H * 0.1 && hh > 1) {
          if (on > 0) { const p = out((u + 0.09) / 0.16); g.fillStyle = bar; const w = W * 1.3 * p, x = it.side > 0 ? -W * 0.15 : W * 1.15 - w; g.fillRect(x, y + (hh * (1 - on)) / 2, w, hh * on); }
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
