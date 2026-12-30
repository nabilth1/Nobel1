package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.LightMode
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.AutoStories
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.FilterListOff
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.Language
import androidx.compose.material.icons.rounded.Rule
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.data.ComplexityFilter
import com.example.data.MathStage
import com.example.ui.StudyUiState
import com.example.ui.components.MathModuleCard
import com.example.ui.components.ProgressSummaryCard
import com.example.ui.theme.LocalSemanticColors

@Composable
fun HomeListPane(
    state: StudyUiState,
    onSearchChange: (String) -> Unit,
    onStageSelected: (MathStage) -> Unit,
    onComplexitySelected: (ComplexityFilter) -> Unit,
    onModuleClick: (Int) -> Unit,
    onResetFilters: () -> Unit,
    onToggleTheme: () -> Unit,
    onOpenWebDemo: () -> Unit = {},
    onOpenAiTutor: () -> Unit = {},
    modifier: Modifier = Modifier,
) {
    val semantic = LocalSemanticColors.current
    val recommendedModule = state.moduleById(state.recommendedModuleId)

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background),
    ) {
        // Calm App Header
        Surface(
            color = MaterialTheme.colorScheme.background,
            tonalElevation = 0.dp,
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .widthIn(max = 840.dp)
                    .align(Alignment.CenterHorizontally)
                    .padding(start = 18.dp, end = 10.dp, top = 12.dp, bottom = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.weight(1f),
                ) {
                    Box(
                        modifier = Modifier
                            .size(42.dp)
                            .background(
                                MaterialTheme.colorScheme.primaryContainer,
                                RoundedCornerShape(12.dp),
                            ),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.AutoStories,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(22.dp),
                        )
                    }
                    Column {
                        Text(
                            text = stringResource(R.string.app_name),
                            style = MaterialTheme.typography.headlineSmall,
                            color = MaterialTheme.colorScheme.onBackground,
                        )
                        Text(
                            text = stringResource(R.string.app_subtitle),
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(
                        onClick = onOpenAiTutor,
                        modifier = Modifier.testTag("open_ai_tutor_button"),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.AutoAwesome,
                            contentDescription = stringResource(R.string.open_ai_tutor),
                            tint = MaterialTheme.colorScheme.primary,
                        )
                    }

                    IconButton(
                        onClick = onOpenWebDemo,
                        modifier = Modifier.testTag("open_web_demo_button"),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Language,
                            contentDescription = stringResource(R.string.open_web_demo),
                            tint = MaterialTheme.colorScheme.primary,
                        )
                    }

                    IconButton(
                        onClick = onToggleTheme,
                        modifier = Modifier.testTag("theme_toggle_button"),
                    ) {
                        Icon(
                            imageVector = if (state.isDarkTheme) {
                                Icons.Outlined.LightMode
                            } else {
                                Icons.Rounded.DarkMode
                            },
                            contentDescription = stringResource(
                                if (state.isDarkTheme) {
                                    R.string.toggle_theme_light
                                } else {
                                    R.string.toggle_theme_dark
                                },
                            ),
                            tint = MaterialTheme.colorScheme.onBackground,
                        )
                    }
                }
            }
        }

        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .testTag("modules_list"),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 6.dp, bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            item(key = "progress_summary") {
                ProgressSummaryCard(
                    completedCount = state.completedCount,
                    totalCount = state.totalCount,
                    progressFraction = state.progressFraction,
                    recommendedModule = recommendedModule,
                    onOpenRecommended = onModuleClick,
                    modifier = Modifier.widthIn(max = 800.dp),
                )
            }

            item(key = "search_bar") {
                OutlinedTextField(
                    value = state.searchQuery,
                    onValueChange = onSearchChange,
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 800.dp)
                        .testTag("search_input"),
                    placeholder = {
                        Text(
                            text = stringResource(R.string.search_placeholder),
                            style = MaterialTheme.typography.bodyMedium,
                        )
                    },
                    leadingIcon = {
                        Icon(
                            imageVector = Icons.Rounded.Search,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    },
                    trailingIcon = {
                        if (state.searchQuery.isNotEmpty()) {
                            IconButton(
                                onClick = { onSearchChange("") },
                                modifier = Modifier.testTag("clear_search_button"),
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Close,
                                    contentDescription = stringResource(R.string.clear_search),
                                )
                            }
                        }
                    },
                    singleLine = true,
                    shape = RoundedCornerShape(16.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedContainerColor = MaterialTheme.colorScheme.surface,
                        unfocusedContainerColor = MaterialTheme.colorScheme.surface,
                        focusedBorderColor = MaterialTheme.colorScheme.primary,
                        unfocusedBorderColor = semantic.cardBorder,
                    ),
                )
            }

            item(key = "complexity_filters") {
                LazyRow(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 800.dp)
                        .testTag("complexity_filter_row"),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    items(ComplexityFilter.entries, key = { it.name }) { filter ->
                        val selected = filter == state.selectedComplexity
                        val count = state.countForComplexity(filter)
                        val isAdvancedFilter = filter == ComplexityFilter.RULES_HEAVY
                        val labelText = when (filter) {
                            ComplexityFilter.ALL -> "${stringResource(R.string.complexity_all)} ($count)"
                            ComplexityFilter.FOUNDATIONAL -> "${stringResource(R.string.complexity_foundational)} ($count)"
                            ComplexityFilter.RULES_HEAVY -> "${stringResource(R.string.complexity_rules_heavy)} ($count)"
                        }
                        FilterChip(
                            selected = selected,
                            onClick = { onComplexitySelected(filter) },
                            modifier = Modifier.testTag("complexity_chip_${filter.name.lowercase()}"),
                            leadingIcon = if (isAdvancedFilter) {
                                {
                                    Icon(
                                        imageVector = Icons.Rounded.Rule,
                                        contentDescription = null,
                                        modifier = Modifier.size(16.dp),
                                    )
                                }
                            } else {
                                null
                            },
                            label = {
                                Text(
                                    text = labelText,
                                    style = MaterialTheme.typography.labelMedium,
                                )
                            },
                            shape = RoundedCornerShape(12.dp),
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = if (isAdvancedFilter) {
                                    semantic.advancedRulesAccent
                                } else {
                                    MaterialTheme.colorScheme.primary
                                },
                                selectedLabelColor = MaterialTheme.colorScheme.onPrimary,
                                selectedLeadingIconColor = MaterialTheme.colorScheme.onPrimary,
                                containerColor = if (isAdvancedFilter) {
                                    semantic.advancedRulesContainer.copy(alpha = 0.65f)
                                } else {
                                    MaterialTheme.colorScheme.surface
                                },
                                labelColor = if (isAdvancedFilter) {
                                    semantic.onAdvancedRulesContainer
                                } else {
                                    MaterialTheme.colorScheme.onSurface
                                },
                                iconColor = semantic.advancedRulesAccent,
                            ),
                            border = FilterChipDefaults.filterChipBorder(
                                enabled = true,
                                selected = selected,
                                borderColor = if (isAdvancedFilter) {
                                    semantic.advancedRulesBorder
                                } else {
                                    semantic.cardBorder
                                },
                                selectedBorderColor = if (isAdvancedFilter) {
                                    semantic.advancedRulesAccent
                                } else {
                                    MaterialTheme.colorScheme.primary
                                },
                            ),
                        )
                    }
                }
            }

            item(key = "stage_filters") {
                LazyRow(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 800.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    items(MathStage.entries, key = { it.name }) { stage ->
                        val selected = stage == state.selectedStage
                        val count = state.countForStage(stage)
                        FilterChip(
                            selected = selected,
                            onClick = { onStageSelected(stage) },
                            modifier = Modifier.testTag("stage_chip_${stage.name.lowercase()}"),
                            label = {
                                Text(
                                    text = "${stage.shortTitle} ($count)",
                                    style = MaterialTheme.typography.labelMedium,
                                )
                            },
                            shape = RoundedCornerShape(12.dp),
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = MaterialTheme.colorScheme.primary,
                                selectedLabelColor = MaterialTheme.colorScheme.onPrimary,
                                containerColor = MaterialTheme.colorScheme.surface,
                                labelColor = MaterialTheme.colorScheme.onSurface,
                            ),
                            border = FilterChipDefaults.filterChipBorder(
                                enabled = true,
                                selected = selected,
                                borderColor = semantic.cardBorder,
                                selectedBorderColor = MaterialTheme.colorScheme.primary,
                            ),
                        )
                    }
                }
            }

            item(key = "order_tip") {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .widthIn(max = 800.dp)
                        .padding(horizontal = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Info,
                        contentDescription = null,
                        modifier = Modifier.size(16.dp),
                        tint = MaterialTheme.colorScheme.primary,
                    )
                    Text(
                        text = stringResource(R.string.order_tip),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            if (state.filteredModules.isEmpty()) {
                item(key = "empty_state") {
                    EmptyModulesCard(
                        title = stringResource(R.string.empty_search_title),
                        hint = stringResource(R.string.empty_search_hint),
                        onResetFilters = onResetFilters,
                        modifier = Modifier.widthIn(max = 800.dp),
                    )
                }
            } else {
                items(state.filteredModules, key = { it.id }) { module ->
                    val prereq = state.moduleById(module.prerequisiteId)
                    MathModuleCard(
                        module = module,
                        status = state.statusOf(module.id),
                        isRecommended = module.id == state.recommendedModuleId,
                        isSelected = module.id == state.selectedModuleId,
                        prerequisiteTitle = prereq?.let { "مربع ${it.displayNumber}" },
                        onClick = { onModuleClick(module.id) },
                        modifier = Modifier.widthIn(max = 800.dp),
                    )
                }
            }

            item(key = "bottom_spacer") {
                Spacer(modifier = Modifier.height(12.dp))
            }
        }
    }
}

@Composable
private fun EmptyModulesCard(
    title: String,
    hint: String,
    onResetFilters: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val semantic = LocalSemanticColors.current
    Card(
        modifier = modifier
            .fillMaxWidth()
            .padding(top = 12.dp),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(1.dp, semantic.cardBorder),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 24.dp, vertical = 28.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Icon(
                imageVector = Icons.Rounded.FilterListOff,
                contentDescription = null,
                modifier = Modifier.size(36.dp),
                tint = MaterialTheme.colorScheme.primary,
            )
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onSurface,
                textAlign = TextAlign.Center,
            )
            Text(
                text = hint,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
            )
            Spacer(modifier = Modifier.height(4.dp))
            OutlinedButton(
                onClick = onResetFilters,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.testTag("reset_filters_button"),
            ) {
                Text(text = stringResource(R.string.reset_filters))
            }
        }
    }
}
