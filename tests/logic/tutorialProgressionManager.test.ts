import { describe, expect, it } from 'vitest';
import {
  BROKEN_BRIDGE_LEVEL,
  BROKEN_BRIDGE_TUTORIAL_CONFIG,
  TutorialProgressionManager,
  createLogicContext,
  createStepClock,
  getRejectionMessage,
} from '../../src/logic';
import type {
  ChronoActionEvent,
  LevelDefinition,
  PuzzleCompletedEvent,
  TimelineChangedEvent,
  TutorialStepId,
} from '../../src/shared';

describe('TutorialProgressionManager (Module 5)', () => {
  it('initializes deeply frozen 9-step config and starts at Step 1 INTRODUCTION', () => {
    expect(Object.isFrozen(BROKEN_BRIDGE_TUTORIAL_CONFIG)).toBe(true);
    expect(Object.isFrozen(BROKEN_BRIDGE_TUTORIAL_CONFIG.steps)).toBe(true);
    expect(BROKEN_BRIDGE_TUTORIAL_CONFIG.steps).toHaveLength(9);

    const context = createLogicContext({ clock: createStepClock(1000, 100) });
    const manager = new TutorialProgressionManager(context, context.metadata);
    const snapshotBefore = JSON.stringify(BROKEN_BRIDGE_TUTORIAL_CONFIG);

    const started = manager.startTutorial(BROKEN_BRIDGE_LEVEL);

    expect(started.tutorial).not.toBeNull();
    expect(started.tutorial).toMatchObject({
      isActive: true,
      levelId: 'broken-bridge',
      status: 'IN_PROGRESS',
      currentStepNumber: 1,
      currentStepId: 'INTRODUCTION',
      totalSteps: 9,
      completedSteps: [],
      isSkipped: false,
      isCompleted: false,
      highlightedUIControl: 'CONTINUE_BUTTON',
      requiredAction: 'CLICK_CONTINUE',
      expectedEvent: 'UI_CONTINUE',
      dimUnrelatedUI: true,
      feedbackMessage: null,
      canSkip: false,
      replayEnabled: false,
    });
    expect(started.tutorial?.progressRatio).toBeCloseTo(1 / 9);
    expect(started.events).toHaveLength(1);
    expect(started.events[0]).toMatchObject({
      type: 'TUTORIAL_STEP_STARTED',
      stepNumber: 1,
      stepId: 'INTRODUCTION',
    });
    expect(JSON.stringify(BROKEN_BRIDGE_TUTORIAL_CONFIG)).toBe(snapshotBefore);
  });

  it('advances strictly through all 9 steps in exact order via manual and event-driven triggers', () => {
    const context = createLogicContext({ clock: createStepClock(1000, 100) });
    const manager = new TutorialProgressionManager(context, context.metadata);
    const config = BROKEN_BRIDGE_LEVEL.tutorial;
    const eastBank = BROKEN_BRIDGE_LEVEL.layout.safeEastBankAnchor;
    const westBank = BROKEN_BRIDGE_LEVEL.layout.safeWestBankAnchor;

    let tut = manager.startTutorial(BROKEN_BRIDGE_LEVEL).tutorial;
    const observedSteps: TutorialStepId[] = [];
    if (tut) {
      observedSteps.push(tut.currentStepId);
    }

    // Step 1 -> Step 2 (UI_CONTINUE)
    const s1 = manager.advanceManualStep(tut, config, westBank, eastBank);
    expect(s1.events.map((e) => e.type)).toEqual([
      'TUTORIAL_STEP_COMPLETED',
      'TUTORIAL_STEP_STARTED',
    ]);
    tut = s1.tutorial;
    if (tut) observedSteps.push(tut.currentStepId);

    // Step 2 -> Step 3 (UI_CONTINUE)
    const s2 = manager.advanceManualStep(tut, config, westBank, eastBank);
    tut = s2.tutorial;
    if (tut) observedSteps.push(tut.currentStepId);

    // Step 3 -> Step 4 (CHRONO_ACTION_EXTRACT)
    const extractEvent: ChronoActionEvent = {
      type: 'CHRONO_ACTION',
      metadata: context.metadata.next('chrono'),
      action: 'EXTRACT_TIME',
      era: 'PAST',
      targetObjectId: 'mature-tree',
      essence: 'GROWTH_TIME',
      energySpent: 25,
      remainingEnergy: 75,
      summary: 'Extracted growth time.',
    };
    const s3 = manager.advanceFromEvents(tut, config, [extractEvent]);
    tut = s3.tutorial;
    if (tut) observedSteps.push(tut.currentStepId);

    // Step 4 -> Step 5 (CHRONO_ACTION_TRANSFER)
    const transferEvent: ChronoActionEvent = {
      type: 'CHRONO_ACTION',
      metadata: context.metadata.next('chrono'),
      action: 'TRANSFER_TIME',
      era: 'PAST',
      targetObjectId: 'seed-plot',
      essence: 'GROWTH_TIME',
      energySpent: 25,
      remainingEnergy: 50,
      summary: 'Transferred growth time.',
    };
    const s4 = manager.advanceFromEvents(tut, config, [transferEvent]);
    tut = s4.tutorial;
    if (tut) observedSteps.push(tut.currentStepId);

    // Step 5: PRESENT observation allowed without advancing
    const presentEvent: TimelineChangedEvent = {
      type: 'TIMELINE_CHANGED',
      metadata: context.metadata.next('timeline'),
      transition: {
        fromEra: 'PAST',
        toEra: 'PRESENT',
        fromYear: 1920,
        toYear: 2026,
        energyCost: 0,
        timestampMs: 1500,
      },
    };
    const s5Present = manager.advanceFromEvents(tut, config, [presentEvent]);
    expect(s5Present.tutorial?.currentStepNumber).toBe(5);
    expect(s5Present.events).toEqual([]);

    // Step 5 -> Step 6 (TIMELINE_CHANGED_FUTURE)
    const futureEvent: TimelineChangedEvent = {
      type: 'TIMELINE_CHANGED',
      metadata: context.metadata.next('timeline'),
      transition: {
        fromEra: 'PRESENT',
        toEra: 'FUTURE',
        fromYear: 2026,
        toYear: 2126,
        energyCost: 0,
        timestampMs: 1600,
      },
    };
    const s5 = manager.advanceFromEvents(s5Present.tutorial, config, [
      futureEvent,
    ]);
    tut = s5.tutorial;
    if (tut) observedSteps.push(tut.currentStepId);

    // Step 6 -> Step 7 (UI_CONTINUE)
    const s6 = manager.advanceManualStep(tut, config, westBank, eastBank);
    tut = s6.tutorial;
    if (tut) observedSteps.push(tut.currentStepId);

    // Step 7 -> Step 8 (GUIDED_MOVEMENT_ARRIVED at { x: 4, y: 0, z: 0 })
    const s7 = manager.advanceManualStep(tut, config, eastBank, eastBank);
    tut = s7.tutorial;
    if (tut) observedSteps.push(tut.currentStepId);

    // Step 8 -> Step 9 (PUZZLE_COMPLETED)
    const puzzleCompletedEvent: PuzzleCompletedEvent = {
      type: 'PUZZLE_COMPLETED',
      metadata: context.metadata.next('puzzle'),
      completion: {
        levelId: 'broken-bridge',
        levelTitle: 'The Broken Bridge',
        completedAtMs: 1900,
        elapsedMs: 900,
        energyUsed: 50,
        energyRemaining: 50,
        timelineSwitches: 2,
        totalActions: 2,
        impactEntries: [],
        starsEarned: 3,
      },
    };
    const s8 = manager.advanceFromEvents(tut, config, [puzzleCompletedEvent]);
    tut = s8.tutorial;
    if (tut) observedSteps.push(tut.currentStepId);

    // Step 9 -> COMPLETED (FINISH_TUTORIAL)
    const s9 = manager.advanceManualStep(tut, config, eastBank, eastBank);
    expect(s9.completedNow).toBe(true);
    expect(s9.tutorial?.status).toBe('COMPLETED');
    expect(s9.tutorial?.isCompleted).toBe(true);
    expect(s9.tutorial?.isActive).toBe(false);
    expect(s9.events.map((e) => e.type)).toEqual([
      'TUTORIAL_STEP_COMPLETED',
      'TUTORIAL_COMPLETED',
    ]);

    expect(observedSteps).toEqual([
      'INTRODUCTION',
      'INTRODUCE_CHRONO_CORE',
      'EXTRACT_TIME',
      'TRANSFER_TIME',
      'TIMELINE_SWITCHING',
      'DISCOVER_RESULT',
      'CROSS_BRIDGE',
      'ACTIVATE_CHRONO_ANCHOR',
      'TUTORIAL_COMPLETION',
    ]);
  });

  it('blocks action-gated steps from manual bypass and blocks Step 7 until East Bank {4, 0, 0} is reached', () => {
    const context = createLogicContext();
    const manager = new TutorialProgressionManager(context, context.metadata);
    const config = BROKEN_BRIDGE_LEVEL.tutorial;
    const westBank = BROKEN_BRIDGE_LEVEL.layout.safeWestBankAnchor;
    const eastBank = BROKEN_BRIDGE_LEVEL.layout.safeEastBankAnchor;

    let tut = manager.startTutorial(BROKEN_BRIDGE_LEVEL).tutorial;
    tut = manager.advanceManualStep(tut, config, westBank, eastBank).tutorial; // Step 2
    tut = manager.advanceManualStep(tut, config, westBank, eastBank).tutorial; // Step 3 (EXTRACT_TIME)

    // Cannot manually bypass Step 3
    const manualBypass = manager.advanceManualStep(
      tut,
      config,
      westBank,
      eastBank,
    );
    expect(manualBypass.rejectedReason).toBe('TUTORIAL_STEP_BLOCKED');
    expect(manualBypass.tutorial?.currentStepNumber).toBe(3);
    expect(manualBypass.tutorial?.feedbackMessage).toBe(
      BROKEN_BRIDGE_TUTORIAL_CONFIG.steps[2]?.wrongActionHint,
    );

    // Clear feedback on valid clear
    const cleared = manager.clearFeedback(manualBypass.tutorial);
    expect(cleared?.feedbackMessage).toBeNull();

    // Advance to Step 7 (CROSS_BRIDGE)
    tut = manager.advanceFromEvents(cleared, config, [
      {
        type: 'CHRONO_ACTION',
        metadata: context.metadata.next('chrono'),
        action: 'EXTRACT_TIME',
        era: 'PAST',
        targetObjectId: 'mature-tree',
        essence: 'GROWTH_TIME',
        energySpent: 25,
        remainingEnergy: 75,
        summary: 'Extract',
      },
    ]).tutorial;
    tut = manager.advanceFromEvents(tut, config, [
      {
        type: 'CHRONO_ACTION',
        metadata: context.metadata.next('chrono'),
        action: 'TRANSFER_TIME',
        era: 'PAST',
        targetObjectId: 'seed-plot',
        essence: 'GROWTH_TIME',
        energySpent: 25,
        remainingEnergy: 50,
        summary: 'Transfer',
      },
    ]).tutorial;
    tut = manager.advanceFromEvents(tut, config, [
      {
        type: 'TIMELINE_CHANGED',
        metadata: context.metadata.next('timeline'),
        transition: {
          fromEra: 'PAST',
          toEra: 'FUTURE',
          fromYear: 1920,
          toYear: 2126,
          energyCost: 0,
          timestampMs: 1200,
        },
      },
    ]).tutorial;
    tut = manager.advanceManualStep(tut, config, westBank, eastBank).tutorial; // Step 7

    // Attempting advanceManualStep while still mid-river ({ x: 0, y: 0, z: 0 }) must be rejected
    const notArrived = manager.advanceManualStep(
      tut,
      config,
      { x: 0, y: 0, z: 0 },
      eastBank,
    );
    expect(notArrived.rejectedReason).toBe('TUTORIAL_STEP_BLOCKED');
    expect(notArrived.tutorial?.currentStepNumber).toBe(7);
    expect(notArrived.events).toEqual([]);
  });

  it('enforces first-time skip restrictions and allows skipping on replay/experienced runs', () => {
    const context = createLogicContext();
    const manager = new TutorialProgressionManager(context, context.metadata);
    const config = BROKEN_BRIDGE_LEVEL.tutorial;

    const firstTime = manager.startTutorial(BROKEN_BRIDGE_LEVEL, {
      tutorialCompleted: false,
      replayEnabled: false,
    }).tutorial;
    expect(firstTime?.canSkip).toBe(false);

    const blockedSkip = manager.skipTutorial(firstTime, config);
    expect(blockedSkip.rejectedReason).toBe('TUTORIAL_NOT_SKIPPABLE');
    expect(blockedSkip.data).toEqual({
      code: 'TUTORIAL_NOT_SKIPPABLE',
      message: getRejectionMessage('TUTORIAL_NOT_SKIPPABLE'),
    });
    expect(blockedSkip.events).toEqual([]);

    const replayRun = manager.startTutorial(BROKEN_BRIDGE_LEVEL, {
      tutorialCompleted: true,
      replayEnabled: true,
    }).tutorial;
    expect(replayRun?.canSkip).toBe(true);

    const skipped = manager.skipTutorial(replayRun, config);
    expect(skipped.rejectedReason).toBeUndefined();
    expect(skipped.tutorial?.isActive).toBe(false);
    expect(skipped.tutorial?.status).toBe('SKIPPED');
    expect(skipped.tutorial?.isSkipped).toBe(true);
    expect(skipped.events).toHaveLength(1);
    expect(skipped.events[0]).toMatchObject({
      type: 'TUTORIAL_SKIPPED',
      skippedAtStepNumber: 1,
    });
  });

  it('returns null tutorial and no events for non-tutorial levels', () => {
    const context = createLogicContext();
    const manager = new TutorialProgressionManager(context, context.metadata);
    const nonTutorialLevel: LevelDefinition = {
      ...BROKEN_BRIDGE_LEVEL,
      id: 'non-tutorial-level',
      tutorial: undefined,
    };

    const result = manager.startTutorial(nonTutorialLevel);
    expect(result.tutorial).toBeNull();
    expect(result.events).toEqual([]);
  });
});
