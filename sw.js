// Keeps the whole app on the device, so it opens without waiting for the network.
"use strict";

const PREFIX = "big-lyrics-";
// Raise the number when something in KEPT changes.
const CACHE = `${PREFIX}12`;
// The app itself is kept twice, and one entry in CACHE says which copy is in use. An update is written to the other
// copy, which only takes over once every last file is in: old files never get mixed with new ones.
const COPIES = [`${CACHE}-a`, `${CACHE}-b`], IN_USE = "copy-in-use";

// Checked for a newer version every time the app opens.
const CORE = [
  "./",
  "app.js",
  "desk.js",
  "studio.js",
  "clip.js",
  "panel.js",
  "clock.js",
  "genre.js",
  "lyrics.js",
  "singing.js",
  "sense.js",
  "moves.js",
  "rhyme.js",
  "tones.js",
  "tap.js",
  "heard.js",
  "ear.js",
  "foot.js",
  "drop.js",
  "listener.js",
  "trail.js",
  "letters.js",
  "beat.js",
  "shape.js",
  "director.js",
  "traces.js",
  "effects.js",
  "encore-art.js",
  "encore.js",
  "systems/heartbroken.js",
  "systems/night-bus.js",
  "systems/overcast-coast.js",
  "systems/fading-afternoon.js",
  "systems/passing-light.js",
  "systems/backwash.js",
  "systems/venetian.js",
  "show.js",
  "grounds.js",
  "looks.js",
  "airs.js",
  "outdoors.js",
  "hopeful.js",
  "learned.js",
  "vibe.js",
  "mind.js",
  "scenes/classics.js",
  "scenes/forces.js",
  "scenes/places.js",
  "scenes/light.js",
  "scenes/matter.js",
  "scenes/tricks.js",
  "scenes/makings.js",
  "scenes/calm.js",
  "scenes/returns.js",
  "scenes/craft.js",
  "scenes/pictures.js",
  "scenes/heights.js",
  "scenes/widths.js",
  "scenes/bars.js",
  "scenes/voices.js",
  "scenes/veils.js",
  "scenes/bends.js",
  "scenes/depth.js",
  "scenes/traces.js",
  "scenes/again.js",
  "scenes/pairs.js",
  "styles/country.js",
  "styles/hyper.js",
  "styles/indie.js",
  "styles/jazz.js",
  "styles/punk.js",
  "styles/retro.js",
  "styles/signatures.js",
  "styles/loud.js",
  "styles/warm.js",
  "styles/silk.js",
  "songs/godzilla.js",
  "songs/louise.js",
  "songs/fever.js",
  "songs/spell.js",
  "songs/heart.js",
  "songs/headlock.js",
  "songs/taking.js",
  "songs/mirrors.js",
  "songs/window-seat.js",
  "songs/seat.js",
  "songs/here.js",
  "songs/insanity.js",
  "songs/drown.js",
  "songs/superficiel.js",
  "songs/sweetest.js",
  "style.css",
  "photos/credits.html",
  "manifest.webmanifest",
];
// Downloaded once.
const KEPT = [
  "vendor/js-yaml.min.js",
  "room/back.webp",
  "room/ceiling.webp",
  "room/floor.webp",
  "room/left.webp",
  "room/letters.bin",
  "room/over.webp",
  "room/sofa.bin",
  "photos/backlit.webp",
  "photos/bottle.webp",
  "photos/candle.webp",
  "photos/car.webp",
  "photos/drape.webp",
  "photos/fanb.webp",
  "photos/figure.webp",
  "photos/gape.webp",
  "photos/heel.webp",
  "photos/house.webp",
  "photos/curly.webp",
  "photos/jimmy.webp",
  "photos/moth.webp",
  "photos/palm.webp",
  "photos/panda.webp",
  "photos/rabbit.webp",
  "photos/shower.webp",
  "photos/snarl.webp",
  "photos/spines.webp",
  "photos/tee.webp",
  "icons/180.png",
  "icons/192.png",
  "icons/512.png",
  "vendor/anybody-latin-ext-wdth-normal.woff2",
  "vendor/anybody-latin-wdth-normal.woff2",
  "vendor/anybody-vietnamese-wdth-normal.woff2",
  "things/book-shape.webp",
  "things/book.webp",
  "things/carton-shape.webp",
  "things/carton.webp",
  "things/jewels-shape.webp",
  "things/jewels.webp",
  "things/keys-shape.webp",
  "things/keys.webp",
  "things/lentils-shape.webp",
  "things/lentils.webp",
  "things/lighter-shape.webp",
  "things/lighter.webp",
  "things/lit-shape.webp",
  "things/lit.webp",
  "things/mug-shape.webp",
  "things/mug.webp",
  "things/pillow-shape.webp",
  "things/pillow.webp",
  "things/record-shape.webp",
  "things/record.webp",
  "things/ring-shape.webp",
  "things/ring.webp",
  "things/ruin-shape.webp",
  "things/ruin.webp",
  "things/tape-shape.webp",
  "things/tape.webp",
  "vendor/fonts/abril-fatface.woff2",
  "vendor/fonts/alfa-slab-one.woff2",
  "vendor/fonts/anton.woff2",
  "vendor/fonts/any100.woff2",
  "vendor/fonts/any125.woff2",
  "vendor/fonts/any150.woff2",
  "vendor/fonts/any50.woff2",
  "vendor/fonts/any75.woff2",
  "vendor/fonts/arimo.woff2",
  "vendor/fonts/audiowide.woff2",
  "vendor/fonts/bagel-fat-one.woff2",
  "vendor/fonts/big-shoulders-display.woff2",
  "vendor/fonts/bodoni-moda.woff2",
  "vendor/fonts/bowlby-one.woff2",
  "vendor/fonts/bungee.woff2",
  "vendor/fonts/caveat-brush.woff2",
  "vendor/fonts/chango.woff2",
  "vendor/fonts/climate-crisis.woff2",
  "vendor/fonts/cormorant-garamond.woff2",
  "vendor/fonts/covered-by-your-grace.woff2",
  "vendor/fonts/dela-gothic-one.woff2",
  "vendor/fonts/faster-one.woff2",
  "vendor/fonts/gloock.woff2",
  "vendor/fonts/gochi-hand.woff2",
  "vendor/fonts/gravitas-one.woff2",
  "vendor/fonts/holtwood-one-sc.woff2",
  "vendor/fonts/instrument-serif.woff2",
  "vendor/fonts/italiana.woff2",
  "vendor/fonts/jersey-10.woff2",
  "vendor/fonts/jost.woff2",
  "vendor/fonts/kablammo.woff2",
  "vendor/fonts/lacquer.woff2",
  "vendor/fonts/league-gothic.woff2",
  "vendor/fonts/limelight.woff2",
  "vendor/fonts/londrina-solid.woff2",
  "vendor/fonts/metal-mania.woff2",
  "vendor/fonts/michroma.woff2",
  "vendor/fonts/modak.woff2",
  "vendor/fonts/monoton.woff2",
  "vendor/fonts/new-rocker.woff2",
  "vendor/fonts/permanent-marker.woff2",
  "vendor/fonts/pinyon-script.woff2",
  "vendor/fonts/pirata-one.woff2",
  "vendor/fonts/playfair-display.woff2",
  "vendor/fonts/poiret-one.woff2",
  "vendor/fonts/rampart-one.woff2",
  "vendor/fonts/reenie-beanie.woff2",
  "vendor/fonts/righteous.woff2",
  "vendor/fonts/rubik-glitch.woff2",
  "vendor/fonts/rubik-mono-one.woff2",
  "vendor/fonts/rubik-wet-paint.woff2",
  "vendor/fonts/rye.woff2",
  "vendor/fonts/sancreek.woff2",
  "vendor/fonts/sedgwick-ave-display.woff2",
  "vendor/fonts/shrikhand.woff2",
  "vendor/fonts/signs.woff2",
  "vendor/fonts/silkscreen.woff2",
  "vendor/fonts/six-caps.woff2",
  "vendor/fonts/smokum.woff2",
  "vendor/fonts/special-elite.woff2",
  "vendor/fonts/syne.woff2",
  "vendor/fonts/tilt-neon.woff2",
  "vendor/fonts/ultra.woff2",
  "vendor/fonts/unbounded.woff2",
  "vendor/fonts/unica-one.woff2",
  "vendor/fonts/unifrakturcook.woff2",
  "vendor/fonts/vt323.woff2",
  "vendor/fonts/yellowtail.woff2",
];

async function fetchAll(paths, options) {
  return Promise.all(paths.map(async (path) => {
    const res = await fetch(path, options);
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    return { path, made: res.headers.get("last-modified"), res: new Response(await res.blob(), { headers: { "content-type": res.headers.get("content-type") || "" } }) };
  }));
}
const putAll = async (name, files) => { const cache = await caches.open(name); await Promise.all(files.map(({ path, res }) => cache.put(path, res))); };

// -> { copy, made }: which copy is in use, and when it was published if that's certain.
let using = null;
async function inUse() {
  if (using) return using;
  const note = await (await caches.open(CACHE)).match(IN_USE);
  return (using = note ? JSON.parse(await note.text()) : null);
}

/** Fetch the whole app and switch to it, or leave everything as it was. */
async function download(paths, options) {
  const files = await fetchAll(paths, options), now = await inUse(), copy = now && now.copy === COPIES[0] ? COPIES[1] : COPIES[0];
  // Publishing stamps every file within a second or two. If the stamps are further apart, this was fetched halfway through.
  const stamps = files.map((f) => Date.parse(f.made)), whole = stamps.every(Number.isFinite) && Math.max(...stamps) - Math.min(...stamps) < 20000;
  // Half of one version and half of the next won't work together. Whatever's here will do until the rest is out.
  // (Unless this server never stamps files alike, in which case there's no telling.)
  if (!whole && now && now.made) throw new Error("Still being published");
  await putAll(copy, files);
  const next = { copy, made: whole ? files[0].made : null };
  await (await caches.open(CACHE)).put(IN_USE, new Response(JSON.stringify(next)));
  using = next;
}

async function update() {
  const options = { cache: "no-cache", signal: AbortSignal.timeout(3000) }, now = await inUse();
  // Every publishing gives every file a new date, so one look at the page says whether there's anything to fetch.
  if (now && now.made) {
    const res = await fetch(CORE[0], options);
    if (res.ok && res.headers.get("last-modified") === now.made) return;
  }
  await download(CORE, options);
}

// Which copy each page came from. The rest of its files have to come from there too, even if another tab has updated since.
const pages = new Map();
async function kept(request, page) {
  const now = await inUse(), how = { ignoreSearch: true }, copy = pages.get(page) || (now && now.copy);
  return (copy && (await (await caches.open(copy)).match(request, how))) || (await caches.open(CACHE)).match(request, how);
}

let updating = null; // two tabs opening at once share one update
async function open(request, page) {
  updating ||= update().finally(() => { updating = null; });
  // No network, or a slow one: open what's already here.
  await updating.catch(() => {});
  const now = await inUse();
  if (now && page) { pages.set(page, now.copy); if (pages.size > 50) pages.delete(pages.keys().next().value); }
  return (await kept("./", page)) || fetch(request);
}

addEventListener("install", (e) => {
  skipWaiting();
  e.waitUntil((async () => {
    await putAll(CACHE, await fetchAll(KEPT, { cache: "reload" }));
    await download(CORE, { cache: "reload" });
  })());
});

addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    // Other sites can share this address, so only clear out our own.
    for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE && !COPIES.includes(name)) await caches.delete(name);
    await clients.claim();
  })());
});

addEventListener("fetch", (e) => {
  const { request } = e, url = new URL(request.url), home = new URL(registration.scope);
  if (request.method !== "GET" || url.origin !== home.origin || !url.pathname.startsWith(home.pathname)) return;
  if (request.mode === "navigate" && (url.pathname === home.pathname || url.pathname === `${home.pathname}index.html`)) e.respondWith(open(request, e.resultingClientId));
  else e.respondWith(kept(request, e.clientId).then((hit) => hit || fetch(request)));
});
