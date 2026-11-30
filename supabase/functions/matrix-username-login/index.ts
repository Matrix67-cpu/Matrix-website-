const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store, max-age=0",
  "Vary": "Authorization",
};

const RESERVED_USERNAMES = new Set(["matrix","msa","msat","admin","administrator","owner","matrix admin","matrix owner","matrixmsa","matrix_msa"]);
const attempts = new Map<string, { count: number; resetAt: number }>();
function limited(key: string) {
  const now = Date.now();
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  current.count += 1;
  return current.count > 8;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Invalid request" }), { status: 405, headers: corsHeaders });

  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return new Response(JSON.stringify({ error: "بيانات الدخول غير صحيحة أو حاول مرة أخرى بعد قليل." }), { status: 429, headers: corsHeaders });

  try {
    const payload = await req.json();
    const username = payload?.username;
    const password = payload?.password;
    const action = payload?.action === "check_username" ? "check_username" : "login";
    const cleanUsername = String(username || "").trim().replace(/\s+/g, " ");
    if (cleanUsername.length < 2 || cleanUsername.length > 32 || /[\u0000-\u001f\u007f]/.test(cleanUsername)) {
      return new Response(JSON.stringify({ error: "اسم المستخدم غير صالح. استخدم من 2 إلى 32 حرفًا." }), { status: 400, headers: corsHeaders });
    }

    const url = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anonKey || !serviceKey) throw new Error("Auth service is not configured");

    if (action === "check_username") {
      const usernameKey = cleanUsername.toLowerCase();
      if (RESERVED_USERNAMES.has(usernameKey)) {
        return new Response(JSON.stringify({ available: false, reason: "reserved" }), { status: 200, headers: corsHeaders });
      }
      const params = new URLSearchParams({ select: "user_id", username_key: `eq.${usernameKey}`, limit: "1" });
      const check = await fetch(`${url}/rest/v1/matrix_social_profiles?${params.toString()}`, {
        method: "GET",
        headers: { "apikey": serviceKey, "Authorization": `Bearer ${serviceKey}` },
      });
      if (!check.ok) throw new Error("Username availability check failed");
      const matches = await check.json();
      return new Response(JSON.stringify({ available: Array.isArray(matches) && matches.length === 0, reason: Array.isArray(matches) && matches.length ? "taken" : null }), { status: 200, headers: corsHeaders });
    }
    if (typeof password !== "string" || password.length < 1 || password.length > 256) {
      return new Response(JSON.stringify({ error: "اسم المستخدم أو كلمة المرور غير صحيحة." }), { status: 400, headers: corsHeaders });
    }

    const lookup = await fetch(`${url}/rest/v1/rpc/matrix_social_email_for_username`, {
      method: "POST",
      headers: {
        "apikey": serviceKey,
        "Authorization": `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_username: cleanUsername }),
    });
    if (!lookup.ok) throw new Error("Username lookup failed");
    const email = await lookup.json();
    if (typeof email !== "string" || !email) {
      return new Response(JSON.stringify({ error: "اسم المستخدم أو كلمة المرور غير صحيحة." }), { status: 401, headers: corsHeaders });
    }

    const auth = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: { "apikey": anonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const session = await auth.json();
    if (!auth.ok || !session?.access_token || !session?.refresh_token) {
      return new Response(JSON.stringify({ error: "اسم المستخدم أو كلمة المرور غير صحيحة." }), { status: 401, headers: corsHeaders });
    }
    const presenceResponse = await fetch(`${url}/rest/v1/rpc/matrix_member_presence`, {
      method: "POST",
      headers: {
        "apikey": anonKey,
        "Authorization": `Bearer ${session.access_token}`,
        "Content-Type": "application/json",
      },
      body: "{}",
    });
    const presence = await presenceResponse.json().catch(() => null);
    if (!presenceResponse.ok || !presence || presence.profile_missing || presence.banned || presence.force_logout) {
      return new Response(JSON.stringify({ error: "هذا الحساب غير نشط أو تم حظره. تواصل مع إدارة MATRIX." }), { status: 403, headers: corsHeaders });
    }
    return new Response(JSON.stringify({
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      token_type: session.token_type,
      expires_in: session.expires_in,
      expires_at: session.expires_at,
      user: session.user,
    }), { status: 200, headers: corsHeaders });
  } catch (error) {
    console.error("username-login failed", error);
    return new Response(JSON.stringify({ error: "تعذر تسجيل الدخول الآن. حاول مرة أخرى." }), { status: 500, headers: corsHeaders });
  }
});