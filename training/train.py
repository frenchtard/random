# Learns how words, sound and genre add up to a vibe, and writes learned.js.
# usage: train.py <clues.json> <wink-embeddings-sg-100d.json> [--check]
# The word table is npm's wink-embeddings-sg-100d (MIT), 100 numbers for each word that say which words it's used like.
import json, os, re, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
VIBES = "sultry flirty tender sad dark fierce party sunny hopeful dreamy".split()
KEEP = 9000  # words that end up in the app
PARTS = [(0, 100, .01), (100, 114, .003), (114, 138, .003), (138, 152, .003), (152, 162, .003), (162, 163, 0)]  # how hard each part is held back

songs = json.load(open(sys.argv[1]))
cache = sys.argv[2] + ".npz"
if not os.path.exists(cache):
    names, rows = [], []
    for i, (w, v) in enumerate(json.load(open(sys.argv[2]))["vectors"].items()):
        if i > 120000: break
        if re.fullmatch(r"[a-z']{1,18}", w): names.append(w); rows.append(v[:100])
    np.savez(cache, w=np.array(names), v=np.array(rows, dtype=np.float32))
table = np.load(cache); names, E = [str(w) for w in table["w"]], table["v"].astype(float)
E /= np.linalg.norm(E, axis=1, keepdims=True) + 1e-9
E -= E[:8000].mean(0); _, _, common = np.linalg.svd(E[:8000], full_matrices=False); E -= (E @ common[:2].T) @ common[:2]
E /= np.linalg.norm(E, axis=1, keepdims=True) + 1e-9
at = {w: i for i, w in enumerate(names)}

def spelled(w, has):
    if w in has: return w
    if w.endswith("in'") and w[:-1] + "g" in has: return w[:-1] + "g"
    if w.replace("'", "") in has: return w.replace("'", "")
    if w.endswith("'s") and w[:-2] in has: return w[:-2]

learn, exam = [s for s in songs if not s["exam"]], [s for s in songs if s["exam"]]
sung = {(s["title"].lower()) for s in exam}
learn = [s for s in learn if s["title"].lower() not in sung or s["title"].lower() in ("dreams", "home", "kiss me")]  # covers of exam songs would be cheating
def heard(some):  # in how many songs each word turns up
    seen = {}
    for s in some:
        for w in {spelled(w, at) for w in s["words"]} - {None}: seen[w] = seen.get(w, 0) + 1
    return seen
weigher = lambda seen: lambda w: .02 / (.02 + seen.get(w, 0) / 700)  # words every song has say little

def row(s, has, weight):
    count = {}
    for w in s["words"]:
        k = spelled(w, has)
        if k: count[k] = count.get(k, 0) + 1
    x, much = np.zeros(100), 0
    for w, n in count.items(): k = weight(w) * (1 + np.log(n)); x += k * E[at[w]]; much += k * k
    return np.concatenate([x / np.sqrt(much + 2), s["clues"]])

def wanted(s):
    y = np.zeros(10); w = s["want"][:3]
    for v, k in zip(w, [.62, .26, .12] if len(w) > 2 else [.7, .3] if len(w) > 1 else [1]): y[VIBES.index(v)] = k
    return y

# The app's own word lists, dressed up as short songs, to start from.
lists = open(os.path.join(HERE, "../vibe.js")).read(); rng = np.random.default_rng(1); hints, meant = [], []
for i, v in enumerate(VIBES):
    words = [w for w in re.search(v + r': \{ name: "[^"]*", words: "([^"]*)"', lists).group(1).split() if w[0] != "~" and w in at]
    for _ in range(12):
        x = np.zeros(163); x[:100] = sum(E[at[w]] for w in rng.choice(words, min(8, len(words)), False)) / np.sqrt(10) * 1.2; x[-1] = 1; y = np.full(10, .02); y[i] = .82; hints.append(x); meant.append(y)
hints, meant = np.array(hints), np.array(meant)

EVEN = .3  # how far rare vibes are made up for: 0 not at all, 1 fully

def train(X, Y, steps=400):
    of = Y.argmax(1); rare = (len(Y) / 10 / np.bincount(of, minlength=10).clip(1)) ** EVEN
    # Some copies lose the measurements or the genre, as happens in the app.
    A, B = X.copy(), X.copy(); A[:, 114:138] = 0; B[:, 138:152] = 0; n = len(X)
    X, Y, w = np.concatenate([X, A, B]), np.concatenate([Y, Y, Y]), np.concatenate([np.ones(n), np.full(2 * n, .35)]) * np.tile(rare[of], 3); w /= w.sum()
    M = np.zeros((163, 10)); m = v = 0; hold = np.zeros(163)
    for a, b, k in PARTS: hold[a:b] = k
    for i in range(1, steps + 1):
        p = X @ M; p = np.exp(p - p.max(1, keepdims=True)); p /= p.sum(1, keepdims=True)
        g = X.T @ ((p - Y) * w[:, None]) + hold[:, None] * M; m = .9 * m + .1 * g; v = .99 * v + .01 * g * g
        M = M - .03 * (m / (1 - .9 ** i)) / (np.sqrt(v / (1 - .99 ** i)) + 1e-8)
    return M

def mark(M, X, some):
    k = (X @ M).argmax(1); return round(float(np.mean([VIBES[a] in s["want"] for a, s in zip(k, some)])), 3)

def words_for(some, steps=400):  # -> the words that matter in these songs, and how much each one says
    seen = heard(some); weight = weigher(seen); everything = set(names[:12000]) | set(seen)
    M = train(np.concatenate([np.array([row(s, everything, weight) for s in some]), hints]), np.concatenate([np.array([wanted(s) for s in some]), meant]), steps)
    pull = {w: weight(w) * np.abs((E[at[w]] @ M[:100]) - (E[at[w]] @ M[:100]).mean()).max() * (1.6 if seen.get(w, 0) > 1 else 1) for w in everything if len(w) > 1}
    return sorted(sorted(pull, key=pull.get)[-KEEP:]), weight

Y = np.array([wanted(s) for s in learn])
if "--check" in sys.argv:  # five rounds, each leaving out a fifth of the singers, who have no say in which words are kept either
    fold = np.array([sum(map(ord, s["artist"].casefold())) % 5 for s in learn]); P = np.zeros((len(learn), 10))
    for k in range(5):
        rest = [s for s, f in zip(learn, fold) if f != k]; some, weight = words_for(rest, 250); some = set(some)
        P[fold == k] = np.array([row(s, some, weight) for s, f in zip(learn, fold) if f == k]) @ train(np.concatenate([np.array([row(s, some, weight) for s in rest]), hints]), np.concatenate([Y[fold != k], meant]), 250)
    said = P.argmax(1); first = np.array([VIBES.index(s["want"][0]) for s in learn]); fine = np.array([VIBES[a] in s["want"] for a, s in zip(said, learn)])
    print("singers it hasn't heard:", round(fine.mean(), 3), "right,", round((said == first).mean(), 3), "first choice")
    top = np.exp(P - P.max(1, keepdims=True)); top = 1 / top.sum(1)
    for low, high in ((.18, .25), (.25, .35), (.35, .5), (.5, 1)): k = (top >= low) & (top < high); h = k & (said == VIBES.index("hopeful")); print(f"  sure {low}-{high}: {k.sum()} songs, right {fine[k].mean():.2f}; hopeful {h.sum()}, right {fine[h].mean():.2f}")
    for i, v in enumerate(VIBES): print(f"  {v:8} is {(first == i).sum():3} said {(said == i).sum():3} right when said {fine[said == i].mean():.2f} found {fine[first == i].mean():.2f}")
kept, weight = words_for(learn); has = set(kept)
M = train(np.concatenate([np.array([row(s, has, weight) for s in learn]), hints]), np.concatenate([Y, meant]))
print(len(learn), "songs learned,", "exam:", mark(M, np.array([row(s, has, weight) for s in exam]), exam))

# Each word becomes eleven characters: how it pulls on each vibe, and how much it says at all.
marks = np.array([np.append(weight(w) * (E[at[w]] @ M[:100]), weight(w)) for w in kept]); low = np.quantile(marks, .0005, 0); step = (np.quantile(marks, .9995, 0) - low) / 88
q = np.clip(np.round((marks - low) / step), 0, 88).astype(int)
text = "".join(chr(35 + c + (c > 56)) for r in q for c in r)
rnd = lambda a: [float(f"{x:.4g}") for x in a]
with open(os.path.join(HERE, "../learned.js"), "w") as f:
    f.write("// Made by training/train.py from labelled songs. Don't edit: run it again.\n// Word meanings come from wink-embeddings-sg-100d, Copyright (c) Sanjaya Kumar Saxena, MIT License (see training/LICENSE-embeddings).\n")
    f.write("(function (root) {\n  const api = " + json.dumps({"words": " ".join(kept), "marks": text, "from": rnd(low), "step": rnd(step), "rest": [rnd(r) for r in M[100:]]}, separators=(",", ":")) + ";\n")
    f.write('  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Learned = api;\n})(typeof globalThis !== "undefined" ? globalThis : this);\n')
