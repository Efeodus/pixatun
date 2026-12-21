// Note names, frequencies and cents.
export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

export interface Note { name: string; octave: number; midi: number }

export function midiToFreq(midi: number, a4 = 440): number {
  return a4 * Math.pow(2, (midi - 69) / 12);
}
export function freqToMidiFloat(freq: number, a4 = 440): number {
  return 69 + 12 * Math.log2(freq / a4);
}
export function midiToNote(midi: number): Note {
  const m = Math.round(midi);
  return { name: NOTE_NAMES[((m % 12) + 12) % 12], octave: Math.floor(m / 12) - 1, midi: m };
}
export function centsBetween(freq: number, target: number): number {
  return 1200 * Math.log2(freq / target);
}
/** "F#2" / "Eb3" -> midi. Returns NaN if invalid. */
export function parseNote(s: string): number {
  const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(s.trim());
  if (!m) return NaN;
  const base: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const semis = base[m[1].toUpperCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return (parseInt(m[3], 10) + 1) * 12 + semis;
}
export function noteLabel(midi: number): string {
  const n = midiToNote(midi);
  return `${n.name}${n.octave}`;
}
