// Keeps the whole app on the device, so it opens without waiting for the network.
"use strict";

const PREFIX = "big-lyrics-";
// Raise the number when something in KEPT changes.
const CACHE = `${PREFIX}8`;

// Checked for a newer version every time the app opens.
const CORE = [
  "./",
  "app.js",
  "clip.js",
  "clock.js",
  "genre.js",
  "lyrics.js",
  "singing.js",
  "sense.js",
  "moves.js",
  "rhyme.js",
  "tones.js",
  "tap.js",
  "trail.js",
  "letters.js",
  "beat.js",
  "shape.js",
  "director.js",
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
  "scenes/pictures.js",
  "scenes/heights.js",
  "scenes/bars.js",
  "scenes/voices.js",
  "scenes/veils.js",
  "scenes/bends.js",
  "scenes/depth.js",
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
  "songs/taking.js",
  "songs/mirrors.js",
  "songs/here.js",
  "songs/insanity.js",
  "songs/drown.js",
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
  "balloons/foil.bin",
  "photos/backlit.webp",
  "photos/bottle.webp",
  "photos/braid.webp",
  "photos/candle.webp",
  "photos/car.webp",
  "photos/drape.webp",
  "photos/fanb.webp",
  "photos/figure.webp",
  "photos/gape.webp",
  "photos/heel.webp",
  "photos/house.webp",
  "photos/moth.webp",
  "photos/nails.webp",
  "photos/palm.webp",
  "photos/panda.webp",
  "photos/phone.webp",
  "photos/rabbit.webp",
  "photos/rose.webp",
  "photos/sheets.webp",
  "photos/shower.webp",
  "photos/snarl.webp",
  "photos/spines.webp",
  "photos/tee.webp",
  "photos/wayfarer.webp",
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

// All or nothing: a half-finished update must never mix old files with new ones.
async function download(paths, options) {
  const files = await Promise.all(paths.map(async (path) => {
    const res = await fetch(path, options);
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    return [path, new Response(await res.blob(), { headers: { "content-type": res.headers.get("content-type") || "" } })];
  }));
  const cache = await caches.open(CACHE);
  await Promise.all(files.map(([path, res]) => cache.put(path, res)));
}

const kept = async (request) => (await caches.open(CACHE)).match(request, { ignoreSearch: true });

async function open(request) {
  // No network, or a slow one: open what's already here.
  await download(CORE, { cache: "no-cache", signal: AbortSignal.timeout(3000) }).catch(() => {});
  return (await kept("./")) || fetch(request);
}

addEventListener("install", (e) => {
  skipWaiting();
  e.waitUntil(download([...CORE, ...KEPT], { cache: "reload" }));
});

addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    // Other sites can share this address, so only clear out our own.
    for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    await clients.claim();
  })());
});

addEventListener("fetch", (e) => {
  const { request } = e, url = new URL(request.url), home = new URL(registration.scope);
  if (request.method !== "GET" || url.origin !== home.origin || !url.pathname.startsWith(home.pathname)) return;
  if (request.mode === "navigate" && (url.pathname === home.pathname || url.pathname === `${home.pathname}index.html`)) e.respondWith(open(request));
  else e.respondWith(kept(request).then((hit) => hit || fetch(request)));
});
