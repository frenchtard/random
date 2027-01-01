// The song owns time. A painter can expose the same moment on any number of surfaces.
"use strict";
window.Encore = (() => {
  // These scenes leave the backdrop visible. The others have their own fills and
  // call env.encore inside the relevant clip, before drawing any live lettering.
  const ground = {
    solo: "room", crowd: "hall", columns: "hall", wheel: "hall", march: "hall",
    tunnel: "room", ribbon: "hall", cutout: "hall", still: "mist", bloom: "room",
    tide: "hall", beam: "hall", deep: "room", prism: "hall", ripple: "room",
    lull: "room", page: "paper", macro: "room", orbit: "room", swell: "room",
    pile: "hall", magnets: "mist", elastic: "room", globe: "hall", swarm: "mist", melt: "room",
    jelly: "room", ransom: "room", torn: "room", rupture: "room", stripes: "room",
    satinWords: "hall", sheen: "hall", spray: "wall", playbill: "paper", sleeve: "paper", steps: "paper",
  };
  const strength = {
    room: .85, hall: .73, mist: .28, paper: .32, tile: .46, wall: .41,
    sky: .84, ridge: .25, stage: .73, floor: .34, echo: .82, fold: .39,
    curtain: .75, print: .53, lake: .83, water: .33, fabric: .44, cell: .44,
  };
  function board(w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  const clamp = x => Math.max(0, Math.min(1, x));
  function create(key, light) {
    if (!window.EncoreArt || typeof Path2D !== "function") return null;
    const paint = window.EncoreArt(key, board);
    if (!paint) return null;
    const pale = key === "flirty" || key === "sunny";
    const plate = board(1, 1), pen = plate.getContext("2d", { alpha: false });
    let target, base, gain, width, height;

    // Called once, even during two-shot wipes and mid-line colour changes.
    // The plate is cheaper than live text. Do not downsample the text itself.
    function frame(t, shot, w, h, dpr, sharp, level, hit, hold) {
      width = w; height = h;
      const tall = h > w, W = tall ? 900 : 1600, H = tall ? 1600 : 900;
      const scale = Math.min(dpr, (sharp ? 1600 : 1280) / Math.max(w, h));
      const pw = Math.max(1, Math.round(w * scale)), ph = Math.max(1, Math.round(h * scale));
      if (plate.width !== pw || plate.height !== ph) { plate.width = pw; plate.height = ph; }
      const words = shot.words, lyrics = words.length > 0;
      const a = lyrics ? words[0].start : shot.from;
      const b = lyrics ? words[words.length - 1].end : shot.until ?? shot.next?.from ?? a + 4;
      const duration = Math.max(.1, b - a);
      const dense = clamp((words.length / duration - 1.65) * .32);
      gain = clamp(level * (lyrics ? 1 - .24 * dense + .06 * hold : 1.14));
      const signal = {
        hit: clamp(hit) * (1 - .4 * dense), hold: clamp(hold), energy: clamp(shot.energy ?? .54),
        phase: clamp((t - a) / duration), chorus: !!shot.chorus, lyrics, palette: 0,
      };
      // Crop to the viewport rather than stretching circles into ellipses.
      const k = Math.max(pw / W, ph / H);
      pen.save();
      pen.setTransform(k, 0, 0, k, (pw - W * k) / 2, (ph - H * k) / 2);
      try { paint(pen, W, H, Math.max(0, t), signal); }
      finally { pen.restore(); }
    }

    // Remember the wipe's transform but ignore the individual word's zoom.
    // Taking a rehearsal offstage must never change the playing frame.
    function enter(g) {
      target = g;
      base = g && g.getTransform();
    }
    function put(g, kind, bg, rect) {
      if (!target || !gain) return;
      const main = g === target, w = main ? width : g.canvas.width, h = main ? height : g.canvas.height;
      if (!w || !h) return;
      const high = typeof bg === "string" && bg.length === 7 && light(bg) > .55;
      const opposite = high !== pale, amount = gain * strength[kind];
      g.save();
      try {
        // A cell turns with its screen. A clipped sheet is a window onto the room.
        if (kind === "cell") {
          const [x, y, cw, ch] = rect;
          g.globalAlpha *= amount * (opposite ? .48 : 1);
          g.globalCompositeOperation = "source-over";
          const sx = plate.width / w, sy = plate.height / h;
          g.drawImage(plate, (x - cw / 2) * sx, (y - ch / 2) * sy, cw * sx, ch * sy, -cw / 2, -ch / 2, cw, ch);
          return;
        }
        // A fresh path would destroy the painter's current path. Clip independently.
        if (rect) {
          const region = new Path2D();
          region.rect(...rect); g.clip(region);
        }
        if (main) g.setTransform(base.a, base.b, base.c, base.d, base.e, base.f);
        else g.setTransform(1, 0, 0, 1, 0, 0);
        const alpha = g.globalAlpha;
        g.globalCompositeOperation = "source-over";
        g.globalAlpha = alpha * amount * (opposite ? .52 : 1);
        if (kind === "water" || kind === "floor") {
          const line = rect ? Math.min(h * .88, Math.max(0, rect[1])) : h * .58;
          g.translate(0, line); g.scale(1, -1);
          g.drawImage(plate, 0, 0, plate.width, Math.max(1, plate.height * line / h), 0, -(h - line), w, h - line);
        } else {
          g.drawImage(plate, 0, 0, w, h);
          // Keep the original paper's ink polarity when the two palettes disagree.
          if (opposite || kind === "fabric" || kind === "tile" || kind === "fold") {
            g.globalAlpha = alpha * amount * (opposite ? .63 : .32);
            g.globalCompositeOperation = high ? "soft-light" : "overlay";
            g.drawImage(plate, 0, 0, w, h);
          }
        }
      } finally { g.restore(); }
    }
    return { key, frame, enter, put };
  }
  return { create, ground };
})();
