// Two voices, two halves of the frame: whoever is singing pushes the line between them, and the ones in the back say it three times.
"use strict";
Show.share(({ clamp, lerp, inOut, setType, gather, bites, face, blend, flood, inkOn, legible, light, spring, draw, glow, lamp }) => {
  const quiet = (env) => Boolean(env.mood.soft) || !(env.mood.knock > 0.3);
  const FRAIL = new Set(["monoton", "beanie", "gochi", "unica", "limelight", "sancreek", "smokum", "rampart", "glitch", "faster"]);
  const nowAt = (sets, t) => { let i = 0; while (i < sets.length - 1 && t >= sets[i + 1].t - 0.06) i++; return i; };

  function reply(env, words, { shot = {} } = {}) {
    const { W, H, roll, way } = env, tall = H > W, m = Math.min(W, H), calm = quiet(env), front = words.filter((w) => !w.back), behind = words.filter((w) => w.back), loud = FRAIL.has(face(env, 0)) ? "any" : face(env, 0), voice = env.cast.voice;
    const grounds = [way.ground, light(way.ground) < 0.5 ? way.a : blend(way.a, way.ground, 0.08)], inks = grounds.map((c) => legible(inkOn(way, c), c, light(c) < 0.5 ? "#ffffff" : "#000000", 0.45));
    const bare = (w) => ({ ...w, tuck: false, text: w.text.replace(/[()（）]/g, "") || w.text, ...(w.sung && !w.run && { sung: w.sung.replace(/[()（）]/g, "") }) }), most = tall ? 4 : 2;
    // What one voice sings in one go fills its half from top to bottom, a few rows at a time.
    const make = (side) => {
      const runs = []; let was = null; for (const w of words) { const own = Boolean(w.back) === side; if (own) { if (!was) runs.push([]); runs[runs.length - 1].push(bare(w)); } was = own; }
      const pages = []; for (const run of runs) { const rows = gather(run, bites(run, side ? (tall ? 8 : 16) : tall ? 7 : 13), 0.12); for (let i = 0; i < rows.length; i += most) pages.push(rows.slice(i, i + most)); }
      return pages.map((rows) => {
        const types = rows.map((r) => setType(r, side ? voice : loud, shout && !side)), n = types.reduce((k, q) => k + q.text.length, 0), again = side && rows.length === 1 ? (n <= 6 ? 3 : n <= 12 && tall ? 2 : 1) : 1;
        return { types, t: rows[0][0].start, again };
      });
    }, shout = roll() < 0.85, A = make(false), B = make(true);
    // Every time the other one starts, the line moves. Each move is added to the last, so quick ones run into each other.
    const turns = []; let who = null; for (const w of [...words].sort((a, b) => a.start - b.start)) { const now = w.back ? 1 : 0; if (now !== who) turns.push({ t: w.start, now }); who = now; }
    // They answered last time and don't now. Their half is kept for them all the same, and it opens up where the answer used to come.
    const seat = Boolean(shot.seat), said = Math.max(...words.map((w) => w.end)), pool = seat ? glow(blend(grounds[1], light(grounds[1]) > 0.5 ? "#ffffff" : inks[1], light(grounds[1]) > 0.5 ? 0.7 : 0.35)) : null;
    const room = (k) => { const both = turns.slice(0, k + 1).some((x) => x.now) && turns.slice(0, k + 1).some((x) => !x.now); return !both ? (turns[k].now ? 0 : 1) : turns[k].now ? 0.36 : 0.64; };
    const push = (u) => (calm ? inOut((u + 0.35) / 0.7) : u < -0.1 ? 0 : spring(u + 0.1, 16, 0.18)), up = env.lean ? 1 : 0, slant = (roll() < 0.5 ? -1 : 1) * (tall ? 0.07 : 0.05);
    // One line of lettering, as big as its box lets it be.
    const line = (g, type, w, h, t, ink, hit, alpha = 1) => { 
      if (w < 4 || h < 4) return; const cut = type.cut(w / h), hh = Math.min(h, (w / (cut.w / cut.h)) * (type.text.length < 4 ? 2.2 : 3)), ww = Math.min(w, (cut.w / cut.h) * hh * 2.6);
      g.save(); g.globalAlpha *= alpha; g.fillStyle = ink; draw(g, cut, ww, hh, t, hit); g.restore();
    };
    return (g, t) => {
      let p = seat ? lerp(0.66, 0.42, inOut(clamp((t - said + 0.1) / 0.9))) : room(0); for (let k = 1; k < turns.length; k++) { const q = push(t - turns[k].t); if (!q) break; p += (room(k) - room(k - 1)) * q; }
      p += 0.018 * Math.sin(t * 1.6) * (p > 0.02 && p < 0.98 ? 1 : 0); const y = H * (up ? p : 1 - p), tip = slant * W * 0.5;
      const half = (side) => { g.beginPath(); const top = up ? side === 0 : side === 1; if (top) { g.moveTo(-W, -H); g.lineTo(W * 2, -H); g.lineTo(W * 2, y + tip * 3); g.lineTo(-W, y - tip * 3); } else { g.moveTo(-W, H * 2); g.lineTo(W * 2, H * 2); g.lineTo(W * 2, y + tip * 3); g.lineTo(-W, y - tip * 3); } g.closePath(); return top; };
      flood(g, W, H, grounds[p > 0.5 ? 0 : 1]);
      if (seat) { g.save(); half(1); g.fillStyle = grounds[1]; g.fill(); g.clip(); env.encore?.(g, "hall", grounds[1]); const mid = up ? y + (H - y) / 2 : y / 2, wait = inOut(clamp((t - said) / 0.8)); lamp(g, pool, W * (0.5 + 0.12 * Math.sin(t * 0.6)), mid, m * (0.9 + 0.5 * wait + 0.05 * Math.sin(t * 1.7)), 0.55 + 0.4 * wait); g.restore(); }
      for (const side of [0, 1]) {
        const list = side ? B : A, share = side ? 1 - p : p; if (!list.length || share < 0.02) continue;
        const it = list[nowAt(list, t)], u = t - it.t; g.save(); const top = half(side); g.fillStyle = grounds[side]; g.fill(); g.clip();
        env.encore?.(g, "tile", grounds[side]);
        const pad = m * 0.045 + Math.abs(tip) * (share < 0.97 ? 0.75 : 0), high = H * share - pad * 2, cy = top ? (H * share) / 2 - (share < 0.97 ? pad * 0.1 : 0) : H - (H * share) / 2, wide = W * (tall ? 0.9 : 0.88) - Math.abs(slant) * 0.9 * high * clamp((1 - share) / 0.2); // a tilted block needs a little more room
        g.translate(W / 2, cy); if (share < 0.97) g.rotate(Math.atan2(tip * 2, W) * 0.9);
        const talking = turns.reduce((a, x) => (t >= x.t - 0.05 ? x.now : a), turns[0].now) === side, ink = talking ? inks[side] : blend(inks[side], grounds[side], 0.25), z = 1 + (calm ? 0.02 : 0.035) * (1 - Math.exp(-Math.max(0, u) / 0.8)); g.scale(z, z);
        const { types, again } = it, hit = calm ? "drift" : side ? "whip" : "slam";
        if (again === 1) {
          // Each row makes room for itself as it starts.
          const ins = types.map((q, k) => (k ? clamp(push(t - q.start), 0, 1.2) : 1)), all = ins.reduce((a, b) => a + b, 0); let at = -high / 2;
          types.forEach((q, k) => { const h = (high * ins[k]) / all; if (h > 4) { g.save(); g.translate(W * 0.008 * Math.sin(t * 1.5 + k * 1.7), at + h / 2); line(g, q, wide, h * (types.length > 1 ? 0.9 : 1), t, ink, hit); g.restore(); } at += h; });
        } else {
          // The second and third time come from further back in the room: below on a phone, beside on a wide screen.
          const each = calm ? 0.24 : 0.13; for (let k = 0; k < again; k++) { const late = k * each, seen = clamp((u - late + 0.12) / 0.12); if (!seen) continue; const off = k - (again - 1) / 2, h = tall ? high / again : high, w = tall ? wide : wide / again; g.save(); g.translate((tall ? 0 : off * w) + W * 0.012 * Math.sin(t * 1.8 + k * 1.3), tall ? off * h : H * 0.012 * Math.sin(t * 1.8 + k * 1.3)); line(g, types[0], w * (tall ? lerp(1, 0.94, k / 2) : 0.9), h * 0.88, t - late, k ? blend(ink, grounds[side], 0.26 * k) : ink, calm ? "drift" : "punch"); g.restore(); }
        }
        g.restore();
      }
    };
  }

  // Only when there really are two voices.
  const odds = { reply: ({ n, back = 0 }) => (back && back < n ? 16 : 0) };
  return { scenes: { reply }, odds, busy: ["reply"], full: true };
});
