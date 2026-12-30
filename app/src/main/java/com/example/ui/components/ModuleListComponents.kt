package com.example.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.outlined.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.PlayCircle
import androidx.compose.material.icons.rounded.Rule
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.SubdirectoryArrowLeft
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.MathModule
import com.example.data.ModuleStatus
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.LocalSemanticColors

@Composable
fun ProgressSummaryCard(
    completedCount: Int,
    totalCount: Int,
    progressFraction: Float,
    recommendedModule: MathModule?,
    onOpenRecommended: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    val semantic = LocalSemanticColors.current
    val animatedProgress by animateFloatAsState(
        targetValue = progressFraction.coerceIn(0f, 1f),
        animationSpec = spring(dampingRatio = 0.85f, stiffness = 240f),
        label = "overall_progress",
    )
    val percent = (animatedProgress * 100).toInt()
    val cardShape = RoundedCornerShape(22.dp)

    Box(
        modifier = modifier
            .fillMaxWidth()
            .clip(cardShape)
            .background(
                brush = Brush.linearGradient(
                    colors = listOf(
                        MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.85f),
                        MaterialTheme.colorScheme.surface,
                    ),
                ),
            )
            .border(1.dp, MaterialTheme.colorScheme.primary.copy(alpha = 0.18f), cardShape)
            .padding(18.dp),
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = stringResource(R.string.progress_label),
                        style = MaterialTheme.typography.titleMedium,
                        color = MaterialTheme.colorScheme.onPrimaryContainer,
                    )
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        text = stringResource(R.string.progress_summary, completedCount, totalCount),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(12.dp))
                        .background(
                            if (completedCount == totalCount && totalCount > 0) {
                                semantic.completedContainer
                            } else {
                                MaterialTheme.colorScheme.surface
                            },
                        )
                        .border(
                            1.dp,
                            if (completedCount == totalCount && totalCount > 0) {
                                semantic.completed.copy(alpha = 0.35f)
                            } else {
                                MaterialTheme.colorScheme.primary.copy(alpha = 0.22f)
                            },
                            RoundedCornerShape(12.dp),
                        )
                        .padding(horizontal = 12.dp, vertical = 6.dp),
                ) {
                    Text(
                        text = "$percent%",
                        style = MaterialTheme.typography.titleSmall.copy(
                            fontFamily = JetBrainsMonoFamily,
                            fontWeight = FontWeight.Bold,
                        ),
                        color = if (completedCount == totalCount && totalCount > 0) {
                            semantic.onCompletedContainer
                        } else {
                            MaterialTheme.colorScheme.primary
                        },
                    )
                }
            }

            LinearProgressIndicator(
                progress = { animatedProgress },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(10.dp)
                    .clip(CircleShape)
                    .testTag("overall_progress_bar"),
                color = if (completedCount == totalCount && totalCount > 0) {
                    semantic.completed
                } else {
                    MaterialTheme.colorScheme.primary
                },
                trackColor = MaterialTheme.colorScheme.surface.copy(alpha = 0.9f),
                strokeCap = StrokeCap.Round,
            )

            if (recommendedModule != null) {
                Button(
                    onClick = { onOpenRecommended(recommendedModule.id) },
                    modifier = Modifier
                        .fillMaxWidth()
                        .testTag("recommended_module_button"),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = MaterialTheme.colorScheme.primary,
                        contentColor = MaterialTheme.colorScheme.onPrimary,
                    ),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.PlayCircle,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "ابدأ المقترح: مربع ${recommendedModule.displayNumber} — ${recommendedModule.title}",
                        style = MaterialTheme.typography.labelLarge,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        }
    }
}

@Composable
fun MathModuleCard(
    module: MathModule,
    status: ModuleStatus,
    isRecommended: Boolean,
    isSelected: Boolean,
    prerequisiteTitle: String?,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val semantic = LocalSemanticColors.current
    val isRulesHeavy = module.isRulesHeavy

    val containerColor = when {
        status == ModuleStatus.COMPLETED -> semantic.completedContainer.copy(alpha = 0.42f)
        isSelected -> MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f)
        isRulesHeavy -> semantic.advancedRulesContainer.copy(alpha = 0.42f)
        else -> MaterialTheme.colorScheme.surface
    }

    val borderColor = when {
        status == ModuleStatus.COMPLETED -> semantic.completed.copy(alpha = 0.50f)
        isSelected -> MaterialTheme.colorScheme.primary
        isRulesHeavy -> semantic.advancedRulesBorder
        isRecommended -> MaterialTheme.colorScheme.primary.copy(alpha = 0.42f)
        else -> semantic.cardBorder
    }

    val badgeBg = when (status) {
        ModuleStatus.COMPLETED -> semantic.completed
        ModuleStatus.IN_PROGRESS -> semantic.inProgress
        ModuleStatus.NOT_STARTED -> when {
            isRulesHeavy -> semantic.advancedRulesAccent
            isRecommended -> MaterialTheme.colorScheme.primary
            else -> MaterialTheme.colorScheme.surfaceVariant
        }
    }

    val badgeFg = when (status) {
        ModuleStatus.COMPLETED -> Color.White
        ModuleStatus.IN_PROGRESS -> Color.White
        ModuleStatus.NOT_STARTED -> if (isRecommended || isRulesHeavy) {
            MaterialTheme.colorScheme.onPrimary
        } else {
            MaterialTheme.colorScheme.onSurfaceVariant
        }
    }

    Card(
        onClick = onClick,
        modifier = modifier
            .fillMaxWidth()
            .testTag("module_card_${module.id}"),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = containerColor),
        border = BorderStroke(
            width = if (isSelected || status == ModuleStatus.COMPLETED || isRulesHeavy) 1.5.dp else 1.dp,
            color = borderColor,
        ),
        elevation = CardDefaults.cardElevation(defaultElevation = if (isSelected) 2.dp else 0.dp),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(IntrinsicSize.Min),
        ) {
            if (isRulesHeavy) {
                Box(
                    modifier = Modifier
                        .width(6.dp)
                        .fillMaxHeight()
                        .background(
                            if (status == ModuleStatus.COMPLETED) {
                                semantic.completed
                            } else {
                                semantic.advancedRulesAccent
                            },
                        ),
                )
            }

            Column(
                modifier = Modifier
                    .weight(1f)
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.Top,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    // Number tile
                    Box(
                        modifier = Modifier
                            .size(48.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(badgeBg),
                        contentAlignment = Alignment.Center,
                    ) {
                        Text(
                            text = module.displayNumber,
                            style = MaterialTheme.typography.titleMedium.copy(
                                fontFamily = JetBrainsMonoFamily,
                                fontWeight = FontWeight.Bold,
                            ),
                            color = badgeFg,
                        )
                    }

                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            StatusChip(status = status)
                            if (isRecommended && status != ModuleStatus.COMPLETED) {
                                RecommendedPill()
                            }
                        }

                        if (isRulesHeavy) {
                            AdvancedRulesBadge()
                        }

                        Text(
                            text = module.title,
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onSurface,
                        )

                        Text(
                            text = module.stage.fullTitle,
                            style = MaterialTheme.typography.bodySmall,
                            color = if (isRulesHeavy && status != ModuleStatus.COMPLETED) {
                                semantic.advancedRulesAccent
                            } else {
                                MaterialTheme.colorScheme.primary
                            },
                        )
                    }
                }

                Text(
                    text = module.coreIdea,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    if (prerequisiteTitle != null) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                            modifier = Modifier.weight(1f),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.SubdirectoryArrowLeft,
                                contentDescription = null,
                                modifier = Modifier.size(15.dp),
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            Text(
                                text = "المتطلب: $prerequisiteTitle",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    } else {
                        Text(
                            text = stringResource(R.string.no_prerequisite),
                            style = MaterialTheme.typography.bodySmall,
                            color = semantic.completed,
                            modifier = Modifier.weight(1f),
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }

                    Spacer(modifier = Modifier.width(8.dp))
                    Icon(
                        imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp),
                        tint = when {
                            status == ModuleStatus.COMPLETED -> semantic.completed
                            isRulesHeavy -> semantic.advancedRulesAccent
                            else -> MaterialTheme.colorScheme.primary
                        },
                    )
                }
            }
        }
    }
}

@Composable
fun StatusChip(
    status: ModuleStatus,
    modifier: Modifier = Modifier,
) {
    val semantic = LocalSemanticColors.current
    val (bg, fg, icon, labelRes) = when (status) {
        ModuleStatus.COMPLETED -> Quad(
            semantic.completedContainer,
            semantic.onCompletedContainer,
            Icons.Rounded.CheckCircle,
            R.string.status_completed,
        )

        ModuleStatus.IN_PROGRESS -> Quad(
            semantic.inProgressContainer,
            semantic.onInProgressContainer,
            Icons.Rounded.Schedule,
            R.string.status_in_progress,
        )

        ModuleStatus.NOT_STARTED -> Quad(
            MaterialTheme.colorScheme.surfaceVariant,
            MaterialTheme.colorScheme.onSurfaceVariant,
            Icons.Outlined.RadioButtonUnchecked,
            R.string.status_not_started,
        )
    }

    Surface(
        modifier = modifier,
        color = bg,
        shape = CircleShape,
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                modifier = Modifier.size(13.dp),
                tint = fg,
            )
            Text(
                text = stringResource(labelRes),
                style = MaterialTheme.typography.labelSmall,
                color = fg,
            )
        }
    }
}

@Composable
private fun RecommendedPill() {
    Surface(
        color = MaterialTheme.colorScheme.primaryContainer,
        shape = CircleShape,
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(3.dp),
        ) {
            Icon(
                imageVector = Icons.Rounded.AutoAwesome,
                contentDescription = null,
                modifier = Modifier.size(12.dp),
                tint = MaterialTheme.colorScheme.onPrimaryContainer,
            )
            Text(
                text = stringResource(R.string.recommended_badge),
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onPrimaryContainer,
            )
        }
    }
}

@Composable
fun AdvancedRulesBadge(
    modifier: Modifier = Modifier,
) {
    val semantic = LocalSemanticColors.current
    Surface(
        modifier = modifier.testTag("advanced_rules_badge"),
        color = semantic.advancedRulesContainer,
        border = BorderStroke(1.dp, semantic.advancedRulesBorder),
        shape = RoundedCornerShape(8.dp),
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            Icon(
                imageVector = Icons.Rounded.Rule,
                contentDescription = null,
                modifier = Modifier.size(13.dp),
                tint = semantic.advancedRulesAccent,
            )
            Text(
                text = stringResource(R.string.advanced_rules_badge),
                style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Bold),
                color = semantic.onAdvancedRulesContainer,
            )
        }
    }
}

private data class Quad<A, B, C, D>(val first: A, val second: B, val third: C, val fourth: D)
