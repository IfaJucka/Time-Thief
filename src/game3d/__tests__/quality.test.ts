import { describe, expect, it } from 'vitest';
import {
  DEFAULT_QUALITY_TIER,
  getQualitySettings,
  nextQualityTier,
  QUALITY_SETTINGS,
} from '../config/quality';
import { WORLD_ERA_VISUAL_CONFIGS } from '../config/worldConfigs';

describe('quality tiers and calibrated lighting', () => {
  it('provides valid PBR texture, anisotropy, IBL, shadow, and particle budgets for each tier', () => {
    for (const tier of ['low', 'medium', 'high'] as const) {
      const settings = getQualitySettings(tier);
      expect(settings.textureSize).toBeGreaterThanOrEqual(128);
      expect(settings.anisotropy).toBeGreaterThanOrEqual(1);
      expect(settings.envResolution).toBeGreaterThanOrEqual(64);
      expect(settings.shadowMapSize).toBeGreaterThanOrEqual(1024);
      expect(settings.grassCount).toBeGreaterThan(0);
      expect(settings.treeCount).toBeGreaterThan(0);
      expect(settings.timePropCount).toBeGreaterThan(0);
      expect(settings.actionParticleCount).toBeGreaterThan(0);
      expect(settings.ambientParticleCount).toBeGreaterThan(0);
    }

    expect(getQualitySettings('low').enableNormalMaps).toBe(false);
    expect(getQualitySettings('medium').enableNormalMaps).toBe(true);
    expect(getQualitySettings('high').textureSize).toBeGreaterThan(
      getQualitySettings('low').textureSize,
    );
    expect(QUALITY_SETTINGS[DEFAULT_QUALITY_TIER]).toBeDefined();
  });

  it('cycles low -> medium -> high -> low', () => {
    expect(nextQualityTier('low')).toBe('medium');
    expect(nextQualityTier('medium')).toBe('high');
    expect(nextQualityTier('high')).toBe('low');
  });

  it('uses physically calibrated exposure, key-to-ambient ratios, and distinct world eras', () => {
    for (const eras of Object.values(WORLD_ERA_VISUAL_CONFIGS)) {
      for (const visual of Object.values(eras)) {
        expect(visual.exposure).toBeGreaterThanOrEqual(0.9);
        expect(visual.exposure).toBeLessThanOrEqual(1.2);
        expect(visual.ambientIntensity).toBeLessThanOrEqual(0.35);
        expect(visual.directionalIntensity).toBeGreaterThan(visual.ambientIntensity * 5);
        expect(visual.envIntensity).toBeGreaterThan(0.5);
        expect(visual.fogFar).toBeGreaterThan(visual.fogNear);
      }

      // PAST, PRESENT, and FUTURE within each world remain visually distinct
      expect(eras.PAST.skyZenithColor).not.toBe(eras.FUTURE.skyZenithColor);
      expect(eras.PAST.directionalColor).not.toBe(eras.PRESENT.directionalColor);
    }
  });
});
