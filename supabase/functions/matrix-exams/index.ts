import { createClient } from "npm:@supabase/supabase-js@2";
const corsHeaders={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store, max-age=0","Vary":"Authorization"};
function json(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers:corsHeaders});}
function readKey(names:string[],mapName:string):string{for(const n of names){const v=Deno.env.get(n);if(v)return v;}const m=Deno.env.get(mapName);if(m){try{const p=JSON.parse(m);if(typeof p.default==="string")return p.default;}catch{/* optional */}}throw new Error("Missing Supabase server configuration.");}
function sanitizeQuestion(q:Record<string,unknown>){return {question:typeof q.question==="string"?q.question:"",options:Array.isArray(q.options)?q.options:[],...(typeof q.type==="string"?{type:q.type}:{}),...(typeof q.questionType==="string"?{questionType:q.questionType}:{}),...(typeof q.chapter==="string"?{chapter:q.chapter}:{})};}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders});if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
  const url=Deno.env.get("SUPABASE_URL");if(!url)return json({error:"Server configuration error"},500);
  const pub=readKey(["SUPABASE_ANON_KEY","SUPABASE_PUBLISHABLE_KEY"],"SUPABASE_PUBLISHABLE_KEYS"),secret=readKey(["SUPABASE_SERVICE_ROLE_KEY","SUPABASE_SECRET_KEY"],"SUPABASE_SECRET_KEYS");
  const service=createClient(url,secret,{auth:{autoRefreshToken:false,persistSession:false}});let user:{id:string}|null=null;
  const token=(req.headers.get("Authorization")||"").match(/^Bearer\s+(.+)$/i)?.[1]||"";
  if(token.split(".").length===3){const auth=createClient(url,pub,{global:{headers:{Authorization:`Bearer ${token}`}},auth:{autoRefreshToken:false,persistSession:false}});
   const {data,error}=await auth.auth.getUser(token);if(error||!data?.user)return json({error:"جلسة الدخول غير صالحة. سجّل الدخول مجددًا."},401);
   const {data:presence,error:presenceError}=await auth.rpc("matrix_member_presence");
   if(presenceError||!presence||presence.profile_missing||presence.banned||presence.force_logout||!["student","admin"].includes(presence.role))return json({error:"هذا الحساب غير نشط حاليًا ولا يمكنه استخدام الامتحانات."},403);user={id:data.user.id};
  }
  const body=await req.json(),action=body?.action;
  if(action==="history"){if(!user)return json({error:"سجّل الدخول لعرض سجل محاولاتك."},401);
   const {data,error}=await service.from("exam_attempts").select("id,exam_id,correct_count,total_questions,percentage,duration_seconds,submitted_at,exams(title,subject)").eq("user_id",user.id).order("submitted_at",{ascending:false}).limit(100);
   if(error)throw error;return json({attempts:data||[]});
  }
  const id=typeof body?.exam_id==="string"?body.exam_id:"";if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))return json({error:"معرّف الامتحان غير صالح."},400);
  const {data:exam,error:examError}=await service.from("exams").select("id,title,subject,questions,exam_type,question_count").eq("id",id).maybeSingle();if(examError)throw examError;
  if(!exam||exam.exam_type!=="json"||!Array.isArray(exam.questions)||!exam.questions.length||exam.questions.length>500)return json({error:"الامتحان غير متاح أو لا يحتوي على أسئلة."},404);
  if(action==="get")return json({exam:{id:exam.id,title:exam.title,subject:exam.subject,question_count:exam.questions.length},questions:exam.questions.map((q:Record<string,unknown>)=>sanitizeQuestion(q))});
  if(action!=="submit")return json({error:"طلب غير معروف."},400);
  const questions=exam.questions as Array<Record<string,unknown>>,answers=body?.answers;if(!Array.isArray(answers)||answers.length!==questions.length||questions.length>500)return json({error:"الإجابات المرسلة لا تطابق عدد أسئلة الامتحان."},400);
  for(let i=0;i<questions.length;i++){const opts=questions[i].options,a=answers[i];if(!Array.isArray(opts)||!Number.isInteger(questions[i].answerIndex)||(a!==null&&(!Number.isInteger(a)||a<0||a>=opts.length)))return json({error:"تعذر التحقق من إجابات الامتحان."},400);}
  const correctCount=questions.reduce((n,q,i)=>n+(answers[i]===q.answerIndex?1:0),0),totalQuestions=questions.length,answeredCount=answers.filter((a:unknown)=>a!==null).length,percentage=Math.round(correctCount/totalQuestions*10000)/100;
  const review=questions.map((q,i)=>{const opts=q.options as string[],selected=answers[i] as number|null,correct=q.answerIndex as number;return {question:String(q.question||""),selectedAnswer:selected===null?null:String(opts[selected]??""),correctAnswer:String(opts[correct]??""),isCorrect:selected===correct,explanation:typeof q.explanation==="string"?q.explanation:""};});
  let saved=false;if(user){const raw=Number(body?.duration_seconds),duration=Number.isFinite(raw)?Math.max(0,Math.min(86400,Math.round(raw))):0;const {error}=await service.from("exam_attempts").insert({exam_id:exam.id,user_id:user.id,correct_count:correctCount,total_questions:totalQuestions,percentage,answers,duration_seconds:duration});if(error)throw error;saved=true;}
  return json({correctCount,totalQuestions,percentage,answeredCount,review,saved});
 }catch(error){console.error("MATRIX exam API error:",error);return json({error:error instanceof Error?error.message:"حدث خطأ أثناء معالجة الامتحان."},500);}
});
