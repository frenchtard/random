// The shore is measured from the horizon. Each incoming line of surf can
// change perspective without regenerating the thousands of holes in its foam.
(function () {
  "use strict";
  Show.system(Heartbroken.environment({
    id: "overcast-coast", at: [-.4, .2, -.2, .35, -.67, -.7, .45], variants: 3,
    build(kit, identity) {
      const { floor, ceil, min, max, abs, sin, cos, exp, PI } = Math, TAU = 2 * PI;
      const clamp = x => min(1, max(0, x)), frac = x => x - floor(x);
      const ease = x => (x = clamp(x), x * x * (3 - 2 * x));
      const random = kit.random(0), v = kit.variant;
      // Basalt headland, long tidal spit, enclosed cove.
      const light = [.726, .64, .548][v] + (random() - .5) * .142;
      const wind = random() * 4 + 8, turn = random() * TAU, period = 5.2 + random() * 2.4;
      const bearing = .02 * random(), erosion = .04 * random(), mir = v === 1;
      const sea = [.536, .508, .495][v] + bearing;
      const hue = [[-3, 0, 4], [4, 2, -4], [-1, 2, 1]][v];
      // The dry fringe drifts quite far from the near corner in the open bay.
      function edge(u) {
        const profile = v === 2 ? .184 + .162 * sin(.43 + u * PI)
          : v === 1 ? .416 - .244 * u + .08 * u * u
          : .145 + .228 * u + .081 * sin(PI * (u - .16));
        return profile + erosion + .013 * sin(u * 7.6 + turn) + .008 * sin(u * 11.6 - turn);
      }

      function field(r) {
        const a = new Float32Array(65536);
        for (let i = 0; i < a.length; i++) a[i] = r() - .5;
        return (x, y) => {
          const i = floor(x), j = floor(y), l = i & 255, h = (i + 1) & 255;
          const b = (j & 255) << 8, d = ((j + 1) & 255) << 8;
          x -= i; y -= j;
          x *= x * (3 - 2 * x); y *= y * (3 - 2 * y);
          return (1 - y) * (a[b + l] * (1 - x) + a[b + h] * x)
            + y * (a[d + l] * (1 - x) + a[d + h] * x);
        };
      }
      function image(w, h, draw) {
        const c = kit.board(w, h), g = c.getContext("2d");
        const im = g.createImageData(w, h);
        draw(im.data);
        g.putImageData(im, 0, 0);
        return c;
      }
      function glow(g, x, y, w, h, a, b) {
        g.save(); g.translate(x, y); g.scale(w, h);
        const f = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        f.addColorStop(0, a); f.addColorStop(1, b);
        g.fillStyle = f; g.fillRect(-1, -1, 2, 2); g.restore();
      }
      function bank(W, H, n, r) {
        const w = ceil(W * .58), h = ceil(H * .58);
        // Drifting showers under a scalloped cloud shelf and a thin warm slit
        // just above the water. Use the same light shaft to silver the beach.
        return image(w, h, a => {
          for (let i = 0; i < w; i++) {
            const x = i / w, d = x - light, reach = edge(x);
            const shelf = .172 + .06 * n(x * 3, 81) + .09 * exp(-d * d * 14);
            const column = exp(-d * d * 17);
            for (let j = 0, k = i * 4; j < h; j++, k += w * 4) {
              const y = j / h, grain = (r() - .5) * 7;
              let R, G, B;
              if (y < sea) {
                const f = sea - y, q = y * 13, warp = n(x * 4, q * .39);
                const mist = n(x * 8 + warp, q) * .53 + n(17 + x * 17, q * 2.6 + warp) * .25
                  + n(x * 37, q * 5 + warp * 1.8) * .14 + n(23 + x * 82, q * 10) * .08;
                const bank = ease(.5 + (f - shelf - .1 * warp) * 6 + mist * 1.55);
                const squall = (n((x - f * .235) * 18, f * 3) + .6 * n(x * 3, f * 5)) * ease((.31 - f) * 6);
                const l = column * exp(-f * f * 29) * (1 - bank * .6);
                const silver = exp(-f * 28) * (.44 + .56 * column);
                const base = 136 - f * 113 - bank * 53 + mist * (37 + bank * 45) - 16 * squall;
                R = base + 91 * l + 36 * silver;
                G = base + 21 + 59 * l + 25 * silver;
                B = base + 32 + 35 * l + 12 * silver;
              } else {
                const f = y - sea, c = n(x * 26, f * 132), deep = ease(f * 3.2);
                const chop = n(x * 81 + c * 2, f * 482) * 34 + c * 29 + n(x * 14, f * 71) * 19;
                const ray = exp(-((d + c * .064) ** 2) * (32 - deep * 22));
                const foam = max(0, chop - 15) * 3.2;
                const wet = ease(.56 + (f - reach - .004 * c) * 24);
                const dry = ease((f - reach - .028 - .013 * c) * 7.3);
                const shine = ray * (44 + chop * .92 + foam) * (1 - dry * .81);
                const base = 50 + 35 * exp(-25 * f) + chop * (.85 - .7 * wet) + foam * .47 * (1 - wet)
                  + 15 * wet - 55 * dry - 22 * deep + 11 * n(x * 7, f * 20);
                R = base + shine * 1.17 + wet * 13;
                G = base + 19 + shine * 1.05 - 4 * dry;
                B = base + 33 + shine * .89 - 12 * dry;
              }
              a[k] = R + grain + hue[0]; a[k + 1] = G + grain + hue[1];
              a[k + 2] = B + grain + hue[2]; a[k + 3] = 255;
            }
          }
        });
      }
      function ridge(g, W, H, n, r, points, base, colour, facets, foot) {
        let j = 1;
        const roof = [];
        g.beginPath();
        g.moveTo(points[0][0] * W, H * base);
        for (let x = ceil(points[0][0] * W); x <= points[points.length - 1][0] * W; x++) {
          const u = x / W;
          while (u > points[j][0] && j < points.length - 1) j++;
          const [l, yl] = points[j - 1], [h, yh] = points[j];
          const noise = n(x / 46, base * 16) * 14 + n(x / 9, 18) * 7 + n(x / 2, 11) * 3;
          const y = H * (base - yl - (yh - yl) * (u - l) / (h - l)) + noise;
          roof.push([x, y]); g.lineTo(x, y);
        }
        g.lineTo(points[points.length - 1][0] * W, H * base);
        g.closePath(); g.fillStyle = colour; g.fill();
        if (!facets) return;
        g.save(); g.clip();
        // Broken strata, with slivers of daylight on the seaward edges.
        for (let i = 0; i < roof.length; i += 2) {
          const [x, y] = roof[i], width = r() ** 2 * 65 + 6;
          const offset = r() ** 1.6, z = y + (H * base - y) * offset;
          const length = min(H * base - y, 4 + width * .54);
          const shift = (.55 + .87 * n(x * .01, 12)) * length;
          g.fillStyle = r() < .62 ? "#040e18" : "#b3c9cc";
          g.globalAlpha = r() * .108;
          g.beginPath(); g.moveTo(x, z); g.lineTo(x + width, z - r() * 15);
          g.lineTo(x + width * .65 + shift, z + length * .16);
          g.lineTo(x + shift, z + length * .75);
          g.closePath(); g.fill();
        }
        for (let i = 0; i < roof.length; i += 39) {
          const [x, y] = roof[i], depth = H * base - y;
          const crag = n(i * .072, 16) * 63, z = x + depth * .14;
          g.fillStyle = crag < 0 ? "#0e1e2c" : "#abc8c9";
          g.globalAlpha = .048;
          g.beginPath(); g.moveTo(x - 25, y - 52);
          g.lineTo(x + 24, y - 43); g.lineTo(z + crag + 4, y + depth * .19);
          g.lineTo(z + crag * 2.45, y + depth * .64);
          g.lineTo(z, y + depth * .47); g.closePath(); g.fill();
        }
        g.restore();
        if (!foot) return;
        for (let i = 0; i < roof.length * 2; i++) {
          const [x, y] = roof[floor(r() * roof.length)], h = base * H - y;
          const f = r() ** 2;
          g.globalAlpha = .68 * (1 - f);
          g.fillStyle = colour;
          g.fillRect(x + (r() - .5) * (22 + f * 64), H * base + f * h * .7, 4 + r() * 27, r() * 3.2);
        }
        g.globalAlpha = 1;
      }
      function lighthouse(g, x, y, k) {
        g.save(); g.translate(x, y); g.scale(k, k);
        g.fillStyle = "#141e2a"; g.fillRect(-17, -10, 25, 16);
        g.beginPath(); g.moveTo(-22, -9); g.lineTo(-14, -16); g.lineTo(3, -16);
        g.lineTo(8, -9); g.fill(); g.fillStyle = "#ebac77"; g.fillRect(-13, -7, 3, 4);
        g.beginPath(); g.moveTo(-7, 3); g.lineTo(-4.3, -32); g.lineTo(4.3, -32); g.lineTo(7, 3);
        g.closePath(); g.fillStyle = "#354353"; g.fill();
        g.save(); g.clip(); g.fillStyle = "#dfd6c6"; g.fillRect(-.4, -33, 12, 37);
        g.fillStyle = "#a23b30"; g.fillRect(-7, -25, 14, 8);
        g.fillStyle = "#192333"; g.fillRect(.3, -13, 1.6, 3.6); g.restore();
        g.fillStyle = "#18202c"; g.fillRect(-7, -33, 14, 2); g.fillRect(-4, -41, 8, 8);
        g.fillRect(-.45, -49, .9, 9);
        g.beginPath(); g.moveTo(-6, -40); g.lineTo(0, -45); g.lineTo(6, -40); g.fill();
        g.fillStyle = "#ffb78d"; g.fillRect(-3, -39, 6, 5);
        g.restore();
      }
      function cliffs(g, W, H, n, r, landscape) {
        const height = min(1, W / H * 1.18), h = (v === 1 ? .022 : v === 2 ? .083 : .115) * height;
        const x = .152 + r() * .095, landfall = sea + (v === 1 ? .024 : .066) * height;
        const head = landfall - h;
        const k = .74 + .36 * r();
        const hill = (points, base, colour, facets = false, foot = false) =>
          ridge(g, W, H, n, r, points, base, colour, facets, foot);
        hill([[-.05,.155],[.13,.124],[.23,.093],[.31,.088],[.36,.055],[.44,.05],[.53,.014],[.57,0]], sea, "#748795ac");
        hill([[.63,0],[.71,.017],[.76,.013],[.81,.033],[.90,.044],[.96,.066],[1.04,.066]], sea, "#84979fab");
        if (v !== 1) {
          hill([[-.05,.25],[.11,.16],[.27,.102],[.303,.086],[.338,.065],[.355,.067],
            [.39,.016],[.405,.012],[.429,0]], sea + .014, "#4e6879c7", true);
        }
        if (v === 2) {
          hill([[.627,0],[.671,.005],[.692,.051],[.748,.068],[.76,.12],[.78,.122],[.88,.153],
            [.916,.183],[1.03,.236]], sea + .06, "#334d5e", true, true);
          hill([[.742,0],[.792,.024],[.84,.086],[.853,.133],[.884,.147],[.899,.197],[.98,.242],[1.03,.275]],
            sea + .127, "#192e40", true, true);
        }
        if (v === 0 || v === 2) {
          const stack = v === 0 ? .831 : .359;
          hill([[stack-.058,0],[stack-.037,.012],[stack-.017,.059],[stack-.014,.078],[stack+.007,.084],
            [stack+.021,.056],[stack+.029,.017],[stack+.059,0]], sea + .052, "#344b59", true, true);
          hill([[stack+.038,0],[stack+.066,.018],[stack+.079,.044],[stack+.088,.05],[stack+.091,.027],
            [stack+.115,0]], sea + .049, "#405462", true, true);
        }
        if (v === 1) {
          // A narrow wall across the tidal flats, the old telegraph line still hanging.
          hill([[-.05,.036],[.082,.031],[x,h],[x+.05,.012],[.322,.008],[.364,0]],
            landfall, "#293748", true, true);
          g.strokeStyle = "#1c2a39"; g.lineWidth = 1.4;
          for (let i = 0; i < 6; i++) {
            const X = W * x * i / 6, Y = (head - .012 * (1 - i / 6)) * H;
            const y = Y - (29 - i * 2);
            g.fillStyle = "#263142"; g.fillRect(X, y, 2, Y - y + 9);
            g.fillRect(X - 3, y + 3, 8, 1.9); g.beginPath(); g.moveTo(X, y + 4);
            g.quadraticCurveTo(X + W * x / 12, y + 16, X + W * x / 6, y + 8); g.stroke();
          }
        } else {
          hill([[-.05,.26 * height],[.038,.171 * height],[x-.04,h * 1.1],[x-.02,h],[x+.022,h],
            [x+.037,h * .94],[x+.041,h * .63],[x+.066,h * .53],[x+.073,h * .21],[x+.128,0]],
            landfall, "#213446", true, true);
        }
        lighthouse(g, x * W, head * H + 3, k);
        glow(g, W * .52, sea * H, W * .61, H * .077, "#dddedb42", "#cfdfdf00");
        // Form a broken line of shingle along the high-water mark.
        for (let i = 0; i < 860; i++) {
          const u = r(), y = sea + edge(u) + .064 + r() ** 2 * .18;
          const size = r() ** 6 * 5 + .31;
          landscape.fillStyle = "#1018248a"; landscape.fillRect(W * u, y * H, 2.26 * size, size);
          landscape.fillStyle = "#9caeb246"; landscape.fillRect(W * u + size, y * H, size, size * .29);
        }
        return [x * W, head * H + 3 - 37 * k];
      }
      function breaker(W, H, n, r, idx) {
        const w = ceil(W * .8), h = ceil(H * .34), a = .11, b = .54;
        // Only sample a narrow band around the advancing tongue of water.
        // Fine ridges in the field read as connected webs of bubbles.
        const img = image(w, h, out => {
          for (let i = 0; i < w; i++) {
            const u = i / w, x = i * .025 + idx * 16;
            const front = edge(u) + n(x * .57, 48) * .029 + n(x * 2.7, 42) * .006
              + n(x * 7, 8) * .003 + n(x * .21 + idx * 2.6, 9) * .039;
            const band = .036 + .024 * n(x * .48, 23 + 4 * idx);
            const lower = max(0, floor((front - a - band * 1.75) * h / b));
            const upper = min(h, ceil((front - a + .063) * h / b));
            for (let j = lower; j < upper; j++) {
              const y = j * .075 + idx * 11;
              const distortion = n(x * .83, y * 1.26), q = x + distortion * .93, z = y + distortion * .43;
              const middle = n(2.81 * q, 2.4 * z), detail = n(q * 7.3, z * 6.75);
              const f = (front - a - j * b / h + .006 * distortion + .003 * middle) / band;
              if (f < -.33 || f > 1.66) continue;
              const ripple = ease(1 - abs(middle + detail * .48 + distortion * .4) * 5.3);
              const surf = ease(.94 - abs(f - .14) * 2.86 + .76 * distortion + .51 * middle + detail * .8);
              const body = ease(f * 4 + .05) * ease((1.66 - f) * 1.07) * (.27 + .89 * ripple + .3 * detail);
              const lip = ease(1 - abs(f) * 7), shade = ease(1 - abs(f + .109) * 5);
              const cream = clamp(.35 + .61 * surf + ripple * .36 + lip * .68 - shade * .61 + .15 * r());
              const k = (j * w + i) * 4;
              out[k] = 15 + cream * 230; out[k + 1] = 29 + cream * 223;
              out[k + 2] = 41 + cream * 212;
              out[k + 3] = 234 * clamp(body + .92 * surf + lip + .49 * shade);
            }
          }
        });
        return { img, a, b };
      }
      function terrain(W, H) {
        const r = kit.random(287), n = field(kit.random(921));
        const c = kit.board(W, H), g = c.getContext("2d");
        const sky = bank(W, H, n, r);
        g.drawImage(sky, 0, 0, W, H);
        const top = floor(.17 * H), headland = kit.board(W, ceil(.61 * H));
        const rock = headland.getContext("2d");
        rock.translate(0, -top);
        const point = cliffs(rock, W, H, n, r, g);
        const waves = [breaker(W, H, n, r, 0), breaker(W, H, n, r, 1)];
        const gauze = image(400, 104, a => {
          for (let j = 0, k = 0; j < 104; j++) for (let i = 0; i < 400; i++, k += 4) {
            const x = i * .019 + j * .006, y = j * .057;
            const f = .41 + n(x, y) + n(x * 2.4, y * 2.6) * .5 + n(x * 8, y * 8) * .2;
            a[k] = 185; a[k + 1] = 205; a[k + 2] = 212; a[k + 3] = 149 * f * sin(PI * j / 104) ** 2;
          }
        });
        const rain = kit.board(512, 512), m = rain.getContext("2d");
        for (let i = 0; i < 480; i++) {
          const x = r() * 512, y = r() * 512, length = 11 + 42 * r() ** 2;
          m.strokeStyle = "#bbdae6"; m.globalAlpha = .05 + .32 * r();
          m.lineWidth = .4 + r() * 1.1;
          m.beginPath();
          for (const xx of [x, x + 512]) for (const yy of [y, y - 512]) {
            m.moveTo(xx, yy); m.lineTo(xx - length * .31, yy + length);
          }
          m.stroke();
        }
        return { W, H, c, point, headland, top, waves, gauze, rain };
      }
      function petrels(g, W, H, t, storm) {
        const x = W * (.79 + .112 * sin(t * .109 + turn)), y = H * (.231 + .044 * cos(t * .17));
        g.fillStyle = "#0e1e2d";
        for (let i = 0; i < 5; i++) {
          const u = i * 7.31, k = (1.25 - .175 * i) * W / 1600;
          const wing = (4 + 3 * storm) * cos(u + t * (2.1 + i * .12)) - 2;
          g.save();
          g.translate(x - W * .042 * i + cos(u + .31 * t) * 21, y + sin(u + t * .3) * H * .042);
          g.scale(k, k); g.rotate(.25 * sin(u + t * .43));
          g.beginPath(); g.moveTo(-15, wing); g.quadraticCurveTo(-3, wing - 3, 0, -.3);
          g.quadraticCurveTo(5, wing - 3, 15, wing - 1); g.quadraticCurveTo(5, wing, 1, 2);
          g.lineTo(-2, 1.4); g.quadraticCurveTo(-5, wing + .58, -15, wing); g.fill(); g.restore();
        }
      }
      let view;
      return {
        paint(g, W, H, t, s, section) {
          if (!view || view.W !== W || view.H !== H) view = terrain(W, H);
          const { c, waves, point, headland, top, gauze, rain } = view;
          const rich = s.budget === 2, storm = s.storm;
          const swell = .7 + .25 * storm + .05 * s.energy;
          if (mir) { g.translate(W, 0); g.scale(-1, 1); }
          g.drawImage(c, 0, 0);
          const horizon = H * sea;
          g.globalAlpha = .15 * storm;
          g.fillStyle = "#031329"; g.fillRect(0, 0, W, H);
          g.globalAlpha = .25 + .22 * s.hold + .16 * sin(t * .42 + turn);
          glow(g, light * W, horizon - H * .061, W * .34, H * .15, "#ffdebe99", "#fbd8b600");
          // Phase is absolute. The farthest line disappears into mist and
          // reforms at the water's edge as the next one is already coming in.
          const count = rich ? 7 : 4;
          const phase = t / period + turn;
          for (let i = 0; i < count; i++) {
            const j = floor(phase) - i;
            const p = (frac(phase) + i) / count, w = waves[j & 1];
            const depth = (.055 + 1.129 * p * p) * (.93 + .058 * swell + .016 * sin(j * 2.56));
            const width = W * (1.16 + .089 * sin(.39 * t + j));
            g.globalAlpha = ease(p * 2.41) * ease((1 - p) * 9) * (.43 + storm * .28 + .111 * sin(j * 7.16));
            g.drawImage(w.img, (W - width) * (.46 + .25 * cos(j * 4.19)), horizon + w.a * H * depth, width, w.b * H * depth);
          }
          const high = 1 + .044 * sin(phase * TAU) + .022 * sin(t * .46) + .058 * (storm - .5);
          g.globalAlpha = .79 + .13 * sin(phase * TAU + .91);
          g.drawImage(waves[0].img, -W * .02, horizon + waves[0].a * H * high, W * 1.04, waves[0].b * H * high);
          g.fillStyle = "#fff2dd";
          for (let i = 0; i < (rich ? 66 : 22); i++) {
            const f = frac(i * .618 + .019), x = light + .081 * sin(i * 57.76) + .006 * sin(t * .75 + i);
            g.globalAlpha = .74 * (.51 + .49 * sin(i * 3.17 + t * (2 + 2 * f))) ** 3;
            g.fillRect(x * W, horizon + (f * .22 + .003 * cos(i + t)) * H, 3 + 10 * f, .68 + f);
          }
          g.globalAlpha = 1;
          g.drawImage(headland, 0, top);
          g.globalAlpha = .31 + storm * .52;
          g.drawImage(gauze, W * (-.22 + .19 * sin(t * .092 + turn)), horizon - H * .153, W * 1.48, H * .268);
          g.globalAlpha = .99;
          const pulse = .29 + .67 * max(0, cos(phase * TAU + 1.7)) ** 7 + .04 * s.hit;
          const [x, y] = point;
          g.globalAlpha = pulse;
          glow(g, x, y, 44, 37, "#ff5920de", "#fb3b0800");
          glow(g, x, y, 73, 2.8, "#ffb98aed", "#ff613300");
          g.fillStyle = "#fff3c8"; g.fillRect(x - 3.4, y - 2, 6.8, 4);
          g.globalAlpha = .78;
          petrels(g, W, H, t, storm);
          if (rich && storm > .15) {
            g.globalAlpha = (storm - .15) * .51;
            const dy = t * (wind * 48), dx = -dy * .31;
            for (let i = (dx % 512) - 512; i < W; i += 512) {
              for (let j = (dy % 512) - 512; j < H; j += 512) g.drawImage(rain, i, j);
            }
          }
        },
        drop() { view = null; },
      };
    },
  }));
})();
