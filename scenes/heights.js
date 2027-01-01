// Scenes any genre can draw on that are about height and travel: the camera flies, climbs and rises, and the words fill the frame from top to bottom.
"use strict";
Show.share(({ screen, settle, clamp, lerp, out, inOut, TAU, EM, fit, setType, gather, bites, face, blend, spring, over, flood, light, board, inkOn, legible, leaves, glow, lamp, says, lag }) => {
  /* ---------- What they share ---------- */
  // Thin or striped faces fall apart when they're stretched this far.
  const FRAIL = new Set(["monoton", "beanie", "gochi", "unica", "limelight", "sancreek", "smokum", "rampart", "glitch", "faster"]), THIN = new Set(["jost", "poiret", "italiana", "garamond", "neon", "pinyon", "vt", "instrument", "yellowtail", "elite"]);
  const strong = (env, i) => { let f = face(env, i); if (THIN.has(f) && !env.cast.loud.includes(f)) f = env.cast.loud[env.lean % env.cast.loud.length]; return FRAIL.has(f) ? "any" : f; };
  const quiet = (env) => Boolean(env.mood.soft) || !(env.mood.knock > 0.3);
  const crisp = () => Math.min(2, screen.dpr || 1);
  const pale = (way) => light(way.ground) > 0.5;
  // Speeds up until contact at u = 0, runs past, and comes back. Calm songs glide there instead.
  const land = (u, T, calm, kick = 0.34, speed = 17, fade = 0.12) => {
    if (u <= -T) return 0;
    if (calm) return inOut((u + T) / (T * 1.3));
    return u < 0 ? ((u + T) / T) ** 2.4 : 1 + kick * (2.4 / T / speed) * Math.sin(u * speed) * Math.exp(-u / fade);
  };
  // How long before its moment each one may set off: never so early that it treads on the one before.
  const leads = (starts, calm, most = calm ? 0.55 : 0.19) => starts.map((s, i) => Math.min(most, i ? Math.max(0.05, (s - starts[i - 1]) * 0.62) : most));
  // Several values that move together from one stop to the next. Each move is added to the last, so quick ones run into each other and nothing ever jumps.
  const ride = (stops, go) => (t) => { const v = stops[0].slice(); for (let i = 1; i < stops.length; i++) { const p = go(i, t); if (p === 0) break; for (let k = 0; k < v.length; k++) v[k] += (stops[i][k] - stops[i - 1][k]) * p; } return v; };
  const nowAt = (starts, t, early = 0) => { let i = 0; while (i < starts.length - 1 && t >= starts[i + 1] - early) i++; return i; };
  // How far into a long note we are, 0 to 1, for notes long enough to do something with.
  const holding = (type, t) => (type.held > 0.6 ? out((t - type.end + type.held) / type.held) * clamp((type.held - 0.5) / 0.8) : 0);
  const chance = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };

  // Finished lettering, a letter at a time. Words not sung yet wait in a faint ink, the extra letters of a long note grow in as they come, and afterwards a slow swell keeps running through them.
  const JOINED = /[\u0590-\u109f\u1780-\u17ff\u200d]/; let pen = null;
  const split = (s) => (typeof Intl !== "undefined" && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].map((x) => x.segment) : Array.from(s));
  function pieces(cut) {
    if (cut.pieces) return cut.pieces; pen ||= board(1, 1).getContext("2d"); pen.font = cut.font; const all = [], first = Math.min(...cut.parts.map((l) => l.t));
    for (const l of cut.parts) { const z = l.k || 1, list = JOINED.test(l.s) ? [l.s] : split(l.s); let run = ""; list.forEach((c, i) => { const x = pen.measureText(run).width * z; run += c; const wide = pen.measureText(run).width; all.push({ c, x: l.x + x + (cut.track || 0) * i * z + (wide * z - x) / 2, half: (wide - x / z) / 2, y: l.y || 0, z, t: l.t, trail: Boolean(l.trail), late: Math.min(0.012 * i, 0.06), first: l.t === first, side: i % 2 ? 1 : -1 }); }); }
    return (cut.pieces = all);
  }
  function say(g, cut, w, h, t = null, calm = false, ghost = null) {
    const ink = g.fillStyle;
    g.save(); g.scale(w / cut.w, h / cut.h); g.translate(cut.l - cut.w / 2, cut.a - cut.h / 2); g.font = cut.font; g.textBaseline = "alphabetic"; g.textAlign = "left";
    for (const q of pieces(cut)) {
      if (t === null) { if (q.z === 1) g.fillText(q.c, q.x - q.half, q.y); else { g.save(); g.translate(q.x, q.y); g.scale(q.z, q.z); g.fillText(q.c, -q.half, 0); g.restore(); } continue; }
      const u = t - q.t - q.late, soon = !q.first && u < 0; if (soon && (q.trail ? u < -0.1 : !ghost)) continue;
      let sx = q.z, sy = q.z, hop = 0, tip = 0; if (soon && q.trail) { const k = Math.max(0.05, 1 + u / 0.1) ** 2; sx *= k; sy *= k; } else if (u >= 0 && u < 0.9 && !calm) { const k = 0.2 * Math.exp(-u / 0.085) * Math.cos(u * 25), pop = q.first ? 1 : 1 + 0.22 * Math.exp(-u / 0.07); sx *= (1 + k) * pop; sy *= (1 - k) * pop; hop = -0.05 * Math.exp(-u / 0.13) * Math.sin(u * 21); tip = 0.05 * Math.exp(-u / 0.13) * Math.sin(u * 17) * q.side; }
      g.fillStyle = soon && !q.trail ? ghost : ink;
      const a = (q.x / EM) * 1.05 - t * 2.1; hop += 0.014 * Math.sin(a); tip += 0.012 * Math.cos(a + 1); g.save(); g.translate(q.x, q.y + hop * EM * q.z); g.rotate(tip); g.scale(sx, sy); g.fillText(q.c, -q.half, 0); g.restore();
    }
    g.restore();
  }
  // How much of the line's width is there so far, while a long note keeps adding letters. What's there takes all the room, and gives some up each time another comes along.
  const sofar = (cut, t, calm) => {
    if (cut.stops === undefined) { const l = cut.parts, from = l.findIndex((q) => q.trail), edge = (q) => Math.min(1, (q.x + q.w + cut.l) / cut.w); cut.stops = from > 0 && l.slice(from).every((q) => q.trail) ? [{ x: edge(l[from - 1]) }, ...l.slice(from).map((q) => ({ at: q.t, x: edge(q) }))] : null; }
    if (!cut.stops) return 1; let f = cut.stops[0].x; cut.stops.forEach((q, i) => { if (i) f += (q.x - cut.stops[i - 1].x) * (calm ? inOut((t - q.at + 0.2) / 0.4) : t < q.at ? clamp((t - q.at + 0.15) / 0.15) ** 1.3 : land(t - q.at, 0.15, false, 0.12, 18, 0.09)); }); return clamp(f, 0.05, 1.05);
  };
  function spread(g, cut, w, h, t, calm, ghost, most = 2.8) { const f = sofar(cut, t, calm), k = Math.min(1 / f, most), wide = w * k; g.save(); g.translate(-w / 2 + wide / 2 + (w - Math.min(w, wide * f)) / 2, 0); say(g, cut, wide, h, t, calm, ghost); g.restore(); }

  // Single letters stretched to fill a box, measured by their capitals so commas and apostrophes stay where they belong.
  function letters(family) {
    const cuts = (family === "any" ? ["any50", "any75", "any100", "any125", "any150"] : [family]).map((f) => ({ font: `${EM}px "${f}", "any100", sans-serif`, known: new Map() })), ruler = board(1, 1).getContext("2d");
    for (const c of cuts) { ruler.font = c.font; c.cap = ruler.measureText("H").actualBoundingBoxAscent || EM * 0.7; }
    const size = (cut, c) => { let m = cut.known.get(c); if (!m) { ruler.font = cut.font; const q = ruler.measureText(c); cut.known.set(c, (m = { l: q.actualBoundingBoxLeft, w: Math.max(EM * 0.08, q.actualBoundingBoxLeft + q.actualBoundingBoxRight), a: Math.max(cut.cap, q.actualBoundingBoxAscent) })); } return m; };
    const best = (c, w, h) => { let to = cuts[0], miss = Infinity; for (const k of cuts) { const m = size(k, c), d = Math.abs(Math.log(m.w / m.a / (w / h))); if (d < miss) { miss = d; to = k; } } return to; };
    return {
      widest: (() => { const k = cuts[cuts.length - 1], m = size(k, "N"); return m.w / m.a; })(),
      wide: (c) => { const k = cuts[Math.floor(cuts.length / 2)], m = size(k, c); return m.w / m.a; },
      /** Centred on 0,0. No letter is pulled more than `give` times wider than drawn, or an I would be a block. */
      put(g, c, w, h, give = 1.9) { const k = best(c, w, h), m = size(k, c), sy = h / m.a, sx = Math.min(w / m.w, sy * (this.wide(c) < 0.55 * this.wide("N") ? Math.min(give, 0.8) : give)); g.save(); g.scale(sx, sy); g.font = k.font; g.textBaseline = "alphabetic"; g.textAlign = "left"; g.fillText(c, m.l - m.w / 2, m.a / 2); g.restore(); },
    };
  }

  /* ---------- Flight ---------- */
  // One wall of words at every angle and size. The camera flies from the end of each to the start of the next.
  function flight(env, words, { shot }) {
    const { W, H, roll, way } = env, tall = H > W, calm = quiet(env), sets = gather(words, bites(words, 12), 0.26), DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const items = sets.map((b, i) => { const type = setType(b, strong(env, i), roll() < 0.8), len = type.text.length, f = fit(type, W * (len < 2 ? (tall ? 0.45 : 0.24) : len < 3 && !tall ? 0.62 : 0.87), H * (tall ? (len < 2 ? 0.5 : 0.38) : len < 2 ? 0.7 : 0.55), len < 2 ? 1.1 : tall ? 2 : 1.4); return { type, f, t: type.start }; });
    const box = (x, y, w, h, q) => (q % 2 ? { x0: x - h / 2, x1: x + h / 2, y0: y - w / 2, y1: y + w / 2 } : { x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 });
    const clash = (a, b, pad) => a.x0 < b.x1 + pad && b.x0 < a.x1 + pad && a.y0 < b.y1 + pad && b.y0 < a.y1 + pad;
    // Each word starts where the last one ended, turned, and much bigger or smaller.
    const first = items[0]; Object.assign(first, { x: 0, y: 0, q: 0, s: 1 }); first.box = box(0, 0, first.f.w, first.f.h, 0);
    for (let i = 1; i < items.length; i++) {
      const a = items[i - 1], it = items[i], d = DIR[a.q], aw = a.f.w * a.s, ah = a.f.h * a.s; let best = null;
      for (const turn of [1, 3, 0]) for (const k of [0.36, 0.5, 0.7, 1.45, 2, 2.7]) for (let kind = 0; kind < 2; kind++) {
        const s = a.s * k; if (s < 0.24 || s > 3.4) continue;
        const q = (a.q + turn) % 4, e = DIR[q], w = it.f.w * s, h = it.f.h * s, pad = Math.min(ah, h) * 0.12; let x, y;
        if (turn) { if (kind) { x = a.x + d[0] * (aw / 2 - h / 2) + e[0] * (ah / 2 + pad + w / 2); y = a.y + d[1] * (aw / 2 - h / 2) + e[1] * (ah / 2 + pad + w / 2); } else { x = a.x + d[0] * (aw / 2 + pad + h / 2) + e[0] * (w / 2 - ah / 2); y = a.y + d[1] * (aw / 2 + pad + h / 2) + e[1] * (w / 2 - ah / 2); } }
        else { const u = DIR[(a.q + 1) % 4], side = kind ? 1 : -1; x = a.x + d[0] * (aw / 2 + pad + w / 2) + (u[0] * side * Math.abs(ah - h)) / 2; y = a.y + d[1] * (aw / 2 + pad + w / 2) + (u[1] * side * Math.abs(ah - h)) / 2; }
        const r = box(x, y, w, h, q); if (items.slice(0, i).some((o) => clash(o.box, r, pad * 0.9))) continue;
        const score = roll() + (turn ? 0.75 : 0) + (kind ? 0.25 : 0) - Math.abs(Math.log(s)) * 0.3; if (!best || score > best.score) best = { score, x, y, q, s, box: r };
      }
      // Boxed in: break out past everything there is.
      if (!best) { const s = 1, w = it.f.w, h = it.f.h, x = Math.max(...items.slice(0, i).map((o) => o.box.x1)) + w * 0.52, y = a.y; best = { x, y, q: 0, s, box: box(x, y, w, h, 0) }; }
      Object.assign(it, best);
    }
    let turned = 0; for (const [i, it] of items.entries()) { if (i) { let d = (it.q - items[i - 1].q) % 4; if (d > 2) d -= 4; if (d < -2) d += 4; turned += d; } it.a = (turned * Math.PI) / 2; }
    const end = leaves(shot, words), done = items[items.length - 1].type.end + 0.08, rest = end - done > 0.6 && items.length > 2;
    const all = items.reduce((r, { box: b }) => ({ x0: Math.min(r.x0, b.x0), x1: Math.max(r.x1, b.x1), y0: Math.min(r.y0, b.y0), y1: Math.max(r.y1, b.y1) }), { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }), lies = items[items.length - 1].q % 2, far = Math.max((all.x1 - all.x0) / (lies ? H : W), (all.y1 - all.y0) / (lies ? W : H)) * 1.16;
    // Every gap the camera can see is filled with the same words again, set quietly.
    const lots = items.map((it) => ({ x: it.x, y: it.y, s: it.s, w: (it.q % 2 ? H : W) * it.s, h: (it.q % 2 ? W : H) * it.s })).sort((a, b) => a.s - b.s), extras = []; if (rest) lots.push({ x: (all.x0 + all.x1) / 2, y: (all.y0 + all.y1) / 2, s: far, w: (lies ? H : W) * far, h: (lies ? W : H) * far });
    const big = 1e5; let free = [{ x0: -big, y0: -big, x1: big, y1: big }];
    const carve = (r, pad) => { const next = []; for (const f of free) { if (!clash(f, r, pad)) { next.push(f); continue; } if (r.x0 - pad > f.x0) next.push({ ...f, x1: r.x0 - pad }); if (r.x1 + pad < f.x1) next.push({ ...f, x0: r.x1 + pad }); if (r.y0 - pad > f.y0) next.push({ ...f, y1: r.y0 - pad }); if (r.y1 + pad < f.y1) next.push({ ...f, y0: r.y1 + pad }); } free = next.filter((f, i) => f.x1 - f.x0 > 4 && f.y1 - f.y0 > 4 && !next.some((o, j) => j !== i && o.x0 <= f.x0 && o.x1 >= f.x1 && o.y0 <= f.y0 && o.y1 >= f.y1 && (j < i || o.x0 < f.x0 || o.x1 > f.x1 || o.y0 < f.y0 || o.y1 > f.y1))); };
    for (const it of items) carve(it.box, it.f.h * it.s * 0.07);
    const tones = pale(way) ? [blend(way.ground, way.a, 0.55), blend(way.ground, way.b, 0.6), blend(way.ground, way.hero, 0.17)] : [blend(way.ground, way.a, 0.62), blend(way.ground, way.b, 0.7), blend(way.ground, way.hero, 0.16)];
    for (const l of lots) for (let n = 0; n < 26 && extras.length < 150; n++) {
      const v = { x0: l.x - l.w * 0.6, x1: l.x + l.w * 0.6, y0: l.y - l.h * 0.6, y1: l.y + l.h * 0.6 }; let r = null, most = 0;
      for (const f of free) { const c = { x0: Math.max(f.x0, v.x0), x1: Math.min(f.x1, v.x1), y0: Math.max(f.y0, v.y0), y1: Math.min(f.y1, v.y1) }, w = c.x1 - c.x0, h = c.y1 - c.y0; if (Math.min(w, h) < H * l.s * 0.035) continue; const size = Math.min(w, h) ** 1.4 * Math.max(w, h) ** 0.6; if (size > most) { most = size; r = c; } }
      if (!r) break;
      const o = items[Math.floor(roll() * items.length)], w = r.x1 - r.x0, h = r.y1 - r.y0, up = h > w, long = Math.max(w, h), short = Math.min(w, h), cut = o.type.cut(o.type.text.length < 2 ? 0.35 : clamp(long / short, 1.2, 5)), ar = cut.w / cut.h, thick = Math.min(short, H * l.s * (0.12 + 0.3 * roll())), len = Math.min(long, thick * ar * (long < thick * ar * 1.7 ? 1.7 : 1)), high = Math.min(thick, (len / ar) * 1.7), bw = up ? high : len, bh = up ? len : high;
      // Set hard against whatever is nearest the middle of the view.
      const x = Math.abs(r.x0 - l.x) < Math.abs(r.x1 - l.x) ? r.x0 + bw / 2 : r.x1 - bw / 2, y = Math.abs(r.y0 - l.y) < Math.abs(r.y1 - l.y) ? r.y0 + bh / 2 : r.y1 - bh / 2, q = up ? (roll() < 0.5 ? 1 : 3) : 0, e = { cut, w: len, h: high, x, y, q, ink: tones[Math.floor(roll() * 3)], slab: roll() < 0.2 && high > H * l.s * 0.09 };
      extras.push(e); carve({ x0: x - bw / 2, x1: x + bw / 2, y0: y - bh / 2, y1: y + bh / 2 }, high * 0.07);
    }
    const starts = items.map((i) => i.t), T = leads(starts, calm, calm ? 0.65 : 0.24), stops = items.map((it) => [it.x, it.y, it.a, Math.log(1 / it.s)]);
    const cam = ride(stops, (i, t) => land(t - starts[i], T[i], calm, 0.2, 13, 0.15)), sung = pale(way) ? blend(way.hero, way.ground, 0.32) : blend(way.hero, way.ground, 0.38), shade = legible(way.a, way.ground, way.hero, 0.12), wait = blend(way.ground, way.hero, 0.24);
    return (g, t) => {
      flood(g, W, H, way.ground); const i = nowAt(starts, t), it = items[i], u = Math.max(0, t - it.t), next = items[i + 1]; let [x, y, a, z] = cam(t);
      env.encore?.(g, "wall", way.ground);
      // Never parked: it keeps closing in, leaning towards where it's going next.
      const p = 0.07 * (1 - Math.exp(-u / 2)) + 0.03 * holding(it.type, t); z += p; a += Math.sin(t * 0.9 + i) * 0.012 + (i % 2 ? -1 : 1) * Math.min(0.03, u * 0.012);
      if (next) { const k = 0.022 * out(u / 1.5) * it.s; x += k * clamp(next.x - it.x, -W, W); y += k * clamp(next.y - it.y, -H, H); }
      if (rest) { const q = inOut((t - done) / Math.min(2.4, (end - done) * 1.1)); x = lerp(x, (all.x0 + all.x1) / 2, q); y = lerp(y, (all.y0 + all.y1) / 2, q); z = lerp(z, Math.log(1 / far), q); }
      const k = Math.exp(z), reach = Math.hypot(W, H) * 0.62; g.translate(W / 2, H / 2); g.rotate(-a); g.scale(k, k); g.translate(-x, -y);
      const near = (o, w, h) => { const r = Math.hypot(w, h) / 2; return h * k > 5 && Math.hypot(o.x - x, o.y - y) * k < reach + r * k; };
      for (const e of extras) { if (!near(e, e.w, e.h)) continue; g.save(); g.translate(e.x, e.y); if (e.q) g.rotate((e.q * Math.PI) / 2); g.fillStyle = e.ink; if (e.slab) { g.fillRect(-e.w / 2, -e.h / 2, e.w, e.h); g.fillStyle = way.ground; g.scale(0.94, 0.8); } say(g, e.cut, e.w, e.h); g.restore(); }
      // Whatever is being sung goes on top.
      [...items.keys()].sort((p, q) => (p === i) - (q === i) || q - p).forEach((j) => {
        const o = items[j], w = o.f.w * o.s, h = o.f.h * o.s, v = t - o.t; if (!near(o, w, h)) return; g.save(); g.translate(o.x, o.y); g.rotate((o.q * Math.PI) / 2);
        if (v < 0) { g.fillStyle = wait; say(g, o.f.cut, w, h); }
        else {
          // Lit words lift off the wall and settle back when the next one takes over.
          const up = (calm ? out(v / 0.5) : spring(v + 0.03, 20, 0.12)) * (1 - 0.75 * (items[j + 1] ? clamp((t - items[j + 1].t + 0.05) / 0.25) : 0)), d = h * 0.055 * up, pop = calm ? 1 : 1 + 0.09 * Math.exp(-v / 0.09) * Math.cos(v * 24), old = j < i ? clamp((t - items[j + 1].t) / 0.3) : 0;
          // What's still to come in this one waits on the wall.
          const many = o.f.cut.parts.some((q) => q.trail), put = () => (many && j === i ? spread(g, o.f.cut, w, h, t, calm) : say(g, o.f.cut, w, h, t, calm));
          if (j === i && !many && t < Math.max(...o.f.cut.parts.map((q) => q.t)) + 0.1) { g.fillStyle = wait; say(g, o.f.cut, w, h); }
          g.scale(pop, pop); g.fillStyle = shade; g.save(); g.translate(d, d); put(); g.restore();
          g.fillStyle = old ? blend(way.hero, sung, old) : way.hero; put();
        }
        g.restore();
      });
    };
  }

  /* ---------- Tower ---------- */
  // A skyscraper with a word on every floor. Each one drops onto the top, and the whole thing feels it.
  function tower(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), calm = quiet(env), sets = gather(words, bites(words, 10), 0.3), n = sets.length, FOOT = tall ? 7 : 5, night = blend(way.ground, "#000000", pale(way) ? 0.08 : 0.4), slabs = [way.a, way.hero, way.b, blend(way.ground, way.hero, 0.3)].map((c) => legible(c, night, way.hero, 0.13));
    const make = (b, i) => {
      const type = setType(b, strong(env, i + 9), roll() < 0.85), lit = i >= 0, w = W * (lit ? 0.84 + 0.1 * roll() : 0.74 + 0.3 * roll()), cut = type.cut(w / (H * (tall ? 0.3 : 0.44))), h = clamp(((w / cut.w) * cut.h * (tall ? 1.5 : 1.2)) / 0.84, H * (tall ? 0.24 : 0.4), H * (tall ? 0.36 : 0.52));
      const c = slabs[(((i + env.lean) % 4) + 4) % 4], f = fit(type, w * 0.94, h * 0.82, 9); return { type, w, h, cut: f.cut, tw: Math.min(f.w, (f.cut.w / f.cut.h) * h * 0.82 * 2.5), x: (roll() - 0.5) * W * (lit ? 0.05 : 0.16), c, ink: inkOn(way, c), t: lit ? type.start : -1e9, lit };
    };
    // It's been going up for a while when we get there: the floors below are the same words from before.
    const floors = [...Array.from({ length: FOOT }, (_, k) => make(sets[(k + n * 9 - (FOOT % n)) % n].map((w) => ({ ...w, tuck: false, start: -9, end: -8.8, run: undefined, act: undefined })), k - FOOT)), ...sets.map((b, i) => make(b, i))], starts = floors.map((f) => f.t), own = starts.slice(FOOT), T = [...Array(FOOT).fill(0.1), ...leads(own, calm, calm ? 0.8 : 0.24)], SMALL = tall ? 0.62 : 0.5;
    return (g, t) => {
      flood(g, W, H, night); const cur = FOOT + nowAt(own, t), N = floors.length, go = (i) => (i < FOOT ? 1 : land(t - starts[i], T[i], calm, 0.16, 15, 0.13));
      env.encore?.(g, "hall", night);
      // Every landing squeezes the floors under it, less the further down they are.
      const hit = (i) => { const u = t - starts[i]; return u > 0 && u < 1.2 && i >= FOOT ? Math.exp(-u / 0.12) * Math.cos(u * 22) * (calm ? 0.3 : 1) : 0; };
      let base = 0, eye = 0, swing = 0; const at = floors.map((f, i) => {
        const older = i + 1 < N ? Math.max(0, go(i + 1)) : 0; let squash = i < cur ? 0.035 * Math.sin(t * 2 + i * 1.4) : 0; for (let j = Math.max(FOOT, i); j < Math.min(N, i + 5); j++) squash += hit(j) * (j === i ? 0.2 : 0.16 * 0.6 ** (j - i));
        const grown = 1 + 0.2 * holding(f.type, t) * (i >= FOOT ? 1 : 0) * (1 - older), h = f.h * lerp(1, SMALL, clamp(older, 0, 1.15)) * (1 - squash) * grown, y = base; base += h; return { h, y, bulge: 1 + squash * 0.22 };
      });
      for (let i = FOOT; i < N; i++) { const u = t - starts[i]; if (u > 0) swing += (i % 2 ? 1 : -1) * Math.exp(-u / (calm ? 1.6 : 0.7)) * Math.sin(u * (calm ? 2.6 : 5.2)) * (calm ? 0.7 : 1); }
      swing += 0.35 * Math.sin(t * 0.8 + env.phase);
      // The camera climbs with whichever floor is on top.
      for (let i = FOOT; i < N; i++) { const mid = at[i].y + at[i].h * 0.5, p = i === FOOT ? 1 : go(i); eye = lerp(eye, mid, i === FOOT ? 1 : p); if (p === 0) break; }
      { const u = Math.max(0, t - starts[cur]); eye += H * 0.09 * (1 - Math.exp(-u / 2.2)); } const orbit = Math.sin(t * 0.8 + env.phase) + swing * 0.12, vx = W * (0.5 + 0.95 * orbit), vy = H * 0.66, mid = H * (tall ? 0.4 : 0.44), DEEP = 0.6;
      // Other towers, far away and going down as we go up.
      for (let k = 0; k < 7; k++) { const x = W * (-0.08 + 0.17 * k + 0.05 * chance(k, 1)), w = W * (0.07 + 0.07 * chance(k, 2)), step = H * (0.12 + 0.1 * chance(k, 3)), far = 0.2 + 0.2 * chance(k, 4), y0 = ((eye * far) % step) - step; g.fillStyle = blend(night, k % 2 ? way.a : way.b, 0.2 + 0.18 * chance(k, 5)); for (let y = y0; y < H * 1.1; y += step) g.fillRect(x, y, w, step * 0.86); }
      g.save(); g.translate(W / 2, H * 1.6); g.rotate(swing * 0.016); g.translate(-W / 2, -H * 1.6);
      const seen = []; for (let i = 0; i < N; i++) {
        const f = floors[i], a = at[i], u = t - f.t; let lift = 0;
        // The next one hangs overhead, is hauled up a touch, and comes down.
        if (i >= FOOT && u < 0) { if (i > cur + 1) continue; const back = u > -T[i] ? (1 - land(u, T[i], calm)) * (1 + 0.35 * Math.sin(clamp((u + T[i]) / T[i]) * Math.PI)) : 1, come = i === FOOT ? 1 : out((t - starts[i - 1] - 0.05) / 0.45); lift = H * (tall ? 0.09 : 0.13) * back + H * 0.5 * (1 - come) + H * 0.01 * Math.sin(t * 2.2); }
        else if (i >= FOOT && calm) lift = H * 0.13 * (1 - land(u, T[i], calm));
        const bottom = mid + eye - a.y - lift, h = a.h, w = f.w * a.bulge, x = W / 2 + f.x + orbit * W * 0.045 + swing * W * 0.006 * (i - cur); if (bottom < -H * 0.25 || bottom - h > H * 1.2) continue; seen.push({ i, f, x, y: bottom - h, w, h, up: lift > 1 });
      }
      seen.sort((a, b) => Math.abs(b.y + b.h / 2 - vy) - Math.abs(a.y + a.h / 2 - vy));
      const to = (x, y) => [vx + (x - vx) * DEEP, vy + (y - vy) * DEEP], side = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
      const tint = (s) => { const down = s.i < cur ? clamp((s.i + 1 < N ? clamp((t - starts[s.i + 1] + 0.05) / 0.25) : 1) * 0.16 + (cur - s.i) * 0.13) : 0, wait = s.i > cur && s.i >= FOOT ? 0.5 * (1 - clamp((t - s.f.t + 0.12) / 0.12)) : 0; return clamp(Math.max(down, wait), 0, 0.72); };
      for (const s of seen) {
        const c = blend(s.f.c, night, tint(s)), dark = blend(c, "#000000", 0.34), under = blend(c, "#000000", 0.55), top = blend(c, "#ffffff", 0.22), l = s.x - s.w / 2, r = s.x + s.w / 2, b = s.y + s.h;
        { const A = to(l, s.y), B = to(r, s.y), C = to(r, b), D = to(l, b); if (A[0] > l) side(dark, [l, s.y], A, D, [l, b]); if (B[0] < r) side(dark, [r, s.y], B, C, [r, b]); if (C[1] < b) side(under, [l, b], D, C, [r, b]); if (A[1] < s.y) side(top, [l, s.y], A, B, [r, s.y]); }
        g.fillStyle = c; g.fillRect(l, s.y, s.w, s.h); env.encore?.(g, "paper", c, [l, s.y, s.w, s.h]); g.fillStyle = blend(c, "#ffffff", 0.18); g.fillRect(l, s.y, s.w, Math.max(1, m * 0.005));
        g.save(); g.translate(s.x, s.y + s.h / 2); g.fillStyle = blend(s.f.ink, c, tint(s) * 0.75); if (s.i >= cur) spread(g, s.f.cut, s.f.tw * (s.w / s.f.w), s.h * 0.82, t, calm, blend(s.f.ink, c, 0.72)); else say(g, s.f.cut, s.f.tw * (s.w / s.f.w), s.h * 0.82); g.restore();
      }
      // Grit thrown out of the seam.
      for (let i = Math.max(FOOT, cur - 1); i <= cur; i++) { const u = t - starts[i]; if (u < 0 || u > 0.7 || calm) continue; const y = mid + eye - at[i].y; g.fillStyle = way.hero; const thin = m * 0.012 * (1 - u / 0.3); if (thin > 0) g.fillRect(-W * 0.1, y - thin / 2, W * 1.2, thin); for (let k = 0; k < 22; k++) { const s = k % 2 ? 1 : -1, r1 = chance(k, i), r2 = chance(i, k + 3), q = m * (0.008 + 0.018 * r2) * (1 - u / 0.7); g.fillRect(W / 2 + s * W * (0.08 + 0.42 * r2) + s * W * 0.35 * r1 * u, y - H * (0.15 + 0.7 * r1) * u + H * 2.1 * u * u, q, q); } }
      g.restore();
    };
  }

  /* ---------- Reels ---------- */
  // A slot machine that always pays out: every letter has a drum of its own.
  function reels(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), calm = quiet(env), family = strong(env, 0), type = letters(family), most = tall ? 6 : 8, sets = [];
    const clean = (w) => says(w).toUpperCase().replace(/[.,;:!?"“”()\[\]…]+$|^["“”(\[]+/g, "") || says(w).toUpperCase();
    // Little words share a spin with a bigger one, as long as there are drums enough.
    const join = (b) => b.reduce((n, w) => n + 1 + clean(w).length, -1), groups = gather(words, 12, 0.32).flatMap((b) => { const parts = []; for (const w of b) { const p = parts[parts.length - 1]; if (p && join([...p, w]) <= most) p.push(w); else parts.push([w]); } return parts; });
    for (const b of groups) { const set = { t: b[0].start, cells: [], held: 0 }; sets.push(set); b.forEach((w, i) => { if (i) set.cells.push({ c: " ", t: w.start }); const held = w.end - w.start, all = [...clean(w)], drawn = held > 0.8 ? held * 0.3 : Math.min(0.14, held * 0.45); set.held = Math.max(set.held, held); all.forEach((c, k) => set.cells.push({ c, t: w.start - 0.02 + (w.run || w.over ? lag(w, k) : w.over === 0 ? 0 : (drawn * k) / Math.max(1, all.length - 1)) })); }); }
    const N = Math.max(...sets.map((s) => s.cells.length)), starts = sets.map((s) => s.t), pool = [...new Set(sets.flatMap((s) => s.cells.map((c) => c.c)).filter((c) => /[\p{L}\p{N}]/u.test(c)))]; for (const c of "SEVANO") if (pool.length < 6 && !pool.includes(c)) pool.push(c);
    // Narrow letters get narrow drums. Drums nobody needs fold away at both ends.
    const layout = sets.map((s) => { const free = N - s.cells.length, from = Math.floor(free / 2), w = Array(N).fill(0); s.from = from; s.cells.forEach((c, k) => (w[from + k] = c.c === " " ? 0.24 : (/[\p{L}\p{N}]/u.test(c.c) ? clamp(type.wide(c.c), 0.4, 1.35) ** 0.6 : 0.3))); const sum = w.reduce((a, b) => a + b, 0); return w.map((v) => (v / sum) * W); });
    const T = leads(starts, calm, calm ? 0.5 : 0.24), widths = ride(layout, (i, t) => inOut((t - starts[i] + T[i]) / (T[i] * 1.1)));
    const R = H * 0.54, cellH = sets.map((s, i) => { const w = layout[i].filter((x) => x > 0), typical = W / w.length; return clamp(typical * (tall ? 3.3 : 2.9), H * 0.42, H * 0.72); }), high = ride(cellH.map((h) => [h]), (i, t) => land(t - starts[i], T[i], true));
    // What each drum does: the letters it stops on, how far it runs to get there, and when.
    const drums = Array.from({ length: N }, (_, k) => { let sum = 0; const runs = []; sets.forEach((s, i) => { const cell = s.cells[k - s.from], stop = cell ? cell.t : s.t, before = runs[runs.length - 1], gap = before ? stop - before.stop : 1, time = clamp(gap * 0.32, 0.1, calm ? 0.9 : 0.27) + (k % 3) * 0.015, far = Math.max(2, Math.round(time * (calm ? 6 : 15))); sum += far; runs.push({ i, stop, go: stop - time, time, far, sum, c: cell ? cell.c : null }); }); return runs; });
    const where = (runs, t) => { let p = 0, v = 0, last = null; for (const r of runs) { const u = t - r.stop; if (u < -r.time) break; if (u < 0) { const q = (u + r.time) / r.time; if (calm) { p += r.far * inOut(q); v = r.far * 3 * Math.min(q, 1 - q); } else { p += r.far * (q ** 1.7 - 0.03 * Math.sin(Math.min(1, q * 3) * Math.PI)); v = (r.far * 1.7 * q ** 0.7) / r.time; } } else { p += r.far + (calm ? 0 : 0.13 * Math.sin(u * 21) * Math.exp(-u / 0.1)); last = r; v = 0; } } return { p, v, last }; };
    const plain = blend(way.ground, "#000000", pale(way) ? 0.04 : 0.22), lit = inkOn(way, plain), dim = legible(blend(plain, way.a, 0.75), plain, lit, 0.16), sharp = tall ? crisp() : Math.min(1.4, crisp()), sw = Math.ceil((W / (tall ? 3.4 : 4.4)) * sharp), sh = Math.ceil(H * 0.62 * sharp), sheet = new Map();
    const card = (c, how) => { const key = c + how; let q = sheet.get(key); if (!q) { const small = how === "run" ? 0.4 : 1; q = board(sw * small, sh * small); const z = q.getContext("2d"); z.scale(small, small); z.translate(sw / 2, sh / 2); if (how === "run") {
      // Too fast to read: the letter dragged out above and below itself, thinning, so it melts into the next one.
      z.fillStyle = blend(dim, lit, 0.3); for (let k = -12; k <= 12; k++) { z.save(); z.globalAlpha = 0.13 * (1 - Math.abs(k) / 13); z.translate(0, (k / 12) * sh * 0.3); type.put(z, c, sw * 0.88, sh * 0.42, 99); z.restore(); }
    } else { z.fillStyle = how; type.put(z, c, sw * 0.9, sh * 0.88, 2.4); } q = settle(q); sheet.set(key, q); } return q; };
    // All set beforehand, so that no spin has to wait for its letters.
    for (const c of pool) for (const how of [lit, dim, "run"]) card(c, how);
    const shadow = (() => { const c = board(4, 256), z = c.getContext("2d"), q = z.createLinearGradient(0, 0, 0, 256), d = blend(plain, "#000000", pale(way) ? 0.3 : 0.6); for (const [at, a] of [[0, "e6"], [0.1, "80"], [0.2, "00"], [0.8, "00"], [0.9, "80"], [1, "e6"]]) q.addColorStop(at, d + a); z.fillStyle = q; z.fillRect(0, 0, 4, 256); return c; })();
    const char = (runs, j, k) => { for (const r of runs) if (r.sum === j && r.c) return r.c; return pool[Math.floor(chance(j + 0.5, k + env.phase) * pool.length)]; }, win = [way.a, way.b].map((c) => blend(plain, c, 0.82));
    return (g, t) => {
      flood(g, W, H, plain); const ws = widths(t).map((w) => Math.max(0, w)), all = ws.reduce((a, b) => a + b, 0), i = nowAt(starts, t), set = sets[i], hold = set.held > 0.6 ? out((t - set.t) / set.held) * clamp((set.held - 0.5) / 0.8) : 0, ch = high(t)[0] * (1 + 0.1 * hold), half = Math.asin(clamp(ch / 2 / R, 0, 0.95)); let x = 0;
      drums.forEach((runs, k) => {
        const w = (ws[k] / all) * W, left = x; x += w; if (w < 2) return; const { p, v, last } = where(runs, t), u = last ? t - last.stop : 9, on = last && last.i === i && v < 5, blank = on && (!last.c || last.c === " ");
        // The drum lights up as it locks.
        const flash = on && !blank ? (calm ? 0.55 * out(u / 0.4) : 0.5 + 0.5 * Math.exp(-u / 0.16)) : 0; const drum = blend(blend(plain, way.a, k % 2 ? 0.05 : 0.13), win[(k + i) % 2], flash);
        g.fillStyle = drum; g.fillRect(left, -H * 0.2, w + 1, H * 1.4);
        env.encore?.(g, on ? "paper" : "tile", drum, [left, -H * 0.2, w + 1, H * 1.4]);
        const roll_ = p + (on ? 0.012 * Math.sin(t * 2.4 + k * 0.9) + 0.05 * hold * Math.sin(t * 5 - k * 0.8) : 0), give = on && !calm ? 0.12 * Math.exp(-u / 0.08) * Math.cos(u * 26) : 0;
        for (let j = Math.floor(roll_ - Math.PI / 4 / half - 0.5); j <= roll_ + Math.PI / 4 / half + 0.5; j++) {
          const c = char(runs, j, k); if (c === " ") continue; const here = on && !blank && j === last.sum, quick = v > 8, pic = card(c, quick ? "run" : here ? lit : dim), parts = here ? 6 : 3, size = quick ? 2 : 1;
          // The letters are wrapped round the drum, so they flatten towards the top and bottom.
          for (let q = 0; q < parts; q++) { const a0 = clamp((roll_ - j + (q / parts - 0.5) * size) * half * 2, -Math.PI / 2, Math.PI / 2), a1 = clamp((roll_ - j + ((q + 1) / parts - 0.5) * size) * half * 2, -Math.PI / 2, Math.PI / 2); if (a1 - a0 < 1e-4) continue; const y0 = H / 2 + R * Math.sin(a0), y1 = H / 2 + R * Math.sin(a1), wide = w * (1 + give); g.drawImage(pic, 0, (q / parts) * pic.height, pic.width, pic.height / parts, left + (w - wide) / 2, y0, wide, y1 - y0 + 0.6); }
        }
        g.fillStyle = blend(plain, "#000000", 0.55); g.fillRect(left - m * 0.003, -H * 0.2, m * 0.006, H * 1.4);
      });
      for (const y of [0, 0.8]) g.drawImage(shadow, 0, 256 * y, 4, 51, -W * 0.2, H * y, W * 1.4, H * 0.2); g.fillStyle = blend(plain, "#000000", pale(way) ? 0.3 : 0.6); g.fillRect(-W * 0.2, -H * 0.3, W * 1.4, H * 0.302); g.fillRect(-W * 0.2, H * 0.998, W * 1.4, H * 0.3);
    };
  }

  /* ---------- Cascade ---------- */
  // Letters pour in from above and pile up into columns, floor to ceiling. New columns elbow the old ones aside.
  function cascade(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), calm = quiet(env), type = letters(strong(env, 0)), n = words.length, starts = words.map((w) => w.start), T = leads(starts, calm, calm ? 0.6 : 0.2);
    // Which letters to stack, and for the extra ones of a long note, when each turns up.
    const clean = (w) => { const all = [...says(w).toUpperCase()].map((c, k) => ({ c, t: k > 0 && (w.over || (w.run && k > w.run[0] - 1)) ? w.start + lag(w, k) : null })), kept = all.filter((q) => /[\p{L}\p{N}'’&-]/u.test(q.c)); return kept.length ? kept : all; }, pads = Math.max(tall ? 1 : 2, 4 - n), paints = [way.a, way.b, blend(way.ground, way.hero, 0.14), blend(way.a, way.b, 0.5)];
    // The columns already standing are the same words, so the first one has somebody to push.
    const cols = [...Array.from({ length: pads }, (_, k) => ({ chars: clean(words[(k + n * 9 - pads) % n]).filter((q, i) => !i || q.t === null), t: -1e9, old: true })), ...words.map((w) => ({ w, chars: clean(w), t: w.start }))].map((c, i) => { const bg = paints[(i + env.lean) % 4]; return { ...c, bg, ink: inkOn(way, bg), low: blend(bg, way.ground, 0.42), r: roll() }; });
    const share = (k) => { const at = pads + k, cur = clamp(((H / Math.max(1, cols[at].chars.filter((q) => q.t === null).length)) * 2.4 * type.widest) / W, tall ? 0.46 : cols[at].chars.length > 8 ? 0.27 : 0.38, tall ? 0.62 : 0.6), w = cols.map((c, j) => (j > at ? 0 : j === at ? 0 : Math.max(0.3, 0.8 ** (at - 1 - j)))), sum = w.reduce((a, b) => a + b, 0); return w.map((v, j) => (j === at ? cur : (v / sum) * (1 - cur)) * W); };
    const before = cols.map((c, j) => (j < pads ? W / pads : 0)), stops = [before, ...words.map((_, k) => share(k))], widths = ride(stops, (i, t) => land(t - starts[i - 1], T[i - 1], calm, 0.2, 14, 0.14));
    return (g, t) => {
      flood(g, W, H, way.ground); const ws = widths(t).map((w) => Math.max(0, w)), cur = pads + nowAt(starts, t, 0.05), held = words[cur - pads], len = held.end - held.start, hold = len > 0.6 ? out((t - held.start) / len) * clamp((len - 0.5) / 0.8) : 0; ws[cur] *= 1 + 0.3 * hold;
      const all = ws.reduce((a, b) => a + b, 0), push = joltOf(starts, t, calm); let x = 0;
      cols.forEach((c, j) => {
        const w = (ws[j] / all) * W, left = x; x += w; if (w < 1.5) return; const u = t - c.t, L = c.chars.length, on = j === cur, fade = on ? clamp((u + 0.05) / 0.1) : j < cur && !c.old ? 1 - clamp((t - cols[j + 1].t) / 0.25) : 0;
        const strip = blend(c.low, c.bg, fade); g.fillStyle = strip; g.fillRect(left, -H * 0.2, w + 1.2, H * 1.4); g.save(); g.beginPath(); g.rect(left, -H * 0.2, w, H * 1.4); g.clip();
        env.encore?.(g, on ? "paper" : "tile", strip);
        const ink = blend(blend(c.ink, c.low, 0.5), c.ink, fade), base = c.chars.filter((q) => q.t === null).length, apart = c.old ? 0 : Math.min(0.03, 0.17 / base), lean = push * 0.07 * (j < cur ? 1 : 0), dark = blend(c.low, "#000000", 0.45), give = on || c.old ? 2.6 : 2.2;
        // Extra letters of a long note grow in at the foot and push the rest up.
        const room = c.chars.map((q) => (q.t === null ? 1 : c.old ? 1 : clamp(calm ? inOut((t - q.t + 0.2) / 0.4) : land(t - q.t, 0.1, false), 0, 1.3))), full = room.reduce((a, b) => a + b, 0);
        // From the floor up: how tall each letter is just now, and how far it still has to fall.
        let y = H, r = 0; for (let k = L - 1; k >= 0; k--) {
          const extra = c.chars[k].t !== null, v = extra ? 9 : u - r++ * apart, hit = c.old || calm || v <= 0 ? 0 : 0.42 * Math.exp(-v / 0.085) * Math.cos(v * 23), wave = 0.05 * Math.sin(t * 1.7 - k * 0.8 + c.r * 6) * clamp(v) + (on ? 0.2 * hold * Math.sin((t - held.start) * 6 - k * 0.9) : 0), h = ((H * room[k]) / full) * Math.max(0.1, 1 - hit * 0.6 + wave), drop = c.old || extra || v >= (calm ? 0.2 : 0) ? 0 : calm ? H * 1.15 * (1 - land(v, 0.6, true)) : H * 1.25 * (1 - clamp((v + 0.17) / 0.17) ** 1.8); y -= h; if (drop >= H * 1.25 || h < 2) continue;
          const by = y + h / 2 - drop, c0 = c.chars[k].c;
          g.save(); g.translate(left + w / 2 + lean * (H / 2 - by) * 0.4, by); g.scale(1 + hit * 0.5, drop > 0 && !calm ? 1.35 : 1);
          if (fade > 0.1) { const d = Math.min(w, h) * 0.05; g.save(); g.translate(d, d); g.fillStyle = blend(c.low, dark, fade); type.put(g, c0, w * 0.88, h * 0.84, give); g.restore(); } g.fillStyle = ink; type.put(g, c0, w * 0.88, h * 0.84, give); g.restore();
        }
        // The newer column stands in front of the older one.
        const deep = Math.min(w, m * 0.09); if (j < cols.length - 1 && ws[j + 1] > 2) { const s = g.createLinearGradient(left + w - deep, 0, left + w, 0); s.addColorStop(0, "#00000000"); s.addColorStop(1, "#00000059"); g.fillStyle = s; g.fillRect(left + w - deep, -H * 0.2, deep, H * 1.4); } g.restore();
      });
    };
  }
  // A push at every arrival that swings back and dies down.
  const joltOf = (starts, t, calm) => { let v = 0; for (const s of starts) { const u = t - s; if (u > 0 && u < 1.5) v -= Math.exp(-u / 0.2) * Math.sin(u * 14); } return calm ? v * 0.15 : v; };

  /* ---------- Mosaic ---------- */
  // The whole frame is always covered. Each new word takes over half of it, and everyone else has to share the rest.
  function mosaic(env, words) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), calm = quiet(env), sets = gather(words, bites(words, 12), 0.24), n = sets.length, PRE = 3, starts = sets.map((b) => b[0].start), T = leads(starts, calm, calm ? 0.6 : 0.2), paints = [way.a, way.hero, way.b, blend(way.ground, way.hero, 0.1)];
    const past = (b) => b.map((w) => ({ ...w, start: -9, end: -8.8, tuck: false, run: undefined, act: undefined })), list = [...Array.from({ length: PRE }, (_, k) => past(sets[(k + n * 9 - PRE) % n])), ...sets], N = list.length; let was = -1;
    const items = list.map((b, i) => {
      const type = setType(b, strong(env, i), roll() < 0.9), c = type.cut(2), ar = c.w / c.h; let across = tall ? was !== 11 : was <= 0; if (tall ? i >= PRE && type.text.length < 3 : ar > 4.6) across = true; if (!tall && ar < 1.3) across = false; was = across ? (was > 0 ? 11 : 1) : 0;
      // Which edge it comes in from goes round, like water down a drain.
      const lit = i >= PRE, size = clamp(across ? (tall ? 0.5 : 0.6) : tall ? 0.66 : 0.46 + ar * 0.06, 0.42, 0.66), bg = paints[(i + env.lean) % 4]; return { type, across, flip: (i >> 1) % 2 === 0, size, lit, bg, ink: inkOn(way, bg), t: lit ? starts[i - PRE] : -1e9 };
    });
    // How much of what's left each one gets, after each arrival. The latest gets the most, the rest nearly even shares.
    const cut = (j, k) => (j > k ? 0 : j === 0 ? 1 : j === k ? items[j].size : clamp(1 / (Math.min(j, 3) + 1) + 0.08)), states = Array.from({ length: n + 1 }, (_, k) => items.map((_, j) => cut(j, PRE - 1 + k))), shares = ride(states, (i, t) => land(t - starts[i - 1], T[i - 1], calm, 0.22, 15, 0.13));
    const tiles = (r) => { let x = 0, y = 0, w = W, h = H; const spots = Array(N); for (let j = N - 1; j >= 0; j--) { const it = items[j], p = j ? clamp(r[j], 0, 0.97) : 1; if (it.across) { const d = h * p; spots[j] = { x, y: it.flip ? y : y + h - d, w, h: d }; if (it.flip) y += d; h -= d; } else { const d = w * p; spots[j] = { x: it.flip ? x : x + w - d, y, w: d, h }; if (it.flip) x += d; w -= d; } } return spots; };
    // Whether each stands or lies down is settled for each arrangement, and it turns over on the way.
    const plans = states.map(tiles), turns = ride(plans.map((s) => s.map((q, j) => { const c = items[j].type.cut(2); return q.w && q.h && q.h / q.w > 1.5 * (c.h / c.w < 0.5 ? 1 : 1.5) && items[j].type.text.length > 2 ? 1 : 0; })), (i, t) => land(t - starts[i - 1], T[i - 1], calm, 0.2, 15, 0.12)), end = (k, j) => plans[k][j];
    return (g, t) => {
      flood(g, W, H, way.ground); const k = nowAt([-1e9, ...starts], t, 0.02), r = shares(t), cur = PRE - 1 + k, it = items[cur]; if (it.lit) r[cur] = lerp(r[cur], 0.86, 0.75 * holding(it.type, t)) + 0.035 * Math.sin(t * 1.7) + 0.09 * (1 - Math.exp(-Math.max(0, t - it.t) / 2));
      for (let j = 1; j < cur; j++) r[j] += 0.075 * Math.sin(t * 1.4 + j * 1.9);
      const spots = tiles(r), turn = turns(t);
      for (let j = 0; j < N; j++) {
        const s = spots[j], o = items[j]; if (s.w < 1.5 || s.h < 1.5 || r[j] <= 0) continue; const u = t - o.t, on = j === cur && o.lit, old = on ? 0 : o.lit && j < cur ? clamp((t - items[j + 1].t + 0.05) / 0.25) : o.lit ? 0 : 1, edge = m * 0.12, x0 = s.x <= 0.5 ? s.x - edge : s.x, x1 = s.x + s.w >= W - 0.5 ? s.x + s.w + edge : s.x + s.w, y0 = s.y <= 0.5 ? s.y - edge : s.y, y1 = s.y + s.h >= H - 0.5 ? s.y + s.h + edge : s.y + s.h, bg = blend(o.bg, way.ground, old * 0.3);
        g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); g.fillStyle = bg; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        env.encore?.(g, on ? "paper" : "tile", bg);
        const a = turn[j], lie = Math.abs(Math.cos((a * Math.PI) / 2)), pad = Math.min(s.w, s.h) * 0.055 + m * 0.006, bw = Math.max(1, lerp(s.h, s.w, lie) - pad * 2), bh = Math.max(1, lerp(s.w, s.h, lie) - pad * 2), goal = end(Math.max(0, Math.min(n, k)), j), stood = turnOf(turn[j]), ratio = goal && goal.w > 1 && goal.h > 1 ? (stood ? goal.h / goal.w : goal.w / goal.h) : bw / bh, cutting = o.type.cut(ratio), w = Math.min(bw, (cutting.w / cutting.h) * bh * (o.type.text.length < 3 ? 1.5 : 3)), pop = on && !calm ? 1 - 0.1 * Math.exp(-u / 0.09) * Math.cos(u * 24) : 1;
        g.translate(s.x + s.w / 2, s.y + s.h / 2); g.rotate((-a * Math.PI) / 2); g.scale(pop, pop); g.fillStyle = blend(o.ink, bg, old * 0.25); if (on) spread(g, cutting, w, bh, t, calm, blend(o.ink, bg, 0.72)); else say(g, cutting, w, bh); g.restore();
      }
    };
  }
  const turnOf = (a) => a > 0.5;

  /* ---------- Rows ---------- */
  // The same word on every row, squeezed flat or blown up as a swell runs through them.
  function accordion(env, words) {
    const { W, H, roll, way } = env, tall = H > W, calm = quiet(env), sets = gather(words, bites(words, 10), 0.3), n = sets.length, N = tall ? 13 : 9, mid = (N - 1) / 2, starts = sets.map((b) => b[0].start), T = leads(starts, calm, calm ? 0.6 : 0.2);
    const items = sets.map((b, i) => { const type = setType(b, strong(env, i), roll() < 0.9), cut = type.cut((W * 0.98) / (H * (tall ? 0.36 : 0.46))); return { type, cut, t: type.start, w: Math.min(W * 0.95, (cut.w / cut.h) * H * (tall ? 0.36 : 0.46) * 2.3) }; });
    // The swell jumps up and down the frame, but never so far that you'd lose it.
    let c = mid + (roll() < 0.5 ? -1 : 1) * (tall ? 2 : 1), dir = roll() < 0.5 ? 1 : -1; for (const it of items) { it.c = c; const by = 2 + Math.floor(roll() * (tall ? 3 : 2)); if (c + dir * by > mid + N * 0.26 || c + dir * by < mid - N * 0.26) dir = -dir; c += dir * by; if (roll() < 0.35) dir = -dir; }
    const near = blend(way.ground, "#000000", pale(way) ? 0 : 0.12), tones = [near, blend(near, way.a, pale(way) ? 0.34 : 0.3)], far = [legible(way.a, tones[0], way.hero, 0.2), legible(way.b, tones[1], way.hero, 0.22)], bright = pale(way) ? way.a : way.a, top = inkOn(way, bright);
    const heap = tall ? 20 : 14;
    return (g, t) => {
      flood(g, W, H, near); const k = nowAt(starts, t), it = items[k], u = Math.max(0, t - it.t), hold = holding(it.type, t), wt = Array(N).fill(0), swell = Array(N).fill(0);
      for (let i = 0; i < N; i++) {
        let a = 0; for (let j = Math.max(0, k - 1); j <= Math.min(n - 1, k + 1); j++) { const o = items[j], next = items[j + 1], up = j ? land(t - o.t, T[j], calm, 0.4, 15, 0.13) : calm ? out((t - o.t + 0.5) / 0.6) : land(t - o.t, 0.19, false, 0.4, 15, 0.13), down = next ? 1 - clamp(land(t - next.t, T[j + 1], calm, 0)) : 1, on = up * down; if (on <= 0) continue;
          // It never sits still: it rolls on slowly and breathes, and a long note blows it up further.
          const v = Math.max(0, t - o.t), at = o.c + (0.24 + 0.75 * clamp((v - 1) / 2)) * Math.sin(v * 1.35) * (o.c > mid ? -1 : 1), wide = 0.56 + 0.03 * Math.sin(t * 2), d = i - at; a += on * heap * (1 + 0.5 * (j === k ? hold : 0)) * Math.exp(-(d * d) / (2 * wide * wide)); }
        swell[i] = a; wt[i] = 1 + a + 0.45 * Math.sin(t * 2.6 - i * 1.1) + (1.4 * hold) * (0.5 + 0.5 * Math.sin(t * 7 - i * 1.3));
      }
      const sum = wt.reduce((a, b) => a + b, 0); let y = 0;
      for (let i = 0; i < N; i++) {
        const h = (wt[i] / sum) * H, y0 = y; y += h; if (h < 1) continue;
        // The new word spreads out from the swell, a row at a time.
        let w = 0; for (let j = 1; j < n; j++) if (t >= starts[j] - 0.06 + Math.min(0.03, 0.12 / N + 0.012) * Math.abs(i - items[j].c)) w = j;
        const o = items[w], big = clamp((h / H - 0.1) / 0.16), v = t - starts[w] - 0.02 * Math.abs(i - o.c) + 0.06, bg = blend(tones[i % 2], bright, big), kick = calm ? 1 : 1 + 0.12 * Math.exp(-Math.max(0, v) / 0.08) * Math.cos(v * 26);
        const yStart = i ? y0 - 0.5 : -H * 0.2, high = (i === N - 1 ? H * 0.2 : 0) + (i ? 0 : H * 0.2) + h + 1;
        g.fillStyle = bg; g.fillRect(-W * 0.2, yStart, W * 1.4, high);
        env.encore?.(g, "fold", bg, [-W * 0.2, yStart, W * 1.4, high]);
        g.save(); g.translate(W / 2, y0 + h / 2); const ink = blend(far[i % 2], top, big); g.fillStyle = ink; if (w >= k) spread(g, o.cut, lerp(W * 0.95, o.w, big) * kick, h * 0.86, t, calm, blend(ink, bg, 0.72)); else say(g, o.cut, lerp(W * 0.95, o.w, big), h * 0.86); g.restore();
      }
    };
  }

  /* ---------- Helix ---------- */
  // Words wound round a pillar of light. It turns, we rise, and each word comes round to the front as it's sung.
  function helix(env, words) {
    const { W, H, roll, way } = env, tall = H > W, calm = quiet(env), sets = gather(words, bites(words, 12), 0.3), n = sets.length, starts = sets.map((b) => b[0].start), T = leads(starts, calm, calm ? 0.8 : 0.3), day = pale(way), night = day ? way.ground : blend(way.ground, "#000000", 0.35);
    // Angles in radians. The eye stands `FAR` radii from the middle, so what's behind comes out small.
    const STEP = 2.3, ARC = 1.86, R = W * 0.715, HIGH = H * (tall ? 0.19 : 0.39), RISE = (HIGH * (tall ? 1.17 : 1.13)) / TAU, FAR = 2.6, sharp = Math.min(1.5, crisp()), back = blend(night, way.a, day ? 0.36 : 0.42), hush = legible(blend(night, way.a, 0.85), night, way.hero, 0.16);
    // Each word is printed already climbing, so that upright slices of it join up when it's bent round.
    const cast = (f, SLANT, TALL, k = sharp) => { const c = board(f.w * k, TALL * k), z = c.getContext("2d"); z.scale(k, k); z.translate(f.w / 2, TALL / 2); z.transform(1, SLANT / f.w, 0, 1, 0, 0); z.fillStyle = way.hero; say(z, f.cut, f.w, f.h); return settle(c); };
    // Short words take less of the way round, rather than being pulled out of shape.
    const items = sets.map((b, i) => { const type = setType(b, strong(env, i), roll() < 0.9); const f = fit(type, W * 0.96, HIGH, 99); if (type.text.length < 2) f.cut = type.cut(0.3); const part = clamp(((f.cut.w / f.cut.h) * HIGH * (tall ? 1.6 : 2)) / f.w, 0.05, 1), arc = ARC * part, slant = arc * RISE; f.w *= part; return { type, t: type.start, flat: f, arc, tall: HIGH + slant, pic: cast(f, slant, HIGH + slant) }; });
    const cam = ride(items.map((_, i) => [i * STEP]), (i, t) => land(t - starts[i], T[i], calm, 0.12, 11, 0.17)), beam = glow(day ? way.a : blend(way.a, "#ffffff", 0.25));
    // Darker as they turn away, and further back.
    const fade = [0.72, 0.4, 0.14, 0].map((q) => blend(hush, night, q)), rear = [0.45, 0.2, 0, 0].map((q) => blend(back, night, q));
    return (g, t) => {
      flood(g, W, H, night); const k = nowAt(starts, t), it = items[k], u = Math.max(0, t - it.t), hold = holding(it.type, t), turned = cam(t)[0] + 0.13 * Math.sin(u * 0.85 - 0.3), lit = t >= it.t - 0.03, near = (c) => (FAR - 1) / (FAR - c);
      env.encore?.(g, "stage", night);
      g.translate(W / 2, H * (0.5 + 0.01 * Math.sin(t * 0.8))); g.rotate(0.045 * Math.sin(t * 0.5 + env.phase));
      // A long note, or a word that waits for its turn, lights up from left to right as it's sung.
      const cutNow = it.flat.cut; let sung = 0; for (const q of cutNow.parts) sung = Math.max(sung, Math.min(1, (q.x + q.w + cutNow.l) / cutNow.w) * clamp((t - q.t + 0.05) / 0.06));
      const swell = 1.04 + (calm ? 0.12 * out(u / 0.6) : 0.15 * spring(u + 0.02, 18, 0.13)) + 0.22 * hold;
      const across = (a) => R * Math.sin(a) * near(Math.cos(a)), down = (a) => a * RISE * near(Math.cos(a));
      // The words at rest go round letter by letter, each one flat but turned the way the pillar is there.
      const wind = (front) => {
        // The far side never stops, as if there were a second one turning inside.
        const spin = turned + (front ? 0 : t * 0.22), reach = Math.ceil((H * 0.6) / (front ? 1 : 0.44) / RISE / STEP) + 1, mid = Math.round(spin / STEP); g.textBaseline = "alphabetic"; g.textAlign = "left";
        for (let j = mid - reach; j <= mid + reach; j++) {
          if (front && j === k && lit && sung >= 1) continue; const { flat: { cut }, arc } = items[((j % n) + n) % n], per = arc / cut.w, tall_ = HIGH / cut.h; g.font = cut.font;
          for (const q of pieces(cut)) {
            const a = j * STEP + ((q.x + cut.l) / cut.w - 0.5) * arc - spin, c = Math.cos(a); if (front ? c < 0.24 : c > -0.2) continue; const p = near(c), y = a * RISE * p; if (front && j === k && lit && t >= q.t + 0.02) continue; if (Math.abs(y) - HIGH * p * 0.5 > H * 0.53) continue; g.fillStyle = (front ? fade : rear)[Math.min(3, Math.floor(Math.abs(c) * 4.6 - 0.9)) | 0] || (front ? fade : rear)[0];
            const e = 0.02, slope = per / (2 * e), dx = (across(a + e) - across(a - e)) * slope, dy = (down(a + e) - down(a - e)) * slope;
            g.save(); g.transform(dx, dy, 0, tall_ * p, across(a), y); g.translate(0, cut.a - cut.h / 2 + q.y); if (q.z !== 1) g.scale(q.z, q.z); g.fillText(q.c, -q.half, 0); g.restore();
          }
        }
      };
      // The one being sung is bent properly, in slices.
      const sing = () => {
        const pic = it.pic, high = it.tall * swell, mid = (k * STEP - turned) * RISE, parts = Math.max(8, Math.round((30 * it.arc) / ARC)), step = it.arc / parts, cut = pic.width / parts;
        for (let q = 0, x1 = null; q < parts && sung * parts > q; q++) {
          const a0 = k * STEP - it.arc / 2 + q * step - turned, c = Math.cos(a0 + step / 2); if (c < 0.2) { x1 = null; continue; }
          const p = near(c), x0 = x1 ?? across(a0), some = clamp(sung * parts - q); x1 = across(a0 + step); if ((x1 - x0) * some > 0.4) g.drawImage(pic, q * cut, 0, cut * some, pic.height, x0, (mid - high / 2) * p, (x1 - x0) * some + (some < 1 ? 0 : 0.6), high * p);
        }
      };
      wind(false);
      // The light in the middle stands between the far side and the near one.
      g.save(); g.scale(day ? 0.45 : 0.3, 1.5); if (!day) g.globalCompositeOperation = "screen"; lamp(g, beam, 0, 0, W * (tall ? 1.6 : 0.85), day ? 0.5 : 0.8 + 0.2 * Math.exp(-u / 0.25)); g.restore();
      wind(true); if (lit) sing();
    };
  }

  // How likely each is, given `n` words in `len` seconds, the longest of them held for `held`.
  const odds = {
    flight: ({ n, len }) => (n >= 3 && len / n > 0.17 ? 3 : 0),
    tower: ({ n, len }) => (n >= 2 && len > 0.9 ? 2.4 : 0),
    reels: ({ n, len, letters: l, latin }) => (latin && l >= 3 && n <= 8 && len > 0.8 && l / n < 8.5 && len / n > 0.22 ? 1.8 : 0),
    cascade: ({ n, letters: l, latin }) => (latin && n >= 2 && n <= 9 && l / n < 7.5 ? 2 : 0),
    mosaic: ({ n, len }) => (n >= 3 && len > 0.8 ? 2.6 : 0),
    accordion: ({ n, len, held }) => (n <= 8 && len / n > 0.2 ? (held > 0.9 ? 2.8 : 2) : 0),
    helix: ({ n, len }) => (n >= 3 && len / n > 0.22 ? 2.2 : 0),
  };
  return { scenes: { flight, tower, reels, cascade, mosaic, accordion, helix }, odds, busy: ["flight", "tower", "reels", "cascade", "mosaic", "accordion", "helix"], full: true };
});
