# Ekrandan Çeviri Uygulaması - Plan

## 1. Amaç
Ekrandaki yabancı dilde bir yazının etrafına kutu çizilir, yazı Türkçeye çevrilir. Gerekli görülenler Google Drive klasörüne kaydedilir.

## 2. Kararlar

| Konu | Karar |
|---|---|
| Seçme | Kısayola basıp fareyle kutu çizme |
| Yazıyı okuma | Windows'un kendi yazı tanıma (OCR) özelliği, ücretsiz |
| Çeviri | Argos Translate: ücretsiz, bilgisayarda internetsiz çalışır |
| Kayıt yeri | Google Drive klasörü |
| Kayıt | Yalnızca **Kaydet** denirse. Kayıtlar sonradan silinebilir |
| Kayıt içeriği | Asıl metin + Türkçe çeviri + tarih |
| Sınır | Bir seferde en fazla 1000 kelime |
| Bilgisayar / dil | Windows / Python |

## 3. Kullanım
1. Uygulama açılır ve saatin yanındaki simgede bekler.
2. `Ctrl+Shift+C` tuşlarına basılır (değiştirilebilir).
3. Ekran hafifçe kararır, fareyle kutu çizilir. `Esc` vazgeçer.
4. Sonuç penceresinde asıl metin ve çeviri görünür.
5. Düğmeler: **Kaydet**, **Kopyala**, **Sil** (kaydetmeden kapatır).
6. Simgeden **Kayıtlar** açılır; gereksiz görülen eski kayıtlar silinir.

## 4. Parçalar

| Dosya | Görevi | Kütüphane |
|---|---|---|
| `main.py` | Uygulamayı başlatır, saat yanındaki simge | PySide6 |
| `kisayol.py` | Her yerde çalışan kısayol | pynput |
| `secim.py` | Kutu çizdirir, görüntüyü alır | PySide6 |
| `okuma.py` | Görüntüdeki yazıyı okur | winocr |
| `ceviri.py` | Yazıyı Türkçeye çevirir | argostranslate |
| `sonuc.py` | Sonuç penceresi | PySide6 |
| `kayit.py` | Kaydeder, listeler, siler | Python'un kendisi |
| `kayitlar_penceresi.py` | Eski kayıtları gösterir | PySide6 |
| `ayarlar.py` | Kısayol, klasör ve kaynak dil | Python'un kendisi |

## 5. Kayıt ve silme
- Google Drive'ın bilgisayar uygulaması kurulur. Drive içinde `Ceviriler` klasörü açılır ve yolu ayarlardan seçilir. Dosyalar kendiliğinden buluta yedeklenir.
- Her kayıt ayrı bir `.md` dosyasıdır, örneğin `2026-12-26_14-32.md`. Böylece tek kayıt kolayca silinir.
- Silmeden önce "Emin misiniz?" sorulur. Silinen dosya Drive'ın çöp kutusundan bir süre geri alınabilir.

## 6. Bilinmesi gerekenler
- Argos çevirisi ücretli servisler kadar iyi değildir. Özellikle uzun ve karmaşık cümlelerde hata olabilir.
- Kaynak dil ayarlardan seçilir (başlangıçta İngilizce). İngilizce dışındaki diller İngilizce üzerinden çevrilebilir ve kalite daha da düşer.
- Windows OCR için okunacak dilin Windows'ta yüklü olması gerekir.
- İlk kurulumda dil paketleri indirilir (internet gerekir), sonrasında internetsiz çalışır.
- Kalite yetmezse yalnızca `ceviri.py` değiştirilerek başka bir servise (ör. DeepL) geçilebilir. DeepL'in ücretsiz planının güncel durumu kesin değil; o zaman kendi sitesinden kontrol edilmeli.

## 7. Yapım aşamaları

| Aşama | İş | Bitti sayılması için |
|---|---|---|
| 1 | Kutu çizme ve görüntü alma | Seçilen alan resim olarak doğru alınıyor |
| 2 | Yazıyı okuma ve çeviri | Örnek paragraf çevriliyor, kalite beğeniliyor |
| 3 | Sonuç penceresi ve kayıt | Kaydet denince Drive klasörüne yazılıyor |
| 4 | Kayıt listesi ve silme | Seçilen kayıt onay sonrası siliniyor |
| 5 | Kısayol, simge, ayarlar, hata mesajları | Başka programdayken kısayol çalışıyor |
| 6 | `.exe` yapma (PyInstaller) | Python açmadan çift tıkla çalışıyor |

## 8. Dikkat edilecekler
- Ekran ölçeği %125 veya %150 ise kutunun yeri kayabilir; 1. aşamada denenmeli.
- İki ekran varsa ikisinde de denenmeli.
- Bazı korumalı videolar ekran görüntüsünde siyah çıkar.
- 1000 kelimeyi aşan seçimde "Daha küçük bir alan seçin" uyarısı çıkar.

## Claude Code'a başlarken
> `ceviri-uygulamasi/plan.md` dosyasını oku ve 1. aşamayı yap. Bitince nasıl deneyeceğimi söyle.
