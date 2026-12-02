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
      const unreadable = Array.isArray(source.report?.unreadable_pages) ? source.report.unreadable_pages.length : 0;
      const warnings = Array.isArray(source.report?.extraction_warnings) ? source.report.extraction_warnings.length : 0;
      return `<article class="matrix-exam-studio-source">
        <div><strong>${escapeHtml(source.title)}</strong><small>${escapeHtml(source.subject)} · ${escapeHtml(source.content_kind || "غير مصنف")}</small></div>
        <div class="matrix-exam-studio-source-meta"><span>${escapeHtml(status)}</span><span>${done}/${total} جزء</span>${unreadable ? `<strong>صفحات غير مقروءة: ${unreadable}</strong>` : ""}${warnings ? `<span>تنبيهات استخراج: ${warnings}</span>` : ""}</div>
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
      state.busy = false;
      await processSource(created.source.id);
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      state.busy = false;
      if (button) button.disabled = false;
    }
  }


  function textChunks(text, location = {}) {
    return splitText(text).map((chunk) => ({ ...chunk, source_location: { ...location, ...chunk.source_location } }));
  }

  function htmlToText(raw) {
    const doc = new DOMParser().parseFromString(raw, "text/html");
    doc.querySelectorAll("script,style,noscript,iframe,svg,canvas,form").forEach((node) => node.remove());
    const blocks = Array.from(doc.body.querySelectorAll("h1,h2,h3,h4,h5,h6,p,li,td,th,blockquote,pre"))
      .map((node) => (node.textContent || "").replace(/\s+/g, " ").trim()).filter(Boolean);
    return [doc.title || "", ...blocks].filter(Boolean).join("\n");
  }

  function rtfToText(raw) {
    return raw.replace(/\\par[d]?/gi, "\n").replace(/\\line/gi, "\n")
      .replace(/\\'[0-9a-f]{2}/gi, (hex) => String.fromCharCode(parseInt(hex.slice(2), 16)))
      .replace(/\\[a-z]+-?\d* ?/gi, "").replace(/[{}]/g, "").replace(/\\\\/g, "\\").trim();
  }

  async function extractDocx(file) {
    const zip = await JSZip.loadAsync(file);
    const part = zip.file("word/document.xml");
    if (!part) throw new Error("ملف Word لا يحتوي على document.xml صالح.");
    const xml = new DOMParser().parseFromString(await part.async("text"), "application/xml");
    if (xml.querySelector("parsererror")) throw new Error("تعذر قراءة بنية ملف Word.");
    const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const paragraphs = Array.from(xml.getElementsByTagNameNS(ns, "p")).map((p) =>
      Array.from(p.getElementsByTagNameNS(ns, "t")).map((t) => t.textContent || "").join("")
    ).filter((x) => x.trim());
    return textChunks(paragraphs.join("\n"), { format: "docx", file_name: file.name });
  }

  async function extractPptx(file) {
    const zip = await JSZip.loadAsync(file);
    const paths = Object.keys(zip.files).filter((x) => /^ppt\/slides\/slide\d+\.xml$/i.test(x))
      .sort((a, b) => Number(a.match(/slide(\d+)/i)?.[1] || 0) - Number(b.match(/slide(\d+)/i)?.[1] || 0));
    const ns = "http://schemas.openxmlformats.org/drawingml/2006/main", chunks = [];
    for (let i = 0; i < paths.length; i++) {
      const xml = new DOMParser().parseFromString(await zip.file(paths[i]).async("text"), "application/xml");
      const paras = Array.from(xml.getElementsByTagNameNS(ns, "p")).map((p) =>
        Array.from(p.getElementsByTagNameNS(ns, "t")).map((t) => t.textContent || "").join("")
      ).filter((x) => x.trim());
      if (paras.length) chunks.push(...textChunks("[الشريحة " + (i + 1) + "]\n" + paras.join("\n"), { format: "pptx", slide: i + 1 }));
    }
    if (!chunks.length) throw new Error("لم نعثر على نص قابل للقراءة في شرائح PowerPoint.");
    return chunks;
  }

  async function extractPdf(file, sourceId, aiConfigured) {
    const pdfjs = await import("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const chunks = [], unreadablePages = [], warnings = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageText = content.items.map((item) => item.str || "").join(" ").replace(/\s+/g, " ").trim();
      if (pageText.length >= 35) {
        chunks.push(...textChunks(pageText, { format: "pdf", page: pageNumber, ocr: false, file_name: file.name }));
        continue;
      }
      if (!aiConfigured) { unreadablePages.push(pageNumber); continue; }
      try {
        let viewport = page.getViewport({ scale: 1.3 });
        const canvas = document.createElement("canvas"), context = canvas.getContext("2d");
        if (!context) throw new Error("تعذر تجهيز صورة الصفحة.");
        canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
        await page.render({ canvasContext: context, viewport }).promise;
        let imageData = canvas.toDataURL("image/jpeg", 0.5);
        if (imageData.length > 1900000) {
          viewport = page.getViewport({ scale: 0.9 });
          canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
          await page.render({ canvasContext: context, viewport }).promise;
          imageData = canvas.toDataURL("image/jpeg", 0.42);
        }
        if (imageData.length > 2000000) throw new Error("صورة الصفحة أكبر من حد OCR.");
        const ocr = await call("ocr-page", { source_id: sourceId, page_number: pageNumber, image_data_url: imageData });
        if (!ocr.text || !ocr.text.trim()) unreadablePages.push(pageNumber);
        else {
          chunks.push(...textChunks(ocr.text, { format: "pdf", page: pageNumber, ocr: true, ocr_confidence: ocr.confidence, file_name: file.name }));
          if (ocr.confidence < 0.75) warnings.push("صفحة PDF رقم " + pageNumber + ": دقة OCR منخفضة وتحتاج مراجعة.");
        }
      } catch (error) {
        unreadablePages.push(pageNumber);
        warnings.push("تعذر OCR للصفحة " + pageNumber + ": " + error.message);
      }
    }
    return { chunks, unreadablePages, warnings };
  }

  async function parseFile(file, sourceId, aiConfigured) {
    const ext = (file.name || "").split(".").pop().toLowerCase();
    if (["txt", "md"].includes(ext)) return { chunks: textChunks(await file.text(), { format: ext, file_name: file.name }), unreadablePages: [], warnings: [] };
    if (ext === "rtf") return { chunks: textChunks(rtfToText(await file.text()), { format: "rtf", file_name: file.name }), unreadablePages: [], warnings: [] };
    if (["html", "htm"].includes(ext)) return { chunks: textChunks(htmlToText(await file.text()), { format: "html", file_name: file.name }), unreadablePages: [], warnings: [] };
    if (ext === "docx") return { chunks: (await extractDocx(file)).map((x) => ({ ...x, source_location: { ...x.source_location, file_name: file.name } })), unreadablePages: [], warnings: [] };
    if (ext === "pptx") return { chunks: (await extractPptx(file)).map((x) => ({ ...x, source_location: { ...x.source_location, file_name: file.name } })), unreadablePages: [], warnings: [] };
    if (ext === "pdf") return extractPdf(file, sourceId, aiConfigured);
    if (ext === "zip") {
      const zip = await JSZip.loadAsync(file);
      const entries = Object.values(zip.files).filter((entry) => !entry.dir && /\.(txt|md|rtf|html?|pdf|docx|pptx)$/i.test(entry.name)).sort((a, b) => a.name.localeCompare(b.name));
      if (!entries.length) throw new Error("ملف ZIP لا يحتوي مستندات مدعومة.");
      if (entries.length > 50) throw new Error("ملف ZIP يحتوي أكثر من 50 مستندًا؛ قسّمه إلى حزم أصغر.");
      const size = entries.reduce((sum, entry) => sum + (entry._data?.uncompressedSize || 0), 0);
      if (size > 100 * 1024 * 1024) throw new Error("الحجم المفكوك لملف ZIP يتجاوز 100 ميجابايت.");
      const result = { chunks: [], unreadablePages: [], warnings: [] };
      for (const entry of entries) {
        const blob = await entry.async("blob");
        const child = new File([blob], entry.name.split("/").pop(), { type: blob.type });
        const parsed = await parseFile(child, sourceId, aiConfigured);
        result.chunks.push(...parsed.chunks.map((chunk) => ({ ...chunk, source_location: { ...chunk.source_location, archive_entry: entry.name } })));
        result.unreadablePages.push(...parsed.unreadablePages);
        result.warnings.push(...parsed.warnings);
      }
      return result;
    }
    throw new Error("نوع الملف غير مدعوم. استخدم TXT أو PDF أو DOCX أو PPTX أو HTML أو ZIP.");
  }

  async function appendChunks(sourceId, chunks) {
    for (let offset = 0; offset < chunks.length; offset += 10) {
      const batch = chunks.slice(offset, offset + 10).map((chunk, index) => ({ ...chunk, chunk_index: offset + index }));
      await call("append-chunks", { source_id: sourceId, chunks: batch });
      setProgress(Math.min(100, ((offset + batch.length) / chunks.length) * 100), "حفظ المحتوى: " + Math.min(offset + batch.length, chunks.length) + " من " + chunks.length + " جزءًا...");
    }
  }

  async function createFromFile(sourceType = "file", sourceUrl = null) {
    if (state.busy || (typeof ensureAdmin === "function" && !ensureAdmin())) return;
    const file = document.getElementById("matrixExamStudioFile")?.files?.[0];
    const title = document.getElementById("matrixExamStudioTitle")?.value.trim() || file?.name || "";
    const subject = document.getElementById("matrixExamStudioSubject")?.value.trim() || "";
    if (!file || !subject || !title) return showMessage("اختر ملفًا وأدخل اسم المادة واسم المصدر.", "error");
    if (file.size > 52428800) return showMessage("الحد الأقصى لحجم الملف 50 ميجابايت.", "error");
    state.busy = true;
    const button = document.getElementById("matrixExamStudioFileButton");
    if (button) button.disabled = true;
    try {
      if (!state.capabilities) state.capabilities = await call("capabilities");
      const created = await call("create-source", { title, subject, source_type: sourceType, source_url: sourceUrl, original_file_name: file.name, mime_type: file.type || "application/octet-stream", byte_size: file.size });
      const safeName = file.name.normalize("NFKC").replace(/[^\p{L}\p{N}._-]+/gu, "_").slice(0, 120) || "source.bin";
      const storagePath = created.source.id + "/" + safeName;
      const { error: uploadError } = await db.storage.from("matrix-exam-sources").upload(storagePath, file, { upsert: false, contentType: file.type || "application/octet-stream" });
      if (uploadError) throw new Error(uploadError.message || "تعذر رفع الملف إلى التخزين الخاص.");
      await call("attach-file", { source_id: created.source.id, storage_path: storagePath });
      const parsed = await parseFile(file, created.source.id, Boolean(state.capabilities.ai_configured));
      if (parsed.unreadablePages.length || parsed.warnings.length) await call("record-source-issues", { source_id: created.source.id, unreadable_pages: parsed.unreadablePages, warnings: parsed.warnings });
      if (!parsed.chunks.length) throw new Error("لم نستطع استخراج نص قابل للقراءة. تحقق من الملف أو فعّل OCR ثم أعد رفعه.");
      await appendChunks(created.source.id, parsed.chunks);
      await loadSources();
      if (!state.capabilities.ai_configured) {
        showMessage("تم حفظ الملف واستخراج " + parsed.chunks.length + " جزءًا. أضف OPENAI_API_KEY إلى Supabase لاستكمال التحليل وOCR.", "success");
        return;
      }
      state.busy = false;
      await processSource(created.source.id);
      if (parsed.unreadablePages.length) showMessage("صفحات لم تُقرأ: " + parsed.unreadablePages.join("، ") + ". لن يسمح النظام بالنشر قبل معالجة النقص.", "error");
    } catch (error) {
      showMessage(error.message, "error");
      await loadSources().catch(() => {});
    } finally {
      state.busy = false;
      if (button) button.disabled = false;
    }
  }

  async function createFromBlob(file, sourceType, sourceUrl, title, subject) {
    if (state.busy) return;
    state.busy = true;
    try {
      if (!state.capabilities) state.capabilities = await call("capabilities");
      const created = await call("create-source", { title, subject, source_type: sourceType, source_url: sourceUrl, original_file_name: file.name, mime_type: file.type || "application/octet-stream", byte_size: file.size });
      const safeName = file.name.normalize("NFKC").replace(/[^\p{L}\p{N}._-]+/gu, "_").slice(0, 120) || "source.bin";
      const storagePath = created.source.id + "/" + safeName;
      const { error: uploadError } = await db.storage.from("matrix-exam-sources").upload(storagePath, file, { upsert: false, contentType: file.type || "application/octet-stream" });
      if (uploadError) throw new Error(uploadError.message || "تعذر حفظ ملف الرابط.");
      await call("attach-file", { source_id: created.source.id, storage_path: storagePath });
      const parsed = await parseFile(file, created.source.id, Boolean(state.capabilities.ai_configured));
      if (parsed.unreadablePages.length || parsed.warnings.length) await call("record-source-issues", { source_id: created.source.id, unreadable_pages: parsed.unreadablePages, warnings: parsed.warnings });
      if (!parsed.chunks.length) throw new Error("لم نستطع استخراج نص من الملف المرتبط بالرابط.");
      await appendChunks(created.source.id, parsed.chunks);
      await loadSources();
      state.busy = false;
      if (state.capabilities.ai_configured) await processSource(created.source.id);
      else showMessage("تم حفظ الملف المرتبط بالرابط. يلزم إعداد مفتاح الذكاء الاصطناعي لاستكمال التحليل.", "success");
    } catch (error) {
      showMessage(error.message, "error");
    } finally {
      state.busy = false;
    }
  }

  async function createFromUrl() {
    if (state.busy || (typeof ensureAdmin === "function" && !ensureAdmin())) return;
    const urlText = document.getElementById("matrixExamStudioUrl")?.value.trim() || "";
    const title = document.getElementById("matrixExamStudioTitle")?.value.trim() || "";
    const subject = document.getElementById("matrixExamStudioSubject")?.value.trim() || "";
    if (!urlText || !subject) return showMessage("أدخل رابط المصدر واسم المادة.", "error");
    let url;
    try { url = new URL(urlText); if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error("invalid"); }
    catch { return showMessage("الرابط غير صالح. استخدم رابط HTTP أو HTTPS عام.", "error"); }
    state.busy = true;
    const button = document.getElementById("matrixExamStudioUrlButton");
    if (button) button.disabled = true;
    try {
      if (!state.capabilities) state.capabilities = await call("capabilities");
      showMessage("جارٍ محاولة قراءة الرابط العام. قد تمنع بعض المواقع القراءة المباشرة أو تتطلب تسجيل الدخول...");
      const response = await fetch(url.href, { redirect: "follow", credentials: "omit" });
      if (!response.ok) throw new Error("الموقع أعاد حالة " + response.status + ". قد يحتاج إلى تسجيل دخول أو يمنع الوصول.");
      const length = Number(response.headers.get("content-length") || 0);
      if (length > 10485760) throw new Error("حجم الصفحة يتجاوز 10 ميجابايت.");
      const blob = await response.blob();
      if (blob.size > 10485760) throw new Error("حجم الصفحة يتجاوز 10 ميجابايت.");
      const type = response.headers.get("content-type") || blob.type || "";
      const fileName = decodeURIComponent(url.pathname.split("/").pop() || "source").slice(0, 180);
      if (/pdf|wordprocessingml|presentationml|octet-stream|zip|rtf/i.test(type) || /\.(pdf|docx|pptx|zip|rtf)$/i.test(fileName)) {
        const ext = /\.([a-z0-9]+)$/i.exec(fileName)?.[1] || (type.includes("pdf") ? "pdf" : "docx");
        const file = new File([blob], fileName.includes(".") ? fileName : "source." + ext, { type });
        state.busy = false;
        await createFromBlob(file, "url", url.href, title || file.name, subject);
        return;
      }
      if (!type.includes("text/html") && !type.includes("text/plain") && !type.includes("application/xhtml")) throw new Error("نوع محتوى الرابط غير مدعوم. نزّل الملف وارفعه مباشرة.");
      const raw = await blob.text();
      const sourceText = type.includes("html") ? htmlToText(raw) : raw;
      if (!sourceText.trim()) throw new Error("لم نعثر على نص قابل للقراءة في الصفحة.");
      const created = await call("create-source", { title: title || url.hostname, subject, source_type: "url", source_url: url.href });
      const chunks = textChunks(sourceText, { source_url: url.href });
      await appendChunks(created.source.id, chunks);
      await loadSources();
      state.busy = false;
      if (state.capabilities.ai_configured) await processSource(created.source.id);
      else showMessage("تم حفظ نص الرابط. أضف مفتاح الذكاء الاصطناعي إلى Supabase ثم استكمل التحليل.", "success");
    } catch (error) {
      showMessage(error.message || "تعذرت قراءة الرابط من المتصفح. قد يمنع الموقع الوصول الخارجي؛ جرّب تنزيل الملف أو نسخ النص.", "error");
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
    const chaptersHtml = allChapters.map((chapter, chapterIndex) => {
      const group = groups.get(chapter.key) || [];
      const original = group.filter((q) => q.origin === "original").length;
      const generated = group.filter((q) => q.origin === "generated").length;
      const approved = group.filter((q) => q.review_status === "approved").length;
      const canGenerate = draft.content_kind !== "exam";
      const questionsHtml = group.map((q, index) => renderQuestion(q, index, group.length)).join("");
      return `<section class="matrix-exam-studio-chapter" data-chapter-key="${escapeHtml(chapter.key)}">
        <div class="matrix-exam-studio-chapter-head">
          <div><h4>${escapeHtml(chapter.title || chapter.key)}</h4><small>${group.length} سؤال · أصلي: ${original} · مولد: ${generated} · معتمد: ${approved}</small></div>
          <div class="matrix-exam-studio-chapter-tools">
            <input class="field" data-chapter-title value="${escapeHtml(chapter.title || chapter.key)}" aria-label="اسم الفصل">
            <button class="btn btn-ghost btn-small" type="button" data-chapter-action="rename">حفظ الاسم</button>
            <button class="btn btn-ghost btn-small" type="button" data-chapter-action="up" ${chapterIndex === 0 ? "disabled" : ""}>↑</button>
            <button class="btn btn-ghost btn-small" type="button" data-chapter-action="down" ${chapterIndex === allChapters.length - 1 ? "disabled" : ""}>↓</button>
            <button class="btn btn-ghost btn-small" type="button" data-chapter-action="delete">حذف الفصل</button>
            ${canGenerate ? `<button class="btn btn-ghost btn-small" type="button" data-generate-chapter="${escapeHtml(chapter.key)}">إنشاء 30 صح/خطأ + 30 اختيار</button>` : ""}
          </div>
        </div>
        <div class="matrix-exam-studio-questions">${questionsHtml || '<div class="empty">لم تُستخرج أسئلة لهذا الفصل بعد. إذا كان المحتوى شرحًا، استخدم زر إنشاء الأسئلة.</div>'}</div>
        <details class="matrix-exam-studio-manual"><summary>إضافة سؤال يدوي إلى هذا الفصل</summary>
          <label class="field-label">نص السؤال</label><textarea class="area" rows="2" data-manual-field="question"></textarea>
          <div class="form-grid">
            <div><label class="field-label">نوع السؤال</label><select class="field" data-manual-field="type"><option value="multiple_choice">اختيار من متعدد</option><option value="true_false">صح أو خطأ</option><option value="other">نوع آخر</option></select></div>
            <div><label class="field-label">رقم الإجابة الصحيحة (يبدأ من 0)</label><input class="field" type="number" min="0" value="0" data-manual-field="answer"></div>
          </div>
          <label class="field-label">الاختيارات — كل اختيار في سطر (للصح والخطأ: صح ثم غلط)</label><textarea class="area" rows="4" data-manual-field="options">صح
غلط</textarea>
          <label class="field-label">اقتباس حرفي من المصدر</label><textarea class="area" rows="3" data-manual-field="source_excerpt"></textarea>
          <label class="field-label">شرح الإجابة (اختياري)</label><textarea class="area" rows="2" data-manual-field="explanation"></textarea>
          <label class="field-label">الهدف التعليمي (اختياري)</label><input class="field" data-manual-field="objective">
          <label class="field-label">المستوى المعرفي</label><select class="field" data-manual-field="level"><option value="unknown">غير محدد</option><option value="remembering">التذكر</option><option value="understanding">الفهم</option><option value="discrimination">التمييز</option><option value="application">التطبيق</option><option value="analysis">التحليل</option></select>
          <button class="btn btn-red btn-small" type="button" data-add-manual-question>إضافة السؤال للمسودة</button>
        </details>
      </section>`;
    }).join("");
    workspace.innerHTML = `<div class="matrix-exam-studio-draft-head">
      <div><h3>${escapeHtml(draft.title)} — ${escapeHtml(draft.subject)}</h3><p>نوع المصدر: ${escapeHtml(draft.content_kind || "غير محدد")} · الحالة: ${escapeHtml(draft.status || "مسودة")} · الفصول: ${allChapters.length} · الأسئلة: ${questions.length}</p></div>
      <div class="matrix-exam-studio-actions"><button class="btn btn-ghost btn-small" type="button" id="matrixExamStudioReloadDraft">تحديث</button><button class="btn btn-red btn-small" type="button" id="matrixExamStudioPublish">اعتماد ونشر الفصول</button></div>
    </div>
    <section class="matrix-exam-studio-settings"><h4>إعدادات الامتحانات المنشورة</h4><p>تُطبق الإعدادات التالية على كل فصل يتم نشره من هذه المسودة.</p>
      <div class="matrix-exam-studio-settings-grid">
        <label>مدة الامتحان بالدقائق<input class="field" id="matrixExamDuration" type="number" min="1" max="600" placeholder="بدون حد زمني"></label>
        <label>عدد المحاولات الكاملة<input class="field" id="matrixExamMaxAttempts" type="number" min="1" max="100" placeholder="غير محدود"></label>
        <label>نوع الامتحان<select class="field" id="matrixExamMode"><option value="practice">تدريبي</option><option value="official">رسمي</option></select></label>
      </div>
      <div class="matrix-exam-studio-toggles">
        <label><input id="matrixExamShowResults" type="checkbox" checked> إظهار النتيجة فور التسليم</label>
        <label><input id="matrixExamShowAnswers" type="checkbox" checked> إظهار الإجابات الصحيحة</label>
        <label><input id="matrixExamShowExplanations" type="checkbox" checked> إظهار شرح الإجابات</label>
        <label><input id="matrixExamAllowRetry" type="checkbox" checked> السماح بإعادة الأسئلة الخاطئة</label>
      </div>
    </section>
    ${chaptersHtml || '<div class="empty">لم يتم اكتشاف فصول بعد. تأكد من اكتمال تحليل المصدر.</div>'}`;
    workspace.querySelector("#matrixExamStudioReloadDraft")?.addEventListener("click", () => openDraft(draft.id));
    workspace.querySelector("#matrixExamStudioPublish")?.addEventListener("click", publishDraft);
    workspace.querySelectorAll("[data-generate-chapter]").forEach((button) => button.addEventListener("click", () => generateChapter(button.dataset.generateChapter)));
    workspace.querySelectorAll("[data-question-action]").forEach((button) => button.addEventListener("click", () => {
      const card = button.closest("[data-question-id]");
      const id = card?.dataset.questionId;
      if (!id) return;
      const action = button.dataset.questionAction;
      if (action === "save") saveQuestion(id, card);
      if (action === "approve") reviewQuestion(id, "approved");
      if (action === "reject") reviewQuestion(id, "rejected");
      if (action === "delete") deleteQuestion(id);
      if (action === "move-up") moveQuestion(card, -1);
      if (action === "move-down") moveQuestion(card, 1);
    }));
    workspace.querySelectorAll("[data-chapter-action]").forEach((button) => button.addEventListener("click", () => {
      const section = button.closest("[data-chapter-key]");
      const action = button.dataset.chapterAction;
      if (action === "rename") renameChapter(section);
      if (action === "up") moveChapter(section, -1);
      if (action === "down") moveChapter(section, 1);
      if (action === "delete") deleteChapter(section);
    }));
    workspace.querySelectorAll("[data-add-manual-question]").forEach((button) => button.addEventListener("click", () => addManualQuestion(button)));
  }

  function renderQuestion(question, index = 0, total = 1) {
    const id = escapeHtml(question.id);
    const options = Array.isArray(question.options) ? question.options.join("\n") : "";
    const flags = Array.isArray(question.quality_flags) ? question.quality_flags.join("، ") : "";
    const status = question.review_status === "approved" ? "معتمد" : question.review_status === "rejected" ? "مستبعد" : "بانتظار المراجعة";
    const origin = question.origin === "original" ? "سؤال أصلي مستخرج" : question.origin === "generated" ? "سؤال مولد من المصدر" : "سؤال يدوي";
    return `<article class="matrix-exam-studio-question" data-question-id="${id}">
      <div class="matrix-exam-studio-question-meta"><span>${escapeHtml(origin)}</span><span>${escapeHtml(status)}</span>${flags ? `<strong>تنبيه: ${escapeHtml(flags)}</strong>` : ""}</div>
      <label class="field-label">نص السؤال</label><textarea class="area" data-field="question" rows="2">${escapeHtml(question.question)}</textarea>
      <div class="form-grid"><div><label class="field-label">الاختيارات — كل اختيار في سطر</label><textarea class="area" data-field="options" rows="4">${escapeHtml(options)}</textarea></div><div><label class="field-label">رقم الإجابة الصحيحة (يبدأ من 0)</label><input class="field" data-field="answer" type="number" min="0" value="${question.answer_index ?? ""}"><label class="field-label">شرح الإجابة</label><textarea class="area" data-field="explanation" rows="2">${escapeHtml(question.explanation || "")}</textarea><label class="field-label">الهدف التعليمي</label><input class="field" data-field="learning_objective" value="${escapeHtml(question.learning_objective || "")}"><label class="field-label">المستوى المعرفي</label><select class="field" data-field="cognitive_level"><option value="unknown" ${question.cognitive_level==="unknown"?"selected":""}>غير محدد</option><option value="remembering" ${question.cognitive_level==="remembering"?"selected":""}>التذكر</option><option value="understanding" ${question.cognitive_level==="understanding"?"selected":""}>الفهم</option><option value="discrimination" ${question.cognitive_level==="discrimination"?"selected":""}>التمييز</option><option value="application" ${question.cognitive_level==="application"?"selected":""}>التطبيق</option><option value="analysis" ${question.cognitive_level==="analysis"?"selected":""}>التحليل</option></select></div></div>
      <label class="field-label">اقتباس حرفي يثبت مصدر السؤال</label><textarea class="area" data-field="source_excerpt" rows="3">${escapeHtml(question.source_excerpt || "")}</textarea>
      <div class="matrix-exam-studio-actions"><button class="btn btn-ghost btn-small" type="button" data-question-action="save">حفظ التعديل</button><button class="btn btn-ghost btn-small" type="button" data-question-action="approve">اعتماد السؤال</button><button class="btn btn-ghost btn-small" type="button" data-question-action="reject">استبعاد</button><button class="btn btn-ghost btn-small" type="button" data-question-action="move-up" ${index === 0 ? "disabled" : ""}>↑</button><button class="btn btn-ghost btn-small" type="button" data-question-action="move-down" ${index === total - 1 ? "disabled" : ""}>↓</button><button class="btn btn-ghost btn-small" type="button" data-question-action="delete">حذف</button></div>
    </article>`;
  }


    const id = escapeHtml(question.id);
    const options = Array.isArray(question.options) ? question.options.join("\n") : "";
    const flags = Array.isArray(question.quality_flags) ? question.quality_flags.join("، ") : "";
    const status = question.review_status === "approved" ? "معتمد" : question.review_status === "rejected" ? "مستبعد" : "بانتظار المراجعة";
    const origin = question.origin === "original" ? "سؤال أصلي مستخرج" : question.origin === "generated" ? "سؤال مولد من المصدر" : "سؤال يدوي";
    return `<article class="matrix-exam-studio-question" data-question-id="${id}">
      <div class="matrix-exam-studio-question-meta"><span>${escapeHtml(origin)}</span><span>${escapeHtml(status)}</span>${flags ? `<strong>تنبيه: ${escapeHtml(flags)}</strong>` : ""}</div>
      <label class="field-label">نص السؤال</label><textarea class="area" data-field="question" rows="2">${escapeHtml(question.question)}</textarea>
      <div class="form-grid"><div><label class="field-label">الاختيارات — كل اختيار في سطر</label><textarea class="area" data-field="options" rows="4">${escapeHtml(options)}</textarea></div><div><label class="field-label">رقم الإجابة الصحيحة (يبدأ من 0)</label><input class="field" data-field="answer" type="number" min="0" value="${question.answer_index ?? ""}"><label class="field-label">شرح الإجابة</label><textarea class="area" data-field="explanation" rows="2">${escapeHtml(question.explanation || "")}</textarea><label class="field-label">الهدف التعليمي</label><input class="field" data-field="learning_objective" value="${escapeHtml(question.learning_objective || "")}"><label class="field-label">المستوى المعرفي</label><select class="field" data-field="cognitive_level"><option value="unknown" ${question.cognitive_level==="unknown"?"selected":""}>غير محدد</option><option value="remembering" ${question.cognitive_level==="remembering"?"selected":""}>التذكر</option><option value="understanding" ${question.cognitive_level==="understanding"?"selected":""}>الفهم</option><option value="discrimination" ${question.cognitive_level==="discrimination"?"selected":""}>التمييز</option><option value="application" ${question.cognitive_level==="application"?"selected":""}>التطبيق</option><option value="analysis" ${question.cognitive_level==="analysis"?"selected":""}>التحليل</option></select></div></div>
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
      const learning_objective = card.querySelector('[data-field="learning_objective"]').value;
      const cognitive_level = card.querySelector('[data-field="cognitive_level"]').value;
      const source_excerpt = card.querySelector('[data-field="source_excerpt"]').value;
      await call("update-question", { question, options, answer_index: answer, explanation, learning_objective, cognitive_level, source_excerpt, question_id: id });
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


  async function deleteQuestion(id) {
    if (!confirm("هل تريد حذف هذا السؤال من المسودة؟")) return;
    try {
      await call("delete-question", { question_id: id });
      await openDraft(state.draftId);
      showMessage("تم حذف السؤال من المسودة.", "success");
    } catch (error) { showMessage(error.message, "error"); }
  }

  async function moveQuestion(card, direction) {
    const section = card?.closest(".matrix-exam-studio-chapter");
    if (!section) return;
    const ids = Array.from(section.querySelectorAll("[data-question-id]")).map((x) => x.dataset.questionId);
    const index = ids.indexOf(card.dataset.questionId), next = index + direction;
    if (index < 0 || next < 0 || next >= ids.length) return;
    [ids[index], ids[next]] = [ids[next], ids[index]];
    try {
      await call("reorder-questions", { draft_id: state.draftId, chapter_key: section.dataset.chapterKey, question_ids: ids });
      await openDraft(state.draftId);
      showMessage("تم تحديث ترتيب أسئلة الفصل.", "success");
    } catch (error) { showMessage(error.message, "error"); }
  }

  async function addManualQuestion(button) {
    const details = button?.closest("details");
    const section = button?.closest(".matrix-exam-studio-chapter");
    if (!details || !section) return;
    const value = (name) => details.querySelector('[data-manual-field="' + name + '"]')?.value || "";
    const question = value("question").trim();
    const options = value("options").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
    const answer = Number(value("answer"));
    const source_excerpt = value("source_excerpt").trim();
    const question_type = value("type") || "multiple_choice";
    if (!question || options.length < 2 || !source_excerpt || !Number.isInteger(answer)) return showMessage("أكمل نص السؤال والاختيارات والإجابة والاقتباس المرجعي.", "error");
    try {
      await call("create-question", {
        draft_id: state.draftId, chapter_key: section.dataset.chapterKey, question, options,
        answer_index: answer, source_excerpt, question_type,
        explanation: value("explanation"), learning_objective: value("objective"),
        cognitive_level: value("level") || "unknown",
      });
      await openDraft(state.draftId);
      showMessage("تمت إضافة السؤال إلى المسودة، وهو بانتظار مراجعة واعتماد الإدارة.", "success");
    } catch (error) { showMessage(error.message, "error"); }
  }

  async function renameChapter(section) {
    const chapterKey = section?.dataset.chapterKey;
    const title = section?.querySelector("[data-chapter-title]")?.value.trim() || "";
    if (!chapterKey || !title) return showMessage("اكتب اسم الفصل أولًا.", "error");
    try {
      await call("rename-chapter", { draft_id: state.draftId, chapter_key: chapterKey, title });
      await openDraft(state.draftId);
      showMessage("تم تحديث اسم الفصل.", "success");
    } catch (error) { showMessage(error.message, "error"); }
  }

  async function moveChapter(section, direction) {
    const sections = Array.from(document.querySelectorAll("#matrixExamStudioWorkspace .matrix-exam-studio-chapter"));
    const keys = sections.map((x) => x.dataset.chapterKey);
    const index = keys.indexOf(section?.dataset.chapterKey), next = index + direction;
    if (index < 0 || next < 0 || next >= keys.length) return;
    [keys[index], keys[next]] = [keys[next], keys[index]];
    try {
      await call("reorder-chapters", { draft_id: state.draftId, chapter_keys: keys });
      await openDraft(state.draftId);
      showMessage("تم تحديث ترتيب الفصول.", "success");
    } catch (error) { showMessage(error.message, "error"); }
  }

  async function deleteChapter(section) {
    const chapterKey = section?.dataset.chapterKey;
    if (!chapterKey || !confirm("سيُحذف الفصل من المسودة فقط إذا لم يحتوِ على أسئلة. هل تريد المتابعة؟")) return;
    try {
      await call("delete-chapter", { draft_id: state.draftId, chapter_key: chapterKey });
      await openDraft(state.draftId);
      showMessage("تم حذف الفصل الفارغ من المسودة.", "success");
    } catch (error) { showMessage(error.message, "error"); }
  }

  async function generateChapter(chapterKey) {
    try {
      showMessage("جارٍ إنشاء الأسئلة من الأدلة المرتبطة بهذا الفصل...");
      const result = await call("generate-chapter", { draft_id: state.draftId, chapter_key: chapterKey, true_false_count: 30, multiple_choice_count: 30 });
      await openDraft(state.draftId);
      showMessage(`تم إنشاء ${result.generated} سؤالًا: ${result.true_false} صح/خطأ و${result.multiple_choice} اختيار متعدد. النقص عن المطلوب: ${result.shortfall}. أسئلة مكررة تم تجاوزها: ${result.duplicates_skipped || 0}.`, result.shortfall ? "error" : "success");
    } catch (error) {
      showMessage(error.message, "error");
    }
  }

  async function publishDraft() {
    if (!state.draftId || !confirm("سيتم نشر الفصول كأسئلة امتحانات تظهر للطلاب داخل MATRIX بعد اعتماد جميع الأسئلة. هل تريد المتابعة؟")) return;
    try {
      const workspace = document.getElementById("matrixExamStudioWorkspace");
      const durationValue = workspace?.querySelector("#matrixExamDuration")?.value || "";
      const attemptsValue = workspace?.querySelector("#matrixExamMaxAttempts")?.value || "";
      const duration = durationValue ? Number(durationValue) : null;
      const maxAttempts = attemptsValue ? Number(attemptsValue) : null;
      if (duration !== null && (!Number.isInteger(duration) || duration < 1 || duration > 600)) throw new Error("مدة الامتحان يجب أن تكون من 1 إلى 600 دقيقة.");
      if (maxAttempts !== null && (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 100)) throw new Error("عدد المحاولات يجب أن يكون من 1 إلى 100.");
      const settings = {
        duration_minutes: duration,
        max_attempts: maxAttempts,
        exam_mode: workspace?.querySelector("#matrixExamMode")?.value || "practice",
        show_results_immediately: Boolean(workspace?.querySelector("#matrixExamShowResults")?.checked),
        show_answers: Boolean(workspace?.querySelector("#matrixExamShowAnswers")?.checked),
        show_explanations: Boolean(workspace?.querySelector("#matrixExamShowExplanations")?.checked),
        allow_wrong_retry: Boolean(workspace?.querySelector("#matrixExamAllowRetry")?.checked),
      };
      const result = await call("publish-draft", { draft_id: state.draftId, settings });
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
  window.matrixExamStudioCreateFromFile = createFromFile;
  window.matrixExamStudioCreateFromUrl = createFromUrl;
})();
