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
    print(0);
    if (split) {
      g.save();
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
  function spin(g, s, t, u, hit) {
    const dt = t - s.run, speed = s.scene === "wall";
    g.save(); g.translate(500, 485);
    const zoom = 1.03 + 0.041 * hit + Math.cos(dt * 2) * 0.075;
    g.scale(zoom, zoom);
    record(g, dt * 2.1, t);
    rush(g, t, dt * 1.65, hit, speed);
    sparks(g, 195, 115, t, 0.46 + hit * 0.22);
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
  // Set a complete line before revealing its words. Nothing reflows mid-verse,
  // even when six syllables arrive between two pulses of the machinery.
  function lettering(g, words, box, fast, index) {
    if (!words.length) return [];
    const size = 160, letters = words.reduce((n, w) => n + span(w).length, 0);
    const face = letters <= 10 && words.length <= 2 && index % 4 === 2 ? "any125" : "anton";
    const font = size + 'px "' + face + '", sans-serif';
    g.save(); g.font = font; g.textAlign = "left"; g.textBaseline = "alphabetic";
    const gap = size * (face === "anton" ? 0.235 : 0.3);
    const bits = words.map((w, i) => {
      const text = span(w).toUpperCase(), m = g.measureText(text);
      const width = Math.max(1, m.width, m.actualBoundingBoxRight || 0);
      return { w, text, font, width, left: Math.max(0, m.actualBoundingBoxLeft || 0),
        top: Math.max(size * 0.68, m.actualBoundingBoxAscent || 0), bottom: Math.max(0, m.actualBoundingBoxDescent || 0),
        sep: i && words[i - 1].space !== false ? gap : 0 };
    });
    g.restore();
    // Balance by measured ink, including the accents. Keep a wide single word intact.
    const total = bits.reduce((a, b) => a + b.width + b.left + b.sep, 0);
    const count = Math.min(bits.length, fast ? 4 : 3, Math.max(1, Math.round(Math.sqrt(total * box.h / (size * box.w * 0.91)))));
    const rows = [];
    let left = total;
    for (let a = 0; a < bits.length;) {
      const slots = count - rows.length, target = left / slots;
      let j = a, width = 0, top = 0, bottom = 0;
      while (j < bits.length - slots + 1) {
        const b = bits[j], adv = b.width + b.left + (j > a ? b.sep : 0);
        if (j > a && slots > 1 && width + adv * 0.5 > target) break;
        width += adv; top = Math.max(top, b.top); bottom = Math.max(bottom, b.bottom); j++;
      }
      const parts = bits.slice(a, j);
      rows.push({ parts, width, top, height: top + bottom });
      left -= width + (a ? bits[a].sep : 0); a = j;
    }
    const row = box.h / rows.length;
    return rows.map(({ parts, width, top, height }, i) => {
      const sy = Math.min(row * 0.85 / height, 2.45 * box.w / width);
      const sx = Math.min(box.w / width, sy * (fast ? 1.24 : 1.48)), h = sy * height;
      let x = -sx * width * 0.5;
      for (const [k, b] of parts.entries()) {
        x += sx * (b.left + (k ? b.sep : 0)); b.x = x; x += sx * b.width;
      }
      const y = row * (i + 0.5 - rows.length / 2);
      return { parts, y: y + sy * top - h / 2, sx, sy, h };
    });
  }
  function inkWords(g, rows, box, t, fast, cool, tilt, black) {
    const edge = cool ? lake : red, face = cool ? blue : hot;
    g.save(); g.translate(box.x, box.y); g.rotate(tilt);
    g.textBaseline = "alphabetic"; g.textAlign = "left"; g.lineJoin = "round";
    for (const { parts, y, sx, sy, h } of rows) {
      for (const b of parts) {
        const age = t - b.w.start;
        if (age < 0) continue;
        const contact = fast ? 0 : burst(age * 1.7), on = t < b.w.end;
        g.save();
        g.translate(b.x - h * 0.035 * contact, y - h * 0.059 * contact);
        g.transform(sx, 0, -0.068 * sy, sy * (1 + contact * 0.045), 0, 0);
        g.font = b.font;
        const d = fast ? 3 : 7;
        g.lineWidth = fast ? 5 : 6; g.strokeStyle = black ? milk : ink;
        g.strokeText(b.text, -d, d);
        g.fillStyle = black ? rust : edge; g.fillText(b.text, -d, d);
        g.strokeText(b.text, 0, 0);
        g.fillStyle = black ? (on ? "#8f1320" : ink) : on ? face : milk;
        g.fillText(b.text, 0, 0);
        g.restore();
      }
    }
    g.restore();
  }

  const painters = { skyline: harbour, rampage: harbour, blood: harbour, jaws: trench, billboard: driveIn, breath: spin, wall: spin };
  function scene({ W, H }, words, { shot: s, until }) {
    const fast = s.scene === "breath" || s.scene === "wall";
    const panel = s.scene === "overload";
    const wide = W / H > 1.12, landscape = wide && !fast;
    const tail = s.scene === "fin", full = tail && !words.length;
    const flip = !fast && !tail && s.scene !== "rampage" && s.scene !== "blood" && s.index % 5 === 2;
    const side = full ? Math.min(W * 0.822, H * 0.982) : landscape ? Math.min(1.11 * H, 0.655 * W) : Math.min(W * 1.13, H * 0.721);
    const cx = full ? W / 2 : landscape ? W * (flip ? 0.274 : 0.726) : W / 2;
    const cy = full || landscape ? H / 2 : H * (flip ? 0.704 : 0.312);
    const box = panel ? { x: W / 2, y: H * (wide ? 0.475 : 0.505), w: W * 0.746, h: H * (wide ? 0.391 : 0.362) }
      : fast ? { x: W / 2, y: H / 2, w: W * 0.82, h: Math.min(H * 0.69, W * 1.04) }
      : landscape ? { x: W * (flip ? 0.747 : 0.253), y: H * 0.51, w: W * 0.415, h: H * 0.686 }
      : { x: W / 2, y: H * (flip ? 0.213 : 0.767), w: W * 0.834, h: H * 0.332 };
    const tilt = panel ? -0.02 : fast ? 0 : (flip ? 0.035 : -0.055) * (wide ? 0.75 : 1);
    const end = until ?? s.until ?? s.next?.from ?? s.from + 4;
    let rows;
    function art(g, t) {
      const u = clamp((t - s.from) / Math.max(0.01, end - s.from));
      let hit = 0;
      for (const w of words) if (t >= w.start) hit = Math.max(hit, burst(t - w.start));
      g.save(); g.globalCompositeOperation = "source-over";
      rect(g, ink, -W, -H, 3 * W, 3 * H);
      if (panel) meter(g, W, H, s, t, u, hit);
      else {
        g.save();
        const push = fast ? Math.max(W, H) / 987 : side / 1000 * (tail ? 1 : 1 + (u - 0.5) * 0.048 + hit * 0.012);
        g.translate(cx, fast ? H / 2 : cy); g.scale(push, push); g.translate(-500, -500);
        if (tail) deck(g, t, clamp((t - s.pull) / Math.max(0.01, s.stop - s.pull)), full);
        else if (s.opening) harbour(g, s, t, u, hit);
        else painters[s.scene](g, s, t, u, hit);
        g.restore();
      }
      if (fast) {
        const grad = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.61);
        grad.addColorStop(0, "#05070ec4"); grad.addColorStop(0.54, "#04081193"); grad.addColorStop(1, "#04091322");
        rect(g, grad, 0, 0, W, H);
        counter(g, W, H, s, t);
      } else if (!full && !panel) {
        const shade = landscape ? g.createLinearGradient(W * (flip ? 0.46 : 0.54), 0, W * (flip ? 0.74 : 0.26), 0)
          : g.createLinearGradient(0, H * (flip ? 0.523 : 0.50), 0, H * (flip ? 0.27 : 0.68));
        shade.addColorStop(0, "#070c1200"); shade.addColorStop(1, ink);
        rect(g, shade, 0, 0, W, H);
      }
      paper(g, W, H);
      g.restore();
    }
    function lyrics(g, t) {
      rows ??= lettering(g, words, box, fast, s.index);
      inkWords(g, rows, box, t, fast, s.moon || s.scene === "breath", tilt, panel);
    }
    const paint = (g, t) => { art(g, t); lyrics(g, t); };
    return Object.assign(paint, { art, lyrics });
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
    const last = chunks.at(-1).end, length = Math.max(last, duration || 0);
    // Find sustained acceleration in the closing stretch. The old 84% cue
    // remains a fallback for tap timings with little detail.
    const all = chunks.flatMap((l) => l.words);
    const onset = all.find((w, i) => w.start >= length * 0.68 && all[i + 11]?.start - w.start < 1.62);
    const fast = Math.min(length * 0.84, onset?.start ?? Infinity);
    const shots = [], add = (scene, from, arg) => shots.push({ scene, from, index: shots.length, way: 0, wipe: "cut", words: [], label: "", ...arg });
    let visit = 0, damage = 0, step = 0, poster = 0, speed = 0, run, chorusShot = 0;
    if (chunks[0].start > 1.7) add("skyline", 0);
    for (let i = 0; i < chunks.length; i++) {
      const l = chunks[i], prev = chunks[i - 1];
      const from = !shots.length ? 0 : Math.max(l.start - 0.11, prev?.end ?? 0);
      const quick = l.start >= fast - 1e-6 || (l.end > fast && l.end - fast > 0.5 * (l.end - l.start));
      if (prev && from - prev.end > 2.8) add("billboard", prev.end + 0.63, { poster: poster++ });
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
        add(speed++ % 2 ? "wall" : "breath", from, { run, stop: last, words: part.flatMap((p) => p.words), label: part.map((p) => p.label).join(" ") });
        continue;
      }
      const said = l.words.map(span).join(" ");
      if (l.chorus && (l.opens || !prev?.chorus)) { visit++; chorusShot = 0; }
      const moon = /\bmoon\b/i.test(said) || (l.chorus ? visit % 2 === 0 : Math.floor(step / 3) % 2 === 1);
      let name;
      if (/\bmonster\b/i.test(said) && (i === 0 || l.words.length <= 5)) name = "jaws";
      else if (l.chorus) {
        name = /\bblood\b/i.test(said) ? "blood" : /\bmoon\b/i.test(said) ? "rampage"
          : ["rampage", "skyline", "jaws", "overload", "rampage", "billboard"][chorusShot % 6];
        chorusShot++;
      } else name = ["skyline", "billboard", "overload", "skyline", "jaws", "billboard", "skyline", "overload", "jaws"][step++ % 9];
      add(name, from, { opening: i === 0 && name === "jaws", words: l.words, label: l.label, chorus: l.chorus, moon, damage, poster });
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
    hits: ["stamp"], knock: 0, shout: 0, life: 0, gusto: 0, grit: 0, ways: [0], wipes: ["cut"],
    only: { skyline: 1 }, titles: ["skyline"], rest: "skyline", photos: ["snarl", "spines", "gape"],
    inks: [{ ground: ink, hero: milk, a: red, b: blue, mode: "source-over" }],
    scenes: { overload: scene, skyline: scene, jaws: scene, rampage: scene, blood: scene, billboard: scene, breath: scene, wall: scene, fin: scene },
    script, stage,
  };
});
