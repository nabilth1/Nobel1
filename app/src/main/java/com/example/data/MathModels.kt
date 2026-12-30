package com.example.data

enum class MathStage(
    val shortTitle: String,
    val fullTitle: String,
) {
    ALL(
        shortTitle = "الكل",
        fullTitle = "كل مراحل المنهج",
    ),
    FOUNDATION(
        shortTitle = "التأسيس",
        fullTitle = "المرحلة 1: التأسيس",
    ),
    ALGEBRA(
        shortTitle = "الجبر والمعادلات",
        fullTitle = "المرحلة 2: الجبر والمعادلات",
    ),
    SEQUENCES(
        shortTitle = "المتتاليات",
        fullTitle = "المرحلة 3: المتتاليات",
    ),
    MATRICES(
        shortTitle = "المصفوفات والمحددات",
        fullTitle = "المرحلة 4: المصفوفات والمحددات",
    ),
    CALCULUS(
        shortTitle = "التحليل الرياضي",
        fullTitle = "المرحلة 5: التحليل الرياضي",
    ),
}

enum class ModuleStatus {
    NOT_STARTED,
    IN_PROGRESS,
    COMPLETED,
}

enum class ComplexityLevel(val key: String) {
    FOUNDATIONAL("foundational"),
    RULES_HEAVY("rules_heavy"),
}

enum class ComplexityFilter(val label: String) {
    ALL("الكل"),
    FOUNDATIONAL("تأسيس مباشر"),
    RULES_HEAVY("قواعد متقدمة"),
}

enum class DifficultyLevel(val label: String) {
    DIRECT("مباشر"),
    MEDIUM("متوسط"),
    TRAP_CONDITION("فخ / شرط تعريف"),
}

data class RulesMap(
    val domainCondition: String,
    val firstExtraction: String,
    val applicationOrder: List<String>,
    val usedRuleReminder: String,
)

data class MathRule(
    val label: String,
    val formula: String,
    val note: String? = null,
)

data class SolutionStep(
    val title: String,
    val explanation: String,
    val formula: String? = null,
)

/**
 * تمرين تدريبي بنمط "حل موجّه":
 * يعرض المعطيات والسؤال أولاً، ثم يكشف الطالب المراحل بالترتيب:
 * تلميح ← الخطوة 1 ← الخطوة 2 ← الناتج النهائي
 */
data class GuidedExercise(
    val title: String,
    val difficulty: DifficultyLevel,
    val prompt: String,
    val formula: String? = null,
    val hint: String,
    val step1: SolutionStep,
    val step2: SolutionStep,
    val finalAnswer: SolutionStep,
    val ruleReminder: String? = null,
)

data class CommonMistake(
    val summary: String,
    val wrongFormula: String,
    val rightFormula: String,
    val advice: String,
)

data class QuickQuiz(
    val question: String,
    val formula: String? = null,
    val options: List<String>,
    val correctIndex: Int,
    val correctExplanation: String,
    val wrongExplanation: String,
)

/**
 * بنية بيانات موحّدة لكل مربع تعليمي مستخلَص ومُعاد صياغته من مقرر الرياضيات (SVU).
 */
data class MathModule(
    val id: Int,
    val title: String,
    val stage: MathStage,
    val coreIdea: String,
    val analogy: String,
    val prerequisiteId: Int?,
    val rules: List<MathRule>,
    val bookCorrection: String? = null,
    val examplePrompt: String,
    val exampleFormula: String? = null,
    val exampleSteps: List<SolutionStep>,
    val guidedExercises: List<GuidedExercise> = emptyList(),
    val commonMistake: CommonMistake,
    val quiz: QuickQuiz,
    val futureUse: String,
    val searchKeywords: List<String> = emptyList(),
    val complexityLevel: ComplexityLevel = ComplexityLevel.FOUNDATIONAL,
    val rulesMap: RulesMap? = null,
) {
    val displayNumber: String
        get() = id.toString().padStart(2, '0')

    val isRulesHeavy: Boolean
        get() = complexityLevel == ComplexityLevel.RULES_HEAVY
}
