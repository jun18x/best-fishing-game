// Synthesised sound effects — no audio assets, everything from WebAudio.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.15, slide = 0, delay = 0 } = {}) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, { gain = 0.12, freq = 900, delay = 0 } = {}) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, { gain: 0.08, freq: 1600 }); },
  plop() { tone(420, 0.16, { slide: -260, gain: 0.16 }); noise(0.12, { gain: 0.06, freq: 700 }); },
  nibble() { tone(760, 0.07, { type: 'triangle', gain: 0.07 }); },
  bite() { tone(980, 0.1, { type: 'square', gain: 0.08 }); tone(1240, 0.14, { type: 'square', gain: 0.08, delay: 0.09 }); noise(0.2, { gain: 0.1, freq: 900 }); },
  hook() { tone(300, 0.2, { slide: 500, type: 'triangle', gain: 0.14 }); },
  splash() { noise(0.3, { gain: 0.12, freq: 800 }); },
  reelClick() { tone(1900, 0.03, { type: 'square', gain: 0.03 }); },
  strain() { tone(140, 0.12, { type: 'sawtooth', gain: 0.05, slide: 60 }); },
  snap() { noise(0.15, { gain: 0.18, freq: 2400 }); tone(1200, 0.25, { slide: -900, gain: 0.1 }); },
  caught(rarity) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.13, delay: i * 0.09 }));
    if (rarity >= 2) [1319, 1568].forEach((f, i) => tone(f, 0.3, { type: 'triangle', gain: 0.12, delay: 0.38 + i * 0.11 }));
  },
  coin() { tone(1320, 0.08, { type: 'square', gain: 0.06 }); tone(1760, 0.16, { type: 'square', gain: 0.06, delay: 0.07 }); },
  buy() { sfx.coin(); tone(880, 0.18, { type: 'triangle', gain: 0.1, delay: 0.14 }); },
  denied() { tone(220, 0.16, { type: 'square', gain: 0.07 }); },
};
