import { useRef, type RefObject } from 'react';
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
      <group ref={bodyRef}>
        {/* Left Leg */}
        <group ref={leftLegRef} position={[-0.15, 0.5, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.18, 0.5, 0.22]} />
            <meshStandardMaterial color="#1D253B" roughness={0.85} flatShading />
          </mesh>
        </group>

        {/* Right Leg */}
        <group ref={rightLegRef} position={[0.15, 0.5, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.18, 0.5, 0.22]} />
            <meshStandardMaterial color="#1D253B" roughness={0.85} flatShading />
          </mesh>
        </group>

        {/* Torso */}
        <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.26, 0.36, 0.82, 6]} />
          <meshStandardMaterial
            color={DARK_CHRONO_COLORS.SECONDARY_BACKGROUND}
            roughness={0.8}
            flatShading
          />
        </mesh>

        {/* Back Cloak */}
        <mesh ref={cloakRef} position={[0, 0.92, -0.24]} castShadow>
          <boxGeometry args={[0.48, 0.85, 0.1]} />
          <meshStandardMaterial color="#192138" roughness={0.88} flatShading />
        </mesh>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.35, 1.22, 0]}>
          <mesh position={[0, -0.24, 0]} castShadow>
            <boxGeometry args={[0.14, 0.52, 0.16]} />
            <meshStandardMaterial color="#232D4B" roughness={0.82} flatShading />
          </mesh>
        </group>

        {/* Right Arm */}
        <group ref={rightArmRef} position={[0.35, 1.22, 0]}>
          <mesh position={[0, -0.24, 0]} castShadow>
            <boxGeometry args={[0.14, 0.52, 0.16]} />
            <meshStandardMaterial color="#232D4B" roughness={0.82} flatShading />
          </mesh>
        </group>

        {/* Antique Gold Shoulder Trim */}
        <mesh position={[0, 1.32, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.28, 0.14, 6]} />
          <meshStandardMaterial
            color={DARK_CHRONO_COLORS.ANTIQUE_GOLD}
            metalness={0.4}
            roughness={0.5}
            flatShading
          />
        </mesh>

        {/* Head */}
        <mesh position={[0, 1.66, 0]} castShadow>
          <dodecahedronGeometry args={[0.24, 0]} />
          <meshStandardMaterial
            color={DARK_CHRONO_COLORS.MOON_SILVER}
            roughness={0.75}
            flatShading
          />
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
          <octahedronGeometry args={[0.14, 0]} />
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
