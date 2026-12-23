# Uygulamayı açma ve kontrol etme

## Açma

1. Dosya Gezgini'nde `C:\Users\USER\PycharmProjects\Kaza-Namazi-Takip-Programı\uygulama` klasörüne gir.
2. `index.html` dosyasına çift tıkla. Tarayıcında açılır. İnternet gerekmez.
3. Hep aynı tarayıcıyı kullan. Kayıtlar o tarayıcıda durur; gizli pencerede açma.

## Kontrol (deneme modu)

Deneme modu bugünü 01.01.2027 sayar ve kayıtları gerçek kayıtlarından ayrı tutar.
Açmak için: `index.html` açıkken adres çubuğunun sonuna `?tarih=2027-01-01` ekle ve Enter'a bas.
Sayfanın üstünde sarı "Deneme modu" yazısını görmelisin.

| Adım | Yapılacak | Görmen gereken |
| --- | --- | --- |
| 1 | Doğum tarihi 15.05.2000, Erkek, 12 | Borç 106.880 |
| 2 | "Takibe başla" | Kalan 106.880 |
| 3 | "Öğle" düğmesi | 106.876 |
| 4 | "Geri al" | 106.880 |
| 5 | "Bugün kılamadım", sonra "Öğle" | 106.884 |
| 6 | "Geri al" | 106.880 |
| 7 | Ayarlar > Vitir: Kapalı, sonra Bugün | 90.848 |
| 8 | Vitiri tekrar aç, "Öğle"ye bas, sekmeyi kapat, aynı adresi yeniden aç | 106.876 |
| 9 | Wi-Fi'yi kapat, sayfayı yenile, "Öğle"ye bas | Açılır, 106.872 |
| 10 | Geçmiş > Düzenle > Sil | Kalan yeniden 4 artar |
| 11 | Ayarlar > Yedek indir | İndirilenler klasörüne bir dosya gelir |
| 12 | Ayarlar > Verilerimi sil | Kurulum ekranı açılır |

## Özel günleri kontrol etme

Her satır için önce Ayarlar > Verilerimi sil yap (deneme modunda yalnız deneme kayıtları silinir).
Sonra adresin sonunu yazılan şekilde değiştir, Enter'a bas ve kurulumu 15.05.2000, Erkek, 12 ile tamamla.

| Adresin sonu | Yapılacak | Görmen gereken |
| --- | --- | --- |
| `?tarih=2027-03-05` | Elle 20 yaz, "Kıldım, düş" | Kalan 20 azalır; "Bu gece Kadir Gecesi" kartında 20 |
| (aynı) | Özel Günler | Kadir Gecesi 20 rekat, yıl toplamı 20 |
| `?tarih=2027-03-06&saat=02:00` | Elle 20 yaz, "Kıldım, düş" | Özel Günler'de Kadir Gecesi 20 rekat |
| `?tarih=2027-03-06&saat=06:00` | Elle 20 yaz, "Kıldım, düş" | Kadir Gecesi 0 rekat (gece bitti) |
| `?tarih=2027-12-24` | Özel Günler | Biri 4 Ocak, biri 24 Aralık iki ayrı Miraç Kandili |

`saat=` yalnız deneme modunda çalışır.

## Telefon genişliğinde bakma

Sayfa açıkken F12'ye bas, sonra Ctrl+Shift+M (Edge ve Chrome). Menü alta geçmeli.
Kapatmak için F12'ye tekrar bas.

## Gerçek kullanım

Adresin sonundaki `?tarih=...` kısmını silip Enter'a bas ve kendi bilgilerini gir.

## Hesap sistemini bilgisayarda deneme

Hesaplar `index.html` dosyasına çift tıklayınca çalışmaz; küçük bir yerel sunucu gerekir.
Proje klasöründe PowerShell açıp sırayla çalıştır (ilk komut yalnız ilk seferde gerekir):

```powershell
npx.cmd wrangler@4.177.0 d1 execute kaza-takip --local --file sunucu/sema.sql
```

```powershell
npx.cmd wrangler@4.177.0 dev --ip 127.0.0.1 --port 8787
```

Sonra tarayıcıda http://127.0.0.1:8787 adresini aç. Kapatmak için PowerShell'de Ctrl+C.
Buradaki hesaplar yalnız bu bilgisayardadır; yayındaki siteyi etkilemez.
