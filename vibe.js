// What a song feels like, whatever its genre: from what's sung, and from what was measured in the recording.
// Two songs by the same singer share a genre, but one can be for dancing and the other for after.
(function (root) {
  "use strict";

  const VIBES = {
    sultry: { name: "Sultry", words: "lips taste tasting tongue skin body bodies touch touching touched kiss kisses kissing kissed naked undress undressed ~bed bedroom sheets sweat sweating sexy seduce temptation tempted tease teasing desire crave craving lust moan whisper whispering breathe ~breath ~neck thighs hips waist ~slow ~slowly closer sweetness honey sugar candy cherry velvet silk satin lace perfume dim midnight ~tonight wet drip dripping addicted flesh bite bouche peau corps levres baiser embrasse caresse nuit piel cuerpo boca labios beso besos cama despacito noche deseo sabor" },
    tender: { name: "Tender", words: "~love loved loving darling dear forever always promise ~home ~hold ~holding ~heart marry wedding beautiful precious gentle kind safe mine yours grateful cherish ~mother ~baby angel arms ~warm lullaby amour toujours cheri coeur tendre amor siempre carino corazon querida" },
    sad: { name: "Heartbroken", words: "cry crying cried tears tear lonely alone lonesome ~miss missing missed ~lost ~lose ~losing ~gone goodbye sorry hurt hurts hurting pain broken heartbreak heartbroken regret empty ~leave ~left ~leaving ~over ache aching mourn grief sad sadness ~blue sorrow ~without nobody pleure larmes seul seule manque perdu triste llorar lagrimas sola solo triste adios dolor" },
    dark: { name: "Dark", words: "dark darkness devil demon demons blood bleed bleeding ~dead death die dying grave ghost ghosts haunted haunt ~hell evil sin sins shadow shadows ~black ~kill killing knife poison nightmare nightmares monster monsters creep creeping fear afraid curse cursed bones hollow buried drown wolf witch sang mort diable enfer peur sangre muerte diablo infierno miedo" },
    fierce: { name: "Fierce", words: "fight fighting war battle rage ~kill ~burn ~burning ~fire scream screaming shout break breaking smash destroy enemy enemies ~crown ~king ~queen throne beast savage hate gun guns ~bitch ~fuck ~fucking ~fucked motherfucker ~shit ~damn ~hell revenge soldier army riot rebel ~win winning ~run ~power boss ~money stack stacks guerre feu guerra fuego" },
    party: { name: "Party", words: "dance dancing dancin party floor club dj ~beat bass ~music ~tonight weekend friday saturday drunk drinks drink shots champagne bottles ~hands jump shake ~move groove boogie disco lights ~loud everybody celebrate ~crowd rhythm freak bounce funky danser danse fete soiree bailar baila fiesta musica" },
    sunny: { name: "Sunny", words: "sun sunshine sunny summer happy happiness smile smiling laugh laughing beach ~blue ~sky skies ~bright ~golden ~day ~morning spring flowers flower birds sing singing ~la ~free ~easy ~good fine wonderful paradise joy rainbow lucky holiday soleil ete heureux sourire sol verano feliz sonrisa playa" },
    dreamy: { name: "Dreamy", words: "dream dreams dreaming dreamed float floating drift drifting sleep sleeping stars star moon moonlight space cloud clouds heaven ~sky ocean sea wave waves fade fading glow haze ~slowly ~eyes ~air wind ether galaxy universe reve etoiles lune nuage ciel mer sueno luna estrellas cielo nube" },
  };
  // Where each sits in what can be measured: how energetic, how cheerful, how danceable, how unplugged. Null doesn't matter.
  const PLACE = {
    sultry: [0.55, 0.5, 0.72, null], tender: [0.32, 0.45, 0.48, 0.65], sad: [0.38, 0.2, 0.48, null], dark: [0.55, 0.18, 0.5, null],
    fierce: [0.9, 0.42, 0.55, null], party: [0.8, 0.8, 0.78, null], sunny: [0.68, 0.9, 0.62, null], dreamy: [0.45, 0.25, 0.3, null],
  };
  // When an artist's tags pull several ways, the vibe has a say. 1 changes nothing.
  const PULL = {
    sultry: { silk: 3.2, groove: 1.4, jazz: 1.4, neon: 0.6, hyper: 0.5, punk: 0.5, heavy: 0.6, country: 0.7 },
    tender: { hush: 1.8, silk: 1.5, jazz: 1.4, country: 1.3, neon: 0.5, hyper: 0.4, heavy: 0.4, street: 0.7 },
    sad: { hush: 1.6, haze: 1.4, indie: 1.3, silk: 1.2, groove: 0.5, hyper: 0.6, neon: 0.8 },
    dark: { haze: 1.3, heavy: 1.5, retro: 1.3, street: 1.2, groove: 0.5, country: 0.7, hush: 0.8 },
    fierce: { heavy: 1.7, punk: 1.7, street: 1.5, hyper: 1.2, hush: 0.3, haze: 0.5, jazz: 0.6, silk: 0.6 },
    party: { neon: 1.6, groove: 1.5, hyper: 1.4, street: 1.1, hush: 0.3, haze: 0.4, silk: 0.7 },
    sunny: { groove: 1.4, indie: 1.3, country: 1.3, pop: 1.3, heavy: 0.4, haze: 0.7, retro: 0.9 },
    dreamy: { haze: 1.9, retro: 1.2, indie: 1.2, hush: 1.2, street: 0.6, punk: 0.4, groove: 0.7 },
  };

  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "").replace(/[^a-z\s-]/g, " ").replace(/-/g, " ");
  // word -> the vibes it speaks for. One marked ~ could be about anything, so it only counts for a little.
  const KNOWN = new Map(), LOOSE = new Set();
  for (const id in VIBES) for (const x of new Set(VIBES[id].words.split(" "))) { const w = x.replace("~", ""); if (w !== x) LOOSE.add(w); KNOWN.set(w, [...(KNOWN.get(w) || []), id]); }

  /** How much each vibe is sung about: a word counts more when it's repeated, but not ten times more. */
  function sung(lines) {
    const heard = new Map(), score = Object.fromEntries(Object.keys(VIBES).map((k) => [k, 0]));
    let all = 0;
    for (const l of lines || []) for (let w of plain(l.text || "").split(/\s+/)) {
      if (!w) continue;
      all++;
      if (!KNOWN.has(w)) { if (KNOWN.has(`${w}g`) && w.endsWith("in")) w += "g"; else if (w.endsWith("s") && KNOWN.has(w.slice(0, -1))) w = w.slice(0, -1); }
      if (KNOWN.has(w)) heard.set(w, (heard.get(w) || 0) + 1);
    }
    for (const [w, n] of heard) for (const id of KNOWN.get(w)) score[id] += ((1 + Math.log(n)) * (LOOSE.has(w) ? 0.35 : 1)) / KNOWN.get(w).length;
    // Long songs find more words of every kind.
    for (const id in score) score[id] /= Math.sqrt(Math.max(60, all) / 200);
    return { score, all };
  }

  /** -> the vibe that fits best and how clearly, or null when nothing stands out. `facts` are the measurements, if there are any. */
  function read(lines, facts) {
    const { score, all } = sung(lines), has = facts && [facts.energy, facts.valence, facts.dance, facts.acoustic], fit = {};
    if (all < 12 && !(has && Number.isFinite(has[1]))) return null;
    for (const id in VIBES) {
      let near = 0;
      if (has && Number.isFinite(has[1])) {
        let off = 0, n = 0;
        PLACE[id].forEach((p, i) => { if (p !== null && Number.isFinite(has[i])) { off += (has[i] - p) ** 2; n++; } });
        near = Math.exp(-off / n / 0.045);
      }
      fit[id] = score[id] + 3.4 * near;
    }
    const [[id, best], [, next]] = Object.entries(fit).sort((a, b) => b[1] - a[1]);
    return best >= 2 && best - next >= 0.4 ? { id, sure: Math.min(1, (best - next) / 3), fit } : null;
  }

  const api = { read, list: Object.entries(VIBES).map(([id, v]) => ({ id, name: v.name })), nameOf: (id) => (VIBES[id] || {}).name, pull: (id, mood) => ((PULL[id] || {})[mood] ?? 1) };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Vibe = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
