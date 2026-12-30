// Sweetest Pie • Megan Thee Stallion & Dua Lipa
// A pastry counter after midnight. Everything, right down to the cherries, is made on the canvas.
// Cuts follow the listener's timing. No wall clock, fixed track length or network assets.
// Nothing's on the screen before it's sung. Words land, shove each other about and act out what they mean.
Show.tailor((kit) => {
  "use strict";
  const { TAU, dice, lag, lerp } = kit;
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

  /* ---------- Lettering ---------- */

  // Words are set in a 100 px em and measured by their ink, overhangs included. Nothing is measured while it plays.
  let ruler, segmenter;
  const graphemes = (s) => (typeof Intl !== "undefined" && Intl.Segmenter ? Array.from((segmenter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })).segment(s), (q) => q.segment) : Array.from(s));
  const spoken = (w) => w.sung ?? w.text;
  // Brackets and commas are for reading, not for signs.
  const OPENING = /^[("“”«\[{]+/, bare = (s) => s.replace(OPENING, "").replace(/[,.;:)"“”»\]}…]+$/, "") || s;
  function set(text, face) {
    ruler ??= document.createElement("canvas").getContext("2d");
    const font = '100px "' + face + '", "any100", sans-serif';
    ruler.font = font;
    const m = ruler.measureText(text), left = m.actualBoundingBoxLeft || 0, right = m.actualBoundingBoxRight || m.width;
    const up = m.actualBoundingBoxAscent || 70, down = m.actualBoundingBoxDescent || 0, w = max(1, left + right), h = max(15, up + down);
    // A script's letters hold hands, so its words move in one piece.
    const chars = graphemes(text), joined = face === "yellowtail" || !!kit.RTL?.test(text), glyphs = [];
    let head = "", x = 0;
    for (const c of chars) { head += c; const to = ruler.measureText(head).width; glyphs.push({ s: c, x: left + x, mid: left + (x + to) / 2, to: left + to }); x = to; }
    const whole = [{ s: text, x: left, mid: w / 2, to: w }];
    return { text, face, font, w, h, left, up, joined, glyphs, whole, parts: joined ? whole : glyphs };
  }

  // The coats of paint for each finish, from the back to the front: [colour, how thick, right, down]. No thickness is a fill.
  function coats(finish, front, time) {
    const bar = 0.42 + 0.045 * sin(time * 2.7);
    if (finish === "chrome") return [["#270523", 8, 3, 5], ["#ed144d", 5, 2, 4], ["#300e27", 4], ["#ffefdb", 2],
      [front(0, "#ffffff", 0.14, "#eeaecc", 0.28, "#af5888", bar, "#fffafa", bar + 0.025, "#5c0b35", 0.59, "#de487e", 0.78, "#ffcacf", 0.89, "#fffce7", 1, "#d98bb5")]];
    if (finish === "jam") return [["#5c0027", 13, 2, 6], ["#d70c42", 10, 1, 4], [cream, 10], ["#8c0526", 3],
      [front(0, "#fff4d8", 0.12, "#ff8b89", 0.23, "#ff3a59", bar, "#ff214b", bar + 0.035, "#ed0b36", 0.88, "#a50022", 1, "#fc4565")]];
    if (finish === "neon") return [["#360a41", 6, 1, 3], ["#ff45b1", 2.4], [front(0, "#fff6f6", 0.39, "#ffdfed", 0.86, "#ff94d8", 1, "#fffcd6")]];
    if (finish === "gum") return [["#410d35", 11, 1.8, 6], ["#bf0953", 8, 1, 4], ["#4e0532", 6], [front(0, "#fff6ed", 0.53, "#ffdbeb", 0.88, "#ffadcd", 1, "#ffecbf")]];
    if (finish === "silk") return [["#28072f", 3, 1, 2], [front(0, "#fffef3", 0.5, "#ffede8", 1, "#fdbbd7")]];
    if (finish === "ice") return [["#1b2a55", 9, 2, 5], ["#3f8fd0", 6, 1, 3], ["#143060", 4], [front(0, "#ffffff", 0.3, "#d8f6ff", bar, "#8fd9f7", bar + 0.03, "#eafcff", 0.8, "#a9e4fb", 1, "#ffffff")]];
    return [["#48031d", 9, 2, 5], ["#c00a3c", 7, 1, 3], ["#6b021d", 4], [front(0, "#fffdf3", 0.67, cream, 1, "#ffbb7d")]];
  }

  // How a word comes in: `f` is 1 at take-off and 0 on contact. -> right, down (in word heights), turn, stretch across, stretch up
  const FLY = 0.13, ENTER = {
    slam: (f) => [0, 0, 0.1 * f, 1 + 2 * f, 1 + 2 * f], drop: (f) => [0, -2.6 * f, 0.14 * f, 1 - 0.2 * f, 1 + 0.9 * f], launch: (f) => [0, 2.6 * f, -0.12 * f, 1 - 0.2 * f, 1 + 0.9 * f],
    left: (f) => [-3.4 * f, 0, -0.05 * f, 1 + 0.9 * f, 1 - 0.2 * f], right: (f) => [3.4 * f, 0, 0.05 * f, 1 + 0.9 * f, 1 - 0.2 * f],
    spin: (f) => [0, 0, -2.6 * f, 1 - 0.8 * f, 1 - 0.8 * f], pop: (f) => [0, 0.2 * f, 0, 1 - 0.95 * f, 1 - 0.95 * f], squash: (f) => [0, 0.4 * f, 0, 1 + 1.6 * f, 1 - 0.92 * f], glide: (f) => [1.5 * f, 0.25 * f, 0.12 * f, 1, 1],
  };
  const SOFT = 0.3; // gliding takes longer
  const ACTS = globalThis.Moves?.ACTS || {}, WHOLE = globalThis.Moves?.WHOLE || new Set();
  const seedOf = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) % 99991; return h; };

  /** Get a word ready to be drawn. It's `pw` by `ph`, around `x`, `y`. */
  function piece(word, face, finish, up) {
    const said = bare(spoken(word)), text = up ? said.toUpperCase() : face === "yellowtail" ? said.replace(/^([a-z])/, (c) => c.toUpperCase()) : said, type = set(text, face), n = type.parts.length;
    const act = /^(bite|bites|bitin|biting|eat|eats|eatin)$/i.test(text) ? "bitten" : /^(slice|slices|cut|cuts|cuttin)$/i.test(text) ? "sliced" : /^(ice|cold|freeze)$/i.test(text) ? "cold" : word.act;
    if (act === "cold") finish = "ice";
    const dropped = graphemes((spoken(word).match(OPENING) || [""])[0]).length, slow = word.over > 0.075 || !!word.run, seed = seedOf(text);
    // When each letter turns up. The ones left off the front still count.
    const late = type.glyphs.map((_, k) => (slow ? min(lag(word, k + dropped), max(0, word.end - word.start - 0.022)) : 0));
    return { word, type, finish, act, move: ACTS[act], slow, late, all: late[late.length - 1] || 0, enter: "slam", turn: 0, x: 0, y: 0, w: type.w, h: type.h, held: word.end - word.start,
      luck: type.parts.map((_, k) => ((seed * (k + 3) * 7919) % 997) / 997), off: type.parts.map((p) => (p.mid - type.w / 2) / 100), n };
  }

  /** Draw a word as it is at `t`. `wave` lifts its letters along a ribbon. */
  function write(g, a, t, { x = a.x, y = a.y, turn = a.turn, zoom = 1, wave = 0, see = 1 } = {}) {
    const d = t - a.word.start, soft = a.enter === "glide", fly = soft ? SOFT : FLY, { type } = a;
    if (d <= -fly || see <= 0) return;
    const fx = ENTER[a.enter], far = (u) => { const p = 1 + u / fly; return soft ? (1 - p) ** 3 : 1 - p ** 2.2; };
    const kx = a.w / type.w, ky = a.h / type.h, coming = d < 0, joined = type.joined;
    const held = a.held > 0.45 ? sin(PI * sat(d / a.held)) * sat((a.held - 0.45) / 0.8) : 0;
    g.save(); g.translate(x, y); g.rotate(turn); g.scale(zoom, zoom);
    g.globalAlpha *= see * (soft ? sat(1 + d / fly) : 1);
    if (coming && (!a.slow || joined)) { const [dx, dy, r, sx, sy] = fx(far(d)); g.translate(dx * a.h, dy * a.h); g.rotate(r); g.scale(sx, sy); }
    else if (!a.slow || joined) { const e = 0.17 * exp(-d / 0.075) * cos(d * 29) * (soft ? 0.25 : 1); g.translate(0, 0.42 * a.h); g.scale(1 + e, 1 - e + 0.16 * held); g.translate(0, -0.42 * a.h); }
    if (a.act === "bitten" && d > 0.08) bitten(g, a, d);
    const halves = a.act === "sliced" && d > 0.1 ? [-1, 1] : [0];
    for (const half of halves) {
      g.save();
      if (half) { const go = ease((d - 0.1) / 0.16) * (1 + 0.12 * sin(d * 2.6)), W = a.w * 1.4, H = a.h * 1.6; g.translate(half * 0.05 * a.w * go, -half * 0.13 * a.h * go); g.rotate(half * 0.035 * go);
        g.beginPath(); g.moveTo(-W, 0.42 * H); g.lineTo(W, -0.42 * H); g.lineTo(W, half * 3 * H); g.lineTo(-W, half * 3 * H); g.closePath(); g.clip(); }
      g.scale(kx, ky); g.translate(-type.w / 2, -type.h / 2);
      g.font = type.font; g.lineJoin = "round"; g.lineCap = "round"; g.textAlign = "left"; g.textBaseline = "alphabetic";
      // The part of a script word that's been sung so far.
      if (joined && a.slow && d < a.all + 0.1) {
        let at = -12; type.glyphs.forEach((c, k) => { at += (c.to + 8 - at) * ease((d - a.late[k] + 0.07) / 0.12); });
        g.beginPath(); g.rect(-20, -40, max(0, at + 20), type.h + 100); g.clip();
      }
      const apart = !joined && (a.move || wave || (a.slow && d < a.all + 0.5)), parts = apart ? type.glyphs : type.whole, poses = [];
      parts.forEach((p, k) => {
        const u = apart && a.slow ? d - a.late[k] : d;
        if (u <= -fly) return;
        let dx = 0, dy = 0, r = 0, sx = 1, sy = 1, seen = 1;
        if (apart && a.slow) { if (u < 0) { const v = fx(far(u)); dx = v[0] * 0.35; dy = v[1] * 0.35; r = v[2] * 0.6; sx = v[3]; sy = v[4]; } else { const e = 0.2 * exp(-u / 0.085) * cos(u * 25); sx += e; sy -= e; } }
        if (a.move && u > 0) { const v = a.move(u, apart ? k : 0, parts.length, a.held, a.luck[k] ?? 0.5, apart ? a.off[k] : 0), much = WHOLE.has(a.move) ? 1 : 0.9; dx += v[0] * much; dy += v[1] * much; r += v[2] * much; sx *= v[3]; sy *= v[4]; seen = max(0.4, v[5]); }
        if (wave) { const q = (x + (p.mid - type.w / 2) * kx) / (wave * 9) - t * 2.6; dy += (sin(q) * wave) / (100 * ky); r += cos(q) * 0.11; }
        poses.push([p, dx * 100, dy * 100, r, sx, sy, seen]);
      });
      const paint = coats(a.finish, (...pairs) => fade(g, 0, 0, 0, type.h, ...pairs), t), base = type.up * 0.55, glass = g.globalAlpha;
      // One coat at a time over the whole word, or each letter's outline would cover the one before it.
      for (const [colour, thick, right = 0, down = 0] of paint) {
        if (thick) { g.strokeStyle = colour; g.lineWidth = thick; } else g.fillStyle = colour;
        for (const [p, dx, dy, r, sx, sy, seen] of poses) {
          const still = !dx && !dy && !r && sx === 1 && sy === 1;
          if (!still) { g.save(); g.translate(p.mid + dx, base + dy); g.rotate(r); g.scale(sx, sy); g.translate(-p.mid, -base); }
          g.globalAlpha = glass * seen;
          if (thick) g.strokeText(p.s, p.x + right, type.up + down); else g.fillText(p.s, p.x + right, type.up + down);
          if (!still) g.restore();
        }
      }
      g.restore();
    }
    g.restore();
  }

  // Three mouthfuls out of the top right, one after another, and the crumbs.
  function bitten(g, a, d) {
    const w = a.w, h = a.h, r = min(h * 0.3, w * 0.16);
    for (const [i, [bx, by, at]] of [[0.44, -0.46, 0.09], [0.25, -0.5, 0.3], [0.46, -0.08, 0.5]].entries()) {
      const u = d - at; if (u < 0) continue;
      for (let j = 0; j < 7; j++) { const v = u * (1 + (j % 3) * 0.3), q = (j * 2.4 + i) % 3 - 0.6; if (v < 0.7) { g.fillStyle = j % 2 ? "#f5ae3c" : "#ffe2a0"; g.fillRect(bx * w + q * r * v * 3, by * h - r * v * 2 + h * 3.4 * v * v, r * 0.2, r * 0.16); } }
      // The marks of teeth round the edge.
      g.beginPath(); g.rect(-w * 6, -h * 6, w * 12, h * 12); g.arc(bx * w, by * h, r * ease(u / 0.05), 0, TAU, true); g.clip();
      for (let j = 0; j < 5; j++) { const b = 1.5 + j * 0.55 + i * 0.2; g.beginPath(); g.rect(-w * 6, -h * 6, w * 12, h * 12); g.arc(bx * w + cos(b) * r * 0.9, by * h + sin(b) * r * 0.9, r * 0.3, 0, TAU, true); g.clip(); }
    }
  }

  /* ---------- The camera ---------- */

  // A push that starts gently, overshoots a little and settles.
  const swing = (u) => (u <= 0 ? 0 : 1 - exp(-12 * u) * (cos(13 * u) + (12 / 13) * sin(13 * u)));
  /** From one view to the next: { at, x, y, r, z }, each reached soon after its `at`. Any time can be asked for, in any order. */
  function camera(views) {
    return (t) => {
      let { x, y, r, z } = views[0], l = Math.log(z);
      for (let i = 1; i < views.length; i++) { const a = views[i - 1], b = views[i], p = swing(t - b.at + 0.09); if (!p) break; x += (b.x - a.x) * p; y += (b.y - a.y) * p; r += (b.r - a.r) * p; l += Math.log(b.z / a.z) * p; }
      return { x, y, r, z: exp(l) };
    };
  }
  function look(g, W, H, { x, y, r, z }) { g.translate(W / 2, H / 2); g.rotate(-r); g.scale(z, z); g.translate(-x, -y); }
  const kickAt = (words, t) => { let k = 0; for (const w of words) if (t >= w.start) k = max(k, exp((w.start - t) * 10)); return k; };

  /* ---------- Layouts ---------- */

  // Partition a card into rows. Keep a strong word on its own if it fits.
  function layout(words, shot, scene, box) {
    const { w: W, h: H } = box, hero = shot.hero, tight = scene === "slice", soft = scene === "silks";
    const bill = words.map((word, i) => {
      const main = i === hero, title = scene === "bite" && /sweetest/i.test(word.text);
      const face = title ? "yellowtail" : tight ? "anton" : soft ? (main ? "yellowtail" : "bodoni") : scene === "coupe" ? (main ? "shrikhand" : "bagel") : scene === "bite" && main ? "bagel" : "shrikhand";
      const finish = tight ? (main ? "cream" : "chrome") : soft ? (main ? "neon" : "silk") : scene === "coupe" ? "jam" : scene === "sugar" ? (main ? "cream" : "gum") : main ? "jam" : "cream";
      const a = piece(word, face, finish, tight || (scene === "bite" && main)), weak = !main && small(word), size = word.back && !main ? 0.62 : weak ? 0.72 : 1;
      return Object.assign(a, { main, title, weak, width: (size * a.type.w) / 75, height: (size * a.type.h) / 75 });
    });
    const n = bill.length;
    let best = null;
    // At most nine words on a card, so fit all possible breaks. Score on real ink dimensions, not letter counts.
    for (let mask = 0; mask < 1 << max(0, n - 1); mask++) {
      let row = null, rows = [], sum = 0, penalty = 0;
      for (let j = 0; j < n; j++) {
        const a = bill[j];
        if (!row || mask & (1 << (j - 1))) { row = { items: [], width: 0, height: 0, main: false, title: false }; rows.push(row); }
        row.items.push(a);
        row.width += a.width + (row.items.length > 1 ? 0.34 : 0);
        row.height = max(row.height, a.height);
        row.main ||= a.main;
        row.title ||= a.title;
      }
      for (const r of rows) {
        const count = r.items.length, maxH = H * (r.main ? 0.78 : r.title ? 0.56 : 0.46), ratio = ((r.main || r.title ? 0.98 : 0.91) * W) / r.width;
        r.size = min(maxH / r.height, ratio * (tight ? 1.26 : 1.04));
        if (r.main && count > 1) penalty += scene === "bite" ? 0.35 : 0.065;
        if (r.title && (count > 1 || r.main)) penalty += 0.18;
        if (r.items.every((a) => a.weak) && n > 1) penalty += count === 1 ? 0.55 : 0.21;
        if (count === 1 && r.width < 1.9 && !r.main) penalty += 0.16;
        if (count > 3) penalty += 0.06 * (count - 3);
        // The voices behind get a line of their own.
        if (r.items.some((a) => a.word.back) && r.items.some((a) => !a.word.back)) penalty += 0.3;
        sum += r.size * (r.height + 0.23);
      }
      const fit = min(1, H / sum);
      let score = -penalty;
      for (const r of rows) {
        const h = r.size * fit, wide = min(W * 0.99, h * r.width * (tight ? 1.45 : 1.18));
        r.em = h; r.w = wide; r.h = h * r.height;
        score += ((wide * r.h) / (W * H)) * (r.main ? 1.43 : 1) + min(0.13, h / H) * 0.45 * r.items.length;
        if (h < 0.072 * H) score -= 0.09;
      }
      if (!best || score > best.score) best = { score, rows, sum: sum * fit };
    }
    let y = box.y - best.sum / 2;
    for (const [k, r] of best.rows.entries()) {
      const span = r.em * (0.23 + r.height), scale = r.w / r.width, offset = shot.side * (k % 2 ? -1 : 1) * min(W * 0.042, (W - r.w) * 0.18);
      let x = box.x - r.w / 2 + offset;
      for (const a of r.items) {
        a.x = x + (scale * a.width) / 2; a.w = scale * a.width;
        a.y = y + span / 2 + 0.24 * (r.h - a.height * r.em); a.h = a.height * r.em;
        a.row = k;
        x += scale * (a.width + 0.34);
      }
      r.y = y + span / 2; r.span = span;
      y += span;
    }
    bill.rows = best.rows;
    return bill;
  }

  /** Words that share a view. The little ones ride along with the next that counts, and nobody gets less than `hold` seconds. */
  function bunches(words, hold = 0.42) {
    const list = [];
    let now = [];
    words.forEach((w, i) => {
      now.push(w);
      const next = words[i + 1];
      if (!next || now.length > 4 || (next.start - now[0].start >= hold && !small(w))) { list.push(now); now = []; }
    });
    const end = list.at(-1);
    if (list.length > 1 && (end.every(small) || end.at(-1).end - end[0].start < hold * 0.6) && end.length + list.at(-2).length < 7) list.at(-2).push(...list.pop());
    return list;
  }
  /** One of those set solid around 0, 0: every row runs the full width, up to `W` by `H`. */
  function strip(words, W, H, face, finish, tallest = 1.7) {
    const items = words.map((w) => { const strong = !small(w) || words.length === 1; return Object.assign(piece(w, face, w.back ? "gum" : strong ? finish : "cream", face === "anton"), { size: strong ? 1 : 0.62 }); });
    const n = items.length, gap = 26, lead = 1.16;
    let best = null;
    for (let mask = 0; mask < 1 << (n - 1); mask++) {
      const rows = [[]];
      items.forEach((a, i) => { if (i && mask & (1 << (i - 1))) rows.push([]); rows.at(-1).push(a); });
      const set = rows.map((r) => { const wide = r.reduce((m, a) => m + a.type.w * a.size, gap * (r.length - 1)), high = max(...r.map((a) => a.type.h * a.size)); return { r, high, k: min(W / wide, (H * 0.7) / high) }; });
      const natural = set.reduce((m, q) => m + q.high * q.k, 0) * lead, tall = min(tallest, max(1, H / natural)), fit = min(1, H / natural);
      const least = min(...set.map((q) => q.high * q.k)) * tall * fit, score = Math.sqrt(least) * natural * tall * fit * fit * (rows.some((r) => r.every((a) => small(a.word))) && rows.length > 1 ? 0.92 : 1);
      if (!best || score > best.score * 1.02) best = { score, set, tall, fit };
    }
    const { set, tall, fit } = best, total = set.reduce((m, q) => m + q.high * q.k, 0) * tall * fit * lead;
    let y = -total / 2, broad = 0;
    for (const { r, high, k: k0 } of set) {
      const k = k0 * fit, h = high * k * tall, wide = r.reduce((m, a) => m + a.type.w * a.size, gap * (r.length - 1)) * k; let x = -wide / 2;
      for (const a of r) { a.w = a.type.w * a.size * k; a.h = a.type.h * a.size * k * tall; a.x = x + a.w / 2; a.y = y + h * (lead - 1) * 0.5 + h - a.h / 2; x += a.w + gap * k; }
      y += h * lead; broad = max(broad, wide);
    }
    return { items, w: broad, h: total, at: words[0].start };
  }

  // Each landing shoves the words already there, and they rock back.
  function shoved(bill, i, t) {
    let dx = 0, dy = 0;
    const a = bill[i];
    for (let j = i + 1; j < bill.length; j++) {
      const b = bill[j], u = t - b.word.start;
      if (u <= 0) break;
      if (u > 0.8) continue;
      const far = Math.hypot(a.x - b.x, a.y - b.y) || 1, e = (0.11 * b.h * exp(-7 * u) * sin(17 * u)) / (1 + far / (b.h * 3));
      dx += ((a.x - b.x) / far) * e; dy += ((a.y - b.y) / far) * e * 1.6;
    }
    return [dx, dy];
  }

  /* ---------- Cuts ---------- */

  // The last picture goes out as the next comes in: shoved off the counter, cut in two, or served in wedges.
  const earlier = new WeakMap(), TAKES = { push: 0.17, slice: 0.24, wedge: 0.26 };
  let nested = false;
  function through(g, W, H, shot, t, age, paint) {
    const old = earlier.get(shot), long = TAKES[shot.cut], p = age / long;
    if (nested || !long || p >= 1 || !old || !old.paint) { paint(); return; }
    const last = () => { nested = true; g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); try { old.paint(g, t, max(0, t - old.from)); } finally { g.restore(); nested = false; } };
    const next = () => { g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); paint(); g.restore(); };
    const q = ease(p), dir = shot.side;
    if (shot.cut === "push") {
      const [dx, dy] = shot.across ? [W * dir, 0] : [0, H * dir];
      g.save(); g.translate(-dx * q, -dy * q); last(); g.restore();
      g.save(); g.translate(dx * (1 - q), dy * (1 - q)); next(); g.restore();
    } else if (shot.cut === "slice") {
      next();
      const go = p * p, lean = H * 0.14 * dir;
      for (const half of [-1, 1]) {
        g.save(); g.translate(half * W * 0.12 * go * dir, half * H * 0.75 * go); g.rotate(half * 0.22 * go * dir);
        g.beginPath(); g.moveTo(-W, H / 2 + lean * 3); g.lineTo(2 * W, H / 2 - lean * 3); g.lineTo(2 * W, half * 3 * H); g.lineTo(-W, half * 3 * H); g.closePath(); g.clip();
        last(); g.restore();
      }
      const flash = sat(p * 5) * (1 - sat((p - 0.25) * 3));
      if (flash) { g.save(); g.globalAlpha *= flash; g.strokeStyle = milk; g.lineWidth = min(W, H) * 0.02 * flash; g.beginPath(); g.moveTo(-W, H / 2 + lean * 3); g.lineTo(2 * W, H / 2 - lean * 3); g.stroke(); g.restore(); }
    } else {
      last();
      g.save(); g.beginPath();
      const R = Math.hypot(W, H), n = 8;
      for (let i = 0; i < n; i++) { const a = (i * TAU) / n + dir * q * 0.5; g.moveTo(W / 2, H / 2); g.arc(W / 2, H / 2, R, a, a + (TAU / n) * min(1, q * 1.02)); g.closePath(); }
      g.clip(); next(); g.restore();
    }
  }

  /* ---------- Scenery that answers the words ---------- */

  // The cherries hang from the top of the frame and swing, and every word gives them a knock.
  function hung(g, x, top, w, t, words, beat, side) {
    let a = 0.2 * sin(PI * beat);
    words.forEach((q, i) => { const u = t - q.start; if (u > 0 && u < 1.6) a += (i % 2 ? -1 : 1) * side * 0.17 * exp(-2.6 * u) * sin(8 * u); });
    g.save(); g.translate(x, top); g.rotate(a);
    g.strokeStyle = "#7c3a22"; g.lineWidth = w * 0.012; g.beginPath(); g.moveTo(0, -w * 3); g.lineTo(0, 0); g.stroke();
    cherries(g, -0.072 * w, 0.481 * w, w, t, kickAt(words, t));
    g.restore();
  }
  // Hearts thrown up by a word that lands.
  function burst(g, x, y, m, u, seed) {
    if (u < 0 || u > 0.75) return;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + seed, r = m * (0.12 + 0.55 * ease(u / 0.75)), s = m * 0.07 * sin(PI * sat(u / 0.75)) * (0.7 + 0.5 * ((i * 7 + seed) % 1)); heart(g, x + r * cos(a), y + r * 0.8 * sin(a) + m * 0.5 * u * u, max(0.01, s), sin(a + u * 5) * 0.7, i % 2); }
  }
  // Two rows of tiles laid under a line of words. They run as long as the shot does.
  function tiles(g, x, y, long, d, t) {
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, long, 2 * d); g.clip();
    g.fillStyle = "#26061f"; g.fillRect(0, 0, long, 2 * d); g.fillStyle = "#ffdbdd";
    const run = (t * d * 4) % (2 * d);
    for (let i = -2; i * d < long + d; i += 2) for (let k = 0; k < 2; k++) g.fillRect((i + k) * d + run, k * d, d, d);
    g.restore();
  }
  function diner(g, W, H, t, rush = 0, core = "#a20c32") {
    backdrop(g, W, H, core, "#100415", 0.5, 0.5);
    g.save(); g.translate(W / 2, H / 2); g.transform(1, -0.1, -0.18, 1, 0, 0);
    for (let j = -5; j <= 5; j++) {
      const y = j * 0.1 * H, x = W * (((((t * (0.9 + 0.25 * (j & 3)) + rush * 0.4 + j * 3.771) % 1) + 1) % 1) * 2 - 1);
      g.fillStyle = fade(g, x - W * 0.66, y, x + W * 0.66, y, 0, "#fa083100", 0.49, "#ff052eb2", 0.57, "#ff598847", 1, "#fb041b00");
      g.fillRect(x - 0.66 * W, y - 0.03 * H, 1.32 * W, 0.059 * H);
    }
    g.restore();
  }

  /* ---------- Scenes ---------- */

  // Light bulbs around the shop sign. They brighten in sequence, never all at once.
  function bulbs(g, W, H, t) {
    const m = min(W, H), pad = 0.034 * m, r = m * 0.095;
    const edge = (x, y, n, angle) => {
      g.save(); g.translate(x, y); g.rotate(angle);
      const count = Math.ceil(n / (0.061 * m));
      for (let i = 0; i < count; i++) {
        const a = (i * n) / count, hot = (0.5 + 0.5 * cos(i * 0.67 - 3 * t)) ** 3;
        if (hot > 0.17) circle(g, a, 0, m * 0.027, glow(g, a, 0, m * 0.027, 0, "#ffb96cde", 1, "#ff7b4100"));
        circle(g, a, 0, m * (0.0035 + hot * 0.0033), hot > 0.35 ? "#ffffdf" : "#ffca94");
      }
      g.restore();
    };
    g.save();
    g.beginPath();
    g.moveTo(pad + r, pad); g.arcTo(W - pad, pad, W - pad, H - pad, r); g.arcTo(W - pad, H - pad, pad, H - pad, r);
    g.arcTo(pad, H - pad, pad, pad, r); g.arcTo(pad, pad, W - pad, pad, r); g.closePath();
    g.strokeStyle = "#39011c"; g.lineWidth = m * 0.025; g.stroke();
    g.strokeStyle = "#e19079"; g.lineWidth = m * 0.002; g.stroke();
    edge(pad + r, pad, W - 2 * (pad + r), 0); edge(W - pad - r, H - pad, W - 2 * (pad + r), PI);
    edge(W - pad, pad + r, H - 2 * (pad + r), PI / 2); edge(pad, H - pad - r, H - 2 * (pad + r), -PI / 2);
    g.restore();
  }

  function shopsign({ W, H }, words, { shot, tempo }) {
    const m = min(W, H), wide = W / H > 1.18, width = wide ? min(W * 0.5, H * 1.14) : W * 0.8, cx = W * (wide ? 0.34 : 0.5), ending = shot.kind === "outro", start = shot.from + (shot.kind === "intro" ? 0.25 : 0.1);
    const cy = wide ? H * 0.405 : H * 0.583, d = min(width * 0.325, H * (wide ? 0.25 : 0.158)), fruit = wide ? min(W * 0.385, H * 0.815) : min(W * 0.705, H * 0.48);
    const sign = (text, at, face, finish, x, y, w, h, enter, more) => Object.assign(piece({ text, start: start + at, end: start + at + 0.5, ...more }, face, finish), { x, y, w, h, enter });
    const sweetest = sign("Sweetest", 0.45, "yellowtail", "cream", 0, -0.15 * d, width, d, "slam", { over: 0.5, end: start + 1.15 });
    const pie = sign("PIE", 1.15, "bagel", "jam", width * 0.016, d * 0.84, width * 0.61, d * 1.02, "drop", { act: "sweet", over: 0.36, end: start + 1.7 });
    const artist = piece({ text: "MEGAN THEE STALLION   ×   DUA LIPA", start: start + 1.9, end: start + 2.4 }, "anton", "silk"), aw = min(width * 0.84, 0.92 * m);
    Object.assign(artist, { x: cx, y: wide ? 0.868 * H : min(H * 0.89, cy + d * 1.86), w: aw, h: (aw * artist.type.h) / artist.type.w, enter: "squash" });
    return (g, t, age) => through(g, W, H, shot, t, age, () => {
      const beat = tempo ? tempo.beat(t) : t * 1.9, soft = 0.5 + 0.5 * sin(t * 1.84), pulse = exp(-4 * (((beat % 1) + 1) % 1)), into = 1 - ease(age / 0.7);
      backdrop(g, W, H, "#e7133c", "#210514", 0.51, 0.42);
      swirl(g, W, H, 0.12 * t, 24, 0.26, "#ff5b651d");
      dust(g, W, H, t, 78, "#ffcca9");
      bulbs(g, W, H, t);
      hung(g, wide ? 0.77 * W : 0.53 * W, (wide ? 0.474 * H : H * 0.32 - 0.045 * fruit) - 0.45 * fruit - into * H * 0.9, fruit, t, [], beat * 0.5, 1);
      g.save(); g.translate(cx, cy); g.rotate(-0.109 + 0.02 * sin(PI * beat * 0.5)); g.scale(1 + 0.022 * pulse, 1 + 0.022 * pulse);
      // PIE hops, a letter to a beat, for as long as nobody's singing.
      write(g, pie, t, { y: pie.y - 0.05 * d * Math.abs(sin(PI * beat)) }); write(g, sweetest, t);
      star(g, -width * 0.44, 0.89 * d, m * (0.029 + soft * 0.017)); star(g, width * 0.44, 0.53 * d, m * (0.052 - soft * 0.019));
      g.restore();
      write(g, artist, t);
      if (ending) { const a = sat((t - shot.until + 0.74) / 0.74); g.fillStyle = "#1d0015"; g.globalAlpha = a * a; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    });
  }

  function serving(W, H, scene, side, n) {
    const wide = W > 1.24 * H, tall = H > 1.32 * W;
    if (scene === "bite") return wide ? { x: W * 0.29, y: H * 0.51, w: W * 0.5, h: H * 0.76 } : { x: W * 0.5, y: H * 0.71, w: W * 0.84, h: H * 0.47 };
    if (scene === "coupe") return wide ? { x: W * (0.5 + side * 0.18), y: H * 0.56, w: W * 0.55, h: H * 0.68 } : { x: W * 0.5, y: H * (tall ? 0.66 : 0.615), w: W * 0.86, h: H * (tall ? 0.52 : 0.51) };
    return { x: W * 0.5, y: H * 0.5, w: W * 0.86, h: H * (scene === "slice" ? 0.7 : tall ? 0.76 : 0.74) };
  }

  const COMES = { slice: ["left", "right", "slam", "launch"], coupe: ["drop", "pop", "drop", "slam"], sugar: ["pop", "spin", "slam", "pop"], silks: ["glide"], bite: ["launch", "left", "right", "slam"] };
  /** A card of words. The camera starts on the first of them and draws back as the others land. */
  function serve(scene) {
    return ({ W, H }, words, { shot, tempo }) => {
      const side = shot.side || 1, round = scene === "bite" ? shot.entry || 0 : shot.round || 0, m = min(W, H), wide = W > 1.24 * H, box = serving(W, H, scene, side, words.length), bill = layout(words, shot, scene, box), kinds = COMES[scene];
      const tilt = scene === "slice" ? -0.065 : scene === "silks" ? -0.081 : scene === "bite" ? -0.105 : 0.044 * side;
      bill.forEach((a, i) => { a.enter = a.main && scene !== "silks" ? "slam" : kinds[(i + (shot.seed || 0)) % kinds.length]; });
      const closer = { slice: 1.8, sugar: 1.6, silks: 1.4, coupe: 1, bite: 1.1 }[scene], views = [], last = bill.rows.length - 1, high = scene === "slice" ? 0.68 : 0.84;
      // How much room the rows so far take up, tilt and all.
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      bill.rows.forEach((row, k) => {
        for (const a of row.items) for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const ax = a.x + (dx * a.w) / 2 - box.x, ay = a.y + (dy * a.h) / 2 - box.y, px = box.x + ax * cos(tilt) - ay * sin(tilt), py = box.y + ax * sin(tilt) + ay * cos(tilt); x0 = min(x0, px); x1 = max(x1, px); y0 = min(y0, py); y1 = max(y1, py); }
        const p = k === last, most = min((W * 0.88) / (x1 - x0), (H * high) / (y1 - y0)), z = p ? min(1, most) : min(closer, max(1, most)), rx = max(0, (W * 0.45) / z - (x1 - x0) / 2), ry = max(0, (H * (high / 2 + 0.03)) / z - (y1 - y0) / 2), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
        // The scenes with something to look at hold still unless a word needs the room.
        const calm = scene === "bite" || scene === "coupe" || p;
        views.push({ at: row.items[0].word.start, x: calm ? max(mx - rx, min(mx + rx, W / 2)) : mx, y: calm ? max(my - ry, min(my + ry, H / 2)) : my, r: p ? 0 : tilt * -0.5 * side * (k % 2 ? -1 : 1), z });
      });
      const cam = camera(views), hero = bill[shot.hero] || bill[0], end = words.at(-1).start;
      // Bitten, or cut in two: what the last word of some cards does to the rest.
      const cleft = shot.cleave ? end + 0.09 : Infinity;
      return (g, t, age) => through(g, W, H, shot, t, age, () => {
        const beat = tempo ? tempo.beat(t) : t * 1.9, pulse = 0.5 + 0.5 * cos(TAU * beat), kick = kickAt(words, t), hit = 0.72 * kick + 0.28 * pulse, dt = t - shot.hit, blow = dt > 0 ? exp(-6 * dt) * cos(15 * dt) : 0;
        const view = cam(t); view.z *= 1 + 0.022 * kick + 0.07 * blow + 0.02 * max(0, t - end); view.r += 0.012 * sin(PI * beat) - 0.02 * blow * side;
        const open = ease((dt + 0.02) / 0.22), size = wide ? min(W * 0.43, H * 0.84) : min(W * 0.86, H * 0.43), px = W * (wide ? 0.735 : 0.47), py = wide ? H * 0.51 : box.y - box.h / 2 - size * 0.52;
        // What stays put behind everything.
        if (scene === "coupe") { backdrop(g, W, H, "#fff0cc", "#ff6f9d"); swirl(g, W, H, 0.45 * t + 0.1 * kick * side, 11, 0.98, "#fff5cd59"); }
        else if (scene === "slice") diner(g, W, H, t, kick);
        else if (scene === "silks") { backdrop(g, W, H, "#781959", "#140820", 0.45 + 0.2 * sin(0.95 * t), 0.52); g.save(); g.translate(W / 2, H / 2); g.rotate(0.12 * sin(t * 0.7)); const q = 1.12 + 0.08 * sin(t * 0.9); g.scale(q, q); g.translate(-W / 2, -H / 2); satin(g, W, H, t * 1.7, 1); satin(g, W, H, t * 1.7, -1); g.restore(); }
        else if (scene === "sugar") { backdrop(g, W, H, "#ff589b", "#b2044a"); swirl(g, W, H, -t * 0.4, 16, 0.08, "#ff94893d"); }
        else { backdrop(g, W, H, ["#ff5362", "#ec3a78", "#fc9c4a"][round], ["#59011d", "#420532", "#890125"][round], wide ? 0.71 : 0.5, wide ? 0.49 : 0.3); swirl(g, W, H, 0.3 * t + 0.5 * open, 20, 0.075 + 0.12 * round, "#ffd59021"); if (round === 2) bulbs(g, W, H, t); }
        g.save(); look(g, W, H, view);
        dust(g, W, H, t, scene === "silks" ? 90 : 44, scene === "coupe" ? milk : "#ffe1c8", 17 * round);
        if (scene === "sugar") {
          // One great heart beats behind the word that matters.
          const s = min(hero.w * 0.62, m * 0.62) * (0.92 + 0.1 * exp(-5 * (((beat % 1) + 1) % 1)) + 0.1 * kick);
          g.save(); g.globalAlpha *= 0.34; heart(g, hero.x, hero.y, s, -0.12 * side + 0.05 * sin(PI * beat), false); g.restore();
          bill.forEach((a, i) => { if (!a.weak && !a.word.back) burst(g, a.x, a.y, max(a.h, m * 0.28), t - a.word.start, i * 1.7); });
        } else if (scene === "coupe") {
          const w = wide ? min(W * 0.29, H * 0.62) : min(W * 0.66, H * 0.36);
          hung(g, wide ? W * (0.5 - side * 0.32) : W * 0.5, H * (wide ? 0.09 : 0.045) - H * 0.5 * (1 - ease(age / 0.3)) * (shot.cut ? 0 : 1), w, t, words, beat * 0.5, side);
        } else if (scene === "bite") {
          // Dropped on the counter, rolled in on its rim, or seen from much too close.
          const p = sat(age / 0.34), land = age > 0.34 ? 0.035 * exp(-9 * (age - 0.34)) * cos(26 * (age - 0.34)) : 0;
          const dx = round === 1 ? (1 - ease(p)) * W * 1.1 : 0, dy = round === 1 ? 0 : -(1 - p * p) * H * (round === 2 ? 0 : 0.8), near = round === 2 ? 1 + 2.4 * (1 - ease(age / 0.5)) : 1;
          const radius = size * near * (1 + 0.03 * kick + 0.09 * blow);
          g.save(); g.translate(px + dx, py + dy); circle(g, 0, size * 0.035, radius * 0.505, "#47012188");
          g.scale(1 + land, 1 - land); g.rotate(0.16 * sin(PI * beat * 0.5) + (round === 1 ? dx / (size * 0.5) : 0));
          pastry(g, 0, 0, radius, t, open * (0.93 + 0.07 * sin(TAU * beat * 0.5))); g.restore();
          if (dt >= 0) for (let j = 0; j < 18 + round * 6; j++) { const f = sat(dt / (0.5 + 0.25 * sin(j) ** 2)), a = (TAU * j) / (18 + round * 6), r = size * (0.42 + 0.5 * ease(f)); if (f < 1) star(g, px + cos(a) * r, py + sin(a) * r + 0.1 * m * f * f, m * 0.05 * sin(PI * f), milk, a + f * 3); }
        }
        const cards = () => bill.forEach((a, i) => { const [dx, dy] = scene === "silks" ? [0, 0] : shoved(bill, i, t); write(g, a, t, { x: a.x + dx, y: a.y + dy, turn: scene === "sugar" ? 0.03 * (a.row % 2 ? -1 : 1) * sin(PI * beat) : 0, wave: scene === "silks" ? m * 0.022 : 0 }); });
        g.translate(box.x, box.y); g.rotate(tilt); g.translate(-box.x, -box.y);
        if (t > cleft) {
          const go = ease((t - cleft) / 0.14) + 0.12 * (t - cleft);
          for (const half of [-1, 1]) { g.save(); g.translate(half * m * 0.035 * go, -half * m * 0.05 * go); g.beginPath(); g.moveTo(-W, box.y + W * 0.45); g.lineTo(2 * W, box.y - W * 0.45); g.lineTo(2 * W, half < 0 ? -9 * H : 9 * H); g.lineTo(-W, half < 0 ? -9 * H : 9 * H); g.closePath(); g.clip(); cards(); g.restore(); }
          const f = 1 - sat((t - cleft) / 0.2); if (f) { g.save(); g.globalAlpha *= f; g.strokeStyle = milk; g.lineWidth = m * 0.03 * f; g.beginPath(); g.moveTo(-W, box.y + W * 0.45); g.lineTo(2 * W, box.y - W * 0.45); g.stroke(); g.restore(); }
        } else cards();
        g.restore();
        if (scene === "coupe") glaze(g, W, H, t, hit);
        if (scene === "slice") { chequers(g, W, H, t * 2, false, true); chequers(g, W, H, t * 2, true, true); }
      });
    };
  }

  /** A staircase of words with the camera driving along it: across, round the corner, down, round again. */
  function road({ W, H }, words, { shot, tempo }) {
    const m = min(W, H), side = shot.side, wide = W > 1.24 * H, group = bunches(words), L = W * (wide ? 0.7 : 0.86), T = H * (wide ? 0.62 : 0.4);
    let x = 0, y = 0;
    const stops = group.map((q, i) => {
      const s = strip(q, L, T, "anton", i % 3 === 2 ? "cream" : "chrome", 1.9), lies = i % 2 === 0, r = lies ? 0 : (PI / 2) * side;
      // The next one sets off from where this one ends, round the corner.
      const ux = lies ? side : 0, uy = lies ? 0 : 1;
      const at = { ...s, r, x: x + (ux * s.w) / 2, y: y + (uy * s.w) / 2, long: s.w };
      if (lies) { x += side * (s.w + s.h * 0.75); y += s.h * 0.1; } else { y += s.w + s.h * 0.75; x += side * s.h * 0.1; }
      s.items.forEach((a, k) => { a.enter = ["left", "drop", "right", "slam"][(i + k) % 4]; });
      return at;
    });
    const cam = camera(stops.map((s) => ({ at: s.at, x: s.x, y: s.y, r: s.r, z: 1 })));
    return (g, t, age) => through(g, W, H, shot, t, age, () => {
      const kick = kickAt(words, t), beat = tempo ? tempo.beat(t) : t * 1.9, view = cam(t), end = words.at(-1).start;
      view.z *= 1 + 0.05 * kick - 0.1 * sat((t - end) / 1.2); view.r += 0.03 * sin(PI * beat * 0.5);
      g.save(); g.translate(W / 2, H / 2); g.rotate(-view.r * 0.25); g.scale(1.8, 1.8); g.translate(-W / 2, -H / 2); diner(g, W, H, t, kick, "#b80d3a"); g.restore();
      g.save(); look(g, W, H, view);
      const d = m * 0.045;
      for (const s of stops) if (t > s.at - 0.2) { g.save(); g.translate(s.x, s.y); g.rotate(s.r); const p = ease((t - s.at + 0.2) / 0.25); tiles(g, -s.long / 2 - d, s.h / 2 + d * 0.9, (s.long + 2 * d) * p, d, t); for (const a of s.items) write(g, a, t); g.restore(); }
      g.restore();
    });
  }

  const SETS = [["#c40736", "#4a0420", "cream"], ["#fff0cc", "#ff7fa6", "jam"], ["#4a0b30", "#12030f", "chrome"], ["#ff589b", "#b2044a", "gum"]];
  /** One at a time, as big as they go. Each knocks the last one out of the frame, and the counter changes colour. */
  function punch({ W, H }, words, { shot }) {
    const m = min(W, H), tall = H > 1.32 * W, group = bunches(words, 0.3), first = shot.seed || 0;
    const list = group.map((q, i) => {
      const set = SETS[(first + i) % 4], letters = q.reduce((n, w) => n + bare(spoken(w)).length, 0), stood = tall && letters > 5 && q.length < 4 && i % 2 === 1, face = set[2] === "chrome" || set[2] === "cream" ? "anton" : set[2] === "jam" ? "bagel" : "shrikhand";
      const s = strip(q, stood ? H * 0.84 : W * 0.9, stood ? W * 0.68 : H * (tall ? 0.56 : 0.76), face, set[2], face === "anton" ? 2.3 : 1.6);
      s.items.forEach((a, k) => { a.enter = ["slam", "squash", "spin", "drop", "launch"][(first + i + k) % 5]; if (!set[2].startsWith("c")) a.finish = a.act === "cold" ? "ice" : set[2]; });
      return { ...s, set, turn: stood ? (-PI / 2) * shot.side : 0, dir: [[1, 0], [0, -1], [-1, 0], [0, 1]][(first + i) % 4] };
    });
    return (g, t, age) => through(g, W, H, shot, t, age, () => {
      let i = 0; while (i + 1 < list.length && t >= list[i + 1].at - 0.05) i++;
      const s = list[i], old = list[i - 1], u = t - s.at, grown = i ? ease((u + 0.05) / 0.16) : 1;
      if (old && grown < 1) backdrop(g, W, H, old.set[0], old.set[1]);
      g.save(); if (grown < 1) { g.beginPath(); g.arc(W / 2, H / 2, Math.hypot(W, H) * 0.52 * grown, 0, TAU); g.clip(); }
      backdrop(g, W, H, s.set[0], s.set[1]); swirl(g, W, H, t * 0.5 * (i % 2 ? -1 : 1) + i, 14, 0.12, s.set[2] === "jam" ? "#ffffff66" : "#ff8d8d2e"); g.restore();
      // A ring of stars thrown out by the landing.
      if (u > 0 && u < 0.5) for (let j = 0; j < 14; j++) { const a = (j / 14) * TAU + i, r = m * (0.3 + 1.1 * ease(u / 0.5)); star(g, W / 2 + r * cos(a), H / 2 + r * sin(a), m * 0.05 * sin(PI * (u / 0.5)), i % 2 ? "#ff5c8a" : milk, a + u * 6); }
      for (const [q, gone] of [[old, u + 0.05], [s, 0]]) {
        if (!q || gone > 0.3) continue;
        const f = gone / 0.3, away = f * f * 1.5, z = 1 + 0.045 * swing(t - q.at) + 0.03 * max(0, t - q.at);
        g.save(); g.translate(W / 2 - s.dir[0] * W * away * (gone ? 1 : 0), H / 2 - s.dir[1] * H * away * (gone ? 1 : 0)); g.rotate(q.turn + (gone ? f * 0.9 * shot.side : 0.02 * sin(t * 5))); g.scale(z, z);
        for (const [k, a] of q.items.entries()) { const [dx, dy] = shoved(q.items, k, t); write(g, a, t, { x: a.x + dx, y: a.y + dy }); }
        g.restore();
      }
    });
  }

  /** A column that every new line kicks a step further up. */
  function shove({ W, H }, words, { shot, tempo }) {
    const m = min(W, H), wide = W > 1.24 * H, group = bunches(words), face = shot.seed % 2 ? "shrikhand" : "anton", hot = face === "shrikhand", gap = m * 0.05;
    let y = 0;
    const list = group.map((q, i) => {
      const s = strip(q, W * (wide ? 0.66 : 0.86), H * (wide ? 0.5 : 0.3), face, hot ? (i % 3 === 1 ? "cream" : "gum") : i % 3 === 1 ? "cream" : "chrome", hot ? 1.5 : 2);
      s.items.forEach((a, k) => { a.enter = k % 2 ? "drop" : "launch"; });
      y += s.h / 2; const at = { ...s, y }; y += s.h / 2 + gap; return at;
    });
    const cam = camera(list.map((s, i) => { const top = i > 1 && !wide ? list[i - 2] : i ? list[i - 1] : s, mid = lerp(s.y, (top.y + s.y) / 2, 0.75); return { at: s.at, x: 0, y: mid, r: 0.035 * (i % 2 ? 1 : -1) * shot.side, z: min(1.02, (H * (wide ? 0.92 : 0.8)) / max(s.h, wide ? s.h * 1.7 : s.y - top.y + s.h)) }; }));
    return (g, t, age) => through(g, W, H, shot, t, age, () => {
      const kick = kickAt(words, t), beat = tempo ? tempo.beat(t) : t * 1.9, view = cam(t); view.z *= 1 + 0.03 * kick;
      if (hot) { backdrop(g, W, H, "#ff589b", "#8f0342"); swirl(g, W, H, t * 0.5, 16, 0.3, "#ff94893d"); } else diner(g, W, H, t, kick);
      g.save(); look(g, W, H, view);
      list.forEach((s, i) => {
        const next = list[i + 1], pressed = next ? 0.16 * bump(t - next.at) : 0; // squeezed by the one that lands under it
        if (hot) burst(g, 0, s.y, m * 0.5, t - s.at, i * 2.1);
        g.save(); g.translate(m * 0.02 * sin(PI * beat * 0.5 + i * 1.3), s.y); g.scale(1 + pressed * 0.4, 1 - pressed); for (const a of s.items) write(g, a, t); g.restore();
      });
      g.restore();
      if (!hot) { chequers(g, W, H, t * 2, false, true); chequers(g, W, H, t * 2, true, true); }
    });
  }

  /** A diner plate as wide as the frame, with the words round its rim. It turns until each one's on top. */
  function plate({ W, H }, words, { shot, tempo }) {
    const m = min(W, H), wide = W > 1.24 * H, R = wide ? H * 0.72 : H * 0.42, cx = W / 2, cy = wide ? H * 1.17 : H * 0.87, group = bunches(words), side = shot.side;
    const list = group.map((q, i) => {
      const s = strip(q, W * (wide ? 0.5 : 0.84), wide ? H * 0.4 : H * 0.32, "anton", i % 2 ? "cream" : "chrome", 2), half = Math.atan(s.w / 2 / (R + m * 0.03));
      s.items.forEach((a, k) => { a.enter = (i + k) % 2 ? "slam" : "drop"; });
      return { ...s, half };
    });
    // Each sits as far round as it and the one before are wide.
    { let a = 0; list.forEach((s, i) => { if (i) a += list[i - 1].half + s.half + 0.1; s.turn = a; }); }
    const spin = camera(list.map((s) => ({ at: s.at, x: s.turn, y: 0, r: 0, z: 1 })));
    return (g, t, age) => through(g, W, H, shot, t, age, () => {
      const kick = kickAt(words, t), beat = tempo ? tempo.beat(t) : t * 1.9, a = -spin(t).x * side, z = 1 + 0.03 * kick;
      diner(g, W, H, t, kick, "#8f0d3f");
      g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.rotate(0.02 * sin(PI * beat * 0.5)); g.translate(-W / 2, -H / 2); g.translate(cx, cy); g.rotate(a);
      circle(g, 0, m * 0.03, R * 1.015, "#1a0312aa"); circle(g, 0, 0, R, fade(g, -R, -R, R, R, 0, "#fffaf0", 0.5, "#f4d9d6", 1, "#c995a4"));
      const n = 48;
      for (let k = 0; k < 2; k++) { const r0 = R * (0.955 - 0.055 * k), r1 = r0 - R * 0.055; g.beginPath(); for (let i = k; i < n; i += 2) { const p = (i * TAU) / n, q = p + TAU / n; g.moveTo(r1 * cos(p), r1 * sin(p)); g.lineTo(r0 * cos(p), r0 * sin(p)); g.arc(0, 0, r0, p, q); g.arc(0, 0, r1, q, p, true); g.closePath(); } g.fillStyle = "#b3062f"; g.fill(); }
      circle(g, 0, 0, R * 0.8, "#e8b9bd"); circle(g, 0, 0, R * 0.785, fade(g, 0, -R * 0.8, 0, R * 0.8, 0, "#ffe9e4", 1, "#fff9ee"));
      for (let i = 0; i < 24; i++) heart(g, R * 0.735 * cos((i * TAU) / 24), R * 0.735 * sin((i * TAU) / 24), R * 0.032, (i * TAU) / 24 + PI / 2, i % 2);
      g.save(); g.rotate(-0.5 * a); pastry(g, 0, 0, R * 1.36, t, 0); g.restore();
      // A long line goes right round, so whatever's on the far side is out of sight.
      for (const s of list) { if (t < s.at - FLY || Math.abs(s.turn * side + a) > 2.4) continue; g.save(); g.rotate(s.turn * side); g.translate(0, -R - s.h / 2 - m * 0.035); for (const q of s.items) write(g, q, t); g.restore(); }
      g.restore();
    });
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
    const shots = [], tape = [], ways = { shopsign: 0, coupe: 1, slice: 2, sugar: 3, silks: 4, bite: 5, road: 2, punch: 2, shove: 2, plate: 2 };
    const plain = (s) => String(s || "").toLowerCase().replace(/[^a-z]/g, "");
    for (const l of lines) for (const [j, w] of l.words.entries()) {
      tape.push({ w, l, name: plain(w.text), begins: !j, opens: !j && !!l.opens });
    }
    const N = tape.length, end = Math.max(0.01, duration || tape[N - 1]?.w.end || 1);
    // Leave room for strict cuts even if a damaged timing file overruns the track.
    const epsilon = Math.min(0.001, end / (2 * Math.max(1, N)));
    const title = (i) => tape[i]?.name === "sweetest" && tape[i + 1]?.name === "pie" && tape[i + 1].w.start - tape[i].w.end < 1.4;
    const pause = (i) => i && i < N ? tape[i].w.start - tape[i - 1].w.end : 0;

    // Quick lines of the rap get a whole set to themselves, a different one each time. Every third goes on cards, and so does anything with the title in it.
    const whole = new Map(), SOLO = ["road", "punch", null, "shove", "plate", null, "punch", "road", null, "plate", "shove", null];
    for (let i = 0, n = 0; i < N;) {
      let j = i + 1;
      while (j < N && tape[j].l.line === tape[i].l.line && tape[j].l.line != null) j++;
      const count = j - i, span = tape[j - 1].w.end - tape[i].w.start;
      let titled = false;
      for (let k = i; k < j; k++) titled ||= title(k) || title(k - 1) || tape[k].name === "sweetestpie";
      if (!titled && !tape[i].l.chorus && count >= 5 && count <= 18 && span > 1.1 && span < 3.6 && count / span >= 3.2) { const set = SOLO[n++ % SOLO.length]; if (set) whole.set(i, { to: j, set }); }
      i = j;
    }
    const inside = Array(N + 1).fill(false);
    for (const [i, { to }] of whole) for (let k = i; k < to; k++) inside[k] = true;

    // Find a set of readable cards across the whole verse. A short pickup can ride
    // with its neighbour. Never leave the two halves of the title on opposite cuts.
    const cost = Array(N + 1).fill(Infinity), cut = [], max = tall ? 8 : 9;
    cost[N] = 0;
    for (let i = N - 1; i >= 0; i--) {
      if (inside[i]) { const w = whole.get(i); if (w) { cost[i] = cost[w.to] + 1; cut[i] = w.to; } continue; }
      let count = 0, letters = 0, penalty = 0;
      for (let j = i + 1; j <= N && j - i <= max; j++) {
        const a = tape[j - 1], b = tape[j];
        if (inside[j - 1]) break;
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
          + (count > 1 ? 3 : 0) + (b && a.w.back && b.w.back && a.l.line === b.l.line ? 2.2 : 0) - (title(j) && breath ? 0.7 : 0);
        if (score < cost[i]) { cost[i] = score; cut[i] = j; }
      }
    }

    let round = 0, refrain = -1, step = 0, verse = 0, bites = 0, side = 1, hook = false, previous = "";
    const add = (from, scene, words, label, kind, hero, chorus, drop) => {
      const prev = shots[shots.length - 1];
      if (prev) prev.until = from;
      shots.push({ from, until: end, scene, way: ways[scene], words, label, kind, hero, hit: words[hero]?.start ?? from,
        side, round, chorus, drop, wipe: "cut" });
      // Every so often the picture's cut, shoved or served instead of simply changing.
      const now = shots[shots.length - 1], n = shots.length;
      now.seed = n;
      if (prev) { earlier.set(now, prev); const cutting = drop || (scene === "bite" && prev.scene !== "bite") ? "slice" : scene === "shopsign" || (chorus && n % 3 === 0) ? "wedge" : ["road", "shove", "plate"].includes(scene) || n % 3 === 1 ? "push" : ""; if (cutting && now.until - from > 0.5) { now.cut = cutting; now.across = n % 2 === 0; } }
      side = -side;
    };
    const quiet = (from, kind) => add(from, "shopsign", [], "", kind, -1, false, false);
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
      const lead = before ? Math.max(0, Math.min(0.11, a - before.end + 0.035, (a - before.start) * 0.4)) : 0.11;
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
      const own = whole.get(i);
      if (own) scene = own.set;
      else if (bite) scene = "bite";
      else if (chorus) scene = ["coupe", "silks", "sugar", "coupe", "sugar"][step % 5];
      else if (speed >= 3.8) scene = verse % 3 === 2 || previous === "slice" ? "sugar" : "slice";
      else if (speed < 2.6) scene = previous === "silks" ? "coupe" : "silks";
      else scene = ["silks", "slice", "sugar", "slice"][verse % 4];
      if (chorus) step++; else verse++;
      let hero = pair >= 0 ? pair + 1 : single;
      if (hero < 0) {
        let best = -Infinity;
        words.forEach((w, k) => {
          const weight = Math.min(1, w.end - w.start) + Math.min(8, w.text.length) * 0.065 + (w.rhyme != null ? 0.1 : 0) - (w.back ? 0.4 : 0) - (/^n.gg/i.test(w.text) ? 2 : 0) - (small(w) ? 0.52 : 0);
          if (weight >= best) { best = weight; hero = k; }
        });
      }
      const label = [...new Set(part.map((x) => x.l.label || x.l.text).filter(Boolean))].join(" ") || words.map((w) => w.text).join(" ");
      add(from, scene, words, label, chorus ? "hook" : "verse", hero, chorus, drop);
      // The pie never comes in the same way twice running.
      if (scene === "bite") shots[shots.length - 1].entry = bites++ % 3;
      if (scene === "slice" && words.length > 2) shots[shots.length - 1].cleave = verse % 2 === 0;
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
    knock: 0, shout: 0, gusto: 1, grit: 0.32, hits: ["slam"], ways: [0], wipes: ["cut"],
    only: { shopsign: 1 }, titles: ["shopsign"], rest: "shopsign", photos: [],
    inks, script, scenes: { shopsign, still, road, punch, shove, plate, coupe: serve("coupe"), slice: serve("slice"), sugar: serve("sugar"), silks: serve("silks"), bite: serve("bite") },
  };
});
