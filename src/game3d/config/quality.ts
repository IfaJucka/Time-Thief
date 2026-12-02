export type QualityTier = 'low' | 'medium' | 'high';

export interface QualitySettings {
  textureSize: 16;
  shadowMapSize: 1024 | 2048;
  grassCount: number;
  treeCount: number;
  timePropCount: number;
  actionParticleCount: number;
  ambientParticleCount: number;
  enableExtras: boolean;
}

export const DEFAULT_QUALITY_TIER: QualityTier = 'medium';

export const QUALITY_SETTINGS: Record<QualityTier, QualitySettings> = {
  low: {
    textureSize: 16,
    shadowMapSize: 1024,
    grassCount: 250,
    treeCount: 4,
    timePropCount: 3,
    actionParticleCount: 96,
    ambientParticleCount: 32,
    enableExtras: false,
  },
  medium: {
    textureSize: 16,
    shadowMapSize: 2048,
    grassCount: 600,
    treeCount: 6,
    timePropCount: 5,
    actionParticleCount: 180,
    ambientParticleCount: 72,
    enableExtras: true,
  },
  high: {
    textureSize: 16,
    shadowMapSize: 2048,
    grassCount: 1200,
    treeCount: 8,
    timePropCount: 6,
    actionParticleCount: 240,
    ambientParticleCount: 100,
    enableExtras: true,
  },
};

export function getQualitySettings(tier: QualityTier): QualitySettings {
  return QUALITY_SETTINGS[tier];
}

export function nextQualityTier(tier: QualityTier): QualityTier {
  return tier === 'low' ? 'medium' : tier === 'medium' ? 'high' : 'low';
}
