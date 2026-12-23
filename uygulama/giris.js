/* Giriş ve hesap oluşturma ekranı ile sunucuya istekler. */
(function (kok) {
  'use strict';

  /* Sunucuya ulaşılamazsa durum 0 döner. */
  function istek(yontem, yol, govde) {
    var ayar = { method: yontem, headers: {}, cache: 'no-store' };
    if (yontem !== 'GET') { ayar.headers['content-type'] = 'application/json'; ayar.body = JSON.stringify(govde || {}); }
    return fetch('api/' + yol, ayar).then(function (y) {
      return y.json().then(function (v) { return { durum: y.status, veri: v }; });
    }).catch(function () { return { durum: 0, veri: {} }; });
  }

  /* Şifre tarayıcıdan çıkmaz; sunucuya yalnız bu türetilmiş anahtar gider. */
  function anahtarTuret(kullaniciAdi, sifre) {
    var kod = new TextEncoder();
    return crypto.subtle.importKey('raw', kod.encode(sifre), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: kod.encode('kaza-takip:' + kullaniciAdi), iterations: 600000 }, k, 256);
    }).then(onaltilik);
  }

  function onaltilik(b) {
    return Array.prototype.map.call(new Uint8Array(b), function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('');
  }

  var HARFLER = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // karışan 0/O, 1/I yok

  function kodUret() {
    var h = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (b) { return HARFLER[b % 32]; }).join('');
    return h.match(/.{4}/g).join('-');
  }
  function kodOzeti(kod) {
    var sade = kod.toUpperCase().replace(/[^A-Z0-9]/g, '');
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode('kurtarma:' + sade)).then(onaltilik);
  }

  function alan(ad, etiket, tur, ek) {
    return '<label class="alan">' + etiket + '<input name="' + ad + '" type="' + tur + '" ' + ek + '></label>';
  }

  /* mod: 'giris', 'yeni' ya da 'unuttum'. basarili(kullaniciAdi, kurtarmaKodu) */
  function ciz(kap, mod, basarili, misafir) {
    var yeniHesap = mod === 'yeni', unuttum = mod === 'unuttum', yeniSifre = yeniHesap || unuttum;
    var dugmeAdi = yeniHesap ? 'Hesap oluştur' : unuttum ? 'Yeni şifreyi kaydet' : 'Giriş yap';
    kap.innerHTML =
      '<div class="giris"><header><h1>Kaza Namaz Takibi</h1><div class="soluk">' +
        (yeniHesap ? 'Hesabını oluştur; kayıtların her cihazda seninle gelsin.'
          : unuttum ? 'Kurtarma kodunla yeni bir şifre belirle.' : 'Hesabına giriş yap.') + '</div></header>' +
      '<section class="kart misafir"><button type="button" class="sari-dugme" data-misafir>Kayıt olmadan devam et</button>' +
        '<div class="ipucu">Hesap şart değil. Kayıtların yalnız bu cihazda durur; istediğin zaman Ayarlar’dan hesap açabilirsin.</div></section>' +
      '<div class="ayrac">ya da hesabınla</div>' +
      '<section class="kart"><div class="sekme" role="group" aria-label="Giriş türü">' +
        '<button type="button" data-mod="giris" aria-pressed="' + (mod === 'giris') + '">Giriş yap</button>' +
        '<button type="button" data-mod="yeni" aria-pressed="' + yeniHesap + '">Hesap oluştur</button></div>' +
      '<form novalidate>' +
        alan('ad', 'Kullanıcı adı', 'text', 'autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="60"') +
        (yeniHesap ? alan('eposta', 'E-posta <span class="ipucu">Ekranlarda gösterilmez.</span>', 'email', 'autocomplete="email" maxlength="200"') : '') +
        (unuttum ? alan('kod', 'Kurtarma kodu', 'text', 'autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="30" placeholder="XXXX-XXXX-XXXX-XXXX"') : '') +
        alan('sifre', unuttum ? 'Yeni şifre' : 'Şifre', 'password', 'autocomplete="' + (yeniSifre ? 'new-password' : 'current-password') + '" maxlength="100"') +
        (yeniSifre ? alan('sifre2', 'Şifre (tekrar)', 'password', 'autocomplete="new-password" maxlength="100"') : '') +
        (yeniHesap
          ? '<div class="ipucu">Şifre en az 8 karakter olmalı. Hesap açılınca sana bir kurtarma kodu verilecek; şifreni unutursan onunla yenilersin.</div>' +
            '<details><summary>Aydınlatma metni (taslak)</summary>' +
              '<p>Hesap açınca e-postan, kullanıcı adın ve uygulamaya girdiğin bilgiler (doğum tarihi, cinsiyet, varsa âdet ve lohusalık bilgisi, namaz kayıtların) sunucuda saklanır. ' +
              'Bunlar dini inancını ve sağlığını gösterebilen özel nitelikli kişisel verilerdir.</p>' +
              '<p>Sunucu Cloudflare’indir ve yurt dışında olabilir. Veriler yalnız kayıtlarını cihazların arasında taşımak için kullanılır; reklam ve takip yoktur.</p>' +
              '<p>Ayarlar’daki “Hesabımı ve verilerimi sil” ile hepsini kalıcı olarak silebilirsin.</p></details>' +
            '<label class="onay"><input type="checkbox" name="riza"> Aydınlatma metnini okudum; verilerimin yurt dışındaki sunucuda saklanmasına açık rıza veriyorum.</label>' +
            '<label class="onay"><input type="checkbox" name="yetiskin"> 18 yaşından büyüğüm.</label>'
          : '') +
        '<div class="hata" role="alert"></div>' +
        '<button class="lacivert">' + dugmeAdi + '</button>' +
        (mod === 'giris' ? '<button type="button" class="yazi-dugme" data-mod="unuttum">Şifremi unuttum</button>' : '') +
      '</form></section></div>';

    Array.prototype.forEach.call(kap.querySelectorAll('[data-mod]'), function (b) {
      b.addEventListener('click', function () { ciz(kap, b.dataset.mod, basarili, misafir); });
    });
    kap.querySelector('[data-misafir]').addEventListener('click', misafir);

    var form = kap.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, hata = form.querySelector('.hata'), dugme = form.querySelector('button.lacivert');
      var ad = f.ad.value.trim().toLowerCase(), sifre = f.sifre.value;
      var soyle = function (m) { hata.textContent = m; dugme.disabled = false; };
      if (!/^[a-z0-9_.@+-]{3,60}$/.test(ad)) return soyle('Kullanıcı adı 3–60 karakter olmalı: Türkçe harf ve boşluk olmadan harf, rakam ya da . _ - + @');
      if (unuttum && f.kod.value.replace(/[^a-z0-9]/gi, '').length !== 16) return soyle('Kurtarma kodu 16 karakterdir.');
      if (sifre.length < 8) return soyle(yeniSifre ? 'Şifre en az 8 karakter olmalı.' : 'Kullanıcı adı ya da şifre yanlış.');
      if (yeniSifre && sifre !== f.sifre2.value) return soyle('İki şifre aynı değil.');
      if (yeniHesap) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.eposta.value.trim())) return soyle('Geçerli bir e-posta adresi yaz.');
        if (!f.riza.checked || !f.yetiskin.checked) return soyle('Hesap açmak için iki onay kutusunu da işaretlemelisin.');
      }
      hata.textContent = '';
      dugme.disabled = true;
      var yeniKod = yeniSifre ? kodUret() : null;
      Promise.all([anahtarTuret(ad, sifre), yeniKod && kodOzeti(yeniKod), unuttum && kodOzeti(f.kod.value)]).then(function (x) {
        var govde = { kullaniciAdi: ad, anahtar: x[0] };
        if (yeniHesap) { govde.eposta = f.eposta.value.trim(); govde.kurtarma = x[1]; govde.riza = true; govde.yetiskin = true; }
        if (unuttum) { govde.kurtarma = x[2]; govde.yeniKurtarma = x[1]; }
        return istek('POST', yeniHesap ? 'kayit' : unuttum ? 'sifirla' : 'giris', govde);
      }).then(function (y) {
        if (y.durum === 200) return basarili(y.veri.kullaniciAdi, yeniKod);
        soyle(y.durum === 0 ? 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.' : y.veri.hata);
      });
    });
  }

  /* Ayarlar'dan yeni kurtarma kodu: sonuc({kod}) ya da sonuc({hata}). */
  function yeniKodAl(kullaniciAdi, sifre, sonuc) {
    var kod = kodUret();
    Promise.all([anahtarTuret(kullaniciAdi, sifre), kodOzeti(kod)]).then(function (x) {
      return istek('POST', 'kurtarma', { anahtar: x[0], yeniKurtarma: x[1] });
    }).then(function (y) {
      sonuc(y.durum === 200 ? { kod: kod } : { hata: y.durum === 0 ? 'Sunucuya ulaşılamadı.' : y.veri.hata });
    });
  }

  kok.Giris = { istek: istek, ciz: ciz, yeniKodAl: yeniKodAl };
})(this);
