"use strict";

/*
 * Rule Audio Player (HTML5 <audio> with Arabic Web Speech API fallback)
 * Supports Play/Pause/Stop + Reading Speed (0.75x, 1x, 1.25x, 1.5x).
 * Zero external paid TTS APIs.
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
    const audioUrl = options.audioUrl || "";
    const scriptText = sanitizeForSpeech(options.text || "");
    const label = options.label || "تسجيل صوتي لشرح القاعدة";

    let rate = 1;
    let isPlaying = false;
    let audioEl = null;

    container.innerHTML = `
      <div class="ap-bar" role="group" aria-label="${label}">
        <button type="button" class="ap-play-btn" data-ap-play aria-label="تشغيل أو إيقاف الشرح الصوتي">
          <span class="ap-icon" aria-hidden="true">▶</span>
          <span class="ap-play-txt">تشغيل الشرح</span>
        </button>
        <div class="ap-meta">
          <span class="ap-title">شرح صوتي للقاعدة</span>
          <span class="ap-status" data-ap-status>${audioUrl ? "ملف صوتي جاهز" : "قراءة صوتية عربية"}</span>
        </div>
        <div class="ap-speed-wrap" aria-label="سرعة القراءة">
          <button type="button" class="ap-speed-btn" data-ap-speed="0.75">0.75×</button>
          <button type="button" class="ap-speed-btn is-active" data-ap-speed="1">1×</button>
          <button type="button" class="ap-speed-btn" data-ap-speed="1.25">1.25×</button>
          <button type="button" class="ap-speed-btn" data-ap-speed="1.5">1.5×</button>
        </div>
      </div>
    `;

    const playBtn = container.querySelector("[data-ap-play]");
    const iconEl = container.querySelector(".ap-icon");
    const txtEl = container.querySelector(".ap-play-txt");
    const statusEl = container.querySelector("[data-ap-status]");

    function setPlayingState(playing, msg) {
      isPlaying = playing;
      playBtn.classList.toggle("is-playing", playing);
      iconEl.textContent = playing ? "■" : "▶";
      txtEl.textContent = playing ? "إيقاف" : "تشغيل الشرح";
      if (msg) statusEl.textContent = msg;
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
      setPlayingState(false, audioUrl ? "ملف صوتي جاهز" : "جاهز للتشغيل");
    }

    function startPlayback() {
      stopAll();
      activeStopFn = stopSelf;

      if (audioUrl) {
        if (!audioEl) {
          audioEl = new Audio(audioUrl);
          audioEl.onended = () => {
            if (activeStopFn === stopSelf) activeStopFn = null;
            setPlayingState(false, "انتهى التسجيل");
          };
          audioEl.onerror = () => {
            startSpeechFallback();
          };
        }
        audioEl.playbackRate = rate;
        activeHtmlAudio = audioEl;
        setPlayingState(true, `جاري التشغيل (${rate}×)`);
        audioEl.play().catch(() => startSpeechFallback());
        return;
      }
      startSpeechFallback();
    }

    function startSpeechFallback() {
      if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
        setPlayingState(false, "المتصفح لا يدعم القراءة الصوتية");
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

      utter.onstart = () => setPlayingState(true, `جاري القراءة (${rate}×)`);
      utter.onend = () => {
        if (activeStopFn === stopSelf) activeStopFn = null;
        setPlayingState(false, "انتهت القراءة");
      };
      utter.onerror = () => {
        if (activeStopFn === stopSelf) activeStopFn = null;
        setPlayingState(false, "تعذّر تشغيل الصوت");
      };

      setPlayingState(true, `جاري القراءة (${rate}×)`);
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
        if (isPlaying && !audioUrl) {
          startPlayback();
        } else if (isPlaying) {
          statusEl.textContent = `جاري التشغيل (${rate}×)`;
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
