/* MATRIX AI Exam Studio — admin-only interface. Loaded after the main app script. */
(() => {
  "use strict";

  const state = { capabilities: null, sources: [], draftId: null, busy: false };

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[char]);
  }

  function showMessage(message, kind = "info") {
    const box = document.getElementById("matrixExamStudioMessage");
    if (!box) return;
    box.className = kind === "error" ? "error-msg" : kind === "success" ? "success-msg" : "matrix-exam-studio-note";
    box.textContent = message;
  }

  function setProgress(value, label = "") {
    const wrap = document.getElementById("matrixExamStudioProgress");
    const fill = wrap?.querySelector("span");
    if (!wrap || !fill) return;
    wrap.hidden = !label;
    fill.style.width = `${Math.max(0, Math.min(100, value))}%`;
    wrap.setAttribute("aria-label", label || "تقدم المعالجة");
    if (label) showMessage(label);
  }

  async function call(action, payload = {}) {
    if (!db) throw new Error("اتصال قاعدة البيانات غير متاح.");
    const { data, error } = await db.functions.invoke("matrix-exam-studio", { body: { action, ...payload } });
    if (error) throw new Error(data?.error || error.message || "تعذر الاتصال بخدمة الامتحانات الذكية.");
    if (data?.error) throw new Error(data.error);
    return data;
  }

  function splitText(text, maxChars = 45000) {
    const chunks = [];
    let start = 0;
    while (start < text.length) {
      let end = Math.min(start + maxChars, text.length);
      if (end < text.length) {
        let boundary = text.lastIndexOf("\n\n", end);
        if (boundary > start + maxChars * 0.6) end = boundary + 2;
        else {
          boundary = text.lastIndexOf("\n", end);
          if (boundary > start + maxChars * 0.6) end = boundary + 1;
        }
      }
      if (end <= start) end = Math.min(start + maxChars, text.length);
      chunks.push({
        chunk_index: chunks.length,
        content: text.slice(start, end),
        source_location: { char_start: start, char_end: end, part: chunks.length + 1 },
      });
      start = end;
    }
    return chunks;
  }

  async function loadSources() {
    const result = await call("list-sources");
    state.sources = Array.isArray(result.sources) ? result.sources : [];
    renderSources();
  }

  function renderSources() {
    const box = document.getElementById("matrixExamStudioSources");
    if (!box) return;
    if (!state.sources.length) {
      box.innerHTML = '<div class="empty">لا توجد مصادر محفوظة حتى الآن.</div>';
      return;
    }
    box.innerHTML = state.sources.map((source) => {
      const total = Number(source.chunk_count || 0);
      const done = Number(source.processed_chunk_count || 0);
      const status = source.draft_status || source.processing_status || "جديد";
      return `<article class="matrix-exam-studio-source">
        <div><strong>${escapeHtml(source.title)}</strong><small>${escapeHtml(source.subject)} · ${escapeHtml(source.content_kind || "غير مصنف")}</small></div>
        <div class="matrix-exam-studio-source-meta"><span>${escapeHtml(status)}</span><span>${done}/${total} جزء</span></div>
        <div class="matrix-exam-studio-source-actions">
          ${source.draft_id ? `<button class="btn btn-ghost btn-small" type="button" data-open-draft="${escapeHtml(source.draft_id)}">فتح المراجعة</button>` : ""}
          ${source.processing_status !== "ready" && total ? `<button class="btn btn-ghost btn-small" type="button" data-resume-source="${escapeHtml(source.id)}">استكمال التحليل</button>` : ""}
        </div>
      </article>`;
    }).join("");
    box.querySelectorAll("[data-open-draft]").forEach((button) => button.addEventListener("click", () => openDraft(button.dataset.openDraft)));
    box.querySelectorAll("[data-resume-source]").forEach((button) => button.addEventListener("click", () => processSource(button.dataset.resumeSource)));
  }

  async function load() {
    if (typeof ensureAdmin === "function" && !ensureAdmin()) return;
    try {
      state.capabilities = await call("capabilities");
      await loadSources();
      if (!state.capabilities.ai_configured) {
        showMessage("خدمة الذكاء الاصطناعي لم تُفعّل بعد. يمكنك حفظ النص الآن، لكن التحليل يحتاج إلى إعداد OPENAI_API_KEY كسرّ داخل Supabase Edge Function Secrets.", "error");
      } else {
        showMessage("خدمة التحليل جاهزة. الصق مصدرًا جديدًا أو افتح مصدرًا محفوظًا.", "success");
      }
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  async function create() {
    if (state.busy || (typeof ensureAdmin === "function" && !ensureAdmin())) return;
    const title = document.getElementById("matrixExamStudioTitle")?.value.trim() || "";
    const subject = document.getElementById("matrixExamStudioSubject")?.value.trim() || "";
    const text = document.getElementById("matrixExamStudioText")?.value || "";
    if (!title || !subject || !text.trim()) {
      showMessage("أدخل اسم المصدر والمادة والصق النص أولًا.", "error");
      return;
    }
    const button = document.getElementById("matrixExamStudioCreateButton");
    state.busy = true;
    if (button) button.disabled = true;
    try {
      if (!state.capabilities) state.capabilities = await call("capabilities");
      const chunks = splitText(text);
      showMessage(`جارٍ حفظ المصدر وتقسيم النص إلى ${chunks.length.toLocaleString("ar-EG")} جزءًا دون حذف أي مقطع...`);
      const created = await call("create-source", { title, subject, source_type: "text" });
      for (let offset = 0; offset < chunks.length; offset += 10) {
        const batch = chunks.slice(offset, offset + 10);
        await call("append-chunks", { source_id: created.source.id, chunks: batch });
        const percent = Math.round(Math.min(100, ((offset + batch.length) / chunks.length) * 100));
        setProgress(percent, `تم حفظ ${Math.min(offset + batch.length, chunks.length)} من ${chunks.length} جزءًا...`);
      }
      document.getElementById("matrixExamStudioText").value = "";
      await loadSources();
      state.draftId = created.draft.id;
      if (!state.capabilities.ai_configured) {
        showMessage("تم حفظ المصدر بأجزائه بنجاح. أضف OPENAI_API_KEY إلى Supabase Edge Function Secrets ثم اضغط «استكمال التحليل».", "success");
        setProgress(100, "");
        return;
      }
      state.busy = false;\n      await processSource(created.source.id);
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      state.busy = false;
      if (button) button.disabled = false;
    }
  }

  async function processSource(sourceId) {
    if (state.busy) return;
    state.busy = true;
    const button = document.getElementById("matrixExamStudioCreateButton");
    if (button) button.disabled = true;
    try {
      if (!state.capabilities) state.capabilities = await call("capabilities");
      if (!state.capabilities.ai_configured) throw new Error("لم يتم إعداد OPENAI_API_KEY على الخادم بعد.");
      let done = false;
      let calls = 0;
      while (!done && calls < 2000) {
        const result = await call("analyze-next", { source_id: sourceId });
        calls += 1;
        if (result.busy) {
          await new Promise((resolve) => setTimeout(resolve, 1200));
          continue;
        }
        if (result.done) {
          done = true;
          break;
        }
        const total = Number(result.total_chunks || 0);
        const processed = Number(result.processed_chunks || 0);
        setProgress(total ? processed / total * 100 : 0, `التحليل الذكي: ${processed} من ${total} جزءًا · ${(result.original_questions_found || 0).toLocaleString("ar-EG")} سؤال أصلي في الجزء الأخير`);
      }
      if (!done) throw new Error("وصلنا إلى حد أمان المعالجة في هذه الجلسة. اضغط استكمال التحليل للمتابعة.");
      setProgress(100, "");
      await loadSources();
      const source = state.sources.find((item) => item.id === sourceId);
      if (source?.draft_id) await openDraft(source.draft_id);
      showMessage("اكتملت قراءة الأجزاء. راجع الفصول والأسئلة قبل الاعتماد أو النشر.", "success");
    } catch (error) {
      showMessage(error.message, "error");
      await loadSources().catch(() => {});
    } finally {
      state.busy = false;
      if (button) button.disabled = false;
    }
  }

  async function openDraft(draftId) {
    try {
      const result = await call("get-draft", { draft_id: draftId });
      state.draftId = draftId;
      renderDraft(result);
      const workspace = document.getElementById("matrixExamStudioWorkspace");
      workspace?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  function renderDraft(result) {
    const workspace = document.getElementById("matrixExamStudioWorkspace");
    if (!workspace) return;
    const draft = result.draft || {};
    const questions = Array.isArray(result.questions) ? result.questions : [];
    const chapters = Array.isArray(draft.chapters) ? draft.chapters : [];
    const groups = new Map();
    for (const question of questions) {
      const key = question.chapter_key || "unknown";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(question);
    }
    const allChapters = chapters.slice();
    for (const [key, group] of groups) {
      if (!allChapters.some((chapter) => chapter.key === key)) {
        allChapters.push({ key, title: group[0]?.chapter_title || key });
      }
    }
    const chaptersHtml = allChapters.map((chapter) => {
      const group = groups.get(chapter.key) || [];
      const original = group.filter((q) => q.origin === "original").length;
      const generated = group.filter((q) => q.origin === "generated").length;
      const approved = group.filter((q) => q.review_status === "approved").length;
      const canGenerate = draft.content_kind !== "exam";
      return `<section class="matrix-exam-studio-chapter">
        <div class="matrix-exam-studio-chapter-head">
          <div><h4>${escapeHtml(chapter.title || chapter.key)}</h4><small>${group.length} سؤال · أصلي: ${original} · مولد: ${generated} · معتمد: ${approved}</small></div>
          ${canGenerate ? `<button class="btn btn-ghost btn-small" type="button" data-generate-chapter="${escapeHtml(chapter.key)}">إنشاء 30 صح/خطأ + 30 اختيار</button>` : ""}
        </div>
        <div class="matrix-exam-studio-questions">${group.map(renderQuestion).join("") || '<div class="empty">لم تُستخرج أسئلة لهذا الفصل بعد. إذا كان المحتوى شرحًا، استخدم زر إنشاء الأسئلة.</div>'}</div>
      </section>`;
    }).join("");
    workspace.innerHTML = `<div class="matrix-exam-studio-draft-head">
      <div><h3>${escapeHtml(draft.title)} — ${escapeHtml(draft.subject)}</h3><p>نوع المصدر: ${escapeHtml(draft.content_kind || "غير محدد")} · الحالة: ${escapeHtml(draft.status || "مسودة")} · الفصول: ${allChapters.length} · الأسئلة: ${questions.length}</p></div>
      <div class="matrix-exam-studio-actions"><button class="btn btn-ghost btn-small" type="button" id="matrixExamStudioReloadDraft">تحديث</button><button class="btn btn-red btn-small" type="button" id="matrixExamStudioPublish">اعتماد ونشر الفصول</button></div>
    </div>
    ${chaptersHtml || '<div class="empty">لم يتم اكتشاف فصول بعد. تأكد من اكتمال تحليل المصدر.</div>'}`;
    workspace.querySelector("#matrixExamStudioReloadDraft")?.addEventListener("click", () => openDraft(draft.id));
    workspace.querySelector("#matrixExamStudioPublish")?.addEventListener("click", publishDraft);
    workspace.querySelectorAll("[data-generate-chapter]").forEach((button) => button.addEventListener("click", () => generateChapter(button.dataset.generateChapter)));
    workspace.querySelectorAll("[data-question-action]").forEach((button) => button.addEventListener("click", () => {
      const card = button.closest("[data-question-id]");
      const id = card?.dataset.questionId;
      if (!id) return;
      if (button.dataset.questionAction === "save") saveQuestion(id, card);
      if (button.dataset.questionAction === "approve") reviewQuestion(id, "approved");
      if (button.dataset.questionAction === "reject") reviewQuestion(id, "rejected");
    }));
  }

  function renderQuestion(question) {
    const id = escapeHtml(question.id);
    const options = Array.isArray(question.options) ? question.options.join("\n") : "";
    const flags = Array.isArray(question.quality_flags) ? question.quality_flags.join("، ") : "";
    const status = question.review_status === "approved" ? "معتمد" : question.review_status === "rejected" ? "مستبعد" : "بانتظار المراجعة";
    const origin = question.origin === "original" ? "سؤال أصلي مستخرج" : question.origin === "generated" ? "سؤال مولد من المصدر" : "سؤال يدوي";
    return `<article class="matrix-exam-studio-question" data-question-id="${id}">
      <div class="matrix-exam-studio-question-meta"><span>${escapeHtml(origin)}</span><span>${escapeHtml(status)}</span>${flags ? `<strong>تنبيه: ${escapeHtml(flags)}</strong>` : ""}</div>
      <label class="field-label">نص السؤال</label><textarea class="area" data-field="question" rows="2">${escapeHtml(question.question)}</textarea>
      <div class="form-grid"><div><label class="field-label">الاختيارات — كل اختيار في سطر</label><textarea class="area" data-field="options" rows="4">${escapeHtml(options)}</textarea></div><div><label class="field-label">رقم الإجابة الصحيحة (يبدأ من 0)</label><input class="field" data-field="answer" type="number" min="0" value="${question.answer_index ?? ""}"><label class="field-label">شرح الإجابة</label><textarea class="area" data-field="explanation" rows="2">${escapeHtml(question.explanation || "")}</textarea></div></div>
      <label class="field-label">اقتباس حرفي يثبت مصدر السؤال</label><textarea class="area" data-field="source_excerpt" rows="3">${escapeHtml(question.source_excerpt || "")}</textarea>
      <div class="matrix-exam-studio-actions"><button class="btn btn-ghost btn-small" type="button" data-question-action="save">حفظ التعديل</button><button class="btn btn-ghost btn-small" type="button" data-question-action="approve">اعتماد السؤال</button><button class="btn btn-ghost btn-small" type="button" data-question-action="reject">استبعاد</button></div>
    </article>`;
  }

  async function saveQuestion(id, card) {
    try {
      const question = card.querySelector('[data-field="question"]').value;
      const options = card.querySelector('[data-field="options"]').value.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
      const answer = Number(card.querySelector('[data-field="answer"]').value);
      const explanation = card.querySelector('[data-field="explanation"]').value;
      const source_excerpt = card.querySelector('[data-field="source_excerpt"]').value;
      await call("update-question", { question, options, answer_index: answer, explanation, source_excerpt, question_id: id });
      await openDraft(state.draftId);
      showMessage("تم حفظ السؤال. يلزم اعتماده مرة أخرى بعد التعديل.", "success");
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  async function reviewQuestion(id, review_status) {
    try {
      await call("review-question", { question_id: id, review_status });
      await openDraft(state.draftId);
      showMessage(review_status === "approved" ? "تم اعتماد السؤال." : "تم استبعاد السؤال.", "success");
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  async function generateChapter(chapterKey) {
    try {
      showMessage("جارٍ إنشاء الأسئلة من الأدلة المرتبطة بهذا الفصل...");
      const result = await call("generate-chapter", { draft_id: state.draftId, chapter_key: chapterKey, true_false_count: 30, multiple_choice_count: 30 });
      await openDraft(state.draftId);
      showMessage(`تم إنشاء ${result.generated} سؤالًا: ${result.true_false} صح/خطأ و${result.multiple_choice} اختيار متعدد. النقص عن المطلوب: ${result.shortfall}.`, result.shortfall ? "error" : "success");
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  async function publishDraft() {
    if (!state.draftId || !confirm("سيتم نشر الفصول كأسئلة امتحانات تظهر للطلاب داخل MATRIX بعد اعتماد جميع الأسئلة. هل تريد المتابعة؟")) return;
    try {
      const result = await call("publish-draft", { draft_id: state.draftId });
      await loadSources();
      showMessage(`تم نشر ${result.count} امتحان/فصل بنجاح. أصبحت الامتحانات متاحة في قسم الامتحانات.`, "success");
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  const originalShowAdminView = window.showAdminView;
  if (typeof originalShowAdminView === "function" && !window.__matrixExamStudioWrapped) {
    window.showAdminView = function(view, button) {
      originalShowAdminView.call(this, view, button);
      if (view === "examstudio") load();
    };
    window.__matrixExamStudioWrapped = true;
  }

  window.matrixExamStudioLoad = load;
  window.matrixExamStudioCreate = create;
})();
