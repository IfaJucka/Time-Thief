import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { LevelState, WorldPosition } from '../../../shared';
import type { LevelVisualBounds } from '../../levels';
import { useProceduralMaterial } from '../../materials/proceduralTextures';
import type { EraVisualConfig } from '../../config/worldConfigs';
import type { QualityTier } from '../../config/quality';
import { getLevel1TerrainHeight } from './terrainHeight';

const NO_RAYCAST: THREE.Object3D['raycast'] = () => undefined;
const SHARED_TERRAIN_TRANSFORM = new THREE.Object3D();

export function getGeneralTerrainHeight(
  x: number,
  z: number,
  objects: readonly WorldPosition[],
): number {
  if (Math.abs(z) <= 2.5 || objects.some((position) => Math.hypot(position.x - x, position.z - z) < 1.75)) {
    return 0;
  }
  const noise = (Math.sin(x * 0.12 + z * 0.06) + Math.cos(z * 0.14 - x * 0.04) + 2) / 4;
  return Math.round(noise * 2);
}

export const VoxelTerrain = memo(function VoxelTerrain({
  bounds,
  level,
  visualConfig,
  quality,
  riverCenterX,
  riverWidth,
  levelOne = false,
}: {
  bounds: LevelVisualBounds;
  level: LevelState;
  visualConfig: EraVisualConfig;
  quality: QualityTier;
  riverCenterX?: number;
  riverWidth?: number;
  levelOne?: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const topSurface =
    level.worldId === 'world-3'
      ? 'sand'
      : level.worldId === 'world-4' || level.worldId === 'world-5'
        ? 'quartz'
        : level.worldId === 'world-2'
          ? 'brick'
          : 'grass-top';
  const sideSurface =
    level.worldId === 'world-3'
      ? 'sand'
      : level.worldId === 'world-4'
        ? 'metal'
        : level.worldId === 'world-5'
          ? 'quartz'
          : level.worldId === 'world-2'
            ? 'brick'
            : 'dirt';
  const topMaterial = useProceduralMaterial(
    topSurface,
    visualConfig.groundColor,
    16,
    1,
  );
  const sideMaterial = useProceduralMaterial(
    sideSurface,
    visualConfig.bankColor,
    16,
    1,
  );
  const geometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const capacity =
    Math.ceil(bounds.maxX - bounds.minX) *
    Math.ceil(bounds.maxZ - bounds.minZ) *
    3;

  const objectPositionsKey = useMemo(
    () =>
      levelOne
        ? 'level-1'
        : Object.values(level.objects)
            .map((o) => `${o.position.x},${o.position.z}`)
            .join('|'),
    [level.objects, levelOne],
  );

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const positions: Array<{ x: number; z: number; height: number }> = [];
    const objectPositions = levelOne
      ? []
      : Object.values(level.objects).map((object) => object.position);
    const firstX = Math.ceil(bounds.minX) + 0.5;
    const lastX = Math.floor(bounds.maxX) - 0.5;
    const firstZ = Math.ceil(bounds.minZ) + 0.5;
    const lastZ = Math.floor(bounds.maxZ) - 0.5;

    for (let x = firstX; x <= lastX; x += 1) {
      if (
        riverCenterX !== undefined &&
        riverWidth !== undefined &&
        x >= riverCenterX - riverWidth / 2 &&
        x <= riverCenterX + riverWidth / 2
      ) {
        continue;
      }
      for (let z = firstZ; z <= lastZ; z += 1) {
        const height = levelOne
          ? getLevel1TerrainHeight(x, z)
          : getGeneralTerrainHeight(x, z, objectPositions);
        positions.push({ x, z, height });
      }
    }

    let instance = 0;
    for (const point of positions) {
      for (let layer = -1; layer <= point.height - 1; layer += 1) {
        SHARED_TERRAIN_TRANSFORM.position.set(point.x, layer + 0.5, point.z);
        SHARED_TERRAIN_TRANSFORM.updateMatrix();
        mesh.setMatrixAt(instance, SHARED_TERRAIN_TRANSFORM.matrix);
        instance += 1;
      }
    }
    mesh.count = instance;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    bounds.maxX,
    bounds.maxZ,
    bounds.minX,
    bounds.minZ,
    levelOne,
    objectPositionsKey,
    riverCenterX,
    riverWidth,
  ]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  const blockMaterials = useMemo(
    () => [
      sideMaterial,
      sideMaterial,
      topMaterial,
      sideMaterial,
      sideMaterial,
      sideMaterial,
    ],
    [sideMaterial, topMaterial],
  );

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, blockMaterials, capacity]}
      castShadow={false}
      receiveShadow
      frustumCulled={false}
      raycast={NO_RAYCAST}
      name={`voxel-terrain-${quality}`}
    />
  );
});
