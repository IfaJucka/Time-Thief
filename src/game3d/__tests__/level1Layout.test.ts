import { describe, expect, it } from 'vitest';
import {
  LEVEL1_LAYOUT_CONFIG,
  LEVEL1_PROPOSED_LAYOUT,
  LEVEL1_PROPOSED_OBJECT_POSITIONS,
  validateLevel1Layout,
} from '../config/level1Layout';

describe('Level 1 layout configuration', () => {
  it('validates proposed Level 1 layout, anchors, bridge span, and object placement', () => {
    const result = validateLevel1Layout(
      LEVEL1_PROPOSED_LAYOUT,
      LEVEL1_PROPOSED_OBJECT_POSITIONS,
      LEVEL1_LAYOUT_CONFIG,
    );
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it('detects invalid spawn inside the river band', () => {
    const invalidLayout = {
      ...LEVEL1_PROPOSED_LAYOUT,
      playerSpawn: { x: 0, y: 0, z: 0 },
    };
    const result = validateLevel1Layout(
      invalidLayout,
      LEVEL1_PROPOSED_OBJECT_POSITIONS,
      LEVEL1_LAYOUT_CONFIG,
    );
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('river'))).toBe(true);
  });
});
