// Tiny WebAudio engine hum, chimes and thuds. No audio files.
let ctx = null, osc = null, gain = null;
export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new AudioContext();
    osc = ctx.createOscillator(); gain = ctx.createGain();
    osc.type = 'sawtooth'; osc.frequency.value = 72; gain.gain.value = 0.015;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    osc.connect(filter).connect(gain).connect(ctx.destination); osc.start();
  } catch { ctx = null; }
}
export function engineSound(throttle, speed) {
  if (!ctx || !osc) return;
  osc.frequency.value = 58 + throttle * 70 + speed * 0.08;
  gain.gain.value = 0.008 + throttle * 0.02;
}
export function chime(ok = true) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = ok ? 880 : 180;
  g.gain.setValueAtTime(0.12, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
  o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.4);
}
