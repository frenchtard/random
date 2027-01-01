# /// script
# requires-python = ">=3.11,<3.14"
# dependencies = ["torch==2.8.0", "torchaudio==2.8.0", "demucs==4.1.0", "uroman==1.3.1.1", "imageio-ffmpeg==0.6.0", "mutagen==1.47.0", "numpy>=2"]
#
# # On Windows the usual torch can't use a graphics card. This one can, and manages without one too.
# [tool.uv.sources]
# torch = { index = "cuda", marker = "sys_platform == 'win32'" }
# torchaudio = { index = "cuda", marker = "sys_platform == 'win32'" }
#
# [[tool.uv.index]]
# name = "cuda"
# url = "https://download.pytorch.org/whl/cu128"
# explicit = true
# ///
"""Listens to your own copies of songs and works out when every word is sung, for Big lyrics.

    uv run timing.py "C:\\Users\\you\\Music\\Some folder"

It writes one file, "Big lyrics timing.json", in that folder. Load it in Big lyrics under Adjust, Timing.
Nothing is uploaded. Only a song's title, artist, album and length go out, to look its words up on LRCLIB.
Words it has no luck finding can go in a .lrc or .txt file with the same name, next to the song.
"""
import hashlib, json, os, re, subprocess, sys, time, unicodedata, urllib.error, urllib.parse, urllib.request
from pathlib import Path

RESULT = "Big lyrics timing.json"
SOUNDS = {".mp3", ".m4a", ".aac", ".flac", ".wav", ".ogg", ".opus", ".wma", ".aiff", ".aif"}
METHOD = 1  # raise it when songs that are done deserve doing again
RATE, FRAME = 16000, 320  # the model hears 50 slices a second
HOP = FRAME / RATE
VOICED = 0.05  # how likely the letters of a middling word must sound. Singing gives about 0.24; silence 0.01; hiss, or a song without its singer, 0.04
SETTLED = 0.35  # fewer words than this that the listens agree on, and it isn't this song

# What does the listening: Demucs parts the voice from the music, and Meta's MMS aligner hears letters in it.
MODELS = {
    "voice.th": ("https://dl.fbaipublicfiles.com/demucs/hybrid_transformer/955717e8-8726e21a.th", "8726e21a993978c7ba086d3872e7608d7d5bfca646ca4aca459ffda844faa8b4"),
    "letters.pt": ("https://dl.fbaipublicfiles.com/mms/torchaudio/ctc_alignment_mling_uroman/model.pt", "20ef12963ab4924bef49ac4fc7f58ad5da2ee43b2c11bc8c853c9b90ecdbc680"),
}


class Skip(Exception):
    """Why a song can't be timed, in words for the listener."""


# ---------- Words: from a file next to the song, or from LRCLIB ----------

STAMP = re.compile(r"\[(\d+):(\d+)(?:[.:](\d+))?\]")
UNSPACED = re.compile(r"[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]")


def parse_lrc(text):
    out = []
    for raw in (text or "").splitlines():
        line, starts = raw.strip(), []
        while m := STAMP.match(line):
            starts.append(int(m[1]) * 60 + int(m[2]) + (float("0." + m[3]) if m[3] else 0))
            line = line[m.end():]
        line = " ".join(re.sub(r"<\d+:\d+(?:[.:]\d+)?>", "", line).split())
        out += [dict(text=line, start=s) for s in starts]
    return sorted((l for l in out if l["text"]), key=lambda l: l["start"])


def parse_plain(text):
    return [dict(text=" ".join(l.split()), start=None) for l in (text or "").splitlines() if l.strip() and not re.fullmatch(r"\s*\[[^\]]*\]\s*", l)]


def split_words(text):
    """[word, whether a space follows]. Scripts that don't use spaces go a character at a time."""
    words = []
    for chunk in text.split():
        for piece in re.findall(UNSPACED.pattern + r"[^\w\s]*|(?:(?!" + UNSPACED.pattern + r").)+", chunk):
            words.append([piece, False])
        words[-1][1] = True
    return words


def fold(s):
    s = "".join(c for c in unicodedata.normalize("NFKD", s or "") if not unicodedata.combining(c)).lower()
    return "".join(c for c in s if c.isalnum())


def clean_title(title):
    t = re.sub(r"\s+[-\u2013]\s+[^-\u2013]*\b(remaster(ed)?|version|edit|mix|mono|stereo|live|deluxe|from)\b.*$", "", title, flags=re.I)
    return re.sub(r"\s*[(\[][^)\]]*\b(feat\.?|ft\.?|with|remaster(ed)?|version|edit)\b[^)\]]*[)\]]", "", t, flags=re.I).strip() or title


def lrclib(path, **params):
    url = f"https://lrclib.net/api/{path}?{urllib.parse.urlencode(params)}"
    for again in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "timing-helper/1"}), timeout=40) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (400, 404): return None
            fault = e
        except OSError as e: fault = e
        time.sleep(2 * (again + 1))
    raise Skip(f"couldn't reach LRCLIB for its words ({fault}). Run this again later")


def find_lines(path, tag):
    for kind, parse in ((".lrc", parse_lrc), (".txt", parse_plain)):
        beside = path.with_suffix(kind)
        if beside.exists():
            text = beside.read_text("utf-8-sig", errors="replace")
            lines = parse(text) or parse_plain(text)
            if lines: return lines
    title, artist, length = clean_title(tag["title"]), tag["artists"][0], tag["length"]
    found = [lrclib("get", track_name=tag["title"], artist_name=artist, album_name=tag["album"], duration=round(length))] if tag["album"] else []
    if not (found and found[0] and found[0].get("syncedLyrics")): found += lrclib("search", track_name=title, artist_name=artist) or []
    names = [fold(a) for a in tag["artists"]]
    found = [r for r in found if r and abs((r.get("duration") or 0) - length) <= 3 and fold(clean_title(r.get("trackName") or "")) == fold(title)
             and any(n and (n in fold(r.get("artistName")) or fold(r.get("artistName")) in n) for n in names)]
    found.sort(key=lambda r: (not r.get("syncedLyrics"), abs(r["duration"] - length)))
    for r in found:
        lines = parse_lrc(r.get("syncedLyrics")) or parse_plain(r.get("plainLyrics"))
        if lines: return lines
    raise Skip("it's listed as an instrumental" if any(r.get("instrumental") for r in found) else "LRCLIB has no words for it. You can put them in a .txt file with the same name, next to the song")


def read_tag(path, length):
    import mutagen
    try: tags = mutagen.File(path, easy=True) or {}
    except Exception: tags = {}
    get = lambda k: [str(x) for x in (tags.get(k) or [])] if hasattr(tags, "get") else []
    title, artists, album = (get("title") or [""])[0].strip(), get("artist"), (get("album") or [""])[0].strip()
    artists = [a.strip() for x in artists for a in re.split(r"\s*(?:,|;|/|\bfeat\.?\s|\bft\.?\s)\s*", x) if a.strip()]
    if not (title and artists):
        m = re.match(r"(?:\d+[.\s-]+)?(.+?)\s+[-\u2013]\s+(.+)", path.stem)
        if not m: raise Skip('it has no title and artist inside. Name the file "Artist - Title" and run this again')
        artists, title = artists or [m[1].strip()], title or m[2].strip()
    return dict(title=title, artists=artists, album=album, length=length)


# ---------- Listening ----------

def load(path, rate, channels):
    import imageio_ffmpeg, numpy as np
    r = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-i", str(path), "-vn", "-ac", str(channels), "-ar", str(rate), "-f", "f32le", "-"], capture_output=True, stdin=subprocess.DEVNULL)
    if r.returncode or not r.stdout: raise Skip("it can't be opened. It may be damaged or protected")
    return np.frombuffer(r.stdout, np.float32).reshape(-1, channels).T.copy()


def slowed(x, by):
    """The same voice, `by` times slower and no lower."""
    import imageio_ffmpeg, numpy as np
    # Rubber Band keeps the words clearest: a third fewer doubts than atempo, which is for an ffmpeg that comes without it.
    for way in (f"rubberband=tempo={1 / by}:formant=preserved", f"atempo={1 / by}"):
        r = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-f", "f32le", "-ar", str(RATE), "-ac", "1", "-i", "-", "-af", way, "-f", "f32le", "-"], input=x.astype(np.float32).tobytes(), capture_output=True)
        if not r.returncode and r.stdout: return np.frombuffer(r.stdout, np.float32).copy()
    raise RuntimeError(r.stderr.decode(errors="replace"))


def model_folder():
    base = os.environ.get("BIG_LYRICS_MODELS") or Path(os.environ.get("LOCALAPPDATA") or Path.home() / ".cache") / "big-lyrics"
    Path(base).mkdir(parents=True, exist_ok=True)
    return Path(base)


def fetch(name):
    """Downloaded once, and only used if it's the very file this was written for."""
    url, want = MODELS[name]; path = model_folder() / name
    def digest(p):
        h = hashlib.sha256()
        with open(p, "rb") as f:
            while block := f.read(1 << 22): h.update(block)
        return h.hexdigest()
    if path.exists():
        if digest(path) == want: return path
        path.unlink()
    part = path.with_suffix(".part")
    with urllib.request.urlopen(url, timeout=60) as r, open(part, "wb") as f:
        total, got = int(r.headers.get("Content-Length") or 0), 0
        while block := r.read(1 << 20):
            f.write(block); got += len(block)
            print(f"\r  Downloading what it listens with, once: {got >> 20} of {total >> 20} MB ", end="", flush=True)
    print()
    if digest(part) != want: part.unlink(); raise SystemExit("The download came out wrong. Run this again.")
    part.replace(path)
    return path


class Ear:
    """Both models, loaded once for all the songs."""
    def __init__(self):
        import torch, uroman
        from demucs.states import load_model
        from torchaudio.pipelines import MMS_FA
        self.torch, self.device = torch, "cpu"
        try:
            if torch.cuda.is_available(): (torch.ones(8, 8, device="cuda") @ torch.ones(8, 8, device="cuda")).cpu(); self.device = "cuda"
        except RuntimeError: pass  # a card this torch can't work with
        print(f"  Listening with {'your ' + torch.cuda.get_device_name() if self.device == 'cuda' else 'the processor, which takes a few minutes a song'}.", flush=True)
        self.parter = load_model(fetch("voice.th")).to(self.device).eval()
        known = fetch("letters.pt")  # it's there now, so this only reads it
        self.reader = MMS_FA.get_model(with_star=False, dl_kwargs=dict(model_dir=str(known.parent), file_name=known.name, weights_only=True)).to(self.device).eval()
        self.letters = MMS_FA.get_dict(star=None)
        self.roman = uroman.Uroman()

    def voice(self, path):
        """The singing on its own, at the rate the reader wants."""
        import torchaudio
        from demucs.apply import apply_model
        torch, m = self.torch, self.parter
        x = torch.from_numpy(load(path, m.samplerate, 2)); mono = x.mean(0); mean, std = mono.mean(), mono.std() + 1e-8
        with torch.inference_mode():
            y = apply_model(m, ((x - mean) / std)[None], device=self.device, overlap=0.25, shifts=0)[0][m.sources.index("vocals")].cpu() * std + mean
        return torchaudio.functional.resample(y.mean(0), m.samplerate, RATE).numpy()

    def read(self, v):
        """For every slice of 20 ms, how likely each letter is, as logarithms."""
        import numpy as np
        torch, size, pad, out = self.torch, 20 * RATE, 2 * RATE, []
        with torch.inference_mode():
            for a in range(0, len(v), size):
                lo, hi, n = max(0, a - pad), min(len(v), a + size + pad), min(size, len(v) - a) // FRAME
                if hi - lo < 800 or not n: continue
                e = self.reader(torch.from_numpy(v[lo:hi])[None].to(self.device))[0][0].cpu().numpy()
                out.append(e[(a - lo) // FRAME:][:n])
        return np.concatenate(out)

    def listens(self, path):
        """Three goes at the same song: the voice, the voice slowed down, and the voice with some music left in."""
        import numpy as np
        v, mix = self.voice(path), load(path, RATE, 1)[0]
        n = min(len(v), len(mix)); v, mix = v[:n], mix[:n]
        first = self.read(v); T, by = len(first), 1.7
        P, slow = np.exp(self.read(slowed(v, by))), np.zeros((T, first.shape[1]))
        for j in range(T):  # back to the song's own pace, keeping the peak of every letter
            seg = P[int(j * by):int(np.ceil((j + 1) * by))]
            if len(seg): slow[j] = seg.max(0); slow[j, 0] = seg[:, 0].min() if slow[j, 1:].max() > 0.3 else seg[:, 0].mean()
            else: slow[j, 0] = 1
        return v, [first, np.log(slow / slow.sum(1, keepdims=True) + 1e-9), self.read(v * 0.7 + mix * 0.3)[:T]]

    def spell(self, word):
        """The letters to listen for. Everything is written the way it sounds in Latin letters, numbers too."""
        word = re.sub(r"\d+", lambda m: number(m[0]), word).replace("\u2019", "'").replace("&", "and")
        return [self.letters[c] for c in self.roman.romanize_string(word).lower() if c in self.letters and c not in "-*"]


ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "- - twenty thirty forty fifty sixty seventy eighty ninety".split()
def number(digits):
    n = int(digits)
    if len(digits) > 3: return number(digits[:2]) + number(digits[2:]) if len(digits) == 4 and digits[1:] != "000" else "".join(ONES[int(c)] for c in digits)
    if n < 20: return ONES[n]
    if n < 100: return TENS[n // 10] + (ONES[n % 10] if n % 10 else "")
    return ONES[n // 100] + "hundred" + (number(str(n % 100)) if n % 100 else "")


# ---------- Fitting the words to the sound ----------

def loudness(v, n):
    """How loud the voice is every 10 ms, in dB below its loud parts."""
    import numpy as np
    h = RATE // 100; power = np.r_[0, np.cumsum(np.pad(v, (h, h * 2)).astype(np.float64) ** 2)]
    at = np.minimum(np.arange(n) * h, len(power) - 1 - h * 3)
    d = 10 * np.log10((power[at + h * 3] - power[at]) / (h * 3) + 1e-12)
    return d - np.percentile(d, 90)


def place(E, letters, line, owner, still, near=None, windows=None):
    """The best way through all the letters, in order: for each slice, which letter it is, or which gap."""
    import numpy as np
    T, N = len(E), len(letters); S = 2 * N + 1; E = np.maximum(E, -9); blank = E[:, 0]
    # Between lines anything may be sung: an ad-lib, or words nobody wrote down.
    free = np.maximum(blank, -1.5); gap = np.r_[True, line[1:] != line[:-1], True]
    # A pause can't be inside a word. Otherwise a silent letter drifts off across it.
    inside = np.zeros(S); inside[2:-1:2] = 0.5 * (owner[1:] == owner[:-1])
    lo, hi, due = np.zeros(S), np.full(S, T), np.full(S, np.nan)
    if windows is not None:
        a, b = windows[line, 0], windows[line, 1]
        lo[1::2], hi[1::2] = a, b; lo[2:-1:2], hi[2:-1:2] = a[:-1], b[1:]
        first = np.flatnonzero(gap[:-1]); due[2 * first + 1] = near[line[first]] / HOP
    twice = np.ones(S, bool); twice[3::2] = letters[1:] == letters[:-1]; twice[0::2] = True; twice[1] = True
    score, back = np.full(S, -np.inf), np.zeros((T, S), np.uint8); em, every = np.empty(S), np.arange(S)
    for t in range(T):
        em[1::2] = E[t, letters]; em[0::2] = np.where(gap, free[t], blank[t])
        em -= np.nan_to_num(np.minimum(20, 0.5 * ((t - due) * HOP / 0.35) ** 2))  # a line starts about where people said
        if still[t]: em -= inside
        em[(t < lo) | (t >= hi)] = -np.inf
        if not t: score[:2] = em[:2]; continue
        one, two = np.r_[-np.inf, score[:-1]], np.r_[-np.inf, -np.inf, score[:-2]]; two[twice] = -np.inf
        ways = np.stack([score, one, two]); back[t] = ways.argmax(0); score = ways[back[t], every] + em
    s = S - 1 if score[-1] >= score[-2] else S - 2
    if not np.isfinite(score[s]): return None
    path = np.empty(T, int)
    for t in range(T - 1, -1, -1): path[t] = s; s -= int(back[t, s])
    spans = {}
    for t in np.flatnonzero(path % 2): spans.setdefault(int(owner[path[t] // 2]), [int(t), int(t)])[1] = int(t)
    return spans


def edges(spans, L, hush):
    """The model marks where a letter is surest, not where the voice takes a word up or lets it go. So between two words,
    look at the sound: a real pause, or else the dip where one runs into the next. -> {word: [start, end]}"""
    import numpy as np
    order = sorted(spans); starts, ends = {}, {}
    for k in range(len(order) + 1):
        a, b = spans[order[k - 1]][1] * 2 + 1 if k else 0, spans[order[k]][0] * 2 if k < len(order) else len(L)
        x = L[a:b + 1]; held = L[max(0, min(a - 12, spans[order[k - 1]][0] * 2)):a + 1] if k else L[b:b + 12]
        floor = max(held.max() - 22, hush); pauses, n = [], 0
        for i, low in enumerate(x < floor):
            n = n + 1 if low else 0
            if n == 5: pauses.append([i - 4, i])
            elif n > 5: pauses[-1][1] = i
        if pauses: out, on = a + pauses[0][0], a + pauses[-1][1] + 1
        elif not k or k == len(order): out, on = a + 2, max(0, b - 4)
        else: out = on = a + int(np.argmin(x + 0.15 * np.abs(np.arange(len(x)) - len(x) + 5))) if len(x) > 2 else b
        if k: ends[order[k - 1]] = max(out, a) / 100
        if k < len(order): starts[order[k]] = min(on, b) / 100
    return {o: [starts[o], max(ends[o], starts[o] + 0.04)] for o in order}


def voiced(heard, letters, owner, start, end):
    """How likely the letters of a middling word sound where it was put. Something has to be put somewhere even in silence, and three
    goes at silence can agree. One mumbled word says nothing, so this is for the whole song."""
    import numpy as np
    found = []
    for n in np.unique(owner):
        a, b = max(0, int(start[n] / HOP) - 1), int(np.ceil(end[n] / HOP)) + 1
        found.append(np.median([np.exp(E[a:b, letters[owner == n]].max(0)).mean() if len(E[a:b]) else 0 for E in heard]))
    return float(np.median(found))


def time_lines(ear, path, lines):
    """-> ([[start, end, sure] for every word], how far the recording is behind the lines' own times)."""
    import numpy as np
    words = [(i, w) for i, l in enumerate(lines) for w, _ in l["words"]]; letters, owner = [], []
    for n, (_, w) in enumerate(words):
        for c in ear.spell(w): letters.append(c); owner.append(n)
    if len(letters) < 12: raise Skip("there aren't enough words to go by")
    letters, owner = np.array(letters), np.array(owner); line = np.array([words[n][0] for n in owner])
    v, heard = ear.listens(path); T = len(heard[0])
    if T < 2 * len(letters) * 0.6: raise Skip("there are far more words than fit in it. It's probably another version")
    L = loudness(v, T * 2); hush = min(-20, np.percentile(L, 3) + 5); still = np.maximum(L[0::2], L[1::2]) < max(hush, -26)
    goes, shifts = [], []
    for E in heard:
        spans = place(E, letters, line, owner, still)
        if spans is None: continue
        if lines[0]["start"] is not None:
            firsts = {}
            for n in sorted(spans): firsts.setdefault(words[n][0], spans[n][0] * HOP)
            off = np.array([firsts[i] - lines[i]["start"] for i in firsts]); shift = float(np.median(off))
            # If most lines land where people put them, hold the strays near their own line and try again.
            if np.mean(np.abs(off - shift) < 1.5) > 0.5:
                near = np.array([l["start"] + shift for l in lines]); after = np.r_[near[1:], np.inf]
                until = np.minimum(np.minimum(after, near + 4 + np.array([len(l["words"]) for l in lines])) + 2.5, T * HOP)
                spans = place(E, letters, line, owner, still, near, np.stack([(near - 2) / HOP, until / HOP], 1)) or spans
                shifts.append(shift)
        goes.append(edges(spans, L, hush))
    if len(goes) < 3: raise Skip("the words don't fit in it. It's probably another version")
    S, E = (np.array([[g.get(n, [np.nan, np.nan])[k] for n in range(len(words))] for g in goes]) for k in (0, 1))
    known = ~np.isnan(S[0]); start, end, sure = np.full(len(words), np.nan), np.full(len(words), np.nan), np.zeros(len(words), bool)
    start[known] = np.median(S[:, known], 0); close = np.abs(S - start) < 0.08
    for n in np.flatnonzero(known): end[n] = np.median(E[close[:, n], n])
    off = np.sort(np.abs(S - start), 0)  # the middle one is off by nothing. The second has to agree with it, and the third not be far
    sure[known] = ((off[1] < 0.08) & (off[2] < 0.3))[known]
    if voiced(heard, letters, owner, start, end) < VOICED: raise Skip("no singing could be heard in it")
    if sure.mean() < SETTLED: raise Skip("it couldn't follow the singing. The words may be for another version, or the voice is too buried")
    # A word with nothing to listen for, like a dash, sits where the next one starts.
    # After the last word that could be heard there is no next one, so those follow on from its end.
    last = int(np.flatnonzero(known)[-1]); start[last + 1:] = end[last]
    for n in np.flatnonzero(~known[:last])[::-1]: start[n] = start[n + 1]
    out, before = [], -1.0
    for n in range(len(words)):
        a = max(float(start[n]), before + 0.02); before = a
        out.append([a, end[n], bool(sure[n])])
    for n, w in enumerate(out):
        nxt = out[n + 1][0] if n + 1 < len(out) else np.inf
        w[1] = float(max(w[0] + 0.02, min(w[0] + 0.05 if np.isnan(w[1]) else max(w[1], w[0] + 0.05), nxt)))
    return out, float(np.median(shifts)) if shifts else None


def sound(song):
    """Whether Big lyrics will be able to read it: every word has a time, and they're in order."""
    import math
    try:
        times = [t for _, _, words in song["timing"]["lines"] for w in words for t in w[2:4]]; starts = times[::2]
        return bool(times) and all(map(math.isfinite, times + [song["length"], song["shift"] or 0])) and starts == sorted(starts) and all(a <= b for a, b in zip(starts, times[1::2]))
    except (KeyError, TypeError, ValueError): return False


def time_song(ear, path):
    length = load(path, 8000, 1).shape[1] / 8000
    if length > 15 * 60: raise Skip("it's over 15 minutes long")
    tag = read_tag(path, length); lines = [dict(l, words=split_words(l["text"])) for l in find_lines(path, tag)]
    timed, shift = time_lines(ear, path, lines); at = iter(timed); rows = []
    for l in lines:
        rows.append([l["text"], 0, [[w, int(space), round(a, 2), round(b, 2), *([] if sure else [1])] for (w, space), (a, b, sure) in zip(l["words"], at)]])
    return dict(title=tag["title"], artists=tag["artists"], album=tag["album"], length=round(length, 2), shift=shift and round(shift, 2), timing=dict(v=1, exact=1, rest=[], lines=rows))


# ---------- A folder of songs ----------

def mark(path):
    s = path.stat(); beside = [p.stat().st_mtime_ns for k in (".lrc", ".txt") if (p := path.with_suffix(k)).exists()]
    return f"{METHOD}:{s.st_size}:{s.st_mtime_ns}:{beside}"


def run(target, ear=None):
    target = Path(target); folder = target if target.is_dir() else target.parent
    files = sorted(p for p in (target.rglob("*") if target.is_dir() else [target]) if p.suffix.lower() in SOUNDS and p.is_file() and not p.name.startswith("._"))
    if not files: raise SystemExit(f"There are no songs in {target}.")
    result = folder / RESULT
    try: kept = list(json.loads(result.read_text("utf-8"))["songs"])
    except (OSError, ValueError, KeyError, TypeError): kept = [None]  # if it's there, it's no use to anybody
    done = {s["file"]: s for s in kept if isinstance(s, dict) and "file" in s and sound(s)}
    name = lambda p: p.relative_to(folder).as_posix()
    todo = [p for p in files if (done.get(name(p)) or {}).get("mark") != mark(p)]
    print(f"{len(files)} songs, {len(files) - len(todo)} done already.")
    missed = []
    if todo and ear is None: print("Getting ready.", flush=True); ear = Ear()
    def save():
        """What Big lyrics is given: only songs whose timing belongs to the files as they are now. Written in one go, so stopping halfway loses nothing."""
        if not done and not result.exists(): return
        part = result.with_suffix(".part"); part.write_text(json.dumps(dict(app="big-lyrics-timing", v=1, songs=list(done.values())), ensure_ascii=False, allow_nan=False, separators=(",", ":")), "utf-8"); part.replace(result)
    # A song that has changed since isn't in there again until it has been timed again, and broken ones are out for good.
    for p in todo: done.pop(name(p), None)
    if len(done) != len(kept): save()
    for n, p in enumerate(todo, 1):
        print(f"[{n} of {len(todo)}] {p.stem}", flush=True); began = time.time()
        try:
            song = time_song(ear, p)
            if not sound(song): raise Skip("its timing came out broken")
        except Skip as e: print(f"  Left out: {e}."); missed.append(p.stem); continue
        except Exception as e: print(f"  Left out: something went wrong ({type(e).__name__}: {e})."); missed.append(p.stem); continue  # the others can still be done
        words = [w for l in song["timing"]["lines"] for w in l[2]]; doubt = sum(len(w) > 4 for w in words)
        done[name(p)] = dict(file=name(p), mark=mark(p), **song)
        save()
        print(f"  {len(words)} words in {time.time() - began:.0f} s. {f'Not sure of {doubt}: they are hollow in the Studio.' if doubt else 'Sure of all of them.'}", flush=True)
    if missed: print(f"\nLeft out: {len(missed)}. The reasons are above.")
    if done: print(f"\nNow open Big lyrics, go to Adjust, Timing, From your files, and load:\n{result}")
    return result


def choose():
    try:
        import tkinter; from tkinter import filedialog
        root = tkinter.Tk(); root.withdraw(); root.attributes("-topmost", True)
        return filedialog.askdirectory(title="Choose the folder your songs are in", parent=root)
    except Exception: return input("The folder your songs are in: ").strip().strip('"')


if __name__ == "__main__":
    target = (sys.argv[1] if len(sys.argv) > 1 else "").rstrip('"') or choose()  # Windows hands over a dropped drive as D:"
    if re.fullmatch("[A-Za-z]:", target): target += "\\"
    if not target: raise SystemExit("No folder chosen.")
    if not Path(target).exists(): raise SystemExit(f"There's nothing at {target}.")
    try: run(target)
    except urllib.error.URLError as e: raise SystemExit(f"\nThe download didn't work ({e.reason}). Check your connection and run this again.")
    except KeyboardInterrupt: print("\nStopped. What was finished is saved; run it again to carry on.")
