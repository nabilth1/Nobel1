"use strict";

(function () {
  const { STAGES, MODULES, getExamFormulas } = window.MASAR_DATA;
  const TEX = window.MASAR_TEX;
  const EVAL = window.MASAR_EVAL;
  const AUDIO = window.MASAR_AUDIO;
  const VISUALS = window.MASAR_VISUAL_AIDS;
  const SMART = window.MASAR_SMART_INPUT;
  const STORAGE = window.MASAR_STORAGE;
  const PHASE2 = window.MASAR_PHASE2;
  const CONFIG = window.MASAR_CONFIG || { IS_BETA: false, SUPPORT_EMAIL: "", ENABLE_PHOTO_GRADING: false };

  const FONT_MIN = 15;
  const FONT_MAX = 23;
  const FONT_STEP = 2;

  // Strict Linear Sequential Path inside EVERY unit (NO top tab bar!)
  const STEP_ORDER = ["explain", "pitfalls", "train", "exam"];
  const STEP_TITLES = {
    explain: "أولاً — التأسيس",
    pitfalls: "ثانياً — الفخوخ والتنبيهات",
    train: "ثالثاً — التدريب",
    exam: "رابعاً — الامتحان"
  };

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
      stepProgress: saved.stepProgress || {}, // { [moduleId]: 0..4 }

      searchQuery: "",

      // Active unit (strict linear steps)
      activeModuleId: null,
      activeStep: "explain", // explain | pitfalls | train | exam
      examSubmitted: false,
      quizSelected: null,

      // Cheatsheet drawer
      csOpen: false,
      csSearch: "",
      csStage: "all",
      csPrintErrata: true,

      // Header menu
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
      stepProgress: state.stepProgress
    });
  }

  function reloadFromStorage(toastMsg) {
    const q = state.searchQuery;
    state = hydrateState();
    state.searchQuery = q;
    applyThemeAndFont();
    renderHeaderState();
    renderProgressStrip();
    renderModulesGrid();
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

  // Computes student's training level label + exact progress % for the minimal main unit card
  function computeUnitProgress(modId) {
    const mod = MODULES.find((m) => m.id === modId);
    const totalEx = mod && Array.isArray(mod.guidedExercises) ? mod.guidedExercises.length : 5;
    let exDone = 0;
    for (let i = 0; i < totalEx; i++) {
      if (Number(state.guidedState[`${modId}:${i}`] || 0) >= 4) exDone++;
    }

    const reachedStep = Number(state.stepProgress[modId] || 0); // 0..4
    const exam = state.examAttempts[modId];
    const hasPassedExam = !!(exam && exam.ok);

    let pct = 0;
    if (state.completedIds.has(modId) || hasPassedExam) {
      pct = 100;
    } else {
      // Weighted cleanly: step 1 (20%) + step 2 (20%) + training exercises (35%) + exam attempt (25%)
      const foundationPts = reachedStep >= 1 ? 20 : 0;
      const pitfallsPts = reachedStep >= 2 ? 20 : 0;
      const trainPts = Math.round((exDone / Math.max(1, totalEx)) * 35);
      const examPts = exam ? Math.round(((exam.score || 0) / Math.max(1, exam.total || 10)) * 25) : 0;
      pct = Math.min(99, foundationPts + pitfallsPts + trainPts + examPts);
      if (pct === 0 && state.inProgressIds.has(modId)) pct = 10;
    }

    let levelLabel = "لم يبدأ";
    let statusClass = "is-new";
    if (state.needsReviewIds.has(modId)) {
      levelLabel = "إعادة مراجعة";
      statusClass = "is-review";
    } else if (pct >= 100) {
      levelLabel = "مكتمل";
      statusClass = "is-done";
    } else if (reachedStep >= 4 || exam) {
      levelLabel = "مستوى: الامتحان";
      statusClass = "is-progress";
    } else if (reachedStep >= 3 || exDone > 0) {
      levelLabel = `مستوى: التدريب (${exDone}/${totalEx})`;
      statusClass = "is-progress";
    } else if (reachedStep >= 2) {
      levelLabel = "مستوى: الفخوخ والتنبيهات";
      statusClass = "is-progress";
    } else if (reachedStep >= 1 || state.inProgressIds.has(modId)) {
      levelLabel = "مستوى: التأسيس";
      statusClass = "is-progress";
    }

    return { pct, levelLabel, statusClass };
  }

  const ROUTE_ICON_SVG = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 20h4v-4h4v-4h4V8h4"/>
      <circle cx="4" cy="20" r="1.4" fill="currentColor"/>
      <circle cx="20" cy="8" r="1.4" fill="currentColor"/>
    </svg>
  `;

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
    const sumPct = MODULES.reduce((acc, m) => acc + computeUnitProgress(m.id).pct, 0);
    const avgPct = Math.round(sumPct / Math.max(1, total));
    const doneCount = MODULES.filter((m) => computeUnitProgress(m.id).pct >= 100).length;
    const revCount = state.needsReviewIds.size;

    container.innerHTML = `
      <div class="progress-stats">
        <span class="stat-item"><span class="stat-dot is-done"></span>الوحدات المكتملة: ${doneCount} / ${total}</span>
        <span class="stat-item"><span class="stat-dot is-prog"></span>التقدّم العام: ${avgPct}%</span>
        <span class="stat-item"><span class="stat-dot is-rev"></span>لإعادة المراجعة: ${revCount}</span>
      </div>
      <div class="progress-bar-wrap" aria-label="نسبة التقدم العام ${avgPct}%">
        <div class="progress-bar-fill" style="width:${avgPct}%"></div>
      </div>
    `;
  }

  // ULTRA-CLEAN MINIMAL HOME CARDS: Big Unit Title ONLY + Training Level + Progress %
  function renderModulesGrid() {
    const grid = document.getElementById("modules-grid");
    if (!grid) return;

    const q = state.searchQuery.trim().toLowerCase();
    const list = MODULES.filter((m) => {
      if (!q) return true;
      return m.title.toLowerCase().includes(q) || String(m.id).includes(q);
    });

    if (!list.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">لا توجد وحدة مطابقة للبحث.</div>`;
      return;
    }

    grid.innerHTML = list
      .map((m) => {
        const prog = computeUnitProgress(m.id);
        return `
          <button type="button" class="unit-card-minimal ${prog.statusClass}" data-open-mod="${m.id}">
            <h2 class="unit-card-title">${TEX.escapeHtml(m.title)}</h2>
            <div class="unit-card-meta">
              <span class="unit-card-level">${TEX.escapeHtml(prog.levelLabel)}</span>
              <span class="unit-card-pct">${prog.pct}%</span>
            </div>
            <div class="unit-card-track" aria-hidden="true">
              <div class="unit-card-fill" style="width:${prog.pct}%"></div>
            </div>
          </button>`;
      })
      .join("");

    grid.querySelectorAll("[data-open-mod]").forEach((btn) => {
      btn.onclick = () => openModule(Number(btn.getAttribute("data-open-mod")));
    });
  }

  function destroyActiveMedia() {
    if (AUDIO && typeof AUDIO.stopAll === "function") AUDIO.stopAll();
    if (activeScratchpad && typeof activeScratchpad.destroy === "function") activeScratchpad.destroy();
    activeScratchpad = null;
    activeKeypad = null;
  }

  function markStepReached(modId, stepName) {
    const idx = STEP_ORDER.indexOf(stepName) + 1; // 1..4
    const cur = Number(state.stepProgress[modId] || 0);
    if (idx > cur) {
      state.stepProgress[modId] = idx;
    }
    state.inProgressIds.add(modId);
    persistAll();
  }

  function openModule(id) {
    const mod = MODULES.find((m) => m.id === id);
    if (!mod) return;
    destroyActiveMedia();
    state.activeModuleId = id;
    state.activeStep = "explain";
    state.examSubmitted = false;
    state.quizSelected = null;

    markStepReached(id, "explain");

    const overlay = document.getElementById("lesson-overlay");
    if (overlay) {
      overlay.hidden = false;
      overlay.scrollTop = 0;
    }
    document.body.style.overflow = "hidden";
    renderUnitView();
    renderProgressStrip();
    renderModulesGrid();
  }

  function closeModule() {
    destroyActiveMedia();
    state.activeModuleId = null;
    const overlay = document.getElementById("lesson-overlay");
    if (overlay) overlay.hidden = true;
    document.body.style.overflow = "";
    renderProgressStrip();
    renderModulesGrid();
  }

  function goToNextStep() {
    const mod = MODULES.find((m) => m.id === state.activeModuleId);
    if (!mod) return;
    destroyActiveMedia();

    const curIdx = STEP_ORDER.indexOf(state.activeStep);
    if (curIdx < STEP_ORDER.length - 1) {
      const nextStep = STEP_ORDER[curIdx + 1];
      state.activeStep = nextStep;
      state.examSubmitted = false;
      markStepReached(mod.id, nextStep);
      const overlay = document.getElementById("lesson-overlay");
      if (overlay) overlay.scrollTop = 0;
      renderUnitView();
      return;
    }

    // Finished Step 4 (Exam) -> return to home grid with updated level/%
    closeModule();
    showToast("تم حفظ تقدّم الوحدة بنجاح");
  }

  function goToPrevStep() {
    const curIdx = STEP_ORDER.indexOf(state.activeStep);
    if (curIdx <= 0) {
      closeModule();
      return;
    }
    destroyActiveMedia();
    state.activeStep = STEP_ORDER[curIdx - 1];
    state.examSubmitted = false;
    const overlay = document.getElementById("lesson-overlay");
    if (overlay) overlay.scrollTop = 0;
    renderUnitView();
  }

  function toggleReviewCurrentUnit() {
    const modId = state.activeModuleId;
    if (modId == null) return;
    if (state.needsReviewIds.has(modId)) {
      state.needsReviewIds.delete(modId);
      showToast("أُزيلت الوحدة من قائمة إعادة المراجعة");
    } else {
      state.needsReviewIds.add(modId);
      state.completedIds.delete(modId);
      showToast("حُفظت الوحدة في قائمة «إعادة المراجعة»");
    }
    persistAll();
    renderUnitView();
    renderProgressStrip();
    renderModulesGrid();
  }

  // STEP 1 — أولاً: التأسيس (Rules + HTML5/Arabic Speech Audio Player under EVERY rule!)
  function renderFoundationStep(mod) {
    const prereq = mod.prerequisiteId ? MODULES.find((m) => m.id === mod.prerequisiteId) : null;
    const rulesHtml = (mod.rules || [])
      .map(
        (r, ri) => `
      <div class="rule-row">
        <div class="rule-label">${TEX.escapeHtml(r.label)}</div>
        ${TEX.renderBlock(r.formula)}
        ${r.note ? `<p class="rule-note">${TEX.renderInlineText(r.note)}</p>` : ""}
        <div class="audio-mount" data-audio-idx="${ri}"></div>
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
            <h3 class="section-title">الرسوم التفاعلية</h3>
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
                  المتطلب السابق: ${TEX.escapeHtml(prereq.title)}
                </button>`
              : ""
          }
        </section>

        <section class="section-block">
          <h3 class="section-title">القوانين والشرح الصوتي</h3>
          <div>${rulesHtml}</div>
        </section>

        ${visualsHtml}

        <section class="section-block">
          <h3 class="section-title">مثال بسيط محلول</h3>
          <p>${TEX.renderInlineText(mod.examplePrompt)}</p>
          ${mod.exampleFormula ? TEX.renderBlock(mod.exampleFormula) : ""}
          <div>${stepsHtml}</div>
        </section>

        ${
          mod.futureUse
            ? `<section class="section-block">
                <div class="callout is-success">
                  <span class="callout-label">أين ستستعمل هذه الوحدة لاحقاً؟</span>
                  <p>${TEX.renderInlineText(mod.futureUse)}</p>
                </div>
              </section>`
            : ""
        }
      </div>
    `;
  }

  // STEP 2 — ثانياً: الفخوخ والتنبيهات (Errata + Common Mistake + At Least 2 Worked Trap Examples!)
  function renderPitfallsStep(mod) {
    const cm = mod.commonMistake;
    const trapExamples = Array.isArray(mod.trapExamples) ? mod.trapExamples : [];

    const examplesHtml = trapExamples
      .map(
        (ex, i) => `
      <article class="trap-example-card">
        <h4 class="trap-ex-title">${TEX.escapeHtml(ex.title || `مثال ${i + 1}`)}</h4>
        <p>${TEX.renderInlineText(ex.statement)}</p>
        <div class="callout is-error">
          <span class="callout-label">✗ أين يقع الخطأ؟</span>
          <p>${TEX.renderInlineText(ex.wrongWork)}</p>
        </div>
        <div class="callout is-success">
          <span class="callout-label">✓ الحل الصحيح</span>
          <p>${TEX.renderInlineText(ex.solutionSteps)}</p>
          ${ex.answer ? TEX.renderBlock(ex.answer) : ""}
        </div>
      </article>`
      )
      .join("");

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
            : ""
        }

        ${
          cm
            ? `<section class="section-block">
                <h3 class="section-title is-error">الخطأ الشائع وطريقة تجنّبه</h3>
                <p>${TEX.renderInlineText(cm.summary)}</p>
                <div class="compare-stack">
                  <div class="callout is-error">
                    <span class="callout-label">✗ صيغة خاطئة يجب تجنبها</span>
                    ${TEX.renderBlock(cm.wrongFormula)}
                  </div>
                  <div class="callout is-success">
                    <span class="callout-label">✓ الصيغة الصحيحة</span>
                    ${TEX.renderBlock(cm.rightFormula)}
                  </div>
                </div>
                ${
                  cm.advice
                    ? `<div class="callout">
                        <span class="callout-label">نصيحة مهمة</span>
                        <p>${TEX.renderInlineText(cm.advice)}</p>
                      </div>`
                    : ""
                }
              </section>`
            : ""
        }

        <section class="section-block">
          <h3 class="section-title is-amber">أمثلة محلولة على الفخ (${trapExamples.length})</h3>
          <div class="trap-examples-stack">${examplesHtml}</div>
        </section>

        <div>
          <button type="button" class="report-link-btn" data-open-report>⚑ أبلغ عن خطأ مطبعي أو علمي</button>
        </div>
      </div>
    `;
  }

  // STEP 3 — ثالثاً: التدريب (At least 5 progressive exercises: سهل ← متوسط ← صعب)
  function renderTrainStep(mod) {
    const exercises = mod.guidedExercises || [];
    const diffMeta = {
      easy: { label: "سهل", cls: "is-teal" },
      direct: { label: "سهل", cls: "is-teal" },
      medium: { label: "متوسط", cls: "is-neutral" },
      hard: { label: "صعب", cls: "is-amber" },
      trap: { label: "صعب", cls: "is-amber" }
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
                  : `<span class="pill is-success" style="align-self:center">أُنجز التمرين ✓</span>`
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
          <span class="callout-label">تدريب متدرّج (${exercises.length} تمارين)</span>
          <p>تتدرّج التمارين من السهل إلى المتوسط ثم الصعب بنمط حل تدريجي: تلميح ← الخطوة 1 ← الخطوة 2 ← الناتج النهائي.</p>
        </div>
        ${html}
      </div>
    `;
  }

  // STEP 4 — رابعاً: الامتحان (Updates training level & % on the main unit card!)
  function renderExamStep(mod) {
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
            <strong>${isLocked ? "الامتحان الختامي للوحدة" : "نتيجة الامتحان جاهزة"}</strong>
            <div style="font-size:0.8rem;color:var(--text-muted)">
              ${isLocked ? "تحديث مستوى التدريب ونسبة التقدّم على البطاقة الرئيسية يتم تلقائياً بعد التحقق من حلك." : "تم تحديث مستوى التدريب ونسبة التقدّم في الشاشة الرئيسية."}
            </div>
          </div>
          ${unitBadge}
        </div>

        ${
          ch
            ? `<section class="section-block">
                <h3 class="section-title">سؤال الامتحان (10 نقاط)</h3>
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
                <p>النتيجة: ${prevAttempt.score}/${prevAttempt.total}</p>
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

  function renderUnitView() {
    const mod = MODULES.find((m) => m.id === state.activeModuleId);
    if (!mod) return;
    destroyActiveMedia();

    const overlay = document.getElementById("lesson-overlay");
    const stepIdx = STEP_ORDER.indexOf(state.activeStep);
    const isLastStep = stepIdx === STEP_ORDER.length - 1;
    const isReview = state.needsReviewIds.has(mod.id);
    const stepPct = Math.round(((stepIdx + 1) / STEP_ORDER.length) * 100);

    let bodyHtml = "";
    if (state.activeStep === "explain") bodyHtml = renderFoundationStep(mod);
    else if (state.activeStep === "pitfalls") bodyHtml = renderPitfallsStep(mod);
    else if (state.activeStep === "train") bodyHtml = renderTrainStep(mod);
    else bodyHtml = renderExamStep(mod);

    overlay.innerHTML = `
      <div class="lesson-topbar">
        <div class="lesson-topbar-inner">
          <button type="button" class="back-btn" id="lesson-back-btn" aria-label="الخطوة السابقة أو العودة للرئيسية">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
            <span>${stepIdx === 0 ? "الوحدات" : "السابق"}</span>
          </button>
          <span class="lesson-topbar-title">${STEP_TITLES[state.activeStep]}</span>
          <button type="button" class="hdr-cheatsheet-btn" id="lesson-cs-btn" title="ملخص قوانين الامتحان">
            <span aria-hidden="true">⚡</span>
            <span class="cs-btn-label">ملخص القوانين</span>
          </button>
        </div>
        <div class="linear-progress-track" aria-label="الخطوة ${stepIdx + 1} من ${STEP_ORDER.length}">
          <div class="linear-progress-fill" style="width:${stepPct}%"></div>
        </div>
      </div>

      <main class="lesson-surface">
        <header class="lesson-head">
          <span class="linear-step-indicator">الخطوة ${stepIdx + 1} من ${STEP_ORDER.length} · ${STEP_TITLES[state.activeStep]}</span>
          <h2 class="lesson-title">${TEX.escapeHtml(mod.title)}</h2>
        </header>
        ${bodyHtml}
        <div style="margin-top:28px;padding-top:16px;border-top:1px dashed var(--border);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <button type="button" class="report-link-btn" data-open-report>⚑ أبلغ عن خطأ مطبعي أو علمي</button>
          <span style="font-size:0.75rem;color:var(--text-muted)">حُفظ تقدمك تلقائياً</span>
        </div>
      </main>

      <div class="lesson-bottom-bar">
        <div class="lesson-bottom-inner">
          <button type="button" class="btn btn-outline ${isReview ? "is-review-active" : ""}" id="lesson-review-btn">
            ${isReview ? "✓ ضمن إعادة المراجعة" : "إعادة المراجعة"}
          </button>
          <button type="button" class="btn btn-primary" id="lesson-next-btn">
            ${isLastStep ? "إنهاء الوحدة" : "التالي"}
          </button>
        </div>
      </div>
    `;

    overlay.querySelector("#lesson-back-btn").onclick = goToPrevStep;
    overlay.querySelector("#lesson-cs-btn").onclick = requestOpenCheatsheet;
    overlay.querySelector("#lesson-review-btn").onclick = toggleReviewCurrentUnit;
    overlay.querySelector("#lesson-next-btn").onclick = goToNextStep;

    overlay.querySelectorAll("[data-jump-mod]").forEach((btn) => {
      btn.onclick = () => openModule(Number(btn.getAttribute("data-jump-mod")));
    });

    overlay.querySelectorAll("[data-open-report]").forEach((btn) => {
      btn.onclick = () => PHASE2.openReportModal(
        { moduleId: mod.id, title: mod.title, activeStep: state.activeStep },
        { onToast: showToast }
      );
    });

    // Mount Audio Players under EVERY rule on Step 1 (Foundation)
    if (state.activeStep === "explain") {
      overlay.querySelectorAll("[data-audio-idx]").forEach((el) => {
        const idx = Number(el.getAttribute("data-audio-idx"));
        const rule = (mod.rules || [])[idx];
        if (rule && AUDIO) {
          AUDIO.mount(el, {
            audioUrl: rule.audioUrl || "",
            text: rule.audioScript || `${rule.label}. ${rule.note || ""}`,
            label: `تسجيل صوتي يشرح قاعدة ${rule.label}`
          });
        }
      });

      overlay.querySelectorAll("[data-va-mount]").forEach((el) => {
        const vid = el.getAttribute("data-va-mount");
        const cfg = (mod.visualAidConfig && mod.visualAidConfig[vid]) || {};
        VISUALS.mount(vid, el, cfg);
      });
    }

    // Guided Training reveal buttons (Step 3)
    overlay.querySelectorAll("[data-reveal-next]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.getAttribute("data-reveal-next");
        state.guidedState[key] = Math.min(4, Number(state.guidedState[key] || 0) + 1);
        persistAll();
        renderUnitView();
        renderProgressStrip();
        renderModulesGrid();
      };
    });
    overlay.querySelectorAll("[data-reveal-reset]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.getAttribute("data-reveal-reset");
        delete state.guidedState[key];
        persistAll();
        renderUnitView();
        renderProgressStrip();
        renderModulesGrid();
      };
    });

    // Quick quiz (Step 4)
    overlay.querySelectorAll("[data-quiz-opt]").forEach((btn) => {
      btn.onclick = () => {
        state.quizSelected = Number(btn.getAttribute("data-quiz-opt"));
        if (state.quizSelected !== mod.quiz.correctIndex) {
          state.needsReviewIds.add(mod.id);
          persistAll();
        }
        renderUnitView();
        renderProgressStrip();
        renderModulesGrid();
      };
    });

    // Smart Input Combo (Step 4)
    if (state.activeStep === "exam" && mod.examChallenge) {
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
                <h4 class="section-title is-amber">سُلّم التصحيح (${totalPts} نقاط)</h4>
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
              state.stepProgress[mod.id] = 4;
              if (passed) {
                state.completedIds.add(mod.id);
                state.needsReviewIds.delete(mod.id);
              } else {
                state.completedIds.delete(mod.id);
                state.needsReviewIds.add(mod.id);
              }
              persistAll();
              renderProgressStrip();
              renderModulesGrid();

              const sumEl = resultMount.querySelector("#exam-score-summary");
              if (sumEl) {
                sumEl.className = "callout " + (passed ? "is-success" : "is-amber");
                sumEl.innerHTML = `
                  <span class="callout-label">الدرجة: ${earned} / ${totalPts}</span>
                  <p>${passed ? "أحسنت! تم تحديث المربع الرئيسي إلى مكتمل (100%)." : "تم حفظ الوحدة ضمن «إعادة المراجعة» وتحديث نسبة التقدّم."}</p>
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
    const inActiveExam = state.activeModuleId !== null && state.activeStep === "exam" && !state.examSubmitted;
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
        b.onclick = () => { state.csStage = b.getAttribute("data-cs-stage"); renderCheatsheetBody(); };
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
      body.innerHTML = `<div class="empty-state">لا توجد قوانين مطابقة.</div>`;
      return;
    }

    body.innerHTML = entries
      .map(
        (e) => `
      <section class="cs-module ${e.complexityLevel === "rules_heavy" ? "is-advanced" : ""}">
        <div class="cs-mod-head">
          <strong style="font-size:0.96rem">${String(e.moduleId).padStart(2, "0")} · ${TEX.escapeHtml(e.title)}</strong>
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

  function bindGlobalEvents() {
    const brandMark = document.getElementById("brand-mark");
    if (brandMark) brandMark.innerHTML = ROUTE_ICON_SVG;

    document.getElementById("brand-btn")?.addEventListener("click", () => {
      if (state.activeModuleId !== null) closeModule();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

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
      persistAll(); applyThemeAndFont(); renderHeaderState();
    });
    document.getElementById("qm-font-inc")?.addEventListener("click", () => {
      state.fontSize = Math.min(FONT_MAX, state.fontSize + FONT_STEP);
      persistAll(); applyThemeAndFont(); renderHeaderState();
    });
    document.getElementById("qm-theme-btn")?.addEventListener("click", () => {
      state.dark = !state.dark;
      persistAll(); applyThemeAndFont(); renderHeaderState();
    });
    document.getElementById("qm-cheatsheet-btn")?.addEventListener("click", requestOpenCheatsheet);
    document.getElementById("qm-backup-btn")?.addEventListener("click", () => {
      state.menuOpen = false; renderHeaderState();
      PHASE2.openBackupModal({ onToast: showToast, onStateReload: reloadFromStorage });
    });

    document.getElementById("search-input")?.addEventListener("input", (e) => {
      state.searchQuery = e.target.value || "";
      renderModulesGrid();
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
    document.getElementById("cs-print-btn")?.addEventListener("click", () => window.print());

    document.getElementById("confirm-cancel-btn")?.addEventListener("click", () => {
      document.getElementById("confirm-dialog").hidden = true;
    });
    document.getElementById("confirm-open-btn")?.addEventListener("click", () => {
      document.getElementById("confirm-dialog").hidden = true;
      openCheatsheet();
    });

    document.getElementById("dev-inspector-btn")?.addEventListener("click", () => {
      showToast(`DEV: ${MODULES.length} وحدة · ${Object.keys(VISUALS.registry).length} SVG · KaTeX=${!!window.katex}`);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const gm = document.getElementById("generic-modal");
        if (gm && !gm.hidden) PHASE2.closeModal();
        else if (state.csOpen) closeCheatsheet();
        else if (state.menuOpen) { state.menuOpen = false; renderHeaderState(); }
        else if (state.activeModuleId !== null) closeModule();
      }
    });
  }

  function init() {
    applyThemeAndFont();
    bindGlobalEvents();
    renderHeaderState();
    renderProgressStrip();
    renderModulesGrid();

    window.addEventListener("load", () => {
      renderModulesGrid();
      if (state.activeModuleId !== null) renderUnitView();
      if (state.csOpen) renderCheatsheetBody();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
