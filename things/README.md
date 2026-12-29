# Her things, and his

The objects in "Taking What's Not Yours". They're 3D models, not photos.

`make/render.py` builds each one out of simple solids: a lighter (shut, and `lit`), a book, a record, a ring, a jewellery box, an ashtray with a Colosseum of cigarettes, a pillow, a box of lentils, a carton, keys, a mug and a tape. The pillow is pumped up by the same cloth simulation as the foil balloons. [Blender](https://www.blender.org) then renders every object twice, once with only the left lamp on and once with only the right.

Each file here holds both pictures side by side, in grey. `songs/taking.js` dyes the left one pink and the right one blue and adds them together, so either lamp can swing or go out while the song plays.

The `-shape` files say which way each bit of the surface faces and how near it is. With those the page can turn an object up to about 25 degrees and light it again as it goes, using WebGL. Without WebGL the objects stay flat.

To make them again, with Python 3.13 and `bpy`, `numpy`, `scipy` and `pillow` installed, run from this folder:

```
python make/render.py 900 90 renders lighter lit book record ring jewels ruin pillow lentils carton keys mug tape
python make/pack.py renders
RELIEF=1 python make/render.py 900 1 shapes lighter lit book record ring jewels ruin pillow lentils carton keys mug tape
python make/pack.py renders shapes
```
