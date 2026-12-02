/**
 * DEV ONLY: In-memory mock bridge for standalone 3D development and preview.
 * Replaced by the real GameBridge (src/bridge/gameBridge.ts) + Member C's pure logic (src/logic/).
 * Simulates the Level 1 contract only; other levels are explore-only, never production rules.
 */

import type {
  BridgeCommand,
  BridgeCommandResponse,
  BridgeError,
  BridgeErrorListener,
  GameEventListener,
  GameStateListener,
} from '../../bridge';
import type {
  CharacterId,
  ChronoActionFailureReason,
  ChronoActionRequest,
  ChronoActionResult,
  EraObjectState,
  GameEvent,
  GameEventMetadata,
  GameSessionState,
  LevelCompletionInfo,
  SingleWorldProgress,
  TimelineEra,
  TimelineTransition,
  TutorialState,
  TutorialStepDefinition,
  TutorialStepNumber,
  WorldId,
  WorldObject,
  WorldObjectId,
  WorldProgressState,
} from '../../shared';
import {
  CHRONO_CORE_MAX_ENERGY,
  CHRONO_EXTRACT_COST,
  CHRONO_FRAGMENT_IDS,
  CHRONO_MAX_HELD_CHARGES,
  CHRONO_TRANSFER_COST,
  DEFAULT_CHARACTER_ID,
  DEFAULT_TIMELINE_ERA,
  MVP_LEVEL_ID,
  TIMELINE_ERA_ORDER,
  TIMELINE_SWITCH_COST,
  TIMELINE_YEARS,
  TUTORIAL_TOTAL_STEPS,
  WORLD_IDS,
} from '../../shared';
import type { Game3DBridge } from '../bridge';
import { getLevelVisualDef } from '../levels';
import type { LevelVisualDef } from '../levels';
import {
  LEVEL1_PROPOSED_INTERACTION_RADIUS,
  LEVEL1_PROPOSED_LAYOUT,
  LEVEL1_PROPOSED_OBJECT_POSITIONS,
} from '../config/level1Layout';

export type DevMockExtensionHandler = (
  command: BridgeCommand,
  currentState: GameSessionState,
  emit: (event: GameEvent) => void,
  setState: (nextState: GameSessionState) => void,
) => BridgeCommandResponse | null;

export interface DevMockBridgeOptions {
  initialEra?: TimelineEra;
  enableTutorial?: boolean;
  onUnsupportedCommand?: DevMockExtensionHandler;
}

export interface DevMockBridge extends Game3DBridge {
  startLevel(levelId?: string, characterId?: CharacterId): BridgeCommandResponse;
  restartLevel(): BridgeCommandResponse;
}

const TUTORIAL_STEPS: readonly TutorialStepDefinition[] = [
  {
    stepNumber: 1,
    id: 'INTRODUCTION',
    title: 'Welcome, Time Traveler',
    message:
      'Your journey begins here. The bridge ahead has collapsed, and the river blocks your path.',
    highlightedUIControl: 'CONTINUE_BUTTON',
    highlightedObjectId: 'river-bridge',
    cameraFocusPosition: { ...LEVEL1_PROPOSED_OBJECT_POSITIONS['river-bridge'] },
    requiredAction: 'CLICK_CONTINUE',
    expectedEvent: 'UI_CONTINUE',
    dimUnrelatedUI: true,
    wrongActionHint: 'Click Continue to begin the Chrono Guide.',
  },
  {
    stepNumber: 2,
    id: 'INTRODUCE_CHRONO_CORE',
    title: 'The Chrono Core',
    message:
      'This is the Chrono Core. It allows you to extract and transfer time between objects.',
    highlightedUIControl: 'CHRONO_CORE_HUD',
    highlightedObjectId: null,
    cameraFocusPosition: null,
    requiredAction: 'CLICK_CONTINUE',
    expectedEvent: 'UI_CONTINUE',
    dimUnrelatedUI: true,
    wrongActionHint: 'Click Continue to inspect your Chrono Core.',
  },
  {
    stepNumber: 3,
    id: 'EXTRACT_TIME',
    title: 'Extract Time',
    message:
      'Some objects contain stored time. Approach the highlighted tree and press E (Extract Time).',
    highlightedUIControl: 'EXTRACT_BUTTON',
    highlightedObjectId: 'mature-tree',
    cameraFocusPosition: { ...LEVEL1_PROPOSED_OBJECT_POSITIONS['mature-tree'] },
    requiredAction: 'EXTRACT_TIME',
    expectedEvent: 'CHRONO_ACTION_EXTRACT',
    dimUnrelatedUI: true,
    wrongActionHint: 'Extract Growth Time from the Mature Tree first.',
  },
  {
    stepNumber: 4,
    id: 'TRANSFER_TIME',
    title: 'Transfer Time',
    message: 'Now transfer the collected time to the riverbank seed (press F).',
    highlightedUIControl: 'TRANSFER_BUTTON',
    highlightedObjectId: 'seed-plot',
    cameraFocusPosition: { ...LEVEL1_PROPOSED_OBJECT_POSITIONS['seed-plot'] },
    requiredAction: 'TRANSFER_TIME',
    expectedEvent: 'CHRONO_ACTION_TRANSFER',
    dimUnrelatedUI: true,
    wrongActionHint: 'Transfer your held Growth Time into the Seed Plot.',
  },
  {
    stepNumber: 5,
    id: 'TIMELINE_SWITCHING',
    title: 'Switch Timeline',
    message: 'Your actions can change the future. Switch to FUTURE (2126).',
    highlightedUIControl: 'TIMELINE_FUTURE',
    highlightedObjectId: null,
    cameraFocusPosition: null,
    requiredAction: 'SWITCH_TIMELINE',
    expectedEvent: 'TIMELINE_CHANGED_FUTURE',
    dimUnrelatedUI: true,
    wrongActionHint: 'Switch timelines to FUTURE (2126).',
  },
  {
    stepNumber: 6,
    id: 'DISCOVER_RESULT',
    title: 'Discover the Result',
    message:
      'Look what you have created! Your action in the past has grown a giant root bridge.',
    highlightedUIControl: 'CONTINUE_BUTTON',
    highlightedObjectId: 'river-bridge',
    cameraFocusPosition: { ...LEVEL1_PROPOSED_OBJECT_POSITIONS['river-bridge'] },
    requiredAction: 'CLICK_CONTINUE',
    expectedEvent: 'UI_CONTINUE',
    dimUnrelatedUI: true,
    wrongActionHint: 'Click Continue once you have observed the root bridge.',
  },
  {
    stepNumber: 7,
    id: 'CROSS_BRIDGE',
    title: 'Cross the Bridge',
    message: 'The path is ready. Follow the roots across the river.',
    highlightedUIControl: 'CROSS_BRIDGE_BUTTON',
    highlightedObjectId: 'river-bridge',
    cameraFocusPosition: { ...LEVEL1_PROPOSED_OBJECT_POSITIONS['river-bridge'] },
    requiredAction: 'CROSS_BRIDGE',
    expectedEvent: 'GUIDED_MOVEMENT_ARRIVED',
    dimUnrelatedUI: true,
    wrongActionHint: 'Cross the giant root bridge to reach the East Bank.',
  },
  {
    stepNumber: 8,
    id: 'ACTIVATE_CHRONO_ANCHOR',
    title: 'Activate Chrono Anchor',
    message:
      'Every journey through time leaves an impact. Activate the Chrono Anchor to complete your mission.',
    highlightedUIControl: 'ACTIVATE_ANCHOR_BUTTON',
    highlightedObjectId: 'chrono-anchor',
    cameraFocusPosition: { ...LEVEL1_PROPOSED_OBJECT_POSITIONS['chrono-anchor'] },
    requiredAction: 'ACTIVATE_ANCHOR',
    expectedEvent: 'PUZZLE_COMPLETED',
    dimUnrelatedUI: true,
    wrongActionHint: 'Activate the Chrono Anchor on the East Bank.',
  },
  {
    stepNumber: 9,
    id: 'TUTORIAL_COMPLETION',
    title: 'Mission Completed',
    message: 'The Broken Bridge is restored. Level 2 is now unlocked.',
    highlightedUIControl: 'CONTINUE_TO_LEVEL_2',
    highlightedObjectId: null,
    cameraFocusPosition: null,
    requiredAction: 'FINISH_TUTORIAL',
    expectedEvent: 'UI_CONTINUE',
    dimUnrelatedUI: false,
    wrongActionHint: 'Tutorial complete.',
  },
];

function buildTutorialState(
  stepNumber: TutorialStepNumber,
  feedbackMessage: string | null = null,
): TutorialState {
  const step = TUTORIAL_STEPS[stepNumber - 1] ?? TUTORIAL_STEPS[0]!;
  const completedSteps = TUTORIAL_STEPS.slice(0, stepNumber - 1).map((s) => s.id);
  const isFinal = stepNumber === 9;

  return {
    isActive: !isFinal,
    levelId: MVP_LEVEL_ID,
    status: isFinal ? 'COMPLETED' : 'IN_PROGRESS',
    currentStepNumber: step.stepNumber,
    currentStepId: step.id,
    totalSteps: TUTORIAL_TOTAL_STEPS,
    completedSteps,
    isSkipped: false,
    isCompleted: isFinal,
    highlightedUIControl: step.highlightedUIControl,
    highlightedObjectId: step.highlightedObjectId,
    cameraFocusPosition: step.cameraFocusPosition
      ? { ...step.cameraFocusPosition }
      : null,
    requiredAction: step.requiredAction,
    expectedEvent: step.expectedEvent,
    dimUnrelatedUI: step.dimUnrelatedUI,
    instructionTitle: step.title,
    instructionMessage: step.message,
    feedbackMessage,
    progressRatio: step.stepNumber / TUTORIAL_TOTAL_STEPS,
    canSkip: true,
    replayEnabled: true,
  };
}

function createLevel1Objects(): Record<WorldObjectId, WorldObject> {
  return {
    'mature-tree': {
      id: 'mature-tree',
      name: 'Ancient Mature Tree',
      type: 'TREE',
      position: { ...LEVEL1_PROPOSED_OBJECT_POSITIONS['mature-tree'] },
      interactionRadius: LEVEL1_PROPOSED_INTERACTION_RADIUS,
      statesByEra: {
        PAST: {
          era: 'PAST',
          stateKey: 'MATURE_TREE',
          description: 'A thriving ancient tree brimming with stored growth time.',
          isVisible: true,
          isSolid: true,
          isWalkable: false,
          canExtractTime: true,
          canReceiveTime: false,
          extractableEssence: 'GROWTH_TIME',
          acceptedEssence: null,
          treeGrowthState: 'MATURE_TREE',
        },
        PRESENT: {
          era: 'PRESENT',
          stateKey: 'MATURE_TREE',
          description: 'An aged woodland tree standing beside the West Bank.',
          isVisible: true,
          isSolid: true,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          treeGrowthState: 'MATURE_TREE',
        },
        FUTURE: {
          era: 'FUTURE',
          stateKey: 'DEPLETED_TREE',
          description: 'A weathered hollow trunk from centuries long past.',
          isVisible: true,
          isSolid: true,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          treeGrowthState: 'DEPLETED_TREE',
        },
      },
    },
    'seed-plot': {
      id: 'seed-plot',
      name: 'Riverbank Seed Plot',
      type: 'SEED',
      position: { ...LEVEL1_PROPOSED_OBJECT_POSITIONS['seed-plot'] },
      interactionRadius: LEVEL1_PROPOSED_INTERACTION_RADIUS,
      statesByEra: {
        PAST: {
          era: 'PAST',
          stateKey: 'DORMANT_SEED',
          description: 'A dormant riverbank seed awaiting temporal growth energy.',
          isVisible: true,
          isSolid: false,
          isWalkable: true,
          canExtractTime: false,
          canReceiveTime: true,
          extractableEssence: null,
          acceptedEssence: 'GROWTH_TIME',
          treeGrowthState: 'DORMANT_SEED',
        },
        PRESENT: {
          era: 'PRESENT',
          stateKey: 'DORMANT_SEED',
          description: 'Barren soil where no tree took root.',
          isVisible: true,
          isSolid: false,
          isWalkable: true,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          treeGrowthState: 'DORMANT_SEED',
        },
        FUTURE: {
          era: 'FUTURE',
          stateKey: 'DORMANT_SEED',
          description: 'Withered riverbank earth overlooking the ruined chasm.',
          isVisible: true,
          isSolid: false,
          isWalkable: true,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          treeGrowthState: 'DORMANT_SEED',
        },
      },
    },
    'river-bridge': {
      id: 'river-bridge',
      name: 'Broken River Bridge',
      type: 'BRIDGE',
      position: { ...LEVEL1_PROPOSED_OBJECT_POSITIONS['river-bridge'] },
      interactionRadius: LEVEL1_PROPOSED_INTERACTION_RADIUS,
      statesByEra: {
        PAST: {
          era: 'PAST',
          stateKey: 'BROKEN_WOODEN',
          description: 'A collapsed wooden bridge spanning the river chasm.',
          isVisible: true,
          isSolid: false,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          bridgeState: 'BROKEN_WOODEN',
        },
        PRESENT: {
          era: 'PRESENT',
          stateKey: 'PARTIALLY_DAMAGED',
          description: 'A partially damaged modern span that cannot support crossing.',
          isVisible: true,
          isSolid: false,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          bridgeState: 'PARTIALLY_DAMAGED',
        },
        FUTURE: {
          era: 'FUTURE',
          stateKey: 'RUINED_CROSSING',
          description: 'Shattered stone abutments over a deep overgrown river.',
          isVisible: true,
          isSolid: false,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          bridgeState: 'RUINED_CROSSING',
        },
      },
    },
    'chrono-anchor': {
      id: 'chrono-anchor',
      name: 'East Bank Chrono Anchor',
      type: 'CHRONO_ANCHOR',
      position: { ...LEVEL1_PROPOSED_OBJECT_POSITIONS['chrono-anchor'] },
      interactionRadius: LEVEL1_PROPOSED_INTERACTION_RADIUS,
      statesByEra: {
        PAST: {
          era: 'PAST',
          stateKey: 'DORMANT',
          description: 'An unpowered temporal anchor on the East Bank.',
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
          description: 'A weathered temporal anchor awaiting alignment in 2126.',
          isVisible: true,
          isSolid: true,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          anchorState: 'DORMANT',
        },
        FUTURE: {
          era: 'FUTURE',
          stateKey: 'ACTIVE',
          description: 'A resonating Chrono Anchor ready for activation in 2126.',
          isVisible: true,
          isSolid: true,
          isWalkable: false,
          canExtractTime: false,
          canReceiveTime: false,
          extractableEssence: null,
          acceptedEssence: null,
          anchorState: 'ACTIVE',
        },
      },
    },
  };
}

function createExploreLevelObjects(
  visualDef: LevelVisualDef,
): Record<WorldObjectId, WorldObject> {
  const objects: Record<WorldObjectId, WorldObject> = {};
  for (const visualObject of visualDef.objects) {
    const makeEraState = (era: TimelineEra): EraObjectState => ({
      era,
      stateKey: `PROPOSED_${era}`,
      description: `${visualDef.status} visual object; puzzle rules are not simulated.`,
      isVisible: true,
      isSolid:
        visualObject.type !== 'RIVER' && visualObject.type !== 'PLATFORM',
      isWalkable: visualObject.type === 'PLATFORM',
      canExtractTime: false,
      canReceiveTime: false,
      extractableEssence: null,
      acceptedEssence: null,
    });
    const name = visualObject.id
      .split('-')
      .map((word) => `${word[0]?.toUpperCase() ?? ''}${word.slice(1)}`)
      .join(' ');
    objects[visualObject.id] = {
      id: visualObject.id,
      name,
      type: visualObject.type,
      position: { ...visualObject.position },
      interactionRadius: LEVEL1_PROPOSED_INTERACTION_RADIUS,
      statesByEra: {
        PAST: makeEraState('PAST'),
        PRESENT: makeEraState('PRESENT'),
        FUTURE: makeEraState('FUTURE'),
      },
    };
  }
  return objects;
}

function createInitialWorldProgress(): WorldProgressState {
  const worlds = WORLD_IDS.reduce(
    (acc, worldId, index) => {
      const worldNumber = (index + 1) as 1 | 2 | 3 | 4 | 5;
      acc[worldId] = {
        worldId,
        worldNumber,
        status: index === 0 ? 'UNLOCKED' : 'LOCKED',
        unlockedLevelIds: index === 0 ? [MVP_LEVEL_ID] : [],
        completedLevelIds: [],
        completedLevelCount: 0,
        totalLevels: 5,
        completionPercentage: 0,
        starsEarned: 0,
        maxStars: 15,
        chronoFragmentCollected: false,
        chronoFragmentId: CHRONO_FRAGMENT_IDS[index]!,
      };
      return acc;
    },
    {} as Record<WorldId, SingleWorldProgress>,
  );

  return {
    currentWorldId: 'world-1',
    currentLevelId: MVP_LEVEL_ID,
    unlockedWorldIds: ['world-1'],
    completedWorldIds: [],
    collectedFragments: [],
    worlds,
    levels: {
      [MVP_LEVEL_ID]: {
        levelId: MVP_LEVEL_ID,
        levelNumber: 1,
        worldId: 'world-1',
        status: 'UNLOCKED',
        stars: 0,
        bestRemainingEnergy: null,
        actionsTaken: null,
        bestCompletionMs: null,
        objectivesCompleted: 0,
        totalObjectives: 3,
        collectiblesFound: [],
        completedAtMs: null,
      },
    },
    totalCompletedLevels: 0,
    overallCompletionPercentage: 0,
  };
}

function createInitialSessionState(
  levelId: string = MVP_LEVEL_ID,
  characterId: CharacterId = DEFAULT_CHARACTER_ID,
  initialEra: TimelineEra = DEFAULT_TIMELINE_ERA,
  enableTutorial = false,
): GameSessionState {
  const now = Date.now();
  const visualDef = getLevelVisualDef(levelId);
  const isBrokenBridge = visualDef.id === MVP_LEVEL_ID;
  const resolvedLevelId = visualDef.id;
  const layout = isBrokenBridge
    ? {
        ...LEVEL1_PROPOSED_LAYOUT,
        playerSpawn: { ...LEVEL1_PROPOSED_LAYOUT.playerSpawn },
        safeWestBankAnchor: { ...LEVEL1_PROPOSED_LAYOUT.safeWestBankAnchor },
        safeEastBankAnchor: { ...LEVEL1_PROPOSED_LAYOUT.safeEastBankAnchor },
        landmarks: LEVEL1_PROPOSED_LAYOUT.landmarks.map((landmark) => ({
          ...landmark,
          position: { ...landmark.position },
        })),
      }
    : {
        levelId: resolvedLevelId,
        playerSpawn: { ...visualDef.spawn },
        safeWestBankAnchor: {
          x: visualDef.bounds.minX + 3,
          y: visualDef.spawn.y,
          z: visualDef.spawn.z,
        },
        safeEastBankAnchor: {
          x: visualDef.bounds.maxX - 3,
          y: visualDef.spawn.y,
          z: visualDef.spawn.z,
        },
        riverCenterX: 0,
        riverWidth: 0,
        landmarks: [],
      };
  return {
    screen: 'PLAYING',
    timeline: {
      activeEra: initialEra,
      activeYear: TIMELINE_YEARS[initialEra],
      unlockedEras: [...TIMELINE_ERA_ORDER],
      switchCount: 0,
      lastTransition: null,
    },
    chronoCore: {
      currentEnergy: CHRONO_CORE_MAX_ENERGY,
      maxEnergy: CHRONO_CORE_MAX_ENERGY,
      heldCharge: null,
      maxHeldCharges: CHRONO_MAX_HELD_CHARGES,
    },
    player: {
      characterId,
      position: { ...visualDef.spawn },
      rotationY: 0,
      isMoving: false,
      nearbyObjectId: null,
      inspectedObjectId: null,
    },
    level: {
      levelId: resolvedLevelId,
      levelNumber: visualDef.levelNumber,
      worldId: visualDef.worldId,
      title: visualDef.title,
      layout,
      objects: isBrokenBridge
        ? createLevel1Objects()
        : createExploreLevelObjects(visualDef),
      energyWells: [],
      puzzle: {
        puzzleId: `puzzle-${resolvedLevelId}`,
        levelId: resolvedLevelId,
        status: 'IN_PROGRESS',
        objectives: isBrokenBridge
          ? [
          {
            id: 'extract-mature-tree',
            description: 'Extract Growth Time from the Mature Tree in 1920.',
            targetEra: 'PAST',
            targetObjectId: 'mature-tree',
            completed: false,
            orderIndex: 1,
          },
          {
            id: 'infuse-seed-plot',
            description: 'Transfer Growth Time to the Seed Plot in 1920.',
            targetEra: 'PAST',
            targetObjectId: 'seed-plot',
            completed: false,
            orderIndex: 2,
          },
          {
            id: 'activate-chrono-anchor',
            description: 'Cross the bridge and activate the Chrono Anchor in 2126.',
            targetEra: 'FUTURE',
            targetObjectId: 'chrono-anchor',
            completed: false,
            orderIndex: 3,
          },
          ]
          : [],
        futureRouteReady: false,
        solvedAtMs: null,
      },
    },
    progress: {
      completedLevelIds: [],
      startedAtMs: now,
      elapsedMs: 0,
      totalActionsTaken: 0,
    },
    worldProgress: createInitialWorldProgress(),
    tutorial: enableTutorial && isBrokenBridge ? buildTutorialState(1) : null,
    selectedEnding: null,
    eventHistory: [],
    completionInfo: null,
  };
}

/**
 * Creates a standalone DEV-ONLY mock implementation; only Level 1 puzzle rules are simulated.
 * Defaults to free-play mode (`tutorial: null`); pass `{ enableTutorial: true }` or
 * dispatch `REPLAY_TUTORIAL` to test the strict 9-step Chrono Guide flow.
 */
export function createDevMockBridge(options: DevMockBridgeOptions = {}): DevMockBridge {
  const initialEra = options.initialEra ?? DEFAULT_TIMELINE_ERA;
  const initialTutorial = options.enableTutorial ?? false;
  let state: GameSessionState = createInitialSessionState(
    MVP_LEVEL_ID,
    DEFAULT_CHARACTER_ID,
    initialEra,
    initialTutorial,
  );
  let sequence = 0;

  const stateListeners = new Set<GameStateListener>();
  const eventListeners = new Set<GameEventListener>();
  const errorListeners = new Set<BridgeErrorListener>();

  const nextMetadata = (): GameEventMetadata => {
    sequence += 1;
    return {
      id: `dev-evt-${sequence}`,
      sequence,
      timestampMs: Date.now(),
    };
  };

  const notifyState = (nextState: GameSessionState): void => {
    state = nextState;
    for (const listener of stateListeners) {
      listener(state);
    }
  };

  const commitWithEvents = (
    nextState: GameSessionState,
    events: readonly GameEvent[],
  ): void => {
    state = {
      ...nextState,
      eventHistory: [...nextState.eventHistory, ...events],
    };
    for (const listener of stateListeners) {
      listener(state);
    }
    for (const event of events) {
      for (const listener of eventListeners) {
        listener(event, state);
      }
    }
  };

  const rejectCommand = <TData = unknown>(
    commandType: BridgeCommand['type'],
    message: string,
    updateFeedback = false,
  ): BridgeCommandResponse<TData> => {
    if (updateFeedback && state.tutorial?.isActive) {
      notifyState({
        ...state,
        tutorial: {
          ...state.tutorial,
          feedbackMessage: message,
        },
      });
    }
    const error: BridgeError = {
      code: 'ACTION_REJECTED',
      message,
      commandType,
    };
    for (const listener of errorListeners) {
      listener(error);
    }
    return {
      ok: false,
      commandType,
      error,
      state,
    };
  };

  const okResponse = <TData = unknown>(
    commandType: BridgeCommand['type'],
    emittedEvents: readonly GameEvent[] = [],
    data?: TData,
  ): BridgeCommandResponse<TData> => ({
    ok: true,
    commandType,
    state,
    emittedEvents,
    data,
  });

  const advanceTutorialFromStep = (
    current: TutorialState,
    completedStepNumber: TutorialStepNumber,
    nextStepNumber: TutorialStepNumber,
    eventsOut: GameEvent[],
  ): TutorialState => {
    const completedStep = TUTORIAL_STEPS[completedStepNumber - 1]!;
    eventsOut.push({
      type: 'TUTORIAL_STEP_COMPLETED',
      metadata: nextMetadata(),
      stepNumber: completedStepNumber,
      stepId: completedStep.id,
    });
    const nextTut = buildTutorialState(nextStepNumber);
    eventsOut.push({
      type: 'TUTORIAL_STEP_STARTED',
      metadata: nextMetadata(),
      stepNumber: nextTut.currentStepNumber,
      stepId: nextTut.currentStepId,
    });
    if (nextStepNumber === 9) {
      eventsOut.push({
        type: 'TUTORIAL_COMPLETED',
        metadata: nextMetadata(),
        levelId: current.levelId,
      });
    }
    return nextTut;
  };

  const handleChronoAction = (
    request: ChronoActionRequest,
  ): BridgeCommandResponse<ChronoActionResult> => {
    const commandType = request.action;
    const obj = state.level.objects[request.targetObjectId];
    if (!obj) {
      const failure: ChronoActionResult = {
        success: false,
        action: request.action,
        targetObjectId: request.targetObjectId,
        era: request.era,
        reason: 'OBJECT_NOT_FOUND',
        message: 'Target object was not found in this level.',
      };
      return {
        ...rejectCommand<ChronoActionResult>(commandType, failure.message),
        data: failure,
      } as BridgeCommandResponse<ChronoActionResult>;
    }

    if (request.era !== state.timeline.activeEra) {
      const failure: ChronoActionResult = {
        success: false,
        action: request.action,
        targetObjectId: request.targetObjectId,
        era: request.era,
        reason: 'WRONG_TIMELINE',
        message: 'Action era does not match active timeline.',
      };
      return {
        ...rejectCommand<ChronoActionResult>(commandType, failure.message),
      };
    }

    const distanceToObject = Math.hypot(
      state.player.position.x - obj.position.x,
      state.player.position.z - obj.position.z,
    );
    if (distanceToObject > LEVEL1_PROPOSED_INTERACTION_RADIUS) {
      return rejectCommand(
        commandType,
        `Move within ${LEVEL1_PROPOSED_INTERACTION_RADIUS} units of ${obj.name}.`,
      );
    }

    // Tutorial step guard
    if (state.tutorial?.isActive) {
      const tut = state.tutorial;
      const expectedStepAction =
        request.action === 'EXTRACT_TIME' ? 'EXTRACT_TIME' : 'TRANSFER_TIME';
      if (
        tut.requiredAction !== expectedStepAction ||
        (tut.highlightedObjectId && tut.highlightedObjectId !== request.targetObjectId)
      ) {
        const stepDef = TUTORIAL_STEPS[tut.currentStepNumber - 1]!;
        return rejectCommand(commandType, stepDef.wrongActionHint, true);
      }
    }

    const eraState = obj.statesByEra[request.era];
    const failWithReason = (
      reason: ChronoActionFailureReason,
      message: string,
    ): BridgeCommandResponse<ChronoActionResult> => {
      void reason;
      return rejectCommand<ChronoActionResult>(commandType, message);
    };

    if (request.action === 'EXTRACT_TIME') {
      if (state.chronoCore.heldCharge !== null) {
        return failWithReason(
          'CHARGE_SLOT_FULL',
          'Chrono Core already holds a time charge. Transfer it first.',
        );
      }
      if (state.chronoCore.currentEnergy < CHRONO_EXTRACT_COST) {
        return failWithReason('INSUFFICIENT_ENERGY', 'Insufficient Chrono Energy.');
      }
      if (!eraState.canExtractTime || !eraState.extractableEssence) {
        return failWithReason(
          'OBJECT_NOT_ELIGIBLE',
          `${obj.name} has no extractable time in ${request.era}.`,
        );
      }

      const essence = eraState.extractableEssence;
      const nextEnergy = state.chronoCore.currentEnergy - CHRONO_EXTRACT_COST;
      const nextPastState: EraObjectState = {
        ...eraState,
        stateKey: 'DEPLETED_TREE',
        description: 'A depleted ancient tree whose growth time was extracted.',
        canExtractTime: false,
        extractableEssence: null,
        treeGrowthState: 'DEPLETED_TREE',
      };
      const nextPresentState: EraObjectState = {
        ...obj.statesByEra.PRESENT,
        stateKey: 'DEPLETED_TREE',
        description: 'A withered trunk left behind after time extraction.',
        treeGrowthState: 'DEPLETED_TREE',
      };

      const nextObj: WorldObject = {
        ...obj,
        statesByEra: {
          ...obj.statesByEra,
          [request.era]: nextPastState,
          PRESENT: nextPresentState,
        },
      };

      const events: GameEvent[] = [
        {
          type: 'OBJECT_STATE_CHANGED',
          metadata: nextMetadata(),
          objectId: obj.id,
          era: request.era,
          previousStateKey: eraState.stateKey,
          nextState: nextPastState,
          causedByAction: true,
        },
        {
          type: 'CHRONO_ACTION',
          metadata: nextMetadata(),
          action: 'EXTRACT_TIME',
          era: request.era,
          targetObjectId: obj.id,
          essence,
          energySpent: CHRONO_EXTRACT_COST,
          remainingEnergy: nextEnergy,
          summary: `Extracted ${essence} from ${obj.name} in ${TIMELINE_YEARS[request.era]}.`,
        },
      ];

      let nextTutorial = state.tutorial;
      if (nextTutorial?.isActive && nextTutorial.currentStepId === 'EXTRACT_TIME') {
        nextTutorial = advanceTutorialFromStep(nextTutorial, 3, 4, events);
      }

      const nextState: GameSessionState = {
        ...state,
        chronoCore: {
          ...state.chronoCore,
          currentEnergy: nextEnergy,
          heldCharge: {
            essence,
            sourceObjectId: obj.id,
            extractedFromEra: request.era,
            extractedAtMs: Date.now(),
          },
        },
        level: {
          ...state.level,
          objects: {
            ...state.level.objects,
            [obj.id]: nextObj,
          },
          puzzle: {
            ...state.level.puzzle,
            objectives: state.level.puzzle.objectives.map((o) =>
              o.id === 'extract-mature-tree' ? { ...o, completed: true } : o,
            ),
          },
        },
        progress: {
          ...state.progress,
          totalActionsTaken: state.progress.totalActionsTaken + 1,
        },
        tutorial: nextTutorial,
      };

      const resultData: ChronoActionResult = {
        success: true,
        action: 'EXTRACT_TIME',
        targetObjectId: obj.id,
        era: request.era,
        energySpent: CHRONO_EXTRACT_COST,
        remainingEnergy: nextEnergy,
        transferredEssence: essence,
        message: 'Extracted Growth Time.',
      };

      commitWithEvents(nextState, events);
      return okResponse(commandType, events, resultData);
    }

    // TRANSFER_TIME
    if (!state.chronoCore.heldCharge) {
      return failWithReason(
        'NO_HELD_CHARGE',
        'No held time charge. Extract time first.',
      );
    }
    if (state.chronoCore.currentEnergy < CHRONO_TRANSFER_COST) {
      return failWithReason('INSUFFICIENT_ENERGY', 'Insufficient Chrono Energy.');
    }
    if (!eraState.canReceiveTime || !eraState.acceptedEssence) {
      return failWithReason(
        'OBJECT_NOT_ELIGIBLE',
        `${obj.name} cannot receive time in ${request.era}.`,
      );
    }
    if (state.chronoCore.heldCharge.essence !== eraState.acceptedEssence) {
      return failWithReason('INCOMPATIBLE_ESSENCE', 'Held time essence is incompatible.');
    }

    const essence = state.chronoCore.heldCharge.essence;
    const nextEnergy = state.chronoCore.currentEnergy - CHRONO_TRANSFER_COST;

    const infusedPastState: EraObjectState = {
      ...eraState,
      stateKey: 'INFUSED_SPROUT',
      description: 'An energized sprout pulsing with extracted growth time.',
      canReceiveTime: false,
      acceptedEssence: null,
      treeGrowthState: 'INFUSED_SPROUT',
    };
    const youngPresentState: EraObjectState = {
      ...obj.statesByEra.PRESENT,
      stateKey: 'YOUNG_TREE',
      description: 'A sturdy young tree thriving on the West Bank in 2026.',
      isSolid: true,
      isWalkable: false,
      treeGrowthState: 'YOUNG_TREE',
    };
    const giantFutureState: EraObjectState = {
      ...obj.statesByEra.FUTURE,
      stateKey: 'GIANT_TREE_ROOT_BRIDGE',
      description: 'A towering ancient tree whose roots stretch across the river.',
      isSolid: false,
      isWalkable: true,
      treeGrowthState: 'GIANT_TREE_ROOT_BRIDGE',
    };

    const updatedSeedObj: WorldObject = {
      ...obj,
      statesByEra: {
        PAST: infusedPastState,
        PRESENT: youngPresentState,
        FUTURE: giantFutureState,
      },
    };

    const bridgeObj = state.level.objects['river-bridge'];
    const nextObjects: Record<WorldObjectId, WorldObject> = {
      ...state.level.objects,
      [obj.id]: updatedSeedObj,
    };

    const events: GameEvent[] = [
      {
        type: 'OBJECT_STATE_CHANGED',
        metadata: nextMetadata(),
        objectId: obj.id,
        era: request.era,
        previousStateKey: eraState.stateKey,
        nextState: infusedPastState,
        causedByAction: true,
      },
    ];

    if (bridgeObj) {
      const prevFutureBridge = bridgeObj.statesByEra.FUTURE;
      const nextFutureBridge: EraObjectState = {
        ...prevFutureBridge,
        stateKey: 'TRAVERSABLE_ROOTS',
        description: 'Massive living roots form a solid crossing over the river.',
        isVisible: true,
        isSolid: false,
        isWalkable: true,
        bridgeState: 'TRAVERSABLE_ROOTS',
      };
      nextObjects['river-bridge'] = {
        ...bridgeObj,
        statesByEra: {
          ...bridgeObj.statesByEra,
          FUTURE: nextFutureBridge,
        },
      };
      events.push({
        type: 'OBJECT_STATE_CHANGED',
        metadata: nextMetadata(),
        objectId: 'river-bridge',
        era: 'FUTURE',
        previousStateKey: prevFutureBridge.stateKey,
        nextState: nextFutureBridge,
        causedByAction: true,
      });
    }

    events.push({
      type: 'CHRONO_ACTION',
      metadata: nextMetadata(),
      action: 'TRANSFER_TIME',
      era: request.era,
      targetObjectId: obj.id,
      essence,
      energySpent: CHRONO_TRANSFER_COST,
      remainingEnergy: nextEnergy,
      summary: `Transferred ${essence} to ${obj.name} in ${TIMELINE_YEARS[request.era]}.`,
    });

    let nextTutorial = state.tutorial;
    if (nextTutorial?.isActive && nextTutorial.currentStepId === 'TRANSFER_TIME') {
      nextTutorial = advanceTutorialFromStep(nextTutorial, 4, 5, events);
    }

    const nextState: GameSessionState = {
      ...state,
      chronoCore: {
        ...state.chronoCore,
        currentEnergy: nextEnergy,
        heldCharge: null,
      },
      level: {
        ...state.level,
        objects: nextObjects,
        puzzle: {
          ...state.level.puzzle,
          futureRouteReady: true,
          objectives: state.level.puzzle.objectives.map((o) =>
            o.id === 'infuse-seed-plot' ? { ...o, completed: true } : o,
          ),
        },
      },
      progress: {
        ...state.progress,
        totalActionsTaken: state.progress.totalActionsTaken + 1,
      },
      tutorial: nextTutorial,
    };

    const resultData: ChronoActionResult = {
      success: true,
      action: 'TRANSFER_TIME',
      targetObjectId: obj.id,
      era: request.era,
      energySpent: CHRONO_TRANSFER_COST,
      remainingEnergy: nextEnergy,
      transferredEssence: essence,
      message: 'Transferred Growth Time into Seed Plot.',
    };

    commitWithEvents(nextState, events);
    return okResponse(commandType, events, resultData);
  };

  const dispatchCommand = (command: BridgeCommand): BridgeCommandResponse => {
    switch (command.type) {
      case 'START_LEVEL': {
        const nextState = createInitialSessionState(
          command.levelId,
          command.characterId ?? DEFAULT_CHARACTER_ID,
          initialEra,
          initialTutorial,
        );
        notifyState(nextState);
        return okResponse(command.type);
      }
      case 'RESTART_LEVEL': {
        const nextState = createInitialSessionState(
          state.level.levelId,
          state.player.characterId,
          initialEra,
          Boolean(state.tutorial),
        );
        notifyState(nextState);
        return okResponse(command.type);
      }
      case 'SWITCH_TIMELINE': {
        if (command.targetEra === state.timeline.activeEra) {
          return okResponse(command.type);
        }
        if (state.tutorial?.isActive) {
          const tut = state.tutorial;
          if (tut.requiredAction !== 'SWITCH_TIMELINE' || command.targetEra !== 'FUTURE') {
            const stepDef = TUTORIAL_STEPS[tut.currentStepNumber - 1]!;
            return rejectCommand(command.type, stepDef.wrongActionHint, true);
          }
        }

        const fromEra = state.timeline.activeEra;
        const toEra = command.targetEra;
        const transition: TimelineTransition = {
          fromEra,
          toEra,
          fromYear: TIMELINE_YEARS[fromEra],
          toYear: TIMELINE_YEARS[toEra],
          energyCost: TIMELINE_SWITCH_COST,
          timestampMs: Date.now(),
        };
        const events: GameEvent[] = [
          {
            type: 'TIMELINE_CHANGED',
            metadata: nextMetadata(),
            transition,
          },
        ];

        let nextTutorial = state.tutorial;
        if (
          nextTutorial?.isActive &&
          nextTutorial.currentStepId === 'TIMELINE_SWITCHING' &&
          toEra === 'FUTURE'
        ) {
          nextTutorial = advanceTutorialFromStep(nextTutorial, 5, 6, events);
        }

        let nextPlayer = state.player;
        if (
          fromEra === 'FUTURE' &&
          toEra !== 'FUTURE' &&
          state.level.puzzle.futureRouteReady &&
          state.level.objects['river-bridge']?.statesByEra.FUTURE.isWalkable &&
          Math.abs(
            state.player.position.x - state.level.layout.riverCenterX,
          ) <= state.level.layout.riverWidth * 0.5
        ) {
          const westBank = state.level.layout.safeWestBankAnchor;
          const eastBank = state.level.layout.safeEastBankAnchor;
          const westDistance = Math.hypot(
            state.player.position.x - westBank.x,
            state.player.position.z - westBank.z,
          );
          const eastDistance = Math.hypot(
            state.player.position.x - eastBank.x,
            state.player.position.z - eastBank.z,
          );
          const safeBank = westDistance <= eastDistance ? westBank : eastBank;
          nextPlayer = {
            ...state.player,
            position: { ...safeBank },
            isMoving: false,
          };
        }

        const nextState: GameSessionState = {
          ...state,
          timeline: {
            ...state.timeline,
            activeEra: toEra,
            activeYear: TIMELINE_YEARS[toEra],
            switchCount: state.timeline.switchCount + 1,
            lastTransition: transition,
          },
          player: nextPlayer,
          tutorial: nextTutorial,
        };
        commitWithEvents(nextState, events);
        return okResponse(command.type, events);
      }
      case 'EXTRACT_TIME':
        if (state.level.levelId !== MVP_LEVEL_ID) {
          return rejectCommand(
            command.type,
            `DEV MOCK: Level ${state.level.levelNumber} is explore-only; puzzle interactions are not simulated.`,
          );
        }
        return handleChronoAction({
          action: 'EXTRACT_TIME',
          targetObjectId: command.targetObjectId,
          era: command.era ?? state.timeline.activeEra,
        });
      case 'TRANSFER_TIME':
        if (state.level.levelId !== MVP_LEVEL_ID) {
          return rejectCommand(
            command.type,
            `DEV MOCK: Level ${state.level.levelNumber} is explore-only; puzzle interactions are not simulated.`,
          );
        }
        return handleChronoAction({
          action: 'TRANSFER_TIME',
          targetObjectId: command.targetObjectId,
          era: command.era ?? state.timeline.activeEra,
        });
      case 'UPDATE_PLAYER_POSITION': {
        const nextState: GameSessionState = {
          ...state,
          player: {
            ...state.player,
            position: {
              x: command.position.x,
              y: command.position.y,
              z: command.position.z,
            },
            rotationY: command.rotationY,
            isMoving: command.isMoving,
          },
        };
        notifyState(nextState);
        return okResponse(command.type);
      }
      case 'FOCUS_OBJECT': {
        if (state.player.nearbyObjectId === command.targetObjectId) {
          return okResponse(command.type);
        }
        const nextState: GameSessionState = {
          ...state,
          player: {
            ...state.player,
            nearbyObjectId: command.targetObjectId,
          },
        };
        notifyState(nextState);
        return okResponse(command.type);
      }
      case 'INSPECT_OBJECT': {
        const nextState: GameSessionState = {
          ...state,
          player: {
            ...state.player,
            inspectedObjectId: command.targetObjectId,
          },
        };
        notifyState(nextState);
        return okResponse(command.type);
      }
      case 'SET_PAUSED': {
        const nextState: GameSessionState = {
          ...state,
          screen: command.paused ? 'PAUSED' : 'PLAYING',
        };
        notifyState(nextState);
        return okResponse(command.type);
      }
      case 'COLLECT_ENERGY_WELL': {
        if (state.level.levelId !== MVP_LEVEL_ID) {
          return rejectCommand(
            command.type,
            `DEV MOCK: Level ${state.level.levelNumber} is explore-only; puzzle interactions are not simulated.`,
          );
        }
        const well = state.level.energyWells.find(
          (w) =>
            w.id === command.energyWellId &&
            w.era === state.timeline.activeEra &&
            !w.consumed,
        );
        if (!well) {
          return rejectCommand(
            command.type,
            'Energy well is unavailable or already consumed.',
          );
        }
        const nextEnergy = Math.min(
          state.chronoCore.maxEnergy,
          state.chronoCore.currentEnergy + well.rechargeAmount,
        );
        const events: GameEvent[] = [
          {
            type: 'ENERGY_WELL_COLLECTED',
            metadata: nextMetadata(),
            energyWellId: well.id,
            era: state.timeline.activeEra,
            rechargeAmount: well.rechargeAmount,
            remainingEnergy: nextEnergy,
          },
        ];
        const nextState: GameSessionState = {
          ...state,
          chronoCore: {
            ...state.chronoCore,
            currentEnergy: nextEnergy,
          },
          level: {
            ...state.level,
            energyWells: state.level.energyWells.map((w) =>
              w.id === well.id ? { ...w, consumed: true } : w,
            ),
          },
        };
        commitWithEvents(nextState, events);
        return okResponse(command.type, events);
      }
      case 'ACTIVATE_ANCHOR': {
        if (state.level.levelId !== MVP_LEVEL_ID) {
          return rejectCommand(
            command.type,
            `DEV MOCK: Level ${state.level.levelNumber} is explore-only; puzzle interactions are not simulated.`,
          );
        }
        if (command.targetObjectId !== 'chrono-anchor') {
          return rejectCommand(
            command.type,
            'Only the Chrono Anchor can be activated to complete the level.',
          );
        }
        if (state.timeline.activeEra !== 'FUTURE') {
          return rejectCommand(
            command.type,
            'Switch to FUTURE (2126) to activate the Chrono Anchor.',
            true,
          );
        }
        const anchor = state.level.objects['chrono-anchor'];
        const anchorDistance = anchor
          ? Math.hypot(
              state.player.position.x - anchor.position.x,
              state.player.position.z - anchor.position.z,
            )
          : Number.POSITIVE_INFINITY;
        if (anchorDistance > LEVEL1_PROPOSED_INTERACTION_RADIUS) {
          return rejectCommand(
            command.type,
            `Move within ${LEVEL1_PROPOSED_INTERACTION_RADIUS} units of the Chrono Anchor.`,
          );
        }
        if (!state.level.puzzle.futureRouteReady) {
          return rejectCommand(
            command.type,
            'Restore the giant root bridge before activating the Chrono Anchor.',
            true,
          );
        }
        const riverMaxX =
          state.level.layout.riverCenterX + state.level.layout.riverWidth * 0.5;
        if (
          !state.level.objects['river-bridge']?.statesByEra.FUTURE.isWalkable ||
          state.player.position.x <= riverMaxX
        ) {
          return rejectCommand(
            command.type,
            'Cross the giant root bridge to the East Bank before activating the Chrono Anchor.',
            true,
          );
        }
        if (
          state.tutorial?.isActive &&
          state.tutorial.requiredAction !== 'ACTIVATE_ANCHOR'
        ) {
          const stepDef = TUTORIAL_STEPS[state.tutorial.currentStepNumber - 1]!;
          return rejectCommand(command.type, stepDef.wrongActionHint, true);
        }

        const now = Date.now();
        const completion: LevelCompletionInfo = {
          levelId: state.level.levelId,
          levelTitle: state.level.title,
          completedAtMs: now,
          elapsedMs: Math.max(0, now - state.progress.startedAtMs),
          energyUsed: state.chronoCore.maxEnergy - state.chronoCore.currentEnergy,
          energyRemaining: state.chronoCore.currentEnergy,
          timelineSwitches: state.timeline.switchCount,
          totalActions: state.progress.totalActionsTaken + 1,
          starsEarned: state.chronoCore.currentEnergy >= 50 ? 3 : 2,
          impactEntries: [
            {
              era: 'PAST',
              year: 1920,
              headline: 'Transferred Growth Time',
              beforeState: 'Dormant Seed',
              afterState: 'Infused Sprout',
            },
            {
              era: 'PRESENT',
              year: 2026,
              headline: 'Young Tree Took Root',
              beforeState: 'Barren Bank',
              afterState: 'Young Tree',
            },
            {
              era: 'FUTURE',
              year: 2126,
              headline: 'Giant Root Bridge Formed',
              beforeState: 'Ruined Crossing',
              afterState: 'Traversable Roots',
            },
          ],
        };

        const events: GameEvent[] = [
          {
            type: 'PUZZLE_COMPLETED',
            metadata: nextMetadata(),
            completion,
          },
        ];

        let nextTutorial = state.tutorial;
        if (
          nextTutorial?.isActive &&
          nextTutorial.currentStepId === 'ACTIVATE_CHRONO_ANCHOR'
        ) {
          nextTutorial = advanceTutorialFromStep(nextTutorial, 8, 9, events);
        }

        const nextState: GameSessionState = {
          ...state,
          screen: 'COMPLETED',
          level: {
            ...state.level,
            puzzle: {
              ...state.level.puzzle,
              status: 'SOLVED',
              solvedAtMs: now,
              objectives: state.level.puzzle.objectives.map((o) =>
                o.id === 'activate-chrono-anchor' ? { ...o, completed: true } : o,
              ),
            },
          },
          progress: {
            ...state.progress,
            completedLevelIds: [state.level.levelId],
            totalActionsTaken: state.progress.totalActionsTaken + 1,
            elapsedMs: completion.elapsedMs,
          },
          completionInfo: completion,
          tutorial: nextTutorial,
        };

        commitWithEvents(nextState, events);
        return okResponse(command.type, events, completion);
      }
      case 'ADVANCE_TUTORIAL': {
        if (!state.tutorial?.isActive) {
          return rejectCommand(command.type, 'No active tutorial step to advance.');
        }
        const curr = state.tutorial.currentStepNumber;
        const stepDef = TUTORIAL_STEPS[curr - 1]!;
        if (
          stepDef.requiredAction !== 'CLICK_CONTINUE' &&
          stepDef.requiredAction !== 'CROSS_BRIDGE'
        ) {
          return rejectCommand(command.type, stepDef.wrongActionHint, true);
        }
        const nextStep = Math.min(9, curr + 1) as TutorialStepNumber;
        const events: GameEvent[] = [];
        const nextTut = advanceTutorialFromStep(state.tutorial, curr, nextStep, events);
        commitWithEvents({ ...state, tutorial: nextTut }, events);
        return okResponse(command.type, events);
      }
      case 'SKIP_TUTORIAL': {
        if (!state.tutorial) {
          return okResponse(command.type);
        }
        const events: GameEvent[] = [
          {
            type: 'TUTORIAL_SKIPPED',
            metadata: nextMetadata(),
            skippedAtStepNumber: state.tutorial.currentStepNumber,
          },
        ];
        const nextState: GameSessionState = {
          ...state,
          tutorial: {
            ...state.tutorial,
            isActive: false,
            isSkipped: true,
            status: 'SKIPPED',
            highlightedObjectId: null,
            cameraFocusPosition: null,
            feedbackMessage: null,
          },
        };
        commitWithEvents(nextState, events);
        return okResponse(command.type, events);
      }
      case 'REPLAY_TUTORIAL': {
        const fresh = createInitialSessionState(
          MVP_LEVEL_ID,
          state.player.characterId,
          'PAST',
          true,
        );
        const events: GameEvent[] = [
          {
            type: 'TUTORIAL_STEP_STARTED',
            metadata: nextMetadata(),
            stepNumber: 1,
            stepId: 'INTRODUCTION',
          },
        ];
        commitWithEvents(fresh, events);
        return okResponse(command.type, events);
      }
      case 'SELECT_ENDING':
      case 'LOAD_SAVE_DATA': {
        if (options.onUnsupportedCommand) {
          const extended = options.onUnsupportedCommand(
            command,
            state,
            (event) => commitWithEvents(state, [event]),
            (nextState) => notifyState(nextState),
          );
          if (extended) return extended;
        }
        return rejectCommand(
          command.type,
          `DEV MOCK: ${command.type} is outside Level 1 scope.`,
        );
      }
    }
  };

  return {
    isReady() {
      return true;
    },
    getState() {
      return state;
    },
    startLevel(levelId = MVP_LEVEL_ID, characterId) {
      return dispatchCommand({ type: 'START_LEVEL', levelId, characterId });
    },
    restartLevel() {
      return dispatchCommand({ type: 'RESTART_LEVEL' });
    },
    requestTimelineChange(targetEra) {
      return dispatchCommand({ type: 'SWITCH_TIMELINE', targetEra });
    },
    requestChronoAction(request: ChronoActionRequest) {
      return dispatchCommand({
        type: request.action,
        targetObjectId: request.targetObjectId,
        era: request.era,
      }) as BridgeCommandResponse<ChronoActionResult>;
    },
    activateAnchor(targetObjectId) {
      return dispatchCommand({ type: 'ACTIVATE_ANCHOR', targetObjectId });
    },
    collectEnergyWell(energyWellId) {
      return dispatchCommand({ type: 'COLLECT_ENERGY_WELL', energyWellId });
    },
    advanceTutorial() {
      return dispatchCommand({ type: 'ADVANCE_TUTORIAL' });
    },
    dispatchCommand,
    subscribeToState(listener) {
      stateListeners.add(listener);
      return () => {
        stateListeners.delete(listener);
      };
    },
    subscribeToEvents(listener) {
      eventListeners.add(listener);
      return () => {
        eventListeners.delete(listener);
      };
    },
    subscribeToErrors(listener) {
      errorListeners.add(listener);
      return () => {
        errorListeners.delete(listener);
      };
    },
  };
}
