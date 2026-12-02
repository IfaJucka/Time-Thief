import { describe, expect, it } from 'vitest';
import { bindWorld3DEventSink, createGameBridge } from '../../bridge';
import type {
  ChronoActionRequest,
  ChronoActionResult,
  GameEnginePort,
  GameEvent,
  GameSessionState,
  LogicStepResult,
  SaveProgressData,
} from '../../shared';
import { createDevMockBridge } from '../dev/devMockBridge';

describe('real GameBridge integration', () => {
  it('routes commands, state, events, and unsubscriptions through a test engine port', () => {
    const bridge = createGameBridge();
    const errors: string[] = [];
    bridge.subscribeToErrors((error) => errors.push(error.code));
    let unavailable: ReturnType<typeof bridge.dispatchCommand> | undefined;
    expect(() => {
      unavailable =
        bridge.dispatchCommand({
          type: 'FOCUS_OBJECT',
          targetObjectId: 'mature-tree',
        });
    }).not.toThrow();
    expect(unavailable?.ok).toBe(false);
    if (unavailable && !unavailable.ok) {
      expect(unavailable.error.code).toBe('LOGIC_PORT_UNAVAILABLE');
    }
    expect(errors).toEqual(['LOGIC_PORT_UNAVAILABLE']);

    const state = createDevMockBridge().getState()!;
    const calls: Array<{ method: string; args: unknown[] }> = [];
    const object = state.level.objects['mature-tree']!;
    const event: GameEvent = {
      type: 'OBJECT_STATE_CHANGED',
      metadata: { id: 'test-event', sequence: 1, timestampMs: 1 },
      objectId: object.id,
      era: 'PAST',
      previousStateKey: 'MATURE_TREE',
      nextState: object.statesByEra.PAST,
      causedByAction: false,
    };
    const record = <TData = unknown>(
      method: string,
      ...args: unknown[]
    ): LogicStepResult<TData> => {
      calls.push({ method, args });
      return { state, events: [event] };
    };
    const port: GameEnginePort = {
      getState: () => state,
      startLevel: (levelId, characterId) => record('startLevel', levelId, characterId),
      restartLevel: () => record('restartLevel'),
      switchTimeline: (era) => record('switchTimeline', era),
      executeChronoAction: (request: ChronoActionRequest) =>
        record<ChronoActionResult>('executeChronoAction', request),
      inspectObject: (id) => record('inspectObject', id),
      focusObject: (id) => record('focusObject', id),
      activateAnchor: (id) => record('activateAnchor', id),
      collectEnergyWell: (id) => record('collectEnergyWell', id),
      advanceTutorialStep: () => record('advanceTutorialStep'),
      skipTutorial: () => record('skipTutorial'),
      replayTutorial: () => record('replayTutorial'),
      selectEnding: (id) => record('selectEnding', id),
      exportSaveData: (): SaveProgressData => {
        throw new Error('Save export is not used by this test stub.');
      },
      loadSaveData: (data) => record('loadSaveData', data),
      updatePlayerState: (position, rotationY, isMoving) =>
        record('updatePlayerState', position, rotationY, isMoving),
      setPaused: (paused) => record('setPaused', paused),
    };

    const stateUpdates: GameSessionState[] = [];
    const eventStates: GameSessionState[] = [];
    const routedEvents: GameEvent[] = [];
    const unsubscribeState = bridge.subscribeToState((next) => stateUpdates.push(next));
    const unsubscribeEvents = bindWorld3DEventSink(bridge, {
      onStateSync: (next) => eventStates.push(next),
      onObjectStateChanged: (nextEvent, nextState) => {
        routedEvents.push(nextEvent);
        eventStates.push(nextState);
      },
    });

    bridge.attachLogic(port);
    expect(bridge.isReady()).toBe(true);
    expect(bridge.getState()).toBe(state);
    expect(stateUpdates).toEqual([state]);
    expect(eventStates).toEqual([state]);

    const commands = [
      { type: 'FOCUS_OBJECT', targetObjectId: 'mature-tree' },
      {
        type: 'UPDATE_PLAYER_POSITION',
        position: { x: -5, y: 0, z: 1 },
        rotationY: 1.25,
        isMoving: true,
      },
      { type: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
      { type: 'TRANSFER_TIME', targetObjectId: 'seed-plot', era: 'PRESENT' },
      { type: 'ACTIVATE_ANCHOR', targetObjectId: 'chrono-anchor' },
      { type: 'COLLECT_ENERGY_WELL', energyWellId: 'well-test' },
      { type: 'ADVANCE_TUTORIAL' },
    ] as const;
    for (const command of commands) {
      expect(bridge.dispatchCommand(command).ok).toBe(true);
    }

    expect(calls).toEqual([
      { method: 'focusObject', args: ['mature-tree'] },
      {
        method: 'updatePlayerState',
        args: [{ x: -5, y: 0, z: 1 }, 1.25, true],
      },
      {
        method: 'executeChronoAction',
        args: [
          {
            action: 'EXTRACT_TIME',
            targetObjectId: 'mature-tree',
            era: 'PAST',
          },
        ],
      },
      {
        method: 'executeChronoAction',
        args: [
          {
            action: 'TRANSFER_TIME',
            targetObjectId: 'seed-plot',
            era: 'PRESENT',
          },
        ],
      },
      { method: 'activateAnchor', args: ['chrono-anchor'] },
      { method: 'collectEnergyWell', args: ['well-test'] },
      { method: 'advanceTutorialStep', args: [] },
    ]);
    expect(stateUpdates).toHaveLength(commands.length + 1);
    expect(routedEvents).toEqual(commands.map(() => event));

    const stateUpdateCount = stateUpdates.length;
    const eventCount = routedEvents.length;
    unsubscribeState();
    unsubscribeEvents();
    bridge.dispatchCommand({ type: 'FOCUS_OBJECT', targetObjectId: null });
    expect(stateUpdates).toHaveLength(stateUpdateCount);
    expect(routedEvents).toHaveLength(eventCount);
  });
});
