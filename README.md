# Gobble Gap — a Thanksgiving escape

You are the turkey. The farmer wants you on the table tonight. Run for the
forest gate: across the farmyard, through the barn, and out the back of the
kitchen before the oven door opens again.

![make.fun badge](https://make.fun/badge/turkey-run-game-01.svg)
![rank badge](https://make.fun/badge/turkey-run-game-01/egisiqotuje08/turkey-run-game-01/rank.svg)
![reward badge](https://make.fun/badge/turkey-run-game-01/egisiqotuje08/turkey-run-game-01/reward.svg)

[The bounty on make.fun](https://make.fun/bounty/turkey-run-game-01)

## Play

| Input | Action |
|-------|--------|
| `←` `→` or `A` `D` | run |
| `Space`, `W`, `↑` | jump (coyote time + input buffer, so taps land) |
| `Shift` or `J` | dash: a short burst that slips past a blade |
| `S` or `↓` | crouch and hide — the farmer loses your trail |
| `P` / `Esc` | pause |
| `R` | run again from either end screen |
| `M` | mute |
| mouse | click START RUN, RESUME and RUN AGAIN |

Reach the forest gate at the end of the kitchen to escape. Lose all three lives
and you are dinner. Corn adds score, distance adds score, and the best score is
kept in this browser.

The farmer walks a little slower than a running turkey, so a clean run gains
ground — he only sprints when a bale or an oven has you cornered. Hiding drops
his sight range and sends him searching where he last saw you. Knives swing on
ropes over the lane; oven doors breathe fire on a fixed cycle.

## Run it

```sh
node serve.ts            # http://localhost:8080, or --port N
```

Hand it in (Node 22, no dependencies):

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Screenshots and seeds

`?seed=N` fixes the level, hazard timing and farmer route, so one seed always
produces the same run. `?shot=start|play|end|escape&seed=1` jumps straight to a
reproducible state of the real game for the screenshots in `screenshots/`.

## How it is built

Plain static files, no build step, no network at runtime: canvas paths for every
character and prop, WebAudio oscillators for every sound, and the level generated
from a seeded PRNG. `game/src` is split so each file has one job — `config.js`
(tuning, palette), `random.js` (PRNG), `layout.js` (seeded level), `hazards.js`
(knife and oven geometry), `farmer.js` (the AI), `world.js` (rules and state),
`input.js`, `audio.js`, `sprites.js` (characters and props), `scenery.js`
(backdrops), `hud.js` (HUD and panels), `render.js` (camera and painting),
`shots.js` (screenshot states), `main.js` (the loop).

MIT licensed.
