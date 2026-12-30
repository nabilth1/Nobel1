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
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Lightbulb
import androidx.compose.material.icons.rounded.AccountTree
import androidx.compose.material.icons.rounded.BookmarkAdded
import androidx.compose.material.icons.rounded.Cancel
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.FormatListNumbered
import androidx.compose.material.icons.rounded.MenuBook
import androidx.compose.material.icons.rounded.Quiz
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.CommonMistake
import com.example.data.QuickQuiz
import com.example.data.RulesMap
import com.example.data.SolutionStep
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.LocalSemanticColors

@Composable
fun SectionCard(
    title: String,
    icon: ImageVector,
    modifier: Modifier = Modifier,
    iconTint: Color = MaterialTheme.colorScheme.primary,
    containerColor: Color = MaterialTheme.colorScheme.surface,
    borderColor: Color = LocalSemanticColors.current.cardBorder,
    content: @Composable () -> Unit,
) {
    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = containerColor),
        border = BorderStroke(1.dp, borderColor),
        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(34.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(iconTint.copy(alpha = 0.14f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = iconTint,
                        modifier = Modifier.size(19.dp),
                    )
                }
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                )
            }
            content()
        }
    }
}

@Composable
fun BookCorrectionBanner(
    correctionText: String,
    modifier: Modifier = Modifier,
) {
    val semantic = LocalSemanticColors.current
    Card(
        modifier = modifier
            .fillMaxWidth()
            .testTag("book_correction_banner"),
        shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = semantic.correctionContainer),
        border = BorderStroke(1.5.dp, semantic.correctionBorder),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.Top,
        ) {
            Icon(
                imageVector = Icons.Rounded.WarningAmber,
                contentDescription = null,
                tint = semantic.correctionText,
                modifier = Modifier
                    .padding(top = 2.dp)
                    .size(22.dp),
            )
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(
                    text = stringResource(R.string.section_book_correction),
                    style = MaterialTheme.typography.titleSmall,
                    color = semantic.correctionText,
                )
                Text(
                    text = correctionText,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                )
            }
        }
    }
}

@Composable
fun RulesMapCard(
    rulesMap: RulesMap,
    modifier: Modifier = Modifier,
) {
    val semantic = LocalSemanticColors.current
    SectionCard(
        title = stringResource(R.string.section_rules_map),
        icon = Icons.Rounded.AccountTree,
        iconTint = semantic.advancedRulesAccent,
        containerColor = semantic.advancedRulesContainer,
        borderColor = semantic.advancedRulesBorder,
        modifier = modifier.testTag("rules_map_card"),
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            // 1. Domain condition
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(MaterialTheme.colorScheme.surface.copy(alpha = 0.85f))
                    .border(1.dp, semantic.advancedRulesBorder.copy(alpha = 0.7f), RoundedCornerShape(14.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Shield,
                        contentDescription = null,
                        tint = semantic.advancedRulesAccent,
                        modifier = Modifier.size(17.dp),
                    )
                    Text(
                        text = stringResource(R.string.rules_map_domain),
                        style = MaterialTheme.typography.titleSmall,
                        color = semantic.onAdvancedRulesContainer,
                    )
                }
                Text(
                    text = rulesMap.domainCondition,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                )
            }

            // 2. What to extract or transform first
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(MaterialTheme.colorScheme.surface.copy(alpha = 0.85f))
                    .border(1.dp, semantic.advancedRulesBorder.copy(alpha = 0.7f), RoundedCornerShape(14.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.BookmarkAdded,
                        contentDescription = null,
                        tint = semantic.advancedRulesAccent,
                        modifier = Modifier.size(17.dp),
                    )
                    Text(
                        text = stringResource(R.string.rules_map_extract),
                        style = MaterialTheme.typography.titleSmall,
                        color = semantic.onAdvancedRulesContainer,
                    )
                }
                Text(
                    text = rulesMap.firstExtraction,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                )
            }

            // 3. Order of application
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(MaterialTheme.colorScheme.surface.copy(alpha = 0.85f))
                    .border(1.dp, semantic.advancedRulesBorder.copy(alpha = 0.7f), RoundedCornerShape(14.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.FormatListNumbered,
                        contentDescription = null,
                        tint = semantic.advancedRulesAccent,
                        modifier = Modifier.size(17.dp),
                    )
                    Text(
                        text = stringResource(R.string.rules_map_order),
                        style = MaterialTheme.typography.titleSmall,
                        color = semantic.onAdvancedRulesContainer,
                    )
                }
                rulesMap.applicationOrder.forEachIndexed { idx, stepLine ->
                    Row(
                        verticalAlignment = Alignment.Top,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .padding(top = 2.dp)
                                .size(22.dp)
                                .clip(CircleShape)
                                .background(semantic.advancedRulesAccent),
                            contentAlignment = Alignment.Center,
                        ) {
                            Text(
                                text = "${idx + 1}",
                                style = MaterialTheme.typography.labelSmall.copy(
                                    fontFamily = JetBrainsMonoFamily,
                                    fontWeight = FontWeight.Bold,
                                ),
                                color = Color.White,
                            )
                        }
                        Text(
                            text = stepLine,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurface,
                            modifier = Modifier.weight(1f),
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun StepByStepExampleSection(
    prompt: String,
    formula: String?,
    steps: List<SolutionStep>,
    revealedCount: Int,
    onRevealNext: () -> Unit,
    onResetSteps: () -> Unit,
    modifier: Modifier = Modifier,
    usedRuleReminder: String? = null,
) {
    val semantic = LocalSemanticColors.current
    val allRevealed = revealedCount >= steps.size

    SectionCard(
        title = stringResource(R.string.section_example),
        icon = Icons.Rounded.MenuBook,
        modifier = modifier,
    ) {
        Text(
            text = prompt,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurface,
        )

        if (formula != null) {
            MathFormulaCard(
                formula = formula,
                fontSize = 18.sp,
            )
        }

        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            steps.forEachIndexed { index, step ->
                val isVisible = index < revealedCount
                AnimatedVisibility(
                    visible = isVisible,
                    enter = expandVertically() + fadeIn(),
                    exit = shrinkVertically() + fadeOut(),
                ) {
                    val stepShape = RoundedCornerShape(14.dp)
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(stepShape)
                            .background(semantic.subtleCardSurface.copy(alpha = 0.72f))
                            .border(1.dp, semantic.cardBorder, stepShape)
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
                                    .background(MaterialTheme.colorScheme.primary),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text(
                                    text = "${index + 1}",
                                    style = MaterialTheme.typography.labelMedium.copy(
                                        fontFamily = JetBrainsMonoFamily,
                                        fontWeight = FontWeight.Bold,
                                    ),
                                    color = MaterialTheme.colorScheme.onPrimary,
                                )
                            }
                            Text(
                                text = step.title,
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
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            if (!allRevealed) {
                Button(
                    onClick = onRevealNext,
                    modifier = Modifier
                        .weight(1f)
                        .testTag("reveal_next_step_button"),
                    shape = RoundedCornerShape(14.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Visibility,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = stringResource(
                            R.string.show_next_step,
                            revealedCount + 1,
                            steps.size,
                        ),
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
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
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
                            text = stringResource(R.string.all_steps_revealed),
                            style = MaterialTheme.typography.labelLarge,
                            color = semantic.onCompletedContainer,
                        )
                    }
                }
            }

            if (revealedCount > 0) {
                OutlinedButton(
                    onClick = onResetSteps,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.testTag("reset_steps_button"),
                ) {
                    Text(
                        text = stringResource(R.string.reset_steps),
                        style = MaterialTheme.typography.labelMedium,
                    )
                }
            }
        }

        if (usedRuleReminder != null) {
            AnimatedVisibility(
                visible = allRevealed,
                enter = expandVertically() + fadeIn(),
                exit = shrinkVertically() + fadeOut(),
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(semantic.advancedRulesContainer)
                        .border(1.dp, semantic.advancedRulesBorder, RoundedCornerShape(14.dp))
                        .padding(14.dp)
                        .testTag("exercise_rule_reminder"),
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
                        text = usedRuleReminder,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                }
            }
        }
    }
}

@Composable
fun CommonMistakeCard(
    mistake: CommonMistake,
    modifier: Modifier = Modifier,
) {
    val semantic = LocalSemanticColors.current

    SectionCard(
        title = stringResource(R.string.section_common_mistake),
        icon = Icons.Rounded.ErrorOutline,
        iconTint = semantic.mistakeText,
        containerColor = semantic.mistakeContainer,
        borderColor = semantic.mistakeBorder,
        modifier = modifier,
    ) {
        Text(
            text = mistake.summary,
            style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.SemiBold),
            color = MaterialTheme.colorScheme.onSurface,
        )

        // Stacked vertically — strictly no side-by-side comparison or tables
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Icon(
                    imageVector = Icons.Rounded.Cancel,
                    contentDescription = null,
                    tint = semantic.mistakeText,
                    modifier = Modifier.size(17.dp),
                )
                Text(
                    text = stringResource(R.string.mistake_wrong_label),
                    style = MaterialTheme.typography.labelLarge,
                    color = semantic.mistakeText,
                )
            }
            MathFormulaCard(
                formula = mistake.wrongFormula,
                fontSize = 15.sp,
                color = semantic.mistakeText,
                backgroundColor = MaterialTheme.colorScheme.surface,
                borderColor = semantic.mistakeBorder,
            )

            Spacer(modifier = Modifier.height(2.dp))

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Icon(
                    imageVector = Icons.Rounded.CheckCircle,
                    contentDescription = null,
                    tint = semantic.completed,
                    modifier = Modifier.size(17.dp),
                )
                Text(
                    text = stringResource(R.string.mistake_right_label),
                    style = MaterialTheme.typography.labelLarge,
                    color = semantic.completed,
                )
            }
            MathFormulaCard(
                formula = mistake.rightFormula,
                fontSize = 15.sp,
                color = semantic.onCompletedContainer,
                backgroundColor = semantic.completedContainer.copy(alpha = 0.65f),
                borderColor = semantic.completed.copy(alpha = 0.45f),
            )
        }

        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(12.dp))
                .background(MaterialTheme.colorScheme.surface.copy(alpha = 0.75f))
                .padding(12.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.Top,
        ) {
            Icon(
                imageVector = Icons.Outlined.Lightbulb,
                contentDescription = null,
                tint = semantic.mistakeText,
                modifier = Modifier
                    .padding(top = 2.dp)
                    .size(18.dp),
            )
            Text(
                text = mistake.advice,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurface,
            )
        }
    }
}

@Composable
fun InteractiveQuizCard(
    quiz: QuickQuiz,
    selectedOptionIndex: Int?,
    onSelectOption: (Int) -> Unit,
    onRetry: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val semantic = LocalSemanticColors.current
    val hasAnswered = selectedOptionIndex != null
    val isCorrect = selectedOptionIndex == quiz.correctIndex

    SectionCard(
        title = stringResource(R.string.section_quiz),
        icon = Icons.Rounded.Quiz,
        iconTint = MaterialTheme.colorScheme.primary,
        modifier = modifier,
    ) {
        Text(
            text = quiz.question,
            style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Medium),
            color = MaterialTheme.colorScheme.onSurface,
        )

        if (quiz.formula != null) {
            MathFormulaCard(
                formula = quiz.formula,
                fontSize = 18.sp,
            )
        }

        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            quiz.options.forEachIndexed { index, optionFormula ->
                val isSelected = selectedOptionIndex == index
                val isRightOption = index == quiz.correctIndex

                val bg = when {
                    !hasAnswered -> MaterialTheme.colorScheme.surface
                    isRightOption && isSelected -> semantic.completedContainer
                    !isRightOption && isSelected -> semantic.mistakeContainer
                    isRightOption && !isCorrect -> semantic.completedContainer.copy(alpha = 0.45f)
                    else -> MaterialTheme.colorScheme.surface
                }

                val border = when {
                    !hasAnswered -> semantic.cardBorder
                    isRightOption && (isSelected || !isCorrect) -> semantic.completed
                    !isRightOption && isSelected -> semantic.mistakeText
                    else -> semantic.cardBorder
                }

                val textColor = when {
                    !hasAnswered -> MaterialTheme.colorScheme.onSurface
                    isRightOption && isSelected -> semantic.onCompletedContainer
                    !isRightOption && isSelected -> semantic.mistakeText
                    else -> MaterialTheme.colorScheme.onSurface
                }

                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .clickable(enabled = !hasAnswered) { onSelectOption(index) }
                        .testTag("quiz_option_$index"),
                    color = bg,
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(if (isSelected) 1.8.dp else 1.dp, border),
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 14.dp, vertical = 12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(28.dp)
                                    .clip(CircleShape)
                                    .background(
                                        when {
                                            isSelected && isRightOption -> semantic.completed
                                            isSelected && !isRightOption -> semantic.mistakeText
                                            else -> MaterialTheme.colorScheme.surfaceVariant
                                        },
                                    ),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text(
                                    text = listOf("أ", "ب", "ج", "د").getOrElse(index) { "${index + 1}" },
                                    style = MaterialTheme.typography.labelMedium.copy(
                                        fontWeight = FontWeight.Bold,
                                    ),
                                    color = if (isSelected) Color.White else MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                            MathFormulaText(
                                formula = optionFormula,
                                fontSize = 16.sp,
                                color = textColor,
                            )
                        }

                        if (hasAnswered && isRightOption) {
                            Icon(
                                imageVector = Icons.Rounded.CheckCircle,
                                contentDescription = null,
                                tint = semantic.completed,
                                modifier = Modifier.size(20.dp),
                            )
                        } else if (hasAnswered && isSelected && !isRightOption) {
                            Icon(
                                imageVector = Icons.Rounded.Cancel,
                                contentDescription = null,
                                tint = semantic.mistakeText,
                                modifier = Modifier.size(20.dp),
                            )
                        }
                    }
                }
            }
        }

        AnimatedVisibility(
            visible = hasAnswered,
            enter = expandVertically() + fadeIn(),
            exit = shrinkVertically() + fadeOut(),
        ) {
            val feedbackBg = if (isCorrect) semantic.completedContainer else semantic.mistakeContainer
            val feedbackFg = if (isCorrect) semantic.onCompletedContainer else semantic.mistakeText
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(feedbackBg)
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text(
                    text = stringResource(
                        if (isCorrect) R.string.quiz_correct_title else R.string.quiz_wrong_title,
                    ),
                    style = MaterialTheme.typography.titleSmall,
                    color = feedbackFg,
                )
                Text(
                    text = if (isCorrect) quiz.correctExplanation else quiz.wrongExplanation,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                )
                if (!isCorrect) {
                    TextButton(
                        onClick = onRetry,
                        modifier = Modifier
                            .align(Alignment.End)
                            .testTag("quiz_retry_button"),
                        colors = ButtonDefaults.textButtonColors(contentColor = feedbackFg),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Refresh,
                            contentDescription = null,
                            modifier = Modifier.size(16.dp),
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(text = stringResource(R.string.quiz_retry))
                    }
                }
            }
        }
    }
}
