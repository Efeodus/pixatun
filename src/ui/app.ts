// Tuner screen, settings and the custom tuning editor.
import { AudioInput, listInputs } from '../audio/input';
import { analyze, Smoother, rms } from '../audio/detector';
import { playTone, playChime } from '../audio/tone';
import { midiToFreq, midiToNote, noteLabel, parseNote, freqToMidiFloat, centsBetween } from '../music/notes';
import { matchString, stringFreq } from '../music/matcher';
import { allTunings, loadCustom, saveCustom, loadSettings, saveSettings, exportCustom, importCustom, validTuning } from '../data/store';
import type { Instrument, Tuning } from '../data/tunings';
import { THEMES, SEG_W, SEG_H } from '../themes';
import { GEAR, POWER, UP, DOWN, FORK } from './icons';
import { drawNeck, stringStep, NECK_W, NECK_H } from './neck';
import { initChords } from './chords';
import { L, D, esc, setLang, detectLang, type Lang } from '../i18n';

const $ = <T extends HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const el = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const TUNED_CENTS = 5;
export function startApp(root: HTMLElement) {
  const settings = loadSettings();
  const lang: Lang = settings.lang || detectLang();
  setLang(lang);
  const input = new AudioInput();
  const smoother = new Smoother(5);
  let tunings = allTunings();
  let locked: number | null = null;
  let done = new Set<number>();
  let lastHeard = 0, shownCents = 0, lastFreq = 0, muteUntil = 0, tunedSince = 0, tunedIdx = -1, chimedIdx = -1, outSince = 0;
  let ringIdx = -1, ringAmp = 0, neckDirty = true, powered = true;

  const row = (label: string, control: string) => `<div class="row"><label>${label}</label>${control}</div>`;
  const sw = (id: string, label: string) => `<button id="${id}" class="sw" role="switch" aria-label="${label}"></button>`;
  const head = (title: string, id: string) => `<div class="head"><h2>${title}</h2><button id="${id}">${L('Kapat', 'Close')}</button></div>`;
  root.innerHTML = `
  <div class="top">
    <div class="tabs"><button data-inst="guitar">${L('Gitar', 'Guitar')}</button><button data-inst="bass">${L('Bas', 'Bass')}</button><button data-inst="chromatic">${L('Kromatik', 'Chromatic')}</button></div>
    <button id="btn-chords">${L('Akorlar', 'Chords')}</button><button id="btn-set" class="square" title="${L('Ayarlar', 'Settings')}" aria-label="${L('Ayarlar', 'Settings')}">${GEAR}</button>
  </div>
  <div class="bar" id="tuning-wrap"><select id="tuning" aria-label="Tuning"></select><button id="btn-custom">${L('Tuning ekle', 'Add tuning')}</button></div>
  <div class="display">
    <div class="note idle" id="note">${FORK}</div>
    <div class="hint" id="hint"></div>
    <canvas class="meter" id="meter" width="${SEG_W}" height="${SEG_H}"></canvas>
    <div class="read"><span id="hz"></span><div class="lvlbar" title="${L('Giriş seviyesi', 'Input level')}"><i id="lvlbar"></i></div><span id="cents"></span></div>
  </div>
  <div class="err" id="err" role="alert"></div>
  <div class="chroma" id="chroma">
    <label for="target">${L('Tek bir notaya akort et. Boş bırakırsan en yakın notayı gösterir.', 'Tune to a single note. Leave it empty to see the nearest one.')}</label>
    <div class="bar"><input id="target" placeholder="F#3" maxlength="4" autocomplete="off" spellcheck="false"><button id="target-play">${L('Dinle', 'Listen')}</button><button id="target-clear">${L('Temizle', 'Clear')}</button></div>
  </div>
  <div class="neck" id="neck"><canvas id="neck-c" width="${NECK_W}" height="${NECK_H}"></canvas><div class="strings" id="strings"></div></div>
  <div class="foot"><button id="auto"></button><button id="btn-power" class="square">${POWER}</button></div>

  <div class="sheet" id="sheet-set">
    ${head(L('Ayarlar', 'Settings'), 'close-set')}
    <section>
      <h3>${L('Giriş', 'Input')}</h3>
      ${row(L('Cihaz', 'Device'), '<select id="dev"></select>')}
      ${row(L('Seviye', 'Level'), '<div class="level"><i id="lvl"></i></div>')}
      ${row(L('Kazancı otomatik ayarla', 'Set gain automatically'), sw('autogain', L('Otomatik kazanç', 'Automatic gain')))}
      ${row(L('Kazanç', 'Gain'), '<div class="slide"><input id="gain" type="range" min="1" max="40" step="1"><span id="gainv"></span></div>')}
    </section>
    <section>
      <h3>${L('Sesler', 'Sounds')}</h3>
      ${row(L('Tel akort olunca haber ver', 'Chime when a string is in tune'), sw('chime', L('Akort sesi', 'Chime')))}
      ${row(L('Tele basınca sesini çal', 'Play a string when I press it'), sw('reftone', L('Referans ses', 'Reference tone')))}
      ${row(L('Ses seviyesi', 'Volume'), '<div class="slide"><input id="vol" type="range" min="0" max="100" step="5"><span id="volv"></span></div>')}
    </section>
    <section>
      <h3>${L('Genel', 'General')}</h3>
      ${row(L('A4 frekansı', 'A4 frequency'), '<div class="unit"><input id="a4" type="number" min="415" max="466" step="1"><span>Hz</span></div>')}
      ${row(L('Dil', 'Language'), '<select id="lang"><option value="tr">Türkçe</option><option value="en">English</option></select>')}
      <div id="theme-row">${row(L('Tema', 'Theme'), '<select id="theme"></select>')}</div>
    </section>
    <p class="ver">Pixatun ${__APP_VERSION__}</p>
  </div>

  <div class="sheet" id="sheet-custom">
    ${head(L('Tuning ekle', 'Add tuning'), 'close-custom')}
    <section>
      ${row(L('Adı', 'Name'), `<input id="c-name" maxlength="40" placeholder="${L('Örneğin: grup provası', 'e.g. band practice')}">`)}
      ${row(L('Enstrüman', 'Instrument'), `<div class="seg"><button data-ci="guitar">${L('Gitar', 'Guitar')}</button><button data-ci="bass">${L('Bas', 'Bass')}</button></div>`)}
      ${row(L('Tel sayısı', 'Strings'), '<div class="seg" id="c-count"></div>')}
      <p>${L('Notaları en kalın telden inceye doğru yaz. Oktavı da ekle: D#2, F#3 gibi.', 'Enter the notes from the thickest string to the thinnest, with the octave: D#2, F#3.')}</p>
      <div class="editor-strings" id="c-notes"></div>
      <div class="bar"><button id="c-save" class="on">${L('Kaydet', 'Save')}</button><button id="c-cancel">${L('Sıfırla', 'Reset')}</button></div>
    </section>
    <section>
      <h3>${L('Kaydettiklerin', 'Saved')}</h3>
      <div class="list" id="c-list"></div>
      <div class="bar"><button id="c-export">${L('Dışa aktar', 'Export')}</button><button id="c-import">${L('İçe aktar', 'Import')}</button></div>
      <textarea id="c-io" spellcheck="false"></textarea>
    </section>
  </div>`;
  root.style.position = 'relative';

  const meter = $<HTMLCanvasElement>('#meter'), mctx = meter.getContext('2d')!, nctx = $<HTMLCanvasElement>('#neck-c').getContext('2d')!;
  const cur = () => tunings.find((t) => t.id === settings.tuningId[settings.instrument]) ?? tunings.find((t) => t.instrument === settings.instrument)!;
  const err = (m: string) => { const e = $('#err'); e.textContent = m; e.classList.toggle('show', !!m); };
  const save = () => saveSettings(settings);
  const setSwitch = (b: HTMLElement, on: boolean) => { b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); };

  // ---------- tuning picker + strings
  function renderTunings() {
    tunings = allTunings();
    const sel = $<HTMLSelectElement>('#tuning');
    const list = tunings.filter((t) => t.instrument === settings.instrument);
    const groups = [...new Set(list.map((t) => t.group))];
    sel.innerHTML = groups.map((g) => `<optgroup label="${D(g)}">${list.filter((t) => t.group === g).map((t) => `<option value="${t.id}">${esc(D(t.name))}: ${t.notes.join(' ')}</option>`).join('')}</optgroup>`).join('');
    if (!list.find((t) => t.id === settings.tuningId[settings.instrument])) settings.tuningId[settings.instrument] = list[0].id;
    sel.value = settings.tuningId[settings.instrument];
    renderStrings();
  }
  const strs = () => cur().notes.map((n) => ({ midi: parseNote(n) }));
  function renderStrings() {
    const box = $('#strings');
    box.innerHTML = '';
    box.style.setProperty('--step', stringStep(strs().length) * 2 + 'px');
    strs().forEach((s, i) => {
      const b = document.createElement('button');
      b.textContent = noteLabel(s.midi).replace(/-?\d+/, '');
      b.title = noteLabel(s.midi);
      if (done.has(i)) b.classList.add('done');
      b.onclick = () => {
        locked = locked === i ? null : i; chimedIdx = -1; smoother.reset(); shownCents = 0;
        if (settings.refTone) muteUntil = performance.now() + 2600;
        if (settings.refTone && input.ctx) playTone(input.ctx, stringFreq(s, settings.a4), settings.volume);
        else if (settings.refTone) { const c = (input.ctx = new AudioContext()); playTone(c, stringFreq(s, settings.a4), settings.volume); }
        if (settings.refTone && locked !== null) { ringIdx = i; ringAmp = 1; }
        paintLock();
      };
      box.appendChild(b);
    });
    paintLock();
    document.querySelectorAll<HTMLElement>('[data-inst]').forEach((b) => b.classList.toggle('on', b.dataset.inst === 'chromatic' ? settings.chromatic : (!settings.chromatic && b.dataset.inst === settings.instrument)));
  }
  function paintLock() {
    [...$('#strings').children].forEach((b, i) => b.classList.toggle('hit', locked === i));
    $('#auto').textContent = locked === null ? L('Teli kendisi bulur. Tek tele kilitlemek için üstüne bas.', 'Finds the string by itself. Press one to lock onto it.') : L(`Yalnızca ${noteLabel(strs()[locked].midi)} dinleniyor. Otomatiğe dön`, `Listening for ${noteLabel(strs()[locked].midi)} only. Back to automatic`);
    $<HTMLButtonElement>('#auto').disabled = locked === null;
    paintIdle();
    neckDirty = true;
  }
  $('#tuning').onchange = (e) => { settings.tuningId[settings.instrument] = (e.target as HTMLSelectElement).value; done.clear(); locked = null; save(); renderStrings(); };
  document.querySelectorAll<HTMLElement>('[data-inst]').forEach((b) => (b.onclick = () => { if (b.dataset.inst === 'chromatic') settings.chromatic = true; else { settings.chromatic = false; settings.instrument = b.dataset.inst as Instrument; } done.clear(); locked = null; chimedIdx = -1; save(); applyMode(); renderTunings(); }));
  $('#auto').onclick = () => { locked = null; chimedIdx = -1; paintLock(); };

  // ---------- chromatic mode + single target note
  const tInput = $<HTMLInputElement>('#target');
  tInput.value = settings.target;
  const targetMidi = (): number => { const n = parseNote(settings.target); return Number.isNaN(n) ? NaN : n; };
  const normNote = (v: string) => v.trim().replace(/^([a-g])/, (c) => c.toUpperCase());
  tInput.oninput = () => { const v = normNote(tInput.value); const ok = !v || !Number.isNaN(parseNote(v)); tInput.classList.toggle('bad', !ok); settings.target = ok ? v : ''; chimedIdx = -1; save(); paintIdle(); };
  $('#target-clear').onclick = () => { tInput.value = ''; tInput.classList.remove('bad'); settings.target = ''; chimedIdx = -1; save(); paintIdle(); };
  $('#target-play').onclick = () => {
    const t = targetMidi(); if (Number.isNaN(t)) return;
    input.ctx = input.ctx ?? new AudioContext();
    playTone(input.ctx, midiToFreq(t, settings.a4), settings.volume); muteUntil = performance.now() + 2600;
  };
  function applyMode() {
    const c = settings.chromatic;
    $('#tuning-wrap').style.display = c ? 'none' : '';
    $('#neck').style.display = c ? 'none' : '';
    $('#auto').style.visibility = c ? 'hidden' : '';
    $('#chroma').style.display = c ? '' : 'none';
    smoother.reset(); shownCents = 0; neckDirty = true;
    paintIdle();
  }

  // ---------- settings sheet
  async function refreshDevices() {
    try {
      const devs = await listInputs();
      const sel = $<HTMLSelectElement>('#dev');
      sel.innerHTML = devs.map((d) => `<option value="${d.deviceId}">${d.label}</option>`).join('') || `<option value="">${L('Cihaz yok', 'No device')}</option>`;
      const active = input.activeDeviceId;
      const pick = devs.find((d) => d.deviceId === settings.deviceId) ?? devs.find((d) => settings.deviceLabel && d.label === settings.deviceLabel) ?? devs.find((d) => d.deviceId === active);
      if (pick) sel.value = pick.deviceId;
      return devs;
    } catch { return []; }
  }
  const micError = (e: unknown) => {
    const n = (e as DOMException)?.name;
    if (n === 'NotAllowedError' || n === 'SecurityError') return L('Windows mikrofona izin vermiyor. Ayarlar > Gizlilik > Mikrofon bölümünden açabilirsin.', 'Windows is blocking the microphone. You can allow it in Settings > Privacy > Microphone.');
    if (n === 'NotReadableError' || n === 'AbortError') return L('Ses cihazı açılmadı. Başka bir program (DAW, amfi simülatörü) kullanıyor olabilir. Onu kapat ya da Ayarlar\'dan başka cihaz seç.', 'The audio device did not open. Another program (a DAW or amp sim) may be using it. Close that, or pick another device in Settings.');
    if (n === 'NotFoundError' || n === 'OverconstrainedError') return L('Mikrofon ya da ses kartı bulunamadı.', 'No microphone or audio interface found.');
    return L('Mikrofona erişilemedi: ', 'Cannot access the microphone: ') + ((e as Error)?.message || e);
  };
  async function connect(deviceId?: string) {
    let note = '', fellBack = false;
    try {
      try {
        await input.start(deviceId);
      } catch (e) {
        // the saved device is busy/unplugged: fall back to the system default instead of leaving the app deaf
        if (!deviceId || (e as DOMException).name === 'NotAllowedError') throw e;
        await input.start();
        fellBack = true;
        note = L('Seçtiğin cihaz açılmadı, şimdilik varsayılan mikrofonu dinliyorum. Cihazı başka bir program kullanıyor olabilir.', 'Your device did not open, so the default microphone is in use for now. Another program may be holding it.');
      }
      err(note);
      const devs = await refreshDevices();
      const act = input.activeDeviceId;
      if (!fellBack) { settings.deviceId = act; settings.deviceLabel = devs.find((x) => x.deviceId === act)?.label ?? ''; save(); }
      ($('#dev') as HTMLSelectElement).value = act;
    } catch (e) {
      err(micError(e));
      await refreshDevices(); // keep the list usable so another device can be picked
    }
  }
  $('#btn-set').onclick = () => $('#sheet-set').classList.add('open');
  $('#close-set').onclick = () => $('#sheet-set').classList.remove('open');
  $<HTMLSelectElement>('#dev').onchange = (e) => connect((e.target as HTMLSelectElement).value);
  const a4 = $<HTMLInputElement>('#a4'); a4.value = String(settings.a4);
  a4.onchange = () => { settings.a4 = Math.min(466, Math.max(415, Number(a4.value) || 440)); a4.value = String(settings.a4); save(); };
  const rt = $('#reftone'); const paintRt = () => { setSwitch(rt, settings.refTone); };
  rt.onclick = () => { settings.refTone = !settings.refTone; save(); paintRt(); }; paintRt();
  const gainEl = $<HTMLInputElement>('#gain'), gainv = $('#gainv'), ag = $('#autogain');
  const paintGain = () => { setSwitch(ag, settings.autoGain); gainEl.disabled = settings.autoGain; gainv.textContent = (settings.autoGain ? input.gain : settings.gain).toFixed(0) + 'x'; gainEl.value = String(Math.round(settings.autoGain ? input.gain : settings.gain)); };
  gainEl.oninput = () => { settings.gain = Number(gainEl.value); input.setGain(settings.gain); paintGain(); };
  gainEl.onchange = save;
  ag.onclick = () => { settings.autoGain = !settings.autoGain; if (!settings.autoGain) input.setGain(settings.gain); save(); paintGain(); };
  input.gain = settings.autoGain ? 4 : settings.gain; paintGain();
  const vol = $<HTMLInputElement>('#vol'), volv = $('#volv'); vol.value = String(Math.round(settings.volume * 100)); volv.textContent = vol.value + '%';
  vol.oninput = () => { settings.volume = Number(vol.value) / 100; volv.textContent = vol.value + '%'; };
  vol.onchange = () => { save(); input.ctx = input.ctx ?? new AudioContext(); playChime(input.ctx, settings.volume); muteUntil = performance.now() + 1200; };
  const lg = $<HTMLSelectElement>('#lang'); lg.value = lang;
  lg.onchange = () => { settings.lang = lg.value as Lang; save(); location.reload(); };
  const ch = $('#chime');
  const paintCh = () => { setSwitch(ch, settings.chime); };
  ch.onclick = () => { settings.chime = !settings.chime; save(); paintCh(); if (settings.chime) { input.ctx = input.ctx ?? new AudioContext(); playChime(input.ctx, settings.volume); muteUntil = performance.now() + 1200; } }; paintCh();
  const th = $<HTMLSelectElement>('#theme'); th.innerHTML = Object.values(THEMES).map((t) => `<option value="${t.id}">${t.name}</option>`).join(''); th.value = settings.theme;
  $('#theme-row').hidden = Object.keys(THEMES).length < 2;
  th.onchange = () => { settings.theme = th.value; document.documentElement.dataset.theme = th.value; save(); };
  navigator.mediaDevices?.addEventListener?.('devicechange', async () => {
    const devs = await refreshDevices();
    if (settings.deviceId && !devs.some((d) => d.deviceId === settings.deviceId)) await connect(); // device unplugged → default
    else if (devs.some((d) => d.deviceId === settings.deviceId) && input.activeDeviceId !== settings.deviceId) await connect(settings.deviceId);
  });

  // ---------- custom tuning editor
  let cInst: Instrument = 'guitar', cCount = 6, editId: string | null = null;
  function renderEditor(prefill?: string[]) {
    const cnt = $('#c-count'); cnt.innerHTML = '';
    for (let n = 4; n <= 9; n++) { const b = document.createElement('button'); b.textContent = String(n); b.classList.toggle('on', n === cCount); b.onclick = () => { cCount = n; renderEditor(readNotes()); }; cnt.appendChild(b); }
    document.querySelectorAll<HTMLElement>('[data-ci]').forEach((b) => { b.classList.toggle('on', b.dataset.ci === cInst); b.onclick = () => { cInst = b.dataset.ci as Instrument; renderEditor(readNotes()); }; });
    const defaults = cInst === 'bass' ? ['B0', 'E1', 'A1', 'D2', 'G2', 'C3', 'F3', 'A#3', 'D#4'] : ['B1', 'E2', 'A2', 'D3', 'G3', 'B3', 'E4', 'A4', 'D5'];
    const std6 = cInst === 'guitar' ? ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'] : ['E1', 'A1', 'D2', 'G2'];
    const base = cCount === std6.length ? std6 : defaults.slice(-cCount);
    const notes = Array.from({ length: cCount }, (_, i) => prefill?.[i] ?? base[i]);
    $('#c-notes').innerHTML = notes.map((n) => `<input class="cn" value="${n}" maxlength="4">`).join('');
  }
  const readNotes = () => [...document.querySelectorAll<HTMLInputElement>('.cn')].map((i) => i.value.trim().replace(/^([a-g])/, (m) => m.toUpperCase()));
  function renderCustomList() {
    const list = $('#c-list'); list.innerHTML = loadCustom().length ? '' : `<p>${L('Henüz kayıtlı tuning yok.', 'Nothing saved yet.')}</p>`;
    loadCustom().forEach((t) => {
      const it = el(`<div class="item"><span>${esc(t.name)}<small>${t.instrument === 'bass' ? L('Bas', 'Bass') : L('Gitar', 'Guitar')}, ${t.notes.join(' ')}</small></span><button data-a="use">${L('Kullan', 'Use')}</button><button data-a="edit">${L('Düzenle', 'Edit')}</button><button data-a="del">${L('Sil', 'Delete')}</button></div>`);
      it.querySelector<HTMLElement>('[data-a=use]')!.onclick = () => { settings.instrument = t.instrument; settings.tuningId[t.instrument] = t.id; save(); renderTunings(); $('#sheet-custom').classList.remove('open'); };
      it.querySelector<HTMLElement>('[data-a=edit]')!.onclick = () => { editId = t.id; cInst = t.instrument; cCount = t.notes.length; ($('#c-name') as HTMLInputElement).value = t.name; renderEditor(t.notes); };
      it.querySelector<HTMLElement>('[data-a=del]')!.onclick = () => { saveCustom(loadCustom().filter((x) => x.id !== t.id)); renderTunings(); renderCustomList(); };
      list.appendChild(it);
    });
  }
  $('#btn-custom').onclick = () => { editId = null; ($('#c-name') as HTMLInputElement).value = ''; cInst = settings.instrument; cCount = cur().notes.length; renderEditor(cur().notes); renderCustomList(); $('#sheet-custom').classList.add('open'); };
  $('#close-custom').onclick = () => $('#sheet-custom').classList.remove('open');
  $('#c-cancel').onclick = () => { editId = null; ($('#c-name') as HTMLInputElement).value = ''; renderEditor(); };
  $('#c-save').onclick = () => {
    const notes = readNotes(); let ok = true;
    document.querySelectorAll<HTMLInputElement>('.cn').forEach((i, k) => { const bad = Number.isNaN(parseNote(notes[k])); i.classList.toggle('bad', bad); if (bad) ok = false; });
    const nameEl = $<HTMLInputElement>('#c-name'); const name = nameEl.value.trim();
    nameEl.classList.toggle('bad', !name); if (!name || !ok) return;
    const t: Tuning = { id: editId ?? 'c-' + Date.now().toString(36), name, instrument: cInst, group: 'Kendi tuning\'lerim', notes, custom: true };
    if (!validTuning(t)) return;
    const list = loadCustom(); const i = list.findIndex((x) => x.id === t.id);
    if (i >= 0) list[i] = t; else list.push(t);
    saveCustom(list); settings.instrument = cInst; settings.tuningId[cInst] = t.id; save(); editId = null; nameEl.value = '';
    renderTunings(); renderCustomList();
  };
  const io = $<HTMLTextAreaElement>('#c-io');
  $('#c-export').onclick = () => { io.style.display = 'block'; io.value = exportCustom(); io.select(); };
  $('#c-import').onclick = () => {
    if (io.style.display === 'none' || !io.value.trim()) { io.style.display = 'block'; io.value = ''; io.placeholder = L('Dışa aktardığın metni buraya yapıştır, sonra yeniden "İçe aktar"a bas.', 'Paste the exported text here, then press Import again.'); io.focus(); return; }
    try { const n = importCustom(io.value); io.value = `${n} ${L('tuning eklendi', 'tunings added')}`; renderTunings(); renderCustomList(); } catch { io.value = L('Bu metin okunamadı. Dışa aktardığın metnin tamamını yapıştır.', 'Could not read that. Paste the whole exported text.'); }
  };

  // ---------- chords
  const chords = initChords(root, {
    tunings: allTunings,
    currentTuning: cur,
    strum: (midis) => {
      input.ctx = input.ctx ?? new AudioContext();
      const ctx = input.ctx;
      midis.forEach((m, i) => setTimeout(() => playTone(ctx, midiToFreq(m, settings.a4), settings.volume * 0.7), i * 45));
      muteUntil = performance.now() + 2800;
    },
  });
  $('#btn-chords').onclick = () => chords.open();
  addEventListener('keydown', (e) => { if (e.key === 'Escape') document.querySelectorAll('.sheet.open').forEach((x) => x.classList.remove('open')); });

  // ---------- power switch: off = tuner dimmed, not listening, no chime
  const pw = $('#btn-power');
  function paintPower() {
    root.classList.toggle('off', !powered);
    pw.classList.toggle('on', powered);
    pw.title = powered ? L('Tuner\'ı kapat', 'Turn the tuner off') : L('Tuner\'ı aç', 'Turn the tuner on');
    pw.setAttribute('aria-label', pw.title);
    pw.setAttribute('aria-pressed', String(powered));
  }
  pw.onclick = () => {
    powered = !powered;
    smoother.reset(); shownCents = 0; lastHeard = 0; lastFreq = 0; chimedIdx = -1; tunedIdx = -1; outSince = 0;
    ringAmp = 0; if (!powered) $('#lvlbar').style.width = '0';
    paintIdle();
    paintPower();
  };
  paintPower();

  // ---------- main loop
  const theme = () => THEMES[settings.theme] ?? THEMES.pixel;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  /** Nothing sounding: a dim fork, or the locked/target note so you know what to aim for. */
  function paintIdle() {
    const aim = settings.chromatic ? targetMidi() : locked !== null ? strs()[locked].midi : NaN;
    const known = !Number.isNaN(aim), noteEl = $('#note');
    const hint = !powered ? L('Kapalı', 'Off') : known ? L(`${noteLabel(aim)} bekleniyor`, `Waiting for ${noteLabel(aim)}`) : settings.chromatic ? L('Bir nota çal', 'Play a note') : L('Bir tele vur', 'Pluck a string');
    const key = hint + settings.chromatic;
    if (noteEl.dataset.idle === key) return;
    noteEl.dataset.idle = key; noteEl.className = 'note idle';
    if (known) noteEl.innerHTML = noteHtml(aim, settings.chromatic); else noteEl.innerHTML = FORK;
    $('#hint').textContent = hint; $('#hz').textContent = $('#cents').textContent = '';
    theme().drawMeter(mctx, SEG_W, SEG_H, { cents: null, tuned: false });
  }
  function noteHtml(midi: number, octave: boolean) {
    const n = midiToNote(midi), sub = n.name.slice(1) + (octave ? n.octave : '');
    return n.name[0] + (sub ? `<small>${sub}</small>` : '');
  }
  function frame(now: number) {
    requestAnimationFrame(frame);
    if (powered) listen(now);
    if (ringAmp < 0.05) { if (ringIdx >= 0) { ringIdx = -1; neckDirty = true; } } else { ringAmp *= 0.97; neckDirty = true; }
    if (neckDirty && !settings.chromatic) {
      neckDirty = false;
      drawNeck(nctx, { midis: strs().map((s) => s.midi), active: ringIdx >= 0 ? ringIdx : locked ?? -1, amp: calm.matches ? 0 : ringAmp, tuned: done, time: now });
    }
  }
  function listen(now: number) {
    if (!input.analyser) return;
    if (now < muteUntil || chords.isOpen()) return;
    const isBass = settings.instrument === 'bass';
    const n = isBass || settings.chromatic ? 8192 : 4096;
    const buf = input.read(n);
    const post = rms(buf), raw = post / input.gain;
    $('#lvlbar').style.width = Math.min(100, post * 500) + '%';
    if ($('#sheet-set').classList.contains('open')) { $('#lvl').style.width = Math.min(100, post * 500) + '%'; paintGain(); }
    if (settings.autoGain && raw > 0.002 && now >= muteUntil) {
      // steer the post-gain level toward ~0.08 while a note is sounding; hold the gain in silence
      const want = Math.min(30, Math.max(1, 0.08 / raw));
      input.setGain(input.gain + (want - input.gain) * 0.06);
    }
    const chroma = settings.chromatic;
    const midis = strs().map((s) => s.midi);
    let lo = chroma ? 25 : midiToFreq(Math.min(...midis) - 3, settings.a4), hi = chroma ? 1400 : midiToFreq(Math.max(...midis) + 12, settings.a4);
    if (!chroma && locked !== null && midis[locked] !== undefined) { // locked string: always measure against that string only (no neighbour switching)
      const tf = stringFreq(strs()[locked], settings.a4); lo = tf * 0.45; hi = tf * 2.2; // wide enough to show how far off a loose/tight string is
    }
    const r = analyze(buf, input.sampleRate, { minFreq: lo, maxFreq: hi, clarity: 0.9, rmsGate: Math.max(0.0015, 0.0025 * input.gain) });
    const noteEl = $('#note');
    if (r) {
      lastHeard = now; lastFreq = smoother.push(r.freq);
    } else if (now - lastHeard > 600) smoother.reset();
    const live = now - lastHeard < 600 && lastFreq > 0;
    let m: { index: number; cents: number } | null = null, shownMidi = 0;
    if (live) {
      if (chroma) {
        const t = targetMidi();
        const fm = freqToMidiFloat(lastFreq, settings.a4);
        shownMidi = Number.isNaN(t) ? Math.round(fm) : t;
        m = { index: shownMidi, cents: Number.isNaN(t) ? (fm - shownMidi) * 100 : centsBetween(lastFreq, midiToFreq(t, settings.a4)) };
      } else m = matchString(lastFreq, strs(), settings.a4, locked);
    }
    if (!m) {
      chimedIdx = -1; tunedIdx = -1;
      paintIdle();
      return;
    }
    shownCents += (m.cents - shownCents) * 0.35;
    const tuned = Math.abs(shownCents) <= TUNED_CENTS;
    delete noteEl.dataset.idle;
    noteEl.className = 'note' + (tuned ? ' tuned' : '');
    noteEl.innerHTML = noteHtml(chroma ? shownMidi : strs()[m.index].midi, chroma);
    if (!chroma) { ringIdx = m.index; ringAmp = Math.max(ringAmp, Math.min(1, post * 14)); }
    $('#hz').textContent = `${lastFreq.toFixed(1)} Hz`;
    $('#cents').textContent = `${m.cents.toFixed(0) === '-0' ? '0' : (m.cents >= 0.5 ? '+' : '') + m.cents.toFixed(0)} ${L('cent', 'cents')}`;
    $('#hint').innerHTML = tuned ? L('Tamam', 'In tune') : Math.abs(m.cents) > 1000 ? L('Oktav farklı', 'Wrong octave') : shownCents < 0 ? UP + L('Gerdir', 'Tighten') : DOWN + L('Gevşet', 'Loosen');
    if (!tuned || m.index !== tunedIdx) { tunedIdx = tuned ? m.index : -1; tunedSince = now; }
    if (chimedIdx !== -1 && chimedIdx !== m.index) chimedIdx = -1;
    if (Math.abs(shownCents) > 8) { if (!outSince) outSince = now; if (now - outSince > 300) chimedIdx = -1; } else outSince = 0;
    if (tuned && chimedIdx !== m.index && now - tunedSince > 350 && settings.chime && input.ctx) { chimedIdx = m.index; muteUntil = now + playChime(input.ctx, settings.volume) * 1000 + 300; }
    if (!chroma && tuned && now - tunedSince > 350) { neckDirty = true; done.add(m.index); [...$('#strings').children][m.index]?.classList.add('done'); }
    theme().drawMeter(mctx, SEG_W, SEG_H, { cents: shownCents, tuned });
  }

  document.documentElement.dataset.theme = settings.theme;
  applyMode();
  renderTunings();
  paintIdle();
  requestAnimationFrame(frame);
  // Browsers need a gesture for the first mic prompt in some cases; Tauri/WebView2 allows direct start.
  connect(settings.deviceId || undefined);
  if (import.meta.env.DEV) (window as any).__pt = { settings, input }; // test hook
}
