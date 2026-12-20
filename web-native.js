/* ==================== طبقة الويب ====================
   بتشتغل بس في المتصفح. لو التطبيق الأصلي (أندرويد) موجود، الملف ده ما بيعملش حاجة
   لأن الدوال الأصلية بتكون موجودة أصلاً.
   بتوفّر: مواقيت الصلاة (نفس حساب أندرويد)، القبلة، الأذان والتنبيهات،
   التذكيرات، الاستماع وتحميل التلاوات، صورة المستخدم، الطباعة/المشاركة/النسخ.
   ==================================================== */
(function () {
  'use strict';
  var W = window;
  if (W.NativePrayer && W.NativeAudio && W.NativeTools) return; /* داخل تطبيق أندرويد */
  W.__WEBAPP = true;
  var BUILD = '3.9.14';
  /* لو الإصدار اتغيّر: امسح كاش الواجهة القديم وسجّل من جديد، وبعدها تحديث واحد */
  try {
    var seenBuild = ls('web:build', '');
    if (seenBuild !== BUILD) {
      lsSet('web:build', BUILD);
      if (seenBuild && 'caches' in W) {
        caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); })
          .then(function () { return ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) ? navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }) : null; })
          .then(function () {
            if (location.protocol.indexOf('http') === 0) {
              var k = 'web:reloaded';
              var done = false; try { done = sessionStorage.getItem(k) === BUILD; } catch (e) {}
              if (!done) { try { sessionStorage.setItem(k, BUILD); } catch (e) {} location.reload(); }
            }
          }).catch(function () {});
      }
    }
  } catch (e) {}

  /* ---------- أدوات ---------- */
  function ls(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function dkey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function toast(msg) {
    var t = document.getElementById('webToast');
    if (!t) { t = document.createElement('div'); t.id = 'webToast'; t.className = 'mut-toast'; document.body.appendChild(t); }
    t.textContent = msg;
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.textContent = ''; }, 3200);
  }

  /* ---------- حساب المواقيت: نفس كود PrayerCalc.java بالحرف ---------- */
  var RAD = Math.PI / 180;
  function sin(d) { return Math.sin(d * RAD); }
  function cos(d) { return Math.cos(d * RAD); }
  function tan(d) { return Math.tan(d * RAD); }
  function asin(x) { return Math.asin(Math.max(-1, Math.min(1, x))) / RAD; }
  function acos(x) { return Math.acos(Math.max(-1, Math.min(1, x))) / RAD; }
  function atan(x) { return Math.atan(x) / RAD; }
  function mod(a, b) { return a - b * Math.floor(a / b); }
  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function hourAngle(lat, dec, alt) {
    var c = (sin(alt) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec));
    if (c > 1 || c < -1) return NaN;
    return acos(c);
  }
  function angles(m) {
    if (m === 'egypt') return [19.5, 17.5, 0];
    if (m === 'mwl') return [18, 17, 0];
    if (m === 'umm_al_qura') return [18.5, 0, 90];
    if (m === 'karachi') return [18, 18, 0];
    if (m === 'isna') return [15, 15, 0];
    if (m === 'dubai') return [18.2, 18.2, 0];
    if (m === 'kuwait') return [18, 17.5, 0];
    if (m === 'qatar') return [18, 0, 90];
    if (m === 'turkey') return [18, 17, 0];
    if (m === 'singapore') return [20, 18, 0];
    return [19.5, 17.5, 0];
  }
  function times(lat, lon, y, mo, dy, tz, method, hanafi, adj) {
    var fi = angles(method);
    var jd = julian(y, mo, dy) - lon / (15 * 24);
    var t = (jd - 2451545.0) / 36525.0;
    var L0 = mod(280.46646 + t * (36000.76983 + t * 0.0003032), 360);
    var M = 357.52911 + t * (35999.05029 - 0.0001537 * t);
    var e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
    var C = sin(M) * (1.914602 - t * (0.004817 + 0.000014 * t)) + sin(2 * M) * (0.019993 - 0.000101 * t) + sin(3 * M) * 0.000289;
    var om = 125.04 - 1934.136 * t;
    var lam = L0 + C - 0.00569 - 0.00478 * sin(om);
    var eps0 = 23 + (26 + ((21.448 - t * (46.815 + t * (0.00059 - t * 0.001813)))) / 60) / 60;
    var eps = eps0 + 0.00256 * cos(om);
    var dec = asin(sin(eps) * sin(lam));
    var y2 = tan(eps / 2) * tan(eps / 2);
    var eot = 4 * (y2 * sin(2 * L0) - 2 * e * sin(M) + 4 * e * y2 * sin(M) * cos(2 * L0) - 0.5 * y2 * y2 * sin(4 * L0) - 1.25 * e * e * sin(2 * M)) * 180 / Math.PI;
    var noon = 720 - 4 * lon - eot + tz * 60;
    var fajr = noon - 4 * hourAngle(lat, dec, -fi[0]);
    var sunrise = noon - 4 * hourAngle(lat, dec, -0.833);
    var asrA = atan(1.0 / ((hanafi ? 2 : 1) + Math.abs(tan(lat - dec))));
    var asr = noon + 4 * hourAngle(lat, dec, asrA);
    var maghrib = noon + 4 * hourAngle(lat, dec, -0.833);
    var isha = fi[1] > 0 ? noon + 4 * hourAngle(lat, dec, -fi[1]) : maghrib + fi[2];
    var r = [fajr / 60.0, sunrise / 60.0, noon / 60.0, asr / 60.0, maghrib / 60.0, isha / 60.0];
    for (var i = 0; i < 6; i++) r[i] += (adj[i] || 0) / 60.0;
    return r;
  }

  var CITIES = [
    ['القاهرة', 30.0444, 31.2357], ['الجيزة', 30.0131, 31.2089], ['الإسكندرية', 31.2001, 29.9187],
    ['بورسعيد', 31.2653, 32.3019], ['السويس', 29.9668, 32.5498], ['الإسماعيلية', 30.5965, 32.2715],
    ['دمياط', 31.4165, 31.8133], ['المنصورة', 31.0409, 31.3785], ['طنطا', 30.7885, 31.0019],
    ['الزقازيق', 30.5877, 31.5020], ['بنها', 30.4596, 31.1837], ['كفر الشيخ', 31.1107, 30.9388],
    ['دمنهور', 31.0341, 30.4682], ['شبين الكوم', 30.5503, 31.0106], ['الفيوم', 29.3084, 30.8428],
    ['بني سويف', 29.0661, 31.0994], ['المنيا', 28.1099, 30.7503], ['أسيوط', 27.1809, 31.1837],
    ['سوهاج', 26.5560, 31.6948], ['قنا', 26.1551, 32.7160], ['الأقصر', 25.6872, 32.6396],
    ['أسوان', 24.0889, 32.8998], ['الغردقة', 27.2579, 33.8116], ['العريش', 31.1316, 33.7984],
    ['الطور', 28.2417, 33.6222], ['مرسى مطروح', 31.3543, 27.2373], ['الخارجة', 25.4514, 30.5464],
    ['شرم الشيخ', 27.9158, 34.3300], ['السادس من أكتوبر', 29.9285, 30.9188], ['القاهرة الجديدة', 30.0074, 31.4913],
    ['المحلة الكبرى', 30.9706, 31.1667], ['أخميم', 26.5622, 31.7453], ['إدفو', 24.9780, 32.8747],
    ['بلبيس', 30.4204, 31.5738], ['ملوي', 27.7346, 30.8404], ['قويسنا', 30.5640, 31.1600]
  ];
  var METHOD_KEYS = ['egypt', 'mwl', 'umm_al_qura', 'karachi', 'isna', 'dubai', 'kuwait', 'qatar', 'turkey', 'singapore'];
  var METHOD_NAMES = ['الهيئة المصرية العامة للمساحة', 'رابطة العالم الإسلامي', 'أم القرى (مكة)', 'جامعة العلوم الإسلامية كراتشي', 'ISNA (أمريكا الشمالية)', 'دبي', 'الكويت', 'قطر', 'تركيا (ديانت)', 'سنغافورة'];
  var KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  var NAMES = ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'];
  var SLOT = [0, 2, 3, 4, 5];

  var PK = 'web:prayer';
  function pdef() {
    return { city: 'طنطا', lat: 30.7885, lon: 31.0019, method: 'egypt', hanafi: false, mode: 'adhan', file: 'qatami', on: {}, adj: {} };
  }
  function pget() {
    var s = ls(PK, null);
    if (!s || typeof s !== 'object') { s = pdef(); lsSet(PK, s); }
    s.on = s.on || {}; s.adj = s.adj || {};
    return s;
  }
  function pset(s) { lsSet(PK, s); }

  function methodName(k) {
    for (var i = 0; i < METHOD_KEYS.length; i++) if (METHOD_KEYS[i] === k) return METHOD_NAMES[i];
    return METHOD_NAMES[0];
  }
  function dayTimes(day) {
    var s = pget();
    var d = day || new Date();
    var noon = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0);
    var off = -noon.getTimezoneOffset() / 60;
    var adj = [0, 0, 0, 0, 0, 0];
    for (var i = 0; i < 5; i++) adj[SLOT[i]] = +(s.adj[KEYS[i]] || 0);
    var t = times(+s.lat, +s.lon, d.getFullYear(), d.getMonth() + 1, d.getDate(), off, s.method, !!s.hanafi, adj);
    var out = [];
    for (var j = 0; j < 6; j++) {
      if (isNaN(t[j])) { out.push(0); continue; }
      var h = Math.floor(t[j]);
      var mi = Math.round((t[j] - h) * 60);
      if (mi >= 60) { mi -= 60; h++; }
      out.push(new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, mi, 0, 0).getTime());
    }
    return out;
  }
  function nextPrayer() {
    var now = Date.now(), t = dayTimes(new Date());
    for (var i = 0; i < 5; i++) if (t[SLOT[i]] > now) return { k: KEYS[i], n: NAMES[i], ms: t[SLOT[i]] };
    var tm = new Date(); tm.setDate(tm.getDate() + 1);
    var t2 = dayTimes(tm);
    return { k: KEYS[0], n: NAMES[0], ms: t2[SLOT[0]] };
  }
  function fileLabel() { return pget().file === 'custom' ? 'ملف من الجهاز' : 'الشيخ ناصر القطامي'; }
  function notifAllowed() {
    try { return (typeof Notification !== 'undefined') && Notification.permission === 'granted'; } catch (e) { return false; }
  }

  var NativePrayer = {
    state: function () {
      var s = pget(), t = dayTimes(new Date()), arr = [];
      for (var i = 0; i < 5; i++) arr.push({ k: KEYS[i], n: NAMES[i], on: s.on[KEYS[i]] !== false, ms: t[SLOT[i]], adj: +(s.adj[KEYS[i]] || 0) });
      var o = {
        city: s.city, lat: +s.lat, lon: +s.lon, method: s.method, methodName: methodName(s.method), hanafi: !!s.hanafi,
        mode: s.mode, file: s.file, fileLabel: fileLabel(), exact: true, notif: notifAllowed(),
        hasCustom: false, times: arr, next: nextPrayer()
      };
      return JSON.stringify(o);
    },
    cities: function () { return JSON.stringify(CITIES.map(function (c) { return c[0]; })); },
    setCity: function (i) {
      var s = pget(); i = +i;
      if (i >= 0 && i < CITIES.length) { s.city = CITIES[i][0]; s.lat = CITIES[i][1]; s.lon = CITIES[i][2]; pset(s); push(); }
      return this.state();
    },
    useLocation: function () { askLocation(); return this.state(); },
    pickImage: function () { pickImage(); },
    methods: function () { return JSON.stringify(METHOD_KEYS.map(function (k, i) { return [k, METHOD_NAMES[i]]; })); },
    set: function (key, value) {
      var s = pget();
      if (key === 'city') {
        for (var i = 0; i < CITIES.length; i++) if (CITIES[i][0] === value) { s.city = value; s.lat = CITIES[i][1]; s.lon = CITIES[i][2]; }
        if (value === 'موقعي الحالي') askLocation();
      } else if (key === 'method') { if (METHOD_KEYS.indexOf(value) >= 0) s.method = value; }
      else if (key === 'mode') { if (['adhan', 'notify', 'silent', 'off'].indexOf(value) >= 0) s.mode = value; }
      else if (key === 'hanafi') { s.hanafi = (value === true || value === 'true' || value === '1'); }
      pset(s);
      push();
      return this.state();
    },
    toggle: function (k, on) { var s = pget(); if (KEYS.indexOf(k) >= 0) s.on[k] = !!on; pset(s); return this.state(); },
    adjust: function (k, delta) {
      var s = pget();
      if (KEYS.indexOf(k) >= 0) { var v = (+s.adj[k] || 0) + (+delta || 0); s.adj[k] = Math.max(-30, Math.min(30, v)); }
      pset(s); push(); return this.state();
    },
    requestNotifications: function () {
      try {
        if (typeof Notification === 'undefined') { toast('المتصفح ده مش بيدعم الإشعارات.'); return; }
        Notification.requestPermission().then(function (p) {
          toast(p === 'granted' ? 'الإشعارات اتفعّلت.' : 'الإشعارات مرفوضة من المتصفح.');
          push();
        });
      } catch (e) {}
    },
    openSettings: function (what) { NativePrayer.requestNotifications(); },
    openOverlaySettings: function () { toast('النافذة فوق التطبيقات في أندرويد بس؛ في الويب التنبيه بيطلع إشعار من المتصفح.'); },
    openBatterySettings: function () { toast('إعدادات البطارية في أندرويد بس. في الويب سيب الصفحة مفتوحة عشان التنبيه يشتغل.'); },
    alertState: function () {
      return JSON.stringify({ on: ls('web:alertOn', true) !== false, snooze: ls('web:snooze', 10), overlay: false, exact: true, battery: true, method: pget().method, methodName: methodName(pget().method) });
    },
    setAlert: function (on) { lsSet('web:alertOn', !!on); return this.alertState(); },
    setSnooze: function (m) { m = Math.max(1, Math.min(60, +m || 10)); lsSet('web:snooze', m); return this.alertState(); },
    testAlert: function () { fire(0, true); },
    test: function () { playAdhan(); },
    stop: function () { stopAdhan(); },
    adhanPlaying: function () { return !!(adhan && !adhan.paused); },
    pickFile: function () { toast('ملف أذان من الجهاز في تطبيق أندرويد بس. الويب بيستخدم أذان القطامي.'); }
  };

  /* ---------- الأذان ---------- */
  var adhan = null;
  function playAdhan() {
    try {
      if (!adhan) { adhan = new Audio('adhan/adhan.mp3'); adhan.preload = 'auto'; }
      adhan.currentTime = 0;
      var pr = adhan.play();
      if (pr && pr.catch) pr.catch(function () { toast('المتصفح منع تشغيل الصوت من غير تفاعل. اضغط في الصفحة الأول.'); });
    } catch (e) {}
  }
  function stopAdhan() { try { if (adhan) { adhan.pause(); adhan.currentTime = 0; } } catch (e) {} }
  function notify(title, body) {
    try {
      if (!notifAllowed()) return;
      var n = new Notification(title, { body: body, icon: 'icon-192.png', tag: 'taalam-prayer' });
      n.onclick = function () { try { W.focus(); } catch (e) {} n.close(); };
    } catch (e) {}
  }
  function fire(idx, force) {
    var s = pget();
    if (!force && ls('web:alertOn', true) === false) return;
    var mode = s.mode || 'adhan';
    if (!force && mode === 'off') return;
    if (mode === 'adhan' || force) { playAdhan(); notify('حان وقت صلاة ' + NAMES[idx], 'الله أكبر. حي على الصلاة.'); }
    else if (mode === 'notify') notify('حان وقت صلاة ' + NAMES[idx], 'الله أكبر. حي على الصلاة.');
    else notify('حان وقت صلاة ' + NAMES[idx], 'حان وقت الصلاة.');
  }
  function push() {
    try { if (W.prayerUpdate) W.prayerUpdate(NativePrayer.state()); } catch (e) {}
  }

  /* ---------- التذكيرات (نفس قائمة أندرويد) ---------- */
  var RKEYS = ['sabah', 'masa', 'kahf', 'wird', 'qiyam', 'duha'];
  var RNAMES = ['أذكار الصباح', 'أذكار المساء', 'سورة الكهف', 'ورد القرآن اليومي', 'قيام الليل والوتر', 'صلاة الضحى'];
  var RBODY = ['وقت أذكار الصباح. اضغط لفتح الأذكار.', 'وقت أذكار المساء. اضغط لفتح الأذكار.', 'النهاردة جمعة. وقت سورة الكهف.', 'وقت ورد القرآن النهاردة.', 'وقت قيام الليل والوتر.', 'وقت صلاة الضحى.'];
  var RDH = [6, 17, 8, 5, 21, 8], RDM = [0, 30, 0, 45, 30, 30];
  var RK = 'web:reminders';
  function rget() {
    var s = ls(RK, null);
    if (!s || typeof s !== 'object') { s = {}; }
    RKEYS.forEach(function (k, i) {
      s[k] = s[k] || {};
      if (s[k].on == null) s[k].on = false;
      if (s[k].h == null) s[k].h = RDH[i];
      if (s[k].m == null) s[k].m = RDM[i];
      if (s[k].auto == null) s[k].auto = (i === 0 || i === 1);
    });
    lsSet(RK, s);
    return s;
  }
  function effective(i) {
    var s = rget(), k = RKEYS[i];
    if ((i === 0 || i === 1) && s[k].auto) {
      var t = dayTimes(new Date());
      var at = t[SLOT[i === 0 ? 0 : 2]] + 20 * 60000;
      var d = new Date(at);
      return [d.getHours(), d.getMinutes()];
    }
    return [s[k].h, s[k].m];
  }
  var NativeReminders = {
    state: function () {
      var s = rget(), out = [];
      for (var i = 0; i < RKEYS.length; i++) {
        var e = effective(i);
        out.push({
          k: RKEYS[i], n: RNAMES[i], on: !!s[RKEYS[i]].on, h: e[0], m: e[1],
          auto: !!s[RKEYS[i]].auto, canAuto: (i === 0 || i === 1),
          base: (i === 0 ? 'fajr' : i === 1 ? 'asr' : ''), off: 20,
          fh: s[RKEYS[i]].h, fm: s[RKEYS[i]].m, fajr: false
        });
      }
      return JSON.stringify(out);
    },
    set: function (k, on) { var s = rget(); if (s[k]) { s[k].on = !!on; lsSet(RK, s); if (on) NativePrayer.requestNotifications(); } },
    setAuto: function (k, on) { var s = rget(); if (s[k]) { s[k].auto = !!on; lsSet(RK, s); } },
    setTime: function (k, v) {
      var s = rget(), m = /^(\d{1,2}):(\d{2})$/.exec(String(v || ''));
      if (s[k] && m) { s[k].h = Math.max(0, Math.min(23, +m[1])); s[k].m = Math.max(0, Math.min(59, +m[2])); s[k].auto = false; lsSet(RK, s); }
    },
    setWirdFajr: function (on) { try { lsSet('web:wirdFajr', !!on); } catch (e) {} }
  };

  /* ---------- المؤقّت اللي بيشغّل الأذان والتذكيرات (الصفحة لازم تكون مفتوحة) ---------- */
  var lastTick = 0;
  function tick() {
    var now = Date.now();
    if (now - lastTick < 10000) return;
    lastTick = now;
    var d = dkey(), fired = ls('web:fired', {});
    if (!fired[d]) fired[d] = {};
    var s = pget(), t = dayTimes(new Date());
    for (var i = 0; i < 5; i++) {
      var ms = t[SLOT[i]];
      if (!ms) continue;
      if (s.on[KEYS[i]] === false) continue;
      if (now >= ms && now - ms < 90000 && !fired[d]['p' + i]) { fired[d]['p' + i] = 1; fire(i, false); }
    }
    var r = rget();
    for (var j = 0; j < RKEYS.length; j++) {
      if (!r[RKEYS[j]].on) continue;
      if (j === 2 && new Date().getDay() !== 5) continue; /* الكهف يوم الجمعة */
      var e = effective(j), at = new Date(); at.setHours(e[0], e[1], 0, 0);
      if (now >= at.getTime() && now - at.getTime() < 90000 && !fired[d]['r' + j]) { fired[d]['r' + j] = 1; notify(RNAMES[j], RBODY[j]); }
    }
    var keys = Object.keys(fired);
    if (keys.length > 8) { keys.sort(); keys.slice(0, keys.length - 8).forEach(function (k) { delete fired[k]; }); }
    lsSet('web:fired', fired);
  }
  setInterval(tick, 15000);
  setTimeout(tick, 2500);

  /* ---------- الموقع للقبلة والمواقيت ---------- */
  function askLocation() {
    if (!navigator.geolocation) { toast('المتصفح مش بيدعم تحديد الموقع. اختار مدينتك من القائمة.'); return; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      var s = pget();
      s.city = 'موقعي الحالي'; s.lat = pos.coords.latitude; s.lon = pos.coords.longitude;
      pset(s); push(); toast('المواقيت بقت على موقعك الحالي.');
    }, function () { toast('مقدرناش نعرف موقعك. اختار مدينتك من القائمة.'); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
  }
  /* للاختبار والتشخيص: نفس دالة الحساب */
  W.webPrayerTimes = function (lat, lon, y, mo, dy, tz, method, hanafi, adj) {
    return times(lat, lon, y, mo, dy, tz, method, hanafi, adj || [0, 0, 0, 0, 0, 0]);
  };
  W.webQibla = function () {
    var s = pget();
    var lat = +s.lat, lon = +s.lon;
    var mlat = 21.4225, mlon = 39.8262;
    var p1 = lat * RAD, p2 = mlat * RAD, dl = (mlon - lon) * RAD;
    var brg = Math.atan2(Math.sin(dl), Math.cos(p1) * Math.tan(p2) - Math.sin(p1) * Math.cos(dl)) / RAD;
    return (brg + 360) % 360;
  };

  /* ---------- الاستماع وتحميل التلاوات ---------- */
  var DB = null, savedKeys = {}, blobUrls = {};
  function openDB(cb) {
    if (DB) { cb(DB); return; }
    try {
      var rq = indexedDB.open('taalam-audio', 1);
      rq.onupgradeneeded = function () { rq.result.createObjectStore('files'); };
      rq.onsuccess = function () {
        DB = rq.result;
        var tx = DB.transaction('files', 'readonly').objectStore('files').getAllKeys();
        tx.onsuccess = function () { (tx.result || []).forEach(function (k) { savedKeys[k] = 1; }); cb(DB); };
        tx.onerror = function () { cb(DB); };
      };
      rq.onerror = function () { cb(null); };
    } catch (e) { cb(null); }
  }
  function idbGet(key, cb) {
    openDB(function (db) {
      if (!db) { cb(null); return; }
      try { var g = db.transaction('files', 'readonly').objectStore('files').get(key); g.onsuccess = function () { cb(g.result || null); }; g.onerror = function () { cb(null); }; } catch (e) { cb(null); }
    });
  }
  function idbPut(key, blob, cb) {
    openDB(function (db) {
      if (!db) { cb(false); return; }
      try { var t = db.transaction('files', 'readwrite'); t.objectStore('files').put(blob, key); t.oncomplete = function () { savedKeys[key] = 1; cb(true); }; t.onerror = function () { cb(false); }; } catch (e) { cb(false); }
    });
  }
  function idbDel(key, cb) {
    openDB(function (db) {
      if (!db) { cb(false); return; }
      try { var t = db.transaction('files', 'readwrite'); t.objectStore('files').delete(key); t.oncomplete = function () { delete savedKeys[key]; cb(true); }; t.onerror = function () { cb(false); }; } catch (e) { cb(false); }
    });
  }
  var CACHE_NAME = 'taalam-audio';
  var backend = {}; /* key -> 'idb' | 'cache' */
  function cacheUrl(r, s) { var base = CAT[r] ? CAT[r][1] : ''; return base + String(s).padStart(3, '0') + '.mp3'; }
  function cacheSupported() { try { return 'caches' in W; } catch (e) { return false; } }
  function cacheSave(r, s, blob, cb) {
    if (!cacheSupported()) { cb(false); return; }
    try {
      W.caches.open(CACHE_NAME).then(function (c) {
        return c.put(cacheUrl(r, s), new Response(blob));
      }).then(function () { backend[aKey(r, s)] = 'cache'; savedKeys[aKey(r, s)] = 1; cb(true); })
        .catch(function () { cb(false); });
    } catch (e) { cb(false); }
  }
  function cacheGet(r, s, cb) {
    if (!cacheSupported()) { cb(null); return; }
    try {
      W.caches.open(CACHE_NAME).then(function (c) { return c.match(cacheUrl(r, s)); })
        .then(function (res) { if (!res) { cb(null); return; } res.blob().then(cb).catch(function () { cb(null); }); })
        .catch(function () { cb(null); });
    } catch (e) { cb(null); }
  }
  function cacheDel(r, s, cb) {
    if (!cacheSupported()) { cb(false); return; }
    try {
      W.caches.open(CACHE_NAME).then(function (c) { return c.delete(cacheUrl(r, s)); })
        .then(function (ok) { delete savedKeys[aKey(r, s)]; cb(ok); }).catch(function () { cb(false); });
    } catch (e) { cb(false); }
  }
  function scanCache() {
    if (!cacheSupported()) return;
    try {
      W.caches.open(CACHE_NAME).then(function (c) { return c.keys(); }).then(function (reqs) {
        (reqs || []).forEach(function (req) {
          var u = req.url || '';
          for (var r = 0; r < CAT.length; r++) {
            var base = CAT[r][1];
            if (u.indexOf(base) === 0) {
              var n = parseInt(u.slice(base.length), 10);
              if (n > 0) { savedKeys[r + '_' + n] = 1; backend[r + '_' + n] = 'cache'; }
            }
          }
        });
      }).catch(function () {});
    } catch (e) {}
  }
  var CAT = (W.audioCatalog || []);
  function aUrl(r, s) { var base = CAT[r] ? CAT[r][1] : ''; return base + String(s).padStart(3, '0') + '.mp3'; }
  function aKey(r, s) { return r + '_' + s; }
  var el = null, cur = { r: -1, s: -1 }, st = 0, downloading = {};
  function tell(r, s, status, msg) { try { if (W.audioUpdate) W.audioUpdate(r, s, status, msg || ''); } catch (e) {} }
  function stopAudio() { try { if (el) { el.onplaying = el.onended = el.onerror = null; el.pause(); el.src = ''; } } catch (e) {} el = null; cur = { r: -1, s: -1 }; st = 0; }
  var NativeAudio = {
    saved: function (r, s) { return !!savedKeys[aKey(r, s)]; },
    downloading: function (r, s) { return !!downloading[aKey(r, s)]; },
    playState: function (r, s) { return (cur.r === r && cur.s === s) ? st : 0; },
    duration: function () { return el && isFinite(el.duration) ? Math.round(el.duration * 1000) : 0; },
    position: function () { return el ? Math.round((el.currentTime || 0) * 1000) : 0; },
    toggle: function (r, s) {
      if (cur.r === r && cur.s === s && el) {
        if (st === 2) { el.pause(); st = 3; tell(r, s, 'paused', ''); return; }
        if (st === 3) { el.play().then(function () { st = 2; tell(r, s, 'playing', ''); }).catch(function () { tell(r, s, 'error', 'تعذّر التشغيل.'); }); return; }
      }
      stopAudio();
      cur = { r: r, s: s }; st = 1;
      tell(r, s, 'loading', 'جاري فتح التلاوة…');
      var start = function (src, local) {
        var au = new Audio(src);
        el = au;
        au.preload = 'auto';
        au.onplaying = function () { if (el !== au) return; st = 2; tell(r, s, 'playing', local ? 'تشغيل من الجهاز' : 'بث التلاوة من الإنترنت'); };
        au.onended = function () { if (el !== au) return; st = 0; tell(r, s, 'ended', 'انتهت التلاوة.'); };
        au.onerror = function () { if (el !== au) return; stopAudio(); tell(r, s, 'error', 'تعذّر تشغيل التلاوة. اتأكد من الاتصال أو نزّل السورة الأول.'); };
        var pr = au.play();
        if (pr && pr.catch) pr.catch(function () { if (el !== au) return; st = 0; tell(r, s, 'error', 'المتصفح منع التشغيل. اضغط تشغيل تاني.'); });
      };
      var k = aKey(r, s);
      var playBlob = function (blob) {
        if (!blob) { start(aUrl(r, s), false); return; }
        if (blobUrls[k]) URL.revokeObjectURL(blobUrls[k]);
        blobUrls[k] = URL.createObjectURL(blob);
        start(blobUrls[k], true);
      };
      if (savedKeys[k]) {
        if (backend[k] === 'cache') cacheGet(r, s, playBlob);
        else idbGet(k, function (blob) { if (blob) playBlob(blob); else cacheGet(r, s, playBlob); });
      } else start(aUrl(r, s), false);
    },
    stop: function () { stopAudio(); },
    seek: function (val) { if (el && st >= 2) { try { el.currentTime = (el.duration || 0) * Math.max(0, Math.min(1000, val)) / 1000; } catch (e) {} } },
    download: function (r, s) {
      var k = aKey(r, s);
      if (downloading[k]) return;
      downloading[k] = 1;
      tell(r, s, 'downloading', 'بدأ التحميل. سيب الصفحة مفتوحة.');
      fetch(aUrl(r, s)).then(function (r2) {
        if (!r2.ok) throw new Error('http ' + r2.status);
        return r2.blob();
      }).then(function (blob) {
        idbPut(k, blob, function (ok) {
          if (ok) { backend[k] = 'idb'; delete downloading[k]; tell(r, s, 'saved', 'اتحفظت السورة. دلوقتي تقدر تشغّلها من غير إنترنت.'); return; }
          cacheSave(r, s, blob, function (ok2) {
            delete downloading[k];
            tell(r, s, ok2 ? 'saved' : 'error', ok2 ? 'اتحفظت السورة. دلوقتي تقدر تشغّلها من غير إنترنت.' : 'المتصفح مش بيسمح بالتحميل في الوضع ده.');
          });
        });
      }).catch(function () {
        delete downloading[k];
        tell(r, s, 'error', 'التحميل ماكملش. اتأكد من الإنترنت وجرّب تاني.');
      });
    },
    remove: function (r, s) {
      var k = aKey(r, s);
      if (cur.r === r && cur.s === s) stopAudio();
      idbDel(k, function (ok) {
        if (ok) { tell(r, s, 'removed', 'اتشالت السورة من الجهاز.'); return; }
        cacheDel(r, s, function (ok2) { tell(r, s, 'removed', ok2 ? 'اتشالت السورة من الجهاز.' : 'ما قدرناش نشيل السورة.'); });
      });
    },
    theme: function () {}
  };

  /* ---------- أدوات: طباعة/مشاركة/نسخ/صورة/تذكير ---------- */
  function pickImage() {
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.style.position = 'fixed'; inp.style.left = '-9999px';
    document.body.appendChild(inp);
    inp.onchange = function () {
      var f = inp.files && inp.files[0];
      if (!f) { inp.remove(); return; }
      var u = URL.createObjectURL(f), img = new Image();
      img.onload = function () {
        try {
          var side = Math.min(img.width, img.height);
          var c = document.createElement('canvas'); c.width = c.height = 320;
          c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 320, 320);
          var data = c.toDataURL('image/jpeg', 0.85);
          lsSet('avatar:data', data);
          var ver = Date.now();
          try { if (W.Score && W.Score.setAvatar) W.Score.setAvatar(ver); } catch (e) {}
          try { if (W.avatarUpdate) W.avatarUpdate(ver); } catch (e) {}
          toast('اتحفظت صورتك.');
        } catch (e) { toast('ما قدرناش نقرأ الصورة.'); }
        URL.revokeObjectURL(u); inp.remove();
      };
      img.onerror = function () { toast('ما قدرناش نقرأ الصورة. جرّب صورة تانية.'); URL.revokeObjectURL(u); inp.remove(); };
      img.src = u;
    };
    inp.click();
  }
  var NativeTools = {
    printPage: function (job) { setTimeout(function () { try { W.print(); } catch (e) {} }, 300); },
    copy: function (text) {
      var done = function () { toast('اتنسخت النتيجة.'); };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
        else { fallbackCopy(text); done(); }
      } catch (e) { fallbackCopy(text); done(); }
    },
    share: function (text) {
      if (navigator.share) { navigator.share({ text: text, title: 'متشابهات القرآن' }).catch(function () {}); return; }
      NativeTools.copy(text);
    },
    pickImage: pickImage,
    requestNotifications: NativePrayer.requestNotifications,
    bars: function () {},
    reminderOn: function () { return ls('web:mutReminder', 0) > 0; },
    setReminder: function (h, m) {
      var at = new Date(); at.setHours(h, m, 0, 0);
      if (at.getTime() < Date.now()) at.setDate(at.getDate() + 1);
      lsSet('web:mutReminder', at.getTime());
      setTimeout(function () { notify('مراجعة المتشابهات', 'وقت مراجعة المتشابهات.'); }, Math.max(1000, at.getTime() - Date.now()));
    },
    cancelReminder: function () { lsSet('web:mutReminder', 0); },
    nextPrayerNotif: function (on) { lsSet('web:nextNotif', !!on); if (on) NativePrayer.requestNotifications(); },
    nextPrayerRefresh: function () {}
    ,reminder: function () { return 0; }
  };
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    } catch (e) {}
  }

  scanCache();
  openDB(function () {});

  /* ---------- التسجيل ---------- */
  W.NativePrayer = NativePrayer;
  W.NativeAudio = NativeAudio;
  W.NativeTools = NativeTools;
  W.NativeReminders = NativeReminders;

  /* ---------- Service Worker + تثبيت كتطبيق ---------- */
  try {
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {});
    }
  } catch (e) {}
})();
