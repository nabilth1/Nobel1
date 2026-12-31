"use strict";

/*
 * Phase 2 Interactive SVG Visual Aids Extension
 * Zero purple — strictly themed via CSS variables (Warm Ivory / Deep Navy / Teal / Amber / Soft Red).
 * Registers:
 *  1) inequality-number-line
 *  2) function-graph-explorer
 *  3) limit-derivative-explorer
 *  4) integral-area-explorer
 */
(function () {
  const TEX = () => window.MASAR_TEX;
  const VA = window.MASAR_VISUAL_AIDS;
  if (!VA || !VA.registry) return;

  const fmt = (n) => {
    const r = Math.round(Number(n) * 100) / 100;
    return Object.is(r, -0) ? "0" : String(r);
  };

  /* =====================================================================
   * 1) inequality-number-line (Intervals, Inequalities & Absolute Value)
   * ===================================================================== */
  function mountInequalityNumberLine(container, cfg) {
    let mode = cfg.mode === "abs" ? "abs" : "interval"; // interval | abs
    let a = typeof cfg.a === "number" ? cfg.a : -2;
    let b = typeof cfg.b === "number" ? cfg.b : 4;
    let aClosed = cfg.aClosed !== false;
    let bClosed = !!cfg.bClosed;
    let c = typeof cfg.c === "number" ? cfg.c : 2;
    let r = typeof cfg.r === "number" ? cfg.r : 3;
    let absOp = cfg.op || "<"; // < | <= | > | >=
    let dragging = null; // "a" | "b" | "c"

    const minX = -6;
    const maxX = 6;
    const W = 640;
    const padL = 36;
    const padR = 36;
    const axisY = 74;
    const toSvgX = (v) => padL + ((v - minX) / (maxX - minX)) * (W - padL - padR);
    const fromSvgX = (sx) => {
      const raw = minX + ((sx - padL) / (W - padL - padR)) * (maxX - minX);
      return Math.max(minX, Math.min(maxX, Math.round(raw * 2) / 2));
    };

    container.innerHTML = `
      <div class="va-card" data-va="inequality-number-line">
        <div class="va-header">
          <div>
            <h4 class="va-title">${TEX().escapeHtml(cfg.title || "مستقيم الأعداد التفاعلي للمجالات والقيمة المطلقة")}</h4>
            <p class="va-subtitle">اسحب النقاط على المستقيم أو بدّل بين وضع المجال ووضع القيمة المطلقة.</p>
          </div>
          <div class="va-unit-toggle" role="group" aria-label="وضع المستقيم">
            <button type="button" class="va-unit-btn" data-inl-mode="interval">مجال [a, b]</button>
            <button type="button" class="va-unit-btn" data-inl-mode="abs">|x−c|</button>
          </div>
        </div>
        <div class="va-svg-wrap">
          <svg viewBox="0 0 640 132" class="va-svg" data-inl-svg></svg>
        </div>
        <div class="va-controls-row" data-inl-controls></div>
        <div class="va-info-panel" data-inl-readout aria-live="polite"></div>
      </div>
    `;

    const svg = container.querySelector("[data-inl-svg]");
    const controls = container.querySelector("[data-inl-controls]");
    const readout = container.querySelector("[data-inl-readout]");

    function render() {
      container.querySelectorAll("[data-inl-mode]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.getAttribute("data-inl-mode") === mode);
      });

      let lo, hi, loClosed, hiClosed, outside = false;
      if (mode === "interval") {
        if (a > b) { const tmp = a; a = b; b = tmp; }
        lo = a; hi = b; loClosed = aClosed; hiClosed = bClosed;
      } else {
        lo = Math.max(minX, c - r);
        hi = Math.min(maxX, c + r);
        loClosed = absOp === "<=" || absOp === ">=";
        hiClosed = loClosed;
        outside = absOp === ">" || absOp === ">=";
      }

      let ticks = "";
      for (let t = minX; t <= maxX; t++) {
        const x = toSvgX(t);
        ticks += `<line x1="${x.toFixed(1)}" y1="${axisY - 6}" x2="${x.toFixed(1)}" y2="${axisY + 6}" class="nl-tick" />`;
        ticks += `<text x="${x.toFixed(1)}" y="${axisY + 26}" class="nl-tick-label" text-anchor="middle">${t < 0 ? "−" + Math.abs(t) : t}</text>`;
      }

      const xLo = toSvgX(lo);
      const xHi = toSvgX(hi);
      let shaded = "";
      if (outside) {
        shaded += `<line x1="22" y1="${axisY}" x2="${xLo.toFixed(1)}" y2="${axisY}" class="va-shade-amber" />`;
        shaded += `<line x1="${xHi.toFixed(1)}" y1="${axisY}" x2="618" y2="${axisY}" class="va-shade-amber" />`;
      } else {
        shaded += `<line x1="${xLo.toFixed(1)}" y1="${axisY}" x2="${xHi.toFixed(1)}" y2="${axisY}" class="va-shade-teal" />`;
      }

      let centerMark = "";
      if (mode === "abs") {
        const xc = toSvgX(c);
        centerMark = `
          <line x1="${xc.toFixed(1)}" y1="${axisY - 34}" x2="${xc.toFixed(1)}" y2="${axisY + 4}" class="uc-guide" />
          <circle cx="${xc.toFixed(1)}" cy="${axisY - 34}" r="6" class="uc-handle" data-drag="c" />
          <text x="${xc.toFixed(1)}" y="${axisY - 46}" class="nl-pt-label" text-anchor="middle">c=${fmt(c)}</text>
        `;
      }

      const ptCls = outside ? "is-amber" : "is-teal";
      svg.innerHTML = `
        <line x1="20" y1="${axisY}" x2="620" y2="${axisY}" class="nl-axis" />
        <polygon points="624,${axisY} 613,${axisY - 5} 613,${axisY + 5}" class="nl-arrow" />
        <polygon points="16,${axisY} 27,${axisY - 5} 27,${axisY + 5}" class="nl-arrow" />
        ${ticks}
        ${shaded}
        ${centerMark}
        <g class="nl-point ${ptCls}" data-drag="${mode === "interval" ? "a" : "r"}">
          <circle cx="${xLo.toFixed(1)}" cy="${axisY}" r="9" class="va-endpoint ${loClosed ? "is-closed" : "is-open"}" />
          <circle cx="${xLo.toFixed(1)}" cy="${axisY}" r="20" fill="transparent" />
          <text x="${xLo.toFixed(1)}" y="${axisY - 18}" class="nl-pt-label" text-anchor="middle">${fmt(mode === "interval" ? a : c - r)}</text>
        </g>
        <g class="nl-point ${ptCls}" data-drag="${mode === "interval" ? "b" : "r"}">
          <circle cx="${xHi.toFixed(1)}" cy="${axisY}" r="9" class="va-endpoint ${hiClosed ? "is-closed" : "is-open"}" />
          <circle cx="${xHi.toFixed(1)}" cy="${axisY}" r="20" fill="transparent" />
          <text x="${xHi.toFixed(1)}" y="${axisY - 18}" class="nl-pt-label" text-anchor="middle">${fmt(mode === "interval" ? b : c + r)}</text>
        </g>
      `;

      if (mode === "interval") {
        controls.innerHTML = `
          <button type="button" class="va-pill ${aClosed ? "is-active" : ""}" data-tgl="a">الطرف a: ${aClosed ? "مغلق ●" : "مفتوح ○"}</button>
          <button type="button" class="va-pill ${bClosed ? "is-active" : ""}" data-tgl="b">الطرف b: ${bClosed ? "مغلق ●" : "مفتوح ○"}</button>
          <label class="va-slider-lbl">a <input type="range" min="-6" max="6" step="0.5" value="${a}" data-sl="a" /></label>
          <label class="va-slider-lbl">b <input type="range" min="-6" max="6" step="0.5" value="${b}" data-sl="b" /></label>
        `;
        controls.querySelector('[data-tgl="a"]').addEventListener("click", () => { aClosed = !aClosed; render(); });
        controls.querySelector('[data-tgl="b"]').addEventListener("click", () => { bClosed = !bClosed; render(); });
        controls.querySelector('[data-sl="a"]').addEventListener("input", (e) => { a = Number(e.target.value); render(); });
        controls.querySelector('[data-sl="b"]').addEventListener("input", (e) => { b = Number(e.target.value); render(); });

        const brL = aClosed ? "[" : "(";
        const brR = bClosed ? "]" : ")";
        const opL = aClosed ? "\\le" : "<";
        const opR = bClosed ? "\\le" : "<";
        readout.innerHTML = `
          <div class="va-info-examples">
            <span class="va-ex-label">صيغة المجال:</span>
            ${TEX().renderInlineMath(`x \\in ${brL}${fmt(a)},\\; ${fmt(b)}${brR}`)}
          </div>
          <div class="va-info-examples">
            <span class="va-ex-label">صيغة المتراجحة:</span>
            ${TEX().renderInlineMath(`${fmt(a)} ${opL} x ${opR} ${fmt(b)}`)}
          </div>
        `;
      } else {
        controls.innerHTML = `
          <div class="va-quick-pills">
            ${["<", "<=", ">", ">="].map((op) => {
              const lbl = op === "<=" ? "≤" : op === ">=" ? "≥" : op;
              return `<button type="button" class="va-pill ${absOp === op ? "is-active" : ""}" data-op="${op}">${lbl}</button>`;
            }).join("")}
          </div>
          <label class="va-slider-lbl">المركز c (${fmt(c)}) <input type="range" min="-4" max="4" step="0.5" value="${c}" data-sl="c" /></label>
          <label class="va-slider-lbl">نصف القطر r (${fmt(r)}) <input type="range" min="0.5" max="4" step="0.5" value="${r}" data-sl="r" /></label>
        `;
        controls.querySelectorAll("[data-op]").forEach((btn) => {
          btn.addEventListener("click", () => { absOp = btn.getAttribute("data-op"); render(); });
        });
        controls.querySelector('[data-sl="c"]').addEventListener("input", (e) => { c = Number(e.target.value); render(); });
        controls.querySelector('[data-sl="r"]').addEventListener("input", (e) => { r = Number(e.target.value); render(); });

        const opTex = absOp === "<=" ? "\\le" : absOp === ">=" ? "\\ge" : absOp;
        const cStr = c >= 0 ? `x - ${fmt(c)}` : `x + ${fmt(Math.abs(c))}`;
        const loV = fmt(c - r);
        const hiV = fmt(c + r);
        const solTex = outside
          ? `(-\\infty,\\; ${loV}${absOp === ">=" ? "]" : ")"} \\cup ${absOp === ">=" ? "[" : "("}${hiV},\\; +\\infty)`
          : `${absOp === "<=" ? "[" : "("}${loV},\\; ${hiV}${absOp === "<=" ? "]" : ")"}`;
        readout.innerHTML = `
          <div class="va-info-examples">
            <span class="va-ex-label">المتراجحة:</span>
            ${TEX().renderInlineMath(`\\left|${cStr}\\right| ${opTex} ${fmt(r)}`)}
          </div>
          <div class="va-info-examples">
            <span class="va-ex-label">مجموعة الحلول:</span>
            ${TEX().renderInlineMath(`x \\in ${solTex}`)}
          </div>
        `;
      }
    }

    container.querySelectorAll("[data-inl-mode]").forEach((btn) => {
      btn.addEventListener("click", () => { mode = btn.getAttribute("data-inl-mode"); render(); });
    });

    svg.addEventListener("pointerdown", (e) => {
      const target = e.target.closest("[data-drag]");
      if (!target) return;
      dragging = target.getAttribute("data-drag");
      svg.setPointerCapture && svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const rect = svg.getBoundingClientRect();
      const val = fromSvgX(((e.clientX - rect.left) / rect.width) * W);
      if (dragging === "a") a = val;
      else if (dragging === "b") b = val;
      else if (dragging === "c") c = Math.max(-4, Math.min(4, val));
      else if (dragging === "r") r = Math.max(0.5, Math.min(4, Math.round(Math.abs(val - c) * 2) / 2));
      render();
    });
    const stop = () => { dragging = null; };
    svg.addEventListener("pointerup", stop);
    svg.addEventListener("pointercancel", stop);

    render();
  }

  /* =====================================================================
   * 2) function-graph-explorer (Linear, Quadratic, Exp, Log, Exp-Log Inverse)
   * ===================================================================== */
  function mountFunctionGraphExplorer(container, cfg) {
    let preset = cfg.preset || "quadratic";
    let p1 = preset === "exponential" || preset === "exp-log-inverse" ? 2 : preset === "logarithmic" ? 2 : 1;
    let p2 = 0; // h or b
    let p3 = preset === "quadratic" ? -1 : 0; // k or c

    const W = 560;
    const H = 320;
    const xMin = -5, xMax = 5, yMin = -4, yMax = 5;
    const sx = (x) => ((x - xMin) / (xMax - xMin)) * W;
    const sy = (y) => H - ((y - yMin) / (yMax - yMin)) * H;

    container.innerHTML = `
      <div class="va-card" data-va="function-graph-explorer">
        <div class="va-header">
          <div>
            <h4 class="va-title">${TEX().escapeHtml(cfg.title || "مستكشف التوابع البيانية وخطوط التقارب")}</h4>
            <p class="va-subtitle">اختر نوع التابع وعدّل المعاملات لمراقبة التقاطعات وخطوط التقارب ومجموعة التعريف.</p>
          </div>
        </div>
        <div class="va-quick-pills" data-fg-presets>
          <button type="button" class="va-pill" data-preset="linear">خطي</button>
          <button type="button" class="va-pill" data-preset="quadratic">تربيعي</button>
          <button type="button" class="va-pill" data-preset="exponential">أسي</button>
          <button type="button" class="va-pill" data-preset="logarithmic">لوغاريتمي</button>
          <button type="button" class="va-pill" data-preset="exp-log-inverse">أسي ⇄ لوغاريتمي</button>
        </div>
        <div class="va-svg-wrap">
          <svg viewBox="0 0 ${W} ${H}" class="va-svg" data-fg-svg></svg>
        </div>
        <div class="va-controls-row" data-fg-controls></div>
        <div class="va-info-panel" data-fg-readout aria-live="polite"></div>
      </div>
    `;

    const svg = container.querySelector("[data-fg-svg]");
    const controls = container.querySelector("[data-fg-controls]");
    const readout = container.querySelector("[data-fg-readout]");

    function samplePath(fn, fromX, toX, steps) {
      let d = "";
      let penUp = true;
      for (let i = 0; i <= steps; i++) {
        const x = fromX + ((toX - fromX) * i) / steps;
        const y = fn(x);
        if (!Number.isFinite(y) || y < yMin - 3 || y > yMax + 3) {
          penUp = true;
          continue;
        }
        const px = sx(x).toFixed(1);
        const py = sy(y).toFixed(1);
        d += (penUp ? "M " : " L ") + px + " " + py;
        penUp = false;
      }
      return d;
    }

    function gridMarkup() {
      let g = "";
      for (let x = Math.ceil(xMin); x <= xMax; x++) {
        g += `<line x1="${sx(x)}" y1="0" x2="${sx(x)}" y2="${H}" class="fg-grid" />`;
        if (x !== 0) g += `<text x="${sx(x)}" y="${sy(0) + 14}" class="nl-tick-label" text-anchor="middle">${x < 0 ? "−" + Math.abs(x) : x}</text>`;
      }
      for (let y = Math.ceil(yMin); y <= yMax; y++) {
        g += `<line x1="0" y1="${sy(y)}" x2="${W}" y2="${sy(y)}" class="fg-grid" />`;
        if (y !== 0) g += `<text x="${sx(0) - 8}" y="${sy(y) + 4}" class="nl-tick-label" text-anchor="end">${y < 0 ? "−" + Math.abs(y) : y}</text>`;
      }
      g += `<line x1="0" y1="${sy(0)}" x2="${W}" y2="${sy(0)}" class="uc-axis" />`;
      g += `<line x1="${sx(0)}" y1="0" x2="${sx(0)}" y2="${H}" class="uc-axis" />`;
      return g;
    }

    function render() {
      container.querySelectorAll("[data-preset]").forEach((b) => {
        b.classList.toggle("is-active", b.getAttribute("data-preset") === preset);
      });

      let curves = "";
      let asym = "";
      let formulaTex = "";
      let domTex = "\\mathbb{R}";
      let rngTex = "\\mathbb{R}";

      if (preset === "linear") {
        curves = `<path d="${samplePath((x) => p1 * x + p3, xMin, xMax, 120)}" class="fg-curve-teal" />`;
        formulaTex = `y = ${fmt(p1)}x ${p3 >= 0 ? "+" : "-"} ${fmt(Math.abs(p3))}`;
        domTex = "\\mathbb{R}";
        rngTex = p1 === 0 ? `\\{${fmt(p3)}\\}` : "\\mathbb{R}";
      } else if (preset === "quadratic") {
        const aVal = p1 === 0 ? 0.5 : p1;
        curves = `<path d="${samplePath((x) => aVal * (x - p2) * (x - p2) + p3, xMin, xMax, 180)}" class="fg-curve-teal" />`;
        formulaTex = `y = ${fmt(aVal)}(x ${p2 >= 0 ? "-" : "+"} ${fmt(Math.abs(p2))})^{2} ${p3 >= 0 ? "+" : "-"} ${fmt(Math.abs(p3))}`;
        domTex = "\\mathbb{R}";
        rngTex = aVal > 0 ? `[${fmt(p3)}, +\\infty)` : `(-\\infty, ${fmt(p3)}]`;
      } else if (preset === "exponential") {
        const base = Math.max(0.5, Math.min(3.5, Math.abs(p1 - 1) < 0.2 ? 2 : p1));
        asym = `<line x1="0" y1="${sy(p3)}" x2="${W}" y2="${sy(p3)}" class="fg-asym" />`;
        curves = `<path d="${samplePath((x) => Math.pow(base, x) + p3, xMin, xMax, 180)}" class="fg-curve-teal" />`;
        formulaTex = `y = (${fmt(base)})^{x} ${p3 >= 0 ? "+" : "-"} ${fmt(Math.abs(p3))}`;
        domTex = "\\mathbb{R}";
        rngTex = `(${fmt(p3)}, +\\infty)`;
      } else if (preset === "logarithmic") {
        const base = Math.max(1.5, Math.min(4, p1));
        asym = `<line x1="${sx(p2)}" y1="0" x2="${sx(p2)}" y2="${H}" class="fg-asym" />`;
        curves = `<path d="${samplePath((x) => (x > p2 ? Math.log(x - p2) / Math.log(base) + p3 : NaN), xMin, xMax, 220)}" class="fg-curve-teal" />`;
        formulaTex = `y = \\log_{${fmt(base)}}(x ${p2 >= 0 ? "-" : "+"} ${fmt(Math.abs(p2))}) ${p3 >= 0 ? "+" : "-"} ${fmt(Math.abs(p3))}`;
        domTex = `(${fmt(p2)}, +\\infty)`;
        rngTex = "\\mathbb{R}";
      } else {
        const base = Math.max(1.5, Math.min(3.5, p1));
        asym = `<path d="${samplePath((x) => x, xMin, xMax, 40)}" class="fg-ref-line" />`;
        curves =
          `<path d="${samplePath((x) => Math.pow(base, x), xMin, xMax, 180)}" class="fg-curve-teal" />` +
          `<path d="${samplePath((x) => (x > 0 ? Math.log(x) / Math.log(base) : NaN), 0.02, xMax, 180)}" class="fg-curve-amber" />`;
        formulaTex = `y = ${fmt(base)}^{x} \\quad \\text{و} \\quad y = \\log_{${fmt(base)}}(x)`;
        domTex = `\\mathbb{R} \\; / \\; (0, +\\infty)`;
        rngTex = `(0, +\\infty) \\; / \\; \\mathbb{R}`;
      }

      svg.innerHTML = `${gridMarkup()}${asym}${curves}`;

      const sl1Lbl = preset === "linear" ? "الميل m" : preset === "quadratic" ? "المعامل a" : "الأساس a";
      const sl1Min = preset === "exponential" || preset === "logarithmic" || preset === "exp-log-inverse" ? 1.5 : -2;
      const sl1Max = preset === "exponential" || preset === "logarithmic" || preset === "exp-log-inverse" ? 3.5 : 2.5;
      controls.innerHTML = `
        <label class="va-slider-lbl">${sl1Lbl} (${fmt(p1)}) <input type="range" min="${sl1Min}" max="${sl1Max}" step="0.5" value="${p1}" data-fg-s="1" /></label>
        ${preset === "quadratic" || preset === "logarithmic" ? `<label class="va-slider-lbl">إزاحة أفقية h (${fmt(p2)}) <input type="range" min="-3" max="3" step="0.5" value="${p2}" data-fg-s="2" /></label>` : ""}
        ${preset !== "exp-log-inverse" ? `<label class="va-slider-lbl">إزاحة رأسية k (${fmt(p3)}) <input type="range" min="-2.5" max="2.5" step="0.5" value="${p3}" data-fg-s="3" /></label>` : ""}
      `;
      controls.querySelector('[data-fg-s="1"]')?.addEventListener("input", (e) => { p1 = Number(e.target.value); render(); });
      controls.querySelector('[data-fg-s="2"]')?.addEventListener("input", (e) => { p2 = Number(e.target.value); render(); });
      controls.querySelector('[data-fg-s="3"]')?.addEventListener("input", (e) => { p3 = Number(e.target.value); render(); });

      readout.innerHTML = `
        <div class="va-info-examples"><span class="va-ex-label">المعادلة:</span> ${TEX().renderInlineMath(formulaTex)}</div>
        <div class="va-info-examples"><span class="va-ex-label">مجموعة التعريف:</span> ${TEX().renderInlineMath(`D_f = ${domTex}`)} · <span class="va-ex-label">المدى:</span> ${TEX().renderInlineMath(`R_f = ${rngTex}`)}</div>
        ${preset === "exp-log-inverse" ? `<p class="va-info-cond">الخط المتقطع هو المستقيم \\(y = x\\) الذي تنعكس حوله الدالة الأسية (أزرق مخضر) واللوغاريتمية (ذهبي).</p>` : ""}
      `;
    }

    container.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        preset = btn.getAttribute("data-preset");
        if (preset === "exponential" || preset === "logarithmic" || preset === "exp-log-inverse") p1 = 2;
        else p1 = 1;
        p2 = 0; p3 = preset === "quadratic" ? -1 : 0;
        render();
      });
    });

    render();
  }

  /* =====================================================================
   * 3) limit-derivative-explorer (Limit Approach + Secant-to-Tangent)
   * ===================================================================== */
  function mountLimitDerivativeExplorer(container, cfg) {
    let mode = cfg.mode === "derivative" ? "derivative" : "limit";
    const holeA = typeof cfg.a === "number" ? cfg.a : 2;
    const showHole = cfg.showHole !== false;
    let dx = -0.8; // offset from holeA in limit mode
    let x0 = typeof cfg.x0 === "number" ? cfg.x0 : 1.0;
    let h = typeof cfg.h === "number" ? cfg.h : 1.2;

    const W = 560, H = 310;
    const xMin = -2, xMax = 4.5, yMin = -1, yMax = 6;
    const sx = (x) => ((x - xMin) / (xMax - xMin)) * W;
    const sy = (y) => H - ((y - yMin) / (yMax - yMin)) * H;

    // Smooth representative curves
    const fLimit = (x) => x + 2; // equivalent to (x^2 - 4)/(x - 2) for x != 2
    const fDeriv = (x) => 0.45 * x * x + 0.5;
    const dfDeriv = (x) => 0.9 * x;

    container.innerHTML = `
      <div class="va-card" data-va="limit-derivative-explorer">
        <div class="va-header">
          <div>
            <h4 class="va-title">${TEX().escapeHtml(cfg.title || "مستكشف النهايات والاشتقاق")}</h4>
            <p class="va-subtitle">بدّل بين الاقتراب من نقطة (النهاية) وتحويل القاطع إلى مماس (المشتق).</p>
          </div>
          <div class="va-unit-toggle">
            <button type="button" class="va-unit-btn" data-ld-mode="limit">النهاية</button>
            <button type="button" class="va-unit-btn" data-ld-mode="derivative">المشتق</button>
          </div>
        </div>
        <div class="va-svg-wrap">
          <svg viewBox="0 0 ${W} ${H}" class="va-svg" data-ld-svg></svg>
        </div>
        <div class="va-controls-row" data-ld-controls></div>
        <div class="va-info-panel" data-ld-readout aria-live="polite"></div>
      </div>
    `;

    const svg = container.querySelector("[data-ld-svg]");
    const controls = container.querySelector("[data-ld-controls]");
    const readout = container.querySelector("[data-ld-readout]");

    function drawAxes() {
      let g = "";
      for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x++) {
        g += `<line x1="${sx(x)}" y1="0" x2="${sx(x)}" y2="${H}" class="fg-grid" />`;
        if (x !== 0) g += `<text x="${sx(x)}" y="${sy(0) + 14}" class="nl-tick-label" text-anchor="middle">${x < 0 ? "−" + Math.abs(x) : x}</text>`;
      }
      for (let y = 0; y <= 5; y++) {
        g += `<line x1="0" y1="${sy(y)}" x2="${W}" y2="${sy(y)}" class="fg-grid" />`;
        if (y !== 0) g += `<text x="${sx(0) - 8}" y="${sy(y) + 4}" class="nl-tick-label" text-anchor="end">${y}</text>`;
      }
      g += `<line x1="0" y1="${sy(0)}" x2="${W}" y2="${sy(0)}" class="uc-axis" />`;
      g += `<line x1="${sx(0)}" y1="0" x2="${sx(0)}" y2="${H}" class="uc-axis" />`;
      return g;
    }

    function render() {
      container.querySelectorAll("[data-ld-mode]").forEach((b) => {
        b.classList.toggle("is-active", b.getAttribute("data-ld-mode") === mode);
      });

      if (mode === "limit") {
        const curX = holeA + (Math.abs(dx) < 0.05 ? (dx < 0 ? -0.05 : 0.05) : dx);
        const curY = fLimit(curX);
        const limY = fLimit(holeA);
        const path = `M ${sx(xMin).toFixed(1)} ${sy(fLimit(xMin)).toFixed(1)} L ${sx(xMax).toFixed(1)} ${sy(fLimit(xMax)).toFixed(1)}`;

        svg.innerHTML = `
          ${drawAxes()}
          <line x1="${sx(holeA)}" y1="${sy(0)}" x2="${sx(holeA)}" y2="${sy(limY)}" class="uc-guide" />
          <line x1="${sx(0)}" y1="${sy(limY)}" x2="${sx(holeA)}" y2="${sy(limY)}" class="uc-guide" />
          <path d="${path}" class="fg-curve-teal" />
          ${showHole ? `<circle cx="${sx(holeA)}" cy="${sy(limY)}" r="7" class="va-endpoint is-open" />` : `<circle cx="${sx(holeA)}" cy="${sy(limY)}" r="7" class="va-endpoint is-closed" />`}
          <line x1="${sx(curX)}" y1="${sy(0)}" x2="${sx(curX)}" y2="${sy(curY)}" class="fg-asym" />
          <circle cx="${sx(curX)}" cy="${sy(curY)}" r="8" class="uc-handle" />
        `;
        controls.innerHTML = `
          <label class="va-slider-lbl">الاقتراب من x = ${holeA} (${dx < 0 ? "من اليسار" : "من اليمين"}) <input type="range" min="-1.8" max="1.8" step="0.05" value="${dx}" data-ld-s="dx" /></label>
        `;
        controls.querySelector('[data-ld-s="dx"]').addEventListener("input", (e) => { dx = Number(e.target.value); render(); });
        readout.innerHTML = `
          <div class="va-info-examples">${TEX().renderInlineMath(`x = ${fmt(curX)} \\Rightarrow f(x) = ${fmt(curY)}`)}</div>
          <div class="va-info-examples">${TEX().renderInlineMath(`\\lim_{x \\to ${holeA}^{${dx < 0 ? "-" : "+"}}} \\frac{x^{2}-4}{x-2} = ${fmt(limY)}`)} ${showHole ? "· (ثقب قابل للإزالة عند النقطة)" : "· (متصل عند النقطة)"}</div>
        `;
      } else {
        let d = "";
        for (let i = 0; i <= 120; i++) {
          const x = xMin + ((xMax - xMin) * i) / 120;
          const y = fDeriv(x);
          d += (i === 0 ? "M " : " L ") + sx(x).toFixed(1) + " " + sy(y).toFixed(1);
        }
        const safeH = Math.abs(h) < 0.05 ? 0.05 : h;
        const y0 = fDeriv(x0);
        const y1 = fDeriv(x0 + safeH);
        const secSlope = (y1 - y0) / safeH;
        const tanSlope = dfDeriv(x0);

        const secX1 = xMin, secX2 = xMax;
        const secLine = `M ${sx(secX1)} ${sy(y0 + secSlope * (secX1 - x0))} L ${sx(secX2)} ${sy(y0 + secSlope * (secX2 - x0))}`;
        const tanLine = `M ${sx(secX1)} ${sy(y0 + tanSlope * (secX1 - x0))} L ${sx(secX2)} ${sy(y0 + tanSlope * (secX2 - x0))}`;

        svg.innerHTML = `
          ${drawAxes()}
          <path d="${d}" class="fg-curve-teal" />
          <path d="${tanLine}" class="fg-ref-line" />
          <path d="${secLine}" class="fg-curve-amber" />
          <circle cx="${sx(x0)}" cy="${sy(y0)}" r="7" class="uc-handle" />
          <circle cx="${sx(x0 + safeH)}" cy="${sy(y1)}" r="6" class="va-dot-amber" />
        `;
        controls.innerHTML = `
          <label class="va-slider-lbl">النقطة x₀ (${fmt(x0)}) <input type="range" min="-1.5" max="2.5" step="0.1" value="${x0}" data-ld-s="x0" /></label>
          <label class="va-slider-lbl">البُعد h (${fmt(h)}) <input type="range" min="0.05" max="2.0" step="0.05" value="${h}" data-ld-s="h" /></label>
        `;
        controls.querySelector('[data-ld-s="x0"]').addEventListener("input", (e) => { x0 = Number(e.target.value); render(); });
        controls.querySelector('[data-ld-s="h"]').addEventListener("input", (e) => { h = Number(e.target.value); render(); });
        readout.innerHTML = `
          <div class="va-info-examples"><span class="va-ex-label">ميل القاطع (ذهبي):</span> ${TEX().renderInlineMath(`\\frac{f(x_0+h)-f(x_0)}{h} = ${fmt(secSlope)}`)}</div>
          <div class="va-info-examples"><span class="va-ex-label">ميل المماس الدقيق:</span> ${TEX().renderInlineMath(`f'(${fmt(x0)}) = ${fmt(tanSlope)}`)}</div>
        `;
      }
    }

    container.querySelectorAll("[data-ld-mode]").forEach((btn) => {
      btn.addEventListener("click", () => { mode = btn.getAttribute("data-ld-mode"); render(); });
    });
    render();
  }

  /* =====================================================================
   * 4) integral-area-explorer (Signed Area + Riemann Rectangles)
   * ===================================================================== */
  function mountIntegralAreaExplorer(container, cfg) {
    let a = typeof cfg.a === "number" ? cfg.a : -1;
    let b = typeof cfg.b === "number" ? cfg.b : 2.5;
    let n = typeof cfg.n === "number" ? cfg.n : 8;

    const W = 560, H = 310;
    const xMin = -3, xMax = 3.5, yMin = -3.2, yMax = 3.8;
    const sx = (x) => ((x - xMin) / (xMax - xMin)) * W;
    const sy = (y) => H - ((y - yMin) / (yMax - yMin)) * H;

    // Curve crosses x-axis so students see positive (teal) AND negative (soft red) area clearly!
    const f = (x) => 0.4 * x * x * x - 0.8 * x;
    const F = (x) => 0.1 * Math.pow(x, 4) - 0.4 * x * x;

    container.innerHTML = `
      <div class="va-card" data-va="integral-area-explorer">
        <div class="va-header">
          <div>
            <h4 class="va-title">${TEX().escapeHtml(cfg.title || "مستكشف المساحة الموقّعة والتكامل المحدود")}</h4>
            <p class="va-subtitle">حرّك حدي التكامل a و b وعدد مستطيلات ريمان n لملاحظة المساحة الموجبة والسالبة.</p>
          </div>
          <span class="va-badge">تفاعلي SVG</span>
        </div>
        <div class="va-svg-wrap">
          <svg viewBox="0 0 ${W} ${H}" class="va-svg" data-ia-svg></svg>
        </div>
        <div class="va-controls-row" data-ia-controls></div>
        <div class="va-info-panel" data-ia-readout aria-live="polite"></div>
      </div>
    `;

    const svg = container.querySelector("[data-ia-svg]");
    const controls = container.querySelector("[data-ia-controls]");
    const readout = container.querySelector("[data-ia-readout]");

    function render() {
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const dx = (hi - lo) / Math.max(1, n);

      let g = "";
      for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x++) {
        g += `<line x1="${sx(x)}" y1="0" x2="${sx(x)}" y2="${H}" class="fg-grid" />`;
        if (x !== 0) g += `<text x="${sx(x)}" y="${sy(0) + 14}" class="nl-tick-label" text-anchor="middle">${x < 0 ? "−" + Math.abs(x) : x}</text>`;
      }
      for (let y = -3; y <= 3; y++) {
        g += `<line x1="0" y1="${sy(y)}" x2="${W}" y2="${sy(y)}" class="fg-grid" />`;
      }

      // Riemann rectangles (midpoint rule)
      let rects = "";
      let riemannSum = 0;
      for (let i = 0; i < n; i++) {
        const xl = lo + i * dx;
        const xr = xl + dx;
        const xm = (xl + xr) / 2;
        const ym = f(xm);
        riemannSum += ym * dx;
        const xPx = sx(xl);
        const wPx = Math.max(1, sx(xr) - xPx);
        const yTop = ym >= 0 ? sy(ym) : sy(0);
        const hPx = Math.abs(sy(ym) - sy(0));
        rects += `<rect x="${xPx.toFixed(1)}" y="${yTop.toFixed(1)}" width="${wPx.toFixed(1)}" height="${hPx.toFixed(1)}" class="${ym >= 0 ? "ia-rect-pos" : "ia-rect-neg"}" />`;
      }

      let curve = "";
      for (let i = 0; i <= 140; i++) {
        const x = xMin + ((xMax - xMin) * i) / 140;
        const y = f(x);
        curve += (i === 0 ? "M " : " L ") + sx(x).toFixed(1) + " " + sy(y).toFixed(1);
      }

      const exactVal = F(b) - F(a);
      const signedRiemann = b >= a ? riemannSum : -riemannSum;

      svg.innerHTML = `
        ${g}
        <line x1="0" y1="${sy(0)}" x2="${W}" y2="${sy(0)}" class="uc-axis" />
        <line x1="${sx(0)}" y1="0" x2="${sx(0)}" y2="${H}" class="uc-axis" />
        ${rects}
        <line x1="${sx(a)}" y1="0" x2="${sx(a)}" y2="${H}" class="fg-asym" />
        <line x1="${sx(b)}" y1="0" x2="${sx(b)}" y2="${H}" class="fg-asym" />
        <path d="${curve}" class="fg-curve-teal" />
      `;

      controls.innerHTML = `
        <label class="va-slider-lbl">a (${fmt(a)}) <input type="range" min="-2.2" max="2.5" step="0.1" value="${a}" data-ia-s="a" /></label>
        <label class="va-slider-lbl">b (${fmt(b)}) <input type="range" min="-2.2" max="2.5" step="0.1" value="${b}" data-ia-s="b" /></label>
        <label class="va-slider-lbl">المستطيلات n (${n}) <input type="range" min="2" max="32" step="1" value="${n}" data-ia-s="n" /></label>
      `;
      controls.querySelector('[data-ia-s="a"]').addEventListener("input", (e) => { a = Number(e.target.value); render(); });
      controls.querySelector('[data-ia-s="b"]').addEventListener("input", (e) => { b = Number(e.target.value); render(); });
      controls.querySelector('[data-ia-s="n"]').addEventListener("input", (e) => { n = Number(e.target.value); render(); });

      readout.innerHTML = `
        <div class="va-info-examples">${TEX().renderInlineMath(`\\int_{${fmt(a)}}^{${fmt(b)}} (0.4x^{3} - 0.8x)\\,dx`)}</div>
        <div class="va-info-examples">
          <span class="va-ex-label">التقريب (ريمان n=${n}):</span> ${TEX().renderInlineMath(fmt(signedRiemann))} ·
          <span class="va-ex-label">القيمة الدقيقة:</span> ${TEX().renderInlineMath(fmt(exactVal))}
        </div>
        <p class="va-info-cond">المساحة فوق المحور (أزرق مخضر) موجبة، وتحت المحور (أحمر هادئ) سالبة — فالتكامل المحدود يحسب المساحة الموقّعة.</p>
      `;
    }
    render();
  }

  VA.registry["inequality-number-line"] = {
    id: "inequality-number-line",
    title: "مستقيم الأعداد التفاعلي للمجالات والقيمة المطلقة",
    mount: mountInequalityNumberLine
  };
  VA.registry["function-graph-explorer"] = {
    id: "function-graph-explorer",
    title: "مستكشف التوابع البيانية وخطوط التقارب",
    mount: mountFunctionGraphExplorer
  };
  VA.registry["limit-derivative-explorer"] = {
    id: "limit-derivative-explorer",
    title: "مستكشف النهايات والاشتقاق",
    mount: mountLimitDerivativeExplorer
  };
  VA.registry["integral-area-explorer"] = {
    id: "integral-area-explorer",
    title: "مستكشف المساحة الموقّعة والتكامل المحدود",
    mount: mountIntegralAreaExplorer
  };
})();
