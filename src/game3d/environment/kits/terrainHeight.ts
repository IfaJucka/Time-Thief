import { LEVEL1_LAYOUT_CONFIG, LEVEL1_PROPOSED_OBJECT_POSITIONS } from '../../config/level1Layout';

export function getLevel1TerrainHeight(x: number, z: number): number {
  if (Math.abs(z) <= 2) {
    return 0;
  }

  const bridge = LEVEL1_LAYOUT_CONFIG.bridgeRect;
  if (
    x >= bridge.minX - 0.71 &&
    x <= bridge.maxX + 0.71 &&
    z >= bridge.minZ - 0.71 &&
    z <= bridge.maxZ + 0.71
  ) {
    return 0;
  }

  const footprints = [
    ['mature-tree', LEVEL1_PROPOSED_OBJECT_POSITIONS['mature-tree']],
    ['seed-plot', LEVEL1_PROPOSED_OBJECT_POSITIONS['seed-plot']],
    ['chrono-anchor', LEVEL1_PROPOSED_OBJECT_POSITIONS['chrono-anchor']],
  ] as const;
  if (
    footprints.some(([id, position]) => {
      const collider = LEVEL1_LAYOUT_CONFIG.objects[id];
      const radius =
        collider.shape === 'circle'
          ? collider.radius
          : Math.max(collider.width, collider.depth) / 2;
      return Math.hypot(position.x - x, position.z - z) <= radius + 0.71;
    })
  ) {
    return 0;
  }

  const noise = (Math.sin(x * 0.12 + z * 0.06) + Math.cos(z * 0.14 - x * 0.04) + 2) / 4;
  return Math.round(noise * 2);
}
