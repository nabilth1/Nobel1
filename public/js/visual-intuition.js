"use strict";

/*
 * Original Visual Intuition & Interactive Geometry Labs
 * Inspired by visual-first, hands-on mathematics learning (100% original code & copy).
 * Registers into window.MASAR_VISUAL_AIDS:
 *  1) right-triangle-explorer  (interactive angle slider + clickable hypotenuse/opposite/adjacent sides with audio cues!)
 *  2) area-identity-explorer   (visual geometric proof of (a + b)² = a² + 2ab + b²)
 *  3) sequence-bars-explorer   (interactive Arithmetic vs Geometric step bars)
 *  4) matrix-area-explorer     (interactive 2×2 determinant signed area & diagonal highlighter)
 * ZERO tables, ZERO comparisons, ZERO purple.
 */
(function () {
  const TEX = () => window.MASAR_TEX;
  const VA = window.MASAR_VISUAL_AIDS;
  if (!VA || !VA.registry) return;

  const fmt = (n) => {
    const r = Math.round(Number(n) * 100) / 100;
    return Object.is(r, -0) ? "0" : String(r);
  };

  function speakCue(cueId, label, text) {
    if (window.MASAR_AUDIO && typeof window.MASAR_AUDIO.playCue === "function") {
      window.MASAR_AUDIO.playCue({ cueId, label, text });
    }
  }

  /* =====================================================================
   * 1) right-triangle-explorer (Angles, Sides & Hypotenuse + Spotlight Cue)
   * ===================================================================== */
  function mountRightTriangleExplorer(container, cfg) {
    let theta = typeof cfg.deg === "number" ? cfg.deg : 35;
    let activePart = "hyp"; // "hyp" | "opp" | "adj" | "ang"

    const parts = {
      hyp: { label: "الوتر (c)", text: "الوتر هو أطول ضلع في المثلث القائم، ويقابل الزاوية القائمة دائماً." },
      opp: { label: "المقابل (a)", text: "الضلع المقابل للزاوية θ، ويحدّد قيمة جيب الزاوية sin θ = المقابل ÷ الوتر." },
      adj: { label: "المجاور (b)", text: "الضلع المجاور للزاوية θ، ويحدّد قيمة تجيب الزاوية cos θ = المجاور ÷ الوتر." },
      ang: { label: "الزاوية (θ)", text: "كلما كبُرت الزاوية θ زاد المقابل وقصر المجاور مع بقاء الوتر ثابتاً." }
    };

    container.innerHTML = `
      <div class="va-card" data-va="right-triangle-explorer">
        <div class="va-header">
          <div>
            <h4 class="va-title">${TEX().escapeHtml(cfg.title || "مختبر المثلث القائم والزاوية والوتر")}</h4>
            <p class="va-subtitle">حرّك الزاوية θ أو اضغط على أي ضلع لإبرازه بالدائرة الحمراء والاستماع لوظيفته.</p>
          </div>
          <span class="va-badge">حدس بصري</span>
        </div>

        <div class="va-svg-wrap">
          <svg viewBox="0 0 420 230" class="va-svg vi-tri-svg" data-tri-svg role="img" aria-label="مثلث قائم الزاوية تفاعلي"></svg>
        </div>

        <div class="va-quick-pills" role="group" aria-label="إبراز عنصر في المثلث">
          <button type="button" class="va-pill" data-tri-part="hyp" data-cue="tri-hyp">الوتر</button>
          <button type="button" class="va-pill" data-tri-part="opp" data-cue="tri-opp">المقابل</button>
          <button type="button" class="va-pill" data-tri-part="adj" data-cue="tri-adj">المجاور</button>
          <button type="button" class="va-pill" data-tri-part="ang" data-cue="tri-ang">الزاوية θ</button>
        </div>

        <div class="va-controls-row">
          <label class="va-slider-lbl">الزاوية θ (<strong data-tri-deg>${theta}°</strong>)
            <input type="range" min="15" max="75" step="1" value="${theta}" data-tri-slider />
          </label>
        </div>

        <div class="va-info-panel" data-tri-info aria-live="polite"></div>
      </div>
    `;

    const svg = container.querySelector("[data-tri-svg]");
    const degEl = container.querySelector("[data-tri-deg]");
    const slider = container.querySelector("[data-tri-slider]");
    const infoEl = container.querySelector("[data-tri-info]");

    function render() {
      const rad = (theta * Math.PI) / 180;
      const hypLen = 175;
      const ax = 90;
      const ay = 192;
      const adjLen = hypLen * Math.cos(rad);
      const oppLen = hypLen * Math.sin(rad);
      const bx = ax + adjLen;
      const by = ay;
      const cx = bx;
      const cy = ay - oppLen;

      const sinV = Math.sin(rad);
      const cosV = Math.cos(rad);
      const tanV = Math.tan(rad);

      const arcR = 34;
      const arcX = ax + arcR * Math.cos(rad);
      const arcY = ay - arcR * Math.sin(rad);

      const midHypX = (ax + cx) / 2 - 14;
      const midHypY = (ay + cy) / 2 - 8;
      const midAdjX = (ax + bx) / 2;
      const midOppY = (by + cy) / 2;

      svg.innerHTML = `
        <polygon points="${ax},${ay} ${bx.toFixed(1)},${by} ${cx.toFixed(1)},${cy.toFixed(1)}" class="vi-tri-fill" />
        <!-- Right angle marker -->
        <polyline points="${(bx - 16).toFixed(1)},${by} ${(bx - 16).toFixed(1)},${by - 16} ${bx.toFixed(1)},${by - 16}" class="vi-right-angle" />
        <!-- Angle arc -->
        <path d="M ${ax + arcR} ${ay} A ${arcR} ${arcR} 0 0 0 ${arcX.toFixed(1)} ${arcY.toFixed(1)}" class="vi-angle-arc ${activePart === "ang" ? "is-lit" : ""}" />
        <!-- Sides -->
        <line x1="${ax}" y1="${ay}" x2="${bx.toFixed(1)}" y2="${by}" class="vi-side vi-adj ${activePart === "adj" ? "is-lit" : ""}" data-tri-svg-part="adj" />
        <line x1="${bx.toFixed(1)}" y1="${by}" x2="${cx.toFixed(1)}" y2="${cy.toFixed(1)}" class="vi-side vi-opp ${activePart === "opp" ? "is-lit" : ""}" data-tri-svg-part="opp" />
        <line x1="${ax}" y1="${ay}" x2="${cx.toFixed(1)}" y2="${cy.toFixed(1)}" class="vi-side vi-hyp ${activePart === "hyp" ? "is-lit" : ""}" data-tri-svg-part="hyp" />
        <!-- Corner dots -->
        <circle cx="${ax}" cy="${ay}" r="5.5" class="vi-dot" />
        <circle cx="${bx.toFixed(1)}" cy="${by}" r="4.5" class="vi-dot is-muted" />
        <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6" class="vi-dot is-accent" />
        <!-- Labels -->
        <text x="${midHypX.toFixed(1)}" y="${midHypY.toFixed(1)}" class="vi-lbl ${activePart === "hyp" ? "is-lit" : ""}" text-anchor="middle">الوتر = 1</text>
        <text x="${midAdjX.toFixed(1)}" y="${ay + 22}" class="vi-lbl ${activePart === "adj" ? "is-lit" : ""}" text-anchor="middle">المجاور = ${fmt(cosV)}</text>
        <text x="${(bx + 12).toFixed(1)}" y="${midOppY.toFixed(1)}" class="vi-lbl ${activePart === "opp" ? "is-lit" : ""}" text-anchor="start">المقابل = ${fmt(sinV)}</text>
        <text x="${ax + 44}" y="${ay - 10}" class="vi-lbl ${activePart === "ang" ? "is-lit" : ""}">θ=${theta}°</text>
      `;

      if (degEl) degEl.textContent = theta + "°";

      container.querySelectorAll("[data-tri-part]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.getAttribute("data-tri-part") === activePart);
      });

      const meta = parts[activePart] || parts.hyp;
      const tex = TEX();
      infoEl.innerHTML = `
        <div class="va-info-head">
          <span class="va-info-sym is-teal">${tex.escapeHtml(meta.label)}</span>
          <strong>${tex.escapeHtml(meta.text)}</strong>
        </div>
        <div class="vi-ratios-row">
          <span class="vi-ratio-pill">${tex.renderInlineMath(`\\sin(${theta}^\\circ) ≈ ${fmt(sinV)}`)}</span>
          <span class="vi-ratio-pill">${tex.renderInlineMath(`\\cos(${theta}^\\circ) ≈ ${fmt(cosV)}`)}</span>
          <span class="vi-ratio-pill">${tex.renderInlineMath(`\\tan(${theta}^\\circ) ≈ ${fmt(tanV)}`)}</span>
        </div>
      `;

      svg.querySelectorAll("[data-tri-svg-part]").forEach((el) => {
        el.addEventListener("click", () => {
          const p = el.getAttribute("data-tri-svg-part");
          activePart = p;
          render();
          speakCue(`tri-${p}`, parts[p].label, parts[p].text);
        });
      });
    }

    container.querySelectorAll("[data-tri-part]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = btn.getAttribute("data-tri-part");
        activePart = p;
        render();
        speakCue(`tri-${p}`, parts[p].label, parts[p].text);
      });
    });

    if (slider) {
      slider.addEventListener("input", (e) => {
        theta = Number(e.target.value);
        render();
      });
    }

    render();
  }

  /* =====================================================================
   * 2) area-identity-explorer  (Visual geometric proof of (a + b)²)
   * ===================================================================== */
  function mountAreaIdentityExplorer(container, cfg) {
    let a = typeof cfg.a === "number" ? cfg.a : 4;
    let b = typeof cfg.b === "number" ? cfg.b : 2;
    let lit = "all"; // "all" | "a2" | "ab" | "b2"

    container.innerHTML = `
      <div class="va-card" data-va="area-identity-explorer">
        <div class="va-header">
          <div>
            <h4 class="va-title">${TEX().escapeHtml(cfg.title || "البرهان الهندسي البصري للمتطابقة (a + b)²")}</h4>
            <p class="va-subtitle">اسحب قيمتي a وb لترى كيف يتكوّن المربّع الكبير من 4 مساحات ولا يختفي الحد الأوسط 2ab أبداً.</p>
          </div>
          <span class="va-badge">حدس بصري</span>
        </div>
        <div class="va-svg-wrap">
          <svg viewBox="0 0 300 260" class="va-svg vi-area-svg" data-area-svg></svg>
        </div>
        <div class="va-quick-pills">
          <button type="button" class="va-pill" data-area-lit="all">الكل</button>
          <button type="button" class="va-pill" data-area-lit="a2">a²</button>
          <button type="button" class="va-pill" data-area-lit="ab">الحدّ الأوسط 2ab</button>
          <button type="button" class="va-pill" data-area-lit="b2">b²</button>
        </div>
        <div class="va-controls-row">
          <label class="va-slider-lbl">a (<strong data-area-a>${a}</strong>) <input type="range" min="1" max="6" step="1" value="${a}" data-area-sa /></label>
          <label class="va-slider-lbl">b (<strong data-area-b>${b}</strong>) <input type="range" min="1" max="5" step="1" value="${b}" data-area-sb /></label>
        </div>
        <div class="va-info-panel" data-area-info aria-live="polite"></div>
      </div>
    `;

    const svg = container.querySelector("[data-area-svg]");
    const infoEl = container.querySelector("[data-area-info]");
    const aLbl = container.querySelector("[data-area-a]");
    const bLbl = container.querySelector("[data-area-b]");

    function render() {
      const total = a + b;
      const sidePx = 190;
      const ox = 55;
      const oy = 32;
      const aPx = (a / total) * sidePx;
      const bPx = (b / total) * sidePx;

      svg.innerHTML = `
        <rect x="${ox}" y="${oy}" width="${aPx.toFixed(1)}" height="${aPx.toFixed(1)}" class="vi-box-a2 ${lit === "all" || lit === "a2" ? "is-lit" : "is-dim"}" />
        <rect x="${(ox + aPx).toFixed(1)}" y="${oy}" width="${bPx.toFixed(1)}" height="${aPx.toFixed(1)}" class="vi-box-ab ${lit === "all" || lit === "ab" ? "is-lit" : "is-dim"}" />
        <rect x="${ox}" y="${(oy + aPx).toFixed(1)}" width="${aPx.toFixed(1)}" height="${bPx.toFixed(1)}" class="vi-box-ab ${lit === "all" || lit === "ab" ? "is-lit" : "is-dim"}" />
        <rect x="${(ox + aPx).toFixed(1)}" y="${(oy + aPx).toFixed(1)}" width="${bPx.toFixed(1)}" height="${bPx.toFixed(1)}" class="vi-box-b2 ${lit === "all" || lit === "b2" ? "is-lit" : "is-dim"}" />

        <text x="${(ox + aPx / 2).toFixed(1)}" y="${(oy + aPx / 2 + 5).toFixed(1)}" class="vi-box-txt" text-anchor="middle">a²=${a * a}</text>
        <text x="${(ox + aPx + bPx / 2).toFixed(1)}" y="${(oy + aPx / 2 + 5).toFixed(1)}" class="vi-box-txt" text-anchor="middle">ab=${a * b}</text>
        <text x="${(ox + aPx / 2).toFixed(1)}" y="${(oy + aPx + bPx / 2 + 5).toFixed(1)}" class="vi-box-txt" text-anchor="middle">ab=${a * b}</text>
        <text x="${(ox + aPx + bPx / 2).toFixed(1)}" y="${(oy + aPx + bPx / 2 + 5).toFixed(1)}" class="vi-box-txt" text-anchor="middle">b²=${b * b}</text>

        <text x="${(ox + aPx / 2).toFixed(1)}" y="${oy - 8}" class="vi-dim-lbl" text-anchor="middle">a = ${a}</text>
        <text x="${(ox + aPx + bPx / 2).toFixed(1)}" y="${oy - 8}" class="vi-dim-lbl" text-anchor="middle">b = ${b}</text>
        <text x="${ox - 10}" y="${(oy + aPx / 2 + 4).toFixed(1)}" class="vi-dim-lbl" text-anchor="end">${a}</text>
        <text x="${ox - 10}" y="${(oy + aPx + bPx / 2 + 4).toFixed(1)}" class="vi-dim-lbl" text-anchor="end">${b}</text>
      `;

      if (aLbl) aLbl.textContent = String(a);
      if (bLbl) bLbl.textContent = String(b);
      container.querySelectorAll("[data-area-lit]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.getAttribute("data-area-lit") === lit);
      });

      const tex = TEX();
      infoEl.innerHTML = `
        <div class="va-info-examples">
          <span class="va-ex-label">المساحة الكلية:</span>
          ${tex.renderInlineMath(`(${a} + ${b})^{2} = ${a * a} + 2(${a * b}) + ${b * b} = ${total * total}`)}
        </div>
      `;
    }

    container.querySelectorAll("[data-area-lit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        lit = btn.getAttribute("data-area-lit");
        render();
      });
    });
    container.querySelector("[data-area-sa]")?.addEventListener("input", (e) => { a = Number(e.target.value); render(); });
    container.querySelector("[data-area-sb]")?.addEventListener("input", (e) => { b = Number(e.target.value); render(); });
    render();
  }

  /* =====================================================================
   * 3) sequence-bars-explorer  (Arithmetic vs Geometric visual intuition)
   * ===================================================================== */
  function mountSequenceBarsExplorer(container, cfg) {
    let mode = "arith"; // "arith" | "geom"
    let first = 2;
    let step = 2;

    container.innerHTML = `
      <div class="va-card" data-va="sequence-bars-explorer">
        <div class="va-header">
          <div>
            <h4 class="va-title">${TEX().escapeHtml(cfg.title || "نمو المتتالية بصرياً (حسابية / هندسية)")}</h4>
            <p class="va-subtitle">بدّل بين المتتالية الحسابية والهندسية وراقب كيف ترتفع الأعمدة (جمع ثابت أم ضرب ثابت).</p>
          </div>
          <div class="va-unit-toggle">
            <button type="button" class="va-unit-btn is-active" data-seq-mode="arith">حسابية (+d)</button>
            <button type="button" class="va-unit-btn" data-seq-mode="geom">هندسية (×q)</button>
          </div>
        </div>
        <div class="va-svg-wrap">
          <svg viewBox="0 0 460 190" class="va-svg" data-seq-svg></svg>
        </div>
        <div class="va-controls-row">
          <label class="va-slider-lbl">الحد الأول (<strong data-seq-a1>${first}</strong>) <input type="range" min="1" max="5" step="1" value="${first}" data-seq-sa1 /></label>
          <label class="va-slider-lbl"><span data-seq-plbl>الأساس d</span> (<strong data-seq-p>${step}</strong>) <input type="range" min="1" max="3" step="0.5" value="${step}" data-seq-sp /></label>
        </div>
        <div class="va-info-panel" data-seq-info aria-live="polite"></div>
      </div>
    `;

    const svg = container.querySelector("[data-seq-svg]");
    const infoEl = container.querySelector("[data-seq-info]");
    const a1El = container.querySelector("[data-seq-a1]");
    const pEl = container.querySelector("[data-seq-p]");
    const pLbl = container.querySelector("[data-seq-plbl]");

    function render() {
      const vals = [];
      for (let i = 0; i < 6; i++) {
        vals.push(mode === "arith" ? first + i * step : first * Math.pow(step, i));
      }
      const maxV = Math.max(1, ...vals);
      const baseY = 156;
      const chartH = 122;
      const barW = 46;
      const gap = 22;
      const startX = 36;

      let markup = `<line x1="20" y1="${baseY}" x2="444" y2="${baseY}" class="nl-axis" />`;
      vals.forEach((v, i) => {
        const h = Math.max(6, (v / maxV) * chartH);
        const x = startX + i * (barW + gap);
        const y = baseY - h;
        markup += `
          <rect x="${x}" y="${y.toFixed(1)}" width="${barW}" height="${h.toFixed(1)}" rx="6" class="${mode === "arith" ? "vi-bar-teal" : "vi-bar-amber"}" />
          <text x="${x + barW / 2}" y="${(y - 6).toFixed(1)}" class="vi-bar-val" text-anchor="middle">${fmt(v)}</text>
          <text x="${x + barW / 2}" y="${baseY + 20}" class="nl-tick-label" text-anchor="middle">u${i + 1}</text>
        `;
      });
      svg.innerHTML = markup;

      if (a1El) a1El.textContent = fmt(first);
      if (pEl) pEl.textContent = fmt(step);
      if (pLbl) pLbl.textContent = mode === "arith" ? "الأساس d" : "الأساس q";
      container.querySelectorAll("[data-seq-mode]").forEach((b) => {
        b.classList.toggle("is-active", b.getAttribute("data-seq-mode") === mode);
      });

      const sum = vals.reduce((acc, v) => acc + v, 0);
      infoEl.innerHTML = `
        <div class="va-info-examples">
          <span class="va-ex-label">${mode === "arith" ? "زيادة خطية ثابتة:" : "تضاعف هندسي سريع:"}</span>
          <span>مجموع أول 6 حدود = <strong>${fmt(sum)}</strong></span>
        </div>
      `;
    }

    container.querySelectorAll("[data-seq-mode]").forEach((b) => {
      b.addEventListener("click", () => {
        mode = b.getAttribute("data-seq-mode");
        render();
      });
    });
    container.querySelector("[data-seq-sa1]")?.addEventListener("input", (e) => { first = Number(e.target.value); render(); });
    container.querySelector("[data-seq-sp]")?.addEventListener("input", (e) => { step = Number(e.target.value); render(); });
    render();
  }

  /* =====================================================================
   * 4) matrix-area-explorer  (Interactive 2×2 determinant diagonal & area)
   * ===================================================================== */
  function mountMatrixAreaExplorer(container, cfg) {
    let a = 3, b = 1, c = 1, d = 2;
    let litDiag = "main"; // "main" | "sec" | "both"

    container.innerHTML = `
      <div class="va-card" data-va="matrix-area-explorer">
        <div class="va-header">
          <div>
            <h4 class="va-title">${TEX().escapeHtml(cfg.title || "حدس المحدد 2×2 (الأقطار والمساحة)")}</h4>
            <p class="va-subtitle">اضغط لإبراز القطر الرئيسي (a·d) أو القطر الثانوي (b·c) ولاحظ كيف يساوي المحدد المساحة الموقّعة لمتوازي الأضلاع.</p>
          </div>
          <span class="va-badge">حدس بصري</span>
        </div>
        <div class="vi-det-layout">
          <div class="vi-mat-box" data-det-mat></div>
          <div class="va-svg-wrap vi-det-svg-wrap">
            <svg viewBox="0 0 240 190" class="va-svg" data-det-svg></svg>
          </div>
        </div>
        <div class="va-quick-pills">
          <button type="button" class="va-pill" data-det-lit="main">القطر الرئيسي (+ad)</button>
          <button type="button" class="va-pill" data-det-lit="sec">القطر الثانوي (−bc)</button>
          <button type="button" class="va-pill" data-det-lit="both">الكل</button>
        </div>
        <div class="va-controls-row">
          <label class="va-slider-lbl">a=<strong data-dm="a">${a}</strong> <input type="range" min="-3" max="4" step="1" value="${a}" data-ds="a" /></label>
          <label class="va-slider-lbl">b=<strong data-dm="b">${b}</strong> <input type="range" min="-3" max="4" step="1" value="${b}" data-ds="b" /></label>
          <label class="va-slider-lbl">c=<strong data-dm="c">${c}</strong> <input type="range" min="-3" max="4" step="1" value="${c}" data-ds="c" /></label>
          <label class="va-slider-lbl">d=<strong data-dm="d">${d}</strong> <input type="range" min="-3" max="4" step="1" value="${d}" data-ds="d" /></label>
        </div>
        <div class="va-info-panel" data-det-info aria-live="polite"></div>
      </div>
    `;

    const matEl = container.querySelector("[data-det-mat]");
    const svg = container.querySelector("[data-det-svg]");
    const infoEl = container.querySelector("[data-det-info]");

    function render() {
      const det = a * d - b * c;
      const mainCls = litDiag === "main" || litDiag === "both" ? "is-main-lit" : "";
      const secCls = litDiag === "sec" || litDiag === "both" ? "is-sec-lit" : "";

      matEl.innerHTML = `
        <div class="vi-mat-grid" dir="ltr">
          <span class="vi-mat-cell ${mainCls}">${a}</span>
          <span class="vi-mat-cell ${secCls}">${b}</span>
          <span class="vi-mat-cell ${secCls}">${c}</span>
          <span class="vi-mat-cell ${mainCls}">${d}</span>
        </div>
      `;

      const ox = 110;
      const oy = 115;
      const scale = 18;
      const p1x = ox + a * scale;
      const p1y = oy - c * scale;
      const p2x = ox + b * scale;
      const p2y = oy - d * scale;
      const p3x = ox + (a + b) * scale;
      const p3y = oy - (c + d) * scale;

      svg.innerHTML = `
        <line x1="12" y1="${oy}" x2="228" y2="${oy}" class="nl-axis" />
        <line x1="${ox}" y1="12" x2="${ox}" y2="178" class="nl-axis" />
        <polygon points="${ox},${oy} ${p1x},${p1y} ${p3x},${p3y} ${p2x},${p2y}" class="${det === 0 ? "vi-para-zero" : "vi-para-fill"}" />
        <line x1="${ox}" y1="${oy}" x2="${p1x}" y2="${p1y}" class="vi-vec-a" />
        <line x1="${ox}" y1="${oy}" x2="${p2x}" y2="${p2y}" class="vi-vec-b" />
        <circle cx="${p1x}" cy="${p1y}" r="4.5" class="vi-dot is-accent" />
        <circle cx="${p2x}" cy="${p2y}" r="4.5" class="vi-dot is-amber" />
      `;

      container.querySelectorAll("[data-det-lit]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.getAttribute("data-det-lit") === litDiag);
      });
      ["a", "b", "c", "d"].forEach((k) => {
        const el = container.querySelector(`[data-dm="${k}"]`);
        if (el) el.textContent = String({ a, b, c, d }[k]);
      });

      const tex = TEX();
      infoEl.innerHTML = `
        <div class="va-info-examples">
          ${tex.renderInlineMath(`\\det(A) = (${a})(${d}) - (${b})(${c}) = ${a * d} - (${b * c}) = ${det}`)}
        </div>
        <p class="va-info-cond">${det === 0 ? "انتبه: المحدد صفر — المساحة انهارت والمصفوفة غير قابلة للعكس (شاذة)." : "المصفوفة قابلة للعكس لأن المحدد غير صفري."}</p>
      `;
    }

    container.querySelectorAll("[data-det-lit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        litDiag = btn.getAttribute("data-det-lit");
        render();
      });
    });
    ["a", "b", "c", "d"].forEach((k) => {
      container.querySelector(`[data-ds="${k}"]`)?.addEventListener("input", (e) => {
        const v = Number(e.target.value);
        if (k === "a") a = v;
        else if (k === "b") b = v;
        else if (k === "c") c = v;
        else d = v;
        render();
      });
    });
    render();
  }

  VA.registry["right-triangle-explorer"] = { id: "right-triangle-explorer", title: "مختبر المثلث القائم والوتر", mount: mountRightTriangleExplorer };
  VA.registry["area-identity-explorer"] = { id: "area-identity-explorer", title: "البرهان الهندسي للمتطابقة", mount: mountAreaIdentityExplorer };
  VA.registry["sequence-bars-explorer"] = { id: "sequence-bars-explorer", title: "نمو المتتالية بصرياً", mount: mountSequenceBarsExplorer };
  VA.registry["matrix-area-explorer"] = { id: "matrix-area-explorer", title: "حدس المحدد 2×2", mount: mountMatrixAreaExplorer };
})();
