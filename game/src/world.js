// The rules and the state, with no drawing and no browser in them: the turkey's
// physics, the seeded layout, the farmer, the hazards, corn, stages, lives,
// score and both endings. step() advances one fixed step and reports what
// happened as bit flags, so screens and sound react without the world knowing
// they exist.
import { FIELD, LIVES, PLAYER, SCORE, WORLD_END, STAGES } from './config.js';
import { buildLayout, isSolid, stageAt, KNIFE, OVEN } from './layout.js';
import { knifeBox, ovenFlameBox } from './hazards.js';
import { createFarmer } from './farmer.js';

export const EV_HIT = 1;
export const EV_CORN = 2;
export const EV_CAUGHT = 4;
export const EV_ESCAPED = 8;
export const EV_STAGE = 16;
export const EV_SPOTTED = 32;
export const EV_JUMP = 64;
export const EV_DASH = 128;
export const EV_GRAB = 256;

/** A little clear ground past the gate so the forest reads as the way out. */
export const WORLD_WIDTH = WORLD_END + 380;

const METRES = 12;

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createWorld(random) {
  const layout = buildLayout(random);
  const farmer = createFarmer();
  const player = {
    x: 120,
    y: FIELD.groundY - PLAYER.height,
    w: PLAYER.width,
    h: PLAYER.height,
    vx: 0,
    vy: 0,
    onGround: true,
    facing: 1,
    dash: 0,
    dashCooldown: 0,
    invuln: 0,
    coyote: 0,
    buffer: 0,
    hide: false,
    runCycle: 0,
    squash: 0,
    lift: 0,
    blocked: false,
    held: false,
  };

  const state = {
    player,
    farmer: farmer.state,
    obstacles: layout.obstacles,
    corn: layout.corn,
    finish: layout.finish,
    time: 0,
    lives: LIVES,
    cornCount: 0,
    maxX: player.x,
    stage: 0,
    over: false,
    escaped: false,
    cause: '',
    banner: null,
    bannerClock: 0,
    comboTimer: 0,
    spotted: false,
    score: 0,
    grace: 0,
  };

  function reset() {
    player.x = 120;
    player.y = FIELD.groundY - PLAYER.height;
    player.h = PLAYER.height;
    player.vx = 0;
    player.vy = 0;
    player.onGround = true;
    player.facing = 1;
    player.dash = 0;
    player.dashCooldown = 0;
    player.invuln = 0;
    player.coyote = 0;
    player.buffer = 0;
    player.hide = false;
    player.runCycle = 0;
    player.squash = 0;
    player.lift = 0;
    farmer.reset();
    for (const item of layout.corn) item.taken = false;
    state.time = 0;
    state.lives = LIVES;
    state.cornCount = 0;
    state.maxX = player.x;
    state.stage = 0;
    state.over = false;
    state.escaped = false;
    state.cause = '';
    state.banner = null;
    state.bannerClock = 0;
    state.comboTimer = 0;
    state.spotted = false;
    state.score = 0;
    state.grace = 2.4;
  }

  /** Score = corn, ground covered and stages cleared, plus a fat escape bonus. */
  function recomputeScore() {
    state.score = state.cornCount * SCORE.corn + Math.floor(state.maxX / 10) * SCORE.perMetre + state.stage * SCORE.stage + (state.escaped ? SCORE.escape : 0);
  }

  function say(text, sub, seconds) {
    state.banner = { text, sub };
    state.bannerClock = seconds;
  }

  /** Solid obstacles near an x, so collision work stays proportional to what is close. */
  function solidsNear(x) {
    const out = [];
    for (const obstacle of layout.obstacles) {
      if (obstacle.x > x + 500) break;
      if (isSolid(obstacle.type) && obstacle.x + obstacle.w > x - 300) out.push(obstacle);
    }
    return out;
  }

  /** A solid right in front of the turkey: the farmer's cue to sprint and corner. */
  function blockedAhead() {
    for (const obstacle of layout.obstacles) {
      if (obstacle.x > player.x + 300) break;
      if (isSolid(obstacle.type) && obstacle.x + obstacle.w > player.x && obstacle.x - (player.x + player.w) < 110) return true;
    }
    return false;
  }

  /** How high the farmer steps to clear a bale or trough he is walking over. */
  function farmerLift() {
    let lift = 0;
    for (const obstacle of layout.obstacles) {
      if (obstacle.x > state.farmer.x + 300) break;
      if (!isSolid(obstacle.type) || obstacle.type === OVEN) continue;
      const overlap = Math.min(obstacle.x + obstacle.w, state.farmer.x + state.farmer.w) - Math.max(obstacle.x, state.farmer.x);
      if (overlap > 0) lift = Math.max(lift, obstacle.h * Math.min(1, overlap / 40));
    }
    return lift;
  }

  function hurt(cause) {
    if (player.invuln > 0 || state.over) return 0;
    state.lives -= 1;
    player.invuln = PLAYER.invulnerable;
    player.squash = 0.4;
    player.vx = -260;
    player.vy = -300;
    player.dash = 0;
    state.cause = cause;
    if (state.lives <= 0) {
      state.lives = 0;
      state.over = true;
      state.escaped = false;
      // Caught by the farmer: he is holding the bird on the closing screen.
      player.held = cause === 'farmer';
      player.hide = false;
      player.h = PLAYER.height;
      player.vx = 0;
      player.vy = 0;
      player.onGround = true;
      player.y = FIELD.groundY - PLAYER.height;
      recomputeScore();
      return EV_HIT | EV_CAUGHT;
    }
    return EV_HIT;
  }

  /**
   * One fixed step. `controls` is {dir, jump, dash, hide}: dir -1/0/1, jump and
   * dash are one-frame presses, hide is held. `harmless` animates the scene for
   * a menu without hurting or scoring the turkey.
   */
  function step(dt, controls, harmless) {
    if (state.over) return 0;
    let events = 0;
    state.time += dt;

    const dir = controls.dir;
    const wantHide = !harmless && controls.hide && player.onGround && player.dash <= 0;
    player.hide = wantHide;
    const wantedHeight = wantHide ? PLAYER.height * 0.52 : PLAYER.height;
    player.h = wantedHeight;
    if (wantHide) player.y = FIELD.groundY - player.h;

    // --- dash: a short burst that slips past a knife, on a cooldown
    if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    if (!harmless && controls.dash && player.dash <= 0 && player.dashCooldown <= 0) {
      player.dash = PLAYER.dashTime;
      player.dashCooldown = PLAYER.dashCooldown;
      player.vx = (dir === 0 ? player.facing : dir) * PLAYER.dashSpeed;
      player.invuln = Math.max(player.invuln, PLAYER.dashTime + 0.05);
      events |= EV_DASH;
    }
    if (player.dash > 0) {
      player.dash = Math.max(0, player.dash - dt);
      player.vx = Math.sign(player.vx || 1) * PLAYER.dashSpeed;
    } else if (!wantHide) {
      const target = dir * PLAYER.speed;
      const rate = player.onGround ? PLAYER.accel : PLAYER.accel * 0.6;
      if (player.vx < target) player.vx = Math.min(target, player.vx + rate * dt);
      else if (player.vx > target) player.vx = Math.max(target, player.vx - rate * dt);
    } else {
      player.vx *= 0.72;
    }
    if (dir !== 0 && player.dash <= 0) player.facing = dir;

    // --- jump with coyote time and a short input buffer: taps are never eaten
    if (player.buffer > 0) player.buffer = Math.max(0, player.buffer - dt);
    if (!harmless && controls.jump) player.buffer = 0.13;
    if (player.coyote > 0) player.coyote = Math.max(0, player.coyote - dt);
    if (player.buffer > 0 && (player.onGround || player.coyote > 0) && !wantHide) {
      player.vy = PLAYER.jump;
      player.onGround = false;
      player.coyote = 0;
      player.buffer = 0;
      player.squash = -0.22;
      events |= EV_JUMP;
    }

    // --- horizontal move, then push out of anything solid
    player.blocked = false;
    player.x += player.vx * dt;
    if (player.x < 0) {
      player.x = 0;
      player.vx = 0;
    }
    const solids = solidsNear(player.x);
    for (const solid of solids) {
      if (!overlaps(player, solid)) continue;
      const standingOnIt = player.vy === 0 && player.y + player.h <= solid.y + 6;
      if (standingOnIt && player.x + player.w < solid.x + solid.w + 20) {
        player.x += Math.max(0, player.vx) * dt;
      } else if (player.vx > 0) {
        // Pin to the side but keep the run's momentum: the jump button carries
        // the turkey over the obstacle from here, without a dead stop first.
        player.x = solid.x - player.w;
        player.blocked = true;
      } else if (player.vx < 0) {
        player.x = solid.x + solid.w;
        player.blocked = true;
      } else if (player.y + player.h > solid.y + 20) {
        // Wedged inside: step out to the nearer side rather than freezing.
        player.x = solid.x + solid.w + 1;
      }
    }

    // --- gravity, landing on ground or on a bale's top
    player.vy += PLAYER.gravity * dt;
    player.y += player.vy * dt;
    player.onGround = false;
    for (const solid of solids) {
      if (!overlaps(player, solid)) continue;
      if (player.vy >= 0 && player.y + player.h - player.vy * dt <= solid.y + 12) {
        player.y = solid.y - player.h;
        player.vy = 0;
        player.onGround = true;
      } else if (player.vy < 0) {
        player.y = solid.y + solid.h;
        player.vy = 30;
      }
    }
    if (player.y + player.h >= FIELD.groundY) {
      player.y = FIELD.groundY - player.h;
      player.vy = 0;
      player.onGround = true;
    }
    if (player.onGround) player.coyote = 0.1;
    if (player.y < -160) player.y = -160;

    if (player.x + player.w > WORLD_WIDTH) player.x = WORLD_WIDTH - player.w;

    if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
    if (player.squash > 0) player.squash = Math.max(0, player.squash - dt * 2);
    else if (player.squash < 0) player.squash = Math.min(0, player.squash + dt * 2);
    player.runCycle += dt * (2 + Math.abs(player.vx) * 0.022);

    // --- corn
    if (!harmless) {
      for (const cob of layout.corn) {
        if (cob.taken) continue;
        if (cob.x > player.x + 420) break;
        if (cob.x < player.x - 140) continue;
        if (overlaps(player, { x: cob.x - 15, y: cob.y - 15, w: 30, h: 30 })) {
          cob.taken = true;
          state.cornCount += 1;
          events |= EV_CORN;
        }
      }
      if (state.comboTimer > 0) state.comboTimer = Math.max(0, state.comboTimer - dt);
    }

    // --- hazards: the swinging carving knife and the oven's reaching flame
    if (!harmless) {
      for (const obstacle of layout.obstacles) {
        if (obstacle.x > player.x + 700) break;
        if (obstacle.x < player.x - 700) continue;
        if (obstacle.type === KNIFE) {
          if (overlaps(player, knifeBox(obstacle, state.time))) events |= hurt('knife');
        } else if (obstacle.type === OVEN) {
          const flame = ovenFlameBox(obstacle, state.time);
          if (flame !== null && overlaps(player, flame)) events |= hurt('oven');
        }
      }
    }

    // --- the farmer: chase, search, sprint, grab
    if (state.grace > 0) state.grace = Math.max(0, state.grace - dt);
    const farmerEvent = farmer.step(dt, player, player.hide, blockedAhead(), state.time, state.grace > 0);
    state.farmer.lift = farmerLift();
    if (!harmless) {
      if (farmerEvent === 'spotted') {
        // He just picked the trail back up: flash the alert and sound it.
        state.spotted = true;
        events |= EV_SPOTTED;
      }
      if (farmerEvent === 'caught') {
        const before = state.lives;
        events |= hurt('farmer');
        if (state.lives < before) {
          // The last grab holds: on the closing screen he is still holding the
          // turkey, so the end card can show the catch itself. Earlier grabs
          // knock him back for a fair second chance.
          if (state.over) farmer.grab(player);
          else farmer.knockedBack();
          events |= EV_GRAB;
        }
      }
    }

    // --- progress, stages and the finish
    if (player.x > state.maxX) state.maxX = player.x;
    const stage = stageAt(state.maxX);
    if (stage > state.stage) {
      state.stage = stage;
      say(STAGES[stage].name, stage === 2 ? 'Mind the oven. Find the back door.' : 'The barn: knives on the rafters', 2.4);
      events |= EV_STAGE;
    }
    if (state.maxX >= WORLD_END && !state.over) {
      state.over = true;
      state.escaped = true;
      state.cause = 'forest';
      events |= EV_ESCAPED;
    }

    if (state.bannerClock > 0) state.bannerClock = Math.max(0, state.bannerClock - dt);
    // The alert is a live readout, not a sticky label: it lights only while he
    // actually has eyes on the turkey and is close enough to matter, and it
    // breaks the instant he loses the trail (a crouch in cover, a clean gap).
    const chaseGap = player.x - (farmer.state.x + farmer.state.w);
    state.spotted = !harmless && farmer.state.visible && chaseGap < 430;
    recomputeScore();
    return events;
  }

  reset();
  return { state, layout, reset, step, farmer, metres: () => Math.floor(state.maxX / METRES) };
}
