(function(){
'use strict';
const DATA_FILES=['./matrix-exam-id-regular.json','./matrix-exam-id-affiliation.json'];
let records=null, loading=null, modal=null, input=null, resultsBox=null, statusBox=null, lastFocus=null, scrollYBeforeModal=0, historyEntryActive=false, closingFromHistory=false, htmlOverflowBefore='', bodyOverflowBefore='';
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function normalizeArabic(value){
 return String(value||'').normalize('NFKD')
  .replace(/[\u064B-\u065F\u0670\u0640]/g,'')
  .replace(/[أإآٱ]/g,'ا').replace(/[ى]/g,'ي').replace(/[ة]/g,'ه')
  .replace(/[ؤ]/g,'و').replace(/[ئ]/g,'ي')
  .replace(/[ًٌ]/g,'').replace(/ـ/g,'')
  .replace(/\s+/g,' ').trim().toLowerCase();
}
async function loadRecords(){
 if(records)return records;
 if(loading)return loading;
 loading=Promise.all(DATA_FILES.map(async url=>{
  const response=await fetch(url,{cache:'force-cache'});
  if(!response.ok)throw new Error('تعذر تحميل ملف بيانات الطلاب ('+response.status+')');
  return response.json();
 })).then(files=>{
  const all=[];
  files.forEach(file=>(file.records||[]).forEach(row=>all.push({
   name:row[0],seat:row[1],committee:row[2],serial:row[3],room:row[4]||'',branch:file.branch,
   searchName:normalizeArabic(row[0])
  })));
  records=all;
  return records;
 }).catch(error=>{loading=null;throw error;});
 return loading;
}
function ensureModal(){
 if(modal)return;
 const style=document.createElement('style');
 style.id='matrix-exam-id-styles';
 style.textContent=`
 .matrix-exam-id-launch-wrap{margin:14px 0 2px;padding-top:2px;display:flex;justify-content:center}
 .matrix-exam-id-launch{width:min(100%,460px)!important;min-height:56px!important;display:flex;align-items:center;justify-content:center;gap:12px;text-align:center;padding:12px 20px!important;border-radius:999px!important;border:1px solid #75404a!important;background:linear-gradient(120deg,#28151b 0%,#171216 58%,#101014 100%)!important;color:#f4e9eb!important;box-shadow:0 7px 22px #0006,0 0 0 1px #4b202a55,inset 0 1px 0 #ffffff16!important;backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);cursor:pointer;font:inherit;font-weight:800;letter-spacing:.01em;transition:transform .22s ease,border-color .22s ease,box-shadow .22s ease,filter .22s ease;will-change:transform}
 .matrix-exam-id-launch:hover{transform:translateY(-1px);border-color:#a45b66!important;box-shadow:0 10px 25px #0007,0 0 0 1px #7c354255,inset 0 1px 0 #ffffff20!important}.matrix-exam-id-launch:active{transform:scale(.985)}.matrix-exam-id-launch:focus-visible{outline:3px solid #ff7b83;outline-offset:4px}
 .matrix-exam-id-launch-icon{width:29px;height:29px;flex:0 0 29px;display:grid;place-items:center;border-radius:50%;background:linear-gradient(145deg,#43212a,#211419);border:1px solid #77404a;color:#d9a0a7;font-size:15px}
 .matrix-exam-id-launch-copy{display:grid;gap:0;min-width:0}.matrix-exam-id-launch-copy strong{font-size:.94rem;white-space:nowrap}.matrix-exam-id-launch-arrow{font-size:18px;color:#c78b94;opacity:.9}
 .matrix-exam-id-overlay{position:fixed;inset:0;z-index:10050;display:flex;align-items:center;justify-content:center;padding:14px;background:#050507c9;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .22s ease,visibility .22s ease}
 .matrix-exam-id-overlay.is-open{opacity:1;visibility:visible;pointer-events:auto}
 .matrix-exam-id-dialog{transform:translateY(12px) scale(.985);opacity:.98;transition:transform .24s cubic-bezier(.2,.8,.2,1),opacity .2s ease}.matrix-exam-id-overlay.is-open .matrix-exam-id-dialog{transform:translateY(0) scale(1);opacity:1}
 .matrix-exam-id-dialog{width:min(100%,720px);max-height:min(calc(var(--matrix-visual-height, 100dvh) - 20px),900px);display:flex;flex-direction:column;overflow:hidden;border:1px solid #a52b36;border-radius:25px;background:var(--panel,#111115);color:var(--text,#fff);box-shadow:0 28px 90px #000b,0 0 35px #e5091422}
 .matrix-exam-id-head{padding:19px 20px 15px;background:linear-gradient(120deg,#2a1017,#111115 80%);border-bottom:1px solid #ffffff18;display:flex;align-items:center;justify-content:space-between;gap:12px}
 .matrix-exam-id-head h2{font-size:1.12rem;margin:0}.matrix-exam-id-head p{margin:5px 0 0;color:#c7b9bd;font-size:.78rem}
 .matrix-exam-id-close{border:1px solid #ffffff30;background:#ffffff10;color:#fff;border-radius:12px;width:39px;height:39px;font-size:23px;cursor:pointer}
 .matrix-exam-id-body{padding:17px;overflow:auto;overscroll-behavior:contain}
 .matrix-exam-id-search-label{display:block;font-size:.84rem;font-weight:800;margin:0 0 8px}
 .matrix-exam-id-search{display:block;width:100%;min-width:0;max-width:100%;padding:15px 16px;border-radius:14px;border:1px solid var(--line,#444);background:var(--bg,#09090c);color:var(--text,#fff);font-family:inherit;font-size:16px;line-height:1.5;direction:rtl;text-align:right;outline:none;appearance:none;-webkit-appearance:none}
 .matrix-exam-id-search:focus{border-color:#98515c;box-shadow:0 0 0 3px #71303a30}
 .matrix-exam-id-form{display:grid;gap:10px}.matrix-exam-id-submit{width:100%;min-height:49px;border:1px solid #75404a;border-radius:14px;background:linear-gradient(120deg,#51232c,#29171d 65%,#171419);color:#f5e9eb;font:inherit;font-weight:850;cursor:pointer;box-shadow:0 5px 16px #0003,inset 0 1px #ffffff16;transition:transform .16s ease,border-color .16s ease,filter .16s ease}.matrix-exam-id-submit:active{transform:scale(.99)}.matrix-exam-id-submit:focus-visible{outline:2px solid #bd7882;outline-offset:3px}
 .matrix-exam-id-hint{margin:8px 2px 14px;color:var(--muted,#aaa);font-size:.75rem;line-height:1.6}
 .matrix-exam-id-status{font-size:.82rem;color:var(--muted,#aaa);margin:10px 2px}
 .matrix-exam-id-results{display:grid;gap:12px}
 .matrix-exam-id-card{border:1px solid color-mix(in srgb,var(--matrix-accent,#e50914) 45%,#555);border-radius:19px;overflow:hidden;background:linear-gradient(145deg,var(--panel2,#19191f),var(--panel,#101014));box-shadow:0 8px 24px #0002}
 .matrix-exam-id-card-top{padding:14px 16px;background:linear-gradient(115deg,#281117,#171217);color:#fff}
 .matrix-exam-id-brand{display:flex;align-items:center;justify-content:space-between;gap:10px;color:#ff9ba1;font-size:.68rem;font-weight:900;letter-spacing:.12em}
 .matrix-exam-id-student{font-size:1.05rem;font-weight:900;margin-top:9px;line-height:1.55;overflow-wrap:anywhere}
 .matrix-exam-id-card-body{padding:14px 16px}
 .matrix-exam-id-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
 .matrix-exam-id-field small{display:block;color:var(--muted,#aaa);font-size:.7rem;margin-bottom:4px}
 .matrix-exam-id-field strong{display:block;font-size:.96rem;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
 .matrix-exam-id-room{margin-top:13px;padding-top:11px;border-top:1px solid var(--line,#444);font-size:.8rem}
 .matrix-exam-id-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
 .matrix-exam-id-actions button{border:1px solid var(--line,#444);border-radius:10px;padding:8px 11px;background:var(--bg,#09090c);color:var(--text,#fff);font:inherit;font-size:.75rem;cursor:pointer}
 .matrix-exam-id-actions button.primary{background:var(--matrix-accent,#e50914);border-color:var(--matrix-accent,#e50914);color:#fff}
 .matrix-exam-id-duplicate{margin-top:10px;color:#d99b35;font-size:.72rem;line-height:1.5}
 .matrix-exam-id-empty{padding:25px 15px;text-align:center;border:1px dashed var(--line,#444);border-radius:15px;color:var(--muted,#aaa);line-height:1.8}
 @media(max-width:520px){.matrix-exam-id-overlay{padding:8px;align-items:center}.matrix-exam-id-dialog{max-height:calc(var(--matrix-visual-height, 100dvh) - 16px);border-radius:22px}.matrix-exam-id-body{padding:13px}.matrix-exam-id-head{padding:16px}.matrix-exam-id-fields{gap:10px}.matrix-exam-id-field strong{font-size:.9rem}}
 @media print{body>*:not(.matrix-exam-id-overlay){display:none!important}.matrix-exam-id-overlay{position:static!important;display:block!important;background:#fff!important;padding:0!important}.matrix-exam-id-dialog{max-height:none!important;box-shadow:none!important;border:0!important;background:#fff!important;color:#111!important}.matrix-exam-id-head,.matrix-exam-id-search-label,.matrix-exam-id-search,.matrix-exam-id-hint,.matrix-exam-id-status,.matrix-exam-id-actions,.matrix-exam-id-close{display:none!important}.matrix-exam-id-body{overflow:visible!important;padding:0!important}.matrix-exam-id-card{break-inside:avoid;background:#fff!important;color:#111!important}.matrix-exam-id-card-top{background:#222!important;print-color-adjust:exact;-webkit-print-color-adjust:exact}.matrix-exam-id-field strong{color:#111!important}}
 `;
 document.head.appendChild(style);
 modal=document.createElement('div');modal.className='matrix-exam-id-overlay';modal.id='matrixExamIdOverlay';modal.setAttribute('role','presentation');
 modal.innerHTML='<section class="matrix-exam-id-dialog" role="dialog" aria-modal="true" aria-labelledby="matrixExamIdTitle"><header class="matrix-exam-id-head"><div><h2 id="matrixExamIdTitle">بياناتك في الامتحان</h2><p>MATRIX EXAM ID · استعلام رقم الجلوس واللجنة</p></div><button type="button" class="matrix-exam-id-close" aria-label="إغلاق">×</button></header><div class="matrix-exam-id-body"><form class="matrix-exam-id-form" id="matrixExamIdForm" novalidate><label class="matrix-exam-id-search-label" for="matrixExamIdSearch">اكتب اسمك بالكامل</label><input id="matrixExamIdSearch" class="matrix-exam-id-search" type="text" dir="rtl" inputmode="text" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="اكتب اسمك هنا"><button class="matrix-exam-id-submit" type="submit"><span aria-hidden="true">⌕</span> بحث عن بياناتي</button></form><p class="matrix-exam-id-hint">اكتب الاسم أولًا، ثم اضغط بحث لعرض بياناتك.</p><div class="matrix-exam-id-status" id="matrixExamIdStatus" aria-live="polite">بانتظار كتابة الاسم والضغط على بحث.</div><div class="matrix-exam-id-results" id="matrixExamIdResults" aria-live="polite"></div></div></section>';
 document.body.appendChild(modal);
 input=modal.querySelector('#matrixExamIdSearch');resultsBox=modal.querySelector('#matrixExamIdResults');statusBox=modal.querySelector('#matrixExamIdStatus');
 modal.querySelector('.matrix-exam-id-close').addEventListener('click',closeMatrixExamId);
 modal.addEventListener('click',e=>{if(e.target===modal)closeMatrixExamId();});
 const searchForm=modal.querySelector('#matrixExamIdForm');
 searchForm.addEventListener('submit',event=>{event.preventDefault();renderResults();});
 input.addEventListener('input',()=>{resultsBox.innerHTML='';statusBox.textContent='اضغط «بحث عن بياناتي» بعد الانتهاء من كتابة الاسم.';});
 resultsBox.addEventListener('click',handleCardAction);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('is-open'))closeMatrixExamId();});
}
function openMatrixExamId(){
 ensureModal();
 if(modal.classList.contains('is-open'))return;
 lastFocus=document.activeElement;
 scrollYBeforeModal=window.scrollY||window.pageYOffset||0;
 modal.classList.add('is-open');
 htmlOverflowBefore=document.documentElement.style.overflow;
 bodyOverflowBefore=document.body.style.overflow;
 document.documentElement.style.overflow='hidden';
 document.body.style.overflow='hidden';
 input.value='';
 resultsBox.innerHTML='';
 statusBox.textContent='جارٍ تجهيز البحث...';
 if(!historyEntryActive){
  history.pushState({matrixExamId:true},'',window.location.href);
  historyEntryActive=true;
 }
 requestAnimationFrame(()=>{if(modal&&modal.classList.contains('is-open'))input.focus({preventScroll:true});});
 loadRecords().then(()=>{if(!input.value)statusBox.textContent='اكتب اسمك للعثور على بياناتك.';}).catch(error=>{statusBox.textContent=error.message||'تعذر تحميل البيانات. حاول مرة أخرى.';});
}
function restorePageScroll(){
 document.documentElement.style.overflow=htmlOverflowBefore;
 document.body.style.overflow=bodyOverflowBefore;
 window.scrollTo(0,scrollYBeforeModal);
}
function closeMatrixExamId(fromHistory){
 if(!modal||!modal.classList.contains('is-open'))return;
 modal.classList.remove('is-open');
 if(input&&input.blur)input.blur();
 restorePageScroll();
 if(historyEntryActive&&!fromHistory&&!closingFromHistory){
  closingFromHistory=true;
  history.back();
 }else{
  historyEntryActive=false;
  closingFromHistory=false;
 }
 if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true});
}
function syncExamViewport(){const vv=window.visualViewport;const h=vv&&vv.height?vv.height:window.innerHeight;document.documentElement.style.setProperty('--matrix-visual-height',Math.round(h)+'px');}
if(window.visualViewport){window.visualViewport.addEventListener('resize',syncExamViewport);}window.addEventListener('resize',syncExamViewport);
function matrixKeyboardVisible(){
 if(!window.visualViewport)return false;
 return window.innerHeight-window.visualViewport.height>140;
}
window.addEventListener('popstate',()=>{
 if(!modal||!modal.classList.contains('is-open')){historyEntryActive=false;closingFromHistory=false;return;}
 if(matrixKeyboardVisible()){
  history.pushState({matrixExamId:true},'',window.location.href);
  input.blur();
  historyEntryActive=true;
  return;
 }
 closeMatrixExamId(true);
});

function renderResults(){
 const query=normalizeArabic(input.value);
 resultsBox.innerHTML='';
 if(query.length<2){statusBox.textContent='اكتب حرفين على الأقل، ثم اضغط بحث.';return;}
 if(!records){statusBox.textContent='جارٍ تحميل قاعدة البيانات...';return;}
 const tokens=query.split(' ').filter(Boolean);
 const found=records.filter(r=>tokens.every(token=>r.searchName.includes(token)));
 found.sort((a,b)=>{
  const ae=a.searchName===query?0:a.searchName.startsWith(query)?1:2;
  const be=b.searchName===query?0:b.searchName.startsWith(query)?1:2;
  return ae-be||a.name.localeCompare(b.name,'ar');
 });
 statusBox.textContent=found.length?('تم العثور على '+found.length.toLocaleString('ar-EG')+' نتيجة مطابقة'):'لم نعثر على اسم مطابق. جرّب كتابة الاسم بطريقة أخرى.';
 if(!found.length){resultsBox.innerHTML='<div class="matrix-exam-id-empty">لم نعثر على نتائج بهذا الاسم.<br>جرّب حذف اسم العائلة أو كتابة الاسم الأول والثاني.</div>';return;}
 const duplicateSeats=new Set(['202310201']);
 resultsBox.innerHTML=found.map((r,i)=>{
  const details=[r.name,r.seat,'لجنة '+r.committee,'المسلسل '+r.serial,r.branch,r.room].filter(Boolean).join(' | ');
  return '<article class="matrix-exam-id-card" data-copy="'+escapeHTML(details)+'"><div class="matrix-exam-id-card-top"><div class="matrix-exam-id-brand"><span>MATRIX</span><span>EXAM ID · '+escapeHTML(r.branch)+'</span></div><div class="matrix-exam-id-student">'+escapeHTML(r.name)+'</div></div><div class="matrix-exam-id-card-body"><div class="matrix-exam-id-fields"><div class="matrix-exam-id-field"><small>رقم الجلوس</small><strong>'+escapeHTML(r.seat)+'</strong></div><div class="matrix-exam-id-field"><small>رقم اللجنة</small><strong>'+escapeHTML(r.committee)+'</strong></div><div class="matrix-exam-id-field"><small>المسلسل</small><strong>'+escapeHTML(r.serial)+'</strong></div><div class="matrix-exam-id-field"><small>الشعبة</small><strong>'+escapeHTML(r.branch)+'</strong></div></div>'+(r.room?'<div class="matrix-exam-id-room"><b>مكان اللجنة:</b> '+escapeHTML(r.room)+'</div>':'')+(duplicateSeats.has(r.seat)?'<div class="matrix-exam-id-duplicate">تنبيه: رقم الجلوس هذا مكرر في كشف المصدر باسمين مختلفين؛ يرجى مراجعة الكلية للتأكد.</div>':'')+'<div class="matrix-exam-id-actions"><button type="button" class="primary" data-action="copy">نسخ البيانات</button><button type="button" data-action="share">مشاركة</button><button type="button" data-action="print">طباعة / حفظ PDF</button></div></div></article>';
 }).join('');
}
async function handleCardAction(event){
 const button=event.target.closest('button[data-action]');if(!button)return;
 const card=button.closest('.matrix-exam-id-card');if(!card)return;
 const value=card.getAttribute('data-copy')||'';
 if(button.dataset.action==='print'){window.print();return;}
 if(button.dataset.action==='share'){
  if(navigator.share){try{await navigator.share({title:'بيانات الامتحان - MATRIX',text:value});return;}catch(e){if(e.name==='AbortError')return;}}
 }
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(value);}else throw new Error('clipboard unavailable');}
 catch(e){const area=document.createElement('textarea');area.value=value;area.style.position='fixed';area.style.opacity='0';document.body.appendChild(area);area.select();document.execCommand('copy');area.remove();}
 const old=button.textContent;button.textContent='تم النسخ';setTimeout(()=>button.textContent=old,1300);
}
syncExamViewport();
ensureModal();
window.openMatrixExamId=openMatrixExamId;
})();