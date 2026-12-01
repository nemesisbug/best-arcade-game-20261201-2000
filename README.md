# Starfall Harvest

[![Starfall Harvest](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/nemesisbug/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/nemesisbug/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the [make.fun "Make the best arcade game" bounty](https://make.fun/bounty/best-arcade-game-20261201-2000). It plays offline in a desktop browser from static files — no network requests, no libraries, no build step.

## The game

You are **Lumen**, a little lantern spirit. Starlight falls from the night sky over a glowing meadow — catch it. Gloom wisps drift down with it — touch one and you lose a life.

- **Catch gold shards** for +10 points each. A shard that reaches the meadow is lost and breaks your combo.
- **Chain catches** to raise the combo multiplier (up to x5). A hot streak sings higher.
- **Nova shards** are rare, cyan, and worth +50 — but they fall beside the wisps, so reaching for one is a risk.
- **Power-ups**: Shield (absorbs one hit), Magnet (pulls shards to you for 6s), Slow Time (halves fall speed for 6s).
- **Waves** escalate: more shards, faster falls, more wisps. Catch the wave's quota to clear it for a bonus.
- **3 lives.** Lose them all and the game-over screen shows your final score, wave reached, shards caught, and best combo.

## Controls

- Move: **WASD / arrow keys** or the **mouse** (Lumen glides toward the pointer)
- **Enter / Space / click**: start, **R**: instant restart, **P**: pause, **M**: mute

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

All art is drawn procedurally on canvas and all sound is synthesised live with the Web Audio API — the game ships no image or audio files.

## Layout

- `game/index.html` — page shell
- `game/style.css` — page styling
- `game/main.js` — boot, input wiring, canvas scaling
- `game/game.js` — loop, states, collisions, scoring, HUD
- `game/entities.js` — spawn factories and the wave difficulty table
- `game/sprites.js` — all procedural drawing (sky, Lumen, shards, wisps)
- `game/audio.js` — synthesised sound effects and ambient pad
- `main.ts` — the make.fun hand-in program (Node 22)
- `screenshots/` — real renders of the game running in Chrome

## Screenshots

The four screenshots are staged through the game's own `?shot=` modes
(`title`, `play`, `wave`, `over`), which fix the starting state and let the
same update/draw/collision code render the scene — the cover is live
mid-play with the autopilot steering Lumen.

## License

MIT — see [LICENSE](LICENSE).
