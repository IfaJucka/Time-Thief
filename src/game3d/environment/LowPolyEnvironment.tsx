import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { DARK_CHRONO_COLORS } from '../../shared';
import { usePbrMaterial } from '../materials/pbrMaterialLibrary';
import { createOrganicRockGeometry } from '../objects/organicGeometry';

const TREE_POSITIONS: ReadonlyArray<{ position: [number, number, number]; scale: number }> = [
  { position: [-6, 0, -5], scale: 1.15 },
  { position: [-8.5, 0, 1.5], scale: 0.95 },
  { position: [6.5, 0, -4.5], scale: 1.25 },
  { position: [8, 0, 3], scale: 0.9 },
  { position: [-2.5, 0, -8.5], scale: 1.05 },
  { position: [3.5, 0, -9], scale: 1.1 },
];

const ROCK_POSITIONS: ReadonlyArray<{
  position: [number, number, number];
  scale: number;
  rotationY: number;
}> = [
  { position: [-3.8, 0.2, -2.5], scale: 1.1, rotationY: 0.4 },
  { position: [4.2, 0.18, -1.8], scale: 0.85, rotationY: 1.3 },
  { position: [-5.2, 0.24, 3.8], scale: 1.25, rotationY: 2.1 },
  { position: [5.5, 0.16, 4.6], scale: 0.75, rotationY: 0.9 },
];

function FallbackRealisticTree({
  position,
  scale = 1,
  barkMaterial,
  leafMaterial,
}: {
  position: [number, number, number];
  scale?: number;
  barkMaterial: THREE.MeshStandardMaterial;
  leafMaterial: THREE.MeshStandardMaterial;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.9, 0]} material={barkMaterial} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.28, 1.8, 10]} />
      </mesh>
      <mesh position={[0, 2.2, 0]} material={leafMaterial} castShadow receiveShadow>
        <icosahedronGeometry args={[1.05, 2]} />
      </mesh>
      <mesh position={[0.45, 2.65, 0.2]} material={leafMaterial} castShadow receiveShadow>
        <icosahedronGeometry args={[0.72, 2]} />
      </mesh>
      <mesh position={[-0.4, 2.55, -0.25]} material={leafMaterial} castShadow receiveShadow>
        <icosahedronGeometry args={[0.68, 2]} />
      </mesh>
    </group>
  );
}

/**
 * Realistic fallback scene when GameSessionState is unavailable.
 */
export function LowPolyEnvironment() {
  const groundMaterial = usePbrMaterial({
    kind: 'grass-top',
    color: '#5A8445',
    roughness: 0.88,
  });
  const stoneMaterial = usePbrMaterial({
    kind: 'stone',
    color: '#8E99A2',
    roughness: 0.85,
  });
  const barkMaterial = usePbrMaterial({
    kind: 'bark',
    color: '#6E4F35',
    roughness: 0.9,
  });
  const leafMaterial = usePbrMaterial({
    kind: 'leaves',
    color: '#4F8A44',
    roughness: 0.72,
  });

  const rockGeometry = useMemo(() => createOrganicRockGeometry(23, 2), []);
  useEffect(() => () => rockGeometry.dispose(), [rockGeometry]);

  return (
    <>
      <color attach="background" args={['#89B0CE']} />
      <fog attach="fog" args={['#BDD2DF', 28, 105]} />

      <ambientLight intensity={0.24} color="#DDE7F0" />
      <hemisphereLight args={['#7FB2DD', '#56644B', 0.62]} />
      <directionalLight
        position={[12, 18, 10]}
        intensity={2.85}
        color="#FFF6E8"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={48}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-bias={-0.00025}
        shadow-normalBias={0.03}
      />
      <pointLight
        position={[-6, 4, -4]}
        intensity={4}
        distance={18}
        color={DARK_CHRONO_COLORS.CHRONO_CYAN}
      />

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        material={groundMaterial}
        receiveShadow
      >
        <circleGeometry args={[36, 48]} />
      </mesh>

      <mesh position={[0, 0.04, 0]} material={stoneMaterial} receiveShadow>
        <cylinderGeometry args={[3.2, 3.5, 0.08, 24]} />
      </mesh>

      {TREE_POSITIONS.map((tree, index) => (
        <FallbackRealisticTree
          key={`tree-${index}`}
          position={tree.position}
          scale={tree.scale}
          barkMaterial={barkMaterial}
          leafMaterial={leafMaterial}
        />
      ))}

      {ROCK_POSITIONS.map((rock, index) => (
        <mesh
          key={`rock-${index}`}
          geometry={rockGeometry}
          material={stoneMaterial}
          position={rock.position}
          scale={rock.scale}
          rotation={[0.08, rock.rotationY, 0.05]}
          castShadow
          receiveShadow
        />
      ))}
    </>
  );
}
