// Gobble Gap: all tuning numbers and the autumn palette in one place. The
// 1280x720 field is logical; the renderer scales it to any desktop window.
export const FIELD = { width: 1280, height: 720, groundY: 600 };
export const STEP = 1 / 60;

export const PLAYER = {
  width: 92,
  height: 112,
  speed: 392,
  accel: 2900,
  jump: -880,
  gravity: 2200,
  dashSpeed: 720,
  dashTime: 0.22,
  dashCooldown: 1.05,
  invulnerable: 1.6,
  hideLimit: 3.4,
};

export const FARMER = {
  width: 122,
  height: 152,
  // He walks a little slower than a running turkey, so a clean run gains ground;
  // he sprints only when a bale or an oven has you cornered. Hazards, not raw
  // speed, are what close the gap.
  chaseSpeed: 356,
  sprintSpeed: 432,
  trackSpeed: 372,
  // Extra pace he finds only when the trail is cold, so the chase stays a chase.
  catchUp: 46,
  searchSpeed: 112,
  grabX: 48,
  // He starts well back in the yard, so the opening of a run is a run-up.
  startX: -560,
};

export const LIVES = 3;
export const WORLD_END = 11000;

export const STAGES = [
  { name: 'Farmyard', start: 0, end: 3400, top: '#3f4a63', bottom: '#f0b06a', ground: '#8a6238', accent: '#f2c14e' },
  { name: 'The Barn', start: 3400, end: 7200, top: '#2e2434', bottom: '#a8714f', ground: '#5b3c2b', accent: '#eeb35b' },
  { name: 'The Kitchen', start: 7200, end: WORLD_END, top: '#232838', bottom: '#a98668', ground: '#8b7a68', accent: '#ef7045' },
];

export const SCORE = { corn: 50, perMetre: 8, stage: 250, escape: 1500 };
/**
 * Where the turkey sits on screen. Past centre, so a farmer on your tail is
 * visible behind you — the chase has to be readable, not merely implied — while
 * still leaving a good stretch of ground ahead to read the next hazard.
 */
export const CAMERA_ANCHOR = 760;
export const BEST_KEY = 'gobble-gap.best.v1';

export const PALETTE = {
  ink: '#241a22',
  cream: '#fff3d6',
  muted: '#d8bfa1',
  turkeyBrown: '#8b4f2c',
  tail: ['#a9502c', '#d78336', '#f0b84b'],
  head: '#cbb9a8',
  wattle: '#db4b3e',
  beak: '#f2b43e',
  farmerBlue: '#405b7a',
  farmerDenim: '#2e4058',
  straw: '#e6bb65',
  blade: '#dbe3e6',
  steel: '#94a3ab',
  flame: '#f26b32',
  corn: '#f6cf52',
  panel: '#211a23',
  good: '#a8dc6c',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
