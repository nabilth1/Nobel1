"use strict";

/*
 * Interactive SVG Visual Aids Registry
 * Zero purple — strictly themed via CSS variables (Warm Ivory / Deep Navy / Teal / Amber).
 */
(function () {
  const TEX = () => window.MASAR_TEX;

  const NUMBER_SETS_INFO = {
    N: {
      symbol: "ℕ",
      title: "الأعداد الطبيعية",
      cond: "أعداد العدّ غير السالبة بدءاً من الصفر (وفق اصطلاح المقرر): \\(0, 1, 2, 3, …\\)",
      examples: "0, \\quad 1, \\quad 2, \\quad \\sqrt{9} = 3"
    },
    Z: {
      symbol: "ℤ",
      title: "الأعداد الصحيحة",
      cond: "تضم الأعداد الطبيعية مع نظائرها السالبة بدون كسور.",
      examples: "−5, \\quad −1, \\quad 0, \\quad 2, \\quad 3"
    },
    Q: {
      symbol: "ℚ",
      title: "الأعداد العادية (الكسرية)",
      cond: "كل عدد يُكتب بصورة \\(\\frac{p}{q}\\) حيث \\(p, q ∈ ℤ\\) وشرط \\(q ≠ 0\\) (تشمل الكسور العشرية المنتهية والدورية).",
      examples: "−\\frac{4}{7}, \\quad 0.75 = \\frac{3}{4}, \\quad 0.333… = \\frac{1}{3}, \\quad 2"
    },
    S: {
      symbol: "𝕊",
      title: "الأعداد غير العادية (الصماء)",
      cond: "عشرية غير منتهية وغير دورية، ولا يمكن كتابتها بصورة \\(\\frac{p}{q}\\). تقاطعها مع \\(ℚ\\) خالٍ: \\(ℚ ∩ 𝕊 = ∅\\).",
      examples: "\\sqrt{2} ≈ 1.414…, \\quad \\cbrt{5} ≈ 1.710…, \\quad π ≈ 3.14159…"
    },
    R: {
      symbol: "ℝ",
      title: "الأعداد الحقيقية",
      cond: "تضم جميع العادية وغير العادية معاً: \\(ℝ = ℚ ∪ 𝕊\\)، وتغطّي مستقيم الأعداد بالكامل دون فجوات.",
      examples: "−5, \\quad −\\frac{4}{7}, \\quad 0, \\quad 0.75, \\quad \\sqrt{2}, \\quad π"
    }
  };

  const NUMBER_LINE_POINTS = [
    { id: "n5", val: -5, label: "−5", tex: "−5", set: "Z", reason: "عدد صحيح سالب؛ أصغر مجموعة ينتمي إليها هي \\(ℤ\\)." },
    { id: "f47", val: -4 / 7, label: "−4/7", tex: "−\\frac{4}{7}", set: "Q", reason: "كسر بصورة \\(\\frac{p}{q}\\) مع \\(q = 7 ≠ 0\\)؛ ينتمي إلى \\(ℚ\\)." },
    { id: "z0", val: 0, label: "0", tex: "0", set: "N", reason: "الصفر ضمن الأعداد الطبيعية \\(ℕ\\) حسب تعريف المقرر." },
    { id: "d75", val: 0.75, label: "0.75", tex: "0.75", set: "Q", reason: "عشري منتهٍ يساوي \\(\\frac{3}{4}\\)؛ ينتمي إلى \\(ℚ\\)." },
    { id: "p1", val: 1, label: "1", tex: "1", set: "N", reason: "عدد عدّ طبيعي \\(∈ ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ\\)." },
    { id: "r2", val: Math.SQRT2, label: "√2", tex: "\\sqrt{2}", set: "S", reason: "جذر غير تام (\\(≈ 1.414…\\)) غير منتهٍ وغير دوري؛ ينتمي إلى \\(𝕊\\)." },
    { id: "c5", val: Math.cbrt(5), label: "∛5", tex: "\\cbrt{5}", set: "S", reason: "جذر تكعيبي غير تام (\\(≈ 1.710…\\))؛ ينتمي إلى \\(𝕊\\)." },
    { id: "p2", val: 2, label: "2", tex: "2", set: "N", reason: "عدد طبيعي أولي \\(∈ ℕ\\)." },
    { id: "r9", val: 3, label: "√9", tex: "\\sqrt{9}=3", set: "N", reason: "فخ شائع! \\(\\sqrt{9}\\) يتبسّط إلى \\(3\\) فهو عدد طبيعي \\(∈ ℕ\\) وليس في \\(𝕊\\)." },
    { id: "pi", val: Math.PI, label: "π", tex: "π", set: "S", reason: "الثابت \\(π ≈ 3.14159…\\) غير منتهٍ وغير دوري؛ ينتمي إلى \\(𝕊\\)." }
  ];

  function mountNumberSetsAid(container) {
    let selectedSet = "R";
    let selectedPointId = "r2";

    container.innerHTML = `
      <div class="va-card" data-va="number_sets">
        <div class="va-header">
          <div>
            <h4 class="va-title">مخطط أويلر التفاعلي لمجموعات الأعداد ومستقيم الأعداد</h4>
            <p class="va-subtitle">اضغط على أي مجموعة داخل المخطط أو أي نقطة على المستقيم لعرض تعريفها وأمثلتها.</p>
          </div>
          <span class="va-badge">تفاعلي SVG</span>
        </div>

        <div class="va-svg-wrap" role="group" aria-label="مخطط تداخل المجموعات العددية">
          <svg viewBox="0 0 640 270" class="va-svg" id="va-euler-svg">
            <!-- R outer box -->
            <rect class="ns-region ns-R" data-set="R" x="14" y="14" width="612" height="242" rx="22" />
            <text class="ns-label ns-label-R" x="598" y="42" text-anchor="end">ℝ</text>
            <text class="ns-sublabel" x="598" y="61" text-anchor="end">الأعداد الحقيقية</text>

            <!-- Q nested ellipse -->
            <ellipse class="ns-region ns-Q" data-set="Q" cx="235" cy="142" rx="200" ry="102" />
            <text class="ns-label ns-label-Q" x="78" y="96">ℚ</text>
            <text class="ns-sublabel" x="108" y="96">عادية</text>

            <!-- Z nested ellipse -->
            <ellipse class="ns-region ns-Z" data-set="Z" cx="245" cy="150" rx="142" ry="76" />
            <text class="ns-label ns-label-Z" x="135" y="128">ℤ</text>
            <text class="ns-sublabel" x="163" y="128">صحيحة</text>

            <!-- N innermost ellipse -->
            <ellipse class="ns-region ns-N" data-set="N" cx="255" cy="160" rx="84" ry="50" />
            <text class="ns-label ns-label-N" x="255" y="156" text-anchor="middle">ℕ</text>
            <text class="ns-tiny" x="255" y="177" text-anchor="middle">0, 1, 2, 3, √9</text>

            <!-- S disjoint region -->
            <ellipse class="ns-region ns-S" data-set="S" cx="516" cy="146" rx="86" ry="74" />
            <text class="ns-label ns-label-S" x="516" y="132" text-anchor="middle">𝕊</text>
            <text class="ns-sublabel" x="516" y="154" text-anchor="middle">غير عادية (صماء)</text>
            <text class="ns-tiny" x="516" y="176" text-anchor="middle">√2 , π , e , ∛5</text>

            <!-- Sample hints inside rings -->
            <text class="ns-tiny" x="200" y="196" text-anchor="middle">−5, −1</text>
            <text class="ns-tiny" x="135" y="182" text-anchor="middle">0.75, −4/7</text>

            <!-- Disjoint badge -->
            <rect x="392" y="216" width="110" height="26" rx="13" class="ns-pill-bg" />
            <text class="ns-pill-text" x="447" y="233" text-anchor="middle">ℚ ∩ 𝕊 = ∅</text>
          </svg>
        </div>

        <div class="va-quick-pills" role="tablist" aria-label="اختيار المجموعة">
          ${["N", "Z", "Q", "S", "R"]
            .map(
              (k) =>
                `<button type="button" class="va-pill" data-set-btn="${k}">${NUMBER_SETS_INFO[k].symbol}</button>`
            )
            .join("")}
        </div>

        <div class="va-info-panel" id="va-ns-info" aria-live="polite"></div>

        <div class="va-divider"></div>

        <div class="va-line-head">
          <span class="va-line-title">مستقيم الأعداد الحقيقية التفاعلي</span>
          <span class="va-line-hint">اضغط على أي نقطة لفحص مجموعتها</span>
        </div>

        <div class="va-svg-wrap">
          <svg viewBox="0 0 640 120" class="va-svg" id="va-numline-svg"></svg>
        </div>
        <div class="va-point-info" id="va-pt-info" aria-live="polite"></div>
      </div>
    `;

    const eulerSvg = container.querySelector("#va-euler-svg");
    const infoEl = container.querySelector("#va-ns-info");
    const lineSvg = container.querySelector("#va-numline-svg");
    const ptInfoEl = container.querySelector("#va-pt-info");

    function renderNumberLine() {
      const minV = -5.8;
      const maxV = 4.0;
      const mapX = (v) => 36 + ((v - minV) / (maxV - minV)) * 568;
      const axisY = 66;

      let markup = `
        <line x1="22" y1="${axisY}" x2="618" y2="${axisY}" class="nl-axis" />
        <polygon points="622,${axisY} 611,${axisY - 5} 611,${axisY + 5}" class="nl-arrow" />
        <polygon points="18,${axisY} 29,${axisY - 5} 29,${axisY + 5}" class="nl-arrow" />
      `;

      for (let t = -5; t <= 3; t++) {
        const x = mapX(t);
        markup += `<line x1="${x.toFixed(1)}" y1="${axisY - 6}" x2="${x.toFixed(1)}" y2="${axisY + 6}" class="nl-tick" />`;
        markup += `<text x="${x.toFixed(1)}" y="${axisY + 26}" class="nl-tick-label" text-anchor="middle">${t < 0 ? "−" + Math.abs(t) : t}</text>`;
      }

      // Stagger labels slightly for close points so none overlap
      const labelOffsets = {
        n5: -22, f47: -22, z0: -40, d75: -22, p1: -40,
        r2: -22, c5: -44, p2: -22, r9: -22, pi: -42
      };

      NUMBER_LINE_POINTS.forEach((pt) => {
        const x = mapX(pt.val);
        const active = pt.id === selectedPointId;
        const isIrr = pt.set === "S";
        const dy = labelOffsets[pt.id] || -22;
        markup += `
          <g class="nl-point ${active ? "is-active" : ""} ${isIrr ? "is-amber" : "is-teal"}" data-pt="${pt.id}" tabindex="0" role="button" aria-label="النقطة ${pt.label}">
            <line x1="${x.toFixed(1)}" y1="${axisY}" x2="${x.toFixed(1)}" y2="${axisY + dy + 8}" class="nl-stem" />
            <circle cx="${x.toFixed(1)}" cy="${axisY}" r="${active ? 9 : 6.5}" class="nl-dot" />
            <circle cx="${x.toFixed(1)}" cy="${axisY}" r="18" fill="transparent" />
            <text x="${x.toFixed(1)}" y="${axisY + dy}" class="nl-pt-label" text-anchor="middle">${pt.label}</text>
          </g>
        `;
      });

      lineSvg.innerHTML = markup;
      lineSvg.querySelectorAll("[data-pt]").forEach((g) => {
        const handleSelect = () => {
          selectedPointId = g.getAttribute("data-pt");
          const pt = NUMBER_LINE_POINTS.find((p) => p.id === selectedPointId);
          if (pt) selectedSet = pt.set;
          updateUI();
        };
        g.addEventListener("click", handleSelect);
        g.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleSelect();
          }
        });
      });
    }

    function updateUI() {
      eulerSvg.querySelectorAll(".ns-region").forEach((el) => {
        el.classList.toggle("is-active", el.getAttribute("data-set") === selectedSet);
      });
      container.querySelectorAll("[data-set-btn]").forEach((btn) => {
        const k = btn.getAttribute("data-set-btn");
        btn.classList.toggle("is-active", k === selectedSet);
        btn.setAttribute("aria-selected", k === selectedSet ? "true" : "false");
      });

      const info = NUMBER_SETS_INFO[selectedSet];
      const tex = TEX();
      infoEl.innerHTML = `
        <div class="va-info-head">
          <span class="va-info-sym ${selectedSet === "S" ? "is-amber" : "is-teal"}">${tex.renderInlineMath(info.symbol)}</span>
          <strong>${tex.escapeHtml(info.title)}</strong>
        </div>
        <p class="va-info-cond">${tex.renderInlineText(info.cond)}</p>
        <div class="va-info-examples">
          <span class="va-ex-label">أمثلة:</span>
          ${tex.renderInlineMath(info.examples)}
        </div>
      `;

      renderNumberLine();
      const pt = NUMBER_LINE_POINTS.find((p) => p.id === selectedPointId) || NUMBER_LINE_POINTS[0];
      const setMeta = NUMBER_SETS_INFO[pt.set];
      ptInfoEl.innerHTML = `
        <div class="va-pt-row">
          <span class="va-pt-val">${tex.renderInlineMath(pt.tex)}</span>
          <span class="va-pt-set ${pt.set === "S" ? "is-amber" : "is-teal"}">${tex.renderInlineMath(pt.set === "S" ? "∈ 𝕊" : "∈ " + setMeta.symbol)}</span>
        </div>
        <p class="va-pt-reason">${tex.renderInlineText(pt.reason)}</p>
      `;
    }

    eulerSvg.querySelectorAll(".ns-region").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        selectedSet = el.getAttribute("data-set");
        updateUI();
      });
    });

    container.querySelectorAll("[data-set-btn]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedSet = btn.getAttribute("data-set-btn");
        updateUI();
      });
    });

    updateUI();
  }

  const SPECIAL_ANGLES = [
    { deg: 0, rad: "0", sin: "0", cos: "1", tan: "0" },
    { deg: 30, rad: "\\frac{π}{6}", sin: "\\frac{1}{2}", cos: "\\frac{\\sqrt{3}}{2}", tan: "\\frac{\\sqrt{3}}{3}" },
    { deg: 45, rad: "\\frac{π}{4}", sin: "\\frac{\\sqrt{2}}{2}", cos: "\\frac{\\sqrt{2}}{2}", tan: "1" },
    { deg: 60, rad: "\\frac{π}{3}", sin: "\\frac{\\sqrt{3}}{2}", cos: "\\frac{1}{2}", tan: "\\sqrt{3}" },
    { deg: 90, rad: "\\frac{π}{2}", sin: "1", cos: "0", tan: "\\text{غير معرّف}" },
    { deg: 120, rad: "\\frac{2π}{3}", sin: "\\frac{\\sqrt{3}}{2}", cos: "−\\frac{1}{2}", tan: "−\\sqrt{3}" },
    { deg: 135, rad: "\\frac{3π}{4}", sin: "\\frac{\\sqrt{2}}{2}", cos: "−\\frac{\\sqrt{2}}{2}", tan: "−1" },
    { deg: 150, rad: "\\frac{5π}{6}", sin: "\\frac{1}{2}", cos: "−\\frac{\\sqrt{3}}{2}", tan: "−\\frac{\\sqrt{3}}{3}" },
    { deg: 180, rad: "π", sin: "0", cos: "−1", tan: "0" },
    { deg: 210, rad: "\\frac{7π}{6}", sin: "−\\frac{1}{2}", cos: "−\\frac{\\sqrt{3}}{2}", tan: "\\frac{\\sqrt{3}}{3}" },
    { deg: 225, rad: "\\frac{5π}{4}", sin: "−\\frac{\\sqrt{2}}{2}", cos: "−\\frac{\\sqrt{2}}{2}", tan: "1" },
    { deg: 240, rad: "\\frac{4π}{3}", sin: "−\\frac{\\sqrt{3}}{2}", cos: "−\\frac{1}{2}", tan: "\\sqrt{3}" },
    { deg: 270, rad: "\\frac{3π}{2}", sin: "−1", cos: "0", tan: "\\text{غير معرّف}" },
    { deg: 300, rad: "\\frac{5π}{3}", sin: "−\\frac{\\sqrt{3}}{2}", cos: "\\frac{1}{2}", tan: "−\\sqrt{3}" },
    { deg: 315, rad: "\\frac{7π}{4}", sin: "−\\frac{\\sqrt{2}}{2}", cos: "\\frac{\\sqrt{2}}{2}", tan: "−1" },
    { deg: 330, rad: "\\frac{11π}{6}", sin: "−\\frac{1}{2}", cos: "\\frac{\\sqrt{3}}{2}", tan: "−\\frac{\\sqrt{3}}{3}" },
    { deg: 360, rad: "2π", sin: "0", cos: "1", tan: "0" }
  ];

  function quadrantInfo(deg) {
    if (deg === 0 || deg === 90 || deg === 180 || deg === 270 || deg === 360) {
      return { q: 0, label: "على المحور الإحداثي", signs: "إحدى النسب = 0" };
    }
    if (deg < 90) return { q: 1, label: "الربع الأول (I)", signs: "sin (+) ، cos (+) ، tan (+)" };
    if (deg < 180) return { q: 2, label: "الربع الثاني (II)", signs: "sin (+) ، cos (−) ، tan (−)" };
    if (deg < 270) return { q: 3, label: "الربع الثالث (III)", signs: "sin (−) ، cos (−) ، tan (+)" };
    return { q: 4, label: "الربع الرابع (IV)", signs: "sin (−) ، cos (+) ، tan (−)" };
  }

  function mountUnitCircleAid(container) {
    let selectedDeg = 30;
    let unitMode = "DEG";
    let dragging = false;

    container.innerHTML = `
      <div class="va-card" data-va="unit_circle">
        <div class="va-header">
          <div>
            <h4 class="va-title">الدائرة المثلثية التفاعلية (الدرجات ° / الراديان rad)</h4>
            <p class="va-subtitle">اسحب النقطة على الدائرة أو اضغط على أي زاوية شهيرة لمشاهدة الإسقاطات والإشارات والقيم الدقيقة.</p>
          </div>
          <div class="va-unit-toggle" role="group" aria-label="وحدة الزاوية">
            <button type="button" class="va-unit-btn is-active" data-unit="DEG">DEG °</button>
            <button type="button" class="va-unit-btn" data-unit="RAD">RAD</button>
          </div>
        </div>

        <div class="va-uc-layout">
          <div class="va-svg-wrap va-uc-wrap">
            <svg viewBox="0 0 360 360" class="va-svg va-uc-svg" id="va-uc-svg"></svg>
          </div>
          <div class="va-uc-readout" id="va-uc-readout" aria-live="polite"></div>
        </div>

        <div class="va-angle-chips" id="va-angle-chips"></div>
      </div>
    `;

    const svg = container.querySelector("#va-uc-svg");
    const readout = container.querySelector("#va-uc-readout");
    const chipsWrap = container.querySelector("#va-angle-chips");

    const cx = 180;
    const cy = 180;
    const R = 122;

    function getNearestSpecial(deg) {
      let norm = ((deg % 360) + 360) % 360;
      if (deg >= 355) return SPECIAL_ANGLES[SPECIAL_ANGLES.length - 1];
      let best = SPECIAL_ANGLES[0];
      let bestDiff = 999;
      for (let i = 0; i < SPECIAL_ANGLES.length; i++) {
        const d = Math.abs(SPECIAL_ANGLES[i].deg - norm);
        if (d < bestDiff) {
          bestDiff = d;
          best = SPECIAL_ANGLES[i];
        }
      }
      return best;
    }

    function renderCircle() {
      const ang = SPECIAL_ANGLES.find((a) => a.deg === selectedDeg) || SPECIAL_ANGLES[1];
      const rad = (ang.deg * Math.PI) / 180;
      const px = cx + R * Math.cos(rad);
      const py = cy - R * Math.sin(rad);
      const qMeta = quadrantInfo(ang.deg);

      // Quadrant highlight sector
      let qRect = "";
      if (qMeta.q === 1) qRect = `<rect x="${cx}" y="${cy - R - 20}" width="${R + 20}" height="${R + 20}" class="uc-q-highlight" />`;
      if (qMeta.q === 2) qRect = `<rect x="${cx - R - 20}" y="${cy - R - 20}" width="${R + 20}" height="${R + 20}" class="uc-q-highlight" />`;
      if (qMeta.q === 3) qRect = `<rect x="${cx - R - 20}" y="${cy}" width="${R + 20}" height="${R + 20}" class="uc-q-highlight" />`;
      if (qMeta.q === 4) qRect = `<rect x="${cx}" y="${cy}" width="${R + 20}" height="${R + 20}" class="uc-q-highlight" />`;

      // Angle arc path
      const arcR = 34;
      const ax = cx + arcR * Math.cos(rad);
      const ay = cy - arcR * Math.sin(rad);
      const largeArc = ang.deg > 180 ? 1 : 0;
      const arcPath = ang.deg === 0
        ? ""
        : ang.deg === 360
          ? `<circle cx="${cx}" cy="${cy}" r="${arcR}" class="uc-arc" />`
          : `<path d="M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 ${largeArc} 0 ${ax.toFixed(1)} ${ay.toFixed(1)}" class="uc-arc" />`;

      let dots = "";
      SPECIAL_ANGLES.slice(0, 16).forEach((a) => {
        const ar = (a.deg * Math.PI) / 180;
        const dx = cx + R * Math.cos(ar);
        const dy = cy - R * Math.sin(ar);
        const isSel = a.deg === ang.deg || (ang.deg === 360 && a.deg === 0);
        dots += `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="${isSel ? 7 : 3.6}" class="uc-snap-dot ${isSel ? "is-active" : ""}" data-ang="${a.deg}" />`;
      });

      svg.innerHTML = `
        ${qRect}
        <!-- Axes -->
        <line x1="22" y1="${cy}" x2="338" y2="${cy}" class="uc-axis" />
        <line x1="${cx}" y1="22" x2="${cx}" y2="338" class="uc-axis" />
        <text x="344" y="${cy + 5}" class="uc-axis-lbl">cos</text>
        <text x="${cx}" y="15" class="uc-axis-lbl" text-anchor="middle">sin</text>

        <!-- Quadrant watermarks -->
        <text x="268" y="88" class="uc-q-lbl">I (+,+)</text>
        <text x="92" y="88" class="uc-q-lbl" text-anchor="end">II (−,+)</text>
        <text x="92" y="282" class="uc-q-lbl" text-anchor="end">III (−,−)</text>
        <text x="268" y="282" class="uc-q-lbl">IV (+,−)</text>

        <!-- Main circle -->
        <circle cx="${cx}" cy="${cy}" r="${R}" class="uc-ring" />
        ${arcPath}

        <!-- Cos projection (horizontal) -->
        <line x1="${cx}" y1="${cy}" x2="${px.toFixed(1)}" y2="${cy}" class="uc-proj-cos" />
        <!-- Sin projection (vertical) -->
        <line x1="${px.toFixed(1)}" y1="${cy}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" class="uc-proj-sin" />
        <!-- Dashed guide to y-axis -->
        <line x1="${cx}" y1="${py.toFixed(1)}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" class="uc-guide" />

        <!-- Radius vector -->
        <line x1="${cx}" y1="${cy}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" class="uc-radius" />

        ${dots}

        <!-- Interactive Handle -->
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="10" class="uc-handle" />
        <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="22" fill="transparent" class="uc-handle-hit" />
      `;

      const tex = TEX();
      const angleExpr = unitMode === "DEG" ? `${ang.deg}^\\circ` : `${ang.rad}\\text{ rad}`;
      const secondaryExpr = unitMode === "DEG" ? `${ang.rad}\\text{ rad}` : `${ang.deg}^\\circ`;

      readout.innerHTML = `
        <div class="uc-readout-top">
          <span class="uc-angle-main">${tex.renderInlineMath(`\\theta = ${angleExpr}`)}</span>
          <span class="uc-angle-alt">المكافئ: ${tex.renderInlineMath(secondaryExpr)}</span>
        </div>
        <div class="uc-quad-badge">${tex.escapeHtml(qMeta.label)} · <bdi dir="ltr">${tex.escapeHtml(qMeta.signs)}</bdi></div>
        <div class="uc-values-grid">
          <div class="uc-val-item is-sin">
            <span class="uc-val-lbl">${tex.renderInlineMath(`\\sin(${angleExpr})`)}</span>
            <span class="uc-val-num">${tex.renderInlineMath(ang.sin)}</span>
          </div>
          <div class="uc-val-item is-cos">
            <span class="uc-val-lbl">${tex.renderInlineMath(`\\cos(${angleExpr})`)}</span>
            <span class="uc-val-num">${tex.renderInlineMath(ang.cos)}</span>
          </div>
          <div class="uc-val-item is-tan">
            <span class="uc-val-lbl">${tex.renderInlineMath(`\\tan(${angleExpr})`)}</span>
            <span class="uc-val-num">${tex.renderInlineMath(ang.tan)}</span>
          </div>
        </div>
        <p class="uc-unit-note">تنبيه امتحاني: عند التعامل مع النسب المثلثية، احرص دائماً على التحقق من وضع الوحدة (${unitMode === "DEG" ? "الدرجات °" : "الراديان rad"}).</p>
      `;

      chipsWrap.querySelectorAll("[data-chip-deg]").forEach((btn) => {
        btn.classList.toggle("is-active", Number(btn.getAttribute("data-chip-deg")) === ang.deg);
      });
    }

    function renderChips() {
      const tex = TEX();
      chipsWrap.innerHTML = SPECIAL_ANGLES.map((a) => {
        const lbl = unitMode === "DEG" ? `${a.deg}°` : tex.renderInlineMath(a.rad);
        return `<button type="button" class="uc-chip" data-chip-deg="${a.deg}">${lbl}</button>`;
      }).join("");
      chipsWrap.querySelectorAll("[data-chip-deg]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedDeg = Number(btn.getAttribute("data-chip-deg"));
          renderCircle();
        });
      });
    }

    function updateFromPointer(e) {
      const rect = svg.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 360;
      const y = ((e.clientY - rect.top) / rect.height) * 360;
      let deg = (Math.atan2(cy - y, x - cx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      selectedDeg = getNearestSpecial(deg).deg;
      renderCircle();
    }

    svg.addEventListener("pointerdown", (e) => {
      dragging = true;
      svg.setPointerCapture && svg.setPointerCapture(e.pointerId);
      updateFromPointer(e);
    });
    svg.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      updateFromPointer(e);
    });
    const endDrag = () => { dragging = false; };
    svg.addEventListener("pointerup", endDrag);
    svg.addEventListener("pointercancel", endDrag);

    container.querySelectorAll("[data-unit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        unitMode = btn.getAttribute("data-unit");
        container.querySelectorAll("[data-unit]").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderChips();
        renderCircle();
      });
    });

    renderChips();
    renderCircle();
  }

  window.MASAR_VISUAL_AIDS = {
    registry: {
      number_sets: {
        id: "number_sets",
        title: "مخطط المجموعات العددية ومستقيم الأعداد",
        mount: mountNumberSetsAid
      },
      unit_circle: {
        id: "unit_circle",
        title: "الدائرة المثلثية التفاعلية",
        mount: mountUnitCircleAid
      }
    },
    mount(id, container, config) {
      const item = this.registry[id];
      if (!item || !container) return false;
      item.mount(container, config || {});
      return true;
    }
  };
})();
