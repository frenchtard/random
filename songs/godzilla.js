// Godzilla · LOCKED GROOVE. What looks like a sun over a wrecked city
// is the paper label of a single. The thing cutting the skyline is its stylus.
Show.tailor((kit) => {
  "use strict";
  const { TAU, dice, board, plate, clamp, lerp } = kit;
  const ink = "#070c12", steel = "#213b4d", lake = "#4e95a2", blue = "#96e5db";
  const red = "#fe3525", rust = "#a41c21", hot = "#ffad47", milk = "#fff2cc";
  const ease = (u) => (u = clamp(u), u * u * (3 - 2 * u));
  const mod = (x, n) => ((x % n) + n) % n;
  const span = (w) => w.sung ?? w.text;
  const burst = (x) => Math.exp(-Math.max(0, x) * 13);
  function rect(g, c, x, y, w, h) {
    g.fillStyle = c; g.fillRect(x, y, w, h);
  }
  function poly(g, c, ...p) {
    g.beginPath(); g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.closePath(); g.fillStyle = c; g.fill();
  }
  function line(g, c, width, ...p) {
    g.beginPath(); g.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
    g.lineWidth = width; g.strokeStyle = c; g.stroke();
  }
  function disc(g, c, x, y, r, w) {
    g.beginPath(); g.arc(x, y, r, 0, TAU);
    if (w) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
    else { g.fillStyle = c; g.fill(); }
  }
  function gradient(g, y, h, ...colours) {
    const grad = g.createLinearGradient(0, y, 0, y + h);
    colours.forEach((c, i) => grad.addColorStop(i / (colours.length - 1), c));
    return grad;
  }
  function flare(g, x, y, r, col) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, col); grad.addColorStop(1, col.slice(0, 7) + "00");
    rect(g, grad, x - r, y - r, 2 * r, 2 * r);
  }
  function glint(g, x, y, r, c) {
    poly(g, c, x - r, y, x - r * 0.06, y - r * 0.045, x, y - r * 0.52, x + r * 0.06, y - r * 0.045, x + r, y, x + r * 0.06, y + r * 0.045, x, y + r * 0.52, x - r * 0.06, y + r * 0.045);
  }

  // Bounded artwork shared by all shots. No words, clocks or screen dimensions in the cache.
  let grain, dots, town, foil;
  function paper(g, W, H) {
    if (!grain) {
      grain = board(256, 256);
      const z = grain.getContext("2d"), r = dice(801), d = z.createImageData(256, 256);
      for (let i = 0; i < d.data.length; i += 4) {
        d.data[i] = d.data[i + 1] = d.data[i + 2] = r() < 0.52 ? 0 : 242;
        d.data[i + 3] = 45 * r() ** 3;
      }
      z.putImageData(d, 0, 0);
      for (let i = 0; i < 80; i++) rect(z, i % 2 ? "#f8eab383" : "#03040899", r() * 256, r() * 256, r() * 3, 0.7);
    }
    g.save();
    const scale = Math.min(W, H) / 720;
    g.scale(scale, scale);
    rect(g, g.createPattern(grain, "repeat"), 0, 0, W / scale, H / scale);
    g.restore();
  }
  function screen(g, x, y, w, h) {
    if (!dots) {
      dots = board(16, 16);
      const z = dots.getContext("2d");
      for (const [a, b] of [[4, 4], [12, 12]]) disc(z, "#150f1e4d", a, b, 2.85);
    }
    rect(g, g.createPattern(dots, "repeat"), x, y, w, h);
  }

  // The waterfront is one continuous negative. The two halves of the cut must line up.
  function skyline() {
    if (town) return town;
    const c = town = board(2200, 880), g = c.getContext("2d"), r = dice(713);
    g.scale(1.25, 1.25); g.translate(380, -100);
    for (const layer of [0, 1, 2]) {
      const wall = ["#324e5e", "#162a3b", ink][layer], side = ["#ef8d5b", "#af4b39", "#4b2a2b"][layer];
      for (let x = -385; x < 1390;) {
        const w = 17 + r() * (30 + layer * 24), h = (40 + r() ** 1.9 * (265 - 65 * layer)) * (1 + 0.25 * Math.sin(x / 46));
        const y = 773 - h, strip = x < 500 ? x + w * 0.78 : x;
        rect(g, wall, x, y, w + 1, h + 30);
        rect(g, side, strip, y, w * 0.22, h);
        rect(g, wall, x + w * 0.25, y - 10, w * 0.55, 11);
        rect(g, wall, x + w * 0.35, y - 15, w * 0.22, 6);
        if (r() < 0.4) {
          line(g, wall, 2, x + 7, y, x + 7, y - 44);
          rect(g, hot, x + 5, y - 47, 4, 4);
        }
        for (let j = 9; j < h; j += 9) for (let i = 5; i < w - 3; i += 7) {
          if (r() < 0.36) rect(g, [hot, red, milk, lake, blue, ink][Math.floor(r() * 6)], x + i, y + j, 3.4, 4);
        }
        if (r() < 0.25) rect(g, lake, x, y, 2, h);
        x += w;
      }
    }
    // A stepped radio tower with three faces and a transmission mast.
    g.translate(652, 0);
    for (const [w, y, h] of [[37, 339, 83], [63, 379, 114], [99, 411, 140], [127, 506, 270]]) {
      rect(g, ink, -w / 2, y, w, h);
      poly(g, "#273f4a", -w / 2, y, -w / 2, y + h, -w * 0.14, y + h, -w * 0.14, y - 9);
      poly(g, "#101926", -w * 0.14, y - 9, w / 2, y, w / 2, y + h, -w * 0.14, y + h);
      line(g, hot, 3, -w / 2, y + h, -w / 2, y, -w * 0.14, y - 9);
      for (let x = -w / 2 + 5; x < w / 2; x += 8) {
        rect(g, ink, x, y + 6, 4, h - 7);
        for (let j = 9; j < h - 1; j += 11) if (r() < 0.39) rect(g, x < 0 ? hot : blue, x, y + j, 3, 7);
      }
    }
    for (const dx of [-12, 0, 12]) {
      const y = dx ? 283 : 196;
      line(g, ink, dx ? 3 : 6, dx, 350, dx, y);
      for (let a = y + 30; a < 340; a += 24) rect(g, ink, dx - 7, a, 15, 3);
    }
    poly(g, ink, -13, 342, 0, 259, 14, 342);
    return c;
  }
  function tank(g, x, y, scale, t, damage) {
    g.save(); g.translate(x, y); g.scale(scale, scale);
    for (let i = -1; i <= 1; i++) line(g, ink, 10, 64 * i, 0, 49 * i, -144);
    for (const d of [-1, 1]) line(g, ink, 5, d * 59, -35, -d * 49, -133);
    g.save(); g.translate(0, -135); g.rotate(damage * -0.22); g.translate(-8 * damage, 0);
    rect(g, ink, -68, -110, 136, 114);
    rect(g, rust, 27, -104, 39, 101);
    for (let i = -60; i <= 65; i += 9) rect(g, i > 50 ? hot : "#3e3033", i, -105, 2, 102);
    for (const a of [-94, -75, -24, -10]) rect(g, ink, -72, a, 144, 6);
    poly(g, ink, -86, -106, -3, -147, 84, -106);
    poly(g, red, -3, -147, 84, -106, 35, -106);
    for (const i of [-65, -46]) line(g, ink, 4, i, 45, i, -126);
    for (let i = -110; i < 46; i += 12) rect(g, ink, -67, i, 23, 3);
    rect(g, ink, -4, -163, 5, 23);
    disc(g, red, -2, -165, 6);
    flare(g, 0, -165, 62, "#ff3a22c0");
    glint(g, -2, -165, 19 + 10 * Math.cos(t * 3), milk);
    g.restore(); g.restore();
  }
  function wires(g, dx, base) {
    g.save(); g.translate(dx, base);
    for (let j = 0; j < 5; j++) {
      g.lineWidth = j === 0 ? 6 : 2.5; g.strokeStyle = ink;
      g.beginPath(); g.moveTo(-500, -426 + 37 * j);
      g.quadraticCurveTo(215, 260 - j * 9, 955, -182 + j * 16);
      g.lineTo(1700, -260); g.stroke();
    }
    line(g, ink, 19, 919, 100, 966, -278);
    for (let i = 0; i < 3; i++) {
      const x = 959 - i * 6, y = -230 + i * 63;
      line(g, ink, 9, x - 65, y, x + 75, y + 6);
      for (let a = -50; a <= 50; a += 25) rect(g, ink, x + a, y - 11, 9, 16);
    }
    g.restore();
  }
  // Cartridge seen from the street. The faceted ruby is always at the origin.
  function stylus(g, x, y, scale, angle, t) {
    g.save(); g.translate(x, y); g.rotate(angle); g.scale(scale, scale);
    // Pick-up arm and finger lift.
    const chrome = gradient(g, -474, 95, ink, blue, milk, lake, steel, ink, "#537783");
    rect(g, ink, 410, -482, 1800, 115);
    rect(g, chrome, 410, -474, 1800, 95);
    for (let k = 0; k < 5; k++) rect(g, ink, 568 + k * 16, -480, 8, 109);
    line(g, ink, 34, 123, -484, -54, -641, -225, -641);
    line(g, lake, 8, 118, -485, -54, -649, -217, -649);
    for (const i of [0, 1, 2]) {
      g.beginPath(); g.moveTo(506, -453); g.bezierCurveTo(700 + i * 31, -375, 589 + i * 24, -182, 373, -347 + i * 23);
      g.strokeStyle = ink; g.lineWidth = 19; g.stroke();
      g.lineWidth = 8; g.strokeStyle = [red, blue, hot][i]; g.stroke();
    }
    // Ceramic shoe, copper winding and diagonal cantilever.
    poly(g, ink, 86, -527, 522, -527, 573, -483, 543, -343, 461, -343, 398, -181, 111, -181, -16, -348);
    poly(g, "#3d5761", 88, -514, 519, -514, 560, -478, 535, -423, 31, -423);
    poly(g, milk, 87, -516, 520, -516, 527, -508, 121, -503, 28, -420);
    rect(g, lake, 159, -478, 329, 15);
    for (let i = 0; i < 13; i++) rect(g, ink, 297 + 16 * i, -488, 9, 56);
    poly(g, rust, 43, -373, 443, -373, 377, -194, 122, -194);
    poly(g, red, 19, -387, 308, -387, 186, -228, 107, -228, 24, -320);
    poly(g, hot, 33, -379, 299, -379, 283, -362, 54, -362);
    poly(g, ink, 283, -337, 418, -337, 366, -220, 196, -220);
    for (let i = 0; i < 8; i++) line(g, i % 2 ? red : hot, 6, 289 + i * 14, -325, 225 + i * 18, -232);
    disc(g, ink, 137, -308, 44);
    disc(g, milk, 137, -308, 33); disc(g, lake, 137, -308, 26);
    line(g, ink, 13, 118, -289, 156, -327);
    poly(g, ink, 157, -217, 276, -212, 9, -15, -16, -69);
    poly(g, blue, 179, -194, 212, -194, 15, -37, -4, -57);
    poly(g, milk, 181, -192, 202, -192, 15, -46, -3, -58);
    poly(g, steel, 222, -192, 247, -194, 12, -25, 16, -43);
    poly(g, ink, -27, -77, 42, -50, 0, 4);
    poly(g, red, -21, -71, 33, -47, 0, 0);
    poly(g, milk, -19, -69, 4, -43, 0, 0);
    poly(g, hot, -19, -69, 26, -48, 4, -43);
    glint(g, 9, -43, 34 + Math.sin(t * 3) * 18, milk);
    g.restore();
  }

  function sparks(g, x, y, t, power) {
    if (power < 0.01) return;
    g.save(); g.translate(x, y);
    const r = dice(703);
    for (let i = 0; i < 58; i++) {
      const u = mod(t * (0.7 + r() * 1.7) + r(), 1), d = (i % 5 ? -1 : 1) * (r() * 720 + 96) * power;
      const h = (r() ** 2 * 710 + 36) * power, m = 0.015 + r() * 0.086;
      g.globalAlpha = 1 - u ** 1.8;
      line(g, i % 3 ? hot : milk, 1.7 + 4 * (1 - u), u * d, -u * h + 290 * u * u, (u + m) * d, -(u + m) * h + 290 * (u + m) ** 2);
    }
    g.globalAlpha = 1;
    flare(g, 0, 0, power * 230, "#ff3926ef");
    glint(g, 0, 0, 172 * power, hot); glint(g, 0, 0, 95 * power, milk);
    g.restore();
  }

  function sunset(g, t, moon, scar) {
    const rim = moon ? blue : hot, body = moon ? lake : red;
    flare(g, 497, 425, 692, moon ? "#60abc981" : "#fc3813ac");
    disc(g, body, 497, 425, 328);
    g.save(); g.clip();
    rect(g, gradient(g, 97, 654, body, moon ? "#baf6df" : "#ff5525", rim, body), 150, 90, 700, 680);
    screen(g, 150, 90, 700, 680);
    g.translate(497, 425); g.rotate(t * 0.23);
    for (const r of [285, 290, 309, 320]) disc(g, "#451d2280", 0, 0, r, 2);
    for (let i = 0; i < 27; i++) {
      g.rotate(0.019);
      rect(g, "#270a12a3", -309, 0, i % 4 ? 9 : 18, 2);
    }
    g.restore();
    // Steam is pulled by the same wind on both sides of the splice.
    const r = dice(29);
    for (let i = 0; i < 30; i++) {
      const x = mod(r() * 1850 - 20 * t, 1850) - 620, y = 110 + r() * 451;
      const l = r() * 570, h = r() * 11;
      poly(g, i % 4 ? "#0e1e2c47" : "#fff3c54d", x, y, x + l * 0.7, y - h, x + l, y - h * 0.55, x + l * 0.4, y + h * 0.35);
    }
    // Small tell, a spindle hole, initially almost black against the roofs.
    disc(g, ink, 497, 425, 15);
    disc(g, rim, 497, 425, 23, 2);
    if (scar) line(g, "#660c1999", 5, 283, 676, 783, 272);
  }

  function ripples(g, t, moon) {
    const r = dice(119);
    rect(g, gradient(g, 776, 247, moon ? "#234c5c" : "#3e1a20", "#0a1922", ink), -1750, 776, 4500, 1550);
    for (let i = 0; i < 220; i++) {
      const dx = (r() - 0.5) * 1560, y = r() ** 1.6 * 223;
      const x = 485 + dx + 36 * Math.sin(t * 1.8 + y * 0.7);
      const c = Math.abs(dx) < 225 - y * 0.63 ? (moon ? blue : i % 3 ? red : hot) : i % 5 ? steel : lake;
      g.globalAlpha = (1 - y / 224) * 0.87;
      rect(g, c, x, 776 + y, r() * 84 + 2, 1.5 + r() * 4);
    }
    g.globalAlpha = 1;
  }
  function harbour(g, s, t, u, hit) {
    const { moon, damage = 0 } = s, attack = s.scene === "rampage", cut = s.scene === "blood";
    const step = cut ? ease(u * 1.4) : 0, split = damage * 45 + step * (45 + 8 * damage), travel = 14 * Math.sin(t * 0.5);
    rect(g, gradient(g, -125, 900, ink, moon ? "#132c48" : "#273547", moon ? lake : "#cc5240", moon ? blue : hot), -2200, -1800, 5400, 2750);
    // Displace a single slice of the city. Repeat the move only at a new cut.
    const print = (dx) => {
      g.save(); g.translate(dx, -dx * 0.15);
      sunset(g, t, moon, damage);
      g.translate(travel, 0);
      g.drawImage(skyline(), -380, 100, 1760, 704);
      glint(g, 652, 197, 15 + Math.cos(t * 5) * 7, milk);
      g.restore();
    };
    // Each half only paints its own side of the cut.
    if (split) { g.save(); g.beginPath(); g.moveTo(-600, 1012); g.lineTo(1580, -78); g.lineTo(1580, 2200); g.lineTo(-600, 2200); g.closePath(); g.clip(); }
    print(0);
    if (split) {
      g.restore(); g.save();
      poly(g, ink, -600, 1010, 1580, -80, 1580, -1200, -600, -1200); g.clip();
      rect(g, gradient(g, -125, 900, ink, moon ? "#132c48" : "#273547", moon ? lake : "#cc5240", moon ? blue : hot), -2200, -1800, 5400, 2750);
      print(split);
      g.restore();
      line(g, red, 3 + step * 8, -300, 860, 1100, 160);
      line(g, milk, 2, 154, 631, 930, 243);
    }
    ripples(g, t, moon);
    if (s.opening) {
      // Only a shadow crosses the sun on the first call.
      g.save(); g.translate(1504 - u * 2260, 613);
      poly(g, "#020514c9", -130, -620, 1030, -620, 1030, -496, 393, -496, 287, -236, 190, -236, -20, -74, -51, -115, 77, -232, -97, -386);
      g.restore();
    }
    if (attack || cut) {
      const down = ease(u * 2.8), x = cut ? 868 - step * 581 : 523 - u * 32 - damage * 59, y = 710 - x / 2 - (1 - down) * (cut ? 35 : 214);
      stylus(g, x, y, 0.71 + u * 0.08, -0.07 + 0.04 * down, t);
      sparks(g, x, y, t, (cut ? (0.6 + down * 0.3) : down * 0.64) + hit * down * 0.27);
    }
    const dx = Math.sin(t * 0.53) * 33;
    rect(g, ink, -800, 733, 975 + dx, 80);
    tank(g, 106 + dx, 752, 1.24, t, damage + step);
    wires(g, dx - 7, 814);
    // Two distant lookouts give the water tower a scale.
    for (const x of [133, 154]) {
      disc(g, ink, x + dx, 701, 5);
      line(g, ink, 9, x + dx, 708, x + dx, 724);
      for (const d of [-1, 1]) line(g, ink, 4, x + dx, 718, x + dx + 5 * d, 736);
    }
  }
  // Light from the blinds falls across another copy of the same single.
  function table(g) {
    const r = dice(170);
    rect(g, gradient(g, -2270, 4340, ink, "#172940", "#28515a", "#122131", ink), -5200, -4200, 10400, 8600);
    for (let i = 0; i < 205; i++) {
      const x = r() * 4800 - 2860, y = r() * 5000 - 2500;
      line(g, i % 2 ? "#02051256" : "#6eabb02e", r() * 7, x, y, x + 1200, y + 22);
    }
    for (const [x, y, a] of [[-1760, -1514, -0.36], [750, 1550, 0.64]]) {
      g.save(); g.translate(x, y); g.rotate(a);
      rect(g, "#00030899", -842, -818, 1756, 1756);
      rect(g, red, -866, -866, 1732, 1732);
      disc(g, hot, 0, 0, 723); disc(g, ink, 0, 0, 707, 9);
      g.drawImage(skyline(), -871, -260, 1742, 697);
      rect(g, ink, -866, 410, 1732, 456);
      for (let i = 0; i < 12; i++) rect(g, red, -768 + i * 18, 646, i % 2 ? 11 : 5, 136);
      for (const rad of [250, 262, 300]) disc(g, ink, 0, 0, rad, 14);
      disc(g, red, 0, 0, 205); disc(g, ink, 0, 0, 27);
      g.restore();
    }
    for (const d of [0, 57]) {
      g.beginPath(); g.moveTo(500 + d, -648);
      g.bezierCurveTo(981 + d, -1919, -739 + d, -992, -668 + d, -2687);
      g.strokeStyle = ink; g.lineWidth = 37; g.stroke();
      g.lineWidth = 4; g.strokeStyle = d ? lake : red; g.stroke();
    }
    for (let i = -10; i <= 10; i++) {
      const y = i * 286;
      poly(g, "#01071361", -3800, y, 3800, y - 2228, 3800, y - 2080, -3800, y + 148);
    }
    rect(g, "#0408118a", -751, -687, 1817, 1520);
  }
  // The old matinee reptiles survive on the drive-in screen. Without photos
  // (first paint, stripped-down previews) the projector runs a leader instead.
  function driveIn(g, s, t, u, hit) {
    const night = s.index % 2, frame = ["snarl", "spines", "gape"][s.poster % 3];
    rect(g, gradient(g, 0, 900, ink, night ? steel : rust, night ? blue : hot), -2200, -1800, 5400, 2700);
    g.drawImage(skyline(), -380 + u * 18, 88, 1760, 704);
    g.save(); g.translate(492 - 52 * u, 458); g.transform(1, -0.105, 0.03, 1, 0, 0);
    for (let x = -408; x < 495; x += 174) {
      rect(g, ink, x, 249, 19, 278);
      line(g, ink, 6, x - 100, 455, x + 61, 250);
    }
    rect(g, ink, -444, -288, 888, 594);
    rect(g, hot, -424, -270, 848, 541);
    rect(g, ink, -418, -264, 836, 529);
    rect(g, night ? blue : red, -403, -249, 806, 498);
    g.save(); g.beginPath(); g.rect(-403, -249, 806, 498); g.clip();
    disc(g, night ? "#fff6cf" : hot, 83, 9, 235);
    const photo = plate && plate(frame, [ink, "#902332", milk], { dots: 5, contrast: 1.53 });
    if (photo) {
      const w = 849 + 46 * hit + 43 * u, h = photo.height / photo.width * w;
      g.drawImage(photo, -w / 2, -h * 0.5, w, h);
    } else {
      for (let i = 1; i < 13; i++) disc(g, ink, 83, 9, i * 19, 5);
      g.save(); g.translate(83, 9); g.rotate(t * 3);
      poly(g, ink, 0, 0, 446, -70, 446, 133); g.restore();
      stylus(g, -136, 183, 0.61, 0, t);
    }
    screen(g, -410, -250, 820, 500);
    for (let i = 0; i < 64; i++) rect(g, "#00000035", -410, i * 8 - 250 + mod(t * 18, 8), 820, 3);
    rect(g, "#fff5c679", -410, mod(t * 93, 560) - 260, 820, 12);
    g.restore();
    for (let i = -3; i <= 3; i++) {
      const x = i * 119;
      line(g, ink, 9, x, -280, x, -325);
      rect(g, ink, x - 27, -325, 53, 17); rect(g, milk, x - 21, -309, 41, 5);
      poly(g, "#fffad12b", x - 22, -304, x + 22, -304, x + 122, 70, x - 122, 70);
      flare(g, x, -304, 90, "#fff6acbd");
    }
    g.restore();
    wires(g, 80 - 170 * u, 271);
    rect(g, ink, -2100, 872, 5400, 800);
    // Passing tail lights in the foreground.
    for (let i = 0; i < 5; i++) {
      const x = mod(1580 * t + 480 * i, 3200) - 1200;
      rect(g, i % 2 ? rust : lake, x, 815 + 11 * i, 450, 3);
      rect(g, i % 2 ? red : milk, x + 395, 815 + 11 * i, 69, 6);
    }
  }

  function trench(g, s, t, u, hit) {
    rect(g, gradient(g, -10, 775, ink, s.moon ? "#0f6f7a" : rust, s.moon ? blue : hot), -2200, -1700, 5400, 3000);
    g.save(); g.translate(481, 648); g.rotate(-0.15);
    screen(g, -1450, -720, 3400, 860);
    for (let i = 0; i < 37; i++) {
      const x = mod(97 * i - t * (360 + 121 * (i % 5)), 2940) - 1390;
      poly(g, "#fffac24d", x, -17 * i, x + 240 + i * 6, -17 * i + 1, x + 240 + i * 6, -17 * i + 7);
    }
    rect(g, gradient(g, -148, 561, steel, ink, "#152b37", ink), -2200, -145, 5400, 1460);
    for (let i = -9; i < 18; i++) {
      const y = i * (17 + i * 0.73);
      line(g, i === 0 ? red : i % 4 ? lake : blue, i === 0 ? 8 : 2, -1600, y, 1430, y);
      line(g, i === 0 ? hot : ink, 4, -1500, y + 5, 1510, y + 5);
      const x = mod(1446 * t + 991 * i, 2400) - 1200;
      line(g, i % 3 ? milk : hot, 3, x, y, x + 110 + 68 * Math.sin(i), y);
    }
    const lift = 138 * (1 - ease(u * 3)), x = 56 - 114 * u;
    stylus(g, x, -lift - 6 * hit, 1.05, 0.03 + lift * -0.0007, t);
    sparks(g, x, 0, t, (1 - lift / 138) * (0.78 + hit * 0.35));
    g.restore();
  }

  // Polished bands and dust. A single bitmap spins under the fixed reflections.
  function vinyl() {
    if (foil) return foil;
    const c = foil = board(1200, 1200), g = c.getContext("2d"), r = dice(313);
    g.translate(600, 600);
    disc(g, "#03050a", 0, 0, 600);
    for (let i = 596; i > 156; i -= 3.75) {
      disc(g, r() < 0.12 ? steel : "#14202c", 0, 0, i, 2.2);
      for (let j = 0; j < 3; j++) {
        const a = r() * TAU;
        g.beginPath(); g.arc(0, 0, i, a, a + r() * 0.38);
        g.strokeStyle = r() > 0.5 ? "#345266" : "#1d3848"; g.lineWidth = 1.3; g.stroke();
      }
    }
    for (let i = 0; i < 640; i++) {
      const a = r() * TAU, d = r() * 386 + 201;
      rect(g, "#fffece80", d * Math.cos(a), d * Math.sin(a), r() * 3, r() * 2);
    }
    for (const rad of [184, 276, 409, 509, 587]) {
      disc(g, ink, 0, 0, rad, 7); disc(g, "#5d7a80", 0, 0, rad - 3, 1.1);
    }
    // A miniature pressing of the exact negative from the opening shot.
    disc(g, red, 0, 0, 173); g.save(); g.clip();
    disc(g, hot, 0, 0, 145);
    g.drawImage(skyline(), -440, -162.5, 880, 352);
    rect(g, ink, -210, 169, 420, 50);
    line(g, red, 5, -167, 95, 169, -73);
    g.restore();
    for (const rad of [165, 169]) disc(g, ink, 0, 0, rad, 1.5);
    disc(g, red, 0, 0, 27); disc(g, ink, 0, 0, 16);
    return c;
  }
  function record(g, angle, t) {
    g.save(); g.rotate(angle); g.drawImage(vinyl(), -600, -600);
    g.restore();
    g.save(); g.rotate(-0.51 + 0.07 * Math.sin(2 * t));
    const r = dice(47);
    for (let j = 0; j < 2; j++) {
      g.rotate(Math.PI);
      for (let i = 0; i < 44; i++) {
        const a = 0.79 * (r() - 0.5), w = (0.017 + r() * 0.108) * (1 - Math.abs(a));
        const l = 578 + 15 * r(), y = 176 + r() * 32;
        g.save(); g.rotate(a);
        poly(g, j ? "#adfff512" : "#ffb78312", y, 0, l, 0, l * Math.cos(w), l * Math.sin(w), y, y * w);
        g.restore();
      }
    }
    g.restore();
    disc(g, ink, 0, 0, 16); disc(g, blue, 0, 0, 11); disc(g, steel, 2, 1, 8);
    disc(g, milk, -3, -5, 4);
  }

  // The last verse travels down the street. As it accelerates the street curls
  // into a run-out groove. No per-frame image buffers or incremental simulation.
  function rush(g, t, distance, hit, hotSide) {
    const r = dice(43), col = hotSide ? red : blue;
    g.save(); g.rotate(0.39 * distance + t * 0.3);
    for (let i = 0; i < 88; i++) {
      g.rotate(TAU / 88);
      const z = mod(r() + distance * 0.16, 1), y = 246 + z * z * 1130;
      const w = y * (0.016 + r() * 0.032), h = (0.2 + r() * 0.9) * y;
      poly(g, i % 3 ? steel : "#451d27", -w, y, w, y, w * (1 + h / y), y + h, -w * (1 + h / y), y + h);
      poly(g, ink, -w, y, w * 0.35, y, w * 0.35 * (1 + h / y), y + h, -w * (1 + h / y), y + h);
      rect(g, i % 4 === 1 ? hot : col, -w, y, 2 * w, y * 0.011);
      if (i % 3) {
        line(g, i % 4 ? col : milk, 2 + hit * 2, w, y, w * 3.2, y * 3.2);
        for (let j = 1; j < 7; j++) rect(g, j % 3 ? col : hot, -w * 0.6, y + h * j / 8, w * 0.38, h * 0.059);
      }
    }
    g.restore();
  }
  function screw(g, x, y, r) {
    disc(g, ink, x, y, r);
    disc(g, lake, x, y, r * 0.74);
    disc(g, steel, x, y + 2, r * 0.62);
    line(g, ink, r * 0.23, x + r * 0.42, y - r * 0.42, x - r * 0.42, y + r * 0.42);
  }
  function deck(g, t, u, tail) {
    // Match cut on the sun. The platter winds down, then the arm clears the edge.
    const reveal = ease(u * 1.67), lift = ease((u - 0.68) * 3.6);
    g.save(); g.translate(500, 492);
    const k = 0.615 + (tail ? 1.35 : 0.29) * (1 - reveal);
    g.scale(k, k); g.rotate(0.075 * (1 - reveal) - 0.087); g.translate(-94 * reveal, 0);
    if (tail) table(g);
    rect(g, gradient(g, -727, 1472, "#7b433a", "#ce502d", "#74222b"), -754, -724, 1756, 1480);
    rect(g, ink, -731, -701, 1709, 1400);
    rect(g, gradient(g, -690, 1392, steel, "#101c28", "#183342"), -723, -690, 1693, 1382);
    for (const x of [-689, 932]) for (const y of [-652, 648]) screw(g, x, y, 18);
    disc(g, ink, 0, 0, 659); disc(g, lake, 0, 0, 638, 11);
    g.save(); g.rotate(t * 2 - lift);
    for (let i = 0; i < 176; i++) {
      g.rotate(TAU / 176); rect(g, i % 4 ? lake : milk, 610, 0, 19, 8);
    }
    g.restore();
    record(g, tail ? -5.3 * (1 - ease(u)) : t * 1.46, t);
    for (let i = 0; i < 3; i++) {
      rect(g, ink, -656 + 83 * i, 538, 78, 64);
      rect(g, i ? lake : red, -650 + 83 * i, 542, 66, 45);
      rect(g, milk, -650 + 83 * i, 542, 66, 5);
    }
    rect(g, ink, 781, -202, 44, 669);
    for (let i = 0; i < 30; i++) rect(g, lake, 717, -180 + i * 21, i % 5 ? 46 : 63, 3);
    rect(g, red, 739, 317, 127, 71); rect(g, hot, 739, 348, 127, 7);
    g.save(); g.translate(722, -473); g.rotate(-0.59 * lift);
    line(g, ink, 77, 0, 0, -143, 429, -454, 645);
    line(g, lake, 43, 0, 0, -143, 429, -454, 645);
    line(g, milk, 12, -9, 0, -152, 422, -454, 645);
    g.save(); g.translate(-454, 645); g.rotate(-0.64);
    rect(g, ink, -134, -66, 192, 132); rect(g, red, -126, -52, 127, 104);
    rect(g, hot, -121, -47, 42, 94); screw(g, -27, -24, 14); screw(g, -27, 24, 14);
    g.restore(); g.restore();
    disc(g, ink, 722, -473, 148); disc(g, lake, 722, -473, 126); disc(g, steel, 722, -473, 111);
    screw(g, 722, -473, 79);
    disc(g, ink, 634, 555, 81); disc(g, red, 634, 555, 42);
    flare(g, 634, 555, 82, "#ff5525c0");
    g.restore();
  }
  // The cutaway is the level meter on the same deck.
  function meter(g, W, H, s, t, u, hit) {
    const wide = W / H > 1.12, S = Math.min(W, H * 1.52);
    const ox = W / 2, oy = wide ? H * 0.81 : H * 0.74;
    const r = wide ? H * 0.675 : Math.min(H * 0.555, W * 0.91);
    const tilt = 0.024 * Math.sin(s.index + 2.2 * u);
    rect(g, gradient(g, 0, H, steel, ink, "#102734"), 0, 0, W, H);
    g.save(); g.translate(ox, oy); g.rotate(tilt);
    const w = Math.min(W * 0.47, H * 1.06), a = -oy + H * 0.072, b = H * 0.042;
    rect(g, ink, -w - 7, a - 7, 2 * w + 14, b - a + 14);
    rect(g, gradient(g, a, b - a, "#935738", hot, milk, "#ffcb79", "#a04627"), -w, a, 2 * w, b - a);
    g.save(); g.beginPath(); g.rect(-w, a, 2 * w, b - a); g.clip();
    g.save(); g.scale(S / 830, S / 830); g.globalAlpha = 0.35;
    screen(g, -1000, -1800, 2000, 2600); g.restore();
    // Two arcs, one amber and one overdriven.
    const stop = Math.asin(Math.min(0.94, w * 0.94 / r)), start = -Math.PI / 2 - stop;
    for (const [k, l, c] of [[0, 0.72, ink], [0.72, 1, rust]]) {
      g.beginPath(); g.arc(0, 0, r, start + k * stop * 2, start + l * stop * 2);
      g.strokeStyle = c; g.lineWidth = S * (k ? 0.025 : 0.005); g.stroke();
    }
    const n = wide ? 80 : 50, bar = S * 0.012;
    for (let i = 0; i <= n; i++) {
      g.save(); g.rotate(stop * (i * 2 / n - 1));
      const c = i / n > 0.72 ? rust : ink;
      rect(g, c, -bar * 0.21, -r, bar * 0.4, bar * (i % 5 ? 2 : 4));
      if (i % 5 === 0) disc(g, c, 0, -r + bar * 5.3, bar * 0.42);
      g.restore();
    }
    const travel = 0.32 + s.damage * 0.095 + 0.24 * u + 0.09 * Math.sin(t * 5.7);
    g.save(); g.rotate(stop * (clamp(travel + 0.25 * hit) * 2 - 1));
    poly(g, "#3b160d54", 0, 0, bar * 0.1, -r * 1.04, bar * 2, 0);
    poly(g, red, -bar * 0.71, 0, -bar * 0.18, -r * 1.085, bar * 0.25, -r * 1.085, bar * 0.74, 0);
    g.restore();
    poly(g, "#fffada4d", -w, a, -w * 0.26, a, -w, b);
    poly(g, "#fffada2b", w * 0.33, a, w * 0.55, a, 0, b, -w * 0.27, b);
    g.restore();
    for (const x of [-w, w]) for (const y of [a, b]) screw(g, x, y, S * 0.019);
    disc(g, ink, 0, b, S * 0.117); screw(g, 0, b, S * 0.063);
    g.restore();
    // The last light sticks after each pass through the chorus.
    for (let i = 0; i < 13; i++) {
      const x = ox + (i - 6) * W * 0.055, y = H * 0.91, w = W * 0.042;
      const live = i < 4 + hit * 7 + s.damage || i >= 13 - s.damage;
      rect(g, live ? i < 8 ? blue : i < 10 ? hot : red : steel, x - w / 2, y, w, H * 0.018);
      if (live) flare(g, x, y, S * 0.06, i < 8 ? "#aaffee34" : "#ff422284");
    }
  }

  // A single index travels along the entire fast passage, regardless of how
  // the timed file divided it into lines. Keep the centre clear for type.
  function counter(g, W, H, s, t) {
    const p = clamp((t - s.run) / Math.max(0.01, s.stop - s.run));
    const top = H * 0.084, unit = W * 0.84 / 74, h = Math.min(W, H) * 0.024;
    for (let j = 0; j <= 74; j++) {
      const x = W * 0.08 + j * unit, d = h * (j % 5 ? 0.47 : 1);
      rect(g, j / 74 <= p ? (j > 57 ? red : milk) : "#64717e", x, top - d, unit * 0.47, d);
    }
    const x = W * (0.08 + p * 0.84);
    poly(g, red, x, top + h * 0.15, x - h * 0.62, top + h, x + h * 0.62, top + h);
  }
  /* ---------- The words ---------- */

  // They're part of the set. In the city they're buildings, and the needle leaves them as cut as it leaves the skyline.
  // At the drive-in they're on the sign, in the groove the needle plays them, on the meter they go into the red.
  const ACTS = globalThis.Moves?.ACTS || {}, FACES = ["anton", "any100", "any150"], SLOPE = -0.46;
  const says = (w) => (kit.says ? kit.says(w) : span(w));
  const SMALL = /^(an?|the|of|to|in|on|at|by|for|and|or|but|as|if|so|is|it|its|im|ill|my|me|we|he|be|you|your|with|from|that|this|was|are|am|do|up)$/i;
  const small = (w) => SMALL.test(says(w).replace(/[^\p{L}]/gu, ""));
  const graphemes = (s) => (typeof Intl !== "undefined" && Intl.Segmenter ? Array.from(new Intl.Segmenter("en", { granularity: "grapheme" }).segment(s), (q) => q.segment) : Array.from(s));
  const spring = (u, f = 24, d = 9) => Math.exp(-Math.max(0, u) * d) * Math.cos(Math.max(0, u) * f);

  let ruler;
  /** Rows that fill the box from edge to edge, each in the cut of type that suits it, with every letter's place. Sizes are out of 100. */
  function typeset(words, box, { most = 6, faces = FACES, air = 13, pad = 0, reach = 1.75, spare = 20 } = {}) {
    if (!words.length) return [];
    ruler ??= board(1, 1).getContext("2d");
    const n = words.length, glue = words.map((w, i) => i > 0 && words[i - 1].space === false);
    // Little words travel with the next one when there are too many ways to set a line.
    for (let i = 1, free = glue.filter((x) => !x).length; i < n && free > 10; i++) if (!glue[i] && small(words[i - 1])) { glue[i] = true; free--; }
    const cut = Object.fromEntries(faces.map((face) => {
      ruler.font = `100px "${face}", sans-serif`;
      return [face, words.map((w) => { const text = says(w).toUpperCase(), m = ruler.measureText(text); return { text, w: Math.max(1, m.width), up: Math.max(60, m.actualBoundingBoxAscent || 0), down: Math.max(0, m.actualBoundingBoxDescent || 0) }; })];
    }));
    const row = (a, b, face) => {
      let w = pad * 2 + spare, up = 0, down = 0;
      for (let i = a; i < b; i++) { const c = cut[face][i]; w += c.w + (i > a && words[i - 1].space !== false ? 23 : 0); up = Math.max(up, c.up); down = Math.max(down, c.down); }
      return { a, b, face, w, up: up + pad, down: down + pad };
    };
    const known = new Map(), ends = []; for (let i = 1; i < n; i++) if (!glue[i]) ends.push(i);
    const gaps = ends.length > 11 ? ends.filter((_, i) => i % Math.ceil(ends.length / 11) === 0) : ends;
    let best;
    for (let bits = 0; bits < 1 << gaps.length; bits++) {
      const at = [0, ...gaps.filter((_, i) => bits & (1 << i)), n], count = at.length - 1;
      if (count > most) continue;
      const share = box.h / count, rows = [];
      for (let i = 0; i < count; i++) {
        const key = at[i] * 64 + at[i + 1] + count * 4096;
        if (!known.has(key)) known.set(key, faces.map((f) => row(at[i], at[i + 1], f)).reduce((x, y) => (Math.abs(Math.log((box.w / y.w) * (y.up + y.down) / share)) < Math.abs(Math.log((box.w / x.w) * (x.up + x.down) / share)) ? y : x)));
        rows.push(known.get(key));
      }
      const wide = rows.map((r) => box.w / r.w), least = Math.min(...wide), k = wide.map((x) => Math.min(x, least * 2.9));
      const high = rows.reduce((s, r, i) => s + (r.up + r.down + (i ? air : 0)) * k[i], 0), fit = Math.min(1, box.h / high), tall = clamp(box.h / (high * fit), 1, reach);
      const alone = rows.filter((r) => count > 1 && words.slice(r.a, r.b).every(small)).length;
      const full = rows.reduce((s, r, i) => s + (r.w * k[i] * fit * (r.up + r.down) * k[i] * fit * tall) / (box.w * box.h), 0);
      const score = (0.2 + full) * (least * fit) ** 0.35 * 0.62 ** alone;
      if (!best || score > best.score) best = { rows, k: k.map((x) => x * fit), tall, high: high * fit * tall, score };
    }
    const out = []; let y = -best.high / 2;
    best.rows.forEach((r, i) => {
      const k = best.k[i], kt = k * best.tall; y += ((i ? air : 0) + r.up) * kt;
      let x = -(r.w * k) / 2 + (pad + spare * 0.55) * k;
      ruler.font = `100px "${r.face}", sans-serif`;
      for (let j = r.a; j < r.b; j++) {
        const c = cut[r.face][j], word = words[j]; if (j > r.a && words[j - 1].space !== false) x += 23 * k;
        let head = "", from = 0; const glyphs = [];
        if (kit.RTL?.test(c.text)) glyphs.push({ s: c.text, x: 0, w: c.w });
        else for (const s of graphemes(c.text)) { head += s; const to = ruler.measureText(head).width; glyphs.push({ s, x: from, w: to - from }); from = to; }
        out.push({ word, i: j, glyphs, w: c.w, x: x + (c.w * k) / 2, y, sx: k, sy: kt, up: r.up, down: r.down, row: i, rows: best.rows.length, font: `100px "${r.face}", sans-serif`, wide: r.w * k,
          lasts: Math.max(0.05, Math.min(word.end, words[j + 1]?.start > word.start ? words[j + 1].start : word.end) - word.start) });
        x += c.w * k;
      }
      y += r.down * kt;
    });
    return out;
  }

  // How each letter arrives, `v` seconds after its cue: [dx, dy, turn, width, height], in hundredths of its size.
  // All of it is there from the first frame, and in place within a tenth of a second or so.
  const ENTER = {
    // Up out of the ground, a floor too far, and back.
    tower: (v) => { const p = 1 - (1 - clamp(v / 0.085)) ** 3; return [0, 0, 0, lerp(1.1, 1, p), lerp(0.55, 1, p) + 0.13 * spring(v - 0.08, 26, 11) * clamp((v - 0.05) / 0.04)]; },
    slam: (v, i) => { const p = 1 - (1 - clamp(v / 0.09)) ** 3, s = lerp(1.45, 1, p); return [0, lerp(-12, 0, p), lerp(i % 2 ? 0.1 : -0.1, 0, p) + 0.025 * spring(v), s, s * (1 - 0.1 * spring(v, 30, 12) * clamp(v / 0.05))]; },
    skid: (v) => { const p = 1 - (1 - clamp(v / 0.12)) ** 3; return [lerp(74, 0, p) - 5 * spring(v - 0.09, 28, 12) * clamp((v - 0.06) / 0.05), 0, 0, lerp(1.32, 1, p), 1]; },
    hook: (v, i) => { const p = 1 - (1 - clamp(v / 0.08)) ** 2; return [0, lerp(-26, 0, p) + 2.5 * spring(v, 34, 11), 0.11 * spring(v, 19, 5.5) * (i % 2 ? 1 : -1) * p, 1, 1]; },
    peak: (v) => { const p = clamp(v / 0.05), s = 1 + 0.32 * (1 - p); return [0, 0, 0, s, s + 0.2 * Math.exp(-v * 11) * p]; },
    snap: (v) => { const s = lerp(1.14, 1, 1 - (1 - clamp(v / 0.06)) ** 2); return [0, 0, 0, s, s]; },
  };

  /** One word. `coat` says what it's made of, `after` keeps it alive once it has landed. */
  function strike(g, p, t, { enter, coat, after, quick }) {
    const u = t - p.word.start;
    if (u < 0) return;
    const n = p.glyphs.length, act = !quick && ACTS[p.word.act], over = p.word.over !== undefined || p.word.run;
    const step = over ? 0 : quick ? Math.min(0.006, (0.12 * p.lasts) / n) : Math.min(0.017, (0.3 * p.lasts) / n), long = p.lasts > 0.42 && !quick ? ease((u - 0.12) / (p.lasts * 0.9)) : 0;
    const poses = [], room = clamp(1.15 - (p.w * p.sx) / p.wide * 0.95, 0.15, 1);
    for (let i = 0; i < n; i++) {
      const c = p.glyphs[i], v = u - (over ? kit.lag(p.word, i) : step * i);
      if (v < 0) continue;
      const off = (c.x + c.w / 2 - p.w / 2) / 100;
      let [dx, dy, r, kx, ky] = ENTER[enter](v, i + p.i);
      // A long note pulls the word taller for as long as it's held.
      ky *= 1 + 0.12 * long * (u < p.lasts ? 1 : Math.exp(-(u - p.lasts) * 5));
      if (after) { const m = after(p, i, v, u); dx += m[0]; dy += m[1]; r += m[2]; ky *= m[3]; }
      if (act) { const m = act(v, i, n, p.lasts, (i * 0.37) % 1, off); dx += m[0] * 60 * room; dy += m[1] * 46 * room; r += m[2] * 0.6 * room; kx *= lerp(1, m[3], 0.7 * room); ky *= lerp(1, m[4], 0.7 * room); }
      poses.push([c, dx, dy, r, kx, ky]);
    }
    g.save();
    g.translate(p.x, p.y); g.transform(p.sx, 0, coat.lean * p.sy, p.sy, 0, 0);
    g.font = p.font; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.lineJoin = "round";
    const pass = (paint) => {
      for (const [c, dx, dy, r, kx, ky] of poses) {
        g.save();
        g.translate(c.x + c.w / 2 - p.w / 2 + dx, dy);
        if (r) { g.translate(0, -36); g.rotate(r); g.translate(0, 36); }
        g.scale(kx, ky);
        paint(c.s, -c.w / 2); g.restore();
      }
    };
    coat.lay(g, p, pass, u, t);
    g.restore();
  }

  // Rhymes keep a colour. It's the family's own, and comes on when the second one lands.
  const KIN = [hot, blue, "#ff8d6b"];
  const shade = (p, t, sung, rest) => (t < p.word.start + p.lasts ? sung : p.rings && t >= p.rings ? KIN[p.word.rhyme % KIN.length] : rest);
  const block = (cool, depth) => ({
    lean: -0.075,
    lay(g, p, pass, u, t) {
      // Depth first, all of it, so a letter never stands in front of the one before.
      const side = cool ? "#2b6d78" : rust;
      g.fillStyle = side; g.strokeStyle = ink; g.lineWidth = 9;
      pass((s, x) => g.strokeText(s, x - depth, depth));
      for (let i = depth; i > 0; i -= 3) pass((s, x) => g.fillText(s, x - i, i));
      g.lineWidth = 5; pass((s, x) => g.strokeText(s, x, 0));
      g.fillStyle = shade(p, t, cool ? blue : hot, milk); pass((s, x) => g.fillText(s, x, 0));
    },
  });
  const tile = {
    lean: 0,
    lay(g, p, pass, u, t) {
      g.fillStyle = t < p.word.start + p.lasts ? "#c4141f" : p.rings && t >= p.rings ? "#8d2a10" : ink;
      pass((s, x) => g.fillText(s, x, 0));
    },
  };
  // Too loud for the plate: the red channel jumps out of the black one and comes back.
  const drive = (damage) => ({
    lean: -0.05,
    lay(g, p, pass, u, t) {
      const jump = (7 + 4 * damage) * Math.exp(-u * 9) + 1.6 * damage, on = t < p.word.start + p.lasts;
      g.strokeStyle = milk; g.lineWidth = 7; pass((s, x) => g.strokeText(s, x, 0));
      g.fillStyle = "#e4281c"; pass((s, x) => g.fillText(s, x - jump, jump * 0.5));
      g.fillStyle = on ? "#9b1019" : p.rings && t >= p.rings ? "#7c2212" : ink; pass((s, x) => g.fillText(s, x, 0));
    },
  });
  const flash = (sung, rest, edge) => ({
    lean: -0.06,
    lay(g, p, pass, u, t) {
      g.strokeStyle = edge; g.lineWidth = 9; pass((s, x) => g.strokeText(s, x - 2, 3));
      g.fillStyle = shade(p, t, sung, rest); pass((s, x) => g.fillText(s, x, 0));
    },
  });

  /** Draw something in two halves, slid along the cut. */
  function halved(g, box, slip, paint) {
    if (slip < 0.4) return paint(0);
    const L = box.w + box.h, c = Math.cos(SLOPE), s = Math.sin(SLOPE);
    for (const side of [-1, 1]) {
      g.save(); g.beginPath();
      g.moveTo(-L * c, -L * s); g.lineTo(L * c, L * s); g.lineTo(L * c - side * L * s * 2, L * s + side * L * c * 2); g.lineTo(-L * c - side * L * s * 2, -L * s + side * L * c * 2);
      g.closePath(); g.translate((side * slip * c) / 2, (side * slip * s) / 2); g.clip(); paint(side); g.restore();
    }
  }

  /** The sign under the screen: a lit box with a rail for every row, and bulbs that run round it. */
  function sign(g, box, rows, t, hit, cool) {
    const m = Math.min(box.w, box.h) * 0.055, w = box.w / 2 + m, h = box.h / 2 + m, b = m * 0.2;
    rect(g, "#00000066", -w + m * 0.4, -h + m * 0.7, 2 * w, 2 * h);
    rect(g, ink, -w, -h, 2 * w, 2 * h); rect(g, cool ? "#1d5663" : rust, -w + b, -h + b, 2 * w - 2 * b, 2 * h - 2 * b); rect(g, ink, -w + m * 0.82, -h + m * 0.82, 2 * w - m * 1.64, 2 * h - m * 1.64);
    rect(g, gradient(g, -h, 2 * h, "#fff6d8", "#ffeebf", "#ffdf9a"), -w + m * 0.95, -h + m * 0.95, 2 * w - m * 1.9, 2 * h - m * 1.9);
    // Tubes behind the glass.
    for (let i = -2; i <= 2; i++) rect(g, "#ffffff59", (i * w) / 2.7 - w * 0.045, -h + m, w * 0.09, 2 * h - 2 * m);
    for (const p of rows) if (p.i === rows.find((x) => x.row === p.row).i) for (const y of [p.y - p.up * p.sy - m * 0.07, p.y + p.down * p.sy + m * 0.02]) { rect(g, "#c08b4f", -box.w / 2, y, box.w, m * 0.1); rect(g, "#fffbe8", -box.w / 2, y + m * 0.1, box.w, m * 0.05); }
    const across = Math.round(w / m / 0.72), down = Math.round(h / m / 0.72), all = 2 * (across + down), run = Math.floor(t * 9);
    for (let i = 0; i < all; i++) {
      const [x, y] = i < across ? [lerp(-w, w, (i + 0.5) / across), -h + m * 0.46] : i < across + down ? [w - m * 0.46, lerp(-h, h, (i - across + 0.5) / down)] : i < 2 * across + down ? [lerp(w, -w, (i - across - down + 0.5) / across), h - m * 0.46] : [-w + m * 0.46, lerp(h, -h, (i - 2 * across - down + 0.5) / down)];
      const on = mod(i - run, 3) === 0 || hit > 0.5; disc(g, on ? "#fff8d6" : cool ? "#3f8c97" : "#c9552f", x, y, m * (on ? 0.21 : 0.16));
    }
  }

  const painters = { skyline: harbour, rampage: harbour, blood: harbour, jaws: trench, billboard: driveIn };
  /* ---------- Camera and staging ---------- */

  // Where the words go and what the camera does with the rest: [x, y, size, turn] in the artwork, from and to.
  const VIEWS = {
    skyline: [[[540, 455, 0.94, -0.03], [500, 440, 1.08, 0.025]], [[660, 380, 1.3, 0.07], [560, 470, 1.02, -0.02]], [[330, 560, 1.32, -0.05], [560, 450, 1.05, 0.02]], [[497, 425, 1.45, 0.05], [510, 440, 1.0, -0.035]]],
    rampage: [[[600, 380, 1.42, 0.09], [530, 440, 1.02, -0.02]], [[640, 330, 1.2, -0.08], [520, 430, 1.1, 0.03]]],
    blood: [[[800, 400, 1.12, 0.06], [470, 455, 1.0, -0.05]], [[740, 420, 1.3, -0.07], [500, 440, 1.06, 0.05]]],
    jaws: [[[560, 470, 0.95, 0.05], [545, 500, 1.06, -0.03]], [[560, 590, 1.55, -0.1], [520, 540, 1.2, 0.03]], [[760, 330, 1.25, 0.12], [560, 500, 1.02, -0.02]]],
    billboard: [[[490, 420, 0.98, 0.05], [480, 430, 1.1, -0.02]], [[560, 400, 1.36, -0.07], [470, 430, 1.04, 0.03]], [[400, 520, 1.2, 0.08], [480, 430, 1.05, 0]]],
  };
  const STAGES = 4;
  function scene({ W, H }, words, { shot: s, until }) {
    const wide = W / H > 1.12, name = s.scene, fast = name === "breath" || name === "wall", panel = name === "overload";
    const tail = name === "fin", empty = !words.length, full = tail && empty, home = s.home || 0, damage = s.damage || 0;
    const from = s.from || 0, end = until ?? s.until ?? s.next?.from ?? from + 4;
    const lay = empty ? "none" : s.lay || "low", up = lay === "high", over = lay === "full" || lay === "hero";
    const turned = lay === "hero" && !wide, cool = !!s.moon, leg = Math.min(STAGES - 1, s.leg || 0);
    // Room for the words. During the sprint it's always the same place, whatever happens around it.
    const box = panel ? { x: W / 2, y: H * (wide ? 0.42 : 0.4), w: W * (wide ? 0.74 : 0.8), h: H * (wide ? 0.52 : 0.52) }
      : fast ? { x: W / 2, y: H * 0.51, w: W * (wide ? 0.8 : 0.88), h: H * (wide ? 0.66 : 0.52) }
      : turned ? { x: W * 0.52, y: H / 2, w: H * 0.84, h: W * 0.56 }
      : over ? { x: W / 2, y: H / 2, w: W * (name === "blood" ? 0.82 : wide ? 0.86 : 0.88), h: H * (wide ? 0.76 : 0.8) }
      : wide ? { x: W * (up ? 0.735 : 0.265), y: H * 0.51, w: W * (name === "billboard" ? 0.41 : 0.46), h: H * (name === "billboard" ? 0.68 : 0.8) }
      : { x: W / 2, y: H * (up ? 0.245 : 0.752), w: W * (name === "billboard" ? 0.82 : 0.9), h: H * (name === "billboard" ? 0.33 : 0.4) };
    const tilt = panel || fast || turned ? 0 : (name === "jaws" ? -0.075 : name === "billboard" ? -0.035 : up ? 0.035 : -0.04) * (wide ? 0.8 : 1);
    const unit = wide ? (over ? Math.max(W / 1050, H / 700) : (H * 1.24) / 1000) : over ? Math.max((W / 620) * 1.3, H / 920) : Math.min(W / 620, (H * 0.56) / 680);
    const at = empty || over ? [0.5, 0.48] : wide ? [up ? 0.26 : 0.75, 0.5] : [0.5, up ? 0.71 : 0.3];
    const views = VIEWS[name] || VIEWS.skyline, [A, B] = s.opening ? [[540, 470, 0.94, 0], [510, 440, 1.04, 0]] : views[home % views.length];
    // What the camera reacts to: the words that carry the line, not every "the".
    const beats = words.filter((w, i) => !small(w) || w.end - w.start > 0.3 || i === words.length - 1).map((w, i) => ({ t: w.start, side: (i + home) % 2 ? 1 : -1 }));
    const kick = (t) => { let z = 0, x = 0; for (const b of beats) { const u = t - b.t; if (u >= 0 && u < 0.6) { z = Math.max(z, Math.exp(-u * 11)); x += b.side * Math.exp(-u * 10) * Math.sin(Math.min(1, u * 14) * 1.57); } } return [z, clamp(x, -1.3, 1.3)]; };
    const hitAt = (t) => { let hit = 0; for (const w of words) if (t >= w.start) hit = Math.max(hit, burst(t - w.start)); return hit; };
    function camera(t) {
      const q = clamp((t - from) / Math.max(0.3, end - from)), e = 1 - (1 - q) ** 2.4, [z, x] = kick(t), m = Math.min(W, H);
      return { x: lerp(A[0], B[0], e), y: lerp(A[1], B[1], e), z: lerp(A[2], B[2], e) * (1 + 0.035 * z), r: lerp(A[3], B[3], e) + 0.007 * Math.sin(t * 1.3 + home) + 0.006 * x, dx: m * 0.016 * x + m * 0.006 * Math.sin(t * 1.9 + home), dy: m * 0.012 * z + m * 0.006 * Math.cos(t * 1.5) };
    }
    let rows, road;
    function set() {
      if (rows) return rows;
      rows = typeset(words, box, name === "billboard" ? { most: wide ? 4 : 4, faces: ["anton", "any75", "any125"], air: 24, pad: 5, spare: 0, reach: 1.45 } : fast ? { most: leg === 1 ? (wide ? 3 : 5) : wide ? 4 : 6, air: 11 } : { most: turned ? 1 : over && !wide ? 7 : wide ? 4 : 5, reach: over ? 2.1 : 1.75 });
      // Whoever rhymed a moment ago still counts.
      const kin = new Map(); for (const p of rows) if (p.word.rhyme >= 0) kin.set(p.word.rhyme, [...(kin.get(p.word.rhyme) || []), p.word.start]);
      for (const p of rows) { const c = Math.cos(SLOPE), d = Math.sin(SLOPE), high = (p.up + p.down) * p.sy; p.lean = (p.y - (p.up * p.sy) / 2) * c - (p.x) * d; p.reach = (high * 0.75 * c - (p.w * p.sx * d) / 2) * 1.15 + 14 * p.sy; }
      for (const p of rows) { const f = kin.get(p.word.rhyme); p.rings = !f ? 0 : s.kin?.includes(p.word.rhyme) ? p.word.start : f[1] || 0; }
      return rows;
    }
    function art(g, t) {
      const u = clamp((t - from) / Math.max(0.01, end - from)), hit = hitAt(t), c = camera(t);
      g.save(); g.globalCompositeOperation = "source-over";
      rect(g, ink, -W, -H, 3 * W, 3 * H);
      if (panel) {
        g.save(); g.translate(W / 2 + c.dx, H / 2 + c.dy); g.scale(1 + 0.03 * kick(t)[0] + 0.03 * u, 1 + 0.03 * kick(t)[0] + 0.03 * u); g.rotate(c.r * 0.12); g.translate(-W / 2, -H / 2);
        meter(g, W, H, { ...s, index: s.index || 0, damage }, t, u, hit); g.restore();
      } else if (tail) {
        const side = full ? Math.min(W * 0.822, H * 0.982) : wide ? Math.min(1.11 * H, 0.655 * W) : Math.min(W * 1.13, H * 0.721);
        g.save(); g.translate(full ? W / 2 : wide ? W * 0.726 : W / 2, full || wide ? H / 2 : H * 0.312); g.scale(side / 1000, side / 1000); g.translate(-500, -500);
        deck(g, t, clamp((t - (s.pull ?? from)) / Math.max(0.01, (s.stop ?? end) - (s.pull ?? from))), full); g.restore();
      } else if (fast) {
        sprint(g, W, H, s, t, hit, leg);
      } else {
        g.save(); g.translate(W * at[0] + c.dx, H * at[1] + c.dy); g.rotate(c.r); g.scale(unit * c.z, unit * c.z); g.translate(-c.x, -c.y);
        const pose = { ...s, damage, index: s.index || 0, poster: s.poster || 0 };
        (s.opening ? harbour : painters[name] || harbour)(g, pose, t, u, hit); g.restore();
      }
      if (over) rect(g, "#070c128f", 0, 0, W, H);
      else if (!full && !panel && !fast && !empty) {
        const dim = wide ? g.createLinearGradient(W * (up ? 0.4 : 0.6), 0, W * (up ? 0.72 : 0.28), 0) : g.createLinearGradient(0, H * (up ? 0.58 : 0.44), 0, H * (up ? 0.3 : 0.68));
        dim.addColorStop(0, "#070c1200"); dim.addColorStop(0.55, "#070c1299"); dim.addColorStop(1, "#070c12de");
        rect(g, dim, 0, 0, W, H);
      }
      if (name === "billboard" && !empty) { g.save(); place(g, t); sign(g, box, set(), t, hit, cool); g.restore(); }
      paper(g, W, H);
      g.restore();
    }
    // The words are in the picture, so they go where the camera goes, only less far.
    function place(g, t) {
      const c = camera(t), z = (c.z / Math.max(A[2], B[2])) ** 0.4, dull = panel || fast ? 0.3 : 1;
      g.translate(box.x + c.dx * 0.8 * dull, box.y + c.dy * 0.8 * dull); g.rotate(tilt + (c.r - B[3]) * 0.35 * dull); if (turned) g.rotate(-Math.PI / 2); if (!fast) g.scale(z, z);
    }
    const slip = (t) => {
      if (name === "rampage") return Math.min(box.w, box.h) * 0.045 * (damage + 0.6 * ease((t - from) * 5 - 0.8));
      if (name !== "blood") return 0;
      const u = clamp((t - from) / Math.max(0.01, end - from)); return Math.min(box.w, box.h) * (0.028 * damage + 0.062 * ease(u * 1.5));
    };
    const cut = name === "blood" || name === "rampage", ordinary = block(cool, wide ? 9 : 11), meterInk = drive(damage);
    const inks = [flash(hot, milk, ink), flash(blue, milk, ink), flash("#ffd36b", milk, "#5d0d10"), flash(hot, milk, "#1c0405")][leg];
    function living(p, i, v, u) {
      const x = p.x / 100 + i * 0.6;
      // Towers sway from the top, and every later landing goes through the ground they stand on.
      let shock = 0; for (const b of beats) { const a = t0 - b.t - Math.abs(p.row) * 0.02; if (b.t > p.word.start && a > 0 && a < 0.5) shock += Math.exp(-a * 9) * Math.sin(a * 30); }
      if (name === "jaws") { const on = u < p.lasts ? 1 : Math.exp(-(u - p.lasts) * 7); return [0, (3.4 * on + 0.9) * Math.sin(x * 2.4 - t0 * 34), 0, 1 + 0.05 * on * Math.sin(x * 1.7 - t0 * 27)]; }
      if (name === "billboard") return [0, 0.5 * shock * 4, 0.018 * Math.sin(t0 * 2.2 + i * 1.7 + p.i) + 0.05 * shock * (i % 2 ? 1 : -1), 1];
      if (panel) return [0, 0, 0, 1 + 0.05 * Math.sin(t0 * 9 - x * 1.6) + 0.12 * shock];
      return [0, 0, 0, 1 + 0.03 * Math.sin(t0 * 2.6 - x * 0.9) + 0.09 * shock];
    }
    let t0 = 0;
    function lyrics(g, t) {
      if (empty) return;
      t0 = t; const all = set();
      g.save(); g.globalCompositeOperation = "source-over"; place(g, t);
      if (fast && leg === 1) crawl(g, all, t);
      else if (fast && leg === 3) slabs(g, all, t);
      else {
        if (name === "jaws" || (fast && leg === 2)) tracks(g, all, t);
        const enter = fast ? "snap" : panel ? "peak" : name === "jaws" ? "skid" : name === "billboard" ? "hook" : cut ? "slam" : "tower";
        const coat = fast ? inks : panel ? meterInk : name === "billboard" ? tile : ordinary;
        // Only words the cut goes through need setting twice.
        const paint = (side) => { for (const p of all) if (!side || side * p.lean > -p.reach) strike(g, p, t, { enter, coat, after: fast ? null : living, quick: fast }); };
        if (cut) { halved(g, box, slip(t), paint); scar(g, t); } else paint();
      }
      g.restore();
    }
    /** The needle goes through the words where it went through the town. */
    function scar(g, t) {
      const q = clamp((t - from) / (name === "blood" ? Math.max(0.2, (end - from) * 0.6) : 0.22)), L = Math.hypot(box.w, box.h) * 0.8, c = Math.cos(SLOPE), s1 = Math.sin(SLOPE), a = lerp(1, -1, ease(q)) * L;
      if (q >= 1) return;
      const m = Math.min(W, H);
      line(g, red, m * 0.012 * (1 - q), L * c, L * s1, a * c, a * s1); line(g, milk, m * 0.004, lerp(L, a, 0.6) * c, lerp(L, a, 0.6) * s1, a * c, a * s1);
      flare(g, a * c, a * s1, m * 0.16, "#ff3926c0"); glint(g, a * c, a * s1, m * 0.13, milk);
    }
    /** A groove under every row. It's flat until it's been played. */
    function tracks(g, all, t) {
      for (let r = 0; r < all[0].rows; r++) {
        const own = all.filter((p) => p.row === r), a = own[0], y = a.y + (a.down + 7) * a.sy, m = Math.min(W, H) * 0.006;
        if (t < a.word.start) continue;
        const now = own.filter((p) => p.word.start <= t).at(-1), k = clamp((t - now.word.start) / now.lasts), head = now.x + ((k - 0.5) * now.w) * now.sx;
        line(g, "#4e95a266", m * 0.6, -box.w * 0.6, y, box.w * 0.6, y);
        g.beginPath(); for (let x = -box.w * 0.6; x <= head; x += m * 2) { const near = Math.exp(-(head - x) / (box.w * 0.16)); g.lineTo(x, y + m * (0.7 + 2.3 * near) * Math.sin(x / m / 1.5) * Math.sin(x / m / 6.1 + r)); }
        g.strokeStyle = cool ? blue : red; g.lineWidth = m * 0.8; g.stroke();
        if (now === all.filter((p) => p.word.start <= t).at(-1)) { flare(g, head, y, m * 13, "#ff3a22b0"); glint(g, head, y, m * 7, milk); }
      }
    }
    /** Rows come up the road one after another. The one being sung is always on the same spot. */
    function crawl(g, all, t) {
      road ??= Array.from({ length: all[0].rows }, (_, r) => { const own = all.filter((p) => p.row === r), a = own[0], left = Math.min(...own.map((p) => p.x - (p.w * p.sx) / 2)), right = Math.max(...own.map((p) => p.x + (p.w * p.sx) / 2)), k = Math.min(box.w / (right - left), 2.2); const high = box.h * (wide ? 0.4 : 0.3), sy = Math.min(high / (a.up + a.down), a.sx * k * 2.1);
        return { at: a.word.start, high: (a.up + a.down) * sy, own: own.map((p) => ({ ...p, x: (p.x - (left + right) / 2) * k, y: p.up * sy, sx: p.sx * k, sy })) }; });
      let now = 0; for (let r = 1; r < road.length; r++) now += ease((t - road[r].at + 0.03) / 0.09);
      let y = box.h * (wide ? 0.42 : 0.3);
      for (let r = Math.min(road.length - 1, Math.ceil(now)); r >= 0; r--) {
        const d = now - r, z = 0.86 ** Math.max(0, d), q = road[r];
        y -= (q.high * z + box.h * 0.035 * z) * (d < 0 ? 1 + d : 1);
        if (t < q.at) continue;
        g.save(); g.translate(0, y); g.scale(z, z); for (const p of q.own) strike(g, p, t, { enter: "snap", coat: inks, quick: true }); g.restore();
      }
    }
    /** Last lap: every row is a slab, black and white by turns. */
    function slabs(g, all, t) {
      for (let r = 0; r < all[0].rows; r++) {
        const own = all.filter((p) => p.row === r), a = own[0], u = t - a.word.start; if (u < 0) continue;
        const dark = (r + (s.index || 0)) % 2 === 0, y = a.y - (a.up + 6) * a.sy, h = (a.up + a.down + 12) * a.sy, side = r % 2 ? 1 : -1, q = 1 - (1 - clamp(u / 0.06)) ** 2, wideness = Math.max(W, H) * 1.3;
        g.save(); g.transform(1, side * 0.012, 0, 1, 0, 0);
        rect(g, dark ? ink : milk, side < 0 ? -wideness : wideness - 2 * wideness * lerp(0.7, 1, q), y, 2 * wideness * lerp(0.7, 1, q), h);
        const coat = { lean: -0.05, lay(g, p, pass) { g.fillStyle = t < p.word.start + p.lasts ? (dark ? hot : "#d01b1b") : dark ? milk : ink; pass((c, x) => g.fillText(c, x, 0)); } };
        for (const p of own) strike(g, p, t, { enter: "snap", coat, quick: true });
        g.restore();
      }
    }
    const paint = (g, t) => { art(g, t); lyrics(g, t); };
    return Object.assign(paint, { art, lyrics });
  }

  // Four laps: down into the label, along the street, in the groove under the needle, and out the other side, all red.
  function sprint(g, W, H, s, t, hit, leg) {
    const run = s.run ?? s.from ?? 0, dt = Math.max(0, t - run), p = clamp(dt / Math.max(1, (s.stop ?? run + 30) - run)), m = Math.max(W, H);
    g.save(); g.translate(W / 2, H / 2);
    const k = (m / 987) * (1.03 + 0.05 * hit + 0.05 * Math.cos(dt * 2));
    if (leg === 2) {
      g.save(); g.scale(k * 1.12, k * 1.12); g.rotate(0.05 * Math.sin(dt * 1.7)); g.translate(-500, -560);
      trench(g, { ...s, moon: false }, t * 1.8, 0.45 + 0.2 * Math.sin(dt * 0.8), hit); g.restore();
    } else {
      if (leg === 3) { rect(g, gradient(g, -H / 2, H, "#ff5a2c", red, "#c2161b"), -W, -H, 2 * W, 2 * H); }
      g.scale(k, k);
      if (leg !== 1) { g.save(); const z = leg === 3 ? 0.62 + 0.06 * hit : 1 + 0.12 * clamp(dt / 9); g.scale(z, z); record(g, dt * (leg === 3 ? 4.4 : 2.1), t); g.restore(); }
      else { flare(g, 0, 0, 560, "#ff3a22c8"); g.save(); const z = 0.8 + 0.05 * hit + 0.22 * clamp((dt - 8) / 9); g.scale(z, z); g.translate(0, 26); g.beginPath(); g.arc(0, 0, 173, 0, TAU); g.clip(); g.rotate(0.05 * Math.sin(dt * 2.2)); g.drawImage(vinyl(), -600, -600); g.restore(); }
      rush(g, t, dt * (1.5 + 1.6 * p), hit, leg === 3);
      if (leg !== 1) sparks(g, 195, 115, t, 0.46 + hit * 0.22);
    }
    g.restore();
    const grad = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, m * 0.61), deep = leg === 3 ? ["#4a060a99", "#4a060a66", "#4a060a00"] : leg === 1 ? ["#05070e8c", "#04081166", "#04091300"] : ["#05070ec4", "#040811a0", "#04091322"];
    grad.addColorStop(0, deep[0]); grad.addColorStop(0.54, deep[1]); grad.addColorStop(1, deep[2]); rect(g, grad, 0, 0, W, H);
    counter(g, W, H, { run, stop: s.stop ?? run + 30 }, t);
  }

  /** When the song goes flat out, and stays there until it's over. */
  function flatOut(all, length) {
    const last = all.at(-1).start, span = 6, rate = (t) => all.reduce((n, w) => n + (w.start >= t && w.start < t + span ? 1 : 0), 0) / span;
    const early = []; for (let t = all[0].start; t < length * 0.68; t += 1.5) early.push(rate(t));
    early.sort((a, b) => a - b);
    const usual = early[early.length >> 1] || 0, late = all.filter((w) => w.start >= length * 0.68 && w.start < length * 0.92);
    let at = Infinity;
    // Backwards from the end: as far as it keeps well above the usual pace.
    for (const w of [...late].reverse()) { if (w.start > last - span) continue; if (rate(w.start) < usual * 1.17) break; at = w.start; }
    return Number.isFinite(at) && length - at > 8 ? at : length * 0.84;
  }

  // The cut belongs to the free air between phrases. Coalesce overlapping
  // voices, retaining the original objects, spelling, timings and source order.
  function script({ lines, duration }) {
    const chunks = [];
    for (const l of lines) {
      if (!l.words?.length) continue;
      const start = Math.min(...l.words.map((w) => w.start)), end = Math.max(...l.words.map((w) => w.end));
      const prev = chunks.at(-1);
      if (prev && (start < prev.end - 1e-6 || start <= prev.start)) {
        prev.words.push(...l.words);
        prev.end = Math.max(prev.end, end); prev.chorus ||= l.chorus; prev.opens ||= l.opens;
        if (l.label && prev.label !== l.label) prev.label += " / " + l.label;
      } else chunks.push({ start, end, words: l.words.slice(), chorus: l.chorus, opens: l.opens, label: l.label || l.text });
    }
    if (!chunks.length) return [];
    const last = chunks.at(-1).end, length = Math.max(last, duration || 0), fast = flatOut(chunks.flatMap((l) => l.words), length);
    const shots = [], add = (scene, from, arg) => shots.push({ scene, from, index: shots.length, way: 0, wipe: "cut", words: [], label: "", ...arg });
    const homes = new Map(), used = {}, kin = [];
    let visit = 0, damage = 0, step = 0, poster = 0, speed = 0, run, chorusShot = 0;
    if (chunks[0].start > 1.7) add("skyline", 0);
    for (let i = 0; i < chunks.length; i++) {
      const l = chunks[i], prev = chunks[i - 1];
      const from = !shots.length ? 0 : Math.max(l.start - 0.11, prev?.end ?? 0);
      const quick = l.start >= fast - 1e-6 || (l.end > fast && l.end - fast > 0.5 * (l.end - l.start));
      if (prev && from - prev.end > 2.8) add("billboard", prev.end + 0.63, { poster: poster++ });
      const recent = kin.slice(-24);
      if (quick) {
        run ??= from;
        // Hold one point of view across fast lines. Start a fresh page before
        // the words would become a miniature wall of text.
        const part = [l];
        let count = l.words.length;
        while (i + 1 < chunks.length && count + chunks[i + 1].words.length <= 11 &&
          chunks[i + 1].start - chunks[i].end < 0.44 && chunks[i + 1].end - l.start < 2.45) {
          part.push(chunks[++i]); count += chunks[i].words.length;
        }
        const ws = part.flatMap((p) => p.words); kin.push(...ws.filter((w) => w.rhyme >= 0).map((w) => w.rhyme));
        add(speed++ % 2 ? "wall" : "breath", from, { run, stop: last, leg: Math.min(STAGES - 1, Math.floor(((l.start - run) / Math.max(1, last - run)) * STAGES)), kin: recent, words: ws, label: part.map((p) => p.label).join(" ") });
        continue;
      }
      const said = l.words.map(says).join(" "), key = l.words.map((w) => w.text).join(" ").toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "");
      kin.push(...l.words.filter((w) => w.rhyme >= 0).map((w) => w.rhyme));
      if (l.chorus && (l.opens || !prev?.chorus)) { visit++; chorusShot = 0; }
      const moon = /\bmoon\b/i.test(said) || (l.chorus ? visit % 2 === 0 : Math.floor(step / 3) % 2 === 1);
      let name;
      if (/\bmonster\b/i.test(said) && (i === 0 || l.words.length <= 5)) name = "jaws";
      else if (l.chorus) {
        name = /\bblood\b/i.test(said) ? "blood" : /\bmoon\b/i.test(said) ? "rampage"
          : ["rampage", "skyline", "jaws", "overload", "rampage", "billboard"][chorusShot % 6];
        chorusShot++;
      } else name = ["skyline", "billboard", "overload", "skyline", "jaws", "billboard", "skyline", "overload", "jaws"][step++ % 9];
      // A line that comes back is staged the way it was, so all you notice is the damage.
      const nth = (used[name] = (used[name] ?? -1) + 1), again = homes.get(name + key), home = again ?? nth;
      homes.set(name + key, home);
      const alone = l.words.length === 1 && says(l.words[0]).length <= 9 && i > 0;
      const lay = alone ? "hero" : name === "blood" ? "full" : name === "rampage" || (i === 0 && name === "jaws") ? "low" : name === "billboard" ? ["low", "high"][home % 2] : name === "skyline" ? ["low", "full", "high"][home % 3] : name === "jaws" ? ["low", "high", "full"][home % 3] : "low";
      add(name, from, { opening: i === 0 && name === "jaws", words: l.words, label: l.label, chorus: l.chorus, moon, damage, poster, home, lay, kin: recent });
      if (name === "billboard") poster++;
      if (name === "blood" || (l.chorus && !chunks[i + 1]?.chorus)) damage = Math.min(3, Math.max(damage, visit));
    }
    // With no instrumental tail, let the last words share the pullback.
    if (length - last > 1.05) add("fin", last + 0.11, { pull: last + 0.11, stop: length });
    else if (shots.length > 3 && speed > 1) {
      let i = shots.length - 1;
      while (i > 0 && length - shots[i].from < 1.65 && shots[i - 1].run != null && i > shots.length - speed + 1) i--;
      const pull = shots[i].from;
      for (; i < shots.length; i++) Object.assign(shots[i], { scene: "fin", pull, stop: length });
    }
    shots.forEach((s, i) => { s.until = shots[i + 1]?.from ?? length; });
    return shots;
  }
  function stage(shots, end) {
    const order = ["skyline", "billboard", "overload", "jaws", "rampage", "blood", "breath", "wall"];
    shots.forEach((s, i) => Object.assign(s, {
      scene: i > 0 && i === shots.length - 1 ? "fin" : order[i % order.length],
      index: i, moon: i % 4 === 1, damage: Math.min(3, Math.floor((i + 2) / order.length)), run: 0, pull: s.from, stop: end,
      poster: Math.floor(i / order.length), until: shots[i + 1]?.from ?? end, wipe: "cut",
    }));
  }
  return {
    id: "godzilla", name: "Godzilla",
    match: (title, artists) => /^godzilla$/i.test(title) && artists.some((a) => /^eminem$/i.test(a.trim())),
    casts: [{ loud: ["anton", "any"], voice: "anton", odd: "any" }],
    hits: ["stamp"], knock: 0, shout: 0, life: 0, gusto: 0.7, grit: 0, ways: [0], wipes: ["cut"],
    only: { skyline: 1 }, titles: ["skyline"], rest: "skyline", photos: ["snarl", "spines", "gape"],
    inks: [{ ground: ink, hero: milk, a: red, b: blue, mode: "source-over" }],
    scenes: { overload: scene, skyline: scene, jaws: scene, rampage: scene, blood: scene, billboard: scene, breath: scene, wall: scene, fin: scene },
    script, stage,
  };
});
