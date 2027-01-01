"use strict";
const { test } = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const Desk = require("../desk.js");

/** A page just real enough to go full screen and back. */
function room({ app = true, busy = () => false } = {}) {
  const on = {}, listen = (type, go) => (on[type] = go), clock = { now: 0 };
  const page = { fullscreenElement: null, fullscreenEnabled: true, documentElement: { requestFullscreen() { page.fullscreenElement = this; on.fullscreenchange(); return Promise.resolve(); } }, exitFullscreen() { page.fullscreenElement = null; on.fullscreenchange(); return Promise.resolve(); }, addEventListener: listen };
  const seen = [];
  Desk.curtain({ page, stage: { addEventListener: listen }, app, busy, onchange: (full) => seen.push(full), now: () => clock.now });
  return { page, seen, clock, click: () => on.click({}), twice: () => on.dblclick({}), leave: () => page.exitFullscreen(), get full() { return Boolean(page.fullscreenElement); } };
}

test("in the installed app the first click on the show fills the screen", () => {
  const r = room(); r.click(); assert.equal(r.full, true); assert.deepEqual(r.seen, [true]);
});
test("in an ordinary tab a click leaves things alone, and a double click fills the screen", () => {
  const r = room({ app: false }); r.click(); assert.equal(r.full, false); r.twice(); assert.equal(r.full, true);
});
test("a double click to get in doesn't throw you straight out again", () => {
  const r = room(); r.click(); r.clock.now = 200; r.click(); r.twice(); assert.equal(r.full, true);
  r.clock.now = 5000; r.twice(); assert.equal(r.full, false);
});
test("whoever leaves full screen isn't dragged back by the next click", () => {
  const r = room(); r.click(); r.leave(); r.clock.now = 9000; r.click(); assert.equal(r.full, false); r.twice(); assert.equal(r.full, true);
});
test("a click that only closes the panel doesn't fill the screen", () => {
  let open = true; const r = room({ busy: () => open }); r.click(); assert.equal(r.full, false); open = false; r.click(); assert.equal(r.full, true);
});

test("a computer is a mouse without a touchscreen in charge, whatever its size", () => {
  const on = (...yes) => (q) => ({ matches: yes.includes(q) });
  assert.equal(Desk.is(on("(hover: hover) and (pointer: fine)"), "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), true);
  assert.equal(Desk.is(on(), "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"), false);
  assert.equal(Desk.is(on("(hover: hover) and (pointer: fine)"), "Mozilla/5.0 (Linux; Android 15) Mobile"), false);
});

test("installing is explained for the browser you're in, and one that can't do it points to one that can", () => {
  const chrome = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
  assert.match(Desk.steps(chrome).join(" "), /Cast, save and share.*Install page as app/);
  assert.match(Desk.steps(chrome + " Edg/143.0.0.0").join(" "), /More tools.*Apps.*Install this site as an app/);
  for (const other of [chrome + " OPR/127.0.0.0", "Mozilla/5.0 (Windows NT 10.0; rv:146.0) Gecko/20100101 Firefox/146.0"]) assert.match(Desk.steps(other)[0], /Edge or Chrome/);
});

test("a slower machine draws fewer pixels, all the way down to 1080p and no further", () => {
  const down = (dpr, w, h) => { const all = []; for (let i = 0; i < 9; i++) { const next = Desk.lighter(dpr, w, h); if (next === dpr) break; all.push(dpr = next); } return all; };
  assert.deepEqual(down(1, 2560, 1440), [0.75]); // 1920 x 1080
  assert.deepEqual(down(2, 390, 844), [1.5, 1]); // phones: as before
  assert.deepEqual(down(1, 1920, 1080), []);
  const big = down(2, 2560, 1440); assert.deepEqual(big.slice(0, 2), [1.5, 1]); assert.equal(big.at(-1), 0.75);
  const fourK = down(1, 3840, 2160); assert.equal(fourK.at(-1) * 3840, 1920);
});

test("it's loaded and kept for offline", () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  for (const f of ["desk.js", "scenes/widths.js"]) { assert.ok(read("index.html").includes(`src="${f}"`), f); assert.ok(read("sw.js").includes(`"${f}"`), f); }
});

test("the screens may sleep five minutes after the music stops, and not while it plays", () => {
  const rest = Desk.drowsy();
  assert.equal(rest(true, 0), false); assert.equal(rest(false, 10), false); assert.equal(rest(false, 300), false); assert.equal(rest(false, 310), true);
  assert.equal(rest(true, 320), false); assert.equal(rest(false, 330), false); assert.equal(rest(false, 629), false); assert.equal(rest(false, 630), true);
});

test("every key written on a button is the key that does it", () => {
  const [page, app, studio] = ["index.html", "app.js", "studio.js"].map((f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8"));
  // The Studio covers the rest of the page while it's open, and has keys of its own.
  const own = /<dialog id="studio"[\s\S]*?<\/dialog>/.exec(page)[0], html = page.replace(own, "");
  const inside = [...own.matchAll(/data-key="([^"]+)"/g)].map(([, key]) => (key === "Space" ? " " : key.toLowerCase())); assert.deepEqual(inside, [" ", "l"]);
  for (const key of inside) assert.ok(studio.includes(`key === "${key}"`), key);
  const keys = [...html.matchAll(/data-key="(.)"/g)]; assert.equal(keys.length, 10);
  for (const [, key] of keys) assert.ok(app.includes(`e.key === "${key}"`) || app.includes(`e.key === "${key.toLowerCase()}"`), key);
});
