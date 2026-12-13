# Emberfall Banner

[![Competition](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Xcryptoid/best-turn-based-tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)
[![Reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Xcryptoid/best-turn-based-tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600)

A complete, original turn-based tactics game in the browser. Your five-unit
banner holds the west bank of the Ember River; the six-strong Ashen Company
is coming over the stone bridge. Rout them all — or lose the ford.

## How to play

Open `game/index.html` in desktop Chrome (any static file server works too).
No build step, no network requests, no external assets: every unit and tile
is drawn from code, and sound is synthesized with WebAudio.

Each of your units acts once per turn:

1. **Select** a blue-ringed unit. Blue tiles are where it can move
   (Dijkstra over terrain costs); red tiles are enemies already in weapon
   range, green tiles are allies your mender can reach.
2. **Move** to a blue tile, or attack/heal immediately without moving.
3. **Forecast before you commit**: picking a target shows damage, hit
   chance, the counterattack, and every modifier behind the numbers
   (forest cover, hill aim, Shieldwall, Charge, Emberburst splash).
   Enter/click again confirms; Esc steps back, and Esc after moving
   undoes the move.
4. **End turn** (E) and watch the Ashen Company think: each enemy scores
   every reachable tile and target — expected damage, kills, counter risk,
   cover — then walks its path and strikes. Fragile units get hunted.

## The banner force

- **Serin, Banner Blade** — sword and kite shield. *Shieldwall:* +3 defense
  beside an ally.
- **Tova, Ford Lancer** — moves 7. *Charge:* +4 damage after moving 3+ tiles.
- **Wren, Hill Archer** — range 2–3, cannot shoot point-blank. Hills give
  +15 hit.
- **Ilya, Ember Mage** — range 1–2. *Emberburst:* enemies beside the target
  take half damage.
- **Maren, Field Mender** — restores 13 HP at range 1–2. Cannot attack,
  so keep her behind the line.

The Ashen Company answers with two brutes, a fast stalker, a hexer, a
bowman who shoots over the river, and Captain Sable.

## Terrain matters

- **Pinewood** +20 evade, +1 defense, slow to cross.
- **High Hill** +15 hit, +10 evade, +1 defense, slow to climb.
- **Old Fort** +15 evade, +2 defense, heals 5 HP at the start of your turn.
- **Ember River** is impassable; the **Stone Bridge** is the only crossing.
- **Ruined Wall** blocks movement.

Press **V** (or the Danger button) to wash every tile the enemy can strike
next turn in red before you commit to a position.

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Select unit → move → attack / mend / wait |
| Arrows / WASD | Move the tile cursor |
| Enter | Act on the cursor tile (confirm forecast) |
| Esc | Cancel forecast / undo move / clear selection |
| Tab | Jump to the next unit ready to act |
| Space | Wait (end this unit's activation) |
| E | End your turn |
| V | Toggle enemy danger zone |
| R | Restart the battle |
| M | Mute / unmute sound |

Victory and defeat screens report the turn count and who is still standing;
R restarts instantly.

## Structure

The source is split into single-job modules under `game/src/`:

- `terrain-map.js` — the 11×8 battlefield, terrain effects, deployments
- `unit-classes.js` — the ten classes, stats, weapons, abilities, colors
- `pathfinding-ranges.js` — Dijkstra movement, weapon bands, danger zone
- `combat-resolution.js` — forecasts and resolution from one set of numbers
- `enemy-ai.js` — tile/target scoring for the Ashen Company
- `render-board.js` — terrain painting, highlights, cursor, layout
- `render-units.js` — every fighter drawn from shapes, health bars, flashes
- `hud-panels.js` — turn banner, unit card, forecast panel, log, buttons
- `input-controls.js` — mouse + keyboard, stage coordinate mapping
- `sound-effects.js` — synthesized WebAudio cues, no audio files
- `demo-states.js` — deterministic `?shot=` setups used for screenshots
- `game-state.js` — the turn state machine wiring it all together

`main.ts` at the repo root hands the entry in: it copies `game/` and
`screenshots/` to the output directory (`MAKEFUN_OUTPUT_DIR`, else
`/output`) and writes `dossier.json` via `buildDossier` from
`vendor/makefun-game.ts`, copied from the kit unchanged.

Screenshots are real browser renders of the game at `?shot=cover`,
`?shot=forecast`, `?shot=enemy`, and `?shot=victory` (see `shots.json`).

## License

MIT — see `LICENSE`.
