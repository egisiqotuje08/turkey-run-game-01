// Keyboard and mouse input. Held keys give a steering direction and a crouch;
// one-shot presses are queued as flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. Space confirms a
// menu and jumps in a run, so it raises both flags.
export const ACT_JUMP = 1;
export const ACT_DASH = 2;
export const ACT_CONFIRM = 4;
export const ACT_RESTART = 8;
export const ACT_PAUSE = 16;
export const ACT_MUTE = 32;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const DASH = new Set(['ShiftLeft', 'ShiftRight', 'KeyJ']);
const CONFIRM = new Set(['Space', 'Enter', 'NumpadEnter']);
const RESTART = new Set(['KeyR']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);

export function createInput(target) {
  const held = new Set();
  let actions = 0;
  let click = null;

  window.addEventListener('keydown', (event) => {
    const code = event.code;
    const isMovement = LEFT.has(code) || RIGHT.has(code) || DOWN.has(code) || JUMP.has(code) || DASH.has(code);
    const isCommand = RESTART.has(code) || PAUSE.has(code) || MUTE.has(code);
    if (!isMovement && !isCommand && !CONFIRM.has(code)) return;
    event.preventDefault();
    if (event.repeat) {
      // A held key still steers, but it never re-fires a one-shot press.
      if (isMovement) held.add(code);
      return;
    }
    if (JUMP.has(code)) actions |= ACT_JUMP;
    if (CONFIRM.has(code)) actions |= ACT_CONFIRM;
    if (DASH.has(code)) actions |= ACT_DASH;
    if (RESTART.has(code)) actions |= ACT_RESTART;
    if (PAUSE.has(code)) actions |= ACT_PAUSE;
    if (MUTE.has(code)) actions |= ACT_MUTE;
    if (isMovement) held.add(code);
  });

  window.addEventListener('keyup', (event) => held.delete(event.code));
  // A key released while the tab is hidden never sends keyup: let go of all.
  window.addEventListener('blur', () => held.clear());

  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    click = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    actions |= ACT_CONFIRM;
    event.preventDefault();
  });

  const down = (set) => {
    for (const code of set) if (held.has(code)) return true;
    return false;
  };

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (down(RIGHT) ? 1 : 0) - (down(LEFT) ? 1 : 0);
    },
    /** True while the crouch key is held: the turkey ducks out of sight. */
    hiding() {
      return down(DOWN);
    },
    /** The one-shot presses since the last call, as ACT_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Where the mouse was last pressed, in canvas pixels, or null. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
