import { useState } from 'react';
import type { BridgeCommandResponse, UIGameAdapter } from '../../bridge';
import {
  CHRONO_CORE_MAX_ENERGY,
  DARK_CHRONO_COLORS,
  DEFAULT_CHARACTER_ID,
  PLAYABLE_RELEASE_LEVEL_COUNT,
} from '../../shared';
import type {
  CharacterId,
  LevelCompletionInfo,
  TutorialState,
  WorldProgressState,
} from '../../shared';
import { Button, Panel, SectionHeading, StarRating } from '../components';
import { CAMPAIGN_LEVELS, CAMPAIGN_WORLDS } from '../data/campaignCatalog';

function formatElapsedTime(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.round(elapsedMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export interface LevelCompletionScreenProps {
  completionInfo: LevelCompletionInfo | null;
  worldProgress?: WorldProgressState | null;
  tutorial?: TutorialState | null;
  nextLevelId?: string | null;
  nextLevelLabel?: string;
  isWorldCompleted?: boolean;
  activeCharacterId?: CharacterId;
  uiAdapter?: UIGameAdapter;
  onContinueToNextLevel?: (nextLevelId: string, response?: BridgeCommandResponse) => void;
  onReplayLevel?: (response?: BridgeCommandResponse) => void;
  onReturnToLevelSelect?: () => void;
}

/**
 * DARK CHRONO Mission Completed & Timeline Impact Report screen.
 * Displays strictly verified `LevelCompletionInfo` and `WorldProgressState` values.
 */
export function LevelCompletionScreen({
  completionInfo,
  worldProgress,
  tutorial,
  nextLevelId,
  nextLevelLabel,
  isWorldCompleted = false,
  activeCharacterId = DEFAULT_CHARACTER_ID,
  uiAdapter,
  onContinueToNextLevel,
  onReplayLevel,
  onReturnToLevelSelect,
}: LevelCompletionScreenProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const completedCatalogLevel = completionInfo
    ? CAMPAIGN_LEVELS.find((lvl) => lvl.id === completionInfo.levelId) ?? null
    : null;
  const resolvedNextLevelId =
    nextLevelId !== undefined
      ? nextLevelId
      : completedCatalogLevel
        ? completedCatalogLevel.reward.unlocksNextLevelId
        : 'forgotten-gate';
  const nextCatalogLevel = resolvedNextLevelId
    ? CAMPAIGN_LEVELS.find((lvl) => lvl.id === resolvedNextLevelId) ?? null
    : null;
  const isEndOfPlayableRelease = Boolean(
    nextCatalogLevel && nextCatalogLevel.levelNumber > PLAYABLE_RELEASE_LEVEL_COUNT,
  );
  const unlockedWorldDef =
    completedCatalogLevel?.reward.unlocksWorldId
      ? CAMPAIGN_WORLDS.find((w) => w.id === completedCatalogLevel.reward.unlocksWorldId) ?? null
      : null;
  const resolvedNextLabel =
    nextLevelLabel ??
    (nextCatalogLevel
      ? `Continue to Level ${nextCatalogLevel.levelNumber} — ${nextCatalogLevel.name}`
      : 'Continue to Next Level');

  const effectiveProgress =
    worldProgress ??
    uiAdapter?.getSessionState()?.worldProgress ??
    uiAdapter?.exportSaveData()?.progression ??
    null;

  const isNextLevelUnlocked = Boolean(
    resolvedNextLevelId &&
      !isEndOfPlayableRelease &&
      effectiveProgress?.levels[resolvedNextLevelId] &&
      effectiveProgress.levels[resolvedNextLevelId].status !== 'LOCKED',
  );

  const highlightNextButton =
    tutorial?.highlightedUIControl === 'CONTINUE_TO_LEVEL_2';

  const handleContinueNext = () => {
    setErrorMessage(null);
    if (!resolvedNextLevelId || !isNextLevelUnlocked) {
      return;
    }
    if (uiAdapter) {
      const response = uiAdapter.startLevel(resolvedNextLevelId, activeCharacterId);
      if (!response.ok) {
        setErrorMessage(response.error.message);
        return;
      }
      onContinueToNextLevel?.(resolvedNextLevelId, response);
      return;
    }
    onContinueToNextLevel?.(resolvedNextLevelId);
  };

  const handleReplay = () => {
    setErrorMessage(null);
    if (uiAdapter) {
      const response = uiAdapter.restartLevel();
      if (!response.ok) {
        setErrorMessage(response.error.message);
        return;
      }
      onReplayLevel?.(response);
      return;
    }
    onReplayLevel?.();
  };

  if (!completionInfo) {
    return (
      <main
        className="dc-completion-screen"
        aria-label="Mission Completion Telemetry Unavailable"
      >
        <div className="dc-completion-screen__container">
          <Panel tone="elevated" padding="lg" accent="gold">
            <SectionHeading
              eyebrow="Mission Report"
              title="Completion Telemetry Unavailable"
              subtitle="Level completion data has not been recorded by the game engine yet."
            />
            <div className="dc-completion-actions" style={{ marginTop: '1rem' }}>
              {onReturnToLevelSelect ? (
                <Button variant="secondary" size="md" onClick={onReturnToLevelSelect}>
                  Return to Level Selection
                </Button>
              ) : null}
            </div>
          </Panel>
        </div>
      </main>
    );
  }

  return (
    <main
      className="dc-completion-screen"
      aria-label={`Mission Completed — ${completionInfo.levelTitle}`}
    >
      <div className="dc-completion-particles" aria-hidden="true">
        <span className="dc-completion-particle dc-completion-particle--1" />
        <span className="dc-completion-particle dc-completion-particle--2" />
        <span className="dc-completion-particle dc-completion-particle--3" />
        <span className="dc-completion-particle dc-completion-particle--4" />
      </div>

      <div className="dc-completion-screen__container">
        <header className="dc-completion-hero">
          <div className="dc-completion-crest" aria-hidden="true">
            <div className="dc-completion-crest__ring" />
            <svg viewBox="0 0 64 64" width="44" height="44">
              <circle cx="32" cy="32" r="24" fill="none" stroke="#D6A84F" strokeWidth="2" />
              <path
                d="M21 33 L29 41 L44 24"
                fill="none"
                stroke="#42D9D0"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div className="dc-eyebrow">
            {isWorldCompleted ? 'World Finale Complete · Chrono Fragment Recovered' : 'Chrono Anchor Synchronized'}
          </div>
          <h1 className="dc-display-title dc-completion-hero__title">
            {isWorldCompleted ? 'WORLD COMPLETED — ' : 'MISSION COMPLETED — '}
            {completionInfo.levelTitle.toUpperCase()}
          </h1>
          <div className="dc-completion-hero__stars">
            <StarRating stars={completionInfo.starsEarned ?? 0} />
          </div>
        </header>

        <div className="dc-completion-grid">
          <Panel tone="elevated" padding="md" accent="gold">
            <SectionHeading
              eyebrow="Chrono Core Telemetry"
              title="Performance Summary"
            />
            <dl className="dc-completion-metrics" style={{ marginTop: '0.85rem' }}>
              <div className="dc-completion-metric">
                <dt>Status</dt>
                <dd className="dc-completion-metric__good">Mission Cleared</dd>
              </div>
              <div className="dc-completion-metric">
                <dt>Remaining Energy</dt>
                <dd>
                  {completionInfo.energyRemaining} / {CHRONO_CORE_MAX_ENERGY}
                </dd>
              </div>
              <div className="dc-completion-metric">
                <dt>Energy Spent</dt>
                <dd>{completionInfo.energyUsed}</dd>
              </div>
              <div className="dc-completion-metric">
                <dt>Actions Taken</dt>
                <dd>{completionInfo.totalActions}</dd>
              </div>
              <div className="dc-completion-metric">
                <dt>Timeline Switches</dt>
                <dd>{completionInfo.timelineSwitches}</dd>
              </div>
              <div className="dc-completion-metric">
                <dt>Completion Time</dt>
                <dd>{formatElapsedTime(completionInfo.elapsedMs)}</dd>
              </div>
            </dl>

            {completionInfo.chronoFragmentAwarded ? (
              <div className="dc-status-banner" style={{ marginTop: '0.85rem' }}>
                Awarded {completionInfo.chronoFragmentAwarded.replace('-', ' ').toUpperCase()}
                {unlockedWorldDef ? ` · Unlocked World ${unlockedWorldDef.worldNumber}: ${unlockedWorldDef.name}` : '.'}
              </div>
            ) : null}
          </Panel>

          <Panel tone="elevated" padding="md" accent="cyan">
            <SectionHeading
              eyebrow="Causal Record"
              title="Timeline Impact Report"
            />

            {completionInfo.impactEntries.length > 0 ? (
              <ul className="dc-impact-list" style={{ marginTop: '0.85rem' }}>
                {completionInfo.impactEntries.map((entry, index) => (
                  <li
                    key={`${entry.era}-${index}`}
                    className="dc-impact-item"
                    style={{
                      borderLeftColor: DARK_CHRONO_COLORS.TIMELINE_ACCENTS[entry.era],
                    }}
                  >
                    <div className="dc-impact-item__top">
                      <span
                        className="dc-impact-item__era"
                        style={{ color: DARK_CHRONO_COLORS.TIMELINE_ACCENTS[entry.era] }}
                      >
                        {entry.era} · {entry.year}
                      </span>
                      <strong className="dc-impact-item__headline">{entry.headline}</strong>
                    </div>
                    <div className="dc-impact-item__diff">
                      <span className="dc-impact-item__before">Before: {entry.beforeState}</span>
                      <span className="dc-impact-item__arrow" aria-hidden="true">
                        →
                      </span>
                      <span className="dc-impact-item__after">After: {entry.afterState}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dc-subtitle" style={{ marginTop: '0.85rem' }}>
                No causal timeline impact entries recorded for this run.
              </p>
            )}
          </Panel>
        </div>

        <Panel tone="elevated" padding="md">
          {errorMessage ? (
            <div
              role="alert"
              className="dc-status-banner dc-status-banner--error"
              style={{ marginBottom: '0.85rem' }}
            >
              {errorMessage}
            </div>
          ) : null}

          <div className="dc-completion-actions">
            {isEndOfPlayableRelease ? (
              <div className="dc-status-banner" style={{ flex: '1 1 100%' }}>
                Episode I Mystery Complete — The transmission points deeper into Substation Zero (Levels 7–25 remain locked for the upcoming chapter release).
              </div>
            ) : null}

            {resolvedNextLevelId && !isEndOfPlayableRelease ? (
              <Button
                variant="primary"
                size="lg"
                disabled={!isNextLevelUnlocked}
                title={
                  isNextLevelUnlocked
                    ? `Launch ${resolvedNextLevelId}`
                    : 'Next level unlocks once progression state confirms completion'
                }
                className={highlightNextButton ? 'dc-tutorial-highlight' : ''}
                onClick={handleContinueNext}
              >
                {isNextLevelUnlocked ? resolvedNextLabel : 'Next Level Locked'}
              </Button>
            ) : null}

            <Button variant="chrono" size="md" onClick={handleReplay}>
              Replay Level
            </Button>

            {onReturnToLevelSelect ? (
              <Button variant="secondary" size="md" onClick={onReturnToLevelSelect}>
                Return to Level Selection
              </Button>
            ) : null}
          </div>
        </Panel>
      </div>
    </main>
  );
}
