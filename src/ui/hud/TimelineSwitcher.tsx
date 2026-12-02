import type { CSSProperties } from 'react';
import {
  DARK_CHRONO_COLORS,
  TIMELINE_ERA_ORDER,
  TIMELINE_SWITCH_COST,
  TIMELINE_YEARS,
} from '../../shared';
import type { TimelineEra } from '../../shared';

const ERA_LABELS: Record<TimelineEra, string> = {
  PAST: 'PAST',
  PRESENT: 'PRESENT',
  FUTURE: 'FUTURE',
};

const ERA_SHORTCUTS: Record<TimelineEra, string> = {
  PAST: '1',
  PRESENT: '2',
  FUTURE: '3',
};

export interface TimelineSwitcherProps {
  activeEra: TimelineEra | null;
  unlockedEras?: readonly TimelineEra[];
  highlightedEra?: TimelineEra | null;
  dimUnrelated?: boolean;
  disabled?: boolean;
  pending?: boolean;
  onSelectEra: (era: TimelineEra) => void;
  className?: string;
}

/**
 * Interactive 3-era temporal selector (1: Past 1920, 2: Present 2026, 3: Future 2126).
 * Strictly reflects `activeEra` from GameSessionState without optimistic switches.
 */
export function TimelineSwitcher({
  activeEra,
  unlockedEras = TIMELINE_ERA_ORDER,
  highlightedEra = null,
  dimUnrelated = false,
  disabled = false,
  pending = false,
  onSelectEra,
  className = '',
}: TimelineSwitcherProps) {
  const dimContainer = dimUnrelated && highlightedEra === null;

  return (
    <section
      className={`dc-hud-panel dc-timeline-switcher ${dimContainer ? 'dc-tutorial-dimmed' : ''} ${className}`.trim()}
      aria-label="Timeline Switcher"
    >
      <div className="dc-timeline-switcher__header">
        <span className="dc-eyebrow">Timeline Shift</span>
        <span className="dc-timeline-switcher__cost">
          {TIMELINE_SWITCH_COST} Energy
        </span>
      </div>

      <div className="dc-timeline-switcher__buttons" role="group" aria-label="Playable Timelines">
        {TIMELINE_ERA_ORDER.map((era) => {
          const isActive = activeEra === era;
          const isEraUnlocked = unlockedEras.includes(era);
          const isHighlighted = highlightedEra === era;
          const isButtonDimmed = dimUnrelated && highlightedEra !== null && !isHighlighted;
          const isButtonDisabled = disabled || pending || !isEraUnlocked;
          const accent = DARK_CHRONO_COLORS.TIMELINE_ACCENTS[era];

          const style = {
            '--dc-era-accent': accent,
          } as CSSProperties;

          return (
            <button
              key={era}
              type="button"
              className={[
                'dc-era-btn',
                isActive ? 'dc-era-btn--active' : '',
                !isEraUnlocked ? 'dc-era-btn--locked' : '',
                isHighlighted ? 'dc-tutorial-highlight' : '',
                isButtonDimmed ? 'dc-tutorial-dimmed' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={style}
              disabled={isButtonDisabled}
              aria-pressed={isActive}
              aria-label={`${ERA_LABELS[era]} ${TIMELINE_YEARS[era]} (Shortcut ${ERA_SHORTCUTS[era]})${isActive ? ', active' : ''}`}
              onClick={() => onSelectEra(era)}
            >
              <span className="dc-era-btn__dot" aria-hidden="true" />
              <span className="dc-era-btn__text">
                <span className="dc-era-btn__label">{ERA_LABELS[era]}</span>
                <span className="dc-era-btn__year">{TIMELINE_YEARS[era]}</span>
              </span>
              <kbd className="dc-hud-kbd">{ERA_SHORTCUTS[era]}</kbd>
            </button>
          );
        })}
      </div>
    </section>
  );
}
