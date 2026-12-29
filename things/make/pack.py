"""Crop the renders and save each as a WebP: the pink lamp's picture on the left, the blue lamp's on the right, in grey.
With a second folder (RELIEF=1 renders) it saves each one's shape instead, as three greys side by side: which way the
surface faces across, which way it faces up, and how near it is."""
import glob, os, sys
import numpy as np
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
src, out = sys.argv[1], os.path.dirname(here)
bright = lambda x: np.clip(np.log1p(5 * np.maximum(x, 0)) / np.log1p(9), 0, 1)
# Polished metal mostly reflects the dark, so it needs more light.
LIFT = {"ring": 2.6, "keys": 1.5, "jewels": 1.2}
REACH = 2.7  # what black to white covers in the "how near" picture, in Blender units
total = 0
if len(sys.argv) > 2:
    for f in sorted(glob.glob(src + "/*.npz")):
        name = os.path.basename(f)[:-4]
        alpha, rel = np.load(f)["al"].astype(float), np.load(f"{sys.argv[2]}/{name}-relief.npz")
        ys, xs = np.where(alpha.max(1) > 0.02)[0], np.where(alpha.max(0) > 0.02)[0]
        y0, y1, x0, x1 = max(ys[0] - 3, 0), ys[-1] + 4, max(xs[0] - 3, 0), xs[-1] + 4
        v, known = rel["v"].astype(float), rel["al"].astype(float) > 0.9
        z = v[..., 2] * 5 + 5
        v[..., 2] = 0.5 - (z - (z[known].min() + z[known].max()) / 2) / REACH
        # Carry the edges outwards, so nothing is torn where it meets the background.
        v[~known] = 0
        for _ in range(60):
            total_v, total_n = np.zeros_like(v), np.zeros(known.shape)
            for ax, by in ((0, 1), (0, -1), (1, 1), (1, -1)):
                k = np.roll(known, by, ax)
                total_v += np.roll(v, by, ax) * k[..., None]
                total_n += k
            new = ~known & (total_n > 0)
            v[new] = total_v[new] / total_n[new][:, None]
            known = known | new
        v[~known] = 0.5
        v = (v[y0:y1, x0:x1].clip(0, 1) * 255).round().astype("u1")
        size = (round((x1 - x0) * 0.6), round((y1 - y0) * 0.6))
        sheet = np.hstack([np.asarray(Image.fromarray(v[..., i]).resize(size, Image.LANCZOS)) for i in range(3)])
        path = f"{out}/{name}-shape.webp"
        Image.fromarray(np.dstack([sheet] * 3), "RGB").save(path, quality=88, method=6)
        total += os.path.getsize(path)
        print(os.path.basename(path), size, os.path.getsize(path) // 1024, "KB")
    print(total // 1024, "KB")
    sys.exit()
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
