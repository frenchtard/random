// "Godzilla" by Eminem and Juice WRLD, as a monster movie. The spines along his back charge up
// all song long, and the fast last verse is what comes out.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp, out, inOut, back, TAU, dice, setType, fit, draw, overprint, joltAt, beats } = kit;

  // Poster, night, paper, maw, atomic.
  const [POSTER, NIGHT, PAPER, MAW, ATOMIC] = [0, 1, 2, 3, 4];
  const INKS = [
    { ground: "#e23a1e", hero: "#1a0907", a: "#f7b524", b: "#b01a12", mode: "multiply" },
    { ground: "#141b3a", hero: "#f8ebcf", a: "#d32c1b", b: "#2f4384", mode: "screen" },
    { ground: "#f3e4c3", hero: "#1c0c0a", a: "#ee5a35", b: "#f0c04e", mode: "multiply" },
    { ground: "#4a070b", hero: "#f8ebcf", a: "#c9281b", b: "#7c1113", mode: "screen" },
    { ground: "#04262d", hero: "#e6fff4", a: "#1fc3c9", b: "#0b6470", mode: "screen" },
  ];
  const BLOOD = "#b5140f", GLOW = "#5ff2e6";
  const FAST = 0.84; // how far through the song the last verse takes off

  /* ---------- The monster ---------- */

  // A smooth closed outline through a list of points.
  function outline(points) {
    const p = new Path2D(), n = points.length, at = (i) => points[(i + n) % n];
    p.moveTo(...points[0]);
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], k = b[2] || c[2] ? 0 : 1 / 6; // a third value marks a corner
      p.bezierCurveTo(b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]);
    }
    p.closePath();
    return p;
  }
  // One unit tall, standing on y = 0 and looking left.
  const BODY = outline([
    [-0.345, -0.862, 1], [-0.335, -0.892], [-0.29, -0.912], [-0.245, -0.945], [-0.19, -0.965], [-0.13, -0.95], [-0.075, -0.9], [-0.035, -0.82], [0.02, -0.72],
    [0.095, -0.6], [0.155, -0.46], [0.215, -0.33], [0.32, -0.215], [0.48, -0.135], [0.68, -0.095], [0.88, -0.12], [1.04, -0.2], [1.13, -0.31, 1],
    [1.09, -0.17], [0.95, -0.05], [0.72, -0.005], [0.45, -0.01], [0.25, -0.06], [0.08, -0.13], [-0.06, -0.2], [-0.12, -0.32], [-0.145, -0.46], [-0.135, -0.6], [-0.125, -0.71], [-0.14, -0.79], [-0.165, -0.822, 1],
    [-0.2, -0.836, 1], [-0.215, -0.818, 1], [-0.23, -0.842, 1], [-0.25, -0.822, 1], [-0.265, -0.848, 1], [-0.285, -0.826, 1], [-0.3, -0.853, 1], [-0.32, -0.832, 1],
  ]);
  const JAW = outline([[0.02, -0.02], [-0.04, 0.0, 1], [-0.06, -0.022, 1], [-0.075, 0.003, 1], [-0.095, -0.02, 1], [-0.11, 0.007, 1], [-0.13, -0.014, 1], [-0.148, 0.012, 1], [-0.142, 0.035], [-0.08, 0.05], [-0.01, 0.062], [0.04, 0.04]]);
  const LEG = outline([[-0.09, -0.34], [0.09, -0.36], [0.13, -0.22], [0.08, -0.11], [0.085, -0.035], [0.075, 0, 1], [-0.13, 0, 1], [-0.115, -0.022], [-0.085, -0.03, 1], [-0.1, -0.042], [-0.045, -0.07], [-0.03, -0.13], [-0.09, -0.22]]);
  const ARM = outline([[0.045, -0.05], [-0.02, -0.06], [-0.06, 0.03], [-0.125, 0.05], [-0.175, 0.035, 1], [-0.145, 0.065], [-0.18, 0.08, 1], [-0.135, 0.09], [-0.14, 0.118, 1], [-0.09, 0.098], [-0.01, 0.09], [0.05, 0.03]]);
  const FIN = new Path2D("M-.5 .1 L-.62 -.32 L-.34 -.3 L-.36 -.72 L-.1 -.62 L.06 -1.1 L.2 -.6 L.46 -.68 L.4 -.28 L.66 -.24 L.5 .1 Z");
  // Where the spines stand: x, y, size, lean.
  const SPINES = [[-0.055, -0.885, 0.05, 0.9], [-0.01, -0.8, 0.085, 0.95], [0.045, -0.7, 0.13, 0.98], [0.108, -0.585, 0.17, 1.02], [0.163, -0.455, 0.165, 1.0], [0.228, -0.33, 0.13, 0.85], [0.32, -0.225, 0.1, 0.6], [0.43, -0.16, 0.078, 0.35], [0.55, -0.12, 0.06, 0.2], [0.67, -0.1, 0.048, 0.05], [0.79, -0.11, 0.04, -0.15]];

  // `lit` is how much of the spine has charged, from the tail up.
  function monster(g, { x, y, size, skin, lit = 0, step = 0, open = 0, tilt = 0, glow = GLOW, eye = "#f7b524", t = 0 }) {
    g.save();
    g.translate(x, y - Math.abs(Math.sin(step)) * size * 0.012); g.scale(size, size); g.rotate(tilt);
    const leg = (dx, turn) => { g.save(); g.translate(dx, -0.3); g.rotate(turn); g.translate(0, 0.3 - Math.max(0, turn) * 0.12); g.fill(LEG); g.restore(); };
    g.fillStyle = skin;
    leg(0.13, -Math.sin(step) * 0.2);
    SPINES.forEach(([sx, sy, s, lean], i) => {
      const on = clamp(lit * SPINES.length - (SPINES.length - 1 - i));
      g.save(); g.translate(sx, sy); g.rotate(lean); g.scale(s, s);
      g.fillStyle = skin; g.fill(FIN);
      if (on > 0) { g.translate(0, -0.12); g.scale(0.66, 0.7); g.globalAlpha *= on * (0.88 + 0.12 * Math.sin(t * 5 + i)); g.fillStyle = glow; g.fill(FIN); }
      g.restore();
    });
    g.fillStyle = skin; g.fill(BODY);
    leg(0.02, Math.sin(step) * 0.2);
    g.save(); g.translate(-0.155, -0.805); g.rotate(-0.62 * open); g.fill(JAW); g.restore();
    g.save(); g.translate(-0.09, -0.6); g.rotate(Math.sin(step + 1) * 0.12 - open * 0.25); g.fill(ARM); g.restore();
    g.fillStyle = eye; g.beginPath(); g.moveTo(-0.27, -0.902); g.lineTo(-0.225, -0.922); g.lineTo(-0.222, -0.898); g.closePath(); g.fill();
    g.restore();
  }

  /* ---------- The city ---------- */

  function buildCity(W, H, seed, tallest) {
    const roll = dice(seed), blocks = new Path2D(), lights = new Path2D(), unit = Math.max(9, Math.min(W, H) * 0.016);
    for (let x = -W * 0.06; x < W * 1.06;) {
      const w = unit * (4 + Math.floor(roll() * 6)), h = H * tallest * (0.35 + 0.65 * roll() ** 1.4);
      blocks.rect(x, -h, w, h + H * 0.2);
      if (roll() < 0.35) blocks.rect(x + w * 0.45, -h - unit * 2.5, unit * 0.35, unit * 3);
      if (roll() < 0.3) blocks.rect(x + w * 0.2, -h - unit, w * 0.4, unit * 1.2);
      for (let r = 1; r * unit * 1.5 < h; r++) for (let c = 0; c < Math.floor(w / unit) - 1; c++) if (roll() < 0.3) lights.rect(x + unit * (0.7 + c), -h + r * unit * 1.5 - unit * 0.5, unit * 0.5, unit * 0.7);
      x += w + (roll() < 0.3 ? unit * 0.5 : 0);
    }
    return (g, y, wall, light) => { g.save(); g.translate(0, y); g.fillStyle = wall; g.fill(blocks); g.fillStyle = light; g.fill(lights); g.restore(); };
  }

  /* ---------- Lettering ---------- */

  // Words stacked to fill a box, each row as tall as its share of the letters allows.
  function stack(env, words, box, { most = 4, quickest = 0.4, enters = ["slam", "stamp", "slam"] } = {}) {
    const { roll, cast } = env;
    const rows = beats(words, most, quickest).map((b, i) => ({ type: setType(b, cast.loud[(i + env.lean) % cast.loud.length], roll() < 0.85), enter: roll.pick(enters) }));
    const natural = rows.map((r) => clamp((box.w / r.type.text.length) * 1.7, box.h * 0.12, box.h * 0.62)), total = natural.reduce((a, b) => a + b, 0), squeeze = Math.min(1.25, box.h / total);
    let y = box.y + (box.h - total * squeeze) / 2;
    rows.forEach((r, i) => { const h = natural[i] * squeeze; r.f = fit(r.type, box.w, h * 0.9, 1.5); r.x = box.x + (box.left ? r.f.w / 2 : box.w / 2); r.y = y + h / 2; y += h; });
    return rows;
  }
  function printRow(g, env, r, t, colour, slip) {
    g.save(); g.translate(r.x, r.y);
    overprint(g, env, r.f.cut, r.f.w, r.f.h, t, r.enter, colour, joltAt(r.type.words, t), slip);
    g.restore();
  }

  /* ---------- Scenes ---------- */

  // The poster itself: sun or moon, monster, city, and the words in the sky.
  function rampage(env, words, { shot }) {
    const { W, H, roll, way } = env, tall = H > W * 1.1, moon = shot.moon;
    const rows = stack(env, words, tall ? { x: W * 0.04, y: H * 0.03, w: W * 0.92, h: H * 0.44 } : { x: W * 0.035, y: H * 0.05, w: W * 0.56, h: H * 0.72, left: true });
    const near = buildCity(W, H, 11, tall ? 0.13 : 0.2), far = buildCity(W, H, 5, tall ? 0.2 : 0.3), size = tall ? Math.min(H * 0.52, W * 1.05) : H * 0.93;
    const x0 = tall ? W * 0.52 : W * 0.8, base = H * 0.99, titled = !tall && roll() < 0.5;
    const title = setType([{ text: "ゴジラ", start: 0, end: 0.1 }], "any", false).cuts[0];
    return (g, t, age) => {
      const stride = shot.from * 2.2 + age * 2.6, x = x0 - age * W * 0.012, y = base + size * 0.03;
      g.globalCompositeOperation = "source-over";
      const R = size * (moon ? 0.44 : 0.36) * (1 + 0.03 * joltAt(words, t));
      g.fillStyle = moon ? way.hero : way.a; g.beginPath(); g.arc(x - size * 0.1, y - size * (moon ? 0.68 : 0.62), R, 0, TAU); g.fill();
      if (moon) { g.fillStyle = way.ground; g.globalAlpha = 0.12; for (const [a, b, r] of [[-0.4, -0.3, 0.2], [0.35, -0.5, 0.13], [0.45, 0.2, 0.22], [-0.55, 0.35, 0.12]]) { g.beginPath(); g.arc(x - size * 0.1 + a * R, y - size * 0.68 + b * R, r * R, 0, TAU); g.fill(); } g.globalAlpha = 1; }
      far(g, base, way.b, moon ? way.a : way.a);
      monster(g, { x, y, size, step: stride, skin: moon ? "#070a1a" : way.hero, lit: clamp(t / shot.fast), open: 0.75 * joltAt(words, t), t });
      near(g, base, moon ? "#070a1a" : way.hero, way.a);
      if (titled) {
        g.save(); g.translate(W * 0.965, H * 0.2); const s = (H * 0.05) / 200;
        ["ゴ", "ジ", "ラ"].forEach((c, i) => { g.save(); g.translate(0, i * H * 0.062); g.scale(s, s); g.font = title.font; g.textAlign = "center"; g.fillStyle = moon ? way.hero : "#fff3d6"; g.fillText(c, 0, 0); g.restore(); });
        g.restore();
      }
      rows.forEach((r) => printRow(g, env, r, t, moon ? way.hero : "#fff3d6", moon ? way.a : way.hero));
    };
  }

  // Inside his mouth. It opens on the word and bites down on the way out.
  function jaws(env, words, { shot }) {
    const { W, H, roll, way } = env, n = W > H ? 9 : 5, gum = H * 0.1, long = H * (W > H ? 0.17 : 0.13), step = (W * 1.1) / n;
    const rows = stack(env, words, { x: W * 0.06, y: H * 0.29, w: W * 0.88, h: H * 0.42 }, { most: W > H ? 2 : 3, quickest: 0.55, enters: ["punch"] });
    const teeth = Array.from({ length: n + 1 }, () => 0.72 + roll() * 0.33), start = words[0].start, end = shot.next ? shot.next.from : 1e9;
    return (g, t, age) => {
      g.globalCompositeOperation = "source-over";
      for (let i = 4; i > 0; i--) { g.fillStyle = i % 2 ? way.b : way.ground; g.beginPath(); g.ellipse(W / 2, H / 2, W * (0.17 * i + 0.02 * Math.sin(age * 3 + i)), H * 0.15 * i, 0, 0, TAU); g.fill(); }
      rows.forEach((r) => printRow(g, env, r, t, way.hero, way.a));
      const wide = out((t - start + 0.12) / 0.2) - 0.92 * inOut((t - end + 0.2) / 0.18), shut = (1 - wide) * H * 0.3;
      for (const side of [-1, 1]) {
        g.save(); g.translate(W / 2, H / 2); g.scale(1, side); g.translate(-W * 0.55, -H / 2 + shut);
        teeth.forEach((k, i) => {
          const x = (i + (side > 0 ? 0 : 0.5)) * step - step * 0.25, h = long * k * (i % 2 ? 0.78 : 1);
          g.fillStyle = way.hero; g.beginPath(); g.moveTo(x - step * 0.48, gum * 0.7); g.quadraticCurveTo(x - step * 0.3, gum + h * 0.55, x, gum + h); g.quadraticCurveTo(x + step * 0.3, gum + h * 0.55, x + step * 0.48, gum * 0.7); g.fill();
          g.fillStyle = "#e0b98a"; g.beginPath(); g.moveTo(x + step * 0.12, gum * 0.7); g.quadraticCurveTo(x + step * 0.2, gum + h * 0.5, x, gum + h); g.quadraticCurveTo(x + step * 0.3, gum + h * 0.55, x + step * 0.48, gum * 0.7); g.fill();
        });
        g.fillStyle = way.a; g.beginPath(); g.moveTo(-W * 0.1, -H); g.lineTo(W * 1.2, -H); g.lineTo(W * 1.2, gum * 0.7);
        for (let i = n + 1; i >= -1; i--) { const x = (i + (side > 0 ? 0 : 0.5)) * step - step * 0.25; g.quadraticCurveTo(x, gum * 1.5, x - step * 0.5, gum * 0.72); }
        g.closePath(); g.fill(); g.restore();
      }
    };
  }

  // Red lettering that runs, and a floor that fills.
  function blood(env, words) {
    const { W, H, roll } = env, tall = H > W, rows = stack(env, words, { x: W * 0.05, y: H * 0.05, w: W * 0.9, h: H * 0.68 }, { most: tall ? 5 : 3, enters: ["slam", "stamp"] });
    const drips = rows.flatMap((r) => Array.from({ length: Math.round((r.f.w / W) * (tall ? 5 : 9)) + 1 }, () => {
      const u = roll(), x = u * r.f.cut.w - r.f.cut.l, part = r.f.cut.parts.filter((p) => p.x <= x).pop() || r.f.cut.parts[0]; // which word it runs from
      return { x: r.x + (0.03 + u * 0.94 - 0.5) * r.f.w, y: r.y + r.f.h * 0.3, w: Math.min(W, H) * (0.008 + 0.014 * roll()), far: H * (0.1 + 0.42 * roll() ** 1.6), at: part.t + 0.08 + roll() * 0.4, pace: 0.7 + roll() };
    }));
    const first = words[0].start, len = Math.max(0.8, words[words.length - 1].end - first);
    return (g, t, age) => {
      g.globalCompositeOperation = "source-over"; g.fillStyle = BLOOD;
      for (const d of drips) {
        const l = d.far * out((t - d.at) * d.pace * 0.5);
        if (t <= d.at) continue;
        g.beginPath(); g.moveTo(d.x - d.w, d.y); g.lineTo(d.x - d.w * 0.6, d.y + l); g.arc(d.x, d.y + l, d.w * 1.05, Math.PI, 0, true); g.lineTo(d.x + d.w, d.y); g.fill();
      }
      rows.forEach((r) => printRow(g, env, r, t, BLOOD, "#e9977a"));
      const top = H * lerp(1.02, 0.78, inOut((t - first) / len));
      g.fillStyle = BLOOD; g.beginPath(); g.moveTo(-W * 0.1, H * 1.4);
      for (let i = 0; i <= 24; i++) { const x = W * (-0.1 + (1.2 * i) / 24); g.lineTo(x, top + H * (0.016 * Math.sin(i * 0.9 + age * 3.2) + 0.012 * Math.sin(i * 0.37 - age * 2.1))); }
      g.lineTo(W * 1.1, H * 1.4); g.closePath(); g.fill();
    };
  }

  // Each word is a tower block, going up as it's sung.
  function skyline(env, words) {
    const { W, H, roll, way, cast } = env, tall = H > W, list = beats(words, tall ? 4 : 7, 0.26);
    const shares = list.map((b) => 0.75 + Math.min(0.7, b.reduce((n, w) => n + w.text.length, 0) / 22) + roll() * 0.2), sum = shares.reduce((a, b) => a + b, 0), unit = Math.min(W, H) * 0.016;
    let x = 0;
    const towers = list.map((b, i) => {
      const w = (shares[i] / sum) * W, h = H * (0.62 + 0.3 * roll()), type = setType(b, cast.loud[(i + env.lean) % cast.loud.length], true), turned = type.text.length > (w > H * 0.4 ? 4 : 2);
      const roof = unit * 4.5, f = fit(type, turned ? h - roof - unit * 3 : w * 0.86, turned ? w * 0.74 : h * 0.5, 1.7), tower = { x, w, h, type, turned, f, roof, fill: i % 3 === 1 ? way.a : i % 3 === 2 ? way.b : way.hero, lights: Array.from({ length: 40 }, () => roll() < 0.5), mast: roll() < 0.4 };
      x += w;
      return tower;
    });
    const far = buildCity(W, H, 23, 0.4);
    return (g, t) => {
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 0.45; far(g, H, way.b, way.ground); g.globalAlpha = 1;
      for (const o of towers) {
        const up = t - o.type.start + 0.1;
        if (up <= 0) continue;
        const y = H - o.h * back(up / 0.24), dark = o.fill === way.hero;
        g.fillStyle = o.fill; g.fillRect(o.x + 1, y, o.w - 2, H * 1.3 - y);
        if (o.mast) g.fillRect(o.x + o.w * 0.5, y - unit * 6, unit * 0.5, unit * 6.5);
        g.fillStyle = dark ? way.a : way.ground;
        for (let r = 0; r < 2; r++) for (let c = 0; c < Math.floor(o.w / unit / 1.6) - 1; c++) if (o.lights[(r * 17 + c) % 40]) g.fillRect(o.x + unit * (1.1 + c * 1.6), y + unit * (1.2 + r * 1.7), unit * 0.8, unit);
        g.save(); g.translate(o.x + o.w / 2, o.turned ? y + o.roof + (H - y - o.roof) / 2 : y + o.roof + o.f.h * 0.62); if (o.turned) g.rotate(-Math.PI / 2);
        g.fillStyle = dark ? way.ground : way.mode === "screen" ? way.hero : way.hero; draw(g, o.f.cut, o.f.w, o.f.h, 1e9); g.restore();
      }
    };
  }

  // The words pile up, and then the last one lands on them with a foot attached.
  function stomp(env, words) {
    const { W, H, roll, way, cast } = env, tall = H > W, list = beats(words, 6, 0.3), last = list[list.length - 1], rest = list.slice(0, -1).flat();
    const rows = stack(env, rest, { x: W * 0.04, y: H * 0.06, w: W * 0.92, h: H * 0.88 }, { most: tall ? 4 : 3, quickest: 0.3 });
    const type = setType(last, cast.loud[env.lean % cast.loud.length], true), hit = type.start, w = tall ? W * 0.9 : Math.min(W * 0.7, H * 1.05), f = fit(type, w * 0.86, H * (tall ? 0.26 : 0.4), 1.6), cx = W * (0.5 + (tall ? 0 : (roll() - 0.5) * 0.12));
    const cracks = Array.from({ length: 11 }, (_, i) => { const a = Math.PI + (i / 10) * Math.PI, pts = []; let r = 0.35; for (let k = 0; k < 5; k++) { pts.push([a + (roll() - 0.5) * 0.22, (r += 0.1 + roll() * 0.13)]); } return pts; });
    return (g, t) => {
      const fall = clamp((t - hit + 0.12) / 0.12) ** 2, after = Math.max(0, t - hit), flat = t >= hit ? 0.2 + 0.05 * Math.exp(-after * 9) * Math.cos(after * 40) : 1, floor = H * 0.97;
      g.save(); g.translate(0, floor); g.scale(1 + (1 - flat) * 0.06, flat); g.translate(0, -floor);
      rows.forEach((r) => printRow(g, env, r, t));
      g.restore();
      g.globalCompositeOperation = "source-over";
      if (t >= hit) {
        g.strokeStyle = way.hero; g.lineWidth = Math.min(W, H) * 0.008; g.lineJoin = "round"; const R = Math.max(W, H) * 0.75 * out(after / 0.18);
        for (const c of cracks) { g.beginPath(); g.moveTo(cx, floor); for (const [a, r] of c) g.lineTo(cx + Math.cos(a) * R * r, floor + Math.sin(a) * R * r * 0.8); g.stroke(); }
      }
      if (fall <= 0) return;
      const y = lerp(-H * 0.2, floor, fall), s = w / 2;
      g.save(); g.translate(cx, y); g.fillStyle = way.hero;
      g.beginPath(); g.moveTo(-s * 0.72, -H * 1.6); g.lineTo(-s * 0.76, -H * 0.5); g.bezierCurveTo(-s * 0.86, -H * 0.24, -s * 1.02, -H * 0.16, -s * 1.02, -H * 0.05); g.lineTo(s * 1.02, -H * 0.05); g.bezierCurveTo(s * 1.02, -H * 0.16, s * 0.86, -H * 0.24, s * 0.76, -H * 0.5); g.lineTo(s * 0.72, -H * 1.6); g.fill();
      for (let i = -1.5; i <= 1.5; i++) { g.beginPath(); g.ellipse(i * s * 0.52, -H * 0.055, s * 0.3, H * 0.075, 0, 0, TAU); g.fill(); }
      g.fillStyle = way.a;
      for (let i = -1.5; i <= 1.5; i++) { const x = i * s * 0.52; g.beginPath(); g.moveTo(x - s * 0.13, -H * 0.075); g.quadraticCurveTo(x, -H * 0.13, x + s * 0.13, -H * 0.075); g.lineTo(x, H * 0.022); g.closePath(); g.fill(); }
      g.translate(0, -H * (tall ? 0.36 : 0.42)); g.fillStyle = way.ground; draw(g, f.cut, f.w, f.h, 1e9); g.restore();
    };
  }

  // A seismograph along the bottom, with the pace of the words in plain numbers.
  function gauge(g, env, t, starts, colour) {
    const { W, H } = env, y = H * 0.945, tall = H > W, size = Math.min(W, H) * (tall ? 0.05 : 0.04), x1 = W * 0.97;
    let n = 0;
    for (const s of starts) if (s > t - 1.5 && s <= t + 1.5) n++;
    g.save(); g.globalCompositeOperation = "source-over"; g.fillStyle = env.way.ground; g.fillRect(-W * 0.1, H * 0.905, W * 1.2, H); g.fillStyle = g.strokeStyle = colour; g.font = `${size}px "any100", sans-serif`; g.textBaseline = "middle"; g.fillText(`${(n / 3).toFixed(1)} words a second`, W * 0.03, y);
    const x0 = W * 0.03 + g.measureText("00.0 words a second").width + size;
    g.lineWidth = Math.max(1.5, size * 0.09); g.lineJoin = "round"; g.beginPath();
    for (let i = 0; i <= 150; i++) {
      const at = t - (1 - i / 150) * 3; let v = 0;
      for (const s of starts) if (at >= s && at < s + 0.4) v += Math.sin((at - s) * 75) * Math.exp(-(at - s) * 11);
      g[i ? "lineTo" : "moveTo"](lerp(x0, x1, i / 150), y - clamp(v, -1.2, 1.2) * H * 0.028);
    }
    g.stroke(); g.restore();
  }

  // Atomic breath. Every word is spat out of his mouth and sticks where it lands.
  function breath(env, _words, { shot }) {
    const { W, H, roll, way, cast } = env, tall = H > W * 1.1;
    const mx = W * (tall ? 0.6 : 0.68), my = H * (tall ? 0.655 : 0.42), size = tall ? H * 0.62 : H * 1.4, tilt = tall ? 0.5 : 0.1;
    // How far the beam has spread at x, above and below its middle.
    const spread = (x) => H * lerp(0.44, 0.035, clamp(x / mx) ** 0.85);
    const groups = shot.groups.map((words) => {
      const list = beats(words, tall ? 5 : 6, 0.17), lanes = tall ? Math.min(4, list.length) : list.length > 3 ? 2 : 1, lots = Array.from({ length: lanes }, () => []);
      const letters = list.map((b) => b.reduce((n, w) => n + w.text.length + 1, 0)), total = letters.reduce((a, b) => a + b, 0);
      let run = 0;
      list.forEach((b, i) => { lots[Math.min(lanes - 1, Math.floor(((run + letters[i] / 2) / total) * lanes))].push(b); run += letters[i]; });
      const full = lots.filter((l) => l.length);
      return { start: words[0].start, items: full.flatMap((lot, lane) => {
        const sizes = lot.map((b) => b.reduce((n, w) => n + w.text.length, 0) + 1.2), all = sizes.reduce((a, b) => a + b, 0);
        let u = 0;
        return lot.map((b, i) => {
          const type = setType(b, cast.loud[(i + lane) % cast.loud.length], true), a = u / all, z = (u += sizes[i]) / all;
          if (tall) { const h = (H * 0.5) / full.length, w = W * 0.93; return { type, x: W * 0.035 + w * (a + z) / 2, y: H * 0.03 + h * (lane + 0.5), f: fit(type, w * (z - a) * 0.95, h * 0.84, 1.7) }; }
          // Nearer his mouth the beam is thin, so later words are smaller.
          const reach = W * 0.545, x = W * 0.02 + reach * ((a + z) / 2) ** 0.92, x0 = W * 0.02 + reach * a ** 0.92, x1 = W * 0.02 + reach * z ** 0.92, room = 2 * spread((x + x1) / 2);
          return { type, x, y: my + (full.length === 1 ? 0 : (lane - 0.5) * room * 0.47), f: fit(type, (x1 - x0) * 0.95, (room / full.length) * 0.8, 1.7) };
        });
      }) };
    });
    const far = buildCity(W, H, 31, 0.16), begin = shot.from;
    return (g, t, age) => {
      const fire = shot.first ? out(age / 0.5) : 1, wob = (i) => 1 + 0.05 * Math.sin(t * 23 + i * 1.9) + 0.03 * Math.sin(t * 37 + i * 3.1);
      g.globalCompositeOperation = "source-over";
      far(g, H * 0.91, way.b, way.a);
      const beam = (k, colour) => {
        g.fillStyle = colour; g.beginPath();
        if (tall) {
          const e = 1 + (k - 1) * 0.5; g.moveTo(mx + W * 0.03 * k, my); g.lineTo(W * (0.5 + 0.62 * e), H * 0.5 * wob(1)); g.lineTo(W * 1.3, -H * 0.2); g.lineTo(-W * 0.3, -H * 0.2); g.lineTo(-W * 0.3, H * (0.6 + 0.05 * k) * wob(2)); g.lineTo(mx - W * 0.03 * k, my + H * 0.012 * k);
        } else {
          const far = lerp(mx, -W * 0.05, fire);
          for (let i = 0; i <= 12; i++) { const x = lerp(mx, far, i / 12); g.lineTo(x, my - spread(x) * k * wob(i)); }
          for (let i = 12; i >= 0; i--) { const x = lerp(mx, far, i / 12); g.lineTo(x, my + spread(x) * k * wob(i + 40)); }
        }
        g.closePath(); g.fill();
      };
      beam(1.22, way.b); beam(1.08, way.a); beam(0.94, way.hero);
      let i = 0;
      while (i < groups.length - 1 && t >= groups[i + 1].start - 0.08) i++;
      const show = (group, gone) => group.items.forEach((o, k) => {
        const p = clamp((t - o.type.start + 0.09) / 0.09);
        if (p <= 0) return;
        const hit = Math.max(0, t - o.type.start), z = lerp(0.12, 1, p) * (1 + 0.16 * Math.exp(-hit / 0.05) * (p < 1 ? 0 : 1));
        g.save(); g.translate(lerp(mx, o.x, p) - gone * W * 1.2 * (tall ? 0.4 : 1), lerp(my, o.y, p) - (tall ? gone * H * 0.7 : 0)); g.scale(z, z); g.rotate((k % 2 ? 1 : -1) * 0.012);
        g.fillStyle = way.ground; draw(g, o.f.cut, o.f.w, o.f.h, 1e9); g.restore();
      });
      if (i && t < groups[i].start + 0.05) show(groups[i - 1], inOut((t - groups[i].start + 0.08) / 0.13));
      show(groups[i], 0);
      // His mouth is at (-0.25, -0.83) of his own height.
      const c = Math.cos(tilt), s = Math.sin(tilt), hx = -0.215 * c + 0.815 * s, hy = -0.215 * s - 0.815 * c, shake = joltAt(shot.words, t) * 0.004;
      monster(g, { x: mx - hx * size + W * shake, y: my - hy * size, size, tilt, open: 1, lit: 1, step: 0.3, skin: "#02090b", eye: way.hero, t });
      gauge(g, env, t, shot.starts, way.a);
    };
  }

  // Too many words for a sky, so they become a wall.
  function wall(env, _words, { shot }) {
    const { W, H, way, cast } = env, tall = H > W * 1.1, words = shot.words, per = tall ? 11 : 21, rows = [];
    let count = 1e9;
    for (const w of words) { if (count + w.text.length > per) { rows.push([]); count = 0; } rows[rows.length - 1].push(w); count += w.text.length + 1; }
    const top = H * 0.02, h = (H * 0.88) / rows.length;
    const set = rows.map((r, i) => { const type = setType(r, cast.loud[i % cast.loud.length], true); return { type, y: top + h * (i + 0.5), f: fit(type, W * 0.96, h * 0.86, 1.9), colour: i % 3 === 1 ? way.a : way.hero }; });
    return (g, t) => {
      g.globalCompositeOperation = "source-over";
      set.forEach((r) => { g.save(); g.translate(W * 0.02 + r.f.w / 2, r.y); g.fillStyle = r.colour; draw(g, r.f.cut, r.f.w, r.f.h, t, "stamp"); g.restore(); });
      gauge(g, env, t, shot.starts, way.a);
    };
  }

  // The way these films always finish.
  function fin(env) {
    const { W, H, way } = env, end = setType([{ text: "終", start: 0, end: 0.1 }], "any", false), f = fit(end, W * 0.6, H * 0.5, 1), size = Math.min(W, H) * 0.2;
    const sea = buildCity(W, H, 47, 0.07);
    return (g, t, age) => {
      g.globalCompositeOperation = "source-over";
      monster(g, { x: W * 0.8 - age * W * 0.02, y: H * 0.985, size, step: age * 5, skin: way.hero, lit: 0.1, t }); sea(g, H * 0.99, way.hero, way.a);
      g.translate(W / 2, H * 0.42); g.fillStyle = BLOOD; draw(g, f.cut, f.w, f.h, 1e9);
    };
  }

  /* ---------- The script ---------- */

  const VERSE = { stomp: 2.6, skyline: 2.6, slam: 1.6, crowd: 1.6, stack: 1.2, chase: 1.6, cutout: 1.2, columns: 0.8 };

  function script({ lines, roll, duration }) {
    const fast = duration * FAST, shots = [], recall = new Map(), last = lines[lines.length - 1];
    const starts = lines.flatMap((l) => l.words.map((w) => w.start));
    const calmLines = lines.filter((l) => l.start < fast), quick = lines.filter((l) => l.start >= fast);
    let recent = [], way = NIGHT, line = -1, changed = -9;
    const leadIn = (l, i) => Math.max(l.start - 0.16, i ? lines[i - 1].end - 0.04 : -1);
    calmLines.forEach((l, i) => {
      const n = l.words.length, len = l.end - l.start, said = l.label.toLowerCase(), final = l.words[n - 1];
      const shot = { from: leadIn(l, i), words: l.words, label: l.label, chorus: l.chorus, drop: l.opens, force: l.chorus ? 1.2 : 0.85, fast, wipe: "cut" };
      const beast = /monster/i.test(l.text) && (n <= 5 || i === 0);
      if (l.line !== line) {
        // A new line may bring new colours, but not so often that it flickers.
        if (l.start - changed > 1.4) { way = roll.pick([NIGHT, PAPER, POSTER].filter((w) => w !== way && (w !== POSTER || roll() < 0.6))) ?? NIGHT; changed = l.start; }
        line = l.line;
      }
      if (beast) Object.assign(shot, { scene: "jaws", way: MAW, wipe: "cut" });
      else if (l.chorus && /\bblood\b/.test(said)) Object.assign(shot, { scene: "blood", way: PAPER, wipe: "drop" });
      else if (l.chorus) { const moon = /\bmoon\b/.test(said); Object.assign(shot, { scene: "rampage", way: moon ? NIGHT : POSTER, moon, wipe: l.opens ? "through" : "cut" }); }
      else {
        const odds = { ...VERSE };
        if (n < 4 || final.end - final.start < 0.22 || len < 1) odds.stomp = 0;
        if (n < 3 || len < 0.8) odds.skyline = 0;
        if (n > 6) { odds.slam = 0.3; odds.cutout = 0; odds.columns = 0; }
        if (n < 3) { odds.chase = 0; odds.crowd = 0; }
        recent.forEach((name, k) => { odds[name] *= k ? 0.35 : 0; });
        let r = roll() * Object.values(odds).reduce((a, b) => a + b, 0), pick = "slam";
        for (const k in odds) if ((r -= odds[k]) < 0) { pick = k; break; }
        recent = [pick, ...recent].slice(0, 3);
        Object.assign(shot, { scene: pick, way, wipe: roll.pick(["cut", "cut", "side", "drop"]) });
      }
      // Hooks come back as themselves.
      if (l.chorus) { shot.seed = recall.get(l.text) ?? Math.floor(roll() * 1e9); recall.set(l.text, shot.seed); }
      shots.push(shot);
    });
    // The last verse: long blasts of breath, broken up by walls of words.
    for (let i = 0, blast = true; i < quick.length; blast = !blast) {
      const part = [], most = blast ? 5 : 4;
      let n = 0;
      while (i < quick.length && part.length < most && (blast || n + quick[i].words.length <= 34 || !part.length)) { n += quick[i].words.length; part.push(quick[i++]); }
      const words = part.flatMap((l) => l.words.map((w) => ({ ...w, act: undefined })));
      shots.push({ from: Math.max(part[0].start - 0.16, (shots.length ? shots[shots.length - 1].words.at(-1).end : 0) - 0.04), scene: blast ? "breath" : "wall", way: ATOMIC, wipe: "cut", words, groups: part.map((l) => l.words), label: part.map((l) => l.text).join(" "), first: part[0] === quick[0], force: 0.35, starts, fast });
    }
    if (last && duration - last.end > 0.8) shots.push({ from: last.end + 0.3, scene: "fin", way: PAPER, wipe: "iris", words: [], label: "The end", fast });
    return shots;
  }

  return {
    id: "godzilla", name: "Godzilla",
    match: (title, artists) => /^godzilla$/i.test(title) && artists.some((a) => /^eminem$/i.test(a)),
    casts: [{ loud: ["any", "anton"], voice: "marker", odd: "bowlby" }],
    hits: ["slam", "stamp", "slam", "punch"], knock: 1.3, shout: 0.85, grit: 1.7, ways: [NIGHT, PAPER, POSTER], wipes: ["cut"], odds: {}, titles: ["crowd", "tunnel", "cutout"],
    inks: INKS, scenes: { rampage, jaws, blood, skyline, stomp, breath, wall, fin }, script,
  };
});
