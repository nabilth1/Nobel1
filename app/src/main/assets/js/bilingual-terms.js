"use strict";

/*
 * Bilingual Math Terminology & Future Curriculum Metadata (Arabic ↔ English)
 * - Powers the optional "إظهار المصطلحات الإنجليزية" toggle with strict BiDi isolation (<bdi dir="ltr">).
 * - Keeps core home cards clean while making all 20 units ready for Grade 9, Baccalaureate & University tracks.
 * - ZERO tables, ZERO comparisons, ZERO purple.
 */
(function () {
  const TRACK_META = Object.freeze({
    foundation: { id: "foundation", ar: "مسار التأسيس", en: "Foundation Track", levels: ["تاسع", "بكالوريا", "جامعي"] },
    algebra: { id: "algebra", ar: "مسار الجبر", en: "Algebra Track", levels: ["تاسع", "بكالوريا", "جامعي"] },
    sequences: { id: "sequences", ar: "مسار المتتاليات", en: "Sequences Track", levels: ["بكالوريا", "جامعي"] },
    matrices: { id: "matrices", ar: "مسار المصفوفات", en: "Linear Algebra Track", levels: ["جامعي"] },
    calculus: { id: "calculus", ar: "مسار التحليل والتكامل", en: "Calculus Track", levels: ["بكالوريا", "جامعي"] }
  });

  const MODULE_TERMS = {
    1: { en: "Arithmetic Operations & Order", terms: [{ ar: "الأولويات", en: "Order of Operations" }, { ar: "الأقواس", en: "Parentheses" }, { ar: "القسمة", en: "Division" }] },
    2: { en: "Negative Numbers & Sign Rules", terms: [{ ar: "عدد سالب", en: "Negative Number" }, { ar: "النظير الجمعي", en: "Additive Inverse" }, { ar: "قاعدة الإشارات", en: "Sign Rule" }] },
    3: { en: "Number Sets & Unit Circle", terms: [{ ar: "الأعداد الحقيقية", en: "Real Numbers ℝ" }, { ar: "عدد غير عادي", en: "Irrational" }, { ar: "الدائرة المثلثية", en: "Unit Circle" }] },
    4: { en: "Absolute Value & Distance", terms: [{ ar: "القيمة المطلقة", en: "Absolute Value" }, { ar: "الجوار", en: "Neighborhood" }, { ar: "المسافة", en: "Distance" }] },
    5: { en: "Powers, Exponents & Equations", terms: [{ ar: "الأساس", en: "Base" }, { ar: "الأس", en: "Exponent" }, { ar: "معادلة أسية", en: "Exponential Equation" }] },
    6: { en: "Roots, Radicals & Surds", terms: [{ ar: "الجذر التربيعي", en: "Square Root" }, { ar: "المرافق", en: "Conjugate" }, { ar: "معادلة جذرية", en: "Radical Equation" }] },
    7: { en: "Algebraic Identities & Expansion", terms: [{ ar: "المتطابقة الشهيرة", en: "Algebraic Identity" }, { ar: "فرق مربعين", en: "Difference of Squares" }, { ar: "النشر", en: "Expansion" }] },
    8: { en: "Factorization & Bézout Theorem", terms: [{ ar: "التحليل", en: "Factorization" }, { ar: "عامل مشترك", en: "Common Factor" }, { ar: "مبرهنة الباقي", en: "Remainder Theorem" }] },
    9: { en: "Linear, Quadratic & Rational Equations", terms: [{ ar: "المميّز", en: "Discriminant Δ" }, { ar: "معادلة تربيعية", en: "Quadratic Equation" }, { ar: "الجذور", en: "Roots" }] },
    10: { en: "Inequalities & Intervals", terms: [{ ar: "المتراجحة", en: "Inequality" }, { ar: "مجال عددي", en: "Interval" }, { ar: "إشارة ثلاثي الحدود", en: "Quadratic Sign" }] },
    11: { en: "Logarithms & Log Equations", terms: [{ ar: "اللوغاريتم الطبيعي", en: "Natural Log (ln)" }, { ar: "شرط التعريف", en: "Domain Condition" }, { ar: "تغيير الأساس", en: "Change of Base" }] },
    12: { en: "Arithmetic & Geometric Sequences", terms: [{ ar: "متتالية حسابية", en: "Arithmetic Sequence" }, { ar: "متتالية هندسية", en: "Geometric Sequence" }, { ar: "الأساس", en: "Common Difference/Ratio" }] },
    13: { en: "Matrices & Matrix Operations", terms: [{ ar: "المصفوفة", en: "Matrix" }, { ar: "المرتبة", en: "Dimension" }, { ar: "المنقول", en: "Transpose" }] },
    14: { en: "Determinants, Inverse & Linear Systems", terms: [{ ar: "المحدد", en: "Determinant" }, { ar: "مقلوب مصفوفة", en: "Matrix Inverse" }, { ar: "جملة خطية", en: "Linear System" }] },
    15: { en: "Functions, Domain & Parity", terms: [{ ar: "التابع", en: "Function" }, { ar: "مجموعة التعريف", en: "Domain" }, { ar: "زوجي / فردي", en: "Even / Odd" }] },
    16: { en: "Limits & Indeterminate Forms", terms: [{ ar: "النهاية", en: "Limit" }, { ar: "عدم التعيين", en: "Indeterminate Form" }, { ar: "العامل الصفري", en: "Zero Factor" }] },
    17: { en: "Continuity & Discontinuity", terms: [{ ar: "الاستمرار", en: "Continuity" }, { ar: "انقطاع", en: "Discontinuity" }, { ar: "نهاية يمنى / يسرى", en: "One-Sided Limit" }] },
    18: { en: "Differentiation & Derivative Rules", terms: [{ ar: "المشتق", en: "Derivative" }, { ar: "قاعدة السلسلة", en: "Chain Rule" }, { ar: "المماس", en: "Tangent Line" }] },
    19: { en: "Curve Sketching, Monotonicity & Concavity", terms: [{ ar: "التزايد والتناقص", en: "Monotonicity" }, { ar: "قيمة حدّية", en: "Extremum" }, { ar: "نقطة انعطاف", en: "Inflection Point" }] },
    20: { en: "Integration & Area Calculation", terms: [{ ar: "التكامل", en: "Integral" }, { ar: "التابع الأصلي", en: "Antiderivative" }, { ar: "التكامل بالتجزئة", en: "Integration by Parts" }] }
  };

  function getModuleEn(modId) {
    const entry = MODULE_TERMS[modId];
    return entry ? entry.en : "";
  }

  function getModuleTerms(modId) {
    const entry = MODULE_TERMS[modId];
    return entry && Array.isArray(entry.terms) ? entry.terms : [];
  }

  function renderTermChipsHtml(modId, escapeFn) {
    const terms = getModuleTerms(modId);
    if (!terms.length) return "";
    const esc = typeof escapeFn === "function" ? escapeFn : (s) => String(s || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    return `
      <div class="en-terms-strip" aria-label="المصطلحات الإنجليزية للوحدة">
        ${terms
          .map(
            (t) => `<span class="en-term-chip"><span class="en-term-ar">${esc(t.ar)}</span><span class="en-term-sep" aria-hidden="true">·</span><bdi class="en-term-en" dir="ltr">${esc(t.en)}</bdi></span>`
          )
          .join("")}
      </div>`;
  }

  function getTrackInfo(stageId) {
    return TRACK_META[stageId] || TRACK_META.foundation;
  }

  window.MASAR_TERMS = {
    TRACK_META,
    MODULE_TERMS,
    getModuleEn,
    getModuleTerms,
    renderTermChipsHtml,
    getTrackInfo
  };
})();
