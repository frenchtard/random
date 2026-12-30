# Teaching it vibes

`songs.txt` holds the songs it learns from and `exam.txt` the ones it's marked on: title, artist, genre, and the vibes that fit, best first. The labels are one opinion. No lyrics are kept here.

To make `learned.js` again, with everything downloaded kept outside the repository:

```
python3 training/fetch.py training/songs.txt /tmp/songs
python3 training/fetch.py training/exam.txt /tmp/exam
node training/clues.js /tmp/clues.json /tmp/songs /tmp/exam
python3 training/train.py /tmp/clues.json /tmp/wink-embeddings-sg-100d.json --check
node training/clues.js /tmp/clues.json /tmp/songs /tmp/exam
```

The word table is the npm package `wink-embeddings-sg-100d`. `--check` leaves out a fifth of the singers at a time and asks about them. The last line marks the app's own copy on the exam. Don't tune against the exam: use `--check` for that.

The `learned.js` in use was made before `clues.js` read songs exactly as the app plays them. Making it again changed the marks by less than chance would (68% instead of 67% on the exam, 61% instead of 62% on singers it hadn't heard), so it was left alone.
