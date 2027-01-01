// The last patch of light on the kitchen wall.
(function () {
  "use strict";
  Show.system(Heartbroken.environment({
    id: "fading-afternoon", at: [-.6, .16, -.6, .81, -.38, -.68, .89], variants: 3,
    build(kit, identity) {
      const { sin, cos, PI, floor, min, max, round } = Math, TAU = PI * 2;
      const rand = kit.random(0), v = kit.variant, phase = rand() * TAU, lean = .21 + rand() * .22;
      const place = (.145 + rand() * .085), sill = [.82, .765, .855][v] + rand() * .032;
      const motes = Array.from({ length: 92 }, () => [rand(), rand(), rand(), rand() * TAU]);
      let room;

      function sheet(w, h, draw) {
        const c = kit.board(round(w), round(h));
        draw(c.getContext("2d"), c.width, c.height);
        return c;
      }
      function grad(g, x, y, X, Y, ...stops) {
        const f = g.createLinearGradient(x, y, X, Y);
        stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c));
        return f;
      }
      function block(g, c, x, y, w, h) {
        g.fillStyle = c; g.fillRect(x, y, w, h);
      }
      function mark(g, d, fill, pen, w = 1) {
        const p = typeof d === "string" ? new Path2D(d) : d;
        if (fill) { g.fillStyle = fill; g.fill(p); }
        if (pen) { g.strokeStyle = pen; g.lineWidth = w; g.stroke(p); }
      }
      function oval(g, x, y, a, b, colour, rot = 0) {
        g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU);
        g.fillStyle = colour; g.fill();
      }
      function bloom(g, x, y, w, h, c) {
        g.save(); g.translate(x, y); g.scale(w, h);
        const f = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        f.addColorStop(0, c); f.addColorStop(1, c.slice(0, 7) + "00");
        block(g, f, -1, -1, 2, 2); g.restore();
      }

      // Silver-dollar seed pods. The seam and the two seeds show through the thin membrane.
      function honesty(g, r) {
        for (let j = 0; j < 5; j++) {
          const x = (j - 2) * 55 + 30 * r(), y = -340 - 195 * r() + 16 * (j - 2) ** 2;
          const pos = u => [x * u * u + 18 * sin(5 * u + j) * u, -88 + (y + 88) * u];
          const stem = new Path2D(); stem.moveTo(0, -88);
          for (let u = .025; u <= 1.02; u += .025) stem.lineTo(...pos(u));
          mark(g, stem, null, "#47202a", 3);
          for (let n = 0; n < 8; n++) {
            const [a, b] = pos(.46 + n * .075);
            g.save(); g.translate(a, b); g.rotate((n % 2 ? 1 : -1) * (.44 + .91 * r()));
            mark(g, "M0 0Q-2 -12 3 -23", null, "#502128", 1.6);
            g.translate(3, -23); g.rotate(r() * .68 - .36); g.scale(.38 + .82 * r(), .64 + .58 * r());
            mark(g, "M0 0C-22 -8 -19 -37 -1 -43Q-1 -51 1 -47L2 -43C20 -39 24 -13 0 0Z",
              grad(g, -16, -24, 15, -20, "#53212cb7", "#bb5b38cd", "#ffc478cc"), "#ffcc88bc", .9);
            mark(g, "M0 0Q7 -18 0 -43M-10 -25Q-4 -21 1 -16M10 -31Q8 -25 2 -22", null, "#ffe8a486", .85);
            oval(g, -4, -18, 3.1, 4, "#41202b9c"); oval(g, 7, -26, 2, 4, "#51213093");
            g.restore();
          }
        }
      }

      function poppies(g, r) {
        for (let j = 0; j < 6; j++) {
          const x = (j - 2.5) * 64, y = -303 - r() * 161, q = (j % 2 ? 1 : -1);
          const stalk = new Path2D();
          stalk.moveTo(0, -112); stalk.bezierCurveTo(x * .5, -290, x - q * 44, y - 64, x, y);
          mark(g, stalk, null, "#291925", 4);
          g.save(); g.translate(x, y); g.rotate(-q * (.49 + .65 * r()));
          if (j === 3 || j === 0) {
            oval(g, 0, 15, 10, 23, "#34202a"); oval(g, 7, 17, 1.6, 14, "#f69353");
          } else {
            for (let k = 0; k < 5; k++) {
              g.save(); g.rotate(k * .44 - .9); g.scale(.52 + r() * .46, .74 + r() * .46);
              mark(g, "M0 0Q-25 16 -30 53Q-20 62 -11 56Q2 68 10 57Q36 61 24 33Q26 10 0 0Z",
                grad(g, 0, 2, 11, 58, "#350f23", "#9d1c28df", "#ff5928d7"), "#ff8657aa");
              mark(g, "M-9 10Q-18 25 -15 44M3 8Q18 19 14 42M0 9L1 50", null, "#4e10289e");
              g.restore();
            }
            oval(g, 0, 0, 10, 6, "#261527");
          }
          g.restore();
        }
      }

      function table(g, W, H, y, unit, r) {
        const x = place * W + (H > W ? W * .084 : 0);
        block(g, grad(g, 0, y, 0, H, "#ae5241", "#592335", "#2d1729", "#170f20"), 0, y, W, H - y);
        block(g, grad(g, 0, y, W, y, "#220f21", "#d5713966", "#ffac5c", "#ffe4a0"), 0, y, W, 2.5);
        for (let i = 0; i < 720; i++) {
          const a = r() * W, b = y + r() * (H - y);
          block(g, r() < .6 ? "#1f0c2366" : "#f7b4662c", a, b, r() ** 3 * W * .39, .3 + r() * 1.6);
        }
        block(g, grad(g, 0, 0, W, 0, "#210f1feb", "#2d0e2480", "#ff8e4c33", "#fff3b285"), 0, y, W, H - y);
        g.save(); g.translate(x, y + (H - y) * .42); g.scale(unit, unit);
        bloom(g, 84, -25, 197, 28, "#ffc765d9");
        oval(g, -231, 15, 314, 22, "#1c1022b5", -.048);
        oval(g, -42, 3, 104, 13, "#110b19cc");
        if (v === 1) {
          // A cold cup, empty saucer and two old tea rings.
          for (const a of [-6, 4]) {
            const p = new Path2D(); p.ellipse(318 + a, -15 + a, 88, 14, -.04, 0, 5.85);
            mark(g, p, null, "#451c2877", 2);
          }
          oval(g, 7, -2, 178, 21, "#180e1c"); oval(g, 7, -8, 177, 19, "#f6a66f");
          oval(g, 4, -6, 168, 18, "#3b1a24"); oval(g, 11, -9, 148, 14, "#190f1c");
          mark(g, "M90 -115C185 -171 175 -63 82 -49", null, "#371421", 19);
          mark(g, "M90 -125C181 -177 179 -70 95 -44", null, "#f6b073", 3);
          mark(g, "M-111 -136Q-105 -40 -57 -23L-54 -12Q-10 -4 57 -13L59 -24Q110 -56 112 -138Z",
            grad(g, -111, 0, 113, 0, "#4e2230", "#231126", "#180e20", "#2d1526", "#903926", "#ffb163"));
          oval(g, 0, -137, 112, 15, "#f8b765"); oval(g, 0, -136, 108, 13, "#421c24");
          oval(g, -10, -131, 93, 7, "#200f18");
          mark(g, "M-109 -121Q-12 -103 110 -121M-108 -117Q-12 -99 109 -117", null, "#e78954ab", 1.7);
          mark(g, "M68 -143Q92 -138 74 -81L73 -70", null, "#ffc580", 1.6);
          mark(g, "M61 -47L65 -69L79 -72L86 -69L88 -44Z", "#aa4128", "#db7345");
        } else {
          if (v === 2) poppies(g, r); else honesty(g, r);
          const vessel = v === 2
            ? "M-41 -189L-31 -144C-34 -107 -129 -119 -72 -17Q-67 -6 -54 0Q0 9 54 0C145 -130 22 -95 36 -154L61 -185Z"
            : "M-32 -191L-29 -151C-25 -92 -68 -155 -67 -72L-64 -9Q0 11 64 -9L67 -72C68 -151 28 -98 29 -147L32 -191Z";
          if (v === 2) {
            mark(g, "M-38 -154C-147 -190 -129 -56 -57 -47", null, "#291020", 17);
            mark(g, "M-38 -162C-164 -188 -105 -56 -57 -47", null, "#b45334", 2);
          }
          mark(g, vessel, grad(g, -80, 0, 76, 0, "#723131", "#2e1822", "#180f21", "#221121", "#451921", "#a53b22", "#ffe084"), "#2a1420", 2);
          oval(g, 0, -190, v === 2 ? 56 : 36, 7, "#301324");
          mark(g, "M-32 -187Q12 -180 30 -188M27 -182L26 -153", null, "#fcab5a", 2);
          if (v === 0) {
            oval(g, 0, -79, 63, 7, "#30122288"); oval(g, 41, -80, 21, 2, "#f96930");
            for (let i = 0; i < 24; i++) {
              const a = 1.4 + (i / 24) * PI;
              oval(g, 61 * cos(a), -52, .9, 37, "#eb774222");
            }
            mark(g, "M35 -131Q64 -122 62 -98M63 -93L62 -37M59 -32L57 -18", null, "#ffcf7e", 3);
          } else {
            mark(g, "M-79 -84Q-7 -67 85 -83M-83 -79Q0 -62 83 -78", null, "#f0ac62aa", 2);
          }
        }
        g.restore();
      }

      // Project the same sash across both the plaster and the family of moving shadows.
      function windowLight(g, W, H, angle) {
        g.save(); g.translate(W * .52, H * .38);
        g.transform(1, -lean * min(1, H / W), -.12, 1, 0, 0);
        const w = W * .9, h = H * .92, p = new Path2D();
        if (v === 1) {
          for (let i = -4; i <= 5; i++) p.rect(-w * .5, h * i / 10, w, h * (.06 + .009 * sin(i)));
        } else if (v === 2) {
          const a = min(w * .47, h * .41);
          p.moveTo(-a, h * .46); p.arc(0, 0, a, PI, TAU);
          p.lineTo(a, h * .46); p.closePath();
        } else {
          const L = w * (.35 + angle * .27);
          for (const [x, b] of [[-w * .5, L - .019 * w], [-w * .5 + L + .019 * w, w - L - .019 * w]]) {
            p.rect(x, -h * .52, b, h * .58); p.rect(x, h * .09, b, h * .44);
          }
        }
        mark(g, p, grad(g, -w * .47, h * .14, w * .49, -h * .15, "#d46d43", "#f59554", "#ffc875", "#ffdf96"));
        if (v === 2) {
          g.clip(p); block(g, "#552033de", -w / 2, 0, w, h * .024);
          for (let i = 1; i < 6; i++) {
            g.rotate(-PI / 6); block(g, "#632631eb", 0, -6, w, 12);
          }
        }
        g.restore();
      }

      // Two distances of leaves, printed once on small sheets. Each crown sways independently.
      function leaves(g, W, H, r, k) {
        const ink = k ? "#331628e3" : "#431b2cba";
        function shoot(x, y, a, size, n) {
          const X = x + size * cos(a), Y = y + size * sin(a);
          const p = new Path2D(); p.moveTo(x, y); p.quadraticCurveTo(X, (Y + y) / 2, X, Y);
          mark(g, p, null, ink, .6 + .46 * n ** 2);
          if (n > 0) {
            shoot(X, Y, a + .17 + r() * .52, size * (.56 + .4 * r()), n - 1);
            shoot(X, Y, a - .08 - r() * .83, size * (.61 + .41 * r()), n - 1);
          }
          if (n <= 2) for (let i = 0; i < (k ? 3 : 6); i++) {
            const rot = a + r() * 3 - 1.5, len = size * (.31 + .67 * r());
            const cx = X + len * cos(rot), cy = Y + len * sin(rot);
            g.save(); g.translate(cx, cy); g.rotate(rot); g.scale(len, len * (.3 + r() * .23));
            mark(g, "M-1 0Q-.26 -1.6 1 .04Q-.18 1.7 -1 0Z", ink); g.restore();
          }
        }
        g.lineCap = "round";
        for (let i = 0; i < 3; i++) {
          const right = (i + k) % 2;
          shoot(right ? W * 1.035 : -W * .035, H * (.04 + .23 * i), (right ? PI : 0) + r() - .5,
            min(W, H * 1.48) * (.088 + r() * .05), 5);
        }
        if (k) {
          // A twig in sharper focus. Alternate leaves along the reflected stems.
          for (let j = 0; j < 5; j++) {
            const a = W * (.12 + j * .16), b = (r() * .18 + .09) * H;
            g.save(); g.translate(a, -2); g.rotate(.63 - r() * 1.26);
            block(g, ink, 0, 0, 1.45, b);
            for (let i = 0; i <= 8; i++) {
              const s = 7 + r() * 10, q = (i % 2 ? -1 : 1);
              g.save(); g.translate(0, b * i / 8); g.rotate(q * r() * .74);
              g.scale(s * q, s);
              mark(g, "M0 0Q.37 -.3 1 .31Q.36 .53 0 0Z", ink); g.restore();
            }
            g.restore();
          }
        }
      }

      function sheer(g, W, H, r) {
        // Painted in material coordinates. The first fold hangs free of the window frame.
        const waves = Array.from({ length: 7 }, () => r() * TAU);
        const at = (i, y) => W * (.055 + i * .155 + .039 * sin(y * 6 + waves[i]) * (.17 + y) + .133 * sin(y * 2.7 + 1) * y);
        for (let i = 6; i >= 0; i--) {
          const w = W * .255, x0 = at(i, 0);
          const fabric = new Path2D();
          fabric.moveTo(x0, 0);
          for (let j = 1; j <= 64; j++) fabric.lineTo(at(i, j / 64), H * j / 64);
          fabric.lineTo(at(i, 1) + w, H);
          for (let j = 63; j >= 0; j--) fabric.lineTo(at(i, j / 64) + w, H * j / 64);
          fabric.closePath();
          g.save(); g.clip(fabric);
          for (let y = 0; y < H; y += 6) {
            const x = at(i, y / H);
            block(g, grad(g, x, y, x + w, y, "#fff8cfe4", "#ffd891c3", "#c86045a8", "#8c3d4391", "#ffdf9c6a"),
              0, y, W, 6);
          }
          for (let j = 0; j < w; j += 3) {
            const p = new Path2D(); p.moveTo(x0 + j, 0);
            for (let k = 1; k <= 36; k++) p.lineTo(at(i, k / 36) + j + r(), H * k / 36);
            mark(g, p, null, j < 4 ? "#fff0beac" : j === 15 ? "#86353574" : "#fff3c633", .8);
          }
          g.restore();
        }
        g.globalCompositeOperation = "source-atop";
        for (let y = 0; y < H; y += 3) block(g, y % 9 ? "#ffd49122" : "#5c1e2c27", 0, y, W, 1);
        block(g, grad(g, 0, 0, 0, H, "#57193099", "#ffd48611", "#ffbd7733", "#64172d8c", "#260d25d8"), 0, 0, W, H);
      }

      function prepare(W, H) {
        const r = kit.random(431), y = H * sill;
        const paper = sheet(196, 196, (g, w, h) => {
          const im = g.createImageData(w, h);
          for (let i = 0; i < im.data.length; i += 4) {
            const c = r() > .53;
            im.data[i] = c ? 255 : 45; im.data[i + 1] = c ? 210 : 5; im.data[i + 2] = c ? 137 : 34;
            im.data[i + 3] = 38 * r() ** 2;
          }
          g.putImageData(im, 0, 0);
        });
        const wall = sheet(W, H, g => {
          block(g, grad(g, 0, H, W, 0, "#34132b", "#6f2e3b", "#a44d43", "#e6905b"), 0, 0, W, H);
          bloom(g, W * .65, H * .32, W * .61, H * .67, "#ffc15b94");
          const aperture = sheet(W / 3, H / 3, (b, w, h) => {
            b.scale(w / W, h / H); windowLight(b, W, H, r());
          });
          g.drawImage(aperture, 0, 0, W, H);
          for (let i = 0; i < 33; i++) {
            const a = r() * W, b = r() * H;
            bloom(g, a, b, 40 + r() * W * .35, 40 + r() * H * .36, r() < .42 ? "#39082619" : "#ffeabb1e");
          }
          for (let i = 0; i < 75; i++) {
            let a = r() * W, b = r() * H;
            const p = new Path2D(); p.moveTo(a, b);
            for (let j = 0; j < 12; j++) p.lineTo(a += r() * 7 - 3.5, b += r() * 10);
            mark(g, p, null, "#531b2f24", .65);
          }
          block(g, g.createPattern(paper, "repeat"), 0, 0, W, H);
          block(g, grad(g, 0, H * .48, 0, y, "#42112b00", "#5d14282a", "#4211277b"), 0, 0, W, y);
        });
        const shades = [0, 1].map(k => sheet(W / 4, H / 4, (g, w, h) => {
          const raw = sheet(w, h, (a, x, b) => leaves(a, x, b, r, k));
          g.filter = k ? "blur(.92px)" : "blur(4px)";
          g.drawImage(raw, 0, 0);
        }));
        const front = sheet(W, H, g => {
          table(g, W, H, y, min(W / 900, H / 900), r);
          const a = W * .798;
          block(g, grad(g, a, 0, W, 0, "#45152700", "#60212e91", "#38182c"), a, 0, W - a, H);
          block(g, "#451425", W * .866, 0, W * .02, H);
          block(g, grad(g, W * .884, 0, W, 0, "#fff7c0", "#ffbd63", "#a8413e"), W * .884, 0, W * .12, H);
        });
        const cloth = sheet(W * (H > W ? .39 : .296), H, (g, w, h) => sheer(g, w, h, r));
        return { W, H, wall, shades, front, cloth };
      }

      function paint(g, W, H, t, s, section) {
        if (!room || room.W !== W || room.H !== H) room = prepare(W, H);
        const { wall, shades, front, cloth } = room;
        if (v === 1) { g.translate(W, 0); g.scale(-1, 1); }
        const breeze = .36 + .64 * s.storm, full = s.budget === 2;
        g.drawImage(wall, 0, 0);
        for (let i = 0; i < 2; i++) {
          const a = t * (.37 + .16 * i) + phase + i * 4;
          g.globalAlpha = i ? .46 : .68;
          const drift = i && !full ? 0 : breeze * (19 * sin(a) + 5 * sin(a * 2.91));
          g.drawImage(shades[i], -38 + drift, -35 + drift * .52, W + 76, H + 70);
        }
        g.globalAlpha = 1;
        g.drawImage(front, 0, 0);
        const w = cloth.width, a = phase + t * .57, count = full ? 24 : 8;
        const edge = u => W - w * (.895 + (sin(5 * u - a) * .056 + .12 * sin(a * .69 - u * 2.3)) * u * breeze);
        for (let i = 0; i < count; i++) {
          const u = i / count, y = round(H * u), h = round(H * (i + 1) / count) - y;
          const x = edge(u);
          g.save(); g.transform(1, 0, (edge((i + 1) / count) - x) / h, 1, x, y);
          g.drawImage(cloth, 0, y, w, h, 0, 0, w * 1.12, h); g.restore();
        }
        const retreat = section.kind === "bridge" && section.to > section.from
          ? sin(PI * min(1, max(0, (t - section.from) / (section.to - section.from)))) : 0;
        const glow = min(1, .49 + .23 * cos(t * .16 + phase) + .17 * s.hold + .22 * s.storm);
        g.globalAlpha = glow;
        bloom(g, W * .92, H * (.331 + .061 * cos(t * .07)), W * .525, H * .62, "#ffab49a3");
        g.globalAlpha = 1;
        for (let i = 0; i < (full ? 92 : 24); i++) {
          const [x, y, d, p] = motes[i], z = y - t * (.003 + d * .012);
          g.globalAlpha = (.18 + .3 * d) * (.56 + .41 * sin(p + t * .91));
          oval(g, W * x + 23 * sin(t * .44 + p), H * (z - floor(z)), .59 + 2 * d * d, .62 + 1.3 * d, "#fffbb3", p);
        }
        g.globalAlpha = .055 + .19 * (1 - glow) + .32 * retreat;
        block(g, "#330d32", 0, 0, W, H);
        g.globalAlpha = 1;
      }
      return { paint, drop() { room = null; } };
    },
  }));
})();
