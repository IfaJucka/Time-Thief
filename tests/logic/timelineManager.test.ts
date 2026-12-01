import { describe, expect, it } from 'vitest';
import {
  TimelineManager,
  createInitialTimelineState,
  createStepClock,
  getRejectionMessage,
  hasWalkableRiverCrossing,
} from '../../src/logic';
import type { LogicRejectionCode } from '../../src/logic';
import { TIMELINE_SWITCH_COST } from '../../src/shared';
import type { TimelineEra, TimelineState, WorldPosition } from '../../src/shared';
import {
  createBrokenBridgeLayout,
  createBrokenBridgeObjects,
} from './fixtures/brokenBridgeFixture';

describe('TimelineManager (Module 1)', () => {
  it('switches across PAST (1920), PRESENT (2026), and FUTURE (2126) at zero energy cost', () => {
    const manager = new TimelineManager({ clock: createStepClock(5000, 100) });
    const layout = createBrokenBridgeLayout();
    const objects = createBrokenBridgeObjects();
    const initial = createInitialTimelineState('PAST');
    const safeBankPos: WorldPosition = { x: -4, y: 0, z: 0 };

    const toPresent = manager.switchTimeline(
      initial,
      'PRESENT',
      safeBankPos,
      layout,
      objects,
    );

    expect(toPresent.rejectedReason).toBeUndefined();
    expect(toPresent.timeline).toEqual({
      activeEra: 'PRESENT',
      activeYear: 2026,
      unlockedEras: ['PAST', 'PRESENT', 'FUTURE'],
      switchCount: 1,
      lastTransition: {
        fromEra: 'PAST',
        toEra: 'PRESENT',
        fromYear: 1920,
        toYear: 2026,
        energyCost: TIMELINE_SWITCH_COST,
        timestampMs: 5000,
      },
    });
    expect(toPresent.events).toHaveLength(1);
    expect(toPresent.events[0]).toMatchObject({
      type: 'TIMELINE_CHANGED',
      transition: {
        fromEra: 'PAST',
        toEra: 'PRESENT',
        energyCost: 0,
      },
    });

    const toFuture = manager.switchTimeline(
      toPresent.timeline,
      'FUTURE',
      toPresent.playerPosition,
      layout,
      objects,
    );
    expect(toFuture.timeline.activeEra).toBe('FUTURE');
    expect(toFuture.timeline.activeYear).toBe(2126);
    expect(toFuture.timeline.switchCount).toBe(2);
    expect(JSON.parse(JSON.stringify(toFuture.timeline))).toEqual(
      toFuture.timeline,
    );
  });

  it('detects walkable vs non-walkable river crossings via hasWalkableRiverCrossing', () => {
    const nonWalkableObjects = createBrokenBridgeObjects({
      futureRootsWalkable: false,
      presentCrossingWalkable: false,
    });
    expect(hasWalkableRiverCrossing(nonWalkableObjects, 'PAST')).toBe(false);
    expect(hasWalkableRiverCrossing(nonWalkableObjects, 'PRESENT')).toBe(false);
    expect(hasWalkableRiverCrossing(nonWalkableObjects, 'FUTURE')).toBe(false);

    const walkableFutureObjects = createBrokenBridgeObjects({
      futureRootsWalkable: true,
      presentCrossingWalkable: false,
    });
    expect(hasWalkableRiverCrossing(walkableFutureObjects, 'PAST')).toBe(false);
    expect(hasWalkableRiverCrossing(walkableFutureObjects, 'PRESENT')).toBe(
      false,
    );
    expect(hasWalkableRiverCrossing(walkableFutureObjects, 'FUTURE')).toBe(true);
  });

  it('resolves switching eras while standing on the 2126 roots mid-river to a safe bank position', () => {
    const manager = new TimelineManager();
    const layout = createBrokenBridgeLayout();
    const objects = createBrokenBridgeObjects({ futureRootsWalkable: true });
    const futureState = createInitialTimelineState('FUTURE');

    // Player on east side of mid-river roots (x = 0.8) switches back to PAST
    const switchedToPast = manager.switchTimeline(
      futureState,
      'PAST',
      { x: 0.8, y: 0, z: 0.5 },
      layout,
      objects,
    );
    expect(switchedToPast.playerPosition).toEqual(layout.safeEastBankAnchor);

    // Player on west side of mid-river roots (x = -0.8) switches to PRESENT
    const switchedToPresent = manager.switchTimeline(
      futureState,
      'PRESENT',
      { x: -0.8, y: 0, z: -0.5 },
      layout,
      objects,
    );
    expect(switchedToPresent.playerPosition).toEqual(layout.safeWestBankAnchor);
  });

  it('resolves players standing exactly on the river edges to the corresponding safe bank', () => {
    const manager = new TimelineManager();
    const layout = createBrokenBridgeLayout(); // riverCenterX=0, riverWidth=4 -> edges -2 and +2
    const objects = createBrokenBridgeObjects({ futureRootsWalkable: true });
    const futureState = createInitialTimelineState('FUTURE');

    const westEdge = manager.switchTimeline(
      futureState,
      'PAST',
      { x: -2, y: 0, z: 1 },
      layout,
      objects,
    );
    expect(westEdge.playerPosition).toEqual(layout.safeWestBankAnchor);

    const eastEdge = manager.switchTimeline(
      futureState,
      'PAST',
      { x: 2, y: 0, z: 1 },
      layout,
      objects,
    );
    expect(eastEdge.playerPosition).toEqual(layout.safeEastBankAnchor);
  });

  it('deterministically resolves a player on the river centre line tie to the west bank', () => {
    const manager = new TimelineManager();
    const layout = createBrokenBridgeLayout(); // riverCenterX=0
    const objects = createBrokenBridgeObjects({ futureRootsWalkable: true });
    const futureState = createInitialTimelineState('FUTURE');

    const centerTie = manager.switchTimeline(
      futureState,
      'PRESENT',
      { x: 0, y: 0, z: 0 },
      layout,
      objects,
    );

    expect(centerTie.playerPosition).toEqual(layout.safeWestBankAnchor);
  });

  it('preserves player position when switching into an era where the current spot is only walkable in that era', () => {
    const manager = new TimelineManager();
    const layout = createBrokenBridgeLayout();
    const objects = createBrokenBridgeObjects({
      futureRootsWalkable: true,
      presentCrossingWalkable: false,
    });
    const presentState = createInitialTimelineState('PRESENT');
    const midRiverPos: WorldPosition = { x: 0.5, y: 0.2, z: 0 };

    const intoWalkableFuture = manager.switchTimeline(
      presentState,
      'FUTURE',
      midRiverPos,
      layout,
      objects,
    );

    expect(intoWalkableFuture.rejectedReason).toBeUndefined();
    expect(intoWalkableFuture.playerPosition).toEqual(midRiverPos);
  });

  it('keeps step clock state isolated per TimelineManager instance', () => {
    const managerA = new TimelineManager({ clock: createStepClock(100, 25) });
    const managerB = new TimelineManager({ clock: createStepClock(100, 25) });
    const layout = createBrokenBridgeLayout();
    const objects = createBrokenBridgeObjects();
    const safePos: WorldPosition = { x: -4, y: 0, z: 0 };

    const outA = managerA.switchTimeline(
      createInitialTimelineState('PAST'),
      'PRESENT',
      safePos,
      layout,
      objects,
    );
    const outA2 = managerA.switchTimeline(
      outA.timeline,
      'FUTURE',
      safePos,
      layout,
      objects,
    );
    const outB = managerB.switchTimeline(
      createInitialTimelineState('PAST'),
      'FUTURE',
      safePos,
      layout,
      objects,
    );

    expect(outA.events[0]?.metadata.timestampMs).toBe(100);
    expect(outA2.events[0]?.metadata.timestampMs).toBe(125);
    expect(outB.events[0]?.metadata.timestampMs).toBe(100);
    expect(outB.events[0]?.metadata.sequence).toBe(1);
  });

  describe('parameterised failure invariants', () => {
    interface TimelineFailureCase {
      label: string;
      timeline: TimelineState;
      targetEra: TimelineEra;
      expectedCode: LogicRejectionCode;
    }

    const cases: readonly TimelineFailureCase[] = [
      {
        label: 'SAME_TIMELINE when switching to active era',
        timeline: createInitialTimelineState('PAST'),
        targetEra: 'PAST',
        expectedCode: 'SAME_TIMELINE',
      },
      {
        label: 'TIMELINE_LOCKED when target era is not unlocked',
        timeline: createInitialTimelineState('PAST', ['PAST', 'PRESENT']),
        targetEra: 'FUTURE',
        expectedCode: 'TIMELINE_LOCKED',
      },
    ];

    it.each(cases)(
      '$label leaves timeline and position deep-equal and emits no events',
      ({ timeline, targetEra, expectedCode }) => {
        const manager = new TimelineManager();
        const layout = createBrokenBridgeLayout();
        const objects = createBrokenBridgeObjects();
        const position: WorldPosition = { x: -4, y: 0, z: 0 };
        const timelineBefore = JSON.parse(
          JSON.stringify(timeline),
        ) as TimelineState;
        const posBefore = JSON.parse(JSON.stringify(position)) as WorldPosition;

        const output = manager.switchTimeline(
          timeline,
          targetEra,
          position,
          layout,
          objects,
        );

        expect(output.rejectedReason).toBe(expectedCode);
        expect(output.data).toEqual({
          code: expectedCode,
          message: getRejectionMessage(expectedCode),
        });
        expect(output.timeline).toEqual(timelineBefore);
        expect(output.playerPosition).toEqual(posBefore);
        expect(output.events).toEqual([]);
      },
    );
  });
});
