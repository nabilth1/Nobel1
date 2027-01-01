"use strict";

/*
 * Rule & Worked-Example Audio Player with:
 * - Exact `stepTimestamps` (seconds) sync when `audioUrl` is provided, falling back
 *   smoothly to proportional duration estimates if timestamps are absent.
 * - Automatic Arabic `speechSynthesis` fallback when `audioUrl` is empty or fails.
 * - "إعادة خطوة واحدة" button that replays ONLY the active/last step without restarting.
 * - Slim progress bar inside each card showing live % progress with zero extra text.
 * - Automatic stop on navigation, modal close, tab hide, and page unload.
 * - Persisted playback speed (0.75×, 1×, 1.25×, 1.5×) in localStorage across all rules/units.
 * - Quiet, non-cluttered fallback state (no repetitive multi-line boxes under every rule).
 * - Pulsing red active-step circle (`.is-audio-active`) cleared on stop/finish.
 * - Zero external paid TTS APIs.
 */
(function () {
  const SPEED_KEY = "masar_audio_speed";
  const VALID_SPEEDS = [0.75, 1, 1.25, 1.5];

  let activeStopFn = null;
  let activeHtmlAudio = null;
  let activeHighlightedEl = null;
  let activeProgressTimer = null;
  let sessionCounter = 0;
  let currentSessionId = 0;
  const mountedPlayers = new Set();

  function sanitizeSpeed(v) {
    const n = Number(v);
    return VALID_SPEEDS.includes(n) ? n : 1;
  }

  function getSavedSpeed() {
    try {
      if (typeof window !== "undefined" && window.MASAR_STORAGE && typeof window.MASAR_STORAGE.loadState === "function") {
        const s = window.MASAR_STORAGE.loadState();
        if (s && s.audioSpeed != null) return sanitizeSpeed(s.audioSpeed);
      }
      if (typeof localStorage !== "undefined") {
        const raw = localStorage.getItem(SPEED_KEY);
        if (raw != null && raw !== "") return sanitizeSpeed(raw);
      }
    } catch (_e) {}
    return 1;
  }

  function saveSpeed(val) {
    const safe = sanitizeSpeed(val);
    try {
      if (typeof window !== "undefined" && window.MASAR_STORAGE && typeof window.MASAR_STORAGE.saveState === "function") {
        window.MASAR_STORAGE.saveState({ audioSpeed: safe });
      } else if (typeof localStorage !== "undefined") {
        localStorage.setItem(SPEED_KEY, String(safe));
      }
    } catch (_e) {}
    // Keep speed chips visually synced across all mounted players on screen
    mountedPlayers.forEach((p) => {
      if (typeof p.syncSpeed === "function") p.syncSpeed(safe);
    });
    return safe;
  }

  function clearProgressTimer() {
    if (activeProgressTimer != null) {
      clearInterval(activeProgressTimer);
      activeProgressTimer = null;
    }
  }

  function clearStepHighlight() {
    if (activeHighlightedEl) {
      activeHighlightedEl.classList.remove("is-audio-active");
      activeHighlightedEl = null;
    }
    if (typeof document !== "undefined" && document.querySelectorAll) {
      document.querySelectorAll(".is-audio-active").forEach((el) => {
        el.classList.remove("is-audio-active");
      });
    }
  }

  function highlightStep(stepId) {
    clearStepHighlight();
    if (!stepId || typeof document === "undefined" || !document.querySelector) return;
    const el = document.querySelector(`[data-step-id="${stepId}"]`);
    if (!el) return;
    el.classList.add("is-audio-active");
    activeHighlightedEl = el;
    if (typeof el.scrollIntoView === "function") {
      try {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      } catch (_e) {
        try { el.scrollIntoView(); } catch (_e2) {}
      }
    }
  }

  function stopAll() {
    currentSessionId = ++sessionCounter;
    clearProgressTimer();
    if (typeof activeStopFn === "function") {
      const fn = activeStopFn;
      activeStopFn = null;
      try { fn(); } catch (_e) {}
    }
    if (activeHtmlAudio) {
      try {
        activeHtmlAudio.pause();
        activeHtmlAudio.currentTime = 0;
      } catch (_e) {}
      activeHtmlAudio = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (_e) {}
    }
    clearStepHighlight();
    // Ensure every mounted player resets visual progress & active button state cleanly
    mountedPlayers.forEach((p) => {
      if (typeof p.resetVisual === "function") p.resetVisual();
    });
  }

  function pruneDetachedPlayers() {
    mountedPlayers.forEach((p) => {
      if (p.el && typeof p.el.isConnected === "boolean" && !p.el.isConnected) {
        mountedPlayers.delete(p);
      }
    });
  }

  function sanitizeForSpeech(text) {
    return String(text || "")
      .replace(/\\\(|\\\)/g, " ")
      .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "$1 على $2")
      .replace(/\\sqrt\[3\]\{([^}]*)\}/g, "الجذر التكعيبي لـ $1")
      .replace(/\\cbrt\{([^}]*)\}/g, "الجذر التكعيبي لـ $1")
      .replace(/\\sqrt\{([^}]*)\}/g, "جذر $1")
      .replace(/\\abs\{([^}]*)\}/g, "القيمة المطلقة لـ $1")
      .replace(/\\lim_\{[^}]*\}/g, "نهاية")
      .replace(/\\int_\{[^}]*\}\^\{[^}]*\}/g, "تكامل")
      .replace(/\\text\{([^}]*)\}/g, "$1")
      .replace(/\\mathbb\{([A-Z])\}/g, "$1")
      .replace(/\\sin/g, "جيب")
      .replace(/\\cos/g, "جيب تمام")
      .replace(/\\tan/g, "ظل")
      .replace(/\\ln/g, "اللوغاريتم الطبيعي لـ")
      .replace(/\\log/g, "لوغاريتم")
      .replace(/\\det/g, "محدد")
      .replace(/\\pi|π/g, "باي")
      .replace(/∞/g, "ما لا نهاية")
      .replace(/≠/g, "لا يساوي")
      .replace(/≤/g, "أصغر أو يساوي")
      .replace(/≥/g, "أكبر أو يساوي")
      .replace(/∈/g, "ينتمي إلى")
      .replace(/∉/g, "لا ينتمي إلى")
      .replace(/⊂/g, "مجموعة جزئية من")
      .replace(/∪/g, "اتحاد")
      .replace(/∩/g, "تقاطع")
      .replace(/∅/g, "المجموعة الخالية")
      .replace(/⇒/g, "يؤدي إلى")
      .replace(/⇔/g, "يكافئ")
      .replace(/±/g, "موجب أو سالب")
      .replace(/×/g, "ضرب")
      .replace(/÷/g, "تقسيم")
      .replace(/−/g, "ناقص")
      .replace(/ℕ/g, "الأعداد الطبيعية")
      .replace(/ℤ/g, "الأعداد الصحيحة")
      .replace(/ℚ/g, "الأعداد العادية")
      .replace(/ℝ/g, "الأعداد الحقيقية")
      .replace(/𝕊/g, "الأعداد غير العادية")
      .replace(/°|\\circ/g, " درجة")
      .replace(/[\\{}^_]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function escapeAttr(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function pickArabicVoice() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    return voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("ar")) || null;
  }

  // Proportional end-ratios [0..1] when explicit stepTimestamps are absent
  function buildTimingWeights(segments) {
    const clean = (segments || []).map((seg) => Math.max(12, sanitizeForSpeech(seg.text).length));
    const total = clean.reduce((a, b) => a + b, 0) || 1;
    let acc = 0;
    return clean.map((len) => {
      acc += len / total;
      return acc;
    });
  }

  function isValidTimestamps(tsArr, count) {
    if (!Array.isArray(tsArr) || tsArr.length === 0 || count <= 0) return false;
    if (tsArr.length < count) return false;
    for (let i = 0; i < count; i++) {
      const n = Number(tsArr[i]);
      if (!Number.isFinite(n) || n < 0) return false;
      if (i > 0 && n < Number(tsArr[i - 1])) return false;
    }
    return true;
  }

  function resolveStepIndexAtTime(currentTime, duration, timingList, stepTimestamps) {
    const count = (timingList && timingList.length) || 0;
    if (count === 0) return 0;
    const t = Math.max(0, Number(currentTime || 0));

    if (isValidTimestamps(stepTimestamps, count)) {
      let active = 0;
      for (let i = 0; i < count; i++) {
        if (t >= Number(stepTimestamps[i])) active = i;
        else break;
      }
      return active;
    }

    if (duration && Number.isFinite(duration) && duration > 0) {
      const ratio = t / duration;
      const weights = buildTimingWeights(timingList);
      const found = weights.findIndex((w) => ratio <= w);
      return found >= 0 ? found : count - 1;
    }
    return 0;
  }

  function getStepBounds(stepIdx, duration, timingList, stepTimestamps) {
    const count = (timingList && timingList.length) || 0;
    const dur = duration && Number.isFinite(duration) && duration > 0 ? duration : null;
    if (isValidTimestamps(stepTimestamps, count)) {
      const startSec = Number(stepTimestamps[stepIdx] || 0);
      const endSec = stepIdx + 1 < count ? Number(stepTimestamps[stepIdx + 1]) : dur;
      return { startSec, endSec };
    }
    if (dur) {
      const weights = buildTimingWeights(timingList);
      const prevRatio = stepIdx === 0 ? 0 : weights[stepIdx - 1];
      const nextRatio = weights[stepIdx] || 1;
      return { startSec: prevRatio * dur, endSec: nextRatio * dur };
    }
    return { startSec: 0, endSec: null };
  }

  function clampPct(pct) {
    const n = Number(pct);
    if (!Number.isFinite(n)) return 0;
    return Math.min(100, Math.max(0, Math.round(n * 10) / 10));
  }

  function estimateSpeechMs(text, rate) {
    const len = Math.max(10, sanitizeForSpeech(text).length);
    return Math.max(1200, (len / 12.5) * 1000 / Math.max(0.5, Number(rate || 1)));
  }

  function computeOverallProgress(segIdx, segCount, segFraction) {
    if (!segCount || segCount <= 0) return 0;
    const clampedSeg = Math.min(1, Math.max(0, Number(segFraction || 0)));
    return clampPct(((segIdx + clampedSeg) / segCount) * 100);
  }

  // Plays a sequence of segments { stepId, text, audioUrl?, stepTimestamps?, subSteps?, label? }
  function runSegments(segments, opts) {
    const options = opts || {};
    const rate = sanitizeSpeed(options.rate || 1);
    const onState = options.onState || function () {};
    const onFallback = options.onFallback || function () {};
    const onStepActive = options.onStepActive || function () {};
    const onProgress = options.onProgress || function () {};
    const mySession = currentSessionId;
    const list = (segments || []).filter((s) => s && (sanitizeForSpeech(s.text) || s.audioUrl || (s.subSteps && s.subSteps.length)));

    if (!list.length) {
      onState(false, "لا يوجد نص صوتي");
      onProgress(0);
      clearStepHighlight();
      return null;
    }

    let idx = 0;
    let singleAudioEl = null;

    function isCancelled() {
      return mySession !== currentSessionId;
    }

    function playNextSegment() {
      if (isCancelled()) return;
      clearProgressTimer();
      if (idx >= list.length) {
        clearStepHighlight();
        onProgress(100);
        onState(false, "انتهى الشرح ✓");
        activeStopFn = null;
        return;
      }

      const seg = list[idx];
      const segUrl = String(seg.audioUrl || "").trim();
      const segLabel = seg.label || `مقطع ${idx + 1}`;
      const subSteps = Array.isArray(seg.subSteps) && seg.subSteps.length ? seg.subSteps : null;
      const timingList = subSteps || [{ stepId: seg.stepId, text: seg.text, label: segLabel }];
      const tsArr = seg.stepTimestamps || [];

      if (segUrl && typeof Audio !== "undefined") {
        const audioEl = new Audio(segUrl);
        singleAudioEl = audioEl;
        activeHtmlAudio = audioEl;
        audioEl.playbackRate = rate;

        let lastSubIdx = -1;
        const applySubAt = (curTime, dur) => {
          const si = resolveStepIndexAtTime(curTime, dur, timingList, tsArr);
          const segFrac = dur && Number.isFinite(dur) && dur > 0 ? curTime / dur : 0;
          onProgress(computeOverallProgress(idx, list.length, segFrac));
          if (si !== lastSubIdx) {
            lastSubIdx = si;
            const cur = timingList[si];
            highlightStep(cur.stepId || seg.stepId);
            onStepActive({
              stepId: cur.stepId || seg.stepId,
              text: cur.text || seg.text,
              label: cur.label || segLabel,
              audioUrl: segUrl,
              stepIndex: si,
              timingList,
              stepTimestamps: tsArr,
              duration: dur
            });
          }
        };

        audioEl.addEventListener("timeupdate", () => {
          if (isCancelled()) return;
          applySubAt(audioEl.currentTime, audioEl.duration);
        });
        audioEl.addEventListener("ended", () => {
          if (isCancelled()) return;
          if (activeHtmlAudio === audioEl) activeHtmlAudio = null;
          onProgress(computeOverallProgress(idx, list.length, 1));
          idx++;
          playNextSegment();
        });
        audioEl.addEventListener("error", () => {
          if (isCancelled()) return;
          if (activeHtmlAudio === audioEl) activeHtmlAudio = null;
          onFallback("تعذّر تحميل التسجيل — يعمل الصوت البديل.", true);
          speakSubStepsOrSegment(seg, timingList, () => {
            idx++;
            playNextSegment();
          });
        });

        onState(true, `تسجيل (${rate}×) · ${segLabel}`);
        applySubAt(0, audioEl.duration || null);
        const p = audioEl.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {
            if (isCancelled()) return;
            if (activeHtmlAudio === audioEl) activeHtmlAudio = null;
            onFallback("تعذّر تشغيل التسجيل — يعمل الصوت البديل.", true);
            speakSubStepsOrSegment(seg, timingList, () => {
              idx++;
              playNextSegment();
            });
          });
        }
        return;
      }

      speakSubStepsOrSegment(seg, timingList, () => {
        idx++;
        playNextSegment();
      });
    }

    function speakSubStepsOrSegment(seg, timingList, onDone) {
      let subIdx = 0;
      const weights = buildTimingWeights(timingList);

      function speakOne() {
        if (isCancelled()) return;
        clearProgressTimer();
        if (subIdx >= timingList.length) {
          onProgress(computeOverallProgress(idx, list.length, 1));
          onDone();
          return;
        }
        const cur = timingList[subIdx];
        const spoken = sanitizeForSpeech(cur.text || "");
        const stepId = cur.stepId || seg.stepId;
        const prevW = subIdx === 0 ? 0 : weights[subIdx - 1];
        const nextW = weights[subIdx] || 1;
        const spanW = Math.max(0.01, nextW - prevW);

        highlightStep(stepId);
        onProgress(computeOverallProgress(idx, list.length, prevW));
        onStepActive({
          stepId,
          text: cur.text || seg.text,
          label: cur.label || seg.label || "",
          audioUrl: "",
          stepIndex: subIdx,
          timingList,
          stepTimestamps: []
        });

        if (typeof window === "undefined" || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
          onState(false, "المتصفح لا يدعم الصوت التلقائي");
          onProgress(0);
          clearStepHighlight();
          activeStopFn = null;
          return;
        }
        if (!spoken) {
          subIdx++;
          speakOne();
          return;
        }

        const utter = new SpeechSynthesisUtterance(spoken);
        utter.lang = "ar-SA";
        utter.rate = rate;
        const arVoice = pickArabicVoice();
        if (arVoice) utter.voice = arVoice;

        const startTicker = () => {
          clearProgressTimer();
          const estMs = estimateSpeechMs(cur.text || "", rate);
          const startedAt = Date.now();
          activeProgressTimer = setInterval(() => {
            if (isCancelled()) {
              clearProgressTimer();
              return;
            }
            const localFrac = Math.min(0.96, (Date.now() - startedAt) / estMs);
            onProgress(computeOverallProgress(idx, list.length, prevW + spanW * localFrac));
          }, 120);
        };

        utter.onstart = () => {
          if (isCancelled()) return;
          highlightStep(stepId);
          startTicker();
          onState(true, `قراءة بديلة (${rate}×)${cur.label ? " · " + cur.label : ""}`);
        };
        utter.onend = () => {
          if (isCancelled()) return;
          clearProgressTimer();
          onProgress(computeOverallProgress(idx, list.length, nextW));
          subIdx++;
          speakOne();
        };
        utter.onerror = () => {
          if (isCancelled()) return;
          clearProgressTimer();
          clearStepHighlight();
          onProgress(0);
          onState(false, "تعذّر تشغيل الصوت");
          activeStopFn = null;
        };

        onState(true, `قراءة بديلة (${rate}×)${cur.label ? " · " + cur.label : ""}`);
        startTicker();
        window.speechSynthesis.speak(utter);
      }

      speakOne();
    }

    playNextSegment();

    return function cancelSingle() {
      clearProgressTimer();
      if (singleAudioEl) {
        try {
          singleAudioEl.pause();
          singleAudioEl.currentTime = 0;
        } catch (_e) {}
      }
      clearStepHighlight();
    };
  }

  // Replays ONLY one single step (using audioUrl slice if available, otherwise speechSynthesis)
  function runSingleStep(stepInfo, opts) {
    const options = opts || {};
    const rate = sanitizeSpeed(options.rate || 1);
    const onState = options.onState || function () {};
    const onFallback = options.onFallback || function () {};
    const onProgress = options.onProgress || function () {};
    const mySession = currentSessionId;
    if (!stepInfo || !stepInfo.stepId) {
      onState(false, "لا توجد خطوة محددة لإعادتها");
      onProgress(0);
      return null;
    }

    const isCancelled = () => mySession !== currentSessionId;
    highlightStep(stepInfo.stepId);
    onProgress(0);

    const url = String(stepInfo.audioUrl || "").trim();
    if (url && typeof Audio !== "undefined" && Array.isArray(stepInfo.timingList) && stepInfo.timingList.length) {
      const audioEl = new Audio(url);
      activeHtmlAudio = audioEl;
      audioEl.playbackRate = rate;

      let bounds = getStepBounds(stepInfo.stepIndex || 0, stepInfo.duration || null, stepInfo.timingList, stepInfo.stepTimestamps);
      const startSlice = () => {
        if (isCancelled()) return;
        bounds = getStepBounds(stepInfo.stepIndex || 0, audioEl.duration || null, stepInfo.timingList, stepInfo.stepTimestamps);
        try { audioEl.currentTime = Math.max(0, bounds.startSec || 0); } catch (_e) {}
        audioEl.play().catch(() => {
          if (isCancelled()) return;
          onFallback("تعذّر إعادة المقطع — يعمل الصوت البديل.", true);
          speakSingle();
        });
      };

      audioEl.addEventListener("loadedmetadata", startSlice, { once: true });
      audioEl.addEventListener("timeupdate", () => {
        if (isCancelled()) return;
        const startS = Number(bounds.startSec || 0);
        const endS = bounds.endSec != null ? Number(bounds.endSec) : Number(audioEl.duration || 0);
        const span = endS - startS;
        if (span > 0) {
          onProgress(clampPct(((audioEl.currentTime - startS) / span) * 100));
        }
        if (bounds.endSec != null && audioEl.currentTime >= bounds.endSec) {
          audioEl.pause();
          if (activeHtmlAudio === audioEl) activeHtmlAudio = null;
          clearStepHighlight();
          onProgress(100);
          onState(false, "أُعيدت الخطوة ✓");
          activeStopFn = null;
        }
      });
      audioEl.addEventListener("ended", () => {
        if (isCancelled()) return;
        if (activeHtmlAudio === audioEl) activeHtmlAudio = null;
        clearStepHighlight();
        onProgress(100);
        onState(false, "أُعيدت الخطوة ✓");
        activeStopFn = null;
      });
      audioEl.addEventListener("error", () => {
        if (isCancelled()) return;
        onFallback("تعذّر إعادة المقطع — يعمل الصوت البديل.", true);
        speakSingle();
      });

      onState(true, `إعادة الخطوة (${rate}×)`);
      if (audioEl.readyState >= 1) startSlice();
      return () => {
        try { audioEl.pause(); } catch (_e) {}
        clearStepHighlight();
      };
    }

    function speakSingle() {
      const spoken = sanitizeForSpeech(stepInfo.text || "");
      if (typeof window === "undefined" || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined" || !spoken) {
        onState(false, "تعذّر إعادة الخطوة صوتياً");
        onProgress(0);
        clearStepHighlight();
        activeStopFn = null;
        return;
      }
      const utter = new SpeechSynthesisUtterance(spoken);
      utter.lang = "ar-SA";
      utter.rate = rate;
      const arVoice = pickArabicVoice();
      if (arVoice) utter.voice = arVoice;

      const startTicker = () => {
        clearProgressTimer();
        const estMs = estimateSpeechMs(stepInfo.text || "", rate);
        const startedAt = Date.now();
        activeProgressTimer = setInterval(() => {
          if (isCancelled()) {
            clearProgressTimer();
            return;
          }
          onProgress(clampPct(Math.min(96, ((Date.now() - startedAt) / estMs) * 100)));
        }, 120);
      };

      utter.onstart = () => {
        if (isCancelled()) return;
        highlightStep(stepInfo.stepId);
        startTicker();
        onState(true, `إعادة الخطوة (${rate}×)${stepInfo.label ? " · " + stepInfo.label : ""}`);
      };
      utter.onend = () => {
        if (isCancelled()) return;
        clearProgressTimer();
        onProgress(100);
        clearStepHighlight();
        onState(false, "أُعيدت الخطوة ✓");
        activeStopFn = null;
      };
      utter.onerror = () => {
        if (isCancelled()) return;
        clearProgressTimer();
        onProgress(0);
        clearStepHighlight();
        onState(false, "تعذّر تشغيل الصوت");
        activeStopFn = null;
      };
      onState(true, `إعادة الخطوة (${rate}×)`);
      startTicker();
      window.speechSynthesis.speak(utter);
    }

    speakSingle();
    return () => {
      clearProgressTimer();
      clearStepHighlight();
    };
  }

  function mount(container, opts) {
    if (!container) return;
    pruneDetachedPlayers();
    const options = opts || {};
    const title = options.title || "شرح صوتي للقاعدة";
    const playLabel = options.playLabel || "تشغيل الشرح";
    const label = options.label || title;
    const isFull = !!options.isFull;
    const isCompact = !!options.compact;

    const segments = Array.isArray(options.segments) && options.segments.length
      ? options.segments
      : [{
          stepId: options.stepId || "",
          audioUrl: String(options.audioUrl || "").trim(),
          stepTimestamps: Array.isArray(options.stepTimestamps) ? options.stepTimestamps : [],
          text: options.text || "",
          label: options.segmentLabel || ""
        }];

    const firstSeg = segments[0];
    const firstSub = firstSeg && Array.isArray(firstSeg.subSteps) && firstSeg.subSteps[0];
    let lastActiveStep = firstSeg
      ? {
          stepId: firstSub ? firstSub.stepId : firstSeg.stepId,
          text: firstSub ? firstSub.text : firstSeg.text,
          label: firstSub ? firstSub.label : (firstSeg.label || ""),
          audioUrl: firstSeg.audioUrl || "",
          stepIndex: 0,
          timingList: firstSeg.subSteps || [{ stepId: firstSeg.stepId, text: firstSeg.text, label: firstSeg.label }],
          stepTimestamps: firstSeg.stepTimestamps || []
        }
      : null;

    const hasAnyNativeUrl = segments.some((s) => String(s.audioUrl || "").trim().length > 0);
    const hasAllNativeUrls = segments.every((s) => String(s.audioUrl || "").trim().length > 0);

    let rate = getSavedSpeed();
    let isPlaying = false;

    const initialBadge = hasAllNativeUrls
      ? "تسجيل أصلي"
      : hasAnyNativeUrl
        ? "تسجيل + بديل"
        : "قراءة بديلة";
    const initialStatus = hasAllNativeUrls
      ? "ملف صوتي جاهز"
      : "متزامن مع الخطوات";

    const speedButtonsHtml = VALID_SPEEDS.map((spd) => {
      const isAct = spd === rate;
      return `<button type="button" class="ap-speed-btn${isAct ? " is-active" : ""}" data-ap-speed="${spd}" aria-pressed="${isAct ? "true" : "false"}">${spd}×</button>`;
    }).join("");

    container.innerHTML = `
      <div class="ap-wrap ${isFull ? "is-full-seq" : ""} ${isCompact ? "is-compact" : ""}">
        <div class="ap-bar" role="group" aria-label="${escapeAttr(label)}">
          <div class="ap-btns-group">
            <button type="button" class="ap-play-btn ${isFull ? "is-full-btn" : ""}" data-ap-play aria-label="${escapeAttr(playLabel)}">
              <span class="ap-icon" aria-hidden="true">▶</span>
              <span class="ap-play-txt">${escapeAttr(playLabel)}</span>
            </button>
            <button type="button" class="ap-replay-btn" data-ap-replay-step aria-label="إعادة خطوة واحدة" title="إعادة الخطوة النشطة فقط">
              <span aria-hidden="true">↻</span>
              <span>إعادة الخطوة</span>
            </button>
          </div>
          <div class="ap-meta">
            <div class="ap-title-row">
              <span class="ap-title">${escapeAttr(title)}</span>
              <span class="ap-source-badge ${hasAllNativeUrls ? "is-native" : "is-fallback"}" data-ap-badge>${initialBadge}</span>
            </div>
            <span class="ap-status" data-ap-status>${initialStatus}</span>
          </div>
          <div class="ap-speed-wrap" aria-label="سرعة القراءة">
            ${speedButtonsHtml}
          </div>
        </div>
        <div class="ap-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="نسبة التقدّم الصوتي">
          <div class="ap-progress-fill" data-ap-progress></div>
        </div>
        <div class="ap-fallback-note" data-ap-note hidden></div>
      </div>
    `;

    const playBtn = container.querySelector("[data-ap-play]");
    const replayBtn = container.querySelector("[data-ap-replay-step]");
    const iconEl = container.querySelector(".ap-icon");
    const txtEl = container.querySelector(".ap-play-txt");
    const statusEl = container.querySelector("[data-ap-status]");
    const badgeEl = container.querySelector("[data-ap-badge]");
    const noteEl = container.querySelector("[data-ap-note]");
    const progressEl = container.querySelector("[data-ap-progress]");
    const progressTrack = container.querySelector(".ap-progress-track");

    function setProgress(pct, isStepReplay) {
      const val = clampPct(pct);
      if (progressEl && progressEl.style) {
        progressEl.style.width = `${val}%`;
        progressEl.classList.toggle("is-step-mode", !!isStepReplay && val > 0);
      }
      if (progressTrack && typeof progressTrack.setAttribute === "function") {
        progressTrack.setAttribute("aria-valuenow", String(Math.round(val)));
      }
    }

    function setPlayingState(playing, msg) {
      isPlaying = playing;
      if (playBtn) playBtn.classList.toggle("is-playing", playing);
      if (iconEl) iconEl.textContent = playing ? "■" : "▶";
      if (txtEl) txtEl.textContent = playing ? "إيقاف" : playLabel;
      if (msg && statusEl) statusEl.textContent = msg;
    }

    function showErrorFallbackNote(msg) {
      if (badgeEl) {
        badgeEl.textContent = "قراءة بديلة";
        badgeEl.classList.remove("is-native");
        badgeEl.classList.add("is-fallback");
      }
      if (noteEl && msg) {
        noteEl.textContent = msg;
        noteEl.classList.add("is-warn");
        noteEl.hidden = false;
      }
    }

    function syncSpeed(newRate) {
      rate = sanitizeSpeed(newRate);
      container.querySelectorAll("[data-ap-speed]").forEach((b) => {
        const active = Number(b.getAttribute("data-ap-speed")) === rate;
        b.classList.toggle("is-active", active);
        if (typeof b.setAttribute === "function") b.setAttribute("aria-pressed", active ? "true" : "false");
      });
    }

    const playerHandle = {
      el: container,
      syncSpeed,
      resetVisual: () => {
        if (isPlaying) {
          setPlayingState(false, hasAllNativeUrls ? "جاهز للتشغيل" : "متزامن مع الخطوات");
        }
        setProgress(0, false);
      }
    };
    mountedPlayers.add(playerHandle);

    function startSequence() {
      stopAll();
      setProgress(0, false);
      let localCancel = null;
      activeStopFn = () => {
        if (typeof localCancel === "function") localCancel();
        setPlayingState(false, hasAllNativeUrls ? "جاهز للتشغيل" : "جاهز");
        setProgress(0, false);
      };
      localCancel = runSegments(segments, {
        rate,
        onState: (playing, msg) => setPlayingState(playing, msg),
        onFallback: (msg, isWarn) => { if (isWarn) showErrorFallbackNote(msg); },
        onStepActive: (info) => { lastActiveStep = info; },
        onProgress: (pct) => setProgress(pct, false)
      });
    }

    function startReplayStep() {
      if (!lastActiveStep) {
        if (statusEl) statusEl.textContent = "ابدأ الشرح أولاً لاختيار خطوة";
        return;
      }
      const target = { ...lastActiveStep };
      stopAll();
      setProgress(0, true);
      let localCancel = null;
      activeStopFn = () => {
        if (typeof localCancel === "function") localCancel();
        setPlayingState(false, "جاهز");
        setProgress(0, false);
      };
      localCancel = runSingleStep(target, {
        rate,
        onState: (playing, msg) => setPlayingState(playing, msg),
        onFallback: (msg) => showErrorFallbackNote(msg),
        onProgress: (pct) => setProgress(pct, true)
      });
    }

    if (playBtn) {
      playBtn.onclick = () => {
        if (isPlaying) stopAll();
        else startSequence();
      };
    }

    if (replayBtn) {
      replayBtn.onclick = startReplayStep;
    }

    container.querySelectorAll("[data-ap-speed]").forEach((btn) => {
      btn.onclick = () => {
        const chosen = saveSpeed(btn.getAttribute("data-ap-speed") || 1);
        rate = chosen;
        if (isPlaying) startSequence();
      };
    });
  }

  // Automatic stop when switching browser tab, hiding page, or navigating away
  if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopAll();
    });
  }
  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("pagehide", stopAll);
    window.addEventListener("beforeunload", stopAll);
  }

  window.MASAR_AUDIO = {
    SPEED_KEY,
    VALID_SPEEDS,
    getSavedSpeed,
    saveSpeed,
    mount,
    stopAll,
    highlightStep,
    clearStepHighlight,
    sanitizeForSpeech,
    buildTimingWeights,
    resolveStepIndexAtTime,
    getStepBounds,
    computeOverallProgress,
    isValidTimestamps
  };
})();
