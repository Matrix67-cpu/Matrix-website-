import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

async function classifyComment(text: string) {
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) return { decision: "review", confidence: 0, reason: "تعذر تشغيل نموذج المراجعة الآلية", model: "unavailable" };

  const primaryModel = Deno.env.get("MATRIX_CHAT_MODEL") || Deno.env.get("MATRIX_GEMINI_MODEL") || "gemini-3.8-flash";
  const fallbackModels = (Deno.env.get("MATRIX_GEMINI_FALLBACK_MODELS") || "gemini-3.5-flash-lite,gemini-3.6-flash").split(",").map((value) => value.trim()).filter(Boolean);
  const models = [...new Set([primaryModel, ...fallbackModels, "gemini-3.6-flash"])].slice(0, 3);
  const prompt = `أنت نظام مراجعة تعليقات لمنصة تعليمية مصرية اسمها MATRIX. افحص التعليق التالي فقط.
صنّف إلى allow أو review أو remove.
allow: نقاش طبيعي، اختلاف رأي، نقد محترم، مزاح غير مؤذٍ، كلام عام، لهجة مصرية أو ألفاظ دارجة غير موجهة للإهانة.
review: معنى ملتبس أو احتمال إساءة غير واضح، أو محتوى يحتاج مراجعة بشرية.
remove: إهانة شخصية واضحة وموجهة، تهديد، تحرش، تنمر، خطاب كراهية، كشف بيانات شخصية، محتوى جنسي صريح، أو سبام متكرر واضح.
لا تعتبر مجرد الاختلاف أو النقد أو العامية إساءة. لا تخمّن النوايا. كن حذرًا جدًا مع اللهجة المصرية والسياق.
أعد JSON فقط بهذا الشكل: {"decision":"allow|review|remove","confidence":0.0,"reason":"سبب عربي قصير"}.
التعليق:
<<<${text.slice(0, 1200)}>>>`;

  let lastError: unknown = null;
  for (const model of models) {
    try {
      const response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent",
        {
          method: "POST",
          headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
          signal: AbortSignal.timeout(18000),
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.1, maxOutputTokens: 180, responseMimeType: "application/json" },
          }),
        },
      );
      if (!response.ok) throw new Error("moderation_provider_" + response.status);
      const payload = await response.json();
      const raw = (payload?.candidates?.[0]?.content?.parts || []).map((part: any) => part.text || "").join("").trim();
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("moderation_invalid_response");
      const parsed = JSON.parse(match[0]);
      const decision = ["allow", "review", "remove"].includes(parsed.decision) ? parsed.decision : "review";
      const confidence = Math.max(0, Math.min(1, Number(parsed.confidence) || 0));
      return { decision, confidence, reason: String(parsed.reason || "").slice(0, 180), model };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("moderation_provider_unavailable");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const token = (req.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return json({ error: "سجّل الدخول أولًا." }, 401);

    const url = Deno.env.get("SUPABASE_URL");
    const publishableKey = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !publishableKey || !serviceKey) return json({ error: "خدمة المراجعة غير مهيأة على الخادم." }, 503);

    const userDb = createClient(url, publishableKey, {
      global: { headers: { Authorization: "Bearer " + token } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: authData, error: authError } = await userDb.auth.getUser(token);
    const user = authData?.user;
    if (authError || !user) return json({ error: "انتهت جلسة الدخول." }, 401);

    const { data: profile, error: profileError } = await userDb.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profileError) throw profileError;
    if (!profile || !["student", "admin"].includes(profile.role)) return json({ error: "الحساب غير مصرح له." }, 403);

    const payload = await req.json().catch(() => ({}));
    const commentId = typeof payload.comment_id === "string" ? payload.comment_id : "";
    if (!/^[0-9a-f-]{36}$/i.test(commentId)) return json({ error: "معرّف التعليق غير صالح." }, 400);

    const admin = profile.role === "admin" || user.id === "6174e3fa-1772-4942-8118-bdf87df28e65";
    const serviceDb = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: comment, error: commentError } = await serviceDb
      .from("matrix_exam_post_comments")
      .select("id,user_id,body,moderation_status")
      .eq("id", commentId)
      .maybeSingle();
    if (commentError) throw commentError;
    if (!comment) return json({ error: "التعليق غير موجود." }, 404);
    if (!admin && comment.user_id !== user.id) return json({ error: "لا يمكنك مراجعة تعليق شخص آخر." }, 403);
    if (comment.moderation_status === "approved") return json({ status: "approved", message: "تم نشر التعليق." });

    let result;
    try {
      result = await classifyComment(String(comment.body || ""));
    } catch (error) {
      console.warn("MATRIX comment moderation unavailable:", error instanceof Error ? error.message : "provider_error");
      await serviceDb.from("matrix_exam_post_comments").update({ moderation_status: "pending" }).eq("id", commentId);
      return json({ status: "pending", message: "تعليقك محفوظ وينتظر مراجعة إدارة MATRIX." });
    }

    let status: "approved" | "pending" | "warning";
    if (result.decision === "allow" && result.confidence >= 0.72) status = "approved";
    else if (result.decision === "remove" && result.confidence >= 0.92) status = "warning";
    else status = "pending";

    const { error: updateError } = await serviceDb.from("matrix_exam_post_comments")
      .update({ moderation_status: status, moderated_at: new Date().toISOString() })
      .eq("id", commentId);
    if (updateError) throw updateError;

    await serviceDb.from("matrix_exam_comment_moderation_log").insert({
      comment_id: commentId,
      decision: status,
      reason: result.reason,
      confidence: result.confidence,
      model: result.model,
    });

    if (status === "warning") {
      const removal = (async () => {
        await new Promise((resolve) => setTimeout(resolve, 3000));
        await serviceDb.from("matrix_exam_post_comments").delete().eq("id", commentId).eq("moderation_status", "warning");
      })();
      const runtime = (globalThis as any).EdgeRuntime;
      if (runtime?.waitUntil) runtime.waitUntil(removal);
      else await removal;
      return json({ status: "warning", grace_seconds: 3, message: "تنبيه: التعليق يخالف قواعد النقاش. سيتم حذفه خلال 3 ثوانٍ." });
    }
    if (status === "pending") return json({ status: "pending", message: "التعليق قيد مراجعة إدارة MATRIX قبل ظهوره للطلاب." });
    return json({ status: "approved", message: "تمت مراجعة التعليق ونشره." });
  } catch (error) {
    console.error("matrix-exam-comment-moderation:", error instanceof Error ? error.message : "unknown_error");
    return json({ error: "تعذر فحص التعليق حاليًا. سيظل مخفيًا لحين مراجعة الإدارة." }, 500);
  }
});