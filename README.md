# Pixel Tuner

Gitar ve bas için pixel art temalı, hafif bir Windows akort uygulaması (Tauri 2 + TypeScript).

## İndirme
[Releases](../../releases/latest) sayfasından indir:
- `Pixel.Tuner.exe`: kurulum gerektirmez, doğrudan çalışır.
- `Pixel.Tuner_..._x64-setup.exe`: kurulum dosyası.

Windows 10/11 ve WebView2 gerekir (Windows 11'de hazır gelir). Uygulama imzalı olmadığı için SmartScreen uyarı verebilir.

## Özellikler
- Popüler, open, alternatif ve geniş menzil tuning'leri, custom tuning ekleme (JSON içe/dışa aktarma)
- Tek tele kilitlenme, kromatik mod ve tek hedef nota
- Akor ekranı: 12 kök, 54 akor tipi, seçili tuning'e göre hesaplanan şekiller ve filtreler (barre dahil)
- Ses giriş cihazı seçimi, giriş kazancı, A4 kalibrasyonu, doğru akort sesi, referans ses

## Geliştirme
Node 20+, Rust ve Visual Studio C++ Build Tools gerekir.

```
npm install
npm run test
npm run tauri dev
npm run tauri build
```
