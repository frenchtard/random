// "Godzilla" by Eminem and Juice WRLD, as a monster movie made the cheap old way: real reptiles,
// printed enormous and stood behind a city. The fast last verse is what comes out of its mouth.
Show.tailor((kit) => {
  "use strict";
  const { plate, place, clamp, lerp, out, inOut, back, TAU, dice, setType, fit, draw, joltAt, beats, stack, printRow } = kit;

  // Poster, night, paper, maw, atomic.
  const [POSTER, NIGHT, PAPER, MAW, ATOMIC] = [0, 1, 2, 3, 4];
  const INKS = [
    { ground: "#e23a1e", hero: "#1a0907", a: "#f7b524", b: "#b01a12", mode: "multiply" },
    { ground: "#141b3a", hero: "#f8ebcf", a: "#d32c1b", b: "#2f4384", mode: "screen" },
    { ground: "#f3e4c3", hero: "#1c0c0a", a: "#ee5a35", b: "#f0c04e", mode: "multiply" },
    { ground: "#4a070b", hero: "#f8ebcf", a: "#c9281b", b: "#7c1113", mode: "screen" },
    { ground: "#04262d", hero: "#e6fff4", a: "#1fc3c9", b: "#0b6470", mode: "screen" },
  ];
  const BLOOD = "#b5140f";
  const FAST = 0.84; // how far through the song the last verse takes off

  /* ---------- The monsters ---------- */

  // Shadow, middle and light for each way of printing them.
  const SKIN = { [POSTER]: ["#1a0907", "#8f1a10", "#ffe3b0"], [NIGHT]: ["#060817", "#2f4384", "#f8ebcf"], [PAPER]: ["#1c0c0a", "#c23a1e", "#f3e4c3"], [MAW]: ["#1d0204", "#8d1713", "#f8ebcf"], [ATOMIC]: ["#01090b", "#0b6470", "#c9fff2"] };
  const beast = (name, way, more) => plate(name, SKIN[way], { contrast: 1.5, dots: 5, ...more });
  // The split between his upper and lower teeth, as fractions of the picture.
  const BITE = [[0, 0.45], [0.42, 0.47], [0.565, 0.47], [0.575, 0.6], [0.625, 0.6], [0.635, 0.5], [0.8, 0.565], [1, 0.52]];
  const jaw = (g, w, h, upper) => { g.beginPath(); BITE.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x * w, y * h)); g.lineTo(w, upper ? 0 : h); g.lineTo(0, upper ? 0 : h); g.closePath(); };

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

  /* ---------- Scenes ---------- */

  // The poster itself: sun or moon, monster, city, and the words in the sky.
  function rampage(env, words, { shot }) {
    const { W, H, roll, way } = env, tall = H > W * 1.1, moon = shot.moon, id = moon ? NIGHT : POSTER;
    const rows = stack(env, words, tall ? { x: W * 0.04, y: H * 0.03, w: W * 0.92, h: H * 0.42 } : { x: W * 0.035, y: H * 0.05, w: W * 0.5, h: H * 0.72, left: true });
    // Which animal, how wide on a wide screen and a tall one, and where its middle goes.
    const [name, wideBy, tallBy, dx, dy, flip] = [["snarl", 1.16, 1.3, 0.01, 0, true], ["spines", 0.98, 1.12, 0, 0.02, false], ["gape", 1, 1.12, 0, 0, false]][moon ? 1 : Math.floor(roll() * 3)];
    const near = buildCity(W, H, 11, tall ? 0.13 : 0.2), far = buildCity(W, H, 5, tall ? 0.19 : 0.3), x0 = tall ? W * 0.52 : W * 0.755, y0 = H * (tall ? 0.7 : 0.49), size = tall ? W * tallBy : H * wideBy, titled = !tall && roll() < 0.5;
    const title = setType([{ text: "ゴジラ", start: 0, end: 0.1 }], "any", false).cuts[0];
    return (g, t, age) => {
      const hit = joltAt(words, t), up = back(age / 0.35), R = size * (moon ? 0.5 : 0.42) * (1 + 0.03 * hit);
      g.globalCompositeOperation = "source-over"; g.fillStyle = moon ? way.hero : way.a; g.beginPath(); g.arc(x0, y0 - H * 0.03, R, 0, TAU); g.fill();
      far(g, H * 0.99, way.b, way.a);
      place(g, beast(name, id), x0 + dx * W - age * W * 0.008, lerp(H * 1.4, y0 + dy * H, up), { w: size * (1 + age * 0.012 + hit * 0.05), flip, turn: (name === "snarl" ? 0.12 : 0) + hit * 0.03 + Math.sin(age * 2.6) * 0.012 });
      near(g, H * 0.99 + hit * H * 0.006, SKIN[id][0], way.a);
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
    const { W, H, way } = env, tall = H > W, rows = stack(env, words, { x: W * 0.06, y: H * (tall ? 0.33 : 0.3), w: W * 0.88, h: H * (tall ? 0.32 : 0.4) }, { most: tall ? 3 : 2, quickest: 0.55, enters: ["punch"] });
    const w = W * 2.9, h = w * 0.586, start = words[0].start, end = shot.next ? shot.next.from : 1e9;
    return (g, t, age) => {
      const print = beast("snarl", MAW, { dots: 3.2 }), f = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.6); f.addColorStop(0, way.b); f.addColorStop(1, "#170103");
      g.globalCompositeOperation = "source-over"; g.fillStyle = f; g.fillRect(-W, -H, W * 3, H * 3);
      rows.forEach((r) => printRow(g, env, r, t, way.hero, way.a));
      if (!print) return;
      const wide = out((t - start + 0.12) / 0.2) - 0.95 * inOut((t - end + 0.2) / 0.18), gap = H * (0.03 + (tall ? 0.2 : 0.24) * wide), shake = Math.sin(age * 31) * H * 0.003 * wide;
      for (const upper of [true, false]) { g.save(); g.translate(W * 1.03 - w, H / 2 - h * 0.51 + (upper ? -gap : gap - (tall ? 0 : H * 0.17 * wide)) + shake); jaw(g, w, h, upper); g.clip(); g.drawImage(print, 0, 0, w, h); g.restore(); }
    };
  }

  // Red lettering that runs, and a floor that fills.
  function blood(env, words) {
    const { W, H, roll } = env, tall = H > W, rows = stack(env, words, { x: W * 0.04, y: H * 0.04, w: W * 0.92, h: H * (tall ? 0.9 : 0.88) }, { most: tall ? 5 : 3, quickest: tall ? 0.24 : 0.4, enters: ["slam", "stamp"], grow: 2.6, stretch: tall ? 2.8 : 1.7 });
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
      // The tide comes up over the words, and what it covers turns to paper.
      const top = H * lerp(1.03, 0.5, inOut((t - first) / (len + 0.3)));
      g.fillStyle = BLOOD; g.beginPath(); g.moveTo(-W * 0.1, H * 1.4);
      for (let i = 0; i <= 24; i++) { const x = W * (-0.1 + (1.2 * i) / 24); g.lineTo(x, top + H * (0.016 * Math.sin(i * 0.9 + age * 3.2) + 0.012 * Math.sin(i * 0.37 - age * 2.1))); }
      g.lineTo(W * 1.1, H * 1.4); g.closePath(); g.fill();
      g.save(); g.clip(); rows.forEach((r) => printRow(g, env, r, t, env.way.ground, "#7d0b08")); g.restore();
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

  // The words pile up, and then the last one lands on them.
  function stomp(env, words) {
    const { W, H, roll, way, cast } = env, tall = H > W, list = beats(words, 6, 0.3), last = list[list.length - 1], rest = list.slice(0, -1).flat();
    const rows = stack(env, rest, { x: W * 0.04, y: H * 0.06, w: W * 0.92, h: H * 0.88 }, { most: tall ? 4 : 3, quickest: 0.3 });
    const type = setType(last, cast.loud[env.lean % cast.loud.length], true), hit = type.start, f = fit(type, W * 0.9, H * (tall ? 0.4 : 0.6), 1.7), slab = f.h * 1.16, cx = W * 0.5;
    const cracks = Array.from({ length: 11 }, (_, i) => { const a = Math.PI + (i / 10) * Math.PI, pts = []; let r = 0.35; for (let k = 0; k < 5; k++) { pts.push([a + (roll() - 0.5) * 0.22, (r += 0.1 + roll() * 0.13)]); } return pts; });
    return (g, t) => {
      const fall = clamp((t - hit + 0.12) / 0.12) ** 2, after = Math.max(0, t - hit), left = clamp((H * 0.97 - slab) / (H * 0.9), 0.1, 1) * 0.85, flat = t >= hit ? left + 0.05 * Math.exp(-after * 9) * Math.cos(after * 40) : 1, floor = H * 0.97;
      g.save(); g.scale(1, flat); rows.forEach((r) => printRow(g, env, r, t)); g.restore();
      g.globalCompositeOperation = "source-over";
      if (t >= hit) {
        g.strokeStyle = way.hero; g.lineWidth = Math.min(W, H) * 0.008; g.lineJoin = "round"; const R = Math.max(W, H) * 0.75 * out(after / 0.18);
        for (const c of cracks) { g.beginPath(); g.moveTo(cx, floor - slab); for (const [a, r] of c) g.lineTo(cx + Math.cos(a) * R * r, floor - slab + Math.sin(a) * R * r * 0.6); g.stroke(); }
      }
      if (fall <= 0) return;
      const y = lerp(-H * 0.2, floor, fall); g.fillStyle = way.hero; g.fillRect(-W, y - slab, W * 3, H * 2);
      g.save(); g.translate(cx, y - slab / 2); g.fillStyle = way.ground; draw(g, f.cut, f.w, f.h, 1e9); g.restore();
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
    const mx = W * (tall ? 0.6 : 0.68), my = H * (tall ? 0.655 : 0.42), bx = W * (tall ? 0.6 : 0.8), by = H * (tall ? 0.72 : 0.42), size = tall ? W * 1.25 : W * 0.52;
    // How far the beam has spread at x, above and below its middle.
    const spread = (x) => H * lerp(0.54, 0.035, clamp(x / mx) ** 4);
    const groups = shot.groups.map((words) => {
      const list = beats(words, tall ? 5 : 6, 0.17), lanes = Math.min(tall ? 4 : 3, list.length), lots = Array.from({ length: lanes }, () => []);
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
          const h = (H * 0.82) / full.length, w = W * 0.51; // as far as the beam stays wide
          return { type, x: W * 0.018 + w * (a + z) / 2, y: my + h * (lane - (full.length - 1) / 2), f: fit(type, w * (z - a) * 0.95, h * 0.86, 1.9) };
        });
      }) };
    });
    const far = buildCity(W, H, 31, tall ? 0.09 : 0.16);
    return (g, t, age) => {
      const fire = shot.first ? out(age / 0.5) : 1, wob = (i) => 1 + 0.05 * Math.sin(t * 23 + i * 1.9) + 0.03 * Math.sin(t * 37 + i * 3.1);
      g.globalCompositeOperation = "source-over";
      far(g, H * 0.91, way.b, way.a);
      const beam = (k, colour) => {
        g.fillStyle = colour; g.beginPath();
        if (tall) {
          const e = 1 + (k - 1) * 0.5; g.moveTo(bx + W * 0.03 * k, by); g.lineTo(W * (0.5 + 0.62 * e), H * 0.5 * wob(1)); g.lineTo(W * 1.3, -H * 0.2); g.lineTo(-W * 0.3, -H * 0.2); g.lineTo(-W * 0.3, H * (0.6 + 0.05 * k) * wob(2)); g.lineTo(bx - W * 0.03 * k, by + H * 0.012 * k);
        } else {
          const far = lerp(bx, -W * 0.05, fire);
          for (let i = 0; i <= 12; i++) { const x = lerp(bx, far, i / 12); g.lineTo(x, my - spread(x) * k * wob(i)); }
          for (let i = 12; i >= 0; i--) { const x = lerp(bx, far, i / 12); g.lineTo(x, my + spread(x) * k * wob(i + 40)); }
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
      // The back of his throat is about halfway along the picture.
      const shake = joltAt(shot.words, t) * 0.006, turn = tall ? 0.8 : 0.03; place(g, beast("snarl", ATOMIC), bx + W * shake + Math.sin(t * 41) * W * 0.0015, by, { w: size, flip: true, turn, ax: 0.52, ay: 0.53 });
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

  // The way these films always finish: he goes back into the sea.
  function fin(env) {
    const { W, H, way } = env, end = setType([{ text: "終", start: 0, end: 0.1 }], "any", false), f = fit(end, W * 0.6, H * 0.5, 1), size = Math.min(W * 0.8, H * 0.75), tall = H > W;
    return (g, t, age) => {
      const sea = H * 0.86, down = clamp(age / 7) ** 1.4; g.globalCompositeOperation = "source-over";
      g.save(); g.beginPath(); g.rect(-W, -H, W * 3, H + sea); g.clip(); place(g, beast("spines", PAPER), W * (tall ? 0.6 : 0.8), sea + size * lerp(0.1, 0.75, down), { w: size, turn: -0.05 }); g.restore();
      g.fillStyle = way.hero; g.beginPath(); g.moveTo(-W, H * 2); for (let i = 0; i <= 40; i++) { const x = W * (i / 36 - 0.05); g.lineTo(x, sea + H * 0.012 * Math.sin(i * 0.8 + age * 1.7) + H * 0.007 * Math.sin(i * 1.9 - age * 1.1)); } g.lineTo(W * 2, H * 2); g.fill();
      g.translate(W * (tall ? 0.5 : 0.36), H * 0.42); g.fillStyle = BLOOD; draw(g, f.cut, f.w, f.h, 1e9);
    };
  }

  /* ---------- The script ---------- */

  const VERSE = { stomp: 2.6, skyline: 2.6, slam: 1.6, crowd: 1.6, stack: 1.2, chase: 1.6, cutout: 1.2, columns: 0.8 };

  function script({ lines, roll, duration }) {
    const fast = duration * FAST, shots = [], recall = new Map(), last = lines[lines.length - 1];
    const starts = lines.flatMap((l) => l.words.map((w) => w.start));
    const calmLines = lines.filter((l) => l.start < fast), quick = lines.filter((l) => l.start >= fast);
    let recent = [], way = NIGHT, line = -1, changed = -9;
    const leadIn = (l, i) => Math.max(l.start - 0.16, i ? Math.min(lines[i - 1].end, l.start) - 0.04 : -1);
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
    photos: ["snarl", "spines", "gape"], inks: INKS, scenes: { rampage, jaws, blood, skyline, stomp, breath, wall, fin }, script,
  };
});
