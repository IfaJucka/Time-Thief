import { describe, expect, it } from 'vitest';
import { MVP_LEVEL_ID } from '../../shared';
import { createDevMockBridge } from '../dev/devMockBridge';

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
});
