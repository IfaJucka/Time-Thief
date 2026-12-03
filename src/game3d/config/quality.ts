import type { GameSettingsData } from '../../shared';

export type GraphicsQualitySetting = GameSettingsData['graphicsQuality'];

export type QualityTier = 'low' | 'medium' | 'high';

export interface QualitySettings {
  textureSize: 16;
  shadowMapSize: 1024 | 2048;
  dprRange: readonly [number, number];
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
    dprRange: [1, 1],
    grassCount: 250,
    treeCount: 4,
    timePropCount: 3,
    actionParticleCount: 96,
    ambientParticleCount: 32,
    enableExtras: false,
  },
  medium: {
    textureSize: 16,
    shadowMapSize: 1024,
    dprRange: [1, 1.25],
    grassCount: 500,
    treeCount: 6,
    timePropCount: 5,
    actionParticleCount: 160,
    ambientParticleCount: 64,
    enableExtras: true,
  },
  high: {
    textureSize: 16,
    shadowMapSize: 2048,
    dprRange: [1, 1.5],
    grassCount: 1000,
    treeCount: 8,
    timePropCount: 6,
    actionParticleCount: 220,
    ambientParticleCount: 96,
    enableExtras: true,
  },
};

export function getQualitySettings(tier: QualityTier): QualitySettings {
  return QUALITY_SETTINGS[tier];
}

export function nextQualityTier(tier: QualityTier): QualityTier {
  return tier === 'low' ? 'medium' : tier === 'medium' ? 'high' : 'low';
}

export function mapGraphicsQualityToTier(
  graphicsQuality?: GraphicsQualitySetting,
): QualityTier {
  switch (graphicsQuality) {
    case 'LOW':
      return 'low';
    case 'HIGH':
      return 'high';
    case 'MEDIUM':
    default:
      return DEFAULT_QUALITY_TIER;
  }
}

export function detectDefaultQualityTier(): QualityTier {
  if (typeof navigator === 'undefined') {
    return DEFAULT_QUALITY_TIER;
  }
  const cores = navigator.hardwareConcurrency ?? 8;
  const memoryGb =
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (cores <= 4 || memoryGb <= 4) {
    return 'low';
  }
  return DEFAULT_QUALITY_TIER;
}
