// Reference tones and the in-tune chime.
/** Soft piano-like reference tone: decaying partials, lows lean on harmonics instead of boomy fundamentals. */
export function playTone(ctx: AudioContext, freq: number, vol = 0.5, seconds = 2.6) {
  const t = ctx.currentTime;
  const out = ctx.createGain(); out.gain.value = 0.6 * vol;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 120; hp.Q.value = 0.7;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3800; lp.Q.value = 0.4;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
  out.connect(hp).connect(lp).connect(comp).connect(ctx.destination);
  const low = Math.min(1, Math.max(0.12, freq / 330)), low2 = Math.min(1, Math.max(0.3, freq / 200)); // tame the fundamental on low notes
  const B = 0.00012; // tiny string stiffness, gives a piano-ish shimmer
  for (let n = 1; n <= 7; n++) {
    const f = n * freq * Math.sqrt(1 + B * n * n);
    if (f > 7000) break;
    const amp = (n === 1 ? 1 * low : n === 2 ? 0.75 * low2 : 0.6 / (n - 1)) * 0.5;
    const tau = (seconds / 3.2) / (1 + 0.55 * (n - 1)); // higher partials die faster
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(amp, t + 0.008);
    g.gain.setTargetAtTime(0.0001, t + 0.008, tau);
    o.connect(g).connect(out); o.start(t); o.stop(t + seconds + 0.1);
  }
}

/** Soft two-note "ding" (fifth up), played when a string is in tune. Returns its length in seconds. */
export function playChime(ctx: AudioContext, vol = 0.5): number {
  const t = ctx.currentTime, master = ctx.createGain();
  master.gain.value = vol; master.connect(ctx.destination);
  [[784, 0, 0.5], [1174.7, 0.12, 0.7]].forEach(([f, delay, len]) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t + delay);
    g.gain.exponentialRampToValueAtTime(0.18, t + delay + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + delay + len);
    o.connect(g).connect(master); o.start(t + delay); o.stop(t + delay + len + 0.05);
  });
  return 0.9;
}
