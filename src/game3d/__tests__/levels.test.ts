import { describe, expect, it } from 'vitest';
import { TIMELINE_ERA_ORDER } from '../../shared';
import { getEraVisualConfig } from '../config/worldConfigs';
import { createDevMockBridge } from '../dev/devMockBridge';
import { WORLD_KIT_REGISTRY } from '../environment/kits';
import {
  getLevelVisualDef,
  isInsideBounds,
  LEVEL_VISUAL_DEFS,
} from '../levels';
import { buildColliders, isPositionBlocked } from '../systems/collision';
import {
  getKnownLevelObjects,
  getSafeTimelineEra,
  getSafeWorldPosition,
} from '../systems/stateValidation';

describe('data-driven level visuals', () => {
  it('defines 25 levels with unique in-bounds objects and an unblocked spawn', () => {
    expect(LEVEL_VISUAL_DEFS).toHaveLength(25);
    expect(new Set(LEVEL_VISUAL_DEFS.map((level) => level.id)).size).toBe(25);

    const bridge = createDevMockBridge();
    for (const visualDef of LEVEL_VISUAL_DEFS) {
      expect(isInsideBounds(visualDef.spawn, visualDef.bounds)).toBe(true);
      expect(new Set(visualDef.objects.map((object) => object.id)).size).toBe(
        visualDef.objects.length,
      );
      for (const object of visualDef.objects) {
        expect(isInsideBounds(object.position, visualDef.bounds)).toBe(true);
      }

      expect(bridge.startLevel(visualDef.id).ok).toBe(true);
      const state = bridge.getState()!;
      expect(
        isPositionBlocked(
          visualDef.spawn,
          visualDef.playerRadius,
          buildColliders(state, visualDef),
          visualDef.bounds,
        ),
      ).toBe(false);
    }
  });

  it('preserves the frozen Level 1 contract coordinates and river bounds', () => {
    const level = getLevelVisualDef('broken-bridge');
    expect(level.spawn).toEqual({ x: -6, y: 0, z: 0 });
    expect(
      Object.fromEntries(
        level.objects.map(({ id, position }) => [id, position]),
      ),
    ).toEqual({
      'mature-tree': { x: -5, y: 0, z: -2 },
      'seed-plot': { x: -3, y: 0, z: 0 },
      'river-bridge': { x: 0, y: 0, z: 0 },
      'chrono-anchor': { x: 6, y: 0, z: 0 },
    });
    expect(level.terrainFeatures?.[0]?.bounds).toEqual({
      minX: -2,
      maxX: 2,
      minZ: -14,
      maxZ: 14,
    });
  });

  it('registers a kit and era visual config for every world', () => {
    const worldIds = [...new Set(LEVEL_VISUAL_DEFS.map((level) => level.worldId))];
    expect(worldIds).toHaveLength(5);
    for (const worldId of worldIds) {
      expect(WORLD_KIT_REGISTRY[worldId]).toBeDefined();
      for (const era of TIMELINE_ERA_ORDER) {
        const config = getEraVisualConfig(worldId, era);
        expect(config.backgroundColor).toBeTruthy();
        expect(config.groundColor).toBeTruthy();
        expect(config.fogFar).toBeGreaterThan(config.fogNear);
      }
    }
  });

  it('falls back to the canonical Level 1 definition for unknown ids', () => {
    expect(getLevelVisualDef('unknown-level').id).toBe('broken-bridge');
  });

  it('sanitizes invalid era, position, and object-id state before rendering', () => {
    const level = getLevelVisualDef('broken-bridge');
    const state = createDevMockBridge().getState()!;
    const objects = getKnownLevelObjects(
      {
        ...state.level.objects,
        'unknown-object': state.level.objects['mature-tree'],
        'mature-tree': {
          ...state.level.objects['mature-tree']!,
          position: { x: Number.NaN, y: 0, z: 0 },
        },
      },
      level,
    );

    expect(getSafeTimelineEra('UNKNOWN')).toBe('PAST');
    expect(getSafeWorldPosition(null, level.spawn, level.bounds)).toEqual(
      level.spawn,
    );
    expect(Object.keys(objects)).not.toContain('unknown-object');
    expect(objects['mature-tree']?.position).toEqual({
      x: -5,
      y: 0,
      z: -2,
    });
  });
});
