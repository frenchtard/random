// What's different on a computer: a window of its own that fills the screen, and a lot more pixels to paint.
(function (root) {
  "use strict";

  /** Whether this is a computer. Phones that have been given a mouse still say what they are. */
  const is = (media, agent) => media("(hover: hover) and (pointer: fine)").matches && !/iPhone|iPad|iPod|Android/.test(agent);

  /** The same, for the page this is running on. */
  const here = () => typeof root.matchMedia === "function" && is((q) => root.matchMedia(q), root.navigator.userAgent);

  /** Filling the screen. Browsers only allow it on a click or a key, so in the installed app the first click anywhere on the show does it.
   *  Two clicks go in or out. Once somebody has left, single clicks leave them be. `busy()`: a click now means something else. */
  function curtain({ page, stage, app, busy, onchange, now = () => performance.now() }) {
    let left = false, since = -1e9;
    const enter = () => { since = now(); Promise.resolve(page.documentElement.requestFullscreen()).catch(() => {}); };
    const toggle = () => (page.fullscreenElement ? page.exitFullscreen() : enter());
    page.addEventListener("fullscreenchange", () => { const full = Boolean(page.fullscreenElement); if (!full) left = true; onchange(full); });
    if (page.fullscreenEnabled) {
      stage.addEventListener("click", () => { if (app && !left && !page.fullscreenElement && !busy()) enter(); }, true);
      stage.addEventListener("dblclick", () => { if (now() - since > 700 && !busy()) toggle(); });
    }
    return { toggle };
  }

  /** The next step down in sharpness, for a picture `w` by `h` that's too much work at `dpr`. It never goes below about 1080p, or below 1 where that's already less. */
  const least = (w, h) => Math.min(1, Math.sqrt((1920 * 1080) / (w * h)));
  function lighter(dpr, w, h) {
    if (dpr > 1.5) return 1.5;
    if (dpr > 1) return 1;
    return Math.min(dpr, Math.max(dpr * 0.75, least(w, h)));
  }

  /** Whether to let the screens go to sleep: a few minutes after the music stops, they may. `playing` is asked every so often. */
  function drowsy(after = 300) { let still = null; return (playing, at) => { if (playing) still = null; else if (still === null) still = at; return still !== null && at - still >= after; }; }

  /** How to install it by hand, for when the browser doesn't offer to. */
  function steps(agent) {
    if (/Edg\//.test(agent)) return ["Open Edge's \u2026 menu, at the top right.", "Choose More tools, then Apps, then Install this site as an app.", "Tick the desktop shortcut when Edge asks, then open Big lyrics from there."];
    if (/Chrome\//.test(agent) && !/OPR\/|Vivaldi|YaBrowser/.test(agent)) return ["Open the \u22ee menu, at the top right.", "Choose Cast, save and share, then Install page as app. If it says Open in Big lyrics instead, it's already installed.", "Open Big lyrics from its new shortcut."];
    return ["Open this page in Edge or Chrome. This browser may not be able to give it a window of its own.", "Press Install there.", "Open Big lyrics from its new shortcut and connect Spotify. This browser's sign-in doesn't come along, so have your client ID ready."];
  }

  const api = { is, here, steps, curtain, lighter, least, drowsy };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Desk = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
