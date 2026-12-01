import { describe, expect, it } from 'vitest';
import { LEVEL1_LAYOUT_CONFIG } from '../config/level1Layout';
import { createDevMockBridge } from '../dev/devMockBridge';
import {
  buildColliders,
  findSafePosition,
  isPositionBlocked,
  resolveMovement,
  type Collider2D,
} from '../systems/collision';

describe('collision system (pure TypeScript)', () => {
  it('slides smoothly along an AABB collider and clamps to world bounds', () => {
    const wall: Collider2D = {
      id: 'wall',
      kind: 'aabb',
      minX: -1,
      maxX: 1,
      minZ: -5,
      maxZ: 5,
    };
    const bounds = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 };
    const radius = 0.5;

    // Move diagonally into the west face of the wall: X is blocked, Z slides
    const next = resolveMovement(
      { x: -1.5, y: 0, z: 0 },
      { x: 0.4, z: 1.0 },
      radius,
      [wall],
      bounds,
    );
    expect(next.x).toBeCloseTo(-1.5, 4);
    expect(next.z).toBeCloseTo(1.0, 4);

    // Move beyond east world bound
    const clamped = resolveMovement(
      { x: 9.2, y: 0, z: 0 },
      { x: 2.0, z: 0 },
      radius,
      [],
      bounds,
    );
    expect(clamped.x).toBeCloseTo(9.5, 4);
  });

  it('slides smoothly around a circle collider', () => {
    const tree: Collider2D = {
      id: 'tree',
      kind: 'circle',
      x: 0,
      z: 0,
      radius: 1.0,
    };
    const bounds = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 };
    const next = resolveMovement(
      { x: -1.6, y: 0, z: 0.4 },
      { x: 0.5, z: 0.5 },
      0.5,
      [tree],
      bounds,
    );
    const dist = Math.hypot(next.x - tree.x, next.z - tree.z);
    expect(dist).toBeGreaterThanOrEqual(1.499);
    expect(next.z).toBeGreaterThan(0.4);
  });

  it('blocks crossing the river when bridge is not walkable, and allows crossing when walkable', () => {
    const bridge = createDevMockBridge({ initialEra: 'PAST' });
    const state = bridge.getState()!;
    const brokenColliders = buildColliders(state, LEVEL1_LAYOUT_CONFIG);

    // Attempt to step from West Bank (-2.5) across river (x = 0) at bridge Z = 0
    const blockedPos = resolveMovement(
      { x: -2.5, y: 0, z: 0 },
      { x: 1.5, z: 0 },
      LEVEL1_LAYOUT_CONFIG.playerRadius,
      brokenColliders,
      LEVEL1_LAYOUT_CONFIG.worldBounds,
    );
    expect(blockedPos.x).toBeLessThanOrEqual(-2.0);

    // Now simulate FUTURE bridge becoming walkable
    const futureWalkableState = {
      ...state,
      timeline: {
        ...state.timeline,
        activeEra: 'FUTURE' as const,
        activeYear: 2126 as const,
      },
      level: {
        ...state.level,
        objects: {
          ...state.level.objects,
          'river-bridge': {
            ...state.level.objects['river-bridge']!,
            statesByEra: {
              ...state.level.objects['river-bridge']!.statesByEra,
              FUTURE: {
                ...state.level.objects['river-bridge']!.statesByEra.FUTURE,
                stateKey: 'TRAVERSABLE_ROOTS',
                bridgeState: 'TRAVERSABLE_ROOTS' as const,
                isWalkable: true,
              },
            },
          },
        },
      },
    };

    const walkableColliders = buildColliders(
      futureWalkableState,
      LEVEL1_LAYOUT_CONFIG,
    );

    // Crossing through bridge center (z = 0) succeeds
    const crossedPos = resolveMovement(
      { x: -2.2, y: 0, z: 0 },
      { x: 2.5, z: 0 },
      LEVEL1_LAYOUT_CONFIG.playerRadius,
      walkableColliders,
      LEVEL1_LAYOUT_CONFIG.worldBounds,
    );
    expect(crossedPos.x).toBeGreaterThan(0);

    // Off-bridge river (z = 6) remains blocked
    const offBridgePos = resolveMovement(
      { x: -2.5, y: 0, z: 6 },
      { x: 1.5, z: 0 },
      LEVEL1_LAYOUT_CONFIG.playerRadius,
      walkableColliders,
      LEVEL1_LAYOUT_CONFIG.worldBounds,
    );
    expect(offBridgePos.x).toBeLessThanOrEqual(-2.0);
  });

  it('findSafePosition relocates out of blocked areas and falls back when surrounded', () => {
    const riverWall: Collider2D = {
      id: 'river',
      kind: 'aabb',
      minX: -2,
      maxX: 2,
      minZ: -14,
      maxZ: 14,
    };
    const bounds = LEVEL1_LAYOUT_CONFIG.worldBounds;
    const safe = findSafePosition(
      { x: -1.0, y: 0, z: 0 },
      [riverWall],
      0.45,
      bounds,
      { x: -4.5, y: 0, z: 0 },
    );
    expect(isPositionBlocked(safe, 0.45, [riverWall], bounds)).toBe(false);

    // Huge blocker covering entire world -> falls back to safeWestBankAnchor
    const fullBlock: Collider2D = {
      id: 'all',
      kind: 'aabb',
      minX: -30,
      maxX: 30,
      minZ: -30,
      maxZ: 30,
    };
    const fallback = { x: -4.5, y: 0, z: 0 };
    expect(
      findSafePosition({ x: 0, y: 0, z: 0 }, [fullBlock], 0.45, bounds, fallback),
    ).toEqual(fallback);
  });
});
