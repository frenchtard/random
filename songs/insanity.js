// "Virtual Insanity" by Jamiroquai. The video's room, rebuilt: pale concrete, light behind the upper walls, and a floor
// that won't keep still. Nobody dances in it. The words are the furniture: solid letters that glide, stack, get squeezed
// by the walls, twisted, flooded and sent underground. The hat turns up on its own.
// The room's light was worked out in Blender (see `room/README.md`); everything else is drawn live with WebGL.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp, TAU, dice } = kit;
  const PALE = "#dfe1e3", STEEL = "#95a1ab", FLOOR = "#788893", NAVY = "#17128a", INK = "#08070b", RED = "#7d0a0c";
  const [ROOM, DARK, WIRE] = [0, 1, 2];
  const INKS = [
    { ground: "#b9c4cf", hero: INK, a: NAVY, b: PALE, mode: "source-over" },
    { ground: "#10131a", hero: PALE, a: "#3b3fd6", b: STEEL, mode: "source-over" },
    { ground: "#070a2a", hero: "#cfe0ff", a: "#4a63ff", b: STEEL, mode: "source-over" },
  ];
  const rgb = (c) => [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2);
  const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, land = (u) => 1 - (1 - clamp(u)) ** 3, fract = (x) => x - Math.floor(x);
  // Arrives fast, goes a little too far, comes back: something heavy on a smooth floor.
  const glide = (u) => (u <= 0 ? 0 : 1 - Math.exp(-u * 5.2) * Math.cos(u * 4.4));
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  // Spelt your way if you've respelt it. Words aren't stretched for you in here: the letters are props with places to be.
  const spell = (w) => ((w.yours && w.sung) || w.text || "").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘`]/g, "'").replace(/[^A-Z0-9'!?&-]/g, "") || "-";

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
  function lens(fov, aspect, lift = 0, near = 0.05, far = 60) {
    const k = 1 / Math.tan(fov / 2), x = aspect > 1 ? k / aspect : k, y = aspect > 1 ? k : k * aspect;
    return new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, -lift, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
  }

  /* ---------- The graphics card ---------- */

  const HALF = 3.2, NEAR = 3, FAR = -11, TOP = 4.8; // the room, in metres

  // What everything solid is lit by. A shiny thing really does reflect this room: the tubes, the slots, the windows, the door.
  const LIT = `precision highp float; varying vec3 W, N, O; varying float A; uniform vec3 eye, colour; uniform vec4 skin, light, clipy; uniform vec3 hue; uniform float pass, shell, wide;
    float hash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
    float puff(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
    float band(float x, float a, float b, float s) { return smoothstep(a - s, a + s, x) * (1. - smoothstep(b - s, b + s, x)); }
    vec3 seen(vec3 d, float s) {
      vec3 h = vec3(${HALF} * wide, ${TOP / 2}, ${(NEAR - FAR) / 2}.), t = (sign(d) * h - (W - vec3(0., ${TOP / 2}, ${(NEAR + FAR) / 2}.))) / (d + vec3(1e-5)); float k = min(t.x, min(t.y, t.z)); vec3 p = W + d * k; float x = abs(p.x) / wide, on; vec3 c;
      if (k == t.y) { if (d.y < 0.) return vec3(.17, .21, .27) * light.x; c = vec3(.36, .43, .52); on = 2.6 * band(x, .87, 1.03, .05 + s) * band(fract((p.z + .1) / 2.), .1, .8, .06) + 1.5 * smoothstep(2.4 - s, 2.55 + s, x); }
      else if (k == t.x) { c = mix(vec3(.46, .50, .55), vec3(.24, .30, .37), smoothstep(2.9 - s, 3.15 + s, p.y)); on = 1.5 * band(p.y, 2.5, 3.0, .08 + s) + 2.4 * band(p.y, 1.28, 2.02, .03 + s) * band(p.z, -6.5, -5., .03 + s); }
      else { c = vec3(.40, .44, .49); on = p.z < 0. ? 1.8 * band(x, .51, .61, .02 + s) * step(p.y, 2.16) : 0.; }
      return c * light.x * hue + on * light.y * hue; }
    void main() {
      if ((W.y - clipy.x) * clipy.y < 0.) discard; vec3 n = normalize(N), v = normalize(eye - W);
      if (shell > 0. && hash(floor(O * 88.)) < shell * 1.05) discard;
      if (pass > .5) { gl_FragColor = vec4(exp(-1.5 * max(0., W.y - clipy.z)), 1., 0., 1.); return; }
      if (skin.w > 0.) n = normalize(n + skin.w * (vec3(puff(O * 26.), puff(O * 26. + 7.), puff(O * 26. + 13.)) - .5));
      if (dot(n, v) < 0. && skin.z < 1.) n = -n;
      float g = clamp(dot(n, v), 0., 1.), rim = pow(1. - g, 5.), low = mix(.5, 1., smoothstep(0., .8, W.y - clipy.z)) * A;
      vec3 day = mix(vec3(.26, .31, .38), vec3(.98, 1.02, 1.08), n.y * .5 + .5) ; day *= mix(.30, 1.12, smoothstep(.25, .95, max(abs(n.z), max(0., n.y) * .9)));
      vec3 c = colour * day * low * light.x * hue * (1. + skin.z * 2.2 * pow(1. - g, 2.)) + seen(reflect(-v, n), skin.y) * (.03 + .97 * rim) * skin.x * low * mix(.45, 1., smoothstep(.2, .8, max(abs(n.z), n.y)));
      c += colour * light.w; if (light.z > 0.) { float e = pow(1. - g, 1.6), scan = .75 + .25 * sin(W.y * 90.); c = mix(c, vec3(.10, .17, 1.) * (.10 + 1.5 * e) * scan + vec3(.5, .62, 1.) * e * e * 1.2 + colour * .5, light.z); }
      if (shell > 0.) c *= .45 + 1.1 * shell; c = c / (1. + max(0., max(c.r, max(c.g, c.b)) - .8) * .6); gl_FragColor = vec4(pow(c, vec3(.4545)), 1.); }`;
  // A letter: its outline lies between the narrowest and the widest the font goes, and the whole word can be wrung like a towel.
  const SLABV = `attribute vec4 p, n; uniform mat4 VP, M; uniform vec4 L, T; uniform float shell; varying vec3 W, N, O; varying float A;
    vec2 turn(vec2 a, float k) { float c = cos(k), s = sin(k); return vec2(a.x * c - a.y * s, a.x * s + a.y * c); }
    void main() { vec3 q = vec3(mix(p.x, p.z, L.y) / 8192. + L.x, mix(p.y, p.w, L.y) / 8192., n.w / 127. * L.z * .5), m = n.xyz / 127.; O = q; float a = T.x + T.y * q.x; q.yz = turn(q.yz - vec2(T.w, 0.), a) + vec2(T.w, 0.); m.yz = turn(m.yz, a); float b = T.z * (q.y - .5); q.xz = turn(q.xz - vec2(L.w, 0.), b) + vec2(L.w, 0.); m.xz = turn(m.xz, b);
      vec4 w = M * vec4(q, 1.); W = w.xyz; N = mat3(M) * m; A = 1.; gl_Position = VP * w; }`;
  const MESHV = `attribute vec4 p, n; uniform mat4 VP, M; uniform vec4 L; uniform float shell; varying vec3 W, N, O; varying float A; void main() { vec3 q = p.xyz / 12000., m = n.xyz / 127.; O = q; q += m * shell * L.x; vec4 w = M * vec4(q, 1.); W = w.xyz; N = mat3(M) * m; A = p.w / 255.; gl_Position = VP * w; }`;
  // The room itself: pictures of baked light, plus the lamps.
  const ROOMV = `attribute vec3 p; attribute vec2 u; attribute vec4 c; uniform mat4 VP; uniform float wide, deep; varying vec3 W; varying vec2 U; varying vec4 C; void main() { W = vec3(p.x * wide, p.y + deep, p.z); U = u; C = c; gl_Position = VP * vec4(W, 1.); }`;
  const GRID = `float line(float x, float w) { return 1. - smoothstep(0., w, abs(fract(x - .5) - .5)); } float grid(vec3 p, vec3 eye) { float w = .006 + .0035 * length(p - eye); vec3 q = p / .8; return max(line(q.x + .5, w), max(line(q.y + .5, w), line(q.z, w))); }`;
  const ROOMF = `precision highp float; varying vec3 W; varying vec2 U; varying vec4 C; uniform sampler2D tex; uniform vec4 light, clipy; uniform vec3 hue, eye; ${GRID}
    void main() { if ((W.y - clipy.x) * clipy.y < 0.) discard; vec3 k = texture2D(tex, U).rgb, c; if (C.a > .5) c = min(vec3(1.), C.rgb * light.y) * mix(vec3(1.), hue, .6); else { c = pow(k * C.rgb, vec3(1. + .7 * (1. - min(1., light.x)))) * pow(light.x, .4545) * hue; }
      if (light.z > 0.) c = mix(c, vec3(.02, .03, .13) + vec3(.25, .36, 1.) * grid(W, eye) * (1.2 / (1. + .09 * length(W - eye))), light.z * (C.a > .5 ? .82 : 1.)); gl_FragColor = vec4(c, 1.); }`;
  // The floor: what's on it darkens it, and it gives a little of everything back. The flood uses the same trick, much stronger.
  const FLOORF = `precision highp float; varying vec3 W; varying vec2 U; uniform sampler2D tex, dark, back; uniform vec4 light, area, pool; uniform vec3 hue, eye; uniform vec2 size; uniform float time; ${GRID}
    float near(vec2 o, float r) { vec2 u = (W.xz + o * r - area.xy) / area.z * .5 + .5; return u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1. ? 0. : texture2D(dark, u).r; }
    float under(float r) { float s = near(vec2(0.), r); s += near(vec2(.53, .17), r) + near(vec2(-.41, .46), r) + near(vec2(-.2, -.62), r) + near(vec2(.33, -.38), r) + near(vec2(.92, -.3), r) + near(vec2(.55, .8), r) + near(vec2(-.35, .94), r) + near(vec2(-.95, .1), r) + near(vec2(-.7, -.7), r) + near(vec2(.1, -.98), r) + near(vec2(.05, .45), r); return s / 12.; }
    void main() { vec2 s = gl_FragCoord.xy / size; vec3 v = normalize(eye - W); float wet = pool.w, r = pow(1. - max(0., v.y), wet > 0. ? 3. : 4.); vec2 o = vec2(0.); if (wet > 0.) o = .012 * vec2(sin(W.x * 7. + time * 1.7) + sin(W.z * 11. - time * 2.1), sin(W.z * 9. + time * 1.9) + cos(W.x * 5. - W.z * 4. + time)) ;
      float b = wet > 0. ? .0015 : .007; vec3 m = texture2D(back, s + o).rgb * .28 + (texture2D(back, s + o + vec2(b, b * .6)).rgb + texture2D(back, s + o - vec2(b, b * .6)).rgb + texture2D(back, s + o + vec2(-b * .6, b * 1.6)).rgb + texture2D(back, s + o + vec2(b * .6, -b * 1.6)).rgb) * .18;
      float d = under(.11) * .62 + under(.5) * .75; vec3 c = texture2D(tex, U).rgb; c = pow(c, vec3(1. + .7 * (1. - min(1., light.x)))) * pow(light.x, .4545) * hue;
      if (wet > 0.) { c = pool.rgb * (.5 + .5 * light.x) * (1. - .5 * min(1., d)); c = mix(c, m * vec3(1., .42, .42), .16 + .6 * r); } else { c *= 1. - .86 * min(1., d); c = mix(c, m, .10 + .5 * r); }
      if (light.z > 0.) c = mix(c, vec3(.015, .02, .10) * (1. - .7 * min(1., d)) + vec3(.25, .36, 1.) * grid(W, eye) * (1.2 / (1. + .09 * length(W - eye))) + m * .35, light.z); gl_FragColor = vec4(c, 1.); }`;

  let thinnest = 0.92; // how far a letter may be squeezed past the font's narrowest: more on a phone held upright
  let kitbag = null, wanted = null, G = null, broken = false;
  // Everything the film needs from the folder. Asked for once, when the song comes up.
  function fetchAll() {
    if (typeof Image === "undefined") return null;
    return (wanted ||= Promise.all([...["letters", "sofa"].map((f) => fetch(`room/${f}.bin`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(f))))), ...["left", "back", "floor", "over", "ceiling"].map((f) => { const i = new Image(); i.src = `room/${f}.webp`; return i.decode().then(() => i); })])
      .then(([letters, sofa, ...pics]) => { kitbag = { font: readLetters(letters), seats: readSeats(sofa), pics }; }).catch((e) => { wanted = null; if (typeof console !== "undefined") console.warn("Virtual Insanity's room didn't arrive:", e.message); }));
  }

  // Outlines in, solid letters out: a front, a back, and sides with softened edges.
  function readLetters(buf) {
    const v = new DataView(buf), many = v.getUint16(4, true), glyphs = new Map(), P = [], N = [], I = []; let at = 6;
    for (let g = 0; g < many; g++) {
      const [code, a0, a1, rings, n, ...cuts] = [0, 2, 4, 6, 8, 10, 12, 14].map((o) => v.getUint16(at + o, true)); at += 16; const lens = []; for (let i = 0; i < rings; i++, at += 2) lens.push(v.getUint16(at, true));
      const grab = () => { const o = []; for (let i = 0; i < n; i++, at += 4) o.push([v.getInt16(at, true), v.getInt16(at + 2, true)]); return o; }, [oa, ob, ia, ib] = [grab(), grab(), grab(), grab()], norm = () => { const o = []; for (let i = 0; i < n; i++, at += 2) o.push([v.getInt8(at), v.getInt8(at + 1)]); return o; }, [na, nb] = [norm(), norm()];
      const put = (a, b, nx, ny, nz, z) => { P.push(a[0], a[1], b[0], b[1]); N.push(nx, ny, nz, z); return P.length / 4 - 1; }, first = I.length; let from = 0;
      for (const len of lens) { for (let i = 0; i < len; i++) {
        const p = from + i, q = from + ((i + 1) % len), soft = (x, y) => (x[0] * y[0] + x[1] * y[1]) / 16129 > 0.78, m = (x, y) => { const a = x[0] + y[0], b = x[1] + y[1], l = Math.hypot(a, b) || 1; return [(a / l) * 127, (b / l) * 127]; }, np = soft(na[p], nb[p]) ? m(na[p], nb[p]) : nb[p], nq = soft(na[q], nb[q]) ? m(na[q], nb[q]) : na[q];
        const col = (k, d) => [[ia, ib, 0.35, -0.94, -127], [oa, ob, 0.93, -0.37, -110], [oa, ob, 0.93, 0.37, 110], [ia, ib, 0.35, 0.94, 127]].map(([a, b, s, z, h]) => put(a[k], b[k], d[0] * s, d[1] * s, z * 127, h)), a = col(p, np), b = col(q, nq); for (let k = 0; k < 3; k++) I.push(a[k], b[k], b[k + 1], a[k], b[k + 1], a[k + 1]);
      } from += len; }
      const sides = [first, I.length - first], caps = [1, -1].map((z) => { const o = P.length / 4; for (let i = 0; i < n; i++) put(ia[i], ib[i], 0, 0, 127 * z, 127 * z); return o; }), faces = [];
      for (const tris of cuts) { const f = I.length; for (let i = 0; i < tris * 3; i++) I.push(caps[0] + v.getUint8(at + i)); for (let i = 0; i < tris * 3; i++) I.push(caps[1] + v.getUint8(at + i)); at += tris * 3; faces.push([f, I.length - f]); }
      if (at % 2) at++; glyphs.set(String.fromCharCode(code), { thin: a0 / 8192, fat: a1 / 8192, sides, faces });
    }
    return { glyphs, P: new Int16Array(P), N: new Int8Array(N), I: new Uint16Array(I) };
  }
  function readSeats(buf) {
    const v = new DataView(buf), out = []; let at = 4;
    for (let k = 0; k < 2; k++) {
      const n = v.getUint16(at, true), t = v.getUint16(at + 2, true); at += 4; const P = new Int16Array(n * 4), N = new Int8Array(n * 4), I = new Uint16Array(t * 3);
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++, at += 2) P[i * 4 + j] = v.getInt16(at, true); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++, at++) N[i * 4 + j] = v.getInt8(at); for (let i = 0; i < n; i++, at++) P[i * 4 + 3] = Math.min(255, 70 + v.getUint8(at) * 1.5); for (let i = 0; i < t * 3; i++, at += 2) I[i] = v.getUint16(at, true);
      out.push({ P, N, I });
    }
    return out;
  }
  // The hat: a tall crown that bulges, a ribbon's worth of dent, and a brim with ideas of its own.
  function hatShape() {
    const line = [[0, 0.60], [0.10, 0.605], [0.20, 0.59], [0.265, 0.545], [0.285, 0.47], [0.275, 0.38], [0.25, 0.29], [0.225, 0.21], [0.215, 0.16], [0.225, 0.135], [0.29, 0.125], [0.38, 0.12], [0.445, 0.115], [0.47, 0.09], [0.445, 0.055], [0.36, 0.035], [0.25, 0.03], [0.21, 0.02], [0.20, 0.05], [0, 0.07]], m = 40, P = [], N = [], I = [];
    line.forEach(([r, y], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], [dx, dy] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(dx, dy); for (let j = 0; j <= m; j++) { const k = (j / m) * TAU, wob = 1 + 0.035 * Math.sin(k * 2 + 1) + 0.02 * Math.sin(k * 3 + y * 9), sag = r > 0.3 ? 0.05 * Math.cos(k * 2) * ((r - 0.3) / 0.17) : 0; P.push(Math.cos(k) * r * wob * 12000, (y + sag) * 12000, Math.sin(k) * r * wob * 12000, 255); N.push((-dy / l) * -Math.cos(k) * -127, (dx / l) * 127, (-dy / l) * Math.sin(k) * 127, 0); } });
    for (let i = 0; i < line.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    return { P: new Int16Array(P), N: new Int8Array(N), I: new Uint16Array(I) };
  }

  // The room as triangles: [x, y, z, u, v, r, g, b, lamp?], sorted by the picture they wear.
  function roomShape() {
    const sets = [[], [], [], [], []], plain = [], floor = [], q = (to, c, uv, col = [1, 1, 1, 0]) => { for (const i of [0, 1, 2, 0, 2, 3]) to.push(...c[i], ...uv[i], ...col); }, UV = [[0, 0], [1, 0], [1, 1], [0, 1]], BACK = [[1, 0], [0, 0], [0, 1], [1, 1]], W = HALF, UP = 3.07, IN = 2.45;
    const lamp = (r, g, b) => [r, g, b, 1], paint = (k) => [k * 0.9, k * 0.96, k * 1.03, 0], flat = UV.map(() => [0.5, 0.5]);
    for (const s of [-1, 1]) {
      const side = (x0, y0, x1, y1, z0 = NEAR, z1 = FAR) => [[s * x0, y0, z0], [s * x0, y0, z1], [s * x1, y1, z1], [s * x1, y1, z0]]; q(sets[0], side(W, 0, W, UP), UV); q(sets[2], side(IN + 0.12, 2.72, IN - 0.05, 4.35), UV);
      q(plain, side(W, UP, IN + 0.12, UP), flat, lamp(1.05, 1.08, 1.1)); q(plain, side(W, 4.73, IN - 0.05, 4.73), flat, lamp(1.05, 1.08, 1.1)); q(plain, side(IN - 0.05, 4.35, IN + 0.02, 4.36), flat, lamp(0.9, 0.95, 1)); q(plain, side(W - 0.006, 1.28, W - 0.006, 2.02, -5, -6.5), flat, lamp(1.2, 1.2, 1.2)); q(plain, side(W - 0.02, 4.35, W - 0.02, 4.8), flat, lamp(1, 1, 1));
      const door = (x0, x1, y1, col, z) => q(plain, [[x0, 0, z], [x1, 0, z], [x1, y1, z], [x0, y1, z]], flat, col); door(s * 0.51, s * 0.61, 2.16, lamp(1.15, 1.17, 1.2), FAR + 0.04); if (s > 0) door(-0.51, 0.51, 2.12, paint(0.6), FAR + 0.03);
    }
    q(sets[1], [[-W, 0, FAR], [W, 0, FAR], [W, TOP, FAR], [-W, TOP, FAR]], UV); q(plain, [[W, 0, NEAR], [-W, 0, NEAR], [-W, TOP, NEAR], [W, TOP, NEAR]], flat, paint(0.8)); q(sets[3], [[-W, TOP, FAR], [W, TOP, FAR], [W, TOP, NEAR], [-W, TOP, NEAR]], UV); q(floor, [[-W, 0, NEAR], [W, 0, NEAR], [W, 0, FAR], [-W, 0, FAR]], UV);
    const box = (x, y, z, sx, sy, sz, under, front, on) => { const [a, b, c, d, e, f] = [x - sx / 2, x + sx / 2, y - sy / 2, y + sy / 2, z + sz / 2, z - sz / 2], k = (v) => (on ? lamp(...v) : paint(v)); q(plain, [[a, c, e], [b, c, e], [b, d, e], [a, d, e]], flat, k(front)); q(plain, [[a, c, f], [b, c, f], [b, c, e], [a, c, e]], flat, k(under)); if (sx < 1) for (const s of [a, b]) q(plain, [[s, c, e], [s, c, f], [s, d, f], [s, d, e]], flat, k(front)); };
    for (let i = 0; i < 7; i++) box(0, 4.62, 1.6 - i * 2, 2 * IN, 0.3, 0.12, 0.55, 0.68); for (const x of [-0.95, 0.95]) for (let i = 0; i < 6; i++) box(x, 4.42, 0.6 - i * 2, 0.055, 0.055, 1.2, [1.3, 1.29, 1.25], [1.3, 1.29, 1.25], true);
    return { runs: [sets[0], sets[1], sets[2], sets[3], plain, floor], pics: [0, 1, 3, 4, -1, 2] };
  }

  function machine() {
    if (G || broken || !kitbag) return G;
    try {
      const c = canvas(64, 64), l = c.getContext("webgl", { alpha: false, antialias: true, depth: true, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true }); if (!l) { broken = true; return null; }
      const make = (vs, fs, names) => { const p = l.createProgram(); for (const [k, s] of [[l.VERTEX_SHADER, vs], [l.FRAGMENT_SHADER, fs]]) { const o = l.createShader(k); l.shaderSource(o, s); l.compileShader(o); if (!l.getShaderParameter(o, l.COMPILE_STATUS)) throw new Error(l.getShaderInfoLog(o)); l.attachShader(p, o); } names.forEach((n, i) => l.bindAttribLocation(p, i, n)); l.linkProgram(p); if (!l.getProgramParameter(p, l.LINK_STATUS)) throw new Error(l.getProgramInfoLog(p)); const at = {}; for (let i = 0; i < l.getProgramParameter(p, l.ACTIVE_UNIFORMS); i++) { const { name } = l.getActiveUniform(p, i); at[name] = l.getUniformLocation(p, name); } return { p, at }; };
      const hold = (kind, data) => { const b = l.createBuffer(); l.bindBuffer(kind, b); l.bufferData(kind, data, l.STATIC_DRAW); return b; }, mesh = (m) => ({ P: hold(l.ARRAY_BUFFER, m.P), N: hold(l.ARRAY_BUFFER, m.N), I: hold(l.ELEMENT_ARRAY_BUFFER, m.I), n: m.I.length });
      const pic = (src) => { const t = l.createTexture(); l.bindTexture(l.TEXTURE_2D, t); l.pixelStorei(l.UNPACK_FLIP_Y_WEBGL, true); if (src) l.texImage2D(l.TEXTURE_2D, 0, l.RGB, l.RGB, l.UNSIGNED_BYTE, src); else l.texImage2D(l.TEXTURE_2D, 0, l.RGB, 1, 1, 0, l.RGB, l.UNSIGNED_BYTE, new Uint8Array([255, 255, 255])); const pow = src && !(src.naturalWidth & (src.naturalWidth - 1)) && !(src.naturalHeight & (src.naturalHeight - 1)); if (pow) l.generateMipmap(l.TEXTURE_2D); l.texParameteri(l.TEXTURE_2D, l.TEXTURE_MIN_FILTER, pow ? l.LINEAR_MIPMAP_LINEAR : l.LINEAR); l.texParameteri(l.TEXTURE_2D, l.TEXTURE_MAG_FILTER, l.LINEAR); l.texParameteri(l.TEXTURE_2D, l.TEXTURE_WRAP_S, l.CLAMP_TO_EDGE); l.texParameteri(l.TEXTURE_2D, l.TEXTURE_WRAP_T, l.CLAMP_TO_EDGE);
        const e = pow && l.getExtension("EXT_texture_filter_anisotropic"); if (e) l.texParameterf(l.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };
      const plate = () => ({ f: l.createFramebuffer(), t: l.createTexture(), d: l.createRenderbuffer(), w: 0, h: 0 }), room = roomShape(), runs = []; let n = 0; for (const r of room.runs) { runs.push([n, r.length / 9]); n += r.length / 9; }
      G = { c, l, slab: make(SLABV, LIT, ["p", "n"]), solid: make(MESHV, LIT, ["p", "n"]), walls: make(ROOMV, ROOMF, ["p", "u", "c"]), ground: make(ROOMV, FLOORF, ["p", "u", "c"]), font: mesh(kitbag.font), sofa: mesh(kitbag.seats[0]), chair: mesh(kitbag.seats[1]), hat: mesh(hatShape()), room: hold(l.ARRAY_BUFFER, new Float32Array(room.runs.flat())), runs, wears: room.pics, pics: kitbag.pics.map(pic), white: pic(null), dark: plate(), back: plate() };
      c.addEventListener("webglcontextlost", () => { G = null; });
    } catch (e) { broken = true; if (typeof console !== "undefined") console.warn("Virtual Insanity's room couldn't be built:", e.message); G = null; }
    return G;
  }
  function aim(plate, w, h) { // draw into a picture instead of the screen
    const { l } = G; l.bindFramebuffer(l.FRAMEBUFFER, plate.f);
    if (plate.w !== w || plate.h !== h) { plate.w = w; plate.h = h; l.bindTexture(l.TEXTURE_2D, plate.t); l.texImage2D(l.TEXTURE_2D, 0, l.RGBA, w, h, 0, l.RGBA, l.UNSIGNED_BYTE, null); for (const [k, v] of [[l.TEXTURE_MIN_FILTER, l.LINEAR], [l.TEXTURE_MAG_FILTER, l.LINEAR], [l.TEXTURE_WRAP_S, l.CLAMP_TO_EDGE], [l.TEXTURE_WRAP_T, l.CLAMP_TO_EDGE]]) l.texParameteri(l.TEXTURE_2D, k, v); l.bindRenderbuffer(l.RENDERBUFFER, plate.d); l.renderbufferStorage(l.RENDERBUFFER, l.DEPTH_COMPONENT16, w, h); l.framebufferTexture2D(l.FRAMEBUFFER, l.COLOR_ATTACHMENT0, l.TEXTURE_2D, plate.t, 0); l.framebufferRenderbuffer(l.FRAMEBUFFER, l.DEPTH_ATTACHMENT, l.RENDERBUFFER, plate.d); }
    l.viewport(0, 0, w, h);
  }

  /* ---------- Things to put in the room ---------- */

  // [colour, how shiny, how blurred its reflections are, how woolly, how creased]
  const SKINS = { black: [[0.004, 0.004, 0.006], 0.85, 0.05, 0, 0], leather: [[0.006, 0.007, 0.010], 1.0, 0.34, 0, 0.09], navy: [[0.010, 0.020, 0.235], 0.8, 0.12, 0, 0], red: [[0.27, 0.006, 0.008], 1.1, 0.05, 0, 0], white: [[0.60, 0.64, 0.68], 0.4, 0.3, 0, 0], steel: [[0.17, 0.20, 0.24], 0.9, 0.16, 0, 0], wool: [[0.006, 0.006, 0.012], 0, 0, 1.6, 0], amber: [[0.62, 0.23, 0.02], 0.8, 0.1, 0, 0], green: [[0.02, 0.20, 0.09], 0.8, 0.1, 0, 0], pink: [[0.62, 0.10, 0.20], 0.8, 0.1, 0, 0] };
  let list = [];
  const GAP = 0.045; // between letters
  const glyph = (c) => kitbag.font.glyphs.get(c) || kitbag.font.glyphs.get("-");
  // How long a word is for a height of 1, at width `w` (0 is the narrowest, 1 the widest).
  const long = (s, w) => { let x = -GAP; for (const c of s) { const g = glyph(c); x += lerp(g.thin, g.fat, w) + GAP; } return x; };
  // The width a word needs to be `target` long. What the font can't do is left to plain stretching.
  function suit(s, target) { const a = long(s, 0), b = long(s, 1), w = clamp((target - a) / (b - a)), is = long(s, w); return { w, sx: target / is }; }
  /** Put a word in the room, its feet at `y`, `size` metres tall. `fit` is how long it should be; `each(i, n)` can move single letters. */
  function put(s, x, y, z, size, { fit, w = 0.4, sx = 1, deep = 0.26, skin = "black", rx = 0, ry = 0, rz = 0, twist = null, each = null, on = null, glow = 0, wave = null } = {}) {
    if (!s || size <= 0.01) return; if (fit) { const k = suit(s, Math.max(0.05, fit / size)); w = k.w; sx = k.sx; }
    const each_ = [...s].map((c, i) => (wave ? clamp(0.5 + wave(i)) : w)); let total = -GAP; [...s].forEach((c, i) => { const g = glyph(c); total += lerp(g.thin, g.fat, each_[i]) + GAP; }); if (wave && fit) sx = fit / size / total;
    const base = mul(on || stand(0, 0, 0), stand(x, y, z, { rx, ry, rz })), n = s.length; let at = -total / 2, i = 0;
    for (const c of s) {
      const g = glyph(c), wi = each_[i], adv = lerp(g.thin, g.fat, wi), mid = at + adv / 2, e = each ? each(i, n, mid * size * sx) : null; if (e !== false) { const k = (e && e.k) ?? 1; if (k > 0.01) list.push({ g, M: mul(base, e ? mul(stand(mid * size * sx + (e.dx || 0), (e.dy || 0) + size * 0.5, e.dz || 0, { rx: e.rx || 0, ry: e.ry || 0, rz: e.rz || 0, sx: size * sx * k * (e.sx || 1), sy: size * k * (e.sy || 1), sz: size * k }), stand(-mid, -0.5, 0)) : stand(0, 0, 0, { sx: size * sx, sy: size, sz: size })), L: [at, wi, deep / size, mid], T: twist || [0, 0, 0, 0.5], skin: (e && e.skin) || skin, glow: (e && e.glow) ?? glow }); }
      at += adv + GAP; i++;
    }
  }
  const thing = (m, x, y, z, turn = {}, o = {}) => list.push({ m, M: stand(x, y, z, turn), skin: m === "hat" ? "wool" : "leather", ...o });
  // Split a line into `n` rows of about the same length, without changing the order.
  function rowsOf(words, n) {
    const len = words.map((w) => spell(w).length + 1), total = len.reduce((a, b) => a + b, 0), rows = [[]]; let run = 0;
    words.forEach((w, i) => { if (rows[rows.length - 1].length && rows.length < n && run + len[i] / 2 > (total * rows.length) / n) rows.push([]); rows[rows.length - 1].push(w); run += len[i]; });
    return rows;
  }
  // Where each word of a row goes when the row is `W` long and `size` tall.
  function row(words, W, size) { const gap = 0.36 * size, names = words.map(spell), room = W - gap * (words.length - 1), all = names.map((s) => long(s, 0.3)), sum = all.reduce((a, b) => a + b, 0); let x = -W / 2; return words.map((w, i) => { const fit = (room * all[i]) / sum, o = { w, s: names[i], x: x + fit / 2, fit }; x += fit + gap; return o; }); }
  // Seconds since a word began, and how far in it is. A held word goes on getting longer for as long as it's held.
  const since = (w, t) => t - w.start, there = (w, t, lead = 0.2, over = 0.46) => glide((t - w.start + lead) / over);
  const stretch = (w, t) => { const d = w.end - w.start; return d > 0.55 ? lerp(0.74, 1, land((t - w.start) / (d * 0.9))) : 1; };
  const after = (words, t) => (words.length ? t - words[words.length - 1].end : 0);

  /* ---------- Time ---------- */

  // Four beats of the record. Where they fall is worked out from when the chorus comes in.
  const BAR = 2.6112; let one = 0;
  const beatAt = (t) => ((t - one) / BAR) * 4, thump = (t) => Math.exp(-fract(beatAt(t)) * 3.4);
  // A floor that dances: off on the beat, there before the next, `steps` over and over.
  const dance = (t, steps, per = 1) => { const b = beatAt(t) / per, i = Math.floor(b), n = steps.length, at = (k) => steps[((k % n) + n) % n], u = b - i; return lerp(at(i), at(i + 1), ease(u / 0.72)); };
  const drift = (t, k = 1) => 0.5 * Math.sin(beatAt(t) * Math.PI / 4 * k);

  /* ---------- Drawing ---------- */

  function setUp(env) { if (env.set) return env.set; const high = Math.max(env.H, kit.screen.h); return (env.set = { high, tall: env.W < high * 0.95, lift: (high - env.H) / high, aspect: env.W / high }); }
  // Room for the picture: enough for a sharp edge, not so much that a phone gets warm.
  // If the frames come too slowly for a while, it draws fewer pixels.
  let budget = 1.15e6, last = 0, slow = 0;
  // A clip can take as long as it likes, so it always gets the same.
  const sharp = () => Boolean(kit.screen.film && kit.screen.film.sharp), pixels = () => (sharp() ? 1.5e6 : budget);
  function pace() { const now = performance.now(), d = now - last; last = now; if (d > 150 || d < 4 || sharp()) return; slow = clamp(slow + (d > 26 ? 1 : -1.5), 0, 60); if (slow >= 60 && budget > 4e5) { budget *= 0.66; slow = 0; } }
  function draw(env, t, { cam, wide = 1, deep = 0, light = 1, glow = 1, wire = 0, hue = [1, 1, 1], pool = null, area, fov } = {}) {
    const { l } = G, s = setUp(env), r = Math.min(sharp() ? 2.2 : 1.6, Math.sqrt(pixels() / (env.W * s.high))), w = Math.round(env.W * r), h = Math.round(s.high * r); if (G.c.width !== w || G.c.height !== h) { G.c.width = w; G.c.height = h; }
    const P = lens(cam.fov || fov || (s.tall ? 0.86 : 0.94), w / h, -s.lift), V = eyeOf(cam), VP = mul(P, V), y0 = pool ? pool.y : 0, [ax, az, ar] = area || [clamp(cam.to[0], -1, 1), -0.6, 4.6];
    l.disable(l.CULL_FACE); l.enable(l.DEPTH_TEST); l.depthFunc(l.LEQUAL); l.disable(l.BLEND); l.depthMask(true);
    const attr = (i, n, kind, stride, off) => { l.enableVertexAttribArray(i); l.vertexAttribPointer(i, n, kind, false, stride, off); };
    const solids = (view, pass, clip) => {
      let prog = null, last = null;
      const use = (p) => { if (prog === p) return; prog = p; last = null; l.useProgram(p.p); l.uniformMatrix4fv(p.at.VP, false, view); l.uniform3f(p.at.eye, ...cam.at); l.uniform4f(p.at.light, light, glow, wire, 0); l.uniform4f(p.at.clipy, ...clip, y0, 0); l.uniform3f(p.at.hue, ...hue); l.uniform1f(p.at.pass, pass); l.uniform1f(p.at.wide, wide); l.uniform1f(p.at.shell, 0); };
      const wear = (o) => { const [c, a, b, d, e] = SKINS[o.skin]; l.uniform3f(prog.at.colour, ...c); l.uniform4f(prog.at.skin, a, b, d, e); l.uniform4f(prog.at.light, light, glow, wire, o.glow || 0); };
      const letters = list.filter((o) => o.g); if (letters.length) { use(G.slab); l.bindBuffer(l.ARRAY_BUFFER, G.font.P); attr(0, 4, l.SHORT, 0, 0); l.bindBuffer(l.ARRAY_BUFFER, G.font.N); attr(1, 4, l.BYTE, 0, 0); l.bindBuffer(l.ELEMENT_ARRAY_BUFFER, G.font.I); l.disableVertexAttribArray(2); }
      for (const o of letters) { const k = `${o.skin}${o.glow}`; if (last !== k) { wear(o); last = k; } l.uniformMatrix4fv(prog.at.M, false, o.M); l.uniform4f(prog.at.L, ...o.L); l.uniform4f(prog.at.T, ...o.T); const f = o.g.faces[o.L[1] < 0.25 ? 0 : o.L[1] < 0.55 ? 1 : 2]; l.drawElements(l.TRIANGLES, o.g.sides[1], l.UNSIGNED_SHORT, o.g.sides[0] * 2); l.drawElements(l.TRIANGLES, f[1], l.UNSIGNED_SHORT, f[0] * 2); }
      for (const o of list) if (o.m) { const m = G[o.m]; use(G.solid); wear(o); l.bindBuffer(l.ARRAY_BUFFER, m.P); attr(0, 4, l.SHORT, 0, 0); l.bindBuffer(l.ARRAY_BUFFER, m.N); attr(1, 4, l.BYTE, 0, 0); l.disableVertexAttribArray(2); l.bindBuffer(l.ELEMENT_ARRAY_BUFFER, m.I); l.uniformMatrix4fv(prog.at.M, false, o.M); l.uniform4f(prog.at.L, 0.035, 0, 0, 0); const fur = o.m === "hat" && !pass ? 9 : 0; for (let i = 0; i <= fur; i++) { l.uniform1f(prog.at.shell, i / Math.max(1, fur + 1)); l.drawElements(l.TRIANGLES, m.n, l.UNSIGNED_SHORT, 0); } l.uniform1f(prog.at.shell, 0); }
    };
    const surfaces = (p, view, runs, clip) => { l.useProgram(p.p); l.uniformMatrix4fv(p.at.VP, false, view); l.uniform1f(p.at.wide, wide); l.uniform1f(p.at.deep, p === G.ground ? y0 : 0); l.uniform4f(p.at.light, light, glow, wire, 0); l.uniform3f(p.at.hue, ...hue); l.uniform3f(p.at.eye, ...cam.at); if (p.at.clipy) l.uniform4f(p.at.clipy, ...clip, 0, 0); l.uniform1i(p.at.tex, 0); l.bindBuffer(l.ARRAY_BUFFER, G.room); attr(0, 3, l.FLOAT, 36, 0); attr(1, 2, l.FLOAT, 36, 12); attr(2, 4, l.FLOAT, 36, 20); l.activeTexture(l.TEXTURE0); for (const i of runs) { l.bindTexture(l.TEXTURE_2D, G.wears[i] < 0 ? G.white : G.pics[G.wears[i]]); l.drawArrays(l.TRIANGLES, ...G.runs[i]); } };
    // From below, through a glass floor: whatever is nearest the ground is darkest.
    aim(G.dark, 384, 384); l.clearColor(0, 0, 0, 1); l.clear(l.COLOR_BUFFER_BIT | l.DEPTH_BUFFER_BIT); solids(new Float32Array([1 / ar, 0, 0, 0, 0, 0, 1 / 4, 0, 0, 1 / ar, 0, 0, -ax / ar, -az / ar, -y0 / 4 - 0.9, 1]), 1, [y0 - (pool ? 0 : 0.6), 1]);
    // The room upside down, for the floor to reflect.
    const under = mul(VP, new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2 * y0, 0, 1])); aim(G.back, w >> 1, h >> 1); l.clearColor(0.5, 0.56, 0.62, 1); l.clear(l.COLOR_BUFFER_BIT | l.DEPTH_BUFFER_BIT); surfaces(G.walls, under, [0, 1, 2, 3, 4], [y0, 1]); solids(under, 0, [y0, 1]);
    l.bindFramebuffer(l.FRAMEBUFFER, null); l.viewport(0, 0, w, h); l.clearColor(0.02, 0.022, 0.03, 1); l.clear(l.COLOR_BUFFER_BIT | l.DEPTH_BUFFER_BIT); surfaces(G.walls, VP, [0, 1, 2, 3, 4], [-99, 1]);
    const f = G.ground; l.useProgram(f.p); l.activeTexture(l.TEXTURE1); l.bindTexture(l.TEXTURE_2D, G.dark.t); l.activeTexture(l.TEXTURE2); l.bindTexture(l.TEXTURE_2D, G.back.t); l.uniform1i(f.at.dark, 1); l.uniform1i(f.at.back, 2); l.uniform4f(f.at.area, ax, az, ar, 0); l.uniform2f(f.at.size, w, h); l.uniform1f(f.at.time, t % 200); l.uniform4f(f.at.pool, ...(pool ? [...rgb(pool.colour || RED).map((v) => v ** 0.4545), 1] : [0, 0, 0, 0])); surfaces(f, VP, [5]);
    solids(VP, 0, [-99, 1]); list = [];
    return G.c;
  }
  // Run a scene. Until the room has arrived, or where there can't be one, say the line plainly.
  const FACE = '"any100", Arial, sans-serif';
  function plain(g, env, words, t) {
    const { high } = setUp(env); g.save(); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.fillStyle = "#c3ccd5"; g.fillRect(0, 0, env.W, high); g.fillStyle = FLOOR; g.fillRect(0, env.H * 0.72, env.W, high); g.fillStyle = INK; g.textBaseline = "alphabetic"; g.textAlign = "left";
    if (words.length) { const rows = rowsOf(words, env.W < high ? Math.min(5, words.length) : Math.min(3, words.length)), W = env.W * 0.88; g.font = `100px ${FACE}`; const sizes = rows.map((r) => Math.min(env.H * 0.24, (W / g.measureText(r.map(spell).join(" ")).width) * 100)), sum = sizes.reduce((a, b) => a + b * 0.82, 0), k = Math.min(1, (env.H * 0.72) / sum); let y = (env.H - sum * k) / 2; rows.forEach((r, i) => { const px = sizes[i] * k; y += px * 0.82; g.font = `${px}px ${FACE}`; let x = (env.W - g.measureText(r.map(spell).join(" ")).width) / 2; for (const w of r) { const u = there(w, t); if (u > 0) { g.globalAlpha = clamp(u); g.fillText(spell(w), x + (1 - u) * env.W * (i % 2 ? 0.4 : -0.4), y); } x += g.measureText(`${spell(w)} `).width; } }); }
    g.restore();
  }
  const scene = (make) => (env, words, o) => { const s = setUp(env), run = { ...s, lean: env.lean ? -1 : 1, W: s.tall ? 2.62 : Math.min(5.5, 2.82 * s.aspect), H: s.tall ? Math.min(4.3, 2.75 / s.aspect) : 2.7 }; let go = null; return (g, t, age) => { thinnest = s.tall ? 0.72 : 0.92; if (!machine()) return plain(g, env, words, t); go ||= make(run, words, o); list = []; sag = 0; pace(); const look = go(t, Math.max(0, age ?? t - (o.shot.from || 0))); const low = look.level ? 0 : clamp(sag, 0, 3) * (s.tall ? 0.34 : 0.3); look.cam = { ...look.cam, at: [look.cam.at[0] * (s.tall ? 0.5 : 1), Math.max(0.5, look.cam.at[1] - low), look.cam.at[2]], to: [look.cam.to[0], Math.max(0.4, look.cam.to[1] - low), look.cam.to[2]] }; const c = draw(env, t, look); g.save(); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, env.W, s.high); g.restore(); }; };
  // Where to stand to see something `W` by `H` whose front is at `z`.
  function facing(s, W, H, z, { pad = 1.1, low = 0, x = 0, y } = {}) { const f = Math.tan((s.tall ? 0.86 : 0.94) / 2), [tx, ty] = s.aspect > 1 ? [f * s.aspect, f] : [f, f / s.aspect], seen = 1 - s.lift, d = Math.max((W * pad) / 2 / tx, (H * pad) / 2 / (ty * seen)), h = y ?? low + H / 2; return { at: [x, h, Math.min(2.85, z + d)], to: [x, h, z] }; }

  /* ---------- Ways of saying a line ---------- */

  // The plot goes by the words as written, however you've spelt them on screen.
  const written = (w) => spell({ text: w.text }), find = (words, re) => words.findIndex((w) => re.test(written(w)));
  // A wall of words `W` wide and up to `H` tall, in however many rows fill it best. Row 0 is the top one; the last stands on the floor.
  function stack(words, W, H, { most = thinnest < 0.9 ? 6 : 5, gap = 0.07 } = {}) {
    if (!words.length) return []; let best = null;
    for (let n = 1; n <= Math.min(most, words.length); n++) {
      const rows = rowsOf(words, n), size = rows.map((r) => { const thin = r.map((w) => long(spell(w), 0)).reduce((a, b) => a + b, 0) * thinnest + 0.36 * (r.length - 1); return Math.min(H / rows.length - gap, W / thin); });
      const full = rows.reduce((a, r, i) => a + size[i] * Math.min(W, size[i] * (r.map((w) => long(spell(w), 1)).reduce((x, y) => x + y, 0) * 1.12 + 0.36 * (r.length - 1))), 0); if (!best || full > best.full * 1.03) best = { rows, size, full };
    }
    let y = 0; const out = []; for (let i = best.rows.length - 1; i >= 0; i--) { const size = best.size[i], wide = Math.min(W, size * (best.rows[i].map((w) => long(spell(w), 1)).reduce((a, b) => a + b, 0) * 1.2 + 0.36 * (best.rows[i].length - 1))); out.unshift({ items: row(best.rows[i], wide, size), size, y, i, dir: i % 2 ? 1 : -1 }); y += size + gap; }
    out.high = y - gap; return out;
  }
  // The first row stands on the floor. Each one after it slides in underneath, and pushes the rest up.
  const came = (r, t) => glide((t - r.items[0].w.start + 0.2) / 0.4), grown = (rows, t) => rows.reduce((a, r) => a + (r.size + 0.07) * came(r, t), 0);
  let sag = 0; // how far the pile still has to grow; the camera waits a little lower
  // In a slow song only a word's first letter slides in. The others grow out of the floor of its row when they're sung.
  const spelt = (w, t, each) => (w.over > 0.08 ? (i, n, x) => { const u = i ? land((since(w, t) - kit.lag(w, i) + 0.14) / 0.24) : 1; if (u <= 0.01) return false; const e = each && each(i, n, x); return e === false ? e : { ...e, k: u * ((e && e.k) ?? 1) }; } : each);
  // Say it. Each row slides in from its own side; `more(item, row)` can add to where a word is and what it's made of.
  function say(rows, t, { x = 0, y = 0, z = 0, skin = "black", from = 6.5, flip = 1, more = null, deep = 0.26, lead = 0.2, over = 0.46, still = false, ...rest } = {}) {
    let below = rows.length ? grown(rows, t) : 0; if (!still && rows.length > 1) sag = Math.max(sag, rows.high + 0.07 - below);
    for (const r of rows) { below -= (r.size + 0.07) * came(r, t); const ry = still ? r.y : below; for (const q of r.items) {
      if (t < q.w.start - lead) continue; const u = there(q.w, t, lead, over), hit = Math.exp(-Math.max(0, since(q.w, t)) * 8), e = (more && more(q, r, u, hit)) || {}; if (e.off) continue;
      put(q.s, x + q.x + (1 - u) * r.dir * flip * from + (e.dx || 0), y + ry + (e.dy || 0), z + 0.18 * hit + (e.dz || 0), r.size * (e.k ?? 1), { fit: q.fit * stretch(q.w, t) * lerp(0.45, 1, clamp(u, 0, 1.12)) * (e.k ?? 1), skin: e.skin || (typeof skin === "function" ? skin(q, r) : skin), deep, ...rest, ...e.o, each: spelt(q.w, t, (e.o && e.o.each) || rest.each) });
    } }
  }
  // When the line is over, the floor takes it away.
  const away = (t, words, until, d = 0.2) => ease((t - Math.max(words[words.length - 1].start + 0.32, until - d)) / d);
  const sofa = (t, i, z = -3.4) => { const go = fract(beatAt(t) / 16 + i * 0.37); thing(i % 2 ? "chair" : "sofa", lerp(-5, 5, go) * (i % 2 ? -1 : 1), 0, z, { ry: 0.5 * Math.sin(beatAt(t) * 0.4 + i) }); };

  // The floor under this one won't keep still: rows go left and right, and swap with the beat.
  function belt(s, words, { shot, until }) {
    const rows = stack(words, s.W, s.H), k = shot.n || 0, z = -0.6, look = ["black", "navy", "red"], loud = shot.chorus;
    return (t) => {
      const go = away(t, words, until), b = beatAt(t);
      say(rows, t, { z, flip: k % 2 ? -1 : 1, skin: (q, r) => (loud ? look[(r.i + k) % 3] : r.i % 3 === 1 ? "navy" : "black"), more: (q, r, u) => ({ dx: 0.2 * r.dir * dance(t, [1, -1, 1, -1]) * clamp(u) - go * r.dir * 8 * (k % 2 ? -1 : 1), dz: -0.12 * r.i, o: { each: (i) => ({ dy: 0.05 * r.size * Math.max(0, Math.sin(b * Math.PI - i * 0.7 + r.i)) * clamp(since(q.w, t) * 3), rz: 0.02 * Math.sin(b * Math.PI / 2 - i * 0.5) }) } }) });
      if (!s.tall) sofa(t, k);
      const c = facing(s, s.W, rows.high, z + 0.2, { pad: 1.16 }); c.at[0] += 0.55 * drift(t); c.at[1] = lerp(c.at[1], 1.5, 0.35); return { cam: { ...c, roll: 0.012 * dance(t, [1, -1], 2) } };
    };
  }
  // One word at a time, as big as the room. When the next one comes it slides away down the room, and they queue up.
  function queue(s, words, { shot, until }) {
    const W = s.tall ? 2.5 : s.W * 0.84, names = words.map(spell), size = names.map((n) => Math.min(s.tall ? 1.9 : 1.75, W / (long(n, 0) * thinnest))), side = shot.n % 2 ? -1 : 1, step = s.tall ? 1.55 : 1.7;
    return (t) => {
      let turn = 0; words.forEach((w, i) => { if (i) turn += glide((t - w.start + 0.16) / 0.42); });
      words.forEach((w, i) => { if (t < w.start - 0.2) return; const u = there(w, t), back = Math.max(0, turn - i), fit = Math.min(W, size[i] * long(names[i], 1) * 1.15); if (back > 6.2) return; put(names[i], side * (i % 2 ? 1 : -1) * ((1 - u) * 6.5 + Math.min(1, back) * (s.tall ? 0.12 : 0.55)) + 0.12 * dance(t + i * 0.2, [1, -1]), back * (s.tall ? 0.34 : 0.1), -back * step, size[i], { fit: fit * stretch(w, t) * lerp(0.5, 1, clamp(u, 0, 1.1)), each: spelt(w, t), skin: ["black", "navy", "black", "red"][(i + shot.n) % 4], ry: side * 0.05 * Math.sin(t * 1.3 + i) }); });
      return { cam: { at: [0.4 * drift(t), s.tall ? 3.3 : 2.7, s.tall ? 2.85 : 2.75], to: [0, s.tall ? 0.95 : 0.65, -0.7], roll: 0.012 * dance(t, [1, -1], 2) } };
    };
  }
  // Walk down the room: words stand along both walls, and you pass each one as it's sung.
  function walk(s, words, { shot }) {
    const n = words.length, gap = Math.min(s.tall ? 1.35 : 1.75, 9.4 / n), high = s.tall ? 1.7 : 1.7, names = words.map(spell), stops = words.map((w, i) => [w.start, i]), side = shot.n % 2 ? 1 : -1;
    return (t) => {
      let at = 0; for (const [when, i] of stops) if (i) at += ease((t - when + 0.22) / 0.4); at += 0.1 * Math.sin(t * 2);
      names.forEach((q, i) => { if (t < words[i].start - 0.2 || i < at - 1.75) return; const u = there(words[i], t), left = (i % 2 ? 1 : -1) * side, size = Math.min(high, (s.tall ? 1.75 : 2.5) / (long(q, 0) * thinnest)), fit = Math.min(s.tall ? 1.85 : s.W * 0.47, size * long(q, 1) * 1.1); put(q, left * (s.tall ? 0.5 : s.W * 0.27) + left * ((1 - u) * 4 + 3.4 * ease((at - i - 0.55) / 1)), (s.tall ? [0.15, 1.35, 2.35][i % 3] : 0) + 0.05 * thump(t), -i * gap - 0.9, size, { fit: fit * stretch(words[i], t), ry: -left * (s.tall ? 0.42 : 0.52), skin: i % 3 === 2 ? "red" : i % 2 ? "navy" : "black" }); });
      const z = 2.8 - at * gap; return { cam: { at: [side * -0.25 * Math.sin(at * Math.PI), s.tall ? 1.55 : 1.3, z], to: [0, s.tall ? 1.35 : 0.95, z - 3.4], roll: 0.03 * Math.sin(at * Math.PI) * side }, area: [0, z - 3.6, 4.4] };
    };
  }
  // "Big that should be small".
  function scale(s, words, { until }) {
    const b = Math.max(0, find(words, /^BIG/)), l = words.length - 1, first = stack(words.slice(0, b), s.tall ? 2.5 : s.W * 0.31, s.tall ? 0.95 : 1.6), rest = words.slice(b + 1, l), low = stack(rest, s.tall ? 2.2 : 2.4, 0.4), name = spell(words[b]), end = spell(words[l]);
    return (t) => {
      const big = words[b], u = clamp((t - big.start + 0.1) / 0.7), grow = 0.2 + 0.8 * (1 - (1 - u) ** 3) + 0.05 * Math.sin(u * 9) * (1 - u), dive = ease((t - words[l].start + 0.25) / 0.5), high = s.tall ? 3 : 3.1;
      say(first, t, { x: s.tall ? 0 : -s.W * 0.245 - s.W * 0.1 * grow * (u > 0), z: s.tall ? 0.5 : -0.4, skin: "navy" }); if (u > 0) put(name, s.tall ? 0 : s.W * 0.17, 0, s.tall ? -1.6 : -1.5, high * grow, { fit: (s.tall ? 3.3 : s.W * 0.74) * grow, deep: 0.6 * grow, skin: "black" });
      say(low, t, { x: s.tall ? 0 : 0.7, z: 0.1, skin: "red", deep: 0.14 }); if (t > words[l].start - 0.1) put(end, s.tall ? 0.1 : 1.5, 0, 1.75, 0.15 * back_(t - words[l].start + 0.1), { fit: 0.42, deep: 0.07, skin: "red" });
      const a = { at: [0.2 * drift(t), s.tall ? 1.7 : 1.35, 2.85], to: [0, s.tall ? 1.35 : 1.3, -0.6] }, c = { at: [s.tall ? 0.1 : 1.25, 0.2, 2.72], to: [s.tall ? 0.1 : 1.32, s.tall ? 0.42 : 0.26, 0.9] }; return { cam: { at: mix(a.at, c.at, dive), to: mix(a.to, c.to, dive) } };
    };
  }
  const back_ = (u) => (u <= 0 ? 0 : 1 - Math.exp(-u * 9) * Math.cos(u * 14));
  // "Magic spells": nothing touches the floor.
  function spells(s, words) {
    const rows = stack(words, s.W * 0.94, s.H * 0.9), m = Math.max(0, find(words, /^MAGIC/));
    return (t) => {
      const on = ease((t - words[m].start + 0.1) / 0.8);
      say(rows, t, { z: -0.7, y: 0.12, more: (q, r, u) => ({ dy: on * (0.32 + 0.1 * Math.sin(t * 1.4 + q.x)), dz: on * 0.3 * Math.sin(t + q.x * 1.3 + r.i), skin: ["navy", "black", "red"][(r.i + 1) % 3], o: { each: (i) => ({ dy: on * 0.09 * r.size * Math.sin(t * 2.6 + i * 0.9 + r.i), ry: on * 0.3 * Math.sin(t * 1.7 + i * 0.6 + r.i * 2), rx: on * 0.18 * Math.sin(t * 2.1 + i) }), glow: 0.25 * on } }) });
      if (on > 0) thing("hat", (s.tall ? 0.75 : 2.35) * Math.cos(t * 0.8), (s.tall ? 3.55 : 1.9) + 0.2 * Math.sin(t * 1.6), -1.2 + 0.8 * Math.sin(t * 0.8), { ry: t * 2, rz: 0.4 * Math.sin(t * 1.3), sx: on, sy: on, sz: on });
      const c = facing(s, s.W, rows.high + 0.5, -0.5, { pad: 1.12 }); c.at[0] += 0.5 * Math.sin(t * 0.6); return { cam: c, light: 1 - 0.62 * on, glow: 1 - 0.35 * on, hue: mix([1, 1, 1], [0.72, 0.78, 1.25], on) };
    };
  }
  // "I can't see": the lights go. "I can't breathe": the walls come in, and squash the words with them.
  function walls(s, words, { until }) {
    const see = Math.max(0, find(words, /^SEE/)), last = words[words.length - 1], n = s.tall ? 6 : 3, rows = stack(words, s.W, s.H, { most: n });
    return (t) => {
      const dark = ease((t - words[see].start - 0.05) / 0.16) * (1 - ease((t - words[Math.min(words.length - 1, see + 1)].start + 0.12) / 0.14)), start = words[Math.min(words.length - 1, see + 1)].start, u = clamp((t - start) / Math.max(0.6, last.start + 0.5 - start)), press = u * u * (1 - 0.05 * thump(t)), wide = lerp(1, s.tall ? 0.3 : 0.42, press), room = Math.min(1, (HALF * 2 * wide - 0.14) / s.W), shake = 0.02 * press * Math.sin(t * 47);
      say(rows, t, { z: -0.6, from: 4, more: (q, r, k) => (k < 0.9 ? null : { dx: q.x * (room - 1) + shake, o: { fit: q.fit * room } }) });
      const c = facing(s, s.W, rows.high, -0.4, { pad: 1.14 }); c.at[2] -= 0.35 * press; return { cam: { ...c, roll: shake * 0.6 }, wide, light: (1 - 0.94 * dark) * (1 - 0.25 * press), glow: 1 - 0.97 * dark };
    };
  }
  // "Take, but never give": the word takes the rest of the line with it.
  function take(s, words, { until }) {
    const k = Math.max(1, find(words, /^TAKE/)), a = stack(words.slice(0, k + 1), s.W, s.H), b = stack(words.slice(k + 1), s.W, s.H);
    return (t) => {
      const next = words[k + 1] ? words[k + 1].start : until, u = Math.max(0, t - next + 0.3), pull = u * u * 26; say(a, t, { z: -0.6, more: (q, r) => { const v = Math.max(0, u - (s.W / 2 - q.x) * 0.02); return { dx: 26 * v * v, skin: q.s === spell(words[k]) ? "red" : "black", o: { ry: 0.25 * clamp(v * 4), rz: -0.06 * clamp(v * 4) } }; } });
      say(b, t, { z: -0.6, skin: "navy", more: (q) => { const g = /^GIVE/.test(written(q.w)) ? ease((t - q.w.start - 0.25) / 0.6) : 0; return g ? { dz: -7 * g } : null; } });
      const c = facing(s, s.W, Math.max(a.high, b.high || 0), -0.4, { pad: 1.12 }); c.at[0] += 0.3 * drift(t) + 0.5 * clamp(pull / 6) * (1 - ease((u - 0.4) / 0.5)); return { cam: c };
    };
  }
  // Things change for the worse: the words stay where they are, and the room goes round them.
  function turn(s, words, { shot, until }) {
    const W = s.tall ? 2.62 : s.W * 0.78, rows = stack(words, W, s.tall ? 3.5 : 2.3), k = Math.max(0, find(words, /^CHANGING|^CRAZY|^WRONG|^HALF/)), way = shot.n % 2 ? -1 : 1, mid = 2.4;
    return (t) => {
      const span = Math.max(1.1, until - words[k].start - 0.1), u = clamp((t - words[k].start + 0.1) / span), a = way * TAU * (u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2), lift = ease(u * 5) * (1 - ease((u - 0.86) * 7)), on = mul(stand(0, mid, 0), mul(stand(0, 0, 0, { rz: a }), stand(0, -mid, 0)));
      say(rows, t, { on, z: -0.6, still: true, y: lerp(0, mid - rows.high / 2, Math.max(lift, 0.35)), more: (q, r) => ({ dx: 0.1 * r.dir * dance(t, [1, -1]), skin: ["black", "red", "navy"][r.i % 3], o: { rz: 0.03 * Math.sin(t * 2 + q.x) } }) }); sofa(t, 0, -4.2);
      const y = lerp(rows.high / 2 + 0.3, mid, Math.max(lift, 0.35)); return { cam: { at: [0, mid, 2.85], to: [0, lerp(y, mid, 0.8), -0.6], roll: a } };
    };
  }
  // "Immersed in sin": it comes up through the floor, dark red, and everything floats a little.
  function flood(s, words, { until }) {
    const rows = stack(words, s.W * 0.96, s.H * 0.86), k = Math.max(0, find(words, /^IMMERSED|^SIN|^GOIN/)), at = words[k].start;
    return (t) => {
      const u = clamp((t - at + 0.15) / Math.max(0.9, until - at)), y = 0.02 + (s.tall ? 0.95 : 0.7) * (1 - (1 - u) ** 2), wet = t > at - 0.15;
      say(rows, t, { z: -0.7, more: (q, r) => { const f = wet ? ease((t - at) / 0.9) : 0; return { dy: f * (0.06 + 0.07 * Math.sin(t * 1.7 + q.x * 2)) + y * 0.86 * clamp((until - t) / 0.7 + 0.35), o: { rz: f * 0.07 * Math.sin(t * 1.3 + q.x), rx: f * 0.12 * Math.sin(t * 1.1 + r.i) } }; } }); if (wet) thing("sofa", s.tall ? 0.3 : 2, y - 0.35 + 0.05 * Math.sin(t * 1.5), -3.6, { ry: 0.4 + t * 0.1, rz: 0.1 * Math.sin(t), rx: 0.08 });
      const c = facing(s, s.W, rows.high + 0.2, -0.5, { pad: 1.12 }); c.at[0] += 0.3 * Math.sin(t * 0.7); c.at[1] = lerp(c.at[1], y + (s.tall ? 1.35 : 0.8), 0.45 * u); return { cam: c, pool: wet ? { y } : null, light: 1 - 0.35 * u, hue: mix([1, 1, 1], [1.12, 0.86, 0.86], u) };
    };
  }
  // The title. As big as the room gets, and dancing: every letter has the beat a moment after the one before it.
  function title(s, words, { shot, until }) {
    const v = find(words, /^VIRTUAL/), e = words.findIndex((w, i) => i >= v && /^INSANITY/.test(written(w))), core = v >= 0 && e >= v, before = core ? words.slice(0, v) : words, after = core ? words.slice(e + 1) : [], n = shot.n || 0, looks = [["black", "navy"], ["navy", "red"], ["red", "black"], ["black", "red"]][n % 4], W = s.W, H = s.H;
    const vs = core ? words.slice(v, e + 1) : [], tall = s.tall, side = (before.length ? 1 : 0) + (after.length ? 1 : 0), bh = (H - 0.1) * Math.min(tall ? 0.36 : 0.38, 0.78 / Math.max(1, vs.length)), rowsA = stack(before, W, (H - Math.max(1, vs.length) * bh) / Math.max(1, side) - 0.05, { most: tall ? 2 : 1 }), rowsB = stack(after, W, (H - Math.max(1, vs.length) * bh) / Math.max(1, side) - 0.05, { most: tall ? 2 : 1 });
    const full = stack(before, W, H * 0.8, { most: tall ? 4 : 2 }), flat_ = (rows) => new Map(rows.flatMap((r) => r.items.map((q) => [q.w, { ...q, r }]))), big = flat_(full), little = flat_(rowsA), sizes = vs.map((w) => Math.min(bh, W / (long(spell(w), 0) * thinnest)));
    return (t) => {
      const b = beatAt(t), go = away(t, words, until), wave = (i, r) => ({ dz: 0.22 * Math.max(0, Math.sin(b * Math.PI - i * 0.55 + r * 1.2)), dy: 0.07 * Math.max(0, Math.sin(b * Math.PI - i * 0.55 + r)), ry: 0.22 * Math.sin((b * Math.PI) / 2 - i * 0.5 + r), rz: 0.03 * Math.sin((b * Math.PI) / 2 - i * 0.4) });
      say(rowsB, t, { z: -0.35, skin: "navy", more: () => ({ dx: go * 7 }) }); const base = grown(rowsB, t) + (after.length ? 0.05 : 0), up = vs.map((w, i) => (sizes[i] + 0.12) * glide((t - w.start + 0.24) / 0.4)), roof = base + up.reduce((a, x) => a + x, 0), made = core ? ease((t - vs[0].start + 0.3) / 0.34) : 0, below = grown(full, t);
      for (const [w, q] of big) { if (t < w.start - 0.2) continue; const p = little.get(w), u = there(w, t), y = below - full.slice(0, full.indexOf(q.r) + 1).reduce((a, r) => a + (r.size + 0.07) * came(r, t), 0), d = q.r.dir, live = clamp(since(w, t) * 3) * (1 - made); put(q.s, lerp(q.x, p.x, made) + (1 - u) * d * 6.5 + 0.14 * d * dance(t, [1, -1]) - go * 7, lerp(y, roof + p.r.y, made), lerp(-0.6, -0.75, made), lerp(q.r.size, p.r.size, made), { fit: lerp(q.fit, p.fit, made) * stretch(w, t) * lerp(0.45, 1, clamp(u, 0, 1.1)), skin: "navy", each: spelt(w, t, (i) => ({ dy: 0.05 * live * Math.max(0, Math.sin(b * Math.PI - i * 0.6)), ry: 0.12 * live * Math.sin((b * Math.PI) / 2 - i * 0.5) })) }); }
      vs.forEach((w, i) => { if (t < w.start - 0.24) return; const u = there(w, t, 0.24, 0.5), r = vs.length - 1 - i, y = base + up.slice(i + 1).reduce((a, x) => a + x, 0), d = i % 2 ? 1 : -1, q = spell(w), live = clamp(since(w, t) * 3), fit = Math.min(W, sizes[i] * long(q, 1) * 1.2); put(q, d * (1 - u) * 7 + 0.2 * d * dance(t, [1, -1, 1, -1]) * live + d * go * 7, y, -0.6, sizes[i], { fit: fit * stretch(w, t) * lerp(0.4, 1, clamp(u, 0, 1.1)) * (1 - 0.05 * live * thump(t)), deep: 0.34, skin: looks[i % 2], wave: (j) => 0.42 * live * Math.sin((b * Math.PI) / 2 - j * 0.9 + i * 2), each: (j) => { const m = wave(j, i); return { dz: m.dz * live, dy: m.dy * live, ry: m.ry * live, rz: m.rz * live }; } }); });
      if (!tall) { sofa(t, n, -3.6); sofa(t + 9, n + 1, -4.6); } const c = facing(s, W, (rowsB.high || 0) + (rowsA.high || 0) + sizes.reduce((a, x) => a + x + 0.13, 0), -0.3, { pad: 1.17 }); c.at[0] += 0.8 * drift(t); c.at[1] = lerp(c.at[1], 1.2, 0.3); return { cam: { ...c, roll: 0.02 * dance(t, [1, -1], 2) }, level: true, glow: 1 + 0.25 * thump(t) };
    };
  }
  // "Governed by this love": one word looms, and the others keep in step underneath it.
  function looming(s, words, { shot, until }) {
    const g = find(words, /^GOVERNED/), boss = g >= 0 ? g : Math.floor(words.length / 2), top = stack(words.slice(0, boss), s.W, s.tall ? 1.2 : 0.72, { most: s.tall ? 2 : 1 }), low = stack(words.slice(boss + 1), s.W, s.tall ? 1.45 : 0.85, { most: s.tall ? 2 : 1 }), name = spell(words[boss]), size = Math.min(s.tall ? 1.6 : 1.15, s.W / (long(name, 0) * thinnest));
    return (t) => {
      const b = beatAt(t), step = Math.abs(Math.sin(b * Math.PI)), way = Math.floor(b) % 2 ? 1 : -1, big = words[boss], u = there(big, t, 0.22, 0.5), y = grown(low, t) + 0.03, up = (size + 0.1) * glide((t - big.start + 0.22) / 0.4);
      say(low, t, { z: 0, more: (q, r) => ({ dy: 0.12 * step * clamp(since(q.w, t) * 4), skin: /^LOVE/.test(written(q.w)) ? "red" : "navy", o: { rz: 0.07 * way * step, each: () => ({ ry: 0.3 * way * step }) } }) });
      if (u > 0) put(name, 0, y + (1 - u) * 4 + 0.03 * thump(t), -0.35, size, { fit: Math.min(s.W, size * long(name, 1) * 1.15), deep: 0.5, rx: 0.1 + 0.05 * Math.sin(t * 1.4), skin: "black" }); say(top, t, { z: -0.7, y: y + up, skin: "black" }); sag = s.tall ? 1.2 * (1 - clamp(grown(low, t) / (low.high || 1))) : 0;
      const c = facing(s, s.W, y + size + 0.1 + (top.high || 0), -0.1, { pad: 1.14 }); c.at[1] = lerp(c.at[1], 0.75, 0.55); c.at[0] += 0.35 * dance(t, [1, -1], 4); return { cam: c };
    };
  }
  // "Useless twisting": wrung out like a towel, from one end to the other.
  function twist(s, words, { shot, until }) {
    const rows = stack(words, s.W, s.H), n = shot.n || 0;
    return (t) => {
      const go = away(t, words, until);
      say(rows, t, { z: -0.6, more: (q, r) => { const v = Math.max(0, since(q.w, t) + 0.15), hard = /^TWIST/.test(written(q.w)), len = Math.max(1, q.fit / r.size), a = (hard ? TAU * 1.5 : Math.PI) * Math.exp(-v * (hard ? 1.5 : 3.4)) + (hard ? 0.7 : 0.26) * Math.sin(t * 2.4 + q.x + r.i) + go * 5, d = r.dir * (n % 2 ? -1 : 1); return { skin: hard ? "red" : r.i % 2 ? "navy" : "black", o: { deep: 0.34, twist: [d * a * 0.18, (d * a) / len, 0.35 * Math.sin(t * 1.8 + r.i * 2) + (n === 2 ? 0.5 * Math.sin(t * 2.6) : 0), 0.5] } }; } });
      const c = facing(s, s.W, rows.high, -0.4, { pad: 1.17 }); c.at[0] += 0.5 * Math.sin(t * 0.9); return { cam: { ...c, roll: 0.03 * Math.sin(t * 1.1) } };
    };
  }
  // "Now there is no sound": it all stops dead, and the lights go. "We all live underground": down through the floor.
  function hush(s, words, { shot }) {
    const d = words.findIndex((w) => /^FOR$|^IF$/.test(written(w))), cut = d >= 0 ? d : words.length, up = words.slice(0, cut), down = words.slice(cut), a = stack(up, s.W, s.H), b = stack(down, s.W, s.H), q0 = up.find((w) => /^SOUND/.test(written(w))) || { start: 1e9 }, off = q0.start + 0.12;
    return (t) => {
      const deep = down.length ? clamp((t - down[0].start + 0.42) / 0.34) : 0, under = down.length ? t - down[0].start + 0.08 : -1;
      if (under < 0) {
        const T = Math.min(t, off), dead = ease((t - off) / 0.07); say(a, Math.min(t, off + 0.3), { z: -0.6, more: (q, r) => ({ dx: 0.2 * r.dir * dance(T, [1, -1]), skin: q.s === "NO" || q.s === "SOUND" ? "red" : "black", o: { glow: dead * (q.s === "NO" || q.s === "SOUND" ? 1.2 : 0) } }) });
        const c = facing(s, s.W, a.high || 1.5, -0.4, { pad: 1.14 }); c.at[0] += 0.4 * drift(T); const f = deep * deep; return { cam: { at: [c.at[0], lerp(c.at[1], 0.06, f), c.at[2]], to: [0, lerp(c.to[1], 0.35, f), c.to[2]] }, light: 1 - 0.93 * dead, glow: 1 - 0.985 * dead, hue: mix([1, 1, 1], [0.6, 0.72, 1.3], dead) };
      }
      const u = land(under / 0.5), f = 0.86 + 0.14 * Math.sin(t * 37) * Math.exp(-under * 2); say(b, t, { still: true, z: -0.7, from: 0, lead: 0.12, more: (q, r, k) => ({ dy: (1 - clamp(k, 0, 1.2)) * 3.4, skin: /^UNDER/.test(written(q.w)) ? "red" : "white", o: { each: (i) => ({ dy: 0.03 * Math.sin(t * 1.6 + i) }), glow: 0.1 } }) });
      const c = facing(s, s.W, b.high, -0.5, { pad: 1.14 }); return { cam: { at: [0.3 * Math.sin(t * 0.7), lerp(4.6, c.at[1], u), c.at[2]], to: [0, lerp(3.4, c.to[1], u), c.to[2]] }, level: true, light: 0.3 * f, glow: 0.16 * f, hue: [0.62, 0.74, 1.25] };
    };
  }
  // "What a mess": dropped in a heap, any way up. "Where to begin" is a fair question.
  function mess(s, words, { shot }) {
    const roll = dice(11 + shot.n), n = words.length, W = s.tall ? 2.6 : s.W * 0.91, per = s.tall ? Math.ceil(n / 4) : Math.ceil(n / 3), rows = stack(words, W, s.H * 0.92, { most: s.tall ? 5 : 3 }), lean = words.map(() => [(roll() - 0.5) * 0.36, (roll() - 0.5) * 0.7, (roll() - 0.5) * 0.5, roll()]);
    return (t) => {
      rows.forEach((r) => r.items.forEach((q) => { const i = words.indexOf(q.w), v = t - q.w.start + 0.16; if (v < 0) return; const fall = 1 - clamp(v / 0.2) ** 2, b = v > 0.2 ? Math.exp(-(v - 0.2) * 6) * Math.abs(Math.sin((v - 0.2) * 13)) : 0, [a, c, d, e] = lean[i]; put(q.s, q.x, r.y + fall * 4.2 + b * 0.2, -0.7 + d * 0.5, r.size * 0.98, { fit: q.fit * 0.96, rz: a * (0.75 + fall * 3) + 0.09 * b, ry: c * 0.7, rx: fall * 1.2, skin: ["black", "navy", "red", "black"][Math.floor(e * 4)] }); }));
      const hit = Math.max(0, ...words.map((w) => (t > w.start + 0.04 ? Math.exp(-(t - w.start - 0.04) * 9) : 0))), z = facing(s, s.W, rows.high, -0.4, { pad: 1.3 }); thing(shot.n % 2 ? "chair" : "sofa", s.tall ? 0.5 : -2.1, 0, -3.8, { ry: 0.7, rz: 0.02 * hit }); z.at[0] += 0.7 * Math.sin(t * 0.55); z.at[1] += 0.03 * hit; return { cam: { ...z, roll: 0.05 * Math.sin(t * 0.8) } };
    };
  }
  // "Slip the sickly ties": the room tips over, and it all slides off.
  function slip(s, words, { shot, until }) {
    const k = Math.max(0, find(words, /^SLIP|^WINDOW/)), rows = stack(words, s.W * (s.tall ? 0.8 : 0.9), s.H * 0.9), last = words[words.length - 1].start;
    return (t) => {
      const tip = 0.34 * ease((t - words[k].start + 0.1) / 0.5) * (1 + 0.1 * Math.sin(t * 2)), end = Math.max(0, t - Math.max(last + 0.35, until - 0.7));
      say(rows, t, { z: -0.6, more: (q, r) => { const v = Math.max(0, t - q.w.start - 0.25), creep = tip * (0.5 * (1 - Math.exp(-v * 0.8))) * (1 + r.i * 0.25), off = 12 * end * end; return { dx: creep - 0.35 * tip + off, dy: 0, skin: r.i % 2 ? "navy" : "black", o: { rz: -0.05 * clamp(v * 3) * tip * Math.sin(t * 5 + q.x) } }; } }); thing("chair", (s.tall ? -0.6 : -2.4) + tip * 6 * land((t - words[k].start) / 2.4), 0, -3.2, { ry: 0.6 + tip * 2 });
      const c = facing(s, s.W, rows.high, -0.4, { pad: 1.42 }); return { cam: { ...c, roll: tip } };
    };
  }
  // "Choose the colour of her child": every letter comes in any colour you like.
  const DYES = ["amber", "pink", "green", "navy", "red", "white"];
  function colour(s, words, { shot }) {
    const rows = stack(words, s.W, s.H), all = Math.max(0, find(words, /^COLO|^CHILD/));
    return (t) => {
      const b = Math.floor(beatAt(t) * 2), on = t > words[all].start - 0.05;
      say(rows, t, { z: -0.6, more: (q, r) => { const pick = /^COLO|^CHILD/.test(written(q.w)), since_ = Math.floor(Math.max(0, t - q.w.start) * 12); return { skin: "black", o: { each: (i) => ({ skin: pick ? DYES[(i + (since_ < 10 ? since_ : 10 + b)) % 6] : on ? DYES[(i * 2 + b + r.i) % 6] : "black", sy: 1, rx: pick || on ? 0.9 * Math.exp(-fract(beatAt(t) * 2) * 7) * ((i + b) % 3 === 0 ? 1 : 0) : 0, dy: pick ? 0.06 * Math.max(0, Math.sin(t * 9 - i)) : 0 }) } }; } });
      const c = facing(s, s.W, rows.high, -0.4, { pad: 1.15 }); c.at[0] += 0.6 * Math.sin(t * 0.8 + shot.n * 2); return { cam: c };
    };
  }
  // Looking straight down. The words lie on the floor, and there's one light left on.
  function above(s, words, { shot }) {
    const W = s.tall ? 2.6 : s.W * 0.9, H = s.tall ? s.H : 2.6, rows = stack(words, W, H), way = shot.n % 2 ? -1 : 1;
    return (t, age) => {
      const spin = way * (0.1 - 0.05 * age) + 0.03 * Math.sin(t), on = mul(stand(0, 0.12, -1.2 + rows.high / 2, { ry: spin }), stand(0, 0, 0, { rx: -Math.PI / 2 }));
      say(rows, t, { on, still: true, z: 0.1, flip: way, deep: 0.24, more: (q, r, u, hit) => ({ dx: 0.08 * r.dir * dance(t, [1, -1]), dz: 0.5 * hit, skin: /^PRAY|^RELIGION/.test(written(q.w)) ? "red" : r.i % 2 ? "navy" : "black" }) });
      thing("hat", s.tall ? 0.8 : s.W * 0.5, 0, s.tall ? 1.75 : 0.35, { ry: t * 0.7 }); return { cam: { at: [0.25 * Math.sin(t * 0.6), 4.25, -1.2 + 0.2 * Math.cos(t * 0.5)], to: [0, 0, -1.2], up: [0, 0, -1], fov: s.tall ? 0.8 : 0.84 }, level: true, light: 0.9, glow: 1.25, hue: [1.04, 1.01, 0.96], area: [0, -1.2, 4.2] };
    };
  }
  // "Synthesize another strain": every word makes copies of itself.
  function strain(s, words, { until }) {
    const rows = stack(words, s.W * 0.92, s.H * 0.9), k = Math.max(0, find(words, /^SYNTH/));
    return (t) => {
      const on = land((t - words[k].start + 0.05) / 1.2) * (0.85 + 0.15 * Math.sin(beatAt(t) * Math.PI));
      if (on > 0) for (const [i, skin] of [[1, "green"], [2, "red"], [3, "navy"]]) say(rows, t - i * 0.05, { z: -0.6 - 0.62 * i * on, y: 0.17 * i * on, skin, more: (q, r) => ({ dx: 0.24 * i * on * Math.sin(t * 1.3 + r.i * 2), o: { deep: 0.3 } }) }); say(rows, t, { z: -0.6, deep: 0.3 });
      const c = facing(s, s.W, rows.high + 0.35, -0.4, { pad: 1.14 }); c.at[0] += 0.9 * Math.sin(t * 0.8); c.at[1] += 0.35 * clamp(on); return { cam: c, light: 0.92 };
    };
  }
  // "Forget your virtual reality": and there it is, underneath: lines on nothing.
  function wire(s, words, { shot, until }) {
    const k = Math.max(0, find(words, /^VIRTUAL|^MAN-?MADE/)), rows = stack(words, s.W, s.H), real = find(words, /^REALITY/);
    return (t) => {
      const u = clamp((t - words[k].start + 0.06) / 0.35), on = u >= 1 ? 1 : u > 0 ? (Math.floor(t * 24) % 3 ? u : 0.1) : 0;
      say(rows, t, { z: -0.6, more: (q, r, a) => ({ dz: on * 0.35 * Math.sin(t * 1.4 + q.x * 1.7), dy: on * 0.06 * Math.sin(t * 2 + q.x), skin: r.i % 2 ? "navy" : "black", o: { ry: on * 0.16 * Math.sin(t * 1.1 + r.i), each: (i) => ({ dz: on * 0.3 * Math.exp(-fract(t * 0.7 + r.i * 0.2 - i * 0.06) * 6) }) } }) }); thing("sofa", s.tall ? -0.4 : -2.2, 0.3 * on * (1 + Math.sin(t)), -3.6, { ry: 0.6 + on * t * 0.5 });
      const c = facing(s, s.W, rows.high, -0.6, { pad: 1.24 }); c.at[0] += 0.8 * Math.sin(t * 0.7) * lerp(0.4, 1, on); return { cam: { ...c, roll: 0.05 * on * Math.sin(t * 0.9) }, wire: on, light: 1 - 0.55 * on, glow: 1 - 0.5 * on };
    };
  }
  // "Has got to change": no letter keeps its shape for long.
  function morph(s, words, { shot, until }) {
    const rows = stack(words, s.W, s.H), n = shot.n || 0;
    return (t) => {
      const go = away(t, words, until);
      say(rows, t, { z: -0.6, flip: n % 2 ? -1 : 1, more: (q, r) => { const live = clamp(since(q.w, t) * 2.5), hard = /^CHANGE|^SAME|^NEVER|^ON$/.test(written(q.w)); return { dx: go * r.dir * 8, skin: hard ? "red" : r.i % 2 ? "navy" : "black", o: { wave: (i) => live * 0.5 * Math.sin(t * 3.4 - i * 1.1 + r.i * 2), each: (i) => ({ sy: 1 + (r.i ? 0.06 : 0.22) * live * Math.max(0, Math.sin(t * 3.4 - i * 1.1 + r.i * 2 + 2)), dz: 0.12 * live * Math.sin(t * 2.5 - i * 0.8) }) } }; } }); sofa(t, n, -3.6);
      const c = facing(s, s.W, rows.high * 1.05, -0.4, { pad: 1.16 }); c.at[0] += 0.6 * drift(t); return { cam: c };
    };
  }
  // The end of the record, when he answers himself. The answers are on the far wall, as large as the wall.
  function call(s, words, { shot, until }) {
    let inside = false; const mine = [], back = []; for (const w of words) { if (/\(/.test(w.text)) inside = true; (inside ? back : mine).push(w); if (/\)/.test(w.text)) inside = false; }
    const a = stack(mine, s.W, s.H * (back.length ? (s.tall ? 0.58 : 0.64) : 1)), b = stack(back, s.tall ? 2.9 : s.W * 1.05, s.tall ? 1.7 : 1.25, { most: 2 }), n = shot.n || 0, z = s.tall ? -2 : -1.7;
    return (t) => {
      const go = mine.length ? away(t, mine, until) : 0, low = grown(a, t) + 0.08; if (back.length) say(b, t, { z, y: s.tall ? low + 0.25 : low + 0.2, from: 8, deep: 0.5, skin: "red", more: (q, r) => ({ o: { each: (i) => ({ dy: 0.1 * Math.max(0, Math.sin(beatAt(t) * Math.PI - i * 0.6 + r.i)) }) } }) });
      say(a, t, { z: -0.4, flip: n % 2 ? -1 : 1, more: (q, r) => ({ dx: 0.16 * r.dir * dance(t, [1, -1]) - go * r.dir * 7, skin: r.i % 2 ? "navy" : "black" }) });
      const c = facing(s, s.W, s.tall ? 4.2 : 2.9, -0.4, { pad: 1.2 }); c.at[0] += 0.5 * Math.sin(t * 0.7 + n); return { cam: { ...c, roll: 0.02 * dance(t, [1, -1], 2) }, glow: 1 + 0.2 * thump(t) };
    };
  }
  // Nobody singing. The furniture has the floor, and the hat leads.
  function floorshow(s, words, { shot, title: name, until }) {
    const intro = shot.first, rows = intro ? stack(String(name || "Virtual Insanity").split(/\s+/).slice(0, 4).map((x) => ({ text: x, start: -9, end: -8.6 })), s.tall ? 2.7 : s.W * 0.84, s.tall ? 2 : 1.7, { most: s.tall ? 3 : 2 }) : [];
    return (t, age) => {
      const b = beatAt(t), hop = Math.abs(Math.sin(b * Math.PI)), out = intro ? ease((t - until + 0.9) / 0.9) : 0, w = s.tall ? 0.42 : 1;
      if (intro) say(rows, t, { z: lerp(-6.5, s.tall ? -2.6 : -2.2, land(age / 5)) - out * 7, more: (q, r) => ({ dx: 0.3 * r.dir * dance(t, [1, -1, 1, -1]), skin: r.i % 2 ? "navy" : "black", o: { each: (i) => ({ dy: 0.08 * Math.max(0, Math.sin(b * Math.PI - i * 0.5)), ry: 0.18 * Math.sin((b * Math.PI) / 2 - i * 0.4) }) } }) });
      const x = w * 2.1 * dance(t, [-1, 0.2, 1, -0.3], 2), turn = Math.floor(b / 2) + ease(fract(b / 2) / 0.5); thing("sofa", (s.tall ? 0.95 : 2.1) * dance(t, [1, 0.4, -1, -0.2], 2) * (s.tall ? 0.7 : 1), 0, intro ? -0.6 : -1.7, { ry: 0.35 * dance(t, [1, -1], 4) + (intro ? 0 : TAU * ease((fract(b / 16) - 0.8) / 0.18)) });
      if (!intro) { thing("chair", -(s.tall ? 0.8 : 2) * dance(t, [1, -0.2, -1, 0.5], 2), 0, -3.3, { ry: Math.PI * turn * 0.5 }); thing("chair", (s.tall ? 0.7 : 2.3) * dance(t, [0.2, 1, -0.4, -1], 2), 0, -5.2, { ry: -Math.PI * turn * 0.5 + 1 }); }
      thing("hat", x * (s.tall ? 0.6 : 0.55), 0.1 * hop + (intro ? 0 : 0.35 * Math.max(0, Math.sin((b * Math.PI) / 4)) ** 3), s.tall ? 0.7 : 0.9, { ry: turn * Math.PI, rz: 0.16 * Math.sin(b * Math.PI), sx: 1.25, sy: 1.25 * (0.94 + 0.1 * hop), sz: 1.25 });
      return { cam: { at: [w * 1.3 * Math.sin(t * 0.23), s.tall ? 1.55 : 1.15, 2.8], to: [w * 0.3 * Math.sin(t * 0.23), s.tall ? 1.25 : 0.95, -1.5], roll: 0.012 * dance(t, [1, -1], 2) }, glow: 1 + 0.3 * thump(t) };
    };
  }
  // "Well, it's alright." The hat stays; the lights don't.
  function alone(s, words, { until }) {
    const rows = stack(words, s.tall ? 2.6 : s.W * 0.62, s.tall ? 2.4 : 1.9, { most: s.tall ? 3 : 2 }), last = words.length ? words[words.length - 1].end : 0;
    return (t, age) => {
      const off = ease((t - last - 0.6) / 0.9), push = land(age / 6); say(rows, t, { x: s.tall ? 0 : -1, z: s.tall ? -2.2 : -1.6, skin: "navy" }); thing("hat", s.tall ? 0 : 1.35, 0.05 * Math.abs(Math.sin(beatAt(t) * Math.PI)) * (1 - off), s.tall ? 0.3 : 0.9, { ry: 0.4 * Math.sin(t * 0.8), rz: 0.1 * Math.sin(beatAt(t) * Math.PI / 2) * (1 - off) });
      return { cam: { at: [0.5 * (1 - push), s.tall ? 1.35 : 0.95, 2.8 - 0.35 * push], to: [0, s.tall ? 1.05 : 0.72, -1.5] }, light: 1 - 0.86 * off, glow: 1 - 0.75 * off, hue: mix([1, 1, 1], [0.65, 0.76, 1.25], off) };
    };
  }

  /* ---------- The film ---------- */

  const PLOT = [
    [/^well,? it's al/, "alone", ROOM], [/\(/, "call", ROOM], [/no sound/, "hush", DARK], [/underground/, "hush", DARK], [/should be small/, "scale", ROOM], [/magic|spells/, "spells", DARK], [/can't breathe/, "walls", ROOM], [/take,? but|never give/, "take", ROOM],
    [/for the worse|crazy world|goin' wrong|going wrong/, "turn", ROOM], [/immersed|\bsin\b/, "flood", ROOM], [/virtual reality|man-made man|foolish man/, "wire", WIRE], [/governed|seem to be/, "looming", ROOM], [/twisting|technology/, "twist", ROOM], [/\bmess\b|where to begin/, "mess", ROOM],
    [/sickly|slip the|out of the window/, "slip", ROOM], [/colou?r|her child/, "colour", ROOM], [/pray|religion/, "above", ROOM], [/synthesi|strain/, "strain", ROOM], [/virtual,? insanity/, "title", ROOM], [/change,? yeah|got to change|never be the same|going on|can't go on/, "morph", ROOM],
  ];
  const whole = (lines) => lines.reduce((o, l) => { const p = o[o.length - 1]; if (p && l.line !== undefined && p.line === l.line) Object.assign(p, { words: [...p.words, ...l.words], text: `${p.text} ${l.text}`, end: l.end }); else o.push({ ...l }); return o; }, []);
  function script({ lines, duration }) {
    fetchAll(); const shots = [], count = {}, nth = (k) => (count[k] = (count[k] ?? -1) + 1), sung = whole(lines.filter((l) => l.words.length)), PLAIN = ["belt", "queue", "walk"]; let turn = 0;
    const say_ = (l) => l.words.map((w) => w.text).join(" ").toLowerCase().replace(/[’‘]/g, "'"), hook = sung.find((l) => /futures made/.test(say_(l))) || sung[0]; one = hook ? hook.words[0].start : 0;
    const rest = (from, until, first) => { const long_ = until - from; for (let i = 0, n = Math.max(1, Math.round(long_ / 10.44)); i < n; i++) shots.push({ from: from + (long_ * i) / n, until: from + (long_ * (i + 1)) / n, scene: "floorshow", way: ROOM, words: [], label: "", wipe: "cut", n: nth("floorshow"), first: first && !i }); };
    sung.forEach((l, i) => {
      const next = sung[i + 1], text = say_(l), short = l.words.length < 3, plot = PLOT.find(([re]) => re.test(text)), scene = plot ? plot[1] : short ? "belt" : PLAIN[turn++ % 3], sang = l.words[l.words.length - 1].end, start = Math.max(0, l.words[0].start - 0.2);
      if (!i && start > 3) rest(0, start, true); const gap = next ? next.words[0].start - 0.2 : duration, pause = gap - sang > 5.5 && scene !== "alone", until = pause ? sang + 1.1 : gap;
      const s = { from: start, until, scene, way: plot ? plot[2] : ROOM, words: l.words.map((w) => ({ ...w, act: undefined })), label: l.label, chorus: l.chorus, wipe: "cut", n: nth(scene) }, prev = shots[shots.length - 1]; if (prev && s.from <= prev.from) s.from = prev.from + 0.05; shots.push(s); if (pause) rest(until, gap);
    });
    return shots;
  }

  return {
    id: "insanity", name: "Virtual Insanity",
    match: (title, artists) => /^virtual insanity\b/i.test(title) && artists.some((a) => /^jamiroquai$/i.test(a)),
    casts: [{ loud: ["any100"], voice: "any100", odd: "any100" }], needs: ["any100"], hits: ["slam"], knock: 0, shout: 0, gusto: 0, grit: 0.1, ways: [ROOM, DARK, WIRE], wipes: ["cut"], odds: {}, titles: ["floorshow"],
    photos: [], inks: INKS, scenes: Object.fromEntries(Object.entries({ belt, queue, walk, scale, spells, walls, take, turn, flood, title, looming, twist, hush, mess, slip, colour, above, strain, wire, morph, call, floorshow, alone }).map(([k, f]) => [k, scene(f)])), script,
  };
});
