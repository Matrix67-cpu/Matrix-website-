import { createClient } from "npm:@supabase/supabase-js@2";

const PRIMARY_ADMIN_ID = "6174e3fa-1772-4942-8118-bdf87df28e65";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store, max-age=0",
  "Vary": "Authorization",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}
function readKey(legacyName: string, keyMapName: string): string {
  const legacy = Deno.env.get(legacyName);
  if (legacy) return legacy;
  const raw = Deno.env.get(keyMapName);
  if (raw) {
    try {
      const keys = JSON.parse(raw);
      if (typeof keys.default === "string") return keys.default;
    } catch { /* handled below */ }
  }
  throw new Error("Required Supabase function environment key is missing.");
}
const isUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

async function readBoundedJson(req: Request, maxBytes: number): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; error: string; status: number }> {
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
    return { ok: true, body: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, error: "Invalid JSON body.", status: 400 };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const token = (req.headers.get("Authorization") || "").match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return json({ error: "Unauthorized" }, 401);
    const url = Deno.env.get("SUPABASE_URL");
    if (!url) return json({ error: "Server configuration error" }, 500);
    const publishableKey = readKey("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEYS");
    const secretKey = readKey("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS");
    const authClient = createClient(url, publishableKey, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser(token);
    const requester = authData?.user;
    if (authError || !requester) return json({ error: "Unauthorized" }, 401);
    const { data: presence, error: presenceError } = await authClient.rpc("matrix_member_presence");
    if (presenceError || !presence || presence.profile_missing || presence.banned || presence.force_logout) {
      return json({ error: "Account is not active. Sign in again or contact MATRIX support." }, 403);
    }
    const admin = createClient(url, secretKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: requesterProfile, error: requesterError } = await admin
      .from("profiles").select("role").eq("id", requester.id).maybeSingle();
    if (requesterError) throw requesterError;
    if (requesterProfile?.role !== "admin") return json({ error: "Forbidden" }, 403);
    const isOwner = requester.id === PRIMARY_ADMIN_ID;
    const parsedBody = await readBoundedJson(req, 16384);
    if (!parsedBody.ok) return json({ error: parsedBody.error }, parsedBody.status);
    const body = parsedBody.body;
    const action = String(body?.action || "list");

    if (action === "list") {
      const profileRows: Array<Record<string, unknown>> = [];
      for (let page = 0; page < 1000; page++) {
        const { data, error } = await admin.from("profiles")
          .select("id,role,last_seen_at,is_banned,banned_at,ban_reason,ban_expires_at,force_logout_at")
          .order("created_at", { ascending: true })
          .order("id", { ascending: true })
          .range(page * 1000, page * 1000 + 999);
        if (error) throw error;
        const rows = data || [];
        profileRows.push(...rows);
        if (rows.length < 1000) break;
      }
      const profileMap = new Map(profileRows.map((p) => [String(p.id), p]));
      const members: Array<Record<string, unknown>> = [];
      for (let page = 1; page <= 100; page++) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
        if (error) throw error;
        const users = data.users || [];
        for (const account of users) {
          const p = profileMap.get(account.id);
          if (!p) continue;
          const meta = account.user_metadata || {};
          members.push({
            id: account.id,
            email: account.email ?? null,
            name: String(meta.full_name || meta.name || meta.display_name || account.email?.split("@")[0] || "عضو MATRIX").slice(0, 100),
            email_confirmed_at: account.email_confirmed_at ?? null,
            created_at: account.created_at ?? null,
            role: p.role,
            last_seen_at: p.last_seen_at,
            is_banned: p.is_banned === true && (!p.ban_expires_at || new Date(String(p.ban_expires_at)).getTime() > Date.now()),
            banned_at: p.banned_at,
            ban_expires_at: p.ban_expires_at,
            ban_reason: p.ban_expires_at && new Date(String(p.ban_expires_at)).getTime() <= Date.now() ? null : p.ban_reason,
          });
        }
        if (users.length < 1000) break;
      }
      members.sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")) || String(a.id || "").localeCompare(String(b.id || "")));
      const { count: visitorCount, error: visitorCountError } = await admin
        .from("matrix_site_visitors").select("visitor_id", { count: "exact", head: true });
      if (visitorCountError) throw visitorCountError;
      let visitCount = 0;
      for (let page = 0; page < 1000; page++) {
        const { data, error } = await admin.from("matrix_site_visitors")
          .select("visit_count").range(page * 1000, page * 1000 + 999);
        if (error) throw error;
        const rows = data || [];
        for (const row of rows) visitCount += Number(row.visit_count || 0);
        if (rows.length < 1000) break;
      }
      return json({
        members,
        visitorCount: visitorCount || 0,
        visitCount,
        memberCount: members.length,
        onlineCount: members.filter((m) => !m.is_banned && m.last_seen_at && Date.now() - new Date(String(m.last_seen_at)).getTime() <= 90000).length,
      });
    }

    const targetId = body?.userId;
    if (!isUuid(targetId)) return json({ error: "Invalid member id" }, 400);
    if (targetId === PRIMARY_ADMIN_ID || targetId === requester.id) {
      return json({ error: "This account is protected from this action." }, 403);
    }
    const { data: target, error: targetError } = await admin
      .from("profiles").select("id,role").eq("id", targetId).maybeSingle();
    if (targetError) throw targetError;
    if (!target) return json({ error: "Member not found" }, 404);

    if (action === "promote" || action === "demote") {
      if (!isOwner) return json({ error: "Only the primary owner can change administrator roles." }, 403);
      const nextRole = action === "promote" ? "admin" : "student";
      const { error } = await admin.from("profiles").update({ role: nextRole }).eq("id", targetId);
      if (error) throw error;
      return json({ success: true, role: nextRole });
    }

    if (target.role === "admin" && !isOwner) {
      return json({ error: "Only the primary owner can manage another administrator." }, 403);
    }
    if (action === "ban" || action === "temporary-ban") {
      const reason = String(body?.reason || (action === "temporary-ban" ? "إيقاف مؤقت بواسطة إدارة MATRIX" : "حظر بواسطة إدارة MATRIX")).trim().slice(0, 500);
      const now = new Date();
      const rawDuration = Number(body?.duration_minutes);
      if (action === "temporary-ban" && (!Number.isInteger(rawDuration) || rawDuration < 1 || rawDuration > 43200)) {
        return json({ error: "مدة الإيقاف المؤقت يجب أن تكون من دقيقة واحدة إلى 30 يومًا." }, 400);
      }
      const expiresAt = action === "temporary-ban" ? new Date(now.getTime() + rawDuration * 60000).toISOString() : null;
      const nowIso = now.toISOString();
      const { error } = await admin.from("profiles").update({
        is_banned: true, banned_at: nowIso, ban_expires_at: expiresAt,
        ban_reason: reason, banned_by: requester.id, force_logout_at: nowIso,
      }).eq("id", targetId);
      if (error) throw error;
      return json({ success: true, is_banned: true, ban_expires_at: expiresAt });
    }
    if (action === "unban") {
      const { error } = await admin.from("profiles").update({
        is_banned: false, banned_at: null, ban_expires_at: null, ban_reason: null,
        banned_by: null, force_logout_at: new Date().toISOString(),
      }).eq("id", targetId);
      if (error) throw error;
      return json({ success: true, is_banned: false });
    }
    if (action === "logout") {
      const { error } = await admin.from("profiles")
        .update({ force_logout_at: new Date().toISOString() }).eq("id", targetId);
      if (error) throw error;
      return json({ success: true, force_logout_at: true });
    }
    return json({ error: "Unsupported action" }, 400);
  } catch (error) {
    console.error("matrix-admin-members failed:", error);
    return json({ error: "Unable to process member management request." }, 500);
  }
});
