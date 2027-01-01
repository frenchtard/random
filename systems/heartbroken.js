// Support for Heartbroken painters. No document, player, song or global clock.
"use strict";
globalThis.Heartbroken = (() => {
  const unit = (v, fallback = 0) => Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;
  const smooth = x => x * x * (3 - 2 * x);
  function seed(...parts) {
    let a = 2166136261;
    for (const part of parts) {
      const key = String(part);
      for (let i = 0; i < key.length; i++) a = Math.imul(a ^ key.charCodeAt(i), 16777619);
      a = Math.imul(a ^ 255, 16777619);
    }
    a = Math.imul(a ^ (a >>> 16), 0x7feb352d);
    a = Math.imul(a ^ (a >>> 15), 0x846ca68b);
    return (a ^ (a >>> 16)) >>> 0;
  }
  function drawFrom(a) {
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let z = Math.imul(a ^ (a >>> 15), a | 1);
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Alternate a structural motif on every take. Other choices still have a
  // fresh seed on the fourth take, when the first motif comes round again.
  function kitFor(kit, identity, id, n) {
    const take = Number.isSafeInteger(identity.take) ? identity.take : 0;
    const base = seed(identity.seed ?? 0, id);
    return {
      board: (w, h) => kit.board(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))),
      variant: ((base % n + take % n) + n) % n,
      random: salt => drawFrom(seed(base, take, salt)),
    };
  }
  const frozen = Object.freeze({ kind: "verse", nth: 1, of: 1, from: 0, to: 8, level: .4, stability: 1 });
  function signals(t, s, part) {
    const budget = s.budget === 0 || s.budget === 1 ? s.budget : 2;
    if (!budget) return {
      hit: 0, hold: 0, energy: .4, phase: .38, chorus: false, lyrics: true,
      palette: 0, rush: 0, density: 0, travel: .3, storm: .46, clear: null, budget,
    };
    const f = unit((t - part.from) / (part.to - part.from), .5);
    const chorus = part.kind === "chorus" || !!s.chorus;
    const level = unit(part.level, unit(s.energy, .45));
    const base = part.kind === "bridge" ? .08 : part.kind === "gap" ? .16 :
      chorus ? .65 + .24 * level : .1 + .34 * level;
    return {
      ...s, budget, hit: unit(s.hit), hold: unit(s.hold), energy: unit(s.energy, level),
      phase: unit(s.phase, f), travel: unit(s.travel, f), rush: unit(s.rush), density: unit(s.density),
      palette: Number.isInteger(s.palette) ? s.palette : 0, chorus, lyrics: s.lyrics !== false,
      storm: unit(s.storm, unit(base + (part.kind === "bridge" ? 0 : .17 * smooth(f)))),
    };
  }
  // clear is the live type rectangle in painter coordinates. Feather the light
  // beyond all four corners. The mixer still checks the final surface contrast.
  function protect(g, s) {
    const r = s.clear;
    if (!s.lyrics || !r || r.length !== 4 || !r.every(Number.isFinite) || r[2] <= 0 || r[3] <= 0) return;
    const [x, y, w, h] = r;
    const colour = s.inkDark ? "255,242,219" : "9,10,19";
    const a = .45 + .12 * s.density;
    g.save();
    g.translate(x + w * .5, y + h * .5);
    g.scale(w * 1.03 + 112, h * 1.14 + 98);
    const light = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, "rgba(" + colour + "," + a + ")");
    light.addColorStop(.49, "rgba(" + colour + "," + (a * .89) + ")");
    light.addColorStop(1, "rgba(" + colour + ",0)");
    g.fillStyle = light;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  }
  function environment({ id, at, variants, build }) {
    return {
      id, slot: "environment", at, vibes: ["sad"], genres: [], variants,
      make(kit, identity = {}) {
        const tools = kitFor(kit, identity, id, variants);
        let painter = build(tools, identity);
        function paint(g, W, H, t, input = {}, part = frozen) {
          if (!painter) return;
          const time = Math.max(0, Number.isFinite(t) ? t : 0);
          const s = signals(time, input, part || frozen);
          g.save();
          try {
            painter.paint(g, W, H, s.budget ? time : 3.04, s, s.budget ? part || frozen : frozen);
          } finally { g.restore(); }
          protect(g, s);
        }
        return {
          variant: tools.variant, paint,
          warm(W = 1600, H = 900, budget = 2) {
            if (!painter) return;
            if (painter.warm) return painter.warm(W, H, budget);
            // Call on the art worker, before the first visible frame if possible.
            const c = tools.board(4, 4), g = c.getContext("2d");
            g.scale(4 / W, 4 / H);
            paint(g, W, H, 0, { budget });
          },
          drop() { painter?.drop?.(); painter = null; },
        };
      },
    };
  }
  // before and after each draw a live subject once. The shared canvas already
  // contains the environment. Never copy or animate a baked image of the words.
  function transition({ id, at, variants, mask }) {
    return {
      id, slot: "transition", at, vibes: ["sad"], genres: [], variants,
      make(kit, identity = {}) {
        const tools = kitFor(kit, identity, id, variants);
        const shape = mask(tools, identity);
        function cut(g, before, after, progress, s = {}) {
          const p = unit(progress);
          const [w, h] = s.frame || [g.canvas.width, g.canvas.height];
          if (p === 0 || p === 1 || s.budget === 0) return (p < .5 ? before : after)(g);
          const region = shape(w, h, smooth(p), s);
          const outside = new Path2D();
          outside.rect(0, 0, w, h);
          outside.addPath(region);
          for (const [area, draw] of [[outside, before], [region, after]]) {
            g.save();
            try { g.clip(area, "evenodd"); draw(g); } finally { g.restore(); }
          }
        }
        return { cut, warm() {}, drop() {} };
      },
    };
  }
  return { environment, transition, seed, protect };
})();
