// Under Your Spell · FLASHBURN
// Jewellery in direct flash, then the afterimage. All coordinates derive from
// playback time. A seek can land in the middle of any exposure or refrain.
Show.tailor((kit) => {
  "use strict";
  const { TAU, clamp, lerp, plate, board } = kit;
  const { abs, sin, cos, exp, PI, min, max, pow, sqrt } = Math;
  const ink = "#080512", pearl = "#fff8ec", ice = "#bdedff", pink = "#ff4488";
  const smooth = (v) => (v = clamp(v), v * v * (3 - 2 * v));
  const fract = (x) => x - Math.floor(x);
  const rand = (i) => fract(sin(72.14 * i + 1.21) * 51782);
  const says = kit.says || ((w) => w.sung ?? w.text);
  const meant = kit.meant || ((w) => w.yours ? says(w) : w.part || w.text);
  function paint(g, fill, stroke, weight) {
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.lineWidth = weight; g.strokeStyle = stroke; g.stroke(); }
  }
  function rect(g, c, x, y, w, h) {
    g.fillStyle = c; g.fillRect(x, y, w, h);
  }
  function frame(g, x, y, w, h, r, c, line, px) {
    g.beginPath(); g.roundRect(x, y, w, h, r); paint(g, c, line, px);
  }
  function oval(g, x, y, w, h, a, fill, line, px) {
    g.beginPath(); g.ellipse(x, y, w, h, a, 0, TAU);
    paint(g, fill, line, px);
  }
  function disc(g, x, y, r, c) {
    g.beginPath(); g.arc(x, y, r, 0, TAU); paint(g, c);
  }
  function wire(g, c, w, ...xy) {
    g.beginPath(); g.moveTo(xy[0], xy[1]);
    for (let i = 2; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
    paint(g, null, c, w);
  }
  function palette(f, colors) {
    colors.forEach((c, i) => Array.isArray(c) ? f.addColorStop(...c) : f.addColorStop(i / (colors.length - 1), c));
    return f;
  }
  const shade = (g, y, h, ...c) => palette(g.createLinearGradient(0, y, 0, y + h), c);
  const side = (g, x, w, ...c) => palette(g.createLinearGradient(x, 0, x + w, 0), c);
  const pool = (g, x, y, r, ...c) => palette(g.createRadialGradient(x, y, 0, x, y, r), c);
  const metal = ["#232036", "#f7faff", "#9aa7cf", "#4b476d", "#191734", "#d0e3ff", "#fffef8", "#605e88"];
  function halo(g, x, y, r, c) {
    if (r > 0) rect(g, pool(g, x, y, r, c, c.slice(0, 7) + "00"), x - r, y - r, r * 2, r * 2);
  }
  function glint(g, x, y, d, c = "#ffffff", a = 0, ratio = 0.64) {
    if (d < 0.1) return;
    g.save(); g.translate(x, y); g.rotate(a);
    halo(g, 0, 0, d * 0.8, c + "61");
    g.scale(d * ratio, d);
    g.beginPath(); g.moveTo(0, -1);
    g.bezierCurveTo(0.06, -0.084, 0.08, -0.048, 1, 0);
    g.bezierCurveTo(0.08, 0.048, 0.06, 0.084, 0, 1);
    g.bezierCurveTo(-0.06, 0.084, -0.08, 0.048, -1, 0);
    g.bezierCurveTo(-0.08, -0.048, -0.06, -0.084, 0, -1);
    paint(g, c); g.restore();
  }
  function dust(g, W, H, t, c, n = 67) {
    const m = min(W, H);
    for (let i = 0; i < n; i++) {
      const x = W * fract(rand(i) + cos(t * 0.35 + i) * 0.039);
      const y = H * fract(rand(i + 69) - t * (0.008 + 0.035 * rand(i + 2)));
      const k = (1 + sin(i * 3.17 + t * (i % 3 + 1))) / 2;
      if (i % 7 === 0) glint(g, x, y, m * 0.087 * k ** 3, c, 0.2 * sin(t));
      else disc(g, x, y, m * (0.0007 + 0.003 * k), c + "a0");
    }
  }

  // Draw only the visible stretch of a necklace. Individual links rotate
  // about alternating axes. The last one stays inside the bail.
  function chain(g, x, y, angle, length, size, t) {
    g.save(); g.translate(x, y); g.rotate(angle);
    const step = size * 0.73;
    const silver = side(g, -size * 0.4, size * 0.8, ...metal);
    for (let i = 0; i <= length / step; i++) {
      const a = i * 0.28 + t * 1.6;
      const r = size * (i % 2 ? 0.156 : 0.32) * (1 + 0.15 * sin(a));
      const b = -i * step;
      oval(g, 0, b, r, size * 0.55, 0.09 * cos(a), null, "#080413", size * 0.246);
      oval(g, 0, b, r, size * 0.55, 0.09 * cos(a), null, silver, size * 0.184);
      oval(g, -r * 0.93, b - 0.14 * size, size * 0.045, 0.21 * size, 0.24, "#ffffff");
      if (cos(a) > 0.974) glint(g, 0, b, size * (cos(a) - 0.974) * 87, "#ffffff", angle);
    }
    g.restore();
  }

  function pendant(g, W, H, t, k, n, empty) {
    const wide = W > H * 1.13, m = min(W, H), d = max(W, H);
    const red = ["#fa084f", "#003cff", "#d10724"][n];
    const x = W * (wide && !empty ? 0.295 : 0.5);
    const y = H * (wide || empty ? 0.514 : 0.348);
    const w = min(W * (empty ? 0.91 : wide ? 0.548 : 0.893), H * (empty || wide ? 0.93 : 0.59));
    rect(g, pool(g, x, y, d * 0.78, red, [0.37, n === 1 ? "#191050" : "#51052b"], [0.67, "#100719"], "#03020b"), 0, 0, W, H);
    const angle = 0.069 * sin(t * 2.4) + 0.022 * k;
    // Unfocused points reflected in the stones.
    for (let i = 0; i < 21; i++) {
      const r = (0.021 + 0.142 * rand(i) ** 3) * m;
      const X = W * fract(rand(i + 36) + sin(i + t * 0.4) * 0.051);
      const Y = H * fract(rand(i + 116) - t * 0.039);
      disc(g, X, Y, r, pool(g, X, Y, r, "#ffc5ef00", [0.85, "#fff3ff0c"], "#ffbdd936"));
    }
    dust(g, W, H, t, "#fff8fd", 86);
    g.save(); g.translate(x + m * angle * 0.33, y + m * 0.017 * sin(t * 2.7)); g.rotate(angle);
    for (const dir of [-1, 1]) chain(g, 0, -w * 0.316, dir * 0.57 - angle * 0.61, H * 0.92, w * 0.036, t + dir);
    halo(g, 0, 0, w * 0.65, red + "bb");
    relic(g, 0, 0, w, t, k, n); g.restore();
    // A lens streak slides off the right bevel on a struck word.
    const sx = x + w * (0.25 + 0.04 * sin(t * 2.4)), sy = y - w * 0.15;
    glint(g, sx, sy, w * (0.028 + 0.118 * k), "#fff3ff", 0.08, 2.05);
  }

  function gaze(g, W, H, t, k, n, empty) {
    const x = W * 0.5, y = H * (empty ? 0.5 : 0.402);
    const d = max(W, H), m = min(W, H), w = min(W * 1.155, H * 1.46);
    const c = ["#127bff", "#c114a4", "#fc1830"][n];
    rect(g, pool(g, x, y, d * 0.655, c, [0.28, "#101c48"], [0.64, "#070924"], "#020309"), 0, 0, W, H);
    // Thin shafts of light fan away from the contact lens.
    for (let i = 0; i < 94; i++) {
      const a = i * 2.4 + t * 0.061, r = m * (0.33 + 0.06 * sin(t + i * 1.36));
      const l = r * (1.03 + rand(i + 3) * 0.83);
      wire(g, i % 3 ? c + "4b" : "#c5e8ff48", m * (0.001 + 0.002 * rand(i)), x + cos(a) * r, y + sin(a) * r * 0.67, x + cos(a) * l, y + sin(a) * l * 0.67);
    }
    dust(g, W, H, t, "#e1fbff", 45);
    iris(g, x, y, w, t, k, n);
    for (let j = 0; j < 5; j++) {
      const b = H * fract(j * 0.2 + t * 0.09);
      rect(g, shade(g, b, m * 0.083, "#0b032300", "#12072b35", "#07041c00"), 0, b, W, m * 0.083);
    }
  }

  function bloom(g, W, H, t, k, n, empty) {
    const m = min(W, H), wide = W > H * 1.13;
    rect(g, shade(g, 0, H, "#59001a", "#f30034", "#890411", "#290015"), 0, 0, W, H);
    dust(g, W, H, t, "#ffa7a8", 34);
    const w = min(W * (wide ? 0.51 : 0.89), H * (wide ? 1.12 : 0.59));
    const x = W * (empty ? 0.5 : wide ? 0.735 : 0.549);
    const y = H * (empty ? 0.49 : wide ? 0.5 : 0.321);
    halo(g, x, y, w * 0.87, "#ff642ea6");
    g.save(); g.translate(x, y); g.rotate(0.12 + 0.095 * sin(t * 0.72));
    lily(g, 0, 0, w, t, k, n); g.restore();
    g.save(); g.translate(wide ? W * 0.07 : W * 0.037, H * 0.962);
    g.rotate(2.94 + 0.075 * cos(t * 0.96));
    lily(g, 0, 0, w * 0.69, t + 0.7, k, n); g.restore();
    for (let i = 0; i < 16; i++) {
      const a = t * 0.7 + i, r = (0.008 + 0.027 * rand(i)) * m;
      const X = W * fract(rand(i + 5) + 0.061 * sin(a)), Y = H * fract(t * (0.08 + rand(i + 3) * 0.12) + rand(i + 33));
      oval(g, X, Y, r, r * (0.1 + 0.29 * abs(cos(a))), -a, "#fff2ddab");
    }
  }
  // A cut stone in a thorn setting. Only immutable outlines are shared between
  // frames. The reflections travel with song time, independently of the beat.
  function relic(g, x, y, w, t, k, round) {
    const { sin, cos, PI } = Math, dark = "#09071c", ice = "#edffff";
    const line = relic.paths || (relic.paths = new Map());
    const path = d => {
      if (!line.has(d)) line.set(d, new Path2D(d));
      return line.get(d);
    };
    const paint = (d, c, stroke, weight) => {
      const p = path(d);
      if (c) { g.fillStyle = c; g.fill(p); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = weight; g.stroke(p); }
    };
    const beam = (a,b,c,d, ...arr) => {
      const l = g.createLinearGradient(a,b,c,d);
      arr.forEach((v,i) => l.addColorStop(i / (arr.length - 1), v));
      return l;
    };
    const night = ["#0b0925","#60547e","#d6dcff","#ffffff","#92b8e4","#282444","#09081c","#6b6990","#ffffff","#bfe5ff","#322f55","#0b0917","#9c8ac6","#fbffff","#9db9df","#251736"];
    const v = 24 * sin(t * 1.8);
    const chrome = beam(-145, -280+v, 119, 296+v, ...night);
    const steel = beam(-141, 154, 183, -210+v, ...night);
    const cold = round === 1;
    const tones = cold
      ? ["#010421","#070c5c","#2020bc","#1156ff","#34c9ff","#cfffff"]
      : round === 2 ? ["#11000b","#380014","#87031e","#ed0f17","#ff6229","#fff6d8"]
      : ["#230018","#610034","#ba0043","#ff004b","#ff5093","#ffe2f4"];
    const shine = (X,Y,r,phase) => {
      const a = .16 + .87 * ((cos(phase + t * 3.9) + 1) / 2) ** 6 + k * .26;
      g.save(); g.translate(X,Y); g.rotate(.22 + .24 * sin(phase + t)); g.scale(r*a,r*a);
      const flare = g.createRadialGradient(0,0,0,0,0,1.08);
      flare.addColorStop(0,ice); flare.addColorStop(.24,"#b6faff9f"); flare.addColorStop(1,"#d4abff00");
      g.fillStyle = flare; g.fillRect(-1.1,-1.1,2.2,2.2);
      paint("M0 -1.32 Q.035 -.04 1.02 0 Q.035 .04 0 1.32 Q-.035 .04 -1.02 0 Q-.035 -.04 0 -1.32", "#fff");
      g.rotate(.7854); g.scale(.49,.49);
      paint("M0 -1.32 Q.035 -.04 1.02 0 Q.035 .04 0 1.32 Q-.035 -.04 -1.02 0 Q-.035 -.04 0 -1.32", "#fff");
      g.restore();
    };
    g.save(); g.translate(x,y); g.scale(w/1000,w/1000);
    g.lineJoin = "round"; g.lineCap = "round";
    // Fixed bail, moving pendant.
    g.beginPath(); g.arc(0,-316,27,0,PI*2);
    for (const [c,width] of [[dark,23],[beam(-22,-351,24,-281,...night.slice(0,10)),18],["#ffffff6b",3]]) {
      g.lineWidth = width; g.strokeStyle = c; g.stroke();
    }
    const pulse = 1 + .016 * k + .005 * cos(3*t);
    g.translate(0,-316); g.scale(pulse,pulse); g.translate(0,316);
    paint("M-12 -296 Q-31 -221 -88 -233 L-29 -181 L0 -128 L29 -181 L88 -233 Q31 -221 12 -296Z", steel, dark, 6);
    paint("M0 -287 L20 -224 L0 -183 L-20 -224Z", chrome, ice, 3);
    paint("M0 -251 L12 -224 L0 -196 L-12 -224Z", tones[3], dark, 3);
    paint("M0 -251 L0 -223 L-12 -224Z", tones[5]);
    paint("M-59 212 Q-2 277 0 354 Q2 277 59 212Z", steel, dark, 5);
    paint("M0 278 L0 346 Q2 306 23 263Z", ice);
    // Twin sickle blades. Opposing reflections meet along the ridges.
    for (const side of [-1,1]) {
      g.save(); g.scale(side,1);
      paint("M45 -184 Q99 -244 92 -331 Q139 -229 209 -198 Q276 -160 335 -294 Q323 -212 294 -180 Q414 -187 493 -265 Q409 -74 323 -54 Q488 4 497 -111 Q513 28 325 9 Q442 74 481 174 Q387 76 274 116 Q316 150 429 262 Q264 143 191 155 Q92 200 98 313 Q61 210 114 133 L215 -89Z", chrome, dark, 7);
      paint("M216 -205 Q278 -165 328 -270 Q267 -110 216 -164Z", steel);
      paint("M92 -331 Q139 -214 190 -206 L115 -235Z", ice);
      paint("M276 -198 Q315 -228 335 -294 Q315 -228 302 -197Z", ice);
      paint("M93 -322 Q112 -197 75 -184 L124 -206Z", "#eff5ff");
      paint("M215 -101 Q417 -176 493 -265 Q394 -77 291 -66Z", steel);
      paint("M278 -148 Q433 -177 492 -263 Q390 -170 278 -118Z", "#fff");
      paint("M221 -77 Q309 -51 409 -80 L364 -53 Q393 -34 463 -35 Q436 -22 340 -33 Q439 9 497 -111 Q456 26 265 -7Z", steel, dark, 4);
      paint("M294 -56 Q349 -58 382 -68 L342 -49 Q410 -29 457 -35 L362 -26 L388 -16 Q333 -16 294 -56Z", chrome);
      paint("M293 -23 Q477 45 497 -111 Q503 51 300 3Z", chrome);
      paint("M305 -16 Q432 43 500 -70 Q460 24 305 -4Z", ice);
      paint("M202 40 Q395 10 481 174 Q390 43 198 108Z", steel, dark, 3);
      paint("M250 72 Q413 37 472 161 Q395 49 253 83Z", ice);
      paint("M142 155 Q302 62 429 262 Q273 71 142 175Z", chrome, dark, 6);
      paint("M174 143 Q299 92 415 246 Q313 128 174 158Z", ice);
      paint("M91 196 Q110 107 234 109 Q145 138 139 204 L116 191 L98 313 Q68 258 91 196Z", steel, dark, 5);
      paint("M98 307 Q87 219 147 155 Q119 211 116 191Z", ice);
      paint("M140 123 Q293 44 322 34 L390 42 Q319 58 317 156 Q289 136 277 98 Q134 152 140 123Z", chrome, dark, 4);
      paint("M230 47 Q316 2 389 35 Q310 17 251 69Z", tones[4]+"86");
      paint("M391 40 Q339 42 326 74 L331 56Z", "#efffff");
      paint("M301 -82 C363 -107 426 -157 473 -223 Q384 -109 301 -75Z", tones[4]+"b0");
      paint("M300 -67 Q385 -115 462 -211 Q400 -131 300 -58Z", ice);
      paint("M388 -20 Q427 -18 466 -44 Q431 -16 386 -15Z", "#e7faffc0");
      paint("M295 26 Q452 56 497 -100 Q481 -33 435 -16 Q405 21 290 14Z", ice);
      paint("M246 126 Q283 99 401 200 Q307 111 246 135Z", ice);
      paint("M272 144 Q336 165 411 247 Q325 170 249 141Z", tones[4]+"84");
      paint("M336 58 Q390 47 462 143 Q425 98 389 87Z", tones[4]+"83");
      paint("M317 156 Q310 128 324 93 Q309 119 311 141Z", ice);
      paint("M278 81 Q318 49 377 44 Q314 56 317 147 L304 81Z", ice);
      g.restore();
    }
    const heart = "M0 -166 C88 -315 293 -275 307 -102 C320 48 129 165 0 291 C-129 165 -320 48 -307 -102 C-293 -275 -88 -315 0 -166Z";
    const layer = (scale,fill,edge,width) => {
      g.save(); g.scale(scale,scale); paint(heart,fill,edge,width); g.restore();
    };
    layer(1.03,chrome,dark,7);
    layer(.992,steel,ice,3);
    layer(.955,chrome,dark,5);
    layer(.926,"#27213d",ice,2);
    layer(.83,steel,dark,4);
    layer(.788,chrome,ice,4);
    // Calibrated stones alternate broad highlights with deep blue facets.
    const rib = [[0,-166],[30,-205],[64,-233],[102,-251],[148,-258],[188,-253],[229,-237],[271,-200],[294,-158],[307,-102],[305,-56],[290,-9],[265,34],[229,79],[188,123],[147,160],[101,200],[52,243],[0,291]];
    const hearts = [[0,-92],[19,-104],[48,-114],[79,-109],[101,-100],[122,-86],[131,-68],[136,-52],[137,-34],[133,-17],[119,16],[104,33],[85,54],[70,72],[47,91],[30,113],[19,120],[9,125],[0,137]];
    const palette = tones.map(c => [1,3,5].map(i => parseInt(c.slice(i,i+2),16)));
    const cuts = (a,b,c,fill) => {
      g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.closePath();
      g.fillStyle=fill; g.fill();
    };
    layer(.768,beam(-63,-193,60,220,tones[4],tones[2],tones[0],tones[3],tones[1]),dark,5);
    g.save(); g.scale(.745,.745); g.clip(path(heart));
    for (const s of [1,-1]) {
      g.save(); g.scale(s,1);
      const ring = rib.map(([a,b],i) => [a*.731,b*.788 + (i%2 ? 10 : -5)]);
      const cut = (i,j) => {
        const a = .5 + .5 * sin(i*3.93 + s*1.31 + j*7.52 + .65 * sin(t*2.4 + i + j) + k*.31);
        const u = Math.min(5,Math.max(0, a*(i<8 || i>13 ? 5.85 : 5.02) - .56));
        const lo = Math.min(4,Math.floor(u)), f = u-lo;
        return "rgb("+palette[lo].map((c,b) => Math.round(c + (palette[lo+1][b]-c)*f)).join(",")+")";
      };
      for(let i=0;i<rib.length-1;i++) {
        const j = i+1;
        cuts(rib[i],rib[j],ring[i],cut(i,0));
        cuts(rib[j],ring[i],ring[j],cut(i,1));
        cuts(ring[i],ring[j],hearts[j],cut(i,2));
        cuts(hearts[i],ring[i],hearts[j],cut(i,3));
      }
      g.restore();
    }
    g.beginPath(); for(const [a,b] of hearts) g.lineTo(a,b);
    for(let i=hearts.length-2;i>0;i--) g.lineTo(-hearts[i][0],hearts[i][1]);
    g.closePath(); g.fillStyle=beam(-45,-111,48,119,tones[3],tones[2],tones[1],tones[2],tones[4]); g.fill();
    const gloss = beam(-100+3*v,-210,-22+3*v,141,"#ffffff00","#ffffffa8","#ffffff33","#ffffff00","#ffffff00");
    paint("M-307 -10 L-310 -300 L330 -300 L320 -164 Q141 -10 3 -23 Q-241 -85 -307 51Z",gloss);
    paint("M-251 -129 Q-214 -256 -78 -196 Q-171 -208 -251 -129Z","#fffcfbcb");
    paint("M60 181 Q202 32 243 34 Q122 129 60 181Z",tones[5]+"8f");
    g.restore();
    // Dark escutcheon inside the gem.
    const key="M-14 3 A39 39 0 1 1 14 3 L33 66 L-33 66Z";
    paint(key,chrome,dark,9); paint(key,null,ice,3);
    g.save(); g.translate(0,-4); g.scale(.72,.72); paint(key,"#13061d",steel,5); g.restore();
    paint("M-6 7 L-18 37 L-5 37Z",tones[2]);
    for (const side of [1,-1]) {
      g.save(); g.scale(side,1);
      for (let i=1;i<rib.length-1;i++) {
        const [X,Y]=rib[i];
        g.save(); g.translate(.883*X,.883*Y); g.rotate(i*.55);
        const a = (sin(3.2*t+side*i)+1)*.5;
        g.scale(.82+.21*a,.82+.21*a);
        paint("M0 -12 L9 -9 L12 0 L9 9 L0 12 L-9 9 L-12 0 L-9 -9Z", "#95a2d0",dark,4);
        paint("M-12 0 L-9 -9 L0 -12 L12 0 L0 12 L-9 9 L0 0Z",ice);
        paint("M0 -12 L8 0 L0 -3 L-9 8 L0 0 L-9 -9Z","#68729c");
        paint("M0 -6 L5 0 L0 6 L-6 0Z","#ffffff");
        g.restore();
      }
      g.restore();
    }
    paint("M0 221 L17 239 L0 261 L-17 239Z", steel, ice, 2);
    paint("M-12 239 L0 229 L0 254Z", ice);
    shine(-186,-181,57,0); shine(243,17,35,3.8); shine(-48,181,38,5.1);
    shine(361,-155,36,1.67); shine(-335,51,30,4.7); shine(13,-52,18,3);
    shine(-451,-20,22,.55); shine(319,144,19,3.8); shine(0,240,23,2.1);
    g.restore();
  }
  // Contact lens. Cache the static capillaries, fibres and specular shapes.
  // Lids, reflections, the dilating pupil and the tear use song time.
  function iris(g, x, y, w, t, k, round) {
    const { sin, cos, exp, pow, PI } = Math, tick = Math.max(0, Math.min(1, k));
    const hash = i => { const s = 15739 * sin(i * 83.453 + 0.4); return s - Math.floor(s); };
    const [deep, body, bright, light, tint] = [
      ["#0b1665","#167ddb","#59eeff","#ccffff","#7957ff"],
      ["#390878","#8037e1","#ff71e4","#ffdaf9","#ee3daa"],
      ["#4c021f","#dc0925","#ff652c","#fff19f","#ff1247"]
    ][round % 3];
    const pathCache = iris.shapes || (iris.shapes = new Map());
    function shape(d) {
      if (!pathCache.has(d)) pathCache.set(d, new Path2D(d));
      return pathCache.get(d);
    }
    const black = "#020212", ice = "#edffff", white = "#ffffff";
    function colors(grad, tones) {
      tones.forEach((v,i)=>Array.isArray(v)?grad.addColorStop(...v):grad.addColorStop(i/(tones.length-1),v));
      return grad;
    }
    const ramp = (a,b,c,d,...tones) => colors(g.createLinearGradient(a,b,c,d), tones);
    const pool = (a,b,r,...tones) => colors(g.createRadialGradient(a,b,0,a,b,r), tones);
    function fill(p,c) { g.fillStyle=c; g.fill(p); }
    function line(p,c,r) { g.strokeStyle=c; g.lineWidth=r; g.stroke(p); }
    function dot(a,b,r,c,ry=r) {
      g.beginPath(); g.ellipse(a,b,r,ry,0,0,2*PI); g.fillStyle=c; g.fill();
    }
    function spark(a,b,s,c,theta=0) {
      dot(a,b,s,pool(a,b,s,white,c+"69",c+"00"));
      g.save(); g.translate(a,b); g.rotate(theta); g.scale(s,s);
      fill(shape("M0 -1.32 C.026 -.052 .06 -.035 1.02 0 C.06 .035 .026 .052 0 1.32 C-.026 .052 -.06 .035 -1.02 0 C-.06 -.035 -.026 -.052 0 -1.32"),white);
      g.restore();
    }
    if (!iris.etch) {
      const paths = Array.from({length:5},()=>new Path2D());
      for (let i=0;i<560;i++) {
        const p=paths[i%4], a=(i+hash(i))*2*PI/560;
        const u=(r,j=0)=>r*cos(a)+j*sin(a), v=(r,j=0)=>r*sin(a)-j*cos(a);
        const outer=123+hash(i+7)*47, inner=48+hash(i+11)*55;
        const wind=sin(a*25)+sin(a*44)*1.3, h=10*wind*(.5+hash(i+55)), r=91+18*hash(i+116);
        p.moveTo(u(outer),v(outer));
        p.bezierCurveTo(u(121,h),v(121,h),u(r,-h*.5),v(r,-h*.5),u(inner),v(inner));
        p.bezierCurveTo(u(r,6-h*.65),v(r,6-h*.65),u(127,h),v(127,h),u(outer),v(outer));
      }
      const veins=paths[4];
      for (let i=0;i<40;i++) {
        const dir=i%2?1:-1, z=hash(i)*150-75;
        const ox=dir*431, ex=dir*(186+hash(i+83)*140);
        veins.moveTo(ox,z*.5);
        veins.bezierCurveTo(dir*340, z*.56-20, ex+31*dir, z+24*sin(i), ex,z);
        veins.quadraticCurveTo(ex-3*dir,z-10,ex-22*dir,z+12*sin(i));
      }
      iris.etch=paths;
    }
    // The fold rolls down the cornea. Its lower edge is also the clip edge.
    const phase = ((t+1.236)%3.87+3.87)%3.87-1.935;
    const blink = exp(-((phase/(phase < 0 ? .069 : .104))**2));
    const openness = (1-blink)*(.977+.023*cos(t*2.28));
    const u1=137-openness*336, u2=189-openness*386;
    const ix=33*sin(.81*t)+11*sin(1.7*t+.9)+5*Math.tanh(5*sin(2*t)), iy=-14+6*cos(1.96*t);
    const arch = new Path2D();
    arch.moveTo(-397,32);
    arch.bezierCurveTo(-179,u1,144,u2,384,-39);
    const bowl=new Path2D();
    bowl.moveTo(384,-39); bowl.bezierCurveTo(144,189,-179,137,-397,32);
    const aperture = new Path2D();
    aperture.moveTo(-397,32); aperture.bezierCurveTo(-179,u1,144,u2,384,-39);
    aperture.bezierCurveTo(144,189,-179,137,-397,32);
    g.save(); g.translate(x,y); g.scale(w/1000,w/1000); g.rotate(-.048);
    g.lineCap="round"; g.lineJoin="round";
    // A cushion of pearlescent eyeshadow makes the black lash fan legible.
    g.save(); g.scale(1,.63);
    dot(0,-51,537,pool(0,-51,537,deep,tint+"d9",[.64,body+"ae"],tint+"00"));
    g.restore();
    g.save(); g.scale(1,.58);
    dot(24,-67,508,pool(24,-67,508,black,[.34,black],[.61,deep+"aa"],deep+"00"));
    g.restore();
    const fold = new Path2D();
    fold.moveTo(-437,30); fold.bezierCurveTo(-180,u1-127,134,u2-111,414,-68);
    fold.bezierCurveTo(100,u2-159,-184,u1-138,-437,30);
    fill(fold,ramp(-437,0,414,0,light+"00",bright+"88",tint+"dd",tint+"00"));
    line(bowl,black,28); line(bowl,tint,14);
    line(bowl,body,12); line(bowl,ice,6);
    g.save(); g.clip(aperture);
    // The white is brightest near the centre, blue under the lid.
    g.save(); g.scale(1,.714);
    dot(0,25,478,pool(0,25,478,"#ffffff","#efffff",[.67,"#a4bce2"],[.82,"#856d9e"],"#0e0b2f"));
    g.restore();
    g.save(); g.translate(-34,-122); g.scale(1,.456);
    dot(0,0,630,pool(0,0,630,"#25155000",[.65,"#25245200"],[.82,"#32264944"],[.93,"#231533b8"],"#100725"));
    g.restore();
    line(iris.etch[4],"#a4114335",1);
    g.save(); g.translate(ix,iy);
    const pupil=68+21*tick+7*sin(t*3);
    dot(0,0,183,pool(0,0,183,deep,[.4,body],[.64,bright],[.84,body],[.94,deep],black));
    g.save(); g.rotate(.056*sin(t*.9));
    const colours=[deep+"aa",black+"b7",bright+"d6",light+"94"];
    for(let i=0;i<4;i++)fill(iris.etch[i],colours[i]);
    g.restore();
    dot(0,0,179,pool(0,0,179,black,[.45,black+"00"],[.82,deep+"00"],[.96,black+"df"],black));
    dot(0,0,pupil+37,pool(0,0,pupil+37,black,[.57,deep],[.69,bright+"9e"],bright+"00"));
    dot(0,0,pupil,pool(-19,-36,pupil*1.6,"#07092b","#010011","#000004","#150631"));
    // On the return the pendant is caught in the pupil.
    if (round > 0) {
      g.save(); g.globalAlpha *= .88;
      g.rotate(.12*sin(t)); relic(g, 0, 1, pupil*1.94, t, k, round===1?0:1);
      g.restore();
    }
    // The curved window of light rides above the pupil.
    const drift = 11*sin(1.97*t);
    g.save(); g.translate(drift,0);
    fill(shape("M-154 -9 Q-125 -113 -50 -123 L-34 -83 Q-91 -52 -105 14Z"),ramp(-152,-84,-68,12,"#f5fffedb",light+"55","#ffffff04"));
    fill(shape("M-40 -124 Q4 -136 68 -120 L42 -90 Q-4 -99 -25 -88Z"),ramp(0,-135,0,-88,"#ffffffc0",light+"0b"));
    fill(shape("M76 -116 Q135 -78 148 -21 L107 -43 Q84 -75 55 -85Z"),ramp(58,-117,145,-31,"#defbff13",light+"ad"));
    g.restore();
    dot(16,87,136,pool(16,87,136,bright+"42",light+"00"),54);
    for(let i=0;i<22;i++){
      const a=i*.13+.18, r=105+hash(i)*42;
      dot(r*cos(a),r*sin(a),1.2+hash(3*i)*2.1,light+"a6");
    }
    g.restore();
    // Lash shadows fall across the lens as the lid closes.
    for(const [size,ink] of [[172,"#1308301e"],[129,"#11082022"],[100,"#03001623"],[79,"#03001626"],[57,"#01021636"],[43,"#01021647"],[33,"#0201184b"],[20,"#010013ad"]])line(arch,ink,size);
    g.save(); g.translate(ix,iy);
    const star=62+20*tick+12*cos(3.2*t);
    dot(-21+drift,-29,51,pool(-21+drift,-29,51,light+"bf",body+"25",bright+"00"));
    spark(-21+drift,-29,star,bright,.14*sin(t*.91));
    dot(-21+drift,-29,8,white); dot(21+drift,-52,5,white);
    dot(23,36,9,light+"c6",5);
    spark(92,45,19+7*sin(4*t),light);
    g.restore(); g.restore();
    // Spike clusters. Pressure tapers to zero before the tip turns upward.
    function lid(z,top) {
      const a=1-z, b=3*a*a*z,c=3*a*z*z;
      return [-397*a*a*a-179*b+144*c+384*z*z*z,32*a*a*a+(top?u1:137)*b+(top?u2:189)*c-39*z*z*z];
    }
    const upper=new Path2D(), lower=new Path2D();
    function lash(z,base,len,fan,top) {
      const [a,b]=lid(z,top), [e,f]=lid(z+base,top);
      const u=len*fan, v=len*(top?-.97+blink*1.27:.89);
      const p=top?upper:lower; p.moveTo(a,b);
      p.bezierCurveTo(a+u*.16,b+v*.49,a+u*.88,b+v*.47,a+u,b+v);
      p.bezierCurveTo(a+u*.81,b+v*.36,e+u*.29,f+v*.37,e,f);
      p.closePath();
    }
    for(let i=0;i<45;i++){
      const z=.01+i*.0214;
      const len=(50+151*pow(z,.57))*(.61+.56*hash(i+94));
      const fan=(z-.362)*1.31+sin(25*z)*.142;
      lash(z,.011+hash(i)*.024,len,fan,true);
      lash(z+.012,.007,len*1.1,fan+.16,true);
      if(i%3!==0) lash(z,.006+hash(i)*.008,len*(.16+.2*hash(i+14)),fan+.03,false);
    }
    fill(upper,black); fill(lower,black);
    // Sharp chrome wing and a smoked ink waterline.
    const wing = new Path2D();
    wing.moveTo(-397,32);
    wing.bezierCurveTo(-179,u1-18,86,u2-78,349,-94);
    wing.quadraticCurveTo(430,-64,499,-151);
    wing.quadraticCurveTo(456,-41,294,35);
    wing.quadraticCurveTo(365,-19,384,-39);
    wing.bezierCurveTo(144,u2,-179,u1,-397,32);
    fill(wing,black);
    line(arch,black,10);
    // Silver shadow dust. Keep the grains stuck to the upper liner.
    const specks=new Path2D();
    for(let i=0;i<115;i++) {
      const z=hash(i)*.913+.06,[a,b]=lid(z,true);
      const shine=hash(i+9), grain=(.3+1.6*shine)*(1+.39*sin(i+t*4.4));
      const d=b-(6+hash(i+77)*(7+34*z));
      specks.moveTo(a+grain,d); specks.arc(a,d,grain,0,PI*2);
    }
    fill(specks,light+"99");
    for (let i=0;i<4;i++) {
      const [a,b]=lid(.33+.17*i,true);
      spark(a,b-(10+i*4),4+15*pow(.5+.5*cos(i*4+t*4),6),light);
    }
    line(bowl,black,4);
    for(let i=0;i<55;i++){
      const [a,b]=lid(hash(i*3),false);
      dot(a,b+4,hash(i+14)*2.8+.36,ice);
    }
    spark(-352,43,20+7*sin(t*3.1),light);
    const [ox,oy]=lid(.712,false);
    g.save(); g.translate(ox,oy);
    const fall=((.28*t+.16)%1+1)%1;
    const dist=14+229*fall*fall, radius=14+14*sin(PI*fall)+4*tick;
    const path=new Path2D();
    path.moveTo(-24,10); path.bezierCurveTo(10,6,-radius,dist*.67,-radius,dist);
    path.bezierCurveTo(-radius,dist+radius*1.35,radius,dist+radius*1.35,radius,dist);
    path.bezierCurveTo(radius,dist*.76,-3,1,24,-3);
    g.globalAlpha*=Math.min(1,fall/.14,(1-fall)/.19);
    fill(path,ramp(-radius,0,radius,0,black,light,body,black,deep,light,black)); line(path,light,1.56);
    g.save(); g.clip(path);
    dot(0,dist,radius*1.76,pool(-8,dist-14,radius*1.89,white,body,black,[.66,deep],[.91,light+"de"],light+"00"));
    dot(-8,dist-8,4.2,white,7);
    g.restore();
    spark(7,dist+radius*.81,18+6*sin(5*t),bright);
    g.restore(); g.restore();
  }
  // Each strip carries fewer mirrors as it nears the pole. Faces turn through
  // a fixed field of soft boxes and club lights, with a step of their own.
  function mirrorball(g, x, y, w, t, k, round) {
    const { sin, cos, PI, abs, max, min, floor, round: snap } = Math;
    const turn = t*.65 + .067 * sin(t*2.7), latitudes = 24;
    const colors = [
      ["#04051b","#090f39","#172c7c","#3351b5","#5473c5","#81aeef","#bedcff","#e8faff","#ffffff","#575b8a","#adb4cc","#c7c7f5","#fff7eb","#fbfaff","#579eff"],
      ["#1d041c","#470023","#8f0538","#d90b5d","#f94a87","#ff97e4","#ffcbf0","#ffe5da","#ffffff","#9d4c45","#f28630","#ffce68","#fff6aa","#fffaff","#ff3ab8"],
      ["#0f0527","#280f5e","#5437a3","#835bd4","#9673fc","#bfa9ff","#e1dcff","#e1fbff","#ffffff","#156ba6","#269bd0","#7de9ff","#b7ffef","#fffaff","#93f8ff"],
    ][round % 3];
    const c = colors, blue = c[14], white = "#ffffff";
    function light(X,Y,r,core,fade) {
      const beam = g.createRadialGradient(X,Y,0,X,Y,r);
      beam.addColorStop(0,core); beam.addColorStop(.24,fade); beam.addColorStop(1,fade.slice(0,7)+"00");
      g.fillStyle = beam; g.fillRect(X-r,Y-r,r*2,r*2);
    }
    function flash(X,Y,r,intensity) {
      if (intensity < .09) return;
      const a = r * intensity;
      light(X,Y,a*1.52,white,blue+"99");
      g.save(); g.translate(X,Y); g.rotate(.22 + sin(t)*.12); g.scale(a,a);
      if (r > 140) {
        g.save(); g.scale(2.42,.022);
        light(0,0,1,white,white+"9b"); g.restore();
        g.save(); g.scale(1.7,.119);
        light(0,0,1,white,blue+"85"); g.restore();
      }
      for (let i=0;i<2;i++) {
        g.beginPath(); g.moveTo(0,-1.22);
        g.bezierCurveTo(.024,-.1,.07,-.04,1.1,0); g.bezierCurveTo(.07,.04,.024,.1,0,1.22);
        g.bezierCurveTo(-.024,.1,-.07,.04,-1.1,0); g.bezierCurveTo(-.07,-.04,-.024,-.1,0,-1.22);
        g.fillStyle=white; g.fill(); g.rotate(.7854); g.scale(.45,.45);
      }
      g.restore();
    }
    const a=500, edge = g.createRadialGradient(0,0,0,0,0,a);
    edge.addColorStop(0,"#00000000"); edge.addColorStop(.72,"#08001908");
    edge.addColorStop(.885,"#05031952"); edge.addColorStop(.964,blue+"45"); edge.addColorStop(1,c[6]+"d8");
    g.save(); g.translate(x,y); g.scale(w/1000,w/1000);
    light(0,0,664,blue+"22",blue+"33");
    g.rotate(-.227+.053*sin(t*1.12));
    g.fillStyle = c[0]; g.beginPath(); g.arc(0,0,a,0,2*PI); g.fill();
    const tiles = c.map(()=>new Path2D()), rims = new Path2D(), bevel = new Path2D();
    // Highlight coordinates in the sphere's local, tilted plane.
    const left=-.52+.049*sin(1.67*t), top=-.48+.034*cos(1.67*t);
    const right=.61-.025*sin(t*2.5), low=.29+.04*sin(t);
    const q=PI/latitudes;
    for (let i=0;i<latitudes;i++) {
      const lat=(i+.5)*q-PI*.5, cy=sin(lat), cr=cos(lat);
      const n = max(6, snap(latitudes*cr)*2), d=2*PI/n;
      const y1=sin(lat-q*.469)*a, y2=sin(lat+q*.469)*a;
      const r1=cos(lat-q*.469)*a, r2=cos(lat+q*.469)*a;
      for(let j=0;j<n;j++) {
        const angle=turn+j*d, z=cos(angle);
        if (z<0) continue;
        const cx=sin(angle)*cr, cz=z*cr;
        const hash=sin(i*18.364+j*93.11)*535.97, rough=hash-floor(hash);
        const dx=cx + (rough-.5)*.069, dy=cy+.035*cos(hash*3);
        // Dot products between the virtual soft boxes and the reflected ray.
        const U=2*dx*cz, V=2*dy*cz, Z=2*cz*cz-1;
        const stripe=abs(V-.31*U+.24+.09*sin(t));
        const l=(dx-left)**2+(dy-top)**2, r=(dx-right)**2+(dy-low)**2;
        const glare = .89/(1+16*l) + .86/(1+31*r);
        const s = -.092 + .39*rough + .14*Z + .16*max(0,-V) + .22*max(0,-U) + .078*sin(t*4+hash) + k*.045;
        let f=s+glare*.78;
        if (stripe<.21 && Z>-.27) f+=.42;
        if (abs(U-.68)<.15 && V<-.08) f+=.56;
        if (abs(U+.58)<.14 && V>0) f+=.58;
        if (V>.59 && U<.18) f+=.12;
        const accent=(V>.46 && U<-.1)||(V<-.27 && U>.17)||(cx>.74&&cy>.07);
        let shade=min(8,max(0,floor(8*f)));
        if (accent) shade=9+min(4,max(0,floor(4.5*f)));
        if (rough>.91 && V>-.2) shade=8;
        if (rough<.055) shade=1;
        const l1=sin(angle-.47*d),l2=sin(angle+.47*d);
        const x1=l1*r1,x2=l2*r1,x3=l2*r2,x4=l1*r2;
        const tile=tiles[shade];
        tile.moveTo(x1,y1); tile.lineTo(x2,y1); tile.lineTo(x3,y2); tile.lineTo(x4,y2); tile.closePath();
        rims.moveTo(x4,y2); rims.lineTo(x1,y1); rims.lineTo(x2,y1);
        bevel.moveTo(x1,y1); bevel.lineTo(x2,y1); bevel.lineTo(x2+.46*(x3-x2),y1+.48*(y2-y1));
        bevel.lineTo(x1+.18*(x4-x1),y1+.18*(y2-y1)); bevel.closePath();
      }
    }
    for (let i=0;i<14;i++) { g.fillStyle=c[i]; g.fill(tiles[i]); }
    g.fillStyle="#fbffff20"; g.fill(bevel);
    g.strokeStyle="#f1fbff95"; g.lineWidth=1.56; g.stroke(rims);
    g.beginPath(); g.arc(0,0,a,0,PI*2); g.fillStyle=edge; g.fill();
    g.lineWidth=3.1; g.strokeStyle=c[7]; g.stroke();
    light(left*a,top*a,292,white,white+"91");
    light(right*a,low*a,207,white,blue+"94");
    for(let i=0;i<16;i++) {
      const theta=t*.65+i*16.92, h=sin(i*19.17)*.9, rho=Math.sqrt(1-h*h);
      if (cos(theta)<0) continue;
      const intensity=(.5+.5*cos(t*(3.5+i%4)+i*4.31))**6 + .076*k;
      flash(a*rho*sin(theta),h*a,50+i%3*26,intensity);
    }
    for (let i=0;i<6;i++) {
      const u=.47+i*.12;
      const X=left*a*(1-2*u),Y=top*a*(1-2*u);
      const r=14+75*((i*.316)%1);
      const ghost=g.createRadialGradient(X,Y,0,X,Y,r);
      ghost.addColorStop(0,white+"00"); ghost.addColorStop(.83,blue+"13");
      ghost.addColorStop(.94,c[6]+"3d"); ghost.addColorStop(1,c[6]+"00");
      g.fillStyle=ghost;g.fillRect(X-r,Y-r,r*2,r*2);
    }
    flash(left*a,top*a,177,.79+.21*sin(4*t)+.18*k);
    flash(right*a,low*a,164,.67+.33*sin(5*t)+.2*k);
    flash(-387,312,157,.49+.43*cos(3.4*t));
    flash(359,-343,174,.43+.45*sin(5.4*t));
    g.restore();
  }
  // Six petals unfurl at different rates. Work from the base to the curl in
  // each petal's own coordinates so even the drops of water travel with it.
  function lily(g, x, y, w, t, k, round) {
    const { sin, cos, PI } = Math, tau = PI * 2;
    const steel = ["#344778", "#804064", "#444657"][round];
    const blue = ["#839dde", "#e694b8", "#a9a7ab"][round];
    const pearl = ["#d0e7ff", "#ffdae7", "#fff4d8"][round];
    const dark = ["#0f102e", "#350c2f", "#211827"][round];
    const wave = 0.47 * k + 0.53 * sin(t * 2.26);
    const rand = (n) => { const f = sin(n * 237.11 + 12.35) * 991.36; return f - Math.floor(f); };
    function tint(grad, ...colors) {
      colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
      return grad;
    }
    const beam = (a,b,c,d, ...colors) => tint(g.createLinearGradient(a,b,c,d), ...colors);
    const pool = (a,b,r, ...colors) => tint(g.createRadialGradient(a,b,0,a,b,r), ...colors);
    function paint(fill, edge, line = 1) {
      if (fill) {g.fillStyle = fill; g.fill();}
      if (edge) {g.strokeStyle = edge; g.lineWidth = line; g.stroke();}
    }
    function oval(cx,cy,a,b,turn,c) {
      g.beginPath(); g.ellipse(cx,cy,a,b,turn,0,tau); paint(c);
    }
    function dew(a,b,r,glow) {
      oval(a + r*.33,b+r*.38,r*1.12,r*.95,0,dark+"56");
      oval(a,b,r,r*.94,0,pool(a+.31*r,b+.51*r,r*1.6,"#ffffff",pearl+"8f",steel+"a9","#ffffff"));
      oval(a-.3*r,b-.43*r,r*.37,r*.22,-.57,"#ffffff");
      if (glow>.01) {
        const d = 2.4*r*glow;
        g.save();g.translate(a-.3*r,b-.43*r);
        oval(0,0,d,d,0,pool(0,0,d,"#ffffffee","#ffffff22","#ffffff00"));
        g.beginPath();g.moveTo(-d,0);g.quadraticCurveTo(0,0,0,-1.45*d);
        g.quadraticCurveTo(0,0,d,0);g.quadraticCurveTo(0,0,0,d*1.45);
        g.quadraticCurveTo(0,0,-d,0);paint("#ffffff");g.restore();
      }
    }
    g.save();
    g.translate(x, y); g.scale(w/1000,w/1000);
    g.rotate(.034*sin(t*1.38));g.translate(-16,28);
    g.lineJoin = g.lineCap = "round";

    // Rolled edges are transparent towards the tip, with a bright lip on
    // the front side and the neighbouring petal's cool shadow at the throat.
    function petal(i, angle, length, breadth, bow, rolled, mir) {
      const sway=sin(t*1.77+i*3.48), reach=1+.022*wave+.02*sway;
      const back=i<3, a=bow+sway*9, curl=rolled+wave*11;
      const tip=[157,98,149,186,149,184][i], bend = [18,-15,-26,25,13,24][i];
      const edgeX=a+tip, edgeY=-456+curl*.75;
      g.save();g.rotate(angle+.029*sway+.023*k*mir);
      g.scale(mir*breadth*(1+.052*wave)/320, length*reach/500);
      g.beginPath();
      g.moveTo(0,24);
      g.bezierCurveTo(-40,-39,-86,-86,-125,-164);
      g.bezierCurveTo(-171,-235,-166,-262,-156+bend,-309);
      g.bezierCurveTo(-140+bend,-359,-137+a*.39,-338,-105+a*.55,-387);
      g.bezierCurveTo(-78+a*.8,-447,-51+a,-465,a,-489);
      g.bezierCurveTo(a+42,-520,a+55,-506,a+tip*.64,-497+curl*.32);
      g.bezierCurveTo(a+tip*.82,-481+curl*.41,a+tip*.9,-459+curl*.54,edgeX,edgeY);
      g.bezierCurveTo(a+tip*.75,-451+curl*.64,a+tip*.6,-410+curl*.4,a*.85+96,-381+curl*.27);
      g.bezierCurveTo(a*.57+143,-287+curl*.18,172-bend*.8,-319,162-bend*.6,-235);
      g.bezierCurveTo(149,-125,69,-37,0,24);
      g.closePath();
      paint(beam(0,0,a,-484,dark,back?steel:blue,back?blue:pearl,"#ffffff",back?pearl:"#ffffff",blue), "#edf9ffcf",2);
      g.save();g.clip();
      g.fillStyle=beam(-166,-242,171,-280,steel+"9c",pearl+"52","#ffffff9c",blue+"74",steel+"8f",pearl+"94","#ffffff");
      g.fillRect(-350,-600,715,650);
      // The deep crease follows the slightly bent midrib.
      g.beginPath();g.moveTo(-4,16);
      g.bezierCurveTo(18,-122,-16,-290,a+14,-446);
      g.bezierCurveTo(9+a,-302,156,-242,42,-30);g.closePath();
      paint(beam(-8,-245,68,-258,steel+"98",blue+"55",blue+"00"));
      g.beginPath();g.moveTo(-15,8);g.bezierCurveTo(-128,-237,-109,-342,a+12,-478);
      g.bezierCurveTo(-11,-326,-42,-205,-15,8);
      paint(beam(-39,-30,a-20,-450,blue+"26","#ffffff80","#ffffffc0","#ffffff00"));
      g.beginPath();g.moveTo(8,-6);g.bezierCurveTo(79,-114,144,-202,123,-312);
      g.bezierCurveTo(141,-194,73,-80,8,-6);paint("#ffffff76");
      for(let vein=0;vein<2;vein++){
        g.beginPath();
        for(let j=0;j<20;j++){
          if((j%3===0)!==(vein===1)) continue;
          const f=j/20, shift=(f-.5)*282;
          const u=(f-.5)*2, e=a+36+u*92;
          g.moveTo(shift*.05,10);
          g.bezierCurveTo(shift*.46,-152,shift*1.67+a*.12,-308,e,-486+curl*.44);
          g.bezierCurveTo(shift*1.67+a*.12-2-4*rand(j),-301,shift*.46+2,-149,shift*.05,10);
        }
        paint(vein ? steel+"20" : "#ffffff52");
      }
      g.beginPath();g.moveTo(0,-6);g.bezierCurveTo(7,-157,-23,-240,a+35,-470);
      g.bezierCurveTo(-21,-261,23,-172,0,-6);
      paint(beam(0,0,a,-460,blue,pearl,"#ffffff","#ffffff55"));
      // The tip folds back over itself to reveal a darker, glossy reverse.
      g.beginPath();g.moveTo(a-199,-338);
      g.bezierCurveTo(a-100,-449,a+tip*.27,-457+curl*.48,edgeX,edgeY);
      g.lineTo(a+272,-608);g.lineTo(a-284,-585);g.closePath();
      paint(beam(a,-500,a-15,-408+curl*.23,"#ffffff",pearl,blue,steel,"#ffffff"));
      g.beginPath();g.moveTo(a-199,-338);
      g.bezierCurveTo(a-100,-449,a+tip*.27,-457+curl*.48,edgeX,edgeY);
      paint(null,"#ffffffdb",3.1);
      g.beginPath();g.moveTo(a-122,-404);
      g.bezierCurveTo(a-4,-483,a+tip*.6,-461+curl*.44,edgeX-8,edgeY-3);
      paint(null,"#ffffff8e",1.3);
      // Flecks of pollen, fewer near the rim.
      g.beginPath();
      for(let j=0;j<23;j++){
        const u=rand(j+i*53), b=112+u*191;
        const A=(rand(j+i*77+2)-.5)*(180-u*34), R=1.2+rand(j*7)*2.1;
        g.moveTo(A,-b);g.ellipse(A,-b,R,R*(1+rand(j)*1.1),A*.003,0,tau);
      }
      paint(dark+"8c");
      if(!back||i===0){
        dew(-47-i*3,-317-6*i,12,Math.pow(.5+.5*cos(t*4.4+i*2),3));
        dew(-66-i*2,-298-8*i,5.5,0);
        dew(105-i*6,-230-i*9,7.8,Math.pow(.5+.5*cos(t*3+i),4));
      }
      g.restore();
      g.restore();
    }
    petal(0,-1.12,488,321,-34,36,-1);
    petal(1,1.11,543,238,5,43,-1);
    petal(2,3.03,403,276,12,41,1);
    petal(3,-.155,518,303,-37,83,1);
    petal(4,-2.03,450,318,-43,111,1);
    petal(5,2.19,469,385,65,78,-1);
    oval(0,-10,172,175,0,pool(0,-8,172,dark,steel+"a3",steel+"00"));
    // Slender filaments bend in front of the upper petals. Pollen catches
    // the same hard flash of light as the dew.
    function filament(u,v,r,len,idx) {
      const a=u+sin(t*2.7+idx*.93)*6;
      const b=v-6*k+sin(t*1.74+idx)*4;
      const cx=a*.23, cy=b*.63;
      const x0 = a*.13, y0 = idx*2-9;
      g.beginPath();g.moveTo(x0-6,y0);g.quadraticCurveTo(cx-1,cy,a-2.7,b);
      g.lineTo(a+3,b);g.quadraticCurveTo(cx+12,cy,x0+6,y0);
      paint(beam(0,0,a,b,dark+"00",blue,pearl,"#ffffff","#ffffff"),beam(0,0,a,b,dark+"00",steel,steel),1.5);
      g.save();g.translate(a,b);g.rotate(r+.074*sin(t*2.1+idx));
      if(idx===0){
        for(let j=0;j<3;j++) oval((j-1)*11,j%2?-6:0,9,10,0,pool(2,-6,20,pearl,blue,steel));
      }else{
        const d=len/2;
        g.beginPath();g.moveTo(-d,1);g.bezierCurveTo(-d,-18,-4,-7,d-5,-14);
        g.bezierCurveTo(d+11,-16,d,7,d-12,7);g.bezierCurveTo(13,11,-d,26,-d,1);
        paint(beam(0,-12,1,13,steel,dark,"#130825",steel));
        for(let j=0;j<9;j++)oval((rand(j)*1.75-.91)*d,-5+rand(j+idx)*9,rand(j)+.8,1.7,0,"#ffd7bc88");
      }
      g.restore();
    }
    filament(24,-284,.15,36,0);
    filament(-131,-212,-.55,77,2);
    filament(-34,-243,-.14,72,3);
    filament(107,-211,.56,74,1);
    filament(-158,-130,-1.07,80,5);
    filament(123,-133,1.15,78,6);
    filament(-36,-151,.15,74,4);
    oval(0,0,50,45,0,pool(0,0,45,dark,dark+"88",dark+"00"));
    g.restore();
  }
  // The phone, its glass, and the editable type all use the same falling frame.
  // Local units run from -164 to +164 across the handset.
  function phonePose(W, H, age) {
    const wide = W > H * 1.13, z = min(W / 473, H / (wide ? 494 : 775));
    const a = clamp(age / 0.39), fall = a * a, bounce = max(0, age - 0.39);
    const y = H * (wide ? 0.536 : 0.392) - (1 - fall) * 0.167 * H - z * abs(sin(14 * bounce)) * exp(-6 * bounce) * 53;
    return { x: W * (wide ? 0.42 : 0.442), y, z, turn: -0.164 + 0.387 * (1 - a) + 0.23 * sin(13 * bounce) * exp(-4.5 * bounce) };
  }
  function handset(g, W, H, t, age, k) {
    rect(g, pool(g, W * 0.46, H * 0.6, max(W, H) * 0.71, "#ecfff5", "#00be91", "#063b42", "#010817"), 0, 0, W, H);
    const pose = phonePose(W, H, age);
    // Defocused streetlights streak past the handset.
    for (let i = 0; i < 36; i++) {
      const r = min(W, H) * (0.008 + 0.104 * rand(i) ** 3);
      const x = rand(i + 18) * W, y = fract(rand(i + 63) - t * 0.085 - 0.21 * min(age, 0.39)) * H;
      disc(g, x, y, r, i % 2 ? "#affff645" : "#fcff9235");
    }
    g.save(); g.translate(pose.x, pose.y); g.rotate(pose.turn); g.scale(pose.z, pose.z);
    const bezel = side(g, -177, 354, ...metal), rim = shade(g, -208, 425, ...metal);
    frame(g, -166, -182, 337, 676, 57, "#152b42", "#06101c", 6);
    frame(g, -169, 147, 334, 336, 46, bezel, "#edffff", 3);
    frame(g, -157, 189, 309, 285, 37, "#5e7f93", "#100e2c", 3);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) {
      const x = -148 + i * 99, y = 235 + j * 57;
      frame(g, x, y, 92, 48, 14, shade(g, y, 48, "#fcfbff", "#a9bace", "#526077", "#afd6eb"), "#172444", 2);
      for (let b = -1; b <= 1; b++) disc(g, x + 46 + 10 * b, y + 23, 3.4, "#15374c");
    }
    frame(g, -177, -210, 354, 406, 49, rim, ink, 5);
    frame(g, -174, -222, 348, 405, 47, bezel, "#efffff", 2.8);
    frame(g, -162, -213, 324, 387, 41, shade(g, -216, 400, "#6c7f95", "#040613", "#30354a", "#090a20"), "#000616", 4);
    frame(g, -44, -196, 88, 10, 5, "#030614", "#a5c1dc", 1.4);
    for (let i = 0; i < 11; i++) disc(g, (i - 5) * 7, -191, 1.5, "#9fabb9");
    disc(g, 84, -190, 8, "#091124"); disc(g, 86, -193, 3, "#53bccc");
    frame(g, -146, -162, 292, 300, 11, shade(g, -162, 300, "#49d79e", "#c2ffe5", "#8dfdaf", "#2af3c9"), "#07192d", 3);
    // Signal bars, battery and tiny embossed dots. No baked-in lettering.
    for (let i = 0; i < 5; i++) rect(g, "#064642", -126 + i * 6, -132 - i * 3, 4, 5 + i * 3);
    frame(g, 96, -144, 28, 12, 1, null, "#064642", 2);
    rect(g, "#064642", 99, -141, 12, 6); rect(g, "#064642", 125, -141, 3, 6);
    for (let i = 0; i < 100; i++) rect(g, "#07515218", -145, -157 + i * 2.92, 290, 1);
    // The impact fractures the glass at the edge, never through the reading area.
    if (age >= 0.39) {
      const v = smooth((age - 0.39) * 10);
      g.save(); g.translate(137, 108); g.scale(v, v);
      for (let i = 0; i < 14; i++) {
        const a = PI * (0.9 + i * 0.047), r = rand(i) * 90 + 28;
        wire(g, i % 2 ? "#ffffffdb" : "#04404b97", 1.2, 0, 0, cos(a) * 14, sin(a) * 14, cos(a + 0.08) * 29, sin(a + 0.08) * 29, cos(a) * r, sin(a) * r);
      }
      g.restore();
    }
    frame(g, -146, 174, 288, 41, 12, shade(g, 174, 41, ...metal), ink, 3);
    for (const x of [-84, 76]) frame(g, x, 174, 8, 41, 2, ink, "#93a5b6", 1.5);
    // The stuffed toy from the first film is now a charm on a ball chain.
    g.save(); g.translate(159, 32); g.rotate(-0.49 + 0.26 * sin(t * 3.8) - 0.2 * k);
    for (let i = 0; i < 15; i++) disc(g, 0, i * 9, 5.2, pool(g, -2, i * 9 - 2, 7, pearl, "#7c87ae", ink));
    const p = plate("panda", ["#050518", "#101020", "#b2b9db", "#f7ffec"], { contrast: 1.09 });
    if (p) g.drawImage(p, -56, 125, 112, 128);
    g.restore();
    glint(g, -156, -183, 41 + 24 * sin(t * 3), "#e8ffff", -0.12);
    glint(g, 115, 193, 20 + k * 49);
    g.restore();
  }

  function club(g, W, H, t, k, n, empty) {
    const m = min(W, H), d = max(W, H), wide = W > H * 1.13;
    const c = ["#094bff", "#fa0062", "#653af6"][n], l = [ice, "#ffcb81", "#93fff6"][n];
    const x = W * (empty ? 0.5 : wide ? 0.715 : 0.5), y = H * (empty || wide ? 0.435 : 0.307);
    const w = min(W * (empty ? 0.746 : wide ? 0.44 : 0.678), H * (wide ? 0.797 : 0.513));
    rect(g, pool(g, x, y, d * 0.8, l, [0.24, c], [0.59, "#160849"], "#02010a"), 0, 0, W, H);
    for (let i = 0; i < 68; i++) {
      const a = TAU * rand(i) + t * (i % 3 ? 0.16 : -0.15), r = w * 0.53 + rand(i + 21) * d * 0.53;
      const X = x + r * cos(a), Y = y + r * sin(a);
      if (i % 5 === 0) {
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + d * cos(a) * 1.2, y + d * sin(a) * 1.2);
        g.lineTo(x + d * cos(a + 0.048) * 1.2, y + d * sin(a + 0.048) * 1.2);
        paint(g, l + "20");
      } else {
        g.save(); g.translate(X, Y); g.rotate(a);
        rect(g, i % 3 ? l + "94" : "#fff3ff64", 0, 0, m * 0.039, m * (0.009 + 0.021 * k));
        g.restore();
      }
    }
    // A fan of lasers keeps moving through the instrumental.
    for (const dir of [-1, 1]) {
      const x0 = W * (0.5 + dir * 0.48);
      for (let i = 0; i < 7; i++) {
        const tx = x0 - dir * W * (0.061 + 0.052 * i + (0.48 + 0.32 * sin(t * 1.7 + dir)) ** 2);
        wire(g, l + (i % 2 ? "20" : "61"), m * (i % 2 ? 0.012 : 0.002), x0, H * 1.03, tx, -H * 0.05);
      }
    }
    wire(g, "#dce9ff", 1.5, x, 0, x, y);
    mirrorball(g, x, y, w, t, k, n);
    dust(g, W, H, t * 1.45, l, 50);
  }
  // Barbed silver wire folded into a heart. Each return binds it more tightly.
  function binding(g, W, H, t, k, count, dark) {
    const m = min(W, H), d = max(W, H), r = min(W * 0.443, H * 0.461);
    const x = W / 2, y = H * 0.49;
    const c = dark ? "#e3003a" : "#fc2071";
    rect(g, dark ? pool(g, x, y, d * 0.71, "#8c062e", "#390419", "#0c0313", "#000108")
      : shade(g, 0, H, "#8e97e8", "#fff4ec", "#ffe4ee", "#b487cf"), 0, 0, W, H);
    g.save(); g.translate(x, y); g.rotate(-0.09 + sin(t) * 0.046);
    const metalInk = shade(g, -r, 2 * r, ...metal, ...metal, ...metal);
    const point = (a, v) => {
      const px = sin(a) ** 3;
      const py = -(13 * cos(a) - 5 * cos(a * 2) - 2 * cos(a * 3) - cos(a * 4)) / 16 - 0.125;
      return [v * px, v * py];
    };
    for (let j = 0; j <= min(2, count); j++) {
      const v = r * (0.985 + 0.048 * k - 0.077 * j);
      g.save(); g.rotate(j * 0.127);
      g.beginPath();
      for (let i = 0; i <= 144; i++) g.lineTo(...point(i * TAU / 144, v));
      g.closePath(); g.lineJoin = "round";
      paint(g, j === 0 && !dark ? "#fff3f233" : null, ink, 0.041 * m);
      paint(g, null, metalInk, 0.03 * m); paint(g, null, "#ffffffb8", 0.005 * m);
      for (let i = 0; i < 24; i++) {
        const a = i * TAU / 24 + 0.11, [X, Y] = point(a, v), [A, B] = point(a + 0.01, v);
        g.save(); g.translate(X, Y); g.rotate(Math.atan2(B - Y, A - X)); g.scale(m / 500, m / 500);
        const spike = shade(g, -23, 46, ...metal);
        for (let b = 0; b < 2; b++) {
          g.beginPath(); g.moveTo(-7, 0); g.quadraticCurveTo(-3, -10, -20, -23);
          g.quadraticCurveTo(-6, -19, 5, 0); g.closePath(); paint(g, spike, ink, 1.4); g.rotate(PI);
        }
        for (const X of [-4, 1]) oval(g, X, 0, 3.2, 10.2, -0.26, spike, ink, 1.3);
        if (cos(t * 3.6 + i * 0.75) > 0.82) glint(g, 0, 0, (cos(t * 3.6 + i * 0.75) - 0.82) * 287);
        g.restore();
      }
      g.restore();
    }
    g.restore();
    // Two beads of ink, dripping out of the lower point and through the paper.
    for (let i = 0; i < 2; i++) {
      const u = fract(t * 0.67 + i * 0.5), a = x + r * 0.081, b = y + r * (0.912 - 0.063 * min(2, count)) + u * u * H * 0.481;
      oval(g, a, b, m * 0.012, m * (0.014 + 0.039 * u), 0, c);
      disc(g, a - m * 0.003, b - m * 0.002, m * 0.003, pearl);
    }
    dust(g, W, H, t, dark ? "#ff6075" : "#fff8ff", 35);
  }

  // Stage light travelling across shot silk, between mint and petrol blue.
  function silk(g, W, H, t, k) {
    const m = min(W, H), d = max(W, H);
    rect(g, shade(g, 0, H, "#061927", "#119888", "#251745"), 0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.rotate(0.39 + 0.064 * sin(t));
    for (let i = -7; i <= 7; i++) {
      const y = d * (i * 0.14 - 0.24 + 0.077 * sin(i * 3.4 + t * 1.14));
      const b = sin(t * 0.9 + i * 1.3) * m * 0.199, w = d * (0.28 + 0.037 * k);
      g.beginPath(); g.moveTo(-d, y);
      g.bezierCurveTo(-d * 0.18, y - b, d * 0.19, y + b, d, y);
      g.lineTo(d, y + w); g.lineTo(-d, y + w); g.closePath();
      paint(g, shade(g, y - w * 0.14, w, "#0b243b00", "#072d44", "#156e7c", "#8afcf0", "#838aff", "#392056", "#0e0920"));
    }
    g.restore();
    rect(g, pool(g, W / 2, H / 2, d * 0.61, "#00102dbb", "#04042053", "#0102199d"), 0, 0, W, H);
    for (let i = 0; i < 19; i++) {
      const r = (0.013 + 0.052 * rand(i)) * m, x = W * rand(i + 9), y = H * fract(rand(i + 37) + 0.09 * t);
      disc(g, x, y, r, pool(g, x, y, r, "#88fff900", [0.76, "#43266c4b"], "#b8ffff"));
      glint(g, x - r * 0.46, y - r * 0.58, r * 0.77);
    }
  }

  function dial(g, W, H, t, k) {
    const r = min(W, H) * 0.45, d = max(W, H);
    const x = W / 2, y = H / 2;
    rect(g, pool(g, x, y, d * 0.67, "#351888", "#08072b", "#02000e"), 0, 0, W, H);
    dust(g, W, H, t, "#a9ceff", 124);
    g.save(); g.translate(x, y); g.rotate(-0.31 + t * 0.105);
    const gold = shade(g, -r, 2 * r, "#ffd695", "#fff6ee", "#a2481a", "#ffe68f", "#fffbe9", "#c4844b");
    for (let j = 0; j < 5; j++) oval(g, 0, 0, r * (1.01 + j * 0.026), r * (0.46 + j * 0.13), j * 0.36, null, j % 2 ? "#dba6ff94" : gold, r * 0.005);
    for (let i = 0; i < 60; i++) {
      g.rotate(TAU / 60);
      const n = i % 5 === 0;
      wire(g, n ? "#fff0bc" : "#f9a455", r * (n ? 0.013 : 0.005), 0, -r * (n ? 0.838 : 0.935), 0, -r * 0.97);
      if (n) glint(g, 0, -r * 1.073, r * (i % 15 ? 0.045 : 0.16), "#fff5bc");
    }
    for (let j = 0; j < 2; j++) {
      g.save(); g.rotate(j ? t * 2.71 : t * 0.34);
      const l = j ? 0.86 : 0.62;
      g.beginPath(); g.moveTo(0, -r * l); g.lineTo(-r * 0.024, -r * 0.34); g.lineTo(0, r * 0.18); g.lineTo(r * 0.024, -r * 0.34); g.closePath();
      paint(g, gold); g.restore();
    }
    halo(g, 0, 0, r * 0.89, "#150925ea");
    const a = t * 1.47;
    glint(g, cos(a) * r, sin(a) * r, (0.15 + 0.24 * k) * r, "#fff6ed");
    g.restore();
  }

  function vigil(g, W, H, t, k, n, empty) {
    const d = max(W, H), m = min(W, H), x = W * 0.5, y = H * (empty ? 0.53 : 0.59);
    const p = plate("candle", ["#000000", "#2b0713", "#ff5920", "#fff3a7"], { contrast: 1.09 });
    const wing = plate("moth", ["#15091c", "#943855", "#ffd990", "#fffee8"], { contrast: 1.5 });
    rect(g, "#09020b", 0, 0, W, H);
    g.save(); g.globalCompositeOperation = "screen";
    if (p) {
      const h = min(H * 1.165, W * 1.57), w = p.width * h / p.height;
      g.drawImage(p, x - w / 2, y - h * 0.285, w, h);
    }
    halo(g, x, y, d * 0.43, "#ff501666");
    halo(g, x, y, m * (0.33 + 0.13 * k + 0.042 * sin(t * 9.5)), "#ff9e38c8");
    g.restore();
    if (wing) {
      // The wings hinge independently as the moth banks past the flame.
      for (let i = 0; i < 4 + n; i++) {
        const a = i * 1.39 + t * (i ? 1.42 : 1.02), cx = x + (i ? 0.43 : 0.184) * W * sin(a);
        const cy = i ? y + H * 0.325 * cos(a * 1.67) : H * (0.318 + 0.069 * cos(a * 1.82));
        const w = i ? m * (0.19 + 0.105 * rand(i)) : min(W * 0.77, m * 0.88);
        const h = w * wing.height / wing.width, mid = wing.width / 2;
        g.save(); g.translate(cx, cy); g.rotate(0.36 * sin(a * 2.5) + (i ? a + PI : 0));
        const open = 0.715 + 0.285 * cos(t * (6 + i * 1.3) + i);
        for (const s of [0, 1]) {
          g.save(); g.transform(open, (s ? -1 : 1) * (1 - open) * 0.19, 0, 1, 0, 0);
          g.drawImage(wing, mid * s, 0, mid, wing.height, s ? -0.5 : -w / 2, -h / 2, w / 2 + 0.5, h);
          g.restore();
        }
        g.restore();
      }
    }
    dust(g, W, H, t * 1.45, "#ffd299", 56);
  }

  function morning(g, W, H, t, u, last) {
    const p = plate("backlit", ["#0b0818", "#18102e", "#dd6a74", "#ffe2ac", "#c4e7fd"], { contrast: 1.15 });
    rect(g, "#130a1b", 0, 0, W, H);
    if (p && H > W * 1.1) {
      // The photo is wide. Upright, it stands on the bottom edge and the blinds carry on above it, so the head keeps its shoulders.
      const z = (W / p.width) * (2.05 - 0.2 * u), h = p.height * z, w = p.width * z, y = H - h * 0.985;
      g.drawImage(p, 0, 0, p.width, p.height * 0.03, W / 2 - w / 2, -2, w, y + 4);
      g.drawImage(p, W / 2 - w / 2, y, w, h);
      for (let i = 0; i < 6; i++) { const v = H * 0.075 * i + 8 * sin(t * 0.8 + i); rect(g, shade(g, v, H * 0.06, "#ffb27a00", i % 2 ? "#dd6a7499" : "#ffd59aaa", "#ffb27a00"), 0, v, W, H * 0.06); }
      halo(g, W * 0.46, y - h * 0.12, W * 0.44, "#ffe6b4cc");
    } else if (p) {
      const z = max(W / p.width, H / p.height) * (1.16 - 0.14 * u);
      g.drawImage(p, W * 0.5 - p.width * z * 0.5, (H - p.height * z) * 0.5, p.width * z, p.height * z);
    }
    const a = W * (0.16 + 0.046 * sin(t));
    halo(g, a, H * 0.22, H * 0.39, "#ff8e4caa");
    for (let i = 0; i < 11; i++) {
      const y = H * (i / 10 + 0.03 * cos(t * 1.14));
      rect(g, shade(g, y, H * 0.08, "#16092800", "#09000d66", "#150b3300"), 0, y, W, H * 0.08);
    }
    dust(g, W, H, t * 0.58, "#fff5cf", 36);
    if (last) {
      g.save(); g.globalAlpha *= smooth((u - 0.37) / 0.43);
      rect(g, "#fff5e3", 0, 0, W, H); g.restore();
      g.save(); g.globalAlpha *= smooth((u - 0.79) / 0.21);
      rect(g, "#0a0512", 0, 0, W, H); g.restore();
    }
  }
  // Two faces can share a line. The final strong word gets the second voice.
  // Keep the text whole (ligatures, kerning, joins) even as its ink is revealed.
  const editions = {
    locket:    ["bodoni", "fraktur", "silver"],
    glance:    ["michroma", "gothic", "lens"],
    ballroom:  ["audiowide", "audiowide", "laser"],
    innocent:  ["gloock", "pinyon", "petal"],
    dropped:   ["vt", "vt", "lcd"],
    scars:     ["gothic", "sedgwick", "scar"],
    permanent: ["fraktur", "fraktur", "stamp"],
    veil:      ["instrument", "bodoni", "wave"],
    moths:     ["pirata", "pirata", "amber"],
    forever:   ["italiana", "gloock", "gold"],
    lights:    ["grace", "grace", "chalk"],
  };
  const lower = new Set(["fraktur", "pinyon", "pirata", "grace", "instrument", "gloock"]);
  const minor = /^(i|an?|was|you|to|of|my|as|is|it|or|the|and|like|that|if|me|this|on|in|your|for)$/i;
  const splitter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  let ruler;
  // The word the line is about: what the set was chosen for, or else the last one with any weight.
  const telling = /^\W*(spell|waited|scars?|innocent|perman\w*|imprint|tattoos?|time|forever|clothes|dropped|phone|flames?|dance|morning)\W*$/i;
  const subjectOf = (words) => words.findLast((w) => telling.test(meant(w))) || words.findLast((w) => !minor.test(meant(w))) || words.at(-1);
  function fit(words, box, kind, main = subjectOf(words), stretch) {
    if (!words.length) return [];
    ruler ??= board(1, 1).getContext("2d");
    const [regular, feature, finish] = editions[kind];
    const measured = words.map((w, index) => {
      const subject = w === main, face = subject ? feature : regular;
      const font = '100px "' + face + '", "any100", sans-serif';
      ruler.font = font;
      let text = says(w);
      if (!lower.has(face)) text = text.toUpperCase();
      else if (subject || index === 0) text = text.replace(/^\p{Ll}/u, (s) => s.toUpperCase());
      const b = ruler.measureText(text);
      const left = max(0, b.actualBoundingBoxLeft || 0);
      const width = max(1, b.width, b.actualBoundingBoxRight || 0) + left;
      const up = max(52, b.actualBoundingBoxAscent || 0), down = max(4, b.actualBoundingBoxDescent || 0);
      const gap = index && words[index - 1].space !== false ? 26 : 0;
      const gain = face === "pinyon" ? 1.31 : subject && face !== regular ? 1.2 : 1;
      const late = kit.lag && (w.over || w.run);
      const rtl = kit.RTL?.test(text);
      const steps = [];
      if (late && !rtl) {
        const chars = splitter ? [...splitter.segment(text)].map((s) => s.segment) : Array.from(text);
        let prefix = "";
        for (const [j, c] of chars.entries()) {
          prefix += c;
          steps.push({ x: ruler.measureText(prefix).width, lag: min(kit.lag(w, j), max(0, (w.end - w.start) * 0.96)) });
        }
      }
      return { w, text, font, face, width, left, up, down, gap, gain, subject, steps };
    });
    // Search a bounded set of word breaks. A long line stays legible on a
    // phone and a single word can occupy the entire field.
    const n = measured.length;
    const gaps = measured.map((p, i) => p.gap && i).filter(Boolean);
    const cuts = gaps.filter((_, i) => i % max(1, Math.ceil(gaps.length / 10)) === 0);
    const cache = new Map(), pad = finish === "petal" ? 13 : finish === "scar" ? 14 : 10;
    function row(i, j) {
      const id = i * (n + 1) + j;
      if (cache.has(id)) return cache.get(id);
      const list = measured.slice(i, j);
      const width = list.reduce((s, p, a) => s + p.width * p.gain + (a ? p.gap : 0), 0);
      const up = max(...list.map((p) => p.up * p.gain)), down = max(...list.map((p) => p.down * p.gain));
      const height = up + down + pad * 2;
      const weight = list.every((p) => minor.test(p.text)) && n > list.length ? 0.74 : 1;
      const group = { list, width, height, up, target: box.w / (width + pad * 2), weight };
      cache.set(id, group); return group;
    }
    let best;
    for (let mask = 0; mask < 1 << cuts.length; mask++) {
      const limits = [0, ...cuts.filter((_, i) => mask & (1 << i)), n];
      if (limits.length > 7) continue;
      const rows = limits.slice(1).map((j, i) => row(limits[i], j));
      const least = min(...rows.map((r) => r.target));
      const widths = rows.map((r) => min(r.target, least * 2.8) * r.weight);
      const total = rows.reduce((a, r, i) => a + widths[i] * r.height, 0);
      const factor = min(1, box.h / total);
      const aspect = min(stretch || (finish === "lens" || finish === "scar" ? 1.6 : 1.24), box.h / (total * factor));
      const area = rows.reduce((a, r, i) => a + r.width * r.height * (widths[i] * factor) ** 2 * aspect, 0);
      const score = (0.25 + area / (box.w * box.h)) * (least * factor) ** 0.39;
      if (!best || score > best.score) best = { score, factor, total, aspect, widths, rows };
    }
    let y = -best.total * best.factor * best.aspect / 2;
    best.rows.forEach((r, i) => {
      const sx = best.widths[i] * best.factor, sy = sx * best.aspect;
      let x = -r.width * sx / 2;
      for (const [j, p] of r.list.entries()) {
        x += (j ? p.gap : 0) * sx;
        p.x = x + (p.width * 0.5) * sx * p.gain;
        p.y = y + (pad + r.up) * sy;
        p.sx = sx * p.gain; p.sy = sy * p.gain;
        p.row = i;
        x += p.width * p.sx;
      }
      y += sy * r.height;
    });
    return measured;
  }

  // How a word comes in: from the chain above, into focus, across the floor, on the air, under a blade.
  const arrive = {
    silver: (u, i) => [0, -70 * u, (i % 2 ? 0.16 : -0.16) * u, 1, 1 + 0.5 * u],
    lens: (u) => [0, 0, 0, 1 + 0.55 * u, 1 + 0.55 * u],
    laser: (u, i) => [(i % 2 ? 110 : -110) * u, 0, 0, 1 + 0.35 * u, 1 - 0.3 * u],
    petal: (u, i) => [(i % 2 ? 26 : -26) * u, -46 * u, (i % 2 ? -0.3 : 0.3) * u, 1, 1],
    scar: (u, i) => [(i % 2 ? 34 : -34) * u, (i % 2 ? -30 : 30) * u, -0.1 * u, 1 + 0.2 * u, 1 + 0.2 * u],
    stamp: (u) => [0, 0, 0.05 * u, 1 + 0.7 * u, 1 + 0.7 * u],
    wave: (u) => [0, -58 * u, 0, 1, 1 + 0.55 * u],
    gold: (u) => [0, 0, -0.4 * u, 1 - 0.25 * u, 1 - 0.25 * u],
    amber: (u) => [0, 40 * u, 0, 1, 1 - 0.35 * u],
    chalk: (u) => [-20 * u, 0, 0, 1, 1],
  };
  const stains = ["#100522", "#e80056", "#1d36e0", "#7a10b8"];
  function write(g, p, t, k, finish, layers, group, last) {
    const age = t - p.w.start - (p.lag || 0);
    if (age < 0) return;
    const held = max(0.06, p.w.end - p.w.start), v = clamp(age / held), on = v < 1;
    const dt = age / min(0.23, held * 0.65);
    const settle = exp(-4.2 * dt), ring = settle * cos(dt * 6.7);
    const sway = sin(t * 2.49 + p.x / 110 + p.row);
    g.save();
    g.translate(p.x, p.y); if (p.rot) g.rotate(p.rot); g.scale(p.sx, p.sy);
    // There from the first frame, home within a tenth of a second.
    if (arrive[finish] && !group?.thud) { const u = (1 - clamp((age + 0.012) / min(0.13, held * 0.8 + 0.03))) ** 2.6; if (u > 0.002) { const [x, y, a, sx, sy] = arrive[finish](u, p.row + (p.x > 0 ? 1 : 0)), room = p.wide ? clamp(1.25 - (p.width * p.sx) / p.wide, 0.25, 1) : 1; g.translate(x * room, y * room - p.up * 0.4); g.rotate(a * room); g.scale(1 + (sx - 1) * room, 1 + (sy - 1) * room); g.translate(0, p.up * 0.4); } }
    // The one being sung swells while it's held.
    if (on && held > 0.24) { const z = 1 + 0.05 * sin(PI * v); g.scale(z, z); }
    if (finish === "silver") {
      g.translate(0, 9 * ring - 1.8 * sway); g.rotate(-0.035 * ring);
      g.scale(1 - 0.082 * ring, 1 + 0.07 * ring);
    } else if (finish === "wave" || finish === "petal") {
      g.translate(-4 * settle, 3.8 * sway + 8 * settle); g.rotate(0.026 * sway);
    } else if (finish === "laser" || finish === "scar") {
      g.transform(1 - 0.095 * settle, 0, -0.115, 1, -3 - 3.5 * settle, 0);
    } else if (finish === "stamp") {
      g.scale(1 + 0.085 * ring, 1 - 0.115 * ring);
    } else if (finish !== "lcd") g.translate(0, -10 * settle);
    const h = p.up + p.down, x = p.left - p.width / 2;
    g.font = p.font; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.lineJoin = "round";
    if (p.steps.length && age < p.steps.at(-1).lag) {
      const visible = p.steps.findLast((s) => age >= s.lag);
      g.beginPath(); g.rect(x - p.left - 10, -p.up - 20, (visible?.x || 0) + p.left + 10, h + 40); g.clip();
    }
    const fill = (c, a = 0, b = 0) => { g.fillStyle = c; g.fillText(p.text, x + a, b); };
    const stroke = (c, px) => { g.lineWidth = px; g.strokeStyle = c; g.strokeText(p.text, x, 0); };
    if (finish === "silver") {
      const cut = 0.42 + 0.12 * sin(t * 2.28 + p.row * 2);
      fill("#4a1042", 0, 5); stroke("#1c0c27", 5.2); stroke("#ffe4f9", 1.87);
      fill(shade(g, -p.up, h, "#a9bfe2", [cut - 0.06, "#ffffff"], [cut, "#f7e6ff"], [cut + 0.014, "#65457d"], [cut + 0.19, on ? "#ff8fc9" : "#c5e1ff"], "#ffffff"));
      if (on) glint(g, (v - 0.5) * p.width, -p.up + 8, 29 * sin(PI * v), "#fff5fd", 0.16, 1.4);
    } else if (finish === "laser" || finish === "lens") {
      const a = 1.3 + k * 1.8 + 4.1 * settle;
      if (finish === "laser") {
        g.save();
        for (let i = 3; i > 0; i--) {
          g.globalAlpha = 0.34 - 0.071 * i;
          fill("#ff70ca", -(a + 1.3) * i * 1.02, (a + 1.3) * i);
        }
        g.restore();
      }
      stroke("#07031b", 6); fill("#ff0659", -a, 1.3); fill("#18ffff", a, -1.3);
      fill(on ? "#ffffff" : "#ddecff");
    } else if (finish === "petal") {
      stroke("#640217cc", 2);
      fill("#5e0422", -1.8, 2.3); fill(on ? "#ffffff" : "#fff3de");
    } else if (finish === "scar") {
      const cut = (dx) => { stroke("#210215", 4); fill("#f30c33", -2.4 + dx, 3 + dx * 0.3); fill(on ? "#ffe8d9" : "#fffaff", dx, dx * 0.3); };
      const open = p.slash ? 3.4 * smooth((age - 0.05) / 0.09) : 0, w = p.width, lo = -p.up * 0.22, hi = -p.up * 0.66;
      if (!open) cut(0);
      else for (const dir of [-1, 1]) {
        g.save(); g.beginPath(); g.moveTo(-w, lo + (lo - hi) * 0.5); g.lineTo(w, hi - (lo - hi) * 0.5); g.lineTo(w, dir * 400); g.lineTo(-w, dir * 400); g.closePath(); g.clip(); cut(dir * open); g.restore();
      }
      // The blade itself, there and gone.
      const swipe = p.slash ? (age - 0.02) / 0.13 : 2;
      if (swipe > 0 && swipe < 1) { const at = (q) => [(q - 0.5) * w * 1.5, lerp(lo, hi, q)]; wire(g, "#ffffff", 4 * (1 - swipe) + 1, ...at(max(0, swipe * 1.6 - 0.6)), ...at(min(1, swipe * 1.6))); }
    } else if (finish === "stamp") {
      // The dry impressions accrue only after the actual word is struck.
      const marked = group?.mark !== undefined;
      if (!marked) for (let j = min(layers, 3); j > 0; j--) fill(stains[j], (4 + 0.5 * sway) * j, -5 * j);
      stroke("#fff4fb", marked ? 5 : 2.3); fill(marked ? stains[group.mark % 4] : on ? "#960439" : "#100522");
    } else if (finish === "lcd") {
      fill("#5fdb9c", 1.5, 2.7); fill(on ? "#171652" : "#084743");
      if (on) rect(g, "#174440", x - 1, 9, p.width * v, 3);
    } else if (finish === "wave") {
      for (let j = 3; j > 0; j--) {
        g.save(); g.globalAlpha = 0.4 - 0.065 * j;
        g.translate(2.9 * j, 4.8 * j); stroke("#acfeff", 1.14); g.restore();
      }
      stroke("#051936", 4); fill(on ? "#e5fff5" : "#a8ffed");
    } else if (finish === "gold" || finish === "amber") {
      stroke("#220812", 4.3); fill("#81392f", 0, 3);
      fill(shade(g, -p.up, h, "#fffef2", on ? "#ffeb91" : "#ffd29d", "#ff9348", "#fff5df"));
      if (on) glint(g, p.width * 0.35, -p.up, min(29, p.width * 0.27) * k);
    } else {
      stroke("#291829", 3.4); fill(pearl);
    }
    g.restore();
  }
  // One object, drawn for whatever size of window it's given.
  function prop(g, kind, W, H, t, k, n, empty, more = {}) {
    switch (kind) {
      case "locket": return pendant(g, W, H, t, k, n, empty);
      case "glance": return gaze(g, W, H, t, k, n, empty);
      case "innocent": return bloom(g, W, H, t, k, n, empty);
      case "ballroom": return club(g, W, H, t, k, n, empty);
      case "forever": return dial(g, W, H, t, k);
      case "moths": return vigil(g, W, H, t, k, n, empty);
      case "dropped": return handset(g, W, H, t, more.fall ?? 0.39 + t % 9, k);
      case "permanent": return binding(g, W, H, t, k, more.count || 0, false);
      case "scars": return binding(g, W, H, t, k, 1, true);
      case "lights": return morning(g, W, H, t, more.u || 0, more.last);
      default: return silk(g, W, H, t, k);
    }
  }
  const boards = new Map();
  function spare(id, w, h) {
    w = max(1, Math.ceil(w)); h = max(1, Math.ceil(h));
    let c = boards.get(id);
    if (!c) boards.set(id, c = board(w, h));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return c;
  }

  // How each set can be played. x and y are where the camera looks, as shares of the frame, then how close and how far it leans: first at
  // the start of the shot, then at the end. `lay` is what the words do about it. A line that returns gets the next one, never the same twice.
  const takes = {
    locket: [
      { view: [[0.5, 0.46, 1, 0], [0.5, 0.4, 1.12, 0]], lay: "block" },
      { view: [[0.5, 0.5, 1.5, -0.12], [0.5, 0.5, 5.4, 0.1]], centred: 1, lay: "hero", veil: "#1a0319", dive: 1 },
      { view: [[0.5, 0.5, 1.02, 0.03], [0.5, 0.5, 1.1, -0.03]], centred: 1, lay: "split" },
      { view: [[0.38, 0.5, 2.5, 0.2], [0.62, 0.46, 2.1, -0.08]], centred: 1, lay: "tower", veil: "#12021e" },
    ],
    glance: [
      { view: [[0.5, 0.45, 1.04, 0], [0.5, 0.4, 1.16, 0]], lay: "block" },
      { view: [[0.5, 0.5, 1.12, 0.05], [0.5, 0.5, 1.4, -0.04]], centred: 1, lay: "ring" },
      { view: [[0.5, 0.5, 2.1, 0], [0.5, 0.5, 2.5, 0.03]], centred: 1, lay: "cards", veil: "#04061d", lids: 1 },
      { view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1.12, 0]], centred: 1, lay: "split" },
    ],
    ballroom: [
      { view: [[0.5, 0.4, 1, 0], [0.5, 0.42, 1.1, 0]], lay: "floor" },
      { view: [[0.5, 0.45, 1.7, -0.1], [0.5, 0.45, 2.3, 0.12]], centred: 1, lay: "tower", veil: "#0d0540" },
      { view: [[0.5, 0.36, 1.05, 0.03], [0.5, 0.42, 1.16, -0.03]], lay: "block" },
    ],
    innocent: [
      { view: [[0.5, 0.42, 1, 0], [0.5, 0.4, 1.12, 0]], lay: "block" },
      { view: [[0.42, 0.44, 2.4, 0.18], [0.55, 0.52, 1.9, -0.05]], centred: 1, lay: "hero", veil: "#560016" },
      { view: [[0.5, 0.5, 1.1, 0.08], [0.5, 0.5, 1, 0]], centred: 1, lay: "split" },
    ],
    scars: [
      { view: [[0.5, 0.5, 1.42, 0], [0.5, 0.5, 1.3, 0.03]], lay: "block" },
      { view: [[0.2, 0.3, 2.6, 0.2], [0.34, 0.36, 2.2, 0.06]], lay: "tower", slash: 1, veil: "#22020f" },
      { view: [[0.72, 0.4, 2, -0.14], [0.62, 0.5, 1.7, 0]], lay: "hero", slash: 1, veil: "#22020f" },
    ],
    permanent: [
      { view: [[0.5, 0.5, 1.36, 0], [0.5, 0.5, 1.28, 0.02]], lay: "stamp" },
      { view: [[0.5, 0.5, 2.6, 0.1], [0.5, 0.46, 2.3, 0.04]], lay: "sheet" },
      { view: [[0.5, 0.42, 1.9, -0.16], [0.5, 0.5, 1.7, -0.04]], lay: "spine" },
    ],
    forever: [
      { view: [[0.5, 0.5, 1.06, 0], [0.5, 0.5, 1.2, 0.06]], lay: "ring" },
      { view: [[0.5, 0.5, 1.5, 0.1], [0.5, 0.5, 1.9, -0.1]], lay: "block", veil: "#0a0527" },
      { view: [[0.5, 0.5, 2.3, 0], [0.5, 0.5, 1.3, 0.2]], lay: "cards", veil: "#0a0527" },
    ],
    veil: [
      { view: [[0.5, 0.4, 1.3, 0.06], [0.5, 0.6, 1.3, -0.06]], lay: "drape" },
      { view: [[0.4, 0.5, 1.6, -0.1], [0.6, 0.5, 1.4, 0.05]], lay: "block" },
      { view: [[0.5, 0.6, 1.5, 0.3], [0.5, 0.4, 1.5, 0.1]], lay: "hero" },
    ],
    moths: [
      { view: [[0.5, 0.46, 1, 0], [0.5, 0.5, 1.14, 0]], lay: "block" },
      { view: [[0.5, 0.5, 1.7, 0.05], [0.5, 0.44, 1.35, -0.04]], centred: 1, lay: "hero", veil: "#170308" },
      { view: [[0.5, 0.5, 1.1, 0], [0.5, 0.5, 1.2, 0]], centred: 1, lay: "split" },
    ],
    dropped: [{ view: [[0.5, 0.5, 1, 0], [0.5, 0.5, 1, 0]], lay: "screen" }],
    lights: [{ view: [[0.5, 0.5, 1.02, 0], [0.5, 0.5, 1.1, 0]], lay: "block" }],
  };
  // Without words the picture has the floor to itself. These keep to the loop too.
  const forms = {
    push: [[0.5, 0.5, 1, -0.05], [0.5, 0.5, 1.6, 0.07]],
    pull: [[0.5, 0.5, 3.4, 0.24], [0.5, 0.5, 1.1, 0]],
    pan: [[0.3, 0.46, 2.3, -0.1], [0.7, 0.54, 2.3, 0.1]],
    fallIn: [[0.5, 0.5, 1.2, -0.05], [0.5, 0.5, 4.6, 0.16]],
  };
  function scene({ W, H }, words, { shot: s, until }) {
    const kind = s.scene, tall = H >= W, wide = W > H * 1.13, empty = !words.length, m = min(W, H);
    const finish = editions[kind][2], n = (s.round || 0) % 3, list = takes[kind], take = list[(s.take || 0) % list.length];
    const start = s.from || 0, end = until ?? s.until ?? start + 3, span = max(0.01, end - start), loop = s.loop || standard;
    const main = subjectOf(words);
    const opens = min(...words.map((w) => w.start)), closes = max(...words.map((w) => w.end)), crossed = words.some((w, i) => i && w.start < words[i - 1].start);
    const groups = [];
    /** Set some words to fill a box, given as shares of the frame. Turned, they run up it. */
    function put(ws, x, y, w, h, angle = 0, more = {}) {
      if (!ws.length) return null;
      const up = more.turned, box = { w: up ? H * h : W * w, h: up ? W * w : H * h };
      // Two voices can overlap, so the first word set isn't always the first one sung.
      const group = { first: min(...ws.map((w) => w.start)), last: max(...ws.map((w) => w.end)), x: W * x, y: H * y, angle: angle + (up ? -PI / 2 : 0), box, items: fit(ws, box, kind, main, more.stretch), ...more };
      for (const p of group.items) { p.slash = take.slash; p.wide = box.w; }
      groups.push(group); return group;
    }
    const at = words.indexOf(main), before = words.slice(0, max(0, at)), after = words.slice(at + 1);
    // Small things share a card, so that each one stays up long enough to read.
    function cards(least) {
      const out = [];
      for (const w of words) {
        const c = out.at(-1);
        if (c && w.start - c[0].start < least) c.push(w); else out.push([w]);
      }
      if (out.length > 1 && end - out.at(-1)[0].start < least * 0.8) out.at(-2).push(...out.pop());
      return out;
    }
    function rings() {
      ruler ??= board(1, 1).getContext("2d");
      const face = editions[kind][0], text = words.map((w) => { const x = says(w); return lower.has(face) ? x : x.toUpperCase(); });
      // Joined and right-to-left scripts can't be taken apart letter by letter.
      if (text.some((x) => kit.RTL?.test(x))) return put(words, 0.5, 0.5, 0.8, 0.5);
      const font = '100px "' + face + '", "any100", sans-serif'; ruler.font = font;
      const set = words.map((w, i) => ({ w, gap: w.space === false ? 6 : 58, chars: splitter ? [...splitter.segment(text[i])].map((c) => c.segment) : Array.from(text[i]) }));
      for (const c of set) { c.wide = c.chars.map((x) => ruler.measureText(x).width + 7); c.all = c.wide.reduce((a, b) => a + b, 0); }
      const total = set.reduce((a, c) => a + c.all + c.gap, 0);
      const reach = min(W * 0.485, H * 0.47), stretched = 1.24, most = m * 0.0021;
      let size = most, R = reach;
      for (let i = 0; i < 6; i++) { R = reach - size * 78 * stretched; size = min((2 * PI * R) / max(total, 900), most); }
      const items = [];
      let a = -PI / 2 - min(PI, (total * size) / R / 2);
      for (const c of set) {
        c.chars.forEach((x, i) => {
          const turn = a + (c.wide[i] * size) / R / 2; a += (c.wide[i] * size) / R;
          items.push({ w: c.w, text: x, font, face, width: c.wide[i], left: 0, up: 74, down: 5, sx: size, sy: size * stretched, x: cos(turn) * R, y: sin(turn) * R, rot: turn + PI / 2, lag: kit.lag ? min(kit.lag(c.w, i), max(0, c.w.end - c.w.start) * 0.96) : 0, row: i, subject: c.w === main, steps: [] });
        });
        a += (c.gap * size) / R;
      }
      groups.push({ first: opens, last: closes, x: W / 2, y: H / 2, angle: 0, items, box: { w: R * 2, h: R * 2 }, spin: 1 });
    }
    let sheet = null;
    const lay = !words.length ? "" : take.lay === "tower" && wide ? "block" : crossed && take.lay === "cards" ? "block" : crossed && /sheet|spine/.test(take.lay) ? (main ? "stamp" : "block") : take.lay === "hero" && words.length < 2 ? "one" : (take.lay === "stamp" || take.lay === "sheet" || take.lay === "spine") && !main ? "block" : take.lay;
    const under = { locket: [0.721, 0.392, -0.062], glance: [0.718, 0.348, -0.026], innocent: [0.69, 0.361, -0.108], ballroom: [0.692, 0.407, -0.117], moths: [0.671, 0.409, -0.051], lights: [0.673, 0.359, -0.06], scars: [0.5, 0.66, 0.057], permanent: [0.493, 0.6, -0.104], forever: [0.5, 0.56, 0.029], veil: [0.5, 0.72, -0.092] }[kind];
    if (lay === "block") {
      if (wide && kind === "locket") put(words, 0.747, 0.53, 0.431, 0.694, -0.07);
      else if (wide && kind === "innocent") put(words, 0.27, 0.459, 0.46, 0.71, -0.09);
      else if (wide && kind === "ballroom") put(words, 0.297, 0.55, 0.48, 0.65, -0.097);
      else put(words, 0.5, wide && kind === "glance" ? 0.762 : under[0], wide ? 0.78 : 0.86, under[1], under[2]);
    } else if (lay === "one") put(words, 0.5, 0.5, tall ? 0.8 : 0.84, tall ? 0.84 : 0.7, 0, { stretch: 1.7, turned: tall && says(words[0]).length > 4 });
    else if (lay === "hero") {
      const long = tall && says(main).length > 5, a = before.length ? (tall ? 0.2 : 0.24) : 0.03, b = after.length ? (tall ? 0.17 : 0.22) : 0.03;
      put(before, 0.5, a / 2 + 0.035, 0.86, a - 0.05, -0.03);
      put([main], 0.5, a + 0.02 + (1 - a - b) / 2 - 0.02, tall ? (long ? 0.74 : 0.9) : 0.86, 1 - a - b - 0.07, -0.03, { stretch: 2.5, turned: long, lead: 1 });
      put(after, 0.5, 1 - b / 2 - 0.035, 0.86, b - 0.05, -0.03);
    } else if (lay === "split") {
      const half = max(1, min(words.length - 1, at > 0 ? at : Math.ceil(words.length / 2)));
      if (words.length < 2) put(words, 0.5, 0.8, 0.86, 0.26);
      else if (wide) { put(words.slice(0, half), 0.16, 0.5, 0.27, 0.74, -0.06); put(words.slice(half), 0.84, 0.5, 0.27, 0.74, 0.06); }
      else {
        put(words.slice(0, half), 0.5, 0.155, 0.88, 0.22, -0.035);
        if (at === half && after.length) { put([main], 0.5, 0.79, 0.9, 0.17, -0.035, { stretch: 1.7 }); put(after, 0.5, 0.925, 0.7, 0.085, -0.035); }
        else put(words.slice(half), 0.5, 0.845, 0.88, 0.21, -0.035, { stretch: 1.7 });
      }
    } else if (lay === "tower") {
      // A row each, edge to edge, small words together.
      const rows = [];
      for (const w of words) { const last = rows.at(-1); const chars = (last || []).concat(w).reduce((n, x) => n + says(x).length, 0); if (last && !last.includes(main) && w !== main && (chars < 8 || rows.length > 4)) last.push(w); else rows.push([w]); }
      const tallness = rows.map((r) => (r.includes(main) ? 1.7 : 1)), sum = tallness.reduce((a, b) => a + b, 0);
      let y = 0.055;
      rows.forEach((r, i) => { const h = (0.89 * tallness[i]) / sum; put(r, 0.5, y + h / 2, 0.87, h * 0.9, -0.045, { stretch: 2.4 }); y += h; });
    } else if (lay === "floor") {
      // Cast down from the ball: the nearer the row, the bigger.
      const top = wide ? 0.3 : 0.52, rows = [], per = Math.ceil(words.length / (wide ? 3 : 4)); for (let i = 0; i < words.length; i += per) rows.push(words.slice(i, i + per));
      const q = rows.map((_, i) => 1.42 ** i), sum = q.reduce((a, b) => a + b, 0); let y = top;
      rows.forEach((r, i) => { const h = ((0.965 - top) * q[i]) / sum; put(r, wide ? 0.29 : 0.5, y + h / 2, (wide ? 0.5 : 0.9) * lerp(0.62, 1, rows.length < 2 ? 1 : i / (rows.length - 1)), h * 0.88, 0, { stretch: 2 }); y += h; });
    } else if (lay === "cards") {
      const cs = cards(0.4);
      cs.forEach((c, i) => put(c, 0.5, 0.5, tall ? 0.88 : 0.84, tall ? 0.52 : 0.72, i % 2 ? 0.045 : -0.045, { stretch: 2.2, from: i ? c[0].start : -Infinity, until: cs[i + 1]?.[0].start ?? Infinity }));
    } else if (lay === "ring") rings();
    else if (lay === "drape") {
      // Hung up like cloth. They slip off the rail one by one.
      const cols = tall ? 3 : 0;
      if (!cols) put(words, 0.5, 0.48, 0.84, 0.74, -0.05);
      else { const per = Math.ceil(words.length / cols); for (let i = 0, c = 0; i < words.length; i += per, c++) put(words.slice(i, i + per), 0.19 + c * 0.31, 0.5 + 0.02 * (c - 1), 0.27, 0.86, 0, { turned: 1, stretch: 2 }); }
    } else if (lay === "screen") groups.push({ first: opens, last: closes, x: 0, y: -7, angle: 0, box: { w: 261, h: 195 }, items: fit(words, { w: 261, h: 195 }, kind, main), screen: 1 });
    else if (lay) {
      // It's permanent, the rest isn't: the words around it get rubbed out, all the way.
      const rub = { rub: 1 }, count = tall ? 3 + min(3, s.k || 0) : 4;
      if (lay === "stamp") { put(before, 0.5, 0.2, 0.7, 0.13, -0.09, rub); put([main], 0.5, 0.47, 0.92, tall ? 0.32 : 0.42, -0.1, { stretch: 2.4, thud: 1 }); put(after, 0.5, 0.77, 0.78, 0.17, -0.09, rub); }
      else {
        const free = lay === "sheet" ? 1 : 0;
        put(before, 0.5, 0.5, 0.86, 0.4, -0.06, { until: main.start, stretch: 2 });
        sheet = { step: min(0.1, (max(0.05, main.end - main.start) * 0.62) / count), marks: [] };
        const room = after.length ? (tall ? 0.8 : 0.7) : 0.97;
        for (let i = 0; i < count; i++) {
          const g0 = free && tall ? put([main], 0.5, 0.03 + (room - 0.03) * ((i + 0.5) / count), 0.93, ((room - 0.03) / count) * 0.88, i % 2 ? 0.02 : -0.03, { stretch: 2.6 })
            : tall ? put([main], 0.06 + 0.88 * ((i + 0.5) / min(count, 4)), room / 2 + 0.01, (0.88 / min(count, 4)) * 0.94, room - 0.05, i % 2 ? 0.012 : -0.014, { turned: 1, stretch: 2.6 })
              : put([main], i % 2 ? 0.74 : 0.26, 0.03 + (room - 0.03) * (i < 2 ? 0.25 : 0.75), 0.46, (room - 0.03) * 0.46, free ? (i % 2 ? 0.05 : -0.05) : 0, { stretch: 2.6 });
          if (!free && tall && i >= 4) { groups.pop(); break; }
          g0.mark = i; g0.thud = 1;
        }
        put(after, 0.5, (room + 1) / 2, 0.8, (1 - room) * 0.66, -0.03, { ...rub, plate: 1 });
      }
    }
    const items = groups.flatMap((o) => o.items);
    // The phone hits the ground when the voice says so.
    const impact = words.find((w) => /\bdropped\b/i.test(meant(w))) || words[0];
    const hit = impact ? impact.start + min(0.24, max(0, min(impact.end, end) - impact.start) * 0.45) : start + 0.39;
    const fall = (t) => t >= hit ? 0.39 + (t - hit) : 0.39 * clamp(1 - (hit - t) / clamp(hit - start, 0.001, 0.39));

    const beatAt = (t) => (4 * (t - loop.at)) / loop.p, thump = (t) => exp(-fract(beatAt(t)) * 5);
    function intensity(t) {
      let hit = 0;
      for (const w of words) if (t >= w.start) hit = max(hit, exp((w.start - t) * 9));
      const beat = exp(-fract(beatAt(t)) * 3.2);
      return empty ? 0.23 + 0.59 * beat : 0.74 * hit + 0.26 * beat;
    }
    // Look somewhere in the picture without ever seeing past its edges.
    function look(g, [ax, ay, az, ar], [bx, by, bz, br], u, kick) {
      const z = az * pow(bz / az, u) * (1 + kick), a = lerp(ar, br, u), need = cos(a) + abs(sin(a)) * max(W / H, H / W), zoom = max(z, need), q = (0.5 * need) / zoom;
      const x = clamp(lerp(ax, bx, u), q, max(q, 1 - q)), y = clamp(lerp(ay, by, u), q, max(q, 1 - q));
      g.translate(W / 2, H / 2); g.rotate(a); g.scale(zoom, zoom); g.translate(-W * x, -H * y);
    }
    const eased = (u) => 1 - (1 - u) ** 2.2;
    function montage(g, t, k, u) {
      const form = s.form || "push", beat = Math.floor(beatAt(t) + 1e-6);
      if (form === "bands") {
        // Three windows on the same night. They slide against each other.
        const kinds = s.mix || [kind, "glance", "innocent"], w = tall ? W : W / 3, h = tall ? H / 3 : H, edge = m * 0.012;
        kinds.forEach((other, i) => {
          const near = 1 + 0.9 * (1 - smooth(u * 2.4 - i * 0.34)), slide = (i % 2 ? -1 : 1) * (tall ? W : H) * pow(1 - clamp((t - start - i * loop.p / 16) / 0.2), 3);
          g.save(); g.beginPath(); g.rect(tall ? 0 : i * w, tall ? i * h : 0, w, h); g.clip();
          g.translate(tall ? slide : i * w, tall ? i * h : slide);
          g.translate(w / 2, h / 2); g.scale(near * (1 + 0.05 * thump(t)), near * (1 + 0.05 * thump(t))); g.translate(-w / 2, -h / 2);
          prop(g, other, w, h, t + i, k, (n + i) % 3, true); g.restore();
          if (i) rect(g, ink, tall ? 0 : i * w - edge / 2, tall ? i * h - edge / 2 : 0, tall ? W : edge, tall ? edge : H);
        });
        return;
      }
      if (form === "mirror" || form === "wall") {
        const d = abs(g.getTransform ? g.getTransform().a || 1 : 1), mirror = form === "mirror", cols = mirror ? 2 : tall ? 2 : 4, rows = mirror ? 2 : tall ? 4 : 2, w = W / cols, h = H / rows;
        const c = spare(form, w * d, h * d), b = c.getContext("2d");
        b.setTransform?.(c.width / w, 0, 0, c.height / h, 0, 0); b.save();
        if (mirror) { const a = 0.3 * sin(u * 2.2 + n * 2), z = 2.06 * (cos(a) + abs(sin(a)) * max(w / h, h / w)) * (1 + 0.35 * u + 0.05 * thump(t)); b.translate(w, h); b.rotate(a); b.scale(z, z); b.translate(-w * 0.5, -h * 0.5); }
        else { b.translate(w / 2, h / 2); b.scale(1.08, 1.08); b.translate(-w / 2, -h / 2); }
        prop(b, kind, w, h, t, k, n, true); b.restore();
        if (mirror) {
          for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { g.save(); g.translate(2 * i * w, 2 * j * h); g.scale(i ? -1 : 1, j ? -1 : 1); g.drawImage(c, 0, 0, w + 0.5, h + 0.5); g.restore(); }
          return;
        }
        // The columns travel opposite ways, a tug on every beat, and one window after another lights up.
        const roll = beat + 1 - thump(t) - beatAt(start);
        for (let i = 0; i < cols; i++) {
          const shift = roll * (i % 2 ? 0.2 : -0.2), whole = Math.floor(shift);
          for (let j = -1; j < rows; j++) {
            const id = (((j - whole) % 6) + 6) % 6, flip = (i + id) % 2;
            g.save(); g.translate((i + flip) * w, (j + shift - whole) * h); g.scale(flip ? -1 : 1, 1);
            g.drawImage(c, 0, 0, w + 0.5, h + 0.5); if ((i + id * cols + beat) % 3) rect(g, "#070316b8", 0, 0, w + 0.5, h + 0.5); g.restore();
          }
        }
        return;
      }
      const [a, b] = forms[form] || forms.push;
      look(g, a, b, form === "pull" ? 1 - (1 - u) ** 3 : form === "fallIn" ? u ** 1.8 : eased(u), 0.075 * thump(t));
      prop(g, kind, W, H, t, k, n, true, { u, last: s.lastLight });
    }
    function art(g, t) {
      const k = intensity(t), age = max(0, t - start), u = clamp(age / span);
      g.save();
      if (empty && kind !== "lights") montage(g, t, k, u);
      else {
        let [a, b] = take.view, v = eased(u);
        // Into the keyhole, on the word itself.
        if (take.dive && main) v = 0.12 * u + 0.88 * smooth((t - main.start) / max(0.16, min(0.6, end - main.start))) ** 0.8;
        g.save();
        if (kind !== "dropped") look(g, a, b, v, 0.022 * thump(t) + (sheet || lay === "stamp" ? 0.05 * exp(-max(0, t - (main?.start ?? 0)) * 13) * (t >= main?.start) : 0));
        prop(g, kind, W, H, t, k, n, !!take.centred, { u, fall: fall(t), last: s.lastLight, count: s.k || 0 });
        g.restore();
        if (take.veil && !empty) { g.save(); g.globalAlpha *= 0.62 * smooth((t - opens + 0.1) / 0.16); rect(g, take.veil, 0, 0, W, H); g.restore(); }
        // Every new pair of words is a blink.
        if (take.lids && lay === "cards") for (const o of groups) if (o.until < Infinity) {
          const shut = 1 - clamp(abs(t - o.until) / 0.075);
          if (shut > 0) for (const dir of [-1, 1]) { const y = H / 2 + dir * H * 0.62 * (1 - shut * 0.97); g.beginPath(); g.moveTo(-9, y); g.quadraticCurveTo(W / 2, y + dir * H * 0.22 * (1 - shut), W + 9, y); g.lineTo(W + 9, dir < 0 ? -9 : H + 9); g.lineTo(-9, dir < 0 ? -9 : H + 9); g.closePath(); paint(g, "#05030f"); }
        }
      }
      g.restore();
      g.save();
      // A leaking edge of film, confined to the first fraction of a cut.
      if (age < 0.37 && (kind === "locket" || kind === "ballroom" || kind === "glance")) {
        const u = age / 0.37, span = m * 0.73, x = n % 2 ? W * (1.07 - 0.21 * u) : W * (0.21 * u - 0.07);
        g.globalAlpha *= 0.55 * (1 - u) ** 2;
        rect(g, side(g, x - span, 2 * span, "#ff3a2800", "#ff251c74", "#ffd9ad", "#ff426764", "#27014200"), 0, 0, W, H);
      }
      // Somebody takes a picture: only when a verse, the drop or the chorus begins.
      if (s.flash && age < 0.3) { g.globalAlpha = 0.72 * (1 - age / 0.3) ** 2.4; rect(g, "#fff6ff", 0, 0, W, H); }
      g.restore();
    }
    function lyrics(g, t) {
      if (!items.length) return;
      const k = intensity(t), beat = thump(t);
      g.save();
      if (lay === "screen") { const pose = phonePose(W, H, fall(t)); g.translate(pose.x, pose.y); g.rotate(pose.turn); g.scale(pose.z, pose.z); }
      for (const o of groups) {
        if (t < (o.from ?? -Infinity) || t >= (o.until ?? Infinity) || t < o.first + (o.mark || 0) * (sheet?.step || 0)) continue;
        const since = t - o.first - (o.mark || 0) * (sheet?.step || 0);
        g.save(); g.translate(o.x, o.y);
        if (o.spin) g.rotate(kind === "forever" ? (Math.floor(beatAt(t)) + 1 - exp(-fract(beatAt(t)) * 9)) * 0.052 - beatAt(start) * 0.052 : 0.16 * (t - start) - 0.08);
        g.rotate(o.angle + (o.screen || o.spin ? 0 : 0.012 * sin(t * 2.2 + o.x)));
        // What's on screen keeps breathing with the kick; a landing word shoves its neighbours.
        const z = 1 + (o.screen ? 0 : 0.014 * beat) + (o.lead ? 0.05 * clamp((t - main.start) / max(0.2, end - main.start)) : 0) + (o.thud ? 0.3 * exp(-since * 26) : 0); g.scale(z, z);
        if (o.rub) {
          const from = max(min(o.last + 0.3, end - 0.35), o.last + 0.06, main.end), u = clamp((t - from) / max(0.12, min(0.34, end - from - 0.08)));
          if (u >= 1) { g.restore(); continue; }
          if (u > 0) { g.beginPath(); for (let i = 0; i < 7; i++) { const h = o.box.h / 6, y = -o.box.h / 2 - h / 2 + i * h, v = clamp(u * 1.7 - i * 0.1); g.rect(-o.box.w * 0.6 + o.box.w * 1.2 * v, y, o.box.w * 1.2 * (1 - v), h + 0.5); } g.clip(); }
        }
        if (o.plate) { const w = o.box.w * 0.57 * clamp(since / 0.08), h = o.box.h * 0.66; rect(g, "#100522", -w, -h, 2 * w, 2 * h); }
        for (const p of o.items) write(g, p, t, k, o.plate ? "chalk" : finish, o.mark ?? (o.thud ? min(3, s.k || 0) : 0), o, end);
        g.restore();
      }
      g.restore();
    }
    const both = (g, t) => { art(g, t); lyrics(g, t); };
    return Object.assign(both, { art, lyrics });
  }

  // The original film inferred the loop from the recording's line starts.
  // Keep the fit local to each plan, so a new edit can't retime an open export.
  const standard = { p: 1.6553, at: 0.22 };
  function findLoop(starts) {
    if (starts.length < 8) return standard;
    let best = 0.6, fit = standard;
    for (let i = 0; i <= 2300; i++) {
      const p = standard.p * (0.8 + i * 0.0002);
      let x = 0, y = 0;
      for (const s of starts) { const a = TAU * s / p; x += cos(a); y += sin(a); }
      const score = Math.hypot(x, y) / starts.length;
      if (score > best) { best = score; fit = { p, at: fract(Math.atan2(y, x) / TAU) * p }; }
    }
    return fit;
  }

  // The refrain moves from object to gaze to dance floor. A return to a
  // composition changes the stone, the contact lens, or the club lighting.
  const refrain = ["locket", "glance", "ballroom", "moths", "locket", "innocent", "glance", "veil", "ballroom", "forever"];
  const montages = ["push", "bands", "pull", "wall", "pan", "mirror", "fallIn"];
  const breaks = ["ballroom", "glance", "moths", "innocent", "locket", "forever", "scars", "lights"];
  function script({ lines = [], duration = 0 }) {
    const parts = [];
    for (const l of lines) {
      if (!l.words?.length) continue;
      const a = min(...l.words.map((w) => w.start)), b = max(...l.words.map((w) => w.end));
      const prev = parts.at(-1);
      // A backing vocal that starts under a lead belongs on the same exposure.
      if (prev && (a < prev.end - 1e-6 || a <= prev.start)) {
        prev.end = max(prev.end, b); prev.words.push(...l.words); prev.chorus ||= l.chorus;
        if (l.label && !prev.label.includes(l.label)) prev.label += " / " + l.label;
      } else parts.push({ start: a, end: b, words: l.words.slice(), chorus: l.chorus, label: l.label || l.text || "" });
    }
    const loop = findLoop(parts.map((l) => l.start)), length = max(duration, parts.at(-1)?.end || 0);
    const shots = [], uses = {};
    let hooks = 0, run = 0, rest = 0, cuts = 0, change = -Infinity;
    function add(scene, from, l, extra) {
      const round = (uses[scene] || 0) % 3;
      uses[scene] = (uses[scene] || 0) + 1;
      const id = "/" + scene, nth = uses[id] || 0;
      if (l) uses[id] = nth + 1;
      shots.push({ scene, loop, from, round, take: nth % takes[scene].length, way: 0, wipe: "cut", words: l?.words || [], label: l?.label || "", chorus: l?.chorus, ...extra });
    }
    // Cut on the loop. A long break opens with a flash, and hurries up before the voice comes back.
    function instrumental(a, b, sung) {
      const long = b - a > 7 * loop.p;
      let cursor = a, first = true;
      while (b - cursor > 0.001) {
        let scene = breaks[rest++ % breaks.length];
        if (scene === shots.at(-1)?.scene) scene = breaks[rest++ % breaks.length];
        let form = first && long ? "mirror" : montages[cuts++ % montages.length]; const i = breaks.indexOf(scene);
        // A clock face and a wire outline are empty up close, and a candle has nothing at its heart to mirror.
        if (/scars|forever/.test(scene) && /pull|pan|fallIn/.test(form)) form = cuts % 2 ? "wall" : "push";
        if (/moths|forever/.test(scene) && form === "mirror") form = "bands";
        add(scene, cursor, null, { form: scene === "lights" ? "push" : form, flash: first && long, mix: [scene, breaks[(i + 2) % 7], breaks[(i + 5) % 7]] });
        first = false;
        const bars = sung && long && b - cursor < 3.2 * loop.p ? 0.5 : cuts % 4 === 0 ? 2 : 1;
        const next = loop.at + (Math.floor((cursor - loop.at) / loop.p / 0.5 + 0.35) * 0.5 + bars) * loop.p;
        if (b - next < loop.p * 0.45) break;
        cursor = next;
      }
    }
    if (!parts.length) {
      if (length > 0) instrumental(0, length);
    } else {
      for (let i = 0; i < parts.length; i++) {
        const l = parts[i], prev = parts[i - 1], from = max(0, l.start - 0.105, prev?.end ?? 0);
        if (!prev && from > 2.37) instrumental(0, from, true);
        const pause = prev ? from - prev.end : 0;
        if (pause > 2.6) instrumental(prev.end + 0.42, from, true);
        const text = l.words.map(meant).join(" ").toLowerCase();
        let kind;
        if (/\b(perman\w*|imprint|tattoos?)\b/.test(text)) kind = "permanent";
        else if (/\b(dropped|iphone|phone|call|message)\b/.test(text)) kind = "dropped";
        else if (/\b(scars?|thorns?|barbed)\b/.test(text)) kind = "scars";
        else if (/\b(innocent|lily|lilies|petals?)\b/.test(text)) kind = "innocent";
        else if (/\b(rest of time|forever|hours?|clock)\b/.test(text)) kind = "forever";
        else if (/\b(clothes|silk|satin|velvet)\b/.test(text)) kind = "veil";
        else if (/\b(waited|eyes?|blink|gaze)\b/.test(text)) kind = "glance";
        else if (/\b(flames?|moths?|candle)\b/.test(text)) kind = "moths";
        else if (/\b(dance|floor|disco)\b/.test(text)) kind = "ballroom";
        else if (/\b(morning|dawn)\b/.test(text)) kind = "lights";
        else {
          // The title travels through the sets for the whole song, so it
          // never comes back to where it just was.
          kind = refrain[hooks++ % refrain.length];
          if (kind === shots.at(-1)?.scene) kind = refrain[hooks++ % refrain.length];
        }
        const previous = shots.at(-1);
        // Keep short pickups in one lighting setup. Give the imprint and
        // phone impacts their own cut, even if a pickup came first.
        if (previous?.words.length && from - change < 0.62 &&
            ![kind, previous.scene].some((v) => v === "permanent" || v === "dropped")) kind = previous.scene;
        if (kind !== previous?.scene) change = from;
        if (kind !== "permanent" && kind !== "veil") run = 0;
        const k = kind === "permanent" ? run++ : 0;
        add(kind, shots.length ? from : 0, l, { k, flash: pause > 4.5 });
      }
      const tail = parts.at(-1).end;
      if (length - tail > 2.4) {
        const last = length - tail > 6.7 ? length - 3.07 : tail + 0.52;
        if (last > tail + 0.6) instrumental(tail + 0.55, last);
        add("lights", last, null, { lastLight: true });
      }
    }
    shots.forEach((s, i) => { s.until = shots[i + 1]?.from ?? length; });
    return shots;
  }
  function stage(shots, end) {
    shots.forEach((s, i) => Object.assign(s, { scene: refrain[i % refrain.length], way: 0, wipe: "cut", round: Math.floor(i / 4) % 3, until: shots[i + 1]?.from ?? end }));
  }
  return {
    id: "spell", name: "Under Your Spell",
    match: (title, artists) => /^under your spell$/i.test(title) && artists.some((a) => /^snow strippers$/i.test(a.trim())),
    casts: [{ loud: ["bodoni", "any"], voice: "bodoni", odd: "fraktur" }],
    needs: [...new Set(Object.values(editions).flatMap(([a, b]) => [a, b]))],
    hits: ["stamp"], knock: 0, shout: 0, gusto: 0, life: 0, grit: 0, ways: [0], wipes: ["cut"],
    only: { locket: 1 }, titles: ["locket"], rest: "locket",
    photos: ["panda", "moth", "candle", "backlit"],
    inks: [{ ground: ink, hero: pearl, a: pink, b: ice, mode: "source-over" }],
    scenes: Object.fromEntries(Object.keys(editions).map((id) => [id, scene])),
    script, stage,
  };
});
