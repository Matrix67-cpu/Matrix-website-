import { createClient } from "npm:@supabase/supabase-js@2";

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
    } catch {
      // Continue to the explicit configuration error below.
    }
  }
  throw new Error("Required Supabase function environment key is missing.");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authorization = req.headers.get("Authorization") || "";
    const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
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
    const user = authData?.user;
    if (authError || !user) {
      return json({ error: "Forbidden" }, 403);
    }
    const { data: presence, error: presenceError } = await authClient.rpc("matrix_member_presence");
    if (presenceError || !presence || presence.profile_missing || presence.banned || presence.force_logout) {
      return json({ error: "Account is not active. Sign in again or contact MATRIX support." }, 403);
    }

    const admin = createClient(url, secretKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("id, role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) throw profileError;
    if (!profile || profile.role !== "admin") return json({ error: "Forbidden" }, 403);

    const studentIds = new Set<string>();
    for (let page = 0; page < 1000; page++) {
      const { data, error } = await admin
        .from("profiles")
        .select("id")
        .eq("role", "student")
        .range(page * 1000, page * 1000 + 999);
      if (error) throw error;
      const rows = data || [];
      for (const row of rows) studentIds.add(row.id);
      if (rows.length < 1000) break;
    }

    if (!studentIds.size) return json({ students: [] });

    const students: Array<{
      id: string;
      email: string | null;
      email_confirmed_at: string | null;
      created_at: string | null;
    }> = [];

    for (let page = 1; page <= 100; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) throw error;
      const users = data.users || [];
      for (const account of users) {
        if (!studentIds.has(account.id)) continue;
        students.push({
          id: account.id,
          email: account.email ?? null,
          email_confirmed_at: account.email_confirmed_at ?? null,
          created_at: account.created_at ?? null,
        });
      }
      if (users.length < 1000) break;
    }

    students.sort((a, b) => (a.created_at || "").localeCompare(b.created_at || ""));
    return json({ students });
  } catch (error) {
    console.error("matrix-admin-students failed:", error);
    return json({ error: "Unable to load student accounts." }, 500);
  }
});