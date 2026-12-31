"use strict";

/*
 * Phase 2 Feature Modules:
 *  - Placement Quiz ("اختبار تحديد المستوى")
 *  - Comprehensive Stage Exams ("امتحان شامل للمرحلة")
 *  - Progress Backup & Restore ("حفظ ونقل التقدّم")
 *  - Inline Error Reporting ("أبلغ عن خطأ مطبعي أو علمي")
 */
(function () {
  const TEX = () => window.MASAR_TEX;
  const EVAL = () => window.MASAR_EVAL;
  const SMART = () => window.MASAR_SMART_INPUT;
  const STORAGE = () => window.MASAR_STORAGE;
  const DATA = () => window.MASAR_DATA;
  const CONFIG = () => window.MASAR_CONFIG || {};

  function showModal(html) {
    const host = document.getElementById("generic-modal");
    if (!host) return null;
    host.innerHTML = `<div class="modal-card">${html}</div>`;
    host.hidden = false;
    host.onclick = (e) => {
      if (e.target === host) closeModal();
    };
    return host;
  }

  function closeModal() {
    const host = document.getElementById("generic-modal");
    if (host) {
      host.hidden = true;
      host.innerHTML = "";
    }
  }

  /* =====================================================================
   * 1) Optional Placement Quiz ("اختبار تحديد المستوى")
   * ===================================================================== */
  function openPlacementQuiz(hooks) {
    const questions = DATA().PLACEMENT_QUESTIONS || [];
    const modules = DATA().MODULES || [];
    let idx = 0;
    const answers = []; // { qid, selected: number | "skip", correct: bool, targetModuleId }

    function renderQuestion() {
      if (idx >= questions.length) {
        renderResult();
        return;
      }
      const q = questions[idx];
      const tex = TEX();
      const unitPill = q.unitLabel ? `<span class="unit-pill">وحدة الزاوية: ${tex.escapeHtml(q.unitLabel)}</span>` : "";

      const host = showModal(`
        <div class="modal-head">
          <div>
            <h3 class="modal-title">اختبار تحديد المستوى (${idx + 1} / ${questions.length})</h3>
            <p style="font-size:0.78rem;color:var(--text-muted)">اختياري تماماً ولا يقفل أي مربع — يساعدك فقط في اختيار أفضل نقطة انطلاق.</p>
          </div>
          <button type="button" class="hdr-menu-btn" data-m-close aria-label="إغلاق">✕</button>
        </div>
        <div class="stage-progress-track"><div class="stage-progress-fill" style="width:${Math.round((idx / questions.length) * 100)}%"></div></div>
        <div class="section-block">
          ${unitPill}
          <p style="font-weight:700">${tex.renderInlineText(q.prompt)}</p>
          ${q.formula ? tex.renderBlock(q.formula) : ""}
          <div class="quiz-options">
            ${q.options
              .map(
                (opt, oi) => `<button type="button" class="quiz-opt" data-pq-opt="${oi}">
                  <span>${tex.renderFormulaOption(opt)}</span>
                  <span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-muted)">${oi + 1}</span>
                </button>`
              )
              .join("")}
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center">
          <button type="button" class="btn btn-outline" data-pq-skip>لا أعرف هذا بعد / تخطي</button>
          <span style="font-size:0.78rem;color:var(--text-muted)">التخطي يعطي نتيجة أدق من التخمين</span>
        </div>
      `);

      host.querySelector("[data-m-close]").onclick = closeModal;
      host.querySelector("[data-pq-skip]").onclick = () => {
        answers.push({ qid: q.id, selected: "skip", correct: false, targetModuleId: q.targetModuleId });
        idx++;
        renderQuestion();
      };
      host.querySelectorAll("[data-pq-opt]").forEach((btn) => {
        btn.onclick = () => {
          const sel = Number(btn.getAttribute("data-pq-opt"));
          answers.push({ qid: q.id, selected: sel, correct: sel === q.correctIndex, targetModuleId: q.targetModuleId });
          idx++;
          renderQuestion();
        };
      });
    }

    function renderResult() {
      const correctCount = answers.filter((a) => a.correct).length;
      const missedIds = Array.from(new Set(answers.filter((a) => !a.correct).map((a) => a.targetModuleId))).sort((a, b) => a - b);
      const startId = missedIds.length > 0 ? missedIds[0] : 1;
      const startMod = modules.find((m) => m.id === startId) || modules[0];

      const result = {
        ts: Date.now(),
        score: correctCount,
        total: questions.length,
        recommendedStartId: startId,
        reviewIds: missedIds
      };
      STORAGE().saveState({ placementResult: result });
      if (hooks && typeof hooks.onPlacementSaved === "function") hooks.onPlacementSaved(result);

      const tex = TEX();
      const reviewListHtml = missedIds.length
        ? missedIds
            .map((mid) => {
              const m = modules.find((x) => x.id === mid);
              if (!m) return "";
              return `<button type="button" class="filter-chip is-amber" data-jump-start="${mid}">${String(mid).padStart(2, "0")} · ${tex.escapeHtml(m.title)}</button>`;
            })
            .join("")
        : `<span class="pill is-success">مستواك ممتاز في جميع المراحل! يمكنك البدء مباشرة من أي مربع تريده أو التدرب على الامتحانات الشاملة.</span>`;

      const host = showModal(`
        <div class="modal-head">
          <h3 class="modal-title">نتيجة اختبار تحديد المستوى</h3>
          <button type="button" class="hdr-menu-btn" data-m-close aria-label="إغلاق">✕</button>
        </div>
        <div class="callout ${correctCount >= 7 ? "is-success" : "is-amber"}">
          <span class="callout-label">النتيجة: ${correctCount} من ${questions.length}</span>
          <p>${missedIds.length ? `أفضل نقطة انطلاق مقترحة لك هي المربع <strong>${String(startId).padStart(2, "0")} — ${tex.escapeHtml(startMod.title)}</strong>.` : "أحسنت! أجبت بدقة على جميع أسئلة التشخيص."}</p>
        </div>
        <div class="section-block">
          <strong style="font-size:0.9rem">المربعات المقترح مراجعتها:</strong>
          <div class="chips-row">${reviewListHtml}</div>
        </div>
        <p style="font-size:0.8rem;color:var(--text-muted)">يمكنك تصفّح جميع المربعات بحرية في أي وقت — لا توجد أي أقفال.</p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end">
          <button type="button" class="btn btn-outline" data-m-close>البقاء في الخارطة</button>
          <button type="button" class="btn btn-primary" data-jump-start="${startId}">البدء بالمربع ${String(startId).padStart(2, "0")}</button>
        </div>
      `);
      host.querySelectorAll("[data-m-close]").forEach((b) => (b.onclick = closeModal));
      host.querySelectorAll("[data-jump-start]").forEach((b) => {
        b.onclick = () => {
          const mid = Number(b.getAttribute("data-jump-start"));
          closeModal();
          if (hooks && typeof hooks.onOpenModule === "function") hooks.onOpenModule(mid);
        };
      });
    }

    renderQuestion();
  }

  /* =====================================================================
   * 2) Progress Backup & Restore ("حفظ ونقل التقدّم")
   * ===================================================================== */
  function openBackupModal(hooks) {
    const reports = STORAGE().getPendingReports();
    const cur = STORAGE().loadState();
    let pendingImportData = null;

    function render(statusHtml) {
      const host = showModal(`
        <div class="modal-head">
          <h3 class="modal-title">حفظ ونقل التقدّم (نسخ احتياطي JSON)</h3>
          <button type="button" class="hdr-menu-btn" data-m-close aria-label="إغلاق">✕</button>
        </div>
        <p style="font-size:0.86rem;color:var(--text-muted)">التقدّم الحالي: <strong>${cur.completedIds.length}</strong> مكتمل · <strong>${cur.needsReviewIds.length}</strong> يحتاج مراجعة · <strong>${Object.keys(cur.stageExams || {}).length}</strong> امتحانات مرحلة.</p>

        <section class="section-block">
          <strong style="font-size:0.9rem">1. تصدير نسخة احتياطية</strong>
          <button type="button" class="btn btn-primary" id="bk-export-btn">⬇ تحميل نسخة احتياطية (JSON)</button>
        </section>

        <section class="section-block">
          <strong style="font-size:0.9rem">2. استيراد نسخة احتياطية</strong>
          <label class="file-drop" for="bk-file-input">
            <span style="font-weight:700;font-size:0.9rem">اختر ملف JSON محفوظ مسبقاً</span>
            <span style="font-size:0.78rem;color:var(--text-muted)">سيتم التحقق من صحة الملف قبل أي تعديل على بياناتك</span>
            <input type="file" id="bk-file-input" accept="application/json,.json" hidden />
          </label>
          <div id="bk-status">${statusHtml || ""}</div>
        </section>

        ${
          reports.length > 0
            ? `<section class="section-block">
                <strong style="font-size:0.88rem">بلاغات الأخطاء المحفوظة محلياً (${reports.length})</strong>
                <div style="display:flex;flex-wrap:wrap;gap:8px">
                  <button type="button" class="btn btn-outline" id="bk-export-reports">تصدير البلاغات (JSON)</button>
                  <button type="button" class="btn btn-outline" id="bk-clear-reports">مسح قائمة البلاغات</button>
                </div>
              </section>`
            : ""
        }
      `);

      host.querySelector("[data-m-close]").onclick = closeModal;
      host.querySelector("#bk-export-btn").onclick = () => {
        const snapshot = STORAGE().exportBackup();
        const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const dateTag = new Date().toISOString().slice(0, 10);
        a.href = url;
        a.download = `math-progress-backup-${dateTag}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        if (hooks && hooks.onToast) hooks.onToast("تم تنزيل النسخة الاحتياطية بنجاح");
      };

      const fileInput = host.querySelector("#bk-file-input");
      fileInput.onchange = () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || ""));
            const check = STORAGE().validateBackupObject(parsed);
            if (!check.ok) {
              pendingImportData = null;
              host.querySelector("#bk-status").innerHTML = `<div class="callout is-error"><span class="callout-label">ملف غير صالح</span><p>${TEX().escapeHtml(check.error)}</p></div>`;
              return;
            }
            pendingImportData = parsed;
            const d = check.data;
            const statusEl = host.querySelector("#bk-status");
            statusEl.innerHTML = `
              <div class="callout is-success">
                <span class="callout-label">تم التحقق من الملف بنجاح</span>
                <p>يحتوي على <strong>${d.completedIds.length}</strong> مربع مكتمل و<strong>${d.needsReviewIds.length}</strong> يحتاج مراجعة. اختر طريقة الاستيراد:</p>
                <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">
                  <button type="button" class="btn btn-primary" id="bk-merge-btn">دمج مع التقدّم الحالي</button>
                  <button type="button" class="btn btn-amber" id="bk-replace-btn">استبدال التقدّم بالكامل</button>
                </div>
              </div>`;
            statusEl.querySelector("#bk-merge-btn").onclick = () => {
              const res = STORAGE().importBackup(pendingImportData, "merge");
              if (res.ok && hooks && hooks.onStateReload) hooks.onStateReload("تم دمج التقدّم بنجاح");
              closeModal();
            };
            statusEl.querySelector("#bk-replace-btn").onclick = () => {
              const confirmed = window.confirm("هل أنت متأكد من استبدال التقدّم الحالي بالكامل ببيانات الملف؟");
              if (!confirmed) return;
              const res = STORAGE().importBackup(pendingImportData, "replace");
              if (res.ok && hooks && hooks.onStateReload) hooks.onStateReload("تم استبدال التقدّم بنجاح");
              closeModal();
            };
          } catch (_err) {
            host.querySelector("#bk-status").innerHTML = `<div class="callout is-error"><span class="callout-label">خطأ في قراءة الملف</span><p>تعذّر تحليل JSON — تأكّد من أن الملف غير تالف.</p></div>`;
          }
        };
        reader.readAsText(file, "utf-8");
      };

      host.querySelector("#bk-export-reports")?.addEventListener("click", () => {
        const blob = new Blob([JSON.stringify(STORAGE().getPendingReports(), null, 2)], { type: "application/json;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `math-error-reports-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      });

      host.querySelector("#bk-clear-reports")?.addEventListener("click", () => {
        if (!window.confirm("مسح جميع البلاغات المحفوظة محلياً؟")) return;
        STORAGE().clearReports();
        if (hooks && hooks.onToast) hooks.onToast("تم مسح قائمة البلاغات");
        closeModal();
      });
    }

    render("");
  }

  /* =====================================================================
   * 3) Inline Error Reporting ("أبلغ عن خطأ مطبعي أو علمي")
   * ===================================================================== */
  function openReportModal(ctx, hooks) {
    const mod = ctx || {};
    const supportEmail = String(CONFIG().SUPPORT_EMAIL || "").trim();
    const tabLabels = {
      explain: "الشرح والرسم",
      pitfalls: "الفخاخ والتنبيهات",
      train: "تدريب",
      exam: "امتحان"
    };
    const activeTabAr = tabLabels[mod.activeTab] || mod.activeTab || "الشرح والرسم";
    const categories = ["خطأ رياضي", "خطأ مطبعي أو إملائي", "خلل بالرسم أو المعادلات", "اقتراح توضيح"];

    const host = showModal(`
      <div class="modal-head">
        <div>
          <h3 class="modal-title">أبلغ عن خطأ مطبعي أو علمي</h3>
          <p style="font-size:0.78rem;color:var(--text-muted)">المربع ${String(mod.moduleId || 0).padStart(2, "0")}: ${TEX().escapeHtml(mod.title || "")} · تبويب «${activeTabAr}»</p>
        </div>
        <button type="button" class="hdr-menu-btn" data-m-close aria-label="إغلاق">✕</button>
      </div>
      <label class="field-label">نوع البلاغ
        <select class="field-select" id="rep-category">
          ${categories.map((c) => `<option value="${c}">${c}</option>`).join("")}
        </select>
      </label>
      <label class="field-label">وصف الخطأ أو الاقتراح
        <textarea class="field-textarea" id="rep-desc" placeholder="اكتب تفاصيل الخطأ والموضع الدقيق ليسهل تصحيحه..."></textarea>
      </label>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        <button type="button" class="btn btn-primary" id="rep-copy-btn">نسخ نص البلاغ</button>
        <button type="button" class="btn btn-outline" id="rep-save-btn">حفظ في قائمة البلاغات</button>
        ${supportEmail ? `<button type="button" class="btn btn-amber" id="rep-mail-btn">إرسال عبر البريد</button>` : ""}
      </div>
      <p style="font-size:0.76rem;color:var(--text-muted)">يمكنك لصق البلاغ مباشرة في واتساب أو تلغرام، أو حفظه محلياً وتصديره لاحقاً من قائمة «حفظ ونقل التقدّم».</p>
    `);

    const buildText = () => {
      const cat = host.querySelector("#rep-category").value;
      const desc = host.querySelector("#rep-desc").value.trim() || "(لم يُكتب وصف بعد)";
      return [
        "بلاغ — تطبيق رياضيات",
        `المربع: ${String(mod.moduleId || 0).padStart(2, "0")} — ${mod.title || ""}`,
        `التبويب: ${activeTabAr}`,
        `التصنيف: ${cat}`,
        `التفاصيل: ${desc}`,
        `التاريخ: ${new Date().toISOString()}`
      ].join("\n");
    };

    host.querySelector("[data-m-close]").onclick = closeModal;
    host.querySelector("#rep-copy-btn").onclick = async () => {
      const txt = buildText();
      try {
        await navigator.clipboard.writeText(txt);
        if (hooks && hooks.onToast) hooks.onToast("تم نسخ نص البلاغ للحافظة ✓");
      } catch (_err) {
        if (hooks && hooks.onToast) hooks.onToast("تعذّر النسخ التلقائي — يمكنك حفظ البلاغ محلياً");
      }
    };
    host.querySelector("#rep-save-btn").onclick = () => {
      const cat = host.querySelector("#rep-category").value;
      const desc = host.querySelector("#rep-desc").value.trim();
      if (!desc) {
        if (hooks && hooks.onToast) hooks.onToast("اكتب وصف الخطأ أولاً قبل الحفظ");
        return;
      }
      STORAGE().saveReport({
        moduleId: mod.moduleId,
        title: mod.title,
        tab: activeTabAr,
        category: cat,
        description: desc
      });
      if (hooks && hooks.onToast) hooks.onToast("تم حفظ البلاغ محلياً بنجاح ✓");
      closeModal();
    };
    host.querySelector("#rep-mail-btn")?.addEventListener("click", () => {
      const subj = encodeURIComponent(`[رياضيات] بلاغ - مربع ${String(mod.moduleId || 0).padStart(2, "0")}`);
      const body = encodeURIComponent(buildText());
      window.location.href = `mailto:${encodeURIComponent(supportEmail)}?subject=${subj}&body=${body}`;
    });
  }

  /* =====================================================================
   * 4) Comprehensive Stage Exam Runner ("امتحان شامل للمرحلة")
   * ===================================================================== */
  function openStageExam(stageId, hooks) {
    const exam = (DATA().STAGE_EXAMS || {})[stageId];
    if (!exam) return;

    const overlay = document.getElementById("lesson-overlay");
    if (!overlay) return;

    let qIdx = 0;
    let scratchpad = null;
    let keypad = null;
    const results = exam.questions.map(() => null); // { ok, score, total, answer, angleMode }

    if (hooks && typeof hooks.onExamModeChange === "function") hooks.onExamModeChange(true);
    overlay.hidden = false;
    overlay.scrollTop = 0;
    document.body.style.overflow = "hidden";

    function cleanupInputs() {
      if (scratchpad && typeof scratchpad.destroy === "function") scratchpad.destroy();
      scratchpad = null;
      keypad = null;
    }

    function finishExam() {
      cleanupInputs();
      const totalEarned = results.reduce((s, r) => s + (r ? r.score : 0), 0);
      const totalMax = exam.questions.length * 10;
      const missedModuleIds = Array.from(
        new Set(
          exam.questions
            .map((q, i) => (!results[i] || !results[i].ok ? q.sourceModuleId : null))
            .filter(Boolean)
        )
      );

      if (hooks && typeof hooks.onStageExamComplete === "function") {
        hooks.onStageExamComplete(stageId, {
          score: totalEarned,
          total: totalMax,
          missedModuleIds,
          ts: Date.now()
        });
      }
      if (hooks && typeof hooks.onExamModeChange === "function") hooks.onExamModeChange(false);

      const tex = TEX();
      overlay.innerHTML = `
        <div class="lesson-topbar">
          <div class="lesson-topbar-inner">
            <button type="button" class="back-btn" id="se-exit-btn">← الخارطة</button>
            <span class="lesson-topbar-title">نتيجة: ${tex.escapeHtml(exam.title)}</span>
            <span style="width:44px"></span>
          </div>
        </div>
        <main class="lesson-surface">
          <div class="tab-panel">
            <div class="callout ${totalEarned >= totalMax * 0.7 ? "is-success" : "is-amber"}">
              <span class="callout-label">النتيجة الإجمالية: ${totalEarned} / ${totalMax}</span>
              <p>${missedModuleIds.length ? "تم وضع علامة «يحتاج مراجعة» تلقائياً على المربعات المرتبطة بالأسئلة التي أخطأت فيها." : "ممتاز! أتقنت جميع مسائل هذه المرحلة."}</p>
            </div>
            ${
              missedModuleIds.length
                ? `<div class="section-block">
                    <h3 class="section-title is-error">مربعات تحتاج مراجعة</h3>
                    <div class="chips-row">
                      ${missedModuleIds
                        .map((mid) => {
                          const m = DATA().MODULES.find((x) => x.id === mid);
                          return `<button type="button" class="filter-chip is-alert" data-se-jump="${mid}">${String(mid).padStart(2, "0")} · ${tex.escapeHtml(m ? m.title : "")}</button>`;
                        })
                        .join("")}
                    </div>
                  </div>`
                : ""
            }
            <div style="display:flex;flex-wrap:wrap;gap:10px">
              <button type="button" class="btn btn-primary" id="se-done-btn">العودة لخارطة المراحل</button>
              <button type="button" class="btn btn-outline" id="se-retry-btn">إعادة الامتحان الشامل</button>
            </div>
          </div>
        </main>
      `;

      const closeOut = () => {
        if (hooks && hooks.onCloseOverlay) hooks.onCloseOverlay();
      };
      overlay.querySelector("#se-exit-btn").onclick = closeOut;
      overlay.querySelector("#se-done-btn").onclick = closeOut;
      overlay.querySelector("#se-retry-btn").onclick = () => openStageExam(stageId, hooks);
      overlay.querySelectorAll("[data-se-jump]").forEach((b) => {
        b.onclick = () => {
          const mid = Number(b.getAttribute("data-se-jump"));
          if (hooks && hooks.onOpenModule) hooks.onOpenModule(mid);
        };
      });
    }

    function renderStep() {
      cleanupInputs();
      const q = exam.questions[qIdx];
      const tex = TEX();
      const curRes = results[qIdx];

      overlay.innerHTML = `
        <div class="lesson-topbar">
          <div class="lesson-topbar-inner">
            <button type="button" class="back-btn" id="se-back-btn">← خروج</button>
            <span class="lesson-topbar-title">${tex.escapeHtml(exam.title)}</span>
            <button type="button" class="hdr-cheatsheet-btn" id="se-cs-btn">
              <span aria-hidden="true">⚡</span>
              <span class="cs-btn-label">ملخص القوانين</span>
            </button>
          </div>
        </div>
        <main class="lesson-surface">
          <div class="tab-panel">
            <div class="exam-banner">
              <div>
                <strong>سؤال ${qIdx + 1} من ${exam.questions.length}</strong>
                <div style="font-size:0.78rem;color:var(--text-muted)">المصدر: مربع ${String(q.sourceModuleId).padStart(2, "0")} · التلميحات والفخاخ مخفية خلال المحاولة.</div>
              </div>
              <span class="unit-pill">${q.unitLabel ? "وحدة الزاوية: " + tex.escapeHtml(q.unitLabel) : "الوضع القياسي: " + (q.angleMode || "DEG") + " °"}</span>
            </div>

            <div class="se-progress-pills">
              ${exam.questions
                .map((_, i) => {
                  const r = results[i];
                  const cls = i === qIdx ? "is-active" : r ? (r.ok ? "is-ok" : "is-bad") : "";
                  return `<button type="button" class="se-pill ${cls}" data-se-goto="${i}">س${i + 1}</button>`;
                })
                .join("")}
            </div>

            <section class="section-block">
              <p style="font-weight:700">${tex.renderInlineText(q.prompt)}</p>
              ${tex.renderBlock(q.formula)}
              <div id="se-sp-mount"></div>
              <div id="se-kp-mount"></div>
              <div style="display:flex;flex-wrap:wrap;gap:10px">
                <button type="button" class="btn btn-primary" id="se-check-btn">تحقق من حلي</button>
                ${
                  qIdx < exam.questions.length - 1
                    ? `<button type="button" class="btn btn-outline" id="se-next-btn">السؤال التالي ←</button>`
                    : `<button type="button" class="btn btn-amber" id="se-finish-btn">إنهاء وحساب النتيجة</button>`
                }
              </div>
              <div id="se-res-mount"></div>
            </section>
          </div>
        </main>
      `;

      overlay.querySelector("#se-back-btn").onclick = () => {
        if (hooks && typeof hooks.onExamModeChange === "function") hooks.onExamModeChange(false);
        if (hooks && hooks.onCloseOverlay) hooks.onCloseOverlay();
      };
      overlay.querySelector("#se-cs-btn").onclick = () => {
        if (hooks && hooks.onRequestCheatsheet) hooks.onRequestCheatsheet();
      };
      overlay.querySelectorAll("[data-se-goto]").forEach((b) => {
        b.onclick = () => { qIdx = Number(b.getAttribute("data-se-goto")); renderStep(); };
      });

      scratchpad = SMART().createScratchpad(overlay.querySelector("#se-sp-mount"));
      keypad = SMART().createMathKeypad(overlay.querySelector("#se-kp-mount"), {
        angleMode: q.angleMode || "DEG",
        initialValue: curRes ? curRes.answer : ""
      });

      const resMount = overlay.querySelector("#se-res-mount");
      const showResultPanel = (evRes, answerStr, angleMode) => {
        const rubric = q.rubric || [];
        resMount.innerHTML = `
          <div class="callout ${evRes.ok ? "is-success" : "is-error"}" style="margin-top:12px">
            <span class="callout-label">${evRes.ok ? "✓ إجابة متكافئة رياضياً" : "✗ بحاجة إلى مراجعة"}</span>
            <p>${tex.escapeHtml(evRes.message)}</p>
          </div>
          <div class="section-block" style="margin-top:14px">
            <h4 class="section-title is-amber">سُلّم التصحيح (10 نقاط)</h4>
            <div class="rubric-list">
              ${rubric
                .map(
                  (r) => `<label class="rubric-item">
                    <input type="checkbox" data-se-chk data-pts="${r.pts}" ${evRes.ok ? "checked" : ""} />
                    <span>${tex.renderInlineText(r.text)}</span>
                    <span class="rubric-pts">${r.pts} ن</span>
                  </label>`
                )
                .join("")}
            </div>
            <div id="se-q-score" class="callout" style="margin-top:8px"></div>
          </div>
        `;
        const recalc = () => {
          const chks = Array.from(resMount.querySelectorAll("[data-se-chk]"));
          const earned = chks.reduce((s, c) => s + (c.checked ? Number(c.getAttribute("data-pts") || 0) : 0), 0);
          const allOk = chks.every((c) => c.checked);
          results[qIdx] = { ok: evRes.ok && allOk, score: earned, total: 10, answer: answerStr, angleMode };
          const scEl = resMount.querySelector("#se-q-score");
          scEl.className = "callout " + (evRes.ok && allOk ? "is-success" : "is-amber");
          scEl.innerHTML = `<span class="callout-label">علامة هذا السؤال: ${earned} / 10</span>`;
        };
        resMount.querySelectorAll("[data-se-chk]").forEach((c) => (c.onchange = recalc));
        recalc();
      };

      overlay.querySelector("#se-check-btn").onclick = () => {
        const ans = keypad.getValue();
        const mode = keypad.getAngleMode();
        const ev = EVAL().checkEquivalence(ans, q.expected, { angleMode: mode });
        showResultPanel(ev, ans, mode);
      };
      overlay.querySelector("#se-next-btn")?.addEventListener("click", () => {
        qIdx++;
        overlay.scrollTop = 0;
        renderStep();
      });
      overlay.querySelector("#se-finish-btn")?.addEventListener("click", finishExam);
    }

    renderStep();
  }

  window.MASAR_PHASE2 = {
    openPlacementQuiz,
    openBackupModal,
    openReportModal,
    openStageExam,
    closeModal
  };
})();
