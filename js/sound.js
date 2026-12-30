// Soft sound effects, made here with Web Audio. There are no sound files
import { data } from './store.js';
const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
let ctx, out;

// One tone: from one pitch to another, and then gone
function tone(c, to, at, { from, up = from, long, loud, type = 'sine' }) {
  const o = c.createOscillator(), g = c.createGain(); o.type = type;
  o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(up, at + long * 0.8);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + long);
  o.connect(g).connect(to); o.start(at); o.stop(at + long + 0.02);
}
function water(c, to, at) {
  const long = 0.5, buffer = c.createBuffer(1, Math.ceil(c.sampleRate * long), c.sampleRate), d = buffer.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buffer;
  f.type = 'lowpass'; f.frequency.setValueAtTime(2200, at); f.frequency.exponentialRampToValueAtTime(350, at + long);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.35, at + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, at + long);
  s.connect(f).connect(g).connect(to); s.start(at);
}
export const SOUNDS = {
  move: (c, to, at) => tone(c, to, at, { from: 330, up: 210, long: 0.14, loud: 0.4 }),
  catch: (c, to, at) => { tone(c, to, at, { from: 392, long: 0.16, loud: 0.3, type: 'triangle' }); tone(c, to, at + 0.1, { from: 587, long: 0.26, loud: 0.3, type: 'triangle' }); },
  splash: (c, to, at) => { water(c, to, at); tone(c, to, at + 0.12, { from: 300, up: 620, long: 0.16, loud: 0.12 }); },
  jump: (c, to, at) => { tone(c, to, at, { from: 260, up: 640, long: 0.42, loud: 0.28 }); tone(c, to, at + 0.6, { from: 300, up: 190, long: 0.15, loud: 0.35 }); },
  win: (c, to, at) => [523, 659, 784, 1047].forEach((f, i) => tone(c, to, at + i * 0.13, { from: f, long: i === 3 ? 0.7 : 0.3, loud: 0.24, type: 'triangle' })),
};

// iOS allows sound only after a tap, and stops it when the app was away: so every tap wakes it
export function initSound() {
  if (!Context) return;
  const wake = () => {
    if (!data.sound) return;
    if (!ctx) { ctx = new Context(); out = ctx.createGain(); out.gain.value = 0.8; out.connect(ctx.destination); }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  };
  addEventListener('pointerup', wake, true); addEventListener('click', wake, true);
}
// later: seconds to wait, for a second sound after the first
export async function play(name, later = 0) {
  if (!data.sound || !ctx) return;
  if (ctx.state !== 'running') { const asked = Date.now(); try { await ctx.resume(); } catch { return; } if (Date.now() - asked > 300) return; } // a late sound is worse than none
  SOUNDS[name](ctx, out, ctx.currentTime + 0.01 + later);
}
