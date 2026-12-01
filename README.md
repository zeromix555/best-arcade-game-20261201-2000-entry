[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/zeromix555/best-arcade-game-20261201-2000-entry/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/zeromix555/best-arcade-game-20261201-2000-entry/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# Lumen Moth — Neon Harvest

A complete original arcade game for the make.fun competition
[best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000):
fly the lumen moth through the neon void, gather the light, and dodge the
insects that want it back.

## How to play

Open `game/index.html` in desktop Chrome (or `node serve.ts` and visit
http://localhost:8080). Keyboard + mouse, no network, no install.

- **WASD / arrows** fly · **mouse** aims · **click / Space** fires pulse bolts
- **Shift** dash (with a cooldown) · **P** pause · **R** instant rematch · **M** mute

## The rules

- **Gather light** — orbs (+25) drift toward you up close; star shards (+150)
  are rare; a heart (+1 life) is rarer still.
- **Risk pays double** — kills inside the red danger ring around the moth pay
  2x. Chain kills within 3 seconds to raise the combo multiplier (up to x5).
- **Waves escalate** — wasps chase, drifters wobble, splitters burst into two
  fast children, stingers telegraph then lunge. Clear a wave for a bonus.
- **3 lives** — a hit costs one and breaks the combo; the moth flashes while
  invulnerable. Game over shows the final score; R restarts instantly.

## What is inside

- `game/src/config.js` — every tuning number and colour, in one place
- `game/src/random.js` — seeded RNG so waves and screenshots reproduce
- `game/src/input.js` — keyboard + mouse, read once per frame
- `game/src/audio.js` — synthesised WebAudio SFX and bass pulse, no files
- `game/src/entities.js` — the moth, bolts, void insects, light, sparks
- `game/src/waves.js` — the spawn director: wave size, mix, rest, banner
- `game/src/render.js` — nebula field, moth, insects, bolts, pickups
- `game/src/hud.js` — score at the top, lives in a corner, wave, combo, screens
- `game/src/shots.js` — deterministic `?shot=` states for the screenshots
- `game/src/main.js` — loop, state machine, collisions, scoring

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with the vendored make.fun
library. `screenshots/` holds 4 real renders of the game's own code, taken
headless in Chrome.
