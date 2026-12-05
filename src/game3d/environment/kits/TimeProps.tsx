import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { LevelState, TimelineEra, WorldId } from '../../../shared';
import { getQualitySettings, type QualityTier } from '../../config/quality';
import type { LevelVisualBounds } from '../../levels';
import { usePbrMaterial } from '../../materials/pbrMaterialLibrary';
import { sampleContinuousTerrainHeight, type TerrainSamplingContext } from './terrainHeight';
import {
  getLevel1TimePropPlacements,
  getWorldTimePropPlacements,
  type TimePropKind,
} from './timePropPlacement';

const NO_RAYCAST: THREE.Object3D['raycast'] = () => undefined;

type Surface = 'wood' | 'stone' | 'quartz' | 'leaf' | 'glow' | 'glass';
type ShapeKind = 'cylinder' | 'cone' | 'sphere' | 'torus';
type Animation = 'float' | 'sand' | null;
type Rotation = readonly [number, number, number];

interface TimePropPart {
  surface: Surface;
  shape: ShapeKind;
  position: readonly [number, number, number];
  scale: readonly [number, number, number];
  rotation: Rotation;
  animation: Animation;
  phase: number;
}

const SURFACES: readonly Surface[] = ['wood', 'stone', 'quartz', 'leaf', 'glow', 'glass'];
const SHAPES: readonly ShapeKind[] = ['cylinder', 'cone', 'sphere', 'torus'];

function themedKind(worldId: WorldId, kind: TimePropKind, index: number): TimePropKind {
  if (worldId === 'world-1') return kind;
  const themes: Record<Exclude<WorldId, 'world-1'>, readonly TimePropKind[]> = {
    'world-2': ['clocktower', 'gear', 'sundial', 'streetlamp', 'broken-sign', 'crystal'],
    'world-3': ['hourglass', 'reef', 'crystal', 'clocktower', 'hourglass', 'reef'],
    'world-4': ['pylon', 'fragment', 'arch', 'crystal', 'pylon', 'gear'],
    'world-5': ['clock-disc', 'fragment', 'hourglass', 'island', 'clock-disc', 'crystal'],
  };
  return themes[worldId][index % themes[worldId].length]!;
}

function buildSculptedParts(
  worldId: WorldId,
  era: TimelineEra,
  placements: readonly { kind: TimePropKind; position: { x: number; y: number; z: number } }[],
): TimePropPart[] {
  const parts: TimePropPart[] = [];
  const add = (
    surface: Surface,
    shape: ShapeKind,
    origin: readonly [number, number, number],
    offset: readonly [number, number, number],
    scale: readonly [number, number, number] = [0.8, 0.8, 0.8],
    animation: Animation = null,
    phase = 0,
    rotation: Rotation = [0, 0, 0],
  ) => {
    parts.push({
      surface,
      shape,
      position: [origin[0] + offset[0], origin[1] + offset[1], origin[2] + offset[2]],
      scale,
      rotation,
      animation,
      phase,
    });
  };

  placements.forEach((site, index) => {
    const origin: [number, number, number] = [site.position.x, site.position.y, site.position.z];
    const kind = themedKind(worldId, site.kind, index);
    // Circular stepped stone plinth
    add('stone', 'cylinder', origin, [0, 0.08, 0], [1.9, 0.16, 1.9]);

    switch (kind) {
      case 'clocktower':
        add('stone', 'cylinder', origin, [0, 1.5, 0], [1.15, 2.8, 1.15]);
        add('wood', 'cylinder', origin, [0, 2.95, 0], [1.32, 0.22, 1.32]);
        add('quartz', 'cone', origin, [0, 3.85, 0], [1.22, 1.65, 1.22]);
        add('glow', 'cylinder', origin, [0, 2.35, 0.58], [0.55, 0.1, 0.55], null, 0, [Math.PI / 2, 0, 0]);
        add('wood', 'cylinder', origin, [0, 2.45, 0.64], [0.06, 0.34, 0.06]);
        break;
      case 'windmill':
        add('stone', 'cylinder', origin, [0, 1.4, 0], [0.95, 2.6, 0.95]);
        add('wood', 'cone', origin, [0, 3.15, 0], [1.1, 1.0, 1.1]);
        add('wood', 'cylinder', origin, [0, 2.5, 0.52], [0.14, 2.2, 0.14], null, 0, [0, 0, Math.PI / 4]);
        add('wood', 'cylinder', origin, [0, 2.5, 0.52], [0.14, 2.2, 0.14], null, 0, [0, 0, -Math.PI / 4]);
        break;
      case 'well':
        add('stone', 'torus', origin, [0, 0.45, 0], [0.75, 0.75, 0.85], null, 0, [Math.PI / 2, 0, 0]);
        add('wood', 'cylinder', origin, [-0.62, 1.05, 0], [0.1, 1.25, 0.1]);
        add('wood', 'cylinder', origin, [0.62, 1.05, 0], [0.1, 1.25, 0.1]);
        add('wood', 'cone', origin, [0, 1.85, 0], [1.2, 0.65, 1.2]);
        add('glow', 'cylinder', origin, [0, 0.32, 0], [0.9, 0.06, 0.9]);
        break;
      case 'lantern':
      case 'streetlamp':
        add('stone', 'cylinder', origin, [0, 0.25, 0], [0.65, 0.35, 0.65]);
        add(kind === 'lantern' ? 'wood' : 'quartz', 'cylinder', origin, [0, 1.35, 0], [0.14, 1.85, 0.14]);
        add('glow', 'sphere', origin, [0, 2.35, 0], [0.36, 0.42, 0.36], 'float', index * 0.7);
        add('wood', 'cone', origin, [0, 2.68, 0], [0.58, 0.28, 0.58]);
        break;
      case 'hay':
        add('wood', 'cylinder', origin, [-0.45, 0.52, 0], [0.78, 0.86, 0.78], null, 0, [Math.PI / 2, 0, 0]);
        add('wood', 'cylinder', origin, [0.45, 0.52, 0], [0.78, 0.86, 0.78], null, 0, [Math.PI / 2, 0, 0.1]);
        add('wood', 'cylinder', origin, [0, 1.15, 0], [0.74, 0.84, 0.74], null, 0, [Math.PI / 2, 0, -0.05]);
        break;
      case 'fence':
        for (let x = -2; x <= 2; x += 1) {
          add('wood', 'cylinder', origin, [x * 0.72, 0.6, 0], [0.14, 1.05, 0.14]);
        }
        add('wood', 'cylinder', origin, [0, 0.52, 0], [0.09, 2.9, 0.09], null, 0, [0, 0, Math.PI / 2]);
        add('wood', 'cylinder', origin, [0, 0.86, 0], [0.09, 2.9, 0.09], null, 0, [0, 0, Math.PI / 2]);
        break;
      case 'bench':
        add('wood', 'cylinder', origin, [0, 0.62, 0], [0.55, 1.85, 0.16], null, 0, [0, 0, Math.PI / 2]);
        add('wood', 'cylinder', origin, [0, 0.98, -0.22], [0.42, 1.85, 0.12], null, 0, [0, 0, Math.PI / 2]);
        for (const x of [-0.65, 0.65]) add('stone', 'cylinder', origin, [x, 0.36, 0], [0.16, 0.62, 0.35]);
        break;
      case 'sign':
      case 'broken-sign':
        add('wood', 'cylinder', origin, [0, 0.9, 0], [0.12, 1.8, 0.12]);
        add('stone', 'cylinder', origin, [0.1, 1.62, 0], [0.58, 1.25, 0.14], null, 0, [0, 0, kind === 'broken-sign' ? 1.32 : Math.PI / 2]);
        add(era === 'FUTURE' ? 'glow' : 'leaf', 'sphere', origin, [0.1, 1.62, 0.1], [0.22, 0.14, 0.1]);
        break;
      case 'powerline':
        for (const x of [-1.2, 1.2]) {
          add('stone', 'cylinder', origin, [x, 1.55, 0], [0.16, 3.0, 0.16]);
          add('wood', 'cylinder', origin, [x, 2.7, 0], [0.12, 1.2, 0.12], null, 0, [0, 0, Math.PI / 2]);
        }
        for (let seg = 0; seg < 5; seg += 1) {
          add('glow', 'sphere', origin, [-1 + seg * 0.5, 2.45 - Math.sin((seg / 4) * Math.PI) * 0.3, 0], [0.14, 0.14, 0.14], 'float', seg);
        }
        break;
      case 'sundial':
        add('stone', 'cylinder', origin, [0, 0.32, 0], [1.55, 0.3, 1.55]);
        add('quartz', 'cone', origin, [0, 0.9, 0], [0.25, 1.0, 0.25], null, 0, [0, 0, 0.35]);
        add('glow', 'torus', origin, [0, 0.48, 0], [0.65, 0.65, 0.5], null, 0, [Math.PI / 2, 0, 0]);
        break;
      case 'gear':
        add('quartz', 'torus', origin, [0, 0.82, 0], [0.8, 0.8, 0.75], 'float', index, [Math.PI / 2, 0, 0]);
        add('glow', 'cylinder', origin, [0, 0.82, 0], [0.52, 0.28, 0.52]);
        break;
      case 'island':
        add('stone', 'cone', origin, [0, 0.85, 0], [1.5, 1.15, 1.5], 'float', index, [Math.PI, 0, 0]);
        add('leaf', 'sphere', origin, [0, 1.55, 0], [1.25, 0.35, 1.25], 'float', index);
        break;
      case 'quartz-tower':
      case 'pylon':
        add('quartz', 'cylinder', origin, [0, 1.6, 0], [0.56, 3.2, 0.56]);
        add('quartz', 'cone', origin, [0, 3.55, 0], [0.6, 0.95, 0.6]);
        add('glow', 'torus', origin, [0, 2.1, 0], [0.46, 0.46, 0.45], 'float', index, [Math.PI / 2, 0, 0]);
        break;
      case 'arch':
        add('quartz', 'torus', origin, [0, 1.15, 0], [1.35, 1.35, 1.2], null, 0, [0, 0, 0]);
        add('glow', 'sphere', origin, [0, 2.45, 0], [0.3, 0.3, 0.3], 'float', index);
        break;
      case 'crystal':
      case 'fragment':
        for (let shard = 0; shard < 5; shard += 1) {
          const angle = (shard * Math.PI * 2) / 5;
          add(
            'quartz',
            'cone',
            origin,
            [Math.cos(angle) * 0.55, 0.9 + (shard % 3) * 0.32, Math.sin(angle) * 0.55],
            [0.32, 1.15, 0.32],
            'float',
            shard * 0.8,
            [0, 0, shard % 2 ? 0.24 : -0.24],
          );
        }
        add('glow', 'sphere', origin, [0, 1.25, 0], [0.35, 0.5, 0.35], 'float', index * 0.5);
        break;
      case 'circuit':
        add('quartz', 'cylinder', origin, [0, 0.24, 0], [1.65, 0.16, 1.65]);
        add('glow', 'torus', origin, [0, 0.36, 0], [0.68, 0.68, 0.45], 'float', index, [Math.PI / 2, 0, 0]);
        break;
      case 'hourglass':
        add('stone', 'cylinder', origin, [0, 0.32, 0], [1.15, 0.24, 1.15]);
        add('stone', 'cylinder', origin, [0, 2.65, 0], [1.15, 0.24, 1.15]);
        add('glass', 'cone', origin, [0, 1.05, 0], [0.65, 1.1, 0.65], null, 0, [Math.PI, 0, 0]);
        add('glass', 'cone', origin, [0, 1.95, 0], [0.65, 1.1, 0.65]);
        add('glow', 'sphere', origin, [0, 1.5, 0], [0.22, 0.22, 0.22], 'sand', index * 0.6);
        break;
      case 'reef':
        for (let coral = 0; coral < 6; coral += 1) {
          const angle = (coral / 6) * Math.PI * 2;
          add(
            coral % 2 === 0 ? 'glow' : 'leaf',
            'cone',
            origin,
            [Math.cos(angle) * 0.45, 0.55 + (coral % 3) * 0.25, Math.sin(angle) * 0.45],
            [0.24, 0.85, 0.24],
            'float',
            coral * 0.4,
            [0.2, angle, 0],
          );
        }
        break;
      case 'clock-disc':
        add('stone', 'cylinder', origin, [0, 1.1, 0], [1.6, 0.16, 1.6], 'float', index);
        add('glow', 'torus', origin, [0, 1.22, 0], [0.75, 0.75, 0.55], 'float', index, [Math.PI / 2, 0, 0]);
        add('quartz', 'cone', origin, [0, 1.65, 0], [0.22, 0.8, 0.22], 'float', index * 0.3);
        break;
    }
  });
  return parts;
}

export const TimeProps = memo(function TimeProps({
  bounds,
  era,
  level,
  quality,
  worldId,
  levelOne = false,
}: {
  bounds: LevelVisualBounds;
  era: TimelineEra;
  level: LevelState;
  quality: QualityTier;
  worldId: WorldId;
  levelOne?: boolean;
}) {
  const meshesRef = useRef<Record<string, THREE.InstancedMesh | null>>({});
  const scratch = useMemo(() => new THREE.Object3D(), []);
  const settings = getQualitySettings(quality);

  const objectPositionsKey = useMemo(
    () =>
      levelOne
        ? 'level-1'
        : Object.values(level.objects)
            .map((object) => `${object.position.x},${object.position.z}`)
            .join('|'),
    [level.objects, levelOne],
  );

  const samplingCtx = useMemo<TerrainSamplingContext>(
    () => ({
      worldId,
      bounds,
      objectPositions: levelOne ? [] : Object.values(level.objects).map((o) => o.position),
      spawn: level.layout.playerSpawn,
      anchors: [level.layout.safeWestBankAnchor, level.layout.safeEastBankAnchor],
      levelOne,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bounds, level.layout.playerSpawn, level.layout.safeEastBankAnchor, level.layout.safeWestBankAnchor, levelOne, objectPositionsKey, worldId],
  );

  const placements = useMemo(() => {
    const objectPositions = levelOne
      ? []
      : Object.values(level.objects).map((object) => object.position);
    const candidates = levelOne
      ? getLevel1TimePropPlacements(era)
      : getWorldTimePropPlacements(bounds, objectPositions, era);
    const maxSites =
      worldId === 'world-1' ? settings.timePropCount : Math.min(settings.timePropCount, 3);
    return candidates.slice(0, maxSites).map((site) => ({
      ...site,
      position: {
        ...site.position,
        y: sampleContinuousTerrainHeight(site.position.x, site.position.z, samplingCtx),
      },
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bounds, era, levelOne, objectPositionsKey, samplingCtx, settings.timePropCount, worldId]);

  const parts = useMemo(
    () => buildSculptedParts(worldId, era, placements),
    [era, placements, worldId],
  );

  const buckets = useMemo(() => {
    const map: Array<{
      key: string;
      surface: Surface;
      shape: ShapeKind;
      items: TimePropPart[];
    }> = [];
    for (const surface of SURFACES) {
      for (const shape of SHAPES) {
        const items = parts.filter((p) => p.surface === surface && p.shape === shape);
        if (items.length > 0) {
          map.push({ key: `${surface}:${shape}`, surface, shape, items });
        }
      }
    }
    return map;
  }, [parts]);

  const animatedItems = useMemo(
    () =>
      buckets.flatMap((bucket) =>
        bucket.items.flatMap((part, instanceIndex) =>
          part.animation ? [{ key: bucket.key, part, instanceIndex }] : [],
        ),
      ),
    [buckets],
  );

  const woodMaterial = usePbrMaterial({
    kind: 'wood',
    color: era === 'PAST' ? '#9C6D42' : '#7D8282',
    resolution: settings.textureSize,
  });
  const stoneMaterial = usePbrMaterial({
    kind: 'cobble',
    color: '#9BA3A8',
    resolution: settings.textureSize,
  });
  const quartzMaterial = usePbrMaterial({
    kind: 'quartz',
    color: era === 'FUTURE' ? '#B3A8E0' : '#D9DDD5',
    resolution: settings.textureSize,
  });
  const leafMaterial = usePbrMaterial({
    kind: 'leaves',
    color: era === 'FUTURE' ? '#4EC4BA' : '#579647',
    resolution: settings.textureSize,
  });

  const glowMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: era === 'FUTURE' ? '#9CECF0' : '#74DDE0',
        emissive: era === 'FUTURE' ? '#70DDE4' : '#48CFD5',
        emissiveIntensity: 0.85,
        roughness: 0.35,
        metalness: 0.15,
      }),
    [era],
  );
  const glassMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#A8EDF0',
        emissive: '#3BCFD3',
        emissiveIntensity: 0.12,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        roughness: 0.18,
        metalness: 0.1,
      }),
    [],
  );

  const materialsBySurface: Record<Surface, THREE.Material> = {
    wood: woodMaterial,
    stone: stoneMaterial,
    quartz: quartzMaterial,
    leaf: leafMaterial,
    glow: glowMaterial,
    glass: glassMaterial,
  };

  const geometries = useMemo<Record<ShapeKind, THREE.BufferGeometry>>(
    () => ({
      cylinder: new THREE.CylinderGeometry(0.48, 0.5, 1, 10),
      cone: new THREE.ConeGeometry(0.5, 1, 10),
      sphere: new THREE.SphereGeometry(0.5, 10, 8),
      torus: new THREE.TorusGeometry(0.5, 0.12, 8, 16),
    }),
    [],
  );

  useEffect(() => {
    for (const bucket of buckets) {
      const mesh = meshesRef.current[bucket.key];
      if (!mesh) continue;
      bucket.items.forEach((part, index) => {
        scratch.position.set(...part.position);
        scratch.rotation.set(...part.rotation);
        scratch.scale.set(...part.scale);
        scratch.updateMatrix();
        mesh.setMatrixAt(index, scratch.matrix);
      });
      mesh.count = bucket.items.length;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [buckets, scratch]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      glowMaterial.dispose();
      glassMaterial.dispose();
    };
  }, [geometries, glassMaterial, glowMaterial]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const dirty = new Set<string>();
    for (const { key, part, instanceIndex } of animatedItems) {
      const mesh = meshesRef.current[key];
      if (!mesh) continue;
      const offset =
        part.animation === 'sand'
          ? (time * 0.6 + part.phase) % 0.8
          : Math.sin(time * 0.8 + part.phase) * 0.12;
      scratch.position.set(
        part.position[0],
        part.position[1] + (part.animation === 'sand' ? -offset : offset),
        part.position[2],
      );
      scratch.rotation.set(
        part.rotation[0],
        part.rotation[1] + (part.animation === 'float' ? time * 0.45 : 0),
        part.rotation[2],
      );
      scratch.scale.set(...part.scale);
      scratch.updateMatrix();
      mesh.setMatrixAt(instanceIndex, scratch.matrix);
      dirty.add(key);
    }
    for (const key of dirty) {
      const mesh = meshesRef.current[key];
      if (mesh) mesh.instanceMatrix.needsUpdate = true;
    }
    glowMaterial.emissiveIntensity = 0.72 + Math.sin(time * 2.1) * 0.16;
  });

  return (
    <group name="era-time-props">
      {buckets.map((bucket) => (
        <instancedMesh
          key={bucket.key}
          ref={(mesh) => {
            meshesRef.current[bucket.key] = mesh;
          }}
          args={[geometries[bucket.shape], materialsBySurface[bucket.surface], bucket.items.length]}
          castShadow={quality !== 'low' && bucket.surface !== 'glass'}
          receiveShadow={bucket.surface !== 'glow' && bucket.surface !== 'glass'}
          frustumCulled={true}
          raycast={NO_RAYCAST}
          name={`time-props-${bucket.key}`}
        />
      ))}
    </group>
  );
});
