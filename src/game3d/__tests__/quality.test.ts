import { describe, expect, it } from 'vitest';
import {
  DEFAULT_QUALITY_TIER,
  getQualitySettings,
  nextQualityTier,
  QUALITY_SETTINGS,
} from '../config/quality';
import { WORLD_ERA_VISUAL_CONFIGS } from '../config/worldConfigs';

function luminance(hex: string): number {
  const channels = [16, 8, 0].map((shift) => {
    const channel = (Number.parseInt(hex.slice(1), 16) >> shift) & 255;
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722;
}

describe('quality tiers', () => {
  it('provides valid texture, shadow, grass, and particle budgets for each tier', () => {
    for (const tier of ['low', 'medium', 'high'] as const) {
      const settings = getQualitySettings(tier);
      expect(settings.textureSize).toBe(16);
      expect(settings.shadowMapSize).toBeGreaterThanOrEqual(1024);
      expect(settings.grassCount).toBeGreaterThan(0);
      expect(settings.treeCount).toBeGreaterThan(0);
      expect(settings.timePropCount).toBeGreaterThan(0);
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

  it('keeps sky, ground, and ambient colors bright in every world and era', () => {
    for (const eras of Object.values(WORLD_ERA_VISUAL_CONFIGS)) {
      for (const visual of Object.values(eras)) {
        expect(luminance(visual.skyZenithColor)).toBeGreaterThan(0.3);
        expect(luminance(visual.groundColor)).toBeGreaterThan(0.18);
        expect(luminance(visual.ambientColor)).toBeGreaterThan(0.75);
      }
    }
  });
});
