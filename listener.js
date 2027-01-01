// A worker that listens to songs, so the show doesn't have to wait for it. It gets its models and the engine that runs them
// once, keeps them in this browser, and runs them on the graphics card, or on the processor where there isn't one.
"use strict";

importScripts("lyrics.js", "ear.js", "foot.js");

// The branch `listening-models` of this repository, which says where each file comes from. Nothing is used unless it's the very file meant here.
const AT = "https://raw.githubusercontent.com/frenchtard/random/e81139cb60bb8eb44374db32096b42ed996b4e49/", SHELF = "lyrics-ear";
// [part, bytes, SHA-256]
const FILES = {
  "engine.mjs": [
    ["engine.mjs", 122491, "c90275ffcd0e74e8929f527840ce9339399bfd45f11a74887e4b81a893907b70"],
  ],
  "engine.wasm": [
    ["engine.wasm", 28747738, "ca319e9539cd0f1e291cf56074760121eaf39650f5dbf84b6e52c07f4b2944ec"],
  ],
  "latin.js": [
    ["latin.js", 547153, "8273ebd1adf8077c094b044a5d8e218d7e7391de7a6bc035d7f208c964dcf879"],
  ],
  "voice.onnx": [
    ["voice.onnx.0", 41943040, "50707b5549d963f32e5c91619ddfffecb6e0b06f22fde419a3eb78e7b06d21f9"],
    ["voice.onnx.1", 41943040, "7e1d30039ba325311339e01eee89179e544240d0e86a21d2539c68f78271fb8e"],
    ["voice.onnx.2", 6532018, "8e02b924f5e508f2807d9f40ed8bd9868290fd90ca17432626e75a62c798354c"],
  ],
  "beats.bin": [
    ["beats.bin", 1428816, "e442314036784518cfe8e3b04a6ae4de536a5eaa1572bf27b1628e9358413f86"],
  ],
  "letters.onnx": [
    ["letters.onnx.0", 41943040, "d45ffe48cf4d0edee9463774c8c9b4417a25de81fd0809fc2bf2567950de82b7"],
    ["letters.onnx.1", 41943040, "95899376e7b9134222e72140b3e799edebf4b69e9c6b7726f7c6e6b91bd0dd7c"],
    ["letters.onnx.2", 41943040, "1138757f8df924a0cacaa69cb45f3d7cabf9bbe973c1f3a57a3c77db9afb7c48"],
    ["letters.onnx.3", 41943040, "056bacc39526fb1083cc54981d6a97d129c1932d5c6dddf1cc6f62879ac4f904"],
    ["letters.onnx.4", 41943040, "e77dea1288e26fea68032d2b79869e6f11f5cadfd89907864144a34e32564321"],
    ["letters.onnx.5", 41943040, "0c19d751ef36e85a2a08d45537a96ee29fa7e4607e3cb03fa8fc574d2b047acf"],
    ["letters.onnx.6", 41943040, "d1613243bdd5266a3264fec5e4535191c5441f86ca814c1336038bd4d365c733"],
    ["letters.onnx.7", 41943040, "d9a5e540e00e3ba2916fe4abd598dde5468083c46d5c276d2782299a62748c9e"],
    ["letters.onnx.8", 12307513, "f5d00c81f220b697b10e6e7dc77332f419e151413898a64332ac47752cfb3e6c"],
  ],
};
const TOTAL = Object.values(FILES).flat().reduce((sum, [, size]) => sum + size, 0);
const PATIENCE = 10000; // how long finished words wait for a slow extra, in milliseconds
const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
const right = async (bytes, want) => hex(await crypto.subtle.digest("SHA-256", bytes)) === want;

/** Where a part is kept. It goes by what's in it, so an update only fetches the parts that changed. */
const spotOf = (sum) => `https://part.invalid/${sum}`;

/** One part, from this browser if it's there. `got(n)`: that many more bytes of it have arrived. */
async function part([name, size, sum], shelf, got, signal) {
  const url = AT + name, spot = spotOf(sum), kept = shelf && (await shelf.match(spot).catch(() => null));
  if (kept) { const b = new Uint8Array(await kept.arrayBuffer()); if (await right(b, sum)) { got(size); return b; } }
  for (let again = 0, had = 0; ; again++) {
    try {
      const res = await fetch(url, { cache: "no-store", signal });
      if (!res.ok) throw new Error(`${name}: ${res.status}`);
      const b = new Uint8Array(size), body = res.body.getReader(); let at = 0;
      for (let x; !(x = await body.read()).done; at += x.value.length) { b.set(x.value, at); got(x.value.length); had += x.value.length; }
      if (!(await right(b, sum))) throw new Error(`${name}: not the file it should be`);
      if (shelf) await shelf.put(spot, new Response(b)).catch(() => {}); // no room: it can still be used this time
      return b;
    } catch (e) {
      got(-had); had = 0;
      if (again === 3 || signal.aborted) throw e;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** again));
    }
  }
}

const EXTRA = ["beats.bin"], NEEDED = Object.keys(FILES).filter((f) => !EXTRA.includes(f)); // words can be timed without the extra ones

/** Those files, whole. */
async function fetchAll(say, names = NEEDED) {
  const shelf = await caches.open(SHELF).catch(() => null), files = names.map((f) => [f, FILES[f]]), todo = files.flatMap(([file, parts]) => parts.map((p, i) => ({ file, i, p }))), out = {};
  const used = new Set(Object.values(FILES).flat().map(([, , sum]) => spotOf(sum)));
  for (const old of shelf ? await shelf.keys().catch(() => []) : []) if (!used.has(old.url)) shelf.delete(old);
  let have = 0;
  for (const [file, parts] of files) out[file] = new Uint8Array(parts.reduce((sum, p) => sum + p[1], 0));
  // If one gives up, so do the others, and nothing is left running that could get in the way of the next try.
  const off = new AbortController(); let why = null;
  await Promise.all([0, 1, 2].map(async () => {
    try {
      for (let job; !why && (job = todo.shift()); ) {
        const bytes = await part(job.p, shelf, (n) => { have += n; if (!why) say(have); }, off.signal);
        out[job.file].set(bytes, FILES[job.file].slice(0, job.i).reduce((sum, p) => sum + p[1], 0));
      }
    } catch (e) { why ||= e; off.abort(); }
  }));
  if (why) throw why;
  return out;
}

const script = (bytes) => URL.createObjectURL(new Blob([bytes], { type: "text/javascript" }));

async function wake({ gpu, tell }) {
  let files;
  try { files = await fetchAll((done) => tell({ stage: "fetching", done, total: TOTAL })); }
  catch (e) { console.warn(e); throw new Ear.Skip("what it listens with couldn't be downloaded. Check your connection, then drop it again"); }
  tell({ stage: "waking" });
  const ort = await import(script(files["engine.mjs"])), use = { executionProviders: [gpu ? "webgpu" : "wasm"] };
  Object.assign(ort.env, { logLevel: "error" }); Object.assign(ort.env.wasm, { numThreads: 1, wasmBinary: files["engine.wasm"] });
  if (gpu) ort.env.webgpu.powerPreference = "high-performance";
  const voice = await ort.InferenceSession.create(files["voice.onnx"], use); delete files["voice.onnx"];
  const letters = await ort.InferenceSession.create(files["letters.onnx"], use); delete files["letters.onnx"];
  const run = async (model, feeds, wanted) => {
    const out = await model.run(Object.fromEntries(Object.entries(feeds).map(([k, [data, shape]]) => [k, new ort.Tensor("float32", data, shape)])), wanted);
    return Object.fromEntries(Object.entries(out).map(([k, t]) => [k, t.data]));
  };
  return {
    part: (mix, mag) => run(voice, { mix: [mix, [1, 2, Ear.PIECE]], mag: [mag, [1, 4, Ear.BINS, Ear.FRAMES]] }, ["wave", "spec"]),
    beats: null,
    hear: async (v) => (await run(letters, { x: [v, [1, v.length]] }, ["e"])).e,
    latin(s) { if (!self.anyAscii && /[^\0-\u024f\u2000-\u206f]/.test(s)) importScripts(script(files["latin.js"])); return self.anyAscii ? anyAscii(s) : s; },
  };
}

/** A real graphics card. Some machines only pretend to have one, which is slower than not using it. */
async function card() {
  const a = navigator.gpu && (await navigator.gpu.requestAdapter({ powerPreference: "high-performance" }).catch(() => null));
  return Boolean(a) && !(a.info && a.info.isFallbackAdapter) && !a.isFallbackAdapter;
}

let models = null, gpu = false;
onmessage = async ({ data: { left, right, lines, plain } }) => {
  const tell = (m) => postMessage({ gpu, ...m });
  try {
    if (!models) { gpu = !plain && (await card()); models = await wake({ gpu, tell }); }
    // The words are nearly all of the work, unless the graphics card does them.
    const words = gpu ? 0.8 : 0.96, step = (part) => tell({ stage: "listening", part });
    step(0);
    // Without the beat's networks the words are still worth having, and the next song tries for them again.
    const extra = models.beats ? null : fetchAll(() => {}, EXTRA).then((got) => { models.beats = got["beats.bin"]; }).catch((e) => console.warn(e));
    const heard = await Ear.time({ left, right, lines, models, latin: models.latin, tick: (part) => step(part * words) });
    let beat = null;
    if (extra) await Promise.race([extra, new Promise((r) => setTimeout(r, PATIENCE))]);
    try { if (models.beats) beat = Foot.tap({ left, right, bytes: models.beats, tick: (part) => step(words + part * (1 - words)) }); } catch (e) { console.warn(e); }
    tell({ heard: { ...heard, beat } });
  } catch (e) {
    if (!(e instanceof Ear.Skip)) console.warn(e);
    tell(e instanceof Ear.Skip ? { skip: e.message } : { broke: String((e && e.message) || e) });
  }
};
