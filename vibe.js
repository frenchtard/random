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

  /* What follows was learned from songs somebody labelled (see training/), not written by hand. */
  const GENRES = ["haze", "hush", "silk", "jazz", "heavy", "punk", "neon", "hyper", "street", "groove", "pop", "indie", "country", "retro"], IDS = Object.keys(VIBES);
  const Learned = typeof module !== "undefined" && module.exports ? tryLearned() : root.Learned;
  function tryLearned() { try { return require("./learned.js"); } catch { return null; } } // it's missing only while it's being made

  /** The words sung, in order, spelled the way the word table spells them. */
  const tokens = (lines) => (lines || []).flatMap((l) => (l.text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/’/g, "'").replace(/[^a-z'\s]/g, " ").split(/\s+/).map((w) => w.replace(/^'+|'+$/g, (q, at) => (at && w.endsWith("in'") ? q : ""))).filter(Boolean));
  const spelled = (w, has) => (has(w) ? w : w.endsWith("in'") && has(`${w.slice(0, -1)}g`) ? `${w.slice(0, -1)}g` : has(w.replace(/'/g, "")) ? w.replace(/'/g, "") : w.endsWith("'s") && has(w.slice(0, -2)) ? w.slice(0, -2) : null);

  const set = (text) => new Set(text.split(" ")), RUDE = set("bitch bitches fuck fucks fucking fuckin fucked motherfucker motherfuckers motherfuckin shit damn goddamn ass hoe hoes pussy dick");
  const NOT = set("not no never don't dont ain't can't won't didn't doesn't isn't wasn't couldn't without nothing nobody"), ME = set("i i'm me my"), YOU = set("you your you're u"), WE = set("we we're us our"), WILL = set("i'll we'll gonna will you'll"), WAS = set("was were used had did"), THEY = set("she her she's girl he his him");
  /** Everything but the words themselves, as a row of numbers: how it's sung, how it sounds, what it's filed under, what the lists above make of it. */
  function clues(lines, facts, title, genre) {
    const all = tokens(lines), n = all.length || 1, share = (of) => all.reduce((k, w) => k + of.has(w), 0) / n, how = Array(14).fill(0), sound = Array(24).fill(0);
    if (all.length >= 20) {
      const sung = lines.reduce((t, l) => t + Math.max(0, (l.end || l.start || 0) - (l.start || 0)), 0) || 60, ends = (re) => lines.filter((l) => re.test(l.text || "")).length / lines.length;
      how.splice(0, 14, Math.min(1, share(RUDE) * 20), share(NOT) * 8, share(ME) * 4, share(YOU) * 4, share(WE) * 8, share(WILL) * 10, share(WAS) * 10, new Set(all).size / n, Math.log(n / 200), n / Math.max(30, sung) / 3, ends(/\?/) * 2, ends(/!/), share(THEY) * 6, 0);
      // A few lines say little about how a song is written.
      const enough = Math.min(1, Math.max(0, (n - 40) / 80)); how.forEach((x, i) => { how[i] = x * enough; });
    }
    if (facts && [facts.energy, facts.valence].every(Number.isFinite)) {
      const or = (x, d) => (Number.isFinite(x) ? x : d), e = (facts.energy - 0.6) / 0.2, v = (facts.valence - 0.5) / 0.25, d = (or(facts.dance, 0.58) - 0.58) / 0.16, a = (or(facts.acoustic, 0.25) - 0.25) / 0.3, t = (Math.log2(or(facts.tempo, 119.4)) - 6.9) / 0.35, lo = (or(facts.loud, -7.5) + 7.5) / 3.5, sp = (or(facts.speech, 0.08) - 0.08) / 0.09, m = or(facts.mode, 0.65) - 0.65;
      sound.splice(0, 24, ...[1, e, v, d, a, t, lo, sp, Math.min(1, or(facts.played, 0) * 2), m, 0, e * e - 1, v * v - 1, d * d - 1, a * a - 1, e * v, e * a, v * d, e * d, v * a, d * t, v * m, e * sp, t * t - 1].map((x) => Math.min(4, Math.max(-4, x))));
    }
    const { score } = sung(lines, null, title);
    return [...how, ...sound, ...GENRES.map((g) => +(g === genre)), ...IDS.map((id) => Math.log1p(score[id])), 1];
  }

  let table = null;
  function weigh(lines) {
    if (!table) { table = new Map(); const { words, marks, from, step } = Learned, w = words.split(" "), wide = IDS.length + 1; w.forEach((x, i) => table.set(x, Array.from({ length: wide }, (_, k) => { const c = marks.charCodeAt(i * wide + k) - 35; return from[k] + (c > 56 ? c - 1 : c) * step[k]; }))); }
    const heard = new Map(), out = IDS.map(() => 0); let much = 0;
    for (const w of tokens(lines)) { const k = spelled(w, (x) => table.has(x)); if (k) heard.set(k, (heard.get(k) || 0) + 1); }
    for (const [w, times] of heard) { const row = table.get(w), k = 1 + Math.log(times); much += (k * row[IDS.length]) ** 2; for (let i = 0; i < out.length; i++) out[i] += k * row[i]; }
    return out.map((x) => x / Math.sqrt(much + 2));
  }

  /** -> how much of each vibe a song has, adding up to 1; or null if there's nothing to go on. */
  function mix(lines, facts, title, genre) {
    const said = tokens(lines);
    if ((said.length < 12 || new Set(said).size < 8) && !(facts && Number.isFinite(facts.valence) && Number.isFinite(facts.energy))) return null;
    const row = clues(lines || [], facts, title, genre), total = weigh(lines || []).map((x, i) => x + row.reduce((t, c, k) => t + c * Learned.rest[k][i], 0)), top = Math.max(...total), odds = total.map((x) => Math.exp(x - top)), all = odds.reduce((a, b) => a + b, 0);
    return Object.fromEntries(IDS.map((id, i) => [id, odds[i] / all]));
  }

  /** -> the vibe that fits best, how sure that is and the whole mix, or null when nothing stands out. `facts` are the measurements, if there are any, `title` the song's, and `genre` the show's name for what it's filed under. `lean` multiplies the odds of some vibes, for a singer you've corrected before. */
  function read(lines, facts, title, genre, lean) {
    let fit = mix(lines, facts, title, genre);
    if (!fit) return null;
    if (lean) { for (const id in fit) fit[id] *= lean[id] ?? 1; const all = Object.values(fit).reduce((a, b) => a + b, 0); for (const id in fit) fit[id] /= all; }
    let ranked = Object.entries(fit).sort((a, b) => b[1] - a[1]);
    // Moving a whole song outdoors is a big step, so that takes more than a close call.
    if (ranked[0][0] === "hopeful" && ranked[0][1] < 0.38) ranked = ranked.slice(1);
    return ranked[0][1] >= 0.24 ? { id: ranked[0][0], sure: ranked[0][1], fit } : null;
  }

  /** A singer's tags often fit several genres. Which one a song is and how it feels go together, so they're settled together: `scores` has what each genre has going for it. -> { genre, heard } */
  function settle(lines, facts, title, scores, lean) {
    const top = Math.max(0, ...Object.values(scores || {}));
    let best = null;
    for (const [genre, score] of Object.entries(scores || {})) {
      if (!(score > 0.25 * top)) continue; // a passing mention doesn't make it a candidate
      const heard = read(lines, facts, title, genre, lean), worth = score * (heard ? (0.3 + heard.sure) * ((PULL[heard.id] || {})[genre] ?? 1) : 0.55);
      if (!best || worth > best.worth) best = { genre, heard, worth };
    }
    return best;
  }

  const api = { settle, read, mix, clues, tokens, spelled, GENRES, list: Object.entries(VIBES).map(([id, v]) => ({ id, name: v.name })), nameOf: (id) => (VIBES[id] || {}).name, pull: (id, mood) => ((PULL[id] || {})[mood] ?? 1) };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Vibe = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
