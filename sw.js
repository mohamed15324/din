/* Service Worker — نسخة الويب
   الشبكة أولًا للواجهة (index.html وملفات الـJS والستايل) عشان أي تحديث يوصل فورًا،
   والكاش للأصول الثقيلة (خطوط، بيانات، صوت) عشان يشتغل بدون إنترنت.
   اسم الكاش متغيّر مع كل إصدار + activate بيمسح القديم وبيعمل تحديث للصفحة المفتوحة. */
var BUILD = '3.9.7';
var CACHE = 'taalam-shell-' + BUILD;
var SHELL = ['./', './index.html', './style.css', './app.js', './score.js', './web-native.js', './social.js',
  './lessons.js', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
var HEAVY = ['./data/', './fonts/', './adhan/'];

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
  }).then(function () { return self.clients.claim(); }).then(function () {
    /* الصفحة اللي كانت مفتوحة على نسخة قديمة تتحدّث لوحدها مرة واحدة */
    return self.clients.matchAll({ type: 'window' }).then(function (list) {
      list.forEach(function (c) { try { c.navigate(c.url); } catch (x) {} });
    });
  }).catch(function () {}));
});

function isShell(url) {
  var p = url.pathname;
  if (/\.(html?)$/.test(p) || p === '/' || p.slice(-1) === '/') return true;
  for (var i = 0; i < SHELL.length; i++) if (p.slice(-(SHELL[i].length - 1)) === SHELL[i].slice(1)) return true;
  return false;
}

self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var url = new URL(r.url);
  if (url.origin !== location.origin) return; /* السيرفر والتلاوات بتروح للشبكة مباشرة */

  if (isShell(url)) {
    e.respondWith(
      fetch(r, { cache: 'no-store' }).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(r, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(r, { ignoreSearch: true }).then(function (hit) { return hit || caches.match('./index.html'); });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(r, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(r).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(r, copy); });
        }
        return res;
      });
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
