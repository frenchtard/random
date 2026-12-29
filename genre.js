// From a pile of genre tags to one of the show's moods.
(function (root) {
  "use strict";

  const MOODS = {
    haze: "shoegaze, nu gaze, blackgaze, dream pop, ethereal, ethereal wave, ambient, ambient pop, slowcore, sadcore, post rock, space rock, drone, chillwave, trip hop, downtempo, new age, neo psychedelia, witch house, cloud rap",
    heavy: "metal, grunge, noise rock, noise, industrial, metalcore, deathcore, sludge, doom, thrash, hard rock, stoner rock, djent",
    neon: "techno, house, electro, edm, trance, dubstep, drum and bass, dnb, jungle, dance, dance pop, eurodance, eurobeat, uk garage, electronic, electronica, idm, breakbeat, big beat, rave, hardstyle, electroclash, french house, future bass, electropop",
    street: "hip hop, hiphop, rap, trap, drill, grime, phonk, boom bap, gangsta, g funk, reggaeton, urbano, crunk, conscious hip hop, emo rap, emo trap, pop rap, plugg, pluggnb",
    groove: "funk, soul, disco, nu disco, reggae, dub, ska, latin, salsa, samba, cumbia, afrobeat, afrobeats, amapiano, motown, gospel, funk rock",
    hush: "folk, indie folk, freak folk, acoustic, singer songwriter, classical, modern classical, piano, chamber pop, chamber folk, lullaby, ballad, choral, opera, chanson, fado",
    pop: "pop, rock, art pop, art rock, k pop, j pop, power pop, soft rock, pop rock, classic rock, baroque pop, progressive rock",
    indie: "indie, indie rock, indie pop, alternative, alternative rock, lo fi, lofi, bedroom pop, jangle pop, slacker rock, noise pop, twee pop, britpop, post punk, psychedelic pop, surf rock, college rock, sampledelia",
    punk: "punk, punk rock, pop punk, hardcore, hardcore punk, post hardcore, emo, screamo, garage rock, garage punk, riot grrrl, skate punk, ska punk, folk punk",
    silk: "r&b, rnb, rhythm and blues, contemporary r&b, alternative r&b, neo soul, quiet storm, slow jam, smooth soul, new jack swing, r&b soul",
    jazz: "jazz, bebop, hard bop, cool jazz, vocal jazz, swing, big band, bossa nova, blues, jazz fusion, ragtime, dixieland",
    country: "country, americana, bluegrass, alt country, country rock, country pop, outlaw country, honky tonk, southern rock, red dirt, western, roots rock",
    retro: "synthwave, retrowave, vaporwave, synth pop, synthpop, new wave, italo disco, city pop, darkwave, coldwave, new romantic, minimal wave",
    hyper: "hyperpop, digicore, glitchcore, bubblegum bass, pc music, nightcore, jersey club, deconstructed club, kawaii future bass, jerk, scenecore",
  };
  // These say little: half of all music is tagged with one.
  const VAGUE = new Set(["pop", "rock", "indie", "alternative", "electronic", "dance", "pop rock", "noise", "latin"]);

  const tidy = (s) => ` ${String(s).toLowerCase().replace(/[-_/]+/g, " ").replace(/\s+/g, " ").trim()} `;
  const WORDS = Object.entries(MOODS)
    .flatMap(([mood, list]) => list.split(",").map((w) => ({ mood, word: tidy(w) })))
    .sort((a, b) => b.word.length - a.word.length);

  // tags: [{ name, count }] -> how much they say for each mood.
  function scoresFrom(tags) {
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
    return score;
  }

  // -> the mood they say most for, or null if nothing means anything. `pull(mood)` is how much more or less one suits the song.
  function pick(score, pull = () => 1) {
    const best = Object.entries(score || {}).map(([m, x]) => [m, x * pull(m)]).sort((a, b) => b[1] - a[1])[0];
    return best ? best[0] : null;
  }
  const moodFrom = (tags) => pick(scoresFrom(tags));

  if (typeof module !== "undefined" && module.exports) module.exports = { moodFrom, scoresFrom, pick };
  else root.Genre = { moodFrom, scoresFrom, pick };
})(typeof globalThis !== "undefined" ? globalThis : this);
