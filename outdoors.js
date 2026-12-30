// Landscapes that aren't drawn or photographed: the graphics card works out the light at every point, a point at a time.
// Words stand inside them, behind a ridge or in the long grass. "it's like i'm not even here" is made of these, and so is
// the Hopeful vibe.
(function (root) {
  "use strict";
  let made = null;
  root.Outdoors = (kit) => (made ||= make(kit));

  function make({ clamp, lerp, TAU, dice, screen }) {
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, land = (x) => 1 - (1 - clamp(x)) ** 3, mix = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));
    const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
    const spell = (w) => (w.sung ?? w.text).toLowerCase().replace(/[.,;:!?"“”()]/g, "").replace(/’/g, "'");

    /* ---------- Light ---------- */

    // The sky at different hours: overhead, halfway, at the horizon, the light itself, the haze, the land, the lettering.
    const HOUR = {
      dark: ["#0a1130", "#1d2a58", "#5b4a78", "#ffb27a", "#3c3a66", "#0b1024", "#fff1d2"],
      dawn: ["#2b3f78", "#8a7fae", "#f2b48c", "#ffd49a", "#c79aa6", "#2b2a4c", "#fff6e0"],
      gold: ["#4d83b8", "#f0c88e", "#ffdf9e", "#fff0c0", "#f3cf98", "#4a3640", "#fffbee"],
      noon: ["#2f7fd0", "#77b6ea", "#d6ecf6", "#fffbe6", "#c4dfee", "#24465a", "#ffffff"],
      pink: ["#5a62ad", "#e58fae", "#ffc29a", "#ffe2b8", "#eba0ab", "#46284e", "#fff6ea"],
      dusk: ["#1c2a62", "#7a5c9c", "#f08c74", "#ffc07c", "#8c6690", "#1c1a3a", "#ffeccb"],
      night: ["#060b22", "#101d48", "#2c4478", "#cfe0ff", "#1f3262", "#050918", "#fff6da"],
      storm: ["#4c5a6b", "#7f8c98", "#b0b6b8", "#e8e2cc", "#9aa4aa", "#2d3840", "#f4f1e6"],
    };
    for (const k in HOUR) HOUR[k] = HOUR[k].map(rgb);
    const between = (a, b, u) => a.map((c, i) => mix(c, b[i], clamp(u)));

    /* ---------- The camera ---------- */

    const HEAD = `precision highp float; varying vec2 v; uniform vec2 E; uniform float t, hz, night, cover, water, hit; uniform vec3 top, mid, low, glow, haze, shade, ink; uniform vec4 sun, cam, A, B; uniform sampler2D N, T, L; uniform vec4 drop[8]; vec3 hid = vec3(0.);
      vec4 tex(vec2 p) { return texture2D(N, p); }
      vec4 word(vec2 p) { return texture2D(T, p / E * .5 + .5); }
      vec4 lamp(vec2 p) { return texture2D(L, p / E * .5 + .5); }
      float disc(vec2 p) { return length(p - sun.xy); }
      vec3 light(vec2 p) { float d = disc(p); return glow * (sun.w * (.42 * exp(-d * 1.5) + .75 * exp(-d * 5.5) + 1.6 * smoothstep(sun.z, sun.z * .82, d)) * (1. + .22 * hit)); }
      float star(vec2 p, float s) { vec2 q = p * s, i = floor(q), f = fract(q) - .5; vec4 r = tex((i + .5) / 512.); vec2 o = (r.xw - .5) * .7; float k = smoothstep(.72, .98, tex((i.yx + 9.5) / 512.).a); return k * smoothstep(.16, 0., length(f - o)) * (.6 + .4 * sin(t * 2.5 + r.a * 60.)); }
      vec3 air(vec2 p) {
        float y = clamp((p.y - hz) / 1.7, 0., 1.); vec3 c = mix(low, mid, smoothstep(0., .42, y)); c = mix(c, top, smoothstep(.22, 1., y));
        if (night > .01) { float band = exp(-pow((p.x * .55 - p.y * .8 + .35) * 1.6, 2.)); vec4 m = tex(p * .13 + .2), m2 = tex(p * .34); float dust = band * smoothstep(.3, .75, m.r) * (.5 + .7 * m2.g); c += night * (star(p, 9.) + star(p + 3.7, 17.) * .8 + star(p - 1.3, 33.) * .55 * (.5 + 2. * band)) * vec3(1., .95, .86); c += night * dust * mix(vec3(.30, .34, .62), vec3(.72, .5, .5), m2.r) * .75; }
        return c;
      }
      // Clouds on a ceiling, brighter on the side the light comes from.
      vec3 clouds(vec2 p, vec3 c) {
        float y = p.y - hz; if (y < .0 || cover < .01) return c; vec2 q = vec2(p.x + cam.x * .3, 1.) / (y + .22) * vec2(.11, .16) + vec2(t * .0035 + cam.x * .02, cam.w); vec2 to = normalize(sun.xy - p + .001) * vec2(.012, -.012);
        float a = tex(q).r * .68 + tex(q * 3.1 + .3).g * .32, b = tex(q + to).r * .68 + tex((q + to) * 3.1 + .3).g * .32, d = smoothstep(.82 - cover * .52, 1.06 - cover * .42, a), lit = clamp(.55 + (a - b) * 5.5, 0., 1.);
        vec3 k = mix(mix(mid, shade, .28), mix(vec3(1.), glow, .55), lit) + glow * exp(-disc(p) * 1.7) * .5 * (1. - d * .45); return mix(c, k, d * smoothstep(0., .12, y) * .92);
      }
      vec3 lettering(vec2 p) { return ink * (.93 + .1 * hit) + glow * .3 * exp(-disc(p) * 2.2); }
      // Light in the haze, with the letters standing in its way.
      vec3 beams(vec2 p, vec3 c) { if (sun.w < .01) return c; float o = 0., j = tex(gl_FragCoord.xy / 512.).a; for (int i = 0; i < 12; i++) { vec4 w = word(mix(p, sun.xy, (float(i) + j) * .044 + .01)); o += max(w.r, max(w.g, w.b)); } o /= 12.; vec3 s = 1. - hid, a = word(p).rgb * s; float me = max(a.r, max(a.g, a.b)), e = 0.; for (int i = 0; i < 6; i++) { float n = float(i) * 1.047 + j; vec3 w = word(p + vec2(cos(n), sin(n)) * (.01 + .026 * j) + vec2(0., .01)).rgb * s; e += max(w.r, max(w.g, w.b)); } c = mix(c, min(c, vec3(1.02)) * (1. - e / 6. * .62), (1. - me) * min(1., e)); o *= 1. - me; float d = disc(p); return c * (1. - o * .34) + glow * sun.w * (.17 * exp(-d * .85)) * (1. - o * 1.7); }
      vec3 finish(vec3 c) { c = max(c, 0.) * (1. + cam.z); c = mix(c, 1. - exp((.84 - c) / .16) * .16, step(.84, c)); c = mix(c, c * c * (3. - 2. * c), .28); float l = dot(c, vec3(.3, .55, .15)); c = mix(vec3(l), c, 1.09); c *= 1. - .2 * dot(v, v) * .55; return c; }
    `;
    const LENS = {
      // Mountains, one range behind another, and still water or a valley full of haze. A: how high, how rough, snow, trees. B: a peak (x, height, width).
      land: `
        float broad(float x, float k) { return tex(vec2(x * (.035 + .006 * k) + k * .271, k * .173 + .07)).r; }
        float hill(float x, float k) { return broad(x, k) + .16 * (tex(vec2(x * .16 + k * .37, k * .31 + .4)).g - .5) - .5; }
        // A mountain with shoulders, steeper on one side than the other, and broken all the way up.
        float crag(float x) {
          float w = B.z * (x < 0. ? .86 : 1.12), q = abs(x) / w, s1 = abs(x + w * .5) / (w * .42), s2 = abs(x - w * .42) / (w * .5), body = 1. - pow(min(q, 1.), .74);
          body = max(body, max(.62 * (1. - pow(min(s1, 1.), .8)), .56 * (1. - pow(min(s2, 1.), .85)))); float rough = smoothstep(0., .14, q) * .8 + .2;
          float a = abs(fract(x * 2.7 + tex(vec2(x * .1, .61)).r * 1.6) - .5), b = abs(fract(x * 7.3 + tex(vec2(x * .2, .23)).r * 2.2) - .5); return hz + B.y * body + B.y * rough * ((a - .25) * .13 + (b - .25) * .05 + (tex(vec2(x * .06, .77)).r - .5) * .1);
        }
        float rise(vec2 p, float k) { float far = 1. - k / 5., x = p.x + cam.x * (.25 + k * k * .11), h = hz + .06 + A.x * (.95 * far + .16) * .55 + hill(x * (1. + far * .6), k) * A.x * (.75 + .5 * far) + cam.y * (.05 + .05 * k) - k * .045; if (k == 2. && B.y > .001) h = max(h, crag(x - cam.x * .69 - B.x)); return h; }
        vec3 view(vec2 p) {
          vec3 c = clouds(p, air(p) + light(p)); vec4 w = word(p); vec3 l = lettering(p); c = mix(c, l, w.r); float e = .0035;
          for (int i = 0; i < 5; i++) {
            float k = float(i), h = rise(p, k), far = 1. - k / 4.6; float bare = h; if (A.w > 0. && k > 2.) { float x = (p.x + cam.x * (.25 + k * k * .11)) * (34. - k * 4.), tall = 0.; for (int m = 0; m < 2; m++) { float u = x * (m == 0 ? 1. : 1.37) + float(m) * .5, id = floor(u); vec4 r = tex(vec2(id * .0137 + k * .3, .33 + .2 * float(m))); float f = abs(fract(u) - .3 - .4 * r.r); tall = max(tall, (.35 + .95 * r.a * r.a) * max(0., 1. - f * 2.5)); } h += A.w * .085 * tall * (.5 + .2 * k); }
            float d = h - p.y; if (d > -.006) {
              float x = p.x + cam.x * (.25 + k * k * .11), side = clamp((sun.x - p.x) * 2.5, -1., 1.), slope = (broad(x * (1. + far * .6) + .12, k) - broad(x * (1. + far * .6) - .12, k)) * 4.; vec2 g = vec2(x * .5 + (bare - p.y) * .35 * clamp(slope * 3., -1., 1.), p.y * .34 + k * .3), o = vec2(.02 * side, .02); float n = tex(g * .5).b * .65 + tex(g * 1.3 + .3).b * .35, n2 = tex((g + o) * .5).b * .65 + tex((g + o) * 1.3 + .3).b * .35;
              float face = clamp(.5 - slope * side * .5 + (n - n2) * 1.7, 0., 1.);
              // Its ridge runs down from the top, wandering, with the light on one side of it.
              if (k == 2. && B.y > .001) { float q = p.x - B.x, down = hz + B.y - p.y, on = smoothstep(1.1, .7, abs(q) / B.z), turn = q + (tex(vec2(down * .24, .37)).r - .5) * .9 * down + (tex(vec2(down * .9, .71)).g - .5) * .22 * down; float gully = tex(vec2(q * .55 + down * .3 * sign(turn), down * .13 + .4)).b; float lit = smoothstep(-.05, .05, turn * (sun.x > B.x ? 1. : -1.)); face = mix(face, clamp(lit * .8 + .06 + (gully - .5) * .8 + (n - n2) * 1.4, 0., 1.), on); }
              vec3 m = mix(shade, mix(mid, glow, .55), face * (.46 + .24 * far) * (.35 + .65 * clamp(sun.w, 0., 1.)));
              float snow = A.z * smoothstep(.36, .0, bare - p.y + (n - .5) * .34) * (1. - k * .22); m = mix(m, mix(mix(top, haze, .5), vec3(1., .97, .92), .3 + .7 * face), clamp(snow, 0., 1.));
              float mist = 1. - (1. - .74 * far * far) * (1. - .8 * smoothstep(.0, .55 + .3 * far + (k == 2. ? B.y * .75 : 0.), bare - p.y + (tex(vec2(x * .16 - t * .004, p.y * .3 + k * .2)).r - .5) * .3) * A.y); m = mix(m, mix(haze, low, .35) + glow * .22 * exp(-disc(p) * 1.8), clamp(mist, 0., 1.)); m += glow * .3 * exp(-disc(p) * 2.6) * smoothstep(.03, 0., d) * sun.w;
              float a = smoothstep(-.0045, .0035, d); c = mix(c, m, a); hid.r = max(hid.r, a); if (i > 1) hid.g = max(hid.g, a); if (i > 3) hid.b = max(hid.b, a);
            }
            if (i == 1) c = mix(c, mix(l, haze, .1), w.g); if (i == 3) c = mix(c, l, w.b);
          }
          vec4 q = lamp(p); return c * (1. - q.a) + q.rgb;
        }
        void main() {
          vec2 p = v * E; vec3 c; float y = hz - p.y;
          if (water > .5 && y > 0.) {
            float z = 1. / (y + .035), x = (p.x + cam.x * .6) * z; vec2 n = (tex(vec2(x * .05, z * .085 + t * .006)).rg + tex(vec2(x * .13 + t * .004, z * .21 - t * .008)).gr - 1.); float chop = .05 + y * .16, ring = 0.; vec2 o = n * chop * vec2(.55, 1.2) * (water - .5);
            for (int i = 0; i < 8; i++) { vec4 r = drop[i]; if (r.w > 0.) { vec2 d = (p - r.xy) * vec2(1., 2.6); float a = length(d), f = r.z * .55, k = exp(-pow((a - f) * 11., 2.)) * r.w + .5 * exp(-pow((a - f * .6) * 14., 2.)) * r.w; o += normalize(d + .0001) * sin((a - f) * 52.) * k * .05; ring += k * (.5 + .5 * sin((a - f) * 52.)); } }
            vec2 q = vec2(p.x + o.x, hz + y * .96 + abs(o.y) * .9 + .002); c = view(q); float deep = smoothstep(0., 1.3, y); c = mix(c, mix(shade, top, .42), .12 + .34 * deep); c += glow * sun.w * smoothstep(.12, .5, n.y + n.x * .4) * exp(-abs(p.x - sun.x) * (2.6 - y)) * .75; c += glow * ring * .14; c += haze * .3 * exp(-y * 26.); hid = vec3(1.);
          } else c = view(p);
          gl_FragColor = vec4(finish(beams(p, c)), 1.);
        }`,
      // Above the weather. A: how high they reach, how soft, speed, unused.
      heights: `
        float puff(vec2 p, float k) { float s = .34 - k * .034, x = p.x * s + cam.x * (.03 + .035 * k) + k * .37 + t * .0016 * (1. + k) * A.z; vec2 q = vec2(x, p.y * s * 1.25 + k * .21 - cam.y * .02 * k); float n = tex(q * .7).r * .5 + tex(q * 1.3 + .2).b * .42 + tex(q * 3.4 + .1).b * .16; return hz + .3 * A.x - k * .2 + cam.y * (.05 + .06 * k) - p.y + (n - .62) * (1.15 + .1 * k) * A.x; }
        void main() {
          vec2 p = v * E; vec3 c = clouds(p, air(p) + light(p)); vec4 w = word(p); vec3 l = lettering(p); c = mix(c, l, w.r); vec2 to = normalize(sun.xy - p + .001) * .05;
          for (int i = 0; i < 6; i++) {
            float k = float(i), d = puff(p, k), far = 1. - k / 5.5; if (d > -.02) {
              float e = puff(p + to, k), e2 = puff(p + to * 2.6, k), lit = clamp(.46 + (d - e) * 2.3 + (d - e2) * .9, 0., 1.), a = smoothstep(-.015, .07 + .1 * A.y, d); vec3 m = mix(mix(shade, mix(mid, haze, .5), .5 + .3 * far), mix(vec3(1., .98, .95), glow, .45 + .25 * far), lit * (.45 + .55 * clamp(sun.w, 0., 1.)));
              m += glow * sun.w * (.55 * exp(-disc(p) * 2.1) * smoothstep(.3, 0., d) + .16 * exp(-disc(p) * .9)); m = mix(m, mix(haze, low, .5), far * .42 + .22 * smoothstep(.2, .9, d)); c = mix(c, m, a); hid.r = max(hid.r, a); if (i > 1) hid.g = max(hid.g, a); if (i > 3) hid.b = max(hid.b, a);
            }
            if (i == 1) c = mix(c, mix(l, haze, .08), w.g); if (i == 3) c = mix(c, l, w.b);
          }
          vec4 q = lamp(p); c = c * (1. - q.a) + q.rgb; gl_FragColor = vec4(finish(beams(p, c)), 1.);
        }`,
      // Long grass with the light behind it. A: how tall, wind, flowers, unused.
      meadow: `
        vec4 blades(vec2 p, float k) {
          float near = k / 7., s = mix(46., 9., near), x = (p.x + cam.x * (.2 + near)) * s + k * 17.3, span = E.y + hz, base = hz - .1 - (near * near * .82 + near * .1) * span + .06 * sin(p.x * (2.2 - near) + k * 2.1), a = 0., tip = 0., hue = 0.;
          float gust = tex(vec2(p.x * .1 - t * .05 * A.y + k * .13, .3)).r - .35; 
          for (int j = -2; j < 3; j++) {
            float id = floor(x) + float(j); vec4 r = tex(vec2(id * .01171 + .003, k * .137 + .21)); vec4 r2 = tex(vec2(id * .0273 + .01, k * .091 + .57)); float h = A.x * (.1 + .3 * near * max(1., span * .85)) * (.45 + 1.1 * r.a), y = (p.y - base) / h; if (y > 1.5 || y < -1.) continue; float u = clamp(y, 0., 1.);
            float bend = ((r2.a - .5) * 1.1 + gust * 2.6 * A.y + sin(t * 2.1 + id * 1.3) * .1) * u * u * h * s * .6, d = abs(x - id - .5 - (r.r - .5) - bend), wide = (.3 + .16 * r2.r) * (1. - u * u * .96); float m = smoothstep(wide, wide * .45, d) * step(y, 1.); if (m > a) { a = m; tip = u; hue = r2.a; }
            if (A.z > 0. && r.a > .62) { vec2 f = vec2(x - id - .5 - (r.r - .5) - ((r2.a - .5) * 1.1 + gust * 2.6 * A.y) * h * s * .6, (p.y - base - h * .98) * s); float q = length(f * vec2(1., 1.25)), g = smoothstep(.62, .4, q) * A.z; if (g > 0.) { a = max(a, g); tip = 2. + r2.r * step(.24, q) + step(q, .24) * -.4; hue = r2.a; } }
          }
          return vec4(a, tip, hue, near);
        }
        void main() {
          vec2 p = v * E; vec3 c = clouds(p, air(p) + light(p)); vec4 w = word(p); vec3 l = lettering(p); c = mix(c, l, w.r); float d = hz + .1 + (tex(vec2(p.x * .07 + cam.x * .02, .4)).r - .5) * .42 - p.y; c = mix(c, mix(mix(shade, mid, .5), haze, .55 + .3 * smoothstep(0., .3, d)), smoothstep(-.004, .004, d)); hid.r = smoothstep(-.004, .004, d);
          c = mix(c, mix(l, haze, .06), w.g); float f = hz - .02 - p.y; vec3 green = mix(vec3(.23, .33, .16), glow * vec3(.86, .8, .42), .34 + .25 * sun.w); if (f > 0.) c = mix(c, mix(haze, green * .8, clamp(f * 3.2, 0., 1.)), smoothstep(0., .02, f));
          for (int i = 0; i < 8; i++) {
            float k = float(i); vec4 b = blades(p, k); if (b.x > 0.) { float u = min(b.y, 1.); vec3 g = mix(green * mix(.62, .2, b.w), mix(green, glow, .5) * mix(1., .82, b.w), u * u * (.5 + .5 * exp(-disc(p) * .7))) * (.8 + .4 * b.z); if (b.y > 1.5) g = b.y < 1.8 ? vec3(.98, .78, .25) : mix(vec3(1., .97, .9), b.z > .5 ? vec3(.93, .45, .42) : vec3(.98, .9, .62), .75); c = mix(c, mix(g, haze, .45 * (1. - b.w) * (1. - b.w)), b.x); hid.rg = max(hid.rg, vec2(b.x)); if (i > 4) hid.b = max(hid.b, b.x); }
            if (i == 4) c = mix(c, l, w.b);
          }
          vec4 q = lamp(p); c = c * (1. - q.a) + q.rgb; gl_FragColor = vec4(finish(beams(p, c)), 1.);
        }`,
      // Coming up from under the sea. A.x: how near the surface.
      deep: `
        void main() {
          vec2 p = v * E; float up = (p.y / E.y * .5 + .5), near = A.x, s = E.y + .9 - near * 1.25; vec3 c = mix(vec3(.01, .07, .16), vec3(.04, .36, .5), smoothstep(0., 1.1, up * .7 + near * .5)); vec2 o = vec2(.1 + sin(t * .3) * .1, s + .9), d = p - o; float a = d.x / max(.2, -d.y), r = tex(vec2(a * .32 + t * .006, .2 + t * .003)).r * .6 + tex(vec2(a * 1.1 - t * .01, .7)).g * .4;
          float ray = smoothstep(.46, .74, r) * exp(-(s - p.y) * .55); c += vec3(.55, .86, .8) * ray * (.35 + .75 * near);
          float y = s - p.y; vec2 q = vec2(p.x, 1.) / (abs(y) + .16) * .1; float n = abs(tex(q + t * .008).r - tex(q * 1.6 - t * .011).g), web = pow(clamp(1. - n * 4.4, 0., 1.), 5.); c = mix(c, vec3(.5, .85, .86) + web * vec3(1., .95, .75), clamp(exp(-max(y, 0.) * 2.4) * (.55 + .45 * near), 0., 1.)); c += vec3(1., .93, .74) * exp(-length(d + vec2(0., .55)) * (2.4 - near)) * (.6 + near);
          vec2 k = p + vec2(tex(p * .16 + t * .012).r - .5, tex(p * .16 - t * .01).g - .5) * .07 * (1. - near * .4); vec4 w = word(k); c = mix(c, vec3(.86, .97, .93), w.r * .3); c = mix(c, vec3(1., .985, .92), w.g); float shine = 0.; for (int i = 1; i < 9; i++) shine += word(k + vec2(0., float(i) * .035)).g; c += vec3(.2, .5, .5) * shine * .05 * (1. - w.g);
          vec4 g = lamp(p); c = c * (1. - g.a) + g.rgb; gl_FragColor = vec4(finish(c), 1.);
        }`,
      // Straight down at a pond with the sky in it. A.w: how clear it is of weed.
      pond: `
        void main() {
          vec2 p = v * E, n = (tex(p * .11 + t * .006).rg + tex(p * .27 - t * .008).gr - 1.) * .05; float ring = 0.; for (int i = 0; i < 8; i++) { vec4 r = drop[i]; if (r.w > 0.) { vec2 d = p - r.xy; float a = length(d), f = r.z * .8; for (int j = 0; j < 3; j++) { float g = f - float(j) * .13; if (g > 0.) { float k = exp(-pow((a - g) * 15., 2.)) * r.w / (1. + float(j) * .7); n += d / (a + .02) * k * .11 * sin((a - g) * 30. + 1.); ring += k; } } } }
          vec2 q = p * .62 + n * 2.2; vec3 c = clouds(q + vec2(0., 1.15), air(q + vec2(0., .5)) + light(q)); float leaf = smoothstep(.62, .8, tex(q * .22 + .11).b * .55 + tex(q * .8).b * .2 + .42 * smoothstep(.45, 1.15, length(p / E))) * (1. - .8 * A.w); c = mix(c, mix(shade, vec3(.12, .2, .14), .5), leaf * .82); c = mix(c, vec3(.05, .17, .2), .2);
          c += glow * (ring * .16 + smoothstep(.03, .085, n.x + n.y) * .5); vec4 w = word(p + n * .32), z = word(p + n * .5 + vec2(-.018, .03)); c *= .84 - .3 * z.g; c = mix(c, ink, w.g); vec4 g = lamp(p); c = c * (1. - g.a) + g.rgb; gl_FragColor = vec4(finish(c), 1.);
        }`,
      // The sea from above, coming in over a beach, with the words in its foam. A: how far in it has come, how rough, unused, unused.
      shore: `
        float lace(vec2 p) { return 1. - (tex(p).b * .62 + tex(p * 2.3 + .3).b * .38); }
        void main() {
          vec2 p = v * E, q = p + cam.xy, swell = (tex(q * .06 + t * .006).rg - .5) * .16 * A.y; vec4 w4 = word(p + swell * .32), w5 = word(p + swell * .32 + vec2(-.014, .026)); float w = max(w4.r, max(w4.g, w4.b)), sh = max(w5.r, max(w5.g, w5.b));
          float d = p.y - hz - p.x * .2 - (tex(q * .07 + .1).r - .5) * .75 - (tex(q * .31).g - .5) * .16 + A.x, day = clamp(dot(low, vec3(.36)) + .12, .22, 1.08), deep = smoothstep(0., 1.9, d + (tex(q * .12 + .5).g - .5) * .9);
          vec3 sea = mix(vec3(.36, .80, .74), mix(vec3(.02, .31, .47), top, .3), deep) * day, sand = mix(vec3(.90, .77, .58), low, .22) * day; sand *= .93 + .1 * tex(q * 1.9).a + .07 * (tex(q * .4).r - .5); float wet = smoothstep(-.62, -.04, d + (tex(q * .5).r - .5) * .14); sand = mix(sand, mix(sand * .62, mid, .22), wet);
          vec2 k = q * .32 + swell; float n = abs(tex(k + t * .008).r - tex(k * 1.6 - t * .011).g), web = pow(clamp(1. - n * 4.6, 0., 1.), 6.); sea += glow * web * .34 * (1. - deep * .6) * day; float dark = smoothstep(.62, .8, tex(q * .17 + .7).b); sea = mix(sea, sea * vec3(.6, .72, .74), dark * .5 * (1. - deep));
          float f = 0.; for (int i = 0; i < 3; i++) { float j = float(i), at = d - .06 - j * .62 - .12 * sin(t * .4 + j * 2.) - (tex(q * .16 + j * .3 + t * .004).r - .5) * .5, lead = smoothstep(-.012, .02, at), tail = exp(-max(at, 0.) * (3.6 + j)); f = max(f, lead * tail * (1. - j * .2)); }
          float net = lace(q * .42 + swell), foam = smoothstep(1. - f * 1.05, 1.22 - f * .85, net * .62 + .4 * f + .08); vec3 c = mix(sand, sea, smoothstep(-.012, .03, d)); c = mix(c, vec3(1., .99, .96) * (day * .9 + .12), foam * smoothstep(-.02, .01, d));
          vec3 white = mix(vec3(1.), glow, .16) * (day * .82 + .24); c *= 1. - .42 * sh * (1. - w); float body = smoothstep(.3, .62, w * (.72 + .5 * lace(q * .7 + swell))); c = mix(c, white, max(body, w * .86)); float rim = max(0., max(word(p + swell * .32 + vec2(.03, 0.)).g, word(p + swell * .32 - vec2(.03, 0.)).g) - w); c = mix(c, white, rim * smoothstep(.5, .72, lace(q * .9 + t * .01)) * .7);
          float cloud = smoothstep(.52, .75, tex(q * .055 + vec2(t * .008, 0.)).r); c *= 1. - .2 * cloud * cover; c += glow * smoothstep(.3, .5, swell.x * 6. + tex(q * .8 + t * .02).g * .4) * .1 * smoothstep(0., .2, d) * (1. - w);
          vec4 g = lamp(p); c = c * (1. - g.a) + g.rgb; gl_FragColor = vec4(finish(c), 1.);
        }`,
      // The edge of the world. A.x: how high up we are.
      orbit: `
        void main() {
          vec2 p = v * E; float R = 4.6, y = -E.y * .36 - R; vec2 o = vec2(.0, y); float d = length(p - o) - R; vec3 c = air(p + vec2(0., 1.4)) * .55; c = mix(vec3(.004, .008, .03), c, .75); vec4 w = word(p); float near = exp(-disc(p) * .75); c = mix(c, lettering(p), w.r);
          c += (vec3(.16, .42, .95) * exp(-max(d, 0.) * 5.) * .9 + vec3(.65, .85, 1.) * exp(-max(d, 0.) * 26.) + glow * exp(-max(d, 0.) * 12.) * near * 1.6 * sun.w) * step(0., d);
          if (d < 0.) { vec2 s = (p - o) / R; float z = sqrt(max(0., 1. - dot(s, s))); vec2 q = vec2(atan(s.x, s.y) * 2.2 + t * .004, z * 2.4); float a = tex(q * .31).r, b = tex(q * 1.1).g, cl = smoothstep(.5, .74, a * .65 + b * .4); vec3 g = mix(vec3(.02, .07, .2), vec3(.05, .16, .16), smoothstep(.52, .6, tex(q * .13 + .4).r)); g = mix(g, vec3(.62, .72, .86), cl * .8); float dayl = clamp(.1 + near * 1.3 * sun.w, 0., 1.); c = g * dayl + vec3(.12, .32, .7) * exp(d * 7.) * (.4 + near) + glow * exp(d * 16.) * near * sun.w; vec2 u = q * 60.; c += vec3(1., .72, .36) * step(.965, tex(floor(u) / 512.).a) * smoothstep(.55, .7, tex(q * .4).g) * (1. - dayl) * .8; }
          c += light(p) * smoothstep(-.03, .05, d); c = mix(c, lettering(p), w.g); vec4 g = lamp(p); c = c * (1. - g.a) + g.rgb; gl_FragColor = vec4(finish(beams(p, c)), 1.);
        }`,
    };

    let G = null, broken = false, baked = null;
    // Mottled noise that joins up at the edges, baked once: two kinds of cloud, folds, and speckle.
    function noise() {
      const n = 512, c = new Uint8Array(n * n * 4), roll = dice(77), grid = (k) => { const v = Float32Array.from({ length: k * k }, () => roll()); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * a * (a * (a * 6 - 15) + 10), w = b * b * b * (b * (b * 6 - 15) + 10), i1 = (i + 1) % k, j1 = ((j + 1) % k) * k, j0 = j * k; return (v[j0 + i] * (1 - u) + v[j0 + i1] * u) * (1 - w) + (v[j1 + i] * (1 - u) + v[j1 + i1] * u) * w; }; };
      [[0, 6], [1, 9]].forEach(([ch, base]) => { const o = [0, 1, 2, 3, 4, 5].map((i) => [grid(base * 2 ** i), (base * 2 ** i) / n, 0.53 ** i]), sum = o.reduce((a, q) => a + q[2], 0); for (let y = 0, i = ch; y < n; y++) for (let x = 0; x < n; x++, i += 4) { let s = 0; for (const [f, k, a] of o) s += f(x * k, y * k) * a; c[i] = 255 * clamp((s / sum - 0.5) * 1.9 + 0.5); } });
      for (let i = 0; i < n * n; i++) { c[i * 4 + 3] = 255 * roll(); }
      const sum = new Float32Array(n * n); for (const [k, a] of [[7, 0.6], [15, 0.27], [31, 0.13]]) { const px = Float32Array.from({ length: k * k * 2 }, () => roll()), q = n / k; for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const u = x / q, w = y / q, cx = Math.floor(u), cy = Math.floor(w); let best = 9; for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) { const m = (((cy + b + k) % k) * k + ((cx + e + k) % k)) * 2, dx = cx + e + px[m] - u, dy = cy + b + px[m + 1] - w, d = dx * dx + dy * dy; if (d < best) best = d; } sum[i] += a * Math.max(0, 1 - best); } }
      for (let i = 0; i < n * n; i++) c[i * 4 + 2] = 255 * clamp((sum[i] - 0.3) / 0.7);
      return c;
    }
    function machine() {
      if (G || broken) return G;
      try {
        const c = canvas(16, 16), l = c.getContext("webgl", { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: false }); if (!l) { broken = true; return null; }
        const b = l.createBuffer(); l.bindBuffer(l.ARRAY_BUFFER, b); l.bufferData(l.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), l.STATIC_DRAW);
        const tex = (unit, wrap) => { const t = l.createTexture(); l.activeTexture(l.TEXTURE0 + unit); l.bindTexture(l.TEXTURE_2D, t); l.texParameteri(l.TEXTURE_2D, l.TEXTURE_WRAP_S, wrap); l.texParameteri(l.TEXTURE_2D, l.TEXTURE_WRAP_T, wrap); l.texParameteri(l.TEXTURE_2D, l.TEXTURE_MAG_FILTER, l.LINEAR); l.texParameteri(l.TEXTURE_2D, l.TEXTURE_MIN_FILTER, l.LINEAR); return t; };
        tex(0, l.REPEAT); l.texImage2D(l.TEXTURE_2D, 0, l.RGBA, 512, 512, 0, l.RGBA, l.UNSIGNED_BYTE, (baked ||= noise())); tex(1, l.CLAMP_TO_EDGE); tex(2, l.CLAMP_TO_EDGE);
        c.addEventListener("webglcontextlost", () => { if (G && G.l === l) G = null; }); G = { c, l, lens: {}, cold: [], warmed: performance.now(), ready: l.getExtension("KHR_parallel_shader_compile") };
      } catch { broken = true; }
      return G;
    }
    // Building a lens takes a phone a moment, so all that a style uses start at once, and nobody waits for one until it's needed.
    const need = (names) => { for (const k of names) if (!G.lens[k]) { G.lens[k] = grind(G.l, k); G.cold.push(k); } };
    function grind(l, name) {
      const pr = l.createProgram(), parts = [[l.VERTEX_SHADER, "attribute vec2 a; varying vec2 v; void main() { v = a; gl_Position = vec4(a, 0., 1.); }"], [l.FRAGMENT_SHADER, HEAD + LENS[name]]].map(([kind, src]) => { const x = l.createShader(kind); l.shaderSource(x, src); l.compileShader(x); l.attachShader(pr, x); return x; });
      l.bindAttribLocation(pr, 0, "a"); l.linkProgram(pr); return { pr, parts, at: null };
    }
    function lensOf(name) {
      const { l, lens } = G, p = lens[name]; if (p.at) return p;
      if (!l.getProgramParameter(p.pr, l.LINK_STATUS)) { if (!l.isContextLost()) { broken = true; console.warn(name, ...p.parts.map((x) => l.getShaderInfoLog(x))); } G = null; return null; }
      p.at = {}; for (const k of ["E", "t", "hz", "night", "cover", "water", "hit", "top", "mid", "low", "glow", "haze", "shade", "ink", "sun", "cam", "A", "B", "N", "T", "L", "drop"]) p.at[k] = l.getUniformLocation(p.pr, k);
      return p;
    }

    // How many points the picture has along its short side. A slow device gets fewer after a second of trying, and one that
    // never misses a frame is offered more, once per size: if that turns out to be too much, it goes back and stays there.
    let fine = 430, roof = 760, slow = 0, easy = 0, last = 0;
    function pace() {
      const now = performance.now(), d = now - last; last = now; if (d > 250 || (screen.film && screen.film.sharp)) return;
      slow = d > 30 ? slow + 1 : Math.max(0, slow - 0.5); easy = d > 21 ? Math.max(0, easy - 12) : easy + 1;
      if (slow > 22 && fine > 220) { roof = fine = Math.round(fine * 0.82); slow = easy = 0; }
      else if (easy > 240 && fine * 1.2 < roof) { fine = Math.round(fine * 1.2); easy = slow = 0; }
    }
    function setUp(env) {
      const film = screen.film, sharp = film && film.sharp ? 720 : fine; // a clip can take as long as it likes
      if (env.fine !== sharp) { const high = Math.max(env.H, screen.h), k = Math.min(film ? 2 : 1, sharp / Math.min(env.W, high)), w = Math.max(2, Math.round(env.W * k)), h = Math.max(2, Math.round(high * k)), s = Math.min(w, h) / 2; env.fine = sharp; env.low = { w, h, high, s, ex: w / 2 / s, ey: h / 2 / s, tall: w < h * 0.95, foot: 1 - env.H / high }; }
      return env.low;
    }
    // Two sheets of tracing paper over the lens: one for writing (red is furthest off, then green, then blue), one for lights.
    let ink = null, lit = null, soft = null;
    const sheet = (old, w, h) => { old ||= canvas(1, 1); if (old.width !== w || old.height !== h) { old.width = w; old.height = h; } const c = old.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, w, h); return old; };
    const flat = (e, c) => c.setTransform(e.s, 0, 0, e.s, e.w / 2, e.h / 2); // from here on: 0,0 is the middle, the short side runs from -1 to 1, and down is positive
    function look(g, env, t, name, { hour, sun = [0, 0, 0.1, 1], hz = 0, cam = [0, 0, 0, 0], night = 0, cover = 0.5, water = 0, A = [1, 1, 0, 0], B = [0, 0, 1, 0], drops = [], hit = 0, zoom = 1, write, lights, bloom = 0.3 }) {
      const e = env.low; pace(); if (!machine()) return plain(g, env, hour, write);
      need((env.mood && env.mood.lenses) || [name]); need([name]); const p = lensOf(name), { l, c } = G || {}; if (!p) return plain(g, env, hour, write);
      if (c.width !== e.w || c.height !== e.h) { c.width = e.w; c.height = e.h; }
      ink = sheet(ink, e.w, e.h); lit = sheet(lit, lights ? e.w : 2, lights ? e.h : 2);
      if (write) { const q = ink.getContext("2d"); q.fillStyle = "#000"; q.fillRect(0, 0, e.w, e.h); q.globalCompositeOperation = "lighter"; flat(e, q); write(q, e); } if (lights) { const q = lit.getContext("2d"); flat(e, q); lights(q, e); }
      // The first use of a lens costs the most, so each one gets a go on a single point early on, a few frames apart, not at a cut.
      if (G.cold.length && performance.now() - G.warmed > 180) { const k = G.cold[0], q = G.lens[k]; if (!G.ready || l.getProgramParameter(q.pr, G.ready.COMPLETION_STATUS_KHR)) { G.cold.shift(); G.warmed = performance.now(); if (k !== name && lensOf(k)) { l.viewport(0, 0, 1, 1); l.useProgram(q.pr); l.enableVertexAttribArray(0); l.vertexAttribPointer(0, 2, l.FLOAT, false, 0, 0); l.drawArrays(l.TRIANGLES, 0, 3); } if (!G) return plain(g, env, hour, write); } }
      l.viewport(0, 0, e.w, e.h); l.useProgram(p.pr); l.enableVertexAttribArray(0); l.vertexAttribPointer(0, 2, l.FLOAT, false, 0, 0); l.pixelStorei(l.UNPACK_FLIP_Y_WEBGL, true); l.pixelStorei(l.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      l.activeTexture(l.TEXTURE1); l.texImage2D(l.TEXTURE_2D, 0, l.RGBA, l.RGBA, l.UNSIGNED_BYTE, ink); l.activeTexture(l.TEXTURE2); l.texImage2D(l.TEXTURE_2D, 0, l.RGBA, l.RGBA, l.UNSIGNED_BYTE, lit);
      const { at } = p; l.uniform1i(at.N, 0); l.uniform1i(at.T, 1); l.uniform1i(at.L, 2); l.uniform2f(at.E, e.ex * zoom, e.ey * zoom); for (const [k, v] of Object.entries({ t, hz, night, cover, water, hit })) l.uniform1f(at[k], v); ["top", "mid", "low", "glow", "haze", "shade", "ink"].forEach((k, i) => l.uniform3f(at[k], ...hour[i]));
      for (const [k, v] of Object.entries({ sun, cam, A, B })) l.uniform4f(at[k], ...v, ...Array(4 - v.length).fill(0)); if (at.drop) { const d = new Float32Array(32); drops.slice(-8).forEach((q, i) => d.set(q, i * 4)); l.uniform4fv(at.drop, d); }
      l.drawArrays(l.TRIANGLES, 0, 3);
      g.save(); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "medium"; g.drawImage(c, 0, 0, env.W, e.high);
      // An old camera pointed at the sun: whatever is bright spills over.
      if (bloom) { const w = Math.ceil(e.w / 9), h = Math.ceil(e.h / 9); soft = sheet(soft, w, h); const q = soft.getContext("2d"); q.drawImage(c, 0, 0, w, h); q.globalCompositeOperation = "multiply"; q.drawImage(c, 0, 0, w, h); q.drawImage(c, 0, 0, w, h); g.globalCompositeOperation = "screen"; g.globalAlpha = bloom; g.drawImage(soft, 0, 0, env.W, e.high); }
      g.restore();
    }
    // No graphics card to speak of: a plain sky, and the words.
    function plain(g, env, hour, write) {
      const e = env.low, css = (c) => `rgb(${c.map((v) => Math.round(v * 255))})`; ink = sheet(ink, e.w, e.h); const q = ink.getContext("2d"); if (write) { flat(e, q); write(q, e, true); }
      g.save(); const f = g.createLinearGradient(0, 0, 0, e.high); f.addColorStop(0, css(hour[0])); f.addColorStop(0.55, css(hour[1])); f.addColorStop(1, css(hour[2])); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = f; g.fillRect(0, 0, env.W, e.high); g.drawImage(ink, 0, 0, env.W, e.high); g.restore();
    }

    /* ---------- Handwriting ---------- */

    const HAND = '"covered-by-your-grace", "Comic Sans MS", cursive', PEN = '"reenie-beanie", "covered-by-your-grace", cursive', widths = new Map(); let nib = null;
    const wide = (s, face = HAND) => { const k = face[1] + s; let w = widths.get(k); if (w === undefined) { nib ||= canvas(1, 1).getContext("2d"); nib.font = `100px ${face}`; w = nib.measureText(s).width / 100; if (widths.size > 800) widths.clear(); widths.set(k, w); } return w; };
    const FAR = "#f00", MIDDLE = "#0f0", NEAR = "#00f";
    // One word, being written: `u` seconds since it was sung. `run` is how long the pen takes.
    function pen(c, s, x, y, size, u, { depth = MIDDLE, turn = 0, face = HAND, run = 0.16, alpha = 1, fat = 0.02, pop = 0.3, plain } = {}) {
      if (u < 0 || alpha <= 0.01) return; const w = wide(s, face) * size, k = 1 + pop * (1 - land(u / 0.12)) - 0.05 * pop * Math.exp(-u * 8) * Math.sin(u * 28), done = clamp((u + 0.03) / run);
      c.save(); c.translate(x, y); c.rotate(turn); c.scale(k, k); if (done < 1) { c.beginPath(); c.rect(-w / 2 - size * 0.1, -size, w * done + size * 0.1, size * 2); c.clip(); }
      c.globalAlpha = alpha; c.fillStyle = c.strokeStyle = plain ? "#fff" : depth; c.font = `${size}px ${face}`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = c.lineCap = "round"; c.lineWidth = size * fat; if (fat) c.strokeText(s, 0, 0); c.fillText(s, 0, 0); c.restore();
    }
    function rowsOf(words, n) { const len = words.map((w) => spell(w).length + 1), total = len.reduce((a, b) => a + b, 0), rows = [[]]; let run = 0; words.forEach((w, i) => { if (rows[rows.length - 1].length && rows.length < n && run + len[i] / 2 > (total * rows.length) / n) rows.push([]); rows[rows.length - 1].push(w); run += len[i]; }); return rows; }
    // Rows set to about the same width, centred on 0,0.
    function block(rows, width, { most = 1, high = 9, face = HAND, lead = 0.86, space = 0.24 } = {}) {
      const sizes = rows.map((r) => Math.min(most, width / r.reduce((a, w) => a + wide(spell(w), face) + space, -space))), total = sizes.reduce((a, b) => a + b * lead, 0), k = Math.min(1, high / total), out = []; let y = (-total * k) / 2;
      rows.forEach((r, i) => { const s = sizes[i] * k, full = r.reduce((a, w) => a + wide(spell(w), face) + space, -space) * s; let x = -full / 2; y += (s * lead) / 2; for (const w of r) { const ww = wide(spell(w), face) * s; out.push({ w, s: spell(w), x: x + ww / 2, y, size: s, row: i, ww }); x += ww + space * s; } y += (s * lead) / 2; });
      return out;
    }
    const knock = (words, t) => Math.max(0, ...words.map((w) => (t > w.start - 0.03 ? Math.exp(-Math.max(0, t - w.start) * 6) : 0)));
    const EARLY = 0.05;
    const glow = (c, x, y, r, colour, a) => { const f = c.createRadialGradient(x, y, 0, x, y, r), [q, w, e] = rgb(colour).map((v) => Math.round(v * 255)); f.addColorStop(0, `rgba(${q},${w},${e},${a})`); f.addColorStop(0.35, `rgba(${q},${w},${e},${a * 0.4})`); f.addColorStop(1, `rgba(${q},${w},${e},0)`); c.fillStyle = f; c.fillRect(x - r, y - r, r * 2, r * 2); };

    /* ---------- Views ---------- */

    const at0 = (words) => (words.length ? words[0].start : 0), end0 = (words) => (words.length ? words[words.length - 1].start : 0);
    // Everything a view needs to know about the moment, then the view itself. Each cut opens a touch too bright, like an old camera.
    const view = (build) => (env, words, { shot = {}, title } = {}) => {
      const e = setUp(env), len = Math.max(0.5, (shot.until ?? end0(words) + 2) - (shot.from ?? at0(words))), make = build(e, words, { shot, title, len, env });
      return (g, t, age = t - (shot.from ?? at0(words))) => { const l = setUp(env), u = clamp(age / len), [name, o] = make(t, age, u, l), cam = o.cam || [0, 0]; look(g, env, o.time ?? t, name, { hit: knock(words, t), ...o, cam: [cam[0], cam[1] || 0, (o.open ?? 0.42) * Math.exp(-Math.max(0, age) * 5) + (o.over || 0), cam[2] || 0] }); };
    };
    // Writing that never quite holds still.
    // In a slow song a word is written for as long as its letters take.
    const slowly = (w, run = 0.16) => (w.over > run ? { run: w.over } : {});
    const hold = (c, list, t, { x = 0, y = 0, p, drift = 1, ...o } = {}) => list.forEach((q, i) => pen(c, q.s, q.x + x + 0.008 * drift * Math.sin(t * 0.9 + i * 1.7), q.y + y + 0.012 * drift * Math.sin(t * 1.15 + i * 2.3), q.size, t - q.w.start + EARLY, { turn: 0.018 * drift * Math.sin(t * 0.8 + i * 1.9), ...o, ...q.o, ...slowly(q.w, (q.o && q.o.run) || o.run), plain: p }));
    const lay = (words, e, wide, tall, o = {}) => block(rowsOf(words, e.tall ? tall : wide), e.ex * (e.tall ? 1.72 : 1.5), { most: e.tall ? 0.62 : 0.6, high: e.tall ? 2 : 1.05, ...o });
    const seconds = (words) => { const l = words.findIndex((w) => w.second); return l < 0 ? [words, []] : [words.slice(0, l), words.slice(l)]; };
    const birds = (c, t, x, y, n, size) => { c.strokeStyle = "rgba(40,30,44,0.75)"; c.lineCap = "round"; const roll = dice(n * 31 + 7); for (let i = 0; i < n; i++) { const a = roll(), b = roll(), v = 0.6 + roll() * 0.5, px = x + (a - 0.5) * n * size * 3.4 + 0.02 * Math.sin(t * v + i), py = y + (b - 0.5) * n * size * 1.5 + 0.02 * Math.sin(t * 0.7 + i * 2), s = size * (0.6 + 0.5 * roll()), beat = Math.sin(t * (6 + 3 * v) + i * 2.2) * (Math.sin(t * 0.8 + i) > -0.3 ? 1 : 0.15), up = -s * (0.18 + 0.42 * beat); c.lineWidth = s * 0.16; c.beginPath(); c.moveTo(px - s, py + up); c.quadraticCurveTo(px - s * 0.45, py + up * 1.15 - s * 0.12, px, py); c.quadraticCurveTo(px + s * 0.45, py + up * 1.15 - s * 0.12, px + s, py + up); c.stroke(); } };

    /* ---------- Things in the sky ---------- */

    // A falling star, seen for less than a second.
    const star = (c, x, y, a, u, size) => { if (u < 0 || u > 0.9) return; const d = land(u / 0.6) * size, k = 1 - ease((u - 0.25) / 0.6), hx = x + Math.cos(a) * d, hy = y + Math.sin(a) * d, tail = Math.min(d, size * 0.55), f = c.createLinearGradient(hx, hy, hx - Math.cos(a) * tail, hy - Math.sin(a) * tail); f.addColorStop(0, `rgba(255,248,226,${k})`); f.addColorStop(1, "rgba(190,210,255,0)"); c.strokeStyle = f; c.lineWidth = 0.011; c.lineCap = "round"; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx - Math.cos(a) * tail, hy - Math.sin(a) * tail); c.stroke(); glow(c, hx, hy, 0.07, "#fff6dc", 0.7 * k); };
    // A paper lantern with the flame moving inside it.
    function lantern(c, x, y, s, t, a, f) {
      const l = 0.86 + 0.09 * Math.sin(t * 7 + f) + 0.05 * Math.sin(t * 13 + f * 2); c.save(); c.translate(x, y); c.rotate(0.07 * Math.sin(t * 0.9 + f)); c.globalAlpha = a; glow(c, 0, 0, s * 3.6, "#ff9a3c", 0.34 * l);
      const body = () => { c.beginPath(); c.moveTo(-s * 0.36, s * 0.62); c.bezierCurveTo(-s * 0.56, s * 0.1, -s * 0.66, -s * 0.5, -s * 0.38, -s * 0.72); c.quadraticCurveTo(0, -s * 0.9, s * 0.38, -s * 0.72); c.bezierCurveTo(s * 0.66, -s * 0.5, s * 0.56, s * 0.1, s * 0.36, s * 0.62); c.closePath(); };
      const g = c.createRadialGradient(0, s * 0.42, s * 0.05, 0, s * 0.1, s * 1.05); g.addColorStop(0, "#fff7d8"); g.addColorStop(0.3, "#ffd27a"); g.addColorStop(0.7, "#f0853a"); g.addColorStop(1, "#9c3f2c"); body(); c.fillStyle = g; c.fill();
      if (s > 0.05) { c.strokeStyle = "rgba(120,44,28,0.35)"; c.lineWidth = s * 0.025; for (const k of [-0.32, 0, 0.32]) { c.beginPath(); c.moveTo(k * s * 1.02, s * 0.6); c.quadraticCurveTo(k * s * 1.75, -s * 0.2, k * s * 1.02, -s * 0.76); c.stroke(); } c.strokeStyle = "rgba(90,34,26,0.8)"; c.lineWidth = s * 0.05; c.beginPath(); c.ellipse(0, s * 0.62, s * 0.36, s * 0.07, 0, 0, TAU); c.stroke(); } c.restore();
    }

    return { rgb, ease, land, mix, canvas, spell, HOUR, between, LENS, look, setUp, view, FAR, MIDDLE, NEAR, HAND, PEN, wide, pen, slowly, block, rowsOf, hold, lay, seconds, knock, EARLY, glow, at0, end0, star, birds, lantern };
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
