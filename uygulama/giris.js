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
    }).then(function (b) {
      return Array.prototype.map.call(new Uint8Array(b), function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('');
    });
  }

  function alan(ad, etiket, tur, ek) {
    return '<label class="alan">' + etiket + '<input name="' + ad + '" type="' + tur + '" ' + ek + '></label>';
  }

  function ciz(kap, yeniHesap, basarili) {
    kap.innerHTML =
      '<div class="giris"><header><h1>Kaza Namaz Takibi</h1><div class="soluk">' +
        (yeniHesap ? 'Hesabını oluştur; kayıtların her cihazda seninle gelsin.' : 'Hesabına giriş yap.') + '</div></header>' +
      '<section class="kart"><div class="sekme" role="group" aria-label="Giriş türü">' +
        '<button type="button" data-yeni="0" aria-pressed="' + !yeniHesap + '">Giriş yap</button>' +
        '<button type="button" data-yeni="1" aria-pressed="' + yeniHesap + '">Hesap oluştur</button></div>' +
      '<form novalidate>' +
        alan('ad', 'Kullanıcı adı', 'text', 'autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20"') +
        (yeniHesap ? alan('eposta', 'E-posta <span class="ipucu">Ekranlarda gösterilmez.</span>', 'email', 'autocomplete="email" maxlength="200"') : '') +
        alan('sifre', 'Şifre', 'password', 'autocomplete="' + (yeniHesap ? 'new-password' : 'current-password') + '" maxlength="100"') +
        (yeniHesap
          ? alan('sifre2', 'Şifre (tekrar)', 'password', 'autocomplete="new-password" maxlength="100"') +
            '<div class="ipucu">Şifre en az 8 karakter olmalı. Şimdilik “şifremi unuttum” yok; şifreni unutma.</div>' +
            '<details><summary>Aydınlatma metni (taslak)</summary>' +
              '<p>Hesap açınca e-postan, kullanıcı adın ve uygulamaya girdiğin bilgiler (doğum tarihi, cinsiyet, varsa âdet ve lohusalık bilgisi, namaz kayıtların) sunucuda saklanır. ' +
              'Bunlar dini inancını ve sağlığını gösterebilen özel nitelikli kişisel verilerdir.</p>' +
              '<p>Sunucu Cloudflare’indir ve yurt dışında olabilir. Veriler yalnız kayıtlarını cihazların arasında taşımak için kullanılır; reklam ve takip yoktur.</p>' +
              '<p>Ayarlar’daki “Hesabımı ve verilerimi sil” ile hepsini kalıcı olarak silebilirsin.</p></details>' +
            '<label class="onay"><input type="checkbox" name="riza"> Aydınlatma metnini okudum; verilerimin yurt dışındaki sunucuda saklanmasına açık rıza veriyorum.</label>' +
            '<label class="onay"><input type="checkbox" name="yetiskin"> 18 yaşından büyüğüm.</label>'
          : '') +
        '<div class="hata" role="alert"></div>' +
        '<button class="lacivert">' + (yeniHesap ? 'Hesap oluştur' : 'Giriş yap') + '</button>' +
      '</form></section></div>';

    Array.prototype.forEach.call(kap.querySelectorAll('[data-yeni]'), function (b) {
      b.addEventListener('click', function () { ciz(kap, b.dataset.yeni === '1', basarili); });
    });

    var form = kap.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements, hata = form.querySelector('.hata'), dugme = form.querySelector('button');
      var ad = f.ad.value.trim().toLowerCase(), sifre = f.sifre.value;
      var soyle = function (m) { hata.textContent = m; dugme.disabled = false; };
      if (!/^[a-z0-9_]{3,20}$/.test(ad)) return soyle('Kullanıcı adı 3–20 karakter olmalı: küçük harf (Türkçe harf olmadan), rakam ve alt çizgi.');
      if (sifre.length < 8) return soyle(yeniHesap ? 'Şifre en az 8 karakter olmalı.' : 'Kullanıcı adı ya da şifre yanlış.');
      if (yeniHesap) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.eposta.value.trim())) return soyle('Geçerli bir e-posta adresi yaz.');
        if (sifre !== f.sifre2.value) return soyle('İki şifre aynı değil.');
        if (!f.riza.checked || !f.yetiskin.checked) return soyle('Hesap açmak için iki onay kutusunu da işaretlemelisin.');
      }
      hata.textContent = '';
      dugme.disabled = true;
      anahtarTuret(ad, sifre).then(function (anahtar) {
        var govde = { kullaniciAdi: ad, anahtar: anahtar };
        if (yeniHesap) { govde.eposta = f.eposta.value.trim(); govde.riza = true; govde.yetiskin = true; }
        return istek('POST', yeniHesap ? 'kayit' : 'giris', govde);
      }).then(function (y) {
        if (y.durum === 200) return basarili(y.veri.kullaniciAdi);
        soyle(y.durum === 0 ? 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.' : y.veri.hata);
      });
    });
  }

  kok.Giris = { istek: istek, ciz: ciz };
})(this);
