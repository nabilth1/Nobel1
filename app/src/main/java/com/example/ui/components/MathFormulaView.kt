package com.example.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.ui.theme.CairoFontFamily
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.ui.theme.LocalSemanticColors

sealed interface MathNode {
    data class TextRun(val text: String) : MathNode
    data class Fraction(val numerator: List<MathNode>, val denominator: List<MathNode>) : MathNode
    data class Root(val content: List<MathNode>, val isCube: Boolean = false) : MathNode
    data class Absolute(val content: List<MathNode>) : MathNode
    data class Superscript(val content: List<MathNode>) : MathNode
    data class Subscript(val content: List<MathNode>) : MathNode
}

/**
 * محرّك تحليل خفيف وسريع لصيغ الرياضيات بدون الاعتماد على WebView أو الإنترنت.
 */
fun parseMathExpression(input: String): List<MathNode> {
    val result = mutableListOf<MathNode>()
    var i = 0
    val buffer = StringBuilder()

    fun flushBuffer() {
        if (buffer.isNotEmpty()) {
            result.add(MathNode.TextRun(buffer.toString()))
            buffer.clear()
        }
    }

    fun readBraceGroup(startIndex: Int): Pair<String, Int>? {
        var idx = startIndex
        while (idx < input.length && input[idx] == ' ') idx++
        if (idx >= input.length || input[idx] != '{') return null
        idx++
        val start = idx
        var depth = 1
        while (idx < input.length && depth > 0) {
            when (input[idx]) {
                '{' -> depth++
                '}' -> depth--
            }
            if (depth > 0) idx++
        }
        return if (depth == 0) {
            input.substring(start, idx) to (idx + 1)
        } else {
            input.substring(start) to input.length
        }
    }

    while (i < input.length) {
        when {
            input.startsWith("\\frac", i) -> {
                val num = readBraceGroup(i + 5)
                if (num != null) {
                    val den = readBraceGroup(num.second)
                    if (den != null) {
                        flushBuffer()
                        result.add(
                            MathNode.Fraction(
                                numerator = parseMathExpression(num.first),
                                denominator = parseMathExpression(den.first),
                            ),
                        )
                        i = den.second
                        continue
                    }
                }
                buffer.append(input[i])
                i++
            }

            input.startsWith("\\sqrt", i) -> {
                val group = readBraceGroup(i + 5)
                if (group != null) {
                    flushBuffer()
                    result.add(
                        MathNode.Root(
                            content = parseMathExpression(group.first),
                            isCube = false,
                        ),
                    )
                    i = group.second
                    continue
                }
                buffer.append("√")
                i += 5
            }

            input.startsWith("\\cbrt", i) -> {
                val group = readBraceGroup(i + 5)
                if (group != null) {
                    flushBuffer()
                    result.add(
                        MathNode.Root(
                            content = parseMathExpression(group.first),
                            isCube = true,
                        ),
                    )
                    i = group.second
                    continue
                }
                buffer.append("∛")
                i += 5
            }

            input.startsWith("\\abs", i) -> {
                val group = readBraceGroup(i + 4)
                if (group != null) {
                    flushBuffer()
                    result.add(
                        MathNode.Absolute(
                            content = parseMathExpression(group.first),
                        ),
                    )
                    i = group.second
                    continue
                }
                buffer.append("|")
                i += 4
            }

            input[i] == '^' -> {
                val group = readBraceGroup(i + 1)
                if (group != null) {
                    flushBuffer()
                    result.add(MathNode.Superscript(parseMathExpression(group.first)))
                    i = group.second
                    continue
                }
                buffer.append(input[i])
                i++
            }

            input[i] == '_' -> {
                val group = readBraceGroup(i + 1)
                if (group != null) {
                    flushBuffer()
                    result.add(MathNode.Subscript(parseMathExpression(group.first)))
                    i = group.second
                    continue
                }
                buffer.append(input[i])
                i++
            }

            else -> {
                buffer.append(input[i])
                i++
            }
        }
    }
    flushBuffer()
    return result
}

private fun containsArabic(text: String): Boolean =
    text.any { it in '\u0600'..'\u06FF' || it in '\u0750'..'\u077F' }

@Composable
fun MathFormulaCard(
    formula: String,
    modifier: Modifier = Modifier,
    fontSize: TextUnit = 17.sp,
    color: Color = MaterialTheme.colorScheme.onSurface,
    backgroundColor: Color = LocalSemanticColors.current.formulaBackground,
    borderColor: Color = LocalSemanticColors.current.formulaBorder,
    centered: Boolean = true,
) {
    val shape = RoundedCornerShape(14.dp)
    Box(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .background(backgroundColor)
            .border(1.dp, borderColor, shape)
            .padding(horizontal = 16.dp, vertical = 14.dp),
        contentAlignment = if (centered) Alignment.Center else Alignment.CenterStart,
    ) {
        MathFormulaText(
            formula = formula,
            fontSize = fontSize,
            color = color,
        )
    }
}

@Composable
fun MathFormulaText(
    formula: String,
    modifier: Modifier = Modifier,
    fontSize: TextUnit = 17.sp,
    color: Color = MaterialTheme.colorScheme.onSurface,
    fontWeight: FontWeight = FontWeight.Medium,
) {
    val nodes = remember(formula) { parseMathExpression(formula) }
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
        Box(
            modifier = modifier.horizontalScroll(rememberScrollState()),
            contentAlignment = Alignment.Center,
        ) {
            MathNodeRow(
                nodes = nodes,
                fontSize = fontSize,
                color = color,
                fontWeight = fontWeight,
            )
        }
    }
}

@Composable
private fun MathNodeRow(
    nodes: List<MathNode>,
    fontSize: TextUnit,
    color: Color,
    fontWeight: FontWeight,
) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(1.dp),
    ) {
        nodes.forEach { node ->
            when (node) {
                is MathNode.TextRun -> {
                    val useArabicFont = containsArabic(node.text)
                    Text(
                        text = node.text,
                        style = TextStyle(
                            fontFamily = if (useArabicFont) CairoFontFamily else JetBrainsMonoFamily,
                            fontSize = if (useArabicFont) fontSize * 0.85f else fontSize,
                            fontWeight = fontWeight,
                            color = color,
                            lineHeight = fontSize * 1.4f,
                        ),
                        maxLines = 1,
                        softWrap = false,
                    )
                }

                is MathNode.Fraction -> {
                    val innerSize = fontSize * 0.82f
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier
                            .padding(horizontal = 4.dp)
                            .width(IntrinsicSize.Max)
                            .widthIn(min = 24.dp),
                    ) {
                        Box(
                            modifier = Modifier.padding(horizontal = 4.dp, vertical = 1.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            MathNodeRow(
                                nodes = node.numerator,
                                fontSize = innerSize,
                                color = color,
                                fontWeight = fontWeight,
                            )
                        }
                        HorizontalDivider(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 2.dp),
                            thickness = 1.6.dp,
                            color = color,
                        )
                        Box(
                            modifier = Modifier.padding(horizontal = 4.dp, vertical = 1.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            MathNodeRow(
                                nodes = node.denominator,
                                fontSize = innerSize,
                                color = color,
                                fontWeight = fontWeight,
                            )
                        }
                    }
                }

                is MathNode.Root -> {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .height(IntrinsicSize.Min)
                            .padding(horizontal = 2.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .width(if (node.isCube) 18.dp else 13.dp)
                                .fillMaxHeight()
                                .padding(top = 2.dp),
                        ) {
                            if (node.isCube) {
                                Text(
                                    text = "3",
                                    style = TextStyle(
                                        fontFamily = JetBrainsMonoFamily,
                                        fontSize = fontSize * 0.52f,
                                        fontWeight = FontWeight.Bold,
                                        color = color,
                                    ),
                                    modifier = Modifier
                                        .align(Alignment.TopStart)
                                        .padding(start = 1.dp),
                                )
                            }
                            Canvas(modifier = Modifier.matchParentSize()) {
                                val strokeWidth = 1.7.dp.toPx()
                                val w = size.width
                                val h = size.height
                                val startX = if (node.isCube) w * 0.25f else 0f
                                val path = Path().apply {
                                    moveTo(startX, h * 0.62f)
                                    lineTo(startX + (w - startX) * 0.26f, h * 0.56f)
                                    lineTo(w * 0.56f, h * 0.90f)
                                    lineTo(w, strokeWidth * 0.6f)
                                }
                                drawPath(
                                    path = path,
                                    color = color,
                                    style = Stroke(
                                        width = strokeWidth,
                                        cap = StrokeCap.Round,
                                        join = StrokeJoin.Round,
                                    ),
                                )
                            }
                        }
                        Column(modifier = Modifier.padding(top = 2.dp)) {
                            Box(
                                modifier = Modifier
                                    .width(IntrinsicSize.Max),
                            ) {
                                Canvas(
                                    modifier = Modifier
                                        .matchParentSize(),
                                ) {
                                    val strokeWidth = 1.7.dp.toPx()
                                    drawLine(
                                        color = color,
                                        start = Offset(0f, strokeWidth * 0.6f),
                                        end = Offset(size.width, strokeWidth * 0.6f),
                                        strokeWidth = strokeWidth,
                                        cap = StrokeCap.Round,
                                    )
                                }
                                Box(
                                    modifier = Modifier.padding(
                                        start = 4.dp,
                                        end = 6.dp,
                                        top = 3.dp,
                                        bottom = 2.dp,
                                    ),
                                ) {
                                    MathNodeRow(
                                        nodes = node.content,
                                        fontSize = fontSize * 0.92f,
                                        color = color,
                                        fontWeight = fontWeight,
                                    )
                                }
                            }
                        }
                    }
                }

                is MathNode.Absolute -> {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .height(IntrinsicSize.Min)
                            .padding(horizontal = 2.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .width(1.8.dp)
                                .fillMaxHeight()
                                .padding(vertical = 2.dp)
                                .background(color, RoundedCornerShape(1.dp)),
                        )
                        Box(modifier = Modifier.padding(horizontal = 5.dp, vertical = 2.dp)) {
                            MathNodeRow(
                                nodes = node.content,
                                fontSize = fontSize,
                                color = color,
                                fontWeight = fontWeight,
                            )
                        }
                        Box(
                            modifier = Modifier
                                .width(1.8.dp)
                                .fillMaxHeight()
                                .padding(vertical = 2.dp)
                                .background(color, RoundedCornerShape(1.dp)),
                        )
                    }
                }

                is MathNode.Superscript -> {
                    Box(
                        modifier = Modifier
                            .padding(bottom = (fontSize.value * 0.48f).dp, start = 1.dp, end = 1.dp),
                        contentAlignment = Alignment.TopStart,
                    ) {
                        MathNodeRow(
                            nodes = node.content,
                            fontSize = fontSize * 0.66f,
                            color = color,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }

                is MathNode.Subscript -> {
                    Box(
                        modifier = Modifier
                            .padding(top = (fontSize.value * 0.42f).dp, start = 1.dp, end = 1.dp),
                        contentAlignment = Alignment.BottomStart,
                    ) {
                        MathNodeRow(
                            nodes = node.content,
                            fontSize = fontSize * 0.66f,
                            color = color,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }
            }
        }
    }
}
