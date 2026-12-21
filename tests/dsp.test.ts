// Pitch detection, notes and string matching.
import { describe, it, expect } from 'vitest';
import { analyze } from '../src/audio/detector';
import { midiToFreq, parseNote, centsBetween } from '../src/music/notes';
import { matchString } from '../src/music/matcher';

const SR = 48000;
function wave(freq: number, n: number, kind: 'sine' | 'saw' | 'rich'): Float32Array {
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if (kind === 'sine') b[i] = 0.5 * Math.sin(2 * Math.PI * freq * t);
    else if (kind === 'saw') b[i] = 0.5 * (2 * ((freq * t) % 1) - 1);
    else b[i] = 0.4 * Math.sin(2 * Math.PI * freq * t) + 0.5 * Math.sin(4 * Math.PI * freq * t) + 0.3 * Math.sin(6 * Math.PI * freq * t);
  }
  return b;
}
const opt = { minFreq: 25, maxFreq: 1400, clarity: 0.9, rmsGate: 0.01 };

describe('notes', () => {
  it('parses and converts', () => {
    expect(parseNote('E2')).toBe(40);
    expect(parseNote('Bb1')).toBe(34);
    expect(midiToFreq(69)).toBeCloseTo(440);
    expect(midiToFreq(28)).toBeCloseTo(41.2, 1);
  });
});

describe('detector', () => {
  const cases: [string, number][] = [['B0', 23], ['E1', 28], ['E2', 40], ['A2', 45], ['E4', 64]];
  for (const [name, midi] of cases) {
    for (const kind of ['sine', 'saw', 'rich'] as const) {
      it(`${name} ${kind} within 5 cents`, () => {
        const f = midiToFreq(midi);
        const r = analyze(wave(f, 8192, kind), SR, opt);
        expect(r).not.toBeNull();
        expect(Math.abs(centsBetween(r!.freq, f))).toBeLessThan(5);
      });
    }
  }
  it('gates silence', () => {
    expect(analyze(new Float32Array(8192), SR, opt)).toBeNull();
  });
});

describe('matcher', () => {
  const std = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'].map((n) => ({ midi: parseNote(n) }));
  it('picks nearest string and cents', () => {
    const m = matchString(midiToFreq(45) * Math.pow(2, 10 / 1200), std)!;
    expect(m.index).toBe(1);
    expect(m.cents).toBeCloseTo(10, 1);
  });
});
