(function(){'use strict';
const APPVER=(document.querySelector('meta[name="app-version"]')||{}).content||'3.9.4';
const APPPF=()=>window.__WEBAPP?'ويب':'أندرويد';
const app=document.getElementById('app'),back=document.getElementById('back'),theme=document.getElementById('theme');
const ar=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const escape=s=>String(s==null?'':s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const rich=s=>escape(s).replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>').replace(/\[خ\]/g,'<span class="conflict-flag">مسألة خلافية</span>');
const get=(k,d)=>{try{const s=localStorage.getItem(k);return s==null?d:JSON.parse(s);}catch(e){return d;}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const cs=window.chapters, vs=window.quran, secs=window.lessonSections, reciters=window.audioCatalog;
const lessons=(key)=>[].concat(...secs[key].units.map(u=>u.lessons));
const pages=Array.from({length:605},()=>[]),surahs=Array.from({length:115},()=>[]),juz=[];vs.forEach(v=>{pages[v[1]].push(v); const c=+v[0].split(':')[0]; surahs[c].push(v); if(!juz[v[2]])juz[v[2]]=v[1];});
const BANNER='<svg viewBox="0 0 800 420" preserveAspectRatio="xMidYMid slice" role="presentation" aria-hidden="true"><defs><linearGradient id="bsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--hero-a)"/><stop offset=".62" stop-color="var(--hero-b)"/><stop offset="1" stop-color="var(--hero-c)"/></linearGradient><radialGradient id="bgl" cx=".72" cy=".3" r=".58"><stop offset="0" stop-color="var(--hero-glow)" stop-opacity=".34"/><stop offset="1" stop-color="var(--hero-glow)" stop-opacity="0"/></radialGradient><mask id="bcr"><rect width="800" height="420" fill="#fff"/><circle cx="666" cy="78" r="42" fill="#000"/></mask></defs><rect width="800" height="420" fill="url(#bsk)"/><rect width="800" height="420" fill="url(#bgl)"/><g fill="var(--hero-moon)" opacity=".85"><circle cx="120" cy="70" r="2.2"/><circle cx="210" cy="130" r="1.6"/><circle cx="330" cy="60" r="1.9"/><circle cx="430" cy="110" r="1.4"/><circle cx="700" cy="150" r="1.7"/><circle cx="760" cy="70" r="1.5"/><circle cx="520" cy="50" r="1.3"/></g><circle cx="640" cy="96" r="44" fill="var(--hero-moon)" mask="url(#bcr)"/><g fill="var(--hero-dark)"><rect x="0" y="330" width="800" height="90"/><rect x="120" y="250" width="16" height="90"/><path d="M128 226 l10 22 h-20 z"/><rect x="230" y="240" width="18" height="100"/><path d="M239 214 l11 24 h-22 z"/><rect x="560" y="240" width="18" height="100"/><path d="M569 214 l11 24 h-22 z"/><rect x="670" y="252" width="16" height="88"/><path d="M678 228 l10 22 h-20 z"/><path d="M300 330 v-52 a60 60 0 0 1 120 0 v52 z"/><path d="M470 330 v-40 a44 44 0 0 1 88 0 v40 z"/><circle cx="360" cy="252" r="6"/><circle cx="514" cy="268" r="5"/></g><rect x="0" y="328" width="800" height="2" fill="var(--hero-glow)" opacity=".45"/></svg>';

const bridge=window.NativeAudio||null, historyLocal=[];let view={id:get('tourDone',false)?'home':'tour',t:0}, version=0, seerahPct=0;
let taf={mode:'muyassar',s:1,a:1}, audio={r:0,s:1}, readPage=Math.min(604,Math.max(1,+get('readPage',1)||1));
let data=null, request=null, loadingScripts=Promise.resolve();
const routes={quran:['القرآن','اختار تقرأ، تفهم، تتعلّم التجويد، أو تسمع التلاوة.']};
const verseText=v=>{const b=surahs[1][0][3]+' ';return v[0]!=='1:1'&&v[0].endsWith(':1')&&v[3].indexOf(b)===0?v[3].slice(b.length):v[3];};
const label=(i)=>cs[i-1][1]; const subject=(s,a)=>surahs[s][a-1];
const intro=(tag,title,desc)=>`<div class="intro"><span class="eyebrow">${tag}</span><h1>${title}</h1>${desc?`<p>${desc}</p>`:''}</div>`;
const button=(id,txt,klass='primary',attr='')=>`<button type="button" id="${id}" class="${klass}" ${attr}>${txt}</button>`;
const select=(id,name,vals,chosen)=>`<div><label for="${id}">${name}</label><select id="${id}">${vals.map(v=>`<option value="${v[0]}" ${String(v[0])===String(chosen)?'selected':''}>${escape(v[1])}</option>`).join('')}</select></div>`;
const card=(id,icon,title,sub)=>`<button type="button" class="nav-card" data-open="${id}"><span class="symbol" aria-hidden="true">${icon}</span><span class="card-text"><strong>${title}</strong>${sub?`<small>${sub}</small>`:''}</span><span class="chevron" aria-hidden="true">‹</span></button>`;
function action(id,fn,event='click'){const el=document.getElementById(id);if(el)el.addEventListener(event,fn);}
function go(v){if(view.id==='audio'&&v.id!=='audio'&&bridge)bridge.stop();historyLocal.push(view);view=v;render(true);}
function prev(){if(!historyLocal.length)return false; if(view.id==='audio'&&bridge)bridge.stop();view=historyLocal.pop();render(true);return true;}
function replace(v){view=v;render(true);}
function open(id){if(secs[id])go({id:'section',key:id});else go({id:id});}
window.appOpen=open;
function exitTour(){put('tourDone',true);historyLocal.length=0;replace({id:'home'});}
function palette(){const p=get('palette','c');document.documentElement.setAttribute('data-palette',p);return p;}
function color(){const d=get('dark',false);document.documentElement.classList.toggle('dark',d);palette();theme.innerHTML=d?'☀ <span>فاتح</span>':'☾ <span>داكن</span>';theme.setAttribute('aria-label',d?'تشغيل الوضع الفاتح':'تشغيل الوضع الداكن');theme.setAttribute('aria-pressed',String(d));try{const c=getComputedStyle(document.documentElement).getPropertyValue('--surface').trim();if(window.NativeTools&&NativeTools.bars)NativeTools.bars(c||'#ffffff',d);else if(bridge)bridge.theme(d);}catch(e){if(bridge)bridge.theme(d);}}
window.appBack=prev;
window.avatarUpdate=function(v){try{Score.setAvatar(v);if(view.id==='home'||view.id==='score')render(false);}catch(e){}};theme.onclick=()=>{put('dark',!get('dark',false));color();};var tbEl=document.getElementById('tabbar');if(tbEl){Array.prototype.forEach.call(tbEl.querySelectorAll('button'),function(b){b.onclick=function(){var t=b.getAttribute('data-tab');if(t==='home')replace({id:'home'});else if(t==='quran')replace({id:'quran'});else if(t==='prayer')replace({id:'prayer'});else if(t==='adhkar')replace({id:'adhkarScreen'});};});}back.onclick=prev;document.getElementById('sources').onclick=()=>{if(view.id!=='sources')go({id:'sources'});};
function quizDone(l){return get('course-1:pass:'+l.id,false);}
const current=()=>secs[view.key].units[view.u].lessons[view.i];
const renderBlocks=items=>(items||[]).filter(b=>b.text).map(b=>`<section class="panel">${b.label?`<h2>${escape(b.label)}</h2>`:''}${b.steps?`<ol class="lesson-steps">${b.steps.map(x=>`<li>${escape(x)}</li>`).join('')}</ol>`:`<p class="lesson-copy">${rich(b.text)}</p>`}</section>`).join('');
const docs=(l)=>(l.sources.length?`<section class="panel source"><h2>المصادر</h2><ul class="sources-list">${l.sources.map(r=>`<li>${escape(r.label)}${r.note?` · ${escape(r.note)}`:''}</li>`).join('')}</ul></section>`:'');
const chaptersOptions=cs.map(c=>[c[0],c[1]]);
function pMethods(){try{return JSON.parse(pbridge.methods());}catch(e){return[];}}
function alState(){try{return (pbridge&&pbridge.alertState)?JSON.parse(pbridge.alertState()):null;}catch(e){return null;}}
function alertHTML(){
 if(!pbridge||!pbridge.alertState)return intro('الصلاة','تنبيه الصلاة','التنبيه اللي بيطلع فوق أي تطبيق بيشتغل جوه تطبيق أندرويد بس.');
 const A=alState();
 if(!A)return intro('الصلاة','تنبيه الصلاة','مش قادر أقرأ إعدادات التنبيه دلوقتي.');
 const pill=v=>v?'<span class="pill ok">✓ مفعّلة</span>':'<span class="pill no">محتاجة تفعيل</span>';
 return intro('الصلاة','تنبيه الصلاة','وقت دخول كل صلاة بتطلع شاشة فوق أي تطبيق: اسم الصلاة، والوقت الباقي لخروج وقتها، وزرار «صليت» و«فكّرني بعدين».')
 +`<div class="panel"><h2>التنبيه</h2><p class="muted">${A.on?'شغال':'مقفول'}</p><div class="action-row">${button('alToggle',A.on?'إيقاف التنبيه':'تشغيل التنبيه',A.on?'secondary':'primary')}${button('alTest','جرّب التنبيه','secondary')}</div></div>`
 +`<div class="panel selector"><h2>طريقة الحساب</h2><p class="muted">الطريقة اللي بتحسب بيها مواقيت الصلاة.</p>${select('alMethod','طريقة الحساب',pMethods(),A.method)}</div>`
 +`<div class="panel"><h2>فكّرني بعدين</h2><p class="muted">المدة اللي التنبيه يرجع بعدها لما تضغط «فكّرني بعدين».</p><div class="action-row">${[5,10,15].map(m=>button('alSn'+m,ar(m)+' دقايق',A.snooze===m?'primary':'secondary')).join('')}</div></div>`
 +`<div class="panel"><h2>الصلاحيات</h2>
   <div class="perm-row"><div><strong>الظهور فوق التطبيقات</strong><small>لازم عشان شاشة التنبيه تطلع فوق أي تطبيق.</small></div>${pill(A.overlay)}</div>
   ${A.overlay?'':button('alOverlay','اسمح بالظهور فوق التطبيقات','secondary')}
   <div class="perm-row"><div><strong>منبهات دقيقة</strong><small>من غيرها التنبيه ممكن يتأخر دقايق.</small></div>${pill(A.exact)}</div>
   ${A.exact?'':button('alExact','اسمح بالمنبهات الدقيقة','secondary')}
   <div class="perm-row"><div><strong>استثناء من تحسين البطارية</strong><small>عشان النظام ميقفلش الخدمة والتليفون مقفول.</small></div>${pill(A.battery)}</div>
   ${A.battery?'':button('alBattery','استثني التطبيق من تحسين البطارية','secondary')}
  </div>`
 +`<p class="source">التنبيه بيشتغل من غير إنترنت، وبيستخدم نفس مواقيت الصلاة اللي في التطبيق.</p>`;
}
function remindersState(){try{return (window.NativeReminders&&NativeReminders.state)?JSON.parse(NativeReminders.state()):null;}catch(e){return null;}}
function remindersHTML(){
 if(!window.NativeReminders||!NativeReminders.state)return intro('الصلاة','تذكيرات','التذكيرات بتشتغل جوه تطبيق أندرويد بس.');
 const list=remindersState();
 if(!list)return intro('الصلاة','تذكيرات','مش قادر أقرأ التذكيرات دلوقتي.');
 const P=prState(); const exact=P?P.exact:true;
 const row=r=>{
  const auto=!!(r.canAuto&&r.auto);
  const clock=r.h!=null?prayerClock(new Date(2000,0,1,r.h,r.m).getTime()):'';
  const after=r.base==='fajr'?'بعد الفجر':r.base==='asr'?'بعد العصر':'';
  const sub=!r.on?'مقفول':(r.fajr?'بعد الفجر بنص ساعة':(auto?('كل يوم '+clock+' ('+after+' بـ'+ar(r.off||20)+' دقيقة)'):'كل يوم الساعة '+clock));
  return `<div class="rem-row"><div class="rem-main"><strong>${escape(r.n)}</strong><small>${sub}</small></div><button type="button" class="switch${r.on?' on':''}" data-rem="${r.k}" aria-pressed="${r.on}"><i></i></button></div>`
  +(r.canAuto?`<div class="rem-auto"><span>يتبع المواقيت</span><button type="button" class="switch sm${auto?' on':''}" data-remauto="${r.k}" aria-pressed="${auto}"><i></i></button></div>`:'')
  +((r.on&&!auto)?`<div class="rem-time"><label for="rt_${r.k}">الوقت</label><input type="time" id="rt_${r.k}" value="${String(r.h).padStart(2,'0')}:${String(r.m).padStart(2,'0')}"></div>`:'')
  +(r.canAuto&&auto?`<p class="muted small">${after==='بعد الفجر'?'بيتحسب من فجر اليوم اللي عندك في التطبيق وبعديه ٢٠ دقيقة.':'بيتحسب من عصر اليوم اللي عندك في التطبيق وبعديه ٢٠ دقيقة.'} بيتحدّث لوحده لما المواقيت تتغير.</p>`:'')
  +(r.k==='kahf'?`<p class="muted small">بيظهر يوم الجمعة بس.</p>`:'')
  +(r.k==='wird'?`<p class="muted small">افتراضيًا بعد الفجر بنص ساعة، ولو غيّرت الوقت بيتثبت على الوقت اللي تختاره.</p>`:'');
 };
 return intro('الصلاة','تذكيرات','تذكيرات الأذكار والورد والقيام والضحى. كلها مقفولة لحد ما تشغّلها بنفسك. أذكار الصباح والمساء بيتبعوا مواقيت الصلاة تلقائيًا.')
  +(exact?'':`<div class="notice">المنبهات الدقيقة مش مسموحة، فالتذكيرات ممكن تتأخر دقايق. <button type="button" class="text" id="remExact">اسمح بالمنبهات الدقيقة</button></div>`)
  +`<div class="panel">${list.map(row).join('')}</div>`
  +`<p class="source">أوقات التذكيرات محفوظة على جهازك، وبتتجدول بنفس منبهات التطبيق الدقيقة.</p>`;
}
function render(fresh){let html='', id=view.id,k=view.key, s, x; version++; const stamp=version;
 if(id!=='mutPrint')document.body.classList.remove('printing');
 document.body.classList.toggle('msh-mode',id==='read');
 back.hidden=!historyLocal.length; document.getElementById('sources').hidden=id==='tour';document.querySelector('footer span').hidden=id==='tour';
 if(id==='tour'){
  const t=[['أهلاً بك','اختار قسم وابدأ','هتلاقي دروس قصيرة واختبار بعدها. افتح القرآن عشان تقرأ أو تفهم أو تسمع.'],['كمّل من مكانك','التطبيق بيفتكر تقدّمك','آخر صفحة ونتيجة الدروس بيتحفظوا على جهازك. والزر اللي فوق يغيّر بين الوضع الفاتح والداكن.']][view.t];
  html=`<section class="hero tour"><div class="tour-illustration" aria-hidden="true">✦</div><span class="eyebrow">${t[0]} · ${ar(view.t+1)} من ٢</span><h1>${t[1]}</h1><p>${t[2]}</p></section>${button('tourNext',view.t?'ابدأ التعلّم':'التالي')}<div class="center">${button('skip','تخطّي الجولة','text')}</div>`;
 }else if(id==='home'){
  const P=prState(); pr=P; const vd=verseOfDay(); const hd=hadithOfDay(); hdToday=hd;
  html=Score.playerCardHTML()+pathCardHTML()+toolsHTML()+homeExtras(P,vd,hd);
  }else if(id==='friends'||id==='chat'||id==='challenge'){
  html=(window.Social?Social.html(view):'<section class="panel"><h2>الأصدقاء</h2><p class="source">مش متاح في النسخة دي.</p></section>');
  }else if(id==='roadmap'){
  html=intro('مسار التعلّم','أربع مراحل بالترتيب','امشي على الترتيب أو ادخل أي مرحلة تحبها. التقدّم محسوب من الدروس اللي خلّصتها. كل درس +'+ar(Score.P.lesson)+' نقطة، والمرحلة كاملة +'+ar(Score.P.stage)+' نقطة.')+roadmapHTML();
  }else if(id==='settings'){html=settingsHTML();}
  else if(id==='qibla'){html=qiblaHTML();}
  else if(id==='score'){let _sp=null;try{_sp=prState();}catch(e){}html=Score.screenHTML(view.spOpen,_sp?_sp.times:null);}
  else if(id==='ask'){html=askHTML();}
  else if(id==='fatwa'){html=fatwaHTML();}
  else if(id==='adhkarScreen'){html=adhHTML();}
  else if(id==='hifz'){html=hzHTML();}
  else if(id==='hifzLog'){html=hzLogHTML();}
  else if(id==='hifzAdd'){html=hzAddHTML();}
  else if(id==='mut'){mutInit();html=mutHomeHTML();}
 else if(id==='mutSurahs'){mutInit();html=mutSurahsHTML();}
 else if(id==='mutSurah'){mutInit();html=mutSurahHTML(view.n,view.t);}
 else if(id==='mutCompare'){mutInit();html=mutCompareHTML(view.a,view.b);}
 else if(id==='mutVerse'){mutInit();html=mutVerseHTML(view.k);}
 else if(id==='mutSearch'){mutInit();html=mutSearchHTML(view.mode);}
 else if(id==='mutQuiz'){mutInit();html=mutQuizHTML();}
 else if(id==='mutRun'){mutInit();html=mutRunHTML();}
 else if(id==='mutResult'){mutInit();html=mutResultHTML();}
 else if(id==='mutReview'){mutInit();html=mutReviewHTML();}
 else if(id==='mutProgress'){mutInit();html=mutProgressHTML();}
 else if(id==='mutSettings'){mutInit();html=mutSettingsHTML();}
 else if(id==='mutPrint'){mutInit();html=mutPrintHTML(view.n);}else if(id==='prayerAlert'){
   html=alertHTML();
  }else if(id==='reminders'){
   html=remindersHTML();
  }else if(id==='prayer'||id==='prayerSet'){
  const P=prState(); pr=P;
  if(!pbridge||!P){html=intro('مواقيت الصلاة','مش متاحة هنا','مواقيت الصلاة والأذان بيشتغلوا جوه تطبيق أندرويد.');}
  else if(id==='prayer'){
   html=intro('مواقيت الصلاة',escape(P.city),'محسوبة على جهازك من غير إنترنت · '+escape(P.methodName))
   +`<section class="hero prayer-hero"><span class="eyebrow">الصلاة القادمة</span><h1>${P.next?escape(P.next.n):'—'}</h1><p>${P.next?prayerClock(P.next.ms)+' · ':''}<span id="prayerCountdown"></span></p></section>`
   +Score.prayerPanelHTML(P.times,view.spOpen)+`<div class="panel"><h2>مواقيت النهاردة</h2>${P.times.map(t=>`<div class="prayer-row"><span>${escape(t.n)}</span><strong class="prayer-time">${prayerClock(t.ms)}</strong><button type="button" class="bell ${t.on?'on':'off'}" data-bell="${t.k}" aria-pressed="${t.on}">${t.on?'مفعّل':'مقفول'}</button></div>`).join('')}</div>`
   +((typeof pbridge!=='undefined'&&pbridge&&pbridge.adhanPlaying&&pbridge.adhanPlaying())?`<div class="notice adhan-live"><strong>الأذان شغال دلوقتي</strong><button type="button" class="bell" id="prayerStop2">إيقاف الأذان</button></div>`:'')+`<div class="action-row">${button('prayerTest','تجربة الأذان','secondary')}${button('prayerStop','إيقاف','secondary')}</div>`
   +button('prayerSettings','الإعدادات: المدينة وطريقة الحساب والصوت')
   +button('prayerQibla','القبلة: اتجاه الكعبة','secondary')
   +(!P.notif?'<div class="notice push">الإشعارات مقفولة للتطبيق، فمش هتلاقي تنبيه بالصلاة. <button type="button" class="text" id="prayerNotif">افتح إعدادات الإشعارات</button></div>':'')
   +(!P.exact?'<div class="notice">التنبيهات الدقيقة مش مسموحة، فالأذان ممكن يتأخر دقايق. <button type="button" class="text" id="prayerExact">اسمح بالتنبيهات الدقيقة</button></div>':'')
   +`<p class="source">صوت الأذان: ${escape(P.fileLabel)}. المواقيت محسوبة فلكيًا على إحداثيات ${escape(P.city)}؛ راجع تقويم مسجدك أو الهيئة لو هتعتمد عليها في الصيام.</p>`;
  }else{
   const cities=(()=>{try{return JSON.parse(pbridge.cities());}catch(e){return[];}})();
   const methods=(()=>{try{return JSON.parse(pbridge.methods());}catch(e){return[];}})();
   const ci=cities.indexOf(P.city);
   html=intro('مواقيت الصلاة','الإعدادات','المدينة، طريقة الحساب، وصوت الأذان.')
   +`<div class="panel selector"><div><label for="pCity">المدينة</label><select id="pCity"><option value="-2" ${ci<0?'selected':''}>موقعي الحالي (GPS)</option>${cities.map((n,i)=>`<option value="${i}" ${i===ci?'selected':''}>${escape(n)}</option>`).join('')}</select></div><div><label for="pMethod">طريقة الحساب</label><select id="pMethod">${methods.map(m=>`<option value="${m[0]}" ${m[0]===P.method?'selected':''}>${escape(m[1])}</option>`).join('')}</select></div><div><label for="pMadhab">وقت العصر</label><select id="pMadhab"><option value="0" ${!P.hanafi?'selected':''}>الشافعي (مبكر)</option><option value="1" ${P.hanafi?'selected':''}>الحنفي (متأخر)</option></select></div></div>`
   +`<div class="panel"><h2>وقت الصلاة</h2><div class="choices">${[['adhan','أذان كامل'],['notify','تنبيه بصوت'],['silent','تنبيه صامت'],['off','بدون تنبيه']].map(m=>`<button type="button" class="choice" data-mode="${m[0]}" aria-pressed="${P.mode===m[0]}">${m[1]}</button>`).join('')}</div><div class="action-row">${button('prayerTest2','تجربة الأذان','secondary')}</div></div>`
   +`<div class="panel"><h2>ملف الأذان</h2><p class="lesson-copy">الحالي: ${escape(P.fileLabel)}</p><p class="source">الملف الافتراضي بصوت الشيخ ناصر القطامي. تقدر تحط ملف mp3 من جهازك، وبعدها تختار «ملف من الجهاز».</p><div class="action-row">${button('prayerPick','اختيار ملف من الجهاز','secondary')}</div></div>`
   +`<div class="panel"><h2>تعديل بالدقايق</h2>${P.times.map(t=>`<div class="prayer-row"><span>${escape(t.n)}</span><span class="pill">${t.adj>0?'+':''}${ar2(t.adj)}</span><span class="adj"><button type="button" data-adj="${t.k}:-1" aria-label="أنقص دقيقة">−</button><button type="button" data-adj="${t.k}:1" aria-label="زود دقيقة">+</button></span></div>`).join('')}<p class="source">لو حابب تطابق تقويم مسجد معين.</p></div>`
   +`<div class="panel"><h2>الأذونات</h2><div class="prayer-row"><span>الإشعارات</span><span class="pill">${P.notif?'مسموحة':'مقفولة'}</span>${P.notif?'':'<span class="adj"><button type="button" class="bell" id="prayerAskNotif">اسمح</button></span>'}</div><div class="prayer-row"><span>التنبيهات الدقيقة</span><span class="pill">${P.exact?'مسموحة':'مقفولة'}</span><span class="adj"><button type="button" class="bell" id="prayerExact">فتح</button></span></div><div class="prayer-row"><span>حالة الموقع</span><span class="pill">${ci<0?'GPS':'مدينة'}</span><span class="adj"><button type="button" class="bell" id="prayerApp">فتح</button></span></div></div>`
   +`<p class="source">الأذان بيشتغل على صوت المنبّه، فيسمع حتى لو الموبايل صامت. لو عايزه صامت اختار «تنبيه صامت».</p>`;
  }
}else if(id==='hadith'){
  html=intro('القسم ٥','الأحاديث','تعلّم حديثًا بشرحه، أو تصفّح مجموعة رياض الصالحين.')+`<div class="stack">${card('nawawi','١','الأربعون النووية','٤٢ حديثًا بشرح مبسّط واختبارات')}${card('riyad','٢','رياض الصالحين','اقرأ الأحاديث حسب الكتاب والباب أو ابحث بكلمة')}</div>`;
 }else if(id==='riyad'||id==='riyadb'||id==='riyadc'||id==='riyadh'||id==='riyads'){
  const ms=window.riyadMeta,b=view.b,c=view.c, book=ms[b-1], chap=book&&book[2][c-1];
  if(id==='riyad')html=intro('الأحاديث','رياض الصالحين','اختار كتاب، أو ابحث في نصوص الأحاديث.')+`<div class="notice">المجموعة كاملة للقراءة. الشرح بيتضاف تدريجيًا، ومتاح حاليًا لـ${ar(window.riyadSharhCount)} حديث. الشرح مسوّدة للمراجعة.</div><div class="readmark">${button('riyadSearch','البحث بكلمة أو برقم الحديث')}</div><div class="stack">${ms.map(row=>card('riyadb:'+row[0],ar(row[0]),escape(row[1]),ar(row[2].length)+' باب')).join('')}</div>`;
  if(id==='riyadb'){
   const page=view.page||0, slice=book[2].slice(page*16,(page+1)*16);
   html=intro('رياض الصالحين',escape(book[1]),'اختار بابًا لقراءة أحاديثه.')+`<div class="stack">${slice.map((row,i)=>card('riyadc:'+(i+1+page*16),ar(i+1+page*16),escape(row[0]),ar(row[1])+' حديث')).join('')}</div>${paging('r',page,book[2].length,16,'الأبواب')}`;
  }
  if(id==='riyadc')html=intro('رياض الصالحين · '+escape(book[1]),escape(chap[0]),'الأحاديث من '+ar(chap[2])+' إلى '+ar(chap[3]))+`<div id="riyadRows" class="stack"><p class="muted">جاري فتح الباب…</p></div>`;
  if(id==='riyadh')html=intro('رياض الصالحين',`حديث ${ar(view.n)}`,escape(book[1])+' · '+escape(chap[0]))+`<div id="riyadRows" class="stack"><p class="muted">جاري فتح الحديث…</p></div>`;
  if(id==='riyads') html=intro('رياض الصالحين','ابحث في الأحاديث','اكتب كلمة من الحديث أو رقمه.')+`<form id="searchForm" class="panel selector"><div><label for="searchTerm">كلمة أو رقم</label><input id="searchTerm" autocomplete="off" maxlength="100" type="search" placeholder="مثال: النية أو ١١٦" value="${escape(view.q||'')}"></div><button class="primary" type="submit">بحث</button><p id="searchStatus" class="muted" role="status"></p></form><div id="riyadRows" class="stack"></div>`;
 }else if(id==='quran'){
  html=intro('القسم ٤',routes.quran[0],routes.quran[1])+`<div class="stack">${card('tafsir','ت','تفسير','اقرأ التفسير الميسر أو تفسير السعدي')}${card('meanings','م','معاني','اعرف معاني الكلمات المختارة في الآيات')}${card('tajwid','ج','شرح التجويد','اتعلّم أساسيات التلاوة بالترتيب')}${card('read','ق','قراءة','افتح المصحف من آخر صفحة وصلت لها')}${card('audio','♫','استماع','اختار شيخ وسورة واحفظها على الجهاز')+card('mut','≈','المتشابهات','الآيات المتشابهة لفظًا، مقارنتها والفروق بينها')}</div>`;
 }else if(id==='section'||id==='unit'){
  s=secs[k];const all=lessons(k),done=all.filter(quizDone).length; const u=id==='unit'?s.units[view.u]:null;
  html=intro(k==='tajwid'?'القرآن':u?s.name:'مسار تعليمي',u?escape(u.title):s.name,u?`وحدة ${ar(view.u+1)} من ${ar(s.units.length)}. اختار درس عشان تبدأ.`:s.desc)+
   (!u?`<div class="notice">مسوّدة للمراجعة العلمية قبل النشر.${k==='tajwid'?' تعلّم النطق وراجعه بالمشافهة مع معلّم.':''}</div>`:'')+
   `<div class="panel"><p class="stepcount">أنهيت ${ar(u?u.lessons.filter(quizDone).length:done)} من ${ar(u?u.lessons.length:all.length)} دروس</p><progress class="range" aria-label="تقدّمك" max="${u?u.lessons.length:all.length}" value="${u?u.lessons.filter(quizDone).length:done}"></progress></div>`+
   (!u&&done<all.length?`<div class="readmark">${button('resumeCourse',done?'كمّل التعلّم':'ابدأ أول درس')}</div>`:'')+
   `<div class="stack">${u?u.lessons.map((l,i)=>card('lesson:'+i,quizDone(l)?'✓':ar(i+1),escape(l.title),`${l.hasKhalaf?'مسألة خلافية · ':''}${l.needsGrading?'يحتاج تثبيت للدرجة · ':''}${quizDone(l)?'مكتمل':l.questions.length?ar(l.questions.length)+' أسئلة بعد الدرس':'بدون اختبار'}`)).join(''):s.units.map((un,i)=>card('unit:'+i,ar(i+1),escape(un.title),ar(un.lessons.length)+' دروس')).join('')}</div>`;
 }else if(['lesson','quiz','passed'].includes(id)){
  s=secs[k];const u=s.units[view.u]; x=current();
  if(id==='lesson')html=intro(escape(u.title)+' · '+ar(view.i+1)+' من '+ar(u.lessons.length),escape(x.title),'اقرأ الدرس، وبعدها جرّب الاختبار.')+(x.notice?`<div class="notice">${escape(x.notice)} المحتوى مسوّدة للمراجعة.</div>`:'')+(x.needsGrading?'<div class="notice">يحتاج تثبيت للدرجة. راجع التخريج قبل نسبة درجة الحديث إليه.</div>':'')+renderBlocks(k==='adhkar'?[...x.blocks.filter(b=>b.label==='النصّ'),...x.blocks.filter(b=>b.label!=='النصّ')]:x.blocks)+docs(x)+(x.questions.length?button('quiz','ابدأ الاختبار'):'<div class="notice">اختبار الدرس غير متاح.</div>')+`<div class="action-row">${button('readingMode','وضع القراءة','secondary')}</div>`;
  if(id==='quiz'){
   const q=x.questions[view.q],locked=view.correct===true, isOrder=q.kind==='order',isReview=q.kind==='review'||q.kind==='practice', isMatch=q.kind==='match', practice=q.kind==='practice'; const selected=view.order||[];
   const instructions=practice?'ده تدريب على التلاوة، مش امتحان بيصححه التطبيق.':isReview?'فكّر في إجابتك، وبعدها اعرض الإجابة للمقارنة.':isMatch?'وصّل العبارة بالمعنى أو المثال المناسب ليها.':isOrder?'اضغط على العناصر بالترتيب. تقدر تمسح اختيارك وتبدأ من جديد.':'اختار إجابة واحدة، وبعدها أكّد اختيارك.';
   const choices=isReview?'':`<div class="choices" role="group" aria-label="${isOrder?'عناصر الترتيب':'الإجابات'}">${q.options.map((o,i)=>`<button type="button" class="choice" data-answer="${i}" aria-pressed="${isOrder?selected.includes(i):i===view.answer}" ${locked?'disabled':''}>${isOrder&&selected.includes(i)?`<span class="pill">${ar(selected.indexOf(i)+1)}</span> `:''}${escape(o)}</button>`).join('')}</div>`;
   const feedback=locked?(isReview?`<p>${practice?'':'الإجابة: '}${escape(q.model)}</p>`:'<p>إجابة صحيحة.</p>')+(q.explanation?`<p>${practice?'طريقة التدريب: ':'ليه؟ '}${escape(q.explanation)}</p>`:''):view.wrong?'<p>الإجابة مش صحيحة. جرّب مرة تانية.</p>':'';
   html=intro('السؤال '+ar(view.q+1)+' من '+ar(x.questions.length),escape(x.title),instructions)+`<section class="panel"><h2>${escape(q.prompt)}</h2>${choices}${isOrder&&selected.length&&!locked?button('clearOrder','امسح الترتيب','text'):''}<div class="${locked?'right':'wrong'}" id="feedback" role="status">${feedback}</div></section>`+
    (locked?button('advance',view.q+1<x.questions.length?'السؤال التالي':'إنهاء الاختبار'):button('check',practice?'اعرض طريقة التدريب':isReview?'اعرض الإجابة':isMatch?'تأكيد المطابقة':isOrder?'تأكيد الترتيب':'تأكيد الإجابة','primary',!isReview&&(isOrder?selected.length<q.options.length:view.answer<0)?'disabled':''));
  }
  if(id==='passed')html=intro('الدرس مكتمل','خلصت الاختبار','تقدّمك اتحفظ على جهازك.')+`<div class="panel tint"><h2>${escape(x.title)} ✓</h2><p>أكملت ${ar(x.questions.length)} أسئلة.</p><p class="earned">+${ar(Score.P.lesson)} نقطة للمستوى</p></div>`+button('nextLesson',view.i+1<u.lessons.length?'الدرس التالي':'رجوع للوحدة');
 }else if(id==='read'){
  html=mshPageHTML(readPage);
 }else if(id==='jump'){
  html=intro('قراءة المصحف','انتقل لمكان في المصحف','اختار طريقة واحدة للوصول للصفحة.')+`<div class="panel selector">${select('jumpSurah','السورة',[[0,'اختار سورة']].concat(chaptersOptions),0)}${select('jumpJuz','الجزء',[[0,'اختار جزء']].concat(juz.slice(1).map((_,i)=>[i+1,'الجزء '+ar(i+1)])),0)}<div class="field"><label for="jumpNum">رقم الصفحة من ١ إلى ٦٠٤</label><input id="jumpNum" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="مثال: ١٢"></div><p id="jumpErr" class="wrong" role="status"></p>${button('jumpGo','اذهب للصفحة')}</div>`;
 }else if(id==='tafsir'||id==='meanings'){
  const isT=id==='tafsir';html=intro('القرآن',isT?'تفسير القرآن':'معاني الكلمات',isT?'اختار السورة والآية، وحدد التفسير اللي تحب تقراه.':'اختار السورة والآية عشان تعرف معاني الكلمات المختارة فيها.')+`<div class="panel selector">${isT?select('edition','كتاب التفسير',[['muyassar','التفسير الميسر'],['saadi','تفسير السعدي']],taf.mode):''}${select('qSurah','السورة',chaptersOptions,taf.s)}${select('qAyah','الآية',surahs[taf.s].map((v,i)=>[i+1,ar(i+1)]),taf.a)}</div><div class="panel"><p class="ayah">${escape(verseText(subject(taf.s,taf.a)))} <span class="verse-num">﴿${ar(taf.a)}﴾</span></p></div><section id="lookup" class="panel" aria-live="polite"><p class="muted">جاري فتح المحتوى…</p></section>`;
 }else if(id==='audio'){
  html=intro('القرآن','استماع','اختار الشيخ والسورة. تحتاج إنترنت للبث أو التحميل أول مرة.')+`<div class="panel selector">${select('reciter','القارئ',reciters.map((r,i)=>[i,r[0]]),audio.r)}${select('audioS','السورة',chaptersOptions,audio.s)}<p class="source">حفص عن عاصم · مرتّل · المصدر: المكتبة الصوتية للقرآن الكريم (MP3 Quran)</p></div><div class="panel"><div id="audioButtons" class="action-row">${button('play','تشغيل التلاوة')}${button('download','تحميل للاستخدام دون إنترنت','secondary')}</div><p id="audioInfo" class="muted audio-readout" role="status"></p><div id="timeline" hidden><input id="seek" type="range" class="range" min="0" max="1000" value="0" aria-label="الموضع في التلاوة"><p id="clock" class="stepcount"></p></div></div>`;
 }else if(id==='sources'){
  html=intro('عن التطبيق','المصادر','الأسماء والمراجع اللي اعتمدنا عليها في النسخة دي.')+`<div class="stack"><div class="panel"><h2>نص المصحف</h2><p>رسم عثماني، بتقسيم صفحات المصحف المدني. النص وبيانات الصفحات والأجزاء من <a href="https://tanzil.net/download/">مشروع تنزيل</a>. © 2007–2026 Tanzil Project · CC BY 3.0. النص كما في المصدر.</p></div><div class="panel"><h2>التفسير والمعاني</h2><p>التفسير الميسر (مجمع الملك فهد)، وتفسير السعدي (تيسير الكريم الرحمن)، ومعاني كلمات مختارة من «السراج في بيان غريب القرآن» لمحمد الخضيري، من ملفات <a href="https://quranpedia.net/dumps">الموسوعة القرآنية</a>.</p></div><div class="panel"><h2>التلاوات</h2><p>من <a href="https://www.mp3quran.net/ar/api">المكتبة الصوتية للقرآن الكريم</a>. التسجيلات المنزّلة بتتخزّن في التطبيق فقط.</p></div><div class="panel"><h2>الأذان</h2><p>تسجيل الأذان بصوت الشيخ ناصر القطامي، منشور على <a href="https://audio.islamweb.net/audio/index.php?audioid=317311&amp;page=audioinfo">إسلام ويب</a>، ومضغوط إلى mono 48kbps. للاستخدام الشخصي على جهازك.</p></div><div class="panel"><h2>الدروس</h2><p>محتوى الدروس والاختبارات مسوّدة للمراجعة، وليست معتمدة للنشر بعد. المصادر مكتوبة في نهاية الدروس. نصوص الأحاديث من <a href="https://sunnah.com/riyadussalihin">Sunnah.com</a>. التطبيق للتعلّم، وليس للفتوى في الحالات الشخصية.</p></div></div>`;
 }
 if(id==='tazkiya'){
  html=intro('تزكية','تزكية','سلاسل تزكية القلب والعمل، بالترتيب. الفيديو محتاج نت.')
  +card('seerahvid','س','السيرة النبوية — فيديو','سلسلة أحمد عامر · '+ar(SEERAH.length)+' حلقة')
  +`<div class="nav-card soon"><span class="symbol" aria-hidden="true">＋</span><span class="card-text"><strong>أقسام تانية</strong><small>هتتضاف قريبًا</small></span></div>`;
 }else if(id==='seerahvid'){
  const st=seerahStats(), pct=st.total?Math.round(st.doneLessons/st.total*100):0;
  html=intro('تزكية · السيرة النبوية','السيرة النبوية — سلسلة أحمد عامر',escape(ar(SEERAH.length))+' حلقة · أحمد عامر · التشغيل جوه التطبيق ومحتاج إنترنت')
  +`<div class="prog"><div class="prog-top"><span>خلصت ${ar(st.doneLessons)} من ${ar(st.total)} درس</span><span>${ar(pct)}٪</span></div><div class="bar"><i id="progBar"></i></div></div>`
  +`<div class="ep-list">`+SEERAH.map((e,i)=>`<button type="button" class="ep${st.done.indexOf(e.v)>=0?' done':''}" data-open="seerah:${i}"><span class="ep-n">${ar(i+1)}</span><span class="ep-body"><strong>${escape(e.t)}</strong><small>${escape(e.n)}</small></span>${i===st.next?'<span class="ep-next">التالي</span>':''}${st.done.indexOf(e.v)>=0?'<span class="ep-ok" aria-label="خلصت">✓</span>':''}<span class="ep-d">${escape(ar(e.d))}</span></button>`).join('')+`</div>`
  +`<p class="video-note">الحلقات من قناة أحمد عامر الرسمية على يوتيوب، والتشغيل محتاج إنترنت.</p>`;
  seerahPct=pct;
 }else if(id==='watch'){
  const ep=SEERAH[view.i]||SEERAH[0];
  html=intro('السيرة النبوية',escape(ep.n)+' · '+escape(ep.t),'أحمد عامر · '+escape(ar(ep.d)))
  +`<div class="video-box"><iframe src="https://www.youtube.com/embed/${ep.v}?rel=0" title="${escape(ep.n)}" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`
  +`<p class="video-note">الإعلانات والمقترحات اللي في آخر الفيديو جاية من مشغّل يوتيوب. لو الفيديو مشتغلش، اتأكد من النت.</p>`
  +button('epDone',seerahDone().indexOf(ep.v)>=0?'✓ خلصتها — اضغط للتراجع':'خلصت الحلقة',seerahDone().indexOf(ep.v)>=0?'secondary':'primary');
 }
try{const tk=(id==='home'||id==='tour')?'home':((id==='quran'||id==='read'||id==='tafsir'||id==='meanings'||id==='audio'||id==='hifz'||id==='hifzLog')?'quran':((id==='prayer'||id==='prayerSet'||id==='prayerAlert'||id==='reminders')?'prayer':((id==='adhkarScreen')?'adhkar':'')));var tbs=document.querySelectorAll('.tabbar button');for(var ti=0;ti<tbs.length;ti++){tbs[ti].setAttribute('aria-current',tbs[ti].getAttribute('data-tab')===tk?'page':'false');}}catch(e){}
 app.innerHTML=html;insertStrip(id); if(id==='seerahvid'){const b=document.getElementById('progBar');if(b)b.style.width=seerahPct+'%';}
 if(id==='prayerAlert'){
  action('alToggle',()=>{try{pbridge.setAlert(!alState().on);}catch(e){}render(false);});
  action('alTest',()=>{try{pbridge.testAlert();}catch(e){}});
  action('alOverlay',()=>{try{pbridge.openOverlaySettings();}catch(e){}});
  action('alExact',()=>{try{pbridge.openSettings('exact');}catch(e){}});
  action('alBattery',()=>{try{pbridge.openBatterySettings();}catch(e){}});
  [5,10,15].forEach(m=>action('alSn'+m,()=>{try{pbridge.setSnooze(m);}catch(e){}render(false);}));
  const selM=document.getElementById('alMethod'); if(selM)selM.onchange=()=>{try{pbridge.set('method',selM.value);}catch(e){}render(false);};
 }
 if(id==='reminders'){
   html=remindersHTML();
  }else if(id==='prayer'||id==='prayerSet'){
  const P=prState(); pr=P;
  if(!pbridge||!P){html=intro('مواقيت الصلاة','مش متاحة هنا','مواقيت الصلاة والأذان بيشتغلوا جوه تطبيق أندرويد.');}
  else if(id==='prayer'){
   html=intro('مواقيت الصلاة',escape(P.city),'محسوبة على جهازك من غير إنترنت · '+escape(P.methodName))
   +`<section class="hero prayer-hero"><span class="eyebrow">الصلاة القادمة</span><h1>${P.next?escape(P.next.n):'—'}</h1><p>${P.next?prayerClock(P.next.ms)+' · ':''}<span id="prayerCountdown"></span></p></section>`
   +Score.prayerPanelHTML(P.times,view.spOpen)+`<div class="panel"><h2>مواقيت النهاردة</h2>${P.times.map(t=>`<div class="prayer-row"><span>${escape(t.n)}</span><strong class="prayer-time">${prayerClock(t.ms)}</strong><button type="button" class="bell ${t.on?'on':'off'}" data-bell="${t.k}" aria-pressed="${t.on}">${t.on?'مفعّل':'مقفول'}</button></div>`).join('')}</div>`
   +((typeof pbridge!=='undefined'&&pbridge&&pbridge.adhanPlaying&&pbridge.adhanPlaying())?`<div class="notice adhan-live"><strong>الأذان شغال دلوقتي</strong><button type="button" class="bell" id="prayerStop2">إيقاف الأذان</button></div>`:'')+`<div class="action-row">${button('prayerTest','تجربة الأذان','secondary')}${button('prayerStop','إيقاف','secondary')}</div>`
   +button('prayerSettings','الإعدادات: المدينة وطريقة الحساب والصوت')
   +button('prayerQibla','القبلة: اتجاه الكعبة','secondary')
   +(!P.notif?'<div class="notice push">الإشعارات مقفولة للتطبيق، فمش هتلاقي تنبيه بالصلاة. <button type="button" class="text" id="prayerNotif">افتح إعدادات الإشعارات</button></div>':'')
   +(!P.exact?'<div class="notice">التنبيهات الدقيقة مش مسموحة، فالأذان ممكن يتأخر دقايق. <button type="button" class="text" id="prayerExact">اسمح بالتنبيهات الدقيقة</button></div>':'')
   +`<p class="source">صوت الأذان: ${escape(P.fileLabel)}. المواقيت محسوبة فلكيًا على إحداثيات ${escape(P.city)}؛ راجع تقويم مسجدك أو الهيئة لو هتعتمد عليها في الصيام.</p>`;
  }else{
   const cities=(()=>{try{return JSON.parse(pbridge.cities());}catch(e){return[];}})();
   const methods=(()=>{try{return JSON.parse(pbridge.methods());}catch(e){return[];}})();
   const ci=cities.indexOf(P.city);
   html=intro('مواقيت الصلاة','الإعدادات','المدينة، طريقة الحساب، وصوت الأذان.')
   +`<div class="panel selector"><div><label for="pCity">المدينة</label><select id="pCity"><option value="-2" ${ci<0?'selected':''}>موقعي الحالي (GPS)</option>${cities.map((n,i)=>`<option value="${i}" ${i===ci?'selected':''}>${escape(n)}</option>`).join('')}</select></div><div><label for="pMethod">طريقة الحساب</label><select id="pMethod">${methods.map(m=>`<option value="${m[0]}" ${m[0]===P.method?'selected':''}>${escape(m[1])}</option>`).join('')}</select></div><div><label for="pMadhab">وقت العصر</label><select id="pMadhab"><option value="0" ${!P.hanafi?'selected':''}>الشافعي (مبكر)</option><option value="1" ${P.hanafi?'selected':''}>الحنفي (متأخر)</option></select></div></div>`
   +`<div class="panel"><h2>وقت الصلاة</h2><div class="choices">${[['adhan','أذان كامل'],['notify','تنبيه بصوت'],['silent','تنبيه صامت'],['off','بدون تنبيه']].map(m=>`<button type="button" class="choice" data-mode="${m[0]}" aria-pressed="${P.mode===m[0]}">${m[1]}</button>`).join('')}</div><div class="action-row">${button('prayerTest2','تجربة الأذان','secondary')}</div></div>`
   +`<div class="panel"><h2>ملف الأذان</h2><p class="lesson-copy">الحالي: ${escape(P.fileLabel)}</p><p class="source">الملف الافتراضي بصوت الشيخ ناصر القطامي. تقدر تحط ملف mp3 من جهازك، وبعدها تختار «ملف من الجهاز».</p><div class="action-row">${button('prayerPick','اختيار ملف من الجهاز','secondary')}</div></div>`
   +`<div class="panel"><h2>تعديل بالدقايق</h2>${P.times.map(t=>`<div class="prayer-row"><span>${escape(t.n)}</span><span class="pill">${t.adj>0?'+':''}${ar2(t.adj)}</span><span class="adj"><button type="button" data-adj="${t.k}:-1" aria-label="أنقص دقيقة">−</button><button type="button" data-adj="${t.k}:1" aria-label="زود دقيقة">+</button></span></div>`).join('')}<p class="source">لو حابب تطابق تقويم مسجد معين.</p></div>`
   +`<div class="panel"><h2>الأذونات</h2><div class="prayer-row"><span>الإشعارات</span><span class="pill">${P.notif?'مسموحة':'مقفولة'}</span>${P.notif?'':'<span class="adj"><button type="button" class="bell" id="prayerAskNotif">اسمح</button></span>'}</div><div class="prayer-row"><span>التنبيهات الدقيقة</span><span class="pill">${P.exact?'مسموحة':'مقفولة'}</span><span class="adj"><button type="button" class="bell" id="prayerExact">فتح</button></span></div><div class="prayer-row"><span>حالة الموقع</span><span class="pill">${ci<0?'GPS':'مدينة'}</span><span class="adj"><button type="button" class="bell" id="prayerApp">فتح</button></span></div></div>`
   +`<p class="source">الأذان بيشتغل على صوت المنبّه، فيسمع حتى لو الموبايل صامت. لو عايزه صامت اختار «تنبيه صامت».</p>`;
  }
}else if(id==='hadith'){
  html=intro('القسم ٥','الأحاديث','تعلّم حديثًا بشرحه، أو تصفّح مجموعة رياض الصالحين.')+`<div class="stack">${card('nawawi','١','الأربعون النووية','٤٢ حديثًا بشرح مبسّط واختبارات')}${card('riyad','٢','رياض الصالحين','اقرأ الأحاديث حسب الكتاب والباب أو ابحث بكلمة')}</div>`;
 }else if(id==='riyad'||id==='riyadb'||id==='riyadc'||id==='riyadh'||id==='riyads'){
  const ms=window.riyadMeta,b=view.b,c=view.c, book=ms[b-1], chap=book&&book[2][c-1];
  if(id==='riyad')html=intro('الأحاديث','رياض الصالحين','اختار كتاب، أو ابحث في نصوص الأحاديث.')+`<div class="notice">المجموعة كاملة للقراءة. الشرح بيتضاف تدريجيًا، ومتاح حاليًا لـ${ar(window.riyadSharhCount)} حديث. الشرح مسوّدة للمراجعة.</div><div class="readmark">${button('riyadSearch','البحث بكلمة أو برقم الحديث')}</div><div class="stack">${ms.map(row=>card('riyadb:'+row[0],ar(row[0]),escape(row[1]),ar(row[2].length)+' باب')).join('')}</div>`;
  if(id==='riyadb'){
   const page=view.page||0, slice=book[2].slice(page*16,(page+1)*16);
   html=intro('رياض الصالحين',escape(book[1]),'اختار بابًا لقراءة أحاديثه.')+`<div class="stack">${slice.map((row,i)=>card('riyadc:'+(i+1+page*16),ar(i+1+page*16),escape(row[0]),ar(row[1])+' حديث')).join('')}</div>${paging('r',page,book[2].length,16,'الأبواب')}`;
  }
  if(id==='riyadc')html=intro('رياض الصالحين · '+escape(book[1]),escape(chap[0]),'الأحاديث من '+ar(chap[2])+' إلى '+ar(chap[3]))+`<div id="riyadRows" class="stack"><p class="muted">جاري فتح الباب…</p></div>`;
  if(id==='riyadh')html=intro('رياض الصالحين',`حديث ${ar(view.n)}`,escape(book[1])+' · '+escape(chap[0]))+`<div id="riyadRows" class="stack"><p class="muted">جاري فتح الحديث…</p></div>`;
  if(id==='riyads') html=intro('رياض الصالحين','ابحث في الأحاديث','اكتب كلمة من الحديث أو رقمه.')+`<form id="searchForm" class="panel selector"><div><label for="searchTerm">كلمة أو رقم</label><input id="searchTerm" autocomplete="off" maxlength="100" type="search" placeholder="مثال: النية أو ١١٦" value="${escape(view.q||'')}"></div><button class="primary" type="submit">بحث</button><p id="searchStatus" class="muted" role="status"></p></form><div id="riyadRows" class="stack"></div>`;
 }else if(id==='quran'){
  html=intro('القسم ٤',routes.quran[0],routes.quran[1])+`<div class="stack">${card('tafsir','ت','تفسير','اقرأ التفسير الميسر أو تفسير السعدي')}${card('meanings','م','معاني','اعرف معاني الكلمات المختارة في الآيات')}${card('tajwid','ج','شرح التجويد','اتعلّم أساسيات التلاوة بالترتيب')}${card('read','ق','قراءة','افتح المصحف من آخر صفحة وصلت لها')}${card('audio','♫','استماع','اختار شيخ وسورة واحفظها على الجهاز')+card('mut','≈','المتشابهات','الآيات المتشابهة لفظًا، مقارنتها والفروق بينها')}</div>`;
 }else if(id==='section'||id==='unit'){
  s=secs[k];const all=lessons(k),done=all.filter(quizDone).length; const u=id==='unit'?s.units[view.u]:null;
  html=intro(k==='tajwid'?'القرآن':u?s.name:'مسار تعليمي',u?escape(u.title):s.name,u?`وحدة ${ar(view.u+1)} من ${ar(s.units.length)}. اختار درس عشان تبدأ.`:s.desc)+
   (!u?`<div class="notice">مسوّدة للمراجعة العلمية قبل النشر.${k==='tajwid'?' تعلّم النطق وراجعه بالمشافهة مع معلّم.':''}</div>`:'')+
   `<div class="panel"><p class="stepcount">أنهيت ${ar(u?u.lessons.filter(quizDone).length:done)} من ${ar(u?u.lessons.length:all.length)} دروس</p><progress class="range" aria-label="تقدّمك" max="${u?u.lessons.length:all.length}" value="${u?u.lessons.filter(quizDone).length:done}"></progress></div>`+
   (!u&&done<all.length?`<div class="readmark">${button('resumeCourse',done?'كمّل التعلّم':'ابدأ أول درس')}</div>`:'')+
   `<div class="stack">${u?u.lessons.map((l,i)=>card('lesson:'+i,quizDone(l)?'✓':ar(i+1),escape(l.title),`${l.hasKhalaf?'مسألة خلافية · ':''}${l.needsGrading?'يحتاج تثبيت للدرجة · ':''}${quizDone(l)?'مكتمل':l.questions.length?ar(l.questions.length)+' أسئلة بعد الدرس':'بدون اختبار'}`)).join(''):s.units.map((un,i)=>card('unit:'+i,ar(i+1),escape(un.title),ar(un.lessons.length)+' دروس')).join('')}</div>`;
 }else if(['lesson','quiz','passed'].includes(id)){
  s=secs[k];const u=s.units[view.u]; x=current();
  if(id==='lesson')html=intro(escape(u.title)+' · '+ar(view.i+1)+' من '+ar(u.lessons.length),escape(x.title),'اقرأ الدرس، وبعدها جرّب الاختبار.')+(x.notice?`<div class="notice">${escape(x.notice)} المحتوى مسوّدة للمراجعة.</div>`:'')+(x.needsGrading?'<div class="notice">يحتاج تثبيت للدرجة. راجع التخريج قبل نسبة درجة الحديث إليه.</div>':'')+renderBlocks(k==='adhkar'?[...x.blocks.filter(b=>b.label==='النصّ'),...x.blocks.filter(b=>b.label!=='النصّ')]:x.blocks)+docs(x)+(x.questions.length?button('quiz','ابدأ الاختبار'):'<div class="notice">اختبار الدرس غير متاح.</div>')+`<div class="action-row">${button('readingMode','وضع القراءة','secondary')}</div>`;
  if(id==='quiz'){
   const q=x.questions[view.q],locked=view.correct===true, isOrder=q.kind==='order',isReview=q.kind==='review'||q.kind==='practice', isMatch=q.kind==='match', practice=q.kind==='practice'; const selected=view.order||[];
   const instructions=practice?'ده تدريب على التلاوة، مش امتحان بيصححه التطبيق.':isReview?'فكّر في إجابتك، وبعدها اعرض الإجابة للمقارنة.':isMatch?'وصّل العبارة بالمعنى أو المثال المناسب ليها.':isOrder?'اضغط على العناصر بالترتيب. تقدر تمسح اختيارك وتبدأ من جديد.':'اختار إجابة واحدة، وبعدها أكّد اختيارك.';
   const choices=isReview?'':`<div class="choices" role="group" aria-label="${isOrder?'عناصر الترتيب':'الإجابات'}">${q.options.map((o,i)=>`<button type="button" class="choice" data-answer="${i}" aria-pressed="${isOrder?selected.includes(i):i===view.answer}" ${locked?'disabled':''}>${isOrder&&selected.includes(i)?`<span class="pill">${ar(selected.indexOf(i)+1)}</span> `:''}${escape(o)}</button>`).join('')}</div>`;
   const feedback=locked?(isReview?`<p>${practice?'':'الإجابة: '}${escape(q.model)}</p>`:'<p>إجابة صحيحة.</p>')+(q.explanation?`<p>${practice?'طريقة التدريب: ':'ليه؟ '}${escape(q.explanation)}</p>`:''):view.wrong?'<p>الإجابة مش صحيحة. جرّب مرة تانية.</p>':'';
   html=intro('السؤال '+ar(view.q+1)+' من '+ar(x.questions.length),escape(x.title),instructions)+`<section class="panel"><h2>${escape(q.prompt)}</h2>${choices}${isOrder&&selected.length&&!locked?button('clearOrder','امسح الترتيب','text'):''}<div class="${locked?'right':'wrong'}" id="feedback" role="status">${feedback}</div></section>`+
    (locked?button('advance',view.q+1<x.questions.length?'السؤال التالي':'إنهاء الاختبار'):button('check',practice?'اعرض طريقة التدريب':isReview?'اعرض الإجابة':isMatch?'تأكيد المطابقة':isOrder?'تأكيد الترتيب':'تأكيد الإجابة','primary',!isReview&&(isOrder?selected.length<q.options.length:view.answer<0)?'disabled':''));
  }
  if(id==='passed')html=intro('الدرس مكتمل','خلصت الاختبار','تقدّمك اتحفظ على جهازك.')+`<div class="panel tint"><h2>${escape(x.title)} ✓</h2><p>أكملت ${ar(x.questions.length)} أسئلة.</p><p class="earned">+${ar(Score.P.lesson)} نقطة للمستوى</p></div>`+button('nextLesson',view.i+1<u.lessons.length?'الدرس التالي':'رجوع للوحدة');
 }else if(id==='read'){
  html=mshPageHTML(readPage);
 }else if(id==='jump'){
  html=intro('قراءة المصحف','انتقل لمكان في المصحف','اختار طريقة واحدة للوصول للصفحة.')+`<div class="panel selector">${select('jumpSurah','السورة',[[0,'اختار سورة']].concat(chaptersOptions),0)}${select('jumpJuz','الجزء',[[0,'اختار جزء']].concat(juz.slice(1).map((_,i)=>[i+1,'الجزء '+ar(i+1)])),0)}<div class="field"><label for="jumpNum">رقم الصفحة من ١ إلى ٦٠٤</label><input id="jumpNum" inputmode="numeric" maxlength="3" autocomplete="off" placeholder="مثال: ١٢"></div><p id="jumpErr" class="wrong" role="status"></p>${button('jumpGo','اذهب للصفحة')}</div>`;
 }else if(id==='tafsir'||id==='meanings'){
  const isT=id==='tafsir';html=intro('القرآن',isT?'تفسير القرآن':'معاني الكلمات',isT?'اختار السورة والآية، وحدد التفسير اللي تحب تقراه.':'اختار السورة والآية عشان تعرف معاني الكلمات المختارة فيها.')+`<div class="panel selector">${isT?select('edition','كتاب التفسير',[['muyassar','التفسير الميسر'],['saadi','تفسير السعدي']],taf.mode):''}${select('qSurah','السورة',chaptersOptions,taf.s)}${select('qAyah','الآية',surahs[taf.s].map((v,i)=>[i+1,ar(i+1)]),taf.a)}</div><div class="panel"><p class="ayah">${escape(verseText(subject(taf.s,taf.a)))} <span class="verse-num">﴿${ar(taf.a)}﴾</span></p></div><section id="lookup" class="panel" aria-live="polite"><p class="muted">جاري فتح المحتوى…</p></section>`;
 }else if(id==='audio'){
  html=intro('القرآن','استماع','اختار الشيخ والسورة. تحتاج إنترنت للبث أو التحميل أول مرة.')+`<div class="panel selector">${select('reciter','القارئ',reciters.map((r,i)=>[i,r[0]]),audio.r)}${select('audioS','السورة',chaptersOptions,audio.s)}<p class="source">حفص عن عاصم · مرتّل · المصدر: المكتبة الصوتية للقرآن الكريم (MP3 Quran)</p></div><div class="panel"><div id="audioButtons" class="action-row">${button('play','تشغيل التلاوة')}${button('download','تحميل للاستخدام دون إنترنت','secondary')}</div><p id="audioInfo" class="muted audio-readout" role="status"></p><div id="timeline" hidden><input id="seek" type="range" class="range" min="0" max="1000" value="0" aria-label="الموضع في التلاوة"><p id="clock" class="stepcount"></p></div></div>`;
 }else if(id==='sources'){
  html=intro('عن التطبيق','المصادر','الأسماء والمراجع اللي اعتمدنا عليها في النسخة دي.')+`<div class="stack"><div class="panel"><h2>نص المصحف</h2><p>رسم عثماني، بتقسيم صفحات المصحف المدني. النص وبيانات الصفحات والأجزاء من <a href="https://tanzil.net/download/">مشروع تنزيل</a>. © 2007–2026 Tanzil Project · CC BY 3.0. النص كما في المصدر.</p></div><div class="panel"><h2>التفسير والمعاني</h2><p>التفسير الميسر (مجمع الملك فهد)، وتفسير السعدي (تيسير الكريم الرحمن)، ومعاني كلمات مختارة من «السراج في بيان غريب القرآن» لمحمد الخضيري، من ملفات <a href="https://quranpedia.net/dumps">الموسوعة القرآنية</a>.</p></div><div class="panel"><h2>التلاوات</h2><p>من <a href="https://www.mp3quran.net/ar/api">المكتبة الصوتية للقرآن الكريم</a>. التسجيلات المنزّلة بتتخزّن في التطبيق فقط.</p></div><div class="panel"><h2>الأذان</h2><p>تسجيل الأذان بصوت الشيخ ناصر القطامي، منشور على <a href="https://audio.islamweb.net/audio/index.php?audioid=317311&amp;page=audioinfo">إسلام ويب</a>، ومضغوط إلى mono 48kbps. للاستخدام الشخصي على جهازك.</p></div><div class="panel"><h2>الدروس</h2><p>محتوى الدروس والاختبارات مسوّدة للمراجعة، وليست معتمدة للنشر بعد. المصادر مكتوبة في نهاية الدروس. نصوص الأحاديث من <a href="https://sunnah.com/riyadussalihin">Sunnah.com</a>. التطبيق للتعلّم، وليس للفتوى في الحالات الشخصية.</p></div></div>`;
 }
 if(id==='tazkiya'){
  html=intro('تزكية','تزكية','سلاسل تزكية القلب والعمل، بالترتيب. الفيديو محتاج نت.')
  +card('seerahvid','س','السيرة النبوية — فيديو','سلسلة أحمد عامر · '+ar(SEERAH.length)+' حلقة')
  +`<div class="nav-card soon"><span class="symbol" aria-hidden="true">＋</span><span class="card-text"><strong>أقسام تانية</strong><small>هتتضاف قريبًا</small></span></div>`;
 }else if(id==='seerahvid'){
  const st=seerahStats(), pct=st.total?Math.round(st.doneLessons/st.total*100):0;
  html=intro('تزكية · السيرة النبوية','السيرة النبوية — سلسلة أحمد عامر',escape(ar(SEERAH.length))+' حلقة · أحمد عامر · التشغيل جوه التطبيق ومحتاج إنترنت')
  +`<div class="prog"><div class="prog-top"><span>خلصت ${ar(st.doneLessons)} من ${ar(st.total)} درس</span><span>${ar(pct)}٪</span></div><div class="bar"><i id="progBar"></i></div></div>`
  +`<div class="ep-list">`+SEERAH.map((e,i)=>`<button type="button" class="ep${st.done.indexOf(e.v)>=0?' done':''}" data-open="seerah:${i}"><span class="ep-n">${ar(i+1)}</span><span class="ep-body"><strong>${escape(e.t)}</strong><small>${escape(e.n)}</small></span>${i===st.next?'<span class="ep-next">التالي</span>':''}${st.done.indexOf(e.v)>=0?'<span class="ep-ok" aria-label="خلصت">✓</span>':''}<span class="ep-d">${escape(ar(e.d))}</span></button>`).join('')+`</div>`
  +`<p class="video-note">الحلقات من قناة أحمد عامر الرسمية على يوتيوب، والتشغيل محتاج إنترنت.</p>`;
  seerahPct=pct;
 }else if(id==='watch'){
  const ep=SEERAH[view.i]||SEERAH[0];
  html=intro('السيرة النبوية',escape(ep.n)+' · '+escape(ep.t),'أحمد عامر · '+escape(ar(ep.d)))
  +`<div class="video-box"><iframe src="https://www.youtube.com/embed/${ep.v}?rel=0" title="${escape(ep.n)}" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`
  +`<p class="video-note">الإعلانات والمقترحات اللي في آخر الفيديو جاية من مشغّل يوتيوب. لو الفيديو مشتغلش، اتأكد من النت.</p>`
  +button('epDone',seerahDone().indexOf(ep.v)>=0?'✓ خلصتها — اضغط للتراجع':'خلصت الحلقة',seerahDone().indexOf(ep.v)>=0?'secondary':'primary');
 }
try{const tk=(id==='home'||id==='tour')?'home':((id==='quran'||id==='read'||id==='tafsir'||id==='meanings'||id==='audio'||id==='hifz'||id==='hifzLog')?'quran':((id==='prayer'||id==='prayerSet'||id==='prayerAlert'||id==='reminders')?'prayer':((id==='adhkarScreen')?'adhkar':'')));var tbs=document.querySelectorAll('.tabbar button');for(var ti=0;ti<tbs.length;ti++){tbs[ti].setAttribute('aria-current',tbs[ti].getAttribute('data-tab')===tk?'page':'false');}}catch(e){}
 app.innerHTML=html;insertStrip(id); if(id==='seerahvid'){const b=document.getElementById('progBar');if(b)b.style.width=seerahPct+'%';}
 if(id==='prayerAlert'){
  action('alToggle',()=>{try{pbridge.setAlert(!alState().on);}catch(e){}render(false);});
  action('alTest',()=>{try{pbridge.testAlert();}catch(e){}});
  action('alOverlay',()=>{try{pbridge.openOverlaySettings();}catch(e){}});
  action('alExact',()=>{try{pbridge.openSettings('exact');}catch(e){}});
  action('alBattery',()=>{try{pbridge.openBatterySettings();}catch(e){}});
  [5,10,15].forEach(m=>action('alSn'+m,()=>{try{pbridge.setSnooze(m);}catch(e){}render(false);}));
  const selM=document.getElementById('alMethod'); if(selM)selM.onchange=()=>{try{pbridge.set('method',selM.value);}catch(e){}render(false);};
 }
 if(id==='reminders'){
  Array.prototype.forEach.call(document.querySelectorAll('[data-rem]'),el=>el.onclick=()=>{
   try{NativeReminders.set(el.getAttribute('data-rem'),el.getAttribute('aria-pressed')!=='true');}catch(e){}
   render(false);
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-remauto]'),el=>el.onclick=()=>{
   try{NativeReminders.setAuto(el.getAttribute('data-remauto'),el.getAttribute('aria-pressed')!=='true');}catch(e){}
   render(false);
  });
  (remindersState()||[]).forEach(r=>{
   const t=document.getElementById('rt_'+r.k);
   if(t)t.onchange=()=>{try{NativeReminders.setTime(r.k,t.value);}catch(e){}render(false);};
  });
  action('remExact',()=>{try{pbridge.openSettings('exact');}catch(e){}});
 }

 if(id==='watch')action('epDone',()=>{const ep=SEERAH[view.i]||SEERAH[0];const d=seerahDone();const at=d.indexOf(ep.v);
  if(at<0)d.push(ep.v);else d.splice(at,1);put('seerahDone',d);prev();});
 if(fresh){window.scrollTo(0,0);app.classList.remove('view-in');void app.offsetWidth;app.classList.add('view-in');}
 Array.prototype.forEach.call(app.querySelectorAll('[data-open]'),el=>el.onclick=()=>{
  const q=el.getAttribute('data-open'),i=+q.split(':')[1];
  if(q.indexOf('unit:')===0)go({id:'unit',key:k,u:i});else if(q.indexOf('lesson:')===0)go({id:'lesson',key:k,u:view.u,i});else if(q.indexOf('riyadb:')===0)go({id:'riyadb',b:i,page:0});else if(q.indexOf('riyadc:')===0)go({id:'riyadc',b:view.b,c:i,page:0});else if(q.indexOf('seerah:')===0)go({id:'watch',i});else open(q);
 });
 Array.prototype.forEach.call(app.querySelectorAll('[data-av]'),el=>el.onclick=()=>{try{var _pb=(window.NativeTools&&NativeTools.pickImage)?NativeTools:((window.NativePrayer&&NativePrayer.pickImage)?NativePrayer:null);if(_pb)_pb.pickImage();else mutToast('تغيير الصورة بيشتغل جوه تطبيق أندرويد بس');}catch(e){}});
 Array.prototype.forEach.call(app.querySelectorAll('.pl-img'),el=>{el.onload=()=>{el.hidden=false;const ph=el.parentNode&&el.parentNode.querySelector('.pl-ph');if(ph)ph.style.display='none';};el.onerror=()=>{el.remove();};});
 if(id==='tour'){action('tourNext',()=>{if(view.t)exitTour();else replace({id:'tour',t:1});});action('skip',exitTour);}
 if(id==='section')action('resumeCourse',()=>{const u=s.units.findIndex(x=>x.lessons.some(l=>!quizDone(l)));if(u<0)return;const i=s.units[u].lessons.findIndex(l=>!quizDone(l));go({id:'unit',key:k,u});go({id:'lesson',key:k,u,i});});
 if(id==='lesson')action('quiz',()=>go({id:'quiz',key:k,u:view.u,i:view.i,q:0,answer:-1}));
 if(id==='quiz'){
  const q=x.questions[view.q];
  Array.prototype.forEach.call(app.querySelectorAll('[data-answer]'),el=>el.onclick=()=>{
   if(view.correct)return;const i=+el.dataset.answer;view.wrong=false;
   if(q.kind==='order'){const selected=view.order||[];if(!selected.includes(i)){view.order=selected.concat(i);render(false);const next=app.querySelector(`button[data-answer="${i}"]`);if(next)next.focus();}return;}
   view.answer=i;Array.prototype.forEach.call(app.querySelectorAll('[data-answer]'),e=>e.setAttribute('aria-pressed',String(e===el)));document.getElementById('check').disabled=false;document.getElementById('feedback').textContent='';
  });
  action('clearOrder',()=>{view.order=[];view.wrong=false;render(false);});
  action('check',()=>{const right=q.kind==='review'||q.kind==='practice'||(q.kind==='order'?JSON.stringify(view.order)===JSON.stringify(q.correct):view.answer===q.correct);if(right){view.correct=true;render(false);document.getElementById('advance').focus();}else{view.wrong=true;document.getElementById('feedback').textContent='الإجابة مش صحيحة. جرّب مرة تانية.';}});
  action('advance',()=>{const u=view.u,i=view.i,q=view.q;if(q+1<x.questions.length){replace({id:'quiz',key:k,u,i,q:q+1,answer:-1});}else{put('course-1:pass:'+x.id,true);try{if(!Score.has('lesson:'+x.id))Score.set('lesson:'+x.id,Score.P.lesson,'درس: '+(x.title||''));}catch(e){}stagePoints(k);replace({id:'passed',key:k,u,i});}});
 }
 if(id==='passed')action('nextLesson',()=>{const i=view.i,u=view.u;while(historyLocal.length&&historyLocal[historyLocal.length-1].id!=='unit')historyLocal.pop();if(i+1<s.units[u].lessons.length)replace({id:'lesson',key:k,u,i:i+1});else prev();});
 if(id==='adhkarScreen'){
  action('adhReset',()=>{adhReset();render(false);});
  Array.prototype.forEach.call(app.querySelectorAll('[data-adh]'),el=>el.onclick=()=>{adhTap(+el.getAttribute('data-adh'));render(false);});
 }
 if(id==='ask'){
  action('askNew',()=>{askClear();render(false);});
  action('askSend',askSubmit);
  const ai=document.getElementById('askIn');
  if(ai)ai.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();askSubmit();}};
  Array.prototype.forEach.call(app.querySelectorAll('[data-askchip]'),el=>el.onclick=()=>{const i2=document.getElementById('askIn');if(i2)i2.value=el.getAttribute('data-askchip');askSubmit();});
  Array.prototype.forEach.call(app.querySelectorAll('[data-askq]'),el=>el.onclick=()=>{mshWardArmed=false;mshSetPage(+el.getAttribute('data-askq'));});
  Array.prototype.forEach.call(app.querySelectorAll('[data-askh]'),el=>el.onclick=()=>{const p2=el.getAttribute('data-askh').split('|');go({id:'riyadh',b:+p2[0],c:+p2[1],n:+p2[2],page:0});});
  Array.prototype.forEach.call(app.querySelectorAll('[data-askl]'),el=>el.onclick=()=>{const p2=el.getAttribute('data-askl').split('|');go({id:'lesson',key:p2[0],u:p2[1],i:p2[2]});});
  const bd=document.getElementById('askBody');if(bd)bd.scrollTop=bd.scrollHeight;
 }
 if(id==='fatwa'){
  action('fatNew',()=>{fatClear();render(false);});
  action('fatSend',fatSubmit);
  action('fatGoSet',()=>go({id:'settings'}));
  const fi=document.getElementById('fatIn');
  if(fi)fi.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();fatSubmit();}};
  Array.prototype.forEach.call(app.querySelectorAll('[data-fatchip]'),el=>el.onclick=()=>{const i2=document.getElementById('fatIn');if(i2)i2.value=el.getAttribute('data-fatchip');fatSubmit();});
  Array.prototype.forEach.call(app.querySelectorAll('[data-fatv]'),el=>el.onclick=()=>{const p2=+el.getAttribute('data-fatv');mshWardArmed=false;readPage=Math.max(1,Math.min(604,p2||1));put('readPage',readPage);go({id:'read'});});
  const fb=document.getElementById('fatBody');if(fb)fb.scrollTop=fb.scrollHeight;
 }
 if(id==='read'){mshBind();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){mshFit();});}
 if(id==='hifz'){
  action('hzNext',()=>{hz.done=true;render(false);});
  action('hzSkip',()=>{hzPick();render(false);});
  action('hzLog',()=>go({id:'hifzLog'}));
  Array.prototype.forEach.call(app.querySelectorAll('[data-hzo]'),el=>el.onclick=()=>{hzAnswer(el.getAttribute('data-hzo'));render(false);});
 }
 if(id==='hifzLog'){
  action('hzAdd',()=>go({id:'hifzAdd'}));
  action('hzJuz',()=>{const j=+get(HZ_JUZ,0);const n=j?(j%30)+1:1;put(HZ_JUZ,n);hz.key='';mutToast('النطاق بقى الجزء '+ar(n));render(false);});
 }
 if(id==='hifzAdd'){
  action('hzLog',()=>go({id:'hifzLog'}));
  Array.prototype.forEach.call(app.querySelectorAll('[data-hzs]'),el=>el.onclick=()=>{hzToggleSura(+el.getAttribute('data-hzs'));render(false);});
 }
 if(id==='jump'){
  action('jumpSurah',e=>{if(+e.target.value)finishJump(cs[+e.target.value-1][3]);},'change');action('jumpJuz',e=>{if(+e.target.value)finishJump(juz[+e.target.value]);},'change');action('jumpGo',()=>{const n=document.getElementById('jumpNum').value.trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));if(/^\d{1,3}$/.test(n)&&+n>=1&&+n<=604)finishJump(+n);else document.getElementById('jumpErr').textContent='اكتب رقم من ١ إلى ٦٠٤.';});
 }
 if(id==='tafsir'||id==='meanings'){
  ['edition','qSurah','qAyah'].forEach((f,i)=>action(f,e=>{if(i===0)taf.mode=e.target.value;if(i===1){taf.s=+e.target.value;taf.a=1;}if(i===2)taf.a=+e.target.value;const focused=f;render(false);document.getElementById(focused).focus();},'change'));
  showDataset(id==='tafsir'?taf.mode:'meanings',taf.s,taf.a,stamp);
 }
 if(id==='audio')setupAudio();
 if(id==='lesson'||id==='read'){action('readingMode',toggleReading);}
 if(id==='roadmap'){Array.prototype.forEach.call(app.querySelectorAll('[data-road]'),el=>el.onclick=()=>{const r=ROAD[+el.dataset.road];if(r)go(r[4]);});}

 if(id==='friends'||id==='chat'||id==='challenge'){if(window.Social)Social.bind(view);}
 if(id==='settings'){bindSettings();}
 if(id.indexOf('mut')===0)mutInit();
 if(id==='mut'){mutBind();action('mutSet',()=>go({id:'mutSettings'}));}
 if(id==='mutSurahs'){mutBind();const mq=document.getElementById('mutSq');if(mq)mq.oninput=()=>{document.getElementById('mutSlist').innerHTML=mutSurahRows(mq.value);};}
 if(id==='mutSurah'){mutBind();action('mutPdf',()=>go({id:'mutPrint',n:view.n}));}
 if(id==='mutCompare'){action('mutOk',()=>{mutGrade(view.a,view.b,1);render(false);});action('mutNo',()=>{mutGrade(view.a,view.b,0);render(false);});}
 if(id==='mutVerse'){mutBind();}
 if(id==='mutSearch'){mutBind();const mq2=document.getElementById('mutQ');if(mq2)mq2.oninput=()=>{document.getElementById('mutRes').innerHTML=mutResultsHTML(view.mode||'text',mq2.value);};}
 if(id==='mutQuiz'){mutBind();}
 if(id==='mutRun'){mutBind();action('mutNext',mutNext);}
 if(id==='mutResult'){action('mutAgain',()=>go({id:'mutQuiz'}));action('mutCopy',()=>{const h=mutHist()[0];if(!h)return;const txt='متشابهات القرآن: نتيجتي '+h.correct+' من '+h.total+' ('+Math.round(h.correct*100/h.total)+'%)';try{if(window.NativeTools&&NativeTools.copy){NativeTools.copy(txt);}else{mutToast('النسخ مش متاح');}}catch(e){mutToast('النسخ مش متاح');}});}
 if(id==='mutReview'){mutBind();action('mutQuick',()=>{const ps=MUT.pairs.filter(p=>p[3]===1);const p=ps[Math.floor(Math.random()*ps.length)];go({id:'mutCompare',a:p[0],b:p[1]});});action('mutBack',()=>go({id:'mut'}));}
 if(id==='mutSettings'){mutBind();action('mutRem',mutToggleReminder);action('mutReset',()=>{if(confirm('هيتحذف تقدم المتشابهات كله. متأكد؟')){put(MSRS,{});put(MSTAT,{});put(MHIST,[]);put(MERR,[]);mutToast('اتصفّر');render(false);}});}
 if(id==='mutPrint'){action('mutPrintBack',()=>go({id:'mutSurah',n:view.n,t:'w'}));document.body.classList.add('printing');setTimeout(()=>{try{if(window.NativeTools&&NativeTools.printPage)NativeTools.printPage('متشابهات '+label(view.n));}catch(e){}},200);}
 if(id==='home'){action('homeResume',()=>go({id:'read'}));if(hdToday)action('homeHadith',()=>go({id:'lesson',key:'nawawi',u:hdToday.u,i:hdToday.i}));const rb=app.querySelector('[data-resume]');if(rb)rb.onclick=()=>{const st=pathState();if(st.res)go({id:'lesson',key:st.key,u:st.res.u,i:st.res.i});else go({id:'roadmap'});};}
 if(id==='prayer')bindPrayer();
 if(id==='prayer'||id==='score')bindScore();
 if(id==='prayerSet')bindPrayerSet();
 buildDrawer();
 if(id==='riyad')action('riyadSearch',()=>go({id:'riyads',q:'',page:0}));
 if(id==='riyadb')bindPaging('r');
 if(id==='riyadc'||id==='riyadh'){
  const {b,c,n,page}=view; getDataset('riyadbook'+b+'c'+c,stamp,rows=>{
   if(!Array.isArray(rows))return;
   const p=page||0, wanted=n?rows.filter(row=>row[0]===n):rows.slice(p*12,(p+1)*12);
   document.getElementById('riyadRows').innerHTML=wanted.map(row=>hadithCard(row,b,c)).join('')+(n?'':paging('r',p,rows.length,12,'الأحاديث'));bindPaging('r');
  },'riyadRows');
 }
 if(id==='riyads'){
  action('searchForm',e=>{e.preventDefault();view.q=document.getElementById('searchTerm').value.trim();view.page=0;render(false);},'submit');
  if(view.q)searchRiyad(view.q,view.page||0,stamp);
 }

}
function setPage(n){readPage=Math.max(1,Math.min(604,n));put('readPage',readPage);render(true);}
function finishJump(n){readPage=n;put('readPage',n);prev();}
function paging(prefix,p,total,size,name){if(total<=size)return '';return `<nav aria-label="صفحات ${name}" class="action-row">${button(prefix+'Prev','السابقة','secondary',p===0?'disabled':'')}<span class="center">${ar(p+1)} من ${ar(Math.ceil(total/size))}</span>${button(prefix+'Next','التالية','primary',(p+1)*size>=total?'disabled':'')}</nav>`;}
function bindPaging(prefix){action(prefix+'Prev',()=>{view.page=Math.max(0,(view.page||0)-1);render(true);});action(prefix+'Next',()=>{view.page=(view.page||0)+1;render(true);});}
function hadithCard(row,b,c){const meta=window.riyadMeta[b-1];return `<article class="panel hadith-card" id="h${row[0]}"><span class="pill">حديث ${ar(row[0])}</span><p class="source meta-line">${escape(meta[1])} · ${escape(meta[2][c-1][0])}</p><p class="ayah lesson-copy">${escape(row[1])}</p><p class="source meta-line">التخريج: ${escape(row[2])} · <a href="https://sunnah.com/riyadussalihin:${row[0]}">رياض الصالحين ${ar(row[0])}</a></p><p class="source">الدرجة: ${escape(row[3])}</p>${row[4]?`<section class="panel tint"><h2>الشرح</h2><p class="lesson-copy">${escape(row[4])}</p></section>`:'<p class="source">الشرح لسه مش متاح للحديث ده.</p>'}</article>`;}
function searchRiyad(q,p,stamp){const box=document.getElementById('searchStatus'), root=document.getElementById('riyadRows');const clean=q.normalize('NFKC').replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u200e\u200fـ]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).trim();if(!clean){box.textContent='اكتب كلمة من الحديث أو رقمه.';return;}box.textContent='جاري البحث…';getDataset('riyadindex',stamp,rows=>{
 const found=rows.filter(row=>/^\d+$/.test(clean)?row[0]===+clean:row[3].includes(clean));box.textContent=found.length?'عدد النتائج: '+ar(found.length):'مفيش نتائج. جرّب كلمة تانية.';
 root.innerHTML=found.slice(p*14,(p+1)*14).map(row=>card('h:'+row[0],'ح','حديث '+ar(row[0]),escape(window.riyadMeta[row[1]-1][2][row[2]-1][0]))).join('')+paging('s',p,found.length,14,'النتائج');bindPaging('s');root.querySelectorAll('[data-open]').forEach(el=>el.onclick=()=>{const n=+el.dataset.open.split(':')[1];const x=found.find(v=>v[0]===n);if(x)go({id:'riyadh',n,b:x[1],c:x[2]});});
 },'searchStatus');}
function getDataset(id,stamp,write,errId){if(datasetCache[id]){if(stamp===version)write(datasetCache[id]);return;}loadingScripts=loadingScripts.catch(()=>{}).then(()=>new Promise(resolve=>{if(stamp!==version){resolve();return;}if(datasetCache[id]){write(datasetCache[id]);resolve();return;}const e=document.createElement('script');e.src='data/'+id+'.js';e.onload=()=>{datasetCache[id]=window.dataset||[];window.dataset=null;e.remove();if(stamp===version)write(datasetCache[id]);resolve();};e.onerror=()=>{if(stamp===version){const err=document.getElementById(errId);if(err)err.textContent='ما قدرناش نفتح البيانات دلوقتي. ارجع وجرّب تاني.';}e.remove();resolve();};document.body.appendChild(e);}));}
const datasetCache={};
function showDataset(mode,s,a,stamp){
 const id=mode+s; const write=(v)=>{if(stamp!==version)return;const loc=document.getElementById('lookup');if(!loc)return;const raw=v[s+':'+a];const title=mode==='meanings'?'السراج في بيان غريب القرآن':mode==='saadi'?'تفسير السعدي':'التفسير الميسر';
 loc.innerHTML=`<h2>${title}</h2>`+(raw?(mode==='meanings'?String(raw).split(/\n+/).map(w=>`<p class="word">${escape(w)}</p>`).join(''):raw.map(row=>`<p class="tafsir">${escape(row[0])}</p>${row[1]&&row[1]!==String(a)?`<p class="source">الآيات التي يشملها هذا المقطع: ${escape(ar(row[1]))}</p>`:''}`).join('')):`<p class="empty push">المصدر ما ذكرش معنى مستقل للآية دي. جرّب اختيار «تفسير» لشرح الآية كاملة.</p>`);};
 if(datasetCache[id]){write(datasetCache[id]);return;}
 loadingScripts=loadingScripts.catch(()=>{}).then(()=>new Promise(resolve=>{if(stamp!==version){resolve();return;}if(datasetCache[id]){write(datasetCache[id]);resolve();return;}const scr=document.createElement('script');scr.src='data/'+id+'.js';scr.onload=()=>{datasetCache[id]=window.dataset||{};window.dataset=null;scr.remove();write(datasetCache[id]);resolve();};scr.onerror=()=>{if(stamp===version){const l=document.getElementById('lookup');if(l)l.textContent='ما قدرناش نفتح المحتوى. جرّب الرجوع وفتح الشاشة تاني.';}scr.remove();resolve();};document.body.appendChild(scr);}));
}
let audioUi=null;
function setupAudio(){
 const r=audio.r,s=audio.s;
 for(const [id,k] of [['reciter','r'],['audioS','s']])action(id,e=>{if(bridge)bridge.stop();audio[k]=+e.target.value;render(false);document.getElementById(id).focus();},'change');
 if(!bridge){document.getElementById('audioInfo').textContent='الاستماع والتحميل متاحان داخل تطبيق أندرويد.';document.getElementById('play').disabled=true;document.getElementById('download').disabled=true;return;}
 const d=document.getElementById('download'), p=document.getElementById('play'), info=document.getElementById('audioInfo'), timeline=document.getElementById('timeline');
 const refresh=(status,message)=>{
  let saved=bridge.saved(r,s), pending=bridge.downloading(r,s);d.disabled=pending;d.textContent=pending?'جاري التحميل…':saved?'حذف التحميل':'تحميل للاستخدام دون إنترنت';if(saved&&!message)info.textContent='السورة محفوظة على الجهاز.';else if(message)info.textContent=message;
  const playing=bridge.playState(r,s);p.textContent=playing===2?'إيقاف مؤقت':playing===1?'جاري فتح التلاوة…':'تشغيل التلاوة';p.disabled=playing===1;const total=bridge.duration(),pos=bridge.position();timeline.hidden=total<=0||playing===0;
  if(!timeline.hidden){const mm=n=>ar((Math.floor(n/60000)))+':'+ar(String(Math.floor(n/1000)%60).padStart(2,'0'));document.getElementById('seek').value=Math.min(1000,Math.round(pos*1000/total));document.getElementById('clock').textContent=mm(pos)+' / '+mm(total);}
 };
 audioUi={r,s,refresh};refresh();action('play',()=>{bridge.toggle(r,s);});action('download',()=>{if(bridge.saved(r,s)){if(confirm('تحذف السورة المنزّلة من الجهاز؟'))bridge.remove(r,s);}else bridge.download(r,s);});action('seek',e=>bridge.seek(+e.target.value),'change');
}
window.audioUpdate=(r,s,status,text)=>{if(view.id==='audio'&&audioUi&&audioUi.r===r&&audioUi.s===s)audioUi.refresh(status,text);};
if(bridge)setInterval(()=>{if(view.id==='audio'&&audioUi)audioUi.refresh(null,null);},1000);
let pr=null;
let hdToday=null;
const pbridge=window.NativePrayer||null;
function prState(){try{return pbridge?JSON.parse(pbridge.state()):null;}catch(e){return null;}}
const ar2=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
function qiblaBearing(lat,lon){
 const R=Math.PI/180;
 const p1=lat*R,p2=21.4225*R,dl=(39.8262-lon)*R;
 const b=Math.atan2(Math.sin(dl),Math.cos(p1)*Math.tan(p2)-Math.sin(p1)*Math.cos(dl))/R;
 return (b+360)%360;
}
let qiblaHeading=null;
function qiblaStartCompass(){
 const onOri=e=>{
  let h=null;
  if(e.webkitCompassHeading!=null&&!isNaN(e.webkitCompassHeading))h=e.webkitCompassHeading;
  else if(e.alpha!=null&&(e.absolute||e.type==='deviceorientationabsolute'))h=(360-e.alpha)%360;
  if(h==null)return;
  qiblaHeading=h;
  const a=document.querySelector('.qib-arrow');
  if(a&&window.__qb!=null)a.style.transform='rotate('+(((window.__qb-h)+360)%360)+'deg)';
  const t=document.getElementById('qibLive');
  if(t)t.textContent='اتجاه الموبايل: '+ar(Math.round(h))+'°';
 };
 const attach=()=>{
  window.addEventListener('deviceorientationabsolute',onOri,true);
  window.addEventListener('deviceorientation',onOri,true);
  mutToast('البوصلة شغالة. لف الموبايل لحد ما السهم يبقى فوق.');
 };
 try{
  if(window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==='function'){
   DeviceOrientationEvent.requestPermission().then(p=>{if(p==='granted')attach();else mutToast('المتصفح رفض صلاحية البوصلة.');}).catch(()=>mutToast('مش قادر أشغّل البوصلة.'));
  }else if(window.DeviceOrientationEvent)attach();
  else mutToast('البوصلة مش متاحة على الجهاز ده.');
 }catch(e){mutToast('البوصلة مش متاحة على الجهاز ده.');}
}
function qiblaHTML(){
 const P=prState();
 const lat=P?+P.lat:NaN, lon=P?+P.lon:NaN;
 const has=!isNaN(lat)&&!isNaN(lon);
 const b=has?qiblaBearing(lat,lon):null;
 window.__qb=b;
 const deg=b==null?0:Math.round(b);
 const rot=(b==null?0:(qiblaHeading!=null?((b-qiblaHeading)+360)%360:b));
 return intro('القبلة','اتجاه الكعبة', has?('محسوبة من إحداثيات '+(P.city||'موقعك')+'، وبتلف مع الموبايل لو البوصلة اتاحة.'):'محتاج إحداثيات موقعك. افتح إعدادات الصلاة واختار مدينتك.')
  +`<section class="panel qibla"><div class="qib-ring"><span class="qib-n">ش</span><span class="qib-e">ق</span><span class="qib-s">ج</span><span class="qib-w">غ</span>`
  +`<div class="qib-arrow" style="transform:rotate(${rot}deg)"><svg width="74" height="120" viewBox="0 0 74 120" aria-hidden="true"><path d="M37 6 L62 74 L37 62 L12 74 Z" fill="currentColor"/><circle cx="37" cy="96" r="7" fill="currentColor"/></svg></div></div>`
  +`<p class="qib-deg">القبلة على <strong>${ar(deg)}°</strong> من الشمال</p>`
  +`<p class="source" id="qibLive">${qiblaHeading!=null?'اتجاه الموبايل: '+ar(Math.round(qiblaHeading))+'°':'وجّه الموبايل والشمال قدّامك، ولفّه لحد ما السهم يشاور على '+ar(deg)+'°.'}</p>`
  +button('qiblaCompass','شغّل البوصلة','secondary')
  +'</section>';
}
function prayerClock(ms){const d=new Date(ms);const h=d.getHours(),m=d.getMinutes();let hh=h%12;if(hh===0)hh=12;return hh+':'+String(m).padStart(2,'0')+' '+(h<12?'ص':'م');}
function prayerSpan(s){const h=Math.floor(s/3600),m=Math.floor((s%3600)/60);if(h>0)return ar2(h)+' ساعة و'+ar2(m)+' دقيقة';if(m>0)return ar2(m)+' دقيقة';return ar2(s%60)+' ثانية';}
function tickCountdown(){
 if(!pr||!pr.next)return;
 const s=Math.floor((pr.next.ms-Date.now())/1000), txt=s>0?'باقي '+prayerSpan(s):'دخل الوقت';
 const a=document.getElementById('prayerCountdown'); if(a)a.textContent=txt;
 const b=document.getElementById('homeCountdown'); if(b)b.textContent=txt;
}
function dayNo(){const d=new Date();const start=new Date(d.getFullYear(),0,0);return Math.floor((d-start)/86400000)+d.getFullYear()*400;}
let versePool=null;
function verseOfDay(){
 if(!versePool){versePool=vs.filter(v=>v[3]&&v[3].length>75&&v[3].length<240);if(!versePool.length)versePool=vs;}
 return versePool[dayNo()%versePool.length];
}
function hadithOfDay(){const units=secs.nawawi.units;const all=[];units.forEach((u,ui)=>u.lessons.forEach((l,li)=>all.push({l,u:ui,i:li})));return all[dayNo()%all.length];}
function hijriText(){
 try{return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}).format(new Date());}catch(e){}
 try{const g=new Date();let jd=Math.floor((g-new Date(2000,0,1))/86400000)+2451545;
  const l0=jd-1948440+10632, n=Math.floor((l0-1)/10631), l=l0-10631*n+354;
  const j=((Math.floor((10985-l)/5316))*(Math.floor((50*l)/17719))+(Math.floor(l/5670))*(Math.floor((43*l)/15238)));
  const m=Math.floor(((30-j)*l-  (Math.floor((17719*j)/50))  )/10631); const dd=l-Math.floor((10631*m+30*j-  (Math.floor((15238*j)/43))  )/10631)+29;
  return dd+'/'+m+'/'+(30*n+1)+' هـ';}catch(e){return '';}
}
function gregShort(){try{return new Intl.DateTimeFormat('ar-EG',{day:'numeric',month:'long',year:'numeric'}).format(new Date());}catch(e){}
 const g=new Date();const mo=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
 return g.getDate()+' '+mo[g.getMonth()]+' '+g.getFullYear();}
function gregText(){
 try{return new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date());}catch(e){}
 const g=new Date();const mo=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
 return g.getDate()+' '+mo[g.getMonth()]+' '+g.getFullYear();
}

function homeExtras(P,vd,hd){
 let h='';
 if(P){
  const nx=P.next;
  h+=`<section class="panel"><div class="split"><h2>مواقيت الصلاة</h2><button type="button" class="text" data-open="prayer">${escape(P.city)}</button></div>`
   +(nx?`<p class="hp-next">الصلاة القادمة <strong>${escape(nx.n)}</strong> · ${prayerClock(nx.ms)} · <span id="homeCountdown"></span></p>`:'')
   +`<div class="hp-grid">${P.times.map(t=>`<span class="hp-chip"><small>${escape(t.n)}</small><b>${prayerClock(t.ms)}</b></span>`).join('')}</div></section>`;
 }
 if(vd){
  const ref=vd[0].split(':');
  h+=`<section class="panel"><div class="split"><h2>آية اليوم</h2></div><p class="ayah hp-ayah">${escape(verseText(vd))}</p><p class="source">سورة ${escape(label(+ref[0]))} · الآية ${ar(+ref[1])}</p></section>`;
 }
 if(hd){
  const ns=hd.l.blocks.find(b=>b.label==='النصّ');
  if(ns)h+=`<section class="panel"><div class="split"><h2>حديث اليوم</h2><span class="pill">${escape(hd.l.title)}</span></div><p class="ayah lesson-copy">${escape(ns.text)}</p><p class="source meta-line">${escape((hd.l.sources[0]||{}).label||'')}</p><div class="readmark">${button('homeHadith','افتح الشرح','secondary')}</div></section>`;
 }
 return h;
}

let reading=get('reading',false);
function applyReading(){
 document.body.classList.toggle('reading',reading);
 const b=document.getElementById('exitReading'); if(b)b.hidden=!reading;
}
function toggleReading(){reading=!reading;put('reading',reading);applyReading();}
function readingButton(){return pbridge?'':button('readingMode','وضع القراءة','secondary');}

function bindPrayer(){
 if(!pbridge)return;
 action('prayerTest',()=>pbridge.test());
 action('prayerStop',()=>{pbridge.stop();setTimeout(()=>{if(pbridge.adhanPlaying)adhanLive=pbridge.adhanPlaying();if(view.id==='prayer')render(false);},400);});
 action('prayerStop2',()=>{pbridge.stop();setTimeout(()=>{if(view.id==='prayer')render(false);},400);});
 action('prayerSettings',()=>go({id:'prayerSet'}));
 action('prayerQibla',()=>go({id:'qibla'}));
 action('qiblaCompass',qiblaStartCompass);
 action('prayerNotif',()=>pbridge.openSettings('notif'));
 action('prayerExact',()=>pbridge.openSettings('exact'));
 Array.prototype.forEach.call(app.querySelectorAll('[data-bell]'),el=>el.onclick=()=>{
  pr=JSON.parse(pbridge.toggle(el.getAttribute('data-bell'),el.getAttribute('aria-pressed')!=='true'));render(false);
 });
 tickCountdown();
}
function bindScore(){
 Array.prototype.forEach.call(app.querySelectorAll('[data-sp]'),el=>el.onclick=()=>{const kk=el.getAttribute('data-sp');view.spOpen=view.spOpen===kk?null:kk;render(false);});
 Array.prototype.forEach.call(app.querySelectorAll('[data-spm]'),el=>el.onclick=()=>{const kk=el.getAttribute('data-spm'),mm=el.getAttribute('data-spmode');const b4=Score.level();try{Score.prayerSet(kk,mm==='none'?null:mm);}catch(e){}view.spOpen=null;render(false);try{if(Score.level()>b4)mutToast('مستوى جديد: '+ar(Score.level()));}catch(e){}});
}
function bindPrayerSet(){
 if(!pbridge)return;
 action('pCity',e=>{const v=e.target.value;pr=JSON.parse(v==='-2'?pbridge.useLocation():pbridge.setCity(+v));if(v==='-2'){setTimeout(()=>{pr=prState();if(view.id==='prayerSet')render(false);},1500);}else render(false);},'change');
 action('pMethod',e=>{pr=JSON.parse(pbridge.set('method',e.target.value));render(false);},'change');
 action('pMadhab',e=>{pr=JSON.parse(pbridge.set('hanafi',e.target.value));render(false);},'change');
 action('prayerPick',()=>pbridge.pickFile());
 action('prayerApp',()=>pbridge.openSettings('app'));
 action('prayerTest2',()=>pbridge.test());
 action('prayerNotif',()=>pbridge.openSettings('notif'));
 action('prayerExact',()=>pbridge.openSettings('exact'));
 action('prayerAskNotif',()=>{pbridge.requestNotifications();setTimeout(()=>{pr=prState();if(view.id==='prayerSet')render(false);},800);});
 Array.prototype.forEach.call(app.querySelectorAll('[data-mode]'),el=>el.onclick=()=>{pr=JSON.parse(pbridge.set('mode',el.getAttribute('data-mode')));render(false);});
 Array.prototype.forEach.call(app.querySelectorAll('[data-adj]'),el=>el.onclick=()=>{const v=el.getAttribute('data-adj').split(':');pr=JSON.parse(pbridge.adjust(v[0],+v[1]));render(false);});
}
window.prayerUpdate=json=>{try{pr=JSON.parse(json);if(view.id==='prayer'||view.id==='prayerAlert'||view.id==='reminders'||view.id==='prayerSet'||view.id==='home')render(false);}catch(e){}};
let adhanLive=false;
function tickAdhan(){if(!pbridge||!pbridge.adhanPlaying)return;let v=false;try{v=!!pbridge.adhanPlaying();}catch(e){}if(v!==adhanLive){adhanLive=v;if(view.id==='prayer')render(false);}}
if(pbridge)setInterval(()=>{if(view.id==='prayer'||view.id==='home'){tickCountdown();tickAdhan();}},1000);

const ROAD=[
 ['١','ف','ما لا يسع المسلم جهله','العقيدة والطهارة والصلاة والزكاة والصيام والحج وأساسيات الدين.',{id:'section',key:'fard'},'fard','دروس'],
 ['٢','س','السيرة النبوية','من المولد إلى وفاته ﷺ، غزوة غزوة.',{id:'section',key:'seerah'},'seerah','دروس'],
 ['٣','ق','القرآن وتفسيره','اقرأ، افهم، اتعلّم التجويد، واسمع التلاوة.',{id:'quran'},'tajwid','دروس تجويد'],
 ['٤','ح','الأحاديث','الأربعون النووية ورياض الصالحين.',{id:'hadith'},'nawawi','حديثًا']
];
function stagePoints(key){
 try{
  if(!key)return;
  const st=stageProgress(key);
  if(!(st[1]>0&&st[0]>=st[1]))return;
  if(Score.has('stage:'+key))return;
  let nm='';for(let i=0;i<ROAD.length;i++){if(ROAD[i][5]===key)nm=ROAD[i][2];}
  Score.set('stage:'+key,Score.P.stage,'مرحلة كاملة: '+(nm||key));
  mutToast('خلصت مرحلة '+(nm||'')+' · +'+ar(Score.P.stage)+' نقطة');
 }catch(e){}
}
function stageProgress(key){const ls=lessons(key);return [ls.filter(quizDone).length,ls.length];}
function nextLessonOf(key,u,i){const s=secs[key],un=s.units[u];if(!un)return null;if(i+1<un.lessons.length)return un.lessons[i+1];if(u+1<s.units.length)return s.units[u+1].lessons[0];return null;}
function stageResume(key){const s=secs[key];if(!s)return null;for(let u=0;u<s.units.length;u++){const ls=s.units[u].lessons;for(let i=0;i<ls.length;i++){if(!quizDone(ls[i]))return {u:u,i:i,unit:s.units[u].title,lesson:ls[i],next:nextLessonOf(key,u,i)};}}return null;}
function pathState(){const st=ROAD.map(r=>stageProgress(r[5]));let idx=-1;for(let i=0;i<st.length;i++){if(st[i][0]<st[i][1]){idx=i;break;}}if(idx<0)idx=ROAD.length-1;const r=ROAD[idx],done=st[idx][0],total=st[idx][1];return {idx:idx,stage:r[2],done:done,total:total,pct:total?Math.round(done/total*100):0,key:r[5],unit:r[6],res:stageResume(r[5])};}
const PATH_ICONS={quran:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M8 7h7"/></svg>',pray:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h16"/><path d="M6 20V11a6 6 0 0 1 12 0v9"/><path d="M10 20v-4a2 2 0 0 1 4 0v4"/></svg>',zikr:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="6" r="2.2"/><circle cx="7" cy="12" r="2.2"/><circle cx="17" cy="12" r="2.2"/><circle cx="12" cy="18" r="2.2"/></svg>',hadith:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 4h11l3 3v13H5z"/><path d="M8 9h8M8 13h8"/></svg>'};
function pathCardHTML(){const s=pathState(),l=s.res?s.res.lesson:null,nx=s.res?s.res.next:null,road=ROAD[s.idx];
 return '<section class="pathcard">'
 +'<div class="pc-top"><span class="pc-pill">المرحلة '+road[0]+' من '+ar(ROAD.length)+' · مسار التعلّم</span><span class="pc-count">'+ar(s.done)+' من '+ar(s.total)+' '+road[6]+'</span></div>'
 +'<p class="pc-stage">'+escape(s.stage)+'</p>'
 +'<h2 class="pc-lesson">'+(l?escape(l.title):'خلصت المرحلة')+'</h2>'
 +'<div class="pc-bar"><i style="width:'+s.pct+'%"></i></div>'
 +'<div class="pc-foot">'+(l?'<button type="button" class="pc-cta" data-resume="1">كمّل الدرس</button>':'<button type="button" class="pc-cta" data-open="roadmap">شوف المسار</button>')
 +(nx?'<span class="pc-next">بعده: '+escape(nx.title)+'</span>':'<span class="pc-next"></span>')+'</div>'
 +'<button type="button" class="pc-all" data-open="roadmap">شوف المسار كله · '+ar(ROAD.length)+' مراحل ‹</button>'
 +'</section>';}
function toolsHTML(){
 return '<div class="tools">'
 +'<button type="button" class="tool" data-open="quran"><span class="ic">'+PATH_ICONS.quran+'</span><span><b>القرآن</b><small>قراءة وتفسير وتجويد</small></span></button>'
 +'<button type="button" class="tool" data-open="prayer"><span class="ic">'+PATH_ICONS.pray+'</span><span><b>الصلاة</b><small>المواقيت والأذان</small></span></button>'
 +'<button type="button" class="tool" data-open="adhkarScreen"><span class="ic">'+PATH_ICONS.zikr+'</span><span><b>الأذكار</b><small>صباح ومساء ونوم</small></span></button>'
 +'<button type="button" class="tool" data-open="hadith"><span class="ic">'+PATH_ICONS.hadith+'</span><span><b>الحديث</b><small>الأربعون النووية</small></span></button>'
 +'</div>';}
function insertStrip(v){try{var a=document.getElementById('app');if(!a)return;if(['quran','prayer','adhkarScreen'].indexOf(v)<0)return;if(document.body.classList.contains('reading'))return;if(a.querySelector('.pathstrip'))return;var d=document.createElement('div');d.innerHTML=pathStrip();if(d.firstChild)a.insertBefore(d.firstChild,a.firstChild);}catch(e){}}
function pathStrip(){const s=pathState(),l=s.res?s.res.lesson:null;
 return '<button type="button" class="pathstrip" data-open="roadmap"><span class="ps-ic" aria-hidden="true">↗</span><span class="ps-t">'+(l?'<b>الدرس الجاي:</b> '+escape(l.title):'المسار مكتمل')+'</span><span class="ps-p">'+ar(s.pct)+'٪</span><span class="ps-c" aria-hidden="true">‹</span></button>';}

function roadmapHTML(){
 const st=ROAD.map(r=>stageProgress(r[5]));
 let current=-1; for(let i=0;i<ROAD.length;i++){if(st[i][0]<st[i][1]){current=i;break;}}
 return `<div class="road">`+ROAD.map((r,i)=>{
  const [d,t]=st[i]; const pct=t?Math.round(d/t*100):0;
  const state=d>=t?'done':(i===current?'current':'');
  const badge=d>=t?'<span class="road-badge done">تمّ</span>':(i===current?'<span class="road-badge now">التالي عليك</span>':'');
  return `<button type="button" class="road-step ${state}" data-road="${i}"><span class="road-rail"><span class="road-dot">${d>=t?'✓':r[0]}</span></span><span class="road-body"><span class="road-head"><span class="road-icon" aria-hidden="true">${r[1]}</span><strong>${r[2]}</strong>${badge}</span><span class="road-desc">${r[3]}</span><span class="road-meta"><progress class="range" aria-label="تقدّم المرحلة" max="${t||1}" value="${d}"></progress><small>${ar(d)} من ${ar(t)} ${r[6]}</small></span></span></button>`;
 }).join('')+`</div>`;
}
const drawerEl=document.getElementById('drawer'), scrimEl=document.getElementById('scrim'), menuBtn=document.getElementById('menu'), drawerNav=document.getElementById('drawerNav');
const SEERAH=[{v:'LI99lWP1zac',n:'الدرس الأول',t:'العالم قبل الإسلام',d:'46:22',l:1},{v:'A6_y0HuwSQw',n:'الدرس الثاني',t:'مولد النبي وبداية شبابه',d:'46:04',l:2},{v:'nqpVIANGU-o',n:'الدرس الثالث · الجزء الأول',t:'وصف النبي وزواجه من السيدة خديجة',d:'27:44',l:3},{v:'YdWK45slrqc',n:'الدرس الثالث · الجزء الثاني',t:'وصف النبي وزواجه من السيدة خديجة',d:'24:34',l:3},{v:'6SiKw-qQ6mk',n:'الدرس الرابع',t:'نزول الوحي علي النبي والدعوة السرية بمكة',d:'1:05:32',l:4},{v:'GLvr-pYGLOs',n:'الدرس الخامس',t:'بداية الجهر بالدعوة',d:'1:00:56',l:5},{v:'aliwSuClQRI',n:'الدرس السادس',t:'استضعاف المسلمين والهجرة إلي الحبشة',d:'1:03:26',l:6},{v:'dZ1EkPuj91w',n:'الدرس السابع',t:'إسلام عمر بن الخطاب ووفاة أبو طالب عم النبي',d:'51:49',l:7},{v:'Tl1NmCYk1G4',n:'الدرس الثامن',t:'عام الحزن ورحلة الطائف',d:'53:30',l:8},{v:'mvwhozvTKd8',n:'الدرس التاسع',t:'رحلة الإسراء والمعراج',d:'54:22',l:9},{v:'SlBo6bmtuTI',n:'الدرس العاشر',t:'الطواف علي القبائل وبيعة العقبة الأولي',d:'1:05:09',l:10},{v:'GGFse7G6cAs',n:'الدرس الحادي عشر',t:'أحداث الهجرة إلي المدينة',d:'1:06:31',l:11},{v:'3rzbyI2_cvc',n:'الدرس الثاني عشر',t:'بداية العهد المدني وتأسيس مدينة للمسلمين',d:'50:44',l:12},{v:'7spRnIahHk4',n:'الدرس الثالث عشر',t:'مجتمع المدينة ومفهوم الجهاد',d:'1:07:04',l:13},{v:'b7YVYhcQdfU',n:'الدرس الرابع عشر',t:'غزوة بدر',d:'1:05:34',l:14},{v:'Pt2EEsFtf5Y',n:'الدرس الخامس عشر',t:'أحداث ما بين بدر وأحد',d:'48:55',l:15},{v:'EWvAT3HcUic',n:'الدرس السادس عشر',t:'غزوة أُحُد',d:'1:12:14',l:16},{v:'2XJ1102-9rg',n:'الدرس السابع عشر',t:'حادثة الإفك',d:'1:04:15',l:17},{v:'XPql-o9tQ0s',n:'الدرس الثامن عشر',t:'غزوة الخندق',d:'1:02:34',l:18},{v:'mbsTyEaQmJY',n:'الدرس التاسع عشر',t:'صلح الحديبية',d:'1:00:41',l:19},{v:'3MF0xKJ2DWo',n:'الدرس العشرون',t:'غزوة خيبر',d:'54:55',l:20},{v:'9SX9K1csx28',n:'الدرس الواحد والعشرون',t:'أحداث ما قبل فتح مكة',d:'1:10:47',l:21},{v:'TSkXmxSs-pA',n:'الدرس الثاني والعشرون',t:'فتح مكة',d:'1:07:35',l:22},{v:'ySswp1_bn4A',n:'الدرس الثالث والعشرون',t:'غزوة حنين وحصار الطائف',d:'1:11:17',l:23},{v:'ZrcxE10HVoQ',n:'الدرس الرابع والعشرون',t:'غزوة تبوك',d:'1:03:06',l:24},{v:'k8CLspkQSEk',n:'الدرس الخامس والعشرون والأخير',t:'وفاة النبي ﷺ',d:'1:00:42',l:25}];
function seerahDone(){const a=get('seerahDone',[]);return Array.isArray(a)?a:[];}
function seerahStats(){const done=seerahDone(),L=SEERAH.map(e=>e.l),total=new Set(L).size;
 const doneLessons=[...new Set(SEERAH.filter(e=>done.indexOf(e.v)>=0).map(e=>e.l))].length;
 const next=SEERAH.findIndex(e=>done.indexOf(e.v)<0);
 return {done,total,doneLessons,next};}

const DRAWER=[
 ['',[['home','الرئيسية','✦'],['roadmap','مسار التعلّم','◈']]],
 ['القرآن',[['quran','القرآن','٤'],['tafsir','تفسير','ت'],['meanings','معاني الكلمات','م'],['sec:tajwid','شرح التجويد','ج'],['read','قراءة المصحف','ق'],['read','كمّل وردك (صفحة '+ar(wardOn()?(wardToday()[0]||readPage):readPage)+')','و'],['audio','استماع','♫'],['hifz','اختبر حفظك','؟'],['hifzLog','سجل الحفظ','★']]],
 ['الحديث',[['hadith','الأحاديث','٥'],['sec:nawawi','الأربعون النووية','ح'],['riyad','رياض الصالحين','ر']]],
 ['التعلّم',[['sec:fard','فرض العين','١'],['sec:seerah','السيرة النبوية','٢'],['sec:sahaba','قصص الصحابة','٣']]],
 ['قصص وأذكار',[['sec:qisas','قصص وعبر من القرآن','٦'],['sec:adhkar','الأذكار والدعاء','٧'],['adhkarScreen','أذكار الصباح والمساء','☀']]],
 ['تزكية',[['tazkiya','تزكية','٩'],['seerahvid','السيرة النبوية — فيديو','س']]],
 ['اسأل',[['ask','اسأل في محتوى التطبيق','؟']]],
 ['فتوى',[['fatwa','فتوى — من مواقع العلماء','ف']]],
 ['الصلاة',[['prayer','مواقيت الصلاة','٨'],['prayerAlert','تنبيه الصلاة','🔔'],['reminders','تذكيرات','⏰'],['prayerSet','إعدادات المواقيت','⚙']]],
 ['عن التطبيق',[['settings','الإعدادات','⚙'],['sources','المصادر','م']]]
];
function currentTarget(){
 const id=view.id;
 if(id==='home'||id==='tour')return 'home';
 if(id==='roadmap')return 'roadmap';
 if(id.indexOf('mut')===0)return 'quran';
 if(id==='section'||id==='unit'||id==='lesson'||id==='quiz'||id==='passed')return 'sec:'+view.key;
 if(id==='riyad'||id==='riyadb'||id==='riyadc'||id==='riyadh'||id==='riyads')return 'riyad';
 if(id==='tafsir'||id==='meanings'||id==='read'||id==='audio'||id==='quran'||id==='jump')return id==='jump'?'read':id;
 if(id==='prayer'||id==='prayerAlert'||id==='reminders'||id==='prayerSet'||id==='sources'||id==='settings')return id;
 if(id==='friends'||id==='chat'||id==='challenge')return 'friends';
 if(id==='tazkiya')return 'tazkiya';
 if(id==='seerahvid'||id==='watch')return 'seerahvid';
 if(id==='hadith')return 'hadith';
 if(id==='fatwa')return 'fatwa';
 return '';
}
function buildDrawer(){
 if(!drawerNav)return;
 const cur=currentTarget();
 drawerNav.innerHTML=DRAWER.map(([title,items],gi)=>
  (gi?`<div class="drawer-sep"></div>`:'')+
  (title?`<p class="drawer-group">${escape(title)}</p>`:'')+
  items.map(([target,label,sym])=>`<button type="button" class="drawer-item" data-target="${target}" ${target===cur?'aria-current="true"':''}><span class="sym" aria-hidden="true">${sym}</span><span>${escape(label)}</span></button>`).join('')
 ).join('');
 drawerNav.insertAdjacentHTML('beforeend','<div class="drawer-sep"></div><p class="drawer-group">الإصدار '+APPVER+' · نسخة '+APPPF()+'</p>');
 Array.prototype.forEach.call(drawerNav.querySelectorAll('[data-target]'),el=>el.onclick=()=>{
  const t=el.getAttribute('data-target');closeDrawer();
  if(t.indexOf('sec:')===0){const k=t.slice(4);if(secs[k])go({id:'section',key:k});}
  else if(t==='home'){historyLocal.length=0;replace({id:'home'});}
  else if(t==='roadmap'){go({id:'roadmap'});}
  else if(t==='riyad')go({id:'riyad',b:1,c:1});
  else go({id:t});
 });
}
function openDrawer(){
 if(!drawerEl)return;
 buildDrawer();
 drawerEl.classList.add('open');drawerEl.setAttribute('aria-hidden','false');
 scrimEl.hidden=false;menuBtn.setAttribute('aria-expanded','true');
 try{drawerEl.focus();}catch(e){}
}
function closeDrawer(){
 if(!drawerEl)return;
 drawerEl.classList.remove('open');drawerEl.setAttribute('aria-hidden','true');
 scrimEl.hidden=true;menuBtn.setAttribute('aria-expanded','false');
}
if(menuBtn)menuBtn.onclick=()=>{if(drawerEl.classList.contains('open'))closeDrawer();else openDrawer();};
if(scrimEl)scrimEl.onclick=closeDrawer;
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer();});
document.addEventListener('pointerdown',e=>{
 const t=e.target.closest('button,.nav-card,.choice,.drawer-item,[data-open]');
 if(!t||t.disabled)return;
 const r=t.getBoundingClientRect(), size=Math.max(r.width,r.height)*1.15;
 const sp=document.createElement('span');
 sp.className='ripple';
 sp.style.width=sp.style.height=size+'px';
 sp.style.left=(e.clientX-r.left-size/2)+'px';
 sp.style.top=(e.clientY-r.top-size/2)+'px';
 t.appendChild(sp);
 sp.addEventListener('animationend',()=>sp.remove());
},{passive:true});
const prevBack=window.appBack;
window.appBack=function(){if(drawerEl&&drawerEl.classList.contains('open')){closeDrawer();return true;}return prevBack();};

/* ==================== قسم المتشابهات ==================== */
const MUT={ok:false,byKey:{},rel:{},sv:{},sc:{},pairs:[],clusters:[],clByKey:{}};
function mutInit(){
 if(MUT.ok||!window.mutPairs)return;
 const ps=window.mutPairs;
 vs.forEach(v=>{const p=v[0].split(':');const o={k:v[0],s:+p[0],a:+p[1],p:v[1],j:v[2],t:v[3]};MUT.byKey[v[0]]=o;(MUT.sv[o.s]=MUT.sv[o.s]||[]).push(v[0]);});
 ps.forEach(p=>{const ka=p[0],kb=p[1],r=p[2],t=p[3];
  (MUT.rel[ka]=MUT.rel[ka]||[]).push({o:kb,r:r,t:t});
  (MUT.rel[kb]=MUT.rel[kb]||[]).push({o:ka,r:r,t:t});
  const ca=MUT.sc[+ka.split(':')[0]]=MUT.sc[+ka.split(':')[0]]||{a:0,b:0};
  const cb=MUT.sc[+kb.split(':')[0]]=MUT.sc[+kb.split(':')[0]]||{a:0,b:0};
  if(t===1){ca.a++;cb.a++;}else{ca.b++;cb.b++;}
 });
 MUT.pairs=ps;
 MUT.clusters=window.mutClusters||[];
 MUT.clusters.forEach((cl,ci)=>cl.forEach(k=>{(MUT.clByKey[k]=MUT.clByKey[k]||[]).push(ci);}));
 MUT.ok=true;
}
const MSRS='mut:srs',MSTAT='mut:stats',MHIST='mut:hist',MERR='mut:errs',MFONT='mut:font';
function mutSrs(){return get(MSRS,{});}
function mutStats(){return get(MSTAT,{});}
function mutHist(){return get(MHIST,[]);}
function mutErrs(){return get(MERR,[]);}
function mutDue(){const now=Date.now(),s=mutSrs();return Object.keys(s).filter(k=>!s[k].due||s[k].due<=now);}
function mutMastery(){const st=mutStats();let c=0,w=0;Object.keys(st).forEach(k=>{c+=st[k].c||0;w+=st[k].w||0;});return (c+w)?Math.round(c*100/(c+w)):0;}
function mutFontCls(){const f=+get(MFONT,2);return f>=3?'mf-xl':(f<=1?'mf-sm':'');}
function mutRef(k){const v=MUT.byKey[k];return v?label(v.s)+' '+ar(v.a):k;}
const MMARK=/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DF-\u06E8\u08D3-\u08FF]/g;
function mutNorm(t){t=String(t).replace(MMARK,'');t=t.replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[ؤئء]/g,'');t=t.replace(/[^\u0621-\u064A ]/g,' ');return t.replace(/\s+/g,' ').trim();}
function mutDiff(ka,kb){
 const A=MUT.byKey[ka],B=MUT.byKey[kb];
 const aw=A.t.split(' '),bw=B.t.split(' ');
 const an=aw.map(mutNorm),bn=bw.map(mutNorm);
 const m=an.length,n=bn.length,w=n+1;
 const dp=new Uint16Array((m+1)*w);
 for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)dp[i*w+j]=(an[i]===bn[j])?dp[(i+1)*w+j+1]+1:Math.max(dp[(i+1)*w+j],dp[i*w+j+1]);
 let i=0,j=0;const ma=new Array(m).fill(false),mb=new Array(n).fill(false);
 while(i<m&&j<n){if(an[i]===bn[j]){ma[i]=true;mb[j]=true;i++;j++;}else if(dp[(i+1)*w+j]>=dp[i*w+j+1])i++;else j++;}
 const runs=mask=>{const out=[];let st=-1;for(let x=0;x<mask.length;x++){if(!mask[x]){if(st<0)st=x;}else if(st>=0){out.push([st,x]);st=-1;}}if(st>=0)out.push([st,mask.length]);return out;};
 return {ra:runs(ma),rb:runs(mb),na:ma.filter(x=>!x).length,nb:mb.filter(x=>!x).length};
}
const MDC={};
function mutDiffC(ka,kb){const k=ka+'|'+kb;if(!MDC[k])MDC[k]=mutDiff(ka,kb);return MDC[k];}
function mutPct(ka,kb){const d=mutDiffC(ka,kb);const m=MUT.byKey[ka].t.split(' ').length,n=MUT.byKey[kb].t.split(' ').length;const matched=m-d.na;return Math.max(0,Math.min(100,Math.round(100*matched/Math.max(m,n))));}
function mutAyahHTML(v,ranges,extra){
 const toks=v.t.split(' ');
 const mark=new Array(toks.length).fill(false);
 (ranges||[]).forEach(r=>{for(let i=r[0];i<r[1]&&i<toks.length;i++)mark[i]=true;});
 const groups=[];let cur=null;
 toks.forEach((tk,i)=>{const on=mark[i];if(!cur||cur.on!==on){cur={on:on,tk:[]};groups.push(cur);}cur.tk.push(tk);});
 const body=groups.map(g=>g.on?'<span class="mdiff">'+escape(g.tk.join(' '))+'</span>':escape(g.tk.join(' '))).join(' ');
 return '<p class="ayah '+mutFontCls()+(extra?' '+extra:'')+'">'+body+'</p>';
}
const mutRow=(title,sub,act,icon)=>`<button type="button" class="nav-card" data-mut="${act}"><span class="symbol" aria-hidden="true">${icon}</span><span class="card-text"><strong>${escape(title)}</strong>${sub?`<small>${escape(sub)}</small>`:''}</span><span class="chevron" aria-hidden="true">‹</span></button>`;
const MUTNAV={mutReview:'mutReview',mutSurahs:'mutSurahs',mutQuiz:'mutQuiz',mutSearch:'mutSearch',mutProgress:'mutProgress'};

function mutHomeHTML(){
 const strong=MUT.pairs.filter(p=>p[3]===1).length;
 const srs=Object.keys(mutSrs()).length,due=mutDue().length;
 return intro('قسم القرآن','المتشابهات','الآيات المتشابهة لفظًا، مقارنةً جنب بعض والفروق مظللة.')
 +`<div class="notice">تنويه: كل زوج هنا <strong>مقترح آليًا</strong>، محسوب بمقارنة نص الآيات ببعضها، ومش منقول من كتب المتشابهات. المرجع الحقيقي كتب المتشابهات المعتمدة، فكل زوج محتاج مراجعتك قبل ما تعتمد عليه.</div>`
 +`<div class="mstat"><div><b>${ar(strong)}</b><span>زوج متشابه</span></div><div><b>${ar(srs)}</b><span>آية في المراجعة</span></div><div><b>${ar(mutMastery())}٪</b><span>الإتقان</span></div></div>`
 +`<div class="stack">`
 +mutRow('مراجعة مستحقة',ar(due)+' آية مستحقة','nav:mutReview','↻')
 +mutRow('مجلدات السور','١١٤ سورة بترتيب المصحف','nav:mutSurahs','▤')
 +mutRow('اختبر نفسك','١٠ أسئلة من الأزواج المحسوبة','nav:mutQuiz','✎')
 +mutRow('بحث في المصحف','بالكلمات أو بالصفحة أو بالجزء','nav:mutSearch','⌕')
 +mutRow('تقدمي','إتقان السور وسجل الأخطاء','nav:mutProgress','▮')
 +`</div><div class="action-row">${button('mutSet','إعدادات المتشابهات','secondary')}</div>`;
}
function mutSurahRows(q){
 const nq=mutNorm(q||'');const num=String(q||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
 let out='';
 for(let s=1;s<=114;s++){
  const nm=label(s),c=MUT.sc[s]||{a:0,b:0};
  if(nq&&!(mutNorm(nm).indexOf(nq)>=0||String(s)===num))continue;
  out+=mutRow(nm,ar(c.a)+' قوي · '+ar(c.a+c.b)+' إجمالي','surah:'+s,ar(s));
 }
 return out||'<p class="muted">لا نتائج.</p>';
}
function mutSurahsHTML(){
 return intro('المتشابهات','السور','١١٤ سورة. اختار سورة تشوف متشابهاتها جواها ومع السور التانية.')
 +`<div class="field"><label for="mutSq">ابحث باسم السورة أو رقمها</label><input id="mutSq" autocomplete="off" placeholder="مثال: البقرة أو ٢"></div>`
 +`<div id="mutSlist" class="stack">${mutSurahRows('')}</div>`;
}
function mutSurahHTML(n,tab){
 n=+n;tab=tab||'w';
 const within=[],across=[],same=[];
 (MUT.sv[n]||[]).forEach(ka=>{
  (MUT.rel[ka]||[]).forEach(r=>{if(r.t!==1)return;
   const sb=+r.o.split(':')[0];
   if(sb===n&&+r.o.split(':')[1]>+ka.split(':')[1])within.push({ka:ka,kb:r.o,r:r.r});
   if(sb!==n)across.push({ka:ka,kb:r.o,r:r.r});
  });
  if(MUT.clByKey[ka])same.push(ka);
 });
 const seg=`<div class="mseg">${[['w','داخل السورة',within.length],['a','مع سور أخرى',across.length],['s','متطابقة',same.length],['m','خريطة',''],['all','كل الآيات','']].map(t=>`<button type="button" data-mut="tab:${t[0]}" aria-pressed="${tab===t[0]}">${t[1]}${t[2]===''?'':' ('+ar(t[2])+')'}</button>`).join('')}</div>`;
 const pairCard=x=>`<button type="button" class="mcard" data-mut="cmp:${x.ka}|${x.kb}">${mutAyahHTML(MUT.byKey[x.ka])}<span class="mchip auto">مقترح آليًا</span><span class="mchip">شبيه: ${escape(mutRef(x.kb))} · ${ar(mutPct(x.ka,x.kb))}٪</span></button>`;
 let body='';
 if(tab==='w')body=within.length?within.map(pairCard).join(''):'<div class="panel"><p class="muted">مفيش تشابه قوي بين آيات السورة نفسها في البيانات المحسوبة. جرّب تاب «مع سور أخرى».</p></div>';
 if(tab==='a')body=across.length?across.slice(0,80).map(pairCard).join(''):'<div class="panel"><p class="muted">مفيش تشابه محسوب مع سور أخرى.</p></div>';
 if(tab==='s'){
  const seen={};
  body=same.filter(k=>{const ci=MUT.clByKey[k][0];if(seen[ci])return false;seen[ci]=1;return true;}).map(k=>{
   const cl=MUT.clusters[MUT.clByKey[k][0]];
   return `<div class="mcard">${mutAyahHTML(MUT.byKey[k])}<span class="mchip">نصها متكرر في ${ar(cl.length)} مواضع</span><p class="source">${cl.map(x=>escape(mutRef(x))).join(' · ')}</p></div>`;
  }).join('')||'<div class="panel"><p class="muted">مفيش تكرار مطابق جوه السورة.</p></div>';
 }
 if(tab==='all')body=(MUT.sv[n]||[]).map(k=>{const c=(MUT.rel[k]||[]).filter(r=>r.t===1).length;
  return `<button type="button" class="mcard" data-mut="verse:${k}">${mutAyahHTML(MUT.byKey[k])}${c?`<span class="mchip">${ar(c)} متشابه</span>`:'<span class="mchip">مفيش متشابه</span>'}</button>`;}).join('');
 if(tab==='m')body=`<div class="mmap">${mutMapSVG(n)}</div><p class="source">اليمين: متشابهات داخل السورة · الشمال: مع سور أخرى · الرقم نسبة التشابه.</p>`;
 const first=(MUT.sv[n]||[])[0];
 const sub=first?`${ar((MUT.sv[n]||[]).length)} آية · صفحة ${ar(MUT.byKey[first].p)}`:'';
 return intro('المتشابهات',escape(label(n)),sub)+seg+body
  +`<div class="action-row">${button('mutPdf','تصدير متشابهات السورة PDF','secondary')}</div>`;
}
function mutMapSVG(n){
 const items=[],seen={};
 (MUT.sv[n]||[]).forEach(ka=>{(MUT.rel[ka]||[]).forEach(r=>{if(r.t!==1)return;
  const key=ka+'|'+r.o;if(seen[key])return;seen[key]=1;
  items.push({ka:ka,kb:r.o,r:r.r,same:+r.o.split(':')[0]===n});});});
 const list=items.slice(0,40);
 const W=360,H=96+list.length*42,W2=W/2;
 let s=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="خريطة متشابهات ${escape(label(n))}">`;
 if(list.length){
  s+=`<line class="ln" x1="${W2}" y1="60" x2="${W2}" y2="${H-18}"/>`;
  s+=`<rect class="n0" x="${W2-70}" y="22" width="140" height="34" rx="10"/><text class="tg" x="${W2}" y="44" text-anchor="middle">${escape(label(n))}</text>`;
  list.forEach((it,k)=>{const y=96+k*42,right=it.same,bx=right?W2+14:12,bw=W2-26;
   s+=`<path class="ln" d="M${W2} ${y-14} H${right?bx:bx+bw}"/>`;
   s+=`<rect class="n1" x="${bx}" y="${y-15}" width="${bw}" height="30" rx="9"/>`;
   s+=`<text class="t1" x="${bx+bw-7}" y="${y+3}" text-anchor="end">${escape(mutRef(it.kb))} · ${ar(mutPct(it.ka,it.kb))}٪</text>`;});
 }
 return s+'</svg>';
}
function mutCompareHTML(ka,kb){
 const A=MUT.byKey[ka],B=MUT.byKey[kb];
 if(!A||!B)return intro('المتشابهات','غير متاح','الآيتان مش موجودتين.');
 const d=mutDiff(ka,kb);
 const rel=(MUT.rel[ka]||[]).find(r=>r.o===kb)||{r:0};
 return intro('المقارنة',escape(mutRef(ka))+' ↔ '+escape(mutRef(kb)),'الكلمات المختلفة مظللة.')
 +`<div class="mcard"><span class="mchip auto">مقترح آليًا</span><span class="mchip">تشابه ${ar(mutPct(ka,kb))}٪</span><span class="mchip">${ar(d.na)} كلمة مختلفة</span>${mutAyahHTML(A,d.ra,'mbig')}<p class="source">${escape(mutRef(ka))} · صفحة ${ar(A.p)} · الجزء ${ar(A.j)}</p></div>`
 +`<div class="mcard">${mutAyahHTML(B,d.rb,'mbig')}<p class="source">${escape(mutRef(kb))} · صفحة ${ar(B.p)} · الجزء ${ar(B.j)}</p></div>`
 +`<div class="action-row">${button('mutOk','حفظتها','primary')}${button('mutNo','أخطأت','secondary')}</div>`
 +`<p class="source">الفرق محسوب من نص الآيتين نفسه بعد تجاهل التشكيل ورسم الألف والهمزة، ومش منقول من كتاب.</p>`;
}
function mutVerseHTML(k){
 const v=MUT.byKey[k];
 if(!v)return intro('المتشابهات','غير متاح','الآية مش موجودة.');
 const rs=(MUT.rel[k]||[]).filter(r=>r.t===1);
 const cl=MUT.clByKey[k]?MUT.clusters[MUT.clByKey[k][0]]:null;
 return intro('الآية',escape(mutRef(k)),'صفحة '+ar(v.p)+' · الجزء '+ar(v.j))
 +`<div class="mcard">${mutAyahHTML(v,null,'mbig')}</div>`
 +(cl?`<div class="mcard"><span class="mchip">نصها متكرر في ${ar(cl.length)} مواضع</span><p class="source">${cl.map(x=>escape(mutRef(x))).join(' · ')}</p></div>`:'')
 +(rs.length?rs.map(r=>`<button type="button" class="mcard" data-mut="cmp:${k}|${r.o}">${mutAyahHTML(MUT.byKey[r.o])}<span class="mchip auto">مقترح آليًا</span><span class="mchip">${escape(mutRef(r.o))} · ${ar(mutPct(k,r.o))}٪</span></button>`).join('')
   :'<div class="panel"><p class="muted">مفيش متشابهات محسوبة للآية دي.</p></div>');
}
function mutSearchHTML(mode){
 mode=mode||'text';
 const seg=`<div class="mseg">${[['text','بالكلمات'],['page','بالصفحة'],['juz','بالجزء']].map(m=>`<button type="button" data-mut="smode:${m[0]}" aria-pressed="${mode===m[0]}">${m[1]}</button>`).join('')}</div>`;
 return intro('المتشابهات','بحث في المصحف',mode==='text'?'اكتب كلمة أو جملة، البحث بيتجاهل التشكيل ورسم الألف والهمزة.':'اكتب الرقم للوصول لآيات الصفحة أو الجزء.')
 +seg+`<div class="field"><label for="mutQ">${mode==='text'?'الكلمة أو الجملة':(mode==='page'?'رقم الصفحة من ١ إلى ٦٠٤':'رقم الجزء من ١ إلى ٣٠')}</label><input id="mutQ" autocomplete="off" ${mode==='text'?'':'inputmode="numeric"'} placeholder="${mode==='text'?'مثال: الرحمن':'مثال: ٢'}" ></div><div id="mutRes"></div>`;
}
function mutResultsHTML(mode,raw){
 raw=String(raw||'').trim();
 if(!raw)return '';
 if(mode==='text'){
  const q=mutNorm(raw);if(!q)return '';
  const words=q.split(' ').filter(Boolean);const hits=[];
  for(let i=0;i<vs.length&&hits.length<60;i++){const t=mutNorm(vs[i][3]);
   if(t.indexOf(q)>=0&&words.every(w=>t.split(' ').some(x=>x.indexOf(w)>=0)))hits.push(vs[i][0]);}
  return `<p class="stepcount">${ar(hits.length)}${hits.length>=60?'+':''} نتيجة</p>`+(hits.length?hits.map(k=>{const c=(MUT.rel[k]||[]).filter(r=>r.t===1).length;
   return `<button type="button" class="mcard" data-mut="verse:${k}">${mutAyahHTML(MUT.byKey[k])}${c?`<span class="mchip">${ar(c)} متشابه</span>`:''}</button>`;}).join(''):'<div class="panel"><p class="muted">لا نتائج. جرّب كلمات أقل أو من غير تشكيل.</p></div>');
 }
 const num=parseInt(String(raw).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)),10);
 if(!num)return '';
 const field=mode==='page'?1:2;const hits=[];
 vs.forEach(v=>{if(v[field]===num)hits.push(v[0]);});
 return `<p class="stepcount">${mode==='page'?'صفحة':'جزء'} ${ar(num)} · ${ar(hits.length)} آية</p>`+(hits.length?hits.map(k=>`<button type="button" class="mcard" data-mut="verse:${k}">${mutAyahHTML(MUT.byKey[k])}</button>`).join(''):'<div class="panel"><p class="muted">مفيش آيات بالرقم ده.</p></div>');
}
let MQ={items:[],i:0,correct:0,type:'',answered:false};
function mutQuizHTML(){
 const last=mutHist()[0];
 const types=[['fill','أكمل الفراغ','تتحذف الكلمة المختلفة وتختار الصح'],['pick','اختار الآية الصحيحة','آيتان متشابهتان، واحدة بس من السورة المطلوبة'],['pos','حدّد السورة','آية من بين أربع سور']];
 return intro('المتشابهات','اختبر نفسك','١٠ أسئلة بتتبني من الأزواج المحسوبة. أخطاؤك بتدخل المراجعة على طول.')
 +(last?`<div class="mcard"><span class="mchip">آخر اختبار: ${ar(last.correct)}/${ar(last.total)}</span><span class="mchip">${escape(last.type)}</span></div>`:'')
 +`<div class="stack">${types.map(t=>mutRow(t[1],t[2],'quiz:'+t[0],'✎')).join('')}</div>`
 +`<div class="panel selector"><div><label for="mutScope">نطاق الاختبار</label><select id="mutScope"><option value="0">كل السور</option>${Array.from({length:114},(_,i)=>`<option value="${i+1}">${escape(label(i+1))}</option>`).join('')}</select></div></div>`;
}
function mutStartQuiz(type){
 const el=document.getElementById('mutScope');const scope=el?+el.value:0;
 const pool=MUT.pairs.filter(p=>p[3]===1&&(scope===0||+p[0].split(':')[0]===scope||+p[1].split(':')[0]===scope));
 if(pool.length<4){mutToast('مفيش بيانات كافية في السورة دي');return;}
 const items=[];
 for(let k=0;k<400&&items.length<10;k++){
  const p=pool[Math.floor(Math.random()*pool.length)];
  const it=mutBuildQ(type,p);
  if(it&&!items.some(x=>x.a===it.a&&x.b===it.b))items.push(it);
 }
 if(!items.length){mutToast('ما قدرناش نبني أسئلة');return;}
 MQ={items:items,i:0,correct:0,type:{fill:'أكمل الفراغ',pick:'اختر الآية',pos:'حدّد السورة'}[type],answered:false};
 go({id:'mutRun'});
}
function mutBuildQ(type,p){
 const A=MUT.byKey[p[0]],B=MUT.byKey[p[1]];
 if(type==='fill'){
  const d=mutDiff(p[0],p[1]);
  if(!d.ra.length)return null;
  const r=d.ra[0],toks=A.t.split(' '),seg=toks.slice(r[0],Math.min(r[1],r[0]+3));
  if(!seg.length)return null;
  const blank=toks.map((t,i)=>i>=r[0]&&i<r[0]+seg.length?'…':t).join(' ');
  const bt=B.t.split(' ');const bseg=(d.rb[0]?bt.slice(d.rb[0][0],Math.min(d.rb[0][1],d.rb[0][0]+seg.length)).join(' '):'');
  const opts=[seg.join(' ')];if(bseg&&bseg!==opts[0])opts.push(bseg);
  let guard=0;
  while(opts.length<4&&guard++<120){const q=MUT.pairs[Math.floor(Math.random()*MUT.pairs.length)];const t=MUT.byKey[q[0]].t.split(' ');if(t.length<3)continue;const st=Math.floor(Math.random()*(t.length-2));const w=t.slice(st,st+2).join(' ');if(opts.indexOf(w)<0)opts.push(w);}
  if(opts.length<4)return null;
  return {type:type,a:p[0],b:p[1],prompt:'أكمل الآية من '+mutRef(p[0]),text:blank,opts:mutShuffle(opts),ans:seg.join(' ')};
 }
 if(type==='pick'){
  const ans=Math.random()<0.5?A:B,other=ans===A?B:A;
  return {type:type,a:p[0],b:p[1],prompt:'أي الآيتين من سورة '+label(ans.s)+'؟',opts:mutShuffle([ans.t,other.t]),ans:ans.t,show:'pick'};
 }
 if(type==='pos'){
  const set={};set[A.s]=1;const opts=[A.s];
  let guard=0;while(opts.length<4&&guard++<200){const s=1+Math.floor(Math.random()*114);if(!set[s]){set[s]=1;opts.push(s);}}
  return {type:type,a:p[0],b:p[1],prompt:'من أي سورة الآية دي؟',text:A.t,opts:mutShuffle(opts.map(s=>label(s))),ans:label(A.s)};
 }
 return null;
}
function mutShuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=a[i];a[i]=a[j];a[j]=t;}return a;}
function mutRunHTML(){
 if(!MQ.items.length)return intro('الاختبار','مفيش أسئلة','ابدأ اختبار جديد من قسم المتشابهات.');
 const it=MQ.items[MQ.i];
 const pct=Math.round(MQ.i*100/MQ.items.length);
 return intro('سؤال '+ar(MQ.i+1)+' من '+ar(MQ.items.length),escape(MQ.type),'')
 +`<progress class="range" aria-label="تقدّم الاختبار" max="${MQ.items.length}" value="${MQ.i}"></progress>`
 +`<div class="mcard"><p class="mhead">${escape(it.prompt)}</p>`
 +(it.text?mutAyahHTML({t:it.text}):'')
 +(it.show?`<div class="mpick">${mutAyahHTML({t:it.opts[0]})}${mutAyahHTML({t:it.opts[1]})}</div>`:'')
 +`</div><div class="stack" id="mutOpts">${it.opts.map((o,k)=>`<button type="button" class="choice mutopt" data-mut="opt:${k}">${it.type==='pick'?`<span class="ayah">${escape(o)}</span>`:escape(o)}</button>`).join('')}</div><div id="mutFb"></div>`;
}
function mutAnswer(k){
 if(MQ.answered)return;
 const it=MQ.items[MQ.i];const ok=it.opts[k]===it.ans;
 MQ.answered=true;if(ok)MQ.correct++;
 const btns=app.querySelectorAll('#mutOpts .mutopt');
 Array.prototype.forEach.call(btns,(b,i)=>{b.disabled=true;if(it.opts[i]===it.ans)b.classList.add('ok');else if(i===k)b.classList.add('bad');});
 mutGrade(it.a,it.b,ok);
 const last=MQ.i>=MQ.items.length-1;
 const fb=document.getElementById('mutFb');
 if(fb)fb.innerHTML=`<div class="mcard"><p class="${ok?'mok':'mbad'}">${ok?'صح':'الصح: '+escape(it.ans)}</p>${button('mutNext',last?'النتيجة':'السؤال التالي','primary')}</div>`;
}
function mutNext(){
 MQ.answered=false;
 if(MQ.i>=MQ.items.length-1){
  const h=mutHist();h.unshift({ts:Date.now(),correct:MQ.correct,total:MQ.items.length,type:MQ.type});put(MHIST,h.slice(0,30));
  go({id:'mutResult'});
  return;
 }
 MQ.i++;render(false);window.scrollTo(0,0);
}
function mutResultHTML(){
 const h=mutHist()[0];
 if(!h)return intro('النتيجة','مفيش نتيجة','اعمل اختبار الأول.');
 const pct=Math.round(h.correct*100/h.total);
 const msg=pct>=90?'ما شاء الله، إتقان':pct>=70?'كويس، واصل المراجعة':pct>=50?'محتاج مراجعة':'ابدأ بمراجعة السورة';
 return intro('النتيجة',escape(h.type),'')
 +`<div class="mcard mcenter"><b class="mpct">${ar(pct)}٪</b><p class="source">${ar(h.correct)} من ${ar(h.total)}</p><p>${msg}</p></div>`
 +`<div class="action-row">${button('mutCopy','انسخ النتيجة','secondary')}${button('mutAgain','اختبار تاني','primary')}</div>`;
}
function mutReviewHTML(){
 const due=mutDue().filter(k=>MUT.byKey[k]&&(MUT.rel[k]||[]).some(r=>r.t===1)).slice(0,12);
 if(!due.length)return intro('المراجعة','مفيش حاجة مستحقة دلوقتي','كل آياتك المستحقة خلصت. لما تختبر أو تحفظ آية، هترجع هنا في وقتها.')
  +`<div class="action-row">${button('mutQuick','مراجعة سريعة','primary')}${button('mutBack','رجوع للمتشابهات','secondary')}</div>`;
 const cards=due.map(k=>{
  const r=(MUT.rel[k]||[]).find(x=>x.t===1);const p=k,b=r.o;const d=mutDiff(p,b);
  return `<div class="mcard"><span class="mchip">${escape(mutRef(p))}</span><span class="mchip auto">مقترح آليًا</span>${mutAyahHTML(MUT.byKey[p],d.ra,'mbig')}<p class="source">الشبيه: ${escape(mutRef(b))}</p>${mutAyahHTML(MUT.byKey[b],d.rb)}<div class="action-row"><button type="button" class="primary" data-mut="rg:${p}:${b}:1">حفظتها</button><button type="button" class="secondary" data-mut="rg:${p}:${b}:0">أخطأت</button></div></div>`;
 }).join('');
 return intro('المراجعة',ar(due.length)+' آية مستحقة','راجع الفرق، وبعدها قول حفظتها ولا أخطأت.')+cards;
}
function mutProgressHTML(){
 const st=mutStats();
 const rows=Object.keys(st).map(s=>({s:+s,t:(st[s].c||0)+(st[s].w||0),c:st[s].c||0})).filter(x=>x.t>0)
  .map(x=>({n:label(x.s),t:x.t,pct:Math.round(x.c*100/x.t)})).sort((a,b)=>b.t-a.t).slice(0,20);
 const errs=mutErrs().slice(0,12).map(e=>`<div class="mcard"><span class="mchip">${escape(mutRef(e.v))}</span><p class="source">${new Date(e.ts).toLocaleDateString('ar-EG')}</p></div>`).join('');
 const hist=mutHist().slice(0,8).map(h=>`<div class="mcard"><span class="mchip">${ar(Math.round(h.correct*100/h.total))}٪</span><p class="source">${escape(h.type||'اختبار')} · ${ar(h.correct)}/${ar(h.total)} · ${new Date(h.ts).toLocaleDateString('ar-EG')}</p></div>`).join('');
 return intro('تقدمي','إتقانك وأخطاؤك','')
 +`<div class="mstat"><div><b>${ar(Object.keys(mutSrs()).length)}</b><span>آية في المراجعة</span></div><div><b>${ar(mutMastery())}٪</b><span>الإتقان</span></div><div><b>${ar(mutErrs().length)}</b><span>أخطاء مسجلة</span></div></div>`
 +`<h2 class="msec">إتقان السور</h2>`+(rows.length?rows.map(r=>`<div class="mcard"><div class="msplit"><span>${escape(r.n)}</span><b>${ar(r.pct)}٪</b></div><progress class="range" aria-label="إتقان ${escape(r.n)}" max="${r.t}" value="${Math.round(r.t*r.pct/100)}"></progress><p class="source">${ar(r.t)} محاولة</p></div>`).join(''):'<p class="muted">ابدأ اختبار أو راجع آية عشان تظهر أرقامك.</p>')
 +`<h2 class="msec">سجل الأخطاء</h2>`+(errs||'<p class="muted">مفيش أخطاء مسجلة.</p>')
 +`<h2 class="msec">سجل الاختبارات</h2>`+(hist||'<p class="muted">مفيش اختبارات لسه.</p>');
}
function mutSettingsHTML(){
 const f=+get(MFONT,2),on=!!(window.NativeTools&&NativeTools.reminderOn&&NativeTools.reminderOn());
 return intro('إعدادات المتشابهات','الخط والتذكير','')
 +`<div class="mcard"><h2>حجم خط الآيات</h2><div class="mseg">${[[1,'صغير'],[2,'متوسط'],[3,'كبير']].map(x=>`<button type="button" data-mut="font:${x[0]}" aria-pressed="${f===x[0]}">${x[1]}</button>`).join('')}</div><p class="ayah ${f>=3?'mf-xl':(f<=1?'mf-sm':'')}">إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا</p></div>`
 +`<div class="mcard"><h2>تذكير المراجعة اليومي</h2><p class="source">إشعار واحد في اليوم على قناة «مراجعة القرآن». مقفول لحد ما تفعّله.</p><div class="action-row">${button('mutRem',on?'إيقاف التذكير':'تفعيل التذكير',on?'secondary':'primary')}</div><p id="mutRemMsg" class="source"></p></div>`
 +`<div class="mcard"><h2>عن البيانات</h2><p class="source">النص القرآني كامل (٦٢٣٦ آية) بالرسم العثماني، والصفحات والأجزاء من مشروع تنزيل. الأزواج مستخرجة آليًا بمقارنة نص كل آية بغيرها، مش منقولة من كتب المتشابهات، والمرجع الحقيقي كتب المتشابهات. الفرق بين الآيتين بيتحسب من نصهما نفسه بعد تجاهل التشكيل ورسم الألف والهمزة.</p></div>`
 +`<div class="action-row">${button('mutReset','تصفير تقدم المتشابهات','secondary')}</div>`;
}
function mutToast(msg){
 let t=document.getElementById('mutToast');
 if(!t){t=document.createElement('div');t.id='mutToast';t.className='mut-toast';document.body.appendChild(t);}
 t.textContent=msg;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),1900);
}
function mutGrade(ka,kb,ok){
 const now=Date.now(),s=mutSrs();
 [ka,kb].forEach(k=>{
  const r=s[k]||{n:0,iv:0,ef:2.3};
  if(ok){r.n=(r.n||0)+1;r.iv=r.iv?Math.min(180,Math.round(r.iv*(r.ef||2.3))):1;r.due=now+r.iv*86400000;r.ef=Math.min(2.8,(r.ef||2.3)+0.05);}
  else{r.n=0;r.iv=0;r.ef=Math.max(1.3,(r.ef||2.3)-0.2);r.due=now+600000;const e=mutErrs();e.unshift({v:k,ts:now});put(MERR,e.slice(0,300));}
  s[k]=r;
 });
 put(MSRS,s);
 const st=mutStats();
 [ka,kb].forEach(k=>{const su=+k.split(':')[0];const x=st[su]=st[su]||{c:0,w:0};if(ok)x.c++;else x.w++;});
 put(MSTAT,st);
 mutToast(ok?'تم ✓ هترجع بعد فترة أطول':'اتسجلت، هترجع قريب');
}
function mutPrintHTML(n){
 const ps=MUT.pairs.filter(p=>p[3]===1&&(+p[0].split(':')[0]===n||+p[1].split(':')[0]===n));
 return `<div class="print-head"><h1>متشابهات سورة ${escape(label(n))}</h1><p>${ar(ps.length)} زوج · الرسم العثماني · كل زوج مقترح آليًا وليس منقولًا من كتب المتشابهات</p></div>`
 +(ps.length?ps.map(p=>{const d=mutDiff(p[0],p[1]);
  return `<article class="print-pair">${mutAyahHTML(MUT.byKey[p[0]],d.ra)}<p class="print-ref">${escape(mutRef(p[0]))}</p>${mutAyahHTML(MUT.byKey[p[1]],d.rb)}<p class="print-ref">${escape(mutRef(p[1]))}</p><p class="print-ref">تشابه ${ar(mutPct(p[0],p[1]))}٪ · مقترح آليًا</p></article>`;}).join(''):'<p>مفيش متشابهات محسوبة للسورة دي.</p>')
 +`<div class="action-row print-hide">${button('mutPrintBack','رجوع','secondary')}</div>`;
}
function mutBind(){
 Array.prototype.forEach.call(app.querySelectorAll('[data-mut]'),el=>{el.onclick=()=>{
  const raw=el.getAttribute('data-mut'),p=raw.split(':'),act=p[0],arg=p.slice(1).join(':');
  if(act==='nav')go({id:MUTNAV[arg]||'mut'});
  else if(act==='surah')go({id:'mutSurah',n:+arg,t:'w'});
  else if(act==='tab')go({id:'mutSurah',n:view.n,t:arg});
  else if(act==='cmp'){const ab=arg.split('|');go({id:'mutCompare',a:ab[0],b:ab[1]});}
  else if(act==='verse')go({id:'mutVerse',k:arg});
  else if(act==='quiz')mutStartQuiz(arg);
  else if(act==='opt')mutAnswer(+arg);
  else if(act==='rg'){const q=arg.split(':');mutGrade(q[0]+':'+q[1],q[2]+':'+q[3],q[4]==='1');if(view.id==='mutReview')render(false);}
  else if(act==='smode')go({id:'mutSearch',mode:arg});
  else if(act==='font'){put(MFONT,+arg);render(false);}
 };});
}

/* ==================== اختبر حفظك وسجل الحفظ ==================== */
var HZ_S='hifz:surahs',HZ_SRS='hifz:srs',HZ_HIST='hifz:hist',HZ_JUZ='hifz:juz';
function hzSurahs(){return get(HZ_S,{});}
function hzPool(){
 const m=hzSurahs(),k=Object.keys(m);
 if(k.length)return vs.filter(v=>m[v[1]]);
 const j=+get(HZ_JUZ,0);
 if(j)return vs.filter(v=>v[2]===j);
 return [];
}
let hz={key:'',words:[],hid:[],cur:0,right:0,wrong:0,filled:{},done:false,msg:''};
function hzPick(){
 const pool=hzPool();if(!pool.length)return false;
 const srs=get(HZ_SRS,{}),now=Date.now();
 const due=pool.filter(v=>((srs[v[0]]||{}).d||0)<=now);
 const list=due.length?due:pool;
 const v=list[Math.floor(Math.random()*list.length)];
 hz.key=v[0];hz.words=v[3].split(' ');hz.right=0;hz.wrong=0;hz.filled={};hz.done=false;hz.msg='';
 const n=hz.words.length,hide=Math.max(1,Math.min(5,Math.round(n*0.4))),used={},idx=[];
 let guard=0;
 while(idx.length<hide&&guard++<80){const r=Math.floor(Math.random()*n);if(!used[r]){used[r]=1;idx.push(r);}}
 idx.sort((a,b)=>a-b);hz.hid=idx;hz.cur=0;
 return true;
}
function hzOptions(){
 const w=hz.words[hz.hid[hz.cur]]||'';
 const pool=hzPool(),out=[w];
 let guard=0;
 while(out.length<3&&guard++<120){
  const v=pool[Math.floor(Math.random()*pool.length)];if(!v)break;
  const ws=v[3].split(' ');
  const c=ws[Math.floor(Math.random()*ws.length)];
  if(c&&out.indexOf(c)<0)out.push(c);
 }
 while(out.length<3)out.push('—');
 for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const t=out[i];out[i]=out[j];out[j]=t;}
 return out;
}
function hzAnswer(choice){
 const w=hz.words[hz.hid[hz.cur]];
 if(choice===w){hz.right++;hz.filled[hz.hid[hz.cur]]=1;hz.msg='صح ✓';}
 else{hz.wrong++;hz.filled[hz.hid[hz.cur]]=1;hz.msg='غلط — الصح: '+w;}
 hz.cur++;
 if(hz.cur>=hz.hid.length)hz.done=true;
 if(hz.done){
  const srs=get(HZ_SRS,{}),e=srs[hz.key]||{n:0,d:0};
  const ok=hz.wrong===0;
  e.n=ok?Math.min(6,(e.n||0)+1):0;
  e.d=Date.now()+[0,1,2,4,8,16,32][e.n]*86400000;
  srs[hz.key]=e;put(HZ_SRS,srs);
  const h=get(HZ_HIST,[]);h.unshift({k:hz.key,r:hz.right,w:hz.wrong,t:Date.now()});put(HZ_HIST,h.slice(0,200));
 }
}
function hzHTML(){
 if(!hzPool().length){
  return intro('اختبر حفظك','حدد اللي حفظته الأول','اختار السور اللي حفظتها (أو جزء) من سجل الحفظ، وبعدها التطبيق يخفي كلمات من الآيات ويطلب منك تكمّلها.')+`<div class="action-row">${button('hzLog','افتح سجل الحفظ')}</div>`;
 }
 if(!hz.key||hz.done)hzPick();
 const cur=hz.hid[hz.cur];
 const body=hz.words.map((w,i)=>{
  const h=hz.hid.indexOf(i)>=0,f=hz.filled[i];
  if(!h)return '<span class="hz-w">'+escape(w)+'</span>';
  if(f)return '<span class="hz-w hz-ok">'+escape(w)+'</span>';
  if(i===cur)return '<span class="hz-w hz-cur">؟</span>';
  return '<span class="hz-w hz-blank">…</span>';
 }).join(' ');
 let extra='';
 if(hz.done){
  extra=`<p class="hz-res">خلصت الآية: ${ar(hz.right)} صح${hz.wrong?(' · '+ar(hz.wrong)+' غلط'):''}</p><div class="action-row">${button('hzNext','آية تانية')}${button('hzLog','سجل الحفظ','secondary')}</div>`;
 }else{
  const opts=hzOptions();
  extra=`<div class="hz-opts">${opts.map(o=>`<button type="button" class="hz-opt" data-hzo="${escape(o)}">${escape(o)}</button>`).join('')}</div><p class="hz-msg">${escape(hz.msg||('كمّل الكلمة الناقصة — '+ar(hz.cur+1)+' من '+ar(hz.hid.length)))}</p>`;
 }
 const kk=hz.key.split(':');return intro('اختبر حفظك','سورة '+escape(label(+kk[0]))+' · آية '+ar(+kk[1])+' · '+ar(hz.hid.length)+' كلمة مخفية','الكلمات المخفية بتتغيّر كل مرة. اللي بتغلط فيه بيرجعلك أسرع.')+`<section class="panel hz-panel"><div class="hz-verse">${body}</div></section>`+extra+`<div class="action-row">${button('hzSkip','آية تانية','secondary')}</div>`;
}
function hzLogHTML(){
 const m=hzSurahs(),ks=Object.keys(m),srs=get(HZ_SRS,{}),hist=get(HZ_HIST,[]);
 const juz=+get(HZ_JUZ,0);
 const doneCnt=ks.length;
 let list='';
 if(ks.length){
  list=ks.sort((a,b)=>a-b).map(s=>{
   const total=vs.filter(v=>v[1]==s).length;
   const mastered=vs.filter(v=>v[1]==s&&srs[v[0]]&&srs[v[0]].n>=3).length;
   const pct=total?Math.round(mastered/total*100):0;
   return `<div class="hz-row"><div class="hz-row-t"><strong>${escape(label(s))}</strong><small>${escape(m[s])}</small></div><div class="hz-bar"><span style="width:${pct}%"></span></div><small class="hz-pct">${ar(pct)}٪ من ${ar(total)} آية</small></div>`;
  }).join('');
 }else{
  list=`<p class="source">لسه مفيش سور متعلمة. دوس «علّم سورة» واختار اللي حفظتها.</p>`;
 }
 const recent=hist.slice(0,8).map(h=>`<li><span>${escape(h.k)}</span><span>${ar(h.r)} صح / ${ar(h.w)} غلط</span></li>`).join('');
 return intro('سجل الحفظ','السور اللي حفظتها','كل سورة بتعلّمها بتتسجل بتاريخها، والتقدم بيتحسب من الآيات اللي عدت في «اختبر حفظك».')
 +`<section class="panel"><h2>محفوظاتي (${ar(doneCnt)})</h2>${list}<div class="action-row">${button('hzAdd','علّم سورة')}${button('hzJuz','اختار جزء','secondary')}</div>${juz?`<p class="source">النطاق الحالي كمان: الجزء ${ar(juz)}.</p>`:''}</section>`
 +(recent?`<section class="panel"><h2>آخر المحاولات</h2><ul class="hz-hist">${recent}</ul></section>`:'');
}
function hzAddHTML(){
 const m=hzSurahs();
 const rows=cs.map(c=>{const on=m[c[0]]?' on':'';return `<button type="button" class="hz-sura${on}" data-hzs="${c[0]}">${ar(c[0])}. ${escape(c[1])}${on?' ✓':''}</button>`;}).join('');
 return intro('علّم سورة','اختار السور اللي حفظتها','الضغط بيسجل السورة بتاريخ النهاردة. الضغط تاني بيشيلها.')+`<section class="panel hz-grid">${rows}</section><div class="action-row">${button('hzLog','رجوع للسجل')}</div>`;
}
function hzToggleSura(s){
 const m=hzSurahs();
 if(m[s])delete m[s];else m[s]=dkey();
 put(HZ_S,m);hz.key='';
}

/* ==================== أذكار الصباح والمساء ==================== */
var ADH='adhkar:done';
function adhDoneMap(){const d=get(ADH,{});return d[dkey()]||{};}
function adhTap(id){
 const d=get(ADH,{}),k=dkey(),m=d[k]||{};m[id]=(m[id]||0)+1;d[k]=m;put(ADH,d);try{const _L=window.ADHKAR||[];const _all=_L.length>0&&_L.every(function(a){return (m[a.i]||0)>=(a.r||1);});Score.set('adhkar:'+k,_all?Score.P.adhkar:0,'أذكار');}catch(e){}return m[id];
}
function adhReset(){const d=get(ADH,{});d[dkey()]={};put(ADH,d);}
function adhPhase(){const h=new Date().getHours();if(h>=4&&h<12)return 'morning';if(h>=15&&h<22)return 'evening';return '';}
function adhHTML(){
 const list=window.ADHKAR||[],ph=adhPhase(),done=adhDoneMap();
 const fin=list.filter(a=>(done[a.i]||0)>=(a.r||1)).length;
 const rows=list.map(a=>{
  const c=done[a.i]||0,ok=c>=(a.r||1);
  return `<div class="adh${ok?' done':''}"><p class="adh-t">${escape(a.t)}</p><div class="adh-f"><button type="button" class="adh-c" data-adh="${a.i}">${ok?'✓ تم':'اذكر · '+ar(c)+'/'+ar(a.r||1)}</button></div></div>`;
 }).join('');
 const ttl=ph==='morning'?'أذكار الصباح':ph==='evening'?'أذكار المساء':'أذكار الصباح والمساء';
 const note=ph?'':'وقت الأذكار من بعد الفجر للضحى، ومن بعد العصر للعشاء.';
 return intro('أذكار الصباح والمساء',ttl,'من حصن المسلم. اضغط على الذكر عشان تحسبه، والذكر اللي بيكتمل بيتقفل لحد بكرة. '+(note||''))
  +`<section class="panel"><div class="adh-top"><span>${ar(fin)} من ${ar(list.length)} خلصوا النهاردة</span><button type="button" class="btn secondary" id="adhReset">ابدأ من جديد</button></div></section>`
  +rows;
}

/* ==================== اسأل: شات بحث أوفلاين ==================== */
var ASKH='ask:hist';
var SIDX_EMPTY={d:[],p:{}};
function sidx(){return window.SIDX||SIDX_EMPTY;}
var ASK_PAGE=null,ASK_HNUM=null;
function askHist(){return get(ASKH,[]);}
function askSaveMsg(m){const h=askHist();h.push(m);put(ASKH,h.slice(-120));}
function askClear(){put(ASKH,[]);}
function askNorm(t){
 return String(t||'').replace(/[\u0660-\u0669]/g,d=>String(d.charCodeAt(0)-0x0660)).replace(/[\u06F0-\u06F9]/g,d=>String(d.charCodeAt(0)-0x06F0)).replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g,'')
  .replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
  .replace(/[^\u0621-\u064A0-9]+/g,' ').trim();
}
function askStem(w){
 if(w.length<=2)return w;
 const PRE=['ال','و','ف','ب','ك','ل'],SUF=['ون','ين','ات','ها','هم','ه'];
 for(const p of PRE){if(w.indexOf(p)===0&&w.length-p.length>=3){w=w.slice(p.length);break;}}
 for(const s of SUF){if(w.endsWith(s)&&w.length-s.length>=3){w=w.slice(0,-s.length);break;}}
 return w;
}
function askTokens(q){return askNorm(q).split(' ').filter(w=>w&&!/^\d+$/.test(w)).map(askStem);}
function askDecode(s){
 const out=[];let p=0;
 s.split('.').forEach(x=>{const d=x.charAt(0)==='-'?-parseInt(x.slice(1),16):parseInt(x,16);p+=d;out.push(p);});
 return out;
}
function askPageOf(key){
 if(!ASK_PAGE){
  ASK_PAGE={};
  (MSH.pages||[]).forEach((slots,pi)=>{slots.forEach(sl=>{if(sl&&sl[0]==='a'){for(let i=1;i<sl.length;i++){if(ASK_PAGE[sl[i][0]]==null)ASK_PAGE[sl[i][0]]=pi+1;}}});});
 }
 return ASK_PAGE[key]||0;
}
function askHadithIndex(){
 if(!ASK_HNUM&&window.riyadIndex){
  ASK_HNUM={};
  (window.riyadIndex||[]).forEach(r=>{const n=(r[2]!=null?r[2]:r[1]);ASK_HNUM[String(n)]=r;});
 }
 return ASK_HNUM;
}
function askRefLookup(q){
 const s=askNorm(q).replace(/[^\u0621-\u064A0-9:]+/g,' ').trim();
 let m=s.match(/^(\d{1,3})\s*:?\s*(\d{1,3})$/);
 if(m){const k=(+m[1])+':'+(+m[2]);if(vsKey[k])return {k:'q',ref:k};}
 const nums=s.match(/\d{1,3}/g);
 if(nums){
  for(let i=1;i<=114;i++){
   const nm=askNorm(cs[i-1][1]);
   if(nm&&s.indexOf(nm)>=0){const k=i+':'+(+nums[nums.length-1]);if(vsKey[k])return {k:'q',ref:k};}
  }
  if(nums.length===2){const k=(+nums[0])+':'+(+nums[1]);if(vsKey[k])return {k:'q',ref:k};}
 }
 return null;
}
function askDocText(d){
 if(d[0]==='q')return vsKey[d[1]]||'';
 if(d[0]==='h'){const r=askHadithIndex()[d[1]];return r?(r[3]||''):'';}
 if(d[0]==='d'){const a=(window.ADHKAR||[]).filter(x=>String(x.i)===String(d[1]))[0];return a?a.t:'';}
 if(d[0]==='l'){
  const p=String(d[1]).split('|'),sec=secs[p[0]];if(!sec)return '';
  for(const u of (sec.units||[]))for(const l of (u.lessons||[]))if(l.id===p[2]){const b=(l.blocks||[])[+p[3]];return b?((b.label||'')+'. '+(b.text||'')):'';}
  return '';
 }
 return '';
}
function askSearch(q){
 const ref=askRefLookup(q);
 if(ref)return [{k:ref.k,ref:ref.ref,score:99}];
 const stems=askTokens(q);
 if(!stems.length)return [];
 const S=sidx(),N=S.d.length,acc={};
 stems.forEach(st=>{
  const p=S.p[st];if(!p)return;
  const ids=askDecode(p),idf=Math.log(1+N/ids.length);
  ids.forEach(i=>{acc[i]=(acc[i]||0)+idf;});
 });
 const norm=askNorm(q);
 const out=[];
 Object.keys(acc).forEach(i=>{
  const d=S.d[+i];if(!d)return;
  let sc=acc[i];
  const txt=askDocText(d);
  if(norm&&txt&&askNorm(txt).indexOf(norm)>=0)sc+=6;
  if(d[0]==='q')sc+=1.2;else if(d[0]==='h')sc+=0.8;else if(d[0]==='d')sc+=0.6;
  out.push({k:d[0],ref:d[1],score:sc});
 });
 if(!out.length)return [];
 out.sort((a,b)=>b.score-a.score);
 const cut=out[0].score*0.45;
 const seen={},uniq=[];
 for(const x of out){
  if(x.score<cut)break;
  const key=x.k==='l'?('l|'+String(x.ref).split('|').slice(0,3).join('|')):(x.k+'|'+x.ref);
  if(seen[key])continue;
  seen[key]=1;uniq.push(x);
  if(uniq.length>=6)break;
 }
 return uniq;
}
function askBookByNum(n){
 const meta=window.riyadMeta||[];
 for(const b of meta){
  const chs=b[2]||[];
  for(let ci=0;ci<chs.length;ci++){
   const ch=chs[ci];
   if(n>=ch[2]&&n<=ch[3])return {bookName:b[1],chapName:ch[0],b:b[0],c:ci+1};
  }
 }
 return null;
}
function askResolve(d){
 const k=d.k||d[0],ref=d.ref||d[1];
 if(k==='q'){
  const s=+String(ref).split(':')[0],a=+String(ref).split(':')[1];
  return {k:'q',ref,title:'سورة '+label(s)+' — الآية '+ar(a),src:'القرآن الكريم · الرسم العثماني',text:vsKey[ref]||'',page:askPageOf(ref)};
 }
 if(k==='h'){
  const r=askHadithIndex()[ref];if(!r)return null;
  const bk=askBookByNum(+ref);
  return {k:'h',ref,title:'رياض الصالحين — الحديث '+ar(+ref),src:'رياض الصالحين'+(bk?(' · '+bk.bookName+' · '+bk.chapName):''),text:r[3]||'',b:r[0],c:r[1],n:(r[2]!=null?r[2]:r[1])};
 }
 if(k==='d'){
  const a=(window.ADHKAR||[]).filter(x=>String(x.i)===String(ref))[0];
  if(!a)return null;
  return {k:'d',ref,title:'ذكر من أذكار الصباح والمساء',src:'حصن المسلم',text:a.t};
 }
 if(k==='l'){
  const p=String(ref).split('|'),sec=secs[p[0]];if(!sec)return null;
  let title='',body='';
  for(const u of (sec.units||[]))for(const l of (u.lessons||[]))if(l.id===p[2]){title=l.title;const b=(l.blocks||[])[+p[3]];body=b?((b.label?b.label+': ':'')+(b.text||'')):'';}
  return {k:'l',ref,title:sec.name+' — '+title,src:'دروس التطبيق',text:body,sec:p[0],u:p[1],lesson:p[2]};
 }
 return null;
}
window.__askDbg=function(q){try{return {toks:askTokens(q),hits:askSearch(q)};}catch(e){return {err:e.message};}};
function askAnswer(q){
 const hits=askSearch(q);
 const cards=hits.slice(0,1).map(askResolve).filter(Boolean);
 const more=hits.slice(1,4).map(askResolve).filter(Boolean);
 let t;
 if(!cards.length)t='مش موجود عندي في محتوى التطبيق. تحت فيه مصادر خارجية تفتح بحثك في مواقع معروفة، وممكن تجرّب كلمة تانية أو تكتب «البقرة ٢٥٥».';
 else if(hits.length===1)t='لقيت نتيجة واحدة:';
 else t='لقيت '+ar(hits.length)+' نتيجة. أقربها:';
 return {t,cards,more,ext:!cards.length};
}
function askCardHTML(c){
 let acts='';
 if(c.k==='q'&&c.page)acts='<button type="button" class="ask-act" data-askq="'+c.page+'">افتح المصحف · صفحة '+ar(c.page)+'</button>';
 if(c.k==='h')acts='<button type="button" class="ask-act" data-askh="'+c.b+'|'+c.c+'|'+c.n+'">افتح الحديث والشرح</button>';
 if(c.k==='l')acts='<button type="button" class="ask-act" data-askl="'+escape(c.sec+'|'+c.u+'|'+c.lesson)+'">افتح الدرس</button>';
 return '<div class="ask-card"><div class="ask-src">'+escape(c.src)+'</div><div class="ask-title">'+escape(c.title)+'</div><div class="ask-text">'+escape(c.text)+'</div>'+(acts?'<div class="ask-acts">'+acts+'</div>':'')+'</div>';
}
var ASK_SITES=[
 ['dorar','الدرر السنية','https://dorar.net/gsearch?q=','ابحث عن سؤالك في الدرر السنية'],
 ['binbaz','ابن باز','https://binbaz.org.sa/search?q=','ابحث عن سؤالك في موقع ابن باز'],
 ['islamqa','إسلام سؤال وجواب','https://islamqa.info/ar/search?q=','ابحث عن سؤالك في إسلام سؤال وجواب'],
 ['islamweb','إسلام ويب','https://islamweb.net/ar/articles/index.php?page=websearch','افتح الموقع واكتب سؤالك'],
 ['alifta','اللجنة الدائمة','https://www.alifta.net/','افتح الموقع واكتب سؤالك']
];
function askExternalHTML(q){
 const e=encodeURIComponent(q||'');
 let rows='';
 ASK_SITES.forEach(function(s){
  const url=s[2].indexOf('?q=')>0?(s[2]+e):s[2];
  rows+='<div class="ask-src-card"><div class="ask-src-n">الجواب من '+escape(s[1])+' — التطبيق ناقل مش مفتي</div>'
   +'<a class="ask-ext-a" href="'+url+'" rel="noopener">'+escape(s[3])+'</a></div>';
 });
 return '<div class="ask-ext"><div class="ask-ext-h">محتاج مصدر خارجي. الأجوبة دي من المواقع نفسها، واللينك ظاهر، ومحتاجة إنترنت.</div>'+rows+'</div>';
}
function extOn(){return get('ext:on',false)===true;}
function extLinksHTML(q){
 if(!extOn())return '';
 const e=encodeURIComponent(q||'');
 return '<div class="ask-ext"><div class="ask-ext-h">مصادر خارجية (بتفتح في المتصفح — الأجوبة دي من المواقع مش من التطبيق)</div>'
  +'<a class="ask-ext-a" href="https://quran.com/search?q='+e+'" rel="noopener">quran.com — نص القرآن والتفسير</a>'
  +'<a class="ask-ext-a" href="https://sunnah.com/search?q='+e+'" rel="noopener">sunnah.com — الحديث وتخريجه</a>'
  +'<div class="ask-ext-note">نتيجة من موقع إسلام ويب — اضغط تفتحها (رأي جهة، مش جواب من التطبيق)</div>'
  +'<a class="ask-ext-a" href="https://islamweb.net/ar/articles/index.php?page=websearch" rel="noopener">islamweb.net — محرك البحث في الفتاوى</a>'
  +'</div>';
}
function askHTML(){
 const h=askHist();
 let body='';
 if(!h.length){
  body='<div class="ask-hello"><p>اسألني في محتوى التطبيق: آية، حديث، ذكر، أو درس. مفيش نت ومفيش فتوى — بجيب النص من عندنا وبمصدره.</p><div class="ask-chips">'+['الصبر','آية الكرسي','بر الوالدين','النية','البقرة ٢٥٥'].map(x=>'<button type="button" class="ask-chip" data-askchip="'+escape(x)+'">'+escape(x)+'</button>').join('')+'</div></div>';
 }else{
  body=h.map(m=>{
   if(m.r==='u')return '<div class="ask-msg u">'+escape(m.t)+'</div>';
   const cards=(m.cards||[]).map(x=>askResolve(x)).filter(Boolean).map(askCardHTML).join('');
   const moreArr=(m.more||[]).map(x=>askResolve(x)).filter(Boolean);
   const more=moreArr.length?('<div class="ask-more"><div class="ask-more-h">نتائج تانية</div>'+moreArr.map(askCardHTML).join('')+'</div>'):'';
   const ext=(m.ext?(m.q||''):'')?askExternalHTML(m.q):extLinksHTML(m.q||'');
   return '<div class="ask-msg b"><div class="ask-say">'+escape(m.t)+'</div>'+cards+more+ext+'</div>';
  }).join('');
 }
 return '<div class="ask-top"><span class="ask-note">مساعد بحث في محتوى التطبيق. مش بيفتي ومش بيولّد كلام — كل جواب نص من عندنا بمصدره.</span><button type="button" class="ask-new" id="askNew">محادثة جديدة</button></div>'
  +'<div class="ask-body" id="askBody">'+body+'</div>'
  +'<div class="ask-inbar"><input id="askIn" class="ask-in" type="text" placeholder="اكتب سؤالك…" autocomplete="off"><button type="button" class="ask-send" id="askSend">اسأل</button></div>';
}
function askSubmit(){
 /* ملفات البحث بتتحمّل أول ما تحتاجها (تخفيف أول تحميل) */
 if(!window.SIDX||!window.riyadIndex){
  if(window.bootNeed){
   mutToast('بيتحمّل البحث…');
   window.bootNeed(['search','riyad']).then(function(){
    ASK_HNUM=null;
    if(window.SIDX&&window.riyadIndex)askSubmit();else mutToast('البحث مش متاح دلوقتي');
   },function(){mutToast('مفيش اتصال — افتح الصفحة والنت شغال مرة واحدة');});
   return;
  }
 }
 const el=document.getElementById('askIn');
 const q=((el&&el.value)||'').trim();
 if(!q)return;
 askSaveMsg({r:'u',t:q});
 const a=askAnswer(q);
 askSaveMsg({r:'b',t:a.t,q,ext:!!a.ext,cards:a.cards.map(c=>({k:c.k,ref:c.ref})),more:a.more.map(c=>({k:c.k,ref:c.ref}))});
 render(false);
}


/* ==================== شات الفتوى (روابط خارجية بس) ==================== */
var FATH='fat:hist';
function fatHist(){return get(FATH,[]);}
function fatSaveMsg(m){const h=fatHist();h.push(m);put(FATH,h.slice(-120));}
function fatClear(){put(FATH,[]);}
function fatSurahNames(){
 const out=[];
 (window.chapters||[]).forEach(function(c){const n=c&&(c[1]||c.name);if(n)out.push(String(n).replace(/^سورة\s+/,''));});
 return out;
}
function fatVerseRef(q){
 const t=askNorm(q||'');
 const names=fatSurahNames();
 let best=null;
 for(let i=0;i<names.length;i++){
  const n=askNorm(names[i]);
  if(!n||n.length<3)continue;
  const pos=t.indexOf(n);
  if(pos<0)continue;
  if(!best||n.length>best.len)best={len:n.length,ch:i+1,pos:pos+n.length};
 }
 if(!best)return null;
 const total=(cs[best.ch-1]||[])[2]||0;
 const m=t.slice(best.pos).match(/^\s*(?:الايه|الآية|ايه|آية)?\s*([0-9]{1,3})/);
 let ayah=m?(+m[1]):0;
 if(ayah>total)ayah=0;
 return {ch:best.ch,name:(cs[best.ch-1]||[])[1]||'',ayah:ayah||0};
}
function fatVerseHTML(q){
 const v=fatVerseRef(q);
 if(!v)return '';
 const key=v.ch+':'+(v.ayah||1);
 const pg=askPageOf(key);
 if(!pg)return '';
 const lbl=v.name?('سورة '+v.name+(v.ayah?(' — آية '+ar(v.ayah)):'')):('الجزء '+ar(pg));
 return '<div class="ask-src-card fat-verse"><div class="ask-src-n">الآية موجودة في التطبيق</div>'
  +'<div class="ask-vref">'+escape(lbl)+'</div>'
  +'<button type="button" class="ask-ext-a" data-fatv="'+pg+'">افتحها في المصحف</button></div>';
}
function fatCardsHTML(q){
 const e=encodeURIComponent(q||'');
 let rows='';
 ASK_SITES.forEach(function(s){
  const url=s[2].indexOf('?q=')>0?(s[2]+e):s[2];
  rows+='<div class="ask-src-card"><div class="ask-src-n">الجواب من '+escape(s[1])+' — التطبيق ناقل مش مفتي</div>'
   +'<a class="ask-ext-a" href="'+url+'" rel="noopener">'+escape(s[3])+'</a></div>';
 });
 return fatVerseHTML(q)+'<div class="ask-ext"><div class="ask-ext-h">افتح سؤالك على الموقع اللي تحبه — الجواب هناك، واللينك ظاهر.</div>'+rows+'</div>';
}
function fatwaHTML(){
 const h=fatHist();
 if(!extOn()){
  return '<div class="fat-strip">التطبيق ناقل مش مفتي — الأجوبة من مواقع العلماء، واللينك ظاهر</div>'
   +'<section class="panel"><h2>شات الفتوى مقفول</h2><p class="source">الشات ده بيفتح لينكات لمواقع العلماء بس، فمحتاج إنترنت، ومقفول افتراضيًا. تفتحه من الإعدادات › البحث في مصادر خارجية. ونفس المفتاح بيشغّل «اسأل» كمان.</p><div class="action-row">'
   +button('fatGoSet','افتح الإعدادات','secondary')+'</div></section>';
 }
 let body='';
 if(!h.length){
  body='<div class="ask-hello"><p>اكتب سؤالك، والتطبيق يجهّزلك لينكات بحث على مواقع العلماء بسؤالِك. التطبيق مابيفتيش ومابيجاوبش من نفسه، ومابيرجّعش حاجة من محتواه — الجواب من الموقع، واللينك ظاهر.</p><div class="ask-chips">'
   +['حكم صلاة الجماعة في البيت','حكم زكاة الفطر نقدًا','حكم قراءة الفاتحة للمأموم'].map(x=>'<button type="button" class="ask-chip" data-fatchip="'+escape(x)+'">'+escape(x)+'</button>').join('')
   +'</div></div>';
 }else{
  body=h.map(function(m){
   if(m.r==='u')return '<div class="ask-msg u">'+escape(m.t)+'</div>';
   return '<div class="ask-msg b">'+fatCardsHTML(m.q||'')+'</div>';
  }).join('');
 }
 return '<div class="fat-strip">التطبيق ناقل مش مفتي — الأجوبة من مواقع العلماء، واللينك ظاهر</div>'
  +'<div class="ask-top"><button type="button" class="ask-new" id="fatNew">محادثة جديدة</button></div>'
  +'<div class="ask-body" id="fatBody">'+body+'</div>'
  +'<div class="ask-inbar"><input id="fatIn" class="ask-in" type="text" placeholder="اكتب سؤالك…" autocomplete="off"><button type="button" class="ask-send" id="fatSend">اسأل</button></div>';
}
function fatSubmit(){
 const el=document.getElementById('fatIn');
 const q=((el&&el.value)||'').trim();
 if(!q)return;
 fatSaveMsg({r:'u',t:q});
 fatSaveMsg({r:'b',q:q});
 render(false);
}

function settingsHTML(){
 const p=get('palette','c'), d=get('dark',false);
 const pals=[['a','دافي'],['b','بارد'],['c','محايد']];
 return intro('الإعدادات','المظهر','اختار الوضع اللي يريحك في القراءة. الاختيار بيتحفظ على جهازك.')
 +`<section class="panel"><h2>الوضع</h2><div class="mseg">${[['light','فاتح'],['dark','ليلي']].map(x=>`<button type="button" data-mode="${x[0]}" aria-pressed="${(x[0]==='dark')===d}">${x[1]}</button>`).join('')}</div></section>`
 +`<section class="panel"><h2>الورد اليومي</h2><p class="source">اختار كام صفحة في اليوم ومنين تبدأ. التطبيق بيحسب ورد كل يوم بالتاريخ، والمصحف بيفتح على صفحة النهاردة.</p><div class="mseg">${[1,2,3,4,5,10].map(n=>`<button type="button" data-wper="${n}" aria-pressed="${wardPages()===n}">${ar(n)} صفحة</button>`).join('')}</div><div class="action-row ward-row"><label class="ward-lbl" for="wardStart">صفحة البداية</label><input class="ward-inp" id="wardStart" type="number" inputmode="numeric" min="1" max="604" value="${wardStart()}"><button type="button" class="btn secondary" id="wardStartSave">احفظ</button></div><div class="mseg">${[['on','مفعّل'],['off','مقفول']].map(x=>`<button type="button" data-won="${x[0]}" aria-pressed="${(x[0]==='on')===wardOn()}">${x[1]}</button>`).join('')}</div><p class="source">اتقفل من ورد النهاردة: ${ar((wardDoneMap()[dkey()]||[]).length)} صفحة · الختمة وصلت لصفحة ${ar(khatmaMax()||1)} من ٦٠٤.</p></section>`
 +`<section class="panel"><h2>البحث في مصادر خارجية</h2><p class="source">مقفول افتراضيًا. لو فتحته، «اسأل» هيوريك لينكات لمواقع خارجية (quran.com، sunnah.com، إسلام ويب). ده محتاج إنترنت، والأجوبة دي من المواقع مش من التطبيق، والتطبيق نفسه بيفضل شغال أوفلاين.</p><div class="mseg">${[['on','مفعّل'],['off','مقفول']].map(x=>`<button type="button" data-ext="${x[0]}" aria-pressed="${(x[0]==='on')===(get('ext:on',false)===true)}">${x[1]}</button>`).join('')}</div></section><section class="panel"><h2>عدّاد الصلاة الجاية</h2><p class="source">إشعار ثابت بعدّاد تنازلي للصلاة الجاية، بيبان على شاشة القفل. مش بيرن ولا بيهز الجهاز.</p><div class="mseg">${[['on','مفعّل'],['off','مقفول']].map(x=>`<button type="button" data-np="${x[0]}" aria-pressed="${(x[0]==='on')===(get('np:on',false)===true)}">${x[1]}</button>`).join('')}</div></section><section class="panel"><h2>تذكيرات الأذكار</h2><p class="source">أذكار الصباح والمساء وباقي التذكيرات بقت في قسم «تذكيرات» في مجموعة الصلاة، مع اختيار الوقت لكل واحد.</p><div class="action-row">${button('openReminders','افتح قسم تذكيرات','secondary')}</div></section><section class="panel"><h2>عن التطبيق</h2><p class="source">بياناتك وتقدمك محفوظين على جهازك بس، والتطبيق شغال من غير إنترنت.</p><p class="source">الإصدار: '+APPVER+' · نسخة '+APPPF()+'</p><div class="action-row">${button('setSources','المصادر والمراجع','secondary')}</div></section>`;
}
function bindSettings(){
 Array.prototype.forEach.call(app.querySelectorAll('[data-pal]'),el=>el.onclick=()=>{put('palette',el.getAttribute('data-pal'));color();render(false);});
 Array.prototype.forEach.call(app.querySelectorAll('[data-mode]'),el=>el.onclick=()=>{const want=el.getAttribute('data-mode')==='dark';if(want!==get('dark',false)){put('dark',want);color();}render(false);});
 Array.prototype.forEach.call(app.querySelectorAll('[data-ext]'),el=>el.onclick=()=>{put('ext:on',el.getAttribute('data-ext')==='on');render(false);});
 Array.prototype.forEach.call(app.querySelectorAll('[data-np]'),el=>el.onclick=()=>{
  const on=el.getAttribute('data-np')==='on';put('np:on',on);
  try{
   if(window.NativeTools&&NativeTools.nextPrayerNotif){
    if(on&&NativeTools.requestNotifications)NativeTools.requestNotifications();
    NativeTools.nextPrayerNotif(on);
   }else mutToast(on?'العدّاد بيشتغل جوه تطبيق أندرويد بس':'اتقفل');
  }catch(e){}
  render(false);
 });
 action('adhkarOpen',()=>go({id:'adhkarScreen'}));
 action('openReminders',()=>go({id:'reminders'}));
 Array.prototype.forEach.call(app.querySelectorAll('[data-wper]'),el=>el.onclick=()=>{put(WARD_P,+el.getAttribute('data-wper'));render(false);});
 Array.prototype.forEach.call(app.querySelectorAll('[data-won]'),el=>el.onclick=()=>{put(WARD_ON,el.getAttribute('data-won')==='on');put(WARD_SINCE,dkey());render(false);});
 const ws=document.getElementById('wardStartSave');
 if(ws)ws.onclick=()=>{const i=document.getElementById('wardStart');const v=Math.max(1,Math.min(604,+((i&&i.value)||1)||1));put(WARD_S,v);put(WARD_SINCE,dkey());mutToast('صفحة البداية اتظبطت على '+ar(v));render(false);};
 action('setSources',()=>go({id:'sources'}));
}
/* ==================== صفحات المصحف ==================== */
const MSH=window.MSH||{pages:[],sajda:[],over:{}};
const MSH_NONJOIN='اأإآٱدذرزوؤةىءۥ';
let MSH_CTX=null;
const vsKey={};vs.forEach(v=>{vsKey[v[0]]=v[3];});
function mshCtx(){if(!MSH_CTX){const c=document.createElement('canvas');MSH_CTX=c.getContext('2d');}return MSH_CTX;}
function mshFontSpec(){const p=document.getElementById('mshPage');const fs=p?(p.style.getPropertyValue('--msh-fs')||'20px'):'20px';return '400 '+fs+' AmiriQuran, serif';}
function mshAyahWords(k){
 if(MSH.over&&MSH.over[k])return MSH.over[k];
 const r=vsKey[k];if(!r)return [];
 let w=r.split(' ');
 if(k.slice(-2)===':1'&&k!=='1:1'&&w.length>4&&w[0].indexOf('بِسْمِ')===0)w=w.slice(4);
 return w;
}
function mshPageJuz(p){
 const slots=MSH.pages[p-1]||[];
 for(const s of slots){if(s&&s[0]==='a'){const k=s[1][0];const row=vs.find(v=>v[0]===k);if(row)return row[2];}}
 return 1;
}
function mshPageSura(p){
 const slots=MSH.pages[p-1]||[];
 for(const s of slots){if(s&&s[0]==='s')return label(s[1]);if(s&&s[0]==='a')return label(+s[1][0].split(':')[0]);}
 return '';
}
/* علامات الوقف بتترسم بالاختصار الصغير اللي في المصحف المدني (تغيير عرض بس، النص ما اتلمسش):
   ۖ صلى (الوصل أولى) · ۗ قلى (الوقف أولى) · ۘ مـ (وقف لازم) · ۙ لا (وقف ممنوع) · ۚ ج (وقف جائز)
   · ۛ ∴ (تعانق) · ۜ س (سكتة) */
const MSH_WAQF_TXT={'\u06D6':'صلى','\u06D7':'قلى','\u06D8':'مـ','\u06D9':'لا','\u06DA':'ج','\u06DB':'∴','\u06DC':'س'};
function mshLineInner(s){
 let inner='';
 for(let i=1;i<s.length;i++){
  const seg=s[i],k=seg[0],w0=seg[1],w1=seg[2];
  const words=mshAyahWords(k);
  const sl=words.slice(w0-1,w1);
  let cur='',any=false;
  const flush=function(){
   if(cur){inner+='<span class="msh-seg" data-raw="'+escape(cur)+'">'+escape(cur)+'</span>';cur='';any=true;}
  };
  for(let j=0;j<sl.length;j++){
   let w=String(sl[j]).replace(/\s+$/,'');
   const tails=[];
   /* العلامة بتيجي في آخر الكلمة بعد مسافة (زي "عَلِيمٌ ۚ")، وأحيانًا لوحدها.
      اللي جوّه الكلمة (زي ۜ في بَصْۜطَة) جزء من رسم الحرف وبيتفضل زي ما هو */
   while(w.length>1&&MSH_WAQF_TXT[w.charAt(w.length-1)]){
    tails.unshift(w.charAt(w.length-1));w=w.slice(0,-1).replace(/\s+$/,'');
   }
   if(w.length===1&&MSH_WAQF_TXT[w]){tails.unshift(w);w='';}
   /* ۟ و۠ (الأصفار الصغيرة) بتطلع دواير صغيرة جوّه الآيات، فبنشيلها من العرض بس — النص ما اتلمسش */
   /* ۟ و۠ وۣ وۧ (الأصفار والأقواس اللي الخط بيرسمها دواير) بتتشال من العرض بس — النص ما اتلمسش */
   w=w.replace(/[\u06DF\u06E0\u06E3\u06E7\u06EA\u06EB\u06EC]/g,'');
   if(w){
    const mparts=w.split(/([\u06E2\u06ED])/);
    for(let q=0;q<mparts.length;q++){
     const mp=mparts[q];
     if(mp==='\u06E2'){flush();inner+='<span class="msh-mk">م</span>';any=true;continue;}
     if(mp==='\u06ED'){flush();inner+='<span class="msh-mk msh-mk-dn">م</span>';any=true;continue;}
     if(mp){cur+=(q===0&&cur?' ':'')+mp;any=true;}
    }
   }
   for(let t=0;t<tails.length;t++){
    flush();inner+='<span class="msh-waqf">'+MSH_WAQF_TXT[tails[t]]+'</span>';any=true;
   }
  }
  flush();
  if(!any)continue;
  if(w1>=words.length){
   const ay=+k.split(':')[1];
   inner+='<span class="msh-num">'+ar(ay)+'</span>';
   if(MSH.sajda.indexOf(k)>=0)inner+='<span class="msh-sajda" title="موضع سجدة">۩</span>';
  }
  inner+=' ';
 }
 return inner;
}

/* ==================== الورد اليومي والختمة ==================== */
var WARD_P='ward:pages',WARD_S='ward:start',WARD_D='ward:done',WARD_ON='ward:on',WARD_SINCE='ward:since';
function dkey(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function dayDiff(a,b){const x=new Date(a+'T00:00:00'),y=new Date(b+'T00:00:00');return Math.round((y-x)/86400000);}
function wardOn(){return get(WARD_ON,true)!==false;}
function wardPages(){return Math.max(1,Math.min(20,+get(WARD_P,2)||2));}
function wardStart(){return Math.max(1,Math.min(604,+get(WARD_S,1)||1));}
function wardAnchor(){let a=get(WARD_SINCE,'');if(!a){a=dkey();put(WARD_SINCE,a);}return a;}
function wardToday(){
 if(!wardOn())return [readPage];
 const n=Math.max(0,dayDiff(wardAnchor(),dkey())),per=wardPages(),first=wardStart()+n*per,out=[];
 for(let i=0;i<per;i++){const p=first+i;if(p>=1&&p<=604)out.push(p);}
 return out.length?out:[604];
}
function wardDoneMap(){return get(WARD_D,{});}
function isWardDone(p){return (wardDoneMap()[dkey()]||[]).indexOf(p)>=0;}
function wardToggle(p){
 const d=wardDoneMap(),k=dkey(),a=(d[k]||[]).filter(x=>x!==p);
 if(a.length===(d[k]||[]).length)a.push(p);
 d[k]=a.sort((x,y)=>x-y);put(WARD_D,d);try{var _wp=wardToday(),_wd=d[k]||[];var _wall=_wp.length>0&&_wp.every(function(q){return _wd.indexOf(q)>=0;});Score.set('ward:'+k,_wall?Score.P.ward:0,'ورد القرآن');}catch(e){}return a.indexOf(p)>=0;
}
function khatmaPos(){
 const m=khatmaMax();
 if(m>0)return Math.min(604,m);
 const w=wardToday();
 return Math.max(0,Math.min(604,(w[0]||1)-1));
}
function pctTxt(pos){
 if(pos<=0)return '٠٪';
 const v=pos/604*100;
 if(v<10)return ar(Math.round(v*10)/10).replace('.','٫')+'٪';
 return ar(Math.round(v))+'٪';
}
function khatmaMax(){
 const d=wardDoneMap();let m=0;Object.keys(d).forEach(k=>{(d[k]||[]).forEach(p=>{if(p>m)m=p;});});
 return m;
}
function mshPageAyahs(p){
 const st=new Set();
 (MSH.pages[p-1]||[]).forEach(sl=>{if(sl&&sl[0]==='a'){for(let i=1;i<sl.length;i++)st.add(sl[i][0]);}});
 return st;
}
function wardReport(){
 const pages=wardToday(),done=(wardDoneMap()[dkey()]||[]),ay=new Set();
 pages.forEach(p=>mshPageAyahs(p).forEach(k=>ay.add(k)));
 const last=Math.min(604,pages[pages.length-1]||1),pos=khatmaPos();
 let t='ورد النهاردة: '+pages.length+' صفحة';
 t+=' (صفحة '+ar(pages[0])+(pages.length>1?'–'+ar(last):'')+')';
 t+='، '+ar(ay.size)+' آية.';
 if(pos>0)t+='\nالختمة: '+pctTxt(pos)+' — وصلت لصفحة '+ar(pos)+' من ٦٠٤، فاضل '+ar(604-pos)+' صفحة.';
 else t+='\nالختمة: لسه في أول الختمة، فاضل ٦٠٤ صفحة.';
 t+='\nاتقفل من الورد: '+ar(done.filter(p=>pages.indexOf(p)>=0).length)+' من '+ar(pages.length)+' صفحة.';
 return t;
}
function wardStrip(){
 const pages=wardToday(),last=Math.min(604,pages[pages.length-1]||1);
 const done=(wardDoneMap()[dkey()]||[]).filter(p=>pages.indexOf(p)>=0).length;
 return 'ورد النهاردة: '+ar(pages[0])+(pages.length>1?'–'+ar(last):'')+' · '+ar(done)+'/'+ar(pages.length)+' · الختمة '+pctTxt(khatmaPos());
}

function mshPageSuraNum(p){
 const slots=MSH.pages[p-1]||[];
 for(const s of slots){if(s&&s[0]==='s')return +s[1];if(s&&s[0]==='a')return +s[1][0].split(':')[0];}
 return 1;
}
function mshPageMeta(p){
 const q=(MSH.q&&MSH.q[p-1])||1;
 return {juz:Math.ceil(q/8),hizb:Math.ceil(q/4),rub:((q-1)%4)+1};
}
function mshPlay(){
 const s=mshPageSuraNum(readPage);
 if(!bridge){mutToast('التلاوة متاحة جوّه تطبيق أندرويد');return;}
 try{bridge.toggle(audio.r,s);mutToast('تلاوة سورة '+label(s)+' من أولها');}catch(e){mutToast('التلاوة مش متاحة دلوقتي');}
}
/* أول السورة في أول الصفحة: البانر الكبير. بداية السورة بنعرفها من علامة s في الداتا، ولو الصفحة
   بتبدأ بعلامة b بس (٢١ سورة) أو صفحة الفاتحة (ما لهاش علامة s ولا b) بنعرف السورة من صفحة بدايتها
   في chapters. السور اللي بتبدأ في وسط الصفحة (٥٨ سورة) بياخد رأسها بانر مصغّر في مكان بدايتها
   زي المصحف المطبوع. البسملة بتظهر لكل سورة ما عدا الفاتحة (بسمتلتها آية) والتوبة (ما لهاش بسملة). */
const MSH_TOP_START={};
(function(){
 for(let p=1;p<=604;p++){
  const sl=MSH.pages[p-1]||[];
  const f=sl[0]?sl[0][0]:'';
  if(f==='s'){MSH_TOP_START[p]=+sl[0][1];continue;}
  if(f==='b'||p===1){
   const c=(window.chapters||[]).find(function(c){return +c[3]===p;});
   if(c)MSH_TOP_START[p]=c[0];
  }
 }
})();
const MSH_SURA_BASM={};
(window.chapters||[]).forEach(function(c){
 if(!c||!c[0])return;
 MSH_SURA_BASM[c[0]]=!!c[4]&&c[0]!==1;
});
function mshPageHTML(p){
 p=Math.max(1,Math.min(604,+p||1));
 const slots=MSH.pages[p-1]||[];
 /* أول السورة: بانر اسم السورة والبسملة الكبيرة بره شبكة السطور زي المصحف المطبوع */
 let head='',start=0;
 const sStart=MSH_TOP_START[p]||0;
 if(sStart){
  head='<div class="msh-banner" aria-hidden="false"><span class="msh-med" aria-hidden="true"></span><span class="msh-banner-t">سُورَةُ '+escape(label(sStart))+'</span><span class="msh-med" aria-hidden="true"></span></div>';
  if(MSH_SURA_BASM[sStart]){
   head+='<div class="msh-basm-big"><span class="msh-basm-t">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</span><span class="msh-basm-tail" aria-hidden="true"></span></div>';
  }
  while(slots[start]&&(slots[start][0]==='s'||slots[start][0]==='b'))start++;
 }
 let rows='';
 for(let i=start;i<15;i++){
  const s=slots[i];
  if(!s){rows+='<div class="msh-line msh-empty"></div>';continue;}
  if(s[0]==='s'){rows+='<div class="msh-line msh-band"><span class="msh-band-in"><span class="msh-med msh-med-s" aria-hidden="true"></span><span class="msh-band-t msh-band-t-s">سُورَةُ '+escape(label(s[1]))+'</span><span class="msh-med msh-med-s" aria-hidden="true"></span></span></div>';continue;}
  if(s[0]==='b'){rows+='<div class="msh-line msh-basm"><span class="msh-inner">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</span></div>';continue;}
  rows+='<div class="msh-line"><span class="msh-inner">'+mshLineInner(s)+'</span></div>';
 }
 const mt=mshPageMeta(p);
 const metaTxt='الجزء '+ar(mt.juz)+' ('+ar(mt.rub)+'/٤) · الحزب '+ar(mt.hizb);
 return '<div class="msh" id="mshPage">'
  +'<div class="msh-nav" id="mshNav">'
  +'<button type="button" class="msh-navb" data-msh="prev" aria-label="الصفحة السابقة">السابق</button>'
  +'<button type="button" class="msh-navb msh-mid" data-msh="jump" aria-label="انتقل لصفحة">'+ar(p)+' / ٦٠٤</button>'
  +'<button type="button" class="msh-navb" data-msh="next" aria-label="الصفحة التالية">التالي</button>'
  +'</div>'
  +'<div class="msh-head"><span class="msh-sura">'+escape(mshPageSura(p))+'</span><span class="msh-orn" aria-hidden="true">❁</span><span class="msh-meta">'+metaTxt+'</span></div>'
  +head
  +'<div class="msh-lines">'+rows+'</div>'
  +'<div class="msh-foot"><button type="button" class="msh-play" data-msh="play" aria-label="تشغيل التلاوة"><span aria-hidden="true">▶</span></button><span class="msh-pg'+(isWardDone(p)?' msh-pg-done':'')+'">'+ar(p)+(isWardDone(p)?' ✓':'')+'</span><span class="msh-footpad" aria-hidden="true"></span></div>'
  +'<div class="msh-ui" id="mshUI"><div class="msh-info">'+escape(wardStrip())+'</div><div class="msh-row"><button type="button" class="msh-btn msh-done'+(isWardDone(p)?' on':'')+'" data-msh="done">'+(isWardDone(p)?'مقفولة ✓':'خلصت الصفحة')+'</button><button type="button" class="msh-btn" data-msh="share">شارك التقرير</button><button type="button" class="msh-btn msh-back" data-msh="back">رجوع</button></div></div>'
  +'</div>';
}
function mshSlots(t){
 const out=[];let lastBase=-1;
 for(let i=0;i<t.length;i++){
  const ch=t[i];
  if((ch>='\u0621'&&ch<='\u064A')||ch==='\u0671'||ch==='\u06D5'||ch==='\u06CC'){
   if(lastBase>=0){
    const prev=t[lastBase];
    if(MSH_NONJOIN.indexOf(prev)<0&&t.slice(lastBase+1,i).replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g,'').length===0)out.push(i);
   }
   lastBase=i;
  }
 }
 return out;
}
function mshInsert(text,slots,n){
 const counts=new Array(slots.length).fill(0);
 for(let i=0;i<n;i++)counts[i%slots.length]++;
 let out='',prev=0;
 for(let i=0;i<slots.length;i++){out+=text.slice(prev,slots[i])+'\u0640'.repeat(counts[i]);prev=slots[i];}
 return out+text.slice(prev);
}
function mshKashida(text,target,ctx){
 const slots=mshSlots(text);
 if(!slots.length)return text;
 if(ctx.measureText(text).width>=target)return text;
 let last=text;
 const max=Math.min(slots.length*2,90);
 for(let n=1;n<=max;n++){
  const cand=mshInsert(text,slots,n);
  if(ctx.measureText(cand).width>=target)return cand;
  last=cand;
 }
 return last;
}
function mshJustify(inner,boxW){
 const segs=inner.querySelectorAll('.msh-seg');
 if(!segs.length)return;
 inner.style.wordSpacing='0';inner.style.transform='';
 const ctx=mshCtx();ctx.font=mshFontSpec();
 const raw=[],slots=[];
 Array.prototype.forEach.call(segs,s=>{const t=s.getAttribute('data-raw')||s.textContent;raw.push(t);slots.push(mshSlots(t));});
 Array.prototype.forEach.call(segs,(s,i)=>{if(s.textContent!==raw[i])s.textContent=raw[i];});
 const target=(boxW-2)/MSH_COND;
 if(target<=0)return;
 let w=inner.scrollWidth;
 if(w>=target-1)return;
 /* السطر القصير جدًا (آخر صفحة أو آخر سورة) بيتوسّط زي المطبوع، مش بيتمدّد */
 if(w<target*0.55){inner.style.width='100%';inner.style.textAlign='center';inner.style.transformOrigin='center center';inner.style.transform='scaleX('+MSH_COND+')';return;}
 /* كشيدة على قد ما السطر محتاج: نزيد واحدة في كل مقطع في كل لفة لحد ما يوصل للعرض */
 let guard=0;
 while(inner.scrollWidth<target-2&&guard++<30){
  const snap=Array.prototype.map.call(segs,s=>s.textContent);
  let added=false;
  Array.prototype.forEach.call(segs,(s,i)=>{
   if(!slots[i].length)return;
   const cur=(s.textContent.match(/\u0640/g)||[]).length;
   if(cur>=14)return;
   s.textContent=mshInsert(raw[i],slots[i],cur+1);added=true;
  });
  if(!added)break;
  /* لو اللفة عدّت العرض نرجّعها زي ما كانت: السطر مايعدّيش الصندوق أبدًا */
  if(inner.scrollWidth>target){Array.prototype.forEach.call(segs,(s,i)=>{s.textContent=snap[i];});break;}
 }
 w=inner.scrollWidth;
 /* الكشيدة ممكن تعدّي العرض في اللفة الأخيرة: نشيل واحدة واحدة لحد ما السطر يرجع جوّه الصندوق */
 let back=0;
 while(w>target+1&&back++<40){
  let idx=-1,best=-1;
  Array.prototype.forEach.call(segs,(s,i)=>{
   if(!slots[i].length)return;
   const cur=(s.textContent.match(/\u0640/g)||[]).length;
   if(cur>best){best=cur;idx=i;}
  });
  if(idx<0||best<=0)break;
  segs[idx].textContent=mshInsert(raw[idx],slots[idx],best-1);
  w=inner.scrollWidth;
 }
 if(w<target-2){
  let extra=(target-w)/Math.max(1,raw.length);
  if(extra>1.6)extra=1.6;
  const probe=w;
  inner.style.wordSpacing=extra.toFixed(2)+'px';
  w=inner.scrollWidth;
  if(w>target+1){inner.style.wordSpacing='0';w=probe;}
 }
 let k=1;
 if(w<target-3&&w>0)k=Math.min(1.04,target/w);
 inner.style.transformOrigin='right center';
 if(k>1.004||MSH_COND!==1)inner.style.transform='scaleX('+(MSH_COND*k).toFixed(4)+')';
}
function mshTabH(){
 const tb=document.querySelector('.tabbar');
 if(!tb)return 0;
 const cs=getComputedStyle(tb);
 if(cs.display==='none'||cs.visibility==='hidden')return 0;
 return Math.round(tb.getBoundingClientRect().height)||0;
}
const MSH_LHMIN=1.35,MSH_LHMAX=2.55; /* أقل وأكبر مسافة بين السطور */
const MSH_COND=0.80; /* ضغط أفقي بسيط للسطر عشان الخط يكبر على شاشة الموبايل (١ = من غير ضغط) */
function mshFit(){
 const page=document.getElementById('mshPage');if(!page)return;
 const box=page.querySelector('.msh-lines');if(!box)return;
 /* شريط التابات ثابت تحت، فبنحجز مكانه عشان مفيش حاجة تتقص */
 page.style.setProperty('--tabh',mshTabH()+'px');
 const H=box.clientHeight||window.innerHeight;
 const full=box.clientWidth;
 if(!H||!full)return;
 /* السطر بيملا العرض للطرفين زي المصحف المطبوع، والكشيدة هي اللي بتقفل الفراغ */
 const pad=Math.max(3,Math.min(12,Math.round(full*0.008)));
 box.style.paddingInline=pad+'px';
 const inner=full-2*pad-2;
 /* نرجّع السطور لحالتها الأصلية قبل القياس، وإلا الكشيدة القديمة تخلّي القياس غلط */
 Array.prototype.forEach.call(page.querySelectorAll('.msh-inner'),function(el){
  el.style.wordSpacing='0';el.style.transform='';el.style.width='';el.style.textAlign='';
  Array.prototype.forEach.call(el.querySelectorAll('.msh-seg'),function(sg){
   const raw=sg.getAttribute('data-raw');
   if(raw!=null&&sg.textContent!==raw)sg.textContent=raw;
  });
 });
 const kids=box.children;
 const filledRow=function(row){return !!(row.querySelector('.msh-inner')||row.classList.contains('msh-band'));};
 let nRows=0;
 Array.prototype.forEach.call(kids,function(row){if(filledRow(row))nRows++;});
 nRows=Math.max(1,Math.min(15,nRows));
 const rowH=Math.max(12,Math.floor((H-6)/nRows));
 box.style.gridTemplateRows=Array.prototype.map.call(kids,function(row){
  return (filledRow(row)?rowH:0)+'px';
 }).join(' ');
 /* أقصى حجم خط مسموح بيه العرض: أطول سطر في الصفحة لازم يفضل جوه الصندوق */
 page.style.setProperty('--msh-fs','100px');
 let maxW=0;
 Array.prototype.forEach.call(page.querySelectorAll('.msh-line .msh-inner'),function(el){
  if(el.parentNode.classList.contains('msh-basm'))return;
  const w=el.scrollWidth;if(w>maxW)maxW=w;
 });
 const fsW=maxW>0?Math.floor(inner*100/(maxW*MSH_COND)):200;
 /* والارتفاع كذلك: كل سطر محتاج 1.35 حجم خط على الأقل */
 let fs=Math.max(11,Math.min(fsW,Math.floor(rowH/MSH_LHMIN)));
 for(let it=0;it<4;it++){
  page.style.setProperty('--msh-fs',fs+'px');
  let maxNat=0;
  Array.prototype.forEach.call(page.querySelectorAll('.msh-line .msh-inner'),el=>{const w=el.scrollWidth;if(w>maxNat)maxNat=w;});
  if(!maxNat)break;
  if(maxNat>inner/MSH_COND&&fs>11){fs=Math.max(11,Math.floor(fs*(inner/MSH_COND)/maxNat));continue;}
  break;
 }
 /* المسافة بين السطور بتطلع من المساحة الفاضية: ١٥ سطر بيملوا الارتفاع المتاح بالكامل */
 let lh=rowH/fs;
 if(!(lh>0))lh=1.6;
 if(lh<MSH_LHMIN)lh=MSH_LHMIN;
 if(lh>MSH_LHMAX)lh=MSH_LHMAX;
 /* على الشاشات العريضة السطور مش هتوصّل لعرض الشاشة، فبنضيّق الصندوق على عرض النص
    بدل ما كل سطر يتوسّط لوحده: الصفحة تفضل عمود واحد زي الورقة المطبوعة */
 let natMax=0;
 Array.prototype.forEach.call(page.querySelectorAll('.msh-line .msh-inner'),function(el){
  if(el.parentNode.classList.contains('msh-basm'))return;
  const w=el.scrollWidth;if(w>natMax)natMax=w;
 });
 const need=Math.ceil(natMax*MSH_COND+2*pad+6);
 if(natMax&&need<full){box.style.maxWidth=need+'px';box.style.marginInline='auto';}
 else{box.style.maxWidth='';box.style.marginInline='';}
 page.style.setProperty('--msh-fs',fs+'px');
 page.style.setProperty('--msh-lh',lh.toFixed(3));
 /* حماية من القص: العلامات الصغيرة اللي فوق الحرف (الميم الصغيرة) بتزوّد ارتفاع السطر شوية،
    فلو محتوى أي سطر أطول من سطره بنصغّر الخط درجة درجة لحد ما يدخل بدل ما يتقص من تحت. */
 let guard=0;
 while(guard<8&&fs>11){
  let over=0;
  Array.prototype.forEach.call(page.querySelectorAll('.msh-line'),function(line){
   const el=line.querySelector('.msh-inner');
   if(!el||line.classList.contains('msh-basm'))return;
   const d=line.scrollHeight-line.clientHeight;
   if(d>over)over=d;
  });
  if(over<=1)break;
  fs=Math.max(11,Math.floor(fs*0.94));
  lh=rowH/fs;
  if(lh<MSH_LHMIN)lh=MSH_LHMIN;
  if(lh>MSH_LHMAX)lh=MSH_LHMAX;
  page.style.setProperty('--msh-fs',fs+'px');
  page.style.setProperty('--msh-lh',lh.toFixed(3));
  guard++;
 }
 const justAll=function(){
  Array.prototype.forEach.call(page.querySelectorAll('.msh-line'),line=>{
   const el=line.querySelector('.msh-inner');
   if(el&&!line.classList.contains('msh-basm'))mshJustify(el,line.clientWidth-2);
  });
 };
 justAll();
}
function mshTurn(dir){
 const page=document.getElementById('mshPage');
 const p=readPage+dir;
 if(p<1||p>604)return;
 if(page)page.classList.add(dir>0?'msh-next':'msh-prev');
 setTimeout(function(){mshSetPage(p);},170);
}
function mshSetPage(p){p=Math.max(1,Math.min(604,+p||1));readPage=p;put('readPage',p);mshKeepUi=true;render(false);}
let mshWardArmed=true;
let mshDragged=0;
let mshUiHidden=true,mshKeepUi=false; /* الأدوات مخفية افتراضيًا: الصفحة تفتح نضيفة */
function mshWardJump(){
 if(!mshWardArmed||!wardOn())return false;
 mshWardArmed=false;
 const tp=wardToday(),first=tp.filter(p=>!isWardDone(p))[0]||tp[0];
 if(first&&first!==readPage){readPage=first;put('readPage',first);mshKeepUi=true;render(false);return true;}
 return false;
}
function mshBind(){
 if(mshKeepUi)mshKeepUi=false;else mshUiHidden=true;
 const pgx=document.getElementById('mshPage');
 if(pgx)pgx.classList.toggle('msh-hide-ui',mshUiHidden);
 if(mshWardJump())return;
 const pg=document.getElementById('mshPage');
 if(pg&&!pg.getAttribute('data-ro')){
  pg.setAttribute('data-ro','1');
  /* أي تغيير في ارتفاع مساحة السطور (شريط التابات بيختفي، دوران الشاشة، الخط لسه بتحمّل)
     بيعيد حساب حجم الخط بدل ما السطور تتقص أو تفضل صغيرة على الفاضي */
  let t=0,lastBH=-1;
  const bx=pg.querySelector('.msh-lines');
  if(window.ResizeObserver&&bx){
   if(window.__mshRO)try{window.__mshRO.disconnect();}catch(e){}
   const ro=new ResizeObserver(function(){
    const bh=bx.clientHeight;
    if(bh===lastBH)return;
    lastBH=bh;
    clearTimeout(t);
    t=setTimeout(function(){mshFit();},30);
   });
   ro.observe(bx);
   window.__mshRO=ro;
  }
 }
 if(pg&&!pg.getAttribute('data-swipe')){
  pg.setAttribute('data-swipe','1');
  let x0=null,y0=null;
  const down=function(e){
   if(e.target&&e.target.closest&&e.target.closest('button'))return;
   if(e.pointerType==='mouse'&&e.button!==0)return;
   x0=e.clientX;y0=e.clientY;
  };
  const up=function(e){
   if(x0==null)return;
   const dx=e.clientX-x0,dy=e.clientY-y0;x0=null;
   if(Math.abs(dx)<60||Math.abs(dx)<Math.abs(dy)*1.6)return;
   mshDragged=Date.now();
   mshTurn(dx>0?1:-1);
  };
  if(window.PointerEvent){
   pg.addEventListener('pointerdown',down);
   pg.addEventListener('pointerup',up);
   pg.addEventListener('pointercancel',function(){x0=null;});
  }else{
   pg.addEventListener('touchstart',function(e){if(e.touches.length===1)down({target:e.target,pointerType:'touch',clientX:e.touches[0].clientX,clientY:e.touches[0].clientY});},{passive:true});
   pg.addEventListener('touchend',function(e){const t=e.changedTouches[0];up({clientX:t.clientX,clientY:t.clientY});},{passive:true});
  }
 }
 Array.prototype.forEach.call(app.querySelectorAll('[data-msh]'),el=>el.onclick=e=>{
  e.stopPropagation();
  const a=el.getAttribute('data-msh');
  if(a==='done'){wardToggle(readPage);render(false);}
  else if(a==='share'){
   const txt=wardReport();
   try{if(window.NativeTools&&NativeTools.share)NativeTools.share(txt);else if(window.NativeTools&&NativeTools.copy){NativeTools.copy(txt);}else{mutToast('المشاركة مش متاحة');}}catch(e){mutToast('المشاركة مش متاحة');}
  }
  else if(a==='play')mshPlay();
  else if(a==='prev')mshSetPage(readPage-1);
  else if(a==='next')mshSetPage(readPage+1);
  else if(a==='jump')go({id:'jump'});
  else if(a==='back')prev();
 });
 const page=document.getElementById('mshPage');
 if(page)page.onclick=()=>{
  if(Date.now()-(mshDragged||0)<450)return;
  mshUiHidden=!mshUiHidden;
  page.classList.toggle('msh-hide-ui',mshUiHidden);
  /* الشريطين بيتشالوا، والمساحة بترجع للسطور فبنعيد حساب حجم الخط */
  requestAnimationFrame(function(){mshFit();requestAnimationFrame(mshFit);});
 };
 const run=()=>setTimeout(mshFit,0);
 if(document.fonts&&document.fonts.ready){document.fonts.ready.then(run);setTimeout(run,60);}
 else run();
 setTimeout(mshFit,250);
}

function mutToggleReminder(){
 if(!window.NativeTools||!NativeTools.reminderOn){mutToast('التذكير بيشتغل جوه تطبيق أندرويد بس');return;}
 if(NativeTools.reminderOn()){NativeTools.cancelReminder();mutToast('اتوقف التذكير');render(false);return;}
 try{if(window.NativePrayer&&NativePrayer.requestNotifications)NativePrayer.requestNotifications();}catch(e){}
 NativeTools.setReminder(21,30);
 mutToast('التذكير اتفعّل الساعة ٩:٣٠ مساءً');
 render(false);
}
applyReading();
const er=document.getElementById('exitReading');if(er)er.onclick=toggleReading;
try{Score.seed((function(){var out=[];ROAD.forEach(function(r){lessons(r[5]).forEach(function(l){if(quizDone(l))out.push([l.id,l.title]);});});return out;})());}catch(e){}
color();render(true);
setTimeout(function(){try{if(get('np:on',false)&&window.NativeTools&&NativeTools.nextPrayerRefresh)NativeTools.nextPrayerRefresh();}catch(e){}},1200);

/* hooks for social.js (الأصدقاء والتحدي) */
window.App={render:render,go:go,prev:prev,replace:replace,get:get,put:put,escape:escape,ar:ar,button:button,intro:intro,DRAWER:DRAWER,view:function(){return view;},msh:function(p){mshSetPage(p);}};
})();
