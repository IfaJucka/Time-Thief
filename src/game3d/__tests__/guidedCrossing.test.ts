import { describe, expect, it } from 'vitest';
import {
  LEVEL1_LAYOUT_CONFIG,
  LEVEL1_PROPOSED_LAYOUT,
} from '../config/level1Layout';
import { buildGuidedCrossingPath } from '../systems/guidedCrossing';

describe('buildGuidedCrossingPath', () => {
  it('generates a collision-safe centerline path from West Bank to East Bank across bridgeRect', () => {
    const path = buildGuidedCrossingPath(
      LEVEL1_PROPOSED_LAYOUT.safeWestBankAnchor,
      LEVEL1_PROPOSED_LAYOUT.safeEastBankAnchor,
      LEVEL1_LAYOUT_CONFIG.bridgeRect,
    );

    expect(path.length).toBeGreaterThanOrEqual(4);
    expect(path[0]).toEqual(LEVEL1_PROPOSED_LAYOUT.safeWestBankAnchor);
    expect(path[path.length - 1]).toEqual(LEVEL1_PROPOSED_LAYOUT.safeEastBankAnchor);

    const bridgeCenterZ =
      (LEVEL1_LAYOUT_CONFIG.bridgeRect.minZ + LEVEL1_LAYOUT_CONFIG.bridgeRect.maxZ) * 0.5;
    const midpoints = path.slice(1, -1);
    for (const pt of midpoints) {
      expect(pt.z).toBeCloseTo(bridgeCenterZ, 4);
    }
    expect(midpoints.some((pt) => pt.x <= LEVEL1_LAYOUT_CONFIG.bridgeRect.minX)).toBe(true);
    expect(midpoints.some((pt) => pt.x >= LEVEL1_LAYOUT_CONFIG.bridgeRect.maxX)).toBe(true);
  });
});
