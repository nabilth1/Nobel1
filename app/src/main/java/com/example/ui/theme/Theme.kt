package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp

@Immutable
data class SemanticColors(
    val completed: Color,
    val completedContainer: Color,
    val onCompletedContainer: Color,
    val inProgress: Color,
    val inProgressContainer: Color,
    val onInProgressContainer: Color,
    val correctionText: Color,
    val correctionContainer: Color,
    val correctionBorder: Color,
    val mistakeText: Color,
    val mistakeContainer: Color,
    val mistakeBorder: Color,
    val formulaBackground: Color,
    val formulaBorder: Color,
    val cardBorder: Color,
    val subtleCardSurface: Color,
    val advancedRulesAccent: Color,
    val advancedRulesContainer: Color,
    val onAdvancedRulesContainer: Color,
    val advancedRulesBorder: Color,
)

private val LightSemanticColors = SemanticColors(
    completed = CompletedGreenLight,
    completedContainer = CompletedContainerLight,
    onCompletedContainer = OnCompletedContainerLight,
    inProgress = WarmGoldLight,
    inProgressContainer = WarmGoldContainerLight,
    onInProgressContainer = OnWarmGoldContainerLight,
    correctionText = CorrectionTextLight,
    correctionContainer = CorrectionContainerLight,
    correctionBorder = CorrectionBorderLight,
    mistakeText = MistakeTextLight,
    mistakeContainer = MistakeContainerLight,
    mistakeBorder = MistakeBorderLight,
    formulaBackground = FormulaBackgroundLight,
    formulaBorder = FormulaBorderLight,
    cardBorder = SubtleOutlineLight,
    subtleCardSurface = SoftPanelLight,
    advancedRulesAccent = AdvancedRulesAccentLight,
    advancedRulesContainer = AdvancedRulesContainerLight,
    onAdvancedRulesContainer = OnAdvancedRulesContainerLight,
    advancedRulesBorder = AdvancedRulesBorderLight,
)

private val DarkSemanticColors = SemanticColors(
    completed = CompletedGreenDark,
    completedContainer = CompletedContainerDark,
    onCompletedContainer = OnCompletedContainerDark,
    inProgress = WarmGoldDark,
    inProgressContainer = WarmGoldContainerDark,
    onInProgressContainer = OnWarmGoldContainerDark,
    correctionText = CorrectionTextDark,
    correctionContainer = CorrectionContainerDark,
    correctionBorder = CorrectionBorderDark,
    mistakeText = MistakeTextDark,
    mistakeContainer = MistakeContainerDark,
    mistakeBorder = MistakeBorderDark,
    formulaBackground = FormulaBackgroundDark,
    formulaBorder = FormulaBorderDark,
    cardBorder = SubtleOutlineDark,
    subtleCardSurface = SoftPanelDark,
    advancedRulesAccent = AdvancedRulesAccentDark,
    advancedRulesContainer = AdvancedRulesContainerDark,
    onAdvancedRulesContainer = OnAdvancedRulesContainerDark,
    advancedRulesBorder = AdvancedRulesBorderDark,
)

val LocalSemanticColors = staticCompositionLocalOf { LightSemanticColors }

private val LightColorScheme = lightColorScheme(
    primary = TealPrimaryLight,
    onPrimary = Color.White,
    primaryContainer = TealPrimaryContainerLight,
    onPrimaryContainer = OnTealPrimaryContainerLight,
    secondary = WarmGoldLight,
    onSecondary = Color.White,
    secondaryContainer = WarmGoldContainerLight,
    onSecondaryContainer = OnWarmGoldContainerLight,
    tertiary = CompletedGreenLight,
    onTertiary = Color.White,
    tertiaryContainer = CompletedContainerLight,
    onTertiaryContainer = OnCompletedContainerLight,
    background = PaperBackground,
    onBackground = SlateTextLight,
    surface = CardSurfaceLight,
    onSurface = SlateTextLight,
    surfaceVariant = SoftPanelLight,
    onSurfaceVariant = MutedTextLight,
    surfaceContainerLowest = CardSurfaceLight,
    surfaceContainerLow = Color(0xFFFAF9F5),
    surfaceContainer = SoftPanelLight,
    surfaceContainerHigh = ElevatedPanelLight,
    outline = OutlineLight,
    outlineVariant = SubtleOutlineLight,
    error = MistakeTextLight,
    onError = Color.White,
    errorContainer = MistakeContainerLight,
    onErrorContainer = MistakeTextLight,
)

private val DarkColorScheme = darkColorScheme(
    primary = TealPrimaryDark,
    onPrimary = OnTealPrimaryDark,
    primaryContainer = TealPrimaryContainerDark,
    onPrimaryContainer = OnTealPrimaryContainerDark,
    secondary = WarmGoldDark,
    onSecondary = Color(0xFF342100),
    secondaryContainer = WarmGoldContainerDark,
    onSecondaryContainer = OnWarmGoldContainerDark,
    tertiary = CompletedGreenDark,
    onTertiary = Color(0xFF0A2E1B),
    tertiaryContainer = CompletedContainerDark,
    onTertiaryContainer = OnCompletedContainerDark,
    background = MidnightBackground,
    onBackground = LightTextDark,
    surface = CardSurfaceDark,
    onSurface = LightTextDark,
    surfaceVariant = SoftPanelDark,
    onSurfaceVariant = MutedTextDark,
    surfaceContainerLowest = Color(0xFF0C1213),
    surfaceContainerLow = CardSurfaceDark,
    surfaceContainer = SoftPanelDark,
    surfaceContainerHigh = ElevatedPanelDark,
    outline = OutlineDark,
    outlineVariant = SubtleOutlineDark,
    error = MistakeTextDark,
    onError = Color(0xFF4C081B),
    errorContainer = MistakeContainerDark,
    onErrorContainer = MistakeTextDark,
)

private val AppShapes = Shapes(
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(22.dp),
    extraLarge = RoundedCornerShape(28.dp),
)

@Composable
fun MasarMathTheme(
    darkTheme: Boolean = false,
    content: @Composable () -> Unit,
) {
    val colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme
    val semanticColors = if (darkTheme) DarkSemanticColors else LightSemanticColors

    CompositionLocalProvider(
        LocalLayoutDirection provides LayoutDirection.Rtl,
        LocalSemanticColors provides semanticColors,
    ) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = AppTypography,
            shapes = AppShapes,
            content = content,
        )
    }
}
