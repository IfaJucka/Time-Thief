import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { LEVEL1_LAYOUT_CONFIG } from '../../config/level1Layout';
import { getQualitySettings } from '../../config/quality';
import { useProceduralMaterial } from '../../materials/proceduralTextures';
import { getLevel1TerrainHeight } from './terrainHeight';
import type { WorldKitProps } from './types';

interface InstanceSpec {
  position: readonly [number, number, number];
  scale: number;
  rotationY: number;
}

const SCENERY_TREE_INSTANCES: readonly InstanceSpec[] = [
  { position: [-16, 0, -10], scale: 1.25, rotationY: 0.2 },
  { position: [-14, 0, 9.5], scale: 1.05, rotationY: 1.1 },
  { position: [-17.5, 0, 2.5], scale: 1.35, rotationY: 2.4 },
  { position: [-7.5, 0, -11], scale: 0.95, rotationY: 0.7 },
  { position: [-11.5, 0, 10.5], scale: 1.15, rotationY: 1.9 },
  { position: [14.5, 0, -9.5], scale: 1.2, rotationY: 0.5 },
  { position: [16.5, 0, 8.5], scale: 1.1, rotationY: 2.7 },
  { position: [11, 0, -11.5], scale: 0.9, rotationY: 1.4 },
  { position: [8.5, 0, 10.5], scale: 1.0, rotationY: 0.9 },
];

const ROCK_INSTANCES: readonly InstanceSpec[] = [
  { position: [-4.2, 0.28, -9.5], scale: 1.15, rotationY: 0.4 },
  { position: [-3.8, 0.24, 7.5], scale: 0.9, rotationY: 1.6 },
  { position: [-12.5, 0.32, -2.5], scale: 1.25, rotationY: 2.3 },
  { position: [4.1, 0.26, -7.2], scale: 1.05, rotationY: 0.8 },
  { position: [4.4, 0.28, 6.8], scale: 1.1, rotationY: 1.9 },
  { position: [15.5, 0.35, -3.5], scale: 1.3, rotationY: 0.3 },
];

const CRYSTAL_INSTANCES: readonly InstanceSpec[] = [
  { position: [-5.5, 0, -11.2], scale: 1.1, rotationY: 0.2 },
  { position: [-15.2, 0, -5.2], scale: 0.95, rotationY: 1.5 },
  { position: [6.2, 0, -9.8], scale: 1.25, rotationY: 2.1 },
  { position: [13.5, 0, 9.2], scale: 1.05, rotationY: 0.9 },
  { position: [17.2, 0, -1.5], scale: 1.15, rotationY: 2.6 },
];

function applyInstances(
  mesh: THREE.InstancedMesh | null,
  items: readonly InstanceSpec[],
  yOffset = 0,
): void {
  if (!mesh) {
    return;
  }
  const dummy = new THREE.Object3D();
  items.forEach((item, idx) => {
    dummy.position.set(item.position[0], item.position[1] + yOffset, item.position[2]);
    dummy.rotation.set(0, item.rotationY, 0);
    dummy.scale.setScalar(item.scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(idx, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
}

function createBankGeometry(width: number, depth: number, centerX: number): THREE.BoxGeometry {
  const geometry = new THREE.BoxGeometry(width, 0.5, depth, 24, 1, 24);
  const positions = geometry.getAttribute('position');
  for (let index = 0; index < positions.count; index += 1) {
    if (positions.getY(index) > 0.249) {
      positions.setY(
        index,
        positions.getY(index) + getLevel1TerrainHeight(centerX + positions.getX(index), positions.getZ(index)),
      );
    }
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Reusable World 1 / Level 1 environment kit for The Broken Bridge across
 * PAST (1920), PRESENT (2026), and FUTURE (2126), sharing identical coordinates.
 */
export function Level1Kit({
  era,
  visualConfig,
  level,
  quality,
}: WorldKitProps) {
  const trunkMeshRef = useRef<THREE.InstancedMesh>(null);
  const canopyMeshRef = useRef<THREE.InstancedMesh>(null);
  const rockMeshRef = useRef<THREE.InstancedMesh>(null);
  const crystalMeshRef = useRef<THREE.InstancedMesh>(null);
  const riverRippleRef = useRef<THREE.Mesh>(null);
  const textureSize = getQualitySettings(quality).textureSize;
  const terrainMaterial = useProceduralMaterial(
    'stone',
    visualConfig.groundColor,
    textureSize,
    0.96,
  );
  const bankMaterial = useProceduralMaterial(
    'grass',
    visualConfig.bankColor,
    textureSize,
    0.92,
  );
  const waterMaterial = useProceduralMaterial(
    'sand',
    visualConfig.waterColor,
    textureSize,
    0.28,
    0.16,
  );
  const trunkMaterial = useProceduralMaterial('bark', '#5A402E', textureSize, 0.92);
  const canopyMaterial = useProceduralMaterial(
    'grass',
    visualConfig.propPrimaryColor,
    textureSize,
    0.86,
  );
  const rockMaterial = useProceduralMaterial('stone', '#3A435C', textureSize, 0.95);

  const { worldBounds, westBankBounds, eastBankBounds } = LEVEL1_LAYOUT_CONFIG;
  const riverWidth = level.layout.riverWidth;
  const riverCenterX = level.layout.riverCenterX;
  const totalDepth = worldBounds.maxZ - worldBounds.minZ;
  const totalWidth = worldBounds.maxX - worldBounds.minX;
  const westWidth = westBankBounds.maxX - westBankBounds.minX;
  const westCenterX = (westBankBounds.minX + westBankBounds.maxX) * 0.5;
  const eastWidth = eastBankBounds.maxX - eastBankBounds.minX;
  const eastCenterX = (eastBankBounds.minX + eastBankBounds.maxX) * 0.5;

  // Shared geometries & materials (disposed on unmount)
  const resources = useMemo(() => {
    const trunkGeom = new THREE.CylinderGeometry(0.18, 0.28, 1.4, 6);
    const canopyGeom = new THREE.ConeGeometry(1.15, 2.1, 6);
    const rockGeom = new THREE.DodecahedronGeometry(0.55, 0);
    const crystalGeom = new THREE.OctahedronGeometry(0.45, 0);
    const waterRippleGeom = new THREE.PlaneGeometry(riverWidth * 0.85, totalDepth, 1, 8);
    const westBankGeom = createBankGeometry(westWidth, totalDepth, westCenterX);
    const eastBankGeom = createBankGeometry(eastWidth, totalDepth, eastCenterX);

    const crystalMat = new THREE.MeshStandardMaterial({
      color: visualConfig.propSecondaryColor,
      emissive: visualConfig.accentGlowColor,
      emissiveIntensity: 0.35,
      roughness: 0.4,
      flatShading: true,
    });
    const waterRippleMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float waveA = sin(vUv.y * 42.0 + uTime * 1.3);
          float waveB = sin(vUv.y * 23.0 - vUv.x * 17.0 - uTime * 0.8);
          float ripple = smoothstep(0.35, 0.95, waveA * 0.55 + waveB * 0.45);
          gl_FragColor = vec4(vec3(0.24, 0.78, 0.82), 0.08 + ripple * 0.16);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    return {
      geometries: [
        trunkGeom,
        canopyGeom,
        rockGeom,
        crystalGeom,
        waterRippleGeom,
        westBankGeom,
        eastBankGeom,
      ],
      materials: [crystalMat, waterRippleMat],
      trunkGeom,
      canopyGeom,
      rockGeom,
      crystalGeom,
      waterRippleGeom,
      westBankGeom,
      eastBankGeom,
      trunkMat: trunkMaterial,
      canopyMat: canopyMaterial,
      rockMat: rockMaterial,
      crystalMat,
      waterRippleMat,
    };
  }, [
    canopyMaterial,
    eastCenterX,
    eastWidth,
    riverWidth,
    rockMaterial,
    totalDepth,
    trunkMaterial,
    visualConfig.accentGlowColor,
    visualConfig.propSecondaryColor,
    visualConfig.propPrimaryColor,
    westCenterX,
    westWidth,
  ]);

  useEffect(() => {
    resources.canopyMat.color.set(visualConfig.propPrimaryColor);
    resources.crystalMat.color.set(visualConfig.propSecondaryColor);
    resources.crystalMat.emissive.set(visualConfig.accentGlowColor);
    resources.crystalMat.emissiveIntensity = era === 'FUTURE' ? 0.55 : 0.15;
  }, [era, resources, visualConfig]);

  useEffect(() => {
    applyInstances(trunkMeshRef.current, SCENERY_TREE_INSTANCES, 0.7);
    applyInstances(canopyMeshRef.current, SCENERY_TREE_INSTANCES, 2.05);
    applyInstances(rockMeshRef.current, ROCK_INSTANCES, 0);
    applyInstances(crystalMeshRef.current, CRYSTAL_INSTANCES, 0.55);
  }, [era]);

  useEffect(() => {
    return () => {
      for (const geom of resources.geometries) {
        geom.dispose();
      }
      for (const mat of resources.materials) {
        mat.dispose();
      }
    };
  }, [resources]);

  useFrame(({ clock }) => {
    if (!riverRippleRef.current) {
      return;
    }
    const t = clock.elapsedTime;
    resources.waterRippleMat.uniforms.uTime!.value = t;
    riverRippleRef.current.position.z = Math.sin(t * 0.9) * 0.45;
    riverRippleRef.current.position.y = -0.22 + Math.sin(t * 2.1) * 0.02;
  });

  return (
    <group name="world-1-level-1-kit">
      {/* Deep chasm bed beneath river & ground */}
      <mesh position={[0, -0.8, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[totalWidth + 24, totalDepth + 24]} />
        <primitive object={terrainMaterial} attach="material" />
      </mesh>

      {/* West Bank terrain slab */}
      <mesh
        geometry={resources.westBankGeom}
        position={[westCenterX, -0.25, 0]}
        receiveShadow
      >
        <primitive object={bankMaterial} attach="material" />
      </mesh>

      {/* East Bank terrain slab */}
      <mesh
        geometry={resources.eastBankGeom}
        position={[eastCenterX, -0.25, 0]}
        receiveShadow
      >
        <primitive object={bankMaterial} attach="material" />
      </mesh>

      {/* Animated River Channel */}
      <mesh
        position={[riverCenterX, -0.32, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[riverWidth, totalDepth + 12]} />
        <primitive object={waterMaterial} attach="material" />
      </mesh>
      <mesh
        ref={riverRippleRef}
        geometry={resources.waterRippleGeom}
        material={resources.waterRippleMat}
        position={[riverCenterX, -0.22, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      />

      {/* Era-specific bridge abutment markers on banks (non-solid visual framing) */}
      {era === 'PAST' && (
        <group>
          <mesh position={[-2.4, 0.45, -1.8]} castShadow>
            <cylinderGeometry args={[0.16, 0.2, 0.9, 6]} />
            <meshStandardMaterial color="#6D4B32" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[-2.4, 0.45, 1.8]} castShadow>
            <cylinderGeometry args={[0.16, 0.2, 0.9, 6]} />
            <meshStandardMaterial color="#6D4B32" roughness={0.9} flatShading />
          </mesh>
        </group>
      )}
      {era === 'PRESENT' && (
        <group>
          <mesh position={[-2.5, 0.45, -1.8]} castShadow>
            <boxGeometry args={[0.3, 0.9, 0.3]} />
            <meshStandardMaterial color="#5B6B82" roughness={0.7} flatShading />
          </mesh>
          <mesh position={[2.5, 0.45, 1.8]} castShadow>
            <boxGeometry args={[0.3, 0.9, 0.3]} />
            <meshStandardMaterial color="#5B6B82" roughness={0.7} flatShading />
          </mesh>
        </group>
      )}

      {/* Instanced scenery trees */}
      <instancedMesh
        ref={trunkMeshRef}
        args={[resources.trunkGeom, resources.trunkMat, SCENERY_TREE_INSTANCES.length]}
        castShadow
        receiveShadow
      />
      <instancedMesh
        ref={canopyMeshRef}
        args={[resources.canopyGeom, resources.canopyMat, SCENERY_TREE_INSTANCES.length]}
        castShadow
        receiveShadow
      />

      {/* Instanced rocks */}
      <instancedMesh
        ref={rockMeshRef}
        args={[resources.rockGeom, resources.rockMat, ROCK_INSTANCES.length]}
        castShadow
        receiveShadow
      />

      {/* Future overgrown crystal flora (shown in FUTURE era) */}
      {era === 'FUTURE' && (
        <instancedMesh
          ref={crystalMeshRef}
          args={[resources.crystalGeom, resources.crystalMat, CRYSTAL_INSTANCES.length]}
          castShadow
        />
      )}
    </group>
  );
}
