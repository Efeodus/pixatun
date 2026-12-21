// Chords are computed from interval formulas, and fingerings are searched for whatever tuning is active.
export interface ChordType { id: string; suffix: string; degrees: string; category: string }

const t = (suffix: string, degrees: string, category: string): ChordType => ({ id: suffix || 'maj', suffix, degrees, category });

export const CHORD_TYPES: ChordType[] = [
  t('', '1 3 5', 'Majör'), t('6', '1 3 5 6', 'Majör'), t('6add9', '1 3 5 6 9', 'Majör'), t('add9', '1 3 5 9', 'Majör'),
  t('maj7', '1 3 5 7', 'Majör'), t('maj9', '1 3 5 7 9', 'Majör'), t('maj11', '1 3 5 7 9 11', 'Majör'), t('maj13', '1 3 5 7 9 11 13', 'Majör'),
  t('maj7(#11)', '1 3 5 7 #11', 'Majör'), t('maj9(#11)', '1 3 5 7 9 #11', 'Majör'), t('maj13(#11)', '1 3 5 7 9 #11 13', 'Majör'),
  t('maj7(b5)', '1 3 b5 7', 'Majör'), t('maj7(#5)', '1 3 #5 7', 'Majör'),
  t('m', '1 b3 5', 'Minör'), t('m6', '1 b3 5 6', 'Minör'), t('m6add9', '1 b3 5 6 9', 'Minör'), t('m(add9)', '1 b3 5 9', 'Minör'),
  t('m7', '1 b3 5 b7', 'Minör'), t('m9', '1 b3 5 b7 9', 'Minör'), t('m11', '1 b3 5 b7 9 11', 'Minör'), t('m13', '1 b3 5 b7 9 11 13', 'Minör'),
  t('mmaj7', '1 b3 5 7', 'Minör'), t('mmaj9', '1 b3 5 7 9', 'Minör'), t('m7b5', '1 b3 b5 b7', 'Minör'), t('m7#5', '1 b3 #5 b7', 'Minör'),
  t('7', '1 3 5 b7', '7 (Dominant)'), t('9', '1 3 5 b7 9', '7 (Dominant)'), t('11', '1 3 5 b7 9 11', '7 (Dominant)'), t('13', '1 3 5 b7 9 11 13', '7 (Dominant)'),
  t('7b5', '1 3 b5 b7', 'Altere'), t('7#5', '1 3 #5 b7', 'Altere'), t('7b9', '1 3 5 b7 b9', 'Altere'), t('7#9', '1 3 5 b7 #9', 'Altere'),
  t('7(#11)', '1 3 5 b7 #11', 'Altere'), t('7(b5,b9)', '1 3 b5 b7 b9', 'Altere'), t('7(b5,#9)', '1 3 b5 b7 #9', 'Altere'),
  t('7(#5,b9)', '1 3 #5 b7 b9', 'Altere'), t('7(#5,#9)', '1 3 #5 b7 #9', 'Altere'), t('9b5', '1 3 b5 b7 9', 'Altere'), t('9#5', '1 3 #5 b7 9', 'Altere'),
  t('11b9', '1 3 5 b7 b9 11', 'Altere'), t('13b9', '1 3 5 b7 b9 13', 'Altere'), t('13#11', '1 3 5 b7 9 #11 13', 'Altere'),
  t('sus2', '1 2 5', 'Sus / Power'), t('sus4', '1 4 5', 'Sus / Power'), t('sus2sus4', '1 2 4 5', 'Sus / Power'), t('7sus4', '1 4 5 b7', 'Sus / Power'),
  t('9sus4', '1 4 5 b7 9', 'Sus / Power'), t('13sus4', '1 4 5 b7 9 13', 'Sus / Power'), t('5', '1 5', 'Sus / Power'),
  t('dim', '1 b3 b5', 'Dim / Aug'), t('dim7', '1 b3 b5 bb7', 'Dim / Aug'), t('aug', '1 3 #5', 'Dim / Aug'), t('-5', '1 3 b5', 'Dim / Aug'),
];

const BASE: Record<string, number> = { '1': 0, '2': 2, '3': 4, '4': 5, '5': 7, '6': 9, '7': 11, '9': 14, '11': 17, '13': 21 };
export function degreeSemis(d: string): number {
  const m = /^(bb|b|#)?(\d+)$/.exec(d)!;
  return BASE[m[2]] + (m[1] === 'bb' ? -2 : m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0);
}
/** Pitch classes (0 = C) in formula order. */
export function chordPcs(root: number, type: ChordType): number[] {
  return type.degrees.split(' ').map((d) => (root + degreeSemis(d)) % 12);
}
/** Notes a fingering must contain: the natural 5th (4+ note chords) and inner extensions may be left out. */
export function requiredPcs(root: number, type: ChordType): number[] {
  const degs = type.degrees.split(' ');
  const top = degs[degs.length - 1];
  return degs.filter((d) => {
    if (d === top) return true;
    if (d === '5' && degs.length >= 4) return false;
    if ((d === '9' || d === '11') && degs.length >= 6) return false;
    return true;
  }).map((d) => (root + degreeSemis(d)) % 12);
}

export interface Voicing { frets: (number | null)[]; position: number; fingers: number; barre: boolean; complete: boolean; bassIsRoot: boolean; score: number }

export const MAX_FRET = 15;
const SPAN = 3; // frets between lowest and highest fretted note

/** strings: open-string MIDI notes in string order (low → high). */
export function findVoicings(strings: number[], root: number, type: ChordType, rootInBass = true): Voicing[] {
  const pcs = new Set(chordPcs(root, type));
  const need = requiredPcs(root, type);
  const minStrings = Math.min(pcs.size, strings.length, 3);
  const found = new Map<string, Voicing>();
  const frets: (number | null)[] = strings.map(() => null);

  const evaluate = () => {
    const played = frets.map((f, i) => (f === null ? null : strings[i] + f)).filter((m): m is number => m !== null);
    if (played.length < minStrings) return;
    const got = new Set(played.map((m) => m % 12));
    if (!need.every((p) => got.has(p))) return;
    const bassIsRoot = Math.min(...played) % 12 === root;
    if (rootInBass && !bassIsRoot) return;
    const fretted = frets.filter((f): f is number => f !== null && f > 0);
    const low = fretted.length ? Math.min(...fretted) : 0;
    if (fretted.length && Math.max(...fretted) - low > SPAN) return;
    // One finger can barre every string at the lowest fret if no open string lies inside the barre.
    const atLow = frets.map((f, i) => (f === low && low > 0 ? i : -1)).filter((i) => i >= 0);
    const barre = atLow.length > 1 && !frets.slice(atLow[0], atLow[atLow.length - 1] + 1).includes(0);
    const fingers = barre ? 1 + fretted.filter((f) => f > low).length : fretted.length;
    if (fingers > 4) return;
    const complete = got.size === pcs.size;
    const score = played.length * 10 + (complete ? 8 : 0) - low * 2 - fingers * 2 + frets.filter((f) => f === 0).length * 2 + (bassIsRoot ? 6 : 0);
    const key = frets.map((f) => (f === null ? 'x' : f)).join(',');
    if (!found.has(key)) found.set(key, { frets: [...frets], position: low, fingers, barre, complete, bassIsRoot, score });
  };

  const options = (i: number, win: number) => {
    const out: number[] = [];
    if (pcs.has(strings[i] % 12)) out.push(0);
    for (let f = Math.max(1, win); f <= win + SPAN && f <= MAX_FRET; f++) if (pcs.has((strings[i] + f) % 12)) out.push(f);
    return out;
  };

  // Played strings form one block (mutes only at the edges), which keeps shapes playable.
  for (let win = 1; win <= MAX_FRET - SPAN; win++) {
    const opts = strings.map((_, i) => options(i, win));
    for (let from = 0; from < strings.length; from++) {
      const walk = (i: number) => {
        for (const f of opts[i]) {
          frets[i] = f;
          evaluate();
          if (i + 1 < strings.length) walk(i + 1);
          frets[i] = null;
        }
      };
      walk(from);
    }
  }

  // Drop shapes that are just a fuller shape with some strings muted.
  const all = [...found.values()].sort((a, b) => b.score - a.score);
  const kept: Voicing[] = [];
  for (const v of all) {
    const covered = kept.some((k) => v.frets.every((f, i) => f === null || k.frets[i] === f));
    if (!covered) kept.push(v);
  }
  return kept.sort((a, b) => a.position - b.position || b.score - a.score);
}
