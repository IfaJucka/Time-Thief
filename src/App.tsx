import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createGameBridge, createUIGameAdapter } from './bridge';
import type { BridgeCommandResponse } from './bridge';
import { GameCanvas, requestGuidedCrossing } from './game3d';
import { createTimeThiefEngine } from './logic';
import { DEFAULT_CHARACTER_ID, MVP_LEVEL_ID } from './shared';
import type { GameSessionState, GameSettingsData } from './shared';
import {
  CAMPAIGN_WORLDS,
  DEFAULT_GAME_SETTINGS,
  GameHUD,
  LoadingOverlay,
  MainMenu,
  PauseModal,
  PerfTelemetryOverlay,
  PreviewOverlay,
  SettingsModal,
  exportAndSaveProgress,
  readLocalSave,
  readLocalSettings,
  writeLocalSettings,
} from './ui';

type ActiveView = 'menu' | 'world';
type MenuSubView = 'menu' | 'worlds' | 'levels';

function loadInitialSettings(): GameSettingsData {
  const persistedSettings = readLocalSettings();
  if (persistedSettings) {
    return { ...persistedSettings };
  }
  const saved = readLocalSave();
  if (saved.status === 'OK') {
    return { ...saved.data.settings };
  }
  return { ...DEFAULT_GAME_SETTINGS };
}

function areAppShellStatesEquivalent(
  prev: GameSessionState | null,
  next: GameSessionState | null,
): boolean {
  if (prev === next) return true;
  if (!prev || !next) return false;
  return (
    prev.screen === next.screen &&
    prev.level.levelId === next.level.levelId &&
    prev.level.levelNumber === next.level.levelNumber &&
    prev.level.title === next.level.title &&
    prev.timeline.activeEra === next.timeline.activeEra &&
    prev.completionInfo === next.completionInfo
  );
}

export function App() {
  const { bridge, uiAdapter } = useMemo(() => {
    const engine = createTimeThiefEngine();
    const gameBridge = createGameBridge();
    gameBridge.attachLogic(engine);
    const adapter = createUIGameAdapter(gameBridge);
    const saved = readLocalSave();
    if (saved.status === 'OK') {
      adapter.loadSaveData(saved.data);
    }
    return { bridge: gameBridge, uiAdapter: adapter };
  }, []);

  const [sessionState, setSessionState] = useState<GameSessionState | null>(() =>
    uiAdapter.getSessionState(),
  );
  const [activeView, setActiveView] = useState<ActiveView>('menu');
  const [menuSubView, setMenuSubView] = useState<MenuSubView>('menu');
  const [menuRevision, setMenuRevision] = useState(0);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reopenPauseAfterSettings, setReopenPauseAfterSettings] = useState(false);
  const [settings, setSettings] = useState<GameSettingsData>(loadInitialSettings);
  const [readyLevelId, setReadyLevelId] = useState<string | null>(null);
  const lastAutoSavedCompletionRef = useRef<string | null>(null);

  const syncAppSessionState = useCallback((nextState: GameSessionState | null) => {
    setSessionState((prevState) =>
      areAppShellStatesEquivalent(prevState, nextState) ? prevState : nextState,
    );
  }, []);

  useEffect(() => {
    syncAppSessionState(uiAdapter.getSessionState());
    return uiAdapter.subscribeToState((nextState) => {
      syncAppSessionState(nextState);
    });
  }, [syncAppSessionState, uiAdapter]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.highContrast = settings.highContrastUI ? 'true' : 'false';
    }
  }, [settings.highContrastUI]);

  useEffect(() => {
    const screen = sessionState?.screen;
    if (
      (screen !== 'COMPLETED' && screen !== 'WORLD_COMPLETED' && screen !== 'ENDING') ||
      sessionState?.completionInfo === null ||
      !sessionState?.completionInfo
    ) {
      return;
    }

    const completionKey = `${screen}:${sessionState.completionInfo.levelId}:${sessionState.completionInfo.completedAtMs}`;
    if (lastAutoSavedCompletionRef.current === completionKey) {
      return;
    }
    lastAutoSavedCompletionRef.current = completionKey;
    exportAndSaveProgress(uiAdapter, undefined, undefined, settings);
  }, [sessionState, settings, uiAdapter]);

  const handleSettingsChange = useCallback((nextSettings: GameSettingsData) => {
    setSettings(nextSettings);
    writeLocalSettings(nextSettings);
  }, []);

  const activeWorldLevelId = sessionState?.level.levelId ?? null;
  const isSceneLoading =
    activeView === 'world' &&
    Boolean(activeWorldLevelId) &&
    readyLevelId !== activeWorldLevelId;

  useEffect(() => {
    if (!isSceneLoading || !activeWorldLevelId) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setReadyLevelId(activeWorldLevelId);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [activeWorldLevelId, isSceneLoading]);

  const enterWorld = useCallback(
    (response?: BridgeCommandResponse) => {
      setSettingsOpen(false);
      setReopenPauseAfterSettings(false);
      setPauseOpen(false);
      setActiveView('world');
      setSessionState(response?.state ?? uiAdapter.getSessionState());
    },
    [uiAdapter],
  );

  const handlePreviewWorld = useCallback(() => {
    const current = uiAdapter.getSessionState();
    if (!current || current.screen !== 'PLAYING') {
      const response = uiAdapter.startLevel(MVP_LEVEL_ID, DEFAULT_CHARACTER_ID);
      if (response.ok) {
        enterWorld(response);
        return;
      }
    }
    enterWorld();
  }, [enterWorld, uiAdapter]);

  const openPauseModal = useCallback(() => {
    const current = uiAdapter.getSessionState();
    if (current && current.screen === 'PLAYING') {
      uiAdapter.setPaused(true);
    }
    setSettingsOpen(false);
    setPauseOpen(true);
  }, [uiAdapter]);

  const closeSettingsModal = useCallback(() => {
    setSettingsOpen(false);
    if (reopenPauseAfterSettings && activeView === 'world') {
      setReopenPauseAfterSettings(false);
      setPauseOpen(true);
    }
  }, [activeView, reopenPauseAfterSettings]);

  const handleCrossBridge = useCallback(() => {
    const accepted = requestGuidedCrossing();
    if (!accepted) {
      uiAdapter.advanceTutorial();
    }
  }, [uiAdapter]);

  const returnToMenu = useCallback((subView: MenuSubView) => {
    setPauseOpen(false);
    setSettingsOpen(false);
    setReopenPauseAfterSettings(false);
    setMenuSubView(subView);
    setMenuRevision((revision) => revision + 1);
    setActiveView('menu');
  }, []);

  const currentEra = sessionState?.timeline.activeEra ?? 'PRESENT';
  const currentLevelTitle = sessionState?.level.title
    ? `Level ${sessionState.level.levelNumber} — ${sessionState.level.title}`
    : 'Level 1 — The Broken Bridge';

  return (
    <div className="app-viewport">
      <div className="dc-app-stage">
        {activeView === 'menu' ? (
          <MainMenu
            key={menuRevision}
            initialSubView={menuSubView}
            uiAdapter={uiAdapter}
            onNewGame={enterWorld}
            onContinue={enterWorld}
            onPreviewWorld={handlePreviewWorld}
            onOpenSettings={() => {
              setReopenPauseAfterSettings(false);
              setSettingsOpen(true);
            }}
          />
        ) : (
          <div className="dc-world-stage">
            <GameCanvas
              bridge={bridge}
              graphicsQuality={settings.graphicsQuality}
              cameraSensitivity={settings.cameraSensitivity}
              audioSettings={{
                soundVolume: settings.soundVolume,
                musicVolume: settings.musicVolume,
                muted: settings.muted,
              }}
              onSceneReady={(levelId) => setReadyLevelId(levelId)}
            />
            {bridge.isReady() ? (
              <GameHUD
                bridge={bridge}
                uiAdapter={uiAdapter}
                enableActionHotkeys={false}
                enableEscapeHotkey={true}
                onPause={openPauseModal}
                onCrossBridge={handleCrossBridge}
                onContinueToNextLevel={(_nextLevelId, response) => enterWorld(response)}
                onReturnToLevelSelect={() => returnToMenu('levels')}
                onReturnToWorldSelect={() => returnToMenu('worlds')}
                onReturnToMainMenu={() => returnToMenu('menu')}
              />
            ) : (
              <PreviewOverlay />
            )}
            <LoadingOverlay
              visible={isSceneLoading}
              levelNumber={sessionState?.level.levelNumber}
              levelTitle={sessionState?.level.title}
              worldName={
                CAMPAIGN_WORLDS.find((w) => w.id === sessionState?.level.worldId)?.name
              }
            />
            <PerfTelemetryOverlay />
          </div>
        )}

        <PauseModal
          open={pauseOpen}
          levelTitle={currentLevelTitle}
          currentEra={currentEra}
          uiAdapter={uiAdapter}
          onResume={() => setPauseOpen(false)}
          onRestart={() => setPauseOpen(false)}
          onOpenSettings={() => {
            setPauseOpen(false);
            setReopenPauseAfterSettings(true);
            setSettingsOpen(true);
          }}
          onReturnToMainMenu={() => returnToMenu('menu')}
        />

        <SettingsModal
          open={settingsOpen}
          onClose={closeSettingsModal}
          settings={settings}
          onChange={handleSettingsChange}
          onResetDefaults={() => handleSettingsChange({ ...DEFAULT_GAME_SETTINGS })}
          uiAdapter={uiAdapter}
        />
      </div>

      <footer className="dc-global-footer" aria-label="Attribution Footer">
        Built for Vibe Forge by Team SheBuilds
      </footer>
    </div>
  );
}

export default App;
