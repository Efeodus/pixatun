// Matches a detected pitch to a string of the active tuning.
import { centsBetween, midiToFreq } from './notes';

export interface TuningString { midi: number; cents?: number }
export interface Match { index: number; targetFreq: number; cents: number }

export function stringFreq(s: TuningString, a4 = 440): number {
  return midiToFreq(s.midi + (s.cents ?? 0) / 100, a4);
}

/** Find the string closest (in cents) to freq. If `locked` is given, only that string is used. */
export function matchString(freq: number, strings: TuningString[], a4 = 440, locked: number | null = null): Match | null {
  if (!strings.length || !(freq > 0)) return null;
  let best: Match | null = null;
  strings.forEach((s, index) => {
    if (locked !== null && index !== locked) return;
    const targetFreq = stringFreq(s, a4);
    const cents = centsBetween(freq, targetFreq);
    if (!best || Math.abs(cents) < Math.abs(best.cents)) best = { index, targetFreq, cents };
  });
  return best;
}
