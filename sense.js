// Which words can act out what they mean. English, with the commonest French and Spanish.
(function (root) {
  "use strict";

  const ACTS = {
    fall: "fall fell fallen falling down drop drown sink sank sunk collapse crash tumble descend tombe tomber chute cae caer caigo abajo",
    rise: "rise rose risen climb up high higher highest fly flew flown lift ascend soar monte monter envole voler vole sube subir volar vuela arriba top above mountain mountains hill hills roof tower montagne montana cima",
    spin: "spin spun turn round around circle circles whirl twist twirl dizzy roll carousel tourne tourner gira girar vuelta",
    shake: "shake shook shaken shiver tremble quake nervous scared scare scares scaring afraid fear fright wild freak scream crazy insane panic thunder tremble peur folle fou miedo loco loca grito temblar scream screaming screamed crier",
    burn: "burn burnt fire flame blaze hot heat hell smoke ignite warm fever summer feu flamme brule bruler enfer fuego quemar arde llama infierno",
    wave: "wave water sea ocean river swim dance danced dancing flow rain cry cried tear tears tide mer eau pluie danse danser pleure pleurer mar agua lluvia baila bailar llorar lloro beach boat ship shore island waves plage ile playa barco isla lac lake",
    fade: "fade gone vanish disappear ghost lose lost leave leaving forget forgot forgotten goodbye invisible dissolve parti perdu oublie oublier adieu fantome perdido olvidar olvido adios fantasma dust ash ashes erase erased cendres poussiere ceniza polvo",
    break: "break broke broken shatter crack smash tear torn destroy ruin explode bomb bang kill casse casser brise briser roto romper rompe wreck wrecked crushed burst",
    grow: "grow grew grown big bigger huge giant loud louder rising more grand enorme grande all everything whole entire tout toute todo toda",
    shrink: "small smaller little tiny shrink whisper quiet petit petite pequeno pequena",
    run: "run ran running chase race hurry fast faster quick escape rush catch caught follow late cours courir vite corre correr rapido away",
    beat: "heart heartbeat heartbeats beat pulse drum alive coeur corazon latido drums beating",
    flip: "upside flip backwards reverse mirror inside overturn envers reves",
    shine: "shine shone star light lights sun sunlight sunshine bright gold golden glow beautiful pretty diamond diamonds sparkle lightning soleil etoile lumiere brille briller sol luz estrella brilla brillar silver crystal neon argente cristal plateado",
    float: "dream dreamt sleep slept heaven cloud moon float angel drift sky space reve rever dormir ciel nuage lune sueno sonar cielo nube luna feather clouds sky dreamer",
    apart: "apart far away distance between miles separate divide split loin lejos",
    close: "together close closer hold held hug squeeze embrace touch tight friend friends ensemble serre juntos abrazo",
    jump: "jump leap bounce hey saute sauter salta saltar",
    tick: "time clock hour hours minute minutes seconds moment year years temps heure tiempo hora reloj",
    blow: "wind blow blown blew breeze breath breathe air storm hurricane vent souffle respire viento respira aire tormenta whistle fan",
    swing: "swing swung sway swaying rock hang hanging hung balance balancer balancea",
    hide: "hide hid hidden secret secrets beneath under shadow shadows mask buried bury cache cacher secreto esconder behind inside derriere detras",
    cut: "cut cuts knife knives blade razor slice scissors scar scars bleed couteau couper cuchillo cortar blood bloody sangre",
    yearn: "love kiss miss want need hope lips desire crave amour aime aimer embrasse bisou veux amor quiero besame beso lover lovers romance amant amants amante",
    alone: "alone lonely loneliness lonesome nowhere empty solitude seul seule vide solo sola soledad vacio single without none sans",
    stop: "stop wait stay stuck arrete attends reste para espera quedate still",
    look: "look watch see seen saw eye eyes blind blink stare regarde yeux mira ojos face faces picture pictures visage cara",
    no: "no never nothing nobody nah nope cant wont jamais rien nunca nada nadie",
    yes: "yes yeah yep alright okay oui",
    hit: "hit knock punch fight slap pound beaten kick frappe golpe",
    die: "die dead dying death mourir mort muero morir muerte grave bury kill killed killer tue tuer matar",
    ring: "ring call phone alarm bell buzz telephone sonne appelle llama llamame",
    walk: "walk walkin feet march step steps wander marche marcher camina caminar",
    open: "open door doors window free freedom wide unlock ouvre libre liberte abre libertad",
    drunk: "drunk drink drinking wasted stoned tipsy drug drugs poison ivre bourre borracho borracha bar beer whiskey liquor gin rum tequila biere cerveza",
    endless: "forever always endless eternal eternity infinite toujours eternel siempre eterno long longer longest longtemps largo",
    heavy: "heavy weight stone pressure crush load lourd pesado carry carried burden porter cargar",
    pull: "pull drag stretch tug tire tirer grab grabbed",
    slow: "slow slowly lazy tired sleepy lent lentement despacio lento",
    talk: "talk speak say said tell told word words voice hear heard listen chatter gossip dis dit parle parler habla hablar ask asked asking answer question questions demande pregunta",
    night: "night tonight midnight dark darkness nuit minuit sombre noche medianoche oscuridad",
    drive: "drive driven drove ride rode road roads highway car cars cruise engine route voiture conduire coche carro carretera",
    mad: "mad angry anger rage hate hatred fury furious war savage monster colere haine guerre odio rabia guerra fuck fucking fucked fuckin shit damn damned motherfucker putain merde mierda joder",
    sing: "sing sang sung song melody music radio tune chante chanter chanson musique canta cantar cancion musica",
    party: "party parties club disco celebrate birthday champagne fete fiesta friday saturday weekend samedi sabado",
    cash: "money cash rich dollar dollars million millions billion pay paid buy bought spend spent bills fortune argent riche dinero plata rico rica",
    smile: "smile happy happiness laugh laughter joy fun glad funny sourire heureux heureuse rire joie sonrisa feliz reir alegria",
    sad: "sad sadness sorry sorrow misery miserable regret tragedy unhappy triste tristesse desole tristeza perdon",
    hurt: "hurt pain painful ache suffer wound wounded sore agony douleur blessure souffrir dolor duele herida cruel bruise bruises",
    lie: "lie lying lied liar liars fake pretend cheat cheater cheated trick mentir mensonge menteur mentira mentiras mentiroso",
    change: "change different new strange become changer nouveau cambia cambiar cambio nuevo switch switched trade",
    wake: "wake woke awake awaken morning mornin dawn sunrise day today reveille matin manana despierta dia start started begin began begun beginning commence commencer empieza empezar",
    again: "again back return repeat rewind encore another otra vuelve",
    strong: "strong stronger strength power powerful hard harder tough push fight brave fuerte fuerza",
    low: "low lower deep deeper floor ground bottom hole underground underwater profond suelo fondo",
    sweet: "sweet sweeter sugar honey candy cherry taste baby babe darling sucre miel cherie dulce azucar",
    magic: "magic magical wish miracle miracles spell wonder charm magie magia milagro",
    shot: "shot shots shoot shooting gun guns bullet bullets trigger pistol disparo bala balas",
    wicked: "bad wicked devil devils evil demon demons witch sinner diable demonio diablo malo mala",
    pray: "god pray prayer prayers lord church holy hallelujah amen believe faith jesus dieu priere dios rezar",
    home: "home house room maison casa hogar",
    world: "world earth planet globe monde terre mundo tierra",
    live: "life live living born bloom vie vivre vivant vida vivir viva flower flowers garden tree trees grass seed roots fleur fleurs jardin arbre flor flores arbol",
    end: "end ending ended finish finished last final finally fini finie ultimo termina over enough stopped assez basta",
    mind: "mind head brain think thinking thought thoughts wondering confused confusion tete pense penser mente cabeza pienso pensar know knew known learn learned understand understood sais savoir saber sabes entiendo",
    city: "city cities town downtown street streets building tower towers ville rue rues ciudad calles",
    reach: "hand hands reach raise arms fingers mains bras mano manos brazos",
    play: "play playing played game games dice gamble bet win winner winning luck lucky chance jeu jouer jugar juego suerte",
    move: "move moving moved body hips groove bouge bouger corps cuerpo mueve",
    feel: "feel feeling feelings felt soul sens sentir siento",
    recall: "remember memory memories remind yesterday past souvenir souvenirs recuerdo recuerdos ayer",
    cold: "cold ice icy freeze freezing froze frozen snow winter chill froid glace hiver neige frio hielo nieve invierno",
    // The third helping.
    toss: "throw threw thrown toss tossed send sent pass passed jeter jette envoie envoyer lanza lanzar enviar",
    find: "find found search searching seek sought discover reveal appear show showed shown cherche chercher trouve trouver busca buscar encuentra encontrar",
    mend: "fix fixed heal healed mend save saved safe repair better cure rescue medicine sauve sauver guerir mieux salva salvar curar mejor",
    stand: "stand stood standing straight proud pride tall soldier debout fier orgullo",
    sit: "sit sat seat lay laid bed couch chair knees kneel rest assis genoux sienta cama rodillas descansa",
    bite: "eat ate eaten bite bitten teeth mouth hungry hunger feed chew tongue food mange manger bouche dents faim boca dientes hambre",
    mess: "mess messy messed trouble troubles problem problems chaos riot disaster bordel probleme problemes problema problemas desastre",
    work: "work worked job machine machines robot busy hustle grind travail travaille travailler trabajo trabajar maquina",
    silly: "fool fools foolish stupid dumb silly clown joke joker idiot bete idiote imbecile tonto tonta",
    smooth: "easy smooth cool soft softly silk slide glide chill relax ease facile doux douce doucement suave facil",
    shut: "shut closed lock locked wall walls block blocked fence cage jail prison ferme fermer mur murs cierra cerrar pared paredes carcel",
    count: "one two three four five six seven eight nine ten hundred thousand thousands count number numbers first deux trois quatre cinq cent mille uno dos tres cuatro cinco cien mil",
    crown: "king kings queen queens crown throne royal prince princess boss legend famous fame glory roi reine couronne gloire rey reina corona gloria",
    write: "write wrote written letter letters story stories read book books page pages pen paper sign signs name names ecrit ecrire lettre histoire nom escribe escribir carta historia nombre",
    trip: "trip slip slipped stumble mistake mistakes wrong fault blame faute erreur error errores culpa",
    flap: "bird birds wing wings butterfly butterflies feathers eagle dove oiseau oiseaux aile ailes papillon pajaro pajaros alas mariposa mariposas paloma",
    weak: "weak weaker weakness sick numb old older fragile faible malade vieux vieille debil enfermo viejo vieja",
    drip: "drip wet sweat pool drain melt melted bottle wine pour poured leak spill fondre sueur bouteille sudor vino botella derretir",
    come: "come came coming comin arrive arrived near bring brought viens venir vient reviens ven venga vienes llega llegar",
    go: "go goes going goin went travel ready va vais aller allez vamos vete voy",
    try: "try tried trying tryin attempt effort essaie essayer essaye intenta intentar tratar",
    tied: "tie tied rope chain chains chained control bound trap trapped belong attache chaine chaines cadena cadenas atado",
    beg: "beg begged please plead supplie favor suplico ruego",
    strut: "girl girls boy boys man men woman women lady ladies guy guys mama papa daddy sexy style dress shoes jeans fashion model fille filles femme garcon chica chicas chico mujer hombre nena",
    crowd: "people crowd everybody everyone somebody someone anybody gens foule gente todos",
    bass: "bass sound sounds noise rhythm band speaker speakers rap record records bruit rythme ruido ritmo sonido",
    pop: "surprise surprised suddenly sudden pop boo balloon balloons soudain ballon sorpresa globo globos",
    cheer: "good great best perfect nice fine amazing greatest bon bonne bien parfait parfaite bueno buena perfecto perfecta",
    solid: "true truth real reality reason promise promised promises trust honest swear sure fact facts vrai vraie verite jure promets verdad cierto juro promesa",
    lean: "lean side sideways corner edge against curve penche cote lado borde esquina",
  };

  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").replace(/[^a-z]/g, "");
  const KNOWN = new Map();
  for (const act in ACTS) for (const w of ACTS[act].split(" ")) if (!KNOWN.has(w)) KNOWN.set(w, act);
  // Mostly filler. These only act when they're sung like they mean it.
  const FILLER = new Set("without none rest mouth cool only up down around round more hey away turn leave hold little high higher big roll drop light far close over run small arriba abajo time hour air under hang rock cut temps heure tiempo hora aire love want need miss no never nothing cant wont yes yeah alright look watch stay wait call step hit open free always jamais rien nunca nada oui quiero veux para tire solo talk reste night tonight day today new back again another hard bad home house room world life live living end last mind head think thinking thought hand hands play move body feel feeling felt say said tell told word words hear heard see seen saw okay baby pretty beautiful late catch caught follow warm friend friends low deep god believe need hope year years moment pay buy town street streets road ride drive car push wild song sing music past soul dit dis dia vida vie monde mundo all everything whole tout toute todo toda long still inside behind know knew known sais over enough without start show find found better sit work job easy cool one two three four five first name old come came coming comin bring near viens venir vient ven go goes going goin went ready va vais vamos voy try tried trying tryin please girl girls boy boys man men guy guys woman women mama papa daddy people everybody everyone somebody someone anybody good great best nice fine bon bonne bien bueno buena true real sure reason side pass top away ask sound lay face block old friday mejor mieux uno mil cent favor hombre mujer gente todos cote lado".split(" "));
  const MEANT = 0.6; // seconds

  // Look like a form of something above, but aren't.
  const DECOYS = new Set(["rape", "raped", "raping", "raper", "laced", "lacing", "laces", "vets", "reins", "porters", "fines", "fined", "bones", "bond", "bonds", "bonded", "filled", "filling", "fills", "fillin", "fans", "alles", "manning", "manned", "manly", "facing", "faced", "facin", "longing", "longed", "longin", "cents", "tend", "tends", "tended", "stilled", "barred", "barring", "pasts", "commencing", "filed", "filing", "maned", "guyed", "lits", "murs", "sided", "siding", "boned", "liner", "trued", "basses", "bassed", "tress", "penned", "minded", "minding", "askew", "ropin", "mens", "stare", "stared", "stares", "staring", "upset", "lighter", "spaced", "holding", "downed", "moreover", "races", "heated", "heater", "hearing", "timed", "aired", "rocket", "looker", "needed", "missing", "paraded", "cared", "cares", "caring", "wines", "wined", "headed", "header", "singed", "doored", "carin", "sold", "hats", "rags", "rag", "card", "cards", "mars", "lasts", "lasting", "lastin", "seed", "seeds", "sawed", "amend", "amended", "news", "newed", "corpses", "diss", "dissed", "tights", "starring", "clocked", "homed"]);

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
    // "He'll" isn't hell.
    if (w.length < 2 || DECOYS.has(w) || /['’](ll|ve|re|d|m)\P{L}*$/iu.test(text)) return null;
    for (const r of roots(w)) if (KNOWN.has(r)) return KNOWN.get(r);
    return null;
  }

  const isFiller = (text) => { const w = plain(text); return roots(w).some((r) => FILLER.has(r)); };

  /** Moves smooth enough for a song that shouldn't jolt. */
  const GENTLE = new Set("smooth flap crown weak lean beg night sad low world pray recall mind wave float yearn alone fade rise endless slow end drunk feel apart grow".split(" "));

  /**
   * Give a line's words their parts: two in a short line, up to four in a long one. Words that say what to do come first,
   * then the ones held longest. The song's own word (`star`, from starOf) always gets one, bigger with every chorus
   * (`level`). With no `gusto` at all, only the gentle ones act. `marks`, from marksOf, are the words this song keeps
   * coming back to: whatever they mean, they get a move made up for them. Leave it out and nothing does more than its
   * dictionary says, two to a line.
   */
  function castWords(words, gusto = 1, star = null, level = 0, marks = null) {
    const own = star ? words.reduce((best, w, i) => (roots(name(w.text)).includes(star) && (best < 0 || w.end - w.start > words[best].end - words[best].start) ? i : best), -1) : -1;
    const partOf = (w) => {
      const act = actOf(w.text), held = w.end - w.start;
      if (act && (gusto || GENTLE.has(act)) && (held >= MEANT || !isFiller(w.text))) return { act, rank: EVERYDAY.has(act) ? 1 : 2 };
      const n = name(w.text);
      if (!marks || n.length < 2 || isSmall(w.text) || (NOISE.has(n) && held < MEANT * 1.5)) return null;
      return marks.has(n) || held >= MEANT ? { act: "mark", move: n, rank: marks.has(n) ? 1 : 0 } : null;
    };
    const most = marks ? Math.min(4, Math.max(2, Math.round(words.length * 0.5))) : 2;
    const chosen = new Map(words.map((w, i) => ({ i, held: w.end - w.start, ...(i !== own && partOf(w)) })).filter((x) => x.act)
      .sort((a, b) => (marks ? b.rank - a.rank : 0) || b.held - a.held || b.i - a.i).slice(0, own < 0 ? most : most - 1).map((x) => [x.i, x]));
    return words.map((w, i) => {
      if (i === own) return { ...w, act: (gusto || GENTLE.has(actOf(w.text)) ? actOf(w.text) : null) || "own", gusto: Math.max(gusto, 0.8), star: true, level };
      const part = chosen.get(i);
      return part ? { ...w, act: part.act, gusto: gusto || 0.85, ...(part.move && { move: part.move }) } : w;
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

  // Sounds and fillers, which turn up in every song and say nothing about this one.
  const NOISE = new Set("yeah ooh ohh whoa woah hey huh nah yah aah ahh mmm hmm la na da doo uh oh ah ay ayy ain aint gonna wanna gotta gon got get getting like know now all out cause cuz let lets make come take see say one way back right too only not dont cant wont never through thats some every about still off why things thing ever well much over put into long youll before even something here there how where think tell really theres going said more yes okay alright bout til till shit fuck fucking bitch nigga niggas im ive shes hes whats lets theyre weve theyve youd theyd hed shed hadnt wasnt didnt doesnt couldnt wouldnt isnt arent whos heres".split(" "));
  // Any alphabet, unlike plain().
  const name = (text) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}]/gu, "");

  /** The word a song is built around: one it keeps coming back to, above all if the title has it. Null if it hasn't got one. */
  function starOf(lines, title = "") {
    const seen = new Map(), named = new Set((title || "").replace(/\s*[([].*$|\s+-\s.*$/, "").split(/[\s-]+/).map(name)), all = lines.filter((l) => l.words && l.words.length);
    all.forEach((l) => new Set(l.words.filter((w) => !isSmall(w.text)).map((w) => name(w.text)).filter((w) => w.length > 2 && !NOISE.has(w))).forEach((w) => seen.set(w, (seen.get(w) || 0) + 1)));
    // "Lanterns" and "lantern" are one word, under its shorter name.
    const count = new Map();
    for (const [w, n] of seen) { const root = roots(w).filter((r) => seen.has(r)).sort((a, b) => a.length - b.length)[0] || w; count.set(root, (count.get(root) || 0) + n); }
    const told = (w) => [...named].some((t) => roots(t).includes(w));
    const list = [...count].filter(([w, n]) => n >= 3 && n >= all.length * 0.04).map(([w, n]) => ({ w, worth: Math.min(n, all.length * 0.3) * (told(w) ? 2.5 : 1) * (w.length > 3 ? 1 : 0.7) })).sort((a, b) => b.worth - a.worth);
    return list.length ? list[0].w : null;
  }

  /** The words a song keeps coming back to and that nobody else's dictionary covers: said in two lines or more. */
  function marksOf(lines) {
    const seen = new Map();
    for (const l of lines) for (const n of new Set((l.words || []).filter((w) => !isSmall(w.text) && !actOf(w.text)).map((w) => name(w.text)))) if (n.length > 1 && !NOISE.has(n)) seen.set(n, (seen.get(n) || 0) + 1);
    return new Set([...seen].filter(([, n]) => n > 1).map(([w]) => w));
  }

  /** Moves for words so common that one alone shouldn't get the whole screen. */
  const EVERYDAY = new Set("mark toss find mend stand sit bite mess work silly smooth shut count crown write trip flap weak drip come go try tied beg strut crowd bass pop cheer solid lean yearn alone stop look no yes hit die ring walk open drunk endless heavy pull slow talk night sing change wake again strong low sweet wicked pray home world live end mind city reach play move feel recall".split(" "));

  const api = { actOf, starOf, marksOf, EVERYDAY, GENTLE, colourIn, castWords, isSmall, isNoise: (w) => NOISE.has(name(w)), signIn, acts: Object.keys(ACTS) };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Sense = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
