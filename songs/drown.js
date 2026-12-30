// "Until I Drown" by Tears for Fears. One night, one stretch of black water, and it never stops rising: ankle-deep in the
// first verse, over your head by the last chorus. The words stand in it. The water is traced ray by ray on the graphics
// card (WebGL 2), so they really are reflected, bent and swallowed by it, and the lens goes under with them.
Show.tailor((kit) => {
  "use strict";
  const { clamp, lerp, TAU, dice } = kit;
  // Cream paper, wine-brown shadow and plum lettering from the album's cover; the green is the sea's own.
  const NIGHT = "#0c0607", MOON = "#ebe8c7", TIDE = "#2c6b66", BLOOD = "#9a1838", EMBER = "#ff7a2a", FROST = "#cfe6f2";
  const [ABOVE, BELOW, HEAT] = [0, 1, 2];
  const INKS = [
    { ground: NIGHT, hero: MOON, a: TIDE, b: BLOOD, mode: "source-over" },
    { ground: "#062125", hero: "#d6f0ea", a: TIDE, b: MOON, mode: "source-over" },
    { ground: "#0b0504", hero: MOON, a: EMBER, b: BLOOD, mode: "source-over" },
  ];
  const FACE = "shoulders", FONT = '"shoulders", Impact, sans-serif', WEIGHT = 800;
  const lin = (c) => [1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2);
  const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, land = (u) => 1 - (1 - clamp(u)) ** 3, fract = (x) => x - Math.floor(x);
  // Comes up fast, goes a little too far, settles: something heavy that floats.
  const surge = (u) => (u <= 0 ? 0 : 1 - Math.exp(-u * 4.6) * Math.cos(u * 5.2));
  const mix = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));
  const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  // Spelt your way if you've respelt it. Words aren't stretched for you in here: the letters are props with places to be.
  const spell = (w) => ((w.yours && w.sung) || w.text || "").toUpperCase().replace(/[’‘`]/g, "'").replace(/[^\p{L}\p{N}'!?&-]/gu, "") || "-";

  /* ---------- Sums ---------- */

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
  // Three axes, turned about y, then x, then z.
  function turned(ry = 0, rx = 0, rz = 0) {
    const a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx), e = Math.cos(rz), f = Math.sin(rz);
    return [a * e + b * d * f, c * f, a * d * f - b * e, b * d * e - a * f, c * e, b * f + a * d * e, b * c, -d, a * c];
  }
  function looking({ at, to, roll = 0, up = [0, 1, 0] }) {
    const f = unit(sub(to, at)); let s = unit(cross(f, up)), u = cross(s, f);
    if (roll) { const c = Math.cos(roll), n = Math.sin(roll), s0 = s; s = s.map((x, i) => x * c + u[i] * n); u = u.map((x, i) => x * c - s0[i] * n); }
    return [...s, ...u, ...f];
  }

  // The swell: [which way, waves per metre, how fast, how much of the height]. The words ride the same water the card draws.
  const SWELL = [[0.24, 0.97, 1.15, 1.43, 0.40], [-0.55, 0.83, 1.9, 1.86, 0.25], [0.86, 0.51, 3.0, 2.35, 0.17], [-0.93, 0.36, 5.1, 3.1, 0.11], [0.42, -0.91, 7.9, 3.9, 0.07]];
  const swell = (x, z, t, amp) => amp * SWELL.reduce((a, [dx, dz, k, w, h]) => a + h * (Math.exp(Math.sin((x * dx + z * dz) * k + t * w) - 1) * 2 - 0.93), 0);

  /* ---------- The graphics card ---------- */

  const SHEET = 8; // the long side of the sheet the words are drawn on, in metres
  const VERT = `#version 300 es
    in vec2 p; out vec2 U; void main() { U = p; gl_Position = vec4(p, 0., 1.); }`;
  const FRAG = `#version 300 es
    precision highp float; precision highp sampler2D; in vec2 U; out vec4 O;
    uniform sampler2D tex; uniform vec3 eye, aP, bP, aInk, bInk, glowInk, moonAt, moonX, moonY, moonInk, high, low, deep, abyss, sunk; uniform mat3 view, aR, bR; uniform vec4 lens, sea, moon, more, extra; uniform vec2 span, thick; uniform float time, px; uniform vec4 rings[8];
    #define LEVEL sea.x
    #define AMP sea.y
    #define CHOP sea.z
    #define BED sea.w
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float puff(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float cloud(vec2 p) { return puff(p) * .54 + puff(p * 2.1 + 7.) * .29 + puff(p * 4.3 + 3.) * .17; }
    float height(vec2 p) { float h = 0.;
      ${SWELL.map(([x, z, k, w, a]) => `h += ${a.toFixed(3)} * (exp(sin(dot(p, vec2(${x.toFixed(3)}, ${z.toFixed(3)})) * ${k.toFixed(3)} + time * ${w.toFixed(3)}) - 1.) * 2. - .93);`).join("\n      ")}
      return h * AMP; }
    // Which way the water faces: the slope of the swell, of the rings and of the small stuff, all by formula.
    vec3 facing(vec2 p, float d) { vec2 g = vec2(0.); float a;
      ${SWELL.map(([x, z, k, w, a]) => `a = dot(p, vec2(${x.toFixed(3)}, ${z.toFixed(3)})) * ${k.toFixed(3)} + time * ${w.toFixed(3)}; g += ${(2 * a * k).toFixed(4)} * exp(sin(a) - 1.) * cos(a) * vec2(${x.toFixed(3)}, ${z.toFixed(3)});`).join("\n      ")}
      g *= AMP; for (int i = 0; i < 8; i++) { vec4 s = rings[i]; if (s.w <= 0.) break; vec2 q = p - s.xy; float r = length(q) + 1e-4, e = r - s.z * 1.5; if (abs(e) > 1.1) continue; g -= q / r * s.w * exp(-s.z * 1.1 - e * e * 5.) / (1. + r * .8) * smoothstep(0., .9, r + .15) * (13. * sin(e * 13.) + 10. * e * cos(e * 13.)); }
      float c = CHOP / (1. + d * d * .012); g += c * (.05 * vec2(cos(p.x * 9. + p.y * 4. + time * 2.3), cos(p.y * 11. - p.x * 3. - time * 2.7)) + .05 * vec2(cos(p.x * 17. - p.y * 13. - time * 3.6), sin(p.y * 21. + p.x * 8. + time * 3.9)) + .16 * (vec2(puff(p * 6. + time * .5), puff(p * 6. + 19. - time * .4)) - .5)); return normalize(vec3(-g.x, 1., -g.y)); }
    // Where a ray meets the water. "s" is 1 from the air and -1 from underneath. Far away is 1000.
    float meets(vec3 o, vec3 d, float s) {
      float a = AMP * 1.05 + .06, t0 = 0., t1 = 60.; if (abs(d.y) < 1e-4) d.y = -1e-4 * s; float u = (LEVEL + a - o.y) / d.y, v = (LEVEL - a - o.y) / d.y, lo = min(u, v), hi = max(u, v); if (hi < 0.) return 1000.; t0 = max(lo, 0.); t1 = min(hi, 60.); if (t0 >= t1) return 1000.;
      int n = AMP > .2 ? 14 : 7; float was = t0, f0 = s * (o.y + d.y * t0 - LEVEL - height(o.xz + d.xz * t0)); if (f0 < 0.) return max(t0, .001);
      for (int i = 1; i <= n; i++) { float k = float(i) / float(n), t = mix(t0, t1, t1 - t0 > 6. ? k * k : k); vec3 p = o + d * t; float f = s * (p.y - LEVEL - height(p.xz)); if (f < 0.) { float m = mix(was, t, f0 / (f0 - f)); p = o + d * m; float g = s * (p.y - LEVEL - height(p.xz)); return g < 0. ? mix(was, m, f0 / (f0 - g)) : mix(m, t, g / (g - f)); } was = t; f0 = f; }
      return hi < 60. && s * d.y < 0. ? t1 : 1000.; }
    float web(vec2 p) { p = mod(p, 6.28318) - 250.; vec2 i = p; float c = 1., t = time * .55; for (int n = 0; n < 4; n++) { float k = t * (1. - 3.5 / float(n + 1)); i = p + vec2(cos(k - i.x) + sin(k + i.y), sin(k - i.y) + cos(k + i.x)); c += 1. / length(vec2(p.x / (sin(i.x + k) * 200.), p.y / (cos(i.y + k) * 200.))); } c = 1.17 - pow(c / 4., 1.4); return min(1.6, pow(abs(c), 8.)); }

    vec3 sky(vec3 d) {
      float y = max(0., d.y); vec3 c = mix(low, high, pow(y, .45)); vec2 q = d.xz / (y + .16); float k = mix(.44, cloud(q * .8 + time * .012), smoothstep(.015, .16, y)), near = max(0., dot(d, moonAt)); c = mix(c, c * .35, smoothstep(.42, .78, k) * extra.w); c += moonInk * moon.y * (.055 * pow(near, 14.) + .16 * pow(near, 160.)) * mix(1., 1.6 * k + .2, extra.w);
      if (near > 0. && moon.x > 0.) { vec2 m = vec2(dot(d, moonX), dot(d, moonY)) / moon.x; float r = dot(m, m), a = 1. - smoothstep(.97, 1.03, r); if (a > 0.) { vec3 n = vec3(m, sqrt(max(0., 1. - r))); float day = smoothstep(-.06, .22, dot(n, vec3(sin(moon.z), 0., cos(moon.z)))), face; vec2 w = m * 1.25 + .55 * vec2(cloud(m * 2.3 + 3.), cloud(m * 2.3 + 17.)); face = .98 + .4 * (cloud(m * 7.3 + w) - .5) - .52 * smoothstep(.40, .68, cloud(w + 8.4) * .8 + .2 * puff(w * 9.)); c = mix(c, c * .7 + moonInk * moon.y * day * (.10 + .62 * face * face), a); } }
      return c + more.y * (.35 + .65 * k) * vec3(.75, .85, 1.); }
    vec3 murk(vec3 d) { float up = d.y * .5 + .5, near = max(0., dot(d, normalize(vec3(moonAt.x, max(.55, moonAt.y), moonAt.z)))); return mix(abyss, deep, up * up) + deep * moon.y * .9 * pow(near, 5.); }
    vec3 bottom(vec3 o, vec3 d) { vec3 m = murk(d); if (d.y > -.01) return m; float t = (BED - o.y) / d.y; if (t * extra.y > 4.) return m; vec2 p = (o + d * t).xz; float k = web(p * 1.7), s = puff(p * 9.) * .5 + puff(p * 31.) * .5; vec3 c = sunk * (.30 + .25 * s + 1.5 * k * moon.y) * exp(-.32 * max(0., LEVEL - BED)); return mix(m, c, exp(-t * extra.y)); }

    float at(vec2 u, float lod, vec3 m) { return dot(textureLod(tex, u, lod).rgb, m); }
    // One sheet of words, cut out of something thick. rgb and how much of the pixel it covers; "t" is how far off it is.
    vec4 slab(vec3 o, vec3 d, vec3 P, mat3 R, vec3 mask, vec3 ink, float w, bool wet, out float t) {
      vec3 a = (o - P) * R, b = d * R; t = 1000.; if (abs(b.z) < .02) return vec4(0.); float s = b.z < 0. ? 1. : -1.; t = (s * w * .5 - a.z) / b.z; if (t < .02) return vec4(0.); vec2 u = (a.xy + b.xy * t) / span + .5, st = b.xy / b.z * -s * w / 7. / span; float lod = max(0., log2(t * px / abs(b.z)));
      vec2 far = u + st * 7.; if (max(max(-u.x, u.x - 1.), max(-u.y, u.y - 1.)) > .08 || max(at(u, 5., mask), at(far, 5., mask)) < .003) { return vec4(0.); }
      float face = smoothstep(.36, .64, at(u, lod, mask)), side = 0.; vec2 v = u, hold = far; if (face < .99) for (int i = 1; i <= 7; i++) { v += st; float c = smoothstep(.36, .64, at(v, lod, mask)); if (side < .5 && c >= .5) hold = v; side = max(side, c); }
      float k = max(face, side); if (k < .004) return vec4(0.); vec2 q = mix(hold, u, step(.5, face)), e = vec2(.028) / span; float l = max(lod, 2.6); vec2 g = vec2(at(q + vec2(e.x, 0.), l, mask) - at(q - vec2(e.x, 0.), l, mask), at(q + vec2(0., e.y), l, mask) - at(q - vec2(0., e.y), l, mask));
      vec3 n = normalize(mix(vec3(-g * 4. + 1e-4, .25 * s), vec3(-g * 1.15, s), face)); n = R * n; vec3 p = o + d * t, h = normalize(moonAt - d); float y = p.y - LEVEL, sun = max(0., dot(n, moonAt)), glow = textureLod(tex, q, lod).b, grit = .80 + .24 * cloud(q * span * 9. + 3.) + .16 * hash(floor(q * span * 210.)); vec3 c;
      if (wet) { float under = max(0., -y); c = ink * grit * (deep * 1.9 + abyss * 2. + (.42 + .5 * max(0., n.y) + .5 * max(0., dot(n, -d))) * moonInk * moon.y * (.35 + 1.6 * web(p.xy * 1.9 + p.z)) * exp(-under * extra.x)); }
      else { float damp = exp(-max(0., y) * 5.), f = pow(1. - max(0., dot(n, -d)), 4.); vec3 r = reflect(d, n); c = ink * grit * mix(1., .42, damp) * (mix(low, high, .5) * 1.7 + (.10 + .75 * sun + .42 * pow(max(0., dot(n, -d)), 2.)) * moonInk * moon.y + more.y * .9); c += moonInk * moon.y * (.5 * pow(max(0., dot(n, h)), 30.) * mix(.6, 1.7, damp) + .30 * f) + f * mix(low, high, .6); c += moonInk * .10 * exp(-abs(y) * 60.); }
      c = mix(c, mix(vec3(.50, .66, .78), vec3(.9, .97, 1.), smoothstep(.45, .7, cloud(q * span * 7.))) * (.12 + .8 * moon.y * (.3 + sun)), more.z * .75 * smoothstep(.2, .75, cloud(q * span * 3.) + more.z * .4)); c *= mix(.52, 1., face); c += glowInk * more.x * glow * (.55 + .45 * face); return vec4(c, k); }
    // What the lit words do to the air (or the water) around them; and, if they burn, the flames.
    vec3 aura(vec3 o, vec3 d, float far, vec3 P, mat3 R) { if (more.x <= 0.) return vec3(0.); vec3 a = (o - P) * R, b = d * R; float t = -a.z / b.z; if (t < 0. || t > far) return vec3(0.); vec2 u = (a.xy + b.xy * t) / span + .5; if (abs(u.x - .5) > .56 || abs(u.y - .5) > .6) return vec3(0.); vec3 c = glowInk * more.x * (textureLod(tex, u, 5.).b * .22 + textureLod(tex, u, 6.4).b * .30);
      if (more.w > 0.) { vec2 m = u * span; float f = 0.; for (int i = 1; i <= 7; i++) { float k = float(i) / 7., w = (puff(vec2(m.x * 4.2, m.y * 2.6 - time * 4.6) + k * 1.7) - .5) * .42 * k + (puff(vec2(m.x * 11., m.y * 6. - time * 8.)) - .5) * .12 * k; f += textureLod(tex, u - vec2(w, k * .68) / span, 1.5 + k * 2.4).b * (1. - k * .72); } f = f / 3.2 * (.55 + .8 * puff(vec2(m.x * 6., m.y * 3.4 - time * 6.2))); f = smoothstep(.12, .95, f); c += more.w * (vec3(1.25, .22, .025) * f + vec3(.55, .28, .06) * f * f * f); }
      return c; }
    // Both sheets along one ray, and laying them over whatever is behind.
    vec4 A, B; float tA, tB;
    float look(vec3 o, vec3 d, float far, bool wet) { tB = 1000.; B = vec4(0.); A = slab(o, d, aP, aR, vec3(1, 0, 0), aInk, thick.x, wet, tA); if (thick.y > 0.) B = slab(o, d, bP, bR, vec3(0, 1, 0), bInk, thick.y, wet, tB); if (tA > far) A.a = 0.; if (tB > far) B.a = 0.; if (wet) { vec3 m = murk(d); A.rgb = mix(m, A.rgb, exp(-tA * extra.y)); B.rgb = mix(m, B.rgb, exp(-tB * extra.y)); } return 1. - (1. - A.a) * (1. - B.a); }
    vec3 over(vec3 c, vec3 o, vec3 d, float far) { if (tA > tB) c = mix(mix(c, A.rgb, A.a), B.rgb, B.a); else c = mix(mix(c, B.rgb, B.a), A.rgb, A.a); return c + aura(o, d, far, aP, aR); }

    void main() {
      vec2 s = vec2(U.x * lens.x, U.y * lens.y + lens.z); vec3 d = normalize(view * vec3(s, 1.)), o = eye, near = eye + d * .24; float edge = near.y - LEVEL - height(near.xz) - lens.w, gulp = max(0., lens.w), c0; bool under = edge < 0.; vec3 c;
      if (under && eye.y > LEVEL + AMP + .02 && gulp > 0.) { vec2 w = vec2(puff(s * 5. + time * 1.4), puff(s * 5. + 9. - time * 1.7)) - .5; d = normalize(view * vec3(s + w * .28, 1.)); o = vec3(eye.x, max(eye.y, LEVEL + AMP), eye.z); }
      bool sunkEye = under && !(eye.y > LEVEL + AMP + .02 && gulp > 0.); if (sunkEye) o.y = min(o.y, near.y); 
      if (!sunkEye) {
        float t = meets(o, d, 1.), k = look(o, d, t, false); vec4 a0 = A, b0 = B; float t0 = tA, t1 = tB; c = vec3(0.); if (k < .996) { if (t < 999.) { vec3 p = o + d * t, n = facing(p.xz, t); if (dot(n, d) > -.02) n = normalize(n - d * (dot(n, d) + .03)); float f = .02 + .98 * pow(1. - max(0., dot(n, -d)), 5.); vec3 r = reflect(d, n); r.y = abs(r.y) + .004; r = normalize(r); vec3 up, v = refract(d, n, .75), dn = vec3(0.);
          if (look(p, r, 999., false) < .996) up = sky(r); else up = vec3(0.); up = over(up, p, r, 999.); if (f < .9) { vec3 q = p + v * .002; if (look(q, v, 999., true) < .996) dn = bottom(q, v); dn = over(dn, q, v, 999.); }
          c = mix(dn, up, f * mix(1., .85, more.z)); float crest = height(p.xz) / max(.05, AMP); c += moonInk * moon.y * .10 * extra.z * smoothstep(.75, 1.25, crest + .5 * puff(p.xz * 23. + time * .4)) * smoothstep(.45, .8, cloud(p.xz * vec2(7., 11.) + time * .2)) / (1. + t * .12);
          if (more.z > 0.) { vec2 q = p.xz * .9, i = floor(q), g = fract(q); float a = 9., b = 9.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec2 k = vec2(x, y), w = k + vec2(hash(i + k), hash(i + k + 31.)) - g; float e = length(w); if (e < a) { b = a; a = e; } else b = min(b, e); } float crack = 1. - smoothstep(.0, .035 + .004 * t, b - a); vec3 ice = mix(vec3(.10, .17, .22), vec3(.42, .54, .62), cloud(p.xz * 2.4)) * (.25 + .9 * moon.y * max(.15, moonAt.y)); c = mix(c, ice + .5 * crack * vec3(.7, .85, 1.) * moon.y + up * f * .7, more.z * .85); }
          c = mix(c, sky(normalize(vec3(d.x, .02, d.z))), 1. - exp(-t * t * .0011)); } else c = sky(d); } A = a0; B = b0; tA = t0; tB = t1; c = over(c, o, d, t); if (under) c = c * vec3(.55, .8, .78) + deep * .35;
      } else {
        float t = meets(o, d, -1.), k = look(o, d, t, true); vec4 a0 = A, b0 = B; float t0 = tA, t1 = tB; c = vec3(0.); if (k < .996) { if (t < 999.) { vec3 m = murk(d); if (t * extra.y * .75 > 4.) c = m; else { vec3 p = o + d * t, n = -facing(p.xz, t), v = refract(d, n, 1.33), r = reflect(d, n), back; float f = dot(v, v) < .01 ? 1. : clamp(.028 + 1.37 * pow(1. - max(0., dot(n, -d)), 5.), 0., 1.);
          if (f > .06) { back = vec3(0.); if (look(p, r, 999., true) < .996) back = murk(r); back = over(back, p, r, 999.); } else back = deep; if (f < .99) { vec3 w = vec3(0.); if (look(p, v, 999., false) < .996) w = sky(v); c = mix(over(w, p, v, 999.) * 1.15, back, f); } else c = back; c = mix(m, c, exp(-t * extra.y * .75)); } } else c = bottom(o, d); } A = a0; B = b0; tA = t0; tB = t1;
        c = over(c, o, d, t); float a = atan(s.x - moonAt.x * .5, 1.6 - s.y), ray = puff(vec2(a * 13., time * .35)) * puff(vec2(a * 29. + 5., time * .22)); c += deep * moon.y * 2.2 * ray * smoothstep(-1.2, .9, s.y) * exp(-max(0., LEVEL - eye.y) * .35);
        for (int i = 0; i < 3; i++) { float k = 7. + 5. * float(i); vec2 q = vec2(s.x * k + .3 * sin(time * 1.3 + s.y * 4. + float(i)), s.y * k - time * (1.1 + .5 * float(i))), g = floor(q); float h = hash(g + float(i) * 17.); if (h > .95 - .08 * extra.z) { float z = length(fract(q) - .5 - .25 * (vec2(hash(g + 3.), hash(g + 5.)) - .5)) / (.05 + .11 * pow(hash(g + 9.), 2.)); c += (deep * 2. + moonInk * .25 * moon.y) * (smoothstep(.72, .95, z) * (1. - smoothstep(.95, 1.05, z)) + .5 * (1. - smoothstep(0., .3, length(vec2(z) - vec2(.3))))) * .38; } } }
      if (!(c.r >= 0. && c.g >= 0. && c.b >= 0.)) c = abyss; c = min(c, vec3(40.)); c0 = abs(edge); c = mix(c, c * .22, (1. - smoothstep(.003, .011, c0)) * .85); c += (deep * .8 + low) * (1. - smoothstep(.0, .0035, abs(edge - .006)));
      c *= 1. - .30 * dot(U, U) * .5; c = c * 1.7; c = c * (1. + c * .12) / (1. + c); c = pow(max(c, 0.), vec3(.4545)); c = mix(c, c * c * (3. - 2. * c), .55); c += (hash(gl_FragCoord.xy + fract(time) * 91.) - .5) * .028; O = vec4(c, 1.); }`;

  let G = null, broken = false;
  function machine() {
    if (G || broken) return G;
    try {
      const c = canvas(64, 64), l = c.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true }); if (!l) { broken = true; return null; }
      const p = l.createProgram(); for (const [k, s] of [[l.VERTEX_SHADER, VERT], [l.FRAGMENT_SHADER, FRAG]]) { const o = l.createShader(k); l.shaderSource(o, s); l.compileShader(o); if (!l.getShaderParameter(o, l.COMPILE_STATUS)) throw new Error(l.getShaderInfoLog(o)); l.attachShader(p, o); } l.linkProgram(p); if (!l.getProgramParameter(p, l.LINK_STATUS)) throw new Error(l.getProgramInfoLog(p));
      const at = {}; for (let i = 0; i < l.getProgramParameter(p, l.ACTIVE_UNIFORMS); i++) { const { name } = l.getActiveUniform(p, i); at[name.replace("[0]", "")] = l.getUniformLocation(p, name); }
      l.useProgram(p); l.bindBuffer(l.ARRAY_BUFFER, l.createBuffer()); l.bufferData(l.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), l.STATIC_DRAW); const a = l.getAttribLocation(p, "p"); l.enableVertexAttribArray(a); l.vertexAttribPointer(a, 2, l.FLOAT, false, 0, 0);
      l.bindTexture(l.TEXTURE_2D, l.createTexture()); l.pixelStorei(l.UNPACK_FLIP_Y_WEBGL, true); for (const [k, v] of [[l.TEXTURE_MIN_FILTER, l.LINEAR_MIPMAP_LINEAR], [l.TEXTURE_MAG_FILTER, l.LINEAR], [l.TEXTURE_WRAP_S, l.CLAMP_TO_EDGE], [l.TEXTURE_WRAP_T, l.CLAMP_TO_EDGE]]) l.texParameteri(l.TEXTURE_2D, k, v);
      G = { c, l, at }; c.addEventListener("webglcontextlost", () => { G = null; });
    } catch (e) { broken = true; if (typeof console !== "undefined") console.warn("The water couldn't be made:", e.message); G = null; }
    return G;
  }

  let budget = 7.5e5, last = 0, slow = 0; // how many pixels to trace
  // A clip can take as long as it likes, so it always gets the same, however slowly it's going.
  const sharp = () => Boolean(kit.screen.film && kit.screen.film.sharp), pixels = () => (sharp() ? 1.2e6 : budget);

  /* ---------- The sheet the words are cut from ---------- */

  let pen = null, sheet = { w: 0, h: 0, k: 1 };
  function clean(tall) { // black, with metres for units and y going up
    const f = pixels() < 5e5 ? 2 : 1, w = (tall ? 1024 : 2048) / f, h = (tall ? 2048 : 1024) / f; if (!pen) pen = canvas(w, h).getContext("2d", { alpha: false }); if (pen.canvas.width !== w || pen.canvas.height !== h) { pen.canvas.width = w; pen.canvas.height = h; } const k = (tall ? h : w) / SHEET; sheet = { w: w / k, h: h / k, k };
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalCompositeOperation = "source-over"; pen.globalAlpha = 1; pen.fillStyle = "#000"; pen.fillRect(0, 0, w, h); pen.globalCompositeOperation = "lighter"; pen.textAlign = "center"; pen.textBaseline = "alphabetic"; pen.lineJoin = "round";
  }
  const BASE = 200, widths = new Map(); let measured = null, cap = 0.72 * BASE;
  function gauge() { // how big the letters are, once the real ones have arrived
    if (measured) return; const ready = typeof document !== "undefined" && Boolean(document.fonts) && [...document.fonts].some((f) => f.family.replace(/"/g, "") === FACE && f.status === "loaded"); if (measured === ready) return; measured = ready; widths.clear();
    const g = (gauge.g ||= canvas(8, 8).getContext("2d")); g.font = `${WEIGHT} ${BASE}px ${FONT}`; const m = g.measureText("H"); cap = m.actualBoundingBoxAscent || 0.72 * BASE;
  }
  // How wide things are when a capital is 1 tall.
  const GAP = 0.05, SPACE = 0.26;
  const wide = (c) => { let w = widths.get(c); if (!w) { gauge.g.font = `${WEIGHT} ${BASE}px ${FONT}`; w = gauge.g.measureText(c).width / cap; widths.set(c, w); } return w; };
  const long = (s) => [...s].reduce((a, c) => a + wide(c) + GAP, -GAP);
  /** One letter: its foot at (x, y), `size` tall. `ch` is which sheet it's on (0 or 1), `glow` how lit it is. */
  function letter(c, x, y, size, { sx = 1, sy = 1, rot = 0, ch = 0, glow = 0, alpha = 1, line = 0 } = {}) {
    if (alpha <= 0.01 || size <= 0.005) return; const k = (size / cap) * sheet.k, a = Math.cos(rot), b = -Math.sin(rot), X = (x + sheet.w / 2) * sheet.k, Y = (sheet.h / 2 - y) * sheet.k, half = size * sy * 0.5 * sheet.k;
    pen.setTransform(a * k * sx, b * k * sx, -b * k * sy, a * k * sy, X, Y - half); pen.transform(1, 0, 0, 1, 0, cap / 2); pen.globalAlpha = clamp(alpha); pen.font = `${WEIGHT} ${BASE}px ${FONT}`; const g = Math.round(clamp(glow) * 255), col = ch ? `rgb(0,255,${g})` : `rgb(255,0,${g})`;
    if (line) { pen.strokeStyle = col; pen.lineWidth = line; pen.strokeText(c, 0, 0); } else { pen.fillStyle = col; pen.fillText(c, 0, 0); }
  }
  /** A word: middle of its foot at (x, y). `each(i, n, x)` can move single letters. */
  function word(s, x, y, size, { fit, sx = 1, each = null, ...o } = {}) {
    const full = long(s) * size; if (fit) sx = fit / full; let at = x - (full * sx) / 2, i = 0; const n = [...s].length;
    for (const c of s) { const w = wide(c) * size * sx, mid = at + w / 2, e = each ? each(i, n, mid) || {} : null; if (!e) letter(c, mid, y, size, { ...o, sx }); else if (!e.off) letter(c, mid + (e.dx || 0), y + (e.dy || 0), size, { ...o, ...e, sx: sx * (e.kx || 1), sy: (o.sy || 1) * (e.ky || 1) }); at += w + GAP * size * sx; i++; }
  }

  /* ---------- Setting a line ---------- */

  function rowsOf(words, n) {
    const len = words.map((w) => long(spell(w)) + SPACE), total = len.reduce((a, b) => a + b, 0), rows = [[]]; let run = 0;
    words.forEach((w, i) => { if (rows[rows.length - 1].length && rows.length < n && run + len[i] / 2 > (total * rows.length) / n) rows.push([]); rows[rows.length - 1].push(w); run += len[i]; }); return rows;
  }
  // A block of words `W` wide and at most `H` tall, every row filled edge to edge. Letters may be stretched, within reason.
  const THIN = 0.62, FAT = 1.5, LEAD = 0.09;
  function block(words, W, H, { most = 6, thin = THIN, fat = FAT } = {}) {
    if (!words.length) return Object.assign([], { high: 0 }); let best = null;
    for (let n = 1; n <= Math.min(most, words.length); n++) {
      const rows = rowsOf(words, n), sums = rows.map((r) => r.reduce((a, w) => a + long(spell(w)) + SPACE, -SPACE)), want = sums.map((s) => W / s / thin), room = H - LEAD * (rows.length - 1); let sizes = want.map((s) => Math.min(s, room)); const all = sizes.reduce((a, b) => a + b, 0); if (all > room) sizes = sizes.map((s) => (s * room) / all);
      const full = rows.reduce((a, r, i) => a + sizes[i] * Math.min(W, sums[i] * sizes[i] * fat), 0); if (!best || full > best.full * 1.04) best = { rows, sums, sizes, full };
    }
    let y = 0; const out = []; for (let i = best.rows.length - 1; i >= 0; i--) { const size = best.sizes[i], sx = clamp(W / (best.sums[i] * size), thin, fat), items = []; let x = (-best.sums[i] * size * sx) / 2; for (const w of best.rows[i]) { const s = spell(w), f = long(s) * size * sx; items.push({ w, s, x: x + f / 2, fit: f }); x += f + SPACE * size * sx; } out.unshift({ items, size, sx, y, i }); y += size + LEAD; }
    out.high = y - LEAD; return out;
  }
  const since = (w, t) => t - w.start, came = (w, t, lead = 0.14, over = 0.42) => surge((t - w.start + lead) / over);
  // Letter i of a word by itself: in a slow song each comes up in its own time, for as long as the word is sung.
  const spelt = (w) => w.over > 0.08, letterCame = (w, i, t, lead = 0.14, span = 0.42) => surge((t - w.start - kit.lag(w, i) + lead) / (span + Math.min(0.35, w.over * 0.4)));
  /** Moves each letter by `path(1 - how far it's come)`, on top of whatever `each` already does. */
  const spelling = (w, t, path, each, lead, span) => (spelt(w) ? (i, n, x) => { if (t < w.start + kit.lag(w, i) - (lead ?? 0.14)) return { off: true }; const e = (each && each(i, n, x)) || {}, p = path(1 - letterCame(w, i, t, lead, span), i, n); return { ...e, ...p, dx: (e.dx || 0) + (p.dx || 0), dy: (e.dy || 0) + (p.dy || 0) }; } : each);
  const held = (w, t) => { const d = w.end - w.start; return d > 0.6 ? land((t - w.start) / d) : 0; };
  // Say a block: each word surges up out of the water below it. `more(item, row, u)` may change where it is and how it looks.
  function say(rows, t, { y = 0, x = 0, from = 1.15, more = null, ...o } = {}) {
    for (const r of rows) for (const q of r.items) { if (since(q.w, t) < -0.14) continue; const u = came(q.w, t), e = (more && more(q, r, u)) || {}, deep = from * (r.y + r.size); if (e.off) continue; word(q.s, x + q.x + (e.dx || 0), y + r.y - (spelt(q.w) ? 0 : (1 - u) * deep) + (e.dy || 0), r.size, { fit: q.fit, ...o, ...e.o, each: spelling(q.w, t, (d) => ({ dy: -d * deep }), e.o && e.o.each) }); }
  }
  // Every word that lands throws a ring.
  const rings = (rows, t, { x = 0, z = 0, k = 0.09, every = null } = {}) => rows.flatMap((r) => r.items.map((q) => [x + q.x, z + 0.15, since(q.w, t), k * (every ? every(q) : 1)])).filter((s) => s[2] > 0 && s[2] < 4);

  /* ---------- Drawing ---------- */

  function setUp(env) { if (env.set) return env.set; const high = Math.max(env.H, kit.screen.h), tall = env.W < high * 0.95, s = { high, tall, lift: (high - env.H) / high, aspect: env.W / high }; s.W = tall ? 3.2 : Math.min(7.6, 3.2 * (env.W / env.H)); s.H = tall ? Math.min(7.6, (3.2 * env.H) / env.W) : 3.2; return (env.set = s); }
  // Enough pixels for a clean edge, fewer if the frames come too slowly for a while.
  function pace() { const now = performance.now(), d = now - last; last = now; if (d > 150 || d < 4 || sharp()) return; slow = clamp(slow + (d > 26 ? 1 : -1.5), 0, 45); if (slow >= 45 && budget > 2.6e5) { budget *= 0.66; slow = 0; } }
  const FAR = 4.6; // how far back the camera stands from words that fill the frame
  const NEUTRAL = { high: lin("#1d0d11"), low: lin("#5d3436"), deep: lin("#114a46"), abyss: lin("#020b0b"), sunk: lin("#7f9a8c"), ink: lin(MOON), other: lin(MOON), glowInk: lin(EMBER), moonInk: lin("#fff3cf") };
  function draw(env, t, f) {
    const { l, at, c } = G, s = setUp(env), r = Math.min(sharp() ? 2 : 1.5, Math.sqrt(pixels() / (env.W * s.high))), w = Math.round(env.W * r), h = Math.round(s.high * r); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } l.viewport(0, 0, w, h);
    const k = { ...NEUTRAL, ...f }, zoom = f.zoom || 1, ty = ((s.tall ? 3.2 / s.aspect : (3.2 * s.high) / env.H) / 2 / FAR) * 1.09 * zoom, tx = ty * s.aspect, v3 = (n, v) => l.uniform3f(at[n], ...v), m = k.moon || {}, M = unit(m.at || [0.35, 0.5, -1]), mx = unit(cross([0, 1, 0], M).map((x) => -x)), my = cross(mx, M);
    l.texImage2D(l.TEXTURE_2D, 0, l.RGBA, l.RGBA, l.UNSIGNED_BYTE, pen.canvas); l.generateMipmap(l.TEXTURE_2D);
    v3("eye", k.cam.at); l.uniformMatrix3fv(at.view, false, looking(k.cam)); l.uniform4f(at.lens, tx, ty, -ty * s.lift, k.wash > 0 ? k.cam.at[1] - k.level + lerp(-0.16, 0.17, clamp(k.wash)) : 0); l.uniform4f(at.sea, k.level, k.amp ?? 0.05, k.chop ?? 0.6, k.bed ?? k.level - 2.5); const a = k.a || {}, b = k.b || null;
    v3("aP", a.at || [0, 0, 0]); l.uniformMatrix3fv(at.aR, false, turned(...(a.turn || []))); v3("bP", (b && b.at) || [0, 0, 0]); l.uniformMatrix3fv(at.bR, false, turned(...((b && b.turn) || []))); l.uniform2f(at.thick, a.thick ?? 0.22, b ? b.thick ?? 0.22 : 0); l.uniform2f(at.span, sheet.w, sheet.h);
    v3("aInk", k.ink); v3("bInk", k.other); v3("glowInk", k.glowInk); v3("moonInk", k.moonInk); v3("high", k.high); v3("low", k.low); v3("deep", k.deep); v3("abyss", k.abyss); v3("sunk", k.sunk); v3("moonAt", M); v3("moonX", mx); v3("moonY", my);
    l.uniform4f(at.moon, m.size ?? 0.09, m.light ?? 1, m.phase ?? 0.5, 0); l.uniform4f(at.more, k.glow || 0, k.flash || 0, k.ice || 0, k.fire || 0); l.uniform4f(at.extra, k.dim ?? 0.5, k.fog ?? 0.16, k.foam ?? 0.5, k.clouds ?? 0.8); l.uniform1f(at.time, (k.clock ?? t) % 600); l.uniform1f(at.px, (2 * ty * sheet.k) / h);
    const R = new Float32Array(32); (k.rings || []).sort((p, q) => p[2] - q[2]).slice(0, 8).forEach((q, i) => R.set(q, i * 4)); l.uniform4fv(at.rings, R); l.drawArrays(l.TRIANGLES, 0, 3); return c;
  }
  // Where there's no such graphics card: the same idea, flat. The words, and a waterline that climbs over them.
  function plain(g, env, words, t, dip) {
    const { high } = setUp(env), y = env.H * lerp(0.94, 0.1, dip); g.save(); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; const sky = g.createLinearGradient(0, 0, 0, high); sky.addColorStop(0, "#140a0c"); sky.addColorStop(1, "#4d2c2e"); g.fillStyle = sky; g.fillRect(0, 0, env.W, high);
    const put = (fill, wob) => { if (!words.length) return; gauge(); const tall = env.W < high, n = Math.min(tall ? 5 : 3, words.length), rows = rowsOf(words, n), room = env.H * 0.8, size = rows.map((r) => Math.min(Math.min(env.W, env.H) * 0.34, (env.W * 0.88) / r.reduce((a, w) => a + long(spell(w)) + SPACE, -SPACE))), sum = size.reduce((a, b) => a + b * 1.12, 0), k = Math.min(1, room / sum); let top = (env.H - sum * k) / 2; g.fillStyle = fill; g.textAlign = "center"; g.textBaseline = "alphabetic"; rows.forEach((r, i) => { const px = size[i] * k; top += px * 1.12; g.font = `${WEIGHT} ${(px / cap) * BASE}px ${FONT}`; let x = env.W / 2 - (r.reduce((a, w) => a + long(spell(w)) + SPACE, -SPACE) * px) / 2; for (const w of r) { const f = long(spell(w)) * px, u = came(w, t); if (u > 0) { g.globalAlpha = clamp(u); g.fillText(spell(w), x + f / 2 + wob * Math.sin(t * 1.7 + i * 1.3), top + (1 - u) * px * 0.6); } x += f + SPACE * px; } }); g.globalAlpha = 1; };
    put(MOON, 0); const line = () => { g.beginPath(); g.moveTo(0, high); for (let x = 0; x <= env.W; x += env.W / 48) g.lineTo(x, y + env.H * 0.012 * (Math.sin(x * 0.012 + t * 1.6) + Math.sin(x * 0.031 - t * 2.1))); g.lineTo(env.W, high); g.closePath(); }; line(); g.save(); g.clip(); const sea = g.createLinearGradient(0, y, 0, high); sea.addColorStop(0, "#12474a"); sea.addColorStop(1, "#02090c"); g.fillStyle = sea; g.fillRect(0, 0, env.W, high); put("#5f9f9c", env.W * 0.012); g.restore(); g.restore();
  }

  // Run a scene. `wash` is how much of a wave is over the lens: some shots start and end with one.
  const scene = (make) => (env, words, o) => {
    const s = setUp(env), { shot } = o, until = shot.until ?? 1e9, from = shot.from ?? 0, run = { ...s, ground: -s.H / 2, roof: s.H / 2 }; let go = null, dip = shot.dip ?? 0.3;
    return (g, t, age) => {
      if (!machine()) return plain(g, env, words, t, dip); gauge(); if (go === null || run.at !== measured) { run.at = measured; go = make(run, words, { ...o, until, from }); } clean(s.tall); pace(); narrow = s.tall;
      const f = go(t, Math.max(0, age ?? t - from)); f.wash = Math.max(f.wash || 0, shot.washIn ? 1 - ease((t - from) / 0.55) : 0, shot.washOut ? ease((t - until + 0.4) / 0.36) : 0);
      const c = draw(env, t, f); g.save(); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, env.W, s.high); g.restore();
    };
  };
  let narrow = false;
  const front = (t, { x = 0, y = 0, z = FAR, sway = 0.22, look = 0, roll = 0 } = {}) => ({ at: [(narrow ? 0.2 : 1) * x + (narrow ? 0.6 : 1) * sway * Math.sin(t * 0.43), y, z], to: [(narrow ? 0.2 : 1) * x * 0.4, look, 0], roll: roll + 0.006 * Math.sin(t * 0.61) });
  // The plot goes by the words as written, however you've spelt them on screen.
  const written = (w) => spell({ text: w.text }), find = (words, re) => words.findIndex((w) => re.test(written(w)));
  const depth = (s, dip) => lerp(s.ground, s.roof, dip);
  // A plain stroke on the sheet, for things that aren't letters.
  function bar(x, y, w, h, rot = 0, ch = 0, glow = 0, alpha = 1) { const k = sheet.k, a = Math.cos(rot), b = -Math.sin(rot); pen.setTransform(a * k, b * k, -b * k, a * k, (x + sheet.w / 2) * k, (sheet.h / 2 - y) * k); pen.globalAlpha = clamp(alpha); pen.fillStyle = ch ? `rgb(0,255,${Math.round(glow * 255)})` : `rgb(255,0,${Math.round(glow * 255)})`; pen.fillRect(-w / 2, -h / 2, w, h); }
  // Letters bob on the swell they stand in, and lean with it.
  const afloat = (q, t, amp, { z = 0, lean = 0.7, k = 1 } = {}) => (i, n, x) => ({ dy: k * swell(x, z, t, amp), rot: lean * k * (swell(x + 0.12, z, t, amp) - swell(x - 0.12, z, t, amp)) / 0.24 });

  /* ---------- Ways of saying a line ---------- */

  // The words stand in the water, and each one comes up out of it.
  function stand(s, words, { shot, until }) {
    const rows = block(words, s.W * 0.94, s.H * 0.86), y = -rows.high / 2, n = shot.n || 0;
    return (t, age) => {
      const L = depth(s, shot.dip) + 0.04 * Math.sin(t * 0.7); say(rows, t, { y, more: (q, r) => ({ o: { each: (i) => ({ dy: 0.02 * Math.sin(t * 1.5 + i * 0.7 + r.i), rot: 0.012 * Math.sin(t * 1.2 + i + r.i) }), sy: 1 + 0.05 * held(q.w, t) } }) });
      return { cam: front(t, { x: n % 2 ? -0.7 : 0.7, y: lerp(L + 0.5, 0.2, 0.4), z: FAR - 0.05 * age }), level: L, amp: 0.09, rings: rings(rows, t), moon: { at: [n % 2 ? 0.45 : -0.45, 0.42, -1], size: 0.1, phase: 0.6 } };
    };
  }
  // "A long time to mend": every word is in pieces. They drift together, and where they meet there's gold.
  function mend(s, words, { shot }) {
    const rows = block(words, s.W * 0.94, s.H * 0.84), y = -rows.high / 2, n = shot.n || 0, roll = dice(5 + n), cuts = new Map(words.map((w) => { const m = 4; return [w, Array.from({ length: m }, (_, i) => ({ a: i / m, b: (i + 1) / m, tilt: (roll() - 0.5) * 0.9, dx: (roll() - 0.5) * 1.6, dy: (roll() - 0.5) * 1.1, rot: (roll() - 0.5) * 1.1, late: roll() * 0.3 }))]; }));
    return (t, age) => {
      const L = depth(s, shot.dip) + 0.05 * Math.sin(t * 0.8), k = sheet.k;
      for (const r of rows) for (const q of r.items) {
        if (since(q.w, t) < -0.2) continue; const bits = cuts.get(q.w), slow = 1.5, X = (v) => (v + sheet.w / 2) * k, Y = (v) => (sheet.h / 2 - v) * k, foot = y + r.y, x0 = q.x - q.fit / 2 - 0.06, x1 = q.x + q.fit / 2 + 0.06, hi = r.size + 0.3;
        bits.forEach((b, i) => { const u = clamp((t - q.w.start + 0.2 - (spelt(q.w) ? (q.w.over * i) / bits.length : b.late * 0.6)) / slow), v = 1 - (1 - (1 - (1 - u) ** 3)) * 1, off = 1 - (1 - (1 - u) ** 2.6), shut = u >= 1 ? 1 : 0; if (u <= 0) return; const dx = b.dx * off * (n ? 1.5 : 1), dy = (b.dy - 0.5) * off + 0.02 * Math.sin(t * 1.6 + i + r.i), edge = (f, end) => (end ? f : f) , ax = edge(b.a), bx = edge(b.b);
          const at = (f, top, j) => (n ? [top ? x1 : x0, foot - 0.12 + hi * f + (top ? 0.5 : -0.5) * bits[Math.min(3, j)].tilt * r.size * (f > 0 && f < 1 ? 0.35 : 0)] : [lerp(x0, x1, f) + (top ? 0.5 : -0.5) * bits[Math.min(3, j)].tilt * r.size * (f > 0 && f < 1 ? 0.6 : 0), top ? foot + hi - 0.12 : foot - 0.14]);
          const poly = n ? [at(ax, 0, i), at(ax, 1, i), at(bx, 1, i + 1), at(bx, 0, i + 1)] : [at(ax, 0, i), at(ax, 1, i), at(bx, 1, i + 1), at(bx, 0, i + 1)]; pen.save(); pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalAlpha = 1; pen.beginPath(); poly.forEach(([px, py], j) => pen[j ? "lineTo" : "moveTo"](X(px + dx), Y(py + dy))); pen.closePath(); pen.clip(); word(q.s, q.x + dx, foot + dy, r.size, { fit: q.fit, glow: 0.05 * v + 0 * shut }); pen.restore();
          if (i && u > 0.55) { const [p1, p2] = [at(ax, 0, i), at(ax, 1, i)], g = ease((u - 0.55) / 0.45), dim = 0.45 + 0.55 * Math.exp(-Math.max(0, t - q.w.start - slow) * 0.9); pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalAlpha = 1; pen.strokeStyle = `rgb(0,0,${Math.round(255 * g * dim)})`; pen.lineWidth = 0.045 * k; pen.beginPath(); pen.moveTo(X(p1[0]), Y(p1[1])); pen.lineTo(X(lerp(p1[0], p2[0], 0.5) + 0.05 * bits[i].tilt), Y(lerp(p1[1], p2[1], 0.5))); pen.lineTo(X(p2[0]), Y(p2[1])); pen.stroke(); } });
      }
      return { cam: front(t, { x: n ? -0.3 : 0.4, y: L + (s.tall ? 0.9 : 0.55), z: FAR - 0.04 * age }), level: L, amp: 0.07, a: { thick: 0.15 }, glow: 1.5, glowInk: lin("#ffb84a"), moon: { at: [n ? -0.5 : 0.5, 0.42, -1], size: 0.09, phase: 0.75 } };
    };
  }
  // "Funny how the story goes": round and round. The letters float, and the current has them.
  function current(s, words) {
    const text = words.flatMap((w, j) => { const c = [...spell(w)]; return c.map((x, i) => ({ c: x, w, at: i / c.length, last: i === c.length - 1 && j < words.length - 1 })); }), RX = s.W * 0.47, RY = s.H * 0.47, turns = s.tall ? 1.55 : 1.35, size = (s.tall ? 0.72 : 0.92), path = [];
    let run = 0; for (let i = 0, q = null; i <= 400; i++) { const f = i / 400, a = f * turns * TAU, k = 1 - 0.70 * f, p = [Math.cos(a) * RX * k, Math.sin(a) * RY * k]; if (q) run += Math.hypot(p[0] - q[0], p[1] - q[1]); path.push([...p, run]); q = p; }
    const where = (d) => { d = clamp(d, 0, run - 0.01); let i = 0; while (i < 399 && path[i + 1][2] < d) i++; const [a, b] = [path[i], path[i + 1]], u = (d - a[2]) / Math.max(1e-6, b[2] - a[2]); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.atan2(b[1] - a[1], b[0] - a[0])]; };
    const full = text.reduce((a, l) => a + wide(l.c) + GAP + (l.last ? SPACE : 0), 0), big = Math.min(size, (run * 0.80) / full), first = words[0].start;
    return (t, age) => {
      let at = run * 0.94 - full * big; const flow = 0.22 * (t - first);
      for (const l of text) { const w = wide(l.c) * big, u = clamp((t - l.w.start - l.at * (spelt(l.w) ? l.w.over : 0.18) + 0.12) / (spelt(l.w) ? 0.6 : 0.4)); if (u > 0) { const [x, y, a] = where(at + w / 2 - 0.9 + flow - (1 - land(u)) * 0.9), k = surge(u * 1.2); letter(l.c, x, y - big / 2, big * (0.6 + 0.4 * k), { rot: a, sx: 1 }); } at += w + GAP * big + (l.last ? SPACE * big : 0); }
      const spin = 0.10 * age; return { cam: { at: [0, FAR, 0.35], to: [0, 0, 0], up: [Math.sin(spin), 0, -Math.cos(spin)] }, level: 0, amp: 0.06, chop: 0.8, bed: -1.5, a: { at: [0, 0.03, 0], turn: [0, -Math.PI / 2, 0], thick: 0.16 }, rings: [[0, 0, fract(age / 2.2) * 2.2, 0.10], [0, 0, fract(age / 2.2 + 0.5) * 2.2, 0.10]], moon: { at: [0.5, 0.75, -0.6], size: 0.12, phase: 0.6 } };
    };
  }
  // "Strip a man bare": the letters are worn down to the bone. "And burn his clothes": the rest goes up.
  function burn(s, words, { until }) {
    const k = find(words, /^(AND|BURN)/), cut = k > 0 ? k : Math.ceil(words.length / 2), a = block(words.slice(0, cut), s.W * 0.94, s.H * 0.84), b = block(words.slice(cut), s.W * 0.92, s.H * 0.62), bare = words[cut - 1], fire = words[Math.max(cut, find(words, /^BURN/))], swap = words[cut] ? words[cut].start - 0.3 : 1e9;
    return (t, age) => {
      const L = depth(s, 0.13), lit = ease((t - fire.start + 0.1) / 0.45), out = ease((t - until + 0.55) / 0.5), peel = clamp((t - bare.start + 0.05) / 0.5), y = -a.high / 2;
      if (t < swap + 0.3) { const gone = ease((t - swap) / 0.3);
        for (const r of a) for (const q of r.items) { if (since(q.w, t) < -0.14) continue; const u = spelt(q.w) ? 1 : came(q.w, t), foot = y + r.y - (1 - u) * (r.y + r.size) - gone * (r.y + r.size + 0.4); word(q.s, q.x, foot, r.size, { fit: q.fit, each: spelling(q.w, t, (d) => ({ dy: -d * (r.y + r.size) })) }); }
        if (peel > 0) { pen.globalCompositeOperation = "source-over"; for (const r of a) for (const q of r.items) { pen.lineJoin = "round"; const foot = y + r.y - gone * (r.y + r.size + 0.4); pen.save(); strip(q, foot, r.size, 26 * land(peel)); pen.restore(); } pen.globalCompositeOperation = "lighter"; for (const r of a) r.items.forEach((q, j) => { const v = peel * 1.4 - 0.12 * j; if (v > 0 && v < 1.4) word(q.s, q.x + 0.25 * v * (j % 2 ? 1 : -1), y + r.y - 1.6 * v * v, r.size, { fit: q.fit, line: 7 * (1 - v / 1.6), ch: 1, each: (i) => ({ rot: 0.5 * v * Math.sin(i * 2.1 + j), dy: -0.5 * v * v * fract(i * 0.37) }) }); }); } }
      if (t > swap) say(b, t, { y: L + 0.12, more: (q) => ({ o: { glow: lit * (1 - 0.75 * out), each: (i) => ({ dy: 0.015 * Math.sin(t * 7 + i * 1.3) * lit, rot: 0.02 * Math.sin(t * 5 + i) * lit }) } }) });
      return { cam: front(t, { x: 0.45, y: L + (s.tall ? 0.7 : 0.42), look: t > swap ? 0.0 : 0 }), level: L, amp: 0.06, chop: 0.9, b: peel > 0 && t < swap + 0.3 ? { at: [0, 0, 0.12], thick: 0.02 } : null, glowInk: lin("#ffb04e"), glow: 1.6 * lit, fire: 0.95 * lit * (1 - out), rings: [...rings(a, t), ...rings(b, t)], flash: 0, high: mix(NEUTRAL.high, lin("#1a0d08"), lit), low: mix(NEUTRAL.low, lin("#40190c"), lit), deep: mix(NEUTRAL.deep, lin("#3a1a10"), lit * 0.8), ink: mix(NEUTRAL.ink, lin("#24130d"), lit), other: lin("#8f8a7c"), moon: { at: [-0.5, 0.42, -1], size: 0.09, phase: 0.5, light: 1 - 0.8 * lit } };
    };
  }
  // Paint over the edge of a word's letters, so what's left is thinner.
  function strip(q, foot, size, width) { let at = q.x - q.fit / 2; const sx = q.fit / (long(q.s) * size); for (const c of q.s) { const w = wide(c) * size * sx, k = (size / cap) * sheet.k; pen.setTransform(k * sx, 0, 0, k, (at + w / 2 + sheet.w / 2) * sheet.k, (sheet.h / 2 - foot) * sheet.k); pen.globalAlpha = 1; pen.font = `${WEIGHT} ${BASE}px ${FONT}`; pen.strokeStyle = "#000"; pen.lineWidth = width; pen.strokeText(c, 0, 0); at += w + GAP * size * sx; } }
  // "Time is all I crave": a clock at the bottom of a pool. The line is the hand, and every second sends out a ring.
  function clock(s, words, { shot, from }) {
    const n = shot.n || 0, hub = words[0], rest = words.slice(1), sunk = n > 0, tick = 60 / 109.05, name = spell(hub), len = rest.reduce((a, w) => a + long(spell(w)) + SPACE, -SPACE) + 0.5, run = s.tall ? s.H : s.W, size = s.tall ? 1.15 : 1.25, half = s.tall ? size * 0.6 : (long(name) * size) / 2, inner = half + 0.32, off = run / 2 - half - 0.05, [cx, cy] = s.tall ? [0, off] : [-off, 0], reach = run - half * 2 - 0.45, arm = Math.min(s.tall ? 1.2 : 1.35, reach / (len * 0.72)), sx = Math.min(1.2, reach / (len * arm)), base = s.tall ? -Math.PI / 2 : 0;
    return (t, age) => {
      const b = (t - from) / tick, step = Math.floor(b), u = fract(b), swing = step + surge(u * 1.5), spin = base + (0.15 - swing * 0.027) * (n === 2 ? -1.4 : 1) * (s.tall ? 0.5 : 1), came_ = came(hub, t), put = [];
      let d = inner; for (const w of rest) { let i = 0; for (const c of spell(w)) { const cw = wide(c) * arm * sx, v = spelt(w) ? letterCame(w, i, t) : came(w, t); if (since(w, t) - (spelt(w) ? kit.lag(w, i) : 0) > -0.14) put.push([c, d + cw / 2 + (1 - v) * 1.4]); d += cw + GAP * arm * sx; i++; } d += SPACE * arm * sx; }
      for (let ring = 0; ring < 8; ring++) { const rr = inner + 0.1 + ring * 0.95; if (rr > run) break; const turn = ((ring % 2 ? 1 : -1) * swing * TAU) / 60; for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU + turn, big = i % 5 === 0, on = clamp(age * 2.6 - i / 60 - ring * 0.12), near = Math.abs(Math.atan2(Math.sin(a - spin), Math.cos(a - spin))) * rr; if (on > 0 && near > arm * 0.62) bar(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, big ? 0.30 : 0.15, big ? 0.07 : 0.035, a, 1, 0, on); } }
      if (came_ > 0) word(name, cx, cy - size / 2, size * (spelt(hub) ? 1 : 0.5 + 0.5 * came_), { sx: s.tall ? 0.85 : 1, sy: 1 + 0.04 * Math.exp(-u * 5), each: spelling(hub, t, (d) => ({ kx: Math.max(0.05, 1 - d), ky: Math.max(0.05, 1 - d) })) });
      for (const [c, rr] of put) letter(c, cx + Math.cos(spin) * rr, cy + Math.sin(spin) * rr - arm / 2, arm, { rot: spin, sx });
      const low = 0.55 + 0.25 * n; return sunk
        ? { cam: { at: [0.2 * Math.sin(t * 0.5), -FAR, 0.3], to: [0, 0, 0], up: [0, 0, 1] }, level: 0, amp: 0.10, chop: 0.9, bed: -9, fog: 0.09, a: { at: [0, -0.05, 0], turn: [0, Math.PI / 2, 0], thick: 0.12 }, b: { at: [0, -0.02, 0], turn: [0, Math.PI / 2, 0], thick: 0.03 }, other: lin("#7fb0a6"), high: lin("#1d4644"), low: lin("#3a6f66"), rings: [0, 1, 2].map((i) => [cx, cy, (u + i) * tick, 0.08 - 0.02 * i]), moon: { at: s.tall ? [0.34, 1, 0.62] : [0.62, 1, n === 2 ? -0.46 : 0.46], size: 0.17, phase: 0.2, light: 1.15 } }
        : { cam: { at: [0.25 * Math.sin(t * 0.4), FAR - low + 0.2, 0.5], to: [0, -low, 0], up: [0, 0, -1] }, level: 0, amp: 0.05, chop: 0.75, bed: -low - 0.1, a: { at: [0, -low, 0], turn: [0, -Math.PI / 2, 0], thick: 0.18 }, b: { at: [0, -low - 0.05, 0], turn: [0, -Math.PI / 2, 0], thick: 0.03 }, other: lin("#d8c48a"), sunk: lin("#5d8a86"), rings: [0, 1, 2].map((i) => [cx, -cy, (u + i) * tick, 0.08 - 0.02 * i]), moon: { at: [0.45, 0.8, -0.55], size: 0.1, phase: 0.4, light: 1.15 }, dim: 0.3, fog: 0.08 };
    };
  }
  // "It comes in waves": so it does. The letters ride them.
  function waves(s, words, { shot }) {
    const n = shot.n || 0, amp = [0.42, 0.62, 0.36][n] ?? 0.5, rows = block(words, s.W * 0.96, s.H * (s.tall ? 0.8 : 0.72), { most: s.tall ? 4 : 2 }), y = -rows.high / 2, under = n === 2;
    return (t, age) => {
      const rise = 1 - Math.exp(-age * 1.8), a = amp * rise, L = under ? s.roof + 0.7 : depth(s, 0.2 + 0.12 * n);
      say(rows, t, { y, from: 0.9, more: (q, r) => { const loud = /^WAVE/.test(written(q.w)) ? 1.35 : 0.8; return { o: { sy: 1 + 0.06 * Math.sin(t * 1.6 + r.i), each: under ? (i, m, x) => ({ dx: 0.16 * Math.sin(t * 1.5 + (y + r.y) * 0.9 + x * 0.4), dy: 0.13 * Math.sin(t * 1.9 - x * 1.6), rot: 0.22 * Math.sin(t * 1.5 + x * 1.1 + r.i) }) : afloat(q, t, a * loud, { lean: 0.55 }) } }; } });
      const c = front(t, { y: under ? -0.15 : L + (s.tall ? 0.75 : 0.5) + 0.55 * swell(0, FAR, t, a), z: FAR, sway: 0.4, roll: (under ? 0.05 : 0.09) * Math.sin(t * 1.15) });
      return { cam: c, level: L, amp: under ? 0.3 : a, chop: 0.9, foam: 1, bed: L - 6, rings: under ? [] : rings(rows, t, { k: 0.14 }), moon: { at: [0.3 - 0.5 * n, 0.4 + 0.1 * n, -1], size: 0.1, phase: 0.5, light: 1.1 }, fog: under ? 0.11 : 0.16 };
    };
  }
  // "I will be here until I drown." It stands there. The water does the rest.
  function drown(s, words, { shot, until, from }) {
    const d = words.length - 1, last = words[d], pre = block(words.slice(0, d), s.W * 0.92, s.H * 0.84), y = -pre.high / 2, name = spell(last), n = shot.n || 0, end = shot.final, side = s.tall && name.length > 3, H = side ? s.W * 0.92 : s.H * 0.98;
    const [L0, L1] = end ? [0.10, 0.16] : [[0.16, 1.35], [0.45, 1.5], [1.45, 1.9]][n] || [0.3, 1.4], fitD = s.W * 0.98, at = last.start - 0.14;
    return (t, age) => {
      const u = came(last, t, 0.16, 0.55), v = Math.max(0, t - at), climb = end ? 0 : ease((t - from) / Math.max(1, until - from - 0.8)) , L = depth(s, lerp(L0, L1, n === 2 ? climb : climb ** 1.25)) + 0.04 * Math.sin(t * 0.9), back = ease(v / 0.9), late = Math.max(0, t - last.end), wet = clamp((L + 0.2) / 1.2 + 0.3);
      const go = end ? ease((t - last.end - 0.4) / 4.6) : n === 2 ? ease((t - last.end) / Math.max(1, until - last.end)) * 0.5 : 0;
      say(pre, t, { y, more: (q, r) => { const i = words.indexOf(q.w), off = ease((t - at - 0.04 * (d - i)) / 0.75) * (s.H + 1.5); return { dy: -off, o: { each: (j, m, x) => ({ dx: 0.07 * wet * Math.sin(t * 1.3 + (y + r.y) + x * 0.6), rot: 0.05 * wet * Math.sin(t * 1.1 + x) + 0.10 * Math.min(1, off) * Math.sin(j * 2.1 + i) }), sy: 1 + 0.04 * held(q.w, t) } }; } });
      const loose = (i) => Math.sin(t * 0.95 + i * 1.3), k = clamp(v / 2.5) * clamp((L - s.ground) / s.H), up = 1 - Math.min(1.04, u);
      if (u > 0 && side) { // on its side, so the water takes it a letter at a time
        const len = long(name) * H, sx = (s.H * 0.98 * lerp(0.86, 1, clamp(v / 1.6))) / len; let at_ = s.ground + s.H * 0.01; [...name].forEach((c, i) => { const w = wide(c) * H * sx, mid = at_ + w / 2, wetK = clamp((L - mid) / 1.2) * clamp(v / 2); const up = spelt(last) ? 1 - Math.min(1.04, letterCame(last, i, t, 0.16, 0.55)) : 1 - Math.min(1.04, u); if (spelt(last) && t < last.start + kit.lag(last, i) - 0.16) { at_ += w + GAP * H * sx; return; } letter(c, 0.07 * wetK * loose(i) + (end ? 0.5 * go * Math.sin(i * 2.2) : 0), mid - H / 2 - up * (s.H + 1) - go * (s.H + 1.6 + 1.2 * fract(i * 0.62)) - 0.10 * wetK * Math.max(0, loose(i + 2)), H, { sx, ch: 1, rot: Math.PI / 2 + 0.06 * wetK * loose(i) + (end ? 0.5 * go * Math.sin(i * 2.2 + 1) : 0) }); at_ += w + GAP * H * sx; });
      } else if (u > 0) word(name, 0, -H / 2 - (spelt(last) ? 0 : up) * (H + 0.6) - go * (H + (end ? 0.9 : 0.4)), H, { fit: fitD * lerp(0.82, 1, clamp(v / 1.6)), ch: 1, sy: lerp(0.9, 1, clamp(v / 1.2)), each: spelling(last, t, (d) => ({ dy: -d * (H + 0.6) }), (i) => ({ dx: 0.06 * k * Math.sin(t * 1.2 + i), dy: -(end ? 0 : 0.10 * k * Math.max(0, Math.sin(t * 0.9 + i * 1.7))) - (end ? 0.55 * go * fract(i * 0.62 + 0.2) : 0), rot: 0.07 * k * loose(i) + (end ? 0.35 * go * Math.sin(i * 2.2 + 1) : 0) }), 0.16, 0.55) });
      const quiet = end ? ease((t - last.end - 4) / 4) : 0, drops = last.start > t ? rings(pre, t) : [[0, 0.5, v, 0.15], [-1, 0.5, v - 0.12, 0.09], [1, 0.4, v - 0.2, 0.09], ...(end && go > 0.9 ? [[0, 0.2, fract(t / 2.6) * 2.6, 0.10 * (1 - quiet)]] : [])].filter((q) => q[2] > 0);
      return { cam: front(t, { y: end ? lerp(0.35, 0.75, quiet) : lerp(0.25, 0.02, climb), z: FAR + 0.55 * back, look: end ? lerp(0, 0.35, quiet) : 0.05 * climb, sway: 0.25 }), level: L, amp: end ? 0.07 * (1 - 0.7 * quiet) : 0.10 + 0.05 * climb, chop: lerp(0.7, 0.3, quiet), foam: 0.7, bed: Math.min(L, s.ground) - 6, a: { at: [0, 0, -2.1 * back] }, b: u > 0 ? { at: [0, 0, 0.15], thick: 0.34 } : null, rings: drops, moon: { at: [n % 2 ? -0.32 : 0.32, end ? 0.46 : 0.5, -1], size: lerp(0.11, 0.14, back), phase: lerp(0.4, end ? 3.05 : 0.7, end ? quiet : climb), light: 1.1 }, fog: 0.12, dim: 0.2 };
    };
  }
  // Lightning is a flash like any other, so it goes by Flash harder and stays out of clips.
  const lively = () => Boolean(kit.screen.bold && !kit.screen.film);
  // "System's on overload": too much power, too much water.
  function overload(s, words) {
    const rows = block(words, s.W * 0.95, s.H * 0.86), k = Math.max(0, find(words, /^OVER/)), over = words[k], size = 0.52, name = spell(over), many = Math.ceil(s.H / (size + 0.07)) + 1;
    return (t, age) => {
      const v = t - over.start, on = clamp((v - 0.25) / 1.1), f = Math.floor(t * 22), jag = kit.dice(f + 7)(), buzz = v < 0 ? (jag > 0.86 ? 0.5 : 1) : jag > 0.42 ? 1 : jag > 0.2 ? 0.45 : 0.08, L = depth(s, 0.2);
      if (on <= 0.02) say(rows, t, { y: -rows.high / 2, o: 0, more: (q) => ({ o: { glow: 1 } }) });
      else for (let i = 0; i < many; i++) { const born = i / many; if (born > on * 1.15) continue; const r = kit.dice(f * 13 + i)(), slip = r > 0.8 ? (r - 0.9) * 2.4 : 0; word(name, slip + 0.02 * Math.sin(t * 40 + i), s.ground - 0.1 + i * (size + 0.07), size, { fit: s.W * 1.04, glow: kit.dice(f + i * 5)() > 0.3 ? 1 : 0.12 }); }
      const crack = lively() && v > 0 && kit.dice(Math.floor(t * 9) + 3)() > 0.72 ? 1 - fract(t * 9) : 0;
      return { cam: front(t, { y: L + (s.tall ? 1 : 0.6), sway: 0.3, roll: v > 0 ? 0.02 * (jag - 0.5) : 0 }), level: L, amp: 0.08, chop: 1.1, glow: 1.5 * buzz, glowInk: mix(lin("#ff2a1f"), lin("#ff8a5a"), on * jag), ink: lin("#2a1512"), flash: 0.7 * crack, moon: { at: [0.4, 0.42, -1], size: 0.09, light: 0.25 }, high: lin("#070608"), low: lin("#180d10"), deep: lin("#2a1012"), rings: rows.flatMap((r) => r.items).length ? rings(rows, t, { k: 0.12 }) : [] };
    };
  }
  // "Goes to bed warm but wakes up cold": the light goes from amber to blue, and the water stops moving.
  function cold(s, words) {
    const rows = block(words, s.W * 0.95, s.H * 0.86), y = -rows.high / 2, k = find(words, /^(WAKES?|BUT)/), c = find(words, /^COLD/), a = words[k < 0 ? words.length >> 1 : k].start, b = words[c < 0 ? words.length - 1 : c].start;
    return (t, age) => {
      const u = ease((t - a) / Math.max(0.5, b - a)), ice = ease((t - b + 0.05) / 0.7), L = depth(s, 0.24), stop = b + 0.35, time = t < b - 0.6 ? t : Math.min(stop, b - 0.6 + (1 - Math.exp(-(t - b + 0.6) * 1.05)) / 1.05);
      say(rows, t, { y, more: (q, r) => ({ o: { glow: 0.8 * (1 - u) * (/^WARM|^BED/.test(written(q.w)) ? 1 : 0.35), each: (i) => ({ dy: 0.03 * (1 - ice) * Math.sin(time * 1.6 + i * 0.8 + r.i), rot: 0.02 * (1 - ice) * Math.sin(time * 1.3 + i) + 0.004 * ice * Math.sin(t * 38 + i * 2) }) } }) });
      const warm = lin("#ffb066"), cool = lin("#bcdcff"); return { clock: time, cam: front(t, { x: -0.5, y: L + (s.tall ? 0.95 : 0.6), z: FAR - 0.06 * age }), level: L, amp: 0.08, glow: 0.6 * (1 - u), glowInk: lin("#ff9a3c"), ice, moonInk: mix(warm, cool, u), high: mix(lin("#2a130a"), lin("#0c1a2a"), u), low: mix(lin("#6b3012"), lin("#35566c"), u), deep: mix(lin("#4a2a14"), lin("#124458"), u), ink: mix(lin("#f0cf9c"), lin(FROST), u), rings: ice > 0.5 ? [] : rings(rows, t), moon: { at: [0.42, 0.42, -1], size: 0.11, phase: 0.45, light: 1.1 } };
    };
  }
  // "What a bloody cross to bare": two of the words share a letter, and that makes one.
  function crossing(s, words, o) {
    const i = find(words, /^BLOODY/), j = find(words, /^CROSS/); if (i < 0 || j < 0) return stand(s, words, o);
    const bw = words[i], cw = words[j], before = words.slice(0, i), after = words.slice(j + 1), foot = s.tall ? 0.95 : 0, head = s.tall ? 0.72 : 0.02, LOW = 1.5, size = (s.H - foot - head) / (3 + 2 * LOW + 0.3), gap = size * 0.07, wideX = s.tall ? s.W * 0.94 : Math.min(s.W * 0.6, 3.7), cell = wideX / 6, row = 2, yb = s.roof - head - size * 3 - gap * 2, col = -0.5 * cell, hold = block(before, s.tall ? s.W * 0.8 : s.W * 0.2, s.tall ? 0.5 : 0.8, { most: s.tall ? 1 : 2 }), tail = block(after, s.tall ? s.W * 0.7 : s.W * 0.26, s.tall ? 0.56 : 1.1, { most: s.tall ? 1 : 2 });
    return (t, age) => {
      const L = depth(s, s.tall ? 0.03 : 0.12), cs = spell(cw), bs = spell(bw), ub = came(bw, t, 0.14, 0.5), bleed = ease((t - bw.start) / 0.6), fat = (c, h) => Math.min(1.75, (cell * 0.92) / (wide(c) * h));
      if (since(bw, t) > -0.14) [...bs].forEach((c, a) => { if (spelt(bw) && since(bw, t) < kit.lag(bw, a) - 0.14) return; const far = (1 - (spelt(bw) ? letterCame(bw, a, t, 0.14, 0.5) : ub)) * (a < 3 ? -1 : 1) * 3; letter(c, col + (a - 2) * cell + far, yb, size, { sx: fat(c, size), glow: 0.55 * bleed }); });
      if (since(cw, t) > -0.14) [...cs].forEach((c, a) => { if (a === row || (spelt(cw) && since(cw, t) < kit.lag(cw, a) - 0.14)) return; const uc = spelt(cw) ? letterCame(cw, a, t, 0.14, 0.6) : came(cw, t, 0.14, 0.6), h = a < row ? size : size * LOW, yy = a < row ? yb + (row - a) * (size + gap) : yb - (a - row) * (h + gap); letter(c, col, yy - (1 - uc) * (s.H + a * 0.5), h, { sx: fat(c, h), glow: 0.55 * ease((t - cw.start) / 0.5) }); });
      say(hold, t, { x: s.tall ? 0 : -s.W * 0.36, y: s.tall ? s.roof - 0.52 : s.roof - 1.0 }); say(tail, t, { x: s.tall ? 0 : s.W * 0.34, y: L + 0.12, from: 1 });
      return { cam: { at: [0.9 * Math.sin(age * 0.35 - 0.6), L + 0.35, FAR + 0.1], to: [0, 0, 0], roll: 0 }, level: L, amp: 0.05, chop: 0.5, glow: 0.75 * bleed, glowInk: lin("#c4102e"), a: { thick: 0.36 }, high: lin("#0a0507"), low: mix(NEUTRAL.low, lin("#4a0e12"), bleed), deep: mix(NEUTRAL.deep, lin("#3d090d"), bleed), moon: { at: [-0.08, 0.36, -1], size: 0.2, phase: 0.1, light: 1 }, moonInk: mix(NEUTRAL.moonInk, lin("#ff6a62"), bleed), rings: [[0, 0.2, since(cw, t), 0.2]].filter((q) => q[2] > 0) };
    };
  }
  // "Time on my hands but I don't care": let go of it, letter by letter.
  function letgo(s, words) {
    const k = find(words, /^BUT/), cut = k > 0 ? k : Math.ceil(words.length / 2), a = block(words.slice(0, cut), s.W * 0.95, s.H * 0.84), b = block(words.slice(cut), s.W * 0.95, s.H * 0.8), y = -a.high / 2, off = words[cut] ? words[cut].start - 0.25 : 1e9, seeds = dice(9), drop = a.flatMap((r) => r.items.flatMap((q) => [...q.s].map((_, i) => `${words.indexOf(q.w)}:${i}`))).map((id) => [id, seeds()]), when = new Map(drop);
    return (t, age) => {
      const L = depth(s, 0.3), hits = [];
      for (const r of a) for (const q of r.items) { if (since(q.w, t) < -0.14) continue; const u = spelt(q.w) ? 1 : came(q.w, t), wi = words.indexOf(q.w); word(q.s, q.x, y + r.y - (1 - u) * (r.y + r.size), r.size, { fit: q.fit, each: spelling(q.w, t, (d) => ({ dy: -d * (r.y + r.size) }), (i, m, x) => { const r0 = when.get(`${wi}:${i}`), v = t - off - r0 * 0.75; if (v < 0) return { rot: 0.02 * Math.sin(t * 1.4 + i) }; const foot = y + r.y, air = Math.max(0, foot - L), ta = Math.sqrt((2 * air) / 9), fall = v < ta ? 4.5 * v * v : air + 1.1 * (v - ta) + 0.5 * (1 - Math.exp(-(v - ta) * 4)); if (v > ta && v < ta + 3) hits.push([x, 0.1, v - ta, 0.09]); return { dy: -fall, rot: (r0 - 0.5) * 2.6 * Math.min(1.4, v), off: foot - fall < s.ground - r.size - 1 }; }) }); }
      if (t > off) say(b, t, { y: -b.high / 2, more: (q, r) => ({ o: { ch: 1, each: (i) => ({ dy: 0.02 * Math.sin(t * 1.3 + i), rot: 0.015 * Math.sin(t + i) }) } }) });
      return { cam: front(t, { x: 0.5, y: lerp(L + 0.55, 0.3, 0.4), sway: 0.3 }), level: L, amp: 0.09, foam: 0.8, a: { at: [0, 0, 0.35] }, b: t > off ? { at: [0, 0, -0.5] } : null, other: lin("#e4d3a6"), rings: [...hits.sort((p, q) => p[2] - q[2]).slice(0, 7), ...rings(a, t, { z: 0.35 })], moon: { at: [-0.4, 0.46, -1], size: 0.1, phase: 0.6 } };
    };
  }
  // "Days are all the same": line after line of it, up out of the water, and the sun keeps coming round.
  function days(s, words, { shot, from }) {
    const n = shot.n || 0, gap = 0.10, row = words.reduce((a, w) => a + long(spell(w)) + SPACE, -SPACE), W = s.W * 0.96, two = s.tall, half = two ? rowsOf(words, 2) : [words], sizes = half.map((r) => Math.min(0.86, W / (r.reduce((a, w) => a + long(spell(w)) + SPACE, -SPACE)) / 0.7)), unitH = sizes.reduce((a, b) => a + b + gap, 0), set = half.map((r, i) => { const sum = r.reduce((a, w) => a + long(spell(w)) + SPACE, -SPACE), sx = W / (sum * sizes[i]); let x = -W / 2; return r.map((w) => { const f = long(spell(w)) * sizes[i] * sx, o = { w, s: spell(w), x: x + f / 2, fit: f }; x += f + SPACE * sizes[i] * sx; return o; }); }), many = Math.ceil(s.H / unitH) + 2, day = 2.2;
    return (t, age) => {
      const L = depth(s, 0.16 + 0.12 * n), slide = (t - from) * 0.24, turn = ((t - from) / day) * TAU + 0.9, sun = Math.sin(turn), light = clamp(sun * 1.4 + 0.15), off = fract(slide / unitH) * unitH, dusk = Math.exp(-(sun ** 2) * 9);
      for (let i = -1; i < many; i++) { let y = s.ground - unitH + i * unitH + off; for (let k = half.length - 1; k >= 0; k--) { for (const q of set[k]) { const u = clamp((since(q.w, t) + 0.12 - Math.abs(i - 1) * 0.03) / 0.2); if (u > 0) word(q.s, q.x, y - (1 - land(u)) * 0.3, sizes[k], { fit: q.fit, ...(spelt(q.w) ? { each: spelling(q.w, t - Math.abs(i - 1) * 0.03, (d) => ({ ky: Math.max(0.05, 1 - d), dy: -0.3 * d })) } : { sy: Math.max(0.05, surge(u * 1.6)) }) }); } y += sizes[k] + gap; } }
      return { cam: front(t, { y: lerp(L + 0.5, 0.2, 0.5), sway: 0.35 }), level: L, amp: 0.07, moon: { at: [1.5 * Math.cos(turn), 0.12 + 0.75 * Math.max(0, sun), -1], size: 0.10, phase: 0, light: 0.25 + 1.1 * light }, moonInk: mix(lin("#ff8a4a"), lin("#fff0cf"), light), high: mix(NEUTRAL.high, lin("#6a4a4c"), light), low: mix(mix(NEUTRAL.low, lin("#d9cfae"), light), lin("#a8453a"), dusk * 0.6), deep: mix(NEUTRAL.deep, lin("#1c6a68"), light), clouds: 0.6, rings: [] };
    };
  }
  // "They wax and wane": the moon fills, and empties, and takes the light with it.
  function moon(s, words, { shot, until, from }) {
    const n = shot.n || 0, rows = block(words, s.W * (s.tall ? 0.92 : 0.8), s.H * (s.tall ? 0.6 : 0.72), { most: s.tall ? 4 : 2 }), y = -rows.high / 2, wane = words[Math.max(0, find(words, /^WANE/))], full = wane.start - 0.1, under = n > 0;
    return (t, age) => {
      const u = clamp((t - from) / Math.max(0.6, full - from)), v = clamp((t - full) / Math.max(1.2, until - full - 0.2)), phase = v > 0 ? lerp(0, 2.9, ease(v)) : lerp(-2.6, 0, ease(u)), lit = Math.max(0, Math.cos(phase / 2)) ** 1.5, tide = 0.16 * Math.sin(ease(u) * Math.PI / 2) - 0.2 * v, L = under ? s.roof + 1.1 : depth(s, 0.2) + tide;
      say(rows, t, { y, more: (q, r) => ({ o: { sy: /^WAX/.test(written(q.w)) ? 1 + 0.16 * ease((t - q.w.start) / 0.9) : /^WANE/.test(written(q.w)) ? 1 - 0.14 * v : 1, each: (i) => ({ dy: 0.02 * Math.sin(t * 1.4 + i + r.i), dx: under ? 0.06 * Math.sin(t * 1.2 + i * 0.6 + r.i) : 0, rot: under ? 0.05 * Math.sin(t + i) : 0 }) } }) });
      return { cam: front(t, { y: under ? -0.35 : L + (s.tall ? 0.8 : 0.5), look: under ? 0.45 : 0.1, z: FAR, sway: 0.5 }), level: L, amp: under ? 0.16 : 0.05, chop: 0.55, bed: L - 6, moon: { at: [0, s.tall ? 0.22 : 0.16, -1], size: s.tall ? 0.36 : 0.33, phase, light: 0.25 + 0.95 * lit }, ink: mix(lin("#8f9a92"), lin(MOON), 0.35 + 0.65 * lit), clouds: 0.5, fog: 0.10, rings: under ? [] : rings(rows, t) };
    };
  }
  // Nobody singing. What he's said so far is still in the water.
  function wreck(s, words, { shot, until, from }) {
    const kind = shot.kind, list = shot.debris && shot.debris.length ? shot.debris : ["UNTIL", "I", "DROWN"], roll = dice(31 + (shot.n || 0) * 7), bits = list.flatMap((w) => [...w].map((c) => ({ c, x: (roll() - 0.5) * s.W * 1.1, y: roll(), v: 0.16 + 0.22 * roll(), r: (roll() - 0.5) * 2, w: 0.4 + roll() * 0.8, k: 0.5 + 0.9 * roll(), ch: roll() > 0.5 ? 1 : 0 }))), as = (l) => l.map((x) => ({ text: x, start: -9, end: -8 }));
    if (kind === "sink") return (t, age) => { // down among them
      const tall = s.H + 2.4; for (const b of bits) { const y = s.roof + 1.2 - ((b.y * tall + b.v * 1.6 * (age + 3)) % tall); letter(b.c, b.x + 0.2 * Math.sin(t * b.w + b.r * 5), y - b.k / 2, b.k, { rot: b.r + 0.5 * Math.sin(t * 0.7 * b.w + b.r * 3), ch: b.ch }); }
      return { cam: { at: [0.3 * Math.sin(t * 0.4), -0.2, FAR], to: [0, 0.35, 0], roll: 0.10 * Math.sin(t * 0.35) }, level: s.roof + 0.6 + 0.35 * age, amp: 0.18, bed: s.ground - 9, fog: 0.10, dim: 0.16, a: { at: [0, 0, 0.5], turn: [0.2 * Math.sin(t * 0.3), 0, 0] }, b: { at: [0, 0, -2], turn: [-0.25, 0, 0] }, other: lin("#a9cfc4"), moon: { at: [0.2, 0.9, -0.9], size: 0.14, light: 1.1 } };
    };
    if (kind === "window") { const rows = block(as(list.slice(-3)), s.W * 0.9, s.H * 0.8); return (t, age) => { // looking up at what floats
      say(rows, t, { y: -rows.high / 2, more: (q, r) => ({ o: { each: (i) => ({ dx: 0.04 * Math.sin(t * 1.1 + i), dy: 0.06 * Math.sin(t * 1.4 + i * 0.9 + r.i), rot: 0.06 * Math.sin(t * 0.9 + i * 1.4 + r.i) }) } }) }); const a = 0.35 * Math.sin(t * 0.21), far = FAR - 0.6 + 0.22 * age; return { cam: { at: [0.5 * Math.sin(t * 0.3), -far, 0.5], to: [0, 0, 0], up: [Math.sin(a), 0, Math.cos(a)] }, level: 0, amp: 0.15, chop: 1, bed: -12, fog: 0.09, a: { at: [0, 0.02, 0], turn: [0, Math.PI / 2, 0], thick: 0.2 }, high: lin("#2a4f4b"), low: lin("#4b7768"), moon: { at: [0.1, 1, -0.15], size: 0.24, light: 1.25, phase: 0.3 } }; }; }
    if (kind === "storm") { const rows = block(as(list.slice(0, s.tall ? 4 : 3)), s.W * 0.95, s.H * 0.7), y = -rows.high / 2; return (t, age) => { // and the weather
      const a = 0.55, L = depth(s, 0.3), beat = 60 / 109.05, b = (t - from) / beat, hit = Math.floor(b), lash = lively() && kit.dice(hit * 3 + 1)() > 0.55 ? Math.exp(-fract(b) * 5) * (0.6 + 0.4 * Math.sin(fract(b) * 60)) : 0; say(rows, t, { y, more: (q) => ({ o: { each: afloat(q, t, a, { lean: 0.8 }) } }) });
      return { cam: front(t, { y: L + 0.55 + 0.6 * swell(0, FAR, t, a), roll: 0.13 * Math.sin(t * 1.05), sway: 0.6 }), level: L, amp: a, chop: 1.3, foam: 1.6, bed: L - 8, flash: 0.75 * lash, clouds: 1, moon: { at: [0.5, 0.4, -1], light: 0.55, size: 0.08 } }; }; }
    const rows = block(as(list.slice(0, s.tall ? 5 : 4)), s.W * 0.96, s.H * 0.86); return (t, age) => { // where it all ends up
      const low = 1.1; say(rows, t, { y: -rows.high / 2, more: (q, r) => ({ o: { each: (i) => ({ rot: 0.10 * Math.sin(i * 2.3 + r.i * 1.7), dy: 0.05 * Math.sin(i * 3.1 + r.i) }) } }) }); const a = 0.06 * age - 0.2; return { cam: { at: [0.5 * Math.sin(age * 0.2 - 0.6), FAR - low - 0.25 * Math.sin(age * 0.2), 0.7], to: [0, -low, 0], up: [Math.sin(a), 0, -Math.cos(a)] }, level: 0, amp: 0.10, chop: 0.9, bed: -low - 0.09, fog: 0.07, dim: 0.22, a: { at: [0, -low, 0], turn: [0, -Math.PI / 2, 0], thick: 0.2 }, sunk: lin("#6f8f84"), rings: [[0.8, -0.6, fract(age / 3.3) * 3.3, 0.12], [-1.2, 0.9, fract(age / 3.3 + 0.5) * 3.3, 0.10]], moon: { at: [0.4, 0.8, -0.5], light: 1.2, size: 0.1 } }; };
  }
  // Before he sings: open water, a moon, and something standing in it.
  function shore(s, words, { shot, title: name, until, from }) {
    const rows = block(String(name || "Until I Drown").split(/\s+/).slice(0, 5).map((x) => ({ text: x, start: -9, end: -8 })), s.W * 0.9, s.H * (s.tall ? 0.7 : 0.8), { most: s.tall ? 4 : 2 }), y = -rows.high / 2, near = shot.kind === "near";
    return (t, age) => {
      const span = until - from, u = clamp(age / span), L = near ? depth(s, lerp(0.10, 0.62, ease(u))) : depth(s, 0.1), z = near ? FAR + 0.3 - 0.5 * u : lerp(24, FAR + 1.2, 1 - (1 - u) ** 1.7);
      say(rows, t, { y: y - (near ? 0 : 1.2 * s.H * (1 - land(age / 5))), more: (q, r) => ({ o: { each: (i) => ({ dy: 0.02 * Math.sin(t * 1.2 + i + r.i), rot: 0.01 * Math.sin(t + i) }) } }) });
      return { cam: { at: [(near ? -0.7 : 3.2) * (1 - u) + 0.2 * Math.sin(t * 0.4), near ? lerp(L + 0.35, L + 0.05, u) : L + lerp(0.35, 0.75, u), z], to: [0, near ? 0.05 : 0, 0], roll: 0.012 * Math.sin(t * 0.5) }, level: L, amp: near ? 0.10 : 0.12, foam: 0.7, bed: L - 5, moon: { at: [near ? 0.34 : -0.16, near ? 0.44 : 0.3, -1], size: near ? 0.10 : 0.13, phase: 0.5, light: 1.1 * clamp(age / 2.2 + (near ? 1 : 0.05)) } };
    };
  }

  /* ---------- The film ---------- */

  const PLOT = [
    [/until i drown/, "drown", BELOW], [/\bmend\b|amends/, "mend", ABOVE], [/story goes/, "current", ABOVE], [/\bburn\b|strip a man/, "burn", HEAT], [/all i crave/, "clock", BELOW], [/comes in waves/, "waves", ABOVE],
    [/overload/, "overload", HEAT], [/wakes? up cold|bed warm/, "cold", HEAT], [/bloody cross/, "crossing", HEAT], [/on my hands/, "letgo", ABOVE], [/all the same/, "days", ABOVE], [/wax and wane/, "moon", ABOVE],
  ];
  const whole = (lines) => lines.reduce((o, l) => { const p = o[o.length - 1]; if (p && l.line !== undefined && p.line === l.line) Object.assign(p, { words: [...p.words, ...l.words], text: `${p.text} ${l.text}`, end: l.end }); else o.push({ ...l }); return o; }, []);
  function script({ lines, duration }) {
    const shots = [], count = {}, nth = (k) => (count[k] = (count[k] ?? -1) + 1), sung = whole(lines.filter((l) => l.words.length)), text = (l) => l.words.map((w) => w.text).join(" ").toLowerCase().replace(/[’‘]/g, "'"), said = []; const KINDS = ["sink", "window", "storm", "bed"]; let turn = 0;
    const still = (from, until, scene, more) => shots.push({ from, until, scene, way: BELOW, words: [], label: "", wipe: "cut", n: nth(scene), ...more });
    const rest = (from, until) => { const span = until - from, m = Math.max(1, Math.round(span / 7.6)), debris = [...new Set(said)].filter((w) => w.length > 2).slice(-7); for (let i = 0; i < m; i++) still(from + (span * i) / m, from + (span * (i + 1)) / m, "wreck", { kind: KINDS[turn++ % 4], debris: debris.slice(i % 3).concat(debris.slice(0, i % 3)), washOut: i < m - 1 && KINDS[(turn - 1) % 4] === "storm" }); };
    sung.forEach((l, i) => {
      const next = sung[i + 1], words = text(l), plot = PLOT.find(([re]) => re.test(words)), scene = plot ? plot[1] : "stand", first = l.words[0].start, sang = l.words[l.words.length - 1].end, start = Math.max(0, first - 0.2);
      if (!i && start > 3) { const half = start > 9 ? start * 0.55 : start; still(0, half, "shore", { kind: "far", way: ABOVE, washOut: half < start }); if (half < start) still(half, start, "shore", { kind: "near", way: ABOVE, washIn: true, washOut: true }); }
      const gap = next ? next.words[0].start - 0.2 : duration, long_ = scene === "drown" ? 13 : 5.5, final = scene === "drown" && !sung.slice(i + 1).length, pause = !final && gap - sang > (scene === "drown" ? 14 : 5.5), until = pause ? (scene === "drown" ? Math.min(gap - 7, sang + long_) : sang + 1.2) : gap;
      const n = nth(scene), s = { from: start, until, scene, way: plot ? plot[2] : ABOVE, words: l.words.map((w) => ({ ...w, act: undefined })), label: l.label, chorus: l.chorus, wipe: "cut", n, final, dip: clamp(0.05 + 0.5 * (first / Math.max(1, duration)) + (scene === "drown" ? 0.3 : 0)), washIn: (!i && start > 3) || scene === "waves", washOut: scene === "waves" }, prev = shots[shots.length - 1];
      if (prev && s.from <= prev.from) s.from = prev.from + 0.05; shots.push(s); said.push(...l.words.map(spell)); if (pause) rest(until, gap);
    });
    return shots;
  }

  return {
    id: "drown", name: "Until I Drown",
    match: (title, artists) => /^until i drown\b/i.test(title) && artists.some((a) => /^tears for fears$/i.test(a)),
    casts: [{ loud: [FACE], voice: FACE, odd: FACE }], needs: [FACE], hits: ["slam"], knock: 0, shout: 0, gusto: 0, grit: 0.1, ways: [ABOVE, BELOW, HEAT], wipes: ["cut"], odds: {}, titles: ["shore"],
    photos: [], inks: INKS, scenes: Object.fromEntries(Object.entries({ stand, mend, current, burn, clock, waves, drown, overload, cold, crossing, letgo, days, moon, wreck, shore }).map(([k, f]) => [k, scene(f)])), script,
  };
});
