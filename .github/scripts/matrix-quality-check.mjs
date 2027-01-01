#!/usr/bin/env node
/**
 * MATRIX production pre-deploy checks.
 * Uses Node built-ins only: no install step, network access, or secret values.
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve, relative } from "node:path";
import vm from "node:vm";

const root = process.cwd();
const errors = [];
let checks = 0;

function read(path) {
  const absolute = resolve(root, path);
  if (!existsSync(absolute)) {
    errors.push(`Missing required file: ${path}`);
    return "";
  }
  checks += 1;
  return readFileSync(absolute, "utf8");
}

function requireText(condition, message) {
  checks += 1;
  if (!condition) errors.push(message);
}

function syntaxCheck(source, filename) {
  checks += 1;
  try {
    new vm.Script(source, { filename });
  } catch (error) {
    errors.push(`JavaScript syntax error in ${filename}: ${error.message}`);
  }
}

const required = [
  "index.html",
  "about.html",
  "faq.html",
  "guide.html",
  "privacy.html",
  "robots.txt",
  "sitemap.xml",
  "llms.txt",
  "matrix-app.js",
  "matrix-ios-live.js",
  "matrix-exam-id.js",
  "sw-v158.js",
  "matrix-modern.css",
  "matrix-agency-redesign.css",
  "matrix-faith-companion.js",
  "matrix-faith-companion.css",
  "matrix-faith-premium.css",
  "matrix-home-premium.css",
  "matrix-study-planner.js",
  "matrix-study-planner.css",
  "matrix-daily-quests.js",
  "matrix-daily-quests.css",
  "supabase/migrations/20261204070000_matrix_study_planner_and_exam_retry_type.sql",
  "supabase/migrations/20261205171743_matrix_exam_comment_fk_indexes.sql",
  "supabase/migrations/20261205172315_matrix_secure_exam_comment_moderation.sql",
  "supabase/migrations/20261205172901_matrix_daily_quest_engine.sql",
  "supabase/migrations/20261205173055_matrix_daily_quest_notifications_and_guards.sql",
  "supabase/migrations/20261205173550_matrix_daily_quest_publish_after_questions.sql",
  "supabase/migrations/20261205173611_matrix_daily_quest_require_all_exam_sources.sql",
  "supabase/migrations/20261205173706_matrix_daily_quest_atomic_scoring.sql",
  "supabase/migrations/20261205180000_matrix_leaderboard_pagination_indexes.sql",
  "supabase/migrations/20261205183000_matrix_admin_analytics_order_indexes.sql",
  "supabase/migrations/20261205184500_matrix_daily_quest_fk_indexes.sql",
  "supabase/migrations/20261205190000_matrix_daily_quest_report_indexes.sql",
  "supabase/migrations/20261205202000_matrix_daily_quest_unread_index.sql",
  "supabase/migrations/20261205193000_matrix_exam_history_order_index.sql",
  "supabase/migrations/20261205194000_matrix_exam_feedback_column_grant.sql",
  "supabase/migrations/20261205195000_matrix_exam_attempt_count_index.sql",
  "supabase/migrations/20261205212500_matrix_feed_order_indexes.sql",
  "supabase/migrations/20261205213000_matrix_chat_restrictions_order_index.sql",
  "supabase/migrations/20261205214000_profiles_admin_member_order_index.sql",
  "sw-v112.js",
  "sw-v113.js",
  "sw-v114.js",
  "sw-v116.js",
  "sw-v117.js",
  "sw-v119.js",
  "sw-v120.js",
  "sw-v121.js",
  "sw-v126.js",
  "sw-v129.js",
  "sw-v130.js",
  "sw-v131.js",
  "sw-v134.js",
  "sw-v135.js",
  "sw-v136.js",
  "sw-v137.js",
  "sw-v138.js",
  "sw-v139.js",
  "sw-v140.js",
  "matrix-exam-studio.js",
  "matrix-exam-studio-v21.js",
  "supabase/functions/matrix-exam-studio/index.ts",
  "supabase/functions/matrix-exam-comment-moderation/index.ts",
  "supabase/functions/matrix-daily-quests/index.ts",
  "supabase/functions/matrix-exam-id-lookup/index.ts",
  "supabase/migrations/20261210160000_matrix_exam_id_private_lookup.sql",
  "supabase/migrations/20261210161500_matrix_daily_quest_hourly_retry.sql",
  "supabase/migrations/20261210170000_matrix_restore_exam_comment_read_grants.sql",
  "supabase/migrations/20261203223000_matrix_exam_comment_bans.sql",
  "supabase/migrations/20261203224500_matrix_exam_comment_ai_moderation.sql",
  "supabase/migrations/20261203235000_matrix_private_exam_comment_ai_replies.sql",
  "supabase/migrations/20261202140000_matrix_exam_sessions_ai_feedback_and_content_drafts.sql",
  "supabase/migrations/20261202143000_matrix_temporary_member_bans.sql",
  "supabase/migrations/20261202150000_matrix_targeted_chat_moderation_only.sql",
  "config.js",
  "sw.js",
  "manifest.webmanifest",
  "wrangler.jsonc",
  ".assetsignore",
  "_headers",
  "exam-template.json",
  "supabase/config.toml",
  "supabase/database.types.ts",
  "supabase/functions/matrix-admin-students/index.ts",
  "supabase/functions/matrix-admin-members/index.ts",
  "database/20261201_matrix_member_directory_and_controls.sql",
  "supabase/functions/matrix-assistant/index.ts",
  "supabase/functions/matrix-exams/index.ts",
  "supabase/functions/matrix-material-events/index.ts",
  "supabase/functions/matrix-site-visits/index.ts",
  "supabase/migrations/20261202015137_matrix_restrict_visitor_tracking.sql",
  "supabase/migrations/20261202014747_matrix_exam_attempts.sql",
  "supabase/migrations/20261202014750_matrix_material_metrics.sql",
  "supabase/migrations/20261202015140_matrix_protect_exam_answer_keys.sql",
  "supabase/migrations/20261202015617_matrix_grant_service_role_visitor_read.sql",
  "supabase/migrations/20261202021323_matrix_grant_service_role_select_materials.sql",
  "supabase/migrations/20261202022624_matrix_restrict_direct_support_thread_delete_to_owner.sql",
  "supabase/migrations/20261202033449_matrix_student_favorites.sql",
  "supabase/migrations/20261203064258_matrix_add_missing_fk_indexes.sql",
  "supabase/migrations/20261204060000_matrix_exam_stats_invoker_and_rls_performance.sql",
  "supabase/migrations/20261204061000_matrix_comment_reaction_rls_performance.sql",
  "supabase/migrations/20261203064457_matrix_grant_exam_studio_insert_exams.sql",
  "supabase/migrations/20261203064514_matrix_expand_support_message_limit_to_6000.sql",
];
const files = Object.fromEntries(required.map((path) => [path, read(path)]));

for (const path of ["config.js", "sw.js", "sw-v121.js", "sw-v112.js", "sw-v113.js", "sw-v114.js", "sw-v116.js", "sw-v129.js", "sw-v130.js", "sw-v131.js", "sw-v134.js", "sw-v135.js", "sw-v136.js", "sw-v137.js", "sw-v138.js", "sw-v139.js", "matrix-app.js", "matrix-ios-live.js", "matrix-faith-companion.js", "matrix-exam-studio.js", "matrix-exam-studio-v21.js", "matrix-study-planner.js", "matrix-daily-quests.js", "matrix-exam-id.js", "sw-v158.js"]) {
  if (files[path]) syntaxCheck(files[path], path);
}

for (const path of ["index.html"]) {
  const html = files[path];
  if (!html) continue;
  requireText(/<!doctype html>/i.test(html), `${path} is missing its HTML doctype`);
  requireText(html.includes('<script src="./matrix-app.js"></script>'), "The main application must load as a standalone runtime asset");
  requireText(/<html\b[^>]*lang=/i.test(html), `${path} is missing a document language`);

  // Inspect document markup only; generated HTML strings inside scripts may reuse IDs safely.
  const staticMarkup = html
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<style\b[\s\S]*?<\/style\s*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");
  const ids = [...staticMarkup.matchAll(/\bid=["']([^"']+)["']/gi)].map((match) => match[1]);
  const seenIds = new Set();
  for (const id of ids) {
    if (seenIds.has(id)) errors.push(`Duplicate static HTML id in ${path}: ${id}`);
    seenIds.add(id);
  }
  for (const anchor of staticMarkup.matchAll(/<a\b[^>]*>/gi)) {
    const tag = anchor[0];
    if (/\btarget=["']_blank["']/i.test(tag) && !/\brel=["'][^"']*noopener/i.test(tag)) {
      errors.push(`External target=_blank link must use rel=noopener in ${path}`);
    }
  }

  const blocks = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
  for (let index = 0; index < blocks.length; index += 1) {
    const attributes = blocks[index][1] || "";
    const source = blocks[index][2] || "";
    if (/\bsrc\s*=/.test(attributes) || !source.trim()) continue;
    const type = attributes.match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
    if (type && !["text/javascript", "application/javascript", "module"].includes(type)) continue;
    syntaxCheck(source, `${path} inline script #${index + 1}`);
  }

  for (const match of html.matchAll(/\b(?:src|href)\s*=\s*["']((?:\.\/|\.\.\/)[^"'\s]*)["']/gi)) {
    const raw = match[1].split(/[?#]/, 1)[0];
    if (!raw) continue;
    const target = resolve(root, raw);
    const relativeTarget = relative(root, target);
    if (relativeTarget.startsWith("..")) {
      errors.push(`Local asset escapes the project root in ${path}: ${raw}`);
      continue;
    }
    checks += 1;
    if (!existsSync(target)) errors.push(`Missing local asset referenced by ${path}: ${raw}`);
  }
}

let manifest = {};
try {
  manifest = JSON.parse(files["manifest.webmanifest"]);
  requireText(Boolean(manifest.name && manifest.start_url && manifest.display), "PWA manifest is missing required name/start_url/display fields");
  for (const icon of manifest.icons || []) {
    const path = String(icon.src || "").replace(/^\.\//, "");
    if (!path) continue;
    checks += 1;
    if (!existsSync(resolve(root, path))) errors.push(`PWA icon is missing: ${icon.src}`);
  }
} catch (error) {
  errors.push(`Invalid manifest.webmanifest: ${error.message}`);
}

const examIdClientSource = files["matrix-exam-id.js"];
const examIdLookupFunction = files["supabase/functions/matrix-exam-id-lookup/index.ts"];
const examCommentModerationFunction = files["supabase/functions/matrix-exam-comment-moderation/index.ts"];
const commentKeyReaderStart = examCommentModerationFunction.indexOf("function readKey(");
const commentKeyReaderEnd = examCommentModerationFunction.indexOf("\n}\n\nasync function classifyComment", commentKeyReaderStart);
const commentKeyReader = commentKeyReaderStart >= 0 && commentKeyReaderEnd > commentKeyReaderStart
  ? examCommentModerationFunction.slice(commentKeyReaderStart, commentKeyReaderEnd)
  : "";
requireText(
  examCommentModerationFunction.includes('readKey(["SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEY"], "SUPABASE_PUBLISHABLE_KEYS")') &&
  examCommentModerationFunction.includes('readKey(["SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEY"], "SUPABASE_SECRET_KEYS")') &&
  commentKeyReader.includes('typeof parsed.default === "string" && parsed.default') &&
  commentKeyReader.indexOf('const mapped = Deno.env.get(mapName)') >= 0 &&
  commentKeyReader.indexOf('for (const name of names)') > commentKeyReader.indexOf('const mapped = Deno.env.get(mapName)'),
  "Comment moderation must prefer configured modern Supabase key maps and retain legacy environment fallbacks",
);
const examIdSchemaMigration = files["supabase/migrations/20261210160000_matrix_exam_id_private_lookup.sql"];
requireText(
  !existsSync(resolve(root, "matrix-exam-id-regular.json")) &&
  !existsSync(resolve(root, "matrix-exam-id-affiliation.json")) &&
  !examIdClientSource.includes("matrix-exam-id-regular.json") &&
  !examIdClientSource.includes("matrix-exam-id-affiliation.json"),
  "Student exam ID source data must not be shipped as public static files or downloaded by the browser",
);
requireText(
  examIdClientSource.includes("/functions/v1/matrix-exam-id-lookup") &&
  examIdClientSource.includes("searchRecords(input.value)") &&
  examIdLookupFunction.includes('rpc("matrix_exam_id_search"') &&
  examIdLookupFunction.includes("SUPABASE_SERVICE_ROLE_KEY") &&
  examIdSchemaMigration.includes("private.matrix_exam_id_records") &&
  examIdSchemaMigration.includes("grant execute on function public.matrix_exam_id_search(text[]) to service_role"),
  "Exam ID lookup must use the private server-side table and service-role-only search RPC while preserving the student search UI",
);
requireText(
  files["matrix-app.js"].includes("replace(/[^a-zA-Z0-9_-]+/g,'_')") &&
  (files["matrix-app.js"].includes("file_name:file.name") || files["matrix-app.js"].includes("file_name:item.file.name")),
  "Storage object keys must be ASCII-safe while preserving the original uploaded filename for display",
);

try {
  JSON.parse(files["exam-template.json"]);
  checks += 1;
} catch (error) {
  errors.push(`Invalid exam-template.json: ${error.message}`);
}

const worker = files["wrangler.jsonc"];
requireText(/"name"\s*:\s*"matrix"/.test(worker), "Wrangler Worker name does not match MATRIX production");
requireText(/"directory"\s*:\s*"\."/.test(worker), "Wrangler static assets directory must remain the project root");

const ignore = files[".assetsignore"];
for (const pattern of [
  ".git/**",
  "database/**",
  "supabase/**",
  "wrangler.jsonc",
  ".github/**",
  "MATRIX-FINAL-README.txt",
  "README-GOOGLE-ONLY.txt",
  "sw-v157.js",
]) {
  requireText(ignore.split(/\r?\n/).some((line) => line.trim() === pattern), `.assetsignore must exclude ${pattern}`);
}

const config = files["config.js"];
requireText(
  !/(?:SUPABASE_SERVICE_ROLE_KEY\s*:|sb_secret_[A-Za-z0-9_-]{12,})/i.test(config),
  "A Supabase service-role or secret key must never be shipped in config.js",
);

const indexHtml = files["index.html"];
const appSource = indexHtml + "\n" + files["matrix-app.js"];
requireText(!/matrixSocial|matrix_social|social\.html|MATRIX Social|matrix-username-login|studentUsername|matrix_username|MATRIX MEDIA/i.test(appSource), "Retired Social functionality must not remain in the main app");
requireText(appSource.includes("file.size>50*1024*1024"), "Resource uploads must enforce the 50 MB client-side limit");
requireText(files["supabase/functions/matrix-admin-members/index.ts"].includes('.order("created_at", { ascending: true })\n          .order("id", { ascending: true })\n          .range(page * 1000, page * 1000 + 999)'), "MATRIX admin member pagination must use a stable id tie-breaker");
requireText(files["supabase/migrations/20261205214000_profiles_admin_member_order_index.sql"].includes("profiles (created_at asc, id asc)"), "MATRIX admin member pagination must have a matching composite index");
requireText(files["matrix-app.js"].includes(".not('banned_until','is',null).order('banned_until',{ascending:false}).order('user_id',{ascending:true}).limit(100)"), "MATRIX admin chat restrictions must use deterministic ordering when ban expiry timestamps tie");
requireText(files["matrix-app.js"].includes("async function loadPagedPublicTable(table,columns)") && files["matrix-app.js"].includes(".range(offset,offset+pageSize-1)") && files["matrix-app.js"].includes("let matrixPublicLoadPromise=null"), "Public materials and exams must load in bounded pages without overlapping duplicate loads");
requireText([".eq('exam_id',examId).order('created_at',{ascending:true}).order('id',{ascending:true}).limit(300)",".eq('exam_id',examId).order('created_at',{ascending:true}).order('id',{ascending:true}).range(offset,offset+499)",".order('updated_at',{ascending:false}).order('id',{ascending:true}).limit(200)",".order('created_at',{ascending:true}).order('id',{ascending:true})"].every(fragment=>files["matrix-app.js"].includes(fragment)), "MATRIX comment, support inbox, and message feeds must use deterministic secondary ordering to avoid unstable page boundaries");
requireText(files["supabase/migrations/20261205213000_matrix_chat_restrictions_order_index.sql"].includes("matrix_chat_restrictions (banned_until desc, user_id asc)") && files["supabase/migrations/20261205213000_matrix_chat_restrictions_order_index.sql"].includes("where banned_until is not null"), "MATRIX admin chat restriction ordering must have a matching partial index");
const matrixFeedIndexes=files["supabase/migrations/20261205212500_matrix_feed_order_indexes.sql"];
requireText(["matrix_exam_post_comments (exam_id, created_at asc, id asc)","matrix_support_messages (thread_id, created_at asc, id asc)","matrix_support_threads (deleted_at, updated_at desc, id asc)","matrix_student_favorites (user_id, created_at desc, material_id asc)"].every(fragment=>matrixFeedIndexes.includes(fragment)), "MATRIX feed ordering indexes must cover comments, support messages, support inbox, and student favorites");
requireText(files["_headers"].includes("Cache-Control: no-store, no-cache, must-revalidate") && files["_headers"].includes("max-age=0, must-revalidate"), "HTML must revalidate while static JS/CSS assets revalidate so updates appear immediately");
requireText(appSource.includes("studentCapIcon") && appSource.includes("adminLaptopIcon") && appSource.includes("menu-login-icon"), "Role-aware student/admin account icons are missing");
requireText(!appSource.includes("</details></button>"), "Invalid nested menu closing tag detected");
requireText(appSource.includes('role="navigation" aria-label="قائمة MATRIX الجانبية"'), "MATRIX side drawer must expose a labeled navigation landmark");
requireText(
  appSource.includes("const adminSession=Boolean(currentUser&&isAdmin&&currentRole==='admin')") &&
  appSource.includes("membersButton.hidden=!adminSession") &&
  appSource.includes("membersButton.style.setProperty('display',adminSession?'flex':'none','important')") &&
  appSource.includes("membersButton.setAttribute('aria-hidden',String(!adminSession))") &&
  appSource.includes("membersButton.tabIndex=adminSession?0:-1"),
  "The all-members menu entry must be hidden and removed from keyboard navigation for every non-admin session",
);
requireText(
  appSource.includes("if(membersOverlay?.classList.contains('show'))closeMatrixMembers();") &&
  appSource.includes("matrixMembersCache=[];") &&
  appSource.includes(".matrix-members-menu-button[hidden]{display:none!important}") &&
  appSource.includes("if(!ensureAdmin())return;") && appSource.includes("showMatrixOverlay('matrixMembersOverlay')"),
  "Non-admin transitions must close and clear the members panel, and opening it must remain admin-guarded",
);

// Keep the public support flow honest and aligned with the verified manual InstaPay path.
const supportAmountInput = appSource.match(/<input[^>]*id="matrixSupportCustomAmount"[^>]*>/)?.[0] ?? "";
requireText(
  appSource.includes("const amounts=[[30,'0.55'],[35,'0.64'],[50,'0.92'],[100,'1.84'],[200,'3.68'],[500,'9.19'],[1000,'18.38']]") &&
  supportAmountInput.includes('min="30"') &&
  !supportAmountInput.includes("max=") &&
  appSource.includes("Or enter any amount you choose (EGP 30 or more)") &&
  appSource.includes("أو اكتب أي مبلغ تختاره (30 جنيه أو أكثر)") &&
  appSource.includes("function matrixSupportAmountLabel(value)") &&
  appSource.includes("Number.isSafeInteger(value)||value<30") &&
  appSource.includes("MATRIX_SUPPORT_USD_RATE") &&
  appSource.includes("(en?'Support MATRIX':'ادعم MATRIX')") &&
  appSource.includes("matrix-support-styles"),
  "Support must show all seven student-friendly presets in both languages, enforce a 30 EGP minimum, allow open-ended custom whole EGP amounts, and use the responsive support layout",
);
requireText(
  appSource.includes("01028068881") &&
  appSource.includes("function copySupportNumber()") &&
  appSource.includes("navigator.clipboard.writeText('01028068881')") &&
  appSource.includes("سامي أنور") &&
  appSource.includes("اسم المستفيد") &&
  appSource.includes("Beneficiary:"),
  "Support must retain the approved InstaPay number, recipient name, Arabic and English beneficiary copy, and copy action",
);
requireText(
  appSource.includes("التحويل يدوي وليس دفعًا إلكترونيًا تلقائيًا") &&
  !/samyanwerhsap@instapay|@instapay/i.test(appSource) &&
  !/Visa|Mastercard|Paymob/i.test(appSource),
  "Support must disclose manual transfer honestly, keep the private IPA hidden, and never advertise an unconfigured card gateway",
);

const databaseTypes = files["supabase/database.types.ts"];
for (const table of ["profiles", "materials", "exams", "exam_attempts", "matrix_support_threads", "matrix_support_messages", "matrix_material_metrics"]) {
  requireText(databaseTypes.includes(`      ${table}: {`), `Generated Supabase database types are missing table: ${table}`);
}
requireText(
  databaseTypes.includes("export type Database =") && databaseTypes.includes("export type Tables<"),
  "Generated Supabase database types must export the Database schema and table helpers",
);

const visitorReadGrantMigration = files["supabase/migrations/20261202015617_matrix_grant_service_role_visitor_read.sql"];
const supportThreadDeleteMigration = files["supabase/migrations/20261202022624_matrix_restrict_direct_support_thread_delete_to_owner.sql"];
requireText(
  supportThreadDeleteMigration.includes("revoke delete on table public.matrix_support_threads from authenticated") &&
  supportThreadDeleteMigration.includes("drop policy if exists matrix_support_threads_delete_admin on public.matrix_support_threads"),
  "Direct authenticated support-thread deletion must be revoked so permanent deletion cannot bypass the primary-owner RPC",
);
const materialReadGrantMigration = files["supabase/migrations/20261202021323_matrix_grant_service_role_select_materials.sql"];
requireText(
  materialReadGrantMigration.includes("grant select on table public.materials to service_role") &&
  ![" to public;", " to anon;", " to authenticated;"].some((grant) => materialReadGrantMigration.toLowerCase().includes(grant)),
  "Material metadata must be readable by trusted server-side functions without opening direct client reads",
);
requireText(
  visitorReadGrantMigration.includes("grant select on table public.matrix_site_visitors to service_role") &&
  ![" to public;", " to anon;", " to authenticated;"].some((grant) => visitorReadGrantMigration.toLowerCase().includes(grant)),
  "Visitor aggregates must be readable only by trusted server-side service_role functions",
);

const supabaseConfig = files["supabase/config.toml"];
for (const [name, expected] of [["matrix-admin-students", "true"], ["matrix-admin-members", "true"], ["matrix-assistant", "true"], ["matrix-exams", "false"], ["matrix-exam-comment-moderation", "true"], ["matrix-daily-quests", "true"], ["matrix-exam-id-lookup", "false"]]) {
  requireText(supabaseConfig.includes(`[functions.${name}]\nverify_jwt = ${expected}`), `Incorrect or missing verify_jwt setting for ${name}`);
}

const siteVisitsFunction = files["supabase/functions/matrix-site-visits/index.ts"];
const materialEventsFunction = files["supabase/functions/matrix-material-events/index.ts"];
requireText(
  siteVisitsFunction.includes("rateLimited(req,60)") &&
  materialEventsFunction.includes("rateLimited(req,60)") &&
  siteVisitsFunction.includes('return json({error:"Unable to record visit"},500);') &&
  materialEventsFunction.includes('return json({error:"Unable to record material event"},500);') &&
  !siteVisitsFunction.includes("error instanceof Error?error.message") &&
  !materialEventsFunction.includes("error instanceof Error?error.message"),
  "Public telemetry endpoints must retain their per-isolate abuse guard and must not expose raw internal errors",
);

const examFunction = files["supabase/functions/matrix-exams/index.ts"];
requireText(examFunction.includes("auth.getUser(token)") && examFunction.includes("token!==pub") && examFunction.includes("matrix_member_presence") && examFunction.includes("exam_attempts") && examFunction.includes("q.answerIndex") && examFunction.includes("sanitizeQuestion"), "Exam delivery must validate sessions, grade on the server, and save authenticated attempts without exposing answer keys");

requireText(
  appSource.includes('id="matrixLeaderboardMenuButton"') &&
  appSource.includes("function openMatrixLeaderboard()") &&
  appSource.includes("async function loadMatrixLeaderboard") &&
  appSource.includes("target.closest('#matrixLeaderboardMenuButton')") &&
  appSource.includes("event.stopImmediatePropagation()") &&
  appSource.includes("},true);") &&
  examFunction.includes('if(action==="leaderboard")') &&
  examFunction.includes('.eq("attempt_type","full")') &&
  examFunction.includes("show_results_immediately") &&
  examFunction.includes("is_current_user"),
  "Leaderboard menu, capture-phase click routing, and authenticated server ranking must remain connected",
);

const examCommentFkMigration = files["supabase/migrations/20261205171743_matrix_exam_comment_fk_indexes.sql"];
for (const indexName of [
  "matrix_exam_comment_bans_created_by_idx",
  "matrix_exam_comment_moderation_log_comment_id_idx",
  "matrix_exam_post_comment_reactions_user_id_idx",
  "matrix_exam_post_comments_parent_id_idx",
  "matrix_exam_post_comments_user_id_idx",
  "matrix_exam_post_reactions_user_id_idx",
  "matrix_exam_post_shares_user_id_idx",
]) {
  requireText(examCommentFkMigration.includes(indexName), `Exam discussion foreign-key index migration is missing ${indexName}`);
}
const commentModerationFunction = files["supabase/functions/matrix-exam-comment-moderation/index.ts"];
const commentModerationMigration = files["supabase/migrations/20261205172315_matrix_secure_exam_comment_moderation.sql"];
requireText(
  commentModerationFunction.includes("payload.action==='admin_moderate'") &&
  commentModerationFunction.includes("if(!admin)") &&
  commentModerationFunction.includes("matrix_admin_moderate_exam_comment") &&
  appSource.includes("moderation_action:'approve'") &&
  appSource.includes("moderation_action:'ban'") &&
  !appSource.includes("db.rpc('matrix_admin_review_exam_comment'") &&
  !appSource.includes("db.rpc('matrix_admin_ban_exam_comment_author'") &&
  commentModerationMigration.includes("revoke all on function public.matrix_admin_review_exam_comment") &&
  commentModerationMigration.includes("revoke all on function public.matrix_admin_ban_exam_comment_author") &&
  commentModerationMigration.includes("to service_role"),
  "Exam comment moderation must use an authenticated admin Edge Function and service-role-only database action",
);
const examIdLookupRateLimitSource = files["supabase/functions/matrix-exam-id-lookup/index.ts"];
requireText(
  examIdLookupRateLimitSource.includes('|| "unknown";') &&
  examIdLookupRateLimitSource.includes("if (!allowed(ip))") &&
  !examIdLookupRateLimitSource.includes("if (ip && !allowed(ip))"),
  "Exam ID lookup must apply its rate limit even when forwarded client IP headers are absent",
);

const dailyQuestFunction = files["supabase/functions/matrix-daily-quests/index.ts"];
requireText(
  dailyQuestFunction.includes('.eq("id", payload.notification_id).eq("user_id", user.id).is("read_at", null)'),
  "MATRIX notification mark-read must be idempotent and preserve the original read timestamp",
);


const dailyQuestUnreadIndex = files["supabase/migrations/20261205202000_matrix_daily_quest_unread_index.sql"];
requireText(
  dailyQuestUnreadIndex.includes("matrix_daily_quest_notifications_unread_user_idx") &&
  dailyQuestFunction.includes('.select("id", { count: "exact", head: true }).eq("user_id", user.id).is("read_at", null)') &&
  dailyQuestFunction.includes("unread_notifications: unreadResult.count || 0") &&
  files["matrix-daily-quests.js"].includes("function unreadNotificationCount(data)") &&
  files["matrix-daily-quests.js"].includes("setBadge(unreadNotificationCount(data))"),
  "MATRIX unread notification badges must use the full unread count, not only the latest 50 displayed rows",
);


requireText(
  dailyQuestFunction.includes('.select("id,title,body,created_at,read_at")') &&
  !dailyQuestFunction.includes('.select("id,quest_id,notification_type,title,body,payload,created_at,read_at")'),
  "MATRIX notification responses must expose only fields rendered by the student notification UI",
);


requireText(
  dailyQuestFunction.includes("const totals: Record<string, any> = {};") &&
  dailyQuestFunction.includes("for (const row of page)") &&
  !dailyQuestFunction.includes("ledger.push(...page)") &&
  !dailyQuestFunction.includes("const ledger: Array<{ user_id: string; points: number; xp: number }>"),
  "MATRIX daily quest leaderboard must aggregate each page in place instead of retaining the full ledger in memory",
);


requireText(
  dailyQuestFunction.includes('.order("created_at", { ascending: false }).order("id", { ascending: true }).limit(51)') &&
  dailyQuestFunction.includes("notificationRowsRaw.length > 50") &&
  dailyQuestFunction.includes("notifications_limited: notificationsLimited") &&
  files["matrix-daily-quests.js"].includes("state.data?.notifications_limited") &&
  files["matrix-daily-quests.js"].includes("أحدث 50 إشعارًا فقط"),
  "MATRIX notification history must disclose when older notifications are outside the latest-50 window",
);


requireText(
  dailyQuestFunction.includes("function validDateText(value: string)") &&
  dailyQuestFunction.includes("date.toISOString().slice(0, 10) === value") &&
  dailyQuestFunction.includes("if (from > to) return json") &&
  dailyQuestFunction.includes("صيغة التاريخ غير صالحة."),
  "MATRIX daily quest admin reports must reject invalid calendar dates and reversed date ranges",
);


requireText(
  dailyQuestFunction.includes("b.points - a.points || b.xp - a.xp || b.quests - a.quests") &&
  dailyQuestFunction.includes("(a.handle < b.handle ? -1 : a.handle > b.handle ? 1 : 0)"),
  "MATRIX daily quest leaderboard ties must resolve by completed quests and a stable handle order",
);


requireText(
  dailyQuestFunction.includes('.order("level", { ascending: true }).order("quest_date", { ascending: false }).order("id", { ascending: true })'),
  "MATRIX published daily quests must use a deterministic newest-date-first order within each level",
);





const dailyQuestClient = files["matrix-daily-quests.js"];
requireText(
  dailyQuestFunction.includes('.order("started_at", { ascending: false }).order("id", { ascending: true }).limit(1001)') &&
  dailyQuestFunction.includes("reportRows.slice(0, 1000)") &&
  dailyQuestFunction.includes("const limited = reportRows.length > 1000") &&
  dailyQuestFunction.includes("reports, limited") &&
  dailyQuestClient.includes("if (data.limited)") &&
  dailyQuestClient.includes("role=\"status\""),
  "MATRIX daily quest admin reports must use stable capped results and clearly disclose truncation",
);

const dailyQuestSchema = files["supabase/migrations/20261205172901_matrix_daily_quest_engine.sql"];
const dailyQuestFkIndexes = files["supabase/migrations/20261205184500_matrix_daily_quest_fk_indexes.sql"];
requireText(
  dailyQuestFkIndexes.includes("matrix_daily_quest_notifications_quest_id_idx") &&
  dailyQuestFkIndexes.includes("matrix_daily_quest_questions_source_exam_id_idx") &&
  dailyQuestFkIndexes.includes("matrix_daily_quests_created_by_idx") &&
  dailyQuestFkIndexes.includes("matrix_quest_point_ledger_quest_id_idx") &&
  dailyQuestFkIndexes.includes("matrix_quest_point_ledger_user_id_idx"),
  "MATRIX daily quest foreign keys must have covering indexes",
);


const dailyQuestGuards = files["supabase/migrations/20261205173055_matrix_daily_quest_notifications_and_guards.sql"];
requireText(
  dailyQuestClient.includes("const fresh = unread.find") &&
  dailyQuestClient.includes("seen.add(fresh.id)") &&
  !dailyQuestClient.includes("unread.forEach(function (x) { seen.add(x.id); })") &&
  dailyQuestFunction.includes('auth.getUser(token)') &&
  dailyQuestFunction.includes('action === "submit"') &&
  dailyQuestFunction.includes('action === "leaderboard"') &&
  dailyQuestFunction.includes('action === "admin_reports"') &&
  dailyQuestFunction.includes('sanitizeQuestions') &&
  dailyQuestFunction.includes('matrix_admin_generate_daily_quests') &&
  dailyQuestFunction.includes('matrix_finalize_daily_quest_attempt') &&
  dailyQuestFunction.includes('matrix_member_presence') &&
  dailyQuestSchema.includes("private.matrix_generate_daily_quests") &&
  dailyQuestSchema.includes("cron.schedule") &&
  dailyQuestSchema.includes("matrix_daily_quest_questions") &&
  dailyQuestGuards.includes("matrix_daily_quest_notifications_user_quest_type_uidx") &&
  dailyQuestGuards.includes("matrix_daily_quest_notify_students") &&
  files["supabase/migrations/20261205173550_matrix_daily_quest_publish_after_questions.sql"].includes("after update of status") &&
  files["supabase/migrations/20261205173611_matrix_daily_quest_require_all_exam_sources.sql"].includes("v_source_count<>v_exam_count") &&
  files["supabase/migrations/20261205173706_matrix_daily_quest_atomic_scoring.sql"].includes("on conflict(attempt_id) do nothing"),
  "Daily quests must use authenticated server-side scoring, private answer storage, scheduled source-backed generation, and persistent notifications",
);
const visitorEventFunction = files["supabase/functions/matrix-site-visits/index.ts"];
const visitorRestrictionMigration = files["supabase/migrations/20261202015137_matrix_restrict_visitor_tracking.sql"];
requireText(
  files["supabase/config.toml"].includes("[functions.matrix-site-visits]\nverify_jwt = false") &&
  visitorEventFunction.includes("matrix_track_site_visit") &&
  visitorRestrictionMigration.includes("revoke execute on function public.matrix_track_site_visit(uuid) from public, anon, authenticated") &&
  visitorRestrictionMigration.includes("grant execute on function public.matrix_track_site_visit(uuid) to service_role") &&
  appSource.includes("matrix-site-visits") &&
  !appSource.includes("rpc('matrix_track_site_visit'"),
  "Visitor tracking must be mediated by an Edge Function and the SECURITY DEFINER RPC must be service-only",
);
const materialEventFunction = files["supabase/functions/matrix-material-events/index.ts"];
const materialMetricsMigration = files["supabase/migrations/20261202014750_matrix_material_metrics.sql"];
requireText(
  materialEventFunction.includes("readSmallJson(req)") &&
  materialEventFunction.includes("maxBytes=2048") &&
  visitorEventFunction.includes("readSmallJson(req)") &&
  visitorEventFunction.includes("maxBytes=2048") &&
  materialEventFunction.includes("status:413") &&
  visitorEventFunction.includes("status:413") &&
  files["supabase/config.toml"].includes("[functions.matrix-material-events]\nverify_jwt = false") &&
  materialEventFunction.includes("matrix_material_metric_events") &&
  materialEventFunction.includes("visitor_id") &&
  materialMetricsMigration.includes("revoke all on table public.matrix_material_metrics from public, anon, authenticated") &&
  materialMetricsMigration.includes("matrix_material_metric_events") &&
  materialMetricsMigration.includes("as " + String.fromCharCode(36, 36)) &&
  !materialMetricsMigration.toLowerCase().includes("security definer") &&
  materialMetricsMigration.includes("create trigger matrix_material_metric_inserted") &&
  materialEventFunction.includes(".upsert(") &&
  materialEventFunction.includes("onConflict:") &&
  materialMetricsMigration.includes("revoke all on function public.matrix_material_metric_after_insert() from public, anon, authenticated") &&
  appSource.includes("matrix-material-events") &&
  appSource.includes("matrixSortOrder") &&
  appSource.includes("endOtherMatrixSessions") &&
  examFunction.includes("matrix_material_metrics") &&
  appSource.includes("أكثر الملفات مشاهدة وتحميلًا"),
  "Material analytics must use server-side counters, keep metric tables private, and expose aggregates only in the admin dashboard",
);
// Batch 2 abuse guards: public endpoints are rate-limited and never leak internal error text;
// the duplicate Exam Studio copy stays unpublished and byte-identical to the loaded v21 file.
requireText(
  materialEventFunction.includes("rateLimited(req,60)") &&
  visitorEventFunction.includes("rateLimited(req,60)") &&
  examFunction.includes("rateLimited(req,180)") &&
  examFunction.includes("rateLimited(req,20,aiRequestWindow)") &&
  materialEventFunction.includes('json({error:"Too many requests"},429)') &&
  !materialEventFunction.includes("error instanceof Error?error.message") &&
  !visitorEventFunction.includes("error instanceof Error?error.message") &&
  !examFunction.includes('error:error instanceof Error?error.message:"حدث خطأ أثناء معالجة الامتحان."') &&
  files[".assetsignore"].split(/\r?\n/).includes("matrix-exam-studio.js") &&
  files["matrix-exam-studio.js"] === files["matrix-exam-studio-v21.js"] &&
  appSource.includes('data-lazy-src="./matrix-exam-studio-v21.js"'),
  "Batch 2 abuse guards: public Edge Functions must stay rate-limited with generic errors, and the duplicate Exam Studio file must stay unpublished and identical",
);
const examProtectionMigration = files["supabase/migrations/20261202015140_matrix_protect_exam_answer_keys.sql"];
requireText(examProtectionMigration.includes("revoke select on table public.exams from anon, authenticated") && examProtectionMigration.includes("grant select (id, title, subject, question_count") && examProtectionMigration.includes("to anon, authenticated"), "The final rollout stage must revoke broad exam reads and restore only safe metadata columns");
const examMigration = files["supabase/migrations/20261202014747_matrix_exam_attempts.sql"];
requireText(!examMigration.includes("revoke select on table public.exams from anon, authenticated") && examMigration.includes("grant select on table public.exams to service_role") && examMigration.includes("grant select, insert on table public.exam_attempts to service_role") && examMigration.includes("alter table public.exam_attempts enable row level security") && examMigration.includes("exam_attempts_read_own") && examMigration.includes("exam_attempts_admin_read"), "Exam attempt history must be protected by owner/admin RLS, with service-role-only writes");
requireText(appSource.includes("question_count") && appSource.includes("functions.invoke('matrix-exams'") && appSource.includes("loadExamHistory()") && !appSource.includes("select('id,title,subject,questions"), "The browser must load exam questions through the server and expose a student attempt-history view");

requireText(appSource.includes("renderContent();if(isAdmin){await renderManage();}") && appSource.includes("currentUser&&matrixPresenceVerified?"), "Student exam history must refresh after login and remain hidden until the account session is verified");
requireText(
  appSource.includes("isPrimaryAdminUser()&&(assistantTrashMode||assistantHistoryMode)") &&
  appSource.includes("const trash=assistantTrashMode?") &&
  appSource.includes("isPrimaryAdminUser()?") &&
  appSource.includes("permanentlyDeleteAssistantThread") &&
  appSource.includes("if(!ensureAdmin()||!isPrimaryAdminUser()||(!assistantTrashMode&&!assistantHistoryMode))return;") &&
  appSource.includes("async function permanentlyDeleteAssistantThread(id){if(!ensureAdmin()||!isPrimaryAdminUser()"),
  "Permanent support-conversation deletion must remain owner-only in the UI and action handlers",
);
const temporaryBanMemberFunction = files["supabase/functions/matrix-admin-members/index.ts"];
requireText(
  temporaryBanMemberFunction.includes("const PRIMARY_ADMIN_ID") &&
  temporaryBanMemberFunction.includes("Only the primary owner can change administrator roles.") &&
  temporaryBanMemberFunction.includes("targetId === PRIMARY_ADMIN_ID") &&
  temporaryBanMemberFunction.includes("requesterProfile?.role !== \"admin\""),
  "Member management must authenticate admins, protect the primary owner, and reserve role changes for the primary owner",
);
const memberMigration = files["database/20261201_matrix_member_directory_and_controls.sql"];
for (const fragment of [
  "create table if not exists public.matrix_site_visitors",
  "alter table public.matrix_site_visitors enable row level security",
  "create or replace function public.matrix_track_site_visit",
  "create or replace function public.matrix_member_presence",
  "force_logout_at",
  "is_banned",
]) {
  requireText(memberMigration.includes(fragment), `Member directory migration is missing required security/presence element: ${fragment}`);
}
requireText(
  appSource.includes("matrixMembersMenuButton") &&
  appSource.includes("matrixMembersOverlay") &&
  appSource.includes("matrix-admin-members") &&
  appSource.includes("matrix-site-visits") &&
  appSource.includes("openMatrixGuardian"),
  "Member directory, visitor tracking, and Guardian UI must remain wired into MATRIX",
);
requireText(
  temporaryBanMemberFunction.includes('authClient.rpc("matrix_member_presence")') &&
  files["supabase/functions/matrix-admin-students/index.ts"].includes('authClient.rpc("matrix_member_presence")') &&
  files["supabase/functions/matrix-assistant/index.ts"].includes('db.rpc("matrix_member_presence")'),
  "Every authenticated backend entry point must reject banned, invalid, or force-logged-out sessions",
);
const presenceErrorBlock = appSource.match(/if\s*\(presenceError\)\s*\{([\s\S]*?)\}\s*else if/);
requireText(
  Boolean(presenceErrorBlock) &&
  !/auth\.signOut\s*\(/.test(presenceErrorBlock?.[1] || "") &&
  (presenceErrorBlock?.[1] || "").includes("ستظل جلسة الدخول محفوظة") &&
  appSource.includes("isAdmin=data.role==='admin'&&matrixPresenceVerified"),
  "A temporary presence-check failure must preserve the authenticated session while keeping admin access closed",
);
requireText(
  appSource.includes("const matrixAuthRestoreTasks=new Map()") &&
  appSource.includes("if(existing)return existing") &&
  appSource.includes("if(!db||!currentUser||!currentRole") &&
  appSource.includes("matrixPresenceTimer=setInterval(matrixPresencePing,25000)") &&
  appSource.includes("presence.banned||presence.force_logout||presence.profile_missing"),
  "Session restoration must be deduplicated, heartbeat must not race initialization, and explicit security revocations must still sign out");
requireText(appSource.includes("matrixPresencePingInFlight") && appSource.includes("document.visibilityState==='hidden'") && appSource.includes("stopMatrixPresenceHeartbeat();stopMatrixMembersRefreshTimer();return;") && appSource.includes("void matrixPresencePing();schedule();"), "Presence heartbeats must pause in hidden tabs, resume on return, and prevent overlapping checks");
requireText(appSource.includes("document.visibilityState==='visible'&&db&&currentUser&&currentRole&&!matrixPresenceTimer"), "Presence scheduling must not restart polling after sign-out or without an active session");
requireText(appSource.includes("if(document.visibilityState==='hidden')return;loadMatrixMembers(true);"), "Admin member polling must skip background-tab network requests");
requireText(appSource.includes("currentRole==='admin'&&membersOverlay?.classList.contains('show')){void loadMatrixMembers(true);startMatrixMembersRefreshTimer();}"), "The admin member list must refresh promptly when its open overlay becomes visible again");
requireText(appSource.includes("let matrixMembersLoadInFlight=false") && appSource.includes("if(!ensureAdmin()||matrixMembersLoadInFlight)return;"), "Admin member list requests must be deduplicated to prevent overlapping refreshes");
requireText(appSource.includes("wrap.setAttribute('aria-busy','true')") && appSource.includes("wrap.setAttribute('aria-busy','false')"), "The admin member list must expose its loading state to assistive technology");
requireText(appSource.includes("if(overlay?.classList.contains('show'))renderMatrixMembers(data)"), "Late member-list responses must not repaint a closed administration overlay");
requireText(appSource.includes("function startCountdownTicker()") && appSource.includes("document.visibilityState==='hidden'") && appSource.includes("clearInterval(countdownTimer)"), "The countdown ticker must stop its one-second timer while the app is hidden");
requireText(appSource.includes("tick();start();") && appSource.includes("window.matrixCountdownVisibilityBound=true"), "The countdown must refresh immediately and resume when the app returns to the foreground");
requireText(appSource.includes("function stopMatrixMembersRefreshTimer()") && appSource.includes("clearInterval(matrixMembersRefreshTimer);matrixMembersRefreshTimer=null"), "Admin member polling must cancel its timer when the app is backgrounded or the overlay closes");
requireText(appSource.includes("function startMatrixMembersRefreshTimer()") && appSource.includes("document.visibilityState!=='visible'||!overlay?.classList.contains('show')") && appSource.includes("startMatrixMembersRefreshTimer();"), "Admin member polling must restart only while the admin overlay is visible");
requireText(appSource.includes("MATRIX_RESOURCE_COUNT_LIMIT=300") && appSource.includes("Object.keys(all)") && appSource.includes("MATRIX_UUID_PATTERN.test(materialId)") && appSource.includes("['views','downloads'].includes(kind)"), "Local material counters must validate identifiers and metrics and remain bounded to 300 recent resources");
requireText(appSource.includes("file.size>8*1024*1024") && appSource.includes("function cleanExamPath(path)") && appSource.includes("decodeURIComponent(part)") && appSource.includes("part==='..'") && appSource.includes("archivePaths.has(key)"), "Exam imports must bound JSON size and reject encoded traversal, unsafe ZIP paths, and duplicate archive entries");

requireText(
  appSource.includes("hour12:true") &&
  appSource.includes("function goHome()") &&
  appSource.includes("window.addEventListener('popstate'"),
  "12-hour clock and browser-back navigation must remain implemented",
);
requireText(
  appSource.includes("tel:01000194770") &&
  appSource.includes("01069550974") &&
  appSource.includes("Dragon"),
  "MATRIX contact and suggestion actions must retain their separate owner and WhatsApp details",
);

const assistantFunction = files["supabase/functions/matrix-assistant/index.ts"];
const examStudioGrant = files["supabase/migrations/20261203064457_matrix_grant_exam_studio_insert_exams.sql"];
const supportMessageLimit = files["supabase/migrations/20261203064514_matrix_expand_support_message_limit_to_6000.sql"];
requireText(
  assistantFunction.includes("Array.from(storedMessage).length>6000") &&
  assistantFunction.includes("function fitSupportMessageBody(value:unknown):string") &&
  assistantFunction.includes("body:safeAutomatedReply") &&
  assistantFunction.includes("reply:safeAutomatedReply"),
  "MATRIX assistant messages must fit the database limit before both persistence and response",
);
requireText(
  examStudioGrant.toLowerCase().includes("grant insert on table public.exams to service_role") &&
  supportMessageLimit.includes("char_length(body) <= 6000"),
  "Exam publishing service permissions and assistant message-size constraints must match their server workflows",
);

const headerRules = files["_headers"];
for (const header of [
  "Strict-Transport-Security:",
  "X-Content-Type-Options: nosniff",
  "X-Frame-Options: SAMEORIGIN",
  "Referrer-Policy:",
  "Permissions-Policy:",
  "microphone=(self)",
]) {
  requireText(headerRules.includes(header), `Missing baseline HTTP security header: ${header}`);
}

const leaderboardIndexMigration = files["supabase/migrations/20261205180000_matrix_leaderboard_pagination_indexes.sql"];
requireText(
  leaderboardIndexMigration.includes("exam_attempts_full_leaderboard_order_idx") &&
  leaderboardIndexMigration.includes("matrix_quest_point_ledger_created_id_idx") &&
  leaderboardIndexMigration.includes("where attempt_type = 'full'"),
  "MATRIX leaderboard pagination must have matching ordered indexes",
);

const examFunctionSource = files["supabase/functions/matrix-exams/index.ts"];
const examFeedbackGrantMigration = files["supabase/migrations/20261205194000_matrix_exam_feedback_column_grant.sql"];
requireText(
  examFeedbackGrantMigration.includes("grant update (ai_feedback) on table public.exam_attempts to service_role") &&
  examFunctionSource.includes('.from("exam_attempts").update({ai_feedback:feedback})'),
  "MATRIX exam feedback persistence must have only the required service-role column update grant",
);


requireText(
  examFunctionSource.includes("history_limit_reached=limited&&offset>=50000") &&
  examFunctionSource.includes("has_more:limited&&!history_limit_reached") &&
  appSource.includes("data?.history_limit_reached") &&
  appSource.includes("matrixExamHistoryLimitNotice") &&
  appSource.includes("تم الوصول إلى الحد الآمن لعرض سجل المحاولات"),
  "MATRIX exam history must disclose its maximum safe pagination boundary instead of returning an unusable next-page action",
);


requireText(
  examFunctionSource.includes("const bestByStudent=new Map<string,Map<string,number>>();") &&
  examFunctionSource.includes("for(const row of batch)") &&
  !examFunctionSource.includes("rows.push(...batch)") &&
  !examFunctionSource.includes("const rows: Array<{user_id:string;exam_id:string;percentage:number;exams:unknown}>"),
  "MATRIX exam leaderboard must aggregate each page in place instead of buffering all attempts in memory",
);


requireText(
  examFunctionSource.includes('.select("user_id,exam_id,percentage,exams(show_results_immediately)")') &&
  !examFunctionSource.includes('.select("user_id,exam_id,attempt_type,percentage,exams(show_results_immediately)")') &&
  dailyQuestFunction.includes('.select("user_id,points,xp")') &&
  !dailyQuestFunction.includes('.select("user_id,points,xp,created_at")'),
  "MATRIX leaderboards must avoid selecting fields used only for server-side ordering or already guaranteed by filters",
);


requireText(
  examFunctionSource.includes('ai_feedback:row.ai_feedback&&typeof row.ai_feedback.summary==="string"?{summary:row.ai_feedback.summary}:null') &&
  !examFunctionSource.includes("ai_feedback:row.ai_feedback}"),
  "MATRIX exam history must return only the AI feedback summary currently used by the student UI",
);


const examAttemptCountIndexMigration = files["supabase/migrations/20261205195000_matrix_exam_attempt_count_index.sql"];
requireText(
  examAttemptCountIndexMigration.includes("exam_attempts_full_exam_user_count_idx") &&
  examAttemptCountIndexMigration.includes("(exam_id, user_id)") && examAttemptCountIndexMigration.includes("where attempt_type = 'full'") &&
  examFunctionSource.includes('.eq("exam_id",id).eq("user_id",user!.id).eq("attempt_type","full")'),
  "MATRIX exam attempt-limit checks must have a matching composite lookup index",
);


const examHistoryIndexMigration = files["supabase/migrations/20261205193000_matrix_exam_history_order_index.sql"];
requireText(
  examHistoryIndexMigration.includes("exam_attempts_user_history_order_idx") &&
  examFunctionSource.includes('.eq("user_id",user.id).order("submitted_at",{ascending:false}).order("id",{ascending:true}).range(offset,offset+100)') &&
  examFunctionSource.includes("historyRows.slice(0,100)") &&
  examFunctionSource.includes("return json({attempts,limited,has_more:limited&&!history_limit_reached,history_limit_reached,next_offset:limited&&!history_limit_reached?offset+attempts.length:null})") &&
  appSource.includes("function loadExamHistoryMore(offset)") && appSource.includes("تحميل محاولات أقدم") && appSource.includes("insertAdjacentHTML") &&
  appSource.includes("matrix-hub-footnote") && files["matrix-modern.css"].includes(".matrix-hub-footnote") &&
  appSource.includes("Boolean(data?.has_more)"),
  "MATRIX student exam history must disclose when its latest-100 view is truncated",
);


requireText(
  examFunctionSource.includes(".limit(5001)") &&
  examFunctionSource.includes(".limit(1001)") &&
  examFunctionSource.includes("attemptsRaw.length>5000") &&
  examFunctionSource.includes("materialRowsRaw.length>1000") &&
  examFunctionSource.includes("visitorsRaw.length>5000") &&
  examFunctionSource.includes("limited:attemptsLimited||visitorsLimited||materialLimited"),
  "MATRIX admin analytics must detect truncation with one-row lookahead instead of flagging exact-cap datasets",
);


requireText(
  examFunctionSource.includes('if(action==="history")') &&
  examFunctionSource.includes('.eq("user_id",user.id).order("submitted_at",{ascending:false}).order("id",{ascending:true}).range(offset,offset+100)'),
  "MATRIX exam history must use a deterministic tie-breaker for equal submission timestamps",
);


const adminAnalyticsIndexMigration = files["supabase/migrations/20261205183000_matrix_admin_analytics_order_indexes.sql"];
requireText(
  adminAnalyticsIndexMigration.includes("exam_attempts_admin_recent_idx") &&
  adminAnalyticsIndexMigration.includes("matrix_material_metrics_views_idx") &&
  adminAnalyticsIndexMigration.includes("matrix_site_visitors_last_seen_idx") &&
  examFunctionSource.includes('.order("submitted_at",{ascending:false}).order("id",{ascending:true}).limit(5001)') &&
  examFunctionSource.includes('.order("view_count",{ascending:false}).order("material_id",{ascending:true}).limit(1001)') &&
  examFunctionSource.includes('.order("last_seen_at",{ascending:false}).order("visitor_id",{ascending:true}).limit(5001)'),
  "MATRIX admin analytics top-N queries must use deterministic order and matching indexes",
);


requireText(
  examFunctionSource.includes("const pageSize=1000;") &&
  examFunctionSource.includes(".range(offset,offset+pageSize-1)") &&
  examFunctionSource.includes('.order("id",{ascending:true}).range(offset,offset+pageSize-1)') &&
  examFunctionSource.includes("if(batch.length<pageSize)break;") &&
  !examFunctionSource.includes('.eq("attempt_type","full").order("submitted_at",{ascending:false}).limit(5000)'),
  "Exam leaderboard must aggregate every full-attempt page instead of silently truncating at 5000 rows",
);

const dailyQuestSource = files["supabase/functions/matrix-daily-quests/index.ts"];
requireText(
  dailyQuestSource.includes("const pageSize = 1000;") &&
  dailyQuestSource.includes(".range(offset, offset + pageSize - 1)") &&
  dailyQuestSource.includes('.order("id", { ascending: true })') &&
  dailyQuestSource.includes("if (page.length < pageSize) break;") &&
  !dailyQuestSource.includes(".limit(5000)"),
  "Daily quest leaderboards must aggregate every ledger page instead of silently truncating history at 5000 rows",
);

const examLookupSource = files["matrix-exam-id.js"];
requireText(
  examLookupSource.includes("document.body.style.overflow='hidden'") &&
  !examLookupSource.includes("document.body.style.position='fixed'") &&
  examLookupSource.includes('id="matrixExamIdForm"') &&
  examLookupSource.includes("searchForm.addEventListener('submit'") &&
  !examLookupSource.includes("scheduleExamSearch"),
  "Exam lookup must preserve Android IME composition and avoid fixed-body locking while the keyboard is active",
);
requireText(
  files["matrix-app.js"].includes("clearMatrixNotificationsToday") &&
  files["matrix-app.js"].includes("matrixTodayNotifications") &&
  files["matrix-app.js"].includes("matrix-notifications-cleared-v1:") &&
  files["matrix-app.js"].includes("matrixNotificationsDismissedStorageKey") &&
  files["matrix-app.js"].includes("matrixVisibleTodayNotifications") &&
  files["matrix-app.js"].includes("dismissMatrixNotification") &&
  files["matrix-app.js"].includes("data-dismiss-matrix-notification") &&
  files["matrix-app.js"].includes("timeZone:'Africa/Cairo'") &&
  files["index.html"].includes('id="matrixNotificationBadge"'),
  "Daily notifications must support per-account per-item dismissal, clear-all state, Cairo day rollover, and a visible unread badge",
);
requireText(
  indexHtml.includes('<script id="matrix-theme-bootstrap">') &&
  indexHtml.indexOf('<script id="matrix-theme-bootstrap">') < indexHtml.indexOf('<div class="matrix-splash"') &&
  indexHtml.includes('document.body.classList.add("light-theme")'),
  "The saved light theme must be applied before the first visible MATRIX content to prevent theme flash",
);

const sw = files["sw.js"];
const activeSw = files["sw-v158.js"];
requireText(
  activeSw.includes("const networkResponse = fetch(request);") &&
  activeSw.includes("event.waitUntil(cacheWrite.catch(() => {}));") &&
  activeSw.includes("cache.put(pageKey, response.clone())") &&
  activeSw.includes("const isAppShellDocument = pageUrl.pathname === new URL('./index.html', self.location.href).pathname;") &&
  !activeSw.includes("\\n        pageUrl.pathname === new URL('./index.html', self.location.href).pathname;"),
  "MATRIX navigation cache writes must extend the service-worker event lifetime and define the app-shell cache policy correctly",
);


requireText(appSource.includes("matrixUpdatePending = false") && appSource.includes("matrix:exam-overlay-closed") && appSource.includes("matrixExamIsOpen()"), "PWA updates must defer reload while an exam is active");
requireText(appSource.includes("return Boolean(overlay?.classList.contains('show'));"), "PWA updates must also wait until the submitted-results screen is closed");
requireText(files["matrix-app.js"].includes("matrix:exam-overlay-closed") && files["matrix-app.js"].includes("'use strict';") && files["matrix-app.js"].length > 200000, "The extracted main app runtime must exist and expose the exam-close lifecycle event");
requireText(files["matrix-modern.css"].includes("MATRIX platform-wide accessibility") && files["matrix-modern.css"].includes("prefers-contrast:more") && files["matrix-modern.css"].includes("prefers-reduced-motion:reduce") && files["matrix-modern.css"].includes(":focus-visible"), "Global accessibility and mobile safeguards are required");
requireText(
  /const CACHE_NAME = ["']matrix-app-shell-v\d+["']/.test(sw),
  "Service worker cache version must be explicit and versioned",
);
for (const requiredAsset of ["./index.html", "./matrix-app.js", "./config.js"]) {
  requireText(sw.includes(requiredAsset), `Service worker app shell is missing ${requiredAsset}`);
}
requireText(
  sw.includes("url.pathname.includes('/auth/')") &&
  sw.includes("url.pathname.includes('/rest/')") &&
  sw.includes("url.pathname.includes('/storage/')"),
  "Service worker must never cache authenticated API, auth, or storage responses",
);

requireText(
  activeSw.includes("matrix-app-shell-v158") &&
  activeSw.includes("'./matrix-app.js'") &&
  indexHtml.includes("navigator.serviceWorker.register('./sw-v158.js', { scope: './', updateViaCache: 'none' })") &&
  indexHtml.includes("registration.update().catch") &&
  existsSync(resolve(root, "sw-v158.js")) && activeSw.includes("./matrix-study-planner.js") && activeSw.includes("./matrix-study-planner.css") && activeSw.includes("./matrix-daily-quests.js") && activeSw.includes("./matrix-daily-quests.css") && indexHtml.includes('<script data-lazy-src="./matrix-daily-quests.js"></script>') && indexHtml.includes('href="./matrix-daily-quests.css"'),
  "PWA must register service-worker v158, force a fresh update check, and advance the app-shell cache",
);
requireText(activeSw.includes('<html lang="ar" dir="rtl">') && activeSw.includes("تعذّر الاتصال بـ MATRIX") && activeSw.includes("حاول مرة أخرى") && activeSw.includes('aria-live="polite"'), "Offline recovery page must be Arabic, RTL, accessible, and provide a manual retry action");
requireText(activeSw.includes("window.addEventListener('online',retry,{once:true})") && !activeSw.includes("setTimeout(retry,4500)"), "Offline recovery must retry when connectivity returns without repeatedly reloading while offline");
requireText(["./about.html", "./faq.html", "./guide.html", "./privacy.html"].every((page) => activeSw.includes(page)), "The active offline app shell must precache all public information pages");
requireText(activeSw.includes("pageUrl.search = '';") && activeSw.includes("pageUrl.hash = '';") && activeSw.includes("cache.put(pageKey, response.clone())") && activeSw.includes("response.status !== 200") && activeSw.includes("contentType.toLowerCase().includes('text/html')") && activeSw.includes("/(?:no-store|private)/i.test(cacheControl)"), "Offline navigation must cache successful HTML by clean route while avoiding private or non-HTML responses");
requireText(activeSw.includes("candidate.origin === self.location.origin") && activeSw.includes("candidate.pathname.startsWith(scopePath)") && activeSw.includes("existing.navigate(target.href)") && activeSw.includes("self.clients.openWindow(target.href)"), "Notification clicks must remain within MATRIX scope and navigate or open the requested destination");
requireText(activeSw.includes("حاول مرة أخرى") && activeSw.includes('onclick="location.reload()"') && !activeSw.includes("setTimeout(retry,4500)"), "Offline recovery must keep a manual retry action and avoid an automatic reload loop while offline");
const shellMatch = activeSw.match(/const\s+APP_SHELL\s*=\s*(\[[\s\S]*?\]);/);
if (!shellMatch) {
  errors.push("Service worker APP_SHELL declaration could not be found");
} else {
  try {
    const shell = vm.runInNewContext(shellMatch[1], Object.create(null), { timeout: 100 });
    requireText(Array.isArray(shell) && shell.length > 0, "Service worker APP_SHELL must be a non-empty array");
    for (const asset of shell) {
      if (typeof asset !== "string") {
        errors.push("Service worker APP_SHELL contains a non-string entry");
        continue;
      }
      const assetPath = asset.split("?")[0];
      const target = resolve(root, assetPath);
      const relativeTarget = relative(root, target);
      checks += 1;
      if (relativeTarget.startsWith("..") || !existsSync(target)) {
        errors.push(`Service worker references a missing or out-of-root asset: ${asset}`);
      }
    }
  } catch (error) {
    errors.push(`Unable to validate service worker APP_SHELL: ${error.message}`);
  }
}


const pwaManifest = JSON.parse(files["manifest.webmanifest"]);
requireText(
  pwaManifest.display === "standalone" && pwaManifest.start_url === "./" && pwaManifest.scope === "./",
  "MATRIX install manifest must launch as a standalone app within its own scope",
);
requireText(
  (pwaManifest.icons || []).some((icon) => icon.sizes === "192x192") &&
  (pwaManifest.icons || []).some((icon) => icon.sizes === "512x512"),
  "MATRIX install manifest must provide both 192px and 512px app icons",
);
const pwaPage = files["index.html"];
for (const [condition, message] of [
  [pwaPage.includes("window.addEventListener('beforeinstallprompt'") && pwaPage.includes("event.preventDefault()"), "MATRIX must capture the browser's native install prompt"],
  [pwaPage.includes("window.addEventListener('appinstalled'"), "MATRIX must detect successful app installation"],
  [(pwaPage.includes("navigator.serviceWorker.register('./sw.js'") || pwaPage.includes("navigator.serviceWorker.register('./sw-v158.js'")) && pwaPage.includes("registration.update()"), "MATRIX must register its service worker and check for published updates"],
  [pwaPage.includes("registration.addEventListener('updatefound'") && pwaPage.includes("navigator.serviceWorker.addEventListener('controllerchange'"), "MATRIX must handle service-worker updates without leaving the installed app stale"],
]) requireText(condition, message);
requireText(
  sw.includes("self.skipWaiting()") && sw.includes("self.clients.claim()"),
  "Service worker must activate the new app shell and take control after installation",
);
requireText(
  sw.includes("if (request.mode === 'navigate')") && sw.includes("fetch(request).then") && sw.includes("cache.put(pageKey, copy)"),
  "App navigation must prefer the live network and refresh its offline page cache after successful responses",
);


const examAnalyticsFunction = files["supabase/functions/matrix-exams/index.ts"];
requireText(
  examAnalyticsFunction.includes('if(action==="admin-stats")') &&
  examAnalyticsFunction.includes('verifiedRole!=="admin"') &&
  examAnalyticsFunction.includes('.limit(5001)') &&
  examAnalyticsFunction.includes('matrix_site_visitors') &&
  examAnalyticsFunction.includes('active_visitors_7d') &&
  appSource.includes('id="admin-examstats"') &&
  appSource.includes("loadAdminExamStats()") &&
  appSource.includes("showAdminView('examstats',this)") === false &&
  appSource.includes('showAdminView(&quot;examstats&quot;,this)'),
  "Exam analytics must be exposed only to verified admins and bounded to a safe recent-attempt window",
);


const modernCss = files["matrix-modern.css"];
requireText(
  modernCss.includes(".matrix-home-hero") &&
  modernCss.includes(".matrix-student-hub") &&
  modernCss.includes(".mx-ai-shell") &&
  modernCss.includes(".mx-ai-owner-form") &&
  modernCss.includes(".mx-ai-owner-messages") &&
  modernCss.includes("@media(max-width:760px)") &&
  modernCss.includes("@media(max-width:650px)") &&
  modernCss.includes("prefers-reduced-motion"),
  "MATRIX modern stylesheet must include the new responsive home/dashboard layout and reduced-motion support",
);
requireText(
  (modernCss.match(/\{/g) || []).length === (modernCss.match(/\}/g) || []).length,
  "MATRIX modern stylesheet must have balanced CSS blocks",
);
requireText(
  /const CACHE_NAME = .matrix-app-shell-v\d+./.test(files["sw.js"]) && files["sw.js"].includes("./matrix-modern.css"),
  "The refreshed stylesheet must be included in the versioned offline app shell",
);
const favoritesMigration = files["supabase/migrations/20261202033449_matrix_student_favorites.sql"];
requireText(
  favoritesMigration.includes("enable row level security") &&
  favoritesMigration.includes("grant select, insert, delete on table public.matrix_student_favorites to authenticated") &&
  favoritesMigration.includes("(select auth.uid()) = user_id") &&
  !favoritesMigration.toLowerCase().includes("to anon"),
  "Student favorites must be authenticated-only and protected by owner-scoped RLS policies",
);
requireText(
  appSource.includes('id="matrixStudentHub"') &&
  appSource.includes("loadMatrixStudentDashboard(true)") &&
  appSource.includes("matrix_student_favorites") &&
  appSource.includes("toggleMatrixFavorite") &&
  appSource.includes("matrixGlobalShortcuts"),
  "MATRIX must connect the student dashboard, account-synced favorites, and keyboard search shortcut",
);


const assistantSourceForLimits = files["supabase/functions/matrix-assistant/index.ts"];
requireText(
  assistantFunction.includes("findAssistantMaterials") &&
  assistantFunction.includes("fetchAssistantLibraryPdf") &&
  assistantFunction.includes("allowedAttachmentTypes") &&
  assistantFunction.includes("generateAIReply(db,thread.id,message,storedMessage,attachment,documentText)") &&
  assistantFunction.includes("registerSpamViolation") &&
  assistantFunction.includes('profile?.role!=="student"||presence.role!=="student"'),
  "Student AI must search MATRIX materials, support bounded multimodal attachments, and retain authenticated student-only access",
);
requireText(
  assistantFunction.includes("/storage/v1/object/public/matrix-files/") &&
  assistantFunction.includes("estimatedBytes>8*1024*1024") &&
  assistantFunction.includes("documentText.length>60000") &&
  assistantFunction.includes("isPriorityRequest(message)"),
  "AI file handling must be size-limited, restrict library PDF retrieval to the MATRIX bucket, and preserve administration escalation",
);
requireText(
  (appSource.includes('data-lazy-src="./matrix-exam-studio-v21.js"') || appSource.includes('data-lazy-src="./matrix-exam-studio.js"')) &&
  !appSource.includes("/* MATRIX AI EXAM STUDIO */") &&
  appSource.includes('id="matrixAssistantAttachment"') &&
  appSource.includes("updateMatrixAssistantAttachment()") &&
  appSource.includes("readMatrixAssistantFileDataUrl(selectedFile)") &&
  appSource.includes("await selectedFile.text()") &&
  appSource.includes("formatAssistantInline") &&
  appSource.includes("maxlength=\"6000\""),
  "Student AI chat must expose supported attachments, read text files locally, and render safe clickable resource links",
);
requireText(
  assistantFunction.includes("function isAcademicRequest") &&
  assistantFunction.includes("isAcademicRequest(message)") &&
  !assistantFunction.includes('"application/msword"') &&
  !assistantFunction.includes('"application/vnd.ms-powerpoint"'),
  "Academic questions must reach conversational AI and Office documents must be converted to text before model submission",
);
requireText(
  appSource.includes("extractMatrixAssistantOfficeText") &&
  appSource.includes("mammoth.extractRawText") &&
  appSource.includes("JSZip.loadAsync") &&
  appSource.includes("ppt") && appSource.includes("slides") && appSource.includes("slide\\d+") &&
  appSource.includes("extractMatrixAssistantHtmlText"),
  "Word, PowerPoint and HTML attachments must be extracted or sanitized locally before submission",
);
requireText(
  files["matrix-app.js"].includes("function ensureMatrixJSZip()") &&
  files["matrix-app.js"].includes("await ensureMatrixJSZip()") &&
  !files["index.html"].includes("jszip@3.10.1/dist/jszip.min.js"),
  "ZIP tooling must load only when an admin uploads a ZIP exam, not during every student's initial page load",
);


requireText(
  files["supabase/migrations/20261210170000_matrix_restore_exam_comment_read_grants.sql"].includes("grant select on table public.matrix_exam_post_comments to anon, authenticated") &&
  files["supabase/migrations/20261210170000_matrix_restore_exam_comment_read_grants.sql"].includes("grant select on table public.matrix_exam_post_comment_reactions to authenticated"),
  "Exam discussion reads must be granted to the intended roles while RLS continues to filter rows",
);

const examApi = files["supabase/functions/matrix-exams/index.ts"];
requireText(
  examApi.includes("exam_attempt_sessions") &&
  examApi.includes('eq("status","active")') &&
  examApi.includes('if(action==="retry-wrong")') &&
  examApi.includes('if(action==="explain-mistakes")') &&
  examApi.includes("expires_at") &&
  examApi.includes("max_attempts") &&
  examApi.includes("question_indices") &&
  examApi.includes("ai_feedback"),
  "Interactive exams must enforce server-side sessions, timers, attempt limits, wrong-answer retry and AI feedback",
);
requireText(
  examApi.includes("originalIndices.some((originalIndex:number)=>!Number.isInteger(originalIndex)") &&
  examApi.includes("new Set(originalIndices).size!==originalIndices.length") &&
  examApi.includes("بيانات الأسئلة المحفوظة في المحاولة السابقة غير صالحة"),
  "Wrong-answer retry must reject out-of-range and duplicate saved question indices before reading question data",
);
requireText(
  appSource.includes("startMatrixExamTimer") &&
  appSource.includes("startMatrixWrongRetry") &&
  appSource.includes("renderMatrixExamAIFeedback") &&
  appSource.includes("examAttemptId"),
  "Student exam runner must display server timers, retry wrong answers and present the AI learning report",
);
const studioFunction = files["supabase/functions/matrix-exam-studio/index.ts"];
const studioUi = files["matrix-exam-studio.js"];
requireText(
  studioFunction.includes("list-published-materials") &&
  studioFunction.includes("compose-material-post") &&
  studioFunction.includes("publish-material-post") &&
  studioFunction.includes("reject-material-post") &&
  studioFunction.includes('action === "owner-assistant"') &&
  studioFunction.includes("ownerAssistantSchema") &&
  studioFunction.includes("matrix_material_post_drafts") &&
  studioFunction.includes("trueFalseTotal < 30 || multipleChoiceTotal < 30"),
  "AI exam studio must generate owner-reviewable learning posts and require at least 30 true/false plus 30 MCQ questions per chapter",
);
requireText(
  studioUi.includes("matrixAiImportPublishedMaterial") &&
  studioUi.includes("mxAiPublishedMaterials") &&
  studioUi.includes("تم استيراده بالفعل") &&
  studioUi.includes("window.__matrixAiStudioObserver") &&
  studioUi.includes("matrixAiOwnerSend") &&
  studioUi.includes("mxAiOwnerMessages") &&
  studioUi.includes("matrixAiComposePost") &&
  studioUi.includes("matrixAiPublishPost") &&
  studioUi.includes("matrixAiRejectPost") &&
  studioUi.includes("اقتراح منشور للطالب") &&
  studioUi.includes("لا تُنشر قبل موافقتك"),
  "Owner UI must support composing, previewing, editing, rejecting and explicitly approving AI learning posts",
);
requireText(
  examApi.includes('(exam.show_results_immediately===false||exam.show_answers===false)') &&
  examApi.includes('exam.show_explanations!==false?{explanation:String(q.explanation||q.rationale||"")}'),
  "Live answer feedback and timeout responses must honor result-release, answer-visibility and explanation-visibility settings",
);
requireText(
  examApi.includes('const sourceContext={subject:String(exam.subject||""),chapter:String(q.chapter||""),topic:String(q.topic||q.learningObjective||""),question:String(q.question||"")};') &&
  !examApi.includes('options:q.options.map((x:unknown)=>String(x))'),
  "MATRIX AI exam hints must not receive answer choices as model context",
);
const memberDirectoryApi = files["supabase/functions/matrix-admin-members/index.ts"];
requireText(
  memberDirectoryApi.includes('members.sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")) || String(a.id || "").localeCompare(String(b.id || "")))'),
  "Admin member directory must use a stable UUID tie-breaker when account creation timestamps match",
);
const timedBanAdminFunction = files["supabase/functions/matrix-admin-members/index.ts"];
requireText(
  timedBanAdminFunction.includes("temporary-ban") &&
  timedBanAdminFunction.includes("duration_minutes") &&
  timedBanAdminFunction.includes("ban_expires_at") &&
  timedBanAdminFunction.includes("PRIMARY_ADMIN_ID"),
  "Member administration must support bounded temporary bans while protecting the primary owner account",
);
const banMigration = files["supabase/migrations/20261202143000_matrix_temporary_member_bans.sql"];
requireText(
  banMigration.includes("ban_expires_at") &&
  banMigration.includes("v_ban_expires_at > pg_catalog.now()") &&
  banMigration.includes("matrix_member_presence"),
  "Temporary bans must expire at the database presence check, not depend on a browser timer",
);
const examSessionMigration = files["supabase/migrations/20261202140000_matrix_exam_sessions_ai_feedback_and_content_drafts.sql"];
requireText(
  examSessionMigration.includes("exam_attempt_sessions") &&
  examSessionMigration.includes("enable row level security") &&
  examSessionMigration.includes("revoke all") &&
  examSessionMigration.includes("matrix_material_post_drafts") &&
  examSessionMigration.includes("category = 'abusive'"),
  "Exam session and AI content draft tables must remain server-owned and protected by RLS",
);
requireText(
  assistantFunction.includes("function isTargetedAbuse") &&
  assistantFunction.includes("registerAbusiveViolation") &&
  assistantFunction.includes("السياسة والدين والنقاشات العامة"),
  "AI moderation must focus on targeted abuse and threats, not punish ordinary political or religious discussion",
);
requireText(
  files["supabase/migrations/20261202150000_matrix_targeted_chat_moderation_only.sql"].includes("drop trigger if exists matrix_chat_violation_guard") &&
  files["supabase/migrations/20261202150000_matrix_targeted_chat_moderation_only.sql"].includes("Off-topic discussions, including politics and religion, never create a ban"),
  "Automated restrictions must not be triggered by off-topic, political or religious discussion",
);


const studioRecoveryApi = files["supabase/functions/matrix-exam-studio/index.ts"];
requireText(
  studioRecoveryApi.includes("requestGeminiWithFallback") &&
  studioRecoveryApi.includes("gemini-3.5-flash-lite") &&
  studioRecoveryApi.includes('action === "test-ai"') &&
  studioRecoveryApi.includes('action === "resume-source"') &&
  studioRecoveryApi.includes('action === "approve-valid-questions"') &&
  studioRecoveryApi.includes('action === "delete-draft"') &&
  studioRecoveryApi.includes('action === "delete-material-post-draft"') &&
  studioRecoveryApi.includes("sourceEvidence") &&
  studioRecoveryApi.includes("questionContext"),
  "Exam studio backend must test real AI connectivity, retry/fallback, resume failed sources, ground owner AI in extracted source text, and safely manage unpublished drafts",
);
const examAutoSubmitApi = files["supabase/functions/matrix-exams/index.ts"];
requireText(
  examAutoSubmitApi.includes("deadline+60000") &&
  examAutoSubmitApi.includes("auto_submitted:autoSubmitted") &&
  examAutoSubmitApi.includes("لا يمكن إعادة الأسئلة قبل إعلان النتيجة"),
  "Timed exams must accept server-bounded auto-submit grace and protect unreleased wrong answers",
);
const assistantFailover = files["supabase/functions/matrix-assistant/index.ts"];
requireText(
  assistantFailover.includes("gemini-3.5-flash-lite") &&
  assistantFailover.includes("attempt<2") &&
  assistantFailover.includes("MATRIX chat AI fallback models exhausted"),
  "Student AI must retry Gemini with supported fallback models instead of returning the first provider outage",
);
const studioUiRecovery = files["matrix-exam-studio.js"];
const versionedStudioUi = files["matrix-exam-studio-v21.js"];
requireText(
  studioUiRecovery.includes(String.raw`match(/^(?:[A-Za-z_$][A-Za-z0-9_$-]*|\d+)/)`),
  "HTML exam importer must parse numeric chapter keys in source question banks instead of silently reporting zero structured questions",
);
const structuredParserBlock = studioUiRecovery.match(/function extractMatrixStructuredExamQuestions\(source\)\{[\s\S]*?\n\}\n(?=async function extract\(file\))/);
let numericChapterImportTest = { count: 0, chaptersMatch: false };
if (structuredParserBlock) {
  numericChapterImportTest = vm.runInNewContext(
    structuredParserBlock[0] + String.raw`
const rows = extractMatrixStructuredExamQuestions("const CHAPTERS = [{ id: 1, title: 'الفصل الأول: الأسس العلمية' }]; const CHAPTER_KNOWLEDGE = { 1: [{ tfTrue: 'عبارة صحيحة', tfFalse: 'عبارة خاطئة', mcqQ: 'ما الاختيار الصحيح؟', options: ['أ', 'ب'], ansIdx: 0 }] };");
({ count: rows.length, chaptersMatch: rows.every((row) => row.chapter === 'الفصل الأول: الأسس العلمية') })
`,
  );
}
requireText(
  numericChapterImportTest.count === 3 && numericChapterImportTest.chaptersMatch,
  "HTML exam importer must extract source questions from numeric-keyed chapter banks and map them to the original chapter titles",
);
requireText(
  versionedStudioUi === studioUiRecovery,
  "Versioned exam studio asset must match the maintained source file",
);
requireText(
  /matrix-app-shell-v\d+/.test(files["sw.js"]) && files["sw.js"].includes("'./matrix-exam-studio-v21.js'"),
  "The PWA app shell must precache the versioned exam studio asset",
);
const pdfResolver = studioUiRecovery.match(/async function resolveSourceText\(sourceId,text\)\{([\s\S]*?)\n\}\nasync function createSource/);
requireText(
  Boolean(pdfResolver) &&
  pdfResolver[1].includes("pdfParts.join") &&
  pdfResolver[1].includes("source_id:sourceId") &&
  !pdfResolver[1].includes("source_id:source.id"),
  "PDF extraction must preserve page text and pass the correct source ID to OCR",
);
requireText(
  studioUiRecovery.includes("extractMatrixHtmlLearningText") &&
  studioUiRecovery.includes("readSavedSource") &&
  studioUiRecovery.includes("matrixAiResumeSource") &&
  studioUiRecovery.includes("matrixAiGenerateAllChapters") &&
  studioUiRecovery.includes("matrixAiApproveValidQuestions") &&
  studioUiRecovery.includes("matrixAiImportAllPublishedMaterials") &&
  studioUiRecovery.includes("matrixAiTestConnection") &&
  studioUiRecovery.includes("matrixAiDeleteExamDraft") &&
  studioUiRecovery.includes("matrixAiDeleteMaterialPostDraft"),
  "Owner studio must read HTML as learning text, restore uploaded source files, resume analysis, generate per-chapter questions, import the library, test AI, and safely delete unpublished drafts",
);
requireText(
  appSource.includes("extractMatrixAssistantHtmlText") &&
  (appSource.includes("matrix-exam-studio.js") || appSource.includes("matrix-exam-studio-v21.js")) &&
  appSource.includes("auto_submit:autoSubmit===true"),
  "Student HTML attachments must be sanitized as readable text and exam auto-submit must be wired to the server",
);
const examRunnerUi = appSource;

requireText(
  appSource.includes("const MATRIX_PENDING_EXAM_KEY='matrix-pending-exam-v1'") &&
  appSource.includes("function rememberPendingMatrixExam(id)") &&
  appSource.includes("async function resumePendingMatrixExam()") &&
  appSource.includes("rememberPendingMatrixExam(id);openStudentAuth();return;") &&
  appSource.includes("void resumePendingMatrixExam();") &&
  appSource.includes("if(id==='studentAuthOverlay'&&wasOpen&&readPendingMatrixExam())clearPendingMatrixExam();") &&
  appSource.includes("بعد التحقق من حسابك سيفتح الامتحان الذي اخترته تلقائيًا") &&
  indexHtml.includes('id="studentAuthHint"'),
  "A guest who selects an exam must resume that exact exam after verified sign-in, while dismissing sign-in must clear the pending launch",
);

requireText(
  appSource.includes("pendingMatrixExamSavedAt=0") &&
  appSource.includes("pendingMatrixExamSavedAt&&Date.now()-pendingMatrixExamSavedAt<=30*60*1000") &&
  appSource.includes("if(isAdmin&&!matrixExamLaunchInProgress&&!readPendingMatrixExam()&&!document.getElementById('examOverlay')?.classList.contains('show'))"),
  "Pending exam launches must expire consistently in memory and must not be covered by the admin dashboard after sign-in",
);
requireText(
  appSource.includes("async function confirmActiveExamExit()") &&
  appSource.includes("عند دخولك مرة أخرى ستبدأ من السؤال الأول") &&
  appSource.includes("if(guardExamNavigation(openMenu))return;") &&
  appSource.includes("if(guardExamNavigation(()=>navigateMatrixView(view)))return;") &&
  appSource.includes("if(!exited){history.pushState({matrixOverlay:'examOverlay'"),
  "Leaving an active exam through close, browser Back, home or the menu must require confirmation and end only the active attempt while retaining previous results",
);
requireText(
  appSource.includes("void confirmActiveExamExit().then(exited=>{") &&
  appSource.includes("if(!exited){history.pushState({matrixOverlay:'examOverlay'") &&
  !appSource.includes("عدّاد الوقت سيستمر أثناء خروجك"),
  "Mobile/browser Back must use the same confirm-exit-and-restart flow as the close button",
);

requireText(
  examRunnerUi.includes("let matrixDynamicIslandSequence=0") &&
  examRunnerUi.includes("root.replaceChildren()") &&
  examRunnerUi.includes("window.MATRIXNotify(message,type,{kind:type,title,duration:autoHideMs,pin:false,channel:'exam'") &&
  examRunnerUi.includes("let matrixExamHintSequence=0") &&
  examRunnerUi.includes("feedbackSequence===matrixExamFeedbackSequence"),
  "App and exam notifications must share one sequenced Dynamic Island host, and stale AI hints must not overwrite newer exam feedback",
);
requireText(
  examRunnerUi.includes("matrixQuestionResumeDeadline>0?matrixQuestionResumeDeadline:Date.now()+60000") &&
  examRunnerUi.includes("seconds<=15&&!matrixQuestionWarned") &&
  examRunnerUi.includes("setTimeout(()=>advanceAfterMatrixQuestion(token),3000)") &&
  examRunnerUi.includes("examDisplayMode!=='single'"),
  "Single-question mode must enforce its isolated 60-second clock, 15-second warning and three-second transition without applying it to whole-exam mode",
);
requireText(
  examRunnerUi.includes("questionDeadline:examDisplayMode==='single'?matrixQuestionDeadline:0") &&
  examRunnerUi.includes("matrixQuestionResumeDeadline>0?matrixQuestionResumeDeadline:Date.now()+60000") &&
  examRunnerUi.includes("firstUnanswered=examAnswers.findIndex(value=>value===null)"),
  "Exam resume must preserve the remaining per-question time and continue from the next unanswered question",
);
requireText(
  examAutoSubmitApi.includes('select("*")') &&
  examAutoSubmitApi.includes("if(activeIsUsable)") &&
  examAutoSubmitApi.includes("makeSessionResponse(active,savedIndices)") &&
  examAutoSubmitApi.includes('update({status:"expired"})'),
  "Refreshing an active exam must reuse its secure session instead of consuming a new attempt, while expired sessions are closed",
);
requireText(
  examAutoSubmitApi.includes('if(action==="answer-feedback"||action==="answer-timeout"||action==="hint")') &&
  examAutoSubmitApi.includes('if(action==="answer-timeout")') &&
  examAutoSubmitApi.includes("answeredCount,review,saved:true"),
  "Question timeout feedback must be routed, and unanswered timeouts must remain null so the authoritative final score counts them as incorrect",
);

const faithModule = files["matrix-faith-companion.js"];
const faithStyles = files["matrix-faith-companion.css"];
const faithBuildShell = faithModule.slice(faithModule.indexOf("function buildShell()"), faithModule.indexOf("function addMenuEntry()"));
requireText(indexHtml.includes('<link rel="stylesheet" href="./matrix-faith-companion.css">') && indexHtml.includes('<link rel="stylesheet" href="./matrix-faith-premium.css">') && indexHtml.includes('<link rel="stylesheet" href="./matrix-home-premium.css">') && indexHtml.includes('<script data-lazy-src="./matrix-faith-companion.js"></script>'), "Faith companion must load as isolated versioned assets from the existing MATRIX page");
requireText(faithModule.includes("site-menu-list") && faithModule.includes("mfc-menu-row") && !faithModule.includes("home-card") && !faithModule.includes("home-grid"), "Faith companion must be launched from the side menu only and must not add a home-screen card");
requireText(faithModule.includes("api.aladhan.com/v1/timings") && faithModule.includes("method=5") && faithModule.includes("fetchQuranApi('/page/'") && faithModule.includes("alquran.api.islamic.network/v1") && faithModule.includes("604"), "Faith companion must use live location/date-based prayer timings and the ordered 604-page Quran reader");
requireText(faithModule.includes("اقرأ المصحف بالتمرير الرأسي المتصل") && faithModule.includes("IntersectionObserver") && faithModule.includes("quranFullscreenActive?byId('mfcQuranReader'):shell") && !faithModule.includes("quran-mode") && !faithModule.includes("اختر طريقة القراءة") && !faithModule.includes("updateQuranReadingModeButtons") && faithModule.includes("loadMoreQuranPages"), "Quran reader must be permanently vertical Webtoon with observer-driven lazy loading and no reading-mode selector");
requireText(faithModule.includes("window.addEventListener('popstate',event=>{if(!quranFullscreenActive)return;event.stopImmediatePropagation();event.preventDefault();history.pushState({matrixFaithShell:true,matrixQuranReturn:true},'',location.href);leaveQuranFullscreen(true);},true)") && !faithModule.includes("quranBackPresses<2") && faithStyles.includes("background:#f1e7d3!important") && faithStyles.includes("color:#30271f!important"), "A single Android Back action from Quran fullscreen must return to the Quran panel and keep MATRIX open, with readable ivory-paper styling");
requireText(faithModule.includes('data-action="quran-fullscreen"') && faithModule.includes("function enterQuranFullscreen()") && faithModule.includes("quranFullscreenActive?byId('mfcQuranReader'):shell") && faithModule.includes("refreshQuranObservers"), "Quran fullscreen must use an explicit button, a dedicated scrolling root, and refreshed observers when entering or leaving");
requireText(faithModule.includes("sunnah.com/tirmidhi:3469") && faithModule.includes("sunnah.com/bukhari:6306") && faithModule.includes("sunnah.com/abudawud:5082") && faithModule.includes("sunnah.com/muslim:597") && faithModule.includes("sunnah.com/tirmidhi:262") && faithModule.includes("sunnah.com/bukhari:5017") && faithModule.includes("sunnah.com/bukhari:6324"), "Fixed adhkar counts and prayer remembrances must retain their named hadith references");
requireText(faithModule.includes("reset-progress") && faithModule.includes("confirm-reset") && faithModule.includes("returnToMatrixHome") && faithModule.includes("mfc-home-brand") && faithModule.includes("Notification.requestPermission") && faithModule.includes("duration:15000"), "Faith companion must confirm progress reset, request notification permission explicitly, and use the 15-second Dynamic Island duration");
requireText((faithStyles.match(/\{/g) || []).length === (faithStyles.match(/\}/g) || []).length, "Faith companion stylesheet must have balanced CSS blocks");
requireText(faithStyles.includes(".mfc-shell,.mfc-shell .mfc-view{content-visibility:visible!important;contain:none!important") && faithStyles.includes("padding-bottom:calc(96px + env(safe-area-inset-bottom,0px))!important"), "Faith shell must stay exempt from section content-visibility containment so the fixed tab bar cannot scroll over content, with bottom clearance above it");
requireText(faithModule.includes("window.MATRIXNotify") && faithModule.includes("channel:'faith'") && faithModule.includes("reminderViews"), "Faith reminders must reuse the shared MATRIX Dynamic Island and respect independently selected reminder categories");
 requireText(faithModule.includes("mfcDuaCategories") && faithModule.includes("الثبات والتوبة") && faithModule.includes("تقبّل العمل") && faithModule.includes("العفو والرحمة") && faithModule.includes("matchesDuaCategory"), "Faith dua library must provide the four requested accessible category filters");
 requireText(faithModule.includes("enterContentFullscreen") && faithModule.includes("leaveContentFullscreen") && faithModule.includes("onContentPointerUp") && faithModule.includes("leaveQuranFullscreen") && faithModule.includes("resetQuranReadingProgress") && faithModule.includes("mfcQuranResetConfirm"), "Faith reading cards and Quran pages must support double-tap fullscreen entry and exit");
 requireText(faithBuildShell.includes('data-action="quran-fullscreen"') && faithBuildShell.includes('data-action="quran-reset-progress"') && !faithBuildShell.includes("quranPages.addEventListener('pointerup',onQuranPointerUp"), "Quran touch and double-tap handlers must be bound when the lazy reader DOM is created, without duplicate swipe handlers");
 requireText(faithStyles.includes(".mfc-content-fullscreen-target") && faithStyles.includes(".mfc-fullscreen-exit") && faithStyles.includes(".mfc-dua-category[aria-pressed=true]") && faithStyles.includes("position:relative;top:auto;z-index:1"), "Faith fullscreen overlay, exit control, category tabs, and non-overlapping dua toolbar styles must be present");
 requireText(faithStyles.includes("bottom:calc(76px + env(safe-area-inset-bottom,0px))!important") && faithStyles.includes("max-height:min(42vh,260px)") && faithStyles.includes("overflow-y:auto"), "Faith Dynamic Island reminders must stay above the fixed navigation and remain scrollable when long");
requireText(!faithStyles.includes(".mfc-quran-turn-sheet") && faithStyles.includes(".mfc-home-brand") && faithStyles.includes(".site-menu-list .mfc-menu-row") && faithStyles.includes("matrix-dynamic-island[data-channel=\"faith\"]") && faithStyles.includes("bottom:calc(76px + env(safe-area-inset-bottom,0px))") && faithStyles.includes("mobile safe-area and persistent navigation correction"), "Faith Companion must retain Webtoon-only reader, MATRIX return navigation, and toast clearance above the fixed mobile navigation");
requireText(faithModule.includes("resolveStoreKey") && faithModule.includes("matrix-supabase-auth-v1") && faithModule.includes("prayerLocationKey") && faithModule.includes("activeExam"), "Faith progress must be account-scoped, prayer cache must be location-scoped, and reminders must not interrupt active exams");
requireText(faithModule.includes("esa.gov.eg/praytimes.aspx") && faithModule.includes("sunnah.com/bukhari:5017") && faithModule.includes("sunnah.com/bukhari:6324"), "Prayer verification and sleep/wake adhkar must link to their named sources");
requireText(files["_headers"].includes("geolocation=(self)"), "Browser geolocation must be enabled only for MATRIX itself so opt-in prayer location can work");
requireText(sw.includes("./matrix-faith-companion.js") && sw.includes("./matrix-faith-companion.css") && sw.includes("./matrix-home-premium.css") && sw.includes("notificationclick"), "Versioned service worker must precache the isolated faith module and open it from a clicked system notification");
requireText(files["sw-v129.js"] === sw && files["sw-v130.js"] === sw, "Versioned PWA service workers must match the maintained service-worker source");
requireText(files["matrix-app.js"].includes("matrix_exam_post_comment_ai_replies") && files["matrix-app.js"].includes("رد خاص ليك") && files["matrix-app.js"].includes("watchMatrixExamAiReply") && files["matrix-app.js"].includes("تم إرسال تعليقك. MATRIX AI هيكمل معاك الرد هنا.") && !files["matrix-app.js"].includes("جارٍ فحص التعليق قبل نشره..."), "Exam comments must appear immediately, poll for the private AI reply, and never block on moderation");
requireText(files["supabase/functions/matrix-exam-comment-moderation/index.ts"].includes("replace(/^Bearer") && files["supabase/functions/matrix-exam-comment-moderation/index.ts"].includes(".trim()"), "Comment moderation must correctly strip and normalize the Bearer authorization scheme before validating the Supabase access token");
requireText(files["supabase/functions/matrix-exam-comment-moderation/index.ts"].includes("createPrivateStudentReply") && files["supabase/functions/matrix-exam-comment-moderation/index.ts"].includes("recipient_user_id: comment.user_id") && files["supabase/functions/matrix-exam-comment-moderation/index.ts"].includes("EdgeRuntime") && files["supabase/functions/matrix-exam-comment-moderation/index.ts"].includes("status:'processing'") && files["supabase/functions/matrix-exam-comment-moderation/index.ts"].includes("Promise.allSettled") && files["supabase/functions/matrix-exam-comment-moderation/index.ts"].includes("AbortSignal.timeout(5000)"), "Comment moderation and private AI replies must run concurrently in a bounded background task after an immediate acknowledgement");
requireText(files["supabase/migrations/20261203235000_matrix_private_exam_comment_ai_replies.sql"].includes("enable row level security") && files["supabase/migrations/20261203235000_matrix_private_exam_comment_ai_replies.sql"].includes("recipient_user_id = (select auth.uid())") && files["supabase/migrations/20261203235000_matrix_private_exam_comment_ai_replies.sql"].includes("private.is_matrix_admin()"), "Private AI reply records must be protected by RLS for the recipient and MATRIX admins only");
requireText(files["matrix-faith-companion.js"].includes("quranGoal.parentElement!==quranPanel") && files["matrix-faith-companion.css"].includes('[data-panel="quran"] #mfcQuranPages{display:none!important}') && files["matrix-faith-companion.js"].includes("mfcQuranBatchSize") && files["matrix-faith-companion.js"].includes("advanceQuranBatch") && files["matrix-faith-companion.js"].includes("quranExitBubble") && files["matrix-faith-companion.js"].includes("},true);"), "Quran pages must stay hidden in the regular panel while page-goal settings remain available and the fullscreen reader reveals them");
requireText(files["matrix-faith-companion.js"].includes("fetchQuranApi") && files["matrix-faith-companion.js"].includes("cachedQuranPage") && files["matrix-faith-companion.js"].includes("restoreActiveTask") && files["matrix-faith-companion.js"].includes("mfcQuranReadPageBubble") && files["matrix-faith-companion.js"].includes("pagehide") && files["matrix-faith-companion.js"].includes("اكتب رقم صفحة صحيحًا من 1 إلى 604") && files["matrix-faith-companion.js"].includes("mfcQuranStartReading") && files["matrix-faith-companion.js"].includes("enterQuranFullscreen();") && !files["matrix-faith-companion.js"].includes("if(state.progress.currentPage&&!byId('mfcQuranVerses').dataset.loaded)loadQuranPage(state.progress.currentPage);") && files["matrix-faith-companion.js"].includes("quranDuaRefs") && files["matrix-faith-companion.js"].includes("mfcDuaSearch") && files["matrix-faith-companion.js"].includes("duaFavorites"), "Faith Companion must include the searchable, favorite-enabled Quran and Sunnah dua library");
requireText(files["matrix-faith-companion.js"].includes("setInterval(updatePrayerCountdown,1000)") && files["matrix-faith-companion.js"].includes("visibilitychange"), "Faith Companion prayer countdown must update live and refresh when the page returns to foreground");


const studyPlanner = files["matrix-study-planner.js"];
const studyPlannerMigration = files["supabase/migrations/20261204070000_matrix_study_planner_and_exam_retry_type.sql"];
requireText(
  indexHtml.includes('id="matrixStudyPlanner"') &&
  indexHtml.includes('onclick="openMatrixStudyPlanner()"') &&
  indexHtml.includes('href="./matrix-study-planner.css"') &&
  indexHtml.includes('src="./matrix-study-planner.js"') &&
  studyPlanner.includes("matrix_study_tasks") &&
  studyPlanner.includes("async function addTask") &&
  studyPlanner.includes("async function toggleTask") &&
  studyPlanner.includes("async function deleteTask") &&
  studyPlanner.includes("renderCalendar") &&
  studyPlanner.includes("matrixPresenceVerified") && studyPlanner.includes("function resetForAccountChange()") && studyPlanner.includes("event==='SIGNED_OUT'"),
  "Student study planner must provide an authenticated calendar, task creation, completion, deletion and account-bound data",
);
requireText(
  studyPlannerMigration.includes("create table if not exists public.matrix_study_tasks") &&
  studyPlannerMigration.includes("enable row level security") &&
  studyPlannerMigration.includes("matrix_study_tasks_student_select_own") &&
  studyPlannerMigration.includes("matrix_study_tasks_student_insert_own") &&
  studyPlannerMigration.includes("matrix_study_tasks_student_update_own") &&
  studyPlannerMigration.includes("matrix_study_tasks_student_delete_own"),
  "Study planner data must be stored in a student-owned table protected by per-user RLS policies",
);
requireText(
  studyPlannerMigration.includes("'wrong_retry'") &&
  studyPlannerMigration.includes("'wrong_questions'") &&
  files["supabase/functions/matrix-exams/index.ts"].includes('attempt_type:session.attempt_type'),
  "Exam retry persistence must accept both the current wrong_retry type and historical wrong_questions records",
);


requireText(files["supabase/functions/matrix-admin-members/index.ts"].includes("async function readBoundedJson") && files["supabase/functions/matrix-admin-members/index.ts"].includes("maxBytes: number") && files["supabase/functions/matrix-admin-members/index.ts"].includes("reader.cancel()") && files["supabase/functions/matrix-admin-members/index.ts"].includes("status: 413"), "MATRIX matrix-admin-members must enforce bounded streaming JSON request bodies");
requireText(files["supabase/functions/matrix-exams/index.ts"].includes("async function readBoundedJson") && files["supabase/functions/matrix-exams/index.ts"].includes("maxBytes: number") && files["supabase/functions/matrix-exams/index.ts"].includes("reader.cancel()") && files["supabase/functions/matrix-exams/index.ts"].includes("status: 413"), "MATRIX matrix-exams must enforce bounded streaming JSON request bodies");
requireText(files["supabase/functions/matrix-assistant/index.ts"].includes("async function readBoundedJson") && files["supabase/functions/matrix-assistant/index.ts"].includes("maxBytes: number") && files["supabase/functions/matrix-assistant/index.ts"].includes("reader.cancel()") && files["supabase/functions/matrix-assistant/index.ts"].includes("status: 413"), "MATRIX matrix-assistant must enforce bounded streaming JSON request bodies");
requireText(files["supabase/functions/matrix-daily-quests/index.ts"].includes("async function readBoundedJson") && files["supabase/functions/matrix-daily-quests/index.ts"].includes("maxBytes: number") && files["supabase/functions/matrix-daily-quests/index.ts"].includes("reader.cancel()") && files["supabase/functions/matrix-daily-quests/index.ts"].includes("status: 413"), "MATRIX matrix-daily-quests must enforce bounded streaming JSON request bodies");
requireText(files["supabase/functions/matrix-exam-comment-moderation/index.ts"].includes("async function readBoundedJson") && files["supabase/functions/matrix-exam-comment-moderation/index.ts"].includes("maxBytes: number") && files["supabase/functions/matrix-exam-comment-moderation/index.ts"].includes("reader.cancel()") && files["supabase/functions/matrix-exam-comment-moderation/index.ts"].includes("status: 413"), "MATRIX matrix-exam-comment-moderation must enforce bounded streaming JSON request bodies");
 requireText(files["supabase/functions/matrix-exam-studio/index.ts"].includes("async function readBoundedJson") && files["supabase/functions/matrix-exam-studio/index.ts"].includes("16 * 1024 * 1024") && files["supabase/functions/matrix-exam-studio/index.ts"].includes("reader.cancel()") && files["supabase/functions/matrix-exam-studio/index.ts"].includes("status: 413"), "MATRIX exam studio must cap streamed JSON requests while allowing large educational sources");

const seoRobots = files["robots.txt"];
const seoSitemap = files["sitemap.xml"];
const llmsOverview = files["llms.txt"];
const publicMarkup = indexHtml.replace(/<script\b[\s\S]*?<\/script\s*>/gi, "").replace(/<style\b[\s\S]*?<\/style\s*>/gi, "");
const publicH1Count = (publicMarkup.match(/<h1\b/gi) || []).length;
const canonicalUrl = (indexHtml.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i) || [])[1] || "";
const sitemapLocation = (seoSitemap.match(/<loc>([^<]+)<\/loc>/i) || [])[1] || "";
const jsonLdBlocks = [...indexHtml.matchAll(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
let schemaValid = jsonLdBlocks.length > 0;
for (const block of jsonLdBlocks) {
  try { JSON.parse(block[1]); } catch { schemaValid = false; }
}
requireText(publicH1Count === 1, "The public MATRIX homepage must expose exactly one primary H1 heading");
requireText(Boolean(canonicalUrl) && canonicalUrl === sitemapLocation, "The homepage canonical URL and sitemap location must match exactly");
for (const [pagePath, canonicalPath] of [["about.html", "/about.html"], ["faq.html", "/faq.html"], ["guide.html", "/guide.html"], ["privacy.html", "/privacy.html"]]) {
  const page = files[pagePath];
  const pageCanonical = (page.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i) || [])[1] || "";
  requireText(page.includes('<html lang="ar" dir="rtl">') && pageCanonical === canonicalUrl.replace(/\/$/, "") + canonicalPath, `${pagePath} must expose Arabic RTL content and its own absolute canonical URL`);

  const navHtml = (page.match(/<nav aria-label="التنقل">([\s\S]*?)<\/nav>/) || [])[1] || "";
  const navHrefs = [...navHtml.matchAll(/<a href="([^"]+)"/g)].map(match => match[1]);
  const activeNav = [...navHtml.matchAll(/<a href="([^"]+)" aria-current="page">/g)].map(match => match[1]);
  const relatedHtml = (page.match(/<section class="related-links" aria-labelledby="related-links-title">([\s\S]*?)<\/section>/) || [])[1] || "";
  const relatedHrefs = [...relatedHtml.matchAll(/<a href="([^"]+)"/g)].map(match => match[1]);
  requireText(page.includes('<a class="skip-link" href="#main-content">'), pagePath + " must provide a keyboard skip link");
  requireText(page.includes('<main class="wrap" id="main-content" tabindex="-1" aria-labelledby="page-title">'), pagePath + " must expose a focusable, labelled main landmark");
  requireText(Boolean(page.match(/<h1 id="page-title">[^<]+<\/h1>/)), pagePath + " must identify its primary page heading");
  requireText(navHrefs.length === 5 && ["./","./about.html","./faq.html","./guide.html","./privacy.html"].every(href => navHrefs.includes(href)), pagePath + " navigation must link to all public pages");
  requireText(activeNav.length === 1 && activeNav[0] === canonicalPath.replace("/","./"), pagePath + " navigation must mark exactly its own page as current");
  requireText(relatedHtml.includes('id="related-links-title">قد تحتاج أيضًا</h2>'), pagePath + " must expose a related-content section");
  requireText(relatedHrefs.length === 3 && relatedHrefs.every(href => ["./about.html","./faq.html","./guide.html","./privacy.html"].includes(href) && href !== canonicalPath.replace("/","./")), pagePath + " must provide three contextual links to other public pages");
  requireText(page.includes(".skip-link:focus{transform:translateY(0)") && page.includes("a:focus-visible{outline:3px"), pagePath + " must show keyboard focus for skip and content links");
  requireText(page.includes("#main-content:focus-visible{outline:"), pagePath + " main landmark must have a visible focus indicator");
  requireText(page.includes('aria-label="التنقل"') && page.includes('aria-label="مسار التنقل"'), pagePath + " must retain labeled primary and breadcrumb navigation landmarks");
  const pageSchema = [...page.matchAll(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  requireText(pageSchema.length > 0 && pageSchema.every(block => { try { JSON.parse(block[1]); return true; } catch { return false; } }), `${pagePath} must include valid structured data`);
  const breadcrumbNav = page.match(/<nav class="breadcrumbs" aria-label="مسار التنقل">([\s\S]*?)<\/nav>/i)?.[1] || "";
  const footerNav = page.match(/<nav class="footer-links" aria-label="روابط صفحات MATRIX">([\s\S]*?)<\/nav>/i)?.[1] || "";
  const expectedPublicLinks = ["./", "./about.html", "./faq.html", "./guide.html", "./privacy.html"].filter(link => link !== "./" + pagePath);
  requireText(Boolean(breadcrumbNav.includes('href="./"') && breadcrumbNav.includes('aria-current="page"') && footerNav && expectedPublicLinks.every(link => footerNav.includes('href="' + link + '"'))), pagePath + " must expose a visible two-level breadcrumb and links to every other public MATRIX page");
  const pageGraph = pageSchema.flatMap(block => { try { const parsed = JSON.parse(block[1]); return parsed["@graph"] || [parsed]; } catch { return []; } });
  const pageEntity = pageGraph.find(node => ["WebPage", "AboutPage", "FAQPage"].includes(node["@type"]));
  requireText(Boolean(pageEntity?.author?.["@id"] && pageEntity?.dateModified === "2026-12-06" && pageEntity?.primaryImageOfPage?.url && pageEntity?.keywords?.length >= 6), pagePath + " must provide author, verified modification date, primary image, and page-specific topical keywords");
  const snippetTitle = page.match(/<title>([^<]+)<\/title>/i)?.[1] || "";
  const snippetDescription = page.match(/<meta name="description" content="([^"]*)"/i)?.[1] || "";
  const openGraphTitle = page.match(/<meta property="og:title" content="([^"]*)"/i)?.[1] || "";
  const openGraphDescription = page.match(/<meta property="og:description" content="([^"]*)"/i)?.[1] || "";
  const twitterTitle = page.match(/<meta name="twitter:title" content="([^"]*)"/i)?.[1] || "";
  const twitterDescription = page.match(/<meta name="twitter:description" content="([^"]*)"/i)?.[1] || "";
  requireText(Boolean(snippetTitle.length >= 40 && snippetDescription.length >= 130 && snippetDescription.length <= 170 && openGraphTitle === snippetTitle && openGraphDescription === snippetDescription && twitterTitle === snippetTitle && twitterDescription === snippetDescription && page.includes('property="article:section"') && page.includes('property="article:tag"') && page.includes('property="article:modified_time" content="2026-12-06"')), pagePath + " must keep search and social snippets aligned with a useful title, description, section, tag, and modification date");
  if (pagePath === "about.html") {
    const learningSections = pageGraph.find(node => node["@type"] === "ItemList" && node["@id"]?.endsWith("#learning-sections"));
    requireText(Boolean(learningSections && learningSections.numberOfItems === 6 && learningSections.itemListElement?.length === 6 && learningSections.itemListElement.every((item, index) => item["@type"] === "ListItem" && item.position === index + 1 && item.name && item.description)), "The about page must describe all six visible learning sections in ordered structured data");
  }
  if (pagePath === "faq.html") {
    const faq = pageGraph.find(node => node["@type"] === "FAQPage");
    requireText(Boolean(faq?.publisher?.["@id"] && faq?.isPartOf?.["@id"] && faq?.about?.["@id"] && faq?.mainEntityOfPage?.["@id"] && faq.mainEntity?.length === 25 && faq.mainEntity.every(question => question.inLanguage === "ar-EG")), "The FAQ structured data must connect its publisher, website, page, and 25 Arabic questions");
    const visibleFaqCount = (page.match(/<section class="faq">/g) || []).length;
    requireText(visibleFaqCount === 25 && faq?.mainEntity?.length === visibleFaqCount, "The FAQ page must keep all visible answers synchronized with its structured questions");
    const faqContextualLinkCount = (page.match(/<section class="faq">[\s\S]*?<\/section>/g) || []).filter(section => /<a href=/.test(section)).length;
    requireText(faqContextualLinkCount >= 20, "The expanded FAQ must include at least 20 relevant contextual internal links");
  }
  if (pagePath === "guide.html") {
    const guidePage = pageGraph.find(node => node["@type"] === "WebPage");
    const howTo = pageGraph.find(node => node["@type"] === "HowTo" && node["@id"] === guidePage?.mainEntity?.["@id"]);
    requireText(Boolean(howTo?.name && howTo?.description && howTo.inLanguage === "ar-EG" && howTo.audience?.educationalRole === "student" && howTo.step?.length === 18 && howTo.step.every((step, index) => step["@type"] === "HowToStep" && step.position === index + 1 && step.name && step.text)), "The student guide must expose 18 ordered, Arabic HowTo steps matching its real instructions");
    const visibleGuideSteps = [...(files["guide.html"].match(new RegExp('<section class="step">[\\s\\S]*?</section>', "g")) || [])];
    const visibleGuideLinks = visibleGuideSteps.reduce((count, section) => count + (section.match(/<a href=/g) || []).length, 0);
    requireText(visibleGuideSteps.length === 18 && visibleGuideLinks >= 24 && howTo.step.length === visibleGuideSteps.length, "The expanded student guide must keep all 18 visible steps, 24 contextual links, and HowTo entries synchronized");
  }
  if (pagePath === "privacy.html") {
    const privacyPage = pageGraph.find(node => node["@type"] === "WebPage");
    requireText(Boolean(privacyPage?.description && privacyPage?.publisher?.["@id"] && privacyPage?.about?.name && privacyPage?.audience?.educationalRole === "student" && privacyPage?.keywords?.length === 6 && privacyPage?.mentions?.length === 2), "The privacy page must identify its audience, publisher, topics, and privacy boundaries in structured data");
  }
}
requireText(["/about.html", "/faq.html", "/guide.html", "/privacy.html"].every(path => seoSitemap.includes((canonicalUrl ? new URL(canonicalUrl).origin : "") + path) && llmsOverview.includes(path)), "All public information pages must be discoverable through both sitemap and llms.txt");
const publicPageTitles = ["about.html", "faq.html", "guide.html", "privacy.html"].map(path => (files[path].match(/<title>([^<]+)<\/title>/i) || [])[1] || "");
const publicPageDescriptions = ["about.html", "faq.html", "guide.html", "privacy.html"].map(path => (files[path].match(/<meta name="description" content="([^"]*)"/i) || [])[1] || "");
requireText(new Set(publicPageTitles).size === 4 && new Set(publicPageDescriptions).size === 4 && publicPageDescriptions.every(value => value.length >= 130 && value.length <= 170), "Public page titles and descriptions must remain unique and within useful search-snippet lengths");
requireText(files["guide.html"].includes("استخدم البحث والتصفية") && files["guide.html"].includes("الامتحانات التفاعلية") && files["guide.html"].includes("تثبيت MATRIX"), "The public student guide must explain real navigation and study workflows");
requireText(files["privacy.html"].includes("محاولات الامتحانات والنتائج") && files["privacy.html"].includes("المحتوى المنشور للعامة") && files["privacy.html"].includes("إحصاءات الاستخدام"), "The privacy overview must distinguish public resources, student records, and usage metrics");
requireText(seoRobots.includes("User-agent: *") && seoRobots.includes("Allow: /") && seoRobots.includes("/sitemap.xml"), "robots.txt must allow public crawling and point to the current sitemap");
requireText(Boolean(indexHtml.match(/<title>[^<]+<\/title>/i)) && Boolean(indexHtml.match(/<meta\s+name=["']description["']\s+content=["'][^"']+["']/i)), "The public homepage must have a title and a non-empty meta description");
for (const pagePath of ["index.html", "about.html", "faq.html", "guide.html", "privacy.html"]) {
  const page = files[pagePath];
  const pageCanonical = page.split('<link rel="canonical" href="')[1]?.split('"')[0] || "";
  requireText(page.includes('name="application-name" content="MATRIX"') && page.includes('name="referrer" content="strict-origin-when-cross-origin"'), pagePath + " must expose consistent application identity and referrer metadata");
  requireText(page.includes('hreflang="ar-EG" href="' + pageCanonical + '"') && page.includes('hreflang="x-default" href="' + pageCanonical + '"'), pagePath + " must declare matching Arabic and default-language canonical alternates");
  if (pagePath !== "index.html") {
    requireText(page.includes('name="author" content="MATRIX"') && page.includes('property="og:image:type" content="image/webp"') && page.includes('property="og:image:width" content="512"') && page.includes('property="og:image:height" content="512"') && page.includes('name="twitter:image:alt"'), pagePath + " must provide complete publisher and social-image metadata");
  }
}
requireText(indexHtml.includes('property="og:image:alt"') && indexHtml.includes('name="twitter:image:alt"') && indexHtml.includes('rel="alternate" type="text/plain" href="/llms.txt"'), "Social previews must include image alternatives and the public AI overview link");
const ogUrl = (indexHtml.match(/<meta\s+property=["']og:url["']\s+content=["']([^"']+)["']/i) || [])[1] || "";
const ogImage = (indexHtml.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i) || [])[1] || "";
const twitterImage = (indexHtml.match(/<meta\s+name=["']twitter:image["']\s+content=["']([^"']+)["']/i) || [])[1] || "";
requireText(Boolean(canonicalUrl) && ogUrl === canonicalUrl, "Open Graph URL must match the canonical homepage URL");
requireText(Boolean(ogImage) && ogImage === twitterImage && /\.webp(?:$|\?)/i.test(ogImage) && indexHtml.includes('property="og:image:secure_url"'), "Social previews must share a secure raster image supported by common crawlers");
requireText(indexHtml.includes('href="https://cdn.jsdelivr.net"') && indexHtml.includes('href="https://zlsmtkesrwwibhgmmmta.supabase.co"'), "The homepage must preconnect to the CDN and Supabase origins used during startup");
requireText(jsonLdBlocks.some(block => { try { return JSON.parse(block[1])["@graph"]?.some(node => node["@type"] === "WebApplication" && node.inLanguage === "ar-EG"); } catch { return false; } }), "Structured data must describe MATRIX as an Arabic web learning application");
requireText(jsonLdBlocks.some(block => { try { const graph = JSON.parse(block[1])["@graph"] || []; const org = graph.find(node => node["@type"] === "EducationalOrganization"); const page = graph.find(node => node["@type"] === "WebPage"); return org?.areaServed?.name === "Egypt" && org?.audience?.educationalRole === "student" && page?.mainEntity?.["@id"]?.endsWith("#application"); } catch { return false; } }), "Educational organization schema must identify its Egyptian student audience and main learning application");
requireText(schemaValid, "The homepage must contain valid JSON-LD structured data");
requireText(llmsOverview.includes("# MATRIX") && llmsOverview.includes("Canonical website") && llmsOverview.includes("Content and privacy boundaries") && llmsOverview.includes("Do not infer or expose student identities"), "llms.txt must describe only public MATRIX content and explicitly protect student-specific information");
requireText(indexHtml.includes('<a class="skip-link" href="#main-content">') && indexHtml.includes('<main id="main-content" class="wrap" tabindex="-1" aria-labelledby="matrixWelcomeTitle">') && indexHtml.includes('id="matrix-home-skip-navigation"') && indexHtml.includes("#main-content:focus"), "The MATRIX homepage must provide a keyboard skip link, a focusable main landmark associated with its primary heading, and visible focus styling");

const canonicalOrigin = canonicalUrl ? new URL(canonicalUrl).origin : "";
const sitemapLocations = [...seoSitemap.matchAll(/<loc>([^<]+)<\/loc>/gi)].map(match => match[1].trim());
requireText(sitemapLocations.length > 0 && new Set(sitemapLocations).size === sitemapLocations.length && sitemapLocations.every(location => { try { const url = new URL(location); return url.protocol === "https:" && url.origin === canonicalOrigin && Boolean(url.pathname); } catch { return false; } }), "The sitemap must contain unique HTTPS URLs on the canonical origin only");
const homepageGraph = jsonLdBlocks.flatMap(block => { try { const parsed = JSON.parse(block[1]); return parsed["@graph"] || [parsed]; } catch { return []; } });
const homepageOrganization = homepageGraph.find(node => node["@type"] === "EducationalOrganization");
const homepageApplication = homepageGraph.find(node => node["@type"] === "WebApplication");
const homepageEntity = homepageGraph.find(node => node["@type"] === "WebPage");
requireText(Boolean(homepageOrganization?.slogan && homepageOrganization?.knowsAbout?.length === 10 && homepageApplication?.featureList?.length === 10 && homepageEntity?.author?.["@id"] && homepageEntity?.dateModified === "2026-12-06" && homepageEntity?.primaryImageOfPage?.url && homepageEntity?.keywords?.length >= 8), "The homepage schema must identify MATRIX educational topics, ten real platform features, authorship, freshness, and its primary image");
requireText(Boolean(canonicalOrigin) && llmsOverview.includes(`- ${canonicalUrl}`), "llms.txt must identify the exact canonical homepage URL");
requireText(Boolean(canonicalOrigin) && llmsOverview.includes(`- Sitemap: ${canonicalOrigin}/sitemap.xml`), "llms.txt must link to the sitemap on the canonical origin");
requireText(Boolean(canonicalOrigin) && llmsOverview.includes(`- Crawler instructions: ${canonicalOrigin}/robots.txt`), "llms.txt must link to crawler instructions on the canonical origin");
requireText(!llmsOverview.includes("shiny-truth-4b38.mohammedsamianwer.workers.dev"), "llms.txt must not advertise the retired MATRIX hostname");

const examSearchSource = files["matrix-exam-id.js"];
requireText(examSearchSource.includes('id="matrixExamIdForm"') && examSearchSource.includes('type="submit"') && examSearchSource.includes("searchForm.addEventListener('submit'"), "Exam ID lookup must run only after explicit form submission");
requireText(!/input\.addEventListener\(['"](?:input|change)['"][\s\S]{0,240}renderResults\(/.test(examSearchSource), "Exam ID lookup must not execute while the student is typing");
requireText(examSearchSource.includes("اضغط «بحث عن بياناتي» بعد الانتهاء من كتابة الاسم.") && examSearchSource.includes("input.addEventListener('input'"), "Exam ID input must retain native typing and explain the explicit search action");

const menuMotionCss = files["matrix-agency-redesign.css"];
requireText(menuMotionCss.includes("body.matrix-menu-open .site-menu-list{transform:translateX(0)!important;visibility:visible!important}") && menuMotionCss.includes("body.matrix-menu-open .site-menu-backdrop{opacity:1!important;visibility:visible!important}"), "Detached MATRIX drawer and backdrop must use the body-level open state after portal mounting");

requireText(
  files["matrix-daily-quests.js"].includes("function renderAchievements(progress)") &&
  files["matrix-daily-quests.js"].includes("progress.best_streak") &&
  files["matrix-daily-quests.js"].includes("MATRIX ACHIEVEMENTS") &&
  files["matrix-daily-quests.css"].includes(".matrix-dq-achievement-grid") &&
  files["matrix-daily-quests.css"].includes("body.light-theme .matrix-dq-achievements"),
  "Daily quest achievements must derive from existing XP and best-streak data and support both themes",
);

requireText(
  files["matrix-exam-studio.js"].includes('pending=["processing","queued","uploaded"]') &&
  files["matrix-exam-studio.js"].includes("Date.now()-updatedAt>10*60*1000") &&
  files["matrix-exam-studio.js"].includes("متوقف — يحتاج استكمالًا") &&
  files["matrix-exam-studio.js"].includes("لم تبدأ المعالجة بعد") &&
  files["matrix-exam-studio.js"].includes("استكمال المعالجة المتوقفة") &&
  files["matrix-exam-studio.js"].includes("بدء المعالجة الآن"),
  "Exam source processing that has been idle for more than ten minutes must be visibly flagged and expose the existing safe resume action",
);

requireText(
  files["matrix-modern.css"].includes(".matrix-topbar>.brand{animation:none!important;transform:none!important}") &&
  files["matrix-modern.css"].includes(".matrix-topbar>.brand .brand-mark{animation:none!important;transform:none!important}") &&
  files["matrix-modern.css"].includes(".matrix-topbar>.brand:active{transform:none!important}") &&
  !files["matrix-modern.css"].includes("animation:matrixWordReveal") &&
  !files["matrix-modern.css"].includes("animation:matrixBrandReveal"),
  "MATRIX wordmark and brand mark must not combine entrance transforms with touch press transforms",
);


const studyToolsSource = files["matrix-ios-live.js"];
const studyToolsMarker = "/* Batches 103-105 — saved study links / sleep & energy log /";
const studyToolsStart = studyToolsSource.indexOf(studyToolsMarker);
requireText(studyToolsStart >= 0, "Batches 103-105 study tools must remain present for storage reliability tests");
if (studyToolsStart >= 0) {
  const studyToolsEnd = studyToolsSource.indexOf("/* Batches 106-108", studyToolsStart);
  const studyToolsModule = studyToolsSource.slice(studyToolsStart, studyToolsEnd >= 0 ? studyToolsEnd : undefined);
  function testStudyStorageWrite(mode) {
    const values = new Map();
    const storage = {
      setItem(key, value) {
        if (mode === "throw") throw new Error("quota exceeded");
        if (mode === "mismatch") return;
        values.set(key, String(value));
      },
      getItem(key) {
        if (mode === "read-throw") throw new Error("storage blocked");
        return mode === "mismatch" ? null : (values.has(key) ? values.get(key) : null);
      },
    };
    const sandbox = {
      window: {},
      document: { getElementById: () => null, querySelector: () => null, readyState: "complete", addEventListener() {} },
      localStorage: storage,
      setInterval: () => 1,
      clearInterval() {},
      Date, JSON, String, Number, Math, Object, Array,
    };
    try {
      vm.runInNewContext(studyToolsModule, sandbox, { filename: "matrix-ios-live.js Batches 103-105", timeout: 1000 });
      return sandbox.window.__mx103105.write("matrix-test", { ok: true });
    } catch { return "exception"; }
  }
  requireText(testStudyStorageWrite("success") === true, "Study-tool storage writes must verify successful persistence");
  requireText(testStudyStorageWrite("throw") === false, "Study-tool storage quota errors must be reported as failed writes");
  requireText(testStudyStorageWrite("mismatch") === false, "Study-tool storage readback mismatches must be reported as failed writes");
  requireText(testStudyStorageWrite("read-throw") === false, "Study-tool storage read errors must be reported as failed writes");
  requireText(
    (studyToolsModule.match(/if \(!write\(/g) || []).length === 4 &&
    studyToolsModule.includes("تعذر حفظ الرابط") &&
    studyToolsModule.includes("تعذر حفظ سجل النوم") &&
    studyToolsModule.includes("تعذر حفظ عدد الأسئلة") &&
    studyToolsModule.includes("تعذر حفظ التغيير"),
    "All four study-tool save/delete actions must preserve form state and notify the student when storage fails",
  );
}

if (errors.length) {
  console.error(`MATRIX pre-deploy checks failed (${errors.length} issue(s), ${checks} checks):`);
  for (const error of errors) console.error(` - ${error}`);
  process.exitCode = 1;
} else {
  console.log(`MATRIX pre-deploy checks passed: ${checks} checks, JavaScript syntax, local assets, PWA shell, deployment config, secret-key guard, ignored internal files, and security headers.`);
}
