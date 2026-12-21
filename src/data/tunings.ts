// Built-in guitar and bass tunings.
export type Instrument = 'guitar' | 'bass';
export interface Tuning { id: string; name: string; instrument: Instrument; group: string; notes: string[]; custom?: boolean }

const g = (id: string, name: string, group: string, notes: string): Tuning => ({ id, name, instrument: 'guitar', group, notes: notes.split(' ') });
const b = (id: string, name: string, group: string, notes: string): Tuning => ({ id, name, instrument: 'bass', group, notes: notes.split(' ') });

export const BUILTIN_TUNINGS: Tuning[] = [
  // ---- Guitar: popular / classic
  g('g-std', 'Standard', 'Popüler', 'E2 A2 D3 G3 B3 E4'),
  g('g-eb', 'Half Step Down (Eb)', 'Popüler', 'D#2 G#2 C#3 F#3 A#3 D#4'),
  g('g-d', 'Whole Step Down (D)', 'Popüler', 'D2 G2 C3 F3 A3 D4'),
  g('g-dropd', 'Drop D', 'Popüler', 'D2 A2 D3 G3 B3 E4'),
  g('g-dropdb', 'Double Drop D', 'Popüler', 'D2 A2 D3 G3 B3 D4'),
  g('g-dropcs', 'Drop C#', 'Popüler', 'C#2 G#2 C#3 F#3 A#3 D#4'),
  g('g-dropc', 'Drop C', 'Popüler', 'C2 G2 C3 F3 A3 D4'),
  g('g-dropb', 'Drop B', 'Popüler', 'B1 F#2 B2 E3 G#3 C#4'),
  g('g-dropa', 'Drop A', 'Popüler', 'A1 E2 A2 D3 F#3 B3'),
  g('g-c', 'C Standard', 'Popüler', 'C2 F2 A#2 D#3 G3 C4'),
  g('g-bstd', 'B Standard (Baritone)', 'Popüler', 'B1 E2 A2 D3 F#3 B3'),
  // ---- Guitar: open
  g('g-opend', 'Open D', 'Open', 'D2 A2 D3 F#3 A3 D4'),
  g('g-opene', 'Open E', 'Open', 'E2 B2 E3 G#3 B3 E4'),
  g('g-openg', 'Open G', 'Open', 'D2 G2 D3 G3 B3 D4'),
  g('g-opena', 'Open A', 'Open', 'E2 A2 E3 A3 C#4 E4'),
  g('g-openc', 'Open C', 'Open', 'C2 G2 C3 G3 C4 E4'),
  g('g-opendm', 'Open D Minor', 'Open', 'D2 A2 D3 F3 A3 D4'),
  g('g-openem', 'Open E Minor', 'Open', 'E2 B2 E3 G3 B3 E4'),
  // ---- Guitar: alternative
  g('g-dadgad', 'DADGAD', 'Alternatif', 'D2 A2 D3 G3 A3 D4'),
  g('g-nst', 'New Standard (NST)', 'Alternatif', 'C2 G2 D3 A3 E4 G4'),
  g('g-fourths', 'All Fourths', 'Alternatif', 'E2 A2 D3 G3 C4 F4'),
  g('g-majthirds', 'Major Thirds', 'Alternatif', 'E2 G#2 C3 E3 G#3 C4'),
  g('g-nash', 'Nashville (High Strung)', 'Alternatif', 'E3 A3 D4 G4 B3 E4'),
  g('g-cgcfad', 'CGCFAD (Celtic/Modal)', 'Alternatif', 'C2 G2 C3 F3 A3 D4'),
  g('g-7', '7-String Standard', 'Geniş Menzil', 'B1 E2 A2 D3 G3 B3 E4'),
  g('g-7a', '7-String Drop A', 'Geniş Menzil', 'A1 E2 A2 D3 G3 B3 E4'),
  g('g-8', '8-String Standard', 'Geniş Menzil', 'F#1 B1 E2 A2 D3 G3 B3 E4'),
  // ---- Bass
  b('b-std', 'Standard', 'Popüler', 'E1 A1 D2 G2'),
  b('b-eb', 'Half Step Down (Eb)', 'Popüler', 'D#1 G#1 C#2 F#2'),
  b('b-d', 'D Standard', 'Popüler', 'D1 G1 C2 F2'),
  b('b-dropd', 'Drop D', 'Popüler', 'D1 A1 D2 G2'),
  b('b-dropc', 'Drop C', 'Popüler', 'C1 G1 C2 F2'),
  b('b-c', 'C Standard', 'Popüler', 'C1 F1 A#1 D#2'),
  b('b-5', '5-String Standard', 'Popüler', 'B0 E1 A1 D2 G2'),
  b('b-5hc', '5-String High C', 'Popüler', 'E1 A1 D2 G2 C3'),
  b('b-6', '6-String Standard', 'Popüler', 'B0 E1 A1 D2 G2 C3'),
  b('b-5dropa', '5-String Drop A', 'Alternatif', 'A0 E1 A1 D2 G2'),
  b('b-dadg', 'DADG', 'Alternatif', 'D1 A1 D2 G2'),
  b('b-openg', 'Open G', 'Alternatif', 'D1 G1 D2 G2'),
  b('b-piccolo', 'Piccolo (Oktav Yukarı)', 'Alternatif', 'E2 A2 D3 G3'),
  b('b-tenor', 'Tenor (A Standard)', 'Alternatif', 'A1 D2 G2 C3'),
];
