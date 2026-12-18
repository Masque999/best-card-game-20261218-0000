// Lanternfall Duels — synthesized sound, no audio files.
// A tiny WebAudio kit: paper snap for playing a card, a low bell for
// a clash, a rising chime for victory, a falling one for defeat.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, start, length, type = 'sine', gain = 0.12) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + start);
  amp.gain.setValueAtTime(gain, ac.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + length);
  osc.connect(amp).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + length + 0.02);
}

function noiseSnap(start = 0, length = 0.08, gain = 0.08) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const buffer = ac.createBuffer(1, ac.sampleRate * length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(ac.currentTime + start);
}

export const sfx = {
  draw() { noiseSnap(0, 0.05, 0.05); },
  play() { noiseSnap(0, 0.09, 0.1); tone(392, 0.02, 0.16, 'triangle', 0.08); },
  rite() { tone(660, 0, 0.22, 'sine', 0.1); tone(990, 0.07, 0.26, 'sine', 0.07); },
  clash() { tone(147, 0, 0.3, 'square', 0.07); noiseSnap(0, 0.12, 0.12); },
  heroHit() { tone(98, 0, 0.42, 'sawtooth', 0.09); tone(196, 0.03, 0.3, 'triangle', 0.08); },
  shatter() { noiseSnap(0, 0.2, 0.14); tone(1244, 0, 0.18, 'sine', 0.05); },
  turn() { tone(523, 0, 0.14, 'triangle', 0.06); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.5, 'triangle', 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.55, 'sine', 0.1)); },
};
