import { useEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { WorldPosition } from '../../shared';
import { isFiniteWorldPosition } from '../systems/stateValidation';

export interface ThirdPersonCameraProps {
  target?: [number, number, number];
  followTargetRef?: RefObject<THREE.Vector3>;
  ignoreRootRef?: RefObject<THREE.Object3D | null>;
  focusPosition?: WorldPosition | null;
  minDistance?: number;
  maxDistance?: number;
  minPolarAngle?: number;
  maxPolarAngle?: number;
}

const DEFAULT_DISTANCE = 8.8;
const DEFAULT_MIN_DISTANCE = 4.5;
const DEFAULT_MAX_DISTANCE = 15;
const DEFAULT_MIN_POLAR = Math.PI * 0.18;
const DEFAULT_MAX_POLAR = Math.PI * 0.46;
const FOLLOW_HEIGHT_OFFSET = 1.2;
const OBSTRUCTION_MARGIN = 0.35;
const MIN_PULL_IN_DISTANCE = 1.25;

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
 * Custom third-person follow camera with pointer drag-to-orbit, wheel zoom,
 * clamped polar/distance bounds, raycast obstruction pull-in, and optional
 * smooth tutorial focus target override.
 */
export function ThirdPersonCamera({
  target = [0, FOLLOW_HEIGHT_OFFSET, 0],
  followTargetRef,
  ignoreRootRef,
  focusPosition = null,
  minDistance = DEFAULT_MIN_DISTANCE,
  maxDistance = DEFAULT_MAX_DISTANCE,
  minPolarAngle = DEFAULT_MIN_POLAR,
  maxPolarAngle = DEFAULT_MAX_POLAR,
}: ThirdPersonCameraProps) {
  const { camera, gl, scene } = useThree();

  const yawRef = useRef(-Math.PI * 0.35);
  const polarRef = useRef(Math.PI * 0.34);
  const distanceRef = useRef(DEFAULT_DISTANCE);
  const draggingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const lastPointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const smoothedPivotRef = useRef(
    new THREE.Vector3(target[0], target[1], target[2]),
  );
  const desiredPivotVec = useRef(new THREE.Vector3());
  const desiredCamVec = useRef(new THREE.Vector3());
  const rayDirVec = useRef(new THREE.Vector3());
  const raycasterRef = useRef(new THREE.Raycaster());
  const occludersRef = useRef<THREE.Mesh[]>([]);
  const lastOccluderScanSecRef = useRef(-1);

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

      yawRef.current -= dx * 0.0065;
      polarRef.current = THREE.MathUtils.clamp(
        polarRef.current - dy * 0.0055,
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
      distanceRef.current = THREE.MathUtils.clamp(
        distanceRef.current + event.deltaY * 0.008,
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

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const followSmooth = 1 - Math.exp(-10 * dt);

    if (isFiniteWorldPosition(focusPosition)) {
      desiredPivotVec.current.set(
        focusPosition.x,
        focusPosition.y + 0.9,
        focusPosition.z,
      );
    } else if (
      followTargetRef &&
      isFiniteWorldPosition(followTargetRef.current)
    ) {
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

    const sinPolar = Math.sin(polarRef.current);
    const cosPolar = Math.cos(polarRef.current);
    const offsetX = distanceRef.current * sinPolar * Math.sin(yawRef.current);
    const offsetY = distanceRef.current * cosPolar;
    const offsetZ = distanceRef.current * sinPolar * Math.cos(yawRef.current);

    desiredCamVec.current.set(
      smoothedPivotRef.current.x + offsetX,
      smoothedPivotRef.current.y + offsetY,
      smoothedPivotRef.current.z + offsetZ,
    );

    // Raycast only against cached non-instanced solid meshes (~4Hz cache refresh)
    // to avoid walking thousands of instanced terrain/tree cubes every frame.
    rayDirVec.current
      .subVectors(desiredCamVec.current, smoothedPivotRef.current);
    const desiredDist = rayDirVec.current.length();
    const ignoreRoot = ignoreRootRef?.current;

    if (
      lastOccluderScanSecRef.current < 0 ||
      clock.elapsedTime - lastOccluderScanSecRef.current > 0.25
    ) {
      lastOccluderScanSecRef.current = clock.elapsedTime;
      const list = occludersRef.current;
      list.length = 0;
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
          (mat instanceof THREE.Material && mat.transparent)
        ) {
          return;
        }
        list.push(obj);
      });
    }

    let finalDistance = desiredDist;
    if (desiredDist > 0.01 && occludersRef.current.length > 0) {
      rayDirVec.current.divideScalar(desiredDist);
      const raycaster = raycasterRef.current;
      raycaster.set(smoothedPivotRef.current, rayDirVec.current);
      raycaster.near = 0.2;
      raycaster.far = desiredDist;

      const hits = raycaster.intersectObjects(occludersRef.current, false);
      for (const hit of hits) {
        if (!hit.object.visible) {
          continue;
        }
        const pulled = Math.max(MIN_PULL_IN_DISTANCE, hit.distance - OBSTRUCTION_MARGIN);
        if (pulled < finalDistance) {
          finalDistance = pulled;
        }
        break;
      }
    }

    camera.position
      .copy(smoothedPivotRef.current)
      .addScaledVector(rayDirVec.current, finalDistance);
    camera.lookAt(smoothedPivotRef.current);
  });

  return null;
}
