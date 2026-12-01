import { describe, expect, it } from 'vitest';
import {
  CHRONO_CORE_MAX_ENERGY,
  CHRONO_EXTRACT_COST,
  CHRONO_TRANSFER_COST,
  MVP_LEVEL_ID,
} from '../../shared';
import { LEVEL1_LAYOUT_CONFIG } from '../config/level1Layout';
import { createDevMockBridge } from '../dev/devMockBridge';
import { buildColliders, resolveMovement } from '../systems/collision';

describe('devMockBridge (DEV ONLY)', () => {
  it('creates a valid GameSessionState for Level 1 broken-bridge', () => {
    const bridge = createDevMockBridge();
    expect(bridge.isReady()).toBe(true);

    const state = bridge.getState();
    expect(state).not.toBeNull();
    expect(state?.level.levelId).toBe(MVP_LEVEL_ID);
    expect(state?.timeline.activeEra).toBe('PAST');
    expect(state?.timeline.activeYear).toBe(1920);
    expect(Object.keys(state?.level.objects ?? {})).toEqual([
      'mature-tree',
      'seed-plot',
      'river-bridge',
      'chrono-anchor',
    ]);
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

  it('solves Level 1 end-to-end via commands and opens river collision only after bridge grows', () => {
    const bridge = createDevMockBridge();
    const events: string[] = [];
    bridge.subscribeToEvents((evt) => events.push(evt.type));

    // Before solving: river is blocked in FUTURE
    bridge.requestTimelineChange('FUTURE');
    const preColliders = buildColliders(bridge.getState()!, LEVEL1_LAYOUT_CONFIG);
    const blockedAttempt = resolveMovement(
      { x: -2.5, y: 0, z: 0 },
      { x: 2.0, z: 0 },
      LEVEL1_LAYOUT_CONFIG.playerRadius,
      preColliders,
      LEVEL1_LAYOUT_CONFIG.worldBounds,
    );
    expect(blockedAttempt.x).toBeLessThanOrEqual(-2.0);

    // Switch back to PAST (1920), extract from mature-tree, transfer to seed-plot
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

    // Switch to FUTURE: bridge is now walkable across river
    bridge.requestTimelineChange('FUTURE');
    const postColliders = buildColliders(bridge.getState()!, LEVEL1_LAYOUT_CONFIG);
    const crossedPos = resolveMovement(
      { x: -2.2, y: 0, z: 0 },
      { x: 3.0, z: 0 },
      LEVEL1_LAYOUT_CONFIG.playerRadius,
      postColliders,
      LEVEL1_LAYOUT_CONFIG.worldBounds,
    );
    expect(crossedPos.x).toBeGreaterThan(0);

    // Activate Chrono Anchor -> PUZZLE_COMPLETED
    const anchorRes = bridge.activateAnchor('chrono-anchor');
    expect(anchorRes.ok).toBe(true);
    expect(bridge.getState()?.screen).toBe('COMPLETED');
    expect(bridge.getState()?.level.puzzle.status).toBe('SOLVED');
    expect(bridge.getState()?.completionInfo?.starsEarned).toBe(3);
    expect(events).toContain('PUZZLE_COMPLETED');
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

    // Step 8 -> 9 (activate anchor -> TUTORIAL_COMPLETED + PUZZLE_COMPLETED)
    const finalRes = bridge.activateAnchor('chrono-anchor');
    expect(finalRes.ok).toBe(true);
    expect(bridge.getState()?.tutorial?.currentStepNumber).toBe(9);
    expect(bridge.getState()?.tutorial?.isCompleted).toBe(true);
  });
});
