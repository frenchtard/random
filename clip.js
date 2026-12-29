// Turns a stretch of a song into a video file, one frame at a time, on this device.
// The browser squeezes the pictures (H.264); wrapping them up as an .mp4 is done here, because no browser will.
(function (root) {
  "use strict";

  const FPS = 30, WIDE = 1080, HIGH = 1920, RATE = 12e6;
  const TICKS = 90000; // to the second, in the file. Divides evenly by any frame rate worth using.
  // Best first. Phones differ in which of these their chip can make.
  const KINDS = ["avc1.640028", "avc1.4d0028", "avc1.42e028"];

  /* ---------- Which stretch ---------- */

  // A clip of about `want` seconds from `from`, ended at whichever cut is close enough that no word is chopped in half.
  function span(from, want, cuts, length) {
    const end = Math.min(length, from + want), near = cuts.filter((t) => t <= length && t > from + 2 && Math.abs(t - end) <= Math.min(3, want * 0.25));
    return { from, to: near.length ? near.reduce((a, b) => (Math.abs(b - end) < Math.abs(a - end) ? b : a)) : end };
  }

  /* ---------- The file ---------- */

  const text = (s) => [...s].map((c) => c.charCodeAt(0));
  const u16 = (n) => [(n >> 8) & 255, n & 255];
  const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  // Everything in an mp4 is a box: how long it is, four letters saying what it is, then what's in it.
  const box = (kind, ...parts) => { const inside = parts.flat(); return [...u32(inside.length + 8), ...text(kind), ...inside]; };
  const full = (kind, version, flags, ...parts) => box(kind, [version, ...u32(flags).slice(1)], ...parts);
  const list = (items) => { const out = u32(items.length); for (const x of items) for (const n of x) out.push(...u32(n)); return out; };
  const STRAIGHT = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32);
  // What the numbers for a colour mean. Left out, players guess, and some guess wrong.
  const SHADES = { primaries: { bt709: 1, bt470bg: 5, smpte170m: 6 }, transfer: { bt709: 1, smpte170m: 6, "iec61966-2-1": 13 }, matrix: { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6 } };
  function colours(c) {
    const [p, t, m] = ["primaries", "transfer", "matrix"].map((k) => (c ? SHADES[k][c[k]] : undefined));
    return p === undefined || t === undefined || m === undefined ? [] : box("colr", text("nclx"), u16(p), u16(t), u16(m), [c.fullRange ? 128 : 0]);
  }

  /** frames: [{ size, key, at }] in the order they were squeezed, `at` the number of the picture each one shows. -> the start of the file; the frames follow it. */
  function wrap(frames, { width, height, fps, setup, colour }) {
    const each = TICKS / fps, long = frames.length * each;
    // Some chips squeeze pictures out of order. Then the file has to say how long each one waits for its turn.
    const waits = frames.map((f, i) => (f.at - i) * each), early = -Math.min(0, ...waits), mixed = waits.some((w) => w);
    const build = (start) => [
      ...box("ftyp", text("isom"), u32(0x200), text("isomiso2avc1mp41")),
      ...box("moov",
        full("mvhd", 0, 0, u32(0), u32(0), u32(TICKS), u32(long), u32(0x10000), u16(0x100), Array(10).fill(0), STRAIGHT, Array(24).fill(0), u32(2)),
        box("trak",
          full("tkhd", 0, 3, u32(0), u32(0), u32(1), u32(0), u32(long), Array(8).fill(0), u16(0), u16(0), u16(0), u16(0), STRAIGHT, u32(width * 65536), u32(height * 65536)),
          early ? box("edts", full("elst", 0, 0, u32(1), u32(long), u32(early), u32(0x10000))) : [],
          box("mdia",
            full("mdhd", 0, 0, u32(0), u32(0), u32(TICKS), u32(long), u16(0x55c4), u16(0)),
            full("hdlr", 0, 0, u32(0), text("vide"), Array(12).fill(0), text("Big lyrics\0")),
            box("minf",
              full("vmhd", 0, 1, Array(8).fill(0)),
              box("dinf", full("dref", 0, 0, u32(1), full("url ", 0, 1))),
              box("stbl",
                full("stsd", 0, 0, u32(1), box("avc1", Array(6).fill(0), u16(1), Array(16).fill(0), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1), Array(32).fill(0), u16(24), [255, 255], box("avcC", [...setup]), colours(colour))),
                full("stts", 0, 0, list([[frames.length, each]])),
                mixed ? full("ctts", 0, 0, list(waits.map((w) => [1, w + early]))) : [],
                full("stss", 0, 0, list(frames.flatMap((f, i) => (f.key ? [[i + 1]] : [])))),
                full("stsc", 0, 0, list([[1, frames.length, 1]])),
                full("stsz", 0, 0, u32(0), list(frames.map((f) => [f.size]))),
                full("stco", 0, 0, list([[start]]))))))),
      ...u32(frames.reduce((n, f) => n + f.size, 8)), ...text("mdat"),
    ];
    return new Uint8Array(build(build(0).length));
  }

  /* ---------- Making it ---------- */

  /** -> how this device can make a clip, or null. */
  async function able() {
    if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") return null;
    for (const codec of KINDS) {
      const how = { codec, width: WIDE, height: HIGH, bitrate: RATE, framerate: FPS, avc: { format: "avc" } };
      try { if ((await VideoEncoder.isConfigSupported(how)).supported) return how; } catch {}
    }
    return null;
  }

  // Lets the page breathe between frames. Timers are held back to once a second when the page is out of sight; messages aren't.
  const breathe = () => new Promise((go) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); go(); }; c.port2.postMessage(0); });

  /** Draws `from` to `to` with `paint(seconds)`, a frame at a time, however long that takes. -> an mp4, or null if `signal` said stop. */
  async function make({ canvas, paint, from, to, how, signal, progress = () => {} }) {
    const total = Math.max(1, Math.round((to - from) * FPS)), step = 1e6 / FPS, frames = [], data = [];
    let setup = null, colour = null, broke = null;
    const encoder = new VideoEncoder({
      output(chunk, about) {
        const c = about && about.decoderConfig;
        if (c && c.description) { const d = c.description; setup = new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d.slice(0)); colour = c.colorSpace; }
        const bytes = new Uint8Array(chunk.byteLength);
        chunk.copyTo(bytes); data.push(bytes);
        frames.push({ size: bytes.length, key: chunk.type === "key", at: Math.round(chunk.timestamp / step) });
      },
      error(e) { broke = e; },
    });
    try {
      encoder.configure(how);
      for (let i = 0; i < total; i++) {
        if (signal && signal.aborted) return null;
        paint(from + i / FPS);
        const frame = new VideoFrame(canvas, { timestamp: Math.round(i * step), duration: Math.round(step) });
        try { encoder.encode(frame, { keyFrame: i % (FPS * 2) === 0 }); } finally { frame.close(); }
        progress((i + 1) / total);
        do { await breathe(); if (broke) throw broke; } while (encoder.encodeQueueSize > 3 && !(signal && signal.aborted));
      }
      await encoder.flush();
      if (broke) throw broke;
      if (!setup || frames.length !== total) throw new Error("The encoder lost some frames");
      return new Blob([wrap(frames, { width: how.width, height: how.height, fps: FPS, setup, colour }), ...data], { type: "video/mp4" });
    } finally { if (encoder.state !== "closed") encoder.close(); }
  }

  const api = { WIDE, HIGH, FPS, span, wrap, able, make };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Clip = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
