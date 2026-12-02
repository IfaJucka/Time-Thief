import { describe, expect, it } from 'vitest';
import {
  BROKEN_BRIDGE_BUNDLE,
  BROKEN_BRIDGE_LEVEL,
  ChronoCoreSystem,
  EventHistory,
  ObjectStateEngine,
  PuzzleValidator,
  TimelineManager,
  createInitialChronoCoreState,
  createInitialObjectsFromLevel,
  createInitialTimelineState,
  createLogicContext,
  createStepClock,
} from '../../src/logic';

describe('EventHistory (Module 3)', () => {
  it('appends TIMELINE_CHANGED, CHRONO_ACTION, OBJECT_STATE_CHANGED, and PUZZLE_COMPLETED in strict order', () => {
    const context = createLogicContext({ clock: createStepClock(1000, 100) });
    const history = new EventHistory(context);
    const chrono = new ChronoCoreSystem(context);
    const timeline = new TimelineManager(context);
    const objectEngine = new ObjectStateEngine(context);
    const validator = new PuzzleValidator(
      context,
      context.metadata,
      objectEngine,
    );

    const initialObjects = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);
    const extractChrono = chrono.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      initialObjects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );
    const extractObj = objectEngine.applyChronoAction(
      initialObjects,
      BROKEN_BRIDGE_BUNDLE,
      'EXTRACT_TIME',
      'PAST',
      'mature-tree',
    );
    const switchRes = timeline.switchTimeline(
      createInitialTimelineState('PAST'),
      'FUTURE',
      { x: -4, y: 0, z: 0 },
      BROKEN_BRIDGE_LEVEL.layout,
      extractObj.objects,
    );

    history.append(...extractChrono.events, ...extractObj.events);
    history.appendAll(switchRes.events);

    // Complete transfer + anchor so PUZZLE_COMPLETED is also recorded
    const transferObj = objectEngine.applyChronoAction(
      extractObj.objects,
      BROKEN_BRIDGE_BUNDLE,
      'TRANSFER_TIME',
      'PAST',
      'seed-plot',
    );
    const puzzle = validator.createInitialPuzzleState(BROKEN_BRIDGE_LEVEL);
    const solved = validator.activateAnchor(
      puzzle,
      transferObj.objects,
      BROKEN_BRIDGE_BUNDLE,
      'FUTURE',
      'chrono-anchor',
      { x: 6, y: 0, z: 0 },
      {
        energyUsed: 50,
        energyRemaining: 50,
        timelineSwitches: 1,
        totalActions: 2,
        elapsedMs: 500,
      },
    );
    history.append(...transferObj.events, ...solved.events);

    const types = history.getEvents().map((e) => e.type);
    expect(types).toContain('CHRONO_ACTION');
    expect(types).toContain('OBJECT_STATE_CHANGED');
    expect(types).toContain('TIMELINE_CHANGED');
    expect(types).toContain('PUZZLE_COMPLETED');
    expect(types[types.length - 1]).toBe('PUZZLE_COMPLETED');

    const sequences = history.getEvents().map((e) => e.metadata.sequence);
    const sorted = [...sequences].sort((a, b) => a - b);
    expect(sequences).toEqual(sorted);
  });

  it('returns defensive readonly copies so external mutations do not corrupt history', () => {
    const context = createLogicContext();
    const history = new EventHistory(context);
    const chrono = new ChronoCoreSystem(context);
    const objects = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);

    const out = chrono.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      objects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );
    history.appendAll(out.events);

    const copy = history.getEvents() as unknown as Array<{ type: string }>;
    if (copy[0]) {
      copy[0].type = 'MUTATED';
    }
    copy.push({ type: 'FAKE' });

    const freshRead = history.getEvents();
    expect(freshRead).toHaveLength(1);
    expect(freshRead[0]?.type).toBe('CHRONO_ACTION');
  });

  it('filters active events cleanly by type via getEventsByType', () => {
    const context = createLogicContext();
    const history = new EventHistory(context);
    const chrono = new ChronoCoreSystem(context);
    const timeline = new TimelineManager(context);
    const objects = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);

    const c1 = chrono.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      objects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );
    const t1 = timeline.switchTimeline(
      createInitialTimelineState('PAST'),
      'PRESENT',
      { x: -4, y: 0, z: 0 },
      BROKEN_BRIDGE_LEVEL.layout,
      objects,
    );
    history.append(...c1.events, ...t1.events);

    expect(history.getEventsByType('CHRONO_ACTION')).toHaveLength(1);
    expect(history.getEventsByType('TIMELINE_CHANGED')).toHaveLength(1);
    expect(history.getEventsByType('PUZZLE_COMPLETED')).toHaveLength(0);
  });

  it('segments attempts on startNewAttempt and clears active attempt on clear while staying JSON-serializable', () => {
    const context = createLogicContext();
    const history = new EventHistory(context);
    const chrono = new ChronoCoreSystem(context);
    const objects = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);

    const attempt1 = chrono.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      objects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );
    history.appendAll(attempt1.events);
    expect(history.getAttemptNumber()).toBe(1);

    history.startNewAttempt();
    expect(history.getAttemptNumber()).toBe(2);
    expect(history.getEvents()).toEqual([]);
    expect(history.getArchivedSegments()).toHaveLength(1);
    expect(history.getArchivedSegments()[0]).toHaveLength(1);

    const attempt2 = chrono.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      objects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );
    history.appendAll(attempt2.events);
    expect(history.getEvents()).toHaveLength(1);
    expect(JSON.parse(JSON.stringify(history.toJSON()))).toEqual(
      history.getEvents(),
    );

    history.clear();
    expect(history.getEvents()).toEqual([]);
  });

  it('uses shared LogicContext metadata timestamps and sequences without a separate clock', () => {
    const context = createLogicContext({ clock: createStepClock(4000, 50) });
    const history = new EventHistory(context);
    const timeline = new TimelineManager(context);
    const objects = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);

    const t1 = timeline.switchTimeline(
      createInitialTimelineState('PAST'),
      'PRESENT',
      { x: -4, y: 0, z: 0 },
      BROKEN_BRIDGE_LEVEL.layout,
      objects,
    );
    const t2 = timeline.switchTimeline(
      t1.timeline,
      'FUTURE',
      { x: -4, y: 0, z: 0 },
      BROKEN_BRIDGE_LEVEL.layout,
      objects,
    );
    history.append(...t1.events, ...t2.events);

    expect(history.getContext()).toBe(context);
    expect(history.getEvents().map((e) => e.metadata.timestampMs)).toEqual([
      4000, 4050,
    ]);
    expect(history.getEvents().map((e) => e.metadata.sequence)).toEqual([1, 2]);
  });
});
