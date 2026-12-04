import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { useAnimations, useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SkeletonUtils } from 'three-stdlib';
import { DARK_CHRONO_COLORS } from '../../shared';
import { EXPECTED_GLB_ASSETS, useOptionalGlbAvailability } from '../assets/modelRegistry';
import { useQualityTierContext } from '../config/qualityContext';
import { usePbrMaterial } from '../materials/pbrMaterialLibrary';

export type PlayerAnimationState = 'idle' | 'walk' | 'run' | 'jump' | 'channel';

export interface PlayerModelProps {
  position?: [number, number, number];
  rotationY?: number;
  isMoving?: boolean;
  isMovingRef?: RefObject<boolean>;
  isSprintingRef?: RefObject<boolean>;
  isGroundedRef?: RefObject<boolean>;
  speedRatioRef?: RefObject<number>;
  channelUntilRef?: RefObject<number>;
}

const CLIP_CANDIDATES: Record<PlayerAnimationState, readonly string[]> = {
  idle: ['Idle', 'idle', 'Stand', 'Breathing'],
  walk: ['Walk', 'walk', 'Walking'],
  run: ['Run', 'run', 'Running', 'Sprint'],
  jump: ['Jump', 'jump', 'Fall'],
  channel: ['Channel', 'channel', 'Interact', 'Cast'],
};

function resolveClipName(
  actions: Record<string, THREE.AnimationAction | null>,
  state: PlayerAnimationState,
): string | null {
  for (const candidate of CLIP_CANDIDATES[state]) {
    if (actions[candidate]) return candidate;
  }
  const keys = Object.keys(actions);
  if (state === 'run') {
    for (const candidate of CLIP_CANDIDATES.walk) {
      if (actions[candidate]) return candidate;
    }
  }
  if (state === 'channel' || state === 'jump') {
    for (const candidate of CLIP_CANDIDATES.idle) {
      if (actions[candidate]) return candidate;
    }
  }
  return keys[0] ?? null;
}

function determineAnimationState(
  moving: boolean,
  sprinting: boolean,
  grounded: boolean,
  channeling: boolean,
): PlayerAnimationState {
  if (!grounded) return 'jump';
  if (channeling) return 'channel';
  if (moving && sprinting) return 'run';
  if (moving) return 'walk';
  return 'idle';
}

class GlbModelErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }
  componentDidCatch(error: Error): void {
    console.warn('[PlayerModel] Falling back to articulated humanoid rig:', error.message);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function GlbHumanoidCharacter({
  url,
  isMoving,
  isMovingRef,
  isSprintingRef,
  isGroundedRef,
  speedRatioRef,
  channelUntilRef,
}: Omit<PlayerModelProps, 'position' | 'rotationY'> & { url: string }) {
  const gltf = useGLTF(url);
  const clonedScene = useMemo(() => {
    const clone = SkeletonUtils.clone(gltf.scene);
    clone.traverse((node) => {
      if (node instanceof THREE.Mesh || node instanceof THREE.SkinnedMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });
    return clone;
  }, [gltf.scene]);

  const groupRef = useRef<THREE.Group>(null);
  const { actions } = useAnimations(gltf.animations, groupRef);
  const activeStateRef = useRef<PlayerAnimationState>('idle');
  const activeClipRef = useRef<string | null>(null);

  useEffect(() => {
    const initialClip = resolveClipName(actions, 'idle');
    if (initialClip && actions[initialClip]) {
      actions[initialClip]!.reset().fadeIn(0.18).play();
      activeClipRef.current = initialClip;
    }
    return () => {
      for (const action of Object.values(actions)) {
        action?.stop();
      }
    };
  }, [actions]);

  useFrame(({ clock }) => {
    const moving = isMovingRef ? isMovingRef.current : Boolean(isMoving);
    const sprinting = isSprintingRef ? isSprintingRef.current : false;
    const grounded = isGroundedRef ? isGroundedRef.current : true;
    const channeling = channelUntilRef ? clock.elapsedTime < channelUntilRef.current : false;
    const nextState = determineAnimationState(moving, sprinting, grounded, channeling);

    if (nextState !== activeStateRef.current) {
      activeStateRef.current = nextState;
      const nextClip = resolveClipName(actions, nextState);
      if (nextClip && nextClip !== activeClipRef.current) {
        const prevAction = activeClipRef.current ? actions[activeClipRef.current] : null;
        const nextAction = actions[nextClip];
        if (nextAction) {
          nextAction.reset();
          if (nextState === 'jump') {
            nextAction.setLoop(THREE.LoopOnce, 1);
            nextAction.clampWhenFinished = true;
          } else {
            nextAction.setLoop(THREE.LoopRepeat, Infinity);
          }
          nextAction.play();
          if (prevAction && prevAction !== nextAction) {
            prevAction.crossFadeTo(nextAction, 0.18, true);
          } else {
            nextAction.fadeIn(0.18);
          }
          activeClipRef.current = nextClip;
        }
      }
    }

    const activeAction = activeClipRef.current ? actions[activeClipRef.current] : null;
    if (activeAction && (activeStateRef.current === 'walk' || activeStateRef.current === 'run')) {
      const ratio = speedRatioRef ? Math.max(0.45, speedRatioRef.current) : 1;
      activeAction.timeScale = activeStateRef.current === 'run' ? 0.95 + ratio * 0.25 : 0.75 + ratio * 0.45;
    } else if (activeAction) {
      activeAction.timeScale = 1;
    }
  });

  return (
    <group ref={groupRef}>
      <primitive object={clonedScene} />
    </group>
  );
}

/**
 * Articulated realistic humanoid Arin Vale rig built from smooth organic meshes
 * (zero cubes/boxes) with damped skeletal pose blending across Idle, Walk, Run,
 * Jump, and Channel states.
 */
function ArticulatedHumanoidRig({
  isMoving = false,
  isMovingRef,
  isSprintingRef,
  isGroundedRef,
  speedRatioRef,
  channelUntilRef,
}: Omit<PlayerModelProps, 'position' | 'rotationY'>) {
  const qualityCtx = useQualityTierContext();
  const isLowQuality = qualityCtx?.quality === 'low';

  const pelvisRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftHipRef = useRef<THREE.Group>(null);
  const rightHipRef = useRef<THREE.Group>(null);
  const leftKneeRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);
  const leftShoulderRef = useRef<THREE.Group>(null);
  const rightShoulderRef = useRef<THREE.Group>(null);
  const leftElbowRef = useRef<THREE.Group>(null);
  const rightElbowRef = useRef<THREE.Group>(null);
  const cloakRef = useRef<THREE.Mesh>(null);
  const emblemRef = useRef<THREE.Mesh>(null);

  const stridePhaseRef = useRef(0);

  const cloakMaterial = usePbrMaterial({
    kind: 'wood',
    color: '#2B3A55',
    roughness: 0.78,
    metalness: 0.04,
  });
  const trouserMaterial = usePbrMaterial({
    kind: 'wood',
    color: '#222C3D',
    roughness: 0.84,
    metalness: 0.02,
  });
  const leatherMaterial = usePbrMaterial({
    kind: 'bark',
    color: '#3B2B22',
    roughness: 0.62,
    metalness: 0.08,
  });
  const goldMaterial = usePbrMaterial({
    kind: 'metal',
    color: DARK_CHRONO_COLORS.ANTIQUE_GOLD,
    roughness: 0.28,
    metalness: 0.82,
  });

  const resources = useMemo(() => {
    const skinMat = new THREE.MeshStandardMaterial({
      color: '#DFB38C',
      roughness: 0.62,
      metalness: 0.02,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: '#1D2434',
      roughness: 0.72,
      metalness: 0.05,
    });
    const coreMat = new THREE.MeshStandardMaterial({
      color: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissive: DARK_CHRONO_COLORS.CHRONO_CYAN,
      emissiveIntensity: 0.9,
      roughness: 0.18,
      metalness: 0.25,
    });

    // Tapered organic cape profile via LatheGeometry (half-cylinder arc behind torso)
    const cloakProfile = [
      new THREE.Vector2(0.18, 0.44),
      new THREE.Vector2(0.24, 0.2),
      new THREE.Vector2(0.32, -0.18),
      new THREE.Vector2(0.38, -0.58),
    ];
    const cloakGeom = new THREE.LatheGeometry(cloakProfile, 14, Math.PI * 0.62, Math.PI * 0.76);
    const thighGeom = new THREE.CapsuleGeometry(0.085, 0.34, 8, 12);
    const shinGeom = new THREE.CapsuleGeometry(0.068, 0.32, 8, 12);
    const bootGeom = new THREE.CapsuleGeometry(0.072, 0.14, 6, 10);
    bootGeom.rotateX(Math.PI / 2);
    const pelvisGeom = new THREE.CapsuleGeometry(0.14, 0.16, 8, 12);
    pelvisGeom.rotateZ(Math.PI / 2);
    const torsoGeom = new THREE.CylinderGeometry(0.2, 0.155, 0.52, 14);
    const chestArmorGeom = new THREE.CylinderGeometry(0.215, 0.17, 0.26, 14);
    const neckGeom = new THREE.CylinderGeometry(0.062, 0.072, 0.12, 10);
    const headGeom = new THREE.SphereGeometry(0.145, 16, 14);
    headGeom.scale(0.92, 1.08, 0.98);
    const hairGeom = new THREE.SphereGeometry(0.155, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const upperArmGeom = new THREE.CapsuleGeometry(0.056, 0.24, 6, 10);
    const forearmGeom = new THREE.CapsuleGeometry(0.048, 0.22, 6, 10);
    const handGeom = new THREE.SphereGeometry(0.052, 10, 8);
    const pauldronGeom = new THREE.SphereGeometry(0.095, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const beltGeom = new THREE.TorusGeometry(0.175, 0.032, 8, 18);
    beltGeom.rotateX(Math.PI / 2);
    const emblemGeom = new THREE.OctahedronGeometry(0.11, 1);

    // Optional contact shadow only used on LOW tier
    const shadowSize = 32;
    const shadowData = new Uint8Array(shadowSize * shadowSize * 4);
    for (let y = 0; y < shadowSize; y += 1) {
      for (let x = 0; x < shadowSize; x += 1) {
        const d = Math.hypot(((x + 0.5) / shadowSize) * 2 - 1, ((y + 0.5) / shadowSize) * 2 - 1);
        const alpha = Math.max(0, 1 - d);
        const idx = (y * shadowSize + x) * 4;
        shadowData[idx + 3] = Math.round(alpha * alpha * 60);
      }
    }
    const shadowTex = new THREE.DataTexture(shadowData, shadowSize, shadowSize, THREE.RGBAFormat);
    shadowTex.needsUpdate = true;
    const shadowGeom = new THREE.CircleGeometry(0.58, 24);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });

    return {
      geometries: [
        cloakGeom,
        thighGeom,
        shinGeom,
        bootGeom,
        pelvisGeom,
        torsoGeom,
        chestArmorGeom,
        neckGeom,
        headGeom,
        hairGeom,
        upperArmGeom,
        forearmGeom,
        handGeom,
        pauldronGeom,
        beltGeom,
        emblemGeom,
        shadowGeom,
      ],
      materials: [skinMat, hairMat, coreMat, shadowMat],
      textures: [shadowTex],
      skinMat,
      hairMat,
      coreMat,
      shadowMat,
      cloakGeom,
      thighGeom,
      shinGeom,
      bootGeom,
      pelvisGeom,
      torsoGeom,
      chestArmorGeom,
      neckGeom,
      headGeom,
      hairGeom,
      upperArmGeom,
      forearmGeom,
      handGeom,
      pauldronGeom,
      beltGeom,
      emblemGeom,
      shadowGeom,
    };
  }, []);

  useEffect(() => {
    return () => {
      for (const g of resources.geometries) g.dispose();
      for (const m of resources.materials) m.dispose();
      for (const t of resources.textures) t.dispose();
    };
  }, [resources]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const moving = isMovingRef ? isMovingRef.current : isMoving;
    const sprinting = isSprintingRef ? isSprintingRef.current : false;
    const grounded = isGroundedRef ? isGroundedRef.current : true;
    const channeling = channelUntilRef ? t < channelUntilRef.current : false;
    const speedRatio = speedRatioRef ? speedRatioRef.current : moving ? 1 : 0;
    const animState = determineAnimationState(moving, sprinting, grounded, channeling);

    if (animState === 'walk' || animState === 'run') {
      const cadence = animState === 'run' ? 12.5 : 8.5;
      stridePhaseRef.current += dt * cadence * Math.max(0.55, speedRatio);
    }

    const phase = stridePhaseRef.current;
    const damp = 1 - Math.exp(-13 * dt);

    let pelvisY = 0.88;
    let torsoPitch = 0.02;
    let torsoYaw = 0;
    let headPitch = 0;
    let lHipX = 0;
    let rHipX = 0;
    let lKneeX = 0.05;
    let rKneeX = 0.05;
    let lShoulderX = 0;
    let rShoulderX = 0;
    let lShoulderZ = 0.14;
    let rShoulderZ = -0.14;
    let lElbowX = -0.22;
    let rElbowX = -0.22;
    let cloakPitch = 0.06;

    if (animState === 'idle') {
      pelvisY = 0.88 + Math.sin(t * 2.1) * 0.015;
      torsoPitch = 0.02 + Math.sin(t * 2.1) * 0.015;
      headPitch = Math.sin(t * 1.4) * 0.03;
      lShoulderZ = 0.14 + Math.sin(t * 2.1) * 0.02;
      rShoulderZ = -0.14 - Math.sin(t * 2.1) * 0.02;
      cloakPitch = 0.06 + Math.sin(t * 1.8) * 0.025;
    } else if (animState === 'walk') {
      const amp = 0.56 * Math.max(0.45, speedRatio);
      pelvisY = 0.88 + Math.abs(Math.sin(phase)) * 0.045;
      torsoPitch = 0.08;
      torsoYaw = Math.sin(phase) * 0.09;
      lHipX = Math.sin(phase) * amp;
      rHipX = -Math.sin(phase) * amp;
      lKneeX = Math.max(0.05, -Math.cos(phase) * 0.52 + 0.25);
      rKneeX = Math.max(0.05, Math.cos(phase) * 0.52 + 0.25);
      lShoulderX = -Math.sin(phase) * amp * 0.78;
      rShoulderX = Math.sin(phase) * amp * 0.78;
      lElbowX = -0.35 - Math.max(0, Math.sin(phase)) * 0.25;
      rElbowX = -0.35 - Math.max(0, -Math.sin(phase)) * 0.25;
      cloakPitch = 0.22 + Math.sin(phase * 2) * 0.06;
    } else if (animState === 'run') {
      const amp = 0.88;
      pelvisY = 0.84 + Math.abs(Math.sin(phase)) * 0.08;
      torsoPitch = 0.24;
      torsoYaw = Math.sin(phase) * 0.14;
      headPitch = -0.12;
      lHipX = Math.sin(phase) * amp;
      rHipX = -Math.sin(phase) * amp;
      lKneeX = Math.max(0.1, -Math.cos(phase) * 0.88 + 0.42);
      rKneeX = Math.max(0.1, Math.cos(phase) * 0.88 + 0.42);
      lShoulderX = -Math.sin(phase) * amp * 0.92;
      rShoulderX = Math.sin(phase) * amp * 0.92;
      lElbowX = -0.95;
      rElbowX = -0.95;
      cloakPitch = 0.46 + Math.sin(phase * 2) * 0.1;
    } else if (animState === 'jump') {
      pelvisY = 0.92;
      torsoPitch = 0.14;
      lHipX = -0.55;
      rHipX = 0.28;
      lKneeX = 0.85;
      rKneeX = 0.32;
      lShoulderX = -0.75;
      rShoulderX = -0.45;
      lShoulderZ = 0.38;
      rShoulderZ = -0.38;
      lElbowX = -0.65;
      rElbowX = -0.65;
      cloakPitch = 0.58;
    } else if (animState === 'channel') {
      pelvisY = 0.88 + Math.sin(t * 5) * 0.015;
      torsoPitch = -0.06;
      rShoulderX = -1.25;
      rShoulderZ = -0.22;
      rElbowX = -0.4;
      lShoulderX = -0.35;
      lElbowX = -0.55;
      cloakPitch = 0.28 + Math.sin(t * 7) * 0.06;
    }

    if (pelvisRef.current) {
      pelvisRef.current.position.y = THREE.MathUtils.lerp(pelvisRef.current.position.y, pelvisY, damp);
    }
    if (torsoRef.current) {
      torsoRef.current.rotation.x = THREE.MathUtils.lerp(torsoRef.current.rotation.x, torsoPitch, damp);
      torsoRef.current.rotation.y = THREE.MathUtils.lerp(torsoRef.current.rotation.y, torsoYaw, damp);
    }
    if (headRef.current) {
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, headPitch, damp);
    }
    if (leftHipRef.current) leftHipRef.current.rotation.x = THREE.MathUtils.lerp(leftHipRef.current.rotation.x, lHipX, damp);
    if (rightHipRef.current) rightHipRef.current.rotation.x = THREE.MathUtils.lerp(rightHipRef.current.rotation.x, rHipX, damp);
    if (leftKneeRef.current) leftKneeRef.current.rotation.x = THREE.MathUtils.lerp(leftKneeRef.current.rotation.x, lKneeX, damp);
    if (rightKneeRef.current) rightKneeRef.current.rotation.x = THREE.MathUtils.lerp(rightKneeRef.current.rotation.x, rKneeX, damp);

    if (leftShoulderRef.current) {
      leftShoulderRef.current.rotation.x = THREE.MathUtils.lerp(leftShoulderRef.current.rotation.x, lShoulderX, damp);
      leftShoulderRef.current.rotation.z = THREE.MathUtils.lerp(leftShoulderRef.current.rotation.z, lShoulderZ, damp);
    }
    if (rightShoulderRef.current) {
      rightShoulderRef.current.rotation.x = THREE.MathUtils.lerp(rightShoulderRef.current.rotation.x, rShoulderX, damp);
      rightShoulderRef.current.rotation.z = THREE.MathUtils.lerp(rightShoulderRef.current.rotation.z, rShoulderZ, damp);
    }
    if (leftElbowRef.current) leftElbowRef.current.rotation.x = THREE.MathUtils.lerp(leftElbowRef.current.rotation.x, lElbowX, damp);
    if (rightElbowRef.current) rightElbowRef.current.rotation.x = THREE.MathUtils.lerp(rightElbowRef.current.rotation.x, rElbowX, damp);
    if (cloakRef.current) cloakRef.current.rotation.x = THREE.MathUtils.lerp(cloakRef.current.rotation.x, cloakPitch, damp);
    if (emblemRef.current) {
      emblemRef.current.rotation.y = t * 1.4;
      resources.coreMat.emissiveIntensity = animState === 'channel' ? 1.6 : 0.85 + Math.sin(t * 2.5) * 0.2;
    }
  });

  return (
    <>
      {isLowQuality && (
        <mesh
          geometry={resources.shadowGeom}
          material={resources.shadowMat}
          position={[0, 0.015, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={1}
        />
      )}

      <group ref={pelvisRef} position={[0, 0.88, 0]}>
        <mesh geometry={resources.pelvisGeom} material={trouserMaterial} castShadow receiveShadow />
        <mesh geometry={resources.beltGeom} material={goldMaterial} position={[0, 0.08, 0]} castShadow />

        {/* Left Articulated Leg */}
        <group ref={leftHipRef} position={[-0.11, -0.02, 0]}>
          <mesh geometry={resources.thighGeom} material={trouserMaterial} position={[0, -0.21, 0]} castShadow receiveShadow />
          <group ref={leftKneeRef} position={[0, -0.43, 0]}>
            <mesh geometry={resources.shinGeom} material={leatherMaterial} position={[0, -0.2, 0]} castShadow receiveShadow />
            <mesh geometry={resources.bootGeom} material={leatherMaterial} position={[0, -0.39, 0.05]} castShadow />
          </group>
        </group>

        {/* Right Articulated Leg */}
        <group ref={rightHipRef} position={[0.11, -0.02, 0]}>
          <mesh geometry={resources.thighGeom} material={trouserMaterial} position={[0, -0.21, 0]} castShadow receiveShadow />
          <group ref={rightKneeRef} position={[0, -0.43, 0]}>
            <mesh geometry={resources.shinGeom} material={leatherMaterial} position={[0, -0.2, 0]} castShadow receiveShadow />
            <mesh geometry={resources.bootGeom} material={leatherMaterial} position={[0, -0.39, 0.05]} castShadow />
          </group>
        </group>

        {/* Torso & Upper Body */}
        <group ref={torsoRef} position={[0, 0.08, 0]}>
          <mesh geometry={resources.torsoGeom} material={cloakMaterial} position={[0, 0.26, 0]} castShadow receiveShadow />
          <mesh geometry={resources.chestArmorGeom} material={leatherMaterial} position={[0, 0.34, 0]} castShadow receiveShadow />

          {/* Flowing Cape */}
          <mesh
            ref={cloakRef}
            geometry={resources.cloakGeom}
            material={cloakMaterial}
            position={[0, 0.44, -0.06]}
            castShadow
            receiveShadow
          />

          {/* Chrono Core Emblem on Back */}
          <mesh
            ref={emblemRef}
            geometry={resources.emblemGeom}
            material={resources.coreMat}
            position={[0, 0.35, -0.22]}
            castShadow
          />

          {/* Head & Hair */}
          <group ref={headRef} position={[0, 0.55, 0]}>
            <mesh geometry={resources.neckGeom} material={resources.skinMat} position={[0, 0.05, 0]} castShadow />
            <mesh geometry={resources.headGeom} material={resources.skinMat} position={[0, 0.19, 0.01]} castShadow receiveShadow />
            <mesh geometry={resources.hairGeom} material={resources.hairMat} position={[0, 0.22, -0.01]} castShadow />
          </group>

          {/* Left Articulated Arm */}
          <group ref={leftShoulderRef} position={[-0.24, 0.46, 0]}>
            <mesh geometry={resources.pauldronGeom} material={goldMaterial} position={[0, 0.02, 0]} castShadow />
            <mesh geometry={resources.upperArmGeom} material={cloakMaterial} position={[0, -0.15, 0]} castShadow />
            <group ref={leftElbowRef} position={[0, -0.3, 0]}>
              <mesh geometry={resources.forearmGeom} material={leatherMaterial} position={[0, -0.13, 0]} castShadow />
              <mesh geometry={resources.handGeom} material={resources.skinMat} position={[0, -0.27, 0]} castShadow />
            </group>
          </group>

          {/* Right Articulated Arm */}
          <group ref={rightShoulderRef} position={[0.24, 0.46, 0]}>
            <mesh geometry={resources.pauldronGeom} material={goldMaterial} position={[0, 0.02, 0]} castShadow />
            <mesh geometry={resources.upperArmGeom} material={cloakMaterial} position={[0, -0.15, 0]} castShadow />
            <group ref={rightElbowRef} position={[0, -0.3, 0]}>
              <mesh geometry={resources.forearmGeom} material={leatherMaterial} position={[0, -0.13, 0]} castShadow />
              <mesh geometry={resources.handGeom} material={resources.skinMat} position={[0, -0.27, 0]} castShadow />
            </group>
          </group>
        </group>
      </group>
    </>
  );
}

function GroundContactShadow({
  isGroundedRef,
}: {
  isGroundedRef?: RefObject<boolean>;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  const shadowResources = useMemo(() => {
    const geom = new THREE.CircleGeometry(0.68, 24);
    let tex: THREE.CanvasTexture | null = null;
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 31);
        grad.addColorStop(0, 'rgba(6, 10, 18, 0.52)');
        grad.addColorStop(0.55, 'rgba(6, 10, 18, 0.24)');
        grad.addColorStop(1, 'rgba(6, 10, 18, 0.0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);
      }
      tex = new THREE.CanvasTexture(canvas);
    }
    const mat = new THREE.MeshBasicMaterial({
      color: '#070B14',
      map: tex,
      transparent: true,
      opacity: tex ? 0.95 : 0.34,
      depthWrite: false,
    });
    return { geom, tex, mat };
  }, []);

  useEffect(() => {
    return () => {
      shadowResources.geom.dispose();
      shadowResources.tex?.dispose();
      shadowResources.mat.dispose();
    };
  }, [shadowResources]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const grounded = isGroundedRef ? Boolean(isGroundedRef.current) : true;
    const targetScale = grounded ? 1.0 : 0.72;
    const targetOpacity = (grounded ? 0.95 : 0.45) * (shadowResources.tex ? 1 : 0.35);
    const blend = 1 - Math.exp(-12 * Math.min(delta, 0.05));
    const nextScale = THREE.MathUtils.lerp(mesh.scale.x, targetScale, blend);
    mesh.scale.set(nextScale, nextScale, 1);
    shadowResources.mat.opacity = THREE.MathUtils.lerp(
      shadowResources.mat.opacity,
      targetOpacity,
      blend,
    );
  });

  return (
    <mesh
      ref={meshRef}
      geometry={shadowResources.geom}
      material={shadowResources.mat}
      position={[0, 0.025, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={1}
    />
  );
}

/**
 * Arin Vale third-person character renderer.
 * Automatically loads `/assets/models/characters/arin-vale.glb` via `useGLTF` +
 * `useAnimations` when supplied on disk, otherwise renders the articulated
 * organic humanoid rig (zero cubes/boxes) with smooth state-blended animations.
 */
export function PlayerModel({
  position = [0, 0, 0],
  rotationY = 0,
  isMoving = false,
  isMovingRef,
  isSprintingRef,
  isGroundedRef,
  speedRatioRef,
  channelUntilRef,
}: PlayerModelProps) {
  const glbUrl = EXPECTED_GLB_ASSETS.PLAYER_ARIN_VALE.publicUrl;
  const hasExternalGlb = useOptionalGlbAvailability(glbUrl);

  const fallbackRig = (
    <ArticulatedHumanoidRig
      isMoving={isMoving}
      isMovingRef={isMovingRef}
      isSprintingRef={isSprintingRef}
      isGroundedRef={isGroundedRef}
      speedRatioRef={speedRatioRef}
      channelUntilRef={channelUntilRef}
    />
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]} name="player-arin-vale">
      <GroundContactShadow isGroundedRef={isGroundedRef} />
      {hasExternalGlb ? (
        <GlbModelErrorBoundary fallback={fallbackRig}>
          <Suspense fallback={fallbackRig}>
            <GlbHumanoidCharacter
              url={glbUrl}
              isMoving={isMoving}
              isMovingRef={isMovingRef}
              isSprintingRef={isSprintingRef}
              isGroundedRef={isGroundedRef}
              speedRatioRef={speedRatioRef}
              channelUntilRef={channelUntilRef}
            />
          </Suspense>
        </GlbModelErrorBoundary>
      ) : (
        fallbackRig
      )}
    </group>
  );
}
