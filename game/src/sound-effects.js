// Synthesised WebAudio sounds — no audio files, nothing loaded.
let audioContext = null;

function ensureContext() {
  if (!audioContext) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (Ctor) audioContext = new Ctor();
  }
  if (audioContext && audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

function tone(freq, start, length, type, gainValue) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
  gain.gain.setValueAtTime(gainValue, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + length + 0.02);
}

export const sounds = {
  select() { tone(660, 0, 0.09, "triangle", 0.06); },
  deselect() { tone(440, 0, 0.09, "triangle", 0.05); },
  deal() { tone(300, 0, 0.07, "sine", 0.05); tone(420, 0.06, 0.07, "sine", 0.05); },
  playCombo(big) {
    tone(523, 0, 0.16, "triangle", 0.09);
    tone(659, 0.09, 0.16, "triangle", 0.09);
    if (big) { tone(784, 0.18, 0.24, "triangle", 0.11); tone(1046, 0.3, 0.34, "sine", 0.1); }
  },
  hit() { tone(140, 0, 0.22, "sawtooth", 0.08); tone(90, 0.03, 0.26, "square", 0.05); },
  mend() { tone(587, 0, 0.2, "sine", 0.07); tone(880, 0.12, 0.26, "sine", 0.07); },
  victory() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.14, 0.4, "triangle", 0.1)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.2, 0.42, "sine", 0.09)); },
};
