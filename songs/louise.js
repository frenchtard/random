// Louise · The Fourth Picture. A photo booth on a station platform.
// The last print has an empty rectangle. Through it you can see her train leave.
Show.tailor((kit) => {
  "use strict";
  const { TAU, dice, board, plate, clamp } = kit;
  const black = "#090713", night = "#100e2c", plum = "#450f3d", wine = "#971252";
  const cobalt = "#173fc9", pool = "#367aff", ice = "#9dcfff";
  const pink = "#ff449c", rouge = "#f11771", blush = "#ffafca", paper = "#fff1d9";
  const warm = [black, "#4a0b32", "#bc0b61", pink, "#ffa7ca"];
  const cold = [black, "#101142", "#174ab4", pool, ice];
  const text = (w) => (w.sung ?? w.text).normalize("NFC");
  const ease = (u) => (u = clamp(u), u * u * (3 - 2 * u));
  const mod = (x, y) => ((x % y) + y) % y;
  const rect = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  function path(g, xy) {
    g.beginPath(); g.moveTo(xy[0], xy[1]);
    for (let i = 2; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
  }
  function poly(g, c, ...xy) {
    path(g, xy); g.closePath(); g.fillStyle = c; g.fill();
  }
  function stroke(g, c, w, ...xy) {
    path(g, xy); g.lineWidth = w; g.strokeStyle = c; g.stroke();
  }
  function disk(g, c, x, y, r, w = 0) {
    g.beginPath(); g.arc(x, y, r, 0, TAU);
    if (w) { g.strokeStyle = c; g.lineWidth = w; g.stroke(); }
    else { g.fillStyle = c; g.fill(); }
  }
  function arc(g, c, x, y, r, w, a, b) {
    g.beginPath(); g.arc(x, y, r, a, b); g.strokeStyle = c; g.lineWidth = w; g.stroke();
  }
  function blend(g, x, y, dx, dy, ...cs) {
    const grad = g.createLinearGradient(x, y, x + dx, y + dy);
    cs.forEach((v, i) => grad.addColorStop(i / (cs.length - 1), v));
    return grad;
  }
  function halo(g, x, y, r, c) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, c); grad.addColorStop(1, c.slice(0, 7) + "00");
    rect(g, grad, x - r, y - r, 2 * r, 2 * r);
  }
  function star(g, x, y, r, c, a = 0) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.moveTo(0, -r);
    for (const [dx, dy] of [[0.73, 0], [0, 1], [-0.73, 0], [0, -1]]) g.quadraticCurveTo(0, 0, r * dx, r * dy);
    g.fillStyle = c; g.fill(); g.restore();
  }
  function valentine(g, x, y, scale, c, a = 0) {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(scale, scale);
    g.beginPath(); g.moveTo(0, 0.9);
    for (const d of [-1, 1]) {
      if (d === 1) g.moveTo(0, 0.9);
      g.bezierCurveTo(0.35 * d, 0.55, 1.24 * d, 0, 0.91 * d, -0.61);
      g.bezierCurveTo(0.75 * d, -0.94, 0.17 * d, -0.97, 0, -0.47);
      g.lineTo(0, 0.9);
    }
    g.fillStyle = c; g.fill(); g.restore();
  }
  function clip(g, x, y, w, h) {
    g.beginPath(); g.rect(x, y, w, h); g.clip();
  }
  // The press has only two inks. Keep at most two plates per photograph.
  function photo(g, name, x, y, size, blue = false, a = 0, flip = false) {
    const img = plate(name, blue ? cold : warm, { contrast: 1.31, dots: 3.8 });
    g.save(); g.translate(x, y); g.rotate(a); if (flip) g.scale(-1, 1);
    if (img) {
      const k = size / Math.max(img.width, img.height), w = img.width * k, h = img.height * k;
      g.drawImage(img, -w / 2, -h / 2, w, h);
    } else {
      // The shutter can open while a photograph is still on the way.
      valentine(g, 0, 0, size * 0.27, blue ? pool : pink);
      star(g, 0, 0, size * 0.14, paper);
    }
    g.restore();
  }
  let specks, dots;
  function grain(g, W, H) {
    if (!specks) {
      specks = board(321, 321);
      const z = specks.getContext("2d"), d = z.createImageData(321, 321), r = dice(640);
      for (let i = 0; i < d.data.length; i += 4) {
        d.data[i] = d.data[i + 1] = d.data[i + 2] = r() < 0.48 ? 1 : 246;
        d.data[i + 3] = 45 * r() ** 3;
      }
      z.putImageData(d, 0, 0);
      for (let i = 0; i < 100; i++) rect(z, i % 2 ? "#1407285a" : "#ffd8d970", r() * 321, r() * 321, r() * 2.8, r() * 1.55);
    }
    g.save();
    const k = Math.min(W, H) / 610;
    g.scale(k, k); rect(g, g.createPattern(specks, "repeat"), 0, 0, W / k, H / k);
    g.restore();
  }
  function tone(g, x, y, w, h) {
    if (!dots) {
      dots = board(13, 13);
      const z = dots.getContext("2d");
      for (const a of [3, 9.5]) disk(z, "#150d3552", a, a, 2.85);
    }
    rect(g, g.createPattern(dots, "repeat"), x, y, w, h);
  }
  function gleam(g, x, y, r, t) {
    halo(g, x, y, r * 1.4, "#ffe7e159");
    star(g, x, y, r * (0.85 + 0.15 * Math.cos(t * 3.1)), paper, 0.14 * Math.sin(t));
  }
  // The edges of the cut never change when you pause, seek or change a word.
  function torn(g, w, h, seed) {
    const r = dice(seed);
    g.beginPath(); g.moveTo(-w / 2, -h / 2);
    for (const d of [1, -1]) {
      for (let i = 1; i < 60; i++) g.lineTo(d * w * (i / 60 - 0.5), -d * (h / 2 + r() * 11));
      for (let i = 0; i < 44; i++) g.lineTo(d * (w / 2 + r() * 9), d * h * (i / 44 - 0.5));
    }
    g.closePath();
  }
  // Iron and glass, four minutes to midnight. The same clock is reflected
  // in the glasses and seen through the missing print.
  function clock(g, x, y, r, t) {
    g.save(); g.translate(x, y); g.scale(r / 100, r / 100);
    disk(g, black, 0, 0, 110); disk(g, pool, 0, 0, 102, 3);
    disk(g, paper, 0, 0, 91);
    for (let i = 0; i < 60; i++) {
      g.rotate(TAU / 60); rect(g, black, i % 5 ? -1 : -2.5, -85, i % 5 ? 2 : 5, i % 5 ? 7 : 16);
    }
    stroke(g, black, 8, 0, -48, 0, 0, -27, -63);
    g.rotate(t * TAU / 60); stroke(g, rouge, 3.2, 0, -71, 0, 19);
    disk(g, black, 0, 0, 7); g.restore();
  }

  function carriage(g, x, t) {
    g.save(); g.translate(x, 476);
    rect(g, black, -9, 0, 995, 272);
    rect(g, blend(g, 0, 4, 0, 246, ice, cobalt, night, cobalt, black), 0, 3, 974, 263);
    for (const y of [26, 160, 170]) rect(g, ice, 0, y, 974, 3);
    rect(g, pink, 0, 181, 974, 16);
    for (let i = 0; i < 6; i++) {
      const k = 152 * i + 41;
      rect(g, black, k - 7, 37, 143, 115);
      rect(g, i % 3 ? paper : blush, k, 45, 129, 99);
      g.save(); clip(g, k, 45, 129, 99);
      if (i !== 2) {
        const a = k + (i % 2 ? 80 : 43);
        disk(g, night, a, 95 + Math.sin(t * 3 + i) * 2, 21);
        disk(g, night, a - 7, 161, 52);
        if (i === 1) disk(g, night, a + 15, 85, 15);
      }
      poly(g, "#fff9e481", k, 115, k + 97, 45, k + 128, 45, k, 138);
      rect(g, black, k, 72, 152, 4); g.restore();
    }
    for (const q of [69, 867]) disk(g, black, q, 263, 39);
    g.restore();
  }
  function platform(g, t, offset, speed = 0, departing = false) {
    const sky = blend(g, 0, -110, 0, 853, night, cobalt, pink, blush);
    rect(g, sky, -1900, -2400, 4500, 3300);
    disk(g, blush, 491, 487, 214);
    const r = dice(58);
    for (let i = 0; i < 42; i++) {
      const x = i * 57 - 650, h = 63 + 154 * r(), y = 602 - h;
      rect(g, cobalt, x, y, 59, h);
      poly(g, night, x - 2, y + 4, x + 7, y - 16, x + 45, y - 16, x + 60, y + 4);
      rect(g, night, x + 40, y - 25, 7, 28);
      for (let j = 0; j < 5; j++) if (r() < 0.6) rect(g, blush, x + 8 + (j % 2) * 22, y + 12 + j * 13, 9, 13);
    }
    rect(g, night, -2000, 600, 5000, 211);
    // The station canopy and its glass ribs.
    for (const rad of [730, 681, 526, 489]) arc(g, black, 500, 699, rad, rad > 550 ? 17 : 10, Math.PI, TAU);
    for (let i = -19; i <= 19; i++) {
      const a = Math.sin(i * 0.079), b = Math.cos(i * 0.079);
      stroke(g, black, 6, 500 + 489 * a, 699 - 489 * b, 500 + 681 * a, 699 - 681 * b);
      stroke(g, night, 4, 500 + 681 * a, 699 - 681 * b, 500 + 1500 * Math.sin((i + 1) * 0.079), 699 - 1500 * Math.cos((i + 1) * 0.079));
    }
    rect(g, black, -1340, 247, 3680, 22);
    rect(g, black, -1340, 200, 3680, 5);
    for (let i = -590; i < 1690; i += 46) stroke(g, night, 4, i, 249, i + 24, 199, i + 46, 249);
    for (const x of [-225, 77, 923, 1225]) {
      rect(g, black, x - 17, 246, 34, 517);
      rect(g, pool, x - 10, 271, 3, 484);
      for (const d of [-1, 1]) {
        stroke(g, black, 15, x, 415, x + d * 119, 260); disk(g, black, x + d * 46, 300, 29, 6);
      }
    }
    rect(g, black, 487, 165, 26, 168);
    clock(g, 500, 315, 99, t);
    for (const x of [180, 820]) {
      rect(g, black, x, 256, 4, 89);
      poly(g, black, x - 44, 366, x - 9, 337, x + 11, 337, x + 45, 366);
      rect(g, paper, x - 37, 365, 75, 6);
      halo(g, x, 367, 113, "#ffe8d49f");
    }
    for (let i = 0; i < (departing ? 4 : 6); i++) {
      const x = i * 997 - (departing ? 966 : 1556) + offset;
      if (x + 987 > -1170 && x < 2070) carriage(g, x, t);
    }
    if (departing && offset > -480) {
      // The one light left on in car two.
      g.save(); clip(g, 375 + offset, 521, 129, 99);
      rect(g, paper, 375 + offset, 521, 129, 99);
      photo(g, "braid", 439 + offset, 578, 126); g.restore();
    }
    if (speed) {
      for (let i = 0; i < 21; i++) {
        const x = mod(r() * 2300 + offset * 1.17, 2300) - 730;
        rect(g, "#ffafca63", x, 493 + 214 * r(), speed * (80 + r() * 286), 3);
      }
    }
    rect(g, blend(g, 0, 767, 0, 459, cobalt, night, black), -1800, 765, 5000, 2900);
    for (const y of [769, 776, 843, 988, 1276]) rect(g, y < 800 ? blush : cobalt, -1800, y, 4510, 4);
    for (let i = -10; i <= 10; i++) stroke(g, "#5489ff96", 3, 500 + i * 41, 771, 500 + i * 437, 1834);
    for (const x of [195, 823]) rect(g, black, x, -400, 23, 1241);
  }

  // Plush velvet. The pleats are pinned to their rail, even as the bottom is pulled aside.
  function curtain(g, x, y, w, h, t, gather) {
    g.save(); g.translate(x, y);
    const count = 10;
    for (let i = 0; i < count; i++) {
      const d = w / count, lean = i / count, sway = 0.025 * Math.sin(t * 1.7 + 0.55 * i) + gather * 0.18;
      const a = w * lean, b = a + d, bow = w * sway * (1 - lean);
      const hem = h * (1 - 0.018 * Math.sin(i * 3 + t * 1.4) - 0.035 * gather * (1 - lean));
      g.beginPath(); g.moveTo(a, 0); g.lineTo(b + 1, 0);
      g.bezierCurveTo(b + bow * 0.32, h * 0.44, b + bow, h * 0.76, b + bow / 2 + 1, hem);
      g.quadraticCurveTo(a + d / 2 + bow / 2, hem + 15, a + bow / 2 - 2, hem - 3);
      g.bezierCurveTo(a + bow, h * 0.76, a + bow * 0.32, h * 0.44, a, 0);
      g.fillStyle = blend(g, a, 0, d, -bow * d / h, "#350d35", wine, rouge, pink, wine, "#280b2a"); g.fill();
    }
    g.restore();
  }

  function booth(g, t, open, empty) {
    g.save(); g.translate(500, 509);
    const nickel = blend(g, -320, 0, 614, 0, ice, paper, pool, night, blush, ice);
    poly(g, black, -476, 499, 382, 499, 696, 608, -229, 608);
    // Cabinet side, coin return and sample strip under glass.
    poly(g, night, 264, -469, 463, -408, 458, 458, 264, 504);
    poly(g, cobalt, 299, -446, 451, -404, 445, 429, 300, 461);
    g.save(); g.translate(373, -83); g.transform(0.82, 0.11, 0, 1, 0, 0);
    rect(g, black, -71, -234, 142, 546); rect(g, pool, -62, -225, 124, 384);
    rect(g, paper, -43, -207, 86, 344);
    for (let i = 0; i < 4; i++) {
      rect(g, night, -35, -197 + i * 83, 70, 76);
      if (i < 3) photo(g, ["braid", "rose", "heel"][i], 0, -159 + i * 83, 60, i === 1);
    }
    rect(g, nickel, -50, 201, 100, 79); rect(g, black, -30, 222, 58, 12); disk(g, pink, 0, 256, 11); g.restore();
    rect(g, black, -332, -472, 631, 983); rect(g, nickel, -325, -466, 619, 960);
    rect(g, night, -313, -458, 596, 939);
    rect(g, blend(g, 0, -444, 0, 124, plum, wine, rouge), -301, -442, 572, 119);
    for (let i = 0; i < 12; i++) {
      disk(g, blush, -275 + i * 47, -428, 5);
      disk(g, blush, -275 + i * 47, -337, 5);
    }
    for (let i = 0; i < 4; i++) {
      const x = -115 + i * 68;
      if (i !== 3) valentine(g, x, -381, 24, paper); else {
        valentine(g, x, -381, 24, black); valentine(g, x, -381, 15, rouge);
      }
    }
    halo(g, -8, -382, 303, "#ff62a447");
    rect(g, black, -295, -306, 557, 739);
    g.save(); clip(g, -290, -302, 545, 731);
    rect(g, blend(g, -290, 0, 524, 0, night, cobalt, black), -291, -316, 548, 760);
    poly(g, cobalt, -298, 425, -226, 319, 192, 319, 265, 426);
    // A very small adjustable stool.
    rect(g, black, -60, 53, 26, 291); rect(g, ice, -54, 60, 6, 279);
    rect(g, night, -142, 337, 196, 16);
    rect(g, plum, -165, 27, 235, 62); rect(g, pink, -166, 25, 236, 21);
    rect(g, blush, -162, 25, 225, 5);
    if (!empty) {
      // The photograph is only a head. Fit it to a seated figure in a dark
      // wool coat, with the far heel tucked behind the chrome pedestal.
      for (const [px, py, angle] of [[-165, 307, 0.19], [-48, 304, -0.07]]) {
        stroke(g, black, 32, -98, 70, px + 9, 176, px, py - 23);
        photo(g, "heel", px - 14, py - 1, 62, false, angle, true);
      }
      g.beginPath(); g.moveTo(-100, -125);
      g.bezierCurveTo(-145, -117, -186, -114, -181, -27);
      g.bezierCurveTo(-177, 37, -236, 114, -205, 154);
      g.quadraticCurveTo(-88, 182, 56, 144);
      g.bezierCurveTo(43, 79, 10, 65, 36, -8);
      g.bezierCurveTo(71, -98, 27, -114, -34, -130);
      g.closePath(); g.fillStyle = blend(g, -175, 0, 199, 0, black, plum, black, plum); g.fill();
      stroke(g, pink, 4, -174, -83, -182, -23, -175, 14, -204, 125);
      stroke(g, wine, 8, -161, -64, -143, 13, -167, 127);
      stroke(g, rouge, 4, 33, -63, 23, -3, 10, 22, 38, 122);
      poly(g, wine, -149, -128, 22, -123, -21, -54, -126, -73);
      photo(g, "braid", -69, -186, 182);
      rosette(g, -19, -163, 16, -0.1);
    } else photo(g, "wayfarer", -62, 3, 136, false, 0.07);
    const x = -289 + 364 * open;
    curtain(g, x, -310, 278 - x, 607, t, open); g.restore();
    for (let i = 0; i < 3; i++) rect(g, i % 2 ? cobalt : ice, -296, 445 + i * 7, 551, 4);
    rect(g, plum, -309, -313, 12, 731);
    gleam(g, -313, -441, 56, t); gleam(g, 286, 258, 37, t + 3);
    g.restore();
  }
  // A contact print, emulsion side up. No letters are put on the paper.
  function portrait(g, t, u, gone) {
    const x = 440 + 33 * Math.sin(t * 0.81);
    disk(g, cobalt, 510, 491, 436); tone(g, 50, 25, 906, 940);
    disk(g, pool, 514, 488, 415, 5);
    for (let i = 0; i < 47; i++) {
      const a = i * 0.1337 + t * 0.025, b = a + 0.04, r = i % 2 ? 506 : 463;
      poly(g, i % 2 ? "#4890ff55" : "#161058aa", 500, 485, 500 + r * Math.cos(a), 485 + r * Math.sin(a), 500 + r * Math.cos(b), 485 + r * Math.sin(b));
    }
    const a = -0.084 + 0.081 * u;
    if (gone) {
      // The second exposure slips out of register.
      photo(g, "braid", x + 116, 491, 915, true, a + 0.07);
      g.save(); g.globalAlpha = 0.76;
      photo(g, "braid", x - 69, 469, 927, false, a - 0.01); g.restore();
    } else {
      photo(g, "braid", x + 87, 510, 942, true, a);
      photo(g, "braid", x + 39, 494, 949, false, a);
    }
    // A daisy in her hair is later used to seal the envelope.
    rosette(g, x + 207, 522 + Math.cos(t) * 11, 77, t * 0.06);
    for (const [px, py, r] of [[165, 232, 67], [811, 306, 97], [871, 386, 33], [238, 705, 41]]) gleam(g, px, py, r, t + px);
  }
  function rosette(g, x, y, r, turn) {
    g.save(); g.translate(x, y); g.rotate(turn);
    for (let j = 0; j < 11; j++) {
      g.rotate(TAU / 11);
      g.save(); g.translate(0, -r * 0.61); g.scale(0.42, 1);
      disk(g, paper, 0, 0, 0.54 * r); g.restore();
    }
    disk(g, wine, 0, 0, r * 0.26); disk(g, pink, 0, 0, r * 0.19); g.restore();
  }
  function frame(g, name, x, y, w, h, blue, t) {
    rect(g, black, x - 4, y - 4, w + 8, h + 8); g.save(); clip(g, x, y, w, h);
    rect(g, blue ? wine : cobalt, x, y, w, h);
    const cx = x + w * 0.5, cy = y + h * 0.5;
    disk(g, blue ? pink : pool, cx, cy, w * 0.41);
    const hero = name === "braid" || name === "backlit";
    photo(g, name, cx + Math.sin(t * 0.8) * w * 0.039, cy + (hero ? h * 0.07 : 0), hero ? h * (name === "braid" ? 1.18 : 1.67) : w * 0.89, blue, 0.09 * Math.cos(t));
    g.restore();
  }
  function strip(g, t, amount, lost) {
    // Paper outside, an actual aperture inside. The station behind stays
    // upright while the paper tilts independently in the hand.
    g.save(); g.translate(535, 474 - amount * 542); g.rotate(-0.141 + Math.sin(t * 0.8) * 0.045 + amount * 0.057);
    const k = 1 + amount * 0.7;
    g.scale(k, k);
    const cut = () => {
      g.beginPath(); g.rect(-197, -533, 394, 1072);
      g.rect(-166, 255, 332, 242);
    };
    g.save(); g.translate(19, 17); cut(); g.fillStyle = "#04020e84"; g.fill("evenodd"); g.restore();
    cut(); g.fillStyle = paper; g.fill("evenodd");
    for (let i = 0; i < 4; i++) {
      const y = -501 + i * 252;
      if (i !== 3) frame(g, ["braid", "wayfarer", "rose", "backlit"][i], -165, y, 330, 240, i === 1, i + 2.8);
      else {
        for (let j = 0; j < 32; j++) {
          const x = -163 + j * 10.1;
          poly(g, paper, x - 1, y - 3, x + 7, y + 3 + (j * 17) % 8, x + 11, y - 1);
          poly(g, paper, x - 1, y + 243, x + 5, y + 237 - (j * 13) % 7, x + 12, y + 242);
        }
      }
      for (const x of [-183, 183]) disk(g, i < 3 ? pink : cobalt, x, y + 116, 6);
    }
    if (lost < 1) {
      g.save(); g.translate(0, 375); g.rotate(lost * 0.52); g.translate(lost * 671, 93 * lost);
      rect(g, paper, -168, -122, 336, 244); frame(g, "backlit", -165, -120, 330, 240, false, 1);
      g.restore();
    }
    valentine(g, 0, 516, 13, rouge);
    rosette(g, -177, -251, 53, -0.45);
    g.restore();
  }

  function exposure(g, t, u, last) {
    // The fourth rectangle moves up to the height of the platform windows.
    const pull = last ? ease(u * 4.9) : ease(u * 1.48 - 0.14);
    const leave = last ? ease((u - 0.33) * 1.68) : 0;
    platform(g, t, -3500 * leave, leave * (1 - leave) * 4, true);
    // Burn down the image outside the paper. Keep full exposure through the hole.
    g.save();
    const k = 1 + pull * 0.7;
    g.translate(535, 474 - pull * 542); g.rotate(-0.141 + Math.sin(t * 0.8) * 0.045 + pull * 0.057);
    g.scale(k, k); g.beginPath(); g.rect(-2000, -1800, 4000, 4400); g.rect(-166, 255, 332, 242);
    g.fillStyle = "#05031a87"; g.fill("evenodd");
    g.restore();
    strip(g, t, pull, last ? 1 : ease((u - 0.27) * 2.9));
    photo(g, "nails", 941 - pull * 40, 876 - pull * 95 + 12 * Math.sin(t), 576, false, 0.41, true);
  }
  function glasses(g, t, u, left) {
    disk(g, pink, 503, 489, 404); tone(g, 93, 79, 820, 820);
    g.save(); g.translate(495, 499); g.rotate(-0.169 + u * 0.116);
    photo(g, "wayfarer", -12, 17, 1000, true);
    photo(g, "wayfarer", 0, 0, 1000, false);
    for (const side of [-1, 1]) {
      g.save();
      const cx = side < 0 ? -271 : 225;
      // Reflections are confined to the dark part of each lens.
      g.translate(cx, side < 0 ? 50 : 104); g.rotate(side * -0.085);
      g.beginPath(); g.ellipse(0, 0, 146, 87, 0, 0, TAU); g.clip();
      g.translate(-202, -177); g.scale(0.39, 0.39);
      platform(g, t, -mod(t * 280, 997), 0.5);
      if (side > 0 && !left) photo(g, "braid", 512, 518, 398);
      poly(g, "#ffd7e639", -25, 632, 338, 58, 442, 58, 131, 703);
      g.restore();
    }
    gleam(g, 329, -72, 131, t); gleam(g, -469, -69, 51, t + 2);
    g.restore();
    for (const d of [-1, 1]) arc(g, blush, 503, 489, 451, 4, d > 0 ? 0.23 : 3.34, d > 0 ? 2.88 : 6);
  }
  function heart(g, t, u, tornApart) {
    g.save(); g.translate(500, 474); g.rotate(-0.08);
    for (let i = 8; i >= 0; i--) {
      const r = 270 + 105 * i + mod(t * 87, 105);
      valentine(g, 0, 0, r, [black, plum, wine, pink, rouge, wine][i % 6]);
    }
    const slip = tornApart ? ease(u * 1.8) * 101 : 10 * Math.cos(t * 3);
    for (const d of [-1, 1]) {
      g.save(); g.translate(d * slip, d * slip * 0.34); g.rotate(d * slip * 0.00094);
      poly(g, paper, 0, -510, 482 * d, -510, 482 * d, 510, 0, 510, 22, 185, -46, 83, 35, -13, -20, -77, 12, -167); g.clip();
      valentine(g, 0, 0, 498, blush); valentine(g, 0, 0, 481, black); g.clip();
      photo(g, "backlit", 0, -25, 1510, true); g.restore();
    }
    g.restore();
  }
  function call(g, t, u) {
    // An uncoiling cord connects the phone to the next picture.
    g.save(); g.translate(503, 442); g.rotate(-0.16 + 0.035 * Math.sin(t * 4));
    for (let j = 0; j < 2; j++) {
      g.beginPath();
      for (let i = 0; i <= 380; i++) {
        const a = i / 380, angle = 224 * a + t * 3;
        const x = -280 + 1380 * a + 44 * Math.cos(angle), y = 110 + 258 * Math.sin(3.3 * a) + 77 * Math.sin(angle) + u * 117;
        if (i) g.lineTo(x, y); else g.moveTo(x, y);
      }
      g.strokeStyle = [cobalt, ice][j]; g.lineWidth = [15, 3][j]; g.stroke();
    }
    disk(g, cobalt, 39, -7, 443); tone(g, -400, -450, 879, 890);
    for (let i = 2; i >= 0; i--) photo(g, "phone", -69 * i, 26 * i, 786, i > 0, i * -0.08);
    for (let i = 0; i < 4; i++) {
      const q = mod(t * 0.81 + i / 4, 1);
      g.globalAlpha = 1 - q; arc(g, paper, -206, -69, 243 + q * 243, 6, 3.62, 4.65);
    }
    g.restore();
  }
  function steps(g, t, u) {
    rect(g, blend(g, 0, -351, 0, 1112, night, cobalt, pink), -1560, -1310, 4110, 2440);
    disk(g, blush, 516, 426, 221);
    const z = 0.46 + u * 0.28;
    for (let i = 0; i < 13; i++) {
      const y = 342 + 11 * i + i ** 2 * 4.46, h = 11 + i * 8.92;
      for (let k = -12; k < 12; k++) {
        const w = 36 + i * 20, x = 500 + w * k;
        if ((i + k) % 2) poly(g, black, x, y, x + w, y, x + w + 20 * (k + 1), y + h, x + 20 * k, y + h);
      }
    }
    for (let i = 3; i >= 0; i--) {
      const d = 0.47 ** (i * 0.49), tap = Math.sin(t * 4.8 + i * 1.67);
      const x = 495 + (i % 2 ? 12 : -12) + (i % 2 ? 1 : -1) * (180 + z * 102) * d;
      const y = 293 + 321 * d - Math.max(0, tap) * 61 * d;
      photo(g, "heel", x, y, d * 522, i % 2 === 1, tap * 0.23, i % 2 === 1);
      gleam(g, x + d * 103, y + 185 * d, 51 * d, t + i);
    }
  }
  function souvenir(g, s, t, u) {
    const blue = s.index % 2 === 0;
    g.save(); g.translate(504, 476); g.rotate((blue ? 1 : -1) * (0.187 - u * 0.109));
    for (const [a, col] of [[-0.18, blue ? pink : pool], [0.02, paper]]) {
      g.save(); g.rotate(a); torn(g, 704, 818, 493); g.fillStyle = col; g.fill(); g.restore();
    }
    frame(g, s.thing || "rose", -328, -376, 656, 655, blue, t);
    for (let j = 0; j < 4; j++) valentine(g, -87 + j * 55, 349, 17, j < s.take ? pink : cobalt);
    g.restore();
    if (s.scene === "pair") photo(g, "palm", 210, 692 + 44 * u, 708, !blue, -0.5);
    else rosette(g, 804, 169, 108, u * 0.34);
  }
  function skyline(g, t, u, french) {
    const sky = blend(g, 0, -180, 0, 1100, black, cobalt, pink, blush);
    rect(g, sky, -1500, -1700, 4000, 3400);
    disk(g, paper, 586, 379, 213);
    const r = dice(49);
    for (let i = 0; i < 36; i++) {
      const x = r() * 1750 - 406, y = 613 - r() * 146;
      rect(g, cobalt, x, y, 120, 600);
      poly(g, cobalt, x, y, x + 47, y - 45, x + 120, y);
    }
    const drift = u * 98 - 49;
    for (let i = -3; i <= 5; i++) {
      const x = 219 * i + drift, y = 354 + r() * 145 + (i === 2 ? 166 : 0);
      rect(g, black, x, y, 222, 960);
      poly(g, night, x - 5, y, x + 17, y - 94, x + 195, y - 94, x + 224, y);
      rect(g, night, x + 48, y - 152, 24, 126); rect(g, pink, x, y, 221, 4);
      for (let j = 0; j < 3; j++) for (let k = 0; k < 5; k++) {
        const px = x + 21 + j * 67, py = y + 37 + k * 99;
        const lit = i === 1 && j === 1 && k === 1;
        rect(g, lit ? paper : r() < 0.41 ? pink : cobalt, px, py, 45, 70);
        if (lit) photo(g, "braid", px + 23, py + 40, 60);
        else rect(g, black, px + 21, py, 4, 70);
        stroke(g, black, 5, px - 8, py + 43, px + 54, py + 43);
        for (let v = 0; v < 5; v++) rect(g, black, px + v * 10, py + 42, 3, 29);
      }
    }
    if (french) {
      // Three ribbons in the breeze, one stitched to the wall.
      g.save(); g.translate(207 + drift, 530); g.rotate(-0.49);
      rect(g, black, 0, -290, 12, 326); disk(g, paper, 6, -290, 14);
      for (let i = 0; i < 33; i++) {
        const h = Math.sin(i * 0.26 - t * 3.8) * (1 + i * 0.8);
        rect(g, [pool, paper, pink][Math.floor(i / 11)], 8 + i * 10, -279 + h, 11, 177);
      }
      g.restore();
    }
    for (const [x, y] of [[263, 189], [721, 104], [810, 293]]) gleam(g, x, y, 45, t + x);
  }

  function bedding(g, t, u) {
    g.save(); g.translate(496, 463); g.rotate(-0.124 + u * 0.052);
    rect(g, blush, -571, -565, 1142, 1141);
    photo(g, "sheets", 0, 0, 1106, true);
    // The rose stays pink, even in the blue half of the room.
    photo(g, "rose", -124 + 55 * u, -61, 629, false, -0.5 + 0.06 * u);
    photo(g, "wayfarer", 209, 147, 497, false, 0.5);
    for (let i = -4; i <= 4; i++) {
      const h = i * 158 - 15 * Math.sin(t * 0.66);
      poly(g, "#05031769", -575, h + 62, 575, h - 95, 575, h - 16, -575, h + 134);
    }
    gleam(g, 317, 175, 69, t); g.restore();
  }

  function boothShot(g, t, u, open, empty) {
    if (empty) platform(g, t, -3500, 0, true);
    else platform(g, t, -mod(t * 73, 997));
    rect(g, "#08041467", -1100, -1230, 3400, 4400);
    g.save(); g.translate(25, 117);
    g.translate(500, 500); const scale = 0.803 + u * 0.069; g.scale(scale, scale); g.translate(-500, -500);
    booth(g, t, open, empty); g.restore();
  }

  function studio(g, s, t, u) {
    switch (s.scene) {
      case "leader": case "titles": return boothShot(g, t, u, ease(u * 1.8), false);
      case "name": return portrait(g, t, u, s.take > 3);
      case "sheet": return exposure(g, t, u, false);
      case "lenses": return glasses(g, t, u, s.take > 3);
      case "dance": return steps(g, t, u);
      case "train": return platform(g, t, -mod(t * 456, 997), 0.48);
      case "facade": case "tricolour": return skyline(g, t, u, s.scene === "tricolour");
      case "bed": return bedding(g, t, u);
      case "whisper": return call(g, t, u);
      case "heart": return heart(g, t, u, s.breaks);
      case "card": return boothShot(g, t, u, 1 - ease(u * 1.1), s.take > 1);
      case "leaving": {
        const ending = ease((u - 0.62) / 0.10);
        if (ending < 1) exposure(g, t, clamp(u / 0.71), true);
        if (ending > 0) {
          // A passing column hides the cut back to the booth.
          g.save(); clip(g, -2000, -2300, ending * 4000, 5200);
          boothShot(g, t, u, 0.99, true); g.restore();
          rect(g, night, -2030 + 4000 * ending, -2290, 110, 5100);
        }
        return;
      }
      default: return souvenir(g, s, t, u);
    }
  }
  // On the train the live words occupy the centre of the punched fare.
  function ticket(g, box, angle, t) {
    g.save(); g.translate(box.x, box.y); g.rotate(angle);
    const w = box.w * 1.15, h = Math.min(box.h * 1.15, w * 0.72), unit = Math.min(w, h);
    rect(g, cobalt, -w * 0.5 - 4, -h * 0.5 + 6, w, h);
    rect(g, paper, -w * 0.5, -h * 0.5, w, h);
    for (const d of [-1, 1]) {
      const y = d * h * 0.439;
      rect(g, rouge, -w * 0.46, y, w * 0.92, h * 0.009);
      for (let i = 0; i <= 30; i++) disk(g, black, (i / 30 - 0.5) * w, d * h * 0.501, 0.0077 * w);
      for (let i = 0; i < 13; i++) rect(g, cobalt, d * 0.437 * w, (-0.4 + i * 0.065) * h, 0.003 * w, h * 0.035);
      disk(g, black, d * w / 2, 0, unit * 0.079);
      disk(g, blush, d * w * 0.46, -h * 0.331, h * 0.024);
    }
    const a = 0.08 * Math.cos(t * 2);
    valentine(g, w * 0.413, -h * 0.392, 0.091 * unit, pink, a - 0.24);
    g.restore();
  }
  // All type is live, including the credit. Set the space before exposing
  // a word so that the next arrival never shifts the letters already there.
  function compose(g, words, box, title, handwriting) {
    if (!words.length) return [];
    g.save(); g.textBaseline = "alphabetic"; g.textAlign = "left";
    const bits = words.map((w, j) => {
      const label = text(w);
      const hand = (title && j === 0) || (handwriting && words.length === 1);
      const face = hand ? "pinyon" : (w.back || title) ? "jost" : "abril";
      const font = '160px "' + face + '", serif';
      g.font = font;
      const m = g.measureText(label), l = m.actualBoundingBoxLeft || 0, r = m.actualBoundingBoxRight || m.width;
      const top = m.actualBoundingBoxAscent || 106, bottom = m.actualBoundingBoxDescent || 0;
      const gap = j && words[j - 1].space !== false ? 35 : 0;
      return { w, label, font, hand, l, top, bottom, gap, width: Math.max(1, l + r) };
    });
    g.restore();
    const sum = bits.reduce((s, b) => s + b.width + b.gap, 0);
    const count = title ? words.length : Math.min(bits.length, 4, Math.max(1, Math.round(Math.sqrt(sum * box.h / (box.w * 154)))));
    const list = [];
    let left = sum;
    for (let i = 0; i < bits.length;) {
      const slots = count - list.length, want = left / slots, row = [];
      let width = 0, top = 0, bottom = 0;
      while (i <= bits.length - slots) {
        const b = bits[i], n = b.width + (row.length ? b.gap : 0);
        if (row.length && slots > 1 && width + n * 0.5 > want) break;
        width += n; top = Math.max(top, b.top); bottom = Math.max(bottom, b.bottom);
        row.push(b); i++;
      }
      left -= width + row[0].gap;
      list.push({ width, top, h: Math.max(100, top + bottom), row });
    }
    const cell = box.h / list.length;
    return list.map(({ width, top, h, row }, i) => {
      const hand = row[0].hand;
      const share = title ? (i ? 0.19 : 0.73) * box.h : cell * (hand ? 0.96 : 0.84);
      const limit = box.w * (title && i ? 0.41 : 1);
      const sy = Math.min(share / h, (hand ? 1.07 : 1.34) * limit / width);
      const sx = Math.min(limit / width, sy * (hand ? 1.13 : 1.24));
      let x = -sx * width * 0.5;
      for (const [k, b] of row.entries()) {
        x += k ? sx * b.gap : 0; b.x = x + b.l * sx; x += sx * b.width;
      }
      const y = title ? box.h * (i ? 0.385 : -0.126) : cell * (i + 0.5 - list.length / 2);
      return { row, sy, sx, y: y + (top - h * 0.5) * sy };
    });
  }
  function letters(g, layout, box, t, cool, angle, fare) {
    g.save(); g.translate(box.x, box.y); g.rotate(angle);
    g.textBaseline = "alphabetic"; g.textAlign = "left"; g.lineJoin = "round";
    for (const { row, sx, sy, y } of layout) {
      for (const b of row) {
        const age = t - b.w.start;
        if (age < 0) continue;
        const arrive = 1 - ease(age / Math.min(0.26, Math.max(0.045, b.w.end - b.w.start) * 0.54));
        g.save(); g.translate(b.x, y + sy * 7 * arrive); g.scale(sx, sy);
        g.font = b.font;
        if (fare) {
          g.fillStyle = t < b.w.end ? wine : cobalt;
          g.fillText(b.label, 0, 0); g.restore(); continue;
        }
        g.lineWidth = b.hand ? 5 : 6; g.strokeStyle = black;
        g.strokeText(b.label, -3, 5); g.fillStyle = cool ? pool : rouge; g.fillText(b.label, -3, 5);
        if (fare) {
          g.fillStyle = t < b.w.end ? wine : cobalt;
          g.fillText(b.label, 0, 0); g.restore(); continue;
        }
        g.lineWidth = b.hand ? 2 : 3.5; g.strokeText(b.label, 0, 0);
        g.fillStyle = b.w.back ? ice : b.hand ? paper : t < b.w.end ? (cool ? ice : blush) : paper;
        if (b.hand) { g.strokeStyle = paper; g.lineWidth = 1.35; g.strokeText(b.label, 0, 0); }
        g.fillText(b.label, 0, 0); g.restore();
      }
    }
    g.restore();
  }

  function scene({ W, H }, words, { shot: s }) {
    const wide = W / H > 1.12, name = s.scene === "name", outro = s.scene === "leaving", title = s.scene === "titles" && !words.length;
    const flip = !name && !outro && !title && ["dance", "card", "facade", "whisper"].includes(s.scene);
    const signed = name || title || s.scene === "sheet" || s.scene === "lenses";
    const side = wide ? Math.min(W * 0.56, H * 1.04) : Math.min(W * 1.02, H * 0.68);
    const centerX = wide ? W * (flip ? 0.277 : 0.723) : W / 2;
    const centerY = wide ? H / 2 : H * (flip ? 0.672 : 0.306);
    const box = wide ? { x: W * (flip ? 0.736 : 0.264), y: H * 0.501, w: W * (signed ? 0.465 : 0.441), h: H * 0.64 }
      : { x: W * 0.5, y: H * (flip ? 0.205 : signed ? 0.713 : 0.758), w: W * (signed ? 0.892 : 0.848), h: H * (signed ? 0.37 : 0.333) };
    const fare = s.scene === "train", typeBox = fare ? { ...box, w: box.w * 0.91, h: Math.min(box.h, box.w * 0.72) * 0.86 } : box;
    const tilt = fare ? -0.073 : signed ? -0.075 : (s.index % 2 ? 0.028 : -0.013);
    const cool = s.index % 2 === 0, length = Math.max(0.01, s.until - s.from);
    function art(g, t) {
      const u = s.departure == null ? clamp((t - s.from) / length) : clamp((t - s.departure) / Math.max(0.01, s.stop - s.departure));
      g.save(); g.globalCompositeOperation = "source-over";
      rect(g, black, -W, -H, 3 * W, 3 * H);
      halo(g, centerX, centerY, side * 0.92, cool ? "#203f9baa" : "#b91064aa");
      g.save();
      const push = side / 1000 * (1 + 0.046 * u);
      g.translate(centerX, centerY); g.scale(push, push); g.translate(-500, -500);
      studio(g, s, t, u);
      g.restore();
      const a = wide ? (flip ? 0.381 : 0.619) : flip ? 0.565 : 0.451;
      const b = wide ? (flip ? 0.696 : 0.304) : flip ? 0.282 : 0.687;
      const shade = wide ? blend(g, W * a, 0, W * (b - a), 0, "#09071300", black) : blend(g, 0, H * a, 0, H * (b - a), "#09071300", black);
      rect(g, shade, 0, 0, W, H);
      if (fare) ticket(g, box, tilt, t);
      grain(g, W, H); g.restore();
    }
    const lead = title ? [{ text: s.title, start: s.from, end: s.until }, { text: s.artist, start: s.from + Math.min(0.59, length * 0.35), end: s.until }] : words;
    const last = Math.max(s.from, ...words.map((w) => w.end));
    const finAt = Math.max(last + 0.88, s.from + length * 0.73);
    const credit = outro && s.final && s.until - last > 2.45;
    let rows, fin;
    function lyrics(g, t) {
      const end = credit && t >= finAt;
      if (end) fin ??= compose(g, [{ text: "FIN", start: finAt, end: s.until }], box, false, true);
      else rows ??= compose(g, lead, typeBox, title, signed);
      letters(g, end ? fin : rows, box, t, cool, end ? -0.09 : tilt, fare);
    }
    const paint = (g, t) => { art(g, t); lyrics(g, t); };
    return Object.assign(paint, { art, lyrics });
  }
  // Combine overlapping voices before making cuts. A cut may lead a word
  // only in the available silence. Never move a word to rescue a transition.
  function script({ lines, duration, title = "Louise", artist = "TV Girl" }) {
    const cues = [];
    for (const l of lines) {
      if (!l.words?.length) continue;
      const start = Math.min(...l.words.map((w) => w.start)), end = Math.max(...l.words.map((w) => w.end));
      const prev = cues.at(-1), label = l.label || l.text || l.words.map(text).join(" ");
      if (prev && (start <= prev.start || start < prev.end - 1e-6)) {
        prev.words.push(...l.words); prev.end = Math.max(end, prev.end);
        if (!prev.label.includes(label)) prev.label += " / " + label;
        prev.chorus ||= l.chorus;
      } else cues.push({ start, end, label, lead: l.words.length, words: l.words.slice(), chorus: l.chorus });
    }
    if (!cues.length) return [];
    const end = Math.max(duration || 0, cues.at(-1).end), shots = [];
    const add = (from, scene, fields) => shots.push({ from, scene, index: shots.length, way: 0, words: [], wipe: "cut", label: "", ...fields });
    const talk = cues.slice(0, 4).findIndex((l, i) => cues[i + 1]?.start - l.end > 5);
    const lastHook = cues.map((l) => !!l.chorus).lastIndexOf(true);
    const remaining = cues.length - 1 - lastHook;
    // Leave room for complete verses when the file only recognises one hook.
    const exit = lastHook < 0 || !remaining ? cues.length : Math.max(lastHook + 1, cues.length - 3);
    const objects = ["rose", "nails", "braid", "wayfarer", "palm", "heel"];
    const ordinary = ["cameo", "card", "pair", "cameo"];
    let take = 0, plain = 0, obj = 0, hasTitle = false, departure;
    for (const [i, l] of cues.entries()) {
      const before = cues[i - 1], min = before?.end || 0;
      const from = Math.max(l.start - 0.13, min);
      if (from - min > 5 && !hasTitle && i < exit) {
        add(before ? min + 0.21 : 0, "titles", { title, artist, label: title + " / " + artist });
        hasTitle = true;
      }
      const said = l.words.map(text).join(" "), label = l.label;
      let name, thing;
      if (i >= exit) {
        name = "leaving";
        departure ??= Math.min(from, Math.max(min, l.start - 1.4));
      } else if (i <= talk && !hasTitle) name = "leader";
      else if (/^\W*louise\b/i.test(said) && l.lead <= 4) name = ["name", "sheet", "lenses"][take++ % 3];
      else if (/\bdance\b/i.test(label)) name = "dance";
      else if (/\b(phone|whisper\w*|answer|whatever|even if)\b/i.test(label)) name = "whisper";
      else if (/\b(bed|beside)\b/i.test(label)) name = "bed";
      else if (/\bcountry\b/i.test(label)) name = "train";
      else if (/\brose\b/i.test(label)) { name = "cameo"; thing = "rose"; }
      else if (/\bcurtain\b/i.test(label)) name = "card";
      else if (/\battention\b/i.test(label)) name = "lenses";
      else if (/\b(apartment|streets?|rent)\b/i.test(label)) name = "facade";
      else if (/\bfrance\b/i.test(label)) name = "tricolour";
      else if (/\b(dead|puppy|hell)\b/i.test(label)) name = "heart";
      else {
        name = ordinary[plain++ % ordinary.length];
        if (name !== "card") thing = objects[obj++ % objects.length];
      }
      add(shots.length ? (name === "leaving" && i === exit ? departure : from) : 0, name, {
        label, words: l.words, chorus: l.chorus, thing, take, departure,
        breaks: /\b(dead|hell)\b/i.test(label), stop: end, final: i === cues.length - 1,
      });
    }
    if (exit === cues.length && end - cues.at(-1).end > 3.2) {
      add(cues.at(-1).end + 0.24, "leaving", { take, stop: end, final: true });
    }
    shots.forEach((s, i) => { s.until = shots[i + 1]?.from ?? end; });
    return shots;
  }
  // With no timed text, the player's title and artist fill the exposures.
  function stage(shots, end) {
    const order = ["titles", "name", "cameo", "whisper", "card", "dance", "sheet", "bed", "train", "lenses", "heart", "pair"];
    for (const [i, s] of shots.entries()) {
      const final = i === shots.length - 1;
      Object.assign(s, { scene: final && i ? "leaving" : order[i % order.length], index: i, take: Math.ceil(i / 4),
        thing: i % 2 ? "wayfarer" : "rose", wipe: "cut", title: "Louise", artist: "TV Girl",
        until: shots[i + 1]?.from ?? end, final, stop: end });
    }
  }

  return {
    id: "louise", name: "Louise",
    match: (title, artists) => /^louise$/i.test(title) && artists.some((a) => /^tv girl$/i.test(a.trim())),
    casts: [{ loud: ["abril"], voice: "jost", odd: "pinyon" }],
    hits: ["drift"], knock: 0, shout: 0, gusto: 0, grit: 0, life: 0, ways: [0], wipes: ["cut"],
    only: { cameo: 1 }, titles: ["cameo"], rest: "cameo",
    photos: ["braid", "backlit", "wayfarer", "heel", "rose", "phone", "nails", "palm", "sheets"],
    inks: [{ ground: black, hero: paper, a: pink, b: pool, mode: "source-over" }],
    scenes: { leader: scene, titles: scene, card: scene, cameo: scene, pair: scene, name: scene, sheet: scene, lenses: scene,
      whisper: scene, bed: scene, facade: scene, train: scene, tricolour: scene, heart: scene, dance: scene, leaving: scene },
    script, stage,
  };
});
