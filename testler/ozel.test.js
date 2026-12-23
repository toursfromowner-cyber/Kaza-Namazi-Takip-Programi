const test = require('node:test');
const assert = require('node:assert');
const H = require('../uygulama/hesap.js');
const T = require('../uygulama/takvim.js');

const profil = {
  dogum: '2000-05-15', cinsiyet: 'erkek', yas: 12, vitir: true,
  adet: 6, dongu: 28, lohusa: 0, aktif: '2027-01-01', hedef: 40
};
const kayit = (ek) => Object.assign(
  { id: 'a', tarih: '2027-03-05', saat: '21:00', rekat: 20, vakit: null, tur: 'kildim' }, ek);

test('Kabul testi: 5 Mart 20 rekat borçtan bir kez düşer, Kadir Gecesi 2027 de görünür', () => {
  const k = [kayit()];
  assert.equal(H.ozet(profil, [], k).kalan, 106880 - 20);
  assert.equal(T.kayitGunu(k[0]).ad, 'Kadir Gecesi');
  assert.deepEqual(T.toplamlar(profil, k), { '2027-03-05': 20 });
});

test('Kabul testi: 6 Mart 02.00 girişi de Kadir Gecesi', () => {
  assert.equal(T.kayitGunu(kayit({ tarih: '2027-03-06', saat: '02:00' })).ad, 'Kadir Gecesi');
});

test('6 Mart 05.00 ve sonrası artık sayılmaz', () => {
  assert.equal(T.kayitGunu(kayit({ tarih: '2027-03-06', saat: '04:59' })).ad, 'Kadir Gecesi');
  assert.equal(T.kayitGunu(kayit({ tarih: '2027-03-06', saat: '05:00' })), null);
});

test('Sonradan geçmiş güne girilen kayıtta gece kuralı uygulanmaz', () => {
  assert.equal(T.kayitGunu(kayit({ tarih: '2027-03-06', saat: '02:00', gecmis: true })), null);
});

test('Gece kuralı yalnız kandiller içindir', () => {
  assert.equal(T.bul('2027-03-12', '02:00'), null);
  assert.equal(T.bul('2027-03-11', '23:00').ad, 'Ramazan Bayramı');
});

test('Kabul testi: iki Miraç Kandili ayrı durur', () => {
  const t = T.toplamlar(profil, [kayit({ tarih: '2027-01-04', rekat: 4 }), kayit({ tarih: '2027-12-24', rekat: 6 })]);
  assert.deepEqual(t, { '2027-01-04': 4, '2027-12-24': 6 });
  assert.equal(T.GUNLER.filter((g) => g.ad === 'Miraç Kandili').length, 2);
});

test('Borca eklenen kayıt özel günde "kılındı" sayılmaz', () => {
  assert.deepEqual(T.toplamlar(profil, [kayit({ tur: 'eklendi' })]), {});
});

test('İkinci yıl eklenince yıllar ayrı toplanır', () => {
  const takvim = T.GUNLER.concat({ ad: 'Kadir Gecesi', bas: '2028-02-22', bit: '2028-02-22', kandil: true });
  assert.deepEqual(T.yillar(takvim), [2027, 2028]);
  assert.deepEqual(T.toplamlar(profil, [kayit(), kayit({ tarih: '2028-02-22', rekat: 8 })], takvim),
    { '2027-03-05': 20, '2028-02-22': 8 });
});

test('Sıradaki özel gün', () => {
  assert.equal(T.siradaki('2026-12-23', '12:00').bas, '2027-01-04');
  assert.equal(T.siradaki('2027-03-06', '02:00').ad, 'Kadir Gecesi');
  assert.equal(T.siradaki('2027-03-06', '12:00').ad, 'Ramazan Bayramı');
  assert.equal(T.siradaki('2027-12-26', '12:00'), null);
});
