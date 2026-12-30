// Hears which words rhyme from how they're spelled. English spelling being what it is, this is part rules, part list of offenders.
(function (root) {
  "use strict";

  // Spelled one way, sung another. Each is written the way it sounds, with the sounds below.
  const ODD = {};
  const add = (sound, words) => words.split(" ").forEach((w) => (ODD[w] = sound));
  add("oo", "you to do who through two too shoe into u ya'll");
  add("oo", "true blue due clue glue"); add("oos", "lose whose"); add("oov", "move prove groove"); add("oom", "tomb womb whom");
  add("uv", "love of above dove glove shove"); add("un", "one done none won son ton run front"); add("um", "come some from"); add("uf", "tough rough enough"); add("ut", "what but"); add("uk", "fuck"); add("us", "was does cause because"); add("ug", "drug");
  add("ed", "said dead head bread instead read thread spread red"); add("en", "again been men then"); add("es", "says"); add("et", "sweat threat debt"); add("ev", "ever never"); add("el", "well"); add("eth", "death breath");
  add("ay", "they weigh gray grey ok okay hey"); add("ayk", "break steak"); add("ayt", "great weight eight straight"); add("ayn", "rain pain chain brain"); add("ays", "phase");
  add("ai", "i eye my by why buy die lie tie high bye guy"); add("ait", "height"); add("aim", "i'm"); add("aiv", "i've"); add("ail", "i'll"); add("ais", "eyes lies dies"); add("ain", "mine sign design"); add("aid", "died lied tried cried");
  add("oh", "go no so know show though toe owe yo low slow flow grow throw blow below pillow window bro"); add("ohl", "soul roll control told hold gold"); add("ohn", "own grown known shown thrown"); add("ohld", "told hold gold cold old sold rolled"); add("ohst", "most ghost post host"); add("ohm", "home"); add("ohs", "those close chose goes knows shows"); add("ohp", "soap");
  add("au", "now how cow wow bow plow allow"); add("aun", "down town crown brown clown"); add("aud", "crowd loud proud cloud"); add("aut", "doubt drought"); add("aur", "hour power shower tower flower our");
  add("aw", "saw law raw draw jaw"); add("awn", "gone on dawn"); add("awt", "bought thought caught taught fought brought"); add("awk", "talk walk"); add("awf", "off cough"); add("awl", "all call fall ball wall small y'all"); add("awr", "war door more floor four for your or before store score pour"); add("awrs", "doors wars"); add("ath", "path math bath"); add("alf", "laugh half");
  add("er", "her were sir stir fur prefer"); add("erd", "heard word bird third"); add("erl", "world girl"); add("ert", "hurt dirt shirt heart"); add("erk", "work"); add("ers", "worse curse verse"); add("ern", "learn turn burn earn");
  add("art", "heart start art apart part smart"); add("ar", "are car far star bar"); add("av", "have"); add("iv", "give live"); add("it", "it shit"); add("is", "is his"); add("in", "in women");
  add("ee", "me be he she we the key sea tea people"); add("ees", "these please"); add("eev", "believe leave achieve"); add("eeth", "teeth"); add("eir", "there where their hair care bear wear air swear prayer chair"); add("eer", "here hear fear year near tear beer clear"); add("ood", "good would could should hood wood stood"); add("ook", "book look took cook"); add("ool", "pull full"); add("oot", "put foot"); add("ood2", "food mood dude"); add("oot2", "suit fruit");
  add("un-ee", "money honey funny sunny"); add("ay-ee", "maybe baby"); add("er-ee", "worry hurry sorry story glory"); add("uth-er", "mother brother another other"); add("ev-er", "ever never forever whatever clever together"); add("it-ee", "city pretty gritty"); add("ay-er", "player layer prayer mayor"); add("ai-er", "liar choir"); add("ohsh-n", "ocean"); add("ohn-lee", "only"); add("ohl-in", "bowling"); add("el", "hotel motel hell"); add("ar", "guitar"); add("ee-er", "deeper keeper");

  const V = "aeiouy", isV = (c) => c !== undefined && V.includes(c);
  // Voiced or not, singers hardly bother.
  const soft = (c) => c.replace(/ph|gh/g, "f").replace(/dge|dg|j/g, "g").replace(/tch|ch/g, "C").replace(/sh/g, "S").replace(/th/g, "T").replace(/ck|c|q/g, "k").replace(/x/g, "ks").replace(/ng?/g, "n").replace(/(.)\1+/g, "$1").replace(/z/g, "s").replace(/m/g, "n").replace(/d/g, "t").replace(/g/g, "k").replace(/b/g, "p").replace(/v/g, "f");

  // The vowels as they sound, from a run of letters and what stands round it.
  function vowel(run, coda, magic, first) {
    const r = coda[0] === "r";
    if (r) return { a: magic ? "eir" : "ar", ai: "eir", ea: "eer", ee: "eer", ie: "eer", o: "awr", oo: "awr", oa: "awr", ou: "awr", i: magic ? "air" : "er", e: magic ? "eer" : "er", u: magic ? "oor" : "er", y: "air" }[run] || "er";
    if (magic) return { a: "ay", i: "ai", y: "ai", o: "oh", u: "oo", e: "ee" }[run] || vowel(run, coda, false);
    if (!coda) return { a: "ah", e: "ee", i: "ai", o: "oh", u: "oo", y: first ? "ai" : "ee", ay: "ay", ey: "ee", uy: "ai", oy: "oi", oe: "oh", ie: "ee", ue: "oo", ee: "ee", ea: "ee", oo: "oo", ia: "ah", io: "oh", eau: "oh" }[run] || run;
    if (/^(ll|lk|l$)/.test(coda) && run === "a") return "aw";
    if (/^(gh)/.test(coda) && run === "i") return "ai";
    if (/^(nd|ld)$/.test(coda) && run === "i" && coda === "nd") return "ai";
    if (/^(ld|ll|st)$/.test(coda) && run === "o") return "oh";
    return { a: "a", e: "e", i: "i", o: "o", u: "u", y: "i", ea: "ee", ee: "ee", ei: "ee", ie: "ee", ai: "ay", ay: "ay", oa: "oh", oe: "oh", oo: "oo", ou: "au", oi: "oi", oy: "oi", au: "aw", ue: "oo", ui: "oo", eu: "oo" }[run] || run.slice(-1);
  }

  // Spanish, Italian and Portuguese say what they write, stressed near the end unless marked.
  function latin(word) {
    const w = word.toLowerCase().replace(/[^\p{L}]/gu, "").replace(/qu(?=[eiéí])/g, "k").replace(/v/g, "b"), at = [...w.matchAll(/[aeiouáéíóúàèìòùâêôãõ]+/g)]; if (!at.length) return "";
    const marked = w.search(/[áéíóúàèìòùâêô]/), bare = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (marked >= 0) return bare(w.slice(marked));
    const open = /([aeiou]|[aeiou][ns])$/.test(w) && at.length > 1 ? at[at.length - 2] : at[at.length - 1], run = open[0]; let from = open.index;
    if (run.length > 1 && /^[iu][aeo]/.test(run)) from++; // "tiempo" rhymes from the e
    return w.length > 1 ? bare(w.slice(from)) : "";
  }
  // French: only the last syllable counts, and half of what's written isn't said.
  function french(word) {
    let w = word.toLowerCase().replace(/^.*['’](?=\p{L})/u, "").replace(/[^\p{L}]/gu, "").replace(/œ/g, "oe"); if (!w) return "";
    if (/^(les|des|mes|tes|ses|et|es|est|ai)$/.test(w)) return "é";
    if (/(er|ez|é|és|ée|ées|et|ets|ai|ais|ait|aient|aît|ès)$/.test(w) && !/^(mer|fer|hier|hiver|cher|fier|ver|enfer|amer)$/.test(w)) return "é";
    const mute = /e(s|nt)?$/.test(w) && w.length > 3; w = w.replace(/(e|es|ent)$/, (x) => (w.length - x.length > 1 && (x !== "ent" || /[aeiouy]ent$|[^aeiou]{2}ent$/.test(w) === false) && mute ? "" : x));
    if (!mute) w = w.replace(/[sxtdpzg]+$/, "");
    const m = w.match(/([aeiouyàâäéèêëîïôöùûü]+)([^aeiouyàâäéèêëîïôöùûü]*)$/); if (!m) return "";
    let [, v, c] = m; c = c.replace(/(.)\1+/g, "$1").replace(/qu?|k/g, "c"); const nasal = /^[nm]/.test(c) && !mute;
    v = nasal ? (/(ai|ei|i|u|y|ie)$/.test(v) ? "in" : /o/.test(v) ? (/oi$/.test(v) ? "oin" : "on") : "an") : /eau|au|[oô]$/.test(v) ? "o" : /o[uùû]/.test(v) ? "ou" : /oi/.test(v) ? "oi" : /eu|oe/.test(v) ? "eu" : /[èêë]|ai|ei/.test(v) || (/e$/.test(v) && c) ? "è" : /y|i|î|ï$/.test(v) ? "i" : v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").slice(-1);
    return v + (nasal ? "" : c);
  }

  /** What a word ends on, as it sounds: from its last stressed vowel. "" if there's nothing to hear. */
  function ending(word, lang = "en") {
    if (lang === "fr") return french(word);
    if (lang !== "en") return latin(word);
    let w = word.toLowerCase().replace(/[’`]/g, "'").replace(/[^\p{L}']/gu, "").replace(/^'+/, "");
    if (!w || /[^a-z']/.test(w)) w = w.normalize("NFD").replace(/[^a-z']/g, "");
    const known = (x) => { const k = ODD[x]; return k && Object.hasOwn(ODD, x) ? split(k) : null; };
    if (known(w)) return known(w);
    w = w.replace(/in'$/, "ing").replace(/n't$/, "nt").replace(/'(s|d|ll|re|ve|m)$/, (_, x) => (x === "s" ? "s" : x)).replace(/'/g, "");
    if (known(w)) return known(w);
    if (w.length < 2) return "";
    // A plural rhymes with a plural, and with little else.
    const many = /[^su]s$/.test(w) && !/(is|us|ss|ous)$/.test(w), stem = many ? w.slice(0, -1) : w;
    if (many && known(stem)) return `${known(stem)}s`;
    if (w.length > 4 && /ed$/.test(w) && !/[td]ed$/.test(w)) { const base = w.slice(0, -2), e = ending(/^[^aeiouy]*[aeiouy][^aeiouywx]$/.test(base) ? `${base}e` : base.replace(/(.)\1$/, "$1")), long = known(w.slice(0, -1)); return `${long || e}t`; }
    if (/[aeiouy].*[^l]ly$/.test(w) && w.length > 4) { const base = ending(w.slice(0, -2)); if (base) return `${base}-lee`; }
    if (/[ts]ion$/.test(w)) { const base = last(w.slice(0, -3), !/([^aeiouy])\1$|[^aeiouy]{2}$|i[ts]$/.test(w.slice(0, -3))); if (base) return `${base.replace(/[ts]$/, "S")}-n`; }
    // An ending nobody stresses only rhymes along with the syllable before it.
    const weak = w.match(/^(.*[aeiouy].*?)(ing|in|er|or|ar|el|ers|a|y|ie|ies|le|en|on|ow|ion|ed|es)$/);
    if (weak && weak[1].length > 1 && !(weak[2] === "in" && (w.length < 5 || isV(weak[1].at(-1)) && !/[^aeiou]y$/.test(weak[1]))) && !(/^(ar|el)$/.test(weak[2]) && (w.length < 5 || isV(weak[1].at(-1)))) && !(weak[2] === "le" && isV(weak[1].at(-1))) && !(weak[2] === "a" && isV(weak[1].at(-1))) && !(weak[2] === "ow" && w.length < 5) && !(weak[2] === "y" && isV(weak[1].at(-1)))
      && !(weak[2] === "on" && /[^aeiou]i$/.test(weak[1]) === false && w.length < 5) && !(weak[2] === "es" && !/(s|x|z|ch|sh|c|g)$/.test(weak[1])) && !(weak[2] === "ed" && !/[td]$/.test(weak[1]))) {
      const first = weak[1], tail = { ing: "in", in: "in", er: "er", or: "er", ar: "er", el: "l", ers: "ers", a: "er", y: "ee", ie: "ee", ies: "ees", le: "l", en: "n", on: "n", ion: "n", ow: "oh", ed: "et", es: "es" }[weak[2]];
      // "hoping" is hope, "hopping" is hop.
      const twin = /([^aeiouy])\1$/.test(first) || /(ck|x|ng|[^aeiouy]{2})$/.test(first), base = known(first) || known(`${first}e`) || last(twin ? first.replace(/([^aeiouy])\1$/, "$1") : first, weak[2] !== "el" && !twin && /[^aeiouy]$/.test(first) && !/[aeiouy]{2}[^aeiouy]$/.test(first));
      if (base) return `${base}-${tail}`;
    }
    return last(w, false);
  }
  const split = (k) => { const [a, b] = k.split("-"); const m = a.match(/^(ay|ai|au|aw|ar|ah|er|ee|eir|eer|oh|oi|oo|awr|a|e|i|o|u)(.*)$/); const v = /^(awr|eir|eer)/.exec(a) ? a.slice(0, 3) : m ? m[1] : a; return `${v}${soft(a.slice(v.length))}${b ? `-${b}` : ""}`; };
  function last(w, magic) {
    let e = false, x = w;
    if (/[aeiouy][^aeiouy]{1,2}e$/.test(x) && x.length > 2 && !/[aeiouy][aeiouy][^aeiouy]e$/.test(x)) { e = !/([^aeiouy]{2})e$/.test(x) || /(th|st|ng)e$/.test(x); x = x.slice(0, -1); } else if (/[^aeiouy]e$/.test(x)) x = x.slice(0, -1);
    const m = x.match(/([aeiouy]+)([^aeiouy]*)$/); if (!m) return "";
    let [, run, coda] = m; if (coda[0] === "w") { const v = { a: "aw", e: "oo", o: coda.length > 1 ? "au" : "oh", ie: "oo" }[run.slice(-1)] || "oh"; return v + soft(coda.slice(1)); }
    if (run.length > 1 && run[0] === "y") run = run.slice(1); if (run.length > 1 && run[0] === "u" && /q$/.test(x.slice(0, m.index))) run = run.slice(1);
    if (/^ght/.test(coda) && run !== "i") return (run === "ei" || run === "ai" ? "ay" : "aw") + "t";
    const first = !/[aeiouy]/.test(x.slice(0, m.index)), v = vowel(run, coda, magic || e, first);
    if (v === "air") return "ai-er";
    return v + soft(coda.replace(/^gh/, "").replace(/^r/, /r$/.test(v) ? "" : "r").replace(/^l+k$/, "k"));
  }

  const plain = (w) => w.toLowerCase().replace(/[^\p{L}]/gu, "");
  /**
   * Which words rhyme with which. `lines`: lists of words ({ text }), in order.
   * -> a number for each word that rhymes, the same for all in its family, or -1: [[-1, 0, -1, 0], ...]
   */
  function families(lines, isSmall = () => false, lang = "en") {
    const all = lines.flatMap((ws, l) => ws.map((w, i) => { const end = i === ws.length - 1, said = plain(w.text); return { l, i, end, said, key: said && (end || (!isSmall(w.text) && said.length > 2)) ? ending(w.text, lang) : "" }; }));
    const out = lines.map((ws) => ws.map(() => -1)), by = new Map(); let n = 0;
    for (const w of all) if (w.key) { if (!by.has(w.key)) by.set(w.key, []); by.get(w.key).push(w); }
    for (const list of by.values()) {
      // One word said twice is a repeat. It takes two different ones, near enough to be heard together.
      let run = []; const close = () => { if (new Set(run.map((w) => w.said)).size > 1 && run.some((w) => w.end || run.length > 2)) { for (const w of run) out[w.l][w.i] = n; n++; } run = []; };
      for (const w of list) { if (run.length && w.l - run[run.length - 1].l > 2) close(); run.push(w); } close();
    }
    return out;
  }

  const api = { ending, families, rhymes: (a, b, lang) => { const x = ending(a, lang); return Boolean(x) && x === ending(b, lang); } };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Rhyme = api;
})(typeof window !== "undefined" ? window : globalThis);
