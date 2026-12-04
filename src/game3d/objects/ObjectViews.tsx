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
import { getQualitySettings, type QualityTier } from '../config/quality';
import { usePbrMaterial } from '../materials/pbrMaterialLibrary';
import { createBraidedRootBridgeGeometry } from './realisticTreeGeometry';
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
  sproutScale: number;
  canopyColor: string;
} {
  switch (growth) {
    case 'DORMANT_SEED':
      return { trunkScale: 0, sproutScale: 0.001, canopyColor: '#69A34E' };
    case 'INFUSED_SPROUT':
      return { trunkScale: 0.001, sproutScale: 1, canopyColor: DARK_CHRONO_COLORS.CHRONO_CYAN };
    case 'YOUNG_TREE':
      return { trunkScale: 0.65, sproutScale: 0.001, canopyColor: '#69A34E' };
    case 'DEPLETED_TREE':
      return { trunkScale: 0.9, sproutScale: 0.001, canopyColor: '#8B9099' };
    case 'GIANT_TREE_ROOT_BRIDGE':
      return {
        trunkScale: 1.32,
        sproutScale: 0.001,
        canopyColor: DARK_CHRONO_COLORS.TIMELINE_ACCENTS.FUTURE,
      };
    case 'MATURE_TREE':
    default:
      return {
        trunkScale: 1,
        sproutScale: 0.001,
        canopyColor:
          era === 'PAST' ? DARK_CHRONO_COLORS.WORLD_ACCENTS['world-1'].secondary : '#2E5E59',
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
    const proxGeom = new THREE.RingGeometry(ringRadius * 0.85, ringRadius * 1.04, 32);
    const guideGeom = new THREE.RingGeometry(ringRadius * 1.06, ringRadius * 1.24, 32);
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
    if (event.delta > 5) return;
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

  const soilMaterial = usePbrMaterial({
    kind: 'dirt',
    color: '#7D5C3C',
    resolution: getQualitySettings(quality).textureSize,
  });
  const growth = eraState.treeGrowthState ?? 'DORMANT_SEED';
  const targets = getTreeTargets(growth, era);

  const resources = useMemo(() => {
    const soilGeom = new THREE.CylinderGeometry(0.9, 1.15, 0.16, 14);
    const seedGeom = new THREE.SphereGeometry(0.18, 12, 10);
    seedGeom.scale(0.85, 1.25, 0.85);
    const stemGeom = new THREE.CylinderGeometry(0.04, 0.07, 0.65, 8);
    const leafGeom = new THREE.SphereGeometry(0.18, 8, 6);
    leafGeom.scale(1.4, 0.35, 0.7);
    const essenceGeom = new THREE.OctahedronGeometry(0.28, 1);

    const seedMat = new THREE.MeshStandardMaterial({
      color: '#E8C75B',
      emissive: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissiveIntensity: 0.32,
      roughness: 0.45,
      metalness: 0.1,
    });
    const sproutMat = new THREE.MeshStandardMaterial({
      color: '#52BA8E',
      emissive: '#42D9D0',
      emissiveIntensity: 0.3,
      roughness: 0.55,
    });
    const essenceMat = new THREE.MeshStandardMaterial({
      color: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissive: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.2,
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
      essenceRef.current.position.y = 1.65 + Math.sin(clock.elapsedTime * 1.8) * 0.08;
    }
  });

  return (
    <InteractiveWrapper
      id={obj.id}
      position={obj.position}
      flags={{ ...flags, hintHeight: 3.4 }}
      ringRadius={1.45}
    >
      <mesh geometry={resources.soilGeom} material={soilMaterial} position={[0, 0.08, 0]} receiveShadow />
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
        <mesh geometry={resources.stemGeom} material={resources.sproutMat} position={[0, 0.38, 0]} castShadow />
        <mesh geometry={resources.leafGeom} material={resources.sproutMat} position={[-0.2, 0.72, 0]} rotation={[0, 0, -0.35]} />
        <mesh geometry={resources.leafGeom} material={resources.sproutMat} position={[0.2, 0.85, 0]} rotation={[0, 0, 0.35]} />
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
  const ringRef = useRef<THREE.Mesh>(null);
  const runeRef = useRef<THREE.InstancedMesh>(null);
  const sproutRef = useRef<THREE.Group>(null);
  const treeRef = useRef<THREE.Group>(null);
  const seedRef = useRef<THREE.Mesh>(null);
  const scratch = useMemo(() => new THREE.Object3D(), []);
  const settings = getQualitySettings(quality);
  const growth = eraState.treeGrowthState ?? 'DORMANT_SEED';
  const isGrowing = growth === 'YOUNG_TREE' || growth === 'GIANT_TREE_ROOT_BRIDGE';

  const overgrownColor = useMemo(() => new THREE.Color('#708558'), []);
  const stoneColor = useMemo(() => new THREE.Color('#9CA7AD'), []);
  const planterMaterial = usePbrMaterial({
    kind: 'cobble',
    color: '#FFFFFF',
    resolution: settings.textureSize,
  });
  const moundMaterial = usePbrMaterial({
    kind: 'dirt',
    color: '#7A5939',
    resolution: settings.textureSize,
  });

  const resources = useMemo(() => {
    const rimGeom = new THREE.TorusGeometry(0.76, 0.14, 10, 24);
    rimGeom.rotateX(Math.PI / 2);
    const moundGeom = new THREE.SphereGeometry(0.68, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    moundGeom.scale(1, 0.42, 1);
    const runePillarGeom = new THREE.CylinderGeometry(0.08, 0.12, 0.42, 6);
    const seedGeom = new THREE.SphereGeometry(0.18, 12, 10);
    seedGeom.scale(0.85, 1.3, 0.85);
    const sproutGeom = new THREE.CylinderGeometry(0.04, 0.08, 0.72, 8);
    const leafGeom = new THREE.SphereGeometry(0.2, 8, 6);
    leafGeom.scale(1.4, 0.35, 0.7);
    const ringGeom = new THREE.RingGeometry(0.92, 1.08, 32);

    const seedMat = new THREE.MeshStandardMaterial({
      color: '#E9C45B',
      emissive: '#42D9D0',
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.15,
    });
    const sproutMat = new THREE.MeshStandardMaterial({
      color: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissive: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissiveIntensity: 0.45,
      roughness: 0.45,
    });
    const runeMat = new THREE.MeshStandardMaterial({
      color: '#84F0E7',
      emissive: '#42D9D0',
      emissiveIntensity: 0.55,
      roughness: 0.32,
      metalness: 0.25,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#42D9D0',
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    return {
      geometries: [rimGeom, moundGeom, runePillarGeom, seedGeom, sproutGeom, leafGeom, ringGeom],
      materials: [seedMat, sproutMat, runeMat, ringMat],
      rimGeom,
      moundGeom,
      runePillarGeom,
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
    const mesh = runeRef.current;
    if (!mesh) return;
    for (let i = 0; i < 4; i += 1) {
      const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
      scratch.position.set(Math.cos(angle) * 0.76, 0.3, Math.sin(angle) * 0.76);
      scratch.rotation.set(0, -angle, 0);
      scratch.scale.setScalar(1);
      scratch.updateMatrix();
      mesh.setMatrixAt(i, scratch.matrix);
    }
    mesh.count = 4;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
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
      seedRef.current.position.y = 0.45 + Math.sin(clock.elapsedTime * 2.4) * 0.07;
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
        ? growth === 'GIANT_TREE_ROOT_BRIDGE'
          ? 0.8
          : 0.62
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
  });

  return (
    <InteractiveWrapper
      id={obj.id}
      position={obj.position}
      flags={{ ...flags, hintHeight: 1.9 }}
      ringRadius={1.05}
    >
      <mesh geometry={resources.rimGeom} material={planterMaterial} position={[0, 0.14, 0]} castShadow receiveShadow />
      <mesh geometry={resources.moundGeom} material={moundMaterial} position={[0, 0.12, 0]} receiveShadow />
      <instancedMesh ref={runeRef} args={[resources.runePillarGeom, resources.runeMat, 4]} castShadow />
      <mesh
        ref={ringRef}
        geometry={resources.ringGeom}
        material={resources.ringMat}
        position={[0, 0.19, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      />
      <mesh ref={seedRef} geometry={resources.seedGeom} material={resources.seedMat} position={[0, 0.45, 0]} castShadow />
      <group ref={sproutRef}>
        <mesh geometry={resources.sproutGeom} material={resources.sproutMat} position={[0, 0.48, 0]} castShadow />
        <mesh geometry={resources.leafGeom} material={resources.sproutMat} position={[-0.2, 0.84, 0]} rotation={[0, 0, -0.35]} />
        <mesh geometry={resources.leafGeom} material={resources.sproutMat} position={[0.2, 0.96, 0]} rotation={[0, 0, 0.35]} />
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

  const rootDeckMaterial = usePbrMaterial({
    kind: 'bark',
    color: '#8D73AD',
    resolution: getQualitySettings(quality).textureSize,
    roughness: 0.76,
  });
  const rootRailMaterial = usePbrMaterial({
    kind: 'wood',
    color: '#B59B78',
    resolution: getQualitySettings(quality).textureSize,
    roughness: 0.72,
  });
  const stubMaterial = usePbrMaterial({
    kind: era === 'PAST' ? 'planks' : 'stone',
    color: era === 'PAST' ? '#8C623D' : era === 'PRESENT' ? '#707E8F' : '#575875',
    resolution: getQualitySettings(quality).textureSize,
  });

  const resources = useMemo(() => {
    const braidedRootsGeom = createBraidedRootBridgeGeometry();
    braidedRootsGeom.translate(-3.0, 0.02, 0);

    const plankGeom = new THREE.CylinderGeometry(0.14, 0.16, 2.55, 8);
    plankGeom.rotateX(Math.PI / 2);

    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.5, 0.15, 0),
      new THREE.Vector3(-1.2, 0.45, 0),
      new THREE.Vector3(0, 0.56, 0),
      new THREE.Vector3(1.2, 0.45, 0),
      new THREE.Vector3(2.5, 0.15, 0),
    ]);
    const railTubeGeom = new THREE.TubeGeometry(railCurve, 20, 0.08, 7, false);
    const railPostGeom = new THREE.CylinderGeometry(0.08, 0.11, 0.52, 8);
    const stubDeckGeom = new THREE.CylinderGeometry(0.85, 0.95, 0.24, 8);
    stubDeckGeom.scale(1.1, 1, 1.55);

    rootDeckMaterial.emissive.set(DARK_CHRONO_COLORS.CHRONO_CYAN);
    rootDeckMaterial.emissiveIntensity = 0.18;

    return {
      geometries: [braidedRootsGeom, plankGeom, railTubeGeom, railPostGeom, stubDeckGeom],
      braidedRootsGeom,
      plankGeom,
      railTubeGeom,
      railPostGeom,
      stubDeckGeom,
    };
  }, [rootDeckMaterial]);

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
      rootDeckMaterial.emissiveIntensity = 0.15 + Math.sin(clock.elapsedTime * 3) * 0.07;
    }

    if (brokenGroupRef.current) {
      brokenGroupRef.current.visible = !isTraversable;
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
        <mesh
          geometry={resources.braidedRootsGeom}
          material={rootDeckMaterial}
          position={[0, -0.04, 0]}
          receiveShadow
          castShadow
        />
        {Array.from({ length: 11 }, (_, index) => {
          const x = -2.2 + index * 0.44;
          const archY = 0.1 + (1 - (x / 2.6) * (x / 2.6)) * 0.14;
          return (
            <mesh
              key={`root-plank-${index}`}
              geometry={resources.plankGeom}
              material={rootRailMaterial}
              position={[x, archY, 0]}
              receiveShadow
              castShadow
            />
          );
        })}
        {[-1.18, 1.18].map((z) => (
          <group key={`root-rail-${z}`} position={[0, 0.18, z]}>
            <mesh geometry={resources.railTubeGeom} material={rootRailMaterial} castShadow />
            {[-2.2, 0, 2.2].map((x) => (
              <mesh
                key={`rail-post-${x}`}
                geometry={resources.railPostGeom}
                material={rootRailMaterial}
                position={[x, 0.12, 0]}
                castShadow
              />
            ))}
          </group>
        ))}
      </group>

      <group ref={brokenGroupRef}>
        <mesh
          geometry={resources.stubDeckGeom}
          material={stubMaterial}
          position={[-1.75, 0.02, 0]}
          rotation={[0, 0, -0.14]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={resources.stubDeckGeom}
          material={stubMaterial}
          position={[1.75, 0.0, 0]}
          rotation={[0, 0, 0.16]}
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
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const beamRef = useRef<THREE.Mesh>(null);

  const isActive = eraState.anchorState === 'ACTIVE';
  const targetColor = useMemo(
    () => new THREE.Color(isActive ? DARK_CHRONO_COLORS.CHRONO_CYAN : '#A8C8D2'),
    [isActive],
  );
  const targetEmissive = useMemo(
    () => new THREE.Color(isActive ? DARK_CHRONO_COLORS.CHRONO_CYAN : '#3A5E6A'),
    [isActive],
  );

  const stoneMat = usePbrMaterial({
    kind: 'stone',
    color: '#6C7A89',
    roughness: 0.72,
  });

  const resources = useMemo(() => {
    const baseGeom = new THREE.CylinderGeometry(0.85, 1.05, 0.65, 8);
    const stepGeom = new THREE.CylinderGeometry(0.62, 0.78, 0.35, 8);
    const collarGeom = new THREE.CylinderGeometry(0.45, 0.56, 0.22, 12);
    const crystalGeom = new THREE.OctahedronGeometry(0.42, 1);
    crystalGeom.scale(0.8, 1.35, 0.8);
    const outerGimbalGeom = new THREE.TorusGeometry(0.92, 0.055, 10, 32);
    const innerGimbalGeom = new THREE.TorusGeometry(0.7, 0.045, 10, 28);
    const beamGeom = new THREE.CylinderGeometry(0.08, 0.36, 5.2, 12, 1, true);

    const collarMat = new THREE.MeshStandardMaterial({
      color: DARK_CHRONO_COLORS.ANTIQUE_GOLD,
      metalness: 0.78,
      roughness: 0.28,
    });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: '#A8C8D2',
      emissive: '#3A5E6A',
      emissiveIntensity: 0.35,
      roughness: 0.16,
      metalness: 0.2,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#7CE0DC',
      emissive: '#42D9D0',
      emissiveIntensity: 0.25,
      roughness: 0.32,
      metalness: 0.65,
    });
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#42D9D0',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    return {
      geometries: [baseGeom, stepGeom, collarGeom, crystalGeom, outerGimbalGeom, innerGimbalGeom, beamGeom],
      materials: [collarMat, crystalMat, ringMat, beamMat],
      baseGeom,
      stepGeom,
      collarGeom,
      crystalGeom,
      outerGimbalGeom,
      innerGimbalGeom,
      beamGeom,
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
    resources.ringMat.color.set(era === 'FUTURE' ? '#A894F2' : '#7CE0DC');
    resources.ringMat.emissive.set(era === 'FUTURE' ? '#8B70D9' : '#42D9D0');
  }, [era, resources]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.exp(-6 * dt);
    const t = clock.elapsedTime;

    if (crystalRef.current) {
      crystalRef.current.rotation.y += dt * (isActive ? 1.4 : 0.4);
      crystalRef.current.position.y = 1.9 + Math.sin(t * 2.2) * (isActive ? 0.14 : 0.04);
    }
    if (outerRingRef.current) {
      outerRingRef.current.rotation.y = t * (isActive ? 0.8 : 0.25);
      outerRingRef.current.rotation.x = Math.sin(t * 0.6) * 0.25;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -t * (isActive ? 1.05 : 0.32);
      innerRingRef.current.rotation.x = Math.cos(t * 0.7) * 0.45;
    }

    resources.crystalMat.color.lerp(targetColor, smooth);
    resources.crystalMat.emissive.lerp(targetEmissive, smooth);
    resources.crystalMat.emissiveIntensity = THREE.MathUtils.lerp(
      resources.crystalMat.emissiveIntensity,
      isActive ? 1.15 + Math.sin(t * 3.5) * 0.18 : 0.2,
      smooth,
    );
    resources.ringMat.emissiveIntensity = isActive ? 0.72 + Math.sin(t * 3.1) * 0.18 : 0.15;
    if (beamRef.current) {
      beamRef.current.visible = isActive;
      resources.beamMat.opacity = isActive ? 0.22 + Math.sin(t * 2.7) * 0.08 : 0;
    }
  });

  return (
    <InteractiveWrapper
      id={obj.id}
      position={obj.position}
      flags={{ ...flags, hintHeight: 2.8 }}
      ringRadius={1.25}
    >
      <mesh geometry={resources.baseGeom} material={stoneMat} position={[0, 0.32, 0]} castShadow receiveShadow />
      <mesh geometry={resources.stepGeom} material={stoneMat} position={[0, 0.78, 0]} castShadow receiveShadow />
      <mesh geometry={resources.collarGeom} material={resources.collarMat} position={[0, 1.06, 0]} castShadow />
      <mesh ref={outerRingRef} geometry={resources.outerGimbalGeom} material={resources.ringMat} position={[0, 1.9, 0]} castShadow />
      <mesh ref={innerRingRef} geometry={resources.innerGimbalGeom} material={resources.collarMat} position={[0, 1.9, 0]} castShadow />
      <mesh ref={beamRef} geometry={resources.beamGeom} material={resources.beamMat} position={[0, 4.6, 0]} visible={false} />
      <mesh ref={crystalRef} geometry={resources.crystalGeom} material={resources.crystalMat} position={[0, 1.9, 0]} castShadow />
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
  const ringRef = useRef<THREE.Mesh>(null);
  const stoneMat = usePbrMaterial({ kind: 'stone', color: '#6E7F8A', roughness: 0.72 });

  const resources = useMemo(() => {
    const pedGeom = new THREE.CylinderGeometry(0.68, 0.82, 0.3, 8);
    const orbGeom = new THREE.IcosahedronGeometry(0.32, 2);
    const ringGeom = new THREE.TorusGeometry(0.48, 0.04, 8, 24);
    const orbMat = new THREE.MeshStandardMaterial({
      color: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissive: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissiveIntensity: 1.0,
      roughness: 0.16,
      metalness: 0.25,
    });
    return { pedGeom, orbGeom, ringGeom, orbMat };
  }, []);

  useEffect(() => {
    return () => {
      resources.pedGeom.dispose();
      resources.orbGeom.dispose();
      resources.ringGeom.dispose();
      resources.orbMat.dispose();
    };
  }, [resources]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (orbRef.current) {
      orbRef.current.rotation.y = t * 1.6;
      orbRef.current.position.y = 0.92 + Math.sin(t * 3.0) * 0.12;
    }
    if (ringRef.current) {
      ringRef.current.rotation.x = Math.PI * 0.35 + Math.sin(t * 1.4) * 0.2;
      ringRef.current.rotation.z = t * 1.2;
      ringRef.current.position.y = 0.92 + Math.sin(t * 3.0) * 0.12;
    }
  });

  if (well.consumed) return null;

  return (
    <InteractiveWrapper
      id={well.id}
      position={well.position}
      flags={{ ...flags, hintHeight: 1.9 }}
      ringRadius={0.95}
    >
      <mesh geometry={resources.pedGeom} material={stoneMat} position={[0, 0.15, 0]} receiveShadow castShadow />
      <mesh ref={ringRef} geometry={resources.ringGeom} material={resources.orbMat} position={[0, 0.92, 0]} />
      <mesh ref={orbRef} geometry={resources.orbGeom} material={resources.orbMat} position={[0, 0.92, 0]} castShadow />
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
  const stoneMat = usePbrMaterial({ kind: 'stone', color: '#7D8A91', roughness: 0.8 });
  const resources = useMemo(() => {
    const geom = new THREE.CylinderGeometry(0.32, 0.52, 2.0, 8);
    return { geom };
  }, []);

  useEffect(() => () => resources.geom.dispose(), [resources]);

  return (
    <InteractiveWrapper id={obj.id} position={obj.position} flags={flags} ringRadius={1.1}>
      <mesh geometry={resources.geom} material={stoneMat} position={[0, 1.0, 0]} castShadow receiveShadow />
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
  const isInteractiveGlow =
    eraState.canExtractTime ||
    eraState.canReceiveTime ||
    eraState.isInspectableClue ||
    eraState.stateKey === 'READY' ||
    eraState.anchorState === 'ACTIVE';

  const resources = useMemo(() => {
    const baseGeom = new THREE.CylinderGeometry(0.62, 0.78, 0.42, 8);
    const leverGeom = new THREE.CylinderGeometry(0.08, 0.12, 0.78, 8);
    const gearGeom = new THREE.TorusGeometry(0.38, 0.08, 8, 16);
    const platformGeom = new THREE.CylinderGeometry(1.65, 1.8, 0.24, 12);
    const platformRimGeom = new THREE.TorusGeometry(1.55, 0.07, 8, 24);
    platformRimGeom.rotateX(Math.PI / 2);
    const planeGeom = new THREE.PlaneGeometry(1, 1);
    const crystalGeom = new THREE.OctahedronGeometry(0.38, 1);

    const glowHex = eraState.canExtractTime
      ? '#42D9D0'
      : eraState.isInspectableClue ||
          eraState.canReceiveTime ||
          eraState.stateKey === 'READY'
        ? '#D6A84F'
        : '#1A626A';

    const material = new THREE.MeshStandardMaterial({
      color: eraState.isWalkable ? '#42BFC2' : '#7D8E99',
      emissive: eraState.isWalkable || isInteractiveGlow ? glowHex : '#000000',
      emissiveIntensity: eraState.isWalkable ? 0.42 : isInteractiveGlow ? 0.35 : 0,
      roughness: 0.55,
      metalness: 0.25,
      transparent: !eraState.isSolid,
      opacity: eraState.isSolid ? 1 : 0.74,
      side: THREE.DoubleSide,
    });
    const accentMaterial = new THREE.MeshStandardMaterial({
      color: eraState.canExtractTime ? '#42D9D0' : '#D6A84F',
      emissive: eraState.isWalkable || isInteractiveGlow ? glowHex : '#1E2430',
      emissiveIntensity: isInteractiveGlow ? 1.15 : eraState.isWalkable ? 0.55 : 0.08,
      roughness: 0.3,
      metalness: 0.72,
    });
    return {
      geometries: [baseGeom, leverGeom, gearGeom, platformGeom, platformRimGeom, planeGeom, crystalGeom],
      materials: [material, accentMaterial],
      baseGeom,
      leverGeom,
      gearGeom,
      platformGeom,
      platformRimGeom,
      planeGeom,
      crystalGeom,
      material,
      accentMaterial,
    };
  }, [
    isInteractiveGlow,
    eraState.isSolid,
    eraState.isWalkable,
    eraState.canExtractTime,
    eraState.canReceiveTime,
    eraState.isInspectableClue,
  ]);

  useEffect(() => {
    return () => {
      for (const g of resources.geometries) g.dispose();
      for (const m of resources.materials) m.dispose();
    };
  }, [resources]);

  let view: ReactNode;
  switch (obj.type) {
    case 'MECHANISM':
      view = (
        <>
          <mesh geometry={resources.baseGeom} material={resources.material} position={[0, 0.21, 0]} castShadow receiveShadow />
          <mesh geometry={resources.leverGeom} material={resources.accentMaterial} position={[0, 0.76, 0]} castShadow />
          <mesh geometry={resources.gearGeom} material={resources.accentMaterial} position={[0, 0.92, 0]} castShadow />
        </>
      );
      break;
    case 'PLATFORM':
      view = (
        <>
          <mesh geometry={resources.platformGeom} material={resources.material} position={[0, 0.12, 0]} receiveShadow castShadow />
          {eraState.isWalkable && (
            <mesh geometry={resources.platformRimGeom} material={resources.accentMaterial} position={[0, 0.26, 0]} />
          )}
        </>
      );
      break;
    case 'ENDING_PEDESTAL':
      view = (
        <>
          <mesh geometry={resources.baseGeom} material={resources.material} position={[0, 0.36, 0]} scale={[1.2, 1.8, 1.2]} castShadow receiveShadow />
          <mesh geometry={resources.crystalGeom} material={resources.accentMaterial} position={[0, 1.32, 0]} castShadow />
        </>
      );
      break;
    case 'ENERGY_WELL':
      view = (
        <>
          <mesh geometry={resources.baseGeom} material={resources.material} position={[0, 0.18, 0]} receiveShadow />
          <mesh geometry={resources.crystalGeom} material={resources.accentMaterial} position={[0, 0.88, 0]} />
        </>
      );
      break;
    case 'RIVER':
      view = (
        <>
          <mesh geometry={resources.planeGeom} material={resources.material} position={[0, -0.18, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[4, 8, 1]} />
          {eraState.isWalkable && (
            <mesh geometry={resources.platformGeom} material={resources.accentMaterial} position={[0, 0.06, 0]} scale={[1.2, 0.7, 0.9]} receiveShadow />
          )}
        </>
      );
      break;
    case 'LANDMARK':
    default:
      view = (
        <>
          <mesh geometry={resources.baseGeom} material={resources.material} position={[0, 0.25, 0]} castShadow receiveShadow />
          <mesh geometry={resources.leverGeom} material={resources.material} position={[0, 0.95, 0]} scale={[2.1, 1.5, 2.1]} castShadow receiveShadow />
          <mesh
            geometry={eraState.isInspectableClue ? resources.crystalGeom : resources.gearGeom}
            material={resources.accentMaterial}
            position={[0, 1.72, 0]}
            scale={eraState.isInspectableClue ? [0.75, 0.75, 0.75] : [0.65, 0.65, 0.65]}
            castShadow
          />
        </>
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
