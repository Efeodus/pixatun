// Chord finder screen.
import { CHORD_TYPES, chordPcs, findVoicings, type ChordType, type Voicing } from '../music/chords';
import { NOTE_NAMES, parseNote } from '../music/notes';
import type { Tuning } from '../data/tunings';
import { L, D } from '../i18n';

export interface ChordDeps {
  tunings: () => Tuning[];
  currentTuning: () => Tuning;
  /** Play the given MIDI notes as a strum. */
  strum: (midis: number[]) => void;
}

const ROOT_NAMES = ['C', 'C#/Db', 'D', 'D#/Eb', 'E', 'F', 'F#/Gb', 'G', 'G#/Ab', 'A', 'A#/Bb', 'B'];
const CATEGORIES = [...new Set(CHORD_TYPES.map((c) => c.category))];
const POSITIONS = [
  { id: 'all', label: () => L('Hepsi', 'All'), test: (_: Voicing) => true },
  { id: 'open', label: () => L('Açık', 'Open'), test: (v: Voicing) => v.frets.includes(0) && v.position <= 3 },
  { id: 'low', label: () => '1-4', test: (v: Voicing) => v.position <= 4 },
  { id: 'mid', label: () => '5-8', test: (v: Voicing) => v.position >= 5 && v.position <= 8 },
  { id: 'high', label: () => '9+', test: (v: Voicing) => v.position >= 9 },
];
const BARRE = [
  { id: 'all', label: () => L('Barre: hepsi', 'Barre: all'), test: (_: Voicing) => true },
  { id: 'only', label: () => L('Sadece barre', 'Barre only'), test: (v: Voicing) => v.barre },
  { id: 'none', label: () => L('Barresiz', 'No barre'), test: (v: Voicing) => !v.barre },
];
const SHOWN = 24;

export function initChords(host: HTMLElement, deps: ChordDeps) {
  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.id = 'sheet-chords';
  const opts = (list: [string | number, string][]) => list.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  const select = (id: string, label: string, list: [string | number, string][]) => `<label>${label}<div class="px"><select id="${id}">${opts(list)}</select></div></label>`;
  sheet.innerHTML = `
    <div class="bar"><h2>${L('Akorlar', 'Chords')}</h2><div class="px grow"><select id="ch-tuning"></select></div><button id="ch-close">${L('Kapat', 'Close')}</button></div>
    <div class="ch-body">
      <section class="ch-side">
        <h3>1 · ${L('Akor seç', 'Pick a chord')}</h3>
        <div class="ch-roots" id="ch-roots"></div>
        <div class="px"><input id="ch-search" placeholder="${L('Ara: Am7, F#sus4...', 'Search: Am7, F#sus4...')}" autocomplete="off" spellcheck="false"></div>
        <div class="ch-grid">
          ${select('ch-cat', L('Kategori', 'Category'), [['', L('Hepsi', 'All')], ...CATEGORIES.map((c) => [c, D(c)] as [string, string])])}
          ${select('ch-has', L('İçerdiği nota', 'Contains'), [[-1, L('Hepsi', 'Any')], ...ROOT_NAMES.map((n, i) => [i, n] as [number, string])])}
          ${select('ch-count', L('Nota sayısı', 'Notes'), [[0, L('Hepsi', 'All')], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6+']])}
        </div>
        <div class="ch-list" id="ch-list"></div>
      </section>
      <section id="ch-detail">
        <div class="ch-title"><b id="ch-name"></b><span id="ch-info"></span></div>
        <h3>2 · ${L('Şekli filtrele', 'Filter shapes')}</h3>
        <div class="seg px" id="ch-pos"></div>
        <div class="seg px" id="ch-barre"></div>
        <button id="ch-bass"></button>
        <h3>3 · ${L('Şekiller (dinlemek için tıkla)', 'Shapes (click to listen)')}</h3>
        <div class="ch-shapes" id="ch-shapes"></div>
      </section>
    </div>`;
  host.appendChild(sheet);

  const $ = <T extends HTMLElement>(s: string) => sheet.querySelector(s) as T;
  let tuning = deps.currentTuning();
  let selected: { root: number; type: ChordType } = { root: 0, type: CHORD_TYPES[0] };
  let pos = 'all', barre = 'all', rootInBass = true, rootSel = 0; // rootSel -1 = all roots

  const name = (root: number, type: ChordType) => NOTE_NAMES[root] + type.suffix;
  const val = (id: string) => $<HTMLSelectElement>(id).value;

  /** "am7", "Bbsus4", "c#" -> root + suffix prefix */
  function parseSearch(q: string): { root: number; rest: string } | null {
    const m = /^([a-g])([#b]?)(.*)$/i.exec(q.replace(/\s/g, ''));
    if (!m) return null;
    const midi = parseNote(m[1] + m[2] + '4');
    return { root: ((midi % 12) + 12) % 12, rest: m[3].toLowerCase() };
  }

  function matches(): { root: number; type: ChordType }[] {
    const q = $<HTMLInputElement>('#ch-search').value.trim();
    const search = q ? parseSearch(q) : null;
    if (q && !search) return [];
    const root = search ? search.root : rootSel;
    const cat = val('#ch-cat'), has = Number(val('#ch-has')), count = Number(val('#ch-count'));
    const roots = root >= 0 ? [root] : ROOT_NAMES.map((_, i) => i);
    const out: { root: number; type: ChordType }[] = [];
    for (const r of roots) for (const type of CHORD_TYPES) {
      const pcs = chordPcs(r, type);
      if (cat && type.category !== cat) continue;
      if (has >= 0 && !pcs.includes(has)) continue;
      if (count && (count === 6 ? pcs.length < 6 : pcs.length !== count)) continue;
      if (search && !type.suffix.toLowerCase().startsWith(search.rest)) continue;
      out.push({ root: r, type });
    }
    // exact suffix first when searching ("Am" before "Am7")
    if (search) out.sort((a, b) => Number(b.type.suffix.toLowerCase() === search.rest) - Number(a.type.suffix.toLowerCase() === search.rest));
    return out;
  }

  function diagram(v: Voicing): string {
    const n = v.frets.length, dx = 16, dy = 18, left = 20, top = 18, rows = 4;
    const fretted = v.frets.filter((f): f is number => f !== null && f > 0);
    const max = fretted.length ? Math.max(...fretted) : 0;
    const base = max <= rows ? 1 : v.position;
    const w = left + dx * (n - 1) + 12, h = top + dy * rows + 16;
    let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges">`;
    for (let i = 0; i < n; i++) s += `<rect class="ln" x="${left + i * dx}" y="${top}" width="2" height="${dy * rows}"/>`;
    for (let r = 0; r <= rows; r++) s += `<rect class="ln" x="${left}" y="${top + r * dy - (r === 0 && base === 1 ? 2 : 0)}" width="${dx * (n - 1) + 2}" height="${r === 0 && base === 1 ? 4 : 2}"/>`;
    if (base > 1) s += `<text class="tx" x="2" y="${top + 13}">${base}</text>`;
    v.frets.forEach((f, i) => {
      const x = left + i * dx + 1;
      const pc = f === null ? -1 : (parseNote(tuning.notes[i]) + f) % 12;
      const root = pc === selected.root ? ' root' : '';
      if (f === null) s += `<text class="tx" x="${x}" y="12" text-anchor="middle">x</text>`;
      else if (f === 0) s += `<rect class="open${root}" x="${x - 4}" y="4" width="8" height="8"/>`;
      else s += `<rect class="dot${root}" x="${x - 6}" y="${top + (f - base) * dy + 3}" width="12" height="12"/>`;
      if (pc >= 0) s += `<text class="tx small" x="${x}" y="${h - 3}" text-anchor="middle">${NOTE_NAMES[pc]}</text>`;
    });
    return s + '</svg>';
  }

  function renderDetail() {
    const { root, type } = selected;
    const strings = tuning.notes.map(parseNote);
    $('#ch-name').textContent = name(root, type);
    $('#ch-info').textContent = `${L('ADIMLAR', 'STEPS')} ${type.degrees.split(' ').join('-')} · ${L('Notalar', 'Notes')} ${chordPcs(root, type).map((p) => NOTE_NAMES[p]).join('-')}`;
    const box = $('#ch-pos');
    box.innerHTML = '';
    for (const p of POSITIONS) {
      const b = document.createElement('button');
      b.textContent = p.label(); b.classList.toggle('on', p.id === pos);
      b.onclick = () => { pos = p.id; renderDetail(); };
      box.appendChild(b);
    }
    const bbox = $('#ch-barre');
    bbox.innerHTML = '';
    for (const p of BARRE) {
      const b = document.createElement('button');
      b.textContent = p.label(); b.classList.toggle('on', p.id === barre);
      b.onclick = () => { barre = p.id; renderDetail(); };
      bbox.appendChild(b);
    }
    const bass = $('#ch-bass');
    bass.textContent = rootInBass ? L('Bas nota kök: açık', 'Root in bass: on') : L('Bas nota kök: kapalı', 'Root in bass: off');
    bass.classList.toggle('on', rootInBass);

    const list = findVoicings(strings, root, type, rootInBass).filter(POSITIONS.find((p) => p.id === pos)!.test).filter(BARRE.find((p) => p.id === barre)!.test).slice(0, SHOWN);
    const shapes = $('#ch-shapes');
    shapes.innerHTML = list.length ? '' : `<p>${L('Bu filtreyle basılabilir bir şekil yok. Pozisyon ve barre filtresini "Hepsi" yap ya da bas nota filtresini kapat.', 'No playable shape for this filter. Set position and barre to "All" or turn off root in bass.')}</p>`;
    for (const v of list) {
      const card = document.createElement('button');
      card.className = 'ch-card';
      card.title = L('Dinlemek için tıkla', 'Click to listen');
      card.innerHTML = diagram(v) + (v.barre ? '<small>barre</small>' : '') + (v.complete ? '' : `<small>${L('5\'li / ara nota yok', '5th / inner note omitted')}</small>`);
      card.onclick = () => deps.strum(v.frets.map((f, i) => (f === null ? null : strings[i] + f)).filter((m): m is number => m !== null));
      shapes.appendChild(card);
    }
  }

  function renderList() {
    const found = matches();
    const list = $('#ch-list');
    list.innerHTML = found.length ? '' : `<p>${L('Eşleşen akor yok.', 'No matching chords.')}</p>`;
    if (found.length && !found.some((f) => f.root === selected.root && f.type === selected.type)) selected = found[0];
    // group under headings: by category for one root, by root when showing all roots
    const oneRoot = found.every((f) => f.root === found[0].root);
    let heading = '';
    for (const c of found) {
      const group = oneRoot ? D(c.type.category) : ROOT_NAMES[c.root];
      if (group !== heading) { heading = group; const h = document.createElement('h4'); h.textContent = group.toLocaleUpperCase(document.documentElement.lang); list.appendChild(h); }
      const b = document.createElement('button');
      b.textContent = name(c.root, c.type);
      b.classList.toggle('on', c.root === selected.root && c.type === selected.type);
      b.onclick = () => {
        selected = c;
        list.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
        renderDetail();
      };
      list.appendChild(b);
    }
    $('#ch-detail').style.display = found.length ? '' : 'none';
    if (found.length) renderDetail();
  }

  const roots = $('#ch-roots');
  function renderRoots() {
    roots.innerHTML = '';
    for (const [i, n] of [...ROOT_NAMES.map((n, i) => [i, n] as [number, string]), [-1, L('Tüm kökler', 'All roots')] as [number, string]]) {
      const b = document.createElement('button');
      b.textContent = n;
      b.classList.toggle('on', i === rootSel);
      if (i < 0) b.className += ' all';
      b.onclick = () => { rootSel = i; $<HTMLInputElement>('#ch-search').value = ''; renderRoots(); renderList(); };
      roots.appendChild(b);
    }
  }
  renderRoots();
  for (const id of ['#ch-cat', '#ch-has', '#ch-count']) $(id).onchange = () => { $<HTMLInputElement>('#ch-search').value = ''; renderList(); };
  $('#ch-search').oninput = renderList;
  $('#ch-bass').onclick = () => { rootInBass = !rootInBass; renderDetail(); };
  $<HTMLSelectElement>('#ch-tuning').onchange = () => { tuning = deps.tunings().find((t) => t.id === val('#ch-tuning'))!; renderDetail(); };
  $('#ch-close').onclick = () => sheet.classList.remove('open');

  return {
    isOpen: () => sheet.classList.contains('open'),
    open() {
      tuning = deps.currentTuning();
      $('#ch-tuning').innerHTML = deps.tunings().map((t) => `<option value="${t.id}">${`${t.instrument === 'bass' ? L('BAS', 'BASS') : L('GİTAR', 'GUITAR')} · ${D(t.name).toLocaleUpperCase('en-US')} — ${t.notes.join(' ')}`}</option>`).join('');
      $<HTMLSelectElement>('#ch-tuning').value = tuning.id;
      sheet.classList.add('open');
      renderList();
    },
  };
}
