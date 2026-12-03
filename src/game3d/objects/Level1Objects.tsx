import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type {
  LevelState,
  TimelineEra,
  WorldObject,
  WorldObjectId,
} from '../../shared';
import { DARK_CHRONO_COLORS } from '../../shared';

export interface Level1ObjectsProps {
  level: LevelState;
  era: TimelineEra;
  nearbyObjectId: WorldObjectId | null;
  highlightedObjectId: WorldObjectId | null;
}

function HighlightRing({
  visible,
  radius,
  emphasized,
}: {
  visible: boolean;
  radius: number;
  emphasized: boolean;
}) {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!ringRef.current || !visible) {
      return;
    }
    const pulse = 1 + Math.sin(clock.elapsedTime * 4) * 0.06;
    ringRef.current.scale.set(pulse, pulse, 1);
  });

  if (!visible) {
    return null;
  }

  return (
    <mesh
      ref={ringRef}
      position={[0, 0.05, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <ringGeometry args={[radius * 0.85, radius * (emphasized ? 1.15 : 1.02), 24]} />
      <meshBasicMaterial
        color={DARK_CHRONO_COLORS.CHRONO_CYAN}
        transparent
        opacity={emphasized ? 0.9 : 0.65}
      />
    </mesh>
  );
}

function MatureTreeView({
  obj,
  era,
  isHighlighted,
  isEmphasized,
}: {
  obj: WorldObject;
  era: TimelineEra;
  isHighlighted: boolean;
  isEmphasized: boolean;
}) {
  const state = obj.statesByEra[era];
  if (!state.isVisible) {
    return null;
  }

  const isDepleted = state.treeGrowthState === 'DEPLETED_TREE' || era === 'FUTURE';
  const canopyColor = isDepleted
    ? '#35394D'
    : era === 'PAST'
      ? DARK_CHRONO_COLORS.WORLD_ACCENTS['world-1'].secondary
      : '#2E5E59';

  return (
    <group position={[obj.position.x, obj.position.y, obj.position.z]}>
      <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.58, 2.7, 7]} />
        <meshStandardMaterial
          color={isDepleted ? '#3B3646' : '#6A4C34'}
          roughness={0.9}
          flatShading
        />
      </mesh>
      {!isDepleted && (
        <>
          <mesh position={[0, 3.15, 0]} castShadow receiveShadow>
            <coneGeometry args={[1.85, 2.5, 7]} />
            <meshStandardMaterial color={canopyColor} roughness={0.85} flatShading />
          </mesh>
          <mesh position={[0, 4.45, 0]} castShadow receiveShadow>
            <coneGeometry args={[1.25, 1.9, 7]} />
            <meshStandardMaterial
              color={era === 'PAST' ? '#4FA673' : '#3B7872'}
              roughness={0.82}
              flatShading
            />
          </mesh>
        </>
      )}
      {state.canExtractTime && (
        <mesh position={[0, 1.6, 0]}>
          <octahedronGeometry args={[0.32, 0]} />
          <meshStandardMaterial
            color={DARK_CHRONO_COLORS.CHRONO_CYAN}
            emissive={DARK_CHRONO_COLORS.CHRONO_CYAN}
            emissiveIntensity={0.7}
            flatShading
          />
        </mesh>
      )}
      <HighlightRing
        visible={isHighlighted || state.canExtractTime}
        radius={1.45}
        emphasized={isEmphasized || isHighlighted}
      />
    </group>
  );
}

function SeedPlotView({
  obj,
  era,
  isHighlighted,
  isEmphasized,
}: {
  obj: WorldObject;
  era: TimelineEra;
  isHighlighted: boolean;
  isEmphasized: boolean;
}) {
  const state = obj.statesByEra[era];
  if (!state.isVisible) {
    return null;
  }

  const growth = state.treeGrowthState;
  const isInfused = growth === 'INFUSED_SPROUT';
  const isYoung = growth === 'YOUNG_TREE';
  const isGiant = growth === 'GIANT_TREE_ROOT_BRIDGE';

  return (
    <group position={[obj.position.x, obj.position.y, obj.position.z]}>
      {/* Soil mound */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <cylinderGeometry args={[0.75, 0.9, 0.16, 8]} />
        <meshStandardMaterial color="#3A2F2B" roughness={0.95} flatShading />
      </mesh>

      {!isInfused && !isYoung && !isGiant && (
        <mesh position={[0, 0.24, 0]} castShadow>
          <dodecahedronGeometry args={[0.18, 0]} />
          <meshStandardMaterial
            color={DARK_CHRONO_COLORS.ANTIQUE_GOLD}
            roughness={0.75}
            flatShading
          />
        </mesh>
      )}

      {isInfused && (
        <mesh position={[0, 0.45, 0]} castShadow>
          <coneGeometry args={[0.25, 0.7, 5]} />
          <meshStandardMaterial
            color={DARK_CHRONO_COLORS.CHRONO_CYAN}
            emissive={DARK_CHRONO_COLORS.CHRONO_CYAN}
            emissiveIntensity={0.45}
            flatShading
          />
        </mesh>
      )}

      {isYoung && (
        <group>
          <mesh position={[0, 0.7, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.22, 1.4, 6]} />
            <meshStandardMaterial color="#6A4C34" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[0, 1.65, 0]} castShadow>
            <coneGeometry args={[0.85, 1.35, 6]} />
            <meshStandardMaterial color="#3E8E63" roughness={0.85} flatShading />
          </mesh>
        </group>
      )}

      {isGiant && (
        <group>
          <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.55, 0.85, 3.6, 7]} />
            <meshStandardMaterial color="#59436B" roughness={0.88} flatShading />
          </mesh>
          <mesh position={[0, 4.1, 0]} castShadow>
            <coneGeometry args={[2.1, 2.8, 7]} />
            <meshStandardMaterial
              color={DARK_CHRONO_COLORS.TIMELINE_ACCENTS.FUTURE}
              roughness={0.8}
              flatShading
            />
          </mesh>
        </group>
      )}

      <HighlightRing
        visible={isHighlighted || isEmphasized}
        radius={1.0}
        emphasized={isEmphasized || isHighlighted}
      />
    </group>
  );
}

function RiverBridgeView({
  obj,
  era,
  isHighlighted,
  isEmphasized,
  forceTraversable = false,
}: {
  obj: WorldObject;
  era: TimelineEra;
  isHighlighted: boolean;
  isEmphasized: boolean;
  forceTraversable?: boolean;
}) {
  const state = obj.statesByEra[era];
  if (!state.isVisible) {
    return null;
  }

  const isTraversable =
    forceTraversable ||
    state.isWalkable ||
    state.bridgeState === 'TRAVERSABLE_ROOTS';

  return (
    <group position={[obj.position.x, obj.position.y, obj.position.z]}>
      {isTraversable ? (
        // Giant root bridge spanning the river (-2.6 to +2.6)
        <group>
          <mesh position={[0, 0.08, 0]} receiveShadow castShadow>
            <boxGeometry args={[5.4, 0.22, 2.8]} />
            <meshStandardMaterial
              color="#58476E"
              emissive={DARK_CHRONO_COLORS.CHRONO_CYAN}
              emissiveIntensity={0.18}
              roughness={0.85}
              flatShading
            />
          </mesh>
          <mesh position={[0, 0.2, -1.15]} castShadow>
            <boxGeometry args={[5.2, 0.14, 0.28]} />
            <meshStandardMaterial color="#756199" roughness={0.82} flatShading />
          </mesh>
          <mesh position={[0, 0.2, 1.15]} castShadow>
            <boxGeometry args={[5.2, 0.14, 0.28]} />
            <meshStandardMaterial color="#756199" roughness={0.82} flatShading />
          </mesh>
        </group>
      ) : era === 'PAST' ? (
        // Broken wooden bridge stubs on West and East ends with open gap
        <group>
          <mesh position={[-1.75, 0.05, 0]} rotation={[0, 0, -0.14]} castShadow receiveShadow>
            <boxGeometry args={[1.6, 0.18, 2.6]} />
            <meshStandardMaterial color="#6D4B32" roughness={0.92} flatShading />
          </mesh>
          <mesh position={[1.75, 0.02, 0]} rotation={[0, 0, 0.16]} castShadow receiveShadow>
            <boxGeometry args={[1.5, 0.18, 2.6]} />
            <meshStandardMaterial color="#6D4B32" roughness={0.92} flatShading />
          </mesh>
        </group>
      ) : era === 'PRESENT' ? (
        // Partially damaged modern crossing with collapsed center gap
        <group>
          <mesh position={[-1.7, 0.06, 0]} rotation={[0, 0, -0.06]} castShadow receiveShadow>
            <boxGeometry args={[1.7, 0.2, 2.7]} />
            <meshStandardMaterial color="#505C73" roughness={0.88} flatShading />
          </mesh>
          <mesh position={[1.7, 0.03, 0]} rotation={[0, 0, 0.1]} castShadow receiveShadow>
            <boxGeometry args={[1.6, 0.2, 2.7]} />
            <meshStandardMaterial color="#505C73" roughness={0.88} flatShading />
          </mesh>
        </group>
      ) : (
        // Future ruined stone bridge abutments
        <group>
          <mesh position={[-1.9, 0.15, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.3, 0.35, 2.8]} />
            <meshStandardMaterial color="#363B58" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[1.9, 0.15, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.3, 0.35, 2.8]} />
            <meshStandardMaterial color="#363B58" roughness={0.9} flatShading />
          </mesh>
        </group>
      )}

      <HighlightRing
        visible={isHighlighted || isEmphasized}
        radius={1.8}
        emphasized={isEmphasized || isHighlighted}
      />
    </group>
  );
}

function ChronoAnchorView({
  obj,
  era,
  isHighlighted,
  isEmphasized,
}: {
  obj: WorldObject;
  era: TimelineEra;
  isHighlighted: boolean;
  isEmphasized: boolean;
}) {
  const crystalRef = useRef<THREE.Mesh>(null);
  const state = obj.statesByEra[era];
  const isActive = state.anchorState === 'ACTIVE' || era === 'FUTURE';

  useFrame(({ clock }) => {
    if (!crystalRef.current) {
      return;
    }
    crystalRef.current.rotation.y = clock.elapsedTime * (isActive ? 1.3 : 0.35);
    crystalRef.current.position.y =
      1.75 + Math.sin(clock.elapsedTime * 2.2) * (isActive ? 0.14 : 0.04);
  });

  if (!state.isVisible) {
    return null;
  }

  return (
    <group position={[obj.position.x, obj.position.y, obj.position.z]}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.65, 0.88, 0.9, 6]} />
        <meshStandardMaterial color="#252E4A" roughness={0.82} flatShading />
      </mesh>
      <mesh position={[0, 1.0, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.56, 0.25, 6]} />
        <meshStandardMaterial
          color={DARK_CHRONO_COLORS.ANTIQUE_GOLD}
          metalness={0.35}
          roughness={0.5}
          flatShading
        />
      </mesh>
      <mesh ref={crystalRef} position={[0, 1.75, 0]} castShadow>
        <octahedronGeometry args={[0.45, 0]} />
        <meshStandardMaterial
          color={isActive ? DARK_CHRONO_COLORS.CHRONO_CYAN : '#5D6680'}
          emissive={isActive ? DARK_CHRONO_COLORS.CHRONO_CYAN : '#1D2336'}
          emissiveIntensity={isActive ? 0.9 : 0.15}
          roughness={0.28}
          flatShading
        />
      </mesh>
      <HighlightRing
        visible={isHighlighted || isEmphasized}
        radius={1.25}
        emphasized={isEmphasized || isHighlighted}
      />
    </group>
  );
}

/**
 * Renders interactive Level 1 objects strictly from GameSessionState.level.objects.
 */
export function Level1Objects({
  level,
  era,
  nearbyObjectId,
  highlightedObjectId,
}: Level1ObjectsProps) {
  const objectList = useMemo(() => Object.values(level.objects), [level.objects]);

  useEffect(() => {
    return () => {
      // No unmanaged imperative textures/geometries held here; R3F handles JSX geometry disposal.
    };
  }, []);

  return (
    <group name="level1-interactive-objects">
      {objectList.map((obj) => {
        const isHighlighted = nearbyObjectId === obj.id;
        const isEmphasized = highlightedObjectId === obj.id;

        switch (obj.id) {
          case 'mature-tree':
            return (
              <MatureTreeView
                key={obj.id}
                obj={obj}
                era={era}
                isHighlighted={isHighlighted}
                isEmphasized={isEmphasized}
              />
            );
          case 'seed-plot':
            return (
              <SeedPlotView
                key={obj.id}
                obj={obj}
                era={era}
                isHighlighted={isHighlighted}
                isEmphasized={isEmphasized}
              />
            );
          case 'river-bridge':
            return (
              <RiverBridgeView
                key={obj.id}
                obj={obj}
                era={era}
                isHighlighted={isHighlighted}
                isEmphasized={isEmphasized}
                forceTraversable={
                  level.objects['seed-plot']?.statesByEra[era]?.treeGrowthState ===
                  'GIANT_TREE_ROOT_BRIDGE'
                }
              />
            );
          case 'chrono-anchor':
            return (
              <ChronoAnchorView
                key={obj.id}
                obj={obj}
                era={era}
                isHighlighted={isHighlighted}
                isEmphasized={isEmphasized}
              />
            );
          default:
            return null;
        }
      })}
    </group>
  );
}
