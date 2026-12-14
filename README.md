# DUSKLINE — Twilight Fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/jun18x/best-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/jun18x/best-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

An original twilight fishing game built with vanilla JavaScript and
Canvas 2D — no libraries, no network, runs offline in a desktop browser.
The lake is drawn as a cross-section, so you watch the fish circle your
lure underwater while the sun goes down.

## The game

Twelve casts between golden hour and dark. Charge a cast onto a named
spot (the Lily Pads, the Reed Bed, the Deep Hole), set your lure depth
with **W/S**, and read the bobber: little dips are nibbles, the plunge is
the bite — strike with **SPACE** or a click. Then play the fish: hold to
reel while it rests, let go when it surges, or the line tension snaps it
free. Seven species from Amber Sunfish to the legendary Golden Sturgeon,
each with its own depth, size, weight and coin value; rarer fish bite
deeper, at better spots, and as dusk falls. The catch log counts the day,
and coins buy a longer rod, braided line and a shinier lure in the tackle
shop (**B**; log on **L**, sound on **M**).

- **Sound**: synthesised WebAudio plops, reel clicks and splashes — no
  audio files.

## Layout

- `game/` — the static game: `index.html` plus ES modules under `src/`
  (`config` species/spots/gear, `game` the state machine and rules,
  `render` the lake and HUD, `art` the procedural fish and angler,
  `input`, `audio`, `random`, `shots` the screenshot scenes).
- `screenshots/` — four real renders of the game (title, a cast on the
  Reed Bed, a surging bass on the line, the catch log), staged
  deterministically via `?shot=title|cast|reel|log&seed=7`.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored make.fun
  library in `vendor/`. Run it locally with
  `MAKEFUN_OUTPUT_DIR=out node main.ts`; play locally with `node serve.ts`.
