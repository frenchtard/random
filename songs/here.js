// "it's like i'm not even here" by mthu. The words say one thing. The internet put them over sunrises, and it was right
// to, so here every line is written by hand, like the letter on the cover, into some enormous view that doesn't agree
// with it. The views are in outdoors.js: nothing is drawn, and nothing is a photo.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp, TAU, dice } = kit;
  const { ease, land, spell, HOUR, between, view, FAR, MIDDLE, NEAR, PEN, wide, pen, slowly, block, rowsOf, hold, lay, seconds, knock, EARLY, glow, at0, end0, star, birds, lantern } = Outdoors(kit);
  const CREAM = "#fff4d8", GOLD = "#ceb770", RED = "#c0444c", BARK = "#3a2a2c";
  const [DAY, NIGHT, PAPER] = [0, 1, 2], INKS = [{ ground: "#cfa878", hero: CREAM, a: GOLD, b: "#8fb7d6", mode: "screen" }, { ground: "#131a38", hero: CREAM, a: GOLD, b: "#5a6cb0", mode: "screen" }, { ground: "#d7cba7", hero: BARK, a: RED, b: GOLD, mode: "multiply" }];

  /* ---------- Views ---------- */

  const said = (title) => [["it's", "like", "i'm"], ["not", "even", "here"]].map((r) => r.map((w) => ({ text: w, start: 0 })));

  // Before anyone sings, and after: one view to each few bars. The last one answers the title.
  const open = view((e, words, { shot, len }) => {
    const k = shot.k || 0, from = shot.from || 0, name = said().map((r) => r.map((w) => ({ ...w, start: 0 }))), b = block(name, e.tall ? 1.35 : 1.5, { most: 0.3, high: 0.6, face: PEN, lead: 0.8 }); let n = 0; b.forEach((q) => { q.w = { start: from + (k === 6 ? 0.5 : 0.7) + 0.16 * n++ }; q.o = { face: PEN, fat: 0.012, run: 0.22, pop: 0.12 }; });
    const but = block([["but", "you", "are"].map((w, i) => ({ text: w, start: from + Math.min(2.3, len * 0.42) + i * 0.42 }))], e.tall ? 1.7 : 2, { most: 0.62 });
    return (t, age, u) => {
      if (k === 0) return ["land", { hour: between(HOUR.night, HOUR.dark, u), night: 1 - 0.45 * u, sun: [0.1, -0.3, 0.05, 0.25 + 0.3 * u], hz: -0.32, water: 1.12, cover: 0.2, A: [0.55, 0.8, 0.1, 1], cam: [0.12 * age, 0], zoom: 1 - 0.03 * u, write: (c, _, p) => hold(c, b, t, { y: e.tall ? -0.5 : -0.2, p }) }];
      if (k === 1) return ["heights", { hour: between(HOUR.dark, HOUR.dawn, 0.35 + 0.65 * u), night: 0.4 * (1 - u), sun: [-0.35, -0.22 + 0.2 * u, 0.1, 0.5 + 0.5 * u], hz: -0.25, cover: 0.35, A: [0.9, 0.6, 3, 0], cam: [age * 0.3, 0.3 * u], zoom: 1.05 - 0.07 * u }];
      if (k === 2) return ["meadow", { hour: between(HOUR.dawn, HOUR.gold, 0.2 + 0.6 * u), sun: [0.55, 0.12 + 0.12 * u, 0.09, 0.9], hz: -0.12, cover: 0.5, A: [1.15, 0.55, 0.8, 0], cam: [age * 0.07, 0] }];
      if (k === 3) return ["land", { hour: between(HOUR.dawn, HOUR.gold, u), sun: [0.05, 0.02 + 0.32 * u, 0.1, 0.8 + 0.2 * u], hz: e.tall ? -1.05 : -0.55, cover: 0.5, A: [1.15, 1, 0.8, 1], cam: [age * 0.1, 0.3 * u], zoom: 1.06 - 0.08 * u, lights: (c) => birds(c, t, -0.7 + age * 0.16, -0.5, 9, 0.035) }];
      if (k === 4) return ["heights", { hour: between(HOUR.dusk, HOUR.pink, 0.4 + 0.6 * u), sun: [0.25, 0.05 + 0.2 * u, 0.14, 1], hz: -0.3, cover: 0.35, A: [1, 0.6, 5, 0], cam: [age * 0.35, 0.5 * u], zoom: 1.07 - 0.1 * u, lights: (c) => birds(c, t, -0.9 + age * 0.2, -0.42, 7, 0.04) }];
      if (k === 5) return ["meadow", { hour: HOUR.noon, sun: [-0.6, 0.62, 0.08, 1], hz: -0.05, cover: 0.62, A: [1.05, 0.7, 1, 0], cam: [age * 0.1, 0], over: 0.05 }];
      return ["land", { hour: between(HOUR.pink, HOUR.gold, u * 1.4), sun: [0, -0.2 + 0.32 * ease(u * 1.2), 0.12, 1], hz: -0.36, water: 1.12, cover: 0.55, A: [0.42, 0.9, 0.5, 1], cam: [age * 0.05, 0], zoom: 1.08 - 0.12 * u, over: 0.3 * ease((u - 0.86) / 0.14), hit: 0.6 * Math.exp(-Math.max(0, t - but[0].w.start) * 1.5) * (t > but[0].w.start ? 1 : 0), write: (c, _, p) => { hold(c, b, t, { y: e.tall ? -1.25 : -0.72, p }); hold(c, but, t, { y: e.tall ? -0.66 : -0.24, p, run: 0.3 }); }, lights: (c) => birds(c, t, -1 + age * 0.12, e.tall ? -1.5 : -0.4, 8, 0.03) }];
    };
  });

  // Under control: flat calm, everything doubled in the water.
  const lake = view((e, words) => { const b = lay(words, e, 2, 3, { most: 0.56 }), low = Math.max(...b.map((q) => q.y + q.size * 0.36)); return (t, age, u) => ["land", { hour: HOUR.gold, sun: [e.tall ? 0.55 : 1.3, e.tall ? 0.18 : 0.3, 0.09, 1], hz: -0.22, water: 1.1 + 0.35 * knock(words.slice(-1), t), cover: 0.5, A: [0.6, 0.9, 0.6, 1], cam: [age * 0.08, 0], zoom: 1.05 - 0.06 * u, write: (c, _, p) => hold(c, b, t, { y: 0.2 - low, p, depth: NEAR }) }]; });

  // Everything, as far as you can see: the second half stands nearer than the first.
  const range = view((e, words) => { const m = Math.ceil(words.length / 2) - (words.length > 5 ? 1 : 0), a = lay(words.slice(0, m), e, 1, 2, { most: 0.6 }), b = lay(words.slice(m), e, 1, 3, { most: 0.6, high: e.tall ? 1.15 : 0.6 }); return (t, age, u) => ["land", { hour: between(HOUR.dawn, HOUR.pink, u * 0.6), sun: [e.tall ? -0.5 : -1.25, 0.2, 0.09, 1], hz: e.tall ? -1.15 : -0.72, cover: 0.45, A: [1.05, 1, 0.8, 1], cam: [age * 0.12, 0.2 * u], zoom: 1.07 - 0.08 * u, write: (c, _, p) => { hold(c, a, t, { y: e.tall ? -1.25 : -0.6, p, depth: FAR }); hold(c, b, t, { y: e.tall ? -0.12 : -0.12, p, depth: NEAR }); } }]; });

  // Home: with every word somebody down there switches a light on.
  const home = view((e, words) => {
    const b = lay(words, e, 3, 4, { most: 0.34, high: e.tall ? 1.6 : 0.82 }), roll = dice(41), n = words.length, spots = Array.from({ length: 130 }, (_, i) => { const c = roll(), band = roll(); return { x: (roll() + roll() - 1) * e.ex * (0.95 - 0.25 * band), y: 0.42 + 0.34 * band * band + (e.tall ? 0.35 : 0), s: 0.005 + 0.006 * band * (0.6 + roll()), k: Math.floor(roll() * n), f: roll() * 9, warm: c }; }).sort((p, q) => p.y - q.y);
    return (t, age, u) => ["land", { hour: between(HOUR.dusk, HOUR.dark, 0.2 + 0.5 * u), night: 0.25 + 0.5 * u, sun: [0.5, -0.45, 0.05, 0.5], hz: e.tall ? -0.62 : -0.62, cover: 0.35, A: [0.7, 1.05, 0.2, 1], cam: [age * 0.03, 0], zoom: 1 - 0.05 * u, write: (c, _, p) => hold(c, b, t, { y: e.tall ? -0.85 : -0.5, p, depth: FAR }),
      lights: (c) => { c.globalCompositeOperation = "lighter"; for (const q of spots) { const w = words[q.k], on = w ? land((t - w.start + 0.05 - q.f * 0.02) / 0.25) : 0; if (on <= 0) continue; const a = on * (0.8 + 0.2 * Math.sin(t * 3 + q.f)), warm = q.warm > 0.8 ? "#fff0cf" : q.warm > 0.35 ? "#ffc878" : "#ffa552"; glow(c, q.x, q.y, q.s * 9, warm, 0.3 * a); c.fillStyle = warm; c.globalAlpha = a; c.fillRect(q.x - q.s * 0.5, q.y - q.s * 0.65, q.s, q.s * 1.3); c.globalAlpha = 1; } const h = land((t - end0(words)) / 0.5); if (t > end0(words)) glow(c, 0.1, 0.62 + (e.tall ? 0.35 : 0), 0.9 * h, "#ffb866", 0.42 * h); } }];
  });

  // Every day: one goes by while they wait. The lake doesn't move.
  const DAYS = [HOUR.dark, HOUR.dawn, HOUR.gold, HOUR.noon, HOUR.noon, HOUR.gold, HOUR.pink, HOUR.dusk, HOUR.night];
  const days = view((e, words) => { const b = lay(words, e, 3, 4, { most: 0.34, high: e.tall ? 1.7 : 0.82 }); return (t, age, u) => { const v = u * 0.96 * (DAYS.length - 1), i = Math.min(DAYS.length - 2, Math.floor(v)), a = lerp(-0.12, 1.12, u) * Math.PI, up = Math.sin(a); return ["land", { hour: between(DAYS[i], DAYS[i + 1], v - i), night: clamp(1 - up * 5) * 0.9, sun: [-Math.cos(a) * e.ex * 0.85, -0.3 + up * (e.tall ? 1.7 : 1.05), 0.085, clamp(0.35 + up * 1.4)], hz: -0.42, water: 1.14, cover: 0.52, time: t + age * 26, A: [0.45, 0.8, 0.3, 1], write: (c, _, p) => hold(c, b, t, { y: e.tall ? -0.85 : -0.46, p, depth: FAR }) }]; }; });

  // I wish: a falling star to each word.
  const wish = view((e, words) => { const b = lay(words, e, 2, 3, { most: 0.46, high: e.tall ? 1.6 : 0.8 }); return (t, age, u) => ["land", { hour: HOUR.night, night: 1, sun: [-0.4, -0.5, 0.05, 0.4], hz: -0.55, water: 1.1, cover: 0.1, A: [0.5, 0.8, 0.1, 1], cam: [age * 0.05, 0], zoom: 1.04 - 0.05 * u, write: (c, _, p) => hold(c, b, t, { y: e.tall ? -0.75 : -0.34, p, depth: FAR }), lights: (c) => { c.globalCompositeOperation = "lighter"; words.forEach((w, i) => star(c, e.ex * (0.95 - 0.27 * i), -e.ey * (0.95 - 0.09 * ((i * 2) % 5)), Math.PI * (0.83 + 0.02 * (i % 3)), t - w.start + 0.05, 1.1)); } }]; });

  // In love: above the clouds, straight into the sun. Then the same sky with the sun going.
  const love = view((e, words, { shot }) => { const other = shot.k % 2 === 1, b = lay(words, e, 2, 4, { most: 0.6, high: e.tall ? 2.1 : 1 }); return (t, age, u) => ["heights", { hour: other ? between(HOUR.pink, HOUR.dusk, 0.35 + 0.65 * u) : HOUR.pink, night: other ? 0.4 * u : 0, sun: [other ? 0.45 : 0, other ? -0.12 - 0.35 * u : -0.3 + 0.25 * u, 0.17, other ? 1 - 0.4 * u : 1], hz: e.tall ? -0.55 : -0.5, cover: 0.3, A: [1, 0.6, 5, 0], cam: [(other ? 8 : 0) + age * 0.35, 0.4 * u], zoom: 1.09 - 0.09 * u, write: (c, _, p) => hold(c, b, t, { y: e.tall ? -0.95 : -0.4, p, run: 0.2 }) }]; });

  // Two lines in one place: the first is carried off as the second arrives.
  function pair(c, words, a, b, t, p, y, go, o = {}) { const off = b.length ? t - at0(words.filter((w) => w.second)) + 0.12 : -1; if (off < 0.9) a.forEach((q, i) => { const u = Math.max(0, off - i * 0.012) * 1.7, m = go(u, i); pen(c, q.s, q.x + 0.01 * Math.sin(t + i * 1.7) + m[0], q.y + y + 0.014 * Math.sin(t * 1.2 + i * 2) + m[1], q.size, t - q.w.start + EARLY, { turn: 0.02 * Math.sin(t * 0.9 + i) + m[2], alpha: clamp(1 - u * 3), ...o, ...slowly(q.w), plain: p }); }); hold(c, b, t, { y, p, ...o }); }
  // No idea what to do: weather in the long grass, and the words lean with it.
  const wind = view((e, words) => { const [one, two] = seconds(words), a = lay(one, e, 2, 3, { most: 0.6 }), b = two.length ? lay(two, e, 2, 3, { most: 0.7 }) : []; return (t, age, u) => ["meadow", { hour: between(HOUR.storm, HOUR.gold, 0.15 + 0.6 * u), sun: [e.tall ? 0.55 : 1.4, 0.1, 0.09, 0.45 + 0.5 * u], hz: -0.25, cover: 0.85 - 0.3 * u, A: [1.2, 1.5, 0.5, 0], cam: [age * 0.12, 0], time: t * 1.5, write: (c, _, p) => pair(c, words, a, b, t, p, e.tall ? -0.85 : -0.3, (v, i) => [v * v * 5 + v * 0.5, -v * v * (1.2 + (i % 3) * 0.7), v * (1.5 + (i % 2))], { depth: MIDDLE }) }]; });

  // Hard to breathe: a long way down, and coming up the whole time.
  const below = view((e, words) => { const [one, two] = seconds(words), a = lay(one, e, 2, 3, { most: 0.62 }), b = two.length ? lay(two, e, 2, 3, { most: 0.62 }) : [], roll = dice(5), air = Array.from({ length: 46 }, () => [(roll() * 2 - 1) * e.ex, roll(), 0.006 + 0.02 * roll() ** 3, roll() * 6, 0.35 + roll() * 0.5]); return (t, age, u) => ["deep", { hour: HOUR.noon, A: [0.05 + 0.72 * ease(u * 1.02) ** 1.2, 0, 0, 0], over: 0.4 * ease((u - 0.94) / 0.06), write: (c, _, p) => pair(c, words, a, b, t, p, 0.02, (v) => [0, v * v * 2.4 + v * 0.3, v * 0.1], { drift: 2 }), lights: (c) => { for (const [x, y, s, f, v] of air) { const py = e.ey * (1.1 - ((y * 2.2 + (t * v) / e.ey) % 2.2)), px = x + 0.03 * Math.sin(t * 2.4 + f); c.strokeStyle = "rgba(214,248,246,0.6)"; c.lineWidth = s * 0.22; c.beginPath(); c.arc(px, py, s, 0, TAU); c.stroke(); c.fillStyle = "rgba(255,255,255,0.75)"; c.beginPath(); c.arc(px - s * 0.35, py - s * 0.35, s * 0.2, 0, TAU); c.fill(); } } }]; });

  // Nothing right, a loser: said standing in a field of flowers in the best light of the day.
  const garden = view((e, words) => { const [one, two] = seconds(words), a = lay(one, e, 2, 3, { most: 0.62 }), b = two.length ? lay(two, e, 2, 3, { most: 0.74 }) : []; return (t, age, u) => ["meadow", { hour: between(HOUR.noon, HOUR.gold, ease(u * 1.3)), sun: [e.tall ? 0.55 : 1.42, 0.5 - 0.34 * u, 0.09, 1], hz: -0.18, cover: 0.55, A: [1.05, 0.5, 0.35 + 0.65 * ease(u * 2), 0], cam: [age * 0.07, 0], write: (c, _, p) => pair(c, words, a, b, t, p, e.tall ? -0.8 : -0.26, (v, i) => [v * 0.25 * ((i % 3) - 1), v * v * 3.2, v * ((i % 2) - 0.5) * 1.6], { depth: NEAR }) }]; });

  // Here: one small light on the edge of all that.
  const speck = view((e, words) => { const last = words[words.length - 1], b = lay(words, e, 1, 2, { most: 0.3, face: PEN, high: 0.6 }); b.forEach((q) => (q.o = { face: PEN, fat: 0.02 })); return (t, age, u) => { const v = last ? land((t - last.start) / 0.35) : 0, x = 0.02, y = e.ey * 0.36 + 0.012; return ["orbit", { hour: HOUR.night, night: 1, sun: [-0.75, -e.ey * 0.36 - 0.1 + 0.05 * u, 0.045, 0.7], cover: 0, zoom: 0.92 + 0.14 * u, write: (c, _, p) => hold(c, b, t, { y: e.tall ? -0.35 : -0.28, p }), lights: (c) => { if (!last || t < last.start) return; c.globalCompositeOperation = "lighter"; const k = 1 + 0.7 * Math.exp(-(t - last.start) * 4) + 0.06 * Math.sin(t * 3); glow(c, x, y, 0.75 * v * k, "#ffb765", 0.75 * v); glow(c, x, y, 0.2 * k, "#ffe2ac", v); glow(c, x, y, 0.07 * k, "#ffffff", v); } }]; }; });

  // Songs somebody will hear: every word is a drop, and it keeps travelling.
  const drops = view((e, words) => { const b = lay(words, e, 3, 4, { most: 0.5, high: e.tall ? 2.4 : 1.45 }); return (t, age, u) => ["pond", { hour: between(HOUR.noon, HOUR.gold, 0.5 * u), sun: [0.6, 0.5, 0.07, 0.8], cover: 0.36, cam: [age * 0.4, 0], drops: b.filter((q) => t > q.w.start - 0.03).map((q) => { const v = t - q.w.start + 0.05; return [q.x, -q.y, v, Math.exp(-v * 0.9)]; }), write: (c, _, p) => hold(c, b, t, { p, drift: 1.6 }) }]; });

  // Falling short: always one step under the top, and look how high that is.
  const climb = view((e, words) => {
    const rows = rowsOf(words, e.tall ? 5 : 4), gap = e.tall ? 0.44 : 0.4, b = rows.map((r, i) => block([r], e.ex * (e.tall ? 1.6 : 1.05), { most: 0.4 }).map((q) => ({ ...q, row: i })));
    return (t, age, u) => { let up = 0; rows.forEach((r, i) => { if (i) up += ease((t - r[0].start + 0.12) / 0.3); }); const v = rows.length > 1 ? up / (rows.length - 1) : 1; return ["land", { hour: HOUR.noon, sun: [0.55, 0.45 + 0.15 * v, 0.07, 1], hz: lerp(-0.35, -1.15, v), cover: 0.6, A: [0.75, 0.9, 1, 1], B: [e.tall ? 0 : 0.35, lerp(1.9, 1.55, v) + (e.tall ? 0.35 : 0), e.tall ? 1.7 : 1.5], cam: [0, 0], zoom: 1.04 - 0.05 * u, write: (c, _, p) => b.forEach((r, i) => { const below = up - i; hold(c, r, t, { x: (e.tall ? 0 : -0.62) + (i % 2 ? 0.1 : -0.1), y: 0.05 + below * gap, p, depth: NEAR, alpha: clamp(1.9 - below * 0.55) }); }) }]; };
  });

  // Gifted: the words are stars, and it turns out they join up.
  const joined = view((e, words) => {
    const per = e.tall ? 3 : 6, rows = Math.ceil(words.length / per), roll = dice(19), spot = words.map((w, i) => { const r = Math.floor(i / per), n = Math.min(per, words.length - r * per), k = i % per, x = e.ex * (e.tall ? 0.66 : 0.8) * (n > 1 ? (k / (n - 1)) * 2 - 1 : 0), y = ((r + 0.5) / rows - 0.5) * (e.tall ? 2.5 : 1.05) + (roll() - 0.5) * 0.2; return [x, y - (e.tall ? 0.8 : 0.32)]; });
    return (t, age, u) => ["land", { hour: HOUR.night, night: 1, sun: [0.3, -0.5, 0.05, 0.4], hz: -0.78, cover: 0.1, A: [0.45, 0.8, 0.3, 1], cam: [age * 0.05, 0], zoom: 1.06 - 0.07 * u,
      write: (c, _, p) => words.forEach((w, i) => { const s = spell(w), size = Math.min(e.tall ? 0.3 : 0.27, (e.ex * 1.55) / per / wide(s)); pen(c, s, spot[i][0] + 0.008 * Math.sin(t + i * 2), spot[i][1] + 0.15 + 0.01 * Math.sin(t * 1.2 + i), size, t - w.start + EARLY, { depth: FAR, ...slowly(w), plain: p }); }),
      lights: (c) => { c.globalCompositeOperation = "lighter"; c.lineWidth = 0.006; c.lineCap = "round"; words.forEach((w, i) => { const v = t - w.start + 0.05; if (v < 0) return; const [x, y] = spot[i], k = 1 + 0.9 * Math.exp(-v * 5); if (i) { const [a, b] = spot[i - 1], d = land(v / 0.25); c.strokeStyle = "rgba(255,238,200,0.55)"; c.beginPath(); c.moveTo(a, b); c.lineTo(lerp(a, x, d), lerp(b, y, d)); c.stroke(); } glow(c, x, y, 0.13 * k, "#ffe6b0", 0.75); glow(c, x, y, 0.035 * k, "#ffffff", 1); c.strokeStyle = "rgba(255,246,222,0.8)"; const s = 0.07 * k * (0.9 + 0.1 * Math.sin(t * 5 + i)); c.beginPath(); c.moveTo(x - s, y); c.lineTo(x + s, y); c.moveTo(x, y - s); c.lineTo(x, y + s); c.stroke(); }); } }];
  });

  // The worst line in the song gets the sun coming out.
  const clearing = view((e, words) => { const b = lay(words, e, 3, 4, { most: 0.4, high: e.tall ? 1.7 : 0.86 }); return (t, age, u) => { const v = ease(u * 1.15); return ["land", { hour: between(HOUR.storm, HOUR.gold, v), sun: [e.tall ? -0.45 : -1.3, 0.12, 0.1, 0.25 + 0.85 * v], hz: -0.34, water: 1.45 - 0.33 * v, cover: 1 - 0.42 * v, time: t + age * 3, A: [0.6, 1, 0.2, 1], cam: [age * 0.06, 0], zoom: 1.03 - 0.04 * u, write: (c, _, p) => hold(c, b, t, { y: e.tall ? -0.85 : -0.44, p }) }]; }; });

  // Space: they asked, so here is all of it.
  const space = view((e, words) => {
    const cut = words.findIndex((w) => w.after), mine = cut < 0 ? words : words.slice(0, cut), rest = cut < 0 ? [] : words.slice(cut), last = mine[mine.length - 1], b = lay(mine.slice(0, -1), e, 3, 4, { most: 0.36, high: e.tall ? 1.5 : 0.95 }), tail = rest.length ? block([rest], e.ex, { most: 0.2, face: PEN }) : [], big = last ? [...spell(last)] : [];
    return (t, age, u) => { const v = last ? t - last.start + EARLY : -1, off = clamp(1 - Math.max(0, v) * 9); return ["orbit", { hour: HOUR.night, night: 1, sun: [0.15 + 0.2 * u, -e.ey * 0.36 - 0.12 + 0.2 * u, 0.05, 0.6 + 0.4 * u], cover: 0, zoom: 0.86 + 0.24 * u + 0.12 * land(v / 0.6), write: (c, _, p) => { hold(c, b, t, { y: e.tall ? -0.6 : -0.32, p, alpha: v > 0 ? off : 1, depth: FAR }); hold(c, tail, t, { y: e.tall ? -0.08 : 0.08, p, face: PEN, fat: 0.02, depth: FAR }); if (v > 0) big.forEach((ch, i) => { const k = big.length > 1 ? i / (big.length - 1) - 0.5 : 0; pen(c, ch, k * e.ex * lerp(0.9, 1.62, land(v / 1.2)), (e.tall ? -0.6 : -0.3) + 0.03 * Math.sin(t * 1.1 + i * 1.4), e.tall ? 0.5 : 0.72, v - i * 0.03, { turn: 0.09 * Math.sin(t * 0.6 + i * 2), run: 0.05, plain: p, depth: FAR }); }); } }]; };
  });

  // Nothing to say: fog, small writing, and each word gone almost as soon as it's there.
  const fog = view((e, words) => { const b = lay(words, e, 3, 5, { most: 0.44, face: PEN, high: e.tall ? 2.2 : 1.2 }); return (t, age, u) => ["heights", { hour: between(HOUR.storm, HOUR.dawn, 0.35 + 0.65 * u), sun: [e.tall ? 0.45 : 1.1, -0.3 + 0.35 * u, 0.1, 0.35 + 0.6 * u], hz: -0.35, cover: 0.55, A: [0.75, 1.6, 3, 0], cam: [3 + age * 0.22, 0], zoom: 1.05 - 0.06 * u, write: (c, _, p) => b.forEach((q, i) => { const v = t - q.w.start; pen(c, q.s, q.x + 0.03 * v, q.y + (e.tall ? -0.8 : -0.32) - 0.02 * v, q.size, v + EARLY, { face: PEN, fat: 0.025, run: 0.2, ...slowly(q.w, 0.2), pop: 0.15, alpha: 1 - 0.62 * ease((v - 0.9) / 1.4), depth: FAR, turn: 0.02 * Math.sin(t + i), plain: p }); }) }]; });

  // The mistakes get lit and let go of, one lantern to a word, and more join in.
  const lanterns = view((e, words, { len }) => {
    const b = lay(words, e, 3, 4, { most: 0.36, high: e.tall ? 1.6 : 0.82 }), roll = dice(63), first = at0(words), more = Array.from({ length: 64 }, (_, i) => ({ at: first + 0.5 + (i / 64) * Math.max(3, len * 0.75), x: (roll() * 2 - 1) * e.ex * 1.05, s: 0.014 + 0.045 * roll() ** 2, f: roll() * 9, v: 0.12 + roll() * 0.12 })).sort((p, q) => p.s - q.s);
    return (t, age, u) => { const gone = ease((t - end0(words) - 1.4) / 1.6); return ["land", { hour: between(HOUR.dusk, HOUR.dark, 0.7 * u), night: 0.15 + 0.55 * u, sun: [-0.35, -0.12 - 0.14 * u, 0.1, 0.9 - 0.4 * u], hz: e.tall ? -0.5 : -0.4, water: 1.12, cover: 0.35, A: [0.4, 0.8, 0, 1], cam: [age * 0.04, 0], zoom: 1.06 - 0.08 * u, write: (c, _, p) => { if (gone < 1) hold(c, b, t, { y: (e.tall ? -0.85 : -0.46) - gone * 0.5, p, depth: FAR, alpha: 1 - gone }); },
      lights: (c) => { const line = e.tall ? 0.5 : 0.4; for (const q of more) { const v = t - q.at; if (v < 0) continue; const y = line - 0.02 - v * q.v - v * v * 0.006; if (y < -e.ey - 0.2) continue; lantern(c, q.x + 0.05 * Math.sin(t * 0.4 + q.f) + v * 0.012, y, q.s, t, clamp(v * 2.5), q.f); } words.forEach((w, i) => { const v = t - w.start; if (v < 0) return; const s = 0.085 + 0.03 * ((i * 7) % 3), x = e.ex * (((i * 0.382) % 1) * 1.7 - 0.85), y = line - v * (0.2 + 0.03 * (i % 4)) - v * v * 0.012; if (y > -e.ey - 0.4) lantern(c, x + 0.06 * Math.sin(t * 0.5 + i), y, s, t, clamp(v * 4), i * 1.7); }); } }]; };
  });

  /* ---------- The film ---------- */

  const PLOT = [
    [/under control/, "lake", DAY], [/loved?,? (and )?everything|that i own/, "range", DAY], [/miss my home|think about it/, "home", NIGHT], [/hit my phone|every ?day/, "days", DAY], [/wish (that )?i was|gifted/, "joined", NIGHT], [/i wish/, "wish", NIGHT], [/in love/, "love", DAY],
    [/what to do/, "wind", DAY], [/\bfool\b/, "wind", DAY], [/to breathe/, "below", DAY], [/all in my body/, "below", DAY], [/nothing right/, "garden", DAY], [/\bloser\b/, "garden", DAY], [/you knew|was i here|i was here/, "speck", NIGHT], [/these songs/, "drops", DAY], [/good at anything|fall short/, "climb", DAY],
    [/like i'?m a waste|depressed/, "clearing", DAY], [/was space|my mental/, "space", NIGHT], [/talk to me|to say/, "fog", DAY], [/lighter|mistakes/, "lanterns", NIGHT],
  ];
  const REST = ["lake", "love", "range", "drops", "clearing", "joined"], TWO = ["wind", "below", "garden"], WAYS = { lake: DAY, love: DAY, range: DAY, drops: DAY, clearing: DAY, joined: NIGHT };
  // The app cuts long lines in two. A view needs them whole.
  const whole = (lines) => lines.reduce((o, l) => { const p = o[o.length - 1]; if (p && l.line !== undefined && p.line === l.line) Object.assign(p, { words: [...p.words, ...l.words], text: `${p.text} ${l.text}`, end: l.end }); else o.push({ ...l }); return o; }, []);
  function script({ lines, duration }) {
    const shots = [], sung = whole(lines.filter((l) => l.words.length)), count = {}; let spare = 0, last = null;
    for (const l of sung) {
      const found = PLOT.find(([re]) => re.test(l.text.toLowerCase().replace(/’/g, "'"))), name = found ? found[1] : REST[spare++ % REST.length], words = l.words.map((w) => ({ ...w, act: undefined }));
      if (last && last.scene === name && TWO.includes(name) && !last.two && words[0].start - last.from < 7) { last.two = true; last.words.push(...words.map((w) => ({ ...w, second: true }))); continue; }
      // "Space" is sung right up against the next line, so that line's first word lets it stay up a little longer.
      if (last && last.scene === "space" && words.length > 2 && words[1].start - words[0].start > 0.5) last.words.push({ ...words.shift(), after: true });
      const k = (count[name] = (count[name] ?? -1) + 1); const from = Math.max(0, words[0].start - 0.1); last = { from: last && from <= last.from ? last.from + 0.05 : from, scene: name, way: found ? found[2] : WAYS[name], words, label: l.label, chorus: l.chorus, wipe: "cut", k }; shots.push(last);
    }
    const quiet = (from, until, ks) => ks.map((k, i) => ({ from: from + ((until - from) * i) / ks.length, scene: "open", way: k ? DAY : NIGHT, words: [], label: "", wipe: "cut", k }));
    const lead = shots.length ? shots[0].from : duration, front = lead > 1.5 ? quiet(0, lead, lead > 12 ? [0, 1, 2, 3] : lead > 6 ? [0, 3] : [0]) : [];
    // The lanterns get a few seconds to themselves before the morning comes.
    const end = shots[shots.length - 1], sang = end ? end.words[end.words.length - 1].end : duration, spareTime = duration - sang, back = end && spareTime > 4 ? quiet(sang + Math.min(4, spareTime * 0.25), duration, spareTime > 13 ? [4, 5, 6] : [6]) : [];
    const all = [...front, ...shots, ...back]; all.forEach((s, i) => (s.until = all[i + 1] ? all[i + 1].from : duration)); return all;
  }

  return {
    id: "here", name: "it's like i'm not even here",
    match: (title, artists) => /^it['’]?s like i['’]?m not even here\b/i.test(title) && artists.some((a) => /^mthu$/i.test(a)),
    casts: [{ loud: ["covered-by-your-grace"], voice: "covered-by-your-grace", odd: "reenie-beanie" }], needs: ["covered-by-your-grace", "reenie-beanie"], hits: ["slam"], knock: 0, shout: 0, gusto: 0, grit: -1 /* no specks: 0 would mean the usual amount */, ways: [DAY, NIGHT, PAPER], wipes: ["cut"], odds: {}, titles: ["open"],
    photos: [], lenses: ["land", "heights", "meadow", "deep", "pond", "orbit"], inks: INKS, scenes: { open, lake, range, home, days, wish, love, wind, below, garden, speck, drops, climb, joined, clearing, space, fog, lanterns }, script,
  };
});
