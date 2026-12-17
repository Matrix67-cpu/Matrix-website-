import { createClient } from "npm:@supabase/supabase-js@2";
const corsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store, max-age=0","Vary":"Authorization"};
function json(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers:corsHeaders});}
function readKey(names:string[],mapName:string):string{for(const n of names){const v=Deno.env.get(n);if(v)return v;}const m=Deno.env.get(mapName);if(m){try{const p=JSON.parse(m);if(typeof p.default==="string")return p.default;}catch{/* optional */}}throw new Error("Missing Supabase server configuration.");}
function sanitizeQuestion(q:Record<string,unknown>){return {question:typeof q.question==="string"?q.question:"",options:Array.isArray(q.options)?q.options:[],...(typeof q.type==="string"?{type:q.type}:{}),...(typeof q.questionType==="string"?{questionType:q.questionType}:{}),...(typeof q.chapter==="string"?{chapter:q.chapter}:{})};}
async function readBoundedJson(req: Request, maxBytes: number): Promise<{ ok: true; body: Record<string, any> } | { ok: false; error: string; status: number }> {
  const declaredLength = Number(req.headers.get("content-length") || 0);
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return { ok: false, error: "Request body is too large.", status: 413 };
  }
  if (!req.body) return { ok: true, body: {} };
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false, error: "Request body is too large.", status: 413 };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, error: "Invalid JSON object.", status: 400 };
    }
    return { ok: true, body: parsed as Record<string, any> };
  } catch {
    return { ok: false, error: "Invalid JSON body.", status: 400 };
  }
}

// Best-effort per-isolate abuse guard for this public (verify_jwt=false) endpoint.
// The database write itself is already idempotent/deduplicated; this only caps spam volume.
const requestWindow=new Map<string,number[]>();
const aiRequestWindow=new Map<string,number[]>();
function rateLimited(req:Request,limit:number,window=requestWindow):boolean{
 const ip=req.headers.get("CF-Connecting-IP")||req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||req.headers.get("x-real-ip")||"unknown";
 const now=Date.now(),recent=(window.get(ip)||[]).filter((t)=>now-t<60_000);
 if(recent.length>=limit)return true;
 recent.push(now);window.set(ip,recent);
 if(window.size>5000){for(const [k,times] of window){if(!times.some((t)=>now-t<60_000))window.delete(k);}}
 return false;
}

Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders});if(req.method!=="POST")return json({error:"Method not allowed"},405);
 if(rateLimited(req,180))return json({error:"محاولات كثيرة. انتظر دقيقة ثم حاول مرة أخرى."},429);
 try{
  const url=Deno.env.get("SUPABASE_URL");if(!url)return json({error:"Server configuration error"},500);
  const pub=readKey(["SUPABASE_ANON_KEY","SUPABASE_PUBLISHABLE_KEY"],"SUPABASE_PUBLISHABLE_KEYS"),secret=readKey(["SUPABASE_SERVICE_ROLE_KEY","SUPABASE_SECRET_KEY"],"SUPABASE_SECRET_KEYS");
  const service=createClient(url,secret,{auth:{autoRefreshToken:false,persistSession:false}});let user:{id:string}|null=null;let verifiedRole:string|null=null;
  const token=(req.headers.get("Authorization")||"").match(/^Bearer\s+(.+)$/i)?.[1]||"";
  if(token&&token!==pub&&token.split(".").length===3){const auth=createClient(url,pub,{global:{headers:{Authorization:`Bearer ${token}`}},auth:{autoRefreshToken:false,persistSession:false}});
   const {data,error}=await auth.auth.getUser(token);if(error||!data?.user)return json({error:"جلسة الدخول غير صالحة. سجّل الدخول مجددًا."},401);
   const {data:presence,error:presenceError}=await auth.rpc("matrix_member_presence");
   if(presenceError||!presence||presence.profile_missing||presence.banned||presence.force_logout||!["student","admin"].includes(presence.role))return json({error:"هذا الحساب غير نشط حاليًا ولا يمكنه استخدام الامتحانات."},403);user={id:data.user.id};verifiedRole=presence.role;
  }
  const parsedBody=await readBoundedJson(req,524288);if(!parsedBody.ok)return json({error:parsedBody.error},parsedBody.status);const body=parsedBody.body,action=body?.action;
  if(["hint","answer-feedback","explain-mistakes"].includes(action)&&rateLimited(req,20,aiRequestWindow))return json({error:"طلبات مساعدة ذكية كثيرة. انتظر دقيقة ثم حاول مرة أخرى."},429);
  if(action==="admin-stats"){
   if(!user||verifiedRole!=="admin")return json({error:"هذه الإحصائيات متاحة لإدارة MATRIX فقط."},403);
   const {data:rows,error}=await service.from("exam_attempts").select("id,exam_id,user_id,correct_count,total_questions,percentage,duration_seconds,submitted_at,exams(title,subject)").order("submitted_at",{ascending:false}).order("id",{ascending:true}).limit(5001);
   if(error)throw error;
   const attemptsRaw=rows||[],attempts=attemptsRaw.slice(0,5000),attemptsLimited=attemptsRaw.length>5000,uniqueStudents=new Set(attempts.map((r:Record<string,unknown>)=>r.user_id)).size;
   const {data:materialRows,error:materialError}=await service.from("matrix_material_metrics").select("material_id,view_count,download_count,updated_at,materials(title,subject,category)").order("view_count",{ascending:false}).order("material_id",{ascending:true}).limit(1001);
   if(materialError)throw materialError;
   const materialRowsRaw=materialRows||[],materialLimited=materialRowsRaw.length>1000;
   const materialMetrics=materialRowsRaw.slice(0,1000).map((r:Record<string,unknown>)=>{const material=Array.isArray(r.materials)?r.materials[0]:(r.materials||{});return {material_id:r.material_id,title:String(material.title||"ملف"),subject:String(material.subject||""),category:String(material.category||""),views:Number(r.view_count||0),downloads:Number(r.download_count||0),updated_at:r.updated_at};});
   const {data:visitorRows,error:visitorError}=await service.from("matrix_site_visitors").select("visitor_id,first_seen_at,last_seen_at,visit_count").order("last_seen_at",{ascending:false}).order("visitor_id",{ascending:true}).limit(5001);
   if(visitorError)throw visitorError;
   const visitorsRaw=visitorRows||[],visitors=visitorsRaw.slice(0,5000),visitorsLimited=visitorsRaw.length>5000,weekAgo=Date.now()-7*24*60*60*1000,activeVisitors=visitors.filter((r:Record<string,unknown>)=>new Date(String(r.last_seen_at)).getTime()>=weekAgo).length,newVisitors=visitors.filter((r:Record<string,unknown>)=>new Date(String(r.first_seen_at)).getTime()>=weekAgo).length,totalVisits=visitors.reduce((n:number,r:Record<string,unknown>)=>n+Number(r.visit_count||0),0);
   const totalCorrect=attempts.reduce((n:number,r:Record<string,unknown>)=>n+Number(r.correct_count||0),0);
   const totalQuestions=attempts.reduce((n:number,r:Record<string,unknown>)=>n+Number(r.total_questions||0),0);
   const average=attempts.length?Math.round(attempts.reduce((n:number,r:Record<string,unknown>)=>n+Number(r.percentage||0),0)/attempts.length*100)/100:0;
   const byExam=new Map<string,{exam_id:string,title:string,subject:string,attempts:number,students:Set<string>,average:number,total:number}>();
   for(const r of attempts){const exam=Array.isArray(r.exams)?r.exams[0]:(r.exams||{}),key=String(r.exam_id);let item=byExam.get(key);if(!item){item={exam_id:key,title:String(exam.title||"امتحان"),subject:String(exam.subject||""),attempts:0,students:new Set(),average:0,total:0};byExam.set(key,item);}item.attempts++;item.students.add(String(r.user_id));item.total+=Number(r.percentage||0);}
   const exams=[...byExam.values()].map(x=>({exam_id:x.exam_id,title:x.title,subject:x.subject,attempts:x.attempts,students:x.students.size,average:Math.round(x.total/x.attempts*100)/100})).sort((a,b)=>b.attempts-a.attempts).slice(0,30);
   const recent=attempts.slice(0,40).map((r:Record<string,unknown>)=>{const exam=Array.isArray(r.exams)?r.exams[0]:(r.exams||{});return {id:r.id,exam_id:r.exam_id,title:String(exam.title||"امتحان"),subject:String(exam.subject||""),user_id:r.user_id,correct_count:r.correct_count,total_questions:r.total_questions,percentage:r.percentage,duration_seconds:r.duration_seconds,submitted_at:r.submitted_at};});
   return json({summary:{attempts:attempts.length,students:uniqueStudents,average_percentage:average,correct_answers:totalCorrect,total_questions:totalQuestions,visitors:visitors.length,total_visits:totalVisits,active_visitors_7d:activeVisitors,new_visitors_7d:newVisitors},exams,recent,materials:materialMetrics,limited:attemptsLimited||visitorsLimited||materialLimited});
  }
  if(action==="leaderboard"){
   if(!user||!["student","admin"].includes(verifiedRole||""))return json({error:"سجّل الدخول بحساب MATRIX لعرض قائمة المتصدرين."},401);
   const pageSize=1000;
   const bestByStudent=new Map<string,Map<string,number>>();
   for(let offset=0;;offset+=pageSize){
    const {data:page,error}=await service.from("exam_attempts")
     .select("user_id,exam_id,percentage,exams(show_results_immediately)")
     .eq("attempt_type","full").order("submitted_at",{ascending:false}).order("id",{ascending:true}).range(offset,offset+pageSize-1);
    if(error)throw error;
    const batch=page||[];
    for(const row of batch){
     const exam=Array.isArray(row.exams)?row.exams[0]:(row.exams||{});
     if(exam.show_results_immediately===false)continue;
     const studentId=String(row.user_id||""),examId=String(row.exam_id||""),score=Number(row.percentage);
     if(!studentId||!examId||!Number.isFinite(score))continue;
     if(!bestByStudent.has(studentId))bestByStudent.set(studentId,new Map());
     const scores=bestByStudent.get(studentId)!;
     scores.set(examId,Math.max(scores.get(examId)??-1,Math.max(0,Math.min(100,score))));
    }
    if(batch.length<pageSize)break;
   }
   const leaders=[...bestByStudent.entries()].map(([studentId,scores])=>{
    const values=[...scores.values()],average=values.length?values.reduce((sum,value)=>sum+value,0)/values.length:0;
    let hash=2166136261;for(let i=0;i<studentId.length;i++)hash=Math.imul(hash^studentId.charCodeAt(i),16777619);
    return {studentId,alias:"طالب "+String((hash>>>0)%9000+1000),average_percentage:Math.round(average*100)/100,exam_count:values.length,tieKey:hash>>>0};
   }).sort((a,b)=>b.average_percentage-a.average_percentage||b.exam_count-a.exam_count||a.tieKey-b.tieKey);
   return json({leaders:leaders.slice(0,10).map((row,index)=>({rank:index+1,alias:row.alias,average_percentage:row.average_percentage,exam_count:row.exam_count,is_current_user:row.studentId===user!.id})),total_students:leaders.length,limited:false});
  }
  if(action==="history"){
   if(!user||!["student","admin"].includes(verifiedRole||""))return json({error:"سجّل الدخول بحساب MATRIX لعرض سجل محاولاتك."},401);
   const offset=Number(body?.offset??0);
   if(!Number.isSafeInteger(offset)||offset<0||offset>50000)return json({error:"موضع سجل المحاولات غير صالح."},400);
   const {data,error}=await service.from("exam_attempts")
    .select("id,exam_id,attempt_type,correct_count,total_questions,percentage,duration_seconds,submitted_at,ai_feedback,exams(title,subject,show_results_immediately)")
    .eq("user_id",user.id).order("submitted_at",{ascending:false}).order("id",{ascending:true}).range(offset,offset+100);
   if(error)throw error;
   const historyRows=data||[],limited=historyRows.length>100,history_limit_reached=limited&&offset>=50000;
   const attempts=historyRows.slice(0,100).map((row:Record<string,any>)=>{
    const exam=Array.isArray(row.exams)?row.exams[0]:(row.exams||{});
    const released=exam.show_results_immediately!==false;
    return {
     id:row.id,exam_id:row.exam_id,attempt_type:row.attempt_type,
     submitted_at:row.submitted_at,duration_seconds:row.duration_seconds,
     exams:{title:exam.title,subject:exam.subject},
     ...(released?{correct_count:row.correct_count,total_questions:row.total_questions,percentage:row.percentage,ai_feedback:row.ai_feedback&&typeof row.ai_feedback.summary==="string"?{summary:row.ai_feedback.summary}:null}:{
      results_released:false
     })
    };
   });
   return json({attempts,limited,has_more:limited&&!history_limit_reached,history_limit_reached,next_offset:limited&&!history_limit_reached?offset+attempts.length:null});
  }

  const id=typeof body?.exam_id==="string"?body.exam_id:"";
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))return json({error:"معرّف الامتحان غير صالح."},400);
  const {data:exam,error:examError}=await service.from("exams")
   .select("id,title,subject,questions,exam_type,question_count,published,duration_minutes,max_attempts,exam_mode,show_answers,show_explanations,show_results_immediately,allow_wrong_retry")
   .eq("id",id).maybeSingle();
  if(examError)throw examError;
  if(!exam||exam.published!==true||exam.exam_type!=="json"||!Array.isArray(exam.questions)||!exam.questions.length||exam.questions.length>2000)
   return json({error:"الامتحان غير متاح أو لا يحتوي على أسئلة منشورة."},404);
  const fullQuestionCount=exam.questions.length;
  const isStudent=Boolean(user&&["student","admin"].includes(verifiedRole||""));
  if(!isStudent)return json({error:"سجّل الدخول بحساب الطالب لبدء الامتحان وحفظ نتيجتك."},401);
  const availableChapters=[...new Set((exam.questions as Array<Record<string,unknown>>).map((q)=>String(q.chapter||"").trim()).filter(Boolean))];
  if(action==="chapters"){
   const chapters=availableChapters.map((title)=>({key:title,title,count:(exam.questions as Array<Record<string,unknown>>).filter((q)=>String(q.chapter||"").trim()===title).length}));
   return json({chapters,total:fullQuestionCount});
  }
  const chapterKey=typeof body?.chapter==="string"?body.chapter.trim():"";
  if(chapterKey&&!availableChapters.includes(chapterKey))return json({error:"الفصل المطلوب غير موجود في هذا الامتحان."},404);

  const countFullAttempts=async()=>{
   const {count,error}=await service.from("exam_attempts").select("id",{count:"exact",head:true})
    .eq("exam_id",id).eq("user_id",user!.id).eq("attempt_type","full");
   if(error)throw error;
   return count||0;
  };
  const createSession=async(attemptType:"full"|"wrong_retry",questionIndices:number[],sourceAttemptId:string|null=null,chapterKey:string="")=>{
   const now=new Date(),nowIso=now.toISOString();
   const {data:old,error:oldError}=await service.from("exam_attempt_sessions").select("*")
    .eq("exam_id",id).eq("user_id",user!.id).eq("attempt_type",attemptType).eq("chapter_key",chapterKey).eq("status","active")
    .order("created_at",{ascending:false}).limit(1).maybeSingle();
   if(oldError)throw oldError;
   if(old){
    if(!old.expires_at||new Date(old.expires_at).getTime()>now.getTime()){
     return old;
    }
    const {error:expireError}=await service.from("exam_attempt_sessions").update({status:"expired"})
     .eq("id",old.id).eq("status","active");
    if(expireError)throw expireError;
   }
   const duration=Number(exam.duration_minutes);
   const expiresAt=Number.isInteger(duration)&&duration>0
    ?new Date(now.getTime()+duration*60000+5000).toISOString():null;
   const {data:created,error:createError}=await service.from("exam_attempt_sessions").insert({
    exam_id:id,user_id:user!.id,attempt_type:attemptType,chapter_key:chapterKey,source_attempt_id:sourceAttemptId,
    question_indices:questionIndices,started_at:nowIso,expires_at:expiresAt,status:"active"
   }).select("*").single();
   if(createError){
    if(createError.code==="23505"){
     const {data:concurrent,error:concurrentError}=await service.from("exam_attempt_sessions").select("*")
      .eq("exam_id",id).eq("user_id",user!.id).eq("attempt_type",attemptType).eq("chapter_key",chapterKey).eq("status","active")
      .order("created_at",{ascending:false}).limit(1).maybeSingle();
     if(concurrentError)throw concurrentError;
     if(concurrent)return concurrent;
    }
    throw createError;
   }
   return created;
  };
  const makeSessionResponse=(session:Record<string,any>,questionIndices:number[])=>{
   const questions=questionIndices.map((originalIndex:number)=>({
    ...sanitizeQuestion(exam.questions[originalIndex] as Record<string,unknown>),
    sourceIndex:originalIndex
   }));
   return json({
    exam:{id:exam.id,title:exam.title,subject:exam.subject,question_count:questions.length,
     duration_minutes:exam.duration_minutes,max_attempts:exam.max_attempts,
     exam_mode:exam.exam_mode,show_answers:exam.show_answers!==false,
     show_explanations:exam.show_explanations!==false,
     show_results_immediately:exam.show_results_immediately!==false,
     allow_wrong_retry:exam.allow_wrong_retry!==false},
    attempt_id:session.id,attempt_type:session.attempt_type,chapter_key:String(session.chapter_key||""),chapter_label:String(session.chapter_key||""),
    started_at:session.started_at,expires_at:session.expires_at,
    questions
   });
  };

  if(action==="answer-feedback"||action==="answer-timeout"||action==="hint"){
   if(!user||!["student","admin"].includes(verifiedRole||""))return json({error:"سجّل الدخول لاستخدام التفاعل الفوري."},401);
   if((action==="answer-feedback"||action==="answer-timeout")&&(exam.show_results_immediately===false||exam.show_answers===false))
    return json({error:"الملاحظات والإجابات الفورية غير متاحة قبل إعلان النتائج أو عند إخفاء الإجابات."},403);
   const attemptId=typeof body?.attempt_id==="string"?body.attempt_id:"";
   const questionPosition=Number(body?.question_index);
   if(!/^[0-9a-f-]{36}$/i.test(attemptId)||!Number.isInteger(questionPosition)||questionPosition<0)return json({error:"بيانات السؤال غير صالحة."},400);
   const {data:session,error:sessionError}=await service.from("exam_attempt_sessions").select("id,question_indices,status")
    .eq("id",attemptId).eq("exam_id",id).eq("user_id",user.id).eq("status","active").maybeSingle();
   if(sessionError)throw sessionError;
   if(!session)return json({error:"جلسة الامتحان انتهت. أعد فتح الامتحان."},403);
   const indices=Array.isArray(session.question_indices)?session.question_indices.map(Number):[];
   if(questionPosition>=indices.length)return json({error:"السؤال غير موجود في هذه المحاولة."},404);
   const originalIndex=indices[questionPosition];
   const q=exam.questions[originalIndex] as Record<string,any>;
   if(!q||!Array.isArray(q.options))return json({error:"تعذر قراءة السؤال."},404);
   if(action==="answer-timeout"){
    const correct=Number(q.answerIndex);
    if(!Number.isInteger(correct)||correct<0||correct>=q.options.length)return json({error:"تعذر قراءة مفتاح الإجابة لهذا السؤال."},422);
    return json({is_correct:false,timed_out:true,correct_answer:String(q.options[correct]||""),...(exam.show_explanations!==false?{explanation:String(q.explanation||q.rationale||"")}:{ }),question:String(q.question||"")});
   }
   if(action==="answer-feedback"){
    const selected=Number(body?.answer_index),correct=Number(q.answerIndex);
    if(!Number.isInteger(selected)||selected<0||selected>=q.options.length||!Number.isInteger(correct)||correct<0||correct>=q.options.length)return json({error:"تعذر التحقق من الإجابة لهذا السؤال."},422);
    return json({is_correct:selected===correct,correct_answer:selected===correct?null:String(q.options[correct]||""),...(exam.show_explanations!==false?{explanation:String(q.explanation||q.rationale||"")}:{ }),example:String(q.example||q.funnyExample||""),topic:String(q.topic||q.learningObjective||q.chapter||""),question:String(q.question||"")});
   }
   const sourceContext={subject:String(exam.subject||""),chapter:String(q.chapter||""),topic:String(q.topic||q.learningObjective||""),question:String(q.question||"")};
   let hint="";
   const apiKey=Deno.env.get("GEMINI_API_KEY");
   if(apiKey){
    try{
     const model=Deno.env.get("MATRIX_CHAT_MODEL")||Deno.env.get("MATRIX_GEMINI_MODEL")||"gemini-3.8-flash";
     const response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent",{
      method:"POST",headers:{"x-goog-api-key":apiKey,"Content-Type":"application/json"},signal:AbortSignal.timeout(18000),
      body:JSON.stringify({systemInstruction:{parts:[{text:"أنت مساعد تعليمي داخل امتحان MATRIX. أعط تلميحًا قصيرًا يساعد الطالب على تذكر المفهوم فقط. ممنوع ذكر الإجابة الصحيحة أو رقمها أو نصها، وممنوع استبعاد أي اختيار أو حل السؤال. لا تستخدم مفتاح الإجابة إطلاقًا. إذا لم تكفِ المعلومات فاطلب من الطالب تذكر القاعدة أو المفهوم المرتبط."}]},contents:[{role:"user",parts:[{text:JSON.stringify(sourceContext)}]}],generationConfig:{temperature:0.35,maxOutputTokens:180}})});
     const payload=await response.json().catch(()=>({}));
     if(response.ok)hint=(payload.candidates?.[0]?.content?.parts||[]).map((part:any)=>part.text||"").join("").trim();
    }catch(error){console.warn("MATRIX exam hint:",error instanceof Error?error.message:"provider_error");}
   }
   if(!hint)hint=sourceContext.topic?"فكّر في الفكرة الأساسية المرتبطة بـ «"+sourceContext.topic+"»، وحاول تمييز المفهوم الذي يفسّر السؤال دون استعجال.":"اقرأ السؤال مرة أخرى وحدد المفهوم أو القاعدة الدراسية التي يقيسها، ثم قارن الاختيارات على أساسها.";
   return json({hint});
  }

  if(action==="abandon"){
   if(!user||!["student","admin"].includes(verifiedRole||""))return json({error:"سجّل الدخول بحساب MATRIX لإدارة محاولة الامتحان."},403);
   const attemptId=typeof body?.attempt_id==="string"?body.attempt_id:"";
   if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(attemptId))return json({error:"معرّف محاولة الامتحان غير صالح."},400);
   const {data:cancelled,error:cancelError}=await service.from("exam_attempt_sessions").update({status:"cancelled"})
    .eq("id",attemptId).eq("exam_id",id).eq("user_id",user.id).eq("status","active").select("id").maybeSingle();
   if(cancelError)throw cancelError;
   return json({abandoned:Boolean(cancelled)});
  }

  if(action==="get"){
   const count=await countFullAttempts(),max=Number(exam.max_attempts);
   const {data:active,error:activeError}=await service.from("exam_attempt_sessions").select("*")
    .eq("exam_id",id).eq("user_id",user!.id).eq("attempt_type","full").eq("chapter_key",chapterKey).eq("status","active")
    .order("created_at",{ascending:false}).limit(1).maybeSingle();
   if(activeError)throw activeError;
   const activeIsUsable=Boolean(active&&(!active.expires_at||new Date(active.expires_at).getTime()>Date.now()));
   if(active&&!activeIsUsable){
    const {error:expireError}=await service.from("exam_attempt_sessions").update({status:"expired"}).eq("id",active.id).eq("status","active");
    if(expireError)throw expireError;
   }
   if(activeIsUsable){
    const savedIndices=Array.isArray(active.question_indices)?active.question_indices.map(Number):[];
    const indicesAreValid=savedIndices.length>0&&savedIndices.every((index:number)=>Number.isInteger(index)&&index>=0&&index<fullQuestionCount);
    if(indicesAreValid)return makeSessionResponse(active,savedIndices);
    const {error:cancelError}=await service.from("exam_attempt_sessions").update({status:"cancelled"}).eq("id",active.id).eq("status","active");
    if(cancelError)throw cancelError;
   }
   if(Number.isInteger(max)&&max>0&&count>=max)
    return json({error:"وصلت إلى الحد الأقصى لمحاولات هذا الامتحان.",attempts_used:count,max_attempts:max},403);
   const indices=Array.from({length:fullQuestionCount},(_,index)=>index).filter((index)=>!chapterKey||String((exam.questions[index] as Record<string,unknown>).chapter||"").trim()===chapterKey);
   if(!indices.length)return json({error:"لا توجد أسئلة متاحة في هذا الفصل."},404);
   const session=await createSession("full",indices,null,chapterKey);
   return makeSessionResponse(session,indices);
  }

  if(action==="retry-wrong"){
   if(exam.show_results_immediately===false)return json({error:"لا يمكن إعادة الأسئلة قبل إعلان النتيجة."},403);
   if(exam.allow_wrong_retry===false)return json({error:"إعادة الأسئلة الخاطئة غير مفعّلة لهذا الامتحان."},403);
   const sourceAttemptId=typeof body?.attempt_id==="string"?body.attempt_id:"";
   if(!/^[0-9a-f-]{36}$/i.test(sourceAttemptId))return json({error:"معرّف المحاولة السابقة غير صالح."},400);
   const {data:previous,error:previousError}=await service.from("exam_attempts")
    .select("id,user_id,exam_id,attempt_type,answers,question_indices")
    .eq("id",sourceAttemptId).eq("user_id",user!.id).eq("exam_id",id).maybeSingle();
   if(previousError)throw previousError;
   if(!previous||previous.attempt_type!=="full")return json({error:"لم نعثر على محاولة أساسية صالحة لإعادة الأخطاء."},404);
   const originalIndices=Array.isArray(previous.question_indices)&&previous.question_indices.length
    ?previous.question_indices.map(Number):Array.from({length:fullQuestionCount},(_,index)=>index);
   if(originalIndices.some((originalIndex:number)=>!Number.isInteger(originalIndex)||originalIndex<0||originalIndex>=fullQuestionCount)||
    new Set(originalIndices).size!==originalIndices.length)
    return json({error:"بيانات الأسئلة المحفوظة في المحاولة السابقة غير صالحة، ولا يمكن بدء إعادة الأخطاء."},409);
   const previousAnswers=Array.isArray(previous.answers)?previous.answers:[];
   const wrongIndices=originalIndices.filter((originalIndex:number,position:number)=>{
    const q=exam.questions[originalIndex] as Record<string,unknown>;
    return previousAnswers[position]!==q.answerIndex;
   });
   if(!wrongIndices.length)return json({error:"ممتاز! لا توجد إجابات خاطئة لإعادتها."},409);
   const retryChapterKey=typeof body?.chapter_key==="string"?body.chapter_key.trim():"";
   const session=await createSession("wrong_retry",wrongIndices,previous.id,retryChapterKey);
   return makeSessionResponse(session,wrongIndices);
  }

  if(action==="explain-mistakes"){
   const attemptId=typeof body?.attempt_id==="string"?body.attempt_id:"";
   if(!/^[0-9a-f-]{36}$/i.test(attemptId))return json({error:"معرّف المحاولة غير صالح."},400);
   if(exam.show_results_immediately===false)return json({error:"لم يُتح موعد عرض النتائج لهذه المحاولة بعد."},403);
   if(exam.show_answers===false)return json({error:"الإجابات غير متاحة للمراجعة في هذا الامتحان."},403);
   if(exam.show_explanations===false)return json({error:"شرح الإجابات غير مفعّل لهذا الامتحان."},403);
   const {data:attempt,error:attemptError}=await service.from("exam_attempts").select("*")
    .eq("id",attemptId).eq("user_id",user!.id).eq("exam_id",id).maybeSingle();
   if(attemptError)throw attemptError;
   if(!attempt)return json({error:"المحاولة غير موجودة في حسابك."},404);
   if(attempt.ai_feedback)return json({feedback:attempt.ai_feedback,cached:true});
   const indices=Array.isArray(attempt.question_indices)&&attempt.question_indices.length
    ?attempt.question_indices.map(Number):Array.from({length:fullQuestionCount},(_,index)=>index);
   const submitted=Array.isArray(attempt.answers)?attempt.answers:[];
   const wrong=indices.map((originalIndex:number,position:number)=>{
    const q=exam.questions[originalIndex] as Record<string,any>;
    const selected=submitted[position]===null||submitted[position]===undefined?null:Number(submitted[position]);
    const correct=Number(q.answerIndex);
    return {originalIndex,question:String(q.question||""),options:Array.isArray(q.options)?q.options:[],
     selectedAnswer:selected===null?"لم تتم الإجابة":String(q.options?.[selected]??""),
     correctAnswer:String(q.options?.[correct]??""),isCorrect:selected===correct,
     sourceExplanation:String(q.explanation||""),chapter:String(q.chapter||"غير محدد"),topic:String(q.topic||q.learningObjective||q.chapter||"المادة")};
   }).filter((item:any)=>!item.isCorrect);
   const strengths=indices.map((originalIndex:number,position:number)=>{
    const q=exam.questions[originalIndex] as Record<string,any>;
    return {topic:String(q.topic||q.learningObjective||q.chapter||"المادة"),correct:submitted[position]===q.answerIndex};
   }).filter((item:any)=>item.correct);
   let feedback:any={
    summary:wrong.length?"راجع النقاط التالية بهدوء؛ كل خطأ فرصة تثبيت للمعلومة.":"أداء ممتاز! راجع النقاط التي أجبت عنها بثقة وثبّتها بالمراجعة.",
    strengths:[...new Set(strengths.map((x:any)=>x.topic))].slice(0,8),
    focus_areas:[...new Set(wrong.map((x:any)=>x.topic))].slice(0,8),
    explanations:wrong.map((item:any)=>({question_index:item.originalIndex,question:item.question,
     simple_explanation:item.sourceExplanation||"ارجع إلى الفكرة الأساسية في الدرس ثم قارنها بالاختيارات.",
     example:"حاول صياغة مثال من حياتك اليومية يوضح الفرق بين الفكرة والإجابة الصحيحة.",
     memory_tip:"اكتب الفكرة في جملة قصيرة ثم استرجعها دون النظر إلى الملخص."})),
    study_plan:"أعد مذاكرة الموضوعات التي ظهرت في قائمة التركيز، ثم أعد حل الأسئلة الخاطئة."
   };
   const apiKey=Deno.env.get("GEMINI_API_KEY");
   if(apiKey&&wrong.length){
    try{
     const model=Deno.env.get("MATRIX_CHAT_MODEL")||Deno.env.get("MATRIX_GEMINI_MODEL")||"gemini-3.8-flash";
     const response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent",{
      method:"POST",headers:{"x-goog-api-key":apiKey,"Content-Type":"application/json"},signal:AbortSignal.timeout(40000),
      body:JSON.stringify({
       systemInstruction:{parts:[{text:"أنت معلم MATRIX الشخصي. اشرح للطالب المصري باللهجة المصرية الواضحة مع المحافظة على الدقة الأكاديمية. لا تحكم عليه ولا توبخه. اشرح كل إجابة خاطئة: الفكرة الصحيحة، لماذا الاختيار الذي اختاره غير صحيح، مثال حياتي سهل، وطريقة تذكر. لخص نقاط القوة والموضوعات التي يحتاج مراجعتها. لا تضف معلومة غير مؤكدة من السؤال أو الشرح المرفق. أخرج JSON صحيحًا فقط."}]},
       contents:[{role:"user",parts:[{text:JSON.stringify({exam:exam.title,subject:exam.subject,score:{correct:attempt.correct_count,total:attempt.total_questions,percentage:attempt.percentage},wrong_answers:wrong,strengths})}]}],
       generationConfig:{responseMimeType:"application/json",temperature:0.45,maxOutputTokens:5000}
      })
     });
     const payload=await response.json().catch(()=>({}));
     if(response.ok){
      const raw=(payload.candidates?.[0]?.content?.parts||[]).map((part:any)=>part.text||"").join("").trim();
      const parsed=JSON.parse(raw);
      if(parsed&&Array.isArray(parsed.explanations))feedback={...feedback,...parsed};
     }else console.warn("MATRIX exam feedback provider:",response.status,payload.error?.status||"provider_error");
    }catch(error){console.warn("MATRIX exam feedback fallback:",error instanceof Error?error.message:"provider_error");}
   }
   const {error:saveFeedbackError}=await service.from("exam_attempts").update({ai_feedback:feedback}).eq("id",attemptId).eq("user_id",user!.id);
   if(saveFeedbackError)throw saveFeedbackError;
   return json({feedback,cached:false,ai_available:Boolean(apiKey)});
  }

  if(action!=="submit")return json({error:"طلب غير معروف."},400);
  const attemptId=typeof body?.attempt_id==="string"?body.attempt_id:"";
  if(!/^[0-9a-f-]{36}$/i.test(attemptId))return json({error:"جلسة الامتحان غير صالحة. ابدأ الامتحان من جديد."},400);
  const {data:session,error:sessionError}=await service.from("exam_attempt_sessions").select("*")
   .eq("id",attemptId).eq("exam_id",id).eq("user_id",user!.id).eq("status","active").maybeSingle();
  if(sessionError)throw sessionError;
  if(!session)return json({error:"انتهت جلسة الامتحان أو تم تسليمها بالفعل. افتح محاولة جديدة."},409);
  const now=Date.now();
  let autoSubmitted=false;
  if(session.expires_at&&new Date(session.expires_at).getTime()<now){
   const deadline=new Date(session.expires_at).getTime();
   if(now>deadline+60000){
    await service.from("exam_attempt_sessions").update({status:"expired"}).eq("id",attemptId).eq("status","active");
    return json({error:"انتهى الوقت المحدد للامتحان. تم إغلاق الجلسة بعد مهلة التسليم التلقائي."},410);
   }
   autoSubmitted=true;
  }
  const questionIndices=Array.isArray(session.question_indices)?session.question_indices.map(Number):[];
  const answers=body?.answers;
  if(!questionIndices.length||!Array.isArray(answers)||answers.length!==questionIndices.length)
   return json({error:"الإجابات المرسلة لا تطابق عدد أسئلة هذه المحاولة."},400);
  for(let i=0;i<questionIndices.length;i++){
   const originalIndex=questionIndices[i],q=exam.questions[originalIndex] as Record<string,unknown>,answer=answers[i];
   const options=q?.options;
   if(!q||!Array.isArray(options)||!Number.isInteger(q.answerIndex)||
    (answer!==null&&(!Number.isInteger(answer)||answer<0||answer>=options.length)))
    return json({error:"تعذر التحقق من إجابات الامتحان."},400);
  }
  if(session.attempt_type==="full"){
   const max=Number(exam.max_attempts),count=await countFullAttempts();
   if(Number.isInteger(max)&&max>0&&count>=max)return json({error:"وصلت إلى الحد الأقصى لمحاولات هذا الامتحان."},403);
  }
  const claimedAt=new Date().toISOString();
  const {data:claimed,error:claimError}=await service.from("exam_attempt_sessions").update({status:"submitted",submitted_at:claimedAt})
   .eq("id",attemptId).eq("status","active").select("id").maybeSingle();
  if(claimError)throw claimError;
  if(!claimed)return json({error:"تم تسليم هذه المحاولة بالفعل."},409);
  const questions=questionIndices.map((originalIndex:number)=>exam.questions[originalIndex] as Record<string,any>);
  const correctCount=questions.reduce((n:number,q:Record<string,any>,i:number)=>n+(answers[i]===q.answerIndex?1:0),0);
  const totalQuestions=questions.length,answeredCount=answers.filter((a:unknown)=>a!==null).length;
  const percentage=Math.round(correctCount/totalQuestions*10000)/100;
  const durationSeconds=Math.max(0,Math.min(86400,Math.round((now-new Date(session.started_at).getTime())/1000)));
  const {data:savedAttempt,error:saveError}=await service.from("exam_attempts").insert({
   exam_id:exam.id,user_id:user!.id,correct_count:correctCount,total_questions:totalQuestions,
   percentage,answers,duration_seconds:durationSeconds,attempt_type:session.attempt_type,
   question_indices:questionIndices
  }).select("id").single();
  if(saveError){
   await service.from("exam_attempt_sessions").update({status:"active",submitted_at:null}).eq("id",attemptId).eq("status","submitted");
   throw saveError;
  }
  const released=exam.show_results_immediately!==false;
  const revealAnswers=exam.show_answers!==false;
  const revealExplanations=exam.show_explanations!==false;
  const review=released?questions.map((q:Record<string,any>,i:number)=>{
   const selected=answers[i] as number|null,correct=q.answerIndex as number;
   return {
    question:String(q.question||""),selectedAnswer:selected===null?null:String(q.options?.[selected]??""),
    ...(revealAnswers?{correctAnswer:String(q.options?.[correct]??"")}:{ }),
    ...(revealAnswers?{isCorrect:selected===correct}:{ }),
    ...(revealExplanations?{explanation:typeof q.explanation==="string"?q.explanation:""}:{ }),
    questionIndex:questionIndices[i]
   };
  }):[];
  return json({
   attempt_id:savedAttempt.id,attempt_type:session.attempt_type,
   correctCount:released?correctCount:null,totalQuestions:released?totalQuestions:null,
   percentage:released?percentage:null,answeredCount,review,saved:true,
   results_released:released,show_answers:revealAnswers,show_explanations:revealExplanations,
   allow_wrong_retry:exam.allow_wrong_retry!==false&&session.attempt_type==="full",
   wrong_count:released?questions.reduce((n:number,q:Record<string,any>,i:number)=>n+(answers[i]===q.answerIndex?0:1),0):null,
   duration_seconds:durationSeconds,
   auto_submitted:autoSubmitted
  });
 }catch(error){console.error("MATRIX exam API error:",error);return json({error:"حدث خطأ أثناء معالجة الامتحان."},500);}
});
