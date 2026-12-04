import { memo, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { LevelState, TimelineEra } from '../../../shared';
import type { EraVisualConfig } from '../../config/worldConfigs';
import type { QualityTier } from '../../config/quality';
import type { LevelVisualBounds, LevelTerrainFeature } from '../../levels';
import { usePbrMaterial, type PbrSurfaceKind } from '../../materials/pbrMaterialLibrary';
import { sampleContinuousTerrainHeight, sampleTerrainNormal, type TerrainSamplingContext } from './terrainHeight';

const NO_RAYCAST: THREE.Object3D['raycast'] = () => undefined;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function getTerrainSurfaceKind(worldId: LevelState['worldId']): PbrSurfaceKind {
  switch (worldId) {
    case 'world-2':
      return 'stone';
    case 'world-3':
      return 'sand';
    case 'world-4':
      return 'metal';
    case 'world-5':
      return 'quartz';
    case 'world-1':
    default:
      return 'grass-top';
  }
}

function getGridSegments(quality: QualityTier): [number, number] {
  switch (quality) {
    case 'low':
      return [52, 44];
    case 'high':
      return [96, 80];
    case 'medium':
    default:
      return [72, 60];
  }
}

export interface ContinuousTerrainProps {
  bounds: LevelVisualBounds;
  level: LevelState;
  visualConfig: EraVisualConfig;
  quality: QualityTier;
  era?: TimelineEra;
  terrainFeatures?: readonly LevelTerrainFeature[];
  levelOne?: boolean;
}

/**
 * Continuous displaced heightfield terrain with slope/elevation/riverbed/path blending,
 * surrounding mountain ring, PBR normal/roughness/AO maps, and frustum culling.
 */
export const ContinuousTerrain = memo(function ContinuousTerrain({
  bounds,
  level,
  visualConfig,
  quality,
  era = 'PAST',
  terrainFeatures,
  levelOne = false,
}: ContinuousTerrainProps) {
  const surfaceKind = getTerrainSurfaceKind(level.worldId);
  const material = usePbrMaterial({
    kind: surfaceKind,
    color: '#FFFFFF',
    roughness: level.worldId === 'world-4' ? 0.56 : 0.86,
    metalness: level.worldId === 'world-4' ? 0.24 : 0.02,
    normalScale: level.worldId === 'world-1' ? 0.9 : 1.05,
    aoMapIntensity: 0.65,
  });

  const objectPositionsKey = useMemo(
    () =>
      levelOne
        ? 'level-1'
        : Object.values(level.objects)
            .map((o) => `${o.position.x},${o.position.z}`)
            .join('|'),
    [level.objects, levelOne],
  );

  const [segX, segZ] = getGridSegments(quality);

  const geometry = useMemo(() => {
    const padX = 28;
    const padZ = 26;
    const totalWidth = bounds.maxX - bounds.minX + padX * 2;
    const totalDepth = bounds.maxZ - bounds.minZ + padZ * 2;
    const centerX = (bounds.minX + bounds.maxX) * 0.5;
    const centerZ = (bounds.minZ + bounds.maxZ) * 0.5;

    const geom = new THREE.PlaneGeometry(totalWidth, totalDepth, segX, segZ);
    geom.rotateX(-Math.PI / 2);

    const posAttr = geom.getAttribute('position') as THREE.BufferAttribute;
    const uvAttr = geom.getAttribute('uv') as THREE.BufferAttribute;
    const count = posAttr.count;
    const colors = new Float32Array(count * 3);

    const objectPositions = levelOne
      ? []
      : Object.values(level.objects).map((object) => object.position);

    const samplingCtx: TerrainSamplingContext = {
      worldId: level.worldId,
      bounds,
      objectPositions,
      terrainFeatures:
        terrainFeatures ??
        (level.layout.riverWidth > 0
          ? [
              {
                id: 'river',
                kind: 'water-band',
                bounds: {
                  minX: level.layout.riverCenterX - level.layout.riverWidth * 0.5,
                  maxX: level.layout.riverCenterX + level.layout.riverWidth * 0.5,
                  minZ: bounds.minZ,
                  maxZ: bounds.maxZ,
                },
              },
            ]
          : undefined),
      objects: level.objects,
      era,
      spawn: level.layout.playerSpawn,
      anchors: [level.layout.safeWestBankAnchor, level.layout.safeEastBankAnchor],
      levelOne,
    };

    const groundColor = new THREE.Color(visualConfig.groundColor);
    const bankColor = new THREE.Color(visualConfig.bankColor);
    const rockColor = new THREE.Color(
      level.worldId === 'world-4'
        ? '#39345C'
        : level.worldId === 'world-5'
          ? '#4D3C63'
          : level.worldId === 'world-3'
            ? '#2F5566'
            : level.worldId === 'world-2'
              ? '#3E4652'
              : '#65696E',
    );
    const peakColor = new THREE.Color(
      level.worldId === 'world-5'
        ? '#B398C9'
        : level.worldId === 'world-4'
          ? '#5E5894'
          : level.worldId === 'world-3'
            ? '#477C8C'
            : level.worldId === 'world-2'
              ? '#5B6470'
              : '#A8B2BA',
    );
    const pathColor = new THREE.Color(bankColor).lerp(groundColor, 0.25);
    const wetBedColor = new THREE.Color(bankColor).multiplyScalar(0.62);
    const tempColor = new THREE.Color();

    for (let i = 0; i < count; i += 1) {
      const worldX = posAttr.getX(i) + centerX;
      const worldZ = posAttr.getZ(i) + centerZ;
      const y = sampleContinuousTerrainHeight(worldX, worldZ, samplingCtx);
      const [nx, ny, nz] = sampleTerrainNormal(worldX, worldZ, samplingCtx);

      posAttr.setXYZ(i, worldX, y, worldZ);
      // Scale UVs cleanly in world meters (~1 repeat every 6m)
      uvAttr.setXY(i, worldX * 0.16, worldZ * 0.16);

      // Compute realistic material splat color from slope, elevation, river wetness, and paths
      const slope = 1 - Math.max(0, ny);
      const rockMask = smoothstep(0.08, 0.28, slope) * 0.85 + smoothstep(1.8, 5.5, y) * 0.45;
      const peakMask = smoothstep(7.5, 14.0, y) * (1 - smoothstep(0.25, 0.55, slope));
      const wetMask = 1 - smoothstep(-0.6, 0.15, y);
      const pathMask =
        (1 - smoothstep(0.8, 2.2, Math.abs(worldZ))) *
        (1 - smoothstep(0.05, 0.35, Math.abs(y))) *
        0.55;

      tempColor.copy(groundColor);
      tempColor.lerp(pathColor, pathMask);
      tempColor.lerp(rockColor, Math.min(1, rockMask));
      tempColor.lerp(peakColor, Math.min(0.85, peakMask));
      tempColor.lerp(wetBedColor, Math.min(1, wetMask));

      // Subtle micro-variation from normal orientation for richer hillside shading
      const micro = 0.94 + (nx * 0.04 + nz * 0.04);
      colors[i * 3] = Math.min(1, tempColor.r * micro);
      colors[i * 3 + 1] = Math.min(1, tempColor.g * micro);
      colors[i * 3 + 2] = Math.min(1, tempColor.b * micro);
    }

    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.computeVertexNormals();
    geom.computeBoundingSphere();
    geom.computeBoundingBox();
    return geom;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    bounds.maxX,
    bounds.maxZ,
    bounds.minX,
    bounds.minZ,
    era,
    level.layout.playerSpawn,
    level.layout.riverCenterX,
    level.layout.riverWidth,
    level.layout.safeEastBankAnchor,
    level.layout.safeWestBankAnchor,
    level.worldId,
    levelOne,
    objectPositionsKey,
    segX,
    segZ,
    terrainFeatures,
    visualConfig.bankColor,
    visualConfig.groundColor,
  ]);

  useEffect(() => {
    material.vertexColors = true;
    material.needsUpdate = true;
  }, [material]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh
      geometry={geometry}
      material={material}
      receiveShadow
      castShadow={quality === 'high'}
      frustumCulled={true}
      raycast={NO_RAYCAST}
      name={`continuous-terrain-${level.worldId}-${quality}`}
    />
  );
});
