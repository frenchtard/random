// Staggered slats of late light. All close completely before the next hold.
"use strict";
Show.system(Heartbroken.transition({
  id: "venetian", at: [-.4, .2, -.55, .54, -.1, -.28, .58], variants: 3,
  mask(kit) {
    const rng = kit.random(51), slope = (rng() < .5 ? 1 : -1) * (.09 + .13 * rng());
    const reverse = rng() < .5;
    return (w, h, p, s) => {
      const area = new Path2D(), n = s.budget === 1 ? 3 : 5 + kit.variant;
      const off = w * slope, step = (h + Math.abs(off)) / n;
      for (let i = 0; i < n; i++) {
        const delay = (reverse ? n - 1 - i : i) / (n - 1) * .39;
        const y = i * step - Math.max(0, off);
        const d = step * Math.min(1, Math.max(0, (p - delay) / .61));
        if (d <= 0) continue;
        area.moveTo(0, y); area.lineTo(w, y + off);
        area.lineTo(w, y + off + d); area.lineTo(0, y + d); area.closePath();
      }
      return area;
    };
  },
}));
