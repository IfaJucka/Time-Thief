import { useState } from 'react';
import type { BridgeCommandResponse, UIGameAdapter } from '../../bridge';
import {
  CHRONO_CORE_MAX_ENERGY,
  CHRONO_FRAGMENT_IDS,
  DARK_CHRONO_COLORS,
  TOTAL_LEVELS,
} from '../../shared';
import type {
  EndingId,
  LevelCompletionInfo,
  WorldProgressState,
} from '../../shared';
import { Button, Panel, ProgressIndicator, SectionHeading, StarRating } from '../components';

interface EndingNarrative {
  readonly headline: string;
  readonly epilogue: string;
  readonly accent: 'cyan' | 'purple' | 'gold';
}

const ENDING_NARRATIVES: Record<EndingId, EndingNarrative> = {
  RESTORE_TIME: {
    headline: 'ENDING A — TIME RESTORED',
    epilogue:
      'You return every stolen hour across 1920, 2026, and 2126 cleanly to its rightful century. The fractured valleys bloom, cities awaken peacefully, and the Chrono Core seals forever inside golden equilibrium.',
    accent: 'gold',
  },
  REWRITE_TIME: {
    headline: 'ENDING B — HISTORY REWRITTEN',
    epilogue:
      'Channeling the reunited Chrono Core, you forge a bold new convergence where the Lost Kingdom, Fallen City, Sunken Era, and Future Collapse endure together along an uncharted horizon.',
    accent: 'purple',
  },
  DESTROY_CORE: {
    headline: 'ENDING C — CORE DESTROYED',
    epilogue:
      'Choosing certainty over temptation, you shatter the Master Chrono Core into harmless starlight. Humanity steps forward on a single irreversible timeline—free from temporal manipulation forever.',
    accent: 'cyan',
  },
};

function formatElapsedTime(elapsedMs: number): string {
  const totalSeconds = Math.max(0, Math.round(elapsedMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export interface EndingScreenProps {
  selectedEnding: EndingId | null;
  completionInfo: LevelCompletionInfo | null;
  worldProgress?: WorldProgressState | null;
  uiAdapter?: UIGameAdapter;
  onReplayLevel?: (response?: BridgeCommandResponse) => void;
  onReturnToWorldSelect?: () => void;
  onReturnToMainMenu?: () => void;
}

/**
 * Grand Finale & Campaign Ending screen rendered after completing Level 25.
 */
export function EndingScreen({
  selectedEnding,
  completionInfo,
  worldProgress,
  uiAdapter,
  onReplayLevel,
  onReturnToWorldSelect,
  onReturnToMainMenu,
}: EndingScreenProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const endingId: EndingId = selectedEnding ?? completionInfo?.endingSelected ?? 'RESTORE_TIME';
  const narrative = ENDING_NARRATIVES[endingId];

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

  return (
    <main className="dc-completion-screen" aria-label={`TIME THIEF Ending — ${narrative.headline}`}>
      <div className="dc-completion-screen__container">
        <header className="dc-completion-hero">
          <div className="dc-eyebrow">Chrono Core Finale · Level 25 Completed</div>
          <h1 className="dc-display-title dc-completion-hero__title">
            {narrative.headline}
          </h1>
          <div className="dc-completion-hero__stars">
            <StarRating stars={completionInfo?.starsEarned ?? 3} />
          </div>
        </header>

        <Panel tone="elevated" padding="lg" accent={narrative.accent}>
          <SectionHeading
            eyebrow="Final Epilogue"
            title="The Fate of History"
            subtitle={narrative.epilogue}
          />

          <div style={{ marginTop: '1rem' }}>
            <ProgressIndicator
              label="Campaign Completed"
              current={worldProgress?.totalCompletedLevels ?? TOTAL_LEVELS}
              total={TOTAL_LEVELS}
              percentage={worldProgress?.overallCompletionPercentage ?? 100}
            />
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.5rem',
              marginTop: '1rem',
            }}
          >
            {CHRONO_FRAGMENT_IDS.map((fragId, idx) => (
              <span
                key={fragId}
                className="dc-era-chip"
                style={{
                  borderColor: DARK_CHRONO_COLORS.ANTIQUE_GOLD,
                }}
              >
                <span
                  className="dc-era-chip__dot"
                  style={{ backgroundColor: DARK_CHRONO_COLORS.CHRONO_CYAN }}
                  aria-hidden="true"
                />
                <span>Fragment #{idx + 1}</span>
              </span>
            ))}
          </div>
        </Panel>

        {completionInfo ? (
          <Panel tone="elevated" padding="md" accent="gold">
            <SectionHeading eyebrow="Final Run Telemetry" title="Chrono Core Summary" />
            <dl className="dc-completion-metrics" style={{ marginTop: '0.85rem' }}>
              <div className="dc-completion-metric">
                <dt>Remaining Energy</dt>
                <dd>
                  {completionInfo.energyRemaining} / {CHRONO_CORE_MAX_ENERGY}
                </dd>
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
          </Panel>
        ) : null}

        <Panel tone="elevated" padding="md">
          {errorMessage ? (
            <div role="alert" className="dc-status-banner dc-status-banner--error" style={{ marginBottom: '0.85rem' }}>
              {errorMessage}
            </div>
          ) : null}
          <div className="dc-completion-actions">
            <Button variant="chrono" size="md" onClick={handleReplay}>
              Replay Final Chapter
            </Button>
            {onReturnToWorldSelect ? (
              <Button variant="secondary" size="md" onClick={onReturnToWorldSelect}>
                World Atlas
              </Button>
            ) : null}
            {onReturnToMainMenu ? (
              <Button variant="primary" size="md" onClick={onReturnToMainMenu}>
                Return to Main Menu
              </Button>
            ) : null}
          </div>
        </Panel>
      </div>
    </main>
  );
}
