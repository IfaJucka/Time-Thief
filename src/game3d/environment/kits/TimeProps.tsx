import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TimelineEra, WorldId } from '../../../shared';
import { getQualitySettings, type QualityTier } from '../../config/quality';
import { useProceduralMaterial } from '../../materials/proceduralTextures';
import type { LevelVisualBounds } from '../../levels';
import { getLevel1TimePropPlacements, getWorldTimePropPlacements, type TimePropKind } from './timePropPlacement';
import type { LevelState } from '../../../shared';

const NO_RAYCAST: THREE.Object3D['raycast'] = () => undefined;

type Surface = 'wood' | 'stone' | 'quartz' | 'leaf' | 'glow' | 'glass';
type Animation = 'float' | 'sand' | null;
type Rotation = readonly [number, number, number];

interface TimePropBlock {
  surface: Surface;
  position: readonly [number, number, number];
  scale: readonly [number, number, number];
  rotation: Rotation;
  animation: Animation;
  phase: number;
}

const SURFACES: readonly Surface[] = ['wood', 'stone', 'quartz', 'leaf', 'glow', 'glass'];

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

function buildBlocks(
  worldId: WorldId,
  era: TimelineEra,
  placements: readonly { kind: TimePropKind; position: { x: number; y: number; z: number } }[],
): TimePropBlock[] {
  const blocks: TimePropBlock[] = [];
  const add = (
    surface: Surface,
    origin: readonly [number, number, number],
    offset: readonly [number, number, number],
    scale: readonly [number, number, number] = [0.8, 0.8, 0.8],
    animation: Animation = null,
    phase = 0,
    rotation: Rotation = [0, 0, 0],
  ) => {
    blocks.push({
      surface,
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
    add('stone', origin, [0, 0.1, 0], [1.8, 0.2, 1.8]);

    switch (kind) {
      case 'clocktower':
        for (const x of [-0.65, 0.65]) {
          for (const z of [-0.65, 0.65]) {
            for (let y = 0.65; y <= 3.25; y += 0.85) add('stone', origin, [x, y, z], [0.38, 0.86, 0.38]);
          }
        }
        add('wood', origin, [0, 2.9, 0], [1.45, 0.28, 1.45]);
        add('quartz', origin, [0, 3.75, 0], [0.85, 0.8, 0.85]);
        add('glow', origin, [0, 2.35, 0.72], [0.46, 0.46, 0.12]);
        add('wood', origin, [0, 2.35, 0.79], [0.08, 0.42, 0.08]);
        break;
      case 'windmill':
        for (let y = 0.45; y <= 2.7; y += 0.75) add('wood', origin, [0, y, 0], [0.8, 0.78, 0.8]);
        add('wood', origin, [0, 3.15, 0.48], [0.18, 2.1, 0.18]);
        add('wood', origin, [0, 3.15, 0.5], [2.1, 0.18, 0.18]);
        add('wood', origin, [0, 3.15, 0.52], [0.18, 2.1, 0.18], null, 0, [0, 0, Math.PI / 4]);
        break;
      case 'well':
        for (let side = 0; side < 8; side += 1) {
          const angle = side * Math.PI / 4;
          add('stone', origin, [Math.cos(angle) * 0.72, 0.55, Math.sin(angle) * 0.72], [0.48, 0.65, 0.48]);
        }
        add('wood', origin, [0, 1.25, 0], [1.45, 0.18, 0.18]);
        add('glow', origin, [0, 0.32, 0], [0.72, 0.08, 0.72]);
        break;
      case 'lantern':
      case 'streetlamp':
        add('stone', origin, [0, 0.42, 0], [0.82, 0.3, 0.82]);
        add(kind === 'lantern' ? 'wood' : 'quartz', origin, [0, 1.35, 0], [0.2, 1.65, 0.2]);
        add('glow', origin, [0, 2.25, 0], [0.54, 0.42, 0.54], 'float', index * 0.7);
        add('wood', origin, [0, 2.52, 0], [0.72, 0.12, 0.72]);
        break;
      case 'hay':
        for (let x = -1; x <= 1; x += 1) {
          for (let z = -1; z <= 1; z += 1) {
            if (Math.abs(x) + Math.abs(z) < 3) add('wood', origin, [x * 0.46, 0.55 + (Math.abs(x) === 1 ? 0.55 : 0), z * 0.46], [0.88, 0.82, 0.88]);
          }
        }
        break;
      case 'fence':
        for (let x = -2; x <= 2; x += 1) {
          add('wood', origin, [x * 0.7, 0.62, 0], [0.22, 1.05, 0.22]);
          if (x < 2) add('wood', origin, [x * 0.7 + 0.35, 0.45, 0], [0.72, 0.16, 0.18]);
        }
        break;
      case 'bench':
        add('wood', origin, [0, 0.72, 0], [1.9, 0.18, 0.62]);
        add('wood', origin, [0, 1.15, -0.24], [1.9, 0.7, 0.16]);
        for (const x of [-0.65, 0.65]) add('stone', origin, [x, 0.35, 0], [0.22, 0.72, 0.24]);
        break;
      case 'sign':
      case 'broken-sign':
        add('wood', origin, [0, 0.9, 0], [0.18, 1.8, 0.18]);
        add('stone', origin, [0.12, 1.65, 0], [1.35, 0.72, 0.16], null, 0, [0, 0, kind === 'broken-sign' ? -0.18 : 0]);
        add(era === 'FUTURE' ? 'glow' : 'leaf', origin, [0.12, 1.65, 0.11], [0.56, 0.12, 0.08]);
        break;
      case 'powerline':
        for (const x of [-1.25, 1.25]) {
          add('stone', origin, [x, 1.5, 0], [0.22, 3, 0.22]);
          add('wood', origin, [x, 2.65, 0], [1.25, 0.16, 0.16]);
        }
        for (let segment = 0; segment < 5; segment += 1) add('glow', origin, [-1 + segment * 0.5, 2.35 - Math.sin(segment / 4 * Math.PI) * 0.35, 0], [0.28, 0.08, 0.08], 'float', segment);
        break;
      case 'sundial':
        add('stone', origin, [0, 0.32, 0], [1.7, 0.28, 1.7]);
        add('quartz', origin, [0, 0.85, 0], [0.18, 1.05, 0.18], null, 0, [0, 0, 0.38]);
        for (let ray = 0; ray < 8; ray += 1) {
          const angle = ray * Math.PI / 4;
          add('glow', origin, [Math.cos(angle) * 0.62, 0.5, Math.sin(angle) * 0.62], [0.18, 0.08, 0.18]);
        }
        break;
      case 'gear':
        for (let tooth = 0; tooth < 8; tooth += 1) {
          const angle = tooth * Math.PI / 4;
          add('quartz', origin, [Math.cos(angle) * 0.78, 0.75, Math.sin(angle) * 0.78], [0.42, 0.42, 0.42], 'float', tooth * 0.25);
        }
        add('glow', origin, [0, 0.75, 0], [0.66, 0.66, 0.66]);
        break;
      case 'island':
        for (let x = -1; x <= 1; x += 1) {
          for (let z = -1; z <= 1; z += 1) {
            add('stone', origin, [x * 0.55, 1.2 + ((x + z) % 2) * 0.25, z * 0.55], [0.88, 0.65, 0.88], 'float', index + x + z);
          }
        }
        add('leaf', origin, [0, 1.72, 0], [0.62, 0.32, 0.62]);
        break;
      case 'quartz-tower':
      case 'pylon':
        for (let y = 0.45; y < (kind === 'pylon' ? 3.9 : 3.3); y += 0.65) {
          add('quartz', origin, [0, y, 0], [0.68, 0.62, 0.68]);
          if (y % 1.3 < 0.1) add('glow', origin, [0, y, 0.38], [0.22, 0.22, 0.12]);
        }
        break;
      case 'arch':
        for (const x of [-1.15, 1.15]) {
          for (let y = 0.5; y <= 2.5; y += 0.65) add('quartz', origin, [x, y, 0], [0.42, 0.62, 0.42]);
        }
        for (let x = -0.8; x <= 0.8; x += 0.5) add('glow', origin, [x, 2.95, 0], [0.48, 0.22, 0.4], 'float', x);
        break;
      case 'crystal':
      case 'fragment':
        for (let shard = 0; shard < 5; shard += 1) {
          const angle = shard * Math.PI * 2 / 5;
          add('quartz', origin, [Math.cos(angle) * 0.72, 0.9 + (shard % 3) * 0.45, Math.sin(angle) * 0.72], [0.38, 0.95, 0.38], 'float', shard * 0.8, [0, 0, (shard % 2 ? 0.3 : -0.3)]);
          add('glow', origin, [Math.cos(angle) * 0.72, 0.9 + (shard % 3) * 0.45, Math.sin(angle) * 0.72], [0.13, 0.5, 0.13], 'float', shard * 0.8);
        }
        break;
      case 'circuit':
        for (let block = -2; block <= 2; block += 1) {
          add('quartz', origin, [block * 0.48, 0.22, 0], [0.46, 0.16, 0.46]);
          add('glow', origin, [block * 0.48, 0.32, 0], [0.24, 0.05, 0.24], 'float', block * 0.3);
        }
        break;
      case 'hourglass':
        for (const y of [0.5, 1.4, 2.3, 3.2]) {
          add('stone', origin, [0, y, 0], [1.1 - Math.abs(y - 1.85) * 0.18, 0.18, 1.1 - Math.abs(y - 1.85) * 0.18]);
        }
        for (const x of [-0.58, 0.58]) {
          for (const z of [-0.58, 0.58]) add('glass', origin, [x, 1.85, z], [0.15, 1.55, 0.15]);
        }
        add('glass', origin, [0, 1.75, 0], [0.56, 0.82, 0.56]);
        add('glow', origin, [0, 1.65, 0], [0.34, 0.18, 0.34], 'sand', index * 0.6);
        break;
      case 'reef':
        for (let coral = 0; coral < 8; coral += 1) {
          const x = (coral % 4 - 1.5) * 0.42;
          const z = (Math.floor(coral / 4) - 0.5) * 0.5;
          add(coral % 3 === 0 ? 'glow' : 'leaf', origin, [x, 0.42 + (coral % 3) * 0.5, z], [0.34, 0.62 + (coral % 2) * 0.22, 0.34], 'float', coral * 0.4);
        }
        break;
      case 'clock-disc':
        for (let mark = 0; mark < 12; mark += 1) {
          const angle = mark * Math.PI / 6;
          add(mark % 3 === 0 ? 'glow' : 'quartz', origin, [Math.cos(angle) * 1.15, 1.2, Math.sin(angle) * 1.15], [0.28, 0.24, 0.28], 'float', angle);
        }
        add('stone', origin, [0, 0.95, 0], [1.8, 0.18, 1.8], 'float', index);
        add('glow', origin, [0, 1.35, 0], [0.12, 0.78, 0.12], 'float', index * 0.2);
        break;
    }
  });
  return blocks;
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
  const meshesRef = useRef<Array<THREE.InstancedMesh | null>>([]);
  const scratch = useMemo(() => new THREE.Object3D(), []);
  const dirtySurfaces = useMemo(() => new Uint8Array(SURFACES.length), []);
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
  const placements = useMemo(() => {
    const objectPositions = levelOne
      ? []
      : Object.values(level.objects).map((object) => object.position);
    const candidates = levelOne
      ? getLevel1TimePropPlacements(era)
      : getWorldTimePropPlacements(bounds, objectPositions, era);
    const maxSites = worldId === 'world-1'
      ? settings.timePropCount
      : Math.min(settings.timePropCount, 3);
    return candidates.slice(0, maxSites);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bounds, era, levelOne, objectPositionsKey, settings.timePropCount, worldId]);
  const blocks = useMemo(
    () => buildBlocks(worldId, era, placements),
    [era, placements, worldId],
  );
  const blocksBySurface = useMemo(
    () => SURFACES.map((surface) => blocks.filter((block) => block.surface === surface)),
    [blocks],
  );
  const animatedBlocks = useMemo(
    () => blocksBySurface.flatMap((surfaceBlocks, surfaceIndex) =>
      surfaceBlocks.flatMap((block, instanceIndex) =>
        block.animation ? [{ block, instanceIndex, surfaceIndex }] : [],
      ),
    ).slice(0, settings.timePropCount * 3),
    [blocksBySurface, settings.timePropCount],
  );

  const woodMaterial = useProceduralMaterial('wood', era === 'PAST' ? '#B88048' : '#9A9F9F', settings.textureSize, 1);
  const stoneMaterial = useProceduralMaterial('cobble', '#C2CBD0', settings.textureSize, 1);
  const quartzMaterial = useProceduralMaterial('quartz', era === 'FUTURE' ? '#C3B9F0' : '#E5E8DF', settings.textureSize, 1);
  const leafMaterial = useProceduralMaterial('leaves', era === 'FUTURE' ? '#64CFC6' : '#71B85B', settings.textureSize, 1);
  const glowMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({
      color: era === 'FUTURE' ? '#9CECF0' : '#74DDE0',
      emissive: era === 'FUTURE' ? '#70DDE4' : '#48CFD5',
      emissiveIntensity: 0.82,
      roughness: 0.65,
      flatShading: true,
    }),
    [era],
  );
  const glassMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({
      color: '#A8EDF0',
      emissive: '#3BCFD3',
      emissiveIntensity: 0.12,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      roughness: 0.5,
      flatShading: true,
    }),
    [],
  );
  const materials = [woodMaterial, stoneMaterial, quartzMaterial, leafMaterial, glowMaterial, glassMaterial];
  const geometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);

  useEffect(() => {
    blocksBySurface.forEach((surfaceBlocks, surfaceIndex) => {
      const mesh = meshesRef.current[surfaceIndex];
      if (!mesh) return;
      surfaceBlocks.forEach((block, index) => {
        scratch.position.set(...block.position);
        scratch.rotation.set(...block.rotation);
        scratch.scale.set(...block.scale);
        scratch.updateMatrix();
        mesh.setMatrixAt(index, scratch.matrix);
      });
      mesh.count = surfaceBlocks.length;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    });
  }, [blocksBySurface, scratch]);

  useEffect(() => () => {
    geometry.dispose();
    glowMaterial.dispose();
    glassMaterial.dispose();
  }, [geometry, glowMaterial, glassMaterial]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    dirtySurfaces.fill(0);
    for (const { block, instanceIndex, surfaceIndex } of animatedBlocks) {
      const mesh = meshesRef.current[surfaceIndex];
      if (!mesh) continue;
      const offset = block.animation === 'sand'
        ? (time * 0.7 + block.phase) % 1.2
        : Math.sin(time * 0.75 + block.phase) * 0.13;
      scratch.position.set(
        block.position[0],
        block.position[1] + (block.animation === 'sand' ? -offset : offset),
        block.position[2],
      );
      scratch.rotation.set(
        block.rotation[0],
        block.rotation[1] + (block.animation === 'float' ? time * 0.35 : 0),
        block.rotation[2],
      );
      scratch.scale.set(...block.scale);
      scratch.updateMatrix();
      mesh.setMatrixAt(instanceIndex, scratch.matrix);
      dirtySurfaces[surfaceIndex] = 1;
    }
    dirtySurfaces.forEach((dirty, surfaceIndex) => {
      if (dirty) meshesRef.current[surfaceIndex]!.instanceMatrix.needsUpdate = true;
    });
    glowMaterial.emissiveIntensity = 0.68 + Math.sin(time * 2.1) * 0.16;
  });

  return (
    <group name="era-time-props">
      {SURFACES.map((surface, index) => (
        <instancedMesh
          key={surface}
          ref={(mesh) => { meshesRef.current[index] = mesh; }}
          args={[geometry, materials[index]!, Math.max(1, blocksBySurface[index]!.length)]}
          castShadow={quality !== 'low' && surface !== 'glass'}
          receiveShadow={surface !== 'glow' && surface !== 'glass'}
          frustumCulled={false}
          raycast={NO_RAYCAST}
          name={`time-props-${surface}`}
        />
      ))}
    </group>
  );
});
