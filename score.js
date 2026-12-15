/* ==================== نظام النقط والمستويات ====================
   كل حاجة في التطبيق بتاخد نقط. الأولويات: الصلاة أولًا، بعدها القرآن
   والدروس، وبعدها الأذكار. الفروض اللي تفوت عليها خصم.
   النقط بتتحفظ على الجهاز في localStorage، ونفس أسلوب التطبيق في التخزين.
   ================================================================ */
(function () {
  'use strict';

  var EV = 'score:events', PR = 'score:prayers', SEED = 'score:seed:v1';

  /* جدول النقط: كل رقم هنا من نظام محمد اليومي */
  var P = {
    prayerOnTime: 10,     /* صلاة في وقتها */
    prayerMasjid: 20,     /* صلاة في المسجد */
    prayerSunnah: 10,     /* السنن الراتبة مع الصلاة */
    prayerMissed: -20,    /* فرض فايت */
    ward: 20,             /* ورد القرآن اليومي كامل */
    lesson: 20,           /* درس واختباره */
    stage: 100,           /* مرحلة كاملة في المسار */
    adhkar: 10            /* أذكار الصباح أو المساء */
  };

  /* حدود المستويات: تبدأ من الصفر. ٣٠٠=٣، ٦٠٠=٤، ١٠٠٠=٥، ١٥٠٠=٦،
     ٢٢٠٠=٧، ٣٠٠٠=٨، ٤٠٠٠=٩، ٥٥٠٠=١٠، ٧٥٠٠=١١، ٩٥٠٠=١٢، وبعدها +٢٥٠٠ لكل مستوى */
  var LEVELS = [0, 100, 200, 300, 600, 1000, 1500, 2200, 3000, 4000, 5500, 7500, 9500];
  var STEP = 2500;

  /* الرتب: D عند ١٥٠ وC عند ٣٥٠ زي نظامه، والباقي مكمّل على نفس السلّم */
  var RANKS = [['E', 0], ['D', 150], ['C', 350], ['B', 1000], ['A', 2200], ['S', 5500]];

  var PN = { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
  var MODES = [
    ['ontime', 'في الوقت', P.prayerOnTime],
    ['ontime_sunnah', 'في الوقت + السنن', P.prayerOnTime + P.prayerSunnah],
    ['masjid', 'في المسجد', P.prayerMasjid],
    ['masjid_sunnah', 'في المسجد + السنن', P.prayerMasjid + P.prayerSunnah],
    ['missed', 'فوّتت', P.prayerMissed]
  ];

  function ar(n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function ars(n) { return (n < 0 ? '−' : '+') + ar(Math.abs(n)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
  }
  function get(k, d) { try { var s = localStorage.getItem(k); return s == null ? d : JSON.parse(s); } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function dkey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function evs() { var m = get(EV, {}); return m && typeof m === 'object' ? m : {}; }
  function has(key) { return !!evs()[key]; }

  /* setEv(key, 0) بيمسح الحدث — عشان لو رجع في قراره النقط تتشال */
  function setEv(key, val, label, day) {
    var m = evs();
    if (!val) { if (m[key]) delete m[key]; }
    else { m[key] = { v: val, l: label || '', d: day || dkey(), t: Date.now() }; }
    put(EV, m);
    return val;
  }

  function xp() {
    var m = evs(), t = 0;
    Object.keys(m).forEach(function (k) { t += m[k].v || 0; });
    return Math.max(0, t);   /* الرصيد ما ينزلش تحت الصفر */
  }

  function level() {
    var x = xp(), last = LEVELS[LEVELS.length - 1];
    if (x >= last) return (LEVELS.length - 1) + Math.floor((x - last) / STEP);
    var lv = 0;
    for (var i = 1; i < LEVELS.length; i++) { if (x >= LEVELS[i]) lv = i; }
    return lv;
  }
  function prevAt() {
    var lv = level(), last = LEVELS[LEVELS.length - 1];
    if (lv < LEVELS.length) return LEVELS[lv];
    return last + (lv - (LEVELS.length - 1)) * STEP;
  }
  function nextAt() {
    var lv = level(), last = LEVELS[LEVELS.length - 1];
    if (lv < LEVELS.length - 1) return LEVELS[lv + 1];
    return last + (lv - (LEVELS.length - 1) + 1) * STEP;
  }
  function rank() {
    var x = xp(), r = 'E';
    for (var i = 0; i < RANKS.length; i++) { if (x >= RANKS[i][1]) r = RANKS[i][0]; }
    return r;
  }
  function today() {
    var m = evs(), k = dkey(), t = 0;
    Object.keys(m).forEach(function (k2) { if (m[k2].d === k) t += m[k2].v || 0; });
    return t;
  }

  function prayers() { var d = get(PR, {}); return d && typeof d === 'object' ? d : {}; }
  function prayerGet(k, day) { var d = prayers(), m = d[day || dkey()] || {}; return m[k] || null; }
  function modeVal(m) { for (var i = 0; i < MODES.length; i++) { if (MODES[i][0] === m) return MODES[i][2]; } return 0; }
  function modeLabel(m) { for (var i = 0; i < MODES.length; i++) { if (MODES[i][0] === m) return MODES[i][1]; } return ''; }

  function prayerSet(k, m, day) {
    day = day || dkey();
    var d = prayers();
    d[day] = d[day] || {};
    if (!m) delete d[day][k]; else d[day][k] = m;
    put(PR, d);
    setEv('prayer:' + day + ':' + k, modeVal(m), (PN[k] || k) + ' · ' + (modeLabel(m) || 'مسح'), day);
  }

  /* تسجيل الدروس اللي اتعدّت قبل ما النظام يتعمل — مرة واحدة بس */
  function seed(list) {
    if (get(SEED, false)) return 0;
    var n = 0;
    (list || []).forEach(function (row) {
      var id = row[0], title = row[1];
      if (!id) return;
      if (!evs()['lesson:' + id]) { setEv('lesson:' + id, P.lesson, 'درس: ' + (title || id)); n++; }
    });
    put(SEED, true);
    return n;
  }

  function bar(pct) {
    var w = Math.max(0, Math.min(100, Math.round(pct)));
    return '<div class="lvl-bar"><i style="width:' + w + '%"></i></div>';
  }

  /* صورة المستخدم: بتيجي من الجهاز وبتتحفظ جوه التطبيق */
  function avatarVer() { return get('avatar:ver', 0) || 0; }
  function setAvatar(v) { put('avatar:ver', v || 0); }
  function avatarSrc() {
    var d = get('avatar:data', '');
    if (d) return d;                     /* الويب: الصورة محفوظة كـ data URL */
    var v = avatarVer();
    return v ? ('/avatar.jpg?v=' + v) : '';   /* أندرويد: الملف من الطبقة الأصلية */
  }
  function avatarHTML() {
    var ph = '<span class="pl-ph" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8.5" r="3.5"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg></span>';
    var src = avatarSrc();
    return ph + (src ? '<img class="pl-img" src="' + src + '" alt="صورتك" hidden>' : '');
  }

  /* كارت اللاعب في أول الرئيسية: الصورة + المستوى + الرتبة + النقط */
  function playerCardHTML() {
    var x = xp(), lv = level(), rk = rank(), nx = nextAt(), pv = prevAt(), td = today();
    var pct = nx > pv ? ((x - pv) / (nx - pv) * 100) : 100;
    var left = Math.max(0, nx - x);
    return '<section class="panel player">'
      + '<div class="pl-top">'
      + '<button type="button" class="pl-av" data-av="1" aria-label="غيّر صورتك">' + avatarHTML() + '<span class="pl-edit" aria-hidden="true">✎</span></button>'
      + '<div class="pl-main">'
      + '<div class="pl-line"><strong>المستوى ' + ar(lv) + '</strong><span class="pl-rank">' + rk + '</span></div>'
      + '<small>' + ar(x) + ' نقطة · النهارده ' + ars(td) + '</small>'
      + bar(pct)
      + '<span class="pl-left">' + (left > 0 ? 'باقي ' + ar(left) + ' نقطة للمستوى ' + ar(lv + 1) : 'أعلى مستوى') + '</span>'
      + '</div></div>'
      + '<div class="pl-foot"><button type="button" class="text" data-open="score">كل النقط والتفاصيل ‹</button></div>'
      + '</section>';
  }

  /* كارت مختصر في الرئيسية */
  function cardHTML() {
    var x = xp(), lv = level(), rk = rank(), nx = nextAt(), pv = prevAt(), td = today();
    var pct = nx > pv ? ((x - pv) / (nx - pv) * 100) : 100;
    var left = Math.max(0, nx - x);
    return '<section class="panel lvl">'
      + '<div class="lvl-top"><span class="lvl-badge">' + rk + '</span>'
      + '<span class="lvl-main"><strong>المستوى ' + ar(lv) + '</strong><small>' + ar(x) + ' نقطة · رتبة ' + rk + '</small></span>'
      + '<button type="button" class="text" data-open="score">التفاصيل ‹</button></div>'
      + bar(pct)
      + '<div class="lvl-foot"><span>' + (left > 0 ? 'باقي ' + ar(left) + ' نقطة للمستوى ' + ar(lv + 1) : 'أعلى مستوى') + '</span>'
      + '<span class="lvl-today">النهارده ' + ars(td) + '</span></div>'
      + '</section>';
  }

  /* تسجيل الصلوات — بيتحط في شاشة الصلاة وفي شاشة النقط */
  function prayerPanelHTML(times, openKey) {
    if (!times || !times.length) return '';
    var rows = times.map(function (t) {
      var m = prayerGet(t.k), open = openKey === t.k;
      var st = m ? modeLabel(m) : 'مش مسجل';
      var cls = m ? (m === 'missed' ? 'sp-chip off' : 'sp-chip on') : 'sp-chip';
      var opts = open ? ('<div class="sp-opts">' + MODES.map(function (o) {
        return '<button type="button" class="sp-opt' + (m === o[0] ? ' on' : '') + '" data-spm="' + t.k + '" data-spmode="' + o[0] + '"><span>' + o[1] + '</span><b>' + ars(o[2]) + '</b></button>';
      }).join('') + '<button type="button" class="sp-opt" data-spm="' + t.k + '" data-spmode="none"><span>مسح التسجيل</span><b>٠</b></button></div>') : '';
      return '<div class="sp-row"><button type="button" class="sp-head" data-sp="' + t.k + '" aria-expanded="' + open + '">'
        + '<span class="sp-n">' + esc(t.n || PN[t.k]) + '</span><span class="' + cls + '">' + esc(st) + '</span>'
        + '<span class="sp-c" aria-hidden="true">' + (open ? '‹' : '›') + '</span></button>' + opts + '</div>';
    }).join('');
    var done = times.filter(function (t) { return !!prayerGet(t.k); }).length;
    return '<section class="panel sp"><div class="split"><h2>تسجيل صلوات النهاردة</h2><span class="pill">' + ar(done) + ' من ' + ar(times.length) + '</span></div>'
      + '<p class="source">سجّل كل صلاة زي ما صليتها: في الوقت +' + ar(P.prayerOnTime) + '، في المسجد +' + ar(P.prayerMasjid) + '، والسنن الراتبة +' + ar(P.prayerSunnah) + ' كمان. اللي تفوّتها ' + ars(P.prayerMissed) + '. التطبيق مش بيعرف تصلي إمتى، فالتسجيل بإيدك.</p>'
      + rows + '</section>';
  }

  /* شاشة النقط كاملة */
  function screenHTML(openKey, times) {
    var x = xp(), lv = level(), rk = rank(), nx = nextAt(), pv = prevAt(), td = today();
    var pct = nx > pv ? ((x - pv) / (nx - pv) * 100) : 100;
    var left = Math.max(0, nx - x);
    var m = evs(), k = dkey(), list = [];
    Object.keys(m).forEach(function (kk) { if (m[kk].d === k) list.push(m[kk]); });
    list.sort(function (a, b) { return (b.t || 0) - (a.t || 0); });
    var rows = list.length ? list.map(function (e) {
      return '<li class="sp-li"><span>' + esc(e.l) + '</span><b class="' + (e.v < 0 ? 'neg' : 'pos') + '">' + ars(e.v) + '</b></li>';
    }).join('') : '<li class="sp-li"><span>لسه مفيش نقط النهارده</span><b class="pos">٠</b></li>';

    var table = [
      ['١', 'الصلاة', 'في الوقت ' + ars(P.prayerOnTime) + ' · المسجد ' + ars(P.prayerMasjid) + ' · السنن ' + ars(P.prayerSunnah) + ' · فوّتت ' + ars(P.prayerMissed)],
      ['٢', 'ورد القرآن', 'الورد اليومي كامل ' + ars(P.ward)],
      ['٢', 'الدرس', 'درس واختباره ' + ars(P.lesson)],
      ['٣', 'الأذكار', 'أذكار الصباح أو المساء ' + ars(P.adhkar)]
    ].map(function (r) {
      return '<div class="sp-pri"><span class="sp-pri-n">' + r[0] + '</span><span class="sp-pri-t"><b>' + r[1] + '</b><small>' + r[2] + '</small></span></div>';
    }).join('');

    return '<div class="intro"><span class="eyebrow">النقط</span><h1>المستوى والرتبة</h1>'
      + '<p>كل حاجة بتعملها في التطبيق بتاخد نقط، وأعلى أولوية بتاخد أعلى نقط. الليفل بيبدأ من الصفر وبيزيد بالنقط.</p></div>'
      + '<section class="panel lvl lvl-big"><div class="lvl-top"><button type="button" class="pl-av big" data-av="1" aria-label="غيّر صورتك">' + avatarHTML() + '<span class="pl-edit" aria-hidden="true">✎</span></button>'
      + '<span class="lvl-main"><strong>المستوى ' + ar(lv) + '</strong><small>' + ar(x) + ' نقطة · رتبة ' + rk + '</small></span>'
      + '<span class="lvl-today">النهارده ' + ars(td) + '</span></div>'
      + bar(pct)
      + '<div class="lvl-foot"><span>' + (left > 0 ? 'باقي ' + ar(left) + ' نقطة للمستوى ' + ar(lv + 1) : 'أعلى مستوى') + '</span><span>' + ar(x) + ' / ' + ar(nx) + '</span></div></section>'
      + prayerPanelHTML(times || [], openKey)
      + '<section class="panel"><div class="split"><h2>نقط النهاردة</h2><span class="pill">' + ars(td) + '</span></div><ul class="sp-list">' + rows + '</ul></section>'
      + '<section class="panel"><h2>إزاي بتتحسب</h2><div class="sp-pri-wrap">' + table + '</div>'
      + '<p class="source">الأولوية ١ هي الأعلى نقطة. النقط بتتحفظ على جهازك، ولو شلت تسجيل حاجة نقطها بتتشال معاها.</p></section>';
  }

  window.Score = {
    avatarVer: avatarVer, setAvatar: setAvatar, playerCardHTML: playerCardHTML,
    P: P, LEVELS: LEVELS, RANKS: RANKS, MODES: MODES, PN: PN,
    xp: xp, level: level, rank: rank, today: today,
    nextAt: nextAt, prevAt: prevAt,
    set: setEv, has: has, prayerGet: prayerGet, prayerSet: prayerSet,
    seed: seed, cardHTML: cardHTML, prayerPanelHTML: prayerPanelHTML, screenHTML: screenHTML,
    dkey: dkey
  };
})();
