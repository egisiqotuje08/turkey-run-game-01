// The seeded level: every hay bale, fence, trough, oven, hanging knife and corn
// cob sits where the seed puts it, so one seed always builds one identical
// farmyard, barn and kitchen. This file only lays things out; world.js runs them.
import { FIELD, STAGES, WORLD_END } from './config.js';

/** The prop kinds a seeded level can hold. */
export const BALE = 'bale';
export const FENCE = 'fence';
export const TROUGH = 'trough';
export const POT = 'pot';
export const OVEN = 'oven';
export const KNIFE = 'knife';

/** The x of each stage's threshold: the farmyard gate and the kitchen door. */
export const GATES = [STAGES[1].start, STAGES[2].start];

/** Which stage a world x falls in: 0 farmyard, 1 barn, 2 kitchen. */
export function stageAt(x) {
  if (x >= STAGES[2].start) return 2;
  if (x >= STAGES[1].start) return 1;
  return 0;
}
/** Solid obstacles stop the turkey; knives and ovens hurt it. */
export function isSolid(type) {
  return type === BALE || type === FENCE || type === TROUGH || type === POT || type === OVEN;
}

function makeObstacle(type, x, random) {
  if (type === BALE) return { type, x, y: FIELD.groundY - 62, w: 84, h: 62 };
  if (type === FENCE) return { type, x, y: FIELD.groundY - 92, w: 34, h: 92 };
  if (type === TROUGH) return { type, x, y: FIELD.groundY - 50, w: 108, h: 50 };
  if (type === POT) return { type, x, y: FIELD.groundY - 72, w: 76, h: 72 };
  if (type === OVEN) return { type, x, y: FIELD.groundY - 76, w: 104, h: 76, period: 2.55, phase: random(), burn: 0.5 };
  // A carving knife on a rope, hung from the rafters: it swings across the lane.
  return { type, x, y: 20, w: 46, h: 74, pivotY: 20, length: 548, swing: 0.62, period: 2.4, phase: random() };
}

/** The hazard mix: gentle in the farmyard, knives and ovens by the kitchen. */
function pickType(stage, roll) {
  if (stage === 0) return roll < 0.5 ? BALE : roll < 0.76 ? FENCE : roll < 0.9 ? TROUGH : KNIFE;
  if (stage === 1) return roll < 0.3 ? BALE : roll < 0.5 ? FENCE : roll < 0.64 ? TROUGH : roll < 0.84 ? KNIFE : OVEN;
  return roll < 0.14 ? BALE : roll < 0.32 ? POT : roll < 0.54 ? OVEN : roll < 0.86 ? KNIFE : FENCE;
}

/** How much clear ground follows an obstacle: the kitchen gives the least. */
function gapFor(stage, random) {
  if (stage === 0) return 330 + random() * 150;
  if (stage === 1) return 285 + random() * 135;
  return 240 + random() * 110;
}

/**
 * Build one seed's level: `obstacles` in x order and `corn` in x order (some
 * arcs over an obstacle, some low in the open), ending at the forest gate.
 */
export function buildLayout(random) {
  const obstacles = [];
  const corn = [];
  let x = 620;
  while (x < WORLD_END - 520) {
    const stage = stageAt(x);
    const type = pickType(stage, random());
    const obstacle = makeObstacle(type, x, random);
    obstacles.push(obstacle);
    if (random() < 0.6) {
      // An arc of corn over the obstacle: the jump pays for itself.
      const count = 3;
      const mid = obstacle.x + obstacle.w / 2;
      for (let i = 0; i < count; i += 1) {
        corn.push({ x: mid - 44 + i * 44, y: FIELD.groundY - 158 - Math.sin((i / (count - 1)) * Math.PI) * 56, taken: false, bob: random() * Math.PI * 2 });
      }
    }
    x += obstacle.w + gapFor(stage, random);
    if (random() < 0.5) corn.push({ x: x - 110, y: FIELD.groundY - 96, taken: false, bob: random() * Math.PI * 2 });
  }
  corn.sort((a, b) => a.x - b.x);
  return { obstacles, corn, finish: WORLD_END };
}
