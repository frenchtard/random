# Foil balloons

The hearts and letters in "No Other Heart". They're 3D models, not photos.

Each one is two flat sheets of foil, cut to shape and welded round the edge. A small simulation pumps them up; the foil can hardly stretch, so it creases by itself. Some hearts then have air let out again. [Blender](https://www.blender.org) renders them in silver, and `songs/heart.js` dyes them.

- `heart-0` to `heart-12`: a full heart turning, 6 degrees at a time. `heart-6` faces you.
- `heart-soft`, `heart-limp`, `heart-flat`: less and less air.
- `heart-over`: upside down, turned back so it lines up with the others.
- `heart-huge`: `heart-6`, larger.
- `a` to `z` and `cap-h`: letters in Shrikhand, three views each.

To make them again, with Python 3.13 and `bpy`, `numpy`, `scipy`, `pillow`, `fonttools`, `brotli` and `shapely` installed, run from this folder:

```
cd make
python gen_heart.py full
for k in 1 3 4; do python gen_heart.py air$k; done
python rend_heart.py $(for y in 0 6 12 18 24 30 36 -6 -12 -18 -24 -30 -36; do echo 8,$y,0,600; done) a1,0,0,600 a3,0,0,600 a4,0,0,600 8,0,180,600 8,0,0,1300
python gen_letters.py a b c d e f g h i j k l m n o p q r s t u v w x y z H
python pack.py
```
