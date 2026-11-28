// The states behind ?shot=start|play|end|escape&seed=N. Each one boots the real
// world with that seed, plays its own rules forward with a deterministic
// autopilot, and hands the resulting state to the renderer. Nothing is faked:
// every screenshot is a genuine frame of this game.
import { STEP, CAMERA_ANCHOR, FIELD } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EV_CAUGHT, EV_ESCAPED } from './world.js';
import { knifeBox, ovenFlameBox } from './hazards.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';

/**
 * A deterministic autopilot that reads the same hazard geometry the rules use:
 * it jumps solids ahead, dashes a swinging blade, and waits out an open oven.
 * It is not a skilled human — it still loses lives — but it plays honestly, so
 * every frame it produces is a frame a real run can produce.
 */
function pilot(state) {
  const p = state.player;
  let jump = false;
  let dash = false;
  let dir = 1;

  let solidAhead = Infinity;
  let knifeAhead = Infinity;
  let flameAhead = false;
  for (const o of state.obstacles) {
    const d = o.x - (p.x + p.w);
    if (d < -240 || d > 460) continue;
    if (o.type === 'knife') {
      const box = knifeBox(o, state.time);
      const dx = box.x - (p.x + p.w);
      if (dx > -30 && dx < 170) knifeAhead = Math.min(knifeAhead, dx);
      continue;
    }
    if (o.type === 'oven' && ovenFlameBox(o, state.time) !== null && d > -20 && d < 130) flameAhead = true;
    if (d > -10) solidAhead = Math.min(solidAhead, d);
  }

  if (knifeAhead < 140 && p.dashCooldown <= 0) dash = true;
  if (flameAhead) {
    if (p.dashCooldown <= 0) dash = true;
    else dir = 0;
  }
  if (solidAhead < 100 && p.onGround && knifeAhead > 180) jump = true;
  return { dir, jump, dash, hide: false };
}

/** Stand still: how the caught shot lets the farmer actually do the catching. */
const STILL = { dir: 0, jump: false, dash: false, hide: false };

/** Is this frame worth a screenshot? The farmer behind, a hazard ahead, alive. */
function readsWell(state) {
  const cam = Math.max(0, state.player.x - CAMERA_ANCHOR);
  const gap = state.player.x - (state.farmer.x + state.farmer.w);
  const farmerScreenX = state.farmer.x - cam;
  // He has to sit clearly inside the frame, not clipped at the edge, so the
  // chase reads at a glance in a still image.
  const farmerOnScreen = farmerScreenX > 150 && farmerScreenX < 520 && gap < 620;
  const hazardAhead = state.obstacles.some(
    (o) => (o.type === 'knife' || o.type === 'oven') && o.x - cam > 780 && o.x - cam < FIELD.width - 90,
  );
  return state.lives >= 1 && state.stage >= 1 && farmerOnScreen && hazardAhead;
}

/**
 * Stage the requested shot. Returns { state, screen, best, metres, seed }.
 *   start  — a fresh world advanced 1.4 s, drawn behind the title panel
 *   play   — a piloted run stopped on a tense, legible frame of the barn
 *   end    — a piloted run, then a turkey that stands still and is caught
 *   escape — a piloted run that survives all three stages to the forest gate
 */
export function stageShot(name, seed, best) {
  const world = createWorld(createRandom(seed));
  const state = world.state;

  function step(controls) {
    if (state.over) return true;
    const events = world.step(STEP, controls, false);
    return (events & (EV_CAUGHT | EV_ESCAPED)) !== 0;
  }

  /** Play for up to `seconds`, stopping early when the run ends. */
  function run(seconds, controls = null) {
    const frames = Math.round(seconds / STEP);
    for (let i = 0; i < frames; i += 1) {
      if (step(controls ? controls() : pilot(state))) return true;
    }
    return state.over;
  }

  const scene = (screen) => ({ state, screen, best, metres: Math.floor(state.maxX / 10), seed });

  if (name === 'start' || name === 'title') {
    run(1.4);
    return scene(SCREEN_TITLE);
  }

  if (name === 'escape' || name === 'win') {
    // A piloted run to the forest gate. The autopilot clears it at seed 3
    // (2 lives left, score 13150); at seed 1 it is caught in the kitchen, so
    // take this shot with &seed=3. Nothing is mocked: the pilot clears all
    // stages under the real rules.
    run(140);
    return scene(SCREEN_OVER);
  }

  if (name === 'end') {
    // A real catch by the farmer: build a score for a few seconds, then stand
    // still in the open and let him take the turkey, three times over.
    run(7);
    run(200, () => STILL);
    return scene(SCREEN_OVER);
  }

  // Mid-play: play the run and stop on the first frame that reads well — alive,
  // in the barn or later, the farmer on screen behind, a blade or an oven
  // ahead. It is a real frame of a real run, chosen only for legibility.
  for (let i = 0; i < Math.round(70 / STEP); i += 1) {
    if (readsWell(state)) break;
    if (step(pilot(state))) break;
  }
  return scene(state.over ? SCREEN_OVER : SCREEN_PLAY);
}
