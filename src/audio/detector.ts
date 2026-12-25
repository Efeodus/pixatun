// Pitch detection (McLeod method via pitchy) and reading smoothing.
import { PitchDetector } from 'pitchy';

export interface DetectorOptions { minFreq: number; maxFreq: number; clarity: number; rmsGate: number }
export interface PitchResult { freq: number; clarity: number; rms: number }

export function rms(buf: Float32Array): number {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / buf.length);
}

// Building a detector sets up an FFT, so keep one per buffer size instead of making one per frame.
const detectors = new Map<number, PitchDetector<Float32Array>>();
function detectorFor(size: number) {
  let d = detectors.get(size);
  if (!d) detectors.set(size, (d = PitchDetector.forFloat32Array(size)));
  return d;
}

/** Pure analysis of one buffer; returns null when silent / unclear / out of range. */
export function analyze(buf: Float32Array, sampleRate: number, opt: DetectorOptions): PitchResult | null {
  const level = rms(buf);
  if (level < opt.rmsGate) return null;
  const [freq, clarity] = detectorFor(buf.length).findPitch(buf, sampleRate);
  if (clarity < opt.clarity || freq < opt.minFreq || freq > opt.maxFreq) return null;
  return { freq, clarity, rms: level };
}

/** Median over the last N valid readings to steady the needle. */
export class Smoother {
  private hist: number[] = [];
  constructor(private n = 5) {}
  push(f: number): number {
    this.hist.push(f);
    if (this.hist.length > this.n) this.hist.shift();
    const s = [...this.hist].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
  }
  reset() { this.hist = []; }
}
