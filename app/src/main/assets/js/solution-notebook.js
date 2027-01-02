"use strict";

/*
 * Step-by-Step Solution Notebook ("دفتر الحل خطوة بخطوة")
 * - Mounts under every worked example (Foundation) and every training exercise (Training).
 * - Separate Step 1, Step 2, Step 3 rows (+ Add step / Clear row).
 * - Quick math symbol chips inserting directly at the focused step input caret.
 * - "تحقق من الخطوة" compares student's work against the hint/step keywords ONLY
 *   without ever revealing the final answer ahead of time.
 * - Toggleable touch <canvas> pad ("رسم بالقلم/الإصبع") for equations & fractions on mobile.
 * - Auto-saves text steps & compact canvas drawing in localStorage via MASAR_STORAGE.
 * - ZERO tables, ZERO comparisons, ZERO purple.
 */
(function () {
  const MAX_DRAWING_BYTES = 180000; // safe quota guard per notebook entry
  const SYMBOLS = ["²", "³", "√", "Δ", "±", "÷", "×", "=", "≠", ">", "<", "ln", "log", "( )", "x", "y", "+", "−", "/", "π"];
  const STOP_WORDS = new Set([
    "في", "من", "على", "إلى", "عن", "أو", "ثم", "مع", "هو", "هي", "أن", "لا", "ما", "كل",
    "هذا", "هذه", "ذلك", "التي", "الذي", "نحسب", "نأخذ", "نضع", "نجد", "نكتب", "نحصل",
    "إذن", "عند", "بعد", "قبل", "بين", "حتى", "إذا", "كان", "تكون", "يكون", "أولاً", "ثانياً", "ثالثاً",
    "الخطوة", "الناتج", "النهائي", "القيمة", "العبارة", "المعادلة", "الحل", "الحد"
  ]);

  function loadAll() {
    try {
      if (window.MASAR_STORAGE && typeof window.MASAR_STORAGE.loadState === "function") {
        const nb = window.MASAR_STORAGE.loadState().notebooks;
        if (nb && typeof nb === "object" && !Array.isArray(nb)) return nb;
      }
      const raw = localStorage.getItem("masar_solution_notebooks");
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (_e) {
      return {};
    }
  }

  function saveEntry(key, entry) {
    try {
      const all = loadAll();
      all[key] = { ...entry, updatedAt: Date.now() };
      if (window.MASAR_STORAGE && typeof window.MASAR_STORAGE.saveState === "function") {
        window.MASAR_STORAGE.saveState({ notebooks: all });
      } else {
        localStorage.setItem("masar_solution_notebooks", JSON.stringify(all));
      }
      return true;
    } catch (_e) {
      // If quota is tight, retry saving text steps without the PNG drawing
      try {
        const all = loadAll();
        all[key] = { steps: entry.steps || [], drawing: "", updatedAt: Date.now() };
        if (window.MASAR_STORAGE && typeof window.MASAR_STORAGE.saveState === "function") {
          window.MASAR_STORAGE.saveState({ notebooks: all });
        } else {
          localStorage.setItem("masar_solution_notebooks", JSON.stringify(all));
        }
      } catch (_e2) {}
      return false;
    }
  }

  const ARABIC_DIGIT_MAP = {
    "٠": "0", "١": "1", "٢": "2", "٣": "3", "٤": "4",
    "٥": "5", "٦": "6", "٧": "7", "٨": "8", "٩": "9",
    "۰": "0", "۱": "1", "۲": "2", "۳": "3", "۴": "4",
    "۵": "5", "۶": "6", "۷": "7", "۸": "8", "۹": "9"
  };

  function normalizeMathInput(raw) {
    if (window.MASAR_EVAL && typeof window.MASAR_EVAL.normalizeArabicInput === "function") {
      return window.MASAR_EVAL.normalizeArabicInput(raw);
    }
    return String(raw == null ? "" : raw)
      .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, "")
      .replace(/[٠-٩۰-۹]/g, (d) => ARABIC_DIGIT_MAP[d] || d)
      .replace(/(\d)٬(\d)/g, "$1$2")
      .replace(/٫/g, ".")
      .replace(/[−–—﹘﹣]/g, "-")
      .replace(/[×·∗∙]/g, "*")
      .replace(/[÷⁄∕]/g, "/")
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalizeText(s) {
    return normalizeMathInput(s)
      .toLowerCase()
      .replace(/[\\{}()\[\]]/g, " ")
      .replace(/²/g, "^2")
      .replace(/³/g, "^3")
      .replace(/\s+/g, " ")
      .trim();
  }

  function extractMathTokens(str) {
    const clean = normalizeText(str);
    const out = new Set();
    const nums = clean.match(/\d+(?:\.\d+)?/g) || [];
    nums.forEach((n) => out.add(n));
    const vars = clean.match(/[a-zΔπ]|ln|log|sin|cos|tan|sqrt/g) || [];
    vars.forEach((v) => out.add(v));
    const words = clean.match(/[\u0600-\u06FF]{3,}/g) || [];
    words.forEach((w) => {
      if (!STOP_WORDS.has(w)) out.add(w);
    });
    return Array.from(out);
  }

  // Compares a student's step attempt against the hint/clue ONLY — NEVER leaks the final answer!
  function checkStepAgainstHint(userText, stepHintText, stepRefFormula) {
    const raw = normalizeMathInput(userText);
    if (!raw) {
      return {
        status: "empty",
        message: "اكتب محاولتك لهذه الخطوة أولاً، أو استخدم «رسم بالقلم/الإصبع» لتدوين حلك."
      };
    }

    const hintCombined = normalizeMathInput(`${stepHintText || ""} ${stepRefFormula || ""}`);
    if (!hintCombined) {
      return {
        status: "ok",
        message: "تم حفظ خطوتك بنجاح. قارنها بالتلميح وتابع للخطوة التالية."
      };
    }

    // Try algebraic equivalence safely if user wrote an expression containing math & ref formula exists
    if (
      stepRefFormula &&
      window.MASAR_EVAL &&
      typeof window.MASAR_EVAL.checkEquivalence === "function" &&
      !/[\u0600-\u06FF]/.test(raw) &&
      /[0-9a-zA-Z]/.test(raw) &&
      !stepRefFormula.includes(",")
    ) {
      try {
        const cleanRef = String(stepRefFormula).replace(/\\\(|\)|\\\)/g, "").trim();
        const rhsUser = raw.includes("=") ? raw.split("=").pop().trim() : raw;
        const rhsRef = cleanRef.includes("=") ? cleanRef.split("=").pop().trim() : cleanRef;
        if (rhsUser && rhsRef && !/[\u0600-\u06FF\\]/.test(rhsRef)) {
          const eq = window.MASAR_EVAL.checkEquivalence(rhsUser, rhsRef, {});
          if (eq && eq.ok) {
            return {
              status: "ok",
              message: "✓ خطوة صحيحة وموفّقة! يمكنك الانتقال الآن للخطوة التالية."
            };
          }
        }
      } catch (_e) {}
    }

    const userTokens = extractMathTokens(raw);
    const hintTokens = extractMathTokens(hintCombined);
    const overlap = hintTokens.filter((t) => userTokens.includes(t));
    const ratio = hintTokens.length ? overlap.length / Math.min(4, hintTokens.length) : 0;

    if (ratio >= 0.5 || overlap.length >= 2) {
      return {
        status: "ok",
        message: "✓ اتجاه صحيح جداً! محاولتك متسقة مع فكرة هذه الخطوة."
      };
    }

    if (overlap.length >= 1) {
      return {
        status: "close",
        message: "قريب من الصواب — راجع الإشارات أو المعاملات، واستعن بالتلميح لإكمال الخطوة."
      };
    }

    const shortHint = String(stepHintText || "")
      .replace(/\\\(|\\\)/g, "")
      .trim()
      .slice(0, 72);
    return {
      status: "close",
      message: shortHint
        ? `تلميح سريع لهذه الخطوة: ${shortHint}${stepHintText.length > 72 ? "…" : ""}`
        : "راجع القاعدة الأساسية وأعد كتابة هذه الخطوة بوضوح."
    };
  }

  function escapeAttr(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function countSaved(entry) {
    if (!entry) return 0;
    const filledSteps = (entry.steps || []).filter((s) => s && String(s.text || "").trim().length > 0).length;
    return filledSteps + (entry.drawing ? 1 : 0);
  }

  function mount(container, opts) {
    if (!container) return;
    const options = opts || {};
    const nbKey = String(options.key || "default");
    const stepHints = Array.isArray(options.stepHints) ? options.stepHints : [];
    const stepFormulas = Array.isArray(options.stepFormulas) ? options.stepFormulas : [];
    const generalHint = options.generalHint || "";
    const title = options.title || "دفتر الحل خطوة بخطوة";
    const eqText = String(options.equation || "").replace(/\\\(|\\\)/g, "").trim();
    const tex = typeof window !== "undefined" ? window.MASAR_TEX : null;
    const eqHtml = eqText
      ? `<div class="snb-eq-context" aria-label="المعادلة المرجعية">
          <span class="snb-eq-lbl">المعادلة:</span>
          <span class="snb-eq-math">${tex && typeof tex.renderInlineMath === "function" ? tex.renderInlineMath(eqText) : escapeAttr(eqText)}</span>
        </div>`
      : "";

    const all = loadAll();
    const existing = all[nbKey] || {};
    const defaultSteps = [
      { text: "", status: "" },
      { text: "", status: "" },
      { text: "", status: "" }
    ];
    let data = {
      steps: Array.isArray(existing.steps) && existing.steps.length >= 3
        ? existing.steps.map((s) => ({ text: String((s && s.text) || ""), status: String((s && s.status) || "") }))
        : defaultSteps.map((d, i) => ({
            text: existing.steps && existing.steps[i] ? String(existing.steps[i].text || "") : "",
            status: existing.steps && existing.steps[i] ? String(existing.steps[i].status || "") : ""
          })),
      drawing: typeof existing.drawing === "string" ? existing.drawing : ""
    };

    let isOpen = false;
    let drawOpen = false;
    let focusedIdx = 0;
    let tool = "pen";
    let showGrid = true;
    let strokes = [];
    let currentStroke = null;
    let isDrawing = false;
    let savedBgImg = null;

    if (data.drawing && typeof Image !== "undefined") {
      const img = new Image();
      img.onload = () => {
        savedBgImg = img;
        if (drawOpen) redrawCanvas();
      };
      img.src = data.drawing;
    }

    const savedCount = countSaved(data);
    container.innerHTML = `
      <div class="snb-wrap" data-snb-key="${escapeAttr(nbKey)}">
        <button type="button" class="snb-toggle-btn" data-snb-toggle aria-expanded="false">
          <span class="snb-toggle-main">
            <span aria-hidden="true">✎</span>
            <span>${escapeAttr(title)}</span>
          </span>
          <span class="snb-badge" data-snb-badge ${savedCount ? "" : "hidden"}>${savedCount ? savedCount + " محفوظ" : ""}</span>
        </button>
        <div class="snb-panel" data-snb-panel hidden>
          ${eqHtml}
          <div class="snb-symbols" role="toolbar" aria-label="رموز رياضية سريعة">
            ${SYMBOLS.map((sym) => `<button type="button" class="snb-sym-btn${sym === "( )" ? " is-wide" : ""}" data-snb-sym="${escapeAttr(sym)}" title="إدراج ${escapeAttr(sym)}">${escapeAttr(sym)}</button>`).join("")}
          </div>
          <div class="snb-steps-list" data-snb-steps></div>
          <div class="snb-actions-row">
            <button type="button" class="snb-action-btn" data-snb-add>+ إضافة خطوة</button>
            <button type="button" class="snb-action-btn is-draw-btn" data-snb-draw-toggle aria-expanded="false">
              <span aria-hidden="true">✍</span>
              <span>رسم بالقلم/الإصبع</span>
            </button>
            <span class="snb-save-indicator" data-snb-save-ind>محفوظ تلقائياً</span>
          </div>
          <div class="snb-canvas-wrap" data-snb-canvas-wrap hidden>
            <div class="snb-canvas-toolbar">
              <button type="button" class="sp-btn is-active" data-snb-tool="pen">قلم</button>
              <button type="button" class="sp-btn" data-snb-tool="eraser">ممحاة</button>
              <button type="button" class="sp-btn" data-snb-tool="undo">تراجع</button>
              <button type="button" class="sp-btn is-active" data-snb-tool="grid">شبكة</button>
              <button type="button" class="sp-btn sp-btn-danger" data-snb-tool="clear">مسح الرسم</button>
            </div>
            <canvas class="snb-canvas" aria-label="مساحة رسم المعادلات والكسور بالقلم أو الإصبع"></canvas>
          </div>
        </div>
      </div>
    `;

    const toggleBtn = container.querySelector("[data-snb-toggle]");
    const badgeEl = container.querySelector("[data-snb-badge]");
    const panelEl = container.querySelector("[data-snb-panel]");
    const stepsEl = container.querySelector("[data-snb-steps]");
    const addBtn = container.querySelector("[data-snb-add]");
    const drawToggleBtn = container.querySelector("[data-snb-draw-toggle]");
    const saveIndEl = container.querySelector("[data-snb-save-ind]");
    const canvasWrap = container.querySelector("[data-snb-canvas-wrap]");
    const canvas = container.querySelector(".snb-canvas");
    const ctx = canvas && typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;

    function refreshBadge() {
      const c = countSaved(data);
      if (badgeEl) {
        badgeEl.textContent = c ? `${c} محفوظ` : "";
        badgeEl.hidden = c === 0;
      }
      if (saveIndEl) {
        saveIndEl.textContent = "تم الحفظ ✓";
      }
    }

    function persist() {
      saveEntry(nbKey, data);
      refreshBadge();
    }

    function renderSteps() {
      if (!stepsEl) return;
      stepsEl.innerHTML = data.steps
        .map((stp, i) => {
          const canDelete = data.steps.length > 3;
          return `
            <div class="snb-step-row${i === focusedIdx ? " is-focused" : ""}" data-snb-row="${i}">
              <div class="snb-step-top">
                <label class="snb-step-lbl" for="${escapeAttr(nbKey)}-s-${i}">الخطوة ${i + 1}</label>
                <div class="snb-row-btns">
                  <button type="button" class="snb-check-btn" data-snb-check="${i}">تحقق من الخطوة</button>
                  ${canDelete ? `<button type="button" class="snb-del-btn" data-snb-del="${i}" aria-label="حذف الخطوة ${i + 1}">✕</button>` : ""}
                </div>
              </div>
              <input
                type="text"
                id="${escapeAttr(nbKey)}-s-${i}"
                class="snb-input"
                data-snb-input="${i}"
                dir="auto"
                placeholder="اكتب الخطوة ${i + 1} أو استخدم الرموز أعلاه…"
                value="${escapeAttr(stp.text)}"
              />
              <div class="snb-feedback" data-snb-fb="${i}" hidden></div>
            </div>
          `;
        })
        .join("");

      stepsEl.querySelectorAll("[data-snb-input]").forEach((inp) => {
        const idx = Number(inp.getAttribute("data-snb-input"));
        inp.addEventListener("focus", () => {
          focusedIdx = idx;
          stepsEl.querySelectorAll(".snb-step-row").forEach((row) => {
            row.classList.toggle("is-focused", Number(row.getAttribute("data-snb-row")) === idx);
          });
        });
        inp.addEventListener("input", () => {
          data.steps[idx].text = inp.value;
          persist();
        });
      });

      stepsEl.querySelectorAll("[data-snb-check]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-snb-check"));
          const hint = stepHints[idx] || generalHint || "";
          const refF = stepFormulas[idx] || "";
          const res = checkStepAgainstHint(data.steps[idx].text, hint, refF);
          data.steps[idx].status = res.status;
          persist();
          const fb = stepsEl.querySelector(`[data-snb-fb="${idx}"]`);
          if (fb) {
            fb.textContent = res.message;
            fb.className = "snb-feedback is-" + res.status;
            fb.hidden = false;
          }
        });
      });

      stepsEl.querySelectorAll("[data-snb-del]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-snb-del"));
          data.steps.splice(idx, 1);
          if (focusedIdx >= data.steps.length) focusedIdx = Math.max(0, data.steps.length - 1);
          persist();
          renderSteps();
        });
      });
    }

    // Insert quick math symbol directly at caret of focused step input without losing focus
    container.querySelectorAll("[data-snb-sym]").forEach((symBtn) => {
      symBtn.addEventListener("mousedown", (e) => {
        e.preventDefault(); // preserve mobile/desktop caret selection inside active input
      });
      symBtn.addEventListener("click", () => {
        const rawSym = symBtn.getAttribute("data-snb-sym") || "";
        const isParenPair = rawSym === "( )";
        const insertStr = isParenPair ? "()" : rawSym;
        const caretOffset = isParenPair ? 1 : insertStr.length;
        const inp = stepsEl && stepsEl.querySelector(`[data-snb-input="${focusedIdx}"]`);
        if (!inp) return;
        const start = typeof inp.selectionStart === "number" ? inp.selectionStart : inp.value.length;
        const end = typeof inp.selectionEnd === "number" ? inp.selectionEnd : inp.value.length;
        inp.value = inp.value.slice(0, start) + insertStr + inp.value.slice(end);
        const nextPos = start + caretOffset;
        data.steps[focusedIdx].text = inp.value;
        persist();
        inp.focus();
        try { inp.setSelectionRange(nextPos, nextPos); } catch (_e) {}
      });
    });

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        isOpen = !isOpen;
        toggleBtn.setAttribute("aria-expanded", String(isOpen));
        toggleBtn.classList.toggle("is-open", isOpen);
        if (panelEl) panelEl.hidden = !isOpen;
        if (isOpen && !stepsEl.innerHTML) renderSteps();
        if (isOpen && drawOpen) setTimeout(resizeCanvas, 30);
      });
    }

    if (addBtn) {
      addBtn.addEventListener("click", () => {
        if (data.steps.length >= 10) return;
        data.steps.push({ text: "", status: "" });
        focusedIdx = data.steps.length - 1;
        persist();
        renderSteps();
        const nextInp = stepsEl && stepsEl.querySelector(`[data-snb-input="${focusedIdx}"]`);
        if (nextInp) nextInp.focus();
      });
    }

    // Canvas Drawing Pad ("رسم بالقلم/الإصبع")
    function getThemeColors() {
      const dark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
      return {
        bg: dark ? "#0E1729" : "#FFFFFF",
        grid: dark ? "rgba(226,237,245,0.08)" : "rgba(14,35,56,0.08)",
        ink: dark ? "#E6EDF5" : "#0E2338"
      };
    }

    function resizeCanvas() {
      if (!canvas || !ctx) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redrawCanvas();
    }

    function drawGrid(w, h, color) {
      const step = 24;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = step; x < w; x += step) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, h);
      }
      for (let y = step; y < h; y += step) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(w, y + 0.5);
      }
      ctx.stroke();
      ctx.restore();
    }

    function drawStroke(st, inkColor, bgColor) {
      if (!st || !st.points.length) return;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = st.tool === "eraser" ? bgColor : inkColor;
      ctx.lineWidth = st.tool === "eraser" ? 20 : 2.5;
      const pts = st.points;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      if (pts.length === 1) {
        ctx.lineTo(pts[0].x + 0.1, pts[0].y + 0.1);
      } else {
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i].x + pts[i + 1].x) / 2;
          const my = (pts[i].y + pts[i + 1].y) / 2;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
        }
        ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    function redrawCanvas() {
      if (!canvas || !ctx) return;
      const rect = canvas.getBoundingClientRect();
      const colors = getThemeColors();
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, rect.width, rect.height);
      if (showGrid) drawGrid(rect.width, rect.height, colors.grid);
      if (savedBgImg) {
        try { ctx.drawImage(savedBgImg, 0, 0, rect.width, rect.height); } catch (_e) {}
      }
      strokes.forEach((s) => drawStroke(s, colors.ink, colors.bg));
      if (currentStroke) drawStroke(currentStroke, colors.ink, colors.bg);
    }

    function saveDrawingToStorage() {
      if (!canvas) return;
      try {
        const url = canvas.toDataURL("image/png");
        if (url && url.length <= MAX_DRAWING_BYTES) {
          data.drawing = url;
          persist();
        } else {
          // Fallback: save JPEG with light compression for long drawings
          const jpg = canvas.toDataURL("image/jpeg", 0.65);
          if (jpg && jpg.length <= MAX_DRAWING_BYTES) {
            data.drawing = jpg;
            persist();
          }
        }
      } catch (_e) {}
    }

    if (drawToggleBtn) {
      drawToggleBtn.addEventListener("click", () => {
        drawOpen = !drawOpen;
        drawToggleBtn.setAttribute("aria-expanded", String(drawOpen));
        drawToggleBtn.classList.toggle("is-active", drawOpen);
        if (canvasWrap) canvasWrap.hidden = !drawOpen;
        if (drawOpen) setTimeout(resizeCanvas, 30);
      });
    }

    if (canvas && ctx) {
      const getPt = (e) => {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      canvas.addEventListener("pointerdown", (e) => {
        if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
        e.preventDefault();
        isDrawing = true;
        if (canvas.setPointerCapture) try { canvas.setPointerCapture(e.pointerId); } catch (_e) {}
        currentStroke = { tool, points: [getPt(e)] };
        redrawCanvas();
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!isDrawing || !currentStroke) return;
        e.preventDefault();
        currentStroke.points.push(getPt(e));
        redrawCanvas();
      });
      const finish = () => {
        if (!isDrawing) return;
        isDrawing = false;
        if (currentStroke && currentStroke.points.length) strokes.push(currentStroke);
        currentStroke = null;
        redrawCanvas();
        saveDrawingToStorage();
      };
      canvas.addEventListener("pointerup", finish);
      canvas.addEventListener("pointercancel", finish);
      canvas.addEventListener("pointerleave", finish);
    }

    container.querySelectorAll("[data-snb-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.getAttribute("data-snb-tool");
        if (act === "pen" || act === "eraser") {
          tool = act;
          container.querySelectorAll('[data-snb-tool="pen"], [data-snb-tool="eraser"]').forEach((b) => {
            b.classList.toggle("is-active", b.getAttribute("data-snb-tool") === act);
          });
        } else if (act === "undo") {
          strokes.pop();
          redrawCanvas();
          saveDrawingToStorage();
        } else if (act === "grid") {
          showGrid = !showGrid;
          btn.classList.toggle("is-active", showGrid);
          redrawCanvas();
        } else if (act === "clear") {
          strokes = [];
          currentStroke = null;
          savedBgImg = null;
          data.drawing = "";
          redrawCanvas();
          persist();
        }
      });
    });

    renderSteps();
  }

  window.MASAR_NOTEBOOK = {
    mount,
    normalizeMathInput,
    checkStepAgainstHint,
    extractMathTokens,
    SYMBOLS
  };
})();
