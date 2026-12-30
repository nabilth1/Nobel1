package com.example.ui

import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.MathModule
import com.google.firebase.Firebase
import com.google.firebase.ai.GenerativeModel
import com.google.firebase.ai.ai
import com.google.firebase.ai.type.Content
import com.google.firebase.ai.type.QuotaExceededException
import com.google.firebase.ai.type.RequestTimeoutException
import com.google.firebase.ai.type.ServerException
import com.google.firebase.ai.type.ThinkingLevel
import com.google.firebase.ai.type.content
import com.google.firebase.ai.type.generationConfig
import com.google.firebase.ai.type.thinkingConfig
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withTimeout
import java.util.UUID

private const val TAG = "AiTutorViewModel"
private const val PRIMARY_TIMEOUT_MS = 25_000L
private const val FALLBACK_TIMEOUT_MS = 35_000L

private val TRANSIENT_HTTP_STATUS_REGEX = Regex("\\b(?:429|503|504)\\b")
private val NON_TRANSIENT_HTTP_STATUS_REGEX = Regex("\\b(?:400|401|403)\\b")
private val TRANSIENT_SERVER_ERROR_PHRASES = listOf(
    "unavailable",
    "overloaded",
    "high demand",
    "resource exhausted",
    "resource_exhausted",
    "quota",
    "rate limit",
    "too many requests",
    "deadline exceeded",
)

private val TUTOR_SYSTEM_INSTRUCTION = """
أنت مساعد تعليمي صبور وذكي لتطبيق «رياضيات».
مهمتك مساعدة الطالب العربي على فهم الرياضيات من الصفر بأسلوب مبسّط ومتدرج:
- اشرح دائماً باللغة العربية الواضحة والهادئة، مع إبقاء المعادلات والرموز الرياضية بصيغة واضحة ومقروءة.
- لا تستخدم الجداول أبداً في إجاباتك. اعرض الخطوات على شكل نقاط أو مراحل مرقّمة متسلسلة.
- في مسائل اللوغاريتمات أو الجذور الزوجية أو الكسور أو النهايات أو الاشتقاق أو التكامل، اذكر شرط المجال/التعريف قبل بدء الحل.
- تجنّب الإطالة غير الضرورية؛ قدّم فكرة رئيسية واضحة ثم خطوات مرتبة ثم تحققاً سريعاً إن لزم.
- إذا أخطأ الطالب أو طلب تمريناً، ساعده بالتلميح ثم الخطوات تدريجياً لتشجيع الفهم الحقيقي.
""".trimIndent()

data class AiChatMessage(
    val id: String = UUID.randomUUID().toString(),
    val isUser: Boolean,
    val text: String,
    val isStreaming: Boolean = false,
)

sealed interface AiTutorRequestState {
    data object Idle : AiTutorRequestState
    data object Loading : AiTutorRequestState
    data class Streaming(val partialText: String) : AiTutorRequestState
    data class Error(val message: String, val failedPrompt: String) : AiTutorRequestState
}

data class AiTutorUiState(
    val activeModule: MathModule? = null,
    val messages: List<AiChatMessage> = emptyList(),
    val inputText: String = "",
    val requestState: AiTutorRequestState = AiTutorRequestState.Idle,
) {
    val isBusy: Boolean
        get() = requestState is AiTutorRequestState.Loading ||
            requestState is AiTutorRequestState.Streaming
}

class AiTutorViewModel : ViewModel() {

    private fun createModel(modelName: String, level: ThinkingLevel): GenerativeModel =
        Firebase.ai.generativeModel(
            modelName = modelName,
            generationConfig = generationConfig {
                thinkingConfig = thinkingConfig {
                    thinkingLevel = level
                }
            },
            systemInstruction = content { text(TUTOR_SYSTEM_INSTRUCTION) },
        )

    private val primaryModel by lazy {
        // gemini-4-hydrogen defaults to HIGH and rejects MINIMAL with HTTP 400; LOW keeps latency low safely.
        createModel(modelName = "gemini-4-hydrogen", level = ThinkingLevel.LOW)
    }

    private val fallbackModel by lazy {
        createModel(modelName = "gemini-3.5-flash-lite", level = ThinkingLevel.MINIMAL)
    }

    private val conversationHistory = mutableListOf<Content>()

    private val _uiState = MutableStateFlow(AiTutorUiState())
    val uiState: StateFlow<AiTutorUiState> = _uiState.asStateFlow()

    fun setContextModule(module: MathModule?) {
        val currentId = _uiState.value.activeModule?.id
        if (currentId != module?.id) {
            conversationHistory.clear()
            _uiState.value = AiTutorUiState(activeModule = module)
        }
    }

    fun updateInputText(text: String) {
        _uiState.update { it.copy(inputText = text) }
    }

    fun clearConversation() {
        conversationHistory.clear()
        _uiState.update {
            it.copy(
                messages = emptyList(),
                requestState = AiTutorRequestState.Idle,
            )
        }
    }

    fun dismissError() {
        _uiState.update {
            if (it.requestState is AiTutorRequestState.Error) {
                it.copy(requestState = AiTutorRequestState.Idle)
            } else {
                it
            }
        }
    }

    fun sendPrompt(rawPrompt: String = _uiState.value.inputText) {
        val prompt = rawPrompt.trim()
        if (prompt.isEmpty() || _uiState.value.isBusy) return

        val module = _uiState.value.activeModule
        val userMessage = AiChatMessage(isUser = true, text = prompt)
        val streamingId = UUID.randomUUID().toString()

        val contextualPrompt = if (module != null && conversationHistory.isEmpty()) {
            buildModulePromptPrefix(module, prompt)
        } else {
            prompt
        }

        _uiState.update {
            it.copy(
                messages = it.messages + userMessage,
                inputText = "",
                requestState = AiTutorRequestState.Loading,
            )
        }

        viewModelScope.launch {
            try {
                val replyText = runWithFallback { model ->
                    val chat = model.startChat(history = conversationHistory.toList())
                    val accumulated = StringBuilder()
                    var emittedFirstToken = false
                    chat.sendMessageStream(contextualPrompt).collect { chunk ->
                        val delta = chunk.text
                        if (!delta.isNullOrEmpty()) {
                            accumulated.append(delta)
                            val partial = accumulated.toString()
                            _uiState.update { state ->
                                val nextMessages = if (!emittedFirstToken) {
                                    emittedFirstToken = true
                                    state.messages + AiChatMessage(
                                        id = streamingId,
                                        isUser = false,
                                        text = partial,
                                        isStreaming = true,
                                    )
                                } else {
                                    state.messages.map { msg ->
                                        if (msg.id == streamingId) msg.copy(text = partial) else msg
                                    }
                                }
                                state.copy(
                                    messages = nextMessages,
                                    requestState = AiTutorRequestState.Streaming(partial),
                                )
                            }
                        }
                    }
                    accumulated.toString()
                }

                if (replyText.isNotBlank()) {
                    conversationHistory.add(content("user") { text(contextualPrompt) })
                    conversationHistory.add(content("model") { text(replyText) })
                    _uiState.update { state ->
                        val hasStreamingBubble = state.messages.any { it.id == streamingId }
                        val finalized = if (hasStreamingBubble) {
                            state.messages.map { msg ->
                                if (msg.id == streamingId) {
                                    msg.copy(text = replyText, isStreaming = false)
                                } else {
                                    msg
                                }
                            }
                        } else {
                            state.messages + AiChatMessage(
                                id = streamingId,
                                isUser = false,
                                text = replyText,
                                isStreaming = false,
                            )
                        }
                        state.copy(
                            messages = finalized,
                            requestState = AiTutorRequestState.Idle,
                        )
                    }
                } else {
                    _uiState.update { state ->
                        state.copy(
                            messages = state.messages.filterNot { it.id == streamingId },
                            requestState = AiTutorRequestState.Error(
                                message = "لم يُرجِع المساعد إجابة هذه المرة. يرجى إعادة المحاولة.",
                                failedPrompt = prompt,
                            ),
                        )
                    }
                }
            } catch (e: TimeoutCancellationException) {
                Log.e(TAG, "AI Tutor streaming timed out after fallback attempt", e)
                _uiState.update { state ->
                    state.copy(
                        messages = state.messages.filterNot { it.id == streamingId },
                        requestState = AiTutorRequestState.Error(
                            message = "انتهت مهلة الاتصال بالمساعد الذكي. تأكد من الإنترنت وأعد المحاولة.",
                            failedPrompt = prompt,
                        ),
                    )
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                Log.e(TAG, "Firebase AI Tutor generation failed", e)
                _uiState.update { state ->
                    state.copy(
                        messages = state.messages.filterNot { it.id == streamingId },
                        requestState = AiTutorRequestState.Error(
                            message = e.localizedMessage
                                ?: "تعذّر الحصول على إجابة من المساعد الذكي.",
                            failedPrompt = prompt,
                        ),
                    )
                }
            }
        }
    }

    fun retryLastError() {
        val errorState = _uiState.value.requestState as? AiTutorRequestState.Error ?: return
        val promptToRetry = errorState.failedPrompt
        _uiState.update { state ->
            val trimmedMessages = if (state.messages.lastOrNull()?.isUser == true &&
                state.messages.lastOrNull()?.text == promptToRetry
            ) {
                state.messages.dropLast(1)
            } else {
                state.messages
            }
            state.copy(
                messages = trimmedMessages,
                requestState = AiTutorRequestState.Idle,
            )
        }
        sendPrompt(promptToRetry)
    }

    private fun isTransientAiFailure(e: Exception): Boolean {
        if (e is RequestTimeoutException || e is QuotaExceededException) {
            return true
        }
        if (e is ServerException) {
            val message = e.message.orEmpty().lowercase()
            if ("app check" in message || NON_TRANSIENT_HTTP_STATUS_REGEX.containsMatchIn(message)) {
                return false
            }
            return TRANSIENT_HTTP_STATUS_REGEX.containsMatchIn(message) ||
                TRANSIENT_SERVER_ERROR_PHRASES.any { phrase -> phrase in message }
        }
        return false
    }

    private suspend fun <T> runWithFallback(
        block: suspend (GenerativeModel) -> T,
    ): T {
        try {
            return withTimeout(PRIMARY_TIMEOUT_MS) { block(primaryModel) }
        } catch (e: TimeoutCancellationException) {
            currentCoroutineContext().ensureActive()
            Log.w(TAG, "Primary model timed out after ${PRIMARY_TIMEOUT_MS}ms; falling back", e)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            if (!isTransientAiFailure(e)) {
                throw e
            }
            Log.w(TAG, "Primary model hit transient error; falling back", e)
        }
        return withTimeout(FALLBACK_TIMEOUT_MS) { block(fallbackModel) }
    }

    private fun buildModulePromptPrefix(module: MathModule, userPrompt: String): String {
        val rulesSummary = module.rules.joinToString(separator = " | ") { "${it.label}: ${it.formula}" }
        val rulesMapContext = module.rulesMap?.let {
            "\nشرط المجال قبل الحل: ${it.domainCondition}\nترتيب التطبيق: ${it.applicationOrder.joinToString(" ← ")}"
        }.orEmpty()
        return """
        السياق الحالي من المنهج:
        مربع ${module.displayNumber}: ${module.title} (${module.stage.fullTitle})
        الفكرة الأساسية: ${module.coreIdea}
        القواعد: $rulesSummary$rulesMapContext
        الخطأ الشائع: ${module.commonMistake.summary}

        سؤال الطالب:
        $userPrompt
        """.trimIndent()
    }
}
