// LUMEN DRIFT — the things that live in the garden: glow-spores to eat,
// thorn-bats to dodge, golden fireflies to chase, and the sparks and words
// that fly off when anything happens. All motion is pure math on a seeded
// random stream, so a staged scene always plays out the same way.

import {
  BAT,
  FIELD,
  FIREFLY,
  FLOOR_HEIGHT,
  HUD_HEIGHT,
  PLAY_BOTTOM,
  PLAY_LEFT,
  PLAY_RIGHT,
  PLAY_TOP,
  SPORE,
  WAVES,
} from './config.js';

/** mulberry32: a small deterministic random stream from a seed integer. */
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeSpore(x, y, random) {
  return {
    kind: 'spore',
    x,
    y,
    baseY: y,
    phase: random() * Math.PI * 2,
    radius: SPORE.radius,
    active: true,
    pulse: random() * Math.PI * 2,
  };
}

export function makeFirefly(random) {
  const fromLeft = random() < 0.5;
  return {
    kind: 'firefly',
    x: fromLeft ? -20 : FIELD.width + 20,
    y: PLAY_TOP + 60 + random() * (PLAY_BOTTOM - PLAY_TOP - 140),
    baseY: 0,
    phase: random() * Math.PI * 2,
    vx: (fromLeft ? 1 : -1) * FIREFLY.speed * (0.9 + random() * 0.3),
    radius: FIREFLY.radius,
    active: true,
    ttl: 9,
  };
}

/** A bat enters from an edge with a readable pattern: swoop, dart or arc. */
export function makeBat(wave, random) {
  const pattern = ['swoop', 'dart', 'arc'][Math.floor(random() * 3)];
  const speed = Math.min(BAT.maxSpeed, BAT.baseSpeed + BAT.speedPerWave * wave) * (0.9 + random() * 0.25);
  const bat = {
    kind: 'bat',
    pattern,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: BAT.radius,
    active: true,
    nearMissed: false,
    phase: random() * Math.PI * 2,
    sineAmp: BAT.sineAmplitude * (0.6 + random() * 0.8),
    sineFreq: BAT.sineFrequency * (0.8 + random() * 0.5),
    time: 0,
    baseX: 0,
    baseY: 0,
  };
  if (pattern === 'swoop') {
    bat.x = PLAY_LEFT + 60 + random() * (PLAY_RIGHT - PLAY_LEFT - 120);
    bat.y = -30;
    bat.vy = speed;
    bat.baseX = bat.x;
  } else if (pattern === 'dart') {
    const fromLeft = random() < 0.5;
    bat.x = fromLeft ? -30 : FIELD.width + 30;
    bat.y = PLAY_TOP + 50 + random() * (PLAY_BOTTOM - PLAY_TOP - 100);
    bat.vx = (fromLeft ? 1 : -1) * speed * 1.25;
    bat.baseY = bat.y;
  } else {
    const fromLeft = random() < 0.5;
    bat.x = fromLeft ? -30 : FIELD.width + 30;
    bat.y = PLAY_TOP + 30 + random() * 80;
    bat.vx = (fromLeft ? 1 : -1) * speed;
    bat.vy = speed * 0.55;
    bat.baseY = bat.y;
  }
  return bat;
}

/** Step one bat's flight pattern forward. Returns false when it left the field. */
export function stepBat(bat, dt) {
  bat.time += dt;
  if (bat.pattern === 'swoop') {
    bat.y += bat.vy * dt;
    bat.x = bat.baseX + Math.sin(bat.time * bat.sineFreq + bat.phase) * bat.sineAmp;
    return bat.y < FIELD.height + 40;
  }
  if (bat.pattern === 'dart') {
    bat.x += bat.vx * dt;
    bat.y = bat.baseY + Math.sin(bat.time * bat.sineFreq + bat.phase) * bat.sineAmp * 0.6;
    return bat.x > -50 && bat.x < FIELD.width + 50;
  }
  bat.x += bat.vx * dt;
  bat.y += bat.vy * dt;
  bat.y = Math.min(bat.y, PLAY_BOTTOM - 20);
  return bat.x > -50 && bat.x < FIELD.width + 50;
}

export function makeParticle(x, y, color, random) {
  const angle = random() * Math.PI * 2;
  const speed = 40 + random() * 160;
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    life: 0.5 + random() * 0.4,
    age: 0,
    size: 2 + random() * 3.5,
    color,
  };
}

export function burst(particles, x, y, color, count, random) {
  for (let i = 0; i < count; i += 1) particles.push(makeParticle(x, y, color, random));
}

export function makeFloatText(x, y, text, color, big = false) {
  return { x, y, text, color, age: 0, life: big ? 1.3 : 0.9, big };
}

/**
 * Lay out one wave's spores in a readable pattern: a ring, a zig-zag line,
 * a scattered cluster or a high arc, always inside the playfield.
 */
export function spawnWaveSpores(wave, random) {
  const count = WAVES.sporesBase + WAVES.sporesPerWave * wave;
  const pattern = ['ring', 'zigzag', 'cluster', 'arc'][wave % 4];
  const spores = [];
  const cx = FIELD.width / 2;
  const cy = (PLAY_TOP + PLAY_BOTTOM) / 2;
  for (let i = 0; i < count; i += 1) {
    let x;
    let y;
    if (pattern === 'ring') {
      const angle = (i / count) * Math.PI * 2;
      const rx = 300 + (wave % 3) * 40;
      const ry = 150 + (wave % 2) * 40;
      x = cx + Math.cos(angle) * rx;
      y = cy + Math.sin(angle) * ry;
    } else if (pattern === 'zigzag') {
      x = PLAY_LEFT + 90 + (i / Math.max(1, count - 1)) * (PLAY_RIGHT - PLAY_LEFT - 180);
      y = cy + (i % 2 === 0 ? -120 : 120) * (0.7 + (wave % 3) * 0.15);
    } else if (pattern === 'arc') {
      const t = i / Math.max(1, count - 1);
      x = PLAY_LEFT + 80 + t * (PLAY_RIGHT - PLAY_LEFT - 160);
      y = PLAY_BOTTOM - 90 - Math.sin(t * Math.PI) * 260;
    } else {
      const gx = cx + (random() - 0.5) * 640;
      const gy = cy + (random() - 0.5) * 320;
      x = gx;
      y = gy;
    }
    x = Math.max(PLAY_LEFT + 30, Math.min(PLAY_RIGHT - 30, x));
    y = Math.max(PLAY_TOP + 30, Math.min(PLAY_BOTTOM - 30, y));
    spores.push(makeSpore(x, y, random));
  }
  return spores;
}

/** A decorative starfield and garden silhouettes, seeded once per session. */
export function makeBackdrop(random) {
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * (HUD_HEIGHT + 420),
      size: 0.6 + random() * 1.6,
      twinkle: random() * Math.PI * 2,
    });
  }
  const plants = [];
  for (let x = 20; x < FIELD.width; x += 46 + random() * 60) {
    plants.push({
      x,
      height: 26 + random() * 34,
      lean: (random() - 0.5) * 26,
      leaves: 3 + Math.floor(random() * 3),
    });
  }
  const flowers = [];
  for (let i = 0; i < 14; i += 1) {
    flowers.push({
      x: 40 + random() * (FIELD.width - 80),
      y: FIELD.height - FLOOR_HEIGHT + 12 + random() * 26,
      petals: 5 + Math.floor(random() * 3),
      hue: ['#ff9ecf', '#b78cff', '#8ce8ff', '#ffd76a'][i % 4],
    });
  }
  return { stars, plants, flowers };
}

/** Ambient drifting motes that never interact: pure night-garden atmosphere. */
export function makeMotes(random) {
  const motes = [];
  for (let i = 0; i < 26; i += 1) {
    motes.push({
      x: random() * FIELD.width,
      y: PLAY_TOP + random() * (PLAY_BOTTOM - PLAY_TOP),
      vx: (random() - 0.5) * 14,
      vy: -4 - random() * 10,
      size: 1 + random() * 2.2,
      phase: random() * Math.PI * 2,
    });
  }
  return motes;
}
