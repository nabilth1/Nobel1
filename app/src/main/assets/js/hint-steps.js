"use strict";

/*
 * Unified Mechanical Hint System ("كيف ننفّذها خطوة بخطوة؟")
 * - Preserves every item's short `hint` summary line.
 * - Attaches structured `hintSteps` (أ، ب، ج) to EVERY item across ALL 20 modules:
 *   100 guided exercises + 40 trap examples + 120 worked examples + 20 exam challenges + 20 quizzes.
 * - Keeps inequality signs (> 0, < 0, ≤ 0, ≥ 0) and equation signs intact in every transformation.
 * - NEVER reveals the final numerical/interval answer before the student reveals the steps.
 * - ZERO tables, ZERO comparisons, ZERO purple.
 */
(function () {
  const LETTERS = ["أ", "ب", "ج", "د"];

  // Hand-crafted algebraically exact mechanical hint steps keyed by type:id
  const EXACT_HINT_STEPS = {
    // ===== M10: المتراجحات وإشارة ثلاثي الحدود (exact user specification!) =====
    "g:10:0": [
      "نقل \\(2x\\) إلى الطرف الأيسر بعكس الإشارة لتصبح \\(x^{2} − 2x > 3\\).",
      "نقل \\(+3\\) إلى الطرف الأيسر بعكس الإشارة لتصبح \\(x^{2} − 2x − 3 > 0\\) مع الحفاظ على إشارة \\(> 0\\).",
      "البحث عن عددين حاصل ضربهما \\(−3\\) ومجموعهما \\(−2\\) وهما \\(1\\) و\\(−3\\)، فتُكتب \\((x + 1)(x − 3) > 0\\)."
    ],
    "g:10:1": [
      "كتابة الطرف الأيسر مع إبقاء شرط المتراجحة \\(3x − 4y − 5 < 0\\).",
      "تعويض \\(x = 0\\) و\\(y = 0\\) داخل الطرف الأيسر: \\(3(0) − 4(0) − 5\\).",
      "حساب الناتج وملاحظة هل هو أصغر من \\(0\\) تماماً لتحقيق الشرط \\(< 0\\)."
    ],
    "g:10:2": [
      "فصل المتراجحة المزدوجة إلى متراجحتين: \\(5x + 1 < 2x − 3\\) و\\(2x − 3 < 7x + 2\\).",
      "في الأولى ننقل الحدود المجهولة يساراً والثوابت يميناً: \\(3x < −4\\) مع حفظ إشارة \\(<\\).",
      "في الثانية ننقل \\(7x\\) يساراً و\\(−3\\) يميناً: \\(−5x < 5\\)، وعند القسمة على سالب نقلب الإشارة إلى \\(>\\) ثم نبحث عن التقاطع."
    ],
    "g:10:3": [
      "للتخلص من \\(−3\\) في الوسط، نضيف \\(+3\\) إلى جميع الأطراف الثلاثة فتصبح \\(−1 + 3 ≤ 2x < 5 + 3\\).",
      "نبسّط الأطراف مع حفظ الإشارتين كما هما: \\(2 ≤ 2x < 8\\).",
      "نقسم جميع الأطراف على العدد الموجب \\(2\\) دون تغيير جهة المتراجحتين."
    ],
    "g:10:4": [
      "تحديد القيمة الممنوعة أولاً بجعل المقام صفراً: \\(x + 2 = 0 ⇒ x ≠ −2\\) (لا نضرب بالمقام لأن إشارته مجهولة).",
      "تحديد صفر البسط: \\(x − 1 = 0 ⇒ x = 1\\) مع إبقاء شرط المتراجحة \\(≤ 0\\).",
      "فحص إشارة الكسر حول النقطتين \\(−2\\) و\\(1\\) وفتح المجال عند \\(−2\\) لأنه قيمة ممنوعة."
    ],
    "exam:10": [
      "نقل الحد الثابت \\(+6\\) إلى الطرف الأيمن بعكس الإشارة مع إبقاء المتراجحة: \\(−2x ≤ −6\\).",
      "القسمة على المعامل السالب \\(−2\\) مع قلب جهة المتراجحة فوراً من \\(≤\\) إلى \\(≥\\).",
      "استنتاج أصغر عدد صحيح ينتمي إلى مجال الحل المغلق الناتج."
    ],

    // ===== M04: القيمة المطلقة =====
    "g:4:4": [
      "فك القيمة المطلقة \\(|u| ≥ 5\\) إلى فرعين منفصلين: \\(u ≥ 5\\) أو \\(u ≤ −5\\).",
      "في الفرع الأول نكتب \\(2x + 1 ≥ 5\\) ثم ننقل \\(+1\\) بعكس الإشارة لتصبح \\(2x ≥ 4\\).",
      "في الفرع الثاني نكتب \\(2x + 1 ≤ −5\\) ثم ننقل \\(+1\\) بعكس الإشارة لتصبح \\(2x ≤ −6\\)، ثم نأخذ اتحاد الفرعين."
    ],

    // ===== M09: المعادلات من الدرجة الثانية والكسرية =====
    "g:9:0": [
      "التأكد من كتابة المعادلة بالصيغة القياسية \\(ax^{2} + bx + c = 0\\) وتحديد قيم \\(a\\) و\\(b\\) و\\(c\\) بإشاراتها.",
      "حساب المميّز بالتعويض الدقيق: \\(Δ = b^{2} − 4ac\\) مع وضع الأقواس حول الأعداد السالبة.",
      "استخدام قانون الجذرين المناسب لإشارة \\(Δ\\) مع إبقاء المقام كاملاً \\(2a\\)."
    ],
    "g:9:3": [
      "تحديد المعاملات بإشاراتها من الصيغة القياسية للمعادلة التربيعية \\(ax^{2} + bx + c = 0\\).",
      "التعويض داخل قانون المميّز \\(Δ = b^{2} − 4ac\\) وحساب قيمته قبل الجذر.",
      "تطبيق \\(x = \\frac{−b ± \\sqrt{Δ}}{2a}\\) لحساب الجذرين."
    ],

    // ===== M11: اللوغاريتمات والمعادلات =====
    "g:11:1": [
      "كتابة شرط التعريف قبل أي تحويل: ما داخل اللوغاريتم موجب تماماً \\(x > 0\\).",
      "استخدام خاصية الأس لإدخال المعامل الخارجي كأسّ على المقدار داخل اللوغاريتم.",
      "مساواة المقادير بعد توحيد صيغة اللوغاريتم ثم التأكد أن الناتج يحقق \\(x > 0\\)."
    ],
    "g:11:2": [
      "فحص شرط التعريف أولاً بكتابة المتراجحة \\(1 − x^{2} > 0\\) مع الحفاظ على إشارة \\(> 0\\).",
      "إعادة كتابة الأساس باستعمال المتطابقة \\(a = e^{\\ln a}\\).",
      "تحليل المتراجحة \\((1 − x)(1 + x) > 0\\) لتحديد المجال المفتوح المسموح."
    ],
    "g:11:3": [
      "كتابة شرط تعريف كل لوغاريتم أولاً (ما بداخله أكبر تماماً من \\(0\\)).",
      "دمج مجموع اللوغاريتمين إلى لوغاريتم جداء باستخدام \\(\\ln A + \\ln B = \\ln(A·B)\\).",
      "تطبيق الدالة الأسية على الطرفين لإزالة \\(\\ln\\) وحل المعادلة الناتجة مع فحص الشرط."
    ],

    // ===== M15: التوابع ومجالات التعريف =====
    "g:15:3": [
      "لأن الجذر التربيعي في البسط، نكتب شرط عدم السالبية: \\(4 − x ≥ 0\\).",
      "ننقل \\(−x\\) إلى الطرف الأيمن بعكس الإشارة مع إبقاء المتراجحة: \\(4 ≥ x\\).",
      "نقرأ الشرط من جهة \\(x\\) لنكتب المجال المغلق المناسب عند \\(4\\)."
    ],
    "g:15:4": [
      "لأن المقدار داخل اللوغاريتم في البسط، نشترط موجبيته تماماً: \\(x^{2} − 1 > 0\\).",
      "نحلّل فرق المربعين مع إبقاء إشارة \\(> 0\\): \\((x − 1)(x + 1) > 0\\).",
      "نختار المجالين الخارجين للجذرين \\(−1\\) و\\(1\\) بأقواس مفتوحة لأن الإشارة \\(>\\) تماماً."
    ],

    // ===== M16: النهايات =====
    "g:16:0": [
      "تحديد أكبر قوة لـ \\(x\\) في البسط وأكبر قوة لـ \\(x\\) في المقام.",
      "قسمة البسط والمقام على أعلى قوة في المقام أو الاحتفاظ بالحدين المسيطرين فقط عند \\(±∞\\).",
      "تبسيط النسبة الناتجة قبل أخذ النهاية."
    ],
    "g:16:1": [
      "التعويض المباشر للتحقق من وجود حالة عدم التعيين \\(0/0\\).",
      "تحليل البسط باستخدام فرق مربعين \\(a^{2} − b^{2} = (a − b)(a + b)\\).",
      "اختصار العامل المشترك الصفري بين البسط والمقام ثم إعادة التعويض المباشر."
    ],
    "g:16:4": [
      "التعويض المباشر للتأكد من ظهور حالة عدم التعيين \\(0/0\\).",
      "ضرب البسط والمقام بمرافق البسط لتفعيل فرق المربعين وإزالة الجذر.",
      "اختصار العامل المشترك الصفري ثم التعويض بالقيمة المقترَبة."
    ],

    // ===== M18: الاشتقاق =====
    "g:18:0": [
      "فصل حدود كثير الحدود واشتقاق كل حد مستقلاً وفق القاعدة \\((x^{n})' = n·x^{n−1}\\).",
      "تطبيق مشتق العدد الثابت \\((c)' = 0\\) لإسقاط الحد الثابت.",
      "للمشتق الثاني، نعيد اشتقاق عبارة المشتق الأول بنفس القاعدة."
    ],
    "g:18:2": [
      "تثبيت المتغير غير المطلوب الاشتقاق بالنسبة إليه واعتباره عدداً ثابتاً تماماً.",
      "اشتقاق كل حد يحوي \\(x\\) فقط وفق قواعد القوة والجداء.",
      "حذف أي حد لا يحوي \\(x\\) لأن مشتقه الجزئي يساوي \\(0\\)."
    ],

    // ===== M19: دراسة التحولات =====
    "g:19:3": [
      "كتابة متراجحة التزايد الصريحة: \\(f'(x) > 0\\) (أي \\(2x − 4 > 0\\)).",
      "نقل الحد الثابت للطرف الأيمن بعكس الإشارة مع إبقاء \\(>\\): \\(2x > 4\\).",
      "القسمة على المعامل الموجب \\(2\\) دون قلب الجهة لتحديد مجال التزايد."
    ],

    // ===== M20: التكامل =====
    "g:20:1": [
      "اختيار المقدار الداخلي أو المقام ليصبح \\(u\\)، ثم حساب تفاضله \\(du = u'(x)\\,dx\\).",
      "مطابقة البسط مع \\(du\\) لكتابة التكامل بالصيغة البسيطة \\(\\int \\frac{du}{u}\\).",
      "إرجاع التعويض بدلالة \\(x\\) بعد التكامل وإضافة ثابت التكامل \\(+ C\\)."
    ],
    "g:20:2": [
      "تحديد \\(u\\) بحيث يصبح أبسط عند اشتقاقه، وتحديد \\(dv\\) بحيث يسهل تكامله.",
      "حساب \\(du\\) بالاشتقاق وحساب \\(v\\) بتكامل \\(dv\\).",
      "التعويض المنظم داخل قالب التجزئة \\(u·v − \\int v\\,du\\) مع إبقاء علامة الطرح كما هي."
    ]
  };

  function detectOperator(expr) {
    const s = String(expr || "");
    if (s.includes("≤")) return "≤";
    if (s.includes("≥")) return "≥";
    if (s.includes("<")) return "<";
    if (s.includes(">")) return ">";
    if (s.includes("=")) return "=";
    return "";
  }

  function cleanSnippet(str) {
    return String(str || "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function extractPromptFormula(prompt) {
    const m = String(prompt || "").match(/\\\(([\s\S]*?)\\\)/);
    return m ? cleanSnippet(m[1]) : "";
  }

  // Ensures any inequality step reminds the student to preserve the sign (> 0, ≤ 0, etc.)
  function ensureInequalityPreservedNote(formula) {
    const op = detectOperator(formula);
    if (op === ">" || op === "<" || op === "≤" || op === "≥") {
      return `نحافظ على إشارة المتراجحة \\(${op}\\) أثناء جميع التحويلات، وعند الضرب أو القسمة بعدد سالب نعكسها فوراً.`;
    }
    if (op === "=") {
      return "نحافظ على توازن طرفَي المساواة بإجراء نفس العملية على الطرفين أو بنقل الحد بعكس إشارته.";
    }
    return "نفّذ التحويل خطوة ببطء مع مراجعة الإشارات والأقواس قبل الانتقال للخطوة التالية.";
  }

  function buildFormulaSetupStep(formula, prompt) {
    const f = cleanSnippet(formula);
    const op = detectOperator(f);
    if (!f) return "اقرأ المعطيات بعناية وحدّد المطلوب والقاعدة الأنسب له قبل البدء بالحساب.";
    if (op === ">" || op === "<" || op === "≤" || op === "≥") {
      return `نبدأ من المتراجحة الأصلية \\(${f}\\) ونرتّب الحدود مع إبقاء إشارة \\(${op}\\) كاملة دون حذفها.`;
    }
    if (op === "=") {
      return `نبدأ من العلاقة \\(${f}\\) ونعزل الحدّ المطلوب أو نبسّط كل طرف على حدة.`;
    }
    if (/\\int/.test(f)) {
      return `نحدّد نوع التكامل في \\(${f}\\) (قاعدة أساسية، تعويض، أم تجزئة) قبل كتابة التابع الأصلي.`;
    }
    if (/\\lim/.test(f)) {
      return `نختبر التعويض المباشر أولاً في \\(${f}\\) لاكتشاف إن كانت النهاية مباشرة أم حالة عدم تعيين.`;
    }
    if (/\\ln|\\log/.test(f)) {
      return `نكتب أولاً شروط تعريف اللوغاريتم (ما بداخله أكبر تماماً من \\(0\\)) قبل تبسيط \\(${f}\\).`;
    }
    if (/\\det|\\begin\{pmatrix\}/.test(f)) {
      return `نتحقق من مرتبة المصفوفة/المحدد في \\(${f}\\) ونحدّد الأقطار أو الصف ذي الأصفار لتقليل الحساب.`;
    }
    if (/\\sqrt|\\cbrt/.test(f)) {
      return `نتحقق من دليل الجذر وشرط التعريف في \\(${f}\\) قبل التربيع أو التبسيط.`;
    }
    return `نكتب العبارة الأصلية \\(${f}\\) كما هي ثم نحدّد أول عملية تحويل مناسبة حسب القاعدة.`;
  }

  // Universal generator: ALWAYS returns 2–3 ordered mechanical transformation steps without leaking the final answer!
  function generateHintSteps(item, ctx) {
    const obj = item || {};
    const context = ctx || {};
    if (Array.isArray(obj.hintSteps) && obj.hintSteps.length >= 2) {
      return obj.hintSteps.map((s) => cleanSnippet(s)).filter(Boolean);
    }

    const key = context.key || "";
    if (key && EXACT_HINT_STEPS[key]) {
      return EXACT_HINT_STEPS[key].slice();
    }

    const kind = context.kind || "guided";
    const formula = obj.formula || obj.statementFormula || context.formula || "";
    const prompt = obj.prompt || obj.statement || context.prompt || "";
    const hint = cleanSnippet(obj.hint || "");
    const step1Title = obj.step1 && obj.step1.title ? cleanSnippet(obj.step1.title) : "";

    if (kind === "trap") {
      return [
        "اقرأ العبارة وحدّد موضع الفخ الذي يقع فيه معظم الطلاب (إشارة، قوس، قيمة ممنوعة، أو شرط تعريف).",
        ensureInequalityPreservedNote(formula || obj.wrongWork || ""),
        "طبّق القاعدة الصحيحة خطوة بخطوة مع كتابة كل طرف كاملاً قبل استخراج النتيجة."
      ];
    }

    if (kind === "example") {
      const steps = Array.isArray(obj.steps) ? obj.steps : [];
      if (steps.length >= 2) {
        return [
          buildFormulaSetupStep(formula, prompt),
          steps[0] ? `نبدأ بـ: ${cleanSnippet(steps[0].title || "").replace(/^الخطوة\s*\d+\s*:\s*/, "")}.` : ensureInequalityPreservedNote(formula),
          steps[1] ? `ننتقل إلى: ${cleanSnippet(steps[1].title || "").replace(/^الخطوة\s*\d+\s*:\s*/, "")}.` : "تحقق من الإشارات وتبسيط الكسور قبل الخطوة الأخيرة."
        ];
      }
    }

    if (kind === "exam") {
      const rubric = Array.isArray(obj.rubric) ? obj.rubric : [];
      const steps = [buildFormulaSetupStep(formula, prompt)];
      if (rubric.length >= 1) {
        // Use strictly setup action wording from first rubric criterion (strip trailing computed result after : if risky)
        const r1 = cleanSnippet(rubric[0].text || "").split(":")[0];
        if (r1) steps.push(`التحويل الأول: ${r1}.`);
      }
      steps.push(ensureInequalityPreservedNote(formula));
      return steps.slice(0, 3);
    }

    if (kind === "quiz") {
      return [
        buildFormulaSetupStep(formula, obj.question || prompt),
        ensureInequalityPreservedNote(formula),
        "عوّض أو بسّط للتحقق من صحة الخيار الذي ستختاره قبل التأكيد."
      ];
    }

    // Default for guided exercises: never leak finalAnswer or step2 result!
    const s1 = buildFormulaSetupStep(formula, prompt);
    const s2 = step1Title
      ? `الانتقال الأول المطلوب: ${step1Title}${hint ? ` (${hint.replace(/\.$/, "")})` : ""}.`
      : (hint || "طبّق التحويل الجبري الأول بتأنٍّ مع كتابة الطرفين كاملين.");
    const s3 = ensureInequalityPreservedNote(formula);
    return [s1, s2, s3];
  }

  function escapeAttr(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  // Feature 1: "ليش عملنا هيك؟" concise mathematical reason for any hint or model-solution step
  function getStepReason(stepText, explicitReason) {
    if (explicitReason && cleanSnippet(explicitReason)) {
      return cleanSnippet(explicitReason);
    }
    const t = cleanSnippet(stepText || "");
    if (!t) return "لأن كل خطوة رياضية يجب أن تحفظ توازن العلاقة أو شروط تعريفها.";

    if (/قلب|عكس جهة|نعكسها|سالب/.test(t) && /متراجحة|إشارة|≤|≥|<|>/.test(t) && /قسم|ضرب|معامل/.test(t)) {
      return "قلبنا إشارة المتراجحة لأننا ضربنا أو قسمنا على عدد سالب، وذلك يعكس الترتيب على خط الأعداد.";
    }
    if (/نقل|ننقل|بعكس الإشارة|الطرف الأيسر|الطرف الأيمن/.test(t)) {
      return "عكسنا الإشارة لأننا نقلنا الحدّ للطرف الآخر، وهذا يكافئ طرحه أو جمعه في الطرفين لحفظ التوازن.";
    }
    if (/قيمة ممنوعة|يعدم المقام|المقام صفراً|المقام\s*=?\s*0|x\s*≠/.test(t)) {
      return "لأن القسمة على صفر غير معرّفة رياضياً، ويجب استبعاد أي قيمة تجعل المقام صفراً قبل الحل.";
    }
    if (/شرط التعريف|داخل اللوغاريتم|موجب تماماً/.test(t)) {
      return "لأن اللوغاريتم الحقيقي غير معرّف عند الصفر أو الأعداد السالبة، فلا بد من بقاء ما داخله أكبر تماماً من 0.";
    }
    if (/عدم سالبية|داخل الجذر|الجذر التربيعي/.test(t) && /≥|0|شرط|سالب/.test(t)) {
      return "لأن الجذر التربيعي لعدد سالب غير معرّف في الأعداد الحقيقية، لذا يشترط أن يكون ما داخله ≥ 0.";
    }
    if (/مرافق/.test(t)) {
      return "ضربنا بالمرافق لنستفيد من متطابقة فرق المربعين فتزول الجذور وتظهر العوامل الصفرية القابلة للاختصار.";
    }
    if (/0\/0|عدم التعيين/.test(t)) {
      return "لأن التعويض المباشر لا يعطي قيمة محددة؛ نحتاج لإزالة العامل الصفري أو التبسيط قبل حساب النهاية.";
    }
    if (/فرق مربعين|تحليل|حلّل|حاصل ضربهما|قوسين/.test(t)) {
      return "حوّلنا العبارة إلى جداء عوامل لأن دراسة إشارة أو أصفار الجداء أسهل وأضمن من الجمع.";
    }
    if (/مميّز|Δ|b\^?\{?2\}?\s*[−-]\s*4ac/.test(t)) {
      return "لأن إشارة المميّز Δ تحدّد عدد الجذور الحقيقية للمعادلة التربيعية وتمنع الأخطاء عند استخدام القانون العام.";
    }
    if (/قيمة مطلقة|فرعين|\|u\|/.test(t)) {
      return "لأن القيمة المطلقة تمثّل المسافة عن الصفر وتحتمل إشارتين داخلها (موجبة وسالبة)، فنفكّها إلى حالتين.";
    }
    if (/قاعدة السلسلة|مشتق الداخل/.test(t)) {
      return "لأن التابع مركّب؛ نشتق الطبقة الخارجية أولاً ثم نضرب بمشتق الداخل لحفظ معدل التغيّر الحقيقي.";
    }
    if (/مشتق العدد الثابت|مشتقه الجزئي يساوي/.test(t)) {
      return "لأن المقدار الثابت لا يتغيّر بتغيّر المتغير، فمعدل تغيّره (مشتقه) يساوي صفراً دائماً.";
    }
    if (/ثابت التكامل|\+\s*C/.test(t)) {
      return "لأن مشتق أي عدد ثابت يساوي صفراً، فإضافة + C تشمل جميع التوابع الأصلية الممكنة.";
    }
    if (/تجزئة|u·v\s*[−-]\s*\\int/.test(t)) {
      return "نختار u للتبسيط بالاشتقاق وdv لتسهيل التكامل حتى نحصل على تكامل جديد أبسط من الأصلي.";
    }
    if (/تعويض|du\s*=/.test(t)) {
      return "نبدّل المقدار المعقّد بمتغير أبسط u مع تفاضله du ليصبح التكامل مباشراً وقابلاً للحل فوراً.";
    }
    if (/التقاطع/.test(t)) {
      return "لأن الحل يجب أن يحقّق الشرطين معاً في نفس الوقت، والتقاطع يأخذ القيم المشتركة فقط.";
    }
    if (/اتحاد/.test(t)) {
      return "لأن أي فرع يحقق المتراجحة بمفرده يُعدّ حلاً مقبولاً، فالاتحاد يجمع حلول الفرعين معاً.";
    }
    if (/موجب/.test(t) && /دون قلب|دون تغيير/.test(t)) {
      return "لأن القسمة أو الضرب بعدد موجب يحافظ دائماً على الترتيب نفسه بين الطرفين.";
    }
    if (/محدد|القطر|المصفوفة/.test(t)) {
      return "لأن المحدد يقيس قابلية قلب المصفوفة ويُحسب بطرح جداء القطر الثانوي من الرئيسي.";
    }
    if (/لوغاريتم|أس|ln/.test(t)) {
      return "لأن خصائص اللوغاريتم والأسس تحوّل العمليات المعقّدة (ضرب/قسمة/قوى) إلى عمليات خطية أبسط.";
    }
    if (/متطابقة|الأوسط|2ab/.test(t)) {
      return "لأن مربع المجموع يساوي (a+b)(a+b)، وعند النشر يظهر الحد الأوسط 2ab مرتين ولا يجوز حذفه.";
    }
    if (/أولوية|الضرب قبل الجمع|اليسار/.test(t)) {
      return "لأن ترتيب العمليات يفرض الأقواس ثم الأسس ثم الضرب والقسمة ثم الجمع والطرح لضمان ناتج وحيد.";
    }
    if (/زاوية|تزايد|f'\(x\)/.test(t)) {
      return "لأن إشارة المشتق f'(x) هي التي تدلّ على اتجاه التغيّر (صعوداً أو هبوطاً)، لا إشارة f(x) نفسها.";
    }
    if (/مفتوح|مغلق|أقواس مفتوحة/.test(t)) {
      return "القوس المفتوح يعني استبعاد الطرف (عند < أو > أو القيم الممنوعة)، والمغلق يعني تضمينه (عند ≤ أو ≥).";
    }
    if (/عدد الحدود|قانون/.test(t)) {
      return "الالتزام بالصيغة القياسية للقاعدة يمنع سقوط الحدود أو خطأ العدّ بين البداية والنهاية.";
    }
    return "لأن إجراء التحويل بشكل متسلسل ومنظّم يحافظ على تكافؤ العبارة ويمنع أخطاء الإشارات والأقواس.";
  }

  let whyUidSeq = 0;

  function renderWhyToggleHtml(reasonText, explicitUid) {
    const tex = typeof window !== "undefined" ? window.MASAR_TEX : null;
    const renderInline = tex && typeof tex.renderInlineText === "function"
      ? (t) => tex.renderInlineText(t)
      : (t) => escapeAttr(t);
    const uid = explicitUid || `why-${++whyUidSeq}`;
    const reason = cleanSnippet(reasonText || getStepReason(""));
    return `
      <span class="why-toggle-wrap">
        <button type="button" class="why-step-btn" data-why-toggle="${escapeAttr(uid)}" aria-expanded="false" aria-controls="${escapeAttr(uid)}" title="ليش عملنا هيك؟" aria-label="ليش عملنا هيك؟">(؟)</button>
      </span>
      <div class="why-step-note" id="${escapeAttr(uid)}" hidden>
        <strong class="why-step-label">ليش عملنا هيك؟</strong>
        <span>${renderInline(reason)}</span>
      </div>`;
  }

  // Phase 12 (Photomath-inspired): Labels what algebraically changed between two consecutive lines
  function detectTransformLabel(prevFormula, currFormula, stepText) {
    const t = cleanSnippet(`${stepText || ""} ${prevFormula || ""} ${currFormula || ""}`);
    const p = cleanSnippet(prevFormula || "");
    const c = cleanSnippet(currFormula || "");

    if ((p.includes("≤") && c.includes("≥")) || (p.includes("≥") && c.includes("≤")) || (p.includes("<") && c.includes(">") && /سالب|−/.test(t)) || (p.includes(">") && c.includes("<") && /سالب|−/.test(t))) {
      return "قلب جهة المتراجحة (ضرب/قسمة بسالب)";
    }
    if (/نقل|ننقل|بعكس الإشارة/.test(t)) return "نقل حدّ بعكس الإشارة";
    if (/مرافق/.test(t)) return "الضرب بالمرافق لإزالة الجذر";
    if (/اختصار|العامل الصفري/.test(t)) return "اختصار العامل المشترك";
    if (/تحليل|فرق مربعين|قوسين/.test(t)) return "تحليل إلى جداء عوامل";
    if (/مميّز|Δ/.test(t)) return "تطبيق قانون المميّز Δ";
    if (/قاعدة السلسلة|مشتق الداخل/.test(t)) return "تطبيق قاعدة السلسلة";
    if (/ثابت التكامل|\+\s*C/.test(c)) return "إضافة ثابت التكامل +C";
    if (/شرط التعريف|قيمة ممنوعة|≠/.test(t)) return "فحص شرط التعريف والمجال";
    if (/مطلق|فرعين/.test(t)) return "فكّ القيمة المطلقة إلى فرعين";
    if (/مشتق|f'\(/.test(t)) return "تطبيق قاعدة الاشتقاق";
    if (/تعويض/.test(t)) return "تعويض مباشر وتبسيط";
    if (/مجموع|المتتالية|حد/.test(t)) return "التعويض في قانون المتتالية";
    if (/محدد|قطر/.test(t)) return "حساب المحدد (الرئيسي − الثانوي)";
    if (/قسم/.test(t)) return "قسمة الطرفين والتبسيط";
    return "تحويل جبري وتبسيط";
  }

  function renderTransformDiffHtml(prevFormula, currFormula, stepText) {
    const tex = typeof window !== "undefined" ? window.MASAR_TEX : null;
    const renderInlineMath = tex && typeof tex.renderInlineMath === "function"
      ? (f) => tex.renderInlineMath(f)
      : (f) => escapeAttr(f);
    const label = detectTransformLabel(prevFormula, currFormula, stepText);
    const cleanPrev = cleanSnippet(prevFormula || "").replace(/\\\(|\\\)/g, "").trim();
    if (!cleanPrev) {
      return `<div class="transform-chip-row"><span class="transform-diff-chip">↓ ${escapeAttr(label)}</span></div>`;
    }
    return `
      <div class="transform-diff-strip" aria-label="التحوّل من الخطوة السابقة">
        <span class="transform-prev-line">${renderInlineMath(cleanPrev)}</span>
        <span class="transform-diff-chip">↓ ${escapeAttr(label)}</span>
      </div>`;
  }

  function renderHintCardHtml(summaryHint, hintSteps, opts) {
    const options = opts || {};
    const tex = typeof window !== "undefined" ? window.MASAR_TEX : null;
    const renderInline = tex && typeof tex.renderInlineText === "function"
      ? (t) => tex.renderInlineText(t)
      : (t) => String(t || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    const summary = cleanSnippet(summaryHint || "");
    const steps = Array.isArray(hintSteps) && hintSteps.length
      ? hintSteps
      : ["حدّد المعطيات والقاعدة المناسبة ثم نفّذ التحويل خطوة بخطوة مع حفظ الإشارات."];
    const reasons = Array.isArray(options.reasons) ? options.reasons : [];

    const listHtml = steps
      .map((st, idx) => {
        const letter = LETTERS[idx] || String(idx + 1);
        const arrow = idx < steps.length - 1 ? `<span class="hint-step-arrow" aria-hidden="true">←</span>` : "";
        const whyReason = getStepReason(st, reasons[idx]);
        const whyUid = `why-h-${++whyUidSeq}`;
        return `
          <li class="hint-mech-step">
            <span class="hint-step-badge" aria-hidden="true">${letter}</span>
            <div class="hint-step-body">
              <div class="hint-step-row">
                <span class="hint-step-text">
                  <strong>الخطوة ${letter}:</strong> ${renderInline(st)}
                </span>
                <button type="button" class="why-step-btn" data-why-toggle="${whyUid}" aria-expanded="false" aria-controls="${whyUid}" title="ليش عملنا هيك؟" aria-label="ليش عملنا هيك؟">(؟)</button>
                ${arrow}
              </div>
              <div class="why-step-note" id="${whyUid}" hidden>
                <strong class="why-step-label">ليش عملنا هيك؟</strong>
                <span>${renderInline(whyReason)}</span>
              </div>
            </div>
          </li>`;
      })
      .join("");

    const label = options.label || "💡 تلميح";
    const subTitle = options.subTitle || "كيف ننفّذها خطوة بخطوة؟";
    const extraCls = options.className ? ` ${options.className}` : "";

    return `
      <div class="callout is-amber hint-mech-card${extraCls}">
        <span class="callout-label">${label}</span>
        ${summary ? `<p class="hint-mech-summary">${renderInline(summary)}</p>` : ""}
        <div class="hint-mech-sub">
          <div class="hint-mech-sub-title">${subTitle}</div>
          <ol class="hint-mech-list">${listHtml}</ol>
        </div>
      </div>`;
  }

  // Hydrates `.hintSteps` directly onto EVERY exercise, trap, example, exam challenge, and quiz!
  function attachHintStepsToAllData() {
    if (typeof window === "undefined") return { guided: 0, traps: 0, examples: 0, exams: 0, quizzes: 0 };
    const counts = { guided: 0, traps: 0, examples: 0, exams: 0, quizzes: 0 };

    const data = window.MASAR_DATA;
    if (data && Array.isArray(data.MODULES)) {
      data.MODULES.forEach((mod) => {
        (mod.guidedExercises || []).forEach((ex, i) => {
          ex.hintSteps = generateHintSteps(ex, { kind: "guided", key: `g:${mod.id}:${i}`, formula: ex.formula, prompt: ex.prompt });
          counts.guided++;
        });
        (mod.trapExamples || []).forEach((tr, i) => {
          if (!tr.hint) tr.hint = "توقّف قبل الحساب السريع وافحص الشرط الذي يسبّب هذا الخطأ الشائع.";
          tr.hintSteps = generateHintSteps(tr, { kind: "trap", key: `t:${mod.id}:${i}`, formula: tr.answer || "", prompt: tr.statement || "" });
          counts.traps++;
        });
        if (mod.examChallenge) {
          if (!mod.examChallenge.hint) mod.examChallenge.hint = "رتّب المعطيات وحدّد القاعدة الأساسية للوحدة قبل التعويض العددي.";
          mod.examChallenge.hintSteps = generateHintSteps(mod.examChallenge, {
            kind: "exam",
            key: `exam:${mod.id}`,
            formula: mod.examChallenge.formula,
            prompt: mod.examChallenge.prompt
          });
          counts.exams++;
        }
        if (mod.quiz) {
          mod.quiz.hintSteps = generateHintSteps(mod.quiz, {
            kind: "quiz",
            key: `quiz:${mod.id}`,
            formula: mod.quiz.formula,
            prompt: mod.quiz.question
          });
          counts.quizzes++;
        }
      });
    }

    const exReg = window.MASAR_RULE_EXAMPLES;
    if (exReg && typeof exReg === "object") {
      Object.keys(exReg).forEach((rk) => {
        (exReg[rk] || []).forEach((ex, ei) => {
          if (!ex.hint) ex.hint = "ابدأ بكتابة العبارة الأصلية ثم طبّق القاعدة خطوة تلو الأخرى.";
          ex.hintSteps = generateHintSteps(ex, {
            kind: "example",
            key: `ex:${rk}:${ei}`,
            formula: extractPromptFormula(ex.prompt || ""),
            prompt: ex.prompt || ""
          });
          counts.examples++;
        });
      });
    }

    return counts;
  }

  // Run immediately once loaded (classic deferred script order guarantees MASAR_DATA & MASAR_RULE_EXAMPLES exist)
  const attachedCounts = attachHintStepsToAllData();

  window.MASAR_HINT_STEPS = {
    EXACT_HINT_STEPS,
    generateHintSteps,
    getStepReason,
    renderWhyToggleHtml,
    detectTransformLabel,
    renderTransformDiffHtml,
    renderHintCardHtml,
    attachHintStepsToAllData,
    attachedCounts
  };
})();
