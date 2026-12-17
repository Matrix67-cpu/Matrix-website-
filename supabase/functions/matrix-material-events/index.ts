import { createClient } from "npm:@supabase/supabase-js@2";
const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store"};
function json(body:unknown,status=200){return new Response(JSON.stringify(body),{status,headers});}
async function readSmallJson(req:Request,maxBytes=2048):Promise<{ok:true;value:any}|{ok:false;status:number;error:string}>{
 const declared=Number(req.headers.get("content-length")||0);
 if(declared>maxBytes)return {ok:false,status:413,error:"Request body too large"};
 if(!req.body)return {ok:true,value:{}};
 const reader=req.body.getReader(),chunks:Uint8Array[]=[];let total=0;
 try{
  while(true){
   const {done,value}=await reader.read();if(done)break;
   total+=value.byteLength;
   if(total>maxBytes){await reader.cancel();return {ok:false,status:413,error:"Request body too large"};}
   chunks.push(value);
  }
 }finally{reader.releaseLock();}
 const bytes=new Uint8Array(total);let offset=0;
 for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
 try{return {ok:true,value:JSON.parse(new TextDecoder().decode(bytes)||"{}")};}
 catch{return {ok:false,status:400,error:"Invalid JSON body"};}
}
function readSecret(){for(const name of ["SUPABASE_SERVICE_ROLE_KEY","SUPABASE_SECRET_KEY"]){const value=Deno.env.get(name);if(value)return value;}for(const name of ["SUPABASE_SECRET_KEYS"]){const raw=Deno.env.get(name);if(raw){try{const parsed=JSON.parse(raw);if(typeof parsed.default==="string")return parsed.default;}catch{}}}throw new Error("Missing server configuration.");}

// Best-effort per-isolate abuse guard for this public (verify_jwt=false) endpoint.
// The database write itself is already idempotent/deduplicated; this only caps spam volume.
const requestWindow=new Map<string,number[]>();
function rateLimited(req:Request,limit:number):boolean{
 const ip=req.headers.get("CF-Connecting-IP")||req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||req.headers.get("x-real-ip")||"unknown";
 const now=Date.now(),recent=(requestWindow.get(ip)||[]).filter((t)=>now-t<60_000);
 if(recent.length>=limit)return true;
 recent.push(now);requestWindow.set(ip,recent);
 if(requestWindow.size>5000){for(const [k,times] of requestWindow){if(!times.some((t)=>now-t<60_000))requestWindow.delete(k);}}
 return false;
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers});
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 if(rateLimited(req,60))return json({error:"Too many requests"},429);
 try{
  const url=Deno.env.get("SUPABASE_URL"),key=readSecret();
  if(!url)return json({error:"Server configuration error"},500);
  const parsed=await readSmallJson(req);if(!parsed.ok)return json({error:parsed.error},parsed.status);const body=parsed.value,id=typeof body?.material_id==="string"?body.material_id:"",visitor=typeof body?.visitor_id==="string"?body.visitor_id:"",metric=body?.metric;
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)||!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitor)||!["views","downloads"].includes(metric))return json({error:"Invalid material event"},400);
  const service=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}});
  const {error}=await service.from("matrix_material_metric_events").upsert({material_id:id,visitor_id:visitor,metric},{onConflict:"material_id,visitor_id,metric,event_day",ignoreDuplicates:true});
  if(error){if(error.message?.includes("Material not found"))return json({error:"Material not found"},404);throw error;}
  return json({ok:true});
 }catch(error){console.error("MATRIX material metric error:",error);return json({error:"Unable to record material event"},500);}
});
