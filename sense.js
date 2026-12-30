// Which words can act out what they mean. English, with the commonest French and Spanish.
(function (root) {
  "use strict";

  const ACTS = {
    fall: "fall fell fallen falling down drop drown sink sank sunk collapse crash tumble descend tombe tomber chute cae caer caigo abajo",
    rise: "rise rose risen climb up high higher highest fly flew flown lift ascend soar monte monter envole voler vole sube subir volar vuela arriba",
    spin: "spin spun turn round around circle circles whirl twist twirl dizzy roll carousel tourne tourner gira girar vuelta",
    shake: "shake shook shaken shiver tremble quake nervous scared afraid fear fright scream crazy insane panic thunder tremble peur folle fou miedo loco loca grito temblar",
    burn: "burn burnt fire flame blaze hot heat hell smoke ignite feu flamme brule bruler enfer fuego quemar arde llama infierno",
    wave: "wave water sea ocean river swim dance danced dancing flow rain cry cried tear tears tide mer eau pluie danse danser pleure pleurer mar agua lluvia baila bailar llorar lloro",
    fade: "fade gone vanish disappear ghost lose lost leave leaving forget forgot forgotten goodbye invisible dissolve parti perdu oublie oublier adieu fantome perdido olvidar olvido adios fantasma",
    break: "break broke broken shatter crack smash tear torn destroy ruin explode bomb bang kill casse casser brise briser roto romper rompe",
    grow: "grow grew grown big bigger huge giant loud louder rising more grand enorme grande",
    shrink: "small smaller little tiny shrink whisper quiet petit petite pequeno pequena",
    run: "run ran running chase race hurry fast faster quick escape cours courir vite corre correr rapido",
    beat: "heart heartbeat heartbeats beat pulse drum alive coeur corazon latido",
    flip: "upside flip backwards reverse mirror inside overturn envers reves",
    shine: "shine shone star light lights sun sunlight sunshine bright gold golden glow diamond diamonds sparkle lightning soleil etoile lumiere brille briller sol luz estrella brilla brillar",
    float: "dream dreamt sleep slept heaven cloud moon float angel drift sky space reve rever dormir ciel nuage lune sueno sonar cielo nube luna",
    apart: "apart far away distance between miles separate divide split loin lejos",
    close: "together close closer hold held hug squeeze embrace touch ensemble serre juntos abrazo",
    jump: "jump leap bounce hey saute sauter salta saltar",
    tick: "time clock hour hours minute minutes seconds temps heure tiempo hora reloj",
    blow: "wind blow blown blew breeze breath breathe air storm hurricane vent souffle respire viento respira aire tormenta",
    swing: "swing swung sway swaying rock hang hanging hung balance balancer balancea",
    hide: "hide hid hidden secret secrets beneath under buried bury cache cacher secreto esconder",
    cut: "cut cuts knife knives blade razor slice scissors scar scars bleed couteau couper cuchillo cortar",
    cold: "cold ice icy freeze freezing froze frozen snow winter chill froid glace hiver neige frio hielo nieve invierno",
  };

  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").replace(/[^a-z]/g, "");
  const KNOWN = new Map();
  for (const act in ACTS) for (const w of ACTS[act].split(" ")) if (!KNOWN.has(w)) KNOWN.set(w, act);
  // Mostly filler. These only act when they're sung like they mean it.
  const FILLER = new Set("up down around round more hey away turn leave hold little high higher big roll drop light far close over run small arriba abajo time hour air under hang rock cut temps heure tiempo hora aire".split(" "));
  const MEANT = 0.6; // seconds

  // Look like a form of something above, but aren't.
  const DECOYS = new Set(["stare", "stared", "stares", "staring", "upset", "lighter", "spaced", "holding", "downed", "moreover", "races", "heated", "heater", "hearing", "timed", "aired", "rocket"]);

  // "burnin'" -> burn, "shining" -> shine, "dropped" -> drop
  function roots(w) {
    const list = [w];
    for (const end of ["s", "es", "d", "ed", "ing", "in"]) {
      const stem = w.slice(0, -end.length);
      if (!w.endsWith(end) || stem.length < 3) continue;
      list.push(stem, `${stem}e`);
      if (stem.length > 3 && stem.at(-1) === stem.at(-2)) list.push(stem.slice(0, -1));
    }
    return list;
  }

  /** What a word could act out, or null. */
  function actOf(text) {
    const w = plain(text);
    if (w.length < 2 || DECOYS.has(w)) return null;
    for (const r of roots(w)) if (KNOWN.has(r)) return KNOWN.get(r);
    return null;
  }

  const isFiller = (text) => { const w = plain(text); return roots(w).some((r) => FILLER.has(r)); };

  /** Give a line's words their parts: two at most, and the longest held come first. */
  function castWords(words, gusto = 1) {
    const chosen = words.map((w, i) => ({ i, act: actOf(w.text), held: w.end - w.start })).filter((x) => x.act && (x.held >= MEANT || !isFiller(words[x.i].text)))
      .sort((a, b) => b.held - a.held || b.i - a.i).slice(0, 2);
    return words.map((w, i) => {
      const part = chosen.find((x) => x.i === i);
      return part ? { ...w, act: part.act, gusto } : w;
    });
  }

  // Words that only hold a sentence together. They get set small, tucked in beside the ones that matter.
  const SMALL = new Set(`a an the of to in on at by for from with and or but as if so than that this these those it its is am are was were be been i im ive ill id
    me my we our us you your youre he his him she her they their them ay do dont did has have had will would can could just when then there what who
    un une le la les l de du des d et ou en au aux dans sur par pour que qui je j tu il elle on nous vous ils ne n pas ce c se s sa son ses mon ma mes ta ton est es
    el los las lo del al y o u por para con que te tu su mi un una se si es yo`.split(/\s+/));
  const isSmall = (text) => /^[\u3040-\u309f]{1,2}$/.test(text) || SMALL.has(plain(text));

  // Things that can be drawn: the sign for each, how it moves, and the words for it. Only what a song would mean literally
  // enough to want to see. "Love" isn't here, or there'd be nothing but hearts.
  const SIGNS = `❤ beat heart hearts heartbeat coeur corazon|💔 fall heartbreak heartbroken heartache|🔥 lick fire flame flames burn burning burnin feu fuego|🌙 sway moon moonlight midnight lune luna|⭐ spin star stars etoile etoiles estrella estrellas|☀ spin sun sunshine sunlight sunday summer soleil ete verano|🌧 sway rain raining rainy storm pluie lluvia|💧 fall tear tears teardrop larmes lagrimas|🌊 sway ocean sea wave waves mer mar|❄ spin snow winter frozen neige hiver nieve invierno|🚗 drive car cars drive driving ride wheel highway voiture coche carro|📞 ring phone telephone calling telefono|👑 beat crown king queen throne roi reine corona rey reina|💵 fall money cash dollar dollars rich argent dinero|💎 sway diamond diamonds jewel jewels diamant diamante|🌹 sway rose roses rosa|🌸 spin flower flowers bloom petals spring fleur fleurs flor flores|🔑 sway key keys clef llave|🚪 sway door doors porte puerta|⏰ ring clock alarm oclock reloj|⌛ sway hourglass|💣 beat bomb bombs dynamite bombe bomba|⚡ beat lightning thunder electric electricity eclair|🦋 sway butterfly butterflies papillon mariposa mariposas|🕊 rise dove doves bird birds oiseau paloma|✈ drive plane planes airplane airport avion|🚀 rise rocket rockets spaceship|⛵ sway boat ship sail sailing bateau barco|🚂 drive train trains tren|🏠 sway house home casa maison|🌃 sway city downtown skyline ville ciudad|⛰ sway mountain mountains montagne montana|🌴 sway palm palms island tropical paradise california|🍂 fall leaves autumn feuilles hojas|🍒 sway cherry cherries cerise|🍭 spin candy sugar lollipop sucre bonbon azucar|🍯 sway honey miel|🍷 sway wine vin vino|☕ sway coffee cafe|🚬 sway cigarette cigarettes smoking cigarro|🎵 sway song songs melody music musique chanson cancion musica|🎸 beat guitar guitare guitarra|🥁 beat drum drums tambour|🎤 sway microphone mic|📻 beat radio stereo|📷 beat camera picture pictures photograph photo photos foto fotos|📺 sway television tv|✉ sway letter letters lettre carta|🎁 beat present gift christmas cadeau regalo|🔔 ring bell bells cloche campana|🎈 rise balloon balloons|🍾 beat champagne|💊 spin pill pills medicine drug drugs|🔪 sway knife blade cuchillo|💋 beat kiss kisses kissing lips baiser beso besos labios|💍 spin ring marry wedding anillo|👗 sway dress robe vestido|👠 sway heels shoes stilettos|🪞 sway mirror mirrors miroir espejo|🕯 sway candle candles candlelight bougie vela|🎲 spin dice gamble|🌍 spin world earth monde mundo tierra|🧭 spin compass|⚓ sway anchor|☂ sway umbrella umbrellas|🪽 sway wings wing angel angels ailes ange angel alas|⛓ sway chain chains chained cadenas|🔒 sway lock locked|🧲 beat magnet magnetic|🕶 sway sunglasses shades|🪐 spin planet planets saturn universe space|☄ drive comet meteor|🍑 beat peach peaches|🍋 spin lemon lemonade lemons|🪩 spin disco dancefloor|🌈 rise rainbow rainbows|☁ rise cloud clouds nuage nuages nube nubes|🍦 sway icecream|🏍 drive motorcycle motorbike|🎧 beat headphones|🏆 beat trophy champion champions|🎯 beat target bullseye|🧊 spin ice glace hielo|🛏 sway bed bedroom lit cama|🪜 rise ladder|👁 beat eye eyes yeux ojos`;
  const DRAWN = new Map();
  for (const row of SIGNS.split("|")) { const [sign, how, ...names] = row.split(" "); for (const n of names) if (!DRAWN.has(n)) DRAWN.set(n, { sign, how }); }
  /** The thing a phrase names, if it can be drawn: { sign, how, i } with `i` the word it is. The one held longest wins. */
  function signIn(words) {
    let best = null;
    words.forEach((w, i) => { const found = DRAWN.get(plain(w.text)); if (found && (!best || w.end - w.start > words[best.i].end - words[best.i].start)) best = { ...found, i }; });
    // A broken heart isn't a beating one.
    if (best && best.sign === "❤" && words.some((w) => actOf(w.text) === "break")) return { ...best, sign: "💔", how: "fall" };
    return best;
  }

  // Colours a song can name. Nobody's hair, skin or person is meant to fill the screen, so those are left alone.
  const COLOURS = { red: "red scarlet crimson rouge rojo roja", blue: "blue blues bleu bleue bleus azul", green: "green emerald vert verte verde", yellow: "yellow jaune amarillo amarilla", pink: "pink", purple: "purple violet lavender lilac violette morado",
    orange: "orange tangerine", gold: "gold golden dorado", silver: "silver chrome", white: "white blanc blanche blanco blanca", black: "black noir noire dark darkness oscuro oscuridad", grey: "grey gray gris" };
  const TINTS = new Map(Object.entries(COLOURS).flatMap(([name, list]) => list.split(" ").map((w) => [w, name])));
  const PEOPLE = /^(girls?|boys?|m[ae]n|wom[ae]n|people|folks?|kids?|guys?|skin|hair|eyed|haired|skinned|lives|power|magic|friday|lady|ladies|dudes?|mamas?|widow|card|cards|room)$/;
  /** The colour a phrase names: { name, i } with `i` the word it's said on. The one held longest wins. */
  function colourIn(words) {
    let best = null;
    words.forEach((w, i) => {
      const name = TINTS.get(plain(w.text)), next = words[i + 1];
      if (!name || (next && PEOPLE.test(plain(next.text)))) return;
      if (!best || w.end - w.start > words[best.i].end - words[best.i].start) best = { name, i };
    });
    return best;
  }

  const api = { actOf, colourIn, castWords, isSmall, signIn, acts: Object.keys(ACTS) };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Sense = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
