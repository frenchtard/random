# Heartbroken · first procedural environments

These scripts implement the [proposed system interface in #45](https://github.com/frenchtard/random/issues/45#issuecomment-8291684751). They are staged for the director. The player still behaves as it did before this branch. The only change to an existing player file is the offline asset list in `sw.js`.

## What to choose

| Environment | Motifs | Motion | Matching transition |
| --- | --- | --- | --- |
| `night-bus` | City, bridge, tunnel | Passing lights behind wet glass, mist and gathering rivulets | `passing-light` |
| `overcast-coast` | Headland, spit, cove | Storm, surf, birds and a distant beacon | `backwash` |
| `fading-afternoon` | Lunaria, teacup, poppies | Branch shadows, curtain folds, dust and fading light | `venetian` |

These are six separate registrations. The pairings are starting points. Keep the environment alive across cuts and change how much is happening within it. Keep the light slot independent for shared lighting changes. Reflections, cast shadows and the beacon already belong to the environment.

Use one stable song seed. Increment `identity.take` for a remix. Each environment cycles through three compositions before returning to the first, with independent variation in the layout, material or motion on each take. The painter never uses a playback clock, frame counter or global random generator.

## Wiring for Claude

1. Load `systems/heartbroken.js` first. The other scripts call `Show.system(definition)` when loaded. In the art worker expose a minimal registry with this method and import the environment scripts. Load the transition scripts where the live type is drawn. Send the chosen ID and serializable inputs to the worker. Keep the registry and its functions local.
2. Select these for ordinary songs with vibe ID `sad`. An empty `genres` list means unrestricted. Exclude bespoke songs, Hopeful and disabled vibes upstream. Select **one** backdrop. Keep the previous Encore painter available as a fallback.
3. Call `make(kit, identity)` once per song and take. The sole kit dependency is `board(width, height)`, returning a 2D canvas. Call `warm(W, H, budget)` in the worker before the first cue when possible. Warm-up builds textures synchronously. A change between 1600 × 900 and 900 × 1600 rebuilds the active set. Call `drop()` on replacement.
4. Use the existing Encore transform. Pass absolute song seconds and the current section to `paint(g, W, H, t, signal, section)`. Keep full live type separate. Pass `clear` as [x, y, width, height] in painter coordinates and optional `inkDark` for dark text. The local light adjustment is a first pass. Keep the player's contrast checks.
5. The proposed signal works. Optional `storm` from 0 to 1 controls weather or breeze. A continuous envelope across sections works best, with a quiet bridge and a peak on the return. Without it, section kind, level and progress drive the intensity. Budget 2 is full, 1 uses fewer moving layers or details, 0 freezes the complete environment at a repeatable time. For a changing text region over a still, adjust contrast at composition time.
6. Call `cut(g, before, after, progress, signal)` on the live foreground only. Each callback draws into the supplied context without clearing it. Set `signal.frame` to [width, height] in the current drawing coordinates if they differ from the canvas backing size. Budget 0 cuts directly.

## Verification

Run `node --test test/heartbroken.test.js` and `node --test`. The tests cover the drawing contract, pause and rewind, warm versus cold starts, both orientations, all three budgets, teardown and transitions. They use a canvas stand-in. Check actual compositing and frame pacing in a browser before enabling these in the player.

Use the same eight lines and timings for all three worlds. Revisit the same time after seeking and after a remix round trip. Compare text against the brightest cloud break, the sunlit curtain and passing headlights. Test cold starts separately from steady playback. The standalone study supplies example lettering and section timing. The production director still chooses the live lettering, layout and section boundaries.
