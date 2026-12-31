// How a song's vibe dresses its genre: the air behind the words, which scenes turn up, how dark it is and how hard it hits.
"use strict";
Show.dress(({ clamp, TAU, blend, light, glow, lamp }) => {
  // Lights are kept per colour, since making one costs more than drawing it.
  const lights = new Map();
  const lit = (colour, edge) => { const k = colour + (edge ? "o" : ""); if (!lights.has(k)) { if (lights.size > 60) lights.clear(); lights.set(k, glow(colour, edge)); } return lights.get(k); };
  // A shiny ball lit from the top left by a window, with light bouncing back up from the floor.
  const balls = new Map();
  function ball(colour) {
    if (balls.has(colour)) return balls.get(colour);
    if (balls.size > 40) balls.clear();
    const c = document.createElement("canvas"), R = 160, g = c.getContext("2d"); c.width = c.height = R * 2;
    const round = (x, y, r0, r1, stops) => { const f = g.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([p, k]) => f.addColorStop(p, k)); g.fillStyle = f; g.fillRect(0, 0, R * 2, R * 2); };
    g.beginPath(); g.arc(R, R, R - 1.5, 0, TAU); g.clip();
    round(R * 0.72, R * 0.6, 0, R * 1.55, [[0, blend(colour, "#ffffff", 0.42)], [0.3, colour], [0.72, blend(colour, "#000000", 0.42)], [1, blend(colour, "#000000", 0.62)]]);
    round(R * 1.25, R * 1.62, 0, R * 0.75, [[0, `${blend(colour, "#ffffff", 0.35)}88`], [1, `${colour}00`]]);
    // The window's reflection bends with the ball, and is brighter towards the top.
    const shine = g.createLinearGradient(R * 0.4, R * 0.25, R * 0.8, R * 0.95); shine.addColorStop(0, "rgba(255,255,255,.95)"); shine.addColorStop(1, "rgba(255,255,255,.12)");
    g.fillStyle = shine; g.beginPath(); g.moveTo(R * 0.36, R * 0.78); g.quadraticCurveTo(R * 0.42, R * 0.36, R * 0.86, R * 0.26); g.quadraticCurveTo(R * 0.92, R * 0.42, R * 0.88, R * 0.54); g.quadraticCurveTo(R * 0.6, R * 0.6, R * 0.52, R * 0.86); g.quadraticCurveTo(R * 0.42, R * 0.86, R * 0.36, R * 0.78); g.fill();
    g.strokeStyle = "rgba(255,255,255,.3)"; g.lineWidth = R * 0.035; g.lineCap = "round"; g.beginPath(); g.arc(R, R, R * 0.9, 0.25, 1.15); g.stroke();
    balls.set(colour, c);
    return c;
  }
  const wrap = (x) => ((x % 1) + 1) % 1;
  const at = (i, k) => wrap(Math.sin(i * 127.1 + k * 311.7) * 43758.5); // the same scatter every time
  const soft = (g) => (g.globalCompositeOperation = "source-over");
  // Scene inks come from the song. Choose the exposure from the paper
  // brightness, so a light cover has the same silhouette as a dark one.
  function tint(way, colour, power, limit = 0.26) {
    const delta = Math.abs(light(way.ground) - light(colour));
    return blend(way.ground, colour, Math.min(power, limit / Math.max(delta, 0.01)));
  }
  function gradient(g, x, y, dx, dy, ...colours) {
    const f = g.createLinearGradient(x, y, x + dx, y + dy);
    colours.forEach((c, i) => f.addColorStop(i / (colours.length - 1), c));
    return f;
  }
  function dot(g, x, y, r) {
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  // Pin catches are confined to the edges or to a very small area.
  function star(g, x, y, radius, colour, strength) {
    if (strength < 0.012) return;
    g.save(); g.translate(x, y); g.rotate(0.19); g.globalAlpha = strength;
    g.fillStyle = colour;
    for (let k = 0; k < 2; k++) {
      g.beginPath(); g.ellipse(0, 0, radius * 0.052, radius * (k ? 0.58 : 1), 0, 0, TAU);
      g.fill(); g.rotate(Math.PI / 2);
    }
    g.restore();
  }

  const AIR = {
    // Candlelight washes up from the hem of two silk drapes. Wind in a fold
    // moves the narrow specular edge first; the wide reflected pool lags it.
    candle(g, { W, H, way, phase }, t, jolt = 0) {
      soft(g);
      const m = Math.min(W, H), beat = clamp(jolt);
      const flick = 0.9 + 0.06 * Math.sin(t * 7.3) + 0.04 * Math.sin(t * 13.1 + 2);
      const fold = tint(way, "#000000", light(way.ground) > 0.5 ? 0.13 : 0.72);
      const highlight = tint(way, blend(way.a, way.hero, 0.43), 0.85, 0.36);
      for (let side = 0; side < 2; side++) {
        const c = tint(way, side ? way.b : way.a, 0.79);
        const flow = t * 0.42 + phase + side * 2.4;
        g.save();
        if (side) { g.translate(W, H); g.rotate(Math.PI); }
        const x = W * 0.15 + m * 0.046 * Math.sin(flow);
        lamp(g, lit(c), x, H * 0.87, Math.max(W, H) * 1.15, 0.78);
        for (let j = 0; j < 5; j++) {
          const left = W * 0.42 - m * j * 0.09;
          const bend = m * (0.25 + 0.13 * Math.sin(flow + j * 0.6));
          g.fillStyle = gradient(g, left - m * 0.27, H * 0.43, m * 0.23, m * 0.12, fold, c, highlight, fold);
          g.globalAlpha = 0.42 + 0.05 * beat;
          g.beginPath(); g.moveTo(-m, -H * 0.1); g.lineTo(left * 0.36, -H * 0.1);
          g.bezierCurveTo(left + bend, H * 0.31, left - bend, H * 0.48, left, H * 1.12);
          g.lineTo(-m, H * 1.12); g.fill();
        }
        g.save(); g.translate(x, H * 0.92); g.rotate(0.14 * Math.sin(flow * 3)); g.scale(0.53, 1.7);
        lamp(g, lit(highlight), 0, 0, m * 0.68, flick * (0.72 + 0.2 * beat));
        lamp(g, lit("#ffffff"), 0, 0, m * 0.22, 0.38 * flick);
        g.restore(); g.restore();
      }
    },

    // Lacquered sweets. Each big drop has a little bead running round it,
    // travelling behind it as well as in front. Their shadows stay on the paper.
    gloss(g, { W, H, way, phase }, t, jolt = 0) {
      soft(g);
      const m = Math.min(W, H), beat = clamp(jolt);
      const skins = [way.a, way.b, blend(way.a, way.hero, 0.3)].map(c => ball(tint(way, c, 0.88, 0.35)));
      const shade = lit(tint(way, "#000000", 0.64));
      for (let i = 0; i < 10; i++) {
        const near = i / 9, side = i % 2 ? 1 : -1;
        const r = m * (0.037 + 0.154 * near ** 1.8);
        const u = wrap(t * (0.31 - 0.12 * near) + at(i, 22) + phase);
        const hop = 4 * u * (1 - u), flat = 1 + 0.12 * (1 - hop) ** 3 - 0.035 * hop + 0.042 * beat;
        const x = W * (0.5 + side * (0.29 + 0.22 * at(i, 23))) + m * 0.025 * Math.sin(t * 0.6 + i);
        const base = H * (0.13 + Math.floor(i / 2) * 0.19 + at(i, 7) * 0.08);
        const y = base - m * (0.09 * hop + 0.046 * beat * (0.5 + near));
        const angle = phase + t * (0.89 + near) + i * 0.82;
        const bx = x + r * Math.cos(angle) * 1.38, by = y + r * Math.sin(angle - 1) * 0.71;
        const d = r * (0.4 + 0.11 * Math.sin(angle));
        const bead = () => g.drawImage(skins[(i + 1) % 3], bx - d / 2, by - d / 2, d, d);
        lamp(g, shade, x + r * 0.32, base + r * 0.34, r * 2.36, 0.62 - 0.28 * hop);
        g.globalAlpha = 0.34 + 0.45 * near;
        if (Math.sin(angle) < 0) bead();
        g.drawImage(skins[i % 3], x - r * flat, y - r / flat, r * 2 * flat, r * 2 / flat);
        if (Math.sin(angle) >= 0) bead();
        if (i > 5) star(g, x - r * 0.47, y - r * 0.43, r * 0.47, "#ffffff", Math.max(0, Math.cos(angle)) ** 8 * 0.71);
      }
      g.globalAlpha = 1;
    },

    // Two festoons of faraway lamps cross out of focus. A rack of the lens
    // brings one line of them briefly to pinpoints as its partner swells.
    bokeh(g, { W, H, way, phase }, t, jolt = 0) {
      soft(g);
      const m = Math.min(W, H), beat = clamp(jolt);
      const colours = [way.a, way.b, blend(way.a, way.hero, 0.36)].map(c => tint(way, c, 0.92, 0.35));
      for (let k = 0; k < 2; k++) {
        const focus = 0.5 + 0.5 * Math.sin(t * 0.65 + phase + Math.PI * k);
        const sag = 0.09 + 0.038 * Math.sin(t * 0.41 + k + phase);
        for (let j = 0; j < 11; j++) {
          const u = (j - 5) / 9, x = W * (0.5 + u + 0.028 * Math.cos(t * 0.42 + k));
          const y = H * ((k ? 0.74 : 0.16) + sag * (1 - 4 * u * u) + u * (k ? -0.26 : 0.29));
          const c = colours[(j + k) % 3], s = m * (0.059 + 0.23 * focus) * (0.72 + 0.42 * at(j, 2 + k));
          const a = 0.41 + 0.14 * Math.cos(t * 0.75 + j * 1.47) + 0.13 * beat;
          lamp(g, lit(c), x, y, s * 2.1, a * 0.59);
          lamp(g, lit(c, true), x, y, s, a);
          lamp(g, lit(way.hero), x, y, s * 0.62, a * (1 - focus) * 0.58);
        }
      }
      for (let i = 0; i < 14; i++) {
        const p = wrap(at(i, 2) + t * 0.023);
        lamp(g, lit(colours[i % 3], true), W * at(i, 3), H * (1 - p), m * (0.07 + 0.29 * at(i, 4)), 0.32 * Math.sin(p * Math.PI));
      }
    },

    // Streetlights refract through a window. Some drops remain pinned, others
    // swell, release and accelerate along a winding track. No previous frame needed.
    rain(g, { W, H, way, phase }, t, jolt = 0) {
      soft(g); g.save();
      const m = Math.min(W, H), beat = clamp(jolt);
      const colours = [way.a, way.b].map(c => tint(way, c, 0.88, 0.29));
      for (let i = 0; i < 12; i++) {
        const x = W * (at(i, 5) + 0.04 * Math.sin(t * 0.27 + i + phase)), y = H * (0.35 + 0.45 * at(i, 6));
        const s = m * (0.13 + 0.56 * at(i, 7)), c = colours[i % 2];
        lamp(g, lit(c), x, y, s * 1.68, 0.39);
        lamp(g, lit(c, true), x, y, s, 0.28 + 0.13 * beat);
      }
      const glint = tint(way, way.hero, 0.6, 0.41), shade = tint(way, "#000000", 0.8, 0.21);
      g.lineCap = "round";
      for (let i = 0; i < 96; i++) {
        const speed = at(i, 8), p = wrap(t * (0.04 + 0.11 * speed) + at(i, 9));
        const drop = clamp((p - 0.35) / 0.65), pinned = i >= 40;
        const v = pinned ? at(i, 11) : p * 0.12 + drop ** 1.8 * 1.05 - 0.015;
        const x = W * at(i, 10) + Math.sin(v * 19 + i + phase) * m * 0.009, y = H * v;
        const r = m * (0.0025 + 0.0083 * speed ** 2) * (pinned ? 0.81 : 1 + 0.5 * Math.min(1, p / 0.35));
        if (!pinned) {
          const length = H * (0.018 + drop * 0.17);
          g.strokeStyle = glint; g.lineWidth = r * 0.79; g.globalAlpha = 0.46;
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + r * Math.sin(v * 12), y - length / 2, x - r * 0.7, y - length); g.stroke();
        }
        g.globalAlpha = 0.75; g.fillStyle = shade; dot(g, x, y + r * 0.15, r);
        g.fillStyle = colours[i % 2]; dot(g, x, y, r * 0.82);
        g.fillStyle = glint; dot(g, x + r * 0.24, y + r * 0.32, r * 0.43);
        dot(g, x - r * 0.37, y - r * 0.4, r * 0.19);
        if (!pinned && speed > 0.62) {
          g.strokeStyle = glint; g.lineWidth = r * 0.13;
          g.beginPath(); g.arc(x, y, r * 0.9, 3.6, 5.3); g.stroke();
        }
      }
      g.restore();
    },

    // A long arcade of pillars disappearing into a floor of fog.
    fog(g, { W, H, way, phase }, t, jolt = 0) {
      soft(g);
      const m = Math.min(W, H), big = Math.max(W, H);
      const cold = tint(way, way.b, 0.73), glow = tint(way, way.a, 0.81);
      const shade = tint(way, "#000000", 0.75, 0.18);
      const centre = W * 0.5 + m * 0.07 * Math.cos(t * 0.23 + phase);
      lamp(g, lit(cold), centre, H * 0.58, big * 1.26, 0.82);
      for (let i = 1; i <= 6; i++) {
        const p = i / 6;
        for (const sign of [-1, 1]) {
          const x = centre + sign * W * (0.11 + p * p * 0.4), w = W * 0.16 * p * p;
          g.fillStyle = gradient(g, x, 0, -w * sign, 0, shade, way.ground, cold);
          g.globalAlpha = p * 0.83;
          g.fillRect(x - (sign === 1 ? w : 0), 0, w, H * (0.61 + 0.34 * p * p));
        }
      }
      g.globalAlpha = 1;
      g.fillStyle = gradient(g, 0, H * 0.51, 0, H * 0.49, way.ground + "00", way.ground + "b8", way.ground);
      g.fillRect(0, H * 0.51, W, H * 0.49);
      g.save(); g.translate(0, H * 0.78); g.scale(1.7, 0.58);
      for (let i = 0; i < 10; i++) {
        const p = wrap(at(i, 11) + t * (0.013 + 0.022 * at(i, 12)) * (i % 2 ? 1 : -1));
        const x = W * (p * 1.45 - 0.47), y = H * (0.47 * at(i, 13) - 0.1 + 0.061 * Math.sin(t * 0.53 + i + phase));
        lamp(g, lit(i % 3 ? cold : glow), x, y, big * (0.5 + 0.35 * at(i, 14)), Math.sin(Math.PI * p) * (0.62 + 0.19 * clamp(jolt)));
      }
      g.restore();
      const v = g.createRadialGradient(W / 2, H * 0.48, m * 0.25, W / 2, H * 0.48, big * 0.67);
      v.addColorStop(0, shade + "00"); v.addColorStop(1, shade + "b8"); g.fillStyle = v; g.fillRect(0, 0, W, H);
    },

    // A white-hot seam of coals breaks apart. The sparks spiral upwards,
    // leaving a tapered wake in the same colour as their point of origin.
    embers(g, { W, H, way, phase }, t, jolt = 0) {
      soft(g);
      const m = Math.min(W, H), big = Math.max(W, H), beat = clamp(jolt);
      const fire = tint(way, way.a, 0.91, 0.29), core = tint(way, blend(way.a, way.hero, 0.57), 0.86, 0.49);
      lamp(g, lit(fire), W * (0.5 + 0.16 * Math.sin(t * 0.7 + phase)), H * 1.17, big * (1.45 + 0.24 * beat), 0.84);
      for (let j = 0; j < 3; j++) {
        g.fillStyle = gradient(g, 0, H * 0.84, 0, H * 0.16, core, fire, way.ground);
        g.beginPath(); g.moveTo(0, H);
        for (let i = 0; i <= 48; i++) {
          const heat = 0.035 * at(i, j) + 0.014 * Math.sin(t * 2.3 + i + phase);
          g.lineTo(W * i / 48, H * (0.91 + 0.036 * j - heat - 0.023 * beat));
        }
        g.lineTo(W, H); g.fill();
      }
      for (let i = 0; i < 38; i++) {
        const x = at(i, 22) * W, y = H * (0.91 + 0.11 * at(i, 27));
        const s = m * (0.014 + at(i, 44) * 0.067);
        g.save(); g.translate(x, y); g.rotate(at(i, 33) - 0.5);
        g.fillStyle = gradient(g, 0, -s * 0.57, 0, s, core, fire, way.ground);
        g.globalAlpha = 0.54 + 0.27 * Math.sin(i + t * 1.9) + 0.14 * beat;
        g.beginPath(); g.moveTo(-s, 0); g.lineTo(-s * 0.37, -s * 0.5);
        g.lineTo(s, -s * 0.21); g.lineTo(s * 0.72, s * 0.33); g.lineTo(-s * 0.67, s * 0.25);
        g.fill(); g.restore();
      }
      for (let i = 0; i < 67; i++) {
        const own = at(i, 15), p = wrap(at(i, 16) + t * (0.16 + 0.28 * own));
        const turn = p * 9 + i + phase, x = W * (at(i, 17) + 0.075 * Math.sin(turn));
        const r = m * (0.0016 + 0.004 * own) * (1 - p * 0.63);
        const y = H * (0.97 - 1.02 * p), len = r * (3 + 9 * own + 6 * beat);
        const a = (1 - p) * (0.65 + 0.35 * Math.sin(t * 7 * (0.5 + own) + i));
        if (own > 0.7) lamp(g, lit(core), x, y, r * 19, a * 0.48);
        g.globalAlpha = a; g.fillStyle = core; g.beginPath(); g.moveTo(x - r, y);
        g.lineTo(x + r, y - r); g.lineTo(x - 0.66 * len * Math.cos(turn), y + len); g.fill();
      }
      g.globalAlpha = 1;
    },

    // Reflecting tiles on a rotating ball. Each column narrows at the limb.
    // The projected spots turn twice as fast as the mirrors that cast them.
    mirrorball(g, { W, H, way, phase }, t, jolt = 0) {
      soft(g);
      const m = Math.min(W, H), beat = clamp(jolt);
      const inks = [way.a, way.hero, way.b].map(c => tint(way, c, 0.89));
      const spin = t * 0.31 + phase;
      const r = m * 0.34, cx = phase > 3 ? W - r * 0.36 : r * 0.36, cy = r * 0.32;
      for (let row = -3; row <= 3; row++) for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU + spin * 2 + row * 0.21, z = Math.cos(a);
        if (z <= 0) continue;
        const lat = row * 0.35, x = W * (0.5 + Math.sin(a) * Math.cos(lat) * 0.61);
        const y = H * (0.49 + Math.sin(lat) * 0.55 + 0.119 * z), s = m * (0.05 + 0.095 * z);
        lamp(g, lit(inks[(i + row + 6) % 3], true), x, y, s, z * (0.49 + 0.19 * beat));
      }
      g.save(); g.translate(cx, cy); g.rotate(-0.2);
      g.fillStyle = tint(way, "#000000", 0.75, 0.13); dot(g, 0, 0, r);
      const step = TAU / 28;
      for (let j = -6; j <= 6; j++) {
        const y = r * Math.sin(j * step), c = Math.cos(j * step);
        for (let i = 0; i < 28; i++) {
          const turn = spin + i * step, z = Math.cos(turn);
          if (z <= 0) continue;
          const x = r * c * Math.sin(turn), w = r * step * c * z * 0.87, h = r * step * c * 0.87;
          const catchLight = Math.cos(turn * 5 + j * 0.68) ** 10;
          g.save(); g.translate(x, y); g.transform(1, 0, -Math.sin(turn) * Math.sin(j * step), 1, 0, 0);
          g.fillStyle = inks[(i + j + 6) % 3]; g.globalAlpha = 0.36 + 0.34 * at(i, j) + 0.3 * catchLight;
          g.fillRect(-w / 2, -h / 2, w, h);
          if (catchLight > 0.79 && (i + j) % 4 === 0) star(g, 0, 0, r * 0.21, "#ffffff", catchLight * z * 0.8);
          g.restore();
        }
      }
      const rim = g.createRadialGradient(0, 0, 0, 0, 0, r);
      rim.addColorStop(0, "#ffffff3b"); rim.addColorStop(0.52, "#ffffff00");
      rim.addColorStop(0.92, "#00000052"); rim.addColorStop(1, "#ffffff26");
      g.fillStyle = rim; dot(g, 0, 0, r);
      g.restore();
    },

    // A prism in late sun. The sun falls in narrow ribbons, with a second
    // reflection travelling across the lens in the opposite direction.
    daylight(g, { W, H, way, phase }, t, jolt = 0) {
      soft(g);
      const m = Math.min(W, H), big = Math.max(W, H), beat = clamp(jolt);
      const sun = tint(way, blend(way.a, way.hero, 0.33), 0.9, 0.37), cool = tint(way, way.b, 0.74, 0.27);
      const x = W * (0.11 + 0.067 * Math.sin(t * 0.3 + phase)), y = -H * 0.02;
      lamp(g, lit(sun), x, y, big * (1.3 + 0.1 * beat), 0.9);
      lamp(g, lit(cool), W * (1 + 0.06 * Math.sin(t * 0.21)), H * (0.9 + 0.08 * Math.cos(t * 0.26)), big * 0.84, 0.73);
      g.save(); g.translate(x, y);
      for (let i = 0; i < 8; i++) {
        const a = 0.34 + i * 0.17 + 0.04 * Math.sin(t * 0.35 + i);
        const w = 0.023 + 0.044 * at(i, 18);
        g.fillStyle = i % 3 ? sun : cool;
        g.globalAlpha = 0.25 + 0.13 * Math.sin(t * 0.6 + i * 2.1);
        g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, big * 1.6, a - w, a + w); g.fill();
      }
      g.restore();
      for (let i = 0; i < 7; i++) {
        const d = at(i, 45) * 1.56, r = m * (0.019 + 0.09 * at(i, 87));
        const u = x + (W / 2 - x) * d, v = H * 0.53 * d;
        const shade = i % 2 ? sun : cool;
        lamp(g, lit(shade, true), u, v, r * 2.9, 0.24 + 0.06 * beat);
        g.save(); g.translate(u, v); g.rotate(t * 0.09 + i);
        g.beginPath();
        for (let j = 0; j < 6; j++) g.lineTo(r * Math.cos(j * TAU / 6), r * Math.sin(j * TAU / 6));
        g.closePath(); g.fillStyle = shade; g.globalAlpha = 0.25; g.fill();
        g.strokeStyle = sun; g.lineWidth = m * 0.002; g.globalAlpha = 0.47; g.stroke(); g.restore();
      }
    },
  };

  //   air     what's behind the words      ways   which colourways, all from the cover (the genre's own if not given)
  //   lift    whether choruses keep the genre's own burst
  //   knock   times how hard words land    odds   times how likely each scene is        sway   whether everything rocks
  return {
    sultry: { air: AIR.candle, ways: [1, 3, 1], knock: 0.75, sway: true, odds: { downpour: 1.8, arena: 0.3, shadows: 2.6, ink: 2.4, chrome: 2, projector: 1.8, signs: 2, elastic: 1.6, satinWords: 1.3, dominoes: 0.4, flaps: 0.3, march: 0.4, pile: 0.4, lift: 0.4, magnets: 0.3, crowd: 0.6, wheel: 0.5, melt: 2, swarm: 1.3, marquee: 1.3, shatter: 0.2, crossword: 0.4, kaleido: 0.8, banners: 2.4, helix: 2, taffy: 1.7, eclipse: 1.8, lens: 1.7, spill: 1.6, slowturn: 1.8, passing: 1.2, water: 1.2, flag: 1.5, tape: 0.2, stairs: 0.3, tower: 0.3, reels: 0.4, canyon: 0.3, vortex: 0.4, levels: 0.5, mosaic: 0.6, monolith: 0.7 } },
    flirty: { air: AIR.gloss, ways: [0, 2, 1], lift: true, knock: 0.7, sway: true, odds: { downpour: 0.5, arena: 0.9, elastic: 2.4, magnets: 2, chrome: 1.8, wheel: 1.6, dominoes: 1.5, signs: 1.4, cutout: 1.3, ribbon: 1.2, slam: 0.4, pile: 0.8, murmur: 0.4, ink: 0.5, shadows: 0.6, tunnel: 0.5, crossword: 1.6, globe: 1.6, marquee: 1.6, kaleido: 1.4, melt: 1.3, shatter: 0.3, reels: 2.4, taffy: 2.4, lens: 2, levels: 1.5, accordion: 1.6, cube: 1.6, flight: 1.2, stairs: 1.4, emblem: 1.4, monolith: 0.1, eclipse: 0.4, canyon: 0.4, vortex: 0.5, tape: 0.5, water: 0.3, banners: 0.6 } },
    tender: { air: AIR.bokeh, ways: [0, 2, 3], knock: 0.4, odds: { downpour: 1.3, arena: 1.2, ink: 2.2, origami: 1.8, ribbon: 1.8, shadows: 1.7, elastic: 1.6, cutout: 1.4, murmur: 1.8, slam: 0.4, pile: 0.3, chase: 0.4, march: 0.3, tunnel: 0.3, chrome: 0.4, stitched: 2.6, swarm: 1.4, crossword: 1.2, shatter: 0.1, marquee: 0.5, melt: 0.6, banners: 2.4, spill: 2.2, passing: 2, flag: 1.8, water: 2, cascade: 1.5, lens: 1.2, slowturn: 1.5, aurora: 1.2, tape: 0.1, vortex: 0.2, canyon: 0.2, levels: 0.3, slices: 0.4, reels: 0.3, monolith: 0.3, extrude: 0.4, tower: 0.4, inside: 0.7 } },
    sad: { air: AIR.rain, ways: [1, 3, 1], knock: 0.5, odds: { downpour: 3, arena: 0.9, ink: 2.8, shadows: 2.2, projector: 2.2, murmur: 2, echo: 1.3, signs: 1.4, wheel: 0.2, crowd: 0.5, march: 0.3, magnets: 0.3, pile: 0.5, chase: 0.5, ribbon: 0.5, melt: 2.2, stitched: 1.4, swarm: 1.4, shatter: 0.8, kaleido: 0.3, marquee: 0.5, globe: 0.6, spill: 3, water: 3, passing: 2, eclipse: 2, banners: 1.5, monolith: 1.4, slowturn: 1.8, helix: 0.9, aurora: 1.2, cascade: 1, tape: 0.2, reels: 0.1, taffy: 0.4, stairs: 0.4, levels: 0.4, extrude: 0.4, cube: 0.5, accordion: 0.7, canyon: 0.6 } },
    dark: { air: AIR.fog, ways: [1], knock: 1, odds: { downpour: 2, arena: 0.7, shadows: 3, projector: 2.2, ink: 2, tunnel: 1.5, echo: 1.5, signs: 1.3, wheel: 0.1, ribbon: 0.2, magnets: 0.1, origami: 0.4, crowd: 0.6, melt: 2, shatter: 1.7, swarm: 1.5, kaleido: 0.6, stitched: 0.5, crossword: 0.5, marquee: 0.5, globe: 0.4, monolith: 3.4, eclipse: 2.6, canyon: 2, vortex: 2.2, inside: 1.6, slices: 1.5, helix: 1.2, spill: 1.4, slowturn: 1.3, reels: 0.1, taffy: 0.2, stairs: 0.4, extrude: 0.5, banners: 0.7, levels: 0.6, flag: 0.6 } },
    fierce: { air: AIR.embers, lift: true, knock: 1.25, odds: { downpour: 0.3, arena: 1.5, slam: 1.7, pile: 1.7, chrome: 1.7, stack: 1.4, dominoes: 1.4, tunnel: 1.4, ribbon: 0.3, magnets: 0.4, cutout: 0.7, ink: 0.5, murmur: 0.3, shatter: 2.6, melt: 1, swarm: 0.8, stitched: 0.3, crossword: 0.7, tape: 2.6, tower: 2.2, canyon: 2.2, extrude: 2, levels: 1.8, vortex: 1.7, slices: 1.8, monolith: 1.8, inside: 1.6, flight: 1.6, mosaic: 1.4, water: 0.1, spill: 0.2, banners: 0.2, passing: 0.3, taffy: 0.4, aurora: 0.3, flag: 0.7 } },
    party: { air: AIR.mirrorball, lift: true, knock: 1.1, sway: true, odds: { downpour: 0.2, arena: 2.4, wheel: 1.6, elastic: 1.7, signs: 1.5, chrome: 1.6, march: 1.4, tunnel: 1.4, lift: 1.4, murmur: 0.2, shadows: 0.6, ink: 0.5, marquee: 2.2, kaleido: 1.9, globe: 1.7, shatter: 1.2, stitched: 0.3, levels: 2.6, reels: 2.2, cube: 1.8, accordion: 1.8, vortex: 1.6, extrude: 1.7, stairs: 1.5, flight: 1.5, tape: 1.4, inside: 1.5, helix: 1.3, water: 0.1, spill: 0.2, monolith: 0.2, banners: 0.3, eclipse: 0.3, passing: 0.4 } },
    sunny: { air: AIR.daylight, ways: [0, 2, 0, 2], lift: true, knock: 0.9, sway: true, odds: { downpour: 0.1, arena: 1.4, origami: 2.4, ribbon: 1.7, magnets: 1.8, elastic: 1.7, wheel: 1.5, shadows: 1.5, cutout: 1.3, signs: 0.3, projector: 0.4, tunnel: 0.6, globe: 2, crossword: 1.6, kaleido: 1.5, stitched: 1.5, marquee: 0.8, melt: 0.6, shatter: 0.3, stairs: 2.2, flag: 2, extrude: 1.8, taffy: 1.8, cascade: 1.7, accordion: 1.5, flight: 1.4, emblem: 1.4, cube: 1.3, reels: 1.3, monolith: 0.1, eclipse: 0.2, vortex: 0.3, canyon: 0.5, spill: 0.4, aurora: 0.5, slices: 0.6 } },
    dreamy: { air: "wash", ways: [1, 3], knock: 0.4, odds: { downpour: 2.2, arena: 1, ink: 2.8, shadows: 1.7, projector: 1.6, signs: 1.5, elastic: 1.4, echo: 1.4, slam: 0.4, pile: 0.4, march: 0.4, stack: 0.6, chase: 0.5, swarm: 2.4, kaleido: 2, melt: 1.5, stitched: 1, shatter: 0.2, crossword: 0.5, marquee: 0.6, aurora: 3, passing: 2.6, water: 2.2, slowturn: 2.4, eclipse: 1.9, helix: 1.8, banners: 1.6, inside: 1.4, spill: 1.5, flag: 1.2, tape: 0.1, tower: 0.3, reels: 0.3, levels: 0.5, stairs: 0.4, canyon: 0.5, extrude: 0.4, monolith: 0.6, slices: 0.7 } },
  };
});
