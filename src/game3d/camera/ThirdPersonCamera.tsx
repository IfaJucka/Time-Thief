import { useEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { WorldPosition } from '../../shared';
import { useGameSelector, useWorld3DEvents } from '../bridge';
import { sampleWalkableGroundHeight } from '../environment/kits/terrainHeight';
import { getLevelVisualDef } from '../levels';
import { getSafeTimelineEra, isFiniteWorldPosition } from '../systems/stateValidation';

export interface ThirdPersonCameraProps {
  target?: [number, number, number];
  followTargetRef?: RefObject<THREE.Vector3>;
  ignoreRootRef?: RefObject<THREE.Object3D | null>;
  focusPosition?: WorldPosition | null;
  cameraSensitivity?: number;
  isSprintingRef?: RefObject<boolean>;
  minDistance?: number;
  maxDistance?: number;
  minPolarAngle?: number;
  maxPolarAngle?: number;
}

const DEFAULT_DISTANCE = 6.8;
const DEFAULT_MIN_DISTANCE = 3.8;
const DEFAULT_MAX_DISTANCE = 14.0;
const DEFAULT_MIN_POLAR = Math.PI * 0.16;
const DEFAULT_MAX_POLAR = Math.PI * 0.47;
const FOLLOW_HEIGHT_OFFSET = 1.38;
const SHOULDER_OFFSET = 0.52;
const OBSTRUCTION_MARGIN = 0.45;
const MIN_PULL_IN_DISTANCE = 1.9;
const BASE_FOV = 50;
const SPRINT_FOV = 56;

export function clampZoomDistance(
  currentDistance: number,
  rawDeltaY: number,
  deltaMode: number,
  minDistance: number = DEFAULT_MIN_DISTANCE,
  maxDistance: number = DEFAULT_MAX_DISTANCE,
): number {
  const modeMultiplier = deltaMode === 1 ? 18 : deltaMode === 2 ? 96 : 1;
  const normalizedDelta = Number.isFinite(rawDeltaY) ? rawDeltaY * modeMultiplier : 0;
  const clampedStep = Math.max(-0.5, Math.min(0.5, normalizedDelta * 0.0045));
  const safeCurrent = Number.isFinite(currentDistance) ? currentDistance : DEFAULT_DISTANCE;
  return THREE.MathUtils.clamp(safeCurrent + clampedStep, minDistance, maxDistance);
}

export function computeOrbitSensitivity(cameraSensitivity: number): number {
  const clamped = Number.isFinite(cameraSensitivity)
    ? Math.max(0.1, Math.min(1.5, cameraSensitivity))
    : 0.6;
  return 0.0025 + clamped * 0.0075;
}

function isDescendantOf(
  obj: THREE.Object3D,
  ancestor: THREE.Object3D | null | undefined,
): boolean {
  if (!ancestor) {
    return false;
  }
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr === ancestor) {
      return true;
    }
    curr = curr.parent;
  }
  return false;
}

/**
 * GTA-inspired over-the-shoulder third-person camera with smooth damping,
 * adjustable orbit sensitivity, dynamic sprint FOV, tutorial focus override,
 * event-cached mesh occlusion pull-in, and analytical terrain-floor clearance.
 */
export function ThirdPersonCamera({
  target = [0, FOLLOW_HEIGHT_OFFSET, 0],
  followTargetRef,
  ignoreRootRef,
  focusPosition = null,
  cameraSensitivity = 0.6,
  isSprintingRef,
  minDistance = DEFAULT_MIN_DISTANCE,
  maxDistance = DEFAULT_MAX_DISTANCE,
  minPolarAngle = DEFAULT_MIN_POLAR,
  maxPolarAngle = DEFAULT_MAX_POLAR,
}: ThirdPersonCameraProps) {
  const { camera, gl, scene } = useThree();

  const level = useGameSelector((s) => s?.level ?? null);
  const activeEra = getSafeTimelineEra(useGameSelector((s) => s?.timeline?.activeEra));
  const visualDef = getLevelVisualDef(level?.levelId);

  const targetYawRef = useRef(-Math.PI * 0.35);
  const targetPolarRef = useRef(Math.PI * 0.35);
  const targetDistanceRef = useRef(DEFAULT_DISTANCE);

  const smoothedYawRef = useRef(-Math.PI * 0.35);
  const smoothedPolarRef = useRef(Math.PI * 0.35);
  const zoomedDistanceRef = useRef(DEFAULT_DISTANCE);
  const smoothedDistanceRef = useRef(DEFAULT_DISTANCE);
  const smoothedShoulderRef = useRef(SHOULDER_OFFSET);
  const smoothedFovRef = useRef(BASE_FOV);

  const draggingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const sensitivityRef = useRef(cameraSensitivity);
  sensitivityRef.current = cameraSensitivity;

  const smoothedPivotRef = useRef(
    new THREE.Vector3(target[0], target[1], target[2]),
  );
  const desiredPivotVec = useRef(new THREE.Vector3());
  const shoulderPivotVec = useRef(new THREE.Vector3());
  const desiredCamVec = useRef(new THREE.Vector3());
  const rayDirVec = useRef(new THREE.Vector3());
  const raycasterRef = useRef(new THREE.Raycaster());
  const occludersRef = useRef<THREE.Mesh[]>([]);
  const occludersDirtyRef = useRef(true);

  const refreshOccluders = () => {
    const list = occludersRef.current;
    list.length = 0;
    const ignoreRoot = ignoreRootRef?.current;
    scene.traverse((obj) => {
      if (
        !(obj instanceof THREE.Mesh) ||
        obj instanceof THREE.InstancedMesh ||
        !obj.visible ||
        obj.renderOrder < 0 ||
        isDescendantOf(obj, ignoreRoot)
      ) {
        return;
      }
      const mat = obj.material;
      if (
        mat instanceof THREE.MeshBasicMaterial ||
        mat instanceof THREE.ShaderMaterial ||
        (mat instanceof THREE.Material && mat.transparent)
      ) {
        return;
      }
      list.push(obj);
    });
    occludersDirtyRef.current = false;
  };

  useEffect(() => {
    occludersDirtyRef.current = true;
  }, [activeEra, level?.levelId]);

  useWorld3DEvents({
    onTimelineChanged: () => {
      occludersDirtyRef.current = true;
    },
    onObjectStateChanged: () => {
      occludersDirtyRef.current = true;
    },
  });

  useEffect(() => {
    const domElement = gl.domElement;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.button !== 2) {
        return;
      }
      draggingRef.current = true;
      activePointerIdRef.current = event.pointerId;
      lastPointerRef.current = { x: event.clientX, y: event.clientY };
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!draggingRef.current || activePointerIdRef.current !== event.pointerId) {
        return;
      }
      const dx = event.clientX - lastPointerRef.current.x;
      const dy = event.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: event.clientX, y: event.clientY };

      const sens = computeOrbitSensitivity(sensitivityRef.current);
      targetYawRef.current -= dx * sens;
      targetPolarRef.current = THREE.MathUtils.clamp(
        targetPolarRef.current - dy * sens * 0.85,
        minPolarAngle,
        maxPolarAngle,
      );
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (activePointerIdRef.current === event.pointerId) {
        draggingRef.current = false;
        activePointerIdRef.current = null;
      }
    };

    const handleBlur = () => {
      draggingRef.current = false;
      activePointerIdRef.current = null;
    };

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      targetDistanceRef.current = clampZoomDistance(
        targetDistanceRef.current,
        event.deltaY,
        event.deltaMode,
        minDistance,
        maxDistance,
      );
    };

    domElement.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('blur', handleBlur);
    domElement.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      domElement.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('blur', handleBlur);
      domElement.removeEventListener('wheel', handleWheel);
    };
  }, [gl, maxDistance, maxPolarAngle, minDistance, minPolarAngle]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const followSmooth = 1 - Math.exp(-11 * dt);
    const orbitSmooth = 1 - Math.exp(-18 * dt);

    const hasFocusOverride = isFiniteWorldPosition(focusPosition);
    if (hasFocusOverride) {
      desiredPivotVec.current.set(
        focusPosition.x,
        focusPosition.y + 0.9,
        focusPosition.z,
      );
    } else if (followTargetRef && isFiniteWorldPosition(followTargetRef.current)) {
      desiredPivotVec.current.set(
        followTargetRef.current.x,
        followTargetRef.current.y + FOLLOW_HEIGHT_OFFSET,
        followTargetRef.current.z,
      );
    } else if (target.every((value) => Number.isFinite(value))) {
      desiredPivotVec.current.set(target[0], target[1], target[2]);
    } else {
      desiredPivotVec.current.set(0, FOLLOW_HEIGHT_OFFSET, 0);
    }

    smoothedPivotRef.current.lerp(desiredPivotVec.current, followSmooth);
    smoothedYawRef.current = THREE.MathUtils.lerp(
      smoothedYawRef.current,
      targetYawRef.current,
      orbitSmooth,
    );
    smoothedPolarRef.current = THREE.MathUtils.lerp(
      smoothedPolarRef.current,
      targetPolarRef.current,
      orbitSmooth,
    );

    const targetShoulder = hasFocusOverride ? 0 : SHOULDER_OFFSET;
    smoothedShoulderRef.current = THREE.MathUtils.lerp(
      smoothedShoulderRef.current,
      targetShoulder,
      followSmooth,
    );

    // Over-the-shoulder right offset perpendicular to camera yaw
    const rightX = Math.cos(smoothedYawRef.current);
    const rightZ = -Math.sin(smoothedYawRef.current);
    shoulderPivotVec.current.set(
      smoothedPivotRef.current.x + rightX * smoothedShoulderRef.current,
      smoothedPivotRef.current.y,
      smoothedPivotRef.current.z + rightZ * smoothedShoulderRef.current,
    );

    zoomedDistanceRef.current = THREE.MathUtils.lerp(
      zoomedDistanceRef.current,
      targetDistanceRef.current,
      1 - Math.exp(-10 * dt),
    );
    const activeZoomDist = zoomedDistanceRef.current;

    const sinPolar = Math.sin(smoothedPolarRef.current);
    const cosPolar = Math.cos(smoothedPolarRef.current);
    const offsetX = activeZoomDist * sinPolar * Math.sin(smoothedYawRef.current);
    const offsetY = activeZoomDist * cosPolar;
    const offsetZ = activeZoomDist * sinPolar * Math.cos(smoothedYawRef.current);

    desiredCamVec.current.set(
      shoulderPivotVec.current.x + offsetX,
      shoulderPivotVec.current.y + offsetY,
      shoulderPivotVec.current.z + offsetZ,
    );

    if (occludersDirtyRef.current) {
      refreshOccluders();
    }

    rayDirVec.current.subVectors(desiredCamVec.current, shoulderPivotVec.current);
    const desiredDist = rayDirVec.current.length();
    let unobstructedDist = desiredDist;

    if (desiredDist > 0.01) {
      rayDirVec.current.divideScalar(desiredDist);

      // 1. Raycast against event-cached solid meshes (no per-frame scene.traverse)
      if (occludersRef.current.length > 0) {
        const raycaster = raycasterRef.current;
        raycaster.set(shoulderPivotVec.current, rayDirVec.current);
        raycaster.near = 0.2;
        raycaster.far = desiredDist;

        const hits = raycaster.intersectObjects(occludersRef.current, false);
        for (const hit of hits) {
          if (!hit.object.visible) continue;
          const pulled = Math.max(MIN_PULL_IN_DISTANCE, hit.distance - OBSTRUCTION_MARGIN);
          if (pulled < unobstructedDist) {
            unobstructedDist = pulled;
          }
          break;
        }
      }

      // 2. Analytical terrain clearance sampling along the camera ray
      const samples = 6;
      for (let i = 1; i <= samples; i += 1) {
        const d = (unobstructedDist * i) / samples;
        const sx = shoulderPivotVec.current.x + rayDirVec.current.x * d;
        const sy = shoulderPivotVec.current.y + rayDirVec.current.y * d;
        const sz = shoulderPivotVec.current.z + rayDirVec.current.z * d;
        const groundY = sampleWalkableGroundHeight(sx, sz, level, visualDef, activeEra);
        if (sy < groundY + 0.55) {
          unobstructedDist = Math.max(MIN_PULL_IN_DISTANCE, d - 0.35);
          break;
        }
      }
    }

    // Fast pull-in on occlusion, smooth spring-back when clear
    const distRate = unobstructedDist < smoothedDistanceRef.current ? 24 : 9;
    smoothedDistanceRef.current = THREE.MathUtils.lerp(
      smoothedDistanceRef.current,
      unobstructedDist,
      1 - Math.exp(-distRate * dt),
    );

    camera.position
      .copy(shoulderPivotVec.current)
      .addScaledVector(rayDirVec.current, smoothedDistanceRef.current);

    // Clamp final camera Y safely above local ground
    const camGroundY = sampleWalkableGroundHeight(
      camera.position.x,
      camera.position.z,
      level,
      visualDef,
      activeEra,
    );
    if (camera.position.y < camGroundY + 0.45) {
      camera.position.y = camGroundY + 0.45;
    }

    camera.lookAt(shoulderPivotVec.current);

    // Dynamic sprint FOV
    if (camera instanceof THREE.PerspectiveCamera) {
      const targetFov =
        !hasFocusOverride && isSprintingRef?.current ? SPRINT_FOV : BASE_FOV;
      if (Math.abs(smoothedFovRef.current - targetFov) > 0.02) {
        smoothedFovRef.current = THREE.MathUtils.lerp(
          smoothedFovRef.current,
          targetFov,
          1 - Math.exp(-8 * dt),
        );
        camera.fov = smoothedFovRef.current;
        camera.updateProjectionMatrix();
      }
    }
  });

  return null;
}
