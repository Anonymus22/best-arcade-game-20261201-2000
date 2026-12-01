// LUMEN DRIFT — every tuning number for the game lives here.
// One place to change the feel: speeds, spawn counts, scoring, wave growth.

export const FIELD = { width: 1280, height: 720 };

// The playfield keeps a clear HUD strip at the top and a garden floor at the bottom.
export const HUD_HEIGHT = 86;
export const FLOOR_HEIGHT = 54;
export const PLAY_TOP = HUD_HEIGHT + 6;
export const PLAY_BOTTOM = FIELD.height - FLOOR_HEIGHT;
export const PLAY_LEFT = 16;
export const PLAY_RIGHT = FIELD.width - 16;

// The lantern-moth: a quick, floaty flyer with soft acceleration and drag.
export const MOTH = {
  radius: 17,
  accel: 2900,
  maxSpeed: 430,
  drag: 3.4,
  trailEvery: 0.028,
  invulnerableSeconds: 2.0,
  knockback: 260,
};

// Glow-spores: the food. Small, bright, worth more the faster you chain them.
export const SPORE = {
  radius: 11,
  baseValue: 10,
  bobAmplitude: 7,
  bobSpeed: 2.2,
  glowRadius: 30,
};

// Golden fireflies: rare, fast, worth a flat bonus.
export const FIREFLY = {
  radius: 13,
  value: 50,
  speed: 150,
  spawnEverySeconds: 14,
};

// Thorn-bats: the threat. Big dark wings, red eyes, readable flight patterns.
export const BAT = {
  radius: 19,
  baseSpeed: 118,
  speedPerWave: 16,
  maxSpeed: 300,
  sineAmplitude: 70,
  sineFrequency: 1.6,
  nearMissRadius: 56,
  nearMissValue: 25,
  spawnIntervalStart: 2.6,
  spawnIntervalMin: 0.9,
};

// Combo: pickups inside the window keep the chain alive; every 3rd pickup
// raises the multiplier by one, up to x8. The bar under the score drains.
export const COMBO = {
  windowSeconds: 2.6,
  perMultiplier: 3,
  maxMultiplier: 8,
};

// Waves: each wave is one spore pattern plus a bat formation. Clearing every
// spore of a wave banks a wave bonus and opens the next, harder wave.
export const WAVES = {
  sporesBase: 6,
  sporesPerWave: 2,
  batsBase: 2,
  batsPerWave: 1,
  batsMax: 12,
  waveBonusPerWave: 50,
  bannerSeconds: 2.0,
};

// Lives and scoring.
export const LIVES_START = 3;
export const SCORE = {
  spore: 10,
  nearMiss: 25,
  firefly: 50,
};

// Staged screenshot scenes (?shot=cover|action|wave|gameover) step the real
// simulation with a fixed timestep and a seeded autopilot, so the same seed
// always renders the same frame.
export const SHOT = {
  stepSeconds: 1 / 60,
  coverSeconds: 24,
  actionSeconds: 38,
  waveSeconds: 66,
  gameoverSeconds: 240,
};

// Palette: a night garden — deep indigo sky, warm lantern gold, thorn violet.
export const PALETTE = {
  skyTop: '#0b1030',
  skyBottom: '#1c2b52',
  floor: '#0d2417',
  floorLine: '#2c5a3a',
  gold: '#ffd76a',
  goldSoft: '#ffe9a8',
  sporeCore: '#fff3c4',
  sporeGlow: '#ffcf4d',
  firefly: '#ffe066',
  batBody: '#2a1a3e',
  batWing: '#3d2358',
  batEye: '#ff4d5e',
  mothBody: '#fff6d8',
  mothWing: '#ffe9a8',
  mothGlow: '#ffbf3f',
  text: '#f4ecd8',
  textDim: '#b9c2e0',
  danger: '#ff5a6e',
  hudPanel: 'rgba(8, 12, 34, 0.62)',
};
