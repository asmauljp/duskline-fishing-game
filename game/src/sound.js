// All sound is synthesised with WebAudio: no audio files, nothing loaded.
// The context only starts after the player's first press, and every call is
// guarded so a browser without audio simply plays the game silently.

let ctx = null;
let master = null;
let muted = false;
let ambienceStarted = false;

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}
export function isMuted() { return muted; }

function ensure() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return true;
  } catch {
    return false;
  }
}

function tone(freqFrom, freqTo, seconds, type, gain, delay = 0) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t0 + seconds);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noise(seconds, filterFrom, filterTo, gain, delay = 0) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 22222;
  for (let i = 0; i < len; i++) {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    data[i] = seed / 0x40000000 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFrom, t0);
  filter.frequency.exponentialRampToValueAtTime(Math.max(60, filterTo), t0 + seconds);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + seconds * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// A soft loop of filtered noise for lake air, started once on first input.
export function startAmbience() {
  if (ambienceStarted || !ensure()) return;
  ambienceStarted = true;
  try {
    const len = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 987654;
    let last = 0;
    for (let i = 0; i < len; i++) {
      seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
      const white = seed / 0x40000000 - 1;
      last = last * 0.96 + white * 0.04;
      data[i] = last * 2.4;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const g = ctx.createGain();
    g.gain.value = 0.16;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.09;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain).connect(g.gain);
    src.connect(filter).connect(g).connect(master);
    src.start();
    lfo.start();
  } catch {
    // silence is fine
  }
}

export const sfx = {
  cast() { noise(0.45, 500, 2400, 0.25); },
  plop() { tone(420, 110, 0.22, 'sine', 0.35); noise(0.16, 900, 300, 0.12); },
  nibble() { tone(880, 660, 0.09, 'sine', 0.16); },
  bite() { tone(1320, 1760, 0.14, 'triangle', 0.3); tone(1760, 1760, 0.1, 'triangle', 0.22, 0.09); },
  hook() { tone(300, 720, 0.16, 'triangle', 0.32); noise(0.2, 1600, 500, 0.16); },
  reelTick() { tone(1900, 1500, 0.03, 'square', 0.045); },
  splash() { noise(0.5, 1400, 350, 0.3); },
  snap() { tone(900, 140, 0.3, 'sawtooth', 0.22); noise(0.12, 3000, 800, 0.2); },
  caught() { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.34, 'triangle', 0.26, i * 0.09)); },
  trash() { tone(392, 330, 0.2, 'triangle', 0.2); tone(330, 262, 0.28, 'triangle', 0.2, 0.14); },
  buy() { tone(988, 988, 0.12, 'sine', 0.25); tone(1319, 1319, 0.22, 'sine', 0.25, 0.09); },
  denied() { tone(220, 185, 0.22, 'square', 0.12); },
  dayEnd() { [392, 523, 659, 784].forEach((f, i) => tone(f, f, 0.6, 'sine', 0.2, i * 0.16)); },
};
