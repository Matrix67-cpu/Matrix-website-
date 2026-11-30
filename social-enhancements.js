'use strict';
(()=>{
const ownerId='6174e3fa-1772-4942-8118-bdf87df28e65';
let adminRows=[],receiptChannel=null,holdTimer=null;
const style=document.createElement('style');
style.textContent='.dm-admin-row{display:flex;align-items:center;gap:7px;margin:3px 4px;padding:6px 7px;border:1px solid #ffffff12;border-radius:11px;background:#ffffff04}.dm-admin-row .dm-item{flex:1;min-width:0;border:0;padding:5px;background:transparent}.dm-admin-row .avatar{background-position:center;background-size:cover}.dm-admin-menu{position:relative}.dm-admin-menu>button{width:30px;height:30px;border:1px solid #ffffff20;border-radius:9px;background:#ffffff08;color:#eee;font-size:1.2rem}.dm-admin-menu-pop{position:absolute;z-index:140;right:0;top:34px;min-width:170px;padding:6px;border:1px solid #ffffff24;border-radius:12px;background:#1a1a20;box-shadow:0 12px 35px #0009}.dm-admin-menu-pop button{display:block;width:100%;padding:9px;border:0;border-radius:8px;background:transparent;color:#eee;text-align:right;font-size:.78rem}.matrix-enhance-overlay{position:fixed;inset:0;z-index:12000;display:grid;place-items:center;padding:16px;background:#000b;backdrop-filter:blur(10px)}.matrix-enhance-overlay.hidden{display:none!important}.matrix-enhance-card{width:min(480px,100%);max-height:78dvh;display:flex;flex-direction:column;overflow:hidden;border:1px solid #ffffff25;border-radius:20px;background:#15151b}.matrix-enhance-head{display:flex;align-items:center;justify-content:space-between;padding:16px 18px;border-bottom:1px solid #ffffff15}.matrix-enhance-head h3{margin:0;font-size:1rem}.matrix-enhance-head button{width:32px;height:32px;border:0;border-radius:9px;background:#ffffff12;color:#fff;font-size:1.2rem}.matrix-enhance-search{margin:13px 15px 8px;padding:11px 13px;border:1px solid #44444d;border-radius:11px;background:#09090d;color:#fff}.matrix-enhance-results,.matrix-read-info{min-height:80px;overflow:auto;padding:0 12px 14px}.matrix-enhance-result,.matrix-reader{display:flex;align-items:center;gap:10px;padding:10px;border-bottom:1px solid #ffffff10}.matrix-enhance-result>span:nth-child(2),.matrix-reader-copy{flex:1;min-width:0}.matrix-enhance-result small,.matrix-reader-copy small{display:block;color:#aaa;font-size:.7rem}.matrix-enhance-result button{width:34px;height:34px;border:1px solid #2f8051;border-radius:10px;background:#123322;color:#9af0b7;font-size:1.2rem}.matrix-enhance-results [data-msg-action]{display:block;width:100%;padding:11px;border:0;border-bottom:1px solid #ffffff12;background:transparent;color:#eee;text-align:right;font:inherit;font-size:.82rem}.matrix-enhance-results [data-msg-action]:hover{background:#ffffff10}.matrix-enhance-empty{padding:18px 10px;text-align:center;color:#aaa;font-size:.8rem}.matrix-read-status{margin:3px;text-align:right;color:#999;font-size:.67rem}.matrix-read-status.read{color:#53b9ff}.matrix-reader-avatar{width:34px;height:34px;display:grid;place-items:center;border-radius:50%;background:#4b1720;border:1px solid #8c3541;font-weight:800}.member-state .last-seen{color:#aaa;font-size:.62rem}';
document.head.appendChild(style);
const memberActionModal=overlay('matrixMemberActions','إدارة العضو','<div id="matrixMemberActionList" class="matrix-enhance-results"></div>');
let memberActionTarget=null;
window.openMatrixMemberActions=function(id){
 if(!isModerator||!id||id===user?.id)return;
 const member=directoryCache.find(x=>x.user_id===id);if(!member)return;
 memberActionTarget=id;
 const restriction=member.restriction||{};
 const banned=!!restriction.banned_until&&(restriction.banned_until==='infinity'||new Date(restriction.banned_until)>new Date());
 const ownerUser=user.id===ownerId;
 const actions=['<button data-member-action="message">✉ مراسلة العضو</button>'];
 if(ownerUser&&member.member_role!=='owner')actions.push('<button data-member-action="role">'+(member.member_role==='admin'?'إزالة صلاحية الأدمن':'تعيين كأدمن')+'</button>');
 if(banned)actions.push('<button data-member-action="unban">✓ إلغاء الحظر</button>');
 else actions.push('<button data-member-action="ban60">⛔ حظر لمدة ساعة</button><button data-member-action="ban1440">⛔ حظر لمدة 24 ساعة</button><button data-member-action="remove">🚫 إزالة من MATRIX Social</button>');
 $('matrixMemberActionList').innerHTML=actions.join('');
 memberActionModal.classList.remove('hidden');
};
memberActionModal.addEventListener('click',async e=>{
 const b=e.target.closest('[data-member-action]');if(!b)return;
 const id=memberActionTarget,member=directoryCache.find(x=>x.user_id===id);if(!id||!member)return;
 const action=b.dataset.memberAction;memberActionModal.classList.add('hidden');
 if(action==='message'){startDirectoryDM(id,member.username||'عضو');return;}
 if(action==='role'){manageMemberRole(id,member.username||'عضو',member.member_role);return;}
 if(action==='unban'){const {data,error}=await sbClient.rpc('matrix_social_clear_restriction',{p_user_id:id,p_action:'ban'});if(error||!data){toast(error?.message||'تعذر إلغاء الحظر.');return;}toast('تم إلغاء الحظر.');await loadMembers();return;}
 if(action==='remove'){
  if(!confirm('سيتم إيقاف العضو عن دخول MATRIX Social حتى ترفع الحظر يدويًا. لن يتم حذف حساب MATRIX أو رسائله. هل تريد المتابعة؟'))return;
  const {data,error}=await sbClient.rpc('matrix_social_moderate_minutes',{p_user_id:id,p_minutes:5256000,p_reason:'إزالة العضو من MATRIX Social بواسطة الإدارة',p_action:'ban'});
  if(error||!data){toast(error?.message||'تعذر إزالة العضو.');return;}
  toast('تم إيقاف العضو عن MATRIX Social. يمكنك إلغاء الحظر من قائمته.');await loadMembers();return;
 }
 if(action==='ban60'||action==='ban1440'){
  const minutes=action==='ban60'?60:1440;
  const {data,error}=await sbClient.rpc('matrix_social_moderate_minutes',{p_user_id:id,p_minutes:minutes,p_reason:'إجراء إدارة MATRIX Social',p_action:'ban'});
  if(error||!data){toast(error?.message||'تعذر تطبيق الحظر.');return;}
  toast(minutes===60?'تم حظر العضو لمدة ساعة.':'تم حظر العضو لمدة 24 ساعة.');await loadMembers();
 }
});

function overlay(id,title,body){let e=document.getElementById(id);if(e)return e;e=document.createElement('div');e.id=id;e.className='matrix-enhance-overlay hidden';e.innerHTML='<section class="matrix-enhance-card"><header class="matrix-enhance-head"><h3>'+title+'</h3><button type="button" data-enhance-close>×</button></header>'+body+'</section>';e.onclick=x=>{if(x.target===e||x.target.closest('[data-enhance-close]'))e.classList.add('hidden');};document.body.appendChild(e);return e;}
const adminModal=overlay('matrixAdminPicker','إضافة أدمن جديد','<input id="matrixAdminSearch" class="matrix-enhance-search" type="search" placeholder="اكتب اسم المستخدم حرفًا حرفًا..."><div id="matrixAdminResults" class="matrix-enhance-results"></div>');
const readerModal=overlay('matrixReadInfo','معلومات الرسالة','<div id="matrixReadInfoBody" class="matrix-read-info"></div>');
const contextModal=overlay('matrixMessageContext','خيارات الرسالة','<div></div>');
let contextMessageId=null;
contextModal.addEventListener('click',async e=>{
 const action=e.target.closest('[data-msg-action]');if(!action)return;
 const id=contextMessageId,kind=action.dataset.msgAction;contextModal.classList.add('hidden');
 if(kind==='info')showReaders(id);
 else if(kind==='copy'){const text=document.querySelector('[data-message="'+id+'"] .bubble')?.innerText||'';try{await navigator.clipboard.writeText(text);toast('تم نسخ الرسالة.');}catch(_){toast('تعذر النسخ من هذا المتصفح.');}}
 else if(kind==='reply')socialReply(id);
 else if(kind==='react')openReactionPicker(id);
 else if(kind==='edit')openMessageEditor(id);
 else if(kind==='report')reportMessage(id);
 else if(kind==='delete')deleteMessage(id);
});

const owner=()=>user?.id===ownerId,initial=n=>String(n||'M').trim().slice(0,1).toUpperCase();
async function loadAdminDMs(){
 if(!isModerator){$('dmSection')?.classList.add('hidden');$('dmList').innerHTML='';return;}
 $('dmSection')?.classList.remove('hidden');$('newDmButton')?.classList.toggle('hidden',!owner());
 const {data,error}=await sbClient.rpc('matrix_social_list_admins');if(error){$('dmList').innerHTML='';console.error(error);return;}
 adminRows=data||[];const peers=adminRows.filter(a=>a.user_id!==user.id);if(!peers.length){$('dmList').innerHTML='';return;}
 const {data:threads}=await sbClient.from('matrix_social_dm_threads').select('id,member_low,member_high').or('member_low.eq.'+user.id+',member_high.eq.'+user.id).limit(100);
 const tm=new Map((threads||[]).map(t=>[t.member_low===user.id?t.member_high:t.member_low,t]));
 for(const a of peers)if(!tm.has(a.user_id)){const {data:id}=await sbClient.rpc('matrix_social_start_dm',{p_other_user:a.user_id});if(id)tm.set(a.user_id,{id});}
 const ordered=[...adminRows.filter(a=>a.user_id===ownerId),...adminRows.filter(a=>a.user_id!==ownerId&&a.user_id!==user.id),...adminRows.filter(a=>a.user_id===user.id)];
 $('dmList').innerHTML=ordered.map(a=>{const self=a.user_id===user.id,n=a.display_label||a.username||'MATRIX',t=tm.get(a.user_id);if(self)return '<div class="dm-admin-row"><span class="avatar">'+initial(n)+'</span><span class="group-copy"><strong>'+escapeHtml(n)+' · أنت</strong><small>'+(owner()?'Owner':'Administrator')+'</small></span></div>';if(!t)return '';return '<div class="dm-admin-row"><button class="dm-item" data-dm="'+t.id+'" data-other="'+a.user_id+'" data-name="'+escapeHtml(n)+'"><span class="avatar" '+(a.avatar_url?'style="background-image:url(\''+escapeHtml(a.avatar_url)+'\')"':'')+'>'+(!a.avatar_url?escapeHtml(initial(n)):'')+'</span><span>'+escapeHtml(n)+'</span></button>'+(owner()?'<div class="dm-admin-menu"><button data-admin-menu="'+a.user_id+'">⋮</button></div>':'')+'</div>';}).join('');
 $('dmList').querySelectorAll('[data-dm]').forEach(b=>b.onclick=()=>openDirectThread(b.dataset.dm,b.dataset.other,b.dataset.name));
 $('dmList').querySelectorAll('[data-admin-menu]').forEach(b=>b.onclick=e=>{e.stopPropagation();document.querySelectorAll('.dm-admin-menu-pop').forEach(x=>x.remove());const p=document.createElement('div');p.className='dm-admin-menu-pop';p.innerHTML='<button data-add-admin>＋ إضافة أدمن آخر</button><button data-edit-admin="'+b.dataset.adminMenu+'">✎ تعديل الاسم الظاهر</button><button data-remove-admin="'+b.dataset.adminMenu+'">⌫ إزالة الإدارة</button>';b.parentElement.appendChild(p);});
 $('dmList').querySelectorAll('[data-add-admin]').forEach(b=>b.onclick=()=>openAdminPicker());
$('dmList').querySelectorAll('[data-edit-admin]').forEach(b=>b.onclick=async()=>{const a=adminRows.find(x=>x.user_id===b.dataset.editAdmin),v=prompt('الاسم الظاهر:',a?.display_label||a?.username||'');if(v===null)return;const {data,error}=await sbClient.rpc('matrix_social_set_moderator_label',{p_user_id:b.dataset.editAdmin,p_label:v.trim()});if(error||!data){toast(error?.message||'تعذر تعديل الاسم.');return;}await loadAdminDMs();});
 $('dmList').querySelectorAll('[data-remove-admin]').forEach(b=>b.onclick=async()=>{const {data,error}=await sbClient.rpc('matrix_social_revoke_moderator',{p_user_id:b.dataset.removeAdmin});if(error||!data){toast(error?.message||'تعذر إزالة الإدارة.');return;}await loadAdminDMs();toast('تمت إزالة صلاحية الإدارة دون حذف الحساب أو المحادثات.');});
}
async function openAdminPicker(){
 if(!owner())return;adminModal.classList.remove('hidden');$('matrixAdminSearch').value='';$('matrixAdminResults').innerHTML='<div class="matrix-enhance-empty">جارٍ تحميل الأعضاء...</div>';
 const {data,error}=await sbClient.rpc('matrix_social_list_directory');if(error){$('matrixAdminResults').innerHTML='<div class="matrix-enhance-empty">تعذر تحميل الأعضاء.</div>';return;}
 adminModal.dataset.people=JSON.stringify((data||[]).filter(x=>x.member_role==='student'));renderCandidates('');$('matrixAdminSearch').focus();
}
function renderCandidates(q){let all=[];try{all=JSON.parse(adminModal.dataset.people||'[]');}catch(_){}const term=String(q||'').trim().toLocaleLowerCase('ar'),found=all.filter(x=>String(x.username||'').toLocaleLowerCase('ar').includes(term)).slice(0,40);$('matrixAdminResults').innerHTML=found.map(x=>'<div class="matrix-enhance-result"><span class="member-avatar">'+initial(x.username)+'</span><span><strong>'+escapeHtml(x.username)+'</strong><small>سيتم تعيينه كأدمن</small></span><button data-promote="'+x.user_id+'">＋</button></div>').join('')||'<div class="matrix-enhance-empty">'+(term?'لا توجد نتائج.':'اكتب اسم المستخدم للبحث.')+'</div>';$('matrixAdminResults').querySelectorAll('[data-promote]').forEach(b=>b.onclick=async()=>{b.disabled=true;const id=b.dataset.promote,{data:ok,error}=await sbClient.rpc('matrix_social_grant_moderator',{p_user_id:id});if(error||!ok){b.disabled=false;toast(error?.message||'تعذر إضافة الأدمن.');return;}await sbClient.rpc('matrix_social_start_dm',{p_other_user:id});adminModal.classList.add('hidden');await loadAdminDMs();toast('تمت إضافة الأدمن إلى القائمة.');});}
$('newDmButton').onclick=openAdminPicker;$('matrixAdminSearch').oninput=e=>renderCandidates(e.target.value);
document.addEventListener('click',e=>{if(!e.target.closest('.dm-admin-menu'))document.querySelectorAll('.dm-admin-menu-pop').forEach(x=>x.remove());});
loadDMs=loadAdminDMs;
const baseStartSocial=startSocial;
startSocial=async function(){await baseStartSocial();await loadAdminDMs();if(isModerator){if(rosterChannel)sbClient.removeChannel(rosterChannel);rosterChannel=sbClient.channel('matrix-social-admin-roster').on('postgres_changes',{event:'*',schema:'public',table:'matrix_social_moderators'},()=>loadAdminDMs()).subscribe();}};
let rosterChannel=null;
const baseManageRole=manageMemberRole;
manageMemberRole=async function(...args){await baseManageRole(...args);await loadAdminDMs();};
const baseRender=renderMessage;
renderMessage=function(m){let h=baseRender(m);if(isModerator)h=h.replace(/<\/div><\/article>$/,'<div class="matrix-read-status" data-read-status="'+m.id+'">✓</div></div></article>');return h;};
async function refreshReceipts(){if(!activeGroup||!user||!isModerator)return;const ids=[...document.querySelectorAll('#messages [data-message]')].map(x=>x.dataset.message);if(!ids.length)return;const {data,error}=await sbClient.rpc('matrix_social_message_readers_bulk',{p_message_ids:ids,p_is_dm:!!activeGroup.isDM});if(error)return;const map=new Map();(data||[]).forEach(r=>{if(!map.has(r.message_id))map.set(r.message_id,[]);map.get(r.message_id).push(r);});ids.forEach(id=>{const n=document.querySelector('[data-read-status="'+id+'"]');if(!n)return;const count=(map.get(id)||[]).length;n.textContent=count?'✓✓ · '+count:'✓';n.classList.toggle('read',count>0);});}
async function markRead(){if(!activeGroup||!user||document.hidden||!$('chatPanel')?.classList.contains('show'))return;const ids=[...document.querySelectorAll('#messages [data-message][data-sender]:not([data-sender="'+user.id+'"])')].map(x=>x.dataset.message);if(ids.length){const rpc=activeGroup.isDM?'matrix_social_mark_dm_read':'matrix_social_mark_group_read',args=activeGroup.isDM?{p_thread_id:activeGroup.id,p_message_ids:ids}:{p_group_id:activeGroup.id,p_message_ids:ids};await sbClient.rpc(rpc,args);}await refreshReceipts();}
async function showReaders(id){if(!isModerator)return;readerModal.classList.remove('hidden');$('matrixReadInfoBody').innerHTML='<div class="matrix-enhance-empty">جارٍ التحميل...</div>';const {data,error}=await sbClient.rpc('matrix_social_message_readers_bulk',{p_message_ids:[id],p_is_dm:!!activeGroup?.isDM});if(error){$('matrixReadInfoBody').textContent='تعذر تحميل معلومات القراءة.';return;}const rows=data||[];$('matrixReadInfoBody').innerHTML=rows.map(r=>'<div class="matrix-reader"><span class="matrix-reader-avatar">'+initial(r.username)+'</span><span class="matrix-reader-copy"><strong>'+escapeHtml(r.username||'عضو')+'</strong></span></div>').join('')||'<div class="matrix-enhance-empty">لم يقرأ الرسالة أي عضو آخر حتى الآن.</div>';}
function showMessageContext(id){
 const article=document.querySelector('[data-message="'+id+'"]');if(!article)return;
 contextMessageId=id;const mine=article.dataset.sender===user?.id;
 const actions=(isModerator?'<button data-msg-action="info">ⓘ معلومات الرسالة · من قرأها؟</button>':'')+
 '<button data-msg-action="react">❤️ تفاعل مع الرسالة</button><button data-msg-action="copy">نسخ الرسالة</button><button data-msg-action="reply">رد على الرسالة</button><button data-msg-action="report">إبلاغ</button>'+
 (mine?'<button data-msg-action="edit">✎ تعديل الرسالة</button>':'')+
 (isModerator||mine?'<button data-msg-action="delete">حذف الرسالة</button>':'');
 contextModal.querySelector('.matrix-enhance-card').innerHTML='<header class="matrix-enhance-head"><h3>خيارات الرسالة</h3><button type="button" data-enhance-close>×</button></header><div class="matrix-enhance-results">'+actions+'</div>';
 contextModal.classList.remove('hidden');
}
async function openMessageEditor(id){
 const article=document.querySelector('[data-message="'+id+'"]');
 if(!article||article.dataset.sender!==user?.id){toast('تقدر تعدّل رسائلك أنت فقط.');return;}
 const table=activeGroup?.isDM?'matrix_social_dm_messages':'matrix_social_messages';
 const {data,error}=await sbClient.from(table).select('body').eq('id',id).eq('sender_id',user.id).maybeSingle();
 if(error||!data){toast('تعذر تحميل الرسالة للتعديل.');return;}
 const card=contextModal.querySelector('.matrix-enhance-card');
 card.innerHTML='<header class="matrix-enhance-head"><h3>تعديل الرسالة</h3><button type="button" data-enhance-close>×</button></header><div class="matrix-enhance-results" style="padding:14px"><textarea id="matrixMessageEditText" rows="5" maxlength="8000" style="width:100%;resize:vertical;min-height:120px;padding:12px;border:1px solid #45454f;border-radius:12px;background:#09090d;color:#fff;font:inherit"></textarea><div style="display:flex;gap:8px;margin-top:10px"><button type="button" id="matrixMessageEditSave" style="flex:1;padding:10px;border:0;border-radius:10px;background:#a52230;color:#fff;font-weight:800">حفظ التعديل</button><button type="button" data-enhance-close style="padding:10px 14px;border:1px solid #444;border-radius:10px;background:#222;color:#fff">إلغاء</button></div></div>';
 const field=card.querySelector('#matrixMessageEditText');field.value=data.body||'';field.focus();
 card.querySelector('#matrixMessageEditSave').onclick=async()=>{
  const body=field.value.trim();if(!body){toast('لا يمكن حفظ رسالة فارغة.');return;}
  const {error:updateError}=await sbClient.from(table).update({body,edited_at:new Date().toISOString()}).eq('id',id).eq('sender_id',user.id);
  if(updateError){toast('تعذر حفظ التعديل: '+updateError.message);return;}
  contextModal.classList.add('hidden');await loadMessages();toast('تم تعديل الرسالة.');
 };
 contextModal.classList.remove('hidden');
}
const baseLoadMessages=loadMessages;loadMessages=async function(){await baseLoadMessages();await markRead();};
const baseLoadOlderMessages=loadOlderMessages;loadOlderMessages=async function(){await baseLoadOlderMessages();await markRead();};
const baseAppend=appendMessage;appendMessage=function(m){baseAppend(m);if(m?.sender_id!==user?.id)setTimeout(markRead,100);};
const baseSubscribe=subscribeMessages;subscribeMessages=function(){baseSubscribe();if(receiptChannel)sbClient.removeChannel(receiptChannel);const table=activeGroup?.isDM?'matrix_social_dm_read_receipts':'matrix_social_group_read_receipts';receiptChannel=sbClient.channel('matrix-social-receipts:'+activeGroup.id).on('postgres_changes',{event:'INSERT',schema:'public',table},refreshReceipts).subscribe();};
$('messages').addEventListener('contextmenu',e=>{const m=e.target.closest('[data-message]');if(m&&!('ontouchstart'in window)){e.preventDefault();showMessageContext(m.dataset.message);}});
const baseLoadMembers=loadMembers;
loadMembers=async function(){await baseLoadMembers();if(!directoryCache?.length)return;const {data}=await sbClient.from('matrix_social_profiles').select('user_id,last_seen_at').in('user_id',directoryCache.map(x=>x.user_id));const map=new Map((data||[]).map(x=>[x.user_id,x.last_seen_at]));directoryCache=directoryCache.map(x=>({...x,last_seen_at:map.get(x.user_id)||null}));renderMembers();};
const baseRenderMembers=renderMembers;
renderMembers=function(){baseRenderMembers();document.querySelectorAll('.member-row[data-member-id]').forEach(row=>{const p=directoryCache.find(x=>x.user_id===row.dataset.memberId),s=row.querySelector('.member-state');if(!p||!s||presenceStateCache[p.user_id])return;s.innerHTML=p.last_seen_at?'<i class="offline"></i><span class="last-seen">آخر ظهور '+escapeHtml(new Date(p.last_seen_at).toLocaleString('ar-EG',{dateStyle:'short',timeStyle:'short'}))+'</span>':'<i class="offline"></i>غير متصل';});};
const baseSignOut=signOut;signOut=async function(){await sbClient.rpc('matrix_social_touch_presence',{p_online:false});return baseSignOut();};
const basePresence=setupPresence;
setupPresence=async function(){await sbClient.rpc('matrix_social_touch_presence',{p_online:true});window.setInterval(()=>{if(user)sbClient.rpc('matrix_social_touch_presence',{p_online:true});},60000);window.addEventListener('pagehide',()=>sbClient.rpc('matrix_social_touch_presence',{p_online:false}),{once:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden)sbClient.rpc('matrix_social_touch_presence',{p_online:true});});await basePresence();};

window.addEventListener('focus',()=>{if(activeGroup)setTimeout(markRead,150);});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&activeGroup)setTimeout(markRead,150);});

/* MATRIX Social interaction + responsive + presence reliability patch */
const mobileUXStyle=document.createElement('style');
mobileUXStyle.textContent=".message{position:relative;touch-action:pan-y}.message .msg-actions{flex-wrap:wrap;max-width:100%;gap:4px}.message .msg-actions button{white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;line-height:1.35}.matrix-reaction-pop{position:fixed;z-index:13000;left:50%;bottom:calc(76px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(94vw,430px);padding:10px;border:1px solid #ffffff26;border-radius:18px;background:#17171d;box-shadow:0 14px 48px #000b;display:flex;flex-direction:column;gap:8px}.matrix-reaction-pop.hidden{display:none}.matrix-reaction-pop-head{display:flex;align-items:center;justify-content:space-between;color:#aaa;font-size:.72rem;padding:0 3px}.matrix-reaction-pop-head button{border:0;background:transparent;color:#eee;font-size:1.15rem;padding:2px 7px}.matrix-reaction-strip{display:flex;gap:5px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:thin;padding:4px 1px;touch-action:pan-x}.matrix-reaction-strip button{flex:0 0 42px;width:42px;height:42px;border:1px solid transparent;border-radius:13px;background:#ffffff0b;font-size:1.55rem;display:grid;place-items:center}.matrix-reaction-strip button:active{transform:scale(1.14);background:#6b202a}.matrix-reaction-all{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:3px;max-height:180px;overflow-y:auto;overscroll-behavior:contain;padding:3px;touch-action:pan-y}.matrix-reaction-all button{min-width:0;border:0;border-radius:9px;background:transparent;font-size:1.35rem;padding:5px 0}.matrix-reaction-all button:active{background:#ffffff1a}.matrix-report-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;padding:12px}.matrix-report-options button{min-width:0;border:1px solid #ffffff1c;border-radius:11px;background:#ffffff09;color:#eee;padding:10px 7px;font-size:.78rem}.matrix-report-options button.danger{border-color:#8b3039;background:#48141c}.matrix-report-note{padding:0 14px 12px;color:#aaa;font-size:.72rem}.member-state{white-space:nowrap}@media(max-width:650px){.app{height:100dvh;min-height:0;grid-template-columns:minmax(0,1fr)}.main{min-width:0;width:100%;height:100dvh}.topbar{min-height:56px;padding:0 8px;gap:5px}.top-actions{gap:3px}.top-actions>button,.top-actions .chat-options-wrap>button{width:34px;height:34px;min-width:34px;padding:0;font-size:.9rem}.room-heading{min-width:0;flex:1}.room-heading strong,.room-heading small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.messages{padding:12px 9px;gap:10px}.message{max-width:94%;gap:6px}.message .avatar{width:27px;height:27px;flex:0 0 27px}.bubble{padding:9px 11px;font-size:.92rem;line-height:1.6}.sender{font-size:.68rem}.msg-actions{display:none!important}.composer-wrap{padding:8px 8px max(8px,env(safe-area-inset-bottom))}.composer-tools{gap:5px;overflow-x:auto;white-space:nowrap;scrollbar-width:none}.composer-tools .tool-btn{flex:0 0 auto;font-size:.72rem;padding:6px 8px}.composer{gap:6px}.composer textarea{min-height:40px;max-height:112px;font-size:16px}.send{width:40px;height:40px;flex:0 0 40px}.matrix-reaction-pop{bottom:calc(70px + env(safe-area-inset-bottom));width:calc(100vw - 16px);padding:8px}.matrix-reaction-all{grid-template-columns:repeat(7,minmax(0,1fr));max-height:155px}.matrix-enhance-card{width:100%;max-height:82dvh;border-radius:17px}.matrix-enhance-search{font-size:16px}.matrix-enhance-result{min-height:52px}.dm-admin-menu-pop{right:0;left:auto;max-width:calc(100vw - 35px)}.dm-admin-menu-pop button{white-space:nowrap}.member-row{gap:7px;padding:10px 8px}.member-copy{min-width:0}.member-copy strong{max-width:34vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.member-state{font-size:.68rem}.message-action-card,.members-card,.settings-card{width:calc(100vw - 18px);max-height:88dvh}}@media(min-width:651px){.matrix-reaction-pop{bottom:22px}.message:hover .msg-actions{opacity:1}}";
document.head.appendChild(mobileUXStyle);
const extraMenuStyle=document.createElement('style');extraMenuStyle.textContent=".chat-options-menu button{display:block;width:100%;max-width:100%;white-space:nowrap!important;word-break:normal!important;overflow-wrap:normal!important;line-height:1.35;text-align:left;text-overflow:ellipsis;overflow:hidden}.chat-options-menu{min-width:210px;width:max-content;max-width:min(280px,calc(100vw - 20px));max-height:min(72dvh,520px);overflow-y:auto;right:0;left:auto;z-index:1200}.top-actions .chat-options-wrap{position:relative;flex:0 0 auto}";document.head.appendChild(extraMenuStyle);
const reactionPool=['❤️','👍','😂','😮','😢','🙏','🔥','🎉','👏','😍','🥰','🤔','🙌','💯','✨','💪','🤝','🫶','😎','🥹','😡','👎','💡','📚','🚀','🏆','☕','🧠','💖','🌟','🤩','🤣','😭','😴','🤗','👌','✅','❌','💐','🎯','🫡','🤍','🖤','💙','💚','💛','🧡','💜','🩷','🩵','🫠','😅','😇','🤯','🥳','😬','🤦','🙈','🐱','🐼','🐸','🦊','🐻','🌹','⭐'];
let reactionTargetId=null,reactionHoldTimer=null,reactionStartPoint=null,lastTapAt=0,lastTapId=null,selfPresenceOnline=false;
const reactionPop=document.createElement('section');reactionPop.className='matrix-reaction-pop hidden';reactionPop.id='matrixReactionPop';reactionPop.innerHTML='<div class="matrix-reaction-pop-head"><span>تفاعل مع الرسالة</span><button type="button" data-reaction-close>×</button></div><div class="matrix-reaction-strip" id="matrixReactionQuick"></div><div class="matrix-reaction-all" id="matrixReactionAll"></div>';document.body.appendChild(reactionPop);
function openReactionPicker(id){reactionTargetId=id;$('matrixReactionQuick').innerHTML=reactionPool.slice(0,16).map(e=>'<button type="button" data-pick-emoji="'+e+'">'+e+'</button>').join('');$('matrixReactionAll').innerHTML=reactionPool.map(e=>'<button type="button" data-pick-emoji="'+e+'">'+e+'</button>').join('');reactionPop.classList.remove('hidden');}
function closeReactionPicker(){reactionPop.classList.add('hidden');reactionTargetId=null;}
async function applyReaction(id,emoji){if(!id||!emoji||!user||!activeGroup)return;const table=activeGroup.isDM?'matrix_social_dm_reactions':'matrix_social_reactions';const {data:existing,error:readError}=await sbClient.from(table).select('message_id').eq('message_id',id).eq('user_id',user.id).eq('emoji',emoji).maybeSingle();if(readError){toast('تعذر تحميل التفاعل.');return;}const result=existing?await sbClient.from(table).delete().eq('message_id',id).eq('user_id',user.id).eq('emoji',emoji):await sbClient.from(table).insert({message_id:id,user_id:user.id,emoji});if(result.error){toast('تعذر تحديث التفاعل.');return;}await fetchReactions([id]);const bar=$('messages').querySelector('[data-reactions-for="'+id+'"]');if(bar)bar.innerHTML=reactionMarkup(id);}
socialReact=function(id){openReactionPicker(id);};
reactionPop.addEventListener('click',e=>{if(e.target.closest('[data-reaction-close]')){closeReactionPicker();return;}const b=e.target.closest('[data-pick-emoji]');if(!b||!reactionTargetId)return;const id=reactionTargetId,emoji=b.dataset.pickEmoji;closeReactionPicker();applyReaction(id,emoji);});
document.addEventListener('click',e=>{if(!reactionPop.contains(e.target)&&!e.target.closest('[data-react]'))closeReactionPicker();});
const messageArea=$('messages');
messageArea?.addEventListener('click',e=>{const report=e.target.closest('[data-report]');if(report){e.preventDefault();e.stopPropagation();reportMessage(report.dataset.report);}});
if(messageArea){messageArea.addEventListener('pointerdown',e=>{const node=e.target.closest('[data-message]');if(!node||e.target.closest('button,a,input,video,audio,textarea'))return;if(e.pointerType==='mouse'&&e.button!==0)return;clearTimeout(reactionHoldTimer);reactionStartPoint={x:e.clientX,y:e.clientY,id:node.dataset.message,triggered:false,moved:false};reactionHoldTimer=setTimeout(()=>{if(!reactionStartPoint||reactionStartPoint.id!==node.dataset.message||reactionStartPoint.moved)return;reactionStartPoint.triggered=true;try{if(navigator.vibrate)navigator.vibrate(12);}catch(_){}showMessageContext(node.dataset.message);},520);},{passive:true});messageArea.addEventListener('pointermove',e=>{if(!reactionStartPoint)return;if(Math.abs(e.clientX-reactionStartPoint.x)>11||Math.abs(e.clientY-reactionStartPoint.y)>11){reactionStartPoint.moved=true;clearTimeout(reactionHoldTimer);}},{passive:true});messageArea.addEventListener('pointerup',()=>{clearTimeout(reactionHoldTimer);if(!reactionStartPoint)return;const id=reactionStartPoint.id,held=reactionStartPoint.triggered,moved=reactionStartPoint.moved;reactionStartPoint=null;if(held||moved)return;const now=Date.now();if(lastTapId===id&&now-lastTapAt<360){lastTapAt=0;lastTapId=null;applyReaction(id,'❤️');}else{lastTapAt=now;lastTapId=id;}},{passive:true});messageArea.addEventListener('pointercancel',()=>{clearTimeout(reactionHoldTimer);reactionStartPoint=null;},{passive:true});messageArea.addEventListener('contextmenu',e=>{if(e.target.closest('[data-message]'))e.preventDefault();});}
const reportModal=overlay('matrixReportModal','الإبلاغ عن رسالة','<div id="matrixReportBody" class="matrix-report-options"></div><div class="matrix-report-note" id="matrixReportNote">اختر سبب الإبلاغ حتى يصل البلاغ واضحًا للإدارة.</div>');
let reportTargetId=null,reportSenderId=null;
reportMessage=async function(id){if(!activeGroup||!user)return;reportTargetId=id;reportSenderId=null;const table=activeGroup.isDM?'matrix_social_dm_messages':'matrix_social_messages';const {data:msg,error}=await sbClient.from(table).select('sender_id').eq('id',id).maybeSingle();if(error||!msg){toast('تعذر تحميل الرسالة للإبلاغ عنها.');return;}reportSenderId=msg.sender_id;const reasons=['رسائل مزعجة أو تكرار','إساءة أو تنمّر','محتوى غير لائق','احتيال أو روابط مشبوهة','معلومات مضللة','سبب آخر'];$('matrixReportBody').innerHTML=reasons.map((r,i)=>'<button type="button" data-report-reason="'+i+'">'+r+'</button>').join('');if(isModerator)$('matrixReportBody').insertAdjacentHTML('beforeend','<button type="button" class="danger" data-ban-sender>حظر مرسل الرسالة</button>');$('matrixReportNote').textContent='اختر سبب الإبلاغ. لن يتم حظر العضو بمجرد إرسال البلاغ.';reportModal.classList.remove('hidden');};
reportModal.addEventListener('click',async e=>{const reason=e.target.closest('[data-report-reason]');if(reason){const reasons=['رسائل مزعجة أو تكرار','إساءة أو تنمّر','محتوى غير لائق','احتيال أو روابط مشبوهة','معلومات مضللة','سبب آخر'];const id=reportTargetId;const {error}=await sbClient.from('matrix_social_reports').insert({message_id:activeGroup?.isDM?null:id,reported_user_id:reportSenderId,reporter_id:user.id,reason:reasons[Number(reason.dataset.reportReason)]||'سبب آخر'});if(error){toast('تعذر إرسال البلاغ.');return;}reportModal.classList.add('hidden');toast('تم إرسال البلاغ إلى إدارة MATRIX.');return;}if(e.target.closest('[data-ban-sender]')){$('matrixReportBody').innerHTML='<button data-ban-minutes="60">ساعة</button><button data-ban-minutes="120">ساعتان</button><button data-ban-minutes="180">3 ساعات</button><button data-ban-minutes="1440">24 ساعة</button><button data-ban-minutes="5256000" class="danger">حتى رفع الحظر يدويًا</button>';$('matrixReportNote').textContent='سيتم حظر العضو من Social حتى انتهاء المدة أو رفع الحظر يدويًا.';return;}const duration=e.target.closest('[data-ban-minutes]');if(duration){const minutes=Number(duration.dataset.banMinutes);const {data,error}=await sbClient.rpc('matrix_social_moderate_minutes',{p_user_id:reportSenderId,p_minutes:minutes,p_reason:'إجراء بعد بلاغ على رسالة '+reportTargetId,p_action:'ban'});if(error||!data){toast(error?.message||'تعذر تطبيق الحظر.');return;}reportModal.classList.add('hidden');toast(minutes===5256000?'تم حظر العضو حتى رفع الحظر يدويًا.':'تم تطبيق الحظر للمدة المحددة.');await loadMembers();}});
const priorRenderMembers=renderMembers;renderMembers=function(){priorRenderMembers();if(!user)return;document.querySelectorAll('.member-row[data-member-id]').forEach(row=>{const member=directoryCache.find(x=>x.user_id===row.dataset.memberId),state=row.querySelector('.member-state');if(!member||!state)return;const until=member.restriction?.banned_until,banned=!!until&&(until==='infinity'||new Date(until)>new Date());if(banned){state.innerHTML='<i class="warned"></i>محظور';if(isModerator&&!row.querySelector('[data-unban-member]')){const b=document.createElement('button');b.type='button';b.dataset.unbanMember=member.user_id;b.textContent='إلغاء الحظر';b.className='member-role-action';row.appendChild(b);}}});const own=document.querySelector('.member-row[data-member-id="'+user.id+'"]');if(own&&selfPresenceOnline){const state=own.querySelector('.member-state');if(state)state.innerHTML='<i class="online"></i>Online';}};
const priorPresenceSetup=setupPresence;setupPresence=async function(){await priorPresenceSetup();selfPresenceOnline=presenceChannel?.state==='joined';if(selfPresenceOnline)await updateOwnPresenceLabel(true);const syncOwn=()=>{const joined=presenceChannel?.state==='joined';selfPresenceOnline=joined;if(joined)updateOwnPresenceLabel(true);else updateOwnPresenceLabel(false);if(!$('membersOverlay').classList.contains('hidden'))renderMembers();};presenceChannel?.on('presence',{event:'sync'},syncOwn);window.setInterval(()=>{if(!user)return;const joined=presenceChannel?.state==='joined';selfPresenceOnline=joined;if(joined)updateOwnPresenceLabel(true);else updateOwnPresenceLabel(false);if(!$('membersOverlay').classList.contains('hidden'))renderMembers();},3000);window.addEventListener('pagehide',()=>{selfPresenceOnline=false;sbClient.rpc('matrix_social_touch_presence',{p_online:false});},{once:true});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&user){sbClient.rpc('matrix_social_touch_presence',{p_online:true});if(presenceChannel?.state==='joined'){selfPresenceOnline=true;updateOwnPresenceLabel(true);}}});};


/* A banned account is removed from the live Social session until an admin clears the ban. */
const socialBanGate=document.createElement('div');
socialBanGate.id='matrixSocialBanGate';
socialBanGate.style.cssText='position:fixed;inset:0;z-index:30000;display:none;place-items:center;padding:22px;background:#08080bee;backdrop-filter:blur(12px);font-family:Cairo,system-ui,sans-serif;text-align:center';
socialBanGate.innerHTML='<section style="width:min(440px,100%);padding:28px 22px;border:1px solid #7d2631;border-radius:22px;background:#171216;box-shadow:0 20px 70px #0009"><div style="font-size:2.4rem">⛔</div><h2 style="margin:10px 0;color:#fff">تم إيقاف الوصول إلى MATRIX Social</h2><p id="matrixSocialBanMessage" style="color:#ccc;line-height:1.8;font-size:.9rem">تم تقييد هذا الحساب بواسطة الإدارة. سيعود الوصول بعد رفع الحظر.</p><button id="matrixSocialBanRetry" style="margin-top:12px;padding:11px 20px;border:0;border-radius:11px;background:#8b2633;color:#fff;font-weight:700">إعادة التحقق</button></section>';
document.body.appendChild(socialBanGate);
async function checkSocialBan(){
 if(!user)return false;
 const {data,error}=await sbClient.from('matrix_social_restrictions').select('banned_until').eq('user_id',user.id).maybeSingle();
 if(error)return false;
 const banned=!!data?.banned_until&&(data.banned_until==='infinity'||new Date(data.banned_until)>new Date());
 if(banned){
  selfPresenceOnline=false;
  try{await presenceChannel?.untrack();}catch(_){}
  try{if(presenceChannel)await sbClient.removeChannel(presenceChannel);}catch(_){}
  presenceChannel=null;
  socialBanGate.style.display='grid';
  return true;
 }
 socialBanGate.style.display='none';
 return false;
}
const oldStartSocialForBan=startSocial;
startSocial=async function(){
 if(await checkSocialBan())return;
 await oldStartSocialForBan();
};
$('matrixSocialBanRetry').onclick=async()=>{if(await checkSocialBan())return;window.location.reload();};
window.setInterval(()=>{if(user)checkSocialBan();},20000);

})();
