// "Louise" by TV Girl, as a French New Wave film. She keeps her sunglasses on throughout,
// so nobody finds out who she is, and at the end she leaves without saying goodbye.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp, out, inOut, back, TAU, dice, setType, fit, draw, joltAt, beats, stack, printRow } = kit;

  const [CREAM, PINK, COBALT, RED, NIGHT] = [0, 1, 2, 3, 4];
  const INKS = [
    { ground: "#f3ead6", hero: "#16183a", a: "#df2f22", b: "#2c56cc", mode: "multiply" },
    { ground: "#f6adb8", hero: "#1a1a44", a: "#dc2a20", b: "#ea7f96", mode: "multiply" },
    { ground: "#2145b8", hero: "#fdf1df", a: "#e8392d", b: "#16308a", mode: "screen" },
    { ground: "#dc2f23", hero: "#fff2de", a: "#1c2f8c", b: "#b3211a", mode: "screen" },
    { ground: "#0e1233", hero: "#f7edda", a: "#e6432f", b: "#2a4295", mode: "screen" },
  ];
  const WHITE = "#fdf3e1", INKY = "#14163a", LIPS = "#d5241d", ROSE = "#f6adb8", BLUE = "#2c56cc", SUN = "#f5b83d";

  /* ---------- Her ---------- */

  // Her head is about two units tall, centred on the bridge of her sunglasses.
  const BOB = new Path2D("M0 -1.42C.78 -1.45 1.24 -.95 1.26 -.25C1.28 .25 1.36 .62 1.2 1.02C.96 1.2 .6 1.12 .48 .92L-.48 .92C-.6 1.12 -.96 1.2 -1.2 1.02C-1.36 .62 -1.28 .25 -1.26 -.25C-1.24 -.95 -.78 -1.45 0 -1.42Z");
  const FACE = new Path2D("M-.8 -.5C-.86 .28 -.64 .78 0 1.06C.64 .78 .86 .28 .8 -.5Z");
  const SHADE = new Path2D("M.8 -.5C.86 .28 .64 .78 0 1.06C.3 .72 .5 .3 .46 -.5Z");
  const FRINGE = new Path2D("M-.98 .02C-1.08 -.9 -.55 -1.32 0 -1.32C.55 -1.32 1.08 -.9 .98 .02C.9 -.04 .86 -.2 .83 -.34C.62 -.42 .58 -.3 .5 -.4C.3 -.44 .2 -.32 .08 -.42C-.1 -.45 -.2 -.33 -.36 -.42C-.5 -.44 -.6 -.32 -.83 -.34C-.86 -.2 -.9 -.04 -.98 .02Z");
  const GLOSS = new Path2D("M-.74 -.86C-.5 -1.12 -.2 -1.2 .12 -1.2C-.14 -1.1 -.42 -.96 -.6 -.7Z");
  const LENS = new Path2D("M-.36 -.17C-.12 -.29 .24 -.31 .47 -.32C.45 .02 .36 .3 .05 .32C-.24 .32 -.38 .1 -.36 -.17Z");
  const SHOULDERS = new Path2D("M-.3 1.3C-.8 1.56 -1.62 1.6 -1.95 3.6L1.95 3.6C1.62 1.6 .8 1.56 .3 1.3C.2 1.5 -.2 1.5 -.3 1.3Z");
  const EYES = 0.42; // how far each lens sits from the middle

  // `open` from 0 (closed) to 1 (mid-vowel). One unit is the width of her mouth.
  function mouth(g, open, lips, inside, teeth) {
    const d = 0.3 * open;
    g.fillStyle = inside; g.beginPath(); g.ellipse(0, d * 0.42, 0.4, 0.02 + d * 0.62, 0, 0, TAU); g.fill();
    if (open > 0.12) { g.fillStyle = teeth; g.beginPath(); g.ellipse(0, -0.01, 0.27, 0.03 + 0.05 * open, 0, 0, Math.PI); g.fill(); }
    g.fillStyle = lips;
    g.beginPath(); g.moveTo(-0.5, 0.01); g.bezierCurveTo(-0.3, -0.15, -0.13, -0.27, 0, -0.17); g.bezierCurveTo(0.13, -0.27, 0.3, -0.15, 0.5, 0.01);
    g.bezierCurveTo(0.26, 0.03 - d * 0.35, -0.26, 0.03 - d * 0.35, -0.5, 0.01); g.fill();
    g.beginPath(); g.moveTo(-0.5, 0.01); g.bezierCurveTo(-0.26, 0.05 + d * 1.25, 0.26, 0.05 + d * 1.25, 0.5, 0.01);
    g.bezierCurveTo(0.3, 0.32 + d * 1.35, -0.3, 0.32 + d * 1.35, -0.5, 0.01); g.fill();
  }

  // `look` turns her head a little, -1 to 1. `size` is one unit in pixels.
  function louise(g, { x, y, size, tilt = 0, look = 0, open = 0, swing = 0, hair = INKY, skin = WHITE, shade = ROSE, glass = INKY, shine = BLUE, dress = LIPS, band = LIPS, lips = LIPS, bust = true, lens }) {
    g.save(); g.translate(x, y); g.scale(size, size);
    if (bust) {
      g.save(); g.fillStyle = dress; g.fill(SHOULDERS); g.clip(SHOULDERS); g.fillStyle = skin;
      for (let i = 0; i < 9; i++) g.fillRect(-2.2, 1.78 + i * 0.24, 4.4, 0.1); // a sailor's stripes, naturally
      g.restore();
      g.fillStyle = shade; g.beginPath(); g.moveTo(-0.3, 0.7); g.lineTo(0.3, 0.7); g.lineTo(0.3, 1.31); g.quadraticCurveTo(0, 1.62, -0.3, 1.31); g.fill();
    }
    g.rotate(tilt);
    g.save(); g.transform(1, 0, -swing * 0.09, 1, 0, 0); g.fillStyle = hair; g.fill(BOB); g.restore();
    g.save(); g.translate(look * 0.06, 0);
    g.fillStyle = skin; g.fill(FACE); g.fillStyle = shade; g.fill(SHADE);
    g.save(); g.translate(look * 0.1, 0.64); g.scale(0.62, 0.62); mouth(g, open, lips, "#5a0d16", skin); g.restore();
    g.strokeStyle = shade; g.lineWidth = 0.045; g.lineCap = "round"; g.beginPath(); g.moveTo(look * 0.13 - 0.05, 0.4); g.quadraticCurveTo(look * 0.13 + 0.03, 0.45, look * 0.13 + 0.09, 0.39); g.stroke();
    g.fillStyle = hair; g.fill(FRINGE);
    if (lens) { // close enough to see strands
      g.strokeStyle = shine; g.lineWidth = 0.014; g.beginPath();
      for (let i = -4; i <= 4; i++) { g.moveTo(i * 0.13, -1.25); g.quadraticCurveTo(i * 0.2, -0.85, i * 0.19 + 0.03, -0.5); }
      for (const k of [-1, 1]) for (const e of [0, 0.09, 0.18]) { g.moveTo(k * (0.92 + e), -0.5); g.quadraticCurveTo(k * (0.98 + e), 0.2, k * (0.86 + e), 0.95); }
      g.stroke();
    }
    g.fillStyle = shine; g.fill(GLOSS);
    g.strokeStyle = band; g.lineWidth = 0.12; g.lineCap = "butt"; g.beginPath(); g.moveTo(-1.07, -0.62); g.quadraticCurveTo(0, -1.72, 1.07, -0.62); g.stroke();
    g.translate(look * 0.1, 0);
    g.strokeStyle = glass; g.lineWidth = 0.09; g.beginPath(); g.moveTo(-0.14, -0.08); g.quadraticCurveTo(0, -0.17, 0.14, -0.08); g.stroke();
    for (const side of [-1, 1]) {
      g.save(); g.translate(side * EYES, 0.02); g.scale(side, 1); g.fillStyle = glass; g.fill(LENS);
      if (!lens) { g.clip(LENS); g.fillStyle = shine; g.beginPath(); const s = side * look * 0.25; g.moveTo(-0.2 + s, -0.4); g.lineTo(-0.02 + s, -0.4); g.lineTo(-0.2 + s, 0.4); g.lineTo(-0.38 + s, 0.4); g.fill(); }
      g.restore();
      if (lens) { g.save(); g.translate(side * EYES, 0.02); const clip = new Path2D(); clip.addPath(LENS, new DOMMatrix([0.93 * side, 0, 0, 0.93, 0, 0])); lens(g, side, clip); g.restore(); }
    }
    g.restore(); g.restore();
  }

  // Sunglasses on their own, folded flat on something.
  function glasses(g, x, y, size, colour, shine) {
    g.save(); g.translate(x, y); g.scale(size, size * 0.8); g.rotate(-0.12); g.strokeStyle = g.fillStyle = colour; g.lineWidth = 0.09;
    g.beginPath(); g.moveTo(-0.14, -0.08); g.quadraticCurveTo(0, -0.17, 0.14, -0.08); g.moveTo(-0.85, -0.25); g.lineTo(0.5, -0.52); g.moveTo(0.85, -0.25); g.lineTo(-0.4, -0.6); g.stroke();
    for (const side of [-1, 1]) { g.save(); g.translate(side * EYES, 0.02); g.scale(side, 1); g.fillStyle = colour; g.fill(LENS); g.clip(LENS); g.fillStyle = shine; g.fillRect(-0.22, -0.4, 0.13, 0.8); g.restore(); }
    g.restore();
  }

  /* ---------- Helpers ---------- */

  const mix = (g) => (g.globalCompositeOperation = "source-over");
  const wide = (env) => env.W > env.H * 0.95;
  // What colour lettering goes where: every ground here has three inks that read on it.
  const tints = (way) => (way === INKS[CREAM] ? [INKY, LIPS, BLUE] : way === INKS[PINK] ? [INKY, "#c01d16", INKY] : way === INKS[NIGHT] ? [WHITE, ROSE, SUN] : [WHITE, WHITE, SUN]);
  const spoken = (words, t) => { let j = 0; for (const w of words) if (t >= w.start - 0.03) j = Math.max(0, Math.min(1, (w.end - t) / 0.16 + 0.25)) * clamp((t - w.start + 0.03) / 0.06); return j; };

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
    const { W, H, way } = env;
    return (g, t, age) => {
      mix(g); const R = Math.min(W, H) * 0.36, a = ((age % 2) / 2) * TAU;
      g.fillStyle = way.b; g.beginPath(); g.moveTo(W / 2, H * 0.45); g.arc(W / 2, H * 0.45, Math.hypot(W, H), -Math.PI / 2, -Math.PI / 2 + a); g.fill();
      g.strokeStyle = way.hero; g.lineWidth = Math.max(2, R * 0.018); g.beginPath(); g.moveTo(0, H * 0.45); g.lineTo(W, H * 0.45); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke();
      for (const r of [1, 0.86]) { g.beginPath(); g.arc(W / 2, H * 0.45, R * r, 0, TAU); g.stroke(); }
      louise(g, { x: W / 2, y: H * 0.45, size: R * 0.46, bust: false, look: Math.sin(age * 0.9), swing: Math.sin(age * 1.8) * 0.4, open: 0, shine: BLUE });
      g.fillStyle = way.ground; g.fillRect(0, H * 0.84, W, H * 0.2);
      subtitle(g, env, words, t, way.hero, H * 0.91);
    };
  }

  // Titles whose letters turn up in alphabetical order, as in "Pierrot le Fou". Then so does she.
  function titles(env, _w, { shot }) {
    const { W, H, way, cast } = env, wideOne = wide(env), length = shot.until - shot.from;
    const rows = [shot.title, shot.artist].map((x) => x.toUpperCase().split("")), most = Math.max(...rows.map((r) => r.length));
    const order = [...new Set(rows.flat().filter((c) => c.trim()))].sort();
    const cw = (W * 0.94) / most, ch = Math.min(H * (wideOne ? 0.36 : 0.17), cw * 1.7);
    const letters = rows.flatMap((r, y) => r.map((c, x) => ({ c, x: W / 2 + (x - (r.length - 1) / 2) * cw, y: (wideOne ? H * 0.5 : H * 0.23) + (y - 0.5) * ch * 1.12, row: y, at: order.indexOf(c) / order.length })))
      .filter((l) => l.c.trim()).map((l) => ({ ...l, f: fit(setType([{ text: l.c, start: 0, end: 0.1 }], cast.loud[0], true), cw * 0.84, ch * 0.9, 1.5) }));
    return (g, t, age) => {
      mix(g); const p = age / Math.max(1, length * 0.55), rise = back((age - length * 0.6) / 0.7);
      for (const l of letters) if (p >= l.at + 0.04) { g.save(); g.translate(l.x, l.y); g.fillStyle = l.row ? ROSE : (l.x * 7 | 0) % 3 ? WHITE : way.a; draw(g, l.f.cut, l.f.w, l.f.h, 1e9); g.restore(); }
      // On a wide screen there's a gap between "TV" and "GIRL" just her size.
      const gap = rows[1].indexOf(" "), fits = wideOne && gap > 0;
      if (age > length * 0.6) {
        const s = fits ? cw * 0.4 : H * (wideOne ? 0.2 : 0.17), x = fits ? W / 2 + (gap - (rows[1].length - 1) / 2) * cw : W / 2, y = lerp(H * 1.5, fits ? H * 0.5 + ch * 0.5 : H * 0.68, rise);
        if (!fits) { g.fillStyle = SUN; g.beginPath(); g.arc(x, y, s * 1.72, 0, TAU); g.fill(); }
        louise(g, { x, y, size: s, hair: fits ? "#2b3f94" : INKY, glass: INKY, shine: fits ? ROSE : BLUE, bust: !fits, look: Math.sin(age * 1.3), swing: Math.sin(age * 2.6) * 0.5, tilt: Math.sin(age * 0.8) * 0.05 });
      }
    };
  }

  // Lettering set tight and hard, the way Godard did his title cards. Each row has its own ink.
  function card(env, words) {
    const { W, H, way, roll } = env, inks = tints(way), first = Math.floor(roll() * 3), tall = !wide(env);
    const rows = stack(env, words, { x: W * 0.05, y: H * (tall ? 0.14 : 0.06), w: W * 0.9, h: H * (tall ? 0.72 : 0.88) }, { most: tall ? 5 : 3, quickest: 0.4, enters: ["stamp", "slam"] });
    return (g, t) => { mix(g); rows.forEach((r, i) => printRow(g, env, r, t, inks[(i + first) % 3], way.b)); };
  }

  // Her on one side, the words on the other. She glances over when one lands.
  function cameo(env, words) {
    const { W, H, way, roll } = env, tall = !wide(env), left = roll() < 0.5, inks = tints(way), pale = way !== INKS[COBALT] && way !== INKS[NIGHT];
    const rows = stack(env, words, tall ? { x: W * 0.05, y: H * 0.04, w: W * 0.9, h: H * 0.46 } : { x: left ? W * 0.45 : W * 0.04, y: H * 0.08, w: W * 0.51, h: H * 0.84 }, { most: 4, quickest: 0.4 });
    const size = tall ? Math.min(W * 0.29, H * 0.155) : H * 0.265, x = tall ? W / 2 : W * (left ? 0.21 : 0.79), y = tall ? H * 0.735 : H * 0.44, towards = tall ? 0 : left ? 1 : -1;
    return (g, t, age) => {
      mix(g); const jolt = joltAt(words, t);
      g.fillStyle = way === INKS[RED] ? ROSE : way === INKS[PINK] ? way.a : pale ? ROSE : way.a; g.beginPath(); g.arc(x, y, size * 1.72 * out(age / 0.35), 0, TAU); g.fill();
      louise(g, { x, y, size, look: lerp(-towards * 0.6, towards, clamp(age * 1.4)) + (tall ? Math.sin(age * 1.1) : 0), swing: Math.sin(age * 2.6) * 0.5 + jolt * 0.6, tilt: Math.sin(age * 1.3) * 0.05 + towards * 0.04, dress: way === INKS[RED] || way === INKS[PINK] ? BLUE : LIPS, band: way === INKS[PINK] || way === INKS[RED] ? WHITE : LIPS });
      rows.forEach((r, i) => printRow(g, env, r, t, inks[i % 3], way.b));
    };
  }

  // Her name. First enormous, with her in front of it; the echo comes back in other inks.
  function name(env, words) {
    const { W, H, way, cast } = env, tall = !wide(env), type = setType(words.slice(0, 1), cast.voice, false), echo = words.slice(1);
    const w = W * 0.96, f = fit(type, w, H * (tall ? 0.24 : 0.66), 1.25), inks = [way.a === ROSE ? LIPS : WHITE, SUN, ROSE];
    const again = echo.length ? setType(echo, cast.voice, false).cuts[0] : null, y0 = tall ? H * 0.2 : H * 0.44;
    return (g, t, age) => {
      mix(g); const jolt = joltAt(words, t), start = words[0].start;
      if (again) for (let i = 3; i > 0; i--) {
        const since = t - echo[0].start - (i - 1) * 0.13;
        if (since <= 0) continue;
        g.save(); g.translate(W / 2, y0 + i * f.h * (tall ? 0.42 : 0.2) * out(since / 0.25)); g.fillStyle = inks[i % 3]; draw(g, type.cuts[0], f.w, f.h, 1e9); g.restore();
      }
      g.save(); g.translate(W / 2, y0); g.fillStyle = way.hero; draw(g, type.cuts[0], f.w, f.h, t, "slam"); g.restore();
      const s = H * (tall ? 0.15 : 0.25), up = back((t - start + 0.1) / 0.4);
      louise(g, { x: W / 2, y: lerp(H * 1.7, H * (tall ? 0.72 : 0.64), up), size: s, look: Math.sin(age * 1.6), swing: Math.sin(age * 3) * 0.6 + jolt, tilt: Math.sin(age * 1.5) * 0.08, dress: way === INKS[RED] ? BLUE : LIPS });
    };
  }

  // A contact sheet. Every frame is her, and none of them helps.
  function sheet(env, words) {
    const { W, H, way, roll, cast } = env, tall = !wide(env), cols = tall ? 2 : 4, rows = tall ? 4 : 2, gap = Math.min(W, H) * 0.018, cw = (W - gap * (cols + 1)) / cols, ch = (H - gap * (rows + 1)) / rows;
    const papers = [ROSE, SUN, BLUE, LIPS, WHITE], start = words[0].start, long = Math.max(1, words[words.length - 1].end - start);
    const cells = Array.from({ length: cols * rows }, (_, i) => ({ x: gap + (i % cols) * (cw + gap), y: gap + Math.floor(i / cols) * (ch + gap), paper: papers[(i * 2 + Math.floor(i / cols)) % 5], look: roll() * 2 - 1, tilt: (roll() - 0.5) * 0.4, zoom: 0.8 + roll() * 0.75, open: roll() < 0.3 ? 0.7 : 0 }));
    const order = cells.map((_, i) => i).sort(() => roll() - 0.5), type = setType(words, cast.voice, false).cuts[0], f = fit({ cut: () => type }, W * 0.94, H * (tall ? 0.16 : 0.34), 1.3);
    return (g, t, age) => {
      mix(g);
      order.forEach((n, k) => {
        const c = cells[n], since = t - start + 0.16 - (k / order.length) * long * 0.8;
        if (since < 0) return;
        g.save(); g.beginPath(); g.rect(c.x, c.y, cw, ch); g.clip(); g.fillStyle = c.paper; g.fillRect(c.x, c.y, cw, ch);
        const own = c.paper === LIPS; louise(g, { x: c.x + cw / 2, y: c.y + ch * 0.46, size: Math.min(cw, ch) * 0.3 * c.zoom, look: c.look + Math.sin(age * 1.2 + n) * 0.4, tilt: c.tilt, open: c.open, swing: Math.exp(-since * 3) * Math.sin(since * 14), dress: own ? BLUE : LIPS, band: own ? WHITE : LIPS, shine: c.paper === BLUE ? LIPS : BLUE });
        g.restore();
      });
      g.save(); g.translate(W / 2, H / 2); g.rotate(-0.045); const pad = f.h * 0.16;
      if (t >= start - 0.1) { g.fillStyle = way.ground; g.fillRect(-W, -f.h / 2 - pad, W * 2, f.h + pad * 2); g.fillStyle = way.hero; draw(g, type, f.w, f.h, t, "stamp"); }
      g.restore();
    };
  }

  // So close that the words are only reflections in her sunglasses.
  function lenses(env, words) {
    const { W, H, cast } = env, tall = !wide(env), list = beats(words, 6, 0.4), cut = Math.max(1, Math.ceil(list.length / 2)), sides = [list.slice(0, cut), list.slice(cut)].filter((x) => x.length);
    const size = tall ? W * 1.02 : Math.min(W * 0.5, H * 0.9);
    const sets = sides.map((bs) => { const h = 0.44 / bs.length; return bs.map((b, i) => { const mid = (i - (bs.length - 1) / 2) * h; return { type: setType(b, cast.loud[i % 2], true), y: mid, h: h * 0.82, w: 0.6 - Math.max(0, mid) * 0.7 }; }).map((r) => ({ ...r, f: fit(r.type, r.w * 1000, r.h * 1000, 1.6) })); });
    const turn = sides[1] ? sides[1][0][0].start : 1e9;
    return (g, t, age) => {
      mix(g); const pan = tall ? lerp(EYES, -EYES, sides.length > 1 ? inOut((t - turn + 0.35) / 0.4) : 0) : 0;
      louise(g, { x: W / 2 + pan * size, y: H * (tall ? 0.42 : 0.46), size, tilt: Math.sin(age * 0.6) * 0.015, open: 0, swing: Math.sin(age) * 0.2, lens(g, side, clip) {
        g.clip(clip); g.fillStyle = "#1b2f86"; g.fill(clip);
        g.fillStyle = "#2c49b4"; g.beginPath(); const s = Math.sin(age * 0.7) * 0.08; g.moveTo(0.2 + s, -0.5); g.lineTo(0.44 + s, -0.5); g.lineTo(0.12 + s, 0.5); g.lineTo(-0.12 + s, 0.5); g.fill();
        const set = sets[side < 0 ? 0 : 1];
        if (set) for (const r of set) { g.save(); g.translate(side * 0.045, r.y - 0.01); g.scale(0.001, 0.001); g.fillStyle = WHITE; draw(g, r.f.cut, r.f.w, r.f.h, t, "punch"); g.restore(); }
      } });
    };
  }

  // Whispered. Only her mouth, and what comes out of it.
  function lips(env, words) {
    const { W, H, way } = env, tall = !wide(env), inks = tints(way), rows = stack(env, words, tall ? { x: W * 0.05, y: H * 0.05, w: W * 0.9, h: H * 0.5 } : { x: W * 0.47, y: H * 0.08, w: W * 0.49, h: H * 0.84 }, { most: 4, quickest: 0.4, enters: ["punch"] });
    const mx = tall ? W / 2 : W * 0.235, my = tall ? H * 0.76 : H * 0.47, size = tall ? W * 0.82 : W * 0.4;
    return (g, t, age) => {
      mix(g); const open = spoken(words, t);
      g.save(); g.translate(mx, my + Math.sin(age * 1.4) * H * 0.006); g.rotate(-0.05); g.scale(size, size * (1 + 0.04 * open)); mouth(g, 0.12 + 0.88 * open, way === INKS[RED] ? "#8f120f" : LIPS, "#3d0711", WHITE);
      g.fillStyle = "rgba(255,255,255,.75)"; g.beginPath(); g.ellipse(-0.13, 0.15 + open * 0.29, 0.1, 0.022, 0.12, 0, TAU); g.fill(); g.restore();
      rows.forEach((r, i) => printRow(g, env, r, t, inks[i % 3], way.b));
    };
  }

  // From the ceiling. The words are the blanket, and there's a careful gap between the pillows.
  function bed(env, words) {
    const { W, H, cast } = env, tall = !wide(env), top = H * (tall ? 0.3 : 0.36), list = beats(words, tall ? 5 : 3, 0.4), h = (H * 0.97 - top) / list.length, side = W * (tall ? 0.03 : 0.1);
    const stripes = [LIPS, WHITE, BLUE], rows = list.map((b, i) => { const type = setType(b, cast.loud[i % 2], true); return { type, f: fit(type, (W - side * 2) * 0.93, h * 0.78, 1.7), paper: stripes[i % 3], ink: i % 3 === 1 ? INKY : WHITE }; });
    const head = Math.min(top * 0.31, W * 0.12);
    return (g, t, age) => {
      mix(g); g.fillStyle = "#c9ccdf"; g.fillRect(side * 0.4, 0, W - side * 0.8, H * 1.1);
      const inn = inOut((age - 0.1) / 0.7), breath = Math.sin(age * 1.5);
      for (const s of [-1, 1]) { g.fillStyle = WHITE; g.beginPath(); g.roundRect(W / 2 + s * W * 0.225 - W * 0.19, top * 0.12, W * 0.38, top * 0.78, head * 0.5); g.fill(); }
      // He faces the wall.
      g.save(); g.translate(W * 0.755, top * 0.53); g.rotate(0.25); g.fillStyle = "#8a4b2a"; g.beginPath(); g.ellipse(0, 0, head * 0.86, head * 0.98, 0, 0, TAU); g.fill(); g.fillStyle = ROSE; g.beginPath(); g.ellipse(head * 0.05, head * 0.98, head * 0.36, head * 0.3, 0, 0, TAU); g.ellipse(-head * 0.88, head * 0.15, head * 0.15, head * 0.24, 0, 0, TAU); g.fill(); g.restore();
      louise(g, { x: lerp(-W * 0.2, W * 0.285, inn), y: top * 0.53, size: head * 0.78, tilt: lerp(-0.5, 0.16, inn), look: 1, bust: false, swing: 0.4 * (1 - inn) });
      rows.forEach((r, i) => {
        const y = top + i * h, lift = Math.sin(age * 1.5 - i * 0.5) * H * 0.004;
        g.fillStyle = r.paper; g.beginPath(); g.moveTo(side, y + lift);
        g.quadraticCurveTo(W * 0.28, y + lift - (i ? 0 : h * 0.07 * (1.2 + 0.3 * breath)), W / 2, y + lift); g.quadraticCurveTo(W * 0.74, y + lift - (i ? 0 : h * 0.09), W - side, y + lift); g.lineTo(W - side, y + h * 1.1); g.lineTo(side, y + h * 1.1); g.fill();
        g.save(); g.translate(W / 2, y + h * 0.53 + lift); g.fillStyle = r.ink; draw(g, r.f.cut, r.f.w, r.f.h, t, "stamp"); g.restore();
      });
    };
  }

  // The same apartment. A window lights up for every word, and one of them is hers.
  function facade(env, words) {
    const { W, H, cast, roll } = env, tall = !wide(env), list = beats(words, tall ? 6 : 8, 0.3), floors = tall ? Math.min(4, list.length) : Math.min(3, Math.ceil(list.length / 2)), sizes = list.map((b) => b.reduce((n, w) => n + w.text.length, 0) + 2);
    const total = sizes.reduce((a, b) => a + b, 0), per = Array.from({ length: floors }, () => []);
    let run = 0;
    list.forEach((b, i) => { per[Math.min(floors - 1, Math.floor(((run + sizes[i] / 2) / total) * floors))].push({ b, size: sizes[i] }); run += sizes[i]; });
    const roof = H * 0.13, fh = (H - roof) / (floors + (tall ? 0.9 : 0.5)), x0 = W * 0.04, bw = W * 0.92, wins = [], hers = Math.floor(roll() * floors), used = per.filter((p) => p.length);
    used.forEach((p, y) => {
      const extra = y === Math.min(hers, used.length - 1) ? 4.5 : 0, sum = p.reduce((n, q) => n + q.size, 0) + extra, slots = p.map((q) => ({ ...q })); if (extra) slots.splice(roll() < 0.5 ? 0 : slots.length, 0, { size: extra });
      let x = x0; for (const q of slots) { const w = (q.size / sum) * bw, type = q.b && setType(q.b, cast.loud[y % 2], true); wins.push({ x: x + w / 2, y: roof + fh * (y + 0.52), w: w * 0.72, h: fh * 0.66, type, f: type && fit(type, w * 0.65, fh * 0.52, 1.8) }); x += w; }
    });
    const first = words[0].start;
    return (g, t, age) => {
      mix(g); g.fillStyle = "#2b3f94"; g.fillRect(0, roof, W, H);
      g.fillStyle = "#1a2660"; g.beginPath(); g.moveTo(0, roof); g.lineTo(W * 0.03, roof * 0.35); g.lineTo(W * 0.97, roof * 0.35); g.lineTo(W, roof); g.fill();
      for (const c of [0.16, 0.48, 0.8]) { g.fillRect(W * c, roof * 0.08, W * 0.05, roof * 0.4); g.fillStyle = LIPS; for (const k of [0, 0.02, 0.04]) g.fillRect(W * (c + k), -roof * 0.04, W * 0.01, roof * 0.13); g.fillStyle = "#1a2660"; }
      g.fillStyle = WHITE; g.fillRect(0, roof - H * 0.006, W, H * 0.012);
      for (let i = 1; i <= floors; i++) { g.fillStyle = "#22347f"; g.fillRect(0, roof + fh * i - H * 0.004, W, H * 0.008); }
      for (const o of wins) {
        const on = o.type ? t >= o.type.start : t >= first + 0.4, left = o.x - o.w / 2, topY = o.y - o.h / 2, shut = Math.min(o.w * 0.17, W * 0.05);
        g.fillStyle = "#c9302a"; g.fillRect(left - shut, topY, shut * 0.9, o.h); g.fillRect(left + o.w + shut * 0.1, topY, shut * 0.9, o.h);
        g.fillStyle = "#8f1e1b"; for (let k = 1; k < 8; k++) { g.fillRect(left - shut, topY + (o.h * k) / 8, shut * 0.9, o.h * 0.012); g.fillRect(left + o.w + shut * 0.1, topY + (o.h * k) / 8, shut * 0.9, o.h * 0.012); }
        g.fillStyle = on ? (o.type ? SUN : ROSE) : "#121a49"; g.fillRect(left, topY, o.w, o.h);
        if (on && o.type) { g.save(); g.translate(o.x, o.y); g.fillStyle = INKY; draw(g, o.f.cut, o.f.w, o.f.h, t, "punch"); g.restore(); }
        if (on && !o.type) { g.save(); g.beginPath(); g.rect(left, topY, o.w, o.h); g.clip(); louise(g, { x: o.x, y: o.y + o.h * 0.06, size: Math.min(o.w, o.h) * 0.3, look: Math.sin(age * 0.9), swing: Math.sin(age * 1.7) * 0.3 }); g.restore(); }
        g.fillStyle = WHITE; g.fillRect(left - shut * 0.5, topY + o.h, o.w + shut, H * 0.012);
      }
    };
  }

  // Across the country, by train, with her back to us.
  function train(env, words) {
    const { W, H, roll } = env, tall = !wide(env), rows = stack(env, words, tall ? { x: W * 0.1, y: H * 0.1, w: W * 0.8, h: H * 0.38 } : { x: W * 0.08, y: H * 0.11, w: W * 0.56, h: H * 0.5 }, { most: tall ? 4 : 3, quickest: 0.4, enters: ["whip"] }), off = roll() * 9;
    const hill = (g, t, pace, base, high, wave, colour) => { g.fillStyle = colour; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 40; i++) { const x = (i / 40) * W, u = x / (H * wave) + t * pace + off; g.lineTo(x, H * base - H * high * (0.5 + 0.35 * Math.sin(u) + 0.15 * Math.sin(u * 2.3 + 1))); } g.lineTo(W, H); g.fill(); };
    return (g, t, age) => {
      mix(g); const hop = Math.sin(age * 9) * H * 0.0025, m = Math.min(W, H) * 0.045;
      g.save(); g.beginPath(); g.roundRect(m, m + hop, W - m * 2, H * (tall ? 0.72 : 0.8), m * 1.6); g.clip();
      g.fillStyle = ROSE; g.fillRect(0, 0, W, H); g.fillStyle = WHITE; g.beginPath(); g.arc(W * (0.8 - age * 0.004), H * (tall ? 0.5 : 0.36), Math.min(W, H) * 0.14, 0, TAU); g.fill();
      hill(g, t, 0.25, 0.76, 0.16, 0.42, "#ea7f96"); hill(g, t, 0.7, 0.84, 0.14, 0.3, LIPS); hill(g, t, 1.7, 0.9, 0.09, 0.22, "#7f1420");
      g.fillStyle = "#c8596f"; for (let i = -1; i < 3; i++) { const x = W * (((i + 1 - (t * 0.75 + off)) % 3 + 3) % 3 - 0.5) * 1.1; g.fillRect(x, H * 0.02, W * 0.008, H); g.fillRect(x - W * 0.03, H * 0.62, W * 0.068, H * 0.008); }
      rows.forEach((r) => printRow(g, env, r, t, INKY, WHITE));
      g.restore();
      // From behind she's a bob and a hairband.
      const s = H * (tall ? 0.115 : 0.2), x = W * (tall ? 0.7 : 0.83), y = H * (tall ? 0.79 : 0.72) + hop * 2;
      g.save(); g.translate(x, y); g.scale(s, s); g.save(); g.fillStyle = LIPS; g.fill(SHOULDERS); g.clip(SHOULDERS); g.fillStyle = WHITE; for (let i = 0; i < 9; i++) g.fillRect(-2.2, 1.78 + i * 0.24, 4.4, 0.1); g.restore();
      g.fillStyle = "#e58d9b"; g.fillRect(-0.3, 0.8, 0.6, 0.62);
      g.rotate(Math.sin(age * 1.2) * 0.04); g.transform(1, 0, -Math.sin(age * 2.1) * 0.04, 1, 0, 0); g.fillStyle = INKY; g.strokeStyle = WHITE; g.lineWidth = 0.05; g.fill(BOB); g.fillRect(-0.7, 0.7, 1.4, 0.36);
      g.strokeStyle = LIPS; g.lineWidth = 0.13; g.beginPath(); g.moveTo(-1.16, -0.55); g.quadraticCurveTo(0, -1.72, 1.16, -0.55); g.stroke(); g.strokeStyle = BLUE; g.lineWidth = 0.06; g.beginPath(); g.moveTo(-0.7, -0.4); g.quadraticCurveTo(-0.85, 0.1, -0.78, 0.7); g.stroke(); g.restore();
    };
  }

  // The flag, one third at a time.
  function flag(env, words) {
    const { W, H, cast } = env, tall = !wide(env), list = beats(words, tall ? 3 : 6, 0.3), each = Math.ceil(list.length / 3), bands = [BLUE, WHITE, LIPS], inks = [WHITE, INKY, WHITE];
    const cols = [0, 1, 2].map((k) => list.slice(k * each, (k + 1) * each)).map((bs, k) => bs.map((b, i) => { const type = setType(b, cast.loud[(i + k) % 2], true), room = (H * 0.92) / bs.length; return { type, y: H * 0.04 + room * (i + 0.5), f: tall ? fit(type, H * 0.86, (W / 3) * 0.72, 1.8) : fit(type, (W / 3) * 0.86, room * 0.8, 2.2) }; }));
    const begin = words[0].start;
    return (g, t) => {
      mix(g);
      cols.forEach((c, k) => {
        const at = c.length ? c[0].type.start : begin + k * 0.3, down = out((t - at + 0.16) / 0.16); if (down <= 0) return;
        g.fillStyle = bands[k]; g.fillRect((k * W) / 3, 0, W / 3 + 1, H * down);
        for (const r of c) { g.save(); g.translate(((k + 0.5) * W) / 3, r.y); if (tall) g.rotate(-Math.PI / 2); g.fillStyle = inks[k]; draw(g, r.f.cut, r.f.w, r.f.h, t, "stamp"); g.restore(); }
      });
    };
  }

  // A heart that beats while it's being sung to. If the line ends badly, so does the heart.
  const HEART = new Path2D("M0 .92C-.35 .6 -1.05 .2 -1.05 -.32C-1.05 -.78 -.72 -.95 -.48 -.95C-.22 -.95 -.06 -.78 0 -.6C.06 -.78 .22 -.95 .48 -.95C.72 -.95 1.05 -.78 1.05 -.32C1.05 .2 .35 .6 0 .92Z");
  function heart(env, words) {
    const { W, H, way } = env, tall = !wide(env), s = tall ? W * 0.52 : Math.min(H * 0.6, W * 0.4), last = words[words.length - 1], doomed = /^(dead|die|gone|never)\W*$/i.test(last.text), pale = way === INKS[RED] ? ROSE : LIPS;
    const cy = H * 0.52, rows = stack(env, words, { x: W / 2 - s * (tall ? 0.8 : 0.9), y: cy - s * 0.72, w: s * (tall ? 1.6 : 1.8), h: s * 1.12 }, { most: 3, quickest: 0.5, enters: ["punch"] });
    return (g, t, age) => {
      mix(g); const beat = (age * 1.45) % 1, over = doomed ? clamp((t - last.start) / 0.12) : 0, pulse = 1 + (1 - over) * 0.06 * Math.exp(-beat / 0.12), drop = doomed ? Math.max(0, t - last.start - 0.1) : 0;
      for (let i = 3; i > 0; i--) { g.save(); g.translate(W / 2, cy); const k = s * (1 + i * 0.23 + 0.05 * Math.sin(age * 2 - i)) * (1 - over * 0.2 * i); g.scale(k, k); g.globalAlpha = 0.28 * (1 - over); g.fillStyle = way === INKS[PINK] || way === INKS[CREAM] ? "#ea7f96" : way.b; g.fill(HEART); g.restore(); }
      g.globalAlpha = 1; g.save(); g.translate(W / 2, cy); g.rotate(over * 0.1 * Math.min(1, drop * 2)); g.save(); g.scale(s * pulse * 1.03, s * pulse * 1.03); g.fillStyle = over > 0.5 ? INKY : pale; g.fill(HEART); g.restore(); g.translate(-W / 2, -cy);
      rows.forEach((r) => printRow(g, env, r, t, pale === ROSE && over <= 0.5 ? INKY : WHITE, over > 0.5 ? LIPS : "#8f120f")); g.restore();
    };
  }

  // A French exit. No goodbye; she just gets smaller. What's left behind catches the light.
  function leaving(env, words, { shot }) {
    const { W, H, cast } = env, tall = !wide(env), long = shot.until - shot.from, walk = Math.min(long * 0.62, 22), dh = H * (tall ? 0.42 : 0.6), dw = Math.min(dh * 0.46, W * 0.5), dx = W * (tall ? 0.5 : 0.62), floor = H * (tall ? 0.62 : 0.74);
    const fin = fit(setType([{ text: "Fin", start: 0, end: 0.1 }], cast.voice, false), W * (tall ? 0.6 : 0.34), H * 0.34, 1), gx = W * (tall ? 0.5 : 0.45), gy = H * (tall ? 0.79 : 0.875);
    return (g, t, age) => {
      mix(g); g.fillStyle = "#1a2154"; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, floor + H * 0.1); g.fillStyle = "#0a0d28"; g.fillRect(-W * 0.1, floor, W * 1.2, H);
      g.fillStyle = "#565cab"; g.beginPath(); g.moveTo(dx - dw / 2, floor); g.lineTo(dx + dw / 2, floor); g.lineTo(dx + dw * (tall ? 1.1 : 0.4), H * 1.05); g.lineTo(dx - dw * (tall ? 1.4 : 2.9), H * 1.05); g.fill();
      g.fillStyle = ROSE; g.fillRect(dx - dw / 2, floor - dh, dw, dh); g.fillStyle = SUN; g.fillRect(dx - dw / 2, floor - dh * 0.12, dw, dh * 0.12);
      const p = clamp(age / walk), z = lerp(1, 0.1, p ** 0.62), step = age * 3.6;
      if (p < 1) {
        g.save(); g.beginPath(); g.rect(-W, -H, W * 3, floor + H * (p < 0.3 ? 2 : 1)); g.clip();
        const s = dh * 0.78 * z, fx = lerp(dx - dw * 0.35, dx, clamp(p * 3)), fy = lerp(H * 1.0, floor - dh * 0.1, out(p * 1.6)); g.translate(fx, fy - Math.abs(Math.sin(step)) * s * 0.015); g.scale(s, s);
        g.fillStyle = INKY; for (const k of [-1, 1]) { const lift = Math.max(0, Math.sin(step + (k > 0 ? Math.PI : 0))) * 0.05; g.fillRect(k * 0.06 - 0.028, -0.36, 0.056, 0.35 - lift); g.fillRect(k * 0.06 - 0.034, -0.03 - lift, 0.068, 0.03); }
        g.fillStyle = LIPS; g.beginPath(); g.moveTo(-0.11, -0.78); g.lineTo(0.11, -0.78); g.lineTo(0.2 + 0.01 * Math.sin(step), -0.28); g.lineTo(-0.2 + 0.01 * Math.sin(step), -0.28); g.fill();
        g.lineWidth = 0.05; g.lineCap = "round"; g.strokeStyle = LIPS; g.beginPath(); g.moveTo(-0.1, -0.74); g.lineTo(-0.17 - 0.02 * Math.sin(step), -0.46); g.moveTo(0.1, -0.74); g.lineTo(0.17 - 0.02 * Math.sin(step), -0.46); g.stroke();
        g.translate(0, -0.89); g.rotate(Math.sin(step) * 0.03); g.scale(0.095, 0.095); g.fillStyle = INKY; g.fill(BOB); g.fillRect(-0.7, 0.7, 1.4, 0.36); g.strokeStyle = WHITE; g.lineWidth = 0.16; g.beginPath(); g.moveTo(-1.16, -0.55); g.quadraticCurveTo(0, -1.72, 1.16, -0.55); g.stroke(); g.restore();
      }
      // The door swings almost shut behind her.
      const shut = inOut((age - walk) / 3) * 0.8; if (shut > 0) { g.fillStyle = "#2c56cc"; g.fillRect(dx - dw / 2, floor - dh, dw * shut, dh); g.fillStyle = "#0a0d28"; g.globalAlpha = shut * 0.55; g.beginPath(); g.moveTo(dx - dw / 2, floor); g.lineTo(dx + dw / 2, floor); g.lineTo(dx + dw * (tall ? 1.1 : 0.4), H * 1.05); g.lineTo(dx - dw * (tall ? 1.4 : 2.9), H * 1.05); g.fill(); g.globalAlpha = 1; }
      g.strokeStyle = WHITE; g.lineWidth = Math.max(2, H * 0.008); g.strokeRect(dx - dw / 2, floor - dh, dw, dh);
      const seen = clamp((age - walk * 0.45) / 1.5); if (seen) { g.globalAlpha = seen; glasses(g, gx, gy, Math.min(W, H) * 0.14, INKY, WHITE); g.globalAlpha = 1; }
      if (age > long - 6 && age > walk) { g.save(); g.translate(W * (tall ? 0.5 : 0.24), H * (tall ? 0.1 : 0.34)); g.fillStyle = WHITE; draw(g, fin.cut, fin.w, fin.h, t - (shot.from + long - 6) - 0.1 > 0 ? 1e9 : -1, "slam"); g.restore(); }
      else subtitle(g, env, words, t, WHITE, H * (tall ? 0.92 : 0.08));
    };
  }

  /* ---------- The script ---------- */

  const CUES = [
    [/\bdance\b/, "ribbon", [COBALT, RED]],
    [/\b(whisper\w*|answer|whatever|even if)\b/, "lips", [PINK, CREAM]],
    [/\b(bed|beside)\b/, "bed", [NIGHT]],
    [/\bcountry\b/, "train", [CREAM]],
    [/\b(phone|attention)\b/, "lenses", [NIGHT]],
    [/\b(apartment|streets?|rent)\b/, "facade", [NIGHT]],
    [/\bfrance\b/, "flag", [CREAM]],
    [/\b(dead|puppy|hell)\b/, "heart", [PINK, CREAM]],
  ];

  function script({ lines, roll, duration, title = "Louise", artist = "TV Girl" }) {
    const shots = [], lastSung = lines.map((l) => l.chorus).lastIndexOf(true), names = { n: 0 };
    let ground = NIGHT, plain = 0;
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
      if (i <= talk && gap <= 5) Object.assign(shot, { scene: "leader", way: (ground = CREAM) });
      else if (/^\W*louise\b/.test(said) && l.words.length <= 3) Object.assign(shot, { scene: ["name", "sheet", "lenses"][names.n++ % 3], way: pick([RED, COBALT]), wipe: l.opens ? "iris" : "cut" });
      else {
        // The cue can be anywhere in the line, so a line cut into phrases stays in one place.
        const cue = CUES.find(([re]) => re.test(l.label.toLowerCase()));
        if (cue) Object.assign(shot, { scene: cue[1], way: pick(cue[2]) });
        else Object.assign(shot, { scene: ["cameo", "card"][plain++ % 2], way: pick([CREAM, PINK, COBALT, RED]) });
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
    casts: [{ loud: ["any", "anton"], voice: "shrikhand", odd: "bodoni" }],
    hits: ["stamp", "slam", "punch"], knock: 0.4, shout: 0.6, gusto: 0.7, grit: 1.2, ways: [CREAM, COBALT, RED], wipes: ["cut", "iris"], odds: { ribbon: 3 }, titles: ["ribbon", "wheel", "crowd"],
    inks: INKS, scenes: { leader, titles, card, cameo, name, sheet, lenses, lips, bed, facade, train, flag, heart, leaving }, script,
  };
});
