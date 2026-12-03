import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TimelineEra, WorldPosition, TreeGrowthState } from '../../shared';
import { getQualitySettings, type QualityTier } from '../config/quality';
import { useProceduralMaterial } from '../materials/proceduralTextures';
import type { LevelVisualBounds } from '../levels';
import { buildRootBridge, buildVoxelTree, type TreeCube, type VoxelTreeForm } from './treeBuilder';

const NO_RAYCAST: THREE.Object3D['raycast'] = () => undefined;
const SHARED_TRANSFORM = new THREE.Object3D();
const SHARED_COLOR = new THREE.Color();

function getLeafPalette(era: TimelineEra): readonly string[] {
  return era === 'FUTURE'
    ? ['#4EC6B7', '#70D5C9', '#8A75D8']
    : era === 'PRESENT'
      ? ['#71BA58', '#8ACD63', '#D7A65A']
      : ['#68A94B', '#80BC58', '#9BCB67'];
}

function matricesFor(
  mesh: THREE.InstancedMesh | null,
  cubes: readonly TreeCube[],
  colors?: readonly string[],
): void {
  if (!mesh) return;
  cubes.forEach((cube, index) => {
    SHARED_TRANSFORM.position.set(...cube.position);
    SHARED_TRANSFORM.scale.set(...cube.scale);
    SHARED_TRANSFORM.rotation.set(0, cube.variation * 0.17, 0);
    SHARED_TRANSFORM.updateMatrix();
    mesh.setMatrixAt(index, SHARED_TRANSFORM.matrix);
    if (colors) {
      SHARED_COLOR.set(colors[cube.variation % colors.length]!);
      mesh.setColorAt(index, SHARED_COLOR);
    }
  });
  mesh.count = cubes.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
}

export const VoxelTreeModel = memo(function VoxelTreeModel({
  seed,
  form = 'oak',
  era,
  growth,
  quality,
  highlighted = false,
  showRootBridge = false,
  showFruit = false,
}: {
  seed: string;
  form?: VoxelTreeForm;
  era: TimelineEra;
  growth?: TreeGrowthState;
  quality: QualityTier;
  highlighted?: boolean;
  showRootBridge?: boolean;
  showFruit?: boolean;
}) {
  const woodRef = useRef<THREE.InstancedMesh>(null);
  const leafRef = useRef<THREE.InstancedMesh>(null);
  const fruitRef = useRef<THREE.InstancedMesh>(null);
  const bridgeRootRef = useRef<THREE.InstancedMesh>(null);
  const fallingLeafRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.Group>(null);
  const scratch = useMemo(() => new THREE.Object3D(), []);
  const shape = useMemo(() => buildVoxelTree(seed, form), [form, seed]);
  const bridgeRoots = useMemo(() => buildRootBridge(seed), [seed]);
  const settings = getQualitySettings(quality);
  const leafPalette = useMemo(() => getLeafPalette(era), [era]);
  const targetLeafTint = useMemo(
    () => new THREE.Color(growth === 'DEPLETED_TREE' ? '#9B9A8D' : '#FFFFFF'),
    [growth],
  );
  const unitBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const barkColor = growth === 'DEPLETED_TREE'
    ? '#9D8F7A'
    : era === 'FUTURE'
      ? '#9E7C9F'
      : '#A87343';
  const targetBarkColor = useMemo(() => new THREE.Color(barkColor), [barkColor]);
  const barkMaterial = useProceduralMaterial('bark', '#FFFFFF', settings.textureSize, 1);
  const leafMaterial = useProceduralMaterial('leaves', '#FFFFFF', settings.textureSize, 1);
  const fruitMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({
      color: era === 'FUTURE' ? '#B7A1FF' : era === 'PRESENT' ? '#E1A65C' : '#E8C75B',
      emissive: era === 'FUTURE' ? '#7C6CD1' : '#7C9D38',
      emissiveIntensity: era === 'FUTURE' ? 0.34 : 0.08,
      roughness: 0.8,
      flatShading: true,
    }),
    [era],
  );
  const fallingCount = settings.enableExtras ? 6 : 2;
  const visibleLeafCount = growth === 'DEPLETED_TREE'
    ? Math.max(2, Math.floor(shape.leaves.length * 0.22))
    : growth === 'YOUNG_TREE'
      ? Math.max(2, Math.floor(shape.leaves.length * 0.58))
      : growth === 'INFUSED_SPROUT'
        ? Math.min(2, shape.leaves.length)
        : growth === 'DORMANT_SEED'
          ? 0
          : shape.leaves.length;

  useEffect(() => {
    matricesFor(woodRef.current, shape.wood);
    matricesFor(leafRef.current, shape.leaves, leafPalette);
    matricesFor(fruitRef.current, shape.fruit);
    matricesFor(bridgeRootRef.current, bridgeRoots);
    if (leafRef.current) leafRef.current.count = visibleLeafCount;
  }, [bridgeRoots, leafPalette, shape, visibleLeafCount]);

  useEffect(() => () => {
    fruitMaterial.dispose();
    unitBox.dispose();
  }, [fruitMaterial, unitBox]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    barkMaterial.color.lerp(targetBarkColor, 0.04);
    if (canopyRef.current) {
      canopyRef.current.rotation.z = Math.sin(time * 0.7 + seed.length) * 0.018;
      canopyRef.current.rotation.x = Math.cos(time * 0.53 + seed.length) * 0.012;
    }
    if (leafRef.current) {
      leafRef.current.visible = visibleLeafCount > 0;
      leafMaterial.color.lerp(targetLeafTint, 0.04);
      leafMaterial.emissive.set(era === 'FUTURE' ? '#38CFC8' : highlighted ? '#42D9D0' : '#000000');
      leafMaterial.emissiveIntensity = era === 'FUTURE'
        ? 0.2 + Math.sin(time * 2.4) * 0.08
        : highlighted ? 0.24 + Math.sin(time * 4) * 0.1 : 0;
    }
    if (bridgeRootRef.current) {
      bridgeRootRef.current.visible = showRootBridge;
    }
    if (fruitRef.current) {
      fruitRef.current.visible = showFruit;
    }
    if (fallingLeafRef.current) {
      const active = growth === 'MATURE_TREE' || growth === 'GIANT_TREE_ROOT_BRIDGE';
      fallingLeafRef.current.visible = active && era !== 'FUTURE';
      for (let index = 0; index < fallingCount; index += 1) {
        const cycle = (time * 0.18 + index / fallingCount) % 1;
        scratch.position.set(
          Math.sin(time * 0.4 + index) * 1.35,
          4 - cycle * 4,
          Math.cos(time * 0.31 + index * 2) * 1.25,
        );
        scratch.rotation.set(cycle * 3, time * 0.5 + index, cycle * 2);
        scratch.scale.setScalar(0.18);
        scratch.updateMatrix();
        fallingLeafRef.current.setMatrixAt(index, scratch.matrix);
      }
      fallingLeafRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <instancedMesh
        ref={woodRef}
        args={[unitBox, barkMaterial, Math.max(1, shape.wood.length)]}
        castShadow
        receiveShadow
        frustumCulled={false}
        name="voxel-tree-bark-branches-roots"
      />
      <group ref={canopyRef}>
        <instancedMesh
          ref={leafRef}
          args={[unitBox, leafMaterial, Math.max(1, shape.leaves.length)]}
          castShadow={quality !== 'low'}
          receiveShadow
          frustumCulled={false}
          raycast={NO_RAYCAST}
          name="voxel-tree-layered-leaves"
        />
      </group>
      <instancedMesh
        ref={fruitRef}
        args={[unitBox, fruitMaterial, Math.max(1, shape.fruit.length)]}
        frustumCulled={false}
        raycast={NO_RAYCAST}
        name="voxel-tree-fruit-cubes"
      />
      <instancedMesh
        ref={bridgeRootRef}
        args={[unitBox, barkMaterial, bridgeRoots.length]}
        castShadow
        receiveShadow
        visible={showRootBridge}
        frustumCulled={false}
        name="voxel-giant-root-bridge"
      />
      <instancedMesh
        ref={fallingLeafRef}
        args={[unitBox, leafMaterial, fallingCount]}
        frustumCulled={false}
        raycast={NO_RAYCAST}
        name="voxel-falling-leaves"
      />
    </>
  );
});

export const VoxelTreeScatter = memo(function VoxelTreeScatter({
  bounds,
  objects,
  era,
  quality,
  fixedSites,
}: {
  bounds: LevelVisualBounds;
  objects: readonly WorldPosition[];
  era: TimelineEra;
  quality: QualityTier;
  fixedSites?: readonly { position: WorldPosition; scale: number; rotationY?: number }[];
}) {
  const woodRef = useRef<THREE.InstancedMesh>(null);
  const leafRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.Group>(null);
  const settings = getQualitySettings(quality);
  const leafPalette = useMemo(() => getLeafPalette(era), [era]);
  const woodMaterial = useProceduralMaterial('bark', '#A87343', settings.textureSize, 1);
  const leafMaterial = useProceduralMaterial('leaves', '#FFFFFF', settings.textureSize, 1);
  const geometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const trees = useMemo(() => {
    const forms: readonly VoxelTreeForm[] = ['oak', 'pine', 'bush'];
    const sites: WorldPosition[] = [
      { x: bounds.minX + 3.5, y: 0, z: bounds.minZ + 3.5 },
      { x: bounds.maxX - 3.5, y: 0, z: bounds.minZ + 3.5 },
      { x: bounds.minX + 3.5, y: 0, z: bounds.maxZ - 3.5 },
      { x: bounds.maxX - 3.5, y: 0, z: bounds.maxZ - 3.5 },
      { x: bounds.minX + 6, y: 0, z: bounds.minZ + 5.5 },
      { x: bounds.maxX - 6, y: 0, z: bounds.maxZ - 5.5 },
      { x: bounds.minX + 6, y: 0, z: bounds.maxZ - 5.5 },
      { x: bounds.maxX - 6, y: 0, z: bounds.minZ + 5.5 },
    ];
    const selectedSites = fixedSites
      ? fixedSites.slice(0, settings.treeCount).map((site) => ({
          position: site.position,
          scale: site.scale,
          rotationY: site.rotationY ?? 0,
        }))
      : sites
      .filter((site) =>
        Math.abs(site.z) > 3 &&
        objects.every((object) => Math.hypot(object.x - site.x, object.z - site.z) > 3),
      )
      .slice(0, settings.treeCount)
      .map((position, index) => ({ position, scale: 0.72 + (index % 3) * 0.12, rotationY: index * 0.43 }));
    return selectedSites.map(({ position, scale, rotationY }, index) => {
        const form = forms[(index + (era === 'PAST' ? 0 : era === 'PRESENT' ? 1 : 2)) % forms.length]!;
        const seed = `${position.x}:${position.z}:${era}:${form}`;
        return {
          position,
          form,
          shape: buildVoxelTree(seed, form),
          scale,
          rotationY,
        };
      });
  }, [bounds, era, fixedSites, objects, settings.treeCount]);
  const woodCubes = useMemo(
    () => trees.flatMap((tree) => tree.shape.wood.map((cube) => ({ cube, tree }))),
    [trees],
  );
  const leafCubes = useMemo(
    () => trees.flatMap((tree) => tree.shape.leaves.map((cube) => ({ cube, tree }))),
    [trees],
  );
  const scratch = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const setInstances = (
      mesh: THREE.InstancedMesh | null,
      items: typeof woodCubes,
      colors?: readonly string[],
    ) => {
      if (!mesh) return;
      items.forEach(({ cube, tree }, index) => {
        scratch.position.set(
          tree.position.x + cube.position[0] * tree.scale,
          tree.position.y + cube.position[1] * tree.scale,
          tree.position.z + cube.position[2] * tree.scale,
        );
        scratch.scale.set(
          cube.scale[0] * tree.scale,
          cube.scale[1] * tree.scale,
          cube.scale[2] * tree.scale,
        );
        scratch.rotation.set(0, tree.rotationY, 0);
        scratch.updateMatrix();
        mesh.setMatrixAt(index, scratch.matrix);
        if (colors) {
          SHARED_COLOR.set(colors[cube.variation % colors.length]!);
          mesh.setColorAt(index, SHARED_COLOR);
        }
      });
      mesh.count = items.length;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    };
    setInstances(woodRef.current, woodCubes);
    setInstances(leafRef.current, leafCubes, leafPalette);
  }, [leafCubes, leafPalette, scratch, woodCubes]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ clock }) => {
    if (canopyRef.current) {
      canopyRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.65) * 0.012;
    }
  });

  return (
    <>
      <instancedMesh
        ref={woodRef}
        args={[geometry, woodMaterial, Math.max(1, woodCubes.length)]}
        castShadow={quality !== 'low'}
        receiveShadow
        frustumCulled={false}
        raycast={NO_RAYCAST}
        name="instanced-scenery-tree-wood"
      />
      <group ref={canopyRef}>
        <instancedMesh
          ref={leafRef}
          args={[geometry, leafMaterial, Math.max(1, leafCubes.length)]}
          castShadow={quality === 'high'}
          receiveShadow
          frustumCulled={false}
          raycast={NO_RAYCAST}
          name="instanced-scenery-tree-leaves"
        />
      </group>
    </>
  );
});
