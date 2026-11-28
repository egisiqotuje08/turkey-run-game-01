// Hazards: the rope-hung carving knife and the oven door. Each one answers for
// its own geometry and its own "dangerous right now" test from the clock, so
// the world only asks and the renderer can draw the identical state.
import { FIELD } from './config.js';

/** How long the blade is, measured down from the end of its rope. */
export const BLADE = 78;
/** Half-width of the blade's damaging box. */
export const BLADE_HALF = 19;

/**
 * Where a hanging knife is this instant. The rope pivots at (x, pivotY) and the
 * blade hangs at its end; the swing is a sine of the clock, so it is smooth and
 * perfectly repeatable for a seed.
 */
export function knifePose(obstacle, time) {
  const angle = Math.sin((time / obstacle.period) * Math.PI * 2 + obstacle.phase * Math.PI * 2) * obstacle.swing;
  const ropeX = obstacle.x + Math.sin(angle) * obstacle.length;
  const ropeY = obstacle.pivotY + Math.cos(angle) * obstacle.length;
  return { angle, ropeX, ropeY };
}

/** The blade's damaging box, a little tighter than its drawing. */
export function knifeBox(obstacle, time) {
  const pose = knifePose(obstacle, time);
  return { x: pose.ropeX - BLADE_HALF, y: pose.ropeY - 8, w: BLADE_HALF * 2, h: BLADE * 0.86 };
}

/** 0 shut to 1 wide open: the oven's mouth breathes on a sine of its cycle. */
export function ovenDoor(obstacle, time) {
  const cycle = ((time / obstacle.period + obstacle.phase) % 1 + 1) % 1;
  if (cycle >= obstacle.burn) return 0;
  return Math.sin((cycle / obstacle.burn) * Math.PI);
}

/** The flame that reaches out of an open oven, or null when the door is shut. */
export function ovenFlameBox(obstacle, time) {
  const open = ovenDoor(obstacle, time);
  if (open <= 0.12) return null;
  return {
    x: obstacle.x + obstacle.w - 8,
    y: FIELD.groundY - 46 - open * 14,
    w: 22 + open * 58,
    h: 40,
  };
}
