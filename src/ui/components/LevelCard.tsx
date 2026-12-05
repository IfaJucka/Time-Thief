import type { CSSProperties, KeyboardEvent } from 'react';
import {
  DARK_CHRONO_COLORS,
  MVP_LEVEL_ID,
  PLAYABLE_RELEASE_LEVEL_COUNT,
  TIMELINE_YEARS,
} from '../../shared';
import type {
  LevelDefinition,
  LevelDifficulty,
  LevelProgressRecord,
  TimelineEra,
  WorldTheme,
} from '../../shared';
import { Button } from './Button';
import { LockBadge } from './LockBadge';
import type { LockBadgeStatus } from './LockBadge';
import { StarRating } from './StarRating';

const DIFFICULTY_LABELS: Record<LevelDifficulty, string> = {
  TUTORIAL: 'Beginner',
  EASY: 'Easy',
  MEDIUM: 'Medium',
  MEDIUM_HARD: 'Medium-Hard',
  HARD: 'Hard',
  VERY_HARD: 'Very Hard',
  EXTREME: 'Extreme',
  FINAL: 'Final Challenge',
};

const ERA_LABELS: Record<TimelineEra, string> = {
  PAST: 'Past',
  PRESENT: 'Present',
  FUTURE: 'Future',
};

function formatBestTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export interface LevelCardProps {
  level: LevelDefinition;
  progress: LevelProgressRecord;
  worldTheme: WorldTheme;
  onStartLevel?: (level: LevelDefinition) => void;
  onLockedAttempt?: (level: LevelDefinition) => void;
}

/**
 * Interactive card displaying level metadata, difficulty, lock/completion state, and earned stars.
 */
export function LevelCard({
  level,
  progress,
  worldTheme,
  onStartLevel,
  onLockedAttempt,
}: LevelCardProps) {
  const isBeyondReleaseScope = level.levelNumber > PLAYABLE_RELEASE_LEVEL_COUNT;
  const isLocked = isBeyondReleaseScope || progress.status === 'LOCKED';
  const isCompleted = !isBeyondReleaseScope && progress.status === 'COMPLETED';
  const isFeaturedTutorial =
    level.id === MVP_LEVEL_ID || level.difficulty === 'TUTORIAL';

  const lockStatus: LockBadgeStatus = isCompleted
    ? 'completed'
    : !isLocked
      ? 'unlocked'
      : 'locked';

  const eraAccent = DARK_CHRONO_COLORS.TIMELINE_ACCENTS[level.startingTimeline];
  const cardStyle = {
    '--dc-level-accent': isFeaturedTutorial
      ? DARK_CHRONO_COLORS.ANTIQUE_GOLD
      : worldTheme.primaryAccent,
    '--dc-level-secondary': worldTheme.secondaryAccent,
    '--dc-level-era': eraAccent,
  } as CSSProperties;

  const displayTitle = isFeaturedTutorial ? level.name.toUpperCase() : level.name;

  const handleLockedKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!isLocked || event.target !== event.currentTarget) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onLockedAttempt?.(level);
    }
  };

  return (
    <article
      className={[
        'dc-level-card',
        isFeaturedTutorial ? 'dc-level-card--featured' : '',
        isLocked ? 'dc-level-card--locked' : 'dc-level-card--unlocked',
      ]
        .filter(Boolean)
        .join(' ')}
      style={cardStyle}
      tabIndex={isLocked ? 0 : undefined}
      onClick={isLocked ? () => onLockedAttempt?.(level) : undefined}
      onKeyDown={handleLockedKeyDown}
      aria-label={`Level ${level.levelNumber}: ${level.name}, ${progress.status.toLowerCase()}`}
    >
      <div className="dc-level-card__artwork">
        <svg viewBox="0 0 280 92" className="dc-level-card__svg" aria-hidden="true">
          <circle cx="228" cy="30" r="22" fill={eraAccent} fillOpacity="0.22" />
          <path
            d="M0 78 L52 46 L96 72 L154 38 L210 68 L280 42 L280 92 L0 92 Z"
            fill={worldTheme.secondaryAccent}
            fillOpacity="0.28"
          />
          <path
            d="M0 84 Q72 64 140 82 T280 76"
            stroke={isFeaturedTutorial ? DARK_CHRONO_COLORS.ANTIQUE_GOLD : worldTheme.primaryAccent}
            strokeWidth="2"
            fill="none"
          />
        </svg>

        <div className="dc-level-card__art-badges">
          <span className="dc-level-card__number">
            Level {level.levelNumber.toString().padStart(2, '0')}
          </span>
          <LockBadge status={lockStatus} />
        </div>

        <span className="dc-level-card__era-tag">
          <span
            className="dc-era-chip__dot"
            style={{ backgroundColor: eraAccent }}
            aria-hidden="true"
          />
          Start: {ERA_LABELS[level.startingTimeline]} · {TIMELINE_YEARS[level.startingTimeline]}
        </span>
      </div>

      <div className="dc-level-card__body">
        <div className="dc-level-card__chips">
          <span className="dc-difficulty-chip">
            Difficulty: {DIFFICULTY_LABELS[level.difficulty]}
          </span>
          {isFeaturedTutorial ? (
            <span className="dc-tutorial-chip">Chrono Guide Tutorial · 9 Steps</span>
          ) : null}
        </div>

        <h3 className="dc-heading dc-level-card__title">{displayTitle}</h3>
        <p className="dc-level-card__desc">{level.description}</p>

        <div className="dc-level-card__progress-row">
          <StarRating stars={progress.stars} />
          <span className="dc-level-card__record">
            {isCompleted && progress.bestRemainingEnergy !== null
              ? `Best Energy: ${progress.bestRemainingEnergy}/${level.maxEnergy}`
              : isCompleted
                ? 'Cleared'
                : 'No completion record yet'}
          </span>
        </div>

        {isCompleted &&
        (progress.bestCompletionMs !== null || progress.actionsTaken !== null) ? (
          <div className="dc-level-card__metrics">
            {progress.bestCompletionMs !== null ? (
              <span>Best Time: {formatBestTime(progress.bestCompletionMs)}</span>
            ) : null}
            {progress.actionsTaken !== null ? (
              <span>Actions: {progress.actionsTaken}</span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="dc-level-card__footer">
        <Button
          variant={isLocked ? 'secondary' : isFeaturedTutorial ? 'primary' : 'chrono'}
          size="md"
          fullWidth
          disabled={isLocked}
          onClick={() => {
            if (isLocked) {
              onLockedAttempt?.(level);
              return;
            }
            onStartLevel?.(level);
          }}
        >
          {isBeyondReleaseScope
            ? 'Locked · Future Chapter'
            : isLocked
              ? 'Locked'
              : isCompleted
                ? 'Replay Level'
                : 'Start Level'}
        </Button>
      </div>
    </article>
  );
}
