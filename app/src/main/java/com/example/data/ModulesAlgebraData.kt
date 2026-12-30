package com.example.data

/**
 * المرحلة 2: الجبر والمعادلات (المربعات 05 إلى 11)
 * مستخلَصة ومُعاد صياغتها من الفصول 1 و 2 و 3 في مقرر الرياضيات (SVU).
 * يبقى مربع 11 (اللوغاريتمات) ضمن فئة RULES_HEAVY مع خريطة قواعد وشروط كاملة.
 */
val algebraModules: List<MathModule> = listOf(
    MathModule(
        id = 5,
        title = "القوى والأسس والمعادلات الأسية",
        stage = MathStage.ALGEBRA,
        coreIdea = "الأس يختصر تكرار ضرب الأساس بنفسه، وتوحيد الأساس هو المفتاح لحل المعادلات التي يظهر فيها المجهول داخل الأس.",
        analogy = "مثل مضاعفة عدد الملفات في مجلد عند كل ضغطة نسخ: ضغطة واحدة تساوي ×2، وثلاث ضغطات متتالية تعطي 2³ = 8 نسخ دفعة واحدة.",
        prerequisiteId = 2,
        rules = listOf(
            MathRule(
                label = "قوانين الضرب والقسمة ورفع القوة",
                formula = "a^{m} · a^{n} = a^{m+n}   ,   \\frac{a^{m}}{a^{n}} = a^{m−n}   ,   (a^{m})^{n} = a^{m·n}",
                note = "الأس السالب ينقل الأساس إلى المقام: a^{−n} = 1/a^{n} (حيث a ≠ 0).",
            ),
            MathRule(
                label = "الأس الصفري وتوزيع الأس على الجداء والكسر",
                formula = "a^{0} = 1 (a ≠ 0)   ,   (\\frac{a}{b})^{n} = \\frac{a^{n}}{b^{n}}",
            ),
            MathRule(
                label = "تحويل الجذر إلى أس كسري وحل المعادلة الأسية",
                formula = "a^{m/n} = ^{n}\\sqrt{a^{m}}   ,   a^{u} = a^{v} ⇔ u = v (a > 0, a ≠ 1)",
                note = "إذا اختلف الأساسان نكتبهما بدلالة أساس مشترك واحد أولاً قبل مساواة الأسس.",
            ),
        ),
        bookCorrection = null,
        examplePrompt = "حل المعادلة الأسية التالية بإيجاد أساس مشترك:",
        exampleFormula = "\\frac{2^{4x+2}}{8^{3x+4}} = 1",
        exampleSteps = listOf(
            SolutionStep(
                title = "تحويل العدد 8 إلى قوة للأساس 2",
                explanation = "نكتب 8 = 2^{3} ثم نضرب الأس الداخلي بالخارجي.",
                formula = "8^{3x+4} = (2^{3})^{3x+4} = 2^{9x+12}",
            ),
            SolutionStep(
                title = "نقل المقام للطرف الثاني ومساواة الأسس",
                explanation = "بما أن الكسر يساوي 1 فالبسط يساوي المقام، والأساسان الآن متساويان.",
                formula = "2^{4x+2} = 2^{9x+12}  ⇒  4x + 2 = 9x + 12",
            ),
            SolutionStep(
                title = "حل المعادلة الخطية",
                explanation = "نجمع حدود x في طرف والثوابت في الطرف الآخر.",
                formula = "−5x = 10  ⇒  x = −2",
            ),
        ),
        guidedExercises = listOf(
            GuidedExercise(
                title = "تبسيط عبارات بقوى موجبة",
                difficulty = DifficultyLevel.DIRECT,
                prompt = "بسّط العبارة التالية وتخلّص من أي أس سالب:",
                formula = "\\frac{(2y^{2})^{3}}{y^{4}}",
                hint = "وزّع الأس 3 على العدد 2 وعلى y² معاً قبل القسمة.",
                step1 = SolutionStep(
                    title = "فك القوة في البسط",
                    explanation = "2³ = 8 و (y²)³ = y⁶.",
                    formula = "\\frac{8y^{6}}{y^{4}}",
                ),
                step2 = SolutionStep(
                    title = "طرح أس المقام من أس البسط",
                    explanation = "عند قسمة قوتين لهما الأساس نفسه نطرح الأسس.",
                    formula = "8y^{6−4}",
                ),
                finalAnswer = SolutionStep(
                    title = "الناتج النهائي",
                    explanation = "يُشترط y ≠ 0 لتعريف المقام الأصلي.",
                    formula = "8y^{2}",
                ),
            ),
            GuidedExercise(
                title = "معادلة أسية بتحويل الأساس 4 إلى 2",
                difficulty = DifficultyLevel.MEDIUM,
                prompt = "أوجد قيمة x التي تحقق المعادلة:",
                formula = "\\frac{4^{4x+6}}{2^{6x+4}} = 1",
                hint = "اكتب 4 على صورة 2² حتى تصبح المعادلة بأساس موحّد هو 2.",
                step1 = SolutionStep(
                    title = "توحيد الأساس",
                    explanation = "(2²)^{4x+6} = 2^{8x+12}، فالمعادلة تصبح 2^{8x+12} = 2^{6x+4}.",
                    formula = "8x + 12 = 6x + 4",
                ),
                step2 = SolutionStep(
                    title = "عزل المجهول x",
                    explanation = "بطرح 6x و 12 من الطرفين نحصل على:",
                    formula = "2x = −8",
                ),
                finalAnswer = SolutionStep(
                    title = "الحل النهائي",
                    explanation = "بالتعويض نحصل على 2^{−20} / 2^{−20} = 1.",
                    formula = "x = −4",
                ),
            ),
            GuidedExercise(
                title = "فخ الإشارة عند رفع المقام إلى البسط",
                difficulty = DifficultyLevel.TRAP_CONDITION,
                prompt = "حل المعادلة التالية مع الانتباه لإشارة الأس السالب:",
                formula = "\\frac{3^{3x−2}}{9^{2x+5}} = 3^{5x−2}",
                hint = "عند تحويل 9 إلى 3² ثم رفعها من المقام، يجب ضرب الأس كاملاً (4x + 10) بـ (−1).",
                step1 = SolutionStep(
                    title = "تحويل المقام إلى قوة للأساس 3",
                    explanation = "9^{2x+5} = 3^{4x+10}، وعند الطرح نوزع السالب على الحدين معاً.",
                    formula = "3^{(3x−2) − (4x+10)} = 3^{5x−2}",
                ),
                step2 = SolutionStep(
                    title = "مساواة الأسس بعد التبسيط",
                    explanation = "الأس الأيسر يساوي 3x − 2 − 4x − 10 = −x − 12.",
                    formula = "−x − 12 = 5x − 2  ⇒  6x = −10",
                ),
                finalAnswer = SolutionStep(
                    title = "الحل النهائي المبسّط",
                    explanation = "اختصر الكسر −10/6 بالقسمة على 2.",
                    formula = "x = −\\frac{5}{3}",
                ),
            ),
        ),
        commonMistake = CommonMistake(
            summary = "جمع الأسس عند جمع القوى بدلاً من قصر ذلك على حالة الضرب فقط.",
            wrongFormula = "a^{2} + a^{3} = a^{5}",
            rightFormula = "a^{2} · a^{3} = a^{5}",
            advice = "قوانين جمع وطرح الأسس تعمل مع الضرب والقسمة فقط؛ أما الجمع والطرح فيتطلبان حدوداً متشابهة.",
        ),
        quiz = QuickQuiz(
            question = "ما القيمة الصحيحة للعبارة التالية؟",
            formula = "(\\frac{2}{3})^{−2} × (\\frac{5}{3})^{0}",
            options = listOf("\\frac{4}{9}", "\\frac{9}{4}", "0", "−\\frac{9}{4}"),
            correctIndex = 1,
            correctExplanation = "ممتاز! الأس السالب يقلب الكسر ليصبح (3/2)² = 9/4، وأي عدد غير صفري أس صفر يساوي 1.",
            wrongExplanation = "اقلب الكسر للتخلص من السالب (3/2)² = 9/4، ولا تنسَ أن (5/3)⁰ = 1 وليس 0.",
        ),
        futureUse = "ستستخدم الأسس الكسرية والسالبة مباشرة عند حساب المشتقات والتكاملات، ومع اللوغاريتمات لحل معادلات النمو والفائدة المركبة.",
        searchKeywords = listOf("قوى", "أسس", "أس سالب", "أس كسري", "معادلة أسية"),
    ),

    MathModule(
        id = 6,
        title = "الجذور الحسابية والجبرية والصماء والمعادلات الجذرية",
        stage = MathStage.ALGEBRA,
        coreIdea = "الجذر هو العملية العكسية للقوة، ويتحكم دليل الجذر (زوجي أم فردي) في شرط التعريف الذي يحسم صحة حلول المعادلات الجذرية.",
        analogy = "مثل فك تغليف هدية: الجذر التربيعي لا يقبل فتح صندوق بقيمة سالبة في الأعداد الحقيقية، وحين نربّع الطرفين لإزالة الغلاف قد تدخل حلول زائفة لا بد من فحصها في المعادلة الأصلية.",
        prerequisiteId = 5,
        rules = listOf(
            MathRule(
                label = "الفرق في التعريف بين الدليل الزوجي والفردي",
                formula = "\\sqrt{x}  ⇒  x ≥ 0   ,   \\cbrt{x}  ⇒  x ∈ ℝ",
                note = "العدد السالب ليس له جذر زوجي حقيقي، بينما له جذر فردي سالب وحيد.",
            ),
            MathRule(
                label = "توحيد الجذور وإنطاق المقام",
                formula = "\\sqrt{a} · \\sqrt{b} = \\sqrt{ab}   ,   (\\sqrt{a} − \\sqrt{b})(\\sqrt{a} + \\sqrt{b}) = a − b",
                note = "لإزالة جذرين من المقام نضرب البسط والمقام في المرافق.",
            ),
            MathRule(
                label = "قاعدة حل المعادلات الجذرية (الصماء)",
                formula = "\\sqrt{A(x)} = B(x)  ⇒  A(x) ≥ 0  و  B(x) ≥ 0",
                note = "التحقق بالتعويض في المعادلة الأصلية خطوة إجبارية بعد التربيع لاستبعاد الحلول الدخيلة.",
            ),
        ),
        bookCorrection = "في الصفحتين 56 و 57 (مثال 3-25) حول المعادلة √x − √(x+3) = √(x−5)، يذكر الكتاب في آخر ص 56 أن x = 16/3 هو الحل الوحيد، ثم يعود في ص 57 ليرفضه بالتعويض الصحيح (لأن الطرف الأيسر سالب والأيمن موجب)، كما يقع خطأ لفظي إضافي في الملاحظة حين يعتبر 16/3 أصغر من 5 بينما 16/3 ≈ 5.33 أكبر من 5. الصحيح: المعادلة مستحيلة الحل في ℝ بسبب اختلاف الإشارة عند التعويض.",
        examplePrompt = "حل المعادلة الجذرية التالية مع فحص شرط التعريف والتحقق:",
        exampleFormula = "\\sqrt{3x} − \\sqrt{3x − 5} = 1",
        exampleSteps = listOf(
            SolutionStep(
                title = "تعيين مجموعة التعريف",
                explanation = "يشترط 3x ≥ 0 و 3x − 5 ≥ 0 معاً، فنأخذ التقاطع.",
                formula = "x ≥ \\frac{5}{3}",
            ),
            SolutionStep(
                title = "التربيع الأول وعزل الجذر المتبقي",
                explanation = "نربّع الطرفين: 3x + (3x − 5) − 2√(3x(3x−5)) = 1، ثم نبسط.",
                formula = "6x − 6 = 2\\sqrt{3x(3x − 5)}  ⇒  3x − 3 = \\sqrt{9x^{2} − 15x}",
            ),
            SolutionStep(
                title = "التربيع الثاني والتحقق",
                explanation = "9x² − 18x + 9 = 9x² − 15x ⇒ 3x = 9 ⇒ x = 3. نعوّض في الأصل: √9 − √4 = 3 − 2 = 1.",
                formula = "x = 3  (مقبول)",
            ),
        ),
        guidedExercises = listOf(
            GuidedExercise(
                title = "ضرب جذرين من الدليل نفسه",
                difficulty = DifficultyLevel.DIRECT,
                prompt = "احسب القيمة الدقيقة بدون آلة حاسبة:",
                formula = "\\cbrt{2} × \\cbrt{32}",
                hint = "ادمج العددين تحت جذر تكعيبي واحد ثم ابحث عن عدد مكعبه يساوي الناتج.",
                step1 = SolutionStep(
                    title = "الدمج تحت جذر واحد",
                    explanation = "لهما الدليل نفسه (3) فنضرب ما تحت الجذرين.",
                    formula = "\\cbrt{2 × 32} = \\cbrt{64}",
                ),
                step2 = SolutionStep(
                    title = "إيجاد الجذر التكعيبي",
                    explanation = "نلاحظ أن 4 × 4 × 4 = 64.",
                    formula = "\\cbrt{4^{3}}",
                ),
                finalAnswer = SolutionStep(
                    title = "الناتج النهائي",
                    explanation = "القيمة تساوي 4.",
                    formula = "4",
                ),
            ),
            GuidedExercise(
                title = "إنطاق مقام مركب بالمرافق",
                difficulty = DifficultyLevel.MEDIUM,
                prompt = "تخلّص من الجذور في المقام وبسّط الكسر:",
                formula = "\\frac{6}{\\sqrt{5} − \\sqrt{2}}",
                hint = "اضرب البسط والمقام في المرافق (√5 + √2) لتطبيق متطابقة فرق المربعين.",
                step1 = SolutionStep(
                    title = "الضرب بالمرافق",
                    explanation = "نضرب الكسر بـ (√5 + √2)/(√5 + √2).",
                    formula = "\\frac{6(\\sqrt{5} + \\sqrt{2})}{5 − 2}",
                ),
                step2 = SolutionStep(
                    title = "تبسيط المقام والاختصار",
                    explanation = "5 − 2 = 3، ثم نختصر 6 ÷ 3 = 2.",
                    formula = "\\frac{6(\\sqrt{5} + \\sqrt{2})}{3}",
                ),
                finalAnswer = SolutionStep(
                    title = "الصيغة النهائية",
                    explanation = "أصبح المقام عدداً صحيحاً.",
                    formula = "2(\\sqrt{5} + \\sqrt{2})",
                ),
            ),
            GuidedExercise(
                title = "فخ الحل الدخيل بعد التربيع",
                difficulty = DifficultyLevel.TRAP_CONDITION,
                prompt = "أوجد مجموعة حلول المعادلة التالية في ℝ:",
                formula = "\\sqrt{x + 2} = x",
                hint = "قبل التربيع لاحظ أن الطرف الأيسر جذر حسابي غير سالب، فلا بد أن يكون x ≥ 0.",
                step1 = SolutionStep(
                    title = "شرط الحل والتربيع",
                    explanation = "نفرض x ≥ 0 ثم نربّع الطرفين.",
                    formula = "x + 2 = x^{2}  ⇒  x^{2} − x − 2 = 0",
                ),
                step2 = SolutionStep(
                    title = "تحليل المعادلة التربيعية",
                    explanation = "الجذران الناتجان من التحليل هما 2 و −1.",
                    formula = "(x − 2)(x + 1) = 0  ⇒  x = 2  أو  x = −1",
                ),
                finalAnswer = SolutionStep(
                    title = "قبول ورفض بعد التحقق",
                    explanation = "نقبل x = 2 لأن √4 = 2، ونرفض x = −1 لأن √1 = 1 ≠ −1.",
                    formula = "x = 2  فقط",
                ),
            ),
        ),
        commonMistake = CommonMistake(
            summary = "توزيع الجذر على الجمع أو الطرح كما يوزّع على الضرب.",
            wrongFormula = "\\sqrt{9 + 16} = \\sqrt{9} + \\sqrt{16} = 7",
            rightFormula = "\\sqrt{9 + 16} = \\sqrt{25} = 5",
            advice = "الجذر لا يُفرّق الجمع والطرح أبداً؛ اجمع أولاً ما تحت الجذر ثم احسب الجذر.",
        ),
        quiz = QuickQuiz(
            question = "ما الناتج المباشر لضرب المترافقين التاليين؟",
            formula = "(\\sqrt{13} + \\sqrt{7})(\\sqrt{13} − \\sqrt{7})",
            options = listOf("20", "6", "\\sqrt{6}", "13 − \\sqrt{7}"),
            correctIndex = 1,
            correctExplanation = "ممتاز! مربع الأول (13) ناقص مربع الثاني (7) يعطي 6 مباشرة.",
            wrongExplanation = "استعمل فرق المربعين: (√13)² − (√7)² = 13 − 7 = 6.",
        ),
        futureUse = "فهم شروط الجذور الزوجية وإنطاق المقام يسهّل إيجاد مجموعات تعريف التوابع وإزالة عدم التعيين 0/0 في النهايات.",
        searchKeywords = listOf("جذر", "جذور صماء", "مرافق", "إنطاق المقام", "معادلة جذرية", "حل دخيل"),
    ),

    MathModule(
        id = 7,
        title = "المتطابقات الشهيرة ونشر الأقواس",
        stage = MathStage.ALGEBRA,
        coreIdea = "المتطابقات الشهيرة قوالب جبرية مختصرة تحقّق المساواة لكل قيم المجهول وتوفّر عليك نشر الأقواس طويلاً.",
        analogy = "مثل قالب كيك جاهز: بدل تشكيل كل تفصيلة بيدك في كل مرة، تضع المكونات (a و b) داخل القالب الموثوق فتحصل على الشكل النهائي في ثوانٍ.",
        prerequisiteId = 5,
        rules = listOf(
            MathRule(
                label = "مربع مجموع وفرق حدّين",
                formula = "(a ± b)^{2} = a^{2} ± 2ab + b^{2}",
            ),
            MathRule(
                label = "فرق مربعين",
                formula = "(a − b)(a + b) = a^{2} − b^{2}",
            ),
            MathRule(
                label = "مكعب مجموع وفرق حدّين",
                formula = "(a ± b)^{3} = a^{3} ± 3a^{2}b + 3ab^{2} ± b^{3}",
            ),
            MathRule(
                label = "مجموع وفرق مكعبين",
                formula = "a^{3} ± b^{3} = (a ± b)(a^{2} ∓ ab + b^{2})",
                note = "انتبه لإشارة الحد الأوسط (∓): دائماً عكس إشارة القوس الصغير.",
            ),
        ),
        bookCorrection = null,
        examplePrompt = "انشر العبارة التالية باستخدام متطابقة مكعب الفرق:",
        exampleFormula = "(x − 2)^{3}",
        exampleSteps = listOf(
            SolutionStep(
                title = "تحديد a و b في القالب",
                explanation = "نضع a = x و b = 2 في صيغة (a − b)³.",
                formula = "x^{3} − 3(x^{2})(2) + 3(x)(2^{2}) − 2^{3}",
            ),
            SolutionStep(
                title = "حساب المعاملات والأقواس",
                explanation = "3×2 = 6، و 3×4 = 12، و 2³ = 8.",
                formula = "x^{3} − 6x^{2} + 12x − 8",
            ),
        ),
        guidedExercises = listOf(
            GuidedExercise(
                title = "نشر مربع مجموع حدّين",
                difficulty = DifficultyLevel.DIRECT,
                prompt = "انشر وبسّط العبارة:",
                formula = "(x + 5)^{2}",
                hint = "لا تنسَ الحد الأوسط 2ab.",
                step1 = SolutionStep(
                    title = "تطبيق القالب",
                    explanation = "مربع الأول + ضعفا الأول في الثاني + مربع الثاني.",
                    formula = "x^{2} + 2(x)(5) + 5^{2}",
                ),
                step2 = SolutionStep(
                    title = "إجراء الحسابات",
                    explanation = "2×5 = 10، و 5² = 25.",
                    formula = "x^{2} + 10x + 25",
                ),
                finalAnswer = SolutionStep(
                    title = "الناتج النهائي",
                    explanation = "ثلاثي حدود مرتّب تنازلياً.",
                    formula = "x^{2} + 10x + 25",
                ),
            ),
            GuidedExercise(
                title = "حساب ذهني سريع بفرق المربعين",
                difficulty = DifficultyLevel.MEDIUM,
                prompt = "احسب الناتج ذهنياً دون تربيع العددين الكبيرين:",
                formula = "103^{2} − 97^{2}",
                hint = "استعمل a² − b² = (a − b)(a + b).",
                step1 = SolutionStep(
                    title = "تفكيك الفرق إلى جداء",
                    explanation = "نضع a = 103 و b = 97.",
                    formula = "(103 − 97)(103 + 97)",
                ),
                step2 = SolutionStep(
                    title = "حساب القوسين",
                    explanation = "103 − 97 = 6، و 103 + 97 = 200.",
                    formula = "6 × 200",
                ),
                finalAnswer = SolutionStep(
                    title = "الناتج النهائي",
                    explanation = "وصلنا للناتج بعملية ضرب بسيطة جداً.",
                    formula = "1200",
                ),
            ),
            GuidedExercise(
                title = "فخ إشارات مكعب فرق حدّين بمعامل",
                difficulty = DifficultyLevel.TRAP_CONDITION,
                prompt = "انشر العبارة التالية بدقة:",
                formula = "(2x − 1)^{3}",
                hint = "عند حساب a² ضع (2x) كاملة داخل قوس فتحصل على 4x² وليس 2x²، وتناوب الإشارات (+ − + −).",
                step1 = SolutionStep(
                    title = "التعويض مع الأقواس",
                    explanation = "a = 2x و b = 1.",
                    formula = "(2x)^{3} − 3(2x)^{2}(1) + 3(2x)(1^{2}) − 1^{3}",
                ),
                step2 = SolutionStep(
                    title = "رفع القوى وضرب المعاملات",
                    explanation = "(2x)³ = 8x³، و 3×(4x²) = 12x²، و 3×2x = 6x.",
                    formula = "8x^{3} − 12x^{2} + 6x − 1",
                ),
                finalAnswer = SolutionStep(
                    title = "تحقّق بالتعويض عند x = 2",
                    explanation = "(4−1)³ = 27، وفي الناتج: 64 − 48 + 12 − 1 = 27.",
                    formula = "8x^{3} − 12x^{2} + 6x − 1",
                ),
            ),
        ),
        commonMistake = CommonMistake(
            summary = "توزيع التربيع على الحدين ونسيان الحد الأوسط 2ab.",
            wrongFormula = "(x + 3)^{2} = x^{2} + 9",
            rightFormula = "(x + 3)^{2} = x^{2} + 6x + 9",
            advice = "اختبر إجابتك دائماً برقم سريع مثل x = 1: الطرف الأيسر 4² = 16، بينما x² + 9 تعطي 10 فقط.",
        ),
        quiz = QuickQuiz(
            question = "ما الناتج الصحيح للجداء التالي؟",
            formula = "(3a + 1)(3a − 1)",
            options = listOf("3a^{2} − 1", "9a^{2} − 1", "9a^{2} + 1", "9a^{2} − 6a + 1"),
            correctIndex = 1,
            correctExplanation = "أحسنت! نربع الحد الأول كاملاً (3a)² = 9a² ناقص مربع الثاني 1² = 1.",
            wrongExplanation = "انتبه لتربيع المعامل 3 مع الحرف a معاً عند تطبيق متطابقة فرق المربعين.",
        ),
        futureUse = "ستستخدم هذه القوالب في تحليل كثيرات الحدود، وتبسيط الكسور، وفك (x + Δx)ⁿ عند إثبات قواعد الاشتقاق.",
        searchKeywords = listOf("متطابقات", "فرق مربعين", "مربع مجموع", "مكعب", "نشر"),
    ),

    MathModule(
        id = 8,
        title = "تحليل المقادير الجبرية ومبرهنة بيزو",
        stage = MathStage.ALGEBRA,
        coreIdea = "التحليل يحوّل المجموع إلى جداء أقواس بسيطة؛ وعند الدرجة الثالثة فما فوق تكشف مبرهنة بيزو واختبار الجذور الكسرية أول قوس ينعدم عنده كثير الحدود.",
        analogy = "مثل تفكيك آلة معقدة إلى تروس منفصلة: لمعرفة متى تتوقف الآلة (تساوي صفراً)، يكفي معرفة متى يتوقف ترس واحد منها.",
        prerequisiteId = 7,
        rules = listOf(
            MathRule(
                label = "مبرهنة بيزو (Bézout)",
                formula = "P(A) = 0  ⇔  P(x) = (x − A) · h(x)",
                note = "باقي قسمة كثير الحدود P(x) على (x − A) هو القيمة P(A).",
            ),
            MathRule(
                label = "اختبار الجذور الكسرية (عندما تكون المعاملات صحيحة)",
                formula = "x = \\frac{p}{q}  :  p  قاسم لـ  a_{0}   ,   q  قاسم لـ  a_{n}",
                note = "إذا كان معامل أعلى قوة a_n = 1، فأي جذر صحيح هو حتماً قاسم للحد الثابت a_0.",
            ),
        ),
        bookCorrection = null,
        examplePrompt = "حلّل كثير الحدود التالي وأوجد جميع جذوره في ℝ:",
        exampleFormula = "x^{3} + 3x^{2} − 10x − 24 = 0",
        exampleSteps = listOf(
            SolutionStep(
                title = "البحث عن جذر أول ضمن قواسم −24",
                explanation = "نجرّب القيم الصغيرة ±1, ±2, ±3؛ نجد أن x = 3 يحقق المعادلة: 27 + 27 − 30 − 24 = 0.",
                formula = "P(3) = 0  ⇒  (x − 3)  عامل",
            ),
            SolutionStep(
                title = "القسمة على (x − 3) لتخفيض الدرجة",
                explanation = "ناتج القسمة ثلاثي حدود من الدرجة الثانية.",
                formula = "x^{3} + 3x^{2} − 10x − 24 = (x − 3)(x^{2} + 6x + 8)",
            ),
            SolutionStep(
                title = "تحليل ثلاثي الحدود المتبقي",
                explanation = "نبحث عن عددين جداءهما 8 ومجموعهما 6 وهما 2 و 4.",
                formula = "(x − 3)(x + 2)(x + 4) = 0  ⇒  x ∈ {−4, −2, 3}",
            ),
        ),
        guidedExercises = listOf(
            GuidedExercise(
                title = "تحليل فرق مكعبين",
                difficulty = DifficultyLevel.DIRECT,
                prompt = "حلّل العبارة التالية إلى جداء عاملين:",
                formula = "x^{3} − 8",
                hint = "لاحظ أن 8 = 2³، ثم طبّق متطابقة فرق المكعبين.",
                step1 = SolutionStep(
                    title = "كتابة القوس الصغير",
                    explanation = "نأخذ الجذر التكعيبي لكل حد بنفس الإشارة.",
                    formula = "(x − 2)(…)",
                ),
                step2 = SolutionStep(
                    title = "تشكيل القوس الكبير",
                    explanation = "مربع الأول + الأول×الثاني + مربع الثاني.",
                    formula = "(x − 2)(x^{2} + 2x + 4)",
                ),
                finalAnswer = SolutionStep(
                    title = "الناتج النهائي",
                    explanation = "القوس الثاني مميزه سالب (4 − 16 = −12) فلا يتحلّل في ℝ.",
                    formula = "(x − 2)(x^{2} + 2x + 4)",
                ),
            ),
            GuidedExercise(
                title = "تحليل درجة ثالثة بالتجميع",
                difficulty = DifficultyLevel.MEDIUM,
                prompt = "أوجد جميع جذور المعادلة التالية:",
                formula = "x^{3} − 3x^{2} − 16x + 48 = 0",
                hint = "اسحب x² عاملاً مشتركاً من أول حدّين و −16 من آخر حدّين.",
                step1 = SolutionStep(
                    title = "التجميع وإخراج العامل المشترك",
                    explanation = "يظهر القوس المشترك (x − 3) مباشرة.",
                    formula = "x^{2}(x − 3) − 16(x − 3) = 0",
                ),
                step2 = SolutionStep(
                    title = "إخراج (x − 3) وتفكيك فرق المربعين",
                    explanation = "نحلّل x² − 16 إلى (x − 4)(x + 4).",
                    formula = "(x − 3)(x − 4)(x + 4) = 0",
                ),
                finalAnswer = SolutionStep(
                    title = "الجذور الثلاثة",
                    explanation = "أي واحد من الأقواس يساوي الصفر يعطي جذراً.",
                    formula = "x ∈ {−4, 3, 4}",
                ),
            ),
            GuidedExercise(
                title = "فخ قابلية القسمة في بيزو",
                difficulty = DifficultyLevel.TRAP_CONDITION,
                prompt = "تحقّق هل يقبل كثير الحدود التالي القسمة على (x − 2) دون باقٍ:",
                formula = "P(x) = x^{3} − 2x^{2} + x − 5",
                hint = "بدل القسمة المطولة، احسب P(2) فقط وفق مبرهنة بيزو.",
                step1 = SolutionStep(
                    title = "التعويض عند x = 2",
                    explanation = "نختار +2 لأننا نقسم على (x − 2).",
                    formula = "P(2) = 2^{3} − 2(2^{2}) + 2 − 5",
                ),
                step2 = SolutionStep(
                    title = "حساب الباقي",
                    explanation = "8 − 8 + 2 − 5 = −3.",
                    formula = "R = P(2) = −3",
                ),
                finalAnswer = SolutionStep(
                    title = "الحكم الصحيح",
                    explanation = "بما أن الباقي لا يساوي صفراً فكثير الحدود لا يقبل القسمة على (x − 2).",
                    formula = "لا يقبل القسمة  (الباقي = −3)",
                ),
            ),
        ),
        commonMistake = CommonMistake(
            summary = "تعويض x = −A بدل x = +A عند اختبار القسمة على (x − A).",
            wrongFormula = "القسمة على (x − 2) ⇔ نختبر P(−2)",
            rightFormula = "القسمة على (x − 2) ⇔ نختبر P(+2)",
            advice = "اجعل المقسوم عليه يساوي صفراً في ذهنك (x − 2 = 0 ⇒ x = 2)، تلك هي القيمة التي تعوّضها.",
        ),
        quiz = QuickQuiz(
            question = "أيٌّ من العوامل التالية يقسم كثير الحدود P(x) = x³ − 2x² − x + 2 دون باقٍ؟",
            options = listOf("(x − 1)", "(x − 3)", "(x + 2)", "(x + 3)"),
            correctIndex = 0,
            correctExplanation = "صحيح! بتعويض x = 1 نحصل على 1 − 2 − 1 + 2 = 0، فالعامل هو (x − 1).",
            wrongExplanation = "جرّب صفر كل قوس في P(x)؛ القيمة التي تعطي 0 تحدد العامل الصحيح.",
        ),
        futureUse = "ستستعمل مبرهنة بيزو مباشرة في حل معادلات الدرجة الثالثة والرابعة، وفي إزالة حالة عدم التعيين 0/0 عند حساب النهايات.",
        searchKeywords = listOf("تحليل", "بيزو", "عامل مشترك", "جذور كسرية", "كثير حدود", "قسمة"),
    ),

    MathModule(
        id = 9,
        title = "المعادلات من الدرجة الأولى والثانية والكسرية والقيمة المطلقة",
        stage = MathStage.ALGEBRA,
        coreIdea = "حل المعادلة يعني كشف كل قيم المجهول التي تحقق المساواة وتنتمي إلى مجال التعريف؛ ويحسم المميز Δ عدد حلول المعادلة التربيعية.",
        analogy = "مثل ميزان ذي كفّتين: كل خطوة تفعلها في الكفة اليمنى يجب أن تنفّذها في الكفة اليسرى نفسها ليبقى التوازن قائماً حتى ينفرد x وحده.",
        prerequisiteId = 8,
        rules = listOf(
            MathRule(
                label = "المعادلة من الدرجة الثانية والمميز Δ",
                formula = "Δ = b^{2} − 4ac   ,   x_{1,2} = \\frac{−b ± \\sqrt{Δ}}{2a}",
                note = "Δ > 0: جذران حقيقيان مختلفان. Δ = 0: جذر مضاعف واحد (−b/2a). Δ < 0: لا جذور حقيقية.",
            ),
            MathRule(
                label = "علاقتا فييت (مجموع وجداء الجذرين)",
                formula = "x_{1} + x_{2} = −\\frac{b}{a}   ,   x_{1} · x_{2} = \\frac{c}{a}",
            ),
            MathRule(
                label = "المعادلات الكسرية ومعادلات القيمة المطلقة",
                formula = "\\frac{P(x)}{Q(x)} = 0  ⇔  P(x) = 0  و  Q(x) ≠ 0",
                note = "في |A| = |B| ندرس حالتين: إما A = B أو A = −B.",
            ),
        ),
        bookCorrection = "في الصفحة 35 من المقرر (تمارين الفصل 2)، تكررت المعادلة نفسها حرفياً x³ + 4x² − 17x − 60 = 0 في التمرين 5 والتمرين 6. دُمجت الفكرة هنا لتجنب التكرار مع الإشارة إلى جذورها (−5, −3, 4).",
        examplePrompt = "حل المعادلة التربيعية التالية بالمميز Δ ثم تحقّق بعلاقتي فييت:",
        exampleFormula = "2x^{2} − 5x − 3 = 0",
        exampleSteps = listOf(
            SolutionStep(
                title = "حساب المميز Δ",
                explanation = "نحدد a = 2, b = −5, c = −3 ونعوض.",
                formula = "Δ = (−5)^{2} − 4(2)(−3) = 25 + 24 = 49",
            ),
            SolutionStep(
                title = "إيجاد الجذرين",
                explanation = "بما أن Δ = 49 > 0 و √49 = 7 فللمعادلة جذران حقيقيان مختلفان.",
                formula = "x_{1} = \\frac{5 + 7}{4} = 3   ,   x_{2} = \\frac{5 − 7}{4} = −\\frac{1}{2}",
            ),
            SolutionStep(
                title = "التحقق بفييت",
                explanation = "المجموع 3 − 1/2 = 5/2 = −b/a، والجداء −3/2 = c/a.",
                formula = "x ∈ {−\\frac{1}{2}, 3}",
            ),
        ),
        guidedExercises = listOf(
            GuidedExercise(
                title = "معادلة تربيعية مباشرة",
                difficulty = DifficultyLevel.DIRECT,
                prompt = "أوجد جذري المعادلة التالية:",
                formula = "x^{2} − 7x + 12 = 0",
                hint = "ابحث عن عددين جداءهما 12 ومجموعهما 7 (وهما معكوسان في القوس).",
                step1 = SolutionStep(
                    title = "التحليل المباشر",
                    explanation = "العددان هما −3 و −4 لأن (−3)(−4) = +12 و −3 − 4 = −7.",
                    formula = "(x − 3)(x − 4) = 0",
                ),
                step2 = SolutionStep(
                    title = "تصفير كل قوس",
                    explanation = "إما x − 3 = 0 أو x − 4 = 0.",
                    formula = "x = 3   أو   x = 4",
                ),
                finalAnswer = SolutionStep(
                    title = "مجموعة الحلول",
                    explanation = "كلاهما يحقق المعادلة.",
                    formula = "{3, 4}",
                ),
            ),
            GuidedExercise(
                title = "معادلة قيمة مطلقة",
                difficulty = DifficultyLevel.MEDIUM,
                prompt = "حل المعادلة التالية في ℝ:",
                formula = "\\abs{3x − 2} = 5",
                hint = "بما أن 5 > 0 فهناك احتمالان: ما داخل المطلقة يساوي +5 أو −5.",
                step1 = SolutionStep(
                    title = "الحالة الموجبة",
                    explanation = "3x − 2 = 5 ⇒ 3x = 7.",
                    formula = "x_{1} = \\frac{7}{3}",
                ),
                step2 = SolutionStep(
                    title = "الحالة السالبة",
                    explanation = "3x − 2 = −5 ⇒ 3x = −3.",
                    formula = "x_{2} = −1",
                ),
                finalAnswer = SolutionStep(
                    title = "مجموعة الحلول",
                    explanation = "الحلان صحيحان بعد التعويض.",
                    formula = "{−1, \\frac{7}{3}}",
                ),
            ),
            GuidedExercise(
                title = "فخ تصفير المقام في المعادلة الكسرية",
                difficulty = DifficultyLevel.TRAP_CONDITION,
                prompt = "أوجد الحل المقبول فقط للمعادلة:",
                formula = "\\frac{x^{2} − 4}{x − 2} = 0",
                hint = "ابدأ دائماً باستبعاد أصفار المقام قبل النظر إلى البسط.",
                step1 = SolutionStep(
                    title = "شرط المقام",
                    explanation = "المقام ينعدم عند x = 2 فيُستبعد تماماً من مجموعة التعريف.",
                    formula = "x ≠ 2",
                ),
                step2 = SolutionStep(
                    title = "حل معادلة البسط",
                    explanation = "x² − 4 = 0 تعطي قيمتين هما +2 و −2.",
                    formula = "x = 2  (مرفوض)   ,   x = −2  (مقبول)",
                ),
                finalAnswer = SolutionStep(
                    title = "الحل الوحيد المقبول",
                    explanation = "نستبعد x = 2 لأنه يجعل الكسر غير معرّف (0/0).",
                    formula = "x = −2",
                ),
            ),
        ),
        commonMistake = CommonMistake(
            summary = "تجاهل شرط عدم انعدام المقام عند حل المعادلات الكسرية أو إهمال أحد الحلين في |A| = |B|.",
            wrongFormula = "\\frac{x^{2} − 1}{x − 1} = 0  ⇒  x ∈ {−1, 1}",
            rightFormula = "x ≠ 1  ⇒  x = −1  فقط",
            advice = "سجّل القيم الممنوعة (أصفار المقام) في أول سطر من الحل قبل أي اختصار.",
        ),
        quiz = QuickQuiz(
            question = "ما حلا المعادلة التالية؟",
            formula = "\\abs{4x + 7} = \\abs{3x + 5}",
            options = listOf("−2 و −\\frac{12}{7}", "−2 فقط", "2 و \\frac{12}{7}", "لا يوجد حل"),
            correctIndex = 0,
            correctExplanation = "رائع! الحالة الأولى: 4x+7 = 3x+5 ⇒ x = −2. والثانية: 4x+7 = −3x−5 ⇒ 7x = −12 ⇒ x = −12/7.",
            wrongExplanation = "في |A| = |B| افحص الحالتين معاً: A = B ثم A = −B.",
        ),
        futureUse = "حل المعادلات يشكّل الأساس لإيجاد نقاط تقاطع المنحنيات مع المحاور وأصفار المشتق الأول والثاني في التحليل الرياضي.",
        searchKeywords = listOf("معادلة", "مميز", "دلتا", "فييت", "كسرية", "قيمة مطلقة", "جذور"),
    ),

    MathModule(
        id = 10,
        title = "المتراجحات والفترات العددية",
        stage = MathStage.ALGEBRA,
        coreIdea = "المتراجحة تبحث عن مجال كامل من القيم بدل رقم واحد؛ وتنقلب إشارتها فقط عند الضرب أو القسمة بعدد سالب.",
        analogy = "مثل بوابة أمان تسمح بدخول كل من تجاوز طوله 150 سم: الجواب ليس شخصاً واحداً بل نطاق كامل من الأطوال، وعند عكس اتجاه الفحص (ضرب بسالب) ينعكس شرط الدخول.",
        prerequisiteId = 9,
        rules = listOf(
            MathRule(
                label = "القاعدة الحاسمة لإشارة المتراجحة",
                formula = "a < b  و  c < 0  ⇒  ac > bc",
                note = "الجمع والطرح أو الضرب بموجب يحفظ جهة التراجع كما هي.",
            ),
            MathRule(
                label = "المتراجحة المزدوجة وإشارة ثلاثي الحدود",
                formula = "a < f(x) < b  ⇔  I = I_{1} ∩ I_{2}",
                note = "في ax²+bx+c عند وجود جذرين: داخل الجذرين عكس إشارة a، وخارجهما مثل إشارة a.",
            ),
            MathRule(
                label = "المتراجحة الخطية بمجهولين ax + by + c > 0",
                formula = "M_{0}(x_{0}, y_{0})  ⇒  A_{0} = ax_{0} + by_{0} + c",
                note = "نختبر نقطة واحدة خارج المستقيم (غالباً (0,0) إن لم تقع عليه) لتحديد نصف المستوي المطلوب.",
            ),
        ),
        bookCorrection = "في الصفحة 44 من المقرر (مثال 3-9)، يضع مخطط الإشارة إشارة سالبة (−) للمقدار x² في المجال ]−∞, 0[ وهو خطأ فادح لأن مربع أي عدد حقيقي غير سالب دائماً (x² ≥ 0). وبالتالي الحل الصحيح للمتراجحة x²(3x−5)(x−2)(2x+3) > 0 هو ]−3/2, 0[ ∪ ]0, 5/3[ ∪ ]2, +∞[ وليس المجالات المطبوعة في الصفحة 44.",
        examplePrompt = "حل المتراجحة الكسرية التالية في ℝ مع الانتباه للمقام:",
        exampleFormula = "\\frac{2x + 3}{x − 1} < 2",
        exampleSteps = listOf(
            SolutionStep(
                title = "تحديد القيمة الممنوعة وتصفير أحد الطرفين",
                explanation = "المقام ينعدم عند x = 1، وننقل العدد 2 للطرف الأيسر ولا نضرب بالمقام لأنه مجهول الإشارة.",
                formula = "\\frac{2x + 3}{x − 1} − 2 < 0",
            ),
            SolutionStep(
                title = "توحيد المقامات وتبسيط البسط",
                explanation = "(2x + 3) − 2(x − 1) = 2x + 3 − 2x + 2 = 5.",
                formula = "\\frac{5}{x − 1} < 0",
            ),
            SolutionStep(
                title = "دراسة إشارة الكسر",
                explanation = "البسط 5 موجب دائماً، لذا يكون الكسر سالباً فقط عندما يكون المقام سالباً (x − 1 < 0).",
                formula = "x ∈ ]−∞, 1[",
            ),
        ),
        guidedExercises = listOf(
            GuidedExercise(
                title = "متراجحة من الدرجة الثانية",
                difficulty = DifficultyLevel.DIRECT,
                prompt = "أوجد مجموعة حلول المتراجحة:",
                formula = "x^{2} > 2x + 3",
                hint = "انقل جميع الحدود للطرف الأيسر وحلّل ثلاثي الحدود إلى قوسين.",
                step1 = SolutionStep(
                    title = "التصفير والتحليل",
                    explanation = "x² − 2x − 3 = (x + 1)(x − 3).",
                    formula = "(x + 1)(x − 3) > 0",
                ),
                step2 = SolutionStep(
                    title = "قاعدة إشارة ثلاثي الحدود",
                    explanation = "معامل x² موجب، فيكون المقدار موجباً خارج الجذرين −1 و 3.",
                    formula = "x < −1   أو   x > 3",
                ),
                finalAnswer = SolutionStep(
                    title = "مجموعة الحلول",
                    explanation = "نستبعد الجذرين لأن الإشارة (>) تماماً.",
                    formula = "]−∞, −1[ ∪ ]3, +∞[",
                ),
            ),
            GuidedExercise(
                title = "اختبار نقطة لنصف مستوٍ",
                difficulty = DifficultyLevel.MEDIUM,
                prompt = "تحقّق هل تقع نقطة المبدأ (0, 0) ضمن منطقة حلول المتراجحة التالية:",
                formula = "3x − 4y − 5 < 0",
                hint = "عوّض x = 0 و y = 0 في الطرف الأيسر وراقب إشارة الناتج.",
                step1 = SolutionStep(
                    title = "حساب القوة التحليلية لنقطة المبدأ",
                    explanation = "نعوّض إحداثيات M_0(0, 0) في العبارة.",
                    formula = "A_{0} = 3(0) − 4(0) − 5 = −5",
                ),
                step2 = SolutionStep(
                    title = "المقارنة مع شرط المتراجحة",
                    explanation = "بما أن −5 < 0 فالنقطة (0, 0) تحقق الشرط.",
                    formula = "−5 < 0  ✓",
                ),
                finalAnswer = SolutionStep(
                    title = "الاستنتاج",
                    explanation = "نصف المستوي الذي يحوي المبدأ هو منطقة الحل المطلوبة (والمستقيم نفسه منقّط خارج الحل).",
                    formula = "نعم، (0, 0) داخل منطقة الحل",
                ),
            ),
            GuidedExercise(
                title = "فخ المتراجحة المزدوجة المستحيلة",
                difficulty = DifficultyLevel.TRAP_CONDITION,
                prompt = "حل المتراجحة المزدوجة التالية في ℝ:",
                formula = "5x + 1 < 2x − 3 < 7x + 2",
                hint = "افصلها إلى متراجحتين مترابطتين بـ (و)، ثم ابحث عن التقاطع I₁ ∩ I₂.",
                step1 = SolutionStep(
                    title = "حل المتراجحة الأولى",
                    explanation = "5x + 1 < 2x − 3 ⇒ 3x < −4.",
                    formula = "I_{1} = ]−∞, −\\frac{4}{3}[",
                ),
                step2 = SolutionStep(
                    title = "حل المتراجحة الثانية",
                    explanation = "2x − 3 < 7x + 2 ⇒ −5 < 5x ⇒ x > −1.",
                    formula = "I_{2} = ]−1, +∞[",
                ),
                finalAnswer = SolutionStep(
                    title = "التقاطع النهائي",
                    explanation = "لا يوجد أي عدد أصغر من −1.33 وأكبر من −1 في الوقت نفسه!",
                    formula = "I_{1} ∩ I_{2} = ∅  (مستحيلة الحل)",
                ),
            ),
        ),
        commonMistake = CommonMistake(
            summary = "ضرب طرفي المتراجحة الكسرية بالمقام المجهول x − 1 مباشرة دون معرفة إشارته.",
            wrongFormula = "\\frac{5}{x − 1} < 0  ⇒  5 < 0",
            rightFormula = "5 > 0  ⇒  x − 1 < 0  ⇒  x < 1",
            advice = "في المتراجحات الكسرية لا تحذف المقام أبداً إلا إذا ضربت بمربعه الموجب تماماً، والأبسط أن تصفر طرفاً وتدرس الإشارة.",
        ),
        quiz = QuickQuiz(
            question = "ما مجال حلول المتراجحة المزدوجة التالية؟",
            formula = "−2 + 3x < 7x < x + 2",
            options = listOf("]−\\frac{1}{2}, \\frac{1}{3}[", "[−\\frac{1}{2}, \\frac{1}{3}]", "]−∞, −\\frac{1}{2}[", "∅"),
            correctIndex = 0,
            correctExplanation = "ممتاز! من الأولى −2 < 4x ⇒ x > −1/2، ومن الثانية 6x < 2 ⇒ x < 1/3.",
            wrongExplanation = "فكها إلى متراجحتين: −2 + 3x < 7x و 7x < x + 2، ثم خذ التقاطع بين المجالين.",
        ),
        futureUse = "ستستعمل دراسة إشارة المتراجحات في كل مسألة تعيين مجموعة تعريف جذر أو لوغاريتم، وفي تحديد مجالات التزايد والتناقص والتقعر.",
        searchKeywords = listOf("متراجحة", "متباينة", "فترات", "مزدوجة", "كسرية", "نصف مستو"),
    ),

    MathModule(
        id = 11,
        title = "اللوغاريتمات والمعادلات اللوغاريتمية",
        stage = MathStage.ALGEBRA,
        coreIdea = "اللوغاريتم هو السؤال العكسي للأس: ما القوة التي نرفع إليها الأساس a لنحصل على العدد الموجب b؟ ولا معنى له أبداً إلا لمضمون موجب تماماً.",
        analogy = "مثل آلة لفك التشفير الزمني: إذا كانت البطارية تتضاعف كل عام، فاللوغاريتم يخبرك فوراً بعدد الأعوام المطلوبة للوصول إلى سعة محددة بدل التجربة العشوائية (لكن لا يمكنك أبداً سؤاله عن سعة صفرية أو سالبة).",
        prerequisiteId = 5,
        complexityLevel = ComplexityLevel.RULES_HEAVY,
        rulesMap = RulesMap(
            domainCondition = "شرط إلزامي قبل أي خطوة: المضمون داخل كل لوغاريتم موجب تماماً (x > 0)، والأساس يحقق (a > 0 و a ≠ 1). القيمة log 0 غير معرّفة.",
            firstExtraction = "استخرج أولاً تقاطع شروط جميع المضمونات الموجودة، ثم وحّد الأساس باستخدام خواص اللوغاريتم (الضرب/القسمة/الأس أو تغيير الأساس) لتصبح الصيغة log_a(A) = log_a(B) أو a^y = b.",
            applicationOrder = listOf(
                "اكتب مجموعة التعريف (تقاطع كل شرط مضمون > 0) قبل لمس المعادلة.",
                "أرجِع المعاملات الخارجية كأسس للداخل: n·log x = log(xⁿ)، وحوّل الجمع إلى ضرب والطرح إلى قسمة.",
                "تخلّص من اللوغاريتم المتشابه في الطرفين (A = B) أو حوّل إلى الصورة الأسية.",
                "حل المعادلة الجبرية الناتجة، ثم ارفض فوراً أي قيمة خارج مجموعة التعريف التي كتبتها في الخطوة 1.",
            ),
            usedRuleReminder = "استُخدمت في الحل ثلاثية اللوغاريتمات: تحديد المجال (المضمون > 0) أولاً ← توحيد اللوغاريتمات بقوانين الجمع/الأس ← تصفية الجذور لاستبعاد القيم المرفوضة.",
        ),
        rules = listOf(
            MathRule(
                label = "التعريف المكافئ للأس واللوغاريتم",
                formula = "b = a^{x}  ⇔  log_{a} b = x   (a > 0, a ≠ 1, b > 0)",
                note = "الأساس 10 يُكتب log، والأساس الطبيعي e ≈ 2.718 يُكتب ln.",
            ),
            MathRule(
                label = "خواص الجداء والقسمة والأس",
                formula = "log_{a}(x·y) = log_{a} x + log_{a} y   ,   log_{a}(\\frac{x}{y}) = log_{a} x − log_{a} y   ,   log_{a}(x^{n}) = n·log_{a} x",
            ),
            MathRule(
                label = "تغيير الأساس والربط بالتابع الأسي e",
                formula = "log_{a} b = \\frac{1}{log_{b} a}   ,   a^{x} = e^{x · ln a}",
                note = "وتُستخدم أيضاً في حساب زمن الفائدة المركبة: S_n = S(1+i)^n.",
            ),
        ),
        bookCorrection = "في الصفحة 24 يكتب المقرر b^{−∞} = 0 ⇔ log_b 0 = −∞ وكأن log_b 0 قيمة عددية؛ والصحيح رياضياً أن log_b 0 غير معرّف، وإنما نهايته من اليمين تؤول إلى −∞ (عندما b > 1). كذلك في الصفحة 61 تكررت المعادلة 2 log x = log(7x + 8) حرفياً في البندين 10(i) و 10(v).",
        examplePrompt = "حل المعادلة اللوغاريتمية التالية مع فحص شرط التعريف:",
        exampleFormula = "2 log x = log(7x + 8)",
        exampleSteps = listOf(
            SolutionStep(
                title = "تحديد مجموعة التعريف أولاً",
                explanation = "يشترط x > 0 و 7x + 8 > 0 (أي x > −8/7)، والتقاطع هو:",
                formula = "D = ]0, +∞[",
            ),
            SolutionStep(
                title = "إدخال المعامل 2 كأس وإزالة اللوغاريتم",
                explanation = "2 log x = log(x²)، وبمساواة المضمونين نحصل على معادلة تربيعية.",
                formula = "log(x^{2}) = log(7x + 8)  ⇒  x^{2} − 7x − 8 = 0",
            ),
            SolutionStep(
                title = "التحليل واستبعاد الحل الخارج عن المجال",
                explanation = "(x − 8)(x + 1) = 0 تعطي 8 و −1، فنرفض −1 لأنه خارج ]0, +∞[.",
                formula = "x = 8  (مقبول)   ,   x = −1  (مرفوض)",
            ),
        ),
        guidedExercises = listOf(
            GuidedExercise(
                title = "حساب لوغاريتمات مباشرة",
                difficulty = DifficultyLevel.DIRECT,
                prompt = "احسب القيمة العددية للعبارة التالية دون آلة حاسبة:",
                formula = "log_{2} 32 − log_{3} 9",
                hint = "اسأل نفسك: 2 أس كم = 32؟ و 3 أس كم = 9؟",
                step1 = SolutionStep(
                    title = "تحويل العددين إلى قوى",
                    explanation = "نلاحظ أن 32 = 2⁵ و 9 = 3².",
                    formula = "log_{2}(2^{5}) − log_{3}(3^{2})",
                ),
                step2 = SolutionStep(
                    title = "تطبيق خاصية log_a(aⁿ) = n",
                    explanation = "اللوغاريتم يلغي الأساس المطابق له.",
                    formula = "5 − 2",
                ),
                finalAnswer = SolutionStep(
                    title = "الناتج النهائي",
                    explanation = "الفرق يساوي 3.",
                    formula = "3",
                ),
                ruleReminder = "log_a(aⁿ) = n بشرط a > 0 و a ≠ 1.",
            ),
            GuidedExercise(
                title = "معادلة لوغاريتمية بجذر تربيعي",
                difficulty = DifficultyLevel.MEDIUM,
                prompt = "حل المعادلة التالية في ℝ:",
                formula = "4 log \\sqrt{x} = log(5x + 6)",
                hint = "ابدأ بشرط التعريف (x > 0)، ثم أدخل العدد 4 كأس على √x.",
                step1 = SolutionStep(
                    title = "المجال وتبسيط الأس",
                    explanation = "المجال ]0, +∞[، و (√x)⁴ = x^{4/2} = x².",
                    formula = "log(x^{2}) = log(5x + 6)  ⇒  x^{2} − 5x − 6 = 0",
                ),
                step2 = SolutionStep(
                    title = "حل المعادلة التربيعية",
                    explanation = "بالتحليل نحصل على (x − 6)(x + 1) = 0.",
                    formula = "x = 6   أو   x = −1",
                ),
                finalAnswer = SolutionStep(
                    title = "تصفية الحلول حسب المجال",
                    explanation = "نرفض x = −1 لأن √(−1) و log(−1) غير معرّفين في ℝ.",
                    formula = "x = 6  فقط",
                ),
                ruleReminder = "لا تنسَ إدخال المعامل الخارجي كأس قبل حذف اللوغاريتم، ثم افحص شرط المجال.",
            ),
            GuidedExercise(
                title = "فخ تحويل الأس ومجال اللوغاريتم",
                difficulty = DifficultyLevel.TRAP_CONDITION,
                prompt = "أولاً اكتب y = 6^{x} بصيغة أسية للأساس e، ثم عيّن مجموعة تعريف f(x) = log(1 − x^{2}):",
                hint = "استعمل a = e^{ln a} للجزء الأول، وحل المتراجحة 1 − x² > 0 للجزء الثاني.",
                step1 = SolutionStep(
                    title = "تحويل الأساس إلى e",
                    explanation = "نضع 6 = e^{ln 6} ثم نضرب الأسس.",
                    formula = "6^{x} = (e^{ln 6})^{x} = e^{x · ln 6}",
                ),
                step2 = SolutionStep(
                    title = "شرط تعريف اللوغاريتم",
                    explanation = "نريد ما داخل اللوغاريتم موجباً تماماً (لا نسمح بالصفر!).",
                    formula = "1 − x^{2} > 0  ⇒  x^{2} < 1  ⇒  −1 < x < 1",
                ),
                finalAnswer = SolutionStep(
                    title = "النتيجتان النهائيتان",
                    explanation = "المجال مفتوح عند −1 و +1 لأن log 0 غير معرّف.",
                    formula = "y = e^{x · ln 6}   ,   D = ]−1, 1[",
                ),
                ruleReminder = "المجال في اللوغاريتم مفتوح دائماً لأن الصفر مرفوض تماماً.",
            ),
        ),
        commonMistake = CommonMistake(
            summary = "توزيع اللوغاريتم على الجمع أو قبول حل سالب لأنه حقق المعادلة الجبرية بعد حذف اللوغاريتم.",
            wrongFormula = "log(x + y) = log x + log y",
            rightFormula = "log(x · y) = log x + log y",
            advice = "قوانين اللوغاريتم تخفّض درجة العملية خطوة (الضرب يصبح جمعاً)، ولا تُبسّط الجمع داخل القوس أبداً.",
        ),
        quiz = QuickQuiz(
            question = "ما حل المعادلة اللوغاريتمية التالية؟",
            formula = "log x − log 3 = log 5",
            options = listOf("8", "2", "15", "\\frac{5}{3}"),
            correctIndex = 2,
            correctExplanation = "ممتاز! ننقل −log 3 للطرف الثاني فتصبح log x = log 3 + log 5 = log(15)، إذن x = 15 (وهو موجب ومقبول).",
            wrongExplanation = "اجمع log 5 + log 3 وحوّل جمع اللوغاريتمات إلى لوغاريتم جداء (5 × 3).",
        ),
        futureUse = "ستستخدم تحويل a^x = e^{x ln a} وخواص اللوغاريتم في اشتقاق وتكامل التوابع الأسية واللوغاريتمية وحساب النمو التراكمي.",
        searchKeywords = listOf("لوغاريتم", "أس طبيعي", "تغيير أساس", "فائدة مركبة", "شروط مجال", "ln"),
    ),
)
