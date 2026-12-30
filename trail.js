// Spells words the way they're sung: a held "run" becomes "ruuuun". The proper spelling stays in `text`;
// what to show goes in `sung`, and `run` says which of its letters are the extra ones.
(function (root) {
  "use strict";

  const VOWEL = "aeiouyàâäáãåèéêëìíîïòóôöõøùúûüœæ";
  const isVowel = (c) => VOWEL.includes(c.toLowerCase());
  const LATIN = /^([^\p{L}]*)([\p{Script=Latin}'’]+)([^\p{L}]*)$/u;
  const MOST = 6;

  // Enough to tell which language's silent letters to mind.
  const COMMON = {
    en: "the and you to my it me of in is that your with for on be don't i'm we all this what",
    fr: "le les des est et un une je tu il nous vous que qui dans pas mon moi ça c'est pour sur au",
    es: "el los las y es que de mi tu en un una con por no yo te se lo más quiero para como",
  };
  function tongue(lines) {
    const score = Object.entries(COMMON).map(([k, s]) => { const set = new Set(s.split(" ")); return [k, lines.reduce((n, l) => n + l.words.filter((w) => set.has(w.text.toLowerCase().replace(/[^\p{L}'’]/gu, "").replace("’", "'"))).length, 0)]; });
    const [best] = score.sort((a, b) => b[1] - a[1]);
    return best[1] ? best[0] : "en";
  }

  const syllables = (w) => (w.toLowerCase().match(new RegExp(`[${VOWEL}]+`, "g")) || [""]).length;

  // Which letter of a bare word a voice would hang on to, or -1.
  function hangsOn(word, lang) {
    const w = word.toLowerCase().replace(/’/g, "'"), n = w.length;
    if (n < 2 || /^i('|$)/.test(w)) return -1; // a row of capital I's reads as nothing at all
    if (/^(o+h|a+h|e+h|u+h|ye+a+h|na+h|wo+a*h)$/.test(w)) return n - 1;
    // Mmm, shh: no vowels, so the last letter it is.
    if (![...w].some(isVowel)) return /^(h?m+|s+h+|b?r+|z+)$/.test(w) ? n - 1 : -1;
    // "forever" trails off on its r, "heaven" on its n.
    if (lang === "en") {
      const soft = /^.*[aeiouy].*[^aeiou](er|en)(s|'s)?$/.exec(w);
      if (soft) return n - 1 - (soft[2] || "").length;
      if (/^(h|p)er$/.test(w)) return n - 1;
    }
    // Vowels at the end that are written but not sung.
    let end = n;
    if (lang !== "es") {
      const cut = lang === "fr" ? /^(.*[aeiouyàâéèêëîïôùûœ].*[^aeiouyàâéèêëîïôùûœ])es?$/.exec(w) : /^(.*[aeiouy].*[^aeiouy])(e|e'?s|e'?d|e're|e've)$/.exec(w);
      const heard = cut && lang === "en" && ((/ed$/.test(w) && /[td]$/.test(cut[1])) || (/es$/.test(w) && /(s|x|z|ch|sh|c|g)$/.test(cut[1])));
      if (cut && !heard) end = cut[1].length;
    }
    const tail = w.indexOf("'") > 1 ? Math.min(end, w.indexOf("'")) : end;
    let z = tail - 1;
    while (z >= 0 && !isVowel(w[z])) z--;
    if (z < 0) return -1;
    let a = z;
    while (a > 0 && isVowel(w[a - 1])) a--;
    if (w[a] === "y" && a < z && (a === 0 || !isVowel(w[a - 1]))) a++; // "yes" starts with a consonant
    if (w[a] === "u" && a < z && a > 0 && /[qg]/.test(w[a - 1]) && w[z] !== "y") a++;
    if (w[a] === "i" && a < z && /[aou]/.test(w[a + 1])) a++; // celebration
    if (lang === "fr" && w[z] === "e" && a < z && z === n - 1) z--; // vie, rue
    const pair = w.slice(a, z + 1);
    if (pair.length === 1 || /^(.)\1+$/.test(pair)) return z;
    if (/y$/.test(pair)) return z; // day, days, guy, hey
    if (lang === "en" && /^(heart|hearts|great|break|breaks|yea)$/.test(w)) return a + 1;
    if (lang === "en" && (/^your/.test(w) || (z === tail - 1 && !/e$/.test(pair)))) return z; // you
    return lang === "en" ? a : z;
  }

  /** `text` with `extra` more of the letter it hangs on. -> { sung, run: [first extra letter, how many] }, or null. */
  function stretch(text, extra, lang = "en") {
    const m = LATIN.exec(text.normalize("NFC"));
    if (!m || extra < 1) return null;
    const [, before, word, after] = m;
    if (/([\p{L}])\1\1/iu.test(word)) return null; // somebody already did
    const i = hangsOn(word, lang);
    if (i < 0) return null;
    const loud = word.length > 1 && word === word.toUpperCase(), bare = word[i].normalize("NFD")[0], c = loud ? bare : bare.toLowerCase(); // más, máaaas
    return { sung: before + word.slice(0, i + 1) + c.repeat(extra) + word.slice(i + 1) + after, run: [before.length + i + 1, extra] };
  }

  // Words nobody leans on unless they really mean it.
  const LITTLE = new Set("the a an in on of and at it is as to for or if but that that's this from with there's le la les un une de des du en et au aux se ce je tu el los las y o que lo".split(" "));

  /** How many more letters a note this long is worth. One is only a typo, so it's two or none. */
  function worth(text, held) {
    const bare = text.toLowerCase().replace(/’/g, "'").replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
    const n = Math.floor((held - 0.28 - 0.18 * syllables(text) - (LITTLE.has(bare) ? 0.8 : 0)) / 0.2);
    return n < 2 ? 0 : Math.min(MOST, Math.max(3, 15 - bare.length), n);
  }

  /** The letters that trail in a word somebody spelled out themselves. */
  function runIn(text) {
    let best = null;
    for (const m of text.matchAll(/(\p{L})\1{2,}/giu)) best = [m.index + 1, m[0].length - 1];
    return best;
  }

  const CRY = /^[^\p{L}]*(o+h*|a+h+|ye+a+h*|hey+|na+|la+|wo+a*h|ay+|oh+)[^\p{L}]*$/iu;
  // Repeats of a line share their spelling, so a chorus only has to be put right once.
  const keyOf = (line, i) => `${line.text}\n${i}`;

  /** Lines as they're sung. `edits` is what the listener wrote, by `keyOf`; `auto` whether to stretch the rest. */
  function sing(lines, { auto = true, edits = {} } = {}) {
    const lang = tongue(lines);
    return lines.map((l, k) => {
      const next = lines[k + 1], own = l.words.map((w, i) => edits[keyOf(l, i)]);
      const wants = l.words.map((w, i) => {
        if (!auto || own[i] != null) return 0;
        // Guessed times say nothing about how long a word is held, bar an "oh" with nothing after it.
        if (l.guess || w.loose) return i === l.words.length - 1 && CRY.test(w.text) && next && next.start - w.start > 1.6 ? 3 : 0;
        return worth(w.text, w.end - w.start);
      });
      // One in a short line and two in a long one, or none of them stands out.
      const chosen = new Set(wants.map((n, i) => [n, i]).filter(([n]) => n).sort((a, b) => b[0] - a[0] || b[1] - a[1]).slice(0, l.words.length > 5 ? 2 : 1).map(([, i]) => i));
      if (!chosen.size && own.every((x) => x == null)) return l;
      return { ...l, words: l.words.map((w, i) => {
        if (own[i] != null) { const run = runIn(own[i]); return own[i] === w.text ? w : { ...w, sung: own[i], yours: true, ...(run && { run }) }; }
        const s = chosen.has(i) && stretch(w.text, wants[i], lang);
        return s ? { ...w, ...s } : w;
      }) };
    });
  }

  /** One more or one fewer of the letter `text` hangs on, for the buttons. `said` is the proper spelling. */
  function nudge(text, said, by, lang) {
    const run = runIn(text) || (() => { const m = /(\p{L})\1/iu.exec(text); return m && text.length > said.length ? [m.index + 1, 1] : null; })();
    if (run) {
      const [at, n] = run;
      if (by < 0) { const less = text.slice(0, at) + text.slice(at + (n <= 2 && text.length - n <= said.length ? n : 1)); return less.length <= said.length ? said : less; }
      return n >= 14 ? text : text.slice(0, at) + text[at] + text.slice(at);
    }
    if (by < 0) return text.length > said.length ? said : text;
    const s = stretch(text, 2, lang);
    return s ? s.sung : text;
  }

  const api = { sing, stretch, worth, nudge, keyOf, tongue, runIn };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Trail = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
