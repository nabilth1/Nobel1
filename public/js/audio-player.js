"use strict";

/*
 * Rule Audio Player (HTML5 <audio> with Arabic Web Speech API fallback)
 * - Uses native HTML5 <audio> element when rule.audioUrl is provided.
 * - Falls back automatically to Arabic speechSynthesis with a gentle notice
 *   when no audioUrl is configured or if the audio file fails to load/play.
 * - Supports Play/Stop + Reading Speed (0.75x, 1x, 1.25x, 1.5x).
 * - Zero external paid TTS APIs.
 */
(function () {
  let activeStopFn = null;
  let activeHtmlAudio = null;

  function stopAll() {
    if (typeof activeStopFn === "function") {
      try { activeStopFn(); } catch (_e) {}
    }
    activeStopFn = null;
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
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    return (
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("ar")) ||
      null
    );
  }

  function mount(container, opts) {
    const options = opts || {};
    const audioUrl = String(options.audioUrl || "").trim();
    const hasCustomAudio = audioUrl.length > 0;
    const scriptText = sanitizeForSpeech(options.text || "");
    const label = options.label || "تسجيل صوتي لشرح القاعدة";

    let rate = 1;
    let isPlaying = false;
    let failedNative = false;

    const initialBadge = hasCustomAudio ? "تسجيل صوتي أصلي" : "قراءة بديلة";
    const initialStatus = hasCustomAudio ? "ملف صوتي جاهز للتشغيل" : "قراءة صوتية عربية تلقائية";
    const initialNote = hasCustomAudio
      ? ""
      : "لم يُرفق ملف صوتي مسجّل لهذه القاعدة بعد — تعمل القراءة الآلية العربية كبديل.";

    container.innerHTML = `
      <div class="ap-wrap">
        <div class="ap-bar" role="group" aria-label="${escapeAttr(label)}">
          <button type="button" class="ap-play-btn" data-ap-play aria-label="تشغيل أو إيقاف الشرح الصوتي">
            <span class="ap-icon" aria-hidden="true">▶</span>
            <span class="ap-play-txt">تشغيل الشرح</span>
          </button>
          <div class="ap-meta">
            <div class="ap-title-row">
              <span class="ap-title">شرح صوتي للقاعدة</span>
              <span class="ap-source-badge ${hasCustomAudio ? "is-native" : "is-fallback"}" data-ap-badge>${initialBadge}</span>
            </div>
            <span class="ap-status" data-ap-status>${initialStatus}</span>
          </div>
          <div class="ap-speed-wrap" aria-label="سرعة القراءة">
            <button type="button" class="ap-speed-btn" data-ap-speed="0.75">0.75×</button>
            <button type="button" class="ap-speed-btn is-active" data-ap-speed="1">1×</button>
            <button type="button" class="ap-speed-btn" data-ap-speed="1.25">1.25×</button>
            <button type="button" class="ap-speed-btn" data-ap-speed="1.5">1.5×</button>
          </div>
        </div>
        ${hasCustomAudio ? `<audio class="ap-html-audio" data-ap-audio preload="none" src="${escapeAttr(audioUrl)}"></audio>` : ""}
        <div class="ap-fallback-note" data-ap-note ${initialNote ? "" : "hidden"}>${initialNote}</div>
      </div>
    `;

    const playBtn = container.querySelector("[data-ap-play]");
    const iconEl = container.querySelector(".ap-icon");
    const txtEl = container.querySelector(".ap-play-txt");
    const statusEl = container.querySelector("[data-ap-status]");
    const badgeEl = container.querySelector("[data-ap-badge]");
    const noteEl = container.querySelector("[data-ap-note]");
    const audioEl = container.querySelector("[data-ap-audio]");

    function setPlayingState(playing, msg) {
      isPlaying = playing;
      playBtn.classList.toggle("is-playing", playing);
      iconEl.textContent = playing ? "■" : "▶";
      txtEl.textContent = playing ? "إيقاف" : "تشغيل الشرح";
      if (msg) statusEl.textContent = msg;
    }

    function showFallbackBadge(reasonText, isError) {
      if (badgeEl) {
        badgeEl.textContent = "قراءة بديلة";
        badgeEl.classList.remove("is-native");
        badgeEl.classList.add("is-fallback");
      }
      if (noteEl && reasonText) {
        noteEl.textContent = reasonText;
        noteEl.classList.toggle("is-warn", !!isError);
        noteEl.hidden = false;
      }
    }

    function stopSelf() {
      if (audioEl) {
        try {
          audioEl.pause();
          audioEl.currentTime = 0;
        } catch (_e) {}
      }
      if ("speechSynthesis" in window) {
        try { window.speechSynthesis.cancel(); } catch (_e) {}
      }
      const idleMsg = hasCustomAudio && !failedNative
        ? "ملف صوتي جاهز للتشغيل"
        : "جاهز للقراءة البديلة";
      setPlayingState(false, idleMsg);
    }

    if (audioEl) {
      audioEl.addEventListener("ended", () => {
        if (activeStopFn === stopSelf) activeStopFn = null;
        if (activeHtmlAudio === audioEl) activeHtmlAudio = null;
        setPlayingState(false, "انتهى التسجيل الصوتي");
      });
      audioEl.addEventListener("error", () => {
        if (!isPlaying) return;
        failedNative = true;
        showFallbackBadge("تعذّر تحميل الملف الصوتي — تم التحويل تلقائياً إلى القراءة الآلية العربية.", true);
        startSpeechFallback();
      });
    }

    function startPlayback() {
      stopAll();
      activeStopFn = stopSelf;

      if (audioEl && !failedNative) {
        audioEl.playbackRate = rate;
        activeHtmlAudio = audioEl;
        setPlayingState(true, `جاري تشغيل التسجيل (${rate}×)`);
        const playPromise = audioEl.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(() => {
            failedNative = true;
            if (activeHtmlAudio === audioEl) activeHtmlAudio = null;
            showFallbackBadge("تعذّر تشغيل الملف الصوتي — تم التحويل تلقائياً إلى القراءة الآلية العربية.", true);
            startSpeechFallback();
          });
        }
        return;
      }

      if (!hasCustomAudio) {
        showFallbackBadge("لم يُرفق ملف صوتي مسجّل لهذه القاعدة بعد — تعمل القراءة الآلية العربية كبديل.", false);
      }
      startSpeechFallback();
    }

    function startSpeechFallback() {
      if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
        setPlayingState(false, "المتصفح لا يدعم القراءة الصوتية التلقائية");
        return;
      }
      if (!scriptText) {
        setPlayingState(false, "لا يوجد نص صوتي لهذه القاعدة");
        return;
      }
      const utter = new SpeechSynthesisUtterance(scriptText);
      utter.lang = "ar-SA";
      utter.rate = rate;
      const arVoice = pickArabicVoice();
      if (arVoice) utter.voice = arVoice;

      utter.onstart = () => setPlayingState(true, `قراءة بديلة (${rate}×)`);
      utter.onend = () => {
        if (activeStopFn === stopSelf) activeStopFn = null;
        setPlayingState(false, "انتهت القراءة البديلة");
      };
      utter.onerror = () => {
        if (activeStopFn === stopSelf) activeStopFn = null;
        setPlayingState(false, "تعذّر تشغيل الصوت");
      };

      setPlayingState(true, `قراءة بديلة (${rate}×)`);
      window.speechSynthesis.speak(utter);
    }

    playBtn.onclick = () => {
      if (isPlaying) {
        stopSelf();
        activeStopFn = null;
      } else {
        startPlayback();
      }
    };

    container.querySelectorAll("[data-ap-speed]").forEach((btn) => {
      btn.onclick = () => {
        rate = Number(btn.getAttribute("data-ap-speed") || 1);
        container.querySelectorAll("[data-ap-speed]").forEach((b) => b.classList.toggle("is-active", b === btn));
        if (audioEl) audioEl.playbackRate = rate;
        if (isPlaying && (!audioEl || failedNative)) {
          startPlayback();
        } else if (isPlaying) {
          statusEl.textContent = `جاري تشغيل التسجيل (${rate}×)`;
        }
      };
    });
  }

  window.MASAR_AUDIO = {
    mount,
    stopAll,
    sanitizeForSpeech
  };
})();
