const test = require("node:test"), assert = require("node:assert/strict");
const Clip = require("../clip.js");

test("a clip ends at a cut when one is near, and never past the end of the song", () => {
  assert.deepEqual(Clip.span(10, 15, [12, 24.2, 26.5, 40], 200), { from: 10, to: 24.2 });
  assert.deepEqual(Clip.span(10, 15, [12, 40], 200), { from: 10, to: 25 }, "no cut nearby: exactly as asked");
  assert.deepEqual(Clip.span(190, 15, [191, 195, 230], 200), { from: 190, to: 200 });
  assert.equal(Clip.span(10, 10, [10.5, 12.2, 17], 200).to, 20, "a cut far too early doesn't count");
});

// Reads the boxes back: { moov: { trak: {…} } }, with the bytes of those that hold no others.
const NEST = new Set(["moov", "trak", "mdia", "minf", "stbl", "edts"]);
function open(bytes, from = 0, to = bytes.length) {
  const v = new DataView(bytes.buffer, bytes.byteOffset), out = {};
  while (from < to) {
    const size = v.getUint32(from), kind = String.fromCharCode(...bytes.subarray(from + 4, from + 8));
    if (kind === "mdat") { out.mdat = { at: from + 8, size: size - 8 }; break; }
    assert.ok(size >= 8 && from + size <= to, `${kind} fits`);
    out[kind] = NEST.has(kind) ? open(bytes, from + 8, from + size) : bytes.subarray(from + 8, from + size);
    from += size;
  }
  return out;
}
const at = (b, i) => new DataView(b.buffer, b.byteOffset).getUint32(i);
const how = { width: 1080, height: 1920, fps: 30, setup: new Uint8Array([1, 100, 0, 40]), colour: { primaries: "bt709", transfer: "bt709", matrix: "bt709", fullRange: false } };
const frames = (order) => order.map((n, i) => ({ size: 100 + i, key: i === 0, at: n }));

test("the file says where every frame is, and when it shows", () => {
  const b = Clip.wrap(frames([0, 1, 2, 3]), how), f = open(b), table = f.moov.trak.mdia.minf.stbl;
  assert.equal(f.mdat.at, b.length, "the frames come straight after");
  assert.equal(f.mdat.size, 406);
  assert.equal(at(table.stco, 8), b.length);
  assert.deepEqual([at(table.stsz, 8), at(table.stsz, 12), at(table.stsz, 24)], [4, 100, 103]);
  assert.deepEqual([at(table.stts, 8), at(table.stts, 12)], [4, 3000]);
  assert.deepEqual([at(table.stss, 4), at(table.stss, 8)], [1, 1]);
  assert.equal(at(f.moov.mvhd, 16), 12000);
  assert.deepEqual([at(f.moov.trak.tkhd, 76) / 65536, at(f.moov.trak.tkhd, 80) / 65536], [1080, 1920]);
  assert.ok(!table.ctts && !f.moov.trak.edts);
  const text = String.fromCharCode(...table.stsd); assert.ok(text.includes("avcC") && text.includes("colrnclx"));
});
test("frames squeezed out of order still show in order, from the first moment", () => {
  const f = open(Clip.wrap(frames([0, 3, 1, 2]), how)), { ctts } = f.moov.trak.mdia.minf.stbl, wait = [0, 1, 2, 3].map((i) => at(ctts, 12 + i * 8)), skip = at(f.moov.trak.edts.elst, 12);
  assert.deepEqual(wait.map((w, i) => (i * 3000 + w - skip) / 3000), [0, 3, 1, 2]);
  assert.ok(wait.every((w) => w >= 0 && w < 1e6));
});
test("an unknown colour is left out rather than guessed", () => {
  assert.ok(!String.fromCharCode(...open(Clip.wrap(frames([0]), { ...how, colour: null })).moov.trak.mdia.minf.stbl.stsd).includes("colr"));
});
