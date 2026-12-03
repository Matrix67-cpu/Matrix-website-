(function(){
'use strict';
if(window.MATRIXFaithCompanionLoaded)return;
window.MATRIXFaithCompanionLoaded=true;
const STORE_BASE='matrix-faith-companion-v1';
const defaults={
 settings:{dailyTasks:false,adhkarReminders:false,quranReminders:false,prayerNotifications:false,interval:30,prayerLead:10,city:'Cairo',country:'Egypt',school:0,locationMode:'manual'},
 progress:{counts:{},currentPage:1,pagesReadToday:[],pagesReadTotal:0,completedTasks:[],date:''},
 prayerCache:null
};
let activeStore=resolveStoreKey(),state=loadState(activeStore),shell=null,currentView='overview',currentTask=null,prayerTimes=null,prayerMeta=null,prayerHijri=null,reminderTimer=null,lastReminderAt=Date.now(),lastPrayerAlerts={};
const prayers=[['Fajr','الفجر'],['Dhuhr','الظهر'],['Asr','العصر'],['Maghrib','المغرب'],['Isha','العشاء']];
const sources={
 tirmidhi:'https://sunnah.com/tirmidhi:3469',
 tirmidhiPrayer:'https://sunnah.com/tirmidhi:262',
 bukhari:'https://sunnah.com/bukhari:6306',
 bukhariSleep:'https://sunnah.com/bukhari:5017',
 bukhariWake:'https://sunnah.com/bukhari:6324',
 abudawud:'https://sunnah.com/abudawud:5082',
 muslim:'https://sunnah.com/muslim:597'
};
const adhkar=[
 {id:'subhan100',title:'التسبيح صباحًا ومساءً',text:'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',target:100,period:'morning-evening',source:'جامع الترمذي 3469 · حسن صحيح غريب',url:sources.tirmidhi,note:'ورد قولها مائة مرة حين يصبح وحين يمسي.'},
 {id:'wake',title:'ذكر الاستيقاظ',text:'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',target:1,period:'waking',source:'صحيح البخاري 6324',url:sources.bukhariWake,note:'يقال عند الاستيقاظ من النوم.'},
 {id:'sleep',title:'ذكر النوم',text:'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',target:1,period:'sleep',source:'صحيح البخاري 6324',url:sources.bukhariWake,note:'يقال عند الذهاب إلى النوم.'},
 {id:'sleepQuls',title:'المعوذات قبل النوم',text:'اقرأ سورة الإخلاص وسورة الفلق وسورة الناس، ثم انفث في كفيك وامسح بهما ما استطعت من جسدك.',target:3,period:'sleep',source:'صحيح البخاري 5017',url:sources.bukhariSleep,note:'تكرر هذه الهيئة ثلاث مرات قبل النوم.'},
 {id:'sayyid',title:'سيد الاستغفار',text:'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.',target:1,period:'morning-evening',source:'صحيح البخاري 6306 · سيد الاستغفار',url:sources.bukhari,note:'يقال في النهار أو الليل، والحديث يذكر فضله عند الإتيان به موقنًا.'},
 {id:'threeQuls',title:'سور الإخلاص والفلق والناس',text:'اقرأ سورة الإخلاص وسورة الفلق وسورة الناس، كل سورة ثلاث مرات.',target:3,period:'morning-evening',source:'سنن أبي داود 5082 · حسن',url:sources.abudawud,note:'العداد هنا يحسب المجموعات المكتملة؛ كل مجموعة تعني قراءة السور الثلاث مرة.'},
 {id:'afterSubhan',title:'تسبيح بعد الصلاة',text:'سُبْحَانَ اللَّهِ',target:33,period:'after-prayer',source:'صحيح مسلم 597',url:sources.muslim,note:'ثلاث وثلاثون مرة بعد الصلاة.'},
 {id:'afterHamd',title:'تحميد بعد الصلاة',text:'الْحَمْدُ لِلَّهِ',target:33,period:'after-prayer',source:'صحيح مسلم 597',url:sources.muslim,note:'ثلاث وثلاثون مرة بعد الصلاة.'},
 {id:'afterTakbir',title:'تكبير بعد الصلاة',text:'اللَّهُ أَكْبَرُ',target:33,period:'after-prayer',source:'صحيح مسلم 597',url:sources.muslim,note:'ثلاث وثلاثون مرة، ثم تمام المائة بالتهليل الوارد في الحديث.'},
 {id:'afterTahlil',title:'تمام المائة بعد الصلاة',text:'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',target:1,period:'after-prayer',source:'صحيح مسلم 597',url:sources.muslim,note:'تقال مرة واحدة لإتمام المائة بعد الأذكار الثلاثة.'},
 {id:'istighfar',title:'الاستغفار',text:'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',target:null,period:'any',source:'ذكر مطلق؛ لا نحدد له عددًا شرعيًا هنا',url:null,note:'يمكنك الذكر به دون اعتقاد عدد مخصوص.'},
 {id:'salawat',title:'الصلاة على النبي ﷺ',text:'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',target:null,period:'any',source:'صيغة دعاء عامة؛ الهدف العددي اختياري وليس عددًا شرعيًا ثابتًا',url:null,note:'اجعل العدد هدفًا شخصيًا فقط إن رغبت.'},
 {id:'tahlil',title:'التهليل',text:'لَا إِلَهَ إِلَّا اللَّهُ',target:null,period:'any',source:'ذكر مطلق؛ لا نثبت له عددًا هنا',url:null,note:'يمكن تكراره دون ربطه بعدد مخصوص.'}
];
const duas=[
 {text:'رَبِّ زِدْنِي عِلْمًا',ref:'سورة طه · الآية 114'},
 {text:'رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي',ref:'سورة طه · الآيتان 25–26'},
 {text:'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',ref:'سورة البقرة · الآية 201'},
 {text:'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً ۚ إِنَّكَ أَنْتَ الْوَهَّابُ',ref:'سورة آل عمران · الآية 8'},
 {text:'رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ',ref:'سورة إبراهيم · الآية 41'},
 {text:'سُبْحَانَ رَبِّيَ الْعَظِيمِ',ref:'ذكر الركوع · جامع الترمذي 262 · حسن صحيح',url:sources.tirmidhiPrayer},
 {text:'سُبْحَانَ رَبِّيَ الْأَعْلَى',ref:'ذكر السجود · جامع الترمذي 262 · حسن صحيح',url:sources.tirmidhiPrayer}
];
const taskPool=[
 {id:'task-subhan',title:'ورد التسبيح',text:'قل: سبحان الله وبحمده 100 مرة.',view:'adhkar',dhikr:'subhan100',target:100},
 {id:'task-istighfar',title:'لحظة استغفار',text:'استغفر الله وأتوب إليه، على قدر ما تيسر لك.',view:'adhkar',dhikr:'istighfar'},
 {id:'task-salawat',title:'الصلاة على النبي ﷺ',text:'صلِّ وسلم على النبي ﷺ، واجعل لك وردًا تحبه.',view:'adhkar',dhikr:'salawat'},
 {id:'task-quran2',title:'ورد القرآن',text:'اقرأ صفحتين من المصحف، وتابع من موضعك.',view:'quran',pages:2},
 {id:'task-quran5',title:'جلسة قرآن',text:'اقرأ خمس صفحات من المصحف حسب وقتك.',view:'quran',pages:5},
 {id:'task-quls',title:'أذكار الصباح والمساء',text:'اقرأ سور الإخلاص والفلق والناس ثلاث مرات لكل سورة.',view:'adhkar',dhikr:'threeQuls',target:3},
 {id:'task-wake',title:'ذكر الاستيقاظ',text:'ابدأ يومك بحمد الله على أن أحياك بعد نومك.',view:'adhkar',dhikr:'wake',target:1},
 {id:'task-sleep',title:'ذكر النوم',text:'اختم يومك بذكر النوم وقراءة المعوذات.',view:'adhkar',dhikr:'sleepQuls',target:3}
];
function clone(value){return JSON.parse(JSON.stringify(value));}
function resolveStoreKey(){
 try{const saved=JSON.parse(localStorage.getItem('matrix-supabase-auth-v1')||'null');const userId=saved&&saved.user&&saved.user.id||saved&&saved.currentSession&&saved.currentSession.user&&saved.currentSession.user.id||saved&&saved.session&&saved.session.user&&saved.session.user.id;return STORE_BASE+':'+(userId||'guest');}
 catch(error){return STORE_BASE+':guest';}
}
function loadState(key){
 try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(!saved)return clone(defaults);const base=clone(defaults),progress=Object.assign({},base.progress,saved.progress||{});progress.counts=Object.assign({},base.progress.counts,saved.progress&&saved.progress.counts||{});progress.pagesReadToday=Array.isArray(progress.pagesReadToday)?progress.pagesReadToday:[];progress.completedTasks=Array.isArray(progress.completedTasks)?progress.completedTasks:[];progress.currentPage=Math.max(1,Math.min(604,Number(progress.currentPage)||1));progress.pagesReadTotal=Math.max(0,Number(progress.pagesReadTotal)||0);return Object.assign(base,saved,{settings:Object.assign({},base.settings,saved.settings||{}),progress:progress});}
 catch(error){return clone(defaults);}
}
function saveState(){try{localStorage.setItem(activeStore,JSON.stringify(state));}catch(error){notify('تعذر حفظ التقدم على هذا الجهاز. تحقق من مساحة التخزين.','error');}}
function syncStorageScope(){
 const next=resolveStoreKey();if(next===activeStore)return false;
 try{localStorage.setItem(activeStore,JSON.stringify(state));}catch(error){}
 activeStore=next;state=loadState(activeStore);currentTask=null;prayerTimes=null;prayerMeta=null;prayerHijri=null;lastPrayerAlerts={};ensureDailyProgress();
 if(shell){renderAdhkar();renderStats();renderTask();renderSettings();renderPrayer();renderPrayerSummary();updateMenuSwitch();}
 if(state.settings.prayerNotifications||(shell&&shell.classList.contains('is-open')))loadPrayerTimes(false);
 return true;
}
function todayKey(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function ensureDailyProgress(){
 const key=todayKey();
 if(state.progress.date!==key){state.progress.date=key;state.progress.pagesReadToday=[];state.progress.completedTasks=[];state.progress.counts={};saveState();}
}
function byId(id){return document.getElementById(id);}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,function(ch){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];});}
function periodNow(){const h=new Date().getHours();return h>=4&&h<11?'morning':h>=15&&h<19?'evening':h>=22||h<4?'night':'day';}
function periodLabel(){const p=periodNow();return p==='morning'?'الصباح':p==='evening'?'المساء':p==='night'?'الليل':'خلال اليوم';}
function randomTask(allowedViews){
 const p=periodNow();
 let pool=taskPool.slice();
 if(Array.isArray(allowedViews)&&allowedViews.length)pool=pool.filter(t=>allowedViews.includes(t.view));
 if(p==='morning')pool=pool.filter(t=>t.id!=='task-quran5'&&t.id!=='task-sleep');
 else pool=pool.filter(t=>t.id!=='task-wake');
 if(p==='night')pool=pool.filter(t=>t.id!=='task-subhan');
 else pool=pool.filter(t=>t.id!=='task-sleep');
 const last=state.progress.lastTaskId;
 const choices=pool.filter(t=>t.id!==last);
 const chosen=(choices.length?choices:pool)[Math.floor(Math.random()*(choices.length?choices:pool).length)];
 chosen.startPagesRead=(state.progress.pagesReadToday||[]).length;
 state.progress.lastTaskId=chosen.id;saveState();return chosen;
}
function notify(message,type,title,kind,action){
 if(typeof window.MATRIXNotify!=='function')return;
 window.MATRIXNotify(message,type||'hint',{kind:kind||'hint',title:title||'رفيق الإيمان',duration:15000,pin:false,channel:'faith',icon:'☾'});
 const root=byId('matrixDynamicIsland'),toast=root&&root.querySelector('.matrix-dynamic-island[data-channel="faith"]');
 if(!toast)return;
 toast.setAttribute('role','button');toast.setAttribute('tabindex','0');toast.setAttribute('aria-label',(title||'رفيق الإيمان')+' — اضغط للفتح');
 let start=null;
 toast.addEventListener('pointerdown',event=>{start={x:event.clientX,y:event.clientY};});
 toast.addEventListener('pointerup',event=>{if(!start)return;const dx=event.clientX-start.x,dy=event.clientY-start.y;start=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)){toast.remove();}});
 toast.addEventListener('click',event=>{if(event.target.closest('button'))return;openFaith(action||'overview');});
 toast.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openFaith(action||'overview');}});
}
function requestNotificationPermission(){
 if(!('Notification'in window)){notify('هذا المتصفح لا يدعم إشعارات الجهاز. ستظل التذكيرات داخل MATRIX متاحة.','error');return Promise.resolve(false);}
 if(Notification.permission==='granted')return Promise.resolve(true);
 if(Notification.permission==='denied'){notify('إذن الإشعارات مرفوض من إعدادات المتصفح. يمكنك تغييره من إعدادات الموقع.','error');return Promise.resolve(false);}
 return Notification.requestPermission().then(permission=>{const ok=permission==='granted';notify(ok?'تم تفعيل إذن إشعارات الجهاز.':'لم يتم منح إذن الإشعارات.','hint');return ok;});
}
async function showSystemNotification(title,body,tag){
 if(!('Notification'in window)||Notification.permission!=='granted')return;
 const options={body:body,icon:'./icons/matrix-icon-192.svg',badge:'./icons/matrix-icon-192.svg',tag:tag||'matrix-faith',renotify:false,data:{url:'./?faith=1'}};
 try{if('serviceWorker'in navigator){const reg=await navigator.serviceWorker.ready;if(reg&&reg.showNotification){await reg.showNotification(title,options);return;}}new Notification(title,options);}
 catch(error){console.warn('MATRIX faith notification unavailable:',error);}
}
function buildShell(){
 if(shell)return;
 shell=document.createElement('section');shell.id='matrixFaithCompanion';shell.className='mfc-shell';shell.setAttribute('aria-label','رفيق الإيمان');
 shell.innerHTML='<div class="mfc-container"><header class="mfc-header"><div class="mfc-brand"><button type="button" class="mfc-home-brand" data-action="home" aria-label="العودة إلى الصفحة الرئيسية في MATRIX"><span class="mfc-brand-mark" aria-hidden="true">M</span><strong>MATRIX</strong></button><div><h1>رفيق الإيمان</h1><p>زاد يومك من الذكر والقرآن</p></div></div><button type="button" class="mfc-close" data-action="close" aria-label="إغلاق رفيق الإيمان">×</button></header><div class="mfc-live-island" role="status" aria-live="off"><span class="mfc-island-pulse" aria-hidden="true"></span><span class="mfc-island-copy"><strong id="mfcLiveIslandTitle">مواقيت الصلاة</strong><span id="mfcLiveIslandCountdown">--:--:--</span></span><span class="mfc-island-label">MATRIX</span></div><nav class="mfc-nav" aria-label="أقسام رفيق الإيمان"><button class="mfc-tab" data-view="overview" aria-selected="true">الرئيسية</button><button class="mfc-tab" data-view="adhkar" aria-selected="false">الأذكار</button><button class="mfc-tab" data-view="quran" aria-selected="false">المصحف</button><button class="mfc-tab" data-view="prayer" aria-selected="false">الصلاة</button><button class="mfc-tab" data-view="dua" aria-selected="false">الأدعية</button><button class="mfc-tab" data-view="settings" aria-selected="false">الإعدادات</button></nav><main><section class="mfc-view is-active" data-panel="overview"><div class="mfc-hero"><span class="mfc-eyebrow">رفيقك اليومي · '+periodLabel()+'</span><h2>اذكر الله على قدر استطاعتك</h2><p>مساحة هادئة للذكر والقرآن ومتابعة مواقيت الصلاة. كل ميزة اختيارية، والتقدم محفوظ على هذا الجهاز، ومنفصل بين حسابات MATRIX على نفس الجهاز.</p></div><div class="mfc-grid"><article class="mfc-card mfc-task" id="mfcTaskCard"></article><article class="mfc-card" id="mfcPrayerSummary"><h3>مواقيت الصلاة</h3><p class="mfc-muted">جارٍ تحميل المواقيت عند فتح القسم.</p><div class="mfc-actions"><button class="mfc-btn" data-view="prayer">عرض المواقيت</button></div></article><article class="mfc-card"><h3>إنجازك اليوم</h3><div class="mfc-row"><div><div class="mfc-stat" id="mfcDhikrTotal">0</div><div class="mfc-muted">ذكر مسجل اليوم</div></div><div><div class="mfc-stat" id="mfcPagesTotal">0</div><div class="mfc-muted">صفحة قرآن</div></div></div></article><article class="mfc-card"><h3>موضعك في المصحف</h3><div class="mfc-stat" id="mfcCurrentPage">1 / 604</div><p class="mfc-muted">آخر صفحة وصلت إليها.</p><div class="mfc-actions"><button class="mfc-btn" data-view="quran">متابعة القراءة</button></div></article></div></section><section class="mfc-view" data-panel="adhkar"><div class="mfc-hero"><span class="mfc-eyebrow">الأذكار المأثورة والأذكار المطلقة</span><h2>اذكر الله واطمئن</h2><p>الأعداد الثابتة موضحة بمراجعها. الأذكار المطلقة لا نضع لها عددًا شرعيًا غير ثابت.</p></div><div class="mfc-adhkar-list" id="mfcAdhkarList"></div></section><section class="mfc-view" data-panel="quran"><div class="mfc-hero"><span class="mfc-eyebrow">المصحف الشريف</span><h2>اقرأ وتابع ختمتك</h2><p>ترتيب المصحف وصفحاته، مع حفظ موضع القراءة على جهازك.</p></div><div class="mfc-card"><div class="mfc-row"><label for="mfcPageInput">رقم الصفحة</label><input id="mfcPageInput" class="mfc-field" type="number" min="1" max="604" style="width:105px" value="1"></div><div class="mfc-quran-page"><div class="mfc-quran-page-head"><span id="mfcPageLabel">صفحة 1 من 604</span><span id="mfcSurahLabel">المصحف الشريف</span></div><div id="mfcQuranVerses" class="mfc-quran-verses" aria-live="polite"><div class="mfc-loading">اضغط تحميل الصفحة لعرض نص القرآن من مصدر المصحف.</div></div></div><div class="mfc-actions"><button class="mfc-btn" data-action="page-prev">السابق</button><button class="mfc-btn primary" data-action="page-read">أنهيت قراءة الصفحة</button><button class="mfc-btn" data-action="page-next">التالي</button></div><div class="mfc-grid" style="margin-top:12px"><div><label for="mfcDailyPages" class="mfc-muted">هدف الصفحات اليومي</label><select id="mfcDailyPages" class="mfc-field"><option value="2">صفحتان</option><option value="5">5 صفحات</option><option value="10">10 صفحات</option><option value="20">20 صفحة</option><option value="custom">عدد مخصص</option></select></div><div><label for="mfcCustomPages" class="mfc-muted">عدد مخصص</label><input id="mfcCustomPages" class="mfc-field" type="number" min="1" max="604" value="2"></div></div><p class="mfc-muted" id="mfcQuranProgress">تقدم القراءة اليوم: 0 صفحة.</p><div class="mfc-note">نص المصحف يُحمّل من <a href="https://alquran.cloud/api" target="_blank" rel="noopener noreferrer">واجهة AlQuran Cloud</a> بإصدار النص العثماني. يلزم اتصال بالإنترنت لفتح الصفحات التي لم تُحمّل من قبل.</div></div></section><section class="mfc-view" data-panel="prayer"><div class="mfc-hero"><span class="mfc-eyebrow">مواقيت تتغير حسب موقعك وتاريخك</span><h2>الصلاة في وقتها</h2><p>طريقة الحساب الافتراضية: الهيئة المصرية العامة للمساحة. يمكن تعديل موقعك وطريقة حساب العصر.</p></div><div class="mfc-card"><div class="mfc-row"><div><div class="mfc-muted">الصلاة القادمة</div><div class="mfc-prayer-next" id="mfcNextPrayer">جارٍ تحديد المواقيت</div><div class="mfc-muted" id="mfcNextCountdown">—</div><div class="mfc-muted" id="mfcHijriDate"></div></div><button class="mfc-btn" data-action="refresh-prayer">تحديث المواقيت</button></div><div class="mfc-prayer-grid" id="mfcPrayerGrid"></div><p class="mfc-muted" id="mfcPrayerSource">المصدر: AlAdhan Prayer Times API · طريقة الحساب المصرية (5).</p><div class="mfc-note">قد تختلف الحسابات الفلكية دقائق عن إعلان المسجد أو الجهة الرسمية في منطقتك. راجع توقيت المسجد المحلي واتبع الجدول المحلي المعتمد إذا وُجد اختلاف. وللمدن المصرية يمكنك المقارنة بجدول <a href="https://www.esa.gov.eg/praytimes.aspx" target="_blank" rel="noopener noreferrer">الهيئة المصرية العامة للمساحة</a>. التنبيه عند دخول الوقت إشعار مرئي ولا يشغّل ملفًا صوتيًا للأذان تلقائيًا.</div></div><div class="mfc-card" style="margin-top:12px"><h3>تحديد موقعك</h3><p class="mfc-muted">يمكنك استخدام موقع الجهاز بعد إذنك، أو إدخال المدينة يدويًا.</p><div class="mfc-actions"><button class="mfc-btn primary" data-action="use-location">استخدم موقعي بإذني</button></div><label class="mfc-muted" for="mfcCity">المدينة</label><input class="mfc-field" id="mfcCity" value="Cairo" autocomplete="address-level2"><label class="mfc-muted" for="mfcCountry">الدولة</label><input class="mfc-field" id="mfcCountry" value="Egypt" autocomplete="country-name"><label class="mfc-muted" for="mfcSchool">حساب صلاة العصر</label><select class="mfc-field" id="mfcSchool"><option value="0">الشافعي / المالكي / الحنبلي</option><option value="1">الحنفي</option></select><div class="mfc-actions"><button class="mfc-btn" data-action="save-city">حفظ المدينة وتحديث المواقيت</button></div></div></section><section class="mfc-view" data-panel="dua"><div class="mfc-hero"><span class="mfc-eyebrow">أدعية من القرآن الكريم</span><h2>أدعية جامعة</h2><p>النصوص التالية آيات قرآنية مع مواضعها، وليست أحاديث منسوبة للنبي ﷺ.</p></div><div id="mfcDuaList"></div></section><section class="mfc-view" data-panel="settings"><div class="mfc-hero"><span class="mfc-eyebrow">أنت المتحكم</span><h2>إعدادات رفيق الإيمان</h2><p>شغّل أو أوقف كل ميزة على حدة. لا تُرسل التذكيرات إلا وفق اختياراتك.</p></div><div class="mfc-card" id="mfcSettingsList"></div><div class="mfc-card" style="margin-top:12px"><h3>إدارة التقدم</h3><p class="mfc-muted">إعادة الضبط تمسح العدادات والصفحات والمهام المسجلة محليًا على هذا الجهاز، ولا تمسح إعداداتك أو أي بيانات أخرى في MATRIX.</p><button class="mfc-btn mfc-danger" data-action="reset-progress">محو تقدمي والبدء من الصفر</button></div><div class="mfc-note">إشعارات Dynamic Island تظهر داخل MATRIX أثناء استخدامه. إشعارات الجهاز تعمل عند منح الإذن، لكن وصولها في الخلفية أو بعد إغلاق التطبيق ليس مضمونًا حاليًا دون إعداد خدمة Push وجدولة خادمية مستقلة.</div></section></main><div class="mfc-confirm" id="mfcConfirm" role="dialog" aria-modal="true" aria-labelledby="mfcConfirmTitle"><div class="mfc-confirm-card"><h3 id="mfcConfirmTitle">تأكيد إعادة ضبط التقدم</h3><p>هل أنت متأكد أنك تريد مسح تقدمك والبدء من الصفر؟ لن يمكن استرجاع هذا التقدم بعد التأكيد.</p><div class="mfc-actions"><button class="mfc-btn" data-action="cancel-reset">إلغاء</button><button class="mfc-btn primary" data-action="confirm-reset">نعم، امسح التقدم</button></div></div></div></div>';
 document.body.appendChild(shell);
 shell.addEventListener('click',handleClick);
 renderDuas();renderAdhkar();renderSettings();renderStats();renderTask();
 byId('mfcPageInput').value=String(state.progress.currentPage||1);
 const savedDailyPages=Number(state.settings.dailyPages||2);byId('mfcDailyPages').value=[2,5,10,20].includes(savedDailyPages)?String(savedDailyPages):'custom';
 byId('mfcCustomPages').value=String(state.settings.dailyPages||2);
 byId('mfcCity').value=state.settings.city||'Cairo';
 byId('mfcCountry').value=state.settings.country||'Egypt';
 byId('mfcSchool').value=String(state.settings.school||0);
 byId('mfcPageInput').addEventListener('change',()=>loadQuranPage(Number(byId('mfcPageInput').value)));
 byId('mfcDailyPages').addEventListener('change',()=>{const v=byId('mfcDailyPages').value;if(v!=='custom'){state.settings.dailyPages=Number(v);saveState();}});
 byId('mfcCustomPages').addEventListener('change',()=>{const v=Math.max(1,Math.min(604,Number(byId('mfcCustomPages').value)||2));state.settings.dailyPages=v;saveState();});
}
function addMenuEntry(){
 const panel=document.querySelector('.site-menu-list');if(!panel||panel.querySelector('.mfc-menu-row'))return;
 const row=document.createElement('div');row.className='mfc-menu-row';
 const button=document.createElement('button');button.type='button';button.className='mfc-menu-link';button.innerHTML='<span class="mfc-menu-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3a8.5 8.5 0 1 0 8.5 8.5A7 7 0 0 1 12 3Z"/><path d="m18 3 .7 2.1L21 6l-2.3.8L18 9l-.7-2.2L15 6l2.3-.9L18 3Z"/></svg></span><span><strong>رفيق الإيمان</strong><small>الأذكار والقرآن والصلاة</small></span>';
 button.addEventListener('click',()=>{closeMenuSafely();openFaith('overview');});
 const toggle=document.createElement('button');toggle.type='button';toggle.className='mfc-quick-switch';toggle.setAttribute('aria-label','تفعيل المهام اليومية');toggle.addEventListener('click',()=>{state.settings.dailyTasks=!state.settings.dailyTasks;saveState();updateMenuSwitch();notify(state.settings.dailyTasks?'تم تفعيل المهام اليومية. يمكنك إيقافها في أي وقت.':'تم إيقاف المهام اليومية.','hint');});
 const knob=document.createElement('i');toggle.appendChild(knob);row.append(button,toggle);
 const anchor=panel.querySelector('.theme-toggle')||panel.lastElementChild;panel.insertBefore(row,anchor);
 updateMenuSwitch();
}
function updateMenuSwitch(){const toggle=document.querySelector('.mfc-quick-switch');if(!toggle)return;toggle.setAttribute('aria-pressed',state.settings.dailyTasks?'true':'false');toggle.setAttribute('aria-label',state.settings.dailyTasks?'إيقاف المهام اليومية':'تفعيل المهام اليومية');}
function closeMenuSafely(){const menu=document.querySelector('.site-menu');if(menu&&menu.open){const trigger=menu.querySelector('summary');if(trigger)trigger.click();else{menu.open=false;document.body.classList.remove('matrix-menu-open');}}}
function openFaith(view){
 syncStorageScope();
 const activeExam=byId('examOverlay');if(activeExam&&activeExam.classList.contains('show')){notify('أكمل امتحانك أولًا، وسنفتح رفيق الإيمان بعده.','hint');return;}
 buildShell();ensureDailyProgress();
 shell.classList.add('is-open');document.body.style.overflow='hidden';
 showView(view||'overview');
 if(state.settings.dailyTasks&&!currentTask){currentTask=randomTask();renderTask();}
 loadPrayerTimes(false);
 if(state.progress.currentPage&&!byId('mfcQuranVerses').dataset.loaded)loadQuranPage(state.progress.currentPage);
}
function closeFaith(){if(!shell)return;shell.classList.remove('is-open');document.body.style.overflow='';currentTask=null;}
function returnToMatrixHome(){closeFaith();const logo=document.querySelector('header .brand');if(logo)logo.click();else window.scrollTo({top:0,behavior:'smooth'});}
function showView(view){
 if(!shell)return;
 const allowed=['overview','adhkar','quran','prayer','dua','settings'];currentView=allowed.includes(view)?view:'overview';
 shell.querySelectorAll('[data-panel]').forEach(panel=>panel.classList.toggle('is-active',panel.dataset.panel===currentView));
 shell.querySelectorAll('.mfc-tab').forEach(tab=>tab.setAttribute('aria-selected',tab.dataset.view===currentView?'true':'false'));
 if(currentView==='prayer')renderPrayer();
 if(currentView==='settings')renderSettings();
 if(currentView==='overview'){renderStats();renderTask();renderPrayerSummary();}
}
function renderTask(){
 const card=byId('mfcTaskCard');if(!card)return;
 if(!state.settings.dailyTasks){card.innerHTML='<h3>المهام اليومية متوقفة</h3><p class="mfc-muted">فعّل المفتاح الموجود بجوار رفيق الإيمان في القائمة، أو شغّل المهام من الإعدادات.</p><div class="mfc-actions"><button class="mfc-btn primary" data-action="enable-tasks">تفعيل المهام اليومية</button></div>';return;}
 if(!currentTask)currentTask=randomTask();
 const completed=state.progress.completedTasks.includes(currentTask.id);
 card.innerHTML='<span class="mfc-eyebrow">مهمة مقترحة · '+periodLabel()+'</span><h3>'+escapeHtml(currentTask.title)+'</h3><p class="mfc-task-text">'+escapeHtml(currentTask.text)+'</p><div class="mfc-actions"><button class="mfc-btn primary" data-action="task-open">'+(currentTask.view==='quran'?'افتح المصحف':'ابدأ الذكر')+'</button><button class="mfc-btn" data-action="task-skip">مهمة أخرى</button>'+(currentTask.view==='adhkar'&&currentTask.target==null&&!completed?'<button class="mfc-btn" data-action="task-complete">أنهيت المهمة</button>':'')+(completed?'<span class="mfc-muted">تم إنجازها اليوم</span>':'')+'</div>';
}
function renderStats(){
 const counts=Object.values(state.progress.counts||{}).reduce((a,b)=>a+(Number(b)||0),0);
 if(byId('mfcDhikrTotal'))byId('mfcDhikrTotal').textContent=String(counts);
 if(byId('mfcPagesTotal'))byId('mfcPagesTotal').textContent=String((state.progress.pagesReadToday||[]).length);
 if(byId('mfcCurrentPage'))byId('mfcCurrentPage').textContent=String(state.progress.currentPage||1)+' / 604';
}
function renderAdhkar(){
 const list=byId('mfcAdhkarList');if(!list)return;
 list.replaceChildren();
 adhkar.forEach(item=>{
  const count=Number(state.progress.counts[item.id]||0),target=item.target;
  const card=document.createElement('article');card.className='mfc-adhkar';
  const h=document.createElement('h3');h.textContent=item.title;
  const text=document.createElement('p');text.className='mfc-adhkar-text';text.dir='rtl';text.textContent=item.text;
  const note=document.createElement('p');note.className='mfc-muted';note.textContent=item.note;
  const counter=document.createElement('div');counter.className='mfc-counter';
  const detail=document.createElement('div');detail.innerHTML='<div class="mfc-count">'+count+(target?' / '+target:'')+'</div><div class="mfc-muted">'+(target?(count>=target?'اكتمل العدد الوارد':'المتبقي '+Math.max(0,target-count)):'ذكر مطلق · بلا عدد محدد')+'</div>';
  const tap=document.createElement('button');tap.type='button';tap.className='mfc-count-button';tap.textContent='+1';tap.setAttribute('aria-label','تسجيل مرة واحدة: '+item.title);tap.addEventListener('click',()=>incrementDhikr(item.id));
  counter.append(detail,tap);
  const source=document.createElement('div');source.className='mfc-source';source.textContent='المرجع: '+item.source+' ';
  if(item.url){const link=document.createElement('a');link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='عرض المصدر';source.appendChild(link);}
  const actions=document.createElement('div');actions.className='mfc-actions';
  const reset=document.createElement('button');reset.type='button';reset.className='mfc-btn';reset.textContent='تصفير هذا العداد';reset.addEventListener('click',()=>{state.progress.counts[item.id]=0;saveState();renderAdhkar();renderStats();});
  actions.appendChild(reset);
  card.append(h,text,note,counter,source,actions);list.appendChild(card);
 });
}
function incrementDhikr(id){
 const item=adhkar.find(x=>x.id===id);if(!item)return;
 const next=Number(state.progress.counts[id]||0)+1;
 state.progress.counts[id]=item.target?Math.min(item.target,next):next;saveState();renderAdhkar();renderStats();
 if(item.target&&state.progress.counts[id]>=item.target){notify('أحسنت، أتممت العدد الوارد لهذا الذكر. تقبّل الله منك.','success','بارك الله فيك','success','adhkar');if(currentTask&&currentTask.dhikr===id)completeTask();}
}
function completeTask(){if(!currentTask)return;if(!state.progress.completedTasks.includes(currentTask.id))state.progress.completedTasks.push(currentTask.id);saveState();renderTask();renderStats();notify('بارك الله فيك، تم تسجيل إنجاز المهمة.','success','أحسنت','success','overview');}
function renderDuas(){
 const list=byId('mfcDuaList');if(!list)return;list.replaceChildren();
 duas.forEach(item=>{const card=document.createElement('article');card.className='mfc-dua';const p=document.createElement('p');p.dir='rtl';p.textContent=item.text;const ref=document.createElement('div');ref.className='mfc-source';ref.textContent=item.ref;if(item.url){const link=document.createElement('a');link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='عرض المصدر';ref.append(document.createTextNode(' · '),link);}card.append(p,ref);list.appendChild(card);});
}
function renderSettings(){
 const list=byId('mfcSettingsList');if(!list)return;
 const rows=[
  ['dailyTasks','المهام اليومية','اقتراح مهام مختلفة حسب الصباح والنهار والمساء.'],
  ['adhkarReminders','تذكيرات الأذكار','تذكير لطيف أثناء استخدام MATRIX.'],
  ['quranReminders','تذكيرات القرآن','اقتراح ورد القراءة الذي اخترته.'],
  ['prayerNotifications','تنبيهات الصلاة','تنبيه عند دخول وقت الصلاة، بعد منح إذن الإشعارات.']
 ];
 list.replaceChildren();
 rows.forEach(row=>{
  const wrap=document.createElement('div');wrap.className='mfc-switch-row';
  const label=document.createElement('div');label.innerHTML='<strong>'+row[1]+'</strong><small>'+row[2]+'</small>';
  const btn=document.createElement('button');btn.type='button';btn.className='mfc-switch';btn.setAttribute('aria-pressed',state.settings[row[0]]?'true':'false');btn.setAttribute('aria-label',row[1]);btn.addEventListener('click',async()=>{
   if(row[0]==='prayerNotifications'&&!state.settings.prayerNotifications){const ok=await requestNotificationPermission();if(!ok)return;}
   state.settings[row[0]]=!state.settings[row[0]];saveState();renderSettings();updateMenuSwitch();if(row[0]==='dailyTasks')renderTask();if(row[0]==='prayerNotifications'&&state.settings.prayerNotifications)loadPrayerTimes(true);
  });
  btn.appendChild(document.createElement('i'));wrap.append(label,btn);list.appendChild(wrap);
 });
 const interval=document.createElement('div');interval.className='mfc-switch-row';
 const desc=document.createElement('div');desc.innerHTML='<strong>الفاصل بين التذكيرات</strong><small>يعمل ما دام MATRIX مفتوحًا، ويمكن تغييره في أي وقت.</small>';
 const select=document.createElement('select');select.className='mfc-field';select.style.width='115px';[5,10,15,30,45,60].forEach(v=>{const o=document.createElement('option');o.value=String(v);o.textContent=v+' دقيقة';select.appendChild(o);});select.value=String(state.settings.interval||30);select.addEventListener('change',()=>{state.settings.interval=Number(select.value);lastReminderAt=Date.now();saveState();});
 interval.append(desc,select);list.appendChild(interval);
 const lead=document.createElement('div');lead.className='mfc-switch-row';const leadDesc=document.createElement('div');leadDesc.innerHTML='<strong>التنبيه قبل الصلاة</strong><small>مدة التذكير قبل دخول الوقت.</small>';const leadSelect=document.createElement('select');leadSelect.className='mfc-field';leadSelect.style.width='115px';[0,5,10,15,20].forEach(v=>{const o=document.createElement('option');o.value=String(v);o.textContent=v===0?'عند الدخول':v+' دقائق';leadSelect.appendChild(o);});leadSelect.value=String(state.settings.prayerLead??10);leadSelect.addEventListener('change',()=>{state.settings.prayerLead=Number(leadSelect.value);saveState();});lead.append(leadDesc,leadSelect);list.appendChild(lead);
}
function prayerLocationKey(){return (state.settings.locationMode==='coords'?String(state.settings.latitude)+','+String(state.settings.longitude):String(state.settings.city||'Cairo')+'|'+String(state.settings.country||'Egypt'))+'|school:'+String(state.settings.school||0);}
function dateForZone(timeZone){
 const now=new Date(),parts=new Intl.DateTimeFormat('en-GB',{timeZone:timeZone||Intl.DateTimeFormat().resolvedOptions().timeZone,day:'2-digit',month:'2-digit',year:'numeric'}).formatToParts(now);
 const get=t=>parts.find(p=>p.type===t)?.value||'01';return get('day')+'-'+get('month')+'-'+get('year');
}
function zonedDateTime(dateString,timeString,timeZone){
 const d=dateString.split('-').map(Number),t=timeString.split(':').map(Number);if(d.length!==3||t.length<2)return null;
 const guess=Date.UTC(d[2],d[1]-1,d[0],t[0],t[1]);
 const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:timeZone||Intl.DateTimeFormat().resolvedOptions().timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const parts=fmt.formatToParts(new Date(guess));const get=k=>Number(parts.find(p=>p.type===k)?.value||0);
 const represented=Date.UTC(get('year'),get('month')-1,get('day'),get('hour'),get('minute'));
 return new Date(guess-(represented-guess));
}
function cleanTime(value){return String(value||'').split(' ')[0].slice(0,5);}
async function fetchPrayerData(){
 const date=dateForZone(prayerMeta&&prayerMeta.timezone);
 let url;
 if(state.settings.locationMode==='coords'&&state.settings.latitude&&state.settings.longitude){
  url='https://api.aladhan.com/v1/timings/'+date+'?latitude='+encodeURIComponent(state.settings.latitude)+'&longitude='+encodeURIComponent(state.settings.longitude)+'&method=5&school='+encodeURIComponent(state.settings.school||0);
 }else{
  const city=encodeURIComponent(state.settings.city||'Cairo'),country=encodeURIComponent(state.settings.country||'Egypt');
  url='https://api.aladhan.com/v1/timingsByCity/'+date+'?city='+city+'&country='+country+'&method=5&school='+encodeURIComponent(state.settings.school||0);
 }
 const response=await fetch(url,{headers:{Accept:'application/json'},cache:'no-store'});
 if(!response.ok)throw new Error('خدمة المواقيت غير متاحة الآن ('+response.status+').');
 const json=await response.json();if(json.code!==200||!json.data||!json.data.timings)throw new Error('لم تصل بيانات مواقيت صحيحة.');
 return json.data;
}
async function loadPrayerTimes(force){
 if(!force&&state.prayerCache&&state.prayerCache.locationKey===prayerLocationKey()&&state.prayerCache.date===dateForZone(state.prayerCache.meta&&state.prayerCache.meta.timezone)){prayerTimes=state.prayerCache.timings;prayerMeta=state.prayerCache.meta;prayerHijri=state.prayerCache.hijri||null;renderPrayer();renderPrayerSummary();return;}
 try{
  const data=await fetchPrayerData();prayerTimes=data.timings;prayerMeta=data.meta||{};prayerHijri=data.date&&data.date.hijri||null;
  state.prayerCache={date:dateForZone(prayerMeta.timezone),locationKey:prayerLocationKey(),timings:prayerTimes,meta:prayerMeta,hijri:prayerHijri};saveState();renderPrayer();renderPrayerSummary();
 }catch(error){
  if(state.prayerCache&&state.prayerCache.timings&&state.prayerCache.locationKey===prayerLocationKey()&&state.prayerCache.date===dateForZone(state.prayerCache.meta&&state.prayerCache.meta.timezone)){prayerTimes=state.prayerCache.timings;prayerMeta=state.prayerCache.meta;prayerHijri=state.prayerCache.hijri||null;renderPrayer();renderPrayerSummary();notify('تعذر تحديث المواقيت الآن؛ نعرض آخر بيانات محفوظة لنفس اليوم والموقع.','error');}
  else{prayerTimes=null;prayerMeta=null;prayerHijri=null;renderPrayerError(error.message);if(currentView==='overview')renderPrayerSummary();}
 }
}
function prayerRows(){
 if(!prayerTimes)return [];
 const date=dateForZone(prayerMeta&&prayerMeta.timezone);
 return prayers.map(p=>({key:p[0],name:p[1],time:cleanTime(prayerTimes[p[0]]),date:date,at:zonedDateTime(date,cleanTime(prayerTimes[p[0]]),prayerMeta&&prayerMeta.timezone)})).filter(p=>p.time);
}
function getNextPrayer(){
 const rows=prayerRows(),now=Date.now();let upcoming=rows.find(p=>p.at&&p.at.getTime()>now);
 if(!upcoming&&rows.length){const first=rows[0];const tomorrow=new Date(first.at);tomorrow.setDate(tomorrow.getDate()+1);upcoming=Object.assign({},first,{at:tomorrow});}
 return upcoming||null;
}
function renderPrayer(){
 if(!byId('mfcPrayerGrid'))return;
 if(!prayerTimes){byId('mfcPrayerGrid').innerHTML='<div class="mfc-loading">جارٍ جلب المواقيت أو تحديد المدينة.</div>';byId('mfcNextPrayer').textContent='جارٍ تحديد المواقيت';byId('mfcNextCountdown').textContent='';if(byId('mfcHijriDate'))byId('mfcHijriDate').textContent='';return;}
 const next=getNextPrayer(),rows=prayerRows();
 byId('mfcPrayerGrid').replaceChildren();
 rows.forEach(row=>{const box=document.createElement('div');box.className='mfc-prayer-time'+(next&&row.key===next.key?' is-next':'');const strong=document.createElement('strong');strong.textContent=row.name;const time=document.createElement('span');time.textContent=row.time;box.append(strong,time);byId('mfcPrayerGrid').appendChild(box);});
 byId('mfcNextPrayer').textContent=next?next.name:'لا توجد بيانات';
 byId('mfcNextCountdown').textContent=next?'موعدها '+next.time+' · يتبقى '+formatRemaining(next.at.getTime()-Date.now()):'';
 if(byId('mfcHijriDate'))byId('mfcHijriDate').textContent=prayerHijri?'التاريخ الهجري: '+(prayerHijri.day||'')+' '+(prayerHijri.month&&prayerHijri.month.ar||'')+' '+(prayerHijri.year||'')+' هـ':'';
 updatePrayerCountdown();
 const source=byId('mfcPrayerSource');source.replaceChildren(document.createTextNode('المصدر: '));const link=document.createElement('a');link.href='https://aladhan.com/prayer-times-api';link.target='_blank';link.rel='noopener noreferrer';link.textContent='AlAdhan Prayer Times API';source.append(link,document.createTextNode(' · '+(prayerMeta&&prayerMeta.timezone||'التوقيت المحلي')+' · طريقة الحساب المصرية (5).'));
}
function renderPrayerError(message){if(byId('mfcPrayerGrid'))byId('mfcPrayerGrid').innerHTML='<div class="mfc-empty">'+escapeHtml(message)+'<br>يمكنك إدخال المدينة يدويًا أو المحاولة لاحقًا.</div>';if(byId('mfcNextPrayer'))byId('mfcNextPrayer').textContent='غير متاح حاليًا';if(byId('mfcNextCountdown'))byId('mfcNextCountdown').textContent='';if(byId('mfcHijriDate'))byId('mfcHijriDate').textContent='';}
function renderPrayerSummary(){
 const box=byId('mfcPrayerSummary');if(!box)return;
 const next=getNextPrayer();
 box.innerHTML='<h3>مواقيت الصلاة</h3>'+(next?'<div class="mfc-prayer-next">'+next.name+'</div><p class="mfc-muted">الموعد '+next.time+' · متبقي <strong id="mfcPrayerSummaryCountdown">'+formatRemaining(next.at.getTime()-Date.now())+'</strong></p>':'<p class="mfc-muted">افتح قسم الصلاة لتحميل مواقيت مدينتك.</p>')+'<div class="mfc-actions"><button class="mfc-btn" data-view="prayer">عرض المواقيت</button></div>';
}
function updatePrayerCountdown(){
 const next=getNextPrayer(),remaining=next?formatRemaining(next.at.getTime()-Date.now()):'--:--:--';
 const main=byId('mfcNextCountdown');if(main)main.textContent=next?'موعدها '+next.time+' · يتبقى '+remaining:'';
 const summary=byId('mfcPrayerSummaryCountdown');if(summary)summary.textContent=remaining;
 const island=byId('mfcLiveIslandCountdown');if(island)island.textContent=remaining;
 const islandTitle=byId('mfcLiveIslandTitle');if(islandTitle)islandTitle.textContent=next?'الصلاة القادمة · '+next.name:'مواقيت الصلاة';
}
function formatRemaining(ms){
 if(!Number.isFinite(ms)||ms<0)ms=0;const total=Math.floor(ms/1000),h=Math.floor(total/3600),m=Math.floor((total%3600)/60),s=total%60;return [h,m,s].map(v=>String(v).padStart(2,'0')).join(':');
}
function useDeviceLocation(){
 if(!navigator.geolocation){notify('تحديد الموقع غير مدعوم في هذا المتصفح. أدخل مدينتك يدويًا.','error');return;}
 notify('بانتظار إذن الموقع من جهازك…','hint');
 navigator.geolocation.getCurrentPosition(position=>{
  state.settings.latitude=Number(position.coords.latitude.toFixed(5));state.settings.longitude=Number(position.coords.longitude.toFixed(5));state.settings.locationMode='coords';prayerMeta=null;prayerHijri=null;prayerTimes=null;saveState();renderPrayer();renderPrayerSummary();loadPrayerTimes(true);
  notify('تم تحديد موقعك وتحديث مواقيت الصلاة.','success','تم تحديد الموقع','success','prayer');
 },error=>{notify('لم نتمكن من استخدام موقعك. يمكنك اختيار المدينة يدويًا.','error');console.warn(error);},{enableHighAccuracy:false,timeout:12000,maximumAge:3600000});
}
function saveCity(){
 const city=byId('mfcCity').value.trim(),country=byId('mfcCountry').value.trim();
 if(!city||!country){notify('اكتب المدينة والدولة أولًا.','error');return;}
 state.settings.city=city;state.settings.country=country;state.settings.locationMode='manual';state.settings.school=Number(byId('mfcSchool').value)||0;prayerMeta=null;prayerHijri=null;prayerTimes=null;saveState();renderPrayer();renderPrayerSummary();loadPrayerTimes(true);
}
async function loadQuranPage(page){
 const target=Math.max(1,Math.min(604,Math.floor(Number(page)||1)));state.progress.currentPage=target;saveState();renderStats();
 byId('mfcPageInput').value=String(target);byId('mfcPageLabel').textContent='صفحة '+target+' من 604';byId('mfcSurahLabel').textContent='جارٍ التحميل…';
 const holder=byId('mfcQuranVerses');holder.innerHTML='<div class="mfc-loading">جارٍ تحميل الصفحة من المصحف…</div>';
 try{
  const response=await fetch('https://api.alquran.cloud/v1/page/'+target+'/quran-uthmani',{headers:{Accept:'application/json'},cache:'default'});
  if(!response.ok)throw new Error('تعذر تحميل صفحة المصحف ('+response.status+').');
  const json=await response.json();if(json.code!==200||!json.data||!Array.isArray(json.data.ayahs))throw new Error('استجابة المصحف غير مكتملة.');
  holder.replaceChildren();json.data.ayahs.forEach(ayah=>{
   const span=document.createElement('span');span.className='mfc-ayah';span.textContent=ayah.text+' ';
   const mark=document.createElement('span');mark.className='mfc-ayah-number';mark.textContent=String(ayah.numberInSurah);mark.setAttribute('aria-label','الآية '+ayah.numberInSurah);span.appendChild(mark);holder.appendChild(span);
  });
  const surahNames=[...new Set(json.data.ayahs.map(a=>a.surah&&a.surah.name).filter(Boolean))];byId('mfcSurahLabel').textContent=surahNames.join(' · ')||'المصحف الشريف';holder.dataset.loaded='1';
 const goal=Number(state.settings.dailyPages||2);byId('mfcQuranProgress').textContent='تقدم القراءة اليوم: '+(state.progress.pagesReadToday||[]).length+' صفحة من هدف '+goal+' · تقدير الختم: '+Math.ceil(604/goal)+' يومًا.';
 }catch(error){holder.innerHTML='<div class="mfc-empty">'+escapeHtml(error.message)+'<br>تحقق من الاتصال بالإنترنت ثم حاول مرة أخرى.</div>';holder.dataset.loaded='0';}
}
function markPageRead(){
 const page=Number(state.progress.currentPage)||1,done=state.progress.pagesReadToday||[];
 if(!done.includes(page)){done.push(page);state.progress.pagesReadToday=done;state.progress.pagesReadTotal=Number(state.progress.pagesReadTotal||0)+1;saveState();renderStats();notify('بارك الله فيك. تم تسجيل قراءة الصفحة '+page+'.','success','ورد القرآن','success','quran');}
 else notify('هذه الصفحة مسجلة بالفعل ضمن قراءة اليوم.','hint');
 const goal=Number(state.settings.dailyPages||2);if(done.length>=goal)notify('أتممت هدفك اليومي من الصفحات. تقبّل الله منك.','success','أحسنت','success','quran');
 if(currentTask&&currentTask.view==='quran'&&currentTask.pages&&done.length-(currentTask.startPagesRead||0)>=currentTask.pages)completeTask();
 byId('mfcQuranProgress').textContent='تقدم القراءة اليوم: '+done.length+' صفحة من هدف '+goal+' · تقدير الختم: '+Math.ceil(604/goal)+' يومًا.';
}
function resetProgress(){
 state.progress={counts:{},currentPage:1,pagesReadToday:[],pagesReadTotal:0,completedTasks:[],date:todayKey()};saveState();currentTask=null;
 if(byId('mfcConfirm'))byId('mfcConfirm').classList.remove('is-open');
 renderAdhkar();renderStats();renderTask();loadQuranPage(1);notify('تمت إعادة ضبط تقدم رفيق الإيمان على هذا الجهاز.','success','بدأت من جديد','success','overview');
}
function handleClick(event){
 const view=event.target.closest('[data-view]');if(view){showView(view.dataset.view);return;}
 const action=event.target.closest('[data-action]');if(!action)return;
 const name=action.dataset.action;
 if(name==='close')closeFaith();
 else if(name==='home')returnToMatrixHome();
 else if(name==='enable-tasks'){state.settings.dailyTasks=true;saveState();updateMenuSwitch();currentTask=randomTask();renderTask();}
 else if(name==='task-open'&&currentTask){showView(currentTask.view);if(currentTask.view==='adhkar'){const item=adhkar.find(x=>x.id===currentTask.dhikr);if(item&&item.target===null)notify(item.text,'hint',item.title,'hint','adhkar');}else if(currentTask.view==='quran')loadQuranPage(state.progress.currentPage||1);}
 else if(name==='task-skip'){currentTask=randomTask();renderTask();}
 else if(name==='task-complete')completeTask();
 else if(name==='page-prev')loadQuranPage((state.progress.currentPage||1)-1);
 else if(name==='page-next')loadQuranPage((state.progress.currentPage||1)+1);
 else if(name==='page-read')markPageRead();
 else if(name==='refresh-prayer')loadPrayerTimes(true);
 else if(name==='use-location')useDeviceLocation();
 else if(name==='save-city')saveCity();
 else if(name==='reset-progress')byId('mfcConfirm').classList.add('is-open');
 else if(name==='cancel-reset')byId('mfcConfirm').classList.remove('is-open');
 else if(name==='confirm-reset')resetProgress();
}
function checkReminders(){
 const exam=byId('examOverlay');if(exam&&exam.classList.contains('show'))return;
 const now=Date.now();
 const reminderViews=[];if(state.settings.adhkarReminders)reminderViews.push('adhkar');if(state.settings.quranReminders)reminderViews.push('quran');
 if(reminderViews.length&&now-lastReminderAt>=Number(state.settings.interval||30)*60000){
  lastReminderAt=now;const task=randomTask(reminderViews);if(!task)return;
  currentTask=task;renderTask();notify(task.text,'hint','تذكير لطيف من رفيق الإيمان','hint',task.view);
 }
 if(state.settings.prayerNotifications&&prayerTimes){
  const rows=prayerRows(),lead=Number(state.settings.prayerLead??10);
  rows.forEach(row=>{
   const diff=row.at.getTime()-now,windowMs=lead===0?30000:lead*60000;if(diff< -30000||diff>windowMs)return;
   const isNow=diff<=30000,key=todayKey()+'-'+row.key+'-'+(isNow?'now':'before');
   if(lastPrayerAlerts[key])return;lastPrayerAlerts[key]=true;
   const message=isNow?'حان الآن وقت صلاة '+row.name+'.':'اقترب وقت صلاة '+row.name+'، بقي '+Math.max(1,Math.ceil(diff/60000))+' دقائق.';
   notify(message,'hint',isNow?'حان وقت الصلاة':'تذكير بالصلاة','hint','prayer');
   if(isNow)showSystemNotification('حان الآن وقت صلاة '+row.name,message,'matrix-prayer-'+row.key+'-'+todayKey());
  });
 }
}
function init(){
 addMenuEntry();
 const examOverlay=byId('examOverlay');if(examOverlay&&'MutationObserver'in window){const examObserver=new MutationObserver(()=>{if(examOverlay.classList.contains('show'))document.querySelectorAll('.matrix-dynamic-island[data-channel="faith"]').forEach(toast=>toast.remove());});examObserver.observe(examOverlay,{attributes:true,attributeFilter:['class']});}
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&shell&&shell.classList.contains('is-open'))closeFaith();});
 if('serviceWorker'in navigator)navigator.serviceWorker.addEventListener('message',event=>{if(event.data&&event.data.type==='MATRIX_FAITH_OPEN')openFaith('overview');});
 if(state.settings.prayerNotifications)loadPrayerTimes(false);
 const params=new URLSearchParams(location.search);if(params.get('faith')==='1'){openFaith('overview');params.delete('faith');const next=location.pathname+(params.toString()?'?'+params.toString():'')+location.hash;history.replaceState(history.state,'',next);}
 window.addEventListener('pageshow',()=>{addMenuEntry();if(prayerTimes){renderPrayer();renderPrayerSummary();}else if(shell&&shell.classList.contains('is-open'))loadPrayerTimes(false);updatePrayerCountdown();});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){updatePrayerCountdown();if(shell&&shell.classList.contains('is-open')){renderPrayer();renderPrayerSummary();}}});
 window.addEventListener('storage',event=>{if(event.key==='matrix-supabase-auth-v1')syncStorageScope();});
 window.setInterval(()=>{syncStorageScope();},30000);
 reminderTimer=window.setInterval(()=>{ensureDailyProgress();checkReminders();},20000);
 window.setInterval(updatePrayerCountdown,1000);
 window.setInterval(()=>{if(state.settings.prayerNotifications||(shell&&shell.classList.contains('is-open')))loadPrayerTimes(true);},6*60*60*1000);
}
window.MATRIXOpenFaithCompanion=openFaith;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();