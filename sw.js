/* Service Worker: تخزين واجهة التطبيق للاستخدام بدون إنترنت + إشعارات */
var CACHE = 'taalam-shell-v1';
var SHELL = [
  './', './index.html', './style.css', './app.js', './score.js', './web-native.js', './lessons.js',
  './data/chapters.js', './data/quran.js', './data/audio.js', './data/adhkar.js', './data/mushaf.js',
  './data/mutpairs.js', './data/riyadmeta.js', './data/riyadsharh.js', './data/searchindex.js', './data/riyadindex.js',
  './fonts/plex-ar-400.woff2', './fonts/plex-ar-600.woff2', './fonts/plex-ar-700.woff2',
  './fonts/plex-lat-400.woff2', './fonts/plex-lat-600.woff2', './fonts/amiri-quran.woff2', './fonts/amiri-latin.woff2',
  './adhan/adhan.mp3', './icon-192.png', './icon-512.png', './manifest.webmanifest'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(SHELL.map(function (u) {
      return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var url = new URL(r.url);
  if (url.origin !== location.origin) return; /* التلاوات بتتحمّل من CDN مباشرة */
  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(r).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(r, copy); });
        }
        return res;
      }).catch(function () { return caches.match('./index.html'); });
    })
  );
});

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(function (list) {
    for (var i = 0; i < list.length; i++) { if ('focus' in list[i]) return list[i].focus(); }
    if (self.clients.openWindow) return self.clients.openWindow('./index.html');
  }));
});

self.addEventListener('message', function (e) {
  var d = e.data || {};
  if (d.type === 'notify') {
    self.registration.showNotification(d.title || 'تعلّم دينك', { body: d.body || '', icon: 'icon-192.png', tag: d.tag || 'taalam' });
  }
});
