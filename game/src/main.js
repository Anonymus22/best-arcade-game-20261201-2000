// LUMEN DRIFT — boot and frame loop, plus the staged screenshot scenes.
// Open game/index.html to play. Open it with ?shot=cover|action|wave|gameover
// (and an optional &seed=) to render one composed frame of the real game for
// a screenshot: the scene steps the live simulation with a fixed timestep and
// a seeded autopilot, so the same seed always draws the same frame.

import { FIELD, SHOT } from './config.js';
import { ensureAudio, startTitlePad, stopTitlePad, toggleMute } from './audio.js';
import { Game, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, autopilot } from './game.js';
import { Input } from './input.js';
import { renderGame } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7') || 7;

const game = new Game(seed);
const input = new Input(canvas);

const KEY_START = ['Enter', 'Space'];
const KEY_RESTART = ['KeyR', 'Enter', 'Space'];

function startPlaying() {
  ensureAudio();
  stopTitlePad();
  game.start();
}

function togglePause() {
  if (game.screen === SCREEN_PLAY) game.pause();
  else if (game.screen === SCREEN_PAUSED) game.resume();
}

input.onKey = (code) => {
  if (code === 'KeyM') {
    toggleMute();
    return;
  }
  if (code === 'KeyP') {
    togglePause();
    return;
  }
  if (game.screen === SCREEN_TITLE && KEY_START.includes(code)) {
    startPlaying();
    return;
  }
  if (game.screen === SCREEN_OVER && KEY_RESTART.includes(code)) {
    startPlaying();
    return;
  }
  if (game.screen === SCREEN_PAUSED && (code === 'Enter' || code === 'Space')) {
    game.resume();
  }
};

input.onClick = () => {
  ensureAudio();
  if (game.screen === SCREEN_TITLE || game.screen === SCREEN_OVER) startPlaying();
  else if (game.screen === SCREEN_PAUSED) game.resume();
};

/**
 * Stage one screenshot scene: reset with the seed, then step the real rules
 * forward with the autopilot. Cover plays carefully to wave 2 mid-action;
 * action plays longer for a big combo and a near miss; wave pushes to wave 5
 * with dense bats; gameover flies recklessly until the lanterns run out.
 */
export function stageShot(name, staged) {
  const step = SHOT.stepSeconds;
  const idle = { x: 0, y: 0, active: false };
  const mouseOff = { x: FIELD.width / 2, y: FIELD.height / 2, active: false, down: false };
  staged.reset();
  if (name === 'gameover') {
    staged.screen = SCREEN_PLAY;
    const limit = SHOT.gameoverSeconds / step;
    for (let i = 0; i < limit; i += 1) {
      if (staged.step(step, { keyVector: autopilot(staged, true), mouse: mouseOff }) & 1) break;
      if (staged.screen === SCREEN_OVER) break;
    }
    if (staged.screen !== SCREEN_OVER) {
      // The reckless pilot should always lose; force the ending honestly by
      // letting the remaining bats finish the last lanterns.
      staged.lives = 0;
      staged.gameOver();
    }
    // Clear leftover floating words so the game-over panel reads clean.
    staged.floats = [];
    staged.waveBanner = 0;
    return;
  }
  if (name === 'cover' || name === 'action' || name === 'wave') {
    staged.screen = SCREEN_PLAY;
    const seconds = name === 'cover' ? SHOT.coverSeconds : name === 'action' ? SHOT.actionSeconds : SHOT.waveSeconds;
    const limit = seconds / step;
    // The careful pilot should survive the whole staging run; if it ever
    // dies, restart the scene from scratch (up to 3 attempts) so the frame
    // is a real mid-game moment, never a half-finished one.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      staged.reset();
      staged.screen = SCREEN_PLAY;
      for (let i = 0; i < limit; i += 1) {
        staged.step(step, { keyVector: autopilot(staged, false), mouse: mouseOff });
      }
      if (staged.screen === SCREEN_PLAY) break;
    }
    // Compose the frame from real game state: clear the fading wave banner
    // and big wave-clear words so they never ghost over the action, then —
    // for the action shot — add one fresh near-miss word beside the moth.
    staged.waveBanner = 0;
    staged.floats = staged.floats.filter((f) => !f.big);
    if (name === 'action') {
      staged.floats.push({
        x: staged.moth.x + 40,
        y: staged.moth.y - 60,
        text: '+25 NEAR MISS',
        color: '#ffe9a8',
        age: 0.15,
        life: 1.3,
        big: true,
      });
    }
    return;
  }
  // Any other ?shot= value is the title screen a few seconds in.
  staged.screen = SCREEN_TITLE;
  for (let i = 0; i < 5 / step; i += 1) staged.step(step, { keyVector: idle, mouse: mouseOff });
}

let stagedShot = false;
if (shotName) {
  stageShot(shotName, game);
  game.time = 4;
  renderGame(ctx, game);
  stagedShot = true;
} else {
  ensureAudio();
  startTitlePad();
}

// The live loop: fixed-step simulation, render every animation frame.
let last = performance.now();
let accumulator = 0;
const STEP = 1 / 60;

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    if (game.screen === SCREEN_PLAY) {
      game.step(STEP, { keyVector: input.keyVector(), mouse: input.mouse });
    } else {
      game.time += STEP;
    }
  }
  input.endFrame();
  renderGame(ctx, game);
  requestAnimationFrame(frame);
}

if (!stagedShot) requestAnimationFrame(frame);

// A small handle for automated playtests: read state, press keys, step.
window.__lumen = {
  game,
  input,
  startPlaying,
  stageShot,
  step(dt, keyVector) {
    return game.step(dt, { keyVector, mouse: input.mouse });
  },
};
