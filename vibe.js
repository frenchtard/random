// What a song feels like, whatever its genre: from what's sung, and from what was measured in the recording.
// Two songs by the same singer share a genre, but one can be for dancing and the other for after.
(function (root) {
  "use strict";

  const VIBES = {
    sultry: { name: "Sultry", words: "lips taste tasting tongue skin ~body ~bodies touch touching touched kiss kisses kissing kissed naked undress undressed ~bed bedroom sheets sweat sweating sexy seduce temptation tempted tease teasing desire crave craving lust moan whisper whispering breathe ~breath ~neck thighs hips waist ~slow ~slowly closer sweetness honey sugar candy cherry velvet silk satin lace perfume dim midnight ~tonight wet drip dripping addicted flesh bite bouche peau corps levres baiser embrasse caresse ~nuit piel ~cuerpo boca labios beso besos cama despacito ~noche deseo sabor" },
    flirty: { name: "Flirty", words: "flirt flirting flirty tease teasing crush crushing cute cutie pretty hottie ~hot ~boy ~boys ~girl ~girls boyfriend girlfriend babe babes ~baby freak freaky naughty cheeky wink winking lipstick heels dress jealous trouble troublemaker primadonna diva ~boss ~diamonds ~number ~kiss ~kissing kissy ~darling doll ~crazy ~swear obsessed spoiled ~sweet sweetie ~sugar ~candy ~touch ~touching ~body ~ruin friendship ~phone booty twerk strut ~cherie coquine jolie bebe guapa bonita chica chico" },
    tender: { name: "Tender", words: "~love loved loving darling dear forever always promise ~home ~hold ~holding ~heart marry wedding beautiful precious gentle kind safe mine yours grateful cherish ~mother ~baby angel arms ~warm ~sweet lullaby amour toujours cheri coeur tendre amor siempre carino corazon querida" },
    sad: { name: "Heartbroken", words: "cry crying cried tears tear lonely alone lonesome ~miss missing missed ~lost ~lose ~losing ~gone goodbye sorry hurt hurts hurting pain broken heartbreak heartbroken regret empty ~leave ~left ~leaving ~over ache aching mourn grief sad sadness misery miserable heartache heartaches tired numb ~wish ~wishing ~memory ~memories ~forget ~anymore ~used ~cold ~blue sorrow ~without nobody pleure larmes seul seule manque perdu triste llorar lagrimas sola solo triste adios dolor" },
    dark: { name: "Dark", words: "dark darkness bloody devil demon demons blood bleed bleeding ~dead death die dying grave ghost ghosts haunted haunt ~hell evil sin sins shadow shadows ~black ~kill killing knife poison nightmare nightmares monster monsters creep creeping fear afraid curse cursed bones hollow buried drown wolf witch casket coffin inferno demonic scary ~lies sang mort diable enfer peur sangre muerte diablo infierno miedo" },
    fierce: { name: "Fierce", words: "fight fighting war battle rage ~kill ~burn ~burning ~fire scream screaming shout ~break ~breaking smash destroy enemy enemies ~crown ~king ~queen throne beast savage hate gun guns ~hell revenge soldier army riot rebel ~win winning ~run ~power ~boss ~money guerre feu guerra fuego" },
    party: { name: "Party", words: "dance dancing dancin party floor club dj ~beat bass ~music ~tonight weekend friday saturday drunk drinks drink shots champagne bottles ~hands jump shake ~move groove boogie disco lights ~loud everybody celebrate ~crowd rhythm freak bounce funky danser danse fete soiree bailar baila fiesta musica" },
    sunny: { name: "Sunny", words: "sun sunshine sunny summer happy happiness smile smiling laugh laughing beach ~blue ~sky skies ~bright ~golden ~day ~morning spring flowers flower birds sing singing ~la ~free ~easy ~good fine wonderful paradise joy rainbow lucky holiday soleil ete heureux sourire sol verano feliz sonrisa playa" },
    hopeful: { name: "Hopeful", words: "hope hopes hoping hopeful alive believe believing faith courage brave stronger survive survived overcome rise rising risen sunrise dawn horizon tomorrow someday healing freedom miracle miracles hallelujah unbreakable unstoppable mountain mountains climb climbing soar soaring wings fly flying shine shining ~light ~lights ~strong ~free ~heal ~breathe ~carry ~stand ~together ~home ~road ~journey ~begin ~beginning ~start ~grow ~growing ~live ~living ~life ~world ~sun ~sky ~stars ~alright ~okay ~better ~dream ~dreams ~beautiful ~day ~good ~new ~open ~change ~found ~finally ~proud ~forever espoir croire vivant lumiere demain liberte vivre esperanza creer vivo libertad volar manana" },
    dreamy: { name: "Dreamy", words: "dream dreams dreaming dreamed float floating drift drifting sleep sleeping stars star moon moonlight space cloud clouds heaven ~sky ocean sea wave waves fade fading glow haze ~slowly ~eyes ~air wind ether galaxy universe reve etoiles lune nuage ciel mer sueno luna estrellas cielo nube" },
  };
  // Where each sits in what can be measured: how energetic, how cheerful, how danceable, how unplugged. Null doesn't matter.
  const PLACE = {
    sultry: [0.55, 0.5, 0.72, null], tender: [0.32, 0.45, 0.48, 0.65], sad: [0.38, 0.2, 0.48, null], dark: [0.55, 0.18, 0.5, null],
    fierce: [0.9, 0.42, 0.55, null], flirty: [0.64, 0.64, 0.82, null], party: [0.8, 0.8, 0.78, null], sunny: [0.68, 0.9, 0.62, null], hopeful: [0.66, 0.45, 0.5, null], dreamy: [0.45, 0.25, 0.3, null],
  };
  // When an artist's tags pull several ways, the vibe has a say. 1 changes nothing.
  const PULL = {
    sultry: { silk: 3.2, groove: 1.4, jazz: 1.4, neon: 0.6, hyper: 0.5, punk: 0.5, heavy: 0.6, country: 0.7 },
    flirty: { pop: 2.4, silk: 1.3, groove: 1.5, neon: 0.8, street: 1.1, hyper: 1.2, heavy: 0.4, haze: 0.4, hush: 0.5, jazz: 0.8 },
    tender: { hush: 1.8, silk: 1.5, jazz: 1.4, country: 1.3, neon: 0.5, hyper: 0.4, heavy: 0.4, street: 0.7 },
    sad: { hush: 1.6, haze: 1.4, indie: 1.3, silk: 1.2, groove: 0.5, hyper: 0.6, neon: 0.8 },
    dark: { haze: 1.3, heavy: 1.5, retro: 1.3, street: 1.2, groove: 0.5, country: 0.7, hush: 0.8 },
    fierce: { heavy: 1.7, punk: 1.7, street: 1.5, hyper: 1.2, hush: 0.3, haze: 0.5, jazz: 0.6, silk: 0.6 },
    party: { neon: 1.6, groove: 1.5, hyper: 1.4, street: 1.1, hush: 0.3, haze: 0.4, silk: 0.7 },
    sunny: { groove: 1.4, indie: 1.3, country: 1.3, pop: 1.3, heavy: 0.4, haze: 0.7, retro: 0.9 },
    hopeful: { indie: 1.4, pop: 1.2, country: 1.2, hush: 1.1, neon: 1, groove: 0.3, heavy: 0.6, street: 0.8, hyper: 0.6 },
    dreamy: { haze: 1.9, retro: 1.2, indie: 1.2, hush: 1.2, street: 0.6, punk: 0.4, groove: 0.7 },
  };

  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "").replace(/[^a-z\s-]/g, " ").replace(/-/g, " ");
  // word -> the vibes it speaks for. One marked ~ could be about anything, so it only counts for a little.
  const KNOWN = new Map(), LOOSE = new Set(), EVERYDAY = new Set(); // EVERYDAY is the same for Hopeful alone
  for (const id in VIBES) for (const x of new Set(VIBES[id].words.split(" "))) { const w = x.replace("~", ""); if (w !== x) (id === "hopeful" ? EVERYDAY : LOOSE).add(w); KNOWN.set(w, [...(KNOWN.get(w) || []), id]); }

  // Swearing is rage in a loud song and punctuation in a relaxed one.
  const SWEARS = new Set("bitch bitches fuck fucks fucking fucked motherfucker motherfuckers shit damn goddamn ass putain merde puta mierda".split(" "));
  // How heated a recording is, from 0 to 1. Nobody knows when it hasn't been measured, so that's a cautious guess.
  const heat = (facts) => (facts && Number.isFinite(facts.energy) ? Math.min(1, Math.max(0, (facts.energy - 0.42) / 0.25)) : 0.4);

  /** How much each vibe is sung about: a word counts more when it's repeated, but not ten times more. */
  function sung(lines, facts, title) {
    const heard = new Map(), swears = new Map(), score = Object.fromEntries(Object.keys(VIBES).map((k) => [k, 0]));
    const said = new Set();
    let all = 0;
    for (const l of lines || []) for (let w of plain(l.text || "").split(/\s+/)) {
      if (!w) continue;
      all++; said.add(w);
      if (!KNOWN.has(w)) { if (KNOWN.has(`${w}g`) && w.endsWith("in")) w += "g"; else if (w.endsWith("s") && KNOWN.has(w.slice(0, -1))) w = w.slice(0, -1); }
      if (KNOWN.has(w)) heard.set(w, (heard.get(w) || 0) + 1);
      else if (SWEARS.has(w)) swears.set(w, (swears.get(w) || 0) + 1);
    }
    // What a song is called is usually what it's about.
    const called = new Set(plain(title || "").split(/\s+/));
    // But one everyday word up there says nothing about hope: "Blinding Lights" isn't a sunrise. Two begin to paint one, like "A Sky Full of Stars".
    const everyday = (w) => LOOSE.has(w) || EVERYDAY.has(w), painted = [...heard.keys()].filter((w) => called.has(w) && everyday(w) && KNOWN.get(w).includes("hopeful")).length > 1;
    for (const [w, n] of heard) {
      // Hope is mostly made of other songs' words (light, sky, home), so it counts them without taking any away from the rest.
      const whose = KNOWN.get(w), named = called.has(w), much = 1 + Math.log(n) + (named ? 1.5 : 0), others = whose.length - (whose.includes("hopeful") ? 1 : 0);
      for (const id of whose) score[id] += id === "hopeful" ? (everyday(w) ? (named && painted ? much * 0.9 : (1 + Math.log(n)) * 0.35) : much) / whose.length ** 0.5 : (much * (LOOSE.has(w) ? 0.35 : 1)) / others;
    }
    const hot = heat(facts);
    for (const n of swears.values()) score.fierce += (1 + Math.log(n)) * 0.7 * hot;
    if (facts) score.fierce *= 0.4 + 0.6 * hot;
    // Long songs find more words of every kind.
    for (const id in score) score[id] /= Math.sqrt(Math.max(60, all) / 200);
    return { score, all, few: said.size < 25 };
  }

  // Words can say anything, but nothing at full blast is tender, and nothing this gloomy is a party. 1 when there's no argument.
  const ramp = (x, from, to) => Math.min(1, Math.max(0, (x - from) / (to - from)));
  const AGAINST = {
    tender: (e) => 0.6 * ramp(e, 0.7, 0.92), sad: (e, v) => Math.max(0.5 * ramp(e, 0.76, 0.94), 0.5 * ramp(v, 0.6, 0.88)), dreamy: (e) => 0.55 * ramp(e, 0.72, 0.92),
    sultry: (e) => 0.45 * ramp(e, 0.72, 0.95), dark: (e, v) => 0.5 * ramp(v, 0.6, 0.88), party: (e, v) => Math.max(0.5 * ramp(-v, -0.45, -0.2), 0.6 * ramp(-e, -0.6, -0.4)),
    sunny: (e, v) => 0.6 * ramp(-v, -0.5, -0.22), flirty: (e, v) => 0.45 * ramp(-v, -0.45, -0.2), fierce: (e) => 0.6 * ramp(-e, -0.62, -0.42), hopeful: () => 0,
  };

  const clear = (x) => Math.min(1, Math.max(0, (x - 0.6) / 1.2));

  /** -> the vibe that fits best and how clearly, or null when nothing stands out. `facts` are the measurements, if there are any, `title` the song's, and `genre` the show's name for what it's filed under. */
  function read(lines, facts, title, genre) {
    const { score, all, few } = sung(lines, facts, title), has = facts && [facts.energy, facts.valence, facts.dance, facts.acoustic], fit = {};
    if (all < 12 && !(has && Number.isFinite(has[1]))) return null;
    for (const id in VIBES) {
      let near = 0;
      if (has && Number.isFinite(has[1])) {
        let off = 0, n = 0;
        PLACE[id].forEach((p, i) => { if (p !== null && Number.isFinite(has[i])) { off += (has[i] - p) ** 2; n++; } });
        near = Math.exp(-off / n / 0.045);
      }
      // How it sounds counts for less when there are plenty of words and none of them agree.
      // Half of all songs sound like they could be hopeful, so that one has to be sung about.
      fit[id] = score[id] + 3.4 * near * (id === "hopeful" ? clear(score[id]) : few || score[id] >= 0.4 ? 1 : 0.65);
      if (has && Number.isFinite(has[0]) && Number.isFinite(has[1])) fit[id] *= 1 - AGAINST[id](has[0], has[1]);
      // What it's filed under settles what's close, and little else.
      fit[id] *= ((PULL[id] || {})[genre] ?? 1) ** 0.35;
    }
    let ranked = Object.entries(fit).sort((a, b) => b[1] - a[1]);
    // Moving a whole song outdoors is a big step, so a close call goes to whoever came second.
    if (ranked[0][0] === "hopeful" && ranked[0][1] - ranked[1][1] < 0.9) ranked = ranked.slice(1);
    const [[id, best], [, next]] = ranked;
    return best >= 1.9 && best - next >= 0.05 ? { id, sure: Math.min(1, (best - next) / 3), fit } : null;
  }

  const api = { read, list: Object.entries(VIBES).map(([id, v]) => ({ id, name: v.name })), nameOf: (id) => (VIBES[id] || {}).name, pull: (id, mood) => ((PULL[id] || {})[mood] ?? 1) };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Vibe = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
