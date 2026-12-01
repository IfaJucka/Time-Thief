import type { StarRating } from '../../shared';

export interface StarBadgeProps {
  stars: StarRating | number;
  maxStars?: number;
  showLabel?: boolean;
  className?: string;
}

/**
 * Displays earned star progress (0 to 3 stars by default) using DARK CHRONO gold highlights.
 */
export function StarBadge({
  stars,
  maxStars = 3,
  showLabel = true,
  className = '',
}: StarBadgeProps) {
  const clamped = Math.max(0, Math.min(maxStars, Math.round(stars)));

  return (
    <span
      className={`dc-star-badge ${className}`.trim()}
      aria-label={`${clamped} of ${maxStars} stars earned`}
    >
      {Array.from({ length: maxStars }, (_, index) => {
        const filled = index < clamped;
        return (
          <svg
            key={index}
            width="15"
            height="15"
            viewBox="0 0 24 24"
            aria-hidden="true"
            className={`dc-star-icon ${filled ? 'dc-star-icon--filled' : ''}`.trim()}
            fill="currentColor"
          >
            <path d="M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.3l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z" />
          </svg>
        );
      })}
      {showLabel ? (
        <span className="dc-star-label">
          {clamped}/{maxStars}
        </span>
      ) : null}
    </span>
  );
}
