// Chord formulas and fingering search.
import { describe, it, expect } from 'vitest';
import { CHORD_TYPES, chordPcs, findVoicings } from '../src/music/chords';
import { parseNote } from '../src/music/notes';

const tune = (s: string) => s.split(' ').map(parseNote);
const STD = tune('E2 A2 D3 G3 B3 E4');
const type = (suffix: string) => CHORD_TYPES.find((c) => c.suffix === suffix)!;
const shapes = (strings: number[], root: number, suffix: string) =>
  findVoicings(strings, root, type(suffix)).map((v) => v.frets.map((f) => (f === null ? 'x' : f)).join(' '));

describe('chords', () => {
  it('has unique chord type ids', () => {
    expect(new Set(CHORD_TYPES.map((c) => c.id)).size).toBe(CHORD_TYPES.length);
  });
  it('spells notes from the formula', () => {
    expect(chordPcs(0, type(''))).toEqual([0, 4, 7]);
    expect(chordPcs(9, type('m7'))).toEqual([9, 0, 4, 7]);
  });
  it('finds the classic open shapes in standard tuning', () => {
    expect(shapes(STD, 0, '')).toContain('x 3 2 0 1 0');
    expect(shapes(STD, 9, 'm')).toContain('x 0 2 2 1 0');
    expect(shapes(STD, 7, '')).toContain('3 2 0 0 0 3');
    expect(shapes(STD, 5, '')).toContain('1 3 3 2 1 1');
  });
  it('flags barre shapes', () => {
    const all = findVoicings(STD, 5, type(''));
    const at = (f: string) => all.find((v) => v.frets.map((x) => x ?? 'x').join(' ') === f)!;
    expect(at('1 3 3 2 1 1').barre).toBe(true);
    const c = findVoicings(STD, 0, type('')).find((v) => v.frets.map((x) => x ?? 'x').join(' ') === 'x 3 2 0 1 0')!;
    expect(c.barre).toBe(false);
  });
  it('adapts to other tunings', () => {
    expect(shapes(tune('D2 A2 D3 G3 B3 E4'), 2, '')).toContain('0 0 0 2 3 2');
    expect(shapes(tune('D2 G2 D3 G3 B3 D4'), 7, '')).toContain('x 0 0 0 0 0');
  });
  it('works on bass and on every chord type', () => {
    expect(findVoicings(tune('E1 A1 D2 G2'), 4, type('5')).length).toBeGreaterThan(0);
    const missing = CHORD_TYPES.filter((c) => !findVoicings(STD, 0, c, false).length).map((c) => c.id);
    expect(missing).toEqual([]);
  });
});
