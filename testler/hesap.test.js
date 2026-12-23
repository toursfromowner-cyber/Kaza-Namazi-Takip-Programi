const test = require('node:test');
const assert = require('node:assert');
const H = require('../uygulama/hesap.js');
const D = require('../uygulama/depo.js');

const erkek = {
  dogum: '2000-05-15', cinsiyet: 'erkek', yas: 12, vitir: true,
  adet: 6, dongu: 28, lohusa: 0, aktif: '2027-01-01', hedef: 40
};
const kayit = (ek) => Object.assign(
  { id: 'a', tarih: '2027-01-01', saat: '12:00', rekat: 4, vakit: 'ogle', tur: 'kildim' }, ek);

test('Kabul testi: erkek, 12 yaş, borç 106.880', () => {
  const h = H.borcHesapla(erkek, []);
  assert.equal(h.toplamGun, 5344);
  assert.equal(h.borc, 106880);
});

test('Kabul testi: vitir kapalıyken 90.848', () => {
  assert.equal(H.borcHesapla({ ...erkek, vitir: false }, []).borc, 90848);
});

test('Dokümandaki kadın örneği: 101.200', () => {
  const h = H.borcHesapla({ ...erkek, cinsiyet: 'kadin', yas: 9 }, []);
  assert.deepEqual([h.toplamGun, h.muafGun, h.borcluGun, h.borc], [6440, 1380, 5060, 101200]);
});

test('Kabul testi: 4 rekat girince 106.876, geri alınca 106.880', () => {
  assert.equal(H.ozet(erkek, [], [kayit()]).kalan, 106876);
  assert.equal(H.ozet(erkek, [], []).kalan, 106880);
});

test('Kabul testi: "Bugün kılamadım" öğle, kalan 4 artar', () => {
  assert.equal(H.ozet(erkek, [], [kayit({ tur: 'eklendi' })]).kalan, 106884);
});

test('Kılınmış dönem düşülür, çakışan günler bir kez sayılır', () => {
  const h = H.borcHesapla(erkek, [
    { bas: '2020-01-01', bit: '2020-01-10' },
    { bas: '2020-01-05', bit: '2020-01-20' }
  ]);
  assert.equal(h.kilinmisGun, 20);
  assert.equal(h.borc, (5344 - 20) * 20);
});

test('Dönemin sorumluluk öncesi ve aktif etme sonrası kısmı sayılmaz', () => {
  const h = H.borcHesapla(erkek, [{ bas: '2000-01-01', bit: '2030-01-01' }]);
  assert.equal(h.kilinmisGun, 5344);
  assert.equal(h.borc, 0);
});

test('Kalan sıfırın altına inmez', () => {
  const o = H.ozet(erkek, [], [kayit({ vakit: null, rekat: 100000 }), kayit({ vakit: null, rekat: 100000 })]);
  assert.equal(o.kalan, 0);
  assert.equal(o.oran, 100);
});

test('Vakit dökümü ile serbest girişler kalanı verir', () => {
  const o = H.ozet(erkek, [], [kayit(), kayit({ vakit: null, rekat: 10 })]);
  const vakitler = Object.values(o.vakitKalan).reduce((a, b) => a + b, 0);
  assert.equal(vakitler - o.serbestKilinan + o.serbestEklenen, o.kalan);
});

test('Vitir kapalıyken eski vitir kaydı borçtan düşmez', () => {
  const o = H.ozet({ ...erkek, vitir: false }, [], [kayit({ vakit: 'vitir', rekat: 3 })]);
  assert.equal(o.kalan, 90848);
});

test('Geçersiz tarih kabul edilmez', () => {
  assert.ok(isNaN(H.gunNo('2027-02-30')));
  assert.ok(isNaN(H.gunNo('')));
});

test('Yedek denetimi: sağlam veri geçer, bozuk veri reddedilir', () => {
  const veri = { ...D.bos(), profil: erkek, kayitlar: [kayit()] };
  assert.equal(D.denetle(JSON.parse(JSON.stringify(veri))).kayitlar.length, 1);
  assert.throws(() => D.denetle({}));
  assert.throws(() => D.denetle({ ...veri, kayitlar: [kayit({ rekat: -4 })] }));
  assert.throws(() => D.denetle({ ...veri, kayitlar: [kayit({ id: '"><img>' })] }));
});
