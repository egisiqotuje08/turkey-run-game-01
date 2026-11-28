// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), the renderer
// paints what is there. Screens: title, play, paused and the two endings.
//
// ?seed=N fixes the layout. ?shot=start|play|end|escape (with &seed=N) stages
// that scene with the real rules, paints it twice and sets window.__shotReady
// so a screenshot can be taken of a reproducible frame.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EV_HIT, EV_CORN, EV_CAUGHT, EV_ESCAPED, EV_STAGE, EV_SPOTTED, EV_JUMP, EV_DASH, EV_GRAB } from './world.js';
import { ACT_JUMP, ACT_DASH, ACT_CONFIRM, ACT_RESTART, ACT_PAUSE, ACT_MUTE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { BUTTON_START, BUTTON_AGAIN, BUTTON_RESUME, buttonAt } from './hud.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
// A seed may be a number or any short word: random.js hashes it, so ?seed=1 and
// ?seed=gobble are both valid and both reproduce exactly.
const seedText = (params.get('seed') ?? '1').slice(0, 24) || '1';
const seed = /^-?\d+$/.test(seedText) ? Number.parseInt(seedText, 10) : seedText;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

/** Expose the real state for play tests and screenshot captures; never a mock. */
function publish(screen, s = world.state) {
  window.__game = {
    screen, score: s.score, lives: s.lives, metres: Math.floor(s.maxX / 10),
    stage: s.stage, over: s.over, escaped: s.escaped,
    playerX: Math.round(s.player.x), playerY: Math.round(s.player.y), farmerX: Math.round(s.farmer.x), seed,
  };
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

/** The screenshot path: build the named state, paint twice, set __shotReady. */
function runShot(name) {
  const scene = stageShot(name, seed, 0);
  let painted = 0;
  function paint() {
    renderer.draw(scene.state, scene.screen, { best: scene.best, metres: scene.metres, seed: scene.seed });
    publish(scene.screen, scene.state);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);

  // A staged scene is still a game: R (or Space, or a click) starts a real run
  // from the same seed, so the end-screen shot can be restarted by hand too.
  status.textContent = scene.state.escaped
    ? `Escaped the farm. Score ${scene.state.score}. Press R to run again.`
    : scene.state.over
      ? `Caught. Score ${scene.state.score}. Press R to run again.`
      : 'Gobble Gap. Press Space or click Start to run.';
  const restart = () => {
    window.removeEventListener('keydown', onKey);
    canvas.removeEventListener('pointerdown', restart);
    runGame();
  };
  function onKey(event) {
    if (event.code === 'KeyR' || event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      restart();
    }
  }
  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', restart);
}

/** The playable path. */
function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  // Presses between two fixed steps are consumed by the next step, never
  // carried across a whole frame and dropped.
  let queuedJump = false;
  let queuedDash = false;

  function announce(message) {
    status.textContent = message;
  }

  /** True on the frame a run started, so Space's "confirm" is not also a jump. */
  let justStarted = false;

  function startGame() {
    world.reset();
    accumulator = 0;
    queuedJump = false;
    queuedDash = false;
    justStarted = true;
    screen = SCREEN_PLAY;
    announce(`Playing. ${world.state.lives} lives.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(
      world.state.escaped
        ? `Escaped. Score ${world.state.score}. Best ${best}. Press R to run again.`
        : `Caught. Score ${world.state.score}. Best ${best}. Press R to run again.`,
    );
  }

  function handleMenus(actions, click) {
    if (actions & ACT_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound muted.' : 'Sound on.');
    }

    if (screen === SCREEN_TITLE) {
      if ((actions & ACT_CONFIRM) || (click !== null && buttonAt(BUTTON_START, click))) {
        audio.unlock();
        audio.play('click');
        startGame();
      }
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if (actions & ACT_RESTART) startGame();
      else if ((actions & (ACT_PAUSE | ACT_CONFIRM)) || (click !== null && buttonAt(BUTTON_RESUME, click))) {
        audio.play('click');
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (screen === SCREEN_OVER) {
      if ((actions & (ACT_RESTART | ACT_CONFIRM)) || (click !== null && buttonAt(BUTTON_AGAIN, click))) {
        audio.play('click');
        startGame();
      }
      return;
    }
    if (actions & ACT_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    // One read per frame: the menu handler and the fixed steps share it, so a
    // jump pressed this frame can never be swallowed by a menu check.
    const actions = input.takeActions();
    // Clicks arrive in canvas pixels; the field is scaled and letterboxed, so
    // they are mapped back before a button is tested.
    const click = renderer.toField(input.takeClick());
    const wasPlaying = screen === SCREEN_PLAY;
    handleMenus(actions, click);
    if (!wasPlaying) {
      // A press that opened or restarted the run belongs to the menu, not to a jump.
      justStarted = screen === SCREEN_PLAY;
      queuedJump = false;
      queuedDash = false;
    } else {
      queuedJump = queuedJump || (actions & ACT_JUMP) !== 0;
      queuedDash = queuedDash || (actions & ACT_DASH) !== 0;
    }

    if (screen === SCREEN_TITLE) {
      // A living backdrop: the seeded farm runs its rules harmlessly behind the panel.
      while (accumulator >= STEP) {
        world.step(STEP, { dir: 0, jump: false, dash: false, hide: false }, true);
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_PLAY) {
      if (justStarted) {
        // Drop the first frame's worth of catch-up so the run starts at t=0.
        justStarted = false;
        accumulator = Math.min(accumulator, STEP);
      }
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const events = world.step(STEP, {
          dir: input.direction(),
          jump: queuedJump,
          dash: queuedDash,
          hide: input.hiding(),
        }, false);
        queuedJump = false;
        queuedDash = false;

        if (events & EV_HIT) {
          audio.play('hit');
          renderer.kick(0.8);
          announce(`Hit. ${world.state.lives} lives left.`);
        } else if (events & EV_GRAB) {
          audio.play('caught');
          renderer.kick(0.55);
        } else if (events & EV_CORN) audio.play('corn');
        else if (events & EV_JUMP) audio.play('jump');
        else if (events & EV_DASH) audio.play('dash');
        else if (events & EV_SPOTTED) audio.play('alert');
        else if (events & EV_STAGE) audio.play('stage');
        accumulator -= STEP;
      }
      if (screen === SCREEN_PLAY && world.state.over) {
        audio.play(world.state.escaped ? 'escape' : 'caught');
        endGame();
      }
    } else {
      accumulator = 0;
      queuedJump = false;
      queuedDash = false;
    }

    renderer.draw(world.state, screen, { best, metres: Math.floor(world.state.maxX / 10), seed });
    publish(screen);
  }

  // Leaving the tab pauses the game rather than letting the farmer win unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Gobble Gap. Press Space or click Start to run.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
