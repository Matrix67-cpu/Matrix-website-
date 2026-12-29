import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "Vary": "Origin",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function normalizeArabic(value: string) {
  return value.normalize("NFKD")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/[ى]/g, "ي")
    .replace(/[ة]/g, "ه")
    .replace(/[ؤ]/g, "و")
    .replace(/[ئ]/g, "ي")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const requestWindow = new Map<string, number[]>();
function allowed(ip: string) {
  const now = Date.now();
  const recent = (requestWindow.get(ip) || []).filter((time) => now - time < 60_000);
  if (recent.length >= 30) return false;
  recent.push(now);
  requestWindow.set(ip, recent);
  if (requestWindow.size > 5000) {
    for (const [key, times] of requestWindow) {
      if (!times.some((time) => now - time < 60_000)) requestWindow.delete(key);
    }
  }
  return true;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const ip = req.headers.get("CF-Connecting-IP") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  if (!allowed(ip)) return json({ error: "محاولات بحث كثيرة. انتظر دقيقة ثم حاول مرة أخرى." }, 429);

  try {
    const raw = await req.text();
    if (raw.length > 2048) return json({ error: "بيانات البحث طويلة أكثر من اللازم." }, 413);
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(raw);
    } catch {
      return json({ error: "طلب بحث غير صالح." }, 400);
    }
    if (typeof payload.name !== "string") return json({ error: "اكتب الاسم للبحث." }, 400);
    const query = normalizeArabic(payload.name);
    if (query.length < 2) return json({ error: "اكتب حرفين على الأقل." }, 400);
    const tokens = query.split(" ").filter(Boolean).slice(0, 6);
    if (!tokens.length) return json({ results: [] });

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || (() => {
      const rawKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
      if (!rawKeys) return "";
      try { return JSON.parse(rawKeys).default || ""; } catch { return ""; }
    })();
    if (!url || !serviceKey) return json({ error: "خدمة البحث غير مهيأة." }, 503);

    const db = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error } = await db.rpc("matrix_exam_id_search", { search_tokens: tokens });
    if (error) {
      console.error("matrix-exam-id-lookup query failed:", error.message);
      return json({ error: "تعذر تنفيذ البحث حاليًا. حاول مرة أخرى." }, 500);
    }
    return json({ results: (data || []).map((row: { full_name: string; seat: string; committee: string | null; serial: string | null; room: string | null; branch: string }) => ({
      name: row.full_name,
      seat: row.seat,
      committee: row.committee,
      serial: row.serial,
      room: row.room,
      branch: row.branch,
    })) });
  } catch (error) {
    console.error("matrix-exam-id-lookup failed:", error);
    return json({ error: "حدث خطأ غير متوقع أثناء البحث." }, 500);
  }
});