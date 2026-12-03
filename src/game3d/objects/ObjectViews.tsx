import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type {
  EnergyWellDefinition,
  EraObjectState,
  TimelineEra,
  TreeGrowthState,
  WorldObject,
} from '../../shared';
import { DARK_CHRONO_COLORS } from '../../shared';
import {
  getQualitySettings,
  type QualityTier,
} from '../config/quality';
import { useProceduralMaterial } from '../materials/proceduralTextures';
import { VoxelTreeModel } from './VoxelTrees';

export interface ObjectVisualFlags {
  isFocused: boolean;
  isHovered: boolean;
  isTutorialHighlighted: boolean;
  rejectedUntilMs: number;
  hintText: string | null;
  hintHeight?: number;
  onHoverChange?: (objectId: string | null) => void;
  onInspectClick?: (objectId: string) => void;
}

function getTreeTargets(
  growth: TreeGrowthState | undefined,
  era: TimelineEra,
): {
  trunkScale: number;
  canopyScale: number;
  sproutScale: number;
  canopyColor: string;
} {
  switch (growth) {
    case 'DORMANT_SEED':
      return {
        trunkScale: 0,
        canopyScale: 0,
        sproutScale: 0.001,
        canopyColor: '#78B956',
      };
    case 'INFUSED_SPROUT':
      return {
        trunkScale: 0.001,
        canopyScale: 0.001,
        sproutScale: 1,
        canopyColor: DARK_CHRONO_COLORS.CHRONO_CYAN,
      };
    case 'YOUNG_TREE':
      return {
        trunkScale: 0.62,
        canopyScale: 0.62,
        sproutScale: 0.001,
        canopyColor: '#78B956',
      };
    case 'DEPLETED_TREE':
      return {
        trunkScale: 0.9,
        canopyScale: 0.45,
        sproutScale: 0.001,
        canopyColor: '#A5A9B2',
      };
    case 'GIANT_TREE_ROOT_BRIDGE':
      return {
        trunkScale: 1.35,
        canopyScale: 1.35,
        sproutScale: 0.001,
        canopyColor: DARK_CHRONO_COLORS.TIMELINE_ACCENTS.FUTURE,
      };
    case 'MATURE_TREE':
    default:
      return {
        trunkScale: 1,
        canopyScale: 1,
        sproutScale: 0.001,
        canopyColor:
          era === 'PAST'
            ? DARK_CHRONO_COLORS.WORLD_ACCENTS['world-1'].secondary
            : '#2E5E59',
      };
  }
}

function InteractiveWrapper({
  id,
  position,
  flags,
  ringRadius,
  children,
}: {
  id: string;
  position: { x: number; y: number; z: number };
  flags: ObjectVisualFlags;
  ringRadius: number;
  children: ReactNode;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const proximityRingRef = useRef<THREE.Mesh>(null);
  const guideRingRef = useRef<THREE.Mesh>(null);

  const ringResources = useMemo(() => {
    const proxGeom = new THREE.RingGeometry(ringRadius * 0.85, ringRadius * 1.04, 28);
    const guideGeom = new THREE.RingGeometry(ringRadius * 1.06, ringRadius * 1.24, 28);
    const proxMat = new THREE.MeshBasicMaterial({
      color: DARK_CHRONO_COLORS.CHRONO_CYAN,
      transparent: true,
      opacity: 0.72,
    });
    const guideMat = new THREE.MeshBasicMaterial({
      color: DARK_CHRONO_COLORS.ANTIQUE_GOLD,
      transparent: true,
      opacity: 0.88,
    });
    return { proxGeom, guideGeom, proxMat, guideMat };
  }, [ringRadius]);

  useEffect(() => {
    return () => {
      ringResources.proxGeom.dispose();
      ringResources.guideGeom.dispose();
      ringResources.proxMat.dispose();
      ringResources.guideMat.dispose();
    };
  }, [ringResources]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const now = performance.now();

    if (rootRef.current) {
      if (flags.rejectedUntilMs > now) {
        const remaining = (flags.rejectedUntilMs - now) / 350;
        rootRef.current.position.x =
          position.x + Math.sin(t * 48) * 0.08 * Math.min(1, remaining);
      } else {
        rootRef.current.position.x = position.x;
      }
    }

    if (proximityRingRef.current) {
      const showProx = flags.isFocused || flags.isHovered;
      proximityRingRef.current.visible = showProx;
      if (showProx) {
        const pulse = 1 + Math.sin(t * 4.5) * 0.06;
        proximityRingRef.current.scale.set(pulse, pulse, 1);
        ringResources.proxMat.opacity = flags.isFocused ? 0.85 : 0.65;
      }
    }

    if (guideRingRef.current) {
      guideRingRef.current.visible = flags.isTutorialHighlighted;
      if (flags.isTutorialHighlighted) {
        const pulse = 1 + Math.sin(t * 6.5) * 0.12;
        guideRingRef.current.scale.set(pulse, pulse, 1);
        ringResources.guideMat.opacity = 0.65 + Math.sin(t * 6.5) * 0.25;
      }
    }
  });

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    flags.onHoverChange?.(id);
  };

  const handlePointerOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    flags.onHoverChange?.(null);
  };

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    // Ignore pointer releases that were camera orbit drags
    if (event.delta > 5) {
      return;
    }
    flags.onInspectClick?.(id);
  };

  return (
    <group
      ref={rootRef}
      position={[position.x, position.y, position.z]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {children}

      <mesh
        ref={proximityRingRef}
        geometry={ringResources.proxGeom}
        material={ringResources.proxMat}
        position={[0, 0.05, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
      />

      <mesh
        ref={guideRingRef}
        geometry={ringResources.guideGeom}
        material={ringResources.guideMat}
        position={[0, 0.065, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}
      />

      {flags.isFocused && flags.hintText && (
        <Html
          position={[0, flags.hintHeight ?? 2.3, 0]}
          center
          zIndexRange={[10, 0]}
          style={{ pointerEvents: 'none' }}
        >
          <div
            style={{
              background: 'rgba(16, 19, 28, 0.9)',
              border: '1px solid #42D9D0',
              borderRadius: '6px',
              padding: '3px 8px',
              color: '#C5CEDB',
              fontSize: '12px',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              letterSpacing: '0.03em',
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.5)',
            }}
          >
            {flags.hintText}
          </div>
        </Html>
      )}
    </group>
  );
}

export function TreeView({
  obj,
  eraState,
  era,
  flags,
  quality,
}: {
  obj: WorldObject;
  eraState: EraObjectState;
  era: TimelineEra;
  flags: ObjectVisualFlags;
  quality: QualityTier;
}) {
  const treeGroupRef = useRef<THREE.Group>(null);
  const sproutGroupRef = useRef<THREE.Group>(null);
  const seedRef = useRef<THREE.Mesh>(null);
  const essenceRef = useRef<THREE.Mesh>(null);
  const soilMaterial = useProceduralMaterial('dirt', '#9C7448', getQualitySettings(quality).textureSize, 1);
  const growth = eraState.treeGrowthState ?? 'DORMANT_SEED';
  const targets = getTreeTargets(growth, era);
  const resources = useMemo(() => {
    const soilGeom = new THREE.BoxGeometry(1.25, 0.14, 1.25);
    const seedGeom = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    const stemGeom = new THREE.BoxGeometry(0.18, 0.68, 0.18);
    const leafGeom = new THREE.BoxGeometry(0.34, 0.18, 0.28);
    const essenceGeom = new THREE.OctahedronGeometry(0.32, 0);
    const seedMat = new THREE.MeshStandardMaterial({
      color: '#E8C75B',
      emissive: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissiveIntensity: 0.32,
      roughness: 0.7,
      flatShading: true,
    });
    const sproutMat = new THREE.MeshStandardMaterial({
      color: '#67C9A8',
      emissive: '#42D9D0',
      emissiveIntensity: 0.3,
      roughness: 0.9,
      flatShading: true,
    });
    const essenceMat = new THREE.MeshStandardMaterial({
      color: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissive: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissiveIntensity: 0.75,
      flatShading: true,
    });

    return {
      geometries: [soilGeom, seedGeom, stemGeom, leafGeom, essenceGeom],
      materials: [seedMat, sproutMat, essenceMat],
      soilGeom,
      seedGeom,
      stemGeom,
      leafGeom,
      essenceGeom,
      seedMat,
      sproutMat,
      essenceMat,
    };
  }, []);

  useEffect(() => {
    return () => {
      for (const g of resources.geometries) g.dispose();
      for (const m of resources.materials) m.dispose();
    };
  }, [resources]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.exp(-7 * dt);
    if (treeGroupRef.current) {
      const scale = THREE.MathUtils.lerp(
        treeGroupRef.current.scale.x,
        targets.trunkScale,
        smooth,
      );
      treeGroupRef.current.scale.setScalar(scale);
      treeGroupRef.current.visible = scale > 0.02;
    }
    if (sproutGroupRef.current) {
      const scale = THREE.MathUtils.lerp(
        sproutGroupRef.current.scale.x,
        targets.sproutScale,
        smooth,
      );
      sproutGroupRef.current.scale.setScalar(scale);
      sproutGroupRef.current.rotation.z = Math.sin(clock.elapsedTime * 1.2) * 0.05;
      sproutGroupRef.current.visible = scale > 0.02;
    }
    if (seedRef.current) {
      seedRef.current.visible = growth === 'DORMANT_SEED';
      seedRef.current.position.y = 0.28 + Math.sin(clock.elapsedTime * 2.8) * 0.035;
      resources.seedMat.emissiveIntensity = 0.35 + Math.sin(clock.elapsedTime * 3.2) * 0.18;
    }
    if (essenceRef.current) {
      essenceRef.current.visible = eraState.canExtractTime;
      essenceRef.current.rotation.y = clock.elapsedTime * 1.6;
      essenceRef.current.position.y = 1.6 + Math.sin(clock.elapsedTime * 1.8) * 0.08;
    }
  });

  return (
    <InteractiveWrapper
      id={obj.id}
      position={obj.position}
      flags={{ ...flags, hintHeight: 3.4 }}
      ringRadius={1.45}
    >
      <mesh geometry={resources.soilGeom} material={soilMaterial} position={[0, 0.07, 0]} receiveShadow />
      <group ref={treeGroupRef}>
        <VoxelTreeModel
          seed={obj.id}
          era={era}
          growth={growth}
          quality={quality}
          highlighted={flags.isFocused || flags.isTutorialHighlighted}
          showRootBridge={growth === 'GIANT_TREE_ROOT_BRIDGE'}
          showFruit={growth === 'MATURE_TREE'}
        />
      </group>
      <group ref={sproutGroupRef}>
        <mesh geometry={resources.stemGeom} material={resources.sproutMat} position={[0, 0.42, 0]} castShadow />
        <mesh geometry={resources.leafGeom} material={resources.sproutMat} position={[-0.22, 0.78, 0]} rotation={[0, 0, -0.3]} />
        <mesh geometry={resources.leafGeom} material={resources.sproutMat} position={[0.22, 0.94, 0]} rotation={[0, 0, 0.3]} />
      </group>
      <mesh ref={seedRef} geometry={resources.seedGeom} material={resources.seedMat} position={[0, 0.28, 0]} castShadow />
      <mesh
        ref={essenceRef}
        geometry={resources.essenceGeom}
        material={resources.essenceMat}
        position={[0, 1.65, 0]}
      />
    </InteractiveWrapper>
  );
}

export function SeedPlotView({
  obj,
  eraState,
  era,
  flags,
  quality = 'medium',
}: {
  obj: WorldObject;
  eraState: EraObjectState;
  era: TimelineEra;
  flags: ObjectVisualFlags;
  quality?: QualityTier;
}) {
  const planterRef = useRef<THREE.InstancedMesh>(null);
  const postRef = useRef<THREE.InstancedMesh>(null);
  const runeRef = useRef<THREE.InstancedMesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const sparkleRef = useRef<THREE.InstancedMesh>(null);
  const sproutRef = useRef<THREE.Group>(null);
  const treeRef = useRef<THREE.Group>(null);
  const seedRef = useRef<THREE.Mesh>(null);
  const scratch = useMemo(() => new THREE.Object3D(), []);
  const settings = getQualitySettings(quality);
  const growth = eraState.treeGrowthState ?? 'DORMANT_SEED';
  const isGrowing = growth === 'YOUNG_TREE' || growth === 'GIANT_TREE_ROOT_BRIDGE';
  const overgrownColor = useMemo(() => new THREE.Color('#8C9C6C'), []);
  const stoneColor = useMemo(() => new THREE.Color('#B9C4C8'), []);
  const planterMaterial = useProceduralMaterial('cobble', '#FFFFFF', settings.textureSize, 1);
  const moundMaterial = useProceduralMaterial('dirt', '#9A7045', settings.textureSize, 1);

  const resources = useMemo(() => {
    const unitGeom = new THREE.BoxGeometry(1, 1, 1);
    const moundGeom = new THREE.BoxGeometry(1.08, 0.18, 1.08);
    const seedGeom = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    const sproutGeom = new THREE.BoxGeometry(0.18, 0.8, 0.18);
    const leafGeom = new THREE.BoxGeometry(0.36, 0.18, 0.28);
    const ringGeom = new THREE.RingGeometry(0.9, 1.04, 28);
    const seedMat = new THREE.MeshStandardMaterial({
      color: '#E9C45B',
      emissive: '#42D9D0',
      emissiveIntensity: 0.45,
      roughness: 0.72,
      flatShading: true,
    });
    const sproutMat = new THREE.MeshStandardMaterial({
      color: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissive: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissiveIntensity: 0.45,
      flatShading: true,
    });
    const runeMat = new THREE.MeshStandardMaterial({
      color: '#84F0E7',
      emissive: '#42D9D0',
      emissiveIntensity: 0.55,
      roughness: 0.6,
      flatShading: true,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#42D9D0',
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    return {
      geometries: [unitGeom, moundGeom, seedGeom, sproutGeom, leafGeom, ringGeom],
      materials: [seedMat, sproutMat, runeMat, ringMat],
      unitGeom,
      moundGeom,
      seedGeom,
      sproutGeom,
      leafGeom,
      ringGeom,
      seedMat,
      sproutMat,
      runeMat,
      ringMat,
    };
  }, []);

  useEffect(() => {
    return () => {
      for (const g of resources.geometries) g.dispose();
      for (const m of resources.materials) m.dispose();
    };
  }, [resources]);

  useEffect(() => {
    const place = (
      mesh: THREE.InstancedMesh | null,
      cubes: readonly (readonly [number, number, number, number, number, number])[],
    ) => {
      if (!mesh) return;
      cubes.forEach(([x, y, z, sx, sy, sz], index) => {
        scratch.position.set(x, y, z);
        scratch.scale.set(sx, sy, sz);
        scratch.updateMatrix();
        mesh.setMatrixAt(index, scratch.matrix);
      });
      mesh.count = cubes.length;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    };
    place(planterRef.current, [
      [0, 0.28, -0.58, 1.35, 0.34, 0.24],
      [0, 0.28, 0.58, 1.35, 0.34, 0.24],
      [-0.58, 0.28, 0, 0.24, 0.34, 1.35],
      [0.58, 0.28, 0, 0.24, 0.34, 1.35],
    ]);
    place(postRef.current, [
      [-0.55, 0.46, -0.55, 0.3, 0.58, 0.3],
      [-0.55, 0.46, 0.55, 0.3, 0.58, 0.3],
      [0.55, 0.46, -0.55, 0.3, 0.58, 0.3],
      [0.55, 0.46, 0.55, 0.3, 0.58, 0.3],
    ]);
    place(runeRef.current, [
      [-0.55, 0.8, -0.55, 0.18, 0.2, 0.18],
      [-0.55, 0.8, 0.55, 0.18, 0.2, 0.18],
      [0.55, 0.8, -0.55, 0.18, 0.2, 0.18],
      [0.55, 0.8, 0.55, 0.18, 0.2, 0.18],
    ]);
  }, [scratch]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.exp(-6.5 * dt);
    const isDormant = growth === 'DORMANT_SEED';

    if (seedRef.current) {
      const targetSeed = isDormant ? 1 : 0.001;
      const s = THREE.MathUtils.lerp(seedRef.current.scale.x, targetSeed, smooth);
      seedRef.current.scale.setScalar(s);
      seedRef.current.visible = s > 0.03;
      seedRef.current.rotation.y = clock.elapsedTime * 0.65;
      seedRef.current.position.y = 0.53 + Math.sin(clock.elapsedTime * 2.4) * 0.07;
      resources.seedMat.emissiveIntensity = 0.36 + Math.sin(clock.elapsedTime * 3.4) * 0.16;
    }

    if (sproutRef.current) {
      const s = THREE.MathUtils.lerp(
        sproutRef.current.scale.x,
        growth === 'INFUSED_SPROUT' ? 1 : 0.001,
        smooth,
      );
      sproutRef.current.scale.setScalar(s);
      sproutRef.current.rotation.z = Math.sin(clock.elapsedTime * 1.5) * 0.06;
      sproutRef.current.visible = s > 0.03;
    }

    if (treeRef.current) {
      const targetTreeScale = isGrowing
        ? (growth === 'GIANT_TREE_ROOT_BRIDGE' ? 0.78 : 0.58)
        : 0.001;
      const s = THREE.MathUtils.lerp(treeRef.current.scale.x, targetTreeScale, smooth);
      treeRef.current.scale.setScalar(s);
      treeRef.current.visible = s > 0.03;
    }
    resources.ringMat.opacity = eraState.canReceiveTime
      ? 0.48 + Math.sin(clock.elapsedTime * 4.2) * 0.28
      : 0;
    if (ringRef.current) {
      ringRef.current.visible = eraState.canReceiveTime;
      const pulse = 1 + Math.sin(clock.elapsedTime * 4.2) * 0.08;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
    resources.runeMat.emissiveIntensity = eraState.canReceiveTime
      ? 0.45 + Math.sin(clock.elapsedTime * 3.8) * 0.22
      : 0.18;
    planterMaterial.color.lerp(isGrowing ? overgrownColor : stoneColor, smooth);
    if (sparkleRef.current) {
      sparkleRef.current.visible = eraState.canReceiveTime;
      const count = Math.min(10, Math.max(4, Math.floor(settings.ambientParticleCount / 8)));
      for (let index = 0; index < count; index += 1) {
        const phase = (clock.elapsedTime * 0.5 + index / count) % 1;
        scratch.position.set(
          Math.sin(index * 2.2) * 0.48,
          0.55 + phase * 1.35,
          Math.cos(index * 1.7) * 0.48,
        );
        scratch.scale.setScalar(0.08);
        scratch.rotation.set(0, clock.elapsedTime + index, 0);
        scratch.updateMatrix();
        sparkleRef.current.setMatrixAt(index, scratch.matrix);
      }
      sparkleRef.current.count = Math.min(10, Math.max(4, Math.floor(settings.ambientParticleCount / 8)));
      sparkleRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <InteractiveWrapper
      id={obj.id}
      position={obj.position}
      flags={{ ...flags, hintHeight: 1.9 }}
      ringRadius={1.05}
    >
      <mesh
        geometry={resources.moundGeom}
        material={moundMaterial}
        position={[0, 0.22, 0]}
        receiveShadow
      />
      <instancedMesh
        ref={planterRef}
        args={[resources.unitGeom, planterMaterial, 4]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      <instancedMesh
        ref={postRef}
        args={[resources.unitGeom, planterMaterial, 4]}
        castShadow
        frustumCulled={false}
      />
      <instancedMesh
        ref={runeRef}
        args={[resources.unitGeom, resources.runeMat, 4]}
        frustumCulled={false}
      />
      <mesh
        ref={ringRef}
        geometry={resources.ringGeom}
        material={resources.ringMat}
        position={[0, 0.19, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      />
      <instancedMesh
        ref={sparkleRef}
        args={[resources.unitGeom, resources.runeMat, 10]}
        frustumCulled={false}
        raycast={() => undefined}
      />
      <mesh
        ref={seedRef}
        geometry={resources.seedGeom}
        material={resources.seedMat}
        position={[0, 0.53, 0]}
        castShadow
      />
      <group ref={sproutRef}>
        <mesh
          geometry={resources.sproutGeom}
          material={resources.sproutMat}
          position={[0, 0.55, 0]}
          castShadow
        />
        <mesh
          geometry={resources.leafGeom}
          material={resources.sproutMat}
          position={[-0.22, 0.92, 0]}
          rotation={[0, 0, -0.35]}
        />
        <mesh
          geometry={resources.leafGeom}
          material={resources.sproutMat}
          position={[0.22, 1.02, 0]}
          rotation={[0, 0, 0.35]}
        />
      </group>
      <group ref={treeRef}>
        <VoxelTreeModel
          seed={`${obj.id}-seed`}
          form="oak"
          era={era}
          growth={growth}
          quality={quality}
          showFruit={growth === 'YOUNG_TREE' || growth === 'GIANT_TREE_ROOT_BRIDGE'}
        />
      </group>
      {growth === 'GIANT_TREE_ROOT_BRIDGE' && (
        <group>
          <mesh geometry={resources.leafGeom} material={resources.sproutMat} position={[-0.55, 0.16, 0.42]} />
          <mesh geometry={resources.leafGeom} material={resources.sproutMat} position={[0.55, 0.16, -0.42]} />
        </group>
      )}
    </InteractiveWrapper>
  );
}

export function BridgeView({
  obj,
  eraState,
  era,
  flags,
  quality,
  forceTraversable = false,
}: {
  obj: WorldObject;
  eraState: EraObjectState;
  era: TimelineEra;
  flags: ObjectVisualFlags;
  quality: QualityTier;
  forceTraversable?: boolean;
}) {
  const rootSpanRef = useRef<THREE.Group>(null);
  const brokenGroupRef = useRef<THREE.Group>(null);

  const isTraversable =
    forceTraversable ||
    eraState.isWalkable ||
    eraState.bridgeState === 'TRAVERSABLE_ROOTS';
  const rootDeckMaterial = useProceduralMaterial(
    'wood',
    '#C4A5E8',
    getQualitySettings(quality).textureSize,
    0.85,
  );
  const rootRailMaterial = useProceduralMaterial(
    'bark',
    '#E0C89E',
    getQualitySettings(quality).textureSize,
    0.82,
  );
  const stubMaterial = useProceduralMaterial(
    'wood',
    '#6D4B32',
    getQualitySettings(quality).textureSize,
    0.9,
  );

  const resources = useMemo(() => {
    const rootDeckGeom = new THREE.BoxGeometry(0.77, 0.24, 2.8);
    const rootRailGeom = new THREE.BoxGeometry(0.28, 0.32, 0.28);
    const rootRailBarGeom = new THREE.BoxGeometry(5.2, 0.16, 0.26);
    const stubGeom = new THREE.BoxGeometry(1.6, 0.2, 2.6);

    rootDeckMaterial.emissive.set(DARK_CHRONO_COLORS.CHRONO_CYAN);
    rootDeckMaterial.emissiveIntensity = 0.22;

    return {
      geometries: [rootDeckGeom, rootRailGeom, rootRailBarGeom, stubGeom],
      rootDeckGeom,
      rootRailGeom,
      rootRailBarGeom,
      stubGeom,
      rootDeckMat: rootDeckMaterial,
      rootRailMat: rootRailMaterial,
      stubMat: stubMaterial,
    };
  }, [rootDeckMaterial, rootRailMaterial, stubMaterial]);

  useEffect(() => {
    return () => {
      for (const g of resources.geometries) g.dispose();
    };
  }, [resources]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.exp(-7 * dt);

    const targetRootScale = isTraversable ? 1 : 0.001;
    if (rootSpanRef.current) {
      const s = THREE.MathUtils.lerp(rootSpanRef.current.scale.x, targetRootScale, smooth);
      rootSpanRef.current.scale.set(s, 1, s);
      rootSpanRef.current.visible = s > 0.02;
      resources.rootDeckMat.emissiveIntensity =
        0.18 + Math.sin(clock.elapsedTime * 3) * 0.08;
    }

    if (brokenGroupRef.current) {
      brokenGroupRef.current.visible = !isTraversable;
      const stubColor =
        era === 'PAST' ? '#C18A4D' : era === 'PRESENT' ? '#9FB9C5' : '#A8A4C8';
      resources.stubMat.color.set(stubColor);
    }
  });

  return (
    <InteractiveWrapper
      id={obj.id}
      position={obj.position}
      flags={{ ...flags, hintHeight: 1.6 }}
      ringRadius={1.85}
    >
      <group ref={rootSpanRef}>
        {Array.from({ length: 7 }, (_, index) => (
          <mesh
            key={`root-plank-${index}`}
            geometry={resources.rootDeckGeom}
            material={resources.rootDeckMat}
            position={[-2.31 + index * 0.77, 0.08, 0]}
            receiveShadow
            castShadow
          />
        ))}
        {[-1.15, 1.15].map((z) => (
          <group key={`root-rail-${z}`} position={[0, 0.22, z]}>
            <mesh
              geometry={resources.rootRailBarGeom}
              material={resources.rootRailMat}
              castShadow
            />
            {[-2.3, 0, 2.3].map((x) => (
              <mesh
                key={`rail-log-${x}`}
                geometry={resources.rootRailGeom}
                material={resources.rootRailMat}
                position={[x, 0, 0]}
                castShadow
              />
            ))}
          </group>
        ))}
      </group>

      <group ref={brokenGroupRef}>
        <mesh
          geometry={resources.stubGeom}
          material={resources.stubMat}
          position={[-1.75, 0.05, 0]}
          rotation={[0, 0, -0.12]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={resources.stubGeom}
          material={resources.stubMat}
          position={[1.75, 0.03, 0]}
          rotation={[0, 0, 0.14]}
          castShadow
          receiveShadow
        />
      </group>
    </InteractiveWrapper>
  );
}

export function ChronoAnchorView({
  obj,
  eraState,
  era,
  flags,
}: {
  obj: WorldObject;
  eraState: EraObjectState;
  era: TimelineEra;
  flags: ObjectVisualFlags;
}) {
  const crystalRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Group>(null);
  const ringCubesRef = useRef<THREE.InstancedMesh>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const scratch = useMemo(() => new THREE.Object3D(), []);
  const isActive = eraState.anchorState === 'ACTIVE';
  const targetColor = useMemo(
    () => new THREE.Color(isActive ? DARK_CHRONO_COLORS.CHRONO_CYAN : '#C4DDE2'),
    [isActive],
  );
  const targetEmissive = useMemo(
    () => new THREE.Color(isActive ? DARK_CHRONO_COLORS.CHRONO_CYAN : '#476C77'),
    [isActive],
  );

  const resources = useMemo(() => {
    const baseGeom = new THREE.BoxGeometry(1.5, 0.9, 1.5);
    const collarGeom = new THREE.BoxGeometry(0.9, 0.25, 0.9);
    const crystalGeom = new THREE.BoxGeometry(0.72, 0.72, 0.72);
    const ringCubeGeom = new THREE.BoxGeometry(0.24, 0.22, 0.16);
    const beamGeom = new THREE.CylinderGeometry(0.08, 0.32, 4.8, 8, 1, true);

    const baseMat = new THREE.MeshStandardMaterial({
      color: '#8BA8B8',
      roughness: 1,
      flatShading: true,
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: DARK_CHRONO_COLORS.ANTIQUE_GOLD,
      metalness: 0.35,
      roughness: 0.5,
      flatShading: true,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#C4DDE2',
      emissive: '#476C77',
      emissiveIntensity: 0.28,
      roughness: 1,
      flatShading: true,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#81DAD8',
      emissive: '#42D9D0',
      emissiveIntensity: 0.12,
      roughness: 0.72,
      flatShading: true,
    });
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#42D9D0',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    return {
      geometries: [baseGeom, collarGeom, crystalGeom, ringCubeGeom, beamGeom],
      materials: [baseMat, collarMat, crystalMat, ringMat, beamMat],
      baseGeom,
      collarGeom,
      crystalGeom,
      ringCubeGeom,
      beamGeom,
      baseMat,
      collarMat,
      crystalMat,
      ringMat,
      beamMat,
    };
  }, []);

  useEffect(() => {
    return () => {
      for (const g of resources.geometries) g.dispose();
      for (const m of resources.materials) m.dispose();
    };
  }, [resources]);

  useEffect(() => {
    resources.ringMat.color.set(era === 'FUTURE' ? '#9A8BE8' : '#81DAD8');
    resources.ringMat.emissive.set(era === 'FUTURE' ? '#8B70D9' : '#42D9D0');
  }, [era, resources]);

  useEffect(() => {
    if (!ringCubesRef.current) return;
    for (let index = 0; index < 8; index += 1) {
      const angle = index * Math.PI / 4;
      scratch.position.set(Math.cos(angle) * 0.96, 2.45, Math.sin(angle) * 0.96);
      scratch.rotation.set(0, -angle, 0);
      scratch.scale.setScalar(1);
      scratch.updateMatrix();
      ringCubesRef.current.setMatrixAt(index, scratch.matrix);
    }
    ringCubesRef.current.instanceMatrix.needsUpdate = true;
  }, [scratch]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.exp(-6 * dt);

    if (crystalRef.current) {
      crystalRef.current.rotation.y += dt * (isActive ? 1.4 : 0.4);
      crystalRef.current.position.y =
        1.75 + Math.sin(clock.elapsedTime * 2.2) * (isActive ? 0.14 : 0.04);
    }

    resources.crystalMat.color.lerp(targetColor, smooth);
    resources.crystalMat.emissive.lerp(targetEmissive, smooth);
    resources.crystalMat.emissiveIntensity = THREE.MathUtils.lerp(
      resources.crystalMat.emissiveIntensity,
      isActive ? 0.95 + Math.sin(clock.elapsedTime * 3.5) * 0.15 : 0.15,
      smooth,
    );
    resources.ringMat.emissiveIntensity = isActive
      ? 0.72 + Math.sin(clock.elapsedTime * 3.1) * 0.18
      : 0.1;
    if (ringRef.current) {
      ringRef.current.rotation.y = clock.elapsedTime * (isActive ? 0.55 : 0.24);
    }
    if (beamRef.current) {
      beamRef.current.visible = isActive;
      resources.beamMat.opacity = isActive
        ? 0.2 + Math.sin(clock.elapsedTime * 2.7) * 0.08
        : 0;
    }
  });

  return (
    <InteractiveWrapper
      id={obj.id}
      position={obj.position}
      flags={{ ...flags, hintHeight: 2.7 }}
      ringRadius={1.25}
    >
      <mesh
        geometry={resources.baseGeom}
        material={resources.baseMat}
        position={[0, 0.45, 0]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={resources.collarGeom}
        material={resources.collarMat}
        position={[0, 1.0, 0]}
        castShadow
      />
      <group ref={ringRef}>
        <instancedMesh
          ref={ringCubesRef}
          args={[resources.ringCubeGeom, resources.ringMat, 8]}
          castShadow
        />
      </group>
      <mesh
        ref={beamRef}
        geometry={resources.beamGeom}
        material={resources.beamMat}
        position={[0, 4.6, 0]}
        visible={false}
      />
      <mesh
        ref={crystalRef}
        geometry={resources.crystalGeom}
        material={resources.crystalMat}
        position={[0, 1.75, 0]}
        castShadow
      />
    </InteractiveWrapper>
  );
}

export function EnergyWellView({
  well,
  flags,
}: {
  well: EnergyWellDefinition;
  flags: ObjectVisualFlags;
}) {
  const orbRef = useRef<THREE.Mesh>(null);

  const resources = useMemo(() => {
    const pedGeom = new THREE.BoxGeometry(1.2, 0.25, 1.2);
    const orbGeom = new THREE.BoxGeometry(0.55, 0.55, 0.55);
    const pedMat = new THREE.MeshStandardMaterial({
      color: '#8CAAB6',
      roughness: 1,
      flatShading: true,
    });
    const orbMat = new THREE.MeshStandardMaterial({
      color: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissive: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissiveIntensity: 0.95,
      roughness: 0.2,
      flatShading: true,
    });
    return { pedGeom, orbGeom, pedMat, orbMat };
  }, []);

  useEffect(() => {
    return () => {
      resources.pedGeom.dispose();
      resources.orbGeom.dispose();
      resources.pedMat.dispose();
      resources.orbMat.dispose();
    };
  }, [resources]);

  useFrame(({ clock }) => {
    if (!orbRef.current) return;
    orbRef.current.rotation.y = clock.elapsedTime * 1.8;
    orbRef.current.position.y = 0.88 + Math.sin(clock.elapsedTime * 3.0) * 0.12;
  });

  if (well.consumed) {
    return null;
  }

  return (
    <InteractiveWrapper
      id={well.id}
      position={well.position}
      flags={{ ...flags, hintHeight: 1.9 }}
      ringRadius={0.95}
    >
      <mesh
        geometry={resources.pedGeom}
        material={resources.pedMat}
        position={[0, 0.125, 0]}
        receiveShadow
      />
      <mesh
        ref={orbRef}
        geometry={resources.orbGeom}
        material={resources.orbMat}
        position={[0, 0.88, 0]}
        castShadow
      />
    </InteractiveWrapper>
  );
}

export function LandmarkView({
  obj,
  flags,
}: {
  obj: WorldObject;
  flags: ObjectVisualFlags;
}) {
  const resources = useMemo(() => {
    const geom = new THREE.BoxGeometry(0.85, 1.8, 0.85);
    const mat = new THREE.MeshStandardMaterial({
      color: '#93A7AC',
      roughness: 1,
      flatShading: true,
    });
    return { geom, mat };
  }, []);

  useEffect(() => {
    return () => {
      resources.geom.dispose();
      resources.mat.dispose();
    };
  }, [resources]);

  return (
    <InteractiveWrapper
      id={obj.id}
      position={obj.position}
      flags={flags}
      ringRadius={1.1}
    >
      <mesh
        geometry={resources.geom}
        material={resources.mat}
        position={[0, 0.9, 0]}
        castShadow
        receiveShadow
      />
    </InteractiveWrapper>
  );
}

export function StateObjectView({
  obj,
  eraState,
  flags,
}: {
  obj: WorldObject;
  eraState: EraObjectState;
  flags: ObjectVisualFlags;
}) {
  const resources = useMemo(() => {
    const boxGeom = new THREE.BoxGeometry(1, 1, 1);
    const cylinderGeom = new THREE.CylinderGeometry(0.55, 0.75, 0.35, 7);
    const planeGeom = new THREE.PlaneGeometry(1, 1);
    const crystalGeom = new THREE.DodecahedronGeometry(0.42, 0);
    const material = new THREE.MeshStandardMaterial({
      color: eraState.isWalkable ? '#42BFC2' : '#A7BBC1',
      emissive: eraState.isWalkable ? '#1A626A' : '#000000',
      emissiveIntensity: eraState.isWalkable ? 0.4 : 0,
      roughness: 1,
      transparent: !eraState.isSolid,
      opacity: eraState.isSolid ? 1 : 0.72,
      flatShading: true,
      side: THREE.DoubleSide,
    });
    const accentMaterial = new THREE.MeshStandardMaterial({
      color: '#F3CB62',
      emissive: eraState.isWalkable ? '#42BFC2' : '#000000',
      emissiveIntensity: eraState.isWalkable ? 0.35 : 0,
      roughness: 1,
      flatShading: true,
    });
    return { boxGeom, cylinderGeom, planeGeom, crystalGeom, material, accentMaterial };
  }, [eraState.isSolid, eraState.isWalkable]);

  useEffect(() => {
    return () => {
      resources.boxGeom.dispose();
      resources.cylinderGeom.dispose();
      resources.planeGeom.dispose();
      resources.crystalGeom.dispose();
      resources.material.dispose();
      resources.accentMaterial.dispose();
    };
  }, [resources]);

  let view: ReactNode;
  switch (obj.type) {
    case 'MECHANISM':
      view = (
        <>
          <mesh
            geometry={resources.cylinderGeom}
            material={resources.material}
            position={[0, 0.35, 0]}
            castShadow
          />
          <mesh
            geometry={resources.boxGeom}
            material={resources.accentMaterial}
            position={[0, 0.78, 0]}
            scale={[0.22, 0.7, 0.22]}
            castShadow
          />
        </>
      );
      break;
    case 'PLATFORM':
      view = (
        <>
          <mesh
            geometry={resources.boxGeom}
            material={resources.material}
            position={[0, 0.12, 0]}
            scale={[3.2, 0.24, 2.4]}
            receiveShadow
          />
          {eraState.isWalkable && (
            <mesh
              geometry={resources.boxGeom}
              material={resources.accentMaterial}
              position={[0, 0.28, 0]}
              scale={[3, 0.08, 2.2]}
              receiveShadow
            />
          )}
        </>
      );
      break;
    case 'ENDING_PEDESTAL':
      view = (
        <>
          <mesh
            geometry={resources.cylinderGeom}
            material={resources.material}
            position={[0, 0.3, 0]}
            scale={[1.3, 2, 1.3]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={resources.crystalGeom}
            material={resources.accentMaterial}
            position={[0, 1.2, 0]}
            castShadow
          />
        </>
      );
      break;
    case 'ENERGY_WELL':
      view = (
        <>
          <mesh
            geometry={resources.cylinderGeom}
            material={resources.material}
            position={[0, 0.18, 0]}
            receiveShadow
          />
          <mesh
            geometry={resources.crystalGeom}
            material={resources.accentMaterial}
            position={[0, 0.85, 0]}
          />
        </>
      );
      break;
    case 'RIVER':
      view = (
        <>
          <mesh
            geometry={resources.planeGeom}
            material={resources.material}
            position={[0, -0.18, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[4, 8, 1]}
          />
          {eraState.isWalkable && (
            <mesh
              geometry={resources.boxGeom}
              material={resources.accentMaterial}
              position={[0, 0.05, 0]}
              scale={[4, 0.18, 2.8]}
              receiveShadow
            />
          )}
        </>
      );
      break;
    case 'LANDMARK':
    default:
      view = (
        <mesh
          geometry={resources.boxGeom}
          material={resources.material}
          position={[0, 0.9, 0]}
          scale={[0.85, 1.8, 0.85]}
          castShadow
          receiveShadow
        />
      );
  }

  return (
    <InteractiveWrapper
      id={obj.id}
      position={obj.position}
      flags={flags}
      ringRadius={obj.type === 'RIVER' || obj.type === 'PLATFORM' ? 1.8 : 1.1}
    >
      {view}
    </InteractiveWrapper>
  );
}
