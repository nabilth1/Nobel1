"use strict";

/*
 * Support Feature Modules:
 *  - Progress Backup & Restore ("حفظ ونقل التقدّم")
 *  - Inline Error Reporting ("أبلغ عن خطأ مطبعي أو علمي")
 */
(function () {
  const TEX = () => window.MASAR_TEX;
  const STORAGE = () => window.MASAR_STORAGE;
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

  function openBackupModal(hooks) {
    const reports = STORAGE().getPendingReports();
    const cur = STORAGE().loadState();
    let pendingImportData = null;

    function render(statusHtml) {
      const host = showModal(`
        <div class="modal-head">
          <h3 class="modal-title">حفظ ونقل التقدّم (JSON)</h3>
          <button type="button" class="hdr-menu-btn" data-m-close aria-label="إغلاق">✕</button>
        </div>
        <p style="font-size:0.86rem;color:var(--text-muted)">التقدّم الحالي: <strong>${cur.completedIds.length}</strong> وحدة مكتملة · <strong>${cur.needsReviewIds.length}</strong> لإعادة المراجعة.</p>

        <section class="section-block">
          <strong style="font-size:0.9rem">1. تصدير نسخة احتياطية</strong>
          <button type="button" class="btn btn-primary" id="bk-export-btn">⬇ تحميل نسخة احتياطية (JSON)</button>
        </section>

        <section class="section-block">
          <strong style="font-size:0.9rem">2. استيراد نسخة احتياطية</strong>
          <label class="file-drop" for="bk-file-input">
            <span style="font-weight:700;font-size:0.9rem">اختر ملف JSON محفوظ مسبقاً</span>
            <span style="font-size:0.78rem;color:var(--text-muted)">سيتم التحقق من صحة الملف قبل تعديل بياناتك</span>
            <input type="file" id="bk-file-input" accept="application/json,.json" hidden />
          </label>
          <div id="bk-status">${statusHtml || ""}</div>
        </section>

        ${
          reports.length > 0
            ? `<section class="section-block">
                <strong style="font-size:0.88rem">بلاغات الأخطاء المحفوظة محلياً (${reports.length})</strong>
                <div style="display:flex;flex-wrap:wrap;gap:8px">
                  <button type="button" class="btn btn-outline" id="bk-export-reports">تصدير البلاغات</button>
                  <button type="button" class="btn btn-outline" id="bk-clear-reports">مسح البلاغات</button>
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
        a.href = url;
        a.download = `math-progress-backup-${new Date().toISOString().slice(0, 10)}.json`;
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
                <p>يحتوي على <strong>${d.completedIds.length}</strong> وحدة مكتملة و<strong>${d.needsReviewIds.length}</strong> للمراجعة. اختر طريقة الاستيراد:</p>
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
              if (!window.confirm("هل أنت متأكد من استبدال التقدّم الحالي بالكامل؟")) return;
              const res = STORAGE().importBackup(pendingImportData, "replace");
              if (res.ok && hooks && hooks.onStateReload) hooks.onStateReload("تم استبدال التقدّم بنجاح");
              closeModal();
            };
          } catch (_err) {
            host.querySelector("#bk-status").innerHTML = `<div class="callout is-error"><span class="callout-label">خطأ في قراءة الملف</span><p>تعذّر تحليل JSON — تأكّد من سلامة الملف.</p></div>`;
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

  function openReportModal(ctx, hooks) {
    const mod = ctx || {};
    const supportEmail = String(CONFIG().SUPPORT_EMAIL || "").trim();
    const stepLabels = {
      explain: "أولاً: التأسيس",
      pitfalls: "ثانياً: الفخوخ والتنبيهات",
      train: "ثالثاً: التدريب",
      exam: "رابعاً: الامتحان"
    };
    const activeStepAr = stepLabels[mod.activeStep] || "أولاً: التأسيس";
    const categories = ["خطأ رياضي", "خطأ مطبعي أو إملائي", "خلل بالرسم أو المعادلات", "اقتراح توضيح"];

    const host = showModal(`
      <div class="modal-head">
        <div>
          <h3 class="modal-title">أبلغ عن خطأ مطبعي أو علمي</h3>
          <p style="font-size:0.78rem;color:var(--text-muted)">الوحدة ${String(mod.moduleId || 0).padStart(2, "0")}: ${TEX().escapeHtml(mod.title || "")} · ${activeStepAr}</p>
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
        <button type="button" class="btn btn-outline" id="rep-save-btn">حفظ محلياً</button>
        ${supportEmail ? `<button type="button" class="btn btn-amber" id="rep-mail-btn">إرسال عبر البريد</button>` : ""}
      </div>
    `);

    const buildText = () => {
      const cat = host.querySelector("#rep-category").value;
      const desc = host.querySelector("#rep-desc").value.trim() || "(لم يُكتب وصف بعد)";
      return [
        "بلاغ — تطبيق رياضيات",
        `الوحدة: ${String(mod.moduleId || 0).padStart(2, "0")} — ${mod.title || ""}`,
        `الخطوة: ${activeStepAr}`,
        `التصنيف: ${cat}`,
        `التفاصيل: ${desc}`,
        `التاريخ: ${new Date().toISOString()}`
      ].join("\n");
    };

    host.querySelector("[data-m-close]").onclick = closeModal;
    host.querySelector("#rep-copy-btn").onclick = async () => {
      try {
        await navigator.clipboard.writeText(buildText());
        if (hooks && hooks.onToast) hooks.onToast("تم نسخ نص البلاغ للحافظة ✓");
      } catch (_err) {
        if (hooks && hooks.onToast) hooks.onToast("تعذّر النسخ التلقائي — يمكنك الحفظ محلياً");
      }
    };
    host.querySelector("#rep-save-btn").onclick = () => {
      const cat = host.querySelector("#rep-category").value;
      const desc = host.querySelector("#rep-desc").value.trim();
      if (!desc) {
        if (hooks && hooks.onToast) hooks.onToast("اكتب وصف الخطأ أولاً");
        return;
      }
      STORAGE().saveReport({
        moduleId: mod.moduleId,
        title: mod.title,
        step: activeStepAr,
        category: cat,
        description: desc
      });
      if (hooks && hooks.onToast) hooks.onToast("تم حفظ البلاغ محلياً ✓");
      closeModal();
    };
    host.querySelector("#rep-mail-btn")?.addEventListener("click", () => {
      const subj = encodeURIComponent(`[رياضيات] بلاغ - وحدة ${String(mod.moduleId || 0).padStart(2, "0")}`);
      const body = encodeURIComponent(buildText());
      window.location.href = `mailto:${encodeURIComponent(supportEmail)}?subject=${subj}&body=${body}`;
    });
  }

  function openQuickInspectModal(ctx, hooks) {
    const info = ctx || {};
    const modules = Array.isArray(info.modules) ? info.modules : [];
    const totalRules = modules.reduce((s, m) => s + ((m.rules && m.rules.length) || 0), 0);
    const rulesWithAudioUrl = modules.reduce(
      (s, m) => s + ((m.rules || []).filter((r) => String(r.audioUrl || "").trim().length > 0).length),
      0
    );
    const unlocked = !!info.devExamUnlock;

    const host = showModal(`
      <div class="modal-head">
        <div>
          <h3 class="modal-title">🛠 وضع الفحص السريع</h3>
          <p style="font-size:0.78rem;color:var(--text-muted)">أداة مخصصة لمراجعة الوحدات والامتحانات والتسجيلات الصوتية.</p>
        </div>
        <button type="button" class="hdr-menu-btn" data-m-close aria-label="إغلاق">✕</button>
      </div>

      <section class="section-block">
        <div class="qi-toggle-card ${unlocked ? "is-active" : ""}">
          <div class="qi-toggle-meta">
            <strong>فتح الامتحان يدوياً للمراجعة</strong>
            <span style="font-size:0.8rem;color:var(--text-muted)">عند التفعيل يمكنك دخول محطة «رابعاً — الامتحان» في أي وحدة فوراً دون انتظار إنهاء التمارين.</span>
          </div>
          <button type="button" class="btn ${unlocked ? "btn-amber" : "btn-primary"}" id="qi-toggle-unlock">
            ${unlocked ? "تعطيل الفتح اليدوي" : "تفعيل الفتح اليدوي"}
          </button>
        </div>
      </section>

      <section class="section-block">
        <strong style="font-size:0.88rem">حالة المحتوى والصوت</strong>
        <div class="qi-stats-grid">
          <div class="qi-stat"><span class="qi-stat-val">${modules.length}</span><span class="qi-stat-lbl">وحدة</span></div>
          <div class="qi-stat"><span class="qi-stat-val">${totalRules}</span><span class="qi-stat-lbl">قاعدة</span></div>
          <div class="qi-stat"><span class="qi-stat-val">${rulesWithAudioUrl} / ${totalRules}</span><span class="qi-stat-lbl">ملفات صوت مرفقة</span></div>
          <div class="qi-stat"><span class="qi-stat-val">${info.reviewCount || 0}</span><span class="qi-stat-lbl">للمراجعة</span></div>
        </div>
        <p style="font-size:0.78rem;color:var(--text-muted)">
          KaTeX: <strong>${info.katexLoaded ? "مفعّل" : "وضع بديل"}</strong> · القراءة الصوتية البديلة: <strong>${info.speechSupported ? "مدعومة" : "غير مدعومة"}</strong>
        </p>
      </section>

      <section class="section-block">
        <strong style="font-size:0.88rem">انتقال سريع لامتحان وحدة</strong>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <select class="field-select" id="qi-mod-select" style="flex:1;min-width:180px">
            ${modules.map((m) => `<option value="${m.id}">${String(m.id).padStart(2, "0")} — ${TEX().escapeHtml(m.title)}</option>`).join("")}
          </select>
          <button type="button" class="btn btn-outline" id="qi-jump-exam-btn">فتح الامتحان</button>
        </div>
      </section>
    `);

    host.querySelector("[data-m-close]").onclick = closeModal;
    host.querySelector("#qi-toggle-unlock").onclick = () => {
      const next = !unlocked;
      if (hooks && hooks.onToggleExamUnlock) hooks.onToggleExamUnlock(next);
      openQuickInspectModal({ ...info, devExamUnlock: next }, hooks);
    };
    host.querySelector("#qi-jump-exam-btn").onclick = () => {
      const modId = Number(host.querySelector("#qi-mod-select").value);
      closeModal();
      if (hooks && hooks.onOpenUnitExam) hooks.onOpenUnitExam(modId);
    };
  }

  window.MASAR_PHASE2 = {
    openBackupModal,
    openReportModal,
    openQuickInspectModal,
    closeModal
  };
})();
