/**
 * Pure TypeScript TutorialProgressionManager driving the nine-step Level 1
 * Chrono Guide experience from LevelTutorialConfig without React/3D/DOM dependencies.
 */

import { TUTORIAL_TOTAL_STEPS } from '../../shared';
import type {
  ChronoActionRequest,
  GameEvent,
  LevelDefinition,
  LevelTutorialConfig,
  TimelineEra,
  TutorialCompletedEvent,
  TutorialSkippedEvent,
  TutorialState,
  TutorialStepCompletedEvent,
  TutorialStepDefinition,
  TutorialStepId,
  TutorialStepNumber,
  TutorialStepStartedEvent,
  WorldObjectId,
  WorldPosition,
} from '../../shared';
import {
  createEventMetadataFactory,
  createStepClock,
  type EventMetadataFactory,
  type LogicClock,
} from '../common/clock';
import {
  createRejectionData,
  type LogicRejectionCode,
  type RejectionData,
} from '../common/errors';
import type { LogicEngineOptions } from '../common/options';

const EAST_BANK_ARRIVAL_TOLERANCE = 0.5;

/** Validation outcome for checking whether an incoming command is allowed on the active step. */
export interface TutorialValidationOutput {
  readonly allowed: boolean;
  readonly tutorial: TutorialState | null;
  readonly rejectedReason?: LogicRejectionCode;
  readonly data?: RejectionData;
}

/** Result of advancing, skipping, or replaying the guided tutorial. */
export interface TutorialTransitionOutput {
  readonly tutorial: TutorialState | null;
  readonly events: readonly GameEvent[];
  readonly completedNow?: boolean;
  readonly rejectedReason?: LogicRejectionCode;
  readonly data?: RejectionData;
}

export interface TutorialStartOptions {
  readonly tutorialCompleted?: boolean;
  readonly replayEnabled?: boolean;
  readonly forceStart?: boolean;
}

function clonePosition(
  pos: WorldPosition | null,
): WorldPosition | null {
  return pos ? { x: pos.x, y: pos.y, z: pos.z } : null;
}

function calculateDistance3D(a: WorldPosition, b: WorldPosition): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function getStepByNumber(
  config: LevelTutorialConfig,
  stepNumber: TutorialStepNumber,
): TutorialStepDefinition | undefined {
  return config.steps.find((step) => step.stepNumber === stepNumber);
}

function buildStateForStep(
  levelId: string,
  config: LevelTutorialConfig,
  step: TutorialStepDefinition,
  completedSteps: readonly TutorialStepId[],
  canSkip: boolean,
  replayEnabled: boolean,
): TutorialState {
  return {
    isActive: true,
    levelId,
    status: 'IN_PROGRESS',
    currentStepNumber: step.stepNumber,
    currentStepId: step.id,
    totalSteps: TUTORIAL_TOTAL_STEPS,
    completedSteps: [...completedSteps],
    isSkipped: false,
    isCompleted: false,
    highlightedUIControl: step.highlightedUIControl,
    highlightedObjectId: step.highlightedObjectId,
    cameraFocusPosition: clonePosition(step.cameraFocusPosition),
    requiredAction: step.requiredAction,
    expectedEvent: step.expectedEvent,
    dimUnrelatedUI: step.dimUnrelatedUI,
    instructionTitle: step.title,
    instructionMessage: step.message,
    feedbackMessage: null,
    progressRatio: step.stepNumber / TUTORIAL_TOTAL_STEPS,
    canSkip,
    replayEnabled,
  };
}

/**
 * Pure event-driven state machine for Level 1's 9-step Chrono Guide tutorial.
 */
export class TutorialProgressionManager {
  private readonly clock: LogicClock;
  private readonly metadata: EventMetadataFactory;

  constructor(
    options: LogicEngineOptions = {},
    metadataFactory?: EventMetadataFactory,
  ) {
    this.clock = options.clock ?? createStepClock();
    this.metadata =
      metadataFactory ??
      options.metadata ??
      createEventMetadataFactory(this.clock);
  }

  /**
   * Creates the initial TutorialState for a level.
   * Returns null if the level has no tutorial enabled or if already completed
   * without replay requested.
   */
  startTutorial(
    level: LevelDefinition,
    options: TutorialStartOptions = {},
  ): TutorialTransitionOutput {
    const config = level.tutorial;
    if (!config || !config.enabled || config.steps.length === 0) {
      return {
        tutorial: null,
        events: [],
      };
    }

    const tutorialCompleted = options.tutorialCompleted ?? false;
    const replayEnabled = options.replayEnabled ?? false;
    const forceStart = options.forceStart ?? false;

    if (tutorialCompleted && !replayEnabled && !forceStart) {
      return {
        tutorial: null,
        events: [],
      };
    }

    const firstStep = getStepByNumber(config, 1);
    if (!firstStep) {
      return {
        tutorial: null,
        events: [],
      };
    }

    const canSkip = config.skippable && (tutorialCompleted || replayEnabled);
    const tutorial = buildStateForStep(
      level.id,
      config,
      firstStep,
      [],
      canSkip,
      replayEnabled,
    );

    const startedEvent: TutorialStepStartedEvent = {
      type: 'TUTORIAL_STEP_STARTED',
      metadata: this.metadata.next('tut'),
      stepNumber: firstStep.stepNumber,
      stepId: firstStep.id,
    };

    return {
      tutorial,
      events: [startedEvent],
    };
  }

  /** Clears transient wrong-action feedback after a valid non-advancing action. */
  clearFeedback(tutorial: TutorialState | null): TutorialState | null {
    if (!tutorial || tutorial.feedbackMessage === null) {
      return tutorial;
    }
    return {
      ...tutorial,
      feedbackMessage: null,
    };
  }

  /**
   * Validates whether a Chrono Core action (EXTRACT_TIME / TRANSFER_TIME) is allowed
   * on the current tutorial step.
   */
  validateChronoAction(
    tutorial: TutorialState | null,
    config: LevelTutorialConfig | undefined,
    request: ChronoActionRequest,
  ): TutorialValidationOutput {
    if (!tutorial || !tutorial.isActive || !config) {
      return { allowed: true, tutorial };
    }

    const step = getStepByNumber(config, tutorial.currentStepNumber);
    if (!step) {
      return { allowed: true, tutorial };
    }

    const isExpectedStep =
      (step.requiredAction === 'EXTRACT_TIME' &&
        request.action === 'EXTRACT_TIME') ||
      (step.requiredAction === 'TRANSFER_TIME' &&
        request.action === 'TRANSFER_TIME');

    const objectMatches =
      step.highlightedObjectId === null ||
      request.targetObjectId === step.highlightedObjectId;

    const eraMatches = request.era === 'PAST';

    if (isExpectedStep && objectMatches && eraMatches) {
      return { allowed: true, tutorial };
    }

    return this.blockStep(tutorial, step);
  }

  /**
   * Validates whether a timeline switch is allowed on the current tutorial step.
   * On Step 5 (TIMELINE_SWITCHING), PRESENT observation is allowed without advancing,
   * and switching back to PAST from PRESENT is allowed; only FUTURE advances Step 5.
   */
  validateTimelineSwitch(
    tutorial: TutorialState | null,
    config: LevelTutorialConfig | undefined,
    targetEra: TimelineEra,
  ): TutorialValidationOutput {
    if (!tutorial || !tutorial.isActive || !config) {
      return { allowed: true, tutorial };
    }

    const step = getStepByNumber(config, tutorial.currentStepNumber);
    if (!step) {
      return { allowed: true, tutorial };
    }

    if (
      step.requiredAction === 'SWITCH_TIMELINE' &&
      (targetEra === 'FUTURE' ||
        targetEra === 'PRESENT' ||
        targetEra === 'PAST')
    ) {
      return { allowed: true, tutorial };
    }

    return this.blockStep(tutorial, step);
  }

  /**
   * Validates whether activating a Chrono Anchor is allowed on the current tutorial step.
   */
  validateAnchorActivation(
    tutorial: TutorialState | null,
    config: LevelTutorialConfig | undefined,
    targetObjectId: WorldObjectId,
  ): TutorialValidationOutput {
    if (!tutorial || !tutorial.isActive || !config) {
      return { allowed: true, tutorial };
    }

    const step = getStepByNumber(config, tutorial.currentStepNumber);
    if (!step) {
      return { allowed: true, tutorial };
    }

    const matchesTarget =
      step.highlightedObjectId === null ||
      targetObjectId === step.highlightedObjectId;

    if (step.requiredAction === 'ACTIVATE_ANCHOR' && matchesTarget) {
      return { allowed: true, tutorial };
    }

    return this.blockStep(tutorial, step);
  }

  /**
   * Validates collecting an energy well during an active tutorial (blocked during guided steps).
   */
  validateEnergyWellCollection(
    tutorial: TutorialState | null,
    config: LevelTutorialConfig | undefined,
  ): TutorialValidationOutput {
    if (!tutorial || !tutorial.isActive || !config) {
      return { allowed: true, tutorial };
    }

    const step = getStepByNumber(config, tutorial.currentStepNumber);
    if (!step) {
      return { allowed: true, tutorial };
    }

    return this.blockStep(tutorial, step);
  }

  /**
   * Handles manual advancement (`advanceTutorialStep()`):
   * - Allowed for UI-gated steps (`UI_CONTINUE`, Steps 1, 2, 6, 9).
   * - Allowed for Step 7 (`GUIDED_MOVEMENT_ARRIVED`) ONLY when player has reached
   *   the East Bank anchor `{ x: 4, y: 0, z: 0 }`.
   * - Blocked with `TUTORIAL_STEP_BLOCKED` for action-gated steps (Steps 3, 4, 5, 8).
   */
  advanceManualStep(
    tutorial: TutorialState | null,
    config: LevelTutorialConfig | undefined,
    playerPosition: WorldPosition,
    eastBankAnchor: WorldPosition,
  ): TutorialTransitionOutput {
    if (!tutorial || !tutorial.isActive || !config) {
      return {
        tutorial,
        events: [],
        rejectedReason: 'TUTORIAL_NOT_ACTIVE',
        data: createRejectionData('TUTORIAL_NOT_ACTIVE'),
      };
    }

    const currentStep = getStepByNumber(config, tutorial.currentStepNumber);
    if (!currentStep) {
      return {
        tutorial,
        events: [],
        rejectedReason: 'TUTORIAL_NOT_ACTIVE',
        data: createRejectionData('TUTORIAL_NOT_ACTIVE'),
      };
    }

    if (currentStep.expectedEvent === 'GUIDED_MOVEMENT_ARRIVED') {
      const distanceToEastBank = calculateDistance3D(
        playerPosition,
        eastBankAnchor,
      );
      if (distanceToEastBank > EAST_BANK_ARRIVAL_TOLERANCE) {
        return {
          tutorial: {
            ...tutorial,
            feedbackMessage: currentStep.wrongActionHint,
          },
          events: [],
          rejectedReason: 'TUTORIAL_STEP_BLOCKED',
          data: createRejectionData('TUTORIAL_STEP_BLOCKED'),
        };
      }
      return this.completeAndAdvance(tutorial, config, currentStep);
    }

    if (currentStep.expectedEvent === 'UI_CONTINUE') {
      return this.completeAndAdvance(tutorial, config, currentStep);
    }

    // Action-gated step cannot be bypassed manually
    return {
      tutorial: {
        ...tutorial,
        feedbackMessage: currentStep.wrongActionHint,
      },
      events: [],
      rejectedReason: 'TUTORIAL_STEP_BLOCKED',
      data: createRejectionData('TUTORIAL_STEP_BLOCKED'),
    };
  }

  /**
   * Automatically advances the tutorial when an expected domain event occurs.
   */
  advanceFromEvents(
    tutorial: TutorialState | null,
    config: LevelTutorialConfig | undefined,
    domainEvents: readonly GameEvent[],
  ): TutorialTransitionOutput {
    if (!tutorial || !tutorial.isActive || !config) {
      return { tutorial, events: [] };
    }

    const currentStep = getStepByNumber(config, tutorial.currentStepNumber);
    if (!currentStep) {
      return { tutorial, events: [] };
    }

    const matched = domainEvents.some((event) => {
      switch (currentStep.expectedEvent) {
        case 'CHRONO_ACTION_EXTRACT':
          return (
            event.type === 'CHRONO_ACTION' &&
            event.action === 'EXTRACT_TIME' &&
            (currentStep.highlightedObjectId === null ||
              event.targetObjectId === currentStep.highlightedObjectId)
          );
        case 'CHRONO_ACTION_TRANSFER':
          return (
            event.type === 'CHRONO_ACTION' &&
            event.action === 'TRANSFER_TIME' &&
            (currentStep.highlightedObjectId === null ||
              event.targetObjectId === currentStep.highlightedObjectId)
          );
        case 'TIMELINE_CHANGED_FUTURE':
          return (
            event.type === 'TIMELINE_CHANGED' &&
            event.transition.toEra === 'FUTURE'
          );
        case 'PUZZLE_COMPLETED':
          return event.type === 'PUZZLE_COMPLETED';
        case 'UI_CONTINUE':
        case 'GUIDED_MOVEMENT_ARRIVED':
          return false;
      }
    });

    if (!matched) {
      return {
        tutorial: this.clearFeedback(tutorial),
        events: [],
      };
    }

    return this.completeAndAdvance(tutorial, config, currentStep);
  }

  /**
   * Skips the active tutorial when `canSkip` and `config.skippable` permit it.
   */
  skipTutorial(
    tutorial: TutorialState | null,
    config: LevelTutorialConfig | undefined,
  ): TutorialTransitionOutput {
    if (!tutorial || !tutorial.isActive || !config) {
      return {
        tutorial,
        events: [],
        rejectedReason: 'TUTORIAL_NOT_ACTIVE',
        data: createRejectionData('TUTORIAL_NOT_ACTIVE'),
      };
    }

    if (!tutorial.canSkip || !config.skippable) {
      return {
        tutorial,
        events: [],
        rejectedReason: 'TUTORIAL_NOT_SKIPPABLE',
        data: createRejectionData('TUTORIAL_NOT_SKIPPABLE'),
      };
    }

    const skippedEvent: TutorialSkippedEvent = {
      type: 'TUTORIAL_SKIPPED',
      metadata: this.metadata.next('tut'),
      skippedAtStepNumber: tutorial.currentStepNumber,
    };

    const nextTutorial: TutorialState = {
      ...tutorial,
      isActive: false,
      status: 'SKIPPED',
      isSkipped: true,
      highlightedUIControl: null,
      highlightedObjectId: null,
      cameraFocusPosition: null,
      dimUnrelatedUI: false,
      feedbackMessage: null,
    };

    return {
      tutorial: nextTutorial,
      events: [skippedEvent],
    };
  }

  private completeAndAdvance(
    tutorial: TutorialState,
    config: LevelTutorialConfig,
    currentStep: TutorialStepDefinition,
  ): TutorialTransitionOutput {
    const completedSteps: TutorialStepId[] = tutorial.completedSteps.includes(
      currentStep.id,
    )
      ? [...tutorial.completedSteps]
      : [...tutorial.completedSteps, currentStep.id];

    const stepCompletedEvent: TutorialStepCompletedEvent = {
      type: 'TUTORIAL_STEP_COMPLETED',
      metadata: this.metadata.next('tut'),
      stepNumber: currentStep.stepNumber,
      stepId: currentStep.id,
    };

    if (currentStep.stepNumber === TUTORIAL_TOTAL_STEPS) {
      const tutorialCompletedEvent: TutorialCompletedEvent = {
        type: 'TUTORIAL_COMPLETED',
        metadata: this.metadata.next('tut'),
        levelId: tutorial.levelId,
      };

      const finishedState: TutorialState = {
        ...tutorial,
        isActive: false,
        status: 'COMPLETED',
        completedSteps,
        isCompleted: true,
        highlightedUIControl: null,
        highlightedObjectId: null,
        cameraFocusPosition: null,
        dimUnrelatedUI: false,
        feedbackMessage: null,
        progressRatio: 1,
        canSkip: config.skippable,
      };

      return {
        tutorial: finishedState,
        events: [stepCompletedEvent, tutorialCompletedEvent],
        completedNow: true,
      };
    }

    const nextNumber = (currentStep.stepNumber + 1) as TutorialStepNumber;
    const nextStep = getStepByNumber(config, nextNumber);
    if (!nextStep) {
      return {
        tutorial,
        events: [stepCompletedEvent],
      };
    }

    const nextState = buildStateForStep(
      tutorial.levelId,
      config,
      nextStep,
      completedSteps,
      tutorial.canSkip,
      tutorial.replayEnabled,
    );

    const stepStartedEvent: TutorialStepStartedEvent = {
      type: 'TUTORIAL_STEP_STARTED',
      metadata: this.metadata.next('tut'),
      stepNumber: nextStep.stepNumber,
      stepId: nextStep.id,
    };

    return {
      tutorial: nextState,
      events: [stepCompletedEvent, stepStartedEvent],
      completedNow: false,
    };
  }

  private blockStep(
    tutorial: TutorialState,
    step: TutorialStepDefinition,
  ): TutorialValidationOutput {
    return {
      allowed: false,
      tutorial: {
        ...tutorial,
        feedbackMessage: step.wrongActionHint,
      },
      rejectedReason: 'TUTORIAL_STEP_BLOCKED',
      data: createRejectionData('TUTORIAL_STEP_BLOCKED'),
    };
  }
}
