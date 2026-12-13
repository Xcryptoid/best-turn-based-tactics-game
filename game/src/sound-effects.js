// sound-effects.js — tiny WebAudio blips, synthesized on the spot.
// No audio files, no network: each cue is one or two oscillator notes
// shaped by a quick gain envelope. Sound starts on the first user gesture
// (browser autoplay rules) and M mutes it.

let audioContext = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMuted() {
  muted = !muted;
  return muted;
}

function ensureContext() {
  if (!audioContext) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

function tone(freqFrom, freqTo, seconds, type = 'sine', volume = 0.12, delay = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

export const sfx = {
  select() { tone(660, 880, 0.08, 'triangle', 0.06); },
  move() { tone(300, 420, 0.1, 'sine', 0.05); },
  hit() { tone(220, 70, 0.18, 'sawtooth', 0.14); tone(90, 50, 0.22, 'square', 0.08); },
  miss() { tone(900, 500, 0.14, 'sine', 0.05); },
  heal() { tone(523, 784, 0.22, 'sine', 0.08); tone(784, 1046, 0.25, 'sine', 0.06, 0.1); },
  splash() { tone(400, 90, 0.3, 'sawtooth', 0.1); },
  turn() { tone(392, 392, 0.12, 'triangle', 0.08); tone(587, 587, 0.16, 'triangle', 0.08, 0.12); },
  enemyTurn() { tone(330, 262, 0.16, 'triangle', 0.08); tone(220, 196, 0.2, 'triangle', 0.08, 0.14); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.28, 'triangle', 0.1, i * 0.14)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.94, 0.34, 'triangle', 0.1, i * 0.18)); },
};
