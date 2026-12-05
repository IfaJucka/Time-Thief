import { describe, expect, it } from 'vitest';
import { AudioManager } from '../audio/AudioManager';
import { clampZoomDistance } from '../camera/ThirdPersonCamera';
import { getPostProcessingPreset } from '../effects/PostProcessingPipeline';
import { TIMELINE_ERA_ORDER, WORLD_IDS } from '../../shared';

describe('Phase E, F2 & G 3D systems', () => {
  it('configures quality-aware post-processing (OFF on LOW, subtle HDR bloom on MEDIUM/HIGH)', () => {
    const low = getPostProcessingPreset('low');
    const med = getPostProcessingPreset('medium');
    const high = getPostProcessingPreset('high');

    expect(low.enabled).toBe(false);
    expect(low.bloomStrength).toBe(0);

    expect(med.enabled).toBe(true);
    expect(med.bloomThreshold).toBeGreaterThanOrEqual(0.88);
    expect(med.bloomStrength).toBeLessThanOrEqual(0.25);

    expect(high.enabled).toBe(true);
    expect(high.msaaSamples).toBe(4);
    expect(high.bloomThreshold).toBeGreaterThanOrEqual(0.85);
    expect(high.bloomStrength).toBeGreaterThan(med.bloomStrength);
  });

  it('normalizes wheel zoom deltaMode and clamps aggressive zoom impulses safely', () => {
    // Huge aggressive scroll-in tick cannot jump more than 0.5m in a single tick
    const steppedIn = clampZoomDistance(6.8, -5000, 0, 3.8, 14);
    expect(steppedIn).toBeCloseTo(6.3, 4);

    // Line-mode vs pixel-mode stays smooth and bounded
    const lineStep = clampZoomDistance(6.8, -3, 1, 3.8, 14);
    expect(lineStep).toBeLessThan(6.8);
    expect(lineStep).toBeGreaterThanOrEqual(6.3);

    // Never clips inside minimum radius or exceeds maxDistance
    expect(clampZoomDistance(3.8, -500, 0, 3.8, 14)).toBe(3.8);
    expect(clampZoomDistance(14.0, 500, 0, 3.8, 14)).toBe(14.0);
  });

  it('tracks world/era atmosphere, mute/volume controls, footsteps, and events safely in AudioManager', () => {
    const audio = new AudioManager();
    audio.setSettings({ soundVolume: 0.75, musicVolume: 0.55, muted: false });

    for (const worldId of WORLD_IDS) {
      for (const era of TIMELINE_ERA_ORDER) {
        audio.updateAtmosphere(worldId, era, true);
        const snap = audio.getSnapshot();
        expect(snap.activeWorldId).toBe(worldId);
        expect(snap.activeEra).toBe(era);
        expect(snap.isPlaying).toBe(true);
      }
    }

    audio.playFootstep('grass', false);
    expect(audio.getSnapshot().lastSfx).toBe('footstep:grass');
    audio.playFootstep('metal', true);
    expect(audio.getSnapshot().lastSfx).toBe('footstep:metal');

    audio.handleGameEvent({
      type: 'TIMELINE_CHANGED',
      metadata: { id: 'ev-1', sequence: 1, timestampMs: 100 },
      transition: {
        fromEra: 'PAST',
        toEra: 'FUTURE',
        fromYear: 1920,
        toYear: 2126,
        energyCost: 0,
        timestampMs: 100,
      },
    });
    expect(audio.getSnapshot().lastSfx).toBe('timeline:FUTURE');

    audio.setSettings({ soundVolume: 0.75, musicVolume: 0.55, muted: true });
    expect(audio.getSnapshot().muted).toBe(true);
    audio.dispose();
  });
});
