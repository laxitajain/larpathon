// Chiptune soundtrack + SFX, all synthesized with WebAudio (no audio files).
// The music reacts to anxiety: it gets muffled, quieter and detuned while the voice is loud.

let ctx, master, musicBus, filter, sfxBus, noiseBuf, timer;
let muted = false, musicOn = false, step = 0, nextT = 0, anx = 0, stressed = false;
const BPM = 104;
const STEP = 60 / BPM / 2; // eighth notes

// 8 bars of eighths. 0 = rest. C - Am - F - G, twice, with a turnaround.
const LEAD = [
  76, 0, 79, 0, 84, 83, 79, 0,
  76, 0, 72, 0, 74, 76, 72, 0,
  77, 0, 81, 0, 79, 77, 76, 0,
  74, 0, 79, 0, 77, 76, 74, 0,
  76, 0, 79, 0, 84, 83, 79, 0,
  81, 0, 79, 0, 76, 79, 81, 0,
  77, 76, 74, 0, 72, 74, 76, 0,
  74, 0, 71, 0, 72, 0, 0, 0,
];
const CHORDS = [[48, 55, 52, 55], [45, 52, 48, 52], [41, 48, 45, 48], [43, 50, 47, 50]];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
  filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 12000; filter.Q.value = 0.7;
  musicBus = ctx.createGain(); musicBus.gain.value = 0.55;
  musicBus.connect(filter).connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  heartbeatLoop();
}

export function startMusic() {
  if (!ctx || musicOn) return;
  musicOn = true; step = 0; nextT = ctx.currentTime + 0.1;
  timer = setInterval(schedule, 25);
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05);
}

// called every frame by the game
export function setMood(anxiety, isStressed) {
  anx = anxiety; stressed = isStressed;
  if (!ctx) return;
  const a = stressed ? anx / 100 : 0;
  filter.frequency.setTargetAtTime(12000 * Math.pow(1 - a, 2.2) + 380, ctx.currentTime, 0.25);
  musicBus.gain.setTargetAtTime(0.55 - 0.3 * a, ctx.currentTime, 0.3);
}

function schedule() {
  while (nextT < ctx.currentTime + 0.12) {
    playStep(step, nextT);
    nextT += STEP * (stressed ? 1 + (anx / 100) * 0.12 : 1); // drags a little when anxious
    step = (step + 1) % LEAD.length;
  }
}

function playStep(i, t) {
  const a = stressed ? anx / 100 : 0;
  const wobble = a * (Math.random() * 60 - 40); // cents: sour, uneasy
  const n = LEAD[i];
  if (n) note(mtof(n), t, STEP * 0.9, "square", 0.07, wobble, musicBus);
  if (i % 2 === 0) {
    const chord = CHORDS[Math.floor(i / 8) % 4];
    note(mtof(chord[(i / 2) % 4]), t, STEP * 1.8, "triangle", 0.16, wobble * 0.5, musicBus);
  }
  if (i % 2 === 1) hat(t, 0.025);
}

function note(freq, t, dur, type, vol, cents = 0, bus = sfxBus) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.detune.setValueAtTime(cents, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.05);
}

function hat(t, vol) {
  const s = ctx.createBufferSource(), g = ctx.createGain(), hp = ctx.createBiquadFilter();
  s.buffer = noiseBuf; hp.type = "highpass"; hp.frequency.value = 7000;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
  s.connect(hp).connect(g).connect(musicBus); s.start(t); s.stop(t + 0.05);
}

// heartbeat: audible on laptop speakers (higher pitch + click), only while the voice is active
function heartbeatLoop() {
  if (stressed && !muted && ctx.state === "running") { beat(0, 1); beat(0.17, 0.7); }
  setTimeout(heartbeatLoop, 60000 / (60 + anx * 0.9));
}
function beat(delay, strength) {
  const t = ctx.currentTime + delay, a = anx / 100;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.12);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime((0.25 + 0.45 * a) * strength, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  o.connect(g).connect(sfxBus); o.start(t); o.stop(t + 0.2);
}

// ---------- SFX ----------
const now = () => ctx.currentTime;
export const sfx = {
  click() { if (ctx) note(880, now(), 0.05, "square", 0.05); },
  blip() { if (ctx) note(620 + Math.random() * 60, now(), 0.03, "square", 0.025); },
  task() { if (ctx) [72, 76, 79].forEach((m, i) => note(mtof(m), now() + i * 0.06, 0.1, "square", 0.06)); },
  pass() { if (ctx) [72, 76, 79, 84].forEach((m, i) => note(mtof(m), now() + i * 0.09, 0.18, "square", 0.07)); },
  compulsion() { if (ctx) [67, 66, 65, 64].forEach((m, i) => note(mtof(m), now() + i * 0.07, 0.12, "sawtooth", 0.05)); },
  thought() { if (ctx) { note(mtof(50), now(), 0.35, "sawtooth", 0.04, -30); note(mtof(51), now(), 0.35, "sawtooth", 0.03, 20); } },
  spill() { if (ctx) [64, 60, 55].forEach((m, i) => note(mtof(m), now() + i * 0.08, 0.15, "triangle", 0.12)); },
  win() { if (ctx) [72, 76, 79, 84, 79, 84, 88].forEach((m, i) => note(mtof(m), now() + i * 0.11, 0.2, "square", 0.07)); },
};
