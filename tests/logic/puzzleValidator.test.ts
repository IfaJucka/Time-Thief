import { describe, expect, it } from 'vitest';
import {
  BROKEN_BRIDGE_BUNDLE,
  BROKEN_BRIDGE_LEVEL,
  ChronoCoreSystem,
  ObjectStateEngine,
  PuzzleValidator,
  TimelineManager,
  createInitialChronoCoreState,
  createInitialObjectsFromLevel,
  createInitialTimelineState,
  createLogicContext,
  getRejectionMessage,
} from '../../src/logic';
import type { LevelDataBundle, LogicRejectionCode } from '../../src/logic';
import { DEFAULT_INTERACTION_RADIUS } from '../../src/shared';
import type { LevelDefinition, TimelineEra, WorldPosition } from '../../src/shared';

function createOrderedTestBundle(): LevelDataBundle {
  const alphaPastState = {
    era: 'PAST' as const,
    stateKey: 'OFF',
    description: 'Relay Alpha off',
    isVisible: true,
    isSolid: true,
    isWalkable: false,
    canExtractTime: false,
    canReceiveTime: true,
    extractableEssence: null,
    acceptedEssence: 'ENERGY_TIME' as const,
  };
  const betaPastState = {
    era: 'PAST' as const,
    stateKey: 'OFF',
    description: 'Relay Beta off',
    isVisible: true,
    isSolid: true,
    isWalkable: false,
    canExtractTime: false,
    canReceiveTime: true,
    extractableEssence: null,
    acceptedEssence: 'ENERGY_TIME' as const,
  };
  const anchorFutureState = {
    era: 'FUTURE' as const,
    stateKey: 'DORMANT',
    description: 'Anchor dormant',
    isVisible: true,
    isSolid: true,
    isWalkable: false,
    canExtractTime: false,
    canReceiveTime: false,
    extractableEssence: null,
    acceptedEssence: null,
    anchorState: 'DORMANT' as const,
  };

  const level: LevelDefinition = {
    id: 'ordered-test-level',
    levelNumber: 99,
    worldId: 'world-1',
    worldNumber: 1,
    name: 'Ordered Test Level',
    description: 'Test-only level enforcing ordered objectives.',
    difficulty: 'MEDIUM',
    startingTimeline: 'PAST',
    startingEnergy: 100,
    maxEnergy: 100,
    layout: {
      levelId: 'ordered-test-level',
      playerSpawn: { x: 0, y: 0, z: 0 },
      safeWestBankAnchor: { x: -4, y: 0, z: 0 },
      safeEastBankAnchor: { x: 4, y: 0, z: 0 },
      riverCenterX: 0,
      riverWidth: 0,
      landmarks: [],
    },
    objects: [
      {
        id: 'relay-alpha',
        name: 'Relay Alpha',
        type: 'MECHANISM',
        position: { x: -2, y: 0, z: 0 },
        interactionRadius: DEFAULT_INTERACTION_RADIUS,
        statesByEra: {
          PAST: alphaPastState,
          PRESENT: {
            era: 'PRESENT',
            stateKey: 'OFF',
            description: 'Relay Alpha off',
            isVisible: true,
            isSolid: true,
            isWalkable: false,
            canExtractTime: false,
            canReceiveTime: false,
            extractableEssence: null,
            acceptedEssence: null,
          },
          FUTURE: {
            era: 'FUTURE',
            stateKey: 'OFF',
            description: 'Relay Alpha off',
            isVisible: true,
            isSolid: true,
            isWalkable: false,
            canExtractTime: false,
            canReceiveTime: false,
            extractableEssence: null,
            acceptedEssence: null,
          },
        },
      },
      {
        id: 'relay-beta',
        name: 'Relay Beta',
        type: 'MECHANISM',
        position: { x: 2, y: 0, z: 0 },
        interactionRadius: DEFAULT_INTERACTION_RADIUS,
        statesByEra: {
          PAST: betaPastState,
          PRESENT: {
            era: 'PRESENT',
            stateKey: 'OFF',
            description: 'Relay Beta off',
            isVisible: true,
            isSolid: true,
            isWalkable: false,
            canExtractTime: false,
            canReceiveTime: false,
            extractableEssence: null,
            acceptedEssence: null,
          },
          FUTURE: {
            era: 'FUTURE',
            stateKey: 'OFF',
            description: 'Relay Beta off',
            isVisible: true,
            isSolid: true,
            isWalkable: false,
            canExtractTime: false,
            canReceiveTime: false,
            extractableEssence: null,
            acceptedEssence: null,
          },
        },
      },
      {
        id: 'chrono-anchor',
        name: 'Chrono Anchor',
        type: 'CHRONO_ANCHOR',
        position: { x: 5, y: 0, z: 0 },
        interactionRadius: DEFAULT_INTERACTION_RADIUS,
        statesByEra: {
          PAST: {
            era: 'PAST',
            stateKey: 'DORMANT',
            description: 'Anchor dormant',
            isVisible: true,
            isSolid: true,
            isWalkable: false,
            canExtractTime: false,
            canReceiveTime: false,
            extractableEssence: null,
            acceptedEssence: null,
            anchorState: 'DORMANT',
          },
          PRESENT: {
            era: 'PRESENT',
            stateKey: 'DORMANT',
            description: 'Anchor dormant',
            isVisible: true,
            isSolid: true,
            isWalkable: false,
            canExtractTime: false,
            canReceiveTime: false,
            extractableEssence: null,
            acceptedEssence: null,
            anchorState: 'DORMANT',
          },
          FUTURE: anchorFutureState,
        },
      },
    ],
    causalRules: [],
    objectives: [
      {
        id: 'obj-alpha',
        description: 'Power Alpha first',
        targetEra: 'PAST',
        targetObjectId: 'relay-alpha',
        completed: false,
        orderIndex: 1,
      },
      {
        id: 'obj-beta',
        description: 'Power Beta second',
        targetEra: 'PAST',
        targetObjectId: 'relay-beta',
        completed: false,
        orderIndex: 2,
      },
    ],
    energyWells: [],
    completionCondition: {
      anchorObjectId: 'chrono-anchor',
      requiredEra: 'FUTURE',
      requiredObjectiveIds: ['obj-alpha', 'obj-beta'],
      requiresOrderedObjectives: true,
    },
    collectibles: [],
    reward: {
      unlocksNextLevelId: null,
      storyNote: 'Ordered test complete.',
    },
    starThresholds: {
      threeStarMinEnergy: 50,
      twoStarMinEnergy: 25,
    },
  };

  return {
    level,
    actionTransitions: [
      {
        objectId: 'relay-alpha',
        era: 'PAST',
        action: 'TRANSFER_TIME',
        nextStateKey: 'ON',
      },
      {
        objectId: 'relay-beta',
        era: 'PAST',
        action: 'TRANSFER_TIME',
        nextStateKey: 'ON',
      },
    ],
    stateCatalog: {
      'relay-alpha': {
        PAST: {
          ON: {
            ...alphaPastState,
            stateKey: 'ON',
            canReceiveTime: false,
          },
        },
      },
      'relay-beta': {
        PAST: {
          ON: {
            ...betaPastState,
            stateKey: 'ON',
            canReceiveTime: false,
          },
        },
      },
      'chrono-anchor': {
        FUTURE: {
          ACTIVE: {
            ...anchorFutureState,
            stateKey: 'ACTIVE',
            anchorState: 'ACTIVE',
          },
        },
      },
    },
    objectiveRules: [
      {
        objectiveId: 'obj-alpha',
        targetObjectId: 'relay-alpha',
        targetEra: 'PAST',
        requiredStateKey: 'ON',
      },
      {
        objectiveId: 'obj-beta',
        targetObjectId: 'relay-beta',
        targetEra: 'PAST',
        requiredStateKey: 'ON',
      },
    ],
  };
}

describe('PuzzleValidator & Level 1 Definition (Module 2)', () => {
  it('freezes BROKEN_BRIDGE_LEVEL deeply so no engine operation mutates it', () => {
    expect(Object.isFrozen(BROKEN_BRIDGE_LEVEL)).toBe(true);
    expect(Object.isFrozen(BROKEN_BRIDGE_LEVEL.layout)).toBe(true);
    expect(Object.isFrozen(BROKEN_BRIDGE_LEVEL.objects)).toBe(true);
    expect(Object.isFrozen(BROKEN_BRIDGE_LEVEL.causalRules)).toBe(true);

    const snapshotBefore = JSON.stringify(BROKEN_BRIDGE_LEVEL);
    const context = createLogicContext({ enforceInteractionRange: false });
    const chrono = new ChronoCoreSystem(context);
    const timeline = new TimelineManager(context);
    const objectEngine = new ObjectStateEngine(context);
    const validator = new PuzzleValidator(
      context,
      context.metadata,
      objectEngine,
    );

    const objects = createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);
    const c1 = chrono.executeChronoAction(
      createInitialChronoCoreState(),
      'PAST',
      objects,
      { action: 'EXTRACT_TIME', targetObjectId: 'mature-tree', era: 'PAST' },
    );
    const o1 = objectEngine.applyChronoAction(
      objects,
      BROKEN_BRIDGE_BUNDLE,
      'EXTRACT_TIME',
      'PAST',
      'mature-tree',
    );
    const c2 = chrono.executeChronoAction(
      c1.chronoCore,
      'PAST',
      o1.objects,
      { action: 'TRANSFER_TIME', targetObjectId: 'seed-plot', era: 'PAST' },
    );
    const o2 = objectEngine.applyChronoAction(
      o1.objects,
      BROKEN_BRIDGE_BUNDLE,
      'TRANSFER_TIME',
      'PAST',
      'seed-plot',
    );
    const t1 = timeline.switchTimeline(
      createInitialTimelineState('PAST'),
      'FUTURE',
      { x: -4, y: 0, z: 0 },
      BROKEN_BRIDGE_LEVEL.layout,
      o2.objects,
    );
    const p1 = validator.createInitialPuzzleState(BROKEN_BRIDGE_LEVEL);
    validator.activateAnchor(
      p1,
      o2.objects,
      BROKEN_BRIDGE_BUNDLE,
      t1.timeline.activeEra,
      'chrono-anchor',
      { x: 6, y: 0, z: 0 },
      {
        energyUsed: 50,
        energyRemaining: c2.chronoCore.currentEnergy,
        timelineSwitches: t1.timeline.switchCount,
        totalActions: 2,
        elapsedMs: 500,
      },
    );

    expect(JSON.stringify(BROKEN_BRIDGE_LEVEL)).toBe(snapshotBefore);
  });

  it('never auto-completes on entering FUTURE even after the giant root bridge is grown', () => {
    const context = createLogicContext();
    const objectEngine = new ObjectStateEngine(context);
    const timeline = new TimelineManager(context);
    const validator = new PuzzleValidator(
      context,
      context.metadata,
      objectEngine,
    );

    const o1 = objectEngine.applyChronoAction(
      createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL),
      BROKEN_BRIDGE_BUNDLE,
      'EXTRACT_TIME',
      'PAST',
      'mature-tree',
    );
    const o2 = objectEngine.applyChronoAction(
      o1.objects,
      BROKEN_BRIDGE_BUNDLE,
      'TRANSFER_TIME',
      'PAST',
      'seed-plot',
    );

    const switched = timeline.switchTimeline(
      createInitialTimelineState('PAST'),
      'FUTURE',
      { x: -4, y: 0, z: 0 },
      BROKEN_BRIDGE_LEVEL.layout,
      o2.objects,
    );
    expect(switched.timeline.activeEra).toBe('FUTURE');

    const evaluated = validator.evaluatePuzzleState(
      validator.createInitialPuzzleState(BROKEN_BRIDGE_LEVEL),
      o2.objects,
      BROKEN_BRIDGE_BUNDLE,
    );

    expect(evaluated.puzzle.futureRouteReady).toBe(true);
    expect(evaluated.puzzle.status).toBe('IN_PROGRESS');
    expect(evaluated.validation.isSolved).toBe(false);
    expect(evaluated.puzzle.solvedAtMs).toBeNull();
  });

  it('completes Level 1 only upon explicit activateAnchor in FUTURE within interactionRadius', () => {
    const context = createLogicContext({ enforceInteractionRange: true });
    const objectEngine = new ObjectStateEngine(context);
    const validator = new PuzzleValidator(
      context,
      context.metadata,
      objectEngine,
    );

    const o1 = objectEngine.applyChronoAction(
      createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL),
      BROKEN_BRIDGE_BUNDLE,
      'EXTRACT_TIME',
      'PAST',
      'mature-tree',
    );
    const o2 = objectEngine.applyChronoAction(
      o1.objects,
      BROKEN_BRIDGE_BUNDLE,
      'TRANSFER_TIME',
      'PAST',
      'seed-plot',
    );
    const puzzle = validator.createInitialPuzzleState(BROKEN_BRIDGE_LEVEL);

    const activated = validator.activateAnchor(
      puzzle,
      o2.objects,
      BROKEN_BRIDGE_BUNDLE,
      'FUTURE',
      'chrono-anchor',
      { x: 5, y: 0, z: 0 }, // within interactionRadius 3 of anchor at { x: 6, y: 0, z: 0 }
      {
        energyUsed: 50,
        energyRemaining: 50,
        timelineSwitches: 1,
        totalActions: 2,
        elapsedMs: 1200,
      },
    );

    expect(activated.rejectedReason).toBeUndefined();
    expect(activated.puzzle.status).toBe('SOLVED');
    expect(activated.validation.isSolved).toBe(true);
    expect(activated.objects['chrono-anchor']?.statesByEra.FUTURE.stateKey).toBe(
      'ACTIVE',
    );
    expect(activated.objects['chrono-anchor']?.statesByEra.FUTURE.anchorState).toBe(
      'ACTIVE',
    );
    expect(activated.completionInfo).toMatchObject({
      levelId: 'broken-bridge',
      energyUsed: 50,
      energyRemaining: 50,
      starsEarned: 3,
    });
    expect(activated.events.map((e) => e.type)).toEqual([
      'OBJECT_STATE_CHANGED',
      'PUZZLE_COMPLETED',
    ]);
  });

  it('enforces interactionRadius on activateAnchor by default and allows disabling via engine options', () => {
    const setupObjects = () => {
      const ctx = createLogicContext();
      const oe = new ObjectStateEngine(ctx);
      const o1 = oe.applyChronoAction(
        createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL),
        BROKEN_BRIDGE_BUNDLE,
        'EXTRACT_TIME',
        'PAST',
        'mature-tree',
      );
      return oe.applyChronoAction(
        o1.objects,
        BROKEN_BRIDGE_BUNDLE,
        'TRANSFER_TIME',
        'PAST',
        'seed-plot',
      ).objects;
    };

    const farWestBank: WorldPosition = { x: -4, y: 0, z: 0 };

    const rangedCtx = createLogicContext({ enforceInteractionRange: true });
    const rangedValidator = new PuzzleValidator(rangedCtx);
    const puzzle = rangedValidator.createInitialPuzzleState(BROKEN_BRIDGE_LEVEL);

    const rejected = rangedValidator.activateAnchor(
      puzzle,
      setupObjects(),
      BROKEN_BRIDGE_BUNDLE,
      'FUTURE',
      'chrono-anchor',
      farWestBank,
      {
        energyUsed: 50,
        energyRemaining: 50,
        timelineSwitches: 1,
        totalActions: 2,
        elapsedMs: 400,
      },
    );
    expect(rejected.rejectedReason).toBe('ANCHOR_OUT_OF_RANGE');
    expect(rejected.data).toEqual({
      code: 'ANCHOR_OUT_OF_RANGE',
      message: getRejectionMessage('ANCHOR_OUT_OF_RANGE'),
    });
    expect(rejected.events).toEqual([]);

    const noRangeCtx = createLogicContext({ enforceInteractionRange: false });
    const noRangeValidator = new PuzzleValidator(noRangeCtx);
    const accepted = noRangeValidator.activateAnchor(
      puzzle,
      setupObjects(),
      BROKEN_BRIDGE_BUNDLE,
      'FUTURE',
      'chrono-anchor',
      farWestBank,
      {
        energyUsed: 50,
        energyRemaining: 50,
        timelineSwitches: 1,
        totalActions: 2,
        elapsedMs: 400,
      },
    );
    expect(accepted.rejectedReason).toBeUndefined();
    expect(accepted.puzzle.status).toBe('SOLVED');
  });

  it('allows activateAnchor when player distance is exactly equal to interactionRadius and rejects just beyond it', () => {
    const ctx = createLogicContext({ enforceInteractionRange: true });
    const oe = new ObjectStateEngine(ctx);
    const validator = new PuzzleValidator(ctx, ctx.metadata, oe);

    const o1 = oe.applyChronoAction(
      createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL),
      BROKEN_BRIDGE_BUNDLE,
      'EXTRACT_TIME',
      'PAST',
      'mature-tree',
    );
    const o2 = oe.applyChronoAction(
      o1.objects,
      BROKEN_BRIDGE_BUNDLE,
      'TRANSFER_TIME',
      'PAST',
      'seed-plot',
    );
    const puzzle = validator.createInitialPuzzleState(BROKEN_BRIDGE_LEVEL);

    // chrono-anchor is at { x: 6, y: 0, z: 0 } with interactionRadius = 3
    const exactBoundaryPos: WorldPosition = { x: 3, y: 0, z: 0 };
    const justOutsidePos: WorldPosition = { x: 2.99, y: 0, z: 0 };

    const rejected = validator.activateAnchor(
      puzzle,
      o2.objects,
      BROKEN_BRIDGE_BUNDLE,
      'FUTURE',
      'chrono-anchor',
      justOutsidePos,
      {
        energyUsed: 50,
        energyRemaining: 50,
        timelineSwitches: 1,
        totalActions: 2,
        elapsedMs: 300,
      },
    );
    expect(rejected.rejectedReason).toBe('ANCHOR_OUT_OF_RANGE');

    const accepted = validator.activateAnchor(
      puzzle,
      o2.objects,
      BROKEN_BRIDGE_BUNDLE,
      'FUTURE',
      'chrono-anchor',
      exactBoundaryPos,
      {
        energyUsed: 50,
        energyRemaining: 50,
        timelineSwitches: 1,
        totalActions: 2,
        elapsedMs: 300,
      },
    );
    expect(accepted.rejectedReason).toBeUndefined();
    expect(accepted.puzzle.status).toBe('SOLVED');
  });

  it('enforces requiresOrderedObjectives on a test-only LevelDefinition without altering Level 1', () => {
    const bundle = createOrderedTestBundle();
    const context = createLogicContext({ enforceInteractionRange: false });
    const objectEngine = new ObjectStateEngine(context);
    const validator = new PuzzleValidator(
      context,
      context.metadata,
      objectEngine,
    );

    expect(BROKEN_BRIDGE_LEVEL.completionCondition.requiresOrderedObjectives).toBe(
      false,
    );

    const initialPuzzle = validator.createInitialPuzzleState(bundle.level);
    const initialObjects = createInitialObjectsFromLevel(bundle.level);

    // Out-of-order: trigger Beta (orderIndex 2) while Alpha (orderIndex 1) is incomplete
    const betaFirst = objectEngine.applyChronoAction(
      initialObjects,
      bundle,
      'TRANSFER_TIME',
      'PAST',
      'relay-beta',
    );
    const evalOutOfOrder = validator.evaluatePuzzleState(
      initialPuzzle,
      betaFirst.objects,
      bundle,
    );

    expect(evalOutOfOrder.puzzle.objectives[0]?.completed).toBe(false);
    expect(evalOutOfOrder.puzzle.objectives[1]?.completed).toBe(false);

    const blockedAnchor = validator.activateAnchor(
      evalOutOfOrder.puzzle,
      betaFirst.objects,
      bundle,
      'FUTURE',
      'chrono-anchor',
      { x: 5, y: 0, z: 0 },
      {
        energyUsed: 25,
        energyRemaining: 75,
        timelineSwitches: 1,
        totalActions: 1,
        elapsedMs: 200,
      },
    );
    expect(blockedAnchor.rejectedReason).toBe('ANCHOR_OBJECTIVES_INCOMPLETE');

    // Now complete Alpha first, then evaluate -> both Alpha and Beta complete in order
    const alphaThenBeta = objectEngine.applyChronoAction(
      betaFirst.objects,
      bundle,
      'TRANSFER_TIME',
      'PAST',
      'relay-alpha',
    );
    const evalInOrder = validator.evaluatePuzzleState(
      evalOutOfOrder.puzzle,
      alphaThenBeta.objects,
      bundle,
    );
    expect(evalInOrder.puzzle.objectives.every((o) => o.completed)).toBe(true);

    const solved = validator.activateAnchor(
      evalInOrder.puzzle,
      alphaThenBeta.objects,
      bundle,
      'FUTURE',
      'chrono-anchor',
      { x: 5, y: 0, z: 0 },
      {
        energyUsed: 50,
        energyRemaining: 50,
        timelineSwitches: 1,
        totalActions: 2,
        elapsedMs: 400,
      },
    );
    expect(solved.rejectedReason).toBeUndefined();
    expect(solved.puzzle.status).toBe('SOLVED');
  });

  describe('parameterised anchor failure invariants', () => {
    const buildPreparedObjects = () => {
      const ctx = createLogicContext();
      const oe = new ObjectStateEngine(ctx);
      const o1 = oe.applyChronoAction(
        createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL),
        BROKEN_BRIDGE_BUNDLE,
        'EXTRACT_TIME',
        'PAST',
        'mature-tree',
      );
      return oe.applyChronoAction(
        o1.objects,
        BROKEN_BRIDGE_BUNDLE,
        'TRANSFER_TIME',
        'PAST',
        'seed-plot',
      ).objects;
    };

    interface AnchorFailureCase {
      label: string;
      readyObjects: boolean;
      era: TimelineEra;
      targetId: string;
      playerPos: WorldPosition;
      expectedCode: LogicRejectionCode;
    }

    const cases: readonly AnchorFailureCase[] = [
      {
        label: 'ANCHOR_NOT_FOUND for unknown or non-anchor object',
        readyObjects: true,
        era: 'FUTURE',
        targetId: 'mature-tree',
        playerPos: { x: 6, y: 0, z: 0 },
        expectedCode: 'ANCHOR_NOT_FOUND',
      },
      {
        label: 'ANCHOR_WRONG_ERA in PAST',
        readyObjects: true,
        era: 'PAST',
        targetId: 'chrono-anchor',
        playerPos: { x: 6, y: 0, z: 0 },
        expectedCode: 'ANCHOR_WRONG_ERA',
      },
      {
        label: 'ANCHOR_WRONG_ERA in PRESENT',
        readyObjects: true,
        era: 'PRESENT',
        targetId: 'chrono-anchor',
        playerPos: { x: 6, y: 0, z: 0 },
        expectedCode: 'ANCHOR_WRONG_ERA',
      },
      {
        label: 'ANCHOR_OBJECTIVES_INCOMPLETE when puzzle steps not done',
        readyObjects: false,
        era: 'FUTURE',
        targetId: 'chrono-anchor',
        playerPos: { x: 6, y: 0, z: 0 },
        expectedCode: 'ANCHOR_OBJECTIVES_INCOMPLETE',
      },
      {
        label: 'ANCHOR_OUT_OF_RANGE when player is too far from anchor',
        readyObjects: true,
        era: 'FUTURE',
        targetId: 'chrono-anchor',
        playerPos: { x: -4, y: 0, z: 0 },
        expectedCode: 'ANCHOR_OUT_OF_RANGE',
      },
    ];

    it.each(cases)(
      '$label leaves puzzle/objects deep-equal, returns { code, message }, and emits no events',
      ({ readyObjects, era, targetId, playerPos, expectedCode }) => {
        const validator = new PuzzleValidator(
          createLogicContext({ enforceInteractionRange: true }),
        );
        const objects = readyObjects
          ? buildPreparedObjects()
          : createInitialObjectsFromLevel(BROKEN_BRIDGE_LEVEL);
        const puzzle = validator.createInitialPuzzleState(BROKEN_BRIDGE_LEVEL);

        const objectsBefore = JSON.parse(JSON.stringify(objects));
        const puzzleBefore = JSON.parse(JSON.stringify(puzzle));

        const output = validator.activateAnchor(
          puzzle,
          objects,
          BROKEN_BRIDGE_BUNDLE,
          era,
          targetId,
          playerPos,
          {
            energyUsed: 50,
            energyRemaining: 50,
            timelineSwitches: 1,
            totalActions: 2,
            elapsedMs: 300,
          },
        );

        expect(output.rejectedReason).toBe(expectedCode);
        expect(output.data).toEqual({
          code: expectedCode,
          message: getRejectionMessage(expectedCode),
        });
        expect(output.puzzle).toEqual(puzzleBefore);
        expect(output.objects).toEqual(objectsBefore);
        expect(output.completionInfo).toBeNull();
        expect(output.events).toEqual([]);
      },
    );
  });
});
