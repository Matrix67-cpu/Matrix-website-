
    'use strict';
    /* MATRIX dialogs: no browser alert/confirm/prompt anywhere on the site.
       matrixAlert = toast, matrixConfirm/matrixPrompt = elegant modal (Promise). */
    (function installMatrixDialogs(){
      if(window.__matrixDialogsInstalled)return;window.__matrixDialogsInstalled=true;
      function toast(message){
        try{
          if(typeof window.showMatrixToast==='function'){window.showMatrixToast(String(message==null?'':message));return;}
        }catch(e){}
        var old=document.querySelector('.mx77-toast');if(old)old.remove();
        var box=document.createElement('div');box.className='mx77-toast';
        box.setAttribute('role','status');box.setAttribute('aria-live','polite');
        var mark=document.createElement('span');mark.className='mx77-toast-mark';mark.textContent='M';
        var text=document.createElement('span');text.textContent=String(message==null?'':message);
        box.append(mark,text);document.body.appendChild(box);
        requestAnimationFrame(function(){box.classList.add('show');});
        setTimeout(function(){box.classList.remove('show');setTimeout(function(){box.remove();},320);},5200);
      }
      function dialog(message,options){
        options=options||{};
        return new Promise(function(resolve){
          var back=document.createElement('div');back.className='mx77-confirm-back';
          var card=document.createElement('div');card.className='mx77-confirm';
          card.setAttribute('role','alertdialog');card.setAttribute('aria-modal','true');
          var mark=document.createElement('div');mark.className='mx77-confirm-mark';mark.textContent='M';
          var title=document.createElement('h3');title.textContent=options.title||'MATRIX';
          var body=document.createElement('p');body.textContent=String(message==null?'':message);
          card.append(mark,title,body);
          var field=null;
          if(options.prompt){
            var multiline=String(options.defaultValue||'').indexOf('\n')>=0||options.multiline;
            field=document.createElement(multiline?'textarea':'input');
            field.className='mx77-prompt-field';
            if(!multiline)field.type='text';
            field.value=options.defaultValue==null?'':String(options.defaultValue);
            field.setAttribute('aria-label',String(message==null?'':message));
            card.appendChild(field);
          }
          var actions=document.createElement('div');actions.className='mx77-confirm-actions';
          var cancel=document.createElement('button');cancel.type='button';cancel.className='mx77-cancel';cancel.textContent='إلغاء';
          var ok=document.createElement('button');ok.type='button';ok.className='mx77-ok';ok.textContent=options.okLabel||'تأكيد';
          actions.append(cancel,ok);card.appendChild(actions);back.appendChild(card);
          function done(value){document.removeEventListener('keydown',onKey,true);back.remove();resolve(value);}
          function onKey(e){
            if(e.key==='Escape'){e.preventDefault();done(options.prompt?null:false);}
            else if(e.key==='Enter'&&(!field||field.tagName!=='TEXTAREA')){e.preventDefault();done(options.prompt?field.value:true);}
          }
          cancel.addEventListener('click',function(){done(options.prompt?null:false);});
          ok.addEventListener('click',function(){done(options.prompt?field.value:true);});
          back.addEventListener('click',function(e){if(e.target===back)done(options.prompt?null:false);});
          document.addEventListener('keydown',onKey,true);
          document.body.appendChild(back);
          requestAnimationFrame(function(){back.classList.add('show');(field||cancel).focus();if(field)field.select();});
        });
      }
      window.matrixAlert=toast;
      window.matrixToast=toast;
      window.matrixConfirm=function(message){return dialog(message,{title:'تأكيد',okLabel:'تأكيد'});};
      window.matrixPrompt=function(message,defaultValue){return dialog(message,{title:'MATRIX',okLabel:'حفظ',prompt:true,defaultValue:defaultValue});};
      window.alert=toast;
    })();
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
      }catch(error){window.matrixAlert('تعذر حفظ الأقسام: '+(error.message||'حاول مرة أخرى.'));return false;}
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
      if(!label){window.matrixAlert('اكتب اسم القسم أولًا.');return;}
      const normalizedLabel=label.toLocaleLowerCase('ar').trim();
      if(getMatrixCategories().some(item=>item.key!==editingMatrixCategoryKey&&item.label.toLocaleLowerCase('ar').trim()===normalizedLabel)){window.matrixAlert('يوجد قسم بنفس الاسم بالفعل. اختر اسمًا مختلفًا.');return;}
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
      if(current?.visible!==false&&getMatrixCategories().filter(item=>item.visible!==false).length<=1){window.matrixAlert('لازم يفضل قسم واحد على الأقل ظاهرًا للطلاب.');return;}
      const next=getMatrixCategories().map(({core,...item})=>item.key===key?{...item,visible:item.visible===false}:item);
      await persistMatrixCategories(next);
    }
    async function deleteMatrixCategory(key){
      if(!ensureAdmin())return;
      const item=getMatrixCategories().find(x=>x.key===key);if(!item)return;
      if(item.core){await toggleMatrixCategoryVisibility(key);return;}
      const count=resources.filter(x=>x.category===key).length;
      if(count){window.matrixAlert('القسم يحتوي على '+count+' ملف. انقل الملفات أولًا إلى قسم آخر من خلال «تعديل البيانات»، ثم احذف القسم. لم يتم حذف أي محتوى.');return;}
      if(!await window.matrixConfirm('حذف قسم «'+item.label+'»؟ لن يتم حذف أي ملفات أو بيانات.'))return;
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


    /* Batch 91: Android app session persistence. The native shell keeps a private
       copy of the Supabase session + PKCE verifier (SharedPreferences) so login
       survives WebView storage loss / process death while Google sign-in happens
       in the external browser. Restored into localStorage before createClient. */
    function matrixAndroidBridge(){try{return /MATRIXApp\//.test(navigator.userAgent||'')?(window.MatrixAndroid||null):null;}catch(e){return null;}}
    function matrixHandoffAppAuthCode(){
      // Batch 92: Google sign-in started in the app returns to the site root in
      // Chrome (the allowlisted redirect). The PKCE verifier for that flow lives
      // in the app WebView, not in Chrome, so a code here with no verifier in
      // this browser belongs to the app: hand it back via auth-return.html.
      try{
        if(/MATRIXApp\//.test(navigator.userAgent||''))return false;
        const code=new URLSearchParams(window.location.search).get('code');
        if(code&&!localStorage.getItem('matrix-supabase-auth-v1-code-verifier')){
          window.location.replace(window.location.origin+'/auth-return.html'+window.location.search+window.location.hash);
          return true;
        }
      }catch(e){}
      return false;
    }
    function matrixRestoreNativeAuthStorage(){
      const bridge=matrixAndroidBridge();if(!bridge)return;
      try{
        if(bridge.loadSession){
          const saved=bridge.loadSession();
          if(saved){JSON.parse(saved);localStorage.setItem('matrix-supabase-auth-v1',saved);}
        }
        const code=new URLSearchParams(window.location.search).get('code');
        if(code&&!localStorage.getItem('matrix-supabase-auth-v1-code-verifier')&&bridge.loadVerifier){
          const verifier=bridge.loadVerifier();
          if(verifier)localStorage.setItem('matrix-supabase-auth-v1-code-verifier',verifier);
        }
      }catch(e){console.warn('تعذر استعادة جلسة التطبيق المحفوظة:',e);}
    }
    function matrixPersistNativeSession(session){const bridge=matrixAndroidBridge();try{if(bridge&&session&&bridge.saveSession)bridge.saveSession(JSON.stringify(session));}catch(e){}}
    function matrixClearNativeSession(){const bridge=matrixAndroidBridge();try{if(bridge&&bridge.clearSession)bridge.clearSession();}catch(e){}}
    async function init(){
      if(matrixHandoffAppAuthCode())return;
      syncMatrixCategoryMaps();renderHomeCategoryCards();renderCategoryCards();renderCategoryOptions();
      if(cloudConfigured()&&window.supabase?.createClient){
        matrixRestoreNativeAuthStorage();
        const c=window.MATRIX_CONFIG;db=window.supabase.createClient(c.SUPABASE_URL,c.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce',storage:window.localStorage,storageKey:'matrix-supabase-auth-v1'}});
        db.auth.onAuthStateChange((event,session)=>{
          if((event==='SIGNED_IN'||event==='TOKEN_REFRESHED'||event==='INITIAL_SESSION')&&session)matrixPersistNativeSession(session);
          if(event==='SIGNED_OUT')matrixClearNativeSession();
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
        const sharedSearchQuery=new URLSearchParams(window.location.search).get('q');
        if(sharedSearchQuery){openQuickSearch(sharedSearchQuery);}
        const {data}=await db.auth.getSession();if(data?.session){await restoreAuthSession(data.session.user);}updateAccountButton();
        if(data?.session)matrixPersistNativeSession(data.session);
        // Returning from the external browser / another app instance can leave a
        // stale guest UI; re-check the stored session whenever the app regains focus.
        if(matrixAndroidBridge()&&!window.__matrixAppAuthRecheckBound){
          window.__matrixAppAuthRecheckBound=true;
          const matrixAppAuthRecheck=async()=>{
            if(document.visibilityState!=='visible'||!db||currentUser)return;
            try{const {data:recheckData}=await db.auth.getSession();
              if(recheckData?.session){matrixPersistNativeSession(recheckData.session);await restoreAuthSession(recheckData.session.user);updateAccountButton();}
            }catch(e){}
          };
          document.addEventListener('visibilitychange',matrixAppAuthRecheck);
          window.addEventListener('focus',matrixAppAuthRecheck);
          window.addEventListener('storage',event=>{if(event.key==='matrix-supabase-auth-v1'&&event.newValue)void matrixAppAuthRecheck();});
        }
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
      if(typeof refreshMatrixNotificationBadge==='function')refreshMatrixNotificationBadge();
    }
    async function loadSiteSettings(){
      if(!db)return;
      try{const {data,error}=await db.from('site_settings').select('settings').eq('id',true).maybeSingle();if(error)throw error;if(data?.settings){siteSettings={...siteSettings,...data.settings};}if(!Array.isArray(siteSettings.countdownExams))siteSettings.countdownExams=[];syncMatrixCategoryMaps();renderHomeCategoryCards();renderCategoryCards();renderCategoryOptions();renderContactSettings();renderCountdownAdminList();}
      catch(error){console.warn('تعذر تحميل إعدادات التواصل:',error);syncMatrixCategoryMaps();renderHomeCategoryCards();renderCategoryCards();renderCategoryOptions();renderContactSettings();}
    }
    function normalizeWhatsappPhone(value){return String(value||'').replace(/[^0-9]/g,'').replace(/^0/,'20');}
    function getWhatsappPhones(){if(Array.isArray(siteSettings.phones)&&siteSettings.phones.length)return siteSettings.phones;const legacy=siteSettings.phone||'01069550974';const owner=siteSettings.ownerPhone||'01000194770';const rows=[];if(legacy)rows.push({name:siteSettings.suggestionName||'Dragon',phone:legacy});if(owner&&normalizeWhatsappPhone(owner)!==normalizeWhatsappPhone(legacy))rows.push({name:'محمد سامي',phone:owner});return rows;}
    function renderContactSettings(){
      const ownerPhone=String(siteSettings.ownerPhone||'01000194770').replace(/[^0-9+]/g,'');
      const ownerUrl='tel:'+ownerPhone;
      const ownerLink=document.getElementById('contactOwnerLink');const ownerName=document.getElementById('contactOwnerName');
      [ownerLink,ownerName].forEach(link=>{if(link){link.href=ownerUrl;link.removeAttribute('target');link.removeAttribute('rel');}});
      const ownerInput=document.getElementById('settingsOwnerPhone');if(ownerInput)ownerInput.value=siteSettings.ownerPhone||'01000194770';const contactOwnerModal=document.getElementById('matrixContactOwnerLink');if(contactOwnerModal)contactOwnerModal.href=ownerUrl;const zoneInput=document.getElementById('matrixClockZoneInput');if(zoneInput)zoneInput.value=siteSettings.timeZone||'Africa/Cairo';const cityInput=document.getElementById('matrixClockCityInput');if(cityInput)cityInput.value=siteSettings.timeCity||'Cairo · Egypt';
      const phoneBoxes=[document.getElementById('publicWhatsappPhones'),document.getElementById('publicWhatsappPhonesMenu')].filter(Boolean);
      const phones=getWhatsappPhones().filter(item=>item.name&&String(item.phone||'').replace(/\D/g,'').length>=10);
      const phoneMarkup=phones.map(item=>{const normalized=normalizeWhatsappPhone(item.phone);return '<a class="menu-whatsapp-contact" href="https://wa.me/'+safeText(normalized)+'?text='+encodeURIComponent('السلام عليكم، عندي اقتراح لتطوير منصة MATRIX: ')+'" target="_blank" rel="noopener noreferrer" aria-label="إرسال اقتراح عبر واتساب إلى '+safeText(item.name)+'"><strong>'+safeText(item.name)+'</strong><span aria-hidden="true">◉</span></a>';}).join('')||'<span class="menu-empty">لا توجد أرقام مضافة حاليًا</span>';
      phoneBoxes.forEach(box=>{box.innerHTML=phoneMarkup;});
      const groupBox=document.getElementById('publicWhatsappGroups');
      if(groupBox){const groups=(siteSettings.groups||[]).filter(g=>g.name&&/^https:\/\//i.test(g.url||''));groupBox.innerHTML=groups.map(g=>'<a class="menu-group-link" href="'+safeText(g.url)+'" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">◉ </span>'+safeText(g.name)+'</a>').join('')||'<span class="menu-empty">لا توجد جروبات مضافة حاليًا</span>';}
      const linkBox=document.getElementById('publicContactLinks');
      const contactLinks=Array.isArray(siteSettings.contactLinks)?siteSettings.contactLinks:[];
      if(linkBox){linkBox.innerHTML=contactLinks.filter(item=>item.name&&/^https?:\/\//i.test(item.url||'')).map(item=>'<a class="menu-group-link" href="'+safeText(item.url)+'" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">↗ </span>'+safeText(item.name)+'</a>').join('')||'<span class="menu-empty">لا توجد روابط مضافة حاليًا</span>';}
      renderWhatsappPhoneEditor();renderWhatsappGroupEditor();renderContactLinkEditor();
    }
    function startMatrixClock(){
      const hour=document.getElementById('matrixClockHour'),minute=document.getElementById('matrixClockMinute'),second=document.getElementById('matrixClockSecond');
      if(!hour||!minute||!second)return;
      const tick=()=>{
        if(document.visibilityState==='hidden'||!document.body.classList.contains('matrix-menu-open'))return;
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
            menu.dataset.matrixHistory='1';document.body.classList.add('matrix-menu-open');trigger.setAttribute('aria-expanded','true');menu.open=true;if(typeof startMatrixClock==='function')startMatrixClock();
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
    function openQuickSearch(query=''){
      closeSiteMenu(true);openSection('summaries');
      const field=document.getElementById('searchBox');if(field){field.placeholder='ابحث في ملفات MATRIX...';if(query){field.value=String(query).slice(0,160);renderContent();}setTimeout(()=>field.focus(),180);}
    }
    function syncMatrixSearchUrl(value){
      const url=new URL(window.location.href);const query=String(value??'').trim().slice(0,160);
      if(query)url.searchParams.set('q',query);else url.searchParams.delete('q');
      window.history.replaceState(window.history.state,document.title,url.pathname+url.search+url.hash);
    }
    function matrixNotificationDayKey(){
      const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
      const value=type=>parts.find(part=>part.type===type)?.value||'00';
      return value('year')+'-'+value('month')+'-'+value('day');
    }
    function matrixTodayNotifications(){
      const day=matrixNotificationDayKey();
      const rows=[
        ...resources.map(item=>({id:'material:'+String(item.id||item.title),date:item.created_at,title:item.title,sub:item.subject||'ملف دراسي',kind:'ملف جديد'})),
        ...examBanks.map(item=>({id:'exam:'+String(item.id||item.title),date:item.created_at,title:item.title,sub:item.subject||'اختبار',kind:'اختبار جديد'}))
      ].filter(item=>item.title&&item.date&&matrixNotificationDayKeyForDate(item.date)===day)
       .sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,30);
      return rows;
    }
    function matrixNotificationDayKeyForDate(date){
      const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(date));
      const value=type=>parts.find(part=>part.type===type)?.value||'00';
      return value('year')+'-'+value('month')+'-'+value('day');
    }
    function matrixNotificationsStorageKey(){
      return 'matrix-notifications-cleared-v1:'+String(currentUser?.id||'guest')+':'+matrixNotificationDayKey();
    }
    function matrixNotificationsDismissedStorageKey(){
      return 'matrix-notifications-dismissed-v1:'+String(currentUser?.id||'guest')+':'+matrixNotificationDayKey();
    }
    function matrixNotificationsDismissed(){
      try{
        const value=JSON.parse(localStorage.getItem(matrixNotificationsDismissedStorageKey())||'[]');
        return new Set(Array.isArray(value)?value.filter(item=>typeof item==='string'):[]);
      }catch(_){return new Set();}
    }
    function matrixVisibleTodayNotifications(){
      const dismissed=matrixNotificationsDismissed();
      return matrixTodayNotifications().filter(item=>!dismissed.has(item.id));
    }
    function matrixNotificationsCleared(){
      try{return localStorage.getItem(matrixNotificationsStorageKey())==='1';}catch(_){return false;}
    }
    function dismissMatrixNotification(id){
      const notificationId=String(id||'');
      if(!notificationId||!matrixTodayNotifications().some(item=>item.id===notificationId))return;
      const dismissed=matrixNotificationsDismissed();
      dismissed.add(notificationId);
      try{localStorage.setItem(matrixNotificationsDismissedStorageKey(),JSON.stringify(Array.from(dismissed).slice(-30)));}
      catch(error){if(window.MATRIXNotify)window.MATRIXNotify('تعذر حفظ حالة الإشعار على هذا الجهاز.','error');return;}
      openLatestUpdates();
      if(window.MATRIXNotify)window.MATRIXNotify('تم إخفاء الإشعار من هذا الجهاز فقط.','success',{pin:false,duration:1800});
    }
    function refreshMatrixNotificationBadge(){
      const badge=document.getElementById('matrixNotificationBadge');
      const menuBadge=document.getElementById('matrixMenuNotificationBadge');
      const count=matrixNotificationsCleared()?0:matrixVisibleTodayNotifications().length;
      [badge,menuBadge].forEach(node=>{
        if(!node)return;
        node.textContent=count>9?'9+':String(count);
        node.hidden=count===0;
        node.setAttribute('aria-label',count+' إشعارات جديدة');
      });
    }
    async function clearMatrixNotificationsToday(){
      const rows=matrixVisibleTodayNotifications();
      if(!rows.length||matrixNotificationsCleared())return;
      if(!await window.matrixConfirm('مسح كل إشعارات اليوم؟ لن تُحذف الملفات أو الامتحانات من MATRIX، وستظهر إشعارات اليوم الجديد تلقائيًا.'))return;
      try{localStorage.setItem(matrixNotificationsStorageKey(),'1');}
      catch(error){if(window.MATRIXNotify)window.MATRIXNotify('تعذر حفظ حالة مسح الإشعارات على هذا الجهاز.','error');return;}
      openLatestUpdates();
      if(window.MATRIXNotify)window.MATRIXNotify('تم مسح كل إشعارات اليوم.','success',{pin:false,duration:2200});
    }
    function openLatestUpdates(){
      const rows=matrixVisibleTodayNotifications();
      const cleared=matrixNotificationsCleared();
      const trash='<button type="button" class="matrix-notification-clear" onclick="clearMatrixNotificationsToday()" aria-label="مسح كل إشعارات اليوم" title="مسح كل الإشعارات"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m4 4v5m4-5v5"/></svg></button>';
      let html='<div class="matrix-notifications-toolbar" style="display:flex;align-items:center;justify-content:space-between;gap:12px"><p class="hint" style="margin:0">الإشعارات الجديدة المنشورة اليوم حسب توقيت مصر.</p>'+(rows.length&&!cleared?trash.replace('<button ','<button style="flex:0 0 42px;width:42px;height:42px;display:grid;place-items:center;border:1px solid #75404a;border-radius:14px;background:linear-gradient(145deg,#24151a,#101014);color:#d5a0a7;cursor:pointer" ').replace('<svg viewBox="0 0 24 24" aria-hidden="true">','<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'):'')+'</div>';
      html+=cleared?'<div class="empty">تم مسح إشعارات اليوم. ستبدأ الإشعارات الجديدة تلقائيًا مع بداية يوم جديد.</div>':
        rows.length?'<div class="updates-list">'+rows.map(item=>`<article class="update-item" style="display:flex;align-items:center;justify-content:space-between;gap:12px"><div style="min-width:0;display:grid;gap:5px"><span class="update-kind">${safeText(item.kind)}</span><strong>${safeText(item.title)}</strong><small>${safeText(item.sub)}${item.date?' • '+new Date(item.date).toLocaleTimeString('ar-EG',{hour:'2-digit',minute:'2-digit',timeZone:'Africa/Cairo'}):''}</small></div><button type="button" data-dismiss-matrix-notification="${safeText(item.id)}" aria-label="إخفاء هذا الإشعار" title="إخفاء هذا الإشعار" style="flex:0 0 40px;width:40px;height:40px;display:grid;place-items:center;border:1px solid #75404a;border-radius:12px;background:transparent;color:#d5a0a7;cursor:pointer"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m4 4v5m4-5v5"/></svg></button></article>`).join('')+'</div>':
        '<div class="empty">لا توجد إشعارات جديدة اليوم. ستظهر هنا الملفات والاختبارات التي تُنشر لاحقًا.</div>';
      document.getElementById('infoTitle').textContent='إشعارات MATRIX';
      document.getElementById('infoContent').innerHTML=html;
      refreshMatrixNotificationBadge();
      showMatrixOverlay('infoOverlay');
    }

    document.addEventListener('click',event=>{
      const button=event.target.closest('[data-dismiss-matrix-notification]');
      if(button)dismissMatrixNotification(button.getAttribute('data-dismiss-matrix-notification'));
    });
    window.addEventListener('storage',event=>{
      if(event.key&&(event.key.startsWith('matrix-notifications-cleared-v1:')||event.key.startsWith('matrix-notifications-dismissed-v1:')))refreshMatrixNotificationBadge();
    });
    function openMatrixContactMenu(){
      closeSiteMenu(true);
      renderContactSettings();
      document.querySelectorAll('#matrixContactOverlay .matrix-contact-option[open]').forEach(item=>item.open=false);
      showMatrixOverlay('matrixContactOverlay');
    }

    function openSuggestionWhatsApp(){const menu=document.querySelector('.site-menu');const trigger=menu?.querySelector('summary');if(menu&&!menu.open)trigger?.click();const list=document.querySelector('.suggestion-menu');if(list){list.open=true;requestAnimationFrame(()=>list.scrollIntoView({block:'nearest',behavior:'smooth'}));}}
    function toggleContactEditor(button){const card=button.closest('.contact-editor-card');if(!card)return;const fields=card.querySelectorAll('input');const enable=[...fields].some(field=>field.disabled);fields.forEach(field=>field.disabled=!enable);button.textContent=enable?'✓ تم':'✎ تعديل';}
    function renderWhatsappPhoneEditor(){
      const box=document.getElementById('whatsappPhoneEditor');if(!box)return;const rows=getWhatsappPhones();
      box.innerHTML=rows.map((item,i)=>'<article class="contact-editor-card"><div class="contact-editor-head"><details class="contact-row-details"><summary>'+safeText(item.name||'رقم واتساب جديد')+'</summary><div class="contact-editor-fields"><div><label class="field-label">الاسم الظاهر</label><input class="field" data-phone-name="'+i+'" value="'+safeText(item.name||'')+'" placeholder="الاسم الذي سيظهر للطلاب" disabled></div><div><label class="field-label">رقم واتساب (سري عن الطلاب)</label><input class="field" data-phone-number="'+i+'" type="tel" inputmode="tel" value="'+safeText(item.phone||'')+'" placeholder="010xxxxxxxx" disabled></div></div></details><div class="contact-action-row"><button type="button" class="contact-icon-button add" title="إضافة رقم" aria-label="إضافة رقم" onclick="addWhatsappPhoneRow()">＋</button><button type="button" class="contact-icon-button edit" title="تعديل" aria-label="تعديل" onclick="toggleContactEditor(this)">✎</button><button type="button" class="contact-icon-button remove" title="حذف فورًا" aria-label="حذف" onclick="removeWhatsappPhoneRow('+i+')">×</button></div></div></article>').join('')||'<div class="empty">لم تضف أي أرقام بعد. اضغط + لإضافة رقم واتساب.</div>';
    }
    function addWhatsappPhoneRow(){if(!ensureAdmin())return;siteSettings.phones=getWhatsappPhones();siteSettings.phones.push({name:'',phone:''});renderWhatsappPhoneEditor();const i=siteSettings.phones.length-1;document.querySelectorAll('[data-phone-name="'+i+'"],[data-phone-number="'+i+'"]').forEach(field=>field.disabled=false);const details=document.querySelectorAll('#whatsappPhoneEditor .contact-row-details')[i];if(details)details.open=true;document.querySelector('[data-phone-name="'+i+'"]')?.focus();}
    async function persistContactLists(){if(!ensureAdmin())return;const ownerPhone=document.getElementById('settingsOwnerPhone')?.value.trim()||siteSettings.ownerPhone||'01000194770';const settings={...siteSettings,phone:(siteSettings.phones||[])[0]?.phone||'',phones:siteSettings.phones||[],groups:siteSettings.groups||[],contactLinks:siteSettings.contactLinks||[],ownerPhone};const {error}=await db.from('site_settings').upsert({id:true,settings},{onConflict:'id'});if(error){showMessage('contactSettingsMessage','تعذر حفظ الحذف: '+error.message,'error');return false;}siteSettings=settings;renderContactSettings();showMessage('contactSettingsMessage','تم الحذف وحفظ التغيير فورًا.');return true;}
    async function removeWhatsappPhoneRow(index){if(!ensureAdmin())return;const rows=[...document.querySelectorAll('[data-phone-name]')].map(input=>({name:input.value.trim(),phone:document.querySelector('[data-phone-number="'+input.dataset.phoneName+'"]')?.value.trim()||''}));if(rows.length)siteSettings.phones=rows.filter(item=>item.name||item.phone);else siteSettings.phones=getWhatsappPhones();siteSettings.phones.splice(index,1);if(await persistContactLists())renderWhatsappPhoneEditor();}
    function renderWhatsappGroupEditor(){
      const box=document.getElementById('whatsappGroupEditor');if(!box)return;
      box.innerHTML=(siteSettings.groups||[]).map((g,i)=>'<article class="contact-editor-card"><div class="contact-editor-head"><details class="contact-row-details"><summary>'+safeText(g.name||'جروب جديد')+'</summary><div class="contact-editor-fields"><div><label class="field-label">اسم الجروب</label><input class="field" data-group-name="'+i+'" value="'+safeText(g.name||'')+'" placeholder="اسم الجروب الظاهر للطلاب" disabled></div><div><label class="field-label">رابط دعوة واتساب</label><input class="field" data-group-url="'+i+'" type="url" value="'+safeText(g.url||'')+'" placeholder="https://chat.whatsapp.com/..." disabled></div></div></details><div class="contact-action-row"><button type="button" class="contact-icon-button add" title="إضافة جروب" aria-label="إضافة جروب" onclick="addWhatsappGroupRow()">＋</button><button type="button" class="contact-icon-button edit" title="تعديل" aria-label="تعديل" onclick="toggleContactEditor(this)">✎</button><button type="button" class="contact-icon-button remove" title="حذف فورًا" aria-label="حذف" onclick="removeWhatsappGroupRow('+i+')">×</button></div></div></article>').join('')||'<div class="empty">لم تضف أي جروبات بعد.</div>';
    }
    function addWhatsappGroupRow(){if(!ensureAdmin())return;siteSettings.groups=siteSettings.groups||[];siteSettings.groups.push({name:'',url:''});renderWhatsappGroupEditor();const i=siteSettings.groups.length-1;document.querySelectorAll('[data-group-name="'+i+'"],[data-group-url="'+i+'"]').forEach(field=>field.disabled=false);const details=document.querySelectorAll('#whatsappGroupEditor .contact-row-details')[i];if(details)details.open=true;document.querySelector('[data-group-name="'+i+'"]')?.focus();}
    async function removeWhatsappGroupRow(index){if(!ensureAdmin())return;const rows=[...document.querySelectorAll('[data-group-name]')].map(input=>({name:input.value.trim(),url:document.querySelector('[data-group-url="'+input.dataset.groupName+'"]')?.value.trim()||''}));if(rows.length)siteSettings.groups=rows.filter(item=>item.name||item.url);siteSettings.groups.splice(index,1);if(await persistContactLists())renderWhatsappGroupEditor();}
    function renderContactLinkEditor(){
      const box=document.getElementById('contactLinkEditor');if(!box)return;
      const rows=Array.isArray(siteSettings.contactLinks)?siteSettings.contactLinks:[];
      box.innerHTML=rows.map((item,i)=>'<article class="contact-editor-card"><div class="contact-editor-head"><details class="contact-row-details"><summary>'+safeText(item.name||'رابط جديد')+'</summary><div class="contact-editor-fields"><div><label class="field-label">الاسم الظاهر للطلاب</label><input class="field" data-contact-link-name="'+i+'" value="'+safeText(item.name||'')+'" placeholder="مثال: قناة التليجرام" disabled></div><div><label class="field-label">الرابط</label><input class="field" data-contact-link-url="'+i+'" type="url" value="'+safeText(item.url||'')+'" placeholder="https://example.com" disabled></div></div></details><div class="contact-action-row"><button type="button" class="contact-icon-button add" title="إضافة رابط" aria-label="إضافة رابط" onclick="addContactLinkRow()">＋</button><button type="button" class="contact-icon-button edit" title="تعديل" aria-label="تعديل" onclick="toggleContactEditor(this)">✎</button><button type="button" class="contact-icon-button remove" title="حذف" aria-label="حذف" onclick="removeContactLinkRow('+i+')">×</button></div></div></article>').join('')||'<div class="empty">لم تضف أي روابط إضافية بعد.</div>';
    }
    function addContactLinkRow(){if(!ensureAdmin())return;siteSettings.contactLinks=Array.isArray(siteSettings.contactLinks)?siteSettings.contactLinks:[];siteSettings.contactLinks.push({name:'',url:''});renderContactLinkEditor();const i=siteSettings.contactLinks.length-1;document.querySelectorAll('[data-contact-link-name="'+i+'"],[data-contact-link-url="'+i+'"]').forEach(field=>field.disabled=false);const details=document.querySelectorAll('#contactLinkEditor .contact-row-details')[i];if(details)details.open=true;document.querySelector('[data-contact-link-name="'+i+'"]')?.focus();}
    async function removeContactLinkRow(index){if(!ensureAdmin())return;const rows=[...document.querySelectorAll('[data-contact-link-name]')].map(input=>({name:input.value.trim(),url:document.querySelector('[data-contact-link-url="'+input.dataset.contactLinkName+'"]')?.value.trim()||''}));if(rows.length)siteSettings.contactLinks=rows.filter(item=>item.name||item.url);else siteSettings.contactLinks=Array.isArray(siteSettings.contactLinks)?siteSettings.contactLinks:[];siteSettings.contactLinks.splice(index,1);if(await persistContactLists())renderContactLinkEditor();}
    async function saveContactSettings(){
      if(!ensureAdmin())return;clearMessage('contactSettingsMessage');
      const ownerPhone=document.getElementById('settingsOwnerPhone')?.value.trim()||'';
      const timeZone=document.getElementById('matrixClockZoneInput')?.value.trim()||'Africa/Cairo';
      const timeCity=document.getElementById('matrixClockCityInput')?.value.trim()||'Cairo · Egypt';
      try{new Intl.DateTimeFormat('ar-EG',{timeZone}).format(new Date());}catch(_){showMessage('contactSettingsMessage','المنطقة الزمنية غير صحيحة. استخدم صيغة مثل Africa/Cairo.','error');return;}
      if(ownerPhone.replace(/\D/g,'').length<10){showMessage('contactSettingsMessage','تأكد من كتابة رقم «تواصل معنا» بشكل صحيح.','error');return;}
      const contactLinkRows=[...document.querySelectorAll('[data-contact-link-name]')].map(input=>{const i=Number(input.dataset.contactLinkName);return {name:input.value.trim(),url:document.querySelector('[data-contact-link-url="'+i+'"]')?.value.trim()||''};}).filter(item=>item.name||item.url);
      if(contactLinkRows.some(item=>!item.name||!/^https?:\/\//i.test(item.url))){showMessage('contactSettingsMessage','أكمل اسم ورابط كل عنصر، ويجب أن يبدأ الرابط بـ http:// أو https://','error');return;}
      try{const settings={...siteSettings,ownerPhone,contactLinks:contactLinkRows,timeZone,timeCity};const {error}=await db.from('site_settings').upsert({id:true,settings},{onConflict:'id'});if(error)throw error;siteSettings=settings;renderContactSettings();showMessage('contactSettingsMessage','تم حفظ بيانات «تواصل معنا» وروابط التواصل الإضافية وإعدادات الساعة بنجاح.');}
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
        }catch(error){console.error(error);if(resources.length||examBanks.length){/* Batch 96: a failed background refresh keeps the already-loaded library on screen instead of wiping it. */setCloudStatus(true,'المكتبة متصلة — تعذّر التحديث الآن');}else{setCloudStatus(false,'تعذّر تحميل المكتبة');document.getElementById('contentArea').innerHTML='<div class="empty"><strong>تعذّر تحميل المحتوى</strong>تأكد من إعداد قاعدة البيانات وسياسات الوصول في Supabase.</div>';}}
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
    async function deleteCountdownExam(id){if(!ensureAdmin()||!await window.matrixConfirm('هل تريد حذف هذا الامتحان من الجدول؟'))return;siteSettings={...siteSettings,countdownExams:(siteSettings.countdownExams||[]).filter(x=>x.id!==id)};if(await persistCountdown()){renderCountdown();renderCountdownAdminList();showMessage('countdownAdminMessage','تم حذف الامتحان.');}}
    function renderCountdownAdminList(){const box=document.getElementById('countdownAdminList');if(!box)return;const list=(siteSettings.countdownExams||[]).slice().sort((a,b)=>countdownDateTime(a)-countdownDateTime(b));box.innerHTML=list.length?'<h4>الامتحانات المسجلة</h4>'+list.map(x=>`<div class="countdown-admin-item"><span><strong>${safeText(x.subject)}</strong><br><small>${safeText(formatExamDate(x.date))} · ${safeText(x.start)} – ${safeText(x.end)}</small></span><span><button class="btn btn-ghost btn-small" onclick="editCountdownExam('${escapeAttr(x.id)}')">تعديل</button> <button class="btn btn-ghost btn-small" onclick="deleteCountdownExam('${escapeAttr(x.id)}')">حذف</button></span></div>`).join(''):'<p class="hint">لم تتم إضافة امتحانات بعد.</p>';}
     function startCountdownTicker(){
       if(countdownTimer){clearInterval(countdownTimer);countdownTimer=null;}
       const tick=()=>{const section=document.getElementById('countdownSection');if(document.visibilityState==='visible'&&section?.classList.contains('show'))renderCountdown();};
       const start=()=>{if(document.visibilityState==='visible'&&!countdownTimer)countdownTimer=setInterval(tick,1000);};
       if(!window.matrixCountdownVisibilityBound){
         document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(countdownTimer){clearInterval(countdownTimer);countdownTimer=null;}return;}tick();start();});
         window.matrixCountdownVisibilityBound=true;
       }
       start();
     }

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
      if(typeof refreshMatrixNotificationBadge==='function')refreshMatrixNotificationBadge();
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
      }catch(error){window.matrixAlert('تعذر تسجيل التفاعل: '+(error.message||'حاول مرة أخرى.'));}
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
          if(error){window.matrixAlert('تعذر تحميل قائمة التعليقات: '+(error.message||''));return;}
          batch=data||[];batch.forEach(row=>selected.add(row.id));offset+=batch.length;
        }while(batch.length===500);
      }
      matrixExamSelectedComments.set(examId,selected);
      await loadMatrixExamComments(examId);
    }
    async function deleteSelectedMatrixExamComments(examId){
      if(!(isAdmin||isPrimaryAdminUser()))return;
      const ids=[...(matrixExamSelectedComments.get(examId)||new Set())];if(!ids.length)return;
      if(!await window.matrixConfirm('حذف '+ids.length+' تعليق/تعليقات والردود التابعة لها؟'))return;
      try{
        for(let i=0;i<ids.length;i+=100){
          const {error}=await db.from('matrix_exam_post_comments').delete().in('id',ids.slice(i,i+100));
          if(error)throw error;
        }
        matrixExamSelectedComments.delete(examId);await loadMatrixExamComments(examId);
      }catch(error){window.matrixAlert('تعذر حذف التعليقات المحددة: '+(error.message||''));}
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
      }catch(error){window.matrixAlert('تعذر اعتماد التعليق: '+(error.message||''));}
    }
    async function banMatrixExamCommentAuthor(examId,commentId){
      if(!(isAdmin||isPrimaryAdminUser()))return;
      if(!await window.matrixConfirm('إيقاف صاحب التعليق عن كتابة تعليقات لمدة 24 ساعة؟'))return;
      try{const {error}=await db.functions.invoke('matrix-exam-comment-moderation',{body:{action:'admin_moderate',moderation_action:'ban',comment_id:commentId,hours:24}});if(error)throw error;await loadMatrixExamComments(examId);showMatrixToast('تم إيقاف الحساب عن التعليق لمدة 24 ساعة');}
      catch(error){window.matrixAlert('تعذر تنفيذ الإيقاف: '+(error.message||''));}
    }
    async function deleteMatrixExamComment(examId,commentId){
      if(!(isAdmin||isPrimaryAdminUser()))return;
      if(!await window.matrixConfirm('حذف هذا التعليق وكل الردود التابعة له؟'))return;
      try{const {error}=await db.from('matrix_exam_post_comments').delete().eq('id',commentId);if(error)throw error;await loadMatrixExamComments(examId);await loadMatrixExamSocial(examBanks.filter(x=>document.querySelector('[data-exam-post="'+x.id+'"]')));}
      catch(error){window.matrixAlert('تعذر حذف التعليق: '+(error.message||''));}
    }
    async function clearMatrixExamComments(examId){
      if(!(isAdmin||isPrimaryAdminUser()))return;
      if(!await window.matrixConfirm('تأكيد مسح كل تعليقات وردود هذا المنشور نهائيًا؟ لا يمكن التراجع عن ذلك.'))return;
      try{const {error}=await db.from('matrix_exam_post_comments').delete().eq('exam_id',examId);if(error)throw error;matrixExamReplyTargets.delete(examId);await loadMatrixExamComments(examId);await loadMatrixExamSocial(examBanks.filter(x=>document.querySelector('[data-exam-post="'+x.id+'"]')));}
      catch(error){window.matrixAlert('تعذر مسح النقاش: '+(error.message||''));}
    }
    async function setMatrixExamCommentReaction(commentId,examId,reaction){
      if(!currentUser){openStudentAuth();return;}
      if(!['like','love','clap','fire'].includes(reaction))return;
      try{
        const {data:existing,error:readError}=await db.from('matrix_exam_post_comment_reactions').select('reaction').eq('comment_id',commentId).eq('user_id',currentUser.id).maybeSingle();if(readError)throw readError;
        if(existing?.reaction===reaction){const {error}=await db.from('matrix_exam_post_comment_reactions').delete().eq('comment_id',commentId).eq('user_id',currentUser.id);if(error)throw error;}
        else{const {error}=await db.from('matrix_exam_post_comment_reactions').upsert({comment_id:commentId,user_id:currentUser.id,reaction},{onConflict:'comment_id,user_id'});if(error)throw error;}
        await loadMatrixExamComments(examId);
      }catch(error){window.matrixAlert('تعذر تسجيل تفاعل التعليق: '+(error.message||''));}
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
      if(!body)return;if(body.length>1200){window.matrixAlert('التعليق أطول من الحد المسموح.');return;}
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
      }catch(error){window.matrixAlert('تعذر إرسال التعليق: '+(error.message||'حاول مرة أخرى.'));}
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
      if(!title||!subject){window.matrixAlert('اسم الملف والمادة مطلوبان.');return;}let parsed='';if(url){try{const u=new URL(url);if(!['https:','http:'].includes(u.protocol))throw 0;parsed=u.href}catch{window.matrixAlert('اكتب رابطًا صحيحًا يبدأ بـ https:// أو http://');return;}}
      const btn=document.getElementById('matrixEditSave'),progress=document.getElementById('matrixEditProgress');btn.disabled=true;progress.classList.add('show');progress.querySelector('span').style.width='35%';
      try{const table=kind==='file'?'materials':'exams',patch={title,subject};if(kind==='file'){patch.category=document.getElementById('matrixEditCategory').value;patch.description=description;patch.external_url=parsed||null;/* Keep file_url and storage_path intact: editing metadata must never orphan an uploaded file. */}else patch.html_url=parsed||null;const {error}=await db.from(table).update(patch).eq('id',id);if(error)throw error;progress.querySelector('span').style.width='100%';await loadPublicContent();await renderManage();closeMatrixEdit();showMatrixToast();}
      catch(error){window.matrixAlert('تعذر حفظ التعديلات: '+(error.message||'حاول مرة أخرى.'));}finally{btn.disabled=false;setTimeout(()=>{progress.classList.remove('show');progress.querySelector('span').style.width='0'},350);}
    }
    async function toggleMatrixPin(id){if(!ensureAdmin())return;const pins=Array.isArray(siteSettings.matrixPinned)?siteSettings.matrixPinned.slice():[],next=pins.includes(id)?pins.filter(x=>x!==id):[...pins,id],settings={...siteSettings,matrixPinned:next};try{const {error}=await db.from('site_settings').upsert({id:true,settings},{onConflict:'id'});if(error)throw error;siteSettings=settings;renderContent();showMatrixToast(next.includes(id)?'تم تثبيت الملف ✓':'تم إلغاء التثبيت ✓');}catch(error){window.matrixAlert('تعذر حفظ التثبيت: '+error.message);}}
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
      if(typeof refreshMatrixNotificationBadge==='function')refreshMatrixNotificationBadge();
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
        // Inside the MATRIX Android app Google blocks OAuth in WebView, so the
        // app opens the authorize page in the external browser and Google returns
        // to auth-return.html, which deep-links the PKCE code back into the app
        // (the code verifier stays in the app WebView storage).
        const inMatrixApp=/MATRIXApp\//.test(navigator.userAgent||'');
        const redirectTo=window.location.origin+'/';
        const {data,error}=await db.auth.signInWithOAuth({
          provider,
          options:{redirectTo,skipBrowserRedirect:inMatrixApp}
        });
        if(error)throw error;
        if(!data?.url)throw new Error('لم يرجع مزود الدخول رابط المصادقة. راجع تفعيل المزود وإعدادات إعادة التوجيه في Supabase.');
        if(inMatrixApp){
          // Save the PKCE verifier natively before leaving to the external browser,
          // so the returning code can always be exchanged inside the app.
          try{const verifier=localStorage.getItem('matrix-supabase-auth-v1-code-verifier');const bridge=matrixAndroidBridge();if(verifier&&bridge&&bridge.saveVerifier)bridge.saveVerifier(verifier);}catch(e){}
          window.location.href=data.url;
        }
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
            matrixPersistNativeSession(data.session);
            const ok=await restoreAuthSession(data.user);
            if(!ok||!currentRole)throw new Error('تم إنشاء الحساب، لكن تعذر التحقق من صلاحياته. حاول تسجيل الدخول مرة أخرى أو تواصل مع إدارة MATRIX.');
            document.getElementById('studentAuthForm').style.display='none';document.getElementById('studentSignedInPanel').style.display='block';document.getElementById('studentSignedInText').textContent='تم إنشاء حسابك وتسجيل الدخول بنجاح.';showMessage('studentAuthMessage','أهلًا بك في MATRIX!');
          }else{setStudentAuthMode('login');showMessage('studentAuthMessage','تم إنشاء طلب الحساب. راجع بريدك الإلكتروني لتأكيد الحساب، ثم سجّل الدخول بالبريد الإلكتروني.');}
        }else{
          const {data,error}=await db.auth.signInWithPassword({email:identifier,password});
          if(error)throw error;
          if(data.session)matrixPersistNativeSession(data.session);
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
        window.matrixAlert('تعذر تسجيل الخروج الآن. تحقق من اتصال الإنترنت وحاول مرة أخرى.');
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
      if(!await window.matrixConfirm(message))return false;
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
      if(!await window.matrixConfirm(confirmMessage))return;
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
        window.matrixAlert((english?'Could not clear history: ':'تعذر مسح السجل: ')+(error.message||(english?'Please try again.':'حاول مرة أخرى.')));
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
      if(!currentUser||currentRole!=='student'){window.matrixAlert('سجّل الدخول بحساب الطالب أولًا.');return;}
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
      if(!ensureAdmin()||assistantTrashMode||assistantHistoryMode)return;if(!assistantInboxCache.length){window.matrixAlert('لا توجد محادثات في الوارد لنقلها.');return;}
      if(!await window.matrixConfirm('هننقل كل محادثات الوارد إلى سلة المهملات. تقدر تستعيدها أو تحذفها نهائيًا لاحقًا. نكمل؟'))return;
      try{const {error}=await db.from('matrix_support_threads').update({deleted_at:new Date().toISOString()}).is('deleted_at',null).neq('status','conversation');if(error)throw error;assistantSelectedThread=null;document.getElementById('assistantThreadDetail').innerHTML='<div class="empty">تم نقل سجل الوارد إلى سلة المهملات.</div>';await loadAssistantInbox();window.matrixAlert('تم نقل المحادثات إلى سلة المهملات.');}catch(error){window.matrixAlert('تعذر مسح السجل: '+(error.message||'حاول مرة أخرى.'));}
    }
    async function softDeleteAssistantThread(id){if(!ensureAdmin()||!id||!await window.matrixConfirm('نقل المحادثة إلى سلة المهملات؟'))return;try{const {error}=await db.from('matrix_support_threads').update({deleted_at:new Date().toISOString()}).eq('id',id);if(error)throw error;assistantSelectedThread=null;await loadAssistantInbox();document.getElementById('assistantThreadDetail').innerHTML='<div class="empty">تم نقل المحادثة إلى سلة المهملات.</div>';}catch(error){window.matrixAlert('تعذر نقل المحادثة: '+(error.message||'حاول مرة أخرى.'));}}
    async function restoreAssistantThread(id){if(!ensureAdmin()||!id)return;try{const {error}=await db.from('matrix_support_threads').update({deleted_at:null}).eq('id',id);if(error)throw error;assistantSelectedThread=null;await loadAssistantInbox();document.getElementById('assistantThreadDetail').innerHTML='<div class="success-msg">تمت استعادة المحادثة إلى الوارد.</div>';}catch(error){window.matrixAlert('تعذرت الاستعادة: '+(error.message||'حاول مرة أخرى.'));}}
    async function permanentlyDeleteAssistantBatch(){
      if(!ensureAdmin()||!isPrimaryAdminUser()||(!assistantTrashMode&&!assistantHistoryMode))return;
      const inTrash=assistantTrashMode,label=inTrash?'كل محادثات سلة المهملات ورسائلها':'كل محادثات الأرشيف ورسائلها';
      if(!await window.matrixConfirm('هل أنت متأكد من حذف '+label+' نهائيًا؟ لا يمكن التراجع عن هذه الخطوة.'))return;
      try{
        const {data:deletedCount,error}=await db.rpc('matrix_admin_delete_support_threads',{p_thread_id:null,p_scope:inTrash?'trash':'history'});
        if(error)throw error;
        assistantSelectedThread=null;assistantSelectedMessages=[];const detail=document.getElementById('assistantThreadDetail');if(detail)detail.innerHTML='<div class="success-msg">تم الحذف الجماعي بنجاح.</div>';
        await loadAssistantInbox();window.matrixAlert('تم حذف '+(deletedCount||0)+' محادثة ورسائلها نهائيًا.');
      }catch(error){window.matrixAlert('تعذر الحذف الجماعي: '+(error.message||'حاول مرة أخرى.'));}
    }
    async function permanentlyDeleteAssistantThread(id){if(!ensureAdmin()||!isPrimaryAdminUser()||!id||!await window.matrixConfirm('هل أنت متأكد من حذف المحادثة نهائيًا مع جميع رسائلها؟'))return;try{const {data:deletedCount,error}=await db.rpc('matrix_admin_delete_support_threads',{p_thread_id:id,p_scope:null});if(error)throw error;if(!deletedCount)throw new Error('المحادثة غير موجودة أو تم حذفها بالفعل.');assistantSelectedThread=null;await loadAssistantInbox();document.getElementById('assistantThreadDetail').innerHTML='<div class="success-msg">تم حذف المحادثة نهائيًا.</div>';}catch(error){window.matrixAlert('تعذر الحذف النهائي: '+(error.message||'حاول مرة أخرى.'));}}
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
        input.value='';await openAssistantThread(threadId);window.matrixAlert('تم إرسال الرد. سيظهر للطالب عند فتح المحادثة أو إرسال رسالة جديدة.');
      }catch(error){window.matrixAlert('تعذر إرسال الرد: '+(error.message||'حاول مرة أخرى.'));}
    }
    async function copyAssistantThread(){
      const content=assistantSelectedMessages.map(message=>(message.sender_role==='admin'?'الإدارة':message.sender_role==='assistant'?'مساعد MATRIX':'الطالب')+': '+message.body).join('\\n\\n');
      try{await navigator.clipboard.writeText(content||'لا توجد رسائل لنسخها.');window.matrixAlert('تم نسخ المحادثة.');}
      catch{await window.matrixPrompt('انسخ المحادثة:',content);}
    }
    async function updateAssistantThreadStatus(id,status){
      if(!ensureAdmin())return;
      try{const {error}=await db.from('matrix_support_threads').update({status}).eq('id',id);if(error)throw error;await loadAssistantInbox();await openAssistantThread(id);}
      catch(error){window.matrixAlert('تعذر تحديث حالة الطلب: '+(error.message||'حاول مرة أخرى.'));}
    }
    async function setAssistantMute(userId,hours){
      if(!ensureAdmin())return;
      const reason='إيقاف مؤقت للمحادثة بواسطة الإدارة';
      try{const {error}=await db.from('matrix_chat_restrictions').upsert({user_id:userId,banned_until:new Date(Date.now()+hours*3600000).toISOString(),reason,updated_by:currentUser.id,updated_at:new Date().toISOString()},{onConflict:'user_id'});if(error)throw error;window.matrixAlert('تم إيقاف المحادثة لمدة '+hours+' ساعة.');await loadAssistantInbox();if(assistantSelectedThread)await openAssistantThread(assistantSelectedThread);}
      catch(error){window.matrixAlert('تعذر إيقاف المحادثة: '+(error.message||'حاول مرة أخرى.'));}
    }
    async function clearAssistantMute(userId){
      if(!ensureAdmin())return;
      try{const {error}=await db.from('matrix_chat_restrictions').upsert({user_id:userId,banned_until:null,reason:'تم فك الإيقاف بواسطة الإدارة',updated_by:currentUser.id,updated_at:new Date().toISOString()},{onConflict:'user_id'});if(error)throw error;window.matrixAlert('تم فك إيقاف المحادثة.');await loadAssistantInbox();if(assistantSelectedThread)await openAssistantThread(assistantSelectedThread);}
      catch(error){window.matrixAlert('تعذر فك الإيقاف: '+(error.message||'حاول مرة أخرى.'));}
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
    function ensureAdmin(){if(!db||!currentUser||!isAdmin||currentRole!=='admin'){window.matrixAlert('سجّل الدخول بحساب أدمن MATRIX أولًا.');return false;}return true;}
    function safeFileName(name){const raw=String(name||'file');const dot=raw.lastIndexOf('.');const ext=dot>0?raw.slice(dot+1).toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,10):'';const stem=(dot>0?raw.slice(0,dot):raw).normalize('NFKD').replace(/[^a-zA-Z0-9_-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,48)||'file';return 'matrix-'+stem+(ext?'.'+ext:'');}
    let matrixJSZipLoadPromise=null;
    function ensureMatrixJSZip(){
      if(window.JSZip)return Promise.resolve(window.JSZip);
      if(matrixJSZipLoadPromise)return matrixJSZipLoadPromise;
      matrixJSZipLoadPromise=new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src='https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
        script.async=true;
        script.onload=()=>{if(window.JSZip)resolve(window.JSZip);else{matrixJSZipLoadPromise=null;reject(new Error('تعذر تجهيز أداة ZIP.'));}};
        script.onerror=()=>{matrixJSZipLoadPromise=null;reject(new Error('تعذر تحميل أداة ZIP. تأكد من اتصال الإنترنت ثم أعد المحاولة.'));};
        document.head.appendChild(script);
      });
      return matrixJSZipLoadPromise;
    }
    let matrixBatchFiles=[];
    let matrixBatchUploadInProgress=false;
    function matrixBatchSubjectCatalog(){
      const saved=Array.isArray(siteSettings.matrixSubjects)?siteSettings.matrixSubjects:[];
      const fromResources=resources.map(item=>String(item.subject||'').trim()).filter(Boolean);
      return [...new Set([...saved,...fromResources].map(x=>String(x).trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ar'));
    }
    function matrixBatchMeta(file){
      if(!file.__matrixMeta)file.__matrixMeta={category:'summaries',subject:'',title:file.name.replace(/\\.[^.]+$/,'')};
      file.__matrixMeta.category='summaries';
      return file.__matrixMeta;
    }
    function renderBatchFileRows(){
      const box=document.getElementById('batchFileRows');if(!box)return;
      const subjects=matrixBatchSubjectCatalog();
      if(!matrixBatchFiles.length){box.innerHTML='<div class="empty">لم يتم اختيار ملفات بعد.</div>';const count=document.getElementById('batchFileCount');if(count)count.textContent='';return;}
      box.innerHTML=matrixBatchFiles.map((file,index)=>{
        const meta=matrixBatchMeta(file);
        const duplicate=matrixBatchFiles.some((other,i)=>i!==index&&other.name===file.name&&other.size===file.size&&other.lastModified===file.lastModified)||resources.some(item=>item.file_name===file.name);
        file.__matrixDuplicate=duplicate;
        const subjectOptions='<option value="">اختر مادة من المواد المتاحة</option>'+subjects.map(subject=>'<option value="'+safeText(subject)+'" '+(meta.subject===subject?'selected':'')+'>'+safeText(subject)+'</option>').join('');
        return '<article class="batch-file-row" data-index="'+index+'" style="padding:14px;margin:10px 0;border:1px solid var(--line,#333);border-radius:14px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div class="batch-file-name" style="overflow-wrap:anywhere">'+safeText(file.name)+' <small>('+Math.max(1,Math.round(file.size/1024))+' KB)</small></div><button class="btn btn-ghost btn-small" type="button" onclick="matrixBatchRemoveFile('+index+')">إزالة الملف</button></div><div class="form-grid" style="margin-top:10px"><div><label class="field-label">المادة الموجودة</label><select class="field batch-subject-select" onchange="matrixBatchSetSubject('+index+',this.value)">'+subjectOptions+'</select></div><div><label class="field-label">اسم المادة لهذا الملف</label><input class="field batch-subject" value="'+safeText(meta.subject)+'" oninput="matrixBatchSetSubject('+index+',this.value)" placeholder="اكتب اسم المادة أو عدّله"></div><div><label class="field-label">عنوان الملف</label><input class="field batch-title" value="'+safeText(meta.title)+'" oninput="matrixBatchSetTitle('+index+',this.value)" placeholder="عنوان الملف"></div></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:9px"><button class="btn btn-ghost btn-small" type="button" onclick="window.matrixBatchAddSubjectForFile('+index+')">إضافة المادة للقائمة واستخدامها هنا</button></div><div class="hint" style="margin-top:7px">'+(duplicate&&!file.__matrixUploaded?'<span style="color:#e7ad4b">تنبيه: يوجد ملف بالاسم نفسه ضمن الاختيار أو الملفات المنشورة؛ راجع التكرار قبل الرفع.</span>':'سيُنشر هذا الملف داخل «المذاكرة والشرح» بالمادة المحددة.')+'</div><div class="hint batch-file-status" aria-live="polite">'+(file.__matrixUploaded?'الحالة: تم الرفع والنشر بنجاح':'الحالة: في انتظار المراجعة')+'</div></article>';
      }).join('');
      const count=document.getElementById('batchFileCount');
      if(count)count.textContent='تم اختيار '+matrixBatchFiles.length+' ملف. حدّد مادة كل ملف بشكل مستقل.';
    }
    function matrixBatchSetMeta(index,key,value){const file=matrixBatchFiles[index];if(!file)return;const meta=matrixBatchMeta(file);meta[key]=value;}
    function matrixBatchSetSubject(index,value){const file=matrixBatchFiles[index];if(!file)return;matrixBatchMeta(file).subject=value;const row=document.querySelector('#batchFileRows .batch-file-row[data-index="'+index+'"]');const input=row?.querySelector('.batch-subject');if(input)input.value=value;}
    function matrixBatchSetTitle(index,value){const file=matrixBatchFiles[index];if(!file)return;matrixBatchMeta(file).title=value;}
    function matrixBatchRemoveFile(index){if(matrixBatchUploadInProgress)return;const file=matrixBatchFiles[index];if(!file)return;const slot=matrixBatchSlotFiles.findIndex(item=>item===file);if(slot>=0)matrixBatchSlotFiles[slot]=null;matrixBatchRebuildFiles();renderBatchFileSlots();const count=document.getElementById('batchFileCount');if(count)count.textContent='عدد الخانات: '+matrixBatchSlotCount+' — الملفات المختارة: '+matrixBatchSlotFiles.filter(Boolean).length;}
    async function matrixBatchPersistSubjects(next){
      if(!ensureAdmin())throw new Error('يجب تسجيل الدخول بحساب الإدارة.');
      const settings={...siteSettings,matrixSubjects:[...new Set(next.map(x=>String(x||'').trim()).filter(Boolean))]};
      const {error}=await db.from('site_settings').upsert({id:true,settings},{onConflict:'id'});
      if(error)throw error;
      siteSettings=settings;renderBatchFileRows();return true;
    }
    async function matrixBatchAddSubjectForFile(index){
      if(!ensureAdmin())return;
      const file=matrixBatchFiles[index];if(!file)return;
      const name=matrixBatchMeta(file).subject.trim()||await window.matrixPrompt('اكتب اسم المادة الجديدة:');
      if(name===null||name===undefined)return;
      const clean=String(name).trim();if(!clean){showMessage('uploadMessage','اكتب اسم المادة أولًا.','error');return;}
      const current=matrixBatchSubjectCatalog();
      if(!current.some(x=>x.toLocaleLowerCase('ar')===clean.toLocaleLowerCase('ar'))){
        try{await matrixBatchPersistSubjects([...current,clean]);}
        catch(error){showMessage('uploadMessage','تعذرت إضافة المادة: '+(error.message||'خطأ غير معروف'),'error');return;}
      }
      matrixBatchMeta(file).subject=clean;renderBatchFileRows();showMessage('uploadMessage','تم حفظ المادة واختيارها لهذا الملف.');
    }
    async function matrixBatchRemoveSubject(){
      if(!ensureAdmin())return;
      const current=matrixBatchSubjectCatalog();if(!current.length){showMessage('uploadMessage','لا توجد مواد لإزالتها.','error');return;}
      const name=await window.matrixPrompt('اكتب اسم المادة التي تريد إزالتها من قائمة المواد:');if(name===null)return;
      const clean=name.trim(),exists=current.some(x=>x===clean);
      if(!exists){showMessage('uploadMessage','لم يتم العثور على المادة في القائمة.','error');return;}
      if(resources.some(item=>String(item.subject||'').trim()===clean)||examBanks.some(item=>String(item.subject||'').trim()===clean)){showMessage('uploadMessage','هذه المادة مرتبطة بمحتوى منشور. لا يمكن إزالتها قبل نقل المحتوى المرتبط بها.','error');return;}
      if(matrixBatchFiles.some(file=>matrixBatchMeta(file).subject.trim()===clean)){showMessage('uploadMessage','المادة محددة لملف في الدفعة الحالية. غيّرها أولًا.','error');return;}
      if(!await window.matrixConfirm('إزالة «'+clean+'» من قائمة المواد؟'))return;
      try{await matrixBatchPersistSubjects(current.filter(x=>x!==clean));showMessage('uploadMessage','تمت إزالة المادة من القائمة.');}
      catch(error){showMessage('uploadMessage','تعذرت إزالة المادة: '+(error.message||'خطأ غير معروف'),'error');}
    }
    let matrixBatchSlotCount=1;
    let matrixBatchSlotFiles=[null];
    function matrixBatchRebuildFiles(){
      matrixBatchFiles=matrixBatchSlotFiles.filter(Boolean);
      matrixBatchFiles.forEach(file=>{if(!file.__matrixMeta)file.__matrixMeta={category:'summaries',subject:'',title:file.name.replace(/\\.[^.]+$/,'')};});
      renderBatchFileRows();
    }
    function renderBatchFileSlots(){
      const box=document.getElementById('batchFileSlots');if(!box)return;
      box.innerHTML=Array.from({length:matrixBatchSlotCount},(_,index)=>{
        const file=matrixBatchSlotFiles[index];
        return '<div class="batch-file-row" style="padding:13px;border:1px solid var(--line,#333);border-radius:12px;background:var(--panel2,#111);margin:8px 0">'
          +'<label class="field-label" for="matrixFileSlot'+index+'">الملف رقم '+(index+1)+'</label>'
          +'<input class="field" id="matrixFileSlot'+index+'" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png" onchange="window.MATRIXBatchSlotSelection(this,'+index+')">'
          +'<div class="hint matrix-slot-name" id="matrixFileSlotName'+index+'">'+(file?'تم الاختيار: '+safeText(file.name):'Choose Your File — لم يتم اختيار ملف بعد')+'</div></div>';
      }).join('');
    }
    async function matrixBatchSetSlotCount(value){
      let next=Math.floor(Number(value));if(!Number.isFinite(next)||next<1)next=1;next=Math.min(50,next);
      if(next<matrixBatchSlotCount&&matrixBatchSlotFiles.slice(next).some(Boolean)){
        if(!await window.matrixConfirm('تقليل العدد سيزيل الملفات الموجودة في الخانات الأخيرة. هل تريد المتابعة؟')){
          const control=document.getElementById('fileSlotCount');if(control)control.value=matrixBatchSlotCount;return;
        }
      }
      matrixBatchSlotCount=next;matrixBatchSlotFiles=matrixBatchSlotFiles.slice(0,next);
      while(matrixBatchSlotFiles.length<next)matrixBatchSlotFiles.push(null);
      const control=document.getElementById('fileSlotCount');if(control)control.value=String(next);
      renderBatchFileSlots();matrixBatchRebuildFiles();
      const count=document.getElementById('batchFileCount');if(count)count.textContent='عدد الخانات: '+next+' — الملفات المختارة: '+matrixBatchSlotFiles.filter(Boolean).length;
    }
    function handleBatchSlotSelection(input,index){
      if(index<0||index>=matrixBatchSlotCount)return;
      const file=input?.files?.[0]||null;matrixBatchSlotFiles[index]=file;
      const name=document.getElementById('matrixFileSlotName'+index);
      if(name)name.textContent=file?'تم الاختيار: '+file.name:'Choose Your File — لم يتم اختيار ملف بعد';
      matrixBatchRebuildFiles();
      if(file)clearMessage('uploadMessage');else if(!matrixBatchFiles.length)showMessage('uploadMessage','لم يتم اختيار ملفات بعد.','error');
      const count=document.getElementById('batchFileCount');if(count)count.textContent='عدد الخانات: '+matrixBatchSlotCount+' — الملفات المختارة: '+matrixBatchSlotFiles.filter(Boolean).length;
    }
    function handleBatchFileSelection(input){
      matrixBatchSlotFiles=Array.from(input?.files||[]).slice(0,50);matrixBatchSlotCount=Math.max(1,matrixBatchSlotFiles.length);
      while(matrixBatchSlotFiles.length<matrixBatchSlotCount)matrixBatchSlotFiles.push(null);
      const control=document.getElementById('fileSlotCount');if(control)control.value=String(matrixBatchSlotCount);
      renderBatchFileSlots();matrixBatchRebuildFiles();
      if(!matrixBatchFiles.length)showMessage('uploadMessage','لم يتم اختيار ملفات.','error');else clearMessage('uploadMessage');
    }
    async function uploadResource(){
      if(matrixBatchUploadInProgress)return;
      if(!ensureAdmin())return;
      clearMessage('uploadMessage');
      const files=matrixBatchFiles.slice();
      if(!files.length){showMessage('uploadMessage','اختر ملفًا واحدًا على الأقل.','error');return;}
      const oversized=files.filter(file=>file.size>50*1024*1024);
      if(oversized.length){showMessage('uploadMessage','توجد ملفات أكبر من 50 ميجابايت: '+oversized.map(file=>file.name).join('، '),'error');return;}
      const pendingFiles=files.filter(file=>!file.__matrixUploaded);
      if(!pendingFiles.length){showMessage('uploadMessage','تم رفع جميع الملفات الموجودة في القائمة بالفعل.','error');return;}
      const records=pendingFiles.map(file=>({file,...matrixBatchMeta(file),index:files.indexOf(file)}));
      if(records.some(item=>!String(item.subject||'').trim()||!String(item.title||'').trim())){showMessage('uploadMessage','أكمل المادة وعنوان كل ملف قبل الرفع.','error');return;}
      const duplicate=records.filter(item=>item.file.__matrixDuplicate&&!item.file.__matrixUploaded);
      if(duplicate.length&&!await window.matrixConfirm('يوجد '+duplicate.length+' ملف يحتمل أنه مكرر. هل تريد المتابعة بعد مراجعة القائمة؟'))return;
      const btn=document.getElementById('uploadButton'),progress=document.getElementById('fileUploadProgress'),bar=progress?.querySelector('span');
      if(!btn||!progress||!bar){showMessage('uploadMessage','واجهة الرفع غير مكتملة. حدّث الصفحة وأعد المحاولة.','error');return;}
      matrixBatchUploadInProgress=true;btn.disabled=true;btn.textContent='جارٍ رفع الملفات...';progress.classList.add('show');bar.style.width='0%';
      const results=[];
      try{
        for(let index=0;index<records.length;index++){
          const item=records[index],row=document.querySelector('#batchFileRows .batch-file-row[data-index="'+item.index+'"]'),status=row?.querySelector('.batch-file-status');
          if(status)status.textContent='الحالة: جارٍ الرفع...';
          const token=window.crypto?.randomUUID?crypto.randomUUID():'f'+Math.random().toString(36).slice(2);
          const path=currentUser.id+'/'+Date.now()+'_'+index+'_'+token+'_'+safeFileName(item.file.name);
          try{
            const uploaded=await db.storage.from('matrix-files').upload(path,item.file,{cacheControl:'3600',upsert:false,contentType:item.file.type||'application/octet-stream'});
            if(uploaded.error)throw uploaded.error;
            const {data:publicData}=db.storage.from('matrix-files').getPublicUrl(path);
            const inserted=await db.from('materials').insert({title:item.title,subject:item.subject,category:'summaries',description:document.getElementById('fileDescription')?.value.trim()||'',file_name:item.file.name,storage_path:path,file_url:publicData.publicUrl,created_by:currentUser.id});
            if(inserted.error){await db.storage.from('matrix-files').remove([path]);throw inserted.error;}
            results.push({ok:true,name:item.file.name,index:item.index});item.file.__matrixUploaded=true;
            if(status)status.textContent='الحالة: تم الرفع والنشر بنجاح';
          }catch(error){
            console.error('MATRIX batch upload failed:',item.file.name,error);
            results.push({ok:false,name:item.file.name,index:item.index,error:error.message||'خطأ غير معروف'});
            if(status)status.textContent='الحالة: فشل الرفع — '+(error.message||'خطأ غير معروف');
          }
          bar.style.width=Math.round(((index+1)/records.length)*100)+'%';
          showMessage('uploadMessage','تمت معالجة '+(index+1)+' من '+records.length+' ملفات. نجح '+results.filter(x=>x.ok).length+'، فشل '+results.filter(x=>!x.ok).length+'.');
        }
        const succeeded=results.filter(x=>x.ok),failed=results.filter(x=>!x.ok);
        const report=document.getElementById('uploadMessage');
        if(report)report.innerHTML='<div class="batch-upload-report"><strong>نتيجة الرفع: '+succeeded.length+' من '+records.length+' نجحوا.</strong>'+(succeeded.length?'<p>تم نشر: '+succeeded.map(x=>safeText(x.name)).join('، ')+'</p>':'')+(failed.length?'<p class="error-msg">لم يتم رفع: '+failed.map(x=>safeText(x.name)+' — '+safeText(x.error)).join('<br>')+'</p>':'')+'</div>';
        if(succeeded.length){await loadPublicContent();await renderManage();}
        if(matrixBatchFiles.length&&matrixBatchFiles.every(file=>file.__matrixUploaded)){const legacy=document.getElementById('fileUpload');if(legacy)legacy.value='';matrixBatchFiles=[];matrixBatchSlotFiles=Array.from({length:matrixBatchSlotCount},()=>null);renderBatchFileSlots();renderBatchFileRows();document.getElementById('fileDescription').value='';}else if(succeeded.length){renderBatchFileRows();}
      }finally{
        matrixBatchUploadInProgress=false;btn.disabled=false;btn.textContent='رفع ونشر الملفات المحددة';
        window.setTimeout(()=>{progress.classList.remove('show');bar.style.width='0'},700);
      }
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
    async function uploadExam(){
      if(!ensureAdmin())return;clearMessage('examMessage');const subject=document.getElementById('examSubject').value.trim(),title=document.getElementById('examTitle').value.trim(),type=document.getElementById('examUploadType').value,button=document.getElementById('publishExamButton');
      if(!subject||!title){showMessage('examMessage','أدخل اسم المادة واسم الامتحان.','error');return;}
      button.disabled=true;button.textContent='جارٍ تجهيز الامتحان...';let uploadedPaths=[];
      try{
        if(type==='json'){
          const file=document.getElementById('examJsonFile').files[0];if(!file)throw new Error('اختر ملف JSON أولًا.');if(file.size>8*1024*1024)throw new Error('حجم ملف JSON أكبر من 8 ميجابايت.');const raw=JSON.parse(await file.text());const questions=validateQuestions(raw);const {error}=await db.from('exams').insert({subject,title,questions,question_count:questions.length,exam_type:'json',created_by:currentUser.id});if(error)throw error;
          document.getElementById('examJsonFile').value='';showMessage('examMessage',`تم نشر الامتحان بنجاح — ${questions.length} سؤال.`);
        }else if(type==='link'){
          const rawUrl=document.getElementById('examExternalUrl').value.trim();if(!rawUrl)throw new Error('الصق رابط الامتحان أولًا.');const parsed=new URL(rawUrl);if(!['https:','http:'].includes(parsed.protocol))throw new Error('رابط الامتحان يجب أن يبدأ بـ https:// أو http://');
          const {error}=await db.from('exams').insert({subject,title,questions:[],exam_type:'link',html_url:parsed.href,html_assets:[],created_by:currentUser.id});if(error)throw error;
          document.getElementById('examExternalUrl').value='';showMessage('examMessage','تم نشر رابط الامتحان بنجاح. سيظهر للطلاب في قسم الامتحانات.');
        }else{
          const examId=(window.crypto?.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random().toString(16).slice(2)}`),base=`interactive-exams/${examId}/`,bucket=db.storage.from('matrix-files');let entryPath='',assets=[];
          if(type==='html'){
            const file=document.getElementById('examHtmlFile').files[0];if(!file||!file.name.toLowerCase().endsWith('.html'))throw new Error('اختر ملف HTML صحيحًا.');if(file.size>20*1024*1024)throw new Error('حجم ملف HTML أكبر من 20 ميجابايت.');
            entryPath=base+'index.html';const up=await bucket.upload(entryPath,file,{cacheControl:'3600',upsert:false,contentType:'text/html'});if(up.error)throw up.error;uploadedPaths.push(entryPath);assets=[entryPath];
          }else{
            const zipFile=document.getElementById('examZipFile').files[0];if(!zipFile||!zipFile.name.toLowerCase().endsWith('.zip'))throw new Error('اختر ملف ZIP صحيحًا.');if(zipFile.size>30*1024*1024)throw new Error('حجم ملف ZIP أكبر من 30 ميجابايت.');await ensureMatrixJSZip();if(!window.JSZip)throw new Error('تعذر تحميل أداة فك ZIP. تأكد من اتصال الإنترنت ثم أعد المحاولة.');
            const archive=await JSZip.loadAsync(zipFile);const files=Object.values(archive.files).filter(f=>!f.dir);if(!files.length||files.length>500)throw new Error('ملف ZIP فارغ أو يحتوي على أكثر من 500 ملف.');
            const htmlFiles=files.filter(f=>f.name.split('/').pop().toLowerCase()==='index.html');if(!htmlFiles.length)throw new Error('لم أجد ملف index.html داخل ZIP.');const entry=htmlFiles.find(f=>f.name.split('/').length===1)||htmlFiles[0];const entryName=cleanExamPath(entry.name);entryPath=base+entryName;
            const archivePaths=new Set();const normalizedFiles=files.map(file=>{const rel=cleanExamPath(file.name),key=rel.normalize('NFC').toLocaleLowerCase('en-US');if(archivePaths.has(key))throw new Error('ملف ZIP يحتوي على مسارات مكررة أو متعارضة.');archivePaths.add(key);return {file,rel};});let total=0;for(const entry of normalizedFiles){const f=entry.file,rel=entry.rel;const blob=await f.async('blob');total+=blob.size;if(total>100*1024*1024)throw new Error('حجم الملفات بعد فك الضغط تجاوز 100 ميجابايت.');if(blob.size>25*1024*1024)throw new Error('يوجد ملف داخل ZIP أكبر من 25 ميجابايت.');const path=base+rel;const ext=rel.split('.').pop().toLowerCase();const mime=({html:'text/html',htm:'text/html',css:'text/css',js:'application/javascript',json:'application/json',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',svg:'image/svg+xml',webp:'image/webp',woff:'font/woff',woff2:'font/woff2',ttf:'font/ttf',mp3:'audio/mpeg',mp4:'video/mp4'})[ext]||'application/octet-stream';const up=await bucket.upload(path,blob,{cacheControl:'3600',upsert:false,contentType:mime});if(up.error)throw up.error;uploadedPaths.push(path);assets.push(path);}
          }
          const {data:publicData}=bucket.getPublicUrl(entryPath);const record={subject,title,questions:[],exam_type:'html',html_path:entryPath,html_url:publicData.publicUrl,html_assets:assets,created_by:currentUser.id};const inserted=await db.from('exams').insert(record);if(inserted.error)throw inserted.error;
          document.getElementById('examHtmlFile').value='';document.getElementById('examZipFile').value='';showMessage('examMessage','تم رفع ونشر الامتحان التفاعلي. افتحه من قسم الامتحانات لمراجعته.');
        }
        document.getElementById('examTitle').value='';await loadPublicContent();await renderManage();
      }catch(error){if(uploadedPaths.length){const cleanup=await db.storage.from('matrix-files').remove(uploadedPaths);if(cleanup.error)console.warn('تعذر تنظيف الملفات المؤقتة',cleanup.error);}console.error(error);showMessage('examMessage','تعذر نشر الامتحان: '+(error.message||'خطأ غير معروف'),'error');}
      finally{button.disabled=false;button.textContent='نشر الامتحان';}
    }
    let manageSelectedCategory='',manageSearchQuery='';
    function getManageItems(){
      const files=resources.map(x=>({kind:'file',id:x.id,title:x.title,subject:x.subject,category:x.category,categoryLabel:x.file_name==='matrix_collection_v1'?'تجميعة اختبارات':categoryLabel(x.category),collection:x.file_name==='matrix_collection_v1'}));
      const exams=examBanks.map(x=>({kind:'exam',id:x.id,title:x.title,subject:x.subject,category:'exams',categoryLabel:'امتحان تفاعلي',collection:false}));
      return [...files,...exams];
    }
    function renderManage(){
      const area=document.getElementById('manageArea');if(!area)return;
      if(!isAdmin){area.innerHTML='<div class="empty">سجّل الدخول كمدير لعرض المحتوى.</div>';return;}
      const all=getManageItems();
      const query=manageSearchQuery.trim().toLowerCase();
      if(query){
        const filtered=all.filter(x=>[x.title,x.subject,x.categoryLabel].some(v=>String(v||'').toLowerCase().includes(query)));
        area.innerHTML='<div class="manage-hub-head"><div><strong>نتائج البحث</strong><small>'+filtered.length+' نتيجة</small></div><button class="btn btn-ghost btn-small" onclick="clearManageSearch()">مسح البحث</button></div><input class="field" id="manageSearch" type="search" value="'+safeText(manageSearchQuery)+'" placeholder="اسم الملف أو المادة..." oninput="renderManageSearch(this.value)">'+renderManageRows(filtered);
        return;
      }
      if(manageSelectedCategory){
        const meta=getMatrixCategories().find(item=>item.key===manageSelectedCategory)||getMatrixCategories()[0];
        const filtered=all.filter(x=>x.category===manageSelectedCategory);
        area.innerHTML='<div class="manage-hub-head"><div class="manage-hub-title"><span class="manage-hub-icon">'+meta.icon+'</span><div><strong>'+safeText(meta.label)+'</strong><small>'+filtered.length+' عنصر داخل القسم</small></div></div><button class="btn btn-ghost btn-small" onclick="manageSelectedCategory=\'\';renderManage()">← كل الأقسام</button></div><label class="field-label" for="manageSearch">ابحث داخل المحتوى</label><input class="field" id="manageSearch" type="search" placeholder="اسم الملف أو المادة..." oninput="renderManageSearch(this.value)">'+renderManageRows(filtered);
        return;
      }
      const categories=getMatrixCategories();
      area.innerHTML='<div class="manage-hub-head"><div class="manage-hub-intro"><strong>إدارة المحتوى</strong><p>اختار القسم من الأيقونات، وأضف أقسامًا جديدة أو غيّر الاسم والأيقونة. كل قسم يفتح محتواه مباشرة.</p></div><button class="btn btn-red btn-small" onclick="openMatrixCategoryEditor()">＋ إضافة قسم</button></div><label class="field-label" for="manageSearch">بحث سريع في كل المحتوى</label><input class="field" id="manageSearch" type="search" placeholder="اكتب اسم الملف أو المادة..." oninput="renderManageSearch(this.value)"><div class="manage-category-grid">'+categories.map(meta=>{const key=meta.key,count=all.filter(x=>x.category===key).length;return '<article class="manage-category-card"><button class="manage-category-open" type="button" onclick="openManageCategory(\''+key+'\')"><span class="manage-category-icon">'+safeText(meta.icon||'✨')+'</span><strong>'+safeText(meta.label)+'</strong><small>'+safeText(meta.description||'')+'</small><span class="manage-category-count">'+count+' عنصر'+(meta.visible===false?' • مخفي':'')+'</span></button><div class="manage-category-actions"><button class="btn btn-ghost btn-small" onclick="openMatrixCategoryEditor(\''+key+'\')">تعديل</button><button class="btn btn-ghost btn-small" onclick="'+(meta.core?'toggleMatrixCategoryVisibility':'deleteMatrixCategory')+'(\''+key+'\')">'+(meta.core?(meta.visible===false?'إظهار للطلاب':'إخفاء'):'حذف القسم')+'</button></div></article>';}).join('')+'</div><div class="manage-hub-foot">حذف القسم المخصص لا يحذف ملفاته؛ انقل المحتوى أولًا إلى قسم آخر. الأقسام الأساسية يمكن إخفاؤها وإظهارها دون فقد بياناتها.</div>';
    }
    function renderManageRows(items){
      if(!items.length)return '<div class="empty"><strong>القسم فارغ حاليًا</strong>يمكنك إضافة محتوى جديد من تبويب الإضافة المناسب.</div>';
      return '<div class="manage-items-list">'+items.map(x=>'<article class="manage-row"><div class="manage-row-copy"><strong>'+safeText(x.title)+'</strong><small>'+safeText(x.subject||'بدون مادة')+' • '+safeText(x.categoryLabel)+'</small></div><div class="manage-row-actions"><button class="btn btn-ghost btn-small" onclick="openMatrixEdit(\''+x.kind+'\',\''+safeText(x.id)+'\')">تعديل البيانات</button>'+(x.collection?'<button class="btn btn-ghost btn-small" onclick="editCollection(\''+safeText(x.id)+'\')">تعديل الرسالة</button>':'')+'<button class="btn btn-ghost btn-small" onclick="deleteContent(\''+x.kind+'\',\''+safeText(x.id)+'\')">حذف</button></div></article>').join('')+'</div>';
    }
    function openManageCategory(category){manageSelectedCategory=category;renderManage();}
    function renderManageSearch(query){manageSearchQuery=String(query||'');manageSelectedCategory='';renderManage();}
    function clearManageSearch(){manageSearchQuery='';renderManage();}
    async function editManagedContent(kind,id){
      if(!ensureAdmin())return;
      const item=kind==='file'?resources.find(x=>x.id===id):examBanks.find(x=>x.id===id);
      if(!item)return;
      const title=await window.matrixPrompt('عنوان المحتوى:',item.title||'');if(title===null)return;
      const subject=await window.matrixPrompt('اسم المادة:',item.subject||'');if(subject===null)return;
      const patch={title:title.trim(),subject:subject.trim()};
      if(kind==='file'){
        const description=await window.matrixPrompt('الوصف:',item.description||'');if(description===null)return;
        patch.description=description.trim();
      }
      if(!patch.title||!patch.subject){window.matrixAlert('العنوان واسم المادة مطلوبان.');return;}
      try{
        const table=kind==='file'?'materials':'exams';
        const {error}=await db.from(table).update(patch).eq('id',id);
        if(error)throw error;
        await loadPublicContent();await renderManage();
        window.matrixAlert('تم حفظ تعديل المحتوى.');
      }catch(error){window.matrixAlert('تعذر تعديل المحتوى: '+(error.message||'حاول مرة أخرى.'));}
    }
    async function deleteResource(id){if(!ensureAdmin())return;await deleteContent('file',id);}
    async function deleteContent(kind,id){
      if(!ensureAdmin()||!await window.matrixConfirm('تأكيد حذف المحتوى؟'))return;
      try{
        if(kind==='file'){const item=resources.find(x=>x.id===id);const {error}=await db.from('materials').delete().eq('id',id);if(error)throw error;if(item?.storage_path){const removed=await db.storage.from('matrix-files').remove([item.storage_path]);if(removed.error)console.warn(removed.error);}}
        else{const exam=examBanks.find(x=>x.id===id);const {error}=await db.from('exams').delete().eq('id',id);if(error)throw error;if(exam?.exam_type==='html'){const paths=Array.isArray(exam.html_assets)?exam.html_assets:(exam.html_path?[exam.html_path]:[]);if(paths.length){const removed=await db.storage.from('matrix-files').remove(paths);if(removed.error)console.warn('تعذر حذف بعض ملفات الامتحان',removed.error);}}}
        await loadPublicContent();await renderManage();
      }catch(error){window.matrixAlert('تعذر حذف المحتوى: '+error.message);}
    }
    function openHtmlExam(id){const exam=examBanks.find(x=>x.id===id);if(!exam?.html_url){window.matrixAlert('رابط الامتحان غير متاح.');return;}try{const url=new URL(exam.html_url);if(!['https:','http:'].includes(url.protocol))throw new Error('invalid protocol');const link=document.createElement('a');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.setAttribute('aria-label','فتح امتحان '+(exam.title||'')+' في تبويب جديد');document.body.appendChild(link);link.click();link.remove();}catch{window.matrixAlert('رابط الامتحان غير صالح.');}}     function stopMatrixExamTimer(){
       if(examTimerInterval){clearInterval(examTimerInterval);examTimerInterval=null;}
       stopMatrixQuestionClock();
     }
     function updateMatrixExamTimer(){
       const node=document.getElementById('examTimeRemaining');if(!node)return;
       if(!examExpiresAt){node.textContent='بدون حد زمني';return;}
       const remain=Math.max(0,examExpiresAt-Date.now()),seconds=Math.floor(remain/1000);
       const hours=Math.floor(seconds/3600),minutes=Math.floor(seconds%3600/60),remainingSeconds=seconds%60;node.textContent='الوقت المتبقي '+String(hours).padStart(2,'0')+':'+String(minutes).padStart(2,'0')+':'+String(remainingSeconds).padStart(2,'0');
       if(remain<=0&&!examSubmitted){stopMatrixExamTimer();void submitExam(true);}
     }
     function startMatrixExamTimer(){
       stopMatrixExamTimer();updateMatrixExamTimer();
       if(examExpiresAt&&!examSubmitted)examTimerInterval=setInterval(updateMatrixExamTimer,1000);
     }
     const MATRIX_PENDING_EXAM_KEY='matrix-pending-exam-v1';
    function rememberPendingMatrixExam(id){
      const value=String(id||'').trim();if(!value)return;
      pendingMatrixExamId=value;pendingMatrixExamSavedAt=Date.now();
      try{sessionStorage.setItem(MATRIX_PENDING_EXAM_KEY,JSON.stringify({id:value,savedAt:pendingMatrixExamSavedAt}));}catch(_){}
    }
    function readPendingMatrixExam(){
      if(pendingMatrixExamId){
        if(pendingMatrixExamSavedAt&&Date.now()-pendingMatrixExamSavedAt<=30*60*1000)return pendingMatrixExamId;
        clearPendingMatrixExam();return '';
      }
      try{
        const raw=sessionStorage.getItem(MATRIX_PENDING_EXAM_KEY);if(!raw)return '';
        const record=JSON.parse(raw),savedAt=Number(record?.savedAt),id=String(record?.id||'').trim();
        if(!id||!Number.isFinite(savedAt)||Date.now()-savedAt>30*60*1000||Date.now()<savedAt){sessionStorage.removeItem(MATRIX_PENDING_EXAM_KEY);return '';}
        pendingMatrixExamId=id;pendingMatrixExamSavedAt=savedAt;
      }catch(_){}
      return pendingMatrixExamId||'';
    }
    function clearPendingMatrixExam(){
      pendingMatrixExamId=null;pendingMatrixExamSavedAt=0;
      try{sessionStorage.removeItem(MATRIX_PENDING_EXAM_KEY);}catch(_){}
    }
    async function resumePendingMatrixExam(){
      if(matrixExamLaunchInProgress||!currentUser||!['student','admin'].includes(currentRole)||!matrixPresenceVerified)return false;
      const id=readPendingMatrixExam();
      if(!id||!examBanks.some(exam=>String(exam.id)===id))return false;
      clearPendingMatrixExam();
      matrixExamLaunchInProgress=true;
      try{
        const authOverlay=document.getElementById('studentAuthOverlay');
        if(authOverlay?.classList.contains('show'))await closeOverlay('studentAuthOverlay',true);
        await startExam(id);
        return true;
      }finally{matrixExamLaunchInProgress=false;}
    }
    async function startExam(id,selection=null){
       if(examAbandonPromise&&!(await examAbandonPromise))return;
       if(!currentUser||!['student','admin'].includes(currentRole)||!matrixPresenceVerified){rememberPendingMatrixExam(id);openStudentAuth();return;}
       const exam=examBanks.find(x=>x.id===id);if(!exam||!db)return;
       if(!selection){await openMatrixExamSetup(id);return;}
       stopMatrixExamTimer();activeExam={...exam,questions:[]};examAnswers=[];examIndex=0;examDisplayMode=selection.mode==='all'?'all':'single';examRevealOnAnswer=selection.mode==='all'&&selection.revealOnAnswer===true;matrixExamLockedAnswers=[];matrixExamInlineFeedback=[];examSubmitted=false;activeExamResult=null;
       examAttemptId=null;examAttemptType='full';examExpiresAt=null;examAllowWrongRetry=false;examStartedAt=Date.now();matrixQuestionResumeDeadline=0;
       showMatrixOverlay('examOverlay');const box=document.getElementById('examRunner');box.innerHTML='<div class="empty"><strong>جارٍ تجهيز الامتحان</strong>يتم إنشاء جلسة آمنة وحساب الوقت والمحاولات...</div>';
       try{
         const {data,error}=await db.functions.invoke('matrix-exams',{body:{action:'get',exam_id:id,chapter:selection.chapter||null}});
         if(error)throw error;
         if(!data?.exam||!Array.isArray(data.questions)||!data.attempt_id)throw new Error(data?.error||'تعذر تحميل جلسة الامتحان.');
         activeExam={...exam,...data.exam,questions:data.questions,chapter_key:data.chapter_key||'',chapter_label:data.chapter_label||''};
         examAttemptId=data.attempt_id;examAttemptType=data.attempt_type||'full';examExpiresAt=data.expires_at?new Date(data.expires_at).getTime():null;
         examAllowWrongRetry=data.exam.allow_wrong_retry===true;
         examAnswers=Array(data.questions.length).fill(null);matrixExamLockedAnswers=Array(data.questions.length).fill(false);matrixExamInlineFeedback=Array(data.questions.length).fill(null);examIndex=0;examStartedAt=data.started_at?new Date(data.started_at).getTime():Date.now();
         const savedProgress=readMatrixExamProgress();
         if(savedProgress){pendingExamProgress=savedProgress;renderMatrixExamResumeChoice(savedProgress);}
         else{pendingExamProgress=null;renderExamQuestion();if(examDisplayMode==='single')startMatrixExamTimer();}
       }catch(error){stopMatrixExamTimer();box.innerHTML='<div class="empty"><strong>تعذر فتح الامتحان</strong>'+safeText(error.message||'حاول مرة أخرى.')+'</div>';}
     }
const MATRIX_BARON_EXAM_ID='a21d3dfa-21af-4a00-bde9-a0d11295dd63';
function renderMatrixBaronFullSheet(){
 const box=document.getElementById('examRunner'),questions=activeExam?.questions||[];
 if(!box||!questions.length)return;
 const answered=examAnswers.filter(value=>value!==null).length,total=questions.length;
 let html='<div class="matrix-baron-sheet">';
 html+='<div class="matrix-baron-toolbar"><div><strong>امتحان البارون الشامل</strong><small>'+safeText(activeExam.subject||'')+' · '+total+' سؤال</small></div><div class="matrix-baron-timer" id="examTimeRemaining">جارٍ حساب الوقت...</div></div>';
 html+='<div class="matrix-baron-progress"><span id="matrixBaronAnswered">'+answered+'</span> / '+total+' تمت الإجابة <div class="matrix-baron-progress-track"><i id="matrixBaronProgressFill" style="width:'+Math.round(answered/total*100)+'%"></i></div></div>';
 let chapter='';
 questions.forEach(function(question,index){
  const chapterName=String(question.chapter||('الفصل '+(Math.floor(index/60)+1)));
  if(chapterName!==chapter){chapter=chapterName;html+='<div class="matrix-baron-chapter">'+safeText(chapterName)+'</div>';}
  const opts=Array.isArray(question.options)?question.options:[];
  const typeLabel=String(question.type||question.questionType||'').toLowerCase()==='true_false'?'صح أو خطأ':'اختيار من متعدد';
  html+='<article class="matrix-baron-question" data-matrix-baron-question="'+index+'"><div class="matrix-baron-question-heading"><span>السؤال '+(index+1)+'</span><small>'+typeLabel+'</small></div><h3>'+safeText(question.question||'')+'</h3><div class="matrix-baron-options">';
  opts.forEach(function(option,optionIndex){
   const selected=examAnswers[index]===optionIndex;
   html+='<button type="button" class="matrix-baron-option'+(selected?' selected':'')+'" data-matrix-baron-choice="'+optionIndex+'" aria-pressed="'+(selected?'true':'false')+'" onclick="chooseMatrixBaronFullSheetAnswer('+index+','+optionIndex+')"><span class="matrix-baron-option-mark">'+String.fromCharCode(65+optionIndex)+'</span><span>'+safeText(option)+'</span></button>';
  });
  html+='</div><div class="exam-controls" style="margin-top:10px"><button type="button" class="btn btn-ghost btn-small" onclick="requestMatrixExamHint('+index+')">✦ تلميح ذكي من MATRIX AI</button></div><div id="matrixExamHint'+index+'" aria-live="polite"></div></article>';
 });
 html+='<div class="matrix-baron-submit"><p>راجع إجاباتك ثم سلّم الامتحان لحفظ النتيجة في سجلّك.</p><button type="button" class="btn btn-red" onclick="submitExam()">تسليم الامتحان وتصحيحه</button></div></div>';
 box.innerHTML=html;updateMatrixExamTimer();
}
function chooseMatrixBaronFullSheetAnswer(questionIndex,optionIndex){
 if(examSubmitted||!activeExam||activeExam.id!==MATRIX_BARON_EXAM_ID)return;
 const question=activeExam.questions[questionIndex];
 if(!question||!Array.isArray(question.options)||!Number.isInteger(optionIndex)||optionIndex<0||optionIndex>=question.options.length)return;
 examAnswers[questionIndex]=optionIndex;
 void requestMatrixExamAnswerFeedback(questionIndex,optionIndex);
 const card=document.querySelector('[data-matrix-baron-question="'+questionIndex+'"]');
 if(card)card.querySelectorAll('[data-matrix-baron-choice]').forEach(function(button){
  const selected=Number(button.getAttribute('data-matrix-baron-choice'))===optionIndex;
  button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',selected?'true':'false');
 });
 const answered=examAnswers.filter(value=>value!==null).length,total=examAnswers.length;
 const count=document.getElementById('matrixBaronAnswered'),fill=document.getElementById('matrixBaronProgressFill');
 if(count)count.textContent=String(answered);
 if(fill)fill.style.width=Math.round(answered/Math.max(1,total)*100)+'%';
}
function matrixExamProgressKey(){
 if(!currentUser?.id||!activeExam?.id||!examAttemptId)return '';
 return 'matrix-exam-progress-v1:'+currentUser.id+':'+activeExam.id+':'+examAttemptId;
}
function saveMatrixExamProgress(){
 if(!activeExam||!examAttemptId||examSubmitted)return;
 const key=matrixExamProgressKey();if(!key)return;
 try{localStorage.setItem(key,JSON.stringify({answers:examAnswers.map(value=>Number.isInteger(value)?value:null),index:examIndex,displayMode:examDisplayMode==='all'?'all':'single',revealOnAnswer:examRevealOnAnswer,lockedAnswers:matrixExamLockedAnswers,inlineFeedback:matrixExamInlineFeedback,questionDeadline:examDisplayMode==='single'?matrixQuestionDeadline:0,savedAt:Date.now()}));}catch(error){console.warn('تعذر حفظ تقدم الامتحان محليًا:',error);}
}
function readMatrixExamProgress(){
 const key=matrixExamProgressKey();if(!key)return null;
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'null');
  if(!saved||!Array.isArray(saved.answers)||saved.answers.length!==(activeExam?.questions||[]).length)return null;
  const valid=saved.answers.every((value,index)=>value===null||(Number.isInteger(value)&&value>=0&&value<(activeExam.questions[index]?.options||[]).length));
  if(!valid)return null;
  return {answers:saved.answers,index:Math.max(0,Math.min(saved.answers.length-1,Number(saved.index)||0)),displayMode:saved.displayMode==='all'?'all':'single',revealOnAnswer:saved.revealOnAnswer===true,lockedAnswers:Array.isArray(saved.lockedAnswers)?saved.lockedAnswers.map(Boolean):[],inlineFeedback:Array.isArray(saved.inlineFeedback)?saved.inlineFeedback:[],questionDeadline:Number(saved.questionDeadline)||0,savedAt:Number(saved.savedAt)||0};
 }catch(error){return null;}
}
function clearMatrixExamProgress(){
 const key=matrixExamProgressKey();if(!key)return;
 try{localStorage.removeItem(key);}catch(error){console.warn('تعذر مسح تقدم الامتحان:',error);}
}
function renderMatrixExamResumeChoice(saved){
 const box=document.getElementById('examRunner');if(!box)return;
 const answered=saved.answers.filter(value=>value!==null).length,total=saved.answers.length;
 const savedAt=saved.savedAt?new Date(saved.savedAt).toLocaleString('ar-EG'):'';
 box.innerHTML='<div class="empty"><strong>لقينا تقدمًا محفوظًا للامتحان</strong><p>أجبت عن '+answered+' من '+total+' سؤالًا.'+(savedAt?'<br>آخر حفظ: '+safeText(savedAt):'')+'</p><p>تقدر تكمل من مكانك أو تبدأ المحاولة من الأول.</p><div class="exam-controls"><button class="btn btn-red" type="button" onclick="resumeMatrixExamProgress()">استكمال الامتحان</button><button class="btn btn-ghost" type="button" onclick="restartMatrixExamProgress()">إعادة من البداية</button></div></div>';
}
function resumeMatrixExamProgress(){
 if(!pendingExamProgress||!activeExam)return;
 examAnswers=pendingExamProgress.answers.slice();examIndex=pendingExamProgress.index;examDisplayMode=pendingExamProgress.displayMode;examRevealOnAnswer=examDisplayMode==='all'&&pendingExamProgress.revealOnAnswer===true;matrixExamLockedAnswers=examAnswers.map((value,index)=>value!==null&&(pendingExamProgress.lockedAnswers[index]===true||examRevealOnAnswer));matrixExamInlineFeedback=Array.isArray(pendingExamProgress.inlineFeedback)?pendingExamProgress.inlineFeedback.slice():Array(examAnswers.length).fill(null);
 if(examDisplayMode==='single'&&examAnswers[examIndex]!==null){const firstUnanswered=examAnswers.findIndex(value=>value===null);if(firstUnanswered>=0)examIndex=firstUnanswered;else{pendingExamProgress=null;matrixQuestionResumeDeadline=0;void submitExam(true);return;}}
 matrixQuestionResumeDeadline=examDisplayMode==='single'?pendingExamProgress.questionDeadline:0;pendingExamProgress=null;
 renderExamQuestion();startMatrixExamTimer();saveMatrixExamProgress();
}
async function restartMatrixExamProgress(){
 if(!activeExam||!examAttemptId)return;
 const box=document.getElementById('examRunner');if(box)box.innerHTML='<div class="empty"><strong>جارٍ بدء محاولة جديدة</strong>نحفظ اختيارك ونجهز الامتحان من البداية...</div>';
 try{
  const oldAttemptId=examAttemptId;
  const abandoned=await db.functions.invoke('matrix-exams',{body:{action:'abandon',exam_id:activeExam.id,attempt_id:oldAttemptId}});
  if(abandoned.error)throw abandoned.error;
  clearMatrixExamProgress();pendingExamProgress=null;
  const next=await db.functions.invoke('matrix-exams',{body:{action:'get',exam_id:activeExam.id}});
  if(next.error)throw next.error;if(!next.data?.attempt_id||!Array.isArray(next.data.questions))throw new Error(next.data?.error||'تعذر إنشاء محاولة جديدة.');
  activeExam={...activeExam,...next.data.exam,questions:next.data.questions};examAttemptId=next.data.attempt_id;examAttemptType=next.data.attempt_type||'full';
  examExpiresAt=next.data.expires_at?new Date(next.data.expires_at).getTime():null;examAllowWrongRetry=next.data.exam.allow_wrong_retry===true;
  examAnswers=Array(next.data.questions.length).fill(null);matrixExamLockedAnswers=Array(next.data.questions.length).fill(false);matrixExamInlineFeedback=Array(next.data.questions.length).fill(null);examRevealOnAnswer=false;examIndex=0;examSubmitted=false;activeExamResult=null;examStartedAt=next.data.started_at?new Date(next.data.started_at).getTime():Date.now();examDisplayMode='single';
  renderExamQuestion();startMatrixExamTimer();saveMatrixExamProgress();
 }catch(error){if(box)box.innerHTML='<div class="empty"><strong>تعذر بدء محاولة جديدة</strong>'+safeText(error.message||'حاول مرة أخرى.')+'<div class="exam-controls"><button class="btn btn-ghost" onclick="renderMatrixExamResumeChoice(pendingExamProgress)">العودة</button></div></div>';}
 saveMatrixExamProgress();
}
function showMatrixExamFeedbackToast(kind,title,message,autoHideMs=60000){
 if(!window.MATRIXNotify)return;
 const type=kind==='wrong'?'error':kind==='hint'?'hint':'success';
 window.MATRIXNotify(message,type,{kind:type,title,duration:autoHideMs,pin:false,channel:'exam',icon:kind==='wrong'?'!':kind==='hint'?'✦':'✓'});
}
function showMatrixExamCelebration(kind='correct'){const el=document.createElement('div');el.className='matrix-exam-celebration';el.setAttribute('aria-hidden','true');el.textContent=kind==='correct'?'🎉 ✨ 🥳 👏':'💪 🌟 😅';document.body.appendChild(el);setTimeout(()=>el.remove(),1250);}
async function requestMatrixExamAnswerFeedback(questionIndex,optionIndex,autoHideMs=60000){if(!activeExam||!examAttemptId||!db)return null;const sequence=++matrixExamFeedbackSequence;showMatrixExamFeedbackToast('hint','جارٍ التحقق من إجابتك','لحظة واحدة...',autoHideMs);try{const {data,error}=await db.functions.invoke('matrix-exams',{body:{action:'answer-feedback',exam_id:activeExam.id,attempt_id:examAttemptId,question_index:questionIndex,answer_index:optionIndex}});if(error)throw error;if(sequence!==matrixExamFeedbackSequence)return null;if(!data||typeof data.is_correct!=='boolean')throw new Error(data?.error||'تعذر تصحيح الإجابة الآن.');if(data.is_correct)showMatrixExamFeedbackToast('correct','إجابة صحيحة! 🎉','برافو عليك! إجابة مظبوطة 👏✨'+(data.explanation?'\n\nالتوضيح: '+data.explanation:''),autoHideMs);else showMatrixExamFeedbackToast('wrong','إجابة خاطئة 😅','ولا يهمك، كل سؤال بيعلّمك حاجة جديدة!\nالإجابة الصحيحة: '+(data.correct_answer||'راجع الشرح')+(data.explanation?'\n\nالتوضيح: '+data.explanation:''),autoHideMs);return data.is_correct;}catch(error){if(sequence===matrixExamFeedbackSequence)showMatrixExamFeedbackToast('wrong','تعذر التحقق الآن',error.message||'حاول مرة أخرى بعد لحظات.',autoHideMs);return null;}}
let matrixExamHintSequence=0;
async function requestMatrixExamHint(targetQuestionIndex){
 if(!activeExam||!examAttemptId||!db||examSubmitted)return;
 const questionIndex=Number.isInteger(targetQuestionIndex)?targetQuestionIndex:examIndex;
 if(questionIndex<0||questionIndex>=(activeExam.questions||[]).length)return;
 const sequence=++matrixExamHintSequence,feedbackSequence=matrixExamFeedbackSequence;
 const examId=activeExam.id,attemptId=examAttemptId,displayMode=examDisplayMode,questionToken=matrixQuestionToken;
 const inlineSlot=displayMode==='all'?document.getElementById('matrixExamHint'+questionIndex):null;
 const isCurrent=()=>sequence===matrixExamHintSequence&&feedbackSequence===matrixExamFeedbackSequence&&activeExam?.id===examId&&examAttemptId===attemptId&&examDisplayMode===displayMode&&(displayMode==='all'||(examIndex===questionIndex&&matrixQuestionToken===questionToken&&!matrixQuestionLocked));
 if(inlineSlot)inlineSlot.innerHTML='<div style="padding:10px 12px;border-radius:12px;background:rgba(128,128,128,.08);color:var(--muted,#aaa)">MATRIX AI بيجهز تلميحًا من غير ما يكشف الإجابة...</div>';
 else showMatrixExamFeedbackToast('hint','جارٍ تجهيز التلميح','MATRIX AI بيجهز لك مساعدة من غير ما يكشف الإجابة...');
 try{
  const {data,error}=await db.functions.invoke('matrix-exams',{body:{action:'hint',exam_id:examId,attempt_id:attemptId,question_index:questionIndex}});
  if(error)throw error;if(!data?.hint)throw new Error(data?.error||'لم يصل التلميح.');
  if(isCurrent()){
   if(displayMode==='all'){
    const slot=document.getElementById('matrixExamHint'+questionIndex);
    if(slot)slot.innerHTML='<div style="padding:11px 13px;border:1px solid rgba(229,9,20,.22);border-radius:12px;background:rgba(229,9,20,.055);line-height:1.8"><strong style="display:block;margin-bottom:4px">✦ تلميح MATRIX AI</strong>'+safeText(data.hint)+'</div>';
   }else showMatrixExamFeedbackToast('hint','تلميح ذكي من MATRIX',data.hint);
  }
 }catch(error){
  if(isCurrent()){
   const message=error.message||'حاول مرة أخرى.';
   if(displayMode==='all'){const slot=document.getElementById('matrixExamHint'+questionIndex);if(slot)slot.innerHTML='<div style="color:#e5a000">'+safeText(message)+' <button type="button" class="btn btn-ghost btn-small" onclick="requestMatrixExamHint('+questionIndex+')">إعادة المحاولة</button></div>';}
   else showMatrixExamFeedbackToast('hint','تعذر تحميل التلميح',message);
  }
 }
}
let matrixQuestionClockInterval=null,matrixQuestionDeadline=0,matrixQuestionResumeDeadline=0,matrixQuestionLocked=false,matrixQuestionWarned=false,matrixQuestionToken=0;
function stopMatrixQuestionClock(){if(matrixQuestionClockInterval){clearInterval(matrixQuestionClockInterval);matrixQuestionClockInterval=null;}matrixQuestionDeadline=0;}
function renderMatrixQuestionClock(){const host=document.getElementById('matrixQuestionClock');if(!host)return;const left=Math.max(0,matrixQuestionDeadline-Date.now()),seconds=Math.ceil(left/1000),pct=Math.max(0,Math.min(100,left/60000*100));host.querySelector('.matrix-question-clock-label').textContent='الوقت المتبقي لهذا السؤال: '+String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');host.querySelector('.matrix-question-clock-fill').style.width=pct+'%';host.classList.toggle('is-urgent',seconds<=15);}
function startMatrixQuestionClock(){stopMatrixQuestionClock();matrixQuestionLocked=false;matrixQuestionWarned=false;if(examSubmitted||examDisplayMode!=='single'||!activeExam||!examAttemptId||!document.getElementById('matrixQuestionClock'))return;const token=++matrixQuestionToken;matrixQuestionDeadline=matrixQuestionResumeDeadline>0?matrixQuestionResumeDeadline:Date.now()+60000;matrixQuestionResumeDeadline=0;renderMatrixQuestionClock();saveMatrixExamProgress();matrixQuestionClockInterval=setInterval(()=>{if(token!==matrixQuestionToken||examSubmitted)return;const left=Math.max(0,matrixQuestionDeadline-Date.now()),seconds=Math.ceil(left/1000);renderMatrixQuestionClock();if(seconds<=15&&!matrixQuestionWarned){matrixQuestionWarned=true;showMatrixExamFeedbackToast('hint','لسه 15 ثانية! ⏳','يلا يا بطل، ركّز واختار إجابتك قبل ما الوقت يخلص.',4200);}if(left<=0){stopMatrixQuestionClock();void expireMatrixQuestion(token);}},200);}
async function expireMatrixQuestion(token){if(token!==matrixQuestionToken||matrixQuestionLocked||examSubmitted||examDisplayMode!=='single')return;matrixQuestionLocked=true;const questionIndex=examIndex;examAnswers[questionIndex]=null;saveMatrixExamProgress();document.querySelectorAll('#examRunner input[name="answer"]').forEach(input=>input.disabled=true);try{const {data,error}=await db.functions.invoke('matrix-exams',{body:{action:'answer-timeout',exam_id:activeExam.id,attempt_id:examAttemptId,question_index:questionIndex}});if(error)throw error;if(token!==matrixQuestionToken)return;showMatrixExamFeedbackToast('wrong','انتهى الوقت! ⏰','المرة الجاية أسرع شوية!\nالإجابة الصحيحة: '+(data?.correct_answer||'راجع الشرح')+(data?.explanation?'\n\nالتوضيح: '+data.explanation:''),3000);}catch(error){if(token===matrixQuestionToken)showMatrixExamFeedbackToast('wrong','انتهى الوقت! ⏰','لم يتم تسجيل إجابة لهذا السؤال. ستُحسب غير صحيحة.',3000);}window.setTimeout(()=>advanceAfterMatrixQuestion(token),3000);}
function advanceAfterMatrixQuestion(token){if(token!==matrixQuestionToken||examSubmitted)return;if(examIndex>=(activeExam?.questions||[]).length-1){void submitExam(true);return;}examIndex++;saveMatrixExamProgress();renderExamQuestion();}
async function chooseAnswer(optionIndex){if(examSubmitted||matrixQuestionLocked||!activeExam||!Number.isInteger(optionIndex)||optionIndex<0||optionIndex>=(activeExam.questions?.[examIndex]?.options||[]).length)return;const token=++matrixQuestionToken,questionIndex=examIndex;matrixQuestionLocked=true;stopMatrixQuestionClock();examAnswers[questionIndex]=optionIndex;saveMatrixExamProgress();document.querySelectorAll('#examRunner input[name="answer"]').forEach(input=>input.disabled=true);const correct=await requestMatrixExamAnswerFeedback(questionIndex,optionIndex,3000);if(token!==matrixQuestionToken||examSubmitted)return;if(correct===true)showMatrixExamCelebration();else if(correct===false)showMatrixExamCelebration('wrong');window.setTimeout(()=>advanceAfterMatrixQuestion(token),3000);}
function moveQuestion(step){
 if(examSubmitted||!activeExam)return;
 stopMatrixQuestionClock();matrixQuestionToken++;matrixQuestionLocked=false;
 examIndex=Math.max(0,Math.min((activeExam.questions||[]).length-1,examIndex+Number(step||0)));saveMatrixExamProgress();renderExamQuestion();
}
function setExamDisplayMode(mode){
 if(examSubmitted)return;
 stopMatrixQuestionClock();matrixQuestionToken++;matrixQuestionResumeDeadline=0;matrixQuestionLocked=false;
 if(mode==='all')examDisplayMode='all';
 else{examDisplayMode='single';const firstEmpty=examAnswers.findIndex(value=>value===null);if(firstEmpty>=0)examIndex=firstEmpty;}
 saveMatrixExamProgress();renderExamQuestion();
}
function renderMatrixExamInlineFeedback(data,questionIndex){
 if(data?.loading)return '<div style="margin-top:12px;padding:12px;border:1px solid rgba(229,9,20,.25);border-radius:13px;background:rgba(128,128,128,.07);color:var(--muted,#aaa)">جارٍ تصحيح إجابتك...</div>';
 if(data?.verification_error)return '<div style="margin-top:12px;padding:12px;border:1px solid rgba(245,158,11,.35);border-radius:13px;background:rgba(245,158,11,.08)"><strong>تعذر التحقق من الإجابة الآن</strong><p style="margin:6px 0">إجابتك مقفولة ومحفوظة. يمكنك إعادة طلب التصحيح دون تغييرها.</p><button type="button" class="btn btn-ghost btn-small" onclick="retryMatrixExamInlineFeedback('+questionIndex+')">إعادة التحقق</button></div>';
 if(!data||typeof data.is_correct!=='boolean')return '';
 const question=activeExam?.questions?.[questionIndex]||{},selected=question.options?.[examAnswers[questionIndex]]||'';
 const correctAnswer=data.is_correct?selected:(data.correct_answer||'راجع الشرح');
 const tone=data.is_correct?'rgba(34,197,94,.10)':'rgba(229,9,20,.09)';
 const border=data.is_correct?'rgba(34,197,94,.38)':'rgba(229,9,20,.38)';
 let html='<div style="margin-top:12px;padding:13px;border:1px solid '+border+';border-radius:14px;background:'+tone+';line-height:1.85" aria-live="polite">';
 html+='<strong style="display:block">'+(data.is_correct?'✓ إجابة صحيحة! أحسنت، استمر بنفس الحماس.':'✦ مش مشكلة، الخطأ فرصة تثبيت للمعلومة.')+'</strong>';
 html+='<p style="margin:5px 0"><b>إجابتك:</b> '+safeText(selected)+'</p>';
 if(!data.is_correct)html+='<p style="margin:5px 0"><b>الإجابة الصحيحة:</b> '+safeText(correctAnswer)+'</p>';
 if(data.explanation)html+='<p style="margin:7px 0"><b>الشرح:</b> '+safeText(data.explanation)+'</p>';
 if(data.example)html+='<p style="margin:7px 0"><b>مثال للتثبيت:</b> '+safeText(data.example)+'</p>';
 html+='</div>';return html;
}
async function retryMatrixExamInlineFeedback(questionIndex){
 if(!activeExam||!examAttemptId||!examRevealOnAnswer||!matrixExamLockedAnswers[questionIndex]||!Number.isInteger(questionIndex))return;
 const optionIndex=examAnswers[questionIndex];if(!Number.isInteger(optionIndex))return;
 matrixExamInlineFeedback[questionIndex]={loading:true};saveMatrixExamProgress();
 const paint=()=>{const card=document.getElementById('matrixExamQuestion'+questionIndex),slot=card?.querySelector('.matrix-exam-inline-feedback');if(slot)slot.innerHTML=renderMatrixExamInlineFeedback(matrixExamInlineFeedback[questionIndex],questionIndex);};
 paint();
 try{
  const {data,error}=await db.functions.invoke('matrix-exams',{body:{action:'answer-feedback',exam_id:activeExam.id,attempt_id:examAttemptId,question_index:questionIndex,answer_index:optionIndex}});
  if(error)throw error;if(!data||typeof data.is_correct!=='boolean')throw new Error(data?.error||'تعذر التحقق من الإجابة.');
  matrixExamInlineFeedback[questionIndex]=data;saveMatrixExamProgress();paint();
  if(data.is_correct)showMatrixExamCelebration();else showMatrixExamCelebration('wrong');
 }catch(error){
  matrixExamInlineFeedback[questionIndex]={verification_error:true};saveMatrixExamProgress();paint();
  console.warn('MATRIX inline answer feedback:',error);
 }
}
function chooseExamAnswerAt(questionIndex,optionIndex){
 if(examSubmitted||!activeExam||(examRevealOnAnswer&&matrixExamLockedAnswers[questionIndex]))return;
 const question=activeExam.questions?.[questionIndex];
 if(!question||!Array.isArray(question.options)||!Number.isInteger(optionIndex)||optionIndex<0||optionIndex>=question.options.length)return;
 examAnswers[questionIndex]=optionIndex;
 const card=document.getElementById('matrixExamQuestion'+questionIndex);
 if(card)card.querySelectorAll('label.option').forEach(function(label){
  const input=label.querySelector('input'),selected=Number(input?.value)===optionIndex;
  label.classList.toggle('selected',selected);if(input)input.checked=selected;
 });
 const count=document.getElementById('matrixExamAllAnswered');if(count)count.textContent=String(examAnswers.filter(value=>value!==null).length);
 if(examRevealOnAnswer){
  matrixExamLockedAnswers[questionIndex]=true;
  if(card)card.querySelectorAll('input[type="radio"]').forEach(input=>input.disabled=true);
  matrixExamInlineFeedback[questionIndex]={loading:true};saveMatrixExamProgress();
  const slot=card?.querySelector('.matrix-exam-inline-feedback');if(slot)slot.innerHTML=renderMatrixExamInlineFeedback(matrixExamInlineFeedback[questionIndex],questionIndex);
  void retryMatrixExamInlineFeedback(questionIndex);
 }else saveMatrixExamProgress();
}
function renderExamAllQuestions(){
 const box=document.getElementById('examRunner'),questions=activeExam.questions||[],total=questions.length,answered=examAnswers.filter(value=>value!==null).length;
 let html='<div class="admin-top"><p>'+safeText(activeExam.subject||'الامتحان')+' · '+total+' سؤال</p><p id="examTimeRemaining">الوقت المتبقي</p><p>تمت الإجابة عن <strong id="matrixExamAllAnswered">'+answered+'</strong> من '+total+'</p></div><div class="progress"><span style="width:'+Math.round(answered/Math.max(1,total)*100)+'%"></span></div>';
 questions.forEach(function(question,index){
  const opts=(Array.isArray(question.options)?question.options:[]).map(function(option,optionIndex){
   const selected=examAnswers[index]===optionIndex;
   return '<label class="option '+(selected?'selected':'')+'"><input type="radio" name="matrix-answer-'+index+'" value="'+optionIndex+'" '+(selected?'checked':'')+' '+(matrixExamLockedAnswers[index]?'disabled':'')+' onchange="chooseExamAnswerAt('+index+','+optionIndex+')"><span>'+safeText(option)+'</span></label>';
  }).join('');
  html+='<article class="q-card" id="matrixExamQuestion'+index+'"><h3>'+(index+1)+'. '+safeText(question.question||'')+'</h3>'+opts+'<div class="exam-controls" style="margin-top:10px"><button type="button" class="btn btn-ghost btn-small" onclick="requestMatrixExamHint('+index+')">✦ تلميح ذكي من MATRIX AI</button></div><div id="matrixExamHint'+index+'" aria-live="polite"></div>'+(examRevealOnAnswer?(matrixExamInlineFeedback[index]?renderMatrixExamInlineFeedback(matrixExamInlineFeedback[index],index):'<div class="matrix-exam-inline-feedback" aria-live="polite"></div>'):'')+'</article>';
 });
 html+='<div class="exam-controls"><button type="button" class="btn btn-ghost" onclick="setExamDisplayMode(\'single\')">العودة لوضع سؤال بسؤال</button><button type="button" class="btn btn-red" onclick="submitExam()">تسليم الامتحان</button></div>';
 box.innerHTML=html;updateMatrixExamTimer();
}
function renderExamQuestion(){
 const box=document.getElementById('examRunner'),questions=activeExam?.questions||[];
 if(!activeExam){box.innerHTML='<div class="empty">لا يوجد امتحان مفتوح.</div>';return;}
 if(!questions.length){if(!examSubmitted&&box.innerHTML.includes('جارٍ تجهيز'))return;box.innerHTML='<div class="empty">لا توجد أسئلة في هذا الامتحان.</div>';return;}
 const total=questions.length,question=questions[examIndex],answered=examAnswers.filter(x=>x!==null).length,percent=Math.round((examIndex+1)/total*100);
 if(examSubmitted){
  stopMatrixExamTimer();
  const result=activeExamResult||{},review=Array.isArray(result.review)?result.review:[];
  let html='';
  if(result.results_released===false){
   html+='<div class="result"><span>تم تسليم الامتحان بنجاح</span><strong>تم حفظ محاولتك</strong><span>سيتم إظهار النتيجة عند إتاحة عرض النتائج من الإدارة.</span></div>';
  }else{
   html+='<div class="result"><span>نتيجتك</span><strong>'+Number(result.correctCount||0)+' / '+Number(result.totalQuestions||total)+'</strong><span>'+Number(result.percentage||0)+'% إجابات صحيحة</span><p style="margin:8px 0 0;color:#ddd;font-size:.85rem">أجبت عن '+Number(result.answeredCount||answered)+' من '+total+' سؤالًا.</p><p style="margin:8px 0 0;color:#ddd;font-size:.82rem">'+(result.saved?'تم حفظ المحاولة في سجل حسابك ✓':'لم تُحفظ المحاولة.')+'</p></div>';
   html+='<h3 style="font-size:1rem">مراجعة الإجابات</h3>';
   html+=review.map((item,i)=>{
    const badge=typeof item.isCorrect==='boolean'?'<div class="'+(item.isCorrect?'right':'wrong')+'">'+(item.isCorrect?'إجابة صحيحة':'إجابة تحتاج مراجعة')+'</div>':'';
    const correct=item.correctAnswer?'<div class="right">الإجابة الصحيحة: '+safeText(item.correctAnswer)+'</div>':'';
    const explanation=item.explanation?'<div style="color:#aaa;line-height:1.8">التوضيح: '+safeText(item.explanation)+'</div>':'';
    return '<div class="review-item"><strong>'+(i+1)+'. '+safeText(item.question)+'</strong><div>إجابتك: '+(item.selectedAnswer===null?'لم تتم الإجابة':safeText(item.selectedAnswer))+'</div>'+badge+correct+explanation+'</div>';
   }).join('');
   if(result.ai_feedback)html+=renderMatrixExamAIFeedback(result.ai_feedback);
   else if(result.feedback_loading)html+='<div id="matrixExamAIFeedback" class="empty">جارٍ تجهيز شرح الأخطاء ونقاط القوة...</div>';
   if(examAllowWrongRetry&&examAttemptType==='full'&&Number(result.wrong_count)>0)
    html+='<div class="exam-controls"><button class="btn btn-red" onclick="startMatrixWrongRetry()">إعادة حل الأسئلة الخاطئة ('+Number(result.wrong_count)+')</button></div>';
  }
  html+='<div class="exam-controls"><button class="btn btn-ghost" onclick="stopMatrixExamTimer();closeOverlay(&quot;examOverlay&quot;)">إغلاق النتيجة</button></div>';
  box.innerHTML=html;return;
 }
 if(activeExam.id===MATRIX_BARON_EXAM_ID&&examDisplayMode==='all'){renderMatrixBaronFullSheet();return;}
 if(examDisplayMode==='all'){renderExamAllQuestions();return;}
 const opts=question.options.map((o,i)=>'<label class="option '+(examAnswers[examIndex]===i?'selected':'')+'"><input type="radio" name="answer" value="'+i+'" '+(examAnswers[examIndex]===i?'checked':'')+' onchange="chooseAnswer('+i+')"><span>'+safeText(o)+'</span></label>').join('');
 const declaredType=String(question.type||question.questionType||'').toLowerCase(),isTrueFalse=['true_false','true-false','tf','صح أو خطأ','صح وخطأ'].includes(declaredType)||((question.options||[]).length===2&&['صح','غلط'].every(v=>(question.options||[]).some(o=>String(o).trim()===v)));
 const typeLabel=isTrueFalse?'صح أو خطأ':(declaredType==='mcq'||declaredType==='multiple_choice'||declaredType==='اختيار من متعدد'?'اختيار من متعدد':'');
 box.innerHTML='<div class="admin-top"><p>'+safeText(activeExam.subject)+' • '+(examIndex+1)+' من '+total+'</p><p id="examTimeRemaining">الوقت الكلي</p><p>تمت الإجابة عن '+answered+' سؤال</p></div><div id="matrixQuestionClock" class="matrix-question-clock"><span class="matrix-question-clock-label">الوقت المتبقي لهذا السؤال: 01:00</span><div class="matrix-question-clock-track"><i class="matrix-question-clock-fill"></i></div></div><div class="progress"><span style="width:'+percent+'%"></span></div><div class="q-card">'+(typeLabel?'<span class="question-type">'+typeLabel+'</span>':'')+'<h3>'+(examIndex+1)+'. '+safeText(question.question)+'</h3>'+opts+'</div><div class="exam-controls"><button class="btn btn-ghost" type="button" onclick="requestMatrixExamHint()">✦ تلميح ذكي من MATRIX AI</button><button class="btn btn-ghost" type="button" onclick="setExamDisplayMode(\'all\')">عرض كل الأسئلة</button></div>';updateMatrixExamTimer();startMatrixQuestionClock();
}
function renderMatrixExamAIFeedback(feedback){
 if(!feedback||typeof feedback!=='object')return '';
 const strengths=Array.isArray(feedback.strengths)?feedback.strengths:[],focus=Array.isArray(feedback.focus_areas)?feedback.focus_areas:[];
 const explanations=Array.isArray(feedback.explanations)?feedback.explanations:[];
 let html='<section class="matrix-exam-ai-feedback"><h3>شرح MATRIX الذكي وتقييم مستواك</h3>';
 if(feedback.summary)html+='<p>'+safeText(feedback.summary)+'</p>';
 if(strengths.length)html+='<h4>نقاط أنت متميز فيها</h4><ul>'+strengths.map(x=>'<li>'+safeText(x)+'</li>').join('')+'</ul>';
 if(focus.length)html+='<h4>موضوعات تحتاج تركيزًا</h4><ul>'+focus.map(x=>'<li>'+safeText(x)+'</li>').join('')+'</ul>';
 if(explanations.length)html+='<h4>نفهم الأخطاء واحدة واحدة</h4>'+explanations.map((item,i)=>'<article class="matrix-exam-ai-explanation"><strong>'+safeText(item.question||('السؤال '+(i+1)))+'</strong><p>'+safeText(item.simple_explanation||'')+'</p>'+(item.example?'<p><b>مثال:</b> '+safeText(item.example)+'</p>':'')+(item.memory_tip?'<p><b>ثبّت المعلومة:</b> '+safeText(item.memory_tip)+'</p>':'')+'</article>').join('');
 if(feedback.study_plan)html+='<h4>خطة المراجعة المقترحة</h4><p>'+safeText(feedback.study_plan)+'</p>';
 html+='</section>';return html;
}
async function startMatrixWrongRetry(){
 if(!activeExamResult?.attempt_id||!activeExam?.id||examAttemptType!=='full')return;
 const box=document.getElementById('examRunner');box.innerHTML='<div class="empty"><strong>جارٍ تجهيز إعادة الأخطاء</strong>يتم اختيار الأسئلة التي تحتاج مراجعة فقط...</div>';
 try{
  const {data,error}=await db.functions.invoke('matrix-exams',{body:{action:'retry-wrong',exam_id:activeExam.id,attempt_id:activeExamResult.attempt_id,chapter_key:activeExam.chapter_key||''}});
  if(error)throw error;if(!data?.attempt_id||!Array.isArray(data.questions)||!data.questions.length)throw new Error(data?.error||'لا توجد أسئلة متاحة لإعادة المحاولة.');
  activeExam={...activeExam,...data.exam,questions:data.questions};examAttemptId=data.attempt_id;examAttemptType='wrong_retry';
  examExpiresAt=data.expires_at?new Date(data.expires_at).getTime():null;examAnswers=Array(data.questions.length).fill(null);matrixExamLockedAnswers=Array(data.questions.length).fill(false);matrixExamInlineFeedback=Array(data.questions.length).fill(null);
  examIndex=0;examSubmitted=false;activeExamResult=null;examStartedAt=data.started_at?new Date(data.started_at).getTime():Date.now();
  renderExamQuestion();startMatrixExamTimer();
 }catch(error){box.innerHTML='<div class="empty"><strong>تعذر بدء إعادة الأخطاء</strong>'+safeText(error.message||'حاول مرة أخرى.')+'<div class="exam-controls"><button class="btn btn-ghost" onclick="renderExamQuestion()">رجوع للنتيجة</button></div></div>';}
}
async function submitExam(autoSubmit=false){
 if(!activeExam||examSubmitted||!examAttemptId)return;
 stopMatrixQuestionClock();matrixQuestionToken++;
 const unanswered=examAnswers.filter(x=>x===null).length;
 if(unanswered&&!autoSubmit&&!await window.matrixConfirm('هناك '+unanswered+' سؤال بدون إجابة. هل تريد تسليم الامتحان؟'))return;
 stopMatrixExamTimer();
 const box=document.getElementById('examRunner');box.innerHTML='<div class="empty"><strong>جارٍ تصحيح الامتحان</strong>يتم التحقق من جلسة الامتحان وحفظ النتيجة...</div>';
 try{
  const {data,error}=await db.functions.invoke('matrix-exams',{body:{action:'submit',exam_id:activeExam.id,attempt_id:examAttemptId,answers:examAnswers,auto_submit:autoSubmit===true}});
  if(error)throw error;if(!data||!Array.isArray(data.review))throw new Error(data?.error||'تعذر تصحيح الامتحان.');
  activeExamResult={...data,feedback_loading:data.results_released!==false&&data.show_answers===true&&data.show_explanations===true};
  examSubmitted=true;clearMatrixExamProgress();pendingExamProgress=null;renderExamQuestion();
  if(data.saved&&data.results_released!==false&&data.show_answers===true&&data.show_explanations===true&&data.attempt_id){
   try{
    const feedback=await db.functions.invoke('matrix-exams',{body:{action:'explain-mistakes',exam_id:activeExam.id,attempt_id:data.attempt_id}});
    if(!feedback.error&&feedback.data?.feedback){activeExamResult.ai_feedback=feedback.data.feedback;activeExamResult.feedback_loading=false;renderExamQuestion();}
    else{activeExamResult.feedback_loading=false;renderExamQuestion();}
   }catch(_){activeExamResult.feedback_loading=false;renderExamQuestion();}
  }
  if(data.saved&&['student','admin'].includes(currentRole)&&matrixPresenceVerified){if(currentRole==='student')void loadMatrixStudentDashboard(true);else void loadExamHistory();}
 }catch(error){
  activeExamResult=null;examSubmitted=false;
  box.innerHTML='<div class="empty"><strong>تعذر تسليم الامتحان</strong>'+safeText(error.message||'حاول مرة أخرى.')+'<div class="exam-controls"><button class="btn btn-red" onclick="renderExamQuestion()">العودة للأسئلة</button></div></div>';
 }
}
function renderExamHistoryCards(rows){
 return rows.map(row=>{
  const exam=Array.isArray(row.exams)?row.exams[0]:row.exams||{};
  const result=row.results_released===false?'تم حفظ المحاولة — النتيجة لم تُعلن بعد':('النتيجة: '+Number(row.correct_count||0)+' / '+Number(row.total_questions||0)+' — '+Number(row.percentage||0)+'%');
  const type=['wrong_retry','wrong_questions'].includes(row.attempt_type)?'إعادة الأسئلة الخاطئة':'محاولة كاملة';
  const feedback=row.ai_feedback&&row.ai_feedback.summary?'<p class="hint">'+safeText(row.ai_feedback.summary)+'</p>':'';
  return '<article class="collection-card"><h3>'+safeText(exam.title||'امتحان')+'</h3><div class="collection-meta">'+safeText(exam.subject||'')+' • '+type+' • '+new Date(row.submitted_at).toLocaleString('ar-EG')+'</div><div class="collection-body">'+result+'<br>المدة: '+Number(row.duration_seconds||0)+' ثانية</div>'+feedback+'</article>';
 }).join('');
}
async function loadExamHistory(){
 if(!currentUser||!db||!['student','admin'].includes(currentRole)){window.matrixAlert('سجّل الدخول بحساب MATRIX لعرض سجل محاولاتك.');return;}
 showMatrixOverlay('examOverlay');const box=document.getElementById('examRunner');box.innerHTML='<div class="empty"><strong>جارٍ تحميل سجل المحاولات</strong></div>';
 try{
  const {data,error}=await db.functions.invoke('matrix-exams',{body:{action:'history',offset:0}});if(error)throw error;
  const rows=Array.isArray(data?.attempts)?data.attempts:[];
  const hasMore=Boolean(data?.has_more);
  const historyLimitReached=Boolean(data?.history_limit_reached);
  box.innerHTML='<h3 style="font-size:1rem;margin:0 0 12px">سجل محاولاتك</h3>'+(hasMore?'<p class="matrix-hub-footnote" role="status">يتم عرض السجل على دفعات من 100 محاولة. يمكنك تحميل المحاولات الأقدم.</p>':'')+(historyLimitReached?'<p class="matrix-hub-footnote" role="status">تم الوصول إلى الحد الآمن لعرض سجل المحاولات. قد توجد محاولات أقدم غير معروضة.</p>':'')+(rows.length?'<div id="matrixExamHistoryList" class="collection-list">'+renderExamHistoryCards(rows)+'</div>':'<div class="empty"><strong>لا توجد محاولات محفوظة بعد</strong>حل امتحانًا تفاعليًا بعد تسجيل الدخول وستظهر نتيجتك هنا.</div>')+(hasMore?'<div class="exam-controls"><button type="button" id="matrixExamHistoryMore" class="btn btn-ghost" onclick="loadExamHistoryMore('+Number(data.next_offset||100)+')">تحميل محاولات أقدم</button></div>':'')+'<div class="exam-controls"><button class="btn btn-ghost" onclick="closeOverlay(&quot;examOverlay&quot;)">إغلاق</button></div>';
 }catch(error){box.innerHTML='<div class="empty"><strong>تعذر تحميل السجل</strong>'+safeText(error.message||'حاول مرة أخرى.')+'</div>';}
}
async function loadExamHistoryMore(offset){
 const button=document.getElementById('matrixExamHistoryMore'),list=document.getElementById('matrixExamHistoryList');
 if(!button||!list||button.disabled)return;
 button.disabled=true;button.textContent='جارٍ تحميل المحاولات...';
 try{
  const {data,error}=await db.functions.invoke('matrix-exams',{body:{action:'history',offset:Number(offset||0)}});if(error)throw error;
  const rows=Array.isArray(data?.attempts)?data.attempts:[];
  if(rows.length)list.insertAdjacentHTML('beforeend',renderExamHistoryCards(rows));
  if(data?.has_more){button.disabled=false;button.textContent='تحميل محاولات أقدم';button.onclick=function(){loadExamHistoryMore(Number(data.next_offset||0));};}
  else{
   button.remove();
   if(data?.history_limit_reached&&!document.getElementById('matrixExamHistoryLimitNotice')){
    const notice=document.createElement('p');notice.id='matrixExamHistoryLimitNotice';notice.className='matrix-hub-footnote';notice.setAttribute('role','status');notice.textContent='تم الوصول إلى الحد الآمن لعرض سجل المحاولات. قد توجد محاولات أقدم غير معروضة.';list.insertAdjacentElement('afterend',notice);
   }
  }
 }catch(error){button.disabled=false;button.textContent='إعادة المحاولة';button.onclick=function(){loadExamHistoryMore(Number(offset||0));};}
}
window.loadExamHistoryMore=loadExamHistoryMore;

async function loadAdminExamStats(){
 if(!ensureAdmin())return;
 const message=document.getElementById('adminExamStatsMessage'),content=document.getElementById('adminExamStatsContent'),button=document.getElementById('adminExamStatsRefresh');
 if(button)button.disabled=true;if(message)message.innerHTML='<div class="empty"><strong>جارٍ تحميل الإحصائيات</strong></div>';if(content)content.innerHTML='';
 try{const result=await db.functions.invoke('matrix-exams',{body:{action:'admin-stats'}});if(result.error)throw result.error;const data=result.data;if(!data||!data.summary)throw new Error((data&&data.error)||'لم تصل بيانات الإحصائيات.');
 const x=data.summary,number=function(v){return Number(v||0).toLocaleString('ar-EG');},pct=function(v){return number(v)+'%';};
 const cards=[['إجمالي المحاولات',number(x.attempts)],['الطلاب المشاركون',number(x.students)],['متوسط الدرجات',pct(x.average_percentage)],['الإجابات الصحيحة',number(x.correct_answers)+' / '+number(x.total_questions)],['زوار الموقع',number(x.visitors)],['إجمالي الزيارات',number(x.total_visits)],['زوار آخر 7 أيام',number(x.active_visitors_7d)],['زوار جدد آخر 7 أيام',number(x.new_visitors_7d)]];
 let html='<div class="admin-stats-grid">'+cards.map(function(c){return '<div class="admin-stat"><span>'+c[0]+'</span><strong>'+c[1]+'</strong></div>';}).join('')+'</div><h3 class="admin-stats-heading">أكثر الامتحانات نشاطًا</h3>';
 if(data.exams&&data.exams.length){html+='<div class="admin-stats-scroll"><table class="admin-stats-table"><thead><tr><th>الامتحان</th><th>المادة</th><th>المحاولات</th><th>الطلاب</th><th>متوسط الدرجات</th></tr></thead><tbody>';html+=data.exams.map(function(e){return '<tr><td>'+safeText(e.title)+'</td><td>'+safeText(e.subject)+'</td><td>'+number(e.attempts)+'</td><td>'+number(e.students)+'</td><td>'+pct(e.average)+'</td></tr>';}).join('');html+='</tbody></table></div>';}else html+='<div class="empty">لا توجد محاولات امتحانات مسجلة حتى الآن.</div>';
 html+='<h3 class="admin-stats-heading">أحدث المحاولات</h3>';if(data.recent&&data.recent.length){html+='<div class="admin-stats-scroll"><table class="admin-stats-table"><thead><tr><th>الامتحان</th><th>الطالب</th><th>النتيجة</th><th>المدة</th><th>التاريخ</th></tr></thead><tbody>';html+=data.recent.map(function(r){return '<tr><td>'+safeText(r.title)+'</td><td dir="ltr">…'+safeText(String(r.user_id||'').slice(-6))+'</td><td>'+number(r.correct_count)+' / '+number(r.total_questions)+' ('+pct(r.percentage)+')</td><td>'+number(r.duration_seconds)+' ث</td><td>'+safeText(new Date(r.submitted_at).toLocaleString('ar-EG'))+'</td></tr>';}).join('');html+='</tbody></table></div>';}else html+='<div class="empty">لا توجد محاولات حديثة لعرضها.</div>';html+='<h3 class="admin-stats-heading">أكثر الملفات مشاهدة وتحميلًا</h3>';if(data.materials&&data.materials.length){html+='<div class="admin-stats-scroll"><table class="admin-stats-table"><thead><tr><th>الملف</th><th>المادة</th><th>القسم</th><th>المشاهدات</th><th>التحميلات</th></tr></thead><tbody>';html+=data.materials.map(function(m){return '<tr><td>'+safeText(m.title)+'</td><td>'+safeText(m.subject)+'</td><td>'+safeText(categoryLabel(m.category))+'</td><td>'+number(m.views)+'</td><td>'+number(m.downloads)+'</td></tr>';}).join('');html+='</tbody></table></div>';}else html+='<div class="empty">ستظهر إحصائيات الملفات بعد تسجيل أول مشاهدة أو تحميل.</div>';if(data.limited)html+='<p class="admin-stats-note">تُعرض أحدث 5000 محاولة وزائر، وأعلى 1000 ملف حسب المشاهدات؛ قد لا تشمل الأرقام السجلات الأقدم.</p>';if(content)content.innerHTML=html;if(message)message.innerHTML='<div class="success-msg">تم تحديث الإحصائيات بنجاح.</div>';
 }catch(error){if(message)message.innerHTML='<div class="error-msg">تعذر تحميل الإحصائيات: '+safeText(error.message||'حاول مرة أخرى.')+'</div>';}finally{if(button)button.disabled=false;}
}

function initMatrixVisitorTracking(){
      if(!db)return;let visitorId='';
      try{visitorId=localStorage.getItem('matrix-visitor-id')||'';if(!/^[0-9a-f-]{36}$/i.test(visitorId)){visitorId=window.crypto?.randomUUID?.()||'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{const r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16);});localStorage.setItem('matrix-visitor-id',visitorId);}}catch(_){visitorId=window.crypto?.randomUUID?.()||'';}
      if(visitorId)db.functions.invoke('matrix-site-visits',{body:{visitor_id:visitorId}}).then(({error})=>{if(error)console.warn('تعذر تسجيل زيارة الموقع:',error);});
    }
    function stopMatrixPresenceHeartbeat(){if(matrixPresenceTimer){clearInterval(matrixPresenceTimer);matrixPresenceTimer=null;}}
     let matrixPresencePingInFlight=false;
     async function matrixPresencePing(){
       if(!db||!currentUser||!currentRole||matrixPresencePingInFlight)return;
       matrixPresencePingInFlight=true;
       const expectedRole=currentRole;
       try{const {data,error}=await db.rpc('matrix_member_presence');if(error)throw error;
         if(!data){throw new Error('Presence verification returned no result');}
         if(data.banned||data.force_logout||data.profile_missing||data.role!==expectedRole){
           await db.auth.signOut();currentUser=null;isAdmin=false;currentRole=null;matrixPresenceVerified=false;stopMatrixPresenceHeartbeat();updateAccountButton();
           const message=data.banned?'تم حظر هذا الحساب من استخدام MATRIX.':'انتهت جلسة الحساب وفق إعدادات الإدارة. سجّل الدخول مجددًا إذا كان مسموحًا لك.';
           if(document.getElementById('studentAuthMessage'))showMessage('studentAuthMessage',message,'error');
           return;
         }
         if(!matrixPresenceVerified){
           matrixPresenceVerified=true;
           isAdmin=expectedRole==='admin';
           updateAccountButton();
           if(isAdmin){renderContent();await renderManage();}
         }
       }catch(error){console.warn('تعذر تحديث حضور الحساب؛ ستظل الجلسة محفوظة وتُعاد المحاولة لاحقًا:',error);}
       finally{matrixPresencePingInFlight=false;}
     }
     function startMatrixPresenceHeartbeat(){
       stopMatrixPresenceHeartbeat();if(!db||!currentUser)return;
       const schedule=()=>{if(document.visibilityState==='visible'&&db&&currentUser&&currentRole&&!matrixPresenceTimer)matrixPresenceTimer=setInterval(matrixPresencePing,25000);};
       const handleVisibility=()=>{if(document.visibilityState==='hidden'){stopMatrixPresenceHeartbeat();stopMatrixMembersRefreshTimer();return;}if(db&&currentUser&&currentRole){void matrixPresencePing();schedule();}const membersOverlay=document.getElementById('matrixMembersOverlay');if(currentRole==='admin'&&membersOverlay?.classList.contains('show')){void loadMatrixMembers(true);startMatrixMembersRefreshTimer();}};
       schedule();
       if(!window.matrixPresenceVisibilityBound){document.addEventListener('visibilitychange',handleVisibility);window.matrixPresenceVisibilityBound=true;}
     }

     let matrixMembersLoadInFlight=false;
     function stopMatrixMembersRefreshTimer(){if(matrixMembersRefreshTimer){clearInterval(matrixMembersRefreshTimer);matrixMembersRefreshTimer=null;}}
     function startMatrixMembersRefreshTimer(){
       stopMatrixMembersRefreshTimer();
       const overlay=document.getElementById('matrixMembersOverlay');
       if(document.visibilityState!=='visible'||!overlay?.classList.contains('show'))return;
       matrixMembersRefreshTimer=setInterval(()=>{const currentOverlay=document.getElementById('matrixMembersOverlay');if(!currentOverlay?.classList.contains('show')){stopMatrixMembersRefreshTimer();return;}if(document.visibilityState==='hidden')return;loadMatrixMembers(true);},25000);
     }
     function openMatrixMembers(){
       if(!ensureAdmin())return;
       showMatrixOverlay('matrixMembersOverlay');
       void loadMatrixMembers();
       startMatrixMembersRefreshTimer();
     }
     function closeMatrixMembers(){stopMatrixMembersRefreshTimer();closeMatrixMemberActions();closeOverlay('matrixMembersOverlay');}

     async function loadMatrixMembers(silent=false){
       if(!ensureAdmin()||matrixMembersLoadInFlight)return;
       matrixMembersLoadInFlight=true;
       const message=document.getElementById('matrixMembersMessage'),refresh=document.getElementById('matrixMembersRefresh'),wrap=document.getElementById('matrixMembersTableWrap');
       if(!silent&&message)message.textContent='جارٍ تحميل الأعضاء...';
       if(refresh)refresh.disabled=true;
       if(wrap)wrap.setAttribute('aria-busy','true');
       try{
         const {data,error}=await db.functions.invoke('matrix-admin-members',{body:{action:'list'}});
         if(error)throw error;
         if(!data||!Array.isArray(data.members))throw new Error('استجابة غير متوقعة من خدمة الأعضاء.');
         matrixMembersCache=data.members;
         const overlay=document.getElementById('matrixMembersOverlay');
         if(overlay?.classList.contains('show'))renderMatrixMembers(data);
         if(message)message.textContent='تم تحديث القائمة — يتم تحديث الحضور تلقائيًا.';
       }catch(error){
         console.error('تعذر تحميل أعضاء MATRIX:',error);
         if(message)message.textContent='تعذر تحميل القائمة من الخدمة الآمنة. تحقق من الاتصال وصلاحية الأدمن ثم أعد المحاولة.';
         if(!silent&&wrap)wrap.innerHTML='<div class="empty">لم يتم تحميل بيانات الأعضاء. لم يتم تغيير أي حساب.</div>';
       }finally{
         matrixMembersLoadInFlight=false;
         if(refresh)refresh.disabled=false;
         if(wrap)wrap.setAttribute('aria-busy','false');
       }
     }

    function renderMatrixMembers(stats){
      const wrap=document.getElementById('matrixMembersTableWrap');if(!wrap)return;
      if(stats){document.getElementById('matrixVisitorCount').textContent=Number(stats.visitorCount||0).toLocaleString('ar-EG');document.getElementById('matrixVisitCount').textContent='إجمالي الزيارات '+Number(stats.visitCount||0).toLocaleString('ar-EG');document.getElementById('matrixRegisteredCount').textContent=Number(stats.memberCount||matrixMembersCache.length).toLocaleString('ar-EG');}
      const onlineCount=matrixMembersCache.filter(m=>!m.is_banned&&m.last_seen_at&&Date.now()-new Date(m.last_seen_at).getTime()<=90000).length;document.getElementById('matrixOnlineCount').textContent=onlineCount.toLocaleString('ar-EG');
      const query=(document.getElementById('matrixMembersSearch')?.value||'').trim().toLowerCase(),rows=matrixMembersCache.filter(m=>(String(m.name||'')+' '+String(m.email||'')).toLowerCase().includes(query));
      if(!rows.length){wrap.innerHTML='<div class="empty">لا توجد حسابات تطابق البحث حاليًا.</div>';return;}
      wrap.innerHTML='<table class="matrix-members-table"><thead><tr><th>العضو</th><th>الصلاحية</th><th>الحالة</th><th>تأكيد الحساب</th><th>آخر ظهور</th></tr></thead><tbody>'+rows.map(m=>{
        const owner=m.id===MATRIX_PRIMARY_ADMIN_ID,online=!m.is_banned&&m.last_seen_at&&Date.now()-new Date(m.last_seen_at).getTime()<=90000;
         const status=m.is_banned?'<span class="matrix-member-status banned"><i></i>محظور'+(m.ban_expires_at?' حتى '+safeText(new Date(m.ban_expires_at).toLocaleString("ar-EG",{dateStyle:"short",timeStyle:"short"})):' دائمًا')+'</span>':online?'<span class="matrix-member-status online"><i></i>Online</span>':'<span class="matrix-member-status offline"><i></i>Offline</span>';
        const role=owner?'المالك':m.role==='admin'?'Admin':'عضو',confirmed=m.email_confirmed_at?'<span class="matrix-member-confirmed">مؤكد</span>':'<span class="matrix-member-unconfirmed">غير مؤكد</span>',seen=m.last_seen_at?new Date(m.last_seen_at).toLocaleString('ar-EG',{dateStyle:'short',timeStyle:'short'}):'لم يسجل دخولًا بعد';
        return '<tr data-member-id="'+safeText(m.id)+'" tabindex="0" aria-label="اضغط مطولًا لإدارة '+safeText(m.name)+'"><td><strong>'+safeText(m.name)+'</strong><small dir="ltr">'+safeText(m.email||'بريد غير متاح')+'</small></td><td>'+role+'</td><td>'+status+'</td><td>'+confirmed+'</td><td>'+safeText(seen)+'</td></tr>';
      }).join('')+'</tbody></table>';
      wrap.querySelectorAll('tr[data-member-id]').forEach(row=>{let timer=null;row.addEventListener('pointerdown',e=>{if(e.button!==0)return;timer=setTimeout(()=>openMatrixMemberActions(row.dataset.memberId),560);});['pointerup','pointerleave','pointercancel'].forEach(n=>row.addEventListener(n,()=>{if(timer)clearTimeout(timer);timer=null;}));row.addEventListener('contextmenu',e=>{e.preventDefault();openMatrixMemberActions(row.dataset.memberId);});row.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openMatrixMemberActions(row.dataset.memberId);}});});
    }
    function openMatrixMemberActions(userId){
      if(!ensureAdmin())return;const m=matrixMembersCache.find(x=>x.id===userId),sheet=document.getElementById('matrixMemberActionSheet');if(!m||!sheet)return;matrixMemberActionId=userId;
      const owner=m.id===MATRIX_PRIMARY_ADMIN_ID,self=m.id===currentUser?.id,roles=isPrimaryAdminUser()&&!owner,moderate=!owner&&(m.role!=='admin'||isPrimaryAdminUser());
      let buttons=self?'<p class="hint">هذا حسابك الحالي؛ لا يمكن تنفيذ إجراءات إدارية عليه من هنا.</p>':`<button type="button" onclick="performMatrixMemberAction('logout')">تسجيل خروج من كل الأجهزة</button>`;
      if(!self&&roles)buttons+=m.role==='admin'?`<button type="button" onclick="performMatrixMemberAction('demote')">إلغاء صلاحية Admin</button>`:`<button type="button" onclick="performMatrixMemberAction('promote')">تعيين Admin</button>`;
      if(!self&&moderate)buttons+=m.is_banned?`<button type="button" class="unban" onclick="performMatrixMemberAction('unban')">فك الحظر</button>`:`<button type="button" class="ban" onclick="performMatrixMemberAction('temporary-ban')">إيقاف مؤقت بمدة</button><button type="button" class="ban" onclick="performMatrixMemberAction('ban')">حظر دائم</button>`;
      if(owner)buttons='<p class="hint">حساب المالك الأساسي محمي ولا يمكن إدارته من هذه القائمة.</p>';else if(!self&&!moderate&&!roles)buttons='<p class="hint">إدارة حسابات الأدمن متاحة للمالك الأساسي فقط.</p>';
      sheet.innerHTML='<div class="matrix-member-action-head"><div><strong>'+safeText(m.name)+'</strong><small>'+safeText(m.email||'')+'</small></div><button type="button" onclick="closeMatrixMemberActions()" aria-label="إغلاق">×</button></div><div class="matrix-member-action-buttons">'+buttons+'</div>';
      sheet.hidden=false;requestAnimationFrame(()=>sheet.classList.add('show'));
    }
    function closeMatrixMemberActions(){const sheet=document.getElementById('matrixMemberActionSheet');if(!sheet)return;sheet.classList.remove('show');sheet.hidden=true;matrixMemberActionId=null;}
    async function performMatrixMemberAction(action){
      if(!ensureAdmin()||!matrixMemberActionId)return;const m=matrixMembersCache.find(x=>x.id===matrixMemberActionId);if(!m)return;
      const labels={logout:'تسجيل خروج العضو من كل الأجهزة؟',promote:'تعيين هذا العضو كأدمن؟',demote:'إلغاء صلاحية الأدمن لهذا العضو؟',ban:'حظر هذا العضو نهائيًا من استخدام MATRIX؟',unban:'فك الحظر عن هذا العضو؟'};
      let durationMinutes=null;
      if(action==='temporary-ban'){const raw=await window.matrixPrompt('مدة الإيقاف بالدقائق (60 = ساعة، 1440 = يوم):','60');if(raw===null)return;durationMinutes=Number(raw);if(!Number.isInteger(durationMinutes)||durationMinutes<1||durationMinutes>43200){window.matrixAlert('أدخل مدة صحيحة من دقيقة واحدة إلى 30 يومًا.');return;}}
      if(!await window.matrixConfirm(action==='temporary-ban'?'إيقاف '+m.name+' لمدة '+durationMinutes+' دقيقة مع تسجيل خروجه الآن؟':(labels[action]||'تأكيد الإجراء؟')))return;
      try{
        const {data,error}=await db.functions.invoke('matrix-admin-members',{body:{action,userId:m.id,duration_minutes:durationMinutes,reason:action==='ban'?'حظر دائم بواسطة مالك MATRIX':action==='temporary-ban'?'إيقاف مؤقت بواسطة مالك MATRIX':''}});
        if(error)throw error;if(data?.error)throw new Error(data.error);
        closeMatrixMemberActions();
        showMatrixToast(({logout:'تم طلب تسجيل خروج العضو من كل الأجهزة.',promote:'تم تعيين العضو كأدمن.',demote:'تم إلغاء صلاحية الأدمن.',ban:'تم حظر العضو نهائيًا وإنهاء جلساته.','temporary-ban':'تم إيقاف العضو مؤقتًا وتسجيل خروجه.',unban:'تم فك الحظر.'})[action]||'تم تنفيذ الإجراء.');
        await loadMatrixMembers(true);
      }catch(error){console.error(error);window.matrixAlert('تعذر تنفيذ الإجراء: '+(error.message||'تحقق من الصلاحيات وحاول مرة أخرى.'));}
    }
    function openMatrixGuardian(){
      const title=document.getElementById('infoTitle'),content=document.getElementById('infoContent');title.textContent='MATRIX Guardian — حماية الحساب';
      const account=currentUser?'<div class="guardian-account"><strong>'+safeText(currentUser.email||'حساب MATRIX')+'</strong><span>نوع الحساب: '+(currentRole==='admin'?'مدير MATRIX':currentRole==='student'?'طالب':'غير محدد')+'</span><span>البريد الإلكتروني: '+(currentUser.email_confirmed_at?'مؤكد ✓':'غير مؤكد — راجع بريدك')+'</span><span>حالة التحقق الأمني: '+(matrixPresenceVerified?'تم التحقق من صلاحيات الحساب ✓':'التحقق غير مكتمل — صلاحيات الإدارة معطلة')+'</span><span>آخر تسجيل دخول: '+safeText(currentUser.last_sign_in_at?new Date(currentUser.last_sign_in_at).toLocaleString('ar-EG'):'الجلسة الحالية')+'</span></div><label class="field-label" for="guardianNewPassword">تغيير كلمة المرور</label><input class="field" id="guardianNewPassword" type="password" minlength="8" autocomplete="new-password" placeholder="كلمة مرور جديدة — 8 أحرف على الأقل"><button class="btn btn-red" onclick="updateMatrixGuardianPassword()">حفظ كلمة المرور الجديدة</button><button class="btn btn-ghost" onclick="endOtherMatrixSessions()">إنهاء الجلسات على الأجهزة الأخرى</button><small class="hint">قد تظل رموز الدخول الحالية صالحة لفترة قصيرة حتى تنتهي صلاحيتها.</small><button class="btn btn-ghost" onclick="logoutAccount()">تسجيل الخروج من هذا الجهاز</button>':'<p>سجّل الدخول لعرض حالة حسابك والاستفادة من أدوات الحماية.</p><button class="btn btn-red" onclick="openStudentAuth()">تسجيل الدخول أو إنشاء حساب</button>';
      content.innerHTML='<div class="matrix-guardian-content"><div class="guardian-shield">✓</div><h3>مركز أمان الحساب</h3><p>مراجعة حالة الحساب وإرشادات تحمي بيانات تسجيل الدخول.</p>'+account+'<div class="guardian-tips"><strong>نصائح لحماية حسابك</strong><ul><li>استخدم كلمة مرور قوية وفريدة.</li><li>لا تشارك كلمة المرور أو رمز التحقق مع أي شخص.</li><li>سجّل الخروج عند استخدام جهاز مشترك.</li><li>تأكد من صحة الروابط قبل فتحها أو تنزيل الملفات.</li></ul></div></div>';showMatrixOverlay('infoOverlay');
    }
    async function endOtherMatrixSessions(){
      if(!db||!currentUser||!await window.matrixConfirm('هل تريد إنهاء جلسات حسابك على الأجهزة الأخرى؟ سيظل هذا الجهاز مسجلًا.'))return;
      try{const {error}=await db.auth.signOut({scope:'others'});if(error)throw error;showMatrixToast('تم طلب إنهاء الجلسات على الأجهزة الأخرى ✓');}
      catch(error){window.matrixAlert('تعذر إنهاء الجلسات الأخرى: '+(error.message||'حاول مرة أخرى.'));}
    }
    async function updateMatrixGuardianPassword(){
      if(!db||!currentUser){window.matrixAlert('سجّل الدخول أولًا.');return;}
      const field=document.getElementById('guardianNewPassword'),password=field?.value||'';
      if(password.length<8){window.matrixAlert('اكتب كلمة مرور جديدة لا تقل عن 8 أحرف.');field?.focus();return;}
      try{const {error}=await db.auth.updateUser({password});if(error)throw error;field.value='';showMatrixToast('تم تحديث كلمة المرور بنجاح.');}
      catch(error){window.matrixAlert('تعذر تحديث كلمة المرور: '+(error.message||'حاول مرة أخرى.'));}
    }
    function openComingSoon(title){
      const safeTitle=String(title||'MATRIX').replace(/[<>"']/g,'');
      document.getElementById('infoTitle').textContent=safeTitle;
      document.getElementById('infoContent').innerHTML='<div style="text-align:center;padding:26px 8px"><div style="font-size:2.5rem;color:#ff777d;margin-bottom:12px">✦</div><h3 style="margin:0 0 8px">الميزة قيد التجهيز</h3><p style="color:var(--muted);line-height:1.9;margin:0">تم وضع هذا القسم ضمن تصور MATRIX القادم. سيُفعّل بعد استكمال تصميمه وربطه بالخدمات اللازمة.</p><span class="pill" style="display:inline-block;margin-top:15px">قريبًا</span></div>';
      showMatrixOverlay('infoOverlay');
    }
    function openInfo(which){const content={about:`<h3>من نحن</h3><p>MATRIX منصة تعليمية تهدف إلى تنظيم الملفات الدراسية والشرح وحلول الشيتات والامتحانات التفاعلية في مكان واحد، لتسهيل الوصول إلى المحتوى ومراجعته.</p>`,privacy:`<h3>سياسة الخصوصية</h3><p>تستخدم المنصة خدمات Supabase لتسجيل الدخول وحفظ الملفات والامتحانات وإعدادات الموقع. وقد تُعالج بيانات الحساب اللازمة لتشغيل الدخول، كما تُعرض المواد والامتحانات المنشورة لزوار المنصة.</p><p>لا تكتب كلمات المرور أو البيانات البنكية أو المعلومات الشخصية الحساسة داخل نماذج المحتوى. تُرسل الاستفسارات والاقتراحات إلى جهة التواصل عبر واتساب، ولا يوجد صندوق رسائل داخلي داخل المنصة.</p><p>تستخدم إحصائية الزوار معرّفًا عشوائيًا محفوظًا في متصفحك لتمييز الزيارات المتكررة وحساب عدد المتصفحات الفريدة وإجمالي الزيارات. ويُستخدم المعرّف نفسه لاحتساب مشاهدة وتنزيل كل مادة مرة واحدة لكل نوع يوميًا، وتُعرض هذه الأرقام للإدارة بصورة مجمعة. لا تعتمد الإحصائيات على عنوان IP أو اسمك أو بريدك الإلكتروني، ويمكن أن تتغير الأعداد إذا مسحت بيانات المتصفح أو استخدمت جهازًا آخر.</p><p>قد تُحدّث هذه السياسة إذا أضيفت وظائف جديدة أو تغيرت طريقة معالجة البيانات.</p>`,terms:`<h3>شروط الاستخدام</h3><p>استخدم MATRIX للأغراض التعليمية وبما يحترم حقوق أصحاب الملفات والمحتوى. لا ترفع مواد لا تملك حق مشاركتها، ولا تستخدم المنصة لنشر محتوى ضار أو مخالف للقانون.</p><p>قد تتغير الملفات أو تتوقف بعض الوظائف لأغراض الصيانة والتحديث. ويجب على المستخدم مراجعة الإجابات والمحتوى وعدم اعتبار المنصة بديلًا عن مصادر الدراسة الرسمية.</p>`,contact:`<h3>تواصل معنا</h3><p>محمد سامي أنور إسماعيل</p><p style="text-align:center"><a class="btn btn-ghost" href="tel:01000194770">اتصال مباشر 01000194770</a></p>`,support:(()=>{
      const en=document.documentElement.lang==='en';
      const copy=en?{
        kicker:'Help keep MATRIX growing',
        description:'Your optional contribution helps cover hosting, maintenance, and new features. All core educational services remain available to everyone.',
        amountTitle:'Choose a contribution amount',
        customLabel:'Or enter any amount you choose (EGP 30 or more)',
        placeholder:'Enter amount in EGP — no upper limit',
        usdNote:'USD equivalents are approximate reference values (about EGP 54.4 per USD on Dec 1, 2026) and may change. The actual transfer is made in EGP.',
        selected:'Selected amount:',
        notSelected:'Not selected yet',
        transfer:'Transfer via',
        beneficiary:'Beneficiary:',
        copy:'Copy InstaPay number',
        instructions:'Open InstaPay, search using the phone number, and confirm the recipient name before transferring. Enter the amount you selected in the app.',
        warning:'Manual transfer only — this is not an automatic online payment. MATRIX does not receive an automatic confirmation when you select an amount. Keep your transfer receipt.'
      }:{
        kicker:'كن سببًا في استمرار التطوير',
        description:'مساهمتك اختيارية وتساعدنا في الاستضافة والصيانة وإضافة مميزات جديدة. وكل خدمات MATRIX التعليمية الأساسية تظل متاحة للجميع.',
        amountTitle:'اختار قيمة المساهمة',
        customLabel:'أو اكتب أي مبلغ تختاره (30 جنيه أو أكثر)',
        placeholder:'اكتب المبلغ بالجنيه — بدون حد أقصى',
        usdNote:'المقابل بالدولار تقريبي للتوضيح فقط (على أساس مرجعي نحو 54.4 جنيه لكل دولار بتاريخ 1 ديسمبر 2026)، وقد يتغير سعر الصرف. التحويل الفعلي بالجنيه المصري.',
        selected:'المبلغ المختار:',
        notSelected:'لم يتم الاختيار بعد',
        transfer:'التحويل عبر',
        beneficiary:'اسم المستفيد:',
        copy:'نسخ رقم InstaPay',
        instructions:'افتح تطبيق InstaPay، وابحث برقم الهاتف، وتأكد من ظهور اسم المستفيد الصحيح قبل التحويل. اكتب المبلغ الذي اخترته بنفسك داخل التطبيق.',
        warning:'ملاحظة: التحويل يدوي وليس دفعًا إلكترونيًا تلقائيًا؛ لن تتغير أي حالة داخل MATRIX بمجرد اختيار المبلغ. احتفظ بإيصال التحويل.'
      };
      const amounts=[[30,'0.55'],[35,'0.64'],[50,'0.92'],[100,'1.84'],[200,'3.68'],[500,'9.19'],[1000,'18.38']];
      const buttons=amounts.map(([amount,usd])=>'<button type="button" class="matrix-support-amount" data-amount="'+amount+'" onclick="selectMatrixSupportAmount('+amount+')">'+(en?'EGP ':'')+amount.toLocaleString(en?'en-US':'ar-EG')+(en?'':' جنيه')+' <small style="display:block;font-size:.72em;opacity:.75;margin-top:2px">≈ $'+usd+'</small></button>').join('');
      return '<div class="matrix-support-hero"><div class="matrix-support-icon" aria-hidden="true">♥</div><span class="matrix-support-kicker">'+copy.kicker+'</span><h3>'+(en?'Support MATRIX':'ادعم MATRIX')+'</h3><p>'+copy.description+'</p></div><div class="matrix-support-panel"><strong class="matrix-support-label">'+copy.amountTitle+'</strong><div class="matrix-support-amounts" role="group" aria-label="'+copy.amountTitle+'">'+buttons+'</div><label class="field-label" for="matrixSupportCustomAmount">'+copy.customLabel+'</label><input class="field" id="matrixSupportCustomAmount" type="number" inputmode="numeric" min="30" step="1" placeholder="'+copy.placeholder+'" oninput="setMatrixSupportCustomAmount(this.value)"><p class="hint">'+copy.usdNote+'</p><div class="matrix-support-selected">'+copy.selected+' <strong id="matrixSupportSelectedAmount">'+copy.notSelected+'</strong></div></div><div class="matrix-support-payment"><div><span>'+copy.transfer+'</span><strong>InstaPay</strong></div><div class="support-number" id="supportNumber">01028068881</div><p class="matrix-support-beneficiary">'+copy.beneficiary+' <strong>سامي أنور</strong></p><button class="btn btn-red" style="width:100%" onclick="copySupportNumber()">'+copy.copy+'</button><p class="hint">'+copy.instructions+'</p><div class="warning">'+copy.warning+'</div></div>';
    })()};document.getElementById('infoTitle').textContent=({about:'من نحن',privacy:'سياسة الخصوصية',terms:'شروط الاستخدام',contact:'تواصل معنا',support:'ادعم MATRIX'})[which]||'MATRIX';document.getElementById('infoContent').innerHTML=content[which]||'';showMatrixOverlay('infoOverlay');closeSiteMenu(true);}

    let matrixSupportAmount=0;
    const MATRIX_SUPPORT_USD_RATE=54.4; // Approximate reference rate; actual contributions are transferred in EGP.
    function matrixSupportAmountLabel(value){const en=document.documentElement.lang==='en';const amount=value.toLocaleString(en?'en-US':'ar-EG')+(en?' EGP':' جنيه');return amount+' (≈ $'+(value/MATRIX_SUPPORT_USD_RATE).toFixed(2)+')';}
    function selectMatrixSupportAmount(amount){const value=Number(amount);if(!Number.isSafeInteger(value)||value<30)return;matrixSupportAmount=value;const field=document.getElementById('matrixSupportCustomAmount');if(field)field.value='';document.querySelectorAll('.matrix-support-amount').forEach(button=>button.classList.toggle('active',Number(button.dataset.amount)===value));const label=document.getElementById('matrixSupportSelectedAmount');if(label)label.textContent=matrixSupportAmountLabel(value);}
    function setMatrixSupportCustomAmount(raw){const value=Number(raw);document.querySelectorAll('.matrix-support-amount').forEach(button=>button.classList.remove('active'));const label=document.getElementById('matrixSupportSelectedAmount');const en=document.documentElement.lang==='en';if(raw===''||!Number.isFinite(value)){matrixSupportAmount=0;if(label)label.textContent=en?'Not selected yet':'لم يتم الاختيار بعد';return;}if(!Number.isSafeInteger(value)||value<30){matrixSupportAmount=0;if(label)label.textContent=en?'Minimum amount is EGP 30':'الحد الأدنى 30 جنيه';return;}matrixSupportAmount=value;if(label)label.textContent=matrixSupportAmountLabel(value);}
    async function copySupportNumber(){try{await navigator.clipboard.writeText('01028068881');window.matrixAlert(document.documentElement.lang==='en'?'InstaPay number copied.':'تم نسخ رقم InstaPay.');}catch{window.matrixAlert((document.documentElement.lang==='en'?'InstaPay number: ':'رقم InstaPay: ')+'01028068881');}}

    document.addEventListener('keydown',e=>{if(e.key==='Escape'){const open=[...document.querySelectorAll('.overlay.show')];if(open.length)closeOverlay(open[open.length-1].id);}});
    document.addEventListener('click',event=>{
      const target=event.target;
      const button=target&&typeof target.closest==='function'?target.closest('#matrixLeaderboardMenuButton'):null;
      if(!button)return;
      event.preventDefault();
      event.stopImmediatePropagation();
      try{openMatrixLeaderboard();closeSiteMenu(true);}
      catch(error){console.error('تعذر فتح قائمة المتصدرين:',error);const box=document.getElementById('matrixLeaderboardContent');if(box)box.innerHTML='<div class="empty"><strong>تعذر فتح قائمة المتصدرين</strong>أعد المحاولة بعد تحديث الصفحة.</div>';if(window.MATRIXNotify)window.MATRIXNotify('تعذر فتح قائمة المتصدرين. أعد المحاولة.','error');}
    },true);
    window.MATRIXBatchFileSelection=input=>{try{handleBatchFileSelection(input);}catch(error){console.error('MATRIX file selection failed:',error);showMessage('uploadMessage','تعذر عرض الملفات المختارة: '+(error.message||'خطأ غير معروف'),'error');}};
    window.MATRIXBatchSlotCount=value=>{try{matrixBatchSetSlotCount(value);}catch(error){console.error('MATRIX slot count failed:',error);showMessage('uploadMessage','تعذر تجهيز خانات الملفات: '+(error.message||'خطأ غير معروف'),'error');}};
    window.MATRIXBatchSlotSelection=(input,index)=>{try{handleBatchSlotSelection(input,index);}catch(error){console.error('MATRIX slot selection failed:',error);showMessage('uploadMessage','تعذر اختيار الملف: '+(error.message||'خطأ غير معروف'),'error');}};
    
    window.MATRIXBatchUpload=event=>{event?.preventDefault?.();return uploadResource().catch(error=>{console.error('MATRIX batch upload crashed:',error);showMessage('uploadMessage','توقف الرفع بسبب خطأ: '+(error.message||'خطأ غير معروف'),'error');const button=document.getElementById('uploadButton');if(button){button.disabled=false;button.textContent='رفع ونشر الملفات المحددة';}matrixBatchUploadInProgress=false;});};
    window.matrixBatchRemoveFile=matrixBatchRemoveFile;
    window.matrixBatchAddSubjectForFile=matrixBatchAddSubjectForFile;
    window.matrixBatchRemoveSubject=matrixBatchRemoveSubject;
    window.matrixBatchSetMeta=matrixBatchSetMeta;
    window.matrixBatchSetSubject=matrixBatchSetSubject;
    window.matrixBatchSetTitle=matrixBatchSetTitle;
    const matrixStartApplication=()=>{renderBatchFileSlots();history.replaceState({matrixView:'home'},'',window.location.href);init();startCountdownTicker();initQuickCarousel();updateAccountButton();document.addEventListener('keydown',matrixGlobalShortcuts);};
    if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',matrixStartApplication,{once:true});
    else matrixStartApplication();
  