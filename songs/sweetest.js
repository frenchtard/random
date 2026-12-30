// Sweetest Pie • Megan Thee Stallion & Dua Lipa
// A pastry counter after midnight. Everything, right down to the cherries, is made on the canvas.
// Cuts follow the listener's timing. No wall clock, fixed track length or network assets.
Show.tailor((kit) => {
  "use strict";
  const { TAU, dice, lag } = kit;
  const { sin, cos, exp, max, min, PI } = Math;
  const sat = x => min(1, max(0, x));
  const ease = x => 1 - (1 - sat(x)) ** 3;
  const bump = x => x >= 0 ? exp(-7 * x) * cos(15 * x) : 0;
  const cream = "#fff2c9", milk = "#fff7e6", ink = "#25041b";
  const small = word => globalThis.Sense?.isSmall?.(word.text) ?? /^(a|an|the|of|to|in|on|at|and|or|for|is|it|I)$/i.test(word.text);
  const inks = [
    ["#390418", cream, "#ff9fad"], ["#ffb3cb", "#540627", "#8d2145"],
    ["#180416", "#fff4ec", "#ff8db3"], ["#a30950", cream, "#ffbddd"],
    ["#21062f", "#fff9e7", "#fb9ddf"], ["#740825", cream, "#ffb5ab"],
  ].map(([ground, hero, a]) => ({ ground, hero, a, b: hero, mode: "source-over" }));

  function stops(grad, pairs) {
    for (let i = 0; i < pairs.length; i += 2) grad.addColorStop(pairs[i], pairs[i + 1]);
    return grad;
  }
  const fade = (g, x, y, X, Y, ...pairs) => stops(g.createLinearGradient(x, y, X, Y), pairs);
  const glow = (g, x, y, r, ...pairs) => stops(g.createRadialGradient(x, y, 0, x, y, r), pairs);
  function circle(g, x, y, r, fill) {
    g.beginPath(); g.arc(x, y, r, 0, TAU);
    g.fillStyle = fill; g.fill();
  }
  function star(g, x, y, r, colour = milk, angle = 0) {
    g.save(); g.translate(x, y); g.rotate(angle); g.scale(r, r);
    g.beginPath(); g.moveTo(0, -1.32);
    g.bezierCurveTo(0.09, -0.22, 0.13, -0.12, 0.94, 0);
    g.bezierCurveTo(0.13, 0.12, 0.09, 0.22, 0, 1.32);
    g.bezierCurveTo(-0.09, 0.22, -0.13, 0.12, -0.94, 0);
    g.bezierCurveTo(-0.13, -0.12, -0.09, -0.22, 0, -1.32);
    g.fillStyle = colour; g.fill(); g.restore();
  }

  // Two maraschinos. The twinned stalks share an anchor, but their weights swing separately.
  function cherries(g, x, y, w, t, hit = 0) {
    const stop = (grad, ...pairs) => {
      for (let i = 0; i < pairs.length; i += 2) grad.addColorStop(pairs[i], pairs[i + 1]);
      return grad;
    };
    const linear = (a, b, c, d, ...pairs) => stop(g.createLinearGradient(a, b, c, d), ...pairs);
    const pool = (cx, cy, r, ...pairs) => stop(g.createRadialGradient(cx, cy, 0, cx, cy, r), ...pairs);
    const ellipse = (cx, cy, a, b, tilt, ink) => {
      g.beginPath(); g.ellipse(cx, cy, a, b, tilt, 0, Math.PI * 2); g.fillStyle = ink; g.fill();
    };
    const fire = (cx, cy, r, intensity) => {
      g.save(); g.translate(cx, cy); g.scale(r, r); g.rotate(-0.15);
      ellipse(0, 0, 1, 1, 0, pool(0, 0, 1, 0, '#fffde8', 0.13, '#ffdcc8c0', 0.45, '#ff7a9735', 1, '#ffa59100'));
      g.beginPath(); g.moveTo(0, -1.05);
      g.bezierCurveTo(0.055, -0.10, 0.045, -0.075, 0.84, 0);
      g.bezierCurveTo(0.045, 0.075, 0.055, 0.10, 0, 1.05);
      g.bezierCurveTo(-0.055, 0.10, -0.045, 0.075, -0.84, 0);
      g.bezierCurveTo(-0.045, -0.075, -0.055, -0.10, 0, -1.05);
      g.fillStyle = intensity ? '#fffdf0' : '#ffeccf'; g.fill(); g.restore();
    };

    g.save();
    g.translate(x, y); g.scale(w / 1000, w / 1000);
    g.translate(72, -431); g.rotate(0.032 * Math.sin(t * 1.85) - 0.023 * hit); g.translate(-72, 431);
    const fruit = (front) => {
      const sway = Math.sin(t * 2.45 + (front ? 0.4 : 2.9));
      const cx = (front ? -212 : 216) + sway * 5 + hit * (front ? -6 : 6);
      const cy = (front ? 233 : 130) - sway * 2 - hit * (front ? 9 : 6);
      const size = (front ? 2.67 : 2.51) * (1 + hit * 0.021);
      const angle = (front ? 0.185 : -0.174) + sway * 0.012;
      g.save(); g.translate(cx, cy); g.rotate(angle); g.scale(size, size);
      // A pair of lobes pinched together at the pit.
      g.beginPath(); g.moveTo(-2, -81);
      g.bezierCurveTo(-36, -94, -66, -90, -87, -57);
      g.bezierCurveTo(-111, -18, -101, 34, -71, 66);
      g.bezierCurveTo(-44, 94, -6, 105, 25, 95);
      g.bezierCurveTo(73, 82, 102, 36, 100, -11);
      g.bezierCurveTo(98, -59, 68, -96, 29, -88);
      g.bezierCurveTo(18, -86, 10, -82, -2, -81); g.closePath();
      g.fillStyle = pool(-49, -42, 155, 0, '#ff9a85', 0.20, '#ff3334', 0.40, '#fc001e',
        0.62, '#c30029', 0.78, '#690320', 0.89, '#320319', 0.97, '#820030', 1, '#df2559');
      g.fill(); g.lineWidth = 1.15;
      g.strokeStyle = linear(-75, -93, 52, 97, 0, '#ffd9a8', 0.30, '#ff435e', 0.65, '#760523', 1, '#ff90cc'); g.stroke();
      g.clip();
      const wash = ink => { g.fillStyle = ink; g.fillRect(-112, -98, 224, 206); };
      // Light passes through the lower half. A dark inner ring and a thin pink edge keep the fruit glassy.
      wash(pool(-18, 75, 96, 0, '#ff5a37fa', 0.22, '#ff190dc9', 0.48, '#ff073882', 1, '#d4003800'));
      wash(pool(-2, -3, 104, 0, '#50001a00', 0.72, '#49001b00', 0.91, '#4800176b', 0.97, '#f7003d63', 1, '#ffc7b1d6'));
      wash(pool(40, -26, 91, 0, '#51001475', 0.6, '#6d051b25', 1, '#7b001400'));
      if (!front) wash(pool(-143, 5, 147, 0, '#22071dff', 0.6, '#230017ef', 1, '#47001800'));
      g.beginPath(); g.moveTo(56, -81);
      g.bezierCurveTo(108, -52, 97, 33, 54, 72);
      g.bezierCurveTo(81, 44, 81, -28, 62, -45);
      g.bezierCurveTo(56, -52, 72, -50, 56, -81);
      g.fillStyle = linear(83, -84, 89, 72, 0, '#fff6e8ed', 0.27, '#ffb9d1c9', 0.53, '#ff5c8d08', 0.90, '#ff1b95aa', 1, '#ffd3cdb3'); g.fill();
      g.beginPath(); g.moveTo(-92, 23); g.bezierCurveTo(-68, 87, 2, 112, 59, 68);
      g.bezierCurveTo(19, 91, -51, 96, -92, 23);
      g.fillStyle = linear(-81, 36, 43, 82, 0, '#ffae8a55', 0.52, '#ff408c77', 0.76, '#ffb69bd4', 1, '#ff556333'); g.fill();
      // The window and the small point lights reflected in the glaze.
      const drift = Math.sin(t * 1.7 + (front ? 0 : 0.7)) * 2.4;
      g.save(); g.translate(drift, 0);
      wash(pool(-62, -51, 47, 0, '#ffe2c6e8', 0.44, '#ff967b85', 1, '#ff534000'));
      g.beginPath(); g.moveTo(-82, -33);
      g.bezierCurveTo(-75, -62, -41, -80, -26, -69);
      g.bezierCurveTo(-19, -64, -35, -61, -51, -50);
      g.bezierCurveTo(-68, -38, -79, -19, -82, -33);
      g.fillStyle = linear(-63, -73, -55, -34, 0, '#fffdf6de', 0.38, '#fffce7', 0.75, '#fff2d6c9', 1, '#fff9e854'); g.fill();
      ellipse(-84, -19, 4.5, 9.2, 0.35, '#ffe7bdae');
      ellipse(-39, -40, 4, 2.25, -0.42, '#fff7b9b3');
      ellipse(46, -66, 15, 5, 0.41, '#ffb5af90');
      ellipse(56, -62, 5.3, 2.6, 0.62, '#fff5e3b2');
      g.restore();
      // Recess in the top, with the stalk sunk below its near lip.
      ellipse(1, -70, 32, 13, -0.055, linear(0, -83, 0, -57, 0, '#9a02178a', 0.53, '#43000f', 1, '#f504278a'));
      ellipse(2, -70, 12, 4.8, -0.09, '#3c0014');
      g.beginPath(); g.moveTo(-21, -64); g.quadraticCurveTo(3, -54, 26, -67); g.quadraticCurveTo(8, -50, -21, -64);
      g.fillStyle = '#ff957d9e'; g.fill();
      g.restore();

      const sx = cx + size * Math.sin(angle) * 70, sy = cy - size * Math.cos(angle) * 70;
      const stalk = (d, thickness, ink) => {
        g.beginPath(); g.moveTo(sx + d, sy);
        if (front) g.bezierCurveTo(sx - 8 + d, sy - 202, 111 + d, -280, 72 + d, -435);
        else g.bezierCurveTo(sx + 31 + d, sy - 137, 12 + d, -321, 72 + d, -435);
        g.lineWidth = thickness; g.strokeStyle = ink; g.stroke();
      };
      g.lineCap = 'round';
      stalk(0, 17, '#550b22');
      stalk(0, 14, linear(0, -435, 0, sy, 0, '#fdce6e', 0.29, '#b9582c', 0.62, '#f04232', 1, '#830429'));
      stalk(-3.3, 4.2, linear(0, -435, 0, sy, 0, '#fff5c3', 0.47, '#fb9e6d', 0.68, '#ffdf90', 1, '#ed5655'));
      const flash = (0.5 + 0.5 * Math.sin(t * 3.2 + (front ? 0 : 3.8))) ** 5;
      g.save(); g.translate(cx, cy); g.rotate(angle); g.scale(size, size);
      fire(-63 + drift, -55, 10 + 16 * flash + 13 * hit, 1);
      if (!front) fire(89, 18, 5 + 13 * (1 - flash), 0);
      g.restore();
    };
    fruit(false); fruit(true);
    // Gold cap where the stalks cross.
    g.save(); g.translate(72, -430); g.rotate(0.27);
    g.beginPath(); g.moveTo(-13, 4); g.lineTo(-16, -48); g.quadraticCurveTo(0, -58, 15, -48);
    g.lineTo(12, 4); g.quadraticCurveTo(0, 13, -13, 4);
    g.fillStyle = linear(-16, 0, 15, 0, 0, '#6e2432', 0.17, '#e58a47', 0.35, '#fff7ca', 0.55, '#fbb455', 0.80, '#88341c', 1, '#ffd592'); g.fill();
    ellipse(0, -48, 15, 4.5, 0, '#fff1ac');
    fire(-12, -38, 17 + 27 * (0.5 + 0.5 * Math.sin(t * 4)) ** 4 + hit * 12, 1);
    g.restore(); g.restore();
  }
  // Bake just one full-resolution pie. The opening, tin under the slice and highlights stay live.
  let bakedPie;
  function pastry(g, x, y, w, t, opened = 0) {
    const turn = Math.PI * 2, tilt = -Math.PI / 6, half = Math.PI * 0.125;
    const stop = (grad, ...pairs) => {
      for (let i = 0; i < pairs.length; i += 2) grad.addColorStop(pairs[i], pairs[i + 1]);
      return grad;
    };
    const bake = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1024;
      const b = canvas.getContext('2d');
      b.translate(512, 512);
      let seed = 9842;
      const roll = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      const line = (x0, y0, x1, y1, ...p) => stop(b.createLinearGradient(x0, y0, x1, y1), ...p);
      const radial = (cx, cy, r, ...p) => stop(b.createRadialGradient(cx, cy, 0, cx, cy, r), ...p);
      const oval = (cx, cy, rx, ry, angle, ink) => {
        b.beginPath(); b.ellipse(cx, cy, rx, ry, angle, 0, turn); b.fillStyle = ink; b.fill();
      };
      const disk = (r, ink) => oval(0, 0, r, r, 0, ink);
      const circle = r => { b.beginPath(); b.arc(0, 0, r, 0, turn); b.clip(); };
      const grit = (x0, y0, extent, h, count) => {
        for (let i = 0; i < count; i++) {
          const cx = x0 + roll() * extent, cy = y0 + roll() * h, r = 0.4 + roll() ** 3 * 3.6;
          b.fillStyle = roll() > 0.54 ? '#fffadd87' : '#70200443'; b.fillRect(cx, cy, r * 1.4, r);
          if (r > 2.4) { b.fillStyle = '#fff3cfc6'; b.fillRect(cx - 0.5, cy - 1.2, r, r * 0.6); }
        }
      };
      // Fluted silver with a rolled edge.
      const chrome = line(-420, -270, 420, 270, 0, '#64517a', 0.08, '#fff0f8', 0.17, '#987185', 0.29, '#ffedf1',
        0.34, '#fff9e6', 0.4, '#a791a1', 0.5, '#47354d', 0.58, '#fff2f8', 0.69, '#87779b', 0.86, '#fffcea', 1, '#5e3649');
      disk(508, '#3c1429'); disk(506, chrome); disk(499, '#663d4d');
      for (let i = 0; i < 96; i++) {
        b.save(); b.rotate(i * turn / 96);
        b.beginPath(); b.moveTo(-14.6, -444); b.lineTo(-16.1, -497);
        b.quadraticCurveTo(0, -503, 16.1, -497); b.lineTo(14.6, -444);
        b.fillStyle = line(-16, 0, 16, 0, 0, '#412936', 0.2, '#c2b9c9', 0.34, '#fff7de', 0.5, '#b6b0bd', 0.81, '#645274', 1, '#2e1832');
        b.fill(); b.restore();
      }
      disk(499, radial(0, 0, 499, 0, '#170515', 0.90, '#200720ea', 0.96, '#49132b55', 1, '#ffbbd012'));
      // Jam, whole cherries and little bubbles between them.
      disk(419, '#76101d');
      b.save(); circle(407);
      b.fillStyle = radial(-130, -120, 565, 0, '#ff3426', 0.38, '#eb071e', 0.71, '#ba001e', 1, '#780821');
      b.fillRect(-410, -410, 820, 820);
      for (let row = -6; row <= 6; row++) for (let col = -6; col <= 6; col++) {
        const a = col * 68 + (row % 2) * 34 + roll() * 18, d = row * 61 + roll() * 18;
        if (a * a + d * d > 435 * 435) continue;
        const r = 27 + roll() * 19;
        b.save(); b.translate(a, d); b.rotate(roll() * 0.8 - 0.4); b.scale(r, r * (0.8 + 0.25 * roll()));
        oval(0, 0.14, 1.17, 1.08, 0, radial(0, 0, 1.16, 0, '#460313', 0.76, '#570015ba', 1, '#62000f00'));
        oval(0, 0, 1, 0.98, 0, radial(-0.38, -0.5, 1.64, 0, '#ff8463', 0.21, '#ff181d', 0.56, roll() > 0.5 ? '#ce001a' : '#a00023', 0.81, '#730014', 0.93, '#ff1721', 1, '#a90418'));
        oval(-0.48, -0.55, 0.30, 0.10, -0.74, '#ffc993b5');
        oval(-0.56, -0.49, 0.116, 0.063, -0.7, '#fff9e5e8');
        oval(-0.16, -0.63, 0.066, 0.052, 0, '#ffe4cdba');
        oval(0.69, 0.33, 0.15, 0.04, -1.02, '#ff6a64cd');
        b.restore();
      }
      for (let i = 0; i < 425; i++) {
        const a = roll() * 810 - 405, d = roll() * 810 - 405, r = 1 + roll() ** 4 * 10;
        oval(a, d, r, r * 0.94, 0, '#6d001a5f'); oval(a - 0.4 * r, d - 0.5 * r, r * 0.35, r * 0.17, -0.64, '#ffe7bba3');
      }
      // Alternating pastry strips. At each crossing, only the upper strip casts a contact shadow.
      b.rotate(-Math.PI / 4);
      const pitch = 119, k = 6;
      const strip = (i, phase) => {
        b.save(); b.translate((i - 2.5) * pitch, 0);
        const edge = (v, s) => s * (31 + Math.sin(0.038 * v + i * 6.2 + s) * 1.6 + Math.sin(0.17 * v + i * 2) * 0.8);
        b.fillStyle = line(-44, 0, 47, 0, 0, '#48041000', 0.21, '#50060f90', 0.80, '#400008d8', 1, '#55000a00');
        b.fillRect(-44, -419, 91, 838);
        b.beginPath(); b.moveTo(edge(-422, -1), -422);
        for (let d = -422; d < 428; d += 6) b.lineTo(edge(d, -1), d);
        for (let d = 428; d >= -422; d -= 6) b.lineTo(edge(d, 1), d);
        b.closePath();
        b.fillStyle = line(-33, 0, 33, 0, 0, '#8a2e0d', 0.06, '#ec7d25', 0.14, '#ffe199', 0.31, '#ffcb70', 0.68, '#f9a43c', 0.85, '#de6522', 0.96, '#99360d', 1, '#6e1d09');
        b.fill(); b.clip();
        for (let n = -1; n <= k; n++) {
          const d = (n - 2.5) * pitch, raised = ((i + n) & 1) === phase;
          b.fillStyle = raised ?
            line(0, d - 58, 0, d + 58, 0, '#98370b99', 0.18, '#e78f1c00', 0.45, '#fff0b0b3', 0.76, '#f5ae2900', 1, '#b32b087c') :
            line(0, d - 61, 0, d + 61, 0, '#ffc85a00', 0.28, '#a42709ac', 0.74, '#791e09c7', 1, '#feb44d00');
          b.fillRect(-36, d - 59.5, 72, 119);
          for (let j = 0; j < 5; j++) {
            const rx = roll() * 55 - 26, ry = d + roll() * 88 - 44;
            oval(rx, ry, 4 + roll() * 10, roll() * 4 + 0.6, roll() - 0.5, '#b54b0a32');
          }
        }
        grit(-32, -405, 64, 810, 145); b.restore();
      };
      for (let i = 0; i < k; i++) strip(i, 0);
      b.rotate(Math.PI / 2);
      for (let i = 0; i < k; i++) strip(i, 0);
      b.rotate(-Math.PI / 2);
      for (let i = 0; i < k; i++) {
        b.save(); b.beginPath();
        for (let j = i % 2; j < k; j += 2) b.rect((i - 2.5) * pitch - 48, (j - 2.5) * pitch - 47, 97, 94);
        b.clip(); strip(i, 0); b.restore();
      }
      b.restore();
      disk(403, radial(0, 0, 402, 0, '#72190000', 0.84, '#ab200500', 0.94, '#9c22066b', 1, '#5d0e08b9'));
      // Crimped crust. Small asymmetries keep the folds from reading as a metal cog.
      const folds = 32;
      for (let pass = 0; pass <= 1; pass++) for (let i = 0; i < folds; i++) {
        b.save(); b.rotate(i * turn / folds); b.translate(0, -429 + Math.sin(i * 5.3) * 2.9);
        if (!pass) {
          oval(0, 5, 65, 57, -0.33, '#42172681');
          oval(0, 1, 60, 53, -0.33, '#9a3311');
        } else {
          b.rotate(-0.27);
          const crust = radial(-10, -18, 74, 0, '#fff0aa', 0.27, '#ffcc66', 0.57, '#ee8326', 0.77, '#c85315', 0.96, '#9d2a0d', 1, '#5a150e');
          oval(0, 0, 58, 49, 0, crust);
          b.beginPath(); b.ellipse(0, 0, 57, 48, 0, 0, turn); b.clip();
          b.fillStyle = line(-42, 0, 40, 0, 0, '#7b1d0acf', 0.18, '#a8440e63', 0.59, '#ffd77600', 0.8, '#ffe59447', 1, '#96320d13');
          b.fillRect(-58, -51, 116, 102);
          for (let n = -1; n < 2; n++) {
            b.beginPath(); b.moveTo(-21 + n * 11, -42); b.quadraticCurveTo(-16 + n * 10, -25, -5 + n * 8, -16);
            b.strokeStyle = '#99341444'; b.lineWidth = 3.5; b.stroke();
          }
          grit(-56, -47, 112, 94, 52);
        }
        b.restore();
      }
      return canvas;
    };

    if (!bakedPie) bakedPie = bake();
    const u = Math.max(0, Math.min(1, opened)), k = u * u * (3 - 2 * u);
    g.save(); g.translate(x, y); g.scale(w / 1024, w / 1024);
    const piece = (r, rest = false) => {
      g.beginPath(); g.moveTo(0, 0);
      g.arc(0, 0, r, tilt - half, tilt + half, rest); g.closePath();
    };
    if (k < 0.001) g.drawImage(bakedPie, -512, -512);
    else {
      // The shiny tray below the removed slice.
      piece(504);
      g.fillStyle = stop(g.createLinearGradient(149, -401, 347, -48), 0, '#2e1024', 0.15, '#604454', 0.23, '#948098', 0.4, '#e2c7ca', 0.65, '#986d85', 0.86, '#623748', 1, '#2a1019');
      g.fill();
      for (let d = 0; d < 12; d++) {
        const a = tilt + 0.36 * Math.sin(d * 96.1), r = 64 + 34 * d;
        g.beginPath(); g.ellipse(r * Math.cos(a), r * Math.sin(a), 10 - (d % 5), 3 + d % 4, a, 0, turn);
        g.fillStyle = d % 3 ? '#96001ace' : '#ffae4d'; g.fill();
      }
      g.save(); piece(532, true); g.clip(); g.drawImage(bakedPie, -512, -512); g.restore();
      g.save();
      g.strokeStyle = stop(g.createLinearGradient(300, -404, 502, -63), 0, '#a08aa8', 0.23, '#ffeeed', 0.44, '#6d5168', 0.83, '#fff9e8', 1, '#4e3a58');
      g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 501, tilt - half - 0.01, tilt + half + 0.01); g.stroke(); g.restore();
      g.save(); g.translate(144 * k, -98 * k); g.rotate(0.088 * k);
      g.translate(0, 29 * k); piece(480); g.fillStyle = '#3d081e87'; g.fill();
      g.translate(0, -9 * k); piece(473); g.fillStyle = '#b74f18'; g.fill();
      g.translate(0, -8 * k); piece(461); g.fillStyle = '#9b001b'; g.fill();
      g.translate(0, -12 * k); piece(473); g.clip(); g.drawImage(bakedPie, -512, -512); g.restore();
    }
    const glint = (cx, cy, r) => {
      g.save(); g.translate(cx, cy); g.scale(r, r); g.rotate(0.27);
      g.fillStyle = stop(g.createRadialGradient(0, 0, 0, 0, 0, 1), 0, '#fff8d4', 0.4, '#fff8d464', 1, '#ffd33000');
      g.beginPath(); g.arc(0, 0, 1, 0, turn); g.fill();
      g.beginPath(); g.moveTo(0, -1.32);
      g.quadraticCurveTo(0.07, -0.07, 0.93, 0); g.quadraticCurveTo(0.07, 0.07, 0, 1.32);
      g.quadraticCurveTo(-0.07, 0.07, -0.93, 0); g.quadraticCurveTo(-0.07, -0.07, 0, -1.32);
      g.fillStyle = '#fffce7'; g.fill(); g.restore();
    };
    glint(-361, -347, 10 + 46 * (0.5 + 0.5 * Math.sin(t * 3.2)) ** 4);
    glint(271, 426, 8 + 38 * (0.5 - 0.5 * Math.sin(t * 3.2)) ** 4);
    g.restore();
  }
  // Background paintings use the same local time as the lettering. The two
  // swinging flags and the sugar spiral run straight through consecutive cuts.
  function backdrop(g, W, H, core, edge, x = 0.5, y = 0.45) {
    g.fillStyle = glow(g, W*x, H*y, Math.hypot(W, H)*0.63, 0, core, 1, edge);
    g.fillRect(0, 0, W, H);
  }

  function dust(g, W, H, t, count, colour, offset = 0) {
    const m = min(W,H), roll = dice(1234 + offset);
    for (let i = 0; i < count; i++) {
      const px = roll(), py = roll(), h = 0.52 + 0.48 * sin(i * 35 + t * (1.3 + roll()));
      const r = (0.008 + 0.03 * roll() ** 3) * m;
      if (px > 0.18 && px < 0.82 && py > 0.24 && py < 0.76) continue;
      const x = px * W + m * 0.019 * sin(t * 0.4 + i), y = py * H + m * 0.034 * cos(t * 0.67 + i);
      if (i % 3 === 0) star(g, x, y, r * (0.16 + h), colour, 0.18 * sin(i + t));
      else circle(g, x, y, r * (0.06 + 0.16 * h), colour);
    }
  }

  function swirl(g, W, H, t, arms, curve, fill) {
    const R = Math.hypot(W, H) * 0.57, angle = TAU / arms;
    g.save(); g.translate(W/2, H/2); g.rotate(t);
    g.beginPath();
    for (let i = 0; i < arms; i++) {
      const a = i * angle;
      g.moveTo(0, 0);
      for (let j = 0; j <= 1; j++) {
        const b = a + angle * j * 0.5, h = b + curve;
        const x = R * cos(h), y = R * sin(h);
        if (!j) g.bezierCurveTo(R*0.49*cos(b), R*0.49*sin(b), R*0.7*cos(h-curve*0.35), R*0.7*sin(h-curve*0.35), x, y);
        else { g.lineTo(x,y); g.bezierCurveTo(R*0.7*cos(h-curve*0.35), R*0.7*sin(h-curve*0.35), R*0.49*cos(b), R*0.49*sin(b), 0, 0); }
      }
    }
    g.fillStyle = fill; g.fill(); g.restore();
  }

  // A scalloped top edge with a film of syrup, drawn last in the soft shots.
  function glaze(g, W, H, t, pulse) {
    g.save();
    const m = min(W,H), n = Math.round(7*W/m), d = W/n;
    const drops = [];
    for (let i = -1; i <= n; i++) {
      const x = d * (i+0.5), high = H * 0.025, deep = high + m * (0.037 + 0.07 * (0.5 + 0.5 * sin(i * 17 + 0.85*t)) ** 2 + pulse * 0.012);
      drops.push({x, high, deep});
    }
    g.beginPath(); g.moveTo(-d, -2*H); g.lineTo(-d,drops[0].high);
    for (const {x, high:y, deep:z} of drops) {
      g.bezierCurveTo(x-d*0.06,y, x-d*0.3,z, x,z);
      g.bezierCurveTo(x+d*0.31,z, x+d*0.08,y, x+d*0.5,y);
    }
    g.lineTo(W+d,-2*H); g.closePath();
    g.lineWidth = m*0.017; g.strokeStyle = "#58032d"; g.stroke();
    g.lineWidth = m*0.008; g.strokeStyle = "#fff5c3"; g.stroke();
    g.fillStyle = fade(g,0,0,0,H*0.02+m*0.11, 0,"#a60730",0.48,"#ff164f",1,"#81001f"); g.fill();
    g.strokeStyle = "#ffb7bb"; g.lineWidth = m*0.006; g.lineCap = "round";
    for (const {x,deep:z} of drops) {
      g.beginPath(); g.moveTo(x-0.096*d,z-0.15*d);
      g.quadraticCurveTo(x-0.087*d,z-0.076*d,x-0.04*d,z-0.072*d); g.stroke();
    }
    g.restore();
  }

  function chequers(g, W, H, t, flip, hot) {
    const m = min(W,H), d = m*(hot ? 0.045 : 0.052), period = d*2, sweep = (t*m*0.21)%period;
    g.save();
    if (flip) { g.translate(W,H); g.rotate(PI); }
    const y = x => 0.042*H + m*0.026*sin(5*x/W - t*1.65) - 0.091*H*(x/W - 0.5);
    function band(lo,hi,colour) {
      g.beginPath();
      for (let i = -1; i <= 42; i++) { const x = i * W/40; g.lineTo(x, y(x)+lo); }
      for (let i = 42; i >= -1; i--) { const x = i * W/40; g.lineTo(x, y(x)+hi); }
      g.closePath(); g.fillStyle=colour; g.fill();
    }
    band(-H, 2.26*d, hot ? "#c40736" : "#360421");
    band(2.42*d,2.50*d,hot ? "#fa5784" : cream);
    band(-0.04*d,2.04*d,"#26061f");
    g.fillStyle = hot ? "#ffdbdd" : "#ffeab4";
    g.beginPath();
    for (let x = sweep-4*d; x < W+2*d; x += period) {
      for (let k=0;k<2;k++) {
        const a=x+k*d-d*0.25*k, b=a+d, v=k*d, shift=-d*0.25;
        g.moveTo(a,y(a)+v); g.lineTo(b,y(b)+v);
        g.lineTo(b+shift,y(b+shift)+v+d); g.lineTo(a+shift,y(a+shift)+v+d); g.closePath();
      }
    }
    g.fill(); g.restore();
  }

  // The highlights travel around the ribbon even when a note is held.
  function satin(g, W, H, t, side) {
    const m = min(W,H);
    g.save(); g.translate(W/2,H/2); if (side<0) g.rotate(PI);
    g.rotate(-0.28);
    for (let k=0;k<6;k++) {
      const z=0.07*k, A=0.65*W+k*m*0.018, B=H*(0.39+z*0.62);
      const a=t*0.57+k*0.4, x=m*sin(a)*0.25;
      g.beginPath(); g.moveTo(-A, -B);
      g.bezierCurveTo(-A*0.5, -B+m*0.46, x, -B-m*0.5, A, -B+m*0.19);
      g.strokeStyle = fade(g,x-A,0,x+A,0, 0,"#681466",0.23,"#fc5fc6",0.27,"#fff8c4",0.37,"#db48af",0.49,"#671252",0.57,"#440f48",0.7,"#ff7ac4",0.73,"#ffd6f4",0.78,"#fc59ae",0.95,"#4b1649");
      g.lineWidth = m*(k===2 ? 0.045 : k===4 ? 0.012 : 0.004); g.stroke();
    }
    g.restore();
  }

  function heart(g, x, y, size, angle, light) {
    g.save(); g.translate(x,y); g.rotate(angle); g.scale(size,size);
    g.beginPath(); g.moveTo(0,0.87);
    g.bezierCurveTo(-0.23,0.62,-1.03,0.22,-1.0,-0.36);
    g.bezierCurveTo(-0.97,-0.98,-0.23,-1.03,0,-0.55);
    g.bezierCurveTo(0.32,-1.09,1,-0.93,1,-0.35);
    g.bezierCurveTo(1,0.14,0.35,0.58,0,0.87);
    g.closePath(); g.lineJoin="round";
    g.strokeStyle="#74042f"; g.lineWidth=0.16; g.stroke();
    g.strokeStyle=light?"#fff0c8":"#ff8fb2"; g.lineWidth=0.09; g.stroke();
    g.fillStyle=fade(g,0,-1,0,0.95,0,light?"#fff2e1":"#ff7faa",0.4,light?"#ffb6cd":"#fa084f",1,light?"#ff68b1":"#92052e"); g.fill();
    g.beginPath(); g.ellipse(-0.58,-0.53,0.22,0.105,-0.68,0,TAU); g.fillStyle="#fff6e1"; g.fill(); g.restore();
  }

  function confetti(g,W,H,t,kick,round) {
    const m=min(W,H), n=10+round*4;
    for (let i=0;i<n;i++) {
      const f=(t*0.121+i*0.618)%1, a=i*11.8+0.39*t, s=0.82+0.21*sin(i*1.15+t*2)+0.12*kick;
      const r=(0.036 + (i % 4) * 0.017)*m*s;
      const x = W*(0.5+0.46*cos(a)), y=H*(0.5+0.452*sin(a));
      heart(g,x,y,r,0.68*sin(a*2+f*TAU),i%3!==0);
    }
  }
  // Set a word once in a 100 px em. Hit the ink bounds, including the overhang
  // on the script S. A reveal clips one shaped word, so the joins survive.
  let ruler, segmenter;
  function set(text, face, word) {
    ruler ??= document.createElement("canvas").getContext("2d");
    const font = '100px "' + face + '", "any100", sans-serif';
    ruler.font = font;
    const m = ruler.measureText(text);
    const left = m.actualBoundingBoxLeft || 0, right = m.actualBoundingBoxRight || m.width;
    const up = m.actualBoundingBoxAscent || 70, down = m.actualBoundingBoxDescent || 0;
    const w = max(1, left + right), h = max(15, up + down);
    const stops = [];
    if (word && (word.over > 0.075 || word.run) && !kit.RTL?.test(text)) {
      if (typeof Intl !== "undefined" && Intl.Segmenter) segmenter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" });
      const chars = segmenter ? Array.from(segmenter.segment(text), q => q.segment) : Array.from(text);
      let head = "";
      for (let k=0; k<chars.length; k++) {
        head += chars[k];
        const at = min(lag(word,k), max(0,word.end-word.start-0.022));
        stops.push({ at, x: k === chars.length-1 ? w+11 : left+ruler.measureText(head).width });
      }
    }
    return { text, font, w, h, left, up, stops };
  }

  // Local colour stops are tied to the face rather than to the screen.
  function lettering(g, type, x, y, w, h, finish, time, delta, slant = 0) {
    if (!(w>0 && h>0)) return;
    const {font, text, left, up, stops} = type;
    g.save(); g.translate(x, y); g.transform(1,0,slant,1,0,0);
    g.scale(w/type.w, h/type.h); g.translate(-type.w/2,-type.h/2);
    g.font=font; g.lineJoin="round"; g.lineCap="round"; g.textAlign="left"; g.textBaseline="alphabetic";
    const fill = (colour, dx=0, dy=0) => {g.fillStyle=colour; g.fillText(text,left+dx,up+dy);};
    const edge = (colour, thick, dx=0, dy=0) => {g.strokeStyle=colour; g.lineWidth=thick; g.strokeText(text,left+dx,up+dy);};
    const front = (...pairs) => fade(g,0,0,0,type.h,...pairs);
    const bright = finish === "jam" || finish === "gum";
    const future = delta < -0.10;
    if (future || (stops.length && delta < stops[stops.length-1].at + 0.05)) {
      g.save(); g.globalAlpha *= bright ? 0.52 : 0.40;
      edge(bright ? cream : ink, 4);
      fill(bright ? "#ae083f" : "#ffd8eb"); g.restore();
      if (future) { g.restore(); return; }
      let at = -10;
      for (const stop of stops) {
        if (delta < stop.at - 0.085) break;
        at += (stop.x-at)*ease((delta-stop.at+0.085)/0.10);
      }
      g.beginPath(); g.rect(-15,-18,max(0,at+15),type.h+44); g.clip();
    }
    const bar = 0.42+0.045*sin(time*2.7);
    if (finish === "chrome") {
      edge("#270523", 8, 3, 5); edge("#ed144d", 5, 2, 4);
      edge("#300e27",4); edge("#ffefdb",2);
      fill(front(0,"#ffffff",0.14,"#eeaecc",0.28,"#af5888",bar,"#fffafa",bar+0.025,"#5c0b35",0.59,"#de487e",0.78,"#ffcacf",0.89,"#fffce7",1,"#d98bb5"));
    } else if (finish === "jam") {
      edge("#5c0027",13,2,6); edge("#d70c42",10,1,4);
      edge(cream,10); edge("#8c0526",3);
      fill(front(0,"#fff4d8",0.12,"#ff8b89",0.23,"#ff3a59",bar,"#ff214b",bar+0.035,"#ed0b36",0.88,"#a50022",1,"#fc4565"));
    } else if (finish === "neon") {
      edge("#360a41",6,1,3); edge("#ff45b1",2.4);
      fill(front(0,"#fff6f6",0.39,"#ffdfed",0.86,"#ff94d8",1,"#fffcd6"));
    } else if (finish === "gum") {
      edge("#410d35",11,1.8,6); edge("#bf0953",8,1,4); edge("#4e0532",6);
      fill(front(0,"#fff6ed",0.53,"#ffdbeb",0.88,"#ffadcd",1,"#ffecbf"));
    } else if (finish === "silk") {
      edge("#28072f",3,1,2);
      fill(front(0,"#fffef3",0.5,"#ffede8",1,"#fdbbd7"));
    } else {
      edge("#48031d",9,2,5); edge("#c00a3c",7,1,3); edge("#6b021d",4);
      fill(front(0,"#fffdf3",0.67,cream,1,"#ffbb7d"));
    }
    g.restore();
  }

  // Partition a card into rows. Keep a strong word on its own if it fits.
  function layout(words, shot, scene, box) {
    const { w:W, h:H }=box, hero=shot.hero, tight=scene==="slice", soft=scene==="ribbon";
    const bill = words.map((word,i) => {
      const main=i===hero, s=word.sung ?? word.text;
      const title=scene==="bite" && /sweetest/i.test(word.text);
      const face = title ? "yellowtail" : tight ? "anton" : soft ? (main ? "yellowtail" : "bodoni") :
        scene==="coupe" ? (main ? "shrikhand" : "bagel") : scene==="bite" && main ? "bagel" : "shrikhand";
      const text = face==="yellowtail" ? s.replace(/^([a-z])/,c=>c.toUpperCase()) : tight || (scene==="bite" && main) ? s.toUpperCase() : s;
      const type = set(text,face,word);
      const finish = tight ? main ? "cream" : "chrome" : soft ? main ? "neon" : "silk" :
        scene==="coupe" ? "jam" : scene==="sugar" ? main ? "cream" : "gum" : main ? "jam" : "cream";
      const weak = !main && small(word);
      const size = weak ? 0.78 : 1;
      return {word, main, type, finish, width:size*type.w/75, height:size*type.h/75, title, weak};
    });
    const n=bill.length;
    let best=null;
    // At most nine words on a card, so fit all possible breaks. Score on
    // real ink dimensions, not letter counts. No measuring during playback.
    for (let mask=0; mask<(1<<max(0,n-1)); mask++) {
      let row=null, rows=[], sum=0, penalty=0;
      for (let j=0;j<n;j++) {
        const a=bill[j];
        if (!row || (mask & (1<<(j-1)))) {
          row={items:[], width:0, height:0, main:false, title:false}; rows.push(row);
        }
        row.items.push(a);
        row.width+=a.width+(row.items.length>1 ? 0.34 : 0);
        row.height=max(row.height,a.height);
        row.main ||= a.main;
        row.title ||= a.title;
      }
      for (const r of rows) {
        const count=r.items.length;
        const maxH = H * (r.main ? 0.78 : r.title ? 0.56 : 0.46);
        const ratio=(r.main || r.title ? 0.98 : 0.91)*W/r.width;
        r.size=min(maxH/r.height,ratio*(tight ? 1.26 : 1.04));
        if (r.main && count>1) penalty+=scene==="bite"?0.35:0.065;
        if (r.title && (count>1 || r.main)) penalty+=0.18;
        if (r.items.every(a => a.weak) && n > 1) penalty+=count===1 ? 0.55 : 0.21;
        if (count===1 && r.width<1.9 && !r.main) penalty+=0.16;
        if (count>3) penalty+=0.06*(count-3);
        sum+=r.size*(r.height+0.23);
      }
      const fit=min(1,H/sum);
      let score=-penalty;
      for (const r of rows) {
        const h = r.size*fit, wide=min(W*0.99,h*r.width*(tight ? 1.45 : 1.18));
        r.em=h; r.w=wide; r.h=h*r.height;
        score += (wide*r.h/(W*H))*(r.main ? 1.43 : 1) + min(0.13,h/H)*0.45*r.items.length;
        if (h < 0.072*H) score-=0.09;
      }
      if (!best || score>best.score) best={score,rows,sum:sum*fit};
    }
    let y=box.y-best.sum/2;
    for (const [k,r] of best.rows.entries()) {
      const span=r.em*(0.23+r.height), scale=r.w/r.width;
      const offset=shot.side*(k%2 ? -1 : 1)*min(W*0.042,(W-r.w)*0.18);
      let x=box.x-r.w/2+offset;
      for (const a of r.items) {
        a.x=x+scale*a.width/2; a.w=scale*a.width;
        a.y=y+span/2+0.24*(r.h-a.height*r.em); a.h=a.height*r.em;
        a.row=k;
        x+=scale*(a.width+0.34);
      }
      y+=span;
    }
    return bill;
  }

  function showWords(g, bill, shot, scene, box, t, u, kick) {
    const hard=scene==="slice", silk=scene==="ribbon", side=shot.side;
    const tilt=hard ? -0.065 : silk ? -0.081 : scene==="bite" ? -0.105 : 0.044*side;
    g.save(); g.translate(box.x,box.y);
    g.rotate(tilt+0.013*sin(t*2.2));
    const zoom=0.985 + 0.028*u + 0.012*kick;
    g.scale(zoom,zoom); g.translate(-box.x,-box.y);
    for (const a of bill) {
      const d=t-a.word.start, length=max(0.03,a.word.end-a.word.start);
      const spring=bump(d), early=1-ease((d+0.108)/0.108);
      const sustain=sin(PI*sat(d/length))*sat((length-0.26)/0.55);
      const dir=(a.row%2 ? -1 : 1)*side;
      const shift=hard ? dir*early*0.075*box.w : 0;
      const y=a.y+(hard ? 0 : (0.10*early-0.043*spring-0.04*sustain)*a.h);
      const w=a.w*(1+(hard ? 0.031 : 0.045)*spring-0.075*early);
      const h=a.h*(1+0.072*spring-0.09*early+(silk ? 0.125 : 0.08)*sustain);
      lettering(g,a.type,a.x+shift,y,w,h,a.finish,t,d,hard ? -0.15 : 0);
      if (a.main && d>=0 && d<0.7) {
        const r=min(a.w*0.18,box.w*0.082)*sin(PI*sat(d/0.7));
        star(g,a.x+w*0.35,y-h*0.47,r,milk,d*0.64);
      }
    }
    g.restore();
  }
  // Light bulbs around the shop sign. They brighten in sequence, never all at once.
  function bulbs(g,W,H,t) {
    const m=min(W,H), pad=0.034*m, r=m*0.095;
    const edge=(x,y,n,angle) => {
      g.save(); g.translate(x,y); g.rotate(angle);
      const count=Math.ceil(n/(0.061*m));
      for (let i=0;i<count;i++) {
        const a=i*n/count, hot=(0.5+0.5*cos(i*0.67-3*t))**3;
        if (hot>0.17) circle(g,a,0,m*0.027,glow(g,a,0,m*0.027,0,"#ffb96cde",1,"#ff7b4100"));
        circle(g,a,0,m*(0.0035+hot*0.0033),hot>0.35 ? "#ffffdf" : "#ffca94");
      }
      g.restore();
    };
    g.save();
    g.beginPath();
    g.moveTo(pad+r,pad); g.arcTo(W-pad,pad,W-pad,H-pad,r); g.arcTo(W-pad,H-pad,pad,H-pad,r);
    g.arcTo(pad,H-pad,pad,pad,r); g.arcTo(pad,pad,W-pad,pad,r); g.closePath();
    g.strokeStyle="#39011c"; g.lineWidth=m*0.025; g.stroke();
    g.strokeStyle="#e19079"; g.lineWidth=m*0.002; g.stroke();
    edge(pad+r,pad,W-2*(pad+r),0); edge(W-pad-r,H-pad,W-2*(pad+r),PI);
    edge(W-pad,pad+r,H-2*(pad+r),PI/2); edge(pad,H-pad-r,H-2*(pad+r),-PI/2);
    g.restore();
  }

  function marquee({W,H}, words, {shot}) {
    const m=min(W,H), wide=W/H>1.18, sign=set("Sweetest","yellowtail"), big=set("PIE","bagel");
    const artist=set("MEGAN THEE STALLION   ×   DUA LIPA","anton");
    const width=wide ? min(W*0.50,H*1.14) : W*0.80, cx=W*(wide?0.34:0.5);
    const cy=wide ? H*0.405 : H*0.583, d=min(width*0.325,H*(wide?0.25:0.158));
    const fruit=wide ? min(W*0.385,H*0.815) : min(W*0.705,H*0.48);
    return (g,t,age)=>{
      const soft=0.5+0.5*sin(t*1.84), ending=shot.kind==="outro";
      backdrop(g,W,H,"#e7133c","#210514",0.51,0.42);
      swirl(g,W,H,0.035*t,24,0.26,"#ff5b651d");
      dust(g,W,H,t,78,"#ffcca9");
      bulbs(g,W,H,t);
      const scale=1+0.018*soft+0.18*(1-ease(age/0.8));
      cherries(g,wide?0.742*W:0.5*W,wide?0.474*H:H*0.32-0.045*fruit,fruit*scale,t,soft*0.12);
      g.save(); g.translate(cx,cy); g.rotate(-0.109+0.013*sin(t*1.9));
      const fly=0.88+0.12*ease(age/0.45), bang=bump(age-0.34);
      lettering(g,big,width*0.016,d*0.734,width*0.61*(1+0.04*bang),d*1.02*(1+0.08*bang),"jam",t,1,-0.05);
      lettering(g,sign,0,-0.15*d,width*fly,d*fly,"cream",t,1);
      star(g,-width*0.36,0.89*d,m*(0.029+soft*0.017));
      star(g,width*0.34,0.53*d,m*(0.052-soft*0.019));
      g.restore();
      const aw=min(width*0.84,0.92*m), ay=wide ? 0.851*H : min(H*0.885,cy+d*1.78);
      lettering(g,artist,cx,ay,aw,aw*artist.h/artist.w,"silk",t,1);
      if (ending) {
        const a=sat((t-shot.until+0.74)/0.74);
        g.fillStyle="#1d0015"; g.globalAlpha=a*a;
        g.fillRect(0,0,W,H); g.globalAlpha=1;
      }
    };
  }

  function serving(W,H,scene,side,n) {
    const wide=W>1.24*H, tall=H>1.32*W;
    if (scene==="bite") return wide ?
      {x:W*0.31,y:H*0.51,w:W*0.49,h:H*0.73} :
      {x:W*0.50,y:H*0.681,w:W*0.79,h:H*(n>3 ? 0.495 : 0.428)};
    if (scene==="coupe") return wide ?
      {x:W*(0.5+side*0.147),y:H*0.535,w:W*0.565,h:H*0.62} :
      {x:W*0.50,y:H*(tall ? 0.64 : 0.615),w:W*0.805,h:H*(tall ? 0.53 : 0.51)};
    return {x:W*0.50,y:H*0.50,w:W*(scene==="slice"?0.81:0.80),h:H*(scene==="slice" ? 0.62 : tall ? 0.69 : 0.685)};
  }

  function serve(scene) {
    return ({W,H}, words, {shot,tempo})=>{
      const side=shot.side||1, round=shot.round||0, m=min(W,H), wide=W>1.24*H;
      const box=serving(W,H,scene,side,words.length), bill=layout(words,shot,scene,box);
      const span=max(0.10,shot.until-shot.from);
      return (g,t,age)=>{
        const u=sat(age/span), dt=t-shot.hit, beat=tempo ? tempo.beat(t) : 0;
        const swing=sin(TAU*beat), pulse=0.5+0.5*cos(TAU*beat);
        let kick=0;
        for (const w of words) if(t>=w.start) kick=max(kick,exp((w.start-t)*10));
        const hit=0.72*kick+0.28*pulse;
        if (scene==="coupe") {
          backdrop(g,W,H,"#fff0cc","#ff6f9d");
          swirl(g,W,H,0.12*t,11,0.98,"#fff5cd59");
          dust(g,W,H,t,52,milk);
          const size=wide? min(W*0.355,H*0.645) : min(W*0.64,H*0.422);
          cherries(g,wide ? W*(0.50-side*0.28) : W*0.5,wide ? H*0.50 : H*0.244,size*(1+0.047*hit),t,hit);
          glaze(g,W,H,t,hit);
        } else if (scene==="slice") {
          backdrop(g,W,H,"#a20c32","#100415",0.5,0.5);
          g.save(); g.translate(W*0.5,H*0.5); g.transform(1,-0.10,-0.18,1,0,0);
          for (let j=-4;j<=4;j++){
            const y=j*0.114*H;
            const x=W*(((t*0.64+j*3.771)%1+1)%1-0.5);
            g.fillStyle=fade(g,x-W*0.66,y,x+W*0.66,y,0,"#fa083100",0.49,"#ff052eb2",0.57,"#ff598847",1,"#fb041b00");
            g.fillRect(x-0.66*W,y-0.03*H,1.32*W,0.059*H);
            g.fillStyle="#ff83a56b"; g.fillRect(x-0.235*W,y+0.036*H,0.47*W,0.0021*m);
          }
          g.restore();
          chequers(g,W,H,t,false,true); chequers(g,W,H,t,true,true);
          for(let j=0;j<4;j++) star(g,W*(j%2?0.914:0.086),H*(j<2?0.27:0.73),m*(0.039+hit*0.018),cream,0.32);
        } else if (scene==="ribbon") {
          backdrop(g,W,H,"#781959","#140820",0.45+0.20*sin(0.95*t),0.52);
          satin(g,W,H,t,1); satin(g,W,H,t,-1);
          dust(g,W,H,t,108,"#ffd9fc");
          const a=-0.42+0.07*sin(t);
          g.save(); g.translate(W/2,H/2); g.rotate(a);
          for(let j=0;j<3;j++){
            g.beginPath(); g.ellipse(0,0,W*0.62,H*(0.195+0.016*j),0,0,TAU);
            g.strokeStyle=j?"#ff8bde40":"#ffbedb98"; g.lineWidth=m*0.0025; g.stroke();
          }
          const q=0.86*t;
          star(g,0.62*W*cos(q),0.195*H*sin(q),m*(0.056+0.013*swing));
          g.restore();
        } else if (scene==="sugar") {
          backdrop(g,W,H,"#ff589b","#b2044a");
          swirl(g,W,H,-t*0.10,16,0.08,"#ff94893d");
          confetti(g,W,H,t,kick,round); dust(g,W,H,t,63,"#ffe8b1",73);
        } else {
          const open=ease((dt+0.045)/min(0.46,max(0.16,(shot.until-shot.hit)*0.63)));
          backdrop(g,W,H,["#ff5362","#ec3a78","#fc9c4a"][round],["#59011d","#420532","#890125"][round],wide?0.71:0.50,wide?0.49:0.3);
          swirl(g,W,H,0.054*t,20,0.075+0.12*round,"#ffd59021");
          if (round === 1) confetti(g,W,H,t,kick,0);
          if (round === 2) bulbs(g,W,H,t);
          const size=wide ? min(W*0.401,H*0.79) : min(W*0.764,H*0.52);
          const x=W*(wide?0.722:0.466), y=H*(wide?0.51:0.30);
          const radius=size*(0.98+0.064*u+0.048*bump(dt));
          circle(g,x,y+size*0.033,radius*0.509,"#47012199");
          g.save(); g.translate(x,y); g.rotate(0.18*sin(0.65*t)-0.055*round);
          pastry(g,0,0,radius,t,open);
          g.restore();
          if (dt>=0) {
            for(let j=0;j<16+round*6;j++) {
              const f=sat(dt/(0.44+0.23*sin(j)**2)), a=TAU*j/(16+round*6), r=radius*(0.4+0.29*ease(f));
              if (f<1) star(g,x+cos(a)*r,y+sin(a)*r+0.052*m*f*f,m*0.039*sin(PI*f),milk,a+f);
            }
          }
          dust(g,W,H,t,54,"#ffdbb1",55);
        }
        showWords(g,bill,shot,scene,box,t,u,hit);
      };
    };
  }

  // Under Reduce Motion, typeset the entire original line. Only the ink
  // changes on the word boundaries. Never animate the per-letter mask.
  function still({W,H}, words) {
    const labels = words.map(w => set(w.sung ?? w.text, "shrikhand"));
    const widest = max(1, ...labels.map(a=>a.w)), gap = 32;
    const maxWidth = W*0.85, maxHeight=H*0.72;
    const wrap = size => {
      const rows=[];
      let row;
      for (const [i,a] of labels.entries()) {
        if (!row || (row.width+gap+a.w)*size>maxWidth) {
          row={items:[],width:0,up:0,down:0}; rows.push(row);
        }
        if (row.items.length) row.width+=gap;
        row.items.push({a,i,x:row.width}); row.width+=a.w;
        row.up=max(row.up,a.up); row.down=max(row.down,a.h-a.up);
      }
      const height=rows.reduce((n,r)=>n+r.up+r.down+19,0);
      return {rows,height};
    };
    let lo=0, hi=min(maxWidth/widest,H*0.003);
    for(let i=0;i<13;i++){
      const mid=(lo+hi)/2;
      if(wrap(mid).height*mid>maxHeight) hi=mid; else lo=mid;
    }
    const {rows,height}=wrap(lo);
    return (g,t)=>{
      g.save(); g.translate(W/2,H/2); g.scale(lo,lo);
      g.textBaseline="alphabetic"; g.textAlign="left";
      let y=-height/2;
      for(const row of rows){
        for(const {a,i,x} of row.items){
          g.font=a.font; g.fillStyle=t>=words[i].start ? cream : "#ff90b4";
          g.fillText(a.text,x+a.left-row.width/2,y+row.up+9);
        }
        y+=row.up+row.down+19;
      }
      g.restore();
    };
  }
  // Follow the recording's own lines and pauses, including edits and hand-timed versions.
  function script({ lines = [], duration, tall }) {
    const shots = [], tape = [], names = ["marquee", "coupe", "slice", "sugar", "ribbon", "bite"];
    const plain = (s) => String(s || "").toLowerCase().replace(/[^a-z]/g, "");
    for (const l of lines) for (const [j, w] of l.words.entries()) {
      tape.push({ w, l, name: plain(w.text), begins: !j, opens: !j && !!l.opens });
    }
    const N = tape.length, end = Math.max(0.01, duration || tape[N - 1]?.w.end || 1);
    // Leave room for strict cuts even if a damaged timing file overruns the track.
    const epsilon = Math.min(0.001, end / (2 * Math.max(1, N)));
    const title = (i) => tape[i]?.name === "sweetest" && tape[i + 1]?.name === "pie" && tape[i + 1].w.start - tape[i].w.end < 1.4;
    const pause = (i) => i && i < N ? tape[i].w.start - tape[i - 1].w.end : 0;

    // Find a set of readable cards across the whole verse. A short pickup can ride
    // with its neighbour. Never leave the two halves of the title on opposite cuts.
    const cost = Array(N + 1).fill(Infinity), cut = [], max = tall ? 8 : 9;
    cost[N] = 0;
    for (let i = N - 1; i >= 0; i--) {
      let count = 0, letters = 0, penalty = 0;
      for (let j = i + 1; j <= N && j - i <= max; j++) {
        const a = tape[j - 1], b = tape[j];
        if (j > i + 1 && (pause(j - 1) > 1.55 || (a.opens && !title(j - 2)))) break;
        // Avoid stealing the start of the next verse to fill out a short title card.
        if (j > i + 1 && a.begins) {
          if (count && !title(j - 2)) penalty += 3;
          if (!title(j - 2)) penalty += pause(j - 1) > 0.13 ? 1.65 : 0.43;
          if (a.l.chorus !== tape[j - 2].l.chorus && !title(j - 2)) penalty += 1.8;
        }
        count += Number(title(j - 1) || a.name === "sweetestpie");
        letters += (a.w.sung || a.w.text).length;
        if (title(j - 1)) continue;
        const span = (b ? Math.min(a.w.end + 0.6, b.w.start) : a.w.end) - tape[i].w.start;
        const breath = !b || b.begins || /[.!?,;:)”]$/.test(a.w.text) || pause(j) > 0.16;
        const short = Math.max(0, 0.92 - span), long = Math.max(0, span - 2.85);
        const crowd = Math.max(0, letters - (tall ? 28 : 35));
        const score = cost[j] + penalty + 1.2 + short * short * 13 + long * long * 0.6 + crowd * crowd * 0.015
          + (j - i - 5) ** 2 * 0.075 + (breath ? 0 : 1.2) + (count ? Math.max(0, j - i - 4) * 0.8 : 0)
          + (count > 1 ? 3 : 0) - (title(j) && breath ? 0.7 : 0);
        if (score < cost[i]) { cost[i] = score; cut[i] = j; }
      }
    }

    let round = 0, refrain = -1, step = 0, verse = 0, side = 1, hook = false, previous = "";
    const add = (from, scene, words, label, kind, hero, chorus, drop) => {
      const prev = shots[shots.length - 1];
      if (prev) prev.until = from;
      shots.push({ from, until: end, scene, way: names.indexOf(scene), words, label, kind, hero, hit: words[hero]?.start ?? from,
        side, round, chorus, drop, wipe: "cut" });
      side = -side;
    };
    const quiet = (from, kind) => add(from, "marquee", [], "", kind, -1, false, false);
    if (!N) { quiet(0, "intro"); return shots; }
    if (tape[0].w.start > 1.15 && tape[0].w.start < end) quiet(0, "intro");
    for (let i = 0; i < N;) {
      const j = cut[i], part = tape.slice(i, j), words = part.map((x) => x.w);
      const a = words[0].start, z = words[words.length - 1].end, before = tape[i - 1]?.w;
      const latest = end - (N - i) * epsilon;
      if (before && a - before.end > 3.2 && before.end + 0.72 > shots[shots.length - 1].from && a < latest) {
        quiet(before.end + 0.72, "break");
        hook = false;
      }
      const lead = before ? Math.max(0, Math.min(0.16, a - before.end + 0.035, (a - before.start) * 0.4)) : 0.16;
      const last = shots[shots.length - 1]?.from;
      const from = !shots.length ? 0 : Math.min(latest, Math.max(last + epsilon, a - lead));
      const pair = part.findIndex((x, k) => title(i + k)), single = part.findIndex((x) => x.name === "sweetestpie");
      const bite = pair >= 0 || single >= 0, opens = part.some((x) => x.opens);
      const chorus = bite || opens || part.some((x) => x.l.chorus);
      const drop = chorus && (opens || !hook);
      if (drop) { round = Math.min(2, ++refrain); step = 0; }
      const speed = words.length / Math.max(0.25, z - a);
      // The chorus circles the glass, then cracks the shell on the title.
      // Keep consecutive bars of rap in chrome, punctuated by short pink bursts.
      let scene;
      if (bite) scene = "bite";
      else if (chorus) scene = ["coupe", "ribbon", "sugar", "coupe", "sugar"][step % 5];
      else if (speed >= 3.8) scene = verse % 4 === 3 ? "sugar" : "slice";
      else if (speed < 2.6) scene = previous === "ribbon" ? "coupe" : "ribbon";
      else scene = ["ribbon", "slice", "sugar", "slice"][verse % 4];
      if (chorus) step++; else verse++;
      let hero = pair >= 0 ? pair + 1 : single;
      if (hero < 0) {
        let best = -Infinity;
        words.forEach((w, k) => {
          const weight = Math.min(1, w.end - w.start) + Math.min(8, w.text.length) * 0.065 + (w.rhyme != null ? 0.1 : 0) - (w.back ? 0.4 : 0) - (small(w) ? 0.52 : 0);
          if (weight >= best) { best = weight; hero = k; }
        });
      }
      const label = [...new Set(part.map((x) => x.l.label || x.l.text).filter(Boolean))].join(" ") || words.map((w) => w.text).join(" ");
      add(from, scene, words, label, chorus ? "hook" : "verse", hero, chorus, drop);
      previous = scene;
      hook = chorus;
      i = j;
    }
    const fade = tape[N - 1].w.end + 0.7;
    if (end - fade > 1.2 && fade > shots[shots.length - 1].from) quiet(fade, "outro");
    return shots;
  }

  return {
    id: "sweetest", name: "Sweetest Pie",
    match: (title, artists) => /^sweetest\s+pie$/i.test(title.trim()) && artists.some(a => /^(?:Megan Thee Stallion|Dua Lipa)$/i.test(a.trim())),
    casts: [{ loud: ["shrikhand", "anton"], voice: "bodoni", odd: "yellowtail" }], needs: ["bagel"],
    knock: 0, shout: 0, gusto: 0, grit: 0.32, hits: ["slam"], ways: [0], wipes: ["cut"],
    only: { marquee: 1 }, titles: ["marquee"], rest: "marquee", photos: [],
    inks, script, scenes: { marquee, still, coupe: serve("coupe"), slice: serve("slice"), sugar: serve("sugar"), ribbon: serve("ribbon"), bite: serve("bite") },
  };
});
