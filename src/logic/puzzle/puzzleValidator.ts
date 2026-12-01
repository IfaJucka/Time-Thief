/**
 * Pure TypeScript PuzzleValidator for evaluating level objectives and enforcing
 * explicit Chrono Anchor completion rules.
 * Never touches ChronoCoreState or deducts energy.
 */

import type {
  LevelCompletionInfo,
  LevelDefinition,
  ObjectStateChangedEvent,
  PuzzleCompletedEvent,
  PuzzleObjective,
  PuzzleState,
  PuzzleValidationResult,
  StarRating,
  TimelineEra,
  TimelineImpactEntry,
  WorldObject,
  WorldObjectId,
  WorldPosition,
} from '../../shared';
import {
  createEventMetadataFactory,
  createStepClock,
  type EventMetadataFactory,
  type LogicClock,
} from '../common/clock';
import { createRejectionData, type RejectionData } from '../common/errors';
import type { LogicEngineOptions } from '../common/options';
import { hasWalkableRiverCrossing } from '../timeline/timelineManager';
import {
  ObjectStateEngine,
  type LevelDataBundle,
} from './objectStateEngine';

/** Read-only session metrics passed into activateAnchor for LevelCompletionInfo. */
export interface PuzzleCompletionMetrics {
  readonly energyUsed: number;
  readonly energyRemaining: number;
  readonly timelineSwitches: number;
  readonly totalActions: number;
  readonly elapsedMs: number;
  readonly impactEntries?: readonly TimelineImpactEntry[];
  readonly collectiblesFound?: readonly string[];
}

/** Result returned by PuzzleValidator.evaluatePuzzleState. */
export interface PuzzleEvaluationOutput {
  puzzle: PuzzleState;
  validation: PuzzleValidationResult;
}

/** Result returned by PuzzleValidator.activateAnchor. */
export interface AnchorActivationOutput {
  puzzle: PuzzleState;
  objects: Record<WorldObjectId, WorldObject>;
  events: readonly (ObjectStateChangedEvent | PuzzleCompletedEvent)[];
  validation: PuzzleValidationResult;
  completionInfo: LevelCompletionInfo | null;
  data?: RejectionData;
  rejectedReason?:
    | 'ANCHOR_NOT_FOUND'
    | 'ANCHOR_WRONG_ERA'
    | 'ANCHOR_OBJECTIVES_INCOMPLETE'
    | 'ANCHOR_OUT_OF_RANGE';
}

function calculateDistance3D(a: WorldPosition, b: WorldPosition): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function cloneObjective(obj: PuzzleObjective): PuzzleObjective {
  return { ...obj };
}

function computeStarRating(
  energyRemaining: number,
  level: LevelDefinition,
): StarRating {
  if (energyRemaining >= level.starThresholds.threeStarMinEnergy) {
    return 3;
  }
  if (energyRemaining >= level.starThresholds.twoStarMinEnergy) {
    return 2;
  }
  return 1;
}

/**
 * Pure domain validator for level puzzle progression and explicit Chrono Anchor completion.
 */
export class PuzzleValidator {
  private readonly clock: LogicClock;
  private readonly metadata: EventMetadataFactory;
  private readonly enforceInteractionRange: boolean;
  private readonly objectStateEngine: ObjectStateEngine;

  constructor(
    options: LogicEngineOptions = {},
    metadataFactory?: EventMetadataFactory,
    objectStateEngine?: ObjectStateEngine,
  ) {
    this.clock = options.clock ?? createStepClock();
    this.metadata =
      metadataFactory ??
      options.metadata ??
      createEventMetadataFactory(this.clock);
    this.enforceInteractionRange = options.enforceInteractionRange ?? true;
    this.objectStateEngine =
      objectStateEngine ??
      new ObjectStateEngine(
        {
          clock: this.clock,
          enforceInteractionRange: this.enforceInteractionRange,
        },
        this.metadata,
      );
  }

  /** Creates the initial PuzzleState from a LevelDefinition. */
  createInitialPuzzleState(level: LevelDefinition): PuzzleState {
    return {
      puzzleId: `puzzle-${level.id}`,
      levelId: level.id,
      status: 'NOT_STARTED',
      objectives: level.objectives.map(cloneObjective),
      futureRouteReady: false,
      solvedAtMs: null,
    };
  }

  /**
   * Evaluates current objectives and future route readiness without auto-completing
   * the puzzle upon entering FUTURE.
   */
  evaluatePuzzleState(
    puzzle: PuzzleState,
    objects: Readonly<Record<WorldObjectId, WorldObject>>,
    bundle: LevelDataBundle,
  ): PuzzleEvaluationOutput {
    const requiresOrdered =
      bundle.level.completionCondition.requiresOrderedObjectives ?? false;

    const ruleByObjectiveId = new Map(
      bundle.objectiveRules.map((rule) => [rule.objectiveId, rule]),
    );

    const indexed = puzzle.objectives.map((objective, originalIndex) => ({
      objective,
      originalIndex,
      sortOrder: objective.orderIndex ?? Number.POSITIVE_INFINITY,
    }));

    const evaluationOrder = [...indexed].sort((a, b) => {
      if (a.sortOrder !== b.sortOrder) {
        return a.sortOrder - b.sortOrder;
      }
      return a.originalIndex - b.originalIndex;
    });

    const updatedByIndex = new Map<number, PuzzleObjective>();
    let priorOrderComplete = true;

    for (const item of evaluationOrder) {
      const obj = item.objective;
      let isCompleted = obj.completed;

      if (!isCompleted) {
        const rule = ruleByObjectiveId.get(obj.id);
        if (rule) {
          const targetObj = objects[rule.targetObjectId];
          const stateMatches =
            targetObj?.statesByEra[rule.targetEra].stateKey ===
            rule.requiredStateKey;

          if (stateMatches && (!requiresOrdered || priorOrderComplete)) {
            isCompleted = true;
          }
        }
      }

      if (requiresOrdered) {
        priorOrderComplete = priorOrderComplete && isCompleted;
      }

      updatedByIndex.set(item.originalIndex, {
        ...obj,
        completed: isCompleted,
      });
    }

    const nextObjectives: PuzzleObjective[] = puzzle.objectives.map(
      (obj, idx) => updatedByIndex.get(idx) ?? cloneObjective(obj),
    );

    const futureRouteReady = hasWalkableRiverCrossing(
      objects,
      bundle.level.completionCondition.requiredEra,
    );

    const completedObjectiveIds = nextObjectives
      .filter((o) => o.completed)
      .map((o) => o.id);

    const missingRequirements = bundle.level.completionCondition.requiredObjectiveIds.filter(
      (reqId) => !completedObjectiveIds.includes(reqId),
    );

    const hasAnyProgress =
      completedObjectiveIds.length > 0 || futureRouteReady;

    const nextStatus =
      puzzle.status === 'SOLVED'
        ? 'SOLVED'
        : hasAnyProgress
          ? 'IN_PROGRESS'
          : 'NOT_STARTED';

    const nextPuzzle: PuzzleState = {
      puzzleId: puzzle.puzzleId,
      levelId: puzzle.levelId,
      status: nextStatus,
      objectives: nextObjectives,
      futureRouteReady,
      solvedAtMs: puzzle.solvedAtMs,
    };

    const validation: PuzzleValidationResult = {
      isSolved: nextStatus === 'SOLVED',
      status: nextStatus,
      completedObjectiveIds,
      missingRequirements,
      summaryMessage:
        nextStatus === 'SOLVED'
          ? `${bundle.level.name} completed.`
          : missingRequirements.length === 0
            ? `Ready to activate ${bundle.level.completionCondition.anchorObjectId} in ${bundle.level.completionCondition.requiredEra}.`
            : `${missingRequirements.length} prerequisite objective(s) remaining.`,
    };

    return {
      puzzle: nextPuzzle,
      validation,
    };
  }

  /**
   * Explicitly activates the level Chrono Anchor after verifying era, required objectives
   * (in order when requiresOrderedObjectives is enabled), and interactionRadius.
   * Never modifies ChronoCoreState or deducts energy.
   */
  activateAnchor(
    puzzle: PuzzleState,
    objects: Record<WorldObjectId, WorldObject>,
    bundle: LevelDataBundle,
    activeEra: TimelineEra,
    targetObjectId: WorldObjectId,
    playerPosition: WorldPosition,
    metrics: PuzzleCompletionMetrics,
  ): AnchorActivationOutput {
    const condition = bundle.level.completionCondition;
    const anchorObject = objects[targetObjectId];

    if (!anchorObject || targetObjectId !== condition.anchorObjectId) {
      return this.failActivation(
        puzzle,
        objects,
        bundle,
        'ANCHOR_NOT_FOUND',
      );
    }

    if (activeEra !== condition.requiredEra) {
      return this.failActivation(
        puzzle,
        objects,
        bundle,
        'ANCHOR_WRONG_ERA',
      );
    }

    const evaluated = this.evaluatePuzzleState(puzzle, objects, bundle);
    if (evaluated.validation.missingRequirements.length > 0) {
      return this.failActivation(
        puzzle,
        objects,
        bundle,
        'ANCHOR_OBJECTIVES_INCOMPLETE',
      );
    }

    if (
      this.enforceInteractionRange &&
      calculateDistance3D(playerPosition, anchorObject.position) >
        anchorObject.interactionRadius
    ) {
      return this.failActivation(
        puzzle,
        objects,
        bundle,
        'ANCHOR_OUT_OF_RANGE',
      );
    }

    const anchorUpdate = this.objectStateEngine.applyAnchorActivation(
      objects,
      bundle,
      targetObjectId,
      activeEra,
    );

    const postAnchorEval = this.evaluatePuzzleState(
      evaluated.puzzle,
      anchorUpdate.objects,
      bundle,
    );

    const puzzleMeta = this.metadata.next('puzzle');
    const solvedPuzzle: PuzzleState = {
      ...postAnchorEval.puzzle,
      status: 'SOLVED',
      solvedAtMs: puzzleMeta.timestampMs,
    };

    const completionInfo: LevelCompletionInfo = {
      levelId: bundle.level.id,
      levelTitle: bundle.level.name,
      completedAtMs: puzzleMeta.timestampMs,
      elapsedMs: metrics.elapsedMs,
      energyUsed: metrics.energyUsed,
      energyRemaining: metrics.energyRemaining,
      timelineSwitches: metrics.timelineSwitches,
      totalActions: metrics.totalActions,
      impactEntries: metrics.impactEntries ?? [],
      starsEarned: computeStarRating(metrics.energyRemaining, bundle.level),
      collectiblesFound: metrics.collectiblesFound ?? [],
      chronoFragmentAwarded: bundle.level.reward.chronoFragmentId ?? null,
    };

    const completedEvent: PuzzleCompletedEvent = {
      type: 'PUZZLE_COMPLETED',
      metadata: puzzleMeta,
      completion: completionInfo,
    };

    const completedObjectiveIds = solvedPuzzle.objectives
      .filter((o) => o.completed)
      .map((o) => o.id);

    return {
      puzzle: solvedPuzzle,
      objects: anchorUpdate.objects,
      events: [...anchorUpdate.events, completedEvent],
      validation: {
        isSolved: true,
        status: 'SOLVED',
        completedObjectiveIds,
        missingRequirements: [],
        summaryMessage: `${bundle.level.name} solved!`,
      },
      completionInfo,
    };
  }

  private failActivation(
    puzzle: PuzzleState,
    objects: Record<WorldObjectId, WorldObject>,
    bundle: LevelDataBundle,
    code:
      | 'ANCHOR_NOT_FOUND'
      | 'ANCHOR_WRONG_ERA'
      | 'ANCHOR_OBJECTIVES_INCOMPLETE'
      | 'ANCHOR_OUT_OF_RANGE',
  ): AnchorActivationOutput {
    const currentEval = this.evaluatePuzzleState(puzzle, objects, bundle);
    return {
      puzzle,
      objects,
      events: [],
      validation: currentEval.validation,
      completionInfo: null,
      data: createRejectionData(code),
      rejectedReason: code,
    };
  }
}
