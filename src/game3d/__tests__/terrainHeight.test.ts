import { describe, expect, it } from 'vitest';
import { MVP_LEVEL_ID } from '../../shared';
import { createDevMockBridge } from '../dev/devMockBridge';
import {
  getLevel1TerrainHeight,
  sampleContinuousTerrainHeight,
  sampleTerrainNormal,
  sampleWalkableGroundHeight,
} from '../environment/kits/terrainHeight';
import { getLevelVisualDef } from '../levels';

describe('terrain height, continuous heightfield, and walkable grounding', () => {
  it('keeps the legacy Level 1 integer height helper compatible', () => {
    const flatPoints = [
      [-6, 0],
      [-5, -3],
      [-5, -2],
      [-3, 0],
      [-3, 0.6],
      [0, 0],
      [6, 0],
      [6, 0.8],
    ] as const;

    for (const [x, z] of flatPoints) {
      expect(getLevel1TerrainHeight(x, z)).toBe(0);
    }

    const height = getLevel1TerrainHeight(10, 8);
    expect(height).toBeGreaterThanOrEqual(0);
    expect(height).toBeLessThanOrEqual(2);
    expect(Number.isInteger(height)).toBe(true);
  });

  it('produces continuous valleys, riverbeds, flat object pads, and outer mountain rings', () => {
    const level1Def = getLevelVisualDef(MVP_LEVEL_ID);
    const ctx = {
      worldId: 'world-1' as const,
      bounds: level1Def.bounds,
      objectPositions: level1Def.objects.map((o) => o.position),
      terrainFeatures: level1Def.terrainFeatures,
      spawn: level1Def.spawn,
      levelOne: true,
    };

    // Spawn & object pads remain smoothly grounded near y = 0
    expect(Math.abs(sampleContinuousTerrainHeight(-6, 0, ctx))).toBeLessThan(0.05);
    expect(Math.abs(sampleContinuousTerrainHeight(6, 0, ctx))).toBeLessThan(0.05);

    // River channel carves below water level
    const riverBedY = sampleContinuousTerrainHeight(0, 5, ctx);
    expect(riverBedY).toBeLessThan(-0.5);

    // Outer perimeter rises into mountain ridges
    const mountainY = sampleContinuousTerrainHeight(34, 24, ctx);
    expect(mountainY).toBeGreaterThan(3.0);

    // Normal vector is normalized and points upward
    const [nx, ny, nz] = sampleTerrainNormal(-6, 0, ctx);
    expect(Math.hypot(nx, ny, nz)).toBeCloseTo(1, 3);
    expect(ny).toBeGreaterThan(0.8);
  });

  it('keeps walkable root bridge deck above water once FUTURE bridge opens', () => {
    const bridge = createDevMockBridge({ initialEra: 'PAST' });
    const level1Def = getLevelVisualDef(MVP_LEVEL_ID);

    // Before bridge grows: river center drops down to riverbed
    const preHeight = sampleWalkableGroundHeight(0, 0, bridge.getState()!.level, level1Def, 'PAST');
    expect(preHeight).toBeLessThan(-0.4);

    bridge.requestChronoAction({ action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' });
    bridge.requestChronoAction({ action: 'TRANSFER_TIME', targetObjectId: 'seed-plot', era: 'PAST' });
    bridge.requestTimelineChange('FUTURE');

    const bridgeDeckHeight = sampleWalkableGroundHeight(0, 0, bridge.getState()!.level, level1Def, 'FUTURE');
    expect(bridgeDeckHeight).toBeGreaterThan(0.1);
  });
});
