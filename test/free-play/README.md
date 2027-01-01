# Free Play

A silent 30-second experiment for shared Big Lyrics rendering. One energetic family for testing art direction and phrase-driven casting. This directory is isolated from the app, its service worker, song files and timing data.

## Watch

From the repository root run `python3 -m http.server 8888 --bind 127.0.0.1`, then open [the player](http://127.0.0.1:8888/test/free-play/). If the installed app controls that origin, use a fresh local port.

* **A** shows the checkout's shared renderer. **B** shows Free Play. **D** shows both, with the original on top or on the left. All three views share the same transport.
* Use **Space**, the timeline or the chapter menu. Left and right move half a second. Hold Shift to move by three seconds instead. **F** fills the screen and **P** flips the layout.
* Choose **Tuesday** or edit eight lines and apply them. Each sample has an invented phrase grid. Edits redistribute the words within those phrases. There is no music, Spotify clock, album artwork, custom song script or inferred genre input.
* Less motion starts enabled and paused if the browser reports a reduced motion preference. The MP4 button attempts a silent 1080p H.264 export of Free Play in browsers with compatible WebCodecs.

## Design

The chrome ball hits between words, the prize claw carries a held word and the reels advance with each new word. The highway, record, bumper and neon sign change the scale, type material and movement. The bumper counts the words so far. The ticket prints marks from the earlier word lengths and onsets. Play through the last line after an edit and compare the punches.

`renderer.js` gets a canvas factory. `direct(lines)` takes timed phrases, copies their words and assigns machines by scoring cadence, length, sustained endings, repeats and position. A small assignment search uses one of each before reuse in this eight-line study. This is a deliberate demonstration constraint. A full song should let the existing Mind and Director choose a family, allow breathing room and bring back motifs. The arcade is a poor fit for a hushed verse.

`frame(canvas, shots, seconds, reducedMotion)` is absolute-time based. `view` paints the whole composition. `art(g, frame)` and `lyrics(g, frame)` operate in centred coordinates with 600 units on the short side. The pinball gets a foreground pass. Live text provides the shapes and the temporary relief mask. The helper `cues` is only for the two sample transports.

## Comparison

`reference.html` loads the repository's rendering scripts, in page order, in an isolated frame. It drives Show directly with a cloned anonymous song, the generic pop fallback and the same timing data. It does not launch the app, account or audio helpers. The frame keeps desktop scene eligibility on a large fine-pointer display. Viewport and device capabilities can affect the result. The separate offline HTML embeds those same scripts from `0627bfee0faa27709f5bbda99e671d441e1c230d` and supplies local font data directly.

## Checks

Run `node --test test/free-play/renderer.test.js` for the planner, spelling, timing boundaries and seek checks. Run `node --test` for the repository suite. Inspect the canvas in both orientations, including the first word on every reel, the highway at sunset, the claw during a long hold and the last ticket after rewinding. Browser pacing, actual H.264 encoding and Spotify sync require separate verification.
