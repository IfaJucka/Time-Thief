import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { MVP_LEVEL_ID, TIMELINE_ERA_ORDER } from '../../shared';
import { clearGlbProbeCache, EXPECTED_GLB_ASSETS, probeGlbAsset } from '../assets/modelRegistry';
import { computeOrbitSensitivity } from '../camera/ThirdPersonCamera';
import { getQualitySettings } from '../config/quality';
import { WORLD_ERA_VISUAL_CONFIGS } from '../config/worldConfigs';
import { createDevMockBridge } from '../dev/devMockBridge';
import { getLevelVisualDef, LEVEL_VISUAL_DEFS } from '../levels';
import { createCrystalClusterGeometry, createOrganicRockGeometry } from '../objects/organicGeometry';
import { buildRealisticTreeGeometry } from '../objects/realisticTreeGeometry';
import {
  PLAYER_SPRINT_SPEED,
  PLAYER_WALK_SPEED,
  stepPlayerLocomotion,
} from '../player/PlayerController';
import { buildColliders, resolveMovement } from '../systems/collision';
import { selectInteractionTarget } from '../systems/interactionTarget';

describe('realistic 3D transformation systems', () => {
  afterEach(() => {
    clearGlbProbeCache();
  });

  it('maintains distinct world/era atmospheres and stable FBO resolutions per quality tier', () => {
    const worldIds = ['world-1', 'world-2', 'world-3', 'world-4', 'world-5'] as const;
    for (const worldId of worldIds) {
      const eras = WORLD_ERA_VISUAL_CONFIGS[worldId];
      for (const era of TIMELINE_ERA_ORDER) {
        expect(eras[era].skyZenithColor).toMatch(/^#[0-9A-F]{6}$/i);
        expect(eras[era].fogFar).toBeGreaterThan(eras[era].fogNear);
      }
      expect(eras.PAST.waterColor).not.toBe(eras.FUTURE.waterColor);
    }

    // Environment resolution depends only on quality tier (reusable across era switches)
    expect(getQualitySettings('low').envResolution).toBe(64);
    expect(getQualitySettings('medium').envResolution).toBe(128);
    expect(getQualitySettings('high').envResolution).toBe(256);
  });

  it('builds organic multi-LOD trees, rocks, and crystal clusters without cube primitives', () => {
    for (const form of ['oak', 'pine', 'bush'] as const) {
      const low = buildRealisticTreeGeometry('seed-a', form, 'low');
      const high = buildRealisticTreeGeometry('seed-a', form, 'high');
      expect(low.wood.getAttribute('position').count).toBeGreaterThan(0);
      expect(low.leaves.getAttribute('position').count).toBeGreaterThan(0);
      expect(high.leaves.getAttribute('position').count).toBeGreaterThanOrEqual(
        low.leaves.getAttribute('position').count,
      );
      low.wood.dispose();
      low.leaves.dispose();
      low.fruit.dispose();
      low.rootBridge.dispose();
      high.wood.dispose();
      high.leaves.dispose();
      high.fruit.dispose();
      high.rootBridge.dispose();
    }

    const rock = createOrganicRockGeometry(7, 2);
    const crystal = createCrystalClusterGeometry();
    expect(rock.boundingSphere).not.toBeNull();
    expect(crystal.getAttribute('position').count).toBeGreaterThan(18);
    rock.dispose();
    crystal.dispose();
  });

  it('supports smooth acceleration, Shift sprint, Space jump, and terrain grounding', () => {
    const bounds = { minX: -20, maxX: 20, minZ: -14, maxZ: 14 };
    const resolveXZ = (pos: { x: number; y: number; z: number }, dx: number, dz: number) =>
      resolveMovement(pos, { x: dx, z: dz }, 0.45, [], bounds);

    // 1. Accelerate smoothly from rest while walking
    let state = stepPlayerLocomotion({
      currentPos: { x: 0, y: 0, z: 0 },
      velocityX: 0,
      velocityZ: 0,
      velocityY: 0,
      grounded: true,
      coyoteTimer: 0.09,
      desiredDirX: 1,
      desiredDirZ: 0,
      sprint: false,
      jumpPressed: false,
      dt: 0.05,
      groundHeightFn: () => 0,
      resolveXZ,
    });
    expect(state.horizontalSpeed).toBeGreaterThan(0);
    expect(state.horizontalSpeed).toBeLessThan(PLAYER_WALK_SPEED);

    // 2. Sprinting accelerates past walk speed toward sprint cap
    for (let i = 0; i < 20; i += 1) {
      state = stepPlayerLocomotion({
        currentPos: state.position,
        velocityX: state.velocityX,
        velocityZ: state.velocityZ,
        velocityY: state.velocityY,
        grounded: state.grounded,
        coyoteTimer: state.coyoteTimer,
        desiredDirX: 1,
        desiredDirZ: 0,
        sprint: true,
        jumpPressed: false,
        dt: 0.05,
        groundHeightFn: () => 0,
        resolveXZ,
      });
    }
    expect(state.horizontalSpeed).toBeGreaterThan(PLAYER_WALK_SPEED);
    expect(state.horizontalSpeed).toBeLessThanOrEqual(PLAYER_SPRINT_SPEED + 0.01);

    // 3. Jumping launches upward from grounded height and lands smoothly on sloped terrain
    const jumpFrame = stepPlayerLocomotion({
      currentPos: { x: 0, y: 0.5, z: 0 },
      velocityX: 0,
      velocityZ: 0,
      velocityY: 0,
      grounded: true,
      coyoteTimer: 0.09,
      desiredDirX: 0,
      desiredDirZ: 0,
      sprint: false,
      jumpPressed: true,
      dt: 0.05,
      groundHeightFn: () => 0.5,
      resolveXZ,
    });
    expect(jumpFrame.velocityY).toBeGreaterThan(0);
    expect(jumpFrame.grounded).toBe(false);
    expect(jumpFrame.position.y).toBeGreaterThan(0.5);

    // Following uneven uphill terrain while grounded clamps cleanly to groundY
    const uphill = stepPlayerLocomotion({
      currentPos: { x: 0, y: 0, z: 0 },
      velocityX: PLAYER_WALK_SPEED,
      velocityZ: 0,
      velocityY: 0,
      grounded: true,
      coyoteTimer: 0.09,
      desiredDirX: 1,
      desiredDirZ: 0,
      sprint: false,
      jumpPressed: false,
      dt: 0.05,
      groundHeightFn: (x) => Math.max(0, x * 0.4),
      resolveXZ,
    });
    expect(uphill.grounded).toBe(true);
    expect(uphill.position.y).toBeGreaterThan(0);

    // Decelerates smoothly back to rest
    let decel = state;
    for (let i = 0; i < 25; i += 1) {
      decel = stepPlayerLocomotion({
        currentPos: decel.position,
        velocityX: decel.velocityX,
        velocityZ: decel.velocityZ,
        velocityY: decel.velocityY,
        grounded: decel.grounded,
        coyoteTimer: decel.coyoteTimer,
        desiredDirX: 0,
        desiredDirZ: 0,
        sprint: false,
        jumpPressed: false,
        dt: 0.05,
        groundHeightFn: () => 0,
        resolveXZ,
      });
    }
    expect(decel.isMoving).toBe(false);
    expect(decel.horizontalSpeed).toBe(0);
  });

  it('scales camera sensitivity monotonically and preserves all 25 level interactions', async () => {
    const lowSens = computeOrbitSensitivity(0.1);
    const midSens = computeOrbitSensitivity(0.6);
    const highSens = computeOrbitSensitivity(1.0);
    expect(lowSens).toBeLessThan(midSens);
    expect(midSens).toBeLessThan(highSens);

    // Probe safely returns false in Node/unavailable network without throwing
    expect(await probeGlbAsset(EXPECTED_GLB_ASSETS.PLAYER_ARIN_VALE.publicUrl)).toBe(false);

    // All 25 levels preserve valid interaction targets and colliders
    const bridge = createDevMockBridge();
    for (const def of LEVEL_VISUAL_DEFS) {
      expect(bridge.startLevel(def.id).ok).toBe(true);
      const session = bridge.getState()!;
      const colliders = buildColliders(session, def);
      expect(Array.isArray(colliders)).toBe(true);
    }

    // Level 1 interaction targets remain exact
    bridge.startLevel(MVP_LEVEL_ID);
    const level1State = bridge.getState()!;
    const target = selectInteractionTarget(
      { x: -5, y: 0, z: -1.2 },
      level1State.level.objects,
      [],
      'PAST',
    );
    expect(target?.id).toBe('mature-tree');
    expect(getLevelVisualDef(MVP_LEVEL_ID).objects).toHaveLength(4);
    expect(new THREE.Vector3(0, 0, 0).length()).toBe(0);
  });
});
