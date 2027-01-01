# Encore integration

Encore gives the dynamic renderer one environment per song. The director keeps the scene order and the original word timing. The art ships with the branch, with no external assets, player controls or new dependencies.

## Trying it

This branch keeps Encore off by default, as in #70. Serve the app over localhost or HTTPS. Append `?encore=1` to the player URL for the live worker or `?encore=sync` for the same optimized painters on the main thread. Remove the parameter for the stock player.

Load a timed song. Pick Pop, Heartbroken and Widescreen. Seek across a fast passage. The glass should keep moving when a panel turns, a landscape opens up or the stage floor catches the light. Try the same passage with Genre default to check that the old rain does not run underneath the new rain.

On the existing `Show.create(canvas)` instance, call `setEncore(0)` for the stock renderer and `setEncore(.86)` for the trial mix. Hold the same timestamp and repaint when `show.version` changes to include the first worker result. The setting is per renderer, in memory, and independent of genre, vibe and Look. Switching it does not call the director. Reduced motion, disabled vibes, Hopeful's world and tailored songs retain their existing paths.

## Keeping the layers separate

- `encore-art.js` contains the nine procedural environments. Only the active family allocates textures. The art receives absolute song time and a separate signal for phrase progress, accents, holds and energy.
- `encore-worker.js` draws on an OffscreenCanvas and transfers the finished bitmap and contrast samples. One job can run and only the newest pending time is kept. The words carry on while the environment warms up, and its first picture fades in over half a second. Under load it may repeat the last picture and skip intermediate times. Every finished picture is shown, even one that's late, and the last one holds after a rewind, a jump, a resize or a timing edit until the right one arrives, so the background never blinks off in the middle of a song.
- `encore.js` keeps the original playback limits of 1280 pixels on the long edge and 60 updates per second. It closes replaced bitmaps. Blocked or unavailable workers use the synchronous renderer with the existing 900-pixel, 30 Hz fallback on a struggling device. A clip always renders its exact time synchronously, with up to 1600 pixels for sharp export. Both halves of a wipe use the same picture. The first frame supplies brightness bounds to `most()` for text contrast.
- `show.js` resolves the visible shot before sampling the atmosphere, including an outgoing note that lasts past the scheduled cut. It keeps existing genre and Look scenery and suppresses a duplicate native vibe backdrop. The existing camera, transitions and finishing passes remain in place.
- The main page still loads the two original scripts. Keep the new worker in the service worker's `CORE` list for offline playback. The art-only commit can be taken separately. The second commit adds the opt-in player integration.

## Adding a scene

If the shared backdrop is visible, register the scene in `Encore.ground`. If it paints an opaque surface, put the call after filling that surface and before painting the words. An existing canvas clip also works.

```js
g.fillStyle = paper;
g.fillRect(x, y, w, h);
env.encore?.(g, "tile", paper, [x, y, w, h]);
// Draw live lettering here.
```

The rectangle is local to the painter. The image stays in screen space behind it. Use `floor` for reflection, `mist` for low contrast or `hall` for a stronger reveal. The video wall's `cell` uses centre coordinates. A moving texture belongs in the runtime paint function so a cached sheet cannot freeze it. Keep the optional call safe when Encore is absent.

## Checks for integration

Run `node --test`. The planner tests cover registration of all dynamic scenes, portrait and landscape artwork, a held cut, a wipe, a backward seek and the bypasses. The worker tests cover queue bounds, a slow worker, seeks and resizes, timing edits, disposal, fallback, missing vibes and exact clip time.

In headless Edge at 2560 × 1440, fast Pop across nine vibes, 3,888 timed calls per version after warm-up, mean main-thread `show.paint` time went from 0.76 ms (a463bf0 with Encore enabled) to 0.18 ms (worker). Browser callbacks averaged about 174 per second either way. The worker delivered about 53–60 background frames per second. These numbers measure main-thread cost and callback cadence. They exclude startup and do not measure display latency or Spotify playback.

With GPU acceleration disabled, an additional 1440p run through four to five seconds of rapid scene changes went from 8.6 to 22.2 browser frames/s for Heartbroken and 14.1 to 25.7 for Party. The worker delivered 8.6 and 12.4 new backgrounds/s respectively. The main thread can run ahead of the art. Software rendering still struggles. In accelerated runs the first Heartbroken passage had occasional gaps over 100 ms even with Encore off. Check cold starts separately from steady playback.

The original and optimized painters matched in 288 same-canvas CPU comparisons across nine vibes, four frame sizes and eight timestamps including a rewind. OffscreenCanvas showed small rasterization differences from a page canvas. Running the original painters in that same worker gave the same difference counts and errors across 144 comparisons.

A browser pass forced 142 scene types at 1280 × 720 and 390 × 844 with Heartbroken. Each showed a pixel difference in at least one sampled frame. A separate comparison used an eight-line synthetic passage with 14 genres, nine vibes, two timing densities and two Look settings. Across 504 plans the scene IDs and timings matched with Encore on and off, and all 4,032 shot midpoints sampled the artwork. These are coverage checks. Some materials deliberately show the effect very faintly.

Before release, check sustained playback on a 1440p monitor and a real phone, especially the first frame after a vibe change, rapid transitions and a long clip export. Check thin light type against bright scenery and repeated choruses with real cover palettes. Keep new visual variants separate from this integration.
