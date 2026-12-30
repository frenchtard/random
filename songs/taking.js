// "Taking What's Not Yours" by TV Girl. Everything they left at each other's places, lit by one pink lamp and
// one blue one, in the shades of the "Who Really Cares" cover. In the chorus the words get robbed.
// The objects are 3D models: things/README.md says how they were made.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp, out, inOut, TAU, EM, dice, setType, fit, draw, gather, glow, lamp, rgb, blend, spring, sway } = kit;
  const BLACK = "#070104", INK = "#12030b", WHITE = "#fbe9f3", PINK = "#ee2189", HOT = "#ff5fb0", ROSE = "#8a0d52", BLUE = "#1f5fd0", SKY = "#5aa2ff", NAVY = "#102e70";
  const DARK = { ground: BLACK, hero: WHITE, a: PINK, b: BLUE, mode: "screen" }, LOUD = { ground: PINK, hero: BLACK, a: WHITE, b: BLUE, mode: "multiply" }, CHILL = { ground: "#1a4fb4", hero: WHITE, a: HOT, b: BLACK, mode: "screen" };
  const INKS = [DARK, LOUD, CHILL], NIGHT = 0, POSTER = 1, COLD = 2;
  const TALL = "gothic", FAT = "abril", pen = globalThis.document && document.createElement("canvas").getContext("2d"), plain = (w) => (w.sung ?? w.text).replace(/^[("“]+|[,.;:!?)"”]+$/g, "");
  const thin = (hex, a) => { const [r, q, b] = rgb(hex); return `rgba(${r},${q},${b},${a})`; };
  const over = (g, mode = "source-over") => (g.globalCompositeOperation = mode);

  /* ---------- The things ---------- */
  // Each picture holds the object twice, side by side: once with only the left lamp on, once with only the right.
  const THINGS = ["lighter", "lit", "book", "record", "ring", "jewels", "ruin", "pillow", "lentils", "carton", "keys", "mug", "tape"], stock = new Map();
  const ramp = (stops) => { const t = new Uint8ClampedArray(768); for (let i = 0; i < 256; i++) { const u = i / 255; let k = 0; while (k < stops.length - 2 && u > stops[k + 1][0]) k++; const [p, c] = stops[k], [q, d] = stops[k + 1], f = clamp((u - p) / (q - p)); for (let n = 0; n < 3; n++) t[i * 3 + n] = lerp(c[n], d[n], f); } return t; };
  const DYES = [ramp([[0, [0, 0, 0]], [0.35, [138, 13, 82]], [0.75, [238, 33, 137]], [1, [255, 158, 210]]]), ramp([[0, [0, 0, 0]], [0.35, [16, 46, 112]], [0.75, [31, 95, 208]], [1, [130, 185, 255]]])];
  const board = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  function get(name) {
    let o = stock.get(name);
    if (!o) { o = { img: new Image(), ready: false }; stock.set(name, o); o.img.onerror = () => stock.delete(name); o.img.src = `things/${name}.webp`; o.img.decode().then(() => (o.ready = true), () => {}); }
    if (!o.ready) return null;
    if (!o.dyed) {
      const k = Math.min(1, (Math.max(innerWidth, innerHeight) > 1000 ? 720 : 520) / Math.max(o.img.width / 2, o.img.height)), w = Math.round((o.img.width / 2) * k), h = Math.round(o.img.height * k);
      o.dyed = DYES.map((dye, i) => { const c = board(w, h), z = c.getContext("2d", { willReadFrequently: true }); z.drawImage(o.img, (i * o.img.width) / 2, 0, o.img.width / 2, o.img.height, 0, 0, w, h); const p = z.getImageData(0, 0, w, h), d = p.data; for (let j = 0; j < d.length; j += 4) { const v = d[j] * 3; d[j] = dye[v]; d[j + 1] = dye[v + 1]; d[j + 2] = dye[v + 2]; } z.putImageData(p, 0, 0); return c; });
      o.shape = board(w, h); const z = o.shape.getContext("2d"); z.drawImage(o.dyed[0], 0, 0); z.globalCompositeOperation = "source-in"; z.fillStyle = BLACK; z.fillRect(0, 0, w, h); o.w = w; o.h = h;
    }
    return o;
  }
  // Turning one round. Its shape is known (things/*-shape.webp), so the picture can be looked at from a little to the
  // side, and each lamp then catches whatever has turned towards it. Up to about 25 degrees; past that it would tear.
  let T = 0, kick = 0, turner; // the moment being drawn, and how hard the last word shoved everything
  const shapes = new Map();
  const VERT = "attribute vec2 a;varying vec2 v;void main(){v=(a*.5+.5)*1.24-.12;gl_Position=vec4(a.x,-a.y,0.,1.);}";
  const FRAG = `precision highp float;varying vec2 v;uniform sampler2D pic,rel;uniform vec2 reach,ang,lamp;uniform float steps;
    vec4 at(vec2 q,float k){return texture2D(pic,vec2((clamp(q.x,.002,.998)+k)*.5,q.y));}
    float shape(vec2 q,float k){return texture2D(rel,vec2((clamp(q.x,.004,.996)+k)/3.,q.y)).r;}
    vec3 dye(float x,vec3 a,vec3 b,vec3 c){return x<.35?a*x/.35:x<.75?mix(a,b,(x-.35)/.4):mix(b,c,(x-.75)/.25);}
    void main(){
      vec2 s=sin(ang),c=cos(ang),p=(v-.5)/c+.5;vec2 slope=vec2(s.x,s.y)*reach,q=p;float d=1.,hit=0.,was=1.;
      // Walk from the front to the back until something is there. What comes into view from behind an edge was never
      // photographed, so it borrows from the surface next to it.
      float edge=0.,ed=0.,ew=0.,open=0.;
      for(int i=0;i<=36;i++){float k=float(i)/steps;if(k>1.)break;d=.96-.92*k;q=p-slope*(d-.5);float in_=0.;
        if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float z=shape(q,2.)-d,o=at(q,0.).a;
          if(z>=0.&&o>.1){if(z<max(.06,1.3/steps)){hit=1.;break;}if(open>.5&&edge<.5){edge=1.;ed=d;ew=was;}}else if(z<0.&&o>.6)in_=1.;}
        open=in_;was=d;}
      if(hit<.5&&edge<.5)discard;
      if(hit<.5){d=ed;was=ew;for(int i=0;i<4;i++){float m=(d+was)*.5;vec2 k=p-slope*(m-.5);if(shape(k,2.)<m&&at(k,0.).a>.6)was=m;else d=m;}q=p-slope*(was-.5);}
      else for(int i=0;i<4;i++){float m=(d+was)*.5;vec2 k=p-slope*(m-.5);float z=shape(k,2.)-m;if(z>=0.&&z<.1&&at(k,0.).a>.1){d=m;q=k;}else was=m;}
      vec3 n=vec3(shape(q,0.)*2.-1.,shape(q,1.)*2.-1.,0.);n.z=sqrt(max(.02,1.-dot(n.xy,n.xy)));n=normalize(n);
      vec3 m=vec3(n.x*c.x+n.z*s.x,n.y,n.z*c.x-n.x*s.x);m=vec3(m.x,m.y*c.y-m.z*s.y,m.z*c.y+m.y*s.y);
      vec3 A=normalize(vec3(-.72,.42,.5)),B=normalize(vec3(.8,.34,.32)),HA=normalize(A+vec3(0.,0.,1.)),HB=normalize(B+vec3(0.,0.,1.));
      float a=at(q,0.).r*clamp((.3+max(dot(m,A),0.))/(.3+max(dot(n,A),0.)),.35,1.9),b=at(q,1.).r*clamp((.3+max(dot(m,B),0.))/(.3+max(dot(n,B),0.)),.35,1.9);
      a+=.55*max(0.,pow(max(dot(m,HA),0.),36.)-pow(max(dot(n,HA),0.),36.));b+=.55*max(0.,pow(max(dot(m,HB),0.),36.)-pow(max(dot(n,HB),0.),36.));
      vec3 x=dye(min(a,1.),vec3(.541,.051,.322),vec3(.933,.129,.537),vec3(1.,.62,.824))*lamp.x,y=dye(min(b,1.),vec3(.063,.18,.439),vec3(.122,.373,.816),vec3(.51,.725,1.))*lamp.y;
      float o=at(q,0.).a;gl_FragColor=vec4((1.-(1.-min(x,1.))*(1.-min(y,1.)))*o,o);}`;
  function lathe() {
    if (turner !== undefined) return turner;
    turner = null;
    try {
      const c = board(720, 720), l = c.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: true });
      if (!l) return null; // no graphics chip to speak of: flat pictures move better
      const part = (kind, src) => { const q = l.createShader(kind); l.shaderSource(q, src); l.compileShader(q); if (!l.getShaderParameter(q, l.COMPILE_STATUS)) throw new Error(l.getShaderInfoLog(q)); return q; };
      const prog = l.createProgram(); l.attachShader(prog, part(l.VERTEX_SHADER, VERT)); l.attachShader(prog, part(l.FRAGMENT_SHADER, FRAG)); l.linkProgram(prog); if (!l.getProgramParameter(prog, l.LINK_STATUS)) throw new Error("link"); l.useProgram(prog);
      l.bindBuffer(l.ARRAY_BUFFER, l.createBuffer()); l.bufferData(l.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), l.STATIC_DRAW); const a = l.getAttribLocation(prog, "a"); l.enableVertexAttribArray(a); l.vertexAttribPointer(a, 2, l.FLOAT, false, 0, 0);
      const u = {}; for (const k of ["pic", "rel", "reach", "ang", "lamp", "steps"]) u[k] = l.getUniformLocation(prog, k); l.uniform1i(u.pic, 0); l.uniform1i(u.rel, 1);
      // If the phone takes the graphics away, go back to flat pictures, and start afresh next time it's asked for.
      c.addEventListener("webglcontextlost", () => { turner = null; for (const o of stock.values()) o.tex = null; });
      turner = { c, l, u };
    } catch { turner = null; }
    return turner;
  }
  const upload = (l, img) => { const t = l.createTexture(); l.bindTexture(l.TEXTURE_2D, t); l.pixelStorei(l.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); l.texImage2D(l.TEXTURE_2D, 0, l.RGBA, l.RGBA, l.UNSIGNED_BYTE, img); for (const [k, v] of [[l.TEXTURE_WRAP_S, l.CLAMP_TO_EDGE], [l.TEXTURE_WRAP_T, l.CLAMP_TO_EDGE], [l.TEXTURE_MIN_FILTER, l.LINEAR], [l.TEXTURE_MAG_FILTER, l.LINEAR]]) l.texParameteri(l.TEXTURE_2D, k, v); return t; };
  /** The thing, turned: draws it into the workbench and says how big it came out there. */
  function turned(name, o, yaw, pitch, pink, blue, px) {
    let r = shapes.get(name);
    if (!r) { r = { img: new Image(), ready: false }; shapes.set(name, r); r.img.onerror = () => {}; r.img.src = `things/${name}-shape.webp`; r.img.decode().then(() => (r.ready = true), () => {}); }
    if (!r.ready) return null;
    const L = lathe(); if (!L) return null; const { c, l, u } = L;
    if (!o.tex) o.tex = [upload(l, o.img), upload(l, r.img)];
    const k = Math.min(px, 580) / Math.max(o.w, o.h), w = Math.max(8, Math.round(o.w * k * 1.24)), h = Math.max(8, Math.round(o.h * k * 1.24));
    l.viewport(0, 720 - h, w, h); l.enable(l.SCISSOR_TEST); l.scissor(0, 720 - h, w, h); l.clearColor(0, 0, 0, 0); l.clear(l.COLOR_BUFFER_BIT);
    o.tex.forEach((t, i) => { l.activeTexture(l.TEXTURE0 + i); l.bindTexture(l.TEXTURE_2D, t); });
    // 254 pixels of the picture to a unit, 2.7 units from black to white.
    l.uniform2f(u.reach, 686 / (o.img.width / 2), 686 / o.img.height); l.uniform2f(u.ang, yaw, pitch); l.uniform2f(u.lamp, pink, blue); l.uniform1f(u.steps, clamp((Math.hypot(Math.sin(yaw), Math.sin(pitch)) * 1.2 * Math.min(px, 580)) / 5, 5, 36)); l.drawArrays(l.TRIANGLES, 0, 3);
    return { c, w, h };
  }

  // In a crowd they take it in turns: each is turned afresh every second or third frame, and copied in between.
  let frame = 0, drawn = 0, crowd = 1; const kept = new Map();
  function tick(t, push) { T = t; kick = push; frame++; crowd = drawn > 6 ? 3 : drawn > 3 ? 2 : 1; drawn = 0; }
  function spun(name, o, yaw, pitch, pink, blue, px) {
    const i = drawn++, key = `${i} ${name}`, old = kept.get(key);
    if (crowd === 1) return turned(name, o, yaw, pitch, pink, blue, px);
    if (old && frame - old.frame < 4 && (frame + i) % crowd) return old;
    const q = turned(name, o, yaw, pitch, pink, blue, px); if (!q) return null;
    if (kept.size > 40) kept.clear();
    const e = old || { c: board(1, 1) }; kept.set(key, e); if (e.c.width < q.w || e.c.height < q.h) { e.c.width = q.w; e.c.height = q.h; }
    const z = e.c.getContext("2d"); z.globalCompositeOperation = "copy"; z.drawImage(q.c, 0, 0, q.w, q.h, 0, 0, q.w, q.h); return Object.assign(e, { w: q.w, h: q.h, frame });
  }
  // `size` is the longer side. The two lamps are turned up and down separately. Left alone, things sway a little and
  // get shoved round by each word; `yaw` and `pitch` add to that.
  const LOOSE = {}; THINGS.forEach((n, i) => (LOOSE[n] = [i * 1.7, 0.75 + (i % 4) * 0.13, i % 2 ? 1 : -1]));
  function put(g, name, x, y, size, { turn = 0, pink = 1, blue = 1, alpha = 1, flip = 1, yaw = 0, pitch = 0, loose = 1, wide = 1 } = {}) {
    const o = get(name); if (!o || alpha < 0.01) return; const k = size / Math.max(o.w, o.h), w = o.w * k * wide, h = (o.h * k) / wide, [phase, pace, side] = LOOSE[name], far = name === "ruin" ? 0.22 : 0.44; // all those bars hide too much
    const ay = clamp(yaw + loose * (0.17 * Math.sin(T * pace + phase) + 0.2 * kick * side), -far, far), ax = clamp(pitch + loose * (0.08 * Math.sin(T * pace * 0.8 + phase * 2) + 0.06 * kick), -0.3, 0.3);
    g.save(); g.translate(x, y); g.rotate(turn + loose * 0.03 * kick * side); g.scale(flip, 1); g.globalAlpha = alpha; over(g);
    const q = spun(name, o, ay, ax, clamp(pink), clamp(blue), size * Math.min(1.6, kit.screen.dpr));
    if (q) { g.drawImage(q.c, 0, 0, q.w, q.h, -w * 0.62, -h * 0.62, w * 1.24, h * 1.24); g.restore(); return; }
    g.scale(Math.cos(ay), 1); g.drawImage(o.shape, -w / 2, -h / 2, w, h); over(g, "screen");
    [pink, blue].forEach((v, i) => { if (v > 0.01) { g.globalAlpha = clamp(v) * alpha; g.drawImage(o.dyed[i], -w / 2, -h / 2, w, h); } }); g.restore();
  }
  // Where it used to be.
  const ghosts = new Map();
  function ghost(g, name, x, y, size, colour = ROSE, alpha = 0.5) {
    const o = get(name); if (!o) return; const key = `${name} ${colour}`; let c = ghosts.get(key);
    if (!c) { if (ghosts.size > 16) ghosts.clear(); c = board(o.w >> 1, o.h >> 1); const z = c.getContext("2d"); z.drawImage(o.shape, 0, 0, c.width, c.height); z.globalCompositeOperation = "source-in"; z.fillStyle = colour; z.fillRect(0, 0, c.width, c.height); ghosts.set(key, c); }
    const k = size / Math.max(o.w, o.h); g.save(); over(g); g.globalAlpha = alpha; g.drawImage(c, x - (o.w * k) / 2, y - (o.h * k) / 2, o.w * k, o.h * k); g.restore();
  }

  /* ---------- Light ---------- */
  let lights; const bulbs = () => (lights ||= { pink: glow(PINK), blue: glow(BLUE), white: glow(WHITE), fire: glow("#ff9ad0") });
  // Words turn the lamps up, pink and blue by turns; in between they swing.
  function lampsAt(words, t) {
    tick(t, sway(words, t));
    let p = 0, b = 0; words.forEach((w, i) => { const u = t - w.start; if (u < 0 || u > 1.5) return; const v = Math.exp(-u / 0.35); if (i % 2) b = Math.max(b, v); else p = Math.max(p, v); });
    return [clamp(0.62 + 0.14 * Math.sin(t * 1.3) + 0.3 * p), clamp(0.62 + 0.14 * Math.sin(t * 1.3 + 2.4) + 0.3 * b)];
  }
  function room(g, env, p, b, k = 1) {
    const { W, H } = env, big = Math.max(W, H) * 1.5, L = bulbs(); over(g); g.fillStyle = BLACK; g.fillRect(-W, -H, W * 3, H * 3); over(g, "screen");
    lamp(g, L.pink, -W * 0.06, H * 0.36, big, 0.42 * p * k); lamp(g, L.blue, W * 1.06, H * 0.5, big, 0.46 * b * k); over(g);
  }
  // Lettering between the lamps: each throws its own shadow.
  function lit(g, it, t, p, b, { x = it.x, y = it.y, colour = WHITE, alpha = 1, enter = "punch" } = {}) {
    if (t < it.type.start - 0.1 || alpha < 0.01) return; const d = it.f.h * 0.06 * (1 + 0.5 * kick), lift = Math.sin(t * 1.4) * 0.5; g.save(); g.translate(x, y); g.globalAlpha = alpha; over(g);
    g.save(); g.translate(d * (0.6 + b), d * (0.7 + lift)); g.fillStyle = PINK; draw(g, it.f.cut, it.f.w, it.f.h, t, enter); g.restore(); g.save(); g.translate(-d * (0.6 + p), d * (0.4 - lift)); g.fillStyle = BLUE; draw(g, it.f.cut, it.f.w, it.f.h, t, enter); g.restore();
    g.fillStyle = colour; draw(g, it.f.cut, it.f.w, it.f.h, t, enter); g.restore();
  }
  // Groups of words stacked to fill a box.
  function column(words, x, y, w, h, limit, { quick = 0.3, face = (i) => (i % 3 === 1 ? FAT : TALL), max = 1.45 } = {}) {
    const sets = gather(words, limit, quick), types = sets.map((s, i) => setType(s, face(i), face(i) === TALL)), gap = h * 0.035, tall = types.map((q) => { const c = q.cut(3); return clamp((w * c.h) / c.w, h * 0.1, h * 0.62); }), room = h - gap * (types.length - 1), k = Math.min(1, room / tall.reduce((a, b) => a + b, 0)), used = tall.reduce((a, b) => a + b * k, 0) + gap * (types.length - 1);
    let at = y + (h - used) / 2; return types.map((type, i) => { const r = tall[i] * k, it = { type, f: fit(type, w, r, max), x: x + w / 2, y: at + r / 2, h: r }; at += r + gap; return it; });
  }

  // The same, but only so many rows at once: the next lot replaces them.
  function paged(words, x, y, w, h, limit, n, options) { const sets = gather(words, limit, 0.3), pages = []; for (let i = 0; i < sets.length; i += n) { if (sets.length - i === n + 1 && n > 2) { pages.push(sets.slice(i).flat()); break; } pages.push(sets.slice(i, i + n).flat()); } const rows = pages.map((q) => column(q, x, y, w, h, limit, options)); const show = (t) => { let i = 0; while (i < rows.length - 1 && t >= pages[i + 1][0].start - 0.1) i++; return rows[i]; }; show.all = rows.flat(); return show; }

  /* ---------- Chorus ---------- */
  // Single letters, laid out so they can be moved one by one.
  function spell(text, face, W, H, most = 2.1) {
    pen.font = `${EM}px "${face}", "any100", sans-serif`; const m = pen.measureText(text), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent, wide = Math.max(1, l + r), high = Math.max(1, a + d); let sy = H / high, sx = Math.min(W / wide, sy * 1.5); sy = Math.min(sy, sx * most); let x = -wide / 2 + l;
    return { font: pen.font, sx, sy, letters: [...text].map((s) => { const w = pen.measureText(s).width, o = { s, x: (x + w / 2) * sx, y: ((a - d) / 2) * sy }; x += w; return o; }) };
  }
  function letter(g, font, s, x, y, sx, sy, turn = 0, line = 0) { g.save(); g.translate(x, y); g.rotate(turn); g.scale(sx, sy); g.font = font; g.textAlign = "center"; g.textBaseline = "alphabetic"; if (line) { g.lineWidth = line / Math.min(sx, sy); g.lineJoin = "round"; g.strokeText(s, 0, 0); } else g.fillText(s, 0, 0); g.restore(); }
  // Once a letter has landed: a bounce off the baseline, then a slow swell that runs along the word.
  function alive(k, u, t, H) { const f = u > 0 ? Math.exp(-u / 0.15) : 0, on = clamp(u / 0.5), s = k % 2 ? 1 : -1; return { y: H * (-0.05 * f * Math.sin(u * 19) + 0.014 * on * Math.sin(t * 2.3 - k * 0.8)), turn: s * 0.07 * f * Math.sin(u * 15) + 0.022 * on * Math.sin(t * 1.9 - k * 0.7 + 1), give: u > 0 ? 0.17 * Math.exp(-u / 0.085) * Math.cos(u * 25) : 0 }; }
  const chance = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

  // THIEVIN' becomes STEALIN' becomes TAKIN': each word takes the letters it needs from the last, and the rest get dropped.
  function rob(env, words, { shot }) {
    // On a phone every other time is sideways, where there's room for it.
    const turned = env.H > env.W && shot.n % 2 === 0, W = turned ? env.H : env.W, H = turned ? env.W : env.H, { way } = env, loss = shot.loss || 0, sets = []; for (const w of words) { const s = plain(w).toUpperCase(), prev = sets[sets.length - 1]; if (prev && s === "NOT") prev.s += ` ${s}`; else sets.push({ s, t: w.start }); }
    sets.forEach((o, i) => {
      Object.assign(o, spell(o.s, i % 3 === 2 ? FAT : TALL, W * 0.87, H * (H > W ? 0.42 : 0.74))); const old = i ? sets[i - 1].letters.map((l) => ({ l, used: false })) : [];
      o.letters.forEach((l, k) => { const m = old.find((q) => !q.used && q.l.s === l.s && l.s !== " "); if (m) { m.used = true; l.from = m.l; } l.taken = loss && chance(k + 1, i + shot.n * 7) < loss; }); if (i) sets[i - 1].left = old.filter((q) => !q.used).map((q) => q.l);
    });
    const main = way.hero, hot = way === LOUD ? WHITE : way.a;
    return (g, t) => {
      over(g); g.translate(env.W / 2, env.H / 2); if (turned) g.rotate(-Math.PI / 2); let i = 0; while (i < sets.length - 1 && t >= sets[i + 1].t - 0.1) i++; const o = sets[i], p = clamp((t - o.t + 0.1) / 0.17), prev = sets[i - 1];
      if (prev && prev.left) { const u = t - o.t + 0.1; if (u < 0.5) { g.fillStyle = main; prev.left.forEach((l, k) => { const side = l.x < 0 ? -1 : 1; g.globalAlpha = clamp(1.4 - u * 3); letter(g, prev.font, l.s, l.x + side * u * W * (0.2 + 0.25 * chance(k, i)), l.y - H * (0.7 + 0.8 * chance(i, k)) * u + H * 5.5 * u * u, prev.sx, prev.sy, side * u * (2 + 4 * chance(k, 3))); }); g.globalAlpha = 1; } }
      const rest = out(p);
      o.letters.forEach((l, k) => {
        const f = l.from; let x, y, sx = o.sx, sy = o.sy, turn = 0;
        if (f) { x = lerp(f.x, l.x, rest); y = lerp(f.y, l.y, rest) - Math.sin(Math.PI * rest) * H * 0.16 * (k % 2 ? 1 : -1); sx = lerp(prev.sx, o.sx, rest); sy = lerp(prev.sy, o.sy, rest); turn = Math.sin(Math.PI * rest) * 0.4 * (k % 2 ? 1 : -1); } else { const far = (1 - p) ** 2; x = l.x; y = l.y + (k % 2 ? 1 : -1) * far * H * 1.1; }
        if (l.taken) { g.strokeStyle = main; g.globalAlpha = 0.55 * p; letter(g, o.font, l.s, x, y, sx, sy, turn, Math.min(W, H) * 0.004); g.globalAlpha = 1; return; }
        // Fresh from somebody else's word, it's still warm.
        const v = alive(k, t - o.t - 0.07 - k * 0.018, t, H); g.fillStyle = f ? blend(hot, main, clamp((t - o.t - 0.12) / 0.3)) : main; letter(g, o.font, l.s, x, y + v.y, sx * (1 + v.give), sy * (1 - v.give), turn + v.turn);
      });
    };
  }

  // YOURS, minus one letter, is OURS. Then not even that.
  function ours(env, words, { shot, until }) {
    const { W, H, way } = env, tall = H > W, halves = [[]]; words.forEach((w, i) => { halves[halves.length - 1].push(w); if (/^yours/i.test(w.text) && i < words.length - 1) halves.push([]); });
    const parts = halves.map((ws, i) => { const last = ws[ws.length - 1], pre = ws.slice(0, -1), big = spell(plain(last).toUpperCase(), TALL, W * 0.9, H * (tall ? 0.86 : 0.82), tall ? 4.4 : 2.1); return { from: ws[0].start, t: last.start, big, head: pre.length ? gather(pre, 9, 0.3).map((q, j) => { const type = setType(q, j % 2 ? TALL : FAT, false); return { type, f: fit(type, W * 0.9, H * (tall ? 0.8 : 0.76), tall ? 3.4 : 1.5) }; }) : [], all: i > 0 || shot.loss > 0.4 }; });
    const cy = H / 2, line = Math.min(W, H) * 0.005;
    return (g, t) => {
      let i = 0; while (i < parts.length - 1 && t >= parts[i + 1].from - 0.08) i++; const o = parts[i], next = parts[i + 1], end = next ? next.from : until, u = t - o.t; over(g);
      // The second half swaps to the other lamp.
      const swap = i % 2, ground = way === DARK ? PINK : way === LOUD ? BLACK : ROSE; if (swap) { g.fillStyle = ground; g.fillRect(-W, -H, W * 3, H * 3); } const ink = !swap ? way.hero : way === DARK ? BLACK : way === LOUD ? HOT : WHITE, hot = way === LOUD || (swap && way === DARK) ? WHITE : way.a;
      if (u < -0.06) { const it = o.head.filter((q) => t > q.type.start - 0.1).pop(); if (it) { g.translate(W / 2, cy); g.fillStyle = ink; draw(g, it.f.cut, it.f.w, it.f.h, t, "slam"); } return; } const p = clamp((u + 0.09) / 0.09), z = 1 + 0.7 * (1 - p) ** 2, late = Math.max(0.12, Math.min(0.2, (end - o.t) * 0.35)), { letters, font, sx, sy } = o.big;
      g.translate(W / 2, cy); g.scale(z, z); const close = out((u - late - 0.1) / 0.22) * (o.all ? 0 : 1), shift = (letters[1].x - letters[0].x) * 0.5;
      letters.forEach((l, k) => {
        const start = k ? late + 0.1 + k * 0.05 : late, gone = k && !o.all ? 0 : clamp((u - start) / 0.24), x = l.x - (k ? shift * close : 0);
        if (gone > 0) { g.strokeStyle = ink; g.globalAlpha = 0.7 * (1 - (k ? 0 : close)); letter(g, font, l.s, l.x, l.y, sx, sy, 0, line); g.globalAlpha = 1; if (gone < 1) { const up = gone * gone; g.fillStyle = hot; letter(g, font, l.s, x - (k % 2 ? -1 : 1) * up * W * 0.12, l.y - up * H * 1.5, sx, sy, (k % 2 ? 1 : -1) * up * 0.7); } } else {
          // The thief's letter strains before it goes, and the others lean into the gap and rock back.
          const v = alive(k, u - k * 0.02, t, H), pull = k ? 0 : clamp((u - late + 0.12) / 0.12), lean = k ? 0.09 * (close ? spring(u - late - 0.1, 14, 0.2) - close : 0) : 0; g.fillStyle = k ? ink : blend(ink, hot, clamp(u / 0.12)); letter(g, font, l.s, x, l.y + v.y + pull * H * 0.03, sx * (1 + v.give + pull * 0.1), sy * (1 - v.give - pull * 0.12), v.turn - lean); }
      });
    };
  }

  // A shelf that empties on the beat. What's left is the shape of it in the dust.
  function shelfAt(env) { const { W, H } = env, tall = H > W; return tall ? { size: W * 0.4, at: [[0.27, 0.2], [0.73, 0.2], [0.27, 0.45], [0.73, 0.45]].map(([x, y]) => [x * W, y * H]), lines: [H * 0.2 + W * 0.21, H * 0.45 + W * 0.21] } : { size: Math.min(H * 0.42, W * 0.19), at: [0.1, 0.3, 0.5, 0.7, 0.9].map((x) => [x * W, H * 0.29]), lines: [H * 0.29 + Math.min(H * 0.42, W * 0.19) * 0.52] }; }
  function boards(g, env, S, p, b) { const { W } = env; for (const y of S.lines) { const f = g.createLinearGradient(0, 0, W, 0); f.addColorStop(0, blend(BLACK, PINK, 0.8 * p)); f.addColorStop(0.5, ROSE); f.addColorStop(1, blend(BLACK, BLUE, 0.9 * b)); over(g); g.fillStyle = f; g.fillRect(-W * 0.1, y, W * 1.2, S.size * 0.035); g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(-W * 0.1, y + S.size * 0.035, W * 1.2, S.size * 0.05); } }
  // Things stand on the board, whatever their height.
  const stand = (name, S, i) => { const o = get(name), [x, y] = S.at[i]; return [x, o ? y + S.size * 0.52 - (o.h / Math.max(o.w, o.h)) * S.size * 0.5 : y]; };
  const RACK = [["book", "lighter", "record", "mug", "tape"], ["tape", "jewels", "ruin", "keys", "book"], ["mug", "record", "lit", "book", "jewels"], ["ring", "tape", "mug", "lighter", "record"]];
  function shelf(env, words, { shot }) {
    const { W, H } = env, tall = H > W, S = shelfAt(env), names = RACK[shot.n % RACK.length], hits = words.filter((w) => plain(w).length > 4 || /takin|yours/i.test(w.text)), sets = gather(words, 12, 0.3), texts = sets.map((b, i) => { const type = setType(b, i % 2 ? FAT : TALL, !(i % 2)); return { type, f: fit(type, W * 0.89, H * (tall ? 0.24 : 0.36), 1.5), x: W / 2, y: H * (tall ? 0.8 : 0.77) }; });
    const order = S.at.map((_, i) => (i * 3 + shot.n) % S.at.length);
    return (g, t) => {
      const [p, b] = lampsAt(words, t); room(g, env, p, b); boards(g, env, S, p, b);
      S.at.forEach((_, i) => { const name = names[i], [x, y] = stand(name, S, i), hit = hits[order[i]], u = hit ? t - hit.start : -1, dir = i % 2 ? 1 : -1; if (u < 0) { const c = clamp((u + 0.16) / 0.16) ** 2, hop = Math.max(0, kick * (i % 2 ? 1 : -1)) * (1 - c); return put(g, name, x - dir * c * S.size * 0.05, y - hop * S.size * 0.1 + c * S.size * 0.05, S.size, { pink: p, blue: b, wide: 1 + c * 0.07, turn: -dir * c * 0.12, yaw: -dir * c * 0.25 }); } ghost(g, name, x, y, S.size, i % 2 ? NAVY : ROSE, 0.75); const q = u / 0.2; if (q < 1) put(g, name, x + (i % 2 ? 1 : -1) * q * q * W * 0.1, y - q * q * H * 0.9, S.size * (1 + q * 0.4), { pink: 1, blue: 1, turn: dir * q * 1.3, yaw: dir * (q * 0.8 - 0.25), wide: 1 - 0.14 * Math.sin(Math.PI * Math.min(1, q * 1.4)) }); });
      let i = 0; while (i < texts.length - 1 && t >= texts[i + 1].type.start - 0.1) i++; lit(g, texts[i], t, p, b);
    };
  }

  // Somebody's in here with a torch. You only get to read what it lands on.
  function beam(g, x, y, r, paint) {
    const L = bulbs(); over(g, "screen"); lamp(g, L.pink, x, y, r * 4.4, 0.6); over(g); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); const f = g.createRadialGradient(x - r * 0.1, y - r * 0.1, r * 0.1, x, y, r); f.addColorStop(0, HOT); f.addColorStop(0.62, PINK); f.addColorStop(0.93, "#b3126a"); f.addColorStop(1, ROSE); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); paint(); g.restore();
  }
  function torch(env, words, { shot }) {
    const { W, H } = env, tall = H > W, page = paged(words, W * 0.05, H * (tall ? 0.14 : 0.05), W * 0.9, H * (tall ? 0.72 : 0.9), tall ? 7 : 11, tall ? 5 : 3, { max: 1.7 }), m = Math.min(W, H), prop = shot.prop, spots = [];
    for (const it of page.all) for (const q of it.f.cut.parts) spots.push({ t: q.t, x: it.x + (q.mid + it.f.cut.l - it.f.cut.w / 2) * (it.f.w / it.f.cut.w), y: it.y }); spots.sort((a, b) => a.t - b.t);
    const start = { x: W * (shot.n % 2 ? 1.2 : -0.2), y: H * 0.4 }, R = m * (tall ? 0.46 : 0.43);
    return (g, t) => {
      tick(t, sway(words, t)); over(g); g.fillStyle = BLACK; g.fillRect(-W, -H, W * 3, H * 3); let { x, y } = start; for (const s of spots) { const k = spring(t - s.t + 0.17, 13, 0.13); x = lerp(x, s.x, k); y = lerp(y, s.y, k); } x += Math.sin(t * 1.9) * m * 0.05 + Math.sin(t * 5.3) * m * 0.006; y += Math.cos(t * 1.5) * m * 0.045 + Math.cos(t * 6.1) * m * 0.006;
      const text = (colour) => { g.fillStyle = colour; for (const it of page(t)) { g.save(); g.translate(it.x, it.y); draw(g, it.f.cut, it.f.w, it.f.h, t, "drift"); g.restore(); } };
      text("#450a2b"); beam(g, x, y, R, () => { if (prop) { over(g, "multiply"); ghost(g, prop, W / 2, H / 2, m * 0.8, ROSE, 0.35); over(g); } g.save(); g.translate(m * 0.012, m * 0.016); text("#a3105f"); g.restore(); text(BLACK); });
      const e = spots[spots.length - 1], found = prop ? clamp((t - e.t - 0.12) / 0.18) : 0; if (found) put(g, prop, W / 2, H * 0.5, m * lerp(0.5, 0.86, spring(t - e.t - 0.12, 12, 0.2)), { alpha: found, pink: 1, blue: 0.7, yaw: 0.3 * Math.sin(t * 1.4) });
    };
  }

  // Each word gets carried off by something passing through.
  const LOOT = ["record", "book", "mug", "jewels", "tape", "ruin", "lighter", "pillow", "keys"];
  function haul(env, words, { shot, until }) {
    const { W, H } = env, tall = H > W, loss = shot.loss || 0, sets = gather(words, 8, 0.32), items = sets.map((s, i) => { const type = setType(s, i % 2 ? FAT : TALL, !(i % 2)), turned = tall && type.text.length > 6; return { type, turned, f: fit(type, (turned ? H * 0.86 : W * 0.92), turned ? W * 0.72 : H * (tall ? 0.36 : 0.74), 1.5), prop: shot.prop || LOOT[(i + shot.n * 3) % LOOT.length] }; });
    return (g, t) => {
      const [p, b] = lampsAt(words, t), size = Math.min(W, H) * (tall ? 1.05 : 0.95); room(g, env, p, b);
      // The next word is already landing behind whatever takes this one.
      items.forEach((it, i) => {
        const next = items[i + 1], end = next ? next.type.start + 0.12 : until; if (t < it.type.start - 0.1 || t > end) return;
        const dir = (i + shot.n) % 2 ? -1 : 1, t0 = Math.max(it.type.start + 0.1, end - 0.44), q = clamp((t - t0) / Math.max(0.12, end - t0)), x = lerp(-size * 0.55, W + size * 0.55, dir > 0 ? q : 1 - q);
        g.save(); g.beginPath(); if (q > 0) { if (dir > 0) g.rect(x, -H, W * 3, H * 3); else g.rect(-W * 2, -H, x + W * 2, H * 3); } else g.rect(-W, -H, W * 3, H * 3); g.clip(); g.translate(W / 2, H / 2); if (it.turned) g.rotate(-Math.PI / 2); { const tug = q > 0 ? q * q : 0; if (tug) { const s = it.turned ? [0, dir] : [dir, 0]; g.translate(s[0] * tug * W * 0.09, s[1] * tug * W * 0.05); g.transform(1, 0, -dir * tug * 0.22, 1, 0, 0); } } lit(g, it, t, p, b, { x: 0, y: 0, alpha: 1 - loss * 0.6 }); g.restore(); it.at = q > 0 && q < 1 ? { x, q, dir } : null;
      });
      for (const it of items) if (it.at) { const { x, q, dir } = it.at; put(g, it.prop, x, H / 2 - Math.sin(q * Math.PI) * H * 0.05, size, { turn: dir * (q - 0.5) * 1.3, yaw: dir * (0.42 - q * 0.84), loose: 0 }); it.at = null; }
    };
  }

  /* ---------- Verses ---------- */
  // A tongue of flame, stacked out of soft lights.
  function flame(g, x, y, s, t) {
    const L = bulbs(); over(g, "screen"); for (let i = 0; i < 16; i++) { const u = i / 15, w = Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.84)) * (1 - u * 0.45), dx = (Math.sin(t * 7 - u * 4) * 0.07 + Math.sin(t * 13 - u * 7) * 0.03) * u * s; g.save(); g.translate(x + dx, y - u * s); g.scale(0.62, 1.15); lamp(g, u < 0.35 ? L.blue : L.fire, 0, 0, s * 0.62 * w, u < 0.35 ? 0.4 : 0.5); if (u > 0.12 && u < 0.7) lamp(g, L.white, 0, 0, s * 0.3 * w, 0.55); g.restore(); }
    lamp(g, L.pink, x, y - s * 0.4, s * 6.5, 0.4 + 0.05 * Math.sin(t * 11)); over(g);
  }
  const smokes = new Map();
  function smoke(g, x, y, s, t, n = 3) { const L = bulbs(); over(g, "screen"); for (let k = 0; k < n; k++) for (let i = 0; i < 22; i++) { const u = ((i / 22 + t * 0.09 + k * 0.31) % 1), a = Math.sin(Math.PI * u) * 0.2; lamp(g, k % 2 ? L.blue : L.pink, x + (k - 1) * s * 0.16 + Math.sin(u * 7 - t * 0.8 + k * 2) * s * 0.17 * u, y - u * s * 1.15, s * (0.05 + u * 0.24), a); } over(g); }
  // One thing under the lamps, and what there is to say about it.
  function keepsake(env, words, { shot }) {
    const { W, H } = env, tall = H > W, m = Math.min(W, H), { prop, fx } = shot, side = shot.n % 2 ? 1 : -1, size = tall ? Math.min(W * 0.94, H * 0.46) : Math.min(H * 0.92, W * 0.48), ox = tall ? W / 2 : W / 2 + side * W * 0.25, oy = tall ? H * 0.29 : H / 2, box = tall ? [W * 0.05, H * 0.55, W * 0.9, H * 0.38] : [side > 0 ? W * 0.035 : W * 0.5, H * 0.1, W * 0.465, H * 0.8], rows = column(words, ...box, tall ? 11 : 9), key = words[words.length - 1], fire = fx === "flame" ? words.find((w) => /lighter/i.test(w.text)) || key : null;
    const bits = Array.from({ length: 34 }, (_, i) => [chance(i, 1), chance(i, 2), chance(i, 3)]);
    return (g, t, age) => {
      let [p, b] = lampsAt(words, t); if (fx === "cold") p *= 1 - 0.85 * inOut(age / 1.4); const on = fire ? clamp((t - fire.start + 0.02) / 0.09) : 0; if (fire) { p *= 0.55 + 0.45 * on; b *= 0.8 - 0.25 * on; }
      room(g, env, p, b); const z = 1 + 0.035 * out(age / 0.7) + age * 0.01, tilt = 0.05 * Math.sin(t * 0.9 + shot.n), come = spring(age, 7.5, 0.3), x = ox + (1 - come) * side * W * (tall ? 0 : 0.42), y = oy + m * 0.022 * Math.sin(t * 1.5) - (tall ? (1 - come) * H * 0.35 : 0), name = fire && on ? "lit" : prop, fade = fx === "fade" ? clamp((t - key.start + 0.1) / 1.1) : 0;
      put(g, name, x, y, size * z * (name === "lit" ? 1.12 : 1), { pink: p * (1 + 0.3 * on), blue: b, turn: tilt + (1 - come) * side * 0.35, yaw: (1 - come) * -side * 0.5 + 0.14 * Math.sin(t * 1.1), pitch: 0.06 * Math.cos(t * 0.8), alpha: 1 - fade * 0.75 });
      if (on) flame(g, x + size * z * 0.2, y - size * z * 0.2, size * 0.3 * on, t);
      if (fx === "smoke") smoke(g, x, y - size * 0.14, size * 0.72, t);
      if (fx === "bars") { over(g); g.fillStyle = BLACK; const step = size / 6.5; for (let i = -5; i <= 5; i++) g.fillRect(ox + (i - 0.2) * step + Math.sin(t * 0.7) * step * 0.4, oy - size * 0.75, step * 0.36, size * 1.5 * out(age / 0.4)); }
      if (fx === "smoke") { over(g, "screen"); for (const [u, v, w] of bits) { const f = (v + t * (0.05 + w * 0.07)) % 1; g.globalAlpha = 0.5 * Math.sin(Math.PI * f); g.fillStyle = w > 0.5 ? HOT : SKY; g.fillRect(u * W + Math.sin(t + u * 9) * m * 0.02, f * H, m * 0.004 * (1 + w), m * 0.004 * (1 + w)); } g.globalAlpha = 1; over(g); }
      // The scent goes first, then the words do.
      for (const it of rows) { const up = fade ? clamp(fade * 1.5 - (it.y / H) * 0.5) : 0; lit(g, it, t, p, b, { y: it.y - up * H * 0.08, alpha: 1 - up * 0.9 }); }
    };
  }

  // One more thing with every word, until there's no floor left.
  function heap(env, words, { shot }) {
    const { W, H } = env, tall = H > W, m = Math.min(W, H), names = ["mug", "tape", "book", "keys", "record", "lighter", "jewels", "pillow", "ruin", "lentils", "ring", "book", "tape", "mug"], n = Math.min(tall ? 10 : 12, Math.max(7, words.length)), sets = gather(words, 11, 0.35), texts = sets.map((s, i) => { const type = setType(s, i % 2 ? FAT : TALL, !(i % 2)); return { type, f: fit(type, W * 0.8, H * (tall ? 0.24 : 0.42), 1.4), x: W / 2, y: H / 2 }; });
    const spots = Array.from({ length: n }, (_, i) => { const a = i * 2.4 + shot.n, r = 0.62 + 0.3 * chance(i, shot.n + 4); return { name: names[(i + shot.n * 4) % names.length], x: W / 2 + Math.cos(a) * W * 0.46 * r, y: H / 2 + Math.sin(a) * H * 0.46 * r, turn: (chance(i, 9) - 0.5) * 0.9, size: m * (tall ? 0.62 : 0.52) * (0.85 + 0.3 * chance(i, 6)), t: (words[i] || words[words.length - 1]).start + (words[i] ? 0 : (i - words.length + 1) * 0.14) }; });
    return (g, t) => {
      const [p, b] = lampsAt(words, t); room(g, env, p, b);
      for (const s of spots) {
        const u = t - s.t; if (u < -0.12) continue; const far = clamp(-u / 0.12), hit = u > 0 ? 0.1 * Math.exp(-u / 0.1) * Math.cos(u * 24) : 0; let dx = 0, dy = 0, spin = 0;
        for (const o of spots) { const v = t - o.t; if (o === s || v <= 0 || v > 1.1 || o.t < s.t) continue; const ex = s.x - o.x, ey = s.y - o.y, d = Math.hypot(ex, ey) + 1, f = (m * 0.05 * Math.exp(-v / 0.2) * Math.sin(v * 15)) / (0.5 + d / m); dx += (ex / d) * f; dy += (ey / d) * f; spin += (ex > 0 ? 1 : -1) * (f / m) * 2; }
        put(g, s.name, s.x + dx, s.y + dy - far * H * 0.3, s.size * (1 + far * 0.6), { turn: s.turn + far * 0.6 + spin, yaw: spin * 3 + far * 0.3, wide: 1 + hit, pink: p * 0.86, blue: b * 0.86, alpha: clamp(1.4 - far) });
      }
      let i = 0; while (i < texts.length - 1 && t >= texts[i + 1].type.start - 0.1) i++; const it = texts[i]; g.save(); g.translate(it.x, it.y); g.strokeStyle = BLACK; draw(g, it.f.cut, it.f.w, it.f.h, t, "punch", { stroke: 46 }); g.restore(); lit(g, it, t, p, b);
    };
  }

  // Two lamps, two shadows, and no idea which one is telling the truth.
  function doubt(env, words, { shot }) {
    const { W, H } = env, tall = H > W, m = Math.min(W, H), pages = paged(words, W * 0.07, H * (tall ? 0.16 : 0.07), W * 0.86, H * (tall ? 0.68 : 0.84), tall ? 9 : 12, tall ? 4 : 2), blue = shot.n % 2;
    return (g, t) => {
      over(g); const s = Math.sin(t * 1.5 + shot.n), f = g.createLinearGradient(0, 0, W, 0); f.addColorStop(0, "#e0207f"); f.addColorStop(0.5 + 0.12 * s, "#8a2ba6"); f.addColorStop(1, "#1f5fd0"); g.fillStyle = f; g.fillRect(-W, -H, W * 3, H * 3); const d = m * 0.05, rows = pages(t);
      for (const [c, k] of [[NAVY, 1 + 0.5 * s], [PINK, -(1 - 0.5 * s)]]) { g.fillStyle = c; for (const it of rows) { g.save(); g.translate(it.x + d * k, it.y + d * 0.5); draw(g, it.f.cut, it.f.w, it.f.h, t, "punch"); g.restore(); } }
      g.fillStyle = blue ? WHITE : BLACK; for (const it of rows) { g.save(); g.translate(it.x, it.y); draw(g, it.f.cut, it.f.w, it.f.h, t, "punch"); g.restore(); }
    };
  }

  // Up against the height chart. The words, that is.
  function lineup(env, words) {
    const { W, H } = env, tall = H > W, m = Math.min(W, H), all = words.flatMap((w) => plain(w).split("-").filter(Boolean).map((s, i, bits) => ({ s: s.toUpperCase(), t: w.start + ((w.end - w.start) * i) / bits.length }))), floor = H * 0.95, high = H * 0.82, calls = [];
    // Called in a few at a time.
    for (const o of all) { const c = calls[calls.length - 1], size = c ? c.reduce((n, q) => n + q.s.length, 0) + o.s.length : 99; if (!c || size > (tall ? 6 : 12) || (/cro+k/i.test(o.s) && !/cro+k/i.test(c[0].s))) calls.push([o]); else c.push(o); }
    calls.forEach((row, k) => { const width = row.map((o) => 0.8 + o.s.length), sum = width.reduce((a, b) => a + b, 0); let x = W * 0.1; row.forEach((o, i) => { const w = (W * 0.88 * width[i]) / sum, grow = /cro+k/i.test(o.s) ? 0.94 : 0.62 + 0.32 * chance(i + k * 7, 5), word = spell(o.s, TALL, w * 0.92, high * grow); o.word = word; o.x = x + w / 2; x += w; }); });
    return (g, t) => {
      over(g); const f = g.createLinearGradient(0, 0, W, H); f.addColorStop(0, HOT); f.addColorStop(0.7, PINK); f.addColorStop(1, "#a8115f"); g.fillStyle = f; g.fillRect(-W, -H, W * 3, H * 3); g.fillStyle = "#7d0b49"; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = `${m * 0.04}px "gothic", sans-serif`;
      for (let i = 0; i <= 12; i++) { const y = floor - (high * i) / 12, big = i % 3 === 0; g.fillRect(0, y, big ? W : W * 0.035, big ? m * 0.005 : m * 0.003); if (big) g.fillText(`${3 + i / 3}'0"`, W * 0.012, y - m * 0.012); }
      let now = 0; while (now < calls.length - 1 && t >= calls[now + 1][0].t - 0.1) now++;
      for (const c of calls[now]) { const u = t - c.t; if (u < -0.1) continue; const p = clamp((u + 0.1) / 0.1), y = floor + (1 - p * p) * high * 0.5, give = (u > 0 ? 0.17 * Math.exp(-u / 0.1) * Math.cos(u * 23) : 0) + 0.012 * Math.sin(t * 2.2 + c.x); g.save(); g.globalAlpha = p; g.translate(c.x, floor); g.rotate(clamp(u / 0.4) * 0.022 * Math.sin(t * 1.7 + c.x * 0.02)); g.translate(-c.x, -floor); for (const [dx, dy, ink] of [[m * 0.028, 0, BLUE], [0, 0, BLACK]]) { g.fillStyle = ink; letter(g, c.word.font, c.s, c.x + dx, y + dy, c.word.sx * (1 + give), c.word.sy * (1 - give)); } g.restore(); }
      g.fillStyle = "#5d0836"; g.fillRect(0, floor, W, H);
    };
  }

  // Proof she was there: a fingerprint, if you don't look too closely.
  let whorl;
  function print(env, words) {
    const { W, H } = env, tall = H > W, m = Math.min(W, H), S = 900, saying = "PROOF OF MY EXISTENCE   ";
    if (!whorl) { whorl = board(S, S); const z = whorl.getContext("2d"), size = 29; z.font = `${size}px "gothic", sans-serif`; z.textAlign = "center"; z.fillStyle = "#ffffff"; let k = 0; for (let r = 34; r < S * 0.47; r += 31) { const rx = r * 0.76, ry = r, wob = 5 * Math.sin(r * 0.05); let a = r * 1.7, end = a + TAU * (r < S * 0.36 ? 0.97 : 0.8); while (a < end) { const s = saying[k++ % saying.length], w = z.measureText(s).width + 1.5, x = S / 2 + Math.cos(a) * rx + wob, y = S / 2 + Math.sin(a) * ry; z.save(); z.translate(x, y); z.rotate(Math.atan2(Math.cos(a) * ry, -Math.sin(a) * rx)); z.fillText(s, 0, 0); z.restore(); a += w / Math.hypot(Math.sin(a) * rx, Math.cos(a) * ry); } } }
    const inks = [HOT, SKY].map((c) => { const q = board(S, S), z = q.getContext("2d"); z.drawImage(whorl, 0, 0); z.globalCompositeOperation = "source-in"; z.fillStyle = c; z.fillRect(0, 0, S, S); return q; }), px = tall ? W / 2 : W * 0.73, py = tall ? H * 0.3 : H / 2, rows = column(words, W * (tall ? 0.05 : 0.035), H * (tall ? 0.6 : 0.1), W * (tall ? 0.9 : 0.5), H * (tall ? 0.34 : 0.8), 11), long = words[words.length - 1].start - words[0].start;
    return (g, t, age) => {
      const [p, b] = lampsAt(words, t); room(g, env, p, b, 0.7); const size = (tall ? Math.min(W * 1.3, H * 0.62) : H * 1.24) * (1 + age * 0.02), r = size * 0.55 * clamp(0.3 + age / Math.max(0.6, long)); g.save(); g.beginPath(); g.arc(px, py, r, 0, TAU); g.clip(); g.translate(px, py); g.rotate(0.25 + age * 0.03); over(g, "screen"); g.globalAlpha = 0.85 * b; g.drawImage(inks[1], -size / 2 + m * 0.012, -size / 2 + m * 0.01, size, size); g.globalAlpha = 0.95 * p; g.drawImage(inks[0], -size / 2, -size / 2, size, size); g.restore(); over(g);
      for (const it of rows) lit(g, it, t, p, b);
    };
  }

  // Lines and lines and lines of them, and one small ring.
  function behind(env, words) {
    const { W, H } = env, tall = H > W, m = Math.min(W, H), n = tall ? 15 : 9, high = H / n, say = "ENEMY LINES  ", rows = column(words, W * 0.06, H * (tall ? 0.3 : 0.2), W * 0.88, H * (tall ? 0.4 : 0.6), 13); pen.font = `${high * 1.02}px "gothic", sans-serif`; const wide = pen.measureText(say).width;
    return (g, t, age) => {
      const [p, b] = lampsAt(words, t); room(g, env, p, b); g.font = `${high * 1.02}px "gothic", sans-serif`; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.save(); g.translate(W / 2, H / 2); const z = 1.25 - 0.2 * out(age / 1.6); g.scale(z, z); g.translate(-W / 2, -H / 2);
      for (let i = -1; i <= n; i++) { const dir = i % 2 ? 1 : -1, off = (((t * m * 0.16 * dir + i * 97) % wide) + wide) % wide; g.fillStyle = i % 2 ? thin(PINK, 0.35 + 0.35 * p) : thin(BLUE, 0.4 + 0.4 * b); for (let x = off - wide * 1.6; x < W * 1.2; x += wide) g.fillText(say, x, (i + 0.93) * high); } g.restore();
      put(g, "ring", W / 2 + Math.sin(t * 0.8) * W * 0.03, H * (tall ? 0.8 : 0.5), m * (tall ? 0.5 : 0.95), { pink: p, blue: b, turn: 0.06 * Math.sin(t) });
      for (const it of rows) { g.save(); g.translate(it.x, it.y); g.strokeStyle = BLACK; draw(g, it.f.cut, it.f.w, it.f.h, t, "punch", { stroke: 54 }); g.restore(); lit(g, it, t, p, b); }
    };
  }

  // Letters along a curve; `at` is the angle of the middle.
  function bend(g, s, cx, cy, r, at, size, wide = 1) { g.font = `${size}px "gothic", sans-serif`; g.textAlign = "center"; g.textBaseline = "alphabetic"; let a = at - (g.measureText(s).width * wide) / r / 2; for (const c of s) { const w = (g.measureText(c).width * wide) / r; a += w / 2; g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + Math.PI / 2); g.scale(wide, 1); g.fillText(c, 0, 0); g.restore(); a += w / 2; } }
  // A rainbow in the only colours available.
  function rainbow(env, words) {
    const { W, H } = env, tall = H > W, sets = gather(words, tall ? 12 : 16, 0.35), n = sets.length, cx = W / 2, cy = H * (tall ? 0.72 : 1.02), R = tall ? W * 0.72 : Math.min(H * 0.99, W * 0.62), r0 = R * 0.34, step = (R - r0) / n, inks = [PINK, "#1a4fb4", HOT, NAVY, "#c0156f", BLUE];
    const bands = sets.map((s, i) => { const text = s.map(plain).join(" ").toUpperCase(), r = R - step * i, mid = r - step * 0.84, size = step * 0.88; pen.font = `${size}px "gothic", sans-serif`; return { text, t: s[0].start, r, mid, size, wide: Math.min(1.35, ((tall ? 1.7 : 2.5) * mid) / pen.measureText(text).width), ink: inks[i % 6] }; });
    return (g, t) => {
      const [p, b] = lampsAt(words, t); room(g, env, p, b);
      bands.forEach((o, i) => { const u = out((t - o.t + 0.12) / 0.3); if (u <= 0) return; g.fillStyle = o.ink; g.beginPath(); g.arc(cx, cy, o.r, Math.PI, Math.PI * (1 + u)); g.arc(cx, cy, o.r - step * 0.97, Math.PI * (1 + u), Math.PI, true); g.fill(); if (t > o.t - 0.02) { g.fillStyle = i % 2 ? WHITE : BLACK; bend(g, o.text, cx, cy, o.mid, -Math.PI / 2 + 0.05 * Math.sin(t * 1.3 - i * 0.8) + (i % 2 ? 1 : -1) * 0.5 * (1 - spring(t - o.t + 0.05, 11, 0.22)), o.size * lerp(1.25, 1, out((t - o.t) / 0.12)), o.wide); } });
      put(g, "book", cx, cy - r0 * (tall ? 0.05 : 0.38), r0 * (tall ? 1.5 : 1.05), { pink: p, blue: b, turn: 0.04 * Math.sin(t) });
    };
  }

  // Her Laura Nyro record. His, actually; that's the whole problem.
  function disc(env, words, { shot }) {
    const { W, H } = env, tall = H > W, R = tall ? W * 0.86 : H * 0.74, cx = tall ? W * 0.5 : W * 0.5, cy = tall ? H * 0.56 : H * 0.78, size = R * 0.27, spin = 0.85; pen.font = `${size}px "gothic", sans-serif`;
    // Words that come too quickly queue up round the edge.
    const set = words.map((w) => { const s = plain(w).toUpperCase(), wide = pen.measureText(s).width / (R * 0.55); return { s, t: w.start, wide }; });
    let a = 0; for (const o of set) { o.a = a + o.wide / 2; a += o.wide + 0.17; } const sweep = a;
    return (g, t, age) => {
      const [p, b] = lampsAt(words, t); room(g, env, p, b); g.save(); g.translate(cx, cy); const f = g.createConicGradient(-2.6 + 0.12 * Math.sin(t), 0, 0); [[0, BLACK], [0.06, blend(BLACK, PINK, 0.75 * p)], [0.13, INK], [0.36, BLACK], [0.45, blend(BLACK, BLUE, 0.85 * b)], [0.53, INK], [0.6, blend(BLACK, PINK, 0.4 * p)], [0.68, BLACK], [0.9, blend(BLACK, BLUE, 0.4 * b)], [1, BLACK]].forEach(([k, c]) => f.addColorStop(k, c)); g.fillStyle = f; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
      g.strokeStyle = "rgba(0,0,0,.4)"; g.lineWidth = R * 0.0035; g.beginPath(); for (let r = R * 0.36; r < R * 0.985; r += R * 0.0125) { g.moveTo(r, 0); g.arc(0, 0, r, 0, TAU); } g.stroke(); g.strokeStyle = thin(HOT, 0.6); g.lineWidth = R * 0.005; g.beginPath(); g.arc(0, 0, R * 0.997, 0, TAU); g.stroke();
      const turn = t * spin; g.fillStyle = PINK; g.beginPath(); g.arc(0, 0, R * 0.33, 0, TAU); g.fill(); g.fillStyle = BLACK; for (let k = 0; k < 3; k++) bend(g, "SIDE A", 0, 0, R * 0.22, turn + (k * TAU) / 3, R * 0.085, 1.1); g.beginPath(); g.arc(0, 0, R * 0.03, 0, TAU); g.fill();
      const lead = -Math.PI / 2 - sweep * 0.5 + (age - 1.1) * 0.22; for (const o of set) { const u = t - o.t; if (u < -0.08) continue; const k = clamp((u + 0.08) / 0.09); g.globalAlpha = k; for (const [d, c] of [[0.02, PINK], [-0.02, BLUE], [0, WHITE]]) { g.fillStyle = c; bend(g, o.s, d * R * 0.6, Math.abs(d) * R * 0.4, R * (0.55 + 0.25 * (1 - k)), lead + o.a, size, 1); } } g.globalAlpha = 1; g.restore();
    };
  }

  // Half a box of lentils, poured into the shape of a sentence.
  let bead;
  function pour(env, words) {
    const { W, H } = env, tall = H > W, m = Math.min(W, H), wave = 5 / W, gap = Math.max(5.5, m * 0.0145), rows = column(words, W * 0.04, H * (tall ? 0.16 : 0.06), W * 0.92, H * (tall ? 0.68 : 0.88), tall ? 8 : 12, { face: () => "any125", max: 1.8 }), c = board(Math.ceil(W / 2), Math.ceil(H / 2)), z = c.getContext("2d", { willReadFrequently: true }), dots = [];
    if (!bead) { bead = board(40, 34); const q = bead.getContext("2d"), f = q.createLinearGradient(0, 0, 40, 26); f.addColorStop(0, "#ffb0d8"); f.addColorStop(0.35, PINK); f.addColorStop(0.62, ROSE); f.addColorStop(0.82, BLUE); f.addColorStop(1, SKY); q.fillStyle = f; q.beginPath(); q.ellipse(20, 17, 19, 15, 0, 0, TAU); q.fill(); }
    rows.forEach((it, j) => { z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, c.width, c.height); z.scale(0.5, 0.5); z.translate(it.x, it.y); z.fillStyle = "#fff"; draw(z, it.f.cut, it.f.w, it.f.h, 1e9); const d = z.getImageData(0, 0, c.width, c.height).data, marks = it.f.cut.parts.map((q) => [it.x + (q.x + it.f.cut.l - it.f.cut.w / 2) * (it.f.w / it.f.cut.w), q.t]); let k = 0; for (let y = it.y - it.h * 0.6; y < it.y + it.h * 0.6; y += gap * 0.86, k++) for (let x = (k % 2) * gap * 0.5; x < W; x += gap) { const px = Math.floor(x / 2), py = Math.floor(y / 2); if (py < 0 || py >= c.height || d[(py * c.width + px) * 4 + 3] < 140) continue; let at = it.type.start; for (const [mx, mt] of marks) if (x >= mx - gap) at = Math.max(at, mt); const r = chance(x, y); dots.push([x + (r - 0.5) * gap * 0.3, y + (chance(y, x) - 0.5) * gap * 0.3, at - 0.03 + (1 - (y - it.y + it.h / 2) / it.h) * 0.09 + r * 0.05, (r - 0.5) * 1.6]); } });
    return (g, t) => { const [p, b] = lampsAt(words, t); room(g, env, p, b); const s = gap * 1.16; for (const [x, y, at, turn] of dots) { const u = (t - at + 0.13) / 0.13; if (u <= 0) continue; const far = u < 1 ? 1 - u * u : 0; if (far) g.drawImage(bead, x - s / 2, y - far * H * 0.5 - s * 0.42, s, s * (0.85 + far)); else { const v = (t - at) * 2.2, land = v < 2 ? Math.abs(Math.sin(v * 3)) * Math.exp(-v * 2.2) * gap * 2.4 : 0, hop = Math.max(0, kick) * gap * (0.6 + turn); g.drawImage(bead, x - s / 2 + Math.cos(t * 1.6 - y * wave) * gap * 0.25, y - s * 0.42 - land - hop + Math.sin(x * wave * 2 - t * 2.6) * gap * 0.55, s, s * 0.85); } } };
  }

  // A light on for every one of them.
  function rooms(env, words, { shot }) {
    const { W, H } = env, tall = H > W, sets = gather(words, tall ? 9 : 16, 0.5), extra = shot.n ? 2 : 1, floors = sets.length + extra * 2, high = H / (floors - 0.6), pad = high * 0.12, lanes = []; let order = 0;
    for (let i = 0; i < floors; i++) { const s = sets[i - extra], y = (i - 0.3) * high; let x = pad; if (s) { const type = s.map((w) => setType([{ ...w, tuck: false }], TALL, true)), wide = type.map((q) => Math.max(0.5, q.cuts[0].w / q.cuts[0].h) + 0.35), all = wide.reduce((a, b) => a + b, 0); type.forEach((q, k) => { const w = ((W - pad) * wide[k]) / all - pad; lanes.push({ x, y, w, type: q, t: q.start, f: fit(q, w * 0.88, (high - pad) * 0.8, 1.7), ink: [PINK, WHITE, BLUE, HOT][order++ % 4] }); x += w + pad; }); } else { const n = tall ? 5 : 10; for (let k = 0; k < n; k++) { const w = (W - pad) / n - pad; lanes.push({ x, y, w, t: chance(i * 9 + k, shot.n + 2) < 0.5 ? words[Math.floor(chance(k, i + 3) * words.length)].start : Infinity, ink: chance(k, i) < 0.5 ? PINK : BLUE }); x += w + pad; } } }
    return (g, t, age) => {
      over(g); g.fillStyle = "#0b0512"; g.fillRect(-W, -H, W * 3, H * 3); g.translate(W / 2, H / 2); const z = 1.12 - 0.1 * out(age / 2.4); g.scale(z, z); g.translate(-W / 2, -H / 2);
      for (const l of lanes) { const u = t - l.t, h = high - pad; g.fillStyle = "#1b0c26"; g.fillRect(l.x, l.y, l.w, h); if (u > -0.03) { const on = clamp((u + 0.03) / 0.05), f = g.createLinearGradient(0, l.y, 0, l.y + h); f.addColorStop(0, blend(l.ink, WHITE, 0.25)); f.addColorStop(1, blend(l.ink, BLACK, 0.18)); g.globalAlpha = on; g.fillStyle = f; g.fillRect(l.x, l.y, l.w, h); g.globalAlpha = 1; if (l.type) { g.save(); g.translate(l.x + l.w / 2, l.y + h / 2); g.fillStyle = l.ink === BLUE ? WHITE : BLACK; draw(g, l.f.cut, l.f.w, l.f.h, t, "punch", { landed: true }); g.restore(); } } if (!l.type) { g.fillStyle = "#0b0512"; g.fillRect(l.x + l.w / 2 - pad * 0.09, l.y, pad * 0.18, h); g.fillRect(l.x, l.y + h * 0.42, l.w, pad * 0.18); } }
    };
  }

  // Everything goes in the box.
  function pack(env, words) {
    const { W, H } = env, tall = H > W, m = Math.min(W, H), box = m * (tall ? 0.84 : 0.6), bx = W / 2, by = H * (tall ? 0.76 : 0.73), n = 11, names = ["mug", "record", "tape", "book", "ring", "jewels", "lighter", "keys", "pillow", "ruin", "lentils"], from = words[0].start - 0.1, long = words[words.length - 1].end - from + 0.4, page = paged(words, W * 0.05, H * (tall ? 0.08 : 0.04), W * 0.9, H * (tall ? 0.36 : 0.42), 10, tall ? 2 : 1);
    return (g, t) => {
      const [p, b] = lampsAt(words, t); room(g, env, p, b); let bump = 0; const flying = [];
      for (let i = 0; i < n; i++) { const u = (t - from - (i / n) * (long - 0.5)) / 0.5; if (u >= 1) bump = Math.max(bump, Math.exp(-(u - 1) * 5)); else if (u > 0) flying.push([i, u]); }
      put(g, "carton", bx, by + m * 0.02 * bump, box, { pink: p, blue: b, wide: 1 + 0.07 * bump, turn: 0.03 * Math.sin(t * 9) * bump, loose: 0.6 });
      for (const [i, u] of flying) { const side = i % 2 ? 1 : -1, x = lerp(bx + side * W * 0.62, bx, u), y = lerp(H * (0.3 + 0.4 * chance(i, 2)), by - box * 0.2, u) - Math.sin(Math.PI * u) * H * 0.3; put(g, names[i], x, y, m * lerp(0.5, 0.14, u * u), { turn: side * (1 - u) * 2.2, yaw: side * (0.5 - u) * 0.8, pink: 1, blue: 1, alpha: clamp((1 - u) * 6) }); }
      for (const it of page(t)) lit(g, it, t, p, b);
    };
  }

  // Before and after: the shelf by torchlight, full and then not.
  function night(env, words, { shot, until }) {
    const { W, H } = env, tall = H > W, S = shelfAt(env), names = RACK[0], m = Math.min(W, H), title = column(window.Lyrics.splitWords(shot.label).map((w) => ({ ...w, start: 0, end: 0.1 })), W * 0.05, H * (tall ? 0.6 : 0.58), W * 0.9, H * (tall ? 0.32 : 0.38), tall ? 13 : 30), long = until - shot.from;
    return (g, t, age) => {
      tick(t, 0); over(g); g.fillStyle = BLACK; g.fillRect(-W, -H, W * 3, H * 3); const off = shot.empty && age > long - 1.1, u = age / Math.max(1, long); if (off) return;
      const x = W * (0.5 + 0.44 * Math.sin(u * 7.5 - 1.7)), y = H * (0.5 + 0.24 * Math.sin(u * 12 - 1)), r = m * 0.44, all = (dim) => { boards(g, env, S, dim ? 0.12 : 0.2, 0.12); S.at.forEach((_, i) => { const [a, b] = stand(names[i], S, i); if (shot.empty) ghost(g, names[i], a, b, S.size, dim ? "#1d0512" : ROSE, dim ? 1 : 0.9); else if (dim) put(g, names[i], a, b, S.size, { pink: 0.1, blue: 0.26 }); else { ghost(g, names[i], a + m * 0.02, b + m * 0.015, S.size, "#6d0a40", 0.8); put(g, names[i], a, b, S.size, { pink: 1, blue: 0.5 }); } }); g.fillStyle = dim ? "#2a0619" : BLACK; for (const it of title) { g.save(); g.translate(it.x, it.y); draw(g, it.f.cut, it.f.w, it.f.h, 1e9); g.restore(); } };
      all(true); g.save(); g.globalAlpha = clamp(age / 0.2); beam(g, x, y, r, () => all(false)); g.restore();
    };
  }

  /* ---------- Who does what, when ---------- */
  const PLOT = [
    [/cares or not|knows or not|miss them/, "doubt"], [/lot of stuff|everything|forget about/, "heap"], [/getting back/, "keepsake", "keys"], [/pillow/, "keepsake", "pillow", "fade"],
    [/cigarettes|monument/, "keepsake", "ruin", "smoke"], [/lighter/, "keepsake", "lighter", "flame"], [/your book/, "keepsake", "book"], [/find me/, "torch"], [/where to look/, "torch", "lighter"], [/crook/, "lineup"],
    [/jewelry/, "keepsake", "jewels"], [/my rings/, "keepsake", "ring"], [/compliments/, "rob"], [/proof/, "print"], [/soldier/, "keepsake", "ring", "bars"], [/enemy/, "behind"], [/rainbow/, "rainbow"], [/record/, "disc"], [/threw away/, "haul", "record"],
    [/lentils/, "pour"], [/cooked/, "keepsake", "lentils"], [/didn't use|didnt use/, "keepsake", "mug", "cold"], [/dedicate/, "keepsake", "tape"], [/left behind|domiciles/, "rooms"], [/in a hurry/, "haul", "keys"], [/taking it all/, "pack"],
  ], WAYS = { rob: [POSTER, NIGHT, COLD], ours: [NIGHT, POSTER, COLD, POSTER] }, ROUND = ["rob", "ours", "shelf", "torch", "rob", "ours", "haul", "ours"], ROUND2 = ["rob", "ours", "haul", "ours", "shelf", "torch", "rob", "ours"];
  function script({ lines, duration }) {
    if (globalThis.document) THINGS.forEach(get);
    const shots = [], count = {}, nth = (k) => (count[k] = (count[k] ?? -1) + 1), LABEL = "Taking What's Not Yours";
    const add = (s) => { const prev = shots[shots.length - 1]; if (prev && s.from <= prev.from) s.from = prev.from + 0.05; s.wipe = "cut"; s.thing = s.prop || ""; s.way ??= NIGHT; shots.push(s); };
    const whole = []; lines.forEach((l, i) => { const prev = whole[whole.length - 1], key = l.line ?? i; if (!l.words.length) return; const words = l.words.map((w) => ({ ...w, act: undefined, text: w.text.replace(/^[("“]+|[,.;:)"”]+$/g, "") || w.text })); if (prev && prev.key === key) { prev.words[prev.words.length - 1].space = true; prev.words.push(...words); prev.end = l.end; } else whole.push({ key, words, end: l.end, label: l.label }); });
    whole.forEach((l) => { const text = l.words.map((w) => w.text).join(" ").toLowerCase().replace(/[’`]/g, "'"); l.text = text; l.steal = /tak(?:in|ing)'? what's? not yours|takin.? whats not yours/.test(text); });
    let round = -1, k = 0; whole.forEach((l, i) => { if (l.steal) { if (!i || !whole[i - 1].steal) { round++; k = 0; } l.round = round; l.k = k++; } }); const rounds = round + 1;
    whole.forEach((l, i) => {
      const next = whole[i + 1], start = l.words[0].start, from = Math.max(0, start - 0.2), until = next ? next.words[0].start - 0.2 : duration, base = { label: l.label, words: l.words, from, until };
      if (!i && start > 3) add({ from: 0, until: start - 0.2, scene: "night", words: [], label: LABEL, n: 0 });
      if (l.steal) {
        // By the last chorus there's not much left to take, letters included.
        const last = rounds > 1 && l.round === rounds - 1, scene = (l.round % 2 ? ROUND2 : ROUND)[l.k % 8], n = nth(scene), ways = WAYS[scene]; add({ ...base, scene, n, loss: last ? clamp((l.k + 1) / 8) * 0.85 : 0, way: ways ? ways[n % ways.length] : NIGHT });
      } else { const [, scene, prop, fx] = PLOT.find(([re]) => re.test(l.text)) || [0, "doubt"], n = nth(scene); add({ ...base, scene, prop, fx, n, way: scene === "rob" ? COLD : NIGHT }); }
      if (!next && duration - l.end > 2) add({ from: l.end + 0.35, until: duration, scene: "night", words: [], label: LABEL, n: 1, empty: true });
      else if (next && next.words[0].start - l.end > 6) add({ from: l.end + 0.8, until: next.words[0].start - 0.2, scene: "night", words: [], label: LABEL, n: 2 });
    });
    return shots;
  }

  return {
    id: "taking", name: "Taking What's Not Yours",
    glide: true, life: 1,
    match: (title, artists) => /^taking what['’]?s not yours\b/i.test(title) && artists.some((a) => /^tv girl$/i.test(a)),
    casts: [{ loud: [TALL], voice: FAT, odd: TALL }], hits: ["punch"], knock: 0, shout: 0, gusto: 0, grit: 0.35, ways: [NIGHT, POSTER, COLD], wipes: ["cut"], odds: {}, titles: ["rob"],
    photos: [], inks: INKS, scenes: { rob, ours, shelf, torch, haul, keepsake, heap, doubt, lineup, print, behind, rainbow, disc, pour, rooms, pack, night }, script,
  };
});
