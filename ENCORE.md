# Encore integration

Encore gives the dynamic renderer one environment per song. The director keeps the scene order and the original word timing. The art ships with the branch, with no external assets, player controls or new dependencies.

## Trying it

Load a timed song in the normal app. Pick Pop, Heartbroken and Widescreen. Seek across a fast passage. The glass should keep moving when a panel turns, a landscape opens up or the stage floor catches the light. Try the same passage with Genre default to check that the old rain does not run underneath the new rain.

On the existing `Show.create(canvas)` instance, call `setEncore(0)` to return to the original renderer and `setEncore(.86)` to restore the default. Repaint at the same timestamp for a direct comparison. The setting is per renderer, in memory, and independent of genre, vibe and Look. Switching it does not call the director. Reduced motion, disabled vibes, Hopeful's world and tailored songs retain their existing paths.

## Keeping the layers separate

- `encore-art.js` contains the nine procedural environments. Only the active family allocates textures. The art receives absolute song time and a separate signal for phrase progress, accents, holds and energy.
- `encore.js` renders one shared image per paint, capped at 1280 pixels on its long edge in playback or 1600 in sharp export. In playback it's redrawn at most 60 times a second. Once the app has noticed that it can't keep up, that becomes 30 times and 900 pixels, even on a screen where the text can't be softened any further. Before it goes on a surface, `most()` works out how much of it the lettering there can take, from the darkest and lightest parts of the picture's first frame. Live text keeps the renderer's resolution. Both halves of a wipe sample the same image.
- `show.js` resolves the visible shot before sampling the atmosphere, including an outgoing note that lasts past the scheduled cut. It keeps existing genre and Look scenery and suppresses a duplicate native vibe backdrop. The existing camera, transitions and finishing passes remain in place.
- `index.html` and the service worker's `CORE` list load both files. Keep them together when resolving conflicts with changes to the player.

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

Run `node --test`. The planner tests cover registration of all dynamic scenes, portrait and landscape artwork, a held cut, a wipe, a backward seek and the bypasses.

A browser pass forced 142 scene types at 1280 × 720 and 390 × 844 with Heartbroken. Each showed a pixel difference in at least one sampled frame. A separate comparison used an eight-line synthetic passage with 14 genres, nine vibes, two timing densities and two Look settings. Across 504 plans the scene IDs and timings matched with Encore on and off, and all 4,032 shot midpoints sampled the artwork. These are coverage checks. Some materials deliberately show the effect very faintly.

Before release, check sustained playback on a 1440p monitor and a real phone, especially the first frame after a vibe change, rapid transitions and a long clip export. Check thin light type against bright scenery and repeated choruses with real cover palettes. Keep new visual variants separate from this integration.
