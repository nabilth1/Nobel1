package com.example.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.data.ComplexityFilter
import com.example.data.ComplexityLevel
import com.example.data.MathModule
import com.example.data.MathStage
import com.example.data.ModuleStatus
import com.example.data.StudyPreferencesRepository
import com.example.data.initialMathModules
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class StudyUiState(
    val allModules: List<MathModule> = initialMathModules,
    val filteredModules: List<MathModule> = initialMathModules,
    val selectedStage: MathStage = MathStage.ALL,
    val selectedComplexity: ComplexityFilter = ComplexityFilter.ALL,
    val searchQuery: String = "",
    val selectedModuleId: Int? = null,
    val completedModuleIds: Set<Int> = emptySet(),
    val startedModuleIds: Set<Int> = emptySet(),
    val isDarkTheme: Boolean = false,
) {
    val selectedModule: MathModule?
        get() = selectedModuleId?.let { id -> allModules.firstOrNull { it.id == id } }

    val completedCount: Int
        get() = allModules.count { completedModuleIds.contains(it.id) }

    val totalCount: Int
        get() = allModules.size

    val progressFraction: Float
        get() = if (totalCount == 0) 0f else completedCount.toFloat() / totalCount.toFloat()

    val recommendedModuleId: Int?
        get() = allModules.firstOrNull { module ->
            !completedModuleIds.contains(module.id) &&
                (module.prerequisiteId == null || completedModuleIds.contains(module.prerequisiteId))
        }?.id ?: allModules.firstOrNull { !completedModuleIds.contains(it.id) }?.id

    fun statusOf(moduleId: Int): ModuleStatus = when {
        completedModuleIds.contains(moduleId) -> ModuleStatus.COMPLETED
        startedModuleIds.contains(moduleId) -> ModuleStatus.IN_PROGRESS
        else -> ModuleStatus.NOT_STARTED
    }

    fun moduleById(moduleId: Int?): MathModule? =
        moduleId?.let { id -> allModules.firstOrNull { it.id == id } }

    fun nextModuleAfter(moduleId: Int): MathModule? {
        val index = allModules.indexOfFirst { it.id == moduleId }
        return if (index in 0 until allModules.lastIndex) allModules[index + 1] else null
    }

    fun countForStage(stage: MathStage): Int =
        if (stage == MathStage.ALL) allModules.size else allModules.count { it.stage == stage }

    fun countForComplexity(filter: ComplexityFilter): Int = when (filter) {
        ComplexityFilter.ALL -> allModules.size
        ComplexityFilter.FOUNDATIONAL -> allModules.count { it.complexityLevel == ComplexityLevel.FOUNDATIONAL }
        ComplexityFilter.RULES_HEAVY -> allModules.count { it.complexityLevel == ComplexityLevel.RULES_HEAVY }
    }
}

class StudyViewModel(application: Application) : AndroidViewModel(application) {

    private val repository = StudyPreferencesRepository(application.applicationContext)

    private val selectedStageFlow = MutableStateFlow(MathStage.ALL)
    private val selectedComplexityFlow = MutableStateFlow(ComplexityFilter.ALL)
    private val searchQueryFlow = MutableStateFlow("")
    private val selectedModuleIdFlow = MutableStateFlow<Int?>(null)

    val uiState: StateFlow<StudyUiState> = combine(
        repository.preferencesFlow,
        selectedStageFlow,
        selectedComplexityFlow,
        searchQueryFlow,
        selectedModuleIdFlow,
    ) { prefs, stage, complexity, query, selectedId ->
        val normalizedQuery = query.trim().lowercase()
        val filtered = initialMathModules.filter { module ->
            val matchesStage = stage == MathStage.ALL || module.stage == stage
            val matchesComplexity = when (complexity) {
                ComplexityFilter.ALL -> true
                ComplexityFilter.FOUNDATIONAL -> module.complexityLevel == ComplexityLevel.FOUNDATIONAL
                ComplexityFilter.RULES_HEAVY -> module.complexityLevel == ComplexityLevel.RULES_HEAVY
            }
            val matchesQuery = normalizedQuery.isEmpty() ||
                module.title.lowercase().contains(normalizedQuery) ||
                module.coreIdea.lowercase().contains(normalizedQuery) ||
                module.displayNumber.contains(normalizedQuery) ||
                module.searchKeywords.any { it.lowercase().contains(normalizedQuery) }
            matchesStage && matchesComplexity && matchesQuery
        }
        StudyUiState(
            allModules = initialMathModules,
            filteredModules = filtered,
            selectedStage = stage,
            selectedComplexity = complexity,
            searchQuery = query,
            selectedModuleId = selectedId,
            completedModuleIds = prefs.completedModuleIds,
            startedModuleIds = prefs.startedModuleIds,
            isDarkTheme = prefs.isDarkTheme,
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5_000),
        initialValue = StudyUiState(),
    )

    fun selectStage(stage: MathStage) {
        selectedStageFlow.value = stage
    }

    fun selectComplexity(filter: ComplexityFilter) {
        selectedComplexityFlow.value = filter
    }

    fun updateSearchQuery(query: String) {
        searchQueryFlow.value = query
    }

    fun resetFilters() {
        selectedStageFlow.value = MathStage.ALL
        selectedComplexityFlow.value = ComplexityFilter.ALL
        searchQueryFlow.value = ""
    }

    fun openModule(moduleId: Int) {
        selectedModuleIdFlow.value = moduleId
        viewModelScope.launch {
            repository.markModuleStarted(moduleId)
        }
    }

    fun closeModule() {
        selectedModuleIdFlow.value = null
    }

    fun toggleCompleted(moduleId: Int) {
        viewModelScope.launch {
            repository.toggleModuleCompleted(moduleId)
        }
    }

    fun toggleTheme() {
        val next = !uiState.value.isDarkTheme
        viewModelScope.launch {
            repository.setDarkTheme(next)
        }
    }
}
