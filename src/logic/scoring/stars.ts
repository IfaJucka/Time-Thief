/**
 * Pure TypeScript star-rating calculator driven strictly by LevelDefinition.starThresholds.
 * Extracted into scoring/ to keep PuzzleValidator and ImpactReportGenerator decoupled.
 */

import type { LevelDefinition, StarRating } from '../../shared';

/**
 * Computes 1-to-3 StarRating strictly from the level's own `starThresholds`.
 */
export function computeStarRating(
  energyRemaining: number,
  level: LevelDefinition,
): StarRating {
  if (energyRemaining >= level.starThresholds.threeStarMinEnergy) {
    return 3;
  }
  if (energyRemaining >= level.starThresholds.twoStarMinEnergy) {
    return 2;
  }
  return 1;
}
