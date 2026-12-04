import { memo } from 'react';
import type { LevelState, TimelineEra } from '../../../shared';
import type { LevelVisualBounds, LevelTerrainFeature } from '../../levels';
import type { EraVisualConfig } from '../../config/worldConfigs';
import type { QualityTier } from '../../config/quality';
import { ContinuousTerrain } from './ContinuousTerrain';

export function getGeneralTerrainHeight(
  x: number,
  z: number,
  objects: readonly { x: number; y: number; z: number }[],
): number {
  if (Math.abs(z) <= 2.5 || objects.some((position) => Math.hypot(position.x - x, position.z - z) < 1.75)) {
    return 0;
  }
  const noise = (Math.sin(x * 0.12 + z * 0.06) + Math.cos(z * 0.14 - x * 0.04) + 2) / 4;
  return noise * 1.4;
}

/**
 * Compatibility wrapper forwarding terrain rendering to ContinuousTerrain.
 */
export const VoxelTerrain = memo(function VoxelTerrain({
  bounds,
  level,
  visualConfig,
  quality,
  era,
  terrainFeatures,
  levelOne = false,
}: {
  bounds: LevelVisualBounds;
  level: LevelState;
  visualConfig: EraVisualConfig;
  quality: QualityTier;
  riverCenterX?: number;
  riverWidth?: number;
  era?: TimelineEra;
  terrainFeatures?: readonly LevelTerrainFeature[];
  levelOne?: boolean;
}) {
  return (
    <ContinuousTerrain
      bounds={bounds}
      level={level}
      visualConfig={visualConfig}
      quality={quality}
      era={era}
      terrainFeatures={terrainFeatures}
      levelOne={levelOne}
    />
  );
});
