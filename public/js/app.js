"use strict";

(function () {
  const { STAGES, MODULES, getExamFormulas } = window.MASAR_DATA;
  const TEX = window.MASAR_TEX;
  const EVAL = window.MASAR_EVAL;
  const AUDIO = window.MASAR_AUDIO;
  const VISUALS = window.MASAR_VISUAL_AIDS;
  const SMART = window.MASAR_SMART_INPUT;
  const NOTEBOOK = window.MASAR_NOTEBOOK;
  const HINTS = window.MASAR_HINT_STEPS;
  const SPOT = window.MASAR_SPOT_ERRORS;
  const TERMS = window.MASAR_TERMS;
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
      lastLocation: saved.lastLocation || null, // { moduleId, step, ts }
      reviewMarks: saved.reviewMarks || {}, // { [moduleId]: { step, ts } }
      spotErrorsSolved: new Set(saved.spotErrorsSolved || []),
      showEnTerms: !!saved.showEnTerms,
      devExamUnlock: !!saved.devExamUnlock,

      searchQuery: "",

      // Active unit (strict linear steps)
      activeModuleId: null,
      activeStep: "explain", // explain | pitfalls | train | exam
      examSubmitted: false,
      quizSelected: null,

      // Review later drawer
      reviewOpen: false,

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
  let activeCueMap = {}; // cueId -> { cueId, expr, label, text, audioUrl?, time? }
  let activeRuleCues = {}; // ri -> cues[]
  let activeExStepCues = {}; // "ri:ei:si" -> cues[]
  let toastTimer = null;
  // Feature 5: "تحدي بدون تلميحات" 10s lock state (in-memory per session)
  const unlockedHintKeys = new Set();
  const hintLockRemaining = {}; // key -> seconds left (1..10)
  let hintLockInterval = null;

  function persistAll() {
    STORAGE.saveState({
      dark: state.dark,
      fontSize: state.fontSize,
      completedIds: state.completedIds,
      inProgressIds: state.inProgressIds,
      needsReviewIds: state.needsReviewIds,
      guidedState: state.guidedState,
      examAttempts: state.examAttempts,
      stepProgress: state.stepProgress,
      lastLocation: state.lastLocation,
      reviewMarks: state.reviewMarks,
      spotErrorsSolved: state.spotErrorsSolved,
      showEnTerms: state.showEnTerms,
      devExamUnlock: state.devExamUnlock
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

    // Feature 4: "قوة الفهم" automatic color status indicator
    const examPct = exam && exam.total ? Math.round(((exam.score || 0) / Math.max(1, exam.total)) * 100) : null;
    let strengthKey = "new";
    let strengthLabel = "لم تبدأ بعد";
    let strengthWidth = 0;

    if (state.needsReviewIds.has(modId) || (exam && (!exam.ok || (examPct !== null && examPct < 80)))) {
      strengthKey = "weak";
      strengthLabel = "تحتاج مراجعة";
      strengthWidth = Math.max(24, pct);
    } else if ((exam && exam.ok && examPct !== null && examPct >= 80) || (state.completedIds.has(modId) && !exam)) {
      strengthKey = "mastered";
      strengthLabel = "مُتقنة";
      strengthWidth = 100;
    } else if (pct > 0 || reachedStep >= 1 || exDone > 0 || state.inProgressIds.has(modId)) {
      strengthKey = "learning";
      strengthLabel = "قيد التقدّم";
      strengthWidth = Math.max(22, pct);
    }

    return { pct, levelLabel, statusClass, strengthKey, strengthLabel, strengthWidth };
  }

  const ROUTE_ICON_SVG = `
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M4 20h4v-4h4v-4h4V8h4"/>
      <circle cx="4" cy="20" r="1.4" fill="currentColor"/>
      <circle cx="20" cy="8" r="1.4" fill="currentColor"/>
    </svg>
  `;

  function getValidLastLocation() {
    const loc = state.lastLocation;
    if (!loc || !STEP_ORDER.includes(loc.step)) return null;
    const mod = MODULES.find((m) => m.id === loc.moduleId);
    if (!mod) return null;
    return { mod, step: loc.step, stepTitle: STEP_TITLES[loc.step] };
  }

  function renderHeaderState() {
    const betaEl = document.getElementById("beta-badge");
    if (betaEl) betaEl.hidden = !CONFIG.IS_BETA;

    const resumeInfo = getValidLastLocation();
    const hdrResumeBtn = document.getElementById("hdr-resume-btn");
    if (hdrResumeBtn) {
      hdrResumeBtn.hidden = !resumeInfo;
      if (resumeInfo) {
        hdrResumeBtn.setAttribute(
          "aria-label",
          `استئناف من حيث توقفت: ${resumeInfo.mod.title} — ${resumeInfo.stepTitle}`
        );
        hdrResumeBtn.title = `${resumeInfo.mod.title} · ${resumeInfo.stepTitle}`;
      }
    }

    const revCountEl = document.getElementById("hdr-review-count");
    const revCount = state.needsReviewIds.size;
    if (revCountEl) {
      revCountEl.textContent = String(revCount);
      revCountEl.hidden = revCount === 0;
    }

    const fontEl = document.getElementById("qm-font-val");
    if (fontEl) fontEl.textContent = state.fontSize + "px";

    const themeBtn = document.getElementById("qm-theme-btn");
    if (themeBtn) {
      themeBtn.textContent = state.dark ? "الوضع النهاري (الورق الدافئ)" : "الوضع الليلي (الكحلي العميق)";
    }

    const enBtn = document.getElementById("qm-en-btn");
    if (enBtn) {
      enBtn.textContent = state.showEnTerms ? "المصطلحات الإنجليزية (EN): مفعّلة ✓" : "المصطلحات الإنجليزية (EN): مغلقة";
      enBtn.classList.toggle("is-active", state.showEnTerms);
    }

    const menuBackdrop = document.getElementById("quick-menu-backdrop");
    const menuPanel = document.getElementById("quick-menu");
    if (menuBackdrop && menuPanel) {
      menuBackdrop.hidden = !state.menuOpen;
      menuPanel.hidden = !state.menuOpen;
    }

    const devBtn = document.getElementById("dev-inspector-btn");
    if (devBtn) devBtn.hidden = !(isDevMode || state.devExamUnlock);
  }

  function renderResumeBanner() {
    const banner = document.getElementById("resume-banner");
    if (!banner) return;
    const info = getValidLastLocation();
    if (!info) {
      banner.hidden = true;
      banner.innerHTML = "";
      return;
    }
    banner.hidden = false;
    banner.innerHTML = `
      <button type="button" class="resume-banner-btn" id="resume-banner-btn">
        <span class="resume-banner-icon" aria-hidden="true">↩</span>
        <span class="resume-banner-meta">
          <span class="resume-banner-eyebrow">استئناف من حيث توقفت</span>
          <span class="resume-banner-title">${TEX.escapeHtml(info.mod.title)}</span>
          <span class="resume-banner-sub">${info.stepTitle}</span>
        </span>
        <span class="resume-banner-cta" aria-hidden="true">متابعة ←</span>
      </button>
    `;
    const btn = banner.querySelector("#resume-banner-btn");
    if (btn) btn.onclick = resumeLastLocation;
  }

  function renderProgressStrip() {
    renderResumeBanner();
    const container = document.getElementById("progress-strip");
    if (!container) return;
    const total = MODULES.length;
    const sumPct = MODULES.reduce((acc, m) => acc + computeUnitProgress(m.id).pct, 0);
    const avgPct = Math.round(sumPct / Math.max(1, total));
    const doneCount = MODULES.filter((m) => computeUnitProgress(m.id).pct >= 100).length;
    const revCount = state.needsReviewIds.size;

    container.innerHTML = `
      <div class="home-overview-top">
        <div class="home-overview-head">
          <h1 class="home-overview-title">مسار تعلّم الرياضيات من الصفر</h1>
          <span class="home-overview-badge">${total} وحدة تفاعلية</span>
        </div>
        <p class="home-overview-desc">تعلّم خطوة بخطوة بأسلوب التأسيس، ثم الفخوخ والتنبيهات، فالتدريب، فالامتحان، مع شرح صوتي وتتبع بصري ودفتر حل.</p>
      </div>
      <div class="home-overview-stats" aria-label="ملخص الإحصائيات السريعة">
        <span class="home-stat-chip">
          <span class="stat-dot is-total" aria-hidden="true"></span>
          <span>الوحدات الكلية:</span>
          <strong class="home-stat-val">${total} وحدة</strong>
        </span>
        <span class="home-stat-chip">
          <span class="stat-dot is-done" aria-hidden="true"></span>
          <span>المُنجَزة:</span>
          <strong class="home-stat-val">${doneCount} من ${total}</strong>
        </span>
        ${
          revCount > 0
            ? `<span class="home-stat-chip is-rev">
                <span class="stat-dot is-rev" aria-hidden="true"></span>
                <span>للمراجعة:</span>
                <strong class="home-stat-val">${revCount}</strong>
              </span>`
            : ""
        }
      </div>
      <div class="home-overview-bar-row">
        <div class="progress-bar-wrap" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${avgPct}" aria-label="نسبة الإنجاز الإجمالية ${avgPct}%">
          <div class="progress-bar-fill" style="width:${avgPct}%"></div>
        </div>
        <span class="home-overview-pct">${avgPct}%</span>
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
            <div class="unit-strength-row is-${prog.strengthKey}" aria-label="قوة الفهم: ${prog.strengthLabel}">
              <span class="unit-strength-dot" aria-hidden="true"></span>
              <span class="unit-strength-label">${prog.strengthLabel}</span>
              <span class="unit-strength-mini-track" aria-hidden="true">
                <span class="unit-strength-mini-fill" style="width:${prog.strengthWidth}%"></span>
              </span>
            </div>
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

  function stopAudioNow() {
    if (AUDIO && typeof AUDIO.stopAll === "function") AUDIO.stopAll();
  }

  function stopHintLockTimer() {
    if (hintLockInterval) {
      clearInterval(hintLockInterval);
      hintLockInterval = null;
    }
  }

  function destroyActiveMedia() {
    stopAudioNow();
    stopHintLockTimer();
    if (activeScratchpad && typeof activeScratchpad.destroy === "function") activeScratchpad.destroy();
    activeScratchpad = null;
    activeKeypad = null;
  }

  function recordLastLocation(modId, stepName) {
    if (!STEP_ORDER.includes(stepName)) return;
    state.lastLocation = { moduleId: modId, step: stepName, ts: Date.now() };
  }

  function markStepReached(modId, stepName) {
    const idx = STEP_ORDER.indexOf(stepName) + 1; // 1..4
    const cur = Number(state.stepProgress[modId] || 0);
    if (idx > cur) {
      state.stepProgress[modId] = idx;
    }
    state.inProgressIds.add(modId);
    recordLastLocation(modId, stepName);
    persistAll();
  }

  function getExamLockStatus(mod) {
    const totalEx = mod && Array.isArray(mod.guidedExercises) ? mod.guidedExercises.length : 5;
    let exDone = 0;
    for (let i = 0; i < totalEx; i++) {
      if (Number(state.guidedState[`${mod.id}:${i}`] || 0) >= 4) exDone++;
    }
    const reachedStep = Number(state.stepProgress[mod.id] || 0);
    const foundationDone = reachedStep >= 1;
    const pitfallsDone = reachedStep >= 2;
    const trainDone = reachedStep >= 3 && exDone >= totalEx;
    const alreadyAttempted = state.completedIds.has(mod.id) || !!state.examAttempts[mod.id];
    const naturalUnlocked = (foundationDone && pitfallsDone && trainDone) || alreadyAttempted;
    const unlocked = naturalUnlocked || !!state.devExamUnlock;
    const unlockedByDev = !naturalUnlocked && !!state.devExamUnlock;

    return {
      unlocked,
      naturalUnlocked,
      unlockedByDev,
      foundationDone,
      pitfallsDone,
      trainDone,
      exDone,
      totalEx
    };
  }

  function openModule(id, targetStep) {
    const mod = MODULES.find((m) => m.id === id);
    if (!mod) return;
    destroyActiveMedia();
    closeReviewDrawer();

    const safeStep = targetStep && STEP_ORDER.includes(targetStep) ? targetStep : "explain";
    state.activeModuleId = id;
    state.activeStep = safeStep;
    state.examSubmitted = false;
    state.quizSelected = null;

    // Only advance stepProgress monotonically if not jumping from review directly ahead to exam
    if (safeStep === "exam" && !getExamLockStatus(mod).unlocked) {
      state.inProgressIds.add(id);
      recordLastLocation(id, safeStep);
      persistAll();
    } else {
      markStepReached(id, safeStep);
    }

    const overlay = document.getElementById("lesson-overlay");
    if (overlay) {
      overlay.hidden = false;
      overlay.scrollTop = 0;
    }
    document.body.style.overflow = "hidden";
    renderHeaderState();
    renderUnitView();
    renderProgressStrip();
    renderModulesGrid();
  }

  function resumeLastLocation() {
    const info = getValidLastLocation();
    if (!info) {
      showToast("ابدأ أي وحدة لتفعيل الاستئناف السريع");
      return;
    }
    openModule(info.mod.id, info.step);
  }

  function closeModule() {
    destroyActiveMedia();
    closeUnitFormulaSheet();
    state.activeModuleId = null;
    const overlay = document.getElementById("lesson-overlay");
    if (overlay) overlay.hidden = true;
    document.body.style.overflow = "";
    renderHeaderState();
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
      // Preserve soft exam lock: don't bump stepProgress to 4 until exam is actually unlocked/completed
      if (nextStep === "exam" && !getExamLockStatus(mod).unlocked) {
        recordLastLocation(mod.id, nextStep);
        persistAll();
      } else {
        markStepReached(mod.id, nextStep);
      }
      const overlay = document.getElementById("lesson-overlay");
      if (overlay) overlay.scrollTop = 0;
      renderHeaderState();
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
    const prevStep = STEP_ORDER[curIdx - 1];
    state.activeStep = prevStep;
    state.examSubmitted = false;
    if (state.activeModuleId != null) {
      recordLastLocation(state.activeModuleId, prevStep);
      persistAll();
    }
    const overlay = document.getElementById("lesson-overlay");
    if (overlay) overlay.scrollTop = 0;
    renderHeaderState();
    renderUnitView();
  }

  function toggleReviewCurrentUnit() {
    stopAudioNow();
    const modId = state.activeModuleId;
    if (modId == null) return;
    if (state.needsReviewIds.has(modId)) {
      state.needsReviewIds.delete(modId);
      delete state.reviewMarks[modId];
      showToast("أُزيلت الوحدة من قائمة للمراجعة لاحقاً");
    } else {
      state.needsReviewIds.add(modId);
      state.reviewMarks[modId] = { step: state.activeStep, ts: Date.now() };
      state.completedIds.delete(modId);
      showToast(`حُفظت في «للمراجعة لاحقاً» · ${STEP_TITLES[state.activeStep]}`);
    }
    persistAll();
    renderHeaderState();
    renderUnitView();
    renderProgressStrip();
    renderModulesGrid();
    if (state.reviewOpen) renderReviewDrawer();
  }

  function removeReviewItem(modId) {
    state.needsReviewIds.delete(modId);
    delete state.reviewMarks[modId];
    persistAll();
    renderHeaderState();
    renderProgressStrip();
    renderModulesGrid();
    renderReviewDrawer();
    if (state.activeModuleId === modId) renderUnitView();
    showToast("أُزيل العنصر من قائمة المراجعة");
  }

  function openReviewDrawer() {
    stopAudioNow();
    state.menuOpen = false;
    state.reviewOpen = true;
    renderHeaderState();
    const drawer = document.getElementById("review-drawer");
    if (drawer) drawer.hidden = false;
    renderReviewDrawer();
  }

  function closeReviewDrawer() {
    stopAudioNow();
    state.reviewOpen = false;
    const drawer = document.getElementById("review-drawer");
    if (drawer) drawer.hidden = true;
  }

  function renderReviewDrawer() {
    const body = document.getElementById("rv-body");
    if (!body) return;

    const ids = Array.from(state.needsReviewIds).sort((a, b) => {
      const ta = Number((state.reviewMarks[a] && state.reviewMarks[a].ts) || 0);
      const tb = Number((state.reviewMarks[b] && state.reviewMarks[b].ts) || 0);
      return tb - ta || a - b;
    });

    if (!ids.length) {
      body.innerHTML = `
        <div class="empty-state">
          لا توجد وحدات أو محطات معلّمة للمراجعة حالياً.<br/>
          <span style="font-size:0.84rem;color:var(--text-muted)">اضغط زر «إعادة المراجعة» أسفل أي محطة لإضافتها هنا.</span>
        </div>`;
      return;
    }

    body.innerHTML = `<div class="review-list">
      ${ids
        .map((id) => {
          const mod = MODULES.find((m) => m.id === id);
          if (!mod) return "";
          const mark = state.reviewMarks[id];
          const reachedIdx = Math.max(0, Math.min(3, Number(state.stepProgress[id] || 1) - 1));
          const stepKey = mark && STEP_ORDER.includes(mark.step) ? mark.step : STEP_ORDER[reachedIdx];
          const prog = computeUnitProgress(id);
          return `
            <article class="review-item-card">
              <div class="review-item-meta">
                <strong class="review-item-title">${TEX.escapeHtml(mod.title)}</strong>
                <span class="review-item-sub">${STEP_TITLES[stepKey]} · التقدّم ${prog.pct}%</span>
              </div>
              <div class="review-item-actions">
                <button type="button" class="btn btn-primary" data-rv-open="${id}" data-rv-step="${stepKey}">فتح المحطة</button>
                <button type="button" class="btn btn-outline" data-rv-remove="${id}">إزالة</button>
              </div>
            </article>`;
        })
        .join("")}
    </div>`;

    body.querySelectorAll("[data-rv-open]").forEach((btn) => {
      btn.onclick = () => {
        const modId = Number(btn.getAttribute("data-rv-open"));
        const stepKey = btn.getAttribute("data-rv-step") || "explain";
        openModule(modId, stepKey);
      };
    });
    body.querySelectorAll("[data-rv-remove]").forEach((btn) => {
      btn.onclick = () => removeReviewItem(Number(btn.getAttribute("data-rv-remove")));
    });
  }

  function openQuickInspect() {
    stopAudioNow();
    state.menuOpen = false;
    renderHeaderState();
    PHASE2.openQuickInspectModal(
      {
        modules: MODULES,
        devExamUnlock: state.devExamUnlock,
        reviewCount: state.needsReviewIds.size,
        katexLoaded: !!window.katex,
        speechSupported: typeof window !== "undefined" && "speechSynthesis" in window
      },
      {
        onToggleExamUnlock: (next) => {
          state.devExamUnlock = !!next;
          persistAll();
          renderHeaderState();
          if (state.activeModuleId !== null) renderUnitView();
          showToast(next ? "تم تفعيل فتح الامتحان يدوياً للمراجعة" : "تمت العودة للقفل التدريجي الطبيعي للامتحان");
        },
        onOpenUnitExam: (modId) => {
          openModule(modId, "exam");
        }
      }
    );
  }

  function getRuleExamples(modId, ruleIdx) {
    const reg = window.MASAR_RULE_EXAMPLES || {};
    const list = reg[`${modId}:${ruleIdx}`];
    return Array.isArray(list) ? list : [];
  }

  // STEP 1 — أولاً: التأسيس (Rules + Cue-Tokenized Formulas + 2 Worked Examples + Solution Notebook!)
  function renderFoundationStep(mod) {
    activeCueMap = {};
    activeRuleCues = {};
    activeExStepCues = {};
    const registerCues = (cues, audioUrl) => {
      const list = cues || [];
      list.forEach((c, idx) => {
        const next = list[idx + 1];
        const endTime = c.endTime != null
          ? Number(c.endTime)
          : (next && next.time != null && Number.isFinite(Number(next.time)) ? Number(next.time) : null);
        activeCueMap[c.cueId] = { ...c, audioUrl: audioUrl || "", endTime };
      });
    };

    const prereq = mod.prerequisiteId ? MODULES.find((m) => m.id === mod.prerequisiteId) : null;
    const rulesHtml = (mod.rules || [])
      .map((r, ri) => {
        const ruleStepId = `m${mod.id}-r${ri}-rule`;
        const examples = getRuleExamples(mod.id, ri);
        const ruleRendered = TEX.renderBlock(r.formula, { cuePrefix: `m${mod.id}-r${ri}`, returnCues: true });
        const ruleFormulaHtml = typeof ruleRendered === "object" ? ruleRendered.html : ruleRendered;
        const ruleCues = Array.isArray(r.cues) && r.cues.length
          ? r.cues
          : (typeof ruleRendered === "object" ? ruleRendered.cues : []);
        activeRuleCues[ri] = ruleCues;
        registerCues(ruleCues, r.audioUrl || "");

        const examplesHtml = examples
          .map((ex, ei) => {
            const exStepsHtml = (ex.steps || [])
              .map((stp, si) => {
                const stpId = `m${mod.id}-r${ri}-ex${ei}-s${si}`;
                const prevFormula = si > 0 && ex.steps[si - 1] ? ex.steps[si - 1].formula || "" : "";
                let stpFormulaHtml = "";
                if (stp.formula) {
                  const stpRendered = TEX.renderBlock(stp.formula, { cuePrefix: stpId, returnCues: true });
                  stpFormulaHtml = typeof stpRendered === "object" ? stpRendered.html : stpRendered;
                  const sCues = typeof stpRendered === "object" ? stpRendered.cues : [];
                  activeExStepCues[`${ri}:${ei}:${si}`] = sCues;
                  registerCues(sCues, ex.audioUrl || "");
                }
                const diffHtml = si > 0 && HINTS && typeof HINTS.renderTransformDiffHtml === "function"
                  ? HINTS.renderTransformDiffHtml(prevFormula, stp.formula || "", `${stp.title || ""} ${stp.text || ""}`)
                  : "";
                const whyHtml = (HINTS && typeof HINTS.renderWhyToggleHtml === "function")
                  ? HINTS.renderWhyToggleHtml(
                      stp.reason || (HINTS.getStepReason ? HINTS.getStepReason(`${stp.title || ""} ${stp.text || ""} ${stp.formula || ""}`) : ""),
                      `why-ex-${stpId}`
                    )
                  : "";
                return `
                  <div class="rule-ex-step" data-step-id="${stpId}">
                    <span class="step-num" aria-hidden="true">${si + 1}</span>
                    <div class="step-body">
                      ${diffHtml}
                      <div class="step-head-why">
                        <strong>${TEX.escapeHtml(stp.title)}</strong>
                        ${whyHtml ? `<button type="button" class="why-step-btn" data-why-toggle="why-ex-${stpId}" aria-expanded="false" aria-controls="why-ex-${stpId}" title="ليش عملنا هيك؟" aria-label="ليش عملنا هيك؟">(؟)</button>` : ""}
                      </div>
                      ${whyHtml ? `<div class="why-step-note" id="why-ex-${stpId}" hidden><strong class="why-step-label">ليش عملنا هيك؟</strong><span>${TEX.renderInlineText(stp.reason || HINTS.getStepReason(`${stp.title || ""} ${stp.text || ""} ${stp.formula || ""}`))}</span></div>` : ""}
                      <p class="rule-note">${TEX.renderInlineText(stp.text)}</p>
                      ${stpFormulaHtml}
                    </div>
                  </div>`;
              })
              .join("");

            const exHintSteps = (HINTS && typeof HINTS.generateHintSteps === "function")
              ? (ex.hintSteps || HINTS.generateHintSteps(ex, { kind: "example", key: `ex:${mod.id}:${ri}:${ei}`, formula: "", prompt: ex.prompt || "" }))
              : [];
            const exHintHtml = (HINTS && typeof HINTS.renderHintCardHtml === "function" && exHintSteps.length)
              ? `<details class="hint-disclosure">
                  <summary>💡 تلميح: كيف ننفّذها خطوة بخطوة؟</summary>
                  ${HINTS.renderHintCardHtml(ex.hint || "ابدأ بكتابة العبارة الأصلية ثم طبّق القاعدة خطوة تلو الأخرى.", exHintSteps, { label: "تلميح تنفيذي", className: "is-inside-details" })}
                </details>`
              : "";

            return `
              <details class="rule-example-card ex-digest-card" ${ei === 0 ? "open" : ""}>
                <summary class="ex-digest-summary">
                  <span class="ex-digest-title">${TEX.escapeHtml(ex.title)}</span>
                  <span class="ex-digest-badge">${ei === 0 ? "مثال موجّه" : "مثال إضافي"}</span>
                </summary>
                <div class="ex-digest-inner">
                  <div class="rule-ex-head">
                    <p class="rule-ex-prompt">${TEX.renderInlineText(ex.prompt)}</p>
                    ${exHintHtml}
                  </div>
                  <div class="rule-ex-steps">${exStepsHtml}</div>
                  <div class="audio-mount rule-ex-audio" data-audio-ex="${ri}:${ei}"></div>
                  <div class="snb-mount" data-snb-ex="${ri}:${ei}"></div>
                </div>
              </details>`;
          })
          .join("");

        const checkKey = `${mod.id}:${ri}`;
        const hasCheck = !!(window.MASAR_RULE_CHECKS && window.MASAR_RULE_CHECKS[checkKey]);
        const isCheckPassed = !!(state.ruleChecksPassed && state.ruleChecksPassed.has(checkKey));
        const quickCheckHtml = hasCheck
          ? `<div class="rule-quick-check-bar">
              <button type="button" class="btn-rule-check${isCheckPassed ? " is-passed" : ""}" data-rule-check="${checkKey}">
                <span aria-hidden="true">${isCheckPassed ? "✓" : "🎯"}</span>
                <span>${isCheckPassed ? "اختبرت نفسك — أعد المحاولة" : "اختبر نفسك بهذه القاعدة"}</span>
              </button>
            </div>`
          : "";

        return `
      <section class="rule-block-group">
        <div class="rule-row" data-step-id="${ruleStepId}">
          <div class="rule-head-row">
            <span class="rule-step-dot" aria-hidden="true">${ri + 1}</span>
            <div class="rule-label">${TEX.escapeHtml(r.label)}</div>
          </div>
          ${ruleFormulaHtml}
          ${r.note ? `<p class="rule-note">${TEX.renderInlineText(r.note)}</p>` : ""}
          <div class="audio-mount" data-audio-rule-idx="${ri}"></div>
          ${examples.length ? `<div class="audio-mount full-seq-mount" data-audio-full-idx="${ri}"></div>` : ""}
        </div>
        ${examples.length ? `<div class="rule-examples-wrap">${examplesHtml}</div>` : ""}
        ${quickCheckHtml}
      </section>`;
      })
      .join("");

    const stepsHtml = (mod.exampleSteps || [])
      .map((st, idx) => {
        const wId = `why-main-${mod.id}-${idx}`;
        const wReason = HINTS && typeof HINTS.getStepReason === "function"
          ? HINTS.getStepReason(`${st.title || ""} ${st.explanation || ""} ${st.formula || ""}`, st.reason)
          : "";
        return `
      <div class="step-item">
        <span class="step-num">${idx + 1}</span>
        <div class="step-body">
          <div class="step-head-why">
            <strong>${TEX.escapeHtml(st.title)}</strong>
            ${wReason ? `<button type="button" class="why-step-btn" data-why-toggle="${wId}" aria-expanded="false" aria-controls="${wId}" title="ليش عملنا هيك؟" aria-label="ليش عملنا هيك؟">(؟)</button>` : ""}
          </div>
          ${wReason ? `<div class="why-step-note" id="${wId}" hidden><strong class="why-step-label">ليش عملنا هيك؟</strong><span>${TEX.renderInlineText(wReason)}</span></div>` : ""}
          <p class="rule-note">${TEX.renderInlineText(st.explanation)}</p>
          ${st.formula ? TEX.renderBlock(st.formula) : ""}
        </div>
      </div>`;
      })
      .join("");

    // Phase 12 (Brilliant-inspired): Attach hands-on visual intuition labs across geometry/algebra/calculus units
    const extraVisualsMap = {
      3: ["right-triangle-explorer"],
      7: ["area-identity-explorer"],
      12: ["sequence-bars-explorer"],
      13: ["matrix-area-explorer"],
      14: ["matrix-area-explorer"]
    };
    const mergedVisualIds = Array.from(new Set([...(Array.isArray(mod.visualAidIds) ? mod.visualAidIds : []), ...(extraVisualsMap[mod.id] || [])]));
    const visualsHtml = mergedVisualIds.length
      ? `<section class="section-block">
          <h3 class="section-title">الحدس البصري والرسوم التفاعلية</h3>
          ${mergedVisualIds.map((vid) => `<div class="va-mount" data-va-mount="${vid}"></div>`).join("")}
        </section>`
      : "";

    return `
      <div class="tab-panel" data-panel="explain">
        <section class="section-block intuition-lead-section">
          <div class="intuition-lead-card">
            <div class="intuition-lead-head">
              <span class="callout-label">الفكرة البصرية أولاً</span>
              <span class="intuition-pace-pill">${(mod.rules || []).length} قواعد متدرّجة</span>
            </div>
            <p class="intuition-core">${TEX.renderInlineText(mod.coreIdea)}</p>
            ${
              mod.analogy
                ? `<div class="intuition-analogy">
                    <span class="intuition-analogy-tag">تشبيه سريع</span>
                    <p>${TEX.renderInlineText(mod.analogy)}</p>
                  </div>`
                : ""
            }
          </div>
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
          <p class="audio-quiet-footer">عند غياب ملف صوتي مسجّل، تعمل القراءة الآلية العربية كبديل تلقائي مع تمييز الخطوة النشطة.</p>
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
      .map((ex, i) => {
        const trapSteps = (HINTS && typeof HINTS.generateHintSteps === "function")
          ? (ex.hintSteps || HINTS.generateHintSteps(ex, { kind: "trap", key: `t:${mod.id}:${i}`, formula: ex.answer || "", prompt: ex.statement || "" }))
          : [];
        const trapHintHtml = (HINTS && typeof HINTS.renderHintCardHtml === "function" && trapSteps.length)
          ? `<details class="hint-disclosure">
              <summary>💡 تلميح لتجنّب الفخ قبل الحل</summary>
              ${HINTS.renderHintCardHtml(ex.hint || "توقّف قبل الحساب السريع وافحص الشرط الذي يسبّب هذا الخطأ الشائع.", trapSteps, { label: "تلميح تنفيذي", className: "is-inside-details" })}
            </details>`
          : "";
        return `
      <article class="trap-example-card">
        <h4 class="trap-ex-title">${TEX.escapeHtml(ex.title || `مثال ${i + 1}`)}</h4>
        <p>${TEX.renderInlineText(ex.statement)}</p>
        ${trapHintHtml}
        <div class="callout is-error">
          <span class="callout-label">✗ أين يقع الخطأ؟</span>
          <p>${TEX.renderInlineText(ex.wrongWork)}</p>
        </div>
        <div class="callout is-success">
          <span class="callout-label">✓ الحل الصحيح</span>
          <p>${TEX.renderInlineText(ex.solutionSteps)}</p>
          ${ex.answer ? TEX.renderBlock(ex.answer) : ""}
        </div>
      </article>`;
      })
      .join("");

    // Feature 2: "اكتشف الخطأ في الحل" right after the two worked trap examples
    const spotList = SPOT && typeof SPOT.getForModule === "function" ? SPOT.getForModule(mod.id) : [];
    const spotHtml = spotList.length
      ? `<section class="section-block spot-errors-section">
          <h3 class="section-title is-error">🔍 اكتشف الخطأ في الحل (${spotList.length})</h3>
          <p class="spot-intro">اضغط على السطر الذي يحتوي على الخطأ المتعمّد في كل حل قصير:</p>
          <div class="spot-errors-stack">
            ${spotList
              .map((sp, si) => {
                const spKey = `${mod.id}:${si}`;
                const solved = state.spotErrorsSolved && state.spotErrorsSolved.has(spKey);
                const linesHtml = (sp.lines || [])
                  .map((ln, li) => `
                    <button type="button" class="spot-line-btn${solved && li === sp.wrongIndex ? " is-found" : ""}" data-spot-key="${spKey}" data-spot-mod="${mod.id}" data-spot-idx="${si}" data-spot-line="${li}">
                      <span class="spot-line-num" aria-hidden="true">${li + 1}</span>
                      <span class="spot-line-text">${TEX.renderInlineText(ln.text)}</span>
                    </button>`)
                  .join("");
                return `
                  <article class="spot-card${solved ? " is-solved" : ""}" data-spot-card="${spKey}">
                    <div class="spot-card-head">
                      <h4 class="spot-card-title">${TEX.escapeHtml(sp.title)}</h4>
                      ${solved ? `<span class="pill is-success">تم الحل ✓</span>` : `<span class="pill is-amber">خطأ واحد</span>`}
                    </div>
                    <p class="spot-prompt">${TEX.renderInlineText(sp.prompt)}</p>
                    <div class="spot-lines" role="group" aria-label="${TEX.escapeHtml(sp.title)}">${linesHtml}</div>
                    <div class="spot-feedback" data-spot-fb="${spKey}" ${solved ? "" : "hidden"}>
                      ${
                        solved
                          ? `<div class="callout is-success">
                              <span class="callout-label">✓ أحسنت — اكتشفت الخطأ في السطر ${sp.wrongIndex + 1}</span>
                              <p>${TEX.renderInlineText(sp.explanation)}</p>
                              <p class="spot-correction"><strong>التصحيح:</strong> ${TEX.renderInlineText(sp.correction)}</p>
                            </div>`
                          : ""
                      }
                    </div>
                  </article>`;
              })
              .join("")}
          </div>
        </section>`
      : "";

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

        ${spotHtml}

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
        // Feature 5: "تحدي بدون تلميحات" on the last 2 training exercises (4 & 5)
        const isChallengeEx = exercises.length >= 4 && idx >= exercises.length - 2;
        let lockSec = 0;
        if (isChallengeEx && stage === 0 && !unlockedHintKeys.has(key)) {
          if (typeof hintLockRemaining[key] !== "number") {
            hintLockRemaining[key] = 10;
          }
          lockSec = hintLockRemaining[key];
          if (lockSec <= 0) unlockedHintKeys.add(key);
        }
        const isHintLocked = isChallengeEx && stage === 0 && lockSec > 0 && !unlockedHintKeys.has(key);

        const r1 = ex.step1 && HINTS && HINTS.getStepReason ? HINTS.getStepReason(`${ex.step1.title || ""} ${ex.step1.explanation || ""} ${ex.step1.formula || ""}`, ex.step1.reason) : "";
        const r2 = ex.step2 && HINTS && HINTS.getStepReason ? HINTS.getStepReason(`${ex.step2.title || ""} ${ex.step2.explanation || ""} ${ex.step2.formula || ""}`, ex.step2.reason) : "";
        const rF = ex.finalAnswer && HINTS && HINTS.getStepReason ? HINTS.getStepReason(`${ex.finalAnswer.title || ""} ${ex.finalAnswer.explanation || ""} ${ex.finalAnswer.formula || ""}`, ex.finalAnswer.reason) : "";
        const w1Id = `why-tr-${mod.id}-${idx}-1`;
        const w2Id = `why-tr-${mod.id}-${idx}-2`;
        const wFId = `why-tr-${mod.id}-${idx}-f`;

        return `
          <article class="exercise-item${isChallengeEx ? " is-challenge-ex" : ""}" data-ex-idx="${idx}">
            <div class="ex-head">
              <span class="ex-title">تمرين ${idx + 1}: ${TEX.escapeHtml(ex.title)}</span>
              <div class="ex-badges">
                ${isChallengeEx ? `<span class="pill is-info-soft">تحدّي</span>` : ""}
                <span class="pill ${dm.cls}">${dm.label}</span>
              </div>
            </div>
            <p>${TEX.renderInlineText(ex.prompt)}</p>
            ${ex.formula ? TEX.renderBlock(ex.formula) : ""}

            ${
              stage >= 1
                ? (HINTS && typeof HINTS.renderHintCardHtml === "function"
                    ? HINTS.renderHintCardHtml(
                        ex.hint,
                        ex.hintSteps || HINTS.generateHintSteps(ex, { kind: "guided", key: `g:${mod.id}:${idx}`, formula: ex.formula, prompt: ex.prompt })
                      )
                    : `<div class="callout is-amber"><span class="callout-label">💡 تلميح</span><p>${TEX.renderInlineText(ex.hint)}</p></div>`)
                : ""
            }
            ${
              stage >= 2 && ex.step1
                ? `<div class="revealed-step">
                    ${HINTS && typeof HINTS.renderTransformDiffHtml === "function" ? HINTS.renderTransformDiffHtml(ex.formula || "", ex.step1.formula || "", `${ex.step1.title || ""} ${ex.step1.explanation || ""}`) : ""}
                    <div class="step-head-why">
                      <strong>الخطوة 1: ${TEX.escapeHtml(ex.step1.title)}</strong>
                      ${r1 ? `<button type="button" class="why-step-btn" data-why-toggle="${w1Id}" aria-expanded="false" aria-controls="${w1Id}" title="ليش عملنا هيك؟" aria-label="ليش عملنا هيك؟">(؟)</button>` : ""}
                    </div>
                    ${r1 ? `<div class="why-step-note" id="${w1Id}" hidden><strong class="why-step-label">ليش عملنا هيك؟</strong><span>${TEX.renderInlineText(r1)}</span></div>` : ""}
                    <p class="rule-note">${TEX.renderInlineText(ex.step1.explanation)}</p>
                    ${ex.step1.formula ? TEX.renderBlock(ex.step1.formula) : ""}
                    ${ex.step1.pitfall ? `<div class="pitfall-callout"><strong>وين ممكن تغلط؟</strong>${TEX.renderInlineText(ex.step1.pitfall)}</div>` : ""}
                  </div>`
                : ""
            }
            ${
              stage >= 3 && ex.step2
                ? `<div class="revealed-step">
                    ${HINTS && typeof HINTS.renderTransformDiffHtml === "function" ? HINTS.renderTransformDiffHtml((ex.step1 && ex.step1.formula) || ex.formula || "", ex.step2.formula || "", `${ex.step2.title || ""} ${ex.step2.explanation || ""}`) : ""}
                    <div class="step-head-why">
                      <strong>الخطوة 2: ${TEX.escapeHtml(ex.step2.title)}</strong>
                      ${r2 ? `<button type="button" class="why-step-btn" data-why-toggle="${w2Id}" aria-expanded="false" aria-controls="${w2Id}" title="ليش عملنا هيك؟" aria-label="ليش عملنا هيك؟">(؟)</button>` : ""}
                    </div>
                    ${r2 ? `<div class="why-step-note" id="${w2Id}" hidden><strong class="why-step-label">ليش عملنا هيك؟</strong><span>${TEX.renderInlineText(r2)}</span></div>` : ""}
                    <p class="rule-note">${TEX.renderInlineText(ex.step2.explanation)}</p>
                    ${ex.step2.formula ? TEX.renderBlock(ex.step2.formula) : ""}
                    ${ex.step2.pitfall ? `<div class="pitfall-callout"><strong>وين ممكن تغلط؟</strong>${TEX.renderInlineText(ex.step2.pitfall)}</div>` : ""}
                  </div>`
                : ""
            }
            ${
              stage >= 4 && ex.finalAnswer
                ? `<div class="revealed-step is-final">
                    ${HINTS && typeof HINTS.renderTransformDiffHtml === "function" ? HINTS.renderTransformDiffHtml((ex.step2 && ex.step2.formula) || "", ex.finalAnswer.formula || "", `${ex.finalAnswer.title || ""} ${ex.finalAnswer.explanation || ""}`) : ""}
                    <div class="step-head-why">
                      <strong>✓ ${TEX.escapeHtml(ex.finalAnswer.title)}</strong>
                      ${rF ? `<button type="button" class="why-step-btn" data-why-toggle="${wFId}" aria-expanded="false" aria-controls="${wFId}" title="ليش عملنا هيك؟" aria-label="ليش عملنا هيك؟">(؟)</button>` : ""}
                    </div>
                    ${rF ? `<div class="why-step-note" id="${wFId}" hidden><strong class="why-step-label">ليش عملنا هيك؟</strong><span>${TEX.renderInlineText(rF)}</span></div>` : ""}
                    <p class="rule-note">${TEX.renderInlineText(ex.finalAnswer.explanation)}</p>
                    ${ex.finalAnswer.formula ? TEX.renderBlock(ex.finalAnswer.formula) : ""}
                  </div>`
                : ""
            }

            ${
              isHintLocked
                ? `<div class="hint-lock-banner" data-hint-lock-box="${key}">
                    <span class="hint-lock-icon" aria-hidden="true">⏳</span>
                    <span class="hint-lock-msg">تحدّي بدون تلميحات: جرّب كتابة الخطوة الأولى في دفترك قبل كشف التلميح (<strong data-hint-lock-sec="${key}">${lockSec}</strong> ث).</span>
                  </div>`
                : ""
            }

            <div class="reveal-controls">
              ${
                stage < 4
                  ? (isHintLocked
                      ? `<button type="button" class="btn btn-primary is-hint-locked" data-reveal-next="${key}" data-hint-lock-btn="${key}" disabled>
                          اكشف التلميح (${lockSec}ث)
                        </button>
                        <button type="button" class="btn btn-amber" data-unlock-hint-now="${key}">
                          أحتاج التلميح الآن
                        </button>`
                      : `<button type="button" class="btn btn-primary" data-reveal-next="${key}">
                          ${stage === 0 ? "اكشف التلميح" : stage === 1 ? "اكشف الخطوة 1" : stage === 2 ? "اكشف الخطوة 2" : "اكشف الناتج النهائي"}
                        </button>`)
                  : `<span class="pill is-success" style="align-self:center">أُنجز التمرين ✓</span>`
              }
              ${stage > 0 ? `<button type="button" class="btn btn-outline" data-reveal-reset="${key}">إعادة التمرين</button>` : ""}
            </div>
            <div class="snb-mount" data-snb-tr="${idx}"></div>
          </article>
        `;
      })
      .join("");

    return `
      <div class="tab-panel" data-panel="train">
        <div class="callout">
          <span class="callout-label">تدريب متدرّج (${exercises.length} تمارين)</span>
          <p>تتدرّج التمارين من السهل إلى المتوسط ثم الصعب بنمط حل تدريجي: تلميح ← الخطوة 1 ← الخطوة 2 ← الناتج النهائي. آخر تمرينين يبدآن بتحدٍّ لمدة 10 ثوانٍ لتجرّب حلك أولاً.</p>
        </div>
        ${html}
      </div>
    `;
  }

  // STEP 4 — رابعاً: الامتحان (Soft Progressive Lock + Quick Inspect Manual Unlock!)
  function renderExamStep(mod) {
    const lock = getExamLockStatus(mod);
    if (!lock.unlocked) {
      return `
        <div class="tab-panel" data-panel="exam">
          <div class="exam-lock-card">
            <div class="exam-lock-icon" aria-hidden="true">🔒</div>
            <h3 class="exam-lock-title">الامتحان جاهز بعد إتمام المحطات السابقة</h3>
            <p class="exam-lock-desc">
              لضمان أفضل نتيجة، يُفعَّل الامتحان الختامي تلقائياً بعد المرور بالتأسيس والفخوخ والتنبيهات وإتمام تمارين التدريب (${lock.exDone}/${lock.totalEx}).
            </p>
            <div class="exam-lock-list">
              <div class="exam-lock-row ${lock.foundationDone ? "is-done" : "is-pending"}">
                <span>${lock.foundationDone ? "✓" : "○"}</span>
                <span>أولاً — التأسيس</span>
              </div>
              <div class="exam-lock-row ${lock.pitfallsDone ? "is-done" : "is-pending"}">
                <span>${lock.pitfallsDone ? "✓" : "○"}</span>
                <span>ثانياً — الفخوخ والتنبيهات</span>
              </div>
              <div class="exam-lock-row ${lock.trainDone ? "is-done" : "is-pending"}">
                <span>${lock.trainDone ? "✓" : "○"}</span>
                <span>ثالثاً — التدريب (${lock.exDone} / ${lock.totalEx} تمارين منجزة)</span>
              </div>
            </div>
            <div class="exam-lock-actions">
              <button type="button" class="btn btn-primary" id="exam-goto-train-btn">العودة لإكمال التدريب</button>
              <button type="button" class="btn btn-outline" id="exam-open-qi-btn">🛠 فتح وضع الفحص السريع</button>
            </div>
          </div>
        </div>
      `;
    }

    const ch = mod.examChallenge;
    const prevAttempt = state.examAttempts[mod.id] || null;
    const isLocked = !state.examSubmitted;
    const unitBadge = ch && ch.unitLabel
      ? `<span class="unit-pill">وحدة الزاوية: ${TEX.escapeHtml(ch.unitLabel)}</span>`
      : `<span class="unit-pill">الوضع القياسي: ${ch && ch.angleMode === "RAD" ? "RAD" : "DEG °"}</span>`;

    return `
      <div class="tab-panel" data-panel="exam">
        ${
          lock.unlockedByDev
            ? `<div class="callout is-amber">
                <span class="callout-label">وضع الفحص السريع مفعّل</span>
                <p>تم فتح هذا الامتحان يدوياً للمراجعة والاختبار قبل إنهاء جميع التمارين (${lock.exDone}/${lock.totalEx}).</p>
              </div>`
            : ""
        }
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
                ${
                  HINTS && typeof HINTS.renderHintCardHtml === "function"
                    ? `<details class="hint-disclosure">
                        <summary>💡 تلميح خطوة بخطوة (دون كشف الناتج النهائي)</summary>
                        ${HINTS.renderHintCardHtml(
                          ch.hint || "رتّب المعطيات وحدّد القاعدة الأساسية للوحدة قبل التعويض العددي.",
                          ch.hintSteps || HINTS.generateHintSteps(ch, { kind: "exam", key: `exam:${mod.id}`, formula: ch.formula, prompt: ch.prompt }),
                          { label: "تلميح تنفيذي", className: "is-inside-details" }
                        )}
                      </details>`
                    : ""
                }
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
                      </div>
                      ${
                        state.quizSelected !== mod.quiz.correctIndex && HINTS && typeof HINTS.renderHintCardHtml === "function"
                          ? HINTS.renderHintCardHtml(
                              "",
                              mod.quiz.hintSteps || HINTS.generateHintSteps(mod.quiz, { kind: "quiz", key: `quiz:${mod.id}`, formula: mod.quiz.formula, prompt: mod.quiz.question }),
                              { label: "💡 كيف ننفّذها خطوة بخطوة؟", subTitle: "راجع خطوات التحويل قبل إعادة المحاولة:" }
                            )
                          : ""
                      }`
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
          <div class="lesson-head-top">
            <span class="linear-step-indicator">الخطوة ${stepIdx + 1} من ${STEP_ORDER.length} · ${STEP_TITLES[state.activeStep]}</span>
            <button type="button" class="en-inline-toggle${state.showEnTerms ? " is-active" : ""}" id="unit-en-toggle" title="إظهار أو إخفاء المصطلحات الإنجليزية">
              EN ${state.showEnTerms ? "✓" : ""}
            </button>
          </div>
          <h2 class="lesson-title">${TEX.escapeHtml(mod.title)}</h2>
          ${
            state.showEnTerms && TERMS
              ? `<div class="lesson-en-sub"><bdi dir="ltr">${TEX.escapeHtml(TERMS.getModuleEn(mod.id))}</bdi></div>${TERMS.renderTermChipsHtml(mod.id, TEX.escapeHtml)}`
              : ""
          }
          ${(() => {
            const p = computeUnitProgress(mod.id);
            const labels = ["التأسيس", "الفخوخ", "التدريب", "الامتحان"];
            const dots = labels
              .map((lbl, i) => {
                const cls = i < stepIdx ? "is-done" : i === stepIdx ? "is-current" : "is-pending";
                return `<span class="mastery-node ${cls}"><span class="mastery-dot" aria-hidden="true">${i < stepIdx ? "✓" : i + 1}</span><span>${lbl}</span></span>`;
              })
              .join('<span class="mastery-connector" aria-hidden="true"></span>');
            return `<div class="unit-mastery-strip" aria-label="تقدّم إتقان الوحدة: ${p.strengthLabel}">
              <div class="mastery-nodes">${dots}</div>
              <span class="mastery-status-pill is-${p.strengthKey}">${p.strengthLabel} · ${p.pct}%</span>
            </div>`;
          })()}
        </header>
        ${bodyHtml}
        <div style="margin-top:28px;padding-top:16px;border-top:1px dashed var(--border);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
          <button type="button" class="report-link-btn" data-open-report>⚑ أبلغ عن خطأ مطبعي أو علمي</button>
          <span style="font-size:0.75rem;color:var(--text-muted)">حُفظ تقدمك تلقائياً</span>
        </div>
      </main>

      <button type="button" class="unit-formula-fab${state.activeStep === "train" || state.activeStep === "exam" ? " is-emphasized" : ""}" id="unit-formula-fab" title="ورقة القوانين السريعة للوحدة" aria-label="ورقة القوانين السريعة للوحدة">
        <span aria-hidden="true">📐</span>
        <span class="uf-fab-label">قوانين الوحدة</span>
      </button>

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
    overlay.querySelector("#unit-formula-fab")?.addEventListener("click", () => openUnitFormulaSheet(mod));
    overlay.querySelector("#unit-en-toggle")?.addEventListener("click", () => {
      state.showEnTerms = !state.showEnTerms;
      persistAll();
      renderHeaderState();
      renderUnitView();
    });

    overlay.querySelectorAll("[data-jump-mod]").forEach((btn) => {
      btn.onclick = () => openModule(Number(btn.getAttribute("data-jump-mod")));
    });

    overlay.querySelectorAll("[data-open-report]").forEach((btn) => {
      btn.onclick = () => PHASE2.openReportModal(
        { moduleId: mod.id, title: mod.title, activeStep: state.activeStep },
        { onToast: showToast }
      );
    });

    // Mount Audio Players under EVERY rule + BOTH worked examples + Integrated Sequential Player
    if (state.activeStep === "explain") {
      // 1. Rule-only audio player (with cue-level formula spotlight!)
      overlay.querySelectorAll("[data-audio-rule-idx]").forEach((el) => {
        const ri = Number(el.getAttribute("data-audio-rule-idx"));
        const rule = (mod.rules || [])[ri];
        if (rule && AUDIO) {
          AUDIO.mount(el, {
            stepId: `m${mod.id}-r${ri}-rule`,
            audioUrl: rule.audioUrl || "",
            stepTimestamps: rule.stepTimestamps || [],
            cues: activeRuleCues[ri] || [],
            text: rule.audioScript || `${rule.label}. ${rule.note || ""}`,
            title: "شرح صوتي للقاعدة",
            playLabel: "تشغيل القاعدة",
            segmentLabel: `قاعدة ${ri + 1}`,
            label: `تسجيل صوتي يشرح قاعدة ${rule.label}`
          });
        }
      });

      // 2. Per-example independent audio player (exact stepTimestamps + cue tokens + moving red ring!)
      overlay.querySelectorAll("[data-audio-ex]").forEach((el) => {
        const parts = String(el.getAttribute("data-audio-ex") || "").split(":");
        const ri = Number(parts[0]);
        const ei = Number(parts[1]);
        const ex = getRuleExamples(mod.id, ri)[ei];
        if (ex && AUDIO) {
          const subSteps = (ex.steps || []).map((stp, si) => ({
            stepId: `m${mod.id}-r${ri}-ex${ei}-s${si}`,
            text: stp.spoken || `${stp.title}. ${stp.text}`,
            label: `مثال ${ei + 1} · خطوة ${si + 1}`,
            cues: activeExStepCues[`${ri}:${ei}:${si}`] || []
          }));
          AUDIO.mount(el, {
            segments: [{
              stepId: subSteps[0] ? subSteps[0].stepId : "",
              audioUrl: ex.audioUrl || "",
              stepTimestamps: ex.stepTimestamps || [],
              text: `${ex.title}. ${ex.prompt}`,
              label: `مثال ${ei + 1}`,
              subSteps
            }],
            title: `شرح المثال ${ei + 1} صوتياً`,
            playLabel: `شرح المثال ${ei + 1}`,
            compact: true,
            label: `شرح صوتي لـ ${ex.title}`
          });
        }
      });

      // 3. Integrated sequential player: Rule -> Example 1 (steps 1..3) -> Example 2 (steps 1..3)
      overlay.querySelectorAll("[data-audio-full-idx]").forEach((el) => {
        const ri = Number(el.getAttribute("data-audio-full-idx"));
        const rule = (mod.rules || [])[ri];
        const examples = getRuleExamples(mod.id, ri);
        if (rule && examples.length && AUDIO) {
          const segments = [
            {
              stepId: `m${mod.id}-r${ri}-rule`,
              audioUrl: rule.audioUrl || "",
              stepTimestamps: rule.stepTimestamps || [],
              cues: activeRuleCues[ri] || [],
              text: rule.audioScript || `${rule.label}. ${rule.note || ""}`,
              label: "القاعدة"
            }
          ];
          examples.forEach((ex, ei) => {
            const subSteps = (ex.steps || []).map((stp, si) => ({
              stepId: `m${mod.id}-r${ri}-ex${ei}-s${si}`,
              text: (si === 0 ? `${ex.title}. ${ex.prompt}. ` : "") + (stp.spoken || `${stp.title}. ${stp.text}`),
              label: `مثال ${ei + 1} · خطوة ${si + 1}`,
              cues: activeExStepCues[`${ri}:${ei}:${si}`] || []
            }));
            segments.push({
              stepId: subSteps[0] ? subSteps[0].stepId : "",
              audioUrl: ex.audioUrl || "",
              stepTimestamps: ex.stepTimestamps || [],
              text: `${ex.title}. ${ex.prompt}`,
              label: `مثال ${ei + 1}`,
              subSteps
            });
          });
          AUDIO.mount(el, {
            segments,
            title: "الشرح المتكامل (القاعدة ← مثال 1 ← مثال 2)",
            playLabel: "تشغيل الشرح المتكامل",
            isFull: true,
            label: `الشرح الصوتي المتكامل لقاعدة ${rule.label}`
          });
        }
      });

      // 4. Mount Step-by-Step Solution Notebooks under every worked example
      if (NOTEBOOK && typeof NOTEBOOK.mount === "function") {
        overlay.querySelectorAll("[data-snb-ex]").forEach((el) => {
          const parts = String(el.getAttribute("data-snb-ex") || "").split(":");
          const ri = Number(parts[0]);
          const ei = Number(parts[1]);
          const ex = getRuleExamples(mod.id, ri)[ei];
          if (ex) {
            NOTEBOOK.mount(el, {
              key: `m${mod.id}:ex:${ri}:${ei}`,
              title: "دفتر الحل خطوة بخطوة",
              equation: ((String(ex.prompt || "").match(/\\\(([\s\S]*?)\\\)/) || [])[1]) || "",
              stepHints: (ex.steps || []).map((s) => s.title || ""),
              stepFormulas: (ex.steps || []).map((s) => s.formula || ""),
              generalHint: ex.prompt || ""
            });
          }
        });
      }

      overlay.querySelectorAll("[data-va-mount]").forEach((el) => {
        const vid = el.getAttribute("data-va-mount");
        const cfg = (mod.visualAidConfig && mod.visualAidConfig[vid]) || {};
        VISUALS.mount(vid, el, cfg);
      });

      overlay.querySelectorAll("[data-rule-check]").forEach((btn) => {
        btn.onclick = () => {
          const key = btn.getAttribute("data-rule-check") || "";
          const parts = key.split(":");
          openRuleCheckModal(Number(parts[0]), Number(parts[1]));
        };
      });
    }

    // Mount Step-by-Step Solution Notebooks under every Training Exercise (hint-only, NEVER leaks finalAnswer!)
    if (state.activeStep === "train" && NOTEBOOK && typeof NOTEBOOK.mount === "function") {
      overlay.querySelectorAll("[data-snb-tr]").forEach((el) => {
        const idx = Number(el.getAttribute("data-snb-tr"));
        const ex = (mod.guidedExercises || [])[idx];
        if (ex) {
          NOTEBOOK.mount(el, {
            key: `m${mod.id}:tr:${idx}`,
            title: "دفتر الحل خطوة بخطوة",
            equation: ex.formula || "",
            stepHints: [
              ex.hint || "",
              (ex.step1 && ex.step1.title) || ex.hint || "",
              (ex.step2 && ex.step2.title) || ex.hint || ""
            ],
            stepFormulas: [],
            generalHint: ex.hint || ""
          });
        }
      });
    }

    // Auto-fit all display equations inside their containers (zero horizontal scroll!)
    if (TEX && typeof TEX.fitAllDisplays === "function") {
      requestAnimationFrame(() => TEX.fitAllDisplays(overlay));
    }

    // Feature 2: "اكتشف الخطأ في الحل" interactive line clicks (Step 2)
    if (state.activeStep === "pitfalls") {
      overlay.querySelectorAll("[data-spot-line]").forEach((btn) => {
        btn.onclick = () => {
          const modId = Number(btn.getAttribute("data-spot-mod"));
          const spIdx = Number(btn.getAttribute("data-spot-idx"));
          const lineIdx = Number(btn.getAttribute("data-spot-line"));
          const spKey = btn.getAttribute("data-spot-key") || `${modId}:${spIdx}`;
          const sp = SPOT && typeof SPOT.getForModule === "function" ? SPOT.getForModule(modId)[spIdx] : null;
          if (!sp) return;

          const card = overlay.querySelector(`[data-spot-card="${spKey}"]`);
          const fb = overlay.querySelector(`[data-spot-fb="${spKey}"]`);
          if (card) {
            card.querySelectorAll(".spot-line-btn").forEach((b) => b.classList.remove("is-wrong-pick"));
          }

          if (lineIdx === sp.wrongIndex) {
            state.spotErrorsSolved.add(spKey);
            persistAll();
            btn.classList.add("is-found");
            if (card) {
              card.classList.add("is-solved");
              const badge = card.querySelector(".spot-card-head .pill");
              if (badge) {
                badge.className = "pill is-success";
                badge.textContent = "تم الحل ✓";
              }
            }
            if (fb) {
              fb.hidden = false;
              fb.innerHTML = `<div class="callout is-success">
                <span class="callout-label">✓ أحسنت — اكتشفت الخطأ في السطر ${sp.wrongIndex + 1}</span>
                <p>${TEX.renderInlineText(sp.explanation)}</p>
                <p class="spot-correction"><strong>التصحيح:</strong> ${TEX.renderInlineText(sp.correction)}</p>
              </div>`;
            }
          } else {
            btn.classList.add("is-wrong-pick");
            if (fb) {
              fb.hidden = false;
              fb.innerHTML = `<div class="callout is-amber">
                <span class="callout-label">حاول مجدداً</span>
                <p>${TEX.renderInlineText(sp.retryHint || "هذا السطر سليم — دقّق في السطر الذي يغيّر إشارة أو شرطاً.")}</p>
              </div>`;
            }
          }
        };
      });
    }

    // Feature 5: Start 10-second live countdown for locked Training exercises (4 & 5) without re-rendering
    if (state.activeStep === "train") {
      const hasLocked = overlay.querySelector("[data-hint-lock-btn]");
      if (hasLocked) {
        stopHintLockTimer();
        hintLockInterval = setInterval(() => {
          let stillLocked = 0;
          overlay.querySelectorAll("[data-hint-lock-btn]").forEach((btn) => {
            const k = btn.getAttribute("data-hint-lock-btn");
            if (!k || unlockedHintKeys.has(k)) return;
            const next = Math.max(0, Number(hintLockRemaining[k] || 0) - 1);
            hintLockRemaining[k] = next;
            const secEl = overlay.querySelector(`[data-hint-lock-sec="${k}"]`);
            if (secEl) secEl.textContent = String(next);
            if (next <= 0) {
              unlockedHintKeys.add(k);
              btn.disabled = false;
              btn.classList.remove("is-hint-locked");
              btn.textContent = "اكشف التلميح";
              const box = overlay.querySelector(`[data-hint-lock-box="${k}"]`);
              if (box) box.hidden = true;
              const bypass = overlay.querySelector(`[data-unlock-hint-now="${k}"]`);
              if (bypass) bypass.hidden = true;
            } else {
              btn.textContent = `اكشف التلميح (${next}ث)`;
              stillLocked++;
            }
          });
          if (stillLocked === 0) stopHintLockTimer();
        }, 1000);
      }

      overlay.querySelectorAll("[data-unlock-hint-now]").forEach((btn) => {
        btn.onclick = () => {
          const key = btn.getAttribute("data-unlock-hint-now");
          if (!key) return;
          unlockedHintKeys.add(key);
          hintLockRemaining[key] = 0;
          state.guidedState[key] = Math.max(1, Number(state.guidedState[key] || 0));
          persistAll();
          renderUnitView();
          renderProgressStrip();
          renderModulesGrid();
        };
      });
    }

    // Guided Training reveal buttons (Step 3)
    overlay.querySelectorAll("[data-reveal-next]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.getAttribute("data-reveal-next");
        if (!key) return;
        const nextStage = Math.min(4, Number(state.guidedState[key] || 0) + 1);
        state.guidedState[key] = nextStage;
        if (nextStage >= 1) unlockedHintKeys.add(key);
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
        unlockedHintKeys.delete(key);
        delete hintLockRemaining[key];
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

    // Soft Exam Lock buttons (Step 4 when locked)
    overlay.querySelector("#exam-goto-train-btn")?.addEventListener("click", () => {
      state.activeStep = "train";
      recordLastLocation(mod.id, "train");
      persistAll();
      renderHeaderState();
      const ov = document.getElementById("lesson-overlay");
      if (ov) ov.scrollTop = 0;
      renderUnitView();
    });
    overlay.querySelector("#exam-open-qi-btn")?.addEventListener("click", openQuickInspect);

    // Smart Input Combo (Step 4 when unlocked)
    if (state.activeStep === "exam" && getExamLockStatus(mod).unlocked && mod.examChallenge) {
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
    const activeMod = state.activeModuleId !== null ? MODULES.find((m) => m.id === state.activeModuleId) : null;
    const inActiveExam = !!(activeMod && state.activeStep === "exam" && !state.examSubmitted && getExamLockStatus(activeMod).unlocked);
    if (inActiveExam) {
      const dlg = document.getElementById("confirm-dialog");
      if (dlg) dlg.hidden = false;
      return;
    }
    openCheatsheet();
  }

  function openRuleCheckModal(modId, ruleIdx) {
    stopAudioNow();
    const key = `${modId}:${ruleIdx}`;
    const reg = window.MASAR_RULE_CHECKS || {};
    const item = reg[key];
    const mod = MODULES.find((m) => m.id === modId);
    const rule = mod && mod.rules ? mod.rules[ruleIdx] : null;
    const modal = document.getElementById("rule-check-modal");
    const titleEl = document.getElementById("rc-title");
    const bodyEl = document.getElementById("rc-body");
    if (!item || !modal || !bodyEl) return;

    if (titleEl) {
      titleEl.textContent = rule ? rule.label : "اختبر نفسك بهذه القاعدة";
    }

    let selectedIdx = null;

    const renderBody = () => {
      const optsHtml = (item.options || [])
        .map((opt, idx) => {
          let cls = "";
          if (selectedIdx !== null) {
            if (idx === item.correctIndex) cls = "is-correct";
            else if (idx === selectedIdx) cls = "is-wrong";
          }
          return `<button type="button" class="quiz-opt ${cls}" data-rc-opt="${idx}">
            <span>${TEX.renderFormulaOption(opt)}</span>
            <span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--text-muted)">${idx + 1}</span>
          </button>`;
        })
        .join("");

      const feedbackHtml = selectedIdx !== null
        ? `<div class="callout ${selectedIdx === item.correctIndex ? "is-success" : "is-error"}" style="margin-top:12px">
            <span class="callout-label">${selectedIdx === item.correctIndex ? "✓ إجابة صحيحة — ممتاز!" : "✗ ليست الإجابة الصحيحة"}</span>
            <p>${TEX.renderInlineText(item.explanation)}</p>
          </div>`
        : "";

      bodyEl.innerHTML = `
        <p class="rule-check-prompt">${TEX.renderInlineText(item.prompt)}</p>
        ${item.formula ? TEX.renderBlock(item.formula) : ""}
        <div class="quiz-options">${optsHtml}</div>
        ${feedbackHtml}
      `;

      bodyEl.querySelectorAll("[data-rc-opt]").forEach((optBtn) => {
        optBtn.onclick = () => {
          selectedIdx = Number(optBtn.getAttribute("data-rc-opt"));
          if (selectedIdx === item.correctIndex) {
            if (!state.ruleChecksPassed) state.ruleChecksPassed = new Set();
            state.ruleChecksPassed.add(key);
            const triggerBtn = document.querySelector(`[data-rule-check="${key}"]`);
            if (triggerBtn) {
              triggerBtn.classList.add("is-passed");
              triggerBtn.innerHTML = `<span aria-hidden="true">✓</span><span>اختبرت نفسك — أعد المحاولة</span>`;
            }
          }
          renderBody();
        };
      });

      if (TEX && typeof TEX.fitAllDisplays === "function") {
        requestAnimationFrame(() => TEX.fitAllDisplays(bodyEl));
      }
    };

    modal.hidden = false;
    renderBody();
  }

  function closeRuleCheckModal() {
    stopAudioNow();
    const modal = document.getElementById("rule-check-modal");
    if (modal) modal.hidden = true;
  }

  // Feature 3: Floating current-unit formula sheet (NEVER leaves exercise or clears notebook!)
  function openUnitFormulaSheet(mod) {
    const targetMod = mod || MODULES.find((m) => m.id === state.activeModuleId);
    const modal = document.getElementById("unit-formula-modal");
    const titleEl = document.getElementById("uf-title");
    const bodyEl = document.getElementById("uf-body");
    if (!targetMod || !modal || !bodyEl) return;

    if (titleEl) {
      titleEl.textContent = `قوانين الوحدة: ${targetMod.title}`;
    }

    const rules = Array.isArray(targetMod.rules) ? targetMod.rules : [];
    bodyEl.innerHTML = rules.length
      ? rules
          .map(
            (r, ri) => `
              <div class="uf-rule-item">
                <div class="uf-rule-head">
                  <span class="uf-rule-num" aria-hidden="true">${ri + 1}</span>
                  <strong>${TEX.escapeHtml(r.label)}</strong>
                </div>
                ${r.formula ? TEX.renderBlock(r.formula) : ""}
                ${r.note ? `<p class="uf-rule-note">${TEX.renderInlineText(r.note)}</p>` : ""}
              </div>`
          )
          .join("")
      : `<div class="empty-state">لا توجد قوانين مضافة لهذه الوحدة بعد.</div>`;

    modal.hidden = false;
    if (TEX && typeof TEX.fitAllDisplays === "function") {
      requestAnimationFrame(() => TEX.fitAllDisplays(bodyEl));
    }
  }

  function closeUnitFormulaSheet() {
    const modal = document.getElementById("unit-formula-modal");
    if (modal) modal.hidden = true;
  }

  function openCheatsheet() {
    stopAudioNow();
    state.csOpen = true;
    const drawer = document.getElementById("cheatsheet-drawer");
    if (drawer) {
      drawer.hidden = false;
      drawer.classList.toggle("hide-print-errata", !state.csPrintErrata);
    }
    renderCheatsheetBody();
  }

  function closeCheatsheet() {
    stopAudioNow();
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
      stopAudioNow();
      if (state.activeModuleId !== null) closeModule();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.getElementById("hdr-resume-btn")?.addEventListener("click", resumeLastLocation);
    document.getElementById("hdr-review-btn")?.addEventListener("click", openReviewDrawer);
    document.getElementById("rv-close-btn")?.addEventListener("click", closeReviewDrawer);
    document.getElementById("review-drawer")?.addEventListener("click", (e) => {
      if (e.target.id === "review-drawer") closeReviewDrawer();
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
    document.getElementById("qm-en-btn")?.addEventListener("click", () => {
      state.showEnTerms = !state.showEnTerms;
      persistAll(); renderHeaderState();
      if (state.activeModuleId !== null) renderUnitView();
      showToast(state.showEnTerms ? "تم إظهار المصطلحات الإنجليزية بجانب العربية" : "تم إخفاء المصطلحات الإنجليزية");
    });
    document.getElementById("qm-cheatsheet-btn")?.addEventListener("click", requestOpenCheatsheet);
    document.getElementById("qm-backup-btn")?.addEventListener("click", () => {
      state.menuOpen = false; renderHeaderState();
      PHASE2.openBackupModal({ onToast: showToast, onStateReload: reloadFromStorage });
    });
    document.getElementById("qm-dev-btn")?.addEventListener("click", openQuickInspect);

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

    document.getElementById("dev-inspector-btn")?.addEventListener("click", openQuickInspect);

    // Expand Equation Zoom Modal (delegated click for any [data-math-expand] button)
    const openFormulaZoom = (expr) => {
      const modal = document.getElementById("formula-zoom-modal");
      const body = document.getElementById("mz-body");
      if (!modal || !body || !expr) return;
      body.innerHTML = TEX.renderZoomHtml ? TEX.renderZoomHtml(expr) : TEX.renderBlock(expr);
      modal.hidden = false;
    };
    const closeFormulaZoom = () => {
      stopAudioNow();
      const modal = document.getElementById("formula-zoom-modal");
      if (modal) modal.hidden = true;
    };

    document.addEventListener("click", (e) => {
      // Feature 1: Delegated "(؟)" "ليش عملنا هيك؟" step reason toggle (zero re-render!)
      const whyBtn = e.target && e.target.closest ? e.target.closest("[data-why-toggle]") : null;
      if (whyBtn) {
        e.stopPropagation();
        const targetId = whyBtn.getAttribute("data-why-toggle");
        const noteEl = targetId ? document.getElementById(targetId) : null;
        if (noteEl) {
          const willShow = noteEl.hidden;
          noteEl.hidden = !willShow;
          whyBtn.setAttribute("aria-expanded", String(willShow));
          whyBtn.classList.toggle("is-open", willShow);
        }
        return;
      }
      const expandBtn = e.target && e.target.closest ? e.target.closest("[data-math-expand]") : null;
      if (expandBtn) {
        e.stopPropagation();
        openFormulaZoom(expandBtn.getAttribute("data-math-expand") || "");
        return;
      }
      const cueEl = e.target && e.target.closest ? e.target.closest("[data-cue]") : null;
      if (cueEl && AUDIO && typeof AUDIO.playCue === "function") {
        e.stopPropagation();
        const cueId = cueEl.getAttribute("data-cue") || "";
        const info = activeCueMap[cueId] || {
          cueId,
          label: cueEl.getAttribute("data-cue-label") || "",
          text: cueEl.getAttribute("data-cue-label") || cueEl.getAttribute("data-cue-expr") || ""
        };
        AUDIO.playCue(info);
      }
    });
    document.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && e.target && e.target.hasAttribute && e.target.hasAttribute("data-cue")) {
        e.preventDefault();
        e.target.click();
      }
    });
    document.getElementById("mz-close-btn")?.addEventListener("click", closeFormulaZoom);
    document.getElementById("formula-zoom-modal")?.addEventListener("click", (e) => {
      if (e.target.id === "formula-zoom-modal") closeFormulaZoom();
    });

    document.getElementById("rc-close-btn")?.addEventListener("click", closeRuleCheckModal);
    document.getElementById("rc-return-btn")?.addEventListener("click", closeRuleCheckModal);
    document.getElementById("rule-check-modal")?.addEventListener("click", (e) => {
      if (e.target.id === "rule-check-modal") closeRuleCheckModal();
    });

    document.getElementById("uf-close-btn")?.addEventListener("click", closeUnitFormulaSheet);
    document.getElementById("uf-done-btn")?.addEventListener("click", closeUnitFormulaSheet);
    document.getElementById("unit-formula-modal")?.addEventListener("click", (e) => {
      if (e.target.id === "unit-formula-modal") closeUnitFormulaSheet();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const uf = document.getElementById("unit-formula-modal");
        const rc = document.getElementById("rule-check-modal");
        const mz = document.getElementById("formula-zoom-modal");
        const gm = document.getElementById("generic-modal");
        if (uf && !uf.hidden) closeUnitFormulaSheet();
        else if (rc && !rc.hidden) closeRuleCheckModal();
        else if (mz && !mz.hidden) closeFormulaZoom();
        else if (gm && !gm.hidden) { stopAudioNow(); PHASE2.closeModal(); }
        else if (state.reviewOpen) closeReviewDrawer();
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
      if (TEX && typeof TEX.fitAllDisplays === "function") TEX.fitAllDisplays(document);
    });

    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (TEX && typeof TEX.fitAllDisplays === "function") TEX.fitAllDisplays(document);
      }, 120);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
