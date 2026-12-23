/* Kayıtların cihazda saklanması ve yedek dosyasının denetlenmesi. */
(function (kok) {
  'use strict';

  var Hesap = typeof require === 'function' ? require('./hesap.js') : kok.Hesap;

  function bos() {
    return { surum: 1, profil: null, donemler: [], kayitlar: [], sonYedek: null };
  }

  function tarihMi(s) { return !isNaN(Hesap.gunNo(s)); }
  function tamSayi(n, az, cok) { return Number.isInteger(n) && n >= az && n <= cok; }

  /* Okunan veri bozuksa hata verir; böylece bozuk bir yedek eski kayıtların üstüne yazılmaz. */
  function denetle(v) {
    function hata() { throw new Error('Bu dosya geçerli bir Kaza Namaz Takibi yedeği değil.'); }
    if (!v || v.surum !== 1 || !Array.isArray(v.donemler) || !Array.isArray(v.kayitlar)) hata();
    var p = v.profil;
    if (p !== null) {
      if (!p || !tarihMi(p.dogum) || !tarihMi(p.aktif) ||
          (p.cinsiyet !== 'erkek' && p.cinsiyet !== 'kadin') ||
          !tamSayi(p.yas, 9, 15) || typeof p.vitir !== 'boolean' ||
          !tamSayi(p.adet, 0, 15) || !tamSayi(p.dongu, 15, 90) ||
          !tamSayi(p.lohusa, 0, 3000) || !tamSayi(p.hedef, 1, 1000)) hata();
    }
    v.donemler.forEach(function (d) {
      if (!d || !tarihMi(d.bas) || !tarihMi(d.bit) || d.bit < d.bas) hata();
    });
    v.kayitlar.forEach(function (k) {
      if (!k || typeof k.id !== 'string' || !/^[a-z0-9-]+$/i.test(k.id) || !tarihMi(k.tarih) ||
          !/^\d{2}:\d{2}$/.test(k.saat) || !tamSayi(k.rekat, 1, 100000) ||
          (k.tur !== 'kildim' && k.tur !== 'eklendi') ||
          (k.vakit !== null && !Hesap.vakitBul(k.vakit)) ||
          (k.gecmis !== undefined && typeof k.gecmis !== 'boolean')) hata();
    });
    if (v.sonYedek !== null && !tarihMi(v.sonYedek)) hata();
    return v;
  }

  var api = { bos: bos, denetle: denetle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else kok.Depo = api;
})(this);
