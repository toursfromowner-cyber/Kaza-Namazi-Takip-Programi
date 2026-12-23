/* İnternetsiz açılış. Önce ağdan alır (güncellemeler hemen gelsin), ağ yoksa saklanan kopyayı verir.
   Kayıtlara dokunmaz; onlar localStorage'da durur. */
'use strict';
var DEPO = 'kaza-dosyalar-2';
var DOSYALAR = ['./', 'index.html', 'stil.css', 'hesap.js', 'depo.js', 'takvim.js', 'giris.js', 'app.js',
  'manifest.webmanifest', 'simge-192.png', 'simge-512.png', 'yazi/Nunito.ttf'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(DEPO).then(function (d) { return d.addAll(DOSYALAR); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (adlar) {
    return Promise.all(adlar.filter(function (a) { return a !== DEPO; }).map(function (a) { return caches.delete(a); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var istek = e.request;
  if (istek.method !== 'GET' || new URL(istek.url).origin !== location.origin) return;
  if (new URL(istek.url).pathname.indexOf('/api/') !== -1) return; // hesap istekleri saklanmaz
  e.respondWith(fetch(istek).then(function (yanit) {
    if (yanit.ok) {
      var kopya = yanit.clone();
      e.waitUntil(caches.open(DEPO).then(function (d) { return d.put(istek, kopya); }));
    }
    return yanit;
  }).catch(function () {
    return caches.match(istek, { ignoreSearch: true }).then(function (y) { return y || Response.error(); });
  }));
});
