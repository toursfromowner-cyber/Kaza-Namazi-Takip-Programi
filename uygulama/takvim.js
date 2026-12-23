/* Özel günler takvimi ve kayıtların özel günle eşleştirilmesi.
   Yeni yıl eklemek için GUNLER listesine satır eklemek yeterlidir.
   2027 tarihleri 23.12.2026'da Diyanet'in listesiyle karşılaştırıldı, hepsi aynı:
   https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=154 */
(function (kok) {
  'use strict';

  var Hesap = typeof require === 'function' ? require('./hesap.js') : kok.Hesap;

  function gun(ad, bas, kandil, bit) {
    return { ad: ad, bas: bas, bit: bit || bas, kandil: kandil };
  }

  var GUNLER = [
    gun('Miraç Kandili', '2027-01-04', true),
    gun('Berat Kandili', '2027-01-22', true),
    gun('Ramazan başlangıcı', '2027-02-08', false),
    gun('Kadir Gecesi', '2027-03-05', true),
    gun('Ramazan Bayramı', '2027-03-09', false, '2027-03-11'),
    gun('Kurban Bayramı', '2027-05-16', false, '2027-05-19'),
    gun('Hicri yılbaşı', '2027-06-06', false),
    gun('Aşure Günü', '2027-06-15', false),
    gun('Mevlid Kandili', '2027-08-13', true),
    gun('Regaip Kandili', '2027-12-02', true),
    gun('Miraç Kandili', '2027-12-24', true)
  ];

  /* O tarih ve saatin ait olduğu özel gün; yoksa null.
     Kandil gecesi ertesi sabah 05.00'e kadar sürer. saat verilmezse gece kuralı uygulanmaz. */
  function bul(tarih, saat, takvim) {
    var liste = takvim || GUNLER;
    var ayniGun = liste.filter(function (g) { return tarih >= g.bas && tarih <= g.bit; })[0];
    if (ayniGun) return ayniGun;
    if (!saat || saat >= '05:00') return null;
    var dun = Hesap.isoYap(Hesap.gunNo(tarih) - 1);
    return liste.filter(function (g) { return g.kandil && g.bit === dun; })[0] || null;
  }

  /* Geçmiş tarihe sonradan girilen kaydın saati, girildiği andır; gece kuralında kullanılmaz. */
  function kayitGunu(kayit, takvim) {
    return bul(kayit.tarih, kayit.gecmis ? null : kayit.saat, takvim);
  }

  /* Özel günün başlangıç tarihi -> o günde kılınan rekat. */
  function toplamlar(profil, kayitlar, takvim) {
    var t = {};
    kayitlar.forEach(function (k) {
      if (k.tur !== 'kildim' || !Hesap.sayilir(k, profil)) return;
      var g = kayitGunu(k, takvim);
      if (g) t[g.bas] = (t[g.bas] || 0) + k.rekat;
    });
    return t;
  }

  function yillar(takvim) {
    return (takvim || GUNLER).map(function (g) { return +g.bas.slice(0, 4); })
      .filter(function (y, i, hepsi) { return hepsi.indexOf(y) === i; }).sort();
  }

  /* Şu an süren ya da sıradaki özel gün; takvim bittiyse null. */
  function siradaki(tarih, saat, takvim) {
    var liste = takvim || GUNLER;
    return bul(tarih, saat, liste) || liste.filter(function (g) { return g.bas > tarih; })
      .sort(function (a, b) { return a.bas < b.bas ? -1 : 1; })[0] || null;
  }

  var api = { GUNLER: GUNLER, bul: bul, kayitGunu: kayitGunu, toplamlar: toplamlar, yillar: yillar, siradaki: siradaki };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else kok.Takvim = api;
})(this);
