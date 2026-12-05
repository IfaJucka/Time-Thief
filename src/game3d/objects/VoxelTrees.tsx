import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { TimelineEra, WorldPosition, TreeGrowthState } from '../../shared';
import { getQualitySettings, type QualityTier } from '../config/quality';
import { usePbrMaterial } from '../materials/pbrMaterialLibrary';
import type { LevelVisualBounds } from '../levels';
import { buildRealisticTreeGeometry } from './realisticTreeGeometry';
import type { VoxelTreeForm } from './treeBuilder';

const NO_RAYCAST: THREE.Object3D['raycast'] = () => undefined;
const SHARED_TRANSFORM = new THREE.Object3D();
const SHARED_COLOR = new THREE.Color();

function getLeafPalette(era: TimelineEra): readonly string[] {
  return era === 'FUTURE'
    ? ['#3EB7A8', '#58C7BB', '#7D68C8']
    : era === 'PRESENT'
      ? ['#548A45', '#679E53', '#A6884A']
      : ['#4D8C3F', '#61A04B', '#79B258'];
}

function attachWindSwayShader(
  material: THREE.MeshStandardMaterial,
  timeUniform: { value: number },
  amplitude: number,
): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = timeUniform;
    shader.uniforms.uWindAmp = { value: amplitude };
    shader.vertexShader = `
      uniform float uWindTime;
      uniform float uWindAmp;
      ${shader.vertexShader}
    `.replace(
      '#include <begin_vertex>',
      `
        #include <begin_vertex>
        float windHeight = max(0.0, transformed.y - 1.0);
        float sway = sin(uWindTime * 1.65 + transformed.x * 0.9 + transformed.z * 0.7) * uWindAmp * windHeight;
        transformed.x += sway;
        transformed.z += sway * 0.55;
      `,
    );
  };
  material.customProgramCacheKey = () => `tree-wind-${amplitude.toFixed(3)}`;
  material.needsUpdate = true;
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
  const fallingLeafRef = useRef<THREE.InstancedMesh>(null);
  const scratch = useMemo(() => new THREE.Object3D(), []);
  const windTimeUniform = useMemo(() => ({ value: 0 }), []);
  const settings = getQualitySettings(quality);

  const treeGeom = useMemo(
    () => buildRealisticTreeGeometry(seed, form, quality),
    [form, quality, seed],
  );
  const fallingLeafGeom = useMemo(() => {
    const geom = new THREE.PlaneGeometry(0.18, 0.12);
    return geom;
  }, []);

  const barkColor =
    growth === 'DEPLETED_TREE'
      ? '#73685A'
      : era === 'FUTURE'
        ? '#6D5878'
        : '#735135';
  const targetBarkColor = useMemo(() => new THREE.Color(barkColor), [barkColor]);
  const leafPalette = useMemo(() => getLeafPalette(era), [era]);
  const targetLeafTint = useMemo(
    () =>
      new THREE.Color(
        growth === 'DEPLETED_TREE' ? '#707368' : leafPalette[0]!,
      ),
    [growth, leafPalette],
  );

  const barkMaterial = usePbrMaterial({
    kind: 'bark',
    color: '#FFFFFF',
    resolution: settings.textureSize,
    roughness: 0.9,
  });
  const leafMaterial = usePbrMaterial({
    kind: 'leaves',
    color: '#FFFFFF',
    resolution: settings.textureSize,
    roughness: 0.68,
  });

  useEffect(() => {
    if (quality !== 'low') {
      attachWindSwayShader(leafMaterial, windTimeUniform, 0.032);
    }
  }, [leafMaterial, quality, windTimeUniform]);

  const fruitMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: era === 'FUTURE' ? '#B7A1FF' : era === 'PRESENT' ? '#D69A50' : '#E0BC4B',
        emissive: era === 'FUTURE' ? '#7C6CD1' : '#3C5920',
        emissiveIntensity: era === 'FUTURE' ? 0.35 : 0.08,
        roughness: 0.55,
      }),
    [era],
  );

  const fallingCount = settings.enableExtras ? 6 : 2;
  const hasLeaves = growth !== 'DORMANT_SEED' && growth !== 'INFUSED_SPROUT';
  const canopyScale =
    growth === 'DEPLETED_TREE'
      ? 0.58
      : growth === 'YOUNG_TREE'
        ? 0.72
        : 1.0;

  useEffect(() => {
    return () => {
      treeGeom.wood.dispose();
      treeGeom.leaves.dispose();
      treeGeom.fruit.dispose();
      treeGeom.rootBridge.dispose();
      fallingLeafGeom.dispose();
      fruitMaterial.dispose();
    };
  }, [fallingLeafGeom, fruitMaterial, treeGeom]);

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    windTimeUniform.value = time;
    barkMaterial.color.lerp(targetBarkColor, 0.06);
    leafMaterial.color.lerp(targetLeafTint, 0.06);
    leafMaterial.emissive.set(
      era === 'FUTURE' ? '#2FA8A2' : highlighted ? '#42D9D0' : '#000000',
    );
    leafMaterial.emissiveIntensity =
      era === 'FUTURE'
        ? 0.16 + Math.sin(time * 2.4) * 0.06
        : highlighted
          ? 0.22 + Math.sin(time * 4) * 0.08
          : 0;

    if (fallingLeafRef.current) {
      const active = growth === 'MATURE_TREE' || growth === 'GIANT_TREE_ROOT_BRIDGE';
      fallingLeafRef.current.visible = active && era !== 'FUTURE';
      if (fallingLeafRef.current.visible) {
        for (let index = 0; index < fallingCount; index += 1) {
          const cycle = (time * 0.18 + index / fallingCount) % 1;
          scratch.position.set(
            Math.sin(time * 0.4 + index) * 1.45,
            4.1 - cycle * 4.0,
            Math.cos(time * 0.31 + index * 2) * 1.35,
          );
          scratch.rotation.set(cycle * 3, time * 0.5 + index, cycle * 2);
          scratch.scale.setScalar(1.0);
          scratch.updateMatrix();
          fallingLeafRef.current.setMatrixAt(index, scratch.matrix);
        }
        fallingLeafRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group name="realistic-tree-model">
      <mesh
        geometry={treeGeom.wood}
        material={barkMaterial}
        castShadow
        receiveShadow
        frustumCulled={true}
        name="realistic-tree-trunk-branches"
      />
      {hasLeaves && (
        <mesh
          geometry={treeGeom.leaves}
          material={leafMaterial}
          scale={[canopyScale, canopyScale, canopyScale]}
          castShadow={quality !== 'low'}
          receiveShadow
          frustumCulled={true}
          raycast={NO_RAYCAST}
          name="realistic-tree-canopy"
        />
      )}
      {showFruit && (
        <mesh
          geometry={treeGeom.fruit}
          material={fruitMaterial}
          frustumCulled={true}
          raycast={NO_RAYCAST}
          name="realistic-tree-fruit"
        />
      )}
      {showRootBridge && (
        <mesh
          geometry={treeGeom.rootBridge}
          material={barkMaterial}
          castShadow
          receiveShadow
          frustumCulled={true}
          name="realistic-giant-root-bridge"
        />
      )}
      <instancedMesh
        ref={fallingLeafRef}
        args={[fallingLeafGeom, leafMaterial, fallingCount]}
        frustumCulled={true}
        raycast={NO_RAYCAST}
        name="realistic-falling-leaves"
      />
    </group>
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
  const oakWoodRef = useRef<THREE.InstancedMesh>(null);
  const oakLeafRef = useRef<THREE.InstancedMesh>(null);
  const pineWoodRef = useRef<THREE.InstancedMesh>(null);
  const pineLeafRef = useRef<THREE.InstancedMesh>(null);
  const windTimeUniform = useMemo(() => ({ value: 0 }), []);

  const settings = getQualitySettings(quality);
  const leafPalette = useMemo(() => getLeafPalette(era), [era]);

  const woodMaterial = usePbrMaterial({
    kind: 'bark',
    color: era === 'FUTURE' ? '#6D5878' : '#735135',
    resolution: settings.textureSize,
    roughness: 0.9,
  });
  const leafMaterial = usePbrMaterial({
    kind: 'leaves',
    color: '#FFFFFF',
    resolution: settings.textureSize,
    roughness: 0.7,
  });

  useEffect(() => {
    if (quality !== 'low') {
      attachWindSwayShader(leafMaterial, windTimeUniform, 0.025);
    }
  }, [leafMaterial, quality, windTimeUniform]);

  const oakGeom = useMemo(
    () => buildRealisticTreeGeometry(`scatter-oak-${era}`, 'oak', quality),
    [era, quality],
  );
  const pineGeom = useMemo(
    () => buildRealisticTreeGeometry(`scatter-pine-${era}`, 'pine', quality),
    [era, quality],
  );

  useEffect(() => {
    return () => {
      oakGeom.wood.dispose();
      oakGeom.leaves.dispose();
      oakGeom.fruit.dispose();
      oakGeom.rootBridge.dispose();
      pineGeom.wood.dispose();
      pineGeom.leaves.dispose();
      pineGeom.fruit.dispose();
      pineGeom.rootBridge.dispose();
    };
  }, [oakGeom, pineGeom]);

  const { oakSites, pineSites } = useMemo(() => {
    const defaultSites: WorldPosition[] = [
      { x: bounds.minX + 3.5, y: 0, z: bounds.minZ + 3.5 },
      { x: bounds.maxX - 3.5, y: 0, z: bounds.minZ + 3.5 },
      { x: bounds.minX + 3.5, y: 0, z: bounds.maxZ - 3.5 },
      { x: bounds.maxX - 3.5, y: 0, z: bounds.maxZ - 3.5 },
      { x: bounds.minX + 6, y: 0, z: bounds.minZ + 5.5 },
      { x: bounds.maxX - 6, y: 0, z: bounds.maxZ - 5.5 },
      { x: bounds.minX + 6, y: 0, z: bounds.maxZ - 5.5 },
      { x: bounds.maxX - 6, y: 0, z: bounds.minZ + 5.5 },
    ];
    const selected = fixedSites
      ? fixedSites.slice(0, settings.treeCount).map((site) => ({
          position: site.position,
          scale: site.scale,
          rotationY: site.rotationY ?? 0,
        }))
      : defaultSites
          .filter(
            (site) =>
              Math.abs(site.z) > 3 &&
              objects.every((object) => Math.hypot(object.x - site.x, object.z - site.z) > 3),
          )
          .slice(0, settings.treeCount)
          .map((position, index) => ({
            position,
            scale: 0.78 + (index % 3) * 0.14,
            rotationY: index * 0.85,
          }));

    const oaks: typeof selected = [];
    const pines: typeof selected = [];
    selected.forEach((site, idx) => {
      if ((idx + (era === 'PRESENT' ? 1 : 0)) % 2 === 0) {
        oaks.push(site);
      } else {
        pines.push(site);
      }
    });
    return { oakSites: oaks, pineSites: pines };
  }, [bounds, era, fixedSites, objects, settings.treeCount]);

  useEffect(() => {
    const populate = (
      woodMesh: THREE.InstancedMesh | null,
      leafMesh: THREE.InstancedMesh | null,
      items: typeof oakSites,
    ) => {
      if (!woodMesh || !leafMesh) return;
      items.forEach((item, index) => {
        SHARED_TRANSFORM.position.set(item.position.x, item.position.y, item.position.z);
        SHARED_TRANSFORM.rotation.set(0, item.rotationY, 0);
        SHARED_TRANSFORM.scale.setScalar(item.scale);
        SHARED_TRANSFORM.updateMatrix();
        woodMesh.setMatrixAt(index, SHARED_TRANSFORM.matrix);
        leafMesh.setMatrixAt(index, SHARED_TRANSFORM.matrix);
        SHARED_COLOR.set(leafPalette[index % leafPalette.length]!);
        leafMesh.setColorAt(index, SHARED_COLOR);
      });
      woodMesh.count = items.length;
      leafMesh.count = items.length;
      woodMesh.instanceMatrix.needsUpdate = true;
      leafMesh.instanceMatrix.needsUpdate = true;
      if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
      woodMesh.computeBoundingSphere();
      leafMesh.computeBoundingSphere();
    };

    populate(oakWoodRef.current, oakLeafRef.current, oakSites);
    populate(pineWoodRef.current, pineLeafRef.current, pineSites);
  }, [leafPalette, oakSites, pineSites]);

  useFrame(({ clock }) => {
    windTimeUniform.value = clock.elapsedTime;
  });

  return (
    <group name="instanced-realistic-trees">
      {oakSites.length > 0 && (
        <>
          <instancedMesh
            ref={oakWoodRef}
            args={[oakGeom.wood, woodMaterial, oakSites.length]}
            castShadow={quality !== 'low'}
            receiveShadow
            frustumCulled={true}
            raycast={NO_RAYCAST}
            name="instanced-oak-trunks"
          />
          <instancedMesh
            ref={oakLeafRef}
            args={[oakGeom.leaves, leafMaterial, oakSites.length]}
            castShadow={quality === 'high'}
            receiveShadow
            frustumCulled={true}
            raycast={NO_RAYCAST}
            name="instanced-oak-canopies"
          />
        </>
      )}
      {pineSites.length > 0 && (
        <>
          <instancedMesh
            ref={pineWoodRef}
            args={[pineGeom.wood, woodMaterial, pineSites.length]}
            castShadow={quality !== 'low'}
            receiveShadow
            frustumCulled={true}
            raycast={NO_RAYCAST}
            name="instanced-pine-trunks"
          />
          <instancedMesh
            ref={pineLeafRef}
            args={[pineGeom.leaves, leafMaterial, pineSites.length]}
            castShadow={quality === 'high'}
            receiveShadow
            frustumCulled={true}
            raycast={NO_RAYCAST}
            name="instanced-pine-canopies"
          />
        </>
      )}
    </group>
  );
});
