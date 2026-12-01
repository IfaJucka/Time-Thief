import { useEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { WorldPosition } from '../../shared';
import {
  PlayerPositionSync,
  useGame3DBridge,
  useGameSelector,
  useWorld3DEvents,
} from '../bridge';
import { LEVEL1_LAYOUT_CONFIG } from '../config/level1Layout';
import {
  buildColliders,
  findSafePosition,
  isPositionBlocked,
  resolveMovement,
  type Collider2D,
} from '../systems/collision';
import { PlayerModel } from './PlayerModel';
import { usePlayerInput } from './usePlayerInput';

const PLAYER_MOVE_SPEED = 5.5;
const ROTATION_LERP_SPEED = 12;

export interface PlayerControllerProps {
  playerPositionRef: RefObject<THREE.Vector3>;
  playerGroupRef: RefObject<THREE.Group | null>;
}

function shortestAngleLerp(current: number, target: number, alpha: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) {
    diff += Math.PI * 2;
  }
  return current + diff * alpha;
}

/**
 * Third-person camera-relative player locomotion with custom 2D sliding collisions,
 * safe era-switch relocation, and ~10 Hz throttled UPDATE_PLAYER_POSITION sync.
 */
export function PlayerController({
  playerPositionRef,
  playerGroupRef,
}: PlayerControllerProps) {
  const bridge = useGame3DBridge();
  const { camera } = useThree();
  const inputRef = usePlayerInput();

  const screen = useGameSelector((s) => s?.screen ?? 'MENU');
  const levelId = useGameSelector((s) => s?.level.levelId ?? null);
  const startedAtMs = useGameSelector((s) => s?.progress.startedAtMs ?? 0);
  const playerSpawn = useGameSelector(
    (s) => s?.level.layout.playerSpawn ?? { x: 0, y: 0, z: 0 },
    (a, b) => a.x === b.x && a.y === b.y && a.z === b.z,
  );

  const collidersRef = useRef<Collider2D[]>([]);
  const rotationYRef = useRef(0);
  const isMovingRef = useRef(false);
  const positionSyncRef = useRef(new PlayerPositionSync());
  const camForwardVec = useRef(new THREE.Vector3());
  const camRightVec = useRef(new THREE.Vector3());
  const moveDirVec = useRef(new THREE.Vector3());
  const lastSessionKeyRef = useRef<string>('');

  const applyTransform = (pos: WorldPosition, rotationY: number) => {
    playerPositionRef.current.set(pos.x, pos.y, pos.z);
    rotationYRef.current = rotationY;
    if (playerGroupRef.current) {
      playerGroupRef.current.position.set(pos.x, pos.y, pos.z);
      playerGroupRef.current.rotation.y = rotationY;
    }
  };

  // Spawn & reset on level start/restart
  useEffect(() => {
    const state = bridge.getState();
    if (!state || !levelId) {
      return;
    }

    const sessionKey = `${levelId}:${startedAtMs}`;
    if (lastSessionKeyRef.current !== sessionKey) {
      lastSessionKeyRef.current = sessionKey;
      collidersRef.current = buildColliders(state, LEVEL1_LAYOUT_CONFIG);
      applyTransform(playerSpawn, 0);
      isMovingRef.current = false;
      positionSyncRef.current.reset(playerSpawn, 0);
    }
  }, [bridge, levelId, startedAtMs, playerSpawn]);

  // Rebuild colliders and perform safe relocation after TIMELINE_CHANGED or OBJECT_STATE_CHANGED
  useWorld3DEvents({
    onStateSync: (state) => {
      collidersRef.current = buildColliders(state, LEVEL1_LAYOUT_CONFIG);
    },
    onTimelineChanged: (_event, state) => {
      const nextColliders = buildColliders(state, LEVEL1_LAYOUT_CONFIG);
      collidersRef.current = nextColliders;

      // Adopt logic-provided position if logic relocated the player significantly
      const currentPos: WorldPosition = {
        x: playerPositionRef.current.x,
        y: playerPositionRef.current.y,
        z: playerPositionRef.current.z,
      };
      const logicPos = state.player.position;
      const deltaFromLogic = Math.hypot(
        logicPos.x - currentPos.x,
        logicPos.z - currentPos.z,
      );
      const candidate = deltaFromLogic > 0.5 ? logicPos : currentPos;

      if (
        isPositionBlocked(
          candidate,
          LEVEL1_LAYOUT_CONFIG.playerRadius,
          nextColliders,
          LEVEL1_LAYOUT_CONFIG.worldBounds,
        )
      ) {
        const safe = findSafePosition(
          candidate,
          nextColliders,
          LEVEL1_LAYOUT_CONFIG.playerRadius,
          LEVEL1_LAYOUT_CONFIG.worldBounds,
          state.level.layout.safeWestBankAnchor,
        );
        applyTransform(safe, rotationYRef.current);
        isMovingRef.current = false;
        positionSyncRef.current.flush(bridge, safe, rotationYRef.current, false);
      } else if (deltaFromLogic > 0.5) {
        applyTransform(candidate, rotationYRef.current);
      }
    },
    onObjectStateChanged: (_event, state) => {
      const nextColliders = buildColliders(state, LEVEL1_LAYOUT_CONFIG);
      collidersRef.current = nextColliders;

      const currentPos: WorldPosition = {
        x: playerPositionRef.current.x,
        y: playerPositionRef.current.y,
        z: playerPositionRef.current.z,
      };

      if (
        isPositionBlocked(
          currentPos,
          LEVEL1_LAYOUT_CONFIG.playerRadius,
          nextColliders,
          LEVEL1_LAYOUT_CONFIG.worldBounds,
        )
      ) {
        const safe = findSafePosition(
          currentPos,
          nextColliders,
          LEVEL1_LAYOUT_CONFIG.playerRadius,
          LEVEL1_LAYOUT_CONFIG.worldBounds,
          state.level.layout.safeWestBankAnchor,
        );
        applyTransform(safe, rotationYRef.current);
        isMovingRef.current = false;
        positionSyncRef.current.flush(bridge, safe, rotationYRef.current, false);
      }
    },
  });

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    if (screen !== 'PLAYING') {
      if (isMovingRef.current) {
        isMovingRef.current = false;
        positionSyncRef.current.update(
          bridge,
          dt,
          {
            x: playerPositionRef.current.x,
            y: playerPositionRef.current.y,
            z: playerPositionRef.current.z,
          },
          rotationYRef.current,
          false,
        );
      }
      return;
    }

    const { forward, right } = inputRef.current;
    const hasInput = Math.abs(forward) > 0 || Math.abs(right) > 0;

    if (!hasInput) {
      if (isMovingRef.current) {
        isMovingRef.current = false;
        positionSyncRef.current.update(
          bridge,
          dt,
          {
            x: playerPositionRef.current.x,
            y: playerPositionRef.current.y,
            z: playerPositionRef.current.z,
          },
          rotationYRef.current,
          false,
        );
      }
      return;
    }

    // Camera-relative XZ basis
    camera.getWorldDirection(camForwardVec.current);
    camForwardVec.current.y = 0;
    if (camForwardVec.current.lengthSq() < 1e-6) {
      camForwardVec.current.set(0, 0, -1);
    } else {
      camForwardVec.current.normalize();
    }
    camRightVec.current.set(-camForwardVec.current.z, 0, camForwardVec.current.x);

    moveDirVec.current
      .set(0, 0, 0)
      .addScaledVector(camForwardVec.current, forward)
      .addScaledVector(camRightVec.current, right);

    if (moveDirVec.current.lengthSq() < 1e-6) {
      isMovingRef.current = false;
      return;
    }
    moveDirVec.current.normalize();

    const stepDistance = PLAYER_MOVE_SPEED * dt;
    const currentPos: WorldPosition = {
      x: playerPositionRef.current.x,
      y: playerPositionRef.current.y,
      z: playerPositionRef.current.z,
    };

    const resolved = resolveMovement(
      currentPos,
      {
        x: moveDirVec.current.x * stepDistance,
        z: moveDirVec.current.z * stepDistance,
      },
      LEVEL1_LAYOUT_CONFIG.playerRadius,
      collidersRef.current,
      LEVEL1_LAYOUT_CONFIG.worldBounds,
    );

    const targetYaw = Math.atan2(moveDirVec.current.x, moveDirVec.current.z);
    const nextYaw = shortestAngleLerp(
      rotationYRef.current,
      targetYaw,
      1 - Math.exp(-ROTATION_LERP_SPEED * dt),
    );

    applyTransform(resolved, nextYaw);
    isMovingRef.current = true;

    positionSyncRef.current.update(bridge, dt, resolved, nextYaw, true);
  });

  return (
    <group ref={playerGroupRef} name="player-controller-root">
      <PlayerModel isMovingRef={isMovingRef} />
    </group>
  );
}
