// Settings and custom tunings, saved in localStorage.
import { BUILTIN_TUNINGS, type Instrument, type Tuning } from './tunings';
import { parseNote } from '../music/notes';

export interface Settings { instrument: Instrument; tuningId: Record<Instrument, string>; deviceId: string; deviceLabel: string; a4: number; refTone: boolean; chime: boolean; volume: number; lang: '' | 'tr' | 'en'; autoGain: boolean; gain: number; chromatic: boolean; target: string; theme: string }
const SKEY = 'pt.settings', CKEY = 'pt.custom';

const DEFAULTS: Settings = { instrument: 'guitar', tuningId: { guitar: 'g-std', bass: 'b-std' }, deviceId: '', deviceLabel: '', a4: 440, refTone: true, chime: true, volume: 0.5, lang: '', autoGain: true, gain: 4, chromatic: false, target: '', theme: 'pixel' };

export function loadSettings(): Settings {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SKEY) || '{}') }; } catch { return { ...DEFAULTS }; }
}
export function saveSettings(s: Settings) { localStorage.setItem(SKEY, JSON.stringify(s)); }

export function loadCustom(): Tuning[] {
  try { return (JSON.parse(localStorage.getItem(CKEY) || '[]') as Tuning[]).filter(validTuning); } catch { return []; }
}
export function saveCustom(list: Tuning[]) { localStorage.setItem(CKEY, JSON.stringify(list)); }

export function validTuning(t: any): t is Tuning {
  return t && typeof t.id === 'string' && typeof t.name === 'string' && (t.instrument === 'guitar' || t.instrument === 'bass')
    && Array.isArray(t.notes) && t.notes.length >= 2 && t.notes.length <= 9 && t.notes.every((n: string) => !Number.isNaN(parseNote(n)));
}
export function allTunings(): Tuning[] {
  return [...BUILTIN_TUNINGS, ...loadCustom().map((t) => ({ ...t, custom: true, group: 'Kendi tuning\'lerim' }))];
}
export function exportCustom(): string { return JSON.stringify(loadCustom(), null, 2); }
export function importCustom(json: string): number {
  const arr = JSON.parse(json);
  const incoming = (Array.isArray(arr) ? arr : [arr]).filter(validTuning).map((t: Tuning) => ({ ...t, id: 'c-' + Math.random().toString(36).slice(2, 9), custom: true }));
  saveCustom([...loadCustom(), ...incoming]);
  return incoming.length;
}
