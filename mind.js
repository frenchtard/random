// Puts songs, looks, lettering and scenes on the same seven scales, so that how well they suit each other can be measured.
// And keeps track of what you like, so the next song can lean that way.
(function (root) {
  "use strict";

  // Each runs from -1 to 1:
  //   heat   calm to intense         grit   clean to rough          era    old to new         warm   electronic to handmade
  //   bright gloomy to cheerful      play   serious to playful      close  for a crowd to for one person
  const SCALES = ["heat", "grit", "era", "warm", "bright", "play", "close"], WIDE = SCALES.length;
  const clamp = (x, a = -1, b = 1) => Math.min(b, Math.max(a, x));

  const VIBES = {
    sultry: [-0.1, -0.2, 0.1, 0.1, -0.1, -0.1, 0.9], flirty: [0.3, -0.2, 0.3, -0.1, 0.6, 0.9, 0.3], tender: [-0.7, -0.3, -0.1, 0.6, 0.4, -0.2, 0.9], sad: [-0.5, 0, 0, 0.3, -0.7, -0.7, 0.6], dark: [0.2, 0.5, 0, -0.1, -0.9, -0.8, 0],
    fierce: [0.9, 0.8, 0.1, -0.1, -0.3, -0.2, -0.6], party: [0.8, 0, 0.3, -0.4, 0.8, 0.8, -0.9], sunny: [0.2, 0, -0.2, 0.5, 1, 0.6, -0.1], hopeful: [0.3, -0.1, 0, 0.3, 0.6, -0.2, -0.3], dreamy: [-0.7, -0.1, 0, 0, -0.1, -0.3, 0.3],
  };
  const GENRES = {
    haze: [-0.5, 0.2, 0, 0, -0.3, -0.5, 0.4], hush: [-0.9, 0.1, -0.2, 0.9, -0.2, -0.4, 0.8], silk: [-0.3, -0.4, 0.1, 0.1, 0.1, 0, 0.8], jazz: [-0.4, -0.1, -0.8, 0.7, 0.2, 0.2, 0.4], heavy: [0.9, 0.9, -0.1, 0, -0.7, -0.5, -0.5],
    punk: [0.9, 0.9, -0.1, 0.3, 0, 0.3, -0.4], neon: [0.7, -0.5, 0.6, -1, 0.2, 0.1, -0.7], hyper: [0.9, 0.3, 1, -1, 0.5, 1, -0.5], street: [0.5, 0.5, 0.6, -0.3, -0.2, 0.1, -0.3], groove: [0.5, -0.1, -0.5, 0.2, 0.8, 0.7, -0.4],
    pop: [0.3, -0.3, 0.4, -0.2, 0.4, 0.4, 0], indie: [0.1, 0.3, 0.1, 0.4, 0.1, 0.1, 0.2], country: [0, 0.4, -0.4, 0.9, 0.3, 0.1, 0.2], retro: [0.2, -0.1, -0.6, -0.1, 0.2, 0.1, 0],
  };
  const LOOKS = {
    riso: [0.3, 0.6, 0, 0.6, 0.6, 0.6, 0], swiss: [0.4, -0.8, 0.3, -0.4, 0.1, -0.1, -0.4], super: [0.2, 0, -0.8, 0.4, 0.9, 0.6, -0.1], scissors: [0.5, 0.6, -0.4, 0.5, -0.5, 0.2, -0.2], phosphor: [0.3, 0.3, -0.1, -1, -0.6, -0.1, -0.2],
    flyer: [1, 0.6, 0.6, -0.7, 0.5, 0.8, -0.9], bill: [0.1, 0.7, -0.9, 0.9, 0, 0.1, 0], wide: [-0.2, -0.6, 0.1, -0.1, -0.4, -0.7, 0.4], cyan: [-0.7, 0.3, -0.5, 0.8, -0.2, -0.4, 0.5], nocturne: [-0.8, -0.2, 0, 0.2, -0.7, -0.6, 0.7],
  };
  const FACES = {
    anton: [0.7, 0.1, 0.1, 0, -0.1, -0.2, -0.5], bowlby: [0.7, 0.2, -0.3, 0.2, 0.3, 0.4, -0.4], slab: [0.5, 0.2, -0.4, 0.3, 0, -0.1, -0.3], bodoni: [0, -0.6, -0.3, 0.1, 0, -0.4, 0.2], playfair: [-0.3, -0.4, -0.4, 0.3, 0, -0.4, 0.4], abril: [0.2, -0.2, -0.3, 0.2, 0.1, 0, 0.2],
    garamond: [-0.8, -0.3, -0.6, 0.6, -0.1, -0.6, 0.7], italiana: [-0.7, -0.7, 0, 0.1, 0, -0.5, 0.6], jost: [-0.2, -0.9, 0.3, -0.3, 0.1, -0.2, 0], climate: [0.8, 0.3, 0.6, -0.4, 0.4, 0.8, -0.5], chango: [0.4, 0, -0.5, 0.3, 0.9, 0.9, -0.2], shrikhand: [0.3, 0, -0.6, 0.4, 0.8, 0.6, 0.1],
    monoton: [0.4, -0.4, -0.5, -0.4, 0.4, 0.4, -0.5], brush: [0.1, 0.3, 0, 0.8, 0.3, 0.3, 0.4], marker: [0.5, 0.7, 0.2, 0.7, 0, 0.3, 0.1], fraktur: [0.6, 0.6, -0.8, 0.3, -0.8, -0.6, -0.3], pirata: [0.6, 0.7, -0.7, 0.4, -0.7, -0.4, -0.2], mania: [0.9, 1, 0.1, 0, -0.9, -0.4, -0.4],
    elite: [-0.4, 0.5, -0.6, 0.7, -0.3, -0.4, 0.5], beanie: [-0.6, 0.3, 0.1, 0.9, 0.2, 0.2, 0.8], jersey: [0.6, 0, 0, -0.8, 0.2, 0.4, -0.4], michroma: [0.2, -0.8, 0.6, -0.9, -0.1, -0.4, -0.2], neon: [0.3, -0.4, -0.1, -0.6, 0.3, 0.4, 0.2],
    grace: [-0.2, 0.5, 0.2, 0.9, 0.3, 0.5, 0.5], gochi: [0, 0.3, 0.2, 0.9, 0.7, 0.8, 0.3], rye: [0.3, 0.5, -0.9, 0.8, 0, 0.1, -0.1], holtwood: [0.4, 0.4, -0.9, 0.7, 0, 0, -0.2], smokum: [0.1, 0.4, -0.9, 0.8, 0.2, 0.2, 0], sancreek: [0.2, 0.4, -0.9, 0.8, 0.2, 0.3, 0],
    bagel: [0.4, -0.1, 0.5, 0, 0.9, 1, 0.1], silkscreen: [0.3, 0.1, 0, -0.9, 0.1, 0.4, -0.1], vt: [0, 0.3, -0.2, -0.9, -0.3, -0.1, 0], gothic: [0.3, 0.2, -0.5, 0.3, 0, -0.1, -0.1], limelight: [0.2, -0.4, -0.9, 0.2, 0.3, 0.2, 0], unica: [0.3, -0.5, 0.1, -0.2, -0.2, -0.3, -0.2],
    audiowide: [0.5, -0.5, 0.2, -0.8, 0.2, 0.1, -0.4], righteous: [0.2, -0.2, -0.6, 0.1, 0.6, 0.5, 0], yellowtail: [0.1, -0.1, -0.6, 0.4, 0.5, 0.3, 0.5],
    sixcaps: [0.4, -0.3, 0.1, 0, -0.2, -0.3, -0.2], bungee: [0.5, 0, 0, 0.1, 0.4, 0.5, -0.5], dela: [0.6, 0, 0.5, 0, 0.4, 0.4, -0.2], faster: [0.8, 0, -0.4, -0.5, 0.2, 0.3, -0.6], gloock: [-0.3, -0.5, 0.1, 0.2, 0, -0.4, 0.5], gravitas: [0.3, -0.2, -0.6, 0.3, 0.3, 0.3, 0],
    instrument: [-0.5, -0.4, 0.4, 0.4, 0.1, -0.2, 0.6], kablammo: [0.7, 0.2, 0.9, -0.2, 0.7, 1, -0.3], lacquer: [0.6, 0.9, 0.2, 0.5, -0.4, 0.1, 0], modak: [0.5, -0.1, 0.1, 0.4, 0.9, 1, 0], newrocker: [0.8, 0.8, -0.3, 0.2, -0.7, -0.3, -0.3], pinyon: [-0.8, -0.6, -0.8, 0.4, 0, -0.5, 1],
    poiret: [-0.6, -0.7, -0.6, 0, 0.1, -0.2, 0.4], rampart: [0.4, 0, 0.3, 0.1, 0.7, 0.8, -0.2], glitch: [0.7, 0.6, 0.8, -0.9, -0.3, 0.2, -0.4], wetpaint: [0.7, 0.8, 0.4, 0.2, -0.6, 0, -0.1], sedgwick: [0.5, 0.6, 0.2, 0.5, 0.2, 0.4, 0], syne: [0.5, -0.3, 0.8, -0.5, 0.1, 0.2, -0.3],
    ultra: [0.4, 0.3, -0.8, 0.6, 0.1, 0.1, -0.2], unbounded: [0.5, -0.5, 0.9, -0.4, 0.5, 0.5, -0.2], londrina: [0.3, 0.4, 0.2, 0.6, 0.5, 0.7, 0.1], shoulders: [0.6, 0.2, 0, 0, -0.1, -0.1, -0.5],
  };
  // How hot a scene is, show.js knows already (LEANS). This is what else it is.
  const SCENES = {
    crowd: { play: 0.4, close: -0.8 }, stack: { grit: 0.2, close: -0.5 }, slam: { grit: 0.4, close: -0.6 }, rupture: { grit: 1, bright: -0.6 }, shatter: { grit: 0.8, bright: -0.5, close: -0.4 }, melt: { bright: -0.4, play: 0.1, close: 0.4 }, murmur: { close: 0.9, play: -0.3 }, solo: { play: -0.3, close: 0.3 },
    ribbon: { play: 0.4, bright: 0.4 }, pile: { play: 0.9, bright: 0.5 }, magnets: { play: 0.7, warm: 0.3, bright: 0.4 }, dominoes: { play: 0.9, bright: 0.3 }, elastic: { play: 0.9, bright: 0.5 }, projector: { era: -0.5, close: 0.3, play: -0.2 }, signs: { era: -0.3, bright: 0.2, close: -0.4 }, chrome: { era: 0.7, warm: -0.8 },
    shadows: { bright: -0.4, close: 0.2, play: -0.3 }, origami: { warm: 0.6, play: 0.4, bright: 0.3 }, stitched: { warm: 1, close: 0.5, play: 0.2 }, swarm: { warm: -0.4, era: 0.3 }, kaleido: { play: 0.4, bright: 0.4 }, crossword: { play: 0.4, era: -0.2 }, marquee: { era: -0.4, bright: 0.4, close: -0.7 }, globe: { era: 0.2, warm: -0.3 },
    flaps: { era: -0.4, warm: 0 }, march: { grit: 0.3, close: -0.6 }, tunnel: { warm: -0.5, era: 0.3, close: -0.4 }, wheel: { play: 0.4, bright: 0.3 }, cutout: { warm: 0.4, play: 0.3 }, ink: { warm: 0.7, close: 0.6 }, fogged: { close: 0.8, bright: -0.4, warm: 0.4 }, strings: { warm: 0.6, close: 0.3 },
    vellum: { warm: 0.7, close: 0.7, grit: -0.3 }, emboss: { grit: -0.6, close: 0.5 }, mobile: { warm: 0.5, play: 0.3, bright: 0.2 }, contours: { grit: -0.3, bright: 0.1 }, sunpatch: { warm: 0.5, bright: 0.5, close: 0.6 }, typed: { era: -0.7, warm: 0.6, close: 0.6 },
    emblem: { play: 0.4, bright: 0.2 }, flight: { play: 0.2 }, tower: { play: 0.3, grit: 0.2, close: -0.5 }, reels: { play: 0.7, era: -0.2, bright: 0.4 }, cascade: { play: 0.4, bright: 0.2 }, mosaic: { play: 0.3, era: 0.3 }, accordion: { play: 0.3, close: -0.4 }, helix: { era: 0.2, warm: -0.3 },
    levels: { era: 0.2, warm: -0.6, play: 0.2 }, lens: { play: 0.1, close: 0.3 }, slices: { era: 0.4, warm: -0.4 }, flag: { warm: 0.4, close: -0.5 }, inside: { play: 0.1 }, tape: { grit: 0.7, warm: -0.2, close: -0.6 }, taffy: { play: 0.8, warm: 0.4, bright: 0.3 },
    triptych: { play: 0.3, bright: 0.2 }, closeup: { play: 0.1 }, soundstage: { bright: -0.5, close: 0.1, era: -0.2 }, panorama: { warm: 0.4, play: -0.4, grit: -0.3 }, splitscreen: { era: -0.5, play: 0.5 }, videowall: { era: 0.5, play: 0.3, warm: -0.3 }, surround: { era: 0.3, close: -0.4 },
    extrude: { era: -0.4, play: 0.4, bright: 0.3 }, cube: { era: 0.2, warm: -0.3 }, canyon: { close: -0.7, warm: -0.2 }, monolith: { bright: -0.8, play: -0.9, close: -0.4 }, vortex: { bright: -0.3, warm: -0.2 }, stairs: { play: 0.3, bright: 0.3 },
    reply: { play: 0.4, bright: 0.2 }, bars: { grit: 0.3, play: 0.3, close: -0.4 }, banners: { warm: 0.4, play: -0.6, era: -0.2 }, water: { bright: -0.1, play: -0.7, close: 0.4 }, passing: { play: -0.3, close: 0.3 }, aurora: { warm: -0.3, play: -0.4, era: 0.4 }, eclipse: { bright: -0.5, play: -0.7, warm: -0.2 }, spill: { bright: -0.4, close: 0.6, play: -0.4 }, slowturn: { play: -0.6, close: 0.4, grit: -0.4 },
    downpour: { bright: -0.6, close: 0.5, play: -0.5 }, arena: { close: -0.9, warm: 0.4, bright: -0.2 },
  };

  /** Where a song is on every scale. `fit` is its mix of vibes, `facts` the measurements, `year` when it came out, `pace` words a second. Any of them may be missing. */
  function about({ fit, facts, genre, year, pace } = {}) {
    const g = GENRES[genre] || GENRES.pop, out = [], f = facts || {}, has = (k) => Number.isFinite(f[k]);
    // The mix is blunted by averaging, so it's stretched back out.
    const felt = fit ? SCALES.map((_, i) => clamp(1.35 * Object.entries(fit).reduce((t, [id, p]) => t + p * (VIBES[id] || GENRES.pop)[i], 0))) : null;
    for (let i = 0; i < WIDE; i++) out[i] = felt ? 0.4 * g[i] + 0.6 * felt[i] : g[i];
    const toward = (k, x, much) => { const i = SCALES.indexOf(k); out[i] += (clamp(x) - out[i]) * much; };
    if (has("energy")) toward("heat", (f.energy - 0.55) / 0.35, 0.5);
    if (has("tempo")) { const beat = f.tempo > 165 ? f.tempo / 2 : f.tempo < 65 ? f.tempo * 2 : f.tempo; toward("heat", (beat - 108) / 45, 0.12); }
    if (Number.isFinite(pace)) toward("heat", (pace - 2) / 1.6, 0.1);
    if (has("loud")) toward("grit", (f.loud + 8) / 5, 0.12);
    if (has("acoustic")) toward("warm", (f.acoustic - 0.35) / 0.4, 0.4);
    if (has("valence")) toward("bright", (f.valence - 0.48) / 0.36, 0.35);
    if (has("dance")) toward("play", (f.dance - 0.55) / 0.3, 0.12);
    if (year) toward("era", (year - 1994) / 26, 0.75);
    return out.map((x) => clamp(x));
  }

  // What it says about itself matters more than how handmade it looks.
  const MATTERS = [1.3, 1, 1.1, 0.8, 1.3, 0.9, 0.8];
  /** 1 when two things are in the same place, falling towards 0 the further apart they are. Scales one of them has nothing to say on are left out. */
  function near(a, b) {
    let off = 0, all = 0;
    for (let i = 0; i < WIDE; i++) if (b[i] !== null && b[i] !== undefined) { off += MATTERS[i] * (a[i] - b[i]) ** 2; all += MATTERS[i]; }
    return all ? Math.exp(-off / all / 0.34) : 0.6;
  }

  const castKey = (c) => [...c.loud, c.voice, c.odd].join("+");
  /** Where a set of typefaces is: the loud ones say the most. "any" is a stretchy sans that goes with everything. */
  function castAt(c) {
    const parts = [[c.loud[0], 1], [c.loud[1], 1], [c.voice, 0.7], [c.odd, 0.4]].filter(([f]) => FACES[f]);
    const all = parts.reduce((t, [, k]) => t + k, 0) || 1;
    return SCALES.map((_, i) => parts.reduce((t, [f, k]) => t + k * FACES[f][i], 0) / all);
  }
  const sceneAt = (id, heat) => SCALES.map((k) => (k === "heat" ? heat ?? null : (SCENES[id] || {})[k] ?? null));

  /** How a look suits a song. The genre's own is wherever the genre is, so a song that's unlike its genre goes looking elsewhere. */
  const lookNear = (at, id, genre) => near(at, id ? LOOKS[id] || GENRES.pop : GENRES[genre] || GENRES.pop);

  /* ---------- What you like ---------- */

  // For every look, set of typefaces and scene: how much you like it, and how that depends on the song. It starts out knowing nothing.
  const VERSION = 1;
  function open(text) {
    try { const t = JSON.parse(text); if (t && t.v === VERSION && t.likes && t.who) return t; } catch {}
    return { v: VERSION, times: 0, likes: {}, who: {} };
  }
  const guess = (row, at) => Math.tanh(row[0] + row.slice(1, WIDE + 1).reduce((t, w, i) => t + w * at[i], 0));
  /** What multiplies the odds of something: 1 until there's something to go on. Nothing is ever ruled out or a sure thing. */
  const taste = (t, id, at) => { const row = t && t.likes[id]; return row ? Math.exp(2.3 * guess(row, at)) : 1; };
  /** You liked something (up to 1) or didn't (down to -1) on a song that's `at` this place. */
  function learn(t, id, at, how) {
    const row = t.likes[id] || (t.likes[id] = Array(WIDE + 2).fill(0)), off = clamp(how) - guess(row, at), step = 0.24 / (1 + 0.08 * row[WIDE + 1]) * Math.min(1, 0.4 + Math.abs(how));
    row[0] += step * off; at.forEach((x, i) => { row[i + 1] += 0.6 * step * off * x; }); row[WIDE + 1]++;
    for (let i = 0; i < WIDE + 1; i++) row[i] = +clamp(row[i], -1.6, 1.6).toFixed(3);
    t.times++;
  }
  /** You said a song by this singer is one vibe when the guess was another. */
  function correct(t, singer, was, is) {
    if (!singer || was === is) return;
    const row = t.who[singer] || (t.who[singer] = {}), add = (id, x) => { if (id) row[id] = +clamp((row[id] || 0) + x, -1.2, 1.2).toFixed(2); };
    add(is, 0.45); add(was, -0.3); t.times++;
    const all = Object.keys(t.who); if (all.length > 400) delete t.who[all[0]];
  }
  const leanFor = (t, singer) => { const row = t && t.who[singer]; return row ? Object.fromEntries(Object.entries(row).map(([id, x]) => [id, Math.exp(x)])) : null; };

  /** When a song came out: the earliest year anything gives. Reissues carry a new date, and a recording's own code never predates 1986. */
  function yearOf(date, isrc) {
    const album = Number(String(date || "").slice(0, 4)), two = /^[A-Z]{2}\w{3}(\d\d)\d{5}$/i.exec(isrc || ""), code = two ? (Number(two[1]) > 40 ? 1900 : 2000) + Number(two[1]) : 0;
    const known = [album, code].filter((y) => y > 1900 && y < 2100);
    return known.length ? Math.min(...known) : null;
  }

  const api = { SCALES, about, near, castAt, castKey, sceneAt, lookNear, open, taste, learn, correct, leanFor, yearOf, LOOKS, FACES, SCENES, GENRES, VIBES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Mind = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
