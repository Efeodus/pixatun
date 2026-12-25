# <img src="assets/icon.png" width="36" alt=""> Pixatun

A guitar and bass tuner for your Windows desktop, drawn in pixels.

[Türkçe](README.tr.md)

<img src="docs/tuner.png" width="760" alt="Tuning the low E string: the needle sits 9 cents flat and the app says Tighten">

Most tuner apps live on your phone, and a lot of them put ads or a subscription between you and Drop C. Pixatun is one small window on the computer you already plug your guitar into. Every tuning is free, there is no account, and it works offline.

## Download

Go to the [latest release](../../releases/latest) and take one of these:

- `Pixatun.exe` runs as is, no install
- `Pixatun_*_x64-setup.exe` installs it with a Start menu entry

You need Windows 10 or 11 with WebView2, which Windows 11 already has. The app isn't code-signed, so SmartScreen may stop it the first time. Click **More info**, then **Run anyway**.

## Tuning

Pick a tuning and pluck a string. Pixatun works out which one it is and tells you to tighten or loosen it. The chime plays once the string stays within 5 cents.

If two strings are close and it keeps jumping between them, press the string you want. It will then listen for that one only.

There are 27 guitar tunings and 14 bass tunings built in: standard, drop, open, DADGAD, 7 and 8 string guitar, 5 and 6 string bass. You can save your own with 4 to 9 strings. Chromatic mode shows whatever note you play, or holds you to a single note you type in.

The power button in the corner stops the tuner, so it doesn't chime while you play.

## Chords

<img src="docs/chords.png" width="760" alt="Chord screen showing shapes for C major">

The shapes are worked out from the tuning you choose, so they also fit open tunings, 7 strings and tunings you made yourself. There are 54 chord types on every root. Narrow them down by fret range, barre or no barre, or a note the chord has to contain. Click a shape to hear it.

## If it can't hear you

- **Wrong input:** choose your microphone or audio interface in Settings.
- **The device won't open:** a DAW or amp sim may be holding it. Close that program and select the device again.
- **Some strings don't register:** turn off automatic gain in Settings and raise the gain yourself.
- **Low B is jumpy:** pluck it once, mute the other strings, and lock onto it.

A4 can be set anywhere from 415 to 466 Hz. The app is in English and Turkish.

## Building it

You need Node 20 or newer, Rust, and the Visual Studio C++ Build Tools.

```bash
npm install
npm run tauri dev    # run it
npm test             # pitch detection and chord tests
npm run tauri build  # exe and installer
```

It's a [Tauri 2](https://tauri.app) app in plain TypeScript. Pitch detection uses [pitchy](https://github.com/ianprime0509/pitchy), and the lettering is [Jersey 10](https://fonts.google.com/specimen/Jersey+10). The code is in `src/`: `audio` listens, `music` knows notes and chords, `ui` draws the screens.

Found a bug or missing a tuning? [Open an issue](../../issues).

## License

[MIT](LICENSE). The Jersey 10 font has its own license, the [SIL Open Font License](https://openfontlicense.org).
