# Pixel Tuner

A small pixel-art guitar and bass tuner for Windows, built with Tauri 2 and TypeScript.

**English** · [Türkçe](README.tr.md)

<p>
  <img src="docs/tuner.jpg" alt="Tuner screen" width="300">
  <img src="docs/chords.jpg" alt="Chord screen" width="300">
</p>

## Download

Get it from the [latest release](../../releases/latest):

| File | |
|---|---|
| `Pixel.Tuner.exe` | Portable, just run it |
| `Pixel.Tuner_*_x64-setup.exe` | Installer |

Needs Windows 10/11 with WebView2 (preinstalled on Windows 11). The app is not code-signed, so SmartScreen may warn you: choose **More info → Run anyway**.

## Features

- **Tuner:** automatic string detection, tap a string to lock onto it, cent meter, in-tune chime with a quick mute button
- **Tunings:** standard, drop, open, alternative and extended-range tunings for guitar and bass, plus your own (JSON import/export)
- **Chromatic mode:** follow any note, or set a single target note
- **Chords:** 54 chord types on all 12 roots, fingerings computed for the selected tuning, filters by category, notes, position and barre
- **Audio:** choose the input device, automatic or manual input gain, A4 calibration (415–466 Hz)
- **Language:** English and Turkish

## Development

Requires Node 20+, Rust and the Visual Studio C++ Build Tools.

```bash
npm install
npm test             # unit tests (pitch detection, chords)
npm run tauri dev    # run the app
npm run tauri build  # build the exe and installer
```

### Project layout

```
src/
  audio/    microphone input, pitch detection, sounds
  music/    notes, string matching, chord engine
  data/     built-in tunings and settings storage
  ui/       tuner and chord screens
  themes/   pixel theme
src-tauri/  desktop shell
tests/      unit tests
```
