// The Hopeful vibe. Whatever the genre, the song moves outdoors: its words stand on ridges, in clouds and in long grass
// while a day goes by, and choruses are when the sun comes up. The genre keeps its lettering, its pace and how its words
// land, and the cover tints the sky. The views themselves are worked out in outdoors.js.
"use strict";
Show.dress((kit) => {
  const { clamp, lerp, dice, setType, fit, draw, gather, joltAt, TAU } = kit;
  const { rgb, ease, land, mix, HOUR, between, view, FAR, MIDDLE, NEAR, rowsOf, glow, at0, end0, star, birds, lantern } = Outdoors(kit);

  /* ---------- The day ---------- */

  // How high the sun is, and how many stars there are.
  const SUN = { night: -0.5, dark: -0.22, dawn: 0.06, gold: 0.34, noon: 0.72, pink: 0.2, dusk: -0.02, storm: 0.4 }, STARS = { night: 1, dark: 0.7, dusk: 0.15 };
  const brightness = (c) => 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2] + 0.001;
  // As light as it was, but leaning towards one of the cover's colours.
  const lean = (c, hex, k) => { const h = rgb(hex), f = brightness(c) / brightness(h); return mix(c, h.map((v) => clamp(v * f)), k); };
  /** The sky over a shot, `u` of the way through it. -> { hour, night, up } */
  function sky({ sky: s = { from: "dawn", to: "gold", a: 0, b: 1 } }, { way }, u) {
    const k = lerp(s.a, s.b, clamp(u)), h = between(HOUR[s.from], HOUR[s.to], k), [top, mid, low, light, haze, shade, ink] = h;
    return { hour: [lean(top, way.a, 0.18), lean(mid, way.a, 0.24), lean(low, way.b, 0.12), lean(light, way.a, 0.08), lean(haze, way.a, 0.14), lean(shade, way.a, 0.16), ink], night: lerp(STARS[s.from] || 0, STARS[s.to] || 0, k), up: lerp(SUN[s.from], SUN[s.to], k) };
  }
  // Letters with the sun behind them, if there's enough of it.
  const backlit = (s) => { const dim = clamp((0.62 - brightness(s.hour[2])) / 0.1); return Object.assign([...s.hour.slice(0, 6), dim > 0.5 ? s.hour[6] : mix(s.hour[5], [0.05, 0.02, 0.06], 0.6)], { dim: dim > 0.5 }); };
  // Strong when it's low and golden, and not so strong at noon that the clouds burn out.
  const power = (s) => clamp(0.6 + s.up * 1.4) * (1 - 0.42 * clamp((s.up - 0.34) / 0.38));
  // White words over white clouds: in full daylight the picture is taken a little darker.
  const stop = (s) => -0.1 * clamp((s.up - 0.12) / 0.3);
  // Cuts open a touch too bright, like an old camera, and the first line of a chorus a lot more than a touch.
  const opening = (shot, env, len) => (env.mood.soft ? 0 : shot.drop ? 0.95 : 0.3 * clamp(len / 1.8));

  /* ---------- Lettering ---------- */

  // Hairlines and stripes vanish against a bright sky: thin letters get a heavier pen, and striped ones sit this out.
  const THIN = { beanie: 5, "reenie-beanie": 5, italiana: 6, elite: 2.5, garamond: 4, jost: 2.5, bodoni: 3, playfair: 1.5 }, STRIPED = new Set(["monoton", "neon"]);
  const faceOf = ({ cast, lean }) => [cast.loud[lean], ...cast.loud, cast.voice, "any"].find((f) => !STRIPED.has(f));
  // Rows in the genre's own type, as wide as each other where they can be, centred on 0,0.
  function poster(env, words, { wide, high, most = 0.6, rows = 3, lead = 1.15, sets } = {}) {
    const face = faceOf(env), shout = env.shout ??= env.roll() < env.mood.shout, types = (sets || rowsOf(words, rows)).map((r) => setType(r, face, shout));
    // A word or two alone on a tall screen can stand far taller than a line of a verse.
    if (env.H > env.W * 1.2 && types.length < 3) most *= types.length === 1 ? 2.4 : 1.5;
    const give = env.H > env.W * 1.2 && types.length < 3 ? 2.6 : 1.15;
    let f = types.map((y) => fit(y, wide, most, give)); const total = f.reduce((a, q) => a + q.h * lead, 0);
    if (total > high) f = types.map((y, i) => fit(y, wide, (f[i].h * high) / total));
    const full = f.reduce((a, q) => a + q.h * lead, 0); let y = -full / 2;
    const out = types.map((type, i) => { y += (f[i].h * lead) / 2; const q = { type, f: f[i], x: 0, y, fat: THIN[face], enter: type.words.every((w) => w.tuck) ? "rise" : env.roll.pick(env.mood.hits), /* a small word on its own row comes in quietly, clear of its neighbours */ tip: env.roll() * TAU }; y += (f[i].h * lead) / 2; return q; });
    return Object.assign(out, { high: full });
  }
  // One row, never quite still. `p` means there's no graphics card, so there's nothing to stand behind.
  function put(c, q, t, { x = 0, y = 0, depth = MIDDLE, alpha = 1, size = 1, turn = 0, p, drift = 1 } = {}) {
    if (alpha <= 0.01 || t < q.type.start - 0.4) return;
    c.save(); c.globalAlpha = alpha; c.translate(q.x + x + 0.008 * drift * Math.sin(t * 0.8 + q.tip), q.y + y + 0.011 * drift * Math.sin(t * 1.1 + q.tip * 2)); c.rotate(turn + 0.008 * drift * Math.sin(t * 0.7 + q.tip * 3)); c.scale(size, size);
    c.fillStyle = p ? "#fff" : depth; draw(c, q.f.cut, q.f.w, q.f.h, t, q.enter); if (q.fat) { c.strokeStyle = c.fillStyle; draw(c, q.f.cut, q.f.w, q.f.h, t, q.enter, { stroke: q.fat }); } c.restore();
  }
  const all = (c, rows, t, o) => rows.forEach((q) => put(c, q, t, o));
  const between2 = (a, b, k) => { const v = [0, 0, 0]; v[a] += 1 - k; v[b] += k; return `rgb(${v.map((n) => Math.round(255 * n))})`; };
  const span = (e, k = 1) => e.ex * (e.tall ? 1.74 : 1.42) * k;

  /* ---------- Views ---------- */

  // On the horizon, with the sun coming up behind and everything doubled in the water.
  const sunrise = view((e, words, { shot, len, env }) => {
    const b = poster(env, words, { wide: span(e, e.tall ? 1 : 1.04), high: e.tall ? 1.6 : 0.96, rows: e.tall ? 4 : 2, most: e.tall ? 0.6 : 0.72 }), hz = e.tall ? -0.3 : -0.42, side = env.roll.pick([-0.14, 0.1, 0.2]) * e.ex, lit = backlit(sky(shot, env, 0.5));
    return (t, age, u) => { const s = sky(shot, env, u), v = ease((age + 0.5) / Math.max(2.2, len)); s.hour[6] = lit[6]; return ["land", { hour: s.hour, night: s.night, open: opening(shot, env, len), sun: [side, hz + 0.12 + (0.3 + 0.35 * Math.max(0, s.up)) * v, 0.4, lit.dim ? 0.34 : 0.85 + 0.2 * v], hz, water: 1.12, cover: 0.42, A: [0.2, 0.8, 0.4, 0.8], cam: [age * 0.06, 0], zoom: 1.08 - 0.08 * u, write: (c, _, p) => all(c, b, t, { y: -hz - 0.05 - b.high / 2, p, depth: NEAR }) }]; };
  });

  // Each part of the line on a nearer ridge than the last.
  const ridges = view((e, words, { shot, len, env }) => {
    const sets = rowsOf(words, words.length > 4 ? 3 : 2), n = sets.length, b = poster(env, words, { sets, wide: span(e, 0.98), high: 9, most: e.tall ? 0.52 : n > 2 ? 0.42 : 0.56 }), at = e.tall ? (n > 2 ? [-1.22, -0.5, 0.2] : [-1, 0]) : n > 2 ? [-0.7, -0.24, 0.24] : [-0.52, 0.12];
    return (t, age, u) => { const s = sky(shot, env, u); return ["land", { hour: s.hour, night: s.night, open: opening(shot, env, len), sun: [e.tall ? -0.55 : -1.35, 0.1 + 0.4 * s.up, 0.1, power(s)], hz: e.tall ? -1.15 : -0.72, cover: 0.45, A: [1.02, 1, 0.8, 1], cam: [age * 0.16 + 0.1 * ease(age), 0.22 * u], zoom: 1.08 - 0.1 * u, write: (c, _, p) => b.forEach((q, i) => put(c, { ...q, y: at[i] }, t, { p, depth: [FAR, n > 2 ? MIDDLE : NEAR, NEAR][i] })) }]; };
  });

  // Above the clouds.
  const cloudsea = view((e, words, { shot, len, env }) => {
    const b = poster(env, words, { wide: span(e), high: e.tall ? 1.9 : 1.02, rows: e.tall ? 4 : 2, most: 0.62 }), side = env.roll.pick([-1, 1]), far = env.roll() * 9;
    return (t, age, u) => { const s = sky(shot, env, u); return ["heights", { over: stop(s), hour: s.hour, night: s.night, open: opening(shot, env, len), sun: [side * (e.tall ? 0.5 : 0.95), -0.18 + 0.5 * s.up + 0.1 * u, 0.15, power(s)], hz: e.tall ? -0.6 : -0.52, cover: 0.32, A: [1, 0.6, 5, 0], cam: [far + side * age * 0.35, 0.45 * u], zoom: 1.1 - 0.1 * u, write: (c, _, p) => all(c, b, t, { y: e.tall ? -0.75 : -0.27, p }) }]; };
  });

  // Straight on through them: every word comes up out of the cloud ahead and goes by.
  const onward = view((e, words, { shot, len, env }) => {
    const b = gather(words, 9, 0.24).map((g) => poster(env, g, { sets: [g], wide: span(e, e.tall ? 0.95 : 0.98), high: 9, most: 0.8 })[0]), far = env.roll() * 9, turns = b.map(() => (env.roll() - 0.5) * 0.12);
    b.forEach((q, i) => { q.x = (i % 2 ? 0.06 : -0.06) * e.ex; q.y = e.tall ? -0.42 : -0.22; });
    return (t, age, u) => {
      const s = sky(shot, env, u); let gone = 0; b.forEach((q) => { gone += ease((t - q.type.start + 0.1) / 0.45); });
      return ["heights", { over: stop(s), hour: s.hour, night: s.night, open: opening(shot, env, len), sun: [0.1 * e.ex, 0.02 + 0.5 * Math.max(0, s.up), 0.16, power(s)], hz: e.tall ? -0.45 : -0.36, cover: 0.4, A: [1.05, 0.6, 6, 0], cam: [far + age * 0.12, 0.42 * gone + 0.25 * age], zoom: 1.12 - 0.05 * u - 0.012 * gone,
        write: (c, _, p) => b.forEach((q, i) => {
          const v = t - q.type.start, next = b[i + 1], w = next ? Math.max(0, t - next.type.start + 0.1) : 0; if (v < -0.25 || w > 0.6) return;
          const near = land((v + 0.12) / 0.34), size = (0.45 + 0.55 * near + 0.07 * Math.max(0, v)) * Math.exp(w * 3.1);
          put(c, q, t, { p, size, turn: turns[i] * (0.4 + w * 2.5), alpha: clamp((v + 0.14) / 0.1) * clamp(1 - w * 2.1), depth: w ? between2(1, 2, clamp(w * 5)) : between2(0, 1, near) });
        }) }];
    };
  });

  // The words are planted along the way, and we travel past them.
  const journey = view((e, words, { shot, len, env }) => {
    // A phone is tall, so each stop along the way is a few rows instead of one.
    const stops = gather(words, e.tall ? 4 : 9, e.tall ? 0.7 : 0.24).map((g) => poster(env, g, e.tall ? { wide: span(e, 0.92), high: 1.72, rows: 3, most: 0.62 } : { sets: [g], wide: span(e, 0.86), high: 9, most: 0.66 })); let x = 0;
    const wideOf = (p) => Math.max(...p.map((q) => q.f.w)), b = stops.map((p, i) => { if (i) x += (wideOf(stops[i - 1]) + wideOf(p)) / 2 + (e.tall ? 0.3 : 0.16); const from = p[0].type.start, to = stops[i + 1] ? stops[i + 1][0].type.start : from + 1; return { rows: p, type: p[0].type, w: wideOf(p), at: x, lead: 0.1 * ((from + to) / 2 - shot.from), /* it drifts past the middle of the screen halfway through its time there */ y: e.tall ? -0.22 : 0.05 * (i % 2 ? 1 : -1) }; }); const far = env.roll() * 9;
    return (t, age, u) => {
      const s = sky(shot, env, u); let along = -b[0].lead; b.forEach((q, i) => { if (i) along += (q.at - q.lead - b[i - 1].at + b[i - 1].lead) * ease((t - q.type.start + 0.15) / 0.36); }); along += 0.1 * age;
      return ["land", { hour: s.hour, night: s.night, open: opening(shot, env, len), sun: [0.3 * e.ex, 0.12 + 0.55 * s.up, 0.12, power(s)], hz: e.tall ? -0.85 : -0.62, cover: 0.5, A: [0.8, 0.9, 0.7, 1], cam: [far + along / 1.6, 0.04 * Math.sin(age * 1.1)], zoom: 1.05 - 0.04 * u, write: (c, _, p) => b.forEach((q) => { const px = q.at - along; if (Math.abs(px) < e.ex * 2.4) all(c, q.rows, t, { x: px, y: (e.tall ? 0 : -0.06) + q.y, p, depth: NEAR }); }) }];
    };
  });

  // Up: each part of the line is a step higher, and at the top there's a view.
  const summit = view((e, words, { shot, len, env }) => {
    const sets = rowsOf(words, e.tall ? 5 : 4), gap = e.tall ? 0.56 : 0.46, b = poster(env, words, { sets, wide: e.ex * (e.tall ? 1.78 : 1.08), high: 99, most: e.tall ? 0.5 : 0.4 }); b.forEach((q) => { q.y = 0; });
    return (t, age, u) => { let up = 0; b.forEach((q, i) => { if (i) up += ease((t - q.type.start + 0.14) / 0.36); }); const v = b.length > 1 ? up / (b.length - 1) : ease(u), s = sky(shot, env, u); return ["land", { hour: s.hour, night: s.night, open: opening(shot, env, len), sun: [e.tall ? 0.5 : 0.9, 0.15 + 0.5 * v, 0.09, clamp(0.55 + 0.5 * v)], hz: e.tall ? lerp(-0.85, -1.5, v) : lerp(-0.35, -1.15, v), cover: 0.55, A: [0.75, 0.9, 1, 1], B: [e.tall ? 0 : 0.4, e.tall ? lerp(2.7, 2.2, v) : lerp(1.9, 1.5, v), e.tall ? 1.9 : 1.7], cam: [0.05 * age, 0], zoom: 1.05 - 0.07 * u, write: (c, _, p) => b.forEach((q, i) => { const under = up - i; put(c, q, t, { x: (e.tall ? 0 : -0.62) + (i % 2 ? 0.09 : -0.09), y: (e.tall ? -0.16 : 0.02) + under * gap, p, depth: NEAR, alpha: clamp(1.7 - under * 0.55) }); }) }]; };
  });

  // Long grass, the light behind it.
  const field = view((e, words, { shot, len, env }) => {
    const b = poster(env, words, { wide: span(e), high: e.tall ? 1.8 : 0.98, rows: e.tall ? 4 : 2, most: 0.62 }), side = env.roll.pick([-1, 1]);
    return (t, age, u) => { const s = sky(shot, env, u); return ["meadow", { hour: s.hour, night: s.night, open: opening(shot, env, len), sun: [side * (e.tall ? 0.55 : 1.35), 0.12 + 0.5 * s.up, 0.1, power(s)], hz: e.tall ? -0.4 : -0.2, cover: 0.52, A: [1.05, 0.7 + 0.5 * (env.force - 0.7), 0.9, 0], cam: [side * age * 0.1, 0], zoom: 1.06 - 0.06 * u, write: (c, _, p) => all(c, b, t, { y: e.tall ? -0.62 : -0.2, p, depth: NEAR }) }]; };
  });

  // Looking down at the sea as it comes in, the words in its foam.
  const shore = view((e, words, { shot, len, env }) => {
    const b = poster(env, words, { wide: span(e, e.tall ? 0.95 : 1.04), high: e.tall ? 2.6 : 1.3, rows: e.tall ? 4 : 3, most: 0.72 }), x0 = env.roll() * 7, y0 = env.roll() * 7;
    return (t, age, u) => { const s = sky(shot, env, u); return ["shore", { hour: s.hour, open: opening(shot, env, len), hz: e.tall ? -1.45 : -0.62, cover: 0.7, sun: [0, 0, 0, 1], A: [0.16 + 0.2 * Math.sin(age * 0.9 - 0.6), 0.9, 0, 0], cam: [x0 + age * 0.05, y0 + age * 0.03], zoom: 1 + 0.07 * u, write: (c, _, p) => all(c, b, t, { y: e.tall ? -0.2 : -0.1, p, drift: 1.8 }) }]; };
  });

  // Still water, and every word is a drop that keeps travelling.
  const ripples = view((e, words, { shot, len, env }) => {
    const b = poster(env, words, { wide: span(e, 0.95), high: e.tall ? 3 : 1.4, rows: e.tall ? 5 : 3, most: e.tall ? 0.8 : 0.62 }), spots = b.flatMap((q) => q.type.words.map((w, i, l) => [((i + 0.5) / l.length - 0.5) * q.f.w, -q.y, w.start]));
    return (t, age, u) => { const s = sky(shot, env, u); return ["pond", { A: [1, 1, 0, 1], hour: s.hour, night: s.night, open: opening(shot, env, len), sun: [0.6, 0.5, 0.07, 0.8], cover: 0.36, cam: [age * 0.4, 0], drops: spots.filter((d) => t > d[2] - 0.03).map(([x, y, at]) => { const v = t - at + 0.05; return [x, y, v, Math.exp(-v * 0.9)]; }), write: (c, _, p) => all(c, b, t, { p, drift: 1.6 }) }]; };
  });

  // Coming up for air, right before everything opens.
  const surface = view((e, words, { len, env, shot }) => {
    const b = poster(env, words, { wide: span(e), high: e.tall ? 2.2 : 1.2, rows: e.tall ? 4 : 2, most: 0.66 }), roll = dice(5), air = Array.from({ length: 46 }, () => [(roll() * 2 - 1) * e.ex, roll(), 0.006 + 0.02 * roll() ** 3, roll() * 6, 0.35 + roll() * 0.5]);
    return (t, age, u) => ["deep", { hour: HOUR.noon, open: 0, A: [0.05 + 0.75 * ease(u * 1.02) ** 1.2, 0, 0, 0], over: (shot.next && shot.next.drop ? 0.7 : 0.25) * ease((u - 0.93) / 0.07), write: (c, _, p) => all(c, b, t, { y: 0.2 - 0.12 * u, p, drift: 2.4 }),
      lights: (c) => { for (const [x, y, s, f, v] of air) { const py = e.ey * (1.1 - ((y * 2.2 + (t * v) / e.ey) % 2.2)), px = x + 0.03 * Math.sin(t * 2.4 + f); c.strokeStyle = "rgba(214,248,246,0.6)"; c.lineWidth = s * 0.22; c.beginPath(); c.arc(px, py, s, 0, TAU); c.stroke(); } } }];
  });

  // A falling star to every word.
  const starfall = view((e, words, { shot, len, env }) => {
    const b = poster(env, words, { wide: span(e, 0.94), high: e.tall ? 1.7 : 0.88, rows: e.tall ? 4 : 2, most: 0.5 });
    return (t, age, u) => { const s = sky(shot, env, u); return ["land", { hour: s.hour, night: Math.max(0.8, s.night), open: 0.4 * opening(shot, env, len), sun: [-0.4, -0.5, 0.05, 0.4], hz: e.tall ? -0.7 : -0.55, water: 1.1, cover: 0.1, A: [0.5, 0.8, 0.1, 1], cam: [age * 0.05, 0], zoom: 1.06 - 0.07 * u, write: (c, _, p) => all(c, b, t, { y: e.tall ? -0.6 : 0.06 - b.high / 2, p, depth: FAR }), lights: (c) => { c.globalCompositeOperation = "lighter"; words.forEach((w, i) => star(c, e.ex * (0.95 - ((i * 0.27) % 1.3)), -e.ey * (0.97 - 0.09 * ((i * 2) % 5)), Math.PI * (0.83 + 0.02 * (i % 3)), t - w.start + 0.05, 1.1)); } }]; };
  });

  // Lanterns over the lake, one lit by each word, and more joining in.
  const lanternrise = view((e, words, { shot, len, env }) => {
    const b = poster(env, words, { wide: span(e, 0.94), high: e.tall ? 1.7 : 0.86, rows: e.tall ? 4 : 2, most: 0.5 }), roll = dice(63), first = at0(words), more = Array.from({ length: 46 }, (_, i) => ({ at: first - 2.5 + (i / 46) * (2.5 + Math.max(3, len)), x: (roll() * 2 - 1) * e.ex * 1.05, s: 0.014 + 0.045 * roll() ** 2, f: roll() * 9, v: 0.12 + roll() * 0.12 })).sort((p, q) => p.s - q.s);
    return (t, age, u) => { const s = sky(shot, env, u); return ["land", { hour: s.hour, night: s.night, open: 0.4 * opening(shot, env, len), sun: [-0.35, -0.14 - 0.1 * u, 0.1, 0.8 - 0.3 * u], hz: e.tall ? -0.5 : -0.4, water: 1.12, cover: 0.35, A: [0.4, 0.8, 0, 1], cam: [age * 0.04, 0], zoom: 1.06 - 0.08 * u, write: (c, _, p) => all(c, b, t, { y: e.tall ? -0.72 : 0.04 - b.high / 2, p, depth: FAR }),
      lights: (c) => { const line = e.tall ? 0.5 : 0.4, up = (x, y0, s, v, f, a) => { const y = y0 - v * (0.15 + 0.1 * (f % 1)) - v * v * 0.01; if (y > -e.ey - 0.4) lantern(c, x + 0.05 * Math.sin(t * 0.45 + f) + v * 0.012, y, s, t, a, f); }; for (const q of more) if (t > q.at) up(q.x, line - 0.02, q.s, t - q.at, q.f, clamp((t - q.at) * 2.5)); words.forEach((w, i) => { if (t > w.start) up(e.ex * (((i * 0.382) % 1) * 1.8 - 0.9), line, 0.08 + 0.03 * ((i * 7) % 3), t - w.start, i * 1.7, clamp((t - w.start) * 4)); }); } }]; };
  });

  // A whole day while one long line is sung.
  const DAYS = ["dark", "dawn", "gold", "noon", "gold", "pink", "dusk", "night"];
  const turning = view((e, words, { env, len, shot }) => {
    const b = words.length ? poster(env, words, { wide: span(e, 0.96), high: e.tall ? 1.8 : 0.9, rows: e.tall ? 4 : 2, most: 0.5 }) : [], water = env.roll() < 0.6;
    return (t, age, u) => { const v = u * 0.98 * (DAYS.length - 1), i = Math.min(DAYS.length - 2, Math.floor(v)), a = lerp(-0.06, 1.1, u) * Math.PI, up = Math.sin(a), s = sky({ sky: { from: DAYS[i], to: DAYS[i + 1], a: v - i, b: v - i } }, env, 0); return ["land", { hour: s.hour, night: clamp(1 - up * 5) * 0.9, open: opening(shot, env, len), sun: [-Math.cos(a) * e.ex * 0.85, -0.3 + up * (e.tall ? 1.7 : 1.05), 0.085, clamp(0.35 + up * 1.4)], hz: water ? -0.42 : -0.7, water: water ? 1.14 : 0, cover: 0.52, time: t + age * 22, A: [water ? 0.45 : 0.9, 0.8, 0.3, 1], cam: [age * 0.03, 0], write: (c, _, p) => all(c, b, t, { y: e.tall ? -0.7 : 0.02 - b.high / 2, p, depth: FAR }) }]; };
  });

  // The edge of the world, with the sun coming round it.
  const above = view((e, words, { shot, len, env }) => {
    const b = poster(env, words, { wide: span(e, 0.98), high: e.tall ? 1.7 : 0.98, rows: e.tall ? 4 : 2, most: 0.6 });
    return (t, age, u) => ["orbit", { hour: HOUR.night, night: 1, open: 0.3 * opening(shot, env, len), sun: [0.15 + 0.2 * u, -e.ey * 0.36 - 0.14 + 0.24 * u, 0.05, 0.6 + 0.4 * u], cover: 0, zoom: 0.9 + 0.2 * u, write: (c, _, p) => all(c, b, t, { y: e.tall ? -0.5 : -0.3, p, depth: FAR }) }];
  });

  // Nobody singing: just look at it.
  const ROAM = ["over", "down", "sea", "stars", "grass", "turning", "lights", "world"];
  const wander = view((e, _words, { shot, len, env }) => {
    const kind = shot.roam || "over", far = env.roll() * 9, side = env.roll.pick([-1, 1]), n = 5 + Math.floor(env.roll() * 6), roll = dice(29), lamps = Array.from({ length: 40 }, () => ({ x: (roll() * 2 - 1) * e.ex * 1.05, s: 0.014 + 0.07 * roll() ** 2, f: roll() * 9, v: 0.12 + roll() * 0.12, y: roll() })).sort((p, q) => p.s - q.s);
    return (t, age, u) => {
      const s = sky(shot, env, u), o = { hour: s.hour, night: s.night, hit: 1.5 * joltAt([], t), open: opening(shot, env, len), over: (shot.next && shot.next.drop ? 0.5 : 0) * ease((u - 0.9) / 0.1) }, flock = (c) => { if (s.night < 0.4) birds(c, t, side * (-0.8 + age * 0.16), e.tall ? -0.7 : -0.42, n, 0.034); };
      if (kind === "over") return ["heights", { ...o, over: o.over + stop(s), sun: [side * 0.3, -0.1 + 0.45 * s.up + 0.06 * u, 0.15, power(s)], hz: -0.3, cover: 0.35, A: [1, 0.6, 5, 0], cam: [far + side * age * 0.35, 0.5 * u], zoom: 1.08 - 0.1 * u, lights: flock }];
      if (kind === "down") return ["land", { ...o, sun: [side * 0.35, 0.05 + 0.5 * s.up + 0.06 * u, 0.1, power(s)], hz: e.tall ? -1.05 : -0.55, cover: 0.5, A: [1.15, 1, 0.8, 1], cam: [far + side * age * 0.14, 0.35 * u], zoom: 1.08 - 0.1 * u, lights: flock }];
      if (kind === "grass") return ["meadow", { ...o, sun: [side * 0.5, 0.12 + 0.5 * s.up, 0.09, power(s)], hz: -0.12, cover: 0.5, A: [1.15, 0.8, 0.9, 0], cam: [far + side * age * 0.1, 0], zoom: 1.06 - 0.06 * u }];
      if (kind === "stars") return ["land", { ...o, night: 1, sun: [-0.4, -0.5, 0.05, 0.4], hz: e.tall ? -0.7 : -0.5, water: 1.1, cover: 0.12, A: [0.5, 0.8, 0.1, 1], cam: [far + age * 0.06, 0], zoom: 1.08 - 0.09 * u, lights: (c) => { c.globalCompositeOperation = "lighter"; for (let i = 0; i < 6; i++) star(c, e.ex * (0.95 - ((i * 0.43) % 1.4)), -e.ey * (0.97 - 0.09 * ((i * 2) % 5)), Math.PI * (0.83 + 0.02 * (i % 3)), age - 0.4 - i * 0.85, 1.1); } }];
      if (kind === "lights") return ["land", { ...o, sun: [-0.35, -0.16, 0.1, 0.6], hz: e.tall ? -0.5 : -0.4, water: 1.12, cover: 0.35, A: [0.4, 0.8, 0, 1], cam: [far + age * 0.04, 0], zoom: 1.08 - 0.09 * u, lights: (c) => { for (const q of lamps) { const y = (e.tall ? 0.45 : 0.35) - (((q.y + (age * q.v) / 2.2) % 1) * (e.ey + 0.7)); lantern(c, q.x + 0.05 * Math.sin(t * 0.45 + q.f), y, q.s, t, 1, q.f); } } }];
      if (kind === "world") return ["orbit", { ...o, hour: HOUR.night, night: 1, sun: [side * (0.5 - 0.3 * u), -e.ey * 0.36 - 0.16 + 0.26 * u, 0.05, 0.6 + 0.4 * u], cover: 0, zoom: 0.8 + 0.25 * u }];
      return ["shore", { ...o, sun: [0, 0, 0, 1], hz: e.tall ? -0.6 : -0.3, cover: 0.7, A: [0.1 + 0.3 * Math.sin(age * 0.8), 0.9, 0, 0], cam: [far + age * 0.12, far * 2 + age * 0.05], zoom: 1.1 - 0.08 * u }];
    };
  });

  /* ---------- What goes where ---------- */

  const scenes = { sunrise, ridges, cloudsea, onward, journey, summit, field, shore, ripples, surface, starfall, lanternrise, turning, above, wander };
  // How well a line suits a view, and whether that view is for the quiet parts (-1) or the big ones (1).
  const SUITS = {
    sunrise: [({ letters }) => (letters < 44 ? 2.4 : 0.8), 0.5], ridges: [({ n }) => (n >= 3 ? 2.6 : 0), 0], cloudsea: [({ letters }) => (letters < 48 ? 2.2 : 0.8), 0.4],
    onward: [({ n, len }) => (n >= 2 && n <= 10 && len / n > 0.22 ? 2.6 : 0), 0.8], journey: [({ n, len }) => (n >= 4 && len / n > 0.24 ? 2.6 : 0), 0.3], summit: [({ n, len }) => (n >= 5 && len > 1.8 ? 1.8 : 0), 0.4],
    field: [() => 2.2, -0.2], shore: [({ letters }) => (letters < 50 ? 2.2 : 0.6), 0], ripples: [({ n }) => (n <= 9 ? 1.6 : 0.3), -0.6], surface: [({ len }) => (len > 1.4 ? 0.7 : 0), -0.4],
    starfall: [({ n }) => (n <= 9 ? 1.5 : 0.7), -1], lanternrise: [({ len }) => (len > 1.6 ? 1.5 : 0.2), -0.9], turning: [({ len, held }) => (len > 3.4 ? 1.8 + held : 0), -0.2], above: [({ len }) => (len > 1.6 ? 0.8 : 0), 0.2],
  };
  const DARK = new Set(["starfall", "lanternrise"]);
  // Every genre has its own idea of a view, and of when to go and look at it.
  const LOCAL = {
    country: { field: 2.6, onward: 2, ridges: 1.4 }, indie: { shore: 1.9, ridges: 1.6, journey: 1.7 }, neon: { above: 3.5, starfall: 2.6, lanternrise: 2, surface: 1.8, field: 0.4 }, hyper: { above: 3.5, starfall: 2.6, surface: 2, field: 0.4 },
    hush: { ripples: 2.6, field: 1.6, shore: 1.6, lanternrise: 1.7, onward: 0.6 }, silk: { ripples: 2.4, lanternrise: 2.2, shore: 1.6, starfall: 1.4, onward: 0.6 }, haze: { turning: 1.8, starfall: 1.8, cloudsea: 1.6 }, heavy: { summit: 3, ridges: 2, cloudsea: 1.5, ripples: 0.4 }, punk: { summit: 2.4, onward: 2, ripples: 0.4 },
    street: { above: 2.2, lanternrise: 1.7, starfall: 1.7, summit: 1.5 }, groove: { shore: 2.2, surface: 2, field: 1.4 }, retro: { onward: 2.2, shore: 1.9, above: 1.4 }, jazz: { ripples: 2, lanternrise: 2, shore: 1.5 },
  }, LATE = { neon: 2, hyper: 2, street: 2, silk: 2, jazz: 2, retro: 2, country: 1, groove: 1 };
  function choose(line, roll, recent, local = {}) {
    const odds = {};
    for (const k in SUITS) { const [suits, big] = SUITS[k]; odds[k] = suits(line) * (local[k] ?? 1) * 6 ** (big * ((line.energy ?? (line.chorus ? 0.75 : 0.45)) - 0.5) * 2); }
    // A chorus opens on the sun.
    if (line.opens) for (const k in odds) odds[k] = k === "sunrise" ? 5 : k === "cloudsea" || k === "onward" ? odds[k] + 1 : 0;
    if (line.bridge) for (const k of ["starfall", "lanternrise", "above"]) odds[k] *= 3;
    recent.forEach((k, i) => { if (odds[k]) odds[k] *= i ? 0.3 : 0; });
    let r = roll() * Object.values(odds).reduce((a, b) => a + b, 0);
    for (const k in odds) if ((r -= odds[k]) < 0) return k;
    return "field";
  }

  // The day is planned over the whole song: verses wait for the light, choruses get it, a bridge is the night before the last one.
  const VERSE = [["dark", "dawn"], ["noon", "gold"], ["pink", "dusk"], ["dark", "dawn"]], CHORUS = [["dawn", "gold"], ["gold", "noon"], ["pink", "gold"]], ROUND = ["dark", "dawn", "gold", "noon", "gold", "pink", "dusk", "night", "dark", "dawn", "gold"];
  function stage(shots, duration, roll, late = 0) {
    let roam = Math.floor(roll() * 5);
    shots.forEach((s, i) => {
      if (s.scene === "wander") { s.roam = ROAM[roam++ % ROAM.length]; if (s.roam === "turning") s.scene = "turning"; }
      s.until = shots[i + 1] ? shots[i + 1].from : Math.max(duration, s.from + 2);
      if (s.next && s.next.drop && s.words.length && s.words.length <= 10 && s.until - s.from > 1.3) s.scene = "surface";
    });
    const parts = []; let count = { verse: 0, chorus: 0 };
    for (const s of shots) {
      const p = parts[parts.length - 1], kind = s.words.length && s.energy !== undefined || s.chorus ? (s.bridge ? "bridge" : s.chorus ? "chorus" : "verse") : p ? p.kind : "intro";
      if (!p || p.kind !== kind) parts.push({ kind, shots: [s] }); else p.shots.push(s);
    }
    const hasChorus = parts.some((p) => p.kind === "chorus"), last = parts.findLastIndex((p) => p.kind === "chorus");
    parts.forEach((p, i) => {
      const from = p.shots[0].from, len = Math.max(1, p.shots[p.shots.length - 1].until - from), pair = p.kind === "intro" ? ["night", "dark"] : p.kind === "bridge" ? ["dusk", "night"] : p.kind === "chorus" ? (i === last && count.chorus ? CHORUS[0] : CHORUS[count.chorus % 3]) : VERSE[(count.verse + late) % 4];
      if (count[p.kind] !== undefined) count[p.kind]++;
      for (const s of p.shots) s.sky = { from: pair[0], to: pair[1], a: (s.from - from) / len, b: (s.until - from) / len };
    });
    // With no chorus to wait for, the day just goes round.
    if (!hasChorus) for (const s of shots) { const at = (x) => clamp(x / Math.max(1, duration)) * (ROUND.length - 1.001), i = Math.floor(at(s.from)); s.sky = { from: ROUND[i], to: ROUND[i + 1], a: at(s.from) - i, b: Math.min(1, at(s.until) - i) }; }
    for (const s of shots) if (s.scene === "sunrise" && (s.sky.from === "noon" || s.sky.to === "noon")) s.sky = { from: "pink", to: "gold", a: 0.3, b: 1 };
    for (const s of shots) if (DARK.has(s.scene)) s.sky = { from: "dusk", to: "night", a: s.scene === "starfall" ? 0.7 : 0.25, b: s.scene === "starfall" ? 1 : 0.7 }; else if (s.roam === "stars" || s.roam === "lights") s.sky = { from: "dusk", to: "night", a: s.roam === "stars" ? 0.75 : 0.25, b: s.roam === "stars" ? 1 : 0.6 };
  }

  const only = Object.fromEntries(Object.keys(SUITS).map((k) => [k, 1]));
  return {
    hopeful: { world: (mood, genre) => ({ ...mood, world: true, scenes, only, choose: (line, roll, recent) => choose(line, roll, recent, LOCAL[genre]), stage: (shots, duration, roll) => stage(shots, duration, roll, LATE[genre]), titles: ["sunrise", "cloudsea", "ridges"], rest: "wander", restFor: 5.5, lenses: ["land", "heights", "meadow", "shore", "pond", "deep", "orbit"], ways: [1], single: false, bold: false, wipes: ["cut"], soft: mood.knock ? 0 : 0.7, own: null, lift: null, backdrop: null, sway: false, tear: false, split: false }) },
  };
});
