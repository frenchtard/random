// Two passing windows with a narrow strip of light running ahead of the reveal.
"use strict";
Show.system(Heartbroken.transition({
  id: "passing-light", at: [.12, 0, .35, -.28, -.4, -.4, .45], variants: 3,
  mask(kit) {
    const rng = kit.random(73), tilt = (kit.variant - 1) * .19 + .025 + rng() * .07;
    const reverse = rng() < .5, width = .018 + rng() * .026;
    return (w, h, p, s) => {
      const area = new Path2D(), off = h * tilt;
      const x = (w + Math.abs(off) + .32 * w) * p - Math.max(0, off) - .16 * w;
      function strip(l, r) {
        const X = v => reverse ? w - v : v;
        area.moveTo(X(l), 0); area.lineTo(X(r), 0);
        area.lineTo(X(r + off), h); area.lineTo(X(l + off), h); area.closePath();
      }
      strip(-w - Math.abs(off), x);
      if (s.budget !== 1) strip(x + .052 * w, x + (.052 + width) * w);
      return area;
    };
  },
}));
