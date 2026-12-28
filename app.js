"use strict";

const $ = (id) => document.getElementById(id);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const store = {
  get(k) { try { return localStorage.getItem(`biglyrics.${k}`); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(`biglyrics.${k}`) : localStorage.setItem(`biglyrics.${k}`, v); } catch {} },
};

/* ---------- What's playing, and where in it we are ---------- */

const clock = {
  pos: 0, at: 0, playing: false, length: 0, loop: false,
  now() {
    const t = this.pos + (this.playing ? (performance.now() - this.at) / 1000 : 0);
    return this.loop ? t % this.length : clamp(t, 0, this.length || Infinity);
  },
  // Spotify's reports jitter by network delay, so small disagreements are eased out, not jumped to.
  sync(pos, at, playing, length, fresh) {
    const now = performance.now();
    const reported = pos + (playing ? (now - at) / 1000 : 0);
    const drift = reported - this.now();
    const steady = !fresh && playing && this.playing && Math.abs(drift) < 0.7;
    this.pos = steady ? this.now() + drift * 0.3 : reported;
    Object.assign(this, { at: now, playing, length, loop: false });
  },
};

let song = null; // { key, title, artists, album, duration, url, cover, lines, colors }
let offset = Number(store.get("offset")) || 0;

/* ---------- Typesetting ---------- */

const REST = 84, NARROW = 50, WIDE = 150; // the font's width axis, in %
const GAP = 0.2; // em between words
const LEAD = 1.06; // row height in em
const DROP = 0.12; // extra em under the last row, for letters that hang low
const stage = $("stage");
const ruler = document.createElement("div");
ruler.className = "measure";
document.body.append(ruler);

// Width of each word, per px of font size, at three stops on the width axis.
function measure(words) {
  const stops = [NARROW, REST, WIDE];
  const spans = words.map((w) => stops.map((s) => {
    const el = document.createElement("span");
    el.textContent = w.text;
    el.style.fontStretch = `${s}%`;
    return el;
  }));
  ruler.replaceChildren(...spans.flat());
  const sizes = spans.map((set) => set.map((el) => el.getBoundingClientRect().width / 100));
  ruler.replaceChildren();
  return sizes;
}

const widthAt = ([n, r, w], x) => (x < REST ? n + ((r - n) * (x - NARROW)) / (REST - NARROW) : r + ((w - r) * (x - REST)) / (WIDE - REST));

// Break words into `count` rows, as evenly as possible.
function breakRows(widths, count) {
  const n = widths.length;
  const sums = [0];
  widths.forEach((w, i) => sums.push(sums[i] + w));
  const cost = Array.from({ length: count + 1 }, () => Array(n + 1).fill(Infinity));
  const cut = cost.map((r) => r.slice());
  cost[0][0] = 0;
  for (let k = 1; k <= count; k++) for (let j = k; j <= n; j++) for (let i = k - 1; i < j; i++) {
    const c = cost[k - 1][i] + (sums[j] - sums[i]) ** 2;
    if (c < cost[k][j]) { cost[k][j] = c; cut[k][j] = i; }
  }
  const rows = [];
  for (let k = count, j = n; k > 0; k--) { rows.unshift([cut[k][j], j]); j = cut[k][j]; }
  return rows;
}

// Choose the row breaks and sizes that fill the most of the stage.
function typeset(words, W, H) {
  const sizes = measure(words);
  const gaps = words.map((w) => (w.space ? GAP : 0));
  const widths = sizes.map((s, i) => s[1] + gaps[i]);
  let best = null;
  for (let count = 1; count <= Math.min(words.length, 7); count++) {
    const rows = breakRows(widths, count).map(([a, b]) => {
      const trail = gaps[b - 1];
      // A word alone on its row has nobody to push against, so leave it room to stretch.
      const natural = b - a === 1 ? sizes[a][2] : widths.slice(a, b).reduce((x, y) => x + y, 0) - trail;
      return { a, b, natural, size: Math.min(W / Math.max(natural, 0.1), H * 0.5) };
    });
    // Rows may differ in size, but not so much that one becomes a footnote.
    const smallest = Math.min(...rows.map((r) => r.size));
    for (const r of rows) r.size = Math.min(r.size, smallest * 2.4);
    const height = rows.reduce((h, r) => h + r.size * LEAD, 0) + rows[rows.length - 1].size * DROP;
    const scale = Math.min(1, H / height);
    let area = 0;
    for (const r of rows) { r.size *= scale; area += r.size * r.size * r.natural; }
    if (!best || area > best.area) best = { rows, area };
  }
  return { rows: best.rows, sizes, gaps };
}

let poster = null; // what's on stage: { key, el, rows, sizes, gaps, words, spans }

function show(key, words, entrance) {
  if (poster && poster.key === key) return;
  if (poster) poster.el.remove();
  const W = stage.clientWidth, H = stage.clientHeight;
  const set = typeset(words, W, H);
  const el = document.createElement("p");
  el.className = `poster${entrance ? " entering" : ""}`;
  const text = words.map((w) => w.text + (w.space ? " " : "")).join("").trim();
  el.dir = /[\u0590-\u08ff\ufb1d-\ufefc]/.test(text) ? "rtl" : "ltr";
  el.setAttribute("aria-label", text);
  el.setAttribute("role", "img");
  const spans = [];
  set.rows.forEach((row, i) => {
    const r = document.createElement("span");
    r.className = "row";
    r.style.cssText = `font-size:${row.size}px;height:${row.size * LEAD}px;--i:${i}`;
    for (let k = row.a; k < row.b; k++) {
      const s = document.createElement("span");
      s.className = "word";
      s.textContent = words[k].text;
      if (k < row.b - 1) s.style.marginInlineEnd = `${set.gaps[k]}em`;
      spans.push(s);
      r.append(s);
    }
    row.el = r;
    row.limit = W / row.size;
    el.append(r);
  });
  stage.append(el);
  poster = { key, el, words, spans, ...set };
}

// Longer notes stretch further. Eases out as it's held, springs back once it's over.
function swell(word, t) {
  if (calm.matches || t < word.start) return 0;
  const held = word.end - word.start;
  const reach = 0.2 + 0.8 * clamp((held - 0.2) / 1.1, 0, 1);
  const out = (x) => 1 - (1 - clamp(x, 0, 1)) ** 3;
  const grown = (at) => out((at - word.start) / Math.max(0.15, held * 0.85));
  return reach * (t <= word.end ? grown(t) : grown(word.end) * (1 - out((t - word.end) / 0.4)));
}

// Fill the words up to time t, and let the sung one shove its neighbours aside.
function paint(t, rise) {
  const { words, spans, rows, sizes, gaps } = poster;
  for (const row of rows) {
    const g = [];
    for (let i = row.a; i < row.b; i++) {
      const w = words[i];
      const p = clamp((t - w.start) / Math.max(0.05, w.end - w.start), 0, 1).toFixed(3);
      if (spans[i].p !== p) spans[i].style.setProperty("--p", (spans[i].p = p));
      g.push(swell(w, t));
    }
    const axis = (k, squeeze, push) => REST + g[k] * push * (WIDE - REST) - squeeze * (1 - g[k]) * (REST - NARROW);
    const total = (squeeze, push) => g.reduce((sum, _, k) =>
      sum + widthAt(sizes[row.a + k], clamp(axis(k, squeeze, push), NARROW, WIDE)) + (k < g.length - 1 ? gaps[row.a + k] : 0), 0);
    const limit = row.limit + 0.001;
    let squeeze = 0, push = 1;
    if (g.some(Boolean) && total(0, 1) > limit) {
      const solve = (fits) => { let lo = 0, hi = 1; for (let n = 0; n < 12; n++) { const m = (lo + hi) / 2; fits(m) ? (lo = m) : (hi = m); } return lo; };
      if (total(1, 1) > limit) { squeeze = 1; push = solve((m) => total(1, m) <= limit); }
      else squeeze = 1 - solve((m) => total(1 - m, 1) <= limit);
    }
    for (let k = 0; k < g.length; k++) {
      const x = `${clamp(axis(k, squeeze, push), NARROW, WIDE).toFixed(1)}%`;
      const s = spans[row.a + k];
      if (s.x !== x) s.style.fontStretch = s.x = x;
    }
    const lift = rise === 1 ? "" : `scaleY(${rise.toFixed(4)})`;
    if (row.lift !== lift) row.el.style.transform = row.lift = lift;
  }
}

const still = (text) => L.splitWords(text).map((w) => ({ ...w, start: -1e9, end: -1e9 + 1 }));
const L = window.Lyrics;

function frame() {
  requestAnimationFrame(frame);
  if (!song) {
    show("idle", still("Play something on Spotify"), true);
    paint(0, 1);
    return;
  }
  const real = clock.now();
  const t = real + offset;
  $("progress").firstElementChild.style.transform = `scaleX(${clock.length ? real / clock.length : 0})`;

  const cue = song.lines && song.lines.length ? L.cueAt(song.lines, t) : { mode: "over" };
  const rising = cue.mode === "rise";
  const next = rising && song.lines[cue.index];
  if (cue.mode === "over" || (rising && cue.index === 0 && t < 4 && next.start > 7)) {
    show(`${song.key}/title`, still(song.title), true);
    paint(0, 1);
    return;
  }
  // During a break the next line lies flat, then stands up as its moment nears.
  let height = 1;
  if (rising) {
    const left = next.start - t, whole = cue.amount < 1 ? left / (1 - cue.amount) : 1;
    height = calm.matches ? 1 : 0.02 + 0.98 * clamp((whole - left) / Math.max(0.1, whole - 0.9), 0, 1) ** 2.4;
  }
  show(`${song.key}/${cue.index}`, song.lines[cue.index].words, !rising);
  paint(t, height);
}

let resizing;
new ResizeObserver(() => {
  clearTimeout(resizing);
  resizing = setTimeout(() => { if (poster) { poster.el.remove(); poster = null; } }, 60);
}).observe(stage);

/* ---------- Colour, taken from the album cover ---------- */

function oklch(r, g, b) {
  const f = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  r = f(r); g = f(g); b = f(b);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}

function paletteFrom(img) {
  const c = document.createElement("canvas");
  c.width = c.height = 40;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, 40, 40);
  const { data } = ctx.getImageData(0, 0, 40, 40);
  const bins = Array.from({ length: 24 }, (_, i) => ({ i, weight: 0, L: 0, C: 0, x: 0, y: 0 }));
  let light = 0;
  for (let p = 0; p < data.length; p += 4) {
    const [l, ch, h] = oklch(data[p], data[p + 1], data[p + 2]);
    light += l / 1600;
    if (ch < 0.04) continue;
    const b = bins[Math.floor(h / 15) % 24];
    b.weight += ch; b.L += l * ch; b.C += ch * ch;
    b.x += Math.cos((h * Math.PI) / 180) * ch; b.y += Math.sin((h * Math.PI) / 180) * ch;
  }
  const hue = (b) => ((Math.atan2(b.y, b.x) * 180) / Math.PI + 360) % 360;
  const ranked = bins.slice().sort((a, b) => b.weight - a.weight);
  const top = ranked[0];
  const vivid = top.weight > 6;
  const apart = (a, b) => { const d = Math.abs(a - b); return Math.min(d, 24 - d); };
  const second = vivid ? ranked.find((b) => b.weight > top.weight * 0.12 && apart(b.i, top.i) >= 4) || top : null;
  const L0 = vivid ? top.L / top.weight : light;
  const C0 = vivid ? clamp((top.C / top.weight) * 1.15, 0.07, 0.19) : 0;
  const h = vivid ? hue(top) : 0, h2 = vivid ? hue(second) : 0, tint = vivid ? 1 : 0;
  const bright = L0 > 0.58;
  return {
    ground: `oklch(${bright ? clamp(L0, 0.76, 0.9) : clamp(L0, 0.28, 0.42)} ${C0} ${h})`,
    ink: bright ? `oklch(0.24 ${0.09 * tint} ${h2})` : `oklch(0.95 ${0.06 * tint} ${h2})`,
  };
}

function wear(colors) {
  const root = document.documentElement.style;
  root.setProperty("--ground", colors.ground);
  root.setProperty("--ink", colors.ink);
}

function loadCover(s) {
  $("cover").hidden = true;
  if (!s.cover) return;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    if (song !== s) return;
    $("cover").src = s.cover;
    $("cover").hidden = false;
    try { wear(paletteFrom(img)); } catch {}
  };
  img.src = s.cover;
}

/* ---------- The strip ---------- */

const say = (text) => { if ($("status").textContent !== text) $("status").textContent = text; };

function setSong(s) {
  song = s;
  $("title").textContent = s ? s.title : "";
  $("artist").textContent = s ? s.artists.join(", ") : "";
  if (s && s.url) $("title").href = s.url; else $("title").removeAttribute("href");
  document.title = s && !s.demo ? `${s.title} by ${s.artists[0] || "unknown"}` : "Big lyrics";
  if (s) loadCover(s); else { $("cover").hidden = true; $("progress").firstElementChild.style.transform = "scaleX(0)"; }
}

function setOffset(v) {
  offset = Math.round(clamp(v, -5, 5) * 10) / 10;
  store.set("offset", offset);
  $("offset").textContent = offset ? `${offset > 0 ? "+" : "\u2212"}${Math.abs(offset).toFixed(1)} s` : "In sync";
}

/* ---------- Lyrics, from LRCLIB ---------- */

const LRCLIB = "https://lrclib.net/api";
const shelf = new Map();

async function lrclib(path, params) {
  const res = await fetch(`${LRCLIB}/${path}?${new URLSearchParams(params)}`);
  if (res.status === 404 || res.status === 400) return null;
  if (!res.ok) throw new Error(`LRCLIB ${res.status}`);
  return res.json();
}

function linesFrom(record, duration) {
  if (record.hasWordSync && record.lyricsfile) {
    try {
      const lines = L.buildTimeline(L.parseLyricsfile(jsyaml.load(record.lyricsfile)), duration);
      if (lines.length) return lines;
    } catch {}
  }
  return L.buildTimeline(L.parseLrc(record.syncedLyrics), duration);
}

async function findLyrics(track) {
  const artist_name = track.artists[0] || "";
  const exact = await lrclib("get", {
    track_name: track.title, artist_name, album_name: track.album, duration: Math.round(track.duration),
  });
  let best = exact;
  if (!exact || !exact.hasWordSync) {
    // Look for a better-timed version, or the same song filed under a plainer title.
    const found = await lrclib("search", { track_name: L.cleanTitle(track.title), artist_name }).catch((e) => {
      if (!exact) throw e;
      return null;
    });
    const other = L.pickBest(found || [], track);
    if (other && (!exact || other.hasWordSync || (!exact.syncedLyrics && other.syncedLyrics))) best = other;
  }
  if (!best) return { lines: [], note: "No lyrics found for this one" };
  if (best.instrumental) return { lines: [], note: "Instrumental" };
  const lines = linesFrom(best, track.duration);
  return { lines, note: lines.length ? "" : "Lyrics exist, but nobody has timed them yet" };
}

async function fetchLyrics(s, tries = 0) {
  say("Finding lyrics");
  try {
    if (!shelf.has(s.key)) shelf.set(s.key, await findLyrics(s));
    if (song !== s) return;
    const { lines, note } = shelf.get(s.key);
    s.lines = lines;
    say(note);
  } catch {
    if (song !== s) return;
    say("Can't reach the lyrics library. Trying again.");
    setTimeout(() => { if (song === s) fetchLyrics(s, tries + 1); }, Math.min(60, 3 * 2 ** tries) * 1000);
  }
}

/* ---------- Spotify ---------- */

const ACCOUNTS = "https://accounts.spotify.com";
const redirectUri = () => location.origin + location.pathname.replace(/index\.html$/, "");
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const randomText = () => b64url(crypto.getRandomValues(new Uint8Array(48)));

async function login(clientId) {
  const verifier = randomText(), state = randomText();
  store.set("client", clientId);
  store.set("verifier", verifier);
  store.set("state", state);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  location.assign(`${ACCOUNTS}/authorize?${new URLSearchParams({
    client_id: clientId, response_type: "code", redirect_uri: redirectUri(), state,
    scope: "user-read-currently-playing",
    code_challenge_method: "S256", code_challenge: b64url(new Uint8Array(digest)),
  })}`);
}

class SignedOut extends Error {}

async function token(params) {
  const res = await fetch(`${ACCOUNTS}/api/token`, {
    method: "POST", body: new URLSearchParams({ client_id: store.get("client"), ...params }),
  });
  if (res.status === 400 || res.status === 401) throw new SignedOut();
  if (!res.ok) throw new Error(`Spotify sign-in ${res.status}`);
  const t = await res.json();
  store.set("access", t.access_token);
  store.set("expires", Date.now() + (t.expires_in - 60) * 1000);
  if (t.refresh_token) store.set("refresh", t.refresh_token);
}

async function spotify(path, retried) {
  if (retried || Date.now() > Number(store.get("expires"))) {
    await token({ grant_type: "refresh_token", refresh_token: store.get("refresh") });
  }
  const res = await fetch(`https://api.spotify.com/v1/${path}`, {
    headers: { Authorization: `Bearer ${store.get("access")}` }, cache: "no-store",
  });
  return res.status === 401 && !retried ? spotify(path, true) : res;
}

let polling, connected = false;

function hear(state, at) {
  const item = state && state.item;
  if (!item || state.currently_playing_type !== "track") {
    setSong(null);
    clock.playing = false;
    const kind = state && state.currently_playing_type;
    say(kind === "ad" ? "Ad break. Lyrics resume after it." : kind === "episode" ? "Podcasts don't come with lyrics" : "");
    return;
  }
  const artists = (item.artists || []).map((a) => a.name).filter(Boolean);
  const duration = item.duration_ms / 1000;
  const key = item.uri || `${item.name}/${artists}/${duration}`;
  const fresh = !song || song.key !== key;
  clock.sync((state.progress_ms || 0) / 1000, at, state.is_playing, duration, fresh);
  if (!fresh) return;
  const images = (item.album && item.album.images) || [];
  setSong({
    key, title: item.name, artists, album: (item.album && item.album.name) || "", duration,
    url: item.external_urls && item.external_urls.spotify,
    cover: (images[1] || images[0] || {}).url, lines: null,
  });
  if (!images.length) wear(PLAIN);
  fetchLyrics(song);
}

async function poll() {
  clearTimeout(polling);
  if (!connected) return;
  let wait = 5;
  try {
    const sent = performance.now();
    const res = await spotify("me/player/currently-playing");
    if (!connected) return;
    if (res.status === 200) {
      const state = await res.json();
      // The position was read about halfway through the round trip.
      hear(state, (sent + performance.now()) / 2);
      if (state.is_playing) wait = clamp(clock.length - clock.now() + 0.4, 0.8, 3);
    } else if (res.status === 204) {
      hear(null);
    } else if (res.status === 429) {
      wait = Number(res.headers.get("Retry-After")) || 15;
      say("Spotify asked us to slow down. Back shortly.");
    } else if (res.status === 403) {
      wait = 30;
      say("Spotify refused. Check that the app's owner has Premium and that this account is on the app's user list.");
    } else throw new Error(`Spotify ${res.status}`);
  } catch (e) {
    if (e instanceof SignedOut) return disconnect("Spotify signed you out. Connect again to carry on.");
    say("Can't reach Spotify. Trying again.");
  }
  clearTimeout(polling);
  if (connected && !document.hidden) polling = setTimeout(poll, wait * 1000);
}

function connect() {
  connected = true;
  $("connect").hidden = true;
  $("disconnect").hidden = false;
  setSong(null);
  say("");
  poll();
}

function disconnect(note = "") {
  connected = false;
  clearTimeout(polling);
  for (const k of ["access", "refresh", "expires"]) store.set(k, null);
  $("connect").hidden = false;
  $("disconnect").hidden = true;
  playDemo(note);
}

/* ---------- The demo: what you see before connecting ---------- */

const PLAIN = { ground: "#ffc629", ink: "#3a0a4a" };

function playDemo(note) {
  const script = [
    [0.6, "Press:.35 connect:.9"],
    [2.6, "and:.2 I'll:.25 sing:.5 along:1.1"],
    [5.2, "Every:.3 word:.35 lands:.4 on:.2 time:.7"],
    [7.8, "and:.2 the:.15 long:.5 ones:.4 stretch:2.4"],
    [12, "Short:.2 ones:.2 don't:.25"],
    [18.5, "That:.25 was:.2 a:.12 guitar:.5 solo:1"],
    [21.2, "You:.2 had:.2 to:.15 be:.25 there:.9"],
    [23.6, "No:.35 sound,:.6 just:.25 me:.4 and:.2 one:.25 enormous:.95 font:.8"],
    [28, "So:.4 play:.4 me:.2 something:.6 real:1.8"],
  ];
  const lines = script.map(([start, text]) => {
    let t = start;
    const words = text.split(" ").map((bit) => {
      const [word, held] = bit.split(/:(?=\.?\d)/);
      const w = { text: word, space: true, start: t, end: t + Number(held) };
      t = w.end;
      return w;
    });
    return { text: words.map((w) => w.text).join(" "), start, end: t, words };
  });
  Object.assign(clock, { pos: 0, at: performance.now(), playing: true, length: 34, loop: true });
  wear(PLAIN);
  setSong({ key: "demo", demo: true, title: "Big lyrics", artists: ["A silent demo"], lines });
  say(note);
}

/* ---------- Buttons and keys ---------- */

$("connect").onclick = () => {
  const served = location.protocol !== "file:";
  $("setup-form").hidden = !served;
  $("needs-server").hidden = served;
  $("redirect").textContent = redirectUri();
  $("client-id").value = store.get("client") || "";
  $("client-error").textContent = "";
  $("setup").showModal();
};
$("cancel").onclick = $("close-server").onclick = () => $("setup").close();
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(redirectUri());
    $("copy").textContent = "Copied";
  } catch {
    getSelection().selectAllChildren($("redirect"));
    $("copy").textContent = "Selected";
  }
  setTimeout(() => ($("copy").textContent = "Copy"), 1500);
};
$("setup-form").onsubmit = (e) => {
  e.preventDefault();
  const id = $("client-id").value.trim();
  if (/^[0-9a-f]{32}$/i.test(id)) return void login(id);
  $("client-error").textContent = "A client ID is 32 letters and numbers. Copy it from the app's page in the dashboard.";
  $("client-id").focus();
};
$("disconnect").onclick = () => disconnect();
$("earlier").onclick = () => setOffset(offset + 0.1);
$("later").onclick = () => setOffset(offset - 0.1);
$("full").onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());

addEventListener("keydown", (e) => {
  if ($("setup").open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "f" || e.key === "F") $("full").click();
  if (e.key === "[") $("later").click();
  if (e.key === "]") $("earlier").click();
});

let idle;
function stir() {
  document.body.classList.remove("idle");
  clearTimeout(idle);
  idle = setTimeout(() => { if (connected && !$("setup").open) document.body.classList.add("idle"); }, 3000);
}
for (const type of ["pointermove", "pointerdown", "keydown"]) addEventListener(type, stir);

// Keep the screen on while connected.
const stayAwake = () => { if (connected && !document.hidden) navigator.wakeLock?.request("screen").catch(() => {}); };
document.addEventListener("visibilitychange", () => { if (!document.hidden) { poll(); stayAwake(); } });

/* ---------- Start ---------- */

async function start() {
  // Spotify refuses "localhost" as a redirect address, but accepts the same machine by number.
  if (location.hostname === "localhost") return location.replace(location.href.replace("//localhost", "//127.0.0.1"));
  setOffset(offset);
  await Promise.race([document.fonts.load('800 100px "Anybody"'), new Promise((r) => setTimeout(r, 2000))]).catch(() => {});

  const back = new URLSearchParams(location.search);
  let note = "";
  if (back.has("code") || back.has("error")) {
    history.replaceState(null, "", location.pathname);
    const expected = store.get("state"), verifier = store.get("verifier");
    store.set("state", null);
    store.set("verifier", null);
    if (back.has("error")) note = back.get("error") === "access_denied" ? "Spotify wasn't connected." : "Spotify couldn't sign you in. Check the client ID and redirect URI.";
    else if (!expected || back.get("state") !== expected) note = "That sign-in link expired. Connect again.";
    else {
      try {
        await token({ grant_type: "authorization_code", code: back.get("code"), redirect_uri: redirectUri(), code_verifier: verifier });
      } catch { note = "Spotify couldn't finish signing you in. Connect again."; }
    }
  }
  if (store.get("refresh") && !note) { connect(); stayAwake(); } else playDemo(note);
  stir();
  frame();
}
start();
