# Kaza Namaz Takibi – Proje Dokümanı

23 Aralık 2026

Kaza Namaz Takibi, doğum tarihinden kişinin tahmini kaza namazı borcunu rekat olarak hesaplayan ve kılındıkça düşen, bilgisayarda ve telefonda çalışan ücretsiz bir web uygulamasıdır. Uygulama her açıldığında ilk görünen şey, o gün kalan borçtur.

## Kapsam

İlk sürüm dört işi yapar: borcu hesaplar, kılınan rekatı düşer, kalanı gösterir, özel günleri yıl yıl listeler.

**İlk sürümde var**

- Doğum tarihinden toplam kaza borcunun hesaplanması
- Kılınan rekatın girilmesi ve kalanın anında güncellenmesi
- Yanlış girişin düzeltilmesi ve silinmesi
- Kandil, bayram ve diğer özel günlerin takvimi; o günlerde kılınan rekatların yıllara göre dökümü
- Bilgisayar tarayıcısında kullanım; telefon ekranına da uyumlu düzen

**İlk sürümde yok**

- Ezan vakti, kıble ve namaz kılınış anlatımı
- Kaza orucu takibi
- App Store ve Google Play yayını (mağazalar geliştirici ücreti alır, bütçe kuralına uymaz)
- Reklam, ücretli üyelik, kullanıcılar arası sıralama

## Borç hesabı

Borç, sorumluluk başlangıcından uygulamanın aktif edildiği güne kadar geçen gün sayısının günlük 20 rekatla çarpılmasıdır. Sonuç bir tahmindir; ekranda da böyle yazılır.

```latex
\text{Borç} = (\text{Toplam gün} - \text{Muaf gün} - \text{Kılınmış gün}) \times 20
```

### Günlük 20 rekat nereden geliyor?

Diyanet’e göre [beş vaktin farzı ile vitir kaza edilir](https://kurul.diyanet.gov.tr/tr/fetva/hangi-namazlar-kaza-edilir/0193c42d-5327-7459-64e7-211baaf5ab8c), sünnetler vakit çıktıktan sonra kaza edilmez.

| Namaz | Rekat |
| --- | --- |
| Sabah farzı | 2 |
| Öğle farzı | 4 |
| İkindi farzı | 4 |
| Akşam farzı | 3 |
| Yatsı farzı | 4 |
| Vitir | 3 |
| **Günlük toplam** | **20** |

Vitri kaza listesine almayan kullanıcı ayarlardan kapatır; günlük toplam 17 olur.

### Sorumluluk hangi yaşta başlıyor?

Kullanıcı ergenliğe girdiği yaşı biliyorsa onu yazar. Bilmiyorsa ihtiyatlı değer kullanılır: [erkekte 12, kadında 9 yaş](https://sorularlaislamiyet.com/kaza-namazi-ve-oruc-borclari-kac-yasindan-itibaren-hesaplanir-kaza-namazi-nasil-kilinir). Seçilebilecek en geç yaş 15’tir.

Yaşlar ilk sürümde miladi takvimle hesaplanır. Hicri yıl daha kısa olduğu için hicri hesapta başlangıç, 12 yaşta yaklaşık 130 gün öne gelir; bu da yaklaşık 2.600 rekat fark eder.

### Hangi günler düşülür?

- **Muaf gün (kadınlar):** Diyanet’e göre [âdet ve lohusalık günlerinde kılınmayan namazlar kaza edilmez](https://dinhizmetleri.diyanet.gov.tr/Documents/FETVALAR-2018.pdf). Kullanıcı ortalama âdet süresini, döngü uzunluğunu ve varsa lohusalık günlerini yazar.
- **Kılınmış gün:** Kullanıcı düzenli namaz kıldığı dönemleri tarih aralığı olarak ekler. Bu alan boş kalırsa hiç kılmamış sayılır.

### Örnek hesap

Doğum tarihi 15.05.2000, aktif etme tarihi 01.01.2027, kılınmış dönem yok:

|  | Erkek, 12 yaş | Kadın, 9 yaş |
| --- | --- | --- |
| Başlangıç | 15.05.2012 | 15.05.2009 |
| Toplam gün | 5.344 | 6.440 |
| Muaf gün | 0 | 1.380 (28 günde 6 gün) |
| Borçlu gün | 5.344 | 5.060 |
| **Toplam borç** | **106.880 rekat** | **101.200 rekat** |

Aktif etme günü hesaba katılmaz. Altı haneli bir sayı genci yıldırabilir; bu yüzden ana ekranda günlük hedef ve tahmini bitiş de gösterilir. Örneğin 106.880 rekat, günde 20 rekatla yaklaşık 14,6 yılda, 40 rekatla 7,3 yılda biter.

## Rekat girişi ve düşme

Her giriş genel borçtan hemen düşer ve yeni kalan aynı ekranda görünür.

```latex
\text{Kalan} = \text{Başlangıç borcu} + \text{Sonradan eklenen} - \text{Kılınan}
```

- **Hızlı giriş:** Sabah 2, Öğle 4, İkindi 4, Akşam 3, Yatsı 4, Vitir 3 düğmeleri. Bir dokunuş bir namaz ekler.
- **Serbest giriş:** Kullanıcı rekat sayısını elle yazar; bu giriş yalnız genel toplamdan düşer.
- **Vakit dökümü:** Hızlı girişler sayesinde “kaç sabah, kaç öğle kaldı” bilgisi de tutulur. Serbest girişler dökümde ayrı satırda gösterilir.
- **Geçmiş tarih:** Kullanıcı unuttuğu günü sonradan girebilir; ileri tarih girilemez.
- **Düzeltme:** Her girişten sonra “Geri al” çıkar. Eski kayıtlar düzenlenebilir veya silinebilir, kalan yeniden hesaplanır.
- **Sınır:** Kalan sıfırın altına inmez. Borç bitince tebrik ekranı açılır.
- **Bilgi değişirse:** Doğum tarihi veya ergenlik yaşı düzeltilince başlangıç borcu yeniden hesaplanır, kılınanlar silinmez.
- **Yeni kaçan namaz:** “Bugün kılamadım” düğmesi seçilen vakti borca ekler. Aktif etme gününden itibaren kaçan namazlar böylece kalana yansır.

## Özel günler

Özel günde girilen rekat genel borçtan bir kez düşer, ayrıca o günün adıyla ve yılıyla listelenir. Kullanıcı ek bir şey yapmaz; uygulama tarihe bakıp kaydı eşleştirir.

- **Yıl yıl liste:** Kullanıcı yılı seçer, o yılın özel günlerini ve her birinde kıldığı rekatı görür. Altta yıl toplamı yer alır.
- **Gün karşılaştırma:** Bir güne dokununca aynı günün önceki yılları açılır, örneğin Kadir Gecesi 2027, 2028, 2029.
- **Kandil geceleri:** Kandil akşam başladığı için kayıt, takvim gününden ertesi sabah 05.00’e kadar o kandile yazılır.
- **Boş günler:** Giriş yapılmayan özel gün “0 rekat” olarak görünür, eleştirel bir ifade kullanılmaz.

### 2027 takvimi

| Tarih | Gün | Özel gün |
| --- | --- | --- |
| 4 Ocak | Pazartesi | Miraç Kandili |
| 22 Ocak | Cuma | Berat Kandili |
| 8 Şubat | Pazartesi | Ramazan başlangıcı |
| 5 Mart | Cuma | Kadir Gecesi |
| 9–11 Mart | Salı–Perşembe | Ramazan Bayramı |
| 16–19 Mayıs | Pazar–Çarşamba | Kurban Bayramı |
| 6 Haziran | Pazar | Hicri yılbaşı |
| 15 Haziran | Salı | Aşure Günü |
| 13 Ağustos | Cuma | Mevlid Kandili |
| 2 Aralık | Perşembe | Regaip Kandili |
| 24 Aralık | Cuma | Miraç Kandili |

Tarihler, Diyanet takvimini aktaran [İslam ve İhsan listesinden](https://www.islamveihsan.com/2027-dini-gunler.md) alındı. Diyanet’in kendi sayfası bu çalışma sırasında açılmadı; yayından önce tarihler oradan teyit edilmeli.

2027’de Miraç Kandili iki kez var. Bu yüzden özel gün “ad + yıl” ile değil, tarihiyle kaydedilir. Yeni yılın tarihleri, Diyanet takvimi yayımlayınca yılda bir kez elle eklenir.

## Ekranlar

Uygulama bir kurulum akışı ve dört ana ekrandan oluşur. Ana ekranlar arasında bilgisayarda soldaki, telefonda alttaki menüyle geçilir.

| Ekran | Kullanıcı ne görür, ne yapar |
| --- | --- |
| Kurulum (ilk açılış) | Doğum tarihi, cinsiyet, ergenlik yaşı, varsa kılınmış dönemler. Sonunda hesaplanan borç ve hesabın açıklaması |
| Bugün (ana ekran) | En üstte büyük rakamla **kalan rekat**. Altında ilerleme halkası, bugün kılınan, hızlı giriş düğmeleri ve sıradaki özel gün |
| Geçmiş | Gün gün girişler, aylık toplamlar, düzenleme ve silme |
| Özel Günler | Yıl seçici, o yılın günleri ve kılınan rekatlar, yıl toplamı |
| Ayarlar | Bilgileri düzeltme, vitir seçimi, günlük hedef, yedek alma, verilerimi sil |

## Tasarım

Açık zemin üzerinde canlı renkler, büyük rakamlar ve hem geniş ekranda hem telefonda rahat bir düzen. Cami silueti, altın varak ve koyu yeşil gibi alışılmış kalıplar kullanılmaz.

| Renk | Kod | Nerede |
| --- | --- | --- |
| Buz beyazı | #F6FDFB | Zemin |
| Turkuaz | #19C9B5 | Ana düğmeler, ilerleme halkası |
| Mercan | #FF7A66 | Özel gün kartları |
| Güneş sarısı | #FFD24A | Kutlama, hedef tamamlandı |
| Gökyüzü mavisi | #8FD3FF | İkincil kartlar, grafikler |
| Gece laciverti | #12343B | Bütün yazılar |

- **Okunurluk:** Canlı renklerin üzerinde beyaz değil lacivert yazı kullanılır. Lacivert bu renklerin hepsinde en az 5,2:1 kontrast verir; beyaz ise en fazla 2,6:1’de kalır.
- **Yazı tipi:** Türkçe karakterleri tam olan, ücretsiz ve yuvarlak hatlı bir yazı tipi; önerilen Nunito.
- **Hareket:** Giriş yapınca rakam akarak azalır, halka dolar. Animasyon kısa sürer ve cihazında hareketi azaltan kullanıcıda kapanır.
- **Dil:** Samimi ve teşvik edici: “4 rekat daha tamam, eline sağlık.” Suçlayan veya korkutan cümle yazılmaz.

## Ücretsiz teknik altyapı

Önerilen altyapı Cloudflare’dir: ekranlar, sunucu kodu ve veritabanı tek hesapta, aylık ücret olmadan çalışır.

Sistemin parçaları (uygulama cihazda çalışır, bulut yalnız yedek içindir):

- **Ekranlar (frontend):** Kullanıcının bilgisayarında veya telefonunda çalışır, borcu hesaplar, internetsiz de açılır.
- **Cihaz deposu:** Bütün kayıtlar önce buraya yazılır, üyelik gerekmez.
- **Workers (backend):** Site dosyalarını sunar. Yedek açılırsa kimliği doğrular, kaydı alır ve verir.
- **D1 (veritabanı):** Yedeklenen kayıtları saklar, herkes yalnız kendi kaydını görür.
- **Google ile giriş:** Yalnız bulut yedeği açılırsa kullanılır.
- **GitHub:** Kodun saklandığı ve Cloudflare'e gönderildiği yer.

Uygulama bir PWA’dır: internet sitesi olarak açılır, bilgisayara ve telefona uygulama gibi eklenir, mağaza gerekmez. Adres olarak ücretsiz `workers.dev` alt adresi kullanılır; özel alan adı istenirse yıllık ücreti olur.

### Ücretsiz planın sınırları

| Parça | Ücretsiz sınır |
| --- | --- |
| [Workers](https://developers.cloudflare.com/workers/platform/pricing/) (sunucu kodu) | Günde 100.000 istek |
| Site dosyaları | Sınırsız |
| [D1](https://developers.cloudflare.com/d1/platform/pricing/) (veritabanı) | Günde 5 milyon satır okuma, 100.000 satır yazma, 5 GB alan |

Veritabanının günlük sınırı dolarsa fatura çıkmaz; yedekleme ertesi güne kadar durur (sınır 00.00 UTC’de, Türkiye’de 03.00’te sıfırlanır). Kayıtlar önce cihaza yazıldığı için kullanıcı giriş yapmaya devam eder.

**Alternatif: Supabase.** Hazır üyelik sistemi vardır ve kurulumu kolaydır. Ancak [ücretsiz proje bir hafta kullanılmazsa durdurulur](https://supabase.com/pricing.md) ve en fazla iki aktif proje açılabilir. Yeni açılan, az kullanıcılı bir uygulama için risklidir.

## Veritabanı

Beş tablo yeterlidir. Aynı yapı hem cihazda hem bulut yedeğinde kullanılır.

| Tablo | Ne tutar | Başlıca alanlar |
| --- | --- | --- |
| `kullanici` | Yedek açan kişinin hesabı | kimlik, Google kimliği, oluşturma tarihi, rıza tarihi |
| `profil` | Hesaplama bilgileri | doğum tarihi, cinsiyet, ergenlik yaşı, vitir dahil mi, âdet ve döngü günü, lohusalık günü, aktif etme tarihi, günlük hedef |
| `kilinmis_donem` | Düzenli namaz kılınan aralıklar | başlangıç, bitiş |
| `kayit` | Kılınan veya borca eklenen rekat | tarih, saat, rekat, vakit (boş olabilir), tür (kılındı / eklendi), özel gün |
| `ozel_gun` | Herkese ortak takvim | ad, başlangıç, bitiş, kandil mi |

Kalan rekat ayrı bir alan olarak saklanmaz, her seferinde kayıtlardan hesaplanır. Böylece düzeltme ve silmelerde toplam bozulmaz. Bir kayıt özel güne bağlı olsa da tek satırdır; borçtan iki kez düşmez.

## Gizlilik ve KVKK

Namaz kaydı dini inancı, âdet bilgisi sağlığı gösterir. İkisi de KVKK’da [özel nitelikli veri](https://www.kvkk.gov.tr/Icerik/8364/Ozel-Nitelikli-Kisisel-Verilerin-Islenme-Sartlari) kapsamında ele alınmalıdır. Bu yüzden veriler varsayılan olarak kullanılan cihazda kalır.

- **Bulut yedeği kapalı başlar.** Kullanıcı açmak isterse önce aydınlatma metnini okur, sonra ayrı bir kutuyla açık rıza verir.
- **Yurt dışı aktarımı:** Cloudflare’in sunucuları yurt dışında olabilir. 2024’te değişen kurallarda açık rıza tek başına yeterli olmayabilir; bulut yedeği yayına girmeden bir KVKK uzmanına danışılmalı.
- **18 yaş altı:** Hedef kitle genç olduğu için bulut yedeğinde yaş sorulur; veli onayının nasıl alınacağı aynı danışmada netleşir.
- **Silme ve indirme:** “Verilerimi sil” cihazdaki ve buluttaki kaydı kalıcı siler. “Yedek indir” kayıtları dosya olarak verir.
- **Takip yok:** Reklam çerezi ve reklam takibi kullanılmaz.
- **Uyarı:** Yedeksiz kullanımda cihaz değişirse veya tarayıcı verisi silinirse kayıt kaybolur. Uygulama bunu kurulumda söyler ve ayda bir yedek almayı hatırlatır.

## Yapım aşamaları

Her aşama kullanılabilir bir sonuçla biter ve onaydan sonra bir sonrakine geçilir.

1. **Tasarım:** Beş ekranın görsel taslağı hazırlanır, renkler ve metinler onaylanır.
2. **Çekirdek uygulama:** Kurulum, borç hesabı, rekat girişi ve geçmiş bilgisayarda çalışır, telefon genişliğinde de denenir.
3. **Özel günler:** 2027 takvimi, yıl yıl liste ve yıl karşılaştırması eklenir.
4. **Deneme yayını:** Ücretsiz adreste küçük bir grup kullanır, hatalar düzeltilir.
5. **Bulut yedeği:** KVKK danışmasından sonra Google girişi ve veritabanı açılır.

### Kabul testleri

- [ ] 15.05.2000 doğumlu erkek, 12 yaş, 01.01.2027 aktif etme: borç 106.880 rekat çıkar
- [ ] Aynı bilgilerle vitir kapatılınca borç 90.848 rekat olur
- [ ] 4 rekat girilince kalan 106.876 olur; “Geri al” ile 106.880’e döner
- [ ] 5 Mart 2027’de girilen 20 rekat hem borçtan bir kez düşer hem Kadir Gecesi 2027’de görünür
- [ ] 6 Mart 2027 saat 02.00’deki giriş de Kadir Gecesi’ne yazılır
- [ ] 4 Ocak ve 24 Aralık 2027 Miraç kandilleri ayrı satırlarda durur
- [ ] İnternet kapalıyken uygulama açılır ve giriş kaydedilir
- [ ] Uygulama kapatılıp açılınca kalan rekat aynı kalır
- [ ] “Bugün kılamadım” ile öğle seçilince kalan 4 rekat artar

## Kesinleşen kararlar

- **Ergenlik yaşı:** Kullanıcı kendi yaşını bilmiyorsa erkekte 12, kadında 9 alınır.
- **Kaçan namazlar:** Aktif etme gününden itibaren kılınamayan namazlar borca eklenir.
- **Kullanım yeri:** İlk kullanım bilgisayarda olur, ekranlar baştan telefona uyumlu yapılır. Mobile geçerken kayıtlar yedek dosyasıyla veya bulut yedeğiyle taşınır.

## Karar bekleyen konular

Doküman önerilen seçeneklere göre yazıldı. Farklı bir karar ilgili bölümü değiştirir.

| Konu | Öneri | Diğer seçenek |
| --- | --- | --- |
| Yaş hesabı | Miladi | Hicri |
| Vitir | Açık gelir, kapatılabilir | Hiç katılmaz |
| Verinin yeri | Cihazda, bulut isteğe bağlı | Baştan zorunlu üyelik |
| Ramazan ayı | Yalnız başlangıç günü listede | 29–30 günün tamamı ayrı dönem |

Hesap kuralları yayından önce bir müftülüğe veya Diyanet’in Alo 190 fetva hattına danışılarak onaylanmalı.

## Claude Code için çalışma notları

- **Tasarım kaynağı:** `Kaza_Namaz_Takibi_Tasarim.html` beş ekranın onay bekleyen taslağıdır. Renk, yerleşim ve metinler buradan alınır; içindeki rekat sayıları ve 5 Mart 2027 tarihi örnektir, uygulamaya taşınmaz.
- **Çelişki olursa** bu doküman geçerlidir. Örneğin taslakta kılınmış süre gün sayısıdır, uygulamada tarih aralığı olmalıdır.
- **Sıra:** Önce 2. aşama (çekirdek uygulama), sonra 3. aşama (özel günler). Her aşamanın sonunda durulur ve onay beklenir.
- **İlk sürümde sunucu yoktur:** 2. ve 3. aşamada veriler yalnız cihaz deposunda tutulur. Workers, D1 ve Google girişi 5. aşamaya kadar kurulmaz.
- **Onay gerektirenler:** Yayına alma, silme, alan adı ayarı ve ücretli işlem. Şifre ve API anahtarı koda yazılmaz.
- **Kullanıcı kod bilmiyor:** Açıklamalar Türkçe ve sade yapılır, her adımda nasıl kontrol edileceği yazılır.
- **Bitti sayılması için** ilgili kabul testleri çalıştırılıp sonucu gösterilir.

## Kaynaklar

- [Diyanet Din İşleri Yüksek Kurulu: Hangi namazlar kaza edilir?](https://kurul.diyanet.gov.tr/tr/fetva/hangi-namazlar-kaza-edilir/0193c42d-5327-7459-64e7-211baaf5ab8c)
- [Diyanet: Fetvalar (2018)](https://dinhizmetleri.diyanet.gov.tr/Documents/FETVALAR-2018.pdf)
- [Sorularla İslamiyet: Kaza borçları kaç yaşından itibaren hesaplanır?](https://sorularlaislamiyet.com/kaza-namazi-ve-oruc-borclari-kac-yasindan-itibaren-hesaplanir-kaza-namazi-nasil-kilinir)
- [İslam ve İhsan: 2027 dini günler](https://www.islamveihsan.com/2027-dini-gunler.md)
- [KVKK: Özel nitelikli kişisel verilerin işlenme şartları](https://www.kvkk.gov.tr/Icerik/8364/Ozel-Nitelikli-Kisisel-Verilerin-Islenme-Sartlari)
- [Cloudflare Workers fiyatları](https://developers.cloudflare.com/workers/platform/pricing/) ve [D1 fiyatları](https://developers.cloudflare.com/d1/platform/pricing/)
- [Supabase fiyatları](https://supabase.com/pricing.md)
