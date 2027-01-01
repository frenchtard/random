# Window Seat · Closer reflection

Fourth study. [Previous framing](https://github.com/frenchtard/random/tree/c4201ed683c1d65bee0747849ff572c7463b9ccd/test/mthu). Press **R** or **↻ Tunnel** for the approach from 13.45 s. The [angled reflection](https://github.com/frenchtard/random/tree/bc43f04f6964768e169a2d9f213b8fcfee13d4d3/test/mthu) and the [first study](https://github.com/frenchtard/random/tree/3ecc1224e5fbce506b6e831fddab7f7d736b00b7/test/mthu) remain available for comparison.

A 39-second silent motion study for mthu’s *it’s like i’m not even here (sped-up)*. Made for Sof’s review. No audio, Spotify requests, lyric data, or track timings. The text is a short original stand-in written for this study.

Open `window-seat.html` in a recent browser. The player runs offline, including the embedded Instrument Serif font. A first visit computes the terrain and skies locally. The film waits at a cut if the next view is still being prepared.

- Space plays or pauses. The arrow keys move one second, or four with Shift. Click the film to pause.
- F expands the film. P changes the camera between 16:9 and 9:16. V hides all the text.
- The shot menu jumps to a representative still while paused. Editing pauses playback. Enter replays the line. Edits live only in this tab.
- Save MP4 requests a silent 30 fps AVC export of the selected orientation and current wording when the landscape plates and cabin are ready. It requires a working WebCodecs encoder. This path remains unverified with a real encoder.

## What to watch

In the rain, catch the faint warm line in the window. It is the same carriage light that returns in the tunnel. After the field, the foreground falls away over an alpine lake. The look towards an absent travel companion is completed by the reflection. The tunnel and the whole first coastal view are deliberately wordless. The birds carry the eye up. At twilight the glass and the lights return.

## Drawing contract

`makeWindowSeat(board)` accepts a canvas factory. The seven `createPlate(k,height)` results are stored at the corresponding shot indices in `cache`. Index 3 holds the reflected carriage. The first frame waits for the cabin and its own plate. The inline worker computes atmospheric noise and depth-swept terrain once per plate. A smaller main-thread fallback is available. The visible frame uses Canvas 2D with layered parallax, moving water and per-depth field projection.

`draw(canvas,seconds,words,show)` establishes units of one frame height, origin at the top centre. The render order is `art(g,t,aspect)`, `lyrics(g,t,aspect,words)`, then `near(g,t,aspect)` for the moving foreground and glass. Text is laid out live. Every seek recomputes the motion from time and fixed seeds. Playback and export use the same draw path. Character timing and real phrasing are outside this prototype.

## Glass and orientation

The train moves to screen right. Reflecting across a side window reverses depth, preserving the direction of travel. The catenary, mountains and tunnel lights move to the left. The seat backs lean left and the seat cushions extend right.

The cabin is an orthographic side elevation of the same lofted seat repeated at equal intervals. Every seat shares a common floor, recline, depth, scale and orientation. The source plate has three evenly spaced seats and matching lights. At 16:9 the reflection is magnified by 18.5% around a point 37.5% down the glass. The two outer seats run off opposite edges while the centre cushion stays in view. This adjustment tapers to zero in portrait. The world outside the window keeps the same camera. Depth still determines surface visibility, and the materials, seams and light falloff keep their volume. The worker bakes the secondary reflection, fabric and soft highlights once. Each frame composites the cabin with screen blending, small viewpoint shifts and separate passing light. During the approach, the edge of the tunnel masks the stronger reflection. Outside, bright areas wash it away. The scenery, original stand-ins and seven timing intervals are unchanged.

## Scope and checks

This folder is isolated from the app. No production song, shared renderer, manual timing, service worker, or registry changes.

Verified equal horizontal offsets, identical vertical placement and identical depth for all 16,192 corresponding vertices on each seat. Inspected sampled widescreen and phone frames with a JavaScript software rasterizer. Checked cue boundaries, text bounds, hidden text, repeated seeks and the light change on leaving the tunnel. Exercised player controls, worker progress, the cabin’s image-data and fallback paths, the tunnel replay button and MP4 sample tables with test doubles. These checks do not establish native browser performance, hardware encoding, or Spotify synchronization.

For a real browser pass, let the first view load, seek from 20.5 seconds back to 16.3, play across 19.5, switch orientation, and repeat the crossing with text hidden. Also check the end at 39 seconds and replay from the beginning. On hardware, measure frame pacing through the field and the first cold start.
