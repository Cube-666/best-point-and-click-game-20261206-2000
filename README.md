# best-point-and-click-game-20261206-2000

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/Cube-666/best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/Cube-666/best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**The Last Light of Gull Rock** is a small, complete point-and-click adventure about Mira, the keeper of a one-woman lighthouse, on the evening the lamp goes out and the door key goes missing. Three supply boats are due after dark, the sun is already in the sea's pocket, and the only other resident of the rock is Barnaby, an elderly gull who saw everything, remembers most of it, and dispenses both in the order that amuses him most. You explore one hand-painted island at dusk — a beached rowboat, Barnaby's post, the striped tower and its stubborn door — searching, talking, and using what you find in the classic manner: click an item in Mira's pockets, then click the place it belongs.

The puzzle is a kind chain of three steps with no dead ends: find where Mira ate lunch, open what the key opens, and feed the lamp before full dark. Every wrong idea gets its own written answer, Barnaby's advice improves as you progress, and a hint key is always there if the gull's dignity gets in the way of clarity. The whole scene is drawn in code on a 1280×720 canvas — gradient dusk, animated swell, a walking keeper with a streaming scarf, a blinking gull — with synthesised WebAudio for the sea, the lock, and the lamp's hum. There are no image or audio files, no dependencies, and no network calls; it runs offline from static files, and the sky falls to night with a turning beam when you win.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a browser and click **Begin at dusk**. Click hotspots to walk to them and act, click an inventory item to hold it, and click dialogue to advance it. Keys: `H` hint, `M` mute, `R` restart, `Tab` + `Enter` for keyboard play, `1`/`2` to hold an item, `Esc` to put an item away.

## Layout

- `main.ts` — entrypoint: copies `game/` and `screenshots/` to the output directory and writes the dossier.
- `serve.ts` — a tiny standard-library static server for local play on port 8080.
- `game/index.html` — the page, stage frame and control legend.
- `game/src/main.js` — boot, frame loop and the puzzle's interaction logic.
- `game/src/config.js` — stage geometry, timing and the dusk-to-night palette.
- `game/src/random.js` — seeded generators for stars, foam, pebbles, grass, birds and clouds.
- `game/src/state.js` — playthrough state, walking, dialogue queue and hints.
- `game/src/hotspots.js` — the four clickable places, their verbs and keyboard order.
- `game/src/dialogue.js` — every spoken line, Barnaby's stage-aware talks and the hints.
- `game/src/inventory.js` — the brass key, the oil can and the pockets strip.
- `game/src/paint.js` — sky, sea, island, rowboat, post, lighthouse and beam.
- `game/src/characters.js` — Mira and Barnaby, drawn and animated in code.
- `game/src/render.js` — title card, verb line, dialogue box, ending card and cursor.
- `game/src/input.js` — pointer and keyboard handling in stage coordinates.
- `game/src/audio.js` — synthesised sea wash, effects and lamp hum via WebAudio.
- `game/src/shots.js` — staged scenes behind `?shot=cover|boat|door|ending`.
- `shots.json` — the four screenshot definitions.
- `screenshots/` — the staged 1280×720 screenshots.
- `vendor/makefun-game.ts` — the vendored dossier builder used by `main.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=k11s2hyb&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>
