package com.example.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Lightbulb
import androidx.compose.material.icons.rounded.BookmarkAdded
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.EditNote
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.DifficultyLevel
import com.example.data.GuidedExercise
import com.example.data.SolutionStep
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.LocalSemanticColors

@Composable
fun GuidedPracticeSection(
    moduleId: Int,
    exercises: List<GuidedExercise>,
    isRulesHeavy: Boolean,
    modifier: Modifier = Modifier,
) {
    if (exercises.isEmpty()) return

    val semantic = LocalSemanticColors.current
    var activeIndex by remember(moduleId) { mutableIntStateOf(0) }
    val revealStages = remember(moduleId) { mutableStateMapOf<Int, Int>() }

    val safeIndex = activeIndex.coerceIn(0, exercises.lastIndex)
    val activeExercise = exercises[safeIndex]
    val stage = revealStages[safeIndex] ?: 0
    val accentColor = if (isRulesHeavy) semantic.advancedRulesAccent else MaterialTheme.colorScheme.primary

    SectionCard(
        title = stringResource(R.string.section_guided_practice),
        icon = Icons.Rounded.EditNote,
        iconTint = accentColor,
        borderColor = if (isRulesHeavy) semantic.advancedRulesBorder else semantic.cardBorder,
        modifier = modifier.testTag("guided_practice_section"),
    ) {
        Text(
            text = stringResource(R.string.guided_practice_subtitle),
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )

        // أزرار التنقّل بين مستويات التمارين (مباشر / متوسط / فخ)
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            exercises.forEachIndexed { idx, exercise ->
                val isSelected = idx == safeIndex
                val isDone = (revealStages[idx] ?: 0) >= 4
                val tabColor = when (exercise.difficulty) {
                    DifficultyLevel.DIRECT -> MaterialTheme.colorScheme.primary
                    DifficultyLevel.MEDIUM -> semantic.advancedRulesAccent
                    DifficultyLevel.TRAP_CONDITION -> semantic.correctionText
                }
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = if (isSelected) tabColor else MaterialTheme.colorScheme.surface,
                    border = BorderStroke(
                        width = if (isSelected) 0.dp else 1.dp,
                        color = if (isDone) semantic.completed.copy(alpha = 0.6f) else semantic.cardBorder,
                    ),
                    modifier = Modifier
                        .heightIn(min = 48.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .clickable { activeIndex = idx }
                        .testTag("guided_exercise_tab_$idx"),
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        if (isDone) {
                            Icon(
                                imageVector = Icons.Rounded.CheckCircle,
                                contentDescription = null,
                                tint = if (isSelected) Color.White else semantic.completed,
                                modifier = Modifier.size(16.dp),
                            )
                        } else {
                            Text(
                                text = "${idx + 1}",
                                style = MaterialTheme.typography.labelMedium.copy(
                                    fontFamily = JetBrainsMonoFamily,
                                    fontWeight = FontWeight.Bold,
                                ),
                                color = if (isSelected) Color.White else tabColor,
                            )
                        }
                        Text(
                            text = exercise.difficulty.label,
                            style = MaterialTheme.typography.labelLarge,
                            color = if (isSelected) Color.White else MaterialTheme.colorScheme.onSurface,
                        )
                    }
                }
            }
        }

        // بطاقة التمرين النشط
        val difficultyContainer = when (activeExercise.difficulty) {
            DifficultyLevel.DIRECT -> MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.55f)
            DifficultyLevel.MEDIUM -> semantic.advancedRulesContainer.copy(alpha = 0.72f)
            DifficultyLevel.TRAP_CONDITION -> semantic.correctionContainer
        }
        val difficultyContent = when (activeExercise.difficulty) {
            DifficultyLevel.DIRECT -> MaterialTheme.colorScheme.onPrimaryContainer
            DifficultyLevel.MEDIUM -> semantic.onAdvancedRulesContainer
            DifficultyLevel.TRAP_CONDITION -> semantic.correctionText
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(16.dp))
                .background(semantic.subtleCardSurface.copy(alpha = 0.55f))
                .border(1.dp, semantic.cardBorder, RoundedCornerShape(16.dp))
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Surface(
                    shape = RoundedCornerShape(8.dp),
                    color = difficultyContainer,
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        if (activeExercise.difficulty == DifficultyLevel.TRAP_CONDITION) {
                            Icon(
                                imageVector = Icons.Rounded.WarningAmber,
                                contentDescription = null,
                                tint = difficultyContent,
                                modifier = Modifier.size(14.dp),
                            )
                        }
                        Text(
                            text = activeExercise.difficulty.label,
                            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                            color = difficultyContent,
                        )
                    }
                }
                Text(
                    text = activeExercise.title,
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.onSurface,
                    modifier = Modifier.weight(1f),
                )
            }

            Text(
                text = activeExercise.prompt,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface,
            )

            if (activeExercise.formula != null) {
                MathFormulaCard(
                    formula = activeExercise.formula,
                    fontSize = 18.sp,
                )
            }
        }

        // مؤشر بصري للمراحل الأربع: تلميح ← خطوة 1 ← خطوة 2 ← الناتج
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            repeat(4) { stepIdx ->
                val filled = stage > stepIdx
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(4.dp))
                        .background(
                            if (filled) {
                                if (stepIdx == 3) semantic.completed else accentColor
                            } else {
                                MaterialTheme.colorScheme.surfaceVariant
                            },
                        )
                        .padding(vertical = 3.dp),
                )
            }
        }

        // 1. التلميح
        AnimatedVisibility(
            visible = stage >= 1,
            enter = expandVertically() + fadeIn(),
            exit = shrinkVertically() + fadeOut(),
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(semantic.correctionContainer.copy(alpha = 0.72f))
                    .border(1.dp, semantic.correctionBorder, RoundedCornerShape(14.dp))
                    .padding(14.dp)
                    .testTag("guided_hint_card"),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.Top,
            ) {
                Icon(
                    imageVector = Icons.Outlined.Lightbulb,
                    contentDescription = null,
                    tint = semantic.correctionText,
                    modifier = Modifier
                        .padding(top = 2.dp)
                        .size(20.dp),
                )
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        text = stringResource(R.string.guided_label_hint),
                        style = MaterialTheme.typography.titleSmall,
                        color = semantic.correctionText,
                    )
                    Text(
                        text = activeExercise.hint,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                }
            }
        }

        // 2. الخطوة 1
        AnimatedVisibility(
            visible = stage >= 2,
            enter = expandVertically() + fadeIn(),
            exit = shrinkVertically() + fadeOut(),
        ) {
            GuidedStepBox(
                badge = "1",
                stageLabel = stringResource(R.string.guided_label_step1),
                step = activeExercise.step1,
                accentColor = accentColor,
                modifier = Modifier.testTag("guided_step1_card"),
            )
        }

        // 3. الخطوة 2
        AnimatedVisibility(
            visible = stage >= 3,
            enter = expandVertically() + fadeIn(),
            exit = shrinkVertically() + fadeOut(),
        ) {
            GuidedStepBox(
                badge = "2",
                stageLabel = stringResource(R.string.guided_label_step2),
                step = activeExercise.step2,
                accentColor = accentColor,
                modifier = Modifier.testTag("guided_step2_card"),
            )
        }

        // 4. الناتج النهائي + تذكير القاعدة
        AnimatedVisibility(
            visible = stage >= 4,
            enter = expandVertically() + fadeIn(),
            exit = shrinkVertically() + fadeOut(),
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(semantic.completedContainer.copy(alpha = 0.72f))
                        .border(1.5.dp, semantic.completed.copy(alpha = 0.55f), RoundedCornerShape(14.dp))
                        .padding(14.dp)
                        .testTag("guided_answer_card"),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.CheckCircle,
                            contentDescription = null,
                            tint = semantic.completed,
                            modifier = Modifier.size(20.dp),
                        )
                        Text(
                            text = "${stringResource(R.string.guided_label_answer)} — ${activeExercise.finalAnswer.title}",
                            style = MaterialTheme.typography.titleSmall,
                            color = semantic.onCompletedContainer,
                        )
                    }
                    Text(
                        text = activeExercise.finalAnswer.explanation,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                    if (activeExercise.finalAnswer.formula != null) {
                        MathFormulaCard(
                            formula = activeExercise.finalAnswer.formula,
                            fontSize = 17.sp,
                            color = semantic.onCompletedContainer,
                            backgroundColor = MaterialTheme.colorScheme.surface,
                            borderColor = semantic.completed.copy(alpha = 0.5f),
                        )
                    }
                }

                if (activeExercise.ruleReminder != null) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(semantic.advancedRulesContainer)
                            .border(1.dp, semantic.advancedRulesBorder, RoundedCornerShape(14.dp))
                            .padding(12.dp)
                            .testTag("guided_rule_reminder"),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.BookmarkAdded,
                                contentDescription = null,
                                tint = semantic.advancedRulesAccent,
                                modifier = Modifier.size(16.dp),
                            )
                            Text(
                                text = stringResource(R.string.exercise_rule_reminder),
                                style = MaterialTheme.typography.titleSmall,
                                color = semantic.onAdvancedRulesContainer,
                            )
                        }
                        Text(
                            text = activeExercise.ruleReminder,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurface,
                        )
                    }
                }
            }
        }

        // أزرار الكشف المتدرج وإعادة المحاولة
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (stage < 4) {
                val nextButtonTextRes = when (stage) {
                    0 -> R.string.guided_btn_hint
                    1 -> R.string.guided_btn_step1
                    2 -> R.string.guided_btn_step2
                    else -> R.string.guided_btn_answer
                }
                Button(
                    onClick = { revealStages[safeIndex] = stage + 1 },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (stage == 3) semantic.completed else accentColor,
                        contentColor = Color.White,
                    ),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .weight(1f)
                        .heightIn(min = 48.dp)
                        .testTag("guided_reveal_button"),
                ) {
                    Icon(
                        imageVector = if (stage == 0) Icons.Outlined.Lightbulb else Icons.Rounded.Visibility,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = stringResource(nextButtonTextRes),
                        style = MaterialTheme.typography.labelLarge,
                    )
                }
            } else {
                Surface(
                    color = semantic.completedContainer,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.weight(1f),
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center,
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.CheckCircle,
                            contentDescription = null,
                            tint = semantic.completed,
                            modifier = Modifier.size(18.dp),
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = stringResource(R.string.guided_done),
                            style = MaterialTheme.typography.labelMedium,
                            color = semantic.onCompletedContainer,
                        )
                    }
                }
            }

            if (stage > 0) {
                OutlinedButton(
                    onClick = { revealStages[safeIndex] = 0 },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .heightIn(min = 48.dp)
                        .testTag("guided_reset_button"),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Refresh,
                        contentDescription = null,
                        modifier = Modifier.size(16.dp),
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = stringResource(R.string.guided_reset),
                        style = MaterialTheme.typography.labelMedium,
                    )
                }
            }
        }
    }
}

@Composable
private fun GuidedStepBox(
    badge: String,
    stageLabel: String,
    step: SolutionStep,
    accentColor: Color,
    modifier: Modifier = Modifier,
) {
    val semantic = LocalSemanticColors.current
    Column(
        modifier = modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(semantic.subtleCardSurface.copy(alpha = 0.72f))
            .border(1.dp, semantic.cardBorder, RoundedCornerShape(14.dp))
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Box(
                modifier = Modifier
                    .size(26.dp)
                    .clip(CircleShape)
                    .background(accentColor),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = badge,
                    style = MaterialTheme.typography.labelMedium.copy(
                        fontFamily = JetBrainsMonoFamily,
                        fontWeight = FontWeight.Bold,
                    ),
                    color = Color.White,
                )
            }
            Text(
                text = "$stageLabel — ${step.title}",
                style = MaterialTheme.typography.titleSmall,
                color = MaterialTheme.colorScheme.onSurface,
            )
        }
        Text(
            text = step.explanation,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        if (step.formula != null) {
            MathFormulaCard(
                formula = step.formula,
                fontSize = 16.sp,
                backgroundColor = MaterialTheme.colorScheme.surface,
                borderColor = semantic.formulaBorder,
            )
        }
    }
}
