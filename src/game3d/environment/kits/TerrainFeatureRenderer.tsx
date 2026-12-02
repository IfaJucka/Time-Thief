import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { LevelState, TimelineEra } from '../../../shared';
import type { EraVisualConfig } from '../../config/worldConfigs';
import type { LevelVisualDef, LevelVisualBounds } from '../../levels';

function isFeatureWalkable(
  feature: NonNullable<LevelVisualDef['terrainFeatures']>[number],
  level: LevelState,
  era: TimelineEra,
): boolean {
  return feature.stateObjectId
    ? level.objects[feature.stateObjectId]?.statesByEra[era].isWalkable ?? false
    : false;
}

function boundsCenter(bounds: LevelVisualBounds): [number, number, number] {
  return [
    (bounds.minX + bounds.maxX) * 0.5,
    0,
    (bounds.minZ + bounds.maxZ) * 0.5,
  ];
}

function boundsScale(bounds: LevelVisualBounds): [number, number, number] {
  return [bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ, 1];
}

export function TerrainFeatureRenderer({
  visualDef,
  level,
  era,
  visualConfig,
}: {
  visualDef: LevelVisualDef;
  level: LevelState;
  era: TimelineEra;
  visualConfig: EraVisualConfig;
}) {
  const resources = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(1, 1);
    const waterMaterial = new THREE.MeshStandardMaterial({
      color: visualConfig.waterColor,
      roughness: 0.28,
      metalness: 0.16,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    });
    const gapMaterial = new THREE.MeshBasicMaterial({
      color: '#080B13',
      side: THREE.DoubleSide,
    });
    const platformMaterial = new THREE.MeshStandardMaterial({
      color: visualConfig.propSecondaryColor,
      roughness: 0.72,
      flatShading: true,
      side: THREE.DoubleSide,
    });
    return { geometry, waterMaterial, gapMaterial, platformMaterial };
  }, [visualConfig.propSecondaryColor, visualConfig.waterColor]);

  useEffect(() => {
    return () => {
      resources.geometry.dispose();
      resources.waterMaterial.dispose();
      resources.gapMaterial.dispose();
      resources.platformMaterial.dispose();
    };
  }, [resources]);

  return (
    <group name="level-terrain-features">
      {visualDef.terrainFeatures?.map((feature) => {
        const walkable = isFeatureWalkable(feature, level, era);
        const material =
          feature.kind === 'water-band'
            ? resources.waterMaterial
            : walkable
              ? resources.platformMaterial
              : resources.gapMaterial;
        const featureCenter = boundsCenter(feature.bounds);
        const walkableCenter = feature.walkableBounds
          ? boundsCenter(feature.walkableBounds)
          : null;
        const scale = boundsScale(feature.bounds);

        return (
          <group key={feature.id}>
            <mesh
              geometry={resources.geometry}
              material={material}
              position={[
                featureCenter[0],
                0.01,
                featureCenter[2],
              ]}
              rotation={[-Math.PI / 2, 0, 0]}
              scale={scale}
              receiveShadow
            />
            {walkable && feature.walkableBounds && (
              <mesh
                geometry={resources.geometry}
                material={resources.platformMaterial}
                position={[walkableCenter![0], 0.08, walkableCenter![2]]}
                rotation={[-Math.PI / 2, 0, 0]}
                scale={boundsScale(feature.walkableBounds)}
                receiveShadow
              />
            )}
          </group>
        );
      })}
    </group>
  );
}
