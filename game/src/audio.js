// AURORA REACH — sound, synthesized, nothing loaded.
// One clear job: the few bleeps the game makes (scan ping, discovery chime,
// click), all from one oscillator, all mutable.

export function createAudio() {
  return { ctx: null, muted: false };
}

function ensure(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new AC();
  } catch {
    audio.ctx = null;
  }
  return audio.ctx;
}

function tone(audio, freq, dur, type, vol, when = 0) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playScan(audio) {
  tone(audio, 880, 0.35, 'sine', 0.12);
  tone(audio, 1320, 0.3, 'sine', 0.07, 0.06);
}

export function playDiscovery(audio) {
  tone(audio, 523, 0.25, 'triangle', 0.14);
  tone(audio, 659, 0.25, 'triangle', 0.14, 0.09);
  tone(audio, 784, 0.4, 'triangle', 0.16, 0.18);
}

export function playClick(audio) {
  tone(audio, 660, 0.08, 'square', 0.05);
}

export function playWarning(audio) {
  tone(audio, 220, 0.3, 'sawtooth', 0.06);
  tone(audio, 185, 0.3, 'sawtooth', 0.06, 0.15);
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
