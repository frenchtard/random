// Godzilla · OVERKILL. A different toy for each delivery. All drawings run on
// song time. The same painter can be called in any order, with or without type.
Show.tailor((kit) => {
  "use strict";
  const { TAU, dice, board, plate, clamp, lerp } = kit;
  const { sin, cos, min, max, exp, PI } = Math;
  const ink = "#100923", milk = "#fff3d4", lime = "#d5ff18";
  const ease = (u) => (u = clamp(u), u * u * (3 - 2 * u));
  const mod = (x, n = 1) => ((x % n) + n) % n;
  const span = (w) => w.sung ?? w.text;
  const noise = (i) => mod(sin(i * 42.513 + 3.2) * 11285.5);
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
  function disc(g, c, x, y, r, stroke) {
    g.beginPath(); g.arc(x, y, r, 0, TAU);
    if (stroke) { g.strokeStyle = c; g.lineWidth = stroke; g.stroke(); }
    else { g.fillStyle = c; g.fill(); }
  }
  function stops(v, colors) {
    colors.forEach((c, i) => Array.isArray(c) ? v.addColorStop(...c) : v.addColorStop(i / (colors.length - 1), c));
    return v;
  }
  const shade = (g, y, h, ...c) => stops(g.createLinearGradient(0, y, 0, y + h), c);
  const radial = (g, x, y, r, ...c) => stops(g.createRadialGradient(x, y, 0, x, y, r), c);
  function gleam(g, x, y, r, c = "#ffffff") {
    if (r <= 0) return;
    disc(g, radial(g, x, y, r, c + "ee", c + "33", c + "00"), x, y, r);
    g.save(); g.translate(x, y);
    g.beginPath(); g.moveTo(0, -r);
    g.quadraticCurveTo(0, 0, r, 0); g.quadraticCurveTo(0, 0, 0, r);
    g.quadraticCurveTo(0, 0, -r, 0); g.quadraticCurveTo(0, 0, 0, -r);
    g.fillStyle = c; g.fill(); g.restore();
  }

  // The rays move around the object. No state persists across cuts or a seek.
  function rays(g, x, y, d, n, t, c, inner = 0, twist = 0) {
    g.save(); g.translate(x, y); g.rotate(t); g.fillStyle = c;
    for (let i = 0; i < n; i++) {
      const a = TAU / n, k = d * (inner + noise(i) * inner * 0.6);
      g.beginPath(); g.moveTo(k, 0);
      if (twist) g.quadraticCurveTo(d * 0.27, d * twist, d, 0);
      else g.lineTo(d, 0);
      g.lineTo(d, d * a * 0.44);
      if (twist) g.quadraticCurveTo(d * 0.27, d * (twist + a * 0.12), k * cos(a * 0.44), k * sin(a * 0.44));
      g.closePath(); g.fill(); g.rotate(a);
    }
    g.restore();
  }

  function confetti(g, W, H, t, k, round) {
    const m = min(W, H);
    for (let i = 0; i < 26 + round * 8; i++) {
      const x = W * mod(noise(i) + 0.072 * sin(t * 2 + i)), y = H * mod(noise(i + 89) + t * (0.14 + 0.15 * noise(i + 4)));
      if (i % 5 === 0) gleam(g, x, y, m * 0.08 * (0.5 + 0.5 * sin(i + t * 5)));
      else {
        g.save(); g.translate(x, y); g.rotate(t * 1.8 + i); g.scale(m / 500, m / 500);
        const w = 5 * sin(i + t * 4);
        rect(g, ["#ff3356", "#f7ab26", "#fffbe1", "#57fafa"][i % 4], -w, -11, 2 * w, 22 + k * 5); g.restore();
      }
    }
  }

  function eclipse(g, W, H, t, k, round) {
    const d = max(W, H), m = min(W, H), x = W / 2, y = H * 0.46;
    const r = min(W * 0.39, H * 0.37) * (1 + 0.026 * k + 0.026 * cos(t * 2.4));
    const flare = ["#ff8b22", "#f93167", "#52eeff"][round];
    rect(g, radial(g, x, y, d * 0.72, flare, "#571679", "#1a0d43", "#03051a"), 0, 0, W, H);
    for (let i = 0; i < 98; i++) {
      const a = mod(noise(i) + t * 0.009) * W, b = noise(i + 62) * H;
      if (i % 12) disc(g, "#fff6d8ba", a, b, (0.0007 + noise(i + 29) * 0.0026) * m);
      else gleam(g, a, b, m * 0.043 * (1 + sin(i + 3 * t)) / 2);
    }
    g.save(); g.translate(x, y); g.rotate(-0.31 + 0.07 * sin(t));
    for (let near = 0; near < 2; near++) {
      for (let i = 0; i < 5; i++) {
        const a = r * (1.22 + 0.09 * i), b = r * (0.31 + 0.048 * i);
        g.beginPath(); g.ellipse(0, 0, a, b, 0, near ? 0 : PI, near ? PI : TAU);
        g.strokeStyle = ["#fffbdd", "#fda871", "#fff4b7aa", "#ffae6f70", "#fff9ff77"][i];
        g.lineWidth = (i === 1 ? 0.039 : 0.009) * r; g.stroke();
        const theta = t * (0.6 + i * 0.18) + i * 2;
        if ((sin(theta) > 0) === !!near) gleam(g, a * cos(theta), b * sin(theta), r * 0.125);
      }
      if (!near) {
        disc(g, radial(g, 0, 0, r * 1.47, "#ffe46300", [0.61, "#ffe18b"], [0.7, flare], flare + "00"), 0, 0, r * 1.47);
        disc(g, shade(g, -r, 2 * r, "#fff9ba", flare, "#ed217a"), 0, 0, r);
        disc(g, radial(g, 0, -r * 0.44, 1.45 * r, "#050625", "#370d51", flare), r * (0.10 + 0.057 * cos(t)), -0.07 * r, r * 0.949);
        disc(g, "#fff4cb99", 0, 0, r, 0.009 * r);
        gleam(g, -0.87 * r, -0.49 * r, r * (0.38 + k * 0.4), "#fff5ab");
      }
    }
    g.restore();
    // Fast streaks at a fixed angle, so the sky has its own sense of speed.
    for (let i = 0; i < 3 + round; i++) {
      const a = mod(t * 0.44 + i * 0.19), X = W * (1.2 - a * 1.4), Y = H * mod(i * 0.42 + a * 0.4);
      poly(g, "#fffadaaa", X, Y, X + m * 0.39, Y - m * 0.175, X, Y + m * 0.004);
    }
  }

  function vapor(g, W, H, t, k, round) {
    const m = min(W, H), d = max(W, H);
    rect(g, shade(g, 0, H, "#160933", "#8c1dda", "#fa41ad", "#421285"), 0, 0, W, H);
    rays(g, W * 0.5, H * 0.54, d, 11, -t * 0.32, "#3b045b40", 0, 0.36);
    for (let i = 0; i < 29; i++) {
      const r = m * (0.016 + 0.128 * noise(i + 26) ** 3) * (1 + k * 0.08);
      const x = W * noise(i) + sin(i * 7 + t * 1.6) * m * 0.048;
      const y = H * (1.2 - 1.4 * mod(i * 0.71 + t * (0.065 + 0.1 * noise(i + 16))));
      const c = i % 4 === 1 ? "#ffb9e8" : "#b0ffff";
      disc(g, radial(g, x, y, r, "#feabff15", [0.7, "#b248f326"], [0.94, "#4e046eb8"], c), x, y, r);
      g.beginPath(); g.arc(x, y, r * 0.76, 3.69, 4.77); g.strokeStyle = "#fffbdccd"; g.lineWidth = r * 0.104; g.stroke();
      disc(g, c, x + r * 0.44, y + r * 0.56, r * 0.094);
    }
    // A lip of fluorescent slime at each edge. Each drop has its own period.
    for (let j = 0; j < 2; j++) {
      g.save(); if (j) { g.translate(W, H); g.rotate(PI); }
      const c = round === 2 ? "#fdc32a" : lime;
      for (let i = 0; i < 11; i++) {
        const x = (i + 0.32) * W / 11, w = W / 11, r = w * (0.16 + 0.17 * noise(i));
        const y = H * (0.06 + (0.03 + noise(i + 37) * 0.115) * (0.68 + 0.32 * sin(t * 2.5 + i) + k * 0.07));
        g.beginPath(); g.moveTo(x - w, 0); g.bezierCurveTo(x + r, 0, x - r * 1.3, y - 2 * r, x - r, y);
        g.arc(x, y, r, PI, 0, true); g.bezierCurveTo(x + r, y - r, x - r * 0.2, 0, x + w, 0);
        g.fillStyle = c; g.fill(); disc(g, "#ffffffc2", x - r * 0.3, y, r * 0.28);
      }
      rect(g, c, 0, 0, W, H * 0.019); g.restore();
    }
  }
  // Hard candy. The two halves hinge at the same crease. The saliva stretches
  // between the moving fangs and lower gum, leaving the centre open for type.
  function grill(g, x, y, w, t, k, round) {
    const ink = "#200720", white = "#fffef8", { sin, cos } = Math;
    const kick = Math.min(1, k), breath = sin(t * 3.2);
    const open = .092 * kick + .018 * breath;
    const ruby = round === 1 ? "#ff3206" : round === 2 ? "#e514ad" : "#fc0c4e";
    const glow = round === 1 ? "#ff9561" : round === 2 ? "#ff70e7" : "#ff6483";
    const paths = grill.paths || (grill.paths = new Map());
    function paint(d, c, edge, weight) {
      if (!paths.has(d)) paths.set(d, new Path2D(d));
      const p = paths.get(d);
      if (c) { g.fillStyle = c; g.fill(p); }
      if (edge) { g.lineWidth = weight; g.strokeStyle = edge; g.stroke(p); }
    }
    function shine(x, y, size, phase) {
      const r = size * (.18 + .82 * Math.pow((1 + cos(5 * t + phase)) / 2, 4) + .21 * kick);
      g.save(); g.translate(x, y); g.rotate(.20 * sin(t * 3 + phase)); g.scale(r, r);
      paint("M0 -1.35 Q.06 -.06 .83 0 Q.06 .06 0 1.35 Q-.06 .06 -.83 0 Q-.06 -.06 0 -1.35", white);
      g.restore();
    }
    function grad(x1, y1, x2, y2, ...colors) {
      const ramp = g.createLinearGradient(x1, y1, x2, y2);
      colors.forEach((c, i) => ramp.addColorStop(i / (colors.length - 1), c));
      return ramp;
    }
    function both(draw) {
      for (const side of [1, -1]) {
        g.save(); g.scale(side, 1); draw(side); g.restore();
      }
    }
    const ivory = grad(0, -235, 0, -109, "#341031", "#8180a1", "#d0f0ef", white, "#fff3c1", "#ea9984");
    const bone = grad(0, 100, 0, 215, "#bdf9fc", white, "#ddedf5", "#9d81ab", "#341035");
    const gold = grad(36, -204, 57, -119, "#7b2800", "#ffae0a", "#fff598", "#ffb000", "#a73f00", "#fff567", "#fffbd5", "#ec7d12");
    g.save(); g.translate(x, y); g.scale(w / 1000, w / 1000);
    g.lineJoin = "round"; g.lineCap = "round";
    function hinge(a) { g.translate(0, -62); g.scale(1, a); g.translate(0, 62); }
    const top = 1 + .58 * open, bottom = 1 + open;
    // The soft palate stays in shadow even at full extension.
    paint("M-470 -62 Q-25 -420 470 -62 Q280 352 0 325 Q-280 352 -470 -62Z", "#10071a");
    g.save(); hinge(bottom);
    paint("M-410 -68 Q-388 64 -302 127 Q-155 108 0 137 Q155 108 302 127 Q388 64 410 -68 L385 104 Q0 469 -385 104Z", "#500a39");
    both(() => {
      paint("M-4 160 C38 91 169 90 266 162 L169 241 L-5 236Z", grad(0,101,0,191, "#ff6d97", "#bc115b", "#420734"));
      paint("M47 132 Q115 93 197 132 Q110 107 47 145Z", "#ff91aa");
      paint("M112 117 Q136 113 148 120 Q144 125 112 117", "#ffe4da");
      paint("M315 112 L389 -6 L401 37 L335 170Z", bone, ink, 5);
      paint("M272 156 Q277 101 338 47 Q334 100 367 103 L302 176Z", bone, ink, 5);
      paint("M300 139 Q293 111 328 65 Q302 115 320 129Z", "#acecf5");
      for (let j = 3; j >= 0; j--) {
        g.save(); g.translate(69 * j, -4 * j * j); g.rotate(-.08 * j);
        paint("M0 221 L0 169 Q1 151 15 150 L55 150 Q69 150 70 164 L89 218Z", bone, ink, 5);
        paint("M43 154 Q57 153 65 159 L72 191 L60 193Z", "#64356c6b");
        g.restore();
      }
    });
    const low = "M-483 -62 C-443 -53 -386 75 -260 134 C-156 183 -99 175 0 181 C99 175 156 183 260 134 C386 75 443 -53 483 -62 C420 9 426 111 295 247 C169 380 -169 380 -295 247 C-426 111 -420 9 -483 -62Z";
    paint(low, grad(0, 125, 0, 349, "#6e0036", "#a80c44", ruby, glow, ruby, "#970234", "#3c0330"), ink, 15);
    both(() => {
      paint("M470 -48 C398 24 391 92 233 165 Q326 143 378 89 Q332 161 256 211 C371 162 421 22 470 -48Z", ruby);
      paint("M415 24 Q332 196 104 206 C263 232 371 146 415 24Z", glow);
      paint("M409 72 Q300 331 -2 328 C249 360 363 183 409 72", "#fe7690");
      paint("M319 156 Q283 179 221 195 C250 193 294 176 319 156", "#ffeadc");
      for (let i = 1; i < 9; i++) {
        g.save(); g.translate(i * 32, 217 - i * i * .61); g.rotate(i * .05);
        paint("M0 0 L2 10 Q5 28 0 62 Q0 30 -5 19Z", "#760c3a48");
        paint("M6 17 Q10 26 6 46 L5 37Z", "#ffe4da73");
        g.restore();
      }
    });
    paint("M-281 180 C-180 206 -151 208 -48 201 C44 192 127 224 225 190 C120 255 78 198 -38 226 Q-149 249 -281 180Z", "#ffbdd0");
    paint("M-185 208 Q-128 215 -74 210 L-111 224 Q-158 224 -185 208 M-72 211 Q-49 200 11 210 Q-52 214 -56 223Z M49 210 Q128 223 160 209 Q101 240 47 224Z", white);
    shine(116, 218, 34, 3.6);
    g.restore();

    g.save(); hinge(top);
    both((side) => {
      paint("M299 -138 Q363 -113 439 -74 L392 -17 Q366 -11 355 -55 L313 -36Z", grad(314,-147,383,-34,"#533255","#a9d8e6","#bc8ea8"), ink, 6);
      paint("M347 -124 Q344 -76 361 -40 Q374 -34 378 -51Z", "#53244799");
      paint("M103 -237 Q180 -237 220 -195 L174 -125 Q159 -114 95 -125 Q88 -126 89 -147Z", ivory, ink, 6);
      paint("M170 -186 Q148 -136 139 -129 L161 -131 L189 -182Z", "#aa526c80");
      const cap = "M0 -219 Q31 -244 130 -234 L99 -144 Q97 -130 84 -130 L13 -130 Q0 -131 0 -145Z";
      paint(cap, side < 0 ? gold : ivory, ink, 6);
      paint("M6 -207 L12 -152 Q17 -139 35 -136 L15 -136 Q6 -137 6 -154Z", "#ffffef");
      paint("M89 -201 L73 -145 L86 -136 Q93 -139 94 -149 L120 -210Z", "#83364e5c");
      if (side < 0) {
        paint("M47 -183 L66 -164 L47 -144 L27 -164Z", "#a9f6fc", "#6a2408", 5);
        paint("M47 -183 L46 -164 L27 -164Z M46 -164 L47 -144 L66 -164Z", white);
        shine(48, -170, 45, 2.5);
      }
      const fang = "M170 -203 Q250 -220 326 -141 Q274 -73 279 38 C213 -4 183 -97 170 -203Z";
      paint(fang, grad(240,-190,223,31,"#543257","#ccedf6", white,"#fff4bf","#e58e78"), ink, 8);
      paint("M299 -144 Q261 -77 273 27 C250 -17 239 -92 264 -138Z", grad(0,-153,0,15, "#3d1c5f", "#77b7dc","#f6d69d"));
      paint("M200 -135 Q218 -42 265 15 Q228 -44 221 -132Z", "#fffefa");
    });
    const high = "M-483 -62 C-426 -71 -375 -121 -308 -209 C-219 -326 -151 -372 -37 -295 Q0 -273 37 -295 C151 -372 219 -326 308 -209 C375 -121 426 -71 483 -62 C379 -54 319 -136 243 -166 Q133 -221 46 -194 Q0 -182 -46 -194 Q-133 -221 -243 -166 C-319 -136 -379 -54 -483 -62Z";
    paint(high, grad(0,-339,0,-88,"#60043b", ruby, glow, ruby,"#aa003b","#740035","#380630"), ink, 16);
    both(() => {
      paint("M91 -316 C164 -354 250 -273 272 -245 Q159 -343 91 -316", "#ff8ae5");
      paint("M0 -265 C80 -258 119 -414 302 -199 Q168 -320 102 -258 Q42 -225 0 -265", glow);
      paint("M28 -257 Q175 -370 264 -232 C149 -355 123 -252 28 -257Z", "#ffbdc5");
      paint("M102 -292 Q144 -317 193 -286 Q149 -296 110 -278Z M202 -282 Q234 -270 245 -250 Q217 -272 206 -271Z M69 -270 L93 -286 L93 -271Z", white);
      paint("M10 -214 Q169 -264 278 -158 Q147 -236 10 -214", "#74002c");
      paint("M451 -66 Q368 -91 288 -197 Q376 -121 451 -66", glow);
      paint("M332 -150 Q365 -132 392 -105 Q347 -129 332 -150", white);
      for (let i = 0; i < 7; i++) {
        g.save(); g.translate(71 + i * 27, -235 - 20 * sin(i * .49)); g.rotate((i - 3) * .17);
        paint("M0 10 Q7 -11 1 -22 Q17 -6 0 10", "#a0003429");
        g.restore();
      }
      paint("M2 -248 Q16 -221 4 -203 Q43 -218 58 -245 Q25 -225 2 -248", "#93033699");
    });
    shine(161,-297,57,1.3); shine(-204,-282,23,4.1);
    g.restore();

    both((side) => {
      const tip = 100 * top - 62, chin = 200 * bottom - 62;
      const bend = 272 + 12 * sin(7 * t + side) + side * 4;
      g.beginPath(); g.moveTo(277, tip - 6);
      g.quadraticCurveTo(bend, 80, 259, chin + 14);
      g.lineWidth = 6; g.strokeStyle = "#78d8fa8a"; g.stroke();
      g.lineWidth = 2.6; g.strokeStyle = white; g.stroke();
      const bead = (t * .91 + .45 * side + 1) % 1;
      const a = 1 - bead;
      const bx = a*a*277 + 2*a*bead*bend + bead*bead*259;
      const by = a*a*(tip-6) + 2*a*bead*80 + bead*bead*(chin+14);
      g.save(); g.translate(bx, by); g.rotate(.20);
      const r = 1.25 * sin(Math.PI * bead);
      if (r > .01) {
        g.scale(r, r);
        paint("M0 -16 C2 -6 6 -4 6 1 C6 9 -6 9 -6 1 C-6 -4 -2 -6 0 -16Z", "#99f2ffb5", white, 1.35);
        paint("M-2 -2 Q-6 2 -1 4Z", white);
      }
      g.restore();
      shine(bx, by, 15, side * 2);
    });
    g.restore();
  }
  // Lacquered eight-ball. The fuse and its sparks are evaluated in song time.
  function bomb(g, x, y, w, t, k, round) {
    const { sin, cos, PI } = Math, black = "#070416", white = "#fbfff7";
    const bob = sin(t * 3.2), hot = (1 + sin(t * 12.7)) / 2;
    function tint(grad, pairs) {
      for (let i = 0; i < pairs.length; i += 2) grad.addColorStop(pairs[i], pairs[i + 1]);
      return grad;
    }
    const beam = (a,b,c,d, ...p) => tint(g.createLinearGradient(a,b,c,d),p);
    const pool = (a,b,r, ...p) => tint(g.createRadialGradient(a,b,0,a,b,r),p);
    function paint(c, line, size) {
      if (c) { g.fillStyle = c; g.fill(); }
      if (line) { g.lineWidth = size; g.strokeStyle = line; g.stroke(); }
    }
    function oval(cx,cy,rx,ry,c,turn=0,line,size) {
      g.beginPath(); g.ellipse(cx,cy,rx,ry,turn,0,2*PI); paint(c,line,size);
    }
    function curve(c, line, size, a, b, ...v) {
      g.beginPath(); g.moveTo(a,b);
      for (let i=0; i<v.length; i+=6) g.bezierCurveTo(...v.slice(i,i+6));
      paint(c,line,size);
    }
    function shine(a,b,r,theta) {
      g.save(); g.translate(a,b); g.rotate(theta);
      oval(0,0,r,r,pool(0,0,r,0,"#ffffff",.2,"#b2f6ff8c",1,"#67b1ff00"));
      g.beginPath(); g.moveTo(0,-r);
      const e = .04*r, d = .096*r;
      g.bezierCurveTo(e,-d,d,-e,r,0); g.bezierCurveTo(d,e,e,d,0,r);
      g.bezierCurveTo(-e,d,-d,e,-r,0); g.bezierCurveTo(-d,-e,-e,-d,0,-r);
      paint(white); g.restore();
    }

    g.save(); g.translate(x,y); g.scale(w/400,w/400);
    g.lineJoin = g.lineCap = "round";
    // The top edge reflects a cool lightbox, the underside a strip of green floor.
    oval(0,0,200,200,black);
    oval(0,0,195,195,beam(-82,-197,80,197,0,"#f8feff",.24,"#668ff9",.42,"#100630",.7,"#100630",.92,"#bcff32",1,"#fbff91"));
    oval(0,0,192,192,pool(0,0,193,0,"#090619",.56,"#090619",.78,"#14102c",.935,"#2d2961",.968,"#131235",1,"#040612"));
    oval(0,0,191,191,pool(-97,-181,225,0,"#97b6ff",.3,"#444795",.51,"#3029649f",1,"#1b0e3700"));
    oval(0,0,191,191,pool(155,-137,133,0,"#ffaf3d",.31,"#fb604976",.63,"#fc228d32",1,"#ff529300"));
    curve(beam(0,109,0,192,0,"#53ff6d00",.57,"#39e68a5c",.94,"#baff15f7",1,white),null,0,
      -189,17,-156,162,100,188,187,27,147,244,-153,244,-189,17);
    curve("#baff0d",null,0,-184,40,-166,110,-124,134,-66,164,-119,148,-177,102,-184,40);
    curve("#e9ffad",null,0,110,148,142,123,166,110,181,54,170,113,123,147,110,148);

    g.save(); g.rotate(.056*bob+.032*k);
    const light = beam(-109,-180,-69,-73,0,white,.42,"#c1e0ff",.68,"#87b1ffbf",1,"#4178ea00");
    curve(light,null,0,-154,-71,-140,-138,-60,-186,7,-170,-56,-162,-80,-129,-99,-86,-124,-88,-137,-83,-154,-71);
    curve(light,null,0,-174,-30,-173,-65,-150,-112,-123,-130,-146,-102,-160,-73,-162,-49,-166,-46,-170,-37,-174,-30);
    curve(white,null,0,-137,-122,-100,-170,-20,-190,18,-181,-40,-182,-95,-157,-137,-122);
    curve("#ffe495",null,0,120,-141,146,-128,171,-95,178,-58,156,-83,172,-94,120,-141);
    curve("#a1e6ff",null,0,-183,-16,-190,32,-156,82,-157,82,-168,66,-189,39,-183,-16);
    oval(-69,-123,19,4,"#9ebcff94",-.74);
    oval(-46,-139,6,2.4,white,-.5);
    shine(-119,-127,23+10*hot,.23+bob*.1);
    shine(-145,-98,8+4*(1-hot),.12);
    g.restore();

    // Studs follow the foreshortening of the shell.
    const nickel = beam(0,-9,0,8,0,white,.32,"#717bac",.52,"#100e23",.84,"#92a9cb",1,white);
    for (let i=-3; i<=3; i++) {
      const a=i*.39;
      g.save(); g.translate(169*sin(a),163*cos(a)); g.rotate(-a);
      oval(0,1.8,11,7.3,black);
      oval(0,0,9,6,nickel);
      oval(-1,-2,5,1.7,white);
      oval(1,3,5,1.3,"#81ff43");
      g.restore();
    }
    shine(116,142,12+9*k,-.22);

    g.save(); g.rotate(.3);
    const chrome = beam(-50,0,50,0,0,"#131330",.1,"#6b78ac",.19,white,.26,"#b1ceff",.36,"#5864ad",.48,"#131022",.59,"#252339",.78,"#96889b",.85,"#fff8cb",.94,"#fb7638",1,"#2d1435");
    oval(0,-175,65,21,"#020410a0");
    oval(0,-195,56,10,black);
    for (const [rad,h,top] of [[56,12,-194],[46,27,-217],[51,8,-223]]) {
      g.beginPath(); g.moveTo(-rad,top);
      g.bezierCurveTo(-rad,top+14,rad,top+14,rad,top);
      g.lineTo(rad,top+h); g.bezierCurveTo(rad,top+h+17,-rad,top+h+17,-rad,top+h);
      g.closePath(); paint(chrome,black,4);
    }
    oval(0,-223,51,11.5,"#babbed",0,black,4);
    oval(0,-223,46,8,chrome);
    oval(0,-223,23,6,black);
    for (let i=-3;i<=3;i++) {
      const a=i*.39;
      oval(39*sin(a),-203+11*cos(a),3.7*cos(a),3.8,black);
      oval(39*sin(a)-.5,-204+11*cos(a),2.5*cos(a),1.6,white);
    }
    shine(-25,-208,14+9*k,.19);
    g.restore();
    // Spiral-wound rope. Each strand falls on the same cubic as its shadow.
    const X = 172 + 7*cos(t*4.2), Y = -266 + bob*8 - 7*k;
    const ax = 81 + bob*7, ay = -289, bx = 126, by = -314 - 10*k;
    g.save(); g.rotate(.3);
    g.beginPath(); g.moveTo(-100,-400); g.lineTo(100,-400); g.lineTo(100,-242);
    g.bezierCurveTo(95,-211,-95,-211,-100,-242); g.closePath(); g.clip();
    g.rotate(-.3);
    for (const [line,size] of [[black,30],["#a4440f",22],["#ed9a2c",16],["#ffdd67",7]]) {
      curve(null,line,size,66,-214,ax,ay,bx,by,X,Y);
    }
    for (let i=1;i<13;i++) {
      const s=i/13, u=1-s;
      const pos = (a,b,c,d) => u*u*u*a + 3*u*s*(u*b + s*c) + s*s*s*d;
      const vel = (a,b,c,d) => u*u*(b-a) + 2*u*s*(c-b) + s*s*(d-c);
      g.save(); g.translate(pos(66,ax,bx,X),pos(-214,ay,by,Y));
      g.rotate(Math.atan2(vel(-214,ay,by,Y),vel(66,ax,bx,X)));
      curve(null,"#652008",3.3,-4,-11,6,-6,9,7,5,11);
      curve(null,"#fff9a6",3,-7,-9,-5,-9,-1,-5,0,-2);
      g.restore();
    }
    g.restore();
    // Different lifetimes keep the fountain alive between words.
    g.translate(X,Y);
    oval(0,0,104,104,pool(0,0,104,0,white,.2,"#ffea21",.55,"#ff8b009f",1,"#ff660000"));
    for (let i=0;i<34+round*4;i++) {
      const u=((t*(1.15+.24*(i%6))+i*.618)%1+1)%1, a=i*2.39+round;
      const r=(70+68*(.5+.5*cos(i*67))+k*11)*u, h=67*u*u;
      const px=cos(a)*r, py=sin(a)*r+h;
      const len=(.21+.16*sin(i))*(1-u)*2;
      g.beginPath(); g.moveTo(px*(1-len),py-len*(py+h)); g.lineTo(px,py);
      g.lineWidth=1+3*(1-u);
      g.strokeStyle=i%2?"#f55200":"#bd280b"; g.stroke();
      oval(px,py,3*(1-u)+.9,3*(1-u)+.9, i%3===0 ? white : "#ffda25");
      if (i%6===0) shine(px,py,11*(1-u)+2,a);
    }
    for (const [n,c] of [[1,"#f63b07"],[.78,"#ffae00"],[.56,"#fffa40"],[.42,white]]) {
      g.beginPath();
      for (let j=0;j<28;j++) {
        const a=j*PI/14+.24*bob;
        const r=n*(j%2 ? 18+7*k : 52+18*sin(89*j+17*t)+15*k);
        g.lineTo(cos(a)*r,sin(a)*r);
      }
      g.closePath(); paint(c);
    }
    shine(0,0,55+8*hot,.43);
    g.restore();
  }
  // A candy-apple speed record attempt. All the motion, including the
  // afterburners, is a function of song time so scrubbing works both ways.
  function jet(g, x, y, w, t, k, round) {
    const ink = "#231027", white = "#fffae5", trim = ["#ffd933","#9cffff","#fff4d5"][(round || 0) % 3];
    const chrome = ["#19244d","#80c4fc","#ffffff","#92bfee","#1e2947","#09152f","#ffa460","#ffffdd","#495472","#201737"];
    const red = ["#ffbea0","#ff4528","#ff1607","#ee0022","#ae0029","#680021","#400c28","#ed3539"];
    const wash = (a,b,c,d,colors) => {
      const grad = g.createLinearGradient(a,b,c,d);
      colors.forEach((v,i) => grad.addColorStop(i / (colors.length-1),v));
      return grad;
    };
    // Only literal shapes enter this cache. Animate with transforms.
    const paths = jet.paths || (jet.paths = new Map());
    function paint(d, fill, line, width=3) {
      let p = paths.get(d);
      if (!p) { p = new Path2D(d); paths.set(d,p); }
      if (fill) {g.fillStyle=fill; g.fill(p);}
      if (line) {g.strokeStyle=line; g.lineWidth=width; g.stroke(p);}
      return p;
    }
    function glint(a,b,s) {
      g.save(); g.translate(a,b); g.scale(s,s);
      paint("M-1 0Q-.07 -.046 0 -.84Q.025 -.047 1 0Q.045 .022 0 .84Q-.034 .025 -1 0", "#ffffef");
      g.restore();
    }
    function flame(a,b,s) {
      g.save(); g.translate(a,b); g.scale(s,s);
      const pulse = .9+.09*Math.sin(t*46)+.41*k;
      g.scale(pulse,1+.12*k);
      const halo = g.createRadialGradient(-45,0,1,-45,0,225);
      halo.addColorStop(0,"#fffe8a"); halo.addColorStop(.31,"#ff7519bc"); halo.addColorStop(1,"#ff520000");
      g.save();g.scale(2,.76); g.fillStyle=halo;g.fillRect(-270,-225,450,450);g.restore();
      paint("M8 -42L-377 -58L-249 -34L-790 -18L-414 -5L-922 15L-302 24L-423 36L-143 32L-263 63L10 42Z",
        wash(-710,0,-13,0,["#ff4a0000","#ff33009e","#ff6f00","#fff730"]));
      paint("M20 -34L-161 -34L-80 -23L-468 -12L-307 0L-556 6L-118 20L-249 34L22 32Z",
        wash(-491,0,-15,0,["#fff01a00","#ffda00","#fffebe","#ffffff"]));
      for(let i=0;i<4;i++){
        const f=(t*2+i*.25)%1;
        g.save();g.translate(-330*f,0);g.scale(1-f*.47,1-f*.5);
        paint("M0 -21 Q-34 0 -89 0 Q-34 2 0 21 Q-24 0 0 -21","#fffddb9c");
        g.restore();
      }
      for(let i=0;i<13;i++) {
        const f=(t*(1+.11*(i%4))+.283*i)%1;
        g.fillStyle=i%3?"#fff8b6":"#ff8b24";
        g.fillRect(-560*f, (31+17*Math.sin(i*7)+f*50)*(i%2?1:-1),-13-40*f,3*(1-f));
      }
      g.restore();
    }
    g.save(); g.translate(x,y); g.scale(w/1000,w/1000);
    g.rotate(-.30+.018*Math.sin(5*t)-.023*k);
    g.lineJoin="round";
    // Swept port wing, stabilizer and fin.
    paint("M-124 -30L-260 -154L-222 -158L146 -48Z",wash(0,-158,0,-46,red),ink,5);
    paint("M-243 -155L-221 -158L100 -62L-125 -103Z",white);
    flame(-431,6,1);
    paint("M-410 -24L-500 -101L-455 -103L-251 -47Z",wash(0,-102,0,-32,red),ink,5);
    paint("M-357 -40L-452 -223L-365 -220Q-204 -95 -45 -66L-75 -30Z",wash(-444,-235,-308,-51,red),ink,5);
    paint("M-444 -219L-366 -216L-339 -195L-430 -194Z",trim);
    paint("M-424 -182L-368 -62L-399 -163Z",white);
    paint("M-398 -124L-229 -115L-204 -103L-391 -106Z",white);
    paint("M-375 -126A43 43 0 1 0 -289 -126A43 43 0 1 0 -375 -126Z","#151c39",white,6);
    paint("M-330 -160L-322 -137L-297 -136L-317 -122L-311 -97L-332 -112L-353 -97L-346 -122L-366 -137L-341 -137Z",trim);
    paint("M-445 -34L-349 -43L-337 61L-445 48Z",wash(0,-36,0,48,chrome),ink,5);
    paint("M-444 -29Q-461 6 -444 46Q-430 12 -444 -29Z",white);
    for(let i=0;i<5;i++){
      g.save();g.translate(-426+13*i,0);
      paint("M-1 -34Q10 1 0 47",null,"#290d30",5);
      g.restore();
    }
    // Teardrop bubble canopy.
    paint("M-128 -46Q10 -206 224 -49Z",wash(0,-117,4,-47,["#feffe6","#14ecff","#3069c4","#1b1b50","#0f0610"]),ink,6);
    paint("M-61 -83Q24 -141 137 -94Q30 -111 -61 -83",white);
    paint("M-28 -99Q-2 -83 3 -60L-13 -59Q-15 -83 -37 -96Z","#111936");
    paint("M103 -104Q130 -100 171 -64L152 -67Z","#fff7b2c4");
    const shell=paint("M-408 -43C-211 -54 84 -107 320 -55Q432 -33 550 0C440 36 311 81 126 86Q-72 92 -406 59Q-366 6 -408 -43Z",
      wash(0,-76,0,90,red),ink,6);
    g.save();g.clip(shell);
    paint("M-396 -36Q-91 -80 126 -73Q-156 -58 -372 -27Z",white);
    paint("M-360 -26Q34 -72 297 -50L180 -38Q49 -52 -360 -26Z","#ffbaa399");
    paint("M-400 46Q-93 84 190 73L-228 74Z","#ff8954a6");
    paint("M-416 -6L-45 -24L-72 -2L173 -12L-132 29L-110 9L-410 24Z",trim,ink,3);
    // Checker band follows the round shoulder of the body.
    g.save(); g.transform(1,-.046,0,1,-256,0);
    g.fillStyle=white;g.fillRect(0,-82,111,170);
    g.fillStyle="#131329";
    const rows=[-74,-53,-31,-4,23,48,68,82];
    for(let j=0;j<7;j++)for(let i=j%2;i<4;i+=2)
      g.fillRect(i*27.75,rows[j],27.8,rows[j+1]-rows[j]);
    g.fillStyle=wash(0,-82,0,88,["#4e020949","#ffffff66","#ffe7d500","#00002480","#190023d7"]);
    g.fillRect(0,-82,111,170); g.restore();
    for(let i=0;i<4;i++){
      g.save();g.translate(182+i*18,-24);
      paint("M0 0L11 0L20 21L11 21Z",ink);
      paint("M11 0L20 21",null,"#ffcf95",2);g.restore();
    }
    // Tapered bands of reflected sky and ground on the chrome nose.
    const nose = paint("M277 -88Q343 -19 288 98L574 26L575 -88Z",wash(0,-50,0,60,chrome),ink,5);
    g.save();g.clip(nose);
    paint("M282 -31L556 1L286 -6Z","#fffaf5");
    paint("M289 1L550 0L295 29Z","#14182f");
    paint("M295 45L550 0L308 22Z","#ffc881");
    paint("M290 53L550 0L298 37Z","#fffed0");
    g.restore();
    paint("M244 -68Q299 7 246 82",null,trim,19);
    paint("M266 -68Q322 7 267 82",null,ink,5);
    const flash = (t * .76 % 1) * 1420 - 665;
    g.fillStyle = wash(flash,-70,flash+165,-12,["#fff6dc00","#fff6dc45","#fff6dc00"]);
    g.fillRect(-431,-88,990,115);
    g.restore();
    paint("M-336 32L-473 119L-402 121L-162 53Z",wash(-361,42,-359,133,red),ink,5);
    // Starboard wing and its own booster.
    paint("M-228 41Q-77 12 184 29L-216 81Z","#26032499");
    const wing = paint("M-138 36L-326 229L-247 227Q5 136 169 35Z",wash(-105,42,-66,188,red),ink,6);
    g.save();g.clip(wing);
    paint("M-238 218Q-19 131 166 32L93 36Z",wash(23,94,32,115,chrome));
    paint("M-156 51L-118 48L-311 222Z","#ffb290");
    paint("M-282 166L-58 162L-92 183L-301 186Z",trim);
    paint("M-252 137L-2 133L-26 144L-263 148Z",white);
    paint("M-236 145L-92 32M-53 40L-173 130L-61 129",null,"#5b041c70",2);
    paint("M-185 110L-135 63L82 43Z","#ffc1ad99");
    g.restore();
    flame(-375,214,.48);
    const booster = paint("M-376 197L-305 191Q-233 177 -140 202Q-232 242 -304 237L-374 235Z",
      wash(0,186,3,242,chrome),ink,5);
    g.save();g.clip(booster);
    paint("M-345 195Q-330 220 -344 235L-259 235L-210 222L-210 189L-302 189Z",wash(0,186,0,235,red));
    paint("M-335 198L-199 196L-307 202Z",white);
    for (let i=0;i<3;i++) {
      g.fillStyle=ink;
      g.fillRect(-370+i*8,193,3,44);
    }
    g.restore();
    glint(311,-34,19+14*Math.sin(t*7)+18*k);
    glint(-340,-159,9+8*Math.cos(8*t));
    glint(63,-110,16+7*Math.cos(t*9));
    glint(-199,196,13+7*Math.sin(t*8));
    g.restore();
  }
  // Grille centre .335w, radius .165w. The plug and the ball both meet
  // the floor at −.145 radians with the centre .1166w above the floor.
  function mic(g,x,y,w,t,k,round) {
    const black = "#070917", glint = "#fffdf2", red = ["#ff5545","#fe9422","#ff334c"][(round||0)%3];
    const chrome = ["#3c475d","#c0edff","#fffef8","#779bbd","#1c2038","#080a1b",red,"#fff9c6","#431e34"];
    function band(y1,y2,inks=chrome,skew=0) {
      const grad=g.createLinearGradient(0,y1,skew,y2);
      inks.forEach((v,i)=>grad.addColorStop(i/(inks.length-1),v));
      return grad;
    }
    function coat(shape,fill,line=black,width=4) {
      const path=typeof shape==="string"?new Path2D(shape):shape;
      if(fill){g.fillStyle=fill;g.fill(path);}
      if(line){g.strokeStyle=line;g.lineWidth=width;g.stroke(path);}
      return path;
    }
    function shine(px,py,size){
      g.save();g.translate(px,py);g.scale(size,size);
      coat("M-1 0Q-.07 -.036 0 -.83Q.025 -.03 1 0Q.045 .022 0 .83Q-.04 .025 -1 0",glint,null);
      g.restore();
    }
    g.save();g.translate(x,y);g.scale(w/1000,w/1000);g.lineJoin="round";
    // A little slack snaps back through the cable on contact.
    const wire = new Path2D(), wave=43*Math.sin(t*4)+48*k;
    wire.moveTo(-629,0);
    wire.bezierCurveTo(-716,0,-801,-137+wave*.6,-1090,-89);
    wire.bezierCurveTo(-1314,-52-wave*.47,-1590,-472+wave,-1900,-313);
    wire.bezierCurveTo(-2156,-182-wave*.83,-2630,-420,-3650,-556);
    coat(wire,null,"#090719",34);coat(wire,null,"#231a29",22);
    g.save();g.translate(0,-9);coat(wire,null,"#785466",4);
    g.translate(0,20);coat(wire,null,"#d02c21",3);g.restore();

    // Cable relief and ferrule, then a soft black tapered barrel.
    coat("M-645 -19L-508 -32L-471 -38L-471 38L-508 32L-645 19Z",
      band(-29,29,["#05041d","#695b72","#221c2e","#060818","#7e2936"]));
    for(let i=0;i<6;i++) {
      const a=-626+i*16,b=18+i*2;
      g.fillStyle=black;g.fillRect(a,-b,7,2*b);
    }
    coat("M-497 -43L-438 -48L-438 48L-497 43Q-505 0 -497 -43Z",band(-46,46));
    const grip=coat("M-451 -51L-28 -73Q51 -74 127 -119L219 -121L219 121L127 119Q51 74 -28 73L-451 51Q-468 0 -451 -51Z",
      band(-73,72,["#090716","#52526a","#292d41","#141429","#080817","#060716","#150519","#6a0a23","#ff7547"]));
    g.save();g.clip(grip);
    coat("M-457 -44L-46 -65Q66 -71 158 -131L158 -64Q83 -45 -456 -29Z",
      band(-77,-34,["#424665","#b5d2ec","#a9d8fa2a"]),null);
    coat("M-449 -39L40 -54L-380 -30Z","#e0f6ff96",null);
    coat("M-451 47L-27 56Q72 58 193 111L193 138L-452 53Z","#fd381c92",null);
    coat("M-426 48L-34 60Q54 62 197 127",null,"#ffab69",3);
    const flash = (t*.56%1)*1120-696;
    const light=g.createLinearGradient(flash,-47,flash+176,0);
    ["#ccf9ff00","#ccf9ff40","#ccf9ff00"].forEach((v,i)=>light.addColorStop(i/2,v));
    g.fillStyle=light;g.fillRect(-448,-122,640,136);
    g.restore();
    for(const [a,b] of [[-426,53],[60,86],[83,96]]) {
      g.save();g.translate(a,0);g.scale(1,b/100);
      coat("M0 -100Q-20 0 0 100L15 100Q-5 0 15 -100Z",band(-100,100));
      g.restore();
    }
    // A knurled slide switch.
    coat("M-241 -20H-113Q-92 -20 -92 0Q-92 20 -113 20H-241Q-259 20 -259 0Q-259 -20 -241 -20Z",black,"#747b90",3);
    g.fillStyle=red; g.fillRect(-235,-6,32,12);
    g.fillStyle=band(-18,15,["#b7baca","#595974","#171225"]); g.fillRect(-191,-16,75,31);
    g.fillStyle=black;for(let i=0;i<6;i++)g.fillRect(-184+11*i,-14,5,27);
    coat("M111 -113Q85 -8 111 113L209 120L209 -120Z",band(-115,120));
    coat("M130 -111Q104 -8 130 111L195 119L192 -119Z",band(-116,119,["#08091c","#6b6e82","#1c2131","#080719","#671526"]));
    // Diamond mesh, curved onto a sphere once, with a bright lip on
    // each aperture. Glints move across the weave as the mic tumbles.
    g.save();g.translate(335,0);
    const ball=new Path2D();ball.arc(0,0,162,0,2*Math.PI);
    const key=-46+19*Math.sin(t*4);
    const metal=g.createRadialGradient(key,-82,8,-9,-18,182);
    ["#ffffff","#cdf4ff","#859fc0","#314465","#090c22","#201029","#dd4340"].forEach((v,i)=>metal.addColorStop(i/6,v));
    coat(ball,metal,black,6);g.clip(ball);
    if(!mic.mesh) {
      const net=new Path2D();
      for(let j=-15;j<=15;j++) {
        const lat=j*.097,dy=12*Math.cos(lat);
        for(let i=-9;i<10;i++) {
          const lon=(i+(j%2 ? .5 : 0))*.17;
          if(Math.abs(lon)>1.55)continue;
          const cx=161*Math.sin(lon)*Math.cos(lat), cy=161*Math.sin(lat);
          const dx=10*Math.cos(lon)*Math.cos(lat), bias=-12*Math.sin(lon)*Math.sin(lat);
          net.moveTo(cx-dx,cy);net.lineTo(cx+bias,cy+dy);
          net.lineTo(cx+dx,cy);net.lineTo(cx-bias,cy-dy);net.closePath();
        }
      }
      mic.mesh=net;
    }
    g.save();g.translate(1,2);coat(mic.mesh,"#fffae5a1",null);g.restore();
    coat(mic.mesh,"#060a16ed",null);
    coat("M-9 -165Q-72 -2 -9 165H20Q-36 -2 20 -165Z",band(-162,162),black,5);
    coat("M-5 -161Q-60 -7 -3 161",null,"#fff9f18c",3);
    g.restore();
    shine(299,-98,21+15*k+9*Math.sin(6*t));
    shine(135,-68,14+7*Math.cos(8*t));
    shine(442,112,12+9*Math.sin(6*t));
    g.restore();
  }
  // After-hours cartridge. Stairs on the ridges and the two half-sprites
  // stay square even when the canvas uses a fractional device pixel ratio.
  function arcade(g, W, H, t, k, round = 0) {
    const { round: snap, sin, cos, abs, min, max } = Math;
    const px = max(1, snap(min(W/160, H/235))), c = snap(W/2);
    const frac = x => x - Math.floor(x), rand = i => frac(sin(17.92*i + 1.7)*42637);
    const shot = min(1, k), theme = round % 3;
    const aqua = ["#4cfff3","#8eff59","#54dcff"][theme], peach = "#ffad53";
    const pink = ["#ff2b86","#ff2536","#f75cff"][theme];
    function block(x,y,w,h,fill) {
      g.fillStyle = fill; g.fillRect(snap(x), snap(y), snap(w), snap(h));
    }
    function band(y,h,...colors) {
      const z = g.createLinearGradient(0,y,0,y+h);
      colors.forEach((v,i)=>z.addColorStop(i/(colors.length-1),v));
      return z;
    }
    function halo(x,y,r,color) {
      const z = g.createRadialGradient(x,y,0,x,y,r);
      z.addColorStop(0,color); z.addColorStop(1,color.slice(0,7)+"00");
      block(x-r,y-r,2*r+1,2*r+1,z);
    }
    g.save();
    block(0,0,W,H,band(0,H*.246,"#15094c","#2b116c","#792890",pink,"#ff6745"));
    const sy = snap(.149*H), r = min(.249*W,.108*H)*(1+.025*shot);
    halo(c,sy,r*2,"#fd5617ce");
    const sun = band(sy-r,2*r,"#ffffbd","#ffdf55","#ff7623","#ff274c",pink);
    const disc = new Path2D();
    for(let d=-Math.floor(r/px);d<=r/px;d++) {
      const z = d*px/r;
      if (z > -.22 && frac((z+.22)*5.35) < .15 + (z+.22)*.36) continue;
      const half = px * snap(Math.sqrt(max(0,1-z*z))*r/px);
      disc.rect(c-half,sy+d*px,2*half,px);
    }
    g.fillStyle=sun; g.fill(disc);
    // Backlit ridges scroll past at three different depths.
    const bottom = snap(.31*H);
    for(let j=0;j<3;j++) {
      const ridge = ["#fd8caf","#cb51ed","#7241ed"][j];
      const slope = ["#ad2492","#7918a0","#341575"][j];
      const rock = band(.125*H,.17*H,...[["#e34296","#791881"],["#771a99","#270959"],["#390f74","#070e2f"]][j]);
      const step = max(px, Math.ceil(W/240));
      const layers = [new Path2D(), new Path2D(), new Path2D()];
      const f = u => abs(frac(u)-.5)*2;
      for(let x=0;x<W;x+=step) {
        const s = x/W, side = abs(2*s-1);
        const u = x/min(W,H*1.1) + j*.89 + .032*(j+1)*sin(.75*t+j);
        const m = .43*f(3.2*u)+.25*f(7.7*u)+.12*f(19*u)+.07*f(42*u)+.04*f(105*u);
        const y = px*snap((.244 + j*.035 - (side+.28)*m*.138)*H/px);
        const shade = min(bottom-y,px*snap((f(u*13) + .25)*(.055*H/px)*side*(frac(u*7.7)>.49?.31:1)));
        layers[0].rect(x,y,step,bottom-y+1);
        layers[1].rect(x,y,step,shade);
        layers[2].rect(x,y,step,px);
      }
      [rock,slope,ridge].forEach((fill,i)=>{g.fillStyle=fill;g.fill(layers[i]);});
    }
    block(0,.252*H,W,H,band(.252*H,.064*H,"#070e2f00","#060e30"));
    block(0,.31*H,W,.7*H,band(.31*H,.69*H,"#060e30","#070a26","#120844","#3f126a"));
    // Depth is concentrated near the rails to protect the vocal.
    for(let i=0;i<154;i++) {
      const x = rand(i)*W, y = frac(rand(i+200)+t*(.046+.036*(i%4)))*H;
      if ((y < .27*H && (y>.13*H || abs(x-c)<r)) || y>H*.8) continue;
      const edge = y<H*.2 || y>.72*H || abs(x-c)>.39*W;
      const light = i%4===0 ? "#fffac1" : aqua;
      const a = .5+.5*sin(i+t*4);
      g.globalAlpha = edge ? .33+.66*a : .12+.21*a;
      if(i%5===1 && edge) {
        block(x-2*px,y,5*px,px,light);
        block(x,y-2*px,px,5*px,light);
        halo(x,y,9*px,light+"80");
      } else block(x,y,px,px*(1+(i%3===0 && edge?3:0)),light);
    }
    g.globalAlpha = 1;
    const horizon = snap(H*.797);
    block(0,horizon,W,H-horizon,band(horizon,H-horizon,"#ac17b5","#351373","#0d0a38","#0d0a38"));
    block(0,horizon,W,px,"#ff97e8");
    for(let i=-16;i<=16;i++) {
      g.beginPath(); g.moveTo(c+i*W*.033,horizon); g.lineTo(c+i*W*.201,H);
      g.lineWidth = px*.72; g.strokeStyle = "#de48ed"; g.stroke();
    }
    for(let j=0;j<9;j++) {
      const v = frac(j/9 + .55*t);
      block(0,horizon+(H-horizon)*v*v,W,px,"#b735fb");
    }
    // One static path per ink. Mirror across the centre pixel.
    const sprites = arcade.sprites || (arcade.sprites = {});
    function sprite(name,x,y,p,rows,colors) {
      if (!sprites[name]) {
        const paths = sprites[name] = {};
        rows.forEach((row,i)=>{
          for(let a=0;a<row.length;a++) {
            const color = row[a];
            if (color === ".") continue;
            const path = paths[color] || (paths[color] = new Path2D());
            path.rect(a,i,1,1);
            if(a) path.rect(-a,i,1,1);
          }
        });
      }
      g.save(); g.translate(snap(x-p/2),snap(y)); g.scale(p,p);
      for(const color in sprites[name]) {
        g.fillStyle=colors[color]; g.fill(sprites[name][color]);
      }
      g.restore();
    }
    const p = max(1,snap(min(W/92,H/150)));
    const sx = c + snap(min(H,W)*(.107*sin(2.1*t)+.024*sin(5*t)));
    const shipY = snap(H*.852-11*p+2*p*sin(t*4)+shot*p);
    for(const side of [-1,1]) {
      const b = sx + side*12*p;
      const tail = 7 + snap(8*shot);
      const q = frac(.94*t+.32*side), ex = c+side*(.4*W+.039*W*sin(t*1.6+side)), ey = (.236+.46*q)*H;
      if(q < .83) {
        const u = max(1,snap(p*.63));
        halo(ex,ey+4*u,17*u,pink+"74");
        sprite("drone",ex,ey,u,[
          ".......r","...o..or","..ror.rr",".orrorry","orrowry.","ywwyyrrr",
          "yyyoorr","orrror.o","..o..r",".r...o"
        ],{r:pink,y:peach,o:"#7f155e",w:"#fffbe8"});
      }
      // Lasers curve out towards the flanks, away from the words.
      for(let i=0;i<2;i++) {
        const u = frac(t*2.35+.5*i), x = b+(ex-b)*min(1,3*u), y=shipY+4*p-H*.53*u;
        g.globalAlpha = (1-u*u)*(.58+.42*shot);
        halo(x,y,6*p,aqua+"8c");
        block(x-p,y-3*p,2*p,5*p,aqua);
        block(x-p*.5,y-3*p,p,4*p,"#ffffff");
        g.globalAlpha = 1;
      }
      const core = sx+side*5*p, y = shipY+20*p;
      halo(core,y+3*p,12*p+shot*6*p,"#0feaffc5");
      for(let j=-2;j<=2;j++) {
        const reach = 2+snap((tail+sin(37*t+j)*2)*(1-abs(j)*.35));
        block(core+(j-.5)*p,y,p,p*reach,aqua);
        block(core+(j-.5)*p,y,p,p*(reach*.65),"#fff5ce");
      }
      if(shot>.12) {
        const y = shipY+4*p;
        const h = (1-shot)*.18*H;
        halo(b,y-h,8*p*shot,"#ffffaeab");
        block(b-1.5*p,y-h,3*p,-tail*p*shot,pink);
        block(b-p*.5,y-h, p,-(tail+2)*p*shot,"#ffffef");
        block(b-3*p*shot,y-h-tail*p*shot*.4,6*p*shot,p,peach);
        block(b-p*shot,y-h-tail*p*shot*.48,2*p*shot,2*p*shot,"#ffffef");
      }
    }
    sprite("ship",sx,shipY,p,[
      "w","wa","wmo","wro","wrrd........a","wrmd........w","wwwdo.......p","waasd......owo",
      "acccdo.....wro","cbccod....owo...a","ccbodaw..owro...a","cbboawro.owro..owo","bbodwrroowwwo.owpo",
      "ooawrrdwwwpwowwpo","wwwmddwaappsawppo","mwwmopaaasawwppdo","rmrodddodppprowdo",
      "mroopppo..oorrdo","rrdwawwd....oodo","modssssd......oo","odbbbbbd","..occcco"
    ],{w:"#fff7d9",a:"#a1edff",b:"#1631aa",c:aqua,d:"#2d1768",m:"#ffad4b",o:"#0b0925",p:"#7f6fe7",r:pink,s:"#4749ac"});
    g.restore();
  }
  // Candy red dice tumbling in opposite directions. Project the six faces
  // separately so their pips travel with them and keep the same highlights.
  function die(g, x, y, d, spin, pitch) {
    const a = cos(spin), b = sin(spin), c = cos(pitch), e = sin(pitch);
    const axes = [[a, b * e, -b * c], [0, c, e], [b, -a * e, a * c]];
    const pips = [[4], [0,8], [0,4,8], [0,2,6,8], [0,2,4,6,8], [0,2,3,5,6,8]];
    g.save(); g.translate(x, y); g.scale(d / 200, d / 200); g.rotate(-0.25 + 0.21 * sin(spin));
    for (let i = 0; i < 3; i++) {
      const n = axes[i], side = Math.sign(n[2]), u = axes[(i + 1) % 3], v = axes[(i + 2) % 3];
      if (Math.abs(n[2]) < 0.001) continue;
      const light = side * (-n[1] * 0.71 - n[0] * 0.53 + n[2] * 0.4);
      g.save(); g.transform(u[0], u[1], v[0], v[1], 100 * side * n[0], 100 * side * n[1]);
      const fill = shade(g, -100, 200, ...(light > 0.5 ? ["#ff9390", "#fb223d", "#c60035"] : light > 0 ? ["#ff3148", "#c00024", "#730020"] : ["#b0002c", "#79012d", "#360928"]));
      g.lineJoin = "round"; g.strokeStyle = "#480b20"; g.lineWidth = 9; g.strokeRect(-98,-98,196,196);
      rect(g, fill, -100, -100, 200, 200);
      g.strokeStyle = "#ffb186"; g.lineWidth = 3; g.strokeRect(-97, -97, 194, 194);
      g.strokeStyle = "#ffcd984a"; g.lineWidth = 2; g.strokeRect(-91, -91, 182, 182);
      for (const p of pips[side > 0 ? 5 - i : i]) {
        const X = (p % 3 - 1) * 55, Y = (Math.floor(p / 3) - 1) * 55;
        disc(g, "#77112f", X, Y, 20); disc(g, shade(g, Y - 18, 36, "#d99174", "#fff6ce", "#fffdf1"), X, Y + 2, 17.5);
      }
      poly(g, "#fffad725", -98, -98, 97, -98, 97, -70, -98, 22);
      g.restore();
    }
    g.restore();
  }

  function table(g, W, H, t, k, round) {
    const m = min(W, H), d = max(W, H), wide = W > H * 1.12;
    rect(g, radial(g, W / 2, H * 0.5, d * 0.65, ...[["#05b398", "#00694e", "#01182c"], ["#2f6bff", "#1530a8", "#050a33"], ["#a63dff", "#54139f", "#14032e"]][round]), 0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.rotate(0.1 * sin(t));
    for (let i = 0; i < 3; i++) {
      const r = 0.54 + i * 0.066;
      g.beginPath(); g.ellipse(0, 0, W * r, H * r, 0, 0, TAU);
      g.lineWidth = m * (i === 0 ? 0.019 : 0.006); g.strokeStyle = "#e9c75f8a"; g.stroke();
    }
    g.restore(); confetti(g, W, H, t, k, round);
    for (const s of [-1, 1]) {
      const u = s * t * 1.72, d = (0.32 + k * 0.022) * m;
      const x = W * (0.5 + s * (wide ? 0.389 : 0.182)) + m * 0.044 * sin(u);
      const y = H * (0.5 + s * (wide ? 0.159 : 0.323)) + m * 0.041 * sin(u * 1.3);
      die(g, x, y, d, u + s * 0.45, u * 0.62 - 0.57);
      gleam(g, x - d * 0.47, y - d * 0.48, d * (0.2 + k * 0.23));
    }
  }

  // A torn festival flyer. Three different wildlife photos live under the ink.
  function xerox(g, W, H, t, k, n, full) {
    const m = min(W, H), wide = W > H * 1.12;
    const c = ["#ffdc2e", "#ff7547", "#ff9bd0"][n], dark = "#180d1d";
    const image = plate && plate(["snarl", "spines", "gape"][n], [dark, "#bc2936", "#fff5c3"], { dots: 5, contrast: 1.64 });
    rect(g, c, 0, 0, W, H);
    // Filling the frame, it's always the head that shows: where that is in each photo, and how wide to print it.
    const [fx, fy, big] = [[0.63, 0.5, 1.55], [0.3, 0.4, 1.7], [0.27, 0.6, 1.3]][n];
    const x = wide && !full ? W * 0.28 : W * 0.5, y = full ? H * (full === "low" ? (wide ? 0.32 : 0.27) : 0.49) : wide ? H * 0.5 : H * 0.29;
    rays(g, x, y, max(W, H), 42, -t * 0.1, "#fa301fa1", 0.14);
    if (image) {
      const scale = (full ? min(W * big, H * big * (full === "low" ? 0.95 : 1.15)) / image.width : max((wide ? W * 0.59 : W * 1.13) / image.width, (wide ? H : H * 0.48) / image.height)) * (1 + k * 0.042);
      g.save(); g.translate(x + 0.032 * m * sin(t * 2), y); g.rotate(-0.07 + 0.055 * sin(t));
      g.drawImage(image, -image.width * scale * (full ? fx : 0.5), -image.height * scale * (full ? fy : 0.5), image.width * scale, image.height * scale); g.restore();
    }
    g.save(); g.scale(W, H);
    if (wide) g.transform(0, 1, 1, 0, 0, 0);
    for (let j = 0; j < (full ? 0 : 3); j++) {
      g.beginPath(); g.moveTo(0, 1);
      for (let i = 0; i <= 76; i++) g.lineTo(i / 76, 0.524 + j * 0.024 - i * 0.0007 + noise(i + j * 3) * 0.022);
      g.lineTo(1, 1); g.fillStyle = ["#fff1c8", dark, c][j]; g.fill();
    }
    g.restore();
    for (let i = 0; i < 90; i++) rect(g, "#35122266", W * noise(i + 100), H * noise(i), m * (0.002 + 0.012 * noise(i + 20)), m * 0.002);
  }

  // Ink hits the paper in separate splashes on the word boundaries.
  function splatter(g, W, H, t, k, round, words) {
    const m = min(W, H);
    rect(g, shade(g, 0, H, ...[["#f5b784", "#fff7da", "#ffd9bc"], ["#ff4a4f", "#ee0f31", "#b8001f"], ["#1d0510", "#2b0716", "#0c0208"]][round]), 0, 0, W, H);
    for (let j = 0; j < 5 + round; j++) {
      const u = words.length ? t - words[j % words.length].start : t;
      const r = (0.14 + 0.19 * noise(j)) * m * (j < 2 ? 1 : ease(u * 8));
      if (!r) continue;
      const x = W * [0.1, 0.9, 0.88, 0.12, 0.6, 0.02, 0.95][j];
      const y = H * [0.04, 0.94, 0.14, 0.87, 0.01, 0.37, 0.65][j];
      const c = round === 1 ? (j % 3 ? "#2c0512" : "#7d0019") : j % 3 ? "#eb0027" : "#b40525";
      disc(g, c, x, y, r);
      for (let i = 0; i < 44; i++) {
        const a = i * 2.45 + j, dist = r * (0.68 + noise(i + 33) * 1.48);
        const X = x + dist * cos(a), Y = y + dist * sin(a);
        const size = r * (0.017 + 0.078 * noise(i) ** 3);
        disc(g, c, X, Y, size);
        if (i % 3 === 0) line(g, c, size * 0.9, x, y, X, Y);
      }
      g.lineCap = "round";
      for (let i = 0; i < 6; i++) {
        const X = x + r * (noise(i) - 0.5) * 1.6;
        line(g, c, r * 0.087, X, y, X, y + r * (0.85 + noise(i + 66) * (0.75 + ease(u * 0.81))));
      }
    }
  }

  // Runway signs and the banking sky share a vanishing point.
  function flight(g, W, H, t, k, round, empty) {
    const wide = W > H * 1.12, m = min(W, H), d = max(W, H);
    rect(g, shade(g, 0, H, ...[["#05236a", "#078cec", "#9dfffa", "#fff2bc"], ["#2b0a63", "#d92f7c", "#ff9a3d", "#ffe9a0"], ["#02041a", "#0f1f6e", "#4a3fd0", "#a6d8ff"]][round]), 0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.rotate(-0.3 + sin(t * 1.6) * 0.047);
    for (let i = 0; i < 50; i++) {
      const x = (mod(noise(i) - t * (0.5 + noise(i + 48) * 0.57)) - 0.5) * d * 2;
      const y = (noise(i + 11) - 0.5) * d * 1.63;
      const h = (0.001 + noise(i + 104) ** 4 * 0.028) * m;
      rect(g, i % 4 ? "#fffed867" : "#1741b86b", x, y, m * (0.24 + 0.59 * noise(i)), h);
    }
    const size = m * 0.062;
    for (let i = 0; i < 2; i++) {
      const y = H * (wide ? 0.406 : 0.37) + size * i;
      for (let n = -Math.ceil(d / size); n < d / size + 2; n++) {
        rect(g, (n + i) % 2 ? ink : milk, (n - mod(t * 6, 2)) * size, y, size + 0.6, size + 0.4);
      }
    }
    g.restore();
    const w = min(W * (empty ? 0.94 : wide ? 0.54 : 0.85), H * 1.34);
    const x = W * (empty ? 0.5 : wide ? 0.696 : 0.53) + 0.043 * m * sin(t * 2.4);
    const y = H * (empty ? 0.46 : wide ? 0.38 : 0.254) + 0.035 * m * sin(t * 3.2);
    jet(g, x, y, w, t, k, round);
  }
  function storm(g, W, H, t, k, round) {
    const m = min(W, H), d = max(W, H);
    const bolt = ["#9effff", "#ffaeeb", "#eeff63"][round];
    rect(g, radial(g, W * 0.52, H * 0.48, d * 0.64, "#3c038c", "#1a005a", "#071455", "#010413"), 0, 0, W, H);
    // Keep the path in motion between hits, but let a syllable light it up.
    for (let i = 0; i < 7; i++) {
      const x = W * noise(i + 5), side = i % 2, dy = H * (side ? 1 : -1) * (0.25 + 0.28 * noise(i + 38));
      const y = side ? 0 : H;
      g.beginPath(); g.moveTo(x, y);
      for (let j = 1; j <= 26; j++) {
        const a = j / 26, r = (1 - 0.6 * a) * m;
        const bend = sin(t * 3.8 + a * 16 + i) * 0.057 + sin(7 * t + j * 7.12 + i) * 0.03 + (noise(i * 42 + j) - 0.5) * 0.09;
        g.lineTo(lerp(x, W * 0.5, a * 0.63) + r * bend, y + dy * a);
      }
      for (const [width, c] of [[22, "#1a41fa30"], [10, "#5253ff66"], [5, "#4e95ffbc"], [1.35, bolt]]) {
        g.strokeStyle = c; g.lineWidth = m / 390 * width * (0.87 + k * 0.58); g.stroke();
      }
    }
    for (let i = 0; i < 19; i++) {
      const a = t * 1.1 + i * 0.33, r = 0.5 - noise(i + 1) * 0.19;
      gleam(g, W * (0.5 + cos(a) * r), H * (0.5 + sin(a) * r), m * (0.012 + 0.048 * noise(i)), bolt);
    }
  }

  function comic(g, W, H, t, k, round) {
    const d = max(W, H), m = min(W, H), x = W / 2, y = H / 2;
    rect(g, shade(g, 0, H, ...[["#9d002e", "#ff3516", "#f50039"], ["#0a1b9d", "#1f6dff", "#0a34d8"], ["#4a0a8f", "#a51fe0", "#6a0fc0"]][round]), 0, 0, W, H);
    rays(g, x, y, d, 25, -t * 0.42, ["#8403287a", "#06105a7a", "#2a045a7a"][round]);
    for (let j = 0; j < 3; j++) {
      g.save(); g.translate(x, y); g.rotate(sin(t * 2.9) * 0.043); g.scale(1 + k * 0.025, 1 + k * 0.05);
      g.beginPath();
      for (let i = 0; i < 54; i++) {
        const a = i * TAU / 54;
        const r = (i % 2 ? 0.38 + 0.12 * noise(i) : 0.7 + 0.33 * noise(i)) * [1.09, 1.02, 0.95][j];
        g.lineTo(W * 0.87 * r * cos(a), H * 0.77 * r * sin(a));
      }
      g.closePath(); g.fillStyle = [ink, milk, ["#ffce12", "#ff5fa8", "#2fe6ff"][round]][j]; g.fill(); g.restore();
    }
    // Screen dots printed into opposite corners.
    g.fillStyle = ["#82001c66", "#05106666", "#2c066666"][round]; g.beginPath();
    for (let i = 0; i < 2; i++) for (let j = 0; j < 10; j++) for (let b = 0; b < 15 - j; b++) {
      const r = (16 - j - b) * m / 1030, X = (b + (j % 2) * 0.5) * m / 28, Y = j * m / 28;
      const a = i ? X : W - X, v = i ? Y : H - Y;
      g.moveTo(a + r, v); g.arc(a, v, r, 0, TAU);
    }
    g.fill();
  }

  // At sprint speed, the lighting, materials and scenery take turns.
  // The reader's target stays fixed even as the picture accelerates.
  function sprint(g, W, H, t, k, leg, flip) {
    const x = W / 2, y = H / 2, d = max(W, H), m = min(W, H);
    if (leg === 0) {
      rect(g, radial(g, x, y, d * 0.75, "#020420", "#081e79", "#0dd1ff", "#270375"), 0, 0, W, H);
      g.save(); g.translate(x, y); g.scale(W, H);
      for (let i = 0; i < 84; i++) {
        const a = i * 2.4 + t * 0.31, r = 0.2 + 0.63 * mod(noise(i) + t * 1.3) ** 2;
        const l = r * (0.95 + 0.87 * noise(i + 5)), w = 0.004 + noise(i + 3) ** 9 * 0.05;
        poly(g, i % 3 ? "#13ceff9e" : "#c0fffdce", r * cos(a), r * sin(a), l * cos(a - w), l * sin(a - w), l * cos(a + w), l * sin(a + w));
      }
      g.restore();
    } else if (leg === 1) {
      rect(g, shade(g, 0, H, "#310679", "#d63299", "#190937", "#040519"), 0, 0, W, H);
      const horizon = 0.58 * H;
      disc(g, shade(g, H * 0.07, H * 0.51, "#ffed73", "#ff5425", "#ff00ae"), x, H * 0.33, H * 0.258);
      for (let i = 0; i < 15; i++) rect(g, "#250540", 0, H * (0.23 + i * 0.024), W, H * i * 0.0015);
      rect(g, shade(g, horizon, H - horizon, "#4b0765", "#07042a"), 0, horizon, W, H);
      for (let i = -10; i <= 10; i++) line(g, "#be3afc", m * 0.003, x + W * 0.015 * i, horizon, x + W * i * 0.23, H);
      for (let i = 0; i < 12; i++) {
        const u = mod(i + t * 4.7, 12) / 12;
        rect(g, "#ff59e6", 0, lerp(horizon, H, u ** 3), W, m * 0.005);
      }
    } else if (leg === 2) {
      rect(g, radial(g, x, y, d * 0.68, "#074135", "#001613", "#01060e"), 0, 0, W, H);
      for (let i = 0; i < 57; i++) {
        const r = sin(i * 0.16 - t * 7) * cos(i * 0.9 + t * 9.5);
        const h = H * (0.018 + (0.115 + 0.063 * k) * Math.abs(r));
        for (const b of [0, 1]) {
          const X = W / 57 * i;
          rect(g, "#22f89e", X, b ? H - h : 0, W / 72, h);
          rect(g, "#eeff4c", X, b ? H - h - 5 : h + 3, W / 72, 2);
        }
      }
      for (let i = 0; i < 92; i++) rect(g, "#00000064", 0, H * i / 92, W, H / 310);
    } else {
      // The last lap trades grounds on every line.
      rect(g, shade(g, 0, H, ...[["#820011", "#fa1717", "#c30400"], ["#ff9d00", "#ffe21c", "#ffb300"], ["#15102e", "#2a1c5e", "#0b0720"]][flip % 3]), 0, 0, W, H);
      rays(g, x, y, d, 63, t * 0.49, ["#35001c8c", "#f0381080", "#fa17178c"][flip % 3], 0.17);
      for (let i = 0; i < 11; i++) {
        const X = W * mod(i * 0.78 + t * 1.65), Y = H * noise(i);
        line(g, "#fff8d6a1", m * 0.005, X, Y, X + W * 0.15, Y - H * 0.032);
      }
    }
  }

  function drop(g, W, H, t, age, empty) {
    const w = min(W * 0.71, H * 1.04), x = W * 0.51, floor = H * (empty ? 0.678 : 0.81);
    const p = min(1, age / 0.42), bounce = max(0, age - 0.42);
    const h = (1 - p * p) * H * 0.74 + w * Math.abs(sin(bounce * 12)) * exp(-bounce * 6) * 0.19;
    const bg = radial(g, x, floor, H * 0.84, "#cb0516", "#420021", "#10071b", "#050316");
    rect(g, bg, 0, 0, W, H);
    poly(g, shade(g, 0, floor, "#ffb8a84a", "#ff324900"), x - w * 0.11, 0, x + w * 0.08, 0, x + w * 0.8, floor, x - w * 0.8, floor);
    g.save(); g.translate(x, floor); g.scale(1, 0.21);
    disc(g, radial(g, 0, 0, w * 0.85, "#ffaf5e", "#ff1e21", "#ff1e2100"), 0, 0, w * 0.85);
    disc(g, radial(g, 0, 0, w * 0.58, "#0b0615f0", "#25041400"), 0, 0, w * 0.59);
    g.restore();
    g.save(); g.translate(x, floor - w * 0.1166 - h);
    g.rotate(-0.145 - (1 - p) * 1.8 + 0.22 * sin(bounce * 16) * exp(-bounce * 5));
    mic(g, 0, 0, w, t, 0, 0); g.restore();
  }
  // Keep the host's measured glyphs, stretching, corrections and per-letter
  // attacks from the first film. Rehearsal and playback both set real type.
  const ACTS = globalThis.Moves?.ACTS || {};
  const says = (w) => (kit.says ? kit.says(w) : span(w));
  const SMALL = /^(an?|the|of|to|in|on|at|by|for|and|or|but|as|if|so|is|it|its|im|ill|my|me|we|he|be|you|your|with|from|that|this|was|are|am|do|up)$/i;
  const small = (w) => SMALL.test(says(w).replace(/[^\p{L}]/gu, ""));
  const segmenter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("en", { granularity: "grapheme" }) : null;
  const graphemes = (s) => segmenter ? Array.from(segmenter.segment(s), (q) => q.segment) : Array.from(s);
  const spring = (u, f = 24, d = 9) => Math.exp(-Math.max(0, u) * d) * Math.cos(Math.max(0, u) * f);

  let ruler;
  /** Rows that fill the box from edge to edge, each in the cut of type that suits it, with every letter's place. Sizes are out of 100. */
  function typeset(words, box, { most = 6, face, air = 13, pad = 0, reach = 1.75, spare = 20 } = {}) {
    if (!words.length) return [];
    ruler ??= board(1, 1).getContext("2d");
    const n = words.length, glue = words.map((w, i) => i > 0 && words[i - 1].space === false);
    // Little words travel with the next one when there are too many ways to set a line.
    for (let i = 1, free = glue.filter((x) => !x).length; i < n && free > 10; i++) if (!glue[i] && small(words[i - 1])) { glue[i] = true; free--; }
    ruler.font = `100px "${face}", sans-serif`;
    const cut = words.map((w) => {
      const text = says(w).toUpperCase(), m = ruler.measureText(text);
      return { text, w: max(1, m.width), up: max(60, m.actualBoundingBoxAscent || 0), down: max(0, m.actualBoundingBoxDescent || 0) };
    });
    const row = (a, b) => {
      let w = pad * 2 + spare, up = 0, down = 0;
      for (let i = a; i < b; i++) { const c = cut[i]; w += c.w + (i > a && words[i - 1].space !== false ? 23 : 0); up = Math.max(up, c.up); down = Math.max(down, c.down); }
      return { a, b, face, w, up: up + pad, down: down + pad };
    };
    const known = new Map(), ends = []; for (let i = 1; i < n; i++) if (!glue[i]) ends.push(i);
    const gaps = ends.length > 11 ? ends.filter((_, i) => i % Math.ceil(ends.length / 11) === 0) : ends;
    let best;
    for (let bits = 0; bits < 1 << gaps.length; bits++) {
      const at = [0, ...gaps.filter((_, i) => bits & (1 << i)), n], count = at.length - 1;
      if (count > most) continue;
      const rows = [];
      for (let i = 0; i < count; i++) {
        const key = at[i] * (n + 1) + at[i + 1];
        if (!known.has(key)) known.set(key, row(at[i], at[i + 1]));
        rows.push(known.get(key));
      }
      const wide = rows.map((r) => box.w / r.w), least = Math.min(...wide), k = wide.map((x, i) => Math.min(x, least * (count > 1 && words.slice(rows[i].a, rows[i].b).every(small) ? 1.15 : 2.9)));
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
        const c = cut[j], word = words[j]; if (j > r.a && words[j - 1].space !== false) x += 23 * k;
        let head = "", from = 0; const glyphs = [];
        if (kit.RTL?.test(c.text) || /[\u0900-\u109f\u1780-\u17ff]/.test(c.text)) glyphs.push({ s: c.text, x: 0, w: c.w });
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
    slam: (v, i) => { const p = 1 - (1 - clamp(v / 0.09)) ** 3, s = lerp(1.15, 1, p); return [0, lerp(-12, 0, p), lerp(i % 2 ? 0.1 : -0.1, 0, p) + 0.025 * spring(v), s, s * (1 - 0.1 * spring(v, 30, 12) * clamp(v / 0.05))]; },
    skid: (v) => { const p = 1 - (1 - clamp(v / 0.12)) ** 3; return [lerp(5, 0, p) - 3 * spring(v - 0.09, 28, 12) * clamp((v - 0.06) / 0.05), 0, 0, lerp(0.82, 1, p), 1]; },
    hook: (v, i) => { const p = 1 - (1 - clamp(v / 0.08)) ** 2; return [0, lerp(-26, 0, p) + 2.5 * spring(v, 34, 11), 0.11 * spring(v, 19, 5.5) * (i % 2 ? 1 : -1) * p, 1, 1]; },
    peak: (v) => { const p = clamp(v / 0.05), s = 1 + 0.14 * (1 - p); return [0, 0, 0, s, s + 0.08 * Math.exp(-v * 11) * p]; },
    snap: (v) => { const s = lerp(1.14, 1, 1 - (1 - clamp(v / 0.06)) ** 2); return [0, 0, 0, s, s]; },
  };

  /** One word. `coat` says what it's made of, `after` keeps it alive once it has landed. */
  function strike(g, p, t, { enter, coat, after, quick }) {
    const u = t - p.word.start - (p.lead || 0);
    if (u < 0) return;
    const n = p.glyphs.length, act = !quick && ACTS[p.word.act], over = p.word.over !== undefined || p.word.run;
    const step = over ? 0 : quick ? Math.min(0.006, (0.12 * p.lasts) / n) : Math.min(0.017, (0.3 * p.lasts) / n), long = p.lasts > 0.42 && !quick ? ease((u - 0.12) / (p.lasts * 0.9)) : 0;
    const poses = [], room = clamp(1.15 - (p.w * p.sx) / p.wide * 0.95, 0.15, 1);
    for (let i = 0; i < n; i++) {
      const c = p.glyphs[i], v = u - (over ? (kit.lag?.(p.word, (p.nth || 0) + i) || 0) : step * i);
      if (v < 0) continue;
      const off = (c.x + c.w / 2 - p.w / 2) / 100;
      let [dx, dy, r, kx, ky] = ENTER[enter](v, i + p.i);
      // A long note pulls the word taller for as long as it's held.
      ky *= 1 + 0.059 * long * (u < p.lasts ? 1 : Math.exp(-(u - p.lasts) * 5));
      if (after) { const m = after(p, i, v, u); dx += m[0]; dy += m[1]; r += m[2]; ky *= m[3]; }
      if (act) { const m = act(v, i, n, p.lasts, (i * 0.37) % 1, off); dx += m[0] * 60 * room; dy += m[1] * 46 * room; r += m[2] * 0.6 * room; kx *= lerp(1, m[3], 0.7 * room); ky *= lerp(1, m[4], 0.7 * room); }
      poses.push([c, dx, dy, r, kx, ky]);
    }
    g.save();
    g.translate(p.x, p.y); if (p.rot) g.rotate(p.rot); g.transform(p.sx, 0, coat.lean * p.sy, p.sy, 0, 0);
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

  // Face, attack and surface are cast together. The same syllable might be
  // a liquid drop, a gilt casino sign, a chrome wing or a pixel underwater.
  const finishes = {
    jaws:     ["wetpaint", "peak", 0, "#380622", "#e31857", "#fffbe1", "#e1ff20"],
    primer:   ["bungee", "tower", 0, "#080418", "#463384", "#ebe8ff", "#d9ff09"],
    thrust:   ["faster", "skid", -0.035, "#08133e", "#d71235", "#ffffff", "#ffed47"],
    rampage:  ["pirata", "hook", 0, "#210733", "#980a6e", "#ffd77c", "#fff9e8"],
    blood:    ["wetpaint", "snap", -0.055, "#fff3d4", "#fff3d4", "#170814", "#ca0027"],
    venom:    ["bagel", "peak", -0.03, "#280439", "#9d17ab", "#feffc8", "#a9ff13"],
    snakeeyes:["slab", "hook", 0, "#38032a", "#b21f31", "#fff5bb", "#ffdc18"],
    xerox:    ["sedgwick", "slam", 0, "#fff5da", "#f32837", "#1a0d26", "#92102a"],
    highvolt: ["mania", "tower", -0.04, "#050f4a", "#3934de", "#c5eaff", "#ffffff"],
    invaders: ["jersey", "tower", 0, "#0b052f", "#f01681", "#ffeb85", "#91fffc"],
    knockout: ["marker", "slam", -0.04, "#0e0621", "#fe2422", "#fff2dd", "#fff6b8"],
    turbine:  ["audiowide", "snap", -0.07, "#01113d", "#1446bd", "#ffffff", "#94fffc"],
    highway:  ["anton", "snap", -0.12, "#1c033a", "#f62371", "#fff9dd", "#ffda28"],
    monitor:  ["jersey", "snap", 0, "#011511", "#007642", "#9affce", "#faff45"],
    crusher:  ["anton", "snap", 0, "#0f091a", "#0f091a", "#fff7e6", "#f9ee24"],
    fin:      ["marker", "hook", 0, "#1a0616", "#890422", "#fff7eb", "#ffe367"],
  };
  const laps = ["turbine", "highway", "monitor", "crusher"];
  // Ink that has to change with the ground it's on.
  const tints = {
    blood: [null, ["#2c0512", "#2c0512", "#fff3d4", "#ffe93b"], ["#0c0208", "#7d0019", "#fff3d4", "#ff4d63"]],
    knockout: [null, ["#0e0621", "#1230c8", "#fff2dd", "#fff27a"], ["#0e0621", "#ff1e8a", "#fff2dd", "#fff6b8"]],
    snakeeyes: [null, ["#07052e", "#b21f31", "#fff5bb", "#ffdc18"], ["#1a0330", "#d3145f", "#fff5bb", "#ffdc18"]],
    primer: [null, ["#080418", "#7a2a5c", "#fff0df", "#ffd21f"], ["#080418", "#2b3f9c", "#eef6ff", "#5cfff0"]],
  };
  function enamel(kind, quick, round = 0) {
    const lean = finishes[kind][2], [edge, side, rest, accent] = tints[kind]?.[round] || finishes[kind].slice(3);
    const chrome = kind === "thrust" || kind === "highvolt", gold = kind === "snakeeyes" || kind === "rampage";
    const flat = kind === "blood" || kind === "xerox";
    return {
      lean,
      lay(g, p, pass, u, t) {
        const on = t < p.word.start + p.lasts, echo = p.rings != null && t >= p.rings;
        const lit = on || echo;
        const size = quick ? 4 : flat ? 3 : 7, depth = quick ? 3 : kind === "invaders" ? 9 : 6;
        g.lineWidth = size + 3; g.strokeStyle = edge;
        pass((s, x) => g.strokeText(s, x - depth * 0.45, depth));
        g.lineWidth = size; g.strokeStyle = side;
        pass((s, x) => g.strokeText(s, x - depth * 0.32, depth * 0.79));
        g.strokeStyle = edge; pass((s, x) => g.strokeText(s, x, 0));
        const family = flat && !(kind === "blood" && round) ? ["#840421", "#320c87", "#005151"] : ["#fff45c", "#89ffff", "#ffa6e7"];
        const hi = on ? accent : echo ? family[p.word.rhyme % family.length] : rest;
        if (chrome) {
          const y = 0.43 + sin(t * 3.8 + p.row) * 0.095;
          g.fillStyle = shade(g, -p.up, p.up + p.down, "#5183f2", [y - 0.055, "#ffffff"], [y, "#e1fbff"], [y + 0.01, lit ? "#f75522" : "#2869d6"], [y + 0.27, hi], "#ffffff");
        } else if (gold) g.fillStyle = shade(g, -p.up, p.up + p.down, "#ffab42", "#fffdec", hi, "#ee7336");
        else if (kind === "venom" || kind === "jaws") g.fillStyle = shade(g, -p.up, p.up + p.down, "#ffffff", hi, lit ? "#88e700" : "#ffbc86");
        else g.fillStyle = hi;
        pass((s, x) => g.fillText(s, x, 0));
        if ((gold || chrome) && on) {
          const r = 11 * sin(PI * clamp(u / p.lasts));
          gleam(g, (u / p.lasts - 0.5) * p.w * 0.93, -p.up + 8, r);
        }
      },
    };
  }

  /** Letters for some groups of words. Each group has its own box, and can come and go, scroll with the voice or sit on strips. */
  function lettering(groups, words, kind, s, quick, round) {
    const [face, enter] = finishes[kind], coat = enamel(kind, quick, round), racing = kind === "thrust" || kind === "invaders";
    for (const o of groups) {
      const { box } = o;
      o.pieces ||= typeset(o.words, box, {
        face, most: o.most || (quick ? 5 : 6), pad: 6, spare: kind === "thrust" ? 36 : 22,
        reach: o.reach || (racing ? 1.94 : 1.48), air: quick ? 9 : 12,
      });
      o.first = min(...o.words.map((w) => w.start));
      for (const p of o.pieces) {
        const group = p.word.rhyme;
        if (group >= 0) p.rings = s.kin?.includes(group) ? p.word.start : words.filter((w) => w.rhyme === group)[1]?.start;
      }
      if (o.follow) {
        // Where the eye should be, word by word or row by row.
        const key = o.follow === "x" ? (p) => p.stop : (p) => p.row, seen = new Map();
        for (const p of o.pieces) if (!seen.has(key(p)) || seen.get(key(p)).at > p.word.start) seen.set(key(p), { at: p.word.start, to: o.follow === "x" ? p.to : p.y + ((p.down - p.up) / 2) * p.sy });
        o.path = [...seen.values()].sort((a, b) => a.at - b.at);
        for (let i = 1; i < o.path.length; i++) o.path[i].over = min(0.2, max(0.07, (o.path[i + 1]?.at ?? Infinity) - o.path[i].at) * 0.85);
        const tall = o.pieces.at(-1).y - o.pieces[0].y;
        if (o.follow === "y" && tall < box.h * 0.2) o.path = null;
      }
    }
    const after = (p, i, v, u) => {
      const a = i + p.i * 3 + u * 6;
      if (kind === "venom") return [0, sin(a) * 4.1, 0.035 * cos(a), 1 + sin(a) * 0.074];
      if (kind === "rampage") return [0, sin(a * 0.66) * 2.4, 0.016 * cos(a), 1];
      if (kind === "blood" || kind === "jaws") return [0, (0.5 + noise(i)) * ease(v * 2) * 4, 0, 1];
      if (kind === "highvolt") return [1.8 * cos(a * 7) * exp(-v * 5), 1.2 * sin(a * 8), 0, 1];
      if (kind === "invaders") return [0, Math.round(2.5 * sin(a)), 0, 1];
      return [0, 0, 0, 1];
    };
    return (g, t, k, shift) => {
      // The next landing pushes the words already on stage. Keep the final
      // sprint locked to the baseline so an eye can follow the syllables.
      let recent;
      for (const w of words) if (t >= w.start && (!recent || recent.start < w.start)) recent = w;
      const a = recent ? t - recent.start : 0, recoil = sin(27 * a) * exp(-11 * a);
      for (const o of groups) {
        if (t < o.first || t < (o.from ?? -Infinity) || t >= (o.until ?? Infinity)) continue;
        const { box, pieces } = o, since = t - o.first;
        g.save(); g.translate(box.x, box.y + shift); g.rotate(box.turn + (quick ? 0 : 0.011 * sin(t * 2.3 + box.y)));
        if (!quick) {
          const z = 1 + (kind === "primer" ? 0.018 : 0.026) * k + (o.lead ? 0.03 * clamp(since) : 0);
          g.scale(z, z);
        }
        if (o.spin) g.rotate(0.07 * sin((t - o.first) * 2.4) - 0.03);
        if (o.path) {
          let to = o.path[0].to;
          for (let i = 1; i < o.path.length && t >= o.path[i].at - 0.04; i++) to = lerp(to, o.path[i].to, ease((t - o.path[i].at + 0.04) / o.path[i].over));
          g.translate(o.follow === "x" ? -to : 0, o.follow === "x" ? 0 : -to);
        }
        if (kind === "crusher" || o.strips) {
          for (const p of pieces) {
            if (t < p.word.start || (p.i && pieces[p.i - 1].row === p.row)) continue;
            const h = (p.up + p.down + 4) * p.sy, z = 1 - (1 - clamp((t - p.word.start) * 21)) ** 3;
            const dir = p.row % 2 ? 1 : -1;
            rect(g, o.strips ? (p.row % 2 ? "#ffe9a8" : "#fff5da") : "#100919", -box.w * 0.55 + dir * (1 - z) * box.w, p.y - p.up * p.sy - 2 * p.sy, box.w * 1.1, h);
          }
        }
        if (recent && !quick) {
          if (kind === "knockout" || kind === "snakeeyes") g.rotate(recoil * (recent === words[0] ? 0.093 : -0.073));
          if (kind === "thrust") g.translate(-0.027 * box.w * recoil, 0);
          if (kind === "primer") g.scale(1 - 0.029 * recoil, 1 + 0.08 * recoil);
        }
        for (const p of pieces) {
          const dt = t - p.word.start;
          if (dt < 0) continue;
          // White-hot skid marks grow out of the racing letters, then evaporate.
          if (kind === "thrust" && dt < 0.29) {
            const u = dt / 0.29, left = p.x - p.w * p.sx * 0.46;
            g.save(); g.globalAlpha *= (1 - u) ** 2;
            for (let j = 0; j < 5; j++) {
              const y = p.y - (10 + 13 * j) * p.sy;
              rect(g, j % 2 ? "#f53728" : milk, left, y, -box.w * (0.25 + 0.2 * noise(j) + 0.3 * u), p.sy * 4);
            }
            g.restore();
          }
          strike(g, p, t, { enter, coat, quick, after: quick ? null : after });
        }
        g.restore();
      }
    };
  }

  // How each set can be played. x and y are where the camera looks, as shares of the frame, then how close and how far it leans, first as
  // the shot opens and then as it ends. `lay` is what the words do about it. With `ride` they're part of the picture and move with it.
  const takes = {
    jaws: [
      { lay: "home", view: [[0.5, 0.42, 1, 0], [0.5, 0.36, 1.12, 0.02]] },
      { lay: "throat", view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1.16, 0.03]], ride: 1, solo: 1 },
      { lay: "cards", view: [[0.5, 0.5, 1, 0.02], [0.5, 0.5, 1.12, -0.03]], ride: 1, solo: 1, throat: 1 },
      { lay: "full", view: [[0.36, 0.44, 2.6, -0.1], [0.62, 0.5, 2.2, 0.06]], solo: 1, veil: "#1a0638" },
      { lay: "split", view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1.13, -0.03]], solo: 1 },
      { lay: "hero", view: [[0.5, 0.5, 2.2, 0.12], [0.5, 0.52, 3.2, -0.04]], solo: 1, veil: "#1a0638" },
    ],
    primer: [
      { lay: "home", view: [[0.5, 0.56, 1, 0], [0.5, 0.56, 1.08, 0.03]], ride: 1 },
      { lay: "split", view: [[0.5, 0.52, 1, 0.05], [0.5, 0.52, 1.1, -0.05]] },
      { lay: "cards", view: [[0.5, 0.56, 1.5, 0], [0.5, 0.56, 1.75, 0]] },
      { lay: "hero", view: [[0.64, 0.34, 2.4, 0.2], [0.6, 0.38, 2, 0.05]] },
    ],
    thrust: [
      { lay: "home", view: [[0.5, 0.4, 1, 0], [0.5, 0.36, 1.1, -0.02]], wide: [[0.45, 0.42, 1.14, 0], [0.41, 0.4, 1.22, -0.02]] },
      { lay: "chase", view: [[0.34, 0.45, 1.5, 0.05], [0.66, 0.45, 1.5, -0.03]], solo: 1 },
      { lay: "hero", view: [[0.3, 0.6, 1.9, 0.16], [0.6, 0.4, 1.6, 0]], solo: 1 },
      { lay: "split", view: [[0.5, 0.46, 1, 0.06], [0.5, 0.46, 1.16, -0.02]], solo: 1 },
    ],
    snakeeyes: [
      { lay: "home", view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1.1, 0.04]] },
      { lay: "cards", view: [[0.5, 0.5, 1.3, -0.14], [0.5, 0.5, 1.12, 0.06]] },
      { lay: "steps", view: [[0.4, 0.4, 1.4, 0.2], [0.6, 0.6, 1.4, 0.05]] },
      { lay: "full", view: [[0.5, 0.5, 2.2, 0.5], [0.5, 0.5, 1.8, 0.2]] },
    ],
    invaders: [
      { lay: "home", view: [[0.5, 0.5, 1, 0], [0.5, 0.54, 1.08, 0]] },
      { lay: "reel", view: [[0.5, 0.3, 1.5, 0], [0.5, 0.62, 1.5, 0]] },
      { lay: "floor", view: [[0.5, 0.5, 1, 0], [0.5, 0.42, 1.12, 0]] },
      { lay: "hero", view: [[0.5, 0.84, 2, 0], [0.5, 0.7, 1.7, 0]] },
    ],
    venom: [
      { lay: "home", view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1.12, 0]] },
      { lay: "hang", view: [[0.5, 0.2, 1.4, 0], [0.5, 0.34, 1.2, 0]] },
      { lay: "reel", view: [[0.5, 0.7, 1.4, 0.04], [0.5, 0.4, 1.4, -0.04]] },
      { lay: "hero", view: [[0.5, 0.8, 1.8, 0], [0.5, 0.72, 1.5, 0]] },
    ],
    xerox: [
      { lay: "home", view: [[0.5, 0.42, 1, 0], [0.5, 0.36, 1.1, 0.02]] },
      { lay: "strips", view: [[0.5, 0.36, 1.25, -0.07], [0.5, 0.44, 1.04, 0.02]], solo: 1 },
      { lay: "splitstrips", view: [[0.5, 0.5, 1.05, 0.04], [0.5, 0.5, 1.22, -0.02]], solo: 1 },
    ],
    highvolt: [
      { lay: "home", view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1.12, 0.03]] },
      { lay: "steps", view: [[0.4, 0.3, 1.5, 0.12], [0.6, 0.7, 1.5, -0.05]] },
      { lay: "hero", view: [[0.5, 0.5, 2.1, 0], [0.5, 0.5, 1.6, 0.1]] },
      { lay: "full", view: [[0.6, 0.6, 1.4, -0.2], [0.5, 0.5, 1.2, 0]] },
    ],
    knockout: [
      { lay: "home", view: [[0.5, 0.5, 1.1, 0.05], [0.5, 0.5, 1, 0]] },
      { lay: "cards", view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1.12, 0.04]] },
      { lay: "steps", view: [[0.5, 0.5, 1.7, -0.2], [0.5, 0.5, 1.4, 0]] },
      { lay: "hero", view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1.22, -0.05]] },
    ],
    rampage: [
      { lay: "home", view: [[0.5, 0.46, 1, 0], [0.5, 0.46, 1.14, 0.05]] },
      { lay: "ring", view: [[0.5, 0.46, 1.02, 0], [0.5, 0.46, 1.02, 0.1]] },
      { lay: "split", view: [[0.5, 0.46, 1.16, 0], [0.5, 0.46, 1.02, 0.08]] },
      { lay: "hero", view: [[0.5, 0.46, 2.6, 0.2], [0.5, 0.46, 1.8, 0]] },
    ],
    blood: [
      { lay: "home", view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1.1, 0.02]] },
      { lay: "hang", view: [[0.5, 0.3, 1.3, 0], [0.5, 0.42, 1.12, 0]] },
      { lay: "reel", view: [[0.3, 0.3, 1.4, 0], [0.5, 0.6, 1.4, 0]] },
      { lay: "hero", view: [[0.7, 0.3, 1.5, 0.1], [0.5, 0.5, 1.2, 0]] },
    ],
    fin: [{ lay: "home", view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1, 0]] }],
  };
  // The sprint keeps one reading spot a lap, so the eye can stay put.
  const paces = ["block", "floor", "reel", "cards"];
  const lengthOf = (words) => words.map(says).join(" ").length;
  const subjectOf = (words) => words.filter((w) => !small(w)).reduce((best, w) => (!best || Math.min(9, says(w).length) + (w.act ? 3 : 0) + (w.end - w.start) * 4 > Math.min(9, says(best).length) + (best.act ? 3 : 0) + (best.end - best.start) * 4 ? w : best), null) || words.at(-1);
  const suits = {
    throat: (n, c) => c <= 15, split: (n, c) => n > 1 && c < 48, splitstrips: (n, c) => n > 1 && c < 48, hero: (n, c, d) => n < 9 && c < 42 && n > 0, cards: (n, c, d) => n > 1 && d / n > 0.13,
    ring: (n, c, d) => n > 1 && c < 31 && c > 8 && d > 0.5, chase: (n, c, d) => n > 2 && n < 9 && d / n > 0.16, steps: (n, c) => n > 2 && c < 40, reel: (n, c) => c > 17, floor: (n, c) => n > 2, full: (n, c) => c > 8 && c < 50, hang: (n, c) => c > 5 && c < 40 && n > 1,
  };
  /** The next way to play a set that suits these words and isn't how the last two shots were laid out. */
  function pick(name, words, at, lays, not) {
    const list = takes[name], n = words.length, c = lengthOf(words), d = Math.max(...words.map((w) => w.end)) - Math.min(...words.map((w) => w.start));
    for (const back of [2, 1, 0, -1]) for (let j = 0; j < list.length; j++) {
      const i = (at + j) % list.length, { lay } = list[i];
      if (back >= 0 && i === not) continue;
      if (back > 0 && lay === "home" && c > 39 && /primer|xerox|thrust|jaws|snakeeyes/.test(name)) continue;
      if ((suits[lay] && !suits[lay](n, c, d)) || lays.slice(0, max(0, back)).includes(lay)) continue;
      return i;
    }
    return 0;
  }

  /** What's left of the last set gets out of the way in its own manner. It's under the words, and gone in a fifth of a second. */
  function leave(g, W, H, was, u) {
    const e = 1 - 0.72 * (1 - u) ** 2.6, d = max(W, H), m = min(W, H), x = W / 2, y = H / 2;
    const c = { jaws: "#fffbe8", primer: "#fff27a", thrust: "#f53728", snakeeyes: "#00694e", invaders: "#f01681", venom: "#b6ff1f", xerox: "#fff1c8", highvolt: "#9effff", knockout: "#ffce12", rampage: "#210733", blood: "#eb0027" }[was];
    if (!c) return;
    g.save(); g.fillStyle = c; g.beginPath();
    if (was === "jaws") {
      // Out through the teeth.
      for (const dir of [-1, 1]) {
        const edge = y + dir * H * 0.62 * e, n = W > H ? 9 : 5, w = W / n;
        g.moveTo(-w, edge + dir * H);
        for (let i = -1; i <= n; i++) { g.lineTo(i * w + (dir > 0 ? w / 2 : 0), edge); g.lineTo((i + 0.5) * w + (dir > 0 ? w / 2 : 0), edge - dir * m * 0.2 * (1 - e)); }
        g.lineTo(W + w, edge + dir * H); g.closePath();
      }
      g.fill();
      for (const dir of [-1, 1]) rect(g, dir < 0 ? "#e8306a" : "#c2185b", 0, y + dir * (H * 0.62 * e + m * 0.13) - (dir < 0 ? H : 0), W, H);
    } else if (was === "primer" || was === "rampage" || was === "knockout") {
      const n = was === "knockout" ? 28 : 60, r = d * (0.1 + 0.75 * e);
      g.rect(0, 0, W, H);
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = r * (was === "knockout" && i % 2 ? 0.66 : 1); g[i ? "lineTo" : "moveTo"](x + q * cos(a), y + q * sin(a)); }
      g.closePath(); g.fill("evenodd");
    } else if (was === "thrust") {
      for (let i = 0; i < 9; i++) { const h = H / 9, q = W * 1.3 * clamp(e * 1.35 - 0.35 * noise(i)); g.rect(q, i * h, W * 1.3, h + 1); }
      g.fill();
    } else if (was === "snakeeyes") {
      for (let i = 0; i < 6; i++) g.rect((i * W) / 6, (i % 2 ? 1 : -1) * H * e, W / 6 + 1, H);
      g.fill();
    } else if (was === "invaders") {
      const q = m / 8;
      for (let j = 0; j * q < H; j++) for (let i = 0; i * q < W; i++) if (noise(i * 7 + j * 31) > e) g.rect(i * q, j * q, q + 1, q + 1);
      g.fill();
    } else if (was === "venom" || was === "blood") {
      const top = H * 1.25 * e, n = W > H ? 12 : 7, w = W / n;
      g.moveTo(0, H * 1.3); g.lineTo(0, top);
      for (let i = 0; i < n; i++) { const dip = H * (0.05 + 0.17 * noise(i + 4)); g.quadraticCurveTo((i + 0.25) * w, top - dip, (i + 0.5) * w, top - dip); g.quadraticCurveTo((i + 0.75) * w, top - dip, (i + 1) * w, top); }
      g.lineTo(W, H * 1.3); g.closePath(); g.fill();
    } else if (was === "xerox") {
      const left = W * 1.15 * e; g.moveTo(W * 1.2, 0);
      for (let i = 0; i <= 40; i++) g.lineTo(left + m * 0.05 * noise(i), (H * i) / 40);
      g.lineTo(W * 1.2, H); g.closePath(); g.fill();
    } else {
      const zig = Array.from({ length: 9 }, (_, i) => [x + (i % 2 ? 1 : -1) * m * 0.12, (H * i) / 8]);
      for (const dir of [-1, 1]) { const far = dir * W * 0.7 * e; g.moveTo(dir < 0 ? -W : 2 * W, 0); for (const [a, b] of zig) g.lineTo(a + far, b); g.lineTo(dir < 0 ? -W : 2 * W, H); g.closePath(); }
      g.fill();
    }
    g.restore();
  }

  // Different compositions for a single shout and a mouthful of words.
  // Long lines get the whole stage when a prop would reduce them to captions.
  function scene({ W, H }, words, { shot: s, until, tempo }) {
    const m = min(W, H), d = max(W, H), wide = W / H > 1.12;
    const leg = min(3, s.leg || 0), quick = s.scene === "breath" || s.scene === "wall";
    const kind = quick ? laps[leg] : s.scene, round = min(2, s.tint ?? s.damage ?? 0);
    const from = s.from || 0, end = until ?? s.until ?? s.next?.from ?? from + 4, span = max(0.1, end - from);
    const empty = !words.length, count = lengthOf(words), crossed = words.some((w, i) => i && w.start < words[i - 1].start);
    const list = takes[kind] || takes.fin, take = quick ? { lay: paces[leg], view: takes.fin[0].view } : list[(s.take || 0) % list.length];
    // Two voices at once can't be shown a card or a row at a time.
    let lay = empty ? "" : crossed && /cards|reel|chase/.test(take.lay) ? "full" : take.lay === "hero" && words.length < 2 ? "one" : take.lay;
    const inside = kind === "jaws" && !empty && (take.throat || lay === "throat" || (lay === "home" && count <= 14 && !s.opening)), solo = !!take.solo || empty;
    const full = lay === "home" && count > 39 && ["primer", "xerox", "thrust", "jaws", "snakeeyes"].includes(kind), flip = (s.home || 0) % 2 !== 0;
    const size = min(W * (wide ? 0.74 : 0.974), H * (wide ? 0.818 : 0.65));
    const box = (x, y, w, h, turn = 0) => ({ x: W * x, y: H * y, w: W * w, h: H * h, turn });
    function bounds() {
      if (quick) return box(0.5, 0.505, 0.887, wide ? 0.66 : 0.57);
      if (full) return box(0.5, 0.5, 0.88, 0.685, -0.035);
      if (kind === "primer") return { x: W * 0.5, y: H * 0.56, w: size * 0.75, h: size * 0.508, turn: -0.06 };
      if (kind === "jaws" && inside) return box(0.5, 0.50, wide ? min(0.64, 1.17 * H / W) : 0.815, wide ? 0.42 : min(0.26, 0.383 * W / H));
      if (kind === "fin") return box(0.5, 0.29, 0.84, 0.37, -0.07);
      if (kind === "xerox") return wide ? box(0.77, 0.5, 0.4, 0.73, -0.08) : box(0.5, 0.763, 0.86, 0.341, -0.088);
      if (kind === "jaws" || kind === "thrust") {
        if (wide) return box(kind === "jaws" ? 0.73 : 0.278, 0.55, 0.433, 0.68, -0.1);
        return box(0.5, 0.705, kind === "thrust" ? 0.828 : 0.88, 0.38, kind === "jaws" ? -0.092 : -0.129);
      }
      if (kind === "snakeeyes") return box(0.5, 0.5, wide ? 0.63 : 0.87, wide ? 0.67 : 0.393, -0.107);
      if (kind === "rampage") return box(0.5, 0.59, wide ? 0.74 : 0.86, wide ? 0.56 : 0.55, -0.065);
      if (kind === "invaders") return box(0.5, 0.5, 0.85, 0.53);
      if (kind === "venom") return box(0.5, 0.5, 0.86, 0.59, 0.058);
      return box(0.5, 0.5, 0.83, 0.66, flip ? 0.064 : -0.087);
    }

    const groups = [];
    function put(ws, b, more = {}) {
      if (!ws.length) return;
      // Turned, the words run up the box.
      if (more.turned) b = { ...b, w: b.h, h: b.w, turn: b.turn - PI / 2 };
      groups.push({ words: ws, box: b, ...more });
    }
    /** Rows of about the same length, small words with the next one. */
    function rows(n) {
      const out = [[]], goal = count / n;
      for (const w of words) {
        const row = out.at(-1), so = lengthOf(row);
        if (row.length && so + says(w).length / 2 > goal && out.length < n && !small(row.at(-1)) && w.space !== undefined && words[words.indexOf(w) - 1]?.space !== false) out.push([w]); else row.push(w);
      }
      return out;
    }
    /** As few words at a time as can be read. */
    function phrases(least) {
      const out = [];
      for (const w of words) { const c = out.at(-1); if (c && (w.start - c[0].start < least || c.at(-1).space === false || (small(c.at(-1)) && lengthOf(c) < 8))) c.push(w); else out.push([w]); }
      if (out.length > 1 && end - out.at(-1)[0].start < least * 0.8) out.at(-2).push(...out.pop());
      return out;
    }
    function ring() {
      ruler ??= board(1, 1).getContext("2d");
      const text = words.map((w) => says(w).toUpperCase());
      if (text.some((x) => kit.RTL?.test(x) || /[\u0900-\u109f\u1780-\u17ff]/.test(x))) return put(words, bounds());
      const font = `100px "${finishes[kind][0]}", sans-serif`; ruler.font = font;
      // The first half arches over it and the second hangs underneath, both the right way up.
      const pieces = [], arcs = rows(2), gap = (w) => (w.space === false ? 4 : 46), reach = min(W * 0.485, H * 0.47);
      const long = (ws) => ws.reduce((a, w) => a + graphemes(says(w).toUpperCase()).reduce((b, c) => b + ruler.measureText(c).width + 4, 0) + gap(w), 0);
      let k = m * 0.0032, R = 0;
      for (let i = 0; i < 8; i++) { R = reach - k * 116; k = min((TAU * 0.43 * R) / max(...arcs.map(long)), m * 0.0032); }
      arcs.forEach((ws, half) => {
        const dir = half ? -1 : 1, r = half ? R + k * 92 : R;
        let a = (half ? PI / 2 : -PI / 2) - (dir * (long(ws) * k)) / R / 2;
        for (const w of ws) {
          const chars = graphemes(says(w).toUpperCase()), lasts = max(0.05, w.end - w.start);
          chars.forEach((c, i) => {
            const wide = ruler.measureText(c).width + 4, turn = a + (dir * wide * k) / R / 2; a += (dir * wide * k) / R;
            pieces.push({ word: w, i: words.indexOf(w), glyphs: [{ s: c, x: 0, w: wide - 4 }], w: wide - 4, x: cos(turn) * r, y: sin(turn) * r, rot: turn + (dir * PI) / 2, sx: k, sy: k * 1.36, up: 78, down: 6, row: half, rows: 2, font, wide: m, lasts, nth: i, lead: w.run || w.over !== undefined ? 0 : min(0.017, (0.3 * lasts) / chars.length) * i });
          });
          a += (dir * gap(w) * k) / R;
        }
      });
      groups.push({ words, box: { x: W / 2, y: H * 0.5, w: R * 2, h: R * 2, turn: 0 }, pieces, spin: 1 });
    }

    const main = empty ? null : subjectOf(words), at = words.indexOf(main), before = words.slice(0, max(0, at)), rest = words.slice(at + 1);
    const lean = (s.index || 0) % 2 ? 1 : -1;
    if (lay === "home" || lay === "throat" || lay === "block") put(words, bounds());
    else if (lay === "full") put(words, box(0.5, 0.5, 0.92, 0.88, 0.035 * lean), { reach: 2.5, most: 7 });
    else if (lay === "one") put(words, box(0.5, 0.5, 0.88, 0.8), { reach: 2.6, turned: !wide && says(main).length > 5 });
    else if (lay === "strips") put(words, box(0.5, wide ? 0.73 : 0.71, wide ? 0.8 : 0.84, wide ? 0.44 : 0.46, 0.04 * lean), { strips: 1, reach: 2 });
    else if (lay === "split" || lay === "splitstrips") {
      const strips = lay === "splitstrips", parts = rows(2);
      if (parts.length < 2) put(words, bounds(), { strips });
      else if (wide) { put(parts[0], box(0.165, 0.5, 0.29, 0.78, -0.05), { reach: 2.2, strips }); put(parts[1], box(0.835, 0.5, 0.29, 0.78, 0.05), { reach: 2.2, strips }); }
      else { put(parts[0], box(0.5, 0.165, 0.88, 0.235, -0.045), { reach: 2.1, strips }); put(parts[1], box(0.5, 0.84, 0.88, 0.235, -0.045), { reach: 2.1, strips }); }
    } else if (lay === "hero") {
      // The word that matters takes the screen, and the rest makes way.
      const a = before.length ? (wide ? 0.24 : 0.2) : 0.03, b = rest.length ? (wide ? 0.24 : 0.19) : 0.03;
      put(before, box(0.5, 0.03 + a / 2, 0.88, a - 0.05, 0.03 * lean), { reach: 2 });
      put([main], box(0.5, a + (1 - a - b) / 2 + 0.01, wide ? 0.88 : 0.86, 1 - a - b - 0.05, 0.03 * lean), { reach: kind === "thrust" ? 2.3 : 3, lead: 1, turned: !wide && says(main).length > 5 && kind !== "thrust" });
      put(rest, box(0.5, 0.975 - b / 2, 0.88, b - 0.05, 0.03 * lean), { reach: 2 });
    } else if (lay === "cards") {
      const cards = phrases(quick ? 0.27 : 0.32);
      // In the bomb, on the table or in the explosion: one shout at a time.
      cards.forEach((c, i) => put(c, inside ? { ...bounds(), turn: i % 2 ? 0.05 : -0.05 } : kind === "primer" ? { ...bounds(), w: size * 1.02, h: size * 0.74, turn: i % 2 ? 0.06 : -0.06 } : box(0.5, 0.5, quick ? 0.9 : wide ? 0.76 : 0.84, wide ? 0.78 : quick ? 0.6 : 0.56, quick ? 0 : i % 2 ? 0.07 : -0.08), { reach: 2.4, most: 4, from: i ? c[0].start : -Infinity, until: cards[i + 1]?.[0].start }));
    } else if (lay === "steps") {
      const parts = rows(min(words.length, count > 26 && !wide ? 4 : 3)), n = parts.length;
      parts.forEach((r, i) => put(r, box(0.5 + (i % 2 ? 1 : -1) * lean * (wide ? 0.09 : 0.035), 0.07 + (0.86 * (i + 0.5)) / n, wide ? 0.72 : 0.84, (0.86 / n) * 0.84, (i % 2 ? 0.07 : -0.07) * lean), { reach: 2.4, most: 2 }));
    } else if (lay === "hang") {
      const n = wide ? min(4, words.length) : count > 20 ? 3 : 2, parts = rows(n);
      parts.forEach((r, i) => wide ? put(r, box((i + 0.5) / parts.length * 0.94 + 0.03, 0.5 + 0.03 * (i % 2 ? 1 : -1), (0.94 / parts.length) * 0.9, 0.84), { reach: 3 })
        : put(r, box(0.06 + (0.88 * (i + 0.5)) / parts.length, 0.5 + 0.015 * (i % 2 ? 1 : -1), (0.88 / parts.length) * 0.88, 0.9), { reach: 2.4, turned: 1, most: 1 }));
    } else if (lay === "floor") {
      // The nearer the row, the bigger.
      const parts = rows(min(words.length, wide ? 3 : count > 30 ? 5 : 4)), q = parts.map((_, i) => 1.34 ** i), sum = q.reduce((a, b) => a + b, 0), top = quick ? 0.16 : wide ? 0.2 : 0.3;
      let y = top;
      parts.forEach((r, i) => { const h = ((0.95 - top) * q[i]) / sum; put(r, box(0.5, y + h / 2, lerp(wide ? 0.5 : 0.6, 0.94, parts.length < 2 ? 1 : i / (parts.length - 1)), h * 0.88), { reach: 2.4, most: 2 }); y += h; });
    } else if (lay === "reel") put(words, box(0.5, 0.5, 0.92, count > 26 ? (wide ? 1.7 : 1.25) : wide ? 1.25 : 0.95), { follow: "y", reach: 2.2, most: 8 });
    else if (lay === "chase") {
      // Phrases parked nose to tail. Each one fills the screen as the camera gets there.
      const pieces = [], b = box(0.5, wide ? 0.56 : 0.6, wide ? 0.84 : 0.88, wide ? 0.66 : 0.4, -0.06);
      let x = 0;
      phrases(0.24).forEach((c, i) => {
        const set = typeset(c, b, { face: finishes[kind][0], most: 2, pad: 6, spare: 36, reach: 2.6 });
        for (const p of set) { p.x += x; p.i = pieces.length; p.stop = i; p.to = x; pieces.push(p); }
        x += W * 1.02;
      });
      groups.push({ words, box: b, pieces, follow: "x" });
    } else if (lay === "ring") ring();

    const write = lettering(groups, words, kind, s, quick, round);
    const impact = (t) => {
      let k = 0;
      for (const w of words) if (t >= w.start) k = max(k, exp((w.start - t) * 12));
      const beat = tempo ? tempo.beat(t) : t * 1.9;
      return 0.84 * k + 0.08 * (1 + cos(TAU * beat));
    };
    const bob = (t) => kind === "primer" && /home|cards/.test(lay) ? m * 0.018 * sin(t * 3) : 0;
    // Look somewhere in the picture without ever seeing past its edges.
    function look(g, t) {
      const [[ax, ay, az, ar], [bx, by, bz, br]] = (wide && take.wide) || take.view, u = 1 - (1 - clamp((t - from) / span)) ** 2;
      const a = lerp(ar, br, u), need = cos(a) + Math.abs(sin(a)) * max(W / H, H / W), zoom = max(az * (bz / az) ** u, need), q = (0.5 * need) / zoom;
      const x = clamp(lerp(ax, bx, u), q, max(q, 1 - q)), y = clamp(lerp(ay, by, u), q, max(q, 1 - q));
      g.translate(W / 2, H / 2); g.rotate(a); g.scale(zoom, zoom); g.translate(-W * x, -H * y);
    }
    function art(g, t) {
      const k = impact(t), age = max(0, t - from), progress = clamp(age / span);
      g.save();
      if (!quick) look(g, t);
      if (quick) sprint(g, W, H, t, k, leg, s.lap || 0);
      else if (kind === "jaws") {
        const color = ["#7035ff", "#0869c9", "#ed159e"][round];
        rect(g, radial(g, W / 2, H * 0.34, d * 0.77, color, "#330989", "#130624"), 0, 0, W, H);
        rays(g, W / 2, H * 0.35, d * 1.4, 23, t * 0.22, "#fca5ff2c", 0, 0.05);
        confetti(g, W, H, t, k, round);
        const w = inside ? min(W * 2.29, H * 3.1) : min(W * (wide ? 0.49 : 0.92), H * (wide ? 0.94 : 0.56));
        const x = W * (wide && !inside && !solo ? 0.254 : 0.5), y = H * (wide || inside || solo ? 0.5 : 0.288);
        g.save(); g.translate(x, y); g.rotate(inside ? -0.02 : -0.13 + sin(t * 2) * 0.046);
        grill(g, 0, 0, w * (0.954 + 0.076 * progress + 0.028 * k), t, k, round); g.restore();
      } else if (kind === "primer") {
        rect(g, radial(g, W / 2, H / 2, d * 0.71, ...[["#feff48", lime, "#84cb00"], ["#ffe04a", "#ff9a14", "#ef4a00"], ["#b8fff6", "#2fd9ff", "#0a78e6"]][round]), 0, 0, W, H);
        rays(g, W / 2, H * 0.56, d, 16, -t * 0.34, ["#1b9f1d45", "#c8220045", "#0a3fd045"][round], 0, -0.27);
        bomb(g, W / 2, H * 0.56 + m * 0.018 * sin(t * 3), size, t, k, round);
      } else if (kind === "thrust") flight(g, W, H, t, k, round, solo);
      else if (kind === "rampage") eclipse(g, W, H, t, k, round);
      else if (kind === "blood") splatter(g, W, H, t, k, round, words);
      else if (kind === "snakeeyes") table(g, W, H, t, k, round);
      else if (kind === "xerox") xerox(g, W, H, t, k, (s.home || 0) % 3, solo && !empty && (lay === "strips" ? "low" : "mid"));
      else if (kind === "invaders") arcade(g, W, H, t, k, round);
      else if (kind === "venom") vapor(g, W, H, t, k, round);
      else if (kind === "highvolt") storm(g, W, H, t, k, round);
      else if (kind === "knockout") comic(g, W, H, t, k, round);
      else drop(g, W, H, t, age, empty);
      g.restore();
      if (full) {
        const scrim = kind === "xerox" ? "#ffdf3fdb" : "#090424b5";
        rect(g, shade(g, 0, H, "#14082e00", [0.2, scrim], [0.8, scrim], "#14082e00"), 0, 0, W, H);
      } else if (take.veil) { g.save(); g.globalAlpha *= 0.4 * ease(age / 0.2); rect(g, take.veil, 0, 0, W, H); g.restore(); }
      if (s.was && s.was !== s.scene && age < 0.2) leave(g, W, H, s.was, age / 0.2);
    }
    function lyrics(g, t) {
      g.save(); if (take.ride) look(g, t);
      write(g, t, impact(t), bob(t)); g.restore();
    }
    const paint = (g, t) => { art(g, t); lyrics(g, t); };
    return Object.assign(paint, { art, lyrics });
  }
  // Short cues can share the same world, even as the words change.
  const verse = ["primer", "thrust", "snakeeyes", "invaders", "venom", "xerox", "highvolt", "knockout", "rampage", "blood", "jaws"];
  const hook = ["jaws", "rampage", "highvolt", "blood", "thrust", "knockout", "venom", "primer"];
  const subjects = [
    [/\b(monster|teeth|bite|mouth|jaw|fangs?)\b/i, "jaws"],
    [/\b(blast|fuse|bomb|explode|dynamite)\b/i, "primer"],
    [/\b(speed|jet|fly|flight|rocket|pilot)\b/i, "thrust"],
    [/\b(moon|night|eclipse|stars?)\b/i, "rampage"],
    [/\b(blood|bleed|ink|red)\b/i, "blood"],
    [/\b(dice|luck|cash|pay|bet|roll)\b/i, "snakeeyes"],
    [/\b(arcade|game|pixel|score)\b/i, "invaders"],
    [/\b(venom|drip|bubbles?|drink|poison|slime)\b/i, "venom"],
    [/\b(film|print|poster|paper|screen|press)\b/i, "xerox"],
    [/\b(shock|wire|voltage|thunder|lightning|electric|power)\b/i, "highvolt"],
    [/\b(hit|smash|fight|punch|pop|knock)\b/i, "knockout"],
  ];
  /** Every pass through the sets goes in another order. */
  const order = (step) => verse[((step % 11) * [1, 4, 3, 5, 2][Math.floor(step / 11) % 5] + Math.floor(step / 11) * 6) % 11];
  const about = (said) => subjects.find(([test]) => test.test(said))?.[1];
  /** When the song goes flat out, and stays there until it's over. */
  function flatOut(all, length) {
    const last = all.at(-1).start, span = 6, rate = (t) => all.reduce((n, w) => n + (w.start >= t && w.start < t + span ? 1 : 0), 0) / span;
    const early = []; for (let t = all[0].start; t < length * 0.68; t += 1.5) early.push(rate(t));
    early.sort((a, b) => a - b);
    const usual = early[early.length >> 1] || 0, late = all.filter((w) => w.start >= length * 0.68 && w.start < length * 0.92);
    let at = Infinity;
    // Backwards from the end: as far as it keeps well above the usual pace.
    for (const w of [...late].reverse()) { if (w.start > last - span) continue; if (rate(w.start) < max(4.5, usual * 1.17)) break; at = w.start; }
    if (Number.isFinite(at) && length - at > 8) {
      // The window looks ahead. Back it out of the last quiet phrase.
      return late.find((w, j) => w.start >= at && late[j + 5]?.start - w.start < 1)?.start ?? at;
    }
    return length < 12 ? Infinity : length * 0.84;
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
    const homes = new Map(), used = {}, kin = [], lays = [];
    const cast = (name, words, not) => { const i = pick(name, words, used[name] || 0, lays, not); lays.unshift(takes[name][i].lay); return i; };
    let visit = 0, step = 0, speed = 0, run, chorusShot = 0, changed = -10;
    if (chunks[0].start > 1.7) add("jaws", 0);
    for (let i = 0; i < chunks.length; i++) {
      const l = chunks[i], prev = chunks[i - 1];
      const from = !shots.length ? 0 : Math.max(l.start - 0.11, prev?.end ?? 0);
      const quick = !l.chorus && (l.start >= fast - 1e-6 || (l.end > fast && l.end - fast > 0.5 * (l.end - l.start)));
      if (prev && from - prev.end > 2.8) add("thrust", prev.end + 0.63);
      const recent = kin.slice(-24);
      if (quick) {
        run ??= from;
        // Hold one point of view across fast lines. Start a fresh page before
        // the words would become a miniature wall of text.
        const part = [l];
        let count = l.words.length;
        while (i + 1 < chunks.length && !chunks[i + 1].chorus && count + chunks[i + 1].words.length <= 10 &&
          chunks[i + 1].start - chunks[i].end < 0.44 && chunks[i + 1].end - l.start < 1.72) {
          part.push(chunks[++i]); count += chunks[i].words.length;
        }
        const ws = part.flatMap((p) => p.words); kin.push(...ws.filter((w) => w.rhyme >= 0).map((w) => w.rhyme));
        add(speed++ % 2 ? "wall" : "breath", from, { was: shots.at(-1)?.scene, run, stop: last, lap: speed, leg: Math.min(laps.length - 1, Math.floor(((l.start - run) / Math.max(1, last - run)) * laps.length)), kin: recent, words: ws, label: part.map((p) => p.label).join(" ") });
        continue;
      }
      const said = l.words.map(kit.meant || says).join(" "), key = said.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, "");
      kin.push(...l.words.filter((w) => w.rhyme >= 0).map((w) => w.rhyme));
      if (l.chorus && (l.opens || !prev?.chorus)) { visit++; chorusShot = 0; }
      // The first appearance chooses a set. The repeat keeps it, with another staging
      // and another colour. Avoid toggling full palettes on very fast cuts.
      const lastShot = shots.at(-1), again = l.chorus && homes.get(key);
      const subject = about(said), after = chunks[i + 1] && about(chunks[i + 1].words.map(kit.meant || says).join(" "));
      let name = subject || (i === 0 ? "jaws" : l.chorus ? hook[chorusShot % hook.length] : order(step));
      if (l.chorus) chorusShot++;
      if (i && !l.chorus && !subject) {
        const recent = shots.slice(-3).map((shot) => shot.scene);
        while (recent.includes(name) || name === after) name = order(++step);
        step++;
      }
      // Two lines in a row about the same thing still get two sets.
      if (lastShot?.words.length && name === lastShot.scene) for (let j = 1; name === lastShot.scene || name === after; j++) name = l.chorus ? hook[(chorusShot + j) % hook.length] : order(step + j - 1);
      const held = lastShot?.words.length && !again && lastShot.run == null && from - changed < 0.63;
      if (held) name = lastShot.scene;
      if (again && !(lastShot?.words.length && lastShot.scene === again.scene)) name = again.scene;
      if (name !== lastShot?.scene) changed = from;
      const back = again && name === again.scene, home = back ? again.home : held ? lastShot.home : used[name] || 0;
      const damage = held ? lastShot.damage : l.chorus ? visit - 1 : visit;
      // Warm each wildlife print independently through show.js's idle rehearsal.
      const thing = name === "xerox" ? home % 3 : undefined;
      // A line that returns finds its set again, played another way than last time.
      const take = held ? lastShot.take : i ? cast(name, l.words, back ? again.take : undefined) : 0;
      // While a set is held, so are its colours: only the words change.
      const tint = held ? lastShot.tint : l.chorus ? Math.min(2, damage) : (used[name] || 0) % 3;
      add(name, from, { thing, take, was: held ? undefined : lastShot?.scene, tint, words: l.words, label: l.label, chorus: l.chorus, home, damage, kin: recent, opening: back ? again.opening : held ? lastShot.opening : !i });
      if (back) again.take = take;
      else if (l.chorus && !again) homes.set(key, { scene: name, home, take, opening: !i });
      if (!held) used[name] = (used[name] || 0) + 1;
    }
    // If playback stops on a word, keep that word and drop the mic beneath it.
    if (length - last > 0.84) add("fin", last + 0.08, { was: shots.at(-1).scene });
    else if (speed > 1 && shots.at(-1).words.length <= 4 && length - shots.at(-1).from > 0.54) shots.at(-1).scene = "fin";
    shots.forEach((s, i) => { s.until = shots[i + 1]?.from ?? length; });
    return shots;
  }
  function stage(shots, end) {
    // Unavailable lyrics: let the host supply the title and artist cues.
    shots.forEach((s, i) => Object.assign(s, {
      scene: i ? verse[(i - 1) % verse.length] : "jaws",
      index: i, take: 0, home: 0, opening: !i, damage: Math.floor(i / verse.length),
      until: shots[i + 1]?.from ?? end, wipe: "cut", way: 0,
    }));
  }
  return {
    id: "godzilla", name: "Godzilla",
    match: (title, artists) => /^godzilla$/i.test(title) && artists.some((a) => /^eminem$/i.test(a.trim())),
    casts: [{ loud: ["anton", "any"], voice: "anton", odd: "any" }],
    needs: [...new Set(Object.values(finishes).map(([face]) => face))],
    hits: ["stamp"], knock: 0, shout: 0, life: 0, gusto: 0.7, grit: 0, ways: [0], wipes: ["cut"],
    only: { jaws: 1 }, titles: ["jaws"], rest: "jaws", photos: ["snarl", "spines", "gape"],
    inks: [{ ground: ink, hero: milk, a: lime, b: "#ff3b76", mode: "source-over" }],
    scenes: Object.fromEntries([...verse, "breath", "wall", "fin"].map((id) => [id, scene])),
    script, stage,
  };
});
