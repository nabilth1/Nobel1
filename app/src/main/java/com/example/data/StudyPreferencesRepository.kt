package com.example.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringSetPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.studyDataStore: DataStore<Preferences> by preferencesDataStore(
    name = "masar_math_progress",
)

data class StudyPreferencesState(
    val completedModuleIds: Set<Int> = emptySet(),
    val startedModuleIds: Set<Int> = emptySet(),
    val isDarkTheme: Boolean = false,
)

class StudyPreferencesRepository(private val context: Context) {

    private val completedKey = stringSetPreferencesKey("completed_module_ids")
    private val startedKey = stringSetPreferencesKey("started_module_ids")
    private val darkThemeKey = booleanPreferencesKey("is_dark_theme")

    val preferencesFlow: Flow<StudyPreferencesState> = context.studyDataStore.data.map { prefs ->
        val completed = prefs[completedKey].orEmpty().mapNotNull { it.toIntOrNull() }.toSet()
        val started = prefs[startedKey].orEmpty().mapNotNull { it.toIntOrNull() }.toSet()
        val isDark = prefs[darkThemeKey] ?: false
        StudyPreferencesState(
            completedModuleIds = completed,
            startedModuleIds = started,
            isDarkTheme = isDark,
        )
    }

    suspend fun markModuleStarted(moduleId: Int) {
        context.studyDataStore.edit { prefs ->
            val current = prefs[startedKey].orEmpty().toMutableSet()
            current.add(moduleId.toString())
            prefs[startedKey] = current
        }
    }

    suspend fun toggleModuleCompleted(moduleId: Int) {
        context.studyDataStore.edit { prefs ->
            val completed = prefs[completedKey].orEmpty().toMutableSet()
            val idStr = moduleId.toString()
            if (completed.contains(idStr)) {
                completed.remove(idStr)
            } else {
                completed.add(idStr)
                val started = prefs[startedKey].orEmpty().toMutableSet()
                started.add(idStr)
                prefs[startedKey] = started
            }
            prefs[completedKey] = completed
        }
    }

    suspend fun setDarkTheme(enabled: Boolean) {
        context.studyDataStore.edit { prefs ->
            prefs[darkThemeKey] = enabled
        }
    }
}
