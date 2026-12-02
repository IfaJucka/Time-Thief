export type LockBadgeStatus = 'locked' | 'unlocked' | 'completed';

export interface LockBadgeProps {
  status: LockBadgeStatus;
  label?: string;
  className?: string;
}

const DEFAULT_LABELS: Record<LockBadgeStatus, string> = {
  locked: 'Locked',
  unlocked: 'Unlocked',
  completed: 'Completed',
};

/**
 * Displays progression lock or completion state for worlds and levels.
 */
export function LockBadge({
  status,
  label,
  className = '',
}: LockBadgeProps) {
  const statusClass =
    status === 'unlocked'
      ? 'dc-lock-badge--unlocked'
      : status === 'completed'
        ? 'dc-lock-badge--completed'
        : '';

  const text = label ?? DEFAULT_LABELS[status];

  return (
    <span className={`dc-lock-badge ${statusClass} ${className}`.trim()}>
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {status === 'locked' ? (
          <>
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </>
        ) : status === 'completed' ? (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="m8.5 12.2 2.4 2.4 4.8-5.1" />
          </>
        ) : (
          <>
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 7.4-2.1" />
          </>
        )}
      </svg>
      <span>{text}</span>
    </span>
  );
}
