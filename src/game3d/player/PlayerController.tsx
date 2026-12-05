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
import { sampleWalkableGroundHeight } from '../environment/kits/terrainHeight';
import { getLevelVisualDef } from '../levels';
import {
  buildColliders,
  findSafePosition,
  isPositionBlocked,
  isTerrainFeatureWalkable,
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
import {
  getSharedAudioManager,
  type FootstepSurface,
} from '../audio/AudioManager';

export const PLAYER_WALK_SPEED = 5.2;
export const PLAYER_SPRINT_SPEED = 8.4;
export const PLAYER_ACCEL_RATE = 18;
export const PLAYER_DECEL_RATE = 14;
export const PLAYER_JUMP_IMPULSE = 7.4;
export const PLAYER_GRAVITY = -21.0;
const GUIDED_MOVE_SPEED = 4.4;
const ROTATION_LERP_SPEED = 12;
const COYOTE_TIME_SEC = 0.09;

export interface PlayerLocomotionStepInput {
  currentPos: WorldPosition;
  velocityX: number;
  velocityZ: number;
  velocityY: number;
  grounded: boolean;
  coyoteTimer: number;
  desiredDirX: number;
  desiredDirZ: number;
  sprint: boolean;
  jumpPressed: boolean;
  dt: number;
  groundHeightFn: (x: number, z: number) => number;
  resolveXZ: (pos: WorldPosition, dx: number, dz: number) => WorldPosition;
}

export interface PlayerLocomotionStepOutput {
  position: WorldPosition;
  velocityX: number;
  velocityZ: number;
  velocityY: number;
  grounded: boolean;
  coyoteTimer: number;
  horizontalSpeed: number;
  isMoving: boolean;
}

/**
 * Pure locomotion integrator supporting smooth acceleration/deceleration,
 * Shift sprint, Space jump with gravity + coyote time, and terrain height grounding.
 */
export function stepPlayerLocomotion(
  params: PlayerLocomotionStepInput,
): PlayerLocomotionStepOutput {
  const {
    currentPos,
    desiredDirX,
    desiredDirZ,
    sprint,
    jumpPressed,
    dt,
    groundHeightFn,
    resolveXZ,
  } = params;

  const hasDesired = Math.hypot(desiredDirX, desiredDirZ) > 1e-4;
  const maxSpeed = sprint ? PLAYER_SPRINT_SPEED : PLAYER_WALK_SPEED;
  const targetVx = hasDesired ? desiredDirX * maxSpeed : 0;
  const targetVz = hasDesired ? desiredDirZ * maxSpeed : 0;

  const controlFactor = params.grounded ? 1.0 : 0.45;
  const rate = (hasDesired ? PLAYER_ACCEL_RATE : PLAYER_DECEL_RATE) * controlFactor;
  const blend = 1 - Math.exp(-rate * dt);

  let vx = THREE.MathUtils.lerp(params.velocityX, targetVx, blend);
  let vz = THREE.MathUtils.lerp(params.velocityZ, targetVz, blend);
  if (!hasDesired && Math.hypot(vx, vz) < 0.04) {
    vx = 0;
    vz = 0;
  }

  let vy = params.velocityY;
  let coyoteTimer = params.grounded ? COYOTE_TIME_SEC : Math.max(0, params.coyoteTimer - dt);
  let grounded = params.grounded;

  if (jumpPressed && (grounded || coyoteTimer > 0)) {
    vy = PLAYER_JUMP_IMPULSE;
    grounded = false;
    coyoteTimer = 0;
  }

  vy += PLAYER_GRAVITY * dt;

  const resolvedXZ = resolveXZ(currentPos, vx * dt, vz * dt);
  const groundY = groundHeightFn(resolvedXZ.x, resolvedXZ.z);
  let nextY = currentPos.y + vy * dt;

  if (nextY <= groundY) {
    nextY = groundY;
    vy = 0;
    grounded = true;
    coyoteTimer = COYOTE_TIME_SEC;
  } else if (grounded && nextY - groundY <= 0.16 && vy <= 0) {
    // Follow gentle downhill slopes without micro-hopping
    nextY = groundY;
    vy = 0;
    grounded = true;
  } else {
    grounded = false;
  }

  const horizontalSpeed = Math.hypot(vx, vz);
  return {
    position: { x: resolvedXZ.x, y: nextY, z: resolvedXZ.z },
    velocityX: vx,
    velocityZ: vz,
    velocityY: vy,
    grounded,
    coyoteTimer,
    horizontalSpeed,
    isMoving: horizontalSpeed > 0.12,
  };
}

export interface PlayerControllerProps {
  playerPositionRef: RefObject<THREE.Vector3>;
  playerGroupRef: RefObject<THREE.Group | null>;
  isInputLockedRef?: RefObject<boolean>;
  isSprintingRef?: RefObject<boolean>;
  speedRatioRef?: RefObject<number>;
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
 * Third-person camera-relative player locomotion with smooth acceleration/deceleration,
 * Shift sprint, Space jump + gravity, continuous terrain grounding, custom 2D sliding
 * collisions, safe era-switch relocation, GuidedCrossing auto-walk, and ~10 Hz position sync.
 */
export function PlayerController({
  playerPositionRef,
  playerGroupRef,
  isInputLockedRef,
  isSprintingRef: externalSprintingRef,
  speedRatioRef: externalSpeedRatioRef,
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
  const localSprintingRef = useRef(false);
  const isGroundedRef = useRef(true);
  const localSpeedRatioRef = useRef(0);
  const channelUntilRef = useRef(0);
  const velocityRef = useRef({ x: 0, y: 0, z: 0 });
  const coyoteTimerRef = useRef(COYOTE_TIME_SEC);
  const jumpLatchRef = useRef(false);
  const footstepDistRef = useRef(0);
  const wasGroundedRef = useRef(true);

  const positionSyncRef = useRef(new PlayerPositionSync());
  const camForwardVec = useRef(new THREE.Vector3());
  const camRightVec = useRef(new THREE.Vector3());
  const moveDirVec = useRef(new THREE.Vector3());
  const lastSessionKeyRef = useRef<string>('');
  const clockElapsedRef = useRef(0);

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

  const sampleGroundAt = (x: number, z: number): number => {
    const state = bridge.getState();
    const era = getSafeTimelineEra(state?.timeline?.activeEra);
    return sampleWalkableGroundHeight(x, z, state?.level, visualDef, era);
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
      const groundY = sampleGroundAt(logicPos.x, logicPos.z);
      const groundedPos = { ...logicPos, y: Math.max(logicPos.y, groundY) };
      applyTransform(groundedPos, state.player.rotationY);
      isMovingRef.current = false;
      velocityRef.current = { x: 0, y: 0, z: 0 };
      positionSyncRef.current.reset(groundedPos, rotationYRef.current);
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
    const groundY = sampleGroundAt(logicPos.x, logicPos.z);
    const groundedPos = { ...logicPos, y: Math.max(logicPos.y, groundY) };
    applyTransform(groundedPos, rotationY);
    isMovingRef.current = false;
    velocityRef.current = { x: 0, y: 0, z: 0 };
    positionSyncRef.current.reset(groundedPos, rotationY);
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
      const walkableFeature = visualDef.terrainFeatures?.find((feature) =>
        isTerrainFeatureWalkable(feature, objects, activeEra),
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
        minX: Math.min(safeWestBank.x, safeEastBank.x),
        maxX: Math.max(safeWestBank.x, safeEastBank.x),
        minZ: (safeWestBank.z + safeEastBank.z) * 0.5 - 1.6,
        maxZ: (safeWestBank.z + safeEastBank.z) * 0.5 + 1.6,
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
      velocityRef.current = { x: 0, y: 0, z: 0 };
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
      velocityRef.current = { x: 0, y: 0, z: 0 };
      isGroundedRef.current = true;
      coyoteTimerRef.current = COYOTE_TIME_SEC;
      if (isInputLockedRef) {
        isInputLockedRef.current = false;
      }
      const spawnY = sampleGroundAt(playerSpawn.x, playerSpawn.z);
      const groundedSpawn = { ...playerSpawn, y: spawnY };
      applyTransform(groundedSpawn, 0);
      isMovingRef.current = false;
      positionSyncRef.current.reset(groundedSpawn, 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bridge, isInputLockedRef, levelId, startedAtMs, playerSpawn]);

  // Rebuild colliders, trigger Channel animation, and perform safe relocation
  useWorld3DEvents({
    onStateSync: (state) => {
      collidersRef.current = buildColliders(state, visualDef);
      followAuthoritativePosition(state);
    },
    onChronoAction: () => {
      channelUntilRef.current = clockElapsedRef.current + 0.55;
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
        const groundedSafe = { ...safe, y: sampleGroundAt(safe.x, safe.z) };
        applyTransform(groundedSafe, rotationYRef.current);
        isMovingRef.current = false;
        velocityRef.current = { x: 0, y: 0, z: 0 };
        positionSyncRef.current.flush(bridge, groundedSafe, rotationYRef.current, false);
      } else {
        const groundY = sampleGroundAt(currentPos.x, currentPos.z);
        if (currentPos.y < groundY) {
          applyTransform({ ...currentPos, y: groundY }, rotationYRef.current);
        }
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
        const groundedSafe = { ...safe, y: sampleGroundAt(safe.x, safe.z) };
        applyTransform(groundedSafe, rotationYRef.current);
        isMovingRef.current = false;
        velocityRef.current = { x: 0, y: 0, z: 0 };
        positionSyncRef.current.flush(bridge, groundedSafe, rotationYRef.current, false);
      }
    },
  });

  useFrame(({ clock }, delta) => {
    clockElapsedRef.current = clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    const syncSprintState = (sprinting: boolean, ratio: number) => {
      localSprintingRef.current = sprinting;
      localSpeedRatioRef.current = ratio;
      if (externalSprintingRef) externalSprintingRef.current = sprinting;
      if (externalSpeedRatioRef) externalSpeedRatioRef.current = ratio;
    };

    if (screen !== 'PLAYING') {
      syncSprintState(false, 0);
      if (isMovingRef.current) {
        isMovingRef.current = false;
        velocityRef.current = { x: 0, y: 0, z: 0 };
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
      syncSprintState(false, 0.75);
      isGroundedRef.current = true;
      const target = guided.waypoints[guided.waypointIndex];
      if (!target) {
        guided.active = false;
        if (isInputLockedRef) {
          isInputLockedRef.current = false;
        }
        isMovingRef.current = false;
        syncSprintState(false, 0);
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
        snapped.y = sampleGroundAt(snapped.x, snapped.z);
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
        resolved.y = sampleGroundAt(resolved.x, resolved.z);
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

    const { forward, right, sprint, jump } = inputRef.current;
    const jumpPressed = jump && !jumpLatchRef.current;
    jumpLatchRef.current = jump;

    const hasDirectionalInput = Math.abs(forward) > 0 || Math.abs(right) > 0;
    let desiredDirX = 0;
    let desiredDirZ = 0;

    if (hasDirectionalInput) {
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

      if (moveDirVec.current.lengthSq() >= 1e-6) {
        moveDirVec.current.normalize();
        desiredDirX = moveDirVec.current.x;
        desiredDirZ = moveDirVec.current.z;
      }
    }

    const currentPos: WorldPosition = {
      x: playerPositionRef.current.x,
      y: playerPositionRef.current.y,
      z: playerPositionRef.current.z,
    };

    const stepResult = stepPlayerLocomotion({
      currentPos,
      velocityX: velocityRef.current.x,
      velocityZ: velocityRef.current.z,
      velocityY: velocityRef.current.y,
      grounded: isGroundedRef.current,
      coyoteTimer: coyoteTimerRef.current,
      desiredDirX,
      desiredDirZ,
      sprint: sprint && hasDirectionalInput,
      jumpPressed,
      dt,
      groundHeightFn: sampleGroundAt,
      resolveXZ: (pos, dx, dz) =>
        resolveMovement(
          pos,
          { x: dx, z: dz },
          visualDef.playerRadius,
          collidersRef.current,
          visualDef.bounds,
        ),
    });

    const wasGroundedBeforeStep = wasGroundedRef.current;
    velocityRef.current.x = stepResult.velocityX;
    velocityRef.current.y = stepResult.velocityY;
    velocityRef.current.z = stepResult.velocityZ;
    isGroundedRef.current = stepResult.grounded;
    wasGroundedRef.current = stepResult.grounded;
    coyoteTimerRef.current = stepResult.coyoteTimer;

    const audio = getSharedAudioManager();
    if (jumpPressed && wasGroundedBeforeStep && !stepResult.grounded) {
      audio.unlock();
      audio.playJump();
    }

    const activeWater = visualDef.terrainFeatures?.find((f) => f.kind === 'water-band');
    if (activeWater) {
      const distX =
        stepResult.position.x < activeWater.bounds.minX
          ? activeWater.bounds.minX - stepResult.position.x
          : stepResult.position.x > activeWater.bounds.maxX
            ? stepResult.position.x - activeWater.bounds.maxX
            : 0;
      audio.setWaterProximity(Math.max(0, 1 - distX / 9));
    } else {
      audio.setWaterProximity(0);
    }

    const resolveSurface = (): FootstepSurface => {
      const overCrossing = visualDef.terrainFeatures?.some(
        (f) =>
          f.walkableBounds &&
          stepResult.position.x >= f.walkableBounds.minX &&
          stepResult.position.x <= f.walkableBounds.maxX &&
          stepResult.position.z >= f.walkableBounds.minZ &&
          stepResult.position.z <= f.walkableBounds.maxZ,
      );
      if (overCrossing) {
        return visualDef.worldId === 'world-2' || visualDef.worldId === 'world-4'
          ? 'metal'
          : 'wood';
      }
      if (visualDef.worldId === 'world-3') return 'water';
      if (visualDef.worldId === 'world-2' || visualDef.worldId === 'world-4') return 'metal';
      if (visualDef.worldId === 'world-5') return 'stone';
      return 'grass';
    };

    const isActuallySprinting = sprint && stepResult.horizontalSpeed > PLAYER_WALK_SPEED + 0.5;
    if (stepResult.grounded && stepResult.horizontalSpeed > 0.6) {
      footstepDistRef.current += stepResult.horizontalSpeed * dt;
      const strideMeters = isActuallySprinting ? 2.15 : 1.75;
      if (footstepDistRef.current >= strideMeters) {
        footstepDistRef.current %= strideMeters;
        audio.unlock();
        audio.playFootstep(resolveSurface(), isActuallySprinting);
      }
    } else if (!wasGroundedBeforeStep && stepResult.grounded) {
      audio.playFootstep(resolveSurface(), false);
      footstepDistRef.current = 0;
    }

    let nextYaw = rotationYRef.current;
    if (stepResult.horizontalSpeed > 0.25) {
      const targetYaw = Math.atan2(stepResult.velocityX, stepResult.velocityZ);
      nextYaw = shortestAngleLerp(
        rotationYRef.current,
        targetYaw,
        1 - Math.exp(-ROTATION_LERP_SPEED * dt),
      );
    }

    applyTransform(stepResult.position, nextYaw);
    isMovingRef.current = stepResult.isMoving;
    syncSprintState(
      isActuallySprinting,
      Math.min(1, stepResult.horizontalSpeed / PLAYER_SPRINT_SPEED),
    );

    positionSyncRef.current.update(
      bridge,
      dt,
      stepResult.position,
      nextYaw,
      stepResult.isMoving,
    );
  });

  return (
    <group ref={playerGroupRef} name="player-controller-root">
      <PlayerModel
        isMovingRef={isMovingRef}
        isSprintingRef={localSprintingRef}
        isGroundedRef={isGroundedRef}
        speedRatioRef={localSpeedRatioRef}
        channelUntilRef={channelUntilRef}
      />
    </group>
  );
}
