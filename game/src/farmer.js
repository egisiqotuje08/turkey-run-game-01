// The farmer's brain. He chases while the turkey is in sight, searches where he
// last saw it when it hides, jogs after it when the trail goes cold, and
// sprints when a bale or an oven has the turkey cornered. He never teleports
// and never outruns a turkey that keeps moving: every narrow escape is the
// player's own doing.
import { FARMER, FIELD } from './config.js';

export const MODE_CHASE = 'chase';
export const MODE_SEARCH = 'search';
export const MODE_SPRINT = 'sprint';
export const MODE_TRACK = 'track';

/** How far he can see a moving turkey, and a crouching one. */
const SIGHT = 620;
const SEARCH_SIGHT = 210;
/** Past this gap he stops searching and jogs after the turkey again. */
const TRACK_GAP = 700;
const CORNER_RANGE = 330;
const GRAB_GAP = 16;

export function createFarmer() {
  const state = {
    x: FARMER.startX,
    y: FIELD.groundY - FARMER.height,
    w: FARMER.width,
    h: FARMER.height,
    mode: MODE_SEARCH,
    speed: 0,
    facing: 1,
    lastSeen: 0,
    searchX: 0,
    searchClock: 0,
    armSwing: 0,
    angry: 0,
    lift: 0,
    visible: false,
    grabbing: false,
  };

  function reset() {
    state.x = FARMER.startX;
    state.y = FIELD.groundY - FARMER.height;
    state.mode = MODE_SEARCH;
    state.speed = 0;
    state.facing = 1;
    state.lastSeen = 0;
    state.searchX = 0;
    state.searchClock = 0;
    state.armSwing = 0;
    state.angry = 0;
    state.lift = 0;
    state.visible = false;
    state.grabbing = false;
  }

  /** The gap between the farmer's hands and the turkey's tail, in world pixels. */
  function gapTo(turkey) {
    return turkey.x - (state.x + state.w);
  }

  /**
   * One fixed step. Returns 'spotted' the instant he picks up the trail, or
   * 'caught' when his hands reach a turkey that has no invulnerability left.
   */
  function step(dt, turkey, hiding, blocked, time, grace) {
    let event = '';
    const gap = gapTo(turkey);
    const wasSearching = state.mode === MODE_SEARCH;
    const sight = hiding ? SEARCH_SIGHT : SIGHT;
    const sees = gap < sight && gap > -state.w - 40;

    if (sees) {
      state.lastSeen = turkey.x;
      state.searchClock = 0;
      state.mode = blocked && gap < CORNER_RANGE ? MODE_SPRINT : MODE_CHASE;
    } else if (gap > TRACK_GAP) {
      // He lost the trail, but he knows which way the gate is: jog after it.
      state.mode = MODE_TRACK;
    } else if (state.mode !== MODE_SEARCH) {
      state.mode = MODE_SEARCH;
      state.searchX = state.lastSeen;
      state.searchClock = 0;
    }

    let target = 0;
    if (state.mode === MODE_SEARCH) {
      state.searchClock += dt;
      // Patrol the last place he saw the turkey; the sweep drifts forward so
      // crouching buys seconds, not a free pass.
      const sweep = state.searchX + Math.sin(state.searchClock * 1.7) * 80 + state.searchClock * 40;
      const delta = sweep - (state.x + state.w / 2);
      state.facing = delta >= 0 ? 1 : -1;
      target = Math.min(FARMER.searchSpeed + Math.abs(delta) * 2.2, 170);
    } else if (state.mode === MODE_TRACK) {
      state.facing = 1;
      target = FARMER.trackSpeed;
    } else {
      // The chase: he is relentless when the trail is cold and fair when he is
      // close. Far behind, he pushes harder to close the gap; inside a hundred
      // pixels he is slower than a running turkey, so a clean escape is real.
      const sprint = state.mode === MODE_SPRINT || gap > 540;
      const catchUp = Math.max(0, Math.min(1, (gap - 90) / 420)) * FARMER.catchUp;
      target = (sprint ? FARMER.sprintSpeed : FARMER.chaseSpeed) + catchUp;
      state.facing = 1;
      state.angry = Math.max(0, state.angry - dt * 0.8);
      if (blocked && gap < CORNER_RANGE) state.angry = 0.8;
    }

    // A farmer does not change speed on a dime: he eases toward the target.
    state.speed += (target - state.speed) * Math.min(1, dt * 5);
    state.x += state.facing * state.speed * dt;
    state.x = Math.max(FARMER.startX - 80, state.x);
    state.y = FIELD.groundY - FARMER.height - state.lift;
    state.armSwing += dt * (3 + state.speed * 0.022);

    // Whether he has eyes on the turkey this instant. Hiding drops his sight
    // range, so crouching really does break the lock — the alert is a readout
    // of that, not decoration.
    state.visible = sees;

    if (wasSearching && state.mode !== MODE_SEARCH) event = 'spotted';
    if (gap < GRAB_GAP && turkey.invuln <= 0 && grace <= 0) event = 'caught';
    return event;
  }

  /**
   * The final catch: he closes the last hand's width and holds on. The end
   * screen can then show a farmer with a turkey in his arms instead of two
   * figures standing apart.
   */
  function grab(turkey) {
    state.x = turkey.x - state.w - 6;
    state.grabbing = true;
    state.mode = MODE_CHASE;
    state.facing = 1;
    state.speed = 0;
    state.angry = 1;
  }

  /** After a grab he stumbles back, giving the player a fair second chance. */
  function knockedBack() {
    state.x -= 400;
    state.y = FIELD.groundY - FARMER.height;
    state.speed = 0;
    state.mode = MODE_SEARCH;
    state.searchX = state.x + 160;
    state.searchClock = 0;
  }

  return { state, reset, step, gapTo, knockedBack, grab };
}
