// Bell of Embers — synthesized sound: bell tolls, card snaps and ember crackle, no audio files.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
function noise(dur, gain = 0.08, delay = 0, freq = 900) {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const filter = c.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(c.destination);
  src.start(t0);
}
export const sfx = {
  unlock() { ac(); },
  card() { noise(0.09, 0.1, 0, 2400); },
  attack() { noise(0.16, 0.16, 0, 500); tone(150, 0.18, "triangle", 0.14, 60); },
  heavy() { noise(0.3, 0.22, 0, 320); tone(95, 0.4, "triangle", 0.2, 45); },
  block() { tone(420, 0.14, "square", 0.05, 300); noise(0.08, 0.06, 0, 1600); },
  hurt() { tone(220, 0.22, "sawtooth", 0.1, 110); },
  bell() { tone(660, 1.4, "sine", 0.16); tone(990, 1.1, "sine", 0.07); tone(1320, 0.7, "sine", 0.04); },
  coin() { tone(1180, 0.09, "square", 0.05); tone(1560, 0.16, "square", 0.05, null, 0.07); },
  heal() { tone(523, 0.3, "sine", 0.09); tone(784, 0.42, "sine", 0.09, null, 0.12); },
  death() { tone(330, 0.7, "triangle", 0.14, 70); noise(0.5, 0.1, 0.05, 400); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, "triangle", 0.11, null, i * 0.13)); },
  turn() { tone(880, 0.12, "sine", 0.06); },
};
