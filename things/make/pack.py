"""Crop the renders and save each as a WebP: the pink lamp's picture on the left, the blue lamp's on the right, in grey."""
import glob, os, sys
import numpy as np
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
src, out = sys.argv[1], os.path.dirname(here)
bright = lambda x: np.clip(np.log1p(5 * np.maximum(x, 0)) / np.log1p(9), 0, 1)
# Polished metal mostly reflects the dark, so it needs more light.
LIFT = {"ring": 2.6, "keys": 1.5, "jewels": 1.2}
total = 0
for f in sorted(glob.glob(src + "/*.npz")):
    v = np.load(f)
    a, b, alpha = (v[k].astype(float) for k in ("a", "b", "al"))
    lift = LIFT.get(os.path.basename(f)[:-4], 1)
    a, b = a * lift, b * lift
    ys, xs = np.where(alpha.max(1) > 0.02)[0], np.where(alpha.max(0) > 0.02)[0]
    y0, y1, x0, x1 = max(ys[0] - 3, 0), ys[-1] + 4, max(xs[0] - 3, 0), xs[-1] + 4
    grey = np.hstack([bright(a)[y0:y1, x0:x1], bright(b)[y0:y1, x0:x1]])
    al = np.hstack([alpha[y0:y1, x0:x1]] * 2)
    px = (np.dstack([grey] * 3 + [np.clip(al, 0, 1)]) * 255).round().astype("u1")
    name = f"{out}/{os.path.basename(f)[:-4]}.webp"
    Image.fromarray(px, "RGBA").save(name, quality=84, alpha_quality=90, method=6)
    total += os.path.getsize(name)
    print(os.path.basename(name), grey.shape[1] // 2, grey.shape[0], os.path.getsize(name) // 1024, "KB")
print(total // 1024, "KB")
