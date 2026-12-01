import type { StarRating as StarRatingValue } from '../../shared';
import { StarBadge } from './StarBadge';

export interface StarRatingProps {
  stars: StarRatingValue | number;
  maxStars?: number;
  showLabel?: boolean;
  className?: string;
}

/**
 * Displays 0-to-3 earned completion stars backed by `StarRating` from `src/shared/`.
 */
export function StarRating({
  stars,
  maxStars = 3,
  showLabel = true,
  className = '',
}: StarRatingProps) {
  return (
    <StarBadge
      stars={stars}
      maxStars={maxStars}
      showLabel={showLabel}
      className={className}
    />
  );
}
