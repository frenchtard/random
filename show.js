// The show: turns timed lyrics into a run of full-screen typographic scenes.
// Every scene is a pure function of time, so seeking and pausing just work.
(function () {
  "use strict";

  /* ---------- Small tools ---------- */

  const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const out = (x) => 1 - (1 - clamp(x)) ** 3;
  const inOut = (x) => ((x = clamp(x)) < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
  const back = (x) => { x = clamp(x) - 1; return 1 + 2.4 * x ** 3 + 1.4 * x ** 2; }; // overshoots, then settles
  const TAU = Math.PI * 2;
  const wait = (u, s) => Math.max(0, u - s);

  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  function dice(seed) {
    let a = seed >>> 0;
    const roll = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    roll.pick = (list) => list[Math.floor(roll() * list.length)];
    roll.sign = () => (roll() < 0.5 ? -1 : 1);
    return roll;
  }

  /* ---------- Colour ---------- */

  function toOklch(r, g, b) {
    const f = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    r = f(r); g = f(g); b = f(b);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), ((Math.atan2(B, A) * 360) / TAU + 360) % 360];
  }

  // Hex, with chroma lowered until the colour exists on a normal screen.
  function ink(L, C, h) {
    for (;; C -= 0.01) {
      const c = Math.max(0, C), a = c * Math.cos((h * TAU) / 360), b = c * Math.sin((h * TAU) / 360);
      const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
      const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
      const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
      const rgb = [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
      ];
      if (c === 0 || rgb.every((v) => v > -0.002 && v < 1.002)) {
        return "#" + rgb.map((v) => {
          v = clamp(v);
          v = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
          return Math.round(v * 255).toString(16).padStart(2, "0");
        }).join("");
      }
    }
  }

  // Two hues from the cover with how light they are there, how much colour it has, and how dark it is overall.
  function readCover(img) {
    const c = document.createElement("canvas");
    c.width = c.height = 40;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, 40, 40);
    const { data } = g.getImageData(0, 0, 40, 40), px = [];
    for (let p = 0; p < data.length; p += 4) px.push(toOklch(data[p], data[p + 1], data[p + 2]));
    const light = px.reduce((n, [l]) => n + l, 0) / px.length;
    const sort = (least) => {
      const bins = Array.from({ length: 24 }, (_, i) => ({ i, weight: 0, chroma: 0, light: 0, x: 0, y: 0 }));
      for (const [l, ch, h] of px) {
        if (ch < least) continue;
        const b = bins[Math.floor(h / 15) % 24];
        b.weight += ch; b.chroma += ch * ch; b.light += ch * l;
        b.x += Math.cos((h * TAU) / 360) * ch; b.y += Math.sin((h * TAU) / 360) * ch;
      }
      return bins.sort((a, b) => b.weight - a.weight);
    };
    const hue = (b) => ((Math.atan2(b.y, b.x) * 360) / TAU + 360) % 360;
    const bins = sort(0.04), top = bins[0];
    if (top.weight < 5) {
      // Black and white. If there's a faint tint or a small patch of colour, that becomes the one accent.
      const faint = top.weight > 0.6 ? top : sort(0.012)[0];
      return { h1: 0, h2: 0, c: 0, light, tint: faint.weight > 0.6 ? hue(faint) : null };
    }
    const apart = (b) => { const d = Math.abs(b.i - top.i); return Math.min(d, 24 - d); };
    const other = bins.find((b) => b.weight > top.weight * 0.1 && apart(b) >= 4);
    const h1 = hue(top), l1 = top.light / top.weight;
    // With only one colour on the cover, the second stays close to it.
    return { alone: !other, h1, h2: other ? hue(other) : (h1 + 45) % 360, l1, l2: other ? other.light / other.weight : l1, c: clamp(top.chroma / top.weight / 0.13, 0.45, 1), light };
  }

  // Four colourways: pale, dark, and one in each of the cover's colours.
  function colourways({ h1, h2, c, l1, l2, light, tint }, { spot = [25, 1], only } = {}) {
    if (!c) {
      const h = tint ?? spot[0], k = spot[1];
      return [
        { ground: ink(0.95, 0.008, h), hero: ink(0.16, 0.01, h), a: ink(0.68, 0.2 * k, h), b: ink(0.84, 0.01, h), mode: "multiply" },
        { ground: ink(0.15, 0.008, h), hero: ink(0.97, 0.005, h), a: ink(0.54, 0.21 * k, h), b: ink(0.34, 0.01, h), mode: "screen" },
        { ground: only ? ink(0.86, 0.02, h) : ink(0.7, 0.2 * k, h), hero: ink(0.14, 0.01, h), a: ink(0.76, 0.02, h), b: ink(0.9, 0.05 * k, h), mode: "multiply" },
        { ground: ink(0.29, 0.01, h), hero: ink(0.97, 0.005, h), a: ink(0.5, 0.2 * k, h), b: ink(0.33, 0.01, h), mode: "screen" },
      ];
    }
    const deep = (h) => (h > 82 && h < 128 ? 72 : h); // a dark yellow is olive; ochre is kinder
    // Yellows and limes only look like themselves when they're light.
    const field = (own, other, l) => (l > 0.6 || (own > 70 && own < 128)
      ? { ground: ink(clamp(l, 0.74, 0.85), 0.19 * c, own), hero: ink(0.21, 0.09 * c, other), a: ink(0.8, 0.17 * c, other), b: ink(0.87, 0.1 * c, own), mode: "multiply" }
      : { ground: ink(clamp(l, 0.35, 0.48), 0.21 * c, own), hero: ink(0.96, 0.05 * c, other), a: ink(0.44, 0.19 * c, deep(other)), b: ink(0.34, 0.13 * c, deep(own)), mode: "screen" });
    return [
      light < 0.38 && !only
        ? { ground: ink(0.13, 0.035 * c, h1), hero: ink(0.76, 0.2 * c, h1), a: ink(0.42, 0.18 * c, deep(h2)), b: ink(0.3, 0.11 * c, deep(h1)), mode: "screen" }
        : { ground: ink(0.94, 0.035 * c, h1), hero: ink(0.24, 0.1 * c, h2), a: ink(0.7, 0.2 * c, h1), b: ink(0.76, 0.18 * c, h2), mode: "multiply" },
      { ground: ink(0.2, 0.07 * c, h1), hero: ink(0.95, 0.05 * c, h2), a: ink(0.5, 0.22 * c, deep(h1)), b: ink(0.46, 0.2 * c, deep(h2)), mode: "screen" },
      field(h1, h2, only ? Math.max(l1, 0.7) : l1),
      only ? { ground: ink(clamp(l2, 0.34, 0.46), 0.2 * c, h2), hero: ink(0.96, 0.05 * c, h1), a: ink(0.44, 0.19 * c, deep(h1)), b: ink(0.36, 0.12 * c, deep(h2)), mode: "screen" } : field(h2, h1, Math.min(l2, 0.5)),
    ];
  }

  // When a song names a colour, the whole frame turns that colour: lightness, strength and hue of each.
  const DYES = { red: [0.54, 0.22, 27], blue: [0.5, 0.2, 258], green: [0.55, 0.16, 148], yellow: [0.88, 0.18, 98], pink: [0.76, 0.17, 353], purple: [0.45, 0.2, 300], orange: [0.72, 0.18, 55], gold: [0.8, 0.15, 85], silver: [0.83, 0.012, 250], white: [0.975, 0.004, 250], black: [0.1, 0.01, 270], grey: [0.62, 0.008, 250] };
  function dyed(name, base) {
    const [l, c, h] = DYES[name], light = l > 0.6, deep = h > 45 && h < 110 ? 50 : h, k = Math.max(c, 0.02);
    const w = light ? { ground: ink(l, c, h), hero: ink(0.2, Math.min(0.09, k), deep), a: ink(l > 0.9 ? 0.8 : l - 0.14, k * 1.05, deep), b: ink(Math.min(0.95, l + (l > 0.9 ? -0.07 : 0.07)), c * 0.7, h), mode: "multiply" }
      : { ground: ink(l, c, h), hero: ink(0.97, Math.min(0.04, k), h), a: ink(l < 0.2 ? 0.36 : l - 0.1, k * 0.95, h), b: ink(l < 0.2 ? 0.24 : l - 0.17, k * 0.8, h), mode: "screen" };
    // A song that's already that colour has nothing to turn into.
    const [x, y] = [rgb(w.ground), rgb(base.ground)];
    return Math.hypot(...x.map((v, i) => v - y[i])) < 70 ? null : { ...w, dye: name, hue: [h, c] };
  }

  /* ---------- The cover, as a halftone printing plate ---------- */

  function makePlate(img) {
    const N = 78, cell = 13, size = N * cell;
    const small = document.createElement("canvas");
    small.width = small.height = N;
    const s = small.getContext("2d", { willReadFrequently: true });
    s.drawImage(img, 0, 0, N, N);
    const { data } = s.getImageData(0, 0, N, N);
    const levels = [];
    for (let p = 0; p < data.length; p += 4) levels.push((0.3 * data[p] + 0.59 * data[p + 1] + 0.11 * data[p + 2]) / 255);
    const sorted = levels.slice().sort((a, b) => a - b);
    const lo = sorted[Math.floor(N * N * 0.03)], hi = Math.max(lo + 0.05, sorted[Math.floor(N * N * 0.97)]);
    // Dots stand for the dark parts on pale paper, and for the light parts on dark.
    const print = (negative) => {
      const plate = document.createElement("canvas");
      plate.width = plate.height = size;
      const g = plate.getContext("2d");
      g.beginPath();
      levels.forEach((v, i) => {
        const p = clamp((v - lo) / (hi - lo)), r = cell * 0.68 * Math.sqrt(negative ? p : 1 - p);
        const x = (i % N) * cell + cell / 2 + (Math.floor(i / N) % 2 ? cell / 4 : -cell / 4), y = Math.floor(i / N) * cell + cell / 2;
        if (r > 0.8) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); }
      });
      g.fill();
      return plate;
    };
    const plates = [], tinted = new Map();
    return (colour, dark = false) => {
      const key = colour + dark, k = dark ? 1 : 0;
      if (!tinted.has(key)) {
        const t = document.createElement("canvas");
        t.width = t.height = size;
        const h = t.getContext("2d");
        h.drawImage((plates[k] ??= print(dark)), 0, 0);
        h.globalCompositeOperation = "source-in";
        h.fillStyle = colour;
        h.fillRect(0, 0, size, size);
        tinted.set(key, t);
      }
      return tinted.get(key);
    };
  }

  const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
  const blend = (a, b, p) => { const x = rgb(a), y = rgb(b); return `#${x.map((v, i) => Math.round(lerp(v, y[i], p)).toString(16).padStart(2, "0")).join("")}`; };

  // The cover reduced to light and shade, printed between two colours.
  function duotone(img, size, dark, light) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d", { willReadFrequently: true }), lows = rgb(dark), highs = rgb(light);
    g.drawImage(img, 0, 0, size, size);
    const px = g.getImageData(0, 0, size, size), d = px.data;
    const shade = (k) => 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2];
    let lo = 255, hi = 0;
    for (let k = 0; k < d.length; k += 4) { const y = shade(k); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    for (let k = 0; k < d.length; k += 4) {
      const y = (shade(k) - lo) / Math.max(20, hi - lo);
      for (let n = 0; n < 3; n++) d[k + n] = lerp(lows[n], highs[n], y);
    }
    g.putImageData(px, 0, 0);
    return c;
  }

  // For songs without a cover, and the demo: a spinning-record sort of thing.
  function blankCover() {
    const c = document.createElement("canvas");
    c.width = c.height = 300;
    const g = c.getContext("2d");
    const sky = g.createLinearGradient(0, 0, 300, 300);
    sky.addColorStop(0, "#ffd23c"); sky.addColorStop(1, "#ff9d2e");
    g.fillStyle = sky; g.fillRect(0, 0, 300, 300);
    const ball = g.createRadialGradient(110, 100, 10, 150, 150, 125);
    ball.addColorStop(0, "#ff7ac0"); ball.addColorStop(1, "#5a1080");
    g.fillStyle = ball; g.beginPath(); g.arc(150, 150, 118, 0, TAU); g.fill();
    g.fillStyle = "#ffd23c"; g.beginPath(); g.arc(150, 150, 34, 0, TAU); g.fill();
    return c;
  }

  /* ---------- Type ---------- */

  const FLEX = [50, 75, 100, 125, 150]; // cuts of the same face, narrow to wide
  const FILES = {
    climate: "climate-crisis", bodoni: "bodoni-moda", playfair: "playfair-display", bowlby: "bowlby-one", elite: "special-elite",
    marker: "permanent-marker", fraktur: "unifrakturcook", slab: "alfa-slab-one", brush: "caveat-brush", jersey: "jersey-10", rubik: "rubik-mono-one",
    garamond: "cormorant-garamond", beanie: "reenie-beanie", pirata: "pirata-one", mania: "metal-mania", neon: "tilt-neon",
    grace: "covered-by-your-grace", gochi: "gochi-hand", abril: "abril-fatface", gothic: "league-gothic", holtwood: "holtwood-one-sc", bagel: "bagel-fat-one", vt: "vt323", unica: "unica-one",
    sixcaps: "six-caps", dela: "dela-gothic-one", faster: "faster-one", gravitas: "gravitas-one", instrument: "instrument-serif", newrocker: "new-rocker", pinyon: "pinyon-script", poiret: "poiret-one",
    rampart: "rampart-one", glitch: "rubik-glitch", wetpaint: "rubik-wet-paint", sedgwick: "sedgwick-ave-display", londrina: "londrina-solid", shoulders: "big-shoulders-display",
  };
  // Art direction by genre. Each song draws one cast: `loud` faces carry the words,
  // `voice` is for asides, `odd` turns up now and then.
  //   hits    how words arrive          knock   how hard they shake the frame, on a quick song
  //   drive   how much of that is left on a slow one (none unless given)
  //   ways    which colourways          odds    how likely each kind of scene is
  //   wipes   how scenes change         soft    seconds one scene takes to melt into the next
  //   spot    [hue, strength] of the accent for black and white covers      rest    what plays while nobody sings
  //   backdrop  what's behind the words (see BACKDROPS and grounds.js)      wear    how its print has aged: print, rough, wood or copy
  //   lift    what appears behind a chorus    gusto   how much words act out their meaning (1 unless given)
  // More genres are in styles/, with scenes of their own. On top of the above:
  //   life    how much letters keep moving once they've landed, 1 unless given
  //   scenes  scenes only it has               own     how likely those are      needs   other typefaces they use
  // What each genre's name is written in, and how big: some of these run small.
  const SIGNS = {
    haze: ["italiana", 1.12], heavy: ["fraktur", 1.15], neon: ["michroma", 0.82], street: ["sedgwick", 1.1], groove: ["shrikhand", 1.05], hush: ["beanie", 1.45],
    indie: ["grace", 1.35], punk: ["lacquer"], silk: ["yellowtail", 1.2], jazz: ["limelight", 1.02], country: ["rye"], retro: ["audiowide", 0.95], hyper: ["bagel", 1.08],
  };
  const MOODS = {
    pop: {
      name: "Pop", spot: [25, 1], backdrop: "dots",
      casts: [{ loud: ["any", "climate"], voice: "bodoni", odd: "monoton" }, { loud: ["slab", "chango"], voice: "brush", odd: "any" }, { loud: ["bowlby", "any"], voice: "playfair", odd: "marker" }, { loud: ["dela", "any"], voice: "instrument", odd: "rampart" }, { loud: ["unbounded", "sixcaps"], voice: "brush", odd: "rampart" }, { loud: ["londrina", "modak"], voice: "gochi", odd: "any" }],
      hits: ["slam", "slam", "stamp", "whip", "hurl", "punch", "flip", "rise", "swing", "plunge", "squash", "tumble", "launch"], knock: 1, shout: 0.55, ways: [0, 1, 2, 3],
      wipes: ["cut", "iris", "blinds", "side", "drop", "through", "pan", "lift", "stairs", "up", "tiles"], odds: {}, titles: ["crowd", "tunnel", "cutout", "ribbon", "columns", "wheel"], lift: "burst",
    },
    haze: {
      name: "Dreamy", spot: [265, 0.8], casts: [{ loud: ["garamond", "playfair"], voice: "italiana", odd: "jost" }, { loud: ["italiana", "bodoni"], voice: "garamond", odd: "jost" }, { loud: ["playfair", "jost"], voice: "garamond", odd: "italiana" }, { loud: ["instrument", "poiret"], voice: "pinyon", odd: "jost" }, { loud: ["sixcaps", "instrument"], voice: "italiana", odd: "poiret" }],
      hits: ["drift"], knock: 0, shout: 0, gusto: 0, ways: [1, 3], single: true, soft: 1.1, wipes: ["cut"], backdrop: "wash",
      only: { beam: 2.6, deep: 2.6, prism: 2.2, ripple: 1.8, bloom: 1, tide: 1, signs: 1.6, ink: 2.4, shadows: 0.8, swarm: 2, fogged: 2, strings: 2.4, contours: 2.4, sunpatch: 0.7, vellum: 0.8, aurora: 3, passing: 2.8, water: 2.4, slowturn: 2.6, eclipse: 2.2, helix: 1.8, inside: 1.8, spill: 1.8, banners: 1.4, lens: 1.4, flight: 1.2, flag: 1, mosaic: 0.8, downpour: 2.6, arena: 1.2 }, titles: ["beam", "aurora", "slowturn", "prism"], rest: "lull",
    },
    heavy: {
      name: "Heavy", spot: [27, 1], casts: [{ loud: ["fraktur", "any"], voice: "pirata", odd: "mania" }, { loud: ["mania", "bowlby"], voice: "marker", odd: "any" }, { loud: ["marker", "any"], voice: "elite", odd: "pirata" }, { loud: ["newrocker", "any"], voice: "lacquer", odd: "wetpaint" }, { loud: ["sixcaps", "bowlby"], voice: "elite", odd: "newrocker" }],
      hits: ["slam", "stamp", "hurl", "whip", "slam", "skid", "plunge", "plunge", "tumble"], knock: 1.8, drive: 0.7, shout: 0.7, tear: true, backdrop: "smoke", wear: "rough", drab: 0.55, ways: [1, 0, 1, 3], wipes: ["cut", "cut", "side", "through", "jaws", "down"],
      odds: { slam: 2.4, stack: 1.5, crowd: 1.2, march: 0.6, wheel: 0, murmur: 0.3, ribbon: 0, tunnel: 1.5, pile: 1.5, dominoes: 1.2, magnets: 0.6, elastic: 0.5, signs: 0.3, flaps: 0.4, lift: 0.7, swarm: 0.8, kaleido: 0.3, melt: 1.4, shatter: 2.6, crossword: 0.4, marquee: 0.3, stitched: 0.3, globe: 0.5 }, titles: ["crowd", "tunnel", "cutout", "columns"], lift: "burst",
    },
    neon: {
      name: "Electronic", spot: [330, 1], casts: [{ loud: ["jersey", "any"], voice: "michroma", odd: "monoton" }, { loud: ["climate", "michroma"], voice: "neon", odd: "jersey" }, { loud: ["neon", "any"], voice: "michroma", odd: "monoton" }, { loud: ["syne", "any"], voice: "michroma", odd: "glitch" }, { loud: ["unbounded", "faster"], voice: "neon", odd: "jersey" }, { loud: ["sixcaps", "syne"], voice: "michroma", odd: "any" }],
      hits: ["whip", "punch", "slam", "whip", "flip", "skid", "unfold", "launch", "unfold"], knock: 0.7, drive: 0.5, shout: 0.6, split: true, backdrop: "scan", ways: [1, 3], wipes: ["blinds", "drop", "through", "cut", "tiles", "stairs", "lift"],
      odds: { march: 3.5, echo: 1.6, wheel: 1.6, columns: 1.8, crowd: 0.6, murmur: 0.3, tunnel: 3, ribbon: 0.4, signs: 2, lift: 1.4, flaps: 1.3, magnets: 0.8, pile: 0.6, dominoes: 0.6, swarm: 2, kaleido: 1.8, melt: 1.1, shatter: 1, crossword: 0.7, marquee: 1.8, stitched: 0.1, globe: 1.4 }, titles: ["tunnel", "columns", "wheel", "march"], lift: "grid",
    },
    street: {
      name: "Hip-hop", spot: [95, 0.9], casts: [{ loud: ["anton", "any"], voice: "marker", odd: "fraktur" }, { loud: ["any", "bowlby"], voice: "marker", odd: "anton" }, { loud: ["shoulders", "bungee"], voice: "sedgwick", odd: "pirata" }, { loud: ["sixcaps", "any"], voice: "marker", odd: "sedgwick" }, { loud: ["dela", "anton"], voice: "sedgwick", odd: "fraktur" }],
      hits: ["slam", "stamp", "stamp", "punch", "skid", "rise", "plunge", "tumble"], knock: 1.35, drive: 0.6, shout: 0.85, backdrop: "paste", raps: true, ways: [1, 2, 0, 2], wipes: ["cut", "pan", "cut", "drop", "up", "down", "jaws"],
      odds: { slam: 2.6, chase: 1.8, stack: 1.3, wheel: 0, murmur: 0.2, ribbon: 0, cutout: 2.2, signs: 1.5, pile: 1.4, lift: 1.3, dominoes: 1.2, magnets: 0.7, elastic: 0.8, flaps: 0.6, swarm: 0.6, kaleido: 0.3, melt: 1.2, shatter: 1.6, crossword: 1.2, marquee: 1.4, stitched: 0.7, globe: 0.8, bars: 3 }, titles: ["cutout", "crowd", "tunnel", "columns"], lift: "poster",
    },
    groove: {
      name: "Groovy", spot: [55, 0.9], casts: [{ loud: ["shrikhand", "chango"], voice: "playfair", odd: "monoton" }, { loud: ["chango", "monoton"], voice: "brush", odd: "shrikhand" }, { loud: ["modak", "gravitas"], voice: "playfair", odd: "shrikhand" }, { loud: ["gravitas", "any"], voice: "yellowtail", odd: "rampart" }],
      hits: ["hurl", "punch", "whip", "stamp", "swing", "swing", "rise", "squash", "launch", "squash"], knock: 0.5, drive: 0.35, shout: 0.2, sway: true, backdrop: "rings", ways: [2, 0, 3, 2], wipes: ["iris", "iris", "side", "twist", "up"],
      odds: { wheel: 4.5, chase: 1.3, march: 1.4, echo: 1.4, slam: 0.4, ribbon: 5, tunnel: 0.4, elastic: 1.8, magnets: 1.3, dominoes: 1.3, pile: 0.8, signs: 0.6, flaps: 0.4, lift: 0.4, swarm: 0.8, kaleido: 2.4, melt: 2.2, shatter: 0.3, crossword: 0.8, marquee: 1.6, stitched: 0.9, globe: 2 }, titles: ["ribbon", "wheel", "crowd", "cutout"],
    },
    hush: {
      name: "Quiet", spot: [70, 0.35], rest: "lull", casts: [{ loud: ["garamond", "beanie"], voice: "garamond", odd: "beanie" }, { loud: ["elite", "beanie"], voice: "elite", odd: "garamond" }, { loud: ["italiana", "garamond"], voice: "beanie", odd: "italiana" }, { loud: ["instrument", "grace"], voice: "elite", odd: "pinyon" }, { loud: ["poiret", "instrument"], voice: "beanie", odd: "garamond" }],
      backdrop: "pane", hits: ["drift"], knock: 0, shout: 0, gusto: 0.6, ways: [0, 0, 2], single: true, soft: 0.6, wipes: ["cut"],
      only: { page: 1, murmur: 0.6, stitched: 1, ink: 0.7, fogged: 1.2, vellum: 1.4, emboss: 1.5, mobile: 1.5, sunpatch: 1.4, typed: 1.2, strings: 0.7, banners: 1.9, water: 2, passing: 1.8, spill: 1.6, flag: 1.6, cascade: 1.6, slowturn: 1.4, lens: 1, eclipse: 0.9, mosaic: 1.1, downpour: 1.7, arena: 0.8 }, titles: ["emboss", "banners", "water", "page"], needs: ["elite"],
    },
  };

  // Styles made for one song (see songs/). On top of the above:
  //   match   (title, artists) => is this the song?     inks     its own colourways
  //   scenes  scenes only it has                        script   ({ lines, roll, duration, tall }) => every shot, in order
  const DRESS = {};
  /** A genre as it looks for a song with this vibe. */
  function dressed(mood, vibe, genre) {
    const d = DRESS[vibe];
    if (!d || isTailored(mood)) return mood;
    // One vibe takes the genre somewhere else altogether. The genre keeps its lettering and its pace.
    if (d.world) return d.world(mood, genre);
    const m = { ...mood, knock: mood.knock * d.knock }, by = (list) => Object.fromEntries(Object.entries(list).map(([k, v]) => [k, v * (d.odds[k] ?? 1)])), has = (k) => SCENES[k] || (mood.scenes && mood.scenes[k]);
    // Some genres are a world of their own. The vibe picks among what's in it, and leaves the scenery alone.
    if (mood.only) return { ...m, only: by(mood.only), manner: d.manner };
    m.odds = { ...Object.fromEntries(Object.entries(d.odds).filter(([k]) => has(k))), ...by(mood.odds || {}) };
    if (mood.own) m.own = by(mood.own);
    if (d.manner) { m.manner = d.manner; } // the words act it out, and nothing's put behind them
    else m.backdrop = typeof d.air === "function" ? (g, env, t, jolt) => d.air(g, env, t, clamp(jolt + (env.chorus ? 0.45 : 0))) : d.air;
    if (!d.lift) m.lift = null; // the air swells for a chorus by itself
    if (d.ways) m.ways = d.ways;
    if (d.sway) m.sway = true;
    return m;
  }

  // Complete looks, see looks.js. A song gets the one that's nearest to it (see mind.js), unless you've taken against it.
  // Songs that are much alike would all end up in the same one, so a song's own number has a small say too.
  const LOOKS = {};
  function looksFor(genre, mood, vibe, key, about = {}) {
    if (isTailored(mood) || mood.world) return [null];
    const M = window.Mind, at = about.at || M.about({ genre, fit: vibe ? { [vibe]: 1 } : null }), roll = dice(hash(`look ${key}`));
    const wide = !mood.only && genre !== "haze" ? 0.12 : 0; // a loud genre may borrow a look it isn't listed for, if it's a very good match
    const worth = (id, gate) => gate ** 0.32 * M.lookNear(at, id, genre) ** 1.5 * M.taste(about.taste, `look:${id || "own"}`, at) * (0.8 + 0.4 * roll());
    const list = [[null, 0.68 * worth(null, 1)]]; // where a song is depends on its genre too, which flatters the genre's own
    for (const [id, k] of Object.entries(LOOKS)) {
      const gate = k.genres[genre] || (k.genres.hush ? 0 : wide), feel = about.fit ? Object.entries(about.fit).reduce((t, [v, p]) => t + p * (k.vibes[v] ?? 0.12), 0) : vibe ? k.vibes[vibe] ?? 0.12 : 1, w = worth(id, gate * feel);
      if (gate * feel > 0.03) list.push([id, w]);
    }
    return list.sort((a, b) => b[1] - a[1]).map(([id]) => id);
  }
  function styled(mood, k) {
    const m = { ...mood, look: k, backdrop: k.backdrop, lift: mood.lift === "burst" || mood.lift === "grid" ? "burst" : null, tear: false, split: false };
    for (const f of ["casts", "wear", "wipes", "sway", "shout"]) if (f in k) m[f] = k[f];
    if (k.hits && mood.knock > 0) m.hits = k.hits;
    if (k.needs) m.needs = [...(mood.needs || []), ...k.needs];
    if (k.odds && mood.only) m.only = Object.fromEntries(Object.entries(mood.only).map(([n, v]) => [n, v * (k.odds[n] ?? 1)]));
    if (k.odds && !mood.only) m.odds = { ...mood.odds, ...Object.fromEntries(Object.entries(k.odds).map(([n, v]) => [n, v * ((mood.odds || {})[n] ?? 1)])) };
    return m;
  }

  const isTailored = (m) => typeof m.match === "function";

  const loaded = new Map();
  function loadFace(family, file) {
    if (!loaded.has(family)) {
      const face = new FontFace(family, `url("vendor/fonts/${file}.woff2")`);
      loaded.set(family, face.load().then((f) => document.fonts.add(f)).catch(() => { loaded.delete(family); })); // the next song asks again
    }
    return loaded.get(family);
  }
  const loadCast = (cast, more = []) => Promise.all([
    ...FLEX.map((w) => loadFace(`any${w}`, `any${w}`)), loadFace("signs", "signs"),
    ...[...cast.loud, cast.voice, cast.odd, ...more].filter((f) => f && f !== "any").map((f) => loadFace(f, FILES[f] || f)),
  ]);

  const EM = 200; // everything is measured at this size, then scaled
  const FALLBACK = `"Anybody", "Hiragino Sans", "Noto Sans CJK JP", "Noto Sans", system-ui, sans-serif`;
  const ruler = document.createElement("canvas").getContext("2d");
  const fontOf = (family) => (family === "plain" ? `800 ${EM}px ${FALLBACK}` : `${EM}px "${family}", ${FALLBACK}`);
  const JOINED = /[\u0590-\u109f\u1780-\u17ff\u200d]/; // scripts whose letters can't be pulled apart
  const RTL = /[\u0590-\u08ff\ufb1d-\ufefc]/;
  // The same few words come up on every frame, so what they're made of is remembered.
  const splitter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null, spelt = new Map();
  function graphemes(s) {
    let all = spelt.get(s);
    if (!all) { if (spelt.size > 4000) spelt.clear(); spelt.set(s, (all = Object.freeze(splitter ? [...splitter.segment(s)].map((x) => x.segment) : Array.from(s)))); }
    return all;
  }

  // A word as it's sung ("ruuuun"), which can be longer than how it's written.
  // An accent can be stored as a letter of its own, which no typeface here knows about.
  const says = (w) => { const s = w.sung ?? w.text; return /[\u0300-\u036f]/.test(s) ? s.normalize("NFC") : s; };
  // Characters that stand upright when a line of them runs down the page, and the marks among them that lie down with it.
  const UPRIGHT = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}ー々〜、。！？!?…・「」『』（）\s]+$/u, LYING = /^[ー〜…「」『』（）、。]$/u;
  /** What the show makes of the lines: a dash on its own isn't a word, and on a phone a very long word comes in pieces, broken after a vowel where it can be. */
  const whole = (w) => w.part || w.text; // the word as it was, before a narrow screen broke it in two
  /** The word that's meant, for spelling it out or telling lines apart: the listener's own if they corrected it, but as it's written if it was only drawn out. */
  function meant(w) {
    if (w.part || !w.yours || w.sung == null) return w.part || w.text;
    if (!w.run) return w.sung;
    const [at, more] = w.run, like = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""), short = [more, more - 1].map((n) => w.sung.slice(0, at) + w.sung.slice(at + n)).find((s) => like(s) === like(w.text));
    return short === undefined ? w.sung : w.text;
  }
  function readable(lines, tall) {
    const bare = (w) => !/[\p{L}\p{N}\p{S}\p{Extended_Pictographic}&@#%*♪]/u.test(w.text);
    return lines.map((l) => {
      let words = l.words || [];
      if (words.some(bare) && !words.every(bare)) words = words.filter((w) => !bare(w));
      if (tall) words = words.flatMap((w) => {
        const said = says(w), s = graphemes(said), n = s.length < 14 || w.run || JOINED.test(said) || UPRIGHT.test(said) ? 1 : Math.ceil(s.length / 12);
        if (n < 2) return w;
        const cuts = [0];
        for (let i = 1; i < n; i++) { const near = Math.round((s.length * i) / n); cuts.push([0, 1, -1, 2, -2].map((d) => near + d).find((k) => /[aeiouyäöüáéíóú]/i.test(s[k - 1]) && !/[aeiouyäöüáéíóú]/i.test(s[k])) ?? near); }
        return cuts.map((c, i) => { const e = cuts[i + 1] ?? s.length, len = w.end - w.start, { act, sung, over, ...own } = w; return { ...own, part: said, ...(over !== undefined && { over: (over * (e - c)) / s.length }), text: s.slice(c, e).join(""), start: w.start + (len * c) / s.length, end: w.start + (len * e) / s.length, space: i === n - 1 ? w.space : false }; });
      });
      return words === l.words ? l : { ...l, words };
    });
  }
  /** How long after its word starts letter `k` of `says(w)` arrives. The extra ones keep coming while the note is held. */
  function lag(w, k) {
    const over = w.over || 0, all = over || w.run ? graphemes(says(w)).length : 0;
    if (!w.run) return over ? (over * Math.min(k, all - 1)) / Math.max(1, all - 1) : 0;
    const [at, n] = w.run, held = w.end - w.start, quick = Math.max(Math.min(0.12, held * 0.15), (over * at) / all), drawn = Math.max(quick, Math.min(held * 0.72, held - 0.12));
    if (k < at) return (quick * k) / at;
    return k < at + n ? quick + ((drawn - quick) * (k - at + 1)) / (n + 1) : drawn + Math.max(0.03, Math.min(over / all, (held * 0.96 - drawn) / Math.max(1, all - at - n))) * Math.min(over ? all : 4, k - at - n);
  }
  /** Letters that come one at a time also take their time landing. */
  const flying = (w) => (w.over ? clamp((w.over / Math.max(1, graphemes(says(w)).length - 1)) * 1.6, FLIGHT, 0.34) : FLIGHT);

  // The narrow cuts are drawn to stand shoulder to shoulder, and once they're stretched to fill a screen they merge.
  // So letters get some air, in ems, and words a gap you can see. Films made for one song were set by eye and keep theirs.
  const AIRY = { any50: 0.055, any75: 0.03, any100: 0.012, anton: 0.012, climate: 0.012 };
  let airy = true;
  const trackOf = (family, s) => (airy && !JOINED.test(s) ? (AIRY[family] || 0) * EM : 0);
  // Where each letter of `s` goes. Measured once, since it's wanted on every frame.
  function spots(g, cut, s) {
    const known = (cut.spots ||= new Map());
    if (!known.has(s)) { let run = ""; known.set(s, graphemes(s).map((c, i) => { const dx = g.measureText(run).width + cut.track * i; run += c; return [c, dx]; })); }
    return known.get(s);
  }
  const spaceOf = (family) => (airy && family !== "plain" ? Math.max(0, 0.27 * EM - ruler.measureText(" ").width) : 0);

  // A few words set in one face. Whole words move together; only long notes spell themselves out.
  function setIn(family, words, shout) {
    ruler.font = fontOf(family);
    const parts = [], track = trackOf(family, words.map(says).join("")), space = spaceOf(family), size = (s) => (track ? graphemes(s).length : 0);
    let text = "", pad = 0;
    words.forEach((w, i) => {
      const word = shout ? says(w).toUpperCase() : says(w);
      const held = w.end - w.start;
      const x0 = ruler.measureText(text).width + pad, wide = ruler.measureText(word).width + track * Math.max(0, size(word) - 1);
      const slow = w.over > 0.08, long = w.over === undefined ? held > 0.9 || Boolean(w.run) : slow || Boolean(w.run), fly = flying(w);
      const bits = (long || w.act) && !JOINED.test(word) ? graphemes(word) : [word];
      const spread = long ? Math.min(held * 0.35, 0.45) : 0;
      bits.forEach((s, k) => {
        const x = ruler.measureText(text).width + pad, late = w.run || slow ? lag(w, k) : w.over === undefined ? (spread * k) / bits.length : 0;
        text += s; pad += track * size(s);
        const p = { s, x, span: held, w: ruler.measureText(s).width + track * Math.max(0, size(s) - 1), t: w.start + late, mid: long && bits.length > 1 ? null : x0 + wide / 2 };
        if (w.act) p.act = { play: w.act === "own" ? null : w.act === "mark" ? moveFor(w.move) : ACTS[w.act], level: w.level || 0, k, n: bits.length, held, gusto: w.gusto, late, r: (hash(word + k) % 997) / 997, off: (x + p.w / 2 - x0 - wide / 2) / EM };
        if (slow) { p.fly = fly; p.trail = i > 0 || k > 0; }
        if (w.over === 0) p.whole = true;
        if (w.run && k >= w.run[0]) p.trail = true;
        if (held > 0.5 && (!w.act || w.star || window.Sense.EVERYDAY.has(w.act))) p.reach = { start: w.start, held, by: (w.act ? 0.2 : 0.42) * clamp((held - 0.5) / 1.6) };
        parts.push(p);
      });
      if (w.space && i < words.length - 1) { text += " "; pad += space; }
    });
    for (const p of parts) p.mid ??= p.x + p.w / 2;
    const m = ruler.measureText(text);
    const l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight + pad - track, a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent;
    return { font: fontOf(family), text, track, loose: pad > 0, parts, l, a, w: Math.max(1, l + r), h: Math.max(1, a + d), slow: words.some((w) => w.over > 0.08), done: words.some((w) => w.act) ? Infinity : Math.max(...parts.map((p) => p.t)) + SETTLE };
  }

  // A poster lockup: small words stacked as high as the capitals, next to the big ones.
  function lockUp(family, words, shout) {
    const runs = [];
    for (const w of words) { const cur = runs[runs.length - 1]; if (cur && cur.tuck === Boolean(w.tuck)) cur.words.push(w); else runs.push({ tuck: Boolean(w.tuck), words: [w] }); }
    for (const r of runs) if (!r.tuck) r.cut = setIn(family, r.words, shout);
    const a = Math.max(...runs.map((r) => (r.cut ? r.cut.a : 0))), d = Math.max(0, ...runs.map((r) => (r.cut ? r.cut.h - r.cut.a : 0)));
    const parts = [], track = trackOf(family, words.map(says).join(""));
    let x = 0, done = 0;
    runs.forEach((r, i) => {
      if (i) x += EM * 0.09;
      if (r.cut) {
        for (const p of r.cut.parts) parts.push({ ...p, x: p.x + x + r.cut.l, mid: p.mid + x + r.cut.l });
        x += r.cut.w; done = Math.max(done, r.cut.done);
        return;
      }
      ruler.font = fontOf(family);
      // A small "I" passes for an apostrophe, so it stands as tall as its neighbours.
      const n = r.words.length, upright = n === 1 && /^i$/i.test(r.words[0].text), step = a / (upright ? 1 : Math.max(2, n));
      const set = r.words.map((w) => { const s = shout ? says(w).toUpperCase() : says(w), m = ruler.measureText(s); return { w, s, m, wide: Math.max(1, m.actualBoundingBoxLeft + m.actualBoundingBoxRight + track * (graphemes(s).length - 1)) }; });
      // A lone one sits up by the capitals before a word, or down on the line after it.
      const first = n === 1 && i && !upright ? 1 : 0, rows = set.map((o) => Math.min((step * 0.88) / Math.max(EM * 0.5, o.m.actualBoundingBoxAscent), (EM * 1.5) / o.wide));
      const col = Math.max(...set.map((o, k) => o.wide * rows[k]));
      set.forEach((o, k) => {
        const s = rows[k], left = x + (i ? 0 : col - o.wide * s) + o.m.actualBoundingBoxLeft * s;
        parts.push({ s: o.s, x: left, w: o.wide * s, t: o.w.start, mid: left + (o.wide * s) / 2, k: s, y: -a + step * (k + first) + o.m.actualBoundingBoxAscent * s + (first ? step - o.m.actualBoundingBoxAscent * s : 0) });
        done = Math.max(done, o.w.start + SETTLE);
      });
      x += col;
    });
    return { font: fontOf(family), text: null, track, parts, l: 0, a, w: Math.max(1, x), h: Math.max(1, a + d), slow: runs.some((q) => q.cut && q.cut.slow), done };
  }

  /** How tall held words have stretched by time t, as a multiple of their usual height. They grow upwards from the line they stand on. */
  const grown = (type, t) => type.cuts[0].parts.reduce((m, l) => Math.max(m, reachOf(l, t, 0)), 1);
  /** The tallest they'll get. */
  const tallest = (type) => 1 + life * 1.12 * type.cuts[0].parts.reduce((m, l) => Math.max(m, l.reach ? l.reach.by : 0), 0);

  /** How much smaller a word has to be set for its own move to stay on a `W` by `H` screen for as long as it's sung.
   *  The first moments are let off, unless it has to hold `from` an earlier one. */
  function roomFor({ cut, w, h }, W, H, from = 0.12) {
    const kx = w / cut.w, ky = h / cut.h, up = cut.a * 0.45, x0 = cut.l - cut.w / 2, y0 = cut.a - cut.h / 2; let far = 1;
    for (const l of cut.parts) if (l.act) for (let i = 0, n = from < 0.12 ? 14 + Math.ceil(l.act.held / 0.02) : 14; i <= n; i++) {
      const u = from + (l.act.held * i) / n, [ax, ay, turn, sx, sy, seen] = perform(l.act, u); if (seen < 0.5) continue;
      const c = Math.cos(turn), s = Math.sin(turn), tall = l.reach ? 1 + l.reach.by * 1.12 * out(u / l.reach.held) : 1;
      for (const x of [-l.w / 2, l.w / 2]) for (const y of [up - cut.a * tall, up + cut.h - cut.a]) {
        const X = (l.x + l.w / 2 + ax * EM + c * sx * x - s * sy * y + x0) * kx, Y = (ay * EM - up + s * sx * x + c * sy * y + y0) * ky;
        far = Math.max(far, Math.abs(X) / (W * 0.455), Math.abs(Y) / (H * 0.44));
      }
    }
    return Math.max(0.5, 1 / far);
  }

  // The same words in a face; flexible faces keep every cut and choose per shape.
  // What the typefaces can draw. All of them were cut down to western European letters, and two have no œ.
  const FOREIGN = /[^\u0000-\u00ff\u0152\u0153\u2010-\u2026]/, NO_OE = new Set(["italiana", "signs"]);
  const beyond = (words, face, shout) => { const s = words.map(says).join(""); return FOREIGN.test(shout ? s.toUpperCase() : s) || (NO_OE.has(face) && /[œŒ]/.test(s)); };
  function setType(words, face, shout) {
    const text = words.map(says).join("");
    const plain = beyond(words, face, shout);
    // Small words are measured against the big ones beside them, so a row of nothing but small ones is set like any other.
    const set = words.some((w) => w.tuck) && !words.every((w) => w.tuck) ? lockUp : setIn;
    const cuts = plain ? [set("plain", words, shout && /^[\p{Script=Latin}\p{Script=Common}]+$/u.test(text) && !/[ıİğşĞŞ]/.test(text))] : face === "any" ? FLEX.map((w) => set(`any${w}`, words, shout)) : [set(face, words, shout)];
    return {
      words, cuts, text,
      start: words[0].start, end: words[words.length - 1].end,
      held: Math.max(...words.map((w) => w.end - w.start)),
      // The cut needing the least distortion to become `ratio` times wider than tall.
      cut(ratio) {
        let best = cuts[0], miss = Infinity;
        for (const c of cuts) { const m = Math.abs(Math.log((c.w / c.h) / ratio)); if (m < miss) { best = c; miss = m; } }
        return best;
      },
    };
  }

  // How words arrive. They set off early and speed up, so contact falls exactly on the beat.
  // `far` runs from 1 (just launched) to 0 (contact). -> [dx, dy in ems, turn, scaleX, scaleY]
  const FLIGHT = 0.1, SETTLE = 0.3;
  const ENTER = {
    slam: (far) => [0, 0, 0, 1 + 1.3 * far, 1 + 1.3 * far],
    stamp: (far) => [0, -1.5 * far, 0, 1, 1 + 0.5 * far],
    whip: (far) => [2.2 * far, 0, 0, 1 + 1.2 * far, 1 - 0.3 * far],
    hurl: (far) => [-1.2 * far, 0.7 * far, -0.9 * far, 1 + 0.8 * far, 1 + 0.8 * far],
    punch: (far) => [0, 0, 0, 1 - far, 1 - far],
    drift: (far) => [0, 0.5 * far, 0.3 * far, 1, 1],
    flip: (far) => [0, -0.35 * far, 0, Math.cos(far * Math.PI * 1.5), 1 + 0.25 * far], // over like a card
    rise: (far) => [0, 1.7 * far, 0, 1 - 0.45 * far, 1 + 1.1 * far], // up from under the line, stretched
    swing: (far) => [-0.7 * far, -1.1 * far, 1.35 * far, 1, 1], // round on a hinge
    skid: (far) => [-2.4 * far, 0, 0.16 * far, 1 + 0.9 * far, 1 - 0.35 * far], // in low from the left
    plunge: (far) => [0, -3.4 * far, 0, 1 - 0.3 * far, 1 + 1.5 * far], // from off the top, stretched by the speed
    launch: (far) => [0, 3.4 * far, 0, 1 - 0.3 * far, 1 + 1.5 * far], // the same from underneath
    tumble: (far) => [-0.9 * far, -1.8 * far, -2.7 * far, 1 + 0.5 * far, 1 + 0.5 * far], // end over end
    squash: (far) => [0, 0.35 * far, 0, 1 + 1.7 * far, 1 - 0.93 * far], // flat on the line, then up
    unfold: (far) => [0, 0, 0, 1 - 0.96 * far, 1 + 0.8 * far], // a sliver that opens
  };

  const { ACTS } = window.Moves;
  let ownMove = null, pulse = 0.5; // the one made for this song, and how long its beat is
  const marked = new Map(); // and the ones made for single words of it
  function moveFor(word) { if (!marked.has(word)) marked.set(word, window.Moves.compose(hash(`${markedFor}/${word}`), markedCalm)); return marked.get(word); }
  let markedFor = "", markedCalm = false;
  const perform = ({ play, k, n, held, gusto, late, r, off, level }, since) => {
    const p = (play || ownMove || ACTS.jump)(Math.max(0, since + late), k, n, held, r, off, level, beat ? beat.period : pulse);
    return gusto === 1 ? p : p.map((v, i) => (i < 3 ? v * (window.Moves.WHOLE.has(play) ? 1 : gusto) : v));
  };

  // Nothing goes from moving to parked. A word's letters touch down one after another, each springs back in its own
  // time, and afterwards a slow swell keeps running through them. `life` is how much (none when motion is reduced),
  // `now` the moment being drawn.
  const REST = 0.9;
  let life = 1, now = 0;
  // Active only inside the live scene pass. Never dress a texture, a mask,
  // a still, or an authored film with the shared lettering treatments.
  let liveInk = null;
  // What the song's vibe does to words in any scene: a sung one loses its grip (sink), or they all hop on the beat (jostle).
  let manner = null;
  const own = (x) => { const v = Math.sin(x * 12.9898) * 43758.5453; return v - Math.floor(v); };
  function lettersOf(cut, l) {
    if (l.set) return l.set;
    const s = JOINED.test(l.s) ? [l.s] : graphemes(l.s), z = l.k || 1;
    ruler.font = cut.font;
    let run = "";
    const n = s.length, long = Math.min(0.075, n * 0.016);
    return (l.set = s.map((c, i) => { const x = ruler.measureText(run).width * z; run += c; const wide = ruler.measureText(run).width * z - x; return { s: c, x: l.x + x + (cut.track || 0) * i * z + wide / 2, wide: wide / z, late: n > 1 && !l.whole ? (long * i) / (n - 1) : 0, side: i % 2 ? 1 : -1 }; }));
  }
  /** How far along something is that starts at 0 and springs to 1, `u` seconds in. */
  const spring = (u, speed = 15, fade = 0.17) => (u <= 0 ? 0 : 1 - Math.exp(-u / fade) * Math.cos(u * speed));
  /** Every word gives things a push; this is how far they've swung, about -1 to 1. */
  const sway = (words, t, fade = 0.32, speed = 11) => { let v = 0; for (let i = 0; i < words.length; i++) { const u = t - words[i].start; if (u > 0 && u < fade * 6) v += (i % 2 ? -1 : 1) * Math.exp(-u / fade) * Math.sin(u * speed); } return v * life; };

  /** How much taller a held word has grown by `t`. */
  const reachOf = (l, t, along) => { const v = l.reach ? t - l.reach.start : 0; return v > 0 && v < l.reach.held + 1.5 ? 1 + life * l.reach.by * out(v / l.reach.held) * Math.exp(-Math.max(0, v - l.reach.held) / 0.22) * (1 + 0.12 * Math.sin(v * 5 - along)) : 1; };

  // Draw a cut so its ink is centred on 0,0 and measures w by h.
  // `landed` leaves out words still in the air. Scenes that move a finished row themselves draw it at the end of
  // time (1e9) and pass the real one as `held`, so the extra letters of a long note still come as they're sung.
  // Scenes that hurry the letters along pass the real time as `acting`, so what the word does keeps the singer's pace.
  function draw(g, cut, w, h, t, enter, { stroke = 0, landed = false, held = t, still = false, acting = t } = {}) {
    if (cut.slow && Math.min(t, held) >= 1e8) {
      if (baking) spellOn(g, cut, w, h);
      else if (g.canvas === surface) held = now; // finished lettering that's drawn afresh each frame can simply wait for its letters
    }
    // 1 when the line runs down the page, -1 when it runs up, for lettering that should then stand rather than lie.
    let down = 0;
    if (cut.upright ??= UPRIGHT.test(cut.text || cut.parts.map((p) => p.s).join(""))) { const m = g.getTransform(), lie = m.b / (Math.hypot(m.a, m.b) || 1); down = Math.abs(lie) > 0.9 ? Math.sign(lie) : 0; }
    g.save();
    g.scale(w / cut.w, h / cut.h);
    g.translate(cut.l - cut.w / 2, cut.a - cut.h / 2);
    g.font = cut.font;
    g.textBaseline = "alphabetic";
    if (stroke) { g.lineWidth = stroke; g.lineJoin = "round"; }
    const ink = surface && g.canvas === surface && !still && !baking && life && t < 1e8 ? liveInk : null;
    if (ink && !stroke && h >= 22 && !down) window.Effects.coat(g, ink, cut.a, now);
    const print = (s, x, y) => (stroke ? g.strokeText(s, x, y) : g.fillText(s, x, y));
    const put = !cut.track ? print : (s, x, y) => { for (const [c, dx] of spots(g, cut, s)) print(c, x + dx, y); };
    if (Math.min(t, held) >= cut.done && cut.text !== null && !life && !cut.loose && !down) put(cut.text, 0, 0);
    else {
      const fx = ENTER[enter] || ENTER.slam, soft = enter === "drift", swell = life * (soft ? 1.3 : 1), up0 = cut.a * 0.45;
      for (const l of cut.parts) {
        const since = (l.trail ? held : t) - l.t, flight = Math.max(soft ? 0.3 : FLIGHT, l.fly || 0), z = l.k || 1;
        if (since <= -flight || (landed && since < 0 && !soft)) continue;
        // Short syllables travel less. Their last letter must arrive with
        // their first, even if the next word follows immediately.
        const weight = ink ? clamp((l.span ?? .36) / .34, .38, 1) : 1;
        const act = !down && t < 1e8 && l.act; // a word that's printed on something stays put
        if (act || (!life && !down)) {
          if (since >= SETTLE && !act) {
            if (l.k) { g.save(); g.translate(l.x, l.y); g.scale(l.k, l.k); put(l.s, 0, 0); g.restore(); } else put(l.s, l.x, 0);
            continue;
          }
          const gone = 1 + since / flight; // 0 at launch, 1 at contact
          const pose = ink && window.Effects.pose(enter, since, flight, 1, weight);
          const [dx, dy, turn, sx, sy] = pose || fx(since < 0 ? (soft ? 1 - out(gone) : 1 - gone ** 2.2) : 0);
          // On contact the word flattens, rebounds and settles.
          const give = pose ? pose[7] : since >= 0 && since < SETTLE && !soft ? 0.2 * Math.exp(-since / 0.07) * Math.cos(since * 30) : 0, up = up0 * z;
          g.save();
          if (pose) g.globalAlpha *= pose[8];
          g.translate(l.mid + dx * EM, (dy + (pose ? pose[5] : 0)) * EM - up + (l.y || 0));
          g.rotate(turn + (pose ? pose[6] : 0));
          g.scale(sx * (1 + give), sy * (1 - give));
          if (act) {
            const own = l.x + l.w / 2, [ax, ay, at, asx, asy, seen] = perform(l.act, acting - l.t);
            g.translate(own - l.mid + ax * EM, ay * EM);
            g.rotate(at); g.scale(asx, asy);
            { const f = reachOf(l, t, 0); if (f !== 1) { g.translate(0, up); g.scale(1, f); g.translate(0, -up); } }
            g.globalAlpha *= seen;
            put(l.s, l.x - own, up);
          } else if (l.k) { g.scale(l.k, l.k); put(l.s, (l.x - l.mid) / l.k, up / l.k); }
          else put(l.s, l.x - l.mid, up);
          g.restore();
          continue;
        }
        for (const c of lettersOf(cut, l)) {
          const u = ink ? since : since - c.late;
          if (u <= -flight || (landed && u < 0 && !soft)) continue;
          let dx = 0, dy = 0, turn = 0, sx = 1, sy = 1, hop = 0, tip = 0, give = 0;
          let alpha = 1;
          if (ink && u < REST) {
            // Stagger the response, never the spelling.
            const age = u < 0 ? u : Math.max(0, u - c.late * weight * .6);
            [dx, dy, turn, sx, sy, hop, tip, give, alpha] = window.Effects.pose(enter, age, flight, c.side, weight);
          } else if (u < 0) { const gone = 1 + u / flight; [dx, dy, turn, sx, sy] = fx(soft ? 1 - out(gone) : 1 - gone ** 2.2); }
          else if (u < REST && !soft) { const f = Math.exp(-u / 0.13); give = 0.24 * Math.exp(-u / 0.085) * Math.cos(u * 25); hop = -0.075 * f * Math.sin(u * 21); tip = 0.075 * f * Math.sin(u * 17) * c.side; }
          const calm = soft ? clamp((u + 0.3) / 0.9) : clamp((u - 0.05) / 0.7), roll = c.x / EM * 1.05 - (still ? 0 : rhythm(now)); // `still`: the same pose every time, for what's cut out in layers
          hop += 0.021 * swell * calm * Math.sin(roll); tip += 0.019 * swell * calm * Math.cos(roll + 1);
          // A held word keeps growing for as long as it's sung, and lets go when the voice does.
          const reach = reachOf(l, t, c.x / EM);
          if (manner && ink && life) {
            if (manner === "sink") { const v = t - l.t - (l.span ?? 0.36) - 0.1; if (v > 0) { const e = 1 - Math.exp(-v / 0.9), r = own(c.x); hop += e * (0.03 + 0.08 * r); tip += e * 0.3 * (own(c.x + 7) - 0.5); } }
            else if (u > 0) { let each = pulse; while (each < 0.42) each *= 2; const n = beat ? window.Beat.count(beat, now) : now / each, v = n - Math.floor(n), on = clamp(u / 0.4); hop -= 0.3 * v * (1 - v) * on * (0.55 + 0.45 * own(l.mid)); give += 0.1 * Math.exp(-14 * v) * on; }
          }
          const up = up0 * z, across = (x) => (down < 0 ? cut.w - 2 * cut.l - x : x), mid = across(l.mid);
          g.save();
          if (alpha !== 1) g.globalAlpha *= alpha;
          g.translate(mid + dx * EM, dy * EM - up + (l.y || 0));
          if (turn) g.rotate(turn);
          g.scale(sx, sy);
          // Squashed from the feet up, so it lands on its line.
          g.translate(across(c.x) - mid, up + hop * EM * z); g.rotate(tip); g.scale((1 + give) * z, (1 - give) * z * reach);
          if (down) { const lies = LYING.test(c.s); if (!lies || down < 0) { g.translate(0, -0.38 * EM); g.rotate(lies ? Math.PI : (-down * Math.PI) / 2); g.translate(0, 0.38 * EM); } }
          put(c.s, -c.wide / 2, 0);
          g.restore();
        }
      }
    }
    g.restore();
  }

  // Fit inside w by h, letting it distort by at most `give`.
  function fit(type, w, h, give = 1.15) {
    const cut = type.cut(w / h), s = Math.min(w / cut.w, h / cut.h);
    return { cut, w: Math.min(w, cut.w * s * give), h: Math.min(h, cut.h * s * give) };
  }

  // Two passes, slightly out of register, like a cheap print. Words fly in as the under-colour
  // and only take their full ink on contact, which also keeps big pale words from flashing the screen.
  function overprint(g, env, cut, w, h, t, enter, colour, jolt = 0, slipInk, acting = t) {
    const slip = Math.min(w, h) * (0.025 + 0.09 * jolt);
    const [x, y] = liveInk && g.canvas === surface
      ? window.Effects.register(liveInk.kind, enter, jolt, Math.min(w, h)) : [slip, slip * .7];
    g.fillStyle = slipInk || env.way.a;
    g.save(); g.translate(x, y); draw(g, cut, w, h, t - 0.012, enter, { acting: acting - 0.012 }); g.restore();
    if (env.mood.split) {
      g.fillStyle = env.way.b;
      g.save(); g.translate(-slip * 1.3, -slip * 0.3); draw(g, cut, w, h, t, enter, { landed: true, acting }); g.restore();
    }
    g.fillStyle = colour || env.way.hero;
    draw(g, cut, w, h, t, enter, { landed: true, acting });
  }

  // How hard the most recent word just landed.
  let verve = 1; // less on slow songs
  // The song's beat, if somebody has tapped it out or it could be looked up.
  let beat = null;
  /** A push on every beat, dying away before the next: 1 to 0. */
  const beatAt = (t) => { if (!beat || !window.Beat.sure(beat, t)) return 0; const p = beat.period, u = window.Beat.count(beat, t); return Math.exp((-(u - Math.floor(u)) * p) / Math.min(0.13, p * 0.27)); };
  /** What slow, endless movement counts time by: radians, about `rate` a second, but in step with the beat when there is one. */
  function rhythm(t, rate = 2.1) {
    if (!beat) return t * rate;
    const turn = TAU / rate / beat.period, beats = 2 ** Math.max(0, Math.round(Math.log2(turn)));
    return (window.Beat.count(beat, t) / beats) * TAU;
  }
  function joltAt(words, t, energy = verve) {
    let j = 0;
    for (const w of words) if (t >= w.start) j = Math.exp(-(t - w.start) / 0.09) * clamp(0.45 + (w.end - w.start) * 0.6);
    return Math.max(j, 0.4 * beatAt(t)) * energy;
  }

  // The frame shakes for quick songs, and holds still for slow ones. Heavy, electronic and hip-hop always keep some.
  // Slow singing can sit on top of something fierce, so a measured energy counts for more than the words do.
  function paced(mood, lines, energy, tempo) {
    const words = clamp((window.Lyrics.pace(lines) - 1.7) / 0.9), beat = tempo > 0 ? clamp((window.Beat.felt(tempo) - 75) / 75) : null, how = energy == null ? words : 0.35 * words + 0.65 * clamp((energy - 0.4) / 0.4);
    const quick = lerp(mood.drive || 0, 1, beat == null ? how : 0.85 * how + 0.15 * beat);
    if (isTailored(mood)) return { mood, quick: mood.knock ? 1 : 0.4 };
    if (!mood.knock) return { mood, quick: 0.4 };
    return { quick: lerp(0.4, 1, quick), mood: { ...mood, knock: mood.knock * quick, shout: mood.shout * lerp(0.45, 1, quick), hits: quick < 0.35 ? ["drift", "drift", "punch"] : mood.hits } };
  }

  // Gather words into beats: no beat too brief to see, none too long to fit.
  function beats(words, limit, quickest = 0.3) {
    const out = [];
    for (const w of words) {
      const cur = out[out.length - 1];
      const letters = cur ? cur.reduce((n, x) => n + says(x).length, 0) : 0;
      if (cur && !RTL.test(w.text) && w.start - cur[0].start < quickest && w.end - w.start < 0.8 && letters + says(w).length <= 13) cur.push(w);
      else out.push([w]);
    }
    const size = (b) => b.reduce((n, w) => n + says(w).length + 1, 0);
    while (out.length > limit) {
      let at = 0;
      for (let i = 1; i < out.length - 1; i++) if (size(out[i]) + size(out[i + 1]) < size(out[at]) + size(out[at + 1])) at = i;
      out.splice(at, 2, out[at].concat(out[at + 1]));
    }
    return out;
  }
  // Beats for giant lettering: "the" and "of" never get a screen to themselves, but tuck in beside a word that does.
  /** How early each set of words may start to arrive: `most`, unless that would sweep away a word that's still being sung. */
  const leave = (sets, most) => sets.map((b, i) => { if (!i) return most; const w = sets[i - 1][sets[i - 1].length - 1], gap = b[0].start - w.start; return clamp(Math.min(gap * 0.45, w.over ? gap - w.over : 9), 0.08, most); });
  /** The same, but one figure for a whole scene. */
  const brisk = (sets, most) => Math.min(...leave(sets, most));
  function gather(words, limit, quickest) {
    if (words.some((w) => RTL.test(w.text))) return beats(words, limit, quickest);
    const minor = (w) => !w.act && w.end - w.start < 0.75 && window.Sense.isSmall(w.text);
    const letters = (b) => b.reduce((n, w) => n + (minor(w) ? 0.4 : 1) * says(w).length, 0);
    const sets = beats(words, limit, quickest);
    const joins = (a, b) => a && b && b[0].start - a[a.length - 1].start < 1.1 && a.length + b.length <= 5 && letters(a) + letters(b) <= 13;
    for (let i = 0; i < sets.length;) {
      if (!sets[i].every(minor)) { i++; continue; }
      if (joins(sets[i], sets[i + 1])) sets.splice(i, 2, sets[i].concat(sets[i + 1]));
      else if (joins(sets[i - 1], sets[i])) sets.splice(i - 1, 2, sets[i - 1].concat(sets[i]));
      else i++;
    }
    return sets.map((b) => {
      if (b.every(minor)) return b;
      let run = 0;
      return b.map((w) => { run = minor(w) ? run + 1 : 0; return run && run <= 3 ? { ...w, tuck: true } : w; });
    });
  }

  /* ---------- Scenes. Each returns paint(g, t, age). ---------- */

  function plateBehind(g, env, t, age, seed, size = 1.15) {
    const s = Math.max(env.W, env.H) * size * 1.8 * (1 + age * 0.03); // close enough to be texture, not a portrait
    g.save();
    g.translate(env.W * (0.3 + 0.4 * ((seed % 97) / 97)), env.H / 2);
    g.rotate(((seed % 7) - 3) * 0.12 + age * 0.06);
    g.drawImage(env.plate(env.way.b), -s / 2, -s / 2, s, s);
    g.restore();
  }

  const face = (env, i) => (env.roll() < 0.16 ? env.cast.odd : env.cast.loud[(i + env.lean) % env.cast.loud.length]);

  // The frame is split between words. Each new one barges in and squeezes the rest.
  function crowd(env, words, { rows = false } = {}) {
    const { W, H, roll, way } = env;
    const items = gather(words, rows ? 6 : 8).map((b, i) => ({
      type: setType(b, face(env, i), roll() < env.mood.shout),
      size: 1 + Math.min(1.6, b.reduce((n, w) => n + says(w).length, 0) / 9),
      enter: roll.pick(env.mood.hits),
      fill: roll() < 0.42 ? roll.pick(["a", "b"]) : null,
      flip: env.turn ? -env.turn : roll.sign(), // never upside down
      over: env.turn && roll() < 0.5, // some columns read downwards, some upwards
      turned: false,
    }));
    items.forEach((it, i) => { it.next = items[i + 1]; it.phase = i * 2.1 + env.phase; });
    // A fixed tree of splits; only the proportions move.
    const split = (list, w, h) => {
      if (list.length === 1) return { item: list[0] };
      const total = list.reduce((n, x) => n + x.size, 0);
      let at = 1, sum = list[0].size;
      while (at < list.length - 1 && sum + list[at].size / 2 < total / 2) sum += list[at++].size;
      const across = rows ? false : w > h * (0.8 + roll() * 0.7);
      const p = sum / total;
      if (rows) { at = 1; }
      return {
        across,
        one: split(list.slice(0, at), across ? w * p : w, across ? h : h * p),
        two: split(list.slice(at), across ? w * (1 - p) : w, across ? h : h * (1 - p)),
      };
    };
    const tree = split(items, W, H);
    const weigh = (node, t) => {
      if (!node.item) return (node.m = weigh(node.one, t) + weigh(node.two, t));
      const { type, size, next, phase } = node.item, since = t - type.start;
      const arrive = out((since + FLIGHT) / 0.13) * (1 + life * (since > 0 ? 0.34 * Math.exp(-since / 0.16) * Math.sin(since * 17) : 0) + life * 0.085 * Math.sin(t * 1.7 + phase));
      const tired = next ? spring(t - next.type.start + FLIGHT, 13, 0.15) : 0;
      const swell = 1 + 1.4 * clamp((type.held - 0.5) / 1.5) * out((t - type.start) / Math.max(0.3, type.end - type.start));
      return (node.m = size * arrive * swell * lerp(2.1, 0.8, tired));
    };
    // Stand a word up if that suits the box it lands in.
    const boxOf = (node, it, w, h) => {
      if (node.item) return node.item === it ? [w, h] : null;
      const p = node.one.m / node.m;
      return node.across ? boxOf(node.one, it, w * p, h) || boxOf(node.two, it, w * (1 - p), h) : boxOf(node.one, it, w, h * p) || boxOf(node.two, it, w, h * (1 - p));
    };
    for (const it of items) {
      weigh(tree, it.type.start + 0.2);
      const [w, h] = boxOf(tree, it, W, H);
      weigh(tree, words[words.length - 1].start + 0.3);
      const [lw, lh] = boxOf(tree, it, W, H);
      // Short hooks stay upright, unless their neighbours leave them a slot they'd only be readable in standing up.
      const cramped = items.length > 1 && it.type.text.length > 2 && h > w * 1.9;
      it.turned = (env.turn || it.type.text.length > 8 || w < W * .45 || cramped || isTailored(env.mood))
        && h > w * 1.2 && lh > lw * 0.55; // and not if it would end up lying in a slot
    }
    const gap = Math.min(W, H) * .014;
    const shared = !isTailored(env.mood);
    for (const it of items) {
      // A printed card belongs to the underlying layout even after all the
      // neighbouring tiles arrive. Do not cover the set for a single word.
      const sheet = way[it.fill];
      it.paper = shared && sheet && items.length > 1 ? legible(sheet, way.hero, way.ground, .5) : null;
      it.edge = shared ? blend(way.ground, way.a, .75) : null;
    }
    const place = (g, node, x, y, w, h, t, jolt) => {
      if (node.m < 0.001) return;
      if (!node.item) {
        const p = node.one.m / node.m;
        if (node.across) { place(g, node.one, x, y, w * p, h, t, jolt); place(g, node.two, x + w * p, y, w * (1 - p), h, t, jolt); }
        else { place(g, node.one, x, y, w, h * p, t, jolt); place(g, node.two, x, y + h * p, w, h * (1 - p), t, jolt); }
        return;
      }
      const { type, enter, fill, flip, over, turned, next } = node.item;
      if (w < 3 || h < 3) return;
      const live = !next || t < next.type.start;
      const { paper, edge } = node.item;
      if (shared) {
        g.save(); g.globalCompositeOperation = "source-over";
        if (paper) {
          const d = Math.min(gap * 1.4, w * .045, h * .045);
          g.globalAlpha = .9; g.fillStyle = paper; g.fillRect(x + d, y + d, w - 2 * d, h - 2 * d);
          g.fillStyle = way.ground; g.globalAlpha = .6;
          g.fillRect(x + d, y + h - d * 1.56, w - d * 2, d * .56);
          g.globalAlpha = .32; g.fillStyle = way.hero;
          g.fillRect(x + d, y + d, w - 2 * d, d * .13);
        }
        // A short rule follows the strip being sung. In the next strip it
        // starts again at the corresponding edge of that piece of paper.
        if (live && items.length > 1 && Math.min(w, h) > 48) {
          const span = clamp((t - type.start) / Math.max(.1, type.end - type.start));
          const thick = Math.max(.75, gap * .5), extent = (turned ? h : w) * .48 * span;
          g.fillStyle = paper ? way.hero : edge; g.globalAlpha = .72;
          if (turned) g.fillRect(x + gap * 2.4, y + h * .5 - extent / 2, thick, extent);
          else g.fillRect(x + w * .5 - extent / 2, y + h - gap * 2.4, extent, thick);
        }
        g.restore();
      } else if (fill) { g.fillStyle = way[fill]; g.fillRect(x, y, w + 1, h + 1); }
      // Lettering next to the edge of the frame keeps clear of it, because the camera moves.
      const near = shared ? (H > W ? .045 : .06) : life ? .035 : 0, l = x < W * 0.03 ? W * near : 0, r = x + w > W * 0.97 ? W * near : 0, a = y < H * 0.03 ? H * near : 0, b = y + h > H * 0.97 ? H * near : 0;
      const cw = Math.max(1, w - gap * 2 - l - r), ch = Math.max(1, h - gap * 2 - a - b);
      g.save();
      if (shared) g.globalCompositeOperation = "source-over";
      g.translate(x + (w + l - r) / 2, y + (h + a - b) / 2);
      if (turned) g.rotate((flip * Math.PI) / 2);
      else if (over) g.rotate(Math.PI);
      // A phone is tall, so a short word that stands upright on it grows tall too.
      const f = fit(type, turned ? ch : cw, turned ? cw : ch, shared ? (H > W && !turned ? 2.5 : 1.7) : 1.9);
      const margin = shared ? (paper ? (live ? .92 : .88) : live ? .98 : .94) : 1;
      // A held note grows into its box, not over the neighbours.
      const high = shared ? (f.h * margin) / tallest(type) : f.h;
      if (shared) g.translate(0, (f.h * margin - high) / 2);
      overprint(g, env, f.cut, f.w * margin, high, t, enter, way.hero, live ? jolt : 0, (shared ? paper : fill) ? way.ground : way.a);
      g.restore();
    };
    return (g, t, age) => {
      weigh(tree, t);
      const z = 1 + (shared ? .01 : .03) * out(age / 4);
      g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
      place(g, tree, gap, gap, W - gap * 2, H - gap * 2, t, joltAt(words, t));
    };
  }

  // The same thing turned on its side: words stand in columns.
  function columns(env, words) {
    const turn = -1; // so the columns run left to right
    const side = { ...env, W: env.H, H: env.W, turn };
    const paint = crowd(side, words, { rows: true });
    return (g, t, age) => {
      g.translate(env.W / 2, env.H / 2);
      g.rotate((turn * Math.PI) / 2);
      g.translate(-env.H / 2, -env.W / 2);
      paint(g, t, age);
    };
  }

  // One beat at a time, filling the frame. The last one lingers as an afterimage.
  // Words that replace each other full-screen may do so about twice a second; faster would strobe, so quick lines come in bigger bites.
  const bites = (words, most) => clamp(Math.round((words[words.length - 1].end - words[0].start) * 2.2), 1, most);


  // A long note throws off copies of itself for as long as it lasts.
  // A border of bare paper, so lettering reads on top of a crowd.
  function halo(g, env, f, sx, sy, t, enter) {
    g.save(); g.globalCompositeOperation = "source-over"; g.scale(sx, sy); g.strokeStyle = env.way.ground;
    draw(g, f.cut, f.w, f.h, t, enter, { stroke: 30, landed: true }); g.restore();
  }

  // Every letter of a cut on its own, for setting along a path.
  const spell = (cut) => cut.parts.flatMap((p) => {
    ruler.font = cut.font;
    const bits = graphemes(p.s);
    return bits.map((s, k) => ({ s, x: p.x + ruler.measureText(bits.slice(0, k).join("")).width, w: ruler.measureText(s).width, t: p.t + (0.1 * k) / bits.length }));
  });

  // The line bends round a turning wheel while the current word sits at the hub.
  function wheel(env, words) {
    const { W, H, roll, way } = env;
    const cut = setIn(beyond(words, env.cast.loud[env.lean % 2], true) ? "plain" : env.cast.loud[env.lean % 2] === "any" ? "any100" : env.cast.loud[env.lean % 2], words, true);
    const hub = gather(words, 14).map((b, i) => setType(b, face(env, i + 1), roll() < 0.5));
    const spin = roll.sign(), R = Math.min(W, H) * 0.42;
    const wide = Math.max(cut.w * 1.12, EM * 7);
    const letters = spell(cut);
    return (g, t, age) => {
      g.save();
      g.translate(W / 2, H / 2);
      const s0 = Math.min(W, H) * 1.02;
      g.save(); g.rotate(-spin * age * 0.25); g.beginPath(); g.arc(0, 0, s0 / 2, 0, TAU); g.clip();
      g.drawImage(env.plate(way.b), -s0 * 1.1, -s0 * 0.8, s0 * 1.9, s0 * 1.9); g.restore();
      const scale = (TAU * R) / wide;
      g.font = cut.font; g.textBaseline = "alphabetic";
      const lap = -Math.PI / 2 + spin * age * 0.35 - 0.6;
      for (const [colour, extra] of [[way.a, 0.02], [way.hero, 0]]) {
        g.fillStyle = colour;
        for (const l of letters) {
          const p = (t - l.t + 0.03) / 0.14;
          if (p <= 0) continue;
          g.save();
          g.rotate(lap + ((l.x + l.w / 2) / wide) * TAU + Math.PI / 2 + extra);
          g.translate(0, -R + scale * cut.a * 0.5 + (1 - back(p)) * R * 0.5);
          g.scale(scale, scale);
          g.fillText(l.s, -l.w / 2, 0);
          g.restore();
        }
      }
      let i = 0;
      while (i < hub.length - 1 && t >= hub[i + 1].start - FLIGHT) i++;
      const f = fit(hub[i], Math.min(W * 0.7, R * 1.42), R * 0.62, 1.4), jolt = joltAt(hub[i].words, t);
      g.rotate(-0.06 * spin);
      overprint(g, env, f.cut, f.w * (1 + jolt * 0.06), f.h * (1 + jolt * 0.06), t, "slam", way.hero, jolt);
      g.restore();
    };
  }

  // Every beat becomes a band of itself, all marching in opposite directions.
  function march(env, words) {
    const { W, H, roll, way } = env;
    const items = gather(words, 7).map((b, i) => ({
      type: setType(b, face(env, i), true), way: i % 2 ? 1 : -1, speed: 0.09 + roll() * 0.1, fill: i % 2 ? roll.pick(["a", "b"]) : null,
    }));
    const lean = (roll() - 0.5) * 0.24, tall = Math.abs(lean) * W + H;
    return (g, t, age) => {
      const m = items.map((it, i) => {
        const next = items[i + 1];
        return out((t - it.type.start + FLIGHT) / 0.13) * lerp(1.8, 0.8, next ? out((t - next.type.start + FLIGHT) / 0.2) : 0);
      });
      const total = m.reduce((a, b) => a + b, 0) || 1, jolt = joltAt(words, t);
      g.translate(W / 2, H / 2); g.rotate(lean); g.translate(-W / 2, -tall / 2);
      let y = 0;
      items.forEach((it, i) => {
        const h = (tall * m[i]) / total;
        if (h > 3) {
          const live = i === items.length - 1 || t < items[i + 1].type.start - FLIGHT;
          const ink = h * 0.84, hit = live ? 1 + 0.3 * jolt : 1, cut = it.type.cut(it.type.text.length * 0.55), w = clamp((ink * cut.w) / cut.h, W * 0.12, W * 0.95), step = w + ink * 0.28;
          if (it.fill) { g.fillStyle = way[it.fill]; g.fillRect(-W, y, W * 3, h + 1); env.encore?.(g, "tile", way[it.fill], [-W, y, W * 3, h + 1]); }
          // One copy is dead centre when its words are sung, and only then do they set off.
          const u = Math.max(0, t - it.type.start), roam = (((((it.way * it.speed * W * u * u) / (u + 0.7)) % step) + step) % step);
          for (let k = -2, x; (x = W / 2 + k * step + roam - Math.ceil(W / step / 2) * step) < W * 1.3 + w; k++) {
            if (x < -W * 0.3 - w) continue;
            g.save(); g.translate(x, y + h / 2);
            overprint(g, env, cut, w * hit, Math.min(ink, ((w * cut.h) / cut.w) * 2.1) * hit, cut.slow ? t : t + 0.9, "slam", way.hero, live ? jolt : 0, it.fill ? way.ground : way.a, t);
            g.restore();
          }
        }
        y += h;
      });
    };
  }


  // Nobody singing: two printings of the cover slide over each other until the next line is due.
  // What the way through to the next line is shaped like. Every song has its own: points, how deep they cut in, how round they are.
  const HOLES = [[0], [4, 0], [3, 0], [6, 0], [5, 0.5], [8, 0.2, 1], [12, 0.24], [5, 0.24, 1], [4, 0.42, 1]];
  function hollow(g, [points, deep = 0, round], r, turn) {
    g.beginPath();
    if (!points) return g.arc(0, 0, r, 0, TAU);
    if (round) { for (let i = 0; i <= 96; i++) { const a = (i / 96) * TAU, q = r * (1 - deep * (0.5 - 0.5 * Math.cos(a * points))); g.lineTo(q * Math.sin(a + turn), -q * Math.cos(a + turn)); } return g.closePath(); }
    const n = deep ? points * 2 : points; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + turn, q = deep && i % 2 ? r * (1 - deep) : r; g.lineTo(q * Math.sin(a), -q * Math.cos(a)); } g.closePath();
  }
  function opening(env, { until, next, title }) {
    const { W, H, way } = env, shape = HOLES[hash(title || "") % HOLES.length], spare = shape[0] ? (shape[2] || !shape[0] ? 1 / (1 - (shape[1] || 0)) : shape[1] ? 1 / ((1 - shape[1]) * Math.cos(Math.PI / shape[0] / 2)) : 1 / Math.cos(Math.PI / shape[0])) : 1, spin = hash(`${title}!`) % 2 ? 1 : -1;
    const from = env.from;
    return (g, t, age) => {
      const s = Math.hypot(W, H) * 1.12;
      const drift = Math.sin(age * 0.35) * 0.1;
      for (const [colour, turn, z] of [[way.a, 0.05 + age * 0.03, 1], [way.b, -0.05 - age * 0.04, 1.08 + drift]]) {
        g.save(); g.translate(W / 2, H / 2); g.rotate(turn); g.scale(z * 2, z * 2);
        g.drawImage(env.plate(colour), -s * 0.4, -s * 0.6, s, s); g.restore();
      }
      env.encore?.(g, "hall", way.ground);
      if (!next || !Number.isFinite(until)) return;
      // A hole opens on to the next scene, arriving exactly on time.
      const p = clamp((t - from) / (until - from));
      // The points have further to go than the dents between them.
      const far = Math.hypot(W, H) / 2, hole = far * (0.06 + 0.26 * p + (spare * 1.02 - 0.32) * p ** 7), turn = spin * (age * 0.16 + 0.5 * (1 - p) ** 2);
      g.translate(W / 2, H / 2); g.lineJoin = "round";
      for (let i = 0; i < 5; i++) {
        const q = (age * 0.11 + i / 5) % 1;
        g.strokeStyle = i % 2 ? way.a : way.hero; g.globalAlpha = 0.8 * Math.sin(Math.PI * q); g.lineWidth = far * 0.022 * (1 + q * 2);
        hollow(g, shape, hole + far * 1.05 * q, turn - spin * q * 0.35); g.stroke();
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
      g.fillStyle = next.ground;
      hollow(g, shape, hole, turn); g.fill();
    };
  }
  /** Words set as large as they'll go in a box: on one row, or on two or three when that fills more of it. -> { w, h, rows, draw(g, more, t, hit) }, drawn round the middle, all landed unless there's a time.
   *  `more(f)` can give each row its own options for drawing. */
  function packed(words, look, shout, w, h, stretch) {
    const area = (rows) => rows.reduce((a, f) => a + f.w * f.h, 0), row = (ws, h) => { const type = setType(ws, look, shout); return { ...fit(type, w, h, stretch), long: type.text.length }; }; let best = [row(words, h)];
    for (let n = 2; n <= Math.min(3, words.length); n++) {
      const long = words.map((x) => says(x).length + 1), all = long.reduce((a, b) => a + b, 0), rows = Array.from({ length: n }, () => []); let at = 0;
      words.forEach((x, k) => { rows[Math.min(n - 1, Math.floor(((at + long[k] / 2) / all) * n))].push({ ...x, tuck: false }); at += long[k]; });
      if (rows.some((r) => !r.length)) continue;
      const set = rows.map((r) => row(r, (h / n) * 0.93)); if (area(set) > area(best) * 1.2) best = set;
    }
    const gap = best.length > 1 ? h * 0.025 : 0, high = best.reduce((a, f) => a + f.h, gap * (best.length - 1));
    return { w: Math.max(...best.map((f) => f.w)), h: high, rows: best, draw(g, more, t = 1e9, hit = "slam") { let y = -high / 2; for (const f of best) { g.save(); g.translate(0, y + f.h / 2); draw(g, f.cut, f.w, f.h, t, hit, more ? more(f) : undefined); g.restore(); y += f.h + gap; } } };
  }

  // The other ways through to the next line. Each fills the frame with the next scene's paper, and the last of it lands just as the singing starts.
  // `p` is how far along the break is, 0 to 1, and `late` stays low and then rushes. `on(k)` jumps on every beat and dies away, `n` is which beat it is.
  const THROUGH = {
    /** Columns climbing and falling like the lights on a stereo. */
    climb(g, { W, H, way, next, t, p, late, on, twist, seed }) {
      const n = H > W ? 7 : 13, wide = W / n, both = twist > 0, room = (1 - late) * (both ? 0.5 : 0.92);
      for (let i = 0; i < n; i++) {
        const wob = 0.5 + 0.5 * Math.sin(t * (2.1 + ((i * 37 + seed) % 5) * 0.55) + i * 2.3 + seed), hit = on(0.5 + ((i * 53 + seed) % 7) / 7), level = lerp(0.12 + 0.4 * wob + 0.55 * hit * (0.35 + 0.65 * wob), 1, p ** 3 * 0.4), top = late * (both ? 0.52 : 1.03);
        for (const [c, more] of [[way.b, 0.52], [way.a, 0.31], [way.hero, 0.1], [next.ground, 0]]) {
          const h = H * (top + room * Math.min(1, level * (more ? 1 : 0.86) + more * (0.6 + 0.4 * hit)) * (0.72 + 0.2 * p)), slim = c === next.ground ? lerp(0.86, 1.02, late) : 0.86;
          g.fillStyle = c; g.fillRect((i + 0.5 - slim / 2) * wide, H - h, wide * slim, h + 2); if (both) g.fillRect((i + 0.5 - slim / 2) * wide, -2, wide * slim, h * (i % 2 ? 1 : 0.88) + late * H * 0.12 + 2);
        }
      }
    },
    /** A sun whose rays widen until there's nothing left between them. */
    rays(g, { W, H, way, next, age, p, late, on, twist, seed }) {
      const n = 9 + (seed % 4), low = seed % 3 ? 0.5 : 0.98, cy = H * low, far = Math.hypot(W, H) * 1.1, step = TAU / n, turn = twist * (age * 0.13 + 0.05 * on(1)), hit = on(1);
      g.translate(W / 2, cy); g.rotate(turn);
      const fan = (c, f, r) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n; i++) { const a = i * step, bow = step * f * 0.5; g.moveTo(0, 0); g.arc(0, 0, r(i), a - bow, a + bow); g.closePath(); } g.fill(); };
      const f = lerp(0.2 + 0.2 * p + 0.06 * hit, 1.03, late), out = (i) => far * lerp(0.62 + 0.13 * Math.sin(age * 1.7 + i * 2.4) + 0.16 * hit * (i % 2), 1.05, Math.min(1, late * 2.2 + p * 0.2));
      fan(way.b, Math.min(1, f + 0.34 * (1 - late)), () => far); fan(way.a, Math.min(1, f + 0.17 * (1 - late)), (i) => out(i) * 1.12); fan(next.ground, f, out);
      const r = Math.min(W, H) * (0.17 + 0.05 * p + 0.035 * hit) + far * (low > 0.6 ? 1.12 : 0.56) * late * late; g.beginPath(); g.arc(0, 0, r * 1.32, 0, TAU); g.fillStyle = way.hero; g.globalAlpha = 1 - late; g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = next.ground; g.fill();
    },
    /** Tiles with a quarter circle on each. They turn on the beat, so the pattern never stays the same. */
    tiles(g, { W, H, way, next, t, p, on, beat, twist, seed }) {
      const across = H > W ? 4 : 8, size = W / across, down = Math.ceil(H / size), oy = (H - down * size) / 2, wild = (x, y, k) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7 + (seed % 97)) * 43758.5453; return v - Math.floor(v); };
      const b = beat(t), whole = Math.floor(b), into = back(clamp((b - whole) / 0.45));
      for (let y = 0; y < down; y++) for (let x = 0; x < across; x++) {
        const mine = wild(x, y, 1), quarter = (n) => { let q = Math.floor(wild(x, y, 2) * 4); for (let k = Math.max(0, n - 5); k < n; k++) if (wild(x, y, k + 9) < 0.42) q += twist; return q; };
        const was = quarter(whole), now = quarter(whole + 1), a = ((was + (now - was) * into) * Math.PI) / 2, [bg, fg, dot] = [[way.a, way.hero, way.b], [way.b, way.a, way.hero], [way.ground, way.b, way.a], [way.hero, way.a, way.b]][Math.floor(wild(x, y, 3) * 4)];
        // Each goes over to the next colour in its turn, most of them in the last stretch.
        const go = clamp((p - (0.46 + 0.47 * (0.3 * mine + 0.7 * Math.abs((y + 0.5) / down - (twist > 0 ? 0 : 1))) ** 0.7)) / 0.065), thin = go < 0.5 ? 1 - 2 * go : 2 * go - 1;
        g.save(); g.translate((x + 0.5) * size, oy + (y + 0.5) * size);
        if (go > 0) { g.fillStyle = blend(way.ground, "#000000", 0.35); g.fillRect(-size / 2 - 0.5, -size / 2 - 0.5, size + 1, size + 1); g.scale(Math.max(0.02, thin), 1 + 0.06 * Math.sin(Math.PI * go)); }
        if (go >= 0.5) { g.fillStyle = next.ground; g.fillRect(-size / 2 - 0.6, -size / 2 - 0.6, size + 1.2, size + 1.2); g.restore(); continue; }
        g.fillStyle = bg; g.fillRect(-size / 2 - 0.6, -size / 2 - 0.6, size + 1.2, size + 1.2); g.rotate(a); g.beginPath(); g.rect(-size / 2, -size / 2, size, size); g.clip();
        g.fillStyle = fg; g.beginPath(); g.moveTo(-size / 2, -size / 2); g.arc(-size / 2, -size / 2, size * (0.98 + 0.05 * on(mine)), 0, Math.PI / 2); g.fill(); g.fillStyle = dot; g.beginPath(); g.moveTo(-size / 2, -size / 2); g.arc(-size / 2, -size / 2, size * (0.42 + 0.14 * on(mine)), 0, Math.PI / 2); g.fill();
        g.restore();
      }
    },
    /** Long waves rolling past one another, each thicker than the last. */
    waves(g, { W, H, way, next, age, p, late, on, twist, seed }) {
      const n = H > W ? 7 : 5, room = H / (n - 1), sway = 1 + 0.5 * on(0.6), lean = twist * 0.16; g.translate(W / 2, H / 2); g.rotate(lean); g.translate(-W / 2, -H / 2);
      const crest = (x, i) => room * sway * (0.34 * Math.sin(x * 3.1 + age * 1.15 * twist + i * 0.55 + seed) + 0.13 * Math.sin(x * 7.3 - age * 1.7 + i));
      for (let i = -1; i <= n; i++) for (const [c, f] of [[way.b, 0.92], [way.a, 0.66], [way.hero, 0.4], [next.ground, 0.24]]) {
        const own = c === next.ground, thick = (room / 2) * (own ? lerp(f + 0.18 * p + 0.1 * on(1 - (i & 1)), 1.5, late) : Math.min(1.02, f + 0.18 * p + 0.4 * late)), y = i * room + (own ? 0 : room * 0.04 * Math.sin(age + i));
        if (!own && late > 0.96) continue; g.fillStyle = c; g.beginPath(); for (let k = 0; k <= 26; k++) { const u = (k / 26) * 1.5 - 0.25; g.lineTo(u * W, y + crest(u, i) - thick); } for (let k = 26; k >= 0; k--) { const u = (k / 26) * 1.5 - 0.25; g.lineTo(u * W, y + crest(u, i) + thick); } g.fill();
      }
    },
  };
  function interlude(env, _words, { until, next, title, shot, tempo }) {
    // Every song has two ways through, and takes turns.
    const own = hash(`${title}~`), kinds = ["hole", ...Object.keys(THROUGH)], kind = kinds[(own + (shot && shot.turn ? 1 + (Math.floor(own / 7) % 4) : 0)) % 5];
    if (kind === "hole" || !next || !Number.isFinite(until)) return opening(env, { until, next, title });
    const { W, way, roll } = env, seed = Math.floor(roll() * 997), twist = roll.sign(), from = env.from, beat = tempo.beat, on = (k) => { const b = beat(t0) + k * 0.999, n = Math.floor(b); return Math.exp(-(b - n) * 3.4); }; let t0 = 0;
    return (g, t, age) => {
      const p = clamp((t - from) / (until - from)), H = screen.h; t0 = t;
      g.globalCompositeOperation = "source-over"; g.fillStyle = way.ground; g.fillRect(-W, -H, W * 3, H * 3);
      env.encore?.(g, "room", way.ground);
      THROUGH[kind](g, { W, H, way, next, t, age, p, late: p ** 6, on, beat, twist, seed });
    };
  }

  // The camera flies down a tunnel; each word waits at the end of it, then rushes past.
  function tunnel(env, words) {
    const { W, H, roll, way } = env;
    const items = gather(words, 14, 0.65).map((b, i) => {
      const type = setType(b, face(env, i), roll() < env.mood.shout), turned = H > W * 1.2 && type.text.length > 6;
      const f = fit(type, (turned ? H : W) * 0.84, (turned ? W : H) * 0.56, 1.5), aim = roll() * TAU;
      return { type, f, turn: turned ? (roll.sign() * Math.PI) / 2 : 0, x: Math.cos(aim) * W * 0.3, y: Math.sin(aim) * H * 0.3, enter: roll.pick(["slam", "punch"]) };
    });
    const twist = roll.sign() * 0.16, round = roll() < 0.5;
    return (g, t, age) => {
      let cam = age * 0.05 + 0.5 * (env.voice.flow(t) - t), i = 0;
      for (let k = 1; k < items.length; k++) cam += inOut((t - items[k].type.start + 0.16) / 0.24);
      while (i < items.length - 1 && t >= items[i + 1].type.start) i++;
      const jolt = joltAt(words, t);
      g.translate(W / 2, H / 2);
      // The walls.
      for (let k = 7; k >= 0; k--) {
        const s = 0.16 / Math.max(0.03, (k + 1 - (cam % 1)) / 8) ** 1.5 * (1 + 0.1 * jolt), odd = (k + Math.floor(cam)) % 2;
        if (s > 6) continue;
        g.save(); g.rotate(twist * (k - (cam % 1)) * 0.5); g.scale(s, s);
        g.strokeStyle = odd ? way.a : way.b; g.lineWidth = Math.min(W, H) * 0.045;
        g.beginPath();
        if (round) g.arc(0, 0, Math.min(W, H) * 0.5, 0, TAU); else g.rect(-W / 2, -H / 2, W, H);
        g.stroke(); g.restore();
      }
      items.forEach((it, k) => {
        const d = k - (cam - age * 0.05) + 1 - Math.min(0.14, Math.max(0, t - it.type.start) * 0.08);
        if (t < it.type.start - FLIGHT || d < 0.16) return;
        const s = 1 / d;
        g.save(); g.translate(it.x * (s - 1), it.y * (s - 1)); g.rotate(it.turn + twist * (d - 1)); g.scale(s, s);
        if (k < i && d < 0.8) {
          // On its way past: only the outline, so nothing big and bright sweeps the screen.
          g.globalAlpha = clamp((d - 0.16) * 3); g.strokeStyle = way.a;
          draw(g, it.f.cut, it.f.w, it.f.h, t, it.enter, { stroke: 7 });
        } else overprint(g, env, it.f.cut, it.f.w, it.f.h, t, it.enter, way.hero, jolt);
        g.restore();
      });
    };
  }

  // The line rides a ribbon that won't lie flat.
  function ribbon(env, words) {
    const { W, H, roll, way } = env;
    const name = env.cast.loud[env.lean % 2], shout = roll() < env.mood.shout, odd = beyond(words, name, shout);
    const cut = setIn(odd ? "plain" : name === "any" ? "any100" : name, words, shout);
    ruler.font = cut.font;
    const longest = Math.max(...words.map((w) => ruler.measureText(says(w).toUpperCase()).width));
    // Small enough that the longest word still fits on screen.
    const s = Math.min(Math.min(H * 0.27, W * 0.34) / cut.h, (W * 0.84) / longest), size = s * cut.h, letters = spell(cut);
    const mids = words.map((w) => { const l = letters.filter((x) => x.t >= w.start - 1e-6 && x.t < w.end); return l.length ? { t: w.start, x: ((l[0].x + l.at(-1).x + l.at(-1).w) / 2) * s } : null; }).filter(Boolean);
    const tilt = (roll() - 0.5) * 0.3, high = H * (H > W ? 0.1 : 0.15), wavy = (TAU / Math.max(W, H * 0.9)) * (0.9 + roll() * 0.5), start = roll() * TAU, second = roll() < 0.6;
    return (g, t, age) => {
      let x0 = mids.length ? mids[0].x : 0;
      for (let i = 1; i < mids.length; i++) x0 = lerp(x0, mids[i].x, inOut((t - mids[i].t + 0.18) / 0.3));
      const jolt = joltAt(words, t);
      const y = (x) => Math.sin(x * wavy + start + age * 1.1) * high * (1 + 0.35 * jolt);
      const lean = (x) => Math.atan((y(x + 1) - y(x - 1)) / 2);
      g.translate(W / 2, H / 2); g.rotate(tilt); g.lineJoin = "round";
      const band = (dy, wide, colour) => {
        g.beginPath();
        for (let x = -W * 0.75 - H * 0.2; x <= W * 0.75 + H * 0.2; x += 14) g.lineTo(x, y(x) + dy);
        g.strokeStyle = colour; g.lineWidth = wide; g.stroke();
      };
      if (second) { band(size * 1.25, size * 0.35, way.a); band(-size * 1.25, size * 0.35, way.a); }
      // More of them above and below, saying it all again, smaller and the other way.
      const s2 = s * 0.52, all = (cut.w * s2) + size * 0.6, many = s2 * cut.h * 1.55; g.font = cut.font; g.textBaseline = "alphabetic";
      for (const row of [-4, -3, -2, -1, 1, 2, 3, 4]) {
        const dy = Math.sign(row) * size * (1.74 + (Math.abs(row) - 1) * 1.12); if (Math.abs(dy) > H * 0.5 + high + size) continue; band(dy, many, row % 2 ? way.a : way.b); g.fillStyle = row % 2 ? way.ground : way.hero; g.globalAlpha = 0.5;
        const run = (((age * size * (row % 2 ? -0.55 : 0.4) + row * 97) % all) + all) % all;
        for (let c = -W * 0.8 - all + run; c < W * 0.8; c += all) for (const l of letters) { const x = c + (l.x + l.w / 2) * s2; if (Math.abs(x) > W * 0.62 + H * 0.15) continue; g.save(); g.translate(x, y(x) + dy); g.rotate(lean(x)); g.scale(s2, s2); g.fillText(l.s, -l.w / 2, cut.a - cut.h / 2); g.restore(); }
        g.globalAlpha = 1;
      }
      // The one being sung gets clean paper under it.
      { const was = g.globalCompositeOperation; over(g); band(0, size * 1.75, way.ground); g.globalAlpha = 0.5; band(0, size * 1.65, way.b); g.globalAlpha = 1; g.globalCompositeOperation = was; }
      g.font = cut.font; g.textBaseline = "alphabetic";
      for (const [colour, slip] of [[way.a, 0.05 + 0.1 * jolt], [way.hero, 0]]) {
        g.fillStyle = colour;
        for (const l of letters) {
          const p = (t - l.t + 0.05) / 0.16;
          const x = (l.x + l.w / 2) * s - x0;
          if (p <= 0 || Math.abs(x) > W + H) continue;
          const pop = back(p) * s;
          g.save(); g.translate(x + slip * size, y(x) + slip * size * 0.6); g.rotate(lean(x)); g.scale(pop, pop);
          g.fillText(l.s, -l.w / 2, cut.a - cut.h / 2); g.restore();
        }
      }
    };
  }

  // Words cut out of the page, with the album cover showing through.
  // What the show is played on: the window, or while a clip is being made, the clip. `film` is then { w, h, dpr, from, sharp }.
  const screen = { h: 0, dpr: 1, film: null };

  const sheet = document.createElement("canvas");
  function cutout(env, words) {
    const { W, H, roll, way } = env;
    const upright = H > W, rows = gather(words, upright ? 7 : 3, upright ? 0.16 : 0.5).map((b, i) => ({ type: setType(b, i % 2 ? env.cast.loud[env.lean % 2] : env.cast.loud[0], roll() < Math.max(0.4, env.mood.shout)), enter: roll.pick(env.mood.hits) }));
    const cuts = rows.map((r) => r.type.cut((W * 0.94 * rows.length) / (H * (upright ? 1.8 : 0.9))));
    const tall = cuts.map((c) => Math.min((W * 0.94 * c.h) / c.w * (upright ? 2.3 : 1.7), H * 0.7)), sum = tall.reduce((a, b) => a + b, 0), room = H * 0.92, squash = Math.min(1.25, room / sum);
    const gap = Math.min(W, H) * 0.02, drift = roll.sign();
    const q = Math.min(1.5, screen.dpr);
    return (g, t, age) => {
      if (sheet.width !== Math.round(W * q) || sheet.height !== Math.round(H * q)) { sheet.width = Math.round(W * q); sheet.height = Math.round(H * q); }
      const c = sheet.getContext("2d"), jolt = joltAt(words, t);
      c.setTransform(q, 0, 0, q, 0, 0); c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, W, H);
      let y = H / 2 - (sum * squash) / 2;
      rows.forEach((r, i) => {
        const h = tall[i] * squash - gap, w = Math.min(W * 0.94, (cuts[i].w / cuts[i].h) * h * 2.3);
        const slip = Math.min(w, h) * (0.03 + 0.08 * jolt);
        for (const [to, dx, options, colour] of [[g, slip, {}, way.a], [c, 0, { landed: true }, "#000"]]) {
          to.save(); to.translate(W / 2 + dx, y + h / 2 + dx * 0.7); to.fillStyle = colour; draw(to, cuts[i], w, h, t, r.enter, options); to.restore();
        }
        y += h + gap;
      });
      c.globalCompositeOperation = "source-in";
      const z = Math.max(W, H) * (1.15 + age * 0.05);
      c.translate(W / 2 + drift * W * 0.03 * (age - 1), H / 2); c.rotate(drift * 0.02 * age);
      c.drawImage(env.photo(way), -z / 2, -z / 2, z, z);
      g.drawImage(sheet, 0, 0, W, H);
    };
  }

  /* A word that means something gets the stage to itself, with scenery. */
  const SCENERY = {
    // Things streaking past: we're the ones moving.
    streaks: (dx, dy) => (g, { W, H, way, phase }, u) => {
      const p = clamp(u / 0.3), long = Math.max(W, H) * 0.3;
      for (let i = 0; i < 26; i++) {
        const r = (Math.sin(i * 91.7 + phase) + 1) / 2, along = ((((i * 0.381 + u * (0.8 + r)) % 1) + 1) % 1) * 1.6 - 0.3;
        const x = dx ? (dx > 0 ? along : 1 - along) * W : ((i + 0.5) / 26) * W, y = dy ? (dy > 0 ? along : 1 - along) * H : ((i + 0.5) / 26) * H;
        g.fillStyle = i % 2 ? way.a : way.b;
        const thick = (0.004 + 0.012 * r) * Math.min(W, H) * p;
        if (dx) g.fillRect(x - long / 2, y, long, thick * 2); else g.fillRect(x, y - long / 2, thick * 2, long);
      }
    },
    flames(g, { W, H, way, phase }, u) {
      const p = out(u / 0.7);
      for (let i = 0; i < 34; i++) {
        const r = (Math.sin(i * 57.3 + phase) + 1) / 2, life = (i * 0.618 + u * (0.35 + 0.4 * r)) % 1;
        g.fillStyle = i % 3 ? way.b : way.a;
        // Fat at the bottom, licking up to a point.
        const size = Math.min(W, H) * (0.08 + 0.24 * r) * (1 - life) * p;
        const x = W * ((i * 0.382) % 1) + Math.sin(u * 3 + i) * W * 0.02, y = H * (1.05 - life * 0.95 * p);
        g.beginPath(); const lick = Math.sin(u * 6 + i) * size * 0.6;
        g.moveTo(x + lick, y - size * 2.4); g.bezierCurveTo(x + size * 0.3, y - size, x + size * 1.3, y - size * 0.2, x + size * 0.9, y + size * 0.5); g.bezierCurveTo(x + size * 0.6, y + size * 1.1, x - size * 0.6, y + size * 1.1, x - size * 0.9, y + size * 0.5); g.bezierCurveTo(x - size * 1.2, y - size * 0.3, x - size * 0.1, y - size * 0.7, x + lick, y - size * 2.4); g.fill();
      }
    },
    sea(g, { W, H, way }, u) {
      const p = out(u / 0.6);
      [0, 1, 2].forEach((i) => {
        g.fillStyle = i % 2 ? way.a : way.b; g.beginPath(); g.moveTo(0, H);
        const top = H * (1.05 - p * (0.62 - i * 0.2));
        for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, top + Math.sin((x / W) * (7 + i * 2) + u * (2.4 - i * 0.6) * (i % 2 ? -1 : 1) + i) * H * 0.045);
        g.lineTo(W, H); g.closePath(); g.fill();
      });
    },
    rays(g, env, u, jolt) { g.globalAlpha = clamp(u / 0.25); BACKDROPS.burst(g, env, u, jolt); g.globalAlpha = 1; },
    rings(g, { W, H, way }, u) {
      for (let i = 0; i < 5; i++) {
        const born = i * 0.8, age = u > born ? (u - born) % 4 : -1;
        if (age < 0) continue;
        g.strokeStyle = i % 2 ? way.a : way.b; g.lineWidth = Math.min(W, H) * 0.09 * Math.exp(-age * 0.7);
        g.beginPath(); g.arc(W / 2, H / 2, Math.hypot(W, H) * 0.55 * out(age / 2.4), 0, TAU); g.stroke();
      }
    },
    shards(g, { W, H, way, phase }, u) {
      const p = out((u - 0.1) / 0.5);
      if (!p) return;
      for (let i = 0; i < 13; i++) {
        const r = (Math.sin(i * 33.1 + phase) + 1) / 2, a = (i / 13) * TAU + r * 0.3, far = Math.hypot(W, H) * (0.1 + 0.42 * p * (0.5 + r)), size = Math.min(W, H) * (0.08 + 0.2 * r);
        g.fillStyle = i % 2 ? way.a : way.b;
        g.save(); g.translate(W / 2 + Math.cos(a) * far, H / 2 + Math.sin(a) * far); g.rotate(a + u * (r - 0.5));
        g.beginPath(); g.moveTo(-size, -size * 0.2); g.lineTo(size * 0.9, -size * r * 0.7); g.lineTo(size * 0.2, size * 0.6); g.fill(); g.restore();
      }
    },
  };
  Object.assign(SCENERY, {
    // Two doors sliding apart, with the light coming through.
    doors(g, { W, H, way }, u) {
      const p = out(wait(u, 0.1) / 0.6), tall = H > W, gap = (0.06 + 0.7 * p) / 2, sway = 0.012 * Math.sin(u * 1.7);
      g.fillStyle = way.b; g.globalAlpha = p; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.fillStyle = way.a;
      for (const k of [-1, 1]) { const at = 0.5 + k * (gap + sway); if (tall) g.fillRect(0, k < 0 ? 0 : H * at, W, k < 0 ? H * at : H); else g.fillRect(k < 0 ? 0 : W * at, 0, k < 0 ? W * at : W, H); }
    },
    // One light, and everything it doesn't reach.
    spot(g, { W, H, way }, u) {
      const p = out(u / 0.8), far = Math.min(W, H) * (0.62 - 0.14 * p) * (1 + 0.03 * Math.sin(u * 1.4));
      for (let i = 0; i < 3; i++) { g.globalAlpha = 0.34 * p; g.fillStyle = i === 2 ? way.b : way.a; g.beginPath(); g.ellipse(W / 2 + Math.sin(u * 0.7) * W * 0.02, H * 0.52, far * (1.25 - i * 0.2), far * (0.95 - i * 0.17), 0, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    },
    // Bars that slam shut from both sides and stay there, trembling a little.
    bars(g, { W, H, way }, u) {
      const n = 9;
      for (let i = 0; i < n; i++) { const p = out(wait(u, Math.abs(i - 4) * 0.025) / 0.16), rock = Math.exp(-u / 0.25) * Math.sin(u * 40 + i) * 0.012, long = H * p; g.fillStyle = i % 2 ? way.a : way.b; g.fillRect(W * ((i + 0.22) / n + rock), i % 2 ? 0 : H - long, (W / n) * 0.56, long); }
    },
    // A big cross, struck twice.
    cross(g, { W, H, way }, u) {
      const far = Math.hypot(W, H) * 0.6, wide = Math.min(W, H) * 0.17 * (1 + 0.05 * Math.sin(u * 3));
      [1, -1].forEach((k, i) => { const p = out(wait(u, i * 0.12) / 0.16); if (!p) return; g.save(); g.translate(W / 2, H / 2); g.rotate(k * (Math.atan2(H, W) + 0.02 * Math.sin(u * 2 + i))); g.fillStyle = i ? way.b : way.a; g.fillRect(-far, -wide / 2, far * 2 * p, wide); g.restore(); });
    },
    // Frames inside frames, coming past for ever.
    frames(g, { W, H, way }, u) {
      const p = clamp(u / 0.4); g.lineJoin = "miter";
      for (let i = 0; i < 8; i++) { const z = ((i / 8 + u * 0.13) % 1) ** 1.8 * 1.5; g.strokeStyle = i % 2 ? way.a : way.b; g.lineWidth = Math.min(W, H) * 0.075 * z * p; g.save(); g.translate(W / 2, H / 2); g.rotate(0.05 * Math.sin(u * 0.5) * (1 - z)); g.strokeRect((-W * z) / 2, (-H * z) / 2, W * z, H * z); g.restore(); }
    },
    // A slab that comes down on top of the word and settles.
    slab(g, { W, H, way }, u) {
      const p = u < 0.13 ? (u / 0.13) ** 2 : 1 + 0.05 * Math.exp(-(u - 0.13) / 0.12) * Math.sin((u - 0.13) * 30), low = H * 0.27 * p;
      g.fillStyle = way.a; g.fillRect(-W * 0.02, 0, W * 1.04, low); g.fillStyle = way.b; g.fillRect(0, low, W, H * 0.02 * p);
      g.fillStyle = way.b; g.fillRect(0, H * (1 - 0.2 * p), W, H * 0.25);
    },
    // Soft bands that can't agree on which way is up.
    bands(g, { W, H, way }, u) {
      const p = clamp(u / 0.5), n = 7;
      for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? way.a : way.b; g.beginPath(); const y = (x, k) => H * ((i + k * 0.5 * p + 0.25) / n) + Math.sin(x / W * 5 + u * 1.5 + i * 0.7) * H * 0.045 * p + (x / W - 0.5) * Math.sin(u * 0.9) * H * 0.12; for (let x = -20; x <= W + 20; x += 24) g.lineTo(x, y(x, 0)); for (let x = W + 20; x >= -20; x -= 24) g.lineTo(x, y(x, 1)); g.fill(); }
    },
    // What a voice looks like on a meter.
    meter(g, { W, H, way, phase }, u) {
      const n = W > H ? 25 : 13, p = clamp(u / 0.15);
      for (let i = 0; i < n; i++) { const v = Math.abs(Math.sin(u * 7 + i * 1.7 + phase) * Math.sin(u * 2.9 + i * 0.6)), high = H * (0.05 + 0.8 * v * Math.sin(((i + 0.5) / n) * Math.PI)) * p; g.fillStyle = i % 2 ? way.a : way.b; g.fillRect((W * (i + 0.2)) / n, (H - high) / 2, (W / n) * 0.6, high); }
    },
    // A curtain, all the way down.
    curtain(g, { W, H, way }, u) {
      const n = 11;
      for (let i = 0; i < n; i++) { const p = inOut(wait(u, 0.15 + 0.05 * Math.abs(Math.sin(i * 2.3))) / 1.1), hang = Math.sin(u * 1.3 + i * 0.8) * 0.012 * p; g.fillStyle = i % 2 ? way.a : way.b; g.fillRect((W * i) / n - 1, 0, W / n + 2, H * (0.9 * p + hang)); }
    },
    // Everything drawn in towards the middle.
    drawnIn(g, { W, H, way, phase }, u) {
      const far = Math.hypot(W, H) * 0.62;
      g.lineCap = "round";
      for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU + phase + 0.12 * Math.sin(u * 0.8), z = 1 - ((i * 0.618 + u * 0.4) % 1), near = far * z, long = far * 0.42 * z; g.strokeStyle = i % 2 ? way.a : way.b; g.lineWidth = Math.min(W, H) * 0.045 * (0.25 + z) * clamp(u / 0.3); g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * near, H / 2 + Math.sin(a) * near); g.lineTo(W / 2 + Math.cos(a) * (near + long), H / 2 + Math.sin(a) * (near + long)); g.stroke(); }
    },
  });
  Object.assign(SCENERY, {
    // Points of light that come out one by one and twinkle.
    stars(g, { W, H, way, phase }, u) {
      const S = Math.min(W, H);
      for (let i = 0; i < 70; i++) { const r = (Math.sin(i * 77.7 + phase) + 1) / 2, on = clamp((u - r * 0.5) / 0.2), z = S * (0.014 + 0.075 * r ** 3) * on * (0.6 + 0.4 * Math.sin(u * (2 + 3 * r) + i)); if (z <= 0) continue; const x = W * ((i * 0.618) % 1), y = H * ((i * 0.382 + r * 0.1) % 1); g.fillStyle = i % 3 ? way.b : way.a; g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, f = k % 2 ? z * 0.32 : z; g.lineTo(x + Math.cos(a) * f, y + Math.sin(a) * f); } g.fill(); }
    },
    // A road to the horizon, coming at us.
    road(g, { W, H, way }, u) {
      const p = out(u / 0.4), top = H * 0.42, x = W / 2 + Math.sin(u * 0.9) * W * 0.08, wide = W * 0.62 * p;
      g.fillStyle = way.a; g.beginPath(); g.moveTo(x - W * 0.012, top); g.lineTo(x + W * 0.012, top); g.lineTo(W / 2 + wide, H); g.lineTo(W / 2 - wide, H); g.fill();
      g.fillStyle = way.b;
      for (let i = 0; i < 9; i++) { const z = ((i / 9 + u * 0.75) % 1) ** 2.6, z2 = Math.min(1, z * 1.32 + 0.004), at = (v) => [lerp(x, W / 2, v), top + (H - top) * v, W * 0.028 * v]; const [ax, ay, aw] = at(z), [bx, by, bw] = at(z2); g.beginPath(); g.moveTo(ax - aw, ay); g.lineTo(ax + aw, ay); g.lineTo(bx + bw, by); g.lineTo(bx - bw, by); g.fill(); }
      g.fillRect(0, top, W * p, H * 0.008);
    },
    // An explosion that hasn't finished being angry.
    jag(g, { W, H, way, phase }, u, jolt) {
      const S = Math.hypot(W, H) * 0.5, p = out(u / 0.18);
      [1, 0.66].forEach((z, j) => { g.fillStyle = j ? way.b : way.a; g.beginPath(); const n = 26; for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * TAU + j * 0.1 + Math.floor(u * 9) * 0.37 * (j ? -1 : 1), f = S * z * p * (i % 2 ? 0.55 : 0.8 + 0.3 * Math.sin((i % (n * 2)) * 5.1 + phase + Math.floor(u * 9))) * (1 + 0.1 * jolt); g.lineTo(W / 2 + Math.cos(a) * f, H / 2 + Math.sin(a) * f * 0.8); } g.fill(); });
    },
    // Five lines being played.
    staff(g, { W, H, way }, u) {
      const p = clamp(u / 0.25), S = Math.min(W, H); g.lineWidth = S * 0.022;
      for (let i = 0; i < 5; i++) { g.strokeStyle = i % 2 ? way.a : way.b; g.beginPath(); for (let x = -10; x <= W + 10; x += 14) g.lineTo(x, H * (0.5 + (i - 2) * 0.17) + Math.sin((x / W) * (9 + i) - u * 7 + i) * Math.sin((x / W) * Math.PI) * H * 0.065 * p * (0.6 + 0.4 * Math.sin(u * 4.1 + i * 1.7))); g.stroke(); }
    },
    confetti(g, { W, H, way, phase }, u) {
      const S = Math.min(W, H);
      for (let i = 0; i < 70; i++) { const r = (Math.sin(i * 41.3 + phase) + 1) / 2, a = -Math.PI / 2 + (((i * 0.618) % 1) - 0.5) * 2.6, v = 0.55 + 0.75 * r, t = (u + r * 0.12) % 3.2, x = W / 2 + Math.cos(a) * W * 0.62 * v * out(t / 1.3) + Math.sin(t * 3 + i) * S * 0.03, y = H * 0.75 + Math.sin(a) * H * 0.95 * v * out(t / 0.9) + H * 0.24 * t * t, z = S * (0.022 + 0.03 * r); if (y > H * 1.1) continue; g.fillStyle = i % 2 ? way.a : way.b; g.save(); g.translate(x, y); g.rotate(t * (3 + 4 * r) + i); g.scale(1, Math.cos(t * (5 + 4 * r) + i)); if (i % 3) g.fillRect(-z, -z * 0.55, z * 2, z * 1.1); else { g.beginPath(); g.arc(0, 0, z * 0.8, 0, TAU); g.fill(); } g.restore(); }
    },
    // Paper slips raining down, turning over as they go.
    slips(g, { W, H, way, phase }, u) {
      const S = Math.min(W, H);
      for (let i = 0; i < 30; i++) { const r = (Math.sin(i * 63.1 + phase) + 1) / 2, y = (((i * 0.382 + u * (0.28 + 0.3 * r)) % 1) * 1.4 - 0.2) * H, x = W * ((i * 0.618) % 1) + Math.sin(u * 1.8 + i) * S * 0.07, z = S * (0.06 + 0.05 * r) * clamp(u / 0.25); g.save(); g.translate(x, y); g.rotate(Math.sin(u * 1.6 + i) * 0.6); g.scale(1, Math.cos(u * (2 + 2 * r) + i)); g.fillStyle = i % 2 ? way.a : way.b; g.fillRect(-z, -z * 0.45, z * 2, z * 0.9); g.fillStyle = i % 2 ? way.b : way.a; g.beginPath(); g.arc(0, 0, z * 0.25, 0, TAU); g.fill(); g.restore(); }
    },
    // Wide arcs, curving up like the corners of a grin.
    arcs(g, { W, H, way }, u) {
      const S = Math.hypot(W, H) * 0.62; g.lineCap = "round";
      for (let i = 0; i < 6; i++) { const p = out(wait(u, i * 0.05) / 0.45); if (!p) continue; g.strokeStyle = i % 2 ? way.a : way.b; g.lineWidth = S * 0.07; const a = 0.95 * p + 0.03 * Math.sin(u * 2.4 + i); g.beginPath(); g.arc(W / 2, H * 0.1 - S * 0.12, S * (0.35 + i * 0.17) * (1 + 0.012 * Math.sin(u * 3 - i)), Math.PI / 2 - a, Math.PI / 2 + a); g.stroke(); }
    },
    // Rain, straight down, in no hurry.
    rain(g, { W, H, way, phase }, u) {
      const S = Math.min(W, H), p = clamp(u / 0.6); g.lineCap = "round";
      for (let i = 0; i < 44; i++) { const r = (Math.sin(i * 29.9 + phase) + 1) / 2, y = (((i * 0.382 + u * (0.35 + 0.35 * r)) % 1) * 1.4 - 0.3) * H, x = (W * (i + 0.5)) / 44; g.strokeStyle = i % 2 ? way.a : way.b; g.lineWidth = S * (0.007 + 0.012 * r) * p; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + H * (0.09 + 0.16 * r)); g.stroke(); }
    },
    // The frame cut in two along a slant, the halves trading places.
    halves(g, { W, H, way }, u) {
      const a = clamp(Math.sin(wait(u, 0.05) * 2.6) * 2.4, -1, 1) * clamp(u / 0.1), x = W / 2, lean = W * 0.16 * a;
      g.fillStyle = way.a; g.beginPath(); g.moveTo(-5, -5); g.lineTo(x + lean, -5); g.lineTo(x - lean, H + 5); g.lineTo(-5, H + 5); g.fill();
      g.fillStyle = way.b; g.beginPath(); g.moveTo(W + 5, -5); g.lineTo(x + lean, -5); g.lineTo(x - lean, H + 5); g.lineTo(W + 5, H + 5); g.fill();
    },
    // A sun coming up from under the frame.
    dawn(g, { W, H, way }, u) {
      const S = Math.min(W, H), p = out(u / 1.1), y = H * (1.25 - 0.42 * p), far = Math.hypot(W, H), n = 11;
      g.fillStyle = way.a;
      for (let i = 0; i < n; i++) { const a = Math.PI + ((i + 0.5) / n) * Math.PI + Math.sin(u * 0.6) * 0.06, w = (Math.PI / n) * 0.27 * p; g.beginPath(); g.moveTo(W / 2, y); g.lineTo(W / 2 + Math.cos(a - w) * far, y + Math.sin(a - w) * far); g.lineTo(W / 2 + Math.cos(a + w) * far, y + Math.sin(a + w) * far); g.fill(); }
      g.fillStyle = way.b; g.beginPath(); g.arc(W / 2, y, S * 0.42 * (1 + 0.02 * Math.sin(u * 2)), 0, TAU); g.fill();
    },
    // A shaft going down and down.
    pit(g, { W, H, way }, u) {
      const p = clamp(u / 0.35);
      for (let i = 0; i < 7; i++) { const z = 1.2 * (1 - ((i / 7 + u * 0.09) % 1)) ** 1.4; g.globalAlpha = p; g.strokeStyle = i % 2 ? way.a : way.b; g.lineWidth = Math.min(W, H) * 0.09 * z; const w = W * z, h = H * z; g.strokeRect(W / 2 - w / 2, H * 0.62 - h * 0.62, w, h); }
      g.globalAlpha = 1;
    },
    // Fat round shapes that wobble.
    blobs(g, { W, H, way, phase }, u) {
      const S = Math.min(W, H);
      for (let i = 0; i < 12; i++) { const r = (Math.sin(i * 51.7 + phase) + 1) / 2, v = wait(u, i * 0.035), z = S * (0.09 + 0.17 * r) * (v ? 1 - Math.exp(-v / 0.13) * Math.cos(v * 15) : 0), wob = 0.08 * Math.sin(u * 4 + i); g.fillStyle = i % 2 ? way.a : way.b; g.beginPath(); g.ellipse(W * ((i * 0.618 + 0.1) % 1), H * ((i * 0.382 + 0.1 * r) % 1) + Math.sin(u * 1.6 + i) * S * 0.02, z * (1 + wob), z * (1 - wob), 0, 0, TAU); g.fill(); }
    },
    // Teeth, from above and below.
    teeth(g, { W, H, way }, u) {
      const n = W > H ? 11 : 6, p = out(u / 0.28) * (1 + 0.05 * Math.sin(u * 2.4));
      [0, 1].forEach((k) => { g.fillStyle = k ? way.a : way.b; for (let i = -1; i <= n; i++) { const x = (W * (i + k * 0.5)) / n, h = H * (0.2 + 0.13 * Math.abs(Math.sin(i * 2.7 + k))) * p; g.beginPath(); g.moveTo(x, k ? H : 0); g.lineTo(x + W / n, k ? H : 0); g.lineTo(x + W / n / 2, k ? H - h : h); g.fill(); } });
    },
    // Light falling in from high up.
    beams(g, { W, H, way }, u) {
      const p = out(u / 1);
      for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.2 + 0.05 * Math.sin(u * 0.7 + i), x = W * 0.5 + Math.tan(a) * H * 0.4, w = Math.min(W, H) * (0.05 + 0.03 * (i % 3)); g.globalAlpha = 0.62 * p; g.fillStyle = i % 2 ? way.a : way.b; g.beginPath(); g.moveTo(x - w * 0.3, 0); g.lineTo(x + w * 0.3, 0); g.lineTo(x + Math.tan(a) * H * 1.5 + w * 1.5, H); g.lineTo(x + Math.tan(a) * H * 1.5 - w * 1.5, H); g.fill(); }
      g.globalAlpha = 1;
    },
    // Windows at night, lighting up.
    windows(g, { W, H, way, phase }, u) {
      const across = W > H ? 9 : 5, down = W > H ? 5 : 9, w = W / across, h = H / down;
      for (let i = 0; i < across * down; i++) { const r = (Math.sin(i * 97.3 + phase) + 1) / 2, on = clamp((u - r * 0.9) / 0.08), dark = r > 0.82 && Math.sin(u * 1.3 + i * 5) > 0.6; if (!on || dark) continue; g.fillStyle = r > 0.45 ? way.a : way.b; g.fillRect(((i % across) + 0.17) * w, (Math.floor(i / across) + 0.17) * h, w * 0.66, h * 0.66); }
    },
    // A globe, turning.
    globe(g, { W, H, way }, u) {
      const R = Math.min(W, H) * 0.62 * out(u / 0.5), x = W / 2, y = H * 0.56;
      g.fillStyle = way.a; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.strokeStyle = way.b; g.lineWidth = R * 0.03;
      for (let i = 0; i < 6; i++) { const f = Math.cos((((i / 6 + u * 0.09) % 1)) * Math.PI); g.beginPath(); g.ellipse(x, y, Math.abs(f) * R, R, 0, f < 0 ? Math.PI / 2 : -Math.PI / 2, f < 0 ? Math.PI * 1.5 : Math.PI / 2); g.stroke(); }
      for (const f of [-0.6, -0.2, 0.2, 0.6]) { const w = Math.sqrt(1 - f * f) * R; g.beginPath(); g.ellipse(x, y + f * R, w, w * 0.12, 0, 0, Math.PI); g.stroke(); }
    },
    // A thought going round and round.
    spiral(g, { W, H, way }, u) {
      const S = Math.hypot(W, H) * 0.6; g.lineCap = "round";
      for (const k of [0, 1]) { g.strokeStyle = k ? way.a : way.b; g.lineWidth = Math.min(W, H) * 0.05; g.beginPath(); for (let i = 0; i <= 150 * out(u / 0.8); i++) { const f = i / 150, a = f * TAU * 2.6 + k * Math.PI - u * 0.9; g.lineTo(W / 2 + Math.cos(a) * S * f, H / 2 + Math.sin(a) * S * f); } g.stroke(); }
    },
    // A board of squares that turn over in waves.
    checker(g, { W, H, way }, u) {
      const n = W > H ? 10 : 6, z = W / n, rows = Math.ceil(H / z);
      for (let y = 0; y < rows; y++) for (let x = 0; x < n; x++) { const v = wait(u, (x + y) * 0.025), f = clamp(v / 0.18) * Math.abs(Math.cos(Math.max(0, Math.sin(u * 1.5 - (x + y) * 0.32)) ** 6 * Math.PI)); if ((x + y) % 2 || !f) continue; g.fillStyle = (x + y) % 4 ? way.a : way.b; g.fillRect((x + 0.5) * z - (z * f) / 2, y * z, z * f, z); }
    },
    // The last shot of an old film: the picture closing to a circle.
    iris(g, { W, H, way }, u) {
      const far = Math.hypot(W, H) * 0.52, R = lerp(far, W > H ? W * 0.46 : H * 0.46, out(wait(u, 0.1) / 1.2)) * (1 + 0.012 * Math.sin(u * 2));
      for (const [k, c] of [[1.05, way.b], [1, way.a]]) { g.fillStyle = c; g.beginPath(); g.rect(0, 0, W, H); g.ellipse(W / 2, H / 2, R / k * (W > H ? 1 : 0.62), R / k * (W > H ? 0.62 : 1), 0, 0, TAU, true); g.fill(); }
    },
    // Towers of every height, going up.
    skyline(g, { W, H, way, phase }, u) {
      for (const k of [0, 1]) { const n = (W > H ? 13 : 7) + k * 2; g.fillStyle = k ? way.a : way.b; for (let i = 0; i < n; i++) { const r = (Math.sin(i * 38.7 + phase + k * 9) + 1) / 2, h = H * (0.62 - k * 0.26 + 0.3 * r) * out(wait(u, i * 0.03 + k * 0.08) / 0.4) * (1 + 0.008 * Math.sin(u * 2 + i)); g.fillRect((W * i) / n, H - h, W / n + 1, h); } }
    },
  });
  const SETS = {
    night: SCENERY.stars, drive: SCENERY.road, mad: SCENERY.jag, sing: SCENERY.staff, party: SCENERY.confetti, cash: SCENERY.slips, smile: SCENERY.arcs, sad: SCENERY.rain, hurt: SCENERY.jag, lie: SCENERY.halves, change: SCENERY.halves,
    wake: SCENERY.dawn, again: SCENERY.frames, strong: SCENERY.rays, low: SCENERY.pit, sweet: SCENERY.blobs, magic: SCENERY.stars, shot: SCENERY.shards, wicked: SCENERY.teeth, pray: SCENERY.beams, home: SCENERY.windows, world: SCENERY.globe,
    live: SCENERY.blobs, end: SCENERY.iris, mind: SCENERY.spiral, city: SCENERY.skyline, reach: SCENERY.streaks(0, 1), play: SCENERY.checker, move: SCENERY.bands, feel: SCENERY.rings, recall: SCENERY.spot,
    yearn: SCENERY.drawnIn, alone: SCENERY.spot, stop: SCENERY.bars, look: SCENERY.spot, no: SCENERY.cross, yes: SCENERY.rays, hit: SCENERY.shards, die: SCENERY.curtain, ring: SCENERY.rings,
    walk: SCENERY.streaks(-1, 0), open: SCENERY.doors, drunk: SCENERY.bands, endless: SCENERY.frames, heavy: SCENERY.slab, pull: SCENERY.drawnIn, slow: SCENERY.curtain, talk: SCENERY.meter,
    toss: SCENERY.streaks(0, 1), find: SCENERY.spot, mend: SCENERY.drawnIn, stand: SCENERY.bars, sit: SCENERY.slab, bite: SCENERY.teeth, mess: SCENERY.slips, work: SCENERY.checker, silly: SCENERY.confetti, smooth: SCENERY.bands,
    shut: SCENERY.doors, count: SCENERY.bars, crown: SCENERY.rays, write: SCENERY.staff, trip: SCENERY.streaks(-1, 0), flap: SCENERY.streaks(1, 0), weak: SCENERY.pit, drip: SCENERY.blobs, come: SCENERY.drawnIn, go: SCENERY.road,
    try: SCENERY.streaks(0, 1), tied: SCENERY.frames, beg: SCENERY.beams, strut: SCENERY.spot, crowd: SCENERY.confetti, bass: SCENERY.rings, pop: SCENERY.shards, cheer: SCENERY.arcs, solid: SCENERY.slab, lean: SCENERY.halves,
    fall: SCENERY.streaks(0, -1), rise: SCENERY.streaks(0, 1), run: SCENERY.streaks(-1, 0), jump: SCENERY.streaks(0, 1), burn: SCENERY.flames,
    wave: SCENERY.sea, shine: SCENERY.rays, grow: SCENERY.rays, beat: SCENERY.rings, shake: SCENERY.shards, break: SCENERY.shards, cut: SCENERY.shards, cold: SCENERY.shards, blow: SCENERY.streaks(1, 0), tick: SCENERY.rays, swing: SCENERY.rings,
  };

  function solo(env, words) {
    const { W, H, roll, way } = env;
    let peak = -1;
    words.forEach((w, i) => { if (w.act && (peak < 0 || w.end - w.start > words[peak].end - words[peak].start)) peak = i; });
    if (peak < 0) return crowd(env, words);
    const word = words[peak], star = setType([word], face(env, 0), roll() < Math.max(0.35, env.mood.shout));
    const turned = H > W * 1.2 && star.text.length > 6 && word.act !== "fall" && word.act !== "rise";
    // Words that spread need the room to.
    const f = fit(star, turned ? H * 0.74 : W * 0.8, (turned ? W * 0.62 : H * 0.44) * (word.act === "own" || word.act === "city" ? 0.88 : 1), 1.7), room = roomFor(f, turned ? H : W, turned ? W : H), enter = roll.pick(env.mood.hits);
    // The rest of the line: big while it's all there is, then a caption.
    const aside = (list) => (list.length ? gather(list, H > W ? 4 : 3, H > W ? 0.25 : 0.45).map((b, i) => ({ type: setType(b, i % 2 ? env.cast.voice : face(env, i + 1), false), enter: roll.pick(env.mood.hits) })) : []);
    const before = aside(words.slice(0, peak)), after = aside(words.slice(peak + 1));
    const seed = Math.floor(roll() * 999), scenery = SETS[word.act];
    // What's left between the captions is the word's, with some over for how it moves.
    const small = Math.min(H * clamp(0.27 / Math.max(1, before.length, after.length), 0.1, 0.16), W * 0.16), top = before.length ? H * 0.035 + small * before.length : 0, foot = after.length ? H * 0.965 - small * after.length : H;
    const size = room * Math.min(1, (foot - top) / ((turned ? f.w * 1.08 : f.h * (word.act === "smile" || word.act === "sad" ? 1.36 : 1.1)) * room)), middle = before.length || after.length ? (top + foot) / 2 : H / 2;
    const rows = (g, list, t, y, h, wide) => list.forEach(({ type, enter }, i) => {
      const box = fit(type, W * wide, h * 0.86, 1.3);
      g.save(); g.translate(W / 2, y + h * (i + 0.5)); overprint(g, env, box.cut, box.w, box.h, t, enter, way.hero, joltAt(type.words, t)); g.restore();
    });
    return (g, t, age) => {
      const u = t - star.start, jolt = joltAt([word], t);
      const up = before.length ? inOut((u + 0.2) / 0.2) : 1, big = H * 0.84 / Math.max(1, before.length);
      if (u > 0) { if (scenery) scenery(g, env, u, jolt); else plateBehind(g, env, t, u, seed, 1.1); }
      rows(g, before, t, lerp(H * 0.08, H * 0.035, up), lerp(big, small, up), lerp(0.88, 0.8, up));
      if (u < -FLIGHT) return;
      const z = 1 + 0.05 * out(u / 2);
      g.save(); g.translate(W / 2, middle + H * ({ rise: 0.13, jump: 0.1, fall: -0.03 }[word.act] || 0)); g.rotate(turned ? -Math.PI / 2 : 0); g.scale(z, z);
      overprint(g, env, f.cut, f.w * size, f.h * size, t, enter, way.hero, jolt); g.restore();
      rows(g, after, t, H * 0.965 - small * after.length, small, 0.8);
    };
  }

  /* Soft focus. Real blur filters don't work in every browser's canvas, so shrink and regrow instead. */

  function soften(source, levels) {
    const scale = (from, w, h) => {
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
      const g = watch(c).getContext("2d");
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      g.drawImage(from, 0, 0, c.width, c.height);
      return c;
    };
    const halves = [source];
    for (let i = 1; i <= levels; i++) halves.push(scale(halves[i - 1], halves[i - 1].width / 2, halves[i - 1].height / 2));
    return halves.map((c, i) => {
      for (let k = i; k > Math.min(2, i - 1) && k > 1; k--) c = scale(c, halves[k - 1].width, halves[k - 1].height);
      return c;
    });
  }

  // Words as a photograph that can be pulled in and out of focus.
  function photograph(type, w, h, colour) {
    const f = fit(type, w, h, 1), pad = 90, k = Math.min(1, 900 / f.w);
    const c = watch(document.createElement("canvas"));
    c.width = Math.ceil(f.w * k + pad * 2); c.height = Math.ceil(f.h * k + pad * 2);
    const g = c.getContext("2d");
    g.fillStyle = colour;
    g.translate(c.width / 2, c.height / 2);
    draw(g, f.cut, f.w * k, f.h * k, 1e9);
    const prints = soften(c, 5), W = c.width / k, H = c.height / k;
    return (g, focus, alpha, zoom = 1, rough = false) => {
      if (alpha < 0.01) return;
      const at = rough ? Math.round(clamp(focus, 0, 5)) : clamp(focus, 0, 5), lo = Math.floor(at), hi = Math.min(5, lo + 1), mix = at - lo;
      const w = W * zoom, h = H * zoom;
      g.globalAlpha = clamp(alpha) * (1 - mix); if (g.globalAlpha > 0.004) g.drawImage(prints[lo], -w / 2, -h / 2, w, h);
      g.globalAlpha = clamp(alpha) * mix; if (g.globalAlpha > 0.004) g.drawImage(prints[hi], -w / 2, -h / 2, w, h);
      g.globalAlpha = 1;
    };
  }

  // Shoegaze: phrases swell out of the blur, hang, and dissolve into their own reverb.
  function bloom(env, words, _more, { size = 1, still = false } = {}) {
    const { W, H, roll, way } = env;
    const look = env.cast.loud[env.lean];
    const phrases = beats(words, Math.max(2, Math.ceil(words.length / (W > H ? 3 : 2))), W > H ? 1.1 : 0.55);
    const items = phrases.map((b, i) => {
      const type = setType(b, roll() < 0.2 ? env.cast.odd : look, false);
      const w = W * (W > H ? 0.74 : 0.9) * size, h = H * (W > H ? 0.34 : 0.2) * size;
      return {
        type, sharp: photograph(type, w, h, way.hero), wet: photograph(type, w, h, i % 2 ? way.a : way.b),
        x: still ? 0 : (roll() - 0.5) * (W > H ? 0.12 : 0.04), y: still ? 0 : phrases.length === 1 ? 0 : lerp(-0.2, 0.2, i / (phrases.length - 1)) + (roll() - 0.5) * 0.04,
        way: roll.sign(), next: phrases[i + 1] && phrases[i + 1][0].start,
      };
    });
    const pose = (it, t) => {
      const come = clamp((t - it.type.start + 0.4) / 0.95), go = it.next ? (still ? clamp((t - it.next + 0.45) / 0.6) : clamp((t - it.next - 0.1) / 2.4)) : 0;
      const ease = come * come * (3 - 2 * come);
      return { alpha: ease * (1 - go) ** 1.6, focus: lerp(4.2, 0.15, ease) + go * 4, zoom: lerp(0.94, 1, ease) + (t - it.type.start) * 0.018 + go * 0.14 };
    };
    return (g, t) => {
      for (const it of items) {
        if (t < it.type.start - 0.4 || (it.next && t > it.next + 3.4)) continue;
        const drift = t - it.type.start;
        g.save();
        g.translate(W * (0.5 + it.x) + it.way * drift * W * 0.008, H * (0.5 + it.y) - drift * H * 0.004);
        // A delay pedal, but for letters.
        for (let k = 3; k >= 1; k--) {
          const p = pose(it, t - k * 0.27);
          g.save(); g.translate(it.way * k * W * 0.022, k * H * 0.012 * it.way); g.rotate(it.way * k * 0.006);
          it.wet(g, Math.max(1.6, p.focus + k * 0.7), p.alpha * (0.85 - k * 0.17), p.zoom + k * 0.05, true); g.restore();
        }
        const p = pose(it, t);
        it.wet(g, 3, p.alpha * 0.6, p.zoom * 1.02, true);
        it.sharp(g, p.focus, p.alpha, p.zoom);
        g.restore();
      }
    };
  }

  // The same words twice: vast and out of focus behind, small and clear in front.
  function tide(env, words, more) {
    const { W, H, roll, way } = env;
    const front = bloom(env, words, more, { size: 0.72, still: true });
    const vast = beats(words, 3, 1.2).map((b, i) => ({ start: b[0].start, print: photograph(setType(b, env.cast.voice, false), W * 1.9, H * 0.95, i % 2 ? way.a : way.b), way: i % 2 ? 1 : -1 }));
    const tilt = (roll() - 0.5) * 0.16;
    return (g, t, age) => {
      vast.forEach((v, i) => {
        const seen = clamp((t - v.start + 0.6) / 1.6);
        if (!seen) return;
        g.save(); g.translate(W * (0.5 + v.way * (0.16 - age * 0.035)), H * (0.5 + (i - (vast.length - 1) / 2) * 0.28)); g.rotate(tilt);
        v.print(g, 3, seen * 0.75, 1 + age * 0.015, true); g.restore();
      });
      front(g, t, age);
    };
  }

  // One phrase at a time, as big as it goes, for the scenes below. Each fades as the next one comes.
  function spotlit(env, words, { most = 3, w = 0.88, h, colours, voice }) {
    const { W, H, roll, way } = env, wide = W > H, loud = env.cast.loud[env.lean];
    const list = gather(words, 8, wide ? 1.2 : 0.8).flatMap((b) => (b.length > most + 1 ? [b.slice(0, Math.ceil(b.length / 2)), b.slice(Math.ceil(b.length / 2))] : [b]));
    return list.map((b, i) => {
      const type = setType(b, voice || (roll() < 0.18 ? env.cast.odd : loud), false), next = list[i + 1];
      return { type, w: W * w, h: H * (h || (wide ? 0.56 : 0.3)), start: b[0].start, end: next ? next[0].start : Infinity, prints: (colours || [way.hero, way.a, way.b]).map((c) => photograph(type, W * w, H * (h || (wide ? 0.56 : 0.3)), c)), side: roll.sign() };
    });
  }
  // Seen from just before it's sung until the next has taken over: [how far in, how far gone].
  const shown = (it, t, lead = 0.35, leave = 0.7) => [inOut(clamp((t - it.start + lead) / (lead + 0.12))), clamp((t - it.end + 0.25) / leave)];

  // Light pours through the letters from a lamp wandering behind them.
  function beam(env, words, { until }) {
    const { W, H } = env, items = spotlit(env, words, { w: 0.8, h: W > H ? 0.72 : 0.36 }), lights = env.melted ? env.melted.lamps : [glow(env.way.a)], n = 8;
    return (g, t) => {
      for (const it of items) {
        const [come, go] = shown(it, t); if (!come || go >= 1) continue;
        const u = t - it.start, flash = Math.exp(-Math.max(0, u) / 0.5) * come, x = it.side * W * 0.46 * Math.cos(u * 0.95 + 0.5), y = -H * 0.24 + H * 0.16 * Math.sin(u * 0.9), a = come * (1 - go) ** 1.5, sung = env.voice.hold(t), long = 0.115 + 0.06 * flash + 0.012 * Math.sin(u * 1.7) + 0.03 * go + 0.075 * sung;
        g.save(); g.translate(W / 2, H * 0.52); g.globalCompositeOperation = "screen";
        lamp(g, lights[0], x, y, Math.max(W, H) * (0.75 + 0.35 * flash + 0.25 * sung), a * (0.42 + 0.34 * Math.max(flash, 0.8 * sung)));
        for (let k = n; k >= 1; k--) { const z = 1 + k * long; g.save(); g.translate(x * (1 - z), y * (1 - z)); it.prints[k % 3 ? 1 : 0](g, k > 4 ? 3 : 2, a * (k < 3 ? 0.1 : 0.26 + 0.3 * flash) * (1 - k / (n + 1)), z, true); g.restore(); }
        g.globalCompositeOperation = "source-over";
        it.prints[0](g, 3, a * (0.2 + 0.3 * flash), 1.015, true); it.prints[0](g, lerp(4, 0.1, come) + go * 4, a, 1 + u * 0.008 + go * 0.12); g.restore();
      }
    };
  }

  // Floating forwards through the words: each comes into focus as it's sung, then slides past.
  function deep(env, words) {
    const { W, H } = env, wide = W > H, items = spotlit(env, words, { most: 2, w: wide ? 0.62 : 0.84, h: wide ? 0.4 : 0.22 });
    const spot = (i) => [Math.sin(i * 2.4 + env.phase) * W * (wide ? 0.09 : 0.02), Math.cos(i * 1.9 + env.phase) * H * (wide ? 0.13 : 0.15)];
    return (g, t) => {
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i], u = t - it.start, off = Math.max(0, t - Math.min(it.end - 0.15, it.start + 3)), far = Math.max(0, -u); if (far > 1.6) continue;
        const z = (1 / (1 + far * 1.5)) * (1 + Math.max(0, u) * 0.05) * Math.exp(off * 2.2), a = far ? clamp(1 - far / 1.6) ** 2 * 0.22 + (far < 0.3 ? 0.78 * (1 - far / 0.3) : 0) : clamp(1 - off / 0.7) ** 1.3; if (a <= 0.01) continue;
        const [x, y] = spot(i), focus = far ? Math.min(5, 0.6 + far * 7) : Math.min(5, off * 7);
        g.save(); g.translate(W / 2 + x * z * 1.1, H / 2 + y * z * 1.1); g.rotate(it.side * (0.02 + off * 0.05)); g.globalCompositeOperation = "screen";
        for (let k = 3; k >= 1; k--) it.prints[1 + (k % 2)](g, Math.min(5, focus + 1 + k * 0.7), a * 0.42, z * (1 - k * 0.075), true);
        g.globalCompositeOperation = "source-over"; it.prints[0](g, 3.4, a * 0.45, z * 1.02, true); it.prints[0](g, focus, a, z); g.restore();
      }
    };
  }

  // Three colours of light that make white where they meet, which is on the beat.
  // Too fine to be split into colours and still be read.
  const SLIGHT = new Set(["monoton", "poiret", "italiana", "pinyon", "neon", "jost"]);
  function prism(env, words) {
    const { W, H } = env, wide = W > H, items = spotlit(env, words, { most: 2, h: wide ? 0.68 : 0.34, voice: SLIGHT.has(env.cast.loud[env.lean]) ? "any" : null, colours: ["#ff4a5e", "#3fe08a", "#5a6bff", env.way.hero] });
    return (g, t) => {
      for (const it of items) {
        const [come, go] = shown(it, t, 0.6); if (!come || go >= 1) continue;
        const u = Math.max(0, t - it.start), apart = 1 - come + (0.27 + 0.1 * Math.sin(u * 1.5)) * (1 - Math.exp(-u / 0.9)) + 0.32 * env.voice.hold(t) + go * 0.7, a = Math.min(1, come * 1.4) * (1 - go) ** 1.4, white = Math.exp(-u / 0.35) * (come >= 1 ? 1 : come ** 4);
        g.save(); g.translate(W / 2, H / 2); g.globalCompositeOperation = "screen";
        it.prints.slice(0, 3).forEach((print, k) => {
          const turn = (k * TAU) / 3 + env.phase + t * 0.75, x = Math.cos(turn) * apart * W * 0.12, y = Math.sin(turn) * apart * H * 0.16;
          g.save(); g.translate(x, y); g.rotate(it.side * apart * 0.12 * (k - 1)); if (k === 1) print(g, 4, a * 0.5, 1.03, true); print(g, apart * 2.4, a * lerp(0.62, 1, white), 1 + u * 0.01 + apart * 0.1 * k); g.restore();
        });
        it.prints[3](g, 4, a * white * 0.16, 1.05, true);
        // The colours come apart, the word itself stays: solid, with a little shade round it.
        g.globalCompositeOperation = "source-over"; it.shade ||= photograph(it.type, it.w, it.h, blend(env.way.ground, "#000000", 0.35)); it.shade(g, 2, a * 0.6 * clamp(1 - go * 2) * come, 1 + u * 0.01, true); it.prints[3](g, 0.1, a * clamp(1 - go * 2) * come, 1 + u * 0.01); g.restore();
      }
    };
  }

  // Words lying under water, with their colours a little deeper down.
  function ripple(env, words) {
    const { W, H, way } = env, wide = W > H, most = wide ? 3 : 4, rows = beats(words, most, 0.9).map((b) => setType(b, env.cast.loud[env.lean], false)), rh = (H * (wide ? 0.78 : 0.62)) / Math.max(2, rows.length), k = Math.min(1, 1100 / W), pool = document.createElement("canvas"), ink2 = document.createElement("canvas");
    pool.width = ink2.width = Math.ceil(W * k); pool.height = ink2.height = Math.ceil(H * k);
    const c = pool.getContext("2d"), d = ink2.getContext("2d"), fits = rows.map((type) => fit(type, W * 0.86, rh * 0.86, 1.05));
    return (g, t) => {
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, pool.width, pool.height); c.setTransform(k, 0, 0, k, 0, 0);
      fits.forEach((f, i) => { c.save(); c.translate(W / 2 + (i % 2 ? 1 : -1) * W * 0.02, H / 2 + (i - (fits.length - 1) / 2) * rh); c.fillStyle = way.hero; draw(c, f.cut, f.w, f.h, t, "drift"); c.restore(); });
      const wash = swellAt(words, t) + 1.5 * env.voice.hold(t), step = Math.max(3, Math.round(pool.height / 130)), warp = (much, phase, y) => much * (Math.sin(y * 0.018 / k - t * 1.7 + phase) + 0.5 * Math.sin(y * 0.047 / k + t * 2.3 + phase * 2));
      const layer = (from, much, phase, dx, dy, alpha) => { g.globalAlpha = alpha; for (let y = 0; y < pool.height; y += step) g.drawImage(from, 0, y, pool.width, step, dx + warp(much, phase, y), y / k + dy + warp(much * 0.3, phase + 1, y), W, step / k + 0.6); };
      g.save(); g.globalCompositeOperation = "screen";
      [[way.a, 2.1, 0.016, 0.03], [way.b, 4, -0.02, 0.06]].forEach(([colour, phase, dx, dy]) => { d.globalCompositeOperation = "copy"; d.drawImage(pool, 0, 0); d.globalCompositeOperation = "source-in"; d.fillStyle = colour; d.fillRect(0, 0, ink2.width, ink2.height); layer(ink2, W * (0.014 + 0.008 * wash), phase, W * dx, H * dy, 0.85); });
      g.globalCompositeOperation = "source-over"; layer(pool, W * 0.0045, 0, 0, 0, 1); g.restore();
    };
  }

  // Between verses, the title hangs in the light.
  function lull(env, _words, { title, shot }) {
    const { W, H, way } = env;
    const words = window.Lyrics.splitWords((shot && shot.motif) || title).slice(0, 6), type = setType(words.map((w) => ({ ...w, start: 0, end: 0.1 })), env.cast.voice, false);
    if (env.melted) return env.roll.pick([beam, beam, prism, ripple, deep])(env, words.map((w, i) => ({ ...w, start: shot.from + 1.2 + i * 0.5, end: shot.from + 6 })), {});
    const one = photograph(type, W * 1.5, H * 0.8, way.a), two = photograph(type, W * 1.1, H * 0.6, way.mode === "multiply" ? blend(way.ground, way.hero, 0.5) : way.b);
    return (g, t, age) => {
      const seen = clamp(age / 2.5);
      g.save(); g.translate(W * (0.6 - age * 0.012), H * 0.42); one(g, 3.6 + Math.sin(age * 0.5) * 0.6, seen * 0.7); g.restore();
      g.save(); g.translate(W * (0.42 + age * 0.012), H * 0.62); two(g, 2.7 + Math.sin(age * 0.4 + 2) * 0.8, seen * 0.7); g.restore();
    };
  }

  // Folk and ballads: a page with a picture tipped in, words written on to it.
  function page(env, words) {
    const { W, H, roll, way } = env, tall = H > W, list = beats(words, tall ? 5 : 3, 1), high = (H * 0.84) / list.length;
    const rows = list.map((b, i) => { const type = setType(b, roll() < 0.15 ? env.cast.odd : env.cast.loud[(env.lean + (list.length > 3 ? i : 0)) % env.cast.loud.length], false), f = fit(type, W * 0.84, Math.min(high * 0.86, H * (tall ? 0.25 : 0.5)), 1.35); return { type, f, x: (i % 2 ? 1 : -1) * (env.lean ? 1 : -1) * (W * 0.86 - f.w) * 0.42 }; });
    const full = rows.reduce((a, r) => a + r.f.h, 0), gap = Math.min(H * 0.06, (H * 0.88 - full) / rows.length); let y = H / 2 - (full + gap * (rows.length - 1)) / 2; for (const r of rows) { r.y = y + r.f.h / 2; y += r.f.h + gap; }
    // The record sleeve fills the page, cut into strips that slide past one another.
    const n = tall ? 6 : 4, S = Math.max(W, H) * 1.18, strips = Array.from({ length: n }, (_, i) => ({ go: (i % 2 ? 1 : -1) * (0.035 + roll() * 0.03), p: roll() * TAU, h: 0.7 + roll() * 0.6 })), sum = strips.reduce((a, s) => a + s.h, 0);
    return (g, t, age) => {
      g.save(); g.globalAlpha *= 0.62; [way.a, way.b].forEach((c, k) => { const pic = env.plate(c); let y = 0; for (const s of strips) { const h = s.h / sum, x = W * (s.go * (age + 0.4) + 0.05 * Math.sin(t * 0.55 + s.p)) + k * S * 0.012; g.drawImage(pic, 0, pic.height * y, pic.width, pic.height * h, W / 2 - S / 2 + x, H / 2 - S / 2 + S * y + k * S * 0.006, S, S * h + 0.6); y += h; } }); g.restore();
      rows.forEach(({ type, f, x, y }, i) => {
        const u = t - type.start, float = Math.sin(t * 0.8 + i * 1.4);
        g.save(); g.translate(W / 2 + x * (1 - 0.06 * clamp(u / 3)) + float * W * 0.012, y + Math.cos(t * 0.7 + i) * H * 0.006); g.rotate(float * 0.012); const z = 1 + 0.02 * clamp(u / 2); g.scale(z, z);
        halo(g, env, f, 1, 1, t, "drift"); g.globalCompositeOperation = "source-over"; g.fillStyle = way.hero; draw(g, f.cut, f.w, f.h, t, "drift", { landed: true }); g.restore();
      });
    };
  }

  // A soft round light, or with `edge` one that's out of focus.
  function glow(colour, edge) {
    const c = document.createElement("canvas"); c.width = c.height = 192;
    const g = c.getContext("2d"), f = g.createRadialGradient(96, 96, 0, 96, 96, 96), at = (k, a) => f.addColorStop(k, `rgba(255,255,255,${a})`);
    if (edge) { at(0, 0.5); at(0.8, 0.6); at(0.9, 0.95); at(0.95, 0.4); at(1, 0); } else for (let i = 0; i <= 10; i++) at(i / 10, Math.cos((i / 10) * Math.PI) * 0.5 + 0.5);
    g.fillStyle = f; g.fillRect(0, 0, 192, 192); g.globalCompositeOperation = "source-in"; g.fillStyle = colour; g.fillRect(0, 0, 192, 192);
    return c;
  }
  const lamp = (g, light, x, y, size, alpha) => { if (alpha < 0.005) return; g.globalAlpha = clamp(alpha); g.drawImage(light, x - size / 2, y - size / 2, size, size); g.globalAlpha = 1; };
  // How bright the singing is just now. It comes up quickly and dies away slowly.
  function swellAt(words, t) {
    let b = 0;
    for (const w of words) if (t > w.start - 0.15) b = Math.max(b, clamp((t - w.start + 0.15) / 0.3) * Math.exp(-Math.max(0, t - w.end) / 0.9));
    return b;
  }

  /* What sits behind everything, by mood. */
  let GROUND = null; // see grounds.js
  // Light and ink share the album's palette. These paths are drawn behind
  // the live words and restored before the scene chooses its blend mode.
  function spectrum(g, x, y, a, b, stops) {
    const f = g.createLinearGradient(x, y, a, b);
    for (const [k, c] of stops) f.addColorStop(k, c);
    return f;
  }
  function star(g, x, y, r) {
    g.beginPath(); g.moveTo(x, y - r);
    g.quadraticCurveTo(x + r * .035, y, x + r * .65, y);
    g.quadraticCurveTo(x + r * .035, y, x, y + r);
    g.quadraticCurveTo(x - r * .035, y, x - r * .65, y);
    g.quadraticCurveTo(x - r * .035, y, x, y - r); g.fill();
  }
  const BACKDROPS = {
    // A soft-focus cover photographed through a hanging crystal curtain.
    wash(g, env, t) {
      const { W, H, way, phase, melted } = env, m = Math.min(W, H);
      const s = Math.hypot(W, H) * 1.15, breathe = swellAt(env.words, t);
      g.save(); g.globalCompositeOperation = "source-over";
      g.save(); g.translate(W / 2, H / 2); g.rotate(t * .023);
      g.drawImage(melted, -s / 2, -s / 2, s, s); g.restore();
      g.fillStyle = way.ground; g.globalAlpha = .36; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "screen";
      const up = (env.chorus ? .83 : .55) + .21 * breathe;
      melted.lamps.forEach((l, i) => lamp(g, l,
        W * (.5 + .47 * Math.sin(t * (.13 + i * .04) + i * 2.2 + phase)),
        H * (.5 + .45 * Math.cos(t * (.1 + i * .05) + i * 1.7 + phase)),
        s * (.8 - i * .1), up * (.8 - i * .14)));
      for (let i = 0; i < 21; i++) {
        const near = .3 + (i * 7 % 10) / 10;
        const y = H * (1.13 - ((i * .618 + t * .016 * near) % 1 + 1) % 1 * 1.32);
        const x = W * (.5 + (i % 2 ? 1 : -1) * (.44 - .22 * (i % 7) / 7 + .05 * Math.sin(t * .35 + i)));
        const z = .5 + .5 * Math.sin(t * .83 + i * 2.7 + phase), r = m * (.014 + .057 * near * near);
        lamp(g, melted.dust, x, y, r * 2, (.06 + .15 * z) * up);
        if (i % 3 === 1) {
          g.fillStyle = way.hero; g.globalAlpha = .085 + .31 * z ** 4;
          star(g, x, y, r * (.3 + .7 * z));
        }
      }
      g.restore();
    },

    // Stacked oscilloscope traces. Each word excites a travelling ridge.
    scan(g, { W, H, way, phase }, t, jolt) {
      g.save(); g.globalCompositeOperation = "source-over";
      const m = Math.min(W, H), n = Math.round(clamp(H / 11, 24, 66)), step = H / n;
      const trace = spectrum(g, 0, 0, W, 0, [[0, way.a], [.32, way.b], [.6, way.a], [1, way.b]]);
      const p = .5 + .25 * Math.sin(t * .83 + phase);
      g.lineJoin = "round";
      for (let i = -4; i <= n + 4; i++) {
        const v = i / n, w = v * 3.8 + phase - t * .91;
        const peak = p + .16 * Math.sin(w * 1.85);
        g.beginPath();
        for (let j = 0; j <= 48; j++) {
          const u = j / 48, d = (u - peak) * 6;
          const ridge = (1 + .5 * Math.sin(17 * u + w * 4)) / (1 + d * d);
          const y = i * step - ridge * m * (.105 + .025 * jolt) + step * .45 * Math.sin(w * 6 + u * 13);
          if (!j) g.moveTo(0, y); else g.lineTo(u * W, y);
        }
        g.lineWidth = i % 8 ? Math.max(.75, m * .0024) : Math.max(1.15, m * .0052);
        g.globalAlpha = (.18 + .21 * Math.cos(w * 3) ** 2) * (1 - .5 * Math.sin(v * Math.PI) ** 2);
        g.strokeStyle = i % 8 ? trace : way.a; g.stroke();
      }
      g.restore();
    },

    // A woodcut sunburst with two printing plates and short broken rays.
    burst(g, { W, H, way, phase }, t, jolt) {
      const r = Math.hypot(W, H), m = Math.min(W, H), opacity = g.globalAlpha;
      g.save(); g.globalCompositeOperation = "source-over";
      g.translate(W * (.5 + .09 * Math.cos(phase)), H * .49);
      g.rotate(.12 * Math.sin(t * .65 + phase));
      const n = 23;
      for (let i = 0; i < n; i++) {
        g.rotate(TAU / n);
        const start = m * (.18 + .33 * (i * 19 % n) / n) * (1 - .12 * jolt);
        const width = r * (.035 + .086 * (i * 7 % n) / n);
        g.beginPath(); g.moveTo(start, 0);
        g.lineTo(r, -width); g.lineTo(r, width * .62); g.closePath();
        g.fillStyle = i % 3 ? way.b : way.a; g.globalAlpha = opacity * (.28 + .11 * (i % 2)); g.fill();
        g.beginPath(); g.moveTo(start + m * .07, m * .019); g.lineTo(r, r * .116);
        g.strokeStyle = way.a; g.lineWidth = m * (i % 4 ? .003 : .012);
        g.globalAlpha = opacity * .34; g.stroke();
        g.fillStyle = way.a;
        for (let j = 0; j < 5; j++) {
          g.beginPath(); g.arc(start + j * m * .041, 0, m * (.0015 + j * .0011), 0, TAU); g.fill();
        }
      }
      g.restore();
    },

    // The grooves in the sun continue into a perspective runway. Two ridges
    // of different depths drift past the fixed horizon at different speeds.
    grid(g, { W, H, way, phase }, t, jolt) {
      const m = Math.min(W, H), horizon = H * .59, x = W * (.5 + .085 * Math.sin(phase + t * .24));
      const r = m * (.31 + .01 * jolt), y = horizon - r * .73;
      g.save(); g.globalCompositeOperation = "source-over";
      g.globalAlpha = .42;
      g.fillStyle = spectrum(g, 0, horizon - r * 2.2, 0, horizon, [[0, way.ground], [.66, way.b], [1, way.a]]);
      g.fillRect(0, 0, W, horizon);
      g.fillStyle = way.a;
      for (let i = 0; i < 17; i++) star(g, W * ((i * .617) % 1), horizon * (.81 * ((i * .35) % 1)), m * (.004 + .011 * Math.cos(t + i) ** 4));
      g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
      g.fillStyle = spectrum(g, 0, y - r, 0, y + r, [[0, way.hero], [.32, way.a], [1, way.b]]);
      g.globalAlpha = .72;
      for (let i = 0; i < 14; i++) g.fillRect(x - r, y - r + i * r / 7, 2 * r, r / 7 * (1 - .05 * i));
      g.restore();
      for (let i = 0; i < 2; i++) {
        g.beginPath(); g.moveTo(0, horizon);
        for (let j = 0; j <= 48; j++) {
          const u = j / 48, a = u * 18 + .35 * (1 + i) * t + phase + i * 8;
          const h = (.36 + .22 * Math.sin(a) + .12 * Math.sin(4 * a)) * (i ? .66 : 1);
          g.lineTo(u * W, horizon - r * h * Math.abs(2 * u - 1));
        }
        g.lineTo(W, horizon); g.closePath();
        g.fillStyle = i ? way.ground : blend(way.ground, way.b, .47); g.globalAlpha = 1; g.fill();
      }
      g.fillStyle = spectrum(g, 0, horizon, 0, H, [[0, way.b], [.22, way.ground], [1, way.ground]]);
      g.globalAlpha = .34; g.fillRect(0, horizon, W, H - horizon);
      g.strokeStyle = way.a; g.globalAlpha = .4;
      for (let i = 0; i < 13; i++) {
        const u = (((i + t * 1.14) % 13 + 13) % 13) / 13;
        const dy = (H - horizon) * u ** 2.45;
        g.lineWidth = .55 + m * .004 * u;
        g.beginPath(); g.moveTo(0, horizon + dy); g.lineTo(W, horizon + dy); g.stroke();
      }
      g.lineWidth = Math.max(.7, m * .0026); g.beginPath();
      for (let i = -15; i <= 15; i++) {
        g.moveTo(x + i * W * .035, horizon); g.lineTo(x + i * W * .24, H);
      }
      g.stroke(); g.restore();
    },

    // Offset strips cut out of the same duotone poster. Avoid copying pixels
    // every frame: re-use the cover plate that the app already keeps.
    poster(g, env, t, jolt) {
      const { W, H, way } = env, k = Math.floor(env.phase * 99);
      g.save(); g.globalCompositeOperation = "source-over"; g.globalAlpha = .6;
      plateBehind(g, env, t, t - env.from, k, 1.15);
      for (const sign of [-1, 1]) {
        const y = H * (.5 + sign * .32);
        g.save(); g.translate(W / 2, y); g.rotate(-.08 * sign);
        g.fillStyle = way.a; g.globalAlpha = .32; g.fillRect(-W, -H * .094, W * 2, H * .19);
        g.beginPath(); g.rect(-W, -H * .09, 2 * W, H * .18); g.clip();
        g.translate(-W / 2 + W * sign * (.09 + .03 * jolt), -y);
        g.globalAlpha = .89;
        plateBehind(g, env, t, t - env.from, k, 1.4);
        g.restore();
      }
      g.restore();
    },

    // Nested two-colour ribbons, scored like a vinyl groove. One highlight
    // moves along the arc instead of pulsing the brightness of the whole frame.
    rings(g, { W, H, phase, way }, t, jolt) {
      const r = Math.hypot(W, H), k = Math.floor(phase * 4) % 4;
      const x = k % 2 ? W * 1.04 : -W * .04, y = k > 1 ? H * 1.04 : -H * .04;
      g.save(); g.globalCompositeOperation = "source-over";
      g.translate(x, y); g.scale(k % 2 ? -1 : 1, k > 1 ? -1 : 1);
      const a = Math.PI / 4 + .67 * Math.sin(phase + t * .61);
      for (let i = 0; i < 6; i++) {
        const d = r * (.115 + .168 * i + .013 * Math.sin(t * 1.34 - i * .65) + jolt * .008);
        const band = (dr, width, c, opacity, start = 0, end = Math.PI / 2) => {
          g.globalAlpha = opacity; g.strokeStyle = c; g.lineWidth = width * r;
          g.beginPath(); g.arc(0, 0, d + dr * r, start, end); g.stroke();
        };
        band(0, .095, i % 2 ? way.b : way.a, .46);
        band(-.061, .009, way.a, .57); band(.055, .004, way.b, .68);
        band(.034, .005, way.ground, .5);
        band(-.029, .01, way.hero, .18, a, a + .09);
      }
      g.restore();
    },
  };

  // For people who'd rather things held still: the whole line, words inking in.
  function still(env, words) {
    const { W, H, way } = env;
    const rows = beats(words, clamp(Math.round((H / W) * 5), 2, 5), 1.6).map((b) => b.map((w) => ({ w, type: setType([{ ...w, over: 0, run: undefined }], "any", false) })));
    const sized = rows.map((row) => {
      const cuts = row.map((x) => ({ ...x, cut: x.type.cuts[Math.min(1, x.type.cuts.length - 1)] }));
      const width = cuts.reduce((n, x) => n + x.cut.w + EM * 0.22, -EM * 0.22);
      const up = Math.max(EM * 0.6, ...cuts.map((x) => x.cut.a)), down = Math.max(0, ...cuts.map((x) => x.cut.h - x.cut.a));
      return { cuts, width, up, down, s: Math.min((W * 0.92) / width, (H * 0.8) / rows.length / EM) };
    });
    // Rows come in all sizes, so each one starts where the last one ended.
    const sizes = sized.map((r) => r.s), gap = Math.min(H * 0.035, EM * Math.max(0.2 * Math.min(...sizes), 0.12 * Math.max(...sizes))), tall = sized.reduce((n, r) => n + (r.up + r.down) * r.s, 0), k = Math.min(1, (H * 0.86 - gap * (sized.length - 1)) / tall);
    let top = (H - tall * k - gap * (sized.length - 1)) / 2;
    for (const r of sized) { r.s *= k; r.base = top + r.up * r.s; top += (r.up + r.down) * r.s + gap; }
    return (g, t) => sized.forEach((r) => {
      let x = W * 0.04;
      for (const c of r.cuts) {
        g.save();
        g.translate(x + (c.cut.w * r.s) / 2, r.base - (c.cut.a - c.cut.h / 2) * r.s);
        g.fillStyle = t >= c.w.start ? way.hero : way.a;
        draw(g, c.cut, c.cut.w * r.s, c.cut.h * r.s, 1e9);
        g.restore();
        x += (c.cut.w + EM * 0.22) * r.s;
      }
    });
  }

  /* ---------- Scenes for when nobody sings ---------- */

  // One to three words with room to be used as pattern. They've all landed already.
  const settled = (text) => window.Lyrics.splitWords(text).slice(0, 4).map((w) => ({ ...w, start: -9, end: -8.9 }));
  const lettered = (env, shot, shout = true) => setType(settled(shot.motif || "♪"), env.cast.loud[env.lean % env.cast.loud.length], shout);

  // So close to the letters that they turn into landscape.
  function macro(env, _words, { shot, until }) {
    const { W, H, roll, way } = env, type = lettered(env, shot), tall = H > W, way1 = roll.sign(), tilt = (roll() - 0.5) * 0.3 + (tall ? Math.PI / 2 : 0);
    const L = tall ? H : W, S = tall ? W : H, cut = type.cut(2.4), h = S * 1.75, w = Math.max(L * 1.9, Math.min((h * cut.w) / cut.h, L * 5)), far = Math.max(4, (until || env.from + 6) - env.from);
    return (g, t, age) => {
      const p = clamp(age / far) - 0.5, reach = Math.min(w * 0.34, L * 1.1);
      g.translate(W / 2, H / 2); g.rotate(tilt + age * 0.012 * way1);
      g.save(); g.translate(-way1 * p * reach * 1.5, S * 0.12); g.fillStyle = way.a; draw(g, cut, w * 1.12, h * 1.12, t, "slam"); g.restore();
      g.save(); g.translate(way1 * p * reach * 2, -S * 0.04); g.fillStyle = way.hero; draw(g, cut, w, h, t, "slam"); g.restore();
    };
  }

  // Rings of lettering turning against each other. The sheets are big, so only the shot on screen has them.
  let rings = {};
  function orbit(env, _words, { shot }) {
    const { W, H, roll, way } = env, cut = lettered(env, shot).cut(3), D = Math.hypot(W, H) * 1.04, px = Math.min(1500, Math.round(D * 1.3)), q = px / D, letters = spell(cut), spin = roll.sign();
    const print = () => {
      const sheets = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = c.height = px; const x = c.getContext("2d"); x.scale(q, q); x.translate(D / 2, D / 2); x.font = cut.font; x.textBaseline = "alphabetic"; return x; });
      let R = D / 2, n = 0;
      while (R > D * 0.07) {
        const size = R * 0.25, scale = size / cut.a, inner = R - size, unit = (cut.w + EM * 0.5) * scale, times = Math.max(1, Math.round((TAU * inner) / unit)), step = TAU / times, squeeze = (TAU * inner) / (unit * times), x = sheets[n % 2];
        x.fillStyle = n % 3 === 1 ? way.a : way.hero;
        for (let k = 0; k < times; k++) for (const l of letters) { x.save(); x.rotate(k * step + ((l.x + l.w / 2) / (cut.w + EM * 0.5)) * step); x.translate(0, -inner); x.scale(scale * squeeze, scale); x.fillText(l.s, -l.w / 2, 0); x.restore(); }
        R -= size * 1.14; n++;
      }
      return sheets;
    };
    const mine = {};
    const x0 = (roll() - 0.5) * 0.3, y0 = (roll() - 0.5) * 0.3;
    return (g, t, age) => {
      if (rings.owner !== mine) rings = { owner: mine, sheets: print() };
      const z = 1.25 + 0.05 * age;
      g.translate(W * (0.5 + x0 * 0.6), H * (0.5 + y0 * 0.6)); g.scale(z, z);
      rings.sheets.forEach((x, i) => { g.save(); g.rotate(spin * (i ? -0.13 : 0.1) * (age + 2 * (env.voice.flow(t) - t)) + i); g.drawImage(x.canvas, -D / 2, -D / 2, D, D); g.restore(); });
    };
  }

  // Rows of the same words, swelling and thinning as a wave goes through them.
  function swell(env, _words, { shot }) {
    const { W, H, roll, way } = env, type = lettered(env, shot), n = H > W ? 9 : 6, cut = type.cut(4), lean = (roll() - 0.5) * 0.16, deep = H + Math.abs(lean) * W, dir = roll.sign();
    const w = clamp(((deep / n) * 0.9 * cut.w) / cut.h, Math.min(W * 0.3, H * 0.4), W * 1.1), step = w + Math.min(W, H) * 0.05;
    return (g, t, age) => {
      const m = Array.from({ length: n }, (_, i) => 1.15 + Math.sin(age * 1.15 * dir + i * 0.85)), total = m.reduce((a, b) => a + b, 0);
      g.translate(W / 2, H / 2); g.rotate(lean); g.translate(-W / 2, -deep / 2);
      let y = 0;
      m.forEach((v, i) => {
        const h = (deep * v) / total, roam = ((((i % 2 ? 1 : -1) * age * W * 0.05 + i * step * 0.37) % step) + step) % step;
        if (i % 3 === 2) { g.fillStyle = way.a; g.fillRect(-W, y, W * 3, h + 1); }
        g.fillStyle = way.hero;
        for (let x = roam - step * 1.5; x < W * 1.2 + step; x += step) { g.save(); g.translate(x, y + h / 2); draw(g, cut, w, Math.max(1, h * 0.86), t, "slam"); g.restore(); }
        y += h;
      });
    };
  }

  // The light and colour of the cover, too soft to show a face, through a rippling blind.
  function slats(env) {
    const { W, H, roll, way } = env, across = H > W, L = across ? H : W, n = 16, S = Math.max(W, H) * 1.9, ox = roll() * 0.5, oy = roll() * 0.5, dir = roll.sign(), order = Array.from({ length: n }, (_, i) => (i * 7 + 3) % n);
    return (g, t, age) => {
      const pic = env.photo(way, true), k = pic.width / S, wide = L / n;
      g.globalCompositeOperation = "source-over";
      g.fillStyle = way.a; g.fillRect(0, 0, W, H);
      for (let i = 0; i < n; i++) {
        const wave = Math.sin(age * 0.9 * dir + i * 0.5), slip = wave * Math.min(W, H) * 0.2, a = i * wide, sx = ox * (S - W), sy = oy * (S - H), open = wide * (0.74 + 0.26 * Math.cos(age * 0.6 + i * 0.35));
        const [x, y, w, h] = across ? [0, a, W, open] : [a, 0, open, H];
        const from = order[i] * wide, px = clamp(sx + (across ? slip : from), 0, S - w), py = clamp(sy + (across ? from : slip), 0, S - h);
        g.drawImage(pic, px * k, py * k, w * k, h * k, x, y, w, h);
        env.encore?.(g, "tile", way.a, [x, y, w, h]);
      }
    };
  }
  const BREAKS = new Set(["macro", "orbit", "swell", "slats"]);

  const SCENES = { macro, orbit, swell, slats, crowd, columns, wheel, march, interlude, still, bloom, tide, beam, deep, prism, ripple, lull, page, tunnel, ribbon, cutout, solo };

  // Scenes that bring enough scenery of their own.
  // The ones that paint every corner themselves, so nothing behind them would ever be seen.
  const FULL = new Set();
  const STILL = new Set(); // no screen shake in these, however loud the genre
  const BUSY = new Set(["tunnel", "ribbon", "wheel", "solo", "march"]);
  // Scenes that are nothing but words, so there's no edge to show when the camera stands further back.
  const TURNS = new Set(["beam", "prism", "strings", "lasers", "chrome", "elastic", "contours", "emboss", "projector", "kaleido", "stitched", "swarm", "solo", "crowd", "shadows", "origami", "vellum", "sunpatch", "ink", "kiss", "stops"]);
  const LOOSE = new Set(["crowd", "columns", "slam", "march", "cutout", "elastic", "magnets", "swarm", "melt", "shatter", "ink", "stitched"]);
  // How likely the scenes in scenes/ are, worked out from the line.
  const SHARED = {};

  /* ---------- The director ---------- */

  const fold = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

  // What suits a quiet part, and what a big one: how far each scene leans, from -1 to 1.
  const LEANS = { murmur: -1, solo: -0.5, cutout: -0.4, ribbon: -0.5, elastic: -0.5, ink: -0.8, shadows: -0.5, projector: -0.2, origami: 0.2, chrome: 0.3, magnets: -0.4, signs: -0.4, echo: 0.2, flaps: 0.3, wheel: -0.3, stripes: -0.3, crowd: 0.3, columns: 0.3, dominoes: 0.4, march: 0.8, stack: 0.6, chase: 0.5, lift: 0.5, tunnel: 0.8, pile: 0.8, slam: 0.9, swarm: 0, kaleido: 0.3, melt: -0.3, shatter: 0.9, crossword: -0.1, marquee: 0.4, stitched: -0.6, globe: 0.1, fogged: -0.9, strings: -0.7, vellum: -0.8, emboss: -0.8, mobile: -0.7, contours: -0.4, sunpatch: -0.9, typed: -0.8,
    emblem: 0.1, flight: 0.6, tower: 0.6, reels: 0.4, cascade: 0.3, mosaic: 0.4, accordion: 0.5, helix: 0.1, levels: 0.7, lens: 0, slices: 0.4, flag: -0.1, inside: 0.6, tape: 0.8, taffy: -0.2,
    triptych: 0.4, closeup: 0.3, soundstage: -0.3, panorama: -0.7, splitscreen: 0.6, videowall: 0.5, surround: 0.3,
    extrude: 0.7, cube: 0.5, canyon: 0.8, monolith: 0, vortex: 0.8, stairs: 0.4, banners: -0.6, water: -0.8, passing: -0.5, aurora: -0.4, eclipse: -0.5, spill: -0.7, slowturn: -0.5, downpour: -0.6, arena: 0.6, bars: 0.4, reply: 0.1, windup: 0.5, hinge: 0, perches: -0.4, cutpaper: 0.1 };

  const HOLDS = ["echo", "taffy", "elastic", "accordion", "melt", "levels", "lens"]; // what a long note can stretch, pull or bend
  const HUSHED = ["fogged", "vellum", "emboss", "mobile", "sunpatch", "typed", "water", "spill", "downpour"]; // scenes made for quiet songs, a rare breather in loud ones
  const factsOf = ({ words, text, start, end, line = 0, times = 1 }) => ({ line, times, n: words.length, len: Math.max(0.2, end - start), held: Math.max(...words.map((w) => w.end - w.start)), rhymes: words.filter((w) => w.rhyme >= 0).length, back: words.filter((w) => w.back).length, letters: text.length, aside: /^[(\[]/.test(text), latin: /^[\p{Script=Latin}\p{N}\p{P}\p{S}\s]+$/u.test(text) });
  /** Whether a word in there is worth the whole screen by itself. Words like "love" act too, but they're in half of all lines, so those have to be held. */
  const tells = (words) => words.some((w) => w.act && w.act !== "own" && w.act !== "mark" && (!window.Sense.EVERYDAY.has(w.act) || w.end - w.start > 1));
  /** How well each scene would suit a line, before looking at what came before it. `must`: what its words ask for by themselves. */
  // These cut, stack or light up whole words, so they can't spell one out as it's sung. Slow songs see less of them.
  const ATONCE = ["slices", "inside", "marquee", "chrome", "tape", "forge", "raster", "arcade", "hoarding", "photocopy", "panels", "stickers", "pile"];
  // What your remixes have taught it about a scene. It counts once, wherever the scene comes from.
  const liking = (mood, k) => (mood.at ? window.Mind.taste(mood.taste, `scene:${k}`, mood.at) : 1);
  // On a monitor the scenes built for its width come up about two lines in five, whatever the genre, or a hundred made for any screen would bury them.
  const WIDE = new Set();
  function widened(odds, facts) {
    if (!screen.wide || !WIDE.size) return odds;
    let fits = 0, now = 0, rest = 0;
    for (const k of WIDE) { const v = SHARED[k](facts); fits += v; if (!(k in odds)) odds[k] = v; }
    for (const k in odds) if (WIDE.has(k)) now += odds[k]; else rest += odds[k];
    if (now) for (const k of WIDE) odds[k] *= (rest * 1.05 * Math.min(1, fits / 14)) / now;
    return odds;
  }

  function suits(line, mood, tall) {
    const found = suited(line, mood, tall);
    if (line.words.length && !mood.world && !mood.choose && !(mood.only && Object.keys(mood.only).length < 4)) widened(found.odds, factsOf(line));
    return found;
  }

  function suited(line, mood, tall) {
    if (mood.only) return { must: line.sign && !mood.world ? ["emblem"] : [], odds: { ...(line.sign && !mood.world && { emblem: 6 }), ...(!mood.world && line.words.some((w) => w.back) && line.words.some((w) => !w.back) && { reply: 30 }), ...Object.fromEntries(Object.entries(mood.only).map(([k, v]) => [k, v * liking(mood, k) * 3 ** ((LEANS[k] || 0) * ((line.energy ?? 0.5) - 0.5) * 2) * (SHARED[k] && line.words.length ? 0.15 + SHARED[k](factsOf(line)) : 1)])) } };
    const { words } = line;
    const n = words.length, len = Math.max(0.2, line.end - line.start);
    const held = Math.max(...words.map((w) => w.end - w.start));
    const letters = line.text.length;
    const same = words.some((w, i) => i && fold(w.text) === fold(words[i - 1].text));
    const odds = {
      crowd: n >= 3 && n <= 12 ? 3 : 0.3,
      columns: n >= 2 && n <= 6 ? 2 : 0,
      wheel: n >= 4 && letters > 16 && letters < 46 && len > 1.6 ? 1.8 : 0,
      march: same ? 9 : n >= 2 && n <= 5 ? 0.9 : 0,
      tunnel: n >= 3 && len / n > 0.32 ? 2.6 : 0, // rapid lines would strobe
      ribbon: n >= 4 && letters < 60 ? 2 : 0,
      cutout: n <= 6 && letters < 34 ? 2 : 0,
      solo: n > 9 ? 0 : tells(words) ? 9 : words.some((w) => w.act && w.act !== "mark") ? (words.some((w) => w.star) ? 4 : 2) : 0,
    };
    const facts = factsOf(line);
    facts.sign = Boolean(line.sign); facts.wind = Boolean(window.Traces.winds(words));
    for (const k in SHARED) odds[k] = SHARED[k](facts);
    // One level row of words is where all this started. It still has its place, a smaller one.
    for (const k of ["crowd", "slam", "chase", "columns", "stack"]) odds[k] *= 0.6;
    if (mood.knock > 0.5) for (const k of HUSHED) odds[k] *= 0.3;
    for (const k in mood.odds) odds[k] *= mood.odds[k];
    if (mood.at) for (const k in odds) odds[k] *= (0.35 + 1.1 * window.Mind.near(mood.at, window.Mind.sceneAt(k))) * liking(mood, k);
    if (mood.own && !JOINED.test(line.text)) for (const k in mood.own) odds[k] = mood.own[k] * liking(mood, k);
    // Stretched up the whole screen, a long word turns into a fence.
    if (Math.max(...words.map((w) => says(w).length)) > (tall ? 9 : 13)) for (const k of ["slices", "flag", "taffy", "forge", "photocopy", "hoarding", "lava", "boardwalk"]) if (odds[k]) odds[k] *= 0.12;
    if (words.some((w) => w.over > 0.08)) for (const k of ATONCE) if (odds[k]) odds[k] *= 0.15;
    if (tall) { odds.chase *= 0.35; odds.ribbon *= 0.6; odds.stack *= 1.6; odds.slam *= 1.3; }
    if (line.energy != null) for (const k in odds) odds[k] *= 9 ** ((LEANS[k] || 0) * (line.energy - 0.5) * 2);
    const must = [same && "march", ...(held > 1.1 && n <= 10 ? HOLDS : []), /^[(\[]/.test(line.text) && "murmur", n <= 9 && (tells(words) || (line.opens && words.some((w) => w.star))) && "solo", line.sign && "emblem", mood.raps && line.words.some((w) => w.rhyme >= 0) && "bars", line.words.some((w) => w.back) && "reply", facts.wind && "windup"].filter((k) => k && odds[k] > 0);
    return { odds, must };
  }

  function chooseScene(line, roll, recent, mood, tall, used, cast, tired) {
    if (mood.choose) { const n = line.words.length, len = Math.max(0.2, line.end - line.start); return mood.choose({ ...line, n, len, held: Math.max(...line.words.map((w) => w.end - w.start)), letters: line.text.length }, roll, recent, tall); }
    if (mood.only && !cast) {
      const names = Object.keys(mood.only).filter((k) => mood.only[k] * (k === recent[0] ? 0.4 : 1) > roll() * 3);
      return names.length ? roll.pick(names) : Object.keys(mood.only)[0];
    }
    if (RTL.test(line.text) && !mood.only) return roll.pick(line.words.length < 7 ? ["slam", "stack", "crowd"] : ["stack", "crowd"]);
    let { odds, must } = suits(line, mood, tall);
    if (cast) { const kept = window.Director.pick(odds, cast, line); for (const k of must) kept[k] = odds[k]; odds = kept; }
    // The first line of a chorus is the one everybody waited for.
    if (line.opens && line.energy != null) for (const k in odds) odds[k] *= (LEANS[k] ?? 0.5) >= 0.5 ? 3 : 0.25;
    // A bridge should look like nothing that came before it.
    if (line.bridge && used) for (const k in odds) if (used.has(k)) odds[k] *= 0.3;
    recent.forEach((name, i) => { if (name in odds) odds[name] *= i === 0 ? (name === "solo" ? 0.25 : Object.keys(odds).length < 3 ? 0.1 : 0) : cast ? 0.5 : 0.3; });
    // Nobody gets to be on screen for half the song.
    if (tired) for (const k in odds) odds[k] *= tired(k);
    let r = roll() * Object.values(odds).reduce((a, b) => a + b, 0);
    for (const k in odds) if ((r -= odds[k]) < 0) return k;
    return Object.keys(odds)[0] || "crowd";
  }

  /** What a wall of bars needs to know: the lines already on it, and which colour each family of rhymes has had since it went up. */
  function barsOf(lines, i, wall, before) {
    const prior = lines.slice(Math.max(0, i - 6), i).filter((l) => l.words.length).map((l) => l.words), slots = new Map(wall > 1 && before && before.slots ? before.slots : []), seen = new Set([...prior.flat(), ...lines[i].words].filter((w) => w.rhyme >= 0).map((w) => w.rhyme));
    // With more families than colours, a new one takes over from whoever was heard longest ago: that's the top of the wall, or already off it.
    const heard = new Map(); [...prior, lines[i].words].forEach((ws, k) => ws.forEach((w) => { if (w.rhyme >= 0) heard.set(w.rhyme, k); }));
    for (const f of slots.keys()) if (!seen.has(f)) slots.delete(f);
    for (const f of [...seen].sort((a, b) => heard.get(b) - heard.get(a))) if (!slots.has(f)) { const last = [0, 1, 2, 3, 4].map((k) => Math.max(-1, ...[...slots].filter(([, v]) => v === k).map(([x]) => heard.get(x)))); slots.set(f, last.indexOf(Math.min(...last))); }
    return { wall, prior, slots };
  }

  // A word that keeps coming back carries the song, or else its first and last lines do. A long silence can do it too, if there's neither.
  function told(T, lines, song) {
    const plan = T.plan(lines, song.title, song.duration);
    return plan && plan.story === "grow" ? plan : (lines.some((l) => RTL.test(l.text)) ? null : T.journey(lines)) || plan;
  }

  /** The lines with every word in brackets marked as somebody else's: that's how backing vocals are written down. */
  function voiced(lines) {
    return lines.map((l) => {
      if (!/[(（].*[)）]/.test(l.text)) return l;
      let deep = false; const words = l.words.map((w) => { if (/[(（]/.test(w.text)) deep = true; const back = deep; if (/[)）]/.test(w.text)) deep = false; return back ? { ...w, back } : w; });
      return deep ? l : { ...l, words }; // never closed, so there's no telling where it ends
    });
  }

  /** Where only a line's start is known, its words' lengths are estimates, and each of them carries that along: `loose`. */
  const measured = (lines) => lines.map((l) => (l.guess ? { ...l, words: l.words.map((w) => ({ ...w, loose: true })) } : l));

  /** The lines with every word that rhymes marked with its family's number. */
  function rhymed(lines) {
    if (!window.Rhyme || !lines.length) return lines;
    const kin = window.Rhyme.families(lines.map((l) => l.words), window.Sense.isSmall, window.Trail ? window.Trail.tongue(lines) : "en");
    return lines.map((l, i) => (kin[i].some((f) => f >= 0) ? { ...l, words: l.words.map((w, k) => (kin[i][k] >= 0 ? { ...w, rhyme: kin[i][k] } : w)) } : l));
  }

  // Plan the whole song. -> [{ from, scene, way, words, seed, ... }] in order.
  function direct(song, seed, calm, mood, tall, shape) {
    const roll = dice(seed);
    const shots = [];
    const sung = rhymed(voiced(readable(measured(song.lines || []), tall))), isChorus = window.Lyrics.findChorus(sung), builds = isChorus.includes(true), lastChorus = isChorus.lastIndexOf(true);
    // The word this song is built around gets a move nobody else's has, a little bigger with every chorus. Quiet genres only get moves that don't jolt.
    const star = calm || isTailored(mood) ? null : window.Sense.starOf(sung, song.title), marks = calm || isTailored(mood) ? null : window.Sense.marksOf(sung), round = []; { let n = 0; isChorus.forEach((c, i) => { if (c && !isChorus[i - 1]) n++; round.push(n); }); }
    // One scene per phrase: a long line gets several.
    const lines = sung.flatMap((l, i) => (calm || !l.words.length ? [l.words] : window.Lyrics.phrases(l.words)).map((words, k) => ({
      line: i, label: l.text, chorus: isChorus[i], opens: !k && isChorus[i] && !isChorus[i - 1], last: i > lastChorus - 6 && i > sung.length * 0.6,
      start: words.length ? words[0].start : l.start, end: words.length ? words[words.length - 1].end : l.end,
      ...(shape && words.length && { energy: shape.at(words[0].start + 0.15), bridge: shape.parts.some((p) => p.kind === "bridge" && words[0].start >= p.from - 0.01 && words[0].start <= p.to) }),
      text: words.map((w) => w.text + (w.space ? " " : "")).join("").trim() || l.text,
      words: calm || (mood.gusto === 0 && isTailored(mood)) ? words : window.Sense.castWords(words, mood.gusto, star, round[i], marks),
    })));
    // How often each is sung in all, for scenes that are about coming back.
    { const all = new Map(); for (const l of lines) all.set(fold(l.text), (all.get(fold(l.text)) || 0) + 1); for (const l of lines) l.times = all.get(fold(l.text)); }
    // A thing gets drawn the first two times it comes up, and only every few lines, or it stops being a surprise.
    { const shown = new Map(); let last = -9; if (!calm) lines.forEach((l, i) => { const f = l.words.length ? window.Sense.signIn(l.words) : null; if (!f || i - last < 4 || (shown.get(f.sign) || 0) >= 2) return; shown.set(f.sign, (shown.get(f.sign) || 0) + 1); last = i; l.sign = f.sign; }); }
    // Colours turn the whole frame, so they get three goes each and some room in between. A title's own colour comes up as often as it's sung.
    if (!calm && !mood.world && !mood.script) {
      const shown = new Map(), named = window.Sense.colourIn(window.Lyrics.splitWords(song.title || "").map((w, i) => ({ ...w, start: i, end: i + 1 }))); let last = -9;
      lines.forEach((l, i) => { const f = l.words.length ? window.Sense.colourIn(l.words) : null; if (!f) return; const own = named && named.name === f.name, n = shown.get(f.name) || 0; if (!own && (n >= 3 || i - last < 3)) return; shown.set(f.name, n + 1); last = i; l.dye = { name: f.name, at: l.words[f.i].start }; });
    }
    // The same trick on every line gets old: two in a row, then a rest.
    lines.forEach((l, i) => {
      const seen = (act) => i > 1 && [1, 2].every((k) => lines[i - k].words.some((w) => w.act === act));
      l.words = l.words.map((w) => (w.act && !w.star && seen(w.act) ? { ...w, act: undefined } : w));
    });
    if (mood.script && lines.length && !calm) {
      const cut = mood.script({ lines, roll, tall, duration: song.duration || lines[lines.length - 1].end });
      cut.forEach((s, i) => { s.seed ??= Math.floor(roll() * 1e9); s.next = cut[i + 1]; });
      return cut;
    }
    // What comes back, changes or carries over is judged by the words as the listener spells them.
    const spelt = lines.map((l) => (l.words.some((w) => w.yours && !w.part) ? { ...l, words: l.words.map((w) => (w.part ? w : { ...w, text: meant(w) })) } : l));
    // One word runs through the whole song, and leaves its mark (see traces.js).
    const story = calm || isTailored(mood) || mood.world || mood.choose ? null : told(window.Traces, spelt, song), moments = new Map(story ? story.moments.map((m, k) => [m.line, { ...m, k }]) : []);
    // And it notices when a line comes back different, and who spoke last.
    const recalls = !(calm || isTailored(mood) || mood.world || mood.choose), T = window.Traces, plainly = (i) => !moments.has(i) && !lines[i].words.some((w) => w.back) && !RTL.test(lines[i].text);
    const altered = recalls ? T.changes(spelt, (i) => !plainly(i)) : new Map(), vacant = recalls ? T.vacancies(spelt, (i) => !plainly(i) || moments.has(i + 1) || altered.has(i + 1) || (story && story.rests.some((r) => r.after === i))) : new Map();
    // A word that ends one line and starts the next is a hinge between them, and somebody who answered once keeps their place.
    const busyAt = (i) => !plainly(i) || altered.has(i) || vacant.has(i) || vacant.has(i - 1);
    const hinges = recalls ? T.handoffs(spelt, busyAt) : new Map(), seats = recalls ? T.seats(spelt, (i) => busyAt(i) || hinges.has(i)) : new Map();
    // Two feelings at once get a set piece of their own, and it picks up where it left off. Not if you've said yourself what the song feels like.
    const both = recalls && !song.feel ? T.pair(song.fit, song.vibe) : null, paired = new Map();
    if (both) { let was = null; for (const p of T.pairing(spelt, (i) => busyAt(i) || hinges.has(i) || seats.has(i))) { paired.set(p.line, { ...p, ...both, was }); const big = lines[p.line].words.filter((w) => !window.Sense.isSmall(whole(w))); was = meant((big.length ? big : lines[p.line].words).reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a))).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""); } }
    // Commas and brackets are for reading, not for posters.
    if ((!mood.only || mood.world) && !calm) lines.forEach((l) => { l.words = l.words.map((w) => {
      const bare = (s) => s.replace(/^[("“”«\[{]+|[,.;:)"“”»\]}…]+$/g, "").replace(w.space ? /[-–—]+$/ : /$^/, ""), text = bare(w.text);
      if (!/[\p{L}\p{N}]/u.test(text)) return w;
      const front = w.run ? w.sung.match(/^[("“”«\[{]*/)[0].length : 0;
      return { ...w, text, ...(w.sung && { sung: bare(w.sung) }), ...(w.run && { run: [w.run[0] - front, w.run[1]] }) };
    }); });
    // Calm genres keep their commas, but half a bracket is no use to anybody.
    else if (!calm) lines.forEach((l) => { if (l.words.some((w) => w.back) && !l.words.every((w) => w.back)) l.words = l.words.map((w) => { const bare = (x) => x.replace(/[()（）]/g, ""); return w.back && !w.run && bare(w.text) ? { ...w, text: bare(w.text), ...(w.sung && { sung: bare(w.sung) }) } : w; }); });
    // What to spell out while nobody sings: the title, the artist, or the word that was just held longest.
    const short = (s) => { const kept = (s || "").replace(/\s*[([].*$|\s+-\s.*$/, "").trim() || s || ""; return kept.length <= 22 ? kept : kept.split(/\s+/).reduce((a, w) => (a.length + w.length < 20 ? `${a} ${w}`.trim() : a), "") || kept.slice(0, 18); };
    const name = short(song.title), by = short(song.artists && song.artists[0]);
    const held = (line) => { const big = line ? line.words.filter((w) => !window.Sense.isSmall(w.text) && w.text.length > 2) : []; return big.length ? meant(big.reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a))).replace(/[^\p{L}\p{N}'’-]/gu, "") : ""; };
    const breaks = ["macro", "orbit", "swell", "slats"].map((x) => [roll(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    let turn = 0, alone = 0, opened = 0;
    // While nobody sings, the name of the song or the band can take any scene a line of the lyrics could.
    const free = !isTailored(mood) && !mood.world && !mood.choose, aside = dice(seed ^ 0x2b7d), lately = [], tempo = song.facts && song.facts.tempo > 0 ? window.Beat.felt(song.facts.tempo) : 0;
    let gap = tempo ? 60 / tempo : 0.36; while (gap > 0.52) gap /= 2;
    const spoken = (text, from, until, swell) => {
      const B = window.Beat, b = song.beat && B.sure(song.beat, from) && B.sure(song.beat, until) ? song.beat : null; let when = (i) => from + 0.15 + i * gap;
      // With a beat to go by, they land on it.
      if (b) { let each = 1; while (b.period * each > 0.52) each /= 2; const first = Math.ceil(B.count(b, from + 0.1)); when = (i) => B.when(b, first + i * each); }
      const words = window.Lyrics.splitWords(text).slice(0, 7).map((w, i) => ({ ...w, start: when(i), end: when(i + 1) - 0.03 }));
      if (!words.length) return null;
      const energy = clamp(((song.facts && song.facts.energy) ?? 0.5) + swell), line = { words, text, start: words[0].start, end: Math.min(until, words[words.length - 1].end + 1), energy };
      let scene; for (let i = 0; i < 6; i++) { scene = chooseScene(line, aside, lately.slice(0, 3), mood, tall, null, null); if (!lately.includes(scene)) break; }
      lately.unshift(scene); lately.length = Math.min(lately.length, 9);
      return { from, scene, words, until, label: song.title, energy };
    };
    const moves = new Map();
    // A long stretch without words gets several shots; the last one opens on to the next line.
    const rest = (from, until, prev, after = -1) => {
      const still = story && story.rests.find((r) => r.after === after);
      if (still && until - from >= 3) {
        const to = until - from < 10 ? until : from + Math.min(8, (until - from) * 0.5), sung = story.moments.filter((m) => m.at <= from).length, text = story.story === "gap" ? held(prev) : sung ? story.text : null;
        if (text) { shots.push({ from, scene: "relic", words: [], until: to, label: song.title, trace: { story, text, k: story.story === "gap" ? 0 : Math.max(0, sung - 1), of: Math.max(1, story.moments.length), fades: story.story === "gap" } }); if (to === until) return; from = to; }
      }
      if (vacant.has(after)) {
        const to = until - from < 11 ? until : from + Math.min(8, (until - from) * 0.55), w = lines[after].words[vacant.get(after)], next = lines[after + 1], text = meant(w).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
        shots.push({ from, scene: "vacancy", words: [], until: to, label: song.title, vacant: { text, since: from } });
        // Somebody else moves in, unless it has been too long.
        if (to === until && plainly(after + 1) && next.words.length < 9 && next.words.some((x) => !x.part)) { let i = 0; const big = (x) => (window.Sense.isSmall(x.text) ? 0.3 : 1) * (x.part ? 0.1 : 1) * (0.3 + Math.min(1, x.end - x.start)) * ([...x.text].length < 11 ? 1 : 0.5); next.words.forEach((x, k) => { if (big(x) > big(next.words[i])) i = k; }); if (next.words.length > 1) shots[shots.length - 1].vacant.shared = true; moves.set(after + 1, { text, since: from, i, shared: true }); }
        if (to === until) return; from = to;
      }
      const span = until - from, n = Math.max(1, Math.round(span / (mood.restFor || (mood.rest ? 7.5 : 6.5)))), motifs = [held(prev), name, by].filter(Boolean);
      for (let k = 0; k < n; k++) {
        const s = { from: from + (span * k) / n, words: [], until: from + (span * (k + 1)) / n, label: song.title, motif: motifs[(k + (mood.rest ? 1 : 0)) % motifs.length] };
        // Loud genres take turns with patterns. Quiet ones would only have a blur to show for it, so there the name does all the work.
        // A short break takes turns: a way through to the next line, or the word that's still ringing.
        const said = (free || mood.world) && (mood.world ? k % 2 && k < n - 1 : mood.rest || (k % 2 && k < n - 1) || (n === 1 && span > 3 && alone++ % 2)) && s.motif && spoken(s.motif, s.from, s.until, 0.12 * Math.sin(k));
        if (said) { shots.push(said); continue; }
        s.scene = mood.rest || (k === n - 1 ? "interlude" : breaks[turn++ % breaks.length]);
        if (s.scene === "interlude") s.turn = opened++ % 2;
        shots.push(s);
      }
    };
    const title = (from, until) => {
      // Songs with nothing to sing along to still get a title that won't sit still.
      let n = 0;
      const big = window.Lyrics.splitWords(name).map((w) => w.text.replace(/[^\p{L}\p{N}'’-]/gu, "")).filter((w) => w.length > 2 && !window.Sense.isSmall(w)).sort((a, b) => b.length - a.length)[0] || name;
      for (let t = from; t < until - 0.5; t += 5.5, n++) {
        // If nobody has timed the words, the lines it keeps coming back to take turns with its name.
        // The whole name, a pattern of it, one word of it, and who made it, swelling and falling back as it goes.
        if (free && n % 4 !== 1) { const said = spoken(n && n % 2 === 0 && song.hooks && song.hooks.length ? song.hooks[(n / 2 - 1) % song.hooks.length] : [name, "", big, by || name][n % 4], t, t + 5.5, 0.22 * Math.sin(n * 0.8)); if (said) { shots.push(said); continue; } }
        if (n % 2 && !mood.only) { shots.push({ from: t, scene: breaks[turn++ % breaks.length], words: [], until: t + 5.5, label: song.title, motif: n % 4 === 1 && by ? by : name }); continue; }
        let at = t + 0.15;
        const words = window.Lyrics.splitWords(song.title).concat(n % (mood.only ? 2 : 4) && song.artists[0] ? window.Lyrics.splitWords(song.artists[0]) : [])
          .slice(0, 12).map((w) => ({ ...w, start: at, end: (at += 0.32) }));
        if (words.length) shots.push({ from: t, scene: words.length < 3 && !mood.only ? ["slam", "stack", "march"][n % 3] : mood.titles[n % mood.titles.length], words, label: song.title });
      }
    };
    const end = song.duration || 0;
    if (!lines.length) title(0, Math.max(end, 6));
    const recall = new Map();
    // How long each scene has been up so far. Past a tenth of the song, it starts to tire.
    const spent = {}; let sum = 0; const share = (k) => (spent[k] || 0) / Math.max(sum, 45), tired = (k) => Math.min(1, (0.1 / Math.max(0.01, share(k))) ** 2.5);
    const recent = [], used = new Set(), placed = []; let wall = 0; // how many phrases in a row have gone on the same wall of bars
    // A handful of scenes for the whole song, some of them kept for the chorus.
    const directed = shape && !mood.world && !mood.choose, troupe = directed ? window.Director.cast(lines.filter((l) => l.words.length && !RTL.test(l.text)).map((l) => ({ chorus: l.chorus, bridge: l.bridge, odds: suits(l, mood, tall).odds })), dice(seed ^ 0x51ed), mood.star) : null;
    // Some vibes are acted out by the words themselves, a few lines at a time (scenes/manners.js).
    const acted = mood.manner && recalls && liking(mood, mood.manner) > 0.45 ? window.Director.runs(lines.map((l, i) => ({ start: l.start, end: l.end, chorus: l.chorus, bridge: l.bridge, opens: l.opens,
      ok: l.words.length > 0 && l.words.length < 10 && l.text.length < 47 && !busyAt(i) && !hinges.has(i) && !seats.has(i) && !paired.has(i) && !l.sign && !l.dye && !JOINED.test(l.text) && !l.words.some((w) => w.back) && !tells(l.words) }))) : new Map(), come = new Map();
    lines.forEach((line, i) => {
      const prev = lines[i - 1];
      const free = prev ? prev.end : 0;
      if (line.start - free >= 3.5) {
        let from = prev ? prev.end + 0.9 : 0;
        if (!prev && line.start > 5) { title(0, 3.4); from = 3.6; }
        rest(from, line.start - 0.12, prev, i - 1);
      }
      // Start a transition in silence. Starting every soft fade 450 ms
      // early used to jump over entire short lines in the binary search.
      const from = isTailored(mood)
        ? (mood.soft ? line.start - 0.45 : Math.max(line.start - 0.18, prev ? Math.min(prev.end, line.start) - 0.04 : -1))
        : Math.max(line.start - (mood.soft ? .45 : .23), prev ? Math.min(prev.end, line.start) : -1);
      const moment = moments.get(i);
      if (moment) {
        shots.push({ from, scene: "trace", seed: Math.floor(roll() * 1e9), words: line.words, label: line.label, trace: { story, i: moment.word, k: moment.k, of: story.moments.length, last: moment.last },
          chorus: line.chorus, last: line.chorus && line.last, drop: line.opens, bridge: line.bridge, energy: line.energy, force: line.chorus ? 1.25 : 1 });
        recent.unshift("trace"); recent.length = Math.min(recent.length, 3); wall = 0;
        return;
      }
      const special = moves.has(i) ? { scene: "vacancy", vacant: moves.get(i) } : altered.has(i) ? { scene: "carbon", changed: altered.get(i) } : hinges.has(i) ? { scene: "hinge", hinge: { side: hinges.get(i).side, other: lines[hinges.get(i).other].words } } : seats.has(i) ? { scene: "reply", seat: true } : paired.has(i) ? { scene: both.scene, pair: paired.get(i) } : null;
      if (special) {
        shots.push({ from, seed: Math.floor(roll() * 1e9), words: line.words, label: line.label, ...special,
          chorus: line.chorus, last: line.chorus && line.last, drop: line.opens, bridge: line.bridge, energy: line.energy, force: line.chorus ? 1.25 : 1 });
        recent.unshift(special.scene); recent.length = Math.min(recent.length, 3); wall = 0;
        return;
      }
      const act = acted.get(i);
      if (act) {
        // The same lines come back as themselves, until they've come back too often.
        if (!act.run) { const key = act.lines.map((n) => fold(lines[n].text)).join("/"), times = come.get(key) || 0; come.set(key, times + 1); const made = { seed: hash(`${seed}/${key}/${Math.floor(times / 2)}`), lines: act.lines.map((n) => ({ words: lines[n].words, till: Math.min(lines[n + 1] ? lines[n + 1].start : Infinity, lines[n].end + (lines[n + 1] ? 3.5 : 3)) })) }; for (const n of act.lines) acted.get(n).run = made; }
        shots.push({ from, scene: mood.manner, seed: act.run.seed, words: line.words, label: line.label, run: act.run, wall: act.k + 1,
          chorus: line.chorus, last: line.chorus && line.last, drop: line.opens, bridge: line.bridge, energy: line.energy, force: line.energy != null ? lerp(0.45, 1.6, line.energy) : line.chorus ? 1.25 : 1 });
        recent.unshift(mood.manner); recent.length = Math.min(recent.length, 3); wall = 0;
        return;
      }
      // A repeated line keeps its look, so choruses come back as themselves.
      // The same words can turn up in a quiet part too, where they'd look different.
      const key = `${line.energy != null && line.chorus ? "chorus " : ""}${fold(line.text)}`;
      // Not if what the scene was about has gone, though: a duet needs both voices, and a picture has had its two goes.
      const duet = line.words.some((w) => w.back) && line.words.some((w) => !w.back), still = (l) => !l || (l.scene === "reply" ? duet : l.scene === "emblem" ? Boolean(line.sign) : true), slot = still(recall.get(key)) ? key : `${key} without`;
      let look = recall.get(slot);
      // A verse keeps building on the wall it started, for up to four phrases.
      if (!look && mood.raps && wall && wall < 4 && share("bars") < 0.3 && !line.opens && !line.dye && !line.sign && line.words.length > 1 && line.start - free < 1.2 && !RTL.test(line.text)) recall.set(slot, (look = { scene: "bars", seed: shots[shots.length - 1].seed }));
      const twice = prev && fold(prev.text) === fold(line.text);
      // Dance tracks can say the same thing thirty times, so after three it's due a change.
      if (!look || twice || (look.used >= 3 && (!mood.only || mood.world))) {
        look = { scene: twice && !mood.only && line.words.length < 6 && recent[0] !== "march" ? "march" : chooseScene(line, roll, recent, mood, tall, used, troupe, tired), seed: Math.floor(roll() * 1e9) };
        if (!recall.has(slot) || recall.get(slot).used >= 3) recall.set(slot, look);
      }
      { const long = clamp((lines[i + 1] ? lines[i + 1].start : line.end) - line.start, 0.3, 8); spent[look.scene] = (spent[look.scene] || 0) + long; sum += long; }
      look.used = (look.used || 0) + 1; wall = look.scene === "bars" ? wall + 1 : 0;
      if (!line.bridge) used.add(look.scene);
      recent.unshift(look.scene); recent.length = Math.min(recent.length, 3);
      shots.push({ from, scene: look.scene, seed: look.seed, words: line.words, label: line.label, dye: line.dye,
        // What was just sung, for scenes that keep it in view.
        ...(look.scene === "bars" && barsOf(lines, i, wall, shots[shots.length - 1])),
        chorus: line.chorus, last: line.chorus && line.last, drop: line.opens, bridge: line.bridge, energy: line.energy,
        // Verses hold back so the chorus has somewhere to go, and the last one goes furthest.
        force: line.energy != null ? lerp(0.45, 1.6, line.energy) * (line.chorus && line.last ? 1.2 : 1) : line.chorus ? (line.last ? 1.5 : 1.25) : builds ? 0.75 : 1 });
      placed.push({ shot: shots[shots.length - 1], line, look });
    });
    // The genre's own scene is what tells you which genre you're in, so if the dice never gave it a line, it gets the one that suits it best.
    if (troupe && mood.star && !placed.some((p) => p.shot.scene === mood.star)) {
      const spoken = new Set(["reply", "emblem", "bars", "march", "murmur"]);
      let best = null, top = 0; for (const p of placed) { if (spoken.has(p.shot.scene) || p.line.bridge || RTL.test(p.line.text)) continue; const v = (suits(p.line, mood, tall).odds[mood.star] || 0) * (p.shot.scene === "solo" || p.line.opens ? 0.4 : 1) * (p.line.chorus ? 1.3 : 1); if (v > top) { top = v; best = p; } }
      if (best) for (const p of placed) if (p.look === best.look) p.shot.scene = mood.star;
    }
    const last = lines[lines.length - 1];
    if (last && end - last.end > 4) { if (mood.world) rest(last.end + 1.2, end, last); else title(last.end + 2.5, end); }

    // Colour: change with every cut, but never often enough to flicker. One colourway is saved for the chorus.
    const saved = Math.floor(roll() * mood.ways.length), special = mood.ways[saved];
    const usual = mood.ways.filter((w) => w !== special), others = [...new Set(usual)];
    // With enough to go round, the bridge gets a colourway to itself as well.
    const apart = builds && others.length > 1 && shots.some((s) => s.bridge) ? others[others.length - 1] : null;
    const pool = builds && usual.length ? usual.filter((w) => w !== apart) : mood.ways;
    let at = Math.floor(roll() * pool.length), changed = -9, way = null;
    shots.forEach((s, i) => {
      const free = i && s.from - changed >= (mood.bold ? 0.6 : 1.4) && !calm && !(s.wall > 1);
      if (s.bridge && apart !== null && (free || way === null)) { if (way !== apart) changed = s.from; way = apart; }
      // The last chorus gets every colour there is.
      else if (s.chorus && s.last && directed && !mood.only && free && way === special && others.length > 1) { way = others[at++ % others.length]; changed = s.from; }
      else if (s.chorus && pool !== mood.ways && (free || way === null)) { if (way !== special) changed = s.from; way = special; }
      else if (way === null || (free && (!mood.single || (way === special && pool !== mood.ways) || way === apart))) {
        at = (at + 1 + Math.floor(roll() * (pool.length - 1))) % pool.length;
        way = pool[at]; changed = s.from;
      }
      s.way = way;
      s.seed ??= Math.floor(roll() * 1e9);
      s.wipe = s.drop && mood.knock && !mood.world ? "through" : roll.pick(mood.wipes);
      if (s.wall > 1) s.wipe = "cut";
      if (s.hinge && s.hinge.side) { s.way = way = shots[i - 1].way; s.seed = shots[i - 1].seed; s.wipe = "cut"; }
      // It's the same room, so it's the same colours and no cut.
      if (s.vacant && s.words.length && shots[i - 1] && shots[i - 1].vacant) { s.way = way = shots[i - 1].way; s.wipe = "cut"; }
      // Stripes and bursts whipping past would strobe.
      if (s.wipe === "pan" && (mood.backdrop || (mood.lift && (s.chorus || (shots[i - 1] && shots[i - 1].chorus))))) s.wipe = "side";
      if (calm) { s.wipe = "cut"; s.scene = "still"; if (!s.words.length) s.words = [{ text: song.title, start: 1e9, end: 1e9, space: true }]; }
    });
    shots.forEach((s, i) => (s.next = shots[i + 1]));
    // To the camera, everything on one wall is one shot.
    shots.forEach((s, i) => { if (s.wall !== 1) return; let k = i; while (shots[k + 1] && shots[k + 1].wall > 1) k++; const until = shots[k].next ? shots[k].next.from : shots[k].from + 4; for (let j = i; j <= k; j++) { shots[j].since = s.from; shots[j].until = until; } });
    // Some places remember who has been there (scenes/returns.js): how often this line was, and which others were last.
    for (const k of ["downpour", "arena", "slam", "elastic", "shadows"]) window.Traces.visits(shots.filter((s) => s.scene === k && s.words.length), (s) => fold(s.words.map(meant).join(" ")));
    if (mood.stage && !calm) mood.stage(shots, end || (last ? last.end : 0), roll);
    // Once it has broken through, that's where the song is: the colour behind the last layer is the one everything else happens in.
    if (story) {
      const at = shots.findIndex((s) => s.trace && s.trace.last), own = at < 0 ? null : shots[at].way, others = [...new Set(mood.ways)].filter((w) => w !== own);
      if (at >= 0 && others.length) { story.arrives = others[Math.floor(dice(seed ^ 0x3c1f)() * others.length)]; for (let i = at + 1; i < shots.length; i++) shots[i].way = story.arrives; }
      shots.story = story;
    }
    return shots;
  }

  /* ---------- On stage ---------- */

  const WIPES = {
    iris: (g, W, H, p) => g.arc(W / 2, H / 2, (Math.hypot(W, H) / 2) * p, 0, TAU),
    blinds: (g, W, H, p) => { for (let i = 0; i < 7; i++) g.rect((W / 7) * i, 0, (W / 7) * p + 1, H); },
    side: (g, W, H, p) => { const s = H * 0.35; g.moveTo(-s, 0); g.lineTo((W + s) * p, 0); g.lineTo((W + s) * p - s, H); g.lineTo(-s, H); g.closePath(); },
    drop: (g, W, H, p) => { for (let i = 0; i < 5; i++) g.rect((W / 5) * i, 0, W / 5 + 1, H * clamp(p * 1.6 - i * 0.15)); },
    jaws: (g, W, H, p) => g.rect(0, (H / 2) * (1 - p), W, H * p),
    lift: (g, W, H, p) => { for (let i = 0; i < 6; i++) { const q = clamp(p * 1.7 - (i % 2 ? 5 - i : i) * 0.14); g.rect((W / 6) * i, H * (1 - q), W / 6 + 1, H * q); } },
    tiles: (g, W, H, p) => { const n = W > H ? 8 : 4, z = W / n, m = Math.ceil(H / z); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = clamp(p * 2 - ((i + j) / (n + m)) * 1.05), c = z * q; g.rect(i * z + (z - c) / 2, j * z + (z - c) / 2, c + 0.5, c + 0.5); } },
    stairs: (g, W, H, p) => { for (let i = 0; i < 8; i++) g.rect(0, (H / 8) * i, W * clamp(p * 1.7 - i * 0.1), H / 8 + 1); },
  };

  // What the camera does during a shot, `q` of the way through it. -> [across, down, closer, round], each about -1 to 1.
  const CAMERA = [
    (q, s) => [0, 0, 1.5 * q, s * 0.5 * (q - 0.5)], (q, s) => [0, 0, 1.5 * (1 - q), s * 0.5 * (0.5 - q)], (q) => [0, 1 - 2 * q, 0.7, 0], (q) => [0, 2 * q - 1, 0.7, 0],
    (q, s) => [s * (1 - 2 * q), 0, 0.7, s * 0.4 * (q - 0.5)], (q, s) => [0, 0.5 - q, 0.4 + q, s * (1 - 2 * q)],
  ];

  // Changes of scene that move the camera instead of cutting a shape. (g, W, H, p) for the old scene, then the new.
  const MOVES = {
    through: [(g, W, H, p) => { const z = 1 + 5 * p ** 2.5; g.translate(W / 2, H / 2); g.rotate(0.12 * p); g.scale(z, z); g.translate(-W / 2, -H / 2); }, (g, W, H, p) => { g.beginPath(); g.arc(W / 2, H / 2, (Math.hypot(W, H) / 2) * p ** 2.2, 0, TAU); g.clip(); }],
    pan: [(g, W, H, p) => g.translate(-W * p, 0), (g, W, H, p) => { g.beginPath(); g.rect(W * (1 - p), 0, W, H); g.clip(); g.translate(W * (1 - p), 0); }],
    up: [(g, W, H, p) => g.translate(0, -H * p), (g, W, H, p) => { g.beginPath(); g.rect(0, H * (1 - p), W, H); g.clip(); g.translate(0, H * (1 - p)); }],
    down: [(g, W, H, p) => g.translate(0, H * p), (g, W, H, p) => { g.beginPath(); g.rect(0, -H * (1 - p), W, H); g.clip(); g.translate(0, -H * (1 - p)); }],
    twist: [(g, W, H, p) => { const z = 1 + 1.6 * p * p; g.translate(W / 2, H / 2); g.rotate(-0.9 * p * p); g.scale(z, z); g.translate(-W / 2, -H / 2); }, (g, W, H, p) => { const q = 1 - p, z = 1 + 0.9 * q * q; g.beginPath(); g.arc(W / 2, H / 2, (Math.hypot(W, H) / 2) * p, 0, TAU); g.clip(); g.translate(W / 2, H / 2); g.rotate(0.7 * q * q); g.scale(z, z); g.translate(-W / 2, -H / 2); }],
  };

  // On ordinary songs a change of scene belongs to the gap between syllables.
  // Very short gaps get a straight cut on the next onset. No state to rewind.
  function nativeCut(t, from, first, before) {
    if (t >= first) return 1;
    const words = before.words, last = words && words[words.length - 1];
    const start = Math.max(from, last?.end ?? from);
    const gap = first - start;
    return gap < 0.065 ? 0 : clamp((t - start) / Math.min(gap, 0.28));
  }

  // All the shapes below reveal the new shot with a single clip. Their edges
  // are attached to the frame, so paper fibres and teeth don't crawl on a seek.
  const NATIVE_WIPES = {
    iris(g, W, H, p) {
      // Seven blades. The radius is measured to the flats, not the corners.
      const r = Math.hypot(W, H) * p / (2 * Math.cos(Math.PI / 7));
      for (let i = 0; i < 7; i++) {
        const a = i * TAU / 7 + 0.66 * p;
        const x = W / 2 + r * Math.cos(a), y = H / 2 + r * Math.sin(a);
        if (!i) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
    },
    blinds(g, W, H, p) {
      // Louvres hinge in pairs, middle first. Each slit widens at both edges.
      const n = W > H ? 7 : 5, w = W / n;
      for (let i = 0; i < n; i++) {
        const q = clamp(1.48 * p - 0.48 * Math.abs(2 * i / (n - 1) - 1));
        if (!q) continue;
        const x = (i + 0.5) * w, r = (w / 2 + 0.5) * q;
        const bias = r * (1 - q) * (i % 2 ? 1 : -1);
        g.moveTo(x - r + bias, 0); g.lineTo(x + r + bias, 0);
        g.lineTo(x + r - bias, H); g.lineTo(x - r - bias, H); g.closePath();
      }
    },
    side(g, W, H, p) {
      // A torn sheet pulled across the frame. The large fold carries a fine edge.
      const n = Math.round(clamp(H / 9, 24, 96)), slant = Math.min(0.31 * H, 0.54 * W);
      const rip = Math.min(W, H) * 0.025, x = (W + slant + 2 * rip) * p - rip;
      g.moveTo(-slant - 2 * rip, 0);
      for (let i = 0; i <= n; i++) {
        const fibre = ((i * 73 + i * i * 19) % 97) / 96 - 0.5;
        g.lineTo(x - slant * i / n + rip * (fibre + 0.5 * Math.sin(i * 0.41)), H * i / n);
      }
      g.lineTo(-slant - 2 * rip, H); g.closePath();
    },
    drop(g, W, H, p) {
      // Adjacent fingers of ink meet in a continuous meniscus.
      const n = W > H ? 7 : 5, w = W / n, d = H * p * (1 - p);
      const level = [0.26, 0.94, 0.04, 0.65, 0.36, 0.86, 0.12], lip = H * p - 0.52 * d;
      g.moveTo(0, 0); g.lineTo(0, lip);
      for (let i = 0; i < n; i++) {
        const x = i * w, y = H * p + level[i] * d;
        g.bezierCurveTo(x + w * 0.16, lip, x - w * 0.01, y, x + w * 0.5, y);
        g.bezierCurveTo(x + w * 1.01, y, x + w * 0.84, lip, x + w, lip);
      }
      g.lineTo(W, 0); g.closePath();
    },
    jaws(g, W, H, p) {
      // Two interlocking saws pull apart from an angled seam.
      const n = W > H ? 16 : 10, h = Math.min(H * 0.16, W / 7);
      const tooth = (i) => H / 2 + h * (i / n - (i % 2 ? 0 : 1));
      g.moveTo(0, tooth(0) * (1 - p));
      for (let i = 1; i <= n; i++) g.lineTo(W * i / n, tooth(i) * (1 - p));
      for (let i = n; i >= 0; i--) g.lineTo(W * i / n, lerp(tooth(i), H, p));
      g.closePath();
    },
    lift(g, W, H, p) {
      // A curtain drawn up by one cord, trailing at the hem.
      const y = H * (1 - p), d = y * p;
      g.moveTo(0, H); g.lineTo(0, y + 0.55 * d);
      g.bezierCurveTo(W * 0.18, y + 0.55 * d, W * 0.22, y - d, W * 0.37, y - d);
      g.bezierCurveTo(W * 0.5, y - d, W * 0.72, y + d, W, y + 0.74 * d);
      g.lineTo(W, H); g.closePath();
    },
    tiles(g, W, H, p) {
      // A ripple of diamond shutters. At full travel even the corners meet.
      const nx = W > H ? 7 : 4, ny = W > H ? 4 : 7, w = W / nx, h = H / ny;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = w * (i + 0.5), y = h * (j + 0.5);
        const q = clamp(1.75 * p - 0.75 * Math.hypot(x - W / 2, y - H / 2) / Math.hypot((W - w) / 2, (H - h) / 2));
        if (!q) continue;
        const reach = Math.min(q, 0.5), flat = q - reach;
        const a = (w + 0.5) * reach, b = (h + 0.5) * reach, dx = (w + 0.5) * flat, dy = (h + 0.5) * flat;
        g.moveTo(x - a, y - dy); g.lineTo(x - dx, y - b); g.lineTo(x + dx, y - b); g.lineTo(x + a, y - dy);
        g.lineTo(x + a, y + dy); g.lineTo(x + dx, y + b); g.lineTo(x - dx, y + b); g.lineTo(x - a, y + dy); g.closePath();
      }
    },
    stairs(g, W, H, p) {
      // Eight poster strips peel from one side, with a folded leading edge.
      g.moveTo(0, 0);
      for (let i = 0; i < 8; i++) {
        const q = clamp(1.56 * p - i * 0.08), x = W * q, h = H / 8;
        const fold = (i % 2 ? -1 : 1) * Math.min(W, h * 2) * q * (1 - q);
        g.lineTo(x + fold, h * i); g.lineTo(x - fold, h * (i + 1));
      }
      g.lineTo(0, H); g.closePath();
    },
  };

  // Cover the corners while rotating, even in a thin strip beside the panel.
  function nativeRoll(g, W, H, angle) {
    const z = Math.cos(angle) + Math.abs(Math.sin(angle)) * Math.max(W / H, H / W);
    g.translate(W / 2, H / 2); g.rotate(angle); g.scale(z, z); g.translate(-W / 2, -H / 2);
  }

  const NATIVE_MOVES = {
    through: [
      // Dolly through a film gate. The outgoing frame accelerates towards us.
      (g, W, H, p) => {
        const z = 1 + 1.8 * p * p;
        g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
      },
      (g, W, H, p) => {
        const w = W * p, h = H * p, x = (W - w) / 2, y = (H - h) / 2;
        const r = 0.42 * Math.min(w, h) * (1 - p);
        g.beginPath(); g.moveTo(x + r, y);
        g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
        g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
        g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.clip();
        const z = 1 + 0.32 * (1 - p) ** 2;
        g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
      },
    ],
    pan: [
      // The foreground page crosses the seam faster than the outgoing layer.
      (g, W, H, p) => g.translate(-Math.max(0, W * 0.32 * p - 1), 0),
      (g, W, H, p) => {
        const x = W * (1 - p), d = 0.58 * x * p;
        g.beginPath(); g.moveTo(x - d, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(x + d, H); g.clip();
        g.translate(x - d, 0);
      },
    ],
    up: [
      (g, W, H, p) => g.translate(0, -Math.max(0, H * p * 0.25 - 1)),
      (g, W, H, p) => {
        // The middle comes over the roller first.
        const y = H * (1 - p), d = y * p * 0.54;
        g.beginPath(); g.moveTo(0, y + d); g.quadraticCurveTo(W / 2, y - d * 2, W, y + d);
        g.lineTo(W, H); g.lineTo(0, H); g.clip(); g.translate(0, y - d * 0.5);
      },
    ],
    down: [
      // A sheet drops across a slipping print, left edge first.
      (g, W, H, p) => g.translate(0, Math.max(0, H * p * p * 0.3 - 1)),
      (g, W, H, p) => {
        const y = H * p, d = 0.68 * y * (1 - p);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, y - d); g.lineTo(0, y + d); g.clip();
        g.translate(0, y + d - H);
      },
    ],
    twist: [
      // A spinning shutter sweeps the incoming shot over the old one.
      (g, W, H, p) => nativeRoll(g, W, H, p * p * 0.38),
      (g, W, H, p) => {
        if (p >= 1) return;
        g.beginPath(); g.moveTo(W / 2, H / 2);
        g.arc(W / 2, H / 2, Math.hypot(W, H) / 2 + 1, -TAU / 4, TAU * (p - 0.25));
        g.closePath(); g.clip();
        nativeRoll(g, W, H, -((1 - p) ** 2) * 0.32);
      },
    ],
  };


  function createShow(canvas) {
    const g = canvas.getContext("2d", { alpha: false });
    let W = 0, H = 0, inset = 0, dpr = 1, quality = 2;
    let song = null, shots = [], ways = [], cover = null, plate = null, cast = null, lead = null, mood = MOODS.pop, melted = null, calm = false, bold = false, seed = 0, ready = 0, tall = false, photos = new Map(), glides = false;
    let dressing = Promise.resolve(), finish = null;
    let encore = null, mix = window.Encore?.on ? .86 : 0, madeFor = null, filming = false, tired = false;
    function atmosphere() {
      const key = mix && !calm && !mood.world && !isTailored(mood) && song.vibe;
      // Exports always use the requested time synchronously. A late live
      // bitmap must not reach a new song, a clip, or reduced-motion playback.
      if (key && encore?.key === key && madeFor === song.key && filming === !!screen.film) return;
      encore?.dispose();
      madeFor = song.key; filming = !!screen.film;
      encore = key ? window.Encore?.create(key, light, filming ? null : () => version++) || null : null;
    }
    let shape = null, drive = 1, shades = new Map(); // how the song goes, and how hard it hits overall
    let at = null, choices = [null]; // where the song is on every scale, and the looks that suit it, best first (see mind.js)
    let usually = 0, allCaps = false; // syllables a second in this song, and whether its lyrics are typed in capitals throughout
    let story = null, arc = null, thread = null, letter = null; // how far it has built up, and what runs through it (see director.js)
    const specks = new Map(), stock = new Map();
    const veil = document.createElement("canvas"), v = veil.getContext("2d");

    // Pictures made for another size, or in another typeface, have to be made again: the ones in a line's own colour too.
    const release = s => {
      s.paint = s.prints = s.env = null;
      if (s.dyed) s.dyed.paint = s.dyed.prints = s.dyed.env = null;
    };
    const scrap = (list) => { list.forEach(release); version++; };
    let version = 0; // goes up whenever what's on the canvas is out of date

    function resize(anew) {
      const { film } = screen;
      dpr = screen.dpr = film ? film.dpr : Math.min(window.devicePixelRatio || 1, Math.max(quality, window.Desk.least(window.innerWidth, window.innerHeight))); // softened for a big screen, still sharp in a small window
      screen.h = film ? film.h : window.innerHeight;
      const broad = !film && window.Desk.here() && window.innerWidth >= 1200 && window.innerWidth >= screen.h * 1.5, moved = Boolean(screen.wide) !== broad; // a monitor, or a window about as big as one
      screen.wide = broad;
      W = film ? film.w : window.innerWidth; H = film ? film.h : Math.max(120, window.innerHeight - inset);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(screen.h * dpr);
      veil.width = canvas.width; veil.height = canvas.height;
      scrap(shots);
      // Turning the phone calls for a different set of scenes, and so does filling a monitor.
      if (anew !== false && song && (moved || tall !== H > W * 1.2)) plan();
    }

    // Pinholes in the ink, where the paper shows through.
    function speckle(colour) {
      if (!specks.has(colour)) {
        const c = document.createElement("canvas");
        c.width = c.height = 320;
        const s = c.getContext("2d"), roll = dice(7);
        s.fillStyle = colour;
        const grit = mood.grit || 1;
        for (let i = 0; i < 1500 * grit; i++) { s.globalAlpha = (0.25 + roll() * 0.6) * (mood.soft ? 0.4 : 1); const d = 0.5 + roll() ** 5 * 2.2 * grit; s.fillRect(roll() * 320, roll() * 320, d, d); }
        specks.set(colour, g.createPattern(c, "repeat"));
      }
      return specks.get(colour);
    }

    // How the ink has worn, or for scenes that aren't print, a little film grain that never sits still.
    function worn(s, way, t) {
      const glass = GROUND.clean.has(s.scene) || (s.trace && s.trace.story.made !== "paper") || (mood.look && mood.look.glass) || mood.soft || mood.world, key = `${glass ? "" : mood.wear}${glass ? (way.mode === "screen" ? "#ffffff" : "#000000") : way.ground}`;
      if (!stock.has(key)) stock.set(key, g.createPattern(glass ? GROUND.grain(way.mode === "screen" ? "#ffffff" : "#000000") : GROUND.wear(mood.wear, way.ground), "repeat"));
      // Worn somewhere else in every shot, or it looks like dirt on the screen.
      const n = glass ? (life && !calm ? Math.floor(t * 12) : 0) : s.seed % 509;
      return [stock.get(key), (n * 97) % 512, (n * 61) % 512];
    }

    function plan() {
      version++;
      specks.clear(); stock.clear();
      mood = dressed(MOODS[song.mood] || MOODS.pop, song.vibe, song.mood); airy = !isTailored(mood);
      marked.clear(); markedFor = `${song.title}/${(song.artists || [])[0] || ""}`; markedCalm = !(mood.knock > 0.2);
      ownMove = window.Moves.compose(hash(`${song.title}/${(song.artists || [])[0] || ""}`), !(mood.knock > 0.2)); pulse = song.facts && song.facts.tempo > 0 ? 60 / song.facts.tempo : 0.5;
      at = window.Mind.about({ genre: song.mood, fit: song.fit || (song.vibe ? { [song.vibe]: 1 } : null), facts: song.facts, year: song.year, pace: song.lines && song.lines.length ? window.Lyrics.pace(song.lines) : null });
      choices = looksFor(song.mood, mood, song.vibe, song.key, { at, fit: song.fit, taste: song.taste });
      { const pick = song.style !== undefined ? song.style : song.kept !== undefined && choices.includes(song.kept) ? song.kept : choices[0]; if (pick && LOOKS[pick]) mood = styled(mood, LOOKS[pick]); }
      if (airy) mood = { ...mood, at, taste: song.taste };
      atmosphere();
      finish = airy && !calm && window.Effects
        ? window.Effects.face(song.mood, Object.keys(LOOKS).find(id => LOOKS[id] === mood.look)) : null;
      const colour = window.Tones.blend(readCover(cover), song.tones), own = isTailored(mood) ? null : window.Tones.waysOf(song.artists);
      if (mood.drab) colour.c *= mood.drab;
      ways = mood.inks || own || (mood.look ? mood.look.ways(colour, mood.spot || [25, 1]) : colourways(colour, mood));
      const grey = !colour.c;
      if (grey && colour.tint != null) { colour.h1 = colour.h2 = colour.tint; colour.c = 0.3; }
      { const p = paced(mood, song.lines, song.facts && song.facts.energy, song.facts && song.facts.tempo); mood = p.mood; verve = p.quick; life = calm ? 0 : mood.life ?? (isTailored(mood) ? 0.7 : 1); glides = !calm && (!isTailored(mood) || mood.glide); }
      beat = !calm && song.beat ? song.beat : null;
      // Films made for one song know how it goes already.
      shape = calm || isTailored(mood) ? null : window.Shape.read(song.lines, song.duration, song.facts ? song.facts.energy : null);
      if (song.drawing && !calm && !isTailored(mood)) shape = window.Shape.follow(shape, song.drawing, song.lines);
      drive = verve;
      if (mood.backdrop === "wash") melted = melt(cover, colour);
      seed = hash(`${song.key}/${song.look || 0}`);
      // The lettering that suits the song best, though Remix can always reach the rest.
      { const M = window.Mind, roll = dice(seed ^ 0x51ab), loose = song.look ? 1.2 : 0.6; cast = isTailored(mood) ? mood.casts[seed % mood.casts.length] : mood.casts.map((c) => [c, M.near(at, M.castAt(c)) * M.taste(song.taste, `cast:${M.castKey(c)}`, at) * (1 + loose * (roll() - 0.5))]).sort((a, b) => b[1] - a[1]).map((c) => c[0]); [cast, lead] = Array.isArray(cast) ? [cast[0], cast[1] || cast[0]] : [cast, cast]; }
      usually = calm || isTailored(mood) ? 0 : window.Shape.usual(song.lines);
      { const all = (song.lines || []).map((l) => l.text).join(" ").replace(/[^\p{L}]/gu, ""), big = all.replace(/[^\p{Lu}]/gu, "").length; allCaps = big > all.length * 0.4; }
      arc = shape && !mood.world && !mood.choose ? window.Director.climb(shape.parts, song.duration) : null; letter = null;
      { const word = window.Lyrics.splitWords(song.title || "").map((w) => w.text.replace(/[^\p{L}\p{N}'’]/gu, "")).filter((w) => w.length > 2 && w.length < 12 && !window.Sense.isSmall(w)).sort((a, b) => b.length - a.length)[0];
        thread = arc && !mood.only && !mood.look ? { kind: window.Director.thread(song.mood, word && !RTL.test(word), dice(seed ^ 0x7e3a)), word, side: seed % 2 ? 1 : -1 } : null; }
      tall = H > W * 1.2;
      photos = new Map(); shades = new Map();
      // On a black and white cover the accent is kept to one colourway in four.
      const spare = !mood.inks && grey && mood.ways.includes(2) && !mood.only;
      shots = direct(song, seed, calm, { ...mood, bold: bold && !screen.film, ...(spare && { ways: [0, 1, 2, 3] }) }, tall, shape);
      story = shots.story || null;
      for (const s of shots) { if (s.pair) s.pair.face = window.Traces.typeface(cast, song.mood, dice(hash(s.scene))); if (s.changed) { s.changed.made = window.Traces.sheet(song.mood, song.vibe); s.changed.face = window.Traces.typeface(cast, song.mood, dice(hash(s.label || ""))); } if (s.vacant) { s.vacant.made = window.Traces.gapIn(song.mood, song.vibe); s.vacant.face = window.Traces.typeface(cast, song.mood, dice(hash(s.vacant.text)), 0); } }
      if (story) {
        const M = window.Mind, T = window.Traces, mine = [...new Set(mood.ways)].map((i) => ways[i]);
        story.made = story.story === "journey" ? "paper" : T.material(song.mood, song.vibe, dice(seed ^ 0x19d3), (id) => M.taste(song.taste, `mark:${id}`, at)); story.ready = 0;
        story.face = T.typeface(cast, song.mood, dice(seed ^ 0x6d1), tall && story.made === "glass" ? [...(story.text || "silence")].length : 0);
        { const w = story.arrives == null ? null : ways[story.arrives]; story.target = w && w.ground; story.voice = w && w.hero; } story.palette = [...new Set(mine.flatMap((w) => [w.ground, w.a, w.b, w.hero]))];
        if (thread && thread.kind === "name") thread = null; // one word is enough
      }
      if (beat && !isTailored(mood)) onBeat(shots);
      // The same shot again in the colour it names, waiting for the word.
      { const at = new Map(); ways = ways.slice(); for (const s of shots) if (s.dye) { const key = `${s.dye.name}/${s.way}`; if (!at.has(key)) { const w = dyed(s.dye.name, ways[s.way]); if (w && mood.backdrop === "wash") w.melted = melt(cover, { h1: w.hue[0], h2: w.hue[0], c: Math.min(1, w.hue[1] / 0.15) }, s.dye.name); at.set(key, w ? ways.push(w) - 1 : null); } const way = at.get(key); s.dyed = way == null ? null : { ...s, way, plain: s, dyed: null, paint: null }; } }
      const mine = ++ready;
      const cut = shots;
      // The textures are made while nothing's playing yet, not on the first word.
      if (GROUND && !isTailored(mood)) for (const way of new Set(cut.map((s) => ways[s.way]))) (window.requestIdleCallback || setTimeout)(() => mine === ready && worn({ scene: "", seed: 0 }, way, 0));
      // Anything measured before its typeface arrived has to be set again.
      (mood.photos || []).forEach(develop);
      const arrived = Promise.all([loadCast(cast, mood.needs), loadCast(lead), story && loadCast({ loud: [story.face] }), ...shots.map((s) => s.vacant || s.changed || s.pair).filter(Boolean).map((s) => loadCast({ loud: [s.face] }))]);
      dressing = Promise.all([arrived, ...(mood.photos || []).map((p) => develop(p).arrived), mood.warm && mood.warm()]).catch(() => {});
      arrived.then(() => { if (mine === ready) { scrap(cut); if (story) story.ready = 1; } letter = null; }).then(() => mood.photos && rehearse(cut, () => mine === ready));
    }

    // Cuts wait for a beat, or come early to catch one, as long as that spoils nothing that's being sung.
    function onBeat(list) {
      const { sure, count, when } = window.Beat;
      list.forEach((s, i) => {
        const before = list[i - 1], next = list[i + 1];
        if (!before || mood.soft || !sure(beat, s.from)) return;
        const end = before.words.length ? before.words[before.words.length - 1].end : before.from + 0.4;
        let at;
        if (s.words.length) {
          const first = s.words[0].start;
          at = when(beat, Math.floor(count(beat, first - 0.05)));
          if (first - at > 0.5) return;
        } else at = when(beat, Math.round(count(beat, s.from)));
        if (at < Math.max(end, before.from + 0.3) || (next && at > next.from - 0.3)) return;
        if (before.until === s.from) before.until = at;
        s.from = at; s.cued = true;
      });
    }

    // The next shot is set up while this one plays, so that a cut never has to wait for it.
    const wings = document.createElement("canvas").getContext("2d");
    wings.canvas.width = wings.canvas.height = 8;
    let waiting = null;
    function prepare(s) {
      if (!s || s.paint || waiting === s || isTailored(mood)) return; // films made for one song keep their own time
      waiting = s;
      (window.requestIdleCallback || ((go) => setTimeout(go, 30)))(() => { if (waiting === s && !s.paint && shots.includes(s)) { take(wings, s, s.words.length ? s.words[0].start + 0.05 : s.from + 0.1); if (s.dyed) take(wings, s.dyed, s.dye.at + 0.05); } waiting = null; }, { timeout: 400 });
    }

    // Inking a photo takes long enough to be seen, so each kind of shot is run once out of sight, a little at a time.
    async function rehearse(cut, current) {
      const scrap = document.createElement("canvas").getContext("2d"), seen = new Set(), rest = () => new Promise((go) => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 500 }) : setTimeout(go, 60)));
      scrap.canvas.width = scrap.canvas.height = 8;
      await Promise.all(mood.photos.map((p) => develop(p).arrived));
      for (const s of cut) {
        const kind = `${s.scene}/${s.way}/${s.thing}`;
        if (seen.has(kind)) continue;
        seen.add(kind); await rest();
        if (!current()) return;
        shoot(scrap, s, s.from + 0.6);
      }
    }

    // Two deep colours from the cover, melted together.
    function melt(img, { h1, h2, c }, name) {
      // Yellows and limes turn to mud when they're dark; lean them towards coral.
      const rich = (h) => (h > 45 && h < 140 ? 25 : h);
      // A colour the song has named comes out as itself: the dark is dark, and yellow stays yellow.
      const [low, high, near, deep] = !name ? [ink(0.22, 0.15 * c, rich(h2)), ink(0.62, 0.23 * c, rich(h1))] : name === "black" ? [ink(0.04, 0.01, 270), ink(0.15, 0.02, 270), ink(0.24, 0.04, 275), ink(0.18, 0.03, 250)]
        : [ink(Math.max(0.3, DYES[name][0] - 0.3), c * 0.13, rich(h1)), ink(Math.min(0.74, DYES[name][0] + 0.08), c * 0.2, h1), ink(Math.min(0.78, DYES[name][0] + 0.12), c * 0.18, h1), ink(Math.max(0.45, DYES[name][0] - 0.1), c * 0.2, rich(h1))];
      const wash = soften(duotone(img, 256, low, high), 5)[5];
      wash.lamps = name ? [near, deep, near].map((x) => glow(x)) : [rich(h1), rich(h2), rich((h1 + 300) % 360)].map((h, i) => glow(ink([0.66, 0.6, 0.55][i], 0.2 * Math.max(0.5, c), h))); wash.dust = glow("#ffffff", true);
      return wash;
    }

    // Loud music rips the frame sideways for an instant.
    function tear(g, words, t) {
      let w = null;
      for (const x of words) if (x.start <= t) w = x;
      if (!w || w.end - w.start < 0.28) return;
      const since = t - w.start;
      if (since > 0.16) return;
      const roll = dice(hash(w.text) + Math.floor(since / 0.045)), px = g.canvas.width, py = Math.round(H * dpr);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over";
      for (let i = 0; i < 6; i++) {
        const y = Math.floor(roll() * py), h = Math.max(4, Math.floor(roll() * py * 0.09)), dx = (roll() - 0.5) * px * 0.12 * (1 - since / 0.16);
        g.drawImage(g.canvas, 0, y, px, h, dx, y, px, h);
      }
      g.restore();
    }

    // Every word that lands knocks the camera: a punch in, a shove and a twist, then a quick recovery.
    function knock(g, words, t, push) {
      let i = -1;
      while (i < words.length - 1 && words[i + 1].start <= t) i++;
      if (i < 0) return;
      const w = words[i], since = t - w.start;
      const force = push * mood.knock * clamp(0.35 + (w.end - w.start) * 0.55 + (/[!?]$/.test(w.text) ? 0.3 : 0));
      const ring = Math.exp(-since / 0.1) * Math.cos(since * 38) * force;
      const way = hash(w.text + i) % 360, reach = Math.min(W, H) * 0.028;
      g.translate(W / 2 + Math.cos(way) * reach * ring, H / 2 + Math.sin(way) * reach * ring);
      g.rotate((way % 2 ? 1 : -1) * 0.014 * ring);
      const z = 1 + 0.055 * ring;
      g.scale(z, z);
      g.translate(-W / 2, -H / 2);
    }

    // The cover in a colourway's own inks, kept close enough to the lettering colour to read; or `glow`, only its light, from ink to paper.
    function photo(way, glow = false) {
      if (glow) {
        const key = `${way.ground}${way.hero}`;
        if (!photos.has(key)) photos.set(key, soften(way.mode === "screen" ? duotone(cover, 256, way.ground, way.hero) : duotone(cover, 256, way.hero, way.ground), 5)[5]);
        return photos.get(key);
      }
      if (!photos.has(way)) {
        const far = blend(way.hero, way.a, 0.48);
        photos.set(way, way.mode === "screen" ? duotone(cover, 480, far, way.hero) : duotone(cover, 480, way.hero, far));
      }
      return photos.get(way);
    }

    // Only for people who asked for it: words in a chorus flip the whole picture to its negative, and the first beat of one strobes.
    function strobe(s, t) {
      if (!bold || screen.film || calm || !(mood.knock > 0.3) || !s.chorus) return;
      const age = t - s.from, word = s.words.findLast((w) => w.start <= t);
      if (!(s.drop && age < 0.5 ? Math.floor(age * 20) % 2 : word && t - word.start < 0.05)) return;
      g.save(); g.globalCompositeOperation = "difference"; g.fillStyle = "#fff"; g.fillRect(0, 0, W, screen.h); g.restore();
    }

    // The lights: down in the quiet parts, up for the big ones. As a build goes on they close in, and then they're thrown open.
    function lights(g, s, t, wound) {
      const dim = clamp((0.64 - shape.at(t)) / 0.42) * (mood.world ? 0.3 : 0.85) + wound * 0.45;
      if (dim < 0.02) return;
      const key = `${s.way}/${W}x${H}`;
      if (!shades.has(key)) {
        const c = document.createElement("canvas"), n = (c.width = c.height = 128), x = c.getContext("2d"), r = x.createRadialGradient(n / 2, n / 2, n * 0.2, n / 2, n / 2, n * 0.72), dark = blend("#000000", ways[s.way].ground, 0.18);
        r.addColorStop(0, `${dark}00`); r.addColorStop(0.5, `${dark}8c`); r.addColorStop(1, `${dark}f0`);
        x.fillStyle = r; x.fillRect(0, 0, n, n); shades.set(key, c);
      }
      g.save(); g.globalCompositeOperation = "source-over"; g.globalAlpha = Math.min(0.9, dim);
      g.drawImage(shades.get(key), 0, 0, W, screen.h); g.restore();
    }

    /** How wound up we are before a chorus, 0 to 1, and how long ago one last burst open. */
    function tension(t) {
      let wound = 0, burst = null;
      for (const b of shape.builds) {
        if (t >= b.from && t < b.to) wound = b.force * ((t - b.from) / (b.to - b.from)) ** 1.8;
        if (t >= b.to && t < b.to + 1.6) burst = { age: t - b.to, force: b.force };
      }
      return { wound, burst };
    }

    // What runs through the whole song: behind the words, a shade away from the paper, and as big as the song is right now.
    function weave(g, s, t, way, jolt) {
      const m = Math.min(W, H), v = arc.at(t), up = clamp((v - 0.2) / 0.5), one = blend(way.ground, way.a, 0.45 + 0.4 * up), two = blend(way.ground, way.b, 0.55 + 0.4 * up);
      if (thread.kind === "name" && !letter) { const f = fit(setType([{ text: thread.word, start: -9, end: -8, space: false }], cast.loud[0], true), 1200, 300, 1.2); letter = { w: f.w, h: f.h, draw: (g, high, c) => { g.save(); g.scale(high / f.h, high / f.h); g.fillStyle = c; draw(g, f.cut, f.w, f.h, 9, "drift", { landed: true }); g.restore(); } }; }
      g.save(); g.globalCompositeOperation = "source-over";
      window.Director.THREADS[thread.kind](g, { W, H: screen.h, m, one, two, letter }, t, v, jolt, clamp(t / (song.duration || 200)), thread.side);
      g.restore();
    }

    // A line that names a colour floods with it on the word.
    function shoot(g, s, t) {
      const d = s.dyed, u = d ? (t - s.dye.at + 0.03) / (mood.knock ? 0.3 : 0.9) : -1;
      if (u < 1) take(g, s, t);
      if (u >= 1) take(g, d, t);
      else if (u > 0) {
        const side = s.seed % 3, q = side === 1 ? inOut(u) : out(u);
        g.save(); g.beginPath();
        if (side === 0) g.arc(W / 2, H / 2, (Math.hypot(W, screen.h) / 2) * 1.05 * q, 0, TAU);
        else if (side === 1) { const h = screen.h * (1 - q), wave = H * 0.05 * (1 - q); g.moveTo(0, screen.h); for (let i = 0; i <= 12; i++) g.lineTo((W * i) / 12, h + wave * Math.sin(i * 0.9 + t * 9)); g.lineTo(W, screen.h); g.closePath(); }
        else g.rect((W / 2) * (1 - q), 0, W * q, screen.h);
        g.clip(); take(g, d, t); g.restore();
      }
    }

    /** What the singer's voice does during a shot (see Shape.voice). Films have their own way with that. */
    const heard = (s) => (s.voice ||= window.Shape.voice(s.words, { base: usually, from: s.wall ? s.since : s.from, still: calm || isTailored(mood), capitals: allCaps }));

    function take(g, s, t) {
      now = t;
      encore?.enter(g === wings ? null : g);
      if (shape) verve = drive * lerp(0.65, 1.12, shape.at(t));
      const { wound, burst } = shape ? tension(t) : { wound: 0, burst: null };
      const way = ways[s.way];
      if (!s.paint) {
        s.stock = finish ? window.Effects.stock(finish, way, blend) : null;
        now = s.from; // lettering that's set in advance comes out the same whenever that is
        const roll = dice(s.seed);
        // Quiet parts speak instead of shouting, and big ones shout.
        const tone = s.energy == null || !mood.knock ? mood : { ...mood, shout: mood.shout * lerp(0.5, 1.3, s.energy), hits: s.energy < 0.34 ? ["drift", ...mood.hits] : mood.hits };
        const env = (s.env = { W, H, dpr, roll, way, cast: s.chorus ? lead : cast, mood: tone, plate: (colour) => plate(colour, way.mode === "screen"), melted: way.melted || melted, photo, force: s.force || 1, chorus: s.chorus, words: s.words, lean: Math.floor(roll() * 2), phase: roll() * 6, from: s.from, voice: heard(s) });
        if (encore) env.encore = encore.put;
        // One row of words is a thin strip on a phone held upright, so there it often runs up or down the screen instead.
        const paint = (mood.scenes && mood.scenes[s.scene]) || SCENES[s.scene];
        const text = tall && TURNS.has(s.scene) ? s.words.map(says).join("") : "";
        // Keep short hooks upright. A long line can use the phone's taller edge.
        const turn = !isTailored(mood) && !RTL.test(text) && graphemes(text).length > 8 &&
          dice(s.seed ^ 0x77)() < .55 ? (s.seed % 3 ? -1 : 1) : 0;
        const stood = (e, words, more) => { const inner = paint({ ...e, W: H, H: W }, words, more); return (g, t, age) => { g.translate(W / 2, H / 2); g.rotate((turn * Math.PI) / 2); g.translate(-H / 2, -W / 2); inner(g, t, age); }; };
        living = s.prints = []; if (!isTailored(mood)) baking++;
        try { s.paint = (turn ? stood : paint)(env, s.words, { until: s.until, title: song.title, next: s.next && ways[s.next.way], shot: s, tempo: { beat: (t) => rhythm(t, TAU * (song.facts && song.facts.tempo > 0 ? window.Beat.felt(song.facts.tempo) / 60 : 1.9)) / TAU } }); } finally { baking = 0; }
        now = t;
        // Scenes hold on to their pictures, and phones run out of room for those. Keep the neighbours, let the rest go; seeking back builds them again.
        const here = isTailored(mood) ? -1 : shots.indexOf(s.plain || s);
        if (here >= 0) shots.forEach((x, i) => { if (Math.abs(i - here) > 2) release(x); });
      }
      surface = isTailored(mood) ? null : g.canvas; living = s.prints || []; for (const p of living) fill(p, t);
      const info = { title: song.title || "", artist: [].concat(song.artists || [])[0] || "", duration: song.duration || 1, at: t };
      g.globalCompositeOperation = "source-over";
      g.fillStyle = way.ground;
      g.fillRect(0, 0, W, screen.h);
      g.save();
      g.globalCompositeOperation = way.mode;
      if (!calm) {
        const behind = (s.chorus && (!(thread || (mood.look && arc)) || arc.rise(s.from + 0.15) > 0.99) && !BUSY.has(s.scene) && mood.lift) || (BREAKS.has(s.scene) && mood.backdrop === "rings" ? null : mood.backdrop);
        const back = typeof behind === "function" ? behind : BACKDROPS[behind];
        const lifted = mood.look && arc ? arc.rise(s.from + 0.15) : 0; // a look's scenery hurries through a chorus, from one cut to the next
        // Replace the old air once. Keep the look's scenery, genre sets and chorus lifts.
        const air = encore && !mood.look && !mood.only && behind === mood.backdrop;
        if (back && !air && !FULL.has(s.scene)) { back(g, s.env, t * (1 + 1.6 * lifted), joltAt(s.words, t) * (1 + 1.2 * lifted), arc ? arc.at(t) : 0.5, info); g.globalCompositeOperation = way.mode; }
        const ground = encore && window.Encore.ground[s.scene];
        if (ground) {
          const bar = mood.look === LOOKS.wide && mood.look && H < W * 1.1 ? H * lerp(.075, .012, inOut(clamp(((arc ? arc.at(t) : .5) - .2) / .6))) : 0;
          encore.put(g, ground, way.ground, bar ? [0, bar, W, H - bar * 2] : null);
        }
        if (thread && !BUSY.has(s.scene)) weave(g, s, t, way, joltAt(s.words, t) * Math.min(1, 0.3 + mood.knock));
        if (mood.knock && !mood.world && s.words.length && !STILL.has(s.scene)) knock(g, s.words, t, (s.force || 1) * (FULL.has(s.scene) ? 0.5 : 1));
        if (mood.sway) { g.translate(W / 2, H / 2); g.rotate(Math.sin(rhythm(t)) * 0.022); g.translate(-W / 2, -H / 2 + Math.sin(rhythm(t) * 2) * H * 0.008); }
        if (beat && window.Beat.sure(beat, t)) {
          // Loud songs punch in on the beat. Calm ones only breathe with it.
          const z = mood.knock && drive > 0.55 ? 1 + 0.02 * beatAt(t) * Math.min(1, mood.knock) : 1.005 + 0.005 * Math.sin(rhythm(t, 1.6));
          g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
        }
      }
      // Every shot is a camera move: in, out, up, down, across or round. Loud songs travel further. Scenes that
      // already fill the frame get less, since what leaves it can't be read.
      if (glides && !mood.world) {
        const since = s.wall ? s.since : s.from, age = Math.max(0, t - since), span = clamp((s.wall ? s.until : s.next ? s.next.from : s.from + 4) - since, 1.2, s.wall ? 14 : 7), side = s.seed % 2 ? 1 : -1, far = (FULL.has(s.scene) ? 0.3 : BUSY.has(s.scene) ? 0.45 : 1) * (mood.knock ? 0.6 + 0.7 * drive : 0.75), q = inOut(clamp(age / span)) * 0.6 + (1 - Math.exp(-age / (span * 0.4))) * 0.4, go = CAMERA[s.seed % CAMERA.length](q, side), z = 1.02 + 0.05 * far * go[2];
        g.translate(W / 2 + W * 0.03 * far * go[0] + W * 0.005 * Math.sin(age * 0.7 + (s.seed % 5)), H / 2 + H * 0.035 * far * go[1] + H * 0.005 * Math.cos(age * 0.55 + (s.seed % 7)));
        g.rotate(0.035 * far * go[3] + side * 0.004 * Math.sin(age * 0.5)); g.scale(z, z); g.translate(-W / 2, -H / 2);
      }
      // A long note draws you in for as long as it lasts, and lets go of you with it. A shout comes at you.
      if (!calm && !isTailored(mood) && s.words.length) {
        const v = heard(s), z = 1 + (FULL.has(s.scene) ? 0.3 : tall ? 0.6 : 1) * (0.05 * v.hold(t) + (mood.knock ? 0.035 * drive * Math.max(0, v.loud(t)) : 0));
        if (z > 1.0005) { g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2); }
      }
      if (wound || burst) {
        const z = 1 + (FULL.has(s.scene) ? 0.35 : tall ? 0.6 : 1) * (0.11 * wound + (burst ? 0.07 * burst.force * Math.exp(-burst.age / 0.28) : 0));
        g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
      }
      // Verses keep their distance. Every chorus leans in, a little further than the last one did.
      if (arc && !calm) {
        const rise = arc.rise((s.wall ? s.since : s.from) + 0.15), age = Math.max(0, t - (s.wall ? s.since : s.from)), side = s.seed % 2 ? 1 : -1;
        if (rise) { const push = rise * (FULL.has(s.scene) ? 0.25 : tall ? 0.55 : 1) * (mood.look && mood.knock ? 1.35 : 1) * (mood.knock ? 0.35 + 0.65 * drive : 0.4), go = 1 - Math.exp(-age / 1.5), z = 1 + 0.075 * push * go; g.translate(W / 2, H / 2); g.rotate(side * 0.022 * push * (go - 0.35)); g.scale(z, z); g.translate(-W / 2, -H / 2); }
        else if (LOOSE.has(s.scene) && !s.bridge && arc.all) { g.translate(W / 2, H / 2); g.scale(0.86, 0.86); g.translate(-W / 2, -H / 2); }
      }
      liveInk = s.stock; manner = calm || isTailored(mood) || s.scene === mood.manner ? null : mood.manner || null;
      try { s.paint(g, t, Math.max(0, t - s.from)); }
      finally { liveInk = manner = null; }
      g.restore();
      const film = isTailored(mood) || !GROUND;
      if (!film) {
        const [tile, x, y] = worn(s, way, t);
        g.save(); g.globalCompositeOperation = "source-over"; g.translate(-x, -y); g.fillStyle = tile; g.fillRect(x, y, W, screen.h); g.restore();
      }
      if (mood.look && mood.look.finish) { g.save(); g.globalCompositeOperation = "source-over"; mood.look.finish(g, s.env, calm ? 0 : t, info, screen.h, arc ? arc.at(t) : 0.5); g.restore(); }
      if (shape) lights(g, s, t, wound);
      if (burst && !mood.world) {
        const q = burst.age / (mood.knock ? 0.9 : 1.6);
        if (q < 1) {
          g.save(); g.globalCompositeOperation = way.mode; g.strokeStyle = way.a; g.globalAlpha = 0.75 * burst.force * (1 - q) ** 1.4;
          for (const lag of [0, 0.09]) { const r = Math.hypot(W, H) * 0.62 * out(clamp(q - lag)); g.lineWidth = Math.min(W, H) * (lag ? 0.012 : 0.045) * (1 - q); if (r > 0) { g.beginPath(); g.arc(W / 2, H / 2, r, 0, TAU); g.stroke(); } }
          g.restore();
        }
      }
      if (mood.tear && !calm) tear(g, s.words, t);
      if (film) { g.globalCompositeOperation = "source-over"; g.fillStyle = speckle(way.ground); g.fillRect(0, 0, W, screen.h); }
    }

    const show = {
      resize: () => resize(),
      get scene() { return show.now ? show.now.scene : null; },
      get shots() { return shots; },
      get ways() { return ways; },
      /** Space kept free at the bottom, in px. */
      reserve(px) { if (px !== inset) { inset = px; resize(); } },
      setCalm(v) { calm = v; if (song) plan(); },
      /** 0 restores the native renderer. Changing the mix keeps the exact shot plan. */
      setEncore(level) {
        if (!Number.isFinite(level) || clamp(level) === mix) return;
        const was = !!encore;
        mix = clamp(level);
        if (song) atmosphere();
        if (!!encore !== was) scrap(shots);
        else version++;
      },
      /** Flash as hard as the song wants, past what's safe for everyone. */
      setBold(v) { bold = v; screen.bold = v; if (song) plan(); },
      /** Play on a frame of another size: { w, h, dpr }, `from` where nothing before shows, `sharp` for as sharp as it gets, however slow. null: back to the window.
       *  Whoever sees a clip never agreed to be flashed at, so it's always gentle. */
      film(frame, replan = true) { // without `replan`, only when load() follows
        const was = screen.film; screen.film = frame;
        // Only another moment of the same clip? Then everything's in place already.
        if (was && frame && was.w === frame.w && was.h === frame.h && was.dpr === frame.dpr && !was.sharp === !frame.sharp) return show.dressed;
        resize(false); if (song && replan) plan(); return show.dressed;
      },
      /** Goes up whenever the picture needs painting again, even if the time hasn't moved. */
      get version() { return encore?.rising ? NaN : version; }, // NaN, which equals nothing, while Encore fades in: that takes every frame
      /** Done once the lettering and pictures for this song have arrived. */
      get dressed() { return dressing; },
      /** The complete look this song has taken on, if any. */
      get look() { return mood.look ? mood.look.name : null; },
      /** What's on: { look, choices, cast, scene, at }, looks by their id in the order they suit the song, null being the genre's own. */
      get wearing() { const id = Object.keys(LOOKS).find((k) => LOOKS[k] === mood.look) || null, s = show.now && show.now.words.length ? show.now : null; return { look: id, choices, cast: airy ? window.Mind.castKey(cast) : null, scene: s ? s.scene : null, mark: story ? story.made : null, at, free: airy && !mood.world }; },
      /** Call again whenever the song's lines, cover or look change. */
      load(next, img) {
        if (img !== undefined || !cover) { cover = img || blankCover(); plate = makePlate(cover); }
        song = next;
        plan();
        return ways[0];
      },
      paint(t) {
        if (!song || !shots.length) return "";
        let lo = 0, hi = shots.length;
        while (lo < hi) { const m = (lo + hi) >> 1; if (shots[m].from <= t) lo = m + 1; else hi = m; }
        const s = shots[Math.max(0, lo - 1)], before = screen.film && s.from <= screen.film.from ? null : shots[lo - 2];
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        const first = s.words.length ? s.words[0].start : s.from + 0.2;
        const ordinary = !calm && !isTailored(mood);
        const wipes = ordinary ? NATIVE_WIPES : WIPES, moves = ordinary ? NATIVE_MOVES : MOVES;
        const moving = wipes[s.wipe] || moves[s.wipe];
        const gap = before && ordinary ? nativeCut(t, s.from, first, before) : 1;
        const soft = before && mood.soft && !calm
          ? ordinary && s.words.length ? gap : (t - s.from) / mood.soft : 1;
        const p = before && !calm && moving
          ? ordinary ? gap : (t - s.from) / clamp(first - s.from, 0.09, 0.2) : 1;
        const q = ordinary ? p * (1 + (1 - p) * (2 * p - 1) * .6) : inOut(p);
        const held = before && ordinary && (p === 0 || soft === 0 || (!moving && !mood.soft && gap === 0));
        show.now = held ? before : s;
        if (encore) {
          const current = show.now, voice = current.words.length ? heard(current) : null;
          // Keep the full playback plate in the worker. Only the original
          // synchronous fallback uses the device's existing softening policy.
          const weak = tired && !screen.film && !encore.isolated, rate = weak ? 30 : 60, at = screen.film ? t : Math.floor(t * rate + 1e-6) / rate;
          const energy = shape ? drive * lerp(.65, 1.12, shape.at(at)) : drive;
          encore.frame(at, current, W, screen.h, dpr, screen.film?.sharp, mix, joltAt(current.words, at, energy), voice ? voice.hold(at) : 0, ways[current.way]?.hero, weak);
        }
        if (held) {
          shoot(g, before, t);
        } else if (soft < 1) {
          // The old words go quickly: a nearly faded one behind the new line reads as a hidden message.
          shoot(g, before, t);
          v.setTransform(dpr, 0, 0, dpr, 0, 0);
          shoot(v, s, t);
          g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = inOut(isTailored(mood) ? soft : clamp(soft * 1.7)); g.drawImage(veil, 0, 0); g.restore();
        } else if (p < 1 && moves[s.wipe]) {
          const [leave, arrive] = moves[s.wipe];
          g.save(); leave(g, W, screen.h, q); shoot(g, before, t); g.restore();
          g.save(); arrive(g, W, screen.h, q); shoot(g, s, t); g.restore();
        } else if (p < 1) {
          shoot(g, before, t);
          g.save(); g.beginPath(); wipes[s.wipe](g, W, screen.h, q); g.clip();
          shoot(g, s, t);
          g.restore();
        } else shoot(g, s, t);
        strobe(show.now, t);
        if (p >= 1 && soft >= 1 && t - s.from > 0.25) prepare(shots[lo]);
        return show.now.label;
      },
      /** Trade sharpness for smoothness on slower machines. */
      soften() { tired = true; const next = window.Desk.lighter(dpr, W, screen.h); if (next < dpr) { quality = next; resize(); } },
    };
    resize();
    return show;
  }

  /* ---------- What the styles in songs/ and styles/ are built from ---------- */

  // Words stacked to fill a box, each row as tall as its share of the letters allows.
  function stack(env, words, box, { most = 4, quickest = 0.4, enters = ["slam", "stamp", "slam"], grow = 1.25, stretch = 1.5 } = {}) {
    const { roll, cast } = env;
    const sets = beats(words, most, quickest), letters = (b) => b.reduce((n, w) => n + (w.text.match(/[\p{L}\p{N}]/gu) || []).length, 0);
    for (let i = 0; i < sets.length && sets.length > 1;) if (/^[\p{Script=Latin}\W]+$/u.test(sets[i][0].text) && letters(sets[i]) === 1) { const at = Math.min(i, sets.length - 2); sets.splice(at, 2, sets[at].concat(sets[at + 1])); } else i++; // stretched across a row, "I" is a brick
    const rows = sets.map((b, i) => ({ type: setType(b, cast.loud[(i + env.lean) % cast.loud.length], roll() < 0.85), enter: roll.pick(enters) }));
    const natural = rows.map((r) => clamp((box.w / r.type.text.length) * 1.7, box.h * 0.12, box.h * 0.62)), total = natural.reduce((a, b) => a + b, 0), squeeze = Math.min(grow, box.h / total);
    let y = box.y + (box.h - total * squeeze) / 2;
    rows.forEach((r, i) => { const h = natural[i] * squeeze; r.f = fit(r.type, box.w, h * 0.9, stretch); r.x = box.x + (box.left ? r.f.w / 2 : box.w / 2); r.y = y + h / 2; y += h; });
    return rows;
  }
  function printRow(g, env, r, t, colour, slip) {
    g.save(); g.translate(r.x, r.y);
    overprint(g, env, r.f.cut, r.f.w, r.f.h, t, r.enter, colour, joltAt(r.type.words, t), slip);
    g.restore();
  }

  /* ---------- Photographs ---------- */

  // Grey pictures in `photos/`, most of them cut out, waiting for ink. Nothing is drawn until one has arrived.
  const shelf = new Map();
  function develop(name) {
    let p = shelf.get(name);
    if (!p) {
      p = { img: new Image(), prints: new Map(), ready: false };
      p.arrived = new Promise((go) => { p.img.onload = () => go((p.ready = true)); p.img.onerror = () => go(shelf.delete(name)); }); // after an error, ask again next time
      p.img.src = `photos/${name}.webp`; shelf.set(name, p);
    }
    return p;
  }
  // The photo in a few inks, darkest first; `null` leaves the paper bare. With `dots` it's a halftone of that pitch, in the picture's own pixels.
  function plate(name, inks, { contrast = 1.3, lift = 0, dots = 0 } = {}) {
    const p = develop(name);
    if (!p.ready) return null;
    const key = `${inks}|${contrast}|${lift}|${dots}`;
    if (p.prints.has(key)) return p.prints.get(key);
    const w = p.img.naturalWidth, h = p.img.naturalHeight, c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"); g.drawImage(p.img, 0, 0);
    const pic = g.getImageData(0, 0, w, h), px = pic.data, last = inks.length - 1, rgba = inks.map((i) => (i ? [1, 3, 5].map((k) => parseInt(i.slice(k, k + 2), 16)).concat(1) : null));
    rgba.forEach((v, i) => { if (!v) rgba[i] = [...(rgba[i + 1] || rgba[i - 1]).slice(0, 3), 0]; });
    const turn = 0.5, cos = (Math.cos(turn) * TAU) / (dots || 1), sin = (Math.sin(turn) * TAU) / (dots || 1);
    for (let i = 0, y = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      if (!px[i + 3]) continue;
      let v = clamp((px[i] / 255 - 0.5) * contrast + 0.5 + lift) * last, k = Math.min(last - 1, Math.floor(v)); v -= k;
      if (dots) v = clamp((v - 0.5 - 0.25 * (Math.cos(x * cos + y * sin) + Math.cos(y * cos - x * sin))) * 3 + 0.5);
      const a = rgba[k], b = rgba[k + 1];
      px[i] = lerp(a[0], b[0], v); px[i + 1] = lerp(a[1], b[1], v); px[i + 2] = lerp(a[2], b[2], v); px[i + 3] *= lerp(a[3], b[3], v);
    }
    g.putImageData(pic, 0, 0);
    if (p.prints.size > 23) p.prints.delete(p.prints.keys().next().value);
    p.prints.set(key, c);
    return c;
  }
  // Puts a print down by its middle, or by the point (`ax`, `ay`) of it. Give a width, a height, or both to fill a box.
  function place(g, print, x, y, { w, h, flip = false, turn = 0, ax = 0.5, ay = 0.5 }) {
    if (!print) return;
    const k = w && h ? Math.max(w / print.width, h / print.height) : w ? w / print.width : h / print.height, pw = print.width * k, ph = print.height * k;
    g.save(); g.translate(x, y); g.rotate(turn); if (flip) g.scale(-1, 1);
    g.imageSmoothingQuality = "high"; g.drawImage(print, -pw * ax, -ph * ay, pw, ph); g.restore();
  }

  const over = (g) => (g.globalCompositeOperation = "source-over");
  const flood = (g, W, H, c) => { over(g); g.fillStyle = c; g.fillRect(-W, -H, W * 3, H * 3); };
  const light = (hex) => { const [r, g, b] = rgb(hex); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
  /** The same hue, as strong as light through coloured glass. Greys take the hue `spare`. */
  const vivid = (hex, spare, l = 0.72, c = 0.19) => { const [, k, h] = toOklch(...rgb(hex)); return ink(l, c, k < 0.025 ? spare : h); };
  /** A colour moved towards `to` until it stands out from `bg`. */
  const legible = (c, bg, to, gap = 0.34) => { for (let k = 0; k < 9 && Math.abs(light(c) - light(bg)) < gap; k++) c = blend(c, to, 0.16); return c; };
  const board = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return watch(c); };

  // Many scenes print their words once and then only move the print about. When a song's letters come slowly, a print
  // has to fill in letter by letter too. So while a scene is being prepared (`baking`), every canvas remembers where
  // its letters ended up, also when it's a copy of another one. Before each frame `fill` shows only those already sung.
  let baking = 0, living = [], surface = null;
  const MARKS = ["fill", "fillRect", "stroke", "strokeRect", "fillText", "strokeText", "putImageData"];
  function watch(c) {
    if (!baking) return c;
    const own = c.getContext;
    c.getContext = (...how) => {
      const z = own.apply(c, how);
      if (!z || z.watched) return z;
      z.watched = true;
      for (const k of MARKS) { const go = z[k]; z[k] = function (...a) { this.used = true; return go.apply(this, a); }; }
      const copy = z.drawImage;
      z.drawImage = function (from, ...a) {
        if (baking && from.print && from.print.cells.length) {
          const [sx, sy, sw, sh, x, y, w, h] = a.length === 8 ? a : [0, 0, from.width, from.height, a[0], a[1], a[2] ?? from.width, a[3] ?? from.height], m = this.getTransform(), to = printOn(this);
          for (const q of from.print.cells) { const at = [q.x0, q.x1].flatMap((u) => [q.y0, q.y1].map((v) => [x + ((u - sx) / sw) * w, y + ((v - sy) / sh) * h])); mark(to, m, at, q); }
        }
        this.used = true; return copy.call(this, from, ...a);
      };
      return z;
    };
    return c;
  }
  const copyOf = (c) => { const o = document.createElement("canvas"); o.width = c.width; o.height = c.height; o.getContext("2d").drawImage(c, 0, 0); return o; };
  /** What we know about the letters on a canvas, with whatever lay under them. */
  function printOn(g) { const c = g.canvas; if (!c.print || c.print.whole) { if (c.print) living.splice(living.indexOf(c.print), 1); c.print = { c, g, under: g.used ? copyOf(c) : null, cells: [], known: new Map(), seen: "" }; living.push(c.print); } return c.print; }
  function mark(to, m, corners, { t, fly, key }) {
    const xs = corners.map(([x, y]) => m.a * x + m.c * y + m.e), ys = corners.map(([x, y]) => m.b * x + m.d * y + m.f), q = { t, fly, key, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    // The same letter again in nearly the same place is its shadow or its outline.
    const twin = (to.known.get(key) || []).find((o) => Math.abs(o.x0 + o.x1 - q.x0 - q.x1) < q.x1 - q.x0 && Math.abs(o.y0 + o.y1 - q.y0 - q.y1) < q.y1 - q.y0);
    if (twin) { twin.x0 = Math.min(twin.x0, q.x0); twin.x1 = Math.max(twin.x1, q.x1); twin.y0 = Math.min(twin.y0, q.y0); twin.y1 = Math.max(twin.y1, q.y1); return; }
    to.cells.push(q); if (!to.known.has(key)) to.known.set(key, []); to.known.get(key).push(q);
  }
  function spellOn(g, cut, w, h) {
    if (!g.watched) return;
    const to = printOn(g), m = g.getTransform().scale(w / cut.w, h / cut.h).translate(cut.l - cut.w / 2, cut.a - cut.h / 2);
    for (const l of cut.parts) for (const c of lettersOf(cut, l)) {
      const z = l.k || 1, half = (c.wide * z) / 2, top = l.k ? (l.y || 0) - EM * 0.8 * z : -cut.a, foot = l.k ? (l.y || 0) + EM * 0.06 * z : cut.h - cut.a;
      mark(to, m, [[c.x - half, top], [c.x + half, top], [c.x - half, foot], [c.x + half, foot]], { t: l.t + c.late, fly: Math.max(FLIGHT, l.fly || 0), key: c });
    }
  }
  /** Gives each letter the room around it, halfway to its neighbours, so soft edges and shadows come along. */
  function spread(p) {
    const { cells: all, c } = p, apart = (a0, a1, b0, b1) => Math.min(a1, b1) - Math.max(a0, b0) <= 0.25 * Math.min(a1 - a0, b1 - b0);
    const room = all.map((q) => {
      const r = [0, 0, c.width, c.height];
      for (const o of all) {
        if (o === q) continue;
        const beside = apart(q.x0, q.x1, o.x0, o.x1), above = apart(q.y0, q.y1, o.y0, o.y1);
        if (beside && !above) { if (o.x0 + o.x1 < q.x0 + q.x1) r[0] = Math.max(r[0], (o.x1 + q.x0) / 2); else r[2] = Math.min(r[2], (o.x0 + q.x1) / 2); }
        else if (above) { if (o.y0 + o.y1 < q.y0 + q.y1) r[1] = Math.max(r[1], (o.y1 + q.y0) / 2); else r[3] = Math.min(r[3], (o.y0 + q.y1) / 2); }
      }
      return r.map(Math.round);
    });
    all.forEach((q, i) => { [q.x0, q.y0, q.x1, q.y1] = room[i]; });
    p.until = Math.max(...all.map((q) => q.t)); p.whole = copyOf(c); p.known = null;
  }
  function fill(p, t) {
    if (!p.cells.length) return;
    if (!p.whole) spread(p);
    const come = p.cells.map((q) => (t >= p.until ? 1 : clamp((t - q.t + q.fly) / q.fly))), seen = come.map((v) => v.toFixed(2)).join();
    if (seen === p.seen) return;
    p.seen = seen;
    const { g, c, under, whole } = p;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.filter = "none"; g.shadowColor = "transparent"; g.clearRect(0, 0, c.width, c.height);
    if (come.every((v) => v >= 1)) g.drawImage(whole, 0, 0);
    else {
      if (under) g.drawImage(under, 0, 0);
      p.cells.forEach((q, i) => { const v = come[i], w = q.x1 - q.x0, h = q.y1 - q.y0; if (v <= 0 || w < 1 || h < 1) return; g.globalAlpha = out(v); g.drawImage(whole, q.x0, q.y0, w, h, q.x0, q.y0 + (under ? 0 : h * 0.12 * (1 - out(v))), w, h); });
    }
    g.restore();
  }
  /** Whichever of the scene's inks reads best on `bg`. */
  const inkOn = (way, bg) => [way.hero, way.ground, "#ffffff", "#0b0810"].reduce((best, c) => (Math.abs(light(c) - light(bg)) > Math.abs(light(best) - light(bg)) + 0.12 ? c : best));
  /** When the scene has to be out of the way. */
  const leaves = (shot, words) => { const last = words[words.length - 1]; return shot.next ? shot.next.from : last.end + 3; };
  /** A word drawn once, to be cut up and bent. */
  /** A finished drawing as a plain picture, which is far quicker to cut into strips than a live canvas. */
  const settle = (c) => { if (!window.OffscreenCanvas || c.print) return c; const o = new OffscreenCanvas(c.width, c.height); o.getContext("2d").drawImage(c, 0, 0); return o.transferToImageBitmap(); };
  const picture = (f, colour, size = 1) => { const c = board(f.w * size, f.h * size), z = c.getContext("2d"); z.translate(c.width / 2, c.height / 2); z.scale(size, size); z.fillStyle = colour; if (f.rows) f.draw(z); else draw(z, f.cut, f.w, f.h, 1e9); return settle(c); };

  /** Words stretched to fill a box completely, however odd its shape. */
  const cover = (type, w, h) => ({ ...fit(type, w, h, 99) });
  /** The same as a picture at the screen's own sharpness, drawn with drawImage(pic, x, y, pic.wide, pic.high). `pad` leaves room round the ink. */
  const print = (type, w, h, colour, pad = 0, sharp = Math.min(2, screen.dpr || 1)) => { const f = fit(type, w, h, 99), c = board((f.w + pad * 2) * sharp, (f.h + pad * 2) * sharp), z = c.getContext("2d"); z.scale(sharp, sharp); z.translate(f.w / 2 + pad, f.h / 2 + pad); z.fillStyle = colour; draw(z, f.cut, f.w, f.h, 1e9); return Object.assign(c, { wide: f.w + pad * 2, high: f.h + pad * 2 }); };
  /** Prepares something late, exactly as it would have come out at time `t`. */
  const asSet = (t, make) => { const live = now, had = living.length; now = t; baking++; try { return make(); } finally { baking--; now = live; if (!baking) for (const p of living.slice(had)) fill(p, live); } };
  const kit = { grown, tallest, roomFor, packed, RTL, asSet, screen, soften, vivid, legible, settle, over, flood, light, board, inkOn, leaves, picture, cover, print, plate, place, clamp, lerp, out, inOut, back, TAU, EM, FLIGHT, dice, rgb, blend, setType, fit, draw, overprint, joltAt, beats, gather, leave, brisk, bites, face, glow, lamp, spring, sway, stack, printRow, says, meant, lag, lettersOf };

  window.Show = {
    create: createShow,
    /** The styles anyone can pick, in the order of the menu. */
    get moods() { return Object.entries(MOODS).filter(([, m]) => !isTailored(m)).map(([id, m]) => ({ id, name: m.name })); },
    /** The lettering a genre is known by, for writing its name: { family, size }. It loads by itself. */
    sign(id) { const [f, size = 1] = SIGNS[id] || ["any"]; if (f !== "any") loadFace(f, FILES[f] || f); return { family: f === "any" ? FALLBACK : `"${f}", ${FALLBACK}`, size }; },
    /** Add a genre: `make` gets the drawing tools and returns the style. */
    style(make) { const m = make(kit); MOODS[m.id] = m; },
    /** Give a genre more scenes: `make` returns { scenes, own, needs }. */
    extend(id, make) { Object.assign(MOODS[id], make(kit)); },
    /** Add to what a genre has, keeping the rest: `make` returns any of { scenes, own, only, odds, hits, wipes, casts, needs }. */
    enrich(id, make) {
      const m = MOODS[id], more = make(kit);
      for (const k of ["scenes", "own", "odds", "only"]) if (more[k]) m[k] = { ...m[k], ...more[k] };
      for (const k of ["hits", "wipes", "casts", "needs"]) if (more[k]) m[k] = [...(m[k] || []), ...more[k]];
      for (const k of Object.keys(more.scenes || {})) BUSY.add(k), FULL.add(k); // they fill the frame themselves
      m.star = Object.keys(more.scenes || {})[0] || m.star;
    },
    /** Add scenes any genre may use: `make` returns { scenes, odds, busy, full, still }: `full` if they cover the whole frame, `still` names the ones that never shake. */
    share(make) { const more = make(kit); Object.assign(SCENES, more.scenes); Object.assign(SHARED, more.odds); more.busy.forEach((k) => { BUSY.add(k); if (more.full) FULL.add(k); if (more.wide) WIDE.add(k); }); (more.still || []).forEach((k) => STILL.add(k)); },
    /** Add a style made for one song: `make` gets the drawing tools and returns the style. */
    tailor(make) { const m = make(kit); MOODS[m.id] = m; },
    /** What genres are printed on: `make` returns { backdrops, wear, grain, clean }. */
    /** Complete looks a song can take on. */
    look(make) { Object.assign(LOOKS, make({ ...kit, ink, letters: (face, size) => fontOf(face).replace(`${EM}px`, `${size}px`), clock: (t) => `${Math.floor(Math.max(0, t) / 60)}:${String(Math.floor(Math.max(0, t) % 60)).padStart(2, "0")}` })); },
    looks: LOOKS, readCover, looksFor: (genre, vibe, key, about) => looksFor(genre, dressed(MOODS[genre], vibe, genre), vibe, key, about),
    ground(make) { GROUND = make(kit); Object.assign(BACKDROPS, GROUND.backdrops); },
    /** How vibes change a genre: `make` returns { vibe: { air, ways, knock, sway, odds } }. */
    dress(make) { Object.assign(DRESS, make(kit)); },
    /** Whether a style was made for one song. */
    isTailored: (id) => Boolean(MOODS[id] && isTailored(MOODS[id])),
    // Whether a style is made with other people's photos, which have to be credited.
    hasPhotos: (id) => Boolean(MOODS[id] && MOODS[id].photos && MOODS[id].photos.length),
    /** The style made for this song, if there is one. */
    tailored(title, artists) {
      const found = Object.entries(MOODS).find(([, m]) => isTailored(m) && m.match(title, artists));
      return found ? { id: found[0], name: found[1].name } : null;
    },
  };
})();
