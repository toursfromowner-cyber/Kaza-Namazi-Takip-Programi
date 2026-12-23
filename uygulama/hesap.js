/* Borç hesabı. Ekranla ilgisi yoktur; testler de bu dosyayı kullanır.
   Tarihler her yerde "yyyy-aa-gg" biçiminde yazıdır. */
(function (kok) {
  'use strict';

  var GUN = 864e5;

  var VAKITLER = [
    { kod: 'sabah', ad: 'Sabah', rekat: 2 },
    { kod: 'ogle', ad: 'Öğle', rekat: 4 },
    { kod: 'ikindi', ad: 'İkindi', rekat: 4 },
    { kod: 'aksam', ad: 'Akşam', rekat: 3 },
    { kod: 'yatsi', ad: 'Yatsı', rekat: 4 },
    { kod: 'vitir', ad: 'Vitir', rekat: 3 }
  ];

  function vakitBul(kod) {
    return VAKITLER.filter(function (v) { return v.kod === kod; })[0] || null;
  }

  function iki(n) { return (n < 10 ? '0' : '') + n; }

  /* "yyyy-aa-gg" -> gün numarası. Geçersiz tarihte NaN. */
  function gunNo(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return NaN;
    var t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    var d = new Date(t);
    if (d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return NaN;
    return t / GUN;
  }

  function isoYap(no) {
    var d = new Date(no * GUN);
    return d.getUTCFullYear() + '-' + iki(d.getUTCMonth() + 1) + '-' + iki(d.getUTCDate());
  }

  function yilEkle(iso, yil) {
    var p = iso.split('-');
    return isoYap(Date.UTC(+p[0] + yil, +p[1] - 1, +p[2]) / GUN);
  }

  /* Kılınmış dönemlerin [bas, son) aralığına düşen gün sayısı. Çakışan günler bir kez sayılır. */
  function kilinmisGun(donemler, bas, son) {
    var araliklar = (donemler || []).map(function (d) {
      return [Math.max(gunNo(d.bas), bas), Math.min(gunNo(d.bit) + 1, son)];
    }).filter(function (a) { return a[1] > a[0]; })
      .sort(function (a, b) { return a[0] - b[0]; });
    var toplam = 0, uc = bas;
    araliklar.forEach(function (a) {
      var ilk = Math.max(a[0], uc);
      if (a[1] > ilk) { toplam += a[1] - ilk; uc = a[1]; }
    });
    return toplam;
  }

  /* Aktif etme günü hesaba katılmaz. */
  function borcHesapla(profil, donemler) {
    var baslangic = yilEkle(profil.dogum, profil.yas);
    var bas = gunNo(baslangic), son = gunNo(profil.aktif);
    var toplamGun = Math.max(0, son - bas);
    var kilinmis = kilinmisGun(donemler, bas, son);
    var kalanGun = toplamGun - kilinmis;
    var muaf = 0;
    if (profil.cinsiyet === 'kadin') {
      var adetGunu = profil.dongu > 0 ? Math.round(kalanGun * profil.adet / profil.dongu) : 0;
      muaf = Math.min(kalanGun, adetGunu + (profil.lohusa || 0));
    }
    var borcluGun = kalanGun - muaf;
    var gunluk = profil.vitir ? 20 : 17;
    return {
      baslangic: baslangic,
      toplamGun: toplamGun,
      muafGun: muaf,
      kilinmisGun: kilinmis,
      borcluGun: borcluGun,
      gunluk: gunluk,
      borc: borcluGun * gunluk
    };
  }

  /* Vitir kapalıyken vitir kayıtları saklanır ama hesaba girmez. */
  function sayilir(kayit, profil) {
    return profil.vitir || kayit.vakit !== 'vitir';
  }

  function ozet(profil, donemler, kayitlar) {
    var h = borcHesapla(profil, donemler);
    var kilinan = 0, eklenen = 0, serbestKilinan = 0, serbestEklenen = 0;
    var vakit = {};
    VAKITLER.forEach(function (v) {
      if (profil.vitir || v.kod !== 'vitir') vakit[v.kod] = h.borcluGun * v.rekat;
    });
    kayitlar.forEach(function (k) {
      if (!sayilir(k, profil)) return;
      var eksi = k.tur === 'kildim';
      if (eksi) kilinan += k.rekat; else eklenen += k.rekat;
      if (k.vakit) vakit[k.vakit] += eksi ? -k.rekat : k.rekat;
      else if (eksi) serbestKilinan += k.rekat;
      else serbestEklenen += k.rekat;
    });
    var toplam = h.borc + eklenen;
    h.kilinan = kilinan;
    h.eklenen = eklenen;
    h.kalan = Math.max(0, toplam - kilinan);
    h.oran = toplam > 0 ? Math.min(100, kilinan / toplam * 100) : 100;
    h.vakitKalan = vakit;
    h.serbestKilinan = serbestKilinan;
    h.serbestEklenen = serbestEklenen;
    return h;
  }

  /* Belirli bir günde kılınan rekat. */
  function gunKilinan(profil, kayitlar, iso) {
    return kayitlar.reduce(function (t, k) {
      return t + (k.tarih === iso && k.tur === 'kildim' && sayilir(k, profil) ? k.rekat : 0);
    }, 0);
  }

  var api = {
    VAKITLER: VAKITLER, vakitBul: vakitBul, gunNo: gunNo, isoYap: isoYap, yilEkle: yilEkle,
    borcHesapla: borcHesapla, ozet: ozet, gunKilinan: gunKilinan, sayilir: sayilir
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else kok.Hesap = api;
})(this);
