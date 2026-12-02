import { createClient } from "npm:@supabase/supabase-js@2";
const corsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store, max-age=0","Vary":"Authorization"};
function json(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers:corsHeaders});}
function readKey(names:string[],mapName:string):string{for(const n of names){const v=Deno.env.get(n);if(v)return v;}const m=Deno.env.get(mapName);if(m){try{const p=JSON.parse(m);if(typeof p.default==="string")return p.default;}catch{/* optional */}}throw new Error("Missing Supabase server configuration.");}
function sanitizeQuestion(q:Record<string,unknown>){return {question:typeof q.question==="string"?q.question:"",options:Array.isArray(q.options)?q.options:[],...(typeof q.type==="string"?{type:q.type}:{}),...(typeof q.questionType==="string"?{questionType:q.questionType}:{}),...(typeof q.chapter==="string"?{chapter:q.chapter}:{}),...(typeof q.learningObjective==="string"?{learningObjective:q.learningObjective}:{}),...(typeof q.cognitiveLevel==="string"?{cognitiveLevel:q.cognitiveLevel}:{}),...(typeof q.topic==="string"?{topic:q.topic}:{})};}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders});if(req.method!=="POST")return json({error:"Method not allowed"},405);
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
  const body=await req.json(),action=body?.action;
  if(action==="admin-stats"){
   if(!user||verifiedRole!=="admin")return json({error:"هذه الإحصائيات متاحة لإدارة MATRIX فقط."},403);
   const {data:rows,error}=await service.from("exam_attempts").select("id,exam_id,user_id,correct_count,total_questions,percentage,duration_seconds,submitted_at,attempt_type,exams(title,subject)").order("submitted_at",{ascending:false}).limit(5000);
   if(error)throw error;
   const attempts=rows||[],fullAttempts=attempts.filter((r:Record<string,unknown>)=>r.attempt_type!=="wrong_questions"),uniqueStudents=new Set(attempts.map((r:Record<string,unknown>)=>r.user_id)).size;
   const {data:materialRows,error:materialError}=await service.from("matrix_material_metrics").select("material_id,view_count,download_count,updated_at,materials(title,subject,category)").order("view_count",{ascending:false}).limit(1000);
   if(materialError)throw materialError;
   const materialMetrics=(materialRows||[]).map((r:Record<string,unknown>)=>{const material=Array.isArray(r.materials)?r.materials[0]:(r.materials||{});return {material_id:r.material_id,title:String(material.title||"ملف"),subject:String(material.subject||""),category:String(material.category||""),views:Number(r.view_count||0),downloads:Number(r.download_count||0),updated_at:r.updated_at};});
   const {data:visitorRows,error:visitorError}=await service.from("matrix_site_visitors").select("visitor_id,first_seen_at,last_seen_at,visit_count").order("last_seen_at",{ascending:false}).limit(5000);
   if(visitorError)throw visitorError;
   const visitors=visitorRows||[],weekAgo=Date.now()-7*24*60*60*1000,activeVisitors=visitors.filter((r:Record<string,unknown>)=>new Date(String(r.last_seen_at)).getTime()>=weekAgo).length,newVisitors=visitors.filter((r:Record<string,unknown>)=>new Date(String(r.first_seen_at)).getTime()>=weekAgo).length,totalVisits=visitors.reduce((n:number,r:Record<string,unknown>)=>n+Number(r.visit_count||0),0);
   const totalCorrect=fullAttempts.reduce((n:number,r:Record<string,unknown>)=>n+Number(r.correct_count||0),0);
   const totalQuestions=fullAttempts.reduce((n:number,r:Record<string,unknown>)=>n+Number(r.total_questions||0),0);
   const average=fullAttempts.length?Math.round(fullAttempts.reduce((n:number,r:Record<string,unknown>)=>n+Number(r.percentage||0),0)/fullAttempts.length*100)/100:0;
   const byExam=new Map<string,{exam_id:string,title:string,subject:string,attempts:number,students:Set<string>,average:number,total:number}>();
   for(const r of fullAttempts){const exam=Array.isArray(r.exams)?r.exams[0]:(r.exams||{}),key=String(r.exam_id);let item=byExam.get(key);if(!item){item={exam_id:key,title:String(exam.title||"امتحان"),subject:String(exam.subject||""),attempts:0,students:new Set(),average:0,total:0};byExam.set(key,item);}item.attempts++;item.students.add(String(r.user_id));item.total+=Number(r.percentage||0);}
   const exams=[...byExam.values()].map(x=>({exam_id:x.exam_id,title:x.title,subject:x.subject,attempts:x.attempts,students:x.students.size,average:Math.round(x.total/x.attempts*100)/100})).sort((a,b)=>b.attempts-a.attempts).slice(0,30);
   const recent=attempts.slice(0,40).map((r:Record<string,unknown>)=>{const exam=Array.isArray(r.exams)?r.exams[0]:(r.exams||{});return {id:r.id,exam_id:r.exam_id,title:String(exam.title||"امتحان"),subject:String(exam.subject||""),user_id:r.user_id,correct_count:r.correct_count,total_questions:r.total_questions,percentage:r.percentage,duration_seconds:r.duration_seconds,attempt_type:r.attempt_type||"full",submitted_at:r.submitted_at};});
   return json({summary:{attempts:fullAttempts.length,wrong_question_retakes:attempts.length-fullAttempts.length,students:uniqueStudents,average_percentage:average,correct_answers:totalCorrect,total_questions:totalQuestions,visitors:visitors.length,total_visits:totalVisits,active_visitors_7d:activeVisitors,new_visitors_7d:newVisitors},exams,recent,materials:materialMetrics,limited:attempts.length===5000||visitors.length===5000||materialMetrics.length===1000});
  }
  if(action==="history"){if(!user)return json({error:"سجّل الدخول لعرض سجل محاولاتك."},401);
   const {data,error}=await service.from("exam_attempts").select("id,exam_id,correct_count,total_questions,percentage,duration_seconds,submitted_at,attempt_type,question_indices,exams(title,subject)").eq("user_id",user.id).order("submitted_at",{ascending:false}).limit(100);
   if(error)throw error;return json({attempts:data||[]});
  }
  const id=typeof body?.exam_id==="string"?body.exam_id:"";if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))return json({error:"معرّف الامتحان غير صالح."},400);
  const {data:exam,error:examError}=await service.from("exams").select("id,title,subject,questions,exam_type,question_count,duration_minutes,max_attempts,exam_mode,show_answers,show_explanations,show_results_immediately,allow_wrong_retry,published").eq("id",id).maybeSingle();if(examError)throw examError;
  if(!exam||exam.published===false||exam.exam_type!=="json"||!Array.isArray(exam.questions)||!exam.questions.length||exam.questions.length>500)return json({error:"الامتحان غير متاح أو لا يحتوي على أسئلة."},404);
  if(action==="get-progress"){
   if(!user)return json({progress:null});
   const {data:progress,error}=await service.from("matrix_exam_progress").select("attempt_type,question_indices,answers,current_index,started_at,updated_at").eq("user_id",user.id).eq("exam_id",exam.id).order("updated_at",{ascending:false}).limit(1).maybeSingle();
   if(error)throw error;return json({progress:progress||null});
  }
  if(action==="save-progress"){
   if(!user)return json({error:"سجّل الدخول لحفظ تقدمك."},401);
   const questions=exam.questions as Array<Record<string,unknown>>;
   const requested=Array.isArray(body?.question_indices)?body.question_indices:questions.map((_q:Record<string,unknown>,i:number)=>i);
   const indices=requested.map((x:unknown)=>Number(x));
   const answers=body?.answers;
   if(!indices.length||indices.length>questions.length||indices.some((x:number)=>!Number.isInteger(x)||x<0||x>=questions.length)||new Set(indices).size!==indices.length||!Array.isArray(answers)||answers.length!==indices.length)return json({error:"بيانات حفظ التقدم غير صالحة."},400);
   for(let i=0;i<indices.length;i++){const opts=questions[indices[i]].options,a=answers[i];if(!Array.isArray(opts)||(a!==null&&(!Number.isInteger(a)||a<0||a>=opts.length)))return json({error:"إجابة غير صالحة أثناء حفظ التقدم."},400);}
   const full=indices.length===questions.length&&indices.every((x:number,i:number)=>x===i),attemptType=full?"full":"wrong_questions";
   const {data:existingProgress,error:existingProgressError}=await service.from("matrix_exam_progress").select("started_at").eq("user_id",user.id).eq("exam_id",exam.id).eq("attempt_type",attemptType).maybeSingle();
   if(existingProgressError)throw existingProgressError;
   const timeLimit=Number(exam.duration_minutes||0)*60;
   if(timeLimit>0&&existingProgress?.started_at&&Date.now()-new Date(existingProgress.started_at).getTime()>timeLimit*1000)return json({error:"انتهى وقت الامتحان؛ تم إيقاف حفظ الإجابات الجديدة."},409);
   const currentIndex=Number.isInteger(body?.current_index)?Math.max(0,Math.min(indices.length-1,Number(body.current_index))):0;
   const {error}=await service.from("matrix_exam_progress").upsert({user_id:user.id,exam_id:exam.id,attempt_type:attemptType,question_indices:indices,answers,current_index:currentIndex,updated_at:new Date().toISOString()},{onConflict:"user_id,exam_id,attempt_type"});
   if(error)throw error;return json({saved:true,updated_at:new Date().toISOString()});
  }
  if(action==="clear-progress"){
   if(!user)return json({error:"سجّل الدخول لإدارة تقدمك."},401);
   const {error}=await service.from("matrix_exam_progress").delete().eq("user_id",user.id).eq("exam_id",exam.id);
   if(error)throw error;return json({cleared:true});
  }
  if(action==="get")return json({exam:{id:exam.id,title:exam.title,subject:exam.subject,question_count:exam.questions.length,duration_minutes:exam.duration_minutes,max_attempts:exam.max_attempts,exam_mode:exam.exam_mode||"practice",show_answers:exam.show_answers!==false,show_explanations:exam.show_explanations!==false,show_results_immediately:exam.show_results_immediately!==false,allow_wrong_retry:exam.allow_wrong_retry!==false},questions:exam.questions.map((q:Record<string,unknown>)=>sanitizeQuestion(q))});
  if(action!=="submit")return json({error:"طلب غير معروف."},400);
  const questions=exam.questions as Array<Record<string,unknown>>;
  const requestedIndices=Array.isArray(body?.question_indices)?body.question_indices:questions.map((_q: Record<string, unknown>,i: number)=>i);
  const selectedIndices=requestedIndices.map((x:unknown)=>Number(x));
  if(!selectedIndices.length||selectedIndices.length>questions.length||selectedIndices.some((x:number)=>!Number.isInteger(x)||x<0||x>=questions.length)||new Set(selectedIndices).size!==selectedIndices.length)return json({error:"قائمة الأسئلة المحددة غير صالحة."},400);
  const selectedQuestions=selectedIndices.map((index:number)=>questions[index]);
  let answers: unknown[]=Array.isArray(body?.answers)?body.answers:[];
  if(answers.length!==selectedQuestions.length)return json({error:"الإجابات المرسلة لا تطابق عدد الأسئلة المحددة."},400);
  const attemptType=selectedIndices.length===questions.length&&selectedIndices.every((value:number,index:number)=>value===index)?"full":"wrong_questions";
  if(attemptType==="wrong_questions"&&exam.allow_wrong_retry===false)return json({error:"إعادة الأسئلة الخاطئة غير مسموح بها في هذا الامتحان."},403);
  let durationSeconds=Number.isFinite(Number(body?.duration_seconds))?Math.max(0,Math.min(86400,Math.round(Number(body.duration_seconds)))):0;
  let timeExpired=false;
  if(user){
    if(attemptType==="full"&&Number.isInteger(exam.max_attempts)&&Number(exam.max_attempts)>0){
      const {count,error:attemptCountError}=await service.from("exam_attempts").select("id",{count:"exact",head:true}).eq("exam_id",exam.id).eq("user_id",user.id).eq("attempt_type","full");
      if(attemptCountError)throw attemptCountError;
      if((count||0)>=Number(exam.max_attempts))return json({error:"وصلت إلى الحد الأقصى للمحاولات المسموح بها لهذا الامتحان."},403);
    }
    const {data:progressTime,error:progressTimeError}=await service.from("matrix_exam_progress").select("started_at,answers,question_indices").eq("user_id",user.id).eq("exam_id",exam.id).eq("attempt_type",attemptType).maybeSingle();
    if(progressTimeError)throw progressTimeError;
    if(Number(exam.duration_minutes||0)>0&&!progressTime?.started_at)return json({error:"تعذر التحقق من وقت الامتحان المحفوظ."},409);
    if(progressTime?.started_at){
      const elapsed=Math.max(0,Math.round((Date.now()-new Date(progressTime.started_at).getTime())/1000));
      durationSeconds=Math.min(86400,elapsed);
      const limit=Number(exam.duration_minutes||0)*60;
      if(limit>0&&elapsed>limit){
        const savedIndices=Array.isArray(progressTime.question_indices)?progressTime.question_indices.map(Number):[];
        const savedAnswers=Array.isArray(progressTime.answers)?progressTime.answers:[];
        if(JSON.stringify(savedIndices)!==JSON.stringify(selectedIndices)||savedAnswers.length!==selectedIndices.length)return json({error:"انتهى وقت الامتحان ولم تتوفر نسخة محفوظة مكتملة للإجابات."},409);
        answers=savedAnswers;
        timeExpired=true;
      }
    }
  }
  for(let i=0;i<selectedQuestions.length;i++){
    const opts=selectedQuestions[i].options,a=answers[i];
    if(!Array.isArray(opts)||!Number.isInteger(selectedQuestions[i].answerIndex)||(a!==null&&(!Number.isInteger(a)||Number(a)<0||Number(a)>=opts.length)))return json({error:"تعذر التحقق من إجابات الامتحان."},400);
  }
  const correctCount=selectedQuestions.reduce((n:number,q:Record<string,unknown>,i:number)=>n+(answers[i]===q.answerIndex?1:0),0);
  const totalQuestions=selectedQuestions.length;
  const answeredCount=answers.filter((a:unknown)=>a!==null).length;
  const percentage=Math.round(correctCount/totalQuestions*10000)/100;
  const review=selectedQuestions.map((q: Record<string, unknown>,i: number)=>{const opts=q.options as string[],selected=answers[i] as number|null,correct=q.answerIndex as number;return {questionIndex:selectedIndices[i],question:String(q.question||""),selectedAnswer:selected===null?null:String(opts[selected]??""),correctAnswer:exam.show_answers===false?null:String(opts[correct]??""),isCorrect:selected===correct,explanation:exam.show_explanations===false||exam.show_answers===false?"":typeof q.explanation==="string"?q.explanation:"",chapter:String(q.chapter||""),topic:String(q.topic||q.learningObjective||q.chapter||"غير محدد"),learningObjective:String(q.learningObjective||""),cognitiveLevel:String(q.cognitiveLevel||"unknown")};});
  const byTopic=new Map<string,{label:string,total:number,correct:number}>();
  const byCognitive=new Map<string,{label:string,total:number,correct:number}>();
  for(let i=0;i<selectedQuestions.length;i++){
    const q=selectedQuestions[i],topic=String(q.topic||q.learningObjective||q.chapter||"غير محدد"),level=String(q.cognitiveLevel||"unknown");
    const t=byTopic.get(topic)||{label:topic,total:0,correct:0};t.total++;if(answers[i]===q.answerIndex)t.correct++;byTopic.set(topic,t);
    const labels:Record<string,string>={remembering:"التذكر",understanding:"الفهم",discrimination:"التمييز",application:"التطبيق",analysis:"التحليل",unknown:"غير محدد"};
    const c=byCognitive.get(level)||{label:labels[level]||"غير محدد",total:0,correct:0};c.total++;if(answers[i]===q.answerIndex)c.correct++;byCognitive.set(level,c);
  }
  const topicStats=[...byTopic.values()].map(x=>({label:x.label,total:x.total,correct:x.correct,accuracy:Math.round(x.correct/x.total*100)})).sort((a,b)=>a.accuracy-b.accuracy);
  const cognitiveStats=[...byCognitive.values()].map(x=>({label:x.label,total:x.total,correct:x.correct,accuracy:Math.round(x.correct/x.total*100)})).sort((a,b)=>a.accuracy-b.accuracy);
  const strengths=topicStats.filter(x=>x.accuracy>=80),weaknesses=topicStats.filter(x=>x.accuracy<60);
  const recommendations=weaknesses.slice(0,4).map(x=>"راجع موضوع «"+x.label+"» ثم أعد حل أسئلته.");
  if(!recommendations.length)recommendations.push("واصل المراجعة وحل نموذج تدريبي آخر للتأكد من ثبات مستوى الأداء.");
  let previousAttempts:Record<string,unknown>[]=[];
  if(user){
    const {data:prior,error:priorError}=await service.from("exam_attempts").select("id,answers,question_indices,attempt_type,percentage,submitted_at").eq("exam_id",exam.id).eq("user_id",user.id).order("submitted_at",{ascending:false}).limit(20);
    if(priorError)throw priorError;previousAttempts=(prior||[]) as Record<string,unknown>[];
  }
  const sameAttempt=(attempt:Record<string,unknown>)=>{
    const type=String(attempt.attempt_type||"full");
    const indices=Array.isArray(attempt.question_indices)&&attempt.question_indices.length?attempt.question_indices.map(Number):questions.map((_,i)=>i);
    return type===attemptType&&JSON.stringify(indices)===JSON.stringify(selectedIndices);
  };
  const previous=previousAttempts.find(sameAttempt);
  const comparison=previous?{previous_percentage:Number(previous.percentage||0),current_percentage:percentage,change_points:Math.round((percentage-Number(previous.percentage||0))*100)/100,previous_submitted_at:previous.submitted_at}:null;
  const mistakeCounts=new Map<number,number>();
  for(const attempt of previousAttempts){
    const priorIndices=Array.isArray(attempt.question_indices)&&attempt.question_indices.length?attempt.question_indices.map((x:unknown)=>Number(x)):questions.map((_q:Record<string,unknown>,i:number)=>i);
    const priorAnswers=Array.isArray(attempt.answers)?attempt.answers:[];
    for(let i=0;i<selectedIndices.length;i++){
      const priorPosition=priorIndices.indexOf(selectedIndices[i]);
      if(priorPosition>=0&&priorAnswers[priorPosition]!==questions[selectedIndices[i]].answerIndex)mistakeCounts.set(selectedIndices[i],(mistakeCounts.get(selectedIndices[i])||0)+1);
    }
  }
  for(let i=0;i<selectedIndices.length;i++)if(answers[i]!==selectedQuestions[i].answerIndex)mistakeCounts.set(selectedIndices[i],(mistakeCounts.get(selectedIndices[i])||0)+1);
  const recurringMistakes=[...mistakeCounts.entries()].filter(([,count])=>count>=2).map(([index,count])=>({question:String(questions[index].question||""),chapter:String(questions[index].chapter||""),attempts_wrong:count}));
  const performance={by_topic:topicStats,by_cognitive_level:cognitiveStats,strengths,weaknesses,recommendations,study_plan:weaknesses.slice(0,3).map(x=>"ابدأ بمراجعة "+x.label+"، ثم حل أسئلة تطبيقية عليه.")};
  let saved=false;
  if(user){const {error}=await service.from("exam_attempts").insert({exam_id:exam.id,user_id:user.id,correct_count:correctCount,total_questions:totalQuestions,percentage,answers,duration_seconds:durationSeconds,attempt_type:attemptType,question_indices:selectedIndices});if(error)throw error;const {error:clearError}=await service.from("matrix_exam_progress").delete().eq("user_id",user.id).eq("exam_id",exam.id).eq("attempt_type",attemptType);if(clearError)console.error("MATRIX progress cleanup failed:",clearError.message);saved=true;}
  if(exam.show_results_immediately===false)return json({submitted:true,saved,attemptType,resultAvailable:false,timeExpired});
  return json({correctCount,totalQuestions,percentage,answeredCount,review,saved,attemptType,performance,comparison,recurringMistakes,resultAvailable:true,allowWrongRetry:exam.allow_wrong_retry!==false,showAnswers:exam.show_answers!==false,showExplanations:exam.show_explanations!==false,timeExpired});

 }catch(error){console.error("MATRIX exam API error:",error);return json({error:error instanceof Error?error.message:"حدث خطأ أثناء معالجة الامتحان."},500);}
});
