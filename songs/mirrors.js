// "mirrors demo" by overtonight throwaways. Somebody takes down every mirror in the house, so the song
// plays inside an old video game, in the cold lilac of the "SWAT" cover, and the words hang in real mirrors
// that come off the wall one by one. Whoever is singing is the small violet flame from the same cover:
// that's all the mirrors ever show of them. The last chorus is slowed down, so the game starts to lag.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp, TAU, dice } = kit;

  // Measured from the covers.
  const BLACK = "#0b090c", SLATE = "#61616f", STONE = "#9f9da7", LILAC = "#bab5c6", PALE = "#dedbe4", VIOLET = "#7976de";
  const [HOUSE, OUT, WHITE] = [0, 1, 2];
  const INKS = [
    { ground: BLACK, hero: PALE, a: VIOLET, b: SLATE, mode: "source-over" },
    { ground: STONE, hero: BLACK, a: VIOLET, b: PALE, mode: "source-over" },
    { ground: "#ffffff", hero: BLACK, a: VIOLET, b: LILAC, mode: "source-over" },
  ];
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, land = (u) => 1 - (1 - clamp(u)) ** 3, fract = (x) => x - Math.floor(x);
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const spell = (w) => (w.sung ?? w.text).toLowerCase().replace(/[.,;:"“”()]/g, "");

  /* ---------- Sums ---------- */

  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
  const mix = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));
  // Where a thing stands: moved, turned (about y, then x, then z) and sized.
  function stand(x, y, z, { ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
    const a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx), e = Math.cos(rz), f = Math.sin(rz);
    return new Float32Array([(a * e + b * d * f) * sx, c * f * sx, (a * d * f - b * e) * sx, 0, (b * d * e - a * f) * sy, c * e * sy, (b * f + a * d * e) * sy, 0, b * c * sz, -d * sz, a * c * sz, 0, x, y, z, 1]);
  }
  function eyeOf({ at, to, roll = 0, up = [0, 1, 0] }) {
    const f = unit(sub(to, at)); let s = unit(cross(f, up)), u = cross(s, f);
    if (roll) { const c = Math.cos(roll), n = Math.sin(roll), s0 = s; s = s.map((x, i) => x * c + u[i] * n); u = u.map((x, i) => x * c - s0[i] * n); }
    return new Float32Array([s[0], u[0], -f[0], 0, s[1], u[1], -f[1], 0, s[2], u[2], -f[2], 0, -dot(s, at), -dot(u, at), dot(f, at), 1]);
  }
  // The angle is across the shorter side of the screen, so a phone sees the same things as a desk.
  function lens(fov, aspect, near = 0.05, far = 60) {
    const k = 1 / Math.tan(fov / 2), x = aspect > 1 ? k / aspect : k, y = aspect > 1 ? k : k * aspect;
    return new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
  }
  // Everything as seen behind a mirror through `p` that faces `n`.
  function flipped(p, n) {
    const d = dot(p, n), [x, y, z] = n;
    return new Float32Array([1 - 2 * x * x, -2 * x * y, -2 * x * z, 0, -2 * x * y, 1 - 2 * y * y, -2 * y * z, 0, -2 * x * z, -2 * y * z, 1 - 2 * z * z, 0, 2 * d * x, 2 * d * y, 2 * d * z, 1]);
  }

  /* ---------- The console ---------- */

  const VERT = `attribute vec3 p; attribute vec2 u; attribute vec3 n; uniform mat4 V, P, M; uniform vec2 R; uniform vec4 lamp, plane, S; uniform vec3 amb, lampc; uniform vec2 fogs; uniform float own;
    varying vec2 v; varying vec3 c; varying float f, d;
    void main() { vec4 w = M * vec4(p, 1.); w /= w.w; vec4 q = P * V * w; if (q.w > 0.) q.xy = floor(q.xy / q.w * R * .5 + .5) / (R * .5) * q.w; gl_Position = q;
      vec3 l = lamp.xyz - w.xyz; float r = length(l) + .001; vec3 N = normalize(mat3(M) * n + vec3(1e-5)); float k = .35 + .65 * abs(dot(N, l / r));
      c = own > .5 ? n : amb + lampc * lamp.w * k / (1. + r * r * .42); d = dot(vec4(w.xyz, 1.), plane); f = clamp((q.w - fogs.x) / (fogs.y - fogs.x), 0., 1.); v = u * S.xy + S.zw; }`;
  const FRAG = `precision mediump float; varying vec2 v; varying vec3 c; varying float f, d; uniform sampler2D T; uniform vec4 tint; uniform vec3 fog; uniform float emit, add, cut;
    float bay(vec2 p) { vec2 a = floor(mod(p, 4.)), b = floor(a / 2.); a = mod(a, 2.); return (4. * mod(2. * a.x + 3. * a.y, 4.) + mod(2. * b.x + 3. * b.y, 4.)) / 16.; }
    void main() { if (d < 0.) discard; vec4 t = texture2D(T, v) * tint; if (t.a < cut) discard; vec3 k = t.rgb * mix(c, vec3(1.), emit); k = mix(k, add > .5 ? vec3(0.) : fog, f);
      k = floor(k * 34. + bay(gl_FragCoord.xy)) / 34.; gl_FragColor = vec4(k * t.a, add > .5 ? 0. : t.a); }`;

  let G = null, broken = false;
  function machine() {
    if (G || broken) return G;
    try {
      const c = canvas(64, 64), l = c.getContext("webgl", { alpha: false, antialias: false, depth: true, stencil: true, preserveDrawingBuffer: false });
      if (!l) { broken = true; return null; }
      const pr = l.createProgram();
      for (const [kind, src] of [[l.VERTEX_SHADER, VERT], [l.FRAGMENT_SHADER, FRAG]]) { const s = l.createShader(kind); l.shaderSource(s, src); l.compileShader(s); l.attachShader(pr, s); }
      ["p", "u", "n"].forEach((a, i) => l.bindAttribLocation(pr, i, a)); l.linkProgram(pr);
      if (!l.getProgramParameter(pr, l.LINK_STATUS)) { broken = true; return null; }
      l.useProgram(pr); for (const i of [0, 1, 2]) l.enableVertexAttribArray(i);
      const at = {}; for (const k of ["V", "P", "M", "R", "lamp", "plane", "S", "amb", "lampc", "fogs", "own", "tint", "fog", "emit", "add", "cut"]) at[k] = l.getUniformLocation(pr, k);
      c.addEventListener("webglcontextlost", () => { if (G && G.l === l) G = null; });
      G = { c, l, at, mesh: new Map(), tex: new Map(), said: new Map(), loose: l.createBuffer(), now: null };
    } catch { broken = true; }
    return G;
  }

  const face4 = (a, b, c, d, n, u = [0, 0, 1, 0, 1, 1, 0, 1]) => [a, b, c, a, c, d].flatMap((p, i) => { const k = [0, 1, 2, 0, 2, 3][i]; return [...p, u[k * 2], u[k * 2 + 1], ...n]; });
  // Corners of a mirror: a rectangle with its corners cut off.
  const OCT = [[-0.28, -0.5], [0.28, -0.5], [0.5, -0.36], [0.5, 0.36], [0.28, 0.5], [-0.28, 0.5], [-0.5, 0.36], [-0.5, -0.36]];
  const MESH = {
    shard: () => [[-0.5, -0.42], [0.5, -0.2], [-0.06, 0.55]].flatMap(([x, y]) => [x, y, 0, x + 0.5, y + 0.5, 0, 0, 1]),
    card: () => face4([-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0], [0, 0, 1]),
    // Big surfaces are cut into squares, because light only lands on corners.
    sheet: () => { const o = [], n = 14; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i / n, b = j / n, c = (i + 1) / n, d = (j + 1) / n; o.push(...face4([a - 0.5, b - 0.5, 0], [c - 0.5, b - 0.5, 0], [c - 0.5, d - 0.5, 0], [a - 0.5, d - 0.5, 0], [0, 0, 1], [a, b, c, b, c, d, a, d])); } return o; },
    box: () => { const o = []; for (const [n, r, u] of [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]]) { const q = (a, b) => [0, 1, 2].map((i) => (n[i] + r[i] * a + u[i] * b) / 2); o.push(...face4(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), n)); } return o; },
    glass: () => OCT.flatMap((a, i) => { const b = OCT[(i + 1) % 8]; return [[0, 0], a, b].flatMap(([x, y]) => [x, y, 0, x + 0.5, y + 0.5, 0, 0, 1]); }),
    frame: () => OCT.flatMap((a, i) => { // three rings of corners: glass edge, crest, wall
      const b = OCT[(i + 1) % 8], ring = (p, k, z) => [p[0] * k, p[1] * k, z], o = [], mid = unit([a[0] + b[0], a[1] + b[1], 0]);
      for (const [k0, z0, k1, z1, s] of [[0.97, 0.01, 1.06, 0.075, -1], [1.06, 0.075, 1.17, 0, 1]]) o.push(...face4(ring(a, k0, z0), ring(b, k0, z0), ring(b, k1, z1), ring(a, k1, z1), unit([mid[0] * s, mid[1] * s, 0.8]), [i / 2, s < 0 ? 0 : 0.5, i / 2 + 0.5, s < 0 ? 0 : 0.5, i / 2 + 0.5, s < 0 ? 0.5 : 1, i / 2, s < 0 ? 0.5 : 1]));
      return o; }),
    shaft: () => { const o = [], n = 12, m = 10; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = (a, y) => [Math.cos((a / n) * TAU), y - 1, Math.sin((a / n) * TAU)], k = ((i + 0.5) / n) * TAU; o.push(...face4(p(i, j / m), p(i + 1, j / m), p(i + 1, (j + 1) / m), p(i, (j + 1) / m), [-Math.cos(k), 0, -Math.sin(k)], [i / 3, j, (i + 1) / 3, j, (i + 1) / 3, j + 1, i / 3, j + 1])); } return o; },
    hoop: () => { const o = [], n = 14, m = 7, p = (i, j) => { const a = (i / n) * TAU, b = (j / m) * TAU, r = 0.5 + 0.075 * Math.cos(b); return [r * Math.cos(a), r * Math.sin(a), 0.1 * Math.sin(b)]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = ((i + 0.5) / n) * TAU, b = ((j + 0.5) / m) * TAU; o.push(...face4(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)], [i / n, j / m, (i + 1) / n, j / m, (i + 1) / n, (j + 1) / m, i / n, (j + 1) / m])); } return o; },
  };
  function mesh(name) {
    const { l } = G; let m = G.mesh.get(name);
    if (!m) { const data = new Float32Array(MESH[name]()); m = { b: l.createBuffer(), n: data.length / 8 }; l.bindBuffer(l.ARRAY_BUFFER, m.b); l.bufferData(l.ARRAY_BUFFER, data, l.STATIC_DRAW); G.mesh.set(name, m); }
    return m;
  }

  /* ---------- Textures ---------- */

  const fuzz = (seed, n) => { const roll = dice(seed), v = Array.from({ length: n * n }, () => roll()); return (x, y) => { x = fract(x) * n; y = fract(y) * n; const i = Math.floor(x), j = Math.floor(y), a = ease(x - i), b = ease(y - j), q = (p, r) => v[(r % n) * n + (p % n)]; return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); }; };
  // A small tile, painted a point at a time. `at(x, y)` gives a brightness, or a colour.
  function tile(size, dark, light, at) {
    const c = canvas(size, size), g = c.getContext("2d"), pic = g.createImageData(size, size), a = rgb(dark), b = rgb(light);
    for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i += 4) { const k = clamp(at(x / size, y / size)); for (let j = 0; j < 3; j++) pic.data[i + j] = 255 * lerp(a[j], b[j], k); pic.data[i + 3] = 255; }
    g.putImageData(pic, 0, 0); return c;
  }
  const TILES = {
    plain: () => tile(4, "#ffffff", "#ffffff", () => 1),
    // Faded stripes with a small diamond, and years of dust.
    paper: () => { const a = fuzz(3, 8), b = fuzz(4, 32); return tile(128, "#55545f", "#cfccd6", (x, y) => { const s = fract(x * 4), d = Math.abs(fract(x * 4 + 0.5) - 0.5) + Math.abs(fract(y * 4 + Math.floor(x * 4 + 0.5) * 0.5) - 0.5); return 0.44 + (s < 0.5 ? 0.12 : 0) + (d < 0.13 ? 0.24 : d < 0.17 ? -0.12 : 0) + (a(x, y) - 0.5) * 0.3 + (b(x, y) - 0.5) * 0.16; }); },
    boards: () => { const a = fuzz(5, 16), b = fuzz(6, 32); return tile(128, "#15131a", "#7e7a8c", (x, y) => { const k = Math.floor(x * 6), e = fract(x * 6), end = fract(y + k * 0.37); return (e < 0.06 || end < 0.012 ? 0.04 : 0.36 + 0.13 * Math.sin(k * 7.1)) + (a(x * 0.8 + k * 0.21, y * 0.12 + k * 0.3) - 0.5) * 0.4 + (b(x, y) - 0.5) * 0.15; }); },
    // The ground the creature on the cover stands on.
    stone: () => { const a = fuzz(7, 6), b = fuzz(8, 16), d = fuzz(9, 48); return tile(128, "#5a5a6b", "#d3cfdc", (x, y) => 0.5 + (a(x, y) - 0.5) * 0.4 + (b(x * 0.5, y) - 0.5) * 0.5 + (d(x * 0.5, y) - 0.5) * 0.34); },
    bricks: () => { const a = fuzz(10, 16); return tile(128, "#17151c", "#9592a4", (x, y) => { const r = Math.floor(y * 4), e = fract(x * 3 + r * 0.5), f = fract(y * 4); return (e < 0.05 || f < 0.09 ? 0.05 : 0.42 + 0.16 * Math.sin(r * 5 + Math.floor(x * 3 + r * 0.5) * 9)) + (a(x, y) - 0.5) * 0.5; }); },
    lacquer: () => { const a = fuzz(11, 8); return tile(64, "#060507", "#59566a", (x, y) => 0.2 + 0.5 * Math.max(0, Math.sin(y * TAU * 2)) ** 6 + (a(x, y) - 0.5) * 0.25); },
    cloth: () => { const a = fuzz(12, 8), b = fuzz(13, 32), e = (v) => Math.min(v, 1 - v); return tile(128, "#100e13", "#85819a", (x, y) => { const edge = Math.min(e(x), e(y)); return 0.36 + 0.2 * ease(edge / 0.22) + (edge < 0.035 ? 0.22 : 0) + ((Math.floor(x * 64) + Math.floor(y * 64)) % 2 ? 0.05 : 0) + (a(x, y) - 0.5) * 0.22 + (b(x, y) - 0.5) * 0.12; }); },
    gold: () => tile(32, "#a8721c", "#fff3b0", (x, y) => 0.4 + 0.6 * Math.max(0, Math.sin(y * TAU + 1)) ** 2),
    // What the sky does in games of that age: two clouds, repeated.
    sky: () => { const a = fuzz(14, 4), b = fuzz(15, 12); return tile(128, "#15121d", "#6a6796", (x, y) => ease(a(x, y) * 1.1 - 0.25) * 0.6 + (b(x, y) - 0.5) * 0.3); },
    // Far away: other people's windows, some of them still lit.
    city: () => { const c = canvas(256, 64), g = c.getContext("2d"), roll = dice(21); for (const [tone, low, high] of [["#2a2837", 20, 54], ["#18161f", 8, 36]]) for (let x = 0; x < 256;) { const w = 7 + Math.floor(roll() * 15), h = Math.floor(low + (high - low) * roll() ** 1.7), y = 64 - h; g.fillStyle = tone; g.fillRect(x, y, Math.min(w, 256 - x), h); if (roll() < 0.3) g.fillRect(x + (w >> 1), y - 5, 1, 5); for (let i = x + 2; i < Math.min(x + w - 1, 255); i += 2) for (let j = y + 2; j < 63; j += 3) if (roll() < 0.17) { g.fillStyle = roll.pick ? ["#a9a6ee", "#dedbe4", "#e8c88a", "#7976de"][Math.floor(roll() * 4)] : "#a9a6ee"; g.fillRect(i, j, 1, 1); } x += w + (roll() < 0.25 ? 3 : 0); } return c; },
    hills: () => { const c = canvas(256, 64), g = c.getContext("2d"); for (const [tone, top, k, f] of [["#8d8b9c", 26, 13, 1], ["#757385", 12, 8, 2]]) { g.fillStyle = tone; for (let x = 0; x < 256; x++) { const a = (x / 256) * TAU, h = Math.round(top + k * (0.5 * Math.sin(a * f + 1) + 0.35 * Math.sin(a * 3 * f) + 0.3 * Math.abs(Math.sin(a * 5 * f + 2)))); g.fillRect(x, 64 - h, 1, h); } } return c; },
    cloud: () => { const a = fuzz(16, 4), b = fuzz(17, 16); return tile(128, "#8b899a", "#dcdae4", (x, y) => ease(a(x, y) * 1.3 - 0.2) * 0.75 + (b(x, y) - 0.5) * 0.35); },
    crack: () => { const c = canvas(256, 256), g = c.getContext("2d"), roll = dice(33), arms = []; g.strokeStyle = "#fff"; g.lineCap = "round"; for (let i = 0; i < 17; i++) { let a = (i / 17) * TAU + (roll() - 0.5) * 0.3, x = 124, y = 132; const arm = [[x, y]]; for (let k = 0; k < 6; k++) { a += (roll() - 0.5) * 0.45; const d = 14 + roll() * 24; x += Math.cos(a) * d; y += Math.sin(a) * d; arm.push([x, y]); } arms.push(arm); g.lineWidth = i % 3 ? 1.3 : 2.4; g.beginPath(); arm.slice(0, 3 + Math.floor(roll() * 5)).forEach(([p, q], k) => (k ? g.lineTo(p, q) : g.moveTo(p, q))); g.stroke(); } g.lineWidth = 1.2; for (let k = 1; k < 5; k++) for (let i = 0; i < 17; i++) if (roll() < 0.62 - k * 0.1) { g.beginPath(); g.moveTo(...arms[i][k]); g.lineTo(...arms[(i + 1) % 17][k]); g.stroke(); } return c; },
    spark: () => { const c = canvas(16, 16), g = c.getContext("2d"), f = g.createRadialGradient(8, 8, 0, 8, 8, 8); f.addColorStop(0, "#fff"); f.addColorStop(0.45, "rgba(255,255,255,0.55)"); f.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = f; g.fillRect(0, 0, 16, 16); return c; },
  };
  function load(src, repeat, old) {
    const { l } = G, t = old || l.createTexture(); l.bindTexture(l.TEXTURE_2D, t); l.pixelStorei(l.UNPACK_FLIP_Y_WEBGL, true); l.pixelStorei(l.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    l.texImage2D(l.TEXTURE_2D, 0, l.RGBA, l.RGBA, l.UNSIGNED_BYTE, src);
    const w = repeat ? l.REPEAT : l.CLAMP_TO_EDGE; l.texParameteri(l.TEXTURE_2D, l.TEXTURE_WRAP_S, w); l.texParameteri(l.TEXTURE_2D, l.TEXTURE_WRAP_T, w);
    l.texParameteri(l.TEXTURE_2D, l.TEXTURE_MAG_FILTER, l.LINEAR); if (repeat) l.generateMipmap(l.TEXTURE_2D); l.texParameteri(l.TEXTURE_2D, l.TEXTURE_MIN_FILTER, repeat ? l.LINEAR_MIPMAP_NEAREST : l.LINEAR);
    return t;
  }
  function skin(name) { let t = G.tex.get(name); if (!t) G.tex.set(name, (t = load(TILES[name](), !["spark", "crack"].includes(name)))); return t; }

  /* ---------- Lettering ---------- */

  // The covers are set in Arial, blown up until it goes soft. This is its free twin.
  const FACE = '"arimo", Arial, Helvetica, sans-serif';
  let pen = null; const widths = new Map();
  const wide = (s) => { let w = widths.get(s); if (w === undefined) { pen ||= canvas(1, 1).getContext("2d"); pen.font = `100px ${FACE}`; w = pen.measureText(s).width / 100; if (widths.size > 600) widths.clear(); widths.set(s, w); } return w; };
  const forget = () => { widths.clear(); if (G) { for (const o of G.said.values()) G.l.deleteTexture(o.t); G.said.clear(); } };
  // A word on a card of its own, in white, to be tinted. `wide` is its width for a height of 1.
  function word(s) {
    let o = G.said.get(s);
    if (!o) {
      const px = 72, w = Math.min(1000, Math.ceil(wide(s) * px + 18)), c = canvas(w, 96), g = c.getContext("2d"); g.font = `${px}px ${FACE}`; g.textBaseline = "alphabetic"; g.textAlign = "center"; g.fillStyle = g.strokeStyle = "#fff"; g.lineWidth = 5; g.lineJoin = "round";
      const k = Math.min(1, (w - 12) / (wide(s) * px)); g.translate(w / 2, 69); g.scale(k, 1); g.strokeText(s, 0, 0); g.fillText(s, 0, 0);
      if (G.said.size > 160) { const [k0, v] = G.said.entries().next().value; G.l.deleteTexture(v.t); G.said.delete(k0); }
      G.said.set(s, (o = { t: load(c, false), wide: w / 96 }));
    }
    return o;
  }
  // Split a line into `n` rows of about the same length, without changing the order.
  function rowsOf(words, n) {
    const len = words.map((w) => spell(w).length + 1), total = len.reduce((a, b) => a + b, 0), rows = [[]]; let run = 0;
    words.forEach((w, i) => { if (rows[rows.length - 1].length && rows.length < n && run + len[i] / 2 > (total * rows.length) / n) rows.push([]); rows[rows.length - 1].push(w); run += len[i]; });
    return rows;
  }
  // Rows set to the same width, one above the other, centred on nothing. Each word gets its place and size.
  function block(rows, width, { most = 1, gap = 0.02, high = 9 } = {}) {
    const sizes = rows.map((r) => Math.min(most, width / r.reduce((a, w) => a + wide(spell(w)) * 0.75 + 0.3, -0.1))), total = sizes.reduce((a, b) => a + b * 0.86 + gap, 0), k = Math.min(1, high / total), out = []; let y = (total * k) / 2;
    rows.forEach((r, i) => { const s = sizes[i] * k, full = r.reduce((a, w) => a + wide(spell(w)) * 0.75 + 0.3, -0.3) * s; let x = -full / 2; y -= s * 0.43; for (const w of r) { const ww = wide(spell(w)) * 0.75 * s; out.push({ w, s: spell(w), x: x + ww / 2, y, size: s, row: i }); x += ww + 0.3 * s; } y -= s * 0.43 + gap * k; });
    return out;
  }
  // Neighbours joined until each lasts long enough to be read.
  function chunks(words, span = 0.34) {
    const o = [];
    for (const w of words) { const last = o[o.length - 1]; if (last && w.start - last[0].start < span) last.push(w); else o.push([w]); }
    if (o.length > 1 && o[o.length - 1].length === 1 && spell(o[o.length - 1][0]).length < 3) o.splice(-2, 2, o[o.length - 2].concat(o[o.length - 1]));
    return o;
  }
  // How a word lands: [is it there, size, knock that dies away].
  const pop = (t, at) => { const u = t - at + 0.05; if (u < 0) return [false, 0, 0]; return [true, 1 + 0.42 * (1 - land(u / 0.09)) - 0.09 * Math.exp(-u * 9) * Math.sin(u * 30), Math.exp(-u * 7)]; };
  // A held word is written for as long as it's sung.
  const said = (w, t) => (w.over > 0.08 && !w.run ? clamp((1 + ((spell(w).length - 1) * (t - w.start)) / w.over) / spell(w).length) : w.run ? clamp(0.35 + (0.65 * (t - w.start)) / Math.max(0.2, (w.end - w.start) * 0.8)) : 1);

  /* ---------- Drawing ---------- */

  let list = [];
  const put = (m, tex, M, o = {}) => list.push({ m, tex, M, ...o });
  // Letters with a side to them: the same card, again and again, darker at the back.
  function letters(s, x, y, z, size, { tint = PALE, side = "#2a2736", deep = 0.16, emit = 0.75, alpha = 1, part = 1, layers = 6, thin = 0.42, on = null, ...turn } = {}) {
    const o = word(s), a = rgb(tint), b = rgb(side), { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1 } = turn, w = o.wide * size, base = on ? mul(on, stand(x, y, z, { rx, ry, rz })) : stand(x, y, z, { rx, ry, rz }), crop = part < 1 ? stand((-w * (1 - part)) / 2, 0, 0, { sx: w * part * sx, sy: size * sy }) : stand(0, 0, 0, { sx: w * sx, sy: size * sy });
    for (let i = layers; i >= 0; i--) { const back = i / Math.max(1, layers), c = i ? b.map((v) => v * (1 - back * 0.45)) : a, m = mul(base, crop); m[12] -= base[8] * back * deep * size; m[13] -= base[9] * back * deep * size; m[14] -= base[10] * back * deep * size; put("card", o.t, m, { tint: [...c, alpha], emit: i ? emit * 0.5 : emit, cut: thin, S: [part, 1, 0, 0], soft: alpha < 1, cast: !i && alpha > 0.6 }); }
  }
  // The flame. It sits in a ball, and changes shape with its mood, like the ones over the heads of creatures in that game.
  const SHAPES = {
    ball: Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i % 17) / 17) * 0.36; return [Math.cos(a) * r, Math.sin(a) * r * 0.8 - 0.1]; }),
    ask: [...Array.from({ length: 42 }, (_, i) => { const a = lerp(2.9, -1.25, i / 41); return [Math.cos(a) * 0.4, 0.46 + Math.sin(a) * 0.4]; }), ...Array.from({ length: 16 }, (_, i) => [0.11 * (1 - i / 9 > 0 ? 1 - i / 9 : 0), 0.08 - i * 0.026]), ...Array.from({ length: 10 }, (_, i) => [Math.cos(i * 0.63) * 0.05, -0.66 + Math.sin(i * 0.63) * 0.05])],
    hey: [...Array.from({ length: 22 }, (_, i) => [((i % 3) - 1) * 0.06 * (0.5 + i / 22), -0.24 + (i / 22) * 1.05]), ...Array.from({ length: 8 }, (_, i) => [Math.cos(i * 0.8) * 0.06, -0.62 + Math.sin(i * 0.8) * 0.06])],
    heart: Array.from({ length: 68 }, (_, i) => { const a = (i / 68) * TAU; return [0.052 * 16 * Math.sin(a) ** 3 * 0.66, 0.036 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]; }),
  };
  let fires = [];
  // How hard the voice is hitting right now, how long this shot has been up and how long it has left.
  let loud = 0, fresh = 9, left = 9;
  function fire(x, y, z, size, t, { form = "ball", from = "ball", turn = 1, power = 1, hue = VIOLET } = {}) { size *= 1 + 0.24 * loud; if (power > 0.01) fires.push({ x, y: y + 0.05 * size * loud, z, size, t, form, from, turn, power, hue }); }
  // Little cards facing the camera, one buffer for the lot.
  function kindle(V, motes) {
    const right = [V[0], V[4], V[8]], up = [V[1], V[5], V[9]], data = [];
    for (const f of fires) {
      const A = SHAPES[f.from], B = SHAPES[f.form], N = f.form === "ball" ? 34 : 68, u = ease(f.turn), hot = [1, 0.93, 0.98], cold = rgb(f.hue), thin = f.form === "ball" && u > 0.5 ? 1 : 0.62;
      for (let i = 0; i < N; i++) {
        const a = A[i % A.length], b = B[i % B.length], age = fract(f.t * (1.15 + 0.12 * (i % 5)) + i * 0.377), wave = Math.sin(f.t * 5 + i * 1.9 + age * 5) * (thin === 1 ? 0.09 : 0.03) * age, rise = age * 0.95 * (thin === 1 ? 1 : 0.16);
        const px = (lerp(a[0], b[0], u) * (1 - 0.45 * age * thin) + wave) * f.size, py = (lerp(a[1], b[1], u) + rise) * f.size, r = f.size * (0.27 - 0.17 * age) * (thin === 1 ? 1 : 0.66), k = f.power * (1 - age) ** 1.2 * (thin === 1 ? 0.46 : 0.4), heat = clamp(0.95 - age * 2.7 + (thin === 1 ? 0 : 0.1)), c = cold.map((v, j) => lerp(v, hot[j], heat) * k);
        const q = (dx, dy) => [f.x + right[0] * (px + dx) + up[0] * (py + dy), f.y + right[1] * (px + dx) + up[1] * (py + dy), f.z + right[2] * (px + dx) + up[2] * (py + dy)];
        data.push(...face4(q(-r, -r), q(r, -r), q(r, r), q(-r, r), c));
      }
    }
    // Dust in the light, close to the camera.
    if (motes) for (let i = 0; i < 46; i++) {
      const t = motes.t, m = motes.at, q = (k, o, w) => m[k] - w / 2 + fract(o - m[k] / w) * w, x = q(0, i * 0.618 + t * 0.012 * (1 + (i % 3)), 4.6), y = q(1, i * 0.367 + t * 0.009 * ((i % 5) - 1), 3.2), z = q(2, i * 0.237 + t * 0.01, 4.6), s = 0.006 + 0.008 * fract(i * 0.77), k = motes.much * (0.4 + 0.6 * Math.abs(Math.sin(t * 0.9 + i * 2.1))), c = [0.72 * k, 0.7 * k, 0.86 * k], e = (dx, dy) => [x + right[0] * dx + up[0] * dy, y + right[1] * dx + up[1] * dy, z + right[2] * dx + up[2] * dy];
      data.push(...face4(e(-s, -s), e(s, -s), e(s, s), e(-s, s), c));
    }
    return data.length ? new Float32Array(data) : null;
  }

  // Draw what's on the list. Each mirror is { x, y, z, ry, rx, rz, w, h, dim } and shows the room again, for real.
  function shot(env, t, cam, { mirrors = [], lamp = [0, 2, 2], power = 1, glow = "#e4e1ea", amb = 0.3, fog = BLACK, fogs = [4, 14], fov = 0.87, shade = [], motes = 0.5, lunge = 0.12 } = {}) {
    power *= 0.86 + 0.24 * loud; fov *= 1 + 0.2 * Math.exp(-fresh * 8) - lunge * ease(1 - left / 0.2);
    const { l, at } = G, { w, h } = env.low; if (G.c.width !== w || G.c.height !== h) { G.c.width = w; G.c.height = h; }
    const P = lens(cam.fov || fov, w / h), V = eyeOf(cam), F = rgb(fog);
    l.viewport(0, 0, w, h); l.disable(l.CULL_FACE); l.enable(l.DEPTH_TEST); l.depthFunc(l.LEQUAL); l.enable(l.BLEND); l.blendFunc(l.ONE, l.ONE_MINUS_SRC_ALPHA); l.disable(l.STENCIL_TEST); l.colorMask(true, true, true, true); l.depthMask(true); l.stencilMask(255);
    l.clearColor(...F, 1); l.clearStencil(0); l.clear(l.COLOR_BUFFER_BIT | l.DEPTH_BUFFER_BIT | l.STENCIL_BUFFER_BIT);
    l.uniformMatrix4fv(at.P, false, P); l.uniform2f(at.R, w, h); l.uniform4f(at.lamp, ...lamp, power * 2.1); l.uniform3f(at.lampc, ...rgb(glow)); l.uniform3f(at.amb, amb * 0.97, amb * 0.95, amb * 1.06); l.uniform3f(at.fog, ...F); l.uniform2f(at.fogs, ...fogs);
    const one = (o) => {
      const buf = o.loose ? G.loose : mesh(o.m).b; l.bindBuffer(l.ARRAY_BUFFER, buf); l.vertexAttribPointer(0, 3, l.FLOAT, false, 32, 0); l.vertexAttribPointer(1, 2, l.FLOAT, false, 32, 12); l.vertexAttribPointer(2, 3, l.FLOAT, false, 32, 20);
      l.bindTexture(l.TEXTURE_2D, typeof o.tex === "string" ? skin(o.tex) : o.tex); l.uniformMatrix4fv(at.M, false, o.M); l.uniform4f(at.tint, ...(o.tint || [1, 1, 1, 1])); l.uniform1f(at.emit, o.emit || 0); l.uniform1f(at.cut, o.cut || 0); l.uniform1f(at.add, o.add ? 1 : 0); l.uniform1f(at.own, o.loose ? 1 : 0); l.uniform4f(at.S, ...(o.S || [1, 1, 0, 0])); l.uniform2f(at.fogs, ...(o.fogs || fogs));
      l.depthMask(!(o.add || o.soft)); l.drawArrays(l.TRIANGLES, 0, o.loose || mesh(o.m).n);
    };
    const I = stand(0, 0, 0), solid = list.filter((o) => !o.soft), soft = list.filter((o) => o.soft), black = [];
    // Shadows: each word again, pressed flat on a floor or wall by the light. `shade` is a list of [normal, distance].
    for (const [n, d] of shade) {
      const k = dot(n, lamp) + d, a = [...n, d], L = [...lamp, 1], flat4 = new Float32Array(16); for (let c = 0; c < 4; c++) for (let q = 0; q < 4; q++) flat4[c * 4 + q] = (c === q ? k : 0) - L[q] * a[c];
      for (const o of solid) if (o.cast) { const far = dot(n, [o.M[12], o.M[13], o.M[14]]) + d + Math.abs(dot(n, [o.M[4], o.M[5], o.M[6]])) / 2; if (far < k * 0.93 && far > 0) black.push({ ...o, M: mul(flat4, o.M), tint: [0.02, 0.015, 0.05, 0.5], emit: 1, cut: 0.3, soft: true }); }
    }
    const glow4 = (view, main) => { soft.forEach(one); const f = kindle(view, main && motes ? { at: mix(cam.at, cam.to, 0.45), t, much: motes } : null); if (f) { l.bindBuffer(l.ARRAY_BUFFER, G.loose); l.bufferData(l.ARRAY_BUFFER, f, l.DYNAMIC_DRAW); one({ loose: f.length / 8, tex: "spark", M: I, add: true }); }
      l.depthMask(true);
    };
    const room = (view, plane, main) => {
      l.uniformMatrix4fv(at.V, false, view); l.uniform4f(at.plane, ...plane); solid.forEach(one);
      if (black.length) { l.enable(l.POLYGON_OFFSET_FILL); l.polygonOffset(-3, -6); black.forEach(one); l.disable(l.POLYGON_OFFSET_FILL); l.depthMask(true); }
      if (!main) glow4(view);
    };
    room(V, [0, 0, 0, 1], true);
    mirrors.forEach((m, i) => {
      const M = stand(m.x, m.y, m.z, { ry: m.ry, rx: m.rx, rz: m.rz, sx: m.w, sy: m.h }), n = unit([M[8], M[9], M[10]]), p = [m.x, m.y, m.z];
      if (dot(n, sub(cam.at, p)) <= 0.01) return;
      const pane = (o) => one({ m: m.mesh || "glass", tex: "plain", M, ...o });
      l.uniformMatrix4fv(at.V, false, V); l.uniform4f(at.plane, 0, 0, 0, 1);
      l.enable(l.STENCIL_TEST); l.stencilFunc(l.ALWAYS, i + 1, 255); l.stencilOp(l.KEEP, l.KEEP, l.REPLACE); l.colorMask(false, false, false, false); l.depthMask(false); pane({ soft: true });
      // Dig a hole in the picture there, and look through it.
      l.stencilFunc(l.EQUAL, i + 1, 255); l.stencilOp(l.KEEP, l.KEEP, l.KEEP); l.colorMask(true, true, true, true); l.depthFunc(l.ALWAYS); l.depthRange(1, 1); pane({ tint: [...F, 1], emit: 1 }); l.depthRange(0, 1); l.depthFunc(l.LEQUAL);
      room(mul(V, flipped(p, n)), [...n, -dot(n, p) - 0.004]);
      // The glass itself: a little dirty, with one streak of light.
      l.uniformMatrix4fv(at.V, false, V); l.uniform4f(at.plane, 0, 0, 0, 1); l.depthFunc(l.ALWAYS);
      pane({ tint: [...rgb(m.film || "#8d8aa6"), m.dim ?? 0.16], emit: m.emit ?? 0.8, ...(m.tex && { tex: m.tex, S: m.S }) }); l.depthFunc(l.LEQUAL); l.disable(l.STENCIL_TEST);
    });
    l.uniformMatrix4fv(at.V, false, V); l.uniform4f(at.plane, 0, 0, 0, 1); glow4(V, true);
    list = []; fires = [];
    return G.c;
  }

  const shot3 = shot; // scenes call their place in the film a shot too

  /* ---------- The screen ---------- */

  // Everything is played at the size of an old television, and blown up until it goes soft.
  let pic = null, twice = null, haze = null;
  function setUp(env) {
    if (env.low) return env.low;
    const high = Math.max(env.H, kit.screen.h), k = 264 / Math.min(env.W, high);
    return (env.low = { w: Math.round(env.W * k), h: Math.round(high * k), seen: Math.round(env.H * k), high, tall: env.W < high * 0.95 });
  }
  // `paint(c, w, h)` works in small pixels. Whatever the console drew goes underneath.
  function show(g, env, paint, world) {
    const { w, h, seen, high } = env.low; pic ||= canvas(1, 1); twice ||= canvas(1, 1);
    if (pic.width !== w || pic.height !== h) { pic.width = w; pic.height = h; twice.width = w * 2; twice.height = h * 2; }
    const c = pic.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    if (world) {
      c.drawImage(world, 0, 0); haze ||= canvas(1, 1); const hw = Math.ceil(w / 6), hh = Math.ceil(h / 6); if (haze.width !== hw || haze.height !== hh) { haze.width = hw; haze.height = hh; }
      const b = haze.getContext("2d"); b.globalCompositeOperation = "source-over"; b.drawImage(world, 0, 0, hw, hh); b.globalCompositeOperation = "multiply"; b.drawImage(world, 0, 0, hw, hh); b.drawImage(world, 0, 0, hw, hh);
      c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.2; c.imageSmoothingEnabled = true; c.drawImage(haze, 0, 0, w, h); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    } else { c.fillStyle = BLACK; c.fillRect(0, 0, w, h); }
    if (paint) { c.save(); paint(c, w, seen, h); c.restore(); }
    const d = twice.getContext("2d"); d.imageSmoothingEnabled = false; d.drawImage(pic, 0, 0, w * 2, h * 2);
    g.save(); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "low"; g.drawImage(twice, 0, 0, env.W, high); g.restore();
  }
  // Words that run on like a paragraph, as large as the box allows.
  function flow(words, w, h, { most = 90, line = 1.02 } = {}) {
    for (let size = most; ; size *= 0.94) {
      const o = []; let x = 0, y = 0, widest = 0;
      for (const q of words) { const s = (q.sung ?? q.text).toLowerCase(), ww = wide(s) * size; if (x && x + ww > w) { x = 0; y++; } o.push({ w: q, s, x, y: y * size * line, ww }); x += ww + size * 0.27; widest = Math.max(widest, x - size * 0.27); }
      if ((widest <= w && (y + 1) * size * line <= h) || size < 8) return { size, items: o, w: widest, h: (y + 1) * size * line };
    }
  }
  function print(c, s, x, y, size, { fat = 0.03, colour } = {}) { c.font = `${size}px ${FACE}`; c.textAlign = "left"; c.textBaseline = "alphabetic"; if (colour) c.fillStyle = c.strokeStyle = colour; c.lineJoin = "round"; c.lineWidth = size * fat; if (fat) c.strokeText(s, x, y + size * 0.8); c.fillText(s, x, y + size * 0.8); }
  // The box people talk in, in games. Letters arrive as they're said.
  function speech(c, words, w, seen, t, { small = false, tall }) {
    const bw = Math.round(w * (tall ? 0.9 : 0.8)), bh = Math.round(small ? seen * (tall ? 0.09 : 0.17) : seen * (tall ? 0.27 : 0.42)), x = Math.round((w - bw) / 2), y = Math.round(seen - bh - (tall ? seen * 0.09 : 10)), pad = small ? 8 : 13, f = flow(words, bw - pad * 2, bh - pad * 1.6, { most: small ? 26 : 70 });
    const open = land((t - words[0].start + 0.16) / 0.13); if (open <= 0) return;
    c.save(); c.translate(0, y + bh / 2); c.scale(1, open); c.translate(0, -y - bh / 2);
    c.fillStyle = "rgba(11,9,12,0.86)"; c.fillRect(x, y, bw, bh); c.strokeStyle = LILAC; c.lineWidth = 2; c.strokeRect(x + 3, y + 3, bw - 6, bh - 6); c.strokeStyle = VIOLET; c.lineWidth = 1; c.strokeRect(x + 5.5, y + 5.5, bw - 11, bh - 11);
    const top = y + (bh - f.h) / 2;
    for (const q of f.items) { const n = q.s.length, k = clamp((t - q.w.start + 0.04) / Math.min(0.22, Math.max(0.05, (q.w.end - q.w.start) * 0.6))); if (k > 0) print(c, q.s.slice(0, Math.ceil(n * k)), x + pad + q.x, top + q.y, f.size, { colour: PALE }); }
    const last = words[words.length - 1]; if (t > last.end && fract(t * 2) < 0.6 && !small) { c.fillStyle = VIOLET; c.beginPath(); c.moveTo(x + bw - 20, y + bh - 15); c.lineTo(x + bw - 11, y + bh - 15); c.lineTo(x + bw - 15.5, y + bh - 9); c.fill(); }
    c.restore();
  }

  // The flame again, for scenes that are only ink on paper.
  function ember(c, x, y, size, t, hue = VIOLET) {
    const [r, g, b] = rgb(hue).map((v) => Math.round(v * 255));
    for (let i = 0; i < 34; i++) { const [ax, ay] = SHAPES.ball[i], age = fract(t * (1.15 + 0.12 * (i % 5)) + i * 0.377), k = size * (0.24 - 0.15 * age); c.fillStyle = `rgba(${r},${g},${b},${0.5 * (1 - age)})`; c.beginPath(); c.arc(x + size * (ax * (1 - 0.45 * age) + 0.09 * age * Math.sin(t * 5 + i * 1.9)), y - size * (ay + age * 0.95), k, 0, TAU); c.fill(); }
  }

  /* ---------- Rooms ---------- */

  const flat = (tex, x, y, z, w, h, turn, rx = 1, ry = 1, o = {}) => put("sheet", tex, stand(x, y, z, { ...turn, sx: w, sy: h }), { S: [w / rx, h / ry, fract(x / rx - w / rx / 2), 0], ...o });
  const UP = { rx: -Math.PI / 2 }, DOWN = { rx: Math.PI / 2 };
  const HIGH = 2.75;
  // A wall you look straight at, with the opposite one behind you for the mirrors to find.
  function gallery(x) {
    flat("paper", x, HIGH / 2 + 0.4, 0, 14, HIGH - 0.8, {}, 1.4, 1.4); flat("lacquer", x, 0.4, 0.015, 14, 0.8, {}, 1, 0.8, { tint: [1.5, 1.5, 1.6, 1] }); put("box", "lacquer", stand(x, 0.82, 0.03, { sx: 14, sy: 0.06, sz: 0.07 }), { tint: [2, 2, 2.2, 1] });
    flat("boards", x, 0, 2.5, 14, 5, UP, 1.2, 1.2); flat("paper", x, HIGH, 2.5, 14, 5, DOWN, 9, 9, { tint: [0.4, 0.4, 0.46, 1] });
    flat("paper", x, HIGH / 2, 5, 14, HIGH, { ry: Math.PI }, 1.4, 1.4); for (const k of [-1, 1]) put("box", "lacquer", stand(Math.round(x / 3) * 3 + k * 1.5, 1.05, 4.97, { sx: 0.95, sy: 2.1, sz: 0.08 }), { tint: [2.2, 2.2, 2.5, 1] });
  }
  const patch = (x, y, w, h, much = 0.5, z = 0.012) => { put("glass", "plain", stand(x, y, z, { sx: w * 1.12, sy: h * 1.12 }), { tint: [...rgb(PALE), much], soft: true }); put("box", "lacquer", stand(x, y + h * 0.62, 0.03, { sx: 0.03, sy: 0.03, sz: 0.07 })); };
  // Hang a mirror. Returns the place, for anything written on the glass.
  function hang(all, x, y, z, w, h, turn = {}, o = {}) { const at = { x, y, z, ...turn }; put("frame", "lacquer", stand(x, y, z, { ...turn, sx: w, sy: h, sz: 1.2 }), { tint: [1.25, 1.22, 1.32, 1] }); all.push({ ...at, w, h, ...o }); return stand(x, y, z, turn); }
  const lagged = (shot, t) => (shot.slow ? Math.floor(t * 12) / 12 + 0.05 : t);
  // Seconds since the last word.
  const after = (words, t) => (words.length ? t - words[words.length - 1].start : 0);
  const glide = (t, stops) => { let v = stops[0][1]; for (let i = 1; i < stops.length; i++) { const [at, to] = stops[i], u = ease((t - at + 0.16) / 0.26); v = Array.isArray(to) ? mix(v, to, u) : lerp(v, to, u); } return v; };

  // Run a scene on the console, or if there isn't one, say the line plainly.
  const played = (env, words, shot, scene) => { const s = setUp(env); return (g, t, age) => { const T = lagged(shot, t); if (!machine()) return plain(g, env, words, T); loud = Math.max(0, ...words.map((w) => (T > w.start - 0.03 ? Math.exp(-Math.max(0, T - w.start) * 6) : 0))); fresh = Math.max(0, age); left = shot.until ? shot.until - T : 9; scene(g, T, age, s); }; };
  function plain(g, env, words, t) { show(g, env, (c, w, h) => { ember(c, w / 2, h * 0.8, h * 0.12, t); if (!words.length) return; const f = flow(words, w * 0.86, h * 0.6), x = (w - f.w) / 2, y = h * 0.36 - f.h / 2; for (const q of f.items) if (t > q.w.start - 0.05) print(c, q.s, x + q.x, y + q.y, f.size, { colour: PALE }); }); }
  // A block of letters, each word landing when it's sung. `more(q, i)` can change one.
  function speak(items, t, x, y, z, { turn = {}, on, tint, more, ...o } = {}) {
    items.forEach((q, i) => { const [seen, k] = pop(t, q.w.start); if (!seen) return; const e = more ? more(q, i) : null; if (e === false) return; const flipX = turn.rz ? Math.cos(turn.rz) : 1, flipY = turn.rz ? Math.sin(turn.rz) : 0;
      if (turn.rx && !on) { const c = Math.cos(turn.rx), d = Math.sin(turn.rx); letters(q.s, x + q.x, y + q.y * c, z + q.y * d, q.size * k, { tint, part: said(q.w, t), ...turn, ...o, ...e }); return; }
      letters(q.s, x + q.x * flipX - q.y * flipY + ((e && e.dx) || 0), y + q.x * flipY + q.y * flipX + ((e && e.dy) || 0), z + ((e && e.dz) || 0), q.size * k, { tint, part: said(q.w, t), on, ...turn, ...o, ...e }); });
  }

  // A mirror in pieces, `u` seconds after it broke.
  function smash(x, y, z, u, w, h, { turn = {}, seed = 1, push = 2.4, jump = 1.6, many = 20 } = {}) {
    if (u < 0 || u > 2.6) return; const roll = dice(seed * 77 + 5), M = stand(x, y, z, turn);
    for (let i = 0; i < many; i++) {
      const a = roll() * TAU, d = Math.sqrt(roll()) * 0.46, lx = Math.cos(a) * d * w, ly = Math.sin(a) * d * h, out = push * (0.35 + roll()), v = [M[0] * lx * 2.2 + M[8] * out, M[1] * lx * 2.2 + M[9] * out + jump * (0.3 + roll()), M[2] * lx * 2.2 + M[10] * out], p = [0, 1, 2].map((k) => M[12 + k] + M[k] * lx + M[4 + k] * ly + v[k] * u), spin = 5 + roll() * 9, big = 0.07 + 0.2 * roll() ** 2, down = p[1] - 4.9 * u * u < 0.02, face = roll();
      const b = down ? 0.35 + 0.3 * face : 0.4 + 0.6 * Math.abs(Math.sin(u * spin + i)), at = down ? stand(p[0], 0.02 + i * 0.0006, p[2], { rx: -Math.PI / 2, rz: i, sx: big, sy: big * 1.3 }) : stand(p[0], p[1] - 4.9 * u * u, p[2], { ry: u * spin + i, rx: u * spin * 0.7, rz: i, sx: big, sy: big * 1.3 });
      put("shard", "plain", at, { tint: [...mix(rgb(VIOLET), [1, 1, 1], b).map((k) => k * (0.45 + 0.55 * b)), 1], emit: 0.85 });
    }
  }
  const NEVER = [900, 999];
  const ring = (tex, y, R, H, o = {}) => put("shaft", tex, stand(0, y, 0, { sx: R, sy: H, sz: R }), { S: [1, 0.1, 0, 0], emit: 1, cut: 0.5, fogs: NEVER, ...o });
  // Where they all ended up: every mirror from the house, dumped outside. Only the nearest two still work.
  const HEAP = [[-2.75, -1.7, 0.6, 0.95, 1.35], [2.95, -2.3, -0.55, 1.05, 1.45], [-3.9, -3.2, 0.7, 1.1, 1.5], [4.3, -4.1, -0.65, 0.9, 1.3], [-3.3, -5, 0.3, 1, 1.4], [3.5, -5.8, -0.3, 1.15, 1.5], [-5.6, -5.4, 0.5, 1, 1.4], [6, -6.6, -0.5, 1.1, 1.5], [-4.6, -8, 0.2, 1.2, 1.6]];
  function heap(all, tall, n = 9, real = 2) {
    HEAP.slice(0, n).forEach(([x, z0, ry, w, h], i) => {
      const k = tall ? 0.86 : 1, z = z0 - (tall ? 2.2 : 0), turn = { ry, rx: -0.2 - 0.06 * (i % 3), rz: (i % 2 ? -1 : 1) * (0.05 + 0.04 * (i % 4)) }, y = h * 0.54;
      if (i < real) hang(all, x * k, y, z, w, h, turn, { dim: 0.1 }); else { put("frame", "lacquer", stand(x * k, y, z, { ...turn, sx: w, sy: h, sz: 1.2 }), { tint: [1.25, 1.22, 1.32, 1] }); put("glass", "cloud", stand(x * k, y, z, { ...turn, sx: w, sy: h }), { tint: [0.92, 0.92, 0.96, 1], emit: 0.7, S: [0.4, 0.4, i * 0.3, 0] }); }
    });
  }
  // Daylight, flat and grey, like the cover: clouds going over, hills nobody can walk to.
  function day(t, all, tall, n) {
    flat("stone", 0, 0, 0, 30, 30, UP, 3.2, 3.2); ring("hills", 7.4, 26, 7.4); put("sheet", "cloud", stand(0, 8.5, 0, { ...DOWN, sx: 76, sy: 76 }), { S: [5, 5, t * 0.012, t * 0.02], emit: 1, fogs: [9, 34] }); heap(all, tall, n);
  }
  // Night, after rain: the ground gives everything back, and there's a city that isn't thinking about you.
  function night(t, all, { sky = true } = {}) {
    if (sky) put("sheet", "sky", stand(0, 9, 0, { ...DOWN, sx: 76, sy: 76 }), { S: [5, 5, t * 0.008, 0], emit: 1, tint: [0.6, 0.6, 0.7, 1], fogs: [10, 36] });
    ring("city", 8.6, 27, 8.6, { tint: [1.45, 1.42, 1.5, 1] }); all.push({ x: 0, y: 0, z: 0, rx: -Math.PI / 2, w: 54, h: 54, mesh: "sheet", tex: "stone", S: [15, 15, 0, 0], film: "#4a4858", dim: 0.4, emit: 0.1 });
  }

  /* ---------- Scenes ---------- */

  // "Take down all the mirrors in my house." Along the wall, a mirror to a word or two, and each one goes as the next is said.
  // The last time there aren't any left: only the clean paper where they hung.
  function hall(env, words, { shot }) {
    const sets = chunks(words, 0.36), gap = 1.72, up = setUp(env).tall, W = 1.12, H = up ? 1.8 : 1.5, Y = up ? 1.62 : 1.55, sizes = sets.map((s) => block(s.map((w) => [w]), W * 0.86, { most: 0.62, high: H * 0.8 })), bare = shot.n > 1, side = env.lean ? -1 : 1;
    const stops = sets.map((s, i) => [s[0].start, i * gap * side]);
    return played(env, words, shot, (g, t, age, low) => {
      const x = glide(t, stops) + 0.1 * Math.sin(t * 0.8), mirrors = [], eye = low.tall ? 1.95 : 2.2; gallery(x);
      sets.forEach((s, i) => {
        const at = i * gap * side; if (Math.abs(at - x) > 4.4) return;
        const gone = (i + 1 < sets.length ? sets[i + 1][0].start + 0.02 : s[s.length - 1].end + 0.55), u = Math.max(0, t - gone), hit = pop(t, s[0].start)[2];
        if (bare || u > 0) patch(at, Y, W, H, bare ? 0.62 : 0.45);
        if (bare) { speak(sizes[i], t, at, Y, 0.03, { tint: BLACK, side: SLATE, deep: 0.05, layers: 2, emit: 0.9 }); return; }
        smash(at + 0.35 * side, 0.35, 0.5, u - 0.36, W * 1.3, H, { seed: i + 1, turn: { rx: -0.5 }, push: 0.7, jump: 5.4, many: 30 }); if (u > 0.5) return;
        const swing = u > 0 ? (i % 2 ? -1 : 1) * 0.5 * land(u / 0.16) : 0.045 * hit * Math.sin((t - s[0].start) * 26), fall = Math.max(0, u - 0.07), on = hang(mirrors, at + swing * 0.18, Y - 5.4 * fall * fall, 0.05 + 0.5 * fall, W, H, { rz: swing, rx: -fall * 1.1 });
        speak(sizes[i], t, 0, 0, 0.07, { on, deep: 0.12 });
      });
      for (const i of [-1, sets.length]) if (!bare) hang(mirrors, i * gap * side, Y, 0.05, W, H); else patch(i * gap * side, Y, W, H, 0.62);
      const me = [x + 0.62, 1.5 + 0.05 * Math.sin(t * 2), eye + 0.35]; fire(...me, 0.62, t);
      show(g, env, null, shot3(env, t, { at: [x, Y + 0.05, eye], to: [x + 0.03 * Math.sin(t), Y - 0.05, 0] }, { mirrors: mirrors.filter((m) => m.y > -1), lamp: [x + 0.3, 1.9, 1.7], power: bare ? 0.75 : 1, amb: bare ? 0.3 : 0.26, fogs: [3, 9] }));
    });
  }
  // The second time it's quicker to run down the corridor and let them drop on both sides.
  function corridor(env, words, { shot }) {
    const sets = chunks(words, 0.34), step = 2.1, half = 1.35, sizes = sets.map((s) => block(s.map((w) => [w]), setUp(env).tall ? 1.5 : 1.75, { most: 0.8, high: 1.5 }));
    const stops = sets.map((s, i) => [s[0].start, -i * step]);
    return played(env, words, shot, (g, t) => {
      const z = glide(t, stops) - 0.22 * Math.max(0, t - words[0].start) * 0.5, mirrors = [], far = z - 7;
      for (const k of [-1, 1]) flat("paper", k * half, HIGH / 2, far, 18, HIGH, { ry: -k * Math.PI / 2 }, 1.4, 1.4);
      flat("boards", 0, 0, far, half * 2, 18, UP, 1.2, 1.2); flat("paper", 0, HIGH, far, half * 2, 18, DOWN, 9, 9, { tint: [0.35, 0.35, 0.42, 1] });
      for (let i = -1; i < sets.length + 3; i++) {
        const mz = -i * step - 1.1; if (mz > z + 0.9 || mz < z - 6.5) continue;
        for (const k of [-1, 1]) {
          const down = i < sets.length ? (sets[Math.max(0, i)][0].start + (k > 0 ? 0.04 : 0.14)) : 1e9, u = Math.max(0, t - down), f = Math.min(1.35, u * u * 9), y0 = 1.45;
          // Each tips off its nail and lands leaning.
          if (u > 0) put("glass", "plain", stand(k * (half - 0.012), y0, mz, { ry: -k * Math.PI / 2, sx: 1.2, sy: 1.6 }), { tint: [...rgb(PALE), 0.4], soft: true });
          const m = [k * (half - 0.05 - 0.42 * Math.min(1, f)), y0 - 0.72 * Math.min(1, f), mz], turn = { ry: -k * Math.PI / 2, rx: f < 1.35 ? f * 0.45 : 0.6 };
          const broke = u - 0.387; if (broke > 0) smash(m[0], m[1], m[2], broke, 1, 1.3, { seed: i * 2 + (k > 0 ? 9 : 8), turn: { ry: -k * Math.PI / 2, rx: -0.3 }, push: 1.7, jump: 2.4, many: 14 }); if (mz > z - 5 && broke <= 0) hang(mirrors, ...m, 1.05, 1.4, turn); else put("frame", "lacquer", stand(...m, { ...turn, sx: 1.05, sy: 1.4 }), { tint: [1.25, 1.22, 1.32, 1] });
        }
      }
      sets.forEach((s, i) => { const wz = -i * step, near = z + 2.2 - wz; if (near < 0.5 || near > 5) return; speak(sizes[i], t, 0, 1.36, wz, { deep: 0.2, alpha: clamp((near - 0.5) / 0.6) }); });
      fire(0.5 * Math.sin(t * 1.3), 1.9 + 0.1 * Math.sin(t * 3), z - 2.4, 0.42, t);
      mirrors.sort((a, b) => b.z - a.z);
      show(g, env, null, shot3(env, t, { at: [0.12 * Math.sin(t * 1.1), 1.42, z + 2.2], to: [0, 1.36, z - 2], roll: 0.05 * Math.sin(t * 1.7) }, { mirrors: mirrors.slice(0, 6), lamp: [0, 1.9, z + 0.6], power: 0.85, fogs: [3, 8.5], shade: [[[0, 1, 0], 0]], lunge: 0.3 }));
    });
  }

  // "I hate my nose, eyes, and my mouth": written on the mirror where those would be. All it shows of you is the flame.
  function glass(env, words, { shot }) {
    const s = setUp(env), W = s.tall ? 1.95 : 3.15, n = shot.n || 0, bare = n > 1, H = s.tall ? (bare ? 1.72 : 2.75) : 2.1, Y = s.tall && bare ? 1.8 : 1.5;
    const eyes = [[-0.29 * W, 0.17 * H], [0.29 * W, 0.17 * H]], nose = [[0, -0.05 * H]], mouth = [[0, -0.3 * H]], face = n === 1 ? { nose: mouth, eyes: [[0, 0.17 * H], [0, -0.05 * H]], mouth: eyes } : { nose, eyes, mouth };
    const big = s.tall ? { nose: 0.4, eyes: 0.4, mouth: 0.56 } : { nose: 0.4, eyes: 0.5, mouth: 0.56 }, key = (w) => Object.keys(face).find((k) => spell(w).startsWith(k)), lead = words.slice(0, Math.max(1, words.findIndex(key))), top = block([lead], W * 0.62, { most: 0.32 });
    return played(env, words, shot, (g, t) => {
      const mirrors = [], done = Math.max(0, after(words, t) - 0.2), z = 2.42 - 0.12 * ease((t - words[0].start) / 2.4), look = 0.1 * Math.sin(t * 0.9); gallery(0);
      const bang = n === 1 ? words[words.length - 1].start + 0.03 : 1e9, u = t - bang, split = n === 1 ? clamp((t - words[Math.max(0, words.length - 5)].start) / Math.max(0.3, bang - words[Math.max(0, words.length - 5)].start)) : 0;
      const style = bare ? { tint: BLACK, side: SLATE, deep: 0.05, layers: 2, emit: 0.9 } : { deep: 0.1 }, on = bare ? (patch(0, Y, W, H, 0.66), stand(0, Y, 0.03)) : hang(mirrors, 0, Y, 0.05, W, H, { rz: 0.012 * Math.sin(t * 2) + (u > 0 ? 0.06 * Math.exp(-u * 5) * Math.sin(u * 40) : 0) }, { dim: 0.1 });
      if (split > 0 && u < 0) put("card", "crack", mul(on, stand(0, 0, 0.012, { sx: W * 1.5 * (0.35 + 0.65 * split), sy: W * 1.5 * (0.35 + 0.65 * split) })), { tint: [...rgb(PALE), 0.8 * split], emit: 1, soft: true });
      if (u > 0) { mirrors.length = 0; put("glass", "boards", stand(0, Y, 0.045, { sx: W, sy: H }), { tint: [0.6, 0.58, 0.66, 1], S: [2.4, 1.6, 0, 0] }); smash(0, Y, 0.1, u, W, H, { seed: 3, push: 2.6, jump: 1.4, many: 46 }); }
      const lost = (i) => (u > 0 ? -5.2 * u * u * (0.7 + 0.3 * fract(i * 0.37)) : 0);
      speak(top, t, 0, 0.385 * H, 0.05, { on, ...style, more: (q, i) => (u > 0 ? { dy: lost(i), rz: u * (i - 1) * 1.4, dz: u } : null) });
      words.slice(lead.length).forEach((w, i) => {
        const k = key(w), [seen, z0, hit] = pop(t, w.start); if (!seen) return;
        // Once they're all there, none of them will stay put.
        const drift = (j) => ({ rz: 0.1 * hit + done * 0.35 * Math.sin(t * 2.1 + i * 2 + j), sx: 1 + done * 0.35 * Math.sin(t * 3.3 + i + j * 2), sy: 1 + done * 0.3 * Math.cos(t * 2.7 + i * 3) });
        if (!k) { letters(spell(w), (i % 2 ? 0.09 : -0.09) * W, -0.17 * H + lost(i), 0.05 + Math.max(0, u), 0.2 * z0, { on, ...style }); return; }
        face[k].forEach(([x, y], j) => letters(spell(w), x, y - done * 0.05 * H * Math.sin(t * 1.7 + j + i) + lost(i + j), 0.06 + Math.max(0, u) * 1.2, (n === 1 && k === "mouth" ? (s.tall ? 0.27 : 0.34) : big[k]) * z0, { on, ...style, ...drift(j) }));
      });
      fire(0, Y - 0.12 + 0.03 * Math.sin(t * 2), z + 0.75, 1.15, t);
      show(g, env, null, shot3(env, t, { at: [look, Y + 0.02, z], to: [look * 0.3, Y, 0] }, { mirrors, lamp: [0.2, 1.8, 1.7], power: bare ? 0.8 : 1, fogs: [4, 10], lunge: n ? 0.12 : 0.5 }));
    });
  }

  // "The jokes I laugh about" stand on black water, and "the hoes I'm sad about" are what's underneath. Between the two lines, the room turns over.
  function under(env, words, { shot }) {
    const s = setUp(env), lay = (l) => { const b = block(rowsOf(l, s.tall ? Math.min(4, l.length) : 2), s.tall ? 1.95 : 3.3, { most: 1.05, high: s.tall ? 3 : 1.75 }), low = Math.min(...b.map((q) => q.y - q.size * 0.4)); return b.map((q) => ({ ...q, y: q.y - low + 0.05 })); };
    const down = shot.down, mate = shot.mate && shot.mate.length ? lay(shot.mate) : null, mine = lay(words), top = Math.max(...mine.map((q) => q.y));
    return played(env, words, shot, (g, t, age) => {
      const turn = Math.PI * (down ? ease((t - shot.from) / 0.42) : 0), c = Math.cos(turn), d = Math.sin(turn), h = top * 0.56 + 0.12, D = s.tall ? 2.75 : 2.55;
      const stood = (q, half) => ({ rz: half ? Math.PI : 0, x: half ? -q.x : q.x, y: half ? -q.y : q.y });
      for (const [items, half, live] of [[mine, down, true], ...(mate ? [[mate, !down, false]] : [])]) items.forEach((q, i) => {
        const p = stood(q, half), wave = 0.02 * Math.sin(t * 2.2 + i * 1.4), [seen, k, hit] = live ? pop(t, q.w.start) : [true, 1, 0];
        if (!seen) return letters(q.s, p.x, p.y, 0, q.size, { rz: p.rz, tint: "#4a4764", emit: 0.5, deep: 0.12, layers: 3 });
        letters(q.s, p.x + (half ? wave : 0), p.y, 0.1 * hit, q.size * k, { rz: p.rz + (half ? wave : 0), part: live ? said(q.w, t) : 1, tint: live ? (half ? "#a9a6ee" : PALE) : "#5b5878", emit: live ? 0.8 : 0.4, deep: 0.2 });
      });
      ring("city", 7, 24, 7, { tint: [0.85, 0.85, 1, 1] }); put("shaft", "city", stand(0, -7, 0, { sx: 24, sy: -7, sz: 24 }), { S: [1, 0.1, 0, 0], emit: 1, cut: 0.5, fogs: NEVER, tint: [0.6, 0.6, 0.95, 1] }); flat("stone", 0, 0, -3, 40, 44, UP, 3, 3, { tint: [0.16, 0.15, 0.24, 0.6], soft: true });
      const y = (down ? -1 : 1) * (top + 0.24); fire(s.tall ? 0.55 : 1.45, y, 0.2, 0.42, t, { power: 1 });
      show(g, env, null, shot3(env, t, { at: [-d * h + 0.14 * Math.sin(t * 0.8), c * h, D - 0.05 * age], to: [-d * h * 0.94, c * h * 0.94, 0], roll: turn + 0.02 * Math.sin(t), up: [0, 1, 0] }, { lamp: [0.6, c * 1.6, 1.6], power: 1.1, amb: 0.4, fog: "#14121d", fogs: [3, 10] }));
    });
  }

  // She calls. A phone from the same years, face up on the floor, walking about as it buzzes.
  const LCD = [128, 232]; let front = null;
  const now = (words, t) => { const sets = chunks(words, 0.5); let i = 0; while (i < sets.length - 1 && t >= sets[i + 1][0].start - 0.04) i++; return sets[i] || []; };
  function handset(words, t, { on = 1, at = 0 } = {}) {
    front ||= canvas(...LCD); const c = front.getContext("2d"), [w, h] = LCD; c.fillStyle = "#1b1922"; c.fillRect(0, 0, w, h); c.fillStyle = "#312d3d"; c.fillRect(3, 3, w - 6, h - 6); c.fillStyle = "#0b090c"; c.fillRect(8, 14, w - 16, 126);
    const lit = mix(rgb("#17151f"), rgb("#a9a7f2"), on).map((v) => Math.round(v * 255)); c.fillStyle = `rgb(${lit})`; c.fillRect(12, 18, w - 24, 118);
    c.fillStyle = "rgba(11,9,12,0.8)"; for (let i = 0; i < 4; i++) c.fillRect(17 + i * 5, 31 - i * 2.4, 3, 2 + i * 2.4); c.strokeStyle = "rgba(11,9,12,0.8)"; c.lineWidth = 1.5; c.strokeRect(w - 34, 23, 15, 8); c.fillRect(w - 32, 25, 4 + 7 * fract(at), 4);
    if (words.length && on > 0.05) { const f = flow(words, w - 34, 92, { most: 58 }); for (const q of f.items) if (t > q.w.start - 0.04) print(c, q.s, 17 + q.x, 38 + (92 - f.h) / 2 + q.y, f.size, { colour: BLACK, fat: 0.05 }); }
    for (let i = 0; i < 12; i++) { const x = 12 + (i % 3) * 36, y = 158 + Math.floor(i / 3) * 18; c.fillStyle = "#4b465c"; c.fillRect(x, y, 32, 13); c.fillStyle = "#b4b0c8"; c.fillRect(x + 14, y + 4, 4, 5); } c.fillStyle = "#6f6a88"; c.fillRect(46, 145, 36, 9);
    G.tex.set("handset", load(front, false, G.tex.get("handset")));
  }
  function phone(env, words, { shot }) {
    const s = setUp(env), rings = words.filter((w) => /^ring/.test(spell(w))), rest = words.filter((w) => !rings.includes(w)), away = rings.length && rest.length ? rest[0].start : 1e9, last = words[words.length - 1], off = /alone/.test(spell(last));
    const spots = s.tall ? [[-0.12, 1.02], [0.08, -0.74], [0.12, 1.72], [-0.08, -1.12]] : [[-1.06, 0.34], [1.02, 0.12], [-1.0, -0.3], [0.86, -0.5]], tilt = -1.02;
    return played(env, words, shot, (g, t, age) => {
      const buzz = rings.length ? (t < away ? Math.max(0, ...rings.map((w) => (t >= w.start ? Math.exp(-(t - w.start) * 5) : 0))) : 0) : 0.3 * (fract(t * 1.02) < 0.5 ? 1 : 0), dark = off ? clamp((t - last.start - 0.12) / 0.14) : 0;
      handset(now(rings.length ? rest : words, t), t, { on: (rings.length && t < away ? 0.45 + 0.55 * buzz : 1) * (1 - 0.86 * dark), at: t * 0.02 });
      const j = buzz * 0.022, x = j * Math.sin(t * 91), z = j * Math.cos(t * 83), rz = 0.1 * Math.sin(t * 0.7) + j * 2.4 * Math.sin(t * 77) + (env.lean ? 0.12 : -0.12), k = shot.n > 1 ? 0.92 : 1;
      flat("boards", 0, 0, 0, 9, 9, UP, 1.3, 1.3);
      const M = mul(stand(x, 0.07, z + 0.1, { rx: -Math.PI / 2 }), stand(0, 0, 0, { rz, sx: 1.06 * k, sy: 1.92 * k })); put("box", "lacquer", mul(M, stand(0, 0, -0.02, { sz: 0.12 })), { tint: [1.6, 1.6, 1.9, 1] }); put("card", G.tex.get("handset"), mul(M, stand(0, 0, 0.045)), { emit: 0.5 + 0.45 * (1 - dark) });
      rings.forEach((w, i) => { const [seen, z0, hit] = pop(t, w.start); if (!seen || t > away + 0.25) return; const [px, py] = spots[i % 4], out = clamp((t - away) / 0.25), size = s.tall ? 0.44 : 0.36; letters(spell(w), px + 0.03 * buzz * Math.sin(t * 60 + i), 0.36 + 0.2 * hit - out * 0.6, 0.12 - py, size * z0, { rx: tilt, rz: (i % 2 ? -1 : 1) * 0.1 + 0.05 * buzz * Math.sin(t * 70 + i), tint: i % 2 ? "#a9a6ee" : PALE, deep: 0.24, alpha: 1 - out }); });
      fire(s.tall ? 0.72 : 1.5, 0.35, s.tall ? -1.62 : -1.02, 0.36, t, { power: 1 - 0.7 * dark });
      show(g, env, null, shot3(env, t, { at: [0.06 * Math.sin(t), (s.tall ? (rings.length ? 2.3 : 1.95) : rings.length ? 2.05 : 1.62) - 0.06 * age, (s.tall ? 1.32 : rings.length ? 1.27 : 0.98)], to: [0, 0, rings.length || s.tall ? 0.06 : -0.12], roll: 0.03 * Math.sin(t * 0.9) }, { lamp: [0, 1.0, 0.1], power: (0.72 + 0.6 * buzz) * (1 - 0.72 * dark), glow: "#b3b0ff", amb: 0.24 * (1 - 0.6 * dark), fogs: [2.6, 6.5], shade: [[[0, 1, 0], 0]] }));
    });
  }

  // "She saw all my flaws": closer, and closer, until it's nothing but the squares it's made of.
  let crumb = null, ground = null;
  const dirt = () => (ground ||= TILES.stone());
  function flaws(env, words, { shot }) {
    const lead = words.slice(0, -1), last = words[words.length - 1], s = setUp(env);
    return (g, t0) => {
      const t = lagged(shot, t0), u = Math.max(0, t - last.start), near = land(u / 0.3) * 0.5 + 0.34 * clamp(u / 1.1);
      show(g, env, (c, w, h, high) => {
        const z = 2.4 + 9 * near; c.imageSmoothingEnabled = near < 0.05; c.save(); c.translate(w / 2, h / 2); c.rotate(0.06); for (let i = -3; i < 3; i++) for (let j = -4; j < 4; j++) c.drawImage(dirt(), i * 64 * z * 0.7 + (t - shot.from) * 4, j * 64 * z * 0.7, 64 * z * 0.7 + 1, 64 * z * 0.7 + 1); c.restore();
        const f = lead.length ? flow(lead, w * 0.86, h * (s.tall ? 0.34 : 0.4), { most: 80 }) : null;
        if (f && u < 0.3) { c.globalAlpha = 1 - clamp(u / 0.09); for (const q of f.items) { const [seen, k] = pop(t, q.w.start); if (seen) print(c, q.s, (w - f.w) / 2 + q.x, h * 0.5 - f.h * (u ? 0.5 + u * 3 : 0.5) + q.y - (k - 1) * 14, f.size, { colour: BLACK, fat: 0.04 }); } c.globalAlpha = 1; }
        if (t < last.start - 0.04) return;
        // Drawn with fewer and fewer dots, then blown back up.
        const word1 = spell(last), step = [1, 2, 3, 5, 7, 9][Math.min(5, Math.floor(u * 6.5))], fit = (w * 0.76) / wide(word1), size = Math.min(fit, h * 0.62), cw = Math.ceil(w / step), ch = Math.ceil(h / step); crumb ||= canvas(1, 1); crumb.width = cw; crumb.height = ch; const q = crumb.getContext("2d"), zoom = (1 + 0.3 * near) * (1 + 0.3 * Math.exp(-u * 16));
        q.setTransform(zoom / step, 0, 0, zoom / step, cw / 2, ch / 2); const x = (-wide(word1) * size) / 2, y = -size * 0.44, off = step * 0.9;
        q.globalAlpha = 0.9; print(q, word1, x - off, y + off * 0.5, size, { colour: VIOLET, fat: 0.05 }); q.globalAlpha = 1; print(q, word1, x, y, size, { colour: BLACK, fat: 0.05 });
        c.imageSmoothingEnabled = false; c.drawImage(crumb, 0, 0, cw * step, ch * step);
        if (step > 2) { c.fillStyle = "rgba(11,9,12,0.16)"; for (let i = 0; i < w; i += step) c.fillRect(i, 0, 1, high); for (let i = 0; i < high; i += step) c.fillRect(0, i, w, 1); }
      });
    };
  }

  // Black Arial on nothing, like the cover of the slowed one. It comes into focus as it's said.
  function sheet(env, words, { shot, until }) {
    setUp(env); const over = shot.ends ? words[words.length - 1].end + 0.1 : 1e9;
    return (g, t0) => {
      const t = lagged(shot, t0);
      show(g, env, (c, w, h, high) => {
        const off = clamp((t0 - over) / 0.3); c.fillStyle = off ? BLACK : "#ffffff"; c.fillRect(0, 0, w, high);
        if (off) { // somebody has switched it off
          const a = clamp(off / 0.45), b = clamp((off - 0.45) / 0.55); c.fillStyle = "#fff"; c.fillRect(w * 0.5 * b, h / 2 - (h / 2) * (1 - a) ** 2 - 1, w * (1 - b), h * (1 - a) ** 2 + 2); ember(c, w / 2, h * 0.52, h * 0.05 * clamp(1.6 - (t0 - over)), t); return;
        }
        const f = flow(words, w * 0.9, h * 0.84, { most: 110, line: 1 }), x = w * 0.05, y = (h - f.h) / 2;
        for (const q of f.items) { const u = t - q.w.start + 0.05; if (u < 0) continue; const soft = 1 - clamp(u / 0.16); c.globalAlpha = 1; if (soft > 0.02) { c.globalAlpha = 0.3; for (const [dx, dy] of [[-1, -0.4], [1, 0.4], [0.4, -1], [-0.4, 1]]) print(c, q.s, x + q.x + dx * 9 * soft, y + q.y + dy * 9 * soft, f.size, { colour: BLACK }); } else print(c, q.s, x + q.x, y + q.y, f.size, { colour: BLACK }); }
        c.globalAlpha = 1; const li = f.items[f.items.length - 1], fx = Math.min(w * 0.9, x + li.x + li.ww + f.size * 0.5); if (fx - (x + li.x + li.ww) > f.size * 0.3) ember(c, fx, y + li.y + f.size * 0.72, f.size * 0.62, t);
      });
    };
  }

  function sofa(y = 0) {
    const b = (x, yy, z, sx, sy, sz, tint) => put("box", "cloth", stand(x, y + yy, z, { sx, sy, sz }), { tint: tint || [0.95, 0.92, 1.05, 1] });
    b(0, 0.24, -0.5, 2.5, 0.3, 0.95); b(0, 0.74, -0.88, 2.5, 0.78, 0.24); for (const k of [-1, 1]) { b(k * 1.24, 0.42, -0.48, 0.26, 0.62, 1); b(k * 0.555, 0.46, -0.4, 1.08, 0.2, 0.78, [1.2, 1.15, 1.36, 1]); b(k * 0.555, 0.8, -0.72, 1.04, 0.5, 0.18, [1.1, 1.05, 1.24, 1]); for (const z of [-0.85, -0.12]) put("box", "lacquer", stand(k * 1.2, y + 0.045, z, { sx: 0.08, sy: 0.09, sz: 0.08 })); }
  }
  function den(open) { flat("paper", 0, HIGH / 2, -1.02, 9, HIGH, {}, 1.4, 1.4); flat("boards", 0, 0, 1.5, 9, 5.2, UP, 1.2, 1.2); if (!open) flat("paper", 0, HIGH, 1.5, 9, 5.2, DOWN, 9, 9, { tint: [0.4, 0.4, 0.46, 1] }); patch(-1.7, 1.75, 0.6, 0.85, 0.4, -1.005); patch(1.7, 1.75, 0.6, 0.85, 0.4, -1.005); }
  // "I hate the feeling, I'm lying down", so the room tips over with you.
  function tipped(env, words, { shot }) {
    const s = setUp(env), cut = words.findIndex((w) => /^(i'm|im|lying|down)/.test(spell(w))), at = cut > 0 ? cut : words.length, one = block(rowsOf(words.slice(0, at), s.tall ? 3 : 2), s.tall ? 1.9 : 2.9, { most: 0.6, high: 1.25 }), two = at < words.length ? block(rowsOf(words.slice(at), s.tall ? 3 : 2), s.tall ? 1.6 : 1.95, { most: 0.72, high: 1.5 }) : [], when = two.length ? words[at].start : 1e9;
    return played(env, words, shot, (g, t, age) => {
      const u = ease((t - when + 0.12) / 0.42), over = u + 0.05 * Math.sin(Math.max(0, t - when - 0.3) * 9) * Math.exp(-Math.max(0, t - when - 0.3) * 4) * (u >= 1 ? 1 : 0), roll = (Math.PI / 2) * over; den(); sofa();
      speak(one, t, 0, s.tall ? 1.9 : 1.78, -0.6, { deep: 0.18, alpha: 1 - 0.75 * u });
      const at3 = mix([0, 1.3, 2.75 - 0.08 * age], [0.15, 1.14, 2.3], u), to = mix([0, 1.18, -0.6], [0, 1.14, -0.6], u), turn = { rz: Math.PI / 2 };
      if (two.length) speak(two, t, 0.05, 1.14, 0.35, { turn, deep: 0.2 });
      fire(0.95 - 0.55 * u, 0.92 - 0.12 * u, -0.25, 0.4, t);
      show(g, env, null, shot3(env, t, { at: at3, to, roll }, { lamp: [0.5, 1.3, 1.5], power: 1.2, fogs: [3, 8], shade: [[[0, 0, 1], 1.01]] }));
    });
  }
  // From above, sunk into the cushions.
  function couch(env, words, { shot }) {
    const s = setUp(env), b = block(rowsOf(words, s.tall ? 4 : 3), s.tall ? 1.72 : 1.75, { most: 0.62, high: s.tall ? 2 : 1.05 });
    return played(env, words, shot, (g, t, age) => {
      den(true); sofa(); const sink = 0.05 * ease(after(words, t) / 1.2);
      speak(b, t, 0, (s.tall ? 0.69 : 1.18) - sink, s.tall ? 0.3 : -0.2, { turn: UP, deep: 0.16 });
      fire(s.tall ? 0.72 : 1.0, 0.8, s.tall ? 0.78 : 0.28, 0.34, t, { power: 0.9 });
      show(g, env, null, shot3(env, t, { at: [0.1 * Math.sin(t * 0.6), (s.tall ? 3.05 : 2.45) + 0.09 * age, s.tall ? 0.35 : -0.05], to: [0, 0, s.tall ? 0.15 : -0.26], up: [0.1 * Math.sin(t * 0.5) + 0.05 * age, 0, -1] }, { lamp: [0.5, 1.6, 0.1], power: 0.95, amb: 0.3, fogs: [2.6, 7] }));
    });
  }

  // "Oh, well." Down one, with water at the bottom to look back up at you.
  function well(env, words, { shot }) {
    const deep = 6.4, s = setUp(env);
    return played(env, words, shot, (g, t, age) => {
      const spin = 0.28 * t, up = [Math.sin(spin) * 0.35, 0, -1], R = 1.35;
      put("shaft", "bricks", stand(0, 0.9, 0, { sx: R, sy: deep + 2.2, sz: R }), {}); let low = 0;
      words.forEach((w, i) => {
        const [seen, k] = pop(t, w.start), u = Math.max(0, t - w.start); if (!seen) return; const y = -0.55 - 0.45 * u - 1.5 * u * u, size = Math.min(1.05, 1.45 / (wide(spell(w)) * 0.75)); low = u;
        if (y > -deep) letters(spell(w), 0.1 * Math.sin(u * 2 + i), y, 0.05 * Math.cos(u * 3), size * k, { rx: -Math.PI / 2 + 0.25 * Math.sin(u * 2.2), rz: (i % 2 ? -1 : 1) * 0.22 * u, deep: 0.22, emit: 0.8, part: said(w, t) });
        const hit = u - 1.83; if (hit > 0 && hit < 1.4) for (const e of [0, 0.22]) put("hoop", "plain", stand(0, -deep + 0.02, 0, { rx: -Math.PI / 2, sx: 0.4 + (hit + e) * 1.6, sy: 0.4 + (hit + e) * 1.6, sz: 0.1 }), { tint: [...rgb(LILAC), 0.6 * (1 - hit / 1.4)], soft: true, emit: 0.7 });
      });
      const fy = shot.k ? -1.2 - 1.1 * low * low - 0.3 * age : -1.3 - 0.2 * Math.sin(t); if (fy > -deep) fire(s.tall ? 0.5 : 0.95, fy, s.tall ? -0.95 : -0.2, 0.42, t);
      show(g, env, null, shot3(env, t, { at: [0.1 * Math.sin(t * 0.9), 1.05, 0.1 * Math.cos(t * 0.7)], to: [0, -deep, 0], up }, { mirrors: [{ x: 0, y: -deep, z: 0, rx: -Math.PI / 2, w: R * 2.1, h: R * 2.1, dim: 0.2, film: "#4b4880" }], lamp: [0.3, Math.max(fy, -deep + 0.6), 0], power: 1.3, amb: 0.2, fogs: [3.5, 11], fov: 0.98 }));
    });
  }

  // Outside, in the daylight of the cover. The one in the mirror wants a word.
  function talk(env, words, { shot }) {
    const s = setUp(env), flip = shot.n % 2 ? -1 : 1;
    return played(env, words, shot, (g, t, age) => {
      const mirrors = [], x = flip * 0.78, bob = 0.05 * Math.sin(t * 2.4), hit = Math.max(0, ...words.map((w) => (t >= w.start ? Math.exp(-(t - w.start) * 7) : 0))); day(t, [], s.tall, 0); heap(mirrors, s.tall, 9, 0);
      hang(mirrors, -x * 0.4, 1.12, -0.35, 1.5, 1.95, { ry: flip * 0.42, rx: -0.06 }, { dim: 0.12 }); for (const k of [-1, 1]) put("box", "lacquer", stand(-x * 0.4 + k * 0.42, 0.1, -0.35 - k * flip * 0.2, { ry: flip * 0.42, sx: 0.09, sy: 0.22, sz: 0.5 }), { tint: [1.8, 1.8, 2, 1] });
      fire(x * 1.15, 1.0 + bob + 0.1 * hit, 0.62, 0.72, t, { form: "hey", turn: ease((t - words[words.length - 1].start + 0.1) / 0.3) });
      put("glass", "plain", stand(x * 1.15, 0.01, 0.62, { rx: -Math.PI / 2, sx: 0.7, sy: 0.5 }), { tint: [0.05, 0.04, 0.08, 0.45], soft: true });
      show(g, env, (c, w, h) => speech(c, words, w, h, t, s), shot3(env, t, { at: [flip * (1.5 - 0.1 * age), 1.75, 3.7 - 0.12 * age], to: [flip * 0.1, s.tall ? 0.72 : 0.42, 0] }, { mirrors, lamp: [x, 2.4, 1.8], power: 0.6, glow: "#ffffff", amb: 0.72, fog: "#a3a1ad", fogs: [5, 20], fov: 0.95, motes: 0 }));
    });
  }

  // "I'm never ever good for anything", and it all comes down.
  function never(env, words, { shot, until }) {
    const s = setUp(env), rows = s.tall ? Math.min(4, words.length) : Math.min(3, Math.ceil(words.length / 2)), b = block(rowsOf(words, rows), s.tall ? 2.05 : 3.5, { most: 0.95, high: s.tall ? 3.3 : 2 }), low = Math.min(...b.map((q) => q.y - q.size * 0.4)), roll = dice(41 + shot.n), rest = b.map(() => [roll() - 0.5, roll() - 0.5, roll()]), off = Math.min(words[words.length - 1].start + 0.52, until - 0.62);
    return played(env, words, shot, (g, t, age) => {
      const mirrors = []; day(t, mirrors, s.tall); const u = Math.max(0, t - off), Y = 0.06 - low;
      speak(b, t, 0, Y, 0, { deep: 0.26, tint: BLACK, side: "#6b697a", emit: 0.7, more: (q, i) => { if (!u) return null; const v = Math.max(0, u - rest[i][2] * 0.22 - (q.y - low) * 0.05), fall = Math.min(q.y + Y - q.size * 0.12, 5.2 * v * v), k = clamp(fall / Math.max(0.01, q.y + Y - q.size * 0.12)); return { dy: -fall, dz: 0.7 * k * rest[i][2] + 0.3 * k, dx: rest[i][0] * 0.7 * k, rx: -1.35 * k, rz: rest[i][1] * 0.8 * k }; } });
      fire(s.tall ? 0.85 : 1.8, s.tall ? 0.4 : 0.5 + 0.05 * Math.sin(t * 2), s.tall ? -1.1 : 0.4, 0.5, t, { power: 1 - 0.5 * clamp(u) });
      const h = -low * 0.98; show(g, env, null, shot3(env, t, { at: [0.35 * Math.sin(0.4 + age * 0.35), h * 0.95 + 0.2, (s.tall ? 3.15 : 2.85) - 0.08 * age], to: [0, h * 0.92, 0], roll: 0.025 * Math.sin(t) }, { mirrors, lamp: [-0.9, 3.6, 2.4], power: 0.7, amb: 0.7, fog: "#a3a1ad", fogs: [5, 20], shade: [[[0, 1, 0], 0]], motes: 0 }));
    });
  }

  // "Buying a wedding ring". It's the kind you collect, until you're hit. The second time the line stops short, and there's no ring to have.
  function hoop(env, words, { shot }) {
    const s = setUp(env), cut = Math.max(1, words.findIndex((w) => /^wedding/.test(spell(w)))), one = block(rowsOf(words.slice(0, cut), s.tall ? 3 : 3), s.tall ? 1.95 : 1.85, { most: 0.62, high: 1.5 }), two = block(words.slice(cut).map((w) => [w]), 1.12, { most: 0.6, high: 0.95 }), last = words[words.length - 1], got = /^ring/.test(spell(last)), at = got ? last.start : words[cut].start, lost = got ? last.start + 0.62 : last.start + 0.12;
    const [ax, ay, bx, by] = s.tall ? [0, 2.72, 0, 1.0] : [-1.12, 1.32, 1.02, 1.32];
    return played(env, words, shot, (g, t, age) => {
      const mirrors = []; night(t, mirrors); speak(one, t, ax, ay, 0, { deep: 0.24, turn: { ry: s.tall ? 0 : 0.14 } }); speak(two, t, bx, by, 0.06, { deep: 0.2, more: () => (t > lost && got ? { alpha: 1 - clamp((t - lost) / 0.5) } : null) });
      const u = t - lost, seen = got ? u < 1.4 && (u < 0.55 || Math.floor(u * 16) % 2) : t > at - 0.05 && u < 0 && Math.floor(t * 18) % 2, k = pop(t, words[cut].start);
      if (k[0] && seen) { const turn = u > 0 ? u * 13 : 0.42 * Math.sin((t - at) * 2.4), hop = u > 0 ? Math.abs(Math.sin(Math.min(u * 4.2, 9.4))) * 0.55 * Math.exp(-u * 1.3) + lerp(by, 0.62, clamp(u * 2.4)) - 0 : by; put("hoop", "gold", stand(bx + (u > 0 ? u * 0.5 : 0), hop, 0, { ry: turn, sx: 1.72 * k[1] * (u > 0 ? 0.72 : 1), sy: 1.72 * k[1] * (u > 0 ? 0.72 : 1), sz: 1.4 }), { emit: 0.35 }); }
      fire(s.tall ? -0.78 : 0.05, 0.42 + 0.04 * Math.sin(t * 2), 0.8, 0.4, t);
      show(g, env, null, shot3(env, t, { at: [0.3 * Math.sin(age * 0.5), s.tall ? 1.75 : 1.35, (s.tall ? 3.35 : 2.85) - 0.06 * age], to: [0, s.tall ? 1.7 : 1.25, 0] }, { mirrors, lamp: [0.8, 2.3, 2], power: 1.3, amb: 0.28, fog: "#17151f", fogs: [3.6, 11] }));
    });
  }

  // "I have a question", and has it again, four times, going round and round. More of them each time.
  function question(env, words, { shot }) {
    const s = setUp(env), n = words.length, k = shot.k || 0, R = s.tall ? 1.02 : 1.5, tallest = 0.6, sweet = words.findIndex((w) => /^baby/.test(spell(w)));
    const wides = words.map((w) => Math.min(1.45, wide(spell(w)) * 0.75 * tallest) + 0.2), all = Math.max(TAU * R, wides.reduce((a, b) => a + b, 0)); let run = -wides[0] / 2;
    const place = wides.map((w) => { run += w / 2; const a = (run / all) * TAU; run += w / 2; return a; }), stops = words.map((w, i) => [w.start, place[i]]);
    return played(env, words, shot, (g, t, age) => {
      const mirrors = []; night(t, mirrors); const spin = glide(t, stops), y = s.tall ? 0.78 : 0.68, love = sweet >= 0 ? ease((t - words[sweet].start + 0.05) / 0.3) : 0;
      words.forEach((w, i) => { const [seen, z, hit] = pop(t, w.start); if (!seen) return; const a = place[i] - spin, size = Math.min(tallest, 1.45 / (wide(spell(w)) * 0.75)) * z, x = Math.sin(a) * R, zz = Math.cos(a) * R; letters(spell(w), x, y + 0.16 * hit + 0.12 * (1 - Math.cos(a)), zz, size, { ry: a, deep: 0.22, side: "#6d69a8", tint: Math.cos(a) > 0.9 ? PALE : "#a9a6ee", part: said(w, t) }); });
      const more = [[0, 0, 1], [-1.9, -1.8, 0.8], [1.9, -1.9, 0.8], [-3.4, -3.2, 0.9], [3.5, -3.3, 0.9], [-0.9, -4.2, 1], [1.2, -4.4, 1]].slice(0, [1, 3, 5, 7][Math.min(3, k)]);
      more.forEach(([x, z, m], i) => fire(x * (s.tall ? 0.52 : 1), (s.tall ? 1.95 : 1.62) * (i ? 1.05 : 1) + 0.06 * Math.sin(t * 2.2 + i), z, m * (s.tall ? 0.95 : 0.88), t + i, { from: love > 0 ? "ask" : "ball", form: love > 0 ? "heart" : "ask", turn: love > 0 ? love : k ? 1 : ease((t - words[Math.max(0, n - 2)].start + 0.2) / 0.4) }));
      show(g, env, null, shot3(env, t, { at: [0.2 * Math.sin(t * 0.7), 1.4, 3.2 - 0.07 * age], to: [0, s.tall ? 1.32 : 1.18, 0], roll: 0.03 * Math.sin(t * 1.3) }, { mirrors, lamp: [0, 1.7, 1.3], power: 1.15, amb: 0.24, fog: "#17151f", fogs: [4, 11] }));
    });
  }

  // "How do I really even matter": every word a step further off, and smaller. "To you" is the size of the sky.
  function matter(env, words, { shot }) {
    const s = setUp(env), big = words[words.length - 1], list0 = words.slice(0, -1);
    return played(env, words, shot, (g, t, age) => {
      const mirrors = []; day(t, mirrors, s.tall); list0.forEach((w, i) => { const [seen, k] = pop(t, w.start); if (!seen) return; const size = Math.min(s.tall ? 0.8 : 0.95, (s.tall ? 1.6 : 1.9) / (wide(spell(w)) * 0.75)), z = 1 - i * (s.tall ? 1.7 : 1.35), x = (i % 2 ? 1 : -1) * (s.tall ? 0.2 : 0.74) * (1 + i * 0.3); letters(spell(w), x, size * 0.42, z, size * k, { ry: (i % 2 ? -1 : 1) * 0.12, deep: 0.24, tint: BLACK, side: "#6b697a", emit: 0.7, part: said(w, t) }); });
      const u = land((t - big.start + 0.08) / 0.4); if (u > 0) letters(spell(big), 0, -3 + u * (s.tall ? 7.2 : 5.3), -11.5, s.tall ? 5 : 6, { tint: VIOLET, side: "#4d4a8a", deep: 0.12, emit: 1 });
      fire(s.tall ? 0.5 : 1.25, 0.3, 1.0, 0.3, t);
      show(g, env, null, shot3(env, t, { at: [0, s.tall ? 3.7 : 2.6, 3.5 + 0.1 * age], to: [0, s.tall ? 0.6 : 0.62, -1.9] }, { mirrors, lamp: [-1.6, 4.4, 2.6], power: 1.1, amb: 0.66, fog: "#a3a1ad", fogs: [7, 32], shade: [[[0, 1, 0], 0]], motes: 0 }));
    });
  }

  // "Laughing with another dude", seen through the window. Two flames out there. One in here.
  function pane(env, words, { shot }) {
    const s = setUp(env), W = s.tall ? 1.9 : 3.1, H = s.tall ? 2.5 : 1.95, Y = 1.5, b = block(rowsOf(words, s.tall ? 4 : 3), W * 0.86, { most: 0.44, high: H * 0.5 }), fun = words.find((w) => /^laugh/.test(spell(w))), last = words[words.length - 1];
    return played(env, words, shot, (g, t, age) => {
      const dim = { tint: [0.62, 0.6, 0.78, 1] }; for (const k of [-1, 1]) { flat("paper", k * (W / 2 + 2), HIGH / 2, 0, 4, HIGH + 1.4, {}, 1.4, 1.4, dim); put("box", "lacquer", stand(k * W / 2, Y, 0.02, { sx: 0.09, sy: H + 0.09, sz: 0.14 }), { tint: [1.5, 1.5, 1.6, 1] }); }
      flat("paper", 0, (Y + H / 2) + 1, 0, W, 2, {}, 1.4, 1.4, dim); flat("paper", 0, (Y - H / 2) - 1, 0, W, 2, {}, 1.4, 1.4, dim); for (const y of [Y + H / 2, Y - H / 2]) put("box", "lacquer", stand(0, y, 0.03, { sx: W + 0.2, sy: 0.09, sz: 0.2 }), { tint: [1.5, 1.5, 1.6, 1] });
      flat("stone", 0, 0, -13, 50, 26, UP, 3.2, 3.2, { emit: 0.55, tint: [0.62, 0.61, 0.74, 1] }); ring("city", 8.6, 27, 8.6, { tint: [1.25, 1.2, 1.35, 1] }); flat("sky", 0, 8, -29, 70, 26, {}, 22, 18, { emit: 1, fogs: NEVER, tint: [1.1, 1.05, 1.25, 1] });
      const ha = fun && t > fun.start ? Math.abs(Math.sin((t - fun.start) * 9)) * 0.2 : 0, warm = ease((t - last.start) / 0.35), close = s.tall ? 0.4 : 0.62, y = s.tall ? 0.42 : 0.42;
      fire(-close + 0.1 * warm, y + ha, -1.5, 0.52, t, { hue: "#c98ad0" }); fire(close - 0.1 * warm, y + 0.2 - ha, -1.5, 0.52, t + 3, { hue: "#58b8a0" }); if (warm > 0) fire(0, y + (s.tall ? 0.62 : 0.5) + 0.04 * Math.sin(t * 6), -1.4, 0.32 * warm, t, { form: "heart", hue: "#c98ad0" });
      speak(b, t, 0, Y + H * 0.2, 0.05, { deep: 0.14 });
      fire(s.tall ? -0.55 : -1.1, 0.42, 0.75, 0.34, t, { power: 0.62 });
      show(g, env, null, shot3(env, t, { at: [0.12 * Math.sin(t * 0.7), 1.42, (s.tall ? 2.25 : 2.55) - 0.07 * age], to: [0, 1.4, 0] }, { lamp: [-0.6, 0.9, 1.2], power: 0.55, amb: 0.16, fog: "#15131d", fogs: [7, 24] }));
    });
  }

  // "You make me hate my face so much." Two mirrors facing each other: every word goes back and back, and every other one is the wrong way round.
  function facing(env, words, { shot }) {
    const s = setUp(env), W = s.tall ? 1.9 : 3.3, H = s.tall ? 3.3 : 2, pace = 1.55, step = 1.25, bend = (z) => [0.02 * z * z, 0.16 * z + 0.012 * z * z];
    return played(env, words, shot, (g, t, age) => {
      const run = age * pace; for (let i = 0; i < 12; i++) { const d = i * step + (run % step), [x, y] = bend(d); put("frame", "lacquer", stand(x, y, 0.35 - d, { sx: W, sy: H, sz: 1.6 }), { tint: [1.6, 1.56, 1.8, 1], emit: 0.14 }); }
      words.forEach((w, i) => { const [seen, k, hit] = pop(t, w.start); if (!seen) return; const u = Math.max(0, t - w.start), next = words[i + 1], stay = next ? Math.min(u, next.start - w.start) * 0.12 : u * 0.12, d = stay * pace + (next ? Math.max(0, t - next.start) * pace * 1.8 + 0.55 * land((t - next.start) / 0.12) : 0); if (d > 13) return; const [x, y] = bend(d), turn = next ? Math.PI * ease((t - next.start - 0.05) / 0.3) : 0, size = Math.min(s.tall ? 0.8 : 0.98, (W * 0.84) / (wide(spell(w)) * 0.75));
        letters(spell(w), x, y - 0.42 + (next && t > next.start ? (s.tall ? 0.8 : 0.74) * land((t - next.start) / 0.16) : 0) + 0.24 * d, -d, size * k, { ry: turn, rz: 0.05 * hit, tint: next && t > next.start ? "#a9a6ee" : PALE, side: next && t > next.start ? "#a9a6ee" : undefined, deep: 0.16, layers: next && t > next.start + 0.4 ? 1 : 6, thin: d > 1.6 ? 0.16 : 0.42, part: said(w, t) }); });
      fire(s.tall ? 0.5 : 1.15, s.tall ? -1.15 : -0.62, 0.35, 0.42, t);
      show(g, env, null, shot3(env, t, { at: [0.12 * Math.sin(t * 0.8), 0, s.tall ? 2.15 : 2.2], to: [0, 0.04, -1], roll: 0.04 * Math.sin(t * 0.6) }, { lamp: [0.2, 0.3, 1.3], power: 1.25, amb: 0.42, fog: "#15131f", fogs: [2.8, 13], lunge: 0.4 }));
    });
  }

  // On its own out there. The shouting in brackets is somebody else's sample, so it's only a subtitle, and the game pauses to look at it.
  function alone(env, words, { shot }) {
    const s = setUp(env), cut = words.findIndex((w) => /^\(/.test(w.text)), mine = cut >= 0 ? words.slice(0, cut) : words, aside = cut >= 0 ? words.slice(cut) : [], b = mine.length ? block(rowsOf(mine, s.tall ? 4 : 2), s.tall ? 1.95 : 3.3, { most: 0.72, high: s.tall ? 2.1 : 1.3 }) : [], low = b.length ? Math.min(...b.map((q) => q.y - q.size * 0.4)) : 0, stop = aside.length ? aside[0].start - 0.05 : 1e9;
    return played(env, words, shot, (g, t0, age) => {
      const t = Math.min(t0, stop); const mirrors = []; night(t, mirrors); speak(b, t, 0, 0.95 - low, -0.7, { deep: 0.2 });
      fire(0, 0.42 + 0.03 * Math.sin(t * 1.8), 0.55, 0.5, t, { power: 0.8 });
      const world = shot3(env, t, { at: [0.5 - 0.16 * Math.min(age, stop - shot.from), 1.2, 3.1], to: [0, s.tall ? 1.28 : 1.02, -0.4] }, { mirrors, lamp: [0, 0.8, 1.1], power: 0.95, amb: 0.26, fog: "#17151f", fogs: [3.6, 11] });
      show(g, env, (c, w, h, high) => { if (!aside.length || t0 < stop) return; c.fillStyle = "rgba(11,9,12,0.5)"; c.fillRect(0, 0, w, high); speech(c, aside, w, h, t0, { small: true, tall: s.tall }); }, world);
    });
  }

  // Nobody singing: the title in the mirror, the wrong way round.
  function field(env, words, { shot, title }) {
    const s = setUp(env), name = String(title || "mirrors demo").split(/\s+/).slice(0, 4).map((w) => ({ text: w, start: -9, end: -8 })), b = block(name.map((w) => [w]), 1.5, { most: 0.6, high: 1.2 });
    return played(env, words, shot, (g, t, age) => {
      const mirrors = []; night(t, mirrors); hang(mirrors, 0, 1.25, -0.6, 2, 2.2, { rx: -0.05 });
      speak(b, t, 0, 1.2, 1.9, { turn: { ry: Math.PI } }); fire(0.7, 0.7, 0.6, 0.6, t);
      show(g, env, null, shot3(env, t, { at: [0.9 * Math.sin(t * 0.3), 1.4, 3.2 - 0.03 * age], to: [0, 1.15, -0.6] }, { mirrors, lamp: [0.6, 1.8, 1.4], power: 1, amb: 0.4, fog: "#2b2938", fogs: [4, 13] }));
    });
  }

  /* ---------- The film ---------- */

  const PLOT = [
    [/take down/, "hall", HOUSE], [/\bnose\b|\bmouth\b/, "glass", HOUSE], [/laugh about|sad about/, "under", OUT], [/phone|ringing|leave me/, "phone", HOUSE], [/flaws/, "flaws", OUT], [/doing wrong|won't you tell/, "sheet", WHITE],
    [/lying|the feeling/, "tipped", HOUSE], [/couch/, "couch", HOUSE], [/^oh,? well|^well\b/, "well", HOUSE], [/want from me|talk to me/, "talk", OUT], [/wedding|ring$/, "hoop", OUT], [/question/, "question", OUT],
    [/matter/, "matter", OUT], [/outside|another/, "pane", HOUSE], [/my face/, "facing", HOUSE], [/ever feel|\bgun\b/, "alone", OUT],
  ];
  // The app cuts long lines in two. These scenes want them in one piece.
  const whole = (lines) => lines.reduce((o, l) => { const p = o[o.length - 1]; if (p && l.line !== undefined && p.line === l.line) Object.assign(p, { words: [...p.words, ...l.words], text: `${p.text} ${l.text}`, end: l.end }); else o.push({ ...l }); return o; }, []);
  function script({ lines, duration }) {
    forget();
    const shots = [], count = {}, nth = (k) => (count[k] = (count[k] ?? -1) + 1), sung = whole(lines.filter((l) => l.words.length)), scenes = sung.map((l) => (PLOT.find(([re]) => re.test(l.text.toLowerCase())) || [0, "never", OUT]));
    // How long the first two lines of each chorus take: when that grows, the song has been slowed down.
    const starts = sung.map((l, i) => (scenes[i][1] === "hall" && (!i || scenes[i - 1][1] !== "hall") ? i : -1)).filter((i) => i >= 0), pace = starts.map((i) => (sung[i + 3] ? sung[i + 3].start - sung[i].start : 0)); let round = -1;
    sung.forEach((l, i) => {
      const next = sung[i + 1], [, name, way] = scenes[i], fresh = starts.includes(i); if (fresh) round++;
      const n = fresh || !["hall", "glass", "under", "phone", "flaws", "sheet"].includes(name) ? nth(name) : (count[name] = Math.max(0, round)), slow = round > 0 && pace[round] > pace[0] * 1.09;
      const s = { from: Math.max(0, l.words[0].start - 0.1), until: next ? next.words[0].start - 0.1 : duration, scene: name === "hall" && round === 1 ? "corridor" : name, way, words: l.words.map((w) => ({ ...w, act: undefined })), label: l.label, chorus: l.chorus, wipe: "cut", n, slow };
      if (name === "under") { s.down = /sad/.test(l.text.toLowerCase()); const m = sung[i + (s.down ? -1 : 1)]; if (m && scenes[i + (s.down ? -1 : 1)][1] === "under") s.mate = m.words; }
      if (name === "question") s.k = n; if (name === "well") s.k = n % 2; if (!next && name === "sheet") s.ends = true;
      const prev = shots[shots.length - 1]; if (prev && s.from <= prev.from) s.from = prev.from + 0.05; shots.push(s);
    });
    if (shots.length && shots[0].from > 4) shots.unshift({ from: 0, until: shots[0].from, scene: "field", way: OUT, words: [], label: "", wipe: "cut" });
    const end = shots[shots.length - 1], sang = end && end.words.length ? end.words[end.words.length - 1].end : 0; if (end && !end.ends && duration - sang > 3.5) shots.push({ from: sang + 1.6, until: duration, scene: "field", way: OUT, words: [], label: "", wipe: "cut" });
    return shots;
  }

  return {
    id: "mirrors", name: "mirrors demo",
    match: (title, artists) => /^mirrors demo\b/i.test(title) && artists.some((a) => /^overtonight( throwaways)?$/i.test(a)),
    casts: [{ loud: ["arimo"], voice: "arimo", odd: "arimo" }], needs: ["arimo"], hits: ["slam"], knock: 0, shout: 0, gusto: 0, grit: 0.2, ways: [HOUSE, OUT, WHITE], wipes: ["cut"], odds: {}, titles: ["field"],
    photos: [], inks: INKS, scenes: { hall, corridor, glass, under, phone, flaws, sheet, tipped, couch, well, talk, never, hoop, question, matter, pane, facing, alone, field }, script,
  };
});
