// LUMEN DRIFT — the game itself: state machine, loop, waves, scoring and
// collisions. One rule: eat the glow-spores, dodge the thorn-bats. Risk pays:
// near misses and fast chains multiply the score. Three lantern flames, then
// the garden goes dark and the final score is shown.

import {
  BAT,
  COMBO,
  FIELD,
  FIREFLY,
  LIVES_START,
  MOTH,
  PLAY_BOTTOM,
  PLAY_LEFT,
  PLAY_RIGHT,
  PLAY_TOP,
  SCORE,
  SPORE,
  WAVES,
} from './config.js';
import {
  burst,
  makeBackdrop,
  makeBat,
  makeFirefly,
  makeFloatText,
  makeMotes,
  makeRandom,
  spawnWaveSpores,
  stepBat,
} from './entities.js';
import { playFirefly, playGameOver, playHit, playNearMiss, playPickup, playWaveClear } from './audio.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const EVENT_OVER = 1;

export class Game {
  constructor(seed = 7) {
    this.seed = seed;
    this.random = makeRandom(seed);
    this.backdrop = makeBackdrop(this.random);
    this.motes = makeMotes(this.random);
    this.time = 0;
    this.screen = SCREEN_TITLE;
    this.bestScore = 0;
    this.bestWave = 0;
    this.reset();
  }

  reset() {
    this.score = 0;
    this.lives = LIVES_START;
    this.wave = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.spores = [];
    this.bats = [];
    this.fireflies = [];
    this.particles = [];
    this.floats = [];
    this.moth = {
      x: FIELD.width / 2,
      y: (PLAY_TOP + PLAY_BOTTOM) / 2,
      vx: 0,
      vy: 0,
      radius: MOTH.radius,
      invulnerable: 0,
      flap: 0,
      trailTimer: 0,
    };
    this.waveBanner = 0;
    this.waveBannerText = '';
    this.shake = 0;
    this.flash = 0;
    this.batTimer = 1.2;
    this.fireflyTimer = FIREFLY.spawnEverySeconds;
    this.elapsed = 0;
    this.nearMissTotal = 0;
    this.sporesEaten = 0;
    this.startWave(1);
  }

  startWave(wave) {
    this.wave = wave;
    this.spores = spawnWaveSpores(wave, this.random);
    this.waveBanner = WAVES.bannerSeconds;
    this.waveBannerText = `WAVE ${wave}`;
    this.batTimer = 1.0;
  }

  start() {
    this.reset();
    this.screen = SCREEN_PLAY;
  }

  toTitle() {
    this.screen = SCREEN_TITLE;
    this.reset();
  }

  pause() {
    if (this.screen === SCREEN_PLAY) this.screen = SCREEN_PAUSED;
  }

  resume() {
    if (this.screen === SCREEN_PAUSED) this.screen = SCREEN_PLAY;
  }

  /** Move the moth: keyboard steers, mouse pulls toward the pointer. */
  steerMoth(dt, keyVector, mouse) {
    const moth = this.moth;
    let ax = keyVector.x * MOTH.accel;
    let ay = keyVector.y * MOTH.accel;
    if (!keyVector.active && mouse.active) {
      const dx = mouse.x - moth.x;
      const dy = mouse.y - moth.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const pull = Math.min(1, dist / 140);
        ax = (dx / dist) * MOTH.accel * pull;
        ay = (dy / dist) * MOTH.accel * pull;
      }
    }
    moth.vx += ax * dt;
    moth.vy += ay * dt;
    const drag = Math.exp(-MOTH.drag * dt);
    moth.vx *= drag;
    moth.vy *= drag;
    const speed = Math.hypot(moth.vx, moth.vy);
    if (speed > MOTH.maxSpeed) {
      moth.vx = (moth.vx / speed) * MOTH.maxSpeed;
      moth.vy = (moth.vy / speed) * MOTH.maxSpeed;
    }
    moth.x = Math.max(PLAY_LEFT + moth.radius, Math.min(PLAY_RIGHT - moth.radius, moth.x + moth.vx * dt));
    moth.y = Math.max(PLAY_TOP + moth.radius, Math.min(PLAY_BOTTOM - moth.radius, moth.y + moth.vy * dt));
    moth.flap += dt * (6 + speed / 60);
    moth.trailTimer -= dt;
    if (speed > 120 && moth.trailTimer <= 0) {
      moth.trailTimer = MOTH.trailEvery;
      this.particles.push({
        x: moth.x,
        y: moth.y + 6,
        vx: -moth.vx * 0.08,
        vy: -moth.vy * 0.08 + 12,
        life: 0.45,
        age: 0,
        size: 3,
        color: '#ffbf3f',
      });
    }
    if (moth.invulnerable > 0) moth.invulnerable -= dt;
  }

  addScore(base, x, y, label) {
    const gained = base * this.multiplier;
    this.score += gained;
    this.floats.push(makeFloatText(x, y - 18, `+${gained}${label ? ` ${label}` : ''}`, '#ffe9a8', base >= 25));
    return gained;
  }

  collectSpore(spore) {
    spore.active = false;
    this.sporesEaten += 1;
    this.combo += 1;
    this.comboTimer = COMBO.windowSeconds;
    this.multiplier = Math.min(COMBO.maxMultiplier, 1 + Math.floor(this.combo / COMBO.perMultiplier));
    this.addScore(SCORE.spore, spore.x, spore.y, this.multiplier > 1 ? `x${this.multiplier}` : '');
    burst(this.particles, spore.x, spore.y, '#ffcf4d', 10, this.random);
    playPickup(this.multiplier);
  }

  collectFirefly(firefly) {
    firefly.active = false;
    this.addScore(SCORE.firefly, firefly.x, firefly.y, 'FIREFLY');
    burst(this.particles, firefly.x, firefly.y, '#ffe066', 16, this.random);
    playFirefly();
  }

  hitByBat(bat) {
    bat.active = false;
    this.lives -= 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.moth.invulnerable = MOTH.invulnerableSeconds;
    this.shake = 0.35;
    this.flash = 0.25;
    const dx = this.moth.x - bat.x;
    const dy = this.moth.y - bat.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    this.moth.vx += (dx / dist) * MOTH.knockback;
    this.moth.vy += (dy / dist) * MOTH.knockback;
    burst(this.particles, this.moth.x, this.moth.y, '#ff5a6e', 22, this.random);
    playHit();
    if (this.lives <= 0) this.gameOver();
  }

  gameOver() {
    this.screen = SCREEN_OVER;
    this.bestScore = Math.max(this.bestScore, this.score);
    this.bestWave = Math.max(this.bestWave, this.wave);
    playGameOver();
  }

  /** One fixed simulation step. `input` is { keyVector, mouse }. Returns events. */
  step(dt, input) {
    this.time += dt;
    if (this.screen !== SCREEN_PLAY) return 0;
    this.elapsed += dt;
    if (this.waveBanner > 0) this.waveBanner -= dt;
    if (this.shake > 0) this.shake -= dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.multiplier = 1;
      }
    }

    this.steerMoth(dt, input.keyVector, input.mouse);

    // Spores bob and wait to be eaten.
    for (const spore of this.spores) {
      if (!spore.active) continue;
      spore.phase += dt * SPORE.bobSpeed;
      spore.pulse += dt * 3;
      spore.y = spore.baseY + Math.sin(spore.phase) * SPORE.bobAmplitude;
      const dx = spore.x - this.moth.x;
      const dy = spore.y - this.moth.y;
      if (dx * dx + dy * dy < (spore.radius + this.moth.radius) * (spore.radius + this.moth.radius)) {
        this.collectSpore(spore);
      }
    }

    // Golden fireflies drift across and leave on their own.
    this.fireflyTimer -= dt;
    if (this.fireflyTimer <= 0) {
      this.fireflyTimer = FIREFLY.spawnEverySeconds;
      this.fireflies.push(makeFirefly(this.random));
    }
    for (const firefly of this.fireflies) {
      if (!firefly.active) continue;
      firefly.ttl -= dt;
      firefly.x += firefly.vx * dt;
      firefly.y += Math.sin(this.time * 2 + firefly.phase) * 34 * dt;
      if (firefly.ttl <= 0 || firefly.x < -40 || firefly.x > FIELD.width + 40) firefly.active = false;
      const dx = firefly.x - this.moth.x;
      const dy = firefly.y - this.moth.y;
      if (dx * dx + dy * dy < (firefly.radius + this.moth.radius) * (firefly.radius + this.moth.radius)) {
        this.collectFirefly(firefly);
      }
    }

    // Bats arrive in a steady stream that thickens with the wave.
    const batTarget = Math.min(WAVES.batsMax, WAVES.batsBase + WAVES.batsPerWave * this.wave);
    this.batTimer -= dt;
    if (this.batTimer <= 0 && this.bats.filter((b) => b.active).length < batTarget) {
      this.batTimer = Math.max(BAT.spawnIntervalMin, BAT.spawnIntervalStart - this.wave * 0.18);
      this.bats.push(makeBat(this.wave, this.random));
    }
    for (const bat of this.bats) {
      if (!bat.active) continue;
      if (!stepBat(bat, dt)) {
        bat.active = false;
        continue;
      }
      const dx = bat.x - this.moth.x;
      const dy = bat.y - this.moth.y;
      const dist = Math.hypot(dx, dy);
      const hitDist = bat.radius + this.moth.radius - 4;
      if (dist < hitDist) {
        if (this.moth.invulnerable <= 0) this.hitByBat(bat);
      } else if (!bat.nearMissed && dist < BAT.nearMissRadius + this.moth.radius) {
        // The bat slipped past inside the near-miss ring: risky flying pays.
        bat.nearMissed = true;
        this.nearMissTotal += 1;
        this.addScore(SCORE.nearMiss, bat.x, bat.y - 20, 'NEAR MISS');
        playNearMiss();
      }
    }

    // Wave cleared when every spore is eaten: bank the bonus, open the next.
    if (this.spores.length > 0 && this.spores.every((s) => !s.active)) {
      const bonus = WAVES.waveBonusPerWave * this.wave;
      this.score += bonus;
      this.floats.push(makeFloatText(FIELD.width / 2, 200, `WAVE ${this.wave} CLEAR  +${bonus}`, '#ffe9a8', true));
      playWaveClear();
      this.startWave(this.wave + 1);
    }

    // Particles, floating words and drifting motes age out.
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 60 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const f of this.floats) f.age += dt;
    this.floats = this.floats.filter((f) => f.age < f.life);
    for (const mote of this.motes) {
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt;
      mote.phase += dt;
      if (mote.y < PLAY_TOP) {
        mote.y = PLAY_BOTTOM;
        mote.x = this.random() * FIELD.width;
      }
    }
    return this.screen === SCREEN_OVER ? EVENT_OVER : 0;
  }
}

/**
 * The staged-scene autopilot: chase the nearest spore, keep a wide berth
 * around bats, and — for the game-over scene — fly carelessly into them.
 * The same seed always stages the same frame.
 */
export function autopilot(game, reckless) {
  const moth = game.moth;
  let tx = moth.x;
  let ty = moth.y;
  let nearest = Infinity;
  for (const spore of game.spores) {
    if (!spore.active) continue;
    const d = Math.hypot(spore.x - moth.x, spore.y - moth.y);
    if (d < nearest) {
      nearest = d;
      tx = spore.x;
      ty = spore.y;
    }
  }
  let ax = tx - moth.x;
  let ay = ty - moth.y;
  if (!reckless) {
    for (const bat of game.bats) {
      if (!bat.active) continue;
      const dx = moth.x - bat.x;
      const dy = moth.y - bat.y;
      const d = Math.hypot(dx, dy);
      if (d < 130 && d > 0.01) {
        const push = (130 - d) / 130;
        ax += (dx / d) * push * 500;
        ay += (dy / d) * push * 500;
      }
    }
  }
  const len = Math.hypot(ax, ay);
  if (len < 1) return { x: 0, y: 0, active: false };
  return { x: ax / len, y: ay / len, active: true };
}
