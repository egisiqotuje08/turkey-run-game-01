// Painting only: it takes the world's state and the current screen and turns
// them into pixels. The 1280x720 field is scaled to the window and centred;
// the camera follows the turkey, clamped to the level, and shakes for hits.
import { FIELD, CAMERA_ANCHOR, WORLD_END } from './config.js';
import { drawBackdrop } from './scenery.js';
import { drawObstacle, drawCorn, drawTurkey, drawFarmer } from './sprites.js';
import {
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER,
  drawHud, drawAlert, drawBanner, drawTitle, drawPaused, drawEnd,
} from './hud.js';

export { SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER };

/** The camera's x for a turkey position, never past the ends of the world. */
export function cameraFor(playerX) {
  return Math.max(0, Math.min(WORLD_END + 380 - FIELD.width, playerX - CAMERA_ANCHOR));
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let shake = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function kick(amount) {
    shake = Math.max(shake, amount);
  }

  /**
   * Turn a click in canvas pixels into field coordinates, undoing the letterbox
   * scale and offset, so a drawn button is where the mouse thinks it is at any
   * window size. Returns null for a click outside the field.
   */
  function toField(point) {
    if (point === null) return null;
    const ratio = window.devicePixelRatio || 1;
    const x = (point.x * ratio - view.x) / view.scale;
    const y = (point.y * ratio - view.y) / view.scale;
    if (x < 0 || y < 0 || x > FIELD.width || y > FIELD.height) return null;
    return { x, y };
  }

  /** Paint one frame. `visuals` carries metres, best score, seed and screen. */
  function draw(state, screen, visuals) {
    const cameraX = cameraFor(screen === SCREEN_TITLE ? 220 : state.player.x);
    const time = state.time;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#17121a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (shake > 0) {
      shake = Math.max(0, shake - 0.08);
      ctx.setTransform(view.scale, 0, 0, view.scale, view.x + Math.sin(time * 91) * shake * 12, view.y + Math.cos(time * 77) * shake * 8);
    } else {
      ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    }

    ctx.save();
    drawBackdrop(ctx, cameraX, time);

    ctx.save();
    ctx.translate(-cameraX, 0);

    // obstacles behind the farmer and turkey
    for (const obstacle of state.obstacles) {
      if (obstacle.x + 260 < cameraX || obstacle.x > cameraX + FIELD.width + 260) continue;
      drawObstacle(ctx, obstacle, time);
    }
    // corn on top of the obstacles, so arcs read clearly
    for (const cob of state.corn) {
      if (cob.taken) continue;
      if (cob.x < cameraX - 40 || cob.x > cameraX + FIELD.width + 40) continue;
      drawCorn(ctx, cob, time);
    }

    // the farmer, then the turkey (the turkey must read first at a glance)
    drawFarmer(ctx, state.farmer, time);
    const flash = state.player.invuln > 0 && Math.floor(state.player.invuln * 12) % 2 === 1;
    if (!flash) drawTurkey(ctx, state.player, time);

    // a red warning line from the farmer to the turkey when he is closing in
    const gap = state.player.x - (state.farmer.x + state.farmer.w);
    if (screen === SCREEN_PLAY && gap > 0 && gap < 210) {
      ctx.save();
      ctx.globalAlpha = 0.22 + (1 - gap / 210) * 0.35;
      ctx.strokeStyle = '#ff6a52';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 14]);
      ctx.beginPath();
      ctx.moveTo(state.farmer.x + state.farmer.w, state.farmer.y + 30);
      ctx.lineTo(state.player.x, state.player.y + 12);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // vignette keeps the eye on the characters
    const vignette = ctx.createRadialGradient(FIELD.width / 2, FIELD.height / 2, 300, FIELD.width / 2, FIELD.height / 2, 800);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(20,10,16,0.35)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    if (screen === SCREEN_TITLE) {
      drawTitle(ctx, visuals.best, visuals.seed);
    } else {
      drawHud(ctx, state, visuals.metres, visuals.seed);
      if (screen === SCREEN_PLAY) {
        // The banner is a mid-field card; the alert is painted after it so the
        // warning can never end up underneath the stage card.
        drawBanner(ctx, state);
        drawAlert(ctx, state);
      } else if (screen === SCREEN_PAUSED) drawPaused(ctx, visuals.best);
      else if (screen === SCREEN_OVER) drawEnd(ctx, state, visuals.best, visuals.metres, visuals.seed);
    }
    ctx.restore();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, kick, cameraFor, toField };
}
