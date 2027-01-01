# Window Seat

A 39-second silent motion study for mthu’s *it’s like i’m not even here (sped-up)*. Made for Sof’s review. No audio, Spotify requests, lyric data, or track timings. The text is a short original stand-in written for this study.

Open `window-seat.html` in a recent browser. The player runs offline, including the embedded Instrument Serif font. A first visit computes the terrain and skies locally. The film waits at a cut if the next view is still being prepared.

- Space plays or pauses. The arrow keys move one second, or four with Shift. Click the film to pause.
- F expands the film. P changes the camera between 16:9 and 9:16. V hides all the text.
- The shot menu jumps to a representative still while paused. Editing pauses playback. Enter replays the line. Edits live only in this tab.
- Save MP4 requests a silent 30 fps AVC export of the selected orientation and current wording after all six landscape plates have loaded. It requires a working WebCodecs encoder. This path remains unverified with a real encoder.

## What to watch

In the rain, catch the faint warm line in the window. It is the same carriage light that returns in the tunnel. After the field, the foreground falls away over an alpine lake. The look towards an absent travel companion is completed by the reflection. The tunnel and the whole first coastal view are deliberately wordless. The birds carry the eye up. At twilight the glass and the lights return.

## Drawing contract

`makeWindowSeat(board)` accepts a canvas factory. The six `createPlate(k,height)` results are stored at the corresponding shot indices in `cache`. Index 3 uses the reflected carriage. The inline worker computes atmospheric noise and depth-swept terrain once per plate. A smaller main-thread fallback is available. The visible frame uses Canvas 2D with layered parallax, moving water and per-depth field projection.

`draw(canvas,seconds,words,show)` establishes units of one frame height, origin at the top centre. The render order is `art(g,t,aspect)`, `lyrics(g,t,aspect,words)`, then `near(g,t,aspect)` for the moving foreground and glass. Text is laid out live. Every seek recomputes the motion from time and fixed seeds. Playback and export use the same draw path. Character timing and real phrasing are outside this prototype.

## Scope and checks

This folder is isolated from the app. No production song, shared renderer, manual timing, service worker, or registry changes.

Inspected sampled widescreen and phone frames with a JavaScript software rasterizer. Checked cue boundaries, text bounds, hidden text, repeated seeks and the light change on leaving the tunnel. Exercised player controls, worker progress, fallback and MP4 sample tables with test doubles. These checks do not establish native browser performance, hardware encoding, or Spotify synchronization.

For a real browser pass, let the first view load, seek from 20.5 seconds back to 16.3, play across 19.5, switch orientation, and repeat the crossing with text hidden. Also check the end at 39 seconds and replay from the beginning. On hardware, measure frame pacing through the field and the first cold start.
