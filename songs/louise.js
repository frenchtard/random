// "Louise" by TV Girl, after the band's own covers: black, with photographs lit out of it in one
// harsh ink each. She's pink and he's blue, as on "Who Really Cares". You only get the back of her
// head, her shoes, her sunglasses; nobody finds out who she is, and she leaves without saying goodbye.
Show.tailor((kit) => {
  "use strict";
  const { plate, place, clamp, lerp, out, inOut, back, TAU, dice, setType, fit, draw, joltAt, beats, stack, printRow } = kit;

  // Measured from the covers, with a lit and a shaded step either side.
  const BLACK = "#070104", WHITE = "#f6e8f0";
  const PINK = { hi: "#ff4fa8", mid: "#ee2189", low: "#8a0d52", off: "#22040f" }, BLUE = { hi: "#3177f0", mid: "#1a4fb4", low: "#102e70", off: "#060b1f" };
  const [NIGHT, HERS, HIS] = [0, 1, 2]; // black, or a flat panel of one ink inside a black border
  const INKS = [
    { ground: BLACK, hero: WHITE, a: PINK.mid, b: BLUE.mid, mode: "screen" },
    { ground: BLACK, hero: PINK.mid, a: BLUE.mid, b: PINK.low, mode: "screen" },
    { ground: BLACK, hero: BLUE.hi, a: PINK.mid, b: BLUE.low, mode: "screen" },
  ];
  const mix = (g) => (g.globalCompositeOperation = "source-over");
  const wide = (env) => env.W > env.H * 0.95;
  const inkOf = (env) => (env.way === INKS[HERS] ? PINK : env.way === INKS[HIS] ? BLUE : null);
  const tints = (env) => (env.way === INKS[HERS] ? [BLACK, WHITE, BLACK] : env.way === INKS[HIS] ? [WHITE, "#ff7cbd", WHITE] : [WHITE, PINK.hi, BLUE.hi]);
  const slipOf = (env) => (env.way === INKS[HERS] ? PINK.low : env.way === INKS[HIS] ? BLUE.low : BLUE.low);
  // Rows shuffle past each other a little, like a sheet that won't sit straight on the glass.
  const print = (g, env, rows, t, from = 0) => { const c = tints(env); rows.forEach((r, i) => { g.save(); g.translate((i % 2 ? 1 : -1) * Math.sin(t * 1.7 + i) * env.W * 0.012, 0); printRow(g, env, r, t, c[(i + from) % 3], slipOf(env)); g.restore(); }); };

  const PACE = 1.45; // beats a second
  const thump = (t) => Math.exp(-(((t * PACE) % 1) / PACE) / 0.13);

  // Once a line is out, the copier's lamp goes over it, and whatever it passes comes out in the other ink.
  function copier(g, env, words, t) {
    const { W, H } = env, since = t - words[words.length - 1].start - 0.12; if (since < 0) return;
    const p = (since % 2.6) / 1.5; if (p > 1) return;
    const down = Math.floor(since / 2.6) % 2 === 0, band = H * 0.34, y = down ? lerp(0, H + band, p) : lerp(H, -band, p), top = down ? y - band : y;
    g.save(); g.globalCompositeOperation = "hue"; g.fillStyle = env.way === INKS[HIS] ? PINK.mid : BLUE.mid; g.fillRect(-W, top, W * 3, band);
    g.globalCompositeOperation = "screen"; const e = H * 0.035, f = g.createLinearGradient(0, y - e, 0, y + e); f.addColorStop(0, "#000"); f.addColorStop(0.5, WHITE); f.addColorStop(1, "#000"); g.fillStyle = f; g.fillRect(-W, y - e, W * 3, e * 2); g.restore();
  }

  // A sheet of one ink, badly squared up on the copier, a little uneven across.
  function panel(g, env, ink, inset = 0.035) {
    const { W, H } = env, m = Math.min(W, H) * inset, k = env.lean ? 1 : -1;
    const f = g.createLinearGradient(0, 0, W * 0.8, H); f.addColorStop(0, ink.mid); f.addColorStop(0.45, ink.mid); f.addColorStop(1, ink === PINK ? "#d1167a" : "#143f94");
    g.fillStyle = f; g.beginPath(); g.moveTo(m, m * (1.5 + k * 0.5)); g.lineTo(W - m, m * (1.5 - k * 0.5)); g.lineTo(W - m * 0.8, H - m); g.lineTo(m * 1.3, H - m * 0.9); g.fill();
  }
  const paper = (g, env) => { mix(g); const ink = inkOf(env); if (ink) panel(g, env, ink); };

  /* ---------- What there is of her ---------- */

  const HEART = new Path2D("M0 .92C-.35 .6 -1.05 .2 -1.05 -.32C-1.05 -.78 -.72 -.95 -.48 -.95C-.22 -.95 -.06 -.78 0 -.6C.06 -.78 .22 -.95 .48 -.95C.72 -.95 1.05 -.78 1.05 -.32C1.05 .2 .35 .6 0 .92Z");

  // Printed out of the dark in one ink, or in the other ink on a sheet of the first.
  const lit = (name, ink = PINK, more) => plate(name, [BLACK, ink.low, ink.mid, ink.hi], { contrast: 1.5, dots: 3, ...more });
  const onto = (name, sheet, more) => plate(name, [BLACK, sheet === PINK ? BLUE.mid : PINK.mid, WHITE], { contrast: 1.5, dots: 3, ...more });
  // How each picture sits: its size against a box, and which way it leans.
  const THINGS = { braid: [1, 0], rose: [0.96, 0.1], heel: [0.92, -0.12], wayfarer: [0.98, -0.1], nails: [1.25, 0.1], phone: [1.15, -0.08] };

  function heartAt(g, x, y, s, colour, turn = 0) { g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, s); g.fillStyle = colour; g.fill(HEART); g.restore(); }
  // Rays that bend as they go, turning slowly.
  function rays(g, env, x, y, turn, colour, n = 11) {
    const R = Math.hypot(env.W, env.H); g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = colour;
    for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * TAU); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(R * 0.4, -R * 0.02, R, R * 0.36); g.lineTo(R * 0.93, R * 0.62); g.quadraticCurveTo(R * 0.36, R * 0.11, 0, 0); g.fill(); g.restore(); }
    g.restore();
  }

  // Set like a subtitle: the words said so far, kept to what fits.
  function subtitle(g, env, words, t, colour, y) {
    const { W, H } = env, size = Math.min(W * 0.052, H * 0.062), said = words.filter((w) => t >= w.start);
    if (!said.length) return;
    g.save(); mix(g); g.font = `${size}px "any100", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = colour;
    const lines = [""];
    for (const w of said) { const next = lines[lines.length - 1] + w.text + " "; if (g.measureText(next).width > W * 0.86) lines.push(`${w.text} `); else lines[lines.length - 1] = next; }
    lines.slice(-3).forEach((l, i, all) => g.fillText(l.trim(), W / 2, y + (i - (all.length - 1) / 2) * size * 1.25));
    g.restore();
  }

  /* ---------- Scenes ---------- */

  // Before the film: the leader, sweeping round while somebody talks.
  function leader(env, words) {
    const { W, H } = env;
    return (g, t, age) => {
      mix(g); const R = Math.min(W, H) * 0.36, a = ((age % 2) / 2) * TAU, y = H * 0.45;
      g.fillStyle = BLUE.low; g.beginPath(); g.moveTo(W / 2, y); g.arc(W / 2, y, Math.hypot(W, H), -Math.PI / 2, -Math.PI / 2 + a); g.fill();
      g.strokeStyle = PINK.mid; g.lineWidth = Math.max(2, R * 0.018); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke();
      g.fillStyle = BLACK; g.beginPath(); g.arc(W / 2, y, R, 0, TAU); g.fill(); for (const r of [1, 0.88]) { g.beginPath(); g.arc(W / 2, y, R * r, 0, TAU); g.stroke(); }
      place(g, lit("braid"), W / 2, y + R * 0.04, { h: R * 1.55, turn: Math.sin(age * 0.9) * 0.05 });
      g.fillStyle = BLACK; g.fillRect(-W, H * 0.84, W * 3, H); subtitle(g, env, words, t, WHITE, H * 0.91);
    };
  }

  // Titles whose letters turn up in alphabetical order, as in "Pierrot le Fou". Then so does she.
  function titles(env, _w, { shot }) {
    const { W, H, cast } = env, wideOne = wide(env), length = shot.until - shot.from, rows = [shot.title, shot.artist].map((x) => x.toUpperCase().split("")), most = Math.max(...rows.map((r) => r.length));
    const order = [...new Set(rows.flat().filter((c) => c.trim()))].sort(), cw = (W * 0.94) / most, ch = Math.min(H * (wideOne ? 0.36 : 0.17), cw * 1.7);
    const letters = rows.flatMap((r, y) => r.map((c, x) => ({ c, x: W / 2 + (x - (r.length - 1) / 2) * cw, y: (wideOne ? H * 0.5 : H * 0.23) + (y - 0.5) * ch * 1.12, row: y, at: order.indexOf(c) / order.length })))
      .filter((l) => l.c.trim()).map((l) => ({ ...l, f: fit(setType([{ text: l.c, start: 0, end: 0.1 }], cast.loud[0], true), cw * 0.84, ch * 0.9, 1.5) }));
    const gap = rows[1].indexOf(" "), fits = wideOne && gap > 0, x = fits ? W / 2 + (gap - (rows[1].length - 1) / 2) * cw : W / 2; // on a wide screen there's a gap between "TV" and "GIRL" just her size
    return (g, t, age) => {
      mix(g); const p = age / Math.max(1, length * 0.55), rise = back((age - length * 0.6) / 0.7);
      for (const l of letters) if (p >= l.at + 0.04) { g.save(); g.translate(l.x, l.y); g.fillStyle = l.row ? BLUE.hi : PINK.mid; draw(g, l.f.cut, l.f.w, l.f.h, 1e9); g.restore(); }
      if (age > length * 0.6) place(g, lit("braid"), x, lerp(H * 1.5, fits ? H * 0.5 + ch * 0.56 : H * 0.68, rise), { ...(fits ? { h: ch * 0.98 } : { h: H * 0.42 }), turn: Math.sin(age * 0.8) * 0.05 });
    };
  }

  // Heavy lettering, and the first word down the side the way they set "Natalie Wood".
  function card(env, words) {
    const { W, H, cast, roll } = env, tall = !wide(env), first = words[0], letters = [...(first.sung ?? first.text).replace(/[^\p{L}\p{N}']/gu, "").toUpperCase()], strip = words.length > 2 && letters.length > 1 && letters.length < 8, sw = strip ? Math.min(W * (tall ? 0.2 : 0.15), H * 0.2) : 0;
    const lh = (H * 0.86) / letters.length, side = strip ? letters.map((c, i) => ({ y: H * 0.07 + lh * (i + 0.5), f: fit(setType([{ text: c, start: first.start, end: first.end }], cast.loud[0], true), sw * 0.8, lh * 0.84, 1.5) })) : [];
    const rows = stack(env, strip ? words.slice(1) : words, { x: W * 0.06 + sw, y: H * (tall ? 0.14 : 0.08), w: W * 0.88 - sw, h: H * (tall ? 0.72 : 0.84) }, { most: tall ? 5 : 3, quickest: 0.4, enters: ["stamp", "slam"] }), from = Math.floor(roll() * 2);
    return (g, t) => { paper(g, env); if (strip) { g.fillStyle = BLACK; g.fillRect(-W, -H, W + W * 0.035 + sw, H * 3); g.fillStyle = env.way === INKS[HIS] ? PINK.mid : BLUE.hi; for (const l of side) { g.save(); g.translate(W * 0.03 + sw / 2 + Math.sin(t * 3 - l.y / H * 5) * sw * 0.07, l.y); draw(g, l.f.cut, l.f.w, l.f.h, t, "slam"); g.restore(); } } print(g, env, rows, t, from); copier(g, env, words, t); };
  }

  // Something of hers on one side: lit out of the dark, or printed on a sheet of ink.
  function cameo(env, words, { shot }) {
    const { W, H, roll } = env, tall = !wide(env), left = roll() < 0.5, ink = inkOf(env), rows = stack(env, words, tall ? { x: W * 0.07, y: H * 0.05, w: W * 0.86, h: H * 0.45 } : { x: left ? W * 0.45 : W * 0.06, y: H * 0.09, w: W * 0.49, h: H * 0.82 }, { most: 4, quickest: 0.4 });
    const [scale, turn] = THINGS[shot.thing] || THINGS.braid, box = tall ? Math.min(W * 0.86, H * 0.42) : Math.min(W * 0.4, H * 0.84), x = tall ? W / 2 : W * (left ? 0.225 : 0.775), y = H * (tall ? 0.74 : 0.5);
    return (g, t, age) => {
      paper(g, env); const jolt = joltAt(words, t), print1 = (ink ? onto : lit)(shot.thing, ink || PINK), up = back(age / 0.3); if (print1) { const k = (box * scale * lerp(0.7, 1, up) * (1 + jolt * 0.05 + thump(t) * 0.025 + age * 0.01)) / Math.max(print1.width, print1.height), swing = (at) => Math.sin(at * PACE * Math.PI) * 0.085;
        // Swinging on the beat, with the last two copies of itself still catching up.
        const ghost = (at, pic) => pic && place(g, pic, x + swing(t - at) * W * 0.9, y, { w: print1.width * k, flip: !left, turn: (left ? 1 : -1) * turn + swing(t - at) + jolt * 0.04 });
        ghost(0.26, plate(shot.thing, ink ? [BLACK, ink.low] : [BLACK, BLUE.low], { dots: 3 })); ghost(0.13, plate(shot.thing, ink ? [BLACK, BLACK] : [BLACK, BLUE.mid], { dots: 3 })); ghost(0, print1); }
      print(g, env, rows, t); if (shot.thing !== "braid") copier(g, env, words, t);
    };
  }

  // Her hand and his, and everything they aren't saying in between.
  function pair(env, words) {
    const { W, H } = env, tall = !wide(env), rows = stack(env, words, { x: W * 0.06, y: H * (tall ? 0.05 : 0.07), w: W * 0.88, h: H * (tall ? 0.48 : 0.44) }, { most: tall ? 4 : 2, quickest: 0.36 }), y = H * (tall ? 0.77 : 0.74), w = tall ? W * 0.72 : Math.min(W * 0.62, H * 1.05);
    return (g, t, age) => { mix(g); const gap = W * (lerp(0.2, 0.012, out(age / 1.6)) + 0.03 * (1 - Math.cos(Math.max(0, age - 1) * 2.3))); place(g, lit("palm", BLUE, { lift: 0.14 }), W / 2 + gap, y, { w: w * 0.98, flip: true, ax: 0.98, ay: 0.62, turn: 0.04 + Math.sin(age * 2.3) * 0.05 }); place(g, lit("nails"), W / 2 - gap, y, { w, ax: 1, ay: 0.72, turn: -0.1 - Math.sin(age * 2.3 + 0.8) * 0.06 }); print(g, env, rows, t); };
  }

  // Her name, enormous, with her in front of it; the echo comes back in the other ink.
  function name(env, words) {
    const { W, H, cast } = env, tall = !wide(env), type = setType(words.slice(0, 1), cast.loud[0], true), echo = words.slice(1), f = fit(type, W * 0.94, H * (tall ? 0.2 : 0.5), 1.5), y0 = H * (tall ? 0.17 : 0.32), turn = env.phase;
    return (g, t, age) => {
      mix(g); const jolt = joltAt(words, t), up = back((t - words[0].start + 0.1) / 0.4), cy = H * (tall ? 0.72 : 0.68), h = H * (tall ? 0.46 : 0.72);
      rays(g, env, W / 2, cy, turn + age * 0.14, BLUE.low);
      if (echo.length) for (let i = 3; i > 0; i--) { const since = t - echo[0].start - (i - 1) * 0.13; if (since <= 0) continue; g.save(); g.translate(W / 2, y0 + i * f.h * (tall ? 0.5 : 0.26) * out(since / 0.25)); g.fillStyle = [0, BLUE.hi, PINK.low, BLUE.mid][i]; draw(g, f.cut, f.w, f.h, 1e9); g.restore(); }
      g.save(); g.translate(W / 2, y0); g.fillStyle = PINK.mid; draw(g, f.cut, f.w, f.h, t, "slam"); g.restore();
      const at = [W / 2, lerp(H * 1.7, cy, up)], turned = Math.sin(age * 1.5) * 0.06 + jolt * 0.05; place(g, plate("braid", [BLACK, BLACK]), ...at, { h: h * 1.05, turn: turned }); place(g, lit("braid"), ...at, { h, turn: turned });
    };
  }

  // A contact sheet of everything she left lying around. None of it helps.
  function sheet(env, words) {
    const { W, H, roll, cast } = env, tall = !wide(env), cols = tall ? 2 : 4, rows = tall ? 4 : 2, gap = Math.min(W, H) * 0.022, cw = (W - gap * (cols + 1)) / cols, ch = (H - gap * (rows + 1)) / rows, start = words[0].start, long = Math.max(1, words[words.length - 1].end - start);
    const cells = ["braid", "wayfarer", "backlit", "heart", "heel", "phone", "rose", "nails"].map((shows, i) => ({ shows, x: gap + (i % cols) * (cw + gap), y: gap + Math.floor(i / cols) * (ch + gap), flip: roll() < 0.5, tilt: (roll() - 0.5) * 0.3, dark: (i + Math.floor(i / cols)) % 2 === 0, ink: i % 3 ? BLUE : PINK }));
    const things = cells.map((c) => c.shows), order = cells.map((_, i) => i).sort(() => roll() - 0.5), type = setType(words, cast.loud[0], true), f = fit(type, W * 0.94, H * (tall ? 0.17 : 0.26), 1.9);
    return (g, t, age) => {
      mix(g); for (const c of cells) { g.fillStyle = c.ink.off; g.fillRect(c.x, c.y, cw, ch); }
      order.forEach((n, k) => {
        const lit0 = t - start + 0.16 - (k / order.length) * Math.min(1.2, long * 0.6); if (lit0 < 0) return;
        // Every couple of beats a frame is swapped for the next thing of hers, two at a time.
        const step = 4 / PACE, turnAt = lit0 + ((n * 3) % 4) / PACE, swaps = Math.floor(turnAt / step), since = swaps ? turnAt % step : lit0, c = { ...cells[n], shows: things[(n + swaps * 3) % 8], dark: cells[n].dark === (swaps % 2 === 0), ink: swaps % 2 ? (cells[n].ink === PINK ? BLUE : PINK) : cells[n].ink };
        const x = c.x + cw / 2, y = c.y + ch / 2, kick = Math.exp(-since * 3) * Math.sin(since * 14), turn = c.tilt + kick * 0.12;
        g.save(); g.beginPath(); g.rect(c.x, c.y, cw, ch); g.clip(); g.fillStyle = c.dark ? c.ink.off : c.ink.mid; g.fillRect(c.x, c.y, cw, ch);
        if (c.shows === "heart") heartAt(g, x, y, Math.min(cw, ch) * 0.34 * (1 + 0.05 * Math.sin(age * 9)), c.dark ? c.ink.mid : BLACK, turn);
        else if (c.shows === "backlit") place(g, lit("backlit", c.ink), x, y, { w: cw * 1.12, h: ch * 1.12, flip: c.flip });
        else { const p = c.dark ? lit(c.shows, c.ink, { lift: 0.16 }) : onto(c.shows, c.ink); if (p) { const k2 = Math.min((cw * 0.96) / p.width, (ch * 0.96) / p.height) * 1.1; place(g, p, x, y, { w: p.width * k2, flip: c.flip, turn }); } }
        g.restore();
      });
      g.save(); g.translate(W / 2, H / 2); g.rotate(-0.045); const pad = f.h * 0.2; if (t >= start - 0.1) { g.fillStyle = BLACK; g.fillRect(-W, -f.h / 2 - pad, W * 2, f.h + pad * 2); g.fillStyle = PINK.hi; draw(g, f.cut, f.w, f.h, t, "stamp"); } g.restore();
    };
  }

  // Her sunglasses, enormous, with the words reflected in them. Nobody's wearing them.
  function lenses(env, words) {
    const { W, H, cast } = env, tall = !wide(env), list = beats(words, 6, 0.4), cut = Math.max(1, Math.ceil(list.length / 2)), sides = [list.slice(0, cut), list.slice(cut)].filter((x) => x.length), S = tall ? W * 2.3 : Math.min(W * 1.02, H * 1.75), ink = inkOf(env);
    // Where the glass is in the picture, against its width.
    const GLASS = [{ x: 0.228, y: 0.307, w: 0.27, h: 0.2, turn: 0.13 }, { x: 0.722, y: 0.365, w: 0.33, h: 0.185, turn: -0.03 }];
    const sets = sides.map((bs, k) => { const o = GLASS[k], h = (o.h * S) / bs.length; return bs.map((b, i) => ({ y: (i - (bs.length - 1) / 2) * h, f: fit(setType(b, cast.loud[i % 2], true), o.w * S * 0.92, h * 0.82, 1.6) })); }), turn = sides[1] ? sides[1][0][0].start : 1e9;
    return (g, t, age) => {
      paper(g, env); const look = tall ? lerp(GLASS[0].x, GLASS[1].x, sides.length > 1 ? inOut((t - turn + 0.35) / 0.4) : 0) : 0.5, pic = ink ? onto("wayfarer", ink) : lit("wayfarer");
      if (!ink) { const f = g.createRadialGradient(W / 2, H * 0.5, 0, W / 2, H * 0.5, Math.max(W, H) * 0.6); f.addColorStop(0, BLUE.low); f.addColorStop(1, BLACK); g.fillStyle = f; g.fillRect(-W, -H, W * 3, H * 3); }
      g.translate(W / 2, H * (tall ? 0.46 : 0.5)); g.rotate(Math.sin(age * 1.7) * 0.05); g.scale(1 + thump(t) * 0.02, 1 + thump(t) * 0.02); g.translate((0.5 - look) * S + Math.sin(age * 1.1) * W * 0.025, 0); place(g, pic, 0, 0, { w: S });
      g.translate(-S / 2, -S * 0.255); sets.forEach((set, k) => { const o = GLASS[k]; g.save(); g.translate(o.x * S, o.y * S); g.rotate(o.turn);
        { const gw = o.w * S * 0.5, gh = o.h * S * 0.62, at = lerp(-1.6, 1.6, ((age * 0.62 + k * 0.4) % 1)) * gw; g.save(); g.beginPath(); g.ellipse(0, 0, gw, gh, 0, 0, TAU); g.clip(); g.globalCompositeOperation = "screen"; g.transform(1, 0, -0.5, 1, at, 0); const f = g.createLinearGradient(-gw * 0.4, 0, gw * 0.4, 0); f.addColorStop(0, "#000"); f.addColorStop(0.5, ink === BLUE ? PINK.mid : BLUE.mid); f.addColorStop(1, "#000"); g.fillStyle = f; g.fillRect(-gw * 0.4, -gh, gw * 0.8, gh * 2); g.restore(); }
        for (const r of set) { g.save(); g.translate(0, r.y); g.fillStyle = WHITE; draw(g, r.f.cut, r.f.w, r.f.h, t, "punch"); g.restore(); } g.restore(); });
    };
  }

  // Whispered by somebody with the light behind them. Each word sends out a ripple.
  function whisper(env, words) {
    const { W, H } = env, tall = !wide(env), ink = inkOf(env) || PINK, rows = stack(env, words, tall ? { x: W * 0.07, y: H * 0.05, w: W * 0.86, h: H * 0.42 } : { x: W * 0.47, y: H * 0.09, w: W * 0.48, h: H * 0.82 }, { most: 4, quickest: 0.4, enters: ["punch"] }), x = W * (tall ? 0.5 : 0.23), y = H * (tall ? 0.74 : 0.52), h = H * (tall ? 0.56 : 1.15), r = h * 0.2;
    return (g, t, age) => {
      mix(g); place(g, lit("backlit", ink, { contrast: 1.35, lift: -0.06 }), x + Math.sin(age * 1.3) * W * 0.025, tall ? H : H * 0.5, { h: h * (1.04 + age * 0.02), ax: 0.505, ay: tall ? 1 : 0.5 });
      const f = tall ? g.createLinearGradient(0, H * 0.46, 0, H * 0.62) : g.createLinearGradient(W * 0.36, 0, W * 0.62, 0); f.addColorStop(0, tall ? BLACK : "rgba(7,1,4,0)"); f.addColorStop(1, tall ? "rgba(7,1,4,0)" : BLACK); g.fillStyle = f; if (tall) g.fillRect(-W, -H, W * 3, H * 2.2); else g.fillRect(-W, -H, W * 3, H * 3);
      g.lineCap = "round"; g.strokeStyle = ink === PINK ? BLUE.hi : PINK.mid; const from = words[words.length - 1].start, rings = words.map((w) => t - w.start); for (let k = Math.max(1, Math.floor((t - from) * PACE) - 1); k <= (t - from) * PACE; k++) rings.push(t - from - k / PACE);
      for (const q of rings) { if (q < 0 || q > 1.3) continue; g.globalAlpha = (1 - q / 1.3) ** 0.6; g.lineWidth = r * 0.26 * (1 - q / 1.5); g.beginPath(); g.arc(x, y, r * (1.2 + q * 3.4), tall ? -2.3 : -0.75, tall ? -0.84 : 0.6); g.stroke(); }
      g.globalAlpha = 1; print(g, env, rows, t);
    };
  }

  // From the ceiling. The words are the blanket.
  function bed(env, words) {
    const { W, H, cast } = env, tall = !wide(env), top = H * (tall ? 0.3 : 0.36), list = beats(words, tall ? 5 : 3, 0.4), full = (H * 0.97 - top) / list.length, side = W * (tall ? 0.03 : 0.1);
    const rows = list.map((b, i) => ({ f: fit(setType(b, cast.loud[i % 2], true), (W - side * 2) * 0.93, full * 0.78, 1.7), paper: i % 2 ? BLUE.mid : PINK.mid, ink: i % 2 ? WHITE : BLACK }));
    return (g, t, age) => {
      mix(g); const inn = inOut((age - 0.1) / 0.7), breath = Math.sin(age * 1.5);
      const sw = Math.max(W * 0.54, H * 0.36); for (const k of [-1, 1]) { g.save(); g.beginPath(); g.rect(k < 0 ? -W : W / 2, -H, W * 1.5, H * 3); g.clip(); place(g, lit("sheets", k < 0 ? PINK : BLUE, { contrast: 1.4 }), W / 2 + k * W * 0.004, H * 0.03 * (inn - 1), { w: sw * 1.02, ax: 1, ay: 0, flip: k > 0 }); g.restore(); } // hers, and his
      // Somebody's turning over under there: each fold swells as the one above it flattens.
      const grown = clamp(age / 0.6), folds = rows.map((_, i) => 1 + (rows.length > 1 ? 0.42 : 0) * grown * Math.sin(t * 2.3 - i * 1.5)), sum = folds.reduce((a, b) => a + b, 0) / rows.length; let below = top;
      rows.forEach((r, i) => {
        const y = below, h = (full * folds[i]) / sum, lift = Math.sin(age * 1.5 - i * 0.5) * H * 0.004; below += h; g.fillStyle = r.paper; g.beginPath(); g.moveTo(side, y + lift);
        g.quadraticCurveTo(W * 0.28, y + lift - (i ? 0 : h * 0.07 * (1.2 + 0.3 * breath)), W / 2, y + lift); g.quadraticCurveTo(W * 0.74, y + lift - (i ? 0 : h * 0.09), W - side, y + lift); g.lineTo(W - side, y + h * 1.02); g.lineTo(side, y + h * 1.02); g.fill();
        g.save(); g.translate(W / 2, y + h * 0.53 + lift); g.fillStyle = r.ink; draw(g, r.f.cut, r.f.w, (r.f.h * h) / full, t, "stamp"); g.restore();
      });
    };
  }

  // The same apartment. A window lights up for every word, and one of them is hers.
  function facade(env, words) {
    const { W, H, cast, roll } = env, tall = !wide(env), list = beats(words, tall ? 6 : 8, 0.3), floors = tall ? Math.min(4, list.length) : Math.min(3, Math.ceil(list.length / 2)), sizes = list.map((b) => b.reduce((n, w) => n + w.text.length, 0) + 2), total = sizes.reduce((a, b) => a + b, 0), per = Array.from({ length: floors }, () => []);
    let run = 0; list.forEach((b, i) => { per[Math.min(floors - 1, Math.floor(((run + sizes[i] / 2) / total) * floors))].push({ b, size: sizes[i] }); run += sizes[i]; });
    const roof = H * 0.1, fh = (H - roof) / (floors + (tall ? 0.7 : 0.2)), x0 = W * 0.04, bw = W * 0.92, wins = [], used = per.filter((p) => p.length), hers = Math.floor(roll() * used.length), first = words[0].start;
    used.forEach((p, y) => { const slots = p.map((q) => ({ ...q })), extra = y === hers ? 4.5 : 0, sum = p.reduce((n, q) => n + q.size, 0) + extra; if (extra) slots.splice(roll() < 0.5 ? 0 : slots.length, 0, { size: extra }); let x = x0; for (const q of slots) { const w = (q.size / sum) * bw, type = q.b && setType(q.b, cast.loud[y % 2], true); wins.push({ x: x + w / 2, y: roof + fh * (y + 0.52), w: w * 0.84, h: fh * 0.72, type, f: type && fit(type, w * 0.77, fh * 0.56, 1.8) }); x += w; } });
    return (g, t, age) => {
      mix(g); g.fillStyle = BLUE.off; g.fillRect(-W, roof, W * 3, H * 2); g.fillStyle = BLUE.low; g.fillRect(-W, roof, W * 3, H * 0.012); for (let i = 1; i <= floors; i++) g.fillRect(-W, roof + fh * i, W * 3, H * 0.005);
      for (const c of [0.16, 0.8]) { g.fillStyle = BLUE.off; g.fillRect(W * c, roof * 0.3, W * 0.05, roof); }
      for (const o of wins) {
        const on = o.type ? t >= o.type.start : t >= first + 0.4, x = o.x - o.w / 2, y = o.y - o.h / 2;
        if (on) { const f = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.w * 0.75); f.addColorStop(0, o.type ? PINK.low : BLUE.mid); f.addColorStop(1, "rgba(7,1,4,0)"); g.globalAlpha = 0.6; g.fillStyle = f; g.fillRect(x - o.w * 0.25, y - o.h * 0.4, o.w * 1.5, o.h * 1.8); g.globalAlpha = 1; }
        g.fillStyle = on ? (o.type ? PINK.mid : BLUE.hi) : "#0b1433"; g.fillRect(x, y, o.w, o.h);
        if (on && o.type) { g.save(); g.translate(o.x, o.y); g.fillStyle = BLACK; draw(g, o.f.cut, o.f.w, o.f.h, t, "punch"); g.restore(); } else if (on) { g.save(); g.beginPath(); g.rect(x, y, o.w, o.h); g.clip(); place(g, lit("backlit", BLUE, { lift: 0.12 }), o.x + Math.sin(age * 0.5) * o.w * 0.04, o.y, { w: o.w * 1.15, h: o.h * 1.15 }); g.restore(); }
        g.fillStyle = BLUE.low; g.fillRect(x - o.w * 0.03, y + o.h, o.w * 1.06, H * 0.014);
      }
      // A car goes by, and its headlights go up over the front of the building.
      const car = (age * 0.55) % 1, cx = lerp(-W * 0.6, W * 1.6, car), beam = W * 0.6; g.save(); g.globalCompositeOperation = "screen"; g.transform(1, 0, -0.35, 1, cx + H * 0.17, 0); const f = g.createLinearGradient(-beam, 0, beam, 0); f.addColorStop(0, "#000"); f.addColorStop(0.3, BLUE.off); f.addColorStop(0.5, BLUE.low); f.addColorStop(0.7, BLUE.off); f.addColorStop(1, "#000"); g.fillStyle = f; g.fillRect(-beam, roof, beam * 2, H); g.restore();
    };
  }

  // Across the country, by train, with her back to us.
  function train(env, words) {
    const { W, H, roll } = env, tall = !wide(env), rows = stack(env, words, tall ? { x: W * 0.1, y: H * 0.1, w: W * 0.8, h: H * 0.38 } : { x: W * 0.08, y: H * 0.11, w: W * 0.56, h: H * 0.5 }, { most: tall ? 4 : 3, quickest: 0.4, enters: ["whip"] }), off = roll() * 9;
    const hill = (g, t, pace, base, high, wave, colour) => { g.fillStyle = colour; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 40; i++) { const x = (i / 40) * W, u = x / (H * wave) + t * pace + off; g.lineTo(x, H * base - H * high * (0.5 + 0.35 * Math.sin(u) + 0.15 * Math.sin(u * 2.3 + 1))); } g.lineTo(W, H); g.fill(); };
    return (g, t, age) => {
      mix(g); const hop = Math.sin(age * 9) * H * 0.0025, m = Math.min(W, H) * 0.045, s = H * (tall ? 0.115 : 0.21);
      g.save(); g.beginPath(); g.roundRect(m, m + hop, W - m * 2, H * (tall ? 0.72 : 0.8), m * 1.6); g.clip(); g.fillStyle = PINK.mid; g.fillRect(0, 0, W, H); g.fillStyle = PINK.hi; g.beginPath(); g.arc(W * (0.8 - age * 0.004), H * (tall ? 0.52 : 0.36), Math.min(W, H) * 0.15, 0, TAU); g.fill();
      hill(g, t, 0.7, 0.7, 0.2, 0.42, PINK.low); hill(g, t, 1.9, 0.8, 0.16, 0.3, BLUE.mid); hill(g, t, 4.4, 0.88, 0.1, 0.22, BLACK); g.fillStyle = "#c01470"; for (let i = -1; i < 3; i++) { const x = W * (((i + 1 - (t * 1.5 + off)) % 3 + 3) % 3 - 0.5) * 1.1; g.fillRect(x, H * 0.02, W * 0.008, H); g.fillRect(x - W * 0.03, H * 0.62, W * 0.068, H * 0.008); }
      rows.forEach((r, i) => printRow(g, env, r, t, BLACK, PINK.low)); g.restore();
      place(g, lit("braid", BLUE), W * (tall ? 0.66 : 0.83), H * 1.06 + hop * 2, { h: H * (tall ? 0.42 : 0.74), ay: 1 });
    };
  }

  // The flag, one third at a time, in the inks we've got.
  function tricolour(env, words) {
    const { W, H, cast } = env, tall = !wide(env), list = beats(words, tall ? 3 : 6, 0.3), sail = (t, k) => Math.sin(t * 3.4 - k * 1.1), each = Math.ceil(list.length / 3), bands = [BLUE.mid, WHITE, PINK.mid], inks = [WHITE, BLACK, BLACK], begin = words[0].start;
    const cols = [0, 1, 2].map((k) => list.slice(k * each, (k + 1) * each)).map((bs, k) => bs.map((b, i) => { const type = setType(b, cast.loud[(i + k) % 2], true), room = (H * 0.92) / bs.length; return { type, y: H * 0.04 + room * (i + 0.5), f: tall ? fit(type, H * 0.86, (W / 3) * 0.72, 1.8) : fit(type, (W / 3) * 0.86, room * 0.8, 2.2) }; }));
    return (g, t) => { mix(g); cols.forEach((c, k) => { const at = c.length ? c[0].type.start : begin + k * 0.3, down = out((t - at + 0.16) / 0.16); if (down <= 0) return; g.fillStyle = bands[k]; g.fillRect((k * W) / 3, 0, W / 3 + 1, H * down); for (const r of c) { g.save(); g.translate(((k + 0.5) * W) / 3 + (tall ? 0 : sail(t, k) * W * 0.008), r.y + sail(t, k) * H * (tall ? 0.022 : 0.012)); if (tall) g.rotate(-Math.PI / 2); g.fillStyle = inks[k]; draw(g, r.f.cut, r.f.w, r.f.h, t, "stamp"); g.restore(); } });
      // The wind gets into it: folds running across, dark side and light side.
      g.save(); g.beginPath(); cols.forEach((c, k) => { const at = c.length ? c[0].type.start : begin + k * 0.3; g.rect((k * W) / 3, 0, W / 3 + 1, H * clamp(out((t - at + 0.16) / 0.16))); }); g.clip(); for (let k = -1; k < 3; k++) { const x = W * (((k + t * 0.62) % 4 + 4) % 4 - 1) * 0.62, w = W * 0.3; for (const [mode, shade, o] of [["multiply", "#5b5470", 0], ["screen", "#5a3550", w * 0.8]]) { g.globalCompositeOperation = mode; const none = mode === "screen" ? "#000" : "#fff", f = g.createLinearGradient(x + o - w * 0.5, 0, x + o + w * 0.5, 0); f.addColorStop(0, none); f.addColorStop(0.5, shade); f.addColorStop(1, none); g.fillStyle = f; g.fillRect(x + o - w * 0.5, 0, w, H); } } g.restore(); };
  }

  // A heart that beats while it's being sung to. If the line ends badly, it goes cold.
  function heart(env, words) {
    const { W, H } = env, tall = !wide(env), s = tall ? W * 0.52 : Math.min(H * 0.6, W * 0.4), last = words[words.length - 1], doomed = /^(dead|die|gone|never)\W*$/i.test(last.text), cy = H * 0.52, rows = stack(env, words, { x: W / 2 - s * (tall ? 0.8 : 0.9), y: cy - s * 0.72, w: s * (tall ? 1.6 : 1.8), h: s * 1.12 }, { most: 3, quickest: 0.5, enters: ["punch"] });
    return (g, t, age) => {
      mix(g); const beat = (age * 1.45) % 1, over = doomed ? clamp((t - last.start) / 0.12) : 0, pulse = 1 + (1 - over) * 0.1 * Math.exp(-beat / 0.16), drop = doomed ? Math.max(0, t - last.start - 0.1) : 0, ink = over > 0.5 ? BLUE : PINK;
      // Every beat goes out as a ring, all the way to the edges, until the line that stops it.
      const run = Math.min(t, doomed ? last.start : 1e9), ph = 2 - ((run * PACE * 0.7) % 2), far = Math.hypot(W, H) / s; for (let k = Math.ceil(far / 0.42); k >= -1; k--) heartAt(g, W / 2, cy + s * 0.04, s * (0.9 + (k + 2 - ph) * 0.42 + Math.exp(-((run * PACE) % 1) * 5) * 0.06), over > 0.5 ? (k & 1 ? BLUE.off : BLUE.low) : k & 1 ? PINK.off : PINK.low);
      g.save(); g.translate(W / 2, cy); g.rotate(over * 0.1 * Math.min(1, drop * 2)); g.save(); g.scale(s * pulse * 1.03, s * pulse * 1.03); const f = g.createRadialGradient(0.3, -0.5, 0.1, 0, 0, 1.35); f.addColorStop(0, ink.hi); f.addColorStop(0.35, ink.mid); f.addColorStop(1, ink.low); g.fillStyle = f; g.fill(HEART); g.restore(); g.translate(-W / 2, -cy); rows.forEach((r) => printRow(g, env, r, t, over > 0.5 ? WHITE : BLACK, ink.low)); g.restore();
    };
  }

  // Her shoes, going off into the distance, all on the beat and each printed in the wrong colour.
  function dance(env, words) {
    const { W, H } = env, tall = !wide(env), rows = stack(env, words, { x: W * 0.05, y: H * 0.05, w: W * 0.9, h: H * (tall ? 0.4 : 0.38) }, { most: tall ? 4 : 2, quickest: 0.36 }), n = 7;
    return (g, t, age) => {
      mix(g); const f = g.createLinearGradient(0, H * 0.5, 0, H); f.addColorStop(0, BLACK); f.addColorStop(1, BLUE.off); g.fillStyle = f; g.fillRect(-W, H * 0.5, W * 3, H);
      for (let i = n - 1; i >= 0; i--) {
        const z = 1 / (1 + i * 0.42), h = H * (tall ? 0.36 : 0.56) * z, x = lerp(W * 0.02, W * (tall ? 0.6 : 0.76), z ** 0.8), y = lerp(H * 0.56, H * 0.98, z), beat = t * 2.6 - i * 0.28, tap = Math.abs(Math.sin(beat * Math.PI / 2)), flip = Math.floor(beat / 2) % 2 === 0;
        place(g, plate("heel", i % 2 ? [BLUE.low, BLUE.mid, BLUE.hi, WHITE] : [PINK.low, PINK.mid, PINK.hi, WHITE], { contrast: 1.6, dots: 3 }), x + (flip ? 0.03 : -0.03) * W * z, y - tap * h * 0.16, { h, ay: 1, turn: (flip ? 1 : -1) * tap * 0.22, flip: i % 2 === 1 });
      }
      print(g, env, rows, t, 1);
    };
  }

  // A French exit. No goodbye; she's out of the frame, the door swings to, and her sunglasses are still here.
  function leaving(env, words, { shot }) {
    const { W, H, cast } = env, tall = !wide(env), long = shot.until - shot.from, walk = Math.min(long * 0.62, 22), dh = H * (tall ? 0.42 : 0.6), dw = Math.min(dh * 0.46, W * 0.5), dx = W * (tall ? 0.5 : 0.62), floor = H * (tall ? 0.62 : 0.74);
    const fin = fit(setType([{ text: "FIN", start: 0, end: 0.1 }], cast.loud[0], true), W * (tall ? 0.6 : 0.34), H * (tall ? 0.09 : 0.24), 1.4), gx = W * (tall ? 0.5 : 0.45), gy = H * (tall ? 0.79 : 0.875);
    // The last word is heard out before FIN comes up. With no time left for both, FIN is the one that goes.
    const sung = words.length ? words[words.length - 1].end + 0.9 : -1e9, finAt = Math.max(shot.until - 6, shot.from + walk, sung), room = finAt < shot.until - 1.4;
    return (g, t, age) => {
      mix(g); const shut = inOut((age - walk) / 3) * 0.86, w = dw * (1 - shut), left = dx + dw / 2 - w;
      const f = g.createLinearGradient(0, floor, 0, H); f.addColorStop(0, BLUE.mid); f.addColorStop(1, BLUE.off); g.fillStyle = f; g.beginPath(); g.moveTo(left, floor); g.lineTo(dx + dw / 2, floor); g.lineTo(dx + dw * (tall ? 1.1 : 0.4), H * 1.1); g.lineTo(lerp(dx - dw * (tall ? 1.4 : 2.9), dx + dw * 0.1, shut), H * 1.1); g.fill();
      const l = g.createLinearGradient(0, floor - dh, 0, floor); l.addColorStop(0, BLUE.mid); l.addColorStop(1, BLUE.hi); g.fillStyle = l; g.fillRect(left, floor - dh, w, dh);
      const seen = clamp((age - walk * 0.3) / 1.5); if (seen) { g.globalAlpha = seen; place(g, plate("wayfarer", [BLACK, PINK.low, PINK.hi, WHITE], { contrast: 1.5, dots: 3 }), gx, gy, { w: Math.min(W * 0.5, H * 0.42), turn: 0.05 }); g.globalAlpha = 1; }
      const gone = clamp(age / (walk * 0.42)); if (gone < 1) { const step = age * 4, h = H * (tall ? 0.62 : 1.05); place(g, lit("braid"), lerp(W * (tall ? 0.5 : 0.34), W + h * 0.45, gone ** 1.7), H * (tall ? 0.72 : 0.6) - Math.abs(Math.sin(step)) * h * 0.018, { h, turn: Math.sin(step) * 0.02 }); }
      if (room && t > finAt) { g.save(); g.translate(W * (tall ? 0.5 : 0.24), H * (tall ? 0.1 : 0.34)); g.fillStyle = PINK.mid; draw(g, fin.cut, fin.w, fin.h, 1e9); g.restore(); } else subtitle(g, env, words, t, WHITE, H * (tall ? 0.92 : 0.08));
    };
  }

  /* ---------- The script ---------- */

  const SHOWN = ["braid", "rose", "wayfarer", "heel", "nails"];

  const CUES = [
    [/\bdance\b/, "dance", [NIGHT]],
    [/\b(whisper\w*|answer|whatever|even if)\b/, "whisper", [NIGHT, HIS]],
    [/\b(bed|beside)\b/, "bed", [NIGHT]],
    [/\bcountry\b/, "train", [NIGHT]],
    [/\bphone\b/, "cameo", [HERS, HIS], "phone"],
    [/\battention\b/, "lenses", [NIGHT, HERS]],
    [/\b(apartment|streets?|rent)\b/, "facade", [NIGHT]],
    [/\bfrance\b/, "tricolour", [NIGHT]],
    [/\b(dead|puppy|hell)\b/, "heart", [NIGHT]],
  ];

  function script({ lines, roll, duration, title = "Louise", artist = "TV Girl" }) {
    const shots = [], lastSung = lines.map((l) => l.chorus).lastIndexOf(true), names = { n: 0 };
    let ground = NIGHT, plain = 0, seen = 0;
    // Somebody talking before the music gets going.
    const talk = lines.slice(0, 4).findIndex((l, i) => lines[i + 1] && lines[i + 1].start - l.end > 5);
    const pick = (list) => { const other = list.filter((w) => w !== ground); return (ground = roll.pick(other.length ? other : list)); };
    const opening = (from, until) => shots.push({ from, until, scene: "titles", way: (ground = NIGHT), wipe: "cut", words: [], label: `${title} by ${artist}`, title, artist });
    lines.forEach((l, i) => {
      const before = lines[i - 1], from = Math.max(l.start - 0.16, before ? Math.min(before.end, l.start) - 0.04 : -1), said = l.text.toLowerCase(), shot = { from, words: l.words, label: l.label, chorus: l.chorus, wipe: "cut", force: l.chorus ? 1 : 0.7 };
      // After the last chorus there's only the door.
      if (lastSung >= 0 && i > lastSung) return;
      const gap = from - (before ? before.end : 0);
      if (gap > 5 && !shots.some((s) => s.scene === "titles")) opening(before ? before.end + 0.4 : -1, from);
      if (i <= talk && gap <= 5) Object.assign(shot, { scene: "leader", way: (ground = NIGHT) });
      else if (/^\W*louise\b/.test(said) && l.words.length <= 3) Object.assign(shot, { scene: ["name", "sheet", "lenses"][names.n % 3], way: names.n++ % 3 === 2 ? pick([HERS, HIS]) : (ground = NIGHT), wipe: l.opens ? "iris" : "cut" });
      else {
        // The cue can be anywhere in the line, so a line cut into phrases stays in one place.
        const cue = CUES.find(([re]) => re.test(l.label.toLowerCase()));
        if (cue) Object.assign(shot, { scene: cue[1], way: pick(cue[2]), thing: cue[3] });
        else { const at = plain++ % 4; Object.assign(shot, { scene: ["cameo", "card", "cameo", "pair"][at], way: (ground = [NIGHT, HERS, HERS, NIGHT][at]) }); if (at === 1 && plain > 4) shot.way = ground = HIS; if (shot.scene === "cameo") shot.thing = SHOWN[seen++ % SHOWN.length]; }
      }
      if (shots.length && shot.from <= shots[shots.length - 1].from) shot.from = shots[shots.length - 1].from + 0.05;
      shots.push(shot);
    });
    const after = lines.slice(lastSung + 1), end = lastSung >= 0 ? lines[lastSung].end : lines[lines.length - 1].end;
    if (duration - end > 6 || (lastSung >= 0 && after.length)) shots.push({ from: Math.max(end + 0.5, shots[shots.length - 1].from + 0.05), until: Math.max(duration, end + 8), scene: "leaving", way: NIGHT, wipe: "iris", words: (lastSung >= 0 ? after : []).flatMap((l) => l.words.map((w) => ({ ...w, act: undefined }))), label: after.map((l) => l.text).join(" ") || "Fin" });
    return shots;
  }

  return {
    id: "louise", name: "Louise",
    match: (title, artists) => /^louise$/i.test(title) && artists.some((a) => /^tv girl$/i.test(a)),
    casts: [{ loud: ["any", "bowlby"], voice: "any", odd: "any" }],
    hits: ["stamp", "slam", "punch"], knock: 0, shout: 1, gusto: 0.7, grit: 1.7, ways: [NIGHT, HERS, HIS], wipes: ["cut", "iris"], odds: { ribbon: 2 }, titles: ["ribbon", "wheel", "crowd"],
    photos: ["braid", "backlit", "wayfarer", "heel", "rose", "phone", "nails", "palm", "sheets"], inks: INKS, scenes: { leader, titles, card, cameo, pair, name, sheet, lenses, whisper, bed, facade, train, tricolour, heart, dance, leaving }, script,
  };
});
