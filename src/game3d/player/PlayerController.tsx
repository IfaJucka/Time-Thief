import { useEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { GameSessionState, WorldPosition } from '../../shared';
import {
  PlayerPositionSync,
  useGame3DBridge,
  useGameSelector,
  useWorld3DEvents,
} from '../bridge';
import { getLevelVisualDef } from '../levels';
import {
  buildColliders,
  findSafePosition,
  isPositionBlocked,
  resolveMovement,
  type Collider2D,
} from '../systems/collision';
import {
  buildGuidedCrossingPath,
  subscribeGuidedCrossingRequests,
} from '../systems/guidedCrossing';
import {
  getKnownLevelObjects,
  getSafeTimelineEra,
  getSafeWorldPosition,
  isFiniteWorldPosition,
} from '../systems/stateValidation';
import { PlayerModel } from './PlayerModel';
import { usePlayerInput } from './usePlayerInput';

const PLAYER_MOVE_SPEED = 5.5;
const GUIDED_MOVE_SPEED = 4.2;
const ROTATION_LERP_SPEED = 12;

export interface PlayerControllerProps {
  playerPositionRef: RefObject<THREE.Vector3>;
  playerGroupRef: RefObject<THREE.Group | null>;
  isInputLockedRef?: RefObject<boolean>;
}

function shortestAngleLerp(current: number, target: number, alpha: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) {
    diff += Math.PI * 2;
  }
  return current + diff * alpha;
}

function getSafeWestBank(
  state: GameSessionState,
  visualDef: ReturnType<typeof getLevelVisualDef>,
): WorldPosition {
  return getSafeWorldPosition(
    state?.level?.layout?.safeWestBankAnchor,
    {
      x: visualDef.bounds.minX + 3,
      y: visualDef.spawn.y,
      z: visualDef.spawn.z,
    },
    visualDef.bounds,
  );
}

/**
 * Third-person camera-relative player locomotion with custom 2D sliding collisions,
 * safe era-switch relocation, GuidedCrossing auto-walk, and ~10 Hz position sync.
 */
export function PlayerController({
  playerPositionRef,
  playerGroupRef,
  isInputLockedRef,
}: PlayerControllerProps) {
  const bridge = useGame3DBridge();
  const { camera } = useThree();
  const inputRef = usePlayerInput();

  const screen = useGameSelector((s) => s?.screen ?? 'MENU');
  const levelId = useGameSelector((s) => s?.level?.levelId ?? null);
  const visualDef = getLevelVisualDef(levelId);
  const startedAtMs = useGameSelector((s) => s?.progress?.startedAtMs ?? 0);
  const playerSpawn = useGameSelector(
    (s) =>
      getSafeWorldPosition(
        s?.level?.layout?.playerSpawn,
        visualDef.spawn,
        visualDef.bounds,
      ),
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

  const guidedStateRef = useRef<{
    active: boolean;
    waypoints: WorldPosition[];
    waypointIndex: number;
    advanceDispatched: boolean;
  }>({
    active: false,
    waypoints: [],
    waypointIndex: 0,
    advanceDispatched: false,
  });

  const applyTransform = (pos: WorldPosition, rotationY: number) => {
    const safePos = getSafeWorldPosition(pos, visualDef.spawn, visualDef.bounds);
    const safeRotation = Number.isFinite(rotationY) ? rotationY : 0;
    playerPositionRef.current.set(safePos.x, safePos.y, safePos.z);
    rotationYRef.current = safeRotation;
    if (playerGroupRef.current) {
      playerGroupRef.current.position.set(safePos.x, safePos.y, safePos.z);
      playerGroupRef.current.rotation.y = safeRotation;
    }
  };

  const followAuthoritativePosition = (state: GameSessionState) => {
    if (!state?.player) {
      return false;
    }
    const logicPos = getSafeWorldPosition(
      state.player.position,
      visualDef.spawn,
      visualDef.bounds,
    );
    if (!isFiniteWorldPosition(playerPositionRef.current)) {
      applyTransform(logicPos, state.player.rotationY);
      isMovingRef.current = false;
      positionSyncRef.current.reset(logicPos, rotationYRef.current);
      return true;
    }
    const delta = Math.hypot(
      logicPos.x - playerPositionRef.current.x,
      logicPos.z - playerPositionRef.current.z,
    );
    if (
      delta <= 0.75 ||
      (isMovingRef.current && Boolean(state.player.isMoving))
    ) {
      return false;
    }

    const rotationY = Number.isFinite(state.player.rotationY)
      ? state.player.rotationY
      : 0;
    applyTransform(logicPos, rotationY);
    isMovingRef.current = false;
    positionSyncRef.current.reset(logicPos, rotationY);
    return true;
  };

  // Subscribe to GuidedCrossing triggers (from Tutorial "Cross Bridge" API or dev key C)
  useEffect(() => {
    return subscribeGuidedCrossingRequests(() => {
      if (guidedStateRef.current.active) {
        return;
      }
      const state = bridge.getState();
      if (!state?.level || !state.timeline) {
        console.warn('[GuidedCrossing] Cannot cross: GameSessionState is unavailable.');
        return;
      }

      const activeEra = getSafeTimelineEra(state.timeline.activeEra);
      const objects = getKnownLevelObjects(state.level.objects, visualDef);
      const bridgeObj =
        objects['river-bridge'] ??
        Object.values(objects).find((obj) => obj.type === 'BRIDGE');
      const walkableFeature = visualDef.terrainFeatures?.find(
        (feature) =>
          Boolean(
            feature.stateObjectId &&
              objects[feature.stateObjectId]?.statesByEra[activeEra]
                .isWalkable,
          ),
      );
      const isWalkable =
        Boolean(bridgeObj?.statesByEra[activeEra].isWalkable) ||
        Boolean(walkableFeature) ||
        Object.values(objects).some(
          (obj) =>
            (obj.type === 'PLATFORM' || obj.type === 'RIVER') &&
            obj.statesByEra[activeEra].isWalkable,
        );

      if (!isWalkable) {
        console.warn(
          `[GuidedCrossing] No walkable crossing exists in era ${activeEra}; ignoring request.`,
        );
        return;
      }

      const safeWestBank = getSafeWorldPosition(
        state.level.layout?.safeWestBankAnchor,
        {
          x: visualDef.bounds.minX + 3,
          y: visualDef.spawn.y,
          z: visualDef.spawn.z,
        },
        visualDef.bounds,
      );
      const safeEastBank = getSafeWorldPosition(
        state.level.layout?.safeEastBankAnchor,
        {
          x: visualDef.bounds.maxX - 3,
          y: visualDef.spawn.y,
          z: visualDef.spawn.z,
        },
        visualDef.bounds,
      );
      const bridgeRect = walkableFeature?.walkableBounds ?? {
        minX: Math.min(
          safeWestBank.x,
          safeEastBank.x,
        ),
        maxX: Math.max(
          safeWestBank.x,
          safeEastBank.x,
        ),
        minZ:
          (safeWestBank.z + safeEastBank.z) * 0.5 -
          1.6,
        maxZ:
          (safeWestBank.z + safeEastBank.z) * 0.5 +
          1.6,
      };
      collidersRef.current = buildColliders(state, visualDef);
      const path = buildGuidedCrossingPath(
        safeWestBank,
        safeEastBank,
        bridgeRect,
      );

      guidedStateRef.current = {
        active: true,
        waypoints: path,
        waypointIndex: 0,
        advanceDispatched: false,
      };
      if (isInputLockedRef) {
        isInputLockedRef.current = true;
      }
    });
  }, [bridge, isInputLockedRef, visualDef]);

  // Spawn & reset on level start/restart
  useEffect(() => {
    const state = bridge.getState();
    if (!state || !levelId) {
      return;
    }

    const sessionKey = `${levelId}:${startedAtMs}`;
    if (lastSessionKeyRef.current !== sessionKey) {
      lastSessionKeyRef.current = sessionKey;
      collidersRef.current = buildColliders(state, visualDef);
      guidedStateRef.current = {
        active: false,
        waypoints: [],
        waypointIndex: 0,
        advanceDispatched: false,
      };
      if (isInputLockedRef) {
        isInputLockedRef.current = false;
      }
      applyTransform(playerSpawn, 0);
      isMovingRef.current = false;
      positionSyncRef.current.reset(playerSpawn, 0);
    }
  }, [bridge, isInputLockedRef, levelId, startedAtMs, playerSpawn]);

  // Rebuild colliders and perform safe relocation after TIMELINE_CHANGED or OBJECT_STATE_CHANGED
  useWorld3DEvents({
    onStateSync: (state) => {
      collidersRef.current = buildColliders(state, visualDef);
      followAuthoritativePosition(state);
    },
    onTimelineChanged: (_event, state) => {
      if (!state?.level) {
        return;
      }
      const nextColliders = buildColliders(state, visualDef);
      collidersRef.current = nextColliders;

      const currentPos: WorldPosition = {
        x: playerPositionRef.current.x,
        y: playerPositionRef.current.y,
        z: playerPositionRef.current.z,
      };
      if (followAuthoritativePosition(state)) {
        return;
      }

      if (
        isPositionBlocked(
          currentPos,
          visualDef.playerRadius,
          nextColliders,
          visualDef.bounds,
        )
      ) {
        const safe = findSafePosition(
          currentPos,
          nextColliders,
          visualDef.playerRadius,
          visualDef.bounds,
          getSafeWestBank(state, visualDef),
        );
        applyTransform(safe, rotationYRef.current);
        isMovingRef.current = false;
        positionSyncRef.current.flush(bridge, safe, rotationYRef.current, false);
      }
    },
    onObjectStateChanged: (_event, state) => {
      if (!state?.level) {
        return;
      }
      const nextColliders = buildColliders(state, visualDef);
      collidersRef.current = nextColliders;

      const currentPos: WorldPosition = {
        x: playerPositionRef.current.x,
        y: playerPositionRef.current.y,
        z: playerPositionRef.current.z,
      };

      if (followAuthoritativePosition(state)) {
        return;
      }

      if (
        isPositionBlocked(
          currentPos,
          visualDef.playerRadius,
          nextColliders,
          visualDef.bounds,
        )
      ) {
        const safe = findSafePosition(
          currentPos,
          nextColliders,
          visualDef.playerRadius,
          visualDef.bounds,
          getSafeWestBank(state, visualDef),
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

    // GuidedCrossing auto-walk mode
    const guided = guidedStateRef.current;
    if (guided.active) {
      const target = guided.waypoints[guided.waypointIndex];
      if (!target) {
        guided.active = false;
        if (isInputLockedRef) {
          isInputLockedRef.current = false;
        }
        isMovingRef.current = false;
        const stopPos: WorldPosition = {
          x: playerPositionRef.current.x,
          y: playerPositionRef.current.y,
          z: playerPositionRef.current.z,
        };
        positionSyncRef.current.flush(bridge, stopPos, rotationYRef.current, false);
        if (!guided.advanceDispatched) {
          guided.advanceDispatched = true;
          bridge.advanceTutorial();
        }
        return;
      }

      const currX = playerPositionRef.current.x;
      const currZ = playerPositionRef.current.z;
      const dx = target.x - currX;
      const dz = target.z - currZ;
      const dist = Math.hypot(dx, dz);
      const step = GUIDED_MOVE_SPEED * dt;

      if (dist <= Math.max(0.15, step)) {
        const snapped = resolveMovement(
          { x: currX, y: playerPositionRef.current.y, z: currZ },
          { x: dx, z: dz },
          visualDef.playerRadius,
          collidersRef.current,
          visualDef.bounds,
        );
        applyTransform(snapped, rotationYRef.current);
        guided.waypointIndex += 1;
        isMovingRef.current = true;
        positionSyncRef.current.update(bridge, dt, snapped, rotationYRef.current, true);
      } else {
        const dirX = dx / dist;
        const dirZ = dz / dist;
        const resolved = resolveMovement(
          { x: currX, y: playerPositionRef.current.y, z: currZ },
          { x: dirX * step, z: dirZ * step },
          visualDef.playerRadius,
          collidersRef.current,
          visualDef.bounds,
        );
        const targetYaw = Math.atan2(dirX, dirZ);
        const nextYaw = shortestAngleLerp(
          rotationYRef.current,
          targetYaw,
          1 - Math.exp(-ROTATION_LERP_SPEED * dt),
        );
        applyTransform(resolved, nextYaw);
        isMovingRef.current = true;
        positionSyncRef.current.update(bridge, dt, resolved, nextYaw, true);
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
      visualDef.playerRadius,
      collidersRef.current,
      visualDef.bounds,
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
