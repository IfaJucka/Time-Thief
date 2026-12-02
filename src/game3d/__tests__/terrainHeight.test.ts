import { describe, expect, it } from 'vitest';
import { getLevel1TerrainHeight } from '../environment/kits/terrainHeight';

describe('Level 1 visual terrain height', () => {
  it('keeps the path and interactive collider footprints exactly at ground level', () => {
    const flatPoints = [
      [-6, 0],
      [-5, -2],
      [-5, -3],
      [-3, 0],
      [0, 0],
      [6, 0],
    ] as const;

    for (const [x, z] of flatPoints) {
      expect(getLevel1TerrainHeight(x, z)).toBe(0);
    }
  });

  it('adds gentle elevation away from walkable and collider areas', () => {
    expect(getLevel1TerrainHeight(10, 8)).not.toBe(0);
  });
});
