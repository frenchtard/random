// A verse as a wall of bars, with the words that rhyme in the same colour. What rhymes with what is worked out in rhyme.js.
"use strict";
Show.share(({ clamp, lerp, inOut, setType, face, blend, vivid, flood, inkOn, legible, light, spring, draw, says }) => {
  const quiet = (env) => Boolean(env.mood.soft) || !(env.mood.knock > 0.3);
  const FRAIL = new Set(["monoton", "beanie", "gochi", "unica", "limelight", "sancreek", "smokum", "rampart", "glitch", "faster", "jost", "poiret", "italiana", "garamond", "neon", "pinyon", "vt", "instrument", "yellowtail", "elite"]);
  const size = (w) => says(w).length;

  /** Rows of about `most` letters. A row would rather end on a rhyme than anywhere else. */
  function rowsOf(words, most) {
    const rows = []; let row = [], n = 0;
    words.forEach((w, i) => {
      if (row.length && n + size(w) > most) { rows.push(row); row = []; n = 0; }
      row.push(w); n += size(w) + 1;
      const left = words.slice(i + 1).reduce((a, x) => a + size(x) + 1, 0);
      if (w.rhyme >= 0 && n > most * 0.55 && left > most * 0.4) { rows.push(row); row = []; n = 0; }
    });
    if (row.length) rows.push(row);
    return rows;
  }

  function bars(env, words, { shot }) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), calm = quiet(env), most = tall ? 10 : 20, ground = way.ground, dark = light(ground) < 0.5, plain = legible(inkOn(way, ground), ground, dark ? "#ffffff" : "#000000", 0.5);
    let family = face(env, 0); if (FRAIL.has(family)) family = "any";
    const old = (shot.prior || []).flatMap((ws) => rowsOf(ws, most)).slice(-9).map((ws) => ({ ws, gone: true })), rows = [...old, ...rowsOf(words, most).map((ws) => ({ ws, gone: false }))];
    // A family keeps its colour for as long as the wall stands (see barsOf in show.js).
    const inks = [vivid(way.a, 20, 0.7, 0.2), vivid(way.b, 200, 0.72, 0.18), blend(way.hero, ground, 0.06), vivid(blend(way.a, way.b, 0.5), 120, 0.78, 0.15), vivid(way.a, 300, 0.5, 0.2)].map((c) => legible(c, ground, dark ? "#ffffff" : "#000000", 0.24)), slots = shot.slots || new Map(), order = [];
    for (const r of [...rows].reverse()) for (const w of r.ws) if (w.rhyme >= 0 && !order.includes(w.rhyme)) order.push(w.rhyme);
    const kin = new Map(order.map((f) => [f, words.filter((w) => w.rhyme === f).map((w) => w.start)]));
    for (const r of rows) {
      r.t = r.gone ? -1e9 : r.ws[0].start; r.stout = clamp(1.3 - r.ws.reduce((n, w) => n + size(w), 0) * (tall ? 0.055 : 0.025), 0.72, 1.15);
      r.cells = r.ws.map((w) => {
        const type = setType([r.gone ? { ...w, start: -9, end: -8.8, run: undefined, act: undefined } : { ...w, tuck: false, act: undefined }], family, true), k = order.indexOf(w.rhyme), bg = k >= 0 ? inks[(slots.get(w.rhyme) ?? k) % inks.length] : null;
        return { type, t: r.gone ? -1e9 : w.start, wide: Math.max(type.text.length < 2 ? 0.3 : 0.6, Math.min(9, type.cut(tall ? 1.4 : 1.8).w / type.cut(tall ? 1.4 : 1.8).h)), held: r.gone ? 0 : clamp(w.end - w.start - 0.45), end: w.end, rhyme: w.rhyme, bg, ink: bg ? inkOn(way, bg) : plain };
      });
    }
    // Each new row starts on the floor and shoves the others up. Calm songs take their time about it.
    const grow = (u) => (calm ? inOut((u + 0.35) / 0.7) : u < -0.1 ? 0 : spring(u + 0.1, 17, 0.16)), ages = tall ? [1, 0.56, 0.44, 0.36, 0.3, 0.25, 0.2, 0.14, 0.07, 0] : [1, 0.5, 0.32, 0.2, 0.1, 0];
    const tilt = (roll() < 0.5 ? -1 : 1) * (tall ? 0.03 : 0.028), gap = m * 0.012;
    return (g, t) => {
      flood(g, W, H, ground);
      env.encore?.(g, "wall", ground);
      // How hard each family is ringing: a rhyme that lands sets off all of its kin.
      const ring = new Map(); for (const [f, at] of kin) { let r = 0; at.forEach((s, i) => { const u = t - s; if (u >= 0 && (i || rows.some((x) => x.gone && x.ws.some((w) => w.rhyme === f)))) r = Math.max(r, Math.exp(-u / (calm ? 0.5 : 0.2))); }); ring.set(f, r); }
      const ins = rows.map((r) => (r.gone ? 1 : clamp(grow(t - r.t), 0, 1.3))), heights = rows.map((r, i) => { let age = 0; for (let k = i + 1; k < rows.length; k++) age += clamp(ins[k]); const a = Math.min(ages.length - 1.001, age), lo = Math.floor(a); return ins[i] * lerp(ages[lo], ages[lo + 1], a - lo) * r.stout * (1 + 0.05 * Math.sin(t * 1.3 + r.ws[0].start * 1.8)); });
      const all = heights.reduce((a, b) => a + b, 0) || 1, zoom = 1.09, high = H * zoom, wide = W * 1.0;
      g.save(); g.translate(W / 2, H / 2); g.rotate(tilt * (1 + 0.25 * Math.sin(t * 0.5))); g.translate(-wide / 2, -high / 2);
      let y = 0; const floor = high / 2 + H / 2 - Math.abs(tilt) * 1.25 * (W / 2) - m * 0.045; // the wall runs off the bottom, the line being sung doesn't
      rows.forEach((r, i) => {
        const h = (heights[i] / all) * high; if (h < 2) { y += h; return; }
        // Words shoulder their way in, and the ones already there make room.
        const share = r.cells.map((c) => { const u = t - c.t, p = r.gone ? 1 : clamp(grow(u), 0, 1.25); return p * c.wide * (1 + 0.55 * c.held * (r.gone ? 0 : inOut(u / 0.8)) + (c.rhyme >= 0 ? 0.5 * (ring.get(c.rhyme) || 0) : 0) + 0.05 * Math.sin(t * 1.7 + c.wide * 9)); }), sum = share.reduce((a, b) => a + b, 0) || 1, air = Math.min(h * 0.34, W * 0.058), edge = W * (tall ? 0.05 : 0.035), full = wide - edge * 2;
        let x = edge;
        r.cells.forEach((c, k) => {
          const w = (share[k] / sum) * full, rung = c.rhyme >= 0 ? ring.get(c.rhyme) || 0 : 0; if (w < 1.5) { x += w; return; }
          if (c.bg) {
            const l = k ? x : -W, span = w + 0.6 + (k ? 0 : W + x) + (k === r.cells.length - 1 ? W : 0);
            g.fillStyle = blend(c.bg, dark ? "#ffffff" : "#000000", 0.35 * rung); g.fillRect(l, y, span, h + 0.6);
            if (!r.gone) env.encore?.(g, "paper", c.bg, [l, y, span, h + 0.6]);
          }
          const left = c.bg || (k && r.cells[k - 1].bg) ? air * 0.7 : k ? air / 2 : 0, right = c.bg || (r.cells[k + 1] || {}).bg ? air * 0.7 : k < r.cells.length - 1 ? air / 2 : 0, room = Math.max(2, w - left - right), foot = Math.min(y + h - gap * 1.2, floor), hh = Math.max(2, foot - y - gap * 1.2), cut = c.type.cut(room / hh), tw = Math.min(room, (cut.w / cut.h) * hh * (c.type.text.length < 2 ? 1 : 3.2), c.type.text.length < 2 ? hh * 0.75 : 1e9);
          g.save(); g.translate(x + left + (c.type.text.length < 2 && !c.bg ? tw : room) / 2, foot - hh / 2); g.fillStyle = c.bg ? c.ink : blend(plain, ground, 0.32 * clamp(ins.slice(i + 1).reduce((a, b) => a + b, 0))); draw(g, cut, tw, hh, r.gone ? 1e6 + t : t + 0.24, calm ? "drift" : "rise"); g.restore();
          x += w;
        });
        y += h;
      });
      g.restore();
    };
  }

  const odds = { // It takes a few lines to build a wall.
    bars: ({ n, rhymes = 0, latin, line = 0 }) => (!latin || n < 3 || line < 3 ? 0 : rhymes >= 3 ? 1.8 : rhymes === 2 ? 1.3 : rhymes ? 0.5 : 0) };
  return { scenes: { bars }, odds, busy: ["bars"], full: true };
});
