import { describe, expect, it } from 'vitest';
import { getLevel1TimePropPlacements, isSafeLevel1TimePropPosition } from '../environment/kits/timePropPlacement';
import { buildVoxelTree } from '../objects/treeBuilder';

describe('visual placement and tree builders', () => {
  it('keeps every Level 1 time prop clear of gameplay routes in all eras', () => {
    for (const era of ['PAST', 'PRESENT', 'FUTURE'] as const) {
      const placements = getLevel1TimePropPlacements(era);
      expect(placements.length).toBeGreaterThan(0);
      for (const placement of placements) {
        expect(isSafeLevel1TimePropPosition(placement.position)).toBe(true);
      }
    }
  });

  it('builds a stable shape for the same tree seed and varies between seeds', () => {
    expect(buildVoxelTree('oak-tree-1')).toEqual(buildVoxelTree('oak-tree-1'));
    expect(buildVoxelTree('oak-tree-1')).not.toEqual(buildVoxelTree('oak-tree-2'));
  });
});
