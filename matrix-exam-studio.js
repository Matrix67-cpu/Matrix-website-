/* MATRIX AI EXAM STUDIO */
(function(){
"use strict";
var state={draft:null,questions:[],sources:[],postDrafts:[],postDraft:null,publishedMaterials:[],ownerMessages:[],busy:false};
function $(id){return document.getElementById(id);}
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function note(id,t,kind){var e=$(id);if(e){e.className="mx-ai-msg "+(kind||"success");e.textContent=t||"";}if((kind==="error"||kind==="success")&&window.MATRIXNotify)window.MATRIXNotify(t,kind,{source:"exam-studio"});}
function busy(v){state.busy=v;document.querySelectorAll("#admin-ai-studio button").forEach(function(b){b.disabled=v;});}
async function api(action,payload){
 if(typeof ensureAdmin==="function"&&!ensureAdmin())throw new Error("سجّل الدخول بحساب إدارة MATRIX أولًا.");
 var r=await db.functions.invoke("matrix-exam-studio",{body:Object.assign({action:action},payload||{})});
 if(r.error){var extra="";try{extra=(await r.error.context.json()).error||"";}catch(e){}throw new Error(extra||(r.data&&r.data.error)||r.error.message||"تعذر الاتصال باستوديو الامتحانات.");}
 if(r.data&&r.data.error)throw new Error(r.data.error);return r.data||{};
}
function install(){
 if(!$("adminOverlay"))return;
 var tabs=document.querySelector("#adminOverlay .admin-tabs");if(!tabs)return;
 var tab=$("matrixAiStudioTab");if(!tab){tab=document.createElement("button");tab.id="matrixAiStudioTab";tab.className="admin-tab";tab.type="button";tabs.appendChild(tab);}
 tab.textContent="استوديو الامتحانات AI";tab.onclick=function(){showAdminView("ai-studio",tab);refresh();testAIConnection();};
 var panel=$("admin-ai-studio");if(!panel){panel=document.createElement("div");panel.className="admin-view";panel.id="admin-ai-studio";tabs.parentNode.insertBefore(panel,tabs.nextSibling);}
 panel.innerHTML='<div class="mx-ai-shell">'+
 '<div class="mx-ai-hero"><div><h3>استوديو الامتحانات بالذكاء الاصطناعي</h3><p>أدخل كتابًا أو محاضرة أو ملفًا أو رابطًا، وحلّل المحتوى إلى فصول وأسئلة موثقة، ثم راجعها واعتمدها قبل النشر.</p></div><div class="mx-ai-actions"><div id="mxAiProvider" class="mx-ai-status">جارٍ التحقق من إعداد AI</div><button class="mx-ai-btn" type="button" onclick="matrixAiTestConnection()">اختبار اتصال AI فعلي</button></div></div>'+
 '<section class="mx-ai-card mx-ai-owner-chat"><div class="mx-ai-actions" style="justify-content:space-between"><h4>مساعد المالك الذكي</h4><button class="mx-ai-btn" type="button" onclick="matrixAiOwnerReset()">محادثة جديدة</button></div><p class="mx-ai-muted">اسأل عن ملفات MATRIX والامتحانات والمسودات، واطلب أفكارًا وخططًا وتحسينات. النشر والحذف والحظر وتغيير الصلاحيات يحتاج موافقتك الصريحة.</p><div id="mxAiOwnerMessages" class="mx-ai-owner-messages" aria-live="polite"></div><form class="mx-ai-owner-form" onsubmit="event.preventDefault();matrixAiOwnerSend()"><textarea id="mxAiOwnerInput" class="mx-ai-field mx-ai-area" rows="2" maxlength="3000" placeholder="اتكلم مع مساعدك عن الموقع أو المحتوى أو الطلاب..."></textarea><button id="mxAiOwnerSend" class="mx-ai-btn primary" type="submit">إرسال للمساعد</button></form><div id="mxAiOwnerMsg" aria-live="polite"></div></section>'+
 '<section class="mx-ai-card"><div class="mx-ai-actions" style="justify-content:space-between"><h4>ملفات MATRIX المنشورة</h4><div class="mx-ai-actions"><button class="mx-ai-btn" onclick="matrixAiRefreshPublished()">تحديث الملفات</button><button class="mx-ai-btn primary" onclick="matrixAiImportAllPublishedMaterials()">تحليل كل ملفات المكتبة</button></div></div><p class="mx-ai-muted">اختر أي ملف منشور بالفعل لتحليله في استوديو الامتحانات. الملف الأصلي يظل محفوظًا كما هو، ويُنشأ مصدر منفصل للتحليل.</p><div id="mxAiPublishedMaterials" class="mx-ai-muted">جارٍ تحميل ملفات المنصة...</div></section>'+
 '<div class="mx-ai-grid"><section class="mx-ai-card"><h4>1. الصق النص أو كود الصفحة</h4><label class="field-label">اسم المصدر / الكتاب</label><input id="mxAiTitle" class="mx-ai-field" maxlength="240" placeholder="مثال: كتاب مهارات خدمة الجماعة"><label class="field-label">المادة الدراسية</label><input id="mxAiSubject" class="mx-ai-field" maxlength="180" placeholder="اسم المادة"><label class="field-label">الصق النص أو HTML أو JavaScript أو كود الامتحان كاملًا</label><textarea id="mxAiText" class="mx-ai-field mx-ai-area" placeholder="الصق هنا نص الأسئلة أو كود HTML / JavaScript / JSON كما هو..."></textarea><div class="mx-ai-muted">لن ننفّذ الكود. سنفحص بنيته ونستخرج الأسئلة والاختيارات ومفتاح الإجابة الموجود فقط، ثم نطلب مراجعتك.</div><button class="mx-ai-btn primary" onclick="matrixAiStartText()">تحليل النص وإنشاء مسودة</button></section>'+
 '<section class="mx-ai-card"><h4>أو ارفع ملفًا / أضف رابطًا</h4><label class="field-label">ارفع ملفًا أو صورة أو ملف كود</label><input id="mxAiFile" class="mx-ai-field" type="file" accept=".pdf,.docx,.pptx,.xlsx,.xls,.csv,.txt,.md,.rtf,.html,.htm,.json,.zip,.js,.mjs,.cjs,.ts,.tsx,.jsx,.vue,.svelte,.xml,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"><div class="mx-ai-muted">حتى 50 ميجابايت. يدعم PDF وملفات Office وHTML وZIP وJSON وCSV وTXT وصور JPG وPNG وWEBP وملفات JavaScript وTypeScript.</div><button class="mx-ai-btn" onclick="matrixAiStartFile()">رفع الملف وتحليله</button><label class="field-label" style="margin-top:14px">رابط صفحة الامتحان أو الملف</label><input id="mxAiUrl" class="mx-ai-field" type="url" placeholder="الصق رابط صفحة الويب أو رابط PDF / HTML / ملف مباشر"><div class="mx-ai-muted">يقرأ MATRIX الرابط من الخادم لتجاوز قيود CORS، ويحاول جمع ملفات JavaScript المرتبطة من نفس الموقع. الروابط التي تتطلب تسجيل دخول أو تمنع الوصول الخارجي تحتاج تنزيل الملف أو لصق الكود.</div><button class="mx-ai-btn" onclick="matrixAiStartUrl()">قراءة الرابط وتحويله لامتحان</button></section></div>'+
 '<section class="mx-ai-card"><div class="mx-ai-bulk-toolbar"><label><input id="mxAiSelectAllDrafts" type="checkbox" onchange="matrixAiToggleDraftSelection(this.checked)"> تحديد كل مسودات الامتحانات</label><div class="mx-ai-actions"><button class="mx-ai-btn" type="button" onclick="matrixAiDeleteSelectedDrafts()">حذف المحدد</button><button class="mx-ai-btn danger" type="button" onclick="matrixAiDeleteAllDrafts()">حذف جميع المسودات</button></div></div><div class="mx-ai-actions" style="justify-content:space-between"><h4>2. المصادر والمسودات</h4><button class="mx-ai-btn" onclick="matrixAiRefresh()">تحديث القائمة</button></div><div id="mxAiSources" class="mx-ai-muted">جارٍ تحميل المصادر...</div></section>'+
 '<section class="mx-ai-card"><div class="mx-ai-bulk-toolbar"><label><input id="mxAiSelectAllPosts" type="checkbox" onchange="matrixAiTogglePostSelection(this.checked)"> تحديد كل مسودات المنشورات</label><div class="mx-ai-actions"><button class="mx-ai-btn" type="button" onclick="matrixAiDeleteSelectedPosts()">حذف المحدد</button></div></div><div class="mx-ai-actions" style="justify-content:space-between"><h4>3. منشور تعليمي مقترح بالذكاء الاصطناعي</h4><span class="mx-ai-muted">مسودة للمعاينة — لا تُنشر قبل موافقتك</span></div><div id="mxAiPostDraftList" class="mx-ai-muted">جارٍ تحميل مسودات المنشورات...</div><section id="mxAiPostPanel" hidden class="mx-ai-post-preview"><input id="mxAiPostDraftId" type="hidden"><div class="mx-ai-grid"><div><label class="field-label">عنوان المنشور</label><input id="mxAiPostTitle" class="mx-ai-field" maxlength="240"></div><div><label class="field-label">المادة</label><input id="mxAiPostSubject" class="mx-ai-field" maxlength="180"></div></div><label class="field-label">القسم الذي سيظهر فيه</label><select id="mxAiPostCategory" class="mx-ai-field"><option value="summaries">المذاكرة والشرح</option><option value="solutions">حل الشيتات</option><option value="library">الملفات الدراسية</option><option value="exams">ملفات الامتحانات</option></select><label class="field-label">وصف مختصر</label><textarea id="mxAiPostDescription" class="mx-ai-field mx-ai-area" style="min-height:90px"></textarea><label class="field-label">المنشور التعليمي الكامل</label><textarea id="mxAiPostText" class="mx-ai-field mx-ai-area" style="min-height:220px"></textarea><div id="mxAiPostPoints" class="mx-ai-post-points"></div><div class="mx-ai-actions"><button class="mx-ai-btn primary" onclick="matrixAiPublishPost()">موافقة ونشر للطلاب</button><button class="mx-ai-btn" onclick="matrixAiRejectPost()">رفض المسودة</button><button class="mx-ai-btn" onclick="matrixAiClosePost()">إغلاق المعاينة</button></div><div id="mxAiPostMsg" aria-live="polite"></div></section></section>'+
 '<section class="mx-ai-card" id="mxAiDraftPanel" hidden><div class="mx-ai-actions" style="justify-content:space-between"><div><h4 id="mxAiDraftTitle">مراجعة المسودة</h4><div id="mxAiDraftMeta" class="mx-ai-muted"></div></div><button class="mx-ai-btn" onclick="matrixAiCloseDraft()">إغلاق</button></div><div id="mxAiChapterTools"></div><div class="mx-ai-actions"><button class="mx-ai-btn primary" type="button" onclick="matrixAiGenerateAllChapters()">توليد 60 سؤالًا لكل الفصول</button><button class="mx-ai-btn" type="button" onclick="matrixAiApproveValidQuestions()">اعتماد الأسئلة المطابقة للمصدر</button></div><div id="mxAiQuestions"></div><div class="mx-ai-publish"><h4>إعدادات نشر الامتحان</h4><div class="mx-ai-grid"><div><label class="field-label">مدة الامتحان</label><select id="mxAiDuration" class="mx-ai-field"><option value="">بدون حد زمني</option><option value="60">ساعة واحدة</option><option value="120">ساعتان</option><option value="180">3 ساعات</option><option value="240">4 ساعات</option></select></div><div><label class="field-label">عدد المحاولات (اختياري)</label><input id="mxAiAttempts" class="mx-ai-field" type="number" min="1" max="100" placeholder="غير محدود"></div></div><div class="mx-ai-settings"><label><input id="mxAiOfficial" type="checkbox"> رسمي</label><label><input id="mxAiShowAnswers" type="checkbox" checked> إظهار الإجابات</label><label><input id="mxAiShowExplanations" type="checkbox" checked> إظهار الشرح</label><label><input id="mxAiShowResults" type="checkbox" checked> إظهار النتيجة فور التسليم</label><label><input id="mxAiRetry" type="checkbox" checked> إعادة الخاطئة</label></div><button class="mx-ai-btn primary" onclick="matrixAiPublish()">اعتماد ونشر الامتحان للطلاب</button><div id="mxAiPublishMsg"></div></div></section>'+
 '<div id="mxAiMainMsg" aria-live="polite"></div><div id="mxAiProgress" class="mx-ai-progress" hidden><span></span></div></div>';
 var css=".mx-ai-shell{display:grid;gap:14px}.mx-ai-bulk-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;border:1px solid #57404a;border-radius:12px;background:linear-gradient(120deg,#23151a,#17171d)}.mx-ai-bulk-toolbar>label,.mx-ai-select-item{display:flex;align-items:center;gap:8px;color:#eee;font-size:.78rem}.mx-ai-select-item{flex:0 0 auto}.mx-ai-btn.danger{border-color:#a43b49;color:#ffb5ba}.mx-ai-hero{border:1px solid #70232c;border-radius:14px;padding:17px;background:linear-gradient(130deg,#291015,#15151b);display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}.mx-ai-hero h3{margin:0 0 7px}.mx-ai-hero p,.mx-ai-muted{color:#aaa;font-size:.78rem;line-height:1.8}.mx-ai-status,.mx-ai-badge{border:1px solid #55434a;border-radius:30px;padding:6px 10px;font-size:.75rem}.mx-ai-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.mx-ai-card,.mx-ai-question{border:1px solid #36363e;background:#15151a;border-radius:12px;padding:14px;min-width:0}.mx-ai-card h4{margin:0 0 12px}.mx-ai-field{width:100%;background:#09090d;border:1px solid #41414a;border-radius:8px;color:#fff;padding:10px;margin:0 0 10px}.mx-ai-area{min-height:190px;resize:vertical;line-height:1.8}.mx-ai-btn{border:1px solid #555;background:#242329;color:#fff;border-radius:8px;padding:8px 12px;margin:4px;cursor:pointer;font-size:.8rem}.mx-ai-btn.primary{background:#a7192a;border-color:#d23b4a}.mx-ai-btn:disabled{opacity:.5}.mx-ai-actions{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.mx-ai-source{border:1px solid #373740;border-radius:10px;padding:11px;margin:8px 0;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}.mx-ai-source small,.mx-ai-question .meta{display:block;color:#aaa;font-size:.73rem;line-height:1.8}.mx-ai-question{margin:10px 0}.mx-ai-question p{line-height:1.8;white-space:pre-wrap}.mx-ai-excerpt{background:#0c0c10;border-right:3px solid #7b2932;padding:8px;margin-top:8px;color:#bbb;font-size:.75rem;white-space:pre-wrap;line-height:1.8}.mx-ai-msg{font-size:.8rem;margin:8px 0;line-height:1.8}.mx-ai-msg.error{color:#ff969d}.mx-ai-msg.success{color:#91e8b0}.mx-ai-progress{height:7px;background:#333;border-radius:20px;overflow:hidden}.mx-ai-progress span{display:block;height:100%;width:0;background:#e22d42}.mx-ai-publish{border-top:1px solid #393940;margin-top:16px;padding-top:14px}.mx-ai-settings{display:flex;gap:12px;flex-wrap:wrap;color:#ccc;font-size:.78rem;margin:10px 0}.mx-ai-settings label{display:flex;gap:5px;align-items:center}@media(max-width:620px){.mx-ai-grid{grid-template-columns:1fr}}";
 var style=document.createElement("style");style.textContent=css+".mx-ai-owner-chat{display:grid;gap:9px}.mx-ai-owner-messages{display:grid;gap:9px;max-height:360px;overflow:auto;padding:8px;background:#0d0d12;border:1px solid #383840;border-radius:12px}.mx-ai-owner-message{padding:10px 12px;border-radius:11px;line-height:1.85;white-space:pre-wrap;overflow-wrap:anywhere}.mx-ai-owner-message.user{background:#32171d;border:1px solid #6a303a;margin-right:9%}.mx-ai-owner-message.assistant{background:#1c1c23;border:1px solid #393943;margin-left:9%}.mx-ai-owner-form{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:end}.mx-ai-owner-form textarea{margin:0}@media(max-width:600px){.mx-ai-owner-form{grid-template-columns:1fr}.mx-ai-owner-form button{width:100%}}"+".mx-ai-post-preview{border-top:1px solid #444;margin-top:12px;padding-top:12px}.mx-ai-post-points{display:grid;gap:10px;margin:12px 0}.mx-ai-post-point{border:1px solid #3b3b43;border-radius:10px;padding:12px;line-height:1.8}.mx-ai-post-draft{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;border:1px solid #383840;border-radius:10px;padding:10px;margin:8px 0}.mx-ai-post-draft small{display:block;color:#aaa}";document.head.appendChild(style);
}
async function caps(){var d=await api("capabilities");$("mxAiProvider").textContent=d.ai_configured?"مفتاح "+String(d.provider).toUpperCase()+" مضبوط — لم يُختبر بعد":"لم يتم ضبط مزود AI";return d;}
async function testAIConnection(){var badge=$("mxAiProvider");if(badge)badge.textContent="جار اختبار اتصال فعلي بالنموذج...";try{var result=await api("test-ai");if(badge)badge.textContent="متصل ويستجيب: "+String(result.model||"AI");note("mxAiMainMsg","اختبار الاتصال الحقيقي نجح؛ تم توليد رد تجريبي من نموذج الذكاء الاصطناعي.","success");return true;}catch(error){if(badge)badge.textContent="فشل الاتصال الفعلي: "+(error.message||"AI");note("mxAiMainMsg",error.message||"تعذر اختبار AI.","error");return false;}}
function progress(n,t){var p=$("mxAiProgress");p.hidden=false;p.querySelector("span").style.width=Math.max(0,Math.min(100,n))+"%";if(t)note("mxAiMainMsg",t);}
function chunksOf(text,max){var rest=String(text||"").replace(/\r\n?/g,"\n").trim(),out=[];if(!rest)throw new Error("لم يتم استخراج نص من المصدر.");while(rest.length){if(rest.length<=max){out.push(rest);break;}var cut=rest.lastIndexOf("\n\n",max);if(cut<max*.5)cut=rest.lastIndexOf("\n",max);if(cut<max*.4)cut=max;out.push(rest.slice(0,cut).trim());rest=rest.slice(cut).trim();}return out.filter(Boolean);}
async function readScript(url){return new Promise(function(ok,no){var s=document.createElement("script");s.src=url;s.onload=ok;s.onerror=function(){no(new Error("تعذر تحميل قارئ الملف."));};document.head.appendChild(s);});}
function extractMatrixHtmlLearningText(source){
 var html=String(source||""),doc=new DOMParser().parseFromString(html,"text/html");
 var title=(doc.title||"").trim(),meta=doc.querySelector('meta[name="description"]')?.getAttribute("content")||"";
 var visibleDoc=doc.cloneNode(true);
 visibleDoc.querySelectorAll("script,style,noscript,iframe,object,embed,svg,canvas,nav,footer,header,form,template,textarea,button,select,input,option").forEach(function(node){node.remove();});
 visibleDoc.querySelectorAll("[hidden],[aria-hidden='true'],[style*='display:none'],[style*='display: none']").forEach(function(node){node.remove();});
 var visible=(visibleDoc.body?.textContent||"").replace(/\u00a0/g," ").replace(/[ \t]+\n/g,"\n").replace(/\n{3,}/g,"\n\n").trim();
 var extracted=[],seen=new Set();
 function add(value,label){
  var text=String(value==null?"":value).replace(/\\u0000/g,"").trim();
  if(!text||text.length<3)return;
  var key=text.toLowerCase();if(seen.has(key))return;seen.add(key);
  extracted.push((label?label+": ":"")+text);
 }
 function walk(value,depth){
  if(depth>12||value==null)return;
  if(Array.isArray(value)){value.slice(0,1000).forEach(function(item){walk(item,depth+1);});return;}
  if(typeof value!=="object")return;
  var keys=Object.keys(value);
  var qKey=keys.find(function(k){return /^(question|questiontext|question_text|questiontitle|question_title|prompt|statement|stem|questionbody|question_body)$/i.test(k);});
  var oKey=keys.find(function(k){return /^(options|choices|alternatives|optionlist)$/i.test(k);});
  var aKey=keys.find(function(k){return /^(answerindex|answer_index|correctindex|correct_index|correctanswer|correct_answer|answerkey|answer_key)$/i.test(k);});
  if(qKey&&typeof value[qKey]==="string"&&String(value[qKey]).trim().length>=5){
   var block="سؤال: "+String(value[qKey]).trim();
   if(oKey&&Array.isArray(value[oKey]))block+="\nالاختيارات: "+value[oKey].map(function(x,i){return String.fromCharCode(65+i)+") "+(typeof x==="string"?x:JSON.stringify(x));}).join(" | ");
   if(aKey&&value[aKey]!=null)block+="\nالإجابة الموجودة في المصدر: "+String(value[aKey]);
   var eKey=keys.find(function(k){return /^(explanation|rationale|solution|reason|feedback)$/i.test(k);});
   if(eKey&&typeof value[eKey]==="string")block+="\nالشرح الموجود في المصدر: "+value[eKey];
   add(block);
  }
  keys.forEach(function(k){if(value[k]&&typeof value[k]==="object")walk(value[k],depth+1);});
 }
 var scripts=Array.from(doc.querySelectorAll("script"));
 var scriptText=[];
 scripts.forEach(function(node,index){
  var body=node.textContent||"",type=(node.getAttribute("type")||"").toLowerCase();
  if(!body.trim())return;
  if(type==="application/json"||type==="application/ld+json"){
   try{walk(JSON.parse(body),0);}catch(_){add(body,"بيانات JSON داخل الصفحة");}
  }
  var questionPattern=/(?:questionText|question_text|questionTitle|question_title|question|prompt|statement|stem|questionBody|question_body)\s*[:=]\s*(["'])([\s\S]{5,3000}?)\1/gi,match;
  while((match=questionPattern.exec(body))!==null){
   var value=match[2].replace(/\\u([0-9a-f]{4})/gi,function(_,hex){return String.fromCharCode(parseInt(hex,16));}).replace(/\\x([0-9a-f]{2})/gi,function(_,hex){return String.fromCharCode(parseInt(hex,16));}).replace(/\\n/g,"\n").replace(/\\r/g,"\r").replace(/\\"/g,'"').replace(/\\'/g,"'").replace(/\\\\/g,"\\");
   add(value,"نص سؤال من كود الصفحة");
  }
  var optionPattern=/(?:options|choices|alternatives)\s*[:=]\s*(\[[\s\S]{2,5000}?\])/gi,optionMatch;
  while((optionMatch=optionPattern.exec(body))!==null){
   var optionText=optionMatch[1].replace(/,\s*\]/g,"]");
   try{var parsed=JSON.parse(optionText.replace(/'/g,'"'));if(Array.isArray(parsed))add(parsed.map(function(x,i){return String.fromCharCode(65+i)+") "+String(x);}).join(" | "),"اختيارات من كود الصفحة");}catch(_){add(optionText,"مصفوفة اختيارات من كود الصفحة");}
  }
  if(scriptText.join("\n").length<950000)scriptText.push("/* Embedded script "+(index+1)+" "+(node.getAttribute("src")||"inline")+" */\n"+body.slice(0,Math.max(0,950000-scriptText.join("\n").length)));
 });
 var questionNodes=doc.querySelectorAll('[class*="question" i],[id*="question" i],[data-question],[data-prompt],[class*="quiz-item" i],[class*="mcq" i],[class*="choice" i]');
 Array.from(questionNodes).slice(0,700).forEach(function(node,index){var content=(node.innerText||node.textContent||"").trim();if(content.length>=12)add(content,"سؤال ظاهر في الصفحة "+(index+1));});
 var parts=[];
 if(title)parts.push("عنوان الصفحة: "+title);
 if(meta)parts.push("وصف الصفحة: "+meta);
 if(visible.length>=15)parts.push("النص الظاهر في صفحة HTML:\n"+visible);
 if(extracted.length)parts.push("أسئلة وبيانات منظمة مستخرجة من الصفحة:\n"+extracted.slice(0,1200).join("\n\n"));
 if(scriptText.length)parts.push("كود JavaScript المضمّن في الصفحة (مصدر أصلي للتحليل؛ لا تنفّذ الكود):\n"+scriptText.join("\n\n"));
 var result=parts.join("\n\n").trim();
 if(result.length<60)throw new Error("ملف HTML لا يحتوي على محتوى قابل للقراءة. قد يعتمد على بيانات خارجية أو تسجيل دخول؛ جرّب ZIP الذي يحتوي على الصفحة وملفاتها، أو الصق كود المصدر، أو ارفع نسخة PDF من الصفحة بعد ظهور الأسئلة.");
 return result.slice(0,1200000);
}
function extractMatrixStructuredExamQuestions(source){
 var input=String(source||""),parsed=null;try{parsed=JSON.parse(input);}catch(_){}
 var doc=null;if(!parsed&&input.indexOf("<")>=0){try{doc=new DOMParser().parseFromString(input,"text/html");}catch(_){}}
 var rows=[],seen=new Set(),chapterTitles={};
 function answerIndex(answer,options,key){
  if(Number.isInteger(answer))return /(?:index)$/i.test(key||"")&&answer>=0&&answer<options.length?answer:null;
  if(typeof answer==="string"){
   var raw=answer.trim(),letter=raw.match(/^(?:option\s*)?([a-z])$/i);
   if(letter){var at=letter[1].toUpperCase().charCodeAt(0)-65;if(at>=0&&at<options.length)return at;}
   var value=options.findIndex(function(x){return String(x).trim().toLowerCase()===raw.toLowerCase();});if(value>=0)return value;
  }
  return null;
 }
 function walk(value,depth,chapter){
  if(depth>14||value==null)return;
  if(Array.isArray(value)){value.slice(0,1500).forEach(function(item){walk(item,depth+1,chapter);});return;}
  if(typeof value!=="object")return;
  var keys=Object.keys(value);
  function keyFor(pattern){return keys.find(function(name){return pattern.test(name);})||"";}
  function pick(pattern){var k=keyFor(pattern);return k?value[k]:null;}
  var chapterId=pick(/^id$/i),chapterTitle=pick(/^title$/i);
  if((Number.isInteger(chapterId)||/^\d+$/.test(String(chapterId||"")))&&typeof chapterTitle==="string")chapterTitles[String(chapterId)]=chapterTitle;
  var questionKey=keyFor(/^(question|questiontext|question_text|prompt|statement|stem|questiontitle|question_title|q)$/i);
  var optionKey=keyFor(/^(options|choices|alternatives|answerslist|optionlist)$/i);
  var answerKey=keyFor(/^(answerindex|answer_index|correctindex|correct_index|correctanswer|correct_answer|answerkey|answer_key|correctoption|answer)$/i);
  var question=questionKey?value[questionKey]:null,optionList=optionKey?value[optionKey]:null,answer=answerKey?value[answerKey]:null;
  var type=String(pick(/^(questiontype|question_type|type)$/i)||"").toLowerCase();
  if(typeof question==="string"&&question.trim().length>=5){
   var options=Array.isArray(optionList)?optionList.map(function(x){return typeof x==="string"?x:String(x&&x.text||x&&x.label||"");}).filter(Boolean):[];
   if(options.length===0&&/(true.?false|boolean|صح.?غلط)/i.test(type))options=["صح","غلط"];
   var idx=answerIndex(answer,options,answerKey);
   if(options.length>=2&&idx!==null){
    var normalized=question.trim().toLowerCase();
    if(!seen.has(normalized)){
     seen.add(normalized);
     rows.push({question:question.trim(),options:options,answerIndex:idx,question_type:options.length===2&&/^(صح|غلط|true|false)$/i.test(options[0])?"true_false":"multiple_choice",explanation:String(pick(/^(explanation|rationale|solution|reason|feedback)$/i)||""),chapter:String(pick(/^(chapter|section|chaptertitle|chapter_title|topic)$/i)||chapter||"")});
    }
   }
  }
  // Source-faithful support for chapter knowledge banks that use tfTrue/tfFalse/mcqQ + ansIdx.
  var tfTrueKey=keyFor(/^tftrue$/i),tfFalseKey=keyFor(/^tffalse$/i),mcqKey=keyFor(/^mcqq$/i);
  var ansIdxKey=keyFor(/^(ansidx|answeridx|correctidx)$/i);
  var colloquial=String(pick(/^(colloquial|explanation|rationale|solution|reason|feedback)$/i)||"");
  var funny=String(pick(/^(funnyexample|funny_example|example)$/i)||"");
  var teaching=[colloquial,funny?"مثال: "+funny:""].filter(Boolean).join("\n\n");
  function addOriginal(q,opts,answer,type){
   q=String(q||"").trim();opts=Array.isArray(opts)?opts.map(function(x){return String(x||"").trim();}).filter(Boolean):[];
   if(q.length<5||opts.length<2||!Number.isInteger(answer)||answer<0||answer>=opts.length)return;
   var signature=q.toLowerCase();if(seen.has(signature))return;seen.add(signature);
   rows.push({question:q,options:opts,answerIndex:answer,question_type:type,explanation:teaching,chapter:chapter||""});
  }
  if(tfTrueKey&&typeof value[tfTrueKey]==="string")addOriginal(value[tfTrueKey],["صح","غلط"],0,"true_false");
  if(tfFalseKey&&typeof value[tfFalseKey]==="string")addOriginal(value[tfFalseKey],["صح","غلط"],1,"true_false");
  if(mcqKey&&typeof value[mcqKey]==="string"&&Array.isArray(optionList)){
   var originalOptions=optionList.map(function(x){return typeof x==="string"?x:String(x&&x.text||x&&x.label||"");}).filter(Boolean);
   var originalAnswer=Number(value[ansIdxKey]);
   addOriginal(value[mcqKey],originalOptions,originalAnswer,"multiple_choice");
  }
  var ownChapter=pick(/^(chapter|section|chaptertitle|chapter_title|topic)$/i),nextChapter=typeof ownChapter==="string"?ownChapter:chapter;
  keys.forEach(function(k){if(value[k]&&typeof value[k]==="object")walk(value[k],depth+1,/^\d+$/.test(k)?(chapterTitles[k]||"الفصل "+k):nextChapter);});
 }
 function parseLiteral(text,startAt){
  var i=startAt,steps=0;
  function skip(){
   while(i<text.length){
    if(/\s/.test(text[i])){i++;continue;}
    if(text.slice(i,i+2)==="//"){var nl=text.indexOf("\n",i+2);i=nl<0?text.length:nl+1;continue;}
    if(text.slice(i,i+2)==="/*"){var ce=text.indexOf("*/",i+2);i=ce<0?text.length:ce+2;continue;}
    break;
   }
  }
  function stringValue(){
   var quote=text[i++],out="";
   while(i<text.length){
    var ch=text[i++];
    if(ch===quote)return out;
    if(ch==="\\"){
     var e=text[i++];if(e==="n")out+="\n";else if(e==="r")out+="\r";else if(e==="t")out+="\t";else if(e==="b")out+="\b";else if(e==="f")out+="\f";
     else if(e==="u"){var h=text.slice(i,i+4);if(/^[0-9a-f]{4}$/i.test(h)){out+=String.fromCharCode(parseInt(h,16));i+=4;}else out+="u";}
     else if(e==="x"){var hx=text.slice(i,i+2);if(/^[0-9a-f]{2}$/i.test(hx)){out+=String.fromCharCode(parseInt(hx,16));i+=2;}else out+="x";}
     else if(e!==undefined)out+=e;
    }else out+=ch;
   }
   throw new Error("Unclosed string");
  }
  function value(depth){
   if(depth>24||++steps>40000)throw new Error("Literal limit");
   skip();var ch=text[i];
   if(ch==="{" ){
    i++;var obj={};skip();
    while(i<text.length&&text[i]!=="}"){
     var key;
     if(text[i]==="'"||text[i]==='"')key=stringValue();
     else{var m=text.slice(i).match(/^(?:[A-Za-z_$][A-Za-z0-9_$-]*|\d+)/);if(!m)throw new Error("Invalid key");key=m[0];i+=key.length;}
     skip();if(text[i++]!==":")throw new Error("Missing colon");
     obj[key]=value(depth+1);skip();
     if(text[i]===","){i++;skip();continue;}
     if(text[i]!=="}")throw new Error("Invalid object");
    }
    if(text[i++]!=="}")throw new Error("Unclosed object");return obj;
   }
   if(ch==="["){
    i++;var arr=[];skip();
    while(i<text.length&&text[i]!=="]"){
     arr.push(value(depth+1));skip();
     if(text[i]===","){i++;skip();continue;}
     if(text[i]!=="]")throw new Error("Invalid array");
    }
    if(text[i++]!=="]")throw new Error("Unclosed array");return arr;
   }
   if(ch==="'"||ch==='"')return stringValue();
   var number=text.slice(i).match(/^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
   if(number){i+=number[0].length;return Number(number[0]);}
   var word=text.slice(i).match(/^[A-Za-z_$][A-Za-z0-9_$]*/);
   if(word){i+=word[0].length;if(word[0]==="true")return true;if(word[0]==="false")return false;if(word[0]==="null"||word[0]==="undefined")return null;throw new Error("Unsupported identifier");}
   throw new Error("Unsupported value");
  }
  return value(0);
 }
 if(parsed)walk(parsed,0,"");
 var scripts=doc?Array.from(doc.querySelectorAll("script")):[];
 if(doc)Array.from(doc.querySelectorAll('script[type="application/json"],script[type="application/ld+json"]')).forEach(function(node){try{walk(JSON.parse(node.textContent||""),0,"");}catch(_){}});
 var scriptSources=scripts.map(function(node){return node.textContent||"";});if(input.trim())scriptSources.push(input);
 scriptSources.forEach(function(code){
  var assignment=/(?:\b(?:const|let|var)\s+)?(?:window\.)?([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*([\[{])/g,match,count=0;
  while((match=assignment.exec(code))!==null&&count++<120){
   if(!/(question|quiz|exam|test|assessment|bank|data|items|payload|state|result|list|questions|knowledge|chapters|facts)/i.test(match[1]))continue;
   try{var parsedLiteral=parseLiteral(code,match.index+match[0].lastIndexOf(match[2]));walk(parsedLiteral,0,"");}catch(_){}
  }
 });
 return rows.slice(0,500);
}
async function extract(file){
 var ext=String(file.name||"").toLowerCase().split(".").pop(),text="";
 if(["jpg","jpeg","png","webp"].includes(ext)||String(file.type||"").startsWith("image/")){
  if(typeof createImageBitmap!=="function")throw new Error("متصفحك لا يدعم قراءة الصورة مباشرة. احفظها JPG أو PDF ثم أعد رفعها.");
  var bitmap=await createImageBitmap(file),maxSide=1800,scale=Math.min(1,maxSide/Math.max(bitmap.width,bitmap.height));
  var canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  try{
   var context=canvas.getContext("2d");if(!context)throw new Error("تعذر تجهيز الصورة للقراءة.");
   context.drawImage(bitmap,0,0,canvas.width,canvas.height);
   var imageData=canvas.toDataURL("image/jpeg",0.78);
   if(imageData.length>1900000)imageData=canvas.toDataURL("image/jpeg",0.58);
   if(imageData.length>2000000)throw new Error("الصورة كبيرة أو عالية التفاصيل. قصّها إلى أجزاء أصغر ثم أعد رفعها.");
   var vision=await api("ocr-image",{image_data_url:imageData});
   if(!vision.text||!String(vision.text).trim())throw new Error("لم نستطع قراءة نص واضح من الصورة. جرّب صورة أوضح أو ارفعها بصيغة PDF.");
   return "نص مستخرج بالقراءة البصرية من الصورة الأصلية:\n"+String(vision.text).trim()+(vision.notes?"\nملاحظات جودة الصورة: "+vision.notes:"");
  }finally{bitmap.close();canvas.width=0;canvas.height=0;}
 }
 if(["txt","md","rtf","html","htm","csv","json","js","mjs","cjs","ts","tsx","jsx","vue","svelte","xml"].includes(ext)){
  text=await file.text();
  if(ext==="html"||ext==="htm")text=extractMatrixHtmlLearningText(text);
  if(ext==="rtf")text=text.replace(/\\'[0-9a-f]{2}/gi," ").replace(/\\[a-z]+-?\d* ?/gi," ").replace(/[{}]/g," ");
  if(["js","mjs","cjs","ts","tsx","jsx","vue","svelte","xml"].includes(ext))text="ملف مصدر برمجي أصلي: "+file.name+"\nلا تنفّذ أي كود؛ استخرج الأسئلة والاختيارات ومفتاح الإجابة الموجود فقط.\n\n"+text;
  return text;
 }
 if(ext==="zip"){
  if(!window.JSZip)await readScript("https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js");
  if(!window.JSZip)throw new Error("تعذر تحميل أداة قراءة ZIP. أعد المحاولة أو ارفع ملف HTML منفردًا.");
  var archive=await window.JSZip.loadAsync(file),entries=Object.keys(archive.files).filter(function(name){return !archive.files[name].dir&&!/(^|\/)__MACOSX\//.test(name)&&!name.split("/").pop().startsWith(".");});
  if(!entries.length)throw new Error("ملف ZIP فارغ.");
  var htmlFiles=entries.filter(function(name){return /\.(?:html?|xhtml)$/i.test(name);});
  var mainHtml=htmlFiles.find(function(name){return /(^|\/)index\.html?$/i.test(name);})||htmlFiles[0]||"";
  var selected=entries.filter(function(name){return /\.(?:html?|xhtml|m?js|cjs|json|txt|md|css|xml)$/i.test(name);});
  if(selected.length>45)selected=selected.slice(0,45);
  var parts=[],total=0;
  for(var index=0;index<selected.length;index++){
   var path=selected[index],entry=archive.file(path);if(!entry)continue;
   var content=await entry.async("string");
   if(content.length>500000)content=content.slice(0,500000);
   if(total+content.length>1100000)break;
   total+=content.length;
   if(path===mainHtml&&mainHtml)parts.unshift("صفحة HTML الرئيسية من ZIP ("+path+"):\n"+extractMatrixHtmlLearningText(content));
   else parts.push("ملف مرتبط من ZIP ("+path+"):\n"+content);
  }
  if(!parts.length)throw new Error("لم أجد داخل ZIP صفحة HTML أو ملفات نصية/برمجية قابلة للقراءة.");
  return parts.join("\n\n").slice(0,1200000);
 }
 if(ext==="docx"){
  if(!window.mammoth)await readScript("https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.8.0/mammoth.browser.min.js");
  if(!window.mammoth)throw new Error("قارئ Word غير متاح حاليًا.");
  var r=await window.mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});
  return String(r.value||"").trim();
 }
 if(ext==="xlsx"||ext==="xls"){
  await readScript("https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js");
  if(!window.XLSX)throw new Error("تعذر تحميل قارئ Excel.");
  var workbook=window.XLSX.read(await file.arrayBuffer(),{type:"array",cellDates:false});
  return workbook.SheetNames.map(function(name){return "ورقة: "+name+"\n"+window.XLSX.utils.sheet_to_csv(workbook.Sheets[name]);}).join("\n\n");
 }
 if(ext==="pptx"){
  if(!window.JSZip)await readScript("https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js");
  if(!window.JSZip)throw new Error("قارئ PowerPoint غير متاح.");
  var ppt=await window.JSZip.loadAsync(file),names=Object.keys(ppt.files).filter(function(n){return /^ppt\/slides\/slide\d+\.xml$/.test(n);}).sort(function(a,b){return Number(a.match(/slide(\d+)/)[1])-Number(b.match(/slide(\d+)/)[1]);});
  var pages=[];
  for(var n of names){var xml=await ppt.file(n).async("text"),doc=new DOMParser().parseFromString(xml,"application/xml");pages.push(Array.from(doc.getElementsByTagName("a:t")).map(function(x){return x.textContent;}).join(" "));}
  return pages.join("\n\n");
 }
 if(ext==="pdf"){
  var pdfjs=await import("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";
  var pdf=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise,pages=[];
  for(var i=1;i<=pdf.numPages;i++){var pg=await pdf.getPage(i),tc=await pg.getTextContent(),line=tc.items.map(function(x){return x.str||"";}).join(" ");pages.push(line.trim()?line:"");}
  return {__matrixPdf:true,pdf:pdf,pages:pages};
 }
 throw new Error("الأنواع المدعومة: PDF وDOCX وPPTX وXLSX وXLS وCSV وJSON وTXT وMD وRTF وHTML وHTM وZIP وملفات الكود JS وTS وJSX وTSX وVue وSvelte وXML.");
}
async function resolveSourceText(sourceId,text){
 if(typeof text==="string")return text;
 if(!text||!text.pdf||!Number.isInteger(Number(text.pdf.numPages)))throw new Error("تعذر قراءة صفحات PDF.");
 var pdfParts=[];
 for(var pageNo=1;pageNo<=text.pdf.numPages;pageNo++){
  var pageText=String(text.pages&&text.pages[pageNo-1]||"");
  if(pageText.trim()){pdfParts.push("صفحة "+pageNo+"\\n"+pageText);continue;}
  var pdfPage=await text.pdf.getPage(pageNo);
  var baseViewport=pdfPage.getViewport({scale:1});
  var scale=Math.min(1.35,1100/baseViewport.width);
  var viewport=pdfPage.getViewport({scale:scale});
  var canvas=document.createElement("canvas");
  canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
  try{
   var context=canvas.getContext("2d");
   if(!context)throw new Error("تعذر تجهيز مساحة قراءة صفحة PDF.");
   await pdfPage.render({canvasContext:context,viewport:viewport}).promise;
   var imageData=canvas.toDataURL("image/jpeg",0.62);
   if(imageData.length>2000000)throw new Error("تعذر ضغط صورة صفحة "+pageNo+" إلى الحد الآمن. استخدم PDF بجودة أقل.");
   var ocr=await api("ocr-page",{source_id:sourceId,page_number:pageNo,image_data_url:imageData});
   if(ocr.text&&ocr.text.trim())pdfParts.push("صفحة "+pageNo+"\\n"+ocr.text);
  }finally{
   canvas.width=0;canvas.height=0;
  }
  progress(5+Math.round(pageNo/text.pdf.numPages*8),"استخراج النص من صفحات PDF: "+pageNo+" من "+text.pdf.numPages);
 }
 var resolved=pdfParts.join("\\n\\n").trim();
 if(!resolved)throw new Error("لم يتم استخراج نص من صفحات PDF. قد يكون الملف محميًا أو الصور غير واضحة.");
 return resolved;
}
async function createSource(title,subject,type,text,file,url){
 if(typeof text==="string"&&!text.trim())throw new Error("لم يُستخرج نص دراسي من الملف. لم يتم إنشاء مسودة فارغة.");
 if(typeof text==="string"&&text.trim())chunksOf(text,45000);
 var made=await api("create-source",{title:title,subject:subject,source_type:type,source_url:url||"",original_file_name:file?file.name:"",mime_type:file?(file.type||"application/octet-stream"):"",byte_size:file?file.size:0});
 var source=made.source,draft=made.draft;
 if(file){var safe=file.name.replace(/[^a-zA-Z0-9._-]+/g,"_").slice(-100)||"source.bin",path=source.id+"/"+safe,up=await db.storage.from("matrix-exam-sources").upload(path,file,{upsert:false,contentType:file.type||"application/octet-stream"});if(up.error)throw new Error("تعذر حفظ الملف: "+up.error.message);await api("attach-file",{source_id:source.id,storage_path:path});}
 text=await resolveSourceText(source.id,text);
 var chunks=chunksOf(text,45000);
 for(var i=0;i<chunks.length;i+=20){var batch=chunks.slice(i,i+20).map(function(c,j){return {chunk_index:i+j,content:c,source_location:{part:i+j+1,source_type:type}};});await api("append-chunks",{source_id:source.id,chunks:batch});progress(10+Math.round(Math.min(i+20,chunks.length)/chunks.length*30),"حفظ أجزاء المصدر: "+Math.min(i+20,chunks.length)+" من "+chunks.length);}
 var done=false,processed=0;
 for(var j=0;j<Math.max(chunks.length*3+18,45);j++){var result=await api("analyze-next",{source_id:source.id});if(result.done){done=true;break;}if(result.failed_chunks||result.error)throw new Error(result.message||result.error||"فشل جزء من المصدر. استكمل التحليل من قائمة المصادر.");if(result.processed_chunks)processed=result.processed_chunks;progress(40+Math.round(processed/chunks.length*50),"تحليل المحتوى: "+processed+" من "+chunks.length+" جزء");if(result.busy||result.retry||result.recovered_chunks)await new Promise(function(r){setTimeout(r,1000);});}
 if(!done)throw new Error("تم حفظ المصدر لكن لم يكتمل التحليل. حدّث قائمة المصادر وحاول الاستكمال.");
 await refresh();await openDraft(draft.id);progress(100,"اكتمل التحليل. راجع الفصول والأسئلة قبل النشر.");
}
async function start(kind){
 if(state.busy)return false;
 busy(true);progress(2,"جارٍ تجهيز المصدر...");
 try{
  var title=$("mxAiTitle").value.trim(),subject=$("mxAiSubject").value.trim(),text="",file=null,url="",structuredQuestions=[],rawSource="";
  if(kind==="text"){
   rawSource=$("mxAiText").value;
   text=rawSource;
   if(/^\s*(?:<!doctype\s+html|<html\b|<head\b|<body\b)/i.test(rawSource))text=extractMatrixHtmlLearningText(rawSource);
   structuredQuestions=extractMatrixStructuredExamQuestions(rawSource);
  }
  if(kind==="file"){
   file=$("mxAiFile").files[0];
   if(!file)throw new Error("اختر ملفًا أولًا.");
   if(file.size>52428800)throw new Error("حجم الملف أكبر من 50 ميجابايت.");
   var ext=file.name.toLowerCase().split(".").pop();
   if(ext==="html"||ext==="htm"||ext==="json")rawSource=await file.text();
   text=await extract(file);
   if(["json","html","htm","zip","js","mjs","cjs","ts","tsx","jsx","vue","svelte"].includes(ext))structuredQuestions=extractMatrixStructuredExamQuestions(rawSource||text);
   if(ext==="json"){
    try{
     var parsed=JSON.parse(text);
     if(parsed&&typeof parsed==="object"){
      if(!title&&parsed.title)title=String(parsed.title).slice(0,240);
      if(!subject&&parsed.subject)subject=String(parsed.subject).slice(0,180);
     }
    }catch(_){}
   }
   if(!title)title=file.name.replace(/\.[^.]+$/,"").slice(0,240);
   $("mxAiTitle").value=title;
   if(subject)$("mxAiSubject").value=subject;
  }
  if(kind==="url"){
   url=$("mxAiUrl").value.trim();
   if(!url)throw new Error("الصق رابط الصفحة أو الملف أولًا.");
   var fetched=await api("fetch-url",{url:url});
   url=fetched.url||url;
   var fetchedName=String(fetched.file_name||"linked-page.html");
   if(!/\.[a-z0-9]{2,8}$/i.test(fetchedName)){
    var mimeExt={"application/pdf":"pdf","image/jpeg":"jpg","image/png":"png","image/webp":"webp","application/vnd.openxmlformats-officedocument.wordprocessingml.document":"docx","application/vnd.openxmlformats-officedocument.presentationml.presentation":"pptx","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":"xlsx","application/zip":"zip","application/json":"json","text/html":"html","text/javascript":"js"};
    fetchedName+="."+(mimeExt[String(fetched.mime_type||"").split(";")[0].toLowerCase()]||"bin");
   }
   if(fetched.base64){
    var binary=atob(fetched.base64),bytes=new Uint8Array(binary.length);
    for(var bi=0;bi<binary.length;bi++)bytes[bi]=binary.charCodeAt(bi);
    file=new File([bytes],fetchedName,{type:fetched.mime_type||"application/octet-stream"});
    text=await extract(file);
    var fetchedExt=fetchedName.toLowerCase().split(".").pop();
    if(["json","zip","js","mjs","cjs","ts","tsx","jsx","vue","svelte"].includes(fetchedExt))structuredQuestions=extractMatrixStructuredExamQuestions(text);
   }else{
    rawSource=String(fetched.content||"");
    if(!rawSource.trim())throw new Error("الرابط لم يُرجع محتوى قابلًا للقراءة.");
    if(/html/i.test(String(fetched.mime_type||""))||/^\s*(?:<!doctype\s+html|<html\b)/i.test(rawSource)){
     text=extractMatrixHtmlLearningText(rawSource);
     structuredQuestions=extractMatrixStructuredExamQuestions(rawSource);
     try{var pageDoc=new DOMParser().parseFromString(rawSource,"text/html");if(!title)title=String(pageDoc.title||"").trim();}catch(_){}
    }else{
     text=rawSource;
     structuredQuestions=extractMatrixStructuredExamQuestions(rawSource);
    }
    if(!title)title=fetchedName.replace(/\.[^.]+$/,"").slice(0,240);
   }
   if(!title)title="صفحة امتحان مستوردة";
   $("mxAiTitle").value=title;
  }
  if(!title)title="مصدر دراسي جديد";
  if(!subject)subject="غير محددة — راجع المادة قبل النشر";
  $("mxAiTitle").value=title;
  $("mxAiSubject").value=subject;
  if(!text||!String(typeof text==="string"?text:"").trim()&&!(text&&text.__matrixPdf))throw new Error("لم يتم استخراج نص من المصدر. لم ننشئ مسودة فارغة.");
  if(kind==="file"||kind==="url"){
   var sourceExt=(file&&file.name||"").toLowerCase().split(".").pop();
   if(["json","html","htm","zip","js","mjs","cjs","ts","tsx","jsx","vue","svelte"].includes(sourceExt)&&!structuredQuestions.length)structuredQuestions=extractMatrixStructuredExamQuestions(rawSource||String(text));
  }
  if(structuredQuestions.length&&typeof text==="string"){
   var structuredEvidence=structuredQuestions.map(function(item,index){
    return "السؤال الأصلي "+(index+1)+": "+item.question+"\nالاختيارات: "+item.options.map(function(option,i){return String.fromCharCode(65+i)+") "+option;}).join(" | ")+"\nالإجابة المثبتة في بيانات المصدر: "+String(item.answerIndex)+"\n"+(item.explanation?"الشرح الموجود: "+item.explanation+"\n":"")+(item.chapter?"الفصل: "+item.chapter:"");
   }).join("\n\n");
   text+="\n\nأسئلة منظمة مستخرجة حرفيًا من بيانات الصفحة/الملف لاستخدامها في التحليل والمراجعة:\n"+structuredEvidence;
  }
  await createSource(title,subject,kind,text,file,url);
  if(structuredQuestions.length&&state.draft&&state.draft.id){
   var structuredImport=await window.matrixConfirm("اكتشف MATRIX "+structuredQuestions.length+" سؤالًا له اختيارات وإجابة موجودة داخل الملف. هل تريد استيراد الأسئلة الأصلية كما هي؟");
   if(structuredImport){
    var imported=await api("import-structured-questions",{draft_id:state.draft.id,questions:structuredQuestions});
    await openDraft(state.draft.id);
    note("mxAiMainMsg","تم استيراد "+Number(imported.imported||0)+" سؤالًا أصليًا من المصدر، وتجاوز "+Number(imported.skipped||0)+" سؤالًا لا يطابق الفصول أو مفتاح الإجابة. راجع الأسئلة قبل النشر.",imported.imported?"success":"error");
   }else{
    note("mxAiMainMsg","تم حفظ المصدر وتحليله. لم نستورد الأسئلة آليًا؛ يمكنك مراجعة التحليل وتوليد ما تحتاجه من النص الأصلي.", "success");
   }
  }else{
   note("mxAiMainMsg","تم حفظ المصدر وتحليله. راجع تقرير الاستخراج والفصول والأسئلة قبل الاعتماد والنشر.", "success");
  }
  if(kind==="text")$("mxAiText").value="";
  if(kind==="file")$("mxAiFile").value="";
  if(kind==="url")$("mxAiUrl").value="";
  return true;
 }catch(e){
  try{await refresh();}catch(_){}
  note("mxAiMainMsg",e.message||"حدث خطأ. احتفظنا بالمصدر إن كان قد تم حفظه؛ يمكنك استكمال التحليل من قائمة المصادر.","error");
  return false;
 }finally{busy(false);}
}
function renderPublishedMaterials(){
 var box=$("mxAiPublishedMaterials");if(!box)return;
 if(!state.publishedMaterials.length){box.textContent="لا توجد مواد منشورة في قائمة المحتوى.";return;}
 box.innerHTML=state.publishedMaterials.map(function(item){
  var link=item.file_url||item.external_url||"";
  var imported=state.sources.some(function(source){return Boolean(link)&&source.source_url===link;});
  var canImport=Boolean(link||String(item.description||"").trim());
  var label=imported?"تم استيراده بالفعل":canImport?"تحليل هذا الملف":"لا يوجد محتوى قابل للقراءة";
  return '<article class="mx-ai-source"><div><strong>'+esc(item.title||item.file_name||"مادة")+'</strong><small>'+esc(item.subject||"")+' · '+esc(item.category||"")+' · '+esc(item.file_name||"")+'</small></div><div class="mx-ai-actions">'+(link?'<a class="mx-ai-btn" href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">فتح الملف الأصلي</a>':'')+'<button class="mx-ai-btn '+(canImport&&!imported?"primary":"")+'" '+(!canImport||imported?'disabled':'')+' data-material-id="'+esc(item.id)+'" onclick="matrixAiImportPublishedMaterial(this.dataset.materialId)">'+label+'</button></div></article>';
 }).join("");
}
async function importPublishedMaterial(id){
 if(state.busy)return false;
 var item=state.publishedMaterials.find(function(row){return row.id===id;});
 if(!item)throw new Error("الملف المنشور غير موجود.");
 var link=item.file_url||item.external_url||"";
 if(state.sources.some(function(source){return (link&&source.source_url===link)||(!link&&source.title===item.title&&source.subject===item.subject);}))return false;
 $("mxAiTitle").value=item.title||item.file_name||"مصدر MATRIX";
 $("mxAiSubject").value=item.subject||"مادة غير محددة";
 if(link){$("mxAiUrl").value=link;return await start("url");}
 if(String(item.description||"").trim()){$("mxAiText").value=item.description;return await start("text");}
 note("mxAiMainMsg","هذا السجل لا يحتوي على ملف أو وصف يمكن للذكاء الاصطناعي قراءته.","error");return false;
}
async function importAllPublishedMaterials(){
 if(state.busy)return;
 var candidates=state.publishedMaterials.filter(function(item){
  var link=item.file_url||item.external_url||"";
  var hasContent=Boolean(link||String(item.description||"").trim());
  var exists=state.sources.some(function(source){return (link&&source.source_url===link)||(!link&&source.title===item.title&&source.subject===item.subject);});
  return hasContent&&!exists;
 });
 if(!candidates.length){note("mxAiMainMsg","كل الملفات القابلة للقراءة مستوردة بالفعل، أو لا يوجد محتوى إضافي.","success");return;}
 if(!await window.matrixConfirm("سيتم استيراد وتحليل "+candidates.length+" ملفًا منشورًا بالتتابع. سيبقى كل ملف أصلي محفوظًا، ولن يتم نشر أي امتحان تلقائيًا. هل تبدأ؟"))return;
 var completed=0,failed=[];
 for(var i=0;i<candidates.length;i++){
  var item=candidates[i];
  $("mxAiTitle").value=item.title||item.file_name||"مصدر MATRIX";
  $("mxAiSubject").value=item.subject||"مادة غير محددة";
  progress(Math.round(i/candidates.length*95),"تحليل الملف "+(i+1)+" من "+candidates.length+": "+(item.title||item.file_name||""));
  var ok=await importPublishedMaterial(item.id);
  if(ok)completed++;else failed.push(item.title||item.file_name||"ملف");
  await refresh();
 }
 progress(100,"انتهى استيراد الملفات المنشورة.");
 note("mxAiMainMsg","اكتمل استيراد "+completed+" ملفًا. "+(failed.length?"تحتاج إعادة محاولة: "+failed.join("، "):"تمت معالجة كل الملفات المتاحة. راجع المسودات قبل النشر."),failed.length?"error":"success");
}
async function readSavedSource(id,skipConfirm){
 if(state.busy)return;
 var source=state.sources.find(function(item){return item.id===id;});
 if(!source||!source.storage_path){note("mxAiMainMsg","الملف الأصلي غير موجود في التخزين. أعد اختيار الملف من جهازك.","error");return;}
 if(!skipConfirm&&!await window.matrixConfirm("إعادة قراءة الملف المحفوظ "+(source.original_file_name||source.title)+"؟ سيتم الاحتفاظ بالمصدر الحالي ولن يتم إنشاء نسخة مكررة."))return;
 busy(true);progress(3,"جارٍ استرجاع الملف الأصلي المحفوظ...");
 try{
  var downloaded=await db.storage.from("matrix-exam-sources").download(source.storage_path);
  if(downloaded.error)throw new Error("تعذر استرجاع الملف الأصلي: "+downloaded.error.message);
  var filename=source.original_file_name||"matrix-source.pdf";
  var file=new File([downloaded.data],filename,{type:source.mime_type||downloaded.data.type||"application/octet-stream"});
  if(file.size>52428800)throw new Error("الملف أكبر من 50 ميجابايت.");
  var extracted=await extract(file);
  var text=await resolveSourceText(source.id,extracted);
  var chunks=chunksOf(text,45000);
  if(!chunks.length)throw new Error("لم يتم استخراج نص دراسي من الملف.");
  for(var i=0;i<chunks.length;i+=20){
   var batch=chunks.slice(i,i+20).map(function(content,j){return {chunk_index:i+j,content:content,source_location:{part:i+j+1,source_type:"file",original_file_name:filename}};});
   await api("append-chunks",{source_id:source.id,chunks:batch});
   progress(12+Math.round(Math.min(i+20,chunks.length)/chunks.length*25),"حفظ نص الملف الأصلي: "+Math.min(i+20,chunks.length)+" من "+chunks.length+" جزء");
  }
  await resumeSourceAfterUpload(source.id,chunks.length);
 }catch(error){await refresh();note("mxAiMainMsg",error.message||"تعذر استرجاع الملف المحفوظ. لم يتم حذف الأصل.","error");}
 finally{busy(false);}
}
async function resumeSourceAfterUpload(id,totalChunks){
 var done=false,processed=0;
 for(var j=0;j<Math.max(totalChunks*3+18,45);j++){
  var result=await api("analyze-next",{source_id:id});
  if(result.done){done=true;break;}
  if(result.failed_chunks||result.error)throw new Error(result.message||result.error||"فشل تحليل جزء من الملف. أعد المحاولة لاحقًا.");
  if(result.processed_chunks)processed=result.processed_chunks;
  progress(40+Math.round(processed/Math.max(totalChunks,1)*55),"تحليل الملف المحفوظ: "+processed+" من "+totalChunks+" جزء");
  if(result.busy||result.retry||result.recovered_chunks)await new Promise(function(resolve){setTimeout(resolve,900);});
 }
 await refresh();
 if(!done)throw new Error("تم حفظ النص لكن لم يكتمل التحليل. استخدم زر استكمال التحليل من قائمة المصادر.");
 var current=state.sources.find(function(item){return item.id===id;});
 if(current&&current.draft&&current.draft.id)await openDraft(current.draft.id);
 progress(100,"اكتمل تحليل الملف المحفوظ.");
 note("mxAiMainMsg","تمت قراءة الملف الأصلي وإكمال تحليله دون إنشاء مسودة مكررة.","success");
}
async function resumeSource(id,skipConfirm){
 if(state.busy)return;
 var source=state.sources.find(function(item){return item.id===id;});
 if(!source){note("mxAiMainMsg","المصدر غير موجود في القائمة؛ حدّث المصادر أولًا.","error");return;}
 if(!skipConfirm&&!await window.matrixConfirm("استكمال تحليل المصدر "+(source.title||"") +"؟ سيكمل MATRIX من الأجزاء المحفوظة دون إعادة رفع الملف."))return;
 busy(true);progress(4,"جارٍ استعادة الأجزاء المتوقفة...");
 try{
  var resumed=await api("resume-source",{source_id:id});
  if(resumed.resumed===false){await refresh();note("mxAiMainMsg",resumed.message||"المصدر جاهز للمراجعة.","success");return;}
  var done=false,lastProgress=0;
  for(var i=0;i<180;i++){
   var result=await api("analyze-next",{source_id:id});
   if(result.done){done=true;break;}
   if(result.failed_chunks)throw new Error(result.message||"هناك أجزاء فشلت؛ حاول استكمالها مرة أخرى.");
   if(result.error)throw new Error(result.error);
   if(result.processed_chunks&&result.processed_chunks!==lastProgress){lastProgress=result.processed_chunks;progress(10+Math.min(85,Math.round(lastProgress/Math.max(1,source.chunk_count||1)*85)),"استكمال تحليل المصدر: "+lastProgress+" جزء");}
   if(result.busy||result.retry||result.recovered_chunks)await new Promise(function(resolve){setTimeout(resolve,900);});
  }
  await refresh();
  if(!done)throw new Error("لم يكتمل التحليل بعد عدد المحاولات المحدد. المصدر محفوظ؛ حاول استكماله مرة أخرى.");
  if(source.draft&&source.draft.id)await openDraft(source.draft.id);
  progress(100,"اكتمل استكمال التحليل.");
  note("mxAiMainMsg","اكتمل تحليل المصدر. راجع الأسئلة والفصول قبل اعتمادها.","success");
 }catch(error){await refresh();note("mxAiMainMsg",error.message||"تعذر استكمال التحليل. المصدر الأصلي محفوظ.","error");}
 finally{busy(false);}
}
async function generateAllChapters(confirmed){
 if(state.busy||!state.draft)return;
 var chapters=Array.isArray(state.draft.chapters)?state.draft.chapters:[];
 if(!chapters.length){note("mxAiMainMsg","لم يتم استخراج فصول من المصدر. استكمل تحليل الملف أولًا.","error");return;}
 if(!confirmed&&!await window.matrixConfirm("سيُكمل MATRIX تلقائيًا حتى 60 سؤالًا لكل فصل: 30 صح/خطأ و30 اختيارًا من متعدد. سيحسب الأسئلة الموجودة ولن يكررها، ثم يتركها للمراجعة والاعتماد قبل النشر. هل تبدأ؟"))return;
 var draftId=state.draft.id,total=chapters.length,generated=0,failed=[],completed=0;
 busy(true);
 try{
  await openDraft(draftId);
  for(var i=0;i<total;i++){
   var chapter=chapters[i],chapterName=chapter.title||chapter.key;
   progress(3+Math.round(i/total*88),"الفصل "+(i+1)+" من "+total+" · "+chapterName+" · تجهيز الأسئلة");
   for(var typeIndex=0;typeIndex<2;typeIndex++){
    var type=typeIndex===0?"true_false":"multiple_choice";
    var made=state.questions.filter(function(q){return q.chapter_key===chapter.key&&q.question_type===type;}).length;
    var idle=0,attempt=0;
    while(made<30&&attempt<18&&idle<3){
     var batch=Math.min(5,30-made);
     var payload={draft_id:draftId,chapter_key:chapter.key,true_false_count:type==="true_false"?batch:0,multiple_choice_count:type==="multiple_choice"?batch:0,generation_batch:attempt};
     try{
      var result=await api("generate-chapter",payload),added=Number(result[type]||0);
      generated+=Number(result.generated||0);made+=added;
      if(added>0)idle=0;else idle++;
      progress(5+Math.round(((i+(typeIndex+(made/30))/2)/total)*82),"الفصل "+(i+1)+"/"+total+" · "+chapterName+" · "+(type==="true_false"?"صح/خطأ":"اختيار متعدد")+" · "+made+"/30");
     }catch(error){
      idle++;
      if(idle>=3){failed.push(chapterName+" — "+(type==="true_false"?"صح/خطأ":"اختيار متعدد")+": "+(error.message||"تعذر استكمال الدفعة"));break;}
     }
     attempt++;
    }
    if(made<30)failed.push(chapterName+" — "+(type==="true_false"?"صح/خطأ":"اختيار متعدد")+": تم "+made+"/30 بسبب محدودية الأدلة أو تكرار الأسئلة.");
   }
   await openDraft(draftId);
   var after=state.questions.filter(function(q){return q.chapter_key===chapter.key;}).length;
   if(after>=60)completed++;
   progress(5+Math.round(((i+1)/total)*85),"اكتمل فحص الفصل "+(i+1)+" من "+total+" · "+after+"/60 سؤال");
  }
  await openDraft(draftId);progress(100,"اكتمل تشغيل مولّد جميع الفصول.");
  var message="أُضيف "+generated+" سؤالًا جديدًا. اكتملت "+completed+" من "+total+" فصول بالعدد المستهدف (60 سؤالًا لكل فصل).";
  if(failed.length)message+=" الفصول التي تحتاج مراجعة أو أدلة إضافية: "+failed.join("؛ ");
  message+=" راجع الأسئلة ثم اعتمد المناسب قبل النشر.";
  note("mxAiMainMsg",message,failed.length?"error":"success");
 }catch(error){note("mxAiMainMsg",error.message||"تعذر إكمال توليد جميع الفصول؛ المصدر محفوظ ويمكن استكماله دون إعادة رفعه.","error");}
 finally{busy(false);}
}
async function approveValidQuestions(){
 if(state.busy||!state.draft)return;
 if(!await window.matrixConfirm("سيعتمد النظام فقط الأسئلة التي لها إجابة واختيارات صحيحة واقتباس مطابق حرفيًا لنص المصدر، ويتجاوز أي سؤال غير مطابق. هل توافق؟"))return;
 busy(true);
 try{
  var result=await api("approve-valid-questions",{draft_id:state.draft.id});
  await openDraft(state.draft.id);
  note("mxAiMainMsg","تم اعتماد "+Number(result.approved||0)+" سؤال مطابق للمصدر، وتجاوز "+Number(result.skipped||0)+" سؤال يحتاج مراجعة يدوية.","success");
 }catch(error){note("mxAiMainMsg",error.message||"تعذر اعتماد الأسئلة.","error");}
 finally{busy(false);}
}
async function deleteExamDraft(id){
 if(state.busy)return;
 if(!await window.matrixConfirm("سيتم حذف مسودة الامتحان وأسئلتها فقط. سيظل الملف الأصلي والمصدر والمقاطع والمنشورات المرتبطة به محفوظة. هل تتابع؟"))return;
 busy(true);
 try{await api("delete-exam-draft-preserve-source",{draft_id:id});if(state.draft&&state.draft.id===id)closeDraft();await refresh();note("mxAiMainMsg","تم حذف مسودة الامتحان وأسئلتها فقط، وتم الاحتفاظ بالمصدر والملف الأصلي.","success");}
 catch(error){note("mxAiMainMsg",error.message||"تعذر حذف المسودة.","error");}
 finally{busy(false);}
}
function toggleDraftSelection(checked){document.querySelectorAll("#mxAiSources [data-mx-ai-select-draft]:not(:disabled)").forEach(function(input){input.checked=checked;});}
function togglePostSelection(checked){document.querySelectorAll("#mxAiPostDraftList [data-mx-ai-select-post]:not(:disabled)").forEach(function(input){input.checked=checked;});}
async function deleteDraftBatch(ids,label){
 if(state.busy)return;
 var unique=[...new Set(ids.filter(Boolean))];if(!unique.length){note("mxAiMainMsg","لم يتم تحديد أي مسودات.","error");return;}
 if(!await window.matrixConfirm("سيتم حذف "+unique.length+" "+label+" غير منشورة فقط. لن يتم حذف أي امتحان أو منشور منشور أو ملف أصلي في مكتبة MATRIX. هل تتابع؟"))return;
 busy(true);var deleted=0,skipped=[];
 try{
  for(var i=0;i<unique.length;i++){
   try{await api("delete-exam-draft-preserve-source",{draft_id:unique[i]});deleted++;if(state.draft&&state.draft.id===unique[i])closeDraft();}
   catch(error){skipped.push(error.message||"تعذر حذف مسودة");}
   progress(Math.round((i+1)/unique.length*100),"حذف المسودات المحددة: "+(i+1)+"/"+unique.length);
  }
  await refresh();
  note("mxAiMainMsg","تم حذف "+deleted+" مسودة. "+(skipped.length?"تعذر حذف "+skipped.length+" مسودة محمية أو مرتبطة بمحتوى منشور.":"لم يتم المساس بأي محتوى منشور."),skipped.length?"error":"success");
 }catch(error){note("mxAiMainMsg",error.message||"تعذر تنفيذ الحذف الجماعي.","error");}
 finally{busy(false);}
}
async function deleteSelectedDrafts(){var ids=[...document.querySelectorAll("#mxAiSources [data-mx-ai-select-draft]:checked")].map(function(x){return x.value;});await deleteDraftBatch(ids,"مسودة امتحان");}
async function deleteAllDrafts(){await deleteDraftBatch(state.sources.map(function(s){return s.draft&&s.draft.id;}).filter(Boolean),"مسودة امتحان");}
async function deleteSelectedPosts(){
 if(state.busy)return;var ids=[...document.querySelectorAll("#mxAiPostDraftList [data-mx-ai-select-post]:checked:not(:disabled)")].map(function(x){return x.value;});
 if(!ids.length){note("mxAiPostMsg","لم يتم تحديد مسودات منشورات قابلة للحذف.","error");return;}
 if(!await window.matrixConfirm("حذف "+ids.length+" مسودة منشور غير منشورة؟ المنشورات المنشورة لا يمكن حذفها من شاشة المسودات."))return;
 busy(true);var deleted=0,failed=0;
 try{
  for(var i=0;i<ids.length;i++){try{await api("delete-material-post-draft",{draft_id:ids[i]});deleted++;}catch(_){failed++;}}
  await refresh();note("mxAiPostMsg","تم حذف "+deleted+" مسودة منشور."+(failed?" وتعذر حذف "+failed+" مسودة محمية.":""),failed?"error":"success");
 }catch(error){note("mxAiPostMsg",error.message||"تعذر الحذف الجماعي.","error");}finally{busy(false);}
}
async function deleteMaterialPostDraft(id){
 if(state.busy)return;
 if(!await window.matrixConfirm("حذف مسودة المنشور غير المنشورة؟ لن يتم حذف أي منشور ظهر للطلاب أو ملف أصلي."))return;
 busy(true);
 try{await api("delete-material-post-draft",{draft_id:id});if(state.postDraft&&state.postDraft.id===id){state.postDraft=null;if($("mxAiPostPanel"))$("mxAiPostPanel").hidden=true;}await refresh();note("mxAiPostMsg","تم حذف مسودة المنشور غير المنشورة.","success");}
 catch(error){note("mxAiPostMsg",error.message||"تعذر حذف مسودة المنشور.","error");}
 finally{busy(false);}
}
function renderOwnerMessages(){
 var box=$("mxAiOwnerMessages");if(!box)return;
 if(!state.ownerMessages.length){box.innerHTML='<div class="mx-ai-muted">أهلًا بيك. أنا مساعدك الإداري في MATRIX. أقدر أراجع معاك الملفات والمصادر والامتحانات، وأقترح تحسينات وخطوات تنفيذية آمنة.</div>';return;}
 var allowed=new Set(["resume_source","open_draft","generate_questions","compose_post"]);
 box.innerHTML=state.ownerMessages.map(function(message){
  var actions=Array.isArray(message.actions)?message.actions.filter(function(action){return action&&allowed.has(action.type);}):[];
  var actionHtml=actions.length?'<div class="mx-ai-actions mx-ai-owner-actions">'+actions.map(function(action){
   return '<button class="mx-ai-btn primary" type="button" data-owner-action="'+esc(action.type)+'" data-source-id="'+esc(action.source_id||"")+'" data-draft-id="'+esc(action.draft_id||"")+'">'+esc(action.label||"تنفيذ الإجراء")+'</button><span class="mx-ai-muted">'+esc(action.reason||"")+'</span>';
  }).join("")+'</div>':"";
  return '<div class="mx-ai-owner-message '+(message.role==="user"?"user":"assistant")+'">'+esc(message.content||"")+'</div>'+(Array.isArray(message.suggestions)&&message.suggestions.length?'<div class="mx-ai-muted">'+message.suggestions.map(esc).join(" • ")+'</div>':"")+actionHtml;
 }).join("");
 box.querySelectorAll("[data-owner-action]").forEach(function(button){
  button.addEventListener("click",function(){
   runOwnerAction(button.dataset.ownerAction,button.dataset.sourceId,button.dataset.draftId);
  });
 });
 box.scrollTop=box.scrollHeight;
}
async function runOwnerAction(type,sourceId,draftId){
 if(state.busy)return;
 var supported=["resume_source","open_draft","generate_questions","compose_post"];
 if(supported.indexOf(type)<0)return;
 try{
  if(type==="resume_source"||type==="compose_post"){
   await refresh();
   var source=state.sources.find(function(item){return item.id===sourceId;});
   if(!source)throw new Error("المصدر المحدد لم يعد موجودًا. حدّث قائمة المصادر.");
   if(type==="resume_source"){
    if(!await window.matrixConfirm("تأكيد استكمال تحليل «"+(source.title||"المصدر")+"»؟ سيُستخدم الملف المحفوظ أو النص الموجود، ولن يُحذف أي أصل."))return;
    if(Number(source.chunk_count||0)===0&&source.storage_path)await readSavedSource(source.id,true);
    else await resumeSource(source.id,true);
   }else{
    if(!await window.matrixConfirm("إنشاء مسودة منشور تعليمي من «"+(source.title||"المصدر")+"»؟ لن يظهر المنشور للطلاب قبل موافقتك من شاشة المعاينة."))return;
    await composePost(source.id);
   }
   return;
  }
  if(type==="open_draft"){
   if(!draftId)throw new Error("معرّف المسودة غير موجود.");
   await openDraft(draftId);
   return;
  }
  if(type==="generate_questions"){
   if(!draftId)throw new Error("معرّف المسودة غير موجود.");
   if(!await window.matrixConfirm("تأكيد توليد الأسئلة من النص الأصلي لهذه المسودة؟ لن تُنشر الأسئلة قبل مراجعتها واعتمادها."))return;
   await openDraft(draftId);
   await generateAllChapters(true);
  }
 }catch(error){
  note("mxAiOwnerMsg",error.message||"تعذر تنفيذ الإجراء المقترح.","error");
 }
}
async function ownerSend(){
 if(state.busy)return;
 var input=$("mxAiOwnerInput"),message=(input?.value||"").trim();if(!message)return;
 state.ownerMessages.push({role:"user",content:message});state.ownerMessages=state.ownerMessages.slice(-10);
 input.value="";renderOwnerMessages();busy(true);note("mxAiOwnerMsg","جارٍ مراجعة سياق MATRIX وتجهيز الرد...","success");
 try{
  var result=await api("owner-assistant",{messages:state.ownerMessages.map(function(item){return {role:item.role,content:item.content};})});
  state.ownerMessages.push({role:"assistant",content:result.reply||"لم يصل رد مكتمل.",suggestions:result.suggestions||[],actions:Array.isArray(result.actions)?result.actions:[]});
  state.ownerMessages=state.ownerMessages.slice(-10);renderOwnerMessages();note("mxAiOwnerMsg","تم الرد بناءً على بيانات المحتوى المتاحة للمساعد.","success");
 }catch(error){
  state.ownerMessages.push({role:"assistant",content:error.message||"تعذر الاتصال بالمساعد الإداري."});
  state.ownerMessages=state.ownerMessages.slice(-10);renderOwnerMessages();note("mxAiOwnerMsg",error.message||"تعذر الاتصال بالمساعد الإداري.","error");
 }finally{busy(false);if(input)input.focus();}
}
function ownerReset(){state.ownerMessages=[];renderOwnerMessages();note("mxAiOwnerMsg","بدأت محادثة جديدة. بيانات الموقع لم تتغير.","success");}
async function refresh(){
 try{
  await caps();
  var d=await api("list-sources");state.sources=d.sources||[];
  var pm=await api("list-published-materials");state.publishedMaterials=pm.materials||[];
  var pd=await api("list-material-post-drafts");state.postDrafts=pd.drafts||[];
  var host=$("mxAiSources");if(host){
   host.innerHTML=state.sources.length?state.sources.map(function(source){
    var draft=source.draft||{},updatedAt=Date.parse(source.updated_at||source.created_at||""),pending=["processing","queued","uploaded"].includes(source.processing_status)&&Number.isFinite(updatedAt)&&Date.now()-updatedAt>10*60*1000;
    var label=pending?(source.processing_status==="processing"?"متوقف — يحتاج استكمالًا":"لم تبدأ المعالجة بعد"):({queued:"في انتظار التحليل",processing:"قيد التحليل",needs_review:"جاهز للمراجعة",ready:"تم النشر",failed:"تعذرت المعالجة"})[source.processing_status]||source.processing_status;
    var linked=state.postDrafts.filter(function(p){return p.source_id===source.id;}).sort(function(a,b){return String(b.updated_at||"").localeCompare(String(a.updated_at||""));})[0];
    return '<div class="mx-ai-source"><label class="mx-ai-select-item"><input type="checkbox" data-mx-ai-select-draft value="'+esc(draft.id||"")+'" '+(draft.id?"":"disabled")+' aria-label="تحديد مسودة الامتحان"></label><div><strong>'+esc(source.title)+'</strong><small'+(pending?' style="color:#ff9aa5;font-weight:800"':'')+'>'+esc(source.subject)+" · "+esc(label)+" · "+Number(source.processed_chunk_count||0)+"/"+Number(source.chunk_count||0)+" جزء"+(linked?" · منشور: "+esc(linked.status):"")+'</small></div><div class="mx-ai-actions">'+(draft.id?'<button class="mx-ai-btn" onclick="matrixAiOpenDraft(\''+esc(draft.id)+'\')">فتح المسودة</button>':'')+'<button class="mx-ai-btn primary" onclick="matrixAiComposePost(\''+esc(source.id)+'\')">اقتراح منشور للطالب</button></div></div>';
   }).join(""):'لا توجد مصادر بعد. أضف كتابًا أو محاضرة ثم اطلب اقتراح منشور.';
  }
  if(host)host.querySelectorAll(".mx-ai-source").forEach(function(row,index){
   var source=state.sources[index];
   if(!source||source.processing_status==="ready"||source.processing_status==="needs_review")return;
   var actions=row.querySelector(".mx-ai-actions");if(!actions)return;
   var button=document.createElement("button");button.type="button";button.className="mx-ai-btn";
   var updatedAt=Date.parse(source.updated_at||source.created_at||""),pending=["processing","queued","uploaded"].includes(source.processing_status)&&Number.isFinite(updatedAt)&&Date.now()-updatedAt>10*60*1000;
   button.textContent=Number(source.chunk_count||0)===0&&source.storage_path?"إعادة قراءة الملف المحفوظ":pending?(source.processing_status==="processing"?"استكمال المعالجة المتوقفة":"بدء المعالجة الآن"):"استكمال التحليل";
   button.addEventListener("click",function(){if(Number(source.chunk_count||0)===0&&source.storage_path)readSavedSource(source.id);else resumeSource(source.id);});actions.insertBefore(button,actions.firstChild);
  });
  if(host)host.querySelectorAll(".mx-ai-source").forEach(function(row,index){
   var source=state.sources[index];if(!source||!source.draft||!source.draft.id)return;
   var actions=row.querySelector(".mx-ai-actions");if(!actions||actions.querySelector("[data-delete-exam-draft]"))return;
   var button=document.createElement("button");button.type="button";button.className="mx-ai-btn danger";button.dataset.deleteExamDraft="true";button.title="حذف المسودة";button.setAttribute("aria-label","حذف المسودة");button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m-10 0 1 14h10l1-14M10 10v6m4-6v6"/></svg>حذف المسودة';
   button.addEventListener("click",function(){deleteExamDraft(source.draft.id);});actions.appendChild(button);
  });
  renderPublishedMaterials();
  renderPostDraftList();
 }catch(e){note("mxAiMainMsg",e.message,"error");}
}
function renderPostDraftList(){
 var box=$("mxAiPostDraftList");if(!box)return;
 if(!state.postDrafts.length){box.textContent="لا توجد مسودات منشورات بعد. اختر مصدرًا واضغط اقتراح منشور للطالب.";return;}
 box.innerHTML=state.postDrafts.map(function(draft){
  var status=draft.status==="published"?"تم النشر":draft.status==="rejected"?"مرفوضة":"بانتظار الموافقة";
  return '<div class="mx-ai-post-draft"><label class="mx-ai-select-item"><input type="checkbox" data-mx-ai-select-post value="'+esc(draft.id)+'" '+(draft.status==="published"?"disabled":"")+' aria-label="تحديد مسودة المنشور"></label><div><strong>'+esc(draft.title)+'</strong><small>'+esc(draft.subject)+' · '+status+'</small></div>'+(draft.status==="draft"?'<button class="mx-ai-btn" onclick="matrixAiLoadPost(\''+esc(draft.id)+'\')">معاينة / تعديل</button>':'<span class="mx-ai-muted">'+status+'</span>')+'</div>';
 }).join("");
 box.querySelectorAll(".mx-ai-post-draft").forEach(function(row,index){
  var draft=state.postDrafts[index];if(!draft||draft.status==="published")return;
  var actions=row.querySelector("button")?.parentElement||row;
  var button=document.createElement("button");button.type="button";button.className="mx-ai-btn";button.textContent="حذف المسودة";
  button.addEventListener("click",function(){deleteMaterialPostDraft(draft.id);});actions.appendChild(button);
 });
}
function renderPostDraft(){
 var draft=state.postDraft;if(!draft)return;
 $("mxAiPostDraftId").value=draft.id||"";
 $("mxAiPostTitle").value=draft.title||"";
 $("mxAiPostSubject").value=draft.subject||"";
 $("mxAiPostCategory").value=draft.category||"summaries";
 $("mxAiPostDescription").value=draft.description||"";
 $("mxAiPostText").value=draft.post_text||"";
 var points=Array.isArray(draft.key_points)?draft.key_points:[];
 $("mxAiPostPoints").innerHTML=points.length?'<h4>أمثلة ونقاط مهمة من المصدر</h4>'+points.map(function(item){return '<article class="mx-ai-post-point"><strong>'+esc(item.heading||"")+'</strong><p>'+esc(item.explanation||"")+'</p><p><b>مثال:</b> '+esc(item.example||"")+'</p></article>';}).join(""):'<p class="mx-ai-muted">لا توجد نقاط إضافية.</p>';
 $("mxAiPostPanel").hidden=false;
 $("mxAiPostPanel").scrollIntoView({behavior:"smooth",block:"start"});
}
async function composePost(sourceId){
 if(state.busy)return;busy(true);note("mxAiPostMsg","جارٍ إعداد المنشور من محتوى المصدر...","success");
 try{var result=await api("compose-material-post",{source_id:sourceId});state.postDraft=result.draft;renderPostDraft();note("mxAiPostMsg","تم إنشاء مسودة المنشور. راجع النص والعنوان والقسم، وعدّل أي شيء قبل النشر.","success");await refresh();}
 catch(error){note("mxAiPostMsg",error.message||"تعذر إنشاء المنشور.","error");}
 finally{busy(false);}
}
async function loadPost(id){
 var result=await api("list-material-post-drafts");state.postDrafts=result.drafts||[];
 var selected=state.postDrafts.find(function(item){return item.id===id;});
 if(!selected)throw new Error("مسودة المنشور غير موجودة.");
 state.postDraft=selected;renderPostDraft();
}
async function publishPost(){
 if(state.busy||!state.postDraft)return;
 var payload={draft_id:$("mxAiPostDraftId").value,title:$("mxAiPostTitle").value.trim(),subject:$("mxAiPostSubject").value.trim(),category:$("mxAiPostCategory").value,description:$("mxAiPostDescription").value.trim(),post_text:$("mxAiPostText").value.trim()};
 if(!payload.title||!payload.subject||!payload.description||!payload.post_text){note("mxAiPostMsg","أكمل العنوان والمادة والوصف ونص المنشور قبل النشر.","error");return;}
 if(!await window.matrixConfirm("تأكيد نشر هذا المنشور للطلاب في القسم المحدد؟"))return;
 busy(true);note("mxAiPostMsg","جارٍ نشر المحتوى واعتماده...","success");
 try{
  await api("publish-material-post",payload);
  note("mxAiPostMsg","تم نشر المنشور بنجاح. سيظهر للطلاب في القسم المحدد.","success");
  if(typeof loadPublicContent==="function")await loadPublicContent();
  state.postDraft=null;$("mxAiPostPanel").hidden=true;await refresh();
 }catch(error){note("mxAiPostMsg",error.message||"تعذر نشر المنشور.","error");}
 finally{busy(false);}
}
async function rejectPost(){
 if(!state.postDraft||!await window.matrixConfirm("رفض هذه المسودة؟ لن يتم نشرها للطلاب."))return;
 busy(true);
 try{await api("reject-material-post",{draft_id:state.postDraft.id});state.postDraft=null;$("mxAiPostPanel").hidden=true;await refresh();}
 catch(error){note("mxAiPostMsg",error.message||"تعذر رفض المسودة.","error");}
 finally{busy(false);}
}
function closePost(){state.postDraft=null;if($("mxAiPostPanel"))$("mxAiPostPanel").hidden=true;}

async function openDraft(id){
 try{var d=await api("get-draft",{draft_id:id});state.draft=d.draft;state.questions=d.questions||[];$("mxAiDraftPanel").hidden=false;$("mxAiDraftTitle").textContent=state.draft.title||"مراجعة المسودة";$("mxAiDraftMeta").textContent=(state.draft.subject||"")+" · "+state.questions.length+" سؤال";renderDraft();$("mxAiDraftPanel").scrollIntoView({behavior:"smooth",block:"start"});}
 catch(e){note("mxAiMainMsg",e.message,"error");}
}
function renderDraft(){
 var chapters=Array.isArray(state.draft.chapters)?state.draft.chapters:[];
 $("mxAiChapterTools").innerHTML=chapters.map(function(ch){var count=state.questions.filter(function(q){return q.chapter_key===ch.key;}).length,approved=state.questions.filter(function(q){return q.chapter_key===ch.key&&q.review_status==="approved";}).length;return '<div class="mx-ai-card" style="margin:10px 0"><div class="mx-ai-actions" style="justify-content:space-between"><div><strong>'+esc(ch.title||ch.key)+'</strong><div class="mx-ai-muted">'+count+" سؤال · "+approved+' معتمد</div></div><input id="mxTf_'+esc(ch.key)+'" type="number" min="0" max="100" value="30" class="mx-ai-field" style="width:65px"><input id="mxMc_'+esc(ch.key)+'" type="number" min="0" max="100" value="30" class="mx-ai-field" style="width:65px"><button class="mx-ai-btn" onclick="matrixAiGenerate(\''+esc(ch.key)+'\')">توليد أسئلة</button></div><small class="mx-ai-muted">العدد الأول صح/خطأ، والثاني اختيار متعدد، حتى 100 في الدفعة.</small></div>';}).join("")||"لم يتم اكتشاف فصول.";
 $("mxAiQuestions").innerHTML=state.questions.map(function(q,i){return '<article class="mx-ai-question"><div class="meta">'+esc(q.chapter_title||q.chapter_key)+" · "+esc(q.question_type)+" · "+esc(q.review_status)+" · "+esc(q.origin)+'</div><p><strong>'+(i+1)+". "+esc(q.question)+'</strong></p><div class="meta">'+(q.options||[]).map(function(o,j){return (j===Number(q.answer_index)?"✓ ":"")+esc(o);}).join(" | ")+'</div><div class="mx-ai-excerpt">دليل المصدر: '+esc(q.source_excerpt||"لا يوجد")+'</div><div class="mx-ai-actions"><button class="mx-ai-btn primary" onclick="matrixAiReview(\''+esc(q.id)+'\',\'approved\')">اعتماد</button><button class="mx-ai-btn" onclick="matrixAiEdit(\''+esc(q.id)+'\')">تعديل</button><button class="mx-ai-btn" onclick="matrixAiReview(\''+esc(q.id)+'\',\'rejected\')">رفض</button><button class="mx-ai-btn" onclick="matrixAiDelete(\''+esc(q.id)+'\')">حذف</button></div>'+(q.quality_flags&&q.quality_flags.length?'<div class="mx-ai-msg error">تنبيهات: '+esc(q.quality_flags.join("، "))+"</div>":"")+"</article>";}).join("")||'<p class="mx-ai-muted">لا توجد أسئلة بعد. ابدأ بتوليد الأسئلة من الفصل.</p>';
}
async function generate(key){try{var tf=Number($("mxTf_"+key).value),mc=Number($("mxMc_"+key).value);if(tf<0||mc<0||tf+mc<1||tf+mc>100)throw new Error("الإجمالي يجب أن يكون من 1 إلى 100.");busy(true);var r=await api("generate-chapter",{draft_id:state.draft.id,chapter_key:key,true_false_count:tf,multiple_choice_count:mc});note("mxAiMainMsg","تم توليد "+r.generated+" سؤال. "+(r.shortfall?"تعذر إنشاء "+r.shortfall+" سؤال بالجودة المطلوبة.":""),"success");await openDraft(state.draft.id);}catch(e){note("mxAiMainMsg",e.message,"error");}finally{busy(false);}}
async function review(id,status){try{busy(true);await api("review-question",{question_id:id,review_status:status});await openDraft(state.draft.id);note("mxAiMainMsg","تم تحديث مراجعة السؤال.","success");}catch(e){note("mxAiMainMsg",e.message,"error");}finally{busy(false);}}
async function edit(id){var q=state.questions.find(function(x){return x.id===id;});if(!q)return;var question=await window.matrixPrompt("نص السؤال",q.question);if(question===null)return;var opts=await window.matrixPrompt("الاختيارات — كل اختيار في سطر",q.options.join("\n"));if(opts===null)return;var options=opts.split(/\r?\n/).map(function(x){return x.trim();}).filter(Boolean),answer=Number(await window.matrixPrompt("رقم الإجابة الصحيحة، يبدأ من 1",String(Number(q.answer_index)+1)))-1;if(!Number.isInteger(answer)||answer<0||answer>=options.length)return window.matrixAlert("رقم الإجابة غير صحيح.");try{busy(true);await api("update-question",{question_id:id,question:question,options:options,answer_index:answer,explanation:q.explanation||"",source_excerpt:q.source_excerpt,learning_objective:q.learning_objective,cognitive_level:q.cognitive_level});await openDraft(state.draft.id);note("mxAiMainMsg","تم الحفظ وأعيد السؤال للمراجعة.","success");}catch(e){note("mxAiMainMsg",e.message,"error");}finally{busy(false);}}
async function remove(id){if(!await window.matrixConfirm("حذف السؤال؟"))return;try{busy(true);await api("delete-question",{question_id:id});await openDraft(state.draft.id);}catch(e){note("mxAiMainMsg",e.message,"error");}finally{busy(false);}}
async function publish(){if(!state.draft||!await window.matrixConfirm("نشر الامتحان للطلاب بعد التحقق من اعتماد كل الأسئلة؟"))return;try{busy(true);var duration=$("mxAiDuration").value,attempts=$("mxAiAttempts").value,r=await api("publish-draft",{draft_id:state.draft.id,settings:{duration_minutes:duration?Number(duration):null,max_attempts:attempts?Number(attempts):null,exam_mode:$("mxAiOfficial").checked?"official":"practice",show_results_immediately:$("mxAiShowResults").checked,show_answers:$("mxAiShowAnswers").checked,show_explanations:$("mxAiShowExplanations").checked,allow_wrong_retry:$("mxAiRetry").checked}});note("mxAiPublishMsg","تم نشر "+r.count+" امتحان/امتحانات بنجاح.","success");await refresh();if(typeof loadPublicContent==="function")await loadPublicContent();}catch(e){note("mxAiPublishMsg",e.message,"error");}finally{busy(false);}}
function closeDraft(){state.draft=null;state.questions=[];$("mxAiDraftPanel").hidden=true;}
window.matrixAiImportAllPublishedMaterials=importAllPublishedMaterials;window.matrixAiImportPublishedMaterial=importPublishedMaterial;window.matrixAiRefreshPublished=refresh;window.matrixAiReadSavedSource=readSavedSource;window.matrixAiDeleteExamDraft=deleteExamDraft;window.matrixAiDeleteMaterialPostDraft=deleteMaterialPostDraft;window.matrixAiResumeSource=resumeSource;window.matrixAiGenerateAllChapters=generateAllChapters;window.matrixAiToggleDraftSelection=toggleDraftSelection;window.matrixAiTogglePostSelection=togglePostSelection;window.matrixAiDeleteSelectedDrafts=deleteSelectedDrafts;window.matrixAiDeleteAllDrafts=deleteAllDrafts;window.matrixAiDeleteSelectedPosts=deleteSelectedPosts;window.matrixAiApproveValidQuestions=approveValidQuestions;window.matrixAiTestConnection=testAIConnection;window.matrixAiOwnerSend=ownerSend;window.matrixAiOwnerReset=ownerReset;window.matrixAiComposePost=composePost;window.matrixAiLoadPost=loadPost;window.matrixAiPublishPost=publishPost;window.matrixAiRejectPost=rejectPost;window.matrixAiClosePost=closePost;window.matrixAiStartText=function(){start("text");};window.matrixAiStartFile=function(){start("file");};window.matrixAiStartUrl=function(){start("url");};window.matrixAiRefresh=refresh;window.matrixAiOpenDraft=openDraft;window.matrixAiGenerate=generate;window.matrixAiReview=review;window.matrixAiEdit=edit;window.matrixAiDelete=remove;window.matrixAiPublish=publish;window.matrixAiCloseDraft=closeDraft;
var boot=function(){install();if(document.body&&!window.__matrixAiStudioObserver){window.__matrixAiStudioObserver=new MutationObserver(function(){if($("adminOverlay")&&document.querySelector("#adminOverlay .admin-tabs")&&!$("matrixAiStudioTab"))install();});window.__matrixAiStudioObserver.observe(document.body,{childList:true,subtree:true});}};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();