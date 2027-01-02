"use strict";

/*
 * Cloud-Sync Ready Storage Adapter
 * Abstracts ALL persistence behind loadState / saveState / resetState / backup APIs.
 * Can be swapped later with a Firebase Auth/Firestore adapter without rewriting UI components.
 * Preserves ALL Phase 1 localStorage keys verbatim.
 */
(function () {
  const SCHEMA_VERSION = (window.MASAR_CONFIG && window.MASAR_CONFIG.SCHEMA_VERSION) || 3;

  const KEYS = Object.freeze({
    dark: "masar_dark_theme",
    completed: "masar_completed_ids",
    inProgress: "masar_in_progress_ids",
    guided: "masar_guided_state",
    needsReview: "masar_needs_review_ids",
    fontSize: "masar_font_size",
    examAttempts: "masar_exam_attempts",
    collapsedStages: "masar_collapsed_stages",
    stepProgress: "masar_step_progress",
    lastLocation: "masar_last_location",
    reviewMarks: "masar_review_marks",
    devExamUnlock: "masar_dev_exam_unlock",
    stageExams: "masar_stage_exams",
    errorReports: "masar_error_reports",
    audioSpeed: "masar_audio_speed",
    spotlightEnabled: "masar_spotlight_enabled",
    notebooks: "masar_solution_notebooks",
    spotErrorsSolved: "masar_spot_errors_solved",
    showEnTerms: "masar_show_en_terms",
    schemaVersion: "masar_schema_version"
  });

  const VALID_AUDIO_SPEEDS = [0.75, 1, 1.25, 1.5];

  function sanitizeAudioSpeed(v) {
    const n = Number(v);
    return VALID_AUDIO_SPEEDS.includes(n) ? n : 1;
  }

  const FONT_MIN = 15;
  const FONT_MAX = 23;
  const FONT_DEFAULT = 17;

  function safeReadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed != null ? parsed : fallback;
    } catch (_err) {
      return fallback;
    }
  }

  function safeWrite(key, val) {
    try {
      localStorage.setItem(key, typeof val === "string" ? val : JSON.stringify(val));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function clampFont(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return FONT_DEFAULT;
    return Math.min(FONT_MAX, Math.max(FONT_MIN, n));
  }

  function sanitizeIdArray(arr) {
    if (!Array.isArray(arr)) return [];
    const out = [];
    const seen = new Set();
    for (let i = 0; i < arr.length; i++) {
      const n = Number(arr[i]);
      if (Number.isInteger(n) && n >= 1 && n <= 200 && !seen.has(n)) {
        seen.add(n);
        out.push(n);
      }
    }
    return out;
  }

  const VALID_STEPS = new Set(["explain", "pitfalls", "train", "exam"]);

  function sanitizeLastLocation(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const modId = Number(raw.moduleId);
    const step = String(raw.step || "explain");
    if (!Number.isInteger(modId) || modId < 1 || modId > 200) return null;
    if (!VALID_STEPS.has(step)) return null;
    return { moduleId: modId, step, ts: Number(raw.ts || 0) };
  }

  function sanitizeReviewMarks(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    const out = {};
    Object.keys(raw).forEach((k) => {
      const modId = Number(k);
      if (!Number.isInteger(modId) || modId < 1 || modId > 200) return;
      const entry = raw[k];
      if (!entry || typeof entry !== "object") return;
      const step = VALID_STEPS.has(String(entry.step)) ? String(entry.step) : "explain";
      out[modId] = { step, ts: Number(entry.ts || 0) };
    });
    return out;
  }

  function createEmptyState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      dark: false,
      fontSize: FONT_DEFAULT,
      completedIds: [],
      inProgressIds: [],
      needsReviewIds: [],
      guidedState: {},
      examAttempts: {},
      collapsedStages: [],
      stepProgress: {},
      lastLocation: null,
      reviewMarks: {},
      devExamUnlock: false,
      stageExams: {},
      errorReports: [],
      audioSpeed: 1,
      spotlightEnabled: true,
      notebooks: {},
      spotErrorsSolved: [],
      showEnTerms: false
    };
  }

  function loadState() {
    const rawDark = localStorage.getItem(KEYS.dark);
    const rawDevUnlock = localStorage.getItem(KEYS.devExamUnlock);
    const state = {
      schemaVersion: SCHEMA_VERSION,
      dark: rawDark === "1",
      fontSize: clampFont(localStorage.getItem(KEYS.fontSize)),
      completedIds: sanitizeIdArray(safeReadJson(KEYS.completed, [])),
      inProgressIds: sanitizeIdArray(safeReadJson(KEYS.inProgress, [])),
      needsReviewIds: sanitizeIdArray(safeReadJson(KEYS.needsReview, [])),
      guidedState: safeReadJson(KEYS.guided, {}),
      examAttempts: safeReadJson(KEYS.examAttempts, {}),
      collapsedStages: Array.isArray(safeReadJson(KEYS.collapsedStages, []))
        ? safeReadJson(KEYS.collapsedStages, []).map(String)
        : [],
      stepProgress: safeReadJson(KEYS.stepProgress, {}),
      lastLocation: sanitizeLastLocation(safeReadJson(KEYS.lastLocation, null)),
      reviewMarks: sanitizeReviewMarks(safeReadJson(KEYS.reviewMarks, {})),
      devExamUnlock: rawDevUnlock === "1",
      stageExams: safeReadJson(KEYS.stageExams, {}),
      errorReports: Array.isArray(safeReadJson(KEYS.errorReports, []))
        ? safeReadJson(KEYS.errorReports, [])
        : [],
      audioSpeed: sanitizeAudioSpeed(localStorage.getItem(KEYS.audioSpeed)),
      spotlightEnabled: localStorage.getItem(KEYS.spotlightEnabled) !== "0",
      notebooks: safeReadJson(KEYS.notebooks, {}),
      spotErrorsSolved: Array.isArray(safeReadJson(KEYS.spotErrorsSolved, []))
        ? safeReadJson(KEYS.spotErrorsSolved, []).map(String)
        : [],
      showEnTerms: localStorage.getItem(KEYS.showEnTerms) === "1"
    };

    if (!state.notebooks || typeof state.notebooks !== "object" || Array.isArray(state.notebooks)) {
      state.notebooks = {};
    }

    if (!state.guidedState || typeof state.guidedState !== "object" || Array.isArray(state.guidedState)) {
      state.guidedState = {};
    }
    if (!state.examAttempts || typeof state.examAttempts !== "object" || Array.isArray(state.examAttempts)) {
      state.examAttempts = {};
    }
    if (!state.stepProgress || typeof state.stepProgress !== "object" || Array.isArray(state.stepProgress)) {
      state.stepProgress = {};
    }
    if (!state.stageExams || typeof state.stageExams !== "object" || Array.isArray(state.stageExams)) {
      state.stageExams = {};
    }

    // Non-destructive schema upgrade stamp
    const curVer = Number(localStorage.getItem(KEYS.schemaVersion) || 1);
    if (curVer < SCHEMA_VERSION) {
      safeWrite(KEYS.schemaVersion, String(SCHEMA_VERSION));
    }

    return state;
  }

  function saveState(partial) {
    const s = partial || {};
    if ("dark" in s) safeWrite(KEYS.dark, s.dark ? "1" : "0");
    if ("fontSize" in s) safeWrite(KEYS.fontSize, String(clampFont(s.fontSize)));
    if ("completedIds" in s) {
      const arr = s.completedIds instanceof Set ? Array.from(s.completedIds) : s.completedIds;
      safeWrite(KEYS.completed, sanitizeIdArray(arr));
    }
    if ("inProgressIds" in s) {
      const arr = s.inProgressIds instanceof Set ? Array.from(s.inProgressIds) : s.inProgressIds;
      safeWrite(KEYS.inProgress, sanitizeIdArray(arr));
    }
    if ("needsReviewIds" in s) {
      const arr = s.needsReviewIds instanceof Set ? Array.from(s.needsReviewIds) : s.needsReviewIds;
      safeWrite(KEYS.needsReview, sanitizeIdArray(arr));
    }
    if ("guidedState" in s) safeWrite(KEYS.guided, s.guidedState || {});
    if ("examAttempts" in s) safeWrite(KEYS.examAttempts, s.examAttempts || {});
    if ("collapsedStages" in s) {
      const arr = s.collapsedStages instanceof Set ? Array.from(s.collapsedStages) : s.collapsedStages;
      safeWrite(KEYS.collapsedStages, Array.isArray(arr) ? arr.map(String) : []);
    }
    if ("stepProgress" in s) safeWrite(KEYS.stepProgress, s.stepProgress || {});
    if ("lastLocation" in s) {
      const cleanLoc = sanitizeLastLocation(s.lastLocation);
      if (cleanLoc) safeWrite(KEYS.lastLocation, cleanLoc);
      else {
        try { localStorage.removeItem(KEYS.lastLocation); } catch (_err) {}
      }
    }
    if ("reviewMarks" in s) safeWrite(KEYS.reviewMarks, sanitizeReviewMarks(s.reviewMarks));
    if ("devExamUnlock" in s) safeWrite(KEYS.devExamUnlock, s.devExamUnlock ? "1" : "0");
    if ("stageExams" in s) safeWrite(KEYS.stageExams, s.stageExams || {});
    if ("errorReports" in s) safeWrite(KEYS.errorReports, Array.isArray(s.errorReports) ? s.errorReports : []);
    if ("audioSpeed" in s) safeWrite(KEYS.audioSpeed, String(sanitizeAudioSpeed(s.audioSpeed)));
    if ("spotlightEnabled" in s) safeWrite(KEYS.spotlightEnabled, s.spotlightEnabled ? "1" : "0");
    if ("notebooks" in s) safeWrite(KEYS.notebooks, s.notebooks && typeof s.notebooks === "object" ? s.notebooks : {});
    if ("spotErrorsSolved" in s) {
      const arr = s.spotErrorsSolved instanceof Set ? Array.from(s.spotErrorsSolved) : s.spotErrorsSolved;
      safeWrite(KEYS.spotErrorsSolved, Array.isArray(arr) ? Array.from(new Set(arr.map(String))) : []);
    }
    if ("showEnTerms" in s) safeWrite(KEYS.showEnTerms, s.showEnTerms ? "1" : "0");
    safeWrite(KEYS.schemaVersion, String(SCHEMA_VERSION));
    return true;
  }

  function resetState() {
    Object.values(KEYS).forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch (_err) {
        // ignore
      }
    });
    return createEmptyState();
  }

  function exportBackup() {
    const data = loadState();
    return {
      app: "masar-math-ar",
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      payload: data
    };
  }

  function validateBackupObject(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { ok: false, error: "الملف ليس بصيغة JSON صالحة للنسخة الاحتياطية." };
    }
    const payload = raw.payload && typeof raw.payload === "object" ? raw.payload : raw;
    const hasExpectedKey =
      "completedIds" in payload ||
      "guidedState" in payload ||
      "examAttempts" in payload ||
      "needsReviewIds" in payload ||
      "stageExams" in payload;
    if (!hasExpectedKey) {
      return { ok: false, error: "محتوى الملف لا يطابق بنية بيانات تطبيق رياضيات." };
    }
    const fileVer = Number(raw.schemaVersion || payload.schemaVersion || 1);
    if (!Number.isFinite(fileVer) || fileVer > SCHEMA_VERSION + 2) {
      return { ok: false, error: "إصدار النسخة الاحتياطية غير مدعوم حالياً." };
    }
    const clean = {
      schemaVersion: SCHEMA_VERSION,
      dark: typeof payload.dark === "boolean" ? payload.dark : undefined,
      fontSize: payload.fontSize != null ? clampFont(payload.fontSize) : undefined,
      completedIds: sanitizeIdArray(payload.completedIds),
      inProgressIds: sanitizeIdArray(payload.inProgressIds),
      needsReviewIds: sanitizeIdArray(payload.needsReviewIds),
      guidedState: payload.guidedState && typeof payload.guidedState === "object" && !Array.isArray(payload.guidedState) ? payload.guidedState : {},
      examAttempts: payload.examAttempts && typeof payload.examAttempts === "object" && !Array.isArray(payload.examAttempts) ? payload.examAttempts : {},
      collapsedStages: Array.isArray(payload.collapsedStages) ? payload.collapsedStages.map(String) : [],
      stepProgress: payload.stepProgress && typeof payload.stepProgress === "object" && !Array.isArray(payload.stepProgress) ? payload.stepProgress : {},
      lastLocation: sanitizeLastLocation(payload.lastLocation),
      reviewMarks: sanitizeReviewMarks(payload.reviewMarks),
      devExamUnlock: typeof payload.devExamUnlock === "boolean" ? payload.devExamUnlock : undefined,
      stageExams: payload.stageExams && typeof payload.stageExams === "object" && !Array.isArray(payload.stageExams) ? payload.stageExams : {},
      errorReports: Array.isArray(payload.errorReports) ? payload.errorReports : [],
      audioSpeed: payload.audioSpeed != null ? sanitizeAudioSpeed(payload.audioSpeed) : undefined,
      spotlightEnabled: typeof payload.spotlightEnabled === "boolean" ? payload.spotlightEnabled : undefined,
      notebooks: payload.notebooks && typeof payload.notebooks === "object" && !Array.isArray(payload.notebooks) ? payload.notebooks : {},
      spotErrorsSolved: Array.isArray(payload.spotErrorsSolved) ? payload.spotErrorsSolved.map(String) : [],
      showEnTerms: typeof payload.showEnTerms === "boolean" ? payload.showEnTerms : undefined
    };
    return { ok: true, data: clean, exportedAt: raw.exportedAt || null, fileVer };
  }

  function importBackup(parsedJson, mode) {
    const check = validateBackupObject(parsedJson);
    if (!check.ok) return check;
    const incoming = check.data;
    const current = loadState();

    if (mode === "replace") {
      const merged = {
        ...createEmptyState(),
        ...incoming,
        dark: incoming.dark !== undefined ? incoming.dark : current.dark,
        fontSize: incoming.fontSize !== undefined ? incoming.fontSize : current.fontSize,
        audioSpeed: incoming.audioSpeed !== undefined ? incoming.audioSpeed : current.audioSpeed,
        spotlightEnabled: incoming.spotlightEnabled !== undefined ? incoming.spotlightEnabled : current.spotlightEnabled,
        notebooks: incoming.notebooks || {},
        spotErrorsSolved: Array.isArray(incoming.spotErrorsSolved) ? incoming.spotErrorsSolved : [],
        showEnTerms: incoming.showEnTerms !== undefined ? incoming.showEnTerms : current.showEnTerms
      };
      saveState(merged);
      return { ok: true, mode: "replace", state: merged };
    }

    // Default: non-destructive merge
    const unionIds = (a, b) => Array.from(new Set([...(a || []), ...(b || [])])).sort((x, y) => x - y);
    const mergedGuided = { ...current.guidedState };
    Object.keys(incoming.guidedState).forEach((k) => {
      mergedGuided[k] = Math.max(Number(mergedGuided[k] || 0), Number(incoming.guidedState[k] || 0));
    });
    const mergedStepProgress = { ...current.stepProgress };
    Object.keys(incoming.stepProgress || {}).forEach((k) => {
      mergedStepProgress[k] = Math.max(Number(mergedStepProgress[k] || 0), Number(incoming.stepProgress[k] || 0));
    });
    const mergedReviewMarks = { ...(current.reviewMarks || {}) };
    Object.keys(incoming.reviewMarks || {}).forEach((k) => {
      const cur = mergedReviewMarks[k];
      const inc = incoming.reviewMarks[k];
      if (!cur || Number(inc.ts || 0) >= Number(cur.ts || 0)) mergedReviewMarks[k] = inc;
    });
    const mergedLastLocation = (() => {
      const a = current.lastLocation;
      const b = incoming.lastLocation;
      if (!a) return b || null;
      if (!b) return a;
      return Number(b.ts || 0) >= Number(a.ts || 0) ? b : a;
    })();
    const mergedExams = { ...current.examAttempts };
    Object.keys(incoming.examAttempts).forEach((k) => {
      const cur = mergedExams[k];
      const inc = incoming.examAttempts[k];
      if (!cur || (inc && Number(inc.ts || 0) >= Number(cur.ts || 0))) mergedExams[k] = inc;
    });
    const mergedStageExams = { ...current.stageExams };
    Object.keys(incoming.stageExams).forEach((k) => {
      const cur = mergedStageExams[k];
      const inc = incoming.stageExams[k];
      if (!cur || (inc && Number(inc.ts || 0) >= Number(cur.ts || 0))) mergedStageExams[k] = inc;
    });
    const seenReportIds = new Set(current.errorReports.map((r) => r && r.id));
    const mergedReports = [...current.errorReports];
    incoming.errorReports.forEach((r) => {
      if (r && r.id && !seenReportIds.has(r.id)) {
        seenReportIds.add(r.id);
        mergedReports.push(r);
      }
    });

    const mergedNotebooks = { ...(current.notebooks || {}) };
    Object.keys(incoming.notebooks || {}).forEach((k) => {
      const cur = mergedNotebooks[k];
      const inc = incoming.notebooks[k];
      if (!cur || Number((inc && inc.updatedAt) || 0) >= Number((cur && cur.updatedAt) || 0)) {
        mergedNotebooks[k] = inc;
      }
    });

    const merged = {
      schemaVersion: SCHEMA_VERSION,
      dark: incoming.dark !== undefined ? incoming.dark : current.dark,
      fontSize: incoming.fontSize !== undefined ? incoming.fontSize : current.fontSize,
      completedIds: unionIds(current.completedIds, incoming.completedIds),
      inProgressIds: unionIds(current.inProgressIds, incoming.inProgressIds),
      needsReviewIds: unionIds(current.needsReviewIds, incoming.needsReviewIds),
      guidedState: mergedGuided,
      examAttempts: mergedExams,
      collapsedStages: Array.from(new Set([...current.collapsedStages, ...incoming.collapsedStages])),
      stepProgress: mergedStepProgress,
      lastLocation: mergedLastLocation,
      reviewMarks: mergedReviewMarks,
      devExamUnlock: incoming.devExamUnlock !== undefined ? incoming.devExamUnlock : current.devExamUnlock,
      stageExams: mergedStageExams,
      errorReports: mergedReports,
      audioSpeed: incoming.audioSpeed !== undefined ? incoming.audioSpeed : current.audioSpeed,
      spotlightEnabled: incoming.spotlightEnabled !== undefined ? incoming.spotlightEnabled : current.spotlightEnabled,
      notebooks: mergedNotebooks,
      spotErrorsSolved: Array.from(new Set([...(current.spotErrorsSolved || []), ...(incoming.spotErrorsSolved || [])])),
      showEnTerms: incoming.showEnTerms !== undefined ? incoming.showEnTerms : current.showEnTerms
    };
    saveState(merged);
    return { ok: true, mode: "merge", state: merged };
  }

  function saveReport(report) {
    const cur = loadState();
    const list = Array.isArray(cur.errorReports) ? cur.errorReports : [];
    const entry = {
      id: "rep_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
      createdAt: new Date().toISOString(),
      ...report
    };
    list.unshift(entry);
    saveState({ errorReports: list.slice(0, 100) });
    return entry;
  }

  function getPendingReports() {
    return loadState().errorReports || [];
  }

  function clearReports() {
    saveState({ errorReports: [] });
  }

  window.MASAR_STORAGE = {
    KEYS,
    loadState,
    saveState,
    resetState,
    exportBackup,
    validateBackupObject,
    importBackup,
    saveReport,
    getPendingReports,
    clearReports
  };
})();
