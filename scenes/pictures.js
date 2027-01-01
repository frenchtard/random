// A song that names a thing gets to see it, as big as the screen and printed in the song's own two inks.
// The drawings are glyphs of a typeface, see vendor/fonts/licenses/signs.txt.
"use strict";
Show.share(({ clamp, out, spring, over, flood, light, blend, legible, inkOn, board, stack, draw, screen }) => {
  // A glyph is only lines, so what they enclose gets coloured in: whatever can't be reached from outside. `body` and `line` are two pictures.
  const cut = new Map();
  function sheet(sign, size) {
    const key = sign + size; if (cut.has(key)) return cut.get(key);
    if (cut.size > 5) cut.clear();
    const line = board(size, size), g = line.getContext("2d", { willReadFrequently: true }); g.font = `${size * 0.7}px signs`; g.textAlign = "center"; g.textBaseline = "alphabetic";
    const m = g.measureText(sign), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, z = (size * 0.94) / Math.max(w, h, 1);
    g.setTransform(z, 0, 0, z, size / 2, size / 2); g.fillText(sign, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const n = size, px = g.getImageData(0, 0, n, n), seen = new Uint8Array(n * n), next = new Int32Array(n * n); let head = 0, tail = 0;
    const go = (i) => { if (!seen[i] && px.data[i * 4 + 3] < 130) { seen[i] = 1; next[tail++] = i; } };
    for (let i = 0; i < n; i++) { go(i); go(n * (n - 1) + i); go(i * n); go(i * n + n - 1); }
    while (head < tail) { const i = next[head++], x = i % n; if (x) go(i - 1); if (x < n - 1) go(i + 1); if (i >= n) go(i - n); if (i < n * (n - 1)) go(i + n); }
    const body = board(n, n), b = body.getContext("2d"), fill = b.createImageData(n, n); for (let i = 0; i < n * n; i++) fill.data[i * 4 + 3] = seen[i] ? px.data[i * 4 + 3] : 255; b.putImageData(fill, 0, 0);
    const made = { body, line }; cut.set(key, made); return made;
  }
  const tint = (pic, colour) => { const c = board(pic.width, pic.height), g = c.getContext("2d"); g.drawImage(pic, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height); return c; };
  // How each kind of thing moves once it's there, `u` seconds in. -> [across, down in sizes, turn, wide, high]
  const WAYS = {
    beat: (u) => { const p = (u * 1.2) % 1, f = 1 + 0.1 * Math.exp(-p / 0.09) + (p > 0.22 ? 0.06 * Math.exp(-(p - 0.22) / 0.09) : 0); return [0, 0, 0.03 * Math.sin(u), f, f]; },
    spin: (u) => [0, 0, u * 0.5, 1, 1],
    sway: (u) => [0.02 * Math.sin(u * 1.7), 0, 0.12 * Math.sin(u * 1.7 + 1), 1, 1],
    rise: (u) => [0.03 * Math.sin(u * 1.4), 0.1 - 0.09 * u, 0.06 * Math.sin(u * 1.1), 1, 1],
    fall: (u) => [0.06 * Math.sin(u * 2), -0.1 + 0.08 * u, 0.25 * Math.sin(u * 1.5), 1, 1],
    drive: (u) => [0.1 - 0.09 * u, 0.006 * Math.sin(u * 23), 0.015 * Math.sin(u * 5), 1, 1],
    ring: (u) => [0, 0, 0.3 * Math.exp(-((u * 0.9) % 1.6) * 1.6) * Math.sin(u * 26), 1, 1],
    lick: (u) => [0, 0, 0.03 * Math.sin(u * 5), 1 + 0.03 * Math.sin(u * 7.1), 1 + 0.07 * Math.sin(u * 9.3) + 0.03 * Math.sin(u * 17)],
  };
  function emblem(env, words) {
    const { W, H, roll, way } = env, found = window.Sense.signIn(words) || { sign: "🎵", how: "sway", i: 0 }, tall = H > W, calm = !env.mood.knock, at = words[found.i] ? words[found.i].start : words[0].start;
    const size = Math.min(W, H) * (tall ? 1.42 : 1.16), dark = light(way.ground) < 0.5, body = legible(way.a, way.ground, way.hero, 0.24), rim = blend(way.ground, way.b, 0.55), art = sheet(found.sign, Math.round(Math.min(760, size * Math.min(1.5, screen.dpr || 1)))), solid = tint(art.body, body), detail = tint(art.line, blend(body, light(body) > 0.45 ? "#000000" : "#ffffff", 0.42)), halo = tint(art.body, rim), far = tint(art.body, blend(way.ground, way.b, 0.28)), inside = inkOn(way, body);
    const rows = stack(env, words, { x: W * 0.05, y: H * (tall ? 0.08 : 0.06), w: W * 0.9, h: H * (tall ? 0.84 : 0.88) }, { most: tall ? 5 : 3, quickest: 0.3, enters: calm ? ["drift"] : ["slam", "plunge", "launch", "stamp"] }), over_ = board(W, H), o = over_.getContext("2d"), side = roll() < 0.5 ? 1 : -1, ox = W * (tall ? 0 : side * (0.05 + 0.1 * roll())), move = WAYS[found.how], seeds = Array.from({ length: tall ? 32 : 40 }, () => [roll(), roll(), roll()]);
    const speed = calm ? 0.6 : 1;
    return (g, t, age) => {
      flood(g, W, H, way.ground);
      env.encore?.(g, "wall", way.ground);
      const u = t - at, big = calm ? out((u + 0.35) / 0.9) : spring(u + 0.14, 13, 0.2), burst = Math.max(0, u + 0.14), [mx, my, turn, sx, sy] = move(Math.max(0, u) * speed);
      // Little ones drift about until the word comes, and are blown away by the real one.
      const drift = found.how === "rise" ? -0.09 : found.how === "fall" ? 0.09 : 0.03;
      seeds.forEach(([a, b, c], i) => {
        const s = Math.min(W, H) * (0.09 + 0.14 * c), x = W * (((i * 0.618 + a * 0.2) % 1) * 1.1 - 0.05), y = H * ((((((i / seeds.length + b * 0.15 + age * drift * (0.5 + c)) % 1) + 1) % 1) * 1.2 - 0.1)), dx = x - W / 2 || 1, dy = y - H / 2, d = Math.hypot(dx, dy) || 1, blow = (1 - Math.exp(-burst * 3.2)) * Math.max(W, H) * (0.18 + 0.3 * c);
        g.save(); g.translate(x + (dx / d) * blow, y + (dy / d) * blow); g.rotate((a - 0.5) * 0.9 + (0.5 - b) * age * 0.5 + blow * 0.002 * (i % 2 ? 1 : -1)); g.drawImage(i % 3 ? far : halo, -s / 2, -s / 2, s, s); g.restore();
      });
      const pose = (q, z) => { q.translate(W / 2 + ox + mx * size, H / 2 + my * size); q.rotate(turn + (1 - Math.min(1, big)) * -0.5 * side); q.scale(sx * big * z, sy * big * z); };
      if (big > 0.01) {
        // Its outline goes on spreading outwards, one ring after another.
        for (let k = 3; k >= 1; k--) { const p = ((Math.max(0, u) * 0.4 * speed + k / 3) % 1), z = 1.02 + 0.55 * p; g.save(); g.globalAlpha = 0.85 * (1 - p); pose(g, z); g.drawImage(k % 2 ? halo : far, -size / 2, -size / 2, size, size); g.restore(); }
      }
      const shake = calm ? 0 : clamp(1 - Math.abs(u) / 0.3), type = (q, ink) => { q.fillStyle = ink; for (const r of rows) { q.save(); q.translate(r.x + Math.sin(t * 1.3 + r.y) * W * 0.006, r.y - shake * H * 0.012 * Math.sin(u * 40)); draw(q, r.f.cut, r.f.w, r.f.h, t, r.enter); q.restore(); } };
      type(g, dark ? way.hero : legible(way.hero, way.ground, "#000000"));
      // Where the lettering crosses the picture it changes ink, exactly at the edge.
      if (big > 0.01) { o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = "source-over"; o.clearRect(0, 0, W, H); o.save(); pose(o, 1); o.drawImage(solid, -size / 2, -size / 2, size, size); o.globalCompositeOperation = "source-atop"; o.drawImage(detail, -size / 2, -size / 2, size, size); o.restore(); o.globalCompositeOperation = "source-atop"; type(o, inside); g.drawImage(over_, 0, 0); }
    };
  }
  // Only for lines that name something, see Sense.signIn.
  const odds = { emblem: ({ sign, n }) => (sign && n <= 9 ? 5 : 0) };
  return { scenes: { emblem }, odds, busy: ["emblem"], full: true };
});
