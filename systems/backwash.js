// A single advancing tide line. Wave phase belongs to the take, not the clock.
"use strict";
Show.system(Heartbroken.transition({
  id: "backwash", at: [-.43, .14, -.25, .48, -.36, -.57, .41], variants: 3,
  mask(kit) {
    const rng = kit.random(27), phase = rng() * 6.28, rising = rng() < .72;
    const crest = .026 + rng() * .048, swell = 4 + kit.variant * 2.4;
    return (w, h, p, s) => {
      const area = new Path2D(), n = s.budget === 1 ? 14 : 42;
      area.moveTo(0, rising ? h : 0);
      for (let i = 0; i <= n; i++) {
        const f = i / n, a = phase + f * swell - p * 3;
        const y = p + Math.sin(Math.PI * p) * crest * (Math.cos(a) + .24 * Math.sin(2.6 * a));
        area.lineTo(f * w, (rising ? 1 - y : y) * h);
      }
      area.lineTo(w, rising ? h : 0); area.closePath();
      return area;
    };
  },
}));
