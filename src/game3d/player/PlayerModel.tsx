import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DARK_CHRONO_COLORS } from '../../shared';

export interface PlayerModelProps {
  position?: [number, number, number];
  rotationY?: number;
  isMoving?: boolean;
  isMovingRef?: RefObject<boolean>;
}

/**
 * Procedural low-poly Arin Vale (Chrono Scout) character mesh with
 * ref-driven idle breathing and walk limb-swing / cloak-sway animations.
 * Faces +Z in local space so rotation.y = atan2(dx, dz) aligns forward motion.
 */
export function PlayerModel({
  position = [0, 0, 0],
  rotationY = 0,
  isMoving = false,
  isMovingRef,
}: PlayerModelProps) {
  const bodyRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const cloakRef = useRef<THREE.Mesh>(null);
  const emblemRef = useRef<THREE.Mesh>(null);
  const walkPhaseRef = useRef(0);
  const contactShadow = useMemo(() => {
    const size = 32;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const distance = Math.hypot((x + 0.5) / size * 2 - 1, (y + 0.5) / size * 2 - 1);
        const alpha = Math.max(0, 1 - distance);
        const index = (y * size + x) * 4;
        data[index] = 0;
        data[index + 1] = 0;
        data[index + 2] = 0;
        data[index + 3] = Math.round(alpha * alpha * 38);
      }
    }
    const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    const geometry = new THREE.CircleGeometry(0.82, 32);
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    return { texture, geometry, material };
  }, []);
  const faceMaterial = useMemo(() => {
    if (typeof document === 'undefined') {
      throw new Error('Voxel character face requires a browser canvas.');
    }
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Unable to create the voxel face canvas context.');
    context.fillStyle = '#F0C38D';
    context.fillRect(0, 0, 16, 16);
    context.fillStyle = '#49382F';
    context.fillRect(3, 5, 2, 3);
    context.fillRect(11, 5, 2, 3);
    context.fillRect(6, 11, 4, 1);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    const material = new THREE.MeshLambertMaterial({ map: texture });
    return { texture, material };
  }, []);

  useEffect(() => {
    return () => {
      contactShadow.texture.dispose();
      contactShadow.geometry.dispose();
      contactShadow.material.dispose();
      faceMaterial.texture.dispose();
      faceMaterial.material.dispose();
    };
  }, [contactShadow, faceMaterial]);

  useFrame(({ clock }, delta) => {
    const moving = isMovingRef ? isMovingRef.current : isMoving;
    const dt = Math.min(delta, 0.05);

    if (moving) {
      walkPhaseRef.current += dt * 10.5;
    }

    const swing = moving ? Math.sin(walkPhaseRef.current) * 0.55 : 0;
    const bob = moving
      ? Math.abs(Math.sin(walkPhaseRef.current)) * 0.06
      : Math.sin(clock.elapsedTime * 2.4) * 0.025;
    const cloakTilt = moving ? 0.16 + Math.sin(walkPhaseRef.current * 2) * 0.06 : 0.04;
    const damp = 1 - Math.exp(-14 * dt);

    if (bodyRef.current) {
      bodyRef.current.position.y = THREE.MathUtils.lerp(
        bodyRef.current.position.y,
        bob,
        damp,
      );
    }
    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(
        leftLegRef.current.rotation.x,
        swing,
        damp,
      );
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(
        rightLegRef.current.rotation.x,
        -swing,
        damp,
      );
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(
        leftArmRef.current.rotation.x,
        -swing * 0.75,
        damp,
      );
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(
        rightArmRef.current.rotation.x,
        swing * 0.75,
        damp,
      );
    }
    if (cloakRef.current) {
      cloakRef.current.rotation.x = THREE.MathUtils.lerp(
        cloakRef.current.rotation.x,
        cloakTilt,
        damp,
      );
    }
    if (emblemRef.current) {
      emblemRef.current.rotation.y = clock.elapsedTime * 1.4;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh
        geometry={contactShadow.geometry}
        material={contactShadow.material}
        position={[0, 0.012, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={1}
      />
      <group ref={bodyRef}>
        {/* Left Leg */}
        <group ref={leftLegRef} position={[-0.15, 0.5, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.18, 0.5, 0.22]} />
            <meshStandardMaterial color="#405A76" roughness={1} flatShading />
          </mesh>
          <mesh position={[0, -0.47, 0.06]} castShadow>
            <boxGeometry args={[0.22, 0.14, 0.34]} />
            <meshStandardMaterial color="#40536A" roughness={1} />
          </mesh>
        </group>

        {/* Right Leg */}
        <group ref={rightLegRef} position={[0.15, 0.5, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.18, 0.5, 0.22]} />
            <meshStandardMaterial color="#405A76" roughness={1} flatShading />
          </mesh>
          <mesh position={[0, -0.47, 0.06]} castShadow>
            <boxGeometry args={[0.22, 0.14, 0.34]} />
            <meshStandardMaterial color="#40536A" roughness={1} />
          </mesh>
        </group>

        {/* Torso */}
        <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.58, 0.84, 0.4]} />
          <meshStandardMaterial
            color="#4F6A87"
            roughness={1}
          />
        </mesh>
        <mesh position={[0, 0.79, 0]} castShadow>
          <cylinderGeometry args={[0.31, 0.31, 0.12, 10]} />
          <meshStandardMaterial
            color={DARK_CHRONO_COLORS.ANTIQUE_GOLD}
            metalness={0.42}
            roughness={0.46}
          />
        </mesh>

        {/* Back Cloak */}
        <mesh ref={cloakRef} position={[0, 0.92, -0.24]} castShadow>
          <boxGeometry args={[0.48, 0.85, 0.1]} />
          <meshStandardMaterial
            color="#607C98"
            roughness={1}
            flatShading
          />
        </mesh>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.35, 1.22, 0]}>
          <mesh position={[0, -0.24, 0]} castShadow>
            <boxGeometry args={[0.14, 0.52, 0.16]} />
            <meshStandardMaterial color="#58728E" roughness={1} flatShading />
          </mesh>
        </group>

        {/* Right Arm */}
        <group ref={rightArmRef} position={[0.35, 1.22, 0]}>
          <mesh position={[0, -0.24, 0]} castShadow>
            <boxGeometry args={[0.14, 0.52, 0.16]} />
            <meshStandardMaterial color="#58728E" roughness={1} flatShading />
          </mesh>
        </group>

        {/* Antique Gold Shoulder Trim */}
        <mesh position={[0, 1.32, 0]} castShadow>
          <boxGeometry args={[0.68, 0.14, 0.48]} />
          <meshStandardMaterial
            color={DARK_CHRONO_COLORS.ANTIQUE_GOLD}
            metalness={0.4}
            roughness={0.5}
            flatShading
          />
        </mesh>

        {/* Head */}
        <mesh position={[0, 1.66, 0]} castShadow>
          <boxGeometry args={[0.42, 0.42, 0.42]} />
          <primitive object={faceMaterial.material} attach="material" />
        </mesh>
        <mesh position={[0, 1.81, -0.02]} castShadow>
          <boxGeometry args={[0.58, 0.18, 0.58]} />
          <meshStandardMaterial color="#202A42" roughness={0.86} flatShading />
        </mesh>

        {/* Visor / Front Face Marker (+Z forward) */}
        <mesh position={[0, 1.67, 0.19]}>
          <boxGeometry args={[0.24, 0.08, 0.08]} />
          <meshStandardMaterial
            color={DARK_CHRONO_COLORS.CHRONO_CYAN}
            emissive={DARK_CHRONO_COLORS.CHRONO_CYAN}
            emissiveIntensity={0.4}
            flatShading
          />
        </mesh>

        {/* Chrono Core Emblem on Back (-Z) */}
        <mesh ref={emblemRef} position={[0, 1.0, -0.34]} castShadow>
          <boxGeometry args={[0.24, 0.24, 0.18]} />
          <meshStandardMaterial
            color={DARK_CHRONO_COLORS.CHRONO_CYAN}
            emissive={DARK_CHRONO_COLORS.CHRONO_CYAN}
            emissiveIntensity={0.75}
            roughness={0.28}
            flatShading
          />
        </mesh>
      </group>
    </group>
  );
}
