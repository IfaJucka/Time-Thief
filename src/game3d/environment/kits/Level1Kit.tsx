import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { LEVEL1_LAYOUT_CONFIG } from '../../config/level1Layout';
import { getQualitySettings } from '../../config/quality';
import { usePbrMaterial } from '../../materials/pbrMaterialLibrary';
import { createCrystalClusterGeometry, createOrganicRockGeometry } from '../../objects/organicGeometry';
import { VoxelTreeScatter } from '../../objects/VoxelTrees';
import { ContinuousTerrain } from './ContinuousTerrain';
import { RealisticWater } from './RealisticWater';
import { TimeProps } from './TimeProps';
import { sampleContinuousTerrainHeight, type TerrainSamplingContext } from './terrainHeight';
import type { WorldKitProps } from './types';

const NO_RAYCAST: THREE.Object3D['raycast'] = () => undefined;
const SHARED_INSTANCE_TRANSFORM = new THREE.Object3D();
const EMPTY_OBJECT_POSITIONS: readonly { x: number; y: number; z: number }[] = [];

interface InstanceSpec {
  position: readonly [number, number, number];
  scale: number;
  rotationY: number;
}

const SCENERY_TREE_INSTANCES: readonly InstanceSpec[] = [
  { position: [-16, 0, -10], scale: 1.25, rotationY: 0.2 },
  { position: [-14, 0, 9.5], scale: 1.05, rotationY: 1.1 },
  { position: [-17.5, 0, 2.5], scale: 1.35, rotationY: 2.4 },
  { position: [-7.5, 0, -11], scale: 0.95, rotationY: 0.7 },
  { position: [-11.5, 0, 10.5], scale: 1.15, rotationY: 1.9 },
  { position: [14.5, 0, -9.5], scale: 1.2, rotationY: 0.5 },
  { position: [16.5, 0, 8.5], scale: 1.1, rotationY: 2.7 },
  { position: [11, 0, -11.5], scale: 0.9, rotationY: 1.4 },
  { position: [8.5, 0, 10.5], scale: 1.0, rotationY: 0.9 },
];

const ROCK_INSTANCES: readonly InstanceSpec[] = [
  { position: [-4.2, 0.12, -9.5], scale: 1.35, rotationY: 0.4 },
  { position: [-3.8, 0.1, 7.5], scale: 1.05, rotationY: 1.6 },
  { position: [-12.5, 0.15, -2.5], scale: 1.45, rotationY: 2.3 },
  { position: [4.1, 0.12, -7.2], scale: 1.15, rotationY: 0.8 },
  { position: [4.4, 0.14, 6.8], scale: 1.25, rotationY: 1.9 },
  { position: [15.5, 0.18, -3.5], scale: 1.5, rotationY: 0.3 },
  { position: [-2.7, -0.08, -5.2], scale: 0.85, rotationY: 1.1 },
  { position: [2.7, -0.08, 4.9], scale: 0.95, rotationY: 2.2 },
];

const CRYSTAL_INSTANCES: readonly InstanceSpec[] = [
  { position: [-5.5, 0, -11.2], scale: 1.2, rotationY: 0.2 },
  { position: [-15.2, 0, -5.2], scale: 1.05, rotationY: 1.5 },
  { position: [6.2, 0, -9.8], scale: 1.35, rotationY: 2.1 },
  { position: [13.5, 0, 9.2], scale: 1.15, rotationY: 0.9 },
  { position: [17.2, 0, -1.5], scale: 1.25, rotationY: 2.6 },
];

function applyInstances(
  mesh: THREE.InstancedMesh | null,
  items: readonly InstanceSpec[],
  ctx: TerrainSamplingContext,
  yOffset = 0,
): void {
  if (!mesh) return;
  items.forEach((item, idx) => {
    const groundY = sampleContinuousTerrainHeight(item.position[0], item.position[2], ctx);
    SHARED_INSTANCE_TRANSFORM.position.set(
      item.position[0],
      item.position[1] + yOffset + groundY,
      item.position[2],
    );
    SHARED_INSTANCE_TRANSFORM.rotation.set(0, item.rotationY, 0);
    SHARED_INSTANCE_TRANSFORM.scale.set(
      item.scale,
      item.scale * (0.88 + (idx % 3) * 0.12),
      item.scale * (0.92 + (idx % 2) * 0.14),
    );
    SHARED_INSTANCE_TRANSFORM.updateMatrix();
    mesh.setMatrixAt(idx, SHARED_INSTANCE_TRANSFORM.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
}

/**
 * Reusable World 1 / Level 1 environment kit for The Broken Bridge across
 * PAST (1920), PRESENT (2026), and FUTURE (2126), sharing identical coordinates.
 */
export const Level1Kit = memo(function Level1Kit({
  era,
  visualConfig,
  level,
  visualDef,
  quality,
}: WorldKitProps) {
  const rockMeshRef = useRef<THREE.InstancedMesh>(null);
  const crystalMeshRef = useRef<THREE.InstancedMesh>(null);
  const textureSize = getQualitySettings(quality).textureSize;

  const rockMaterial = usePbrMaterial({
    kind: 'stone',
    color: era === 'FUTURE' ? '#8B8AA8' : '#969DA3',
    resolution: textureSize,
    roughness: 0.85,
  });

  const { worldBounds } = LEVEL1_LAYOUT_CONFIG;
  const riverWidth = level.layout.riverWidth;
  const riverCenterX = level.layout.riverCenterX;
  const totalDepth = worldBounds.maxZ - worldBounds.minZ;

  const samplingCtx = useMemo<TerrainSamplingContext>(
    () => ({
      worldId: level.worldId,
      bounds: worldBounds,
      objectPositions: EMPTY_OBJECT_POSITIONS,
      terrainFeatures: visualDef.terrainFeatures,
      objects: level.objects,
      era,
      spawn: level.layout.playerSpawn,
      anchors: [level.layout.safeWestBankAnchor, level.layout.safeEastBankAnchor],
      levelOne: true,
    }),
    [
      era,
      level.layout.playerSpawn,
      level.layout.safeEastBankAnchor,
      level.layout.safeWestBankAnchor,
      level.objects,
      level.worldId,
      visualDef.terrainFeatures,
      worldBounds,
    ],
  );

  const fixedTreeSites = useMemo(
    () =>
      SCENERY_TREE_INSTANCES.map((item) => ({
        position: {
          x: item.position[0],
          y:
            item.position[1] +
            sampleContinuousTerrainHeight(item.position[0], item.position[2], samplingCtx),
          z: item.position[2],
        },
        scale: item.scale,
        rotationY: item.rotationY,
      })),
    [samplingCtx],
  );

  const resources = useMemo(() => {
    const rockGeom = createOrganicRockGeometry(17, quality === 'low' ? 1 : 2);
    const crystalGeom = createCrystalClusterGeometry();
    const pierGeom = new THREE.CylinderGeometry(0.18, 0.24, 1.0, 10);

    const crystalMat = new THREE.MeshStandardMaterial({
      color: visualConfig.propSecondaryColor,
      emissive: visualConfig.accentGlowColor,
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.15,
    });

    return {
      geometries: [rockGeom, crystalGeom, pierGeom],
      materials: [crystalMat],
      rockGeom,
      crystalGeom,
      pierGeom,
      crystalMat,
    };
  }, [quality, visualConfig.accentGlowColor, visualConfig.propSecondaryColor]);

  const pierWoodMat = usePbrMaterial({
    kind: 'wood',
    color: '#735036',
    resolution: textureSize,
  });
  const pierSteelMat = usePbrMaterial({
    kind: 'metal',
    color: '#6A7B8E',
    resolution: textureSize,
    roughness: 0.42,
    metalness: 0.55,
  });

  useEffect(() => {
    resources.crystalMat.color.set(visualConfig.propSecondaryColor);
    resources.crystalMat.emissive.set(visualConfig.accentGlowColor);
    resources.crystalMat.emissiveIntensity = era === 'FUTURE' ? 0.55 : 0.15;
  }, [era, resources, visualConfig]);

  useEffect(() => {
    applyInstances(rockMeshRef.current, ROCK_INSTANCES, samplingCtx, 0);
    applyInstances(crystalMeshRef.current, CRYSTAL_INSTANCES, samplingCtx, 0);
  }, [era, samplingCtx]);

  useEffect(() => {
    return () => {
      for (const geom of resources.geometries) geom.dispose();
      for (const mat of resources.materials) mat.dispose();
    };
  }, [resources]);

  return (
    <group name="world-1-level-1-kit">
      <ContinuousTerrain
        bounds={worldBounds}
        level={level}
        visualConfig={visualConfig}
        quality={quality}
        era={era}
        terrainFeatures={visualDef.terrainFeatures}
        levelOne
      />
      <TimeProps
        bounds={worldBounds}
        era={era}
        level={level}
        quality={quality}
        worldId={level.worldId}
        levelOne
      />
      <VoxelTreeScatter
        bounds={worldBounds}
        objects={EMPTY_OBJECT_POSITIONS}
        era={era}
        quality={quality}
        fixedSites={fixedTreeSites}
      />

      {/* Realistic Animated River Surface */}
      <RealisticWater
        position={[riverCenterX, -0.26, 0]}
        width={riverWidth + 0.8}
        depth={totalDepth + 24}
        visualConfig={visualConfig}
        quality={quality}
        opacity={0.86}
        name="level1-realistic-river"
      />

      {/* Era-specific sculpted bridge abutment markers on banks */}
      {era === 'PAST' && (
        <group>
          <mesh
            geometry={resources.pierGeom}
            material={pierWoodMat}
            position={[-2.4, 0.42, -1.8]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={resources.pierGeom}
            material={pierWoodMat}
            position={[-2.4, 0.42, 1.8]}
            castShadow
            receiveShadow
          />
        </group>
      )}
      {era === 'PRESENT' && (
        <group>
          <mesh
            geometry={resources.pierGeom}
            material={pierSteelMat}
            position={[-2.5, 0.42, -1.8]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={resources.pierGeom}
            material={pierSteelMat}
            position={[2.5, 0.42, 1.8]}
            castShadow
            receiveShadow
          />
        </group>
      )}

      {/* Sculpted instanced rocks */}
      <instancedMesh
        ref={rockMeshRef}
        args={[resources.rockGeom, rockMaterial, ROCK_INSTANCES.length]}
        castShadow={quality !== 'low'}
        receiveShadow
        frustumCulled={true}
        raycast={NO_RAYCAST}
      />

      {/* Future overgrown crystal clusters */}
      {era === 'FUTURE' && (
        <instancedMesh
          ref={crystalMeshRef}
          args={[resources.crystalGeom, resources.crystalMat, CRYSTAL_INSTANCES.length]}
          castShadow={quality !== 'low'}
          frustumCulled={true}
          raycast={NO_RAYCAST}
        />
      )}
    </group>
  );
});
