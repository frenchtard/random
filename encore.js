// The song owns time. A painter can expose the same moment on any number of surfaces.
"use strict";
globalThis.Encore = (() => {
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
  // Colours as [r, g, b] out of 255, how bright they are, and how far apart two of them are (1 to 21, as WCAG has it).
  function rgb(c) {
    if (typeof c !== "string") return null;
    if (/^#[\da-f]{6}$/i.test(c)) return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    const m = /^rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)/.exec(c);
    return m && m.slice(1, 4).map(Number);
  }
  const linear = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  const bright = ([r, g, b]) => .2126 * linear(r) + .7152 * linear(g) + .0722 * linear(b);
  const apart = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  /** How much of the picture a surface can take before the lettering on it gets hard to read.
   *  `tones`: the picture's darkest and lightest parts. `ink`: the lettering, unless that isn't what is used on this surface. */
  function most(bg, ink, tones) {
    const paper = rgb(bg), hero = rgb(ink);
    if (!paper || !tones) return 1;
    const base = bright(paper);
    let word = hero ? bright(hero) : -1;
    if (word < 0 || apart(word, base) < 2.5) word = base > .18 ? 0 : 1;
    // Whichever end of the picture is nearer to the lettering is the one to watch.
    const worst = word > base ? tones[1] : tones[0], goal = Math.min(4.5, apart(word, base) * .85);
    const left = a => { const l = bright(paper.map((v, i) => v + (worst[i] - v) * a)); return word > base ? (l < word ? apart(word, l) : 1) : l > word ? apart(word, l) : 1; };
    if (left(1) >= goal) return 1;
    let a = 0, b = 1;
    for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (left(m) >= goal) a = m; else b = m; }
    return a;
  }
  // Read once per song and kept small: looking at pixels makes a graphics card wait.
  function sample(plate, make) {
    const s = make(32, 18), x = s.getContext("2d", { willReadFrequently: true });
    x.drawImage(plate, 0, 0, 32, 18);
    const d = x.getImageData(0, 0, 32, 18).data, all = [];
    for (let i = 0; i < d.length; i += 4) all.push([d[i], d[i + 1], d[i + 2]]);
    all.sort((p, q) => bright(p) - bright(q));
    return [all[Math.floor(all.length * .04)], all[Math.floor(all.length * .96)]];
  }

  // The worker and exact, synchronous clip export share this renderer.
  // Keep the environment's textures alive between frames. Only the output changes owners.
  function renderer(key, make) {
    const paint = globalThis.EncoreArt(key, make);
    if (!paint) return null;
    const plate = make(1, 1), pen = plate.getContext("2d", { alpha: false });
    let tones;
    return ({ t, pw, ph, signal }) => {
      if (plate.width !== pw || plate.height !== ph) { plate.width = pw; plate.height = ph; }
      const W = ph > pw ? 900 : 1600, H = ph > pw ? 1600 : 900;
      const k = Math.max(pw / W, ph / H);
      pen.save();
      pen.setTransform(k, 0, 0, k, (pw - W * k) / 2, (ph - H * k) / 2);
      try { paint(pen, W, H, Math.max(0, t), signal); }
      finally { pen.restore(); }
      tones ||= sample(plate, make);
      return { plate, tones };
    };
  }

  // Never enqueue a whole passage. One render can be running and one newer
  // request can be waiting. Every picture that arrives is shown, late or not: scenery
  // a moment behind goes unnoticed and a gap in it doesn't. After a seek or a resize the
  // last one holds, and the newest request always comes through in the end.
  function stream(worker, present, fallback) {
    let running = null, waiting = null, last = null, disposed = false;
    function stop() {
      if (disposed) return;
      disposed = true;
      worker.terminate();
      running = waiting = null;
    }
    function fail() {
      if (disposed) return;
      stop();
      fallback(last);
    }
    function send(job) {
      running = job;
      try { worker.postMessage(job); } catch { fail(); }
    }
    worker.onerror = worker.onmessageerror = fail;
    worker.onmessage = ({ data }) => {
      if (disposed || !running) return data.bitmap.close();
      present(data.bitmap, data.tones);
      running = null;
      if (waiting) { const next = waiting; waiting = null; send(next); }
    };
    function request(job) {
      if (disposed) return;
      last = job;
      if (running) waiting = job;
      else send(job);
    }
    return { request, stop };
  }

  // Direct calls and exports always finish before returning. Live playback
  // can opt into a dedicated worker and an invalidation on a finished picture.
  const workerURL = typeof document !== "undefined" && document.currentScript?.src
    ? new URL("encore-worker.js", document.currentScript.src).href : "encore-worker.js";
  const supported = typeof Worker === "function" && typeof OffscreenCanvas === "function" &&
    typeof OffscreenCanvas.prototype.transferToImageBitmap === "function";
  const mode = typeof location !== "undefined" && typeof URLSearchParams === "function"
    ? new URLSearchParams(location.search).get("encore") : null;
  function create(key, light, invalidate) {
    if (!globalThis.EncoreArt || globalThis.EncoreArt.supports?.(key) === false || typeof Path2D !== "function") return null;
    const pale = key === "flirty" || key === "sunny";
    let target, base, gain, width, height, last = "", hero, tones = null, limits = new Map();
    let plate = null, direct = null, lane = null, since = 0, rise = 1; // since: when the worker's first picture came. rise: how far it had faded in when it was last painted
    function release() {
      plate?.close?.();
      plate = null;
    }
    function accept(bitmap, range) {
      release();
      plate = bitmap;
      if (!since) { since = Date.now(); rise = 0; }
      tones ||= range;
      invalidate();
    }
    function sync(job) {
      const result = direct(job);
      plate = result.plate;
      tones = result.tones;
    }
    function fallback(job) {
      lane = null; rise = 1;
      release();
      direct = renderer(key, board);
      limits.clear();
      if (job) sync(job);
      invalidate();
    }
    if (invalidate && supported && mode !== "sync") {
      try { lane = stream(new Worker(workerURL), accept, fallback); }
      catch { /* Local files and some webviews block workers. */ }
    }
    if (!lane) {
      direct = renderer(key, board);
      if (!direct) return null;
    }
    function dispose() {
      lane?.stop();
      release();
      lane = direct = target = null;
      limits.clear();
    }

    // Called once, even during two-shot wipes and mid-line colour changes.
    // The plate is cheaper than live text. Do not downsample the text itself.
    function frame(t, shot, w, h, dpr, sharp, level, hit, hold, ink, weak) {
      width = w; height = h;
      if (rise < 1) rise = clamp((Date.now() - since) / 500);
      if (hero !== ink) { hero = ink; limits.clear(); }
      const scale = Math.min(dpr, (sharp ? 1600 : weak ? 900 : 1280) / Math.max(w, h));
      const pw = Math.max(1, Math.round(w * scale)), ph = Math.max(1, Math.round(h * scale));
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
      // Painted again only when something that goes into the picture has changed, a word's timing included.
      const now = `${t}/${w}x${h}/${pw}x${ph}/${Object.values(signal)}`;
      if (now === last) return;
      last = now;
      const job = { key, t, pw, ph, signal };
      if (lane) lane.request(job);
      else sync(job);
    }
    const room = bg => { if (!limits.has(bg)) { if (limits.size > 200) limits.clear(); limits.set(bg, most(bg, hero, tones)); } return limits.get(bg); };

    // Remember the wipe's transform but ignore the individual word's zoom.
    // Taking a rehearsal offstage must never change the playing frame.
    function enter(g) {
      target = g;
      base = g && g.getTransform();
    }
    function put(g, kind, bg, rect) {
      if (!target || !plate || !gain) return;
      const main = g === target, w = main ? width : g.canvas.width, h = main ? height : g.canvas.height;
      if (!w || !h) return;
      const high = typeof bg === "string" && bg.length === 7 && light(bg) > .55;
      const opposite = high !== pale, wish = gain * strength[kind], amount = Math.min(wish, room(bg) / (opposite ? .52 : 1)) * rise, held = amount / wish;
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
            g.globalAlpha = alpha * amount * held * held * (opposite ? .63 : .32);
            g.globalCompositeOperation = high ? "soft-light" : "overlay";
            g.drawImage(plate, 0, 0, w, h);
          }
        }
      } finally { g.restore(); }
    }
    return { key, frame, enter, put, dispose, get isolated() { return !!lane; }, get rising() { return rise < 1; } };
  }
  // Trial on a separate URL. The ordinary player keeps the default from #70.
  return { create, ground, most, renderer, on: mode === "1" || mode === "sync" };
})();
