// "Louise" by TV Girl, after the band's own covers: black, with people lit out of it in one harsh ink
// each. She's pink and he's blue, as on "Who Really Cares". She's only ever an outline, so nobody
// finds out who she is, and at the end she leaves without saying goodbye.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp, out, inOut, back, TAU, dice, setType, fit, draw, joltAt, beats, stack, printRow } = kit;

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
  const print = (g, env, rows, t, from = 0) => { const c = tints(env); rows.forEach((r, i) => printRow(g, env, r, t, c[(i + from) % 3], slipOf(env))); };

  // A sheet of one ink, badly squared up on the copier, a little uneven across.
  function panel(g, env, ink, inset = 0.035) {
    const { W, H } = env, m = Math.min(W, H) * inset, k = env.lean ? 1 : -1;
    const f = g.createLinearGradient(0, 0, W * 0.8, H); f.addColorStop(0, ink.mid); f.addColorStop(0.45, ink.mid); f.addColorStop(1, ink === PINK ? "#d1167a" : "#143f94");
    g.fillStyle = f; g.beginPath(); g.moveTo(m, m * (1.5 + k * 0.5)); g.lineTo(W - m, m * (1.5 - k * 0.5)); g.lineTo(W - m * 0.8, H - m); g.lineTo(m * 1.3, H - m * 0.9); g.fill();
  }
  const paper = (g, env) => { mix(g); const ink = inkOf(env); if (ink) panel(g, env, ink); };

  /* ---------- Her, and him ---------- */

  // Heads are about two units tall, facing right.
  const HEAD = new Path2D("M-.5 .98C-.8 1.16 -1.12 1.16 -1.36 .98C-1.16 .8 -1.16 .3 -1.13 -.3C-1.06 -1.06 -.48 -1.42 .06 -1.38C.58 -1.34 .88 -.98 .86 -.46C.86 -.3 .82 -.16 .77 -.06C.8 .06 .9 .18 .97 .3C.98 .37 .9 .39 .84 .4C.85 .45 .91 .49 .91 .54C.9 .58 .86 .59 .85 .61C.89 .65 .9 .7 .86 .75C.8 .8 .83 .86 .82 .93C.78 1.08 .58 1.1 .4 1.05C.3 1.02 .22 1 .16 1C.12 1.2 .14 1.36 .22 1.52L-.5 1.52C-.42 1.36 -.42 1.16 -.5 .98Z");
  const HAIR = new Path2D("M.88 -.1C.6 -.16 .5 -.2 .42 -.1C.3 .1 .42 .5 .3 .9C.05 1.12 -.3 1.02 -.5 .98C-.8 1.16 -1.12 1.16 -1.36 .98C-1.16 .8 -1.16 .3 -1.13 -.3C-1.06 -1.06 -.48 -1.42 .06 -1.38C.58 -1.34 .92 -.98 .88 -.1Z");
  const SHOULDERS = new Path2D("M.18 1.36C.34 1.78 1.3 1.76 1.62 3.9L-1.86 3.9C-1.6 1.86 -.66 1.8 -.46 1.36Z");
  const HIM = new Path2D("M-.62 .9C-.7 .5 -1.02 .2 -1 -.35C-.96 -1 -.45 -1.3 .05 -1.26C.55 -1.22 .84 -.9 .82 -.45L.8 -.15C.82 .02 .94 .16 1.02 .3C1.02 .38 .92 .4 .87 .42L.91 .54L.86 .62L.9 .72C.85 .8 .9 .92 .85 1.01C.74 1.15 .5 1.13 .26 1.02L.3 1.6L-.7 1.6C-.62 1.3 -.6 1.1 -.62 .9Z");
  const CROP = new Path2D("M.86 -.42C.5 -.62 .3 -.4 .1 -.36C-.06 -.3 -.02 .1 -.16 .16C-.4 .2 -.5 .6 -.62 .82C-.7 .5 -1.02 .2 -1 -.35C-.96 -1 -.45 -1.3 .05 -1.26C.55 -1.22 .86 -.9 .86 -.42Z");
  const BACK = new Path2D("M0 -1.42C.78 -1.45 1.24 -.95 1.26 -.25C1.28 .25 1.36 .62 1.2 1.02C.96 1.2 .6 1.12 .4 1.06L.34 1.5C.8 1.7 1.62 1.7 1.95 3.9L-1.95 3.9C-1.62 1.7 -.8 1.7 -.34 1.5L-.4 1.06C-.6 1.12 -.96 1.2 -1.2 1.02C-1.36 .62 -1.28 .25 -1.26 -.25C-1.24 -.95 -.78 -1.45 0 -1.42Z");
  const BOB = new Path2D("M0 -1.42C.78 -1.45 1.24 -.95 1.26 -.25C1.28 .25 1.36 .62 1.2 1.02C.6 1.2 -.6 1.2 -1.2 1.02C-1.36 .62 -1.28 .25 -1.26 -.25C-1.24 -.95 -.78 -1.45 0 -1.42Z");
  // Light catching the hair, in clumps, as a photograph would have it.
  const comb = dice(33), STRANDS = [0, 1, 2].map(() => new Path2D()), BACKSTRANDS = [0, 1, 2].map(() => new Path2D());
  for (let i = 0; i < 96; i++) {
    const k = comb() ** 1.3, w = (comb() - 0.5) * 0.1, a = comb() * 0.5, one = STRANDS[i % 3], b = comb() * 2 - 1, end = 0.35 + comb() * 0.65, two = BACKSTRANDS[i % 3];
    one.moveTo(lerp(0.66, -0.2, k), lerp(-0.98, -1.33, k)); one.bezierCurveTo(lerp(0.2, -0.95, k) + w, lerp(-0.7, -0.95, k), lerp(0.02, -1.12, k) + w, lerp(0, -0.1, k), lerp(0.05, -1.16, k) + w * 2, lerp(0.85, 0.84, k) - a);
    two.moveTo(b * 0.3, -1.36); two.bezierCurveTo(b * 1.05, -0.95, b * 1.16 + w, -0.1, b * 1.1 + w, end);
  }
  const sheen = (g, sets, wide) => sets.forEach((p, i) => { g.lineWidth = wide * [0.5, 1.1, 2.2][i]; g.globalAlpha *= [1, 0.75, 0.6][i]; g.stroke(p); });
  const LENS = new Path2D("M-.36 -.17C-.12 -.29 .24 -.31 .47 -.32C.45 .02 .36 .3 .05 .32C-.24 .32 -.38 .1 -.36 -.17Z");
  const HEART = new Path2D("M0 .92C-.35 .6 -1.05 .2 -1.05 -.32C-1.05 -.78 -.72 -.95 -.48 -.95C-.22 -.95 -.06 -.78 0 -.6C.06 -.78 .22 -.95 .48 -.95C.72 -.95 1.05 -.78 1.05 -.32C1.05 .2 .35 .6 0 .92Z");

  // Lit from the front, gone by the back.
  function shade(g, x0, y0, x1, y1, ink, reach = 1) { const f = g.createLinearGradient(x0, y0, x1, y1); f.addColorStop(0, ink.hi); f.addColorStop(0.28 * reach, ink.mid); f.addColorStop(0.66 * reach, ink.low); f.addColorStop(1, ink.off); return f; }

  // `side` is the way they face, 1 or -1. `size` is one unit in pixels. `flat` is a cut-out in a single colour, with `stuff` inside.
  function person(g, { x, y, size, side = 1, tilt = 0, swing = 0, ink = PINK, him = false, bust = true, flat, stuff, light = 1 }) {
    const head = him ? HIM : HEAD;
    g.save(); g.translate(x, y); g.scale(size * side, size);
    if (bust) { g.fillStyle = flat || shade(g, 0.9, 1.4, -0.9, 2.9, ink, light); g.fill(SHOULDERS); if (!flat) { g.save(); g.clip(SHOULDERS); const f = g.createLinearGradient(0, 2, 0, 3.7); f.addColorStop(0, "rgba(7,1,4,0)"); f.addColorStop(1, BLACK); g.fillStyle = f; g.fillRect(-2, 1.3, 4, 3); g.restore(); } }
    g.save(); g.rotate(tilt); g.transform(1, 0, -swing * 0.03, 1, 0, 0);
    g.fillStyle = flat || shade(g, 0.95, 0.1, -0.7, 0.7, ink, light); g.fill(head);
    if (!flat) {
      g.fillStyle = ink.off; g.fill(him ? CROP : HAIR); g.save(); g.clip(him ? CROP : HAIR);
      const f = g.createRadialGradient(0.25, -0.75, 0.05, 0.1, -0.5, 1.5); f.addColorStop(0, ink.mid); f.addColorStop(0.5, ink.low); f.addColorStop(1, ink.off); g.strokeStyle = f; sheen(g, STRANDS, 0.022); g.restore();
    }
    if (stuff) { g.save(); if (bust) { g.save(); g.clip(SHOULDERS); stuff(g); g.restore(); } g.clip(head); stuff(g); g.restore(); }
    g.restore(); g.restore();
  }
  // The back of her head, which is as close as anyone gets.
  function behind(g, { x, y, size, tilt = 0, ink = PINK, flat, side = 1 }) {
    g.save(); g.translate(x, y); g.rotate(tilt); g.scale(size * side, size); g.fillStyle = flat || shade(g, 1.2, -0.8, -1, 1.2, ink, 0.8); g.fill(BACK);
    if (!flat) { g.save(); g.clip(BOB); g.fillStyle = BLACK; g.globalAlpha = 0.55; g.fill(BOB); g.globalAlpha = 1; g.strokeStyle = shade(g, 1, -1, -0.8, 0.8, ink); sheen(g, BACKSTRANDS, 0.022); g.restore(); }
    g.restore();
  }
  function heartAt(g, x, y, s, colour, turn = 0) { g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, s); g.fillStyle = colour; g.fill(HEART); g.restore(); }
  function record(g, x, y, r, turn, body, label) {
    g.save(); g.translate(x, y); g.rotate(turn); g.scale(r, r); g.fillStyle = body; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.strokeStyle = label; g.globalAlpha *= 0.45; g.lineWidth = 0.02;
    for (const q of [0.55, 0.68, 0.8, 0.91]) { g.beginPath(); g.arc(0, 0, q, 0.3, 1.9); g.stroke(); g.beginPath(); g.arc(0, 0, q, 3.44, 5.04); g.stroke(); }
    g.globalAlpha /= 0.45; g.fillStyle = label; g.beginPath(); g.arc(0, 0, 0.36, 0, TAU); g.fill(); g.fillStyle = body; g.beginPath(); g.arc(0.17, 0, 0.05, 0, TAU); g.arc(0, 0, 0.05, 0, TAU); g.fill(); g.restore();
  }
  function glasses(g, x, y, size, colour, shine, tilt = -0.12) {
    g.save(); g.translate(x, y); g.scale(size, size * 0.8); g.rotate(tilt); g.strokeStyle = g.fillStyle = colour; g.lineWidth = 0.09;
    g.beginPath(); g.moveTo(-0.14, -0.08); g.quadraticCurveTo(0, -0.17, 0.14, -0.08); g.moveTo(-0.85, -0.25); g.lineTo(0.5, -0.52); g.moveTo(0.85, -0.25); g.lineTo(-0.4, -0.6); g.stroke();
    for (const side of [-1, 1]) { g.save(); g.translate(side * 0.42, 0.02); g.scale(side, 1); g.fillStyle = colour; g.fill(LENS); g.clip(LENS); g.fillStyle = shine; g.fillRect(-0.22, -0.4, 0.13, 0.8); g.restore(); }
    g.restore();
  }
  // What she's full of, on the covers where it isn't pills.
  const roll0 = dice(21), THINGS = Array.from({ length: 46 }, (_, i) => ({ x: roll0() * 3.2 - 1.7, y: roll0() * 4.6 - 1.4, s: 0.1 + roll0() * 0.1, turn: roll0() * TAU, kind: i % 4 }));
  const things = (one, two, t) => (g) => { for (const o of THINGS) { const y = o.y + Math.sin(t * 1.3 + o.turn) * 0.04, c = o.kind % 2 ? one : two; if (o.kind < 2) heartAt(g, o.x, y, o.s, c, Math.sin(o.turn) * 0.6); else if (o.kind === 2) record(g, o.x, y, o.s, t + o.turn, c, BLACK); else glasses(g, o.x, y, o.s * 1.7, c, BLACK, Math.sin(o.turn) * 0.6); } };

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
      person(g, { x: W / 2, y: y - R * 0.03, size: R * 0.46, bust: false, swing: Math.sin(age * 1.8) * 0.4, tilt: Math.sin(age * 0.9) * 0.05 });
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
      if (age > length * 0.6) person(g, { x, y: lerp(H * 1.5, fits ? H * 0.5 + ch * 0.5 : H * 0.66, rise), size: fits ? cw * 0.4 : H * 0.17, bust: !fits, swing: Math.sin(age * 2.6) * 0.5, tilt: Math.sin(age * 0.8) * 0.05 });
    };
  }

  // Heavy lettering, and the first word down the side the way they set "Natalie Wood".
  function card(env, words) {
    const { W, H, cast, roll } = env, tall = !wide(env), first = words[0], letters = [...first.text.replace(/[^\p{L}\p{N}']/gu, "").toUpperCase()], strip = words.length > 2 && letters.length > 1 && letters.length < 8, sw = strip ? Math.min(W * (tall ? 0.2 : 0.15), H * 0.2) : 0;
    const lh = (H * 0.86) / letters.length, side = strip ? letters.map((c, i) => ({ y: H * 0.07 + lh * (i + 0.5), f: fit(setType([{ text: c, start: first.start, end: first.end }], cast.loud[0], true), sw * 0.8, lh * 0.84, 1.5) })) : [];
    const rows = stack(env, strip ? words.slice(1) : words, { x: W * 0.06 + sw, y: H * (tall ? 0.14 : 0.08), w: W * 0.88 - sw, h: H * (tall ? 0.72 : 0.84) }, { most: tall ? 5 : 3, quickest: 0.4, enters: ["stamp", "slam"] }), from = Math.floor(roll() * 2);
    return (g, t) => { paper(g, env); if (strip) { g.fillStyle = BLACK; g.fillRect(-W, -H, W + W * 0.035 + sw, H * 3); g.fillStyle = env.way === INKS[HIS] ? PINK.mid : BLUE.hi; for (const l of side) { g.save(); g.translate(W * 0.03 + sw / 2, l.y); draw(g, l.f.cut, l.f.w, l.f.h, t, "slam"); g.restore(); } } print(g, env, rows, t, from); };
  }

  // Her on one side, out of the dark, or cut out of a sheet of ink and full of her things.
  function cameo(env, words) {
    const { W, H, roll } = env, tall = !wide(env), left = roll() < 0.5, ink = inkOf(env), rows = stack(env, words, tall ? { x: W * 0.07, y: H * 0.05, w: W * 0.86, h: H * 0.45 } : { x: left ? W * 0.45 : W * 0.06, y: H * 0.09, w: W * 0.49, h: H * 0.82 }, { most: 4, quickest: 0.4 });
    const size = tall ? Math.min(W * 0.31, H * 0.16) : H * 0.29, x = tall ? W / 2 : W * (left ? 0.22 : 0.78), y = tall ? H * 0.735 : H * 0.45;
    return (g, t, age) => {
      paper(g, env); const jolt = joltAt(words, t);
      person(g, { x, y, size, side: left ? 1 : -1, swing: Math.sin(age * 2.6) * 0.5 + jolt * 0.6, tilt: Math.sin(age * 1.3) * 0.05 - 0.03, flat: ink && BLACK, stuff: ink && things(ink === PINK ? BLUE.hi : PINK.hi, WHITE, t) });
      if (ink) { g.fillStyle = BLACK; g.fillRect(-W, H * 0.966, W * 3, H); } // the border's in front of her
      print(g, env, rows, t);
    };
  }

  // Nose to nose, with everything they aren't saying in between.
  function pair(env, words) {
    const { W, H } = env, tall = !wide(env), rows = stack(env, words, tall ? { x: W * 0.06, y: H * 0.05, w: W * 0.88, h: H * 0.5 } : { x: W * 0.3, y: H * 0.1, w: W * 0.4, h: H * 0.8 }, { most: tall ? 4 : 5, quickest: 0.36 }), size = tall ? W * 0.21 : H * 0.3, y = H * (tall ? 0.76 : 0.46);
    return (g, t, age) => { mix(g); const lean = out(age / 1.6), dx = tall ? W * lerp(0.36, 0.24, lean) : W * lerp(0.44, 0.38, lean); person(g, { x: W / 2 + dx, y: y - size * 0.12, size: size * 1.06, side: -1, ink: BLUE, him: true, tilt: 0.05 }); person(g, { x: W / 2 - dx, y, size, swing: Math.sin(age * 2) * 0.4, tilt: Math.sin(age * 1.1) * 0.03 - 0.04 }); print(g, env, rows, t); };
  }

  // Her name, enormous, with her in front of it; the echo comes back in the other ink.
  function name(env, words) {
    const { W, H, cast } = env, tall = !wide(env), type = setType(words.slice(0, 1), cast.loud[0], true), echo = words.slice(1), f = fit(type, W * 0.94, H * (tall ? 0.2 : 0.5), 1.5), y0 = H * (tall ? 0.17 : 0.32), turn = env.phase;
    return (g, t, age) => {
      mix(g); const jolt = joltAt(words, t), s = H * (tall ? 0.16 : 0.26), up = back((t - words[0].start + 0.1) / 0.4), cy = H * (tall ? 0.7 : 0.62);
      rays(g, env, W / 2, cy, turn + age * 0.14, BLUE.low);
      if (echo.length) for (let i = 3; i > 0; i--) { const since = t - echo[0].start - (i - 1) * 0.13; if (since <= 0) continue; g.save(); g.translate(W / 2, y0 + i * f.h * (tall ? 0.5 : 0.26) * out(since / 0.25)); g.fillStyle = [0, BLUE.hi, PINK.low, BLUE.mid][i]; draw(g, f.cut, f.w, f.h, 1e9); g.restore(); }
      g.save(); g.translate(W / 2, y0); g.fillStyle = PINK.mid; draw(g, f.cut, f.w, f.h, t, "slam"); g.restore();
      const from = { x: W / 2, y: lerp(H * 1.7, cy, up), size: s, swing: Math.sin(age * 3) * 0.6 + jolt, tilt: Math.sin(age * 1.5) * 0.08 }; person(g, { ...from, size: s * 1.05, flat: BLACK }); person(g, from);
    };
  }

  // A contact sheet: her outline, the back of her head, her things. None of it helps.
  function sheet(env, words) {
    const { W, H, roll, cast } = env, tall = !wide(env), cols = tall ? 2 : 4, rows = tall ? 4 : 2, gap = Math.min(W, H) * 0.022, cw = (W - gap * (cols + 1)) / cols, ch = (H - gap * (rows + 1)) / rows, start = words[0].start, long = Math.max(1, words[words.length - 1].end - start);
    const kinds = ["lit", "glasses", "cut", "heart", "back", "him", "record", "cut"], cells = kinds.map((shows, i) => ({ shows, x: gap + (i % cols) * (cw + gap), y: gap + Math.floor(i / cols) * (ch + gap), side: roll() < 0.5 ? 1 : -1, tilt: (roll() - 0.5) * 0.26, zoom: 0.85 + roll() * 0.4, ink: (i + Math.floor(i / cols)) % 2 ? BLUE : PINK }));
    const order = cells.map((_, i) => i).sort(() => roll() - 0.5), type = setType(words, cast.loud[0], true), f = fit(type, W * 0.94, H * (tall ? 0.1 : 0.22), 1.5);
    return (g, t, age) => {
      mix(g);
      order.forEach((n, k) => {
        const c = cells[n], since = t - start + 0.16 - (k / order.length) * long * 0.8; if (since < 0) return;
        const x = c.x + cw / 2, y = c.y + ch / 2, u = Math.min(cw, ch), kick = Math.exp(-since * 3) * Math.sin(since * 14), dark = c.shows === "lit" || c.shows === "back" || c.shows === "him", other = c.ink === PINK ? BLUE.hi : PINK.hi;
        g.save(); g.beginPath(); g.rect(c.x, c.y, cw, ch); g.clip(); g.fillStyle = dark ? (c.shows === "him" ? "#0a1026" : "#1c0410") : c.ink.mid; g.fillRect(c.x, c.y, cw, ch);
        if (c.shows === "glasses") glasses(g, x, y, u * 0.44, BLACK, other, c.tilt + kick * 0.2); else if (c.shows === "heart") heartAt(g, x, y, u * 0.34 * (1 + 0.05 * Math.sin(age * 9)), BLACK, c.tilt); else if (c.shows === "record") record(g, x, y, u * 0.42, age * 2, BLACK, other);
        else if (c.shows === "back") behind(g, { x, y: c.y + ch * 0.46, size: u * 0.3 * c.zoom, tilt: c.tilt, side: c.side }); else person(g, { x, y: c.y + ch * 0.45, size: u * 0.31 * c.zoom, side: c.side, tilt: c.tilt, swing: kick, him: c.shows === "him", ink: c.shows === "him" ? BLUE : PINK, flat: dark ? null : BLACK, stuff: c.shows === "cut" && things(other, WHITE, t) });
        g.restore();
      });
      g.save(); g.translate(W / 2, H / 2); g.rotate(-0.045); const pad = f.h * 0.2; if (t >= start - 0.1) { g.fillStyle = BLACK; g.fillRect(-W, -f.h / 2 - pad, W * 2, f.h + pad * 2); g.fillStyle = PINK.hi; draw(g, f.cut, f.w, f.h, t, "stamp"); } g.restore();
    };
  }

  // Her sunglasses, enormous, with the words reflected in them. Nobody's wearing them.
  function lenses(env, words) {
    const { W, H, cast } = env, tall = !wide(env), list = beats(words, 6, 0.4), cut = Math.max(1, Math.ceil(list.length / 2)), sides = [list.slice(0, cut), list.slice(cut)].filter((x) => x.length), size = tall ? W * 1.02 : Math.min(W * 0.52, H * 0.98), ink = inkOf(env);
    const sets = sides.map((bs) => { const h = 0.44 / bs.length; return bs.map((b, i) => { const mid = (i - (bs.length - 1) / 2) * h; return { type: setType(b, cast.loud[i % 2], true), y: mid, h: h * 0.82, w: 0.6 - Math.max(0, mid) * 0.7 }; }).map((r) => ({ ...r, f: fit(r.type, r.w * 1000, r.h * 1000, 1.6) })); }), turn = sides[1] ? sides[1][0][0].start : 1e9;
    return (g, t, age) => {
      paper(g, env); const pan = tall ? lerp(0.42, -0.42, sides.length > 1 ? inOut((t - turn + 0.35) / 0.4) : 0) : 0;
      if (!ink) { const f = g.createRadialGradient(W / 2, H * 0.5, 0, W / 2, H * 0.5, Math.max(W, H) * 0.5); f.addColorStop(0, BLUE.low); f.addColorStop(1, BLACK); g.fillStyle = f; g.fillRect(-W, -H, W * 3, H * 3); }
      g.save(); g.translate(W / 2 + pan * size, H * (tall ? 0.46 : 0.49)); g.rotate(Math.sin(age * 0.8) * 0.03); g.scale(size, size); g.fillStyle = g.strokeStyle = ink ? BLACK : shade(g, 0.8, -0.4, -1.1, 0.4, PINK); g.lineJoin = "round"; g.lineWidth = 0.1; g.beginPath(); g.moveTo(-0.14, -0.08); g.quadraticCurveTo(0, -0.17, 0.14, -0.08); g.stroke();
      for (const side of [-1, 1]) {
        g.save(); g.translate(side * 0.42, 0); g.save(); g.scale(side, 1); g.lineWidth = 0.055; g.fill(LENS); g.stroke(LENS); g.restore(); const clip = new Path2D(); clip.addPath(LENS, new DOMMatrix([0.95 * side, 0, 0, 0.95, 0, 0])); g.clip(clip);
        const sky = g.createLinearGradient(0, -0.32, 0, 0.32), of = ink === PINK ? BLUE : ink === BLUE ? PINK : BLUE; sky.addColorStop(0, of.off); sky.addColorStop(1, of.mid); g.fillStyle = BLACK; g.fill(clip); g.fillStyle = sky; g.fill(clip);
        g.fillStyle = "rgba(255,255,255,.1)"; g.beginPath(); const s = Math.sin(age * 0.7) * 0.08; g.moveTo(0.2 + s, -0.5); g.lineTo(0.44 + s, -0.5); g.lineTo(0.12 + s, 0.5); g.lineTo(-0.12 + s, 0.5); g.fill();
        const set = sets[side < 0 ? 0 : 1]; if (set) for (const r of set) { g.save(); g.translate(side * 0.045, r.y - 0.01); g.scale(0.001, 0.001); g.fillStyle = WHITE; draw(g, r.f.cut, r.f.w, r.f.h, t, "punch"); g.restore(); }
        g.restore();
      }
      g.restore();
    };
  }

  // Whispered: she leans in from the edge, and each word sends out a ripple.
  function whisper(env, words) {
    const { W, H } = env, tall = !wide(env), ink = inkOf(env), rows = stack(env, words, tall ? { x: W * 0.07, y: H * 0.05, w: W * 0.86, h: H * 0.46 } : { x: W * 0.45, y: H * 0.09, w: W * 0.49, h: H * 0.82 }, { most: 4, quickest: 0.4, enters: ["punch"] }), size = tall ? Math.min(W * 0.38, H * 0.18) : H * 0.37, x = tall ? W * 0.3 : W * 0.15, y = H * (tall ? 0.74 : 0.5), mx = x + size * 0.95, my = y + size * 0.55;
    return (g, t, age) => {
      paper(g, env); g.lineCap = "round"; g.strokeStyle = ink ? ink.low : BLUE.mid;
      for (const w of words) { const q = t - w.start; if (q < 0 || q > 1.3) continue; g.globalAlpha = (1 - q / 1.3) ** 0.6; g.lineWidth = size * 0.1 * (1 - q / 1.6); g.beginPath(); g.arc(mx, my, size * (0.3 + q * 2.4), -0.75, 0.6); g.stroke(); }
      g.globalAlpha = 1; person(g, { x: lerp(x - size, x, out(age / 0.5)), y, size, tilt: 0.06 + Math.sin(age * 1.3) * 0.03, swing: Math.sin(age * 2) * 0.4, flat: ink && BLACK }); print(g, env, rows, t);
    };
  }

  // From the ceiling. The words are the blanket, and there's a careful gap between the pillows.
  function bed(env, words) {
    const { W, H, cast } = env, tall = !wide(env), top = H * (tall ? 0.3 : 0.36), list = beats(words, tall ? 5 : 3, 0.4), h = (H * 0.97 - top) / list.length, side = W * (tall ? 0.03 : 0.1), head = Math.min(top * 0.31, W * 0.12);
    const rows = list.map((b, i) => ({ f: fit(setType(b, cast.loud[i % 2], true), (W - side * 2) * 0.93, h * 0.78, 1.7), paper: i % 2 ? BLUE.mid : PINK.mid, ink: i % 2 ? WHITE : BLACK }));
    return (g, t, age) => {
      mix(g); const inn = inOut((age - 0.1) / 0.7), breath = Math.sin(age * 1.5);
      for (const s of [-1, 1]) { const x = W / 2 + s * W * 0.225, f = g.createRadialGradient(x, top * 0.5, 0, x, top * 0.5, W * 0.24); f.addColorStop(0, s < 0 ? PINK.low : BLUE.low); f.addColorStop(1, s < 0 ? PINK.off : BLUE.off); g.fillStyle = f; g.beginPath(); g.roundRect(x - W * 0.19, top * 0.12, W * 0.38, top * 0.78, head * 0.5); g.fill(); }
      person(g, { x: W * 0.755, y: top * 0.5, size: head * 0.78, him: true, ink: BLUE, bust: false, tilt: 0.1 }); // he faces the wall
      person(g, { x: lerp(-W * 0.2, W * 0.265, inn), y: top * 0.5, size: head * 0.78, tilt: lerp(-0.5, 0.1, inn), bust: false, swing: 0.4 * (1 - inn) });
      rows.forEach((r, i) => {
        const y = top + i * h, lift = Math.sin(age * 1.5 - i * 0.5) * H * 0.004; g.fillStyle = r.paper; g.beginPath(); g.moveTo(side, y + lift);
        g.quadraticCurveTo(W * 0.28, y + lift - (i ? 0 : h * 0.07 * (1.2 + 0.3 * breath)), W / 2, y + lift); g.quadraticCurveTo(W * 0.74, y + lift - (i ? 0 : h * 0.09), W - side, y + lift); g.lineTo(W - side, y + h * 1.02); g.lineTo(side, y + h * 1.02); g.fill();
        g.save(); g.translate(W / 2, y + h * 0.53 + lift); g.fillStyle = r.ink; draw(g, r.f.cut, r.f.w, r.f.h, t, "stamp"); g.restore();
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
        if (on && o.type) { g.save(); g.translate(o.x, o.y); g.fillStyle = BLACK; draw(g, o.f.cut, o.f.w, o.f.h, t, "punch"); g.restore(); } else if (on) { g.save(); g.beginPath(); g.rect(x, y, o.w, o.h); g.clip(); person(g, { x: o.x + Math.sin(age * 0.5) * o.w * 0.06, y: o.y + o.h * 0.04, size: Math.min(o.w, o.h) * 0.32, swing: Math.sin(age * 1.7) * 0.3, flat: BLACK }); g.restore(); }
        g.fillStyle = BLUE.low; g.fillRect(x - o.w * 0.03, y + o.h, o.w * 1.06, H * 0.014);
      }
    };
  }

  // Across the country, by train, with her back to us.
  function train(env, words) {
    const { W, H, roll } = env, tall = !wide(env), rows = stack(env, words, tall ? { x: W * 0.1, y: H * 0.1, w: W * 0.8, h: H * 0.38 } : { x: W * 0.08, y: H * 0.11, w: W * 0.56, h: H * 0.5 }, { most: tall ? 4 : 3, quickest: 0.4, enters: ["whip"] }), off = roll() * 9;
    const hill = (g, t, pace, base, high, wave, colour) => { g.fillStyle = colour; g.beginPath(); g.moveTo(0, H); for (let i = 0; i <= 40; i++) { const x = (i / 40) * W, u = x / (H * wave) + t * pace + off; g.lineTo(x, H * base - H * high * (0.5 + 0.35 * Math.sin(u) + 0.15 * Math.sin(u * 2.3 + 1))); } g.lineTo(W, H); g.fill(); };
    return (g, t, age) => {
      mix(g); const hop = Math.sin(age * 9) * H * 0.0025, m = Math.min(W, H) * 0.045, s = H * (tall ? 0.115 : 0.21);
      g.save(); g.beginPath(); g.roundRect(m, m + hop, W - m * 2, H * (tall ? 0.72 : 0.8), m * 1.6); g.clip(); g.fillStyle = PINK.mid; g.fillRect(0, 0, W, H); g.fillStyle = PINK.hi; g.beginPath(); g.arc(W * (0.8 - age * 0.004), H * (tall ? 0.52 : 0.36), Math.min(W, H) * 0.15, 0, TAU); g.fill();
      hill(g, t, 0.25, 0.76, 0.16, 0.42, PINK.low); hill(g, t, 0.7, 0.84, 0.14, 0.3, BLUE.mid); hill(g, t, 1.7, 0.9, 0.09, 0.22, BLACK); g.fillStyle = "#c01470"; for (let i = -1; i < 3; i++) { const x = W * (((i + 1 - (t * 0.75 + off)) % 3 + 3) % 3 - 0.5) * 1.1; g.fillRect(x, H * 0.02, W * 0.008, H); g.fillRect(x - W * 0.03, H * 0.62, W * 0.068, H * 0.008); }
      rows.forEach((r, i) => printRow(g, env, r, t, BLACK, PINK.low)); g.restore();
      const at = { x: W * (tall ? 0.7 : 0.83), y: H * (tall ? 0.79 : 0.72) + hop * 2, size: s }; behind(g, { ...at, size: s * 1.05, flat: BLACK }); behind(g, { ...at, ink: BLUE });
    };
  }

  // The flag, one third at a time, in the inks we've got.
  function flag(env, words) {
    const { W, H, cast } = env, tall = !wide(env), list = beats(words, tall ? 3 : 6, 0.3), each = Math.ceil(list.length / 3), bands = [BLUE.mid, WHITE, PINK.mid], inks = [WHITE, BLACK, BLACK], begin = words[0].start;
    const cols = [0, 1, 2].map((k) => list.slice(k * each, (k + 1) * each)).map((bs, k) => bs.map((b, i) => { const type = setType(b, cast.loud[(i + k) % 2], true), room = (H * 0.92) / bs.length; return { type, y: H * 0.04 + room * (i + 0.5), f: tall ? fit(type, H * 0.86, (W / 3) * 0.72, 1.8) : fit(type, (W / 3) * 0.86, room * 0.8, 2.2) }; }));
    return (g, t) => { mix(g); cols.forEach((c, k) => { const at = c.length ? c[0].type.start : begin + k * 0.3, down = out((t - at + 0.16) / 0.16); if (down <= 0) return; g.fillStyle = bands[k]; g.fillRect((k * W) / 3, 0, W / 3 + 1, H * down); for (const r of c) { g.save(); g.translate(((k + 0.5) * W) / 3, r.y); if (tall) g.rotate(-Math.PI / 2); g.fillStyle = inks[k]; draw(g, r.f.cut, r.f.w, r.f.h, t, "stamp"); g.restore(); } }); };
  }

  // A heart that beats while it's being sung to. If the line ends badly, it goes cold.
  function heart(env, words) {
    const { W, H } = env, tall = !wide(env), s = tall ? W * 0.52 : Math.min(H * 0.6, W * 0.4), last = words[words.length - 1], doomed = /^(dead|die|gone|never)\W*$/i.test(last.text), cy = H * 0.52, rows = stack(env, words, { x: W / 2 - s * (tall ? 0.8 : 0.9), y: cy - s * 0.72, w: s * (tall ? 1.6 : 1.8), h: s * 1.12 }, { most: 3, quickest: 0.5, enters: ["punch"] });
    return (g, t, age) => {
      mix(g); const beat = (age * 1.45) % 1, over = doomed ? clamp((t - last.start) / 0.12) : 0, pulse = 1 + (1 - over) * 0.06 * Math.exp(-beat / 0.12), drop = doomed ? Math.max(0, t - last.start - 0.1) : 0, ink = over > 0.5 ? BLUE : PINK;
      rays(g, env, W / 2, cy, age * (over ? 0.02 : 0.12), over > 0.5 ? BLUE.off : PINK.off, 13);
      g.save(); g.translate(W / 2, cy); g.rotate(over * 0.1 * Math.min(1, drop * 2)); g.save(); g.scale(s * pulse * 1.03, s * pulse * 1.03); const f = g.createRadialGradient(0.3, -0.5, 0.1, 0, 0, 1.35); f.addColorStop(0, ink.hi); f.addColorStop(0.35, ink.mid); f.addColorStop(1, ink.low); g.fillStyle = f; g.fill(HEART); g.restore(); g.translate(-W / 2, -cy); rows.forEach((r) => printRow(g, env, r, t, over > 0.5 ? WHITE : BLACK, ink.low)); g.restore();
    };
  }

  // A line of her, arms up, going off into the distance, each printed in the wrong colour.
  function dance(env, words) {
    const { W, H } = env, tall = !wide(env), rows = stack(env, words, { x: W * 0.05, y: H * (tall ? 0.06 : 0.05), w: W * 0.9, h: H * (tall ? 0.36 : 0.36) }, { most: tall ? 4 : 2, quickest: 0.36 }), n = 9;
    const limb = (g, w, pts) => { g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); g.quadraticCurveTo(...pts[1], ...pts[2]); g.stroke(); };
    return (g, t, age) => {
      mix(g); const f = g.createLinearGradient(0, H * 0.5, 0, H); f.addColorStop(0, BLACK); f.addColorStop(1, "#231019"); g.fillStyle = f; g.fillRect(-W, H * 0.5, W * 3, H); g.lineCap = g.lineJoin = "round";
      for (let i = n - 1; i >= 0; i--) {
        const z = 1 / (1 + i * 0.36), s = H * (tall ? 0.5 : 0.6) * z, x = lerp(W * 0.06, W * (tall ? 0.8 : 0.86), z ** 0.9) - i * W * 0.004, y = lerp(H * (tall ? 0.6 : 0.62), H * 1.0, z), ink = i % 2 ? BLUE : PINK, a = t * 5.2 - i * 0.55, hip = Math.sin(a) * 0.05, arm = Math.sin(a * 0.5) * 0.12;
        g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = g.fillStyle = shade(g, 0.16, -1, -0.2, -0.1, ink, 1.2);
        for (const k of [-1, 1]) { limb(g, 0.085, [[hip + k * 0.045, -0.5], [hip * 1.6 + k * 0.08, -0.26], [k * 0.06, -0.02]]); limb(g, 0.045, [[-hip * 0.6 + k * 0.085, -0.76], [k * 0.23 + arm, -0.88], [k * 0.1 + arm, -1.13]]); }
        g.beginPath(); g.moveTo(-hip * 0.6 - 0.1, -0.79); g.quadraticCurveTo(-hip * 0.6, -0.82, -hip * 0.6 + 0.1, -0.79); g.quadraticCurveTo(hip * 0.3 + 0.05, -0.64, hip + 0.105, -0.5); g.lineTo(hip + 0.1, -0.42); g.lineTo(hip - 0.1, -0.42); g.lineTo(hip - 0.105, -0.5); g.quadraticCurveTo(hip * 0.3 - 0.05, -0.64, -hip * 0.6 - 0.1, -0.79); g.fill(); g.fillRect(-hip * 0.6 - 0.025, -0.86, 0.05, 0.08);
        g.translate(-hip * 0.8, -0.93); g.rotate(-hip * 2); g.scale(0.068, 0.068); g.fillStyle = BLACK; g.fill(BOB); g.fillStyle = ink.low; g.fill(BOB); g.strokeStyle = ink.mid; g.save(); g.clip(BOB); sheen(g, BACKSTRANDS, 0.04); g.restore(); g.restore();
      }
      print(g, env, rows, t, 1);
    };
  }

  // A French exit. No goodbye; she just gets smaller. What's left behind catches the light.
  function leaving(env, words, { shot }) {
    const { W, H, cast } = env, tall = !wide(env), long = shot.until - shot.from, walk = Math.min(long * 0.62, 22), dh = H * (tall ? 0.42 : 0.6), dw = Math.min(dh * 0.46, W * 0.5), dx = W * (tall ? 0.5 : 0.62), floor = H * (tall ? 0.62 : 0.74);
    const fin = fit(setType([{ text: "FIN", start: 0, end: 0.1 }], cast.loud[0], true), W * (tall ? 0.6 : 0.34), H * (tall ? 0.09 : 0.24), 1.4), gx = W * (tall ? 0.5 : 0.45), gy = H * (tall ? 0.79 : 0.875);
    return (g, t, age) => {
      mix(g); const p = clamp(age / walk), z = lerp(1, 0.1, p ** 0.62), step = age * 3.6, shut = inOut((age - walk) / 3) * 0.86, w = dw * (1 - shut), left = dx + dw / 2 - w;
      const f = g.createLinearGradient(0, floor, 0, H); f.addColorStop(0, BLUE.mid); f.addColorStop(1, BLUE.off); g.fillStyle = f; g.beginPath(); g.moveTo(left, floor); g.lineTo(dx + dw / 2, floor); g.lineTo(dx + dw * (tall ? 1.1 : 0.4), H * 1.1); g.lineTo(lerp(dx - dw * (tall ? 1.4 : 2.9), dx + dw * 0.1, shut), H * 1.1); g.fill();
      const l = g.createLinearGradient(0, floor - dh, 0, floor); l.addColorStop(0, BLUE.mid); l.addColorStop(1, BLUE.hi); g.fillStyle = l; g.fillRect(left, floor - dh, w, dh);
      if (p < 1) {
        g.save(); g.beginPath(); g.rect(-W, -H, W * 3, floor + H * (p < 0.3 ? 2 : 1)); g.clip(); const s = dh * 0.78 * z, sway = 0.01 * Math.sin(step); g.translate(lerp(dx - dw * 0.35, dx, clamp(p * 3)), lerp(H, floor - dh * 0.05, out(p * 1.6)) - Math.abs(Math.sin(step)) * s * 0.015); g.scale(s, s);
        g.fillStyle = BLACK; for (const k of [-1, 1]) { const lift = Math.max(0, Math.sin(step + (k > 0 ? Math.PI : 0))) * 0.05; g.fillRect(k * 0.06 - 0.028, -0.36, 0.056, 0.35 - lift); g.fillRect(k * 0.06 - 0.034, -0.03 - lift, 0.068, 0.03); }
        g.strokeStyle = g.fillStyle = shade(g, 0.2, -0.8, -0.24, -0.3, PINK, 1.2); g.beginPath(); g.moveTo(-0.11, -0.78); g.lineTo(0.11, -0.78); g.lineTo(0.2 + sway, -0.28); g.lineTo(-0.2 + sway, -0.28); g.fill(); g.lineWidth = 0.05; g.lineCap = "round"; g.beginPath(); g.moveTo(-0.1, -0.74); g.lineTo(-0.17 - sway * 2, -0.46); g.moveTo(0.1, -0.74); g.lineTo(0.17 - sway * 2, -0.46); g.stroke();
        g.translate(0, -0.89); g.rotate(Math.sin(step) * 0.03); g.scale(0.095, 0.095); g.fillStyle = BLACK; g.fill(BOB); g.save(); g.clip(BOB); g.strokeStyle = PINK.low; sheen(g, BACKSTRANDS, 0.05); g.restore(); g.restore();
      }
      const seen = clamp((age - walk * 0.45) / 1.5); if (seen) { g.globalAlpha = seen; glasses(g, gx, gy, Math.min(W, H) * 0.14, PINK.mid, WHITE); g.globalAlpha = 1; }
      if (age > long - 6 && age > walk) { g.save(); g.translate(W * (tall ? 0.5 : 0.24), H * (tall ? 0.1 : 0.34)); g.fillStyle = PINK.mid; draw(g, fin.cut, fin.w, fin.h, 1e9); g.restore(); } else subtitle(g, env, words, t, WHITE, H * (tall ? 0.92 : 0.08));
    };
  }

  /* ---------- The script ---------- */

  const CUES = [
    [/\bdance\b/, "dance", [NIGHT]],
    [/\b(whisper\w*|answer|whatever|even if)\b/, "whisper", [NIGHT, HIS]],
    [/\b(bed|beside)\b/, "bed", [NIGHT]],
    [/\bcountry\b/, "train", [NIGHT]],
    [/\b(phone|attention)\b/, "lenses", [NIGHT, HERS]],
    [/\b(apartment|streets?|rent)\b/, "facade", [NIGHT]],
    [/\bfrance\b/, "flag", [NIGHT]],
    [/\b(dead|puppy|hell)\b/, "heart", [NIGHT]],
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
      if (i <= talk && gap <= 5) Object.assign(shot, { scene: "leader", way: (ground = NIGHT) });
      else if (/^\W*louise\b/.test(said) && l.words.length <= 3) Object.assign(shot, { scene: ["name", "sheet", "lenses"][names.n % 3], way: names.n++ % 3 === 2 ? pick([HERS, HIS]) : (ground = NIGHT), wipe: l.opens ? "iris" : "cut" });
      else {
        // The cue can be anywhere in the line, so a line cut into phrases stays in one place.
        const cue = CUES.find(([re]) => re.test(l.label.toLowerCase()));
        if (cue) Object.assign(shot, { scene: cue[1], way: pick(cue[2]) });
        else { const at = plain++ % 4; Object.assign(shot, { scene: ["cameo", "card", "cameo", "pair"][at], way: (ground = [NIGHT, HERS, HERS, NIGHT][at]) }); if (at === 1 && plain > 4) shot.way = ground = HIS; }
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
    hits: ["stamp", "slam", "punch"], knock: 0.4, shout: 1, gusto: 0.7, grit: 1.7, ways: [NIGHT, HERS, HIS], wipes: ["cut", "iris"], odds: { ribbon: 2 }, titles: ["ribbon", "wheel", "crowd"],
    inks: INKS, scenes: { leader, titles, card, cameo, pair, name, sheet, lenses, whisper, bed, facade, train, flag, heart, dance, leaving }, script,
  };
});
