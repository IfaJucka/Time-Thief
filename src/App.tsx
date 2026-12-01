import { useCallback, useEffect, useMemo, useState } from 'react';
import { createGameBridge, createUIGameAdapter } from './bridge';
import { GameCanvas } from './game3d';
import { MVP_LEVEL_ID } from './shared';
import type { GameSessionState, GameSettingsData } from './shared';
import {
  Button,
  DEFAULT_GAME_SETTINGS,
  MainMenu,
  PauseModal,
  PreviewOverlay,
  SettingsModal,
} from './ui';

type ActiveView = 'menu' | 'world';

/**
 * Thin application composition shell.
 * Hosts the single GameBridge instance, top-level navigation between MainMenu and
 * the preserved 3D GameCanvas + PreviewOverlay, and Pause/Settings modals.
 */
export function App() {
  const bridge = useMemo(() => createGameBridge(), []);
  const uiAdapter = useMemo(() => createUIGameAdapter(bridge), [bridge]);

  const [sessionState, setSessionState] = useState<GameSessionState | null>(() =>
    uiAdapter.getSessionState(),
  );
  const [activeView, setActiveView] = useState<ActiveView>('menu');
  const [pauseOpen, setPauseOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reopenPauseAfterSettings, setReopenPauseAfterSettings] = useState(false);
  const [settings, setSettings] = useState<GameSettingsData>(() => ({
    ...DEFAULT_GAME_SETTINGS,
  }));

  useEffect(() => {
    const unsubscribe = uiAdapter.subscribeToState((nextState) => {
      setSessionState(nextState);
    });
    return unsubscribe;
  }, [uiAdapter]);

  const savedProgress = uiAdapter.exportSaveData();
  const hasSavedProgress = savedProgress !== null;
  const continueLevelId = savedProgress?.currentLevelId ?? MVP_LEVEL_ID;

  const openPauseModal = useCallback(() => {
    if (sessionState !== null) {
      const response = uiAdapter.setPaused(true);
      if (!response.ok) {
        return;
      }
    }
    setPauseOpen(true);
  }, [sessionState, uiAdapter]);

  useEffect(() => {
    if (activeView !== 'world' || pauseOpen || settingsOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        openPauseModal();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeView, pauseOpen, settingsOpen, openPauseModal]);

  const handleEnterWorldView = () => {
    setPauseOpen(false);
    setSettingsOpen(false);
    setReopenPauseAfterSettings(false);
    setActiveView('world');
  };

  const handleOpenSettingsFromMenu = () => {
    setReopenPauseAfterSettings(false);
    setSettingsOpen(true);
  };

  const handleOpenSettingsFromPause = () => {
    setPauseOpen(false);
    setReopenPauseAfterSettings(true);
    setSettingsOpen(true);
  };

  const handleCloseSettings = () => {
    setSettingsOpen(false);
    if (reopenPauseAfterSettings && activeView === 'world') {
      setReopenPauseAfterSettings(false);
      setPauseOpen(true);
    }
  };

  const handleReturnToMainMenu = () => {
    if (sessionState !== null) {
      uiAdapter.setPaused(false);
    }
    setPauseOpen(false);
    setSettingsOpen(false);
    setReopenPauseAfterSettings(false);
    setActiveView('menu');
  };

  const pauseLevelTitle = sessionState
    ? `Level ${sessionState.level.levelNumber} — ${sessionState.level.title}`
    : '3D World Preview';
  const currentEra = sessionState?.timeline.activeEra ?? 'PRESENT';

  return (
    <div className="app-viewport">
      {activeView === 'menu' ? (
        <MainMenu
          uiAdapter={uiAdapter}
          hasSavedProgress={hasSavedProgress}
          continueLevelId={continueLevelId}
          onNewGame={handleEnterWorldView}
          onContinue={handleEnterWorldView}
          onPreviewWorld={handleEnterWorldView}
          onOpenSettings={handleOpenSettingsFromMenu}
        />
      ) : (
        <>
          <GameCanvas />
          <PreviewOverlay />
          <div className="dc-stage-controls" aria-label="Stage Controls">
            <Button
              variant="secondary"
              size="sm"
              onClick={openPauseModal}
              aria-label="Open Pause Menu"
            >
              Pause (Esc)
            </Button>
          </div>
        </>
      )}

      <PauseModal
        open={activeView === 'world' && pauseOpen}
        levelTitle={pauseLevelTitle}
        currentEra={currentEra}
        uiAdapter={uiAdapter}
        onResume={() => setPauseOpen(false)}
        onRestart={() => setPauseOpen(false)}
        onOpenSettings={handleOpenSettingsFromPause}
        onReturnToMainMenu={handleReturnToMainMenu}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={handleCloseSettings}
        settings={settings}
        onChange={setSettings}
        onResetDefaults={() => setSettings({ ...DEFAULT_GAME_SETTINGS })}
        uiAdapter={uiAdapter}
      />
    </div>
  );
}

export default App;
