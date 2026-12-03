import { useState } from 'react';
import type { BridgeCommandResponse, UIGameAdapter } from '../../bridge';
import {
  DARK_CHRONO_COLORS,
  DEFAULT_CHARACTER_ID,
  MVP_LEVEL_ID,
  TIMELINE_ERA_ORDER,
  TIMELINE_YEARS,
  WORLD_IDS,
} from '../../shared';
import type { CharacterId, TimelineEra, WorldId } from '../../shared';
import { Button, Modal, Panel, SectionHeading } from '../components';
import {
  clearLocalSave,
  readLocalSave,
  restoreSavedProgress,
} from '../data/localSaveStorage';
import type { LocalSaveReadResult } from '../data/localSaveStorage';
import { LevelSelect } from './LevelSelect';
import { WorldSelect } from './WorldSelect';

const ERA_LABELS: Record<TimelineEra, string> = {
  PAST: 'Past',
  PRESENT: 'Present',
  FUTURE: 'Future',
};

export interface MainMenuProps {
  uiAdapter?: UIGameAdapter;
  hasSavedProgress?: boolean;
  continueLevelId?: string;
  activeCharacterId?: CharacterId;
  initialSubView?: 'menu' | 'worlds' | 'levels';
  onNewGame?: (response?: BridgeCommandResponse) => void;
  onContinue?: (response?: BridgeCommandResponse) => void;
  onPreviewWorld?: () => void;
  onSelectWorld?: () => void;
  onOpenSettings?: () => void;
  onOpenCredits?: () => void;
}

/**
 * DARK CHRONO primary entry screen for TIME THIEF.
 */
export function MainMenu({
  uiAdapter,
  hasSavedProgress = false,
  continueLevelId = MVP_LEVEL_ID,
  activeCharacterId = DEFAULT_CHARACTER_ID,
  initialSubView = 'menu',
  onNewGame,
  onContinue,
  onPreviewWorld,
  onSelectWorld,
  onOpenSettings,
  onOpenCredits,
}: MainMenuProps) {
  const [localSave, setLocalSave] = useState<LocalSaveReadResult>(() => readLocalSave());
  const hasCorruptSave =
    localSave.status === 'CORRUPTED' ||
    localSave.status === 'INCOMPATIBLE_SCHEMA' ||
    localSave.status === 'INVALID';

  const [statusMessage, setStatusMessage] = useState<string | null>(
    hasCorruptSave ? localSave.message : null,
  );
  const [statusIsError, setStatusIsError] = useState(hasCorruptSave);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [overwriteConfirmOpen, setOverwriteConfirmOpen] = useState(false);
  const [campaignSubView, setCampaignSubView] = useState<'menu' | 'worlds' | 'levels'>(
    initialSubView,
  );
  const [selectedWorldId, setSelectedWorldId] = useState<WorldId>(WORLD_IDS[0]);

  const effectiveHasSave = hasSavedProgress || localSave.status === 'OK';
  const effectiveContinueLevelId =
    localSave.status === 'OK' ? localSave.data.currentLevelId : continueLevelId;
  const activeWorldProgress =
    localSave.status === 'OK'
      ? localSave.data.progression
      : uiAdapter?.getSessionState()?.worldProgress ?? null;

  const handleStartFlow = (
    levelId: string,
    callback?: (response?: BridgeCommandResponse) => void,
    clearExistingSaveOnSuccess = false,
  ) => {
    setStatusMessage(null);
    setStatusIsError(false);

    if (uiAdapter) {
      const response = uiAdapter.startLevel(levelId, activeCharacterId);
      if (!response.ok) {
        setStatusIsError(true);
        setStatusMessage(response.error.message);
        return;
      }
      if (clearExistingSaveOnSuccess) {
        clearLocalSave();
        setLocalSave(readLocalSave());
      }
      callback?.(response);
      return;
    }

    if (clearExistingSaveOnSuccess) {
      clearLocalSave();
      setLocalSave(readLocalSave());
    }
    callback?.();
  };

  const handleNewGameClick = () => {
    if (localSave.status === 'OK') {
      setOverwriteConfirmOpen(true);
      return;
    }
    handleStartFlow(MVP_LEVEL_ID, onNewGame);
  };

  const handleContinueClick = () => {
    setStatusMessage(null);
    setStatusIsError(false);

    if (localSave.status === 'OK' && uiAdapter) {
      const restored = restoreSavedProgress(uiAdapter);
      if (!restored.ok) {
        setStatusIsError(true);
        setStatusMessage(restored.message);
        return;
      }
      if (
        restored.bridgeResponse?.ok &&
        restored.bridgeResponse.state?.level.levelId === localSave.data.currentLevelId
      ) {
        onContinue?.(restored.bridgeResponse);
        return;
      }
      handleStartFlow(localSave.data.currentLevelId, onContinue);
      return;
    }

    handleStartFlow(effectiveContinueLevelId, onContinue);
  };

  const handleSelectWorldClick = () => {
    setStatusMessage(null);
    setStatusIsError(false);
    if (onSelectWorld) {
      onSelectWorld();
      return;
    }
    setCampaignSubView('worlds');
  };

  const handleCreditsClick = () => {
    if (onOpenCredits) {
      onOpenCredits();
      return;
    }
    setCreditsOpen(true);
  };

  if (campaignSubView === 'worlds') {
    return (
      <WorldSelect
        uiAdapter={uiAdapter}
        worldProgress={activeWorldProgress}
        selectedWorldId={selectedWorldId}
        onEnterWorld={(world) => {
          setSelectedWorldId(world.id);
          setCampaignSubView('levels');
        }}
        onBackToMainMenu={() => setCampaignSubView('menu')}
      />
    );
  }

  if (campaignSubView === 'levels') {
    return (
      <LevelSelect
        worldId={selectedWorldId}
        uiAdapter={uiAdapter}
        worldProgress={activeWorldProgress}
        activeCharacterId={activeCharacterId}
        onStartLevel={(_level, response) => {
          onNewGame?.(response);
        }}
        onPreviewWorld={() => {
          onPreviewWorld?.();
        }}
        onBackToWorlds={() => setCampaignSubView('worlds')}
        onBackToMainMenu={() => setCampaignSubView('menu')}
      />
    );
  }

  return (
    <main className="dc-main-menu" aria-label="TIME THIEF Main Menu">
      <div className="dc-main-menu__orbit" aria-hidden="true" />

      <div className="dc-main-menu__content">
        <header className="dc-main-menu__hero">
          <div className="dc-eyebrow">Chrono-Stealth Puzzle Adventure</div>
          <h1 className="dc-display-title dc-main-menu__title">TIME THIEF</h1>
          <p className="dc-subtitle dc-main-menu__tagline">
            Slip between fractured eras, outmaneuver temporal anomalies, and recover every shard
            of the shattered Chrono Core across 5 worlds and 25 levels.
          </p>

          <div className="dc-main-menu__eras" aria-label="Playable Timelines">
            {TIMELINE_ERA_ORDER.map((era) => (
              <span key={era} className="dc-era-chip">
                <span
                  className="dc-era-chip__dot"
                  style={{ backgroundColor: DARK_CHRONO_COLORS.TIMELINE_ACCENTS[era] }}
                  aria-hidden="true"
                />
                <span>
                  {ERA_LABELS[era]} · {TIMELINE_YEARS[era]}
                </span>
              </span>
            ))}
          </div>
        </header>

        <Panel tone="elevated" padding="lg" accent="gold">
          <SectionHeading
            eyebrow="Chrono Terminal"
            title="Begin Expedition"
            subtitle="Choose a campaign action or calibrate your temporal gear."
            align="center"
          />

          <nav className="dc-main-menu__actions" aria-label="Main Menu Actions">
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={handleNewGameClick}
            >
              New Game
            </Button>

            <Button
              variant="chrono"
              size="lg"
              fullWidth
              disabled={!effectiveHasSave}
              title={
                effectiveHasSave
                  ? `Resume from ${effectiveContinueLevelId}`
                  : hasCorruptSave
                    ? localSave.message
                    : 'Complete a level or create a save to continue'
              }
              onClick={handleContinueClick}
            >
              Continue
            </Button>

            {onPreviewWorld ? (
              <Button
                variant="secondary"
                size="md"
                fullWidth
                onClick={onPreviewWorld}
              >
                Enter 3D Preview
              </Button>
            ) : null}

            <Button
              variant="secondary"
              size="md"
              fullWidth
              onClick={handleSelectWorldClick}
            >
              Select World
            </Button>

            <Button
              variant="secondary"
              size="md"
              fullWidth
              onClick={onOpenSettings}
              disabled={!onOpenSettings}
            >
              Settings
            </Button>

            <Button
              variant="ghost"
              size="md"
              fullWidth
              onClick={handleCreditsClick}
            >
              Credits
            </Button>
          </nav>

          {statusMessage ? (
            <div
              role={statusIsError ? 'alert' : 'status'}
              className={`dc-status-banner ${statusIsError ? 'dc-status-banner--error' : ''} ${hasCorruptSave ? 'dc-status-banner--with-action' : ''}`.trim()}
              style={{ marginTop: '1rem' }}
            >
              <span>{statusMessage}</span>
              {hasCorruptSave ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    clearLocalSave();
                    setLocalSave(readLocalSave());
                    setStatusMessage('Invalid local save cleared.');
                    setStatusIsError(false);
                  }}
                >
                  Clear Invalid Save
                </Button>
              ) : null}
            </div>
          ) : null}
        </Panel>
      </div>

      <Modal
        open={creditsOpen}
        onClose={() => setCreditsOpen(false)}
        title="TIME THIEF — Credits"
        subtitle="DARK CHRONO Interactive Architecture"
        size="sm"
        footer={
          <Button variant="primary" size="sm" onClick={() => setCreditsOpen(false)}>
            Close
          </Button>
        }
      >
        <div className="dc-settings-group">
          <Panel tone="inset" padding="sm" accent="gold">
            <div className="dc-eyebrow">Project Structure</div>
            <p className="dc-subtitle" style={{ marginTop: '0.35rem' }}>
              5 Worlds · 25 Levels · 3 Timelines (1920 / 2026 / 2126) · Offline Single-Player MVP
            </p>
          </Panel>
          <Panel tone="inset" padding="sm" accent="cyan">
            <div className="dc-eyebrow">Development Modules</div>
            <p className="dc-subtitle" style={{ marginTop: '0.35rem' }}>
              Frontend UI &amp; DARK CHRONO System · 3D React Three Fiber World · Pure TypeScript
              Puzzle Engine · Shared Contracts &amp; GameBridge
            </p>
          </Panel>
        </div>
      </Modal>

      <Modal
        open={overwriteConfirmOpen}
        onClose={() => setOverwriteConfirmOpen(false)}
        title="Overwrite Saved Progress?"
        subtitle={
          localSave.status === 'OK'
            ? `Saved campaign found at ${localSave.data.currentWorldId} (${localSave.data.currentLevelId}).`
            : 'An existing local save was detected.'
        }
        size="sm"
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setOverwriteConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                setOverwriteConfirmOpen(false);
                handleStartFlow(MVP_LEVEL_ID, onNewGame, true);
              }}
            >
              Start New Game
            </Button>
          </>
        }
      >
        <p className="dc-subtitle">
          Starting a new game replaces your saved local progression once the new session starts.
          Select Continue on the Main Menu instead to resume where you left off.
        </p>
      </Modal>
    </main>
  );
}
