# Big lyrics

Kinetic typography for whatever you're playing on Spotify. Every line of the song becomes its own full-screen scene, and each word lands as it's sung. The colours come from the album cover, and the style follows the genre: shoegaze blooms and dissolves, metal tears the screen, folk writes itself on a page.

Words that mean something act it out: *fall* slumps, *burn* burns, *heart* beats, *wind* leans. There are 102 of these moves (`moves.js`), for about 1,700 words in English, French and Spanish (`sense.js`), and up to four words in a line can have one. Words a song keeps coming back to that aren't on the list get a move made up for them, the same one all through that song, in any language. Sing a colour and the whole frame floods with it, on the word. Verses hold back so the chorus, with a colour of its own, can hit harder. "The" and "of" stay small, tucked in beside the words that matter. When nobody sings, the title, the artist and the last long note become the picture.

Sixty-three scenes are shared between the genres (they live in `scenes/`): words pile up, melt, shatter like glass, climb a flight of steps, bulge under a lens, stretch like taffy, stand as monoliths, fly past the camera, ripple on water. Each genre and each vibe has its own favourites. Every genre also has one signature scene that nobody else gets and that's in every one of its songs: fly-posters for Hip-hop, a forge for Heavy, a dragged photocopy for Punk, a lit paper cut-out for Quiet, painted planks for Country (`styles/loud.js`, `styles/warm.js`).

Hip-hop and hyperpop also listen for rhymes (`rhyme.js`): a verse stacks up into a wall, words that rhyme share a colour, and each new rhyme makes the earlier ones jump. It works out rhymes by sound in English, French and Spanish.

Words in brackets are backing vocals, so they get the other half of the screen, in another hand, and the two voices push the line between them back and forth (`scenes/voices.js`).

No scene gets to hog a song: past a tenth of the time on screen, it starts to tire and the others get their turn. Each song has two ways through its breaks as well, out of five: a shape that opens, stereo columns, a sunburst, tiles that turn on the beat, or rolling waves. All of them finish as the singing starts.

Lettering fills the screen. Every shot is a camera move, cuts go up and down as well as across, and a held word grows taller as well as longer. On a phone held upright, one-row scenes turn on their side, and neon signs hang letter by letter. Very long words are broken over a few rows there, and Japanese, Chinese and Korean run down the page with every character standing up.

About ninety things you can picture (*moon*, *fire*, *rain*, *heart*) get a picture as big as the screen behind the line, from the bold cut of [Noto Emoji](https://github.com/googlefonts/noto-emoji). Any one picture comes up at most twice in a song, and never in "reduce motion".

No song uses all of them. `director.js` gives each one a small cast of scenes for its verses and another for its choruses, one idea that keeps coming back (a sun, a frame, the song's own title), and a climb: verses stand back, each chorus moves in closer than the last, and the final one gets everything.

Songs remember, too. `traces.js` reads the lyrics ahead and picks the word a song keeps returning to. The first time it's sung it leaves a mark: cut into paper, wiped into a misted window or burnt into the dark, whichever suits the genre and vibe. Each return goes deeper, and the last one breaks through into the colour the rest of the song plays in. If no word comes back and the song is a short one with a long silence in it, the last word sung leaves its shape there instead. Songs that give it nothing to work with are left alone, and so are the films made for one song. The scenes are in `scenes/traces.js`.

Two places remember who has been there (`scenes/returns.js`), whatever the song. On a wet bus window at night, a sleeve wipes a hole just ahead of the singer. The next lines find the glass still half dry there, and a line that comes back finds its own place open and wipes it wider. In a dark arena, each word of a line gets another block of the crowd to hold their phones up. When the line comes back they know it, and spell its biggest word in lights.

The scenery listens to the singer (`Shape.voice` in `shape.js`). It knows from the lyrics and their timing when a note is held, when words are hurried, and when somebody shouts or sings backing. On a long note the reflection on the water stretches, ink bleeds and the camera leans in, and everything lets go with the voice.

Some scenes come from how a line is phrased (`scenes/craft.js`). Four or more quick words before a long one wind up a spring, and the long one lets it go and stands on it. When a line ends on the word the next one starts with, that word stays put and the two lines fold round it like a hinge. Birds leave their wires as words are sung and circle whichever one is up. Layers of cut paper turn to fit their opening round each word. A line that had a backing singer and comes back without one keeps the other half of the screen lit for them. And in a song where no word keeps coming back, four words from its first line to its last are cut into the same sheet of paper, each deeper, until the last goes through.

Two smaller things get remembered as well (`scenes/again.js`). When a line comes back with a word changed, the page still has the old one on it, and the new word knocks it off. And when everybody goes quiet for a while, the last word sung goes too, but its place stays: a clean patch where letters hung on a sunned wall, a sign that's gone out, a dent in some cloth. The next line's biggest word moves in there.

Plenty of songs are two things at once. When a song's second vibe is nearly as strong as its first, the two share a set piece that comes back two or three times and picks up where it left off (`scenes/pairs.js`): a photo strip for flirty and party, a steel press for dark and fierce, two pictures bleaching on a wall for heartbroken and tender, two halves of a word that nearly touch for flirty and sultry, a high-water mark for heartbroken and hopeful, a word and its reflection for dreamy and heartbroken, and a knot for tender and party. Picking a vibe yourself turns that off for the song.

Eight of the scenes were made for quiet songs, which have the longest lines and the fewest places to hide: words wiped into a fogged window, pressed into thick paper, laid on tracing paper, hung from threads, thrown on a wall by late sun. Nothing in them shakes.

It moves fast. If you're sensitive to motion or flashing, turn on "reduce motion" on your device and it holds still. **Flash harder** makes choruses strobe and brings the lightning to the Until I Drown film, which isn't safe for people with photosensitive epilepsy. It's off in the demo and on once you've signed in to Spotify; switch it off under **Adjust**, **Look**, and that's remembered.

## Run it

```sh
python3 -m http.server 8888 --bind 127.0.0.1
```

Open <http://127.0.0.1:8888/>. A silent demo plays until you press **Connect Spotify**, which walks you through a one-time setup:

1. Create an app in the [Spotify developer dashboard](https://developer.spotify.com/dashboard) (needs Premium). Choose Web API.
2. Add `http://127.0.0.1:8888/` as a redirect URI. Spotify doesn't accept `localhost`.
3. Paste the app's client ID into the page. There is no client secret to handle.

Your sign-in stays in your browser. On a phone, the page can only read what's currently playing. On a computer it also asks to control playback, which it only does when you press something in the **Studio**.

## On a computer

Open the site in Chrome or Edge and press **Install**. If the browser doesn't offer to do it by itself, the button shows where its menu hides it. Big lyrics then gets a shortcut and a window of its own, and the first click on the lyrics fills the screen (browsers insist on that one click). Double-click or `F` goes in or out. The title bar takes the song's colour, the keys are written on the buttons, and on a big monitor everything is a size up. If the music has been paused for five minutes, the monitor may go to sleep again.

It isn't the phone version stretched. Seven scenes exist only where there's room for them (`scenes/widths.js`): a row of panels that shove each other aside, a strip of words wider than the screen with a camera running along it, a dark stage with a spotlight for every word, hills that words rise behind, a split screen with six cameras, a wall of forty screens and a round room you stand in the middle of. They take about a third of the lines, in every genre, when the window is at least 1200 wide and clearly wider than it's high. Phones, tablets and clips never get them. If a monitor is too much for the graphics, the picture gets a little softer before it gets choppy, down to about 1080p (`desk.js`).

Computers also get the **Studio** (`T`), where everything that can be set for a song sits on one timeline. See [The Studio](#the-studio).

## On your phone

Host the folder somewhere with `https` (GitHub Pages works), open it on the phone and press **Install**. On an iPhone, that shows you how to add it to the Home Screen. Add the site's address as a second redirect URI in your Spotify app.

The app itself is stored on the phone. It still needs the internet to ask Spotify what's playing and to fetch lyrics. New versions are picked up when it opens. If you add a file, list it in `sw.js`.

## Keys

| Key | Does |
| --- | --- |
| `F` | Full screen |
| `R` | Remix: give this song a different look |
| `A` | Open or close **Adjust** |
| `T` | Open the **Studio** (on a computer) |
| `B` | Tap the beat |
| `E` | Draw the energy |
| `S` | Snap words to the beat |
| `C` | Save part of the song as a video |
| `[` `]` | Show lyrics later or earlier, by 0.1 s (handy for Bluetooth delay) |

## Adjust

The strip at the bottom only has the song, **Remix** and **Adjust**, and hides when you leave it alone. **Adjust** opens a panel, and the show shrinks to a live picture next to it so you can see what each change does. Tap the picture, press Escape or **Done** to go back.

- **Look**: genre, vibe, how big each part is, harder flashing.
- **Timing**: lyrics earlier or later, tapping words or the beat yourself, the Studio (on a computer), snapping to the beat.
- **Words**: how fast letters appear, and how words are spelled.
- **More**: saving a clip, installing, forgetting your taste, disconnecting.

On a computer, once a song has timed words, everything with a place in the song moves into the **Studio** instead: tapping, energy, the beat, spelling, letter speed and clips. `B`, `E` and `C` open it at the right row. **Adjust** keeps the quick things, and **Tap timing** for as long as some lines have no time yet.

The panel is in `panel.js`.

## Styles

Pop, Dreamy, Heavy, Electronic, Hip-hop, Groovy, Quiet, Indie, Punk, R&B, Jazz, Country, Retro and Hyperpop. The genre comes from the artist's tags on [MusicBrainz](https://musicbrainz.org). If it guesses wrong, pick another under **Adjust**, **Look** and it's remembered for that artist.

However wild a scene gets, the word being sung can be read while it's sung. The smearing, shattering and melting happen to its edges and its neighbours, or wait until it's been heard.

### Shared effects

In `effects.js`, each entrance has its own landing. A stamp compresses once, a skid slides to a stop and a swing rocks back. Short syllables travel less. Letters can react in sequence after contact. The clock comes from the word timestamps, so seeking and exporting a clip give the same pose.

The genre picks a lettering finish unless a complete look supplies one. Screen print, pressed ink, enamel, steel, glass and phosphor use the existing cover palette. Book type stays flat. Only the main live lettering gets that treatment. Masks, special inks, still layouts and films made for one song keep their own rendering.

In `show.js`, a shared transition fits the silence after the last word. A gap under 65 ms gets a clean cut at the incoming word. `grounds.js` draws the genre backgrounds and `airs.js` supplies the light, weather and movement for most vibes. The scene and font choices still come from the song's existing plan.

When a hook comes back to the torn paper, the elastic or the shadow play, it finds what it left there: the first tear is still in place with a new layer ripped open behind it, the pins carry more strands, and the blinds stand further open. A held note stretches the elastic band itself, and grows inside its box in the crowd.

### Vibes

Tags describe an artist, not a song, so each song also gets a vibe: Sultry, Flirty, Tender, Heartbroken, Dark, Fierce, Party, Sunny, Hopeful or Dreamy. `vibe.js` works it out from what the words mean, how it's sung, the genre and, when [ReccoBeats](https://reccobeats.com) knows the recording, how it sounds. What counts for how much was learned from about 900 songs labelled by hand (`training/`), and the result is `learned.js`, a table of 9,000 words and their pull on every vibe. It all runs on your device.

On 144 other songs it picks a fitting vibe about 7 times in 10 when it answers, and it stays quiet on the 1 in 10 it's least sure of. Songs are rarely one thing, so the whole mix is used for choosing the look, not only the winner. It mostly knows English: other languages lean on sound, genre and a few hundred common words.

Genre and vibe are settled together when an artist's tags fit several genres.

A vibe does two things. It settles arguments: an artist tagged with both electronic and R&B gets satin for a slow burner and lasers for a dance track. And it dresses the genre (`airs.js`): what drifts behind the words, which scenes come up, how dark it is and how hard words land. Dreamy, Quiet and R&B keep their own scenery and only change which scenes they favour.

Heartbroken and Party have nothing drifting behind the words. The words act the vibe out instead, in every genre (`scenes/manners.js`):

- **Heartbroken**: nothing holds. Lines come apart in the middle, hang from one corner or lose a letter at a time, and a long word sags until it tears.
- **Party**: nobody has any personal space. Words pile up, squeeze the ones underneath, shove each other aside and hop on the beat.

They take up to three lines in a row, then hand over to the genre for two, and every chorus starts with them (`Director.runs`). In the genre's own scenes the same thing happens in small: sung words slip a little, or everything hops. Words still light up exactly when they're sung. The other vibes will follow once these two have proved themselves.

Every vibe except Hopeful also has a picture of its own to go behind the words, switched off for now because it made songs stutter. Add `?encore=1` to the address to try it, painted in the background by `encore-worker.js` so that the words don't wait for it: rain on a window, a pool, lanterns over a lake, an eclipse. It's one moving picture for the whole song, so it carries on through the cuts, and each scene shows it its own way: on the wall, in the floor, through a panel. Capri painted them (`encore-art.js`), and `encore.js` puts them on the scenes. It holds back where the picture comes close to the brightness of the words, and redraws less often on a device that's struggling. [ENCORE.md](ENCORE.md) explains how to add a scene. Songs with their own film, Hopeful and Reduce Motion do without.

If it misreads a song, pick another vibe under **Adjust**, **Look**, or **None**; that's remembered for the song. Songs with their own film have no vibe.

Hopeful goes further and takes the whole song outdoors (`hopeful.js`): words stand on ridges, in clouds and long grass, in sea foam and under water, in the genre's own lettering. A day goes by over the song. Verses wait for the light, a chorus is a sunrise, a bridge is the night before the last one, and the cover tints the sky. The landscapes are in `outdoors.js`, worked out by the graphics card with no drawings or photos, and drawn with more or fewer points depending on what the device can keep up with. A song has to be about hope to get this by itself, but you can pick it for any song.

Colours follow the cover's own shades at their own brightness. A black and white cover stays black and white, plus one accent: the faint tint or small patch of colour it has, or else the genre's `spot`.

Artists have colours too. `tones.js` looks up as many as eight of the artist's album covers on iTunes, finds the shades that keep coming back, and mixes them with the current cover's. A few bands are so tied to a palette that it's written down: TV Girl is always their pink and blue.

How hard words shake the screen follows the song's pace as well as its genre: a slow song barely moves, and Dreamy and Quiet never shake.

### Complete looks

Two pop songs needn't look related. `looks.js` holds ten complete looks, each with its own lettering, inks, scenery and finish: Riso print, Swiss poster, Supergraphic, Cut paper, Phosphor, Rave flyer, Playbill, Widescreen, and Cyanotype and Nocturne for quiet songs. They still take their colours from the cover, apart from Cyanotype, which is blue on principle.

### How a song finds its look

`mind.js` puts every song on seven scales: calm to intense, clean to rough, old to new, electronic to handmade, gloomy to cheerful, serious to playful, and for one person to for a crowd. The vibe mix, the measurements, the tempo, how fast it's sung, the genre and the release year all move it. Every look, typeface and scene has a place on the same scales, and whatever is nearest wins. Similar songs differ a little, so they don't all end up in the same outfit.

### What it learns from you

- **Remix** away from a look and it, its lettering and the scene that was on count for less, mostly on songs like that one. A few of those and it stops suggesting it there.
- **Stay** for most of a song and its look counts for a little more, and for a lot more if you remixed your way to it.
- **Save a clip** and what's in it counts for more still.
- **Pick another vibe** and that singer's other songs lean that way too.

A song keeps its look once it has settled in, until you remix it or change its genre or vibe. All of this stays in your browser. **Forget my taste** wipes what it learned.

To change how a style behaves, edit `MOODS` in `show.js`, or its file in `styles/`. The genres there each have scenes nobody else gets: slides and film for Indie, ransom notes and torn paper for Punk, satin and lacquer for R&B, record sleeves for Jazz, playbills and sunsets for Country, a night drive and a bad VHS tape for Retro, pop-up windows and jelly letters for Hyperpop. `styles/signatures.js`, `styles/loud.js` and `styles/warm.js` add one or two more to every genre. To add a genre, copy one of them, give it tags in `genre.js`, and list the file in `index.html` and `sw.js`. To change which genres lead to it, edit `MOODS` in `genre.js`. The words that act, in English, French and Spanish, are listed in `sense.js`, and how they do it is `ACTS` in `moves.js`. Common ones like "love" or "never" only act when they're held. Dreamy and R&B songs only use the smooth moves, listed in `GENTLE`. What appears behind a word that fills the screen is `SETS` in `show.js`. Each song also has a word of its own, the one it keeps coming back to (`starOf` in `sense.js`), and a move put together just for it (`compose` in `moves.js`) that grows with every chorus.

### Made for one song

Files in `songs/` give a single song its own scenes, inks and shot-by-shot script. "Godzilla" by Eminem and Juice WRLD gets a different type treatment for each scene. Words sit between gold fangs, ignite a bomb, trail a racing jet, light up a pixel arcade or land on a torn wildlife poster. Each set has up to six stagings (`takes`: a camera move plus a layout), so words turn up inside the throat, chase the jet screen by screen, arch over the eclipse, hang down a phone from top to bottom or scroll past in a reel. A set or a layout doesn't follow itself, a line that returns finds its set again played another way, and each set leaves in its own manner: through the teeth, as a blast, as slime. When the pace stays high near the end, four laps with a reading spot each take over, down to a couple of giant words at a time. The last shot drops the mic. The painter exposes `.art(g, t)` and `.lyrics(g, t)` separately. "Louise" by TV Girl is *Cat Eyes*: two ink cats stand in for the couple, all of it drawn, down to the little frames in the contact sheet. What a line is about picks its set (`PLOT` in `songs/louise.js`), and the words act it out: they climb the blankets, lie down, fly out of a mouth, sit in the two lenses of her glasses or get a shoe's toe. When a line comes back the couple have drifted: the tails let go, one shoe dances alone, the heart's halves lie either side of the words and she's missing from her own pictures. In the long way out they part, and the heart earring keeps swinging after the pink cat slips out of the picture. Each shot exposes `.art(g, t)` and `.lyrics(g, t)`, and both follow one camera. "FEVER" by Buckshot and fakemink is shot on a thermal camera. "Under Your Spell" by Snow Strippers plays like a night remembered in camera flashes. A jewelled locket returns in different colours, then appears in the eye. A flip phone cracks on the drop, a lily opens under red light and a barbed heart takes another ink impression with every repeat. Each set has its own colours, typeface and up to four stagings (`takes`: a camera move plus a layout), and a line that returns to a set gets the next one: the camera falls through the keyhole on the title word, words ring the iris or the clock, blinks turn the pages, "scars" is cut in two. "Permanent" is printed while the words around it get rubbed out completely. The instrumental cuts follow the loop fitted to that performance, as mirrors, split screens and a travelling wall of windows. Each shot exposes `.art(g, t)` and `.lyrics(g, t)` for editing. "No Other Heart" by Mac DeMarco is *Borrowed Air*: foil balloons in a photo studio, a red heart for him, a blue one for her and a gold one for whoever hers is tied to. The camera follows the singing down a raindrop, along a ribbon or up after a few words at a time, a flower loses a petal on each word, and a line that returns is staged another way in other colours. `songs/heart.js` builds the shapes in WebGL with a Canvas fallback, inflates the letters of "heart" from the font's own outlines, and exposes `.art(g, t)` and `.lyrics(g, t)` separately. "Taking What's Not Yours" by TV Girl is everything the two of them left at each other's places, 3D models under one pink lamp and one blue one (see `things/README.md`), and in the chorus the words steal each other's letters. "mirrors demo" by overtonight throwaways is a low-resolution 3D world out of a 2000s game, in the cold greys of the "SWAT" cover, where the mirrors come down one by one and end up dumped outside. The flame that sings it lights the rooms, and words cast real shadows. "it's like i'm not even here" by mthu goes the other way: every sad line is handwritten into a sunrise, a night sky, a meadow or the edge of the Earth, all worked out live by the graphics card. It draws its own rooms and real reflections with WebGL, and shows plain lettering where that isn't available. Its sped-up cut is another film, "Window Seat": a day goes by outside a train, from rain on the glass through fields and snow to a storm, with the words out in the landscape. When the singing stops the window goes dark and shows the empty seat beside you, and then the sea. The art is Capri's (`songs/window-seat.js`, which also runs as a worker so the views are ready before they're needed), and `songs/seat.js` is the journey and the lettering. "Virtual Insanity" by Jamiroquai rebuilds the room from the video, with the words as its furniture: solid letters that glide in, push each other up, and get squeezed by the walls, flooded, twisted and taken underground, on the song's own beat (see `room/README.md`). "Until I Drown" by Tears for Fears is one night on black water that never stops rising, ankle-deep in the first verse and over the lens by the last chorus. The water is traced ray by ray, so the words standing in it are really reflected, bent, set alight, frozen over and swallowed; without WebGL 2 it's a flat waterline instead. "Sweetest Pie" by Megan Thee Stallion and Dua Lipa opens a pastry shop after midnight: words take bites out of themselves, freeze over or get sliced in two, and the raps drive round chequered corners or ride the rim of a spinning plate. Chrome letters race through the fast lines, cherry syrup hangs over the counter and a slice of lattice pie slides out when the title lands. The whole film is drawn on the canvas from the words and their timings. To add another, copy the shape of `songs/godzilla.js`, then list the file in `index.html` and `sw.js`. Picking a different style from the menu is remembered for that song only. "Superficiel" by BLOWSOM is a jewellery advert. A clockwork butterfly sheds its pearl finish, revealing cardboard, tape and two screws. In the advert the words are pearl, and the title's dots are the screws. Backstage they're marker on torn tape. A long line is cut into screenfuls with a camera angle each, the wings beat on the words that matter, and a chorus comes back from the same angles so you can see what's come loose. The final pullback shows the advert running on a studio monitor. Without timings, the title takes the lead until you use **Tap timing**. The song's painter exposes `.art(g, t)` and `.lyrics(g, t)` so you can rehearse the picture and the live words separately.

"Headlock" by Imogen Heap takes place on a malfunctioning artificial window, in an unofficial, non-commercial fan tribute to Wrong Organ's game *Mouthwashing*. Jimmy and Curly are adapted from stills of the game, and the mascot Polle and the props are drawn after it; the characters and names belong to their owners, who haven't made or endorsed this. The door is kept for the title: it creeps in on the words before it, then shuts as "headlock" is sung. Between its visits something else in the ship closes on the word: an eye, an axe, the foam. Each of the 16 rooms can be staged several ways, with its own layout, camera move and way for letters to arrive, and no two shots in a row are the same room. Words can hang in the pupil, burn as candles, run along warning tape or lie reflected in the water. The camera moves inside the picture, so the one dead pixel never does. The wall behind Jimmy repeats only words that have already landed. Every room exposes `.art(g, t)` and `.lyrics(g, t)` separately, and the film follows the current timing, spelling and letter speed, with no bundled song or lyric file.

The pictures are grey photos in `photos/`, printed in each song's colours by `plate` in `show.js`. The Open Images photos are licensed CC BY 2.0. The two game portraits have separate credits. See `photos/credits.html`, which the app links to while one of these styles is on. To add one, credit it there, list it in the song's `photos` and in `sw.js`, and raise the cache number.

## The Studio

Press `T` on a computer. The show keeps playing at the top, settings for the whole song are beside it, and below is the song on a timeline. Everything you change shows right away, **Undo** covers all of it, and nothing is kept until you press **Save**. Click a row's name to fold it away.

- **Energy**: draw how big each part should look, playing or paused. The dotted line is the app's guess. The right mouse button, or **Rub out**, gives a part back to it.
- **Words**: each word is a block, and its letters are as wide as the note is long. Drag one to move it, or pull its right edge to hold it longer. Drag the bar under a line to slide the whole line, and with **Slide later lines too** everything after it comes along. Hollow words are guesses. The box above the timeline spells the word you picked, or stretches its letters. **Tap along** times words as you hear them, and puts your taps on the timeline so you can drag the bad ones right.
- **Beat**: **Tap along** to find it, and drag the lines if they're a little off. Words you drag catch on a beat when they come close. Hold Alt, or switch **Snap to beat** off, to put them anywhere. **All on beat** moves every word to the nearest one.
- **Clip**: drag the block over the part you want and pull its ends, from 3 to 60 seconds, then press **Make video**.

| Key | Does |
| --- | --- |
| `←` `→` | Move the word (or line) by 0.02 s. On the beat or the clip, move that |
| Shift `←` `→` | Hold the word shorter or longer |
| `↑` `↓` | Previous or next word. On the energy, lift or lower the line you picked |
| `Enter`, or a double-click | Play from just before the word |
| `Space` | Play or pause. While tapping, tap |
| `T`, `B` | Tap the words or the beat, and again when you're done |
| `Backspace` | Take the last tap back |
| `L` | Loop the line |
| `+` `-`, or Ctrl and the wheel | Zoom |
| Ctrl `Z`, Ctrl Shift `Z` | Undo, redo |

There's no waveform, because Spotify doesn't share the sound. Words are placed by ear, which is what playing from a word and looping a line are for. Those need Spotify Premium and permission to control playback, so if you signed in before the Studio existed, it asks you to sign in again. Everything else works without. If the next song starts while you're in the middle of something, your changes are saved. What you place by hand stays exactly there: the beat doesn't tidy it up afterwards. **Original timing** throws your timing away and keeps the rest.

The rules for what may move where are at the top of `studio.js`, and the screen is below them. It edits one object that holds all of a song's settings. Until it's saved, `app.js` reads that before what's kept in the browser (`saved`).

## Where the lyrics come from

[LRCLIB](https://lrclib.net), a free community library. Some songs have a time for every word. Most only have one per line. For those the app searches a second time in other words, since a search stops at twenty results, and if another edition of the song has a time for every word, its rhythm is borrowed line by line. What's left is worked out from how tightly the singer packs their lines (`singing.js`). Songs without timed lyrics, and instrumentals, play with their title and the artist's name instead (and, if the words are known but not timed, the lines the song keeps coming back to), using the same scenes as any other song.

When several people have timed the same recording, their versions are compared, and lines that most of them disagree with are moved (`agree` in `lyrics.js`). Lines crammed together faster than anyone could sing them, usually verses that a short version of the song leaves out, are dropped (`uncrush`). Word-by-word timing made by a machine doesn't count as a person, even when someone has uploaded a copy of it, and two people who agree can overrule it. Spotify's reports of where you are in the song can be stale, so `clock.js` leans on the freshest ones. If a song still drifts, **Copy timing report** gives you the readings and lyric versions behind it. Lyrics for the next song in your queue are fetched while the current one plays, if Spotify allows it.

### Timing a song yourself

**Tap timing** plays along with Spotify while you tap each word (or just each line) as you hear it. Click, touch, or press space, `F` or `J`, and hold for long notes. The word being sung lights up and the next one to tap has an outline, so you can also skip back and watch whether your taps were right. Lines you don't tap keep the timing they had, so you can fix only the bad parts and add more later. It also works for lyrics nobody has timed. Your timing is kept in that browser only, and wins over LRCLIB's until you press **Remove my timing**. The logic is in `tap.js`.

On a computer, the **Studio** does this on a timeline. See [The Studio](#the-studio).

### Timing songs from your own files

On a computer, drop a song anywhere on the window, or several, or a folder. Big lyrics listens to it and works out when every word starts and ends, and where the beat falls. If that song is playing, its words move into place at once. **Adjust**, **Timing**, **From your files** has a button that does the same.

The first time, it downloads 469 MB to listen with and keeps that in the browser. It runs on the graphics card, in the background, while the show goes on. Without a graphics card it still works, but takes many minutes a song.

It never downloads music, and the songs stay on your computer. Only the title, artist, album and length go out, to find the words on LRCLIB. Songs bought from a shop or ripped from a CD work; Spotify's own downloads are locked and don't. It goes by the file's tags, or else by a name like `Artist - Title.mp3`, and takes a file for the song that's playing if the two agree on name and length. A copy that's more than three seconds longer or shorter is another version, and isn't used.

The voice is separated from the music ([Demucs](https://github.com/adefossez/demucs)), a model that knows what letters sound like ([MMS](https://docs.pytorch.org/audio/stable/tutorials/forced_alignment_for_multilingual_data_tutorial.html)) finds the words in it, and the ends come from where the voice lets go. It listens three times in slightly different ways. Words the three don't agree on are marked as guesses, hollow in the **Studio**, so you know where to look. Ad-libs that aren't in the lyrics are passed over. Songs it can't follow are left out, with the reason.

The beat is found separately, by networks trained to tap along ([madmom](https://github.com/CPJKU/madmom)) and a search for the run of beats that fits what they hear best (`foot.js`). It doesn't need the song to keep one tempo: a drummer who drifts, speeds up or changes tempo halfway is followed. Stretches where there's no clear beat are left without one. See [The beat](#the-beat).

Your own timing always wins over this, and this wins over LRCLIB. Songs are matched by title, artist and length, and if your copy starts later than Spotify's, the words are moved to fit. Like everything else you add, it's kept in that browser only.

| File | What it does |
|---|---|
| `drop.js` | Reads tags, recognises the song and works through the queue |
| `listener.js` | The worker: fetches the models once, checks them and runs them |
| `ear.js` | Everything around the models, from the sound to a time for every word |
| `foot.js` | Finds the beat |
| `heard.js` | Keeps the results and finds them again |

The models and the engine that runs them ([ONNX Runtime](https://github.com/microsoft/onnxruntime)) are on the branch `listening-models`, which is never merged. `listener.js` names the exact commit and the SHA-256 of every part. Meta shares the MMS model for non-commercial use only, and the same goes for madmom's networks ([CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)).

There's also an older helper that does the same outside the browser, `helper/timing.py`. It doesn't listen for the beat. It needs [uv](https://docs.astral.sh/uv/) and about 5 GB. Run `uv run helper/timing.py "/path/to/songs"`, or on Windows drop a folder on `helper/Time my songs.bat`, then load the `Big lyrics timing.json` it leaves there with **Load timing file**. It also takes words from a `.lrc` or `.txt` file with the same name as the song.

### The beat

**Tap beat** (`B`) is for songs that keep one tempo. Tap along for at least eight beats, and cuts, pulses and slow movement land on them; calm songs breathe with the beat instead of being knocked by it. Words only move if they were within about six hundredths of a second of a beat or half beat. Taps are never perfectly even, so one round is only sure for a while either side of it, which the bar at the bottom shows. Another round further on carries it through the song. If the taps don't make one steady tempo, it says so and saves nothing.

**Snap to beat** (`S`) goes further, for lyrics that are a little sloppy: every word moves to the nearest beat, half beat or quarter beat, by at most about a sixth of a second. It places a line at a time, so words never swap or pile up, and it allows for taps that are all a bit late. It needs a beat, tapped, heard or looked up, and leaves lines alone where the beat isn't known or the words are too fast. It starts switched on for songs you timed yourself with **Tap timing**, and off for the rest, because a singer who drifts off the beat on purpose gets straightened out. The app remembers your choice for each song.

Spotify's idea of where you are is off by a slightly different amount every play. Eight taps on a beat you saved before show by how much, and move the lyrics to match until you pause or skip. That lines things up with the play you first tapped on, so get the lyrics in sync before you tap. The beat is kept in that browser, per song. The sums are in `beat.js`. Songs with their own film keep their own cuts.

Songs you've [dropped on the window](#timing-songs-from-your-own-files) need no tapping, even if their beat isn't even. Your taps still win: one round moves the whole beat that was heard. If you've timed the words yourself, those stay and only the beat comes from the file.

Many other songs released before 2022 need no tapping either. The app looks the recording up on MusicBrainz by its ISRC, then asks [AcousticBrainz](https://acousticbrainz.org) for its list of beats. That project stopped collecting in 2022, and it can take most of a minute to answer the first time. A list is only used if it was measured on a copy within 0.2 seconds of Spotify's length, because other copies can start half a beat off. **Tap beat** still works on those songs: one round corrects the whole list, and you can turn the looked-up beat off.

### How a song goes

The app never hears the music, so `shape.js` works out how a song goes from its timed lyrics: which lines come back, how fast they're sung, how long notes are held, and where the singing stops. That gives an energy from 0 to 1 for every moment. Quiet parts get gentler scenes with the lights down, choruses get the big ones, a bridge gets scenes (and, if there are enough, colours) of its own, and the picture winds up before a chorus and opens on its first word. It's a guess: a quiet last chorus will still look like a big one.

[ReccoBeats](https://reccobeats.com) fills in what lyrics can't say. The app sends it the Spotify ID of the song (and of the next one in your queue), and gets back how energetic the recording is as a whole and its tempo. The first makes a slow song over a wall of guitars look as loud as it is. The second lets one round of **Tap beat** reach much further. Songs it doesn't know go by their lyrics alone. Answers are kept in your browser.

**Draw energy** (`E`) replaces the guess. Slide a finger or the mouse up and down while the song plays: high for huge, low for quiet. Whatever you don't draw keeps the guess. It's kept in that browser, per song.

Words held for a long note are spelled the way they're sung: "run" turns into "ruuuuun", and the extra letters arrive while the note lasts. At most one word in a short line stretches, or two in a long one. Lines that only have a start time are left alone, because how long each word is held is a guess, and so are scripts other than Latin. **Spelling** lists the song's words, so you can make one longer or shorter or spell it the way you hear it ("gonna"), and switch the automatic part off. Your spellings are kept in that browser, per song, and apply everywhere the line comes back. The rules are in `trail.js`; a scene gets the spelling from `says(word)` and each letter's arrival from `lag(word, letter)`.

The letters of a word keep pace with the singer too. In a quick song they land together; in a slow one each word is spelled out over about 60% of the time it's sung. The song decides, from how long its words usually last, and **Adjust**, **Words** says which way it went ("Match: Slow"). Pick another one there to change it for that song, from "All at once" to "As long as the word". The logic is in `letters.js`. A few scenes cut or light up whole words and can't do this, so slow songs see less of them.

## Saving a clip

**Save clip** (`C`) turns 10, 15 or 30 seconds of a song into an upright 1080 × 1920 video, ready to post. Slide to the line it starts on or jump to a chorus, watch it go round, and make it. It ends at a cut near the length you picked, so no word gets chopped.

The clip isn't a recording of your screen. Every scene is worked out from the time in the song, so `clip.js` draws the frames one by one at full sharpness and takes as long as it needs. A slow phone gets the same smooth 30 frames a second as a fast one. It's all done on your device, and nothing is uploaded.

It has no sound, because Spotify doesn't share it. Add the song where you post the clip; the app tells you what moment to start it at. **Flash harder** is always off in clips. The button only shows up in browsers that can make video (H.264 through WebCodecs).

## Tests

```sh
node --test
```

The timing helper has its own, which need no downloads beyond numpy: `uv run --with numpy python -m unittest discover helper`.

`vendor/fonts/` holds the typefaces with their licences (OFL or Apache 2.0). The word meanings behind `learned.js` come from [wink-embeddings-sg-100d](https://github.com/winkjs/wink-embeddings-sg-100d) (MIT, see `training/LICENSE-embeddings`), which is built on [GloVe](https://nlp.stanford.edu/projects/glove/) (public domain). `vendor/js-yaml.min.js` is [js-yaml](https://github.com/nodeca/js-yaml) (MIT).
