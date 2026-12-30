# The room with the moving floor

What "Virtual Insanity" is set in. It's a new room built after the one in the video, not a copy of its pictures.

- `left`, `back`, `over`, `ceiling`, `floor`: the surfaces, with their light already on them. `make/room.py` builds the room in [Blender](https://www.blender.org), works out how the light bounces around, and stores it. The right side is the left one mirrored.
- `letters.bin`: every letter as a solid shape, from the Anybody typeface in `vendor/fonts/`. `make/letters.py` stores each outline at the narrowest and the widest the font goes, so the page can give a letter any width in between, at any moment.
- `sofa.bin`: the sofa and the armchair, from `make/sofa.py`, with how dark each fold is.

`songs/insanity.js` puts them together with WebGL. The hat is made there too, and so are the shadows, the reflections and the flood. Without WebGL the words are shown as plain lettering.

To make them again, with Python 3.13 and `bpy`, `numpy`, `scipy`, `pillow`, `fonttools`, `brotli` and `mapbox_earcut` installed, run from this folder:

```
python make/room.py . 220
python make/letters.py letters.bin ../vendor/fonts/
python make/sofa.py sofa.bin
```
