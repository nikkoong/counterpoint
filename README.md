# Counterpoint

A first-person duelling game where your spells are real chords. You play a young bard who walks five roads to win back the end of a stolen song.

- **About the game, trailer and how to play:** https://nikkoong.github.io/counterpoint/
- **Play it:** https://nikkoong.github.io/counterpoint/play/

It runs in the browser on phones and computers. There is nothing to install.

## Run it locally

There is no build step. Serve the folder with any static server and open it:

```sh
python3 -m http.server 8000
```

Then go to http://localhost:8000/ for the landing page or http://localhost:8000/play/ for the game.

## What is where

| Path | What it is |
| --- | --- |
| `index.html`, `site.css`, `media/` | The landing page, its screenshots and the duel clips |
| `play/index.html`, `play/css/` | The game page and its styles |
| `play/js/duel.js` | The rules of a duel: turns, tension, attacks, shields, steals, duets |
| `play/js/rival.js` | The opponents and how they choose what to play |
| `play/js/theory.js`, `play/js/spells.js` | Keys, chords and the spells they make |
| `play/js/audio.js` | The synth and the backing band. All sound is generated in the browser |
| `play/js/world.js`, `road.js`, `creatures.js`, `bards.js` | The 3D world and characters |
| `play/js/trials.js`, `basics.js`, `lessons.js`, `coach.js` | Tutorials and on-screen hints |
| `play/js/journey.js`, `story.js`, `progress.js` | The roads, the story and saved progress |
| `play/js/main.js` | Input, screens and the main loop |
| `play/lib/` | [Three.js](https://threejs.org) r160, MIT licence |

## Hosting

The site is plain static files, so GitHub Pages serves it as is: Settings, Pages, "Deploy from a branch", `main`, `/ (root)`.
