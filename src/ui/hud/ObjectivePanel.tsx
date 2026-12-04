import type { GameSessionState } from '../../shared';
import { CAMPAIGN_LEVELS } from '../data/campaignCatalog';

export interface ObjectivePanelProps {
  sessionState: GameSessionState | null;
  dimmed?: boolean;
  compact?: boolean;
  className?: string;
}

/**
 * Displays active level mission title and live puzzle objectives from `GameSessionState`.
 */
export function ObjectivePanel({
  sessionState,
  dimmed = false,
  compact = false,
  className = '',
}: ObjectivePanelProps) {
  if (!sessionState) {
    return (
      <section
        className={`dc-hud-panel dc-objective-panel ${compact ? 'dc-objective-panel--compact' : ''} ${dimmed ? 'dc-tutorial-dimmed' : ''} ${className}`.trim()}
        aria-label="Current Objective"
      >
        <div className="dc-eyebrow">Mission Telemetry</div>
        <h2 className="dc-objective-panel__title">Logic Engine Offline</h2>
        <p className="dc-objective-panel__desc">
          Attach GameEnginePort to receive live level objectives and progression updates.
        </p>
      </section>
    );
  }

  const { level } = sessionState;
  const objectives = level.puzzle.objectives;
  const activeObjective =
    objectives.find((objective) => !objective.completed) ?? objectives[objectives.length - 1] ?? null;
  const completedCount = objectives.filter((objective) => objective.completed).length;
  const missionBrief =
    CAMPAIGN_LEVELS.find((item) => item.id === level.levelId)?.description ?? null;

  return (
    <section
      className={`dc-hud-panel dc-objective-panel ${compact ? 'dc-objective-panel--compact' : ''} ${dimmed ? 'dc-tutorial-dimmed' : ''} ${className}`.trim()}
      aria-label="Current Objective"
    >
      <div className="dc-objective-panel__header">
        <span className="dc-eyebrow">
          Level {level.levelNumber} · {level.title}
        </span>
        <span className="dc-objective-panel__count">
          {level.puzzle.status === 'SOLVED'
            ? 'Solved'
            : `${completedCount}/${objectives.length}`}
        </span>
      </div>

      <h2 className="dc-objective-panel__title">
        {level.puzzle.status === 'SOLVED'
          ? 'Chrono Anchor Synchronized'
          : activeObjective
            ? activeObjective.description
            : 'Explore Across Timelines'}
      </h2>

      {!compact && missionBrief ? (
        <p className="dc-objective-panel__desc" style={{ marginTop: '0.35rem', marginBottom: '0.35rem' }}>
          {missionBrief}
        </p>
      ) : null}

      {!compact && objectives.length > 0 ? (
        <ul className="dc-objective-list" aria-label="Objective Checklist">
          {objectives.map((objective) => (
            <li
              key={objective.id}
              className={`dc-objective-list__item ${objective.completed ? 'dc-objective-list__item--done' : ''}`.trim()}
            >
              <span className="dc-objective-list__mark" aria-hidden="true">
                {objective.completed ? '✓' : '○'}
              </span>
              <span>{objective.description}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {level.puzzle.futureRouteReady && level.puzzle.status !== 'SOLVED' ? (
        <div className="dc-objective-panel__ready">
          Future route stabilized — activate the Chrono Anchor in 2126.
        </div>
      ) : null}
    </section>
  );
}
