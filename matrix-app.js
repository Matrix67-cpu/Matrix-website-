
    'use strict';
    let CATEGORY_NAMES = {summaries:'المذاكرة والشرح',solutions:'حل الشيتات',library:'تجميعات الاختبارات',exams:'الامتحانات'};
    let CATEGORY_DESCRIPTIONS = {summaries:'ملخصات وشرح المواد',solutions:'الشيتات والحلول الخاصة بها',library:'تجميعات وروابط الاختبارات حسب المادة والفصل',exams:'اختبارات تفاعلية وملفات امتحانات'};
    const MATRIX_DEFAULT_CATEGORIES=[
      {key:'summaries',label:'المذاكرة والشرح',description:'المحاضرات والملخصات والشرح',icon:'📚'},
      {key:'solutions',label:'حل الشيتات',description:'الشيتات والحلول الخاصة بها',icon:'📝'},
      {key:'library',label:'تجميعات الاختبارات',description:'التجميعات والرسائل والروابط',icon:'🗂️'},
      {key:'exams',label:'الامتحانات',description:'اختبر نفسك وتابع نتيجتك',icon:'🎯'}
    ];
    let db = null, currentUser = null, isAdmin = false, currentRole = null, studentAuthMode = 'login';
    const MATRIX_PRIMARY_ADMIN_ID = '6174e3fa-1772-4942-8118-bdf87df28e65';
    function isPrimaryAdminUser(user=currentUser){return Boolean(user&&user.id===MATRIX_PRIMARY_ADMIN_ID);}
    let studentAccountsCache = [];
    let studentStatusFilter = 'all';
    let resources = [], examBanks = [], activeCategory = 'summaries', activeSubject = 'الكل', matrixSortOrder='newest';
    let activeExam = null, examAnswers = [], examIndex = 0, examSubmitted = false, activeExamResult = null, examStartedAt = 0, examAttemptId = null, examAttemptType = 'full', examExpiresAt = null, examAllowWrongRetry = false, examTimerInterval = null, examAbandonPromise = null, examDisplayMode='single', examRevealOnAnswer=false, matrixExamLockedAnswers=[], matrixExamInlineFeedback=[], pendingExamProgress=null, matrixExamFeedbackSequence=0, pendingMatrixExamId=null, pendingMatrixExamSavedAt=0, matrixExamLaunchInProgress=false;
    let editingCollectionId = null;
    (function installMatrixExamSocialStyles(){
      if(document.getElementById('matrixExamSocialStyles'))return;
      const style=document.createElement('style');style.id='matrixExamSocialStyles';style.textContent="\n.exam-card.matrix-exam-post{position:relative;overflow:hidden;gap:11px;background:radial-gradient(ellipse at 100% 0%,rgba(229,9,20,.12),transparent 55%),linear-gradient(145deg,var(--panel2,#1b171a),var(--panel,#111114))}\n.matrix-exam-post-top{display:flex;justify-content:space-between;align-items:center;gap:8px}\n.matrix-exam-social{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;border-top:1px solid rgba(150,150,160,.18);padding-top:10px;margin-top:2px}\n.matrix-exam-reactions{display:flex;gap:5px;align-items:center}\n.matrix-exam-react,.matrix-exam-social-action{border:1px solid rgba(150,150,160,.2);background:rgba(128,128,128,.07);color:var(--text,#eee);border-radius:12px;padding:7px 9px;min-height:36px;font-weight:800;font-size:.8rem;transition:transform .2s,border-color .2s,background .2s}\n.matrix-exam-react.active{border-color:rgba(229,9,20,.65);background:rgba(229,9,20,.15);box-shadow:0 0 15px rgba(229,9,20,.1)}\n.matrix-exam-react:active,.matrix-exam-social-action:active{transform:scale(.94)}\n.matrix-exam-social-action{font-weight:750}\n.matrix-exam-doubletap{color:var(--muted,#999);font-size:.68rem;opacity:.78}\n.matrix-exam-comments{display:grid;gap:10px;border-top:1px solid rgba(150,150,160,.16);padding-top:10px;animation:matrixExamCommentIn .22s ease both}\n.matrix-exam-comment-list{display:grid;gap:8px;max-height:280px;overflow:auto}\n.matrix-exam-comment{padding:10px 11px;border:1px solid rgba(150,150,160,.18);border-radius:12px;background:rgba(128,128,128,.055)}\n.matrix-exam-comment strong{font-size:.75rem;color:#ff858a}.matrix-exam-comment p{margin:4px 0;color:var(--text,#eee);white-space:pre-wrap;overflow-wrap:anywhere}\n.matrix-exam-comment time{font-size:.66rem;color:var(--muted,#999)}\n.matrix-exam-comment-form{display:grid;gap:7px}.matrix-exam-comment-form textarea{width:100%;resize:vertical;padding:10px;border:1px solid var(--line,#333);border-radius:12px;background:var(--panel,#111);color:var(--text,#eee)}\n.matrix-exam-comments-empty,.matrix-exam-comments-loading{margin:0;color:var(--muted,#999);font-size:.8rem;text-align:center;padding:8px}\n.matrix-exam-setup{max-width:720px;margin:0 auto;padding:clamp(18px,4vw,30px);border:1px solid rgba(229,9,20,.28);border-radius:22px;background:radial-gradient(ellipse at 100% 0%,rgba(229,9,20,.12),transparent 55%),var(--panel,#111114);text-align:center}\n.matrix-exam-setup h3{font-size:1.35rem;margin:12px 0 6px}.matrix-exam-setup p{color:var(--muted);line-height:1.8;margin:0 0 18px}\n.matrix-exam-setup label{display:block;text-align:right;font-weight:800;margin:0 0 7px}\n.matrix-exam-setup select{width:100%;padding:12px 14px;border:1px solid var(--line,#333);border-radius:13px;background:var(--panel2,#18181d);color:var(--text,#eee)}\n.matrix-exam-mode-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:16px}\n.matrix-exam-mode{display:grid;gap:7px;text-align:right;padding:16px;border:1px solid rgba(229,9,20,.32);border-radius:16px;background:linear-gradient(145deg,rgba(229,9,20,.12),rgba(128,128,128,.04));color:var(--text,#eee);transition:transform .22s,border-color .22s,box-shadow .22s}\n.matrix-exam-mode:hover{transform:translateY(-3px);border-color:#e50914;box-shadow:0 12px 28px rgba(229,9,20,.12)}\n.matrix-exam-mode strong{font-size:1rem}.matrix-exam-mode span{font-size:.78rem;color:var(--muted,#aaa);line-height:1.7}\nbody.light-theme .matrix-exam-setup{background:radial-gradient(ellipse at 100% 0%,rgba(229,9,20,.06),transparent 55%),#fff}\nbody.light-theme .matrix-exam-mode{background:linear-gradient(145deg,rgba(229,9,20,.07),#fff)}\n@keyframes matrixExamCommentIn{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:translateY(0)}}\n@media(max-width:620px){.matrix-exam-mode-grid{grid-template-columns:1fr}.matrix-exam-social{gap:6px}.matrix-exam-react,.matrix-exam-social-action{padding:7px 8px}.matrix-exam-post .exam-actions{flex-wrap:wrap}.matrix-exam-post .exam-actions .btn{flex:1 1 120px}}\n.matrix-exam-comment{margin-inline-start:calc(var(--comment-depth,0)*14px);position:relative}.matrix-exam-comment header{display:flex;align-items:center;justify-content:space-between;gap:8px}.matrix-comment-admin-badge{display:inline-flex;padding:4px 9px;border-radius:99px;background:linear-gradient(110deg,#8d0710,#e50914);color:#fff;font-size:.7rem;font-weight:900;box-shadow:0 3px 12px rgba(229,9,20,.2)}.matrix-comment-student-badge{font-size:.7rem;color:var(--muted,#999);font-weight:800}.matrix-comment-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.matrix-comment-reactions{display:flex;gap:4px;flex-wrap:wrap}.matrix-comment-react,.matrix-comment-tools button{border:1px solid var(--line,rgba(150,150,160,.2));border-radius:9px;padding:5px 8px;background:rgba(128,128,128,.07);color:var(--text,#eee);font-size:.72rem}.matrix-comment-react.active{border-color:#e50914;background:rgba(229,9,20,.14)}.matrix-comment-tools{display:flex;gap:5px}.matrix-comment-tools .danger{color:#ff858a}.matrix-comments-adminbar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 11px;border:1px solid rgba(229,9,20,.25);border-radius:12px;background:rgba(229,9,20,.06);font-size:.72rem;color:var(--muted,#aaa)}.matrix-comments-adminbar button{border:0;border-radius:9px;background:#b50916;color:#fff;padding:7px 10px;font-weight:800;font-size:.7rem}.matrix-comment-context-menu{display:grid;gap:7px;margin-top:8px;padding:9px;border:1px solid rgba(229,9,20,.28);border-radius:12px;background:var(--panel2,#18181d);box-shadow:0 8px 24px rgba(0,0,0,.18)}.matrix-comment-context-menu>span{font-size:.68rem;color:var(--muted,#999);font-weight:800}.matrix-comment-context-menu>div{display:flex;gap:6px}.matrix-comment-context-menu button{border:1px solid var(--line,#333);border-radius:9px;background:rgba(128,128,128,.08);color:var(--text,#eee);padding:6px 9px;font-size:.75rem}.matrix-comment-context-menu .danger{color:#ff858a;border-color:rgba(229,9,20,.3)}.matrix-comment-moderation-badge{display:inline-flex;align-items:center;margin-inline-start:6px;padding:3px 8px;border-radius:999px;font-size:.62rem;font-weight:850}.matrix-comment-moderation-badge.pending{background:rgba(245,158,11,.12);color:#e7ad4b;border:1px solid rgba(245,158,11,.25)}.matrix-comment-moderation-badge.warning{background:rgba(229,9,20,.12);color:#ff737b;border:1px solid rgba(229,9,20,.3)}.matrix-comment-admin-badge,.matrix-comment-student-badge{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap}.matrix-comments-admin-actions{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}.matrix-comments-admin-actions button{border:1px solid rgba(229,9,20,.25);border-radius:999px;background:rgba(229,9,20,.09);color:var(--text,#eee);padding:7px 11px;font-size:.7rem;font-weight:850}.matrix-comments-admin-actions button.danger{background:#b50916;color:#fff;border-color:#b50916}.matrix-comments-admin-actions button.ghost{background:transparent;color:#ff777e}.matrix-comments-admin-actions button:disabled{opacity:.35;pointer-events:none}.matrix-exam-comment{touch-action:pan-y;user-select:none;-webkit-user-select:none}.matrix-comment-select{display:inline-flex;position:absolute;top:8px;left:8px;z-index:2}.matrix-comment-select input{position:absolute;opacity:0;width:1px;height:1px}.matrix-comment-select span{width:19px;height:19px;border:1.5px solid #e45a62;border-radius:6px;background:var(--panel,#111);display:block}.matrix-comment-select input:checked+span{background:#e50914;border-color:#e50914;box-shadow:inset 0 0 0 4px var(--panel,#111)}.matrix-exam-comment.is-selected{border-color:#e50914;background:rgba(229,9,20,.09)}.matrix-comment-context-menu{position:relative;z-index:3}.matrix-comment-context-menu button{min-height:36px;border-radius:999px;padding-inline:12px}.matrix-comment-context-menu .danger{background:rgba(229,9,20,.12)}.matrix-comments-adminbar{border:0;background:transparent;padding:7px 0;flex-wrap:wrap}.matrix-comments-adminbar>span{font-weight:850;color:var(--text,#eee)}@media(max-width:560px){.matrix-comments-admin-actions{width:100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.matrix-comments-admin-actions button{padding:8px 5px;font-size:.67rem}}.matrix-comment-replying{display:flex;justify-content:space-between;color:var(--muted,#aaa);font-size:.75rem}.matrix-comment-replying button{border:0;background:transparent;color:#ff858a}\n\n@media(prefers-reduced-motion:reduce){.matrix-exam-comments,.matrix-exam-mode,.matrix-exam-react,.matrix-exam-social-action{animation:none!important;transition:none!important}}\n";
      (document.head||document.documentElement).appendChild(style);
    })();
    let matrixExamSocialStats = new Map();
    let matrixExamCommentsOpen = new Set();
    let matrixExamReplyTargets = new Map();
    let matrixExamSelectedComments = new Map();
    let matrixCommentPressTimer = null, matrixCommentPressTarget = null, matrixCommentContextLastTarget = '', matrixCommentContextLastOpenAt = 0;
    let siteSettings={phone:'01069550974',owner:'محمد سامي أنور إسماعيل',ownerPhone:'01000194770',groups:[],countdownExams:[]};
    let editingCountdownId=null, countdownTimer=null, matrixToastTimer=null;
    let matrixPresenceTimer=null, matrixMembersRefreshTimer=null, matrixMembersCache=[], matrixMemberActionId=null;

    function cloudConfigured(){const c=window.MATRIX_CONFIG||{};return Boolean(c.SUPABASE_URL&&c.SUPABASE_ANON_KEY&&!c.SUPABASE_URL.includes('YOUR_')&&!c.SUPABASE_ANON_KEY.includes('YOUR_'));}
    function setCloudStatus(online,message){document.getElementById('cloudDot').classList.toggle('online',online);document.getElementById('cloudStatus').textContent=message;}
    function safeText(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
    function safeHttpUrl(value){try{const parsed=new URL(String(value||''),window.location.href);if(!['https:','http:'].includes(parsed.protocol)||parsed.username||parsed.password)return '';return parsed.href;}catch{return '';}}
    function getMatrixCategories(){
      const saved=Array.isArray(siteSettings.matrixCategories)?siteSettings.matrixCategories:[];
      const defaults=MATRIX_DEFAULT_CATEGORIES.map(base=>{const override=saved.find(item=>item.key===base.key)||{};return {...base,...override,key:base.key,core:true,visible:override.visible!==false};});
      const custom=saved.filter(item=>item&&item.key&&!MATRIX_DEFAULT_CATEGORIES.some(base=>base.key===item.key)).map(item=>({...item,core:false,visible:item.visible!==false}));
      return [...defaults,...custom];
    }
    function syncMatrixCategoryMaps(){
      CATEGORY_NAMES={};CATEGORY_DESCRIPTIONS={};
      getMatrixCategories().forEach(item=>{CATEGORY_NAMES[item.key]=item.label;CATEGORY_DESCRIPTIONS[item.key]=item.description||'';});
    }
    function matrixCategoryIcon(item){
      const icons={
        summaries:'<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5V19a2 2 0 0 1 2-2h14M8 7h8M8 11h7"/></svg>',
        solutions:'<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5M8.5 11h7M8.5 15l2 2 5-5"/></svg>',
        library:'<svg viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/></svg>',
        exams:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m10 12 1.4 1.4L15 10"/></svg>'
      };
      return icons[item.key]||safeText(item.icon||'✨');
    }
    function renderHomeCategoryCards(){
      const box=document.getElementById('matrixHomeCategories');if(!box)return;
      box.innerHTML=getMatrixCategories().filter(item=>item.visible!==false).map(item=>'<button class="home-card" type="button" onclick="openSection(\''+safeText(item.key)+'\')"><span class="home-icon" aria-hidden="true">'+matrixCategoryIcon(item)+'</span><span><h2>'+safeText(item.label)+'</h2><p>'+safeText(item.description||'افتح القسم واستعرض محتواه')+'</p></span></button>').join('');
    }
    function renderCategoryCards(){
      const box=document.getElementById('matrixCategoryGrid');if(!box)return;
      box.innerHTML=getMatrixCategories().filter(item=>item.visible!==false).map(item=>{
        const count=item.key==='exams'?examBanks.length+resources.filter(x=>x.category==='exams').length:resources.filter(x=>x.category===item.key).length;
        const unit=item.key==='exams'?'اختبار/ملف':'ملف';
        return '<button class="category-card" data-category="'+safeText(item.key)+'" type="button" onclick="selectCategory(\''+safeText(item.key)+'\')"><div class="cat-top"><span class="cat-icon category-emoji">'+matrixCategoryIcon(item)+'</span><span class="cat-count" id="count-'+safeText(item.key)+'">'+count+' '+unit+'</span></div><div><h3>'+safeText(item.label)+'</h3><p>'+safeText(item.description||'')+'</p></div></button>';
      }).join('');
    }
    function renderCategoryOptions(){
      const allCategories=getMatrixCategories();
      const categories=allCategories.filter(item=>item.visible!==false);
      const fileSelect=document.getElementById('fileCategory');
      if(fileSelect){const current=fileSelect.value;fileSelect.innerHTML=categories.map(item=>'<option value="'+safeText(item.key)+'">'+safeText(item.label)+'</option>').join('');if(categories.some(item=>item.key===current))fileSelect.value=current;}
      const editSelect=document.getElementById('matrixEditCategory');
      if(editSelect){const current=editSelect.value;editSelect.innerHTML=allCategories.map(item=>'<option value="'+safeText(item.key)+'">'+safeText(item.label)+(item.visible===false?' (مخفي)':'')+'</option>').join('');if(allCategories.some(item=>item.key===current))editSelect.value=current;}
    }
    function suggestMatrixCategoryIcon(label){
      const value=String(label||'').toLowerCase().normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه');
      if(/طفل|طفول|اطفال/.test(value))return '🧒';
      if(/شيت|حل|اجاب|اجابه/.test(value))return '📝';
      if(/ملخص|تلخيص|مذكر/.test(value))return '📒';
      if(/امتحان|اختبار/.test(value))return '🎯';
      if(/محاضر|شرح|درس/.test(value))return '🎓';
      if(/كتاب|مراجع|مكتبه/.test(value))return '📚';
      if(/ملف|مرفقات/.test(value))return '📁';
      if(/واجب|تكليف/.test(value))return '🧩';
      return '✨';
    }
    async function persistMatrixCategories(next){
      if(!ensureAdmin())return false;
      try{
        const settings={...siteSettings,matrixCategories:next};
        const {error}=await db.from('site_settings').upsert({id:true,settings},{onConflict:'id'});
        if(error)throw error;
        siteSettings=settings;syncMatrixCategoryMaps();if(!getMatrixCategories().some(item=>item.key===manageSelectedCategory))manageSelectedCategory='';renderHomeCategoryCards();renderCategoryCards();renderCategoryOptions();updateCounts();if(!getMatrixCategories().some(item=>item.key===activeCategory&&item.visible!==false)){const first=getMatrixCategories().find(item=>item.visible!==false);if(first){activeCategory=first.key;document.getElementById('panelTitle').textContent=first.label;document.getElementById('panelSubtitle').textContent=first.description||'';}}renderContent();await renderManage();
        return true;
      }catch(error){alert('تعذر حفظ الأقسام: '+(error.message||'حاول مرة أخرى.'));return false;}
    }
    let editingMatrixCategoryKey=null;
    function openMatrixCategoryEditor(key=null){
      if(!ensureAdmin())return;
      editingMatrixCategoryKey=key;
      const item=key?getMatrixCategories().find(x=>x.key===key):null;
      document.getElementById('matrixCategoryEditorTitle').textContent=item?'تعديل القسم':'إضافة قسم جديد';
      document.getElementById('matrixCategoryName').value=item?.label||'';
      document.getElementById('matrixCategoryDescription').value=item?.description||'';
      const icon=document.getElementById('matrixCategoryIcon');
      if(icon){if(item?.icon)icon.value=item.icon;else icon.value=suggestMatrixCategoryIcon('');}
      showMatrixOverlay('matrixCategoryEditorOverlay');
    }
    async function saveMatrixCategory(){
      if(!ensureAdmin())return;
      const label=document.getElementById('matrixCategoryName').value.trim();
      const description=document.getElementById('matrixCategoryDescription').value.trim();
      const icon=document.getElementById('matrixCategoryIcon').value;
      if(!label){alert('اكتب اسم القسم أولًا.');return;}
      const normalizedLabel=label.toLocaleLowerCase('ar').trim();
      if(getMatrixCategories().some(item=>item.key!==editingMatrixCategoryKey&&item.label.toLocaleLowerCase('ar').trim()===normalizedLabel)){alert('يوجد قسم بنفس الاسم بالفعل. اختر اسمًا مختلفًا.');return;}
      const next=getMatrixCategories().map(({core, ...item})=>item);
      if(editingMatrixCategoryKey){
        const index=next.findIndex(item=>item.key===editingMatrixCategoryKey);
        if(index<0)return;
        next[index]={...next[index],label,description,icon};
      }else{
        const key='custom_'+Date.now().toString(36);
        next.push({key,label,description,icon,visible:true});
      }
      const saved=await persistMatrixCategories(next);
      if(saved){closeOverlay('matrixCategoryEditorOverlay');showMatrixToast('تم حفظ القسم ✓');}
    }
    async function toggleMatrixCategoryVisibility(key){
      if(!ensureAdmin())return;
      const current=getMatrixCategories().find(item=>item.key===key);
      if(current?.visible!==false&&getMatrixCategories().filter(item=>item.visible!==false).length<=1){alert('لازم يفضل قسم واحد على الأقل ظاهرًا للطلاب.');return;}
      const next=getMatrixCategories().map(({core,...item})=>item.key===key?{...item,visible:item.visible===false}:item);
      await persistMatrixCategories(next);
    }
    async function deleteMatrixCategory(key){
      if(!ensureAdmin())return;
      const item=getMatrixCategories().find(x=>x.key===key);if(!item)return;
      if(item.core){await toggleMatrixCategoryVisibility(key);return;}
      const count=resources.filter(x=>x.category===key).length;
      if(count){alert('القسم يحتوي على '+count+' ملف. انقل الملفات أولًا إلى قسم آخر من خلال «تعديل البيانات»، ثم احذف القسم. لم يتم حذف أي محتوى.');return;}
      if(!confirm('حذف قسم «'+item.label+'»؟ لن يتم حذف أي ملفات أو بيانات.'))return;
      const next=getMatrixCategories().filter(x=>x.key!==key).map(({core,...entry})=>entry);
      await persistMatrixCategories(next);
    }

    function categoryLabel(category){return CATEGORY_NAMES[category]||'ملفات';}
    let matrixDynamicIslandSequence=0;
    function matrixToastStage(){
      let root=document.getElementById('matrixDynamicIsland');
      if(!root){root=document.createElement('div');root.id='matrixDynamicIsland';root.className='matrix-toast-stage';root.setAttribute('aria-live','polite');root.setAttribute('aria-atomic','false');document.body.appendChild(root);}
      let pinned=document.getElementById('matrixPinnedNotifications');
      if(!pinned){pinned=document.createElement('div');pinned.id='matrixPinnedNotifications';pinned.className='matrix-pinned-notifications';pinned.setAttribute('aria-live','polite');document.body.appendChild(pinned);}
      return root;
    }
    window.MATRIXNotify=function(message,type='success',options={}){
      const text=String(message||'').trim();if(!text)return;
      const root=matrixToastStage(),sequence=++matrixDynamicIslandSequence;
      const kind=options.kind||(['error','hint'].includes(type)?type:'success');
      root.replaceChildren();
      const toast=document.createElement('div');toast.className='matrix-dynamic-island '+kind;toast.dataset.channel=String(options.channel||'app');toast.setAttribute('role','status');
      const icon=document.createElement('span');icon.className='matrix-dynamic-island-icon';icon.textContent=options.icon||(kind==='error'?'!':kind==='hint'?'✦':'✓');icon.setAttribute('aria-hidden','true');
      const copy=document.createElement('div');copy.className='matrix-dynamic-island-copy';
      const title=document.createElement('strong');title.textContent=String(options.title||(kind==='error'?'تنبيه من MATRIX':kind==='hint'?'مساعدة من MATRIX':'تم بنجاح'));
      const detail=document.createElement('span');detail.textContent=text;copy.append(title,detail);
      const close=document.createElement('button');close.type='button';close.className='matrix-toast-close';close.textContent='×';close.setAttribute('aria-label','إغلاق التنبيه');close.addEventListener('click',()=>{if(sequence===matrixDynamicIslandSequence)toast.remove();});
      if(options.pin!==false){
       const pin=document.createElement('button');pin.type='button';pin.className='matrix-toast-pin';pin.textContent='تثبيت';
       pin.addEventListener('click',()=>{const item=document.createElement('div');item.className='matrix-pinned-item '+kind;item.textContent=text;const pinnedClose=document.createElement('button');pinnedClose.type='button';pinnedClose.textContent='×';pinnedClose.setAttribute('aria-label','إغلاق التنبيه المثبت');pinnedClose.addEventListener('click',()=>item.remove());item.appendChild(pinnedClose);document.getElementById('matrixPinnedNotifications').appendChild(item);toast.remove();});
       toast.append(icon,copy,pin,close);
      }else toast.append(icon,copy,close);
      root.appendChild(toast);
      requestAnimationFrame(()=>{if(sequence===matrixDynamicIslandSequence)toast.classList.add('is-visible');});
      const duration=Math.max(1200,Number(options.duration)||(kind==='error'?6500:4200));
      window.setTimeout(()=>{if(sequence!==matrixDynamicIslandSequence)return;toast.classList.remove('is-visible');window.setTimeout(()=>{if(sequence===matrixDynamicIslandSequence)toast.remove();},260);},duration);
    };
    function showMessage(id,message,type='success'){const el=document.getElementById(id);if(!el)return;el.className=type==='error'?'error-msg':'success-msg';el.textContent=message;if(window.MATRIXNotify)window.MATRIXNotify(message,type);}
    function clearMessage(id){const el=document.getElementById(id);el.className='';el.textContent='';}

    function applyTheme(theme){
      const light=theme==='light';document.body.classList.toggle('light-theme',light);
      const label=document.getElementById('themeStateLabel'),toggle=document.getElementById('matrixAppearanceToggle');
      if(label)label.textContent=light?'فاتح':'داكن';
      if(toggle){toggle.setAttribute('aria-pressed',light?'true':'false');toggle.setAttribute('aria-label',light?'التبديل إلى الوضع الداكن':'التبديل إلى الوضع الفاتح');}
      try{localStorage.setItem('matrix-theme',light?'light':'dark');}catch(e){}
    }
    function toggleTheme(){const next=document.body.classList.contains('light-theme')?'dark':'light';applyTheme(next);}
    const MATRIX_ACCENTS={
      red:{main:'#e50914',deep:'#b90610',rgb:'229,9,20'},
      blue:{main:'#2878ee',deep:'#1754b4',rgb:'40,120,238'},
      violet:{main:'#9857e8',deep:'#6f35b7',rgb:'152,87,232'},
      green:{main:'#159b72',deep:'#0b7052',rgb:'21,155,114'},
      gold:{main:'#c79a2b',deep:'#95701d',rgb:'199,154,43'}
    };
    function setMatrixAccent(name){
      const key=Object.prototype.hasOwnProperty.call(MATRIX_ACCENTS,name)?name:'red';
      const colors=MATRIX_ACCENTS[key],root=document.documentElement;
      root.style.setProperty('--red',colors.main);
      root.style.setProperty('--red2',colors.deep);
      root.style.setProperty('--accent-soft',`rgba(${colors.rgb},.14)`);
      root.style.setProperty('--matrix-accent',colors.main);
      root.style.setProperty('--matrix-accent-deep',colors.deep);
      root.style.setProperty('--matrix-accent-rgb',colors.rgb);
      root.style.setProperty('--matrix-accent-glow',`rgba(${colors.rgb},.24)`);
      root.dataset.matrixAccent=key;
      document.querySelectorAll('.accent-swatch').forEach(button=>{
        const active=button.dataset.accent===key;
        button.classList.toggle('active',active);
        button.setAttribute('aria-pressed',active?'true':'false');
      });
      try{localStorage.setItem('matrix-accent',key);}catch(e){}
    }
    (function initMatrixAccent(){let name='red';try{name=localStorage.getItem('matrix-accent')||'red';}catch(e){}setMatrixAccent(name);})();

    (function initTheme(){let theme='dark';try{theme=localStorage.getItem('matrix-theme')||'dark';}catch(e){}applyTheme(theme);})();

    async function init(){
      syncMatrixCategoryMaps();renderHomeCategoryCards();renderCategoryCards();renderCategoryOptions();
      if(cloudConfigured()&&window.supabase?.createClient){
        const c=window.MATRIX_CONFIG;db=window.supabase.createClient(c.SUPABASE_URL,c.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:window.localStorage,storageKey:'matrix-supabase-auth-v1'}});
        db.auth.onAuthStateChange((event,session)=>{
          if(event==='PASSWORD_RECOVERY'){
            showMatrixOverlay('studentRecoveryOverlay');
            clearMessage('studentRecoveryMessage');
          }
          // OAuth providers return to this page. Verify the role after the auth callback
          // has completed, then close the sign-in dialog only for a valid MATRIX account.
          if(event==='SIGNED_IN'&&session?.user){
            setTimeout(async()=>{
              const valid=await restoreAuthSession(session.user);
              updateAccountButton();
              if(valid){
                closeOverlay('studentAuthOverlay');
                const message=isAdmin?'تم تسجيل دخول الإدارة بنجاح.':'تم تسجيل دخولك إلى MATRIX بنجاح.';
                console.info(message);
                
              }else{
                showMessage('studentAuthMessage','تم الرجوع من مزود الدخول، لكن تعذر التحقق من دور الحساب في MATRIX. راجع إعداد حسابك.','error');
              }
            },0);
          }
        });
        setCloudStatus(true,'المكتبة متصلة');
        await loadSiteSettings();
        await loadPublicContent();
        const {data}=await db.auth.getSession();if(data?.session){await restoreAuthSession(data.session.user);}updateAccountButton();
        const authParams=new URLSearchParams(window.location.search);
        const authError=authParams.get('error_description')||authParams.get('error');
        if(authError){
          const readable=authError.replace(/\+/g,' ').slice(0,240);
          showMessage('studentAuthMessage','تعذر إكمال تسجيل الدخول الخارجي: '+readable,'error');
          showMatrixOverlay('studentAuthOverlay');
          authParams.delete('error');authParams.delete('error_description');authParams.delete('error_code');
          const cleanUrl=window.location.pathname+(authParams.toString()?'?'+authParams.toString():'')+window.location.hash;
          window.history.replaceState({},document.title,cleanUrl);
        }
      }else{
        setCloudStatus(false,'المنصة جاهزة — يلزم ربط التخزين السحابي لنشر الملفات');
        resources=[];examBanks=[];syncMatrixCategoryMaps();renderHomeCategoryCards();renderCategoryCards();renderCategoryOptions();renderContent();updateCounts();
        document.getElementById('loginSetupWarning').textContent='لم يتم ربط Supabase بعد. أكمل خطوات ملف تعليمات التشغيل، ثم ضع بيانات المشروع في config.js لتفعيل رفع الملفات وحساب المدير.';
      }
      if(db)initMatrixVisitorTracking();
    }
    async function loadSiteSettings(){
      if(!db)return;
      try{const {data,error}=await db.from('site_settings').select('settings').eq('id',true).maybeSingle();if(error)throw error;if(data?.settings){siteSettings={...siteSettings,...data.settings};}if(!Array.isArray(siteSettings.countdownExams))siteSettings.countdownExams=[];syncMatrixCategoryMaps();renderHomeCategoryCards();renderCategoryCards();renderCategoryOptions();renderContactSettings();renderCountdownAdminList();}
      catch(error){console.warn('تعذر تحميل إعدادات التواصل:',error);syncMatrixCategoryMaps();renderHomeCategoryCards();renderCategoryCards();renderCategoryOptions();renderContactSettings();}
    }
    function normalizeWhatsappPhone(value){return String(value||'').replace(/[^0-9]/g,'').replace(/^0/,'20');}
    function getWhatsappPhones(){if(Array.isArray(siteSettings.phones))return siteSettings.phones;const legacy=siteSettings.phone||'01069550974';return legacy?[{name:siteSettings.suggestionName||'Dragon',phone:legacy}]:[];}
    function renderContactSettings(){
      const ownerPhone=String(siteSettings.ownerPhone||'01000194770').replace(/[^0-9+]/g,'');
      const ownerUrl='tel:'+ownerPhone;
      const ownerLink=document.getElementById('contactOwnerLink');const ownerName=document.getElementById('contactOwnerName');
      [ownerLink,ownerName].forEach(link=>{if(link){link.href=ownerUrl;link.removeAttribute('target');link.removeAttribute('rel');}});
      const ownerInput=document.getElementById('settingsOwnerPhone');if(ownerInput)ownerInput.value=siteSettings.ownerPhone||'01000194770';const zoneInput=document.getElementById('matrixClockZoneInput');if(zoneInput)zoneInput.value=siteSettings.timeZone||'Africa/Cairo';const cityInput=document.getElementById('matrixClockCityInput');if(cityInput)cityInput.value=siteSettings.timeCity||'Cairo · Egypt';
      const phoneBox=document.getElementById('publicWhatsappPhones');
      if(phoneBox){const phones=getWhatsappPhones().filter(item=>item.name&&String(item.phone||'').replace(/\D/g,'').length>=10);phoneBox.innerHTML=phones.map(item=>{const normalized=normalizeWhatsappPhone(item.phone);return '<a class="menu-whatsapp-contact" href="https://wa.me/'+safeText(normalized)+'" target="_blank" rel="noopener noreferrer"><strong>'+safeText(item.name)+'</strong><span aria-hidden="true">◉</span></a>';}).join('')||'<span class="menu-empty">لا توجد أرقام مضافة حاليًا</span>';}
      const groupBox=document.getElementById('publicWhatsappGroups');
      if(groupBox){const groups=(siteSettings.groups||[]).filter(g=>g.name&&/^https:\/\//i.test(g.url||''));groupBox.innerHTML=groups.map(g=>'<a class="menu-group-link" href="'+safeText(g.url)+'" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">◉ </span>'+safeText(g.name)+'</a>').join('')||'<span class="menu-empty">لا توجد جروبات مضافة حاليًا</span>';}
      renderWhatsappPhoneEditor();renderWhatsappGroupEditor();
    }
    function startMatrixClock(){
      const hour=document.getElementById('matrixClockHour'),minute=document.getElementById('matrixClockMinute'),second=document.getElementById('matrixClockSecond');
      if(!hour||!minute||!second)return;
      const tick=()=>{
        const zone=String(siteSettings.timeZone||'Africa/Cairo').trim()||'Africa/Cairo';
        const displayCity=String(siteSettings.timeCity||'Cairo · Egypt').trim()||'Cairo · Egypt';
        const now=new Date();let parts;
        try{parts=new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(now);}
        catch(_){parts=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(now);}
        const get=k=>Number(parts.find(p=>p.type===k)?.value||0),h=get('hour'),m=get('minute'),sec=get('second');
        hour.style.transform='translateX(-50%) rotate('+(h%12*30+m*.5)+'deg)';
        minute.style.transform='translateX(-50%) rotate('+(m*6+sec*.1)+'deg)';
        second.style.transform='translateX(-50%) rotate('+(sec*6)+'deg)';
        const time=document.getElementById('matrixClockTime'),date=document.getElementById('matrixClockDate'),city=document.getElementById('matrixClockCity');
        if(time)time.textContent=new Intl.DateTimeFormat('en-US',{timeZone:zone,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}).format(now);
        if(date)date.textContent=new Intl.DateTimeFormat('en-GB',{timeZone:zone,weekday:'short',day:'2-digit',month:'short',year:'numeric'}).format(now);
        if(city)city.textContent=displayCity;
        const card=document.querySelector('.matrix-clock-card');if(card)card.dataset.localTimeZone=zone;
      };
      tick();if(window.matrixClockInterval)clearInterval(window.matrixClockInterval);window.matrixClockInterval=setInterval(tick,1000);
    }
    function initDetachedMatrixMenu(){
      const menu=document.querySelector('.site-menu');
      if(!menu||menu.dataset.portalReady==='1')return;
      const backdrop=menu.querySelector('.site-menu-backdrop');
      const panel=menu.querySelector('.site-menu-list');
      const trigger=menu.querySelector('summary');
      if(!backdrop||!panel||!trigger)return;
      // Move the fixed layers to body: transformed/filtered ancestors can no longer trap them.
      document.body.appendChild(backdrop);
      document.body.appendChild(panel);
      const leaderboardButton=document.getElementById('matrixLeaderboardMenuButton');
      if(leaderboardButton&&!leaderboardButton.dataset.clickBound){
        leaderboardButton.addEventListener('click',event=>{
          event.preventDefault();
          try{openMatrixLeaderboard();closeSiteMenu(true);}
          catch(error){console.error('تعذر فتح قائمة المتصدرين:',error);if(window.MATRIXNotify)window.MATRIXNotify('تعذر فتح قائمة المتصدرين. أعد المحاولة.','error');}
        });
        leaderboardButton.dataset.clickBound='1';
      }
      menu.dataset.portalReady='1';
      menu.addEventListener('toggle',()=>{
        document.body.classList.toggle('matrix-menu-open',menu.open);
        trigger.setAttribute('aria-expanded',menu.open?'true':'false');
      });
      trigger.addEventListener('click',event=>{
        event.preventDefault();
        if(!menu.open){
          const openMenu=()=>{
            if(history.state?.matrixMenu)history.replaceState({matrixView:matrixCurrentView},'',window.location.href);
            history.pushState({matrixMenu:true,matrixView:matrixCurrentView},'',window.location.href);
            menu.dataset.matrixHistory='1';menu.open=true;
          };
          if(guardExamNavigation(openMenu))return;
          openMenu();
        }else closeSiteMenu();
      });
      backdrop.addEventListener('click',closeSiteMenu);
    }
    let matrixHistoryHandlingPop=false;
    function closeSiteMenu(skipHistory=false){
      const menu=document.querySelector('.site-menu');
      if(menu)menu.open=false;
      document.body.classList.remove('matrix-menu-open');
      const trigger=menu?.querySelector('summary');if(trigger)trigger.setAttribute('aria-expanded','false');
      if(menu?.dataset.matrixHistory==='1'){
        menu.dataset.matrixHistory='0';
        if(!matrixHistoryHandlingPop&&history.state?.matrixMenu){
          if(skipHistory)history.replaceState({matrixView:matrixCurrentView},'',window.location.href);
          else history.back();
        }
      }
    }
    document.addEventListener('keydown',event=>{if(event.key==='Escape')closeSiteMenu();});
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{initDetachedMatrixMenu();updateMatrixWelcome();startMatrixClock();startMatrixStudyDuaRotation();},{once:true});else{initDetachedMatrixMenu();updateMatrixWelcome();startMatrixClock();}

    function initQuickCarousel(){
      const track=document.getElementById('quickCarouselTrack'),dots=document.getElementById('quickCarouselDots');
      if(!track||!dots)return;
      const cards=[...track.querySelectorAll('.quick-card')],buttons=[...dots.querySelectorAll('button')];
      let scheduled=false;
      const update=()=>{
        scheduled=false;const box=track.getBoundingClientRect(),center=(box.left+box.right)/2;let active=0,best=Infinity;
        cards.forEach((card,index)=>{const r=card.getBoundingClientRect(),d=Math.abs((r.left+r.right)/2-center);if(d<best){best=d;active=index;}});
        buttons.forEach((button,index)=>{button.classList.toggle('active',index===active);button.setAttribute('aria-current',index===active?'true':'false');});
      };
      track.addEventListener('scroll',()=>{if(!scheduled){scheduled=true;requestAnimationFrame(update); }},{passive:true});
      track.addEventListener('keydown',event=>{if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;event.preventDefault();const rtl=getComputedStyle(track).direction==='rtl';const step=(event.key==='ArrowRight')?(rtl?-1:1):(rtl?1:-1);const current=cards.findIndex(card=>{const r=card.getBoundingClientRect(),b=track.getBoundingClientRect();return r.left<b.right&&r.right>b.left;});quickSlideTo(Math.max(0,Math.min(cards.length-1,(current<0?0:current)+step)));});
      window.addEventListener('resize',update,{passive:true});update();
    }
    function quickSlideTo(index){
      const track=document.getElementById('quickCarouselTrack');if(!track)return;
      const card=track.children[index];if(!card)return;
      // Move only the horizontal carousel; never pull the whole page vertically.
      const trackRect=track.getBoundingClientRect(),cardRect=card.getBoundingClientRect();
      const delta=(cardRect.left+cardRect.right-trackRect.left-trackRect.right)/2;
      track.scrollBy({left:delta,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    }
    function openQuickSearch(){
      closeSiteMenu(true);openSection('summaries');
      const field=document.getElementById('searchBox');if(field){field.placeholder='ابحث في ملفات MATRIX...';setTimeout(()=>field.focus(),180);}
    }
    function openLatestUpdates(){
      const rows=[
        ...resources.map(item=>({date:item.created_at,title:item.title,sub:item.subject||'ملف دراسي',kind:'ملف جديد'})),
        ...examBanks.map(item=>({date:item.created_at,title:item.title,sub:item.subject||'اختبار',kind:'اختبار جديد'}))
      ].filter(item=>item.title).sort((a,b)=>new Date(b.date||0)-new Date(a.date||0)).slice(0,8);
      let html='<p class="hint">أحدث الملفات والاختبارات المنشورة في MATRIX.</p>';
      html+=rows.length?'<div class="updates-list">'+rows.map(item=>`<article class="update-item"><span class="update-kind">${safeText(item.kind)}</span><strong>${safeText(item.title)}</strong><small>${safeText(item.sub)}${item.date?' • '+new Date(item.date).toLocaleDateString('ar-EG'):''}</small></article>`).join('')+'</div>':'<div class="empty">لا توجد تحديثات منشورة بعد. ستظهر الملفات والاختبارات الجديدة هنا تلقائيًا.</div>';
      document.getElementById('infoTitle').textContent='آخر تحديثات MATRIX';
      document.getElementById('infoContent').innerHTML=html;
      showMatrixOverlay('infoOverlay');
    }
    function openSuggestionWhatsApp(){const menu=document.querySelector('.site-menu');const trigger=menu?.querySelector('summary');if(menu&&!menu.open)trigger?.click();const list=document.querySelector('.suggestion-menu');if(list){list.open=true;requestAnimationFrame(()=>list.scrollIntoView({block:'nearest',behavior:'smooth'}));}}
    function toggleContactEditor(button){const card=button.closest('.contact-editor-card');if(!card)return;const fields=card.querySelectorAll('input');const enable=[...fields].some(field=>field.disabled);fields.forEach(field=>field.disabled=!enable);button.textContent=enable?'✓ تم':'✎ تعديل';}
    function renderWhatsappPhoneEditor(){
      const box=document.getElementById('whatsappPhoneEditor');if(!box)return;const rows=getWhatsappPhones();
      box.innerHTML=rows.map((item,i)=>'<article class="contact-editor-card"><div class="contact-editor-head"><details class="contact-row-details"><summary>'+safeText(item.name||'رقم واتساب جديد')+'</summary><div class="contact-editor-fields"><div><label class="field-label">الاسم الظاهر</label><input class="field" data-phone-name="'+i+'" value="'+safeText(item.name||'')+'" placeholder="الاسم الذي سيظهر للطلاب" disabled></div><div><label class="field-label">رقم واتساب (سري عن الطلاب)</label><input class="field" data-phone-number="'+i+'" type="tel" inputmode="tel" value="'+safeText(item.phone||'')+'" placeholder="010xxxxxxxx" disabled></div></div></details><div class="contact-action-row"><button type="button" class="contact-icon-button add" title="إضافة رقم" aria-label="إضافة رقم" onclick="addWhatsappPhoneRow()">＋</button><button type="button" class="contact-icon-button edit" title="تعديل" aria-label="تعديل" onclick="toggleContactEditor(this)">✎</button><button type="button" class="contact-icon-button remove" title="حذف فورًا" aria-label="حذف" onclick="removeWhatsappPhoneRow('+i+')">×</button></div></div></article>').join('')||'<div class="empty">لم تضف أي أرقام بعد. اضغط + لإضافة رقم واتساب.</div>';
    }
    function addWhatsappPhoneRow(){if(!ensureAdmin())return;siteSettings.phones=getWhatsappPhones();siteSettings.phones.push({name:'',phone:''});renderWhatsappPhoneEditor();const i=siteSettings.phones.length-1;document.querySelectorAll('[data-phone-name="'+i+'"],[data-phone-number="'+i+'"]').forEach(field=>field.disabled=false);const details=document.querySelectorAll('#whatsappPhoneEditor .contact-row-details')[i];if(details)details.open=true;document.querySelector('[data-phone-name="'+i+'"]')?.focus();}
    async function persistContactLists(){if(!ensureAdmin())return;const ownerPhone=document.getElementById('settingsOwnerPhone')?.value.trim()||siteSettings.ownerPhone||'01000194770';const settings={...siteSettings,phone:(siteSettings.phones||[])[0]?.phone||'',phones:siteSettings.phones||[],groups:siteSettings.groups||[],ownerPhone};const {error}=await db.from('site_settings').upsert({id:true,settings},{onConflict:'id'});if(error){showMessage('contactSettingsMessage','تعذر حفظ الحذف: '+error.message,'error');return false;}siteSettings=settings;renderContactSettings();showMessage('contactSettingsMessage','تم الحذف وحفظ التغيير فورًا.');return true;}
    async function removeWhatsappPhoneRow(index){if(!ensureAdmin())return;const rows=[...document.querySelectorAll('[data-phone-name]')].map(input=>({name:input.value.trim(),phone:document.querySelector('[data-phone-number="'+input.dataset.phoneName+'"]')?.value.trim()||''}));if(rows.length)siteSettings.phones=rows.filter(item=>item.name||item.phone);else siteSettings.phones=getWhatsappPhones();siteSettings.phones.splice(index,1);if(await persistContactLists())renderWhatsappPhoneEditor();}
    function renderWhatsappGroupEditor(){
      const box=document.getElementById('whatsappGroupEditor');if(!box)return;
      box.innerHTML=(siteSettings.groups||[]).map((g,i)=>'<article class="contact-editor-card"><div class="contact-editor-head"><details class="contact-row-details"><summary>'+safeText(g.name||'جروب جديد')+'</summary><div class="contact-editor-fields"><div><label class="field-label">اسم الجروب</label><input class="field" data-group-name="'+i+'" value="'+safeText(g.name||'')+'" placeholder="اسم الجروب الظاهر للطلاب" disabled></div><div><label class="field-label">رابط دعوة واتساب</label><input class="field" data-group-url="'+i+'" type="url" value="'+safeText(g.url||'')+'" placeholder="https://chat.whatsapp.com/..." disabled></div></div></details><div class="contact-action-row"><button type="button" class="contact-icon-button add" title="إضافة جروب" aria-label="إضافة جروب" onclick="addWhatsappGroupRow()">＋</button><button type="button" class="contact-icon-button edit" title="تعديل" aria-label="تعديل" onclick="toggleContactEditor(this)">✎</button><button type="button" class="contact-icon-button remove" title="حذف فورًا" aria-label="حذف" onclick="removeWhatsappGroupRow('+i+')">×</button></div></div></article>').join('')||'<div class="empty">لم تضف أي جروبات بعد.</div>';
    }
    function addWhatsappGroupRow(){if(!ensureAdmin())return;siteSettings.groups=siteSettings.groups||[];siteSettings.groups.push({name:'',url:''});renderWhatsappGroupEditor();const i=siteSettings.groups.length-1;document.querySelectorAll('[data-group-name="'+i+'"],[data-group-url="'+i+'"]').forEach(field=>field.disabled=false);const details=document.querySelectorAll('#whatsappGroupEditor .contact-row-details')[i];if(details)details.open=true;document.querySelector('[data-group-name="'+i+'"]')?.focus();}
    async function removeWhatsappGroupRow(index){if(!ensureAdmin())return;const rows=[...document.querySelectorAll('[data-group-name]')].map(input=>({name:input.value.trim(),url:document.querySelector('[data-group-url="'+input.dataset.groupName+'"]')?.value.trim()||''}));if(rows.length)siteSettings.groups=rows.filter(item=>item.name||item.url);siteSettings.groups.splice(index,1);if(await persistContactLists())renderWhatsappGroupEditor();}
    async function saveContactSettings(){
      if(!ensureAdmin())return;clearMessage('contactSettingsMessage');
      const ownerPhone=document.getElementById('settingsOwnerPhone').value.trim();
      const timeZone=document.getElementById('matrixClockZoneInput')?.value.trim()||'Africa/Cairo';const timeCity=document.getElementById('matrixClockCityInput')?.value.trim()||'Cairo · Egypt';try{new Intl.DateTimeFormat('ar-EG',{timeZone}).format(new Date());}catch(_){showMessage('contactSettingsMessage','المنطقة الزمنية غير صحيحة. استخدم صيغة مثل Africa/Cairo.','error');return;}
      if(ownerPhone.replace(/\D/g,'').length<10){showMessage('contactSettingsMessage','تأكد من كتابة رقم «تواصل معنا» بشكل صحيح.','error');return;}
      const phoneRows=[...document.querySelectorAll('[data-phone-name]')].map(input=>{const i=Number(input.dataset.phoneName);const number=document.querySelector('[data-phone-number="'+i+'"]')?.value.trim()||'';return {name:input.value.trim(),phone:number};}).filter(item=>item.name||item.phone);
      if(phoneRows.some(item=>!item.name||item.phone.replace(/\D/g,'').length<10)){showMessage('contactSettingsMessage','أكمل الاسم ورقم واتساب صحيحًا لكل جهة تواصل.','error');return;}
      const groupRows=[...document.querySelectorAll('[data-group-name]')].map(input=>{const i=Number(input.dataset.groupName);const urlInput=document.querySelector('[data-group-url="'+i+'"]');return {name:input.value.trim(),url:(urlInput?.value||'').trim()};}).filter(g=>g.name||g.url);
      if(groupRows.some(g=>!g.name||!/^https:\/\//i.test(g.url))){showMessage('contactSettingsMessage','أكمل اسم ورابط كل جروب، ويجب أن يبدأ الرابط بـ https://','error');return;}
      if(!phoneRows.length){showMessage('contactSettingsMessage','أضف رقم واتساب واحدًا على الأقل لقسم «اقترح علينا».','error');return;}
      try{const settings={...siteSettings,phone:phoneRows[0].phone,phones:phoneRows,ownerPhone,groups:groupRows,timeZone,timeCity};const {error}=await db.from('site_settings').upsert({id:true,settings},{onConflict:'id'});if(error)throw error;siteSettings=settings;renderContactSettings();showMessage('contactSettingsMessage','تم حفظ أرقام وجروبات الواتساب وإعدادات الساعة بنجاح.');}
      catch(error){showMessage('contactSettingsMessage','تعذر حفظ الإعدادات: '+error.message,'error');}
    }
    async function loadPagedPublicTable(table,columns){
      const pageSize=400,rows=[];
      for(let offset=0;offset<100000;offset+=pageSize){
        let query=db.from(table).select(columns).order('created_at',{ascending:true}).order('id',{ascending:true}).range(offset,offset+pageSize-1);
        const result=await query;
        if(result.error)throw result.error;
        const page=result.data||[];
        rows.push(...page);
        if(page.length<pageSize)return rows;
      }
      throw new Error('تجاوز عدد السجلات الحد الوقائي للتحميل؛ أعد المحاولة أو تواصل مع الإدارة.');
    }
    let matrixPublicLoadPromise=null;
    async function loadPublicContent(){
      if(!db)return;
      if(matrixPublicLoadPromise)return matrixPublicLoadPromise;
      matrixPublicLoadPromise=(async()=>{
        try{
          const [files,exams]=await Promise.all([
            loadPagedPublicTable('materials','*'),
            loadPagedPublicTable('exams','id,title,subject,question_count,exam_type,html_path,html_url,html_assets,created_at')
          ]);
          resources=files.reverse();examBanks=exams.reverse();renderContent();updateCounts();
          const sharedExamId=new URLSearchParams(location.search).get('exam');
          if(sharedExamId&&examBanks.some(item=>item.id===sharedExamId)){const sharedExam=examBanks.find(item=>item.id===sharedExamId);history.replaceState({},document.title,location.pathname+location.hash);if(sharedExam?.exam_type==='html'||sharedExam?.exam_type==='link')openHtmlExam(sharedExamId);else{rememberPendingMatrixExam(sharedExamId);if(currentUser&&matrixPresenceVerified)void resumePendingMatrixExam();else if(!currentUser)openStudentAuth();}}
          void resumePendingMatrixExam();
        }catch(error){setCloudStatus(false,'تعذّر تحميل المكتبة');console.error(error);document.getElementById('contentArea').innerHTML='<div class="empty"><strong>تعذّر تحميل المحتوى</strong>تأكد من إعداد قاعدة البيانات وسياسات الوصول في Supabase.</div>';}
        finally{matrixPublicLoadPromise=null;}
      })();
      return matrixPublicLoadPromise;
    }
    let matrixProgressTimer=null;
    function startMatrixNavigation(){
      const bar=document.getElementById('matrixNavigationProgress');if(!bar)return;
      bar.classList.remove('is-done');bar.classList.add('is-active');bar.querySelector('span').style.width='18%';
      requestAnimationFrame(()=>{bar.querySelector('span').style.width='82%';});
      if(matrixProgressTimer)clearTimeout(matrixProgressTimer);
      matrixProgressTimer=setTimeout(()=>finishMatrixNavigation(),420);
    }
    function finishMatrixNavigation(){
      const bar=document.getElementById('matrixNavigationProgress');if(!bar)return;
      bar.classList.add('is-done');bar.querySelector('span').style.width='100%';
      setTimeout(()=>{bar.classList.remove('is-active','is-done');bar.querySelector('span').style.width='0';},220);
    }

    const matrixStudyDuas=[
      {text:'﴿رَبِّ زِدْنِي عِلْمًا﴾',source:'سورة طه · الآية 114'},
      {text:'﴿رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي﴾',source:'سورة طه · الآيتان 25–26'},
      {text:'اللهم لا سهل إلا ما جعلته سهلاً، وأنت تجعل الحزن إذا شئت سهلاً',source:'دعاء مأثور في طلب التيسير'},
      {text:'اللهم انفعني بما علمتني، وعلمني ما ينفعني، وزدني علماً',source:'دعاء في طلب العلم النافع'},
      {text:'يا حي يا قيوم برحمتك أستغيث، أصلح لي شأني كله',source:'دعاء مأثور'},
      {text:'﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾',source:'سورة طه · الآية 114'},
      {text:'اللهم إني أسألك علماً نافعاً، ورزقاً طيباً، وعملاً متقبلاً',source:'دعاء مأثور'}
    ];
    let matrixDuaTimer=null,lastMatrixDuaIndex=-1;
    function rotateMatrixStudyDua(){
      const text=document.getElementById('matrixDailyDuaText'),source=document.getElementById('matrixDailyDuaSource');
      if(!text||!source)return;
      let index=Math.floor(Math.random()*matrixStudyDuas.length);
      if(matrixStudyDuas.length>1&&index===lastMatrixDuaIndex)index=(index+1)%matrixStudyDuas.length;
      lastMatrixDuaIndex=index;
      const dua=matrixStudyDuas[index];
      text.animate?.([{opacity:.25,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:360,easing:'ease-out'});
      text.textContent=dua.text;source.textContent=dua.source;
    }
    function startMatrixStudyDuaRotation(){
      rotateMatrixStudyDua();
      if(matrixDuaTimer)clearInterval(matrixDuaTimer);
      matrixDuaTimer=setInterval(rotateMatrixStudyDua,30000);
    }

    function matrixGreeting(){const hour=new Date().getHours();return hour>=5&&hour<12?'صباح الخير':hour>=12&&hour<17?'نهارك سعيد':hour>=17&&hour<22?'مساء الخير':'ليلة هادئة';}
    function updateMatrixWelcome(){
      const title=document.getElementById('matrixWelcomeTitle'),subtitle=document.getElementById('matrixWelcomeSubtitle');if(!title||!subtitle)return;
      const greeting=matrixGreeting();
      if(isPrimaryAdminUser()&&isAdmin&&currentRole==='admin'){title.textContent='Welcome back ❤️ M.R: Mohamed Sami Anwar';subtitle.textContent='أهلاً بعودتك إلى مركز تعلّم MATRIX. كل شيء جاهز لخطوتك القادمة.';return;}
      if(currentUser){const meta=currentUser.user_metadata||{};const raw=meta.full_name||meta.name||meta.display_name||currentUser.email?.split('@')[0]||'طالب MATRIX';const first=String(raw).trim().split(/\s+/)[0];title.textContent=greeting+'، '+first+' 👋';subtitle.textContent='سعداء بوجودك في MATRIX. اختار القسم وابدأ مذاكرتك.';return;}
      title.textContent='أهلاً بك في MATRIX';subtitle.textContent='اختار القسم اللي محتاجه وابدأ رحلتك الدراسية';
    }

    let matrixCurrentView='home';
    function renderMatrixView(section){
      const allowed=[...getMatrixCategories().filter(item=>item.visible!==false).map(item=>item.key),'countdown'];
      const view=section==='home'?'home':(allowed.includes(section)?section:'home');
      matrixCurrentView=view;
      startMatrixNavigation();
      document.getElementById('homeView').style.display=view==='home'?'block':'none';
      document.getElementById('contentSection').classList.toggle('show',view!=='home'&&view!=='countdown');
      document.getElementById('countdownSection').classList.toggle('show',view==='countdown');
      if(view==='countdown'){renderCountdown();}
      else if(view!=='home')selectCategory(view);
      window.scrollTo({top:0,behavior:'smooth'});
    }
    function navigateMatrixView(view){
      if(history.state?.matrixMenu)history.replaceState({matrixView:view},'',window.location.href);
      else if(view!==matrixCurrentView)history.pushState({matrixView:view},'',window.location.href);
      renderMatrixView(view);
    }
    function guardExamNavigation(callback){
      const overlay=document.getElementById('examOverlay');
      if(!overlay?.classList.contains('show')||!activeExam||!examAttemptId||examSubmitted)return false;
      void closeOverlay('examOverlay',true).then(closed=>{if(closed)callback();});
      return true;
    }
    function openSection(section){
      const allowed=[...getMatrixCategories().filter(item=>item.visible!==false).map(item=>item.key),'countdown'];
      const view=allowed.includes(section)?section:'home';
      if(guardExamNavigation(()=>navigateMatrixView(view)))return;
      navigateMatrixView(view);
    }
    function goHome(){
      if(guardExamNavigation(()=>navigateMatrixView('home')))return;
      navigateMatrixView('home');
    }
    window.addEventListener('popstate',event=>{
      const menu=document.querySelector('.site-menu');
      if(menu?.open){
        matrixHistoryHandlingPop=true;closeSiteMenu(true);matrixHistoryHandlingPop=false;return;
      }
      const overlays=[...document.querySelectorAll('.overlay.show')];
      if(overlays.length){
        const topOverlay=overlays[overlays.length-1];
        // Returning from a child overlay to the exam's own history entry must keep the exam open.
        if(event.state?.matrixOverlay===topOverlay.id)return;
        if(topOverlay.id==='examOverlay'&&activeExam&&examAttemptId&&!examSubmitted){
          void confirmActiveExamExit().then(exited=>{
            if(!exited){history.pushState({matrixOverlay:'examOverlay',matrixView:matrixCurrentView},'',window.location.href);return;}
            matrixHistoryHandlingPop=true;topOverlay.classList.remove('show');history.replaceState({matrixView:matrixCurrentView},'',window.location.href);matrixHistoryHandlingPop=false;
          });
          return;
        }
        matrixHistoryHandlingPop=true;
        topOverlay.classList.remove('show');
        matrixHistoryHandlingPop=false;
        return;
      }
      renderMatrixView(event.state?.matrixView||'home');
    });
    function countdownDateTime(exam){return new Date(`${exam.date}T${exam.start}:00`);}
    function countdownEndDateTime(exam){return new Date(`${exam.date}T${exam.end}:00`);}
    function countdownParts(ms){const sec=Math.max(0,Math.floor(ms/1000));return {days:Math.floor(sec/86400),hours:Math.floor(sec%86400/3600),minutes:Math.floor(sec%3600/60),seconds:sec%60};}
    function pad2(n){return String(n).padStart(2,'0');}
    function formatCountdown(ms){const t=countdownParts(ms);return `${t.days}d · ${pad2(t.hours)}:${pad2(t.minutes)}:${pad2(t.seconds)}`;}
    function formatExamDate(date){const d=new Date(date+'T12:00:00');return new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'2-digit',month:'short',year:'numeric'}).format(d);}
    function escapeAttr(v){return safeText(v).replace(/`/g,'&#96;');}
    function renderCountdown(){
      const now=new Date();const list=(siteSettings.countdownExams||[]).slice().sort((a,b)=>countdownDateTime(a)-countdownDateTime(b));
      const upcoming=list.filter(x=>countdownEndDateTime(x)>now);const finished=list.filter(x=>countdownEndDateTime(x)<=now);const next=upcoming[0];
      const hero=document.getElementById('countdownHero');
      if(next){const diff=countdownDateTime(next)-now;const t=countdownParts(diff);hero.innerHTML=`<div class="eyebrow">✦ NEXT EXAM · الامتحان الأقرب</div><h2>${safeText(next.subject)}</h2><div class="exam-meta">${safeText(formatExamDate(next.date))} · ${safeText(next.start)} – ${safeText(next.end)}</div><div class="countdown-clock"><div class="clock-unit"><strong>${pad2(t.days)}</strong><span>DAYS</span></div><div class="clock-unit"><strong>${pad2(t.hours)}</strong><span>HOURS</span></div><div class="clock-unit"><strong>${pad2(t.minutes)}</strong><span>MINUTES</span></div><div class="clock-unit"><strong>${pad2(t.seconds)}</strong><span>SECONDS</span></div></div><div style="text-align:center;color:#ff777e;font-size:.75rem;font-weight:800;margin-top:12px;letter-spacing:.08em">YOUR NEXT CHALLENGE IS WAITING!</div>`;}
      else{hero.innerHTML='<div class="eyebrow">✦ NEXT EXAM</div><h2>لا توجد امتحانات قادمة</h2><div class="exam-meta">'+(finished.length?'انتهت جميع الامتحانات المسجلة.':'أضف جدول امتحاناتك من لوحة الإدارة.')+'</div>';}
      document.getElementById('countdownStats').textContent=`${upcoming.length} UPCOMING · ${finished.length} COMPLETED`;
      const rows=document.getElementById('countdownRows');
      if(!list.length){rows.innerHTML='<tr><td colspan="4">لا توجد مواعيد منشورة حاليًا.</td></tr>';return;}
      rows.innerHTML=list.map((x,i)=>{const done=countdownEndDateTime(x)<=now;const active=!done&&x.id===next?.id;const diff=countdownDateTime(x)-now;const counter=done?'<span class="done-label">✓ COMPLETED</span>':`<span class="mini-count" data-countdown-id="${safeText(x.id)}">${formatCountdown(diff)}</span>`;return `<tr class="${done?'finished':''} ${active?'next-exam':''}"><td data-label="SUBJECT"><strong>${safeText(x.subject)}</strong>${active?' <span class="pill">NEXT</span>':''}</td><td data-label="DAY & DATE">${safeText(formatExamDate(x.date))}</td><td data-label="EXAM TIME">${safeText(x.start)} – ${safeText(x.end)}</td><td data-label="COUNTDOWN">${counter}</td></tr>`;}).join('');
    }
    function matrixLeaderboardSkeleton(){
      return '<div class="matrix-leaderboard-skeleton" aria-label="جارٍ تحميل قائمة المتصدرين">'+Array.from({length:4},()=>'<div class="matrix-leaderboard-skeleton-row"><i></i><span></span><b></b></div>').join('')+'</div>';
    }
    function openMatrixLeaderboard(){showMatrixOverlay('matrixLeaderboardOverlay');void loadMatrixLeaderboard();}
    async function loadMatrixLeaderboard(silent=false){
      const box=document.getElementById('matrixLeaderboardContent');
      const button=document.getElementById('matrixLeaderboardRefresh');
      if(!box)return;
      if(!currentUser||!['student','admin'].includes(currentRole)){
        box.innerHTML='<div class="empty"><strong>سجّل الدخول لعرض قائمة المتصدرين</strong>تظهر القائمة للطلاب المسجلين فقط، وتُعرض الأسماء بشكل مستعار لحماية الخصوصية.</div>';
        return;
      }
      if(!db){box.innerHTML='<div class="empty">تعذر الاتصال بقاعدة البيانات. حاول مرة أخرى.</div>';return;}
      if(!silent)box.innerHTML=matrixLeaderboardSkeleton();
      if(button)button.disabled=true;
      try{
        const {data,error}=await db.functions.invoke('matrix-exams',{body:{action:'leaderboard'}});
        if(error)throw error;
        const leaders=Array.isArray(data?.leaders)?data.leaders:[];
        if(!leaders.length){
          box.innerHTML='<div class="empty"><strong>لسه مفيش متصدرين</strong>أول ما الطلاب يحلوا امتحانات وتُعلن نتائجها، هيظهر ترتيب أفضل النتائج هنا.</div>';
          return;
        }
        const rows=leaders.map(row=>{
          const rank=Number(row.rank)||0,medal=rank===1?'🏆':rank===2?'🥈':rank===3?'🥉':'#'+rank;
          return '<article class="matrix-leaderboard-row '+(row.is_current_user?'is-you':'')+'"><span class="matrix-leaderboard-rank">'+medal+'</span><div class="matrix-leaderboard-student"><strong>'+safeText(row.alias||'طالب MATRIX')+(row.is_current_user?' <small>أنت</small>':'')+'</strong><span>'+Number(row.exam_count||0).toLocaleString('ar-EG')+' امتحان مكتمل</span></div><strong class="matrix-leaderboard-score">'+Number(row.average_percentage||0).toLocaleString('ar-EG',{maximumFractionDigits:1})+'%</strong></article>';
        }).join('');
        box.innerHTML='<div class="matrix-leaderboard-list">'+rows+'</div><p class="matrix-leaderboard-note">الترتيب حسب متوسط أفضل نتيجة لكل امتحان، ويشمل النتائج المعلنة فقط. '+(data.limited?'تعرض القائمة أحدث 5000 محاولة فقط.':'')+'</p>';
      }catch(error){
        box.innerHTML='<div class="empty"><strong>تعذر تحميل قائمة المتصدرين</strong>'+safeText(error.message||'تحقق من الاتصال ثم أعد المحاولة.')+'</div>';
      }finally{if(button)button.disabled=false;}
    }
    let countdownBulkDraft=[];
    function countdownAsciiDigits(value){return String(value||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));}
    function countdownDateISO(day,month,year){day=Number(day);month=Number(month);year=Number(year);if(year<100)year+=2000;const d=new Date(year,month-1,day);if(d.getFullYear()!==year||d.getMonth()!==month-1||d.getDate()!==day)return '';return `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;}
    function parseCountdownTimeRange(line){
      const s=countdownAsciiDigits(line).replace(/[٫]/g,':');
      let m=s.match(/(?:من\s*)?(\d{1,2})(?::(\d{2}))?\s*(صباحًا|صباحا|مساءً|مساء|ص|م|AM|PM)?\s*(?:إلى|الى|حتى|[-–—])\s*(\d{1,2})(?::(\d{2}))?\s*(صباحًا|صباحا|مساءً|مساء|ص|م|AM|PM)?/i);
      if(!m)return null;
      function norm(h,mi,ap){h=Number(h);mi=Number(mi||0);const a=(ap||'').toLowerCase();if(/مساء|م$|pm/.test(a)&&h<12)h+=12;if(/صباح|ص$|am/.test(a)&&h===12)h=0;if(h>23||mi>59)return '';return `${String(h).padStart(2,'0')}:${String(mi).padStart(2,'0')}`;}
      let start=norm(m[1],m[2],m[3]),end=norm(m[4],m[5],m[6]);
      // If a single AM/PM marker follows the range, apply it to both values.
      if(m[6]&&!m[3]){start=norm(m[1],m[2],m[6]);end=norm(m[4],m[5],m[6]);}
      if(start&&end&&end<=start&&(!m[3]&&!m[6])){const eh=Number(end.slice(0,2))+12;if(eh<24)end=String(eh).padStart(2,'0')+end.slice(2);}
      return start&&end?{start,end}:null;
    }
    function parseCountdownBulk(){
      if(!ensureAdmin())return;
      const raw=countdownAsciiDigits(document.getElementById('countdownBulkText').value||'');
      const lines=raw.split(/\n+/).map(x=>x.trim()).filter(Boolean);const parsed=[];const rejected=[];
      lines.forEach((line,index)=>{
        const dm=line.match(/(\d{1,2})\s*[\/.-]\s*(\d{1,2})\s*[\/.-]\s*(20\d{2}|\d{2})/);
        const tm=parseCountdownTimeRange(line);
        if(!dm||!tm){rejected.push(index+1);return;}
        const date=countdownDateISO(dm[1],dm[2],dm[3]);if(!date){rejected.push(index+1);return;}
        let subject=line.replace(dm[0],' ').replace(/(?:السبت|الأحد|الاحد|الإثنين|الاثنين|الثلاثاء|الأربعاء|الاربعاء|الخميس|الجمعة|saturday|sunday|monday|tuesday|wednesday|thursday|friday)/gi,' ').replace(/(?:من\s*)?\d{1,2}(?::\d{2})?\s*(?:صباحًا|صباحا|مساءً|مساء|ص|م|AM|PM)?\s*(?:إلى|الى|حتى|[-–—])\s*\d{1,2}(?::\d{2})?\s*(?:صباحًا|صباحا|مساءً|مساء|ص|م|AM|PM)?/i,' ').replace(/[|،,:؛—–-]+/g,' ').trim();
        subject=subject.replace(/^(?:مادة|المادة)\s*/,'').trim();
        if(!subject){rejected.push(index+1);return;}
        parsed.push({id:'bulk_'+Date.now()+'_'+index,subject,date,start:tm.start,end:tm.end});
      });
      countdownBulkDraft=parsed.sort((a,b)=>countdownDateTime(a)-countdownDateTime(b));
      renderCountdownBulkPreview(rejected);
      if(!parsed.length)showMessage('countdownBulkMessage','لم أستطع استخراج امتحانات واضحة. اكتب كل امتحان في سطر يحتوي اسم المادة والتاريخ بصيغة يوم/شهر/سنة ووقت البداية والنهاية.','error');
      else showMessage('countdownBulkMessage',`تم استخراج ${parsed.length} امتحان. راجع البيانات قبل النشر.${rejected.length?' لم أتعرف على السطور: '+rejected.join('، '):''}`,rejected.length?'error':'success');
    }
    function renderCountdownBulkPreview(rejected=[]){
      const box=document.getElementById('countdownBulkPreview');if(!box)return;
      if(!countdownBulkDraft.length){box.innerHTML='';return;}
      box.innerHTML=`<div class="bulk-preview"><table><thead><tr><th>SUBJECT</th><th>DATE</th><th>START</th><th>END</th><th>إجراء</th></tr></thead><tbody>${countdownBulkDraft.map((x,i)=>`<tr><td><input class="bulk-subject" value="${safeText(x.subject)}" onchange="updateCountdownBulk(${i},'subject',this.value)"></td><td><input type="date" value="${safeText(x.date)}" onchange="updateCountdownBulk(${i},'date',this.value)"></td><td><input type="time" value="${safeText(x.start)}" onchange="updateCountdownBulk(${i},'start',this.value)"></td><td><input type="time" value="${safeText(x.end)}" onchange="updateCountdownBulk(${i},'end',this.value)"></td><td><div class="bulk-row-actions"><button class="btn btn-ghost btn-small" onclick="removeCountdownBulk(${i})">حذف</button></div></td></tr>`).join('')}</tbody></table></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn btn-red" onclick="publishCountdownBulk()">PUBLISH SCHEDULE · اعتماد ونشر (${countdownBulkDraft.length})</button><button class="btn btn-ghost" onclick="addCountdownBulkRow()">＋ إضافة صف</button></div>`;
    }
    function updateCountdownBulk(i,key,value){if(countdownBulkDraft[i])countdownBulkDraft[i][key]=value;}
    function removeCountdownBulk(i){countdownBulkDraft.splice(i,1);renderCountdownBulkPreview();}
    function addCountdownBulkRow(){countdownBulkDraft.push({id:'bulk_manual_'+Date.now(),'subject':'','date':'','start':'09:00','end':'11:00'});renderCountdownBulkPreview();}
    function clearCountdownBulk(){document.getElementById('countdownBulkText').value='';countdownBulkDraft=[];renderCountdownBulkPreview();clearMessage('countdownBulkMessage');}
    async function publishCountdownBulk(){
      if(!ensureAdmin()||!countdownBulkDraft.length)return;
      const invalid=countdownBulkDraft.some(x=>!x.subject.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(x.date)||!x.start||!x.end||x.end<=x.start);
      if(invalid){showMessage('countdownBulkMessage','راجع كل الصفوف: المادة والتاريخ ووقت البداية والنهاية مطلوبة، والنهاية يجب أن تكون بعد البداية.','error');return;}
      const existing=(siteSettings.countdownExams||[]).slice();const merged=existing.slice();
      countdownBulkDraft.forEach(x=>{const same=merged.findIndex(e=>e.subject.trim()===x.subject.trim()&&e.date===x.date);const item={...x,id:same>=0?merged[same].id:x.id};if(same>=0)merged[same]=item;else merged.push(item);});
      siteSettings={...siteSettings,countdownExams:merged};
      if(await persistCountdown()){countdownBulkDraft=[];document.getElementById('countdownBulkText').value='';renderCountdownBulkPreview();renderCountdown();renderCountdownAdminList();showMessage('countdownBulkMessage','تم نشر الجدول وحفظه. تم دمج المواد المطابقة دون حذف بقية المواعيد السابقة.');}
    }
    async function persistCountdown(){
      if(!ensureAdmin())return false;
      try{const settings={...siteSettings};const {error}=await db.from('site_settings').upsert({id:true,settings},{onConflict:'id'});if(error)throw error;return true;}
      catch(error){showMessage('countdownAdminMessage','تعذر حفظ الجدول: '+error.message,'error');return false;}
    }
    async function saveCountdownExam(){
      if(!ensureAdmin())return;clearMessage('countdownAdminMessage');
      const subject=document.getElementById('cdSubject').value.trim(),date=document.getElementById('cdDate').value,start=document.getElementById('cdStart').value,end=document.getElementById('cdEnd').value;
      if(!subject||!date||!start||!end){showMessage('countdownAdminMessage','أكمل اسم المادة والتاريخ ووقت البداية والنهاية.','error');return;}
      if(end<=start){showMessage('countdownAdminMessage','وقت نهاية الامتحان يجب أن يكون بعد وقت بدايته.','error');return;}
      const item={id:editingCountdownId||('cd_'+Date.now()),subject,date,start,end};const list=(siteSettings.countdownExams||[]).slice();
      if(editingCountdownId){const i=list.findIndex(x=>x.id===editingCountdownId);if(i>=0)list[i]=item;else list.push(item);}else list.push(item);
      siteSettings={...siteSettings,countdownExams:list};if(await persistCountdown()){cancelCountdownEdit();renderCountdown();renderCountdownAdminList();showMessage('countdownAdminMessage','تم حفظ الامتحان بنجاح.');}
    }
    function editCountdownExam(id){const x=(siteSettings.countdownExams||[]).find(e=>e.id===id);if(!x)return;editingCountdownId=id;document.getElementById('cdSubject').value=x.subject;document.getElementById('cdDate').value=x.date;document.getElementById('cdStart').value=x.start;document.getElementById('cdEnd').value=x.end;document.getElementById('cdSaveButton').textContent='حفظ التعديل';document.getElementById('cdCancelButton').style.display='inline-flex';document.getElementById('cdSubject').scrollIntoView({behavior:'smooth',block:'center'});}
    function cancelCountdownEdit(){editingCountdownId=null;['cdSubject','cdDate'].forEach(id=>document.getElementById(id).value='');document.getElementById('cdStart').value='09:00';document.getElementById('cdEnd').value='12:00';document.getElementById('cdSaveButton').textContent='إضافة الامتحان للجدول';document.getElementById('cdCancelButton').style.display='none';}
    async function deleteCountdownExam(id){if(!ensureAdmin()||!confirm('هل تريد حذف هذا الامتحان من الجدول؟'))return;siteSettings={...siteSettings,countdownExams:(siteSettings.countdownExams||[]).filter(x=>x.id!==id)};if(await persistCountdown()){renderCountdown();renderCountdownAdminList();showMessage('countdownAdminMessage','تم حذف الامتحان.');}}
    function renderCountdownAdminList(){const box=document.getElementById('countdownAdminList');if(!box)return;const list=(siteSettings.countdownExams||[]).slice().sort((a,b)=>countdownDateTime(a)-countdownDateTime(b));box.innerHTML=list.length?'<h4>الامتحانات المسجلة</h4>'+list.map(x=>`<div class="countdown-admin-item"><span><strong>${safeText(x.subject)}</strong><br><small>${safeText(formatExamDate(x.date))} · ${safeText(x.start)} – ${safeText(x.end)}</small></span><span><button class="btn btn-ghost btn-small" onclick="editCountdownExam('${escapeAttr(x.id)}')">تعديل</button> <button class="btn btn-ghost btn-small" onclick="deleteCountdownExam('${escapeAttr(x.id)}')">حذف</button></span></div>`).join(''):'<p class="hint">لم تتم إضافة امتحانات بعد.</p>';}
    function startCountdownTicker(){if(countdownTimer)clearInterval(countdownTimer);countdownTimer=setInterval(()=>{if(document.getElementById('countdownSection').classList.contains('show'))renderCountdown();},1000);}

    function updateCounts(){
      getMatrixCategories().forEach(item=>{const el=document.getElementById('count-'+item.key);if(!el)return;const n=item.key==='exams'?examBanks.length+resources.filter(x=>x.category==='exams').length:resources.filter(x=>x.category===item.key).length;el.textContent=n+(item.key==='exams'?' اختبار/ملف':' ملف');});
    }
    function selectCategory(category){if(!getMatrixCategories().some(item=>item.key===category&&item.visible!==false))return;activeCategory=category;activeSubject='الكل';document.querySelectorAll('.category-card').forEach(c=>c.classList.toggle('active',c.dataset.category===category));document.getElementById('panelTitle').textContent=categoryLabel(category);document.getElementById('panelSubtitle').textContent=CATEGORY_DESCRIPTIONS[category]||'';document.getElementById('searchBox').value='';renderContent();}
    function renderFilters(items){
      const subjects=[...new Set(items.map(x=>x.subject).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar'));
      const box=document.getElementById('subjectFilters');box.innerHTML='';
      const all=document.createElement('button');all.className='filter'+(activeSubject==='الكل'?' active':'');all.textContent='كل المواد';all.onclick=()=>{activeSubject='الكل';renderContent();};box.appendChild(all);
      subjects.forEach(subject=>{const b=document.createElement('button');b.className='filter'+(activeSubject===subject?' active':'');b.textContent=subject;b.onclick=()=>{activeSubject=subject;renderContent();};box.appendChild(b);});
    }
    function normalizeMatrixSearch(value){
      return String(value??'').toLocaleLowerCase('ar').normalize('NFKD')
        .replace(/[\u064B-\u065F\u0670\u0640]/g,'')
        .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
        .replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
        .replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
        .replace(/[^\w\u0600-\u06FF]+/g,' ').replace(/\s+/g,' ').trim();
    }
    function matchesMatrixSearch(query,...values){
      const terms=normalizeMatrixSearch(query).split(' ').filter(Boolean);
      if(!terms.length)return true;
      const haystack=normalizeMatrixSearch(values.join(' '));
      return terms.every(term=>haystack.includes(term));
    }
    function sortMatrixItems(items){const pinned=Array.isArray(siteSettings.matrixPinned)?siteSettings.matrixPinned:[];return items.slice().sort((a,b)=>{const pin=Number(pinned.includes(b.id))-Number(pinned.includes(a.id));if(pin)return pin;if(matrixSortOrder==='title')return String(a.title||'').localeCompare(String(b.title||''),'ar');const delta=new Date(a.created_at||0)-new Date(b.created_at||0);return matrixSortOrder==='oldest'?delta:-delta;});}
    function renderContent(){
      const area=document.getElementById('contentArea'),term=(document.getElementById('searchBox').value||'').trim();
      if(activeCategory==='exams'){
        const files=resources.filter(x=>x.category==='exams');const banks=examBanks;
        const pins=Array.isArray(siteSettings.matrixPinned)?siteSettings.matrixPinned:[];banks.sort((a,b)=>Number(pins.includes(b.id))-Number(pins.includes(a.id)));const all=[...files,...banks];renderFilters(all);
        const filteredFiles=sortMatrixItems(files.filter(x=>(activeSubject==='الكل'||x.subject===activeSubject)&&matchesMatrixSearch(term,x.title,x.subject,x.description,x.file_name)));
        const filteredBanks=sortMatrixItems(banks.filter(x=>(activeSubject==='الكل'||x.subject===activeSubject)&&matchesMatrixSearch(term,x.title,x.subject,x.description)));
        let html=currentUser&&matrixPresenceVerified?'<div class="exam-history-toolbar"><button class="btn btn-ghost btn-small" type="button" onclick="loadExamHistory()">📊 سجل محاولاتي</button></div>':currentUser?'<div class="exam-history-toolbar"><span>جارٍ التحقق من صلاحية حسابك...</span></div>':'<div class="exam-history-toolbar"><span>سجّل الدخول لحفظ نتائجك ومتابعة محاولاتك.</span></div>';
        if(filteredBanks.length){html+='<div class="exam-grid">'+filteredBanks.map(exam=>{const isBaron=exam.id==='a21d3dfa-21af-4a00-bde9-a0d11295dd63',isHtml=exam.exam_type==='html',isLink=exam.exam_type==='link',opensExternal=isHtml||isLink;const pill=isBaron?'امتحان البارون الشامل':isLink?'امتحان برابط خارجي':isHtml?'امتحان HTML تفاعلي':'امتحان تفاعلي';const detail=isBaron?'480 سؤال • امتحان كامل داخل MATRIX':opensExternal?'يفتح في تبويب جديد':(Number(exam.question_count)||0)+' سؤال';const aiAction='<button class="btn btn-ghost btn-small" type="button" onclick="openMatrixAssistantForExam(\''+safeText(exam.id)+'\')">اسأل AI</button>';const admin=isAdmin?`<button class="btn btn-ghost btn-small" onclick="openMatrixEdit('exam','${safeText(exam.id)}')">تعديل ✏️</button><button class="matrix-pin" onclick="toggleMatrixPin('${safeText(exam.id)}')">📌</button><button class="btn btn-ghost btn-small" onclick="deleteContent('exam','${safeText(exam.id)}')">حذف</button>`:'';const created=exam.created_at?new Date(exam.created_at).getTime():0;const fresh=created&&Date.now()-created<48*60*60*1000;return renderMatrixExamPost(exam,pill,detail,aiAction,admin,fresh,opensExternal,isBaron);}).join('')+'</div>'; }
        if(filteredFiles.length){if(html)html+='<h3 style="font-size:1rem;margin:22px 0 10px">ملفات الامتحانات</h3>';html+=resourceCards(filteredFiles);}
        if(!filteredBanks.length&&!filteredFiles.length)html+=emptyHtml('لا توجد امتحانات أو ملفات في هذا القسم بعد','عندما تضيف الإدارة ملفات أو بنوك أسئلة ستظهر هنا.');area.innerHTML=html;void loadMatrixExamSocial(filteredBanks);
      }else{
        const items=resources.filter(x=>x.category===activeCategory);renderFilters(items);
        const filtered=sortMatrixItems(items.filter(x=>(activeSubject==='الكل'||x.subject===activeSubject)&&matchesMatrixSearch(term,x.title,x.subject,x.description,x.file_name)));
        if(activeCategory==='library'){
          const pins=Array.isArray(siteSettings.matrixPinned)?siteSettings.matrixPinned:[];const sortedFiltered=filtered.slice().sort((a,b)=>Number(pins.includes(b.id))-Number(pins.includes(a.id)));const collections=sortedFiltered.filter(x=>x.file_name==='matrix_collection_v1');
          const ordinary=sortedFiltered.filter(x=>x.file_name!=='matrix_collection_v1');
          const collectionHtml=collections.length?'<div class="collection-list">'+collections.map(renderCollectionCard).join('')+'</div>':'';
          const filesHtml=ordinary.length?resourceCards(ordinary):'';
          area.innerHTML=collectionHtml+(collectionHtml&&filesHtml?'<h3 style="font-size:1rem;margin:22px 0 10px">ملفات مضافة</h3>':'')+filesHtml||emptyHtml('لا توجد تجميعات في هذا القسم بعد','ستظهر هنا الرسائل المجمعة وروابط الاختبارات التي تضيفها الإدارة.');
        }else area.innerHTML=filtered.length?resourceCards(filtered):emptyHtml('لا توجد ملفات في هذا القسم بعد','ستظهر ملفات هذا القسم هنا بعد أن ترفعها الإدارة.');
      }
      if(isAdmin)area.insertAdjacentHTML('beforeend',`<button class="matrix-admin-add" type="button" onclick="openQuickAdd('${activeCategory}')"><span class="plus">＋</span><strong>إضافة محتوى جديد هنا</strong></button>`);
      updateCounts();
    }

    function renderMatrixExamPost(exam,pill,detail,aiAction,admin,fresh,opensExternal,isBaron){
      const id=safeText(exam.id),stats=matrixExamSocialStats.get(id)||{likes:0,loves:0,claps:0,fires:0,comments:0,shares:0,myReaction:null};
      const launch=opensExternal?'openHtmlExam':'startExam';
      const launchLabel=opensExternal?'فتح الامتحان':isBaron?'ابدأ الامتحان':'ابدأ الامتحان';
      return `<article class="exam-card matrix-exam-post" data-exam-post="${id}" ondblclick="setMatrixExamReaction('${id}','love')">
        <div class="matrix-exam-post-top"><span class="pill">${pill}</span>${fresh?'<span class="matrix-new">جديد</span>':''}</div>
        <h3>${safeText(exam.title)}</h3><p>${safeText(exam.subject)} • ${safeText(detail)}</p>
        <div class="exam-actions"><button class="btn btn-red" type="button" onclick="${launch}('${id}')">${launchLabel}</button>${aiAction}${admin}</div>
        <div class="matrix-exam-social" aria-label="التفاعل مع منشور الامتحان">
          <div class="matrix-exam-reactions">
            <button type="button" class="matrix-exam-react ${stats.myReaction==='like'?'active':''}" onclick="setMatrixExamReaction('${id}','like')" aria-label="إعجاب">👍 <span data-mx-likes="${id}">${stats.likes}</span></button>
            <button type="button" class="matrix-exam-react ${stats.myReaction==='love'?'active':''}" onclick="setMatrixExamReaction('${id}','love')" aria-label="أحببته">❤️ <span data-mx-loves="${id}">${stats.loves}</span></button>
            <button type="button" class="matrix-exam-react ${stats.myReaction==='clap'?'active':''}" onclick="setMatrixExamReaction('${id}','clap')" aria-label="تصفيق">👏 <span data-mx-claps="${id}">${stats.claps}</span></button>
            <button type="button" class="matrix-exam-react ${stats.myReaction==='fire'?'active':''}" onclick="setMatrixExamReaction('${id}','fire')" aria-label="رائع">🔥 <span data-mx-fires="${id}">${stats.fires}</span></button>
          </div>
          <button type="button" class="matrix-exam-social-action" onclick="toggleMatrixExamComments('${id}')">تعليق <span data-mx-comments="${id}">${stats.comments}</span></button>
          <button type="button" class="matrix-exam-social-action" onclick="shareMatrixExam('${id}')">مشاركة <span data-mx-shares="${id}">${stats.shares}</span></button>
        </div>
        <div class="matrix-exam-comments" id="matrixExamComments-${id}" hidden></div>
        <small class="matrix-exam-doubletap">اضغط مرتين على المنشور لإرسال ❤️</small>
      </article>`;
    }
    async function loadMatrixExamSocial(exams){
      if(!db||!Array.isArray(exams)||!exams.length)return;
      const ids=exams.map(x=>x.id).filter(Boolean);if(!ids.length)return;
      try{
        const [stats,ownReactions]=await Promise.all([
          db.from('matrix_exam_post_stats').select('exam_id,likes,loves,claps,fires,comments,shares').in('exam_id',ids),
          currentUser?db.from('matrix_exam_post_reactions').select('exam_id,reaction').in('exam_id',ids).eq('user_id',currentUser.id):Promise.resolve({data:[],error:null})
        ]);
        if(stats.error)throw stats.error;if(ownReactions.error)throw ownReactions.error;
        const next=new Map();
        ids.forEach(id=>next.set(id,{likes:0,loves:0,claps:0,fires:0,comments:0,shares:0,myReaction:null}));
        (stats.data||[]).forEach(row=>{const s=next.get(row.exam_id);if(s)Object.assign(s,{likes:Number(row.likes||0),loves:Number(row.loves||0),claps:Number(row.claps||0),fires:Number(row.fires||0),comments:Number(row.comments||0),shares:Number(row.shares||0)});});
        (ownReactions.data||[]).forEach(row=>{const s=next.get(row.exam_id);if(s)s.myReaction=row.reaction;});
        matrixExamSocialStats=next;
        ids.forEach(id=>{
          const s=next.get(id),card=document.querySelector('[data-exam-post="'+id+'"]');if(!card)return;
          const put=(selector,value)=>{const node=card.querySelector(selector);if(node)node.textContent=String(value);};
          put('[data-mx-likes="'+id+'"]',s.likes);put('[data-mx-loves="'+id+'"]',s.loves);put('[data-mx-claps="'+id+'"]',s.claps);put('[data-mx-fires="'+id+'"]',s.fires);put('[data-mx-comments="'+id+'"]',s.comments);put('[data-mx-shares="'+id+'"]',s.shares);
          card.querySelectorAll('.matrix-exam-react').forEach(button=>button.classList.toggle('active',button.getAttribute('aria-label')===(s.myReaction==='like'?'إعجاب':s.myReaction==='love'?'أحببته':s.myReaction==='clap'?'تصفيق':s.myReaction==='fire'?'رائع':'')));
        });
      }catch(error){console.warn('تعذر تحميل تفاعلات منشورات الامتحانات:',error);}
    }
    async function setMatrixExamReaction(examId,reaction){
      if(!currentUser){openStudentAuth();return;}
      if(!['like','love','clap','fire'].includes(reaction)||!db)return;
      try{
        const {data:existing,error:readError}=await db.from('matrix_exam_post_reactions').select('reaction').eq('exam_id',examId).eq('user_id',currentUser.id).maybeSingle();
        if(readError)throw readError;
        if(existing?.reaction===reaction){const {error}=await db.from('matrix_exam_post_reactions').delete().eq('exam_id',examId).eq('user_id',currentUser.id);if(error)throw error;}
        else{const {error}=await db.from('matrix_exam_post_reactions').upsert({exam_id:examId,user_id:currentUser.id,reaction},{onConflict:'exam_id,user_id'});if(error)throw error;}
        await loadMatrixExamSocial(examBanks.filter(x=>document.querySelector('[data-exam-post="'+x.id+'"]')));
      }catch(error){alert('تعذر تسجيل التفاعل: '+(error.message||'حاول مرة أخرى.'));}
    }
    async function toggleMatrixExamComments(examId){
      const panel=document.getElementById('matrixExamComments-'+examId);if(!panel)return;
      if(panel.hidden){panel.hidden=false;matrixExamCommentsOpen.add(examId);await loadMatrixExamComments(examId);}
      else{panel.hidden=true;matrixExamCommentsOpen.delete(examId);}
    }
    async function loadMatrixExamComments(examId){
      const panel=document.getElementById('matrixExamComments-'+examId);if(!panel||!db)return;
      panel.innerHTML='<div class="matrix-exam-comments-loading">جارٍ تحميل النقاش...</div>';
      try{
        const comments=await db.from('matrix_exam_post_comments').select('id,parent_id,body,created_at,author_is_admin,moderation_status').eq('exam_id',examId).order('created_at',{ascending:true}).order('id',{ascending:true}).limit(300);
        if(comments.error)throw comments.error;
        const rows=comments.data||[],ids=rows.map(row=>row.id);
        const [reactions,ownReactions,privateAiReplies]=ids.length?await Promise.all([
          db.from('matrix_exam_post_comment_reaction_counts').select('comment_id,reaction,reaction_count').in('comment_id',ids),
          currentUser?db.from('matrix_exam_post_comment_reactions').select('comment_id,reaction').eq('user_id',currentUser.id).in('comment_id',ids):Promise.resolve({data:[],error:null}),
          currentUser?db.from('matrix_exam_post_comment_ai_replies').select('comment_id,body,created_at').in('comment_id',ids):Promise.resolve({data:[],error:null})
        ]):[{data:[],error:null},{data:[],error:null},{data:[],error:null}];
        if(reactions.error)throw reactions.error;if(ownReactions.error)throw ownReactions.error;if(privateAiReplies.error)throw privateAiReplies.error;
        const counts=new Map(),mine=new Map(),aiReplies=new Map();
        (reactions.data||[]).forEach(r=>{const x=counts.get(r.comment_id)||{like:0,love:0,clap:0,fire:0};x[r.reaction]=Number(r.reaction_count||0);counts.set(r.comment_id,x);});
        (ownReactions.data||[]).forEach(r=>mine.set(r.comment_id,r.reaction));
        (privateAiReplies.data||[]).forEach(r=>aiReplies.set(r.comment_id,r));
        const children=new Map();rows.forEach(r=>{const key=r.parent_id||'root';if(!children.has(key))children.set(key,[]);children.get(key).push(r);});
        const canManage=Boolean(isAdmin||isPrimaryAdminUser());
        const render=(row,depth=0)=>{
          const c=counts.get(row.id)||{like:0,love:0,clap:0,fire:0},my=mine.get(row.id);
          const reactionsHtml=[['like','👍'],['love','❤️'],['clap','👏'],['fire','🔥']].map(([key,emoji])=>'<button type="button" class="matrix-comment-react '+(my===key?'active':'')+'" onclick="setMatrixExamCommentReaction(\''+row.id+'\',\''+examId+'\',\''+key+'\')">'+emoji+' <span>'+Number(c[key]||0)+'</span></button>').join('');
          const adminBadge=(row.author_is_admin?'<span class="matrix-comment-admin-badge">الأدمن · MATRIX</span>':'<span class="matrix-comment-student-badge">طالب MATRIX</span>')+(canManage&&row.moderation_status==='pending'?'<span class="matrix-comment-moderation-badge pending">فحص أمان</span>':row.moderation_status==='warning'?'<span class="matrix-comment-moderation-badge warning">تنبيه آلي</span>':'');
          const selected=matrixExamSelectedComments.get(examId)||new Set();
          const selectControl=canManage?'<label class="matrix-comment-select"><input type="checkbox" '+(selected.has(row.id)?'checked':'')+' onchange="toggleMatrixExamCommentSelection(\''+examId+'\',\''+row.id+'\',this.checked)" aria-label="تحديد التعليق"><span></span></label>':'';
          const tools='<div class="matrix-comment-tools"><button type="button" onclick="replyMatrixExamComment(\''+examId+'\',\''+row.id+'\')">رد</button></div>';
          const replies=(children.get(row.id)||[]).map(child=>render(child,depth+1)).join('');
          const privateReply=row.moderation_status==='approved'?aiReplies.get(row.id):null;
          const aiBubble=privateReply?'<aside class="matrix-private-ai-reply"><div class="matrix-private-ai-head"><span class="matrix-private-ai-mark">M</span><strong>MATRIX AI</strong><small>'+(canManage?'رد خاص بصاحب التعليق':'رد خاص ليك')+'</small><time>'+new Date(privateReply.created_at).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit'})+'</time></div><p>'+safeText(privateReply.body)+'</p></aside>':'';
          return '<article class="matrix-exam-comment '+(row.author_is_admin?'is-admin':'')+(selected.has(row.id)?' is-selected':'')+'" data-comment-id="'+row.id+'" style="--comment-depth:'+Math.min(depth,3)+'" onpointerdown="matrixStartCommentPress(event,\''+examId+'\',\''+row.id+'\')" onpointerup="matrixCancelCommentPress(event)" onpointerleave="matrixCancelCommentPress(event)" onpointercancel="matrixCancelCommentPress(event)" onpointermove="matrixMoveCommentPress(event)" oncontextmenu="event.preventDefault();event.stopPropagation();matrixCancelCommentPress();matrixExamCommentContextMenu(\''+examId+'\',\''+row.id+'\');return false">'+selectControl+'<header>'+adminBadge+'<time>'+new Date(row.created_at).toLocaleString('ar-EG')+'</time></header><p>'+safeText(row.body)+'</p><div class="matrix-comment-footer"><div class="matrix-comment-reactions">'+reactionsHtml+'</div>'+tools+'</div>'+aiBubble+replies+'</article>';
        };
        const list=(children.get('root')||[]).map(row=>render(row)).join('');
        const selected=matrixExamSelectedComments.get(examId)||new Set();
        const allSelected=rows.length>0&&rows.every(row=>selected.has(row.id));
        const adminTools=canManage?'<div class="matrix-comments-adminbar"><span>إدارة التعليقات · '+rows.length+' تعليق</span><div class="matrix-comments-admin-actions"><button type="button" onclick="selectAllMatrixExamComments(\''+examId+'\','+(!allSelected)+')">'+(allSelected?'إلغاء التحديد':'تحديد الكل')+'</button><button type="button" class="danger" '+(selected.size?'':'disabled')+' onclick="deleteSelectedMatrixExamComments(\''+examId+'\')">حذف المحدد '+(selected.size?'('+selected.size+')':'')+'</button><button type="button" class="danger ghost" onclick="clearMatrixExamComments(\''+examId+'\')">حذف الكل</button></div></div>':'';
        const replyId=matrixExamReplyTargets.get(examId)||'';
        const replyTarget=replyId?rows.find(x=>x.id===replyId):null;
        panel.innerHTML=adminTools+'<div class="matrix-exam-comment-list">'+(list||'<p class="matrix-exam-comments-empty">لسه مفيش تعليقات. ابدأ النقاش.</p>')+'</div>'+
          (currentUser?'<div class="matrix-exam-comment-form">'+(replyTarget?'<div class="matrix-comment-replying">بترد على تعليق <button type="button" onclick="cancelMatrixExamReply(\''+examId+'\')">إلغاء</button></div>':'')+'<textarea maxlength="1200" rows="2" placeholder="'+(replyTarget?'اكتب ردك...':'اكتب تعليقك وابدأ النقاش...')+'" id="matrixExamCommentInput-'+examId+'"></textarea><button class="btn btn-red btn-small" type="button" onclick="sendMatrixExamComment(\''+examId+'\')">'+(replyTarget?'إرسال الرد':'إرسال التعليق')+'</button></div>':'<button class="btn btn-ghost btn-small" type="button" onclick="openStudentAuth()">سجّل الدخول للمشاركة في النقاش</button>');
      }catch(error){panel.innerHTML='<p class="matrix-exam-comments-empty">تعذر تحميل النقاش. '+safeText(error.message||'')+'</p>';}
    }
    function matrixStartCommentPress(event,examId,commentId){
      if(event.pointerType!=='touch'&&event.pointerType!=='pen')return;
      if(event.target.closest('button,input,textarea,a,label'))return;
      matrixCancelCommentPress();
      matrixCommentPressTarget={examId,commentId,x:event.clientX,y:event.clientY};
      matrixCommentPressTimer=setTimeout(()=>{
        const target=matrixCommentPressTarget;if(!target)return;
        matrixCommentPressTimer=null;matrixCommentPressTarget=null;
        matrixExamCommentContextMenu(target.examId,target.commentId);
        if(navigator.vibrate)navigator.vibrate(18);
      },560);
    }
    function matrixMoveCommentPress(event){
      if(!matrixCommentPressTarget)return;
      if(Math.hypot(event.clientX-matrixCommentPressTarget.x,event.clientY-matrixCommentPressTarget.y)>12)matrixCancelCommentPress();
    }
    function matrixCancelCommentPress(){
      if(matrixCommentPressTimer)clearTimeout(matrixCommentPressTimer);
      matrixCommentPressTimer=null;matrixCommentPressTarget=null;
    }
    function toggleMatrixExamCommentSelection(examId,commentId,checked){
      const selected=matrixExamSelectedComments.get(examId)||new Set();
      if(checked)selected.add(commentId);else selected.delete(commentId);
      matrixExamSelectedComments.set(examId,selected);
      const article=document.querySelector('.matrix-exam-comment[data-comment-id="'+commentId+'"]');
      if(article)article.classList.toggle('is-selected',checked);
      const button=document.getElementById('matrixExamComments-'+examId)?.querySelector('.matrix-comments-admin-actions button:nth-child(2)');
      if(button){button.disabled=!selected.size;button.textContent='حذف المحدد '+(selected.size?'('+selected.size+')':'');}
    }
    async function selectAllMatrixExamComments(examId,selectAll){
      if(!(isAdmin||isPrimaryAdminUser()))return;
      const selected=matrixExamSelectedComments.get(examId)||new Set();
      selected.clear();
      if(selectAll){
        let offset=0,batch=[];
        do{
          const {data,error}=await db.from('matrix_exam_post_comments').select('id').eq('exam_id',examId).order('created_at',{ascending:true}).order('id',{ascending:true}).range(offset,offset+499);
          if(error){alert('تعذر تحميل قائمة التعليقات: '+(error.message||''));return;}
          batch=data||[];batch.forEach(row=>selected.add(row.id));offset+=batch.length;
        }while(batch.length===500);
      }
      matrixExamSelectedComments.set(examId,selected);
      await loadMatrixExamComments(examId);
    }
    async function deleteSelectedMatrixExamComments(examId){
      if(!(isAdmin||isPrimaryAdminUser()))return;
      const ids=[...(matrixExamSelectedComments.get(examId)||new Set())];if(!ids.length)return;
      if(!confirm('حذف '+ids.length+' تعليق/تعليقات والردود التابعة لها؟'))return;
      try{
        for(let i=0;i<ids.length;i+=100){
          const {error}=await db.from('matrix_exam_post_comments').delete().in('id',ids.slice(i,i+100));
          if(error)throw error;
        }
        matrixExamSelectedComments.delete(examId);await loadMatrixExamComments(examId);
      }catch(error){alert('تعذر حذف التعليقات المحددة: '+(error.message||''));}
    }
    function matrixExamCommentContextMenu(examId,commentId){
      const article=document.querySelector('.matrix-exam-comment[data-comment-id="'+commentId+'"]');if(!article)return;
      const existing=article.querySelector('.matrix-comment-context-menu');
      const targetKey=examId+':'+commentId;
      if(existing){
        if(matrixCommentContextLastTarget===targetKey&&Date.now()-matrixCommentContextLastOpenAt<1000)return;
        existing.remove();return;
      }
      document.querySelectorAll('.matrix-comment-context-menu').forEach(menu=>menu.remove());
      matrixCommentContextLastTarget=targetKey;matrixCommentContextLastOpenAt=Date.now();
      const reactions=[['like','👍'],['love','❤️'],['clap','👏'],['fire','🔥']].map(([key,emoji])=>'<button type="button" onclick="setMatrixExamCommentReaction(\''+commentId+'\',\''+examId+'\',\''+key+'\')">'+emoji+'</button>').join('');
      const commentNode=article;
      const pending=commentNode.querySelector('.matrix-comment-moderation-badge.pending');
      const adminActions=(isAdmin||isPrimaryAdminUser())?((pending?'<button type="button" onclick="approveMatrixExamComment(\''+examId+'\',\''+commentId+'\')">اعتماد التعليق</button>':'')+'<button type="button" class="danger" onclick="deleteMatrixExamComment(\''+examId+'\',\''+commentId+'\')">حذف التعليق</button><button type="button" class="danger ghost" onclick="banMatrixExamCommentAuthor(\''+examId+'\',\''+commentId+'\')">إيقاف صاحب التعليق 24 ساعة</button>') : '';
      article.insertAdjacentHTML('beforeend','<div class="matrix-comment-context-menu"><span>تفاعل أو رد</span><div>'+reactions+'</div><button type="button" onclick="replyMatrixExamComment(\''+examId+'\',\''+commentId+'\')">رد على التعليق</button>'+adminActions+'</div>');
    }
    function replyMatrixExamComment(examId,commentId){matrixExamReplyTargets.set(examId,commentId);loadMatrixExamComments(examId).then(()=>document.getElementById('matrixExamCommentInput-'+examId)?.focus());}
    function cancelMatrixExamReply(examId){matrixExamReplyTargets.delete(examId);loadMatrixExamComments(examId);}
    async function approveMatrixExamComment(examId,commentId){
      if(!(isAdmin||isPrimaryAdminUser()))return;
      try{
        const {data:reviewed,error}=await db.functions.invoke('matrix-exam-comment-moderation',{body:{action:'admin_moderate',moderation_action:'approve',comment_id:commentId}});if(error)throw error;
        const aiReply=reviewed?.ai_reply||null;
        await loadMatrixExamComments(examId);
        showMatrixToast(aiReply?'تم اعتماد التعليق وMATRIX AI رد على صاحبه في الخاص.':'تم اعتماد التعليق ونشره');
      }catch(error){alert('تعذر اعتماد التعليق: '+(error.message||''));}
    }
    async function banMatrixExamCommentAuthor(examId,commentId){
      if(!(isAdmin||isPrimaryAdminUser()))return;
      if(!confirm('إيقاف صاحب التعليق عن كتابة تعليقات لمدة 24 ساعة؟'))return;
      try{const {error}=await db.functions.invoke('matrix-exam-comment-moderation',{body:{action:'admin_moderate',moderation_action:'ban',comment_id:commentId,hours:24}});if(error)throw error;await loadMatrixExamComments(examId);showMatrixToast('تم إيقاف الحساب عن التعليق لمدة 24 ساعة');}
      catch(error){alert('تعذر تنفيذ الإيقاف: '+(error.message||''));}
    }
    async function deleteMatrixExamComment(examId,commentId){
      if(!(isAdmin||isPrimaryAdminUser()))return;
      if(!confirm('حذف هذا التعليق وكل الردود التابعة له؟'))return;
      try{const {error}=await db.from('matrix_exam_post_comments').delete().eq('id',commentId);if(error)throw error;await loadMatrixExamComments(examId);await loadMatrixExamSocial(examBanks.filter(x=>document.querySelector('[data-exam-post="'+x.id+'"]')));}
      catch(error){alert('تعذر حذف التعليق: '+(error.message||''));}
    }
    async function clearMatrixExamComments(examId){
      if(!(isAdmin||isPrimaryAdminUser()))return;
      if(!confirm('تأكيد مسح كل تعليقات وردود هذا المنشور نهائيًا؟ لا يمكن التراجع عن ذلك.'))return;
      try{const {error}=await db.from('matrix_exam_post_comments').delete().eq('exam_id',examId);if(error)throw error;matrixExamReplyTargets.delete(examId);await loadMatrixExamComments(examId);await loadMatrixExamSocial(examBanks.filter(x=>document.querySelector('[data-exam-post="'+x.id+'"]')));}
      catch(error){alert('تعذر مسح النقاش: '+(error.message||''));}
    }
    async function setMatrixExamCommentReaction(commentId,examId,reaction){
      if(!currentUser){openStudentAuth();return;}
      if(!['like','love','clap','fire'].includes(reaction))return;
      try{
        const {data:existing,error:readError}=await db.from('matrix_exam_post_comment_reactions').select('reaction').eq('comment_id',commentId).eq('user_id',currentUser.id).maybeSingle();if(readError)throw readError;
        if(existing?.reaction===reaction){const {error}=await db.from('matrix_exam_post_comment_reactions').delete().eq('comment_id',commentId).eq('user_id',currentUser.id);if(error)throw error;}
        else{const {error}=await db.from('matrix_exam_post_comment_reactions').upsert({comment_id:commentId,user_id:currentUser.id,reaction},{onConflict:'comment_id,user_id'});if(error)throw error;}
        await loadMatrixExamComments(examId);
      }catch(error){alert('تعذر تسجيل تفاعل التعليق: '+(error.message||''));}
    }
    async function watchMatrixExamAiReply(examId,commentId,attempt=0){
      if(attempt>=28||!matrixExamCommentsOpen.has(examId))return;
      try{
        const {data:comment,error:commentError}=await db.from('matrix_exam_post_comments').select('moderation_status').eq('id',commentId).maybeSingle();
        if(commentError)throw commentError;
        if(!comment)return;
        if(comment.moderation_status==='approved'){
          const {data,error}=await db.from('matrix_exam_post_comment_ai_replies').select('id').eq('comment_id',commentId).maybeSingle();
          if(error)throw error;
          if(data){await loadMatrixExamComments(examId);return;}
        }
        if(comment.moderation_status==='warning'||comment.moderation_status==='rejected')return;
      }catch(error){console.warn('MATRIX AI reply refresh:',error);}
      setTimeout(()=>watchMatrixExamAiReply(examId,commentId,attempt+1),1000);
    }
    async function sendMatrixExamComment(examId){
      if(!currentUser){openStudentAuth();return;}
      const input=document.getElementById('matrixExamCommentInput-'+examId),body=String(input?.value||'').trim();
      if(!body)return;if(body.length>1200){alert('التعليق أطول من الحد المسموح.');return;}
      const parent_id=matrixExamReplyTargets.get(examId)||null;
      try{
        const {data:created,error}=await db.from('matrix_exam_post_comments').insert({exam_id:examId,user_id:currentUser.id,body,parent_id}).select('id').single();
        if(error)throw error;
        input.value='';matrixExamReplyTargets.delete(examId);
        showMatrixToast('تم إرسال تعليقك. MATRIX AI هيكمل معاك الرد هنا.');
        await loadMatrixExamComments(examId);
        await loadMatrixExamSocial(examBanks.filter(x=>document.querySelector('[data-exam-post="'+x.id+'"]')));
        db.functions.invoke('matrix-exam-comment-moderation',{body:{comment_id:created.id}}).then(result=>{if(result.error)throw result.error;if(result.data?.status==='warning')showMatrixToast('تم إخفاء التعليق لمخالفته قواعد النقاش.');}).catch(error=>console.warn('MATRIX background moderation:',error));
        watchMatrixExamAiReply(examId,created.id);
      }catch(error){alert('تعذر إرسال التعليق: '+(error.message||'حاول مرة أخرى.'));}
    }
    async function shareMatrixExam(examId){
      const exam=examBanks.find(x=>x.id===examId);if(!exam)return;
      const url=new URL(window.location.href);url.search='';url.hash='';url.searchParams.set('exam',examId);
      const message='امتحان '+(exam.title||'من MATRIX')+' — افتحه مباشرة من هنا: '+url.href;
      const wa='https://wa.me/?text='+encodeURIComponent(message);
      window.open(wa,'_blank','noopener,noreferrer');
      if(currentUser&&db){
        try{const {error}=await db.from('matrix_exam_post_shares').upsert({exam_id:examId,user_id:currentUser.id},{onConflict:'exam_id,user_id',ignoreDuplicates:true});if(error)throw error;
          await loadMatrixExamSocial(examBanks.filter(x=>document.querySelector('[data-exam-post="'+x.id+'"]')));
        }catch(error){console.warn('تعذر تسجيل مشاركة الامتحان:',error);}
      }
    }
    async function openMatrixExamSetup(id){
      const exam=examBanks.find(x=>x.id===id);if(!exam||!db)return;
      showMatrixOverlay('examOverlay');const box=document.getElementById('examRunner');
      box.innerHTML='<div class="empty"><strong>تجهيز خيارات الامتحان</strong>جارٍ تحميل الفصول المتاحة...</div>';
      try{
        const {data,error}=await db.functions.invoke('matrix-exams',{body:{action:'chapters',exam_id:id}});
        if(error)throw error;
        const chapters=Array.isArray(data?.chapters)?data.chapters:[];
        const options=chapters.map(ch=>'<option value="'+safeText(ch.key)+'">'+safeText(ch.title)+' — '+Number(ch.count||0)+' سؤال</option>').join('');
        box.innerHTML='<section class="matrix-exam-setup"><span class="pill">MATRIX SMART EXAMS</span><h3>اختار نطاق الامتحان</h3><p>حل فصلًا واحدًا، أو اختبر نفسك في كل الفصول معًا. أنت صاحب القرار.</p><label for="matrixExamChapterChoice">الفصل</label><select id="matrixExamChapterChoice" class="field"><option value="">كل الفصول ('+Number(data?.total||exam.question_count||0)+' سؤال)</option>'+options+'</select><label style="display:flex;align-items:flex-start;gap:10px;margin:14px 0;padding:12px;border:1px solid var(--line,#444);border-radius:13px"><input id="matrixExamRevealOnAnswer" type="checkbox" style="width:20px;height:20px;flex:0 0 auto;margin-top:2px"><span><strong>كشف الإجابة أثناء عرض كل الأسئلة</strong><small style="display:block;color:var(--muted,#999);font-weight:500;line-height:1.7">عند التفعيل تظهر الإجابة الصحيحة والتنبيه والاحتفال فور اختيارك، ويُقفل السؤال ولا يمكن تغيير الإجابة. عند إيقافه تقدر تراجع وتغيّر إجاباتك حتى التسليم.</small></span></label><div class="matrix-exam-mode-grid"><button class="matrix-exam-mode" type="button" onclick="startExam(\''+id+'\',{chapter:document.getElementById(\'matrixExamChapterChoice\').value,mode:\'single\'})"><strong>سؤال بسؤال</strong><span>60 ثانية لكل سؤال، ثم تصحيح فوري وانتقال تلقائي</span></button><button class="matrix-exam-mode" type="button" onclick="startExam(\''+id+'\',{chapter:document.getElementById(\'matrixExamChapterChoice\').value,mode:\'all\',revealOnAnswer:document.getElementById(\'matrixExamRevealOnAnswer\')?.checked===true})"><strong>كل الأسئلة معًا</strong><span>حل على راحتك ثم اضغط تسليم لعرض النتيجة</span></button></div></section>';
      }catch(error){box.innerHTML='<div class="empty"><strong>تعذر تحميل فصول الامتحان</strong>'+safeText(error.message||'حاول مرة أخرى.')+'</div>';}
    }
    function emptyHtml(title,desc){return `<div class="empty"><div class="empty-icon">＋</div><strong>${safeText(title)}</strong>${safeText(desc)}</div>`;}
    function resourceCards(items){
      const pinned=Array.isArray(siteSettings.matrixPinned)?siteSettings.matrixPinned:[];
      const ordered=sortMatrixItems(items);
      return '<div class="resource-grid">'+ordered.map(item=>{
        const url=safeHttpUrl(item.external_url||item.file_url||'');const fileName=item.file_name||'ملف';const downloadName=fileName.replace(/["<>]/g,'');let downloadUrl=url;try{const assetUrl=new URL(url,window.location.href),projectUrl=new URL(window.MATRIX_CONFIG?.SUPABASE_URL||'');if(assetUrl.origin===projectUrl.origin&&assetUrl.pathname.includes('/storage/v1/object/')){assetUrl.searchParams.set('download',downloadName);downloadUrl=assetUrl.toString();}}catch(_){}
        const preview=url?`<a class="btn btn-red btn-small" href="${safeText(url)}" onclick="trackResourceView('${safeText(item.id)}','views')" target="_blank" rel="noopener noreferrer">فتح الملف ↗</a>`:'<button class="btn btn-red btn-small" disabled>لا يوجد رابط</button>';
        const download=url?`<a class="btn btn-ghost btn-small" href="${safeText(downloadUrl)}" onclick="trackResourceView('${safeText(item.id)}','downloads')" download="${safeText(downloadName)}" target="_blank" rel="noopener noreferrer">تحميل ↓</a>`:'';
        const aiAction='<button type="button" class="btn btn-ghost btn-small" onclick="openMatrixAssistantForMaterial(\''+safeText(item.id)+'\')" title="اسأل مساعد MATRIX عن هذا الملف">اسأل AI</button>';const favoriteAction=currentUser&&currentRole==='student'&&matrixPresenceVerified?`<button type="button" class="matrix-favorite-button ${matrixStudentFavorites.has(item.id)?'is-saved':''}" onclick="toggleMatrixFavorite('${safeText(item.id)}')" aria-pressed="${matrixStudentFavorites.has(item.id)?'true':'false'}" aria-label="${matrixStudentFavorites.has(item.id)?'إزالة من المحفوظات':'حفظ الملف'}" title="${matrixStudentFavorites.has(item.id)?'إزالة من المحفوظات':'حفظ في ملفاتي المحفوظة'}">${matrixStudentFavorites.has(item.id)?'★ محفوظ':'☆ حفظ'}</button>`:'';
        const adminActions=isAdmin?`<button class="btn btn-ghost btn-small" onclick="openMatrixEdit('file','${safeText(item.id)}')">تعديل ✏️</button><button class="matrix-pin" onclick="toggleMatrixPin('${safeText(item.id)}')">${pinned.includes(item.id)?'📌 مثبت':'📌 تثبيت'}</button><button class="btn btn-ghost btn-small" onclick="deleteResource('${safeText(item.id)}')">حذف</button>`:'';
        const created=item.created_at?new Date(item.created_at).getTime():0;const fresh=created&&Date.now()-created<48*60*60*1000;
        return `<article class="resource"><div class="resource-top"><span class="file-icon"><svg viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></svg></span><span class="pill">${safeText(categoryLabel(item.category))}</span></div><h3>${safeText(item.title)}${fresh?'<span class="matrix-new">جديد</span>':''}</h3><div class="meta">${safeText(item.subject||'')}${item.file_name?' • '+safeText(item.file_name):''}</div>${item.description?`<p class="desc">${safeText(item.description)}</p>`:''}<div class="matrix-meta-count">👁️ ${getResourceCount(item.id,'views')} مشاهدة · ↓ ${getResourceCount(item.id,'downloads')} تحميل على هذا الجهاز</div><div class="resource-actions">${favoriteAction}${aiAction}${preview}${download}${adminActions}</div></article>`;
      }).join('')+'</div>';
    }
    const MATRIX_RESOURCE_COUNT_KEY='matrix-resource-counts-v2';
    const MATRIX_RESOURCE_COUNT_LIMIT=300;
    const MATRIX_UUID_PATTERN=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    function readMatrixResourceCounts(){
      try{
        const parsed=JSON.parse(localStorage.getItem(MATRIX_RESOURCE_COUNT_KEY)||'{}');
        if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return {};
        const entries=Object.entries(parsed).filter(([id,row])=>MATRIX_UUID_PATTERN.test(id)&&row&&typeof row==='object'&&!Array.isArray(row)).slice(-MATRIX_RESOURCE_COUNT_LIMIT);
        return Object.fromEntries(entries.map(([id,row])=>[id,{views:Number.isSafeInteger(Number(row.views))&&Number(row.views)>=0?Number(row.views):0,downloads:Number.isSafeInteger(Number(row.downloads))&&Number(row.downloads)>=0?Number(row.downloads):0}]));
      }catch{return {};}
    }
    function getResourceCount(id,kind='views'){
      if(!MATRIX_UUID_PATTERN.test(String(id||''))||!['views','downloads'].includes(kind))return 0;
      const value=readMatrixResourceCounts()[id]?.[kind]||0;
      return Number.isSafeInteger(value)&&value>=0?value:0;
    }
    function trackResourceView(id,kind='views'){
      const materialId=String(id||'').trim();
      if(!MATRIX_UUID_PATTERN.test(materialId)||!['views','downloads'].includes(kind))return;
      try{
        const all=readMatrixResourceCounts(),row=all[materialId]||{views:0,downloads:0};
        row[kind]=Math.min(Number.MAX_SAFE_INTEGER,row[kind]+1);
        delete all[materialId];all[materialId]=row;
        const keys=Object.keys(all);
        while(keys.length>MATRIX_RESOURCE_COUNT_LIMIT)delete all[keys.shift()];
        localStorage.setItem(MATRIX_RESOURCE_COUNT_KEY,JSON.stringify(all));
      }catch{}
      if(db){
        let visitor='';
        try{visitor=localStorage.getItem('matrix-visitor-id')||'';if(!MATRIX_UUID_PATTERN.test(visitor)){visitor=window.crypto?.randomUUID?.()||'';if(visitor)localStorage.setItem('matrix-visitor-id',visitor);}}catch{}
        if(visitor)db.functions.invoke('matrix-material-events',{body:{material_id:materialId,metric:kind,visitor_id:visitor}}).then(({error})=>{if(error)console.warn('تعذر تسجيل إحصائية الملف:',error);}).catch(error=>console.warn('تعذر تسجيل إحصائية الملف:',error));
      }
    }
    function showMatrixToast(message='تم الحفظ بنجاح ✓',duration=2600){const el=document.getElementById('matrixToast');if(!el)return;el.textContent=message;el.classList.add('show');clearTimeout(matrixToastTimer);matrixToastTimer=setTimeout(()=>el.classList.remove('show'),Math.max(1200,Number(duration)||2600));}
    function openQuickAdd(category){if(!ensureAdmin())return;document.getElementById('fileCategory').value=category;showMatrixOverlay('adminOverlay');showAdminView('files',document.querySelector('#adminOverlay .admin-tab'));document.getElementById('fileTitle').focus();}
    function openMatrixEdit(kind,id){if(!ensureAdmin())return;const item=kind==='file'?resources.find(x=>x.id===id):examBanks.find(x=>x.id===id);if(!item)return;document.getElementById('matrixEditId').value=id;document.getElementById('matrixEditKind').value=kind;document.getElementById('matrixEditTitleField').value=item.title||'';document.getElementById('matrixEditSubject').value=item.subject||'';renderCategoryOptions();document.getElementById('matrixEditCategory').value=item.category||'summaries';document.getElementById('matrixEditCategory').disabled=kind!=='file';document.getElementById('matrixEditDescription').value=item.description||'';document.getElementById('matrixEditUrl').value=item.external_url||item.file_url||item.html_url||'';showMatrixOverlay('matrixEditOverlay');}
    function closeMatrixEdit(){closeOverlay('matrixEditOverlay');}
    async function saveMatrixEdit(){
      if(!ensureAdmin())return;const id=document.getElementById('matrixEditId').value,kind=document.getElementById('matrixEditKind').value,title=document.getElementById('matrixEditTitleField').value.trim(),subject=document.getElementById('matrixEditSubject').value.trim(),description=document.getElementById('matrixEditDescription').value.trim(),url=document.getElementById('matrixEditUrl').value.trim();
      if(!title||!subject){alert('اسم الملف والمادة مطلوبان.');return;}let parsed='';if(url){try{const u=new URL(url);if(!['https:','http:'].includes(u.protocol))throw 0;parsed=u.href}catch{alert('اكتب رابطًا صحيحًا يبدأ بـ https:// أو http://');return;}}
      const btn=document.getElementById('matrixEditSave'),progress=document.getElementById('matrixEditProgress');btn.disabled=true;progress.classList.add('show');progress.querySelector('span').style.width='35%';
      try{const table=kind==='file'?'materials':'exams',patch={title,subject};if(kind==='file'){patch.category=document.getElementById('matrixEditCategory').value;patch.description=description;patch.external_url=parsed||null;/* Keep file_url and storage_path intact: editing metadata must never orphan an uploaded file. */}else patch.html_url=parsed||null;const {error}=await db.from(table).update(patch).eq('id',id);if(error)throw error;progress.querySelector('span').style.width='100%';await loadPublicContent();await renderManage();closeMatrixEdit();showMatrixToast();}
      catch(error){alert('تعذر حفظ التعديلات: '+(error.message||'حاول مرة أخرى.'));}finally{btn.disabled=false;setTimeout(()=>{progress.classList.remove('show');progress.querySelector('span').style.width='0'},350);}
    }
    async function toggleMatrixPin(id){if(!ensureAdmin())return;const pins=Array.isArray(siteSettings.matrixPinned)?siteSettings.matrixPinned.slice():[],next=pins.includes(id)?pins.filter(x=>x!==id):[...pins,id],settings={...siteSettings,matrixPinned:next};try{const {error}=await db.from('site_settings').upsert({id:true,settings},{onConflict:'id'});if(error)throw error;siteSettings=settings;renderContent();showMatrixToast(next.includes(id)?'تم تثبيت الملف ✓':'تم إلغاء التثبيت ✓');}catch(error){alert('تعذر حفظ التثبيت: '+error.message);}}
    let matrixScrollFrame=0,matrixProgressHideTimer=0;
    function updateMatrixScrollUI(){
      if(matrixScrollFrame)return;
      matrixScrollFrame=requestAnimationFrame(()=>{
        matrixScrollFrame=0;
        const y=window.scrollY||document.documentElement.scrollTop||0;
        const doc=document.documentElement;
        const max=Math.max(1,doc.scrollHeight-window.innerHeight);
        const progress=Math.max(0,Math.min(100,(y/max)*100));
        const bar=document.getElementById('matrixNavigationProgress');
        if(bar){const fill=bar.querySelector('span');if(fill)fill.style.width=progress.toFixed(2)+'%';bar.classList.toggle('is-active',y>2);}
      });
      clearTimeout(matrixProgressHideTimer);
      matrixProgressHideTimer=setTimeout(()=>{if((window.scrollY||0)<3)document.getElementById('matrixNavigationProgress')?.classList.remove('is-active');},420);
    }
    window.addEventListener('scroll',updateMatrixScrollUI,{passive:true});
    window.addEventListener('resize',updateMatrixScrollUI,{passive:true});
    window.addEventListener('pageshow',updateMatrixScrollUI,{passive:true});
    function linkifyCollectionText(value){
      const escaped=safeText(value||'');
      return escaped.replace(/(https?:\/\/[^\s<]+)/g,raw=>{const clean=raw.replace(/[)،،.؛;]+$/,'');const tail=raw.slice(clean.length);return `<a href="${clean}" target="_blank" rel="noopener noreferrer">${clean}</a>${tail}`;});
    }

    let matrixStudentFavorites=new Set(),matrixFavoritesOwnerId=null,matrixFavoritesLoadedOwnerId=null;
    let matrixFavoritesLoading=null,matrixStudentDashboardOwner=null,matrixStudentDashboardLoading=null;
    const matrixFavoriteBusyIds=new Set();
    function canUseMatrixStudentWorkspace(){return Boolean(db&&currentUser&&currentRole==='student'&&matrixPresenceVerified);}
    function resetMatrixStudentWorkspace(){
      matrixStudentFavorites=new Set();matrixFavoritesOwnerId=null;matrixFavoritesLoadedOwnerId=null;
      matrixFavoritesLoading=null;matrixStudentDashboardOwner=null;matrixStudentDashboardLoading=null;matrixFavoriteBusyIds.clear();
      const hub=document.getElementById('matrixStudentHub');if(hub)hub.hidden=true;
    }
    async function loadMatrixStudentFavorites(force=false){
      if(!canUseMatrixStudentWorkspace()){matrixStudentFavorites=new Set();matrixFavoritesOwnerId=null;matrixFavoritesLoadedOwnerId=null;return false;}
      const owner=currentUser.id;
      if(!force&&matrixFavoritesLoadedOwnerId===owner)return true;
      if(matrixFavoritesLoading&&matrixFavoritesOwnerId===owner)return matrixFavoritesLoading;
      matrixFavoritesOwnerId=owner;matrixStudentFavorites=new Set();
      const task=(async()=>{
        const {data,error}=await db.from('matrix_student_favorites').select('material_id').eq('user_id',owner).order('created_at',{ascending:false}).order('material_id',{ascending:true}).limit(1000);
        if(error)throw error;
        if(currentUser?.id!==owner||!canUseMatrixStudentWorkspace())return false;
        matrixStudentFavorites=new Set((data||[]).map(row=>row.material_id).filter(Boolean));
        matrixFavoritesLoadedOwnerId=owner;renderContent();return true;
      })();
      matrixFavoritesLoading=task;
      try{return await task;}
      catch(error){console.warn('تعذر تحميل المحفوظات المتزامنة:',error);matrixFavoritesLoadedOwnerId=null;return false;}
      finally{if(matrixFavoritesLoading===task)matrixFavoritesLoading=null;}
    }
    function openMatrixJourney(){
      closeSiteMenu(true);
      if(!currentUser||currentRole!=='student'){
        if(currentRole==='admin'){showMatrixToast('رحلة الطالب الشخصية تظهر عند الدخول بحساب طالب.');return;}
        openStudentAuth();showMatrixToast('سجّل الدخول بحساب الطالب لمتابعة رحلتك الدراسية.');return;
      }
      if(!matrixPresenceVerified){showMatrixToast('جارٍ التحقق من حسابك. جرّب مرة أخرى بعد لحظة.');return;}
      if(matrixCurrentView!=='home')goHome();
      const hub=document.getElementById('matrixStudentHub');if(hub)hub.hidden=false;
      Promise.all([loadMatrixStudentFavorites(true),loadMatrixStudentDashboard(true)]).finally(()=>{
        if(hub){hub.hidden=false;hub.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});}
      });
    }
    function openMatrixAIEntry(){
      closeSiteMenu(true);
      if(currentUser&&currentRole==='admin'&&isAdmin){
        showMatrixOverlay('adminOverlay');
        const tab=document.getElementById('matrixAiStudioTab');if(tab)tab.click();
        return;
      }
      openMatrixAssistant();
    }
    function renderMatrixSavedItems(){
      const title=document.getElementById('infoTitle'),content=document.getElementById('infoContent');if(!title||!content)return;
      title.textContent='ملفاتي المحفوظة';
      const items=resources.filter(item=>matrixStudentFavorites.has(item.id));
      content.innerHTML='<p class="matrix-saved-intro">ملفاتك المحفوظة مرتبطة بحسابك، وتظهر على أجهزتك عند تسجيل الدخول بالحساب نفسه.</p>'+
        (items.length?resourceCards(items):'<div class="empty"><strong>لسه مفيش ملفات محفوظة</strong>استخدم زر ☆ حفظ على أي ملف دراسي لإضافته هنا.</div>');
      showMatrixOverlay('infoOverlay');
    }
    async function openMatrixSavedItems(){
      if(!canUseMatrixStudentWorkspace()){openStudentAuth();return;}
      await loadMatrixStudentFavorites(true);renderMatrixSavedItems();
    }
    async function toggleMatrixFavorite(materialId){
      if(!canUseMatrixStudentWorkspace()){openStudentAuth();showMatrixToast('سجّل الدخول بحساب الطالب لحفظ ملفاتك.');return;}
      const id=String(materialId||'');if(!resources.some(item=>item.id===id)||matrixFavoriteBusyIds.has(id))return;
      const adding=!matrixStudentFavorites.has(id);matrixFavoriteBusyIds.add(id);
      if(adding)matrixStudentFavorites.add(id);else matrixStudentFavorites.delete(id);
      renderContent();
      const savedPanel=document.getElementById('infoOverlay');
      if(savedPanel?.classList.contains('show')&&document.getElementById('infoTitle')?.textContent==='ملفاتي المحفوظة')renderMatrixSavedItems();
      try{
        const query=adding?db.from('matrix_student_favorites').insert({material_id:id}):db.from('matrix_student_favorites').delete().eq('material_id',id);
        const {error}=await query;if(error)throw error;
        if(document.getElementById('infoOverlay')?.classList.contains('show')&&document.getElementById('infoTitle')?.textContent==='ملفاتي المحفوظة')renderMatrixSavedItems();
        showMatrixToast(adding?'اتحفظ الملف في حسابك على كل أجهزتك ✓':'تمت إزالة الملف من المحفوظات');
      }catch(error){
        if(adding)matrixStudentFavorites.delete(id);else matrixStudentFavorites.add(id);
        renderContent();
        if(document.getElementById('infoOverlay')?.classList.contains('show')&&document.getElementById('infoTitle')?.textContent==='ملفاتي المحفوظة')renderMatrixSavedItems();
        showMatrixToast('تعذر تحديث المحفوظات: '+(error.message||'حاول مرة أخرى'));
      }finally{matrixFavoriteBusyIds.delete(id);}
    }
    function matrixStudentFormatDate(value){const date=new Date(value);return Number.isNaN(date.getTime())?'—':date.toLocaleDateString('ar-EG',{day:'numeric',month:'short'});}
    async function loadMatrixStudentDashboard(force=false){
      const hub=document.getElementById('matrixStudentHub'),content=document.getElementById('matrixStudentHubContent');
      if(!hub||!content)return;if(!canUseMatrixStudentWorkspace()){hub.hidden=true;return;}
      const owner=currentUser.id;
      if(!force&&matrixStudentDashboardOwner===owner&&content.dataset.loaded==='true')return;
      if(matrixStudentDashboardLoading)return matrixStudentDashboardLoading;
      content.dataset.loaded='false';
      content.innerHTML='<div class="matrix-hub-loading"><span class="matrix-hub-spinner" aria-hidden="true"></span> جارٍ تحميل نتائجك ومحفوظاتك...</div>';
      const task=(async()=>{
        const {data,error}=await db.functions.invoke('matrix-exams',{body:{action:'history'}});if(error)throw error;
        if(currentUser?.id!==owner||!canUseMatrixStudentWorkspace())return;
        const rows=Array.isArray(data?.attempts)?data.attempts:[];const historyLimited=Boolean(data?.limited);
        const average=rows.length?Math.round(rows.reduce((sum,row)=>sum+Number(row.percentage||0),0)/rows.length):0;
        const best=rows.length?Math.max(...rows.map(row=>Number(row.percentage)||0)):0;
        const grouped=new Map();
        rows.forEach(row=>{const exam=Array.isArray(row.exams)?row.exams[0]:(row.exams||{});const subject=String(exam.subject||'غير محدد');const values=grouped.get(subject)||[];values.push(Number(row.percentage)||0);grouped.set(subject,values);});
        const subjects=[...grouped.entries()].map(([name,values])=>({name,count:values.length,average:Math.round(values.reduce((a,b)=>a+b,0)/values.length)})).sort((a,b)=>b.count-a.count||b.average-a.average).slice(0,4);
        const badges=[];
        if(rows.length>=1)badges.push('<span class="matrix-achievement">✦ أول خطوة</span>');
        if(rows.length>=5)badges.push('<span class="matrix-achievement">◈ مواظب · 5 محاولات</span>');
        if(rows.length>=3&&average>=85)badges.push('<span class="matrix-achievement">★ أداء متميز</span>');
        const stat=(label,value,detail)=>'<article class="matrix-hub-stat"><span>'+label+'</span><strong>'+value+'</strong><small>'+detail+'</small></article>';
        const profileMeta=currentUser?.user_metadata||{},profileName=String(profileMeta.full_name||profileMeta.name||profileMeta.display_name||currentUser?.email?.split('@')[0]||'طالب MATRIX').trim(),profileInitial=Array.from(profileName)[0]||'M',profileRole=isAdmin?'إدارة MATRIX':'طالب MATRIX',joinedAt=currentUser?.created_at?matrixStudentFormatDate(currentUser.created_at):'';
        let html='<section aria-label="ملفك الدراسي" style="display:flex;align-items:center;gap:12px;padding:13px 15px;margin-bottom:14px;border:1px solid rgba(229,9,20,.22);border-radius:17px;background:linear-gradient(120deg,rgba(229,9,20,.10),rgba(128,128,128,.045))"><span style="display:grid;place-items:center;flex:0 0 48px;width:48px;height:48px;border-radius:15px;background:linear-gradient(145deg,#e50914,#760812);color:#fff;font-size:1.25rem;font-weight:900">'+safeText(profileInitial)+'</span><span style="display:grid;gap:3px;min-width:0;flex:1"><strong style="font-size:.98rem;overflow-wrap:anywhere">'+safeText(profileName)+'</strong><small style="color:var(--muted,#999)">'+profileRole+(joinedAt?' · عضو منذ '+safeText(joinedAt):'')+'</small></span><span style="font-size:.68rem;font-weight:850;color:#ff777e;white-space:nowrap">ملفي الدراسي</span></section><div class="matrix-hub-stats">'+stat('محاولاتك',rows.length.toLocaleString('ar-EG'),historyLimited?'أحدث 100 محاولة في السجل':'إجمالي الامتحانات المحفوظة')+
          stat('متوسط درجاتك',average.toLocaleString('ar-EG')+'%',historyLimited?'أحدث 100 محاولة':'على مستوى كل المحاولات')+
          stat('أفضل نتيجة',Math.round(best).toLocaleString('ar-EG')+'%',historyLimited?'أفضل نتيجة ضمن أحدث 100 محاولة':'أعلى درجة حققتها')+
          stat('ملفات محفوظة',matrixStudentFavorites.size.toLocaleString('ar-EG'),'متاحة على أجهزتك')+'</div>';
        if(historyLimited)html+='<p class="matrix-hub-footnote" role="status">ملخص الدرجات والمتابعة محسوب من أحدث 100 محاولة فقط؛ قد توجد محاولات أقدم في سجلك.</p>';
        if(badges.length)html+='<div class="matrix-achievement-row">'+badges.join('')+'</div>';
        html+='<div class="matrix-hub-columns"><section class="matrix-hub-panel"><div class="matrix-hub-panel-head"><h3>أحدث المحاولات</h3><button type="button" onclick="loadExamHistory()">عرض السجل الكامل ↗</button></div>';
        if(rows.length){
          html+='<div class="matrix-hub-recent">'+rows.slice(0,3).map(row=>{
            const exam=Array.isArray(row.exams)?row.exams[0]:(row.exams||{});
            return '<article class="matrix-hub-attempt"><span class="matrix-hub-attempt-mark">'+(Number(row.percentage)>=80?'✓':'•')+'</span><div><strong>'+safeText(exam.title||'امتحان')+'</strong><small>'+safeText(exam.subject||'')+' · '+matrixStudentFormatDate(row.submitted_at)+'</small></div><b>'+Math.round(Number(row.percentage)||0)+'%</b></article>';
          }).join('')+'</div>';
        }else html+='<div class="matrix-hub-empty"><span>✦</span><strong>أول امتحان ليك لسه مستنيك</strong><p>حل امتحان تفاعلي بعد تسجيل الدخول، وهنعرض تقدمك هنا تلقائيًا.</p><button type="button" onclick="openSection(\'exams\')">استكشف الامتحانات</button></div>';
        html+='</section><section class="matrix-hub-panel"><div class="matrix-hub-panel-head"><h3>متابعة المواد</h3><span>حسب المحاولات المسجلة</span></div>';
        if(subjects.length)html+='<div class="matrix-hub-subjects">'+subjects.map(item=>'<div class="matrix-hub-subject"><div><strong>'+safeText(item.name)+'</strong><span>'+item.count.toLocaleString('ar-EG')+' محاولة · '+item.average+'%</span></div><div class="matrix-hub-track"><i style="width:'+Math.max(0,Math.min(100,item.average))+'%"></i></div></div>').join('')+'</div>';
        else html+='<div class="matrix-hub-empty"><span>◌</span><strong>المتابعة هتظهر بعد أول امتحان</strong><p>هنا هتقدر تشوف متوسطك في كل مادة.</p></div>';
        html+='</section></div><div class="matrix-hub-actions"><button type="button" class="matrix-hub-action-primary" onclick="openSection(\'exams\')">ابدأ امتحانًا جديدًا <span>↗</span></button><button type="button" onclick="openMatrixSavedItems()">ملفاتي المحفوظة <span>★</span></button><button type="button" onclick="openMatrixAssistant()">اسأل مساعد MATRIX <span>✦</span></button></div>';
        content.innerHTML=html;content.dataset.loaded='true';matrixStudentDashboardOwner=owner;
      })();
      matrixStudentDashboardLoading=task;
      try{await task;}catch(error){
        console.warn('تعذر تحديث لوحة الطالب:',error);
        if(currentUser?.id===owner){content.innerHTML='<div class="matrix-hub-error"><strong>تعذر تحميل ملخصك الدراسي الآن</strong><p>'+safeText(error.message||'تحقق من اتصال الإنترنت وحاول مرة أخرى.')+'</p><button type="button" onclick="loadMatrixStudentDashboard(true)">إعادة المحاولة</button></div>';content.dataset.loaded='false';}
      }finally{if(matrixStudentDashboardLoading===task)matrixStudentDashboardLoading=null;}
    }
    function matrixGlobalShortcuts(event){
      if(!(event.ctrlKey||event.metaKey)||event.altKey||String(event.key).toLowerCase()!=='k')return;
      const target=event.target;
      if(target&&(target.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)))return;
      event.preventDefault();openQuickSearch();
    }
    
    function renderCollectionCard(item){
      const pinned=Array.isArray(siteSettings.matrixPinned)&&siteSettings.matrixPinned.includes(item.id);const created=item.created_at?new Date(item.created_at).getTime():0;const fresh=created&&Date.now()-created<48*60*60*1000;
      const edit=isAdmin?`<button class="btn btn-ghost btn-small" onclick="openMatrixEdit('file','${safeText(item.id)}')">تعديل ✏️</button><button class="matrix-pin" onclick="toggleMatrixPin('${safeText(item.id)}')">${pinned?'📌 مثبت':'📌 تثبيت'}</button><button class="btn btn-ghost btn-small" onclick="deleteResource('${safeText(item.id)}')">حذف</button>`:'';
      return `<article class="collection-card"><h3>${safeText(item.title)}${fresh?'<span class="matrix-new">جديد</span>':''}</h3><div class="collection-meta">${safeText(item.subject||'')} • تجميعة روابط وأسئلة</div><div class="collection-body">${linkifyCollectionText(item.description||'')}</div><div class="collection-actions"><button class="btn btn-ghost btn-small" type="button" onclick="openMatrixAssistantForCollection('${safeText(item.id)}')">اسأل MATRIX AI</button>${edit}</div></article>`;
    }

    let matrixPresenceVerified=false;
    const matrixAuthRestoreTasks=new Map();
    async function restoreAuthSession(user){
      if(!user?.id)return false;
      const existing=matrixAuthRestoreTasks.get(user.id);
      if(existing)return existing;
      const task=Promise.resolve().then(()=>restoreAuthSessionInternal(user));
      matrixAuthRestoreTasks.set(user.id,task);
      try{return await task;}
      finally{if(matrixAuthRestoreTasks.get(user.id)===task)matrixAuthRestoreTasks.delete(user.id);}
    }
    async function restoreAuthSessionInternal(user){
      currentUser=user;isAdmin=false;currentRole=null;matrixPresenceVerified=false;
      try{
        let presence=null,presenceError=null;
        for(let attempt=0;attempt<2;attempt++){
          const result=await db.rpc('matrix_member_presence');
          presence=result.data;presenceError=result.error;
          if(!presenceError)break;
          if(attempt===0)await new Promise(resolve=>setTimeout(resolve,700));
        }
        if(presenceError){
          // Authentication is independent from the optional presence check.
          // Keep the Supabase session, but do not grant admin privileges until verified.
          console.warn('تعذر التحقق من حضور الحساب مؤقتًا؛ ستظل جلسة الدخول محفوظة:',presenceError);
        }else if(!presence){
          console.warn('لم يرجع فحص حضور الحساب نتيجة؛ ستظل الجلسة محفوظة مع تعطيل صلاحيات الإدارة مؤقتًا.');
        }else if(presence.banned||presence.force_logout||presence.profile_missing){
          await db.auth.signOut();currentUser=null;isAdmin=false;currentRole=null;matrixPresenceVerified=false;
          stopMatrixPresenceHeartbeat();updateAccountButton();
          const message=presence.banned?'هذا الحساب محظور من استخدام MATRIX.':'تم إنهاء الجلسة بواسطة إدارة MATRIX.';
          if(document.getElementById('studentAuthMessage'))showMessage('studentAuthMessage',message,'error');
          return false;
        }
        const {data,error}=await db.from('profiles').select('role').eq('id',user.id).maybeSingle();
        if(error)throw error;
        if(!data||!['admin','student'].includes(data.role)){
          console.warn('تعذر العثور على دور صالح للحساب؛ سيتم رفض الحساب.');
          await db.auth.signOut();currentUser=null;isAdmin=false;currentRole=null;matrixPresenceVerified=false;
          stopMatrixPresenceHeartbeat();updateAccountButton();
          return false;
        }
        currentRole=data.role;
        matrixPresenceVerified=Boolean(presence&&!presenceError&&!presence.banned&&!presence.force_logout&&!presence.profile_missing&&presence.role===data.role);
        isAdmin=data.role==='admin'&&matrixPresenceVerified;
        startMatrixPresenceHeartbeat();
        
        renderContent();if(isAdmin){await renderManage();}
        updateAccountButton();
        if(currentRole==='student'&&matrixPresenceVerified){await Promise.all([loadMatrixStudentFavorites(),loadMatrixStudentDashboard(true)]);}
        else{resetMatrixStudentWorkspace();}
        if(matrixPresenceVerified)void resumePendingMatrixExam();
        if(!matrixPresenceVerified&&document.getElementById('studentAuthMessage'))showMessage('studentAuthMessage','تم الاحتفاظ بتسجيل الدخول. جارٍ إعادة التحقق من أمان الحساب؛ صلاحيات الإدارة تظل مغلقة حتى اكتمال التحقق.','error');
        return true;
      }catch(error){
        console.error('تعذر إكمال التحقق من الحساب؛ تم الاحتفاظ بالجلسة للمحاولة مجددًا:',error);
        currentUser=user;isAdmin=false;currentRole=null;matrixPresenceVerified=false;
        stopMatrixPresenceHeartbeat();updateAccountButton();
        if(document.getElementById('studentAuthMessage'))showMessage('studentAuthMessage','حسابك ما زال مسجلًا، لكن تعذر التحقق مؤقتًا. حدّث الصفحة أو حاول بعد لحظات دون إعادة تسجيل الدخول.','error');
        return true;
      }
    }
    function updateAccountButton(){
      const state=!currentUser?'guest':(isAdmin?'admin':'student');
      const studentCapIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 9.2 12 4.8l9.5 4.4L12 13.7 2.5 9.2Z"/><path d="M6.2 11v4.3c3.7 2.4 7.9 2.4 11.6 0V11M21.5 9.4v5.2"/></svg>';
      const adminLaptopIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="4" width="14" height="12" rx="1.5"/><path d="M3 20h18l-1.5-3h-15L3 20Z"/></svg>';
      const menuAction=document.getElementById('menuAuthAction');
      const menuLabel=document.getElementById('menuAuthLabel');
      const menuIcon=document.getElementById('menuAuthIcon');
      if(menuAction&&menuLabel){
        const signedIn=Boolean(currentUser);
        menuAction.dataset.accountState=state;
        menuLabel.textContent=signedIn?'تسجيل خروج':'تسجيل الدخول';
        if(menuIcon)menuIcon.innerHTML=state==='admin'?adminLaptopIcon:studentCapIcon;
        menuAction.setAttribute('aria-label',menuLabel.textContent);
        menuAction.title=menuLabel.textContent;
      }
      const adminLink=document.getElementById('adminFooterLink');
      const controlCard=document.getElementById('matrixControlCard');
      const adminSession=Boolean(currentUser&&isAdmin&&currentRole==='admin');
      if(adminLink)adminLink.hidden=!adminSession;
      if(controlCard)controlCard.hidden=!adminSession;
      const leaderboardButton=document.getElementById('matrixLeaderboardMenuButton');
      const leaderboardMembersAnchor=document.getElementById('matrixMembersMenuButton');
      const clockCard=document.querySelector('.site-menu-list .matrix-clock-card');
      if(leaderboardButton){
        const target=adminSession&&leaderboardMembersAnchor?leaderboardMembersAnchor:clockCard;
        if(target&&leaderboardButton.previousElementSibling!==target)target.insertAdjacentElement('afterend',leaderboardButton);
        leaderboardButton.hidden=false;
        leaderboardButton.style.setProperty('display','flex','important');
        leaderboardButton.removeAttribute('aria-hidden');
        leaderboardButton.tabIndex=0;
      }
      const membersButton=document.getElementById('matrixMembersMenuButton');
      if(membersButton){
        membersButton.hidden=!adminSession;
        membersButton.style.setProperty('display',adminSession?'flex':'none','important');
        membersButton.setAttribute('aria-hidden',String(!adminSession));
        membersButton.tabIndex=adminSession?0:-1;
      }
      if(!adminSession){
        const membersOverlay=document.getElementById('matrixMembersOverlay');
        if(membersOverlay?.classList.contains('show'))closeMatrixMembers();
        matrixMembersCache=[];
      }
      updateMatrixWelcome();
    }
    function handleMenuAuthAction(){
      closeSiteMenu(true);
      if(currentUser){logoutAccount();return;}
      openStudentAuth();
    }
    function openMatrixControlCenter(){
      if(!ensureAdmin())return;
      closeSiteMenu(true);
      const overlay=document.getElementById('adminOverlay');
      if(!overlay)return;
      showMatrixOverlay('adminOverlay');
      const firstTab=document.querySelector('#adminOverlay .admin-tab');
      showAdminView('manage',document.querySelectorAll('#adminOverlay .admin-tab')[3]||firstTab);
    }
    function openAdminPanelFromFooter(){
      if(!(currentUser&&isAdmin&&currentRole==='admin')){
        const link=document.getElementById('adminFooterLink');if(link)link.hidden=true;
        return;
      }
      showMatrixOverlay('adminOverlay');
    }
    function openStudentAuth(){
      closeSiteMenu(true);
      const overlay=document.getElementById('studentAuthOverlay');showMatrixOverlay('studentAuthOverlay');
      const signedIn=Boolean(currentUser);
      document.getElementById('studentAuthForm').style.display=signedIn?'none':'block';
      document.getElementById('studentSignedInPanel').style.display=signedIn?'block':'none';
      document.getElementById('studentAuthMessage').textContent='';
      const authHint=document.getElementById('studentAuthHint');if(authHint)authHint.textContent=readPendingMatrixExam()?'سجّل الدخول لبدء الامتحان وحفظ نتيجتك. بعد التحقق من حسابك سيفتح الامتحان الذي اخترته تلقائيًا.':'تصفح MATRIX متاح للجميع. سجّل الدخول أو أنشئ حسابًا لاستخدام المميزات التي تتطلب حسابًا.';
      if(signedIn){document.getElementById('studentSignedInText').textContent=isAdmin?'أنت مسجل الدخول بحساب إدارة MATRIX.':'أنت مسجل الدخول بحساب طالب في MATRIX.';}
      else{setStudentAuthMode(studentAuthMode);document.getElementById('studentEmail').focus();}
    }
    function setStudentAuthMode(mode){
      studentAuthMode=mode==='signup'?'signup':'login';
      const signup=studentAuthMode==='signup';
      const confirmWrap=document.getElementById('studentConfirmWrap');
      const forgot=document.getElementById('studentForgotPassword');
      const submit=document.getElementById('studentAuthSubmit');
      const switchText=document.getElementById('studentAuthSwitchText');
      const switchButton=document.getElementById('studentAuthSwitchButton');
      if(confirmWrap)confirmWrap.style.display=signup?'block':'none';
      if(forgot)forgot.style.display=signup?'none':'block';
      const password=document.getElementById('studentPassword');if(password)password.autocomplete=signup?'new-password':'current-password';
      const identifier=document.getElementById('studentEmail');if(identifier){identifier.type='email';identifier.autocomplete='email';identifier.placeholder='البريد الإلكتروني';}const identifierLabel=document.getElementById('studentEmailLabel');if(identifierLabel)identifierLabel.textContent='البريد الإلكتروني';
      if(submit)submit.textContent=signup?'إنشاء حساب':'تسجيل الدخول';
      if(switchText)switchText.textContent=signup?'لديك حساب بالفعل؟':'ليس لديك حساب؟';
      if(switchButton){switchButton.textContent=signup?'تسجيل الدخول':'إنشاء حساب';switchButton.onclick=()=>setStudentAuthMode(signup?'login':'signup');}
      clearMessage('studentAuthMessage');
    }
    async function startStudentOAuth(provider){
      clearMessage('studentAuthMessage');
      if(!db){showMessage('studentAuthMessage','خدمة الحسابات غير متاحة حاليًا. حاول مرة أخرى لاحقًا.','error');return;}
      if(provider!=='google')return;
      const enabledProviders=window.MATRIX_CONFIG?.OAUTH_PROVIDERS||{};
      if(enabledProviders[provider]!==true){
        const providerName='Google';
        showMessage('studentAuthMessage','تسجيل الدخول عبر '+providerName+' غير مفعّل بعد في Supabase. استخدم البريد الإلكتروني حاليًا، ولن يتم تحويلك إلى صفحة خطأ.','error');
        return;
      }
      const buttons=document.querySelectorAll('#studentAuthForm button[onclick^="startStudentOAuth(\'google\')"]');
      buttons.forEach(button=>button.disabled=true);
      try{
        const redirectTo=window.location.origin+window.location.pathname;
        const {data,error}=await db.auth.signInWithOAuth({
          provider,
          options:{redirectTo,skipBrowserRedirect:false}
        });
        if(error)throw error;
        if(!data?.url)throw new Error('لم يرجع مزود الدخول رابط المصادقة. راجع تفعيل المزود وإعدادات إعادة التوجيه في Supabase.');
      }catch(error){
        const providerName='Google';
        showMessage('studentAuthMessage','تعذر بدء تسجيل الدخول عبر '+providerName+': '+(error.message||'تحقق من إعداد مزود الدخول في Supabase.'),'error');
        buttons.forEach(button=>button.disabled=false);
      }
    }

    async function sendStudentPasswordReset(){
      clearMessage('studentAuthMessage');
      if(!db){showMessage('studentAuthMessage','خدمة الحسابات غير متاحة حاليًا. حاول مرة أخرى لاحقًا.','error');return;}
      const email=document.getElementById('studentEmail').value.trim();
      if(!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){showMessage('studentAuthMessage','اكتب بريدك الإلكتروني أولًا، ثم اضغط «نسيت كلمة المرور؟».','error');document.getElementById('studentEmail').focus();return;}
      const button=document.getElementById('studentForgotPassword');button.disabled=true;button.textContent='جارٍ إرسال رابط الاستعادة...';
      try{
        const redirectTo=window.location.origin+window.location.pathname;
        const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo});
        if(error)throw error;
        showMessage('studentAuthMessage','إذا كان البريد مسجلًا، فستصلك رسالة تحتوي على رابط آمن لإعادة تعيين كلمة المرور. افحص صندوق الوارد والرسائل غير المرغوب فيها.');
      }catch(error){showMessage('studentAuthMessage','تعذر إرسال رابط الاستعادة: '+(error.message||'حاول مرة أخرى لاحقًا.'),'error');}
      finally{button.disabled=false;button.textContent='نسيت كلمة المرور؟';}
    }

    async function completeStudentPasswordReset(){
      clearMessage('studentRecoveryMessage');
      if(!db){showMessage('studentRecoveryMessage','خدمة الحسابات غير متاحة حاليًا.','error');return;}
      const password=document.getElementById('studentNewPassword').value;
      const confirm=document.getElementById('studentNewPasswordConfirm').value;
      if(password.length<6){showMessage('studentRecoveryMessage','كلمة المرور يجب ألا تقل عن 6 أحرف.','error');return;}
      if(password!==confirm){showMessage('studentRecoveryMessage','تأكيد كلمة المرور غير مطابق.','error');return;}
      const button=document.getElementById('studentRecoverySubmit');button.disabled=true;button.textContent='جارٍ حفظ كلمة المرور...';
      try{
        const {error}=await db.auth.updateUser({password});if(error)throw error;
        showMessage('studentRecoveryMessage','تم تحديث كلمة المرور بنجاح. يمكنك الآن استخدام كلمة المرور الجديدة لتسجيل الدخول.');
        document.getElementById('studentNewPassword').value='';document.getElementById('studentNewPasswordConfirm').value='';
        setTimeout(()=>closeOverlay('studentRecoveryOverlay'),1800);
      }catch(error){showMessage('studentRecoveryMessage','تعذر تحديث كلمة المرور: '+(error.message||'قد يكون رابط الاستعادة منتهي الصلاحية. اطلب رابطًا جديدًا.'),'error');}
      finally{button.disabled=false;button.textContent='حفظ كلمة المرور الجديدة';}
    }

    async function readMatrixAuthError(error){
      const message=String(error?.message||'');
      try{const response=error?.context;if(response&&typeof response.clone==='function'){const body=await response.clone().json();if(body?.error)return String(body.error);}}catch(_){}
      if(/invalid login credentials|invalid_credentials|email or password/i.test(message))return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
      if(/email not confirmed/i.test(message))return 'لازم تأكد البريد الإلكتروني من الرسالة اللي وصلتك قبل تسجيل الدخول.';
      if(/user already registered|already been registered|email.*already/i.test(message))return 'البريد الإلكتروني مسجل بالفعل. جرّب تسجيل الدخول بدل إنشاء حساب جديد.';
      return message||'تعذر إكمال العملية. حاول مرة أخرى.';
    }
    async function submitStudentAuth(){
      clearMessage('studentAuthMessage');
      if(!db){showMessage('studentAuthMessage','خدمة الحسابات غير متاحة حاليًا. حاول مرة أخرى لاحقًا.','error');return;}
      const identifier=document.getElementById('studentEmail').value.trim();
      const password=document.getElementById('studentPassword').value;
      const confirm=document.getElementById('studentPasswordConfirm').value;
      if(!identifier||!password){showMessage('studentAuthMessage','اكتب البريد الإلكتروني وكلمة المرور.','error');return;}
      if(password.length<6){showMessage('studentAuthMessage','كلمة المرور يجب ألا تقل عن 6 أحرف.','error');return;}
      if(studentAuthMode==='signup'){
        if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)){showMessage('studentAuthMessage','اكتب بريدًا إلكترونيًا صحيحًا لإنشاء الحساب.','error');return;}
        if(password!==confirm){showMessage('studentAuthMessage','تأكيد كلمة المرور غير مطابق.','error');return;}
      }
      const button=document.getElementById('studentAuthSubmit');button.disabled=true;button.textContent=studentAuthMode==='signup'?'جارٍ إنشاء الحساب...':'جارٍ تسجيل الدخول...';
      try{
        if(studentAuthMode==='signup'){
          const {data,error}=await db.auth.signUp({email:identifier,password});if(error)throw error;if(data.user&&Array.isArray(data.user.identities)&&data.user.identities.length===0)throw new Error('البريد الإلكتروني مسجل بالفعل. سجّل الدخول بدل إنشاء حساب جديد.');
          if(data.session&&data.user){
            const ok=await restoreAuthSession(data.user);
            if(!ok||!currentRole)throw new Error('تم إنشاء الحساب، لكن تعذر التحقق من صلاحياته. حاول تسجيل الدخول مرة أخرى أو تواصل مع إدارة MATRIX.');
            document.getElementById('studentAuthForm').style.display='none';document.getElementById('studentSignedInPanel').style.display='block';document.getElementById('studentSignedInText').textContent='تم إنشاء حسابك وتسجيل الدخول بنجاح.';showMessage('studentAuthMessage','أهلًا بك في MATRIX!');
          }else{setStudentAuthMode('login');showMessage('studentAuthMessage','تم إنشاء طلب الحساب. راجع بريدك الإلكتروني لتأكيد الحساب، ثم سجّل الدخول بالبريد الإلكتروني.');}
        }else{
          const {data,error}=await db.auth.signInWithPassword({email:identifier,password});
          if(error)throw error;
          const ok=await restoreAuthSession(data.user);
          if(!ok){throw new Error('تعذر التحقق من صلاحية الحساب. إذا كانت المشكلة مؤقتة فستظل جلسة الدخول محفوظة ويمكن إعادة المحاولة دون إدخال كلمة المرور.');}if(!currentRole){showMessage('studentAuthMessage','تم حفظ جلسة الدخول، لكن التحقق من دور الحساب متعذر مؤقتًا. أعد تحميل الصفحة بعد لحظات دون تسجيل الدخول مجددًا.','error');}
          document.getElementById('studentAuthForm').style.display='none';document.getElementById('studentSignedInPanel').style.display='block';
          document.getElementById('studentSignedInText').textContent=isAdmin?'تم تسجيل الدخول بحساب الإدارة.':'تم تسجيل الدخول بحساب الطالب بنجاح.';
          showMessage('studentAuthMessage','أهلًا بك في MATRIX!');
          if(isAdmin&&!matrixExamLaunchInProgress&&!readPendingMatrixExam()&&!document.getElementById('examOverlay')?.classList.contains('show')){closeOverlay('studentAuthOverlay',true);showMatrixOverlay('adminOverlay');}
          
        }
      }catch(error){showMessage('studentAuthMessage',await readMatrixAuthError(error),'error');}
      finally{button.disabled=false;button.textContent=studentAuthMode==='signup'?'إنشاء الحساب':'دخول';}
    }
    async function logoutAccount(){
      try{
        if(db){const {error}=await db.auth.signOut();if(error)throw error;}
        currentUser=null;isAdmin=false;currentRole=null;stopMatrixPresenceHeartbeat();resetMatrixStudentWorkspace();
        closeSiteMenu();closeOverlay('studentAuthOverlay',true);closeOverlay('adminOverlay',true);closeOverlay('loginOverlay',true);
        updateAccountButton();renderContent();
        if(typeof showMatrixToast==='function')showMatrixToast('تم تسجيل الخروج بنجاح');
      }catch(error){
        console.error('تعذر تسجيل الخروج:',error);
        alert('تعذر تسجيل الخروج الآن. تحقق من اتصال الإنترنت وحاول مرة أخرى.');
      }
    }

    function openStudyDuas(){
      const content=`<h3>أدعية 📚🤲</h3>
      <h3>📖 قبل المذاكرة:</h3>
      <p>• «رَبِّ اشْرَحْ لِي صَدْرِي * وَيَسِّرْ لِي أَمْرِي * وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي * يَفْقَهُوا قَوْلِي»</p><p>(آية قرآنية ثابتة: لفتح الذهن وتيسير الفهم وإزالة التوتر).</p>
      <p>• «اللَّهُمَّ لا سَهْلَ إِلاَّ ما جَعَلْتَهُ سَهْلاً، وأنْتَ تَجْعَلُ الحَزْنَ إذَا شِئْتَ سَهْلاً»</p><p>(حديث صحيح: لتسهيل المواد الصعبة وتبسيط المعلومات المعقدة).</p>
      <p>• «اللهم انفعني بما علمتني، وعلمني ما ينفعني، وزدني علماً»</p><p>(حديث صحيح: لطلب البركة في الوقت والمذاكرة وزيادة الفهم).</p>
      <p>• «اللهم إني أسألك فهم النبيين، وحفظ المرسلين، والملائكة المقربين، اللهم اجعل ألسنتنا عامرة بذكرك، وقلوبنا بخشيتك، وأسرارنا بطاعتك، إنك على كل شيء قدير»</p><p>(دعاء حسن متداول: لطلب سرعة الاستيعاب وقوة التركيز).</p>
      <h3>💡 أثناء المذاكرة وعند الصعوبة:</h3>
      <p>• «يا حي يا قيوم برحمتك أستغيث، أصلح لي شأني كله ولا تكلني إلى نفسي طرفة عين»</p><p>(حديث صحيح: لطلب العون من الله عند الشعور بالشتات أو التعب).</p>
      <p>• «اللهم ألهمني رشدي، وقني شر نفسي»</p><p>(حديث صحيح: لطلب التوفيق للصواب والبعد عن الكسل).</p>
      <p>• «اللهم افتح عليّ فتوح العارفين بحكمتك، وانشر عليّ رحمتك، وذكّرني ما نسيت يا ذا الجلال والإكرام»</p><p>(دعاء حسن: لطلب الإلهام وفهم المسائل المغلقة).</p>
      <h3>🧠 لتثبيت الحفظ وعلاج النسيان:</h3>
      <p>• «اللهم إني أستودعك ما قرأت وما حفظت وما تعلمت، فرده عند حاجتي إليه، إنك على كل شيء قدير، حسبنا الله ونعم الوكيل»</p><p>(دعاء حسن ومجرب يُقال بعد الانتهاء من المذاكرة: لتثبيت المعلومات في الذاكرة وحفظها من النسيان).</p>
      <p>• «اللهم يا جامع الناس ليوم لا ريب فيه اجمع عليّ ضالتي»</p><p>(دعاء مأثور عن بعض السلف عند ضياع شيء: يُقال عند نسيان معلومة لاسترجاعها).</p>
      <p>• «رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا»</p><p>(آية قرآنية ثابتة: لطلب العفو والتذكير عند النسيان).</p>
      <h3>📝 يوم الامتحان:</h3>
      <p>• «اللهم إني توكلت عليك، وسلمت أمري إليك، لا ملجأ ولا منجا منك إلا إليك»</p><p>(حديث صحيح يُقال عند الخروج: للتوكل على الله وطلب المعية).</p>
      <p>• «رَبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ وَأَخْرِجْنِي مُخْرَجَ صِدْقٍ وَاجْعَل لِّي مِن لَّدُنكَ سُلْطَانًا نَّصِيرًا»</p><p>(آية قرآنية ثابتة تُقال عند دخول اللجنة: لطلب الثبات والتوفيق في الإجابة).</p>
      <p>• «الحمد لله الذي هدانا لهذا وما كنا لنهتدي لولا أن هدانا الله»</p><p>(آية قرآنية ثابتة تُقال بعد الانتهاء: لشكر الله على التيسير).</p>
      <p>(أكثر من الاستغفار والصلاة على النبي ﷺ عند النسيان، فهي من أعظم مفاتيح الفرج وتذكر المعلومة) 🤍</p>`;
      document.getElementById('infoTitle').textContent='أدعية المذاكرة والامتحانات';document.getElementById('infoContent').innerHTML=content;showMatrixOverlay('infoOverlay');
    }

    function openLogin(){showMatrixOverlay('loginOverlay');document.getElementById('loginEmail').focus();}
    function showMatrixOverlay(id){
      const overlay=document.getElementById(id);if(!overlay)return;
      if(overlay.classList.contains('show'))return;
      if(history.state?.matrixMenu)history.replaceState({matrixView:matrixCurrentView},'',window.location.href);
      history.pushState({matrixOverlay:id,matrixView:matrixCurrentView},'',window.location.href);
      overlay.classList.add('show');
    }
    async function confirmActiveExamExit(){
      if(!activeExam||!examAttemptId||examSubmitted)return true;
      const progressKey=matrixExamProgressKey();
      const message=examExpiresAt
        ?'هل أنت متأكد أنك تريد الخروج من الامتحان؟ سيتم إنهاء المحاولة الحالية، وعند دخولك مرة أخرى ستبدأ من السؤال الأول. سيستمر الاحتفاظ بنتائجك وإنجازاتك السابقة.'
        :'هل أنت متأكد أنك تريد الخروج من الامتحان؟ سيتم إنهاء المحاولة الحالية، وعند دخولك مرة أخرى ستبدأ من السؤال الأول. ستظل نتائجك وإنجازاتك السابقة محفوظة.';
      if(!confirm(message))return false;
      const abandoned=await abandonExamAttempt();
      if(!abandoned)return false;
      if(progressKey){try{localStorage.removeItem(progressKey);}catch(error){console.warn('تعذر مسح تقدم المحاولة المنتهية:',error);}}
      return true;
    }
    async function closeOverlay(id,skipHistory=false){
      const overlay=document.getElementById(id);if(!overlay)return false;
      const wasOpen=overlay.classList.contains('show');
      if(id==='examOverlay'&&wasOpen&&!await confirmActiveExamExit())return false;
      if(id==='studentAuthOverlay'&&wasOpen&&readPendingMatrixExam())clearPendingMatrixExam();
      overlay.classList.remove('show');
      if(id==='examOverlay'&&wasOpen)window.dispatchEvent(new Event('matrix:exam-overlay-closed'));
      if(wasOpen&&!matrixHistoryHandlingPop&&history.state?.matrixOverlay===id){
        if(skipHistory)history.replaceState({matrixView:matrixCurrentView},'',window.location.href);
        else history.back();
      }
      return true;
    }
    async function abandonExamAttempt(){
      if(examAbandonPromise)return examAbandonPromise;
      const attemptId=examAttemptId,examId=activeExam&&activeExam.id;
      if(!attemptId||!examId)return Promise.resolve(true);
      examAbandonPromise=(async()=>{
        try{
          const {data,error}=await db.functions.invoke('matrix-exams',{body:{action:'abandon',exam_id:examId,attempt_id:attemptId}});
          if(error)throw error;
          stopMatrixExamTimer();
          if(window.MATRIXNotify)window.MATRIXNotify(data?.abandoned===false?'تم إغلاق الجلسة السابقة بالفعل؛ يمكنك البدء من جديد.':'انتهت المحاولة الحالية. يمكنك بدء الامتحان من السؤال الأول في أي وقت.','success');
          examAttemptId=null;examAnswers=[];examIndex=0;examSubmitted=false;activeExamResult=null;activeExam=null;examExpiresAt=null;examStartedAt=0;
          return true;
        }catch(error){
          if(window.MATRIXNotify)window.MATRIXNotify('تعذر تأكيد إلغاء الجلسة: '+(error.message||'تحقق من الاتصال')+'. أعد المحاولة بعد استقرار الاتصال.','error');
          return false;
        }
      })().finally(()=>{examAbandonPromise=null;});
      return examAbandonPromise;
    }
    async function loginAdmin(){
      clearMessage('loginMessage');
      if(!db){showMessage('loginMessage','يجب ربط Supabase أولًا حسب ملف التعليمات.','error');return;}
      const email=document.getElementById('loginEmail').value.trim(),password=document.getElementById('loginPassword').value;
      if(!email||!password){showMessage('loginMessage','اكتب البريد الإلكتروني وكلمة المرور.','error');return;}
      const button=document.getElementById('loginButton');
      if(button){button.disabled=true;button.textContent='جارٍ الدخول...';}
      try{
        const {data,error}=await db.auth.signInWithPassword({email,password});
        if(error){showMessage('loginMessage','تعذر تسجيل الدخول: '+error.message,'error');return;}
        currentUser=data.user;
        const ok=await verifyAdmin(true);
        if(ok){closeOverlay('loginOverlay',true);goHome();updateMatrixWelcome();if(window.MATRIXNotify)window.MATRIXNotify('تم تسجيل دخول الإدارة. يمكنك فتح مركز التحكم من القائمة عند الحاجة.','success');}
      }catch(error){
        console.error('تعذر إكمال تسجيل دخول الإدارة:',error);
        try{await db.auth.signOut();}catch(signOutError){console.warn('تعذر إنهاء جلسة الدخول غير المكتملة:',signOutError);}
        currentUser=null;isAdmin=false;currentRole=null;updateAccountButton();
        showMessage('loginMessage','تعذر إكمال تسجيل الدخول بسبب مشكلة اتصال أو تحقق. حاول مرة أخرى.','error');
      }finally{
        if(button){button.disabled=false;button.textContent='دخول';}
      }
    }
    async function verifyAdmin(showError=true){
      if(!db||!currentUser)return false;
      const {data,error}=await db.from('profiles').select('role').eq('id',currentUser.id).maybeSingle();
      if(error||!data||data.role!=='admin'||!isPrimaryAdminUser()){
        isAdmin=false;currentRole=null;await db.auth.signOut();currentUser=null;updateAccountButton();
        if(showError)showMessage('loginMessage','هذا الحساب ليس حساب الإدارة الأساسي المعتمد للمنصة.','error');
        return false;
      }
      isAdmin=true;currentRole='admin';updateAccountButton();renderContent();await renderManage();return true;
    }
    async function logoutAdmin(){if(db)await db.auth.signOut();currentUser=null;isAdmin=false;currentRole=null;stopMatrixPresenceHeartbeat();updateAccountButton();closeOverlay('adminOverlay',true);closeOverlay('loginOverlay',true);renderContent();}
    function showAdminView(view,button){document.querySelectorAll('.admin-tab').forEach(x=>x.classList.remove('active'));document.querySelectorAll('.admin-view').forEach(x=>x.classList.remove('active'));button.classList.add('active');document.getElementById('admin-'+view).classList.add('active');if(view==='manage')renderManage();if(view==='examstats')loadAdminExamStats();if(view==='countdown')renderCountdownAdminList();if(view==='students')loadStudentAccounts();if(view==='assistant')loadAssistantInbox();if(view==='contact'){document.getElementById('settingsPhone').value=siteSettings.phone||'01069550974';renderWhatsappGroupEditor();clearMessage('contactSettingsMessage');}}
    let assistantThreadId=null,assistantOwnerId=null,assistantBusy=false,assistantShownReplyIds=new Set(),assistantSelectedMessages=[];
    function formatAssistantInline(value){
      const escaped=safeText(value).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
      return escaped.replace(/https?:\/\/[^\s<>]+/g,function(candidate){
        let clean=candidate,tail='';
        while(/[),.;،؛!?؟]$/.test(clean)){tail=clean.slice(-1)+tail;clean=clean.slice(0,-1);}
        if(!/^https?:\/\//i.test(clean))return candidate;
        return '<a href="'+clean+'" target="_blank" rel="noopener noreferrer">'+clean+'</a>'+tail;
      });
    }
    function formatAssistantText(value){
      const lines=String(value||'').split(/\r?\n/);let out='',list='';
      const close=()=>{if(list){out+='</'+list+'>';list='';}};
      for(const raw of lines){const line=raw.trim();if(!line){close();continue;}
        const head=line.match(/^#{1,3}\s+(.+)/),bullet=line.match(/^[-•*]\s+(.+)/),numbered=line.match(/^\d+[.)-]\s+(.+)/);
        if(head){close();out+='<p><strong>'+formatAssistantInline(head[1])+'</strong></p>';continue;}
        if(bullet||numbered){const type=bullet?'ul':'ol';if(list!==type){close();out+='<'+type+'>';list=type;}out+='<li>'+formatAssistantInline((bullet||numbered)[1])+'</li>';continue;}
        close();out+='<p>'+formatAssistantInline(line)+'</p>';
      }close();return out;
    }
    function appendAssistantBubble(text,role='assistant',note=''){
      const box=document.getElementById('matrixAssistantMessages');if(!box)return;
      const bubble=document.createElement('div');bubble.className='assistant-bubble '+(role==='student'?'user':'bot');
      const body=document.createElement('div');body.innerHTML=formatAssistantText(text);bubble.appendChild(body);
      if(note){const small=document.createElement('small');small.textContent=note;bubble.appendChild(small);}
      box.appendChild(bubble);box.scrollTo({top:box.scrollHeight,behavior:'smooth'});
    }
    function setMatrixAssistantTyping(active){
      const box=document.getElementById('matrixAssistantMessages');if(!box)return;
      const existing=document.getElementById('matrixAssistantTyping');if(existing)existing.remove();
      if(!active)return;
      const indicator=document.createElement('div');indicator.id='matrixAssistantTyping';indicator.className='matrix-assistant-typing';
      const label=document.createElement('span');label.textContent='مساعد MATRIX بيكتب';
      const dots=document.createElement('span');dots.className='matrix-assistant-typing-dots';dots.setAttribute('aria-hidden','true');
      dots.innerHTML='<i></i><i></i><i></i>';indicator.append(label,dots);box.appendChild(indicator);
      box.scrollTo({top:box.scrollHeight,behavior:'smooth'});
    }
    function openMatrixAssistant(contextText=''){
      closeSiteMenu(true);
      if(currentUser&&currentRole==='admin'&&isAdmin){openMatrixAIEntry();return;}
      if(!currentUser||currentRole!=='student'){openStudentAuth();showMessage('studentAuthMessage','سجّل الدخول بحساب الطالب لاستخدام مساعد MATRIX.','error');return;}
      if(assistantOwnerId!==currentUser.id){assistantThreadId=null;assistantShownReplyIds.clear();assistantOwnerId=currentUser.id;}
      showMatrixOverlay('matrixAssistantOverlay');
      loadStudentAssistantThreads();
      if(assistantThreadId)loadAssistantReplies();
      const input=document.getElementById('matrixAssistantInput');
      if(input){if(contextText)input.value=String(contextText).slice(0,5500);setTimeout(()=>input.focus(),120);}
    }
    function openMatrixAssistantForMaterial(id){
      const item=resources.find(x=>x.id===id);if(!item)return;
      openMatrixAssistant('ساعدني أفهم ملف MATRIX ده. العنوان: '+(item.title||'غير معروف')+'؛ المادة: '+(item.subject||'غير محددة')+'؛ الوصف: '+(item.description||'لا يوجد وصف')+'. اقرأ محتوى الملف المرتبط لو كان متاحًا، واشرح النقاط والأمثلة خطوة بخطوة.');
    }
    function openMatrixAssistantForCollection(id){
      const item=resources.find(x=>x.id===id);if(!item)return;
      openMatrixAssistant('ساعدني أفهم التجميعة دي في MATRIX. العنوان: '+(item.title||'')+'؛ المادة: '+(item.subject||'')+'؛ المحتوى والروابط: '+(item.description||'')+'. لخصها ونظم أهم الأسئلة والموضوعات.');
    }
    function openMatrixAssistantForExam(id){
      const exam=examBanks.find(x=>x.id===id);if(!exam)return;
      openMatrixAssistant('ساعدني أستعد للامتحان ده على MATRIX. اسم الامتحان: '+(exam.title||'')+'؛ المادة: '+(exam.subject||'')+'؛ عدد الأسئلة: '+(exam.question_count||'غير محدد')+'. اشرح الموضوعات المرتبطة به واقترح طريقة مراجعة، ولا تفترض أسئلة لم ترها.');
    }
    function openMatrixAssistantForActiveExamQuestion(){
      const question=activeExam?.questions?.[examIndex];if(!question)return;
      const selected=Number.isInteger(examAnswers[examIndex])?question.options?.[examAnswers[examIndex]]:'لم أختر إجابة بعد';
      const options=Array.isArray(question.options)?question.options.map((value,i)=>(i+1)+'. '+value).join('\n'):'';
      openMatrixAssistant('أحتاج تلميحًا ذكيًا واحدًا لهذا السؤال أثناء الامتحان. لا تكشف الإجابة الصحيحة ولا تذكر رقم الاختيار الصحيح ولا تستبعد الخيارات نيابة عني. لا تحل السؤال بالكامل. أعطني فكرة قصيرة أو سؤالًا إرشاديًا يساعدني أسترجع المعلومة بنفسي، ثم انتظر محاولتي. المادة: '+(activeExam.subject||'')+'؛ السؤال: '+question.question+'؛ الاختيارات:\n'+options+'\nإجابتي الحالية: '+selected+'. إذا لم تكفِ المعلومات، اطلب مني التفكير في القاعدة أو المفهوم المرتبط فقط.');
    }
    async function loadStudentAssistantThreads(silent=false){
      if(!currentUser||currentRole!=='student'||!db)return;
      const list=document.getElementById('matrixAssistantThreadList');if(!list)return;
      if(!silent)list.innerHTML='<div class="hint">جارٍ تحميل محادثاتك...</div>';
      try{
        const {data,error}=await db.from('matrix_support_threads').select('id,title,status,created_at').eq('user_id',currentUser.id).is('deleted_at',null).is('student_hidden_at',null).order('created_at',{ascending:false}).order('id',{ascending:true}).limit(60);
        if(error)throw error;
        list.innerHTML='';
        (data||[]).forEach(thread=>{
          const item=document.createElement('button');item.type='button';item.className='assistant-thread-link'+(thread.id===assistantThreadId?' active':'');
          item.textContent=(thread.title||'محادثة جديدة')+(thread.status==='pending'||thread.status==='in_review'?' • متابعة الإدارة':'');
          item.onclick=()=>openStudentAssistantThread(thread.id);list.appendChild(item);
        });
        if(!data?.length)list.innerHTML='<div class="hint">لسه مفيش محادثات محفوظة. ابدأ محادثة جديدة.</div>';
      }catch(error){list.innerHTML='<div class="error-msg">تعذر تحميل سجل المحادثات.</div>';console.warn(error);}
    }
    async function clearStudentAssistantHistory(){
      if(assistantBusy||!currentUser||currentRole!=='student')return;
      const english=window.matrixLanguage==='en';
      const confirmMessage=english
        ?'Clear all conversations and requests from your student account? They will disappear from your history, but the original records and messages will remain available to MATRIX administration.'
        :'مسح كل المحادثات والطلبات من سجل حسابك؟ ستختفي من عندك، لكن النسخة الأصلية والرسائل ستظل محفوظة لدى إدارة MATRIX.';
      if(!confirm(confirmMessage))return;
      const button=document.querySelector('.assistant-history-buttons button[onclick="clearStudentAssistantHistory()"]');
      if(button){button.disabled=true;button.textContent='Clearing...';}
      try{
        const {data,error}=await db.functions.invoke('matrix-assistant',{body:{action:'clear_history'}});
        if(error)throw error;
        if(data?.error)throw new Error(data.error);
        assistantThreadId=null;assistantOwnerId=currentUser.id;assistantShownReplyIds.clear();
        const box=document.getElementById('matrixAssistantMessages');
        if(box)box.innerHTML='<div class="assistant-bubble bot"><span>'+(english?'Your history is now empty. Start a new conversation anytime 👋':'سجلّك أصبح فارغًا. ابدأ محادثة جديدة وقت ما تحب 👋')+'</span></div>';
        const status=document.getElementById('matrixAssistantStatus');
        if(status)status.textContent=english
          ?'Cleared '+(data?.cleared_count||0)+' records from your account. All original admin records are preserved.'
          :'تم إخفاء '+(data?.cleared_count||0)+' سجل من حسابك، مع الاحتفاظ بكل النسخ الأصلية لدى الإدارة.';
        const list=document.getElementById('matrixAssistantThreadList');
        if(list)list.innerHTML='<div class="hint">'+(english?'Your history is empty. Start a new conversation.':'سجل المحادثات فارغ. ابدأ محادثة جديدة.')+'</div>';
        await loadStudentAssistantThreads(true);
      }catch(error){
        alert((english?'Could not clear history: ':'تعذر مسح السجل: ')+(error.message||(english?'Please try again.':'حاول مرة أخرى.')));
      }finally{
        if(button){button.disabled=false;button.textContent='Clear History';}
      }
    }
    async function openStudentAssistantThread(id){
      if(!currentUser||!id)return;
      assistantThreadId=id;assistantOwnerId=currentUser.id;assistantShownReplyIds.clear();
      const box=document.getElementById('matrixAssistantMessages');if(box)box.innerHTML='';
      await loadAssistantReplies();await loadStudentAssistantThreads();
      const status=document.getElementById('matrixAssistantStatus');if(status)status.textContent='المحادثة محفوظة ويمكنك الرجوع إليها في أي وقت.';
    }
    function newMatrixAssistantConversation(){
      if(assistantBusy)return;
      assistantThreadId=null;assistantOwnerId=currentUser?.id||null;assistantShownReplyIds.clear();
      const box=document.getElementById('matrixAssistantMessages');
      if(box)box.innerHTML='<div class="assistant-bubble bot"><span>أهلًا بيك 👋 دي محادثة جديدة. اكتب سؤالك وأنا معاك.</span></div>';
      const input=document.getElementById('matrixAssistantInput');if(input)input.value='';removeMatrixAssistantAttachment();
      const status=document.getElementById('matrixAssistantStatus');if(status)status.textContent='محادثة جديدة — سيتم حفظها تلقائيًا عند إرسال أول رسالة.';
      loadStudentAssistantThreads();input?.focus();
    }
    function matrixAssistantFileMime(file){
      const extension=String(file?.name||'').split('.').pop().toLowerCase();
      const byExtension={
        pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',
        doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ppt:'application/vnd.ms-powerpoint',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        mp3:'audio/mpeg',mpeg:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',webm:'audio/webm',m4a:'audio/mp4',aac:'audio/aac'
      };
      const detected=String(file?.type||'').toLowerCase();
      return !detected||detected==='application/octet-stream'?byExtension[extension]||detected:detected;
    }
    function updateMatrixAssistantAttachment(){
      const file=document.getElementById('matrixAssistantAttachment')?.files?.[0];
      const note=document.getElementById('matrixAssistantAttachmentStatus');
      if(note)note.textContent=file?'المرفق المحدد: '+file.name+' — سيتم تحليله مع رسالتك ولن يُحفظ محتواه في سجل الدردشة.':'يمكنك إرفاق PDF أو صورة أو تسجيل أو ملف Word/PowerPoint أو نص. الحد الأقصى 8 ميجابايت للمرفق.';
    }
    function removeMatrixAssistantAttachment(){
      const input=document.getElementById('matrixAssistantAttachment');if(input)input.value='';
      const note=document.getElementById('matrixAssistantAttachmentStatus');
      if(note)note.textContent='يمكنك إرفاق PDF أو صورة أو تسجيل أو ملف Word/PowerPoint أو نص. الحد الأقصى 8 ميجابايت للمرفق.';
    }
    function readMatrixAssistantFileDataUrl(file){
      return new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(String(reader.result||''));
        reader.onerror=()=>reject(new Error('تعذرت قراءة الملف من الجهاز.'));
        reader.readAsDataURL(file);
      });
    }
    async function loadMatrixAssistantScript(url){
      const existing=Array.from(document.scripts).find(function(script){return script.src===url;});
      if(existing){if(existing.dataset.loaded==='true')return;await new Promise(function(resolve,reject){existing.addEventListener('load',resolve,{once:true});existing.addEventListener('error',function(){reject(new Error('تعذر تحميل أداة قراءة الملف.'));},{once:true});});return;}
      await new Promise(function(resolve,reject){
        const script=document.createElement('script');script.src=url;script.async=true;
        script.onload=function(){script.dataset.loaded='true';resolve();};
        script.onerror=function(){reject(new Error('تعذر تحميل أداة قراءة الملف. تحقق من الاتصال ثم حاول مرة أخرى.'));};
        document.head.appendChild(script);
      });
    }
    async function extractMatrixAssistantOfficeText(file,extension){
      if(extension==='docx'){
        if(!window.mammoth)await loadMatrixAssistantScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js');
        if(!window.mammoth)throw new Error('قارئ Word غير متاح حاليًا. أرسل الملف PDF بدلًا منه.');
        const extracted=await window.mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});
        return String(extracted.value||'').trim();
      }
      if(extension==='pptx'){
        if(!window.JSZip)await loadMatrixAssistantScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');
        if(!window.JSZip)throw new Error('قارئ PowerPoint غير متاح حاليًا. أرسل الملف PDF بدلًا منه.');
        const zip=await window.JSZip.loadAsync(file);
        const slides=Object.keys(zip.files).filter(function(name){return /^ppt\/slides\/slide\d+\.xml$/.test(name);})
          .sort(function(a,b){return Number(a.match(/slide(\d+)/)[1])-Number(b.match(/slide(\d+)/)[1]);});
        const parts=[];
        for(let index=0;index<slides.length;index++){
          const xml=await zip.file(slides[index]).async('text');
          const documentXml=new DOMParser().parseFromString(xml,'application/xml');
          const slideText=Array.from(documentXml.getElementsByTagName('*')).filter(function(node){return node.localName==='t';}).map(function(node){return node.textContent||'';}).join(' ').trim();
          if(slideText)parts.push('الشريحة '+(index+1)+': '+slideText);
        }
        return parts.join('\n\n');
      }
      return '';
    }
    function extractMatrixAssistantHtmlText(source){
      const doc=new DOMParser().parseFromString(String(source||""),"text/html");
      const title=doc.title||"";
      doc.querySelectorAll("script,style,noscript,iframe,object,embed,svg,canvas,nav,footer,header,form,template,pre,code,textarea,button,select,input,option").forEach(node=>node.remove());
      doc.querySelectorAll("[hidden],[aria-hidden='true'],[style*='display:none'],[style*='display: none']").forEach(node=>node.remove());
      let visible=(doc.body?.innerText||doc.body?.textContent||"").replace(/\u00a0/g," ").replace(/[ \t]+\n/g,"\n").replace(/\n{3,}/g,"\n\n").trim();
      const structured=[];
      const scripts=String(source||"").match(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)||[];
      scripts.forEach(block=>{
        const body=block.replace(/^<script\b[^>]*>/i,"").replace(/<\/script\s*>$/i,"");
        const pattern=/(?:questionText|question|prompt|statement|explanation|correctAnswer|description)\s*[:=]\s*(["'])([\s\S]{1,900}?)\1/gi;
        let match;
        while((match=pattern.exec(body))!==null){
          const value=match[2].replace(/\\n/g,"\n").replace(/\\r/g,"\r").replace(/\\"/g,'"').replace(/\\'/g,"'");
          if(/[A-Za-z\u0600-\u06ff]{3}/.test(value))structured.push("نص سؤال أو شرح: "+value);
        }
        const arrays=/(?:options|choices|answers)\s*[:=]\s*(\[[\s\S]{2,1400}?\])/gi;let arr;
        while((arr=arrays.exec(body))!==null){try{const parsed=JSON.parse(arr[1].replace(/'/g,'"'));if(Array.isArray(parsed))structured.push("الاختيارات: "+parsed.map(String).join(" | "));}catch(_){}}
      });
      const lines=visible.split(/\n/).map(x=>x.trim()).filter(Boolean);
      const codeLines=lines.filter(line=>/(?:\bfunction\s*\(|\b(?:const|let|var)\s+[A-Za-z_$]+\s*=|=>|<\/?[A-Za-z][^>]*>|[{};]{2,}|document\.|window\.)/.test(line)).length;
      if(lines.length&&codeLines/lines.length>0.28)visible="";
      if(visible.length<50&&structured.length)visible=structured.join("\n");
      else if(structured.length)visible+="\n\nأسئلة ونصوص منظمة مستخرجة من الصفحة:\n"+structured.slice(0,60).join("\n");
      const result=[title,visible].filter(Boolean).join("\n\n").trim();
      if(result.length<40)throw new Error("ملف HTML يحتوي على أكواد أو عناصر تفاعلية فقط، ولم نستخرج منه نص أسئلة ظاهر. افتح الصفحة واحفظ محتوى الأسئلة PDF أو أرسل نص الأسئلة مباشرة.");
      return result;
    }
    async function sendMatrixAssistantMessage(){
      if(assistantBusy)return;
      if(!currentUser||currentRole!=='student'){alert('سجّل الدخول بحساب الطالب أولًا.');return;}
      const input=document.getElementById('matrixAssistantInput'),button=document.getElementById('matrixAssistantSend'),status=document.getElementById('matrixAssistantStatus');
      const attachmentInput=document.getElementById('matrixAssistantAttachment');
      const selectedFile=attachmentInput?.files?.[0]||null;
      const typedMessage=(input?.value||'').trim();
      if(!typedMessage&&!selectedFile)return;
      assistantBusy=true;if(button){button.disabled=true;button.textContent='جارٍ تجهيز الرسالة...';}
      setMatrixAssistantTyping(true);
      if(status)status.textContent='المساعد بيقرأ رسالتك والمرفق وبيجهّز الرد...';
      try{
        let attachment=null,documentText='';
        if(selectedFile){
          if(selectedFile.size>8*1024*1024)throw new Error('حجم المرفق أكبر من 8 ميجابايت. استخدم استوديو الامتحانات للملفات الأكبر.');
          const extension=String(selectedFile.name||'').split('.').pop().toLowerCase();
          const textExtensions=['txt','md','html','htm','csv','json'];
          if(extension==='doc'||extension==='ppt')throw new Error('صيغة Office القديمة غير مدعومة مباشرة. احفظ الملف بصيغة DOCX أو PPTX أو PDF ثم أرسله.');
          if(textExtensions.includes(extension)||String(selectedFile.type||'').startsWith('text/')){
            if(selectedFile.size>60000)throw new Error('الملف النصي أكبر من الحد المسموح للمحادثة. قسّمه إلى أجزاء أصغر.');
            documentText=await selectedFile.text();
            if(extension==='html'||extension==='htm'){
              documentText=extractMatrixAssistantHtmlText(documentText);
            }
            if(documentText.length>60000)throw new Error('محتوى الملف النصي أطول من الحد المسموح. قسّمه إلى أجزاء أصغر.');
            attachment={name:selectedFile.name,mime_type:'text/plain'};
          }else if(extension==='docx'||extension==='pptx'){
            documentText=await extractMatrixAssistantOfficeText(selectedFile,extension);
            if(!documentText)throw new Error('لم أتمكن من استخراج نص من الملف. تأكد أنه غير فارغ أو أرسله PDF.');
            if(documentText.length>60000)throw new Error('محتوى الملف أكبر من حد المحادثة. قسّمه أو استخدم استوديو الامتحانات للملفات الكبيرة.');
            attachment={name:selectedFile.name,mime_type:'text/plain'};
          }else{
            const mimeType=matrixAssistantFileMime(selectedFile);
            const allowed=['application/pdf','image/jpeg','image/png','image/webp','audio/mpeg','audio/mp3','audio/wav','audio/ogg','audio/webm','audio/aac','audio/mp4','audio/x-m4a'];
            if(!allowed.includes(mimeType))throw new Error('نوع الملف غير مدعوم. جرّب PDF أو صورة أو تسجيلًا صوتيًا أو DOCX/PPTX أو ملفًا نصيًا.');
            const dataUrl=await readMatrixAssistantFileDataUrl(selectedFile);
            attachment={name:selectedFile.name,mime_type:mimeType,data_url:dataUrl};
          }
        }
        const message=typedMessage||(selectedFile?'ممكن تشرحلي المرفق ده، وتستخرج أهم النقاط وتدي أمثلة واضحة؟':'');
        if(message.length>6000)throw new Error('الرسالة أطول من الحد المسموح. اختصرها قليلًا أو أرسل الجزء التالي في رسالة منفصلة.');
        input.value='';if(button)button.textContent='جارٍ الإرسال...';
        const {data,error}=await db.functions.invoke('matrix-assistant',{body:{message,thread_id:assistantThreadId,attachment,document_text:documentText}});
        if(error)throw error;if(data?.error)throw new Error(data.error);
        if(data?.thread_id)assistantThreadId=data.thread_id;
        removeMatrixAssistantAttachment();
        await Promise.all([loadAssistantReplies(),loadStudentAssistantThreads()]);
        if(status)status.textContent=data?.ticket_created?'تم حفظ المحادثة وإرسالها للإدارة للمراجعة.':'تم حفظ الرسالة والرد في سجل محادثاتك.';
      }catch(error){
        appendAssistantBubble(error.message||'تعذر إرسال الرسالة. حاول مرة أخرى.');
        if(status)status.textContent='تعذر الإرسال حاليًا.';
        input.value=typedMessage;
      }finally{
        setMatrixAssistantTyping(false);assistantBusy=false;
        if(button){button.disabled=false;button.textContent='إرسال';}
        input?.focus();
      }
    }
    let assistantInboxCache=[],assistantSelectedThread=null;
    let assistantTrashMode=false,assistantHistoryMode=false;
    async function loadAssistantInbox(){
      if(!ensureAdmin())return;const box=document.getElementById('assistantInboxList'),summary=document.getElementById('assistantInboxSummary'),button=document.getElementById('refreshAssistantInbox');if(!box||!summary)return;
      box.innerHTML='<div class="empty">جارٍ التحميل...</div>';if(button){button.disabled=true;button.textContent='جارٍ التحديث...';}
      try{
        let query=db.from('matrix_support_threads').select('id,user_id,title,status,created_at,updated_at,deleted_at,student_hidden_at').order('updated_at',{ascending:false}).order('id',{ascending:true}).limit(200);
        if(assistantTrashMode)query=query.not('deleted_at','is',null);
        else if(assistantHistoryMode)query=query.is('deleted_at',null).eq('status','conversation');
        else query=query.is('deleted_at',null).neq('status','conversation');
        const {data,error}=await query;if(error)throw error;assistantInboxCache=data||[];const bulkButton=document.getElementById('assistantBulkDeleteButton');if(bulkButton){bulkButton.style.display=(isPrimaryAdminUser()&&(assistantTrashMode||assistantHistoryMode))?'inline-flex':'none';bulkButton.textContent=assistantTrashMode?'حذف كل سلة المهملات نهائيًا':'حذف كل الأرشيف نهائيًا';}
        const {data:restrictions,error:re}=await db.from('matrix_chat_restrictions').select('user_id,banned_until,reason').not('banned_until','is',null).order('banned_until',{ascending:false}).order('user_id',{ascending:true}).limit(100);if(re)throw re;
        const restrictionBox=document.getElementById('assistantRestrictionList');
        if(restrictionBox)restrictionBox.innerHTML='<strong>المحادثات الموقوفة</strong>'+(restrictions||[]).filter(x=>new Date(x.banned_until).getTime()>Date.now()).map(x=>'<article class="assistant-inbox-item"><strong>'+safeText(x.user_id.slice(0,8))+'…</strong><small>حتى '+new Date(x.banned_until).toLocaleString('ar-EG')+' • '+safeText(x.reason||'')+'</small><button class="btn btn-ghost btn-small" onclick="clearAssistantMute(this.dataset.userId)" data-user-id="'+safeText(x.user_id)+'">فك الإيقاف</button></article>').join('')||'<div class="empty">لا توجد محادثات موقوفة حاليًا.</div>';
        renderAssistantInboxList();const pending=assistantInboxCache.filter(x=>x.status==='pending'||x.status==='in_review').length;
        const adminEnglish=window.matrixLanguage==='en';
        summary.textContent=(assistantTrashMode?(adminEnglish?'Trash: ':'سلة المهملات: '):assistantHistoryMode?(adminEnglish?'Saved conversation history: ':'سجل المحادثات المحفوظة: '):(adminEnglish?'Inbox conversations: ':'المحادثات في الوارد: '))+assistantInboxCache.length+(assistantHistoryMode?(adminEnglish?' — retained by administration even after student clear.':' — محفوظة لدى الإدارة حتى لو مسح الطالب سجله.'):(adminEnglish?' — needs review: ':' — تحتاج مراجعة: ')+pending);
        document.getElementById('assistantInboxMode')?.classList.toggle('active',!assistantTrashMode&&!assistantHistoryMode);document.getElementById('assistantTrashMode')?.classList.toggle('active',assistantTrashMode);document.getElementById('assistantHistoryMode')?.classList.toggle('active',assistantHistoryMode);
        if(assistantSelectedThread&&!assistantInboxCache.some(x=>x.id===assistantSelectedThread))assistantSelectedThread=null;
      }catch(error){box.innerHTML='<div class="error-msg">تعذر تحميل المحادثات: '+safeText(error.message||'خطأ غير معروف')+'</div>';summary.textContent='تعذر تحميل البيانات.';}
      finally{if(button){button.disabled=false;button.textContent='↻ تحديث';}}
    }
    function renderAssistantInboxList(){
      const box=document.getElementById('assistantInboxList');if(!box)return;const term=(document.getElementById('assistantInboxSearch')?.value||'').trim().toLowerCase();
      const filtered=assistantInboxCache.filter(x=>!term||(x.title||'').toLowerCase().includes(term)||x.user_id.toLowerCase().includes(term));
      box.innerHTML=filtered.length?filtered.map(item=>'<button type="button" class="assistant-inbox-item '+(assistantSelectedThread===item.id?'active':'')+'" onclick="openAssistantThread(\''+item.id+'\')"><strong>'+safeText(item.title||'محادثة بدون عنوان')+'</strong><small>طالب: '+safeText(item.user_id.slice(0,8))+'… • '+new Date(item.updated_at||item.created_at).toLocaleString('ar-EG')+(item.student_hidden_at?(window.matrixLanguage==='en'?' • Student cleared history':' • الطالب مسح سجله'):'')+'</small><span class="assistant-status">'+safeText(assistantStatusLabel(item.status))+'</span></button>').join(''):'<div class="empty">'+(assistantTrashMode?'سلة المهملات فارغة.':'لا توجد محادثات تطابق البحث.')+'</div>';
    }
    async function toggleAssistantTrash(showTrash){if(!ensureAdmin())return;assistantTrashMode=!!showTrash;assistantHistoryMode=false;assistantSelectedThread=null;const d=document.getElementById('assistantThreadDetail');if(d)d.innerHTML='<div class="empty">اختار محادثة لعرض تفاصيلها.</div>';await loadAssistantInbox();}
    async function toggleAssistantHistory(){if(!ensureAdmin())return;assistantHistoryMode=true;assistantTrashMode=false;assistantSelectedThread=null;const d=document.getElementById('assistantThreadDetail');if(d)d.innerHTML='<div class="empty">اختار محادثة محفوظة لعرضها.</div>';await loadAssistantInbox();}
    async function clearAssistantHistory(){
      if(!ensureAdmin()||assistantTrashMode||assistantHistoryMode)return;if(!assistantInboxCache.length){alert('لا توجد محادثات في الوارد لنقلها.');return;}
      if(!confirm('هننقل كل محادثات الوارد إلى سلة المهملات. تقدر تستعيدها أو تحذفها نهائيًا لاحقًا. نكمل؟'))return;
      try{const {error}=await db.from('matrix_support_threads').update({deleted_at:new Date().toISOString()}).is('deleted_at',null).neq('status','conversation');if(error)throw error;assistantSelectedThread=null;document.getElementById('assistantThreadDetail').innerHTML='<div class="empty">تم نقل سجل الوارد إلى سلة المهملات.</div>';await loadAssistantInbox();alert('تم نقل المحادثات إلى سلة المهملات.');}catch(error){alert('تعذر مسح السجل: '+(error.message||'حاول مرة أخرى.'));}
    }
    async function softDeleteAssistantThread(id){if(!ensureAdmin()||!id||!confirm('نقل المحادثة إلى سلة المهملات؟'))return;try{const {error}=await db.from('matrix_support_threads').update({deleted_at:new Date().toISOString()}).eq('id',id);if(error)throw error;assistantSelectedThread=null;await loadAssistantInbox();document.getElementById('assistantThreadDetail').innerHTML='<div class="empty">تم نقل المحادثة إلى سلة المهملات.</div>';}catch(error){alert('تعذر نقل المحادثة: '+(error.message||'حاول مرة أخرى.'));}}
    async function restoreAssistantThread(id){if(!ensureAdmin()||!id)return;try{const {error}=await db.from('matrix_support_threads').update({deleted_at:null}).eq('id',id);if(error)throw error;assistantSelectedThread=null;await loadAssistantInbox();document.getElementById('assistantThreadDetail').innerHTML='<div class="success-msg">تمت استعادة المحادثة إلى الوارد.</div>';}catch(error){alert('تعذرت الاستعادة: '+(error.message||'حاول مرة أخرى.'));}}
    async function permanentlyDeleteAssistantBatch(){
      if(!ensureAdmin()||!isPrimaryAdminUser()||(!assistantTrashMode&&!assistantHistoryMode))return;
      const inTrash=assistantTrashMode,label=inTrash?'كل محادثات سلة المهملات ورسائلها':'كل محادثات الأرشيف ورسائلها';
      if(!confirm('هل أنت متأكد من حذف '+label+' نهائيًا؟ لا يمكن التراجع عن هذه الخطوة.'))return;
      try{
        const {data:deletedCount,error}=await db.rpc('matrix_admin_delete_support_threads',{p_thread_id:null,p_scope:inTrash?'trash':'history'});
        if(error)throw error;
        assistantSelectedThread=null;assistantSelectedMessages=[];const detail=document.getElementById('assistantThreadDetail');if(detail)detail.innerHTML='<div class="success-msg">تم الحذف الجماعي بنجاح.</div>';
        await loadAssistantInbox();alert('تم حذف '+(deletedCount||0)+' محادثة ورسائلها نهائيًا.');
      }catch(error){alert('تعذر الحذف الجماعي: '+(error.message||'حاول مرة أخرى.'));}
    }
    async function permanentlyDeleteAssistantThread(id){if(!ensureAdmin()||!isPrimaryAdminUser()||!id||!confirm('هل أنت متأكد من حذف المحادثة نهائيًا مع جميع رسائلها؟'))return;try{const {data:deletedCount,error}=await db.rpc('matrix_admin_delete_support_threads',{p_thread_id:id,p_scope:null});if(error)throw error;if(!deletedCount)throw new Error('المحادثة غير موجودة أو تم حذفها بالفعل.');assistantSelectedThread=null;await loadAssistantInbox();document.getElementById('assistantThreadDetail').innerHTML='<div class="success-msg">تم حذف المحادثة نهائيًا.</div>';}catch(error){alert('تعذر الحذف النهائي: '+(error.message||'حاول مرة أخرى.'));}}
    function assistantStatusLabel(status){return ({conversation:'محادثة محفوظة',pending:'بانتظار المراجعة',in_review:'قيد المراجعة',approved:'تمت الموافقة',rejected:'مرفوض',closed:'مغلق'})[status]||status;}
    async function openAssistantThread(id){
      if(!ensureAdmin())return;assistantSelectedThread=id;const thread=assistantInboxCache.find(x=>x.id===id),detail=document.getElementById('assistantThreadDetail');if(!thread||!detail)return;detail.innerHTML='<div class="empty">جارٍ تحميل المحادثة...</div>';
      try{
        const {data,error}=await db.from('matrix_support_messages').select('id,sender_id,sender_role,body,created_at').eq('thread_id',id).order('created_at',{ascending:true}).order('id',{ascending:true});if(error)throw error;assistantSelectedMessages=data||[];
        const {data:restriction,error:re}=await db.from('matrix_chat_restrictions').select('banned_until,reason').eq('user_id',thread.user_id).maybeSingle();if(re)throw re;
        const active=restriction?.banned_until&&new Date(restriction.banned_until).getTime()>Date.now();
        const trash=assistantTrashMode?'<button class="btn btn-ghost btn-small" onclick="restoreAssistantThread(\''+id+'\')">↶ استعادة</button>'+(isPrimaryAdminUser()?'<button class="btn btn-ghost btn-small" onclick="permanentlyDeleteAssistantThread(\''+id+'\')">حذف نهائي</button>':''):'<button class="btn btn-ghost btn-small" onclick="softDeleteAssistantThread(\''+id+'\')">🗑️ نقل لسلة المهملات</button>';
        const workflow=(assistantTrashMode||assistantHistoryMode)?'':'<button class="btn btn-ghost btn-small" onclick="updateAssistantThreadStatus(\''+id+'\',\'in_review\')">قيد المراجعة</button><button class="btn btn-ghost btn-small" onclick="updateAssistantThreadStatus(\''+id+'\',\'approved\')">موافقة</button><button class="btn btn-ghost btn-small" onclick="updateAssistantThreadStatus(\''+id+'\',\'rejected\')">رفض</button><button class="btn btn-ghost btn-small" onclick="updateAssistantThreadStatus(\''+id+'\',\'closed\')">إغلاق</button>';
        const moderation=assistantTrashMode?'':assistantHistoryMode?'<div class="assistant-detail-meta">هذه محادثة محفوظة لدى الإدارة. مسح الطالب لسجله لا يحذف هذه النسخة.</div><div class="assistant-admin-actions"><button class="btn btn-ghost btn-small" onclick="copyAssistantThread()">نسخ المحادثة</button></div>':'<div class="assistant-admin-actions"><button class="btn btn-ghost btn-small" onclick="setAssistantMute(\''+thread.user_id+'\',1)">إيقاف ساعة</button><button class="btn btn-ghost btn-small" onclick="clearAssistantMute(\''+thread.user_id+'\')">فك الإيقاف</button><button class="btn btn-ghost btn-small" onclick="copyAssistantThread()">نسخ المحادثة</button></div>';
        detail.innerHTML='<div class="manage-hub-head"><div><strong>'+safeText(thread.title||'محادثة الطالب')+'</strong><small>'+safeText(thread.user_id)+'</small></div><span class="assistant-status">'+safeText(assistantStatusLabel(thread.status))+'</span></div><div class="assistant-admin-actions">'+workflow+trash+'</div><div class="assistant-detail-meta">'+(active?'المحادثة موقوفة حتى '+new Date(restriction.banned_until).toLocaleString('ar-EG')+' — '+safeText(restriction.reason||''):'المحادثة غير موقوفة')+'</div>'+moderation+'<div class="assistant-detail-messages">'+(data||[]).map(msg=>'<article class="assistant-detail-message"><strong>'+(msg.sender_role==='admin'?'الإدارة':msg.sender_role==='assistant'?'مساعد MATRIX':'الطالب')+'</strong><div>'+formatAssistantText(msg.body)+'</div><small>'+new Date(msg.created_at).toLocaleString('ar-EG')+'</small></article>').join('')+'</div>'+((assistantTrashMode||assistantHistoryMode)?'':'<label class="field-label" for="assistantAdminReply">رد الإدارة للطالب</label><textarea class="field" id="assistantAdminReply" rows="3" maxlength="1800" placeholder="اكتب ردًا مختصرًا وواضحًا..."></textarea><button class="btn btn-red btn-small" onclick="sendAssistantAdminReply(\''+id+'\')">إرسال الرد</button>');
        renderAssistantInboxList();
      }catch(error){detail.innerHTML='<div class="error-msg">تعذر فتح المحادثة: '+safeText(error.message||'خطأ غير معروف')+'</div>';}
    }
    async function loadAssistantReplies(){
      if(!db||!assistantThreadId||!currentUser||currentRole!=='student')return;
      try{
        const {data,error}=await db.from('matrix_support_messages').select('id,sender_role,body,created_at').eq('thread_id',assistantThreadId).order('created_at',{ascending:true}).order('id',{ascending:true});
        if(error)throw error;
        (data||[]).forEach(message=>{if(assistantShownReplyIds.has(message.id))return;assistantShownReplyIds.add(message.id);appendAssistantBubble(message.body,message.sender_role,message.sender_role==='admin'?'رد الإدارة':'');});
      }catch(error){console.warn('تعذر تحميل سجل المحادثة:',error);}
    }
    async function sendAssistantAdminReply(threadId){
      if(!ensureAdmin())return;
      const input=document.getElementById('assistantAdminReply'),body=(input?.value||'').trim();if(!body)return;
      try{
        const {error}=await db.from('matrix_support_messages').insert({thread_id:threadId,sender_id:currentUser.id,sender_role:'admin',body});
        if(error)throw error;
        input.value='';await openAssistantThread(threadId);alert('تم إرسال الرد. سيظهر للطالب عند فتح المحادثة أو إرسال رسالة جديدة.');
      }catch(error){alert('تعذر إرسال الرد: '+(error.message||'حاول مرة أخرى.'));}
    }
    async function copyAssistantThread(){
      const content=assistantSelectedMessages.map(message=>(message.sender_role==='admin'?'الإدارة':message.sender_role==='assistant'?'مساعد MATRIX':'الطالب')+': '+message.body).join('\\n\\n');
      try{await navigator.clipboard.writeText(content||'لا توجد رسائل لنسخها.');alert('تم نسخ المحادثة.');}
      catch{prompt('انسخ المحادثة:',content);}
    }
    async function updateAssistantThreadStatus(id,status){
      if(!ensureAdmin())return;
      try{const {error}=await db.from('matrix_support_threads').update({status}).eq('id',id);if(error)throw error;await loadAssistantInbox();await openAssistantThread(id);}
      catch(error){alert('تعذر تحديث حالة الطلب: '+(error.message||'حاول مرة أخرى.'));}
    }
    async function setAssistantMute(userId,hours){
      if(!ensureAdmin())return;
      const reason='إيقاف مؤقت للمحادثة بواسطة الإدارة';
      try{const {error}=await db.from('matrix_chat_restrictions').upsert({user_id:userId,banned_until:new Date(Date.now()+hours*3600000).toISOString(),reason,updated_by:currentUser.id,updated_at:new Date().toISOString()},{onConflict:'user_id'});if(error)throw error;alert('تم إيقاف المحادثة لمدة '+hours+' ساعة.');await loadAssistantInbox();if(assistantSelectedThread)await openAssistantThread(assistantSelectedThread);}
      catch(error){alert('تعذر إيقاف المحادثة: '+(error.message||'حاول مرة أخرى.'));}
    }
    async function clearAssistantMute(userId){
      if(!ensureAdmin())return;
      try{const {error}=await db.from('matrix_chat_restrictions').upsert({user_id:userId,banned_until:null,reason:'تم فك الإيقاف بواسطة الإدارة',updated_by:currentUser.id,updated_at:new Date().toISOString()},{onConflict:'user_id'});if(error)throw error;alert('تم فك إيقاف المحادثة.');await loadAssistantInbox();if(assistantSelectedThread)await openAssistantThread(assistantSelectedThread);}
      catch(error){alert('تعذر فك الإيقاف: '+(error.message||'حاول مرة أخرى.'));}
    }
    async function loadStudentAccounts(){
      if(!ensureAdmin())return;
      const box=document.getElementById('studentsList'),summary=document.getElementById('studentsSummary'),button=document.getElementById('refreshStudentsButton');
      if(!box||!summary)return;
      box.innerHTML='<div class="empty">جارٍ تحميل حسابات الطلاب...</div>';summary.textContent='';
      if(button){button.disabled=true;button.textContent='جارٍ التحديث...';}
      try{
        const {data,error}=await db.functions.invoke('matrix-admin-students');
        if(error)throw error;
        if(!data||!Array.isArray(data.students))throw new Error('استجابة غير متوقعة من خدمة حسابات الطلاب.');
        studentAccountsCache=data.students;
        renderStudentAccounts();
      }catch(error){
        console.error('تعذر تحميل حسابات الطلاب:',error);
        studentAccountsCache=[];
        const msg=String(error?.message||'');
        box.innerHTML='<div class="error-msg">تعذر تحميل حسابات الطلاب من الخدمة الآمنة. تحقق من اتصال الإنترنت وصلاحية حساب الإدارة، ثم حاول تحديث القائمة. لم يتم تغيير أي حساب.</div>';
        summary.textContent='لم يكتمل تحميل البيانات.';
      }finally{if(button){button.disabled=false;button.textContent='تحديث القائمة';}}
    }
    function setStudentStatusFilter(filter){
      studentStatusFilter=['all','confirmed','unconfirmed'].includes(filter)?filter:'all';
      ['all','confirmed','unconfirmed'].forEach(key=>{
        const button=document.getElementById('studentFilter'+key.charAt(0).toUpperCase()+key.slice(1));
        if(button)button.classList.toggle('active',studentStatusFilter===key);
      });
      renderStudentAccounts();
    }
    function renderStudentAccounts(){
      const box=document.getElementById('studentsList'),summary=document.getElementById('studentsSummary');
      if(!box||!summary)return;
      const search=(document.getElementById('studentSearch')?.value||'').trim().toLowerCase();
      const confirmedCount=studentAccountsCache.filter(student=>!!student.email_confirmed_at).length;
      const unconfirmedCount=studentAccountsCache.length-confirmedCount;
      const searched=studentAccountsCache.filter(student=>String(student.email||'').toLowerCase().includes(search)||String(student.id||'').toLowerCase().includes(search));
      const filtered=searched.filter(student=>studentStatusFilter==='all'||(studentStatusFilter==='confirmed'?!!student.email_confirmed_at:!student.email_confirmed_at));
      summary.textContent='إجمالي الطلاب: '+studentAccountsCache.length+' — بريد مؤكد: '+confirmedCount+' — غير مؤكد: '+unconfirmedCount+' — النتائج: '+filtered.length;
      if(!studentAccountsCache.length){box.innerHTML='<div class="empty">لا توجد حسابات طلاب ظاهرة حاليًا.</div>';return;}
      if(!filtered.length){box.innerHTML='<div class="empty">لا توجد حسابات تطابق البحث أو التصفية المحددة.</div>';return;}
      box.innerHTML='<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;min-width:620px"><thead><tr><th style="text-align:right;padding:10px;border-bottom:1px solid #444">البريد الإلكتروني</th><th style="padding:10px;border-bottom:1px solid #444">حالة البريد</th><th style="padding:10px;border-bottom:1px solid #444">تاريخ التسجيل</th><th style="padding:10px;border-bottom:1px solid #444">معرّف الحساب</th></tr></thead><tbody>'+filtered.map(student=>'<tr><td dir="ltr" style="text-align:left;padding:10px;border-bottom:1px solid #333">'+safeText(student.email||'غير متاح')+'</td><td style="text-align:center;padding:10px;border-bottom:1px solid #333">'+(student.email_confirmed_at?'<span style="color:#86e5a7">مؤكد</span>':'<span style="color:#ffb4b8">غير مؤكد</span>')+'</td><td style="text-align:center;padding:10px;border-bottom:1px solid #333">'+safeText(student.created_at?new Date(student.created_at).toLocaleString('ar-EG'):'غير متاح')+'</td><td dir="ltr" style="text-align:left;padding:10px;border-bottom:1px solid #333;font-size:.72rem;word-break:break-all">'+safeText(student.id)+'</td></tr>').join('')+'</tbody></table></div>';
    }
    function ensureAdmin(){if(!db||!currentUser||!isAdmin||currentRole!=='admin'){alert('سجّل الدخول بحساب أدمن MATRIX أولًا.');return false;}return true;}
    function safeFileName(name){return name.normalize('NFKD').replace(/[^\w.\-]+/g,'_').replace(/^_+|_+$/g,'').slice(-100)||'document';}
    async function uploadResource(){
      if(!ensureAdmin())return;clearMessage('uploadMessage');
      const category=document.getElementById('fileCategory').value,subject=document.getElementById('fileSubject').value.trim(),title=document.getElementById('fileTitle').value.trim(),file=document.getElementById('fileUpload').files[0],description=document.getElementById('fileDescription').value.trim();
      if(!subject||!title||!file){showMessage('uploadMessage','أدخل المادة والعنوان واختر ملفًا.','error');return;}
      if(file.size>50*1024*1024){showMessage('uploadMessage','حجم الملف أكبر من 50 ميجابايت. اختر ملفًا أصغر.','error');return;}
      const btn=document.getElementById('uploadButton'),progress=document.getElementById('fileUploadProgress');btn.disabled=true;btn.textContent='جارٍ الرفع...';progress.classList.add('show');progress.querySelector('span').style.width='20%';
      try{
        const path=`${currentUser.id}/${Date.now()}_${safeFileName(file.name)}`;
        const uploaded=await db.storage.from('matrix-files').upload(path,file,{cacheControl:'3600',upsert:false,contentType:file.type||'application/octet-stream'});
        if(uploaded.error)throw uploaded.error;progress.querySelector('span').style.width='65%';
        const {data:publicData}=db.storage.from('matrix-files').getPublicUrl(path);
        const inserted=await db.from('materials').insert({title,subject,category,description,file_name:file.name,storage_path:path,file_url:publicData.publicUrl,created_by:currentUser.id});
        if(inserted.error){await db.storage.from('matrix-files').remove([path]);throw inserted.error;}
        document.getElementById('fileTitle').value='';document.getElementById('fileUpload').value='';document.getElementById('fileDescription').value='';
        progress.querySelector('span').style.width='100%';showMessage('uploadMessage','تم رفع الملف ونشره. أصبح ظاهرًا للطلاب.');showMatrixToast();await loadPublicContent();await renderManage();
      }catch(error){console.error(error);showMessage('uploadMessage','فشل رفع الملف: '+error.message,'error');}
      finally{btn.disabled=false;btn.textContent='رفع ونشر الملف';setTimeout(()=>{progress.classList.remove('show');progress.querySelector('span').style.width='0'},450);}
    }
    async function addExternalResource(){
      if(!ensureAdmin())return;clearMessage('uploadMessage');
      const category=document.getElementById('fileCategory').value,subject=document.getElementById('fileSubject').value.trim(),title=document.getElementById('fileTitle').value.trim(),url=document.getElementById('externalUrl').value.trim(),description=document.getElementById('fileDescription').value.trim();
      if(!subject||!title||!url){showMessage('uploadMessage','أدخل المادة والعنوان والرابط.','error');return;}
      try{const parsed=new URL(url);if(!['https:','http:'].includes(parsed.protocol))throw new Error('الرابط يجب أن يبدأ بـ https أو http');
        const {error}=await db.from('materials').insert({title,subject,category,description,external_url:parsed.href,created_by:currentUser.id});if(error)throw error;
        document.getElementById('externalUrl').value='';document.getElementById('fileTitle').value='';showMessage('uploadMessage','تمت إضافة الرابط بنجاح.');showMatrixToast();await loadPublicContent();await renderManage();
      }catch(error){showMessage('uploadMessage','تعذر إضافة الرابط: '+error.message,'error');}
    }
    async function saveCollection(){
      if(!ensureAdmin())return;clearMessage('collectionMessage');
      const subject=document.getElementById('collectionSubject').value.trim(),title=document.getElementById('collectionTitle').value.trim(),message=document.getElementById('collectionText').value.trim();
      if(!subject||!title||!message){showMessage('collectionMessage','اكتب اسم المادة وعنوان التجميعة والصق الرسالة.','error');return;}
      const wasEditing=Boolean(editingCollectionId);const button=document.getElementById('saveCollectionButton');button.disabled=true;button.textContent='جارٍ الحفظ...';
      try{
        const record={title,subject,category:'library',description:message,file_name:'matrix_collection_v1',created_by:currentUser.id};
        let result;
        if(editingCollectionId)result=await db.from('materials').update(record).eq('id',editingCollectionId);
        else result=await db.from('materials').insert(record);
        if(result.error)throw result.error;
        cancelCollectionEdit();showMessage('collectionMessage',wasEditing?'تم تحديث التجميعة.':'تم نشر التجميعة بنجاح.');
        await loadPublicContent();await renderManage();
      }catch(error){console.error(error);showMessage('collectionMessage','تعذر حفظ التجميعة: '+(error.message||'خطأ غير معروف'),'error');}
      finally{button.disabled=false;button.textContent='نشر التجميعة';}
    }
    function editCollection(id){
      if(!ensureAdmin())return;const item=resources.find(x=>x.id===id&&x.file_name==='matrix_collection_v1');if(!item)return;
      editingCollectionId=id;document.getElementById('collectionSubject').value=item.subject||'';document.getElementById('collectionTitle').value=item.title||'';document.getElementById('collectionText').value=item.description||'';
      const tab=[...document.querySelectorAll('.admin-tab')].find(x=>x.textContent.includes('إضافة تجميعة'));if(tab)showAdminView('collections',tab);
      document.getElementById('saveCollectionButton').textContent='حفظ التعديل';document.getElementById('cancelCollectionEdit').hidden=false;clearMessage('collectionMessage');
    }
    function cancelCollectionEdit(){editingCollectionId=null;['collectionSubject','collectionTitle','collectionText'].forEach(id=>document.getElementById(id).value='');document.getElementById('saveCollectionButton').textContent='نشر التجميعة';document.getElementById('cancelCollectionEdit').hidden=true;}

    function changeExamUploadType(){const type=document.getElementById('examUploadType').value;document.getElementById('examJsonUpload').hidden=type!=='json';document.getElementById('examHtmlUpload').hidden=type!=='html';document.getElementById('examZipUpload').hidden=type!=='zip';document.getElementById('examLinkUpload').hidden=type!=='link';clearMessage('examMessage');}
    function validateQuestions(value){const questions=Array.isArray(value)?value:value?.questions;if(!Array.isArray(questions)||!questions.length)throw new Error('لم يتم العثور على أسئلة في ملف JSON.');if(questions.length>500)throw new Error('الحد الأقصى للامتحان الواحد 500 سؤال.');
      questions.forEach((q,i)=>{if(typeof q.question!=='string'||!q.question.trim())throw new Error(`نص السؤال رقم ${i+1} غير موجود.`);if(!Array.isArray(q.options)||q.options.length<2)throw new Error(`اختيارات السؤال رقم ${i+1} غير مكتملة.`);if(!Number.isInteger(q.answerIndex)||q.answerIndex<0||q.answerIndex>=q.options.length)throw new Error(`رقم الإجابة الصحيحة في السؤال رقم ${i+1} غير صحيح.`);if(q.options.some(x=>typeof x!=='string'))throw new Error(`اختيارات السؤال رقم ${i+1} يجب أن تكون نصوصًا.`);});return questions;}
     function cleanExamPath(path){
       const normalized=String(path||'').replace(/\\/g,'/');
       if(!normalized||normalized.startsWith('/')||normalized.endsWith('/'))throw new Error('ملف ZIP يحتوي على مسار غير آمن.');
       let decoded;
       try{decoded=normalized.split('/').map(part=>decodeURIComponent(part));}catch(_){throw new Error('ملف ZIP يحتوي على مسار غير صالح.');}
       if(decoded.some(part=>!part||part==='.'||part==='..'||part.includes('/')||part.includes('\\')||part.includes(':')||[...part].some(ch=>ch.charCodeAt(0)<32||ch.charCodeAt(0)===127)||part.includes('?')||part.includes('#')))throw new Error('ملف ZIP يحتوي على مسار غير آمن.');
       return normalized;
     }