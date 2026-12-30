// What a word does once it has landed. Some moves act out what the word means, and every song gets one
// composed for the word it's built around. Only sums in here: show.js does the drawing.
(function (root) {
  "use strict";

  const TAU = Math.PI * 2, lerp = (a, b, p) => a + (b - a) * p;
  const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x)), out = (x) => 1 - (1 - clamp(x)) ** 3;
  const inOut = (x) => ((x = clamp(x)) < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2), wait = (u, s) => Math.max(0, u - s);

  // Letter `k` of `n`, `u` seconds after contact, in a word sung for `held`; `r` is a random number of its own,
  // `off` how far it sits from the word's middle, in ems. -> [dx, dy in ems, turn, scaleX, scaleY, opacity]
  const ACTS = {
    fall(u, k, n, held, r) {
      const d = wait(u, 0.14 + k * 0.05), floor = 0.2 + 0.16 * r, hit = Math.sqrt(floor / 6), after = wait(d, hit);
      return [0, d < hit ? 6 * d * d : floor - Math.abs(Math.sin(after * 13)) * 0.13 * Math.exp(-after * 6), (r - 0.5) * 1.1 * clamp(d / hit), 1, 1, 1];
    },
    rise(u, k, n) { const p = out(wait(u, 0.06 + k * 0.05) / 0.6); return [0, -(0.12 + (0.5 * (k + 1)) / n) * p + 0.02 * Math.sin(u * 3 + k), -0.1 * p, 1, 1, 1]; },
    spin: (u, k) => [0, 0, TAU * inOut(wait(u, 0.08 + k * 0.05) / 0.55), 1, 1, 1],
    shake(u, k) { const f = 0.35 + 0.65 * Math.exp(-u); return [0.045 * f * Math.sin(u * 63 + k * 7), 0.045 * f * Math.sin(u * 71 + k * 11), 0.09 * f * Math.sin(u * 57 + k * 5), 1, 1, 1]; },
    burn(u, k) { const p = clamp(u / 0.2), f = 1 + p * (0.1 + 0.22 * Math.abs(Math.sin(u * 7 + k * 2.1)) + 0.07 * Math.sin(u * 19 + k)); return [0.02 * p * Math.sin(u * 11 + k), -(f - 1) * 0.36, 0.07 * p * Math.sin(u * 6 + k * 1.7), 1, f, 1]; },
    wave(u, k) { const p = clamp(u / 0.25); return [0, 0.17 * p * Math.sin(u * 5 - k * 0.8), 0.16 * p * Math.cos(u * 5 - k * 0.8), 1, 1, 1]; },
    fade(u, k, n, held, r) { const p = inOut(wait(u, 0.2 + 0.25 * held + k * 0.05) / 1.1); return [(r - 0.3) * 0.7 * p, -0.6 * r * p, (r - 0.5) * 0.7 * p, 1 + 0.2 * p, 1 + 0.2 * p, 1 - 0.8 * p]; },
    break(u, k, n, held, r, off) { const p = out(wait(u, 0.12) / 0.35); return [(off * 0.2 + (r - 0.5) * 0.12) * p, (((r * 7) % 1) - 0.5) * 0.62 * p + 0.05 * u * p, (r - 0.5) * 1.3 * p, 1, 1, 1]; },
    grow(u, k, n, held, r, off) { const f = 1 + 0.4 * out(u / 0.6) + 0.12 * Math.min(u, 2); return [off * (f - 1), 0, 0, f, f, 1]; },
    shrink(u, k, n, held, r, off) { const f = 1 - 0.5 * out(wait(u, 0.1) / 0.5); return [off * (f - 1), 0, 0, f, f, 1]; },
    run: (u, k) => [0.05 * Math.sin(u * 13 - k), -0.16 * Math.abs(Math.sin(u * 11 - k * 0.9)), 0.13 * clamp(u / 0.15), 1, 1, 1],
    beat(u) { const th = (u * 1.25) % 1, f = 1 + 0.15 * Math.exp(-th / 0.08) + (th > 0.24 ? 0.09 * Math.exp(-(th - 0.24) / 0.08) : 0); return [0, 0, 0, f, f, 1]; },
    flip: (u, k) => [0, 0, 0, 1, Math.cos(Math.PI * inOut(wait(u, 0.12 + k * 0.05) / 0.4)) || 0.01, 1],
    shine(u, k) { const f = 1 + 0.13 * Math.sin(u * 8 + k * 2.2); return [0, 0, 0.05 * Math.sin(u * 5 + k), f, f, 1]; },
    float: (u, k) => [0, 0.13 * Math.sin(u * 1.9 + k * 0.6) * clamp(u / 0.5), 0.1 * Math.sin(u * 1.4 + k) * clamp(u / 0.5), 1, 1, 1],
    apart: (u, k, n, held, r, off) => [off * 0.4 * out(wait(u, 0.08) / 0.8), 0, 0, 1, 1, 1],
    close: (u, k, n, held, r, off) => [off * 0.7 * (1 - out(u / 0.35)), 0, 0, 1, 1, 1],
    tick(u, k) { const n = Math.floor(u / 0.5), into = u - n * 0.5, a = (n % 2 ? -1 : 1) * 0.12, was = n ? -a : 0; return [0, 0, lerp(was, a, clamp(into / 0.05)) + a * 0.5 * Math.exp(-into / 0.07) * Math.sin(into * 60), 1, 1, 1]; },
    blow(u, k, n, held, r) { const p = clamp(u / 0.3), gust = p * (0.6 + 0.4 * Math.sin(u * 3.1 - k * 0.5)); return [(0.1 + 0.14 * (k / Math.max(1, n - 1))) * gust + 0.03 * p * Math.sin(u * 17 + k * 2), -0.09 * gust * r - 0.05 * p * Math.sin(u * 4 - k), 0.26 * gust + 0.05 * p * Math.sin(u * 13 + k), 1 + 0.12 * gust, 1 - 0.06 * gust, 1]; },
    swing(u, k) { const a = 0.36 * clamp(u / 0.15) * (0.45 + 0.55 * Math.exp(-u * 0.5)) * Math.sin(u * 4.4 - k * 0.32); return [-Math.sin(a) * 0.55, (1 - Math.cos(a)) * -0.5, a, 1, 1, 1]; },
    hide(u, k, n, held, r) { const down = inOut(wait(u, 0.2 + k * 0.05) / 0.28), peek = Math.max(0, Math.sin(wait(u, 0.9 + r * 0.9) * 2.6)) ** 4, h = 1 - 0.8 * down * (1 - 0.8 * peek); return [0, 0, 0, 1 + 0.12 * (1 - h), h, 1]; },
    cut(u, k) { const p = out(wait(u, 0.09) / 0.12), s = k % 2 ? 1 : -1; return [0.05 * p * s, s * (0.17 * p + 0.03 * p * Math.sin(u * 2.2)), 0.03 * p * s, 1, 1, 1]; },
    cold(u, k, n, held, r, off) { const p = clamp(u / 0.4), f = 0.5 + 0.5 * Math.max(0, Math.sin(u * 3)); return [off * -0.09 * p + 0.022 * p * f * Math.sin(u * 83 + k * 9), 0.018 * p * f * Math.sin(u * 91 + k * 5), 0.03 * p * f * Math.sin(u * 77 + k * 3), 1 - 0.07 * p, 1, 1]; },
    jump: (u, k) => [0, -0.42 * Math.abs(Math.sin(u * 5.5 - k * 0.3)) * Math.exp(-u * 0.6) * clamp(u / 0.1), 0, 1, 1, 1],
    // The everyday ones.
    yearn(u, k, n, held, r, off) { const s = clamp(u / 0.4) * (0.55 + 0.45 * Math.sin(u * 2.4 - 0.6)), f = 1 + 0.13 * s; return [off * -0.12 * s, -0.06 * s, off * -0.07 * s, f, f, 1]; },
    alone(u, k, n) { const p = inOut(wait(u, 0.3) / 1.3), last = k === n - 1; return n < 2 ? [0, 0, 0, 1, 1, 1] : last ? [0.24 * p, 0.12 * p + 0.05 * p * Math.sin(u * 1.7), 0.3 * p, 1, 1, 1] : [-0.05 * p, 0, 0, 1, 1, 1 - 0.3 * p]; },
    stop(u, k, n) { const lean = Math.exp(-u / 0.2) * Math.cos(u * 15) * clamp(u / 0.03); return [0.1 * out(u / 0.2) - 0.1 * lean, -0.03 * lean * (n - k), 0.42 * lean, 1 + 0.12 * lean, 1, 1]; },
    look(u) { const v = wait(u, 0.3) % 2.1, shut = Math.exp(-(((v - 0.12) / 0.055) ** 2)), side = Math.sin(Math.floor(wait(u, 0.3) / 2.1) * 2.4 + 1) > 0 ? 1 : -1; return [0.11 * side * inOut(wait(v, 0.35) / 0.2) * (1 - inOut(wait(v, 1.5) / 0.2)), 0, 0, 1 + 0.06 * shut, 1 - 0.88 * Math.min(1, shut), 1]; },
    no(u) { const f = Math.exp(-u * 0.55); return [0.2 * f * Math.sin(u * 9.5), 0, -0.05 * f * Math.sin(u * 9.5), 1 - 0.06 * f * Math.abs(Math.cos(u * 9.5)) * clamp(u / 0.1), 1, 1]; },
    yes(u) { const d = ((1 - Math.cos(u * 9)) / 2) * Math.exp(-u * 0.45); return [0, 0.17 * d, 0, 1 + 0.05 * d, 1 - 0.13 * d, 1]; },
    hit(u, k, n, held, r, off) { const v = u % 1.5, e = v < 0.72 ? Math.exp(-(v % 0.24) / 0.055) * clamp(u / 0.02) : 0, f = 1 + 0.2 * e; return [off * (f - 1), 0.05 * e, (r - 0.5) * 0.34 * e, f, f, 1]; },
    die(u, k, n, held, r) { const d = clamp(wait(u, 0.16 + k * 0.07) / 0.34) ** 2, after = wait(u, 0.5 + k * 0.07), bump = 0.1 * Math.abs(Math.sin(after * 14)) * Math.exp(-after * 7); return [0.1 * d, 0.3 * d - bump, (0.6 + 0.25 * r) * (d - bump), 1, 1, 1 - 0.25 * d]; },
    ring(u, k) { const on = u % 1.2 < 0.66 ? clamp(u / 0.04) : 0; return [0.02 * on * Math.sin(u * 61), -0.05 * on, 0.15 * on * Math.sin(u * 52 + k * 0.4), 1, 1, 1]; },
    walk(u, k) { const p = clamp(u / 0.15), a = u * 6.6 + (k % 2) * Math.PI; return [0.05 * p * Math.cos(a), -0.17 * p * Math.max(0, Math.sin(a)), 0.13 * p * Math.sin(a), 1, 1, 1]; },
    open(u, k, n, held, r, off) { const p = out(wait(u, 0.1 + Math.abs(off) * 0.05) / 0.5), shut = clamp(u / 0.1) * (1 - p); return [off * (0.1 * p - 0.35 * shut), 0, 0, 1 + 0.1 * p - 0.7 * shut, 1, 1]; },
    drunk(u, k) { const p = clamp(u / 0.6); return [0.12 * p * Math.sin(u * 1.7 + k * 0.45), 0.12 * p * Math.sin(u * 2.3 + k * 0.7), 0.25 * p * Math.sin(u * 1.35 + k * 0.5), 1 + 0.1 * p * Math.sin(u * 1.9 + k), 1 - 0.1 * p * Math.sin(u * 1.9 + k), 1]; },
    endless(u, k, n, held, r, off) { const p = 0.09 * out(u / Math.max(0.8, held)) + 0.02 * Math.min(u, 3); return [off * p, 0, 0, 1 + p * 0.7, 1 - p * 0.12, 1]; },
    heavy(u, k, n, held, r, off) { const s = out(u / 0.13) * (1 + 0.35 * Math.exp(-u / 0.12) * Math.sin(u * 24)); return [off * 0.07 * s, 0.16 * s, (r - 0.5) * 0.1 * s, 1 + 0.17 * s, 1 - 0.27 * s, 1]; },
    pull(u, k, n, held, r, off) { const s = Math.exp(-u * 0.6) * Math.sin(u * 4.2) ** 2; return [off * 0.3 * s, 0, 0, 1 + 0.32 * s, 1 - 0.14 * s, 1]; },
    slow(u, k, n, held, r) { const d = inOut(wait(u, 0.12 + k * 0.14) / 1.5); return [0, 0.17 * d * (0.7 + r), (r - 0.5) * 0.3 * d, 1, 1 + 0.2 * d, 1]; },
    talk(u, k) { const m = Math.abs(Math.sin(u * 13 + k * 2.3) * Math.sin(u * 3.7 + k)) * clamp(u / 0.1); return [0, -0.05 * m, 0, 1 - 0.05 * m, 1 + 0.3 * m, 1]; },
    // Letters that stretch keep their feet on the line: half of what they gain goes up.
    night(u, k, n, held, r) { const p = clamp((u - 0.15 - k * 0.05) / 0.2); return [0, 0.02 * p * Math.sin(u * 1.3 + k), 0, 1, 1, 1 - p * 0.42 * (0.5 + 0.5 * Math.sin(u * 2.3 + r * TAU)) ** 1.5]; },
    drive(u, k) { const p = clamp(u / 0.3); return [0.08 * p * Math.sin(u * 1.9), -0.05 * p * Math.abs(Math.sin(u * 8 - k * 0.5)), 0.035 * p * Math.sin(u * 8 - k * 0.5), 1 + 0.03 * p, 1, 1]; },
    mad(u, k, n, held, r) { const f = clamp(u / 0.1) * (0.4 + 0.6 * Math.exp(-u * 0.9)), z = 1 + 0.22 * f * (0.5 + r); return [0.04 * f * Math.sin(u * 67 + k * 5), 0.04 * f * Math.sin(u * 59 + k * 9) - (z - 1) * 0.3, (k % 2 ? 0.14 : -0.14) * f, 1 + 0.06 * f, z, 1]; },
    sing(u, k) { const step = u / 0.32 - k * 0.5, i = Math.floor(step), at = (j) => ((((j * 5) % 7) + 7) % 7) / 6 - 0.5, y = lerp(at(i), at(i + 1), out((step - i) / 0.45)); return [0, -0.34 * clamp(u / 0.2) * y, 0.1 * clamp(u / 0.2) * y, 1, 1, 1]; },
    party(u, k) { const p = clamp(u / 0.12) * (0.55 + 0.45 * Math.exp(-u * 0.5)), a = u * 6.3 + (k % 2) * (Math.PI / 2); return [0, -0.24 * p * Math.abs(Math.sin(a)), 0.2 * p * Math.sin(a + k), 1, 1 + 0.08 * p * Math.sin(a * 2), 1]; },
    // Reels on a slot machine, stopping one after another.
    cash(u, k) { const p = out(u / (0.45 + k * 0.13)), a = TAU * 2.5 * (1 - p); return [0, 0.1 * Math.sin(a) * (1 - p), 0, 1, p >= 1 || u <= 0 ? 1 : Math.max(0.1, Math.abs(Math.cos(a))), 1]; },
    smile(u, k, n) { const t = n > 1 ? (2 * k) / (n - 1) - 1 : 0, p = clamp(u / 0.35) * (1 + 0.35 * Math.exp(-u / 0.3) * Math.sin(u * 14)) * (0.92 + 0.08 * Math.sin(u * 3)); return [0, p * (0.13 - 0.36 * t * t), -0.3 * t * p, 1, 1, 1]; },
    sad(u, k, n) { const t = n > 1 ? (2 * k) / (n - 1) - 1 : 0, p = inOut(wait(u, 0.1) / 1); return [0, p * (0.02 + 0.32 * t * t) + 0.02 * p * Math.sin(u * 1.5 + k), 0.27 * t * p, 1, 1 - 0.06 * p, 1]; },
    hurt(u, k, n, held, r, off) { const e = Math.exp(-(u % 0.95) / 0.16) * clamp(u / 0.03) * Math.exp(-u * 0.12), f = 1 - 0.17 * e; return [off * (f - 1) + 0.025 * e * Math.sin(u * 70 + k * 3), 0.05 * e * (k % 2 ? 1 : -1), (r - 0.5) * 0.4 * e, f, 1 + 0.08 * e, 1]; },
    // One letter after another turns out to be the other way round.
    lie(u, k, n) { const v = (wait(u, 0.2) / 0.34 - k + n * 50) % (n + 2), p = u > 0.2 + k * 0.34 && v < 1.6 ? v / 1.6 : 0; return [0, 0, 0.06 * Math.sin(p * Math.PI), Math.cos(TAU * inOut(p)), 1, 1]; },
    change(u, k) { const a = clamp(u / 0.12) * clamp(Math.sin(u * 4.2 + (k % 2) * Math.PI) * 2.2, -1, 1), sy = 1 - 0.24 * a; return [0, (1 - sy) * 0.36, 0, 1 + 0.17 * a, sy, 1]; },
    wake(u, k, n) { const d = clamp(u / 0.08), up = out(wait(u, 0.18 + k * 0.09) / 0.45), lies = d * (1 - up) , over = Math.exp(-wait(u, 0.4 + k * 0.09) / 0.2) * Math.sin(wait(u, 0.4 + k * 0.09) * 18) * 0.12; return [0, 0.26 * lies, 1.25 * lies - over, 1, 1 + 0.05 * up * (1 + Math.sin(u * 2 + k)), 1]; },
    // Says it, and says it, and says it.
    again(u, k) { const every = 0.55, i = Math.floor(u / every), v = u - i * every, in_ = i > 0 && i < 4 ? 1 - i * 0.18 : 0, drop = v > every - 0.16 && i < 3 ? (1 - (i + 1) * 0.18) * ((v - every + 0.16) / 0.16) : 0, hit = in_ * Math.exp(-v / 0.08) * Math.cos(v * 30); return [0, -0.3 * Math.sin(drop * Math.PI * 0.5) * (1 - drop * drop) * 2, 0.05 * hit * (k % 2 ? 1 : -1), 1 + 0.16 * hit, 1 - 0.18 * hit, 1]; },
    strong(u, k, n, held, r, off) { const v = (u % 1.1) / 1.1, e = clamp(u / 0.05) * (v < 0.55 ? out(v / 0.16) : 1 - inOut((v - 0.55) / 0.4)), f = 1 + 0.14 * e; return [off * 0.06 * e, -0.05 * e, 0, f, 1 + 0.2 * e, 1]; },
    low(u, k, n, held, r, off) { const p = inOut(wait(u, 0.05 + k * 0.03) / (0.7 + 0.4 * held)), f = 1 - 0.2 * p; return [off * (f - 1), 0.19 * p + 0.03 * p * Math.sin(u * 1.6 - k * 0.5), 0, f, f, 1]; },
    sweet(u, k) { const e = clamp(u / 0.05) * (0.25 + 0.75 * Math.exp(-u * 1.1)), a = 0.19 * e * Math.sin(u * 13 - k * 0.7); return [0, a * 0.3, 0.05 * e * Math.sin(u * 9 + k), 1 + a, 1 - a, 1]; },
    magic(u, k, n, held, r) { const v = u - 0.1 - r * 0.5, gone = v > 0 && v < 0.42 ? Math.sin((v / 0.42) * Math.PI) : 0, glint = Math.max(0, Math.sin(u * 2.2 + r * TAU)) ** 6; return [0, -0.12 * gone - 0.04 * glint, 0.5 * gone * (k % 2 ? 1 : -1), 1 - 0.7 * gone + 0.12 * glint, 1 - 0.7 * gone + 0.12 * glint, 1 - 0.8 * gone]; },
    shot(u, k, n, held, r) { const v = u % 2.1, e = v < 0.84 ? Math.exp(-(v % 0.28) / 0.07) * clamp(u / 0.015) : 0; return [-0.17 * e, -0.03 * e * r, -0.13 * e - 0.02, 1 - 0.08 * e, 1 + 0.06 * e, 1]; },
    wicked(u, k) { const p = out(u / 0.5), tall = k % 2 ? 0.34 : 0.04, s = 1 + p * tall * (1 + 0.25 * Math.sin(u * 2.4 + k)); return [0, -(s - 1) * 0.36, p * (k % 2 ? 0.13 : -0.16) + 0.04 * p * Math.sin(u * 2.1 + k), 1, s, 1]; },
    pray(u, k) { const p = inOut(u / 1.3), s = 1 + 0.2 * p + 0.03 * p * Math.sin(u * 1.8); return [0, -0.08 * p - (s - 1) * 0.36 + 0.025 * p * Math.sin(u * 1.4 + k * 0.4), 0, 1, s, 1]; },
    home(u, k, n, held, r, off) { const c = clamp(u / 0.1) * (1 - out(wait(u, 0.08) / 0.5)), snug = Math.exp(-wait(u, 0.5) / 0.15) * Math.sin(wait(u, 0.5) * 24); return [off * 0.16 * c, 0, 0.16 * c * (k % 2 ? 1 : -1), 1 + 0.09 * snug, 1 - 0.09 * snug + 0.03 * Math.sin(u * 1.8), 1]; },
    world(u, k, n) { const t = (n > 1 ? (2 * k) / (n - 1) - 1 : 0) + 0.16 * Math.sin(u * 1.1), p = out(u / 0.6); return [0, p * (0.27 * t * t - 0.11), 0.26 * t * p, 1, 1, 1]; },
    live(u, k) { const v = wait(u, 0.06 + k * 0.07), d = clamp(u / 0.06), g = 1 - Math.exp(-v / 0.12) * Math.cos(v * 14), s = lerp(1, clamp(0.25 + 0.75 * g, 0.2, 1.3), d) + 0.04 * Math.sin(u * 2.2 + k * 0.5) * d; return [0, (1 - s) * 0.4, 0.05 * Math.sin(u * 1.7 + k) * d, 1, s, 1]; },
    end(u, k, n, held, r, off) { const p = inOut(wait(u, 0.15) / 1.4); return [off * -0.09 * p, 0, 0, 1 - 0.1 * p, 1 - 0.1 * p, 1 - 0.15 * p]; },
    mind(u, k) { const p = clamp(u / 0.6), a = u * 2.3 + k * 1.1; return [0.08 * p * Math.cos(a), 0.11 * p * Math.sin(a), 0.1 * p * Math.sin(a * 0.7), 1, 1, 1]; },
    // Every letter a different height, going up floor by floor.
    city(u, k, n, held, r) { const floors = 5, p = Math.ceil(clamp(wait(u, k * 0.03) / 0.5) * floors) / floors, s = 1 + (0.02 + 0.36 * ((r * 5.3 + k * 0.37) % 1)) * p; return [0, -(s - 1) * 0.36, 0, 1, s, 1]; },
    reach(u, k, n) { const v = (u - 0.08 - k * 0.09) % 2.2, b = u > 0.08 + k * 0.09 && v < 0.75 ? Math.sin((v / 0.75) * Math.PI) ** 0.8 : 0; return [0, -0.17 * b, 0.05 * b * (k % 2 ? 1 : -1), 1 - 0.07 * b, 1 + 0.42 * b, 1]; },
    // Rolled like dice, a quarter turn at a time.
    play(u, k) { const v = wait(u, 0.1 + k * 0.06) / 0.17, i = Math.min(4, Math.floor(v)), f = i < 4 ? inOut(v - i) : 0; return [0, i < 4 ? -0.16 * Math.sin((v - i) * Math.PI) : -0.03 * Math.abs(Math.sin(u * 3 + k)), (Math.PI / 2) * (i + f), 1, 1, 1]; },
    move(u, k, n) { const p = clamp(u / 0.2), a = u * 5.2 - k * 0.55; return [0.11 * p * Math.sin(a), 0.03 * p * Math.cos(a * 2), 0.13 * p * Math.cos(a), 1 + 0.06 * p * Math.sin(a * 2), 1, 1]; },
    feel(u, k, n) { const x = ((u * 1.15) % 1.7) - 0.3 - (0.9 * k) / Math.max(1, n - 1), b = clamp(u / 0.1) * Math.exp(-((x / 0.17) ** 2)); return [0, -0.1 * b, 0.05 * b, 1 + 0.17 * b, 1 + 0.24 * b, 1]; },
    recall(u, k, n, held, r) { const v = wait(u, 0.25 + r * 0.25), p = clamp(v / 0.3) * (1 - inOut((v - 0.45) / 0.9)); return [0.12 * p, -0.07 * p + 0.02 * Math.sin(u * 1.3 + k), 0.05 * p, 1 + 0.08 * p, 1 + 0.08 * p, 1 - 0.7 * p]; },
  };

  // A song's own move: one of these shapes, run through the letters in some order, over and over in time with the song.
  // `x` goes 0 to 1 and back once a round, `s` is the letter's side, `off` as above.
  const LIVELY = {
    hop: (x, s) => [0, -0.25 * x, 0.1 * s * x, 1 - 0.06 * x, 1 + 0.12 * x],
    twirl: (x) => [0, -0.05 * x, 0, Math.cos(x * Math.PI * 0.98) * 0.98 + 0.02, 1],
    stomp: (x, s, off) => [off * 0.06 * x, 0.08 * x, 0, 1 + 0.2 * x, 1 - 0.3 * x],
    burst: (x, s, off) => [off * 0.11 * x, -0.04 * x, 0.14 * s * x, 1 + 0.18 * x, 1 + 0.18 * x],
    wring: (x, s) => [0, 0.03 * s * x, 0.5 * s * x, 1, 1 + 0.08 * x],
    shuffle: (x, s) => [0.1 * s * x, 0.22 * s * x, 0.06 * s * x, 1, 1],
    tower: (x) => [0, -0.16 * x, 0, 1 - 0.1 * x, 1 + 0.5 * x],
  };
  const CALM = {
    bloom: (x, s, off) => [off * 0.015 * x, -0.02 * x, 0.06 * off * x, 1 + 0.1 * x, 1 + 0.12 * x],
    ripple: (x) => [0, -0.22 * x, 0, 1, 1 + 0.06 * x],
    lean: (x) => [0.09 * x, 0, 0.28 * x, 1, 1],
    draw: (x) => [0, -0.1 * x, 0, 1, 1 + 0.15 * x],
    part: (x, s, off) => [off * 0.035 * x, -0.08 * x, 0.04 * off * x, 1 + 0.08 * x, 1 + 0.08 * x],
    settle: (x, s) => [0, 0.17 * s * x, 0.13 * s * x, 1, 1],
  };
  // When each letter's turn comes, from 0 for the first to 1 for the last.
  const ORDER = {
    forward: (k, n) => k / Math.max(1, n - 1),
    backward: (k, n) => 1 - k / Math.max(1, n - 1),
    outward: (k, n) => Math.abs(k - (n - 1) / 2) / Math.max(1, (n - 1) / 2),
    inward: (k, n) => 1 - Math.abs(k - (n - 1) / 2) / Math.max(1, (n - 1) / 2),
    alternate: (k) => (k % 2) * 0.8,
    scattered: (k, n, r) => r,
    together: () => 0,
  };

  /** The move made for one song. `calm`: slow and smooth. `level`: how many choruses in we are; `every`: a beat, in seconds. */
  function compose(seed, calm) {
    let state = seed >>> 0; // mulberry32
    const roll = () => { state = (state + 0x6d2b79f5) >>> 0; let x = Math.imul(state ^ (state >>> 15), 1 | state); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    const pick = (from) => { const all = Object.values(from); return all[Math.floor(roll() * all.length)]; };
    const shape = pick(calm ? CALM : LIVELY), order = pick(ORDER), rounds = calm ? 4 : 1 + Math.floor(roll() * 2), stagger = lerp(0.25, 0.6, roll()), flip = roll() < 0.5 ? -1 : 1, size = lerp(0.8, 1.15, roll()), mirrored = roll() < 0.35;
    return (u, k, n, held, r, off, level = 0, every = 0.5) => {
      let beat = every; while (beat < 0.36) beat *= 2; while (beat > 0.75) beat /= 2;
      const round = beat * rounds, v = u - order(k, n, r) * stagger * round, turn = v > 0 ? Math.floor(v / round) : 0, into = v > 0 ? v / round - turn : 0;
      // Quick ones snap and take a breath. Calm ones never stop, but never hurry.
      const x = calm ? (1 - Math.cos(into * TAU)) / 2 : into < 0.62 ? Math.sin((into / 0.62) * Math.PI) ** 1.5 : 0;
      const much = size * (1 + 0.16 * Math.min(3, level)) * (calm ? 1 : 0.6 + 0.4 * Math.exp(-turn * 0.5)), side = (k % 2 ? 1 : -1) * flip * (mirrored && turn % 2 ? -1 : 1);
      const [dx, dy, tip, sx, sy] = shape(x, side, off);
      return [dx * much, dy * much, tip * much * (shape === CALM.lean ? flip : 1), 1 + (sx - 1) * (shape === LIVELY.twirl ? 1 : much), 1 + (sy - 1) * much, 1];
    };
  }

  /** These turn a letter all the way round, so half a turn would leave it upside down. */
  const WHOLE = new Set([ACTS.spin, ACTS.flip, ACTS.play]);

  const api = { ACTS, WHOLE, compose };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Moves = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
