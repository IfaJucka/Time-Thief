import { describe, expect, it } from 'vitest';
import {
  DEFAULT_QUALITY_TIER,
  getQualitySettings,
  nextQualityTier,
  QUALITY_SETTINGS,
} from '../config/quality';

describe('quality tiers', () => {
  it('provides valid texture, shadow, grass, and particle budgets for each tier', () => {
    for (const tier of ['low', 'medium', 'high'] as const) {
      const settings = getQualitySettings(tier);
      expect(settings.textureSize).toBeGreaterThanOrEqual(256);
      expect(settings.shadowMapSize).toBeGreaterThanOrEqual(1024);
      expect(settings.grassCount).toBeGreaterThan(0);
      expect(settings.actionParticleCount).toBeGreaterThan(0);
      expect(settings.ambientParticleCount).toBeGreaterThan(0);
    }

    expect(QUALITY_SETTINGS[DEFAULT_QUALITY_TIER]).toBeDefined();
  });

  it('cycles low -> medium -> high -> low', () => {
    expect(nextQualityTier('low')).toBe('medium');
    expect(nextQualityTier('medium')).toBe('high');
    expect(nextQualityTier('high')).toBe('low');
  });
});
