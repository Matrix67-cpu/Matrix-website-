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
function localDate() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());
}
function validDateText(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function nextDate(dateText: string) {
  const date = new Date(dateText + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}
function cairoDateStart(dateText: string) {
  const utcMidnight = new Date(dateText + "T00:00:00Z");
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(utcMidnight);
  const hour = Number(parts.find((x) => x.type === "hour")?.value || 0);
  const minute = Number(parts.find((x) => x.type === "minute")?.value || 0);
  return new Date(utcMidnight.getTime() - (hour * 60 + minute) * 60000).toISOString();
}
function validUuid(value: unknown) {
  return typeof value === "string" && /^[0-9a-f-]{36}$/i.test(value);
}
function readKey(names: string[], mapName: string): string {
  for (const name of names) {
    const value = Deno.env.get(name);
    if (value) return value;
  }
  const mapped = Deno.env.get(mapName);
  if (mapped) {
    try {
      const parsed = JSON.parse(mapped);
      if (typeof parsed.default === "string") return parsed.default;
    } catch (_) {}
  }
  throw new Error("Missing Supabase server configuration.");
}

function sanitizeQuestions(rows: any[]) {
  return rows.map((q) => ({
    id: q.id,
    order: q.question_order,
    subject: q.subject,
    source: q.source_exam_title,
    question: q.question_text,
    options: q.options,
    chapter: q.chapter,
    topic: q.topic,
  }));
}
async function authenticate(req: Request) {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return { error: json({ error: "سجّل الدخول أولًا." }, 401) };
  const url = Deno.env.get("SUPABASE_URL");
  const publishableKey = readKey(["SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEY"], "SUPABASE_PUBLISHABLE_KEYS");
  const serviceKey = readKey(["SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY"], "SUPABASE_SECRET_KEYS");
  if (!url || !publishableKey || !serviceKey) return { error: json({ error: "خدمة المهام اليومية غير مهيأة على الخادم." }, 503) };
  const userDb = createClient(url, publishableKey, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: authData, error: authError } = await userDb.auth.getUser(token);
  if (authError || !authData?.user) return { error: json({ error: "انتهت جلسة الدخول." }, 401) };
  const { data: presence, error: presenceError } = await userDb.rpc("matrix_member_presence");
  if (presenceError || !presence || presence.profile_missing || presence.banned || presence.force_logout || !["student", "admin"].includes(presence.role)) {
    return { error: json({ error: "هذا الحساب غير نشط حاليًا ولا يمكنه استخدام المهام اليومية." }, 403) };
  }
  const serviceDb = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  return { user: authData.user, role: presence.role, serviceDb };
}
async function requireHandle(serviceDb: any, userId: string) {
  const { data, error } = await serviceDb.from("matrix_quest_handles").select("handle").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data?.handle ? String(data.handle) : null;
}
async function getQuestQuestions(serviceDb: any, questId: string) {
  const { data, error } = await serviceDb.from("matrix_daily_quest_questions")
    .select("id,question_order,source_exam_title,subject,question_text,options,answer_index,explanation,explanation_enabled,chapter,topic")
    .eq("quest_id", questId).order("question_order", { ascending: true });
  if (error) throw error;
  return data || [];
}
async function getAttempt(serviceDb: any, attemptId: string, userId: string) {
  const { data, error } = await serviceDb.from("matrix_daily_quest_attempts")
    .select("*").eq("id", attemptId).eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return data;
}
function rankForXp(xp: number) {
  if (xp >= 1500) return "S";
  if (xp >= 1000) return "A";
  if (xp >= 600) return "B";
  if (xp >= 300) return "C";
  if (xp >= 100) return "D";
  return "E";
}
async function makeResult(serviceDb: any, attempt: any, questions: any[]) {
  const answers = attempt.answers && typeof attempt.answers === "object" ? attempt.answers : {};
  const details = questions.map((q, index) => {
    const selected = answers[String(index)] === undefined ? null : answers[String(index)];
    const correct = selected !== null && Number(selected) === Number(q.answer_index);
    return {
      order: q.question_order,
      subject: q.subject,
      question: q.question_text,
      options: q.options,
      selected_index: selected,
      correct_index: q.answer_index,
      is_correct: correct,
      explanation: q.explanation_enabled ? q.explanation : null,
      chapter: q.chapter,
      topic: q.topic,
    };
  });
  const bySubject: Record<string, { total: number; correct: number }> = {};
  for (const item of details) {
    const key = String(item.subject || "غير محدد");
    bySubject[key] ||= { total: 0, correct: 0 };
    bySubject[key].total++;
    if (item.is_correct) bySubject[key].correct++;
  }
  const subjectAnalysis = Object.entries(bySubject).map(([subject, value]) => ({
    subject, total: value.total, correct: value.correct,
    percentage: value.total ? Math.round((value.correct / value.total) * 100) : 0,
  }));
  return {
    attempt_id: attempt.id,
    status: attempt.status,
    correct_count: attempt.correct_count,
    total_questions: attempt.total_questions,
    percentage: Number(attempt.percentage || 0),
    points_awarded: attempt.points_awarded,
    xp_awarded: attempt.xp_awarded,
    details,
    subject_analysis: subjectAnalysis,
    strengths: subjectAnalysis.filter((x) => x.percentage >= 80).map((x) => x.subject),
    weaknesses: subjectAnalysis.filter((x) => x.percentage < 60).map((x) => x.subject),
  };
}
async function finalizeAttempt(serviceDb: any, attemptId: string, userId: string) {
  const { error: scoreError } = await serviceDb.rpc("matrix_finalize_daily_quest_attempt", {
    p_attempt_id: attemptId,
    p_actor_id: userId,
  });
  if (scoreError) throw scoreError;
  const attempt = await getAttempt(serviceDb, attemptId, userId);
  if (!attempt) throw new Error("المحاولة غير موجودة.");
  const questions = await getQuestQuestions(serviceDb, attempt.quest_id);
  return await makeResult(serviceDb, attempt, questions);
}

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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const auth = await authenticate(req);
    if (auth.error) return auth.error;
    const { user, role, serviceDb } = auth;
    const parsedBody = await readBoundedJson(req, 32768);
    if (!parsedBody.ok) return json({ error: parsedBody.error }, parsedBody.status);
    const payload = parsedBody.body;
    const action = String(payload.action || "list");

    if (action === "reset_progress") {
      if (role !== "student") return json({ error: "إعادة ضبط التقدم متاحة لحساب الطالب فقط." }, 403);
      if (payload.confirmation !== "تأكيد") return json({ error: "يجب تأكيد إعادة ضبط المستوى." }, 400);
      const { data: resetResult, error: resetError } = await serviceDb.rpc("matrix_reset_daily_quest_progress", { p_user_id: user.id });
      if (resetError) throw resetError;
      return json({ success: true, reset: resetResult });
    }

    if (action === "claim_handle") {
      if (role !== "student") return json({ error: "اختيار اسم المنافسة مخصص للطلاب." }, 403);
      const handle = String(payload.handle || "").normalize("NFKC").trim();
      if (!/^[\p{L}\p{N}_]{3,24}$/u.test(handle)) return json({ error: "استخدم من 3 إلى 24 حرفًا أو رقمًا أو شرطة سفلية." }, 400);
      const existing = await requireHandle(serviceDb, user.id);
      if (existing) return json({ error: "اسم المنافسة ثابت ولا يمكن تغييره.", handle: existing }, 409);
      const { data, error } = await serviceDb.from("matrix_quest_handles").insert({ user_id: user.id, handle }).select("handle").single();
      if (error?.code === "23505") return json({ error: "اسم المنافسة مستخدم بالفعل. اختر اسمًا آخر." }, 409);
      if (error) throw error;
      return json({ success: true, handle: data.handle });
    }

    if (action === "list") {
      const { data: quests, error: questsError } = await serviceDb.from("matrix_daily_quests")
        .select("id,quest_date,level,title,description,question_count,duration_seconds,points_perfect,xp_perfect,expires_at,status")
        .eq("status", "published").gt("expires_at", new Date().toISOString())
        .order("level", { ascending: true }).order("quest_date", { ascending: false }).order("id", { ascending: true });
      if (questsError) throw questsError;
      const handle = role === "student" ? await requireHandle(serviceDb, user.id) : null;
      let attempts: any[] = [];
      if (quests?.length) {
        const { data: attemptRows, error: attemptsError } = await serviceDb.from("matrix_daily_quest_attempts")
          .select("id,quest_id,status,started_at,expires_at,submitted_at,percentage,points_awarded,xp_awarded")
          .eq("user_id", user.id).in("quest_id", quests.map((q: any) => q.id));
        if (attemptsError) throw attemptsError;
        attempts = attemptRows || [];
      }
      const { data: progress } = await serviceDb.from("matrix_quest_progress").select("*").eq("user_id", user.id).maybeSingle();
      const [notificationResult, unreadResult] = await Promise.all([
        serviceDb.from("matrix_daily_quest_notifications")
          .select("id,title,body,created_at,read_at")
          .eq("user_id", user.id).order("created_at", { ascending: false }).order("id", { ascending: true }).limit(51),
        serviceDb.from("matrix_daily_quest_notifications")
          .select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null),
      ]);
      if (notificationResult.error) throw notificationResult.error;
      if (unreadResult.error) throw unreadResult.error;
      const notificationRowsRaw = notificationResult.data || [];
      const notificationsLimited = notificationRowsRaw.length > 50;
      const notifications = notificationRowsRaw.slice(0, 50);
      return json({ quests: quests || [], attempts: attempts || [], handle, handle_required: role === "student" && !handle, progress: progress || null, notifications, notifications_limited: notificationsLimited, unread_notifications: unreadResult.count || 0 });
    }

    if (action === "start") {
      if (role !== "student") return json({ error: "المهام اليومية متاحة لحسابات الطلاب." }, 403);
      const handle = await requireHandle(serviceDb, user.id);
      if (!handle) return json({ error: "اختر اسم منافسة ثابتًا أولًا.", code: "HANDLE_REQUIRED" }, 428);
      if (!validUuid(payload.quest_id)) return json({ error: "المهمة غير صالحة." }, 400);
      const mode = payload.display_mode === "all_at_once" ? "all_at_once" : "one_by_one";
      const { data: quest, error: questError } = await serviceDb.from("matrix_daily_quests")
        .select("id,quest_date,level,title,question_count,duration_seconds,expires_at,status")
        .eq("id", payload.quest_id).eq("status", "published").maybeSingle();
      if (questError) throw questError;
      if (!quest || new Date(quest.expires_at).getTime() <= Date.now()) return json({ error: "انتهى موعد هذه المهمة." }, 410);
      let { data: attempt, error: attemptError } = await serviceDb.from("matrix_daily_quest_attempts")
        .select("*").eq("quest_id", quest.id).eq("user_id", user.id).maybeSingle();
      if (attemptError) throw attemptError;
      if (attempt && attempt.status !== "in_progress") return json({ error: "استخدمت محاولتك الوحيدة في هذه المهمة.", attempt_status: attempt.status }, 409);
      if (attempt && new Date(attempt.expires_at).getTime() <= Date.now()) {
        const result = await finalizeAttempt(serviceDb, attempt.id, user.id);
        return json({ error: "انتهى وقت المحاولة وتم تسليم إجاباتك المحفوظة.", result }, 410);
      }
      if (!attempt) {
        const expiresAt = new Date(Math.min(Date.now() + Number(quest.duration_seconds) * 1000, new Date(quest.expires_at).getTime())).toISOString();
        const { data: created, error: createError } = await serviceDb.from("matrix_daily_quest_attempts").insert({
          quest_id: quest.id, user_id: user.id, display_mode: mode, status: "in_progress",
          expires_at: expiresAt, total_questions: quest.question_count, answers: {},
          current_question_index: 0, current_question_started_at: new Date().toISOString(),
        }).select("*").single();
        if (createError?.code === "23505") return json({ error: "بدأت هذه المهمة بالفعل من جهاز آخر. أعد تحميل المهام لاستكمالها." }, 409);
        if (createError) throw createError;
        attempt = created;
      }
      const questions = await getQuestQuestions(serviceDb, quest.id);
      const { data: questSettings } = await serviceDb.from("matrix_daily_quest_settings").select("seconds_per_question").eq("id", true).single();
      return json({ success: true, quest, attempt: {
        id: attempt.id, display_mode: attempt.display_mode, status: attempt.status,
        expires_at: attempt.expires_at, current_question_index: attempt.current_question_index,
        current_question_started_at: attempt.current_question_started_at, answers: attempt.answers || {},
      }, seconds_per_question: Number(questSettings?.seconds_per_question || 30), questions: sanitizeQuestions(questions) });
    }

    if (action === "save_answers") {
      if (!validUuid(payload.attempt_id) || !Array.isArray(payload.answers)) return json({ error: "بيانات الإجابات غير صالحة." }, 400);
      const attempt = await getAttempt(serviceDb, String(payload.attempt_id), user.id);
      if (!attempt || attempt.status !== "in_progress" || attempt.display_mode !== "all_at_once") return json({ error: "لا يمكن حفظ هذه المحاولة." }, 409);
      if (Date.now() > new Date(attempt.expires_at).getTime()) return json({ error: "انتهى الوقت. أرسل المحاولة الآن." }, 410);
      const questions = await getQuestQuestions(serviceDb, attempt.quest_id);
      if (payload.answers.length !== questions.length) return json({ error: "عدد الإجابات لا يطابق عدد الأسئلة." }, 400);
      const answers: Record<string, number | null> = {};
      for (let i = 0; i < questions.length; i++) {
        const value = payload.answers[i];
        if (value === null || value === undefined || value === "") { answers[String(i)] = null; continue; }
        const selected = Number(value);
        if (!Number.isInteger(selected) || selected < 0 || selected >= questions[i].options.length) return json({ error: "أحد الاختيارات غير صالح." }, 400);
        answers[String(i)] = selected;
      }
      const { error } = await serviceDb.from("matrix_daily_quest_attempts").update({ answers, last_activity_at: new Date().toISOString() })
        .eq("id", attempt.id).eq("user_id", user.id).eq("status", "in_progress");
      if (error) throw error;
      return json({ success: true, saved: true });
    }

    if (action === "answer") {
      if (!validUuid(payload.attempt_id) || !Number.isInteger(payload.question_index)) return json({ error: "بيانات الإجابة غير صالحة." }, 400);
      const attempt = await getAttempt(serviceDb, String(payload.attempt_id), user.id);
      if (!attempt || attempt.status !== "in_progress" || attempt.display_mode !== "one_by_one") return json({ error: "لا يمكن حفظ هذه الإجابة." }, 409);
      if (Date.now() > new Date(attempt.expires_at).getTime()) return json({ error: "انتهى الوقت. أرسل المحاولة الآن." }, 410);
      if (Number(payload.question_index) !== Number(attempt.current_question_index)) return json({ error: "ترتيب السؤال غير متزامن. أعد تحميل المحاولة." }, 409);
      const settings = await serviceDb.from("matrix_daily_quest_settings").select("seconds_per_question").eq("id", true).single();
      const seconds = Number(settings.data?.seconds_per_question || 30);
      const timedOut = Date.now() > new Date(attempt.current_question_started_at).getTime() + seconds * 1000;
      const { data: question, error: questionError } = await serviceDb.from("matrix_daily_quest_questions")
        .select("options").eq("quest_id", attempt.quest_id).eq("question_order", Number(payload.question_index) + 1).maybeSingle();
      if (questionError) throw questionError;
      if (!question) return json({ error: "السؤال غير موجود." }, 404);
      let selected: number | null = null;
      if (!timedOut && payload.selected_index !== null && payload.selected_index !== undefined) {
        selected = Number(payload.selected_index);
        if (!Number.isInteger(selected) || selected < 0 || selected >= question.options.length) return json({ error: "الاختيار غير صالح." }, 400);
      }
      const answers = { ...(attempt.answers || {}), [String(payload.question_index)]: selected };
      const nextIndex = Number(payload.question_index) + 1;
      const nextStartedAt = new Date().toISOString();
      const { data: updatedAnswer, error } = await serviceDb.from("matrix_daily_quest_attempts").update({
        answers, current_question_index: nextIndex, current_question_started_at: nextStartedAt, last_activity_at: nextStartedAt,
      }).eq("id", attempt.id).eq("user_id", user.id).eq("status", "in_progress")
        .eq("current_question_index", Number(payload.question_index)).select("id").maybeSingle();
      if (error) throw error;
      if (!updatedAnswer) return json({ error: "تم تسجيل السؤال من جلسة أخرى. أعد تحميل المحاولة." }, 409);
      return json({ success: true, timed_out: timedOut, next_question_index: nextIndex, current_question_started_at: nextStartedAt, is_last: nextIndex >= attempt.total_questions });
    }

    if (action === "submit") {
      if (!validUuid(payload.attempt_id)) return json({ error: "معرّف المحاولة غير صالح." }, 400);
      const result = await finalizeAttempt(serviceDb, String(payload.attempt_id), user.id);
      return json({ success: true, result });
    }

    if (action === "leaderboard") {
      const requestedPeriod = typeof payload.period === "string" ? payload.period : "";
      const period = ["week", "month", "all_time"].includes(requestedPeriod) ? requestedPeriod : "month";
      const pageSize = 1000;
      const totals: Record<string, any> = {};
      for (let offset = 0; ; offset += pageSize) {
        let pageQuery = serviceDb
          .from("matrix_quest_point_ledger")
          .select("user_id,points,xp")
          .order("created_at", { ascending: false })
          .order("id", { ascending: true })
          .range(offset, offset + pageSize - 1);
        if (period === "week") pageQuery = pageQuery.gte("created_at", new Date(Date.now() - 7 * 86400000).toISOString());
        if (period === "month") pageQuery = pageQuery.gte("created_at", new Date(Date.now() - 30 * 86400000).toISOString());
        const { data: rows, error } = await pageQuery;
        if (error) throw error;
        const page = rows || [];
        for (const row of page) {
          totals[row.user_id] ||= { user_id: row.user_id, points: 0, xp: 0, quests: 0 };
          totals[row.user_id].points += Number(row.points || 0);
          totals[row.user_id].xp += Number(row.xp || 0);
          totals[row.user_id].quests++;
        }
        if (page.length < pageSize) break;
      }
      const ids = Object.keys(totals);
      if (!ids.length) return json({ period, leaders: [] });
      const [handles, progress] = await Promise.all([
        serviceDb.from("matrix_quest_handles").select("user_id,handle").in("user_id", ids),
        serviceDb.from("matrix_quest_progress").select("user_id,rank,current_streak").in("user_id", ids),
      ]);
      if (handles.error) throw handles.error;
      if (progress.error) throw progress.error;
      const handleMap = new Map((handles.data || []).map((x: any) => [x.user_id, x.handle]));
      const progressMap = new Map((progress.data || []).map((x: any) => [x.user_id, x]));
      const leaders = Object.values(totals).map((x: any) => ({
        handle: handleMap.get(x.user_id) || "طالب",
        points: x.points, xp: x.xp, quests: x.quests,
        rank: progressMap.get(x.user_id)?.rank || rankForXp(x.xp),
        streak: progressMap.get(x.user_id)?.current_streak || 0,
        is_current_user: x.user_id === user.id,
      })).sort((a: any, b: any) => b.points - a.points || b.xp - a.xp || b.quests - a.quests || (a.handle < b.handle ? -1 : a.handle > b.handle ? 1 : 0)).slice(0, 10);
      return json({ period, leaders });
    }

    if (action === "notifications") {
      const [notificationResult, unreadResult] = await Promise.all([
        serviceDb.from("matrix_daily_quest_notifications")
          .select("id,title,body,created_at,read_at")
          .eq("user_id", user.id).order("created_at", { ascending: false }).order("id", { ascending: true }).limit(51),
        serviceDb.from("matrix_daily_quest_notifications")
          .select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null),
      ]);
      if (notificationResult.error) throw notificationResult.error;
      if (unreadResult.error) throw unreadResult.error;
      const rows = notificationResult.data || [];
      return json({ notifications: rows.slice(0, 50), limited: rows.length > 50, unread_notifications: unreadResult.count || 0 });
    }

    if (action === "mark_read") {
      if (!validUuid(payload.notification_id)) return json({ error: "الإشعار غير صالح." }, 400);
      const { error } = await serviceDb.from("matrix_daily_quest_notifications").update({ read_at: new Date().toISOString() })
        .eq("id", payload.notification_id).eq("user_id", user.id).is("read_at", null);
      if (error) throw error;
      return json({ success: true });
    }

    if (action === "mark_all_read") {
      const { error } = await serviceDb.from("matrix_daily_quest_notifications")
        .update({ read_at: new Date().toISOString() }).eq("user_id", user.id).is("read_at", null);
      if (error) throw error;
      return json({ success: true });
    }

    if (action === "delete_notification") {
      if (!validUuid(payload.notification_id)) return json({ error: "الإشعار غير صالح." }, 400);
      const { error } = await serviceDb.from("matrix_daily_quest_notifications")
        .delete().eq("id", payload.notification_id).eq("user_id", user.id);
      if (error) throw error;
      return json({ success: true });
    }

    if (action === "delete_notifications") {
      if (payload.delete_all === true) {
        const { error } = await serviceDb.from("matrix_daily_quest_notifications")
          .delete().eq("user_id", user.id);
        if (error) throw error;
        return json({ success: true, deleted_all: true });
      }
      const ids = Array.isArray(payload.notification_ids) ? payload.notification_ids : [];
      if (!ids.length || ids.length > 50 || !ids.every((id: unknown) => validUuid(id))) {
        return json({ error: "حدد من إشعار واحد إلى 50 إشعارًا صالحًا." }, 400);
      }
      const { error } = await serviceDb.from("matrix_daily_quest_notifications")
        .delete().eq("user_id", user.id).in("id", ids);
      if (error) throw error;
      return json({ success: true, deleted_count: ids.length });
    }

    if (action === "admin_generate") {
      if (role !== "admin") return json({ error: "هذه العملية متاحة للإدارة فقط." }, 403);
      const date = /^\d{4}-\d{2}-\d{2}$/.test(String(payload.quest_date || "")) ? String(payload.quest_date) : localDate();
      const { data: generated, error } = await serviceDb.rpc("matrix_admin_generate_daily_quests", { p_date: date, p_actor_id: user.id });
      if (error) throw error;
      const { data: quests, error: questsError } = await serviceDb.from("matrix_daily_quests")
        .select("id,quest_date,level,title,description,question_count,duration_seconds,expires_at,status")
        .eq("quest_date", date).eq("status", "published");
      if (questsError) throw questsError;
      return json({ success: true, generated: Number(generated || 0), quests: quests || [] });
    }

    if (action === "admin_reports") {
      if (role !== "admin") return json({ error: "هذه الصفحة متاحة للإدارة فقط." }, 403);
      const rawFrom = typeof payload.date_from === "string" ? payload.date_from : "";
      const rawTo = typeof payload.date_to === "string" ? payload.date_to : "";
      if ((rawFrom && !validDateText(rawFrom)) || (rawTo && !validDateText(rawTo))) {
        return json({ error: "صيغة التاريخ غير صالحة." }, 400);
      }
      const from = rawFrom || localDate();
      const to = rawTo || localDate();
      if (from > to) return json({ error: "تاريخ البداية يجب ألا يتجاوز تاريخ النهاية." }, 400);
      const { data: rows, error } = await serviceDb.from("matrix_daily_quest_attempts")
        .select("id,quest_id,user_id,status,started_at,expires_at,submitted_at,correct_count,total_questions,percentage,points_awarded,xp_awarded,display_mode")
        .gte("started_at", cairoDateStart(from))
        .lt("started_at", cairoDateStart(nextDate(to)))
        .order("started_at", { ascending: false }).order("id", { ascending: true }).limit(1001);
      if (error) throw error;
      const questIds = [...new Set((rows || []).map((x: any) => x.quest_id))];
      const userIds = [...new Set((rows || []).map((x: any) => x.user_id))];
      const [questsResult, handlesResult] = await Promise.all([
        questIds.length ? serviceDb.from("matrix_daily_quests").select("id,quest_date,level,title").in("id", questIds) : Promise.resolve({ data: [], error: null }),
        userIds.length ? serviceDb.from("matrix_quest_handles").select("user_id,handle").in("user_id", userIds) : Promise.resolve({ data: [], error: null }),
      ]);
      if (questsResult.error) throw questsResult.error;
      if (handlesResult.error) throw handlesResult.error;
      const questMap = new Map((questsResult.data || []).map((x: any) => [x.id, x]));
      const handleMap = new Map((handlesResult.data || []).map((x: any) => [x.user_id, x.handle]));
      const reportRows = rows || [];
      const limited = reportRows.length > 1000;
      const reports = reportRows.slice(0, 1000).map((x: any) => ({
        attempt_id: x.id, handle: handleMap.get(x.user_id) || "طالب",
        quest: questMap.get(x.quest_id) || null, status: x.status,
        started_at: x.started_at, expires_at: x.expires_at, submitted_at: x.submitted_at,
        correct_count: x.correct_count, total_questions: x.total_questions,
        percentage: x.percentage, points_awarded: x.points_awarded, xp_awarded: x.xp_awarded,
        display_mode: x.display_mode,
      }));
      const scored = reports.filter((x: any) => x.percentage !== null);
      return json({
        date_from: from, date_to: to, total_attempts: reports.length,
        completed: reports.filter((x: any) => ["submitted","expired"].includes(x.status)).length,
        in_progress: reports.filter((x: any) => x.status === "in_progress").length,
        average_percentage: scored.length ? Math.round(scored.reduce((sum: number, x: any) => sum + Number(x.percentage || 0), 0) / scored.length * 100) / 100 : 0,
        reports, limited,
      });
    }

    if (action === "admin_attempt_detail") {
      if (role !== "admin") return json({ error: "هذه التفاصيل متاحة للإدارة فقط." }, 403);
      if (!validUuid(payload.attempt_id)) return json({ error: "معرّف المحاولة غير صالح." }, 400);
      const { data: attempt, error: attemptError } = await serviceDb.from("matrix_daily_quest_attempts").select("*").eq("id", payload.attempt_id).maybeSingle();
      if (attemptError) throw attemptError;
      if (!attempt) return json({ error: "المحاولة غير موجودة." }, 404);
      const [{ data: handle }, { data: quest }] = await Promise.all([
        serviceDb.from("matrix_quest_handles").select("handle").eq("user_id", attempt.user_id).maybeSingle(),
        serviceDb.from("matrix_daily_quests").select("id,quest_date,level,title,question_count,duration_seconds").eq("id", attempt.quest_id).maybeSingle(),
      ]);
      const questions = await getQuestQuestions(serviceDb, attempt.quest_id);
      return json({
        handle: handle?.handle || "طالب", quest,
        attempt: {
          id: attempt.id, status: attempt.status, display_mode: attempt.display_mode,
          started_at: attempt.started_at, expires_at: attempt.expires_at, submitted_at: attempt.submitted_at,
          last_activity_at: attempt.last_activity_at,
        },
        result: await makeResult(serviceDb, attempt, questions),
      });
    }

    return json({ error: "إجراء غير معروف." }, 400);
  } catch (error) {
    console.error("matrix-daily-quests:", error instanceof Error ? error.message : "unknown_error");
    return json({ error: error instanceof Error ? error.message : "تعذر تنفيذ العملية حاليًا." }, 500);
  }
});
