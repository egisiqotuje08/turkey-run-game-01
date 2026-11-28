// Canvas text: the live HUD (score, metres, lives, stage, dash and hide
// prompts), banner callouts, and the title / paused / end panels. Buttons are
// drawn here too so the mouse can click the same actions as the keyboard.
import { FIELD, FONT, LIVES, PALETTE, PLAYER, STAGES, WORLD_END } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const BUTTON_START = { x: 640, y: 512, w: 280, h: 62, label: 'START RUN' };
export const BUTTON_AGAIN = { x: 640, y: 528, w: 320, h: 60, label: 'RUN AGAIN' };
export const BUTTON_RESUME = { x: 640, y: 468, w: 280, h: 58, label: 'RESUME' };

export function buttonAt(button, point) {
  return point !== null && Math.abs(point.x - button.x) <= button.w / 2 && Math.abs(point.y - button.y) <= button.h / 2;
}

function text(ctx, value, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

function panel(ctx, x, y, w, h, alpha = 0.80) {
  ctx.save();
  ctx.fillStyle = `rgba(20,14,20,${alpha})`;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(242,199,76,0.65)';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
  ctx.fillStyle = 'rgba(242,199,76,0.5)';
  for (const [cx, cy] of [[x + 4, y + 4], [x + w - 4, y + 4], [x + 4, y + h - 4], [x + w - 4, y + h - 4]]) {
    ctx.fillRect(cx - 5, cy - 2, 10, 4);
    ctx.fillRect(cx - 2, cy - 5, 4, 10);
  }
  ctx.restore();
}

/** A rounded box, for the small HUD pills that sit on top of the scene. */
function pill(ctx, x, y, w, h, fill, stroke) {
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x + r, y + h);
  ctx.arc(x + r, y + r, r, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
}

/** A little corn cob icon, the same yellow the collectibles use. */
function drawCornPip(ctx, x, y, r) {
  ctx.save();
  ctx.fillStyle = '#7fae4a';
  ctx.beginPath();
  ctx.ellipse(x + r * 1.5, y - r * 0.1, r * 1.1, r * 0.5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.62, r, 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(120,74,20,0.45)';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(x - r * 0.3, y - r * 0.5 + i * r * 0.45, r * 0.6, 1.6);
  ctx.restore();
}

function button(ctx, b, primary = true) {
  const x = b.x - b.w / 2;
  ctx.fillStyle = primary ? '#e9aa45' : '#4d3a34';
  ctx.fillRect(x, b.y - b.h / 2 + 4, b.w, b.h);
  ctx.fillStyle = primary ? '#f6cb6d' : '#6b5044';
  ctx.fillRect(x, b.y - b.h / 2, b.w, b.h - 4);
  ctx.fillStyle = '#2a1c20';
  text(ctx, b.label, b.x, b.y + 7, 24, '#291a1c', 'center');
}

/** The live HUD: everything a player needs while running, at the top edge. */
export function drawHud(ctx, state, metres, seed) {
  ctx.save();
  // dark strip so text stays legible on the bright farm sky
  const strip = ctx.createLinearGradient(0, 0, 0, 104);
  strip.addColorStop(0, 'rgba(26,17,23,0.88)');
  strip.addColorStop(1, 'rgba(26,17,23,0)');
  ctx.fillStyle = strip;
  ctx.fillRect(0, 0, FIELD.width, 104);

  text(ctx, 'SCORE', 28, 29, 16, PALETTE.muted);
  text(ctx, String(state.score).padStart(5, '0'), 28, 66, 34, PALETTE.cream);

  // corn eaten: a cob and its count, so the collectible reads in the HUD too
  drawCornPip(ctx, 176, 58, 9);
  text(ctx, 'CORN', 194, 29, 16, PALETTE.muted);
  text(ctx, String(state.cornCount), 194, 66, 30, PALETTE.corn);

  text(ctx, 'TRAVELLED', 400, 29, 16, PALETTE.muted);
  text(ctx, `${metres} m`, 400, 66, 34, PALETTE.cream);

  text(ctx, 'STAGE', 750, 29, 16, PALETTE.muted);
  text(ctx, `${state.stage + 1}/3  ${STAGES[state.stage].name}`, 750, 66, 26, PALETTE.corn);

  // lives as little turkey feet / hearts
  text(ctx, 'LIVES', 1200, 29, 16, PALETTE.muted, 'right');
  for (let i = 0; i < LIVES; i += 1) {
    const x = 1046 + i * 48;
    ctx.fillStyle = i < state.lives ? '#e35d4b' : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(x + 14, 46);
    ctx.bezierCurveTo(x + 28, 32, x + 34, 52, x + 14, 64);
    ctx.bezierCurveTo(x - 6, 52, x, 32, x + 14, 46);
    ctx.fill();
  }

  // progress bar to the forest gate, with the stage boundaries marked and named
  const barX = 28;
  const barW = FIELD.width - 56;
  const at = (x) => barX + Math.max(0, Math.min(1, x / WORLD_END)) * barW;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(barX, 86, barW, 8);
  ctx.fillStyle = '#9fd36b';
  ctx.fillRect(barX, 86, Math.max(0, Math.min(1, state.maxX / WORLD_END)) * barW, 8);
  for (let i = 1; i < STAGES.length; i += 1) {
    ctx.fillStyle = i <= state.stage ? '#9fd36b' : '#f6d089';
    ctx.fillRect(at(STAGES[i].start) - 2, 82, 4, 16);
  }
  // the turkey's own mark, so progress is legible against the bar
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(at(state.maxX) - 1, 80, 2, 20);
  for (let i = 0; i < STAGES.length; i += 1) {
    const mid = (STAGES[i].start + Math.min(STAGES[i].end, WORLD_END)) / 2;
    text(ctx, STAGES[i].name.toUpperCase(), at(mid), 112, 11, i === state.stage ? PALETTE.corn : 'rgba(255,243,214,0.42)', 'center', 'normal');
  }

  // dash readiness: a dark pill, a label that always fits, and a meter that
  // reads at a glance — pinned clear of the left edge so nothing clips.
  const cd = state.player.dashCooldown;
  const ready = cd <= 0;
  const ratio = ready ? 1 : 1 - cd / PLAYER.dashCooldown;
  pill(ctx, 28, 118, 168, 42, 'rgba(16,11,18,0.86)', 'rgba(242,199,76,0.5)');
  text(ctx, ready ? 'DASH READY' : 'DASH', 46, 145, 17, ready ? PALETTE.good : PALETTE.muted);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(46, 151, 132, 6);
  ctx.fillStyle = ready ? PALETTE.good : '#e0a94a';
  ctx.fillRect(46, 151, 132 * ratio, 6);
  if (state.player.hide) text(ctx, 'HIDDEN', 1252, 142, 17, PALETTE.good, 'right');
  else text(ctx, 'S = HIDE', 1252, 142, 16, PALETTE.muted, 'right');
  text(ctx, `seed ${seed}`, 1252, 24, 13, 'rgba(255,243,214,0.45)', 'right', 'normal');
  ctx.restore();
}

/**
 * The farmer's alert lives at the top of the playfield, fully inside its own
 * dark pill with a pulsing ring and a ! badge. drawHud paints no stage banner,
 * so this never sits under one.
 */
export function drawAlert(ctx, state) {
  if (!state.spotted || state.over) return;
  const pulse = 0.7 + Math.sin(state.time * 16) * 0.3;
  ctx.save();
  ctx.globalAlpha = pulse;
  pill(ctx, 444, 144, 392, 40, 'rgba(52,15,20,0.9)', 'rgba(255,120,90,0.9)');
  ctx.strokeStyle = '#ffb07a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(472, 164, 13 + Math.sin(state.time * 12) * 2, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, '!', 472, 171, 21, '#ffd166', 'center');
  text(ctx, 'FARMER SPOTTED YOU!', 662, 171, 22, '#ff9c6d', 'center');
  ctx.restore();
}

/** A big callout in the middle of the playfield for a stage change. */
export function drawBanner(ctx, state) {
  if (state.bannerClock <= 0 || state.banner === null) return;
  const alpha = Math.min(1, state.bannerClock * 2);
  ctx.save();
  ctx.globalAlpha = alpha;
  panel(ctx, 390, 200, 500, 142);
  text(ctx, state.banner.text, 640, 260, 42, PALETTE.cream, 'center');
  text(ctx, state.banner.sub, 640, 304, 20, PALETTE.corn, 'center', 'normal');
  ctx.restore();
}

/** Title screen: the pitch, the controls, the goal and a start button. */
export function drawTitle(ctx, best, seed) {
  ctx.save();
  ctx.fillStyle = 'rgba(24,15,21,0.38)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 255, 74, 770, 564, 0.70);

  // title built from text, with a warm drop shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  text(ctx, 'GOBBLE GAP', 640, 158, 76, '#f6cb6d', 'center');
  ctx.restore();
  text(ctx, 'A Thanksgiving escape', 640, 190, 22, '#e9bb8b', 'center', 'normal');

  // the turkey head emblem, scaled up so it reads as the game's mascot
  ctx.save();
  ctx.translate(640, 288);
  ctx.scale(1.55, 1.55);
  ctx.fillStyle = PALETTE.turkeyBrown;
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = -2; i <= 2; i += 1) {
    ctx.fillStyle = PALETTE.tail[Math.abs(i) % 3];
    ctx.beginPath();
    ctx.ellipse(i * 12, -26, 8, 26, i * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#b98a6a';
  ctx.beginPath();
  ctx.arc(22, -8, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.ellipse(26, 1, 5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(32, -10);
  ctx.lineTo(46, -6);
  ctx.lineTo(32, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#241a1a';
  ctx.beginPath();
  ctx.arc(26, -10, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  text(ctx, 'The farmer wants you on the table. Run for the forest gate.', 640, 348, 21, PALETTE.cream, 'center', 'normal');
  text(ctx, 'Cross the farmyard, the barn and the kitchen — outrun the farmer,', 640, 380, 19, PALETTE.muted, 'center', 'normal');
  text(ctx, 'jump the bales, dodge the swinging knives and the oven.', 640, 408, 19, PALETTE.muted, 'center', 'normal');
  text(ctx, '← → / A D  run     SPACE / W  jump     SHIFT  dash     S  hide', 640, 452, 18, PALETTE.corn, 'center', 'normal');
  button(ctx, BUTTON_START);
  text(ctx, `Best ${String(best).padStart(5, '0')}   •   seed ${seed}   •   M mutes sound`, 640, 588, 16, PALETTE.muted, 'center', 'normal');
  ctx.restore();
}

/** Pause panel, reachable with P or Escape. */
export function drawPaused(ctx, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,18,0.65)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 390, 240, 500, 322);
  text(ctx, 'PAUSED', 640, 314, 52, PALETTE.cream, 'center');
  text(ctx, 'The farmer is waiting.', 640, 360, 21, PALETTE.muted, 'center', 'normal');
  text(ctx, `Best ${String(best).padStart(5, '0')}`, 640, 404, 20, PALETTE.corn, 'center', 'normal');
  button(ctx, BUTTON_RESUME);
  text(ctx, 'P / Esc to resume', 640, 530, 16, PALETTE.muted, 'center', 'normal');
  ctx.restore();
}

/** Both endings: the escape (green, cheering) and the caught screen (red). */
export function drawEnd(ctx, state, best, metres, seed) {
  const won = state.escaped;
  ctx.save();
  ctx.fillStyle = won ? 'rgba(18,34,22,0.45)' : 'rgba(38,14,18,0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 300, 96, 680, 552, 0.66);
  text(ctx, won ? 'ESCAPED!' : 'CAUGHT!', 640, 208, 72, won ? '#b6e57f' : '#ff8d6c', 'center');
  if (won) {
    text(ctx, 'You made it through the forest gate. Dinner is off.', 640, 252, 21, PALETTE.cream, 'center', 'normal');
  } else if (state.cause === 'knife') {
    text(ctx, 'A carving knife caught up with you. Keep your eyes on the rafters.', 640, 252, 21, PALETTE.cream, 'center', 'normal');
  } else if (state.cause === 'oven') {
    text(ctx, 'The oven got you. Wait for the door to close, then dash past.', 640, 252, 21, PALETTE.cream, 'center', 'normal');
  } else {
    text(ctx, 'The farmer grabbed you. Keep moving — he corners slow turkeys.', 640, 252, 21, PALETTE.cream, 'center', 'normal');
  }

  text(ctx, 'FINAL SCORE', 640, 316, 17, PALETTE.muted, 'center');
  text(ctx, String(state.score).padStart(5, '0'), 640, 372, 56, PALETTE.cream, 'center');
  text(ctx, `${metres} m travelled     •     ${state.cornCount} corn eaten`, 640, 408, 19, PALETTE.corn, 'center', 'normal');
  text(ctx, `Best ${String(best).padStart(5, '0')}${state.score >= best && state.score > 0 ? '  ← NEW!' : ''}`, 640, 444, 19, PALETTE.good, 'center', 'normal');
  button(ctx, BUTTON_AGAIN);
  // The restart hint sits below the button, never behind it: it has to be
  // readable at a glance in a still.
  text(ctx, `Press R or click to run again    •    seed ${seed}`, 640, 594, 16, PALETTE.muted, 'center', 'normal');
  ctx.restore();
}

/** The tiny hidden live-status line, read by screen readers. */
export function statusText(screen, state, best) {
  if (screen === SCREEN_TITLE) return 'Gobble Gap. Press Space or click Start to run.';
  if (screen === SCREEN_PAUSED) return 'Paused.';
  if (screen === SCREEN_OVER) {
    return state.escaped
      ? `Escaped the farm. Score ${state.score}. Best ${best}. Press R to run again.`
      : `Caught by the farmer. Score ${state.score}. Best ${best}. Press R to run again.`;
  }
  if (state.player.hide) return 'Playing. Hidden.';
  return `Playing. Score ${state.score}. Lives ${state.lives}.`;
}

/** Convenience: the storage key used by main.js, exported here for one import. */
export { BEST_KEY } from './config.js';
