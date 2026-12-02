export type QualityTier = 'low' | 'medium' | 'high';

export interface QualitySettings {
  textureSize: 256 | 512 | 1024;
  shadowMapSize: 1024 | 2048 | 4096;
  grassCount: number;
  actionParticleCount: number;
  ambientParticleCount: number;
  enableExtras: boolean;
}

export const DEFAULT_QUALITY_TIER: QualityTier = 'medium';

export const QUALITY_SETTINGS: Record<QualityTier, QualitySettings> = {
  low: {
    textureSize: 256,
    shadowMapSize: 1024,
    grassCount: 250,
    actionParticleCount: 96,
    ambientParticleCount: 32,
    enableExtras: false,
  },
  medium: {
    textureSize: 512,
    shadowMapSize: 2048,
    grassCount: 600,
    actionParticleCount: 180,
    ambientParticleCount: 72,
    enableExtras: true,
  },
  high: {
    textureSize: 1024,
    shadowMapSize: 4096,
    grassCount: 1200,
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
