import { useState } from 'react';
import type { BridgeCommandResponse, UIGameAdapter } from '../../bridge';
import { DEFAULT_CHARACTER_ID } from '../../shared';
import type {
  CharacterId,
  LevelDefinition,
  LevelProgressRecord,
  WorldDefinition,
  WorldId,
  WorldProgressState,
} from '../../shared';
import {
  Button,
  LevelCard,
  LockBadge,
  Panel,
  ProgressIndicator,
  SectionHeading,
} from '../components';
import {
  CAMPAIGN_LEVELS,
  CAMPAIGN_WORLDS,
  createInitialWorldProgressBaseline,
} from '../data/campaignCatalog';

export interface LevelSelectProps {
  worldId: WorldId;
  uiAdapter?: UIGameAdapter;
  worlds?: readonly WorldDefinition[];
  levels?: readonly LevelDefinition[];
  worldProgress?: WorldProgressState | null;
  activeCharacterId?: CharacterId;
  onStartLevel?: (level: LevelDefinition, response?: BridgeCommandResponse) => void;
  onPreviewWorld?: (level: LevelDefinition) => void;
  onBackToWorlds?: () => void;
  onBackToMainMenu?: () => void;
}

/**
 * Five-level campaign selector for a chosen TIME THIEF world.
 */
export function LevelSelect({
  worldId,
  uiAdapter,
  worlds = CAMPAIGN_WORLDS,
  levels = CAMPAIGN_LEVELS,
  worldProgress,
  activeCharacterId = DEFAULT_CHARACTER_ID,
  onStartLevel,
  onPreviewWorld,
  onBackToWorlds,
  onBackToMainMenu,
}: LevelSelectProps) {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusIsError, setStatusIsError] = useState(false);
  const [previewCandidate, setPreviewCandidate] = useState<LevelDefinition | null>(null);

  const liveProgress =
    worldProgress ??
    uiAdapter?.getSessionState()?.worldProgress ??
    uiAdapter?.exportSaveData()?.progression ??
    null;

  const effectiveProgress = liveProgress ?? createInitialWorldProgressBaseline();

  const world = worlds.find((w) => w.id === worldId) ?? worlds[0]!;
  const worldState = effectiveProgress.worlds[world.id];
  const isWorldLocked = worldState.status === 'LOCKED';

  const worldLevels = world.levelIds
    .map((id) => levels.find((lvl) => lvl.id === id))
    .filter((lvl): lvl is LevelDefinition => Boolean(lvl));

  const getLevelProgress = (level: LevelDefinition): LevelProgressRecord => {
    const existing = effectiveProgress.levels[level.id];
    if (existing) {
      return isWorldLocked ? { ...existing, status: 'LOCKED' } : existing;
    }
    return {
      levelId: level.id,
      levelNumber: level.levelNumber,
      worldId: level.worldId,
      status: isWorldLocked ? 'LOCKED' : level.levelNumber === 1 ? 'UNLOCKED' : 'LOCKED',
      stars: 0,
      bestRemainingEnergy: null,
      actionsTaken: null,
      bestCompletionMs: null,
      objectivesCompleted: 0,
      totalObjectives: level.objectives.length,
      collectiblesFound: [],
      completedAtMs: null,
    };
  };

  const handleStartLevel = (level: LevelDefinition) => {
    setStatusMessage(null);
    setStatusIsError(false);
    setPreviewCandidate(null);

    const record = getLevelProgress(level);
    if (record.status === 'LOCKED') {
      handleLockedAttempt(level);
      return;
    }

    if (uiAdapter) {
      const response = uiAdapter.startLevel(level.id, activeCharacterId);
      if (!response.ok) {
        setStatusIsError(true);
        setStatusMessage(response.error.message);
        setPreviewCandidate(level);
        return;
      }
      onStartLevel?.(level, response);
      return;
    }

    onStartLevel?.(level);
  };

  const handleLockedAttempt = (level: LevelDefinition) => {
    setStatusIsError(false);
    setPreviewCandidate(null);

    if (isWorldLocked) {
      setStatusMessage(
        `World ${world.worldNumber} (${world.name}) is locked. Complete the previous world to access Level ${level.levelNumber}.`,
      );
      return;
    }

    const previousLevel = levels.find((l) => l.levelNumber === level.levelNumber - 1);
    setStatusMessage(
      previousLevel
        ? `Level ${level.levelNumber} (${level.name}) is locked. Complete Level ${previousLevel.levelNumber} (${previousLevel.name}) to unlock it.`
        : `Level ${level.levelNumber} (${level.name}) is locked.`,
    );
  };

  return (
    <main
      className="dc-campaign-screen"
      aria-label={`World ${world.worldNumber} Level Selection`}
    >
      <div className="dc-campaign-screen__backdrop" aria-hidden="true" />

      <div className="dc-campaign-screen__container">
        <Panel tone="elevated" padding="md" accent="gold">
          <SectionHeading
            eyebrow={`World 0${world.worldNumber} · ${world.chronoFragmentName}`}
            title={world.name}
            subtitle={world.description}
            action={
              <div className="dc-campaign-nav-actions">
                {onBackToWorlds ? (
                  <Button variant="secondary" size="sm" onClick={onBackToWorlds}>
                    Back to Worlds
                  </Button>
                ) : null}
                {onBackToMainMenu ? (
                  <Button variant="ghost" size="sm" onClick={onBackToMainMenu}>
                    Main Menu
                  </Button>
                ) : null}
              </div>
            }
          />

          <div className="dc-campaign-summary">
            <ProgressIndicator
              label={`World ${world.worldNumber} Progress`}
              current={worldState.completedLevelCount}
              total={worldState.totalLevels}
              percentage={worldState.completionPercentage}
              accentColor={world.theme.primaryAccent}
            />
            <div className="dc-campaign-summary__chips">
              <LockBadge
                status={
                  worldState.status === 'COMPLETED'
                    ? 'completed'
                    : worldState.status === 'UNLOCKED'
                      ? 'unlocked'
                      : 'locked'
                }
              />
              <span className="dc-era-chip">
                Stars: {worldState.starsEarned}/{worldState.maxStars}
              </span>
              <span className="dc-era-chip">
                {world.chronoFragmentName}:{' '}
                {worldState.chronoFragmentCollected ? 'Recovered' : 'Unrecovered'}
              </span>
            </div>
          </div>

          {statusMessage ? (
            <div
              role={statusIsError ? 'alert' : 'status'}
              className={`dc-status-banner ${statusIsError ? 'dc-status-banner--error' : ''} dc-status-banner--with-action`.trim()}
              style={{ marginTop: '0.9rem' }}
            >
              <span>{statusMessage}</span>
              {statusIsError && previewCandidate && onPreviewWorld ? (
                <Button
                  variant="chrono"
                  size="sm"
                  onClick={() => onPreviewWorld(previewCandidate)}
                >
                  Open 3D World Preview
                </Button>
              ) : null}
            </div>
          ) : null}
        </Panel>

        <section className="dc-level-grid" aria-label={`Levels in ${world.name}`}>
          {worldLevels.map((level) => (
            <LevelCard
              key={level.id}
              level={level}
              progress={getLevelProgress(level)}
              worldTheme={world.theme}
              onStartLevel={handleStartLevel}
              onLockedAttempt={handleLockedAttempt}
            />
          ))}
        </section>
      </div>
    </main>
  );
}
