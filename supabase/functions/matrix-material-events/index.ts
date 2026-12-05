import { createClient } from "npm:@supabase/supabase-js@2";
const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store"};
function json(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers});}
function readSecret(){for(const name of ["SUPABASE_SERVICE_ROLE_KEY","SUPABASE_SECRET_KEY"]){const value=Deno.env.get(name);if(value)return value;}for(const name of ["SUPABASE_SECRET_KEYS"]){const raw=Deno.env.get(name);if(raw){try{const parsed=JSON.parse(raw);if(typeof parsed.default==="string")return parsed.default;}catch{}}}throw new Error("Missing server configuration.");}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 try{
  const url=Deno.env.get("SUPABASE_URL"),key=readSecret();
  if(!url)return json({error:"Server configuration error"},500);
  const body=await req.json(),id=typeof body?.material_id==="string"?body.material_id:"",visitor=typeof body?.visitor_id==="string"?body.visitor_id:"",metric=body?.metric;
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitor)||!["views","downloads"].includes(metric))return json({error:"Invalid material event"},400);
  const service=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}});
  const {error}=await service.from("matrix_material_metric_events").upsert({material_id:id,visitor_id:visitor,metric},{onConflict:"material_id,visitor_id,metric,event_day",ignoreDuplicates:true});
  if(error){if(error.message?.includes("Material not found"))return json({error:"Material not found"},404);throw error;}
  return json({ok:true});
 }catch(error){console.error("MATRIX material metric error:",error);return json({error:error instanceof Error?error.message:"Unable to record material event"},500);}
});
