# Foil balloons

The hearts and letters of the first "No Other Heart" film. The current one builds its own shapes, so the app doesn't load these any more; they're kept in case that film comes back. They're 3D models, not photos, and were drawn live, so they could turn, fill, sag and quiver.

A small simulation pumps up two flat sheets of foil, cut to shape and welded round the edge. The foil can hardly stretch, so it puckers along the rounded edges, as it should. Wherever the outline bends inwards it also bunches up into an ugly knot, so there `make/puff.py` uses one clean, smooth surface instead.

`foil.bin` holds all of it, squeezed with deflate:

- the heart in four poses, from full to nearly empty (the page blends between them), and the same with far fewer corners, for crowds and shadows
- the letters `a` to `z` and `H`, in Shrikhand
- for every corner, how sheltered it is, so creases are darker

The silver was worked out in the page: it reflected a make-believe photographer's studio, and was then dyed. Without WebGL there were plain hearts and letters.

To make it again, with Python 3.13 and `bpy`, `numpy`, `scipy`, `fonttools`, `brotli` and `shapely` installed, run from this folder:

```
cd make
for j in body a b c small; do python gen_heart.py $j; done
python gen_letters.py a b c d e f g h i j k l m n o p q r s t u v w x y z H
python pack.py shade '*' '+' a b c d e f g h i j k l m n o p q r s t u v w x y z H
python pack.py all
```
