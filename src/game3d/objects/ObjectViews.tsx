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
        trunkScale: 0.001,
        canopyScale: 0.001,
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
        trunkScale: 0.55,
        canopyScale: 0.55,
        sproutScale: 0.001,
        canopyColor: '#78B956',
      };
    case 'DEPLETED_TREE':
      return {
        trunkScale: 0.9,
        canopyScale: 0.001,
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
  const trunkGroupRef = useRef<THREE.Group>(null);
  const canopyGroupRef = useRef<THREE.Group>(null);
  const essenceRef = useRef<THREE.Mesh>(null);
  const targetColorRef = useRef(new THREE.Color());
  const trunkMaterial = useProceduralMaterial(
    'bark',
    '#6A4C34',
    getQualitySettings(quality).textureSize,
    0.9,
  );
  const canopyMaterial = useProceduralMaterial(
    'grass',
    DARK_CHRONO_COLORS.WORLD_ACCENTS['world-1'].secondary,
    getQualitySettings(quality).textureSize,
    0.85,
  );

  const resources = useMemo(() => {
    const trunkGeom = new THREE.BoxGeometry(0.9, 2.7, 0.9);
    const canopyLowerGeom = new THREE.BoxGeometry(2.2, 1.6, 2.2);
    const canopyUpperGeom = new THREE.BoxGeometry(1.5, 1.4, 1.5);
    const essenceGeom = new THREE.OctahedronGeometry(0.32, 0);

    const essenceMat = new THREE.MeshStandardMaterial({
      color: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissive: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissiveIntensity: 0.75,
      flatShading: true,
    });

    return {
      geometries: [trunkGeom, canopyLowerGeom, canopyUpperGeom, essenceGeom],
      materials: [essenceMat],
      trunkGeom,
      canopyLowerGeom,
      canopyUpperGeom,
      essenceGeom,
      trunkMat: trunkMaterial,
      canopyMat: canopyMaterial,
      essenceMat,
    };
  }, [canopyMaterial, trunkMaterial]);

  useEffect(() => {
    return () => {
      for (const g of resources.geometries) g.dispose();
      for (const m of resources.materials) m.dispose();
    };
  }, [resources]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const smooth = 1 - Math.exp(-7 * dt);
    const target = getTreeTargets(eraState.treeGrowthState, era);

    if (trunkGroupRef.current) {
      const s = THREE.MathUtils.lerp(trunkGroupRef.current.scale.y, target.trunkScale, smooth);
      trunkGroupRef.current.scale.set(s, s, s);
      resources.trunkMat.color.lerp(
        targetColorRef.current.set(
          eraState.treeGrowthState === 'DEPLETED_TREE' ? '#3B3646' : '#6A4C34',
        ),
        smooth,
      );
    }

    if (canopyGroupRef.current) {
      const s = THREE.MathUtils.lerp(canopyGroupRef.current.scale.y, target.canopyScale, smooth);
      canopyGroupRef.current.scale.set(s, s, s);
      canopyGroupRef.current.visible = s > 0.02;
      resources.canopyMat.color.lerp(targetColorRef.current.set(target.canopyColor), smooth);
      const isHighlighted = flags.isFocused || flags.isHovered || flags.isTutorialHighlighted;
      resources.canopyMat.emissive.set(
        isHighlighted ? DARK_CHRONO_COLORS.CHRONO_CYAN : '#000000',
      );
      resources.canopyMat.emissiveIntensity = isHighlighted
        ? 0.25 + Math.sin(clock.elapsedTime * 4) * 0.1
        : 0;
    }

    if (essenceRef.current) {
      essenceRef.current.visible = eraState.canExtractTime;
      essenceRef.current.rotation.y = clock.elapsedTime * 1.6;
    }
  });

  return (
    <InteractiveWrapper
      id={obj.id}
      position={obj.position}
      flags={{ ...flags, hintHeight: 3.4 }}
      ringRadius={1.45}
    >
      <group ref={trunkGroupRef}>
        <mesh
          geometry={resources.trunkGeom}
          material={resources.trunkMat}
          position={[0, 1.35, 0]}
          castShadow
          receiveShadow
        />
      </group>
      <group ref={canopyGroupRef}>
        <mesh
          geometry={resources.canopyLowerGeom}
          material={resources.canopyMat}
          position={[0, 3.15, 0]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={resources.canopyUpperGeom}
          material={resources.canopyMat}
          position={[0, 4.45, 0]}
          castShadow
          receiveShadow
        />
      </group>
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
}: {
  obj: WorldObject;
  eraState: EraObjectState;
  era: TimelineEra;
  flags: ObjectVisualFlags;
}) {
  const sproutRef = useRef<THREE.Mesh>(null);
  const treeRef = useRef<THREE.Group>(null);
  const seedRef = useRef<THREE.Mesh>(null);
  const colorTargetRef = useRef(new THREE.Color());

  const resources = useMemo(() => {
    const moundGeom = new THREE.BoxGeometry(1.5, 0.16, 1.5);
    const seedGeom = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    const sproutGeom = new THREE.BoxGeometry(0.35, 0.8, 0.35);
    const trunkGeom = new THREE.BoxGeometry(0.65, 2.4, 0.65);
    const canopyGeom = new THREE.BoxGeometry(1.8, 1.5, 1.8);

    const moundMat = new THREE.MeshStandardMaterial({
      color: '#A77C50',
      roughness: 1,
      flatShading: true,
    });
    const seedMat = new THREE.MeshStandardMaterial({
      color: DARK_CHRONO_COLORS.ANTIQUE_GOLD,
      roughness: 0.72,
      flatShading: true,
    });
    const sproutMat = new THREE.MeshStandardMaterial({
      color: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissive: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissiveIntensity: 0.45,
      flatShading: true,
    });
    const trunkMat = new THREE.MeshStandardMaterial({
      color: '#A17BE0',
      roughness: 1,
      flatShading: true,
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: '#78B956',
      roughness: 1,
      flatShading: true,
    });

    return {
      geometries: [moundGeom, seedGeom, sproutGeom, trunkGeom, canopyGeom],
      materials: [moundMat, seedMat, sproutMat, trunkMat, canopyMat],
      moundGeom,
      seedGeom,
      sproutGeom,
      trunkGeom,
      canopyGeom,
      moundMat,
      seedMat,
      sproutMat,
      trunkMat,
      canopyMat,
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
    const smooth = 1 - Math.exp(-6.5 * dt);
    const targets = getTreeTargets(eraState.treeGrowthState, era);
    const isDormant = eraState.treeGrowthState === 'DORMANT_SEED' || !eraState.treeGrowthState;

    if (seedRef.current) {
      const targetSeed = isDormant ? 1 : 0.001;
      const s = THREE.MathUtils.lerp(seedRef.current.scale.x, targetSeed, smooth);
      seedRef.current.scale.setScalar(s);
      seedRef.current.visible = s > 0.03;
      const pulse = flags.isFocused || flags.isTutorialHighlighted;
      resources.seedMat.emissive.set(
        pulse ? DARK_CHRONO_COLORS.CHRONO_CYAN : '#000000',
      );
      resources.seedMat.emissiveIntensity = pulse
        ? 0.4 + Math.sin(clock.elapsedTime * 4.5) * 0.2
        : 0;
    }

    if (sproutRef.current) {
      const s = THREE.MathUtils.lerp(sproutRef.current.scale.y, targets.sproutScale, smooth);
      sproutRef.current.scale.set(s, s, s);
      sproutRef.current.visible = s > 0.03;
    }

    if (treeRef.current) {
      const targetTreeScale =
        eraState.treeGrowthState === 'GIANT_TREE_ROOT_BRIDGE'
          ? 1.35
          : eraState.treeGrowthState === 'YOUNG_TREE'
            ? 0.65
            : 0.001;
      const s = THREE.MathUtils.lerp(treeRef.current.scale.y, targetTreeScale, smooth);
      treeRef.current.scale.set(s, s, s);
      treeRef.current.visible = s > 0.03;
      resources.canopyMat.color.lerp(
        colorTargetRef.current.set(targets.canopyColor),
        smooth,
      );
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
        material={resources.moundMat}
        position={[0, 0.08, 0]}
        receiveShadow
      />
      <mesh
        ref={seedRef}
        geometry={resources.seedGeom}
        material={resources.seedMat}
        position={[0, 0.25, 0]}
        castShadow
      />
      <mesh
        ref={sproutRef}
        geometry={resources.sproutGeom}
        material={resources.sproutMat}
        position={[0, 0.48, 0]}
        castShadow
      />
      <group ref={treeRef}>
        <mesh
          geometry={resources.trunkGeom}
          material={resources.trunkMat}
          position={[0, 1.2, 0]}
          castShadow
          receiveShadow
        />
        <mesh
          geometry={resources.canopyGeom}
          material={resources.canopyMat}
          position={[0, 2.8, 0]}
          castShadow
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
}: {
  obj: WorldObject;
  eraState: EraObjectState;
  era: TimelineEra;
  flags: ObjectVisualFlags;
  quality: QualityTier;
}) {
  const rootSpanRef = useRef<THREE.Group>(null);
  const brokenGroupRef = useRef<THREE.Group>(null);

  const isTraversable =
    eraState.isWalkable || eraState.bridgeState === 'TRAVERSABLE_ROOTS';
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
  const isActive = eraState.anchorState === 'ACTIVE' || era === 'FUTURE';

  const resources = useMemo(() => {
    const baseGeom = new THREE.BoxGeometry(1.5, 0.9, 1.5);
    const collarGeom = new THREE.BoxGeometry(0.9, 0.25, 0.9);
    const crystalGeom = new THREE.BoxGeometry(0.72, 0.72, 0.72);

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

    return {
      geometries: [baseGeom, collarGeom, crystalGeom],
      materials: [baseMat, collarMat, crystalMat],
      baseGeom,
      collarGeom,
      crystalGeom,
      baseMat,
      collarMat,
      crystalMat,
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
    const smooth = 1 - Math.exp(-6 * dt);

    if (crystalRef.current) {
      crystalRef.current.rotation.y += dt * (isActive ? 1.4 : 0.4);
      crystalRef.current.position.y =
        1.75 + Math.sin(clock.elapsedTime * 2.2) * (isActive ? 0.14 : 0.04);
    }

    const targetColor = new THREE.Color(
      isActive ? DARK_CHRONO_COLORS.CHRONO_CYAN : '#C4DDE2',
    );
    const targetEmissive = new THREE.Color(
      isActive ? DARK_CHRONO_COLORS.CHRONO_CYAN : '#476C77',
    );
    resources.crystalMat.color.lerp(targetColor, smooth);
    resources.crystalMat.emissive.lerp(targetEmissive, smooth);
    resources.crystalMat.emissiveIntensity = THREE.MathUtils.lerp(
      resources.crystalMat.emissiveIntensity,
      isActive ? 0.95 + Math.sin(clock.elapsedTime * 3.5) * 0.15 : 0.15,
      smooth,
    );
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
