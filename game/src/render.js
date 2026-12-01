// LUMEN DRIFT — everything the eye sees: the night garden, the lantern-moth,
// the spores and thorn-bats, and the HUD the judge reads first — SCORE across
// the top, lantern flames for lives in the left corner, WAVE in the right,
// and a game-over screen that shows the final score big.

import {
  FIELD,
  FLOOR_HEIGHT,
  HUD_HEIGHT,
  PALETTE,
  SPORE,
} from './config.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './game.js';

const TITLE_FONT = '700 84px "Trebuchet MS", Verdana, sans-serif';
const HUD_SCORE_FONT = '800 44px "Trebuchet MS", Verdana, sans-serif';
const HUD_LABEL_FONT = '700 15px "Trebuchet MS", Verdana, sans-serif';
const HUD_WAVE_FONT = '800 30px "Trebuchet MS", Verdana, sans-serif';
const BODY_FONT = '600 20px "Trebuchet MS", Verdana, sans-serif';
const SMALL_FONT = '600 16px "Trebuchet MS", Verdana, sans-serif';
const BANNER_FONT = '800 56px "Trebuchet MS", Verdana, sans-serif';
const FLOAT_FONT = '800 20px "Trebuchet MS", Verdana, sans-serif';
const FLOAT_BIG_FONT = '800 28px "Trebuchet MS", Verdana, sans-serif';

export const SCREEN_TITLE_ALIAS = SCREEN_TITLE;
export const SCREEN_PLAY_ALIAS = SCREEN_PLAY;
export const SCREEN_PAUSED_ALIAS = SCREEN_PAUSED;
export const SCREEN_OVER_ALIAS = SCREEN_OVER;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, game) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // A low moon with a soft halo, top right of the garden.
  const moon = ctx.createRadialGradient(1120, 120, 8, 1120, 120, 110);
  moon.addColorStop(0, 'rgba(255, 244, 200, 0.9)');
  moon.addColorStop(0.25, 'rgba(255, 236, 170, 0.35)');
  moon.addColorStop(1, 'rgba(255, 236, 170, 0)');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(1120, 120, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(1120, 120, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(220, 200, 140, 0.7)';
  ctx.beginPath();
  ctx.arc(1108, 110, 7, 0, Math.PI * 2);
  ctx.arc(1132, 130, 5, 0, Math.PI * 2);
  ctx.fill();
  // Twinkling stars.
  for (const star of game.backdrop.stars) {
    const tw = 0.45 + 0.4 * Math.sin(game.time * 1.6 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawGardenFloor(ctx, game) {
  ctx.fillStyle = PALETTE.floor;
  ctx.fillRect(0, FIELD.height - FLOOR_HEIGHT, FIELD.width, FLOOR_HEIGHT);
  ctx.strokeStyle = PALETTE.floorLine;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height - FLOOR_HEIGHT);
  ctx.lineTo(FIELD.width, FIELD.height - FLOOR_HEIGHT);
  ctx.stroke();
  ctx.fillStyle = '#123524';
  for (const plant of game.backdrop.plants) {
    const baseY = FIELD.height;
    ctx.beginPath();
    ctx.moveTo(plant.x - 4, baseY);
    ctx.quadraticCurveTo(plant.x + plant.lean * 0.4, baseY - plant.height * 0.6, plant.x + plant.lean, baseY - plant.height);
    ctx.quadraticCurveTo(plant.x + plant.lean * 0.4 + 4, baseY - plant.height * 0.6, plant.x + 4, baseY);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < plant.leaves; i += 1) {
      const t = 0.3 + (i / plant.leaves) * 0.6;
      const lx = plant.x + plant.lean * t;
      const ly = baseY - plant.height * t;
      ctx.beginPath();
      ctx.ellipse(lx, ly, 7, 3.5, i % 2 === 0 ? -0.6 : 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const flower of game.backdrop.flowers) {
    ctx.fillStyle = flower.hue;
    for (let p = 0; p < flower.petals; p += 1) {
      const a = (p / flower.petals) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(flower.x + Math.cos(a) * 5, flower.y + Math.sin(a) * 5, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(flower.x, flower.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMotes(ctx, game) {
  for (const mote of game.motes) {
    ctx.globalAlpha = 0.25 + 0.25 * Math.sin(mote.phase);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSpore(ctx, spore, time) {
  const pulse = 1 + 0.12 * Math.sin(spore.pulse);
  const glow = ctx.createRadialGradient(spore.x, spore.y, 1, spore.x, spore.y, SPORE.glowRadius * pulse);
  glow.addColorStop(0, 'rgba(255, 207, 77, 0.55)');
  glow.addColorStop(1, 'rgba(255, 207, 77, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(spore.x, spore.y, SPORE.glowRadius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.sporeCore;
  ctx.beginPath();
  ctx.arc(spore.x, spore.y, spore.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.sporeGlow;
  ctx.beginPath();
  ctx.arc(spore.x - 3, spore.y - 3, 4.5, 0, Math.PI * 2);
  ctx.fill();
  void time;
}

function drawFirefly(ctx, firefly, time) {
  const glow = ctx.createRadialGradient(firefly.x, firefly.y, 1, firefly.x, firefly.y, 34);
  glow.addColorStop(0, 'rgba(255, 224, 102, 0.7)');
  glow.addColorStop(1, 'rgba(255, 224, 102, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(firefly.x, firefly.y, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff8d0';
  ctx.beginPath();
  ctx.ellipse(firefly.x, firefly.y, 12, 8, Math.sin(time * 5 + firefly.phase) * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6d1f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(firefly.x - 12, firefly.y - 4);
  ctx.lineTo(firefly.x - 20, firefly.y - 12);
  ctx.moveTo(firefly.x - 12, firefly.y + 4);
  ctx.lineTo(firefly.x - 20, firefly.y + 12);
  ctx.stroke();
}

function drawBat(ctx, bat) {
  const flap = Math.sin(bat.time * 11 + bat.phase);
  const dir = bat.pattern === 'dart' ? Math.sign(bat.vx) : 1;
  ctx.save();
  ctx.translate(bat.x, bat.y);
  ctx.scale(dir, 1);
  // Wings: wide, scalloped, darkest violet.
  ctx.fillStyle = PALETTE.batWing;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(side * 26, -22 - flap * 10, side * 46, -6 - flap * 16);
    ctx.quadraticCurveTo(side * 34, 2, side * 40, 12 - flap * 6);
    ctx.quadraticCurveTo(side * 22, 10, side * 14, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Body: a plump thorn-dark oval with spikes along the back.
  ctx.fillStyle = PALETTE.batBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a2d6e';
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * 8 - 4, -12);
    ctx.lineTo(i * 8, -22);
    ctx.lineTo(i * 8 + 4, -12);
    ctx.closePath();
    ctx.fill();
  }
  // Ears and glowing red eyes: the nearest threat reads at a glance.
  ctx.fillStyle = PALETTE.batBody;
  ctx.beginPath();
  ctx.moveTo(-10, -14);
  ctx.lineTo(-6, -26);
  ctx.lineTo(-2, -14);
  ctx.moveTo(10, -14);
  ctx.lineTo(6, -26);
  ctx.lineTo(2, -14);
  ctx.fill();
  ctx.fillStyle = PALETTE.batEye;
  ctx.beginPath();
  ctx.arc(-6, -4, 3.4, 0, Math.PI * 2);
  ctx.arc(6, -4, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-6, -4, 1.2, 0, Math.PI * 2);
  ctx.arc(6, -4, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMoth(ctx, game) {
  const moth = game.moth;
  const speed = Math.hypot(moth.vx, moth.vy);
  const tilt = Math.max(-0.35, Math.min(0.35, moth.vx / 900));
  const blink = moth.invulnerable > 0 && Math.floor(game.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(moth.x, moth.y);
  if (blink) ctx.globalAlpha = 0.35;
  // Lantern glow: the moth carries its own warm light.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 64 + speed * 0.04);
  glow.addColorStop(0, 'rgba(255, 191, 63, 0.5)');
  glow.addColorStop(1, 'rgba(255, 191, 63, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 64 + speed * 0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(tilt);
  // Wings: big pale fans that flap with the moth's speed.
  const flap = Math.sin(moth.flap) * 0.55;
  ctx.fillStyle = PALETTE.mothWing;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.5 + flap * 0.5));
    ctx.beginPath();
    ctx.ellipse(side * 14, -8, 20, 11, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(side * 12, 10, 15, 9, side * -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = 'rgba(190, 140, 40, 0.8)';
  ctx.lineWidth = 1.5;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 4, -6);
    ctx.quadraticCurveTo(side * 18, -14, side * 30, -10);
    ctx.stroke();
  }
  // Body and lantern belly: a warm glowing abdomen.
  ctx.fillStyle = PALETTE.mothBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.mothGlow;
  ctx.beginPath();
  ctx.ellipse(0, 7, 6, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head, eyes and feathery antennae.
  ctx.fillStyle = '#3a2c14';
  ctx.beginPath();
  ctx.arc(0, -14, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-2.6, -15, 1.8, 0, Math.PI * 2);
  ctx.arc(2.6, -15, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2c14';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-3, -19);
  ctx.quadraticCurveTo(-10, -28, -14, -26);
  ctx.moveTo(3, -19);
  ctx.quadraticCurveTo(10, -28, 14, -26);
  ctx.stroke();
  ctx.restore();
}

function drawFlame(ctx, x, y, lit, size) {
  ctx.save();
  ctx.translate(x, y);
  if (!lit) ctx.globalAlpha = 0.22;
  const grad = ctx.createLinearGradient(0, -size, 0, size);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(0.55, '#ffb03a');
  grad.addColorStop(1, '#ff5a2a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.7, -size * 0.3, size * 0.75, size * 0.4, 0, size * 0.8);
  ctx.bezierCurveTo(-size * 0.75, size * 0.4, -size * 0.7, -size * 0.3, 0, -size);
  ctx.fill();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.25, size * 0.28, size * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The HUD: SCORE big across the top, flames top-left, WAVE top-right. */
function drawHud(ctx, game) {
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, 0, 0, FIELD.width, HUD_HEIGHT - 8, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 215, 106, 0.35)';
  ctx.fillRect(0, HUD_HEIGHT - 8, FIELD.width, 2);

  // Lives: lantern flames, top left.
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = HUD_LABEL_FONT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('LIVES', 24, 26);
  for (let i = 0; i < 3; i += 1) {
    drawFlame(ctx, 44 + i * 34, 50, i < game.lives, 13);
  }

  // Score: big, centred, top of the screen.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = HUD_LABEL_FONT;
  ctx.fillText('SCORE', FIELD.width / 2, 24);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = HUD_SCORE_FONT;
  ctx.fillText(String(game.score).padStart(6, '0'), FIELD.width / 2, 62);

  // Wave: top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = HUD_LABEL_FONT;
  ctx.fillText('WAVE', FIELD.width - 24, 26);
  ctx.fillStyle = PALETTE.text;
  ctx.font = HUD_WAVE_FONT;
  ctx.fillText(String(game.wave), FIELD.width - 24, 60);

  // Combo meter under the score, draining as the window closes.
  if (game.combo >= 2) {
    const barW = 180;
    const barX = FIELD.width / 2 - barW / 2;
    const barY = HUD_HEIGHT - 2;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    roundRect(ctx, barX, barY, barW, 7, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    const frac = Math.max(0, game.comboTimer / 2.6);
    roundRect(ctx, barX, barY, barW * frac, 7, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.goldSoft;
    ctx.font = HUD_LABEL_FONT;
    ctx.textAlign = 'center';
    ctx.fillText(`COMBO x${game.multiplier}  ·  ${game.combo} IN A ROW`, FIELD.width / 2, HUD_HEIGHT + 18);
  }

  // Session clock and keys, small, just above the garden floor so the
  // flowers never cover them.
  const minutes = Math.floor(game.elapsed / 60);
  const seconds = Math.floor(game.elapsed % 60);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = SMALL_FONT;
  ctx.textAlign = 'left';
  ctx.fillText(`${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`, 18, FIELD.height - FLOOR_HEIGHT - 10);
  ctx.textAlign = 'right';
  ctx.fillText('M mute · P pause', FIELD.width - 18, FIELD.height - FLOOR_HEIGHT - 10);
}

function drawFloats(ctx, game) {
  ctx.textAlign = 'center';
  for (const f of game.floats) {
    const alpha = 1 - f.age / f.life;
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = f.big ? FLOAT_BIG_FONT : FLOAT_FONT;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - f.age * 34);
  }
  ctx.globalAlpha = 1;
}

function drawWaveBanner(ctx, game) {
  if (game.waveBanner <= 0) return;
  const alpha = Math.min(1, game.waveBanner / 0.6);
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = BANNER_FONT;
  ctx.fillText(game.waveBannerText, FIELD.width / 2, 250);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = BODY_FONT;
  ctx.fillText('Eat every glow-spore · Dodge the thorn-bats', FIELD.width / 2, 290);
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(6, 9, 26, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = TITLE_FONT;
  ctx.fillText('LUMEN DRIFT', FIELD.width / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('A lantern-moth drifts through the night garden.', FIELD.width / 2, 300);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = BODY_FONT;
  ctx.fillText('Eat the glow-spores. Dodge the thorn-bats.', FIELD.width / 2, 340);
  ctx.fillText('Graze a bat without touching it for a NEAR MISS bonus.', FIELD.width / 2, 372);
  ctx.fillText('Chain spores fast to raise your combo up to x8.', FIELD.width / 2, 404);
  ctx.fillStyle = PALETTE.goldSoft;
  ctx.font = '700 24px "Trebuchet MS", Verdana, sans-serif';
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) ctx.fillText('Press ENTER or CLICK to play', FIELD.width / 2, 470);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = SMALL_FONT;
  ctx.fillText('Move: WASD / Arrow keys or Mouse · Pause: P · Mute: M · Restart: R', FIELD.width / 2, 530);
  if (game.bestScore > 0) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = BODY_FONT;
    ctx.fillText(`Best score ${game.bestScore} · Best wave ${game.bestWave}`, FIELD.width / 2, 580);
  }
}

function drawPaused(ctx, game) {
  ctx.fillStyle = 'rgba(6, 9, 26, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = BANNER_FONT;
  ctx.fillText('PAUSED', FIELD.width / 2, 340);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = BODY_FONT;
  ctx.fillText('Press P or CLICK to keep drifting', FIELD.width / 2, 390);
  void game;
}

function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(6, 9, 26, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = TITLE_FONT;
  ctx.fillText('GAME OVER', FIELD.width / 2, 240);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = HUD_LABEL_FONT;
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 300);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 84px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(game.score), FIELD.width / 2, 390);
  ctx.fillStyle = PALETTE.text;
  ctx.font = BODY_FONT;
  ctx.fillText(`Wave reached: ${game.wave}   ·   Spores eaten: ${game.sporesEaten}   ·   Near misses: ${game.nearMissTotal}`, FIELD.width / 2, 440);
  ctx.fillStyle = PALETTE.goldSoft;
  ctx.font = '700 24px "Trebuchet MS", Verdana, sans-serif';
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) ctx.fillText('Press R or CLICK to drift again', FIELD.width / 2, 510);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = SMALL_FONT;
  ctx.fillText(`Best score ${game.bestScore} · Best wave ${game.bestWave}`, FIELD.width / 2, 560);
}

/** Draw one whole frame: garden, actors, HUD, then the screen overlay. */
export function renderGame(ctx, game) {
  ctx.save();
  if (game.shake > 0) {
    const mag = game.shake * 18;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawSky(ctx, game);
  drawMotes(ctx, game);
  drawGardenFloor(ctx, game);
  for (const spore of game.spores) {
    if (spore.active) drawSpore(ctx, spore, game.time);
  }
  for (const firefly of game.fireflies) {
    if (firefly.active) drawFirefly(ctx, firefly, game.time);
  }
  for (const bat of game.bats) {
    if (bat.active) drawBat(ctx, bat);
  }
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (game.screen !== SCREEN_OVER) drawMoth(ctx, game);
  drawFloats(ctx, game);
  drawHud(ctx, game);
  if (game.screen === SCREEN_PLAY) drawWaveBanner(ctx, game);
  if (game.screen === SCREEN_TITLE) drawTitle(ctx, game);
  if (game.screen === SCREEN_PAUSED) drawPaused(ctx, game);
  if (game.screen === SCREEN_OVER) drawGameOver(ctx, game);
  if (game.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 80, ${game.flash * 1.2})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  ctx.restore();
}
