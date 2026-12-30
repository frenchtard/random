# The alphabet as solid shapes. Every outline is stored twice, at the font's narrowest and at its widest, point for point,
# so the page can make a letter any width in between without bending its strokes.
import sys, struct, math, os
import numpy as np, mapbox_earcut as earcut
from fontTools.ttLib import TTFont
FONTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../vendor/fonts/") if len(sys.argv) < 3 else sys.argv[2]
CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'!?.,-&"
CAP, INSET = 1350.0, 0.03
fonts = [TTFont(FONTS + f"any{w}.woff2") for w in (50, 100, 150)]; maps = [f.getBestCmap() for f in fonts]
def contours(f, m, c):
    pts, ends, flags = f["glyf"][m[ord(c)]].getCoordinates(f["glyf"]); out, a = [], 0
    for e in ends:
        p = [(pts[i][0], pts[i][1], flags[i] & 1) for i in range(a, e + 1)]; a = e + 1; full = []
        for i, q in enumerate(p):  # put the points a TrueType curve leaves out back in
            n = p[(i + 1) % len(p)]; full.append(q)
            if not q[2] and not n[2]: full.append(((q[0] + n[0]) / 2, (q[1] + n[1]) / 2, 1))
        k = next(i for i, q in enumerate(full) if q[2]); full = full[k:] + full[:k]; o, i = [], 0
        while i < len(full):
            q = full[i]
            if q[2]: o.append(q[:2]); i += 1
            else:
                s, e2 = o[-1], full[(i + 1) % len(full)]
                for t in (0.25, 0.5, 0.75): o.append(tuple((1-t)**2*s[j] + 2*(1-t)*t*q[j] + t*t*e2[j] for j in (0, 1)))
                i += 1
        out.append(np.array(o) / CAP)
    return out
area = lambda p: 0.5 * float(np.sum(p[:, 0] * np.roll(p[:, 1], -1) - np.roll(p[:, 0], -1) * p[:, 1]))
def inside(pt, poly):
    x, y = pt; c = False
    for (x1, y1), (x2, y2) in zip(poly, np.roll(poly, -1, 0)):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c
def normals(p):  # outward, for the edge into each point and the one out of it (outlines run clockwise)
    d = np.roll(p, -1, 0) - p; L = np.hypot(d[:, 0], d[:, 1]); L[L < 1e-9] = 1; n = np.stack([-d[:, 1], d[:, 0]], 1) / L[:, None]
    return np.roll(n, 1, 0), n
def inset(p, much):
    a, b = normals(p); m = a + b; k = np.maximum(0.45, (m * a).sum(1)); return p - m / k[:, None] * much
glyphs, bad = [], []
for c in CHARS:
    A, M, B = (contours(f, m, c) for f, m in zip(fonts, maps)); adv = [f["hmtx"][m[ord(c)]][0] / CAP for f, m in zip(fonts, maps)]
    # Drop points that sit on top of each other at both widths.
    for k in range(len(M)):
        keep = [i for i in range(len(M[k])) if max(np.hypot(*(X[k][i] - X[k][i - 1])) for X in (A, B)) > 1e-4]; A[k], M[k], B[k] = A[k][keep], M[k][keep], B[k][keep]
    if area(max(M, key=lambda x: abs(area(x)))) > 0: A, M, B = ([x[::-1] for x in X] for X in (A, M, B))
    solid = [k for k in range(len(M)) if area(M[k]) < 0]; holes = {k: [h for h in range(len(M)) if area(M[h]) > 0 and inside(M[h][0], M[k])] for k in solid}
    base = np.cumsum([0] + [len(x) for x in M])
    ia, ib = (np.concatenate([inset(x, INSET) for x in X]) for X in (A, B))
    def cut(X):  # fill the front, working from one width
        o = []
        for k in solid:
            ks = [k] + holes[k]; Q = np.concatenate([inset(X[i], INSET) for i in ks]).astype(np.float32); ids = np.concatenate([np.arange(base[i], base[i + 1]) for i in ks])
            o += [ids[x] for x in earcut.triangulate_float32(Q, np.cumsum([len(M[i]) for i in ks]).astype(np.uint32)).reshape(-1, 3)]
        return np.array(o, dtype=int)
    def wrong(t, span):  # how much of it is inside out at the widths it's used for
        w = 0
        for u in span: X = ia * (1 - u) + ib * u; p = X[t]; s = (p[:, 1, 0]-p[:, 0, 0])*(p[:, 2, 1]-p[:, 0, 1]) - (p[:, 2, 0]-p[:, 0, 0])*(p[:, 1, 1]-p[:, 0, 1]); s = s * np.sign(s.sum()); w = max(w, -s[s < 0].sum())
        return w
    ways = [cut([u * y + (1 - u) * x for x, y in zip(A, B)]) for u in np.linspace(0, 1, 33)]; spans = [(0, 0.12, 0.25), (0.25, 0.4, 0.55), (0.55, 0.75, 1)]; tris = [min(ways, key=lambda t: wrong(t, sp)) for sp in spans]
    bad += [(c, i, round(float(wrong(t, sp)), 4)) for i, (t, sp) in enumerate(zip(tris, spans)) if wrong(t, sp) > 1.2e-3]
    P = [np.concatenate(X) for X in (A, B)]; N = [np.concatenate(x) for x in zip(*[normals(x) for x in M])]
    assert sum(len(x) for x in M) < 256
    glyphs.append((c, adv, P, (ia, ib), N, [len(x) for x in M], tris))
out = bytearray(struct.pack("<4sH", b"SLAB", len(glyphs)))
for c, adv, P, I, N, lens, tris in glyphs:
    out += struct.pack("<HHHHHHHH", ord(c), round(adv[0] * 8192), round(adv[2] * 8192), len(lens), sum(lens), *[len(t) for t in tris]); out += struct.pack(f"<{len(lens)}H", *lens)
    for X in (*P, *I): out += np.round(X * 8192).astype("<i2").tobytes()
    for n in N: out += np.round(n * 127).astype("i1").tobytes()
    for t in tris: out += t.astype("u1").tobytes()
    if len(out) % 2: out += b"\0"
open(sys.argv[1], "wb").write(out); import gzip; print(len(glyphs), "letters", len(out) // 1024, "KB,", len(gzip.compress(bytes(out))) // 1024, "KB packed; flipped:", bad)
