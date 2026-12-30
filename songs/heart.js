// "No Other Heart" by Mac DeMarco, told with three foil balloons: his heart is red, hers is blue, and hers is
// tied to a gold one. They sag when she's low, get pumped up when he makes his pitch, and by the end his is the
// one left on the floor. The words that matter are balloons too. Nothing is a photo: they're 3D models, see
// balloons/README.md. The colours are from the "Another One" cover.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp, out, inOut, TAU, dice, setType, fit, joltAt } = kit;

  // Measured from the cover.
  const SKY = "#b9cbcc", HAZE = "#c7c6b2", LAKE = "#758d8d", DEEP = "#384447", BRICK = "#984b34", GOLD = "#e1ae47", INK = "#141314", PALE = "#f4f1e4";
  const HIS = "red", HERS = "blue", ANOTHER = "gold", CROWDS = [["pewter", "steel", "sand"], ["soot", "ash", "lead"]];
  const [CREAM, BLUE, SUN, RED, NIGHT] = [0, 1, 2, 3, 4];
  const paperInk = (ground, hero, a, b) => ({ ground, hero, a, b, mode: "source-over" });
  const INKS = [paperInk(HAZE, INK, BRICK, LAKE), paperInk(SKY, INK, BRICK, HAZE), paperInk(GOLD, INK, BRICK, HAZE), paperInk(BRICK, PALE, INK, GOLD), paperInk(DEEP, PALE, INK, GOLD)];
  const wide = (env) => env.W > env.H * 0.95;
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(lerp(v, q[i], clamp(k)))).join(",")})`; };
  const small = (env) => Math.min(env.W, env.H);

  /* ---------- Letters ---------- */

  const EM = 200, ROUND = "shrikhand", HAND = "brush";
  let ruler = null;
  const pen = () => (ruler = ruler || canvas(1, 1).getContext("2d"));
  const row = (words, face, x, y, w, h, give = 1.2) => { const type = setType(words, face, false), r = { type, words, x, y }; r.f = fit(type, w, h, give); return letter(r); };
  function letter(r) {
    const c = r.f.cut, q = pen(); q.font = c.font; r.glyphs = [];
    c.parts.forEach((p, n) => { const set = [...p.s]; let run = ""; set.forEach((s) => { const x = q.measureText(run).width; run += s; const w = q.measureText(s).width; r.glyphs.push({ s, x: p.x + x, w, cx: p.x + x + w / 2, mid: p.mid, t: p.t, n }); }); });
    return r;
  }
  // The same words cut into the number of rows that fills the box best. `hand` words are written small, by hand.
  function lay(words, box, { most = 3, face = ROUND, gap = 0.9, tallest = 0.62 } = {}) {
    if (box.h > box.w) tallest = Math.min(tallest, 0.42); // on a phone, short words would tower over the ones that matter
    let best = null;
    for (let n = 1; n <= Math.min(most, words.length); n++) {
      const size = words.reduce((a, w) => a + w.text.length + 1, 0) / n, sets = [[]]; let have = 0;
      words.forEach((w, i) => { if (sets.length < n && sets[sets.length - 1].length && (have + w.text.length / 2 > size * sets.length || words.length - i <= n - sets.length)) sets.push([]); sets[sets.length - 1].push(w); have += w.text.length + 1; });
      const types = sets.map((s) => setType(s, face, false)), grown = sets.map((s) => (s.some((w) => w.run) ? 2.1 : 1)), high = types.map((ty, i) => { const c = ty.cut(4); return Math.min(((box.w * c.h) / c.w) * grown[i], box.h * tallest); }), sum = high.reduce((a, b) => a + b, 0), k = Math.min(1, box.h / sum);
      let y = box.y + (box.h - sum * k) * (box.foot ?? 0.5), area = 0;
      const rows = sets.map((s, i) => { const h = high[i] * k, r = row(s, face, 0, y + h / 2, box.w, h * gap, 1.2 * grown[i]); // a drawn-out word grows tall, or its length would make it tiny
        r.x = box.x + (box.left ? r.f.w / 2 : box.w / 2); y += h; area += r.f.w * r.f.h; return r; });
      if (!best || area > best.area) best = { rows, area };
    }
    return best.rows;
  }
  // Every letter on its own. Whole words land together; `move(i, l, since)` then says where each letter has got to: [dx, dy in ems, turn, size, opacity].
  function spell(g, r, t, move, { stroke = 0 } = {}) {
    flush(g);
    const c = r.f.cut, up = c.a * 0.45;
    g.save(); g.translate(r.x, r.y); g.scale(r.f.w / c.w, r.f.h / c.h); g.translate(c.l - c.w / 2, c.a - c.h / 2); g.font = c.font; g.textBaseline = "alphabetic"; g.textAlign = "left"; g.lineJoin = "round"; g.lineWidth = stroke;
    r.glyphs.forEach((l, i) => {
      const since = t - l.t; if (since <= -0.1) return;
      const far = since < 0 ? 1 - (1 + since / 0.1) ** 2.2 : 0, give = since >= 0 && since < 0.4 ? 0.2 * Math.exp(-since / 0.08) * Math.cos(since * 28) : 0, z = 1 + 1.3 * far, [dx, dy, turn, s, a] = (move && move(i, l, Math.max(0, since))) || [0, 0, 0, 1, 1];
      if (a <= 0.01) return;
      g.save(); g.globalAlpha *= a; g.translate(l.mid + (l.cx - l.mid) * z * (1 + give) + dx * EM, -up + dy * EM); g.rotate(turn); g.scale(z * (1 + give) * s, z * (1 - give) * s);
      if (stroke) g.strokeText(l.s, -l.w / 2, up); else g.fillText(l.s, -l.w / 2, up);
      g.restore();
    });
    g.restore();
  }
  // Like a tape that's been played too often: everything leans in and out of tune.
  const warble = (t, much = 1) => (i, l, since) => { const k = much * clamp(since / 0.5); return [0.014 * k * Math.sin(t * 2.6 + i * 0.5), 0.078 * k * Math.sin(t * 2.6 + l.cx / 170), 0.07 * k * Math.cos(t * 2.6 + l.cx / 170), 1, 1]; };
  function ink(g, env, r, t, colour, shade, move = warble(t)) {
    const d = Math.min(r.f.h * 0.05, Math.min(env.W, env.H) * 0.016) * (1 + 1.6 * joltAt(r.words, t));
    if (shade) { g.save(); g.translate(d, d * 0.8); g.fillStyle = shade; spell(g, r, t, move); g.restore(); }
    g.fillStyle = colour; spell(g, r, t, move);
  }
  const isHeart = (w) => /^heart/i.test(w.text);

  /* ---------- Balloons ---------- */

  // The models in `balloons/foil.bin` are sheets of foil, pumped up (see balloons/README.md). They're drawn live: silver
  // that reflects a photographer's studio, dyed. Dark to light:
  const DYES = {
    red: ["#240408", "#640b12", "#b51e1c", "#e8432f", "#ff9a7e", "#fff4ec"],
    gold: ["#3a1c06", "#7c4710", "#cf8d22", "#f5c149", "#ffe08a", "#fffcec"],
    blue: ["#0e1c2c", "#274a64", "#5b93b0", "#97c8dc", "#c9e4ee", "#fafeff"],
    pewter: ["#1d1d1c", "#4a4a47", "#8b8a83", "#b9b7ad", "#deddd5", "#ffffff"], steel: ["#1b1e20", "#464b4e", "#83898b", "#adb3b3", "#d6dada", "#ffffff"], sand: ["#26211a", "#5c5242", "#a1937a", "#cbbfa4", "#e9e0cb", "#fffdf6"],
    soot: ["#100e0d", "#2f2b28", "#5c554f", "#857c74", "#b9b0a7", "#f3eee9"], ash: ["#141210", "#38332c", "#6a6153", "#938977", "#c4bbaa", "#f6f2ea"], lead: ["#0f1011", "#2c2e30", "#565a5d", "#7f8487", "#b4b9bb", "#f0f3f4"],
  };
  const FULL = "*", FEW = "+", NECK = 0.565; // the heart, the heart with fewer corners, and how far below its middle the string is tied, in widths of a heart
  const AIRS = [1, 0.74, 0.42, 0.1]; // how much air is in each of the heart's poses

  // One corner: between two poses, blown up, set wobbling, bent, turned, and put where it belongs on the screen.
  const VERT = `attribute vec3 p0, p1; attribute vec4 n0, n1; uniform vec3 lo, span, mid, turn, wob; uniform vec4 at, bend; uniform vec2 view, size; uniform float more, thick; varying vec3 N, P, O; varying float A;
    vec2 spin(vec2 a, float k) { float c = cos(k), s = sin(k); return vec2(a.x * c - a.y * s, a.x * s + a.y * c); }
    void main() {
      vec3 q = lo + span * mix(p0, p1, more) - mid, m = normalize(mix(n0.xyz, n1.xyz, more)); A = mix(n0.w, n1.w, more) * .5 + .5; O = q;
      q.z *= thick; m = normalize(vec3(m.xy, m.z / max(.05, thick)));
      float w = q.y * 7. + abs(q.x) * 5. - wob.y; q += m * wob.x * sin(w); m = normalize(m - wob.x * cos(w) * vec3(sign(q.x) * 5., 7., 0.));
      float h = q.y - bend.w, a = bend.x * h * h, b = bend.y * h * h; q.xy = spin(q.xy - vec2(0., bend.w), a) + vec2(0., bend.w); m.xy = spin(m.xy, a); q.yz = spin(q.yz - vec2(bend.w, 0.), b) + vec2(bend.w, 0.); m.yz = spin(m.yz, b);
      q.x += bend.z * max(0., .24 - h) * smoothstep(-.02, .2, .24 - h);
      q.xy *= size; m = normalize(vec3(m.xy / size, m.z));
      q.xz = spin(q.xz, turn.x); m.xz = spin(m.xz, turn.x); q.yz = spin(q.yz, turn.y); m.yz = spin(m.yz, turn.y); q.xy = spin(q.xy, turn.z); m.xy = spin(m.xy, turn.z);
      N = m; P = q; vec2 s = at.xy + q.xy * vec2(at.z, -at.z) * (1. + q.z * wob.z); gl_Position = vec4(s.x / view.x * 2. - 1., 1. - s.y / view.y * 2., clamp(-q.z * .5, -1., 1.), 1.); }`;
  // What foil shows is the room it's in: a big window, a tall strip, one lamp above and one below. Then the dye.
  const FRAG = `precision highp float; varying vec3 N, P, O; varying float A; uniform vec3 dye[6]; uniform vec2 tone;
    float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
    float puff(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
    float lamp(vec3 o, vec3 d, vec3 c, vec2 h, float s) { vec3 f = normalize(-c), r = normalize(cross(vec3(0., 1., 0.), f)), u = cross(f, r); float k = dot(d, f); if (k > -.02) return 0.; vec3 q = o + d * (dot(c - o, f) / k) - c; vec2 e = abs(vec2(dot(q, r), dot(q, u))) - h; return (1. - smoothstep(-s, s, e.x)) * (1. - smoothstep(-s, s, e.y)); }
    float room(float y) { y = y * .5 + .5; return y < .25 ? mix(.42, .5, y * 4.) : y < .45 ? mix(.5, .26, (y - .25) * 5.) : y < .54 ? mix(.26, .62, (y - .45) / .09) : y < .75 ? mix(.62, 1., (y - .54) / .21) : 1.; }
    void main() {
      vec3 n = normalize(N + tone.y * (vec3(puff(O * 34.), puff(O * 34. + 7.), puff(O * 34. + 13.)) - .5)), v = normalize(vec3(-P.xy * .22, 1.)), d = reflect(-v, n), o = P * 2.;
      float l = room(d.y) + 15. * lamp(o, d, vec3(-3.6, 3.6, 4.2), vec2(1.3), .28) + 14. * lamp(o, d, vec3(4.6, .6, 2.2), vec2(.35, 2.3), .22) + 8. * lamp(o, d, vec3(.4, 5.4, .6), vec2(2.5, .55), .3) + 4.5 * lamp(o, d, vec3(-1.5, -5., 2.6), vec2(1.8, .3), .3);
      l *= .82 * mix(.22, 1., A * A) * tone.x; float e = clamp(log(1. + l * 4.) / 3.0445, 0., 1.);
      vec3 c = mix(dye[0], dye[1], clamp(e / .19, 0., 1.)); c = mix(c, dye[2], clamp((e - .19) / .19, 0., 1.)); c = mix(c, dye[3], clamp((e - .38) / .17, 0., 1.)); c = mix(c, dye[4], clamp((e - .55) / .21, 0., 1.)); c = mix(c, dye[5], clamp((e - .76) / .24, 0., 1.)); gl_FragColor = vec4(c, 1.); }`;
  const DARK = `precision mediump float; varying float A; uniform float dark; void main() { gl_FragColor = vec4(dark); }`;
  const FLAT = `attribute vec2 p; varying vec2 u; void main() { u = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
  const BLUR = `precision mediump float; varying vec2 u; uniform sampler2D tex; uniform vec2 by; void main() { vec4 c = texture2D(tex, u) * .2; c += (texture2D(tex, u + by) + texture2D(tex, u - by)) * .17 + (texture2D(tex, u + by * 2.) + texture2D(tex, u - by * 2.)) * .12 + (texture2D(tex, u + by * 3.) + texture2D(tex, u - by * 3.)) * .07 + (texture2D(tex, u + by * 4.) + texture2D(tex, u - by * 4.)) * .04; gl_FragColor = c; }`;
  const LAY = `precision mediump float; varying vec2 u; uniform sampler2D tex; void main() { float a = texture2D(tex, u).r; gl_FragColor = vec4(vec3(.11, .086, .078) * a, a); }`;

  let models = null, wanted = null, G = null, broken = false;
  function fetchFoil() {
    if (typeof fetch === "undefined" || typeof DecompressionStream === "undefined") return null;
    return (wanted ||= fetch("balloons/foil.bin").then((r) => (r.ok ? new Response(r.body.pipeThrough(new DecompressionStream("deflate"))).arrayBuffer() : Promise.reject(new Error(r.status)))).then((b) => { models = read(b); }).catch((e) => { wanted = null; if (typeof console !== "undefined") console.warn("The balloons didn't arrive:", e.message); }));
  }
  // Numbers are stored as steps from the one before, low bytes first, then high bytes: it squeezes better.
  function read(buf) {
    const v = new DataView(buf), b = new Uint8Array(buf), out = new Map(); let at = 2;
    const steps = (n) => { const o = new Uint16Array(n); let s = 0; for (let i = 0; i < n; i++) o[i] = s = (s + b[at + i] + (b[at + n + i] << 8)) & 0xffff; at += n * 2; return o; }, plain = (n) => { const o = new Uint16Array(n); for (let i = 0; i < n; i++) o[i] = b[at + i] + (b[at + n + i] << 8); at += n * 2; return o; };
    for (let k = v.getUint16(0, true); k > 0; k--) {
      const name = String.fromCharCode(v.getUint16(at, true)), n = v.getUint16(at + 2, true), t = v.getUint16(at + 4, true), poses = b[at + 6], f = [0, 1, 2, 3, 4, 5, 6].map((i) => v.getFloat32(at + 8 + i * 4, true)); at += 36;
      const lo = f.slice(1, 4), span = f.slice(4).map((x, i) => x - lo[i]), P = []; for (let i = 0; i < poses; i++) { const xyz = [steps(n), steps(n), steps(n)]; P.push({ xyz, shade: b.subarray(at, at + n) }); at += n; }
      const a = steps(t), p = plain(t), q = plain(t), I = new Uint16Array(t * 3); for (let i = 0; i < t; i++) { I[i * 3] = a[i]; I[i * 3 + 1] = a[i] + p[i]; I[i * 3 + 2] = a[i] + q[i]; }
      out.set(name, { n, lo, span, P, I, adv: f[0] });
    }
    return out;
  }
  function program(gl, vs, fs) {
    const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    ["p0", "p1", "n0", "n1"].forEach((n, i) => gl.bindAttribLocation(p, i, n)); if (vs === FLAT) gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const name = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[name] = gl.getUniformLocation(p, name); } return { p, u };
  }
  function card() {
    if (G || broken) return G;
    const c = canvas(4, 4), gl = c.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, failIfMajorPerformanceCaveat: true }); if (!gl) { broken = true; return null; }
    c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); G = null; broken = true; }); c.addEventListener("webglcontextrestored", () => { broken = false; G = null; });
    try { G = { c, gl, foil: program(gl, VERT, FRAG), dark: program(gl, VERT, DARK), blur: program(gl, FLAT, BLUR), lay: program(gl, FLAT, LAY), quad: gl.createBuffer(), sets: new Map(), dyes: new Map(), pads: [] }; } catch (e) { console.warn("No live balloons:", e.message); broken = true; return null; }
    gl.bindBuffer(gl.ARRAY_BUFFER, G.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); return G;
  }
  // A model on the card: corners, which way each one faces, and how sheltered it is.
  function loaded(name) {
    const { gl, sets } = G; if (sets.has(name)) return sets.get(name);
    const m = models.get(name), { n, lo, span, P, I } = m, V = new Uint16Array(n * 4 * P.length), D = new Int8Array(n * 4 * P.length), N = new Float32Array(n * 3);
    P.forEach(({ xyz: [x, y, z], shade }, k) => {
      const o = k * n * 4, [sx, sy, sz] = span; N.fill(0);
      for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], ax = (x[b] - x[a]) * sx, ay = (y[b] - y[a]) * sy, az = (z[b] - z[a]) * sz, bx = (x[c] - x[a]) * sx, by = (y[c] - y[a]) * sy, bz = (z[c] - z[a]) * sz, nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; for (const j of [a, b, c]) { N[j * 3] += nx; N[j * 3 + 1] += ny; N[j * 3 + 2] += nz; } }
      for (let i = 0; i < n; i++) { const l = 127 / (Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1), j = o + i * 4; V[j] = x[i]; V[j + 1] = y[i]; V[j + 2] = z[i]; D[j] = N[i * 3] * l; D[j + 1] = N[i * 3 + 1] * l; D[j + 2] = N[i * 3 + 2] * l; D[j + 3] = Math.round((shade[i] / 255) * 254 - 127); }
    });
    const s = { n, many: I.length, lo, span, mid: name === FULL || name === FEW ? [0, 0, 0] : lo.map((v, i) => v + span[i] / 2), last: P.length - 1, v: gl.createBuffer(), d: gl.createBuffer(), i: gl.createBuffer() };
    gl.bindBuffer(gl.ARRAY_BUFFER, s.v); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, s.d); gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, s.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
    sets.set(name, s); return s;
  }
  // Getting a letter ready takes a moment, so it's done ahead of time, one at a time.
  const idle = (go) => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 150 }) : setTimeout(go, 30));
  function warm() { const go = fetchFoil(); if (go) go.then(() => { if (!models) return; const left = [...models.keys()]; const next = () => { const n = left.shift(); if (!n || !card() || G.gl.isContextLost()) return; loaded(n); idle(next); }; idle(next); }); }
  const blurry = (gl, w, h) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };

  // Balloons wait here until something else is about to be drawn over them, and then go up together.
  let waiting = [], now = 0, kick = 0, ring = 0;
  let budget = 1.8e6, last = 0, slow = 0; // if the frames come too slowly for a while, it draws fewer pixels
  const sharp = () => Boolean(kit.screen.film && kit.screen.film.sharp), pixels = () => (sharp() ? 2.1e6 : budget); // but not in a clip, which can take as long as it likes
  function pace() { const n = performance.now(), d = n - last; last = n; if (d > 150 || d < 4 || sharp()) return; slow = clamp(slow + (d > 26 ? 1 : -1.5), 0, 60); if (slow >= 60 && budget > 5e5) { budget *= 0.66; slow = 0; } }
  function flush(g) {
    if (!waiting.length) return; const list = waiting; waiting = [];
    if (!models || !card() || G.gl.isContextLost()) { for (const b of list) simple(g, b); return; }
    const { c, gl, foil, dark, blur, lay } = G, W = g.canvas.width, H = g.canvas.height, k = Math.min(1, Math.sqrt(pixels() / (W * H))), w = Math.round(W * k), h = Math.round(H * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    const put = (b, { u, p }, off, set) => {
      gl.useProgram(p); gl.uniform2f(u.view, W, H); gl.uniform4f(u.at, b.x + off * 0.7, b.y + off, b.s, 0); gl.uniform2f(u.size, b.sx, b.sy); gl.uniform3f(u.lo, ...set.lo); gl.uniform3f(u.span, ...set.span); gl.uniform3f(u.mid, ...set.mid); gl.uniform3f(u.turn, b.yaw, b.nod, -b.tilt); gl.uniform4f(u.bend, b.lean, b.droop, b.flap, b.foot); gl.uniform3f(u.wob, b.jig, b.beat, b.deep); gl.uniform1f(u.thick, b.thick); gl.uniform1f(u.more, b.more);
      gl.bindBuffer(gl.ARRAY_BUFFER, set.v); for (const [i, q] of [[0, b.pose], [1, Math.min(set.last, b.pose + 1)]]) gl.vertexAttribPointer(i, 3, gl.UNSIGNED_SHORT, true, 8, q * set.n * 8); gl.bindBuffer(gl.ARRAY_BUFFER, set.d); for (const [i, q] of [[2, b.pose], [3, Math.min(set.last, b.pose + 1)]]) gl.vertexAttribPointer(i, 4, gl.BYTE, true, 4, q * set.n * 4);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, set.i); gl.drawElements(gl.TRIANGLES, set.many, gl.UNSIGNED_SHORT, 0);
    };
    for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0);
    const cast = list.some((b) => b.dark > 0.01);
    if (cast) { // the shadows on the paper: small, and blurred twice
      const sw = Math.max(8, Math.round((W / H) * 180)), sh = 180; if (!G.pads[0] || G.pads[0].w !== sw) { for (const p of G.pads) { gl.deleteTexture(p.t); gl.deleteFramebuffer(p.f); } G.pads = [blurry(gl, sw, sh), blurry(gl, sw, sh)]; }
      gl.viewport(0, 0, sw, sh); gl.bindFramebuffer(gl.FRAMEBUFFER, G.pads[0].f); gl.clear(gl.COLOR_BUFFER_BIT); for (const b of list) if (b.dark > 0.01) { gl.useProgram(dark.p); gl.uniform1f(dark.u.dark, b.dark); put(b, dark, b.off, loaded(b.name === FULL ? FEW : b.name)); }
      gl.useProgram(blur.p); gl.bindBuffer(gl.ARRAY_BUFFER, G.quad); for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);
      for (const [a, b, dx, dy] of [[0, 1, 1, 0], [1, 0, 0, 1]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, G.pads[b].f); gl.bindTexture(gl.TEXTURE_2D, G.pads[a].t); gl.uniform2f(blur.u.by, dx / sw, dy / sh); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (cast) { gl.useProgram(lay.p); gl.bindTexture(gl.TEXTURE_2D, G.pads[0].t); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); for (let i = 1; i < 4; i++) gl.enableVertexAttribArray(i); }
    gl.enable(gl.DEPTH_TEST); gl.useProgram(foil.p);
    list.forEach((b, i) => {
      if (!G.dyes.has(b.dye)) G.dyes.set(b.dye, new Float32Array(DYES[b.dye].flatMap((c) => rgb(c).map((v) => v / 255)))); gl.uniform3fv(foil.u.dye, G.dyes.get(b.dye)); gl.uniform2f(foil.u.tone, b.lit, b.s > 260 ? 0.02 : 0);
      gl.depthRange(1 - (i + 1) / list.length, 1 - i / list.length); put(b, foil, 0, loaded(b.name)); // each one in front of the one before
      const r = b.s * b.r + Math.abs(b.off) + H * 0.05; x0 = Math.min(x0, b.x - r); y0 = Math.min(y0, b.y - r); x1 = Math.max(x1, b.x + r); y1 = Math.max(y1, b.y + r);
    });
    gl.depthRange(0, 1); x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1));
    if (x1 > x0 && y1 > y0) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(c, x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k, x0, y0, x1 - x0, y1 - y0); g.restore(); }
  }
  // Without WebGL, or while the models are on their way: a plain heart, and plain letters.
  function simple(g, b) {
    const d = DYES[b.dye]; g.save(); g.setTransform(1, 0, 0, 1, b.x, b.y); g.rotate(b.tilt);
    if (b.ch) { g.setTransform(b.sx * b.s, 0, 0, b.sy * b.s, b.px, b.py); g.scale(1 / EM, 1 / EM); g.font = b.font; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = d[3]; g.fillText(b.ch, 0, 0); g.restore(); return; }
    const s = b.s, f = g.createRadialGradient(-s * 0.2, -s * 0.24, s * 0.03, 0, 0, s * 0.75); f.addColorStop(0, d[4]); f.addColorStop(0.2, d[3]); f.addColorStop(0.7, d[2]); f.addColorStop(1, d[1]); g.scale(b.sx * Math.max(0.2, Math.abs(Math.cos(b.yaw))), b.sy); g.fillStyle = f;
    g.beginPath(); g.moveTo(0, s * 0.56); g.bezierCurveTo(-s * 0.12, s * 0.3, -s * 0.5, s * 0.14, -s * 0.5, -s * 0.16); g.bezierCurveTo(-s * 0.5, -s * 0.5, -s * 0.08, -s * 0.58, 0, -s * 0.28); g.bezierCurveTo(s * 0.08, -s * 0.58, s * 0.5, -s * 0.5, s * 0.5, -s * 0.16); g.bezierCurveTo(s * 0.5, s * 0.14, s * 0.12, s * 0.3, 0, s * 0.56); g.fill(); g.restore();
  }
  // Where a point on the paper really is on the screen, how big things are there, and which way up.
  function place(g, x, y) { const m = g.getTransform(); return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, Math.hypot(m.a, m.b), Math.atan2(m.b, m.a)]; }

  // A heart `size` across, its middle at x, y. `tilt` swings it, `yaw` turns it, `nod` tips it, `air` is what's left in it,
  // `lean` bends it sideways, `jig` sets it quivering, `flap` wags its neck, `plain` is quicker, for crowds.
  function hang(g, env, x, y, size, dye, { air = 1, yaw = 0, nod, tilt = 0, off, dark = 0.4, sx = 1, sy = 1, lean, droop, jig, flap = 0, plain = false, lit = 1, seed = 0 } = {}) {
    if (size < 1 || x < -size * 2 || x > env.W + size * 2 || y < -size * 2 || y > env.H + size * 2) return;
    air = clamp(air); let pose = 0; while (pose < 2 && air < AIRS[pose + 1]) pose++; const more = clamp((AIRS[pose] - air) / (AIRS[pose] - AIRS[pose + 1])), s = seed + (dye === HERS ? 2.1 : dye === ANOTHER ? 4.3 : 0), limp = clamp((0.8 - air) / 0.7), [px, py, z, turned] = place(g, x, y);
    const under = air < 0.1 ? Math.max(0.35, air / 0.1) : 1; // the last of it
    waiting.push({ name: plain ? FEW : FULL, dye, x: px, y: py, s: size * z, sx, sy, yaw, tilt: tilt + turned, pose, more, thick: under, foot: -NECK, r: 0.72 * Math.max(sx, sy, 1),
      nod: nod ?? 0.1 * Math.sin(now * 0.83 + s), lean: lean ?? 0.05 * Math.sin(now * 1.7 + s * 2) + 0.16 * ring * (Math.sin(s * 9 + 1) > 0 ? 1 : -1), droop: droop ?? 0.26 * limp * limp + 0.03 * Math.sin(now * 1.3 + s), jig: jig ?? 0.011 * kick * (0.4 + 0.6 * air), beat: now * 24 + s, flap, deep: 0.13, off: (off ?? size * 0.09) * z, dark, lit: lit * (1 + 0.35 * limp) });
  }
  const knot = (x, y, size, tilt = 0) => { const d = size * NECK; return [x - Math.sin(tilt) * d, y + Math.cos(tilt) * d]; };
  // Curling ribbon between two points, with some slack in it. `loose`: nothing holds the far end.
  function ribbon(g, env, [x0, y0], [x1, y1], t, { slack = 0.2, colour = PALE, seed = 0, loose = false } = {}) {
    flush(g); const m = small(env), n = 56, len = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / (len || 1), ny = (x1 - x0) / (len || 1), turns = Math.min(9, 2.2 + (len / m) * 5) * (0.35 + slack), wide_ = m * 0.0115, P = [];
    for (let i = 0; i <= n; i++) { const u = i / n, bow = loose ? Math.min(1, u * 1.5) * (0.6 + u) : Math.sin(u * Math.PI), s = bow * slack * Math.min(m * 0.16, len * 0.2) * (Math.sin(u * Math.min(11, 3 + (len / m) * 11) - t * 1.7 + seed) + 0.35 * Math.sin(u * 17 - t * 2.9 + seed * 2)); P.push([lerp(x0, x1, u) + nx * s, lerp(y0, y1, u) + ny * s + Math.sin(u * Math.PI) * slack * len * 0.25 * Math.abs(ny), u * turns * Math.PI + t * 0.9 + seed]); }
    g.save(); g.lineCap = g.lineJoin = "round"; g.strokeStyle = "rgba(28,22,20,.22)"; g.lineWidth = m * 0.006; g.beginPath(); P.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x + m * 0.014, y + m * 0.016)); g.stroke();
    const [front, back] = [colour, mix(colour, "#8c8672", 0.75)], edge = P.map(([x, y, a], i) => { const p = P[Math.max(0, i - 1)], q = P[Math.min(n, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, w = wide_ * (0.16 + 0.84 * Math.abs(Math.cos(a))) * 0.5; return [x, y, (-(q[1] - p[1]) / l) * w, ((q[0] - p[0]) / l) * w, Math.cos(a)]; });
    for (let i = 0; i < n; i++) { const [ax, ay, au, av, c] = edge[i], [bx, by, bu, bv] = edge[i + 1]; g.fillStyle = g.strokeStyle = c > 0 ? mix(back, front, 0.35 + 0.65 * c) : back; g.lineWidth = m * 0.0009; g.beginPath(); g.moveTo(ax + au, ay + av); g.lineTo(bx + bu, by + bv); g.lineTo(bx - bu, by - bv); g.lineTo(ax - au, ay - av); g.closePath(); g.fill(); g.stroke(); }
    g.restore();
  }

  // Words as balloons, a letter each, blown up on the beat.
  const LETTERS = "abcdefghijklmnopqrstuvwxyzH";
  function blow(words, dye, x, y, w, h, { give = 1.12 } = {}) {
    // A held word isn't spelled out longer here. Its letters go on swelling for as long as he sings it.
    const short = (x, [at, n]) => x && x.slice(0, at) + x.slice(at + n); words = words.map((w) => (w.run ? { ...w, text: w.sung && w.text !== w.sung ? w.text : short(w.text, w.run), sung: short(w.sung, w.run), run: undefined } : w));
    const r = row(words, ROUND, x, y, w, h, give), c = r.f.cut, sx = r.f.w / c.w, sy = r.f.h / c.h, base = r.y + (c.a - c.h / 2) * sy; let n = -1, k = 0;
    r.puffs = r.glyphs.map((l) => {
      k = l.n === n ? k + 1 : 0; n = l.n; const ch = l.s.normalize("NFD")[0], name = LETTERS.includes(ch) ? ch : ch.toLowerCase(); if (!LETTERS.includes(name)) return null;
      return { name, dye, ch: l.s, font: c.font, sx, sy, x0: r.x + (l.x + c.l - c.w / 2) * sx, base, t: l.t - 0.05 + Math.min(0.12, k * 0.022), held: Math.max(0.3, (words.filter((q) => q.start <= l.t + 0.01).pop() || words[0]).end - l.t) };
    }).filter(Boolean);
    return r;
  }
  function float(g, env, r, t) {
    r.puffs.forEach((p, i) => {
      const since = t - p.t; if (since <= -0.06) return; const m = models && models.get(p.name), way = i % 2 ? 1 : -1;
      // It fills in a rush, goes a bit too far, spins to a stop, and then hangs by itself, turning a little in the draught.
      const u = clamp((since + 0.06) / 0.12), wob = Math.exp(-Math.max(0, since - 0.05) / 0.26), swing = Math.max(0, since - 0.05), z = since < 0.05 ? lerp(0.25, 1.14, u) : 1 + 0.14 * wob * Math.cos(swing * 19), fat = 1 - 0.07 * wob * Math.sin(swing * 19), more = p.held > 0.6 ? clamp(since / p.held) * Math.min(0.13, p.held * 0.05) + 0.012 * clamp(since / p.held) * Math.sin(t * 13 + i) * (since < p.held ? 1 : 0) : 0, X = EM * p.sx, Y = EM * p.sy;
      const mid = m ? [m.lo[0] + m.span[0] / 2, m.lo[1] + m.span[1] / 2] : [0.33, 0.27], x = p.x0 + mid[0] * X, y = p.base - mid[1] * Y + small(env) * 0.014 * Math.sin(t * 2.1 + i * 0.8), [px, py, k, turned] = place(g, x, y), [qx, qy] = place(g, p.x0, p.base);
      waiting.push({ name: p.name, dye: p.dye, ch: p.ch, font: p.font, px: qx, py: qy, x: px, y: py, s: Y * k, sx: (X / Y) * z * fat * (1.05 + more * 0.7), sy: (z / fat) * (1.03 + more), r: 0.75 * Math.max(1, X / Y) * 1.2, yaw: 0.34 * Math.sin(t * 1.15 + i * 0.9) + way * 1.1 * wob * Math.cos(swing * 8), nod: 0.12 * Math.sin(t * 0.9 + i * 1.7) + 0.35 * wob * Math.sin(swing * 11), tilt: 0.05 * Math.sin(t * 1.7 + i * 1.3) + 0.1 * wob * Math.sin(swing * 15) * way + turned,
        pose: 0, more: 0, thick: Math.max(0.15, u * (0.9 + 2.2 * more + 0.25 * wob * Math.cos(swing * 19))), foot: -0.4, lean: 0.12 * Math.sin(t * 1.4 + i), droop: 0, flap: 0, jig: 0.012 * wob, beat: t * 26 + i, deep: 0.12, off: r.f.h * 0.07 * k, dark: 0.45, lit: 1 });
    });
  }
  // A glint: four thin points of light.
  function star(g, x, y, r, a) { flush(g); if (a <= 0.02) return; g.save(); g.translate(x, y); g.globalAlpha = clamp(a); g.fillStyle = "#fffdf2"; g.beginPath(); for (let i = 0; i < 8; i++) { const b = (i * Math.PI) / 4, q = i % 2 ? r * 0.09 : r * (i % 4 ? 0.7 : 1); g[i ? "lineTo" : "moveTo"](Math.sin(b) * q, -Math.cos(b) * q); } g.fill(); g.restore(); }

  /* ---------- The room ---------- */

  let total = 173;
  const late = (t) => inOut(clamp((t / total - 0.55) / 0.4)); // the evening gets on
  const GROUNDS = [["#dcdac6", "#b3b19b"], ["#c9d8d8", "#96adb0"], ["#efc466", "#d0953a"], ["#b25a3f", "#7c3826"], ["#4a595c", "#20282b"]];
  // Seamless paper with a lamp on it.
  function paper(g, env, t, way, { floor = 0 } = {}) {
    waiting = []; now = t;
    const { W, H } = env, [lit, dim] = GROUNDS[way], k = way === NIGHT ? 0 : late(t) * 0.32, R = Math.hypot(W, H), f = g.createRadialGradient(W * 0.36, H * 0.26, 0, W * 0.45, H * 0.4, R * 0.72);
    f.addColorStop(0, mix(lit, "#6b4a35", k)); f.addColorStop(1, mix(dim, "#241b1a", k)); g.fillStyle = f; g.fillRect(-W * 0.2, -H * 0.2, W * 1.4, H * 1.4);
    if (floor) { const y = H * floor, s = g.createLinearGradient(0, y - H * 0.1, 0, H * 1.1); s.addColorStop(0, "rgba(28,22,20,0)"); s.addColorStop(0.35, "rgba(28,22,20,.16)"); s.addColorStop(1, "rgba(28,22,20,.04)"); g.fillStyle = s; g.fillRect(-W * 0.2, y - H * 0.1, W * 1.4, H * 1.2 - y); }
  }
  const type = (way, t) => (way >= RED || (way !== SUN && late(t) > 0.7) ? PALE : INK), under = (way, t) => (type(way, t) === PALE ? "#1c1614" : null);
  const say = (g, env, rows, t, way, move) => rows.forEach((r) => ink(g, env, r, t, type(way, t), under(way, t), move));
  // A heartbeat: lub, dub.
  const beat = (t, p = 1.1) => { const b = (((t / p) % 1) + 1) % 1; return Math.exp(-b * 9) + 0.6 * Math.exp(-Math.abs(b - 0.27) * 15); };
  const hits = (words, t) => words.reduce((n, w) => n + (t >= w.start ? 1 : 0), 0);
  const spring = (s, f = 11, d = 4) => (s <= 0 ? 0 : 1 - Math.exp(-s * d) * Math.cos(s * f)); // 0 to 1, overshooting
  // Where the heart goes and where the words go.
  const sides = (env, flip) => (wide(env) ? { hx: env.W * (flip ? 0.26 : 0.75), hy: env.H * 0.45, size: env.H * 0.66, box: { x: env.W * (flip ? 0.49 : 0.055), y: env.H * 0.12, w: env.W * 0.46, h: env.H * 0.76 } } : { hx: env.W * 0.5, hy: env.H * 0.235, size: env.W * 0.84, box: { x: env.W * 0.05, y: env.H * 0.485, w: env.W * 0.9, h: env.H * 0.475 } });

  /* ---------- Scenes ---------- */

  const named = (title, from) => title.split(/\s+/).filter(Boolean).slice(0, 6).map((text, i) => ({ text, start: from + 0.6 + i * 0.7, end: from + 1.2 + i * 0.7, space: true }));

  // His heart, on its own ribbon, being pumped up while nobody sings.
  function alone(env, words, { shot }) {
    const { W, H } = env, m = small(env), x = W / 2, y = H * (wide(env) ? 0.42 : 0.43), size = m * (wide(env) ? 0.78 : 1.08);
    return (g, t, age) => {
      const puffs = clamp(age / 0.9) + clamp((age - 1.3) / 0.8) + clamp((age - 2.6) / 0.8), air = clamp(puffs / 3), full = age > 3.4 ? 1 + 0.03 * beat(t) : 1, s = size * lerp(0.5, 1, inOut(air)) * full, huff = [0, 1.3, 2.6].reduce((a, b) => a + (age > b ? Math.exp(-((age - b - 0.25) ** 2) / 0.03) + 0.5 * Math.exp(-Math.max(0, age - b - 0.5) * 4) * Math.sin((age - b) * 17) : 0), 0), yaw = -TAU * (1 - inOut(clamp((age - 0.6) / 3.2))) + 0.45 * Math.sin(t * 0.9) * clamp((air - 0.9) / 0.1), yy = lerp(H * 0.8, y, inOut(air)) + H * 0.012 * Math.sin(t * 1.4), tilt = 0.05 * Math.sin(t * 1.1);
      paper(g, env, t, shot.way); ribbon(g, env, knot(x, yy, s, tilt, air), [x + W * 0.03 * Math.sin(t * 0.8), H * 1.12], t, { slack: 0.5 }); hang(g, env, x, yy, s, HIS, { air, yaw, tilt, sx: 1 + 0.06 * huff, sy: 1 - 0.07 * huff, jig: 0.014 * Math.abs(huff) });
    };
  }

  // The title: two words in ink, and the one that counts in foil.
  function rise(env, words, { shot, title }) {
    const { W, H } = env, tall = !wide(env), set = words.length ? words : named(title, shot.from), at = set.findIndex(isHeart), lead = at > 0 ? set.slice(0, at) : [], rest = at < 0 ? set : set.slice(at);
    const top = lead.length ? lay(lead, { x: W * 0.08, y: H * (tall ? 0.08 : 0.08), w: W * 0.84, h: H * (tall ? 0.38 : 0.34) }, { most: tall ? 2 : 1, tallest: 1 }) : [], big = blow(rest, HIS, W / 2, H * (tall ? 0.68 : 0.67), W * (tall ? 0.94 : 0.88), H * (tall ? 0.42 : 0.46), { give: tall ? 1.6 : 1.12 });
    return (g, t) => { paper(g, env, t, shot.way); say(g, env, top, t, shot.way); float(g, env, big, t); };
  }

  // Asking. Her heart turns away, and half back.
  function ask(env, words, { shot }) {
    const { W, H } = env, s = sides(env, shot.n % 2), rows = lay(words, s.box, { most: wide(env) ? (words.length > 5 ? 4 : 2) : 3, tallest: 0.5 }), end = words[words.length - 1].start;
    return (g, t, age) => {
      const u = t - end, way = shot.n % 2 ? -1 : 1, yaw = u < 0 ? 0.3 * Math.sin(t * 1.3) : way * (3.4 * spring(u, 2.6, 1.7) - 2.5 * inOut(clamp((u - 1.1) / 1.5))), tilt = 0.13 * Math.sin(t * 1.9) - 0.07 * joltAt(words, t), y = s.hy + H * 0.02 * Math.sin(t * 2.3);
      paper(g, env, t, shot.way); ribbon(g, env, knot(s.hx, y, s.size, tilt), [s.hx + W * 0.04 * Math.sin(t * 0.7), H * 1.1], t, { slack: 0.5 }); hang(g, env, s.hx, y, s.size, HERS, { yaw, tilt, lean: 0.12 * Math.sin(t * 1.9 - 0.9) + (u > 0 ? 0.3 * way * Math.exp(-u * 1.6) * Math.sin(u * 5) : 0) }); say(g, env, rows, t, shot.way);
    };
  }

  // Feeling low: the air goes out of her heart, and it comes down.
  function low(env, words, { shot, until }) {
    const { W, H } = env, tall = !wide(env), s = sides(env), rows = lay(words, s.box, { most: tall ? 4 : 4 }), first = words[0].start, key = words.find((w) => /^low/i.test(w.text)) || words[words.length - 1];
    return (g, t) => {
      const u = clamp((t - first) / Math.max(1.2, key.start - first)), air = lerp(1, 0.12, inOut(u)), land = spring(t - key.start, 13, 6), y0 = s.hy, y1 = tall ? H * 0.34 : H * 0.57, y = lerp(y0, lerp(y0, y1, 0.55), inOut(u)) + (y1 - lerp(y0, y1, 0.55)) * land, tilt = 0.05 * Math.sin(t * 1.2) * (1 - land) + 0.34 * clamp(land);
      paper(g, env, t, shot.way, { floor: tall ? 0.45 : 0.86 }); hang(g, env, s.hx, y, s.size * lerp(1, 0.92, u), HERS, { air, tilt, yaw: 0.5 * u * Math.sin(t * 0.9), lean: 0.3 * u * Math.sin(t * 1.2 - 0.8) - 0.25 * clamp(land), sy: 1 - 0.1 * clamp(land), off: s.size * 0.05 });
      say(g, env, rows, t, shot.way, (i, l, since) => { const k = inOut(clamp((t - first - 0.6) / 3)); return [0, 0.09 * k * Math.sin(l.cx / 130) + 0.06 * k, 0.06 * k * Math.cos(l.cx / 130), 1, 1]; });
    };
  }

  // Nowhere to go: it hops from word to word and can't settle on any.
  function hop(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), rows = lay(words, { x: W * 0.07, y: H * (tall ? 0.13 : 0.27), w: W * 0.86, h: H * (tall ? 0.84 : 0.66) }, { most: tall ? 5 : 3, gap: tall ? 0.7 : 0.62 }), size = small(env) * (tall ? 0.32 : 0.25);
    const spots = rows.flatMap((r) => r.words.map((w) => { const c = r.f.cut, own = r.glyphs.filter((l) => Math.abs(l.t - w.start) < 0.001 || (l.t > w.start && l.t < w.end)), x = own.length ? own.reduce((a, l) => a + l.cx, 0) / own.length : c.w / 2; return { t: w.start, x: r.x + ((x + c.l - c.w / 2) * r.f.w) / c.w, y: r.y - r.f.h * 0.5 - size * 0.74 }; }));
    return (g, t) => {
      let i = -1; while (i < spots.length - 1 && spots[i + 1].t <= t) i++;
      const a = spots[i] || { t: spots[0].t - 0.6, x: -size, y: H * 0.1 }, b = spots[i + 1] || { t: a.t + 2.4, x: W + size * 1.4, y: H * 0.16 }, u = clamp((t - a.t) / Math.max(0.05, b.t - a.t)), x = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u) - 4 * u * (1 - u) * Math.min(H * 0.2, H * 0.07 + Math.abs(b.x - a.x) * 0.18), s = t - a.t, sq = i >= 0 ? 0.2 * Math.exp(-s / 0.07) : 0;
      paper(g, env, t, shot.way); say(g, env, rows, t, shot.way, (k, l, since) => [0, 0.05 * Math.exp(-since / 0.12) * Math.cos(since * 25), 0, 1, 1]);
      ribbon(g, env, knot(x, y, size), [x - (b.x - a.x) * 0.08, y + size * 0.86], t, { slack: 0.3 }); hang(g, env, x, y, size, HERS, { air: 0.75, tilt: Math.sign(b.x - a.x) * 0.26 * Math.sin(u * Math.PI), yaw: Math.sign(b.x - a.x) * (0.3 + (b.t - a.t > 0.3 ? TAU * inOut(u) : 0)), lean: -Math.sign(b.x - a.x) * 0.7 * Math.sin(u * TAU) * (1 - u * 0.4), sx: (1 + sq) * (1 - 0.06 * Math.sin(u * Math.PI)), sy: (1 - sq) * (1 + 0.08 * Math.sin(u * Math.PI)), off: size * 0.2 });
    };
  }

  // Bringing you down: every word is another weight on the string.
  function down(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), n = words.length, x = W / 2, gap = H * (tall ? 0.098 : 0.105), size = small(env) * (tall ? 0.62 : 0.4), rows = words.map((w, i) => row([w], ROUND, 0, 0, W * (i === n - 1 ? 0.7 : 0.6), gap * (i === n - 1 ? 1.3 : 0.92)));
    const drop = (H * (tall ? 0.16 : 0.15)) / n;
    return (g, t) => {
      let fall = 0; words.forEach((w) => (fall += drop * spring(t - w.start, 12, 5)));
      const y0 = H * (tall ? 0.07 : -0.08) + fall, swing = 0.05 * Math.sin(t * 2) + 0.05 * joltAt(words, t), k = hits(words, t), air = lerp(1, 0.35, clamp(fall / (drop * n)));
      paper(g, env, t, shot.way); const from = knot(x, y0, size, swing, air), last = from[1] + gap * (Math.max(1, k) + 0.1); if (k) ribbon(g, env, from, [x, last], t, { slack: 0.05 });
      hang(g, env, x, y0, size, HERS, { air, tilt: swing, yaw: 0.6 * Math.sin(t * 1.1), lean: 0.22 * Math.sin(t * 2 - 1.1), sx: 1 - 0.07 * joltAt(words, t), sy: 1 + 0.15 * joltAt(words, t) });
      rows.forEach((r, i) => { const s = t - words[i].start, y = from[1] + gap * (i + 0.72 + (i === n - 1 ? 0.12 : 0)) + gap * 0.25 * Math.exp(-Math.max(0, s) * 5) * Math.sin(Math.max(0, s) * 14), side = (i % 2 ? 1 : -1) * W * 0.012; g.save(); g.translate(x + side, y); g.rotate(0.035 * Math.sin(t * 2.2 - i * 0.6) * (1 + i * 0.3)); ink(g, env, { ...r, x: 0, y: 0 }, t, type(shot.way, t), null, null); g.restore(); });
    };
  }

  // The pitch: one pump for every word, until it hardly fits in the room.
  function lover(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), rows = lay(words, { x: W * (tall ? 0.05 : 0.09), y: H * (tall ? 0.07 : 0.14), w: W * (tall ? 0.9 : 0.82), h: H * (tall ? 0.86 : 0.7) }, { most: tall ? 4 : 2 }), m = small(env), second = words.some((w) => /^lover/i.test(w.text)), a = second ? (tall ? 1.5 : 1.05) : tall ? 0.7 : 0.45, b = second ? (tall ? 2.5 : 1.75) : tall ? 1.5 : 1.05;
    return (g, t) => {
      let p = 0; words.forEach((w) => (p += spring(t - w.start, 15, 7) / words.length)); const s = m * lerp(a, b, p) * (1 + 0.02 * beat(t)), y = H * (tall ? 0.49 : 0.53), tilt = 0.06 * Math.sin(t * 1.7), sq = 0.05 * joltAt(words, t);
      paper(g, env, t, shot.way); hang(g, env, W / 2, y, s, HIS, { air: clamp(0.5 + p * 0.6 + (second ? 0.4 : 0)), tilt, yaw: 0.22 * Math.sin(t * 1.1) + (second ? 0 : 0.5 * (1 - clamp(p))), nod: 0.14 * Math.sin(t * 1.4), sx: 1 + sq, sy: 1 - sq });
      rows.forEach((r) => ink(g, env, r, t, PALE, "#2a0f0b", warble(t, 1.4)));
    };
  }

  // Sparkle: foil under a moving light. On a phone it's laid out sideways, and runs up the screen.
  function shine(on, words, { shot }) {
    const up = !wide(on), env = up ? { ...on, W: on.H, H: on.W } : on, { W, H, roll } = env, tall = false, key = words.findIndex((w) => /sparkle|^eyes/i.test(w.text)), at = key < 0 ? words.length - 1 : key > 0 && /^your/i.test(words[key - 1].text) ? key - 1 : key, lead = words.slice(0, at), core = words.slice(at);
    const top = lead.length ? lay(lead, { x: W * 0.1, y: H * (tall ? 0.24 : 0.09), w: W * 0.8, h: H * (tall ? 0.18 : 0.27) }, { most: tall ? 2 : 1, tallest: 1 }) : [], big = blow(core, shot.n % 2 ? HERS : ANOTHER, W / 2, H * 0.64, W * 0.92, H * (up ? 0.6 : 0.48), { give: up ? 1.35 : 1.12 }), m = small(env), hit = core[0].start;
    const lights = Array.from({ length: 15 }, () => ({ x: big.x + (roll() - 0.5) * big.f.w, y: big.y + (roll() - 0.5) * big.f.h * 0.9, p: roll() * TAU, v: 1.8 + roll() * 2.4, r: 0.03 + roll() * 0.06 }));
    return (g, t) => {
      paper(g, on, t, NIGHT); if (up) { g.translate(0, on.H); g.rotate(-Math.PI / 2); } say(g, env, top, t, NIGHT); float(g, env, big, t); if (t < hit) return;
      for (const l of lights) star(g, l.x, l.y, m * l.r * (1 + 1.2 * Math.exp(-(t - hit) * 3)), Math.max(0, Math.sin(t * l.v + l.p)) ** 7 + 0.7 * Math.exp(-(t - hit) * 4));
    };
  }

  // What could you lose? He lets go of the string.
  function lose(env, words, { shot, until }) {
    const { W, H } = env, tall = !wide(env), s = sides(env, true), rows = lay(words, s.box, { most: 3 }), go = words[words.length - 1].start + 0.25;
    return (g, t) => {
      const u = Math.max(0, t - go), up = u * u * H * 0.13 + inOut(clamp(u / 0.8)) * H * 0.05, x = s.hx + W * 0.03 * Math.sin(u * 3) * clamp(u), y = s.hy + H * 0.012 * Math.sin(t * 1.5) * (1 - clamp(u)) - up, tilt = 0.05 * Math.sin(t * 1.4) + 0.12 * Math.sin(u * 4) * clamp(u), end = u > 0 ? [x - W * 0.01 + W * 0.02 * Math.sin(u * 5), y + s.size * 1.35] : [s.hx, H * 1.1];
      paper(g, env, t, shot.way); ribbon(g, env, knot(x, y, s.size, tilt), end, t * (u > 0 ? 2 : 1), { slack: 0.45 + clamp(u) * 0.5, loose: u > 0 }); hang(g, env, x, y, s.size, HIS, { tilt, yaw: 0.3 * Math.sin(t * 0.9) + 0.9 * u * u * clamp(1.4 - u * 0.1), nod: 0.1 + 0.3 * clamp(u), lean: 0.08 * Math.sin(t * 1.4 - 1) - 0.3 * Math.sin(u * 4 - 1) * clamp(u), off: s.size * (0.09 + 0.07 * u) }); say(g, env, rows, t, shot.way);
    };
  }

  // Follow her string, and somebody else's heart is on the end of it.
  function another(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), find = (re, not) => { const i = words.findIndex((w) => re.test(w.text)); return i < 0 ? not : i; }, end = words.length - 1, her = find(/^her/i, 0), by = Math.min(end, find(/^belong/i, end)), lead = words.slice(0, her), hers = words.slice(her, by), link = words.slice(by, end), whose = words.slice(end), m = small(env);
    const size = tall ? W * 0.55 : H * 0.44, y = H * (tall ? 0.27 : 0.35), A = hers.length ? row(hers, ROUND, W * (tall ? 0.5 : 0.255), H * (tall ? 0.585 : 0.82), W * (tall ? 0.92 : 0.4), H * (tall ? 0.15 : 0.22), tall ? 1.9 : 1.2) : null, D = link.length ? row(link, HAND, W * 0.5, H * (tall ? 0.695 : 0.7), W * (tall ? 0.66 : 0.36), H * (tall ? 0.065 : 0.07)) : null, B = blow(whose, ANOTHER, W * (tall ? 0.5 : 0.735), H * (tall ? 0.855 : 0.82), W * (tall ? 0.94 : 0.46), H * (tall ? 0.24 : 0.27), { give: tall ? 1.6 : 1.12 }), C = lead.length ? row(lead, HAND, W * (tall ? 0.5 : 0.5), H * (tall ? 0.06 : 0.075), W * (tall ? 0.8 : 0.5), H * (tall ? 0.07 : 0.09)) : null;
    const t1 = hers.length ? hers[0].start : words[0].start, t2 = link.length ? link[0].start : whose[0].start, t3 = whose[0].start;
    return (g, t) => {
      const come = spring(t - t3 + 0.12, 7, 3.4), pull = inOut(clamp((t - t2) / Math.max(0.4, t3 - t2))), side = inOut(clamp((t - t1 + 0.5) / 0.7)), bob = H * 0.02 * Math.sin(t * 2.1), bump = Math.exp(-Math.max(0, t - t3) * 4) * Math.sin(Math.max(0, t - t3) * 16);
      const gap = size * (tall ? 0.36 : 0.43), hx = lerp(W * 0.5, W * 0.5 - gap, Math.max(pull * 0.5, clamp(come))), gx = lerp(W * 1.35, W * 0.5 + gap, come), ht = 0.1 * Math.sin(t * 1.9) + 0.13 * clamp(come) - 0.1 * bump, gt = 0.1 * Math.sin(t * 1.9 + 0.7) - 0.13 * clamp(come) + 0.1 * bump;
      paper(g, env, t, shot.way);
      // His, on the way out.
      const rs = size * (tall ? 0.42 : 0.5), rx = lerp(W * (tall ? 0.14 : 0.13), -rs, inOut(clamp((t - t3 - 0.3) / 2.6))), ry = lerp(tall ? H * 0.43 : y, H * (tall ? 0.45 : 0.4), clamp(t - t3)); hang(g, env, rx, ry + bob, rs, HIS, { air: lerp(1, 0.4, clamp((t - t3) / 1.5)), tilt: -0.12 * clamp(t - t3), yaw: 0.6 + 1.7 * inOut(clamp((t - t3) / 1.8)) });
      const k1 = knot(hx, y + bob, size, ht), k2 = knot(gx, y - bob, size, gt), meet = [W * 0.5, y + size * 0.78]; if (t > t2 - 0.1) { ribbon(g, env, k1, come > 0.5 ? meet : [lerp(k1[0], W * 1.1, pull), k1[1] + H * 0.09], t, { slack: 0.35 }); ribbon(g, env, k2, come > 0.5 ? meet : [gx - W * 0.2, k2[1] + H * 0.1], t, { slack: 0.35, seed: 2 }); } else if (side > 0.5) ribbon(g, env, k1, [hx, y + size * 0.86], t, { slack: 0.4, loose: true });
      const near = clamp(come) * (t > t3 ? 1 : 0), cosy = near * (0.24 + 0.1 * Math.sin(t * 1.3)); hang(g, env, gx, y - bob, size, ANOTHER, { tilt: gt, yaw: -0.45 - TAU * (1 - clamp(come)), lean: -cosy + 0.4 * bump, sx: 1 - 0.13 * Math.abs(bump), sy: 1 + 0.06 * Math.abs(bump) }); hang(g, env, hx, y + bob, size * side, HERS, { tilt: ht, yaw: 0.45 * clamp(come) + 0.5 * Math.sin(t) * (1 - clamp(come)) - TAU * (1 - side), lean: cosy - 0.4 * bump, sx: 1 - 0.13 * Math.abs(bump), sy: 1 + 0.06 * Math.abs(bump) });
      say(g, env, [C, A, D].filter(Boolean), t, shot.way); float(g, env, B, t);
    };
  }

  // No other heart will do. A room full of perfectly good ones, and he isn't looking.
  function others(env, words, { shot, title }) {
    const { W, H, roll } = env, tall = !wide(env), n = shot.n || 0, m = small(env), set = words.length ? words : named(title, shot.from), h = set.findIndex(isHeart), lead = h > 0 ? set.slice(0, h) : [], core = h < 0 ? set : [set[h]], rest = h < 0 ? [] : set.slice(h + 1), hit = core[0].start;
    const cols = tall ? 4 : 7, lines = tall ? 7 : 4, cw = W / (cols - 0.6), ch = H / (lines - 0.7), all = []; for (let j = 0; j < lines; j++) for (let i = 0; i < cols; i++) all.push({ x: (i + (j % 2 ? 0.15 : -0.2)) * cw + cw * 0.12 + (roll() - 0.5) * cw * 0.12, y: (j - 0.05) * ch + ch * 0.12 + (roll() - 0.5) * ch * 0.12, p: roll() * TAU, wait: roll() * 0.5, spin: (roll() - 0.5) * 3, side: roll() < 0.5 ? -1 : 1, tone: Math.floor(roll() * 3) });
    const size = Math.max(cw, ch) * 0.94, tones = CROWDS[n > 1 ? 1 : 0];
    const top = lead.length ? row(lead, ROUND, W / 2, H * (tall ? 0.19 : 0.18), W * (tall ? 0.92 : 0.6), H * (tall ? 0.2 : 0.18), tall ? 2 : 1.2) : null, big = blow(core, HERS, W / 2, H * (tall ? 0.5 : 0.515), W * (tall ? 0.96 : 0.72), H * (tall ? 0.34 : 0.46), { give: tall ? 1.7 : 1.12 }), foot = rest.length ? row(rest, ROUND, W / 2, H * (tall ? 0.82 : 0.865), W * (tall ? 0.9 : 0.6), H * (tall ? 0.22 : 0.17), tall ? 1.7 : 1.2) : null;
    return (g, t, age) => {
      const way = shot.way, s = t - hit; paper(g, env, t, way);
      for (const o of all) {
        const u = Math.max(0, s - o.wait * (n % 3 === 2 ? 2 : 0.7)), gone = u > 0, kind = n % 3; let x = o.x, yaw = 0.75 * Math.sin(t * 1.5 - (o.x / W) * 3 - (o.y / H) * 2) * (0.5 + 0.5 * kick), y = o.y + H * 0.008 * Math.sin(t * 1.5 + o.p), tilt = 0.08 * Math.sin(t * 1.1 + o.p), air = 1, z = clamp((age + 0.15 - o.wait * 0.5) / 0.3);
        if (gone && kind === 0) { y += H * 0.95 * u * u - H * 0.12 * Math.sin(Math.min(1, u * 3) * Math.PI); tilt += o.spin * u; yaw += o.spin * 3 * u; } // dropped
        if (gone && kind === 1) { y -= H * 0.55 * u * u; tilt += 0.3 * Math.sin(u * 5 + o.p) * Math.min(1, u); yaw += o.spin * 2.4 * u; } // let go
        if (gone && kind === 2) { air = 1 - clamp(u / 1.1) * 0.9; y += H * 0.16 * u * u; tilt += o.side * 0.5 * clamp(u); z *= 1 - 0.25 * clamp(u); } // gone flat
        if (z > 0 && y < H * 1.3 && y > -H * 0.3) hang(g, env, x, y, size * out(z), tones[o.tone], { tilt, air, yaw: yaw - TAU * (1 - out(z)) * o.side, seed: o.p, dark: 0.28, off: size * 0.07, plain: true });
      }
      const b = s > 0.5 ? 1 + 0.03 * beat(s) : 1; for (const r of [top, foot]) if (r) { g.save(); g.lineJoin = "round"; g.strokeStyle = PALE; if (type(way, t) === INK && r === top && s < 1.6) { g.globalAlpha = 1 - clamp((s - 0.6) / 1); spell(g, r, t, warble(t), { stroke: 46 }); g.globalAlpha = 1; } g.restore(); ink(g, env, r, t, type(way, t), under(way, t)); }
      g.save(); g.translate(big.x, big.y); g.scale(b, b); g.translate(-big.x, -big.y); float(g, env, big, t); g.restore();
    };
  }

  // Is it wrong? His heart goes over.
  function wrong(env, words, { shot }) {
    const { W, H } = env, s = sides(env), rows = lay(words, s.box, { most: 2, tallest: 0.5 }), hit = words[words.length - 1].start;
    return (g, t) => { const u = t - hit + 0.05, a = Math.PI * spring(u, 7, 3.2) + 0.05 * Math.sin(t * 1.4); paper(g, env, t, shot.way); if (u < 0) ribbon(g, env, knot(s.hx, s.hy, s.size, a), [s.hx, H * 1.1], t, { slack: 0.4 }); else ribbon(g, env, knot(s.hx, s.hy, s.size, a), [s.hx + s.size * 0.5, H * 1.1], t, { slack: 1.1 }); hang(g, env, s.hx, s.hy, s.size, HIS, { tilt: a, yaw: 0.35 * Math.sin(t * 1.1) + 0.5 * Math.sin(clamp(u / 1.2) * Math.PI), lean: u > 0 ? -0.55 * Math.exp(-u * 2) * Math.sin(u * 7) : 0.05 * Math.sin(t * 1.4) }); say(g, env, rows, t, shot.way); };
  }

  // Could help you: his does the lifting.
  function help(env, words, { shot, until }) {
    const { W, H } = env, tall = !wide(env), s = sides(env, true), rows = lay(words, s.box, { most: tall ? 3 : 4 }), first = words[0].start, key = words.find((w) => /^help/i.test(w.text)) || words[words.length - 1], size = s.size * (tall ? 0.62 : 0.68);
    return (g, t) => {
      const u = inOut(clamp((t - first) / Math.max(1, key.start - first))), up = spring(t - key.start, 6, 2.6), y1 = lerp(H * (tall ? 0.24 : 0.4), H * (tall ? 0.15 : 0.23), u) + H * 0.01 * Math.sin(t * 1.5), y2 = lerp(H * (tall ? 0.46 : 1.02), H * (tall ? 0.38 : 0.73), clamp(up) + 0.06 * (up - clamp(up)) * 4), x2 = s.hx + W * 0.02 * Math.sin(t * 1.1), x1 = s.hx - W * 0.02, a = 0.05 * Math.sin(t * 1.3), b = lerp(0.3, 0.06 * Math.sin(t * 1.6), clamp(up));
      paper(g, env, t, shot.way); ribbon(g, env, knot(x1, y1, size, a), [x2, y2 - size * 0.18], t, { slack: 0.6 * (1 - clamp(up)) + 0.03 }); hang(g, env, x1, y1, size, HIS, { tilt: a, yaw: 0.4 * Math.sin(t) }); hang(g, env, x2, y2, size * 0.76, HERS, { tilt: b, air: lerp(0.15, 1, clamp(up)), yaw: -0.2 + 1.2 * (1 - clamp(up)) + 0.4 * Math.sin(t * 0.9) * clamp(up), lean: 0.5 * (up - clamp(up)) + 0.14 * Math.sin(t * 1.6 - 1) }); say(g, env, rows, t, shot.way);
    };
  }

  // Stubborn: every word shoves it, and it comes straight back.
  function stubborn(env, words, { shot }) {
    const { W, H } = env, tall = !wide(env), a = Math.max(0, words.findIndex((w) => /stubborn/i.test(w.text))), z = Math.max(a, words.findIndex(isHeart)) + 1, lead = words.slice(0, a), core = words.slice(a, z), rest = words.slice(z), size = small(env) * (tall ? 1.3 : 0.84), y = H * (tall ? 0.45 : 0.55);
    const rows = lay(core, { x: W * (tall ? 0.08 : 0.2), y: H * (tall ? 0.27 : 0.24), w: W * (tall ? 0.84 : 0.6), h: H * (tall ? 0.38 : 0.46) }, { most: 2 }), L = lead.length ? row(lead, HAND, W / 2, H * (tall ? 0.08 : 0.075), W * (tall ? 0.92 : 0.8), H * (tall ? 0.08 : 0.1), tall ? 1.5 : 1.2) : null, E = rest.length ? row(rest, HAND, W * (tall ? 0.5 : 0.74), H * (tall ? 0.88 : 0.86), W * (tall ? 0.8 : 0.36), H * (tall ? 0.1 : 0.1)) : null;
    return (g, t) => {
      let dx = 0, turn = 0, late = 0; words.forEach((w, i) => { const s = t - w.start; if (s <= 0) return; const k = (i % 2 ? 1 : -1) * Math.exp(-s * 5) * Math.sin(s * 17); dx += k * W * 0.045; turn += k * 0.13; late -= (i % 2 ? 1 : -1) * Math.exp(-s * 4) * Math.sin(s * 17 - 1.1) * 0.42; });
      paper(g, env, t, shot.way); hang(g, env, W / 2 + dx, y, size, HIS, { tilt: turn, lean: late, yaw: 0.25 * Math.sin(t * 1.2) + turn * 2.4, sx: 1 - 0.05 * joltAt(words, t), sy: 1 + 0.03 * joltAt(words, t) }); say(g, env, [L, E].filter(Boolean), t, shot.way); g.save(); g.translate(dx * 0.6, 0); rows.forEach((r) => ink(g, env, r, t, PALE, "#2a0f0b", warble(t, 0.5))); g.restore();
    };
  }

  // Rambling away: somebody lets go of the neck.
  function ramble(env, words, { shot, until }) {
    const { W, H } = env, tall = !wide(env), m = small(env), rows = lay(words, { x: W * 0.07, y: H * (tall ? 0.24 : 0.3), w: W * 0.86, h: H * (tall ? 0.52 : 0.42) }, { most: tall ? 2 : 1, tallest: 1 }), off = words[Math.min(1, words.length - 1)].start + 0.3, size = m * (tall ? 0.62 : 0.5), over = Math.max(1.6, until - off - 0.5);
    const path = (u) => [W * (0.5 + 0.43 * Math.sin(u * 8.6 + 0.4) * (1 - 0.15 * u) + 0.07 * Math.sin(u * 23)) + W * 0.9 * clamp((u - 0.82) / 0.18) ** 2, H * (0.5 + 0.38 * Math.cos(u * 11.7 + 2.4) - 0.05 * Math.sin(u * 29))], P0 = path(0), all = []; let k = 0;
    rows.forEach((r) => { const c = r.f.cut, sx = r.f.w / c.w, sy = r.f.h / c.h; r.glyphs.forEach((l) => all.push({ l, c, sx, sy, i: k++, x: r.x + (l.cx + c.l - c.w / 2) * sx, y: r.y + (c.a - c.h / 2) * sy })); });
    return (g, t) => {
      const u = clamp((t - off) / over), e = u * (0.75 + 0.25 * u), wait = clamp((t - words[0].start + 0.3) / 0.5), way = shot.way; paper(g, env, t, way);
      g.save(); g.strokeStyle = type(way, t); g.globalAlpha = 0.5; g.lineWidth = m * 0.006; g.lineCap = "round"; g.setLineDash([m * 0.001, m * 0.022]); g.beginPath(); if (u > 0) for (let i = 0; i <= 70; i++) { const v = Math.max(0, e - 0.42) + (Math.min(e, 0.42) * i) / 70, [x, y] = path(v); g[i ? "lineTo" : "moveTo"](x, y); } g.stroke(); g.restore();
      // The letters get caught up behind it, the last one first.
      g.textBaseline = "alphabetic"; g.textAlign = "center";
      for (const o of all) {
        const since = t - o.l.t; if (since < -0.03) continue; const lag = 0.035 + (all.length - 1 - o.i) * 0.021, go = inOut(clamp((e - lag * 1.3) / 0.13)), [px, py] = path(Math.max(0, e - lag)), land = since < 0.4 ? 0.22 * Math.exp(-since / 0.08) * Math.cos(since * 28) : 0, x = lerp(o.x, px, go), y = lerp(o.y, py, go), z = lerp(1, tall ? 0.72 : 0.6, go);
        g.save(); g.translate(x, y); g.rotate(go * 0.5 * Math.sin(o.i + t * 5)); g.scale(o.sx * z * (1 + land), o.sy * z * (1 - land)); g.font = o.c.font; g.fillStyle = type(way, t); g.fillText(o.l.s, 0, 0); g.restore();
      }
      const [x, y] = path(e), [x2, y2] = path(Math.min(1, e + 0.012)), turn = u > 0 ? Math.atan2(y2 - y, x2 - x) + Math.PI / 2 : 0; hang(g, env, u > 0 ? x : lerp(P0[0], P0[0], 1), u > 0 ? y : lerp(-size, P0[1], out(wait)), size * lerp(1, 0.5, u) * (1 + 0.04 * Math.sin(t * 60) * clamp(u * 9)), HIS, { air: 1 - 0.85 * u, tilt: turn, yaw: u * 21, flap: u > 0 ? 1.5 * Math.sin(t * 57) : 0, jig: u > 0 ? 0.02 : undefined, droop: 0, off: m * 0.05 });
    };
  }

  // The end of the evening. Two of them go up together. One stays.
  function dusk(env, words, { shot, until }) {
    const { W, H } = env, tall = !wide(env), m = small(env), size = m * (tall ? 0.46 : 0.42);
    return (g, t, age) => {
      const u = clamp(age / Math.max(3, until - shot.from)), up = inOut(clamp((u - 0.05) / 0.62)), y = lerp(H * 0.27, -H * 0.5, up), sag = clamp(u / 0.45), rx = W * (tall ? 0.5 : 0.5), ry = lerp(H * 0.68, H * 0.7, spring(age - 0.5, 5, 2)), pulse = u < 0.93 ? beat(t, 1.1 + u * 1.7) * (1 - u) : 0, bx = W * 0.5 + W * 0.02 * Math.sin(t * 0.8);
      paper(g, env, t, NIGHT, { floor: 0.82 }); const k1 = knot(bx - size * 0.42, y, size, 0.12), k2 = knot(bx + size * 0.42, y - H * 0.01, size, -0.12), meet = [bx, y + size * 0.84]; ribbon(g, env, k1, meet, t, { slack: 0.35 }); ribbon(g, env, k2, meet, t, { slack: 0.35, seed: 2 });
      hang(g, env, bx + size * 0.42, y - H * 0.01, size, ANOTHER, { tilt: -0.12 + 0.03 * Math.sin(t), yaw: -0.45 + 0.2 * Math.sin(t * 0.7), lean: -0.22 - 0.08 * Math.sin(t * 1.3) }); hang(g, env, bx - size * 0.42, y, size, HERS, { tilt: 0.12 + 0.03 * Math.sin(t + 1), yaw: 0.45 + 0.2 * Math.sin(t * 0.7), lean: 0.22 + 0.08 * Math.sin(t * 1.3) });
      hang(g, env, rx, ry, size * (tall ? 1.1 : 1), HIS, { air: lerp(0.7, 0.05, sag), tilt: 0.3 * clamp(spring(age - 0.5, 5, 2)), sx: 1 + 0.05 * pulse, sy: 0.92 + 0.07 * pulse, jig: 0.008 * pulse, off: size * 0.04, dark: 0.6 });
      flush(g); const f = g.createRadialGradient(rx, ry, size * 0.3, rx, ry, Math.hypot(W, H) * lerp(1.1, 0.42, u)); f.addColorStop(0, "rgba(14,16,18,0)"); f.addColorStop(1, `rgba(14,16,18,${0.9 * u})`); g.fillStyle = f; g.fillRect(-W * 0.2, -H * 0.2, W * 1.4, H * 1.4); const last = clamp((u - 0.93) / 0.07); if (last) { g.fillStyle = `rgba(14,16,18,${last})`; g.fillRect(-W * 0.2, -H * 0.2, W * 1.4, H * 1.4); }
    };
  }

  // Every balloon in the room feels every word: a quiver through the foil, and a nudge.
  const felt = (scene) => (env, words, shot) => {
    const draw = scene(env, words, shot);
    return (g, t, age) => { pace(); kick = ring = 0; for (const w of words) { const s = t - w.start; if (s > 0 && s < 2) { kick += Math.exp(-s * 4.5); ring += Math.exp(-s * 2.6) * Math.sin(s * 9.5); } } kick = Math.min(1.4, kick); ring = clamp(ring, -1.2, 1.2); draw(g, t, age); flush(g); };
  };

  /* ---------- The film ---------- */

  function script({ lines, duration }) {
    total = Math.max(30, duration);
    if (globalThis.document) warm();
    const shots = [], add = (s) => { const prev = shots[shots.length - 1]; if (prev && s.from <= prev.from) s.from = prev.from + 0.05; s.wipe = "cut"; s.thing = s.words.map((w) => w.text).join(" "); shots.push(s); }; // `thing`: get each of these ready beforehand
    const count = {}, nth = (k) => (count[k] = (count[k] ?? -1) + 1), LABEL = "No Other Heart";
    const wait = (from, until) => { const parts = [["alone", SUN], ["rise", CREAM], ["others", BLUE]], n = Math.max(1, Math.round((until - from) / 6.6)); for (let k = 0; k < n; k++) { const [scene, way] = parts[nth("wait") % 3]; add({ from: from + ((until - from) * k) / n, until: from + ((until - from) * (k + 1)) / n, scene, way, words: [], label: LABEL, n: 0 }); } };
    // Whole lines again, however they arrived.
    const whole = []; lines.forEach((l, i) => { const prev = whole[whole.length - 1], key = l.line ?? i; if (!l.words.length) return; const words = l.words.map((w) => ({ ...w, act: undefined })); if (prev && prev.key === key) { prev.words[prev.words.length - 1].space = true; prev.words.push(...words); prev.end = l.end; } else whole.push({ key, words, end: l.end, label: l.label, chorus: l.chorus }); });
    const PLOT = [[/belongs? to/, "another", [BLUE, CREAM, NIGHT]], [/no other heart/, "others", [SUN, RED, NIGHT]], [/wrong/, "wrong", [BLUE], /^to$/i, "help"], [/stubborn/, "stubborn", [CREAM], /^rambl/i, "ramble"], [/sparkle/, "shine", [NIGHT], /^right$/i, "shine"], [/lover boy/, "lover", [SUN, BLUE], /^lover$/i, "lover"], [/lose/, "lose", [BLUE, CREAM]], [/\blow\b/, "low", [BLUE]], [/place to go/, "hop", [CREAM]], [/you down/, "down", [SUN]]];
    whole.forEach((l, i) => {
      const next = whole[i + 1], text = l.words.map((w) => w.text).join(" ").toLowerCase(), [, scene, ways, cut, then] = PLOT.find(([re]) => re.test(text)) || [0, "ask", [CREAM, BLUE, SUN]], start = l.words[0].start, k = cut ? l.words.findIndex((w, j) => j && cut.test(w.text)) : -1, way = ways[nth(`way ${scene}`) % ways.length];
      if (!i && start > 5) wait(0, start - 0.2);
      const until = next ? next.words[0].start - 0.2 : duration, base = { label: l.label, chorus: l.chorus }, show = (scene, words, from, until) => add({ ...base, from: Math.max(0, from), until, scene, way, words, n: nth(scene) });
      if (k > 0) { const at = l.words[k].start - 0.13; show(scene, l.words.slice(0, k), start - 0.2, at); show(then, l.words.slice(k), at, until); } else show(scene, l.words, start - 0.2, until);
      if (next && next.words[0].start - l.end > 7) wait(l.end + 1.8, next.words[0].start - 0.2);
      if (!next && duration - l.end > 3) add({ from: l.end + 0.7, until: duration, scene: "dusk", way: NIGHT, words: [], label: LABEL });
    });
    return shots;
  }

  return {
    id: "heart", name: "No Other Heart",
    match: (title, artists) => /^no other heart\b/i.test(title) && artists.some((a) => /^mac demarco$/i.test(a)),
    casts: [{ loud: [ROUND], voice: HAND, odd: ROUND }],
    hits: ["slam"], knock: 0, shout: 0, gusto: 0, grit: 0.3, ways: [CREAM, BLUE, SUN, RED, NIGHT], wipes: ["cut"], odds: {}, titles: ["rise"],
    photos: [], inks: INKS, scenes: Object.fromEntries(Object.entries({ alone, rise, ask, low, hop, down, lover, shine, lose, another, others, wrong, help, stubborn, ramble, dusk }).map(([k, f]) => [k, felt(f)])), script,
  };
});
