// English and Turkish interface strings.
export type Lang = 'tr' | 'en';

let current: Lang = 'tr';
export function setLang(l: Lang) { current = l; document.documentElement.lang = l; }
export const detectLang = (): Lang => (navigator.language.toLowerCase().startsWith('tr') ? 'tr' : 'en');

/** Pick the string for the active language. */
export const L = (tr: string, en: string) => (current === 'en' ? en : tr);

// Data (groups, categories, a few tuning names) is stored in Turkish; translate at display time.
const DATA_EN: Record<string, string> = {
  'Popüler': 'Popular', 'Alternatif': 'Alternative', 'Geniş Menzil': 'Extended Range', "Benim TUNING'lerim": 'My Tunings',
  'Majör': 'Major', 'Minör': 'Minor', 'Altere': 'Altered', 'Piccolo (Oktav Yukarı)': 'Piccolo (Octave Up)',
};
export const D = (s: string) => (current === 'en' ? DATA_EN[s] ?? s : s);
