/* Ekranlar ve düğmeler. */
(function () {
  'use strict';

  var H = window.Hesap, D = window.Depo, T = window.Takvim, G = window.Giris;
  var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  var GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

  /* Deneme modu: index.html?tarih=2027-01-01 — bugünü o tarih sayar, kayıtları ayrı tutar. */
  var sahte = new URLSearchParams(location.search).get('tarih');
  if (sahte && isNaN(H.gunNo(sahte))) sahte = null;
  // Deneme modunda saat de verilebilir: &saat=02:00
  var sahteSaat = sahte ? new URLSearchParams(location.search).get('saat') : null;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(sahteSaat || '')) sahteSaat = null;
  var ANAHTAR = sahte ? 'kaza-deneme' : 'kaza-takip';

  /* Web adresinden açılınca hesap gerekir. Dosyadan açınca ve deneme modunda yoktur. */
  var hesapli = location.protocol !== 'file:' && !sahte;
  var kullanici = null;       // giriş yapan kullanıcı adı
  var misafir = false;        // web'de kayıt olmadan kullanım
  var gonderilemedi = false;  // son eşitleme başarısız mı
  var gonderiliyor = false, degisim = 0, catismaAcik = false;

  var veri = D.bos();
  var bozuk = false;      // saklanan veri okunamadıysa üstüne yazmayız
  var yazilamadi = false;
  var ekran = 'bugun';
  var mod = 'kildim';
  var secilenTarih = null; // null: bugün
  var sonId = null, sonMesaj = '';
  var acikGun = null, gosterilenGun = 30;
  var secilenYil = null, secilenOzel = null; // Özel Günler ekranı
  var eskiHalka = null, eskiKalan = null, eskiYuzde = null, sayac = 0;

  var $ = function (s, k) { return (k || document).querySelector(s); };
  var ekranEl = $('#ekran'), pencere = $('#pencere');

  /* ---------- yardımcılar ---------- */
  function iki(n) { return (n < 10 ? '0' : '') + n; }
  function bugun() {
    if (sahte) return sahte;
    var d = new Date();
    return d.getFullYear() + '-' + iki(d.getMonth() + 1) + '-' + iki(d.getDate());
  }
  function simdiSaat() { if (sahteSaat) return sahteSaat; var d = new Date(); return iki(d.getHours()) + ':' + iki(d.getMinutes()); }
  function sayi(n) { return Math.round(n).toLocaleString('tr-TR'); }
  function tarihYaz(iso, gunAdi) {
    var p = iso.split('-');
    var y = +p[2] + ' ' + AYLAR[p[1] - 1] + ' ' + p[0];
    return gunAdi ? y + ', ' + GUNLER[new Date(Date.UTC(+p[0], p[1] - 1, +p[2])).getUTCDay()] : y;
  }
  function yeniId() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }
  function tamSayi(metin) { return /^\d+$/.test(String(metin).trim()) ? Number(metin) : NaN; }
  function duyur(m) { $('#duyuru').textContent = m; }
  function ozet() { return H.ozet(veri.profil, veri.donemler, veri.kayitlar); }

  /* ---------- saklama ---------- */
  function oku() {
    bozuk = false;
    try {
      var ham = localStorage.getItem(ANAHTAR);
      veri = ham ? D.denetle(JSON.parse(ham)) : D.bos();
    } catch (e) {
      veri = D.bos();
      bozuk = true;
    }
  }
  function sakla() {
    try {
      localStorage.setItem(ANAHTAR, JSON.stringify(veri));
      yazilamadi = false;
    } catch (e) {
      yazilamadi = true;
    }
  }
  function yaz() {
    sakla();
    if (kullanici) {
      degisim++;
      esYaz({ surum: esOku().surum, kirli: true });
      gonder();
    }
  }

  /* ---------- hesap ve eşitleme ---------- */
  function esAnahtar() { return 'kaza-es:' + kullanici; }
  function esOku() {
    try { return JSON.parse(localStorage.getItem(esAnahtar())) || { surum: 0, kirli: false }; }
    catch (e) { return { surum: 0, kirli: false }; }
  }
  function esYaz(es) { try { localStorage.setItem(esAnahtar(), JSON.stringify(es)); } catch (e) { yazilamadi = true; } }

  function gonder() {
    if (!kullanici || gonderiliyor || catismaAcik || !esOku().kirli) return;
    var kim = kullanici, no = degisim;
    gonderiliyor = true;
    G.istek('PUT', 'veri', { surum: esOku().surum, veri: veri }).then(function (y) {
      gonderiliyor = false;
      if (kullanici !== kim) return;
      var onceki = gonderilemedi;
      gonderilemedi = y.durum !== 200;
      if (y.durum === 200) {
        esYaz({ surum: y.veri.surum, kirli: degisim !== no });
        if (degisim !== no) gonder();
      } else if (y.durum === 409) esitle();
      else if (y.durum === 401) oturumBitti();
      if (onceki !== gonderilemedi) cizUyarilar();
    });
  }

  function sunucudanAl(s) {
    try { veri = D.denetle(s.veri); } catch (e) { uyar('Kayıtlar okunamadı', 'Sunucudaki kayıtlar bozuk görünüyor; bu cihazdakilere dokunulmadı.'); return; }
    bozuk = false; sonId = null;
    sakla();
    esYaz({ surum: s.surum, kirli: false });
    ciz();
  }

  function esitle() {
    if (!kullanici) return;
    var kim = kullanici;
    G.istek('GET', 'veri').then(function (y) {
      if (kullanici !== kim) return;
      if (y.durum === 401) return oturumBitti();
      if (y.durum !== 200) { gonderilemedi = true; cizUyarilar(); return; }
      gonderilemedi = false;
      var s = y.veri, es = esOku();
      if (es.kirli) {
        if (s.surum === es.surum) return gonder();
        catismaAcik = true;
        pencereAc('<h2>İki cihazda farklı kayıt var</h2><p>Bu cihazda gönderilmemiş değişiklikler var, başka bir cihazdan da değişiklik yapılmış. Hangisi kalsın?</p>' +
          '<div class="satir"><button class="turkuaz" name="s" value="sunucu">Diğer cihazdaki</button><button class="cerceve" name="s" value="cihaz">Bu cihazdaki</button></div>',
          function (f, secim) {
            catismaAcik = false;
            if (secim === 'cihaz') { esYaz({ surum: s.surum, kirli: true }); gonder(); }
            else if (s.veri) sunucudanAl(s);
            else { esYaz({ surum: 0, kirli: false }); veri = D.bos(); sakla(); ciz(); }
          });
      } else if (s.veri) {
        if (s.surum !== es.surum || !veri.profil) sunucudanAl(s);
      } else {
        cihazdakiniSor();
      }
    });
  }

  /* Hesap boşsa ve bu cihazda hesapsız girilmiş kayıt varsa aktarmayı önerir. */
  function cihazdakiniSor() {
    var eski = null;
    try { eski = D.denetle(JSON.parse(localStorage.getItem('kaza-takip'))); } catch (e) { return; }
    if (!eski || !eski.profil || veri.profil) return;
    onayla('Eski kayıtların aktarılsın mı?', 'Bu cihazda hesapsız girilmiş ' + sayi(eski.kayitlar.length) + ' kayıt var. Senin değilse “Vazgeç”e bas.', 'Hesabıma aktar', function () {
      veri = eski; yaz(); localStorage.removeItem('kaza-takip'); ciz();
    });
  }

  /* Önce eski yöntem (her tarayıcıda izin istemez), olmazsa pano izni. */
  function kopyala(metin, sonuc) {
    var kutu = document.createElement('textarea');
    kutu.value = metin;
    kutu.readOnly = true;
    kutu.className = 'gizli';
    (pencere.open ? pencere : document.body).appendChild(kutu); // açık pencerenin dışındaki kutu seçilemez
    kutu.select();
    kutu.setSelectionRange(0, metin.length);
    var oldu = false;
    try { oldu = document.execCommand('copy'); } catch (e) { oldu = false; }
    kutu.remove();
    if (oldu) return sonuc(true);
    if (!navigator.clipboard) return sonuc(false);
    navigator.clipboard.writeText(metin).then(function () { sonuc(true); }, function () { sonuc(false); });
  }

  function dosyaIndir(ad, icerik, tur) {
    var url = URL.createObjectURL(new Blob([icerik], { type: tur }));
    var a = document.createElement('a');
    a.href = url;
    a.download = ad;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* Kurtarma kodu yalnız bu pencerede görünür; sunucu da saklamaz. */
  function kodGoster(kod, sonra) {
    pencereAc('<h2>Kurtarma kodun</h2><p>Şifreni unutursan hesabına <b>yalnız bu kodla</b> dönebilirsin. Şimdi bir yere yaz; bir daha gösterilmeyecek.</p>' +
      '<div class="kod">' + kod + '</div><div class="satir"><button type="button" class="cerceve" id="kopyala">Kopyala</button><button type="button" class="cerceve" id="kod-indir">Dosya olarak indir</button><button class="lacivert">Kaydettim</button></div>', function () {});
    $('#kopyala').addEventListener('click', function (e) {
      var d = e.target;
      kopyala(kod, function (oldu) { d.textContent = oldu ? 'Kopyalandı' : 'Kopyalanamadı, dosya olarak indir'; });
    });
    $('#kod-indir').addEventListener('click', function (e) {
      dosyaIndir('kaza-namaz-kurtarma-kodu.txt', 'Kaza Namaz Takibi kurtarma kodu: ' + kod + '\r\n', 'text/plain;charset=utf-8');
      e.target.textContent = 'İndirildi';
    });
    if (sonra) pencere.addEventListener('close', sonra, { once: true });
  }

  function girisBasarili(ad, kod) {
    if (kod) kodGoster(kod, function () { hesabiAc(ad); });
    else hesabiAc(ad);
  }

  function misafirDevam() {
    misafir = true;
    ANAHTAR = 'kaza-takip';
    oku();
    git('bugun');
  }

  function girisEkraninaDon() {
    misafir = false;
    veri = D.bos();
    ciz();
  }

  function kodIste() {
    pencereAc('<h2>Yeni kurtarma kodu</h2><p>Eski kodun geçersiz olur.</p><label class="alan">Şifren<input type="password" name="sifre" autocomplete="current-password"></label>' +
      '<div class="hata" role="alert"></div><div class="satir"><button type="button" data-vazgec>Vazgeç</button><button class="turkuaz">Kodu oluştur</button></div>', function (f) {
      var hata = $('.hata', f);
      hata.textContent = '';
      G.yeniKodAl(kullanici, f.elements.sifre.value, function (s) {
        if (s.hata) { hata.textContent = s.hata; return; }
        pencere.close();
        setTimeout(function () { kodGoster(s.kod); }, 0);
      });
      return false;
    });
  }

  function hesabiAc(ad) {
    misafir = false;
    kullanici = ad;
    ANAHTAR = 'kaza-takip:' + ad;
    try { localStorage.setItem('kaza-oturum', ad); } catch (e) { yazilamadi = true; }
    oku();
    git('bugun');
    esitle();
  }

  /* Oturum süresi dolduysa: cihazdaki kopya durur, yeniden girince eşitlenir. */
  function oturumBitti() {
    kullanici = null;
    localStorage.removeItem('kaza-oturum');
    ANAHTAR = 'kaza-takip';
    veri = D.bos();
    if (pencere.open) pencere.close();
    ciz();
  }

  function cihazdanKaldir() {
    localStorage.removeItem(ANAHTAR);
    localStorage.removeItem(esAnahtar());
    catismaAcik = false; gonderilemedi = false; sonId = null; secilenTarih = null;
    eskiKalan = eskiHalka = eskiYuzde = null;
    oturumBitti();
  }

  function cikisYap() {
    var kirli = esOku().kirli;
    onayla('Çıkış yapılsın mı?', kirli
      ? '<b>Dikkat:</b> Henüz sunucuya gönderilmemiş değişikliklerin var; şimdi çıkarsan kaybolur.'
      : 'Kayıtların hesabında duruyor; bu cihazdaki kopyası silinir.', 'Çıkış yap', function () {
      G.istek('POST', 'cikis').then(function (y) {
        if (y.durum === 200) cihazdanKaldir();
        else uyar('Çıkış yapılamadı', 'Sunucuya ulaşılamadı. İnternet gelince tekrar dene.');
      });
    });
  }

  function baslat() {
    if (!hesapli) { oku(); ciz(); return; }
    ekranEl.textContent = 'Yükleniyor…';
    G.istek('GET', 'ben').then(function (y) {
      if (y.durum === 200) return hesabiAc(y.veri.kullaniciAdi);
      var son = localStorage.getItem('kaza-oturum');
      // İnternet yoksa son giren kullanıcının cihazdaki kopyası açılır.
      if (y.durum !== 401 && son) {
        kullanici = son; ANAHTAR = 'kaza-takip:' + son; gonderilemedi = true;
        oku();
      } else localStorage.removeItem('kaza-oturum');
      ciz();
    });
  }

  /* ---------- kayıt işlemleri ---------- */
  function ekle(vakit, rekat) {
    var tarih = mod === 'kildim' && secilenTarih ? secilenTarih : bugun();
    var onceki = ozet().kalan;
    var k = { id: yeniId(), tarih: tarih, saat: simdiSaat(), rekat: rekat, vakit: vakit, tur: mod === 'kildim' ? 'kildim' : 'eklendi' };
    if (tarih !== bugun()) k.gecmis = true;
    veri.kayitlar.push(k);
    yaz();
    sonId = k.id;
    var ad = vakit ? H.vakitBul(vakit).ad : 'Serbest giriş';
    sonMesaj = k.tur === 'kildim'
      ? ad + ': ' + sayi(rekat) + ' rekat daha tamam, eline sağlık.'
      : ad + ': ' + sayi(rekat) + ' rekat borca eklendi.';
    if (tarih !== bugun()) sonMesaj += ' (' + tarihYaz(tarih) + ')';
    var og = k.tur === 'kildim' && T.kayitGunu(k);
    if (og) sonMesaj += ' ' + og.ad + ' listesine de yazıldı.';
    ciz();
    duyur(sonMesaj + ' Kalan ' + sayi(ozet().kalan) + ' rekat.');
    if (onceki > 0 && ozet().kalan === 0) {
      uyar('Tebrikler!', 'Kaza borcun bitti. Allah kabul etsin.');
    }
  }
  function sil(id) {
    veri.kayitlar = veri.kayitlar.filter(function (k) { return k.id !== id; });
    if (sonId === id) sonId = null;
    yaz();
    ciz();
  }

  /* ---------- pencereler ---------- */
  function pencereAc(icerik, tamam) {
    pencere.innerHTML = '<form novalidate>' + icerik + '</form>';
    var form = $('form', pencere);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (tamam(form, e.submitter && e.submitter.value) !== false) pencere.close();
    });
    var vazgec = $('[data-vazgec]', form);
    if (vazgec) vazgec.addEventListener('click', function () { pencere.close(); });
    pencere.showModal();
  }
  function uyar(baslik, metin) {
    pencereAc('<h2>' + baslik + '</h2><p>' + metin + '</p><div class="satir"><button class="lacivert">Tamam</button></div>', function () {});
  }
  function onayla(baslik, metin, evet, is) {
    pencereAc('<h2>' + baslik + '</h2><div>' + metin + '</div><div class="satir"><button type="button" data-vazgec class="turkuaz">Vazgeç</button><button class="mercan">' + evet + '</button></div>', is);
  }

  /* ---------- Bugün ---------- */
  function bitisTarihi(kalan, hedef) {
    var d = H.isoYap(H.gunNo(bugun()) + Math.ceil(kalan / hedef)).split('-');
    return AYLAR[d[1] - 1] + ' ' + d[0];
  }

  function cizBugun() {
    var p = veri.profil, o = ozet(), b = bugun();
    var bugunku = H.gunKilinan(p, veri.kayitlar, b);
    var cevre = 2 * Math.PI * 64;
    var halka = (cevre * Math.min(1, bugunku / p.hedef)).toFixed(1) + ' ' + cevre.toFixed(1);
    var yuzde = o.oran.toFixed(1).replace('.', ',');
    var kildim = mod === 'kildim';

    var tebrik = o.kalan === 0
      ? '<section class="kart sari"><h2>Tebrikler, kaza borcun bitti!</h2><div>Allah kabul etsin.</div></section>' : '';

    var dugmeler = H.VAKITLER.filter(function (v) { return p.vitir || v.kod !== 'vitir'; }).map(function (v) {
      return '<button class="vakit v-' + v.kod + '" data-is="vakit" data-vakit="' + v.kod + '" data-f="v-' + v.kod + '">' +
        '<span class="ad">' + v.ad + '</span><span><span class="sayi">' + (kildim ? '−' : '+') + v.rekat + '</span>' +
        '<small>' + (kildim ? 'rekat düş' : 'borca ekle') + '</small></span></button>';
    }).join('');

    var satir = function (sinif, ad, vakit, rekat) {
      return '<tr' + (sinif ? ' class="' + sinif + '"' : '') + '><th scope="row">' + ad + '</th><td>' + vakit + '</td><td>' + rekat + '</td></tr>';
    };
    var dokum = H.VAKITLER.filter(function (v) { return v.kod in o.vakitKalan; }).map(function (v) {
      var r = Math.max(0, o.vakitKalan[v.kod]);
      return satir('', '<span class="nokta v-' + v.kod + '"></span>' + v.ad, sayi(Math.ceil(r / v.rekat)), sayi(r));
    }).join('');
    var serbestNet = o.serbestEklenen - o.serbestKilinan;
    if (o.serbestKilinan || o.serbestEklenen) {
      dokum += satir('serbest', '<span class="nokta"></span>Serbest girişler', '—', (serbestNet < 0 ? '−' : '+') + sayi(Math.abs(serbestNet)));
    }

    var son = sonId && veri.kayitlar.some(function (k) { return k.id === sonId; });

    ekranEl.innerHTML =
      '<header class="baslik"><h1>Bugün</h1><div class="soluk">' + tarihYaz(b, true) + '</div></header>' + tebrik +
      '<section class="kahraman" aria-label="Kalan borç"><div class="kahraman-sol">' +
        '<div>Kalan kaza borcun <span class="ipucu" style="color:inherit">(tahmini)</span></div>' +
        '<div><span class="buyuk" id="kalan">' + sayi(o.kalan) + '</span><span class="birim">rekat</span></div>' +
        '<div class="cubuk"><div id="cubuk" style="width:' + o.oran + '%"></div></div>' +
        '<div style="margin-top:10px">' + sayi(o.kilinan) + ' rekat kıldın, borcunun %' + yuzde + ' kadarı bitti.</div>' +
        (o.kalan > 0 ? '<div>Günde ' + sayi(p.hedef) + ' rekatla tahmini bitiş: ' + bitisTarihi(o.kalan, p.hedef) + '</div>' : '') +
      '</div><div class="halka">' +
        '<svg viewBox="0 0 156 156" role="img" aria-label="Bugün ' + bugunku + ' rekat, hedef ' + p.hedef + ' rekat">' +
          '<circle cx="78" cy="78" r="64" fill="none" stroke="#F6FDFB" stroke-width="16"></circle>' +
          (bugunku > 0 ? '<circle id="dolu" class="dolu" cx="78" cy="78" r="64" fill="none" stroke="#FFD24A" stroke-width="16" stroke-linecap="round" stroke-dasharray="' + halka + '" transform="rotate(-90 78 78)"></circle>' : '') +
          '<text x="78" y="82" text-anchor="middle" font-size="36" font-weight="900" fill="#12343B">' + sayi(bugunku) + '</text>' +
          '<text x="78" y="103" text-anchor="middle" font-size="14" font-weight="700" fill="#12343B">/ ' + sayi(p.hedef) + ' rekat</text>' +
        '</svg><div>' + (bugunku >= p.hedef ? 'Hedef tamam!' : 'Bugünkü hedefin') + '</div></div></section>' +

      '<button class="cerceve yeniden" data-is="kurulum" data-f="yeniden">↻ Borcumu yeniden hesapla</button>' +

      '<section class="giris-alani" aria-label="Rekat girişi">' +
        '<h2>Ne girmek istiyorsun?</h2>' +
        '<div class="secim" role="group" aria-label="Giriş türü">' +
          '<button data-is="mod" data-mod="kildim" data-f="m1" aria-pressed="' + kildim + '"><b>Kaza namazı kıldım</b><small>Borcun azalır</small></button>' +
          '<button class="kacan" data-is="mod" data-mod="eklendi" data-f="m2" aria-pressed="' + !kildim + '"><b>Bugün bir namazı kaçırdım</b><small>Borcun artar</small></button>' +
        '</div>' +
        '<h2>' + (kildim ? 'Hangi namazı kıldın?' : 'Hangi namazı kaçırdın?') + '</h2>' +
        (kildim ? '<p class="aciklama" id="tarih-aciklama">Bugün kıldıysan tarihe dokunma, doğrudan aşağıdan namazı seç. Daha önce kılıp yazmayı unuttuysan önce o günün tarihini seç.</p>' +
          '<div class="satir"><label for="tarih">Kıldığın gün</label><input type="date" id="tarih" data-f="tarih" aria-describedby="tarih-aciklama" max="' + b + '" min="' + p.dogum + '" value="' + (secilenTarih || b) + '">' +
          (secilenTarih ? '<span class="uyari">Girişler ' + tarihYaz(secilenTarih) + ' gününe yazılıyor. <button class="cerceve" data-is="bugune">Bugüne dön</button></span>' : '') + '</div>' : '') +
        '<div class="vakitler">' + dugmeler + '</div>' +
        '<form id="serbest-form" class="satir" novalidate><label for="serbest">Rekatı kendim yazayım</label>' +
          '<input id="serbest" data-f="serbest" class="kisa" inputmode="numeric" autocomplete="off">' +
          '<button class="lacivert" data-f="serbest-ekle">' + (kildim ? 'Kıldım, düş' : 'Borca ekle') + '</button>' +
          '<span class="hata" id="serbest-hata" role="alert"></span></form>' +
        (son ? '<div class="satir" role="status"><span>' + sonMesaj + '</span><button class="yazi-dugme" data-is="geri" data-f="geri">Geri al</button></div>' : '') +
      '</section>' + ozelKart() +

      '<section class="kart dokum-kart"><h2>Vakitlere göre kalan</h2><table class="dokum"><thead><tr><th scope="col">Namaz</th><th scope="col">Vakit</th><th scope="col">Rekat</th></tr></thead>' +
        '<tbody>' + dokum + '</tbody><tfoot>' + satir('', 'Toplam', '', sayi(o.kalan)) + '</tfoot></table>' +
        (o.serbestKilinan || o.serbestEklenen ? '<p class="ipucu">Serbest girişler belli bir vakte yazılmaz, yalnız toplama işlenir.</p>' : '') + '</section>';

    animasyon(o, halka, bugunku);

    $('#serbest-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var r = tamSayi($('#serbest').value);
      if (!(r >= 1 && r <= 100000)) {
        $('#serbest-hata').textContent = '1 ile 100.000 arasında bir sayı yaz.';
        return;
      }
      ekle(null, r);
    });
    var t = $('#tarih');
    if (t) t.addEventListener('change', function () {
      var v = t.value;
      if (isNaN(H.gunNo(v)) || v > bugun() || v < p.dogum) { t.value = secilenTarih || bugun(); return; }
      secilenTarih = v === bugun() ? null : v;
      ciz();
    });
  }

  /* ---------- özel günler ---------- */
  function ozelTarih(g) {
    if (g.bas === g.bit) return tarihYaz(g.bas, true);
    return +g.bas.slice(8) + '–' + tarihYaz(g.bit);
  }

  function ozelKart() {
    var b = bugun(), saat = simdiSaat();
    var g = T.siradaki(b, saat);
    if (!g) return '';
    var suruyor = T.bul(b, saat) === g;
    var rekat = T.toplamlar(veri.profil, veri.kayitlar)[g.bas] || 0;
    var kalanGun = H.gunNo(g.bas) - H.gunNo(b);
    var baslik = suruyor ? (g.kandil ? 'Bu gece ' : 'Bugün ') + g.ad : 'Sıradaki özel gün: ' + g.ad;
    var metin = suruyor
      ? 'Şimdi girdiğin rekatlar borcundan düşer, ' + g.ad + ' ' + g.bas.slice(0, 4) + ' olarak da listelenir.'
      : ozelTarih(g) + ' · ' + kalanGun + ' gün sonra';
    return '<section class="ozel-kart" aria-label="Özel gün"><div style="flex:1 1 260px"><h2>' + baslik + '</h2><div>' + metin + '</div></div>' +
      (suruyor ? '<div><div class="ozel-sayi">' + sayi(rekat) + '</div><small>rekat, ' + g.bas.slice(0, 4) + '</small></div>' : '') +
      '<button class="mercan" data-is="ozel-git" data-f="ozel-git">Özel günlerime bak</button></section>';
  }

  function cizOzel() {
    var b = bugun(), yillar = T.yillar();
    var toplam = T.toplamlar(veri.profil, veri.kayitlar);
    var yakin = T.siradaki(b, simdiSaat());
    var yil = secilenYil || (yakin ? +yakin.bas.slice(0, 4) : yillar[yillar.length - 1]);
    var gunler = T.GUNLER.filter(function (g) { return +g.bas.slice(0, 4) === yil; });
    var secili = gunler.filter(function (g) { return g.bas === secilenOzel; })[0] ||
      gunler.filter(function (g) { return g === yakin; })[0] || gunler[0];
    var deger = function (g) {
      return toplam[g.bas] || g.bas <= b ? sayi(toplam[g.bas] || 0) + ' rekat' : 'Henüz gelmedi';
    };
    var yilToplam = gunler.reduce(function (t, g) { return t + (toplam[g.bas] || 0); }, 0);

    var liste = gunler.map(function (g) {
      return '<button class="ozel-satir" data-is="ozel-sec" data-bas="' + g.bas + '" data-f="o-' + g.bas + '" aria-pressed="' + (g === secili) + '">' +
        '<span><b>' + g.ad + '</b><small>' + ozelTarih(g) + '</small></span>' +
        '<b class="' + (deger(g) === 'Henüz gelmedi' ? 'gelmedi' : 'deger') + '">' + deger(g) + '</b></button>';
    }).join('');

    var ayni = T.GUNLER.filter(function (g) { return g.ad === secili.ad; });
    var enCok = Math.max.apply(null, ayni.map(function (g) { return toplam[g.bas] || 0; }).concat(1));
    var kiyas = ayni.map(function (g) {
      return '<div class="kiyas"><span>' + g.bas.slice(0, 4) + '<small>' + +g.bas.slice(8) + ' ' + AYLAR[g.bas.slice(5, 7) - 1] + '</small></span>' +
        '<span class="yol"><span style="width:' + ((toplam[g.bas] || 0) / enCok * 100) + '%"></span></span><b>' + deger(g) + '</b></div>';
    }).join('');

    ekranEl.innerHTML =
      '<header class="baslik" style="align-items:center"><h1>Özel Günler</h1><div class="sekme yil-sekme" role="group" aria-label="Yıl">' +
        yillar.map(function (y) { return '<button data-is="yil" data-yil="' + y + '" data-f="y' + y + '" aria-pressed="' + (y === yil) + '">' + y + '</button>'; }).join('') +
      '</div></header>' +
      '<div class="ozel-duzen"><section class="kart ozel-liste" aria-label="Yılın özel günleri">' + liste + '</section>' +
        '<div class="ozel-yan"><section class="kart mercan" aria-label="Yıl toplamı"><div>' + yil + ' özel günlerinde</div>' +
          '<div class="yil-toplam">' + sayi(yilToplam) + '</div><div>rekat kıldın. Bunlar genel borcundan da düştü.</div></section>' +
        '<section class="kart pembe" aria-label="Yıllara göre karşılaştırma"><h2>Yıllara göre ' + secili.ad + '</h2>' + kiyas +
          (yillar.length < 2 ? '<p class="ipucu">Yeni yılın takvimi eklenince burada yan yana göreceksin.</p>' : '') + '</section></div></div>';
  }

  /* Rakam akarak değişir, halka ve çubuk dolar. */
  function animasyon(o, halka, bugunku) {
    var sakin = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cubuk = $('#cubuk'), dolu = $('#dolu'), el = $('#kalan');
    var no = ++sayac;
    if (!sakin) {
      if (eskiYuzde !== null) { cubuk.style.transition = 'none'; cubuk.style.width = eskiYuzde + '%'; cubuk.getBoundingClientRect(); cubuk.style.transition = ''; cubuk.style.width = o.oran + '%'; }
      if (dolu && eskiHalka !== null) { dolu.style.transition = 'none'; dolu.style.strokeDasharray = eskiHalka; dolu.getBoundingClientRect(); dolu.style.transition = ''; dolu.style.strokeDasharray = halka; }
      if (eskiKalan !== null && eskiKalan !== o.kalan) {
        var bas = eskiKalan, ilk = null;
        el.textContent = sayi(bas);
        var adim = function (t) {
          if (no !== sayac) return;
          if (ilk === null) ilk = t;
          var x = Math.min(1, (t - ilk) / 500);
          el.textContent = sayi(bas + (o.kalan - bas) * x);
          if (x < 1) requestAnimationFrame(adim);
        };
        requestAnimationFrame(adim);
        // Sekme arkadaysa kare çizilmez; doğru sayı yine de yazılsın.
        setTimeout(function () { if (no === sayac) el.textContent = sayi(o.kalan); }, 600);
      }
    }
    eskiKalan = o.kalan; eskiYuzde = o.oran; eskiHalka = bugunku > 0 ? halka : '0 ' + (2 * Math.PI * 64).toFixed(1);
  }

  /* ---------- Geçmiş ---------- */
  function kayitAdi(k) {
    return (k.vakit ? H.vakitBul(k.vakit).ad : 'Serbest giriş') + (k.tur === 'eklendi' ? ' (borca eklendi)' : '');
  }

  function cizGecmis() {
    var p = veri.profil, b = bugun();
    var ayToplam = {}, gunler = {};
    veri.kayitlar.forEach(function (k) {
      (gunler[k.tarih] = gunler[k.tarih] || []).push(k);
      if (k.tur === 'kildim' && H.sayilir(k, p)) ayToplam[k.tarih.slice(0, 7)] = (ayToplam[k.tarih.slice(0, 7)] || 0) + k.rekat;
    });

    var yil = +b.slice(0, 4), ay = +b.slice(5, 7), altiAy = [];
    for (var i = 5; i >= 0; i--) {
      var y = yil, a = ay - i;
      if (a < 1) { a += 12; y--; }
      altiAy.push({ ad: AYLAR[a - 1].slice(0, 3), r: ayToplam[y + '-' + iki(a)] || 0 });
    }
    var enCok = Math.max.apply(null, altiAy.map(function (x) { return x.r; }).concat(1));
    var grafik = altiAy.map(function (x) {
      return '<div class="sutun"><b>' + sayi(x.r) + '</b><div style="height:' + Math.round(x.r / enCok * 140 + 4) + 'px"></div><span>' + x.ad + '</span></div>';
    }).join('');

    var tarihler = Object.keys(gunler).sort().reverse();
    var oncekiAy = '';
    var liste = tarihler.slice(0, gosterilenGun).map(function (t) {
      var kayitlar = gunler[t].slice().sort(function (x, y2) { return x.saat < y2.saat ? 1 : -1; });
      var kilinan = 0, eklenen = 0, say = {};
      kayitlar.forEach(function (k) {
        if (H.sayilir(k, p)) { if (k.tur === 'kildim') kilinan += k.rekat; else eklenen += k.rekat; }
        say[kayitAdi(k)] = (say[kayitAdi(k)] || 0) + 1;
      });
      var detay = Object.keys(say).map(function (ad) { return say[ad] + ' × ' + ad; }).join(', ');
      var ozelAdlar = kayitlar.map(function (k) { var g = k.tur === 'kildim' && T.kayitGunu(k); return g ? g.ad : ''; })
        .filter(function (ad, i, hepsi) { return ad && hepsi.indexOf(ad) === i; });
      if (ozelAdlar.length) detay += ' · ' + ozelAdlar.join(', ');
      var bas = '';
      var ayKodu = t.slice(0, 7);
      if (ayKodu !== oncekiAy) {
        oncekiAy = ayKodu;
        bas = '<div class="ay-baslik"><span>' + AYLAR[+ayKodu.slice(5) - 1] + ' ' + ayKodu.slice(0, 4) + '</span><span>' + sayi(ayToplam[ayKodu] || 0) + ' rekat kıldın</span></div>';
      }
      var acik = acikGun === t;
      return bas + '<div class="gun"><div class="gun-ozet"><div class="tarih">' + tarihYaz(t, true) + '</div><div class="detay">' + detay + '</div>' +
        '<div class="toplam">' + sayi(kilinan) + ' rekat' + (eklenen ? '<div class="ipucu">+' + sayi(eklenen) + ' eklendi</div>' : '') + '</div>' +
        '<button class="cerceve" data-is="gun" data-gun="' + t + '" data-f="g-' + t + '" aria-expanded="' + acik + '">' + (acik ? 'Kapat' : 'Düzenle') + '</button></div>' +
        (acik ? kayitlar.map(function (k) {
          return '<div class="kayit"><span>' + k.saat + ' · ' + kayitAdi(k) + ' · ' + sayi(k.rekat) + ' rekat' + (H.sayilir(k, p) ? '' : ' (vitir kapalı, sayılmıyor)') + '</span>' +
            '<button class="cerceve" data-is="duzenle" data-id="' + k.id + '">Değiştir</button>' +
            '<button class="cerceve" data-is="sil" data-id="' + k.id + '">Sil</button></div>';
        }).join('') : '') + '</div>';
    }).join('');

    ekranEl.innerHTML =
      '<header><h1>Geçmiş</h1><div class="soluk">Yanlış girdiğin kaydı buradan düzeltebilirsin; kalan borç kendiliğinden güncellenir.</div></header>' +
      '<section class="kart mavi"><h2>Son altı ayda kıldığın rekat</h2><div class="grafik">' + grafik + '</div></section>' +
      '<section class="kart">' + (liste || 'Henüz kayıt yok. Bugün ekranından ilk girişini yapabilirsin.') +
      (tarihler.length > gosterilenGun ? '<p><button class="cerceve" data-is="daha">Daha fazla göster</button></p>' : '') + '</section>';
  }

  function duzenlePenceresi(id) {
    var k = veri.kayitlar.filter(function (x) { return x.id === id; })[0];
    if (!k) return;
    var secenekler = '<option value="">Serbest giriş</option>' + H.VAKITLER.map(function (v) {
      return '<option value="' + v.kod + '"' + (k.vakit === v.kod ? ' selected' : '') + '>' + v.ad + ' (' + v.rekat + ' rekat)</option>';
    }).join('');
    pencereAc('<h2>Kaydı değiştir</h2>' +
      '<label class="alan">Tarih<input type="date" name="tarih" value="' + k.tarih + '" min="' + veri.profil.dogum + '" max="' + bugun() + '"></label>' +
      '<label class="alan">Vakit<select name="vakit">' + secenekler + '</select></label>' +
      '<label class="alan">Rekat<input name="rekat" class="kisa" inputmode="numeric" value="' + k.rekat + '"></label>' +
      '<label class="alan">Tür<select name="tur"><option value="kildim">Kıldım</option><option value="eklendi"' + (k.tur === 'eklendi' ? ' selected' : '') + '>Kılamadım (borca ekle)</option></select></label>' +
      '<div class="hata" role="alert"></div><div class="satir"><button type="button" data-vazgec>Vazgeç</button><button class="turkuaz">Kaydet</button></div>',
      function (f) {
        var tarih = f.elements.tarih.value, vakit = f.elements.vakit.value || null;
        var rekat = tamSayi(f.elements.rekat.value);
        var hata = $('.hata', f);
        if (isNaN(H.gunNo(tarih)) || tarih > bugun() || tarih < veri.profil.dogum) { hata.textContent = 'Geçerli bir tarih seç. İleri tarih girilemez.'; return false; }
        if (!(rekat >= 1 && rekat <= 100000)) { hata.textContent = 'Rekat 1 ile 100.000 arasında olmalı.'; return false; }
        if (tarih !== k.tarih) k.gecmis = true;
        k.tarih = tarih; k.vakit = vakit; k.rekat = rekat; k.tur = f.elements.tur.value;
        yaz(); ciz();
      });
    var f = $('form', pencere);
    function kilitle() {
      var v = H.vakitBul(f.elements.vakit.value);
      f.elements.rekat.readOnly = !!v;
      if (v) f.elements.rekat.value = v.rekat;
    }
    f.elements.vakit.addEventListener('change', kilitle);
    kilitle();
  }

  /* ---------- Ayarlar ---------- */
  function cizAyarlar() {
    var p = veri.profil, o = ozet();
    ekranEl.innerHTML =
      '<h1>Ayarlar</h1><section class="kart">' +
        (kullanici ? '<div class="ayar"><div><h2>Hesabım</h2><div class="soluk">' + kullanici + ' olarak giriş yaptın.</div></div><button class="cerceve" data-is="cikis" data-f="cikis">Çıkış yap</button></div>' +
          '<div class="ayar"><div><h2>Kurtarma kodu</h2><div class="soluk">Şifreni unutursan bu kodla yenilersin. Kodu kaybettiysen yenisini al.</div></div><button class="cerceve" data-is="kod" data-f="kod">Yeni kod al</button></div>' : '') +
        (misafir ? '<div class="ayar"><div><h2>Hesap</h2><div class="soluk">Kayıt olmadan kullanıyorsun. Hesap açarsan kayıtlarını diğer cihazlarına da taşıyabilirsin.</div></div><button class="turkuaz" data-is="giris-ac" data-f="giris-ac">Giriş yap / Hesap aç</button></div>' : '') +
        '<div class="ayar"><div><h2>Günlük hedef</h2><div class="soluk">' + (o.kalan ? 'Tahmini bitiş: ' + bitisTarihi(o.kalan, p.hedef) : 'Borcun bitti.') + '</div></div>' +
          '<div class="sekme" role="group" aria-label="Günlük hedef">' + [20, 40, 60].map(function (n) {
            return '<button data-is="hedef" data-n="' + n + '" data-f="h' + n + '" aria-pressed="' + (p.hedef === n) + '">' + n + '</button>';
          }).join('') + '</div></div>' +
        '<div class="ayar"><div><h2>Vitir namazı</h2><div class="soluk">Açıkken günlük borç 20, kapalıyken 17 rekat hesaplanır.</div></div>' +
          '<button class="' + (p.vitir ? 'turkuaz' : '') + '" data-is="vitir" data-f="vitir" aria-pressed="' + p.vitir + '">' + (p.vitir ? 'Açık' : 'Kapalı') + '</button></div>' +
        '<div class="ayar"><div><h2>Borcumu yeniden hesapla</h2><div class="soluk">Doğum tarihi, ergenlik yaşı ve kıldığın dönemleri düzelt. Girdiğin kayıtlar silinmez.</div></div><button class="mavi-dugme" data-is="kurulum">Yeniden hesapla</button></div>' +
        '<div class="ayar"><div><h2>Yedek dosyası</h2><div class="soluk">' + (kullanici ? 'Kayıtların hesabında da durur; bu dosya ek bir kopyadır.' : 'Kayıtların bu cihazda durur. Telefona geçerken bu dosyayı kullanırsın.') + '<br>' +
          (veri.sonYedek ? 'Son yedek: ' + tarihYaz(veri.sonYedek) : 'Henüz yedek almadın.') + '</div></div>' +
          '<div class="satir"><button class="sari-dugme" data-is="indir" data-f="indir">Yedek indir</button><button class="cerceve" data-is="yukle">Yedek yükle</button>' +
          '<input type="file" id="dosya" accept=".json,application/json" hidden></div></div>' +
      '</section>' +
      '<section class="kart pembe satir" style="justify-content:space-between"><div style="flex:1 1 280px"><h2>Verilerimi sıfırla</h2><div>Bütün kayıtların ve bilgilerin silinir, baştan hesaplarsın.' + (kullanici ? ' Hesabın açık kalır.' : '') + ' Geri alınamaz.</div></div>' +
        '<button class="cerceve" data-is="sifirla">Sıfırla</button></section>' +
      (kullanici ? '<section class="kart pembe satir" style="justify-content:space-between"><div style="flex:1 1 280px"><h2>Hesabımı sil</h2><div>Hesabın ve bütün kayıtların kalıcı olarak silinir, geri alınamaz.</div></div>' +
        '<button class="cerceve" data-is="herseyi-sil">Hesabı sil</button></section>' : '');

    $('#dosya').addEventListener('change', function (e) {
      var d = e.target.files[0];
      e.target.value = '';
      if (d) yedekYukle(d);
    });
  }

  function indir() {
    veri.sonYedek = bugun();
    yaz();
    dosyaIndir('kaza-namaz-yedek-' + bugun() + '.json', JSON.stringify(veri, null, 2), 'application/json');
    ciz();
  }

  function yedekYukle(dosya) {
    var okuyucu = new FileReader();
    okuyucu.onload = function () {
      var yeni;
      try {
        yeni = D.denetle(JSON.parse(okuyucu.result));
        if (!yeni.profil) throw new Error();
      } catch (e) {
        uyar('Yedek yüklenemedi', 'Bu dosya geçerli bir Kaza Namaz Takibi yedeği değil. Kayıtlarına dokunulmadı.');
        return;
      }
      onayla('Yedek yüklensin mi?', 'Şu anki kayıtlarının yerine dosyadaki ' + sayi(yeni.kayitlar.length) + ' kayıt gelecek.', 'Yükle', function () {
        veri = yeni; bozuk = false; sonId = null;
        yaz(); git('bugun');
      });
    };
    okuyucu.readAsText(dosya);
  }

  /* Kayıtları ve bilgileri siler, kurulum ekranından baştan başlatır. Hesap silinmez. */
  function sifirla() {
    onayla('Veriler sıfırlansın mı?', 'Bilgilerin ve ' + sayi(veri.kayitlar.length) + ' kaydın silinir' +
      (kullanici ? ' (hesabından ve diğer cihazlarından da)' : '') + '. Geri alınamaz. İstersen önce yedek indir.', 'Evet, sıfırla', function () {
      veri = D.bos(); sonId = null; eskiKalan = eskiHalka = eskiYuzde = null;
      if (kullanici) yaz(); // boş veri sunucuya da gider
      else {
        localStorage.removeItem(ANAHTAR);
        if (!sahte) localStorage.removeItem('kaza-deneme');
      }
      git('bugun');
    });
  }

  /* Yalnız hesapla girişte: hesabı tamamen siler. */
  function herseyiSil() {
    onayla('Hesabın silinsin mi?', 'Hesabın, bilgilerin ve ' + sayi(veri.kayitlar.length) + ' kaydın sunucudan ve bu cihazdan kalıcı olarak silinir. Geri alınamaz.', 'Evet, sil', function () {
      G.istek('DELETE', 'hesap').then(function (y) {
        if (y.durum === 200) cihazdanKaldir();
        else uyar('Silinemedi', 'Sunucuya ulaşılamadı. Hiçbir şey silinmedi.');
      });
    });
  }

  /* ---------- Kurulum ---------- */
  function cizKurulum() {
    var p = veri.profil;
    var s = p ? Object.assign({}, p) : { dogum: '', cinsiyet: 'erkek', yas: 12, vitir: true, adet: 6, dongu: 28, lohusa: 0, aktif: bugun(), hedef: 40 };
    var yasSecildi = !!p;

    ekranEl.innerHTML =
      '<header><h1>' + (p ? 'Bilgilerini düzelt' : 'Önce borcunu birlikte hesaplayalım') + '</h1>' +
      '<div class="soluk">' + (p ? 'Borcun yeniden hesaplanır, kıldıkların silinmez.' : 'Birkaç bilgi yeterli. Sonradan değiştirebilirsin.') + '</div>' + '</header>' +
      '<div class="kurulum"><form class="kart" novalidate>' +
        '<label class="alan adim">Doğum tarihin<input type="date" name="dogum" min="1900-01-01" max="' + bugun() + '" value="' + s.dogum + '"></label>' +
        '<div class="alan adim">Cinsiyetin<div class="sekme" role="group" aria-label="Cinsiyet">' +
          '<button type="button" data-cins="erkek">Erkek</button><button type="button" data-cins="kadin">Kadın</button></div></div>' +
        '<div class="alan adim">Ergenliğe girdiğin yaş<div class="sekme" role="group" aria-label="Ergenlik yaşı" id="yaslar"></div><span class="ipucu" id="yas-ipucu"></span></div>' +
        '<div id="kadin-alanlari" class="satir adim"><b style="width:100%">Âdet ve lohusalık</b>' +
          '<label class="alan">Âdet süren (gün)<input name="adet" class="kisa" inputmode="numeric" value="' + s.adet + '"></label>' +
          '<label class="alan">Döngün (gün)<input name="dongu" class="kisa" inputmode="numeric" value="' + s.dongu + '"></label>' +
          '<label class="alan">Toplam lohusalık günün<input name="lohusa" class="kisa" inputmode="numeric" value="' + s.lohusa + '"></label></div>' +
        '<div class="alan adim">Geçmişte düzenli namaz kıldığın bir dönem oldu mu?' +
          '<div class="aciklama">Ergenlikten sonra, bir süre namazlarını aksatmadan kıldıysan aşağıya <b>başlangıç</b> ve <b>bitiş</b> tarihini gir, sonra <b>Ekle</b>’ye bas. O günler borcundan düşülür.' +
          '<br><b>Örnek:</b> 2020 yılının tamamında kıldıysan başlangıç 01.01.2020, bitiş 31.12.2020.' +
          '<br>Böyle bir dönem yoksa hiçbir şey ekleme, bu adımı geç.</div>' +
          '<div id="donemler" style="width:100%"></div><button type="button" class="cerceve" id="donem-ekle">+ Başka tarih ekle</button></div>' +
        '<div class="hata" id="kurulum-hata" role="alert"></div>' +
        '<button type="button" class="canli" id="hesapla">Hesapla</button>' +
        (p ? '<button type="button" class="cerceve" id="vazgec">Vazgeç</button>' : '') +
      '</form><aside class="kart sari" aria-label="Hesap sonucu" hidden><h2>Sonuç</h2><div id="sonuc"></div>' +
        '<button class="lacivert" id="basla">' + (p ? 'Kaydet' : 'Takibe başla') + '</button>' +
        '<div class="ipucu" style="color:inherit">' + (kullanici ? 'Kayıtların hesabına da kaydedilir.' : 'Kayıtların yalnız bu cihazda durur. Tarayıcı verisi silinirse ya da cihaz değişirse kaybolur; ara sıra Ayarlar’dan yedek al.') + '</div>' +
      '</aside></div>';

    var form = $('form', ekranEl);

    /* "Başka tarih ekle" yalnız açık bir giriş satırı yokken görünür. */
    function donemDugmesi() {
      $('#donem-ekle').hidden = !!form.querySelector('.donem:not(.tamam)');
    }

    function donemSorunu(bas, bit) {
      if (isNaN(H.gunNo(bas)) || isNaN(H.gunNo(bit))) return 'Başlangıç ve bitiş tarihinin ikisini de seç.';
      if (bit < bas) return 'Bitiş tarihi başlangıçtan önce olamaz.';
      if (bit > s.aktif) return 'Dönem, takibe başladığın günden (' + tarihYaz(s.aktif) + ') sonraya uzanamaz.';
      return '';
    }

    function donemEkle(d) {
      var satir = document.createElement('div');
      satir.className = 'donem';
      satir.innerHTML = '<label class="alan">Başlangıç<input type="date" class="bas" min="1900-01-01" max="' + s.aktif + '"></label>' +
        '<label class="alan">Bitiş<input type="date" class="bit" min="1900-01-01" max="' + s.aktif + '"></label>' +
        '<div class="ozet" role="status"></div>' +
        '<div class="donem-dugmeleri"><button type="button" class="turkuaz onayla">✓ Ekle</button><button type="button" class="cerceve kaldir">✕ Tarihleri sil</button></div>' +
        '<div class="hata" role="alert"></div>';
      function tamamla() {
        var bas = $('.bas', satir).value, bit = $('.bit', satir).value, sorun = donemSorunu(bas, bit);
        $('.hata', satir).textContent = sorun;
        if (sorun) return;
        satir.classList.add('tamam');
        $('.ozet', satir).textContent = '✓ Eklendi: ' + tarihYaz(bas) + ' – ' + tarihYaz(bit);
        donemDugmesi();
      }
      if (d) { $('.bas', satir).value = d.bas; $('.bit', satir).value = d.bit; }
      $('.onayla', satir).addEventListener('click', tamamla);
      satir.tamamla = tamamla;
      function bosMu() { satir.classList.toggle('bos', !$('.bas', satir).value && !$('.bit', satir).value); }
      satir.addEventListener('input', function () { $('.hata', satir).textContent = ''; bosMu(); });
      $('.kaldir', satir).addEventListener('click', function () {
        satir.remove();
        if (!form.querySelector('.donem')) donemEkle(); // giriş kutuları hep görünür kalsın
        donemDugmesi(); degisti();
      });
      bosMu();
      $('#donemler').appendChild(satir);
      if (d) tamamla();
      donemDugmesi();
    }

    function yaslariCiz() {
      var varsayilan = s.cinsiyet === 'kadin' ? 9 : 12;
      var yaslar = s.cinsiyet === 'kadin' ? [9, 10, 11, 12, 13, 14, 15] : [12, 13, 14, 15];
      $('#yaslar').innerHTML = yaslar.map(function (n) {
        return '<button type="button" data-yas="' + n + '" aria-pressed="' + (s.yas === n) + '">' + n + '</button>';
      }).join('');
      $('#yas-ipucu').textContent = 'Bilmiyorsan ' + varsayilan + ' seçili kalsın.';
      $('#kadin-alanlari').hidden = s.cinsiyet !== 'kadin';
      Array.prototype.forEach.call(form.querySelectorAll('[data-cins]'), function (b) {
        b.setAttribute('aria-pressed', b.dataset.cins === s.cinsiyet);
      });
    }

    /* Formu okur. Sorun varsa {hata}, yoksa {profil, donemler}. */
    function topla() {
      var dogum = form.elements.dogum.value;
      if (isNaN(H.gunNo(dogum))) return { hata: 'Önce 1. adımda doğum tarihini seç.' };
      if (dogum < '1900-01-01' || dogum > bugun()) return { hata: 'Doğum tarihi 1900 ile bugün arasında olmalı.' };
      var adet = 6, dongu = 28, lohusa = 0;
      if (s.cinsiyet === 'kadin') {
        adet = tamSayi(form.elements.adet.value);
        dongu = tamSayi(form.elements.dongu.value);
        lohusa = tamSayi(form.elements.lohusa.value || '0');
        if (!(adet >= 0 && adet <= 15)) return { hata: 'Âdet süresi 0 ile 15 gün arasında olmalı.' };
        if (!(dongu >= 15 && dongu <= 90)) return { hata: 'Döngü 15 ile 90 gün arasında olmalı.' };
        if (!(lohusa >= 0 && lohusa <= 3000)) return { hata: 'Lohusalık günü 0 ile 3.000 arasında olmalı.' };
      }
      var donemler = [], satirlar = form.querySelectorAll('.donem');
      for (var i = 0; i < satirlar.length; i++) {
        var bas = $('.bas', satirlar[i]).value, bit = $('.bit', satirlar[i]).value;
        if (!bas && !bit) continue; // hiç doldurulmamış satır
        var sorun = donemSorunu(bas, bit);
        if (sorun) return { hata: '4. adımdaki dönem: ' + sorun + ' Ya da “Tarihleri sil”e bas.' };
        donemler.push({ bas: bas, bit: bit });
      }
      return {
        profil: { dogum: dogum, cinsiyet: s.cinsiyet, yas: s.yas, vitir: s.vitir, adet: adet, dongu: dongu, lohusa: lohusa, aktif: s.aktif, hedef: s.hedef },
        donemler: donemler
      };
    }

    /* Bilgiler değişince eski sonuç gizlenir; yenisi "Hesapla" ile görünür. */
    function degisti() {
      $('aside', ekranEl).hidden = true;
      $('#kurulum-hata').textContent = '';
    }

    function hesapla() {
      var t = topla();
      degisti();
      if (t.hata) {
        $('#kurulum-hata').textContent = t.hata;
        $('#kurulum-hata').scrollIntoView({ block: 'center' });
        return;
      }
      // "Ekle"ye basmadan hesaplandıysa dolu satırlar eklenmiş sayılır.
      Array.prototype.forEach.call(form.querySelectorAll('.donem:not(.tamam):not(.bos)'), function (x) { x.tamamla(); });
      var h = H.borcHesapla(t.profil, t.donemler);
      var satir = function (ad, d) { return '<div class="hesap-satiri"><span>' + ad + '</span><b>' + d + '</b></div>'; };
      $('#sonuc').innerHTML = '<div>Tahmini kaza borcun</div><div class="buyuk" aria-live="polite">' + sayi(h.borc) + '</div><div>rekat</div><br>' +
        satir('Sorumluluk başlangıcı', tarihYaz(h.baslangic)) + satir('Geçen gün', sayi(h.toplamGun)) + satir('Muaf gün', sayi(h.muafGun)) +
        satir('Kıldığın gün', sayi(h.kilinmisGun)) + satir('Borçlu gün', sayi(h.borcluGun)) + satir('Günlük rekat', h.gunluk) +
        '<p>Borçlu gün × ' + h.gunluk + ' rekat. Bu bir tahmindir.</p>' +
        (h.borc ? '<p>Gözün korkmasın. Günde 40 rekatla ' + (h.borc / 40 / 365.25).toFixed(1).replace('.', ',') + ' yılda biter.</p>' : '');
      $('aside', ekranEl).hidden = false;
      $('aside', ekranEl).scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    form.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.cins && b.dataset.cins !== s.cinsiyet) {
        s.cinsiyet = b.dataset.cins;
        s.yas = s.cinsiyet === 'kadin' ? 9 : 12;
        yasSecildi = false;
        yaslariCiz(); degisti();
      } else if (b.dataset.yas) {
        s.yas = +b.dataset.yas; yasSecildi = true;
        yaslariCiz(); degisti();
        $('[data-yas="' + s.yas + '"]', form).focus();
      }
    });
    form.addEventListener('input', degisti);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    $('#donem-ekle').addEventListener('click', function () { donemEkle(); degisti(); });
    $('#hesapla').addEventListener('click', hesapla);
    $('#basla').addEventListener('click', function () {
      var t = topla();
      if (t.hata) { $('#kurulum-hata').textContent = t.hata; $('#kurulum-hata').scrollIntoView({ block: 'center' }); return; }
      veri.profil = t.profil; veri.donemler = t.donemler; bozuk = false;
      eskiKalan = eskiHalka = eskiYuzde = null;
      yaz(); git('bugun');
    });
    if (p) $('#vazgec').addEventListener('click', function () { git('ayarlar'); });

    veri.donemler.forEach(function (x) { donemEkle(x); });
    if (!veri.donemler.length) donemEkle();
    yaslariCiz();
  }

  /* ---------- çizim ve gezinme ---------- */
  function yedekGerekli() {
    if (!veri.profil || !veri.kayitlar.length) return false;
    var son = veri.sonYedek || veri.profil.aktif;
    return H.gunNo(bugun()) - H.gunNo(son) >= 30;
  }

  function cizUyarilar() {
    var u = '';
    if (kullanici && gonderilemedi) u += '<div class="uyari">Sunucuya ulaşılamıyor. Girişlerin bu cihazda duruyor, bağlantı gelince gönderilecek.</div>';
    if (sahte) u += '<div class="uyari">Deneme modu: bugün ' + tarihYaz(sahte) + ' sayılıyor. Buradaki kayıtlar gerçek kayıtlarından ayrıdır.</div>';
    if (bozuk) u += '<div class="uyari">Kayıtlı veriler okunamadı. Eski veriye henüz dokunulmadı. Yedek dosyan varsa yükle. Kurulumu yeniden yaparsan eski veri silinir.<button class="cerceve" data-is="yukle-bozuk">Yedek yükle</button><input type="file" id="dosya-bozuk" accept=".json,application/json" hidden></div>';
    if (yazilamadi) u += '<div class="uyari">Kayıt cihaza yazılamadı! Tarayıcının depolaması dolu ya da kapalı olabilir.</div>';
    if (ekran === 'bugun' && yedekGerekli()) u += '<div class="uyari">Bir aydır yedek almadın.<button class="sari-dugme" data-is="indir">Yedek indir</button></div>';
    $('#uyarilar').innerHTML = u;
    var d = $('#dosya-bozuk');
    if (d) d.addEventListener('change', function () { if (d.files[0]) yedekYukle(d.files[0]); });
  }

  /* Her ekranın üstünde: kim giriş yapmış ve çıkış. Yalnız web adresinden açılınca. */
  function cizHesapCubugu() {
    $('#hesap-cubugu').innerHTML = kullanici
      ? '<span>' + kullanici + '</span><button class="cerceve" data-is="cikis" data-f="cubuk-cikis">Çıkış yap</button>'
      : misafir ? '<span>Kayıtsız kullanım</span><button class="cerceve" data-is="giris-ac" data-f="cubuk-giris">Giriş yap / Hesap aç</button>' : '';
  }

  function ciz() {
    cizHesapCubugu();
    if (hesapli && !kullanici && !misafir) {
      $('#menu').hidden = true;
      $('.logo-ust').hidden = true;
      $('#uyarilar').innerHTML = '';
      G.ciz(ekranEl, 'giris', girisBasarili, misafirDevam);
      return;
    }
    var odak = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.f : null;
    var kurulum = !veri.profil || ekran === 'kurulum';
    $('#menu').hidden = kurulum;
    $('.logo-ust').hidden = kurulum;
    Array.prototype.forEach.call(document.querySelectorAll('#menu [data-ekran]'), function (b) {
      if (b.dataset.ekran === ekran) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    cizUyarilar();
    if (kurulum) cizKurulum();
    else if (ekran === 'gecmis') cizGecmis();
    else if (ekran === 'ayarlar') cizAyarlar();
    else if (ekran === 'ozel') cizOzel();
    else cizBugun();
    if (odak) { var el = $('[data-f="' + odak + '"]'); if (el) el.focus({ preventScroll: true }); }
  }

  function git(yeni) {
    ekran = yeni;
    secilenYil = secilenOzel = null;
    sonId = null; acikGun = null; secilenTarih = null; mod = 'kildim';
    ciz();
    window.scrollTo(0, 0);
  }

  // Logo ve uygulama adı ana sayfaya (Bugün) götürür.
  Array.prototype.forEach.call(document.querySelectorAll('.logo'), function (b) {
    b.addEventListener('click', function () { git('bugun'); });
  });

  $('#menu').addEventListener('click', function (e) {
    var b = e.target.closest('[data-ekran]');
    if (b) git(b.dataset.ekran);
  });

  $('main').addEventListener('click', function (e) {
    var b = e.target.closest('[data-is]');
    if (!b) return;
    var d = b.dataset;
    switch (d.is) {
      case 'vakit': ekle(d.vakit, H.vakitBul(d.vakit).rekat); break;
      case 'mod': mod = d.mod; ciz(); break;
      case 'bugune': secilenTarih = null; ciz(); break;
      case 'geri': sil(sonId); duyur('Son giriş geri alındı.'); break;
      case 'gun': acikGun = acikGun === d.gun ? null : d.gun; ciz(); break;
      case 'ozel-git': git('ozel'); break;
      case 'ozel-sec': secilenOzel = d.bas; ciz(); break;
      case 'yil': secilenYil = +d.yil; secilenOzel = null; ciz(); break;
      case 'daha': gosterilenGun += 30; ciz(); break;
      case 'duzenle': duzenlePenceresi(d.id); break;
      case 'sil': onayla('Kayıt silinsin mi?', 'Kalan borç yeniden hesaplanır.', 'Sil', function () { sil(d.id); }); break;
      case 'hedef': veri.profil.hedef = +d.n; yaz(); ciz(); break;
      case 'vitir': veri.profil.vitir = !veri.profil.vitir; yaz(); ciz(); break;
      case 'kurulum': git('kurulum'); break;
      case 'indir': indir(); break;
      case 'yukle': $('#dosya').click(); break;
      case 'yukle-bozuk': $('#dosya-bozuk').click(); break;
      case 'sifirla': sifirla(); break;
      case 'herseyi-sil': herseyiSil(); break;
      case 'cikis': cikisYap(); break;
      case 'giris-ac': girisEkraninaDon(); break;
      case 'kod': kodIste(); break;
    }
  });

  /* Başka sekmede değişiklik olursa ya da gün dönerse ekran yenilensin. */
  window.addEventListener('storage', function (e) {
    if (hesapli && e.key === 'kaza-oturum' && e.newValue !== kullanici) location.reload();
    else if ((!hesapli || kullanici || misafir) && (e.key === ANAHTAR || e.key === null)) { oku(); ciz(); }
  });
  function zamanImi() { var g = T.bul(bugun(), simdiSaat()); return bugun() + (g ? g.bas : ''); }
  var cizilen = zamanImi();
  function gunKontrol() {
    if (zamanImi() !== cizilen) {
      cizilen = zamanImi();
      if (ekran !== 'kurulum' && veri.profil) ciz();
    }
  }
  setInterval(gunKontrol, 60000);
  document.addEventListener('visibilitychange', function () {
    gunKontrol();
    if (!document.hidden && !pencere.open) esitle();
  });
  window.addEventListener('online', esitle);
  // Çatışma penceresi Esc ile kapatılırsa sonraki eşitlemede yeniden sorulsun.
  pencere.addEventListener('close', function () { catismaAcik = false; });

  baslat();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
