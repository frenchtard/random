// "Superficiel" by BLOWSOM: a perfume advert with nothing in the bottle. A white panel, a lacquered plinth, two pearls and one
// slow light, rehearsed until it's perfect. Then the pearls turn out to be screws, the panel peels, and the whole set is
// plywood and tape that only looks right from one place. Which it does, in the end, all over again.
// The set is really flat scenery in space, seen through a very long lens: turn the camera and it stops lining up.
// The idea is from issue #45. The blues, the plums and the cracked room are the cover's.
"use strict";
Show.tailor((kit) => {
  const { screen, clamp, lerp, out, inOut, TAU, EM, dice, setType, blend, over, flood, board, glow, lamp, spring, lettersOf } = kit;
  const FACE = "instrument", NIGHT = "#12131d", INK = "#1d1e2a", SLATE = "#2a3448", PLUM = "#473a46", ICE = "#b3dff7", PALE = "#eef7fc", DEEP = "#5c6e91", BLUE = "#7093bd", CHIP = "#a98c80", CHAR = "#2b2226", WOOD = "#b7977f", TAPE = "#4d8fd0";
  const veil = (hex, a) => `rgba(${kit.rgb(hex).map(Math.round).join(",")},${clamp(a)})`, plainly = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z]/g, "");
  const isTitle = (w) => /^superficiel(le)?s?$/.test(plainly(w.text));
  let lights = null; const lit = () => (lights ||= { white: glow("#ffffff"), ice: glow(ICE), blue: glow(BLUE), plum: glow("#574f60"), dark: glow("#000000") });

  /* ---------- Surfaces ---------- */
  let made = null;
  /** What things are made of, painted once: [chipboard, timber, concrete]. */
  function stuff() {
    if (made) return made; const roll = dice(4099), tile = (w, h, base, f) => { const c = board(w, h), z = c.getContext("2d"); z.fillStyle = base; z.fillRect(0, 0, w, h); f(z, w, h); return c; };
    const chip = tile(512, 512, CHIP, (z, w, h) => { const tones = ["#8c6f64", "#c3a797", "#79605a", "#d6bfb0", "#9d8076", "#b59687"]; for (let i = 0; i < 3400; i++) { z.fillStyle = tones[Math.floor(roll() * 6)]; z.globalAlpha = 0.25 + roll() * 0.5; const x = roll() * w, y = roll() * h, a = roll() * TAU, l = 3 + roll() ** 2 * 17, b = 1 + roll() * 3.5; z.save(); z.translate(x, y); z.rotate(a); z.beginPath(); z.moveTo(-l, -b * 0.4); z.lineTo(l * 0.7, -b); z.lineTo(l, b * 0.5); z.lineTo(-l * 0.6, b); z.fill(); z.restore(); } });
    const wood = tile(512, 256, WOOD, (z, w, h) => { for (let i = 0; i < 90; i++) { const y = roll() * h, a = 1 + roll() * 5; z.globalAlpha = 0.1 + roll() * 0.25; z.strokeStyle = i % 3 ? "#7d6050" : "#dcc4b0"; z.lineWidth = 0.6 + roll() * 2; z.beginPath(); for (let x = 0; x <= w; x += 16) z.lineTo(x, y + a * Math.sin(x / w * TAU + i)); z.stroke(); } for (let i = 0; i < 3; i++) { const x = roll() * w, y = roll() * h; for (let r = 9; r > 1; r -= 2) { z.globalAlpha = 0.3; z.strokeStyle = "#5f463a"; z.beginPath(); z.ellipse(x, y, r * 2, r, 0, 0, TAU); z.stroke(); } } });
    // The room on the cover: old concrete that has had enough.
    const wall = tile(900, 700, "#232432", (z, w, h) => {
      for (let i = 0; i < 260; i++) { const x = roll() * w, y = roll() * h, r = 20 + roll() * 130, q = z.createRadialGradient(x, y, 0, x, y, r), c = ["#3a3543", "#15161f", "#2f3a50", "#473a46"][i % 4]; q.addColorStop(0, veil(c, 0.16)); q.addColorStop(1, veil(c, 0)); z.fillStyle = q; z.fillRect(x - r, y - r, r * 2, r * 2); }
      for (let i = 0; i < 5000; i++) { z.globalAlpha = 0.05 + roll() * 0.12; z.fillStyle = i % 2 ? "#8c8796" : "#07080d"; z.fillRect(roll() * w, roll() * h, 1 + roll() * 2, 1 + roll() * 2); }
      const crack = (x, y, a, l, n) => { z.lineCap = "round"; for (let i = 0; i < l; i++) { const X = x + Math.cos(a) * 9, Y = y + Math.sin(a) * 9; for (const [c, d, q] of [["#6f6878", 1.3, 0.35], ["#08080d", 0, 0.9]]) { z.strokeStyle = c; z.globalAlpha = q; z.lineWidth = Math.max(0.5, n * (1 - i / l)); z.beginPath(); z.moveTo(x + d, y + d); z.lineTo(X + d, Y + d); z.stroke(); } x = X; y = Y; a += (roll() - 0.5) * 0.9; if (n > 1 && roll() < 0.09) crack(x, y, a + (roll() < 0.5 ? 0.8 : -0.8), l * 0.5, n * 0.6); } };
      for (const [x, y, a, l] of [[0, 120, 0.4, 44], [900, 60, 2.5, 50], [260, 700, -1.3, 34], [900, 520, 3.5, 40], [80, 420, 0.1, 26]]) crack(x, y, a, l, 3.4);
    });
    return (made = { chip, wood, wall });
  }
  const patterns = new WeakMap(), lay = (g, name) => { let p = patterns.get(g); if (!p) patterns.set(g, (p = {})); return (p[name] ||= g.createPattern(stuff()[name], "repeat")); };

  /* ---------- Lettering ---------- */
  const lower = (w) => (isTitle(w) ? { ...w, text: w.text.toLowerCase(), ...(w.sung && { sung: w.sung.toLowerCase() }) } : w);
  /** The line set once, as big as it goes in w by h, standing on `base`. Every surface it's seen on uses the same one. */
  function setLine(words, w, h, cx, base, most = 1.2) {
    const all = words.map((x) => ({ ...lower(x), act: undefined, tuck: false })), long = all.map((x) => kit.says(x).length + 1), sum = long.reduce((a, b) => a + b, 0); let best = null;
    for (let n = 1; n <= Math.min(all.length, 7); n++) {
      const rows = [[]]; let k = 0, left = sum, gone = 0; all.forEach((x, i) => { const want = left / (n - rows.length + 1); if (k && rows.length < n && k + long[i] / 2 > want) { rows.push([]); left = sum - gone; k = 0; } rows[rows.length - 1].push(x); k += long[i]; gone += long[i]; });
      const cuts = rows.map((r) => setType(r, FACE, false).cuts[0]), size = Math.min(w / Math.max(...cuts.map((c) => c.w)), h / ((rows.length - 1) * EM * 0.86 + EM * 0.98), (h * 0.95) / EM), ky = clamp(h / (size * EM * ((rows.length - 1) * 0.86 + 0.98)), 1, most), good = size * ky ** 0.45; if (!best || good > best.good * 1.03) best = { size, cuts, rows, ky, good };
    }
    if (!best) return { size: h / EM / 3, glyphs: [], dots: [], em: h / 3, ky: 1, top: base - h, w, base, cx };
    const s = best.size, ky = best.ky, lead = EM * 0.86 * s * ky, low = base - EM * 0.2 * s * ky, glyphs = [], dots = [];
    best.cuts.forEach((cut, r) => { const y = low - (best.cuts.length - 1 - r) * lead, x0 = cx - (cut.w * s) / 2 + cut.l * s; let part = 0; best.rows[r].forEach((word) => { let left = [...kit.says(word)].length; while (left > 0 && part < cut.parts.length) { const l = cut.parts[part++]; left -= [...l.s].length; for (const c of lettersOf(cut, l)) { const q = { s: c.s, x: x0 + c.x * s, y, dx: (-c.wide / 2) * s, at: l.t + c.late, word, font: cut.font, title: isTitle(word) }; glyphs.push(q); if (c.s === "i") dots.push(q); } } }); });
    // The two that hold the picture up: the title's if it's sung, or the first pair that share a word.
    const pair = dots.filter((d) => d.title).length > 1 ? dots.filter((d) => d.title).slice(0, 2) : dots.length > 1 ? (dots.find((d, i) => dots[i + 1] && dots[i + 1].word === d.word) ? dots.filter((d) => d.word === dots.find((e, i) => dots[i + 1] && dots[i + 1].word === e.word).word).slice(0, 2) : [dots[0], dots[dots.length - 1]]) : null;
    return { size: s, ky, em: EM * s, glyphs, pair, base, cx, w, top: low - (best.cuts.length - 1) * lead - EM * 0.75 * s, font: glyphs[0] && glyphs[0].font };
  }
  const RISE = 0.13;
  /** All of it, in one colour: every letter comes up from behind its own line, and a held one keeps on going. */
  function write(g, set, t, colour, late = 0) {
    if (!set.glyphs.length) return; g.fillStyle = colour; g.textBaseline = "alphabetic"; const em = set.em, k = set.size, ky = set.ky, tall = em * ky; t -= late;
    for (const q of set.glyphs) {
      const u = t - q.at; if (u <= -RISE) continue; const held = q.word.end - q.word.start, v = t - q.word.start, up = held > 0.7 ? 0.2 * out(clamp(v / held)) : 0, rest = u > 0.8 && !up; g.font = q.font;
      if (rest) { g.save(); g.translate(q.x, q.y); g.scale(k, k * ky); g.fillText(q.s, q.dx / k, 0); g.restore(); continue; }
      const p = spring(u + RISE, 13, 0.14); g.save(); if (u < 0.25) { g.beginPath(); g.rect(q.x - em, q.y - tall * 1.3, em * 2, tall * 1.56); g.clip(); } g.translate(q.x, q.y + tall * 0.95 * (1 - Math.min(1, p))); g.scale(k * (1 + 0.1 * (1 - p)), k * ky * (1 + up + 0.3 * (p - 1))); g.fillText(q.s, q.dx / k, 0); g.restore();
    }
  }
  /** How hard it's being sung right now: 1 on a word, and falling. */
  const beatAt = (words, t) => { let hit = 0, n = 0, x = 0; for (const w of words) { const u = t - w.start; if (u >= 0) { hit = Math.exp(-u / 0.16); n++; x = spring(u, 9, 0.2); } } return { hit, at: words.length ? Math.max(0, n - 1 + (n ? x : 0)) / words.length : 0 }; };

  /* ---------- Pearls, or not ---------- */
  function pearl(g, x, y, r, { slot = 0, turn = 0, light = 0, steel = 0, seen = 1 } = {}) {
    if (seen <= 0) return; g.save(); g.translate(x, y); g.globalAlpha = seen; g.fillStyle = "rgba(10,12,24,.4)"; g.beginPath(); g.ellipse(r * 0.16, r * 0.3, r * 1.04, r, 0, 0, TAU); g.fill();
    const a = clamp(light, -1, 1) * 0.42, q = g.createRadialGradient(a * r, -0.38 * r, r * 0.05, 0, 0, r); const tone = (p, s) => blend(p, s, steel);
    q.addColorStop(0, "#ffffff"); q.addColorStop(0.24, tone("#f6fbff", "#dfe6ee")); q.addColorStop(0.55, tone("#cfe0ee", "#9aa6b8")); q.addColorStop(0.8, tone("#a99faa", "#5a6274")); q.addColorStop(0.94, tone("#c9dcec", "#8b97a9")); q.addColorStop(1, tone("#7f8ca6", "#343b4c")); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    if (slot > 0) { g.rotate(turn * (Math.PI / 2) - 0.5); g.globalAlpha = seen * slot; g.fillStyle = "#11131c"; g.fillRect(-r * 0.93, -r * 0.13, r * 1.86, r * 0.26); g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(-r * 0.93, r * 0.13, r * 1.86, r * 0.06); }
    g.restore();
  }

  /* ---------- The set ---------- */
  // Everything's flat and stands somewhere: x and y as the advert sees them from the middle, z towards us.
  const camera = (yaw, pitch = 0) => { const c = Math.cos(yaw), s = Math.sin(yaw), p = Math.cos(pitch), q = Math.sin(pitch); return { yaw, at: (x, y, z) => [x * c + z * s, y * p + (z * c - x * s) * q], c, s, p, q }; };
  /** Draw on an upright board at depth z, in its own flat coordinates. */
  const upright = (g, cam, z, f) => { const [ox, oy] = cam.at(0, 0, z), [ax, ay] = cam.at(1, 0, z), [bx, by] = cam.at(0, 1, z); g.save(); g.transform(ax - ox, ay - oy, bx - ox, by - oy, ox, oy); f(g); g.restore(); };
  const shape = (g, cam, points) => { g.beginPath(); points.forEach(([x, y, z], i) => { const [X, Y] = cam.at(x, y, z); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.closePath(); };
  /** The sides of a board as thick as `d`, those that can be seen from here. */
  function edges(g, cam, poly, z, d, colour) { for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; shape(g, cam, [[...a, z], [...b, z], [...b, z - d], [...a, z - d]]); g.fillStyle = Math.abs(a[0] - b[0]) < Math.abs(a[1] - b[1]) ? colour : blend(colour, "#ffffff", 0.2); g.fill(); } }
  /** A length of timber between two points. */
  function timber(g, cam, a, b, w, dim = 0) { const [x, y] = cam.at(...a), [X, Y] = cam.at(...b), l = Math.hypot(X - x, Y - y); if (l < 1) return; g.save(); g.translate(x, y); g.rotate(Math.atan2(Y - y, X - x)); g.fillStyle = lay(g, "wood"); g.fillRect(0, -w / 2, l, w); g.fillStyle = "rgba(20,14,20,.42)"; g.fillRect(0, w * 0.18, l, w * 0.32); g.fillStyle = "rgba(255,240,225,.25)"; g.fillRect(0, -w / 2, l, w * 0.1); if (dim) { g.fillStyle = veil(NIGHT, dim); g.fillRect(0, -w / 2, l, w); } g.restore(); }

  /** Where everything stands, for a frame this size. The middle of the picture is 0, 0. */
  function plan(W, H) { const tall = H > W, m = Math.min(W, H), w = W * (tall ? 0.92 : 0.74), h = H * (tall ? 0.62 : 0.66), lip = H * (tall ? 0.24 : 0.25), px = W * (tall ? 0.49 : 0.43), back = px * 0.93, step = H * (tall ? 0.055 : 0.07), deep = H * (tall ? 0.13 : 0.16); return { W, H, tall, m, w, h, lip, top: lip - h, step, foot: lip + step + deep, plinth: [[-back, lip], [back, lip], [px, lip + step], [px, lip + step + deep], [-px, lip + step + deep], [-px, lip + step]], px, back }; }

  /** The panel: pearl film on chipboard, with the same words on both. `peel` goes from the top right corner to the bottom left. */
  function panel(g, P, set, t, { peel = 0, light = 0, hit = 0, ragged = 0 }) {
    const { w, h, lip, top, m } = P, L = Math.hypot(w, h), dx = -w / L, dy = h / L, D = peel * L, box = () => { g.beginPath(); g.rect(-w / 2, top, w, h); };
    if (D > 0.5) {
      g.save(); box(); g.clip(); g.save(); g.scale(m / 700, m / 700); g.fillStyle = lay(g, "chip"); g.fillRect(-3000, -3000, 6000, 6000); g.restore(); const s = g.createLinearGradient(0, top, 0, lip); s.addColorStop(0, "rgba(255,240,230,.2)"); s.addColorStop(1, "rgba(30,18,24,.34)"); g.fillStyle = s; g.fillRect(-w / 2, top, w, h);
      // Whoever built it left their sums on it.
      g.strokeStyle = "rgba(40,34,44,.55)"; g.lineWidth = m * 0.0022; g.beginPath(); for (let i = 0; i <= 12; i++) { const x = -w / 2 + (w * i) / 12; g.moveTo(x, lip); g.lineTo(x, lip - m * (i % 3 ? 0.014 : 0.03)); } g.moveTo(-w / 2, set.base - set.em * 0.2); g.lineTo(w / 2, set.base - set.em * 0.2); g.stroke();
      write(g, set, t, CHAR); g.restore();
    }
    g.save(); g.translate(w / 2, top); g.transform(dx, dy, -dy, dx, 0, 0); g.beginPath(); g.rect(D, -L * 2, L * 3, L * 4); g.clip(); g.transform(dx, -dy, dy, dx, 0, 0); g.translate(-w / 2, -top);
    if (D < L) {
      box(); g.clip(); const f = g.createLinearGradient(-w / 2, top, w / 2, lip); f.addColorStop(0, "#f8fcfe"); f.addColorStop(0.5, PALE); f.addColorStop(1, "#c4dfef"); g.fillStyle = f; g.fillRect(-w / 2, top, w, h);
      // The strip light, sliding over the film.
      const x = lerp(-w * 0.8, w * 0.8, light), b = g.createLinearGradient(x - w * 0.34, 0, x + w * 0.34, 0); b.addColorStop(0, "rgba(255,255,255,0)"); b.addColorStop(0.5, `rgba(255,255,255,${0.75 + 0.25 * hit})`); b.addColorStop(1, "rgba(255,255,255,0)"); g.save(); g.transform(1, 0, -0.35, 1, 0, 0); g.fillStyle = b; g.fillRect(-w * 2, top, w * 4, h); g.restore(); write(g, set, t, INK);
      if (ragged) { g.strokeStyle = "rgba(92,110,145,.35)"; g.lineWidth = m * 0.003; for (const [a, c, d] of [[0.62, 0.2, 0.09], [0.71, 0.34, 0.07], [0.3, 0.12, 0.05], [0.84, 0.58, 0.06]]) { g.beginPath(); g.ellipse(-w / 2 + w * a, top + h * c, w * d, w * d * 0.16, -0.7, 0, Math.PI); g.stroke(); } }
    }
    g.restore();
    if (D > 0.5 && D < L * 1.2) { // the film itself, curling back over
      const c = Math.min(D * 0.62, L * 0.13); g.save(); g.translate(w / 2, top); g.transform(dx, dy, -dy, dx, 0, 0); const sh = g.createLinearGradient(D, 0, D + c * 2.1, 0); sh.addColorStop(0, "rgba(14,16,30,.5)"); sh.addColorStop(1, "rgba(14,16,30,0)");
      // How far the fold reaches across the panel, either side.
      const across = [[0, 0], [-w, 0], [0, h], [-w, h]].map(([x, y]) => [x * dx + y * dy, -x * dy + y * dx]), ends = []; for (const [i, j] of [[0, 1], [1, 3], [3, 2], [2, 0]]) { const [a, p] = across[i], [b, q] = across[j]; if ((a - D) * (b - D) < 0) ends.push(p + ((q - p) * (D - a)) / (b - a)); }
      if (ends.length > 1) { const lo = Math.min(...ends), hi = Math.max(...ends), r = Math.min(c, (hi - lo) * 0.5), curl = (k) => { g.beginPath(); g.moveTo(D, lo); g.quadraticCurveTo(D + k, lo + r * 0.25, D + k, lo + r * 0.7); g.lineTo(D + k, hi - r * 0.7); g.quadraticCurveTo(D + k, hi - r * 0.25, D, hi); g.closePath(); }; g.fillStyle = sh; curl(c * 1.7); g.fill(); const q = g.createLinearGradient(D, 0, D + c, 0); q.addColorStop(0, "#8b9bb5"); q.addColorStop(0.22, "#dfeaf3"); q.addColorStop(0.48, "#ffffff"); q.addColorStop(0.78, "#b6c6d8"); q.addColorStop(1, "#6d7d99"); g.fillStyle = q; curl(c); g.fill(); }
      g.restore();
    }
  }

  /** The plinth: a board cut and painted to look like a block. The words are reflected in it, or something is. */
  function plinth(g, P, set, t, { light = 0, hit = 0, raw = 0, tape = 0 }) {
    const { plinth: poly, px, lip, step, foot, m, back } = P, path = () => { g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
    g.save(); path(); g.clip(); const top = g.createLinearGradient(0, lip, 0, lip + step); top.addColorStop(0, "#8fc4e6"); top.addColorStop(1, "#d9f1fd"); g.fillStyle = top; g.fillRect(-px, lip, px * 2, step + 1); const front = g.createLinearGradient(0, lip + step, 0, foot); front.addColorStop(0, "#9bcdeb"); front.addColorStop(0.2, "#6d9fca"); front.addColorStop(1, "#2f466b"); g.fillStyle = front; g.fillRect(-px, lip + step, px * 2, foot - lip - step);
    // The reflection arrives perfectly in time.
    const flip = (from, y, k, colour, a) => { g.save(); g.beginPath(); g.rect(-px, from, px * 2, y); g.clip(); g.globalAlpha = a; g.translate(0, from); g.scale(1, -k); g.translate(0, -set.base + set.em * set.ky * 0.17); write(g, set, t, colour); g.restore(); };
    flip(lip, step, 0.42, "#24406a", 0.42); flip(lip + step, foot - lip - step, 0.62, "#101a33", 0.5); const fade = g.createLinearGradient(0, lip + step, 0, foot); fade.addColorStop(0, "rgba(52,76,114,0)"); fade.addColorStop(1, "rgba(38,56,90,.95)"); g.fillStyle = fade; g.fillRect(-px, lip + step, px * 2, foot);
    g.fillStyle = `rgba(255,255,255,${0.8 + 0.2 * hit})`; g.fillRect(-px, lip + step - m * 0.003, px * 2, m * 0.005);
    const x = lerp(-px * 0.86, px * 0.86, light), wide = px * 0.1; g.save(); g.transform(1, 0, -0.25, 1, lip * 0.25, 0); for (const [k, a] of [[2.6, 0.12], [1.5, 0.2], [0.55, 0.85]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(x - wide * k * 0.5, lip, wide * k, foot - lip); } g.restore();
    if (tape) { g.save(); g.translate(0, lip + step + (foot - lip - step) * 0.36); g.rotate(-0.012); const d = (foot - lip) * 0.2; g.fillStyle = TAPE; g.globalAlpha = tape; g.fillRect(-px * 1.05, -d / 2, px * 2.1, d); g.fillStyle = "rgba(255,255,255,.28)"; g.fillRect(-px * 1.05, -d / 2, px * 2.1, d * 0.14); g.strokeStyle = "rgba(20,40,80,.35)"; g.lineWidth = m * 0.002; g.beginPath(); for (let i = -9; i < 10; i++) { const X = (i / 9) * px + (i % 3) * m * 0.02; g.moveTo(X, -d / 2); g.lineTo(X + m * 0.016 * (i % 2 ? 1 : -1), d / 2); } g.stroke(); g.restore(); }
    if (raw) { g.fillStyle = `rgba(20,16,24,${0.12 * raw})`; g.fillRect(-px, lip, px * 2, foot); } g.restore();
  }

  /** A spring clamp, biting whatever's at x, y. */
  function grip(g, x, y, s, a) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.lineJoin = "round"; g.lineCap = "round"; for (const k of [-1, 1]) { g.fillStyle = k < 0 ? "#0c0d13" : "#1b1d27"; g.beginPath(); g.moveTo(-6, k * 3); g.lineTo(26, k * 9); g.lineTo(70, k * 26); g.quadraticCurveTo(77, k * 26, 75, k * 18); g.lineTo(34, k * 2); g.lineTo(2, k * -1); g.closePath(); g.fill(); g.strokeStyle = "rgba(179,223,247,.35)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(26, k * 9 - 1); g.lineTo(69, k * 25); g.stroke(); g.fillStyle = "#c7564f"; g.beginPath(); g.moveTo(54, k * 20); g.lineTo(70, k * 26); g.quadraticCurveTo(77, k * 26, 75, k * 18); g.lineTo(58, k * 11); g.closePath(); g.fill(); } g.fillStyle = "#8b97a9"; g.beginPath(); g.arc(28, 0, 7, 0, TAU); g.fill(); g.strokeStyle = "#3b4356"; g.lineWidth = 1.6; for (const r of [2.4, 4.8]) { g.beginPath(); g.arc(28, 0, r, 0, TAU); g.stroke(); } g.restore(); }

  /** All of it, from wherever the camera is. `mess` is whether anybody has let the crew in. */
  function stage(g, P, set, t, { yaw = 0, pitch = 0, peel = 0, corner = 0, light = 0.3, hit = 0, slots = [0, 0], shine = [0, 0], mess = 0, card = light, tape = 0, pearls = 1 }) {
    const { W, H, m, w, h, lip, top, px, foot, plinth: poly } = P, cam = camera(yaw, pitch), L = lit(), F = Math.max(W, H);
    if (mess) { upright(g, cam, -m * 1.5, () => { const s = F / 420; g.save(); g.scale(s, s); g.translate(-450, -350); g.fillStyle = lay(g, "wall"); g.fillRect(-900, -700, 2700, 2100); g.restore(); lamp(g, L.ice, -W * 0.25, -H * 0.12, F * 1.7, 0.42); }); g.fillStyle = "#14141d"; shape(g, cam, [[-F * 3, foot, -m * 1.5], [F * 3, foot, -m * 1.5], [F * 3, foot, m * 3], [-F * 3, foot, m * 3]]); g.fill(); const [, fy] = cam.at(0, foot, 0); const q = g.createLinearGradient(0, fy, 0, fy + H); q.addColorStop(0, veil(PLUM, 0.75)); q.addColorStop(1, veil(NIGHT, 0.9)); g.fillStyle = q; g.fillRect(-F * 3, fy, F * 6, F * 2); }
    // A roll of paper, hung just wide enough.
    const bz = -m * 0.62, half = W * 0.56, up = -H * 0.56; if (mess) for (const s of [-1, 1]) { timber(g, cam, [s * (half + m * 0.05), up - m * 0.03, bz], [s * (half + m * 0.05), foot + H * 0.09, bz], m * 0.022, 0.55); }
    upright(g, cam, bz, () => { const q = g.createLinearGradient(0, up, 0, H * 0.55); q.addColorStop(0, "#0e0f18"); q.addColorStop(0.55, "#1f2536"); q.addColorStop(0.78, "#33425e"); q.addColorStop(1, "#141622"); g.fillStyle = q; g.fillRect(-half, up, half * 2, H * (mess ? 1.07 : 1.3)); g.save(); g.beginPath(); g.rect(-half, up, half * 2, H * 1.3); g.clip(); lamp(g, L.blue, 0, lip, F * 1.25, 0.55 + 0.2 * hit); lamp(g, L.ice, lerp(-W * 0.4, W * 0.4, light), top, F * 0.8, 0.22); g.restore(); if (mess) { g.fillStyle = "#cdbfb6"; g.fillRect(-half - m * 0.09, up - m * 0.045, half * 2 + m * 0.18, m * 0.045); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(-half - m * 0.09, up - m * 0.045, half * 2 + m * 0.18, m * 0.01); } });
    const rect = [[-w / 2, top], [w / 2, top], [w / 2, lip], [-w / 2, lip]];
    if (mess) { // what holds it up
      for (const s of [-0.36, 0.36]) { timber(g, cam, [s * w, top + h * 0.12, -m * 0.05], [s * w, foot, -m * 0.5], m * 0.036, 0.15); timber(g, cam, [s * w, foot - m * 0.012, -m * 0.03], [s * w, foot - m * 0.012, -m * 0.54], m * 0.034, 0.25); const [x, y] = cam.at(s * w, foot - m * 0.05, -m * 0.5); g.fillStyle = "#1a1b26"; g.beginPath(); g.ellipse(x, y, m * 0.1, m * 0.045, 0.08, 0, TAU); g.fill(); g.strokeStyle = "rgba(179,223,247,.3)"; g.lineWidth = m * 0.004; g.beginPath(); g.moveTo(x - m * 0.085, y - m * 0.012); g.quadraticCurveTo(x, y - m * 0.04, x + m * 0.085, y - m * 0.006); g.stroke(); }
      for (const y of [0.1, 0.52, 0.9]) timber(g, cam, [-w * 0.49, top + h * y, -m * 0.045], [w * 0.49, top + h * y, -m * 0.045], m * 0.035, 0.3); edges(g, cam, rect, 0, m * 0.03, "#8f7468");
    } else { g.fillStyle = "rgba(6,8,18,.4)"; g.fillRect(-w / 2 + m * 0.02, top + m * 0.03, w, h); }
    upright(g, cam, 0, () => panel(g, P, set, t, { peel: Math.max(peel, corner * 0.036), light, hit, ragged: mess && !peel }));
    const pz = m * 0.16; if (mess) { for (const s of [-0.7, 0.7]) timber(g, cam, [s * px, lip + m * 0.05, pz - m * 0.02], [s * px * 0.9, foot, pz - m * 0.26], m * 0.03, 0.2); edges(g, cam, poly, pz, m * 0.026, "#8d7164"); }
    upright(g, cam, pz, () => plinth(g, P, set, t, { light, hit, raw: mess ? 1 : 0, tape }));
    // The pearls are the i's, when there are any.
    const pts = set.pair ? set.pair.map((q) => [q.x + set.em * 0.003, q.y - set.em * set.ky * 0.655, q.at]) : [[-w / 2 + m * 0.045, top + m * 0.045, -9], [w / 2 - m * 0.1, top + m * 0.045, -9]], r = set.pair ? set.em * 0.093 : m * 0.021;
    if (pearls) upright(g, cam, m * 0.012, () => pts.forEach(([x, y, at], i) => { const u = t - at, p = spring(u + 0.02, 12, 0.2); if (u > -0.02) pearl(g, x, y - (1 - p) * r * 5, r * clamp(p, 0, 1.3), { light: light * 2 - 1, slot: shine[i], turn: slots[i], steel: mess || peel ? 0.8 : shine[i] * 0.5, seen: clamp((u + 0.02) / 0.06) }); }));
    if (mess) {
      const rz = m * 0.42, ry = -H * 0.545; timber(g, cam, [-W * 0.62, ry, rz], [W * 0.62, ry, rz], m * 0.014, 0.45); const cx = lerp(-W * 0.42, W * 0.42, card), cw = m * 0.2, ch = m * 0.13; upright(g, cam, rz, () => { g.save(); g.translate(cx, ry); g.rotate(0.03 * Math.sin(t * 2.1)); g.strokeStyle = "#cfd8e4"; g.lineWidth = m * 0.003; g.beginPath(); g.moveTo(-cw * 0.35, 0); g.lineTo(-cw * 0.35, -m * 0.03); g.moveTo(cw * 0.35, 0); g.lineTo(cw * 0.35, -m * 0.03); g.stroke(); lamp(g, L.white, 0, -ch * 0.7, m * 0.7, 0.3); g.fillStyle = "#f4f9fc"; g.fillRect(-cw / 2, -m * 0.03 - ch, cw, ch); g.fillStyle = TAPE; g.fillRect(-cw * 0.42, -m * 0.045, cw * 0.16, m * 0.03); g.fillRect(cw * 0.26, -m * 0.045, cw * 0.16, m * 0.03); g.restore(); });
      const [x, y] = cam.at(w / 2, top, m * 0.02); grip(g, x + m * 0.004, y + m * 0.012, m / 560, -0.42); const [a, b] = cam.at(-W * 0.6, foot + H * 0.03, m * 0.3); g.save(); g.translate(a, b); g.strokeStyle = "#0b0c12"; g.lineWidth = m * 0.009; g.beginPath(); g.moveTo(-m, m * 0.05); g.bezierCurveTo(-m * 0.3, -m * 0.12, m * 0.05, m * 0.16, m * 0.42, m * 0.03); g.stroke(); g.restore(); // a cable, of course
    }
  }

  /* ---------- Shots ---------- */
  const pristine = { mess: 0, peel: 0 };
  const boxFor = (P, words) => setLine(words, P.w * (P.tall ? 0.9 : 0.88), P.h * (P.tall ? 0.86 : 0.84), 0, P.lip - P.h * 0.05, P.tall ? 1.7 : 1.22);
  const centred = (g, W, H, z, f, x = 0, y = 0) => { g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-x, -y); f(); g.restore(); };

  // The advert, and what becomes of it. shot.cue says which moment, shot.from0 and to0 what state it's in.
  function set(env, words, { shot, until, title }) {
    const { W, H } = env, P = plan(W, H), hold = !words.length && shot.hold, said = words.length ? words : hold ? shot.hold.map((w) => ({ ...w, start: -9, end: -8.9 })) : null;
    const line = said || window.Lyrics.splitWords(title || "superficiel").map((w) => ({ ...w, text: w.text.toLowerCase(), start: shot.from + 0.3, end: shot.from + 1.6 })), type = boxFor(P, line), cue = shot.cue || "wide", end = until ?? (shot.next ? shot.next.from : shot.from + 8), long = Math.max(0.8, end - shot.from), first = words.length ? words[0].start : shot.from, last = words.length ? words[words.length - 1].end : shot.from + 1.5, k = shot.k || 0, side = k % 2 ? -1 : 1;
    const base = { slots: shot.slots || [0, 0], shine: shot.known ? [1, 1] : [0, 0], corner: shot.corner || 0, peel: shot.peel || 0, tape: shot.peel ? 1 : 0 };
    return (g, t, age) => {
      flood(g, W, H, NIGHT); over(g); const b = beatAt(words, t), q = clamp(age / long), push = 1 + 0.035 * q + 0.016 * b.hit, idle = words.length ? t - last - 0.6 : 0, sweep = clamp(0.06 + 0.88 * (!words.length ? 0.5 - 0.5 * Math.cos(age * 0.7) : idle > 0 ? 0.5 + 0.5 * Math.cos(idle * 0.7) : b.at)), s = { ...base, light: sweep, hit: b.hit };
      if (cue === "wide") { const loose = shot.known ? 1 : 0, z = loose ? lerp(0.9, 0.84, inOut(q)) + 0.012 * b.hit : push; centred(g, W, H, z, () => stage(g, P, type, t, { ...s, mess: loose, yaw: loose ? side * (0.16 + 0.12 * Math.sin(age * 0.5)) : 0 })); return; }
      if (cue === "glint") {
        // The light goes from one dot to the other. The second one has something on it.
        const from = type.pair ? Math.max(...type.pair.map((d) => d.at)) + 0.12 : last - 0.2, u = clamp((t - from) / 0.7), wink = Math.exp(-(((t - from - 0.62) / 0.11) ** 2)); centred(g, W, H, push, () => { stage(g, P, type, t, { ...s, light: t < from ? sweep * 0.4 : lerp(0.4, 0.75, inOut(u)), shine: [0, wink] }); if (type.pair && t > from && u < 1.0) { const [a, c] = type.pair, x = lerp(a.x, c.x, inOut(u)), y = lerp(a.y, c.y, inOut(u)) - type.em * type.ky * 0.655; g.globalCompositeOperation = "screen"; lamp(g, lit().white, x, y, type.em * 0.7, 0.9 * Math.sin(Math.PI * clamp(u * 0.85 + 0.1))); g.save(); g.translate(x, y); g.scale(1, 0.03); lamp(g, lit().white, 0, 0, type.em * 2.4, 0.9 * Math.sin(Math.PI * u)); g.restore(); over(g); } }); return;
      }
      if (cue === "corner") { const u = spring(t - last + 0.1, 8, 0.25), look = 0.4 * inOut(clamp((t - last + 0.3) / 0.9)); centred(g, W, H, push + 0.1 * look, () => { stage(g, P, type, t, { ...s, corner: Math.max(shot.corner || 0, clamp(u, 0, 1.2)), light: lerp(sweep, 0.96, look * 2.5) }); /* somebody's clamp, in the reflection */ g.save(); g.globalAlpha = 0.5; g.beginPath(); g.rect(-P.px, P.lip + P.step, P.px * 2, P.foot - P.lip - P.step); g.clip(); grip(g, P.px * 0.82, P.lip + P.step + (P.foot - P.lip - P.step) * 0.62, P.m / 760, 2.6); g.restore(); }, P.w * 0.05 * look, -P.h * 0.05 * look); return; }
      if (cue === "peel") {
        // Both screws give a quarter turn, and then there's no stopping it.
        const go = Math.max(first + 0.35, Math.min(type.pair ? Math.max(...type.pair.map((d) => d.at)) + 0.25 : last, last - 0.1, end - 1.1)), u = t - go, turn = clamp(spring(u, 10, 0.16), 0, 1.2), p = u < 0.3 ? 0.036 * (shot.corner || 0) + 0.02 * clamp(u / 0.3) : lerp(0.056, 0.9, inOut(clamp((u - 0.3) / Math.max(0.7, Math.min(1.5, end - go - 0.35))))), jerk = Math.exp(-Math.max(0, u - 0.3) / 0.2) * (u > 0.3 ? 1 : 0);
        centred(g, W, H, push + 0.02 * jerk, () => { g.save(); g.rotate(-0.012 * jerk * Math.cos(u * 26)); stage(g, P, type, t, { ...s, peel: p, slots: [turn, turn], shine: [clamp(u * 6 + 1), clamp(u * 6 + 1)] }); g.restore(); }); return;
      }
      if (cue === "side") { // the first time anybody has moved the camera
        const go = inOut(clamp((age - 0.12) / Math.min(2.2, long * 0.55))), yaw = side * (0.86 * go + 0.03 * Math.sin(age * 0.6)), z = lerp(0.96, P.tall ? 0.94 : 0.76, go) + 0.01 * b.hit; centred(g, W, H, z, () => stage(g, P, type, t, { ...s, mess: 1, yaw, pitch: 0.2 * go, light: 0.5 + 0.4 * Math.sin(age * 0.9) })); return;
      }
      if (cue === "rig") { // and they put it back, in front of everybody
        const n = shot.rig || [0, 1], r = lerp(n[0], n[1], inOut(clamp((t - first) / Math.max(0.6, last - first)))) , step = (a, c) => inOut(clamp((r - a) / (c - a))), over_ = n[1] >= 1 ? inOut(clamp((t - Math.min(last - 0.1, end - 0.72)) / 0.62)) : 0; // the film only goes back on once the line's been sung
        centred(g, W, H, lerp(P.tall ? 0.88 : 0.76, 0.84, r) + 0.012 * b.hit, () => stage(g, P, type, t, { ...s, mess: 1, yaw: side * 0.8 * (1 - step(0.15, 0.95)), pitch: 0.14 * (1 - step(0.1, 0.8)), peel: 0.9 * (1 - over_), corner: 1, slots: [2 - step(0, 0.4), 2 - step(0.1, 0.6)], shine: [1, 1], card: lerp(sweep, 0.1, step(0, 0.7)) })); return;
      }
      if (cue === "crop" || cue === "monitor") {
        const tail = cue === "monitor", away = tail ? inOut(clamp((t - Math.max(last + 0.15, shot.from)) / Math.min(2.6, Math.max(0.9, (end - last) * 0.5)))) : 0, into = inOut(clamp((age - 0.05) / 0.5)), near = P.tall ? 0.8 : 0.74, z0 = lerp(shot.opened ? near : 1, near, into);
        const inside = () => stage(g, P, type, t, { ...pristine, light: sweep, hit: b.hit, slots: [0, 0], shine: [0, 0], card: sweep });
        if (away < 1) centred(g, W, H, z0 * lerp(1, 0.6, away), () => stage(g, P, type, t, { ...s, mess: 1, peel: 0, corner: 1, tape: 1, slots: [0.93, 1.12], shine: [1, 1], light: sweep, yaw: 0 }));
        // Outside the four corners it's a mess. Inside, it's flawless.
        const k0 = P.tall ? 0.46 : 0.4, z = lerp(z0, k0, away), sy = lerp(0, -H * (P.tall ? 0.09 : 0.1), away), fw = W * z, fh = H * z, x = W / 2 - fw / 2, y = H / 2 + sy - fh / 2;
        if (away > 0) { g.globalAlpha = away; bench(g, env, P, x, y, fw, fh, t); g.globalAlpha = 1; }
        g.save(); g.beginPath(); g.rect(x, y, fw, fh); g.clip(); g.translate(x + fw / 2, y + fh / 2); g.scale(z, z); g.fillStyle = NIGHT; g.fillRect(-W, -H, W * 2, H * 2); inside(); g.restore();
        const c = P.m * 0.06, lw = P.m * 0.006; if (away < 1) { g.globalAlpha = into * (1 - away); g.strokeStyle = "#ffffff"; g.lineWidth = lw; g.lineCap = "butt"; g.beginPath(); for (const [X, Y, a, d] of [[x, y, 1, 1], [x + fw, y, -1, 1], [x, y + fh, 1, -1], [x + fw, y + fh, -1, -1]]) { g.moveTo(X + a * c, Y); g.lineTo(X, Y); g.lineTo(X, Y + d * c); } g.stroke(); g.globalAlpha = 1; }
        if (tail && away > 0) {
          // One screw rolls along the bench, and stops under the dot it used to be.
          const by = y + fh + P.m * 0.255, to = type.pair ? W / 2 + type.pair[1].x * z : W / 2 + fw * 0.2, start = Math.max(last + 0.15, shot.from) + 0.7, span = Math.max(1, Math.min(2.8, end - start - 1)), p = clamp((t - start) / span), roll = 1 - (1 - p) ** 2.6, X = lerp(-P.m * 0.1, to, roll), r = P.m * 0.026; g.globalAlpha = away; if (p > 0) { g.save(); g.translate(X, by - r); lamp(g, lit().dark, 0, r, r * 5, 0.6); g.rotate((X - to) / r); pearl(g, 0, 0, r, { slot: 1, steel: 0.9, turn: 0.32 }); g.restore(); } g.globalAlpha = 1;
          const black = clamp((t - end + 0.12) / 0.01); if (black) { g.fillStyle = "#000000"; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.6); }
        }
      }
    };
  }
  /** The bench at the end, with a little monitor on it. */
  function bench(g, env, P, x, y, w, h) {
    const { W, H } = env, m = P.m, F = Math.max(W, H), e = m * 0.035, by = y + h + m * 0.17, L = lit(); g.save(); g.fillStyle = NIGHT; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.6); g.save(); g.scale(F / 760, F / 760); g.fillStyle = lay(g, "wall"); g.fillRect(-100, -100, 1200, 1200); g.restore(); g.fillStyle = veil(NIGHT, 0.5); g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.6); const a = g.globalAlpha; lamp(g, L.ice, x + w / 2, y + h / 2, (w + h) * 1.7, 0.5 * a); g.globalAlpha = a;
    g.save(); g.translate(0, by); g.scale(m / 420, m / 420); g.fillStyle = lay(g, "wood"); g.fillRect(-200, 0, 2600, 2000); g.restore(); const q = g.createLinearGradient(0, by, 0, H); q.addColorStop(0, "rgba(20,18,30,.35)"); q.addColorStop(1, "rgba(12,12,20,.92)"); g.fillStyle = q; g.fillRect(-W * 0.1, by, W * 1.2, H * 1.4); g.fillStyle = "rgba(255,240,225,.35)"; g.fillRect(-W * 0.1, by, W * 1.2, m * 0.004); lamp(g, L.ice, x + w / 2, by + m * 0.1, w * 1.5, 0.35 * a); g.globalAlpha = a;
    g.fillStyle = "#0b0c12"; g.fillRect(x + w * 0.42, y + h, w * 0.16, m * 0.17); g.beginPath(); g.roundRect(x + w * 0.24, by - m * 0.012, w * 0.52, m * 0.026, m * 0.012); g.fill(); g.fillStyle = "#17181f"; g.beginPath(); g.roundRect(x - e, y - e, w + e * 2, h + e * 2.4, e * 0.7); g.fill(); g.strokeStyle = "rgba(179,223,247,.28)"; g.lineWidth = m * 0.003; g.stroke(); g.fillStyle = "#8fe0b0"; g.beginPath(); g.arc(x + w - e * 0.2, y + h + e * 0.72, m * 0.005, 0, TAU); g.fill(); g.restore();
  }

  // The same framing on one surface after another. The line never moves; only what's behind it is swapped.
  function close(env, words, { shot, until }) {
    const { W, H } = env, tall = H > W, m = Math.min(W, H), lip = H * (tall ? 0.72 : 0.76), raw = shot.known, look = shot.look % 3, F = Math.max(H, screen.h || H), type = setLine(words, W * (tall ? 0.92 : 0.86), lip - H * (tall ? 0.1 : 0.06), W / 2, lip, tall ? 1.7 : 1.15), L = lit(), long = Math.max(0.8, (until ?? shot.from + 4) - shot.from), side = shot.k % 2 ? -1 : 1;
    // [behind the words, below them, the words, what's reflected]
    const [wall, floor, ink, ghost] = raw ? [[CHIP, WOOD, CHAR, CHAR], ["#e4e9ec", CHIP, INK, "#5b463f"], ["#15161f", "#0b0c12", ICE, ICE]][look] : [[PALE, BLUE, INK, "#16294c"], ["#a6d6f1", "#33507c", "#0f1830", "#081022"], ["#0c0d15", "#07080d", PALE, ICE]][look], r = type.em * 0.093;
    return (g, t, age) => {
      const b = beatAt(words, t), z = 1 + 0.045 * out(clamp(age / long)) + 0.018 * b.hit, x = W * (side > 0 ? lerp(0.02, 0.98, b.at) : lerp(0.98, 0.02, b.at)); flood(g, W, H, wall); over(g); g.save(); g.translate(W / 2, lip); g.scale(z, z); g.translate(-W / 2, -lip);
      const sky = (a, c) => { const q = g.createLinearGradient(0, 0, 0, lip); q.addColorStop(0, a); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(-W * 0.1, -H * 0.1, W * 1.2, lip + H * 0.1); };
      if (raw && look === 0) { g.save(); g.scale(m / 600, m / 600); g.fillStyle = lay(g, "chip"); g.fillRect(-100, -100, 3000, 3000); g.restore(); sky("rgba(255,240,230,.16)", "rgba(30,18,24,.3)"); g.strokeStyle = "rgba(40,34,44,.5)"; g.lineWidth = m * 0.0024; g.beginPath(); for (let i = 0; i <= 24; i++) { g.moveTo((W * i) / 24, lip); g.lineTo((W * i) / 24, lip - m * (i % 4 ? 0.018 : 0.04)); } g.stroke(); }
      else if (raw && look === 1) { // one coat of white, and not a careful one
        g.save(); g.scale(m / 600, m / 600); g.fillStyle = lay(g, "chip"); g.fillRect(-100, -100, 3000, 3000); g.restore(); const roll = dice(shot.seed || 7), n = 6; for (let i = 0; i < n; i++) { const y = (lip * (i + 0.5)) / n, h = (lip / n) * 1.16, a = -W * 0.02 + roll() * W * 0.06, c = W * (0.95 + roll() * 0.09); g.fillStyle = veil(blend(wall, "#c8d6e0", roll() * 0.5), 0.93); g.fillRect(a, y - h / 2, c - a, h); for (let j = 0; j < 26; j++) { const Y = y - h / 2 + (h * j) / 26; g.fillStyle = veil(wall, 0.8); g.fillRect(a - W * 0.05 * roll(), Y, W * 0.06, (h / 26) * 0.6); g.fillRect(c, Y, W * 0.05 * roll(), (h / 26) * 0.6); } } sky("rgba(255,255,255,.12)", "rgba(40,52,80,.2)"); }
      else sky(blend(wall, look === 2 ? "#2a3448" : "#ffffff", look === 2 ? 0.1 : 0.45), look === 2 ? "#232c42" : blend(wall, look ? "#7db9e0" : "#c4dfef", 0.75));
      if (!raw || look === 2) { g.globalCompositeOperation = look === 2 ? "screen" : "source-over"; lamp(g, look === 2 ? L.blue : L.white, x, lip * 0.62, Math.max(W, H) * 0.95, (look === 2 ? 0.6 : 0.7) + 0.3 * b.hit); over(g); }
      // Below the line.
      g.save(); g.beginPath(); g.rect(-W * 0.1, lip, W * 1.2, F); g.clip(); if (raw && look < 2) { g.save(); g.translate(0, lip); g.scale(m / 420, m / 420); g.fillStyle = lay(g, "wood"); g.fillRect(-100, 0, 3000, 2000); g.restore(); } else { const q = g.createLinearGradient(0, lip, 0, F); q.addColorStop(0, blend(floor, look === 2 ? BLUE : "#ffffff", look === 2 ? 0.2 : 0.25)); q.addColorStop(1, blend(floor, "#000000", 0.35)); g.fillStyle = q; g.fillRect(-W * 0.1, lip, W * 1.2, H); }
      if (raw && look < 2) { const d = m * 0.13, y = lip + (H - lip) * 0.42; g.save(); g.translate(W / 2, y); g.rotate(0.014 * side); g.fillStyle = TAPE; g.fillRect(-W * 0.7, -d / 2, W * 1.4, d); g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(-W * 0.7, -d / 2, W * 1.4, d * 0.12); g.restore(); }
      // In the good version it's perfectly in time. Afterwards the reflection comes in a little late.
      const depth = F - lip; g.save(); g.globalAlpha = raw && look < 2 ? 0.16 : look === 2 ? 0.5 : 0.42; const wob = raw ? 0.004 * m * Math.sin(t * 5) : 0; g.translate(wob, lip); g.scale(1, -0.72); g.translate(0, -type.base + type.em * type.ky * 0.17); write(g, type, t, ghost, raw ? 0.2 : 0); g.restore(); if (!raw || look === 2) { const f = g.createLinearGradient(0, lip, 0, lip + depth); f.addColorStop(0, veil(blend(floor, "#000000", 0.35), 0)); f.addColorStop(1, veil(blend(floor, "#000000", 0.35), 0.95)); g.fillStyle = f; g.fillRect(-W * 0.1, lip, W * 1.2, depth * 1.1); g.save(); g.transform(1, 0, -0.3, 1, lip * 0.3, 0); for (const [k, a] of [[3, 0.08], [1.4, 0.16], [0.4, 0.8]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(x - W * 0.035 * k, lip, W * 0.07 * k, depth * 1.1); } g.restore(); }
      g.restore(); g.fillStyle = look === 2 ? veil(ICE, 0.6 + 0.4 * b.hit) : raw ? "rgba(40,26,30,.6)" : "rgba(255,255,255,.95)"; g.fillRect(-W * 0.1, lip - m * 0.002, W * 1.2, m * 0.005);
      write(g, type, t, ink); if (type.pair) for (const d of type.pair) { const u = t - d.at, p = spring(u + 0.02, 12, 0.2); if (u > -0.02) pearl(g, d.x, d.y - type.em * type.ky * 0.655 - (1 - p) * r * 5, r * clamp(p, 0, 1.3), { light: (x / W) * 2 - 1, slot: raw ? 1 : 0, turn: raw ? 1 : 0, steel: raw ? 0.8 : 0 }); }
      g.restore();
    };
  }

  // As close as it gets: one pearl, one line of light, and the other pearl in it. Later on it has a slot in it.
  function macro(env, words, { shot, until }) {
    const { W, H } = env, m = Math.min(W, H), tall = H > W, long = Math.max(1.5, (until ?? shot.from + 6) - shot.from), side = shot.k % 2 ? -1 : 1, R = m * (tall ? 0.62 : 0.6), L = lit();
    return (g, t, age) => {
      const q = clamp(age / long), z = lerp(1.16, 0.94, inOut(q)), lx = lerp(-0.75, 0.75, side > 0 ? q : 1 - q); flood(g, W, H, "#08090f"); over(g); const cx = W / 2 - side * W * (tall ? 0.16 : 0.13) * (1 - q), cy = H * 0.5; g.globalCompositeOperation = "screen"; lamp(g, L.blue, W / 2 + side * W * 0.3, H * 0.7, Math.max(W, H) * 1.1, 0.4); over(g);
      g.save(); g.translate(cx, cy); g.scale(z, z); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip(); const f = g.createRadialGradient(lx * R * 0.55, -R * 0.42, R * 0.05, 0, 0, R * 1.02); f.addColorStop(0, "#f6fbff"); f.addColorStop(0.3, "#b9cfe2"); f.addColorStop(0.62, "#6b7a97"); f.addColorStop(0.86, "#2c3248"); f.addColorStop(0.97, "#7f95b5"); f.addColorStop(1, "#1a1d2a"); g.fillStyle = f; g.fillRect(-R, -R, R * 2, R * 2);
      g.globalCompositeOperation = "screen"; lamp(g, glowOf("#a9808a"), -lx * R * 0.7, R * 0.45, R * 1.5, 0.35); lamp(g, L.ice, lx * R * 0.4, R * 0.8, R * 1.2, 0.35);
      g.save(); g.rotate(-0.6); g.translate(lx * R * 1.1, 0); for (const [w, a] of [[0.34, 0.1], [0.17, 0.2], [0.06, 0.95]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.ellipse(0, 0, R * w * 0.5, R * 1.05, 0, 0, TAU); g.fill(); } g.restore(); over(g);
      const sees = clamp((q - 0.25) / 0.3); if (sees) { g.globalAlpha = sees; pearl(g, side * R * 0.5, R * 0.3, R * 0.13, { light: lx, slot: shot.known ? 1 : 0, steel: shot.known ? 0.8 : 0, turn: 1, seen: sees * 0.9 }); g.globalAlpha = 1; }
      if (shot.known) { g.rotate(0.35 + 0.5 * inOut(q)); g.fillStyle = "#0a0b12"; g.fillRect(-R * 1.1, -R * 0.12, R * 2.2, R * 0.24); g.fillStyle = "rgba(230,242,252,.8)"; g.fillRect(-R * 1.1, R * 0.12, R * 2.2, R * 0.025); g.fillStyle = "rgba(140,160,190,.35)"; g.fillRect(-R * 1.1, -R * 0.12, R * 2.2, R * 0.05); }
      g.restore();
    };
  }
  const glows = {}, glowOf = (c) => (glows[c] ||= glow(c));

  /* ---------- The story ---------- */
  function script({ lines, duration }) {
    const sung = lines.filter((l) => l.words.length).map((l) => ({ ...l, words: l.words.map((w) => ({ ...w, act: undefined })) })), shots = [], N = sung.length, at = (i) => sung[i].words[0].start, stop = (i) => sung[i].words[sung[i].words.length - 1].end, end = duration || (N ? stop(N - 1) + 3 : 8), gap = (i) => (i + 1 < N ? at(i + 1) : end) - stop(i);
    if (!N) return shots;
    // Where it comes back: the title, or a chorus. Said twice in a row, it's one go.
    const goes = []; sung.forEach((l, i) => { const t = l.words.some(isTitle), last = goes[goes.length - 1]; if (!t && !l.opens) return; if (last && at(i) - last.t < 13 && (i - last.i < 5 || last.block === l.line)) { if (t && !last.title && i - last.i < 4) Object.assign(last, { i, title: true, t: at(i) }); return; } goes.push({ i, title: t, t: at(i) }); });
    const third = (q) => clamp(Math.round((N - 1) * q), 0, N - 1), held = (a, b) => { let k = a; for (let i = a; i <= b; i++) if (stop(i) - at(i) + gap(i) > stop(k) - at(k) + gap(k)) k = i; return k; };
    let glint, peel, repair; if (goes.length > 1) { glint = goes[0].i; peel = goes[1].i; repair = goes.length > 2 ? goes[goes.length - 1].i : null; } else { glint = goes.length && goes[0].i < N * 0.45 ? goes[0].i : N > 3 ? third(0.2) : -1; peel = N > 2 ? held(Math.max(glint + 1, third(0.4)), third(0.62)) : -1; }
    const tail = N - 1; if (repair === null || repair === undefined || repair <= peel) repair = Math.max(peel + 2, Math.min(tail - 1, third(0.82))); repair = Math.min(repair, Math.max(peel + 2, tail - Math.max(2, Math.round(N * 0.16)))); if (peel >= tail) peel = N > 3 ? tail - 1 : -1; repair = Math.min(Math.max(repair, peel + 1), tail);
    // By the last few lines it's all back in its place.
    const crop = peel < 0 ? N : Math.max(repair, tail - Math.max(1, Math.min(2, Math.floor((tail - repair) * 0.55)))), LOOKS = [0, 1, 2], used = { close: 0, wide: 0, side: 0, rest: 0 }; let run = 0, seenSide = false, corner = 0, cropped = false;
    const add = (from, scene, more) => { const prev = shots[shots.length - 1]; if (prev && from <= prev.from + 0.04) from = prev.from + 0.04; shots.push({ from, scene, words: [], label: "", way: 0, wipe: "cut", ...more }); };
    const rest = (from, until, i) => { const known = i >= peel && peel >= 0 && i < N && i >= 0, span = until - from, n = Math.max(1, Math.round(span / 6.5)), hold = i >= 0 ? sung[i].words : null; for (let j = 0; j < n; j++) { const a = from + (span * j) / n, k = used.rest++; if (known && i < crop && (!seenSide || j % 2 === 0)) { seenSide = true; add(a, "set", { cue: "side", hold, known, peel: 0.9, slots: [1, 1], k: used.side++ }); } else if (cropped) add(a, "set", { cue: "crop", hold, known, opened: true, k }); else add(a, "bead", { known, k }); } };
    if (at(0) > 1.6) rest(0, at(0) - 0.18, -1);
    sung.forEach((l, i) => {
      const known = peel >= 0 && i > peel, from = shots.length ? at(i) - 0.16 : 0, more = { words: l.words, label: l.label || l.text, chorus: l.chorus, known, corner, k: i }; let cue = null;
      if (i === tail && peel >= 0) cue = "monitor"; else if (i >= crop) cue = "crop"; else if (i === glint) cue = "glint"; else if (i === peel) cue = "peel"; else if (known && i >= repair) cue = "rig"; else if (known && !seenSide && i > peel + 1) { cue = "side"; seenSide = true; } else if (i === glint + 1 && peel > i) cue = "corner";
      if (cue === "rig") more.rig = [(i - repair) / Math.max(1, crop - repair), (i + 1 - repair) / Math.max(1, crop - repair)];
      if (cue === "crop" || cue === "monitor") { more.opened = cropped; cropped = true; }
      if (known) Object.assign(more, { peel: 0.9, slots: [1, 1] });
      if (cue) { add(from, "set", { ...more, cue }); run = 0; } else if (i === 0 || i === goes[0]?.i || run >= (known ? 2 : 3)) { add(from, "set", { ...more, cue: "wide" }); run = 0; } else { add(from, "close", { ...more, look: LOOKS[used.close++ % 3] }); run++; }
      if (cue === "corner") corner = 1;
      const pause = gap(i), stays = cue === "monitor" ? Infinity : cue === "peel" ? 1.9 : 0.9; if (pause > stays + 1.6 && i < tail) rest(stop(i) + stays, at(i + 1) - 0.18, i);
    });
    shots.forEach((s, i) => { s.until = shots[i + 1] ? shots[i + 1].from : end; });
    return shots;
  }

  // With nobody's timings to go by, the name goes through the whole thing on its own. What only happens once gets one shot, however long the song is.
  function telling(n) {
    if (n < 4) return ["glint", "wide", "glint"].slice(0, n);
    if (n < 7) return ["glint", "peel", ...(n > 4 ? ["side"] : []), "rig", ...(n > 5 ? ["crop"] : []), "monitor"];
    const spare = n - 7, share = [0.3, 0.55, 0.92, 1].map((x) => Math.round(spare * x)), some = (k, list) => Array.from({ length: share[k] - (share[k - 1] || 0) }, (_, i) => list[i % list.length]);
    return [...some(0, ["macro", "wide"]), "glint", "corner", ...some(1, ["macro", "wide", "glint"]), "peel", "side", ...some(2, ["wide", "macro", "side"]), "rig", "crop", ...some(3, ["crop"]), "monitor"];
  }
  function staging(shots, end) {
    // Too little left at the end to pull back from anything: the one before takes it.
    if (shots.length > 1 && end - shots[shots.length - 1].from < 3.5) { shots.pop(); shots[shots.length - 1].next = undefined; }
    if (shots.length) shots[shots.length - 1].until = end;
    const cues = telling(shots.length), at = (c) => { const i = cues.indexOf(c); return i < 0 ? Infinity : i; }, first = at("crop"), times = {};
    shots.forEach((s, i) => { const cue = cues[i], known = i > at("peel"); Object.assign(s, { cue, known, k: (times[cue] = (times[cue] ?? -1) + 1), corner: i > at("corner") ? 1 : 0, opened: i > first, ...(known && { peel: 0.9, slots: [1, 1] }), wipe: "cut" }); });
  }
  const showroom = (env, words, more) => (more.shot.cue === "macro" ? macro : set)(env, [], { ...more, shot: { k: 0, ...more.shot }, title: "superficiel" });
  return {
    id: "superficiel", name: "Superficiel",
    match: (title, artists) => plainly(title) === "superficiel" && artists.some((a) => /^blowsom$/i.test(a.trim())),
    casts: [{ loud: [FACE], voice: FACE, odd: FACE }], needs: [FACE], hits: ["drift"], knock: 0, shout: 0, gusto: 0, grit: 0.08, ways: [0], wipes: ["cut"],
    only: { showroom: 1 }, titles: ["showroom"], rest: "showroom", photos: [], inks: [{ ground: NIGHT, hero: PALE, a: ICE, b: BLUE, mode: "source-over" }],
    script, stage: staging, scenes: { set, close, bead: macro, showroom },
  };
});
