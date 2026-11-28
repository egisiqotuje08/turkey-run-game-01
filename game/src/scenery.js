// The backdrop: sky, sun, hills and the props that make each stage its own
// place — the farmyard with its barn and windmill, the barn's beams and hay,
// the kitchen's tiles, shelves and hanging pans — plus the forest gate the
// turkey is running for. Everything is drawn from the camera's x, so the
// scene scrolls with the world and repeats without seams.
import { FIELD, STAGES, WORLD_END } from './config.js';
import { stageAt, GATES } from './layout.js';

function wrap(value, span) {
  return ((value % span) + span) % span;
}

/** Sky gradient for a stage, from its two colours. */
function skyGradient(ctx, stage) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  gradient.addColorStop(0, stage.top);
  gradient.addColorStop(1, stage.bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

/** Rolling autumn hills, two parallax bands, plus a low sun. */
function drawHills(ctx, cameraX, stage, time) {
  ctx.save();
  // sun / moon glow
  const sunX = 980 - cameraX * 0.06;
  const sunY = 150;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,226,150,0.85)');
  glow.addColorStop(0.35, 'rgba(246,182,92,0.35)');
  glow.addColorStop(1, 'rgba(246,182,92,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe6a8';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();

  // far hills
  ctx.fillStyle = 'rgba(90,54,66,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  for (let x = 0; x <= FIELD.width; x += 40) {
    const world = x + cameraX * 0.18;
    const y = FIELD.groundY - 90 - Math.sin(world * 0.0042) * 46 - Math.sin(world * 0.011) * 16;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.closePath();
  ctx.fill();

  // near hills with tree clumps
  ctx.fillStyle = 'rgba(60,36,44,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  for (let x = 0; x <= FIELD.width; x += 30) {
    const world = x + cameraX * 0.34;
    const y = FIELD.groundY - 46 - Math.sin(world * 0.006 + 1.4) * 30 - Math.sin(world * 0.017) * 9;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.closePath();
  ctx.fill();

  // tree silhouettes on the near band
  const spacing = 260;
  const start = Math.floor((cameraX * 0.34 - 120) / spacing) * spacing;
  for (let i = 0; i < 8; i += 1) {
    const world = start + i * spacing;
    const x = world - cameraX * 0.34;
    if (x < -80 || x > FIELD.width + 80) continue;
    const base = FIELD.groundY - 34 - Math.sin(world * 0.006 + 1.4) * 26;
    const sway = Math.sin(time * 0.9 + world * 0.01) * 2;
    ctx.fillStyle = 'rgba(44,26,32,0.85)';
    ctx.fillRect(x - 3, base - 46, 6, 46);
    ctx.beginPath();
    ctx.arc(x + sway, base - 58, 24, 0, Math.PI * 2);
    ctx.arc(x - 16 + sway, base - 46, 16, 0, Math.PI * 2);
    ctx.arc(x + 17 + sway, base - 44, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The farmyard: a red barn, a windmill, a scarecrow and fence posts. */
function drawFarmyard(ctx, cameraX, time) {
  ctx.save();
  // distant barn
  const barnX = 240 - cameraX * 0.42;
  ctx.fillStyle = '#8f3f36';
  ctx.fillRect(barnX, FIELD.groundY - 168, 210, 168);
  ctx.beginPath();
  ctx.moveTo(barnX - 18, FIELD.groundY - 168);
  ctx.lineTo(barnX + 105, FIELD.groundY - 236);
  ctx.lineTo(barnX + 228, FIELD.groundY - 168);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b8564a';
  ctx.fillRect(barnX + 78, FIELD.groundY - 96, 56, 96);
  ctx.strokeStyle = '#f0d7b4';
  ctx.lineWidth = 4;
  ctx.strokeRect(barnX + 78, FIELD.groundY - 96, 56, 96);
  ctx.beginPath();
  ctx.moveTo(barnX + 78, FIELD.groundY - 96);
  ctx.lineTo(barnX + 134, FIELD.groundY);
  ctx.moveTo(barnX + 134, FIELD.groundY - 96);
  ctx.lineTo(barnX + 78, FIELD.groundY);
  ctx.stroke();
  // hayloft window
  ctx.fillStyle = '#3a2620';
  ctx.fillRect(barnX + 92, FIELD.groundY - 150, 28, 24);

  // windmill, slowly turning
  const millX = 620 - cameraX * 0.3;
  ctx.strokeStyle = '#4a3540';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(millX - 16, FIELD.groundY - 10);
  ctx.lineTo(millX, FIELD.groundY - 186);
  ctx.lineTo(millX + 16, FIELD.groundY - 10);
  ctx.stroke();
  const spin = time * 0.55;
  for (let i = 0; i < 4; i += 1) {
    const angle = spin + (i * Math.PI) / 2;
    ctx.save();
    ctx.translate(millX, FIELD.groundY - 186);
    ctx.rotate(angle);
    ctx.fillStyle = '#5c4150';
    ctx.fillRect(-4, -66, 8, 66);
    ctx.fillStyle = 'rgba(240,220,190,0.5)';
    ctx.fillRect(-9, -62, 18, 28);
    ctx.restore();
  }

  // fence line along the back of the field
  const postSpan = 96;
  const first = Math.floor((cameraX * 0.62 - 100) / postSpan) * postSpan;
  for (let i = 0; i < 18; i += 1) {
    const world = first + i * postSpan;
    const x = world - cameraX * 0.62;
    if (x < -30 || x > FIELD.width + 30) continue;
    ctx.fillStyle = '#5e4128';
    ctx.fillRect(x, FIELD.groundY - 70, 8, 70);
    ctx.fillStyle = 'rgba(94,65,40,0.85)';
    ctx.fillRect(x - postSpan, FIELD.groundY - 62, postSpan, 6);
    ctx.fillRect(x - postSpan, FIELD.groundY - 42, postSpan, 6);
  }

  // scarecrow
  const scareX = 1040 - cameraX * 0.5;
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(scareX, FIELD.groundY - 8);
  ctx.lineTo(scareX, FIELD.groundY - 116);
  ctx.moveTo(scareX - 42, FIELD.groundY - 88);
  ctx.lineTo(scareX + 42, FIELD.groundY - 88);
  ctx.stroke();
  ctx.fillStyle = '#b5533f';
  ctx.beginPath();
  ctx.moveTo(scareX - 26, FIELD.groundY - 106);
  ctx.lineTo(scareX, FIELD.groundY - 78);
  ctx.lineTo(scareX + 26, FIELD.groundY - 106);
  ctx.lineTo(scareX + 20, FIELD.groundY - 60);
  ctx.lineTo(scareX - 20, FIELD.groundY - 60);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d9b06a';
  ctx.beginPath();
  ctx.arc(scareX, FIELD.groundY - 120, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a3a2a';
  ctx.beginPath();
  ctx.arc(scareX - 5, FIELD.groundY - 123, 2, 0, Math.PI * 2);
  ctx.arc(scareX + 5, FIELD.groundY - 123, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The barn interior: warm plank walls, roof beams, hanging lamps, hay. */
function drawBarn(ctx, cameraX, time) {
  ctx.save();
  // plank wall, lighter than the old build so the barn still reads at a glance
  ctx.fillStyle = 'rgba(150,96,64,0.5)';
  const plank = 78;
  const first = Math.floor((cameraX * 0.5 - 80) / plank) * plank;
  for (let i = 0; i < 22; i += 1) {
    const x = first + i * plank - cameraX * 0.5;
    if (x < -plank || x > FIELD.width + plank) continue;
    ctx.fillRect(x, 60, 5, FIELD.groundY - 60);
    ctx.fillStyle = 'rgba(255,206,150,0.10)';
    ctx.fillRect(x + 5, 60, plank - 5, FIELD.groundY - 60);
    ctx.fillStyle = 'rgba(150,96,64,0.5)';
  }
  // roof beams
  ctx.strokeStyle = '#3b2620';
  ctx.lineWidth = 18;
  const beamSpan = 300;
  const beamFirst = Math.floor((cameraX * 0.7 - 100) / beamSpan) * beamSpan;
  for (let i = 0; i < 7; i += 1) {
    const x = beamFirst + i * beamSpan - cameraX * 0.7;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 90, 150);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 90, 150);
    ctx.lineTo(x + 180, 0);
    ctx.stroke();
    // hanging lantern
    ctx.strokeStyle = '#2a1a16';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 90, 150);
    ctx.lineTo(x + 90, 214);
    ctx.stroke();
    const flicker = 0.7 + Math.sin(time * 8 + i) * 0.15;
    const glow = ctx.createRadialGradient(x + 90, 230, 2, x + 90, 230, 90);
    glow.addColorStop(0, `rgba(255,206,120,${flicker})`);
    glow.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x + 90, 230, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6d08a';
    ctx.fillRect(x + 82, 216, 16, 26);
    ctx.strokeStyle = '#3b2620';
    ctx.lineWidth = 18;
  }
  // hay bales stacked at the back
  ctx.fillStyle = 'rgba(120,88,48,0.55)';
  for (let i = 0; i < 6; i += 1) {
    const x = wrap(560 + i * 260 - cameraX * 0.35, 1560) - 80;
    ctx.fillRect(x, FIELD.groundY - 90, 96, 56);
  }
  ctx.restore();
}

/** The kitchen: tiled wall, counters, shelves of jars and hanging pans. */
function drawKitchen(ctx, cameraX, time) {
  ctx.save();
  // tile grid
  const tile = 64;
  const firstX = Math.floor((cameraX * 0.4 - 80) / tile) * tile;
  ctx.strokeStyle = 'rgba(255,235,210,0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i += 1) {
    const x = firstX + i * tile - cameraX * 0.4;
    ctx.beginPath();
    ctx.moveTo(x, 80);
    ctx.lineTo(x, FIELD.groundY - 40);
    ctx.stroke();
  }
  for (let y = 80; y < FIELD.groundY - 40; y += tile) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
  }
  // shelf with jars, scrolling slower
  const shelfY = 210;
  ctx.fillStyle = '#5a4436';
  ctx.fillRect(0, shelfY, FIELD.width, 12);
  const jarSpan = 150;
  const jarFirst = Math.floor((cameraX * 0.55 - 100) / jarSpan) * jarSpan;
  for (let i = 0; i < 14; i += 1) {
    const x = jarFirst + i * jarSpan - cameraX * 0.55;
    if (x < -60 || x > FIELD.width + 60) continue;
    const hue = ['#c9703f', '#8fa85a', '#b8493c', '#d9a64a'][i % 4];
    ctx.fillStyle = hue;
    ctx.fillRect(x, shelfY - 40, 30, 40);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x + 5, shelfY - 34, 6, 26);
    ctx.fillStyle = '#6b5a48';
    ctx.fillRect(x - 3, shelfY - 48, 36, 10);
  }
  // hanging pans from a rail
  ctx.strokeStyle = '#3c3230';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 110);
  ctx.lineTo(FIELD.width, 110);
  ctx.stroke();
  const panSpan = 210;
  const panFirst = Math.floor((cameraX * 0.75 - 100) / panSpan) * panSpan;
  for (let i = 0; i < 10; i += 1) {
    const x = panFirst + i * panSpan - cameraX * 0.75;
    if (x < -60 || x > FIELD.width + 60) continue;
    const swing = Math.sin(time * 1.3 + i) * 0.05;
    ctx.save();
    ctx.translate(x, 110);
    ctx.rotate(swing);
    ctx.strokeStyle = '#6b5a48';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 40);
    ctx.stroke();
    ctx.fillStyle = i % 2 === 0 ? '#8d939b' : '#a86b45';
    ctx.beginPath();
    ctx.ellipse(0, 56, 26, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(-8, 52, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** The forest gate at the end of the run: the win line, with a warm glow. */
function drawForestGate(ctx, x, time) {
  ctx.save();
  const glow = ctx.createRadialGradient(x + 90, FIELD.groundY - 180, 10, x + 90, FIELD.groundY - 180, 260);
  glow.addColorStop(0, 'rgba(180,235,160,0.30)');
  glow.addColorStop(1, 'rgba(120,200,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 180, 0, 560, FIELD.groundY);
  // trees either side of the gate
  for (let i = 0; i < 6; i += 1) {
    const tx = x - 150 + i * 74;
    const th = 200 + (i % 3) * 40;
    ctx.fillStyle = i % 2 === 0 ? '#2f4a32' : '#3c5a38';
    ctx.beginPath();
    ctx.moveTo(tx, FIELD.groundY - 20);
    ctx.lineTo(tx + 40, FIELD.groundY - th);
    ctx.lineTo(tx + 80, FIELD.groundY - 20);
    ctx.closePath();
    ctx.fill();
  }
  // gate posts and arch
  ctx.fillStyle = '#5e4128';
  ctx.fillRect(x, FIELD.groundY - 210, 22, 210);
  ctx.fillRect(x + 160, FIELD.groundY - 210, 22, 210);
  ctx.fillStyle = '#7a5636';
  ctx.beginPath();
  ctx.moveTo(x - 6, FIELD.groundY - 210);
  ctx.quadraticCurveTo(x + 91, FIELD.groundY - 300, x + 188, FIELD.groundY - 210);
  ctx.lineTo(x + 188, FIELD.groundY - 190);
  ctx.quadraticCurveTo(x + 91, FIELD.groundY - 276, x - 6, FIELD.groundY - 190);
  ctx.closePath();
  ctx.fill();
  // sign
  ctx.fillStyle = '#e8d6b0';
  ctx.fillRect(x + 24, FIELD.groundY - 178, 134, 40);
  ctx.fillStyle = '#3a2a22';
  ctx.font = 'bold 21px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOREST', x + 91, FIELD.groundY - 150);
  // "freedom" sparkles
  for (let i = 0; i < 7; i += 1) {
    const t = time * 1.6 + i * 1.1;
    const sx = x + 20 + ((i * 53) % 160);
    const sy = FIELD.groundY - 240 + Math.sin(t) * 26;
    ctx.globalAlpha = 0.35 + Math.sin(t * 2) * 0.25;
    ctx.fillStyle = '#eaffc9';
    ctx.beginPath();
    ctx.arc(sx, sy, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** The ground: stage-specific surface with a scrolling texture. */
function drawGround(ctx, cameraX, stage) {
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#2a1d16';
  const span = 46;
  const first = Math.floor((cameraX - 60) / span) * span;
  for (let i = 0; i < 34; i += 1) {
    const x = first + i * span - cameraX;
    ctx.fillRect(x, FIELD.groundY + 12, 18, 3);
    ctx.fillRect(x + 22, FIELD.groundY + 34, 12, 3);
  }
  ctx.restore();
  // a lighter lip so the floor line reads at a glance
  ctx.fillStyle = 'rgba(255,236,200,0.16)';
  ctx.fillRect(0, FIELD.groundY - 3, FIELD.width, 4);
}

/** The stage threshold: a gate or a doorway, so progress is visible. */
function drawThreshold(ctx, x, index) {
  ctx.save();
  if (index === 0) {
    // farmyard gate: a wide wooden gate, open
    ctx.fillStyle = '#6b4a2c';
    ctx.fillRect(x, FIELD.groundY - 190, 20, 190);
    ctx.fillRect(x + 110, FIELD.groundY - 190, 20, 190);
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(x - 4, FIELD.groundY - 196, 138, 16);
    ctx.fillStyle = '#d9c8a4';
    ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BARN', x + 65, FIELD.groundY - 208);
  } else {
    // kitchen doorway
    ctx.fillStyle = '#2a2024';
    ctx.fillRect(x, FIELD.groundY - 210, 120, 210);
    ctx.fillStyle = '#7a5a44';
    ctx.fillRect(x - 10, FIELD.groundY - 224, 140, 18);
    ctx.fillStyle = '#f2c14e';
    ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KITCHEN', x + 60, FIELD.groundY - 232);
  }
  ctx.restore();
}

/**
 * Draw the whole backdrop for the camera's x: sky, hills, the stage's own
 * scenery, then the ground. Stage changes cross-fade over 90 world pixels so
 * the transition reads as moving from the farm into the barn into the kitchen.
 */
export function drawBackdrop(ctx, cameraX, time) {
  const stage = STAGES[stageAt(cameraX + FIELD.width * 0.5)];
  skyGradient(ctx, stage);
  drawHills(ctx, cameraX, stage, time);

  // Cross-fade the scenery itself across a short band, so entering the barn
  // and the kitchen reads as walking through a doorway rather than a cut.
  const middle = cameraX + FIELD.width * 0.5;
  const index = stageAt(middle);
  const threshold = index === 0 ? STAGES[1].start : index === 1 ? STAGES[2].start : 0;
  const blend = index < 2 ? Math.max(0, Math.min(1, (middle - (threshold - 180)) / 360)) : 0;
  if (blend > 0 && index < 2) {
    ctx.save();
    drawHills(ctx, cameraX, STAGES[index], time);
    ctx.globalAlpha = blend;
    if (index === 0) drawBarn(ctx, cameraX, time);
    else drawKitchen(ctx, cameraX, time);
    ctx.restore();
  } else if (index === 0) drawFarmyard(ctx, cameraX, time);
  else if (index === 1) drawBarn(ctx, cameraX, time);
  else drawKitchen(ctx, cameraX, time);

  drawGround(ctx, cameraX, stage);

  // thresholds and the forest gate, in world space
  ctx.save();
  ctx.translate(-cameraX, 0);
  for (let i = 0; i < GATES.length; i += 1) {
    if (GATES[i] > cameraX - 200 && GATES[i] < cameraX + FIELD.width + 200) drawThreshold(ctx, GATES[i], i);
  }
  if (cameraX + FIELD.width > WORLD_END - 400) drawForestGate(ctx, WORLD_END - 180, time);
  ctx.restore();
}
