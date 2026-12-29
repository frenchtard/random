// From a pile of genre tags to one of the show's moods.
(function (root) {
  "use strict";

  const MOODS = {
    haze: "shoegaze, nu gaze, blackgaze, dream pop, ethereal, ethereal wave, ambient, ambient pop, slowcore, sadcore, post rock, space rock, drone, chillwave, vaporwave, trip hop, downtempo, new age, neo psychedelia, bedroom pop, witch house, cloud rap",
    heavy: "metal, punk, hardcore, grunge, noise rock, noise, industrial, metalcore, deathcore, screamo, sludge, doom, thrash, hard rock, stoner rock, post hardcore, emo, garage rock, djent",
    neon: "techno, house, electro, edm, trance, dubstep, drum and bass, dnb, jungle, synthwave, synth pop, synthpop, hyperpop, dance, dance pop, eurodance, eurobeat, uk garage, electronic, electronica, idm, breakbeat, big beat, rave, hardstyle, electroclash, french house, future bass, electropop",
    street: "hip hop, hiphop, rap, trap, drill, grime, phonk, boom bap, gangsta, g funk, reggaeton, urbano, crunk, conscious hip hop",
    groove: "funk, soul, neo soul, disco, nu disco, r&b, rnb, rhythm and blues, contemporary r&b, jazz, reggae, dub, ska, latin, salsa, bossa nova, samba, cumbia, afrobeat, afrobeats, amapiano, motown, blues, gospel, swing, city pop, funk rock",
    hush: "folk, indie folk, freak folk, acoustic, singer songwriter, classical, modern classical, piano, country, americana, bluegrass, chamber pop, chamber folk, lullaby, ballad, choral, opera, chanson, fado",
    pop: "pop, rock, indie, alternative, indie rock, indie pop, alternative rock, pop rock, art pop, art rock, k pop, j pop, britpop, new wave, post punk, power pop, soft rock, classic rock, psychedelic pop, baroque pop, noise pop, jangle pop",
  };
  // These say little: half of all music is tagged with one.
  const VAGUE = new Set(["pop", "rock", "indie", "alternative", "alternative rock", "electronic", "dance", "indie rock", "pop rock", "noise", "latin"]);

  const tidy = (s) => ` ${String(s).toLowerCase().replace(/[-_/]+/g, " ").replace(/\s+/g, " ").trim()} `;
  const WORDS = Object.entries(MOODS)
    .flatMap(([mood, list]) => list.split(",").map((w) => ({ mood, word: tidy(w) })))
    .sort((a, b) => b.word.length - a.word.length);

  // tags: [{ name, count }] -> a mood, or null if nothing means anything.
  function moodFrom(tags) {
    const score = {};
    for (const { name, count } of tags || []) {
      let left = tidy(name);
      // Longest match first, so "dream pop" is never mistaken for pop.
      for (const { mood, word } of WORDS) {
        if (!left.includes(word)) continue;
        left = left.replace(word, "  ");
        score[mood] = (score[mood] || 0) + Math.max(1, count || 1) * (VAGUE.has(word.trim()) ? 0.25 : 1);
      }
    }
    const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
    return best ? best[0] : null;
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { moodFrom };
  else root.Genre = { moodFrom };
})(typeof globalThis !== "undefined" ? globalThis : this);
