// Tiny WebAudio synth for The Twin Cabinets: no audio files, every sound is
// a few oscillators. Created lazily on the first user gesture.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, when = 0, slide = 0) {
  if (muted) return;
  const a = ac();
  if (!a) return;
  const t = a.currentTime + when;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const sfx = {
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  click() { tone(660, 0.07, 'triangle', 0.05); },
  found(streak = 1) {
    const base = 523 * Math.pow(1.059, Math.min(streak, 8));
    tone(base, 0.16, 'sine', 0.09);
    tone(base * 1.5, 0.22, 'sine', 0.07, 0.07);
    tone(base * 2, 0.3, 'triangle', 0.05, 0.14);
  },
  wrong() { tone(160, 0.22, 'sawtooth', 0.045, 0, -70); },
  hint() { tone(880, 0.12, 'sine', 0.06); tone(1174, 0.18, 'sine', 0.05, 0.1); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.08, i * 0.13)); },
  tick() { tone(990, 0.05, 'square', 0.025); },
};
