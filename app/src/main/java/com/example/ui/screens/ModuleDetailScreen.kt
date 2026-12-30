package com.example.ui.screens

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.outlined.Lightbulb
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.Functions
import androidx.compose.material.icons.rounded.Link
import androidx.compose.material.icons.rounded.RocketLaunch
import androidx.compose.material.icons.rounded.TaskAlt
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.MathModule
import com.example.data.ModuleStatus
import com.example.ui.components.AdvancedRulesBadge
import com.example.ui.components.BookCorrectionBanner
import com.example.ui.components.CommonMistakeCard
import com.example.ui.components.GuidedPracticeSection
import com.example.ui.components.InteractiveQuizCard
import com.example.ui.components.MathFormulaCard
import com.example.ui.components.RulesMapCard
import com.example.ui.components.SectionCard
import com.example.ui.components.StatusChip
import com.example.ui.components.StepByStepExampleSection
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.LocalSemanticColors

@Composable
fun ModuleDetailPane(
    module: MathModule,
    status: ModuleStatus,
    prerequisiteModule: MathModule?,
    nextModule: MathModule?,
    isDarkTheme: Boolean,
    showBackButton: Boolean,
    onBack: () -> Unit,
    onOpenModule: (Int) -> Unit,
    onToggleCompleted: (Int) -> Unit,
    onToggleTheme: () -> Unit,
    onAskAi: () -> Unit = {},
    modifier: Modifier = Modifier,
) {
    if (showBackButton) {
        BackHandler(onBack = onBack)
    }

    val semantic = LocalSemanticColors.current
    val scrollState = rememberScrollState()
    var revealedStepsCount by remember(module.id) { mutableIntStateOf(0) }
    var selectedQuizOption by remember(module.id) { mutableStateOf<Int?>(null) }

    LaunchedEffect(module.id) {
        scrollState.scrollTo(0)
    }

    val isCompleted = status == ModuleStatus.COMPLETED

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
    ) {
        // Detail Top Bar
        Surface(
            color = MaterialTheme.colorScheme.surface,
            tonalElevation = 1.dp,
            border = BorderStroke(0.dp, Color.Transparent),
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 8.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                    modifier = Modifier.weight(1f),
                ) {
                    if (showBackButton) {
                        IconButton(
                            onClick = onBack,
                            modifier = Modifier.testTag("back_to_list_button"),
                        ) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                                contentDescription = stringResource(R.string.back_to_list),
                                tint = MaterialTheme.colorScheme.onSurface,
                            )
                        }
                    } else {
                        Spacer(modifier = Modifier.width(12.dp))
                    }
                    Text(
                        text = stringResource(R.string.module_number_prefix, module.displayNumber),
                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                        color = MaterialTheme.colorScheme.primary,
                    )
                    Text(
                        text = "·",
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Text(
                        text = module.stage.shortTitle,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(
                        onClick = onAskAi,
                        modifier = Modifier.testTag("detail_ask_ai_icon_button"),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.AutoAwesome,
                            contentDescription = stringResource(R.string.ask_ai_about_module),
                            tint = MaterialTheme.colorScheme.primary,
                        )
                    }

                    IconButton(
                        onClick = onToggleTheme,
                        modifier = Modifier.testTag("detail_theme_toggle_button"),
                    ) {
                        Icon(
                            imageVector = if (isDarkTheme) {
                                Icons.Outlined.LightMode
                            } else {
                                Icons.Rounded.DarkMode
                            },
                            contentDescription = stringResource(
                                if (isDarkTheme) {
                                    R.string.toggle_theme_light
                                } else {
                                    R.string.toggle_theme_dark
                                },
                            ),
                            tint = MaterialTheme.colorScheme.onSurface,
                        )
                    }
                }
            }
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(scrollState)
                .padding(horizontal = 16.dp, vertical = 18.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 760.dp),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                // 1. عنوان المربع + المرحلة
                    val isRulesHeavy = module.isRulesHeavy
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(22.dp))
                            .background(
                                when {
                                    isCompleted -> semantic.completedContainer.copy(alpha = 0.55f)
                                    isRulesHeavy -> semantic.advancedRulesContainer.copy(alpha = 0.72f)
                                    else -> MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.55f)
                                },
                            )
                            .border(
                                1.5.dp,
                                when {
                                    isCompleted -> semantic.completed.copy(alpha = 0.45f)
                                    isRulesHeavy -> semantic.advancedRulesBorder
                                    else -> MaterialTheme.colorScheme.primary.copy(alpha = 0.22f)
                                },
                                RoundedCornerShape(22.dp),
                            )
                            .padding(20.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Box(
                                    modifier = Modifier
                                        .size(38.dp)
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(
                                            when {
                                                isCompleted -> semantic.completed
                                                isRulesHeavy -> semantic.advancedRulesAccent
                                                else -> MaterialTheme.colorScheme.primary
                                            },
                                        ),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    Text(
                                        text = module.displayNumber,
                                        style = MaterialTheme.typography.titleSmall.copy(
                                            fontFamily = JetBrainsMonoFamily,
                                            fontWeight = FontWeight.Bold,
                                        ),
                                        color = Color.White,
                                    )
                                }
                                Text(
                                    text = module.stage.fullTitle,
                                    style = MaterialTheme.typography.labelLarge,
                                    color = when {
                                        isCompleted -> semantic.onCompletedContainer
                                        isRulesHeavy -> semantic.onAdvancedRulesContainer
                                        else -> MaterialTheme.colorScheme.onPrimaryContainer
                                    },
                                )
                            }
                            StatusChip(status = status)
                        }

                        if (isRulesHeavy) {
                            AdvancedRulesBadge()
                        }

                        Text(
                            text = module.title,
                            style = MaterialTheme.typography.headlineSmall,
                            color = MaterialTheme.colorScheme.onSurface,
                        )
                    }

                // 2. الفكرة بجملة واحدة + تشبيه بسيط من الحياة اليومية
                SectionCard(
                    title = stringResource(R.string.section_core_idea),
                    icon = Icons.Outlined.Lightbulb,
                ) {
                    Text(
                        text = module.coreIdea,
                        style = MaterialTheme.typography.bodyLarge,
                        color = MaterialTheme.colorScheme.onSurface,
                    )

                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(MaterialTheme.colorScheme.secondaryContainer.copy(alpha = 0.55f))
                            .border(
                                1.dp,
                                MaterialTheme.colorScheme.secondary.copy(alpha = 0.25f),
                                RoundedCornerShape(14.dp),
                            )
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.AutoAwesome,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp),
                                tint = MaterialTheme.colorScheme.secondary,
                            )
                            Text(
                                text = stringResource(R.string.section_analogy),
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.onSecondaryContainer,
                            )
                        }
                        Surface(
                            color = MaterialTheme.colorScheme.surface.copy(alpha = 0.85f),
                            shape = RoundedCornerShape(8.dp),
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.secondary.copy(alpha = 0.25f)),
                            modifier = Modifier.testTag("analogy_disclaimer_badge"),
                        ) {
                            Text(
                                text = stringResource(R.string.analogy_disclaimer),
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSecondaryContainer,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
                            )
                        }
                        Text(
                            text = module.analogy,
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurface,
                        )
                    }
                }

                // 3. المتطلب السابق
                SectionCard(
                    title = stringResource(R.string.section_prerequisite),
                    icon = Icons.Rounded.Link,
                ) {
                    if (prerequisiteModule != null) {
                        OutlinedButton(
                            onClick = { onOpenModule(prerequisiteModule.id) },
                            modifier = Modifier
                                .fillMaxWidth()
                                .testTag("prerequisite_button"),
                            shape = RoundedCornerShape(14.dp),
                            border = BorderStroke(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.45f)),
                        ) {
                            Text(
                                text = stringResource(
                                    R.string.go_to_prerequisite,
                                    "مربع ${prerequisiteModule.displayNumber} — ${prerequisiteModule.title}",
                                ),
                                style = MaterialTheme.typography.labelLarge,
                                modifier = Modifier.weight(1f),
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Icon(
                                imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
                                contentDescription = null,
                                modifier = Modifier.size(18.dp),
                            )
                        }
                    } else {
                        Surface(
                            color = semantic.completedContainer.copy(alpha = 0.65f),
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 14.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.CheckCircle,
                                    contentDescription = null,
                                    tint = semantic.completed,
                                    modifier = Modifier.size(18.dp),
                                )
                                Text(
                                    text = stringResource(R.string.no_prerequisite),
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = semantic.onCompletedContainer,
                                )
                            }
                        }
                    }
                }

                // خريطة القواعد والشروط الخاصة بمربعات القواعد المتقدمة (rules_heavy)
                if (module.rulesMap != null) {
                    RulesMapCard(rulesMap = module.rulesMap)
                }

                // 4. القانون أو القاعدة الأساسية
                SectionCard(
                    title = stringResource(R.string.section_rule),
                    icon = Icons.Rounded.Functions,
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        module.rules.forEach { rule ->
                            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                Text(
                                    text = rule.label,
                                    style = MaterialTheme.typography.titleSmall,
                                    color = MaterialTheme.colorScheme.primary,
                                )
                                MathFormulaCard(
                                    formula = rule.formula,
                                    fontSize = 17.sp,
                                )
                                if (rule.note != null) {
                                    Text(
                                        text = rule.note,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }
                            }
                        }
                    }
                }

                // 5. تنبيه تصحيح أخطاء الكتاب (إن وجد)
                if (module.bookCorrection != null) {
                    BookCorrectionBanner(correctionText = module.bookCorrection)
                }

                // 6. مثال محلول خطوة بخطوة
                StepByStepExampleSection(
                    prompt = module.examplePrompt,
                    formula = module.exampleFormula,
                    steps = module.exampleSteps,
                    revealedCount = revealedStepsCount,
                    onRevealNext = {
                        if (revealedStepsCount < module.exampleSteps.size) {
                            revealedStepsCount++
                        }
                    },
                    onResetSteps = { revealedStepsCount = 0 },
                    usedRuleReminder = module.rulesMap?.usedRuleReminder,
                )

                // 6ب. تمارين تدريبية بحل موجّه (تلميح ← خطوة 1 ← خطوة 2 ← الناتج)
                GuidedPracticeSection(
                    moduleId = module.id,
                    exercises = module.guidedExercises,
                    isRulesHeavy = module.isRulesHeavy,
                )

                // 7. خطأ شائع يجب تجنبه
                CommonMistakeCard(mistake = module.commonMistake)

                // 8. اختبار سريع تفاعلي
                InteractiveQuizCard(
                    quiz = module.quiz,
                    selectedOptionIndex = selectedQuizOption,
                    onSelectOption = { selectedQuizOption = it },
                    onRetry = { selectedQuizOption = null },
                )

                // 8ب. اسأل المساعد الذكي عن هذا المربع
                OutlinedButton(
                    onClick = onAskAi,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(52.dp)
                        .testTag("detail_ask_ai_button"),
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(
                        1.dp,
                        if (module.isRulesHeavy) {
                            semantic.advancedRulesBorder
                        } else {
                            MaterialTheme.colorScheme.primary.copy(alpha = 0.45f)
                        },
                    ),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.AutoAwesome,
                        contentDescription = null,
                        tint = if (module.isRulesHeavy) {
                            semantic.advancedRulesAccent
                        } else {
                            MaterialTheme.colorScheme.primary
                        },
                        modifier = Modifier.size(18.dp),
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = stringResource(R.string.ask_ai_about_module),
                        style = MaterialTheme.typography.labelLarge,
                        color = if (module.isRulesHeavy) {
                            semantic.advancedRulesAccent
                        } else {
                            MaterialTheme.colorScheme.primary
                        },
                    )
                }

                // 9. كيف تفيدك هذه الفكرة لاحقاً؟
                SectionCard(
                    title = stringResource(R.string.section_future_use),
                    icon = Icons.Rounded.RocketLaunch,
                    containerColor = MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.35f),
                    borderColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.22f),
                ) {
                    Text(
                        text = module.futureUse,
                        style = MaterialTheme.typography.bodyLarge,
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                }

                // زر "أتممت فهم هذا المربع"
                Button(
                    onClick = { onToggleCompleted(module.id) },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(54.dp)
                        .testTag("complete_module_button"),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (isCompleted) {
                            semantic.completed
                        } else {
                            MaterialTheme.colorScheme.primary
                        },
                        contentColor = Color.White,
                    ),
                ) {
                    Icon(
                        imageVector = if (isCompleted) {
                            Icons.Rounded.CheckCircle
                        } else {
                            Icons.Rounded.TaskAlt
                        },
                        contentDescription = null,
                        modifier = Modifier.size(20.dp),
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = stringResource(
                            if (isCompleted) {
                                R.string.completed_toggle_off
                            } else {
                                R.string.mark_completed
                            },
                        ),
                        style = MaterialTheme.typography.labelLarge,
                    )
                }

                if (nextModule != null) {
                    OutlinedButton(
                        onClick = { onOpenModule(nextModule.id) },
                        modifier = Modifier
                            .fillMaxWidth()
                            .testTag("next_module_button"),
                        shape = RoundedCornerShape(16.dp),
                    ) {
                        Text(
                            text = stringResource(
                                R.string.next_module_action,
                                "مربع ${nextModule.displayNumber} — ${nextModule.title}",
                            ),
                            style = MaterialTheme.typography.labelLarge,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier.weight(1f),
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
                            contentDescription = null,
                            modifier = Modifier.size(18.dp),
                        )
                    }
                }

                Spacer(modifier = Modifier.height(24.dp))
            }
        }
    }
}
