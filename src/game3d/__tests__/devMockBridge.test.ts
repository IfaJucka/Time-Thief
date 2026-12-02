import { describe, expect, it } from 'vitest';
import {
  CHRONO_CORE_MAX_ENERGY,
  CHRONO_EXTRACT_COST,
  CHRONO_TRANSFER_COST,
  MVP_LEVEL_ID,
} from '../../shared';
import { createDevMockBridge } from '../dev/devMockBridge';
import { getLevelVisualDef } from '../levels';
import { buildColliders, resolveMovement } from '../systems/collision';

describe('devMockBridge (DEV ONLY)', () => {
  const level1 = getLevelVisualDef(MVP_LEVEL_ID);

  it('creates a valid GameSessionState for Level 1 broken-bridge', () => {
    const bridge = createDevMockBridge();
    expect(bridge.isReady()).toBe(true);

    const state = bridge.getState();
    expect(state).not.toBeNull();
    expect(state?.level.levelId).toBe(MVP_LEVEL_ID);
    expect(state?.timeline.activeEra).toBe('PAST');
    expect(state?.timeline.activeYear).toBe(1920);
    expect(state?.player.position).toEqual({ x: -6, y: 0, z: 0 });
    expect(state?.level.layout.safeWestBankAnchor).toEqual({ x: -4, y: 0, z: 0 });
    expect(state?.level.layout.safeEastBankAnchor).toEqual({ x: 4, y: 0, z: 0 });
    expect(state?.level.layout.riverCenterX).toBe(0);
    expect(state?.level.layout.riverWidth).toBe(4);
    expect(Object.keys(state?.level.objects ?? {})).toEqual([
      'mature-tree',
      'seed-plot',
      'river-bridge',
      'chrono-anchor',
    ]);
    expect(state?.level.objects['mature-tree']?.position).toEqual({
      x: -5,
      y: 0,
      z: -2,
    });
    expect(state?.level.objects['seed-plot']?.position).toEqual({
      x: -3,
      y: 0,
      z: 0,
    });
    expect(state?.level.objects['river-bridge']?.position).toEqual({
      x: 0,
      y: 0,
      z: 0,
    });
    expect(state?.level.objects['chrono-anchor']?.position).toEqual({
      x: 6,
      y: 0,
      z: 0,
    });
  });

  it('loads proposed levels as explore-only and rejects their puzzle actions', () => {
    const bridge = createDevMockBridge();
    const start = bridge.startLevel('powerless');
    expect(start.ok).toBe(true);
    expect(bridge.getState()?.level.levelNumber).toBe(7);
    expect(bridge.getState()?.level.worldId).toBe('world-2');
    expect(bridge.getState()?.player.position).toEqual({ x: -17, y: 0, z: 6 });

    const rejected = bridge.requestChronoAction({
      action: 'EXTRACT_TIME',
      targetObjectId: 'generator-alpha',
      era: 'PAST',
    });
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) {
      expect(rejected.error.code).toBe('ACTION_REJECTED');
      expect(rejected.error.message).toContain('explore-only');
    }
  });

  it('switches timeline eras and emits TIMELINE_CHANGED with valid metadata', () => {
    const bridge = createDevMockBridge();
    const receivedEvents: string[] = [];
    const unsub = bridge.subscribeToEvents((event) => {
      receivedEvents.push(event.type);
    });

    const res = bridge.requestTimelineChange('FUTURE');
    unsub();

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.state.timeline.activeEra).toBe('FUTURE');
      expect(res.state.timeline.activeYear).toBe(2126);
      expect(res.state.timeline.switchCount).toBe(1);
      expect(res.emittedEvents).toHaveLength(1);
      const evt = res.emittedEvents[0]!;
      expect(evt.type).toBe('TIMELINE_CHANGED');
      expect(evt.metadata.id).toBeTruthy();
      expect(evt.metadata.sequence).toBe(1);
      expect(evt.metadata.timestampMs).toBeGreaterThan(0);
    }
    expect(receivedEvents).toEqual(['TIMELINE_CHANGED']);
  });

  it('updates player position, focus, inspection, and paused screen via dispatchCommand', () => {
    const bridge = createDevMockBridge();

    const moveRes = bridge.dispatchCommand({
      type: 'UPDATE_PLAYER_POSITION',
      position: { x: -5, y: 0, z: 1 },
      rotationY: 1.2,
      isMoving: true,
    });
    expect(moveRes.ok).toBe(true);
    expect(bridge.getState()?.player.position).toEqual({ x: -5, y: 0, z: 1 });
    expect(bridge.getState()?.player.isMoving).toBe(true);

    bridge.dispatchCommand({ type: 'FOCUS_OBJECT', targetObjectId: 'mature-tree' });
    expect(bridge.getState()?.player.nearbyObjectId).toBe('mature-tree');

    bridge.dispatchCommand({ type: 'INSPECT_OBJECT', targetObjectId: 'seed-plot' });
    expect(bridge.getState()?.player.inspectedObjectId).toBe('seed-plot');

    bridge.dispatchCommand({ type: 'SET_PAUSED', paused: true });
    expect(bridge.getState()?.screen).toBe('PAUSED');
  });

  it('solves Level 1 via commands and opens the river only after growth', () => {
    const bridge = createDevMockBridge();
    const events: string[] = [];
    bridge.subscribeToEvents((evt) => events.push(evt.type));

    // The river is blocked in every era until the seed is infused.
    const preColliders = buildColliders(bridge.getState()!, level1);
    const blockedAttempt = resolveMovement(
      { x: -2.5, y: 0, z: 0 },
      { x: 1.5, z: 0 },
      level1.playerRadius,
      preColliders,
      level1.bounds,
    );
    expect(blockedAttempt.x).toBeLessThanOrEqual(-2.0);
    bridge.requestTimelineChange('FUTURE');
    expect(
      bridge.getState()?.level.objects['river-bridge']?.statesByEra.FUTURE.isWalkable,
    ).toBe(false);
    const futureBlocked = resolveMovement(
      { x: -2.5, y: 0, z: 0 },
      { x: 1.5, z: 0 },
      level1.playerRadius,
      buildColliders(bridge.getState()!, level1),
      level1.bounds,
    );
    expect(futureBlocked.x).toBeLessThanOrEqual(-2.0);
    bridge.requestTimelineChange('PRESENT');
    expect(
      bridge.getState()?.level.objects['river-bridge']?.statesByEra.PRESENT.isWalkable,
    ).toBe(false);
    expect(
      bridge.getState()?.level.objects['river-bridge']?.statesByEra.FUTURE.bridgeState,
    ).toBe('RUINED_CROSSING');
    const presentBlocked = resolveMovement(
      { x: -2.5, y: 0, z: 0 },
      { x: 1.5, z: 0 },
      level1.playerRadius,
      buildColliders(bridge.getState()!, level1),
      level1.bounds,
    );
    expect(presentBlocked.x).toBeLessThanOrEqual(-2.0);

    // Extract from the tree and transfer to the seed at the exact 3-unit limit.
    bridge.requestTimelineChange('PAST');
    const extractRes = bridge.requestChronoAction({
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });
    expect(extractRes.ok).toBe(true);
    expect(bridge.getState()?.chronoCore.currentEnergy).toBe(
      CHRONO_CORE_MAX_ENERGY - CHRONO_EXTRACT_COST,
    );
    expect(bridge.getState()?.chronoCore.heldCharge?.essence).toBe('GROWTH_TIME');

    const transferRes = bridge.requestChronoAction({
      action: 'TRANSFER_TIME',
      targetObjectId: 'seed-plot',
      era: 'PAST',
    });
    expect(transferRes.ok).toBe(true);
    expect(bridge.getState()?.chronoCore.currentEnergy).toBe(
      CHRONO_CORE_MAX_ENERGY - CHRONO_EXTRACT_COST - CHRONO_TRANSFER_COST,
    );
    expect(bridge.getState()?.chronoCore.heldCharge).toBeNull();
    expect(
      bridge.getState()?.level.objects['river-bridge']?.statesByEra.FUTURE.bridgeState,
    ).toBe('TRAVERSABLE_ROOTS');
    expect(
      bridge.getState()?.level.objects['seed-plot']?.statesByEra.PAST.stateKey,
    ).toBe('INFUSED_SPROUT');
    expect(
      bridge.getState()?.level.objects['mature-tree']?.statesByEra.PAST.stateKey,
    ).toBe('DEPLETED_TREE');
    expect(
      bridge.getState()?.level.objects['seed-plot']?.statesByEra.PRESENT.stateKey,
    ).toBe('YOUNG_TREE');
    expect(
      bridge.getState()?.level.objects['river-bridge']?.statesByEra.PRESENT.isWalkable,
    ).toBe(false);

    // Switch to FUTURE: the roots are walkable across the river.
    bridge.requestTimelineChange('FUTURE');
    expect(bridge.getState()?.screen).toBe('PLAYING');
    expect(bridge.getState()?.level.puzzle.status).toBe('IN_PROGRESS');
    expect(
      bridge.getState()?.level.objects['seed-plot']?.statesByEra.FUTURE.stateKey,
    ).toBe('GIANT_TREE_ROOT_BRIDGE');
    expect(
      bridge.getState()?.level.objects['river-bridge']?.statesByEra.FUTURE.isWalkable,
    ).toBe(true);
    const postColliders = buildColliders(bridge.getState()!, level1);
    let crossedPos = { x: -4, y: 0, z: 0 };
    for (let step = 0; step < 40; step += 1) {
      crossedPos = resolveMovement(
        crossedPos,
        { x: 0.2, z: 0 },
        level1.playerRadius,
        postColliders,
        level1.bounds,
      );
    }
    expect(crossedPos.x).toBeGreaterThan(3);
    bridge.dispatchCommand({
      type: 'UPDATE_PLAYER_POSITION',
      position: crossedPos,
      rotationY: 0,
      isMoving: false,
    });

    // Activate the anchor after crossing to the east bank.
    const anchorRes = bridge.activateAnchor('chrono-anchor');
    expect(anchorRes.ok).toBe(true);
    expect(bridge.getState()?.screen).toBe('COMPLETED');
    expect(bridge.getState()?.level.puzzle.status).toBe('SOLVED');
    expect(bridge.getState()?.completionInfo?.starsEarned).toBe(3);
    expect(events).toContain('PUZZLE_COMPLETED');
  });

  it('rejects out-of-range actions and relocates from roots when switching to an earlier era', () => {
    const bridge = createDevMockBridge();
    const errors: string[] = [];
    bridge.subscribeToErrors((error) => errors.push(error.code));

    bridge.dispatchCommand({
      type: 'UPDATE_PLAYER_POSITION',
      position: { x: -1, y: 0, z: 0 },
      rotationY: 0,
      isMoving: false,
    });
    const rejectedExtract = bridge.requestChronoAction({
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });
    expect(rejectedExtract.ok).toBe(false);
    expect(errors).toContain('ACTION_REJECTED');

    bridge.dispatchCommand({
      type: 'UPDATE_PLAYER_POSITION',
      position: { x: -6, y: 0, z: 0 },
      rotationY: 0,
      isMoving: false,
    });
    expect(
      bridge.requestChronoAction({
        action: 'EXTRACT_TIME',
        targetObjectId: 'mature-tree',
        era: 'PAST',
      }).ok,
    ).toBe(true);
    bridge.dispatchCommand({
      type: 'UPDATE_PLAYER_POSITION',
      position: { x: 1, y: 0, z: 0 },
      rotationY: 0,
      isMoving: false,
    });
    const rejectedTransfer = bridge.requestChronoAction({
      action: 'TRANSFER_TIME',
      targetObjectId: 'seed-plot',
      era: 'PAST',
    });
    expect(rejectedTransfer.ok).toBe(false);
    expect(errors).toContain('ACTION_REJECTED');

    bridge.dispatchCommand({
      type: 'UPDATE_PLAYER_POSITION',
      position: { x: -6, y: 0, z: 0 },
      rotationY: 0,
      isMoving: false,
    });
    expect(
      bridge.requestChronoAction({
        action: 'TRANSFER_TIME',
        targetObjectId: 'seed-plot',
        era: 'PAST',
      }).ok,
    ).toBe(true);
    bridge.requestTimelineChange('FUTURE');
    bridge.dispatchCommand({
      type: 'UPDATE_PLAYER_POSITION',
      position: { x: -1, y: 0, z: 0 },
      rotationY: 0,
      isMoving: false,
    });

    expect(bridge.requestTimelineChange('PRESENT').ok).toBe(true);
    expect(bridge.getState()?.player.position).toEqual({ x: -4, y: 0, z: 0 });
    expect(bridge.getState()?.player.isMoving).toBe(false);

    bridge.requestTimelineChange('FUTURE');
    bridge.dispatchCommand({
      type: 'UPDATE_PLAYER_POSITION',
      position: { x: 1, y: 0, z: 0 },
      rotationY: 0,
      isMoving: false,
    });
    expect(bridge.requestTimelineChange('PAST').ok).toBe(true);
    expect(bridge.getState()?.player.position).toEqual({ x: 4, y: 0, z: 0 });
  });

  it('rejects anchor activation until the player is in range on the east bank', () => {
    const bridge = createDevMockBridge({ initialEra: 'FUTURE' });
    const tooFar = bridge.activateAnchor('chrono-anchor');
    expect(tooFar.ok).toBe(false);
    if (!tooFar.ok) {
      expect(tooFar.error.code).toBe('ACTION_REJECTED');
    }

    bridge.requestTimelineChange('PAST');
    bridge.requestChronoAction({
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });
    bridge.requestChronoAction({
      action: 'TRANSFER_TIME',
      targetObjectId: 'seed-plot',
      era: 'PAST',
    });
    bridge.requestTimelineChange('FUTURE');
    bridge.dispatchCommand({
      type: 'UPDATE_PLAYER_POSITION',
      position: { x: 4, y: 0, z: 0 },
      rotationY: 0,
      isMoving: false,
    });
    expect(bridge.activateAnchor('chrono-anchor').ok).toBe(true);
  });

  it('runs the strict 9-step tutorial flow and rejects out-of-step actions', () => {
    const bridge = createDevMockBridge({ enableTutorial: true });
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(1);

    // Out-of-step extract during Step 1 is rejected
    const wrongExtract = bridge.requestChronoAction({
      action: 'EXTRACT_TIME',
      targetObjectId: 'mature-tree',
      era: 'PAST',
    });
    expect(wrongExtract.ok).toBe(false);
    if (!wrongExtract.ok) {
      expect(wrongExtract.error.code).toBe('ACTION_REJECTED');
    }

    // Step 1 -> 2 -> 3
    expect(bridge.advanceTutorial().ok).toBe(true);
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(2);
    expect(bridge.advanceTutorial().ok).toBe(true);
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(3);
    expect(bridge.getState()?.tutorial?.highlightedObjectId).toBe('mature-tree');

    // Step 3 -> 4 (extract)
    expect(
      bridge.requestChronoAction({
        action: 'EXTRACT_TIME',
        targetObjectId: 'mature-tree',
        era: 'PAST',
      }).ok,
    ).toBe(true);
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(4);
    expect(bridge.getState()?.tutorial?.highlightedObjectId).toBe('seed-plot');

    // Step 4 -> 5 (transfer)
    expect(
      bridge.requestChronoAction({
        action: 'TRANSFER_TIME',
        targetObjectId: 'seed-plot',
        era: 'PAST',
      }).ok,
    ).toBe(true);
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(5);

    // Step 5 -> 6 (switch to FUTURE)
    expect(bridge.requestTimelineChange('FUTURE').ok).toBe(true);
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(6);

    // Step 6 -> 7 -> 8
    expect(bridge.advanceTutorial().ok).toBe(true);
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(7);
    expect(bridge.advanceTutorial().ok).toBe(true);
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(8);
    expect(bridge.getState()?.tutorial?.highlightedObjectId).toBe('chrono-anchor');

    bridge.dispatchCommand({
      type: 'UPDATE_PLAYER_POSITION',
      position: { x: 4, y: 0, z: 0 },
      rotationY: 0,
      isMoving: false,
    });

    // Step 8 -> 9 (activate anchor -> TUTORIAL_COMPLETED + PUZZLE_COMPLETED)
    const finalRes = bridge.activateAnchor('chrono-anchor');
    expect(finalRes.ok).toBe(true);
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(9);
    expect(bridge.getState()?.tutorial?.isCompleted).toBe(true);
  });
});
