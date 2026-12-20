/* boot.js — شاشة تحميل، معالجة أخطاء، وتحميل كسول للبيانات الثقيلة (٣.٩.٩) */
(function () {
  'use strict';
  var netFail = [];
  window.__bootNetFail = netFail;
  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function panel(title, sub, detail) {
    var app = el('app');
    if (!app) return;
    app.innerHTML = '<div class="boot boot-err"><div class="boot-ic" aria-hidden="true">!</div>' +
      '<p class="boot-t">' + esc(title) + '</p>' +
      (sub ? '<p class="boot-sub">' + esc(sub) + '</p>' : '') +
      (detail ? '<pre class="boot-detail">' + esc(detail) + '</pre>' : '') +
      '<button type="button" class="btn" id="bootRetry">جرّب تحديث الصفحة</button></div>';
    var b = el('bootRetry');
    if (b) b.onclick = function () { location.reload(); };
  }
  function strip(text) {
    var app = el('app');
    if (!app || el('bootStrip')) return;
    var d = document.createElement('div');
    d.id = 'bootStrip';
    d.className = 'boot-strip';
    d.innerHTML = '<span>' + esc(text) + '</span><button type="button" id="bootStripX" aria-label="إغلاق">✕</button>';
    app.insertBefore(d, app.firstChild);
    var x = el('bootStripX');
    if (x) x.onclick = function () { d.parentNode.removeChild(d); };
  }
  function isBoot() { return !!el('boot'); }
  function fail(msg) {
    var text = String(msg || 'خطأ غير معروف');
    if (isBoot()) {
      if (netFail.length) panel('مفيش اتصال', 'افتح الصفحة والنت شغال مرة واحدة. بعد أول فتحة كاملة هتشتغل بدون إنترنت.', text);
      else panel('الصفحة مش راضية تفتح', 'جرّب تحديث الصفحة. لو بتتكرر، ابعت صورة الشاشة دي.', text);
      return;
    }
    strip('حصل خطأ: ' + text);
  }
  window.__bootPanel = panel;
  window.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t !== window && (t.tagName === 'SCRIPT' || t.tagName === 'LINK')) {
      netFail.push(t.src || t.href || 'ملف');
      return;
    }
    fail(e.message || (e.error && e.error.message));
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    var r = e.reason;
    fail((r && (r.message || r)) || 'خطأ في التحميل');
  });

  /* تحميل كسول للملفات اللي مش محتاجة في أول فتحة */
  var FILES = { search: 'data/searchindex.js', riyad: 'data/riyadindex.js' };
  var P = {};
  window.bootNeed = function (names) {
    return Promise.all([].concat(names || []).map(function (n) {
      var src = FILES[n];
      if (!src) return Promise.resolve(true);
      if (P[n]) return P[n];
      P[n] = new Promise(function (res, rej) {
        var s = document.createElement('script');
        s.src = src;
        s.async = true;
        s.onload = function () { res(true); };
        s.onerror = function () { delete P[n]; netFail.push(src); rej(new Error('net')); };
        document.head.appendChild(s);
      });
      return P[n];
    }));
  };

  /* لو الصفحة فضلت فاضية ١٨ ثانية، نقول للمستخدم إن النت بطيء */
  setTimeout(function () {
    if (isBoot()) panel('التحميل بطيء', 'النت ضعيف. جرّب تحديث الصفحة، أو افتحها والنت أحسن مرة واحدة عشان تتخزن وتشتغل بدون إنترنت.');
  }, 18000);

  /* بعد أول فتحة كاملة: نخلي الـservice worker يخزّن كل الملفات الأساسية */
  window.addEventListener('load', function () {
    setTimeout(function () {
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: 'warm' });
        }
      } catch (e) {}
    }, 6000);
  });
})();
