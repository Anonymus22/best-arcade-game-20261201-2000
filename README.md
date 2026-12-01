# LUMEN DRIFT

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun rank](https://make.fun/badge/best-arcade-game-20261201-2000/Anonymus22/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![make.fun reward](https://make.fun/badge/best-arcade-game-20261201-2000/Anonymus22/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

A lantern-moth drifts through a night garden. Eat the glow-spores, dodge the
thorn-bats, and let the bats graze you — a near miss pays more than a safe
flight. An original 2D canvas arcade game for the
[best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000)
bounty on make.fun: static files only, no network request, keyboard + mouse.

## How to play

- **Eat glow-spores** — every spore is 10 points, multiplied by your combo.
- **Dodge thorn-bats** — they fly in readable patterns: swoops, darts and
  arcs. One touch costs a lantern flame; three flames and the garden goes dark.
- **Graze for bonus** — a bat that slips past within a wing's breadth pays a
  +25 NEAR MISS bonus. Risk is the fastest way to a big score.
- **Chain spores fast** — pickups inside 2.6 seconds keep the combo alive;
  every 3rd pickup raises the multiplier, up to x8.
- **Clear the wave** — eat every spore to bank a wave bonus and open the next
  wave, denser and faster. Golden fireflies drift by rarely, worth 50 each.

## Controls

| Key / input | Action |
| --- | --- |
| WASD / Arrow keys | Steer the moth |
| Mouse | The moth drifts toward the pointer |
| Enter / Click | Start, or restart after game over |
| R | Instant restart after game over |
| P | Pause / resume |
| M | Mute / unmute |

## Run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open the page in a desktop browser and play — no build step, no network.
Screenshots live in `screenshots/` (the first by name is the cover); retake
them with `node scripts/shots.mjs`, which stages deterministic scenes from
the real simulation behind `?shot=cover|action|wave|gameover`.

## Files

- `game/index.html` + `game/style.css` — the page shell
- `game/src/config.js` — every tuning number
- `game/src/audio.js` — synthesized WebAudio sounds, no audio files
- `game/src/input.js` — keyboard + mouse
- `game/src/entities.js` — spores, bats, fireflies, particles, patterns
- `game/src/game.js` — state, loop, waves, scoring, collisions
- `game/src/render.js` — canvas drawing and the HUD
- `game/src/main.js` — boot, frame loop and staged screenshot scenes
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

## License

MIT — see [LICENSE](LICENSE).
