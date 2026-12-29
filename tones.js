// The colours an artist is known by, so a song can wear them. A few are written down; the rest are worked out from their covers.
(function (root) {
  "use strict";

  const TAU = Math.PI * 2;
  // Taken from the artist's real sleeves. Each is a whole set of colourways, see `ways` in show.js.
  const KNOWN = {
    "tv girl": [
      { ground: "#070104", hero: "#fbe9f3", a: "#ee2189", b: "#1f5fd0", mode: "screen" },
      { ground: "#ee2189", hero: "#070104", a: "#ff9acb", b: "#ffc4e1", mode: "multiply" },
      { ground: "#1a4fb4", hero: "#fbe9f3", a: "#d81b7c", b: "#12337a", mode: "screen" },
      { ground: "#120a2e", hero: "#ff5fb0", a: "#1f5fd0", b: "#8a0d52", mode: "screen" },
    ],
  };
  const plain = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();

  /** An artist's own colourways, or null. */
  const waysOf = (artists) => { for (const a of [].concat(artists || [])) if (KNOWN[plain(a)]) return KNOWN[plain(a)]; return null; };

  /** What keeps coming back on their covers. `covers` as { h1, h2, c, alone } each, see readCover. -> { h1, h2, sure } with hues in degrees, or null. */
  function common(covers) {
    const bins = Array.from({ length: 12 }, () => ({ x: 0, y: 0, votes: 0 })), coloured = covers.filter((c) => c && c.c);
    if (coloured.length < 2) return null;
    const vote = (h, much) => { const b = bins[Math.floor((((h % 360) + 360) % 360) / 30)], r = (h * TAU) / 360; b.x += Math.cos(r) * much; b.y += Math.sin(r) * much; b.votes += much; };
    for (const c of coloured) { vote(c.h1, c.c); if (!c.alone) vote(c.h2, c.c * 0.6); }
    const order = bins.map((b, i) => ({ ...b, i })).sort((a, b) => b.votes - a.votes), hue = (b) => ((Math.atan2(b.y, b.x) * 360) / TAU + 360) % 360, top = order[0];
    const other = order.find((b) => { const d = Math.abs(b.i - top.i); return b.votes > 0 && Math.min(d, 12 - d) >= 2; });
    return { h1: Math.round(hue(top)), h2: other ? Math.round(hue(other)) : null, sure: Math.round((100 * top.votes) / bins.reduce((n, b) => n + b.votes, 0)) / 100 };
  }

  /** The song's own cover comes first. An artist's colours fill in what it hasn't got: an accent for a black and white one, a second colour for one with only one. */
  function blend(colour, tones) {
    if (!tones) return colour;
    if (!colour.c) return colour.tint == null ? { ...colour, tint: tones.h1 } : colour;
    if (!colour.alone) return colour;
    const far = (h) => { const d = Math.abs((((h - colour.h1) % 360) + 360) % 360); return Math.min(d, 360 - d); }, h2 = [tones.h1, tones.h2].find((h) => h != null && far(h) >= 45);
    return h2 == null ? colour : { ...colour, h2, alone: false };
  }

  const api = { waysOf, common, blend };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Tones = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
