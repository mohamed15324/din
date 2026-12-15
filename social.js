/* social.js — الأصدقاء والشات والتحدي
   نفس نطاق نسخة أندرويد (Supabase): الحساب باسم مستخدم + باسورد، كود قصير،
   طلب صداقة، قبول، شات، حظر وبلاغ، وتحدي بالنقط.
   ملف مستقل عن app.js: بيستخدم بس الدوال العامة (render/go) وكلاسّات الستايل. */
(function () {
  'use strict';
  var W = window;

  var SOCIAL = {
    url: 'https://pcfoxtqmrfydhyhvuply.supabase.co',
    key: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBjZm94dHFtcmZ5ZGh5aHZ1cGx5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxNzE0MjUsImV4cCI6MjExMjc0NzQyNX0.WxF-E6WdB6eBbRJAVyjIeSP4Vx9I15GjbakJSJyzolQ',
    mailDomain: 'users.taalamdeen.app',
    pollMs: 4000
  };

  /* ---------- أدوات صغيرة ---------- */
  function g(k, d) { try { var s = localStorage.getItem(k); return s == null ? d : JSON.parse(s); } catch (e) { return d; } }
  function p(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function ar(n) { return String(n == null ? 0 : n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function btn(id, txt, k, attr) { return '<button type="button" id="' + id + '" class="' + (k || 'primary') + '" ' + (attr || '') + '>' + txt + '</button>'; }
  function el(id) { return document.getElementById(id); }
  function on(id, fn) { var e = el(id); if (e) e.addEventListener('click', fn); }
  function val(id) { var e = el(id); return e ? String(e.value || '').trim() : ''; }
  function intro(tag, title, desc) { return '<div class="intro"><span class="eyebrow">' + tag + '</span><h1>' + title + '</h1>' + (desc ? '<p>' + desc + '</p>' : '') + '</div>'; }
  function reRender() { try { if (W.App && W.App.render) W.App.render(false); } catch (e) {} }
  function goTo(v) { try { if (W.App && W.App.go) W.App.go(v); } catch (e) {} }

  /* ---------- حالة ---------- */
  var SOC = { tok: '', rtok: '', uid: '', code: '', name: '', hasEmail: false,
    busy: false, err: '', info: '', friends: [], reqs: [], msgs: [], loaded: false,
    poll: null, lastId: 0, active: null, needCode: '' };

  function socLoad() {
    SOC.tok = g('soc:tok', ''); SOC.rtok = g('soc:rtok', ''); SOC.uid = g('soc:uid', '');
    SOC.code = g('soc:code', ''); SOC.name = g('soc:name', ''); SOC.hasEmail = g('soc:mail', false) === true;
  }
  function socSaveAuth(j) {
    SOC.tok = (j && j.access_token) || '';
    SOC.rtok = (j && j.refresh_token) || SOC.rtok || '';
    SOC.uid = (j && j.user && j.user.id) || SOC.uid || '';
    p('soc:tok', SOC.tok); p('soc:rtok', SOC.rtok); p('soc:uid', SOC.uid);
  }
  function socSignOut() {
    p('soc:tok', ''); p('soc:rtok', ''); p('soc:uid', ''); p('soc:code', ''); p('soc:name', ''); p('soc:mail', false);
    SOC.tok = ''; SOC.rtok = ''; SOC.uid = ''; SOC.code = ''; SOC.name = ''; SOC.hasEmail = false;
    SOC.friends = []; SOC.reqs = []; SOC.msgs = []; SOC.loaded = false; SOC.err = ''; SOC.info = '';
    socStopPoll();
  }
  function signedIn() { return !!(SOC.tok && SOC.uid); }
  function socEmail(u) { return String(u || '').toLowerCase().replace(/[^a-z0-9_]/g, '') + '@' + SOCIAL.mailDomain; }
  function validUser(u) { return /^[a-z0-9_]{3,20}$/.test(String(u || '').toLowerCase()); }

  /* ---------- شبكة ---------- */
  function socRefresh() {
    if (!SOC.rtok) { socSignOut(); return Promise.resolve(false); }
    return fetch(SOCIAL.url + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', headers: { 'apikey': SOCIAL.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: SOC.rtok })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.access_token) { socSaveAuth(j); return true; }
      socSignOut(); return false;
    }).catch(function () { return false; });
  }
  function socReq(path, opts, retried) {
    opts = opts || {};
    var headers = { 'apikey': SOCIAL.key, 'Content-Type': 'application/json' };
    headers['Authorization'] = 'Bearer ' + (SOC.tok || SOCIAL.key);
    for (var k in (opts.headers || {})) headers[k] = opts.headers[k];
    return fetch(SOCIAL.url + path, {
      method: opts.method || 'GET', headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { j = null; }
        if (!r.ok) {
          if (r.status === 401 && !retried && SOC.rtok && path.indexOf('/auth/v1/') !== 0) {
            return socRefresh().then(function (ok) { if (!ok) throw new Error('session'); return socReq(path, opts, true); });
          }
          var m = (j && (j.msg || j.message || j.error_description || j.error)) || ('http_' + r.status);
          var err = new Error(m); err.status = r.status; throw err;
        }
        return j;
      });
    });
  }

  /* ---------- حساب ---------- */
  function socRandomCode() {
    var a = 'abcdefghjkmnpqrstuvwxyz23456789', s = '';
    for (var i = 0; i < 6; i++) s += a[Math.floor(Math.random() * a.length)];
    return s;
  }
  function socCreateProfile(displayName) {
    var tries = 0;
    function attempt() {
      var code = socRandomCode();
      return socReq('/rest/v1/profiles', { method: 'POST', headers: { 'Prefer': 'return=minimal' },
        body: { id: SOC.uid, code: code, display_name: displayName } }).then(function () {
        SOC.code = code; SOC.name = displayName; p('soc:code', code); p('soc:name', displayName);
        return { code: code, display_name: displayName };
      }).catch(function (e) {
        tries++;
        if (tries < 5 && /duplicate|unique|23505/i.test(String(e.message))) return attempt();
        throw e;
      });
    }
    return attempt();
  }
  function socFetchMe() {
    return socReq('/rest/v1/rpc/my_profile', { method: 'POST', body: {} }).then(function (rows) {
      var pr = (rows && rows[0]) || null;
      if (pr) {
        SOC.code = pr.code || ''; SOC.name = pr.display_name || ''; SOC.hasEmail = !!pr.has_recovery_email;
        p('soc:code', SOC.code); p('soc:name', SOC.name); p('soc:mail', SOC.hasEmail);
      }
      return pr;
    });
  }
  function socSignIn(u, pw) {
    return socReq('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: socEmail(u), password: pw } })
      .then(function (j) { socSaveAuth(j); return socFetchMe(); });
  }
  function socSignUp(u, pw) {
    return socReq('/auth/v1/signup', { method: 'POST', body: { email: socEmail(u), password: pw } })
      .then(function (j) {
        if (!j || !j.access_token) throw new Error('confirm_email_enabled');
        socSaveAuth(j);
        return socCreateProfile(u);
      });
  }

  /* ---------- أصدقاء ---------- */
  function socLoadFriends() {
    return socReq('/rest/v1/friendships?select=user_a,user_b').then(function (rows) {
      var other = (rows || []).map(function (r) { return r.user_a === SOC.uid ? r.user_b : r.user_a; });
      if (!other.length) { SOC.friends = []; return []; }
      return socReq('/rest/v1/profiles?select=id,code,display_name&id=in.(' + other.join(',') + ')')
        .then(function (ps) { SOC.friends = ps || []; return SOC.friends; });
    });
  }
  function socLoadReqs() {
    return socReq('/rest/v1/friend_requests?select=id,sender_id,receiver_id,status,created_at&status=eq.pending&order=created_at.desc')
      .then(function (rows) {
        SOC.reqs = rows || [];
        var ids = SOC.reqs.map(function (r) { return r.sender_id; });
        if (!ids.length) return SOC.reqs;
        return socReq('/rest/v1/profiles?select=id,code,display_name&id=in.(' + ids.join(',') + ')').then(function (ps) {
          var by = {}; (ps || []).forEach(function (x) { by[x.id] = x; });
          SOC.reqs.forEach(function (r) { r._from = by[r.sender_id] || {}; });
          return SOC.reqs;
        });
      });
  }
  function socSendRequest(code) {
    return socReq('/rest/v1/rpc/find_by_code', { method: 'POST', body: { p_code: String(code || '').toLowerCase() } }).then(function (rows) {
      var pr = (rows && rows[0]) || null;
      if (!pr) throw new Error('not_found');
      if (pr.id === SOC.uid) throw new Error('self');
      return socReq('/rest/v1/friend_requests', { method: 'POST', body: { sender_id: SOC.uid, receiver_id: pr.id } })
        .then(function () { return pr; });
    });
  }
  function socAnswer(id, accept) {
    return socReq('/rest/v1/rpc/' + (accept ? 'accept_friend_request' : 'reject_friend_request'), { method: 'POST', body: { p_request: id } });
  }
  function socLoadMsgs(peer) {
    var q = '/rest/v1/messages?select=id,sender_id,recipient_id,body,created_at'
      + '&or=(and(sender_id.eq.' + SOC.uid + ',recipient_id.eq.' + peer + '),and(sender_id.eq.' + peer + ',recipient_id.eq.' + SOC.uid + '))'
      + '&order=id.asc&limit=200';
    return socReq(q).then(function (rows) {
      SOC.msgs = rows || [];
      if (SOC.msgs.length) SOC.lastId = SOC.msgs[SOC.msgs.length - 1].id;
      return SOC.msgs;
    });
  }
  function socSend(peer, text) {
    return socReq('/rest/v1/messages', { method: 'POST', headers: { 'Prefer': 'return=representation' },
      body: { sender_id: SOC.uid, recipient_id: peer, body: text } }).then(function (rows) {
      var m = rows && rows[0];
      if (m) { SOC.msgs.push(m); SOC.lastId = m.id; }
      return m;
    });
  }
  function socBlock(peer) {
    return socReq('/rest/v1/blocks', { method: 'POST', body: { blocker_id: SOC.uid, blocked_id: peer } }).then(function () { SOC.msgs = []; });
  }
  function socReport(messageId, reason) {
    return socReq('/rest/v1/rpc/report_message', { method: 'POST', body: { p_message: messageId, p_reason: reason } });
  }

  /* ---------- رسايل أخطاء ---------- */
  function socMsgErr(e) {
    var m = String((e && e.message) || e || '');
    if (/session/.test(m)) return 'الجلسة خلصت. سجّل دخول تاني.';
    if (/invalid login|invalid_grant|Invalid login/i.test(m)) return 'الاسم أو الباسورد غلط.';
    if (/user already registered|already been registered|23505/i.test(m)) return 'الاسم ده محجوز. جرّب اسم تاني.';
    if (/confirm_email_enabled/i.test(m)) return 'التسجيل محتاج تأكيد إيميل ومش متاح دلوقتي.';
    if (/not_found/.test(m)) return 'مفيش حساب بالكود ده. اتأكد من الكود.';
    if (/self/.test(m)) return 'ده كودك انت.';
    if (/password/i.test(m) && /least|short/i.test(m)) return 'الباسورد قصير. ٦ حروف على الأقل.';
    if (/rate limit|too many/i.test(m)) return 'محاولات كتير. استنى شوية وجرّب تاني.';
    if (/Failed to fetch|NetworkError|load failed/i.test(m)) return 'مفيش اتصال. اتأكد من الإنترنت وجرّب تاني.';
    return 'حصلت مشكلة: ' + m;
  }
  function errBox() { return SOC.err ? '<p class="source soc-err">' + esc(SOC.err) + '</p>' : ''; }
  function note(t) { return t ? '<p class="source">' + esc(t) + '</p>' : ''; }

  /* ==================== واجهة الأصدقاء ==================== */
  function socAuthHTML() {
    return intro('الأصدقاء', 'حسابك',
      'حساب باسم مستخدم وباسورد، عشان تضيف أصحابك وتتكلم معاهم وتتحداهم. نفس الحساب بيشتغل على الويب والآيفون والأندرويد.')
      + '<section class="panel"><h2>دخول أو حساب جديد</h2>'
      + '<div class="field"><label for="socUser">اسم المستخدم</label>'
      + '<input id="socUser" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="حروف إنجليزي وأرقام، من ٣ لـ٢٠"></div>'
      + '<div class="field"><label for="socPass">الباسورد</label>'
      + '<input id="socPass" type="password" autocomplete="current-password" placeholder="٦ حروف على الأقل"></div>'
      + '<div class="action-row">' + btn('socIn', 'دخول') + btn('socUp', 'حساب جديد', 'secondary') + '</div>'
      + errBox() + note(SOC.info)
      + '<p class="source">الكود بيظهر بعد أول دخول، وبتديه لأصحابك عشان يضيفوك. الرسايل بتتحفظ على السيرفر، والتطبيق مش بيبعت إشعارات وهو مقفول.</p>'
      + '</section>';
  }

  function socCodeCard() {
    return '<section class="panel"><h2>كودك</h2>'
      + '<p class="soc-code">' + esc(SOC.code || '—') + '</p>'
      + '<p class="source">ادّي الكود ده لأصحابك عشان يضيفوك. اسمك: ' + esc(SOC.name || '—') + '</p>'
      + '<div class="action-row">' + btn('socCopy', 'انسخ الكود', 'secondary') + '</div></section>';
  }

  function socHomeHTML() {
    if (!SOC.loaded) { SOC.loaded = true; setTimeout(function () { socLoadAll(); }, 0); }
    var reqs = (SOC.reqs || []).map(function (r) {
      var nm = (r._from && r._from.display_name) || 'مستخدم';
      return '<div class="soc-req"><span>' + esc(nm) + '</span><span class="soc-req-b">'
        + '<button type="button" class="secondary" data-socacc="' + r.id + '">أوافق</button>'
        + '<button type="button" class="text" data-socrej="' + r.id + '">أرفض</button></span></div>';
    }).join('') || '<p class="source">مفيش طلبات جديدة.</p>';
    var friends = (SOC.friends || []).map(function (f) {
      return '<button type="button" class="ask-ext-a" data-socpeer="' + f.id + '" data-socname="' + esc(f.display_name || '') + '">'
        + esc(f.display_name || '—') + ' · ' + esc(f.code || '') + '</button>';
    }).join('') || '<p class="source">لسه مفيش أصدقاء. ابعت كودك لصاحبك أو ضيفه بكوده.</p>';
    return intro('الأصدقاء', 'أصحابك', 'ضيف صاحبك بالكود، واتكلم معاه، واعملوا تحدي بالنقط.')
      + socCodeCard()
      + '<section class="panel"><h2>أضف صاحب بكوده</h2>'
      + '<div class="field"><label for="socFind">كود صاحبك</label>'
      + '<input id="socFind" autocapitalize="none" spellcheck="false" placeholder="٦ حروف"></div>'
      + '<div class="action-row">' + btn('socAdd', 'ابعت طلب صداقة') + '</div>'
      + errBox() + note(SOC.info) + '</section>'
      + '<section class="panel"><h2>طلبات مستنية</h2>' + reqs + '</section>'
      + '<section class="panel"><h2>أصدقاؤك</h2>' + friends + '</section>'
      + '<section class="panel"><h2>التحدي</h2><p class="source">تحدي أسبوع بينك وبين صاحبك، رقم واحد بيتراكم من الصلوات والتعلّم.</p>'
      + '<div class="action-row">' + btn('socChal', 'افتح التحدي', 'secondary') + '</div></section>'
      + '<section class="panel"><div class="action-row">' + btn('socOut', 'خروج من الحساب', 'text') + '</div></section>';
  }

  function socChatHTML(view) {
    var msgs = (SOC.msgs || []).map(function (m) {
      var mine = m.sender_id === SOC.uid;
      return '<div class="ask-msg ' + (mine ? 'u' : 'b') + '">' + esc(m.body) + '</div>';
    }).join('') || '<p class="source">ابدأ الكلام.</p>';
    var who = view.name || 'صاحبك';
    return '<div class="ask-top"><button type="button" class="ask-new" id="socBack">→ رجوع</button>'
      + '<span class="soc-note">' + esc(who) + '</span></div>'
      + '<section class="panel"><div class="ask-body" id="socMsgs">' + msgs + '</div>'
      + '<div class="ask-inbar"><input id="socText" class="ask-in" placeholder="اكتب رسالة" maxlength="2000">'
      + '<button type="button" class="ask-send" id="socSend">إرسال</button></div>'
      + errBox() + note(SOC.info)
      + '<div class="action-row">' + btn('socBlk', 'حظر', 'text') + '</div>'
      + '<p class="source">الرسايل بتتحدّث كل ٤ ثواني والشاشة مفتوحة بس. مفيش إشعار والتطبيق مقفول.</p></section>';
  }

  /* ==================== واجهة التحدي ==================== */
  var CH = { list: [], chal: null, board: [], cat: [], day: '', items: [],
    screen: 'list', err: '', info: '', loaded: false, sig: '', poll: null, active: null };

  var CH_PRAYERS = [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];

  function chToday() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function chDayAr(iso) { var q = String(iso).split('-'); return ar(+q[2]) + '/' + ar(+q[1]); }
  function chAddDays(iso, n) { var d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function chPeerId() { return CH.chal && CH.chal.challenger === SOC.uid ? CH.chal.opponent : (CH.chal ? CH.chal.challenger : ''); }
  function chPts(uid, day) { var r = CH.board.filter(function (x) { return x.user_id === uid && x.day === day; })[0]; return r ? r.points : 0; }
  function chItemsOf(uid, day) { var r = CH.board.filter(function (x) { return x.user_id === uid && x.day === day; })[0]; return (r && r.items) || []; }
  function chSum(uid) { return CH.board.filter(function (x) { return x.user_id === uid; }).reduce(function (s, x) { return s + (x.points || 0); }, 0); }
  function chErrText(e) {
    var m = String((e && e.message) || e || '');
    if (/challenge_not_active/.test(m)) return 'التحدي مش شغال دلوقتي.';
    if (/day_out_of_range/.test(m)) return 'اليوم ده بره مدة التحدي.';
    if (/unknown_item/.test(m)) return 'بند غير معروف.';
    if (/not_your_entry/.test(m)) return 'ده بند صاحبك مش بتاعك.';
    if (/already_answered/.test(m)) return 'التحدي ده اترد عليه خلاص.';
    if (/not_your_challenge/.test(m)) return 'الطلب ده مش موجه لك.';
    if (/duplicate|23505/i.test(m)) return 'الطلب موجود بالفعل.';
    return socMsgErr(e);
  }

  function chLoadList() {
    return socReq('/rest/v1/challenges?select=id,challenger,opponent,status,created_at,starts_on,ends_on&order=created_at.desc&limit=50')
      .then(function (rows) {
        CH.list = rows || [];
        var ids = []; CH.list.forEach(function (c) { ids.push(c.challenger); ids.push(c.opponent); });
        ids = ids.filter(function (v, i) { return ids.indexOf(v) === i; });
        if (!ids.length) return CH.list;
        return socReq('/rest/v1/profiles?select=id,display_name,code&id=in.(' + ids.join(',') + ')').then(function (ps) {
          var by = {}; (ps || []).forEach(function (x) { by[x.id] = x; });
          CH.list.forEach(function (c) { c._opp = by[c.challenger === SOC.uid ? c.opponent : c.challenger] || {}; });
          return CH.list;
        });
      });
  }
  function chLoadCatalog() {
    return socReq('/rest/v1/challenge_items?select=key,label,points,grp,ord&order=ord').then(function (rows) { CH.cat = rows || []; return CH.cat; });
  }
  function chLoadOne(id) {
    return socReq('/rest/v1/challenges?select=id,challenger,opponent,status,starts_on,ends_on&id=eq.' + id)
      .then(function (rows) {
        CH.chal = (rows || [])[0] || null;
        if (!CH.chal) throw new Error('challenge_not_found');
        return chLoadCatalog();
      })
      .then(function () { return socReq('/rest/v1/profiles?select=id,display_name&id=in.(' + CH.chal.challenger + ',' + CH.chal.opponent + ')'); })
      .then(function (ps) {
        var by = {}; (ps || []).forEach(function (x) { by[x.id] = x; });
        CH.chal._opp = by[chPeerId()] || {}; CH.chal._me = by[SOC.uid] || {};
        return socReq('/rest/v1/rpc/challenge_board', { method: 'POST', body: { p_id: CH.chal.id } });
      })
      .then(function (b) {
        CH.board = b || []; CH.day = chToday();
        var mine = CH.board.filter(function (r) { return r.user_id === SOC.uid && r.day === CH.day; })[0];
        CH.items = mine ? (mine.items || []).slice() : [];
        return CH.chal;
      });
  }
  function chCreate(opponent) {
    return socReq('/rest/v1/challenges', { method: 'POST', headers: { 'Prefer': 'return=minimal' }, body: { challenger: SOC.uid, opponent: opponent } });
  }
  function chAccept(id) { return socReq('/rest/v1/rpc/accept_challenge', { method: 'POST', body: { p_id: id } }); }
  function chReject(id) { return socReq('/rest/v1/rpc/reject_challenge', { method: 'POST', body: { p_id: id } }); }
  function chSaveItems(chalId, day, items) {
    var body = { challenge_id: chalId, user_id: SOC.uid, day: day, items: items };
    return socReq('/rest/v1/challenge_entries', { method: 'POST', headers: { 'Prefer': 'return=minimal' }, body: body })
      .catch(function (e) {
        if (e.status === 409 || /duplicate|23505/i.test(String(e.message))) {
          return socReq('/rest/v1/challenge_entries?challenge_id=eq.' + chalId + '&user_id=eq.' + SOC.uid + '&day=eq.' + day,
            { method: 'PATCH', headers: { 'Prefer': 'return=minimal' }, body: { items: items } });
        }
        throw e;
      });
  }

  function chListHTML() {
    if (!CH.loaded) { CH.loaded = true; setTimeout(function () { chLoadList().then(reRender).catch(function (e) { CH.err = chErrText(e); reRender(); }); }, 0); }
    var rows = (CH.list || []).map(function (c) {
      var st = { pending: 'مستني موافقة', active: 'شغال', finished: 'خلص', rejected: 'مرفوض' }[c.status] || c.status;
      var nm = (c._opp && c._opp.display_name) || '—';
      return '<button type="button" class="ask-ext-a" data-chal="' + c.id + '">' + esc(nm) + ' · ' + st + '</button>';
    }).join('') || '<p class="source">مفيش تحديات لسه. ابدأ واحد مع صاحبك.</p>';
    return '<div class="ask-top"><button type="button" class="ask-new" id="chBack">→ رجوع</button></div>'
      + intro('التحدي', 'تحدي الأسبوع', 'أسبوع واحد ورقم واحد بيتراكم: الصلوات والتعلّم كلهم في نفس الرقم. اللي يجمع أكتر في آخر الأسبوع يكسب.')
      + '<section class="panel"><h2>تحدياتك</h2>' + rows + errBox() + note(CH.info)
      + '<div class="action-row">' + btn('chNew', 'تحدي جديد') + '</div>'
      + '<p class="source">كله بالأمانة: كل واحد بيعلّم على اللي عمله، والتطبيق مش بيتحقق.</p></section>';
  }

  function chNewHTML() {
    var fr = (SOC.friends || []).map(function (f) {
      return '<button type="button" class="ask-ext-a" data-chpeer="' + f.id + '">' + esc(f.display_name || '—') + ' · ' + esc(f.code || '') + '</button>';
    }).join('') || '<p class="source">محتاج صديق الأول. ارجع للأصدقاء وضيف صاحبك بالكود.</p>';
    return '<div class="ask-top"><button type="button" class="ask-new" id="chBack">→ رجوع</button></div>'
      + '<section class="panel"><h2>تحدي جديد</h2>'
      + '<p class="source">اختار صاحبك. مايبدأش غير لما هو يوافق، والأسبوع بيبدأ من يوم الموافقة.</p>'
      + fr + errBox() + '</section>';
  }

  function chOneHTML() {
    var c = CH.chal;
    if (!c) return '<div class="ask-top"><button type="button" class="ask-new" id="chBack">→ رجوع</button></div><section class="panel"><h2>التحدي</h2><p class="source">مش موجود.</p></section>';
    var st = { pending: 'مستني موافقة', active: 'شغال', finished: 'خلص', rejected: 'مرفوض' }[c.status] || c.status;
    var me = (c._me && c._me.display_name) || 'انت', opp = (c._opp && c._opp.display_name) || 'صاحبك';
    var head = '<div class="ask-top"><button type="button" class="ask-new" id="chBack">→ رجوع</button>'
      + '<span class="soc-note">تحدي الأسبوع · ' + st + (c.ends_on ? (' · لآخر يوم ' + esc(chDayAr(c.ends_on))) : '') + '</span></div>';
    if (c.status === 'pending') {
      var incoming = c.opponent === SOC.uid;
      return head + '<section class="panel"><h2>' + esc(opp) + '</h2>'
        + '<p class="source">' + (incoming ? 'صاحبك بدأ تحدي. لو وافقت يبدأ الأسبوع النهاردة.' : 'الطلب اتبعت. مستني موافقة ' + esc(opp) + '.') + '</p>'
        + (incoming ? '<div class="action-row">' + btn('chAccept', 'أوافق') + btn('chReject', 'أرفض', 'secondary') + '</div>' : '')
        + errBox() + '</section>';
    }
    var today = chToday(), tm = chSum(SOC.uid), to = chSum(chPeerId());
    var big = '<section class="panel"><div class="chal-score">'
      + '<div class="chal-side"><span class="chal-who">' + esc(me) + '</span><span class="chal-num">' + ar(tm) + '</span></div>'
      + '<div class="chal-vs">—</div>'
      + '<div class="chal-side"><span class="chal-who">' + esc(opp) + '</span><span class="chal-num">' + ar(to) + '</span></div>'
      + '</div><p class="source chal-lead">' + (tm > to ? 'انت متقدم' : (tm < to ? esc(opp) + ' متقدم' : 'متعادلين')) + ' · الرقم بيتراكم على الأسبوع</p>';
    var mine = chItemsOf(SOC.uid, today), theirs = chItemsOf(chPeerId(), today);
    var tbl = CH_PRAYERS.map(function (pr) {
      var k = pr[0];
      var myOn = (mine.indexOf('p_' + k) >= 0 || mine.indexOf('m_' + k) >= 0);
      var hisOn = (theirs.indexOf('p_' + k) >= 0 || theirs.indexOf('m_' + k) >= 0);
      return '<div class="chal-prow"><span class="chal-pname">' + pr[1] + '</span>'
        + '<span class="chal-pcell">' + esc(me) + ': ' + (myOn ? '✓' : 'لسه') + '</span>'
        + '<span class="chal-pcell">' + esc(opp) + ': ' + (hisOn ? '✓' : 'لسه') + '</span></div>';
    }).join('');
    big += '<div class="ask-src-card"><div class="ask-src-n">صلوات النهاردة</div>' + tbl + '</div></section>';
    var myBtns = '';
    if (c.status === 'active') {
      myBtns = CH_PRAYERS.map(function (pr) {
        var k = pr[0];
        var onP = CH.items.indexOf('p_' + k) >= 0, onM = CH.items.indexOf('m_' + k) >= 0,
          onL = CH.items.indexOf('l_' + k) >= 0, onX = CH.items.indexOf('x_' + k) >= 0;
        return '<div class="chal-prow"><span class="chal-pname">' + pr[1] + '</span>'
          + '<button type="button" class="ask-chip' + (onP ? ' on' : '') + '" data-chp="p" data-chpr="' + k + '" aria-pressed="' + onP + '">في وقتها +١٠</button>'
          + '<button type="button" class="ask-chip' + (onM ? ' on' : '') + '" data-chp="m" data-chpr="' + k + '" aria-pressed="' + onM + '">مسجد +١٠</button>'
          + '<button type="button" class="ask-chip' + (onL ? ' on' : '') + '" data-chp="l" data-chpr="' + k + '" aria-pressed="' + onL + '">اتأخرت −٢٠</button>'
          + '<button type="button" class="ask-chip' + (onX ? ' on' : '') + '" data-chp="x" data-chpr="' + k + '" aria-pressed="' + onX + '">فاتت −٢٥</button>'
          + '</div>';
      }).join('');
    }
    function chip(it) {
      var on = CH.items.indexOf(it.key) >= 0;
      var sign = it.points > 0 ? ('+' + ar(it.points)) : ('−' + ar(Math.abs(it.points)));
      return '<button type="button" class="ask-chip' + (on ? ' on' : '') + '" data-chitem="' + it.key + '" aria-pressed="' + on + '">'
        + (on ? '✓ ' : '') + esc(it.label) + ' (' + sign + ')</button>';
    }
    var otherChips = (CH.cat || []).filter(function (it) { return it.grp === 'prayer' && ['sunnah', 'adhkar', 'duha', 'qiyam', 'witr', 'fast'].indexOf(it.key) >= 0; }).map(chip).join(' ');
    var learnChips = (CH.cat || []).filter(function (it) { return it.grp === 'learn'; }).map(chip).join(' ');
    var days = '';
    if (c.starts_on) {
      for (var i = 0; i < 7; i++) {
        var d = chAddDays(c.starts_on, i);
        if (d > today) break;
        var a = chPts(SOC.uid, d), b = chPts(chPeerId(), d);
        days += '<div class="ask-src-card chal-day' + (d === today ? ' chal-today' : '') + '"><div class="ask-src-n">' + chDayAr(d) + (d === today ? ' · النهاردة' : '') + '</div>'
          + '<div class="ask-vref">' + esc(me) + ': ' + ar(a) + ' · ' + esc(opp) + ': ' + ar(b)
          + ((a === 0 && b === 0) ? ' · مفيش تسجيل' : '') + '</div></div>';
      }
    }
    return head + big
      + (c.status === 'active' ? '<section class="panel"><h2>علّم على اللي عملته النهاردة</h2>'
        + '<p class="source">الصلوات:</p><div class="chal-prays">' + myBtns + '</div>'
        + (otherChips ? '<p class="source">بنود تانية:</p><div class="ask-chips">' + otherChips + '</div>' : '')
        + (learnChips ? '<p class="source">تعلّم:</p><div class="ask-chips">' + learnChips + '</div>' : '')
        + '<p class="source">النقط بتتحسب في السيرفر من البنود، مش من التطبيق.</p></section>' : '')
      + '<section class="panel"><h2>يوم بيوم</h2>' + (days || '<p class="source">لسه مفيش أيام.</p>') + '</section>'
      + errBox() + note(CH.info);
  }

  /* ---------- تحميل البيانات ---------- */
  function socLoadAll() {
    return socFetchMe().then(function () { return socLoadFriends(); })
      .then(function () { return socLoadReqs(); })
      .then(function () { SOC.loaded = true; reRender(); })
      .catch(function (e) { SOC.err = socMsgErr(e); reRender(); });
  }

  function chStopPoll() { if (CH.poll) { clearInterval(CH.poll); CH.poll = null; } }
  function chStartPoll() {
    chStopPoll();
    CH.poll = setInterval(function () {
      if (!CH.active || CH.active.id !== 'challenge' || CH.screen !== 'one' || !CH.chal || CH.chal.status !== 'active') { chStopPoll(); return; }
      chLoadOne(CH.chal.id).then(function () {
        var sig = JSON.stringify(CH.board.map(function (r) { return [r.user_id, r.day, r.points, (r.items || []).join(',')]; }));
        if (sig !== CH.sig) { CH.sig = sig; reRender(); }
      }).catch(function () {});
    }, SOCIAL.pollMs);
  }
  function socStopPoll() { if (SOC.poll) { clearInterval(SOC.poll); SOC.poll = null; } }
  function socStartPoll() {
    socStopPoll();
    SOC.poll = setInterval(function () {
      if (!SOC.active || SOC.active.id !== 'chat') { socStopPoll(); return; }
      var peer = SOC.active.peer;
      socLoadMsgs(peer).then(function () {
        var last = SOC.msgs.length ? SOC.msgs[SOC.msgs.length - 1].id : 0;
        if (last !== SOC.lastId || !SOC.msgs.length) { SOC.lastId = last; reRender(); }
      }).catch(function () {});
    }, SOCIAL.pollMs);
  }

  /* ---------- الواجهة العامة ---------- */
  function html(view) {
    if (!signedIn()) { SOC.screen = 'auth'; return socAuthHTML(); }
    if (view && view.id === 'chat') return socChatHTML(view);
    return socHomeHTML();
  }

  function bind(view) {
    if (view && view.id === 'chat') { bindChat(view); return; }
    if (view && view.id === 'challenge') { bindChallenge(view); return; }
    bindFriends();
  }

  function bindFriends() {
    SOC.active = { id: 'friends' };
    if (!signedIn()) {
      on('socIn', function () { authAction(false); });
      on('socUp', function () { authAction(true); });
      var pw = el('socPass');
      if (pw) pw.addEventListener('keydown', function (e) { if (e.key === 'Enter') authAction(false); });
      return;
    }
    on('socCopy', function () {
      var t = SOC.code || '';
      try {
        if (W.NativeTools && W.NativeTools.copy) { W.NativeTools.copy(t); return; }
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t); SOC.info = 'اتنسخ الكود.'; reRender(); return; }
      } catch (e) {}
      SOC.info = 'الكود: ' + t;
      reRender();
    });
    on('socAdd', function () {
      var code = val('socFind');
      SOC.err = ''; SOC.info = '';
      if (!/^[a-z0-9]{6}$/i.test(code)) { SOC.err = 'الكود ٦ حروف.'; reRender(); return; }
      SOC.busy = true;
      socSendRequest(code).then(function (pr) {
        SOC.busy = false; SOC.info = 'اتبعت طلب صداقة لـ' + (pr.display_name || 'صاحبك') + '.';
        reRender();
      }).catch(function (e) { SOC.busy = false; SOC.err = socMsgErr(e); reRender(); });
    });
    on('socOut', function () { socSignOut(); SOC.info = ''; reRender(); });
    on('socChal', function () { goTo({ id: 'challenge' }); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-socacc]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-socacc');
        SOC.err = '';
        socAnswer(id, true).then(function () { SOC.info = 'بقيتوا أصحاب.'; SOC.loaded = false; socLoadAll(); })
          .catch(function (e) { SOC.err = socMsgErr(e); reRender(); });
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-socrej]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-socrej');
        SOC.err = '';
        socAnswer(id, false).then(function () { SOC.info = 'اترفض الطلب.'; SOC.loaded = false; socLoadAll(); })
          .catch(function (e) { SOC.err = socMsgErr(e); reRender(); });
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-socpeer]'), function (b) {
      b.onclick = function () {
        var peer = b.getAttribute('data-socpeer'), nm = b.getAttribute('data-socname') || '';
        SOC.msgs = []; SOC.err = ''; SOC.info = '';
        goTo({ id: 'chat', peer: peer, name: nm });
      };
    });
  }

  function authAction(isNew) {
    var u = val('socUser').toLowerCase(), pw = val('socPass');
    SOC.err = ''; SOC.info = '';
    if (!validUser(u)) { SOC.err = 'اسم المستخدم حروف إنجليزي وأرقام، من ٣ لـ٢٠.'; reRender(); return; }
    if (pw.length < 6) { SOC.err = 'الباسورد ٦ حروف على الأقل.'; reRender(); return; }
    SOC.busy = true;
    var run = isNew ? socSignUp(u, pw) : socSignIn(u, pw);
    run.then(function () {
      SOC.busy = false; SOC.loaded = false; SOC.info = isNew ? 'الحساب اتعمل.' : '';
      socLoadAll();
    }).catch(function (e) { SOC.busy = false; SOC.err = socMsgErr(e); reRender(); });
  }

  function bindChat(view) {
    SOC.active = { id: 'chat', peer: view.peer };
    on('socBack', function () { socStopPoll(); try { if (W.App && W.App.prev) W.App.prev(); else goTo({ id: 'friends' }); } catch (e) { goTo({ id: 'friends' }); } });
    function send() {
      var t = val('socText');
      if (!t) return;
      SOC.err = '';
      var box = el('socText'); if (box) box.value = '';
      socSend(view.peer, t).then(function () { SOC.lastId = 0; reRender(); })
        .catch(function (e) { SOC.err = socMsgErr(e); reRender(); });
    }
    on('socSend', send);
    var inp = el('socText');
    if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); send(); } });
    on('socBlk', function () {
      if (!W.confirm('حظر ' + (view.name || 'صاحبك') + '؟ مش هتقدر تتبادلوا رسايل تاني.')) return;
      socBlock(view.peer).then(function () { SOC.info = 'اتحظر.'; reRender(); }).catch(function (e) { SOC.err = socMsgErr(e); reRender(); });
    });
    socLoadMsgs(view.peer).then(function () { SOC.lastId = SOC.msgs.length ? SOC.msgs[SOC.msgs.length - 1].id : 0; reRender(); })
      .catch(function (e) { SOC.err = socMsgErr(e); reRender(); });
    socStartPoll();
  }

  function bindChallenge(view) {
    CH.active = { id: 'challenge' };
    if (!signedIn()) { goTo({ id: 'friends' }); return; }
    if (!SOC.friends.length) { socLoadFriends().then(function () { reRender(); }).catch(function () {}); }
    on('chBack', function () {
      if (CH.screen === 'list') { CH.screen = 'list'; goTo({ id: 'friends' }); return; }
      CH.screen = 'list'; CH.chal = null; chStopPoll(); reRender();
    });
    on('chNew', function () { CH.screen = 'new'; CH.err = ''; reRender(); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-chpeer]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-chpeer');
        CH.err = '';
        chCreate(id).then(function () { CH.info = 'اتبعت التحدي. مستني موافقة صاحبك.'; CH.screen = 'list'; CH.loaded = false; reRender(); })
          .catch(function (e) { CH.err = chErrText(e); reRender(); });
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-chal]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-chal');
        CH.err = ''; CH.screen = 'one';
        chLoadOne(id).then(function () { CH.sig = ''; reRender(); chStartPoll(); })
          .catch(function (e) { CH.err = chErrText(e); reRender(); });
      };
    });
    on('chAccept', function () {
      chAccept(CH.chal.id).then(function () { CH.info = 'التحدي بدأ.'; return chLoadOne(CH.chal.id); }).then(function () { reRender(); chStartPoll(); })
        .catch(function (e) { CH.err = chErrText(e); reRender(); });
    });
    on('chReject', function () {
      chReject(CH.chal.id).then(function () { CH.screen = 'list'; CH.loaded = false; CH.info = 'اترفض التحدي.'; reRender(); })
        .catch(function (e) { CH.err = chErrText(e); reRender(); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-chitem]'), function (b) {
      b.onclick = function () {
        var key = b.getAttribute('data-chitem');
        var items = CH.items.slice(), i = items.indexOf(key);
        if (i >= 0) items.splice(i, 1); else items.push(key);
        CH.items = items;
        chSaveItems(CH.chal.id, CH.day, items.slice()).then(function () { return chLoadOne(CH.chal.id); })
          .then(function () { reRender(); }).catch(function (e) { CH.err = chErrText(e); reRender(); });
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-chp]'), function (b) {
      b.onclick = function () {
        var state = b.getAttribute('data-chp'), prayer = b.getAttribute('data-chpr');
        var items = CH.items.slice();
        function key(pre) { return pre + '_' + prayer; }
        function toggle(k) { var i = items.indexOf(k); if (i >= 0) { items.splice(i, 1); return false; } items.push(k); return true; }
        function drop(list) { items = items.filter(function (x) { return list.indexOf(x) < 0; }); }
        if (state === 'p') { if (toggle(key('p'))) drop([key('l'), key('x')]); }
        else if (state === 'm') { if (toggle(key('m'))) { drop([key('l'), key('x')]); if (items.indexOf(key('p')) < 0) items.push(key('p')); } }
        else if (state === 'l') { if (toggle(key('l'))) drop([key('p'), key('m'), key('x')]); }
        else if (state === 'x') { if (toggle(key('x'))) drop([key('p'), key('m'), key('l')]); }
        CH.items = items;
        chSaveItems(CH.chal.id, CH.day, items.slice()).then(function () { return chLoadOne(CH.chal.id); })
          .then(function () { reRender(); }).catch(function (e) { CH.err = chErrText(e); reRender(); });
      };
    });
    if (CH.screen === 'list' && !CH.list.length) {
      chLoadList().then(reRender).catch(function (e) { CH.err = chErrText(e); reRender(); });
    }
  }

  function chHTML() {
    if (CH.screen === 'new') return chNewHTML();
    if (CH.screen === 'one') return chOneHTML();
    return chListHTML();
  }

  /* ---------- التصدير ---------- */
  socLoad();
  var API = {
    html: function (view) { return view && view.id === 'challenge' ? chHTML() : html(view); },
    bind: function (view) { return view && view.id === 'challenge' ? bindChallenge(view) : bind(view); },
    signedIn: signedIn,
    code: function () { return SOC.code; },
    signOut: socSignOut,
    _state: function () { return { SOC: SOC, CH: CH }; }
  };
  W.Social = API;

  /* مدخلات في قائمة الأقسام بعد ما app.js يتحمّل */
  function addDrawer() {
    try {
      var D = W.App && W.App.DRAWER;
      if (!D) return;
      for (var i = 0; i < D.length; i++) {
        for (var j = 0; j < D[i][1].length; j++) if (D[i][1][j][0] === 'friends') return;
      }
      D.splice(D.length - 1, 0, ['الأصدقاء', [['friends', 'الأصدقاء والشات', '♥'], ['challenge', 'التحدي', '⚡']]]);
    } catch (e) {}
  }
  addDrawer();
})();
