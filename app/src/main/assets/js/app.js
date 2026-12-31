"use strict";

(function () {
  const { STAGES, MODULES, STAGE_EXAMS, getExamFormulas } = window.MASAR_DATA;
  const TEX = window.MASAR_TEX;
  const EVAL = window.MASAR_EVAL;
  const VISUALS = window.MASAR_VISUAL_AIDS;
  const SMART = window.MASAR_SMART_INPUT;
  const STORAGE = window.MASAR_STORAGE;
  const PHASE2 = window.MASAR_PHASE2;
  const CONFIG = window.MASAR_CONFIG || { IS_BETA: false, SUPPORT_EMAIL: "", ENABLE_PHOTO_GRADING: false };

  const FONT_MIN = 15;
  const FONT_MAX = 23;
  const FONT_STEP = 2;

  const isDevMode = new URLSearchParams(window.location.search).get("dev") === "1";

  function hydrateState() {
    const saved = STORAGE.loadState();
    return {
      dark: saved.dark,
      fontSize: saved.fontSize,
      completedIds: new Set(saved.completedIds),
      inProgressIds: new Set(saved.inProgressIds),
      needsReviewIds: new Set(saved.needsReviewIds),
      guidedState: saved.guidedState,
      examAttempts: saved.examAttempts,
      collapsedStages: new Set(saved.collapsedStages),
      placementResult: saved.placementResult,
      stageExams: saved.stageExams,

      // UI filters
      statusFilter: "all", // all | needs_review | in_progress | completed
      complexityFilter: "all", // all | foundational | rules_heavy
      stageFilter: "all",
      searchQuery: "",

      // Lesson / Stage exam view
      activeModuleId: null,
      activeTab: "explain", // explain | pitfalls | train | exam
      examActive: false,
      examSubmitted: false,
      stageExamActive: false,
      quizSelected: null,

      // Cheatsheet drawer
      csOpen: false,
      csSearch: "",
      csStage: "all",
      csPrintErrata: true,

      // Header quick menu
      menuOpen: false
    };
  }

  let state = hydrateState();
  let activeScratchpad = null;
  let activeKeypad = null;
  let toastTimer = null;

  function persistAll() {
    STORAGE.saveState({
      dark: state.dark,
      fontSize: state.fontSize,
      completedIds: state.completedIds,
      inProgressIds: state.inProgressIds,
      needsReviewIds: state.needsReviewIds,
      guidedState: state.guidedState,
      examAttempts: state.examAttempts,
      collapsedStages: state.collapsedStages,
      placementResult: state.placementResult,
      stageExams: state.stageExams
    });
  }

  function reloadFromStorage(toastMsg) {
    const prevUi = {
      statusFilter: state.statusFilter,
      complexityFilter: state.complexityFilter,
      stageFilter: state.stageFilter,
      searchQuery: state.searchQuery
    };
    state = Object.assign(hydrateState(), prevUi);
    applyThemeAndFont();
    renderHeaderState();
    renderProgressStrip();
    renderPlacementBanner();
    renderFilters();
    renderRoadmap();
    if (toastMsg) showToast(toastMsg);
  }

  function applyThemeAndFont() {
    document.documentElement.classList.toggle("dark", state.dark);
    document.documentElement.style.setProperty("--base-font-size", state.fontSize + "px");
    if (activeScratchpad && typeof activeScratchpad.redraw === "function") activeScratchpad.redraw();
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2900);
  }

  function getModuleStatus(id) {
    if (state.needsReviewIds.has(id)) return "needs_review";
    if (state.completedIds.has(id)) return "completed";
    if (state.inProgressIds.has(id)) return "in_progress";
    return "new";
  }

  function getStatusMeta(status) {
    if (status === "completed") return { label: "مكتمل", cls: "is-success" };
    if (status === "needs_review") return { label: "يحتاج مراجعة", cls: "is-review" };
    if (status === "in_progress") return { label: "قيد الدراسة", cls: "is-progress" };
    return { label: "لم يبدأ", cls: "is-neutral" };
  }

  function getStageLabel(stageId) {
    const found = STAGES.find((s) => s.id === stageId);
    return found ? found.shortLabel : stageId;
  }

  const ROUTE_ICON_SVG = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 20h4v-4h4v-4h4V8h4"/>
      <circle cx="4" cy="20" r="1.4" fill="currentColor"/>
      <circle cx="20" cy="8" r="1.4" fill="currentColor"/>
    </svg>
  `;

  function getFilteredModules() {
    const q = state.searchQuery.trim().toLowerCase();
    return MODULES.filter((m) => {
      if (state.statusFilter !== "all" && getModuleStatus(m.id) !== state.statusFilter) return false;
      if (state.complexityFilter !== "all" && m.complexityLevel !== state.complexityFilter) return false;
      if (state.stageFilter !== "all" && m.stage !== state.stageFilter) return false;
      if (q) {
        const hay = [
          String(m.id),
          m.title,
          m.coreIdea,
          (m.searchKeywords || []).join(" "),
          getStageLabel(m.stage)
        ].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderHeaderState() {
    const betaEl = document.getElementById("beta-badge");
    if (betaEl) betaEl.hidden = !CONFIG.IS_BETA;

    const fontEl = document.getElementById("qm-font-val");
    if (fontEl) fontEl.textContent = state.fontSize + "px";

    const themeBtn = document.getElementById("qm-theme-btn");
    if (themeBtn) {
      themeBtn.textContent = state.dark ? "الوضع النهاري (الورق الدافئ)" : "الوضع الليلي (الكحلي العميق)";
    }

    const menuBackdrop = document.getElementById("quick-menu-backdrop");
    const menuPanel = document.getElementById("quick-menu");
    if (menuBackdrop && menuPanel) {
      menuBackdrop.hidden = !state.menuOpen;
      menuPanel.hidden = !state.menuOpen;
    }

    const devBtn = document.getElementById("dev-inspector-btn");
    if (devBtn) devBtn.hidden = !isDevMode;
  }

  function renderProgressStrip() {
    const container = document.getElementById("progress-strip");
    if (!container) return;
    const total = MODULES.length;
    const doneCount = state.completedIds.size;
    const progCount = Array.from(state.inProgressIds).filter(
      (id) => !state.completedIds.has(id) && !state.needsReviewIds.has(id)
    ).length;
    const revCount = state.needsReviewIds.size;
    const pct = Math.round((doneCount / total) * 100);

    container.innerHTML = `
      <div class="progress-stats">
        <span class="stat-item"><span class="stat-dot is-done"></span>مكتمل: ${doneCount}/${total} (${pct}%)</span>
        <span class="stat-item"><span class="stat-dot is-prog"></span>قيد الدراسة: ${progCount}</span>
        <span class="stat-item"><span class="stat-dot is-rev" style="background:var(--error)"></span>يحتاج مراجعة: ${revCount}</span>
      </div>
      <div class="progress-bar-wrap" aria-label="نسبة التقدم ${pct}%">
        <div class="progress-bar-fill" style="width:${pct}%"></div>
      </div>
    `;
  }

  function renderPlacementBanner() {
    const host = document.getElementById("placement-banner");
    if (!host) return;
    const pr = state.placementResult;
    if (!pr || !pr.recommendedStartId) {
      host.hidden = true;
      return;
    }
    const mod = MODULES.find((m) => m.id === pr.recommendedStartId);
    host.hidden = false;
    host.innerHTML = `
      <div>
        <strong>توصية تحديد المستوى (${pr.score}/${pr.total}):</strong>
        نقطة الانطلاق المقترحة: <strong>${String(pr.recommendedStartId).padStart(2, "0")} — ${TEX.escapeHtml(mod ? mod.title : "")}</strong>
      </div>
      <button type="button" class="btn btn-primary" style="min-height:38px;padding:4px 12px" id="pb-jump-btn">ابدأ الآن</button>
    `;
    host.querySelector("#pb-jump-btn").onclick = () => openModule(pr.recommendedStartId);
  }

  function renderFilters() {
    const statusRow = document.getElementById("status-chips");
    if (statusRow) {
      const counts = {
        all: MODULES.length,
        needs_review: MODULES.filter((m) => getModuleStatus(m.id) === "needs_review").length,
        in_progress: MODULES.filter((m) => getModuleStatus(m.id) === "in_progress").length,
        completed: MODULES.filter((m) => getModuleStatus(m.id) === "completed").length
      };
      const items = [
        { id: "all", label: "الكل", cls: "" },
        { id: "needs_review", label: "يحتاج مراجعة", cls: "is-alert" },
        { id: "in_progress", label: "قيد الدراسة", cls: "is-amber" },
        { id: "completed", label: "مكتمل", cls: "" }
      ];
      statusRow.innerHTML = items
        .map(
          (it) => `<button type="button" class="filter-chip ${it.cls} ${state.statusFilter === it.id ? "is-active" : ""}" data-status="${it.id}">
            ${it.label}<span class="chip-count">(${counts[it.id]})</span>
          </button>`
        )
        .join("");
      statusRow.querySelectorAll("[data-status]").forEach((btn) => {
        btn.onclick = () => {
          state.statusFilter = btn.getAttribute("data-status");
          renderFilters();
          renderRoadmap();
        };
      });
    }

    const compRow = document.getElementById("complexity-chips");
    if (compRow) {
      const counts = {
        all: MODULES.length,
        foundational: MODULES.filter((m) => m.complexityLevel === "foundational").length,
        rules_heavy: MODULES.filter((m) => m.complexityLevel === "rules_heavy").length
      };
      const items = [
        { id: "all", label: "الكل", cls: "" },
        { id: "foundational", label: "تأسيس مباشر", cls: "" },
        { id: "rules_heavy", label: "قواعد متقدمة", cls: "is-amber" }
      ];
      compRow.innerHTML = items
        .map(
          (it) => `<button type="button" class="filter-chip ${it.cls} ${state.complexityFilter === it.id ? "is-active" : ""}" data-comp="${it.id}">
            ${it.label}<span class="chip-count">(${counts[it.id]})</span>
          </button>`
        )
        .join("");
      compRow.querySelectorAll("[data-comp]").forEach((btn) => {
        btn.onclick = () => {
          state.complexityFilter = btn.getAttribute("data-comp");
          renderFilters();
          renderRoadmap();
        };
      });
    }

    const stageRow = document.getElementById("stage-chips");
    if (stageRow) {
      stageRow.innerHTML = STAGES.map((st) => {
        const count = st.id === "all" ? MODULES.length : MODULES.filter((m) => m.stage === st.id).length;
        return `<button type="button" class="filter-chip ${state.stageFilter === st.id ? "is-active" : ""}" data-stage="${st.id}">
          ${st.shortLabel}<span class="chip-count">(${count})</span>
        </button>`;
      }).join("");
      stageRow.querySelectorAll("[data-stage]").forEach((btn) => {
        btn.onclick = () => {
          state.stageFilter = btn.getAttribute("data-stage");
          renderFilters();
          renderRoadmap();
        };
      });
    }
  }

  function renderRoadmap() {
    const host = document.getElementById("roadmap-container");
    if (!host) return;
    const filtered = getFilteredModules();
    const filteredIds = new Set(filtered.map((m) => m.id));
    const hasActiveFilter =
      state.statusFilter !== "all" ||
      state.complexityFilter !== "all" ||
      state.stageFilter !== "all" ||
      state.searchQuery.trim() !== "";

    if (!filtered.length) {
      host.innerHTML = `
        <div class="empty-state">
          <p><strong>لا توجد مربعات مطابقة لمرشّحاتك الحالية.</strong></p>
          <button type="button" class="btn btn-outline" style="margin-top:12px" id="clear-filters-btn">إعادة ضبط المرشحات</button>
        </div>`;
      host.querySelector("#clear-filters-btn").onclick = () => {
        state.statusFilter = "all";
        state.complexityFilter = "all";
        state.stageFilter = "all";
        state.searchQuery = "";
        const si = document.getElementById("search-input");
        if (si) si.value = "";
        renderFilters();
        renderRoadmap();
      };
      return;
    }

    const realStages = STAGES.filter((s) => s.id !== "all");
    host.innerHTML = realStages
      .map((st, sIdx) => {
        if (state.stageFilter !== "all" && state.stageFilter !== st.id) return "";
        const allInStage = MODULES.filter((m) => m.stage === st.id);
        const visibleInStage = allInStage.filter((m) => filteredIds.has(m.id));
        if (hasActiveFilter && !visibleInStage.length) return "";

        const doneInStage = allInStage.filter((m) => state.completedIds.has(m.id)).length;
        const pct = Math.round((doneInStage / Math.max(1, allInStage.length)) * 100);
        const isCollapsed = !hasActiveFilter && state.collapsedStages.has(st.id);
        const se = STAGE_EXAMS && STAGE_EXAMS[st.id];
        const seSaved = state.stageExams[st.id];

        const nodesHtml = visibleInStage
          .map((m) => {
            const status = getModuleStatus(m.id);
            const sMeta = getStatusMeta(status);
            const isAdv = m.complexityLevel === "rules_heavy";
            const hasVa = Array.isArray(m.visualAidIds) && m.visualAidIds.length > 0;
            return `
              <div class="timeline-node">
                <span class="timeline-dot status-${status}" aria-hidden="true"></span>
                <button type="button" class="mod-card ${isAdv ? "is-advanced" : ""} status-${status}" style="width:100%" data-open-mod="${m.id}">
                  <div class="mod-card-top">
                    <span class="mod-num">${String(m.id).padStart(2, "0")}</span>
                    <div class="mod-badges">
                      ${isAdv ? '<span class="pill is-amber">قواعد متقدمة</span>' : ""}
                      <span class="pill ${sMeta.cls}">${sMeta.label}</span>
                    </div>
                  </div>
                  <h3 class="mod-title">${TEX.escapeHtml(m.title)}</h3>
                  <p class="mod-idea">${TEX.renderInlineText(m.coreIdea)}</p>
                  <div class="mod-meta-row">
                    <span>${hasVa ? "رسم تفاعلي · " : ""}${(m.guidedExercises || []).length} تمارين</span>
                    <span>سُلّم 10 نقاط</span>
                  </div>
                </button>
              </div>`;
          })
          .join("");

        const stageExamHtml = se
          ? `<div class="stage-exam-card">
              <div class="stage-exam-info">
                <span class="stage-exam-title">★ ${TEX.escapeHtml(se.title)}</span>
                <span class="stage-exam-sub">${TEX.escapeHtml(se.subtitle)}${seSaved ? ` · آخر نتيجة: ${seSaved.score}/${seSaved.total}` : ""}</span>
              </div>
              <button type="button" class="btn btn-amber" data-open-stage-exam="${st.id}">بدء الامتحان الشامل</button>
            </div>`
          : "";

        return `
          <section class="stage-section ${isCollapsed ? "is-collapsed" : ""}" data-stage-box="${st.id}">
            <button type="button" class="stage-header-btn" data-toggle-stage="${st.id}" aria-expanded="${!isCollapsed}">
              <div class="stage-header-top">
                <div class="stage-title-wrap">
                  <span class="stage-num-badge">${sIdx + 1}</span>
                  <h2 class="stage-heading">${TEX.escapeHtml(st.label)}</h2>
                </div>
                <div class="stage-header-meta">
                  <span class="stage-count">${doneInStage} / ${allInStage.length}</span>
                  <span class="stage-chevron" aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                  </span>
                </div>
              </div>
              <div class="stage-progress-track"><div class="stage-progress-fill" style="width:${pct}%"></div></div>
            </button>
            <div class="stage-body" ${isCollapsed ? "hidden" : ""}>
              <div class="timeline-spine">${nodesHtml}</div>
              ${!hasActiveFilter ? stageExamHtml : ""}
            </div>
          </section>`;
      })
      .join("");

    host.querySelectorAll("[data-toggle-stage]").forEach((btn) => {
      btn.onclick = () => {
        const sid = btn.getAttribute("data-toggle-stage");
        if (state.collapsedStages.has(sid)) state.collapsedStages.delete(sid);
        else state.collapsedStages.add(sid);
        persistAll();
        renderRoadmap();
      };
    });

    host.querySelectorAll("[data-open-mod]").forEach((btn) => {
      btn.onclick = () => openModule(Number(btn.getAttribute("data-open-mod")));
    });

    host.querySelectorAll("[data-open-stage-exam]").forEach((btn) => {
      btn.onclick = () => launchStageExam(btn.getAttribute("data-open-stage-exam"));
    });
  }

  function launchStageExam(stageId) {
    destroySmartInputs();
    PHASE2.openStageExam(stageId, {
      onExamModeChange: (active) => { state.stageExamActive = active; },
      onRequestCheatsheet: requestOpenCheatsheet,
      onCloseOverlay: closeModule,
      onOpenModule: (mid) => openModule(mid, "explain"),
      onStageExamComplete: (sid, res) => {
        state.stageExams[sid] = res;
        (res.missedModuleIds || []).forEach((mid) => {
          state.needsReviewIds.add(mid);
        });
        persistAll();
        renderProgressStrip();
        renderFilters();
        renderRoadmap();
      }
    });
  }

  function destroySmartInputs() {
    if (activeScratchpad && typeof activeScratchpad.destroy === "function") activeScratchpad.destroy();
    activeScratchpad = null;
    activeKeypad = null;
  }

  function openModule(id, initialTab) {
    const mod = MODULES.find((m) => m.id === id);
    if (!mod) return;
    destroySmartInputs();
    state.stageExamActive = false;
    state.activeModuleId = id;
    state.activeTab = initialTab || "explain";
    state.examActive = state.activeTab === "exam";
    state.examSubmitted = false;
    state.quizSelected = null;

    if (!state.completedIds.has(id) && !state.needsReviewIds.has(id)) {
      state.inProgressIds.add(id);
      persistAll();
    }

    const overlay = document.getElementById("lesson-overlay");
    if (overlay) {
      overlay.hidden = false;
      overlay.scrollTop = 0;
    }
    document.body.style.overflow = "hidden";
    renderLessonView();
    renderProgressStrip();
    renderFilters();
    renderRoadmap();
  }

  function closeModule() {
    destroySmartInputs();
    state.activeModuleId = null;
    state.examActive = false;
    state.stageExamActive = false;
    const overlay = document.getElementById("lesson-overlay");
    if (overlay) overlay.hidden = true;
    document.body.style.overflow = "";
    renderProgressStrip();
    renderFilters();
    renderRoadmap();
  }

  function renderExplainTab(mod) {
    const prereq = mod.prerequisiteId ? MODULES.find((m) => m.id === mod.prerequisiteId) : null;
    const rulesHtml = (mod.rules || [])
      .map(
        (r) => `
      <div class="rule-row">
        <div class="rule-label">${TEX.escapeHtml(r.label)}</div>
        ${TEX.renderBlock(r.formula)}
        ${r.note ? `<p class="rule-note">${TEX.renderInlineText(r.note)}</p>` : ""}
      </div>`
      )
      .join("");

    const stepsHtml = (mod.exampleSteps || [])
      .map(
        (st, idx) => `
      <div class="step-item">
        <span class="step-num">${idx + 1}</span>
        <div class="step-body">
          <strong>${TEX.escapeHtml(st.title)}</strong>
          <p class="rule-note">${TEX.renderInlineText(st.explanation)}</p>
          ${st.formula ? TEX.renderBlock(st.formula) : ""}
        </div>
      </div>`
      )
      .join("");

    const visualsHtml =
      Array.isArray(mod.visualAidIds) && mod.visualAidIds.length
        ? `<section class="section-block">
            <h3 class="section-title">الرسوم والأدوات التفاعلية</h3>
            ${mod.visualAidIds.map((vid) => `<div class="va-mount" data-va-mount="${vid}"></div>`).join("")}
          </section>`
        : "";

    return `
      <div class="tab-panel" data-panel="explain">
        <section class="section-block">
          <div class="callout">
            <span class="callout-label">الفكرة الجوهرية</span>
            <p>${TEX.renderInlineText(mod.coreIdea)}</p>
          </div>
          ${
            mod.analogy
              ? `<div class="callout is-amber">
                  <span class="callout-label">تشبيه يبسّط الفكرة</span>
                  <p>${TEX.renderInlineText(mod.analogy)}</p>
                </div>`
              : ""
          }
          ${
            prereq
              ? `<button type="button" class="btn btn-outline" style="align-self:flex-start" data-jump-mod="${prereq.id}">
                  المتطلب السابق: ${String(prereq.id).padStart(2, "0")} — ${TEX.escapeHtml(prereq.title)}
                </button>`
              : ""
          }
        </section>

        <section class="section-block">
          <h3 class="section-title ${mod.complexityLevel === "rules_heavy" ? "is-amber" : ""}">القوانين والعلاقات الأساسية</h3>
          <div>${rulesHtml}</div>
        </section>

        ${visualsHtml}

        <section class="section-block">
          <h3 class="section-title">مثال محلول خطوة بخطوة</h3>
          <p>${TEX.renderInlineText(mod.examplePrompt)}</p>
          ${mod.exampleFormula ? TEX.renderBlock(mod.exampleFormula) : ""}
          <div>${stepsHtml}</div>
        </section>

        ${
          mod.futureUse
            ? `<section class="section-block">
                <div class="callout is-success">
                  <span class="callout-label">أين ستستعمل هذا المربع لاحقاً؟</span>
                  <p>${TEX.renderInlineText(mod.futureUse)}</p>
                </div>
              </section>`
            : ""
        }
      </div>
    `;
  }

  function renderPitfallsTab(mod) {
    const cm = mod.commonMistake;
    return `
      <div class="tab-panel" data-panel="pitfalls">
        ${
          mod.bookCorrection
            ? `<section class="section-block">
                <h3 class="section-title is-amber">تنبيه تصحيح أخطاء الكتاب</h3>
                <div class="callout is-amber">
                  <span class="callout-label">تدقيق علمي ومطبعي</span>
                  <p>${TEX.renderInlineText(mod.bookCorrection)}</p>
                </div>
              </section>`
            : `<section class="section-block">
                <h3 class="section-title is-amber">تنبيه تصحيح أخطاء الكتاب</h3>
                <div class="callout">
                  <p class="rule-note">لا يوجد خطأ مطبعي مسجّل في نص المقرر لهذا المربع، لكن انتبه للفخاخ الشائعة أدناه.</p>
                </div>
              </section>`
        }

        ${
          cm
            ? `<section class="section-block">
                <h3 class="section-title is-error">خطأ شائع يجب تجنبه مقابل الصحيح</h3>
                <p>${TEX.renderInlineText(cm.summary)}</p>
                <div class="compare-stack">
                  <div class="callout is-error">
                    <span class="callout-label">✗ خطأ شائع يجب تجنبه</span>
                    ${TEX.renderBlock(cm.wrongFormula)}
                  </div>
                  <div class="callout is-success">
                    <span class="callout-label">✓ الصحيح</span>
                    ${TEX.renderBlock(cm.rightFormula)}
                  </div>
                </div>
                ${
                  cm.advice
                    ? `<div class="callout">
                        <span class="callout-label">نصيحة للامتحان</span>
                        <p>${TEX.renderInlineText(cm.advice)}</p>
                      </div>`
                    : ""
                }
              </section>`
            : ""
        }

        <div>
          <button type="button" class="report-link-btn" data-open-report>⚑ أبلغ عن خطأ مطبعي أو علمي في هذا المربع</button>
        </div>
      </div>
    `;
  }

  function renderTrainTab(mod) {
    const exercises = mod.guidedExercises || [];
    const diffMeta = {
      direct: { label: "مباشر", cls: "is-teal" },
      medium: { label: "متوسط", cls: "is-neutral" },
      trap: { label: "فخ / شرط تعريف", cls: "is-amber" }
    };

    const html = exercises
      .map((ex, idx) => {
        const key = `${mod.id}:${idx}`;
        const stage = Number(state.guidedState[key] || 0);
        const dm = diffMeta[ex.difficulty] || diffMeta.medium;
        return `
          <article class="exercise-item" data-ex-idx="${idx}">
            <div class="ex-head">
              <span class="ex-title">تمرين ${idx + 1}: ${TEX.escapeHtml(ex.title)}</span>
              <span class="pill ${dm.cls}">${dm.label}</span>
            </div>
            <p>${TEX.renderInlineText(ex.prompt)}</p>
            ${ex.formula ? TEX.renderBlock(ex.formula) : ""}

            ${stage >= 1 ? `<div class="callout is-amber"><span class="callout-label">💡 تلميح</span><p>${TEX.renderInlineText(ex.hint)}</p></div>` : ""}
            ${
              stage >= 2 && ex.step1
                ? `<div class="revealed-step">
                    <strong>الخطوة 1: ${TEX.escapeHtml(ex.step1.title)}</strong>
                    <p class="rule-note">${TEX.renderInlineText(ex.step1.explanation)}</p>
                    ${ex.step1.formula ? TEX.renderBlock(ex.step1.formula) : ""}
                    ${ex.step1.pitfall ? `<div class="pitfall-callout"><strong>وين ممكن تغلط؟</strong>${TEX.renderInlineText(ex.step1.pitfall)}</div>` : ""}
                  </div>`
                : ""
            }
            ${
              stage >= 3 && ex.step2
                ? `<div class="revealed-step">
                    <strong>الخطوة 2: ${TEX.escapeHtml(ex.step2.title)}</strong>
                    <p class="rule-note">${TEX.renderInlineText(ex.step2.explanation)}</p>
                    ${ex.step2.formula ? TEX.renderBlock(ex.step2.formula) : ""}
                    ${ex.step2.pitfall ? `<div class="pitfall-callout"><strong>وين ممكن تغلط؟</strong>${TEX.renderInlineText(ex.step2.pitfall)}</div>` : ""}
                  </div>`
                : ""
            }
            ${
              stage >= 4 && ex.finalAnswer
                ? `<div class="revealed-step is-final">
                    <strong>✓ ${TEX.escapeHtml(ex.finalAnswer.title)}</strong>
                    <p class="rule-note">${TEX.renderInlineText(ex.finalAnswer.explanation)}</p>
                    ${ex.finalAnswer.formula ? TEX.renderBlock(ex.finalAnswer.formula) : ""}
                  </div>`
                : ""
            }

            <div class="reveal-controls">
              ${
                stage < 4
                  ? `<button type="button" class="btn btn-primary" data-reveal-next="${key}">
                      ${stage === 0 ? "اكشف التلميح" : stage === 1 ? "اكشف الخطوة 1" : stage === 2 ? "اكشف الخطوة 2" : "اكشف الناتج النهائي"}
                    </button>`
                  : `<span class="pill is-success" style="align-self:center">اكتملت الخطوات ✓</span>`
              }
              ${stage > 0 ? `<button type="button" class="btn btn-outline" data-reveal-reset="${key}">إعادة التمرين</button>` : ""}
            </div>
          </article>
        `;
      })
      .join("");

    return `
      <div class="tab-panel" data-panel="train">
        <div class="callout">
          <span class="callout-label">وضع التدريب الموجّه</span>
          <p>تدرّج من التلميح إلى الخطوة 1 ثم الخطوة 2 ثم الناتج النهائي، مع تنبيهات «وين ممكن تغلط؟» بجانب الخطوات الحساسة.</p>
        </div>
        ${html}
      </div>
    `;
  }

  function renderExamTab(mod) {
    const ch = mod.examChallenge;
    const prevAttempt = state.examAttempts[mod.id] || null;
    const isLocked = !state.examSubmitted;
    const unitBadge = ch && ch.unitLabel
      ? `<span class="unit-pill">وحدة الزاوية: ${TEX.escapeHtml(ch.unitLabel)}</span>`
      : `<span class="unit-pill">الوضع القياسي: ${ch && ch.angleMode === "RAD" ? "RAD" : "DEG °"}</span>`;

    return `
      <div class="tab-panel" data-panel="exam">
        <div class="exam-banner">
          <div>
            <strong>${isLocked ? "وضع الامتحان فعّال" : "انتهت المحاولة — راجع التصحيح"}</strong>
            <div style="font-size:0.8rem;color:var(--text-muted)">
              ${isLocked ? "تم إخفاء التلميحات وتنبيهات الفخاخ وأخطاء الكتاب لمحاكاة قاعة الامتحان." : "يمكنك الآن فحص سلّم التصحيح وحساب علامتك من 10."}
            </div>
          </div>
          ${unitBadge}
        </div>

        ${
          ch
            ? `<section class="section-block">
                <h3 class="section-title">سؤال المحاكاة الامتحانية (10 نقاط)</h3>
                <p>${TEX.renderInlineText(ch.prompt)}</p>
                ${TEX.renderBlock(ch.formula)}
                <div id="exam-scratchpad-mount"></div>
                <div id="exam-keypad-mount"></div>
                <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">
                  <button type="button" class="btn btn-primary" id="exam-check-btn">تحقق من حلي</button>
                  <button type="button" class="btn btn-outline" id="exam-reset-btn">محاولة جديدة</button>
                </div>
                <div id="exam-result-mount"></div>
              </section>`
            : ""
        }

        ${
          prevAttempt && !state.examSubmitted
            ? `<div class="callout ${prevAttempt.ok ? "is-success" : "is-amber"}">
                <span class="callout-label">آخر محاولة محفوظة</span>
                <p>النتيجة: ${prevAttempt.score}/${prevAttempt.total} · ${prevAttempt.ok ? "إجابة صحيحة" : "تحتاج مراجعة"}</p>
              </div>`
            : ""
        }

        ${
          mod.quiz
            ? `<section class="section-block">
                <h3 class="section-title">اختبار سريع (اختيار من متعدد)</h3>
                <p>${TEX.renderInlineText(mod.quiz.question)}</p>
                ${mod.quiz.formula ? TEX.renderBlock(mod.quiz.formula) : ""}
                <div class="quiz-options">
                  ${(mod.quiz.options || [])
                    .map((opt, idx) => {
                      let cls = "";
                      if (state.quizSelected !== null) {
                        if (idx === mod.quiz.correctIndex) cls = "is-correct";
                        else if (idx === state.quizSelected) cls = "is-wrong";
                      }
                      return `<button type="button" class="quiz-opt ${cls}" data-quiz-opt="${idx}">
                        <span>${TEX.renderFormulaOption(opt)}</span>
                        <span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-muted)">${idx + 1}</span>
                      </button>`;
                    })
                    .join("")}
                </div>
                ${
                  state.quizSelected !== null
                    ? `<div class="callout ${state.quizSelected === mod.quiz.correctIndex ? "is-success" : "is-error"}">
                        <span class="callout-label">${state.quizSelected === mod.quiz.correctIndex ? "✓ إجابة صحيحة" : "✗ ليست الإجابة الصحيحة"}</span>
                        <p>${TEX.renderInlineText(state.quizSelected === mod.quiz.correctIndex ? mod.quiz.correctExplanation : mod.quiz.wrongExplanation)}</p>
                      </div>`
                    : ""
                }
              </section>`
            : ""
        }
      </div>
    `;
  }

  function renderLessonView() {
    const mod = MODULES.find((m) => m.id === state.activeModuleId);
    if (!mod) return;
    destroySmartInputs();

    const overlay = document.getElementById("lesson-overlay");
    const status = getModuleStatus(mod.id);
    const sMeta = getStatusMeta(status);
    const isAdv = mod.complexityLevel === "rules_heavy";
    const isDone = state.completedIds.has(mod.id);
    const prereq = mod.prerequisiteId ? MODULES.find((m) => m.id === mod.prerequisiteId) : null;

    const tabs = [
      { id: "explain", label: "الشرح والرسم" },
      { id: "pitfalls", label: "الفخاخ والتنبيهات" },
      { id: "train", label: "تدريب" },
      { id: "exam", label: "امتحان" }
    ];

    let tabHtml = "";
    if (state.activeTab === "explain") tabHtml = renderExplainTab(mod);
    else if (state.activeTab === "pitfalls") tabHtml = renderPitfallsTab(mod);
    else if (state.activeTab === "train") tabHtml = renderTrainTab(mod);
    else tabHtml = renderExamTab(mod);

    overlay.innerHTML = `
      <div class="lesson-topbar">
        <div class="lesson-topbar-inner">
          <button type="button" class="back-btn" id="lesson-back-btn" aria-label="العودة للخارطة">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
            <span>الخارطة</span>
          </button>
          <span class="lesson-topbar-title">${String(mod.id).padStart(2, "0")} · ${TEX.escapeHtml(mod.title)}</span>
          <button type="button" class="hdr-cheatsheet-btn" id="lesson-cs-btn" title="ملخص قوانين الامتحان">
            <span aria-hidden="true">⚡</span>
            <span class="cs-btn-label">ملخص القوانين</span>
          </button>
        </div>
        <nav class="lesson-tabs-bar" aria-label="أقسام المربع">
          ${tabs.map((t) => `<button type="button" class="lesson-tab ${state.activeTab === t.id ? "is-active" : ""}" data-lesson-tab="${t.id}">${t.label}</button>`).join("")}
        </nav>
      </div>

      <main class="lesson-surface">
        <header class="lesson-head">
          <div class="lesson-kicker">
            <span class="mod-num">مربع ${String(mod.id).padStart(2, "0")}</span>
            <span class="pill is-neutral">${getStageLabel(mod.stage)}</span>
            ${isAdv ? '<span class="pill is-amber">قواعد متقدمة</span>' : '<span class="pill is-teal">تأسيس مباشر</span>'}
            <span class="pill ${sMeta.cls}">${sMeta.label}</span>
            ${prereq ? `<button type="button" class="pill is-neutral" style="cursor:pointer;border:1px solid var(--border-strong)" data-jump-mod="${prereq.id}">يتطلب: ${String(prereq.id).padStart(2, "0")}</button>` : ""}
          </div>
          <h2 class="lesson-title">${TEX.escapeHtml(mod.title)}</h2>
        </header>
        ${tabHtml}
        <div style="margin-top:28px;padding-top:16px;border-top:1px dashed var(--border);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <button type="button" class="report-link-btn" data-open-report>⚑ أبلغ عن خطأ مطبعي أو علمي</button>
          <span style="font-size:0.75rem;color:var(--text-muted)">حُفظ تقدمك تلقائياً على جهازك</span>
        </div>
      </main>

      <div class="lesson-bottom-bar">
        <div class="lesson-bottom-inner">
          <button type="button" class="btn btn-outline" id="lesson-review-btn">
            ${state.needsReviewIds.has(mod.id) ? "✓ محدد للمراجعة" : "وضع علامة مراجعة"}
          </button>
          <button type="button" class="btn ${isDone ? "btn-success" : "btn-primary"}" id="lesson-complete-btn">
            ${isDone ? "✓ أتممت فهم هذا المربع" : "أتممت فهم هذا المربع"}
          </button>
        </div>
      </div>
    `;

    overlay.querySelector("#lesson-back-btn").onclick = closeModule;
    overlay.querySelector("#lesson-cs-btn").onclick = requestOpenCheatsheet;

    overlay.querySelectorAll("[data-lesson-tab]").forEach((btn) => {
      btn.onclick = () => {
        state.activeTab = btn.getAttribute("data-lesson-tab");
        state.examActive = state.activeTab === "exam";
        state.examSubmitted = false;
        overlay.scrollTop = 0;
        renderLessonView();
      };
    });

    overlay.querySelectorAll("[data-jump-mod]").forEach((btn) => {
      btn.onclick = () => openModule(Number(btn.getAttribute("data-jump-mod")), "explain");
    });

    overlay.querySelectorAll("[data-open-report]").forEach((btn) => {
      btn.onclick = () => PHASE2.openReportModal(
        { moduleId: mod.id, title: mod.title, activeTab: state.activeTab },
        { onToast: showToast }
      );
    });

    // Mount ALL Interactive SVG Visual Aids with per-module config
    overlay.querySelectorAll("[data-va-mount]").forEach((el) => {
      const vid = el.getAttribute("data-va-mount");
      const cfg = (mod.visualAidConfig && mod.visualAidConfig[vid]) || {};
      VISUALS.mount(vid, el, cfg);
    });

    overlay.querySelectorAll("[data-reveal-next]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.getAttribute("data-reveal-next");
        state.guidedState[key] = Math.min(4, Number(state.guidedState[key] || 0) + 1);
        persistAll();
        renderLessonView();
      };
    });
    overlay.querySelectorAll("[data-reveal-reset]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.getAttribute("data-reveal-reset");
        delete state.guidedState[key];
        persistAll();
        renderLessonView();
      };
    });

    overlay.querySelectorAll("[data-quiz-opt]").forEach((btn) => {
      btn.onclick = () => {
        state.quizSelected = Number(btn.getAttribute("data-quiz-opt"));
        if (state.quizSelected !== mod.quiz.correctIndex) {
          state.needsReviewIds.add(mod.id);
          persistAll();
        }
        renderLessonView();
      };
    });

    overlay.querySelector("#lesson-complete-btn").onclick = () => {
      if (state.completedIds.has(mod.id)) {
        state.completedIds.delete(mod.id);
        showToast("تم إلغاء علامة الإتمام للمربع");
      } else {
        state.completedIds.add(mod.id);
        state.needsReviewIds.delete(mod.id);
        showToast("أحسنت! تم حفظ تقدمك");
      }
      persistAll();
      renderLessonView();
    };

    overlay.querySelector("#lesson-review-btn").onclick = () => {
      if (state.needsReviewIds.has(mod.id)) {
        state.needsReviewIds.delete(mod.id);
        showToast("أُزيل المربع من قائمة المراجعة");
      } else {
        state.needsReviewIds.add(mod.id);
        state.completedIds.delete(mod.id);
        showToast("أُضيف المربع إلى قائمة «يحتاج مراجعة»");
      }
      persistAll();
      renderLessonView();
    };

    // Mount Smart Input Combo inside Exam Tab
    if (state.activeTab === "exam" && mod.examChallenge) {
      const spEl = overlay.querySelector("#exam-scratchpad-mount");
      const kpEl = overlay.querySelector("#exam-keypad-mount");
      if (spEl) activeScratchpad = SMART.createScratchpad(spEl);
      if (kpEl) {
        activeKeypad = SMART.createMathKeypad(kpEl, {
          angleMode: mod.examChallenge.angleMode || "DEG",
          initialValue: ""
        });
      }

      const checkBtn = overlay.querySelector("#exam-check-btn");
      const resetBtn = overlay.querySelector("#exam-reset-btn");
      const resultMount = overlay.querySelector("#exam-result-mount");

      if (checkBtn) {
        checkBtn.onclick = () => {
          const userAns = activeKeypad ? activeKeypad.getValue() : "";
          const angleMode = activeKeypad ? activeKeypad.getAngleMode() : mod.examChallenge.angleMode || "DEG";
          const res = EVAL.checkEquivalence(userAns, mod.examChallenge.expected, { angleMode });
          state.examSubmitted = true;

          const rubric = mod.examChallenge.rubric || [];
          const totalPts = rubric.reduce((sum, r) => sum + (r.pts || 0), 0);

          if (resultMount) {
            resultMount.innerHTML = `
              <div class="callout ${res.ok ? "is-success" : "is-error"}" style="margin-top:12px">
                <span class="callout-label">${res.ok ? "✓ إجابة صحيحة ومتكافئة" : "✗ بحاجة إلى مراجعة"}</span>
                <p>${TEX.escapeHtml(res.message)}</p>
              </div>
              <div class="section-block" style="margin-top:18px">
                <h4 class="section-title is-amber">سُلّم تصحيح جامعي (${totalPts} نقاط)</h4>
                <p class="rule-note">ضع علامة صح أمام كل خطوة نفّذتها بدقة في مسودتك لحساب علامتك النهائية:</p>
                <div class="rubric-list">
                  ${rubric
                    .map(
                      (r) => `<label class="rubric-item">
                        <input type="checkbox" data-rubric-chk="${r.id}" data-pts="${r.pts || 0}" ${res.ok ? "checked" : ""} />
                        <span>${TEX.renderInlineText(r.text)}</span>
                        <span class="rubric-pts">${r.pts} ن</span>
                      </label>`
                    )
                    .join("")}
                </div>
                <div id="exam-score-summary" class="callout" style="margin-top:10px"></div>
              </div>
            `;

            const updateScore = () => {
              const checks = Array.from(resultMount.querySelectorAll("[data-rubric-chk]"));
              const earned = checks.reduce((s, c) => s + (c.checked ? Number(c.getAttribute("data-pts") || 0) : 0), 0);
              const allChecked = checks.every((c) => c.checked);
              const passed = res.ok && allChecked;

              state.examAttempts[mod.id] = { ok: passed, score: earned, total: totalPts, answer: userAns, angleMode, ts: Date.now() };
              if (!passed) state.needsReviewIds.add(mod.id);
              else state.needsReviewIds.delete(mod.id);
              persistAll();

              const sumEl = resultMount.querySelector("#exam-score-summary");
              if (sumEl) {
                sumEl.className = "callout " + (passed ? "is-success" : "is-amber");
                sumEl.innerHTML = `
                  <span class="callout-label">الدرجة المحسوبة: ${earned} / ${totalPts}</span>
                  <p>${passed ? "أداء ممتاز! لا حاجة لوضع علامة مراجعة على هذا المربع." : "تم تعليم هذا المربع تلقائياً بـ «يحتاج مراجعة» حتى تعود إليه لاحقاً."}</p>
                `;
              }
            };
            resultMount.querySelectorAll("[data-rubric-chk]").forEach((c) => (c.onchange = updateScore));
            updateScore();
          }
        };
      }

      if (resetBtn) {
        resetBtn.onclick = () => {
          state.examSubmitted = false;
          if (activeKeypad) activeKeypad.setValue("");
          if (activeScratchpad) activeScratchpad.clear();
          if (resultMount) resultMount.innerHTML = "";
        };
      }
    }
  }

  function requestOpenCheatsheet() {
    state.menuOpen = false;
    renderHeaderState();
    const inActiveExam =
      state.stageExamActive ||
      (state.activeModuleId !== null && state.activeTab === "exam" && !state.examSubmitted);
    if (inActiveExam) {
      const dlg = document.getElementById("confirm-dialog");
      if (dlg) dlg.hidden = false;
      return;
    }
    openCheatsheet();
  }

  function openCheatsheet() {
    state.csOpen = true;
    const drawer = document.getElementById("cheatsheet-drawer");
    if (drawer) {
      drawer.hidden = false;
      drawer.classList.toggle("hide-print-errata", !state.csPrintErrata);
    }
    renderCheatsheetBody();
  }

  function closeCheatsheet() {
    state.csOpen = false;
    const drawer = document.getElementById("cheatsheet-drawer");
    if (drawer) drawer.hidden = true;
  }

  function renderCheatsheetBody() {
    const body = document.getElementById("cs-body");
    const stageWrap = document.getElementById("cs-stage-chips");
    if (!body) return;

    if (stageWrap) {
      stageWrap.innerHTML = STAGES.map(
        (st) => `<button type="button" class="filter-chip ${state.csStage === st.id ? "is-active" : ""}" data-cs-stage="${st.id}">${st.shortLabel}</button>`
      ).join("");
      stageWrap.querySelectorAll("[data-cs-stage]").forEach((b) => {
        b.onclick = () => {
          state.csStage = b.getAttribute("data-cs-stage");
          renderCheatsheetBody();
        };
      });
    }

    const q = state.csSearch.trim().toLowerCase();
    const entries = getExamFormulas().filter((e) => {
      if (state.csStage !== "all" && e.stage !== state.csStage) return false;
      if (q) {
        const hay = [String(e.moduleId), e.title, e.laws.map((l) => l.label + " " + (l.note || "")).join(" "), e.bookCorrection || ""].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!entries.length) {
      body.innerHTML = `<div class="empty-state">لا توجد قوانين مطابقة لعبارة البحث.</div>`;
      return;
    }

    body.innerHTML = entries
      .map(
        (e) => `
      <section class="cs-module ${e.complexityLevel === "rules_heavy" ? "is-advanced" : ""}">
        <div class="cs-mod-head">
          <strong style="font-size:0.96rem">${String(e.moduleId).padStart(2, "0")} · ${TEX.escapeHtml(e.title)}</strong>
          ${e.complexityLevel === "rules_heavy" ? '<span class="pill is-amber">متقدم</span>' : ""}
        </div>
        ${e.laws
          .map(
            (l) => `<div>
              <div style="font-size:0.84rem;font-weight:700;color:var(--text-muted)">${TEX.escapeHtml(l.label)}</div>
              ${TEX.renderBlock(l.formula)}
              ${l.note ? `<div style="font-size:0.8rem;color:var(--text-muted)">${TEX.renderInlineText(l.note)}</div>` : ""}
            </div>`
          )
          .join("")}
        ${
          e.bookCorrection
            ? `<div class="callout is-amber cs-errata-block" style="padding:10px 12px">
                <span class="callout-label">تنبيه الكتاب</span>
                <p style="font-size:0.82rem">${TEX.renderInlineText(e.bookCorrection)}</p>
              </div>`
            : ""
        }
      </section>`
      )
      .join("");
  }

  function openPlacement() {
    PHASE2.openPlacementQuiz({
      onPlacementSaved: (res) => {
        state.placementResult = res;
        persistAll();
        renderPlacementBanner();
      },
      onOpenModule: (mid) => openModule(mid, "explain")
    });
  }

  function openBackup() {
    state.menuOpen = false;
    renderHeaderState();
    PHASE2.openBackupModal({
      onToast: showToast,
      onStateReload: reloadFromStorage
    });
  }

  function bindGlobalEvents() {
    const brandMark = document.getElementById("brand-mark");
    if (brandMark) brandMark.innerHTML = ROUTE_ICON_SVG;

    document.getElementById("brand-btn")?.addEventListener("click", () => {
      if (state.activeModuleId !== null || state.stageExamActive) closeModule();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.getElementById("hero-placement-btn")?.addEventListener("click", openPlacement);
    document.getElementById("hdr-cheatsheet-btn")?.addEventListener("click", requestOpenCheatsheet);

    document.getElementById("hdr-menu-btn")?.addEventListener("click", () => {
      state.menuOpen = !state.menuOpen;
      renderHeaderState();
    });

    document.getElementById("quick-menu-backdrop")?.addEventListener("click", () => {
      state.menuOpen = false;
      renderHeaderState();
    });

    document.getElementById("qm-font-dec")?.addEventListener("click", () => {
      state.fontSize = Math.max(FONT_MIN, state.fontSize - FONT_STEP);
      persistAll();
      applyThemeAndFont();
      renderHeaderState();
    });

    document.getElementById("qm-font-inc")?.addEventListener("click", () => {
      state.fontSize = Math.min(FONT_MAX, state.fontSize + FONT_STEP);
      persistAll();
      applyThemeAndFont();
      renderHeaderState();
    });

    document.getElementById("qm-theme-btn")?.addEventListener("click", () => {
      state.dark = !state.dark;
      persistAll();
      applyThemeAndFont();
      renderHeaderState();
    });

    document.getElementById("qm-cheatsheet-btn")?.addEventListener("click", requestOpenCheatsheet);
    document.getElementById("qm-backup-btn")?.addEventListener("click", openBackup);
    document.getElementById("qm-placement-btn")?.addEventListener("click", () => {
      state.menuOpen = false;
      renderHeaderState();
      openPlacement();
    });

    document.getElementById("search-input")?.addEventListener("input", (e) => {
      state.searchQuery = e.target.value || "";
      renderRoadmap();
    });

    document.getElementById("cs-close-btn")?.addEventListener("click", closeCheatsheet);
    document.getElementById("cheatsheet-drawer")?.addEventListener("click", (e) => {
      if (e.target.id === "cheatsheet-drawer") closeCheatsheet();
    });
    document.getElementById("cs-search-input")?.addEventListener("input", (e) => {
      state.csSearch = e.target.value || "";
      renderCheatsheetBody();
    });
    document.getElementById("cs-print-errata")?.addEventListener("change", (e) => {
      state.csPrintErrata = !!e.target.checked;
      document.getElementById("cheatsheet-drawer")?.classList.toggle("hide-print-errata", !state.csPrintErrata);
    });
    document.getElementById("cs-print-btn")?.addEventListener("click", () => {
      window.print();
    });

    document.getElementById("confirm-cancel-btn")?.addEventListener("click", () => {
      document.getElementById("confirm-dialog").hidden = true;
    });
    document.getElementById("confirm-open-btn")?.addEventListener("click", () => {
      document.getElementById("confirm-dialog").hidden = true;
      openCheatsheet();
    });

    document.getElementById("dev-inspector-btn")?.addEventListener("click", () => {
      const counts = {
        modules: MODULES.length,
        visualAids: Object.keys(VISUALS.registry).length,
        reports: STORAGE.getPendingReports().length,
        katex: !!(window.katex && window.katex.renderToString)
      };
      showToast(`DEV: ${counts.modules} مربع · ${counts.visualAids} SVG · بلاغات=${counts.reports} · KaTeX=${counts.katex}`);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const gm = document.getElementById("generic-modal");
        if (gm && !gm.hidden) PHASE2.closeModal();
        else if (state.csOpen) closeCheatsheet();
        else if (state.menuOpen) { state.menuOpen = false; renderHeaderState(); }
        else if (state.activeModuleId !== null || state.stageExamActive) closeModule();
      }
    });
  }

  function init() {
    applyThemeAndFont();
    bindGlobalEvents();
    renderHeaderState();
    renderProgressStrip();
    renderPlacementBanner();
    renderFilters();
    renderRoadmap();

    window.addEventListener("load", () => {
      renderRoadmap();
      if (state.activeModuleId !== null) renderLessonView();
      if (state.csOpen) renderCheatsheetBody();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
