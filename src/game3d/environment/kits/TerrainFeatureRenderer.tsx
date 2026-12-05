import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { LevelState, TimelineEra } from '../../../shared';
import type { QualityTier } from '../../config/quality';
import type { EraVisualConfig } from '../../config/worldConfigs';
import type { LevelVisualDef, LevelVisualBounds } from '../../levels';
import { usePbrMaterial } from '../../materials/pbrMaterialLibrary';
import { RealisticWater } from './RealisticWater';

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

export function TerrainFeatureRenderer({
  visualDef,
  level,
  era,
  visualConfig,
  quality = 'medium',
}: {
  visualDef: LevelVisualDef;
  level: LevelState;
  era: TimelineEra;
  visualConfig: EraVisualConfig;
  quality?: QualityTier;
}) {
  const spanMaterial = usePbrMaterial({
    kind: level.worldId === 'world-1' ? 'wood' : level.worldId === 'world-4' ? 'metal' : 'stone',
    color: visualConfig.propSecondaryColor,
    roughness: level.worldId === 'world-4' ? 0.36 : 0.72,
    metalness: level.worldId === 'world-4' ? 0.45 : 0.08,
  });

  const mistResources = useMemo(() => {
    const geom = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({
      color: visualConfig.fogColor,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const deckGeom = new THREE.CylinderGeometry(0.68, 0.72, 0.24, 8);
    return { geom, mat, deckGeom };
  }, [visualConfig.fogColor]);

  useEffect(() => {
    return () => {
      mistResources.geom.dispose();
      mistResources.mat.dispose();
      mistResources.deckGeom.dispose();
    };
  }, [mistResources]);

  return (
    <group name="level-terrain-features">
      {visualDef.terrainFeatures?.map((feature) => {
        const walkable = isFeatureWalkable(feature, level, era);
        const featureCenter = boundsCenter(feature.bounds);
        const width = feature.bounds.maxX - feature.bounds.minX;
        const depth = feature.bounds.maxZ - feature.bounds.minZ;

        if (feature.kind === 'water-band') {
          return (
            <group key={feature.id}>
              <RealisticWater
                position={[featureCenter[0], -0.26, featureCenter[2]]}
                width={width + 0.6}
                depth={depth + 6}
                visualConfig={visualConfig}
                quality={quality}
                opacity={0.86}
                name={`feature-water-${feature.id}`}
              />
              {walkable && feature.walkableBounds && (
                <mesh
                  geometry={mistResources.deckGeom}
                  material={spanMaterial}
                  position={[
                    (feature.walkableBounds.minX + feature.walkableBounds.maxX) * 0.5,
                    0.06,
                    (feature.walkableBounds.minZ + feature.walkableBounds.maxZ) * 0.5,
                  ]}
                  scale={[
                    (feature.walkableBounds.maxX - feature.walkableBounds.minX) * 0.78,
                    1,
                    (feature.walkableBounds.maxZ - feature.walkableBounds.minZ) * 0.78,
                  ]}
                  receiveShadow
                  castShadow
                />
              )}
            </group>
          );
        }

        const walkableCenter = feature.walkableBounds
          ? boundsCenter(feature.walkableBounds)
          : featureCenter;
        const walkWidth = feature.walkableBounds
          ? feature.walkableBounds.maxX - feature.walkableBounds.minX
          : width;
        const walkDepth = feature.walkableBounds
          ? feature.walkableBounds.maxZ - feature.walkableBounds.minZ
          : Math.min(3.4, depth);

        return (
          <group key={feature.id}>
            {!walkable && (
              <mesh
                geometry={mistResources.geom}
                material={mistResources.mat}
                position={[featureCenter[0], -1.6, featureCenter[2]]}
                rotation={[-Math.PI / 2, 0, 0]}
                scale={[width, depth, 1]}
              />
            )}
            {walkable && (
              <mesh
                geometry={mistResources.deckGeom}
                material={spanMaterial}
                position={[walkableCenter[0], 0.08, walkableCenter[2]]}
                scale={[walkWidth * 0.78, 1, walkDepth * 0.78]}
                receiveShadow
                castShadow
              />
            )}
          </group>
        );
      })}
    </group>
  );
}
