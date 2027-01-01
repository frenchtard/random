"""The parts of the helper that need no downloads. Run with: uv run --with numpy python -m unittest discover helper"""
import json, tempfile, unittest
from pathlib import Path
from unittest import mock

import numpy as np

import timing


def said(spelling, blank=-0.01):
    """What a perfect ear hears: '-' is nothing, '.' is silence, anything else is that letter."""
    E = np.full((len(spelling), 28), -12.0)
    for t, c in enumerate(spelling): E[t, 0 if c in "-." else ord(c) - 96] = blank
    return E, np.array([c == "." for c in spelling])


def put(words, spelling, lines=None, **more):
    letters = np.array([ord(c) - 96 for w in words for c in w]); owner = np.array([n for n, w in enumerate(words) for _ in w])
    E, still = said(spelling)
    return timing.place(E, letters, np.array([(lines or [0] * len(words))[n] for n in owner]), owner, still, **more)


class Words(unittest.TestCase):
    def test_lines_with_times(self):
        self.assertEqual(timing.parse_lrc("[ar:x]\n[00:10.50][01:00.5] paper  boats\n[00:12]\n[00:05:25]<00:05.3>first"),
                         [dict(text="first", start=5.25), dict(text="paper boats", start=10.5), dict(text="paper boats", start=60.5)])

    def test_lines_without(self):
        self.assertEqual([l["text"] for l in timing.parse_plain("[Chorus]\n\npaper boats\n over ")], ["paper boats", "over"])

    def test_splitting(self):
        self.assertEqual(timing.split_words("can't stop, now"), [["can't", True], ["stop,", True], ["now", True]])
        self.assertEqual(timing.split_words("\u7d19\u306e\u3001 ok"), [["\u7d19", False], ["\u306e\u3001", True], ["ok", True]])

    def test_numbers(self):
        self.assertEqual([timing.number(n) for n in ("7", "42", "100", "305", "1999")], ["seven", "fortytwo", "onehundred", "threehundredfive", "nineteenninetynine"])

    def test_the_right_song_is_looked_up(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d, "x.mp3"); tag = dict(title="Boats (feat. B)", artists=["A"], album="", length=100)
            hit = lambda **k: dict(dict(trackName="Boats", artistName="A, B", duration=101, syncedLyrics="[00:01]paper"), **k)
            with mock.patch.object(timing, "lrclib", return_value=[hit(duration=140), hit(artistName="C"), hit(trackName="Ships"), hit(syncedLyrics=None, plainLyrics="plain"), hit()]):
                self.assertEqual(timing.find_lines(p, tag), [dict(text="paper", start=1)])
            with mock.patch.object(timing, "lrclib", return_value=[hit(syncedLyrics=None, instrumental=True)]), self.assertRaisesRegex(timing.Skip, "instrumental"):
                timing.find_lines(p, tag)
            p.with_suffix(".txt").write_text("my own\nwords", "utf-8")
            self.assertEqual([l["text"] for l in timing.find_lines(p, tag)], ["my own", "words"])


class Fitting(unittest.TestCase):
    def test_words_land_on_their_letters(self):
        self.assertEqual(put(["cab", "bad"], "---c-a--b---b-aa-d---"), {0: [3, 8], 1: [12, 17]})

    def test_a_silent_letter_stays_with_its_word(self):
        spans = put(["cabe", "dad"], "-c-a-b-" + "." * 30 + "-d-a-d-")
        self.assertLess(spans[0][1], 12)

    def test_an_ad_lib_between_lines_is_left_alone(self):
        spans = put(["cab", "fed"], "-c-a-b-----h-e-j--k-----f-e-d--", lines=[0, 1])
        self.assertEqual(spans[1], [24, 28])

    def test_a_line_is_looked_for_near_its_time(self):
        spelling = "-c-a-b-" + "-" * 200 + "-c-a-b-"
        self.assertEqual(put(["cab"], spelling, near=np.array([208 * timing.HOP]), windows=np.array([[110, 214]]))[0], [208, 212])

    def test_too_many_words_for_the_sound(self): self.assertIsNone(put(["cabbage"], "cab"))

    def test_a_word_ends_where_the_voice_stops(self):
        L = np.full(200, -60.0); L[20:60] = 0; L[90:140] = 0
        (a, b), (c, d) = timing.edges({0: [11, 20], 1: [47, 60]}, L, -35).values()
        self.assertEqual((round(a, 2), round(b, 2), round(c, 2), round(d, 2)), (0.2, 0.6, 0.9, 1.4))


class Folder(unittest.TestCase):
    def test_done_songs_are_kept_and_a_bad_one_is_passed_over(self):
        song = dict(title="T", artists=["A"], album="", length=9, shift=None, timing=dict(v=1, exact=1, rest=[], lines=[["hi", 0, [["hi", 1, 1, 2]]]]))
        asked = []
        def time_song(ear, p):
            asked.append(p.name)
            if p.stem == "bad": raise timing.Skip("no")
            if p.stem == "worse": raise RuntimeError("out of memory")
            return dict(song)
        with tempfile.TemporaryDirectory() as d, mock.patch.object(timing, "time_song", time_song), mock.patch("builtins.print"):
            Path(d, "in").mkdir(); Path(d, "in", "one.mp3").write_bytes(b"1"); Path(d, "bad.flac").write_bytes(b"1"); Path(d, "worse.ogg").write_bytes(b"1"); Path(d, "cover.jpg").write_bytes(b"1")
            out = timing.run(d, ear=object()); self.assertEqual(sorted(asked), ["bad.flac", "one.mp3", "worse.ogg"])
            Path(d, "two.mp3").write_bytes(b"2"); asked.clear(); timing.run(d, ear=object())
            self.assertEqual(sorted(asked), ["bad.flac", "two.mp3", "worse.ogg"])
            doc = json.loads(out.read_text("utf-8")); self.assertEqual((doc["app"], sorted(s["file"] for s in doc["songs"])), ("big-lyrics-timing", ["in/one.mp3", "two.mp3"]))


if __name__ == "__main__": unittest.main()
