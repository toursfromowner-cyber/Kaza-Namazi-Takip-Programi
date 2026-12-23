/* Hesap ve kayıt eşitleme sunucusu (Cloudflare Workers + D1).
   Şifre tarayıcıdan hiç çıkmaz: tarayıcı şifreden bir anahtar türetir (PBKDF2, 600.000 tur),
   sunucu yalnız bu anahtarın tuzlu özetini saklar. */
const OTURUM_GUN = 30;
const EN_COK_HATA = 5;
const KILIT_DAKIKA = 15;
const EN_BUYUK_VERI = 900000; // D1 satır sınırının altında kalır

const AD = /^[a-z0-9_.@+-]{3,60}$/;
const EPOSTA = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ANAHTAR = /^[0-9a-f]{64}$/;

const onaltilik = (dizi) => [...new Uint8Array(dizi)].map((b) => b.toString(16).padStart(2, '0')).join('');
const ozetle = async (metin) => onaltilik(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(metin)));
const rastgele = () => onaltilik(crypto.getRandomValues(new Uint8Array(32)));

function yanit(govde, durum = 200, baslik = {}) {
  return new Response(JSON.stringify(govde), {
    status: durum,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...baslik }
  });
}
const hata = (mesaj, durum = 400) => yanit({ hata: mesaj }, durum);

function cerez(istek, deger, saniye) {
  const guvenli = new URL(istek.url).protocol === 'https:' ? '; Secure' : '';
  return `oturum=${deger}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${saniye}${guvenli}`;
}

function jeton(istek) {
  const m = /(?:^|;\s*)oturum=([0-9a-f]{64})/.exec(istek.headers.get('cookie') || '');
  return m && m[1];
}

async function kim(istek, db) {
  const j = jeton(istek);
  if (!j) return null;
  return db.prepare('SELECT k.id, k.kullanici_adi FROM oturum o JOIN kullanici k ON k.id = o.kullanici_id WHERE o.ozet = ? AND o.bitis > ?')
    .bind(await ozetle(j), Date.now()).first();
}

async function oturumAc(istek, db, id, kullaniciAdi) {
  const j = rastgele();
  const sure = OTURUM_GUN * 86400;
  await db.batch([
    db.prepare('DELETE FROM oturum WHERE bitis < ?').bind(Date.now()),
    db.prepare('INSERT INTO oturum (ozet, kullanici_id, bitis) VALUES (?, ?, ?)').bind(await ozetle(j), id, Date.now() + sure * 1000)
  ]);
  return yanit({ kullaniciAdi }, 200, { 'set-cookie': cerez(istek, j, sure) });
}

async function kayit(istek, db, g) {
  if (!AD.test(g.kullaniciAdi || '')) return hata('Kullanıcı adı 3–60 karakter olmalı: Türkçe harf ve boşluk olmadan harf, rakam ya da . _ - + @');
  const eposta = String(g.eposta || '').trim().toLowerCase();
  if (eposta.length > 200 || !EPOSTA.test(eposta)) return hata('Geçerli bir e-posta adresi yaz.');
  if (!ANAHTAR.test(g.anahtar || '')) return hata('Şifre alınamadı.');
  if (!ANAHTAR.test(g.kurtarma || '')) return hata('Kurtarma kodu oluşturulamadı.');
  if (g.riza !== true || g.yetiskin !== true) return hata('Hesap açmak için iki onay kutusunu da işaretlemelisin.');
  const tuz = rastgele();
  const simdi = new Date().toISOString();
  try {
    const s = await db.prepare('INSERT INTO kullanici (kullanici_adi, eposta, tuz, ozet, kurtarma, olusturma, riza_tarihi) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(g.kullaniciAdi, eposta, tuz, await ozetle(tuz + g.anahtar), await ozetle(tuz + g.kurtarma), simdi, simdi).run();
    return oturumAc(istek, db, s.meta.last_row_id, g.kullaniciAdi);
  } catch (e) {
    if (String(e).includes('UNIQUE')) return hata('Bu kullanıcı adı ya da e-posta kullanılıyor.', 409);
    throw e;
  }
}

const kilitli = () => hata(`Çok fazla yanlış deneme. ${KILIT_DAKIKA} dakika sonra tekrar dene.`, 429);

/* Yanlış şifre ve yanlış kurtarma kodu aynı sayaca yazılır. */
async function hataSay(db, k) {
  const n = k.hatali + 1;
  await db.prepare('UPDATE kullanici SET hatali = ?, kilit = ? WHERE id = ?')
    .bind(n >= EN_COK_HATA ? 0 : n, n >= EN_COK_HATA ? Date.now() + KILIT_DAKIKA * 60000 : 0, k.id).run();
}

/* Kurtarma koduyla yeni şifre. Kod bir kez kullanılır; yerine yenisi verilir ve açık oturumlar kapanır. */
async function sifirla(istek, db, g) {
  const yanlis = () => hata('Kullanıcı adı ya da kurtarma kodu yanlış.', 401);
  if (!AD.test(g.kullaniciAdi || '') || ![g.anahtar, g.kurtarma, g.yeniKurtarma].every((x) => ANAHTAR.test(x || ''))) return yanlis();
  const k = await db.prepare('SELECT * FROM kullanici WHERE kullanici_adi = ?').bind(g.kullaniciAdi).first();
  if (!k) return yanlis();
  if (k.kilit > Date.now()) return kilitli();
  if (!k.kurtarma || (await ozetle(k.tuz + g.kurtarma)) !== k.kurtarma) {
    await hataSay(db, k);
    return yanlis();
  }
  await db.batch([
    db.prepare('UPDATE kullanici SET ozet = ?, kurtarma = ?, hatali = 0, kilit = 0 WHERE id = ?')
      .bind(await ozetle(k.tuz + g.anahtar), await ozetle(k.tuz + g.yeniKurtarma), k.id),
    db.prepare('DELETE FROM oturum WHERE kullanici_id = ?').bind(k.id)
  ]);
  return oturumAc(istek, db, k.id, k.kullanici_adi);
}

/* Giriş yapmış kullanıcı şifresini doğrulayarak yeni kurtarma kodu alır. */
async function kodYenile(db, oturum, g) {
  if (!ANAHTAR.test(g.anahtar || '') || !ANAHTAR.test(g.yeniKurtarma || '')) return hata('Geçersiz istek.');
  const k = await db.prepare('SELECT * FROM kullanici WHERE id = ?').bind(oturum.id).first();
  if (k.kilit > Date.now()) return kilitli();
  if ((await ozetle(k.tuz + g.anahtar)) !== k.ozet) {
    await hataSay(db, k);
    return hata('Şifre yanlış.', 403);
  }
  await db.prepare('UPDATE kullanici SET kurtarma = ?, hatali = 0 WHERE id = ?').bind(await ozetle(k.tuz + g.yeniKurtarma), k.id).run();
  return yanit({});
}

async function giris(istek, db, g) {
  const yanlis = () => hata('Kullanıcı adı ya da şifre yanlış.', 401);
  if (!AD.test(g.kullaniciAdi || '') || !ANAHTAR.test(g.anahtar || '')) return yanlis();
  const k = await db.prepare('SELECT * FROM kullanici WHERE kullanici_adi = ?').bind(g.kullaniciAdi).first();
  if (!k) return yanlis();
  if (k.kilit > Date.now()) return kilitli();
  if ((await ozetle(k.tuz + g.anahtar)) !== k.ozet) {
    await hataSay(db, k);
    return yanlis();
  }
  await db.prepare('UPDATE kullanici SET hatali = 0, kilit = 0 WHERE id = ?').bind(k.id).run();
  return oturumAc(istek, db, k.id, k.kullanici_adi);
}

async function veriOku(db, k) {
  const s = await db.prepare('SELECT surum, icerik FROM veri WHERE kullanici_id = ?').bind(k.id).first();
  return yanit(s ? { surum: s.surum, veri: JSON.parse(s.icerik) } : { surum: 0, veri: null });
}

/* İstemci hangi sürümün üstüne yazdığını söyler; başka cihaz araya girdiyse 409 döner. */
async function veriYaz(db, k, g) {
  const v = g.veri;
  if (!v || v.surum !== 1 || !Array.isArray(v.kayitlar) || !Array.isArray(v.donemler) || !Number.isInteger(g.surum)) return hata('Geçersiz veri.');
  const icerik = JSON.stringify(v);
  if (new TextEncoder().encode(icerik).length > EN_BUYUK_VERI) return hata('Kayıtların hesap sınırını aştı. Yedek dosyası al.', 413);
  const s = g.surum === 0
    ? await db.prepare('INSERT OR IGNORE INTO veri (kullanici_id, surum, icerik) VALUES (?, 1, ?)').bind(k.id, icerik).run()
    : await db.prepare('UPDATE veri SET surum = surum + 1, icerik = ? WHERE kullanici_id = ? AND surum = ?').bind(icerik, k.id, g.surum).run();
  if (!s.meta.changes) return hata('Başka bir cihazda değişiklik var.', 409);
  return yanit({ surum: g.surum + 1 });
}

export default {
  async fetch(istek, env) {
    const url = new URL(istek.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(istek);
    try {
      let g = {};
      if (istek.method !== 'GET') {
        // Başka bir siteden gönderilen istekleri reddet.
        const koken = istek.headers.get('origin');
        if ((koken && koken !== url.origin) || !(istek.headers.get('content-type') || '').startsWith('application/json')) return hata('İstek reddedildi.', 403);
        const metin = await istek.text();
        if (metin.length > EN_BUYUK_VERI + 10000) return hata('İstek çok büyük.', 413);
        try { g = JSON.parse(metin) || {}; } catch { return hata('Geçersiz istek.'); }
      }
      const db = env.DB;
      const yol = istek.method + ' ' + url.pathname;
      if (yol === 'POST /api/kayit') return await kayit(istek, db, g);
      if (yol === 'POST /api/giris') return await giris(istek, db, g);
      if (yol === 'POST /api/sifirla') return await sifirla(istek, db, g);
      if (yol === 'POST /api/cikis') {
        const j = jeton(istek);
        if (j) await db.prepare('DELETE FROM oturum WHERE ozet = ?').bind(await ozetle(j)).run();
        return yanit({}, 200, { 'set-cookie': cerez(istek, '', 0) });
      }
      const k = await kim(istek, db);
      if (!k) return hata('Giriş yapmalısın.', 401);
      if (yol === 'GET /api/ben') return yanit({ kullaniciAdi: k.kullanici_adi }); // e-posta bilerek gönderilmez
      if (yol === 'POST /api/kurtarma') return await kodYenile(db, k, g);
      if (yol === 'GET /api/veri') return await veriOku(db, k);
      if (yol === 'PUT /api/veri') return await veriYaz(db, k, g);
      if (yol === 'DELETE /api/hesap') {
        await db.batch([
          db.prepare('DELETE FROM veri WHERE kullanici_id = ?').bind(k.id),
          db.prepare('DELETE FROM oturum WHERE kullanici_id = ?').bind(k.id),
          db.prepare('DELETE FROM kullanici WHERE id = ?').bind(k.id)
        ]);
        return yanit({}, 200, { 'set-cookie': cerez(istek, '', 0) });
      }
      return hata('Bulunamadı.', 404);
    } catch (e) {
      console.error(e && e.message);
      return hata('Sunucuda bir sorun oldu.', 500);
    }
  }
};
