export function getLevel1TerrainHeight(x: number, z: number): number {
  if (Math.abs(z) <= 2) {
    return 0;
  }

  const treeDistance = Math.hypot(x + 5, z + 2);
  if (treeDistance <= 2.2) {
    return 0;
  }

  const fade = Math.max(0, Math.min(1, (treeDistance - 2.2) / 1.6));
  const hills =
    Math.sin(x * 0.22 + z * 0.04) * Math.cos(z * 0.2) * 0.34 +
    Math.sin(z * 0.31) * 0.12;
  return hills * fade;
}
