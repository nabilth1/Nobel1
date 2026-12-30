package com.example.data

/**
 * المرحلة 1: التأسيس (المربعات 01 إلى 04)
 * مستخلَصة ومُعاد صياغتها بالكامل من الفصل الأول في مقرر الرياضيات (SVU)، بدون نسخ حرفي أو جداول.
 */
val foundationModules: List<MathModule> = listOf(
    MathModule(
        id = 1,
        title = "العمليات الحسابية الأساسية وأولوياتها والرموز",
        stage = MathStage.FOUNDATION,
        coreIdea = "توحيد ترتيب تنفيذ العمليات وفهم رموز الاختصار مثل Σ و Π يضمن وصول الجميع إلى الناتج الصحيح نفسه.",
        analogy = "مثل إعداد خط إنتاج في ورشة: لا يمكنك تغليف المنتج قبل تركيبه وتثبيته؛ وفي الحساب ننهي الأقواس والقوى والضرب قبل الجمع والطرح.",
        prerequisiteId = null,
        rules = listOf(
            MathRule(
                label = "الترتيب القياسي لتنفيذ العمليات",
                formula = "( )  ⇒  a^{n}, \\sqrt{a}  ⇒  × , ÷  ⇒  + , −",
                note = "عند تساوي الأولوية (الضرب مع القسمة، أو الجمع مع الطرح) نتحرك دائماً من اليسار إلى اليمين.",
            ),
            MathRule(
                label = "خاصية التوزيع للضرب على الجمع والطرح",
                formula = "a × (b ± c) = a × b ± a × c",
            ),
            MathRule(
                label = "رموز المجموع (Σ) والجداء (Π) المختصرة",
                formula = "Σ_{i=1}^{n} x_{i} = x_{1} + x_{2} + … + x_{n}   ,   Π_{i=1}^{n} x_{i} = x_{1} · x_{2} · … · x_{n}",
                note = "من أشهر الرموز المتكررة أيضاً: α, β, θ للزوايا، ε لنصف قطر الجوار، Δ للمميز أو المحدد، ∅ للمجموعة الخالية، و Ω للمجموعة الكلية.",
            ),
        ),
        bookCorrection = null,
        examplePrompt = "احسب قيمة العبارة التالية بالتسلسل الصحيح للأولويات:",
        exampleFormula = "4 + 3 × (6 − 2) − 10 ÷ 2",
        exampleSteps = listOf(
            SolutionStep(
                title = "نفّذ ما داخل الأقواس أولاً",
                explanation = "نحسب الفرق 6 − 2 ليتحوّل القوس إلى 4.",
                formula = "4 + 3 × 4 − 10 ÷ 2",
            ),
            SolutionStep(
                title = "نفّذ الضرب والقسمة قبل الجمع والطرح",
                explanation = "نحسب 3 × 4 = 12 و 10 ÷ 2 = 5.",
                formula = "4 + 12 − 5",
            ),
            SolutionStep(
                title = "اختم بالجمع والطرح من اليسار لليمين",
                explanation = "4 + 12 = 16، ثم نطرح 5 فنحصل على الناتج النهائي.",
                formula = "16 − 5 = 11",
            ),
        ),
        guidedExercises = listOf(
            GuidedExercise(
                title = "تطبيق مباشر للأولويات",
                difficulty = DifficultyLevel.DIRECT,
                prompt = "احسب ناتج العبارة التالية بدقة:",
                formula = "5 + 2 × (8 − 3)",
                hint = "تجاهل الجمع في البداية وافتح القوس (8 − 3) أولاً.",
                step1 = SolutionStep(
                    title = "حساب القوس",
                    explanation = "نحسب الفرق داخل القوس فيصبح 5.",
                    formula = "5 + 2 × 5",
                ),
                step2 = SolutionStep(
                    title = "تنفيذ الضرب",
                    explanation = "الضرب يسبق الجمع، فنحسب 2 × 5 = 10.",
                    formula = "5 + 10",
                ),
                finalAnswer = SolutionStep(
                    title = "الجمع النهائي",
                    explanation = "نجمع العددين للحصول على القيمة النهائية.",
                    formula = "15",
                ),
                ruleReminder = "الأقواس أولاً، ثم الضرب والقسمة، ثم الجمع والطرح.",
            ),
            GuidedExercise(
                title = "فك رمز المجموع Σ",
                difficulty = DifficultyLevel.MEDIUM,
                prompt = "احسب قيمة المجموع التالي بتعويض i من 1 إلى 4:",
                formula = "Σ_{i=1}^{4} (2i − 1)",
                hint = "عوض عن i بالقيم 1، 2، 3، 4 على التوالي ثم اجمع النواتج.",
                step1 = SolutionStep(
                    title = "كتابة الحدود الأربعة",
                    explanation = "بتعويض i في (2i − 1) نحصل على أول أربعة أعداد فردية.",
                    formula = "(2·1 − 1) + (2·2 − 1) + (2·3 − 1) + (2·4 − 1)",
                ),
                step2 = SolutionStep(
                    title = "تبسيط كل حد",
                    explanation = "ننفّذ الضرب ثم الطرح داخل كل قوس.",
                    formula = "1 + 3 + 5 + 7",
                ),
                finalAnswer = SolutionStep(
                    title = "جمع الحدود",
                    explanation = "المجموع الكلي يساوي 16.",
                    formula = "16",
                ),
                ruleReminder = "Σ_{i=1}^{n} يعني جمع القيم الناتجة عن كل i متتالية.",
            ),
            GuidedExercise(
                title = "فخ تساوي الأولوية بين ÷ و ×",
                difficulty = DifficultyLevel.TRAP_CONDITION,
                prompt = "احذر ترتيب التنفيذ واحسب بدقة:",
                formula = "24 ÷ 4 × 2 − 10",
                hint = "القسمة والضرب متساويان في الأولوية؛ لا تبدأ بالضرب عشوائياً بل سر من اليسار لليمين.",
                step1 = SolutionStep(
                    title = "القسمة أولاً لأنها على اليسار",
                    explanation = "نحسب 24 ÷ 4 = 6 قبل الضرب بـ 2.",
                    formula = "6 × 2 − 10",
                ),
                step2 = SolutionStep(
                    title = "الضرب قبل الطرح",
                    explanation = "نحسب 6 × 2 = 12.",
                    formula = "12 − 10",
                ),
                finalAnswer = SolutionStep(
                    title = "الناتج النهائي",
                    explanation = "لو ضربنا 4 × 2 أولاً لظهر جواب خاطئ (−7)، والصحيح هو 2.",
                    formula = "2",
                ),
                ruleReminder = "عند تساوي الأولوية بين (× و ÷) ننفّذ من اليسار إلى اليمين.",
            ),
        ),
        commonMistake = CommonMistake(
            summary = "تنفيذ الجمع أو الضرب الأيمن قبل القسمة اليسرى لمجرد الظن بأن الضرب أقوى دائماً من القسمة.",
            wrongFormula = "24 ÷ 4 × 2 = 24 ÷ 8 = 3",
            rightFormula = "24 ÷ 4 × 2 = 6 × 2 = 12",
            advice = "الضرب والقسمة في مرتبة واحدة تماماً؛ أيهما يظهر أولاً من اليسار يُنفّذ أولاً.",
        ),
        quiz = QuickQuiz(
            question = "ما الناتج الصحيح للعبارة التالية؟",
            formula = "18 − 3 × (2 + 2) ÷ 2",
            options = listOf("30", "12", "6", "15"),
            correctIndex = 1,
            correctExplanation = "ممتاز! داخل القوس 4، ثم من اليسار لليمين: 3 × 4 = 12، ثم 12 ÷ 2 = 6، وأخيراً 18 − 6 = 12.",
            wrongExplanation = "ابدأ بالقوس (2 + 2 = 4)، ثم نفّذ 3 × 4 ÷ 2 من اليسار لليمين فتحصل على 6، ثم اطرحها من 18.",
        ),
        futureUse = "كل قاعدة لاحقة في المتتاليات والمصفوفات والتكامل تعتمد على فهم رموز Σ و Π واحترام أولوية العمليات بدون تردد.",
        searchKeywords = listOf("جمع", "طرح", "ضرب", "قسمة", "أقواس", "أولويات", "رموز", "سيغما", "إغريقية"),
    ),

    MathModule(
        id = 2,
        title = "الأعداد السالبة وقواعد الإشارات",
        stage = MathStage.FOUNDATION,
        coreIdea = "الإشارة السالبة تعكس الاتجاه على محور الأعداد؛ وضبط تفاعلها في الجمع والضرب والأسس يحسم دقة كل حل جبري.",
        analogy = "مثل ميزان حرارة رقمي: الارتفاع عن الصفر موجب، والهبوط دونه سالب؛ كل نزول إضافي يعمّق السالب، وإزالة دين (طرح سالب) ترفع رصيدك للأعلى.",
        prerequisiteId = 1,
        rules = listOf(
            MathRule(
                label = "الجمع والطرح حسب تشابه الإشارة",
                formula = "(−a) + (−b) = −(a + b)   ,   a − (−b) = a + b",
                note = "إذا اختلفت الإشارتان في الجمع نطرح القيمتين ونأخذ إشارة الأكبر مقداراً.",
            ),
            MathRule(
                label = "إشارة الضرب والقسمة",
                formula = "(−a)(−b) = +ab   ,   (−a)(+b) = −ab",
                note = "التشابه ينتج موجباً والاختلاف ينتج سالباً، وينطبق المبدأ نفسه على القسمة.",
            ),
            MathRule(
                label = "تأثير الأقواس مع القوة الزوجية والفردية",
                formula = "(−a)^{2} = +a^{2}   ,   −a^{2} = −(a^{2})   ,   (−a)^{3} = −a^{3}",
                note = "الأقواس هي التي تُدخل الإشارة السالبة تحت حكم الأس.",
            ),
        ),
        bookCorrection = null,
        examplePrompt = "احسب قيمة العبارة التالية مع مراقبة كل إشارة:",
        exampleFormula = "−8 + (−3) × (−5) − (−4)",
        exampleSteps = listOf(
            SolutionStep(
                title = "نفّذ الضرب أولاً",
                explanation = "جداء سالبين يعطي موجباً: (−3) × (−5) = +15، وتحويل طرح السالب (−(−4)) إلى +4.",
                formula = "−8 + 15 + 4",
            ),
            SolutionStep(
                title = "اجمع الحدود من اليسار لليمين",
                explanation = "−8 + 15 = +7، ثم نضيف 4 فنصل إلى الناتج النهائي.",
                formula = "7 + 4 = 11",
            ),
        ),
        guidedExercises = listOf(
            GuidedExercise(
                title = "تجميع إشارات مباشرة",
                difficulty = DifficultyLevel.DIRECT,
                prompt = "بسّط العبارة العددية التالية:",
                formula = "(−7) + (−5) − (−9)",
                hint = "حوّل −(−9) إلى +9 ثم اجمع السالبين معاً أولاً.",
                step1 = SolutionStep(
                    title = "تحويل طرح السالب إلى جمع",
                    explanation = "سالب السالب يعطي موجباً.",
                    formula = "−7 − 5 + 9",
                ),
                step2 = SolutionStep(
                    title = "دمج العددين السالبين",
                    explanation = "نجمع 7 + 5 ونحتفظ بالإشارة السالبة.",
                    formula = "−12 + 9",
                ),
                finalAnswer = SolutionStep(
                    title = "الناتج النهائي",
                    explanation = "نطرح 12 − 9 ونأخذ إشارة الأكبر (−).",
                    formula = "−3",
                ),
            ),
            GuidedExercise(
                title = "ضرب وقسمة مع إشارات مختلطة",
                difficulty = DifficultyLevel.MEDIUM,
                prompt = "احسب قيمة العبارة التالية:",
                formula = "(−4) × 3 − (−6) ÷ (−2)",
                hint = "احسب (−4)×3 وحدها، و (−6)÷(−2) وحدها ثم نفّذ الطرح بينهما.",
                step1 = SolutionStep(
                    title = "إنجاز الضرب والقسمة",
                    explanation = "(−4)×3 = −12، بينما (−6)÷(−2) = +3.",
                    formula = "−12 − (+3)",
                ),
                step2 = SolutionStep(
                    title = "تحويل الطرح إلى جمع سالب",
                    explanation = "الحدان الآن سالبان معاً.",
                    formula = "−12 − 3",
                ),
                finalAnswer = SolutionStep(
                    title = "الناتج النهائي",
                    explanation = "نجمع المقدارين ونبقي الإشارة السالبة.",
                    formula = "−15",
                ),
            ),
            GuidedExercise(
                title = "فخ التربيع مع الأقواس وبدونها",
                difficulty = DifficultyLevel.TRAP_CONDITION,
                prompt = "ميّز أثر القوس واحسب:",
                formula = "−4^{2} + (−4)^{2}",
                hint = "في الحد الأول التربيع للرقم 4 فقط، وفي الثاني التربيع للقوس كامل مع السالب.",
                step1 = SolutionStep(
                    title = "حساب الحد الأول",
                    explanation = "الإشارة السالبة خارج التربيع فتبقى خارجاً: −(4×4) = −16.",
                    formula = "−16 + (−4)^{2}",
                ),
                step2 = SolutionStep(
                    title = "حساب الحد الثاني",
                    explanation = "(−4) × (−4) = +16 لأن السالب داخل القوس.",
                    formula = "−16 + 16",
                ),
                finalAnswer = SolutionStep(
                    title = "الناتج النهائي",
                    explanation = "العددان متعاكسان فمجموعهما صفر، وليس 32.",
                    formula = "0",
                ),
            ),
        ),
        commonMistake = CommonMistake(
            summary = "إلغاء الإشارة السالبة عند التربيع حتى لو لم تكن محصورة داخل أقواس.",
            wrongFormula = "−5^{2} = +25",
            rightFormula = "−5^{2} = −25   ,   (−5)^{2} = +25",
            advice = "اسأل نفسك دائماً: ما الذي يلمس الأس مباشرة؟ إذا لم يوجد قوس فالسالب ينتظر في الخارج.",
        ),
        quiz = QuickQuiz(
            question = "ما الناتج الصحيح للعبارة التالية؟",
            formula = "(−2)^{3} − (−2)^{2}",
            options = listOf("−4", "−12", "4", "−8"),
            correctIndex = 1,
            correctExplanation = "صحيح! (−2)³ = −8 و (−2)² = +4، وعند الطرح: −8 − 4 = −12.",
            wrongExplanation = "الأس الفردي يُبقي السالب (−8) والزوجي يُلغيه (+4)، ثم نطرح +4 من −8.",
        ),
        futureUse = "سلامة الإشارات هي خط الدفاع الأول في حل المعادلات التربيعية ودراسة إشارة المشتق وجداول التغيرات والتكاملات المحدودة.",
        searchKeywords = listOf("سالب", "موجب", "إشارات", "أقواس", "تربيع", "تكعيب"),
    ),

    MathModule(
        id = 3,
        title = "المجموعات العددية والرموز الأساسية",
        stage = MathStage.FOUNDATION,
        coreIdea = "الأعداد الحقيقية ℝ تضم عائلات متداخلة من أبسط أعداد العدّ ℕ حتى الأعداد الصماء 𝕊، وكل مجموعة تحل مشكلة عجزت عنها السابقة.",
        analogy = "مثل خريطة عناوين متداخلة: منزلك داخل حيّ (ℕ)، والحيّ داخل مدينة (ℤ)، والمدينة داخل محافظة (ℚ)، وكلها ضمن دولة واحدة واسعة هي (ℝ) بينما تقع الغابات غير المنظمة في إقليم (𝕊).",
        prerequisiteId = 2,
        rules = listOf(
            MathRule(
                label = "التسلسل الهرمي لمجموعات الأعداد",
                formula = "ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ   ,   ℝ = ℚ ∪ 𝕊   ,   ℚ ∩ 𝕊 = ∅",
                note = "ℕ الطبيعية، ℤ الصحيحة، ℚ العادية (الكسرية p/q حيث q ≠ 0)، و 𝕊 غير العادية (عشرية غير منتهية وغير دورية مثل π و e و √2).",
            ),
            MathRule(
                label = "تقسيم مستقيم الأعداد الحقيقية",
                formula = "ℝ = ℝ^{+} ∪ {0} ∪ ℝ^{−}",
                note = "أي عدد حقيقي يقع إما ضمن العادية ℚ أو غير العادية 𝕊 ولا يمكن أن ينتمي إلى الاثنتين معاً.",
            ),
            MathRule(
                label = "التقاطع والاجتماع على المجالات",
                formula = "A ∩ B = {x : x ∈ A  و  x ∈ B}   ,   A ∪ B = {x : x ∈ A  أو  x ∈ B}",
            ),
        ),
        bookCorrection = "في الصفحة 17 من المقرر، يرمز الكتاب لمجموعة الأعداد غير العادية بالرمز 𝕊 (شائع أيضاً 𝕀 أو ℝ\\ℚ في مراجع أخرى)، كما يذكر sin 10 و tan 25 ضمنها من دون توضيح هل الزاوية بالدرجات أم بالراديان (القيمتان غير عاديتين في الحالتين لكن توضيح الوحدة ضروري).",
        examplePrompt = "لتكن المجالات A = [−2, +∞[ و B = ]−∞, 4[ و C = ]−1, 5]. أوجد تقاطعها:",
        exampleFormula = "A ∩ B   ,   A ∩ C   ,   B ∩ C",
        exampleSteps = listOf(
            SolutionStep(
                title = "حساب التقاطع A ∩ B",
                explanation = "نريد الأعداد التي هي أكبر أو تساوي −2 وأصغر تماماً من 4 معاً.",
                formula = "A ∩ B = [−2, 4[",
            ),
            SolutionStep(
                title = "حساب التقاطع A ∩ C",
                explanation = "كل عناصر C (بين −1 و 5) تحقق شرط x ≥ −2، لذلك يبقى المجال الأصغر كما هو.",
                formula = "A ∩ C = ]−1, 5]",
            ),
            SolutionStep(
                title = "حساب التقاطع B ∩ C",
                explanation = "نأخذ البداية الأكبر (−1 مفتوح) والنهاية الأصغر (4 مفتوح).",
                formula = "B ∩ C = ]−1, 4[",
            ),
        ),
        guidedExercises = listOf(
            GuidedExercise(
                title = "تصنيف أعداد إلى أصغر مجموعة",
                difficulty = DifficultyLevel.DIRECT,
                prompt = "حدّد أصغر مجموعة عددية ينتمي إليها كل عدد: 0 ، −12 ، 5/2 ، π",
                hint = "ابدأ بالفحص من الأصغر (ℕ) نحو الأكبر (ℤ ثم ℚ أو 𝕊).",
                step1 = SolutionStep(
                    title = "تصنيف العددين الصحيحين",
                    explanation = "الصفر يبدأ به المقرر في ℕ، و −12 عدد صحيح سالب.",
                    formula = "0 ∈ ℕ   ,   −12 ∈ ℤ",
                ),
                step2 = SolutionStep(
                    title = "تصنيف الكسر و π",
                    explanation = "الكسر 5/2 يكتب بصورة p/q فهو عادي، بينما π عشري غير منتهٍ وغير دوري.",
                    formula = "\\frac{5}{2} ∈ ℚ   ,   π ∈ 𝕊",
                ),
                finalAnswer = SolutionStep(
                    title = "الخلاصة",
                    explanation = "جميعها تنتمي في النهاية إلى الأعداد الحقيقية ℝ.",
                    formula = "0∈ℕ , −12∈ℤ , \\frac{5}{2}∈ℚ , π∈𝕊",
                ),
            ),
            GuidedExercise(
                title = "اتحاد وتقاطع مجالين",
                difficulty = DifficultyLevel.MEDIUM,
                prompt = "احسب التقاطع والاجتماع للمجالين التاليين:",
                formula = "I = [−4, 6]   ,   J = [0, 8[",
                hint = "التقاطع هو المنطقة المشتركة فقط، والاجتماع يضم كل ما يقع في أيٍّ من المجالين.",
                step1 = SolutionStep(
                    title = "تحديد المنطقة المشتركة (التقاطع)",
                    explanation = "تبدأ المشتركة عند 0 (مغلق في J ومشمول في I) وتنتهي عند 6 (مغلق في I ومشمول في J).",
                    formula = "I ∩ J = [0, 6]",
                ),
                step2 = SolutionStep(
                    title = "تحديد التغطية الكاملة (الاجتماع)",
                    explanation = "أصغر طرف هو −4 مغلق، وأكبر طرف هو 8 مفتوح.",
                    formula = "I ∪ J = [−4, 8[",
                ),
                finalAnswer = SolutionStep(
                    title = "الناتج النهائي",
                    explanation = "انتبه لإبقاء القوس مفتوحاً عند 8 لأنه غير مشمول في J ولا في I.",
                    formula = "I ∩ J = [0, 6]   ,   I ∪ J = [−4, 8[",
                ),
            ),
            GuidedExercise(
                title = "فخ الجذور والكسور الدورية",
                difficulty = DifficultyLevel.TRAP_CONDITION,
                prompt = "هل أحد العددين التاليين عدد غير عادي (∈ 𝕊)؟",
                formula = "A = \\frac{\\sqrt{16}}{2}   ,   B = 0.121212…",
                hint = "لا تحكم من الشكل فقط! بسّط الجذر وتذكّر طبيعة الكسور العشرية الدورية.",
                step1 = SolutionStep(
                    title = "تبسيط العدد A",
                    explanation = "جذر 16 عدد ناطق يساوي 4، ثم القسمة على 2 تعطي عدداً طبيعياً.",
                    formula = "A = \\frac{4}{2} = 2 ∈ ℕ ⊂ ℚ",
                ),
                step2 = SolutionStep(
                    title = "فحص العدد الدوري B",
                    explanation = "الكسور الدورية لها دائماً كسر عادي مولّد يساوي 12/99.",
                    formula = "B = \\frac{12}{99} = \\frac{4}{33} ∈ ℚ",
                ),
                finalAnswer = SolutionStep(
                    title = "الحكم الصحيح",
                    explanation = "كلاهما عدد عادي ℚ، وليس أيٌّ منهما في 𝕊.",
                    formula = "A ∈ ℚ   و   B ∈ ℚ",
                ),
            ),
        ),
        commonMistake = CommonMistake(
            summary = "اعتقاد أن كل عدد مكتوب بعلامة جذر أو بفواصل لا نهائية هو عدد غير عادي.",
            wrongFormula = "\\sqrt{9} ∈ 𝕊   ,   0.333… ∈ 𝕊",
            rightFormula = "\\sqrt{9} = 3 ∈ ℕ ⊂ ℚ   ,   0.333… = \\frac{1}{3} ∈ ℚ",
            advice = "بسّط العدد أولاً؛ الشرط الوحيد للانتماء إلى 𝕊 أن يكون غير منتهٍ وغير دوري معاً.",
        ),
        quiz = QuickQuiz(
            question = "أيٌّ من الأعداد التالية ينتمي إلى مجموعة الأعداد غير العادية 𝕊؟",
            options = listOf("\\sqrt{9}", "0.75", "\\cbrt{5}", "−\\frac{4}{7}"),
            correctIndex = 2,
            correctExplanation = "أحسنت! الجذر التكعيبي للعدد 5 لا يعطي قيمة عشرية منتهية أو دورية فهو عدد أصم غير عادي.",
            wrongExplanation = "جذر 9 يساوي 3، والبقية كسور عادية أو منتهية. الوحيد غير العادي هو الجذر التكعيبي لـ 5.",
        ),
        futureUse = "التمييز بين ℕ و ℤ و ℝ وفهم رموز التقاطع والاجتماع يرافقك في كتابة مجموعات التعريف وحلول المتراجحات.",
        searchKeywords = listOf("طبيعية", "صحيحة", "عادية", "غير عادية", "حقيقية", "مجالات", "تقاطع", "اجتماع"),
    ),

    MathModule(
        id = 4,
        title = "القيمة المطلقة والجوار والمسافة",
        stage = MathStage.FOUNDATION,
        coreIdea = "القيمة المطلقة تقيس المسافة الفعلية على مستقيم الأعداد دون اهتمام بالاتجاه، ولهذا تُستعمل لوصف أي جوار متناظر حول نقطة.",
        analogy = "مثل عدّاد المسافة في السيارة: سواء قُدت 5 كم نحو الشرق أو 5 كم نحو الغرب، فإن المسافة المقطوعة في الحالتين موجبة وتساوي 5 كم.",
        prerequisiteId = 3,
        rules = listOf(
            MathRule(
                label = "التعريف الأساسي والعلاقة مع الجذر التربيعي",
                formula = "\\abs{x} = \\sqrt{x^{2}} ≥ 0",
                note = "تساوي x إذا كان x ≥ 0، وتساوي −x (تعكس الإشارة) إذا كان x < 0.",
            ),
            MathRule(
                label = "الجوار المفتوح ومركز المجال ونصف قطره",
                formula = "α = \\frac{a + b}{2}   ,   ε = b − α   ⇒   x ∈ ]a, b[ ⇔ \\abs{x − α} < ε",
                note = "الجوار المحذوف للنقطة x_0 يستثني المركز نفسه: ]x_0 − ε, x_0 + ε[ \\ {x_0}.",
            ),
            MathRule(
                label = "متراجحات القيمة المطلقة الأساسية",
                formula = "\\abs{x} ≤ a ⇔ −a ≤ x ≤ a   ,   \\abs{x} ≥ a ⇔ (x ≤ −a  أو  x ≥ a)",
            ),
            MathRule(
                label = "المتراجحة المثلثية وخواص الضرب والقسمة",
                formula = "\\abs{x + y} ≤ \\abs{x} + \\abs{y}   ,   \\abs{\\abs{x} − \\abs{y}} ≤ \\abs{x − y}",
            ),
        ),
        bookCorrection = "في الصفحة 21 من المقرر (مبرهنة 1-4)، ورد خطأ في اتجاه المتراجحة كالتالي: |x| − |y| ≥ |x − y|. والصحيح هو عكس الإشارة: |x| − |y| ≤ |x − y| (وبشكل أقوى ||x| − |y|| ≤ |x − y|)، وهو تماماً ما أثبته الكتاب نفسه في السطور التي تليها مباشرة.",
        examplePrompt = "احسب قيمة العبارة التالية بالتدرج من الداخل إلى الخارج:",
        exampleFormula = "\\abs{2 − \\abs{−12}} − \\abs{−1 − \\abs{−1}}",
        exampleSteps = listOf(
            SolutionStep(
                title = "تصفية القيم المطلقة الداخلية أولاً",
                explanation = "نستبدل |−12| = 12 و |−1| = 1.",
                formula = "\\abs{2 − 12} − \\abs{−1 − 1}",
            ),
            SolutionStep(
                title = "تبسيط ما داخل كل قيمة مطلقة",
                explanation = "نحسب 2 − 12 = −10، و −1 − 1 = −2.",
                formula = "\\abs{−10} − \\abs{−2}",
            ),
            SolutionStep(
                title = "أخذ القيمة المطلقة ثم الطرح",
                explanation = "نحوّل كلاً منهما إلى موجب ثم نطرح.",
                formula = "10 − 2 = 8",
            ),
        ),
        guidedExercises = listOf(
            GuidedExercise(
                title = "الانتقال من المجال إلى الجوار",
                difficulty = DifficultyLevel.DIRECT,
                prompt = "اكتب المجال المفتوح التالي بدلالة القيمة المطلقة (المركز α ونصف القطر ε):",
                formula = "]−3, 7[",
                hint = "المركز هو متوسط الطرفين، ونصف القطر هو المسافة من المركز إلى أي طرف.",
                step1 = SolutionStep(
                    title = "حساب المركز α",
                    explanation = "نجمع الحدين ونقسم على 2.",
                    formula = "α = \\frac{−3 + 7}{2} = \\frac{4}{2} = 2",
                ),
                step2 = SolutionStep(
                    title = "حساب نصف القطر ε",
                    explanation = "نطرح المركز من الحد الأكبر.",
                    formula = "ε = 7 − 2 = 5",
                ),
                finalAnswer = SolutionStep(
                    title = "صيغة القيمة المطلقة",
                    explanation = "أي نقطة x تقع داخل المجال تبعد عن 2 مسافة أقل تماماً من 5.",
                    formula = "\\abs{x − 2} < 5",
                ),
            ),
            GuidedExercise(
                title = "إزالة رمز القيمة المطلقة باستخدام π",
                difficulty = DifficultyLevel.MEDIUM,
                prompt = "احسب القيمة الدقيقة بدون فواصل تقريبية:",
                formula = "\\abs{π − 3} + \\abs{10 − π}",
                hint = "قارن π ≈ 3.14 مع 3 ومع 10 لتعرف إشارة ما داخل كل مطلقة.",
                step1 = SolutionStep(
                    title = "تحديد إشارة كل مقدار",
                    explanation = "بما أن π > 3 فإن (π − 3) موجب، وبما أن 10 > π فإن (10 − π) موجب أيضاً.",
                    formula = "(π − 3) + (10 − π)",
                ),
                step2 = SolutionStep(
                    title = "اختصار π مع −π",
                    explanation = "العددان π و −π يلغيان بعضهما تماماً.",
                    formula = "10 − 3",
                ),
                finalAnswer = SolutionStep(
                    title = "الناتج النهائي",
                    explanation = "الجواب عدد صحيح دقيق يساوي 7.",
                    formula = "7",
                ),
            ),
            GuidedExercise(
                title = "فخ الجذر التربيعي لمربع مقدار مجهول",
                difficulty = DifficultyLevel.TRAP_CONDITION,
                prompt = "بسّط العبارة التالية علماً بأن x < 4:",
                formula = "\\sqrt{(x − 4)^{2}}",
                hint = "لا تحذف الجذر مع التربيع مباشرة؛ استبدلها أولاً بالقيمة المطلقة |x − 4|.",
                step1 = SolutionStep(
                    title = "تحويل الجذر والتربيع إلى مطلقة",
                    explanation = "القاعدة الصحيحة لجميع الأعداد الحقيقية هي √(u²) = |u|.",
                    formula = "\\abs{x − 4}",
                ),
                step2 = SolutionStep(
                    title = "تحديد إشارة (x − 4) حسب الشرط",
                    explanation = "بما أن x < 4 فإن x − 4 سالب تماماً، فنضربه بـ (−1).",
                    formula = "−(x − 4)",
                ),
                finalAnswer = SolutionStep(
                    title = "الصيغة المبسّطة الصحيحة",
                    explanation = "جرّب x = 1 للتأكد: √(−3)² = 3، و 4 − 1 = 3.",
                    formula = "4 − x",
                ),
            ),
        ),
        commonMistake = CommonMistake(
            summary = "اختصار الجذر التربيعي مع التربيع مباشرة دون وضع رمز القيمة المطلقة.",
            wrongFormula = "\\sqrt{(−7)^{2}} = −7",
            rightFormula = "\\sqrt{(−7)^{2}} = \\abs{−7} = 7",
            advice = "تذكّر دائماً أن الجذر الحسابي يعطي قيمة غير سالبة فقط، فاستعمل |·| كخطوة وسيطة قبل إزالة التربيع.",
        ),
        quiz = QuickQuiz(
            question = "ما مجال قيم x التي تحقق المتراجحة التالية؟",
            formula = "\\abs{x − 3} < 5",
            options = listOf("]−2, 8[", "]−8, 2[", "]−∞, −2[", "[−2, 8]"),
            correctIndex = 0,
            correctExplanation = "ممتاز! نحولها إلى −5 < x − 3 < 5، وبإضافة 3 للأطراف نحصل على −2 < x < 8.",
            wrongExplanation = "فك القيمة المطلقة إلى −5 < x − 3 < 5 ثم أضف 3 لجميع الأطراف مع إبقاء الأقواس مفتوحة.",
        ),
        futureUse = "تعريف النهاية والاستمرار في التحليل الرياضي يعتمد كلياً على الجوار المفتوح |x − a| < ε و |f(x) − L| < ε.",
        searchKeywords = listOf("قيمة مطلقة", "جوار", "مسافة", "مثلثية", "متراجحة", "نصف قطر"),
    ),
)
