package com.example

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.DisposableEffect
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoStories
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.VerticalDivider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.firebase.configureAppCheck
import com.example.ui.AiTutorViewModel
import com.example.ui.StudyViewModel
import com.example.ui.screens.AiTutorScreen
import com.example.ui.screens.HomeListPane
import com.example.ui.screens.ModuleDetailPane
import com.example.ui.screens.WebDemoScreen
import com.example.ui.theme.LocalSemanticColors
import com.example.ui.theme.MasarMathTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Configure Firebase App Check with launch intent before Compose UI, ViewModels, or Firebase calls.
        configureAppCheck(this, intent)
        enableEdgeToEdge()
        setContent {
            val studyViewModel: StudyViewModel = viewModel()
            val aiTutorViewModel: AiTutorViewModel = viewModel()
            val uiState by studyViewModel.uiState.collectAsStateWithLifecycle()
            val aiTutorUiState by aiTutorViewModel.uiState.collectAsStateWithLifecycle()

            DisposableEffect(uiState.isDarkTheme) {
                enableEdgeToEdge(
                    statusBarStyle = if (uiState.isDarkTheme) {
                        SystemBarStyle.dark(Color.TRANSPARENT)
                    } else {
                        SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
                    },
                    navigationBarStyle = if (uiState.isDarkTheme) {
                        SystemBarStyle.dark(Color.TRANSPARENT)
                    } else {
                        SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
                    },
                )
                onDispose {}
            }

            MasarMathTheme(darkTheme = uiState.isDarkTheme) {
                var showWebDemo by rememberSaveable { mutableStateOf(false) }
                var showAiTutor by rememberSaveable { mutableStateOf(false) }

                Scaffold(
                    modifier = Modifier.fillMaxSize(),
                    containerColor = MaterialTheme.colorScheme.background,
                ) { innerPadding ->
                    when {
                        showWebDemo -> {
                            WebDemoScreen(
                                onBack = { showWebDemo = false },
                                modifier = Modifier
                                    .fillMaxSize()
                                    .padding(innerPadding),
                            )
                        }
                        showAiTutor -> {
                            AiTutorScreen(
                                uiState = aiTutorUiState,
                                onBack = { showAiTutor = false },
                                onInputChange = aiTutorViewModel::updateInputText,
                                onSendPrompt = aiTutorViewModel::sendPrompt,
                                onRetry = aiTutorViewModel::retryLastError,
                                onDismissError = aiTutorViewModel::dismissError,
                                onClearChat = aiTutorViewModel::clearConversation,
                                modifier = Modifier
                                    .fillMaxSize()
                                    .padding(innerPadding),
                            )
                        }
                        else -> {
                            MasarMathAppContent(
                                uiState = uiState,
                                onSearchChange = studyViewModel::updateSearchQuery,
                                onStageSelected = studyViewModel::selectStage,
                                onComplexitySelected = studyViewModel::selectComplexity,
                                onOpenModule = studyViewModel::openModule,
                                onCloseModule = studyViewModel::closeModule,
                                onResetFilters = studyViewModel::resetFilters,
                                onToggleCompleted = studyViewModel::toggleCompleted,
                                onToggleTheme = studyViewModel::toggleTheme,
                                onOpenWebDemo = { showWebDemo = true },
                                onOpenAiTutor = { module ->
                                    aiTutorViewModel.setContextModule(module)
                                    showAiTutor = true
                                },
                                modifier = Modifier
                                    .fillMaxSize()
                                    .padding(innerPadding),
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun MasarMathAppContent(
    uiState: com.example.ui.StudyUiState,
    onSearchChange: (String) -> Unit,
    onStageSelected: (com.example.data.MathStage) -> Unit,
    onComplexitySelected: (com.example.data.ComplexityFilter) -> Unit,
    onOpenModule: (Int) -> Unit,
    onCloseModule: () -> Unit,
    onResetFilters: () -> Unit,
    onToggleCompleted: (Int) -> Unit,
    onToggleTheme: () -> Unit,
    onOpenWebDemo: () -> Unit,
    onOpenAiTutor: (com.example.data.MathModule?) -> Unit,
    modifier: Modifier = Modifier,
) {
    BoxWithConstraints(modifier = modifier) {
        val isWideScreen = maxWidth >= 840.dp
        val selectedModule = uiState.selectedModule

        if (isWideScreen) {
            // Two-pane List-Detail layout for tablets / wide screens
            Row(modifier = Modifier.fillMaxSize()) {
                HomeListPane(
                    state = uiState,
                    onSearchChange = onSearchChange,
                    onStageSelected = onStageSelected,
                    onComplexitySelected = onComplexitySelected,
                    onModuleClick = onOpenModule,
                    onResetFilters = onResetFilters,
                    onToggleTheme = onToggleTheme,
                    onOpenWebDemo = onOpenWebDemo,
                    onOpenAiTutor = { onOpenAiTutor(null) },
                    modifier = Modifier
                        .width(390.dp)
                        .fillMaxHeight(),
                )

                VerticalDivider(
                    thickness = 1.dp,
                    color = LocalSemanticColors.current.cardBorder,
                )

                Box(
                    modifier = Modifier
                        .weight(1f)
                        .fillMaxHeight()
                        .background(MaterialTheme.colorScheme.background),
                ) {
                    if (selectedModule != null) {
                        ModuleDetailPane(
                            module = selectedModule,
                            status = uiState.statusOf(selectedModule.id),
                            prerequisiteModule = uiState.moduleById(selectedModule.prerequisiteId),
                            nextModule = uiState.nextModuleAfter(selectedModule.id),
                            isDarkTheme = uiState.isDarkTheme,
                            showBackButton = false,
                            onBack = onCloseModule,
                            onOpenModule = onOpenModule,
                            onToggleCompleted = onToggleCompleted,
                            onToggleTheme = onToggleTheme,
                            onAskAi = { onOpenAiTutor(selectedModule) },
                        )
                    } else {
                        Column(
                            modifier = Modifier
                                .fillMaxSize()
                                .padding(32.dp),
                            verticalArrangement = Arrangement.Center,
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(72.dp)
                                    .background(
                                        MaterialTheme.colorScheme.primaryContainer,
                                        RoundedCornerShape(20.dp),
                                    ),
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.AutoStories,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.size(34.dp),
                                )
                            }
                            Text(
                                text = stringResource(R.string.select_module_hint),
                                style = MaterialTheme.typography.titleMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                textAlign = TextAlign.Center,
                                modifier = Modifier.padding(top = 16.dp),
                            )
                        }
                    }
                }
            }
        } else {
            // Single-pane layout for phones with smooth animated transition
            AnimatedContent(
                targetState = selectedModule,
                transitionSpec = {
                    if (targetState != null) {
                        (slideInHorizontally { -it / 4 } + fadeIn()) togetherWith
                            (slideOutHorizontally { it / 4 } + fadeOut())
                    } else {
                        (slideInHorizontally { it / 4 } + fadeIn()) togetherWith
                            (slideOutHorizontally { -it / 4 } + fadeOut())
                    }
                },
                label = "module_navigation",
            ) { activeModule ->
                if (activeModule != null) {
                    ModuleDetailPane(
                        module = activeModule,
                        status = uiState.statusOf(activeModule.id),
                        prerequisiteModule = uiState.moduleById(activeModule.prerequisiteId),
                        nextModule = uiState.nextModuleAfter(activeModule.id),
                        isDarkTheme = uiState.isDarkTheme,
                        showBackButton = true,
                        onBack = onCloseModule,
                        onOpenModule = onOpenModule,
                        onToggleCompleted = onToggleCompleted,
                        onToggleTheme = onToggleTheme,
                        onAskAi = { onOpenAiTutor(activeModule) },
                    )
                } else {
                    HomeListPane(
                        state = uiState,
                        onSearchChange = onSearchChange,
                        onStageSelected = onStageSelected,
                        onComplexitySelected = onComplexitySelected,
                        onModuleClick = onOpenModule,
                        onResetFilters = onResetFilters,
                        onToggleTheme = onToggleTheme,
                        onOpenWebDemo = onOpenWebDemo,
                        onOpenAiTutor = { onOpenAiTutor(null) },
                    )
                }
            }
        }
    }
}
