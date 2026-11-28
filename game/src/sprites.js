// Every character and prop is drawn here in canvas paths: the turkey, the
// farmer, the hay bale, fence, trough, pot, oven and the rope-hung carving
// knife. No images, no fonts from disk, no network: shapes only. Characters are
// drawn in a unit space scaled to their body, so a size change in config.js
// keeps every proportion.
import { FIELD, PALETTE } from './config.js';
import { BALE, FENCE, TROUGH, POT, OVEN, KNIFE } from './layout.js';
import { knifePose, ovenDoor, BLADE } from './hazards.js';

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/** A soft oval shadow on the ground under a character. */
export function shadow(ctx, cx, groundY, width, alpha = 0.26) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#160d13';
  ctx.beginPath();
  ctx.ellipse(cx, groundY + 5, width * 0.6, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * The turkey, facing right. Drawn in a unit box: x in [-0.5, 0.5] of its width,
 * y in [-1, 0] of its height above the feet. Poses: running (legs alternate),
 * airborne (legs tucked), hiding (crouched, head low), hurt (squashed).
 */
export function drawTurkey(ctx, p, time) {
  const W = p.w;
  const H = p.h;
  const cx = p.x + W / 2;
  const base = p.y + H;
  const air = !p.onGround;
  const hiding = p.hide;
  const bob = air ? 0 : Math.sin(p.runCycle * 2.1) * 2.4;
  const lean = Math.max(-0.14, Math.min(0.14, p.vx / 2600));
  const running = Math.abs(p.vx) > 40;
  const blink = Math.floor(time * 1.7) % 7 === 0 && (time * 1.7) % 1 > 0.84;

  shadow(ctx, cx, FIELD.groundY, W * (air ? 0.75 : 1.1), air ? 0.14 : 0.26);

  // A soft warm halo behind the bird so it separates from the barn's browns and
  // the kitchen's tiles: the scene has to read at a glance, even in a thumbnail.
  const halo = ctx.createRadialGradient(cx, base - H * 0.5, W * 0.1, cx, base - H * 0.5, W * 0.95);
  halo.addColorStop(0, 'rgba(255,226,170,0.20)');
  halo.addColorStop(0.6, 'rgba(255,206,140,0.09)');
  halo.addColorStop(1, 'rgba(255,206,140,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.ellipse(cx, base - H * 0.5, W * 0.95, H * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, base + bob);
  ctx.rotate(lean);
  if (p.squash > 0) ctx.scale(1 + p.squash * 0.45, 1 - p.squash * 0.45);
  else if (p.squash < 0) ctx.scale(1 + p.squash * 0.3, 1 - p.squash * 0.4);

  // --- tail: a fan of five feathers behind the body
  const tailY = -H * (hiding ? 0.4 : 0.62);
  for (let i = 0; i < 5; i += 1) {
    const t = i / 4;
    const angle = Math.PI * (0.7 + t * 0.6) + (air ? Math.sin(time * 9 + i) * 0.1 : 0);
    const length = H * (0.34 + Math.sin(t * Math.PI) * 0.14);
    ctx.save();
    ctx.translate(-W * 0.2, tailY);
    ctx.rotate(angle - Math.PI);
    ctx.fillStyle = PALETTE.tail[i % 3];
    ctx.beginPath();
    ctx.ellipse(0, -length * 0.52, W * 0.085, length * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(70,32,20,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, -length * 0.88, W * 0.045, H * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- legs: two quick sticks that swap under a running turkey
  if (!air) {
    ctx.strokeStyle = PALETTE.beak;
    ctx.lineWidth = W * 0.055;
    ctx.lineCap = 'round';
    for (let i = 0; i < 2; i += 1) {
      const swing = Math.sin(p.runCycle * 2.6 + (i === 0 ? 0 : Math.PI)) * (running ? H * 0.1 : H * 0.02);
      const hipX = (i === 0 ? -1 : 1) * W * 0.1;
      ctx.beginPath();
      ctx.moveTo(hipX, -H * 0.2);
      ctx.lineTo(hipX + swing, -H * 0.02);
      ctx.lineTo(hipX + swing + W * 0.1, 0);
      ctx.stroke();
    }
  }

  // body: a plump brown oval with a warm belly and a folded wing
  const bodyH = H * (hiding ? 0.24 : 0.32);
  const bodyY = -H * (hiding ? 0.34 : 0.44);
  ctx.fillStyle = '#a36235';
  ctx.beginPath();
  ctx.ellipse(0, bodyY, W * 0.44, bodyH, -0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c57c46';
  ctx.beginPath();
  ctx.ellipse(W * 0.06, bodyY + bodyH * 0.24, W * 0.32, bodyH * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a4322';
  ctx.beginPath();
  ctx.ellipse(-W * 0.08, bodyY + bodyH * 0.05, W * 0.22, bodyH * 0.52, -0.5, 0, Math.PI * 2);
  ctx.fill();

  // --- neck and head, stretched forward when running
  const headX = W * 0.34 + (hiding ? -W * 0.1 : W * 0.08);
  const headY = bodyY - H * (hiding ? 0.06 : 0.24);
  ctx.strokeStyle = PALETTE.turkeyBrown;
  ctx.lineWidth = W * 0.13;
  ctx.beginPath();
  ctx.moveTo(W * 0.16, bodyY - bodyH * 0.45);
  ctx.quadraticCurveTo(headX - W * 0.06, headY + H * 0.1, headX, headY);
  ctx.stroke();

  // head
  const headR = W * 0.17;
  ctx.fillStyle = '#c08f6c';
  ctx.beginPath();
  ctx.arc(headX, headY, headR, 0, Math.PI * 2);
  ctx.fill();
  // wattle and snood
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.arc(headX + W * 0.03, headY - headR * 0.35, headR * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX + W * 0.03, headY + headR * 1.05, headR * 0.42, headR * 0.75, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(headX + W * 0.06, headY - headR * 0.2);
  ctx.quadraticCurveTo(headX + W * 0.2, headY + headR * 0.2, headX + W * 0.07, headY + headR * 0.55);
  ctx.fill();
  // beak
  ctx.fillStyle = PALETTE.beak;
  ctx.beginPath();
  ctx.moveTo(headX + headR * 0.8, headY - headR * 0.35);
  ctx.lineTo(headX + headR * 2.3, headY);
  ctx.lineTo(headX + headR * 0.8, headY + headR * 0.5);
  ctx.closePath();
  ctx.fill();
  // eye
  if (!blink) {
    ctx.fillStyle = '#1c1116';
    ctx.beginPath();
    ctx.arc(headX + headR * 0.4, headY - headR * 0.3, headR * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath();
    ctx.arc(headX + headR * 0.48, headY - headR * 0.4, headR * 0.07, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#1c1116';
    ctx.lineWidth = headR * 0.14;
    ctx.beginPath();
    ctx.moveTo(headX + headR * 0.15, headY - headR * 0.3);
    ctx.lineTo(headX + headR * 0.7, headY - headR * 0.3);
    ctx.stroke();
  }

  // --- dash streak
  if (p.dash > 0) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#ffe9b0';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(-W * 0.62 - i * W * 0.16, bodyY - H * 0.06 + i * H * 0.08, W * 0.2 - i * W * 0.035, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Invulnerability shimmer: a ring that says "you are still alive".
  if (p.invuln > 0.1) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,238,180,0.6)';
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 11]);
    ctx.lineDashOffset = -time * 46;
    ctx.beginPath();
    ctx.ellipse(cx, base - H * 0.45, W * 0.78, H * 0.66, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

/** The farmer: straw hat, denim overalls, pitchfork, and a face that means it. */
export function drawFarmer(ctx, f, time) {
  const W = f.w;
  const H = f.h;
  const cx = f.x + W / 2;
  const base = f.y + H;
  const stride = Math.sin(f.armSwing) * Math.min(1, f.speed / 240);
  const bob = Math.abs(Math.sin(f.armSwing)) * H * 0.03 * Math.min(1, f.speed / 280);
  shadow(ctx, cx, FIELD.groundY, W * 1.05, 0.3);

  ctx.save();
  ctx.translate(cx, base - bob);
  ctx.scale(f.facing >= 0 ? 1 : -1, 1);

  // legs
  ctx.strokeStyle = PALETTE.farmerDenim;
  ctx.lineWidth = W * 0.14;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i += 1) {
    const swing = stride * (i === 0 ? 1 : -1) * W * 0.16;
    ctx.beginPath();
    ctx.moveTo(-W * 0.11 + i * W * 0.22, -H * 0.36);
    ctx.lineTo(-W * 0.11 + i * W * 0.22 + swing, -H * 0.07);
    ctx.stroke();
  }
  // boots
  ctx.fillStyle = '#3a2a24';
  for (let i = 0; i < 2; i += 1) {
    const swing = stride * (i === 0 ? 1 : -1) * W * 0.16;
    roundRect(ctx, -W * 0.18 + i * W * 0.22 + swing, -H * 0.09, W * 0.26, H * 0.09, 4);
    ctx.fill();
  }

  // body: blue shirt with denim bib
  ctx.fillStyle = PALETTE.farmerBlue;
  roundRect(ctx, -W * 0.32, -H * 0.76, W * 0.64, H * 0.46, W * 0.12);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerDenim;
  roundRect(ctx, -W * 0.21, -H * 0.68, W * 0.42, H * 0.36, W * 0.07);
  ctx.fill();
  ctx.strokeStyle = PALETTE.farmerDenim;
  ctx.lineWidth = W * 0.08;
  ctx.beginPath();
  ctx.moveTo(-W * 0.21, -H * 0.68);
  ctx.lineTo(-W * 0.13, -H * 0.78);
  ctx.moveTo(W * 0.21, -H * 0.68);
  ctx.lineTo(W * 0.13, -H * 0.78);
  ctx.stroke();

  // arm holding a pitchfork
  ctx.strokeStyle = PALETTE.farmerBlue;
  ctx.lineWidth = W * 0.11;
  ctx.beginPath();
  ctx.moveTo(W * 0.26, -H * 0.68);
  ctx.lineTo(W * 0.5, -H * 0.52 + stride * H * 0.03);
  ctx.stroke();
  ctx.strokeStyle = '#a9743c';
  ctx.lineWidth = W * 0.06;
  ctx.beginPath();
  ctx.moveTo(W * 0.47, -H * 0.94);
  ctx.lineTo(W * 0.54, -H * 0.08);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.steel;
  ctx.lineWidth = W * 0.045;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(W * 0.47 + i * W * 0.085, -H * 0.94);
    ctx.lineTo(W * 0.47 + i * W * 0.1, -H * 1.06);
    ctx.stroke();
  }

  // head
  const headR = W * 0.19;
  ctx.fillStyle = '#d8a276';
  ctx.beginPath();
  ctx.arc(0, -H * 0.86, headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(90,60,45,0.35)';
  ctx.beginPath();
  ctx.ellipse(W * 0.03, -H * 0.8, headR * 0.75, headR * 0.5, 0, 0, Math.PI);
  ctx.fill();
  // eyes with angry brows
  ctx.fillStyle = '#241a1a';
  ctx.beginPath();
  ctx.arc(W * 0.08, -H * 0.88, headR * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(W * 0.17, -H * 0.88, headR * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2620';
  ctx.lineWidth = W * 0.035;
  ctx.beginPath();
  ctx.moveTo(W * 0.03, -H * 0.92);
  ctx.lineTo(W * 0.12, -H * 0.9);
  ctx.moveTo(W * 0.14, -H * 0.9);
  ctx.lineTo(W * 0.21, -H * 0.92);
  ctx.stroke();
  // straw hat
  ctx.fillStyle = PALETTE.straw;
  ctx.beginPath();
  ctx.ellipse(0, -H * 0.945, W * 0.4, H * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -H * 0.975, W * 0.2, H * 0.085, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#b98f45';
  ctx.fillRect(-W * 0.2, -H * 0.96, W * 0.4, H * 0.028);
  ctx.restore();

  // "!" over his head while he is sprinting or has just cornered the turkey
  if (f.mode === 'sprint' || f.angry > 0.2) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#ffd166';
    ctx.font = `bold ${Math.round(H * 0.26)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('!', cx, f.y - H * 0.1 + Math.sin(time * 10) * 3);
    ctx.restore();
  }
}

/** A hay bale: two rounded blocks, twine lines, a few straw ticks. */
function drawBale(ctx, o) {
  ctx.fillStyle = '#c99a4c';
  roundRect(ctx, o.x, o.y, o.w, o.h, 9);
  ctx.fill();
  ctx.fillStyle = '#e0b463';
  roundRect(ctx, o.x + 4, o.y + 5, o.w - 8, o.h * 0.5, 6);
  ctx.fill();
  ctx.strokeStyle = '#8a6428';
  ctx.lineWidth = 2.5;
  for (let i = 1; i < 3; i += 1) {
    const x = o.x + (o.w / 3) * i;
    ctx.beginPath();
    ctx.moveTo(x, o.y + 6);
    ctx.lineTo(x, o.y + o.h - 6);
    ctx.stroke();
  }
  ctx.strokeStyle = '#f0d08a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    const x = o.x + 10 + (i * (o.w - 20)) / 4;
    ctx.beginPath();
    ctx.moveTo(x, o.y + 10);
    ctx.lineTo(x + 4, o.y + 4);
    ctx.stroke();
  }
}

/** A rail fence: two posts and three rails, weathered wood. */
function drawFence(ctx, o) {
  ctx.fillStyle = '#8a6238';
  roundRect(ctx, o.x, o.y, 10, o.h, 3);
  ctx.fill();
  roundRect(ctx, o.x + o.w - 10, o.y, 10, o.h, 3);
  ctx.fill();
  ctx.fillStyle = '#a97c46';
  for (let i = 0; i < 3; i += 1) {
    roundRect(ctx, o.x - 4, o.y + 14 + i * 28, o.w + 8, 9, 3);
    ctx.fill();
  }
}

/** A water trough: a wooden box with a glint of water. */
function drawTrough(ctx, o) {
  ctx.fillStyle = '#7c4f2c';
  roundRect(ctx, o.x, o.y, o.w, o.h, 5);
  ctx.fill();
  ctx.fillStyle = '#5d3a20';
  roundRect(ctx, o.x + 5, o.y + 6, o.w - 10, o.h * 0.5, 4);
  ctx.fill();
  ctx.fillStyle = '#5c8fa8';
  roundRect(ctx, o.x + 8, o.y + 9, o.w - 16, 10, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(o.x + 14, o.y + 11, 20, 2);
}

/** A kitchen stock pot with handles and a lid. */
function drawPot(ctx, o) {
  ctx.fillStyle = '#8d939b';
  roundRect(ctx, o.x + 4, o.y + 10, o.w - 8, o.h - 12, 11);
  ctx.fill();
  ctx.fillStyle = '#b9c0c6';
  roundRect(ctx, o.x + 8, o.y + 12, o.w - 16, 11, 5);
  ctx.fill();
  ctx.fillStyle = '#6e747b';
  roundRect(ctx, o.x - 6, o.y + 24, 12, 9, 3);
  ctx.fill();
  roundRect(ctx, o.x + o.w - 6, o.y + 24, 12, 9, 3);
  ctx.fill();
  ctx.fillStyle = '#5c6168';
  roundRect(ctx, o.x + 10, o.y + 2, o.w - 20, 11, 5);
  ctx.fill();
  ctx.fillStyle = '#3c3f44';
  ctx.beginPath();
  ctx.arc(o.x + o.w / 2, o.y + 4, 4, 0, Math.PI * 2);
  ctx.fill();
}

/** The oven: brick mouth, iron door that swings, flames that reach out. */
function drawOven(ctx, o, time) {
  ctx.fillStyle = '#7a5343';
  roundRect(ctx, o.x, o.y, o.w, o.h, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,24,20,0.4)';
  ctx.lineWidth = 1.8;
  for (let row = 0; row < 4; row += 1) {
    const y = o.y + 12 + row * 16;
    ctx.beginPath();
    ctx.moveTo(o.x + 2, y);
    ctx.lineTo(o.x + o.w - 2, y);
    ctx.stroke();
    for (let col = 0; col < 4; col += 1) {
      const x = o.x + 8 + col * 24 + (row % 2) * 12;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 16);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#1d1210';
  roundRect(ctx, o.x + 18, o.y + 20, o.w - 36, o.h - 30, 10);
  ctx.fill();
  const open = ovenDoor(o, time);
  if (open > 0.05) {
    const glow = ctx.createRadialGradient(o.x + o.w / 2, o.y + o.h * 0.6, 4, o.x + o.w / 2, o.y + o.h * 0.6, 70);
    glow.addColorStop(0, 'rgba(255,220,140,0.95)');
    glow.addColorStop(0.5, 'rgba(244,116,44,0.6)');
    glow.addColorStop(1, 'rgba(120,40,20,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(o.x + o.w / 2, o.y + o.h * 0.62, 66, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.flame;
    for (let i = 0; i < 4; i += 1) {
      const t = time * 7 + i * 1.7;
      const fx = o.x + o.w - 6 + i * 10 + Math.sin(t) * 4;
      const fh = (18 + Math.sin(t * 1.3) * 10) * open;
      ctx.beginPath();
      ctx.moveTo(fx - 8, o.y + o.h - 14);
      ctx.quadraticCurveTo(fx, o.y + o.h - 14 - fh * 2.1, fx + 8, o.y + o.h - 14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,232,160,0.92)';
    for (let i = 0; i < 3; i += 1) {
      const t = time * 9 + i * 2.2;
      ctx.beginPath();
      ctx.ellipse(o.x + o.w - 2 + i * 11, o.y + o.h - 22 + Math.sin(t) * 3, 4.5, 9 * open, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // door: an iron plate hinged at the left of the mouth
  ctx.save();
  ctx.translate(o.x + 18, o.y + o.h - 12);
  ctx.rotate(-open * 1.15);
  ctx.fillStyle = '#4a4f55';
  roundRect(ctx, 0, -(o.h - 32), o.w - 36, o.h - 30, 8);
  ctx.fill();
  ctx.fillStyle = '#6b7178';
  roundRect(ctx, 4, -(o.h - 38), o.w - 44, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#c9a24a';
  ctx.beginPath();
  ctx.arc(o.w - 46, -(o.h - 40), 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The rope-hung carving knife: a rope from the rafter, a steel blade, a handle. */
function drawKnife(ctx, o, time) {
  const pose = knifePose(o, time);
  ctx.strokeStyle = '#b9a07a';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(o.x, o.pivotY);
  ctx.lineTo(pose.ropeX, pose.ropeY);
  ctx.stroke();
  ctx.fillStyle = '#6b5b43';
  ctx.beginPath();
  ctx.arc(o.x, o.pivotY, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(pose.ropeX, pose.ropeY);
  ctx.rotate(-pose.angle * 0.9);
  ctx.fillStyle = '#6d4326';
  roundRect(ctx, -7, 0, 14, 30, 4);
  ctx.fill();
  ctx.fillStyle = '#c8b18a';
  ctx.fillRect(-7, 10, 14, 3.5);
  const gradient = ctx.createLinearGradient(-18, 30, 18, 30 + BLADE);
  gradient.addColorStop(0, '#f6fafb');
  gradient.addColorStop(0.55, PALETTE.blade);
  gradient.addColorStop(1, '#9fb0b8');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(-18, 30);
  ctx.lineTo(18, 30);
  ctx.lineTo(13, 30 + BLADE * 0.66);
  ctx.lineTo(0, 30 + BLADE);
  ctx.lineTo(-13, 30 + BLADE * 0.66);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(70,90,100,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-8, 38);
  ctx.lineTo(-5, 30 + BLADE * 0.6);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.ellipse(6, 50, 2.6, 10, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A corn cob pickup: husk leaves and golden kernels, bobbing on the spot. */
export function drawCorn(ctx, cob, time) {
  const bob = Math.sin(time * 3 + cob.bob) * 3.5;
  const x = cob.x;
  const y = cob.y + bob;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.32);
  ctx.fillStyle = PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#dda42c';
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 4; j += 1) {
      ctx.beginPath();
      ctx.arc(-6 + i * 6, -11 + j * 7, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#8aa64a';
  ctx.beginPath();
  ctx.ellipse(-8, 7, 5.5, 13, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(9, 5, 5, 11, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.45 + Math.sin(time * 4 + cob.bob) * 0.3;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(x + 15, y - 15, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Dispatch one obstacle to its artist. */
export function drawObstacle(ctx, o, time) {
  if (o.type === BALE) drawBale(ctx, o);
  else if (o.type === FENCE) drawFence(ctx, o);
  else if (o.type === TROUGH) drawTrough(ctx, o);
  else if (o.type === POT) drawPot(ctx, o);
  else if (o.type === OVEN) drawOven(ctx, o, time);
  else if (o.type === KNIFE) drawKnife(ctx, o, time);
}
