import type { KeyboardEvent, ReactNode } from 'react';
import { Panel } from './Panel';
import type { PanelAccent, PanelPadding } from './Panel';

export interface CardProps {
  title?: string;
  subtitle?: string;
  accent?: PanelAccent;
  padding?: PanelPadding;
  interactive?: boolean;
  selected?: boolean;
  locked?: boolean;
  headerRight?: ReactNode;
  footer?: ReactNode;
  onSelect?: () => void;
  className?: string;
  children?: ReactNode;
}

/**
 * Reusable DARK CHRONO card container for worlds, levels, settings, and status summaries.
 */
export function Card({
  title,
  subtitle,
  accent = 'none',
  padding = 'md',
  interactive = false,
  selected = false,
  locked = false,
  headerRight,
  footer,
  onSelect,
  className = '',
  children,
}: CardProps) {
  const isClickable = interactive && !locked && Boolean(onSelect);

  const classes = [
    'dc-card',
    isClickable ? 'dc-card--interactive' : '',
    selected ? 'dc-card--selected' : '',
    locked ? 'dc-card--locked' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!isClickable || !onSelect) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect();
    }
  };

  return (
    <Panel
      tone="elevated"
      padding={padding}
      accent={accent}
      className={classes}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      aria-pressed={isClickable ? selected : undefined}
      aria-disabled={locked || undefined}
      onClick={isClickable ? onSelect : undefined}
      onKeyDown={isClickable ? handleKeyDown : undefined}
    >
      {title || subtitle || headerRight ? (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '0.75rem',
            marginBottom: children || footer ? '0.75rem' : 0,
          }}
        >
          <div>
            {title ? <div className="dc-heading" style={{ fontSize: '1rem' }}>{title}</div> : null}
            {subtitle ? <p className="dc-subtitle" style={{ marginTop: '0.2rem' }}>{subtitle}</p> : null}
          </div>
          {headerRight ? <div>{headerRight}</div> : null}
        </div>
      ) : null}

      {children ? <div>{children}</div> : null}

      {footer ? (
        <div
          style={{
            marginTop: '0.85rem',
            paddingTop: '0.75rem',
            borderTop: '1px solid var(--dc-border-subtle)',
          }}
        >
          {footer}
        </div>
      ) : null}
    </Panel>
  );
}
