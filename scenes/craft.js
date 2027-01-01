// Scenes built on how a line is phrased: a run of short words that winds up for a long one, a word that ends one line and
// starts the next, birds that leave their wires to the words, and paper cut to fit round them. See traces.js for which lines.
"use strict";
Show.share((kit) => {
  const { clamp, lerp, out, inOut, TAU, fit, setType, draw, blend, over, flood, light, legible, inkOn, glow, lamp, spring, sway, gather, bites, face, says, meant } = kit;
  const quiet = (env) => Boolean(env.mood.soft) || !(env.mood.knock > 0.3);
  const nowAt = (list, t, lead = 0) => { let i = 0; while (i < list.length - 1 && t >= list[i + 1].t - lead) i++; return i; };
  const paleOn = (c) => (light(c) > 0.5 ? "#08070d" : "#ffffff");

  /* ---------- Wind-up ---------- */
  // Every short word turns the spring one click tighter. The long one is what lets it go, and stands on it.
  function windup(env, words) {
    const { W, H, way } = env, tall = H > W, m = Math.min(W, H), calm = quiet(env), wind = window.Traces.winds(words) || { hold: words.length - 1 };
    const quick = words.slice(0, wind.hold), long = words[wind.hold], rest = words.slice(wind.hold + 1), ink = legible(way.hero, way.ground, paleOn(way.ground), 0.5), steel = legible(way.a, way.ground, paleOn(way.ground), 0.38), dark = blend(steel, way.ground, 0.55);
    const rows = [[]]; let n = 0; for (const w of quick) { const c = says(w).length + 1; if (n && n + c > (tall ? 9 : 18)) { rows.push([]); n = 0; } rows[rows.length - 1].push(w); n += c; }
    const look = face(env, 0), top = H * 0.06, foot = H * (rest.length ? 0.8 : 0.86), high = H * (tall ? 0.26 : 0.36), held = fit(setType([long], look, true), W * 0.86, high, tall ? 2.6 : 1.7), room = (foot - high - H * 0.05 - top) / rows.length;
    const lines = rows.map((b, i) => { const f = fit(setType(b, look, true), W * 0.86, Math.min(room * 0.86, H * 0.24), 1.7); return { f, y: top + room * (i + 0.5), t: b[0].start }; });
    const after = rest.length ? kit.marks.rowsFor(rest, env, foot + H * 0.045, H * 0.97, false) : [], sun = glow(blend(way.ground, steel, 0.5)), x0 = W * 0.07, span = W * 0.86, turns = tall ? 9 : 13;
    const click = (u) => (calm ? inOut(clamp((u + 0.05) / 0.3)) : spring(u + 0.02, 34, 0.06));
    // A coil seen a little from the side: the far half of every turn first, then the near half over it.
    const coil = (g, a, b, y, A, thick) => {
      for (const near of [false, true]) {
        g.strokeStyle = near ? steel : dark; g.lineWidth = thick; g.lineCap = g.lineJoin = "round"; g.beginPath(); let on = false; const N = turns * 22;
        for (let i = 0; i <= N; i++) { const s = i / N, q = s * turns * TAU, z = Math.cos(q); if (z > -0.08 !== near && z < 0.08 !== !near) { on = false; continue; } const x = lerp(a, b, s) + z * A * 0.3, yy = y + Math.sin(q) * A; if (on) g.lineTo(x, yy); else g.moveTo(x, yy); on = true; }
        g.stroke();
      }
    };
    return (g, t) => {
      flood(g, W, H, way.ground); const u = t - long.start, wound = quick.reduce((s, w) => s + click(t - w.start), 0) / quick.length, hold = env.voice.hold(t), go = u < 0 ? 0 : calm ? inOut(clamp(u / 0.5)) : 1 - Math.exp(-u / 0.07), ring = u > 0 && !calm ? Math.exp(-u / 0.3) * Math.sin(u * 46) : 0;
      env.encore?.(g, "wall", way.ground);
      lamp(g, sun, W * 0.5, foot, Math.max(W, H) * (0.9 + 0.5 * go), 0.25 + 0.35 * wound * (1 - go) + 0.3 * go + 0.2 * hold);
      // The words that wound it up are flung out of the way once it goes off.
      const strain = u < 0 ? wound ** 3 * m * 0.004 * Math.sin(t * 53) * (calm ? 0 : 1) : 0;
      for (const [i, r] of lines.entries()) { g.save(); const off = clamp((u - 0.12 - 0.05 * i) / (calm ? 0.8 : 0.38)); if (off >= 1) { g.restore(); continue; } g.translate(W / 2 + strain, r.y - H * 0.75 * off * off + m * 0.004 * Math.sin(t * 1.7 + i * 1.4)); g.rotate((i % 2 ? 1 : -1) * 0.12 * off * off); g.fillStyle = ink; draw(g, r.f.cut, r.f.w, r.f.h, t, calm ? "drift" : "punch"); g.restore(); }
      const A = high * 0.3, y = lerp(foot - high * 0.5, foot, go), b = x0 + span * lerp(1 - 0.64 * wound + 0.01 * Math.sin(t * 2.1), 1, go);
      if (go < 0.96) { coil(g, x0, b, y, A * (1 - go) * (1 + 0.22 * wound), m * 0.017); g.fillStyle = steel; for (const x of [x0, b]) { g.beginPath(); g.roundRect(x - m * 0.012, y - A * 1.3 * (1 - go * 0.9), m * 0.024, A * 2.6 * (1 - go * 0.9), m * 0.01); g.fill(); } }
      else {
        // Straight, and still trembling for as long as the note goes on.
        const thick = m * (0.026 + 0.03 * hold), shake = m * (0.03 * ring + (calm ? 0.004 : 0.007) * hold * Math.sin(t * 27)); g.strokeStyle = steel; g.lineWidth = thick; g.lineCap = "round"; g.beginPath();
        for (let i = 0; i <= 40; i++) { const s = i / 40, yy = y + thick * 0.5 + shake * Math.sin(s * Math.PI * 3) * Math.sin(s * Math.PI); if (i) g.lineTo(x0 + span * s, yy); else g.moveTo(x0, yy); } g.stroke();
      }
      if (u > -0.15) { g.save(); const lift = 1 + 0.3 * inOut(clamp((u - 0.15) / 0.6)) + 0.06 * hold; g.translate(W / 2, foot - m * 0.014 + m * 0.012 * ring); g.scale(1 + 0.02 * hold, lift); g.translate(0, -held.h / 2); g.fillStyle = ink; draw(g, held.cut, held.w, held.h, t, calm ? "rise" : "slam"); g.restore(); }
      kit.marks.speak(g, after, W, t, ink);
    };
  }

  /* ---------- The hinge ---------- */
  // One word ends a line and starts the next. It doesn't move; the lines are two cards that fold round it.
  function hinge(env, words, { shot }) {
    const { side, other } = shot.hinge, { W, H, way } = env, tall = H > W, m = Math.min(W, H), calm = quiet(env), old = side ? other : words, fresh = side ? words : other, pin = side ? words[0] : words[words.length - 1];
    const one = way.ground, two = [way.a, way.b].reduce((x, c) => (Math.abs(light(c) - light(one)) > Math.abs(light(x) - light(one)) ? c : x)), inks = [legible(way.hero, one, paleOn(one), 0.5), legible(inkOn(way, two), two, paleOn(two), 0.5)];
    const f = fit(setType([{ ...pin, text: meant(pin).replace(/[^\p{L}\p{N}'’-]/gu, ""), sung: undefined, run: undefined, over: undefined, act: null, space: false, end: Math.min(pin.end, pin.start + 0.45) }], env.cast.loud[0], true), W * 0.86, H * (tall ? 0.36 : 0.34), tall ? 3.2 : 1.8), pad = H * 0.035, y0 = H / 2 - f.h / 2 - pad, y1 = H / 2 + f.h / 2 + pad;
    // Everything on the old card has been sung by the time it folds.
    const sung = (w) => ({ ...w, start: -9, end: -8, over: undefined }), up = kit.marks.rowsFor((side ? old.map(sung) : old).slice(0, -1), env, H * 0.05, y0, true), down = side ? kit.marks.rowsFor(fresh.slice(1), env, y1, H * 0.96, false) : [];
    const sun = glow(blend(one, "#ffffff", 0.4));
    return (g, t) => {
      flood(g, W, H, one); lamp(g, sun, W * (0.5 + 0.2 * Math.sin(t * 0.4)), H * 0.3, Math.max(W, H) * 1.2, 0.25);
      const u = t - pin.start, q = side ? (calm ? inOut(clamp((u + 0.25) / 0.7)) : clamp(spring(u + 0.16, 9, 0.16), 0, 1.08)) : 0, hit = u > 0 ? Math.exp(-u / 0.13) : 0, sway_ = 0.006 * Math.sin(t * 0.9);
      g.translate(W / 2, H / 2); g.rotate(sway_); g.translate(-W / 2, -H / 2);
      if (q > 0) {
        // Behind the old card is the new one's colour.
        g.fillStyle = two; g.fillRect(-W, -H, W * 3, H + y1 + 1);
        if (q < 1) { g.save(); g.beginPath(); g.rect(-W, y0, W * 3, y1 - y0 + 2); g.clip(); g.fillStyle = one; g.fillRect(-W, y0, W + W * (1 - clamp(q * 1.6)), y1 - y0 + 2); g.restore(); }
        // The new card falls open below.
        const p = clamp(q, 0, 1.08), foot = (H * 1.2 - y1) * p; g.fillStyle = two; g.fillRect(-W, y1 - 1, W * 3, foot + 1); if (p < 1) { g.fillStyle = `rgba(0,0,0,${(0.45 * (1 - p)).toFixed(3)})`; g.fillRect(-W, y1, W * 3, foot); g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(-W, y1 + foot, W * 3, m * 0.03 * (1 - p) + 2); }
      }
      env.encore?.(g, "tile", q > 0.5 ? two : one);
      const flat = 1 - clamp(q);
      if (flat > 0.004) { g.save(); g.translate(0, y0); g.scale(1, flat); g.translate(0, -y0); if (q > 0) { g.fillStyle = one; g.fillRect(-W, -H * 0.2, W * 3, y0 + H * 0.2); } kit.marks.speak(g, up, W, t, inks[0]); if (q > 0) { g.fillStyle = `rgba(0,0,0,${(0.55 * clamp(q)).toFixed(3)})`; g.fillRect(-W, -H * 0.2, W * 3, y0 + H * 0.2); } g.restore(); }
      if (side) { g.save(); g.translate(0, y1); g.scale(1, Math.max(0.01, clamp(q))); g.translate(0, -y1); kit.marks.speak(g, down, W, t, inks[1]); g.restore(); }
      // The pin itself. Sung again, it's hit again, in the same place.
      g.save(); g.translate(W / 2, H / 2); const z = 1 + (calm ? 0.03 : 0.09) * hit * (side ? 1 : 0) + 0.04 * env.voice.hold(t); g.scale(z, z); g.fillStyle = q > 0.31 ? inks[1] : inks[0]; draw(g, f.cut, f.w, f.h, side ? 1e9 : t, calm ? "drift" : "slam", { still: Boolean(side) }); g.restore();
      // Two knuckles, so you can see it's a hinge.
      g.fillStyle = q > 0.31 ? inks[1] : inks[0]; for (const x of [W * 0.03, W * 0.97]) { g.beginPath(); g.arc(x, H / 2, m * 0.011, 0, TAU); g.fill(); }
    };
  }

  /* ---------- Perches ---------- */
  // Birds on wires. Each word sends some of them up, and they go round it. The gaps they leave are how you know it was sung.
  function perches(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), calm = quiet(env), sets = gather(words, bites(words, 6), 0.4), dusk = blend(way.ground, light(way.ground) > 0.5 ? way.b : way.a, 0.55), ink = legible(way.hero, way.ground, paleOn(way.ground), 0.5), bird = legible(blend(ink, way.ground, 0.12), dusk, paleOn(dusk), 0.3);
    const items = sets.map((b, i) => { const type = setType(b, face(env, i), roll() < 0.6), f = fit(type, W * (tall ? 0.8 : 0.62), H * (tall ? 0.24 : 0.36), tall ? 2.2 : 1.5); return { t: type.start, f, enter: calm ? "drift" : roll.pick(env.mood.hits) }; });
    const ys = tall ? [0.1, 0.17, 0.26, 0.76, 0.85, 0.93] : [0.1, 0.2, 0.82, 0.92], wires = ys.map((y) => ({ y: H * y, tip: (roll() - 0.5) * 0.05, sag: H * (0.012 + roll() * 0.02), p: roll() * TAU }));
    const flock = []; wires.forEach((w, j) => { let x = W * (0.02 + roll() * 0.05); while (x < W * 0.98) { flock.push({ j, x, r: m * (tall ? 0.02 : 0.0135) * (1 + roll() * 0.5), face: roll() < 0.5 ? -1 : 1, own: roll(), p: roll() * TAU, own2: roll() }); x += m * (tall ? 1.4 : 1) * (roll() < 0.18 ? 0.09 + roll() * 0.12 : 0.036 + roll() * 0.03); } });
    // Who goes with which word. A few never do, and there's always at least one.
    const stays = Math.floor(roll() * flock.length); flock.forEach((b, i) => { const k = Math.floor(b.own2 * items.length * 1.1); b.go = i === stays || k >= items.length ? null : items[k].t - 0.12 + b.own * 0.4; });
    const ups = items.map((it) => ({ start: it.t })), spin = env.lean ? 1 : -1, sky = glow(blend(dusk, "#ffffff", 0.35));
    const wireAt = (w, x, t) => { const s = x / W; let y = w.y + w.sag * 4 * s * (1 - s) + (x - W / 2) * w.tip; for (const q of ups) { const u = t - q.start; if (u > 0 && u < 2) y += m * 0.012 * Math.exp(-u / 0.45) * Math.sin(u * 19 + w.p) * Math.sin(s * Math.PI); } return y; };
    const sitting = (g, x, y, r, dir, nod) => { g.moveTo(x + r * 0.55, y - r * 0.9); g.ellipse(x, y - r * 0.9, r * 0.62, r * 1.05, dir * 0.42, 0, TAU); g.moveTo(x + dir * r * 0.5 + r * 0.46, y - r * (1.98 + nod)); g.arc(x + dir * r * 0.5, y - r * (1.98 + nod), r * 0.46, 0, TAU); g.moveTo(x + dir * r * 0.86, y - r * (2.14 + nod)); g.lineTo(x + dir * r * 1.34, y - r * (1.92 + nod)); g.lineTo(x + dir * r * 0.86, y - r * (1.82 + nod)); g.closePath(); g.moveTo(x - dir * r * 0.18, y - r * 0.5); g.lineTo(x - dir * r * 1.05, y + r * 1.15); g.lineTo(x - dir * r * 0.6, y + r * 1.2); g.lineTo(x + dir * r * 0.2, y - r * 0.05); g.closePath(); };
    const flying = (g, x, y, r, w, h) => { const l = h * r; g.moveTo(x - r, y - w + l); g.quadraticCurveTo(x - r * 0.35, y - w * 0.74 - r * 0.23 + l * 0.4, x, y - r * 0.07); g.quadraticCurveTo(x + r * 0.36, y - w * 0.81 - r * 0.24 - l * 0.4, x + r, y - w - l); g.quadraticCurveTo(x + r * 0.47, y - w * 0.54 - r * 0.17, x + r * 0.15, y + r * 0.13); g.lineTo(x - r * 0.13, y + r * 0.14); g.quadraticCurveTo(x - r * 0.53, y - w * 0.55 - r * 0.09, x - r, y - w + l); g.closePath(); };
    return (g, t, age) => {
      flood(g, W, H, way.ground); const air = g.createLinearGradient(0, 0, 0, H); air.addColorStop(0, dusk); air.addColorStop(0.42, way.ground); air.addColorStop(0.6, way.ground); air.addColorStop(1, dusk); g.fillStyle = air; g.fillRect(-W * 0.2, -H * 0.2, W * 1.4, H * 1.6); env.encore?.(g, "hall", way.ground); lamp(g, sky, W * (0.5 + 0.18 * Math.sin(t * 0.21)), H * 0.96, Math.max(W, H) * 0.9, 0.35);
      const i = nowAt(items, t, 0.1), it = items[i], was = items[i - 1], e = out(clamp((t - it.t + 0.1) / 0.5)), bw = lerp(was ? was.f.w : it.f.w, it.f.w, e), bh = lerp(was ? was.f.h : it.f.h, it.f.h, e), hold = env.voice.hold(t), loud = Math.max(0, env.voice.loud(t)), hit = t > it.t ? Math.exp(-(t - it.t) / 0.5) : 0, clock = env.voice.flow(t);
      g.strokeStyle = bird; g.lineWidth = Math.max(1, m * 0.0032); for (const w of wires) { g.beginPath(); for (let k = -2; k <= 26; k++) g.lineTo((W * k) / 24, wireAt(w, (W * k) / 24, t)); g.stroke(); }
      g.fillStyle = bird; g.beginPath();
      for (const b of flock) {
        const px = b.x, py = wireAt(wires[b.j], px, t), u = b.go === null ? -1 : t - b.go;
        if (u <= 0) { const nerve = b.go === null ? 0 : clamp((u + 0.5) / 0.5), nod = 0.14 * Math.sin(t * (1.3 + b.own) + b.p) ** 3 - 0.35 * nerve; sitting(g, px, py, b.r, Math.sin(t * 0.37 + b.p) > 0.4 ? -b.face : b.face, nod); continue; }
        // Up from the wire and into the ring that goes round whatever's being sung.
        const q = inOut(clamp(u / (0.9 + 0.5 * b.own))), a0 = Math.atan2((py - H / 2) / (H * 0.4), (px - W / 2) / (W * 0.5)), a = a0 + spin * (clock - b.go) * (0.5 + 0.35 * b.own), wide = 1 + 0.3 * hit * b.own + 0.35 * loud - 0.07 * hold, rx = (bw * 0.62 + m * (0.09 + 0.2 * b.own)) * wide, ry = (bh * 0.76 + m * (0.08 + (tall ? 0.42 : 0.16) * b.own2)) * wide;
        const ox = W / 2 + rx * Math.cos(a), oy = H / 2 + ry * Math.sin(a) + m * 0.02 * Math.sin(t * 1.1 + b.p), x = lerp(px, ox, q), y = lerp(py, oy, q) - m * 0.05 * Math.sin(Math.min(1, u / 0.6) * Math.PI), beat = Math.sin(t * (12 + 5 * b.own2) + b.p) * (1 - 0.75 * hold), r = b.r * (1.5 + 0.5 * b.own) * (1 + 0.35 * Math.sin(a));
        flying(g, x, y, r, beat * r * 0.68, 0.2 * Math.cos(a + b.p * 0.2));
      }
      g.fill();
      const show = (o, alpha, s) => { if (alpha <= 0) return; g.save(); g.globalAlpha = alpha; g.translate(W / 2, H / 2 + m * 0.005 * Math.sin(t * 1.2)); g.scale(s, s); g.fillStyle = ink; draw(g, o.f.cut, o.f.w, o.f.h, t, o.enter); g.restore(); };
      if (was) show(was, 1 - clamp((t - it.t + 0.1) / 0.1), 1); show(it, 1, 1.0 + 0.035 * out(Math.max(0, t - it.t) / 2) + 0.03 * hold);
    };
  }

  /* ---------- Cut paper ---------- */
  // Sheets with a hole in them, each turning on an axis of its own. The holes are cut to the word, so every word turns them all.
  function cutpaper(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), calm = quiet(env), sets = gather(words, bites(words, 6), 0.42), ink = legible(way.hero, way.ground, paleOn(way.ground), 0.5), N = 6;
    const items = sets.map((b, i) => { const type = setType(b, face(env, i), roll() < 0.65), f = fit(type, W * (tall ? 0.8 : 0.68), H * (tall ? 0.34 : 0.42), tall ? 2.6 : 1.6); return { t: type.start, f, enter: calm ? "drift" : roll.pick(env.mood.hits), turn: Array.from({ length: N }, () => (roll() - 0.5) * 1.1), tilt: Array.from({ length: N }, () => roll() * TAU) }; });
    items.forEach((it, i) => { it.lead = i ? clamp((it.t - items[i - 1].t) * 0.45, 0.12, calm ? 0.7 : 0.34) : 0.5; });
    const inks = [way.a, way.b, blend(way.a, way.ground, 0.4), blend(way.b, way.hero, 0.25), way.a, blend(way.b, way.ground, 0.25)], shapes = inks.map((c, j) => ({ c: Math.abs(light(c) - light(way.ground)) < 0.07 && !j ? blend(c, way.hero, 0.3) : c, edge: blend(c, "#ffffff", 0.38), waves: Array.from({ length: 4 }, (_, k) => [2 + k * 2 + Math.floor(roll() * 2), (0.5 + roll()) / (1.4 + k), roll() * TAU]), slow: 0.3 + roll() * 0.4, p: roll() * TAU }));
    let grain = null; const pulp = kit.marks.pulp(), shift = (t, k) => { let v = items[0][k]; items.forEach((it, i) => { if (!i) return; const p = calm ? inOut(clamp((t - it.t + it.lead) / (it.lead + 0.05))) : clamp(spring(t - it.t + it.lead, 11, 0.16), 0, 1.25); v = v.map((x, j) => lerp(x, it[k][j], p)); }); return v; };
    items.forEach((it) => { it.box = [it.f.w / 2, it.f.h / 2]; });
    // Its hole: nearly the word's own box, corners rounded and no edge quite straight.
    const hole = (g, s, bx, by, far) => { const n = 88; for (let k = 0; k <= n; k++) { const a = -(k / n) * TAU, c = Math.cos(a), d = Math.sin(a), r = 1 / (Math.abs(c) ** 7 + Math.abs(d) ** 7) ** (1 / 7); let w = 0; for (const [f, v, p] of s.waves) w += v * (1 + Math.sin(a * f + p)); const x = c * r * bx + c * (far + w * m * 0.022), y = d * r * by + d * (far + w * m * 0.022); if (k) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); };
    return (g, t, age) => {
      flood(g, W, H, way.ground); g.fillStyle = grain ||= g.createPattern(pulp, "repeat"); g.fillRect(-W * 0.2, -H * 0.2, W * 1.4, H * 1.6);
      env.encore?.(g, "paper", way.ground);
      const i = nowAt(items, t, 0.08), it = items[i], was = items[i - 1], [bx0, by0] = shift(t, "box"), grown = it.f.h * 0.24 * env.voice.hold(t), turn = shift(t, "turn"), v = env.voice, open = 1 + 0.9 * v.hold(t) + 1.4 * Math.max(0, v.loud(t)), swing = items.reduce((s, q) => { const u = t - q.t + q.lead; return u > 0 ? s + Math.exp(-u / (calm ? 0.9 : 0.4)) * Math.sin(Math.min(Math.PI, (u / (q.lead + 0.1)) * Math.PI * 0.9)) : s; }, 0), lx = Math.cos(1 + age * 0.12) * m * 0.02, ly = m * 0.026;
      const show = (o, alpha) => { if (alpha <= 0) return; g.save(); g.globalAlpha = alpha; g.translate(W / 2, H / 2); const z = 1 + 0.03 * v.hold(t); g.scale(z, z); g.rotate(0.006 * Math.sin(t * 0.9)); g.fillStyle = ink; draw(g, o.f.cut, o.f.w, o.f.h, t, o.enter); g.restore(); };
      if (was) show(was, 1 - clamp((t - it.t + 0.08) / 0.08)); show(it, 1);
      shapes.forEach((s, j) => {
        const far = m * (0.05 + 0.06 * j) * (1 + 0.16 * (open - 1) * (1 + j * 0.3)), axis = s.p + t * 0.05, tip = Math.cos(0.09 * Math.sin(t * s.slow * 1.7 + s.p) + 0.7 * clamp(swing) * (0.5 + 0.5 * Math.sin(it.tilt[j]))), a = turn[j] * 0.14 * (1 + j * 0.3) + 0.018 * Math.sin(t * s.slow + s.p);
        const lean = Math.abs(Math.sin(a)), bx = bx0 + by0 * lean + m * 0.022, by = (by0 + bx0 * lean + grown) / Math.max(0.88, tip); const sheet = (dx, dy) => { g.save(); g.translate(W / 2 + dx + m * 0.006 * j * Math.sin(t * 0.43 + 1), H / 2 + dy - grown * 0.95 + m * 0.005 * j * Math.cos(t * 0.37)); g.rotate(axis); g.scale(1, Math.max(0.88, tip)); g.rotate(-axis + a); g.beginPath(); hole(g, s, bx, by, far); g.restore(); };
        const around = () => { g.moveTo(-W, -H); g.lineTo(W * 2, -H); g.lineTo(W * 2, H * 2.4); g.lineTo(-W, H * 2.4); g.closePath(); };
        for (const [k, dark] of [[1.5, 0.13], [0.8, 0.2]]) { sheet(lx * k, ly * k); around(); g.fillStyle = `rgba(0,0,0,${dark})`; g.fill("evenodd"); }
        sheet(0, 0); g.strokeStyle = s.edge; g.lineWidth = m * 0.006; g.stroke(); around(); g.fillStyle = s.c; g.fill("evenodd");
        if (j === N - 1) { g.fillStyle = grain; g.fill("evenodd"); }
      });
    };
  }

  const odds = {
    windup: ({ wind }) => (wind ? 14 : 0),
    hinge: () => 0,
    perches: ({ n, len }) => (n >= 2 && n <= 12 && len > 1.2 ? 2 : 0),
    cutpaper: ({ n, len }) => (n >= 1 && n <= 12 && len / n > 0.22 ? 2.2 : 0),
  };
  return { scenes: { windup, hinge, perches, cutpaper }, odds, busy: ["windup", "hinge", "perches", "cutpaper"], full: true };
});
