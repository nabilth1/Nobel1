"use strict";

/*
 * Smart Input Combo (100% Client-Side, ZERO paid OCR APIs)
 * 1) Touch Digital Scratchpad (<canvas>, Pointer Events, touch-action: none, DPR scaling, Undo, Grid, Fullscreen)
 * 2) Thumb-Friendly Interactive Math Keypad (>=44px tap targets, live KaTeX preview, DEG/RAD indicator)
 */
(function () {
  function createScratchpad(container) {
    let tool = "pen"; // "pen" | "eraser"
    let showGrid = true;
    let isCollapsed = false;
    let strokes = [];
    let currentStroke = null;
    let isDrawing = false;

    container.innerHTML = `
      <div class="sp-card" data-component="scratchpad">
        <div class="sp-toolbar">
          <div class="sp-title-group">
            <span class="sp-title">مسودة الحل الرقمية</span>
            <button type="button" class="sp-btn sp-btn-sm" data-sp="collapse" aria-expanded="true">إخفاء</button>
          </div>
          <div class="sp-actions">
            <button type="button" class="sp-btn is-active" data-sp="pen" title="قلم">قلم</button>
            <button type="button" class="sp-btn" data-sp="eraser" title="ممحاة">ممحاة</button>
            <button type="button" class="sp-btn" data-sp="undo" title="تراجع">تراجع</button>
            <button type="button" class="sp-btn is-active" data-sp="grid" title="شبكة">شبكة</button>
            <button type="button" class="sp-btn sp-btn-danger" data-sp="clear" title="مسح">مسح</button>
            <button type="button" class="sp-btn" data-sp="expand" title="ملء الشاشة">تكبير</button>
          </div>
        </div>
        <div class="sp-body">
          <canvas class="sp-canvas" aria-label="مساحة رسم لحساب المسودة"></canvas>
          <p class="sp-hint">ارسم خطواتك بإصبعك أو القلم بحرية — المسودة محلية للمساعدة في الحل فقط.</p>
        </div>
      </div>
    `;

    const card = container.querySelector(".sp-card");
    const body = container.querySelector(".sp-body");
    const canvas = container.querySelector(".sp-canvas");
    const ctx = canvas.getContext("2d");

    function getThemeColors() {
      const dark = document.documentElement.classList.contains("dark");
      return {
        bg: dark ? "#0E1729" : "#FFFFFF",
        grid: dark ? "rgba(226,237,245,0.08)" : "rgba(14,35,56,0.08)",
        ink: dark ? "#E6EDF5" : "#0E2338"
      };
    }

    function resizeCanvas() {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      redraw();
    }

    function drawGridLines(w, h, color) {
      const step = 26;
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

    function drawStroke(st, inkColor) {
      if (!st || !st.points.length) return;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (st.tool === "eraser") {
        ctx.strokeStyle = getThemeColors().bg;
        ctx.lineWidth = 22;
      } else {
        ctx.strokeStyle = inkColor;
        ctx.lineWidth = 2.6;
      }
      const pts = st.points;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      if (pts.length === 1) {
        ctx.lineTo(pts[0].x + 0.1, pts[0].y + 0.1);
      } else {
        for (let i = 1; i < pts.length - 1; i++) {
          const midX = (pts[i].x + pts[i + 1].x) / 2;
          const midY = (pts[i].y + pts[i + 1].y) / 2;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    function redraw() {
      const rect = canvas.getBoundingClientRect();
      const colors = getThemeColors();
      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, rect.width, rect.height);
      if (showGrid) drawGridLines(rect.width, rect.height, colors.grid);
      for (let i = 0; i < strokes.length; i++) {
        drawStroke(strokes[i], colors.ink);
      }
      if (currentStroke) drawStroke(currentStroke, colors.ink);
    }

    function getPt(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }

    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
      e.preventDefault();
      isDrawing = true;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      currentStroke = { tool, points: [getPt(e)] };
      redraw();
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!isDrawing || !currentStroke) return;
      e.preventDefault();
      currentStroke.points.push(getPt(e));
      redraw();
    });

    const stopDraw = () => {
      if (!isDrawing) return;
      isDrawing = false;
      if (currentStroke && currentStroke.points.length) {
        strokes.push(currentStroke);
      }
      currentStroke = null;
      redraw();
    };
    canvas.addEventListener("pointerup", stopDraw);
    canvas.addEventListener("pointercancel", stopDraw);
    canvas.addEventListener("pointerleave", stopDraw);

    container.querySelectorAll("[data-sp]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.getAttribute("data-sp");
        if (act === "pen") {
          tool = "pen";
          container.querySelector('[data-sp="pen"]').classList.add("is-active");
          container.querySelector('[data-sp="eraser"]').classList.remove("is-active");
        } else if (act === "eraser") {
          tool = "eraser";
          container.querySelector('[data-sp="eraser"]').classList.add("is-active");
          container.querySelector('[data-sp="pen"]').classList.remove("is-active");
        } else if (act === "undo") {
          strokes.pop();
          redraw();
        } else if (act === "grid") {
          showGrid = !showGrid;
          btn.classList.toggle("is-active", showGrid);
          redraw();
        } else if (act === "clear") {
          strokes = [];
          currentStroke = null;
          redraw();
        } else if (act === "collapse") {
          isCollapsed = !isCollapsed;
          body.hidden = isCollapsed;
          btn.textContent = isCollapsed ? "إظهار" : "إخفاء";
          btn.setAttribute("aria-expanded", String(!isCollapsed));
          if (!isCollapsed) setTimeout(resizeCanvas, 20);
        } else if (act === "expand") {
          card.classList.toggle("is-fullscreen");
          btn.textContent = card.classList.contains("is-fullscreen") ? "تصغير" : "تكبير";
          setTimeout(resizeCanvas, 30);
        }
      });
    });

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => resizeCanvas()) : null;
    if (ro) ro.observe(canvas);
    setTimeout(resizeCanvas, 30);

    return {
      redraw,
      clear() {
        strokes = [];
        currentStroke = null;
        redraw();
      },
      destroy() {
        if (ro) ro.disconnect();
      }
    };
  }

  function createMathKeypad(container, opts) {
    const options = opts || {};
    let value = options.initialValue || "";
    let angleMode = String(options.angleMode || "DEG").toUpperCase();
    const onChange = typeof options.onChange === "function" ? options.onChange : function () {};

    const keys = [
      { label: "7", ins: "7", cls: "kp-num" },
      { label: "8", ins: "8", cls: "kp-num" },
      { label: "9", ins: "9", cls: "kp-num" },
      { label: "÷", ins: "/", cls: "kp-op" },
      { label: "⌫", act: "back", cls: "kp-ctrl" },

      { label: "4", ins: "4", cls: "kp-num" },
      { label: "5", ins: "5", cls: "kp-num" },
      { label: "6", ins: "6", cls: "kp-num" },
      { label: "×", ins: "×", cls: "kp-op" },
      { label: "a/b", ins: "/", cls: "kp-fn" },

      { label: "1", ins: "1", cls: "kp-num" },
      { label: "2", ins: "2", cls: "kp-num" },
      { label: "3", ins: "3", cls: "kp-num" },
      { label: "−", ins: "-", cls: "kp-op" },
      { label: "xʸ", ins: "^", cls: "kp-fn" },

      { label: "0", ins: "0", cls: "kp-num" },
      { label: ".", ins: ".", cls: "kp-num" },
      { label: "±", act: "negate", cls: "kp-op" },
      { label: "+", ins: "+", cls: "kp-op" },
      { label: "=", ins: "=", cls: "kp-op" },

      { label: "(", ins: "(", cls: "kp-sym" },
      { label: ")", ins: ")", cls: "kp-sym" },
      { label: "|x|", ins: "|x|", act: "abs", cls: "kp-sym" },
      { label: "√", ins: "sqrt(", cls: "kp-fn" },
      { label: "∛", ins: "cbrt(", cls: "kp-fn" },

      { label: "π", ins: "π", cls: "kp-sym" },
      { label: "e", ins: "e", cls: "kp-sym" },
      { label: "∞", ins: "∞", cls: "kp-sym" },
      { label: "x", ins: "x", cls: "kp-sym" },
      { label: "مسح", act: "clear", cls: "kp-ctrl kp-danger" },

      { label: "sin", ins: "sin(", cls: "kp-fn" },
      { label: "cos", ins: "cos(", cls: "kp-fn" },
      { label: "tan", ins: "tan(", cls: "kp-fn" },
      { label: "cot", ins: "cot(", cls: "kp-fn" },
      { label: "°", ins: "°", cls: "kp-sym" },

      { label: "≠", ins: "≠", cls: "kp-sym" },
      { label: "≤", ins: "≤", cls: "kp-sym" },
      { label: "≥", ins: "≥", cls: "kp-sym" },
      { label: "∈", ins: "∈", cls: "kp-sym" },
      { label: "∉", ins: "∉", cls: "kp-sym" },

      { label: "∪", ins: "∪", cls: "kp-sym" },
      { label: "∩", ins: "∩", cls: "kp-sym" },
      { label: "ln", ins: "ln(", cls: "kp-fn" },
      { label: "log", ins: "log(", cls: "kp-fn" },
      { label: "0.5", ins: "0.5", cls: "kp-sym" }
    ];

    container.innerHTML = `
      <div class="kp-card" data-component="math_keypad">
        <div class="kp-head">
          <span class="kp-title">لوحة الإدخال الرياضي الذكية</span>
          <div class="kp-angle-wrap" role="group" aria-label="وضع الزاوية">
            <button type="button" class="kp-angle-btn ${angleMode === "DEG" ? "is-active" : ""}" data-kp-angle="DEG">DEG °</button>
            <button type="button" class="kp-angle-btn ${angleMode === "RAD" ? "is-active" : ""}" data-kp-angle="RAD">RAD</button>
          </div>
        </div>
        <div class="kp-display">
          <div class="kp-preview" dir="ltr" aria-live="polite"></div>
          <input type="text" class="kp-input" dir="ltr" inputmode="text" placeholder="أدخل إجابتك هنا مثل: 16 أو 1/sqrt(2) أو 0.5" aria-label="إدخال الإجابة الرياضية" />
        </div>
        <div class="kp-grid">
          ${keys
            .map(
              (k, idx) =>
                `<button type="button" class="kp-key ${k.cls}" data-kp-idx="${idx}">${k.label}</button>`
            )
            .join("")}
        </div>
      </div>
    `;

    const inputEl = container.querySelector(".kp-input");
    const previewEl = container.querySelector(".kp-preview");
    inputEl.value = value;

    function syncPreview() {
      const tex = window.MASAR_TEX;
      if (tex && typeof tex.renderKeypadPreview === "function") {
        // Turn parser-friendly sqrt(...) into nice LaTeX preview
        const displayStr = value
          .replace(/cbrt\(([^)]*)\)/g, "\\cbrt{$1}")
          .replace(/sqrt\(([^)]*)\)/g, "\\sqrt{$1}");
        previewEl.innerHTML = tex.renderKeypadPreview(displayStr);
      } else {
        previewEl.textContent = value || "…";
      }
      onChange(value, angleMode);
    }

    inputEl.addEventListener("input", () => {
      value = inputEl.value;
      syncPreview();
    });

    container.querySelectorAll("[data-kp-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = keys[Number(btn.getAttribute("data-kp-idx"))];
        if (!k) return;
        const start = inputEl.selectionStart != null ? inputEl.selectionStart : value.length;
        const end = inputEl.selectionEnd != null ? inputEl.selectionEnd : value.length;

        if (k.act === "back") {
          if (start !== end) {
            value = value.slice(0, start) + value.slice(end);
            inputEl.value = value;
            inputEl.setSelectionRange && inputEl.setSelectionRange(start, start);
          } else if (start > 0) {
            value = value.slice(0, start - 1) + value.slice(end);
            inputEl.value = value;
            inputEl.setSelectionRange && inputEl.setSelectionRange(start - 1, start - 1);
          }
        } else if (k.act === "clear") {
          value = "";
          inputEl.value = "";
        } else if (k.act === "negate") {
          if (value.startsWith("-")) value = value.slice(1);
          else value = "-" + value;
          inputEl.value = value;
        } else if (k.act === "abs") {
          const ins = "|";
          value = value.slice(0, start) + ins + value.slice(end);
          inputEl.value = value;
          inputEl.setSelectionRange && inputEl.setSelectionRange(start + 1, start + 1);
        } else {
          const ins = k.ins || "";
          value = value.slice(0, start) + ins + value.slice(end);
          inputEl.value = value;
          const pos = start + ins.length;
          inputEl.setSelectionRange && inputEl.setSelectionRange(pos, pos);
        }
        inputEl.focus();
        syncPreview();
      });
    });

    container.querySelectorAll("[data-kp-angle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        angleMode = btn.getAttribute("data-kp-angle");
        container.querySelectorAll("[data-kp-angle]").forEach((b) => b.classList.toggle("is-active", b === btn));
        syncPreview();
      });
    });

    syncPreview();

    return {
      getValue: () => value,
      getAngleMode: () => angleMode,
      setValue(v) {
        value = String(v || "");
        inputEl.value = value;
        syncPreview();
      },
      setAngleMode(m) {
        angleMode = String(m || "DEG").toUpperCase();
        container.querySelectorAll("[data-kp-angle]").forEach((b) => {
          b.classList.toggle("is-active", b.getAttribute("data-kp-angle") === angleMode);
        });
        syncPreview();
      }
    };
  }

  window.MASAR_SMART_INPUT = {
    createScratchpad,
    createMathKeypad
  };
})();
