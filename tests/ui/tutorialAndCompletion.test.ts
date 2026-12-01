import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  bindUIEventSink,
  createGameBridge,
  createUIGameAdapter,
} from '../../src/bridge';
import {
  CHRONO_CORE_MAX_ENERGY,
  DEFAULT_CHARACTER_ID,
  MVP_LEVEL_ID,
  TIMELINE_YEARS,
} from '../../src/shared';
import type {
  GameEnginePort,
  GameSessionState,
  LevelCompletionInfo,
  TutorialState,
  TutorialStepNumber,
} from '../../src/shared';
import {
  BROKEN_BRIDGE_TUTORIAL_STEPS,
  ChronoGuidePanel,
  createInitialWorldProgressBaseline,
  GameHUD,
  LevelCompletionScreen,
} from '../../src/ui';

function buildTutorialState(
  stepNumber: TutorialStepNumber,
  overrides: Partial<TutorialState> = {},
): TutorialState {
  const step = BROKEN_BRIDGE_TUTORIAL_STEPS[stepNumber - 1]!;
  return {
    isActive: true,
    levelId: MVP_LEVEL_ID,
    status: stepNumber === 9 ? 'COMPLETED' : 'IN_PROGRESS',
    currentStepNumber: step.stepNumber,
    currentStepId: step.id,
    totalSteps: 9,
    completedSteps: BROKEN_BRIDGE_TUTORIAL_STEPS.slice(0, stepNumber - 1).map(
      (s) => s.id,
    ),
    isSkipped: false,
    isCompleted: stepNumber === 9,
    highlightedUIControl: step.highlightedUIControl,
    highlightedObjectId: step.highlightedObjectId,
    cameraFocusPosition: step.cameraFocusPosition,
    requiredAction: step.requiredAction,
    expectedEvent: step.expectedEvent,
    dimUnrelatedUI: step.dimUnrelatedUI,
    instructionTitle: step.title,
    instructionMessage: step.message,
    feedbackMessage: null,
    progressRatio: stepNumber / 9,
    canSkip: stepNumber < 9,
    replayEnabled: true,
    ...overrides,
  };
}

function createTutorialSessionState(
  stepNumber: TutorialStepNumber,
  overrides: Partial<GameSessionState> = {},
): GameSessionState {
  const tutorial = buildTutorialState(stepNumber);
  return {
    screen: stepNumber === 9 ? 'COMPLETED' : 'PLAYING',
    timeline: {
      activeEra: stepNumber >= 5 ? 'FUTURE' : 'PAST',
      activeYear: stepNumber >= 5 ? TIMELINE_YEARS.FUTURE : TIMELINE_YEARS.PAST,
      unlockedEras: ['PAST', 'PRESENT', 'FUTURE'],
      switchCount: stepNumber >= 5 ? 1 : 0,
      lastTransition: null,
    },
    chronoCore: {
      currentEnergy: stepNumber >= 4 ? 50 : stepNumber >= 3 ? 75 : 100,
      maxEnergy: CHRONO_CORE_MAX_ENERGY,
      heldCharge:
        stepNumber === 4
          ? {
              essence: 'GROWTH_TIME',
              sourceObjectId: 'mature-tree',
              extractedFromEra: 'PAST',
              extractedAtMs: 50,
            }
          : null,
      maxHeldCharges: 1,
    },
    player: {
      characterId: DEFAULT_CHARACTER_ID,
      position: { x: -4, y: 0, z: 0 },
      rotationY: 0,
      isMoving: false,
      nearbyObjectId: tutorial.highlightedObjectId,
      inspectedObjectId: null,
    },
    level: {
      levelId: MVP_LEVEL_ID,
      levelNumber: 1,
      worldId: 'world-1',
      title: 'The Broken Bridge',
      layout: {
        levelId: MVP_LEVEL_ID,
        playerSpawn: { x: -6, y: 0, z: 0 },
        safeWestBankAnchor: { x: -4, y: 0, z: 0 },
        safeEastBankAnchor: { x: 4, y: 0, z: 0 },
        riverCenterX: 0,
        riverWidth: 4,
        landmarks: [],
      },
      objects: {
        'mature-tree': {
          id: 'mature-tree',
          name: 'Mature Tree',
          type: 'TREE',
          position: { x: -4, y: 0, z: -2 },
          interactionRadius: 3,
          statesByEra: {
            PAST: {
              era: 'PAST',
              stateKey: 'MATURE_TREE',
              description: 'Ancient tree infused with Growth Time.',
              isVisible: true,
              isSolid: true,
              isWalkable: false,
              canExtractTime: true,
              canReceiveTime: false,
              extractableEssence: 'GROWTH_TIME',
              acceptedEssence: null,
            },
            PRESENT: {
              era: 'PRESENT',
              stateKey: 'MATURE_TREE',
              description: 'Aged tree.',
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
              stateKey: 'DEPLETED_TREE',
              description: 'Hollowed trunk.',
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
        'seed-plot': {
          id: 'seed-plot',
          name: 'Dormant Seed',
          type: 'SEED',
          position: { x: -3.5, y: 0, z: 1.5 },
          interactionRadius: 3,
          statesByEra: {
            PAST: {
              era: 'PAST',
              stateKey: 'DORMANT_SEED',
              description: 'Dormant seed by the river.',
              isVisible: true,
              isSolid: false,
              isWalkable: false,
              canExtractTime: false,
              canReceiveTime: true,
              extractableEssence: null,
              acceptedEssence: 'GROWTH_TIME',
            },
            PRESENT: {
              era: 'PRESENT',
              stateKey: 'YOUNG_TREE',
              description: 'Young riverside tree.',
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
              stateKey: 'GIANT_TREE_ROOT_BRIDGE',
              description: 'Massive root bridge spanning the chasm.',
              isVisible: true,
              isSolid: true,
              isWalkable: true,
              canExtractTime: false,
              canReceiveTime: false,
              extractableEssence: null,
              acceptedEssence: null,
            },
          },
        },
        'chrono-anchor': {
          id: 'chrono-anchor',
          name: 'East Bank Chrono Anchor',
          type: 'CHRONO_ANCHOR',
          position: { x: 5, y: 0, z: 0 },
          interactionRadius: 3,
          statesByEra: {
            PAST: {
              era: 'PAST',
              stateKey: 'DORMANT',
              description: 'Dormant anchor stone.',
              isVisible: true,
              isSolid: true,
              isWalkable: false,
              canExtractTime: false,
              canReceiveTime: false,
              extractableEssence: null,
              acceptedEssence: null,
            },
            PRESENT: {
              era: 'PRESENT',
              stateKey: 'DORMANT',
              description: 'Dormant anchor beacon.',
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
              stateKey: 'DORMANT',
              description: 'Chrono Anchor awaiting activation.',
              isVisible: true,
              isSolid: true,
              isWalkable: false,
              canExtractTime: false,
              canReceiveTime: false,
              extractableEssence: null,
              acceptedEssence: null,
              anchorState: 'DORMANT',
            },
          },
        },
      },
      energyWells: [],
      puzzle: {
        puzzleId: 'broken-bridge',
        levelId: MVP_LEVEL_ID,
        status: stepNumber === 9 ? 'SOLVED' : 'IN_PROGRESS',
        objectives: [],
        futureRouteReady: stepNumber >= 6,
        solvedAtMs: stepNumber === 9 ? 1000 : null,
      },
    },
    progress: {
      completedLevelIds: stepNumber === 9 ? [MVP_LEVEL_ID] : [],
      startedAtMs: 0,
      elapsedMs: 42_000,
      totalActionsTaken: 3,
    },
    worldProgress: createInitialWorldProgressBaseline(),
    tutorial,
    selectedEnding: null,
    eventHistory: [],
    completionInfo: null,
    ...overrides,
  };
}

describe('ChronoGuidePanel & 9-Step Tutorial UI', () => {
  it('renders all 9 tutorial steps with exact step counters, titles, highlights, and dimming', () => {
    for (const step of BROKEN_BRIDGE_TUTORIAL_STEPS) {
      const session = createTutorialSessionState(step.stepNumber);
      const html = renderToStaticMarkup(
        React.createElement(GameHUD, { initialState: session }),
      );

      expect(html).toContain(`${step.stepNumber}/9`);
      expect(html).toContain(`Step ${step.stepNumber} of 9`);
      expect(html).toContain(step.title);
      expect(html).toContain(step.message);

      if (step.dimUnrelatedUI) {
        expect(html).toContain('dc-tutorial-dimmed');
      }
      if (step.highlightedUIControl !== 'CONTINUE_TO_LEVEL_2') {
        expect(html).toContain('dc-tutorial-highlight');
      }
    }
  });

  it('displays wrong-action feedback from TutorialState and renders CROSS BRIDGE & Anchor controls', () => {
    const step3WithError = buildTutorialState(3, {
      feedbackMessage: 'Not yet. First, extract time from the Mature Tree.',
    });
    const feedbackHtml = renderToStaticMarkup(
      React.createElement(ChronoGuidePanel, { tutorial: step3WithError }),
    );
    expect(feedbackHtml).toContain('role="alert"');
    expect(feedbackHtml).toContain('Not yet. First, extract time from the Mature Tree.');

    const step7Session = createTutorialSessionState(7);
    const step7Html = renderToStaticMarkup(
      React.createElement(GameHUD, { initialState: step7Session }),
    );
    expect(step7Html).toContain('CROSS BRIDGE');
    expect(step7Html).toContain('dc-cross-bridge-btn');

    const step8Session = createTutorialSessionState(8);
    const step8Html = renderToStaticMarkup(
      React.createElement(GameHUD, { initialState: step8Session }),
    );
    expect(step8Html).toContain('Activate East Bank Chrono Anchor');
    expect(step8Html).toContain('dc-tutorial-highlight');

    const skippedPanel = renderToStaticMarkup(
      React.createElement(ChronoGuidePanel, {
        tutorial: buildTutorialState(3, { isSkipped: true, isActive: false }),
      }),
    );
    expect(skippedPanel).toBe('');
  });

  it('subscribes cleanly to tutorial events via bindUIEventSink and handles Skip / Replay / unavailable bridge', () => {
    const bridge = createGameBridge();
    const unattachedAdapter = createUIGameAdapter(bridge);

    // Bridge unavailable state returns real LOGIC_PORT_UNAVAILABLE errors
    expect(unattachedAdapter.advanceTutorial().ok).toBe(false);
    expect(unattachedAdapter.skipTutorial().ok).toBe(false);
    expect(unattachedAdapter.replayTutorial().ok).toBe(false);

    let state = createTutorialSessionState(1);
    const engineStub: GameEnginePort = {
      getState: () => state,
      startLevel: () => ({ state, events: [] }),
      restartLevel: () => ({ state, events: [] }),
      switchTimeline: () => ({ state, events: [] }),
      executeChronoAction: () => ({ state, events: [] }),
      inspectObject: () => ({ state, events: [] }),
      focusObject: () => ({ state, events: [] }),
      activateAnchor: () => {
        state = createTutorialSessionState(9);
        return {
          state,
          events: [
            {
              type: 'TUTORIAL_COMPLETED',
              metadata: { id: 'ev-tut-done', sequence: 1, timestampMs: 10 },
              levelId: MVP_LEVEL_ID,
            },
          ],
        };
      },
      collectEnergyWell: () => ({ state, events: [] }),
      advanceTutorialStep: () => {
        const nextNum = Math.min(9, state.tutorial!.currentStepNumber + 1) as TutorialStepNumber;
        state = createTutorialSessionState(nextNum);
        return {
          state,
          events: [
            {
              type: 'TUTORIAL_STEP_COMPLETED',
              metadata: { id: 'ev-comp', sequence: 2, timestampMs: 20 },
              stepNumber: 1,
              stepId: 'INTRODUCTION',
            },
            {
              type: 'TUTORIAL_STEP_STARTED',
              metadata: { id: 'ev-start', sequence: 3, timestampMs: 21 },
              stepNumber: nextNum,
              stepId: state.tutorial!.currentStepId,
            },
          ],
        };
      },
      skipTutorial: () => {
        state = {
          ...state,
          tutorial: buildTutorialState(state.tutorial!.currentStepNumber, {
            isActive: false,
            isSkipped: true,
            status: 'SKIPPED',
          }),
        };
        return {
          state,
          events: [
            {
              type: 'TUTORIAL_SKIPPED',
              metadata: { id: 'ev-skip', sequence: 4, timestampMs: 30 },
              skippedAtStepNumber: 2,
            },
          ],
        };
      },
      replayTutorial: () => {
        state = createTutorialSessionState(1);
        return {
          state,
          events: [
            {
              type: 'TUTORIAL_STEP_STARTED',
              metadata: { id: 'ev-replay', sequence: 5, timestampMs: 40 },
              stepNumber: 1,
              stepId: 'INTRODUCTION',
            },
          ],
        };
      },
      selectEnding: () => ({ state, events: [] }),
      updatePlayerState: () => ({ state, events: [] }),
      setPaused: () => ({ state, events: [] }),
      exportSaveData: () => {
        throw new Error('unused');
      },
      loadSaveData: () => ({ state, events: [] }),
    };

    bridge.attachLogic(engineStub);
    const uiAdapter = createUIGameAdapter(bridge);

    const onTutorialStepStarted = vi.fn();
    const onTutorialStepCompleted = vi.fn();
    const onTutorialSkipped = vi.fn();
    const onTutorialCompleted = vi.fn();

    const unsub = bindUIEventSink(bridge, {
      onTutorialStepStarted,
      onTutorialStepCompleted,
      onTutorialSkipped,
      onTutorialCompleted,
    });

    expect(uiAdapter.advanceTutorial().ok).toBe(true);
    expect(onTutorialStepCompleted).toHaveBeenCalledTimes(1);
    expect(onTutorialStepStarted).toHaveBeenCalledTimes(1);

    expect(uiAdapter.skipTutorial().ok).toBe(true);
    expect(onTutorialSkipped).toHaveBeenCalledTimes(1);

    expect(uiAdapter.replayTutorial().ok).toBe(true);
    expect(state.tutorial?.currentStepNumber).toBe(1);

    expect(uiAdapter.activateAnchor('chrono-anchor').ok).toBe(true);
    expect(onTutorialCompleted).toHaveBeenCalledTimes(1);

    unsub();
    onTutorialStepStarted.mockClear();
    uiAdapter.replayTutorial();
    expect(onTutorialStepStarted).not.toHaveBeenCalled();
  });
});

describe('LevelCompletionScreen & Timeline Impact Report', () => {
  it('renders honest unavailable state when completionInfo is missing', () => {
    const html = renderToStaticMarkup(
      React.createElement(LevelCompletionScreen, {
        completionInfo: null,
        onReturnToLevelSelect: () => {},
      }),
    );

    expect(html).toContain('Completion Telemetry Unavailable');
    expect(html).toContain('Return to Level Selection');
  });

  it('renders performance summary, 3 stars, Timeline Impact Report, and respects real Level 2 unlock state', () => {
    const completionInfo: LevelCompletionInfo = {
      levelId: MVP_LEVEL_ID,
      levelTitle: 'The Broken Bridge',
      completedAtMs: 1_700_000_000_000,
      elapsedMs: 95_000,
      energyUsed: 50,
      energyRemaining: 50,
      timelineSwitches: 2,
      totalActions: 4,
      starsEarned: 3,
      impactEntries: [
        {
          era: 'PAST',
          year: 1920,
          headline: 'Dormant Seed Infused',
          beforeState: 'Dormant riverside seed beside collapsed wood bridge',
          afterState: 'Infused sprout carrying Growth Time across centuries',
        },
        {
          era: 'FUTURE',
          year: 2126,
          headline: 'Giant Root Bridge Formed',
          beforeState: 'Impassable chasm over ruined abutments',
          afterState: 'Walkable living root span connecting the East Bank Anchor',
        },
      ],
    };

    const lockedProgress = createInitialWorldProgressBaseline();
    const lockedHtml = renderToStaticMarkup(
      React.createElement(LevelCompletionScreen, {
        completionInfo,
        worldProgress: lockedProgress,
        onReturnToLevelSelect: () => {},
      }),
    );

    expect(lockedHtml).toContain('MISSION COMPLETED — THE BROKEN BRIDGE');
    expect(lockedHtml).toContain('3/3');
    expect(lockedHtml).toContain('50 / 100');
    expect(lockedHtml).toContain('1:35');
    expect(lockedHtml).toContain('Dormant Seed Infused');
    expect(lockedHtml).toContain('Giant Root Bridge Formed');
    expect(lockedHtml).toContain('Next Level Locked');

    const unlockedProgress = createInitialWorldProgressBaseline();
    unlockedProgress.levels['forgotten-gate']!.status = 'UNLOCKED';

    const unlockedHtml = renderToStaticMarkup(
      React.createElement(LevelCompletionScreen, {
        completionInfo,
        worldProgress: unlockedProgress,
        tutorial: buildTutorialState(9),
        onReturnToLevelSelect: () => {},
      }),
    );
    expect(unlockedHtml).toContain('Continue to Level 2');
    expect(unlockedHtml).toContain('dc-tutorial-highlight');
  });
});
