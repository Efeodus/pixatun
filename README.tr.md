# <img src="assets/icon.png" width="36" alt=""> Pixatun

Windows için piksel çizimli gitar ve bas tuner'ı.

[English](README.md)

<img src="docs/tuner.tr.png" width="760" alt="Kalın Mi teli akort ediliyor: ibre 9 cent peste, uygulama Gerdir diyor">

Tuner uygulamalarının çoğu telefonda, birçoğu da Drop C'ye geçmek için reklam izletiyor ya da abonelik istiyor. Pixatun, gitarını zaten bağladığın bilgisayarda duran küçük bir pencere. Bütün tuning'ler ücretsiz, hesap açmak yok, internet de gerekmiyor.

## İndir

[Son sürüme](../../releases/latest) gir, birini seç:

- `Pixatun.exe` kurulum istemez, açman yeterli
- `Pixatun_*_x64-setup.exe` bilgisayara kurar, Başlat menüsüne ekler

Windows 10 ya da 11 ve WebView2 gerekiyor. Windows 11'de WebView2 hazır gelir. Uygulama imzalı olmadığı için SmartScreen ilk açılışta durdurabilir. **Ek bilgi**'ye, sonra **Yine de çalıştır**'a bas.

## Akort

Tuning'i seç, bir tele vur. Pixatun hangi tel olduğunu bulur, germen mi gevşetmen mi gerektiğini söyler. Tel 5 cent'in içinde kalınca kısa bir ses duyarsın.

İki tel birbirine yakınsa ve sürekli karışıyorsa istediğin telin üstüne bas. Artık yalnızca onu dinler.

Hazır olarak 27 gitar, 14 bas tuning'i var: standart, drop, open, DADGAD, 7 ve 8 telli gitar, 5 ve 6 telli bas. 4 ile 9 tel arasında kendi tuning'ini de kaydedebilirsin. Kromatik mod çaldığın notayı gösterir, istersen tek bir nota yazıp ona göre akort edersin.

Köşedeki açma kapama tuşu tuner'ı durdurur, sen çalarken ötmez.

## Akorlar

<img src="docs/chords.tr.png" width="760" alt="Do majör şekillerini gösteren akor ekranı">

Şekiller seçtiğin tuning'e göre hesaplanır. Open tuning'de, 7 tellide ve kendi yaptığın tuning'lerde de işe yarar. Her kök nota için 54 akor türü var. Perde aralığına, barre olup olmamasına ya da içindeki bir notaya göre daraltabilirsin. Şekle tıklayınca sesini duyarsın.

## Seni duymuyorsa

- **Yanlış giriş:** Ayarlar'dan mikrofonunu ya da ses kartını seç.
- **Cihaz açılmıyor:** DAW ya da amfi simülatörü kullanıyor olabilir. O programı kapat, cihazı yeniden seç.
- **Bazı telleri almıyor:** Ayarlar'da otomatik kazancı kapat, kazancı kendin yükselt.
- **Kalın Si oynuyor:** tele bir kez vur, diğer telleri sustur, o tele kilitle.

A4 frekansı 415 ile 466 Hz arasında ayarlanır. Uygulama Türkçe ve İngilizce.

Kaynaktan derlemek için [İngilizce README'ye](README.md#building-it) bak. Hata bulduysan ya da eksik bir tuning varsa [buradan yaz](../../issues).

## Lisans

[MIT](LICENSE). Jersey 10 yazı tipi kendi lisansıyla gelir: [SIL Open Font License](https://openfontlicense.org).
