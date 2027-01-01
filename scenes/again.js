// Two more things a song can remember: a line that comes back with something changed, and whatever was sung last before
// everybody went quiet. See traces.js for which lines, and what they're written on.
"use strict";
Show.share((kit) => {
  const { screen, clamp, lerp, out, inOut, TAU, dice, fit, setType, draw, blend, over, flood, light, board, legible, glow, lamp, soften, says, spring, face, joltAt } = kit;
  const past = (text, space = false) => ({ text, start: -9, end: -8, space }), before = (w) => ({ ...w, start: -9, end: -8, act: null, run: undefined, sung: says(w) });
  const paleOn = (c) => (light(c) > 0.5 ? "#08070d" : "#ffffff");

  /** A shape pressed into whatever it's on: shaded on one side, lit on the other. */
  function dent(mask, d, dark, lite, blur = 1) {
    const { around } = kit.marks, c = board(mask.width, mask.height), z = c.getContext("2d");
    for (const [colour, dx, a] of [["#000000", d, dark], ["#ffffff", -d, lite]]) { const x = board(c.width, c.height), y = x.getContext("2d"); y.drawImage(soften(around(mask, colour), Math.max(1, blur))[blur], dx, dx, c.width, c.height); y.globalCompositeOperation = "destination-in"; y.drawImage(mask, 0, 0); z.globalAlpha = a; z.drawImage(x, 0, 0); }
    z.globalAlpha = 1; return c;
  }

  /* ---------- The same line, one word different ---------- */

  // Everything that's still the same goes over its own old impression. The word that isn't knocks the old one out.
  function carbon(env, words, { shot }) {
    const { veil, nightOf, colourful, bold, canvasOf, dyedAs, put, pulp } = kit.marks, { W, H, way, roll } = env, { i, n, old, made } = shot.changed, tall = H > W, m = Math.min(W, H), calm = !(env.mood.knock > 0.2);
    const K = Math.min(1.5, screen.dpr || 1), night = nightOf(way), ground = made === "glow" ? night : way.ground, dark = light(ground) < 0.5, key = shot.changed.face || face(env, 0);
    // The changed word has a row of its own, and it's the big one.
    const split = (ws) => { const sets = []; let k = 0; for (const w of ws) { const c = says(w).length + 1; if (!sets.length || k + c > (tall ? 8 : 20)) { sets.push([]); k = 0; } sets[sets.length - 1].push(w); k += c; } return sets; };
    const groups = [...split(words.slice(0, i)).map((ws) => ({ ws })), { ws: words.slice(i, i + n), fresh: true }, ...split(words.slice(i + n)).map((ws) => ({ ws }))];
    const long = (g) => (g.fresh ? Math.max(g.ws.reduce((a, w) => a + says(w).length + 1, 0), old.join(" ").length * 0.8) : g.ws.reduce((a, w) => a + says(w).length + 1, 0)), wide = W * (tall ? 0.9 : 0.86), high = H * (tall ? 0.8 : 0.88);
    groups.forEach((q) => { q.h = clamp((wide / Math.max(2.5, long(q))) * (tall ? 2.4 : 1.7), high * 0.1, high * (q.fresh ? 0.42 : 0.24)) * (q.fresh ? 1.25 : 1); });
    { const z = Math.min(1.5, high / groups.reduce((a, q) => a + q.h, 0)); let y = (H - groups.reduce((a, q) => a + q.h * z, 0)) / 2; for (const q of groups) { q.h *= z; q.y = y + q.h / 2; y += q.h; } }
    const slip = () => (roll() - 0.5) * m * 0.006;
    for (const q of groups) {
      q.f = fit(setType(q.ws, key, true), wide, q.h * 0.84, tall ? 2.8 : q.fresh ? 2.3 : 1.8);
      // Where it was printed last time, a hair out of place.
      q.was = fit(setType(q.fresh ? old.map((t, k) => past(t, k < old.length - 1)) : q.ws.map(before), key, true), wide, q.h * 0.84, tall ? 2.8 : q.fresh ? 2.3 : 1.8);
      const pad = m * 0.03, s = { f: q.was, K, w: q.was.w + pad * 2, h: q.was.h + pad * 2, x: W / 2 + slip(), y: q.y + slip() }, mask = canvasOf(s, (z) => { draw(z, q.was.cut, q.was.w, q.was.h, kit.marks.EVER, "slam", { still: true }); });
      q.s = s; q.mask = mask; q.t = q.ws[0].start; q.end = q.ws[q.ws.length - 1].end;
      if (made === "glow") { const e = canvasOf(s, (z) => { draw(z, q.was.cut, q.was.w, q.was.h, kit.marks.EVER, "slam", { stroke: 7, still: true }); z.globalCompositeOperation = "destination-out"; draw(z, q.was.cut, q.was.w, q.was.h, kit.marks.EVER, "slam", { still: true }); }); q.mark = dyedAs(e, blend(way.b, "#ffffff", 0.35)); }
      else q.mark = dent(mask, Math.max(1.2, m * 0.0065 * K), dark ? 0.85 : 0.5, dark ? 0.32 : 0.95);
    }
    const it = groups.find((q) => q.fresh), fresh = legible(made === "glow" ? bold(way.a, 0.8, 0.2) : colourful(way.a) > colourful(way.hero) || light(way.a) === light(way.hero) ? way.a : way.hero, ground, dark ? "#ffffff" : "#0a0810", 0.36), body = legible(blend(way.hero, ground, made === "glow" ? 0.05 : 0.18), ground, paleOn(ground), 0.42), faded = blend(body, ground, 0.38);
    const oldInk = dyedAs(it.mask, faded), sun = glow(blend(ground, dark ? way.a : "#ffffff", dark ? 0.35 : 0.8)), halo = glow(fresh), sheen = light(fresh) > 0.45 ? blend(fresh, "#ffffff", 0.75) : blend(fresh, "#ffffff", 0.55), deep = blend(fresh, "#000000", 0.35);
    const drops = Array.from({ length: made === "ink" && !calm ? 26 : 0 }, () => { const a = roll() * TAU, r = 0.75 + roll() * 0.75; return [Math.cos(a) * r, Math.sin(a) * r, m * (0.002 + roll() ** 3 * 0.014)]; });
    // The old one falls one way or the other, and never quite the same.
    const spin = (roll() < 0.5 ? -1 : 1) * (0.25 + roll() * 0.5), aside = (roll() - 0.5) * W * 0.3, side = roll() < 0.5 ? -1 : 1, enter = calm ? "drift" : "slam";
    let grain = null;
    return (g, t, age) => {
      const u = t - it.t, hit = u > 0 && !calm ? Math.exp(-u / 0.13) : 0; flood(g, W, H, ground); over(g);
      env.encore?.(g, made === "glow" ? "hall" : "paper", ground);
      if (made !== "glow") { g.fillStyle = grain ||= g.createPattern(pulp(), "repeat"); g.fillRect(-W * 0.2, -H * 0.2, W * 1.4, H * 1.4); }
      lamp(g, sun, W * (0.5 + side * 0.4 * Math.cos(t * 0.23)), H * (0.4 + 0.25 * Math.sin(t * 0.19)), Math.max(W, H) * 1.5, made === "glow" ? 0.35 : 0.6);
      g.save(); g.translate(W / 2, it.y); g.scale(1 + 0.03 * hit, 1 + 0.03 * hit); g.rotate(side * 0.006 * hit); g.translate(-W / 2, -it.y);
      // What was there before.
      const first = inOut(clamp((age + 0.12) / 0.35));
      for (const q of groups) { g.globalAlpha = (made === "glow" ? 0.3 + 0.07 * Math.sin(t * 1.9 + q.y) : 1) * first * (q === it && u > 0 ? (made === "glow" ? 0.7 : 0.8) : 1); put(g, q.mark, q.s); }
      g.globalAlpha = 1;
      // The old word, until the new one's here.
      const off = calm ? clamp((u + 0.45) / 0.7) : Math.max(0, u + 0.09);
      if (off < (calm ? 1 : 0.7)) {
        g.save();
        if (calm) { g.globalAlpha = first * (1 - inOut(off)); g.translate(0, -H * 0.05 * off * off); put(g, oldInk, it.s); }
        else if (made === "glow") { g.globalAlpha = first * (off <= 0 ? 0.8 : clamp(1 - off * 6)); put(g, oldInk, it.s); }
        else { g.globalAlpha = first; g.translate(it.s.x + aside * off, it.s.y + H * (3.4 * off * off - 0.12 * off)); g.rotate(spin * off * 1.6); g.translate(-it.s.x, -it.s.y); put(g, oldInk, it.s); }
        g.restore(); g.globalAlpha = 1;
      }
      for (const q of groups) if (q !== it) { g.save(); g.translate(W / 2, q.y); g.fillStyle = body; draw(g, q.f.cut, q.f.w, q.f.h, t, calm ? "drift" : "stamp"); g.restore(); }
      if (u > -0.4) {
        const seen = clamp(u / (calm ? 0.5 : 0.06)), held = clamp(u / Math.max(0.5, it.end - it.t));
        if (made !== "ink") lamp(g, halo, W / 2, it.y, (it.f.w + it.f.h) * (0.95 + 0.25 * held), seen * (made === "glow" ? 0.34 : 0.16) * (1 + 0.6 * hit));
        g.save(); g.translate(W / 2, it.y);
        if (made === "glow") for (const k of [2, 1]) { const f = clamp(u / 1.1 - k * 0.12); if (f > 0 && f < 1) { const z = 1 + 0.2 * k * out(f); g.save(); g.scale(z, z); g.globalAlpha = 0.45 * (1 - f); g.strokeStyle = fresh; draw(g, it.f.cut, it.f.w, it.f.h, t, enter, { stroke: 5, landed: true }); g.restore(); } }
        // Wet ink spreads for as long as the word's held.
        if (made === "ink" && u > 0) { g.globalAlpha = 0.32; g.strokeStyle = fresh; draw(g, it.f.cut, it.f.w, it.f.h, t, enter, { stroke: 3 + 15 * out(held), landed: true }); g.globalAlpha = 1; }
        if (made === "foil") { const at = ((t * 0.55 + 0.3) % 2.6) * 200 - 180, s = g.createLinearGradient(at - 150, -60, at + 150, 60); s.addColorStop(0, deep); s.addColorStop(0.32, fresh); s.addColorStop(0.5, sheen); s.addColorStop(0.62, fresh); s.addColorStop(1, deep); g.fillStyle = s; } else g.fillStyle = made === "glow" ? blend(fresh, "#ffffff", 0.55) : fresh;
        draw(g, it.f.cut, it.f.w, it.f.h, t, enter); g.restore();
        if (u > 0) for (const [x, y, r] of drops) { const f = out(clamp(u / 0.16)); g.fillStyle = fresh; g.globalAlpha = 0.9; g.beginPath(); g.arc(W / 2 + (x * it.f.w * 0.5) * lerp(0.7, 1, f), it.y + y * it.f.h * 0.62 * lerp(0.7, 1, f), r * f, 0, TAU); g.fill(); }
        g.globalAlpha = 1;
      }
      g.restore();
    };
  }

  /* ---------- An empty place ---------- */

  // A shape cut up into its letters, so that they can go one by one.
  const lettered = (text) => { const all = [...text]; return all.length > 1 && /^[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}'’\d-]+$/u.test(text) ? all.map((c) => past(c)) : [past(text)]; };
  const single = (f, g, t, k, paint) => { const p = f.cut.parts[k], x = (p.mid + f.cut.l - f.cut.w / 2) * (f.w / f.cut.w); paint({ ...f.cut, text: null, parts: [p] }, x); };

  // Each: (env, s, text) -> { ground, back(g, t), gap(g, t, a), goes(g, t, u): the word leaving, comes(g, t, f, u, enter): the next one in }.
  const GAPS = {
    // Letters that hung on a wall for years. The sun got everywhere but behind them.
    wall(env, s) {
      const { W, H, way, roll } = env, { canvasOf, dyedAs, maskOf, put, pulp, around } = kit.marks, m = Math.min(W, H), dark = light(way.ground) < 0.5, base = dark ? blend(way.ground, "#ffffff", 0.13) : blend(way.ground, "#ffffff", 0.3), kept = dark ? blend(way.ground, "#000000", 0.42) : blend(way.ground, blend(way.a, way.hero, 0.3), 0.4), mask = maskOf(s), patch = dyedAs(mask, kept), dust = dyedAs(soften(mask, 2)[1], dark ? "#000000" : blend(way.ground, "#3a2a1c", 0.75)), shade = dent(mask, m * 0.003 * s.K, 0.3, dark ? 0.12 : 0.4), ink = legible(way.hero, base, paleOn(base), 0.45), edge = blend(ink, light(ink) > 0.5 ? "#000000" : "#ffffff", 0.35), sun = glow(blend(base, "#fff1d0", 0.75)), side = roll() < 0.5 ? -1 : 1;
      // Screw holes: a few spots that are well inside the letters.
      const n = 160, h = Math.max(8, Math.round((n * s.h) / s.w)), c = document.createElement("canvas"); c.width = n; c.height = h; const z = c.getContext("2d", { willReadFrequently: true }); z.translate(n / 2, h / 2); z.scale(n / s.w, n / s.w); draw(z, s.f.cut, s.f.w, s.f.h, kit.marks.EVER, "slam", { still: true }); const px = z.getImageData(0, 0, n, h).data, solid = (x, y) => px[(Math.round(clamp(y, 0, h - 1)) * n + Math.round(clamp(x, 0, n - 1))) * 4 + 3] > 200, holes = [];
      for (let k = 0; k < 900 && holes.length < s.f.cut.parts.length * 2; k++) { const x = roll() * n, y = roll() * h; if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every(([a, b]) => solid(x + a, y + b)) && holes.every(([a, b]) => Math.hypot(a - x, b - y) > n * 0.055)) holes.push([x, y]); }
      const spots = holes.map(([x, y]) => [s.x + (x / n - 0.5) * s.w, s.y + (y / h - 0.5) * s.h]), falls = s.f.cut.parts.map(() => [0.25 + roll() * 0.75, (roll() - 0.5) * 2.4, (roll() - 0.5) * W * 0.12]); let grain = null;
      const solidly = (g, cut, f, t, enter, o) => { const d = m * 0.011; g.fillStyle = edge; for (let k = 5; k > 0; k--) { g.save(); g.translate(d * (k / 5) * side, d * (k / 5)); draw(g, cut, f.w, f.h, t, enter, o); g.restore(); } g.fillStyle = ink; draw(g, cut, f.w, f.h, t, enter, o); };
      return {
        ground: base,
        back(g, t) {
          flood(g, W, H, base); over(g); g.fillStyle = grain ||= g.createPattern(pulp(), "repeat"); g.fillRect(-W * 0.3, -H * 0.3, W * 1.6, H * 1.6);
          env.encore?.(g, "wall", base);
          // Late light through a window somewhere, on its way across.
          lamp(g, sun, W * (0.5 + side * 0.4 * Math.sin(t * 0.11)), H * 0.3, Math.max(W, H) * 1.5, dark ? 0.25 : 0.7);
          g.save(); g.translate(W * (0.5 + side * 0.32 * Math.sin(t * 0.13 + 1)), H * 0.5); g.transform(1, 0.12, -0.5 * side, 1, 0, 0); g.fillStyle = dark ? "#ffffff" : "#fffaf0"; for (const [grow, a] of [[m * 0.02, 0.05], [m * 0.008, 0.06], [0, 0.09]]) { g.globalAlpha = a * (dark ? 0.8 : 3.6); for (const i of [-1, 0]) g.fillRect(i * m * 0.42 + m * 0.02 - grow, -H, m * 0.38 + grow * 2, H * 2); } g.restore(); g.globalAlpha = 1;
        },
        gap(g, t, a) { g.globalAlpha = 0.34 * a; put(g, dust, s, 0, m * 0.004, 1.015); g.globalAlpha = a; put(g, patch, s); put(g, shade, s); for (const [x, y] of spots) { g.globalAlpha = 0.75 * a; g.fillStyle = "#0a0808"; g.beginPath(); g.arc(x, y, m * 0.0062, 0, TAU); g.fill(); g.globalAlpha = 0.5 * a; g.strokeStyle = "#ffffff"; g.lineWidth = m * 0.0016; g.beginPath(); g.arc(x, y, m * 0.0066, 0.3, 2); g.stroke(); } g.globalAlpha = 1; },
        goes(g, t, u, calm) {
          s.f.cut.parts.forEach((_, k) => single(s.f, g, t, k, (cut, x) => {
            const [late, spin, off] = falls[k], v = u - late * (calm ? 1.5 : 0.9), hang = v > 0 ? 0 : clamp((v + 0.35) / 0.35); if (v > 1.4) return; g.save(); g.translate(s.x + x, s.y);
            // One screw goes first, and it swings on the other.
            if (v > 0) { if (calm) { g.globalAlpha = clamp(1 - v / 1.2); g.translate(0, -H * 0.05 * v * v); } else { g.translate(off * v, H * 1.3 * v * v); g.rotate(spin * v + 0.14 * Math.sign(spin)); } } else if (!calm) g.rotate(0.14 * Math.sign(spin) * hang * hang); g.translate(-x, 0); solidly(g, cut, s.f, kit.marks.EVER, "slam", { still: true }); g.restore();
          }));
        },
        comes(g, t, f, u, enter) { g.save(); g.translate(s.x, s.y); solidly(g, f.cut, f, t, enter); g.restore(); },
      };
    },
    // A sign that has gone out. The glass is still there.
    tube(env, s) {
      const { W, H, way, roll } = env, { canvasOf, dyedAs, nightOf, bold, put } = kit.marks, m = Math.min(W, H), night = nightOf(way), wall = blend(night, "#000000", 0.25), gas = bold(way.a, 0.74, 0.2), gas2 = bold(way.b, 0.76, 0.17), line = (wide, f = s.f) => canvasOf(s, (z) => { z.lineCap = "round"; draw(z, f.cut, f.w, f.h, kit.marks.EVER, "slam", { stroke: wide, still: true }); }), glass = dyedAs(line(10), blend(night, "#ffffff", 0.32)), core = dyedAs(line(5), blend(wall, "#000000", 0.35)), rim = dyedAs(line(2.4), "#ffffff"), wash = [glow(gas), glow(gas2), glow("#ffffff")], shine = board(s.w * s.K, s.h * s.K), q = shine.getContext("2d"), side = roll() < 0.5 ? -1 : 1, brick = m * 0.075;
      const halo = (f) => { const c = canvasOf(s, (z) => { draw(z, f.cut, f.w, f.h, kit.marks.EVER, "slam", { stroke: 14, still: true }); }); return soften(dyedAs(c, gas), 4); }, was = halo(s.f), hot = dyedAs(line(4.5), blend(gas, "#ffffff", 0.8)), body = dyedAs(line(11), gas);
      return {
        ground: wall,
        back(g, t, lit = 0) {
          flood(g, W, H, wall); env.encore?.(g, "wall", wall); over(g); g.strokeStyle = blend(wall, "#ffffff", 0.055); g.lineWidth = Math.max(1, m * 0.003); g.beginPath(); for (let y = -4, k = 0; y * brick < H * 1.2; y++, k++) { g.moveTo(-W * 0.2, y * brick); g.lineTo(W * 1.2, y * brick); for (let x = -4 + (k % 2) * 0.5; x * brick * 2.2 < W * 1.2; x++) { g.moveTo(x * brick * 2.2, y * brick); g.lineTo(x * brick * 2.2, (y + 1) * brick); } } g.stroke();
          g.globalCompositeOperation = "screen"; lamp(g, wash[1], W * (0.5 - side * 0.5), H * 1.05, Math.max(W, H) * 1.2, 0.16); lamp(g, wash[0], s.x, s.y, (s.w + s.h) * 1.1, 0.55 * lit);
          // A car goes by.
          this.x = W * (0.5 + side * (((t * 0.22) % 1.9) - 0.95) * 1.1); lamp(g, wash[2], this.x, H * 0.62, m * 1.5, 0.13); over(g);
        },
        gap(g, t, a) {
          g.globalAlpha = 0.55 * a; g.fillStyle = "#000000"; put(g, core, s, m * 0.008, m * 0.012); g.globalAlpha = a; put(g, glass, s); put(g, core, s);
          q.setTransform(s.K, 0, 0, s.K, 0, 0); q.globalCompositeOperation = "copy"; q.drawImage(rim, 0, 0, s.w, s.h); q.globalCompositeOperation = "destination-in"; const X = this.x - s.x + s.w / 2, l = q.createRadialGradient(X, s.h * 0.6, 0, X, s.h * 0.6, m * 0.7); l.addColorStop(0, "rgba(0,0,0,1)"); l.addColorStop(1, "rgba(0,0,0,.36)"); q.fillStyle = l; q.fillRect(0, 0, s.w, s.h); g.globalAlpha = 0.85 * a; put(g, shine, s, -m * 0.0015, -m * 0.0015); g.globalAlpha = 1;
        },
        // It never goes out all at once.
        power: (u, calm) => (calm ? clamp(1 - (u - 0.3) / 1.6) : u < 0.35 ? 1 : u < 0.47 ? 0.25 : u < 0.8 ? 0.85 : u < 0.92 ? 0.12 : u < 1.25 ? 0.5 : clamp(0.5 - (u - 1.25) * 1.4)),
        goes(g, t, u, calm) { const p = this.power(u, calm); if (p <= 0) return; g.globalCompositeOperation = "screen"; g.globalAlpha = p * 0.9; put(g, was[4], s); put(g, was[2], s); over(g); g.globalAlpha = p; put(g, body, s); put(g, hot, s); g.globalAlpha = 1; },
        comes(g, t, f, u, enter) {
          const p = u < 0 ? 0 : u < 0.05 ? 1 : u < 0.1 ? 0.35 : 1; g.save(); g.translate(s.x, s.y); if (p) { g.globalCompositeOperation = "screen"; lamp(g, wash[1], 0, 0, (f.w + f.h) * 1.15, 0.6 * p); over(g); } g.lineJoin = g.lineCap = "round";
          for (const [wide, c, a] of [[22, gas2, 0.22], [13, gas2, 0.5], [0, blend(gas2, "#ffffff", 0.78), 1]]) { g.globalAlpha = a * (0.35 + 0.65 * p); g.strokeStyle = g.fillStyle = c; draw(g, f.cut, f.w, f.h, t, enter, wide ? { stroke: wide } : {}); } g.restore(); g.globalAlpha = 1;
        },
      };
    },
    // Something was lying here a moment ago, and it's still warm.
    cloth(env, s) {
      const { W, H, way, roll } = env, { maskOf, dyedAs, put, veil } = kit.marks, m = Math.min(W, H), base = way.ground, dark = light(base) < 0.5, mask = maskOf(s), deep = dent(mask, m * 0.017 * s.K, dark ? 0.95 : 0.55, dark ? 0.48 : 0.95, 2), soft = dyedAs(soften(mask, 3)[3], "#000000"), ink = legible(way.hero, base, paleOn(base), 0.45), sun = glow(blend(base, dark ? way.a : "#ffffff", dark ? 0.4 : 0.8)), folds = Array.from({ length: 7 }, (_, i) => [((i + 0.5) / 7) * 1.5 - 0.25 + (roll() - 0.5) * 0.1, 0.05 + roll() * 0.07, roll() * TAU, i % 2]), tilt = (roll() < 0.5 ? -1 : 1) * (0.3 + roll() * 0.25), warm = glow(way.a);
      return {
        ground: base,
        back(g, t) {
          flood(g, W, H, base); env.encore?.(g, "paper", base); over(g); g.save(); g.translate(W / 2, H / 2); g.rotate(tilt); const L = Math.hypot(W, H) * 1.2;
          for (const [at, wide, p, k] of folds) { const x = (at - 0.5) * L + Math.sin(t * 0.35 + p) * m * 0.02, w = wide * L, f = g.createLinearGradient(x - w, 0, x + w, 0); f.addColorStop(0, veil(k ? "#000000" : "#ffffff", 0)); f.addColorStop(0.45, veil(k ? "#000000" : "#ffffff", dark ? (k ? 0.34 : 0.1) : k ? 0.11 : 0.45)); f.addColorStop(0.62, veil(k ? "#ffffff" : "#000000", dark ? 0.07 : 0.07)); f.addColorStop(1, veil("#000000", 0)); g.fillStyle = f; g.beginPath(); g.moveTo(x - w, -L); g.quadraticCurveTo(x - w + Math.sin(p + t * 0.3) * w * 0.7, 0, x - w, L); g.lineTo(x + w, L); g.quadraticCurveTo(x + w + Math.sin(p + t * 0.3) * w * 0.7, 0, x + w, -L); g.fill(); }
          g.restore(); lamp(g, sun, W * (0.5 + 0.25 * Math.sin(t * 0.2)), H * 0.35, Math.max(W, H) * 1.4, 0.5);
        },
        // Cloth forgets, but slowly.
        gap(g, t, a, u = 0) { const left = a * (0.45 + 0.55 * Math.exp(-Math.max(0, u - 1) / 6)); lamp(g, warm, s.x, s.y, (s.w + s.h) * 0.9, 0.16 * a * Math.exp(-Math.max(0, u) / 3)); g.globalAlpha = 0.26 * left; put(g, soft, s); g.globalAlpha = left; put(g, deep, s); g.globalAlpha = 1; },
        goes(g, t, u) { const f = clamp((u - 0.3) / 1.3); if (f >= 1) return; g.save(); g.translate(s.x, s.y - H * 0.08 * f * f); g.scale(1 + 0.08 * f, 1 + 0.08 * f); g.globalAlpha = 1 - inOut(f); g.fillStyle = ink; draw(g, s.f.cut, s.f.w, s.f.h, kit.marks.EVER, "slam", { still: true }); g.restore(); },
        comes(g, t, f, u, enter) { g.save(); g.translate(s.x, s.y); g.fillStyle = veil("#000000", dark ? 0.5 : 0.22); g.save(); g.translate(m * 0.008, m * 0.014); draw(g, f.cut, f.w, f.h, t, enter); g.restore(); g.fillStyle = ink; draw(g, f.cut, f.w, f.h, t, enter); g.restore(); },
      };
    },
  };

  // The last word sung stays on its own, goes, and leaves its place. When the voice is back, its first big word moves in.
  function vacancy(env, words, { shot, until }) {
    const { seat, rowsFor, speak, turn } = kit.marks, stands = env.H > env.W * 1.2 && [...shot.vacant.text].length > 5 && (!words.length || [...says(words[shot.vacant.i])].length > 3); if (stands) env = { ...env, W: env.H, H: env.W, turned: true }; const { W, H, way } = env, { text, made, i, since } = shot.vacant, tall = H > W, calm = !(env.mood.knock > 0.2), key = shot.vacant.face || env.cast.loud[0], s = seat(W, H, key, past(text));
    s.f = fit(setType(lettered(text), key, true), W * (tall ? 0.87 : 0.82), H * (tall ? 0.42 : words.length > 1 || shot.vacant.shared ? 0.44 : 0.54), 2.4); { const pad = Math.min(W, H) * 0.06; s.w = s.f.w + pad * 2; s.h = s.f.h + pad * 2; }
    const place = GAPS[made](env, s, text), long = Math.max(2, (until ?? shot.from + 7) - shot.from), side = env.lean ? 1 : -1;
    if (!words.length) return (g, t, age) => {
      // It starts close, and backs off until there's an empty place in the middle of the room.
      const v = inOut(clamp(age / (long * 0.85))), z = lerp(1.12, 0.84, v) + 0.008 * Math.sin(age * 0.5); turn(g, env); g.save(); g.translate(W / 2, H / 2); g.rotate(side * 0.05 * (v - 0.25)); g.scale(z, z); g.translate(-W / 2, -H / 2);
      place.back(g, t, place.power ? place.power(age, calm) : 0); place.gap(g, t, made === "wall" ? 1 : clamp((age - 0.1) / 0.8), age); place.goes(g, t, age, calm); g.restore();
    };
    const word = words[i], f = fit(setType([{ ...word, space: false, tuck: false }], key, true), s.w * 1.02, s.h * 1.04, 2.2), half = Math.max(s.f.h, f.h) / 2, ink = legible(way.hero, place.ground, paleOn(place.ground), 0.5);
    const above = rowsFor(words.slice(0, i), env, H * 0.04, H / 2 - half - H * 0.05, true), below = rowsFor(words.slice(i + 1), env, H / 2 + half + H * 0.05, H * 0.97, false), enter = calm ? "drift" : "slam";
    return (g, t, age) => {
      const u = t - word.start, hit = calm || u < 0 ? 0 : Math.exp(-u / 0.12), near = inOut(clamp((u + 0.25) / (calm ? 0.9 : 0.35))), z = lerp(0.84, 1, near) + 0.03 * inOut(clamp(age / 5)) + 0.03 * hit; turn(g, env); g.save(); g.translate(W / 2, H / 2); g.rotate(side * 0.0375 * (1 - near)); g.scale(z, z); g.translate(-W / 2, -H / 2);
      place.back(g, t, u > 0 ? 0.25 : 0); place.gap(g, t, 1, t - since); if (u > -0.5) place.comes(g, t, f, u, enter); speak(g, above, W, t, ink); speak(g, below, W, t, ink); g.restore();
    };
  }

  return { scenes: { carbon, vacancy }, odds: { carbon: () => 0, vacancy: () => 0 }, busy: ["carbon", "vacancy"], full: true };
});
