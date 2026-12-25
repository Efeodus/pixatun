// Tuner screen, settings and the custom tuning editor.
import { AudioInput, listInputs } from '../audio/input';
import { analyze, Smoother, rms } from '../audio/detector';
import { playTone, playChime } from '../audio/tone';
import { midiToFreq, midiToNote, noteLabel, parseNote, freqToMidiFloat, centsBetween } from '../music/notes';
import { matchString, stringFreq } from '../music/matcher';
import { allTunings, loadCustom, saveCustom, loadSettings, saveSettings, exportCustom, importCustom, validTuning } from '../data/store';
import type { Instrument, Tuning } from '../data/tunings';
import { THEMES, SEG_W } from '../themes';
import { initChords } from './chords';
import { L, D, setLang, detectLang, type Lang } from '../i18n';

const $ = <T extends HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
const el = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const TUNED_CENTS = 5;
/** 11x11 pixel icons drawn from bitmaps ('#' = filled). */
const pixelIcon = (rows: string[]) =>
  `<svg viewBox="0 0 11 11" width="22" height="22" fill="currentColor" style="display:block;margin:-3px 0" shape-rendering="crispEdges" aria-hidden="true">${rows
    .map((r, y) => [...r].map((c, x) => (c === '#' ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : '')).join(''))
    .join('')}</svg>`;
const GEAR = pixelIcon(['....###....', '.##.###.##.', '.#########.', '..##...##..', '###.....###', '###.....###', '###.....###', '..##...##..', '.#########.', '.##.###.##.', '....###....']);
const POWER = pixelIcon(['.....#.....', '..#..#..#..', '.##..#..##.', '.#...#...#.', '##...#...##', '##.......##', '##.......##', '.#.......#.', '.##.....##.', '..#######..', '....###....']);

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

  root.innerHTML = `
  <div class="bar">
    <div class="seg px" style="flex:1"><button data-inst="guitar">${L('Gitar', 'Guitar')}</button><button data-inst="bass">${L('Bas', 'Bass')}</button><button data-inst="chromatic">${L('Kromatik', 'Chromatic')}</button></div>
    <button id="btn-chords">${L('Akor', 'Chords')}</button><button id="btn-set" title="${L('Ayarlar', 'Settings')}" aria-label="${L('Ayarlar', 'Settings')}">${GEAR}</button>
  </div>
  <div class="px" id="tuning-wrap"><select id="tuning"></select></div>
  <div class="display px edge">
    <div class="note idle" id="note">--</div>
    <div class="hz" id="hz"></div>
    <canvas class="meter" id="meter" width="${SEG_W}" height="36"></canvas>
    <div class="hint" id="hint">${L('Bir tele vur', 'Pluck a string')}</div>
    <div class="lvlbar"><i id="lvlbar"></i></div>
  </div>
  <div class="chroma px" id="chroma">
    <label>${L('Hedef nota (boşsa en yakın nota)', 'Target note (empty = nearest)')}</label>
    <div class="bar"><input id="target" placeholder="F#3" maxlength="4" autocomplete="off"><button id="target-play" title="${L('Referans sesi çal', 'Play reference tone')}">${L('Çal', 'Play')}</button><button id="target-clear">${L('Sil', 'Clear')}</button></div>
  </div>
  <div class="strings px" id="strings"></div>
  <div class="bar" id="bar2"><button id="auto" class="on grow">${L('Otomatik tel', 'Auto string')}</button><button id="btn-custom" class="grow">${L('TUNING EKLE', 'ADD TUNING')}</button></div>
  <div class="err" id="err"></div>
  <button id="btn-power">${POWER}</button>

  <div class="sheet" id="sheet-set">
    <h2>${L('Ayarlar', 'Settings')}</h2>
    <div class="row"><label>${L('Ses giriş cihazı', 'Audio input device')}</label><div class="px"><select id="dev"></select></div>
      <div class="level"><i id="lvl"></i></div></div>
    <div class="row"><label>${L('Giriş kazancı', 'Input gain')} <span id="gainv"></span></label><input id="gain" type="range" min="1" max="40" step="1"><button id="autogain"></button></div>
    <div class="row"><label>${L('A4 kalibrasyon (Hz)', 'A4 calibration (Hz)')}</label><div class="px"><input id="a4" type="number" min="415" max="466" step="1" style="width:100%"></div></div>
    <div class="row"><label>${L('Referans ses (tele tıklayınca)', 'Reference tone (on string tap)')}</label><button id="reftone"></button></div>
    <div class="row"><label>${L('Ses seviyesi', 'Volume')} <span id="volv"></span></label><input id="vol" type="range" min="0" max="100" step="5"></div>
    <div class="row"><label>${L('Doğru akortta ses çal', 'Chime when in tune')}</label><button id="chime"></button></div>
    <div class="row"><label>${L('Dil', 'Language')}</label><div class="px"><select id="lang"><option value="tr">TÜRKÇE</option><option value="en">ENGLISH</option></select></div></div>
    <div class="row"><label>${L('Tema', 'Theme')}</label><div class="px"><select id="theme"></select></div></div>
    <button id="close-set">${L('Kapat', 'Close')}</button>
  </div>

  <div class="sheet" id="sheet-custom">
    <h2>Custom tuning</h2>
    <div class="row"><label>${L('Ad', 'Name')}</label><div class="px"><input id="c-name" placeholder="${L('Benim akordum', 'My tuning')}" style="width:100%"></div></div>
    <div class="row"><label>${L('Enstrüman', 'Instrument')}</label><div class="seg px"><button data-ci="guitar">${L('Gitar', 'Guitar')}</button><button data-ci="bass">${L('Bas', 'Bass')}</button></div></div>
    <div class="row"><label>${L('Tel sayısı', 'String count')}</label><div class="seg px" id="c-count"></div></div>
    <div class="row"><label>${L('Notalar (düşük → yüksek tel, ör. D#2, F#3)', 'Notes (low → high string, e.g. D#2, F#3)')}</label><div class="editor-strings" id="c-notes"></div></div>
    <div class="bar"><button id="c-save" class="on grow">${L('Kaydet', 'Save')}</button><button id="c-cancel" class="grow">${L('Vazgeç', 'Cancel')}</button></div>
    <div class="row"><label>${L('Kayıtlı akortlar', 'Saved tunings')}</label><div class="list" id="c-list"></div></div>
    <div class="bar"><button id="c-export" class="grow">${L('Dışa aktar', 'Export')}</button><button id="c-import" class="grow">${L('İçe aktar', 'Import')}</button></div>
    <textarea id="c-io" style="display:none;height:90px;background:var(--c-panel);color:var(--c-text);border:0;font:inherit"></textarea>
    <button id="close-custom">${L('Kapat', 'Close')}</button>
  </div>`;
  root.style.position = 'relative';

  const meter = $<HTMLCanvasElement>('#meter'), mctx = meter.getContext('2d')!;
  const cur = () => tunings.find((t) => t.id === settings.tuningId[settings.instrument]) ?? tunings.find((t) => t.instrument === settings.instrument)!;
  const err = (m: string) => { const e = $('#err'); e.textContent = m; e.classList.toggle('show', !!m); };
  const save = () => saveSettings(settings);

  // ---------- tuning picker + strings
  function renderTunings() {
    tunings = allTunings();
    const sel = $<HTMLSelectElement>('#tuning');
    const list = tunings.filter((t) => t.instrument === settings.instrument);
    const groups = [...new Set(list.map((t) => t.group))];
    sel.innerHTML = groups.map((g) => `<optgroup label="${D(g)}">${list.filter((t) => t.group === g).map((t) => `<option value="${t.id}">${(D(t.name) + ' — ' + t.notes.join(' ')).toLocaleUpperCase('en-US')}</option>`).join('')}</optgroup>`).join('');
    if (!list.find((t) => t.id === settings.tuningId[settings.instrument])) settings.tuningId[settings.instrument] = list[0].id;
    sel.value = settings.tuningId[settings.instrument];
    renderStrings();
  }
  const strs = () => cur().notes.map((n) => ({ midi: parseNote(n) }));
  function renderStrings() {
    const box = $('#strings');
    box.innerHTML = '';
    strs().forEach((s, i) => {
      const b = document.createElement('button');
      b.textContent = noteLabel(s.midi).replace(/\d/, '');
      b.title = noteLabel(s.midi);
      if (done.has(i)) b.classList.add('done');
      b.onclick = () => {
        locked = locked === i ? null : i; chimedIdx = -1; smoother.reset(); shownCents = 0;
        if (settings.refTone) muteUntil = performance.now() + 2600;
        if (settings.refTone && input.ctx) playTone(input.ctx, stringFreq(s, settings.a4), settings.volume);
        else if (settings.refTone) { const c = (input.ctx = new AudioContext()); playTone(c, stringFreq(s, settings.a4), settings.volume); }
        paintLock();
      };
      box.appendChild(b);
    });
    paintLock();
    document.querySelectorAll<HTMLElement>('[data-inst]').forEach((b) => b.classList.toggle('on', b.dataset.inst === 'chromatic' ? settings.chromatic : (!settings.chromatic && b.dataset.inst === settings.instrument)));
  }
  function paintLock() {
    [...$('#strings').children].forEach((b, i) => b.classList.toggle('hit', locked === i));
    const a = $('#auto'); a.classList.toggle('on', locked === null);
    a.textContent = locked === null ? L('Otomatik tel', 'Auto string') : L('Kilitli: ', 'Locked: ') + noteLabel(strs()[locked].midi) + L(' (otomatiğe dön)', ' (back to auto)');
  }
  $('#tuning').onchange = (e) => { settings.tuningId[settings.instrument] = (e.target as HTMLSelectElement).value; done.clear(); locked = null; save(); renderStrings(); };
  document.querySelectorAll<HTMLElement>('[data-inst]').forEach((b) => (b.onclick = () => { if (b.dataset.inst === 'chromatic') settings.chromatic = true; else { settings.chromatic = false; settings.instrument = b.dataset.inst as Instrument; } done.clear(); locked = null; chimedIdx = -1; save(); applyMode(); renderTunings(); }));
  $('#auto').onclick = () => { locked = null; chimedIdx = -1; paintLock(); };

  // ---------- chromatic mode + single target note
  const tInput = $<HTMLInputElement>('#target');
  tInput.value = settings.target;
  const targetMidi = (): number => { const n = parseNote(settings.target); return Number.isNaN(n) ? NaN : n; };
  const normNote = (v: string) => v.trim().replace(/^([a-g])/, (c) => c.toUpperCase());
  tInput.oninput = () => { const v = normNote(tInput.value); const ok = !v || !Number.isNaN(parseNote(v)); tInput.classList.toggle('bad', !ok); settings.target = ok ? v : ''; chimedIdx = -1; save(); };
  $('#target-clear').onclick = () => { tInput.value = ''; tInput.classList.remove('bad'); settings.target = ''; chimedIdx = -1; save(); };
  $('#target-play').onclick = () => {
    const t = targetMidi(); if (Number.isNaN(t)) return;
    input.ctx = input.ctx ?? new AudioContext();
    playTone(input.ctx, midiToFreq(t, settings.a4), settings.volume); muteUntil = performance.now() + 2600;
  };
  function applyMode() {
    const c = settings.chromatic;
    $('#tuning-wrap').style.display = c ? 'none' : '';
    $('#strings').style.display = c ? 'none' : '';
    $('#bar2').style.display = c ? 'none' : '';
    $('#chroma').style.display = c ? '' : 'none';
    smoother.reset(); shownCents = 0;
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
    if (n === 'NotAllowedError' || n === 'SecurityError') return L('Mikrofon izni yok. Windows Ayarlar > Gizlilik > Mikrofon bölümünden izin ver.', 'Microphone access is blocked. Allow it in Windows Settings > Privacy > Microphone.');
    if (n === 'NotReadableError' || n === 'AbortError') return L('Cihaz açılamadı: başka bir uygulama (ör. DAW, amfi simülatörü) kullanıyor olabilir. Onu kapat ya da Ayarlar\'dan başka bir cihaz seç.', 'The device could not be opened: another app (e.g. a DAW or amp sim) may be using it. Close it or pick another device in Setup.');
    if (n === 'NotFoundError' || n === 'OverconstrainedError') return L('Ses giriş cihazı bulunamadı.', 'No audio input device found.');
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
        note = L('Seçili cihaz açılamadı (başka bir uygulama kullanıyor olabilir), varsayılan cihaz kullanılıyor.', 'The selected device could not be opened (another app may be using it); using the default device.');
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
  const rt = $('#reftone'); const paintRt = () => { rt.textContent = settings.refTone ? L('Açık', 'On') : L('Kapalı', 'Off'); rt.classList.toggle('on', settings.refTone); };
  rt.onclick = () => { settings.refTone = !settings.refTone; save(); paintRt(); }; paintRt();
  const gainEl = $<HTMLInputElement>('#gain'), gainv = $('#gainv'), ag = $('#autogain');
  const paintGain = () => { ag.textContent = settings.autoGain ? L('Otomatik kazanç: açık', 'Auto gain: on') : L('Otomatik kazanç: kapalı', 'Auto gain: off'); ag.classList.toggle('on', settings.autoGain); gainEl.disabled = settings.autoGain; gainv.textContent = (settings.autoGain ? input.gain : settings.gain).toFixed(0) + 'x'; gainEl.value = String(Math.round(settings.autoGain ? input.gain : settings.gain)); };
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
  const paintCh = () => { ch.textContent = settings.chime ? L('Açık', 'On') : L('Kapalı', 'Off'); ch.classList.toggle('on', settings.chime); };
  ch.onclick = () => { settings.chime = !settings.chime; save(); paintCh(); if (settings.chime) { input.ctx = input.ctx ?? new AudioContext(); playChime(input.ctx, settings.volume); muteUntil = performance.now() + 1200; } }; paintCh();
  const th = $<HTMLSelectElement>('#theme'); th.innerHTML = Object.values(THEMES).map((t) => `<option value="${t.id}">${t.name.toLocaleUpperCase('en-US')}</option>`).join(''); th.value = settings.theme;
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
    const list = $('#c-list'); list.innerHTML = '';
    loadCustom().forEach((t) => {
      const it = el(`<div class="item"><span>${t.name} · ${t.instrument === 'bass' ? L('Bas', 'Bass') : L('Gitar', 'Guitar')} · ${t.notes.join(' ')}</span><button data-a="use">${L('Seç', 'Use')}</button><button data-a="edit">${L('Düz.', 'Edit')}</button><button data-a="del">${L('Sil', 'Del')}</button></div>`);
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
    const t: Tuning = { id: editId ?? 'c-' + Date.now().toString(36), name, instrument: cInst, group: 'Benim TUNING\'lerim', notes, custom: true };
    if (!validTuning(t)) return;
    const list = loadCustom(); const i = list.findIndex((x) => x.id === t.id);
    if (i >= 0) list[i] = t; else list.push(t);
    saveCustom(list); settings.instrument = cInst; settings.tuningId[cInst] = t.id; save(); editId = null; nameEl.value = '';
    renderTunings(); renderCustomList();
  };
  const io = $<HTMLTextAreaElement>('#c-io');
  $('#c-export').onclick = () => { io.style.display = 'block'; io.value = exportCustom(); io.select(); };
  $('#c-import').onclick = () => {
    if (io.style.display === 'none' || !io.value.trim()) { io.style.display = 'block'; io.value = ''; io.placeholder = L('JSON yapıştır, sonra tekrar "İçe aktar"', 'Paste JSON, then press "Import" again'); io.focus(); return; }
    try { const n = importCustom(io.value); io.value = `${n} ${L('akort eklendi', 'tunings added')}`; renderTunings(); renderCustomList(); } catch { io.value = L('Geçersiz JSON', 'Invalid JSON'); }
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

  // ---------- power switch: off = tuner dimmed, not listening, no chime
  let powered = true;
  const pw = $('#btn-power');
  function paintPower() {
    root.classList.toggle('off', !powered);
    pw.classList.toggle('on', powered);
    pw.title = powered ? L('Tuner açık (kapatmak için tıkla)', 'Tuner on (click to turn off)') : L('Tuner kapalı (açmak için tıkla)', 'Tuner off (click to turn on)');
    pw.setAttribute('aria-label', pw.title);
    pw.setAttribute('aria-pressed', String(powered));
  }
  pw.onclick = () => {
    powered = !powered;
    smoother.reset(); shownCents = 0; lastHeard = 0; lastFreq = 0; chimedIdx = -1; tunedIdx = -1; outSince = 0;
    if (!powered) {
      $('#note').className = 'note idle'; $('#note').textContent = '--'; $('#hz').textContent = '';
      $('#hint').textContent = L('KAPALI', 'OFF'); $('#lvlbar').style.width = '0';
      theme().drawMeter(mctx, SEG_W, 36, { cents: null, tuned: false });
    } else $('#hint').textContent = L('Bir tele vur', 'Pluck a string');
    paintPower();
  };
  paintPower();

  // ---------- main loop
  const theme = () => THEMES[settings.theme] ?? THEMES.pixel;
  function frame(now: number) {
    requestAnimationFrame(frame);
    if (!powered) return;
    if (!input.analyser) { theme().drawMeter(mctx, SEG_W, 36, { cents: null, tuned: false }); return; }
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
      noteEl.className = 'note idle'; noteEl.textContent = '--'; $('#hz').textContent = ''; $('#hint').textContent = settings.chromatic ? L('Bir nota çal', 'Play a note') : locked !== null ? L('', 'Pluck ') + noteLabel(strs()[locked].midi) + L(' teline vur', '') : L('Bir tele vur', 'Pluck a string');
      theme().drawMeter(mctx, SEG_W, 36, { cents: null, tuned: false });
      return;
    }
    shownCents += (m.cents - shownCents) * 0.35;
    const tuned = Math.abs(shownCents) <= TUNED_CENTS;
    const tn = midiToNote(chroma ? shownMidi : strs()[m.index].midi);
    noteEl.className = 'note' + (tuned ? ' tuned' : '');
    noteEl.innerHTML = chroma ? `${tn.name[0]}<small>${tn.name.slice(1)}${tn.octave}</small>` : tn.name.replace('#', '<small>#</small>');
    $('#hz').textContent = `${lastFreq.toFixed(1)} Hz  ${m.cents >= 0 ? '+' : ''}${m.cents.toFixed(0)}c`;
    $('#hint').textContent = tuned ? L('TAMAM!', 'IN TUNE!') : Math.abs(m.cents) > 1000 ? L('OKTAV FARKLI', 'WRONG OCTAVE') : shownCents < 0 ? L('▲ GERDİR', '▲ TUNE UP') : L('▼ GEVŞET', '▼ TUNE DOWN');
    if (!tuned || m.index !== tunedIdx) { tunedIdx = tuned ? m.index : -1; tunedSince = now; }
    if (chimedIdx !== -1 && chimedIdx !== m.index) chimedIdx = -1;
    if (Math.abs(shownCents) > 8) { if (!outSince) outSince = now; if (now - outSince > 300) chimedIdx = -1; } else outSince = 0;
    if (tuned && chimedIdx !== m.index && now - tunedSince > 350 && settings.chime && input.ctx) { chimedIdx = m.index; muteUntil = now + playChime(input.ctx, settings.volume) * 1000 + 300; }
    if (!chroma && tuned && now - tunedSince > 350) { done.add(m.index); [...$('#strings').children][m.index]?.classList.add('done'); }
    theme().drawMeter(mctx, SEG_W, 36, { cents: shownCents, tuned });
  }

  document.documentElement.dataset.theme = settings.theme;
  applyMode();
  renderTunings();
  requestAnimationFrame(frame);
  // Browsers need a gesture for the first mic prompt in some cases; Tauri/WebView2 allows direct start.
  connect(settings.deviceId || undefined);
  if (import.meta.env.DEV) (window as any).__pt = { settings, input }; // test hook
}
