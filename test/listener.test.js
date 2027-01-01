const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), crypto = require("node:crypto");
const source = fs.readFileSync(path.join(__dirname, "../listener.js"), "utf8");

test("every part it downloads is named by an exact commit, size and sum", () => {
  assert.match(source, /frenchtard\/random\/[0-9a-f]{40}\//);
  const files = vm.runInNewContext(`(${/const FILES = (\{[^]*?\n\});/.exec(source)[1]})`), parts = Object.values(files).flat();
  assert.ok(parts.length > 9);
  for (const [name, size, sum] of parts) { assert.ok(size > 0 && size <= 100e6, `${name}: GitHub serves nothing bigger`); assert.match(sum, /^[0-9a-f]{64}$/); }
  assert.equal(new Set(parts.map((p) => p[0])).size, parts.length);
});

/** The worker with nothing but small parts to fetch. `answer(name, signal)`: -> bytes, or it throws. */
function worker(names, answer) {
  const bytes = (n) => new TextEncoder().encode(`what's in ${n}`), sum = (b) => crypto.createHash("sha256").update(b).digest("hex");
  const files = { all: names.map((n) => [n, bytes(n).length, sum(bytes(n))]) }, asked = [], shelf = new Map();
  const box = { importScripts() {}, crypto: globalThis.crypto, AbortController, Response, Uint8Array, console, setTimeout: (f) => setTimeout(f), navigator: {}, asked, shelf, bytes,
    caches: { open: async () => ({ match: async (k) => shelf.get(k) && new Response(shelf.get(k)), put: async (k, r) => { shelf.set(k, new Uint8Array(await r.arrayBuffer())); }, keys: async () => [...shelf.keys()].map((url) => ({ url })), delete: async (r) => shelf.delete(r.url) }) },
    fetch: async (url, { signal }) => { const n = url.split("/").pop(); asked.push(n); return new Response(await answer(n, signal, bytes(n))); } };
  vm.runInNewContext(`${source.replace(/const FILES = \{[^]*?\n\};/, `const FILES = ${JSON.stringify(files)};`)}\nthis.fetchAll = fetchAll;`, box);
  return box;
}

test("parts are fetched once, kept by what's in them, and old ones are cleared out", async () => {
  const w = worker(["a", "b", "c", "d"], async (n, s, b) => b); w.shelf.set("https://part.invalid/old", new Uint8Array(3));
  const seen = [], out = await w.fetchAll((n) => seen.push(n));
  assert.equal(new TextDecoder().decode(out.all), ["a", "b", "c", "d"].map((n) => `what's in ${n}`).join(""));
  assert.deepEqual([w.asked.length, w.shelf.size, seen.at(-1)], [4, 4, out.all.length]);
  await w.fetchAll(() => {}); assert.equal(w.asked.length, 4);
});

test("a part that arrives broken is asked for again and never used", async () => {
  let n = 0;
  const w = worker(["a"], async (name, s, b) => (n++ ? b : b.map((x) => x ^ 1)));
  assert.equal(new TextDecoder().decode((await w.fetchAll(() => {})).all), "what's in a"); assert.equal(w.asked.length, 2);
});

test("a download that fails is over before the next one starts", async () => {
  let broken = true; const held = [];
  const w = worker(["bad", "b", "c", "d", "e"], (n, signal, b) => {
    if (!broken) return Promise.resolve(b);
    if (n === "bad") return Promise.reject(new Error("offline"));
    return new Promise((yes, no) => { held.push(() => yes(b)); signal.addEventListener("abort", () => no(signal.reason)); }); // slow ones
  });
  const first = []; await assert.rejects(w.fetchAll((n) => first.push(n)), /offline/);
  broken = false; w.asked.length = 0; const before = first.length, seen = [], all = w.fetchAll((n) => seen.push(n));
  held.forEach((go) => go()); await all;
  assert.deepEqual([...w.asked].sort(), ["b", "bad", "c", "d", "e"], "each part once");
  assert.equal(first.length, before, "the old one says nothing more");
  assert.deepEqual(seen, [...seen].sort((a, b) => a - b), "and progress only goes up");
});
