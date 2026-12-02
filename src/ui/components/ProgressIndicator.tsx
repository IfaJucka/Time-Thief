export interface ProgressIndicatorProps {
  label: string;
  current: number;
  total: number;
  percentage?: number;
  accentColor?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Accessible progress bar displaying completion count and percentage from shared progression state.
 */
export function ProgressIndicator({
  label,
  current,
  total,
  percentage,
  accentColor,
  compact = false,
  className = '',
}: ProgressIndicatorProps) {
  const safeTotal = Math.max(1, total);
  const clampedCurrent = Math.max(0, Math.min(safeTotal, current));
  const computedPercent =
    typeof percentage === 'number'
      ? Math.max(0, Math.min(100, Math.round(percentage)))
      : Math.round((clampedCurrent / safeTotal) * 100);

  return (
    <div
      className={`dc-progress ${compact ? 'dc-progress--compact' : ''} ${className}`.trim()}
    >
      <div className="dc-progress__header">
        <span className="dc-progress__label">{label}</span>
        <span className="dc-progress__stats">
          {clampedCurrent}/{safeTotal} · {computedPercent}%
        </span>
      </div>
      <div
        className="dc-progress__track"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={computedPercent}
      >
        <div
          className="dc-progress__fill"
          style={{
            width: `${computedPercent}%`,
            background: accentColor
              ? `linear-gradient(90deg, ${accentColor}, var(--dc-cyan))`
              : undefined,
          }}
        />
      </div>
    </div>
  );
}
