// LUMEN DRIFT — synthesized sound. No audio files: every blip, chime and
// whoosh is an oscillator or filtered noise built live with WebAudio.
// The context is created on the first user gesture, so browsers never block it.

let ctx = null;
let master = null;
let muted = false;
let padNodes = null;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

/** Create (or reuse) the audio context. Call from a user gesture. */
export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone({ type = 'sine', from = 440, to = null, seconds = 0.12, volume = 0.25, when = 0 }) {
  if (!ctx || !master || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst({ seconds = 0.25, volume = 0.2, from = 1200, to = 300, when = 0 }) {
  if (!ctx || !master || muted) return;
  const t0 = ctx.currentTime + when;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(from, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + seconds);
  filter.Q.value = 1.2;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start(t0);
}

/** A pickup blip that climbs in pitch as the combo multiplier grows. */
export function playPickup(multiplier) {
  ensureAudio();
  const base = 520 + Math.min(8, multiplier) * 55;
  tone({ type: 'sine', from: base, to: base * 1.6, seconds: 0.14, volume: 0.28 });
  tone({ type: 'triangle', from: base * 2, to: base * 2.4, seconds: 0.09, volume: 0.1, when: 0.02 });
}

/** The risky whoosh of a bat passing close without touching you. */
export function playNearMiss() {
  ensureAudio();
  noiseBurst({ seconds: 0.22, volume: 0.22, from: 2600, to: 500 });
  tone({ type: 'sine', from: 880, to: 1320, seconds: 0.12, volume: 0.12 });
}

/** A heavy thud when a bat clips the moth's lantern. */
export function playHit() {
  ensureAudio();
  tone({ type: 'sawtooth', from: 160, to: 55, seconds: 0.3, volume: 0.32 });
  noiseBurst({ seconds: 0.28, volume: 0.3, from: 900, to: 120 });
}

/** The bright arpeggio when a wave is cleared. */
export function playWaveClear() {
  ensureAudio();
  [523, 659, 784, 1047].forEach((freq, i) => {
    tone({ type: 'triangle', from: freq, seconds: 0.22, volume: 0.2, when: i * 0.07 });
  });
}

/** A soft descending phrase for game over. */
export function playGameOver() {
  ensureAudio();
  [392, 330, 262, 196].forEach((freq, i) => {
    tone({ type: 'sine', from: freq, seconds: 0.34, volume: 0.22, when: i * 0.16 });
  });
}

/** The golden firefly's sparkle. */
export function playFirefly() {
  ensureAudio();
  [1319, 1568, 2093].forEach((freq, i) => {
    tone({ type: 'sine', from: freq, seconds: 0.12, volume: 0.14, when: i * 0.05 });
  });
}

/** A quiet two-note pad that hums under the title screen. */
export function startTitlePad() {
  if (!ctx || padNodes || muted) return;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  gain.connect(master);
  const oscs = [220, 277.18].map((freq) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.connect(gain);
    osc.start();
    return osc;
  });
  padNodes = { gain, oscs };
}

export function stopTitlePad() {
  if (!padNodes) return;
  const { gain, oscs } = padNodes;
  padNodes = null;
  try {
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
    oscs.forEach((osc) => osc.stop(ctx.currentTime + 0.5));
  } catch {
    // The context may already be closed; silence is fine either way.
  }
}
