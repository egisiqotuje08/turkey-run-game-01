# Turkey Run concepts, scored against the judge

Eight different designs were invented for this bounty, then scored 1-5 on each
of the judge's five criteria in the judge's own order:

- **C1** a complete playable game visible in the screenshots (title, live HUD,
  both endings, restart)
- **C2** fun and depth (skill, choices, a farmer who chases/searches/corners,
  stages that harden)
- **C3** feel and polish (immediate controls, clear feedback, sound, menus, fair
  tuning)
- **C4** look and originality (own Thanksgiving art, autumn palette, reads at a
  glance)
- **C5** structure (source split into files with one clear job each)

| # | Concept | C1 | C2 | C3 | C4 | C5 | Total |
|---|---------|----|----|----|----|----|-------|
| 1 | **Gobble Gap** — three-stage chase runner (built) | 5 | 5 | 4 | 4 | 5 | **23** |
| 2 | Barnyard Labyrinth — top-down maze chase | 4 | 5 | 4 | 4 | 5 | 22 |
| 3 | Feather Fan — side-scrolling platform escape | 5 | 4 | 4 | 4 | 4 | 21 |
| 4 | Silent Strut — stealth hide-and-sneak | 3 | 5 | 4 | 4 | 4 | 20 |
| 5 | Thanksgiving Run — story-driven stage runner | 4 | 4 | 3 | 4 | 4 | 19 |
| 6 | Oven Gauntlet — timing/dodge arcade | 4 | 3 | 4 | 3 | 4 | 18 |
| 7 | Corn Convoy — escort / tower-defence dash | 3 | 4 | 3 | 4 | 4 | 18 |
| 8 | Coop Breakout — timed puzzle dash | 3 | 4 | 3 | 3 | 4 | 17 |

## The best three, and why the winner wins

**1. Gobble Gap (23).** One run carries the turkey from the farmyard, through
the barn, into the kitchen and out at the forest gate, so every criterion is
answered by the same scene: a title card, a live HUD with score / metres / lives
/ stage, a caught end and an escaped end, each with a restart button. Depth comes
from four verbs (run, jump, dash, hide) against three threats — a farmer who
chases, searches where he last saw you and sprints to corner you; rope-hung
carving knives on a swing; an oven door that breathes flame — plus corn arcs that
pay for jumping. It is the only concept where the difficulty ramp is visible in
the art itself, so a single thumbnail communicates progression. It loses a point
on C3 because the audio is synthesised rather than composed, and a point on C4
because everything is drawn from canvas primitives: the art is coherent and
original but it is not illustrated.

**2. Barnyard Labyrinth (22).** The strongest farmer AI of the eight: real
searching, real corners, real hiding. It loses on C1 and C3 because a maze reads
poorly in a shrunken screenshot — walls, not characters, dominate the frame —
and on C4 because the farm-to-kitchen progression is hard to show in one shot.

**3. Feather Fan (21).** Clean platforming and a very readable silhouette, but
with jump as the only verb there is less room for a farmer who searches, and the
knife and oven hazards start to clutter the lane. C2 is the gap.

Winner built: **Gobble Gap**, in `game/` as ES modules with one job per file —
`config.js` (tuning and palette), `random.js` (seeded PRNG), `layout.js` (seeded
level), `hazards.js` (knife and oven geometry), `farmer.js` (the AI), `world.js`
(rules and state), `input.js`, `audio.js`, `sprites.js` (characters and props),
`scenery.js` (backdrops), `hud.js` (HUD and panels), `render.js` (camera and
painting), `shots.js` (reproducible screenshot states), `main.js` (loop).
