# Big lyrics

Shows the lyrics of whatever you're playing on Spotify, in time with the music, filling the screen. Words fill in as they're sung, and stretch the longer they're held. Colours come from the album cover.

## Run it

```sh
python3 -m http.server 8888 --bind 127.0.0.1
```

Open <http://127.0.0.1:8888/>. A silent demo plays until you press **Connect Spotify**, which walks you through a one-time setup:

1. Create an app in the [Spotify developer dashboard](https://developer.spotify.com/dashboard) (needs Premium). Choose Web API.
2. Add `http://127.0.0.1:8888/` as a redirect URI. Spotify doesn't accept `localhost`.
3. Paste the app's client ID into the page. There is no client secret to handle.

Your sign-in stays in your browser. The page can only read what's currently playing.

## Keys

| Key | Does |
| --- | --- |
| `F` | Full screen |
| `[` `]` | Show lyrics later or earlier, by 0.1 s (handy for Bluetooth delay) |

## Where the lyrics come from

[LRCLIB](https://lrclib.net), a free community library. Some songs have a time for every word. Most only have one per line, so word timing within the line is estimated. Songs without timed lyrics show their title instead.

## Tests

```sh
node --test
```

`vendor/fonts/` holds the typefaces with their licences (OFL or Apache 2.0). `vendor/js-yaml.min.js` is [js-yaml](https://github.com/nodeca/js-yaml) (MIT).
